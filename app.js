// 숙제 알림장 — 앱 동작 코드 (고칠 필요 없어요. 설정은 config.js 에서)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, query, where, writeBatch } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { hasVariant, variantOf, seedOf } from './variants.js';

const $ = s => document.querySelector(s);
const app = $('#app');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const pd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const today = () => ymd(new Date());
const shift = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const md = s => { const d = pd(s); return `${d.getMonth() + 1}/${d.getDate()}(${'일월화수목금토'[d.getDay()]})`; };
const clock = t => new Date(t || 0).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const mkCode = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), n => CH[n % CH.length]).join('');
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const msg = t => { app.innerHTML = `<p class="empty">${esc(t)}</p>`; };

const NAME = window.APP_NAME || '숙제 알림장';
document.title = NAME; $('#appname').textContent = NAME; $('#today').textContent = md(today());

/* ---------- 추가 스타일 (메모·퀴즈) ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.vx .qt{white-space:pre-wrap}
.vx summary{font-size:13px;color:var(--blue);cursor:pointer;margin:6px 0 0}
.nt,.rp{margin:6px 0 0;font-size:14px;white-space:pre-wrap;color:var(--ink);text-decoration:none!important}
.nt b,.rp b{font-size:12px;margin-right:6px;color:var(--mute);text-decoration:none}
.rp{background:light-dark(#eef1ff,#1e2550);border-radius:8px;padding:6px 10px}
.hw.done .hb .nt,.hw.done .hb .rp{text-decoration:none;color:var(--ink)}
.hw.done .hb .nt b,.hw.done .hb .rp b{text-decoration:none;color:var(--mute)}
.nb{margin-top:6px;min-height:36px;padding:0 10px;font-size:13px;color:var(--blue);border-color:transparent;background:none;text-decoration:underline}
.ned textarea{margin-top:8px;font-size:16px}
.itn{padding:2px 0 10px 36px;font-size:14px;list-style:none}
.itn p{margin:4px 0}
.inbox{border:2px solid var(--yel);border-radius:14px;padding:12px 16px;margin-top:20px;background:var(--card)}
.inbox h3{margin:0 0 6px;font-size:16px}
.inbox li{display:flex;gap:10px;align-items:center;padding:6px 0;border-top:1px dashed var(--line);font-size:14px}
.inbox li span{flex:1}
.qq{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;margin-top:12px}
.qq h3{margin:0 0 6px;font-size:16px}
.qq .qt{white-space:pre-wrap;margin:0 0 10px}
.choices{display:flex;flex-wrap:wrap;gap:8px}
.choices button{min-width:56px;font-size:18px}
.choices button.full{width:100%;text-align:left;font-size:16px}
.choices button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff;font-weight:700}
.mo{color:var(--ok);font-weight:700}.mx{color:var(--red);font-weight:700}
.tfi{padding:12px 0;border-top:1px dashed var(--line)}
.tfi:first-of-type{border-top:0}
.tfi .tft{margin:0 0 8px;line-height:1.7}
.tfi .choices button{flex:1;min-width:0;font-size:17px}
.tfi .tfr{margin:0;font-size:15px}
.scroll{overflow-x:auto}
.phs{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.ph{width:64px;height:64px;padding:0;border-radius:10px;overflow:hidden;min-height:0;display:grid;place-content:center;font-size:12px;color:var(--mute)}
.ph img{width:64px;height:64px;object-fit:cover;display:block}
.pbtn{display:inline-flex;align-items:center;margin:6px 0 0 4px;min-height:36px;padding:0 10px;font-size:13px;color:var(--blue);text-decoration:underline;cursor:pointer;font-weight:400}
.pbtn input{display:none}
.viewer{position:fixed;inset:0;background:rgba(0,0,0,.88);z-index:50;display:grid;grid-template-rows:auto minmax(0,1fr);gap:10px;padding:max(12px,env(safe-area-inset-top)) 12px 12px}
.viewer .vb{display:flex;gap:8px;justify-content:flex-end}
.viewer img{max-width:100%;max-height:100%;object-fit:contain;margin:auto}
.ov{width:100%;border-collapse:separate;border-spacing:3px;font-size:13px;min-width:340px;table-layout:fixed}
.ov th:first-child{width:28%}
.ov td small{display:block;color:var(--mute);font-size:11px;line-height:1.35;white-space:normal;font-weight:400}
.ov th{font-weight:500;color:var(--mute);text-align:center;padding:4px 2px;line-height:1.3}
.ov th:first-child,.ov td:first-child{text-align:left;padding-right:4px;overflow-wrap:anywhere}
.ov td{text-align:center;padding:0}.ov td+td{vertical-align:top}
.ov .c{width:100%;min-height:40px;padding:0;border-radius:8px;font-size:12px;font-variant-numeric:tabular-nums;background:var(--card)}
.c.full{background:var(--ok);border-color:var(--ok);color:#fff;font-weight:700}
.c.part{background:var(--yel);border-color:var(--yel);color:#1b1c22}
.c.miss{background:light-dark(#fde3e4,#4a1d22);border-color:var(--red);color:var(--red)}
.c.none{color:var(--mute);border-style:dashed}
.qn{display:block;width:100%;min-height:30px;margin-top:3px;padding:2px 0;background:var(--card);border:1px solid var(--blue);border-radius:8px;color:var(--blue);font-size:12px;font-weight:700;line-height:1.5;font-variant-numeric:tabular-nums;text-align:center;white-space:nowrap}
.ovk{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:14px;margin-bottom:8px}
.ovk i{font-style:normal;font-size:12px;font-weight:700;border:1px solid var(--mute);border-radius:6px;padding:1px 6px;margin-right:6px}
.ovk .k2 i{border-color:var(--blue);color:var(--blue)}
button.stat{text-align:left;font-weight:400}
@media(max-width:480px){.qn{font-size:11px;letter-spacing:-.06em}}
.ovs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:10px;margin-top:20px}
.legend{display:flex;gap:12px;flex-wrap:wrap;font-size:13px;color:var(--mute);margin-top:8px}
.legend i{display:inline-block;width:12px;height:12px;border-radius:4px;margin-right:4px;vertical-align:-1px}
.sched{background:var(--band);color:#fff;border-radius:16px;padding:14px 18px;margin-top:20px}
.sched .sl{display:block;font-size:13px;opacity:.85}
.sched b{font-family:Jua,sans-serif;font-weight:400;font-size:24px;line-height:1.25}
.sched p{margin:6px 0 0;font-size:14px;opacity:.92}
.sched .sw{font-size:13px;opacity:.8}
.stabs{margin-top:16px}
.stabs button{padding:0 12px}
.bd{display:inline-grid;place-content:center;min-width:20px;height:20px;border-radius:99px;background:var(--red);color:#fff;font-size:12px;padding:0 6px;margin-left:5px;vertical-align:1px}
.wn{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-top:10px}
.wn.ok{opacity:.6}
.wn .src{font-size:13px;color:var(--mute)}
.wn .qt{white-space:pre-wrap;margin:6px 0}
.slots{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.slot{display:inline-flex;align-items:center;gap:2px;border:1px solid var(--line);border-radius:99px;padding:0 2px 0 12px;font-size:14px;background:var(--bg)}
.slot button{min-height:34px;min-width:34px;padding:0;border:0;background:none;color:var(--mute);font-size:16px}
.slot.off{border-color:var(--red);color:var(--red)}
.slot.ex{border-color:var(--ok);color:var(--ok)}
.addrow{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center}
.addrow select,.addrow input{width:auto;min-height:40px;padding:6px 8px}
.dtgs{display:flex;flex-wrap:wrap;gap:4px}
.dtg{min-width:42px;min-height:40px;padding:0 6px}
.dtg[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff;font-weight:700}
.il{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--mute)}
.slot.done{opacity:.55}
.sched .lm{white-space:pre-wrap;border-top:1px solid rgba(255,255,255,.3);padding-top:6px}
.calh{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:20px 0 10px}
.calh h2{margin:0;min-width:3em;text-align:center}
.calh h2 small{display:block;font-size:12px;color:var(--mute)}
.calh .sp{margin-left:auto;display:flex;gap:6px}
.calh [aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:light-dark(#fff,#10163d);font-weight:700}
.cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.cw{background:var(--card);text-align:center;font-size:13px;padding:6px 0;color:var(--mute)}
.cd{background:var(--card);border:0;border-radius:0;min-height:104px;padding:5px 4px;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:2px;text-align:left;font-size:13px;line-height:1.3}
.cd:focus-visible{outline-offset:-3px}
.cd.d0 .cn,.cw.d0{color:var(--red)}.cd.d6 .cn,.cw.d6{color:var(--blue)}
.cd.out{background:var(--bg)}.cd.out .cn{opacity:.45}
.cd.now{background:light-dark(#dfe5ff,#26305f)}
.cn{display:flex;align-items:center;gap:4px;font-size:15px;font-variant-numeric:tabular-nums}
.cn i{font-style:normal;font-size:11px;font-weight:700;min-width:18px;height:18px;border-radius:99px;display:grid;place-content:center;background:var(--yel);color:#1b1c22;margin-left:auto}
.cs{overflow:hidden;white-space:nowrap;text-overflow:clip}.cs small{color:var(--mute);font-variant-numeric:tabular-nums}
.cs.y{opacity:.55}
#lk{border:0;padding:0;background:var(--bg);color:var(--ink);width:min(460px,100vw);max-width:none;max-height:none;overflow:hidden}
#lk[open]{display:flex;flex-direction:column}
#lk::backdrop{background:rgba(0,0,0,.5)}
#lk.lkday{margin:0 auto 0 0;height:100dvh;width:min(400px,88vw)}
#lk.lkform{margin:auto;border-radius:16px;max-height:100dvh}
.lkh{background:var(--band);color:#fff;display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top)) 10px 8px}
.lkh b{font-family:Jua,sans-serif;font-weight:400;font-size:20px}
.lkh button{background:none;border-color:transparent;padding:0 10px}
.lkh .sp{margin-left:auto}
.lkb{overflow-y:auto;overscroll-behavior:contain;flex:1 1 auto;padding-bottom:env(safe-area-inset-bottom)}
.lkb.pad{padding:16px;display:grid;gap:12px;align-content:start}
.lkr{border-bottom:1px solid var(--line);background:var(--card)}
.lkt{width:100%;border:0;border-radius:0;background:none;text-align:left;font-weight:700;font-variant-numeric:tabular-nums;display:flex;align-items:center;justify-content:space-between}
.lkt span{color:var(--blue);font-size:20px}
.lkl{display:grid;width:calc(100% - 24px);margin:0 12px 8px;padding:8px 12px;text-align:left;border-color:var(--blue);border-left-width:5px;line-height:1.4}
.lkl span{font-size:14px;color:var(--mute);overflow-wrap:anywhere}
.lkl.y{border-color:var(--ok)}
.lkn{font-size:20px;font-weight:700;margin:0}
.lk2{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
#lkrbox:not([hidden]){display:grid;gap:12px}
#lk [hidden]{display:none!important}
.lkw{grid-column:1/-1;order:1}
.lktm{display:grid;grid-template-columns:3fr 2fr;gap:6px}
.lktm select,.lk2 input,.lk2 select{padding-inline:8px}
#lk .note,#lk .err{margin:0;min-height:0}#lk .note{font-size:14px;color:var(--ink)}
.lkf{display:flex;flex-wrap:wrap;gap:8px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line)}
.lkf button{flex:1 1 40%}.lkf p{flex:1 1 100%}.lkf p:empty{display:none}
.lkn small{font-size:14px;font-weight:400;color:var(--mute)}
.pers{list-style:none;margin:0;padding:0}
.pers li{display:flex;gap:8px;align-items:center;padding:8px 0;border-top:1px dashed var(--line)}
.pers li>span{flex:1;font-size:15px}.pers small{display:block;font-size:13px;color:var(--mute)}
.pkm{font-size:15px}
.pk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-top:6px;text-align:center;font-size:13px;color:var(--mute)}
.pk button{padding:0;line-height:1.15;font-variant-numeric:tabular-nums;color:var(--ink)}
.pk button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:light-dark(#fff,#10163d);font-weight:700}
.pk button:disabled{border-color:transparent;background:none;opacity:.4}
.pk button.has{border-color:var(--ok);color:var(--ok);font-weight:700}
.pk button.has[aria-pressed=true]{background:var(--ok);border-color:var(--ok);color:light-dark(#fff,#10163d)}
#pk1{flex:1 1 100%;display:grid;gap:8px}#pk1:empty{display:none}
.pk1n{display:flex;align-items:center;gap:10px;color:var(--ink)}.pk1n input{width:6em}
.pk button small{display:block;font-size:10px}
#mgt{flex:1 1 100%;min-height:150px;font-size:15px;line-height:1.5;background:var(--card)}
@media(max-width:600px){.cd{min-height:84px;padding:4px 2px;font-size:12px}.cn{font-size:14px}.cs small{display:block;font-size:10px;line-height:1.1}}
.bimg{display:block;max-width:100%;max-height:420px;border-radius:8px;border:1px solid var(--line);background:#fff;margin:8px 0}
.bthumb{width:72px;height:72px;object-fit:contain;border-radius:8px;border:1px solid var(--line);background:#fff;flex:none}
.bl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:center;margin-top:8px;font-size:15px;color:var(--ink)}
.bl input{min-height:44px}
.bres{margin:8px 0 0;font-size:15px;line-height:1.8}
.rng{display:grid;gap:2px;margin-top:6px}
.rg{display:flex;flex-wrap:wrap;gap:2px 14px;align-items:center;padding:4px 0;border-top:1px dashed var(--line)}
.ck{display:inline-flex !important;gap:6px;align-items:center;color:var(--ink) !important;font-size:14px;font-weight:400;min-height:38px}
.ck input{width:20px;height:20px;min-height:0;margin:0}
.bkit{display:flex;gap:12px;align-items:flex-start}
.bkit .bb{flex:1}
.lds{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.ld{border:1px solid var(--line);border-radius:12px;background:var(--card)}
.ld summary{list-style:none;cursor:pointer;padding:9px 12px;font-weight:700;font-size:15px;min-height:42px;display:flex;align-items:center;gap:6px;color:var(--ink);margin:0}
.ld summary::-webkit-details-marker{display:none}
.ld summary::before{content:'✓';color:var(--ok)}
.ld[open]{border-color:var(--blue)}
.ld[open] summary{color:var(--blue)}
.ld .lt2{display:block;padding:0 12px 9px;font-size:14px;color:var(--mute)}
.ld.ex summary::after{content:'보강';font-size:11px;color:var(--ok);border:1px solid var(--ok);border-radius:99px;padding:0 6px}
.cyc{font-size:15px;color:var(--mute);margin:6px 0 0}
.cyc b{color:var(--ink);font-size:18px}
@media(max-width:600px){.stabs{gap:2px}.stabs button{padding:0 8px}.stabs .bd{margin-left:3px}}
.mda{width:100%;padding:0;border:0;background:none;text-align:left;display:flex;gap:12px;align-items:center;color:var(--ink);text-decoration:none;min-height:44px}
.mda>i{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-content:center;background:var(--blue);color:light-dark(#fff,#10163d);font-style:normal;font-size:15px}
.mda>span{flex:1;overflow-wrap:anywhere}.mda b{font-size:17px}
.mda small{display:block;font-size:13px;color:var(--mute)}
.mda em{display:block;font-style:normal;font-size:14px;color:var(--mute);white-space:pre-wrap}
#mdv{border:0;padding:0;margin:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:var(--bg);color:var(--ink);overflow:hidden}
#mdv[open]{display:flex;flex-direction:column}
.mvh{background:var(--band);color:#fff;display:flex;flex-wrap:wrap;align-items:center;gap:0 6px;padding:calc(6px + env(safe-area-inset-top)) 10px 6px}
.mvh b{flex:1;font-size:16px;line-height:1.3;overflow-wrap:anywhere}
.mvh button,.mvh a{background:none;border:0;color:#fff;font-size:14px;padding:0 8px;min-height:44px;display:inline-flex;align-items:center}
.mvh .mvx{font-weight:700;font-size:16px}
.mvb{flex:1;min-height:0;display:grid;place-items:center;padding-bottom:env(safe-area-inset-bottom)}
.mvb iframe,.mvb video{width:100%;height:100%;border:0;display:block}
.mvb.vid{background:#000}.mvb.vid iframe{height:auto;aspect-ratio:16/9;max-height:100%}
/* ----- 문제 화면: 모바일(~599px) · 태블릿(600~1023px) · 데스크탑(1024px~) ----- */
.qq,.wn{--qf:17px}
.qq h3{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline;font-size:18px;margin-bottom:8px}
.qq h3 .src{font-size:13px;font-weight:400;color:var(--mute)}
.qq .qt,.wn .qt,.tfi .tft,.qq .choices button.full,.qq .bres,.wn .bres{font-size:var(--qf);line-height:1.75;word-break:keep-all;overflow-wrap:anywhere}
/* 수식은 되도록 한 덩어리로 줄을 바꾸고, 화면보다 길 때만 안에서 나눠요 */
.qq .katex,.wn .katex{display:inline-block;max-width:100%;white-space:normal}
.tfi .tft{padding-left:1.35em;text-indent:-1.35em}
.qq .choices button{min-height:48px}
.qq .choices button.full{padding:8px 14px 8px calc(14px + 1.3em);text-indent:-1.3em;line-height:1.5}
.qq input{min-height:48px;font-size:var(--qf)}
.qq .pri{min-height:48px}
.qq .choices button[aria-pressed=true]{color:light-dark(#fff,#10163d)}
@media(max-width:599px){
.panel.qset{background:none;border:0;padding:0}
.qq .row .pri{flex:1}
.qq .choices button:not(.full){min-width:0;padding:0}
}
@media(min-width:600px){
.qq,.wn{--qf:18px}
.qq{padding:20px 22px}
.tfi{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 20px;align-items:center}
.tfi .tft{margin:0}
.tfi .choices{flex-wrap:nowrap}
.tfi .choices button{flex:none;width:76px;padding:0}
.tfi .tfr{text-align:right}
.qq .choices:has(.full){display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.qq .row .pri{min-width:140px}
.qq .bimg{max-height:480px}
}
@media(min-width:1024px){
.qq,.wn{--qf:19px}
.qq{padding:24px 28px}
.qq.split{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:0 32px;align-items:start}
.qq.split .choices:has(.full){grid-template-columns:minmax(0,1fr)}
.tfi .choices button{width:88px}
.qq .bimg{max-height:560px}
}
</style>`);

/* ---------- 설치 안내 ---------- */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('#install').hidden = false; });
$('#install').onclick = async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('#install').hidden = true; };
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
try { if (ios && !standalone && !localStorage.getItem('iosTipSeen')) $('#iostip').hidden = false; } catch {}
$('#iosx').onclick = () => { $('#iostip').hidden = true; try { localStorage.setItem('iosTipSeen', '1'); } catch {} };

/* ---------- 설정 확인 ---------- */
const CFG = window.FIREBASE_CONFIG || {};
const ADMIN = String(window.ADMIN_EMAIL || '').trim().toLowerCase();
if (!CFG.apiKey || !CFG.projectId || !ADMIN || ADMIN.endsWith('@example.com')) {
  app.innerHTML = `<section class="join setup"><h1>설정이 아직 안 됐어요</h1><p class="lead">앱 폴더의 <code>config.js</code> 파일을 확인해 주세요.</p></section>`;
  throw new Error('config missing');
}
const fb = initializeApp(CFG);
const auth = getAuth(fb);
const db = getFirestore(fb);

/* ---------- 상태 ---------- */
const S = { profile: null, view: null, tab: 'ov', prev: '', pick: 'student', day: today(), sel: new Set(), editing: null, replying: null, noteOpen: null,
  hw: [], roster: [], people: {}, subs: [], pics: {}, ovEnd: today(), ovq: null, ovY: 0, view2: null, stab: 'hw', wnAll: false, wnAdd: false, wnEdit: null, bank: [], bankAll: [], bimsg: '', bimg: {}, bkeys: {}, batt: [], bdaily: [], bans: {}, ld: {}, bkf: '', cm: today().slice(0, 7), ctime: false, lk: null, bdraft: { img: '', n: 1 }, bedit: null, bsel: new Set(), unsub: [] };
const stopAll = () => { S.unsub.forEach(f => f()); S.unsub = []; };
const rows = snap => snap.docs.map(d => ({ ...d.data(), id: d.id }));
const byName = () => [...S.roster].sort((a, b) => String(a.name).localeCompare(String(b.name), 'ko'));
function doneOf(rid) { const o = {}; for (const s of S.subs) if (s.rid === rid) Object.assign(o, s.done || {}); return o; }
function notesOf(rid) { const o = {}; for (const s of S.subs) if (s.rid === rid) for (const [k, v] of Object.entries(s.notes || {})) if (!o[k] || (v.at || 0) > (o[k].at || 0)) o[k] = v; return o; }
function photosOf(rid) { const o = {}; for (const s of S.subs) if (s.rid === rid) for (const [k, v] of Object.entries(s.photos || {})) o[k] = (o[k] || []).concat(v || []); return o; }
const safeImg = d => typeof d === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d) ? d : '';
async function loadPic(id) { if (S.pics[id] !== undefined) return; S.pics[id] = 'loading'; try { const s = await getDoc(doc(db, 'photos', id)); S.pics[id] = s.exists() ? safeImg(s.data().data) || 'gone' : 'gone'; } catch { S.pics[id] = 'gone'; } refresh(); }
const thumbs = (list, canDel) => list?.length ? `<div class="phs">${list.map(p => { const d = S.pics[p.id]; if (d === undefined) loadPic(p.id); return `<button class="ph" data-act="phview" data-id="${esc(p.id)}" data-del="${canDel ? 1 : ''}" aria-label="사진 크게 보기">${d && d !== 'loading' && d !== 'gone' ? `<img src="${d}" alt="">` : d === 'gone' ? '삭제됨' : '…'}</button>`; }).join('')}</div>` : '';
function shrink(file, side0 = 1280, q0 = 0.6, cap = 600000) { return new Promise((res, rej) => { const url = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(url); let side = side0, q = q0, out = ''; for (let i = 0; i < 6; i++) { const k = Math.min(1, side / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); if (out.length < cap) break; side *= 0.8; q = Math.max(0.4, q - 0.06); } res(out); }; im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); }; im.src = url; }); }
function openViewer(pid, canDel) { const d = S.pics[pid]; if (!d || d === 'loading' || d === 'gone') return; closeViewer(); S.view2 = pid; const v = document.createElement('div'); v.className = 'viewer'; v.id = 'viewer'; v.innerHTML = `<div class="vb">${canDel ? '<button id="vdel">사진 삭제</button>' : ''}<button id="vclose">닫기</button></div><img src="${d}" alt="숙제 사진">`; document.body.append(v); }
function closeViewer() { S.view2 = null; $('#viewer')?.remove(); }
/* ---------- 수업 일정 ---------- */
const DOW = '일월화수목금토';
const nowHM = () => { const t = new Date(); return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`; };
function courseDates(c, off, until) {
  const out = [], days = (c.days || []).map(Number), offs = new Set(off || []);
  if (!days.length || !c.start) return out;
  let d = c.start, n = 0;
  for (let i = 0; i < 1500; i++) {
    if ((c.count ? n >= c.count : d > until) || (c.end && d > c.end)) break;
    if (days.includes(pd(d).getDay()) && !offs.has(d)) { n++; out.push({ d, n }); }
    d = shift(d, 1);
  }
  return out;
}
const dayList = days => [...days].map(Number).sort((a, b) => (a + 6) % 7 - (b + 6) % 7).map(i => DOW[i]).join('·');
function courseLabel(c, r) {
  const all = courseDates(c, r.off, shift(today(), 70)), past = all.filter(x => x.d < today()).length;
  const tail = c.end && c.end < today() ? ' · 끝남' : c.count ? (past >= c.count ? ' · 끝남' : ` · ${c.count - past}회 남음`) : '';
  return `매주 ${dayList(c.days)} ${esc(c.s)}~${esc(c.e)} · ${md(c.start)}부터${c.end ? ` ${md(c.end)}까지` : ''}${c.count ? ` ${c.count}회까지` : ''}${tail}`;
}
/* 수업은 두 가지로 저장돼요. les: 날짜마다 하나씩 예약한 수업, sched·courses: 매주 계속되는 수업(skip: 옮긴 날, off: 휴강한 날) */
const courseSets = (r, until) => (r.courses || []).map(c => new Set(courseDates(c, r.off, until).map(x => x.d)));
function lessonsOn(r, d, sets) {
  const w = pd(d).getDay(), off = (r.off || []).includes(d), out = [];
  if (!sets) sets = courseSets(r, d > shift(today(), 70) ? d : shift(today(), 70));
  if (!off) (r.sched || []).forEach((x, i) => { if (+x.d === w && !(x.end && d > x.end)) out.push({ s: x.s, e: x.e, src: 'sched', ref: String(i) }); });
  (r.courses || []).forEach((c, i) => { if (sets[i].has(d)) out.push({ s: c.s, e: c.e, src: 'course', ref: c.id || String(i) }); });
  const kept = out.filter(l => !(r.skip || []).includes(d + '|' + l.src + '|' + l.ref));
  (r.extra || []).forEach((x, i) => { if (x.date === d) kept.push({ s: x.s, e: x.e, extra: true, src: 'extra', ref: String(i) }); });
  for (const x of r.les || []) if (x.d === d) kept.push({ s: x.s, e: x.e, memo: x.memo || '', done: !!x.done, g: x.g || '', src: 'les', ref: x.id });
  return kept.sort((a, b) => String(a.s).localeCompare(String(b.s)));
}
/* 수업 기록을 보여 주기 시작하는 날. cyc.start는 예전에 저장해 둔 1회차 날짜예요. */
function baseFrom(r) {
  const starts = [...(r.courses || []).map(c => c.start), ...(r.extra || []).map(x => x.date)].filter(Boolean).sort();
  const from = r.cyc?.start || starts[0] || ((r.sched || []).length ? shift(today(), -28) : ''), les = (r.les || []).map(x => x.d).sort()[0];
  return !r.cyc?.start && les && (!from || les < from) ? les : from;
}
/* per: 기간별 회차 [{ id, start, end, n, one }]. 기간 안의 수업은 1/n부터 세고, 기간 밖은 회차를 세지 않아요.
   one: 선생님이 1회차로 고른 수업 { d, s }. 있으면 그 수업부터 세고, 그 앞 수업은 회차를 세지 않아요. */
const perOf = (r, d) => (r.per || []).find(p => p.start <= d && d <= p.end);
const lessonsFrom = r => { const b = baseFrom(r); return b && [b, ...(r.per || []).map(p => p.start)].sort()[0]; };
function lessonsAll(r, until) {
  const from = lessonsFrom(r); if (!from) return [];
  const base = baseFrom(r), out = [], sets = courseSets(r, until); let k = 0, cy = 0, key = null;
  for (let d = from, i = 0; d <= until && i < 1200; d = shift(d, 1), i++) {
    const day = perOf(r, d);
    for (const l of lessonsOn(r, d, sets)) {
      if (!day && d < base && l.src === 'sched') continue;
      const p = day?.one && d + l.s < day.one.d + day.one.s ? null : day, N = p ? +p.n : 0, seg = p ? p.id : '';
      if (key !== null && key !== seg) cy++;
      if (key !== seg) { key = seg; k = 0; }
      out.push({ d, ...l, n: p ? k + 1 : 0, N, cy, per: p?.id || '' }); k++;
    }
  }
  return out;
}
const perLessons = (r, p) => lessonsAll(r, p.end).filter(l => l.per === p.id);
/* 달력용: a~b 사이의 수업. 1회차 날짜보다 앞선 수업도 회차 없이 보여 줘요. */
function lessonsSpan(r, a, b) {
  const from = lessonsFrom(r); if (!from) return [];
  const out = lessonsAll(r, b).filter(l => l.d >= a), sets = a < from ? courseSets(r, b) : null;
  for (let d = a; d < from && d <= b; d = shift(d, 1)) for (const l of lessonsOn(r, d, sets)) if (l.src !== 'sched') out.push({ d, ...l, n: 0, N: 0, cy: 0 });
  return out;
}
const addMin = (hm, m) => { const [h, mi] = String(hm).split(':').map(Number), t = Math.min(23 * 60 + 59, (h || 0) * 60 + (mi || 0) + m); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const hmMin = hm => { const [h, m] = String(hm).split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const durOf = r => +r?.dur || (!r ? 0 : r.courses?.[0] ? hmMin(r.courses[0].e) - hmMin(r.courses[0].s) : r.sched?.[0] ? hmMin(r.sched[0].e) - hmMin(r.sched[0].s) : 0) || 90;
const durTxt = m => `${m >= 60 ? Math.floor(m / 60) + '시간' : ''}${m % 60 ? (m >= 60 ? ' ' : '') + (m % 60) + '분' : ''}`;
const isPast = l => l.done || l.d < today() || (l.d === today() && l.e <= nowHM());
const nthTxt = l => l.N ? ` · ${l.n}/${l.N}회차` : '';
function nextLessons(r, n) { return lessonsAll(r, shift(today(), 70)).filter(l => !isPast(l)).slice(0, n); }
function weeklyTxt(r) { return [...(r.sched || []).filter(x => !(x.end && x.end < today())).sort((a, b) => (a.d + 6) % 7 - (b.d + 6) % 7 || String(a.s).localeCompare(String(b.s))).map(x => `매주 ${DOW[x.d]} ${esc(x.s)}~${esc(x.e)}`), ...(r.courses || []).filter(c => !(c.end && c.end < today())).map(c => courseLabel(c, r))].join(' / '); }
const lchip = l => `<details class="ld ${l.extra ? 'ex' : ''}"><summary>${md(l.d)}${l.N ? ` · ${l.n}회차` : ''}</summary><span class="lt2">${esc(l.s)}~${esc(l.e)}${l.memo ? `<br>${esc(l.memo)}` : ''}</span></details>`;
function cycleHTML(r) {
  const all = lessonsAll(r, shift(today(), 70)), held = all.filter(isPast), nx = all.find(l => !isPast(l));
  if (!held.length) return `<p class="cyc">아직 수업한 날이 없어요.${nx ? ` 첫 수업 ${md(nx.d)}${nthTxt(nx)}` : ''}</p>`;
  if (!all.some(l => l.N)) return `<p class="cyc">수업한 날 <b>${held.length}</b>번</p><div class="lds">${held.slice().reverse().map(lchip).join('')}</div>`;
  const at = nx || held[held.length - 1], cur = at.cy, N = at.N, now = held.filter(l => l.cy === cur), prev = held.filter(l => l.cy < cur), per = (r.per || []).find(p => p.id === at.per);
  const groups = []; for (const l of prev) (groups[l.cy] = groups[l.cy] || []).push(l);
  return `<p class="cyc">${per ? `${md(per.start)}~${md(per.end)} ` : '수업 '}<b>${now.length}${N ? `/${N}` : '번'}</b> 끝${nx?.N ? ` · 다음 수업 ${nx.n}/${N}회차` : ''}</p>${now.length ? `<div class="lds">${now.map(lchip).join('')}</div>` : ''}
  ${groups.length ? `<details style="margin-top:12px"><summary>지난 회차 보기 (${prev.length}번)</summary>${groups.map(g => g ? `<p class="note" style="margin:10px 0 0">${md(g[0].d)} ~ ${md(g[g.length - 1].d)}${g[0].per ? ` · ${g.length}/${g[0].N}회` : ''}</p><div class="lds">${g.map(lchip).join('')}</div>` : '').reverse().join('')}</details>` : ''}`;
}
function classTabHTML(rid, mode) {
  const r = S.roster.find(x => x.id === rid); if (!r) return '';
  const nx = nextLessons(r, mode === 'view' ? 1 : 3), offs = (r.off || []).filter(d => d >= today()).sort().slice(0, 3);
  const fmt = l => `${md(l.d)} ${esc(l.s)}~${esc(l.e)}${l.extra ? ' (보강)' : ''}${nthTxt(l)}`;
  if (!nx.length && !(r.sched || []).length && !(r.courses || []).length && !(r.les || []).length) return '<p class="empty">아직 수업 일정이 없어요. 선생님이 곧 넣어 주실 거예요.</p>';
  return `<section class="sched"><span class="sl">다음 수업${nx[0] && nx[0].d === today() ? ' · 오늘' : ''}</span><b>${nx[0] ? fmt(nx[0]) : '예정된 수업이 없어요'}</b>${nx.length > 1 ? `<p>그다음: ${nx.slice(1).map(fmt).join(' · ')}</p>` : ''}${nx[0]?.memo ? `<p class="lm">${esc(nx[0].memo)}</p>` : ''}${(w => w ? `<p class="sw">${w}</p>` : '')([weeklyTxt(r), offs.length ? `휴강 ${offs.map(md).join(', ')}` : ''].filter(Boolean).join(' · '))}</section>
  <h2>수업한 날</h2>${cycleHTML(r)}<p class="note">날짜를 누르면 수업 시간이 보여요.</p>`;
}
/* ---------- 오답노트 ---------- */
function wnOf(rid) { const o = {}; for (const s of S.subs) if (s.rid === rid) for (const [k, v] of Object.entries(s.wn || {})) if (!o[k] || (v.at || 0) > (o[k].at || 0)) o[k] = v; return o; }
function wnxOf(rid) { const m = {}; for (const s of S.subs) if (s.rid === rid) for (const x of s.wnx || []) if (!m[x.id] || (x.at || 0) > (m[x.id].at || 0)) m[x.id] = x; return Object.values(m).sort((a, b) => (b.at || 0) - (a.at || 0)); }
/* ---------- 빈칸 문제 은행 ---------- */
/* 대분류·소분류는 문제은행에 실제로 있는 문제에서 만들어요. 문제가 없는 소분류는 안 보이고, 문제가 들어오면 저절로 생겨요. */
const CAT_ORDER = ['확률과 통계', '미적분', '대수'];
let CATS = mergeCats([]);
function mergeCats(bank) {
  const o = {}; for (const c of CAT_ORDER) if (bank.some(q => q.cat === c && q.sub)) o[c] = [];
  for (const q of bank) { if (!q.cat || !q.sub) continue; if (!o[q.cat]) o[q.cat] = []; if (!o[q.cat].includes(q.sub)) o[q.cat].push(q.sub); }
  if (!Object.keys(o).length) o['기타'] = ['전범위'];
  return o;
}
/* 삭제한 교재 문제는 del 표시만 남겨요. 화면과 출제에서는 빠지고, importBank가 다시 넣지 않아요. */
const isBook = id => /^[tuv]_/.test(id);
/* 동영상 자료도 bank에 함께 담아요(학생이 이미 읽을 수 있는 곳이라 보안 규칙을 안 바꿔도 돼요).
   media 표시로 구분하고, del 표시가 있어서 문제 목록과 출제에는 섞이지 않아요. */
function setBank(all) { S.bankAll = all.filter(q => !q.media); S.media = all.filter(q => q.media).sort((a, b) => (b.at || 0) - (a.at || 0)); S.bank = S.bankAll.filter(q => !q.del); CATS = mergeCats(S.bank); }
const hasCat = k => Object.entries(CATS).some(([c, subs]) => subs.some(x => c + '/' + x === k)); // k: '대분류/소분류'
const subOpts = c => (CATS[c] || []).map(x => `<option>${x}</option>`).join('');
const filterOpts = () => `<option value="">전체</option>${Object.keys(CATS).map(c => `<optgroup label="${c}"><option value="${c}">${c} 전체</option>${CATS[c].map(x => `<option value="${c}/${x}">${x}</option>`).join('')}</optgroup>`).join('')}`;
/* 문제가 들어오거나 지워져 분류가 바뀌면, 열려 있는 문제은행 화면의 고르기 칸도 맞춰요(고른 값은 남겨요). */
function catsSync() {
  const sig = JSON.stringify(CATS), f = $('#bkfilter'); if (!f || f.dataset.sig === sig) return;
  const c = $('#bcat'), b = $('#bsub'), c0 = c.value, b0 = b.value;
  c.innerHTML = Object.keys(CATS).map(x => `<option>${x}</option>`).join(''); if (CATS[c0]) c.value = c0;
  b.innerHTML = subOpts(c.value); if (CATS[c.value].includes(b0)) b.value = b0;
  f.innerHTML = filterOpts(); f.value = S.bkf || ''; if (f.selectedIndex < 0) { S.bkf = ''; f.value = ''; }
  f.dataset.sig = sig;
}
/* 객관식(개념 빈칸) 문제: 문제 글에 ①~⑤로 시작하는 줄이 있으면 보기로 보여 줘요. */
const MC_RE = /^\s*([①②③④⑤])\s*(.*)$/;
function mcOf(q) { const lines = String(q?.text || '').split('\n'), opts = [], stem = [];
  for (const l of lines) { const m = l.match(MC_RE); if (m) opts.push({ c: m[1], t: m[2] }); else stem.push(l); }
  return opts.length >= 2 ? { stem: stem.join('\n').trim(), opts } : null; }
/* 참·거짓 문제: 글이 [참·거짓]으로 시작하고 'ㄱ. …' 줄이 빈칸 수만큼 있으면 보기마다 참/거짓 버튼으로 풀어요. */
const TF_RE = /^\s*([ㄱ-ㅎ])\.\s*(.*)$/;
function tfOf(q) { const text = String(q?.text || ''); if (!/^\s*\[참·거짓\]/.test(text)) return null;
  const items = [], stem = [];
  for (const l of text.split('\n')) { const m = l.match(TF_RE); if (m) items.push({ c: m[1], t: m[2] }); else stem.push(l); }
  return items.length && items.length === (q.labels || []).length ? { stem: stem.join('\n').replace(/^\s*\[참·거짓\]\s*/, '').trim(), items } : null; }
/* 보기 사이를 한 줄씩 띄워서 보여 줘요(선생님 화면·오답 노트) */
const bText = q => tfOf(q) ? String(q.text).replace(/\n(?=\s*[ㄱ-ㅎ]\.)/g, '\n\n') : String(q?.text || '');
/* 학생에게는 문제 앞의 [개념 빈칸]·[참·거짓] 머리표를 빼고 보여 줘요(문제은행 원본은 그대로). */
const noTag = t => String(t ?? '').replace(/^\s*\[(?:개념\s*빈칸|참·거짓)\]\s*/, '');
const bShow = (q, v) => { const mc = mcOf(q), o = mc && mc.opts.find(x => x.c === String(v ?? '').trim()); return o ? `${o.c} ${o.t}` : String(v ?? ''); };
/* 채점한 뒤 답 앞에 붙는 빈칸 이름. 이름이 '정답'이면 학생이 쓴 답이 정답처럼 보여서 빼요. */
const ansLabel = (l, j) => { const t = String(l || '').trim(); return t === '정답' ? '' : t || `빈칸 ${j + 1}`; };
const qday = () => ymd(new Date(Date.now() - 9 * 3600e3));
const bkey = q => q.cat + '/' + q.sub;
const attOf = (rid, qid) => S.batt.find(a => a.id === rid + '_' + qid);
const norm = s => String(s ?? '').replace(/\s+/g, '').toLowerCase();
/* 숫자 계산식의 값: 3! · 3^5 · 3⁵ · 2×3 · 1/2 · 0.5 · 2√3 · 5C2 · ₅C₂ · _5C_2 · 5P2 · 3H2 · 3Π5 등. 문자가 섞였거나 뜻이 애매하면 null(글자 그대로만 비교). */
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾', SUB = '₀₁₂₃₄₅₆₇₈₉';
const fact = n => { if (!Number.isInteger(n) || n < 0 || n > 170) throw 0; let v = 1; for (let i = 2; i <= n; i++) v *= i; return v; };
const perm = (n, r) => { if (![n, r].every(x => Number.isInteger(x) && x >= 0 && x <= 1000)) throw 0; let v = 1; for (let i = 0; i < r; i++) v *= n - i; return v; };
const comb = (n, r) => Math.round(perm(n, r) / fact(r));
function calc(src) {
  const raw = String(src ?? '').replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).trim();
  if (!raw || raw.length > 100 || /[\d.]\s+[\d.]/.test(raw)) return null; // '3 1/2'처럼 숫자를 띄어 쓴 답은 애매해요
  const s = raw.replace(/\s+/g, '').replace(/(^|[^\d₀-₉)])_(?=[\d₀-₉(])/g, '$1').replace(/([\d₀-₉)])_(?=[cphCPHΠ])/g, '$1').replace(/[₀-₉]/g, c => SUB.indexOf(c)).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾]+/g, m => `^(${[...m].map(c => '0123456789+-()'[SUP.indexOf(c)]).join('')})`)
    .replace(/([\d)!])[xX](?=[\d(])/g, '$1*').replace(/[×∙·⋅]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/[cph]/g, c => c.toUpperCase());
  let i = 0;
  const eat = c => s[i] === c && ++i > 0;
  const atom = () => {
    if (eat('(')) { const v = sum(); if (!eat(')')) throw 0; return v; }
    if (eat('√')) { const v = atom(); if (v < 0) throw 0; return Math.sqrt(v); }
    if (eat('π')) return Math.PI;
    const m = /^(\d+(\.\d+)?|\.\d+)/.exec(s.slice(i)); if (!m) throw 0;
    i += m[0].length; return +m[0];
  };
  const post = () => { let v = atom();
    if ('CPHΠ'.includes(s[i] || ' ')) { const op = s[i++], r = atom(); v = op === 'C' ? comb(v, r) : op === 'P' ? perm(v, r) : op === 'Π' ? v ** r : r === 0 ? 1 : comb(v + r - 1, r); }
    while (eat('!')) v = fact(v);
    return v; };
  const sign = () => eat('-') ? -sign() : eat('+') ? sign() : pow();
  const pow = () => { const v = post(); return eat('^') ? v ** sign() : v; };
  const prod = () => { let v = sign(), div = false;
    for (;;) {
      if (eat('*')) v *= sign();
      else if (s[i] === '/') { if (div) throw 0; div = true; i++; v /= sign(); } // '3/1/1'은 나눗셈이 아니라 묶음 표시
      else if (/[(√π\d]/.test(s[i] || ' ')) { if (div) throw 0; v *= pow(); } // 2√3, 2(3). '1/2√3'은 애매해요
      else return v;
    } };
  const sum = () => { let v = prod(); for (;;) { if (eat('+')) v += prod(); else if (eat('-')) v -= prod(); else return v; } };
  try { const v = sum(); return i === s.length && Number.isFinite(v) ? v : null; } catch { return null; }
}
const sameVal = (a, b) => a === b || (!(Number.isSafeInteger(a) && Number.isSafeInteger(b)) && Math.abs(a - b) <= 1e-12 * Math.max(Math.abs(a), Math.abs(b)));
/* 글자가 같거나 계산한 값이 같으면 정답. 쉼표로 적은 정답끼리 값이 서로 다르면(예: 3/1/1,311) 계산하지 않아요. */
const blankOk = (k, a) => { const ks = String(k ?? '').split(',').filter(x => norm(x));
  if (ks.some(x => norm(x) === norm(a))) return true;
  const v = calc(a); if (v === null) return false;
  if (ks.some(x => (x.match(/\//g) || []).length > 1)) return false;
  const vs = ks.map(calc).filter(x => x !== null);
  return vs.length > 0 && vs.every(x => sameVal(x, vs[0])) && sameVal(vs[0], v); };
const bAllOk = (key, ans) => Array.isArray(key) && key.length > 0 && key.every((k, i) => blankOk(k, ans?.[i]));
async function loadBKey(id) { if (S.bkeys[id] !== undefined) return; S.bkeys[id] = 'loading'; try { const x = await getDoc(doc(db, 'bankKeys', id)); S.bkeys[id] = x.exists() ? x.data().ans : 'none'; } catch { S.bkeys[id] = 'none'; } refresh(); }
async function loadBImg(id) { if (S.bimg[id] !== undefined) return; S.bimg[id] = 'loading'; try { const x = await getDoc(doc(db, 'bankImg', id)); S.bimg[id] = x.exists() ? safeImg(x.data().data) || 'gone' : 'gone'; } catch { S.bimg[id] = 'gone'; } refresh(); }
const bImgTag = (q, cls = 'bimg') => { if (!q.hasImg) return ''; const d = S.bimg[q.id]; if (d === undefined) loadBImg(q.id); return d && d !== 'loading' && d !== 'gone' ? `<img class="${cls}" src="${d}" alt="문제 그림">` : `<p class="note">${d === 'gone' ? '그림이 없어요' : '그림 불러오는 중…'}</p>`; };
const bkeyOf = id => Array.isArray(S.bkeys[id]) ? S.bkeys[id] : null;
/* 숫자 바꿔 내기(variants.js): 한 번이라도 맞힌 교재 빈칸 문제는 다음부터 숫자를 바꿔서 내요.
   바꿔 낸 번호는 제출할 때 hist의 v에 남겨서, 나중에도 학생이 푼 숫자 그대로 보여 주고 채점해요.
   선생님이 고친 문제는 바꾸지 않아요(고친 내용과 어긋날 수 있어요). */
const canVary = q => !q.edited && !q.hasImg && hasVariant(q.id);
const vqOf = (q, v) => { const x = v ? variantOf(q.id, v) : null; return x ? { ...q, text: x.text } : q; };
const vkeyOf = (id, v) => v ? variantOf(id, v)?.ans || null : bkeyOf(id);
/* 이 묶음에서 낼 번호: 0은 원래 문제, null은 전에 맞혔는지 확인하는 중 */
function nextV(q, rid, d) {
  const prev = (attOf(rid, q.id)?.hist || []).filter(h => !(h.day === d.day && (h.set || '') === setKey(d)));
  if (!prev.length || !canVary(q)) return 0;
  if (!prev.some(h => h.v && bAllOk(vkeyOf(q.id, h.v), h.ans))) {
    const key = bkeyOf(q.id);
    if (!key) { if (S.bkeys[q.id] === 'none') return 0; loadBKey(q.id); return null; }
    if (!prev.some(h => !h.v && bAllOk(key, h.ans))) return 0;
  }
  const stem = n => vqOf(q, n).text.split('\n')[0], seen = new Set(prev.map(h => stem(h.v))); let v = seedOf(`${rid}|${q.id}|${d.day}|${setKey(d)}`);
  for (let i = 0; i < 60 && seen.has(stem(v)); i++) v++; // 보기 순서만 바뀐 문제가 아니라 숫자가 다른 문제로
  return v;
}
/* 범위를 안 골랐거나, 고른 범위에 문제가 하나도 없으면(예: 문제은행 분류가 바뀜) 문제은행 전체에서 출제 */
const rangePool = r => { const range = new Set(r?.range || []); return S.bank.filter(q => range.has(bkey(q))); };
/* 학생별 아침 자동 출제 문제 수 (선생님이 정함, 기본 2개) */
const QN_MAX = 10, qnOf = r => Math.min(QN_MAX, Math.max(1, Math.round(+r?.qn) || 2));
const poolFor = r => { const p = rangePool(r); return p.length ? p : S.bank; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* 한 번 낸 문제 묶음(bdaily 문서): 아침 자동 출제는 set이 없고, 선생님이 바로 낸 묶음은 set 값이 있어요. */
const setKey = d => d.set || '';
const hOf = (rid, qid, d) => (attOf(rid, qid)?.hist || []).find(h => h.day === d.day && (h.set || '') === setKey(d));
const setLeft = (rid, d) => (d.qids || []).filter(id => S.bank.some(q => q.id === id) && !hOf(rid, id, d)).length;
/* 학생 화면에 보이는 묶음: 오늘(9시 기준) 나온 묶음 + 선생님이 낸 묶음 중 아직 다 안 푼 것 */
/* 선생님이 바로 낸 묶음은 학생 명단(roster) 문서의 psets에 저장해요 (보안 규칙상 선생님이 bdaily에 쓸 수 없어서). */
const psetsOf = r => (r?.psets || []).map(p => ({ ...p, rid: r.id, id: r.id + '_' + p.day + '_' + p.set }));
const allSets = () => [...S.bdaily, ...S.roster.flatMap(psetsOf)];
const openSets = rid => allSets().filter(d => d.rid === rid && (d.day === qday() || (d.set && setLeft(rid, d) > 0))).sort((a, b) => (b.at || 0) - (a.at || 0));
const autoOn = r => !!r && r.auto !== false;
const hmTxt = at => { const t = new Date(at), h = t.getHours(); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(t.getMinutes()).padStart(2, '0')}`; };
const setTitle = d => d.set ? `${md(ymd(new Date(d.at || Date.now())))} ${hmTxt(d.at || Date.now())}` : '아침 9시';
/* 안 푼 문제·틀린 문제 먼저, 맞힌 지 4일 안 된 문제는 나중에. skip에 든 문제(지금 풀고 있는 문제)는 빼요. */
async function pickQs(rid, r, n, day, skip) {
  const pool = poolFor(r).filter(q => !skip.has(q.id));
  for (const q of pool) if (attOf(rid, q.id) && !bkeyOf(q.id)) { delete S.bkeys[q.id]; await loadBKey(q.id); }
  const pri = [], later = [], recent = [];
  for (const q of pool) { const h = attOf(rid, q.id)?.hist || [], last = h[h.length - 1];
    if (!last) { pri.push(q); continue; }
    if (!bAllOk(vkeyOf(q.id, last.v), last.ans)) pri.push(q); else if ((pd(day) - pd(last.day)) / 864e5 > 4) later.push(q); else recent.push(q); }
  // 문제가 모자라면 최근에 맞힌 문제로라도 채워요
  return [...shuffle(pri), ...shuffle(later), ...shuffle(recent)].slice(0, n).map(q => q.id);
}
async function ensureDaily() {
  if (S.view !== 'student' || !S.profile || !S.ld.bank || !S.ld.batt || !S.ld.bdaily) return;
  const rid = S.profile.rid, day = qday(), id = rid + '_' + day;
  if (!autoOn(S.roster[0])) return; // 선생님이 아침 자동 출제를 꺼 둔 학생
  if (S.bdaily.some(d => d.id === id) || S.dailyBusy === id) return;
  if (!poolFor(S.roster[0]).length) return;
  S.dailyBusy = id;
  try {
    const pick = await pickQs(rid, S.roster[0], qnOf(S.roster[0]), day, new Set(openSets(rid).flatMap(d => d.qids || [])));
    if (pick.length) await setDoc(doc(db, 'bdaily', id), { rid, day, qids: pick, at: Date.now() });
  } catch (e) { console.error(e); }
}
/* 선생님이 [지금 문제 내기]를 누르면 고른 학생마다 바로 새 묶음을 만들어요. */
async function pushNow(btn) {
  const m = $('#bpmsg'), ids = [...S.bsel].filter(id => S.roster.some(r => r.id === id)), n = Math.min(10, Math.max(1, +$('#bpn')?.value || 2));
  if (!ids.length) { m.textContent = '받을 학생을 골라 주세요.'; return; }
  btn.disabled = true; m.textContent = '문제 고르는 중…';
  const day = qday(), at = Date.now(), set = 'm' + at.toString(36), sent = [], none = [];
  try {
    for (const rid of ids) { const r = S.roster.find(x => x.id === rid);
      const pick = await pickQs(rid, r, n, day, new Set(openSets(rid).flatMap(d => d.qids || [])));
      if (!pick.length) { none.push(r.name); continue; }
      // 2주 넘은 묶음은 다 풀었으면 정리하고, 최근 30묶음까지만 남겨요
      const keep = (r.psets || []).filter(p => shift(p.day, 14) >= day || setLeft(rid, { ...p, rid }) > 0).slice(-29);
      await updateDoc(doc(db, 'roster', rid), { psets: [...keep, { day, set, qids: pick, at }] }); sent.push(r.name); }
    m.textContent = (sent.length ? `${sent.join(', ')}에게 ${n}문제씩 냈어요.` : '') + (none.length ? ` ${none.join(', ')}: 낼 문제가 없어요.` : '');
  } catch (e) { m.textContent = ''; fail(e); } finally { btn.disabled = false; }
}
function bqHTML(q0, rid, d, mode, i) {
  const done = hOf(rid, q0.id, d), nv = done ? done.v || 0 : nextV(q0, rid, d);
  if (nv === null) return `<div class="qq"><h3>${i + 1}번</h3><p class="note">문제 불러오는 중…</p></div>`;
  const q = vqOf(q0, nv), labels = q.labels || [''], sk = ` data-set="${esc(d.id)}"`;
  let body;
  const mc = mcOf(q), tf = tfOf(q);
  if (done && tf) { const key = vkeyOf(q.id, nv); if (!key) loadBKey(q.id); const all = key && bAllOk(key, done.ans);
    body = `${key ? `<p class="bres"><span class="${all ? 'mo' : 'mx'}">${all ? '○ 다 맞았어요!' : '× 틀린 보기가 있어요'}</span></p>` : ''}${tf.items.map((it, j) => { const ok = key && blankOk(key[j], done.ans?.[j]);
      return `<div class="tfi"><p class="tft">${esc(it.c)}. ${esc(it.t)}</p><p class="tfr">내 답 <b>${esc(done.ans?.[j] || '(안 고름)')}</b> ${key ? (ok ? '<span class="mo">○</span>' : `<span class="mx">×</span> 정답 <b>${esc(String(key[j]).split(',')[0])}</b>`) : ''}</p></div>`; }).join('')}`; }
  else if (done) { const key = vkeyOf(q.id, nv); if (!key) loadBKey(q.id); const all = key && bAllOk(key, done.ans);
    body = `<p class="bres">${key ? `<span class="${all ? 'mo' : 'mx'}">${all ? (mc ? '○ 맞았어요!' : '○ 다 맞았어요!') : (mc ? '× 틀렸어요' : '× 틀린 빈칸이 있어요')}</span><br>` : ''}${labels.map((l, j) => { const ok = key && blankOk(key[j], done.ans?.[j]);
      return `${esc(ansLabel(l, j) || '내 답')}: <b>${esc(done.ans?.[j] ? bShow(q, done.ans[j]) : '(안 씀)')}</b> ${key ? (ok ? '<span class="mo">○</span>' : `<span class="mx">×</span> 정답 <b>${esc(bShow(q, String(key[j]).split(',')[0]))}</b>`) : ''}`; }).join('<br>')}</p>`; }
  else if (mode === 'student' && tf) { const A = S.bans[q.id] || [];
    body = tf.items.map((it, j) => `<div class="tfi"><p class="tft">${esc(it.c)}. ${esc(it.t)}</p><div class="choices tf">${['참', '거짓'].map(v => `<button type="button" data-btf="${esc(q.id)}" data-bi="${j}" data-v="${v}" aria-pressed="${A[j] === v}">${v}</button>`).join('')}</div></div>`).join('') + `<div class="row"><button class="pri" data-act="bsub" data-id="${esc(q.id)}"${sk}>전체 제출</button></div>`; }
  else if (mode === 'student' && mc) { const A = S.bans[q.id] || [];
    body = `<div class="choices">${mc.opts.map(o => `<button type="button" class="full" data-bmc="${esc(q.id)}" data-v="${o.c}" aria-pressed="${A[0] === o.c}">${o.c} ${esc(o.t)}</button>`).join('')}</div><div class="row"><button class="pri" data-act="bsub" data-id="${esc(q.id)}"${sk}>제출</button></div>`; }
  else if (mode === 'student') { const A = S.bans[q.id] || [];
    body = labels.map((l, j) => `<label class="bl"><span>${esc(l || `빈칸 ${j + 1}`)}</span><input id="bq_${esc(q.id)}_${j}" data-bq="${esc(q.id)}" data-bi="${j}" value="${esc(A[j] || '')}" autocomplete="off" placeholder="답"></label>`).join('') + `<div class="row"><button class="pri" data-act="bsub" data-id="${esc(q.id)}"${sk}>제출</button></div>`; }
  else body = '<p class="note">아직 안 풀었어요</p>';
  const kid = mode !== 'view'; // 학생 화면(선생님 미리보기 포함). 학부모 화면은 'view'
  const raw = tf && (done || mode === 'student') ? tf.stem : mc && !done && mode === 'student' ? mc.stem : bText(q), qtext = kid ? noTag(raw) : raw;
  return `<div class="qq ${tf ? '' : 'split'}"><div><h3>${i + 1}번${kid ? '' : ` <span class="src">${esc(q.cat)} · ${esc(q.sub)}</span>`}</h3>${bImgTag(q)}${qtext ? `<p class="qt">${esc(qtext)}</p>` : ''}</div><div>${body}</div></div>`;
}
function dailyHTML(rid, mode) {
  const r = S.roster.find(x => x.id === rid), sets = openSets(rid), out = [];
  if (!sets.some(d => !d.set) && autoOn(r) && poolFor(r).length) out.push(`<div class="panel">${mode === 'view' ? '<h2 style="margin-top:0">오늘의 빈칸 퀴즈</h2>' : ''}<p class="note">${mode === 'student' ? '문제를 준비하고 있어요…' : '아직 오늘 문제를 열지 않았어요.'}</p></div>`);
  for (const d of sets) { const qs = (d.qids || []).map(id => S.bank.find(q => q.id === id)).filter(Boolean);
    // 학생 화면에서는 묶음 제목과 나온 시간을 보여 주지 않아요(학부모 화면에만)
    const head = mode !== 'view' ? '' : `<h2 style="margin-top:0">${d.set ? '선생님이 낸 빈칸 퀴즈' : '오늘의 빈칸 퀴즈'}</h2><p class="note" style="margin-top:0">${d.set ? `${setTitle(d)}에 나왔어요.` : '매일 아침 9시에 새 문제가 나와요.'}</p>`;
    out.push(`<div class="panel qset">${head}${qs.map((q, i) => bqHTML(q, rid, d, mode, i)).join('') || '<p class="note">문제가 지워졌어요.</p>'}</div>`); }
  return out.join('');
}
const dailyLeft = rid => openSets(rid).reduce((n, d) => n + setLeft(rid, d), 0);
function wrongItems(rid) {
  const out = [];
  for (const a of S.batt.filter(x => x.rid === rid)) { const q = S.bank.find(b => b.id === a.qid), last = a.hist?.[a.hist.length - 1]; if (!q || !last) continue;
    const key = vkeyOf(q.id, last.v); if (!key) { loadBKey(q.id); continue; } if (!bAllOk(key, last.ans)) out.push({ k: 'b:' + q.id, q: vqOf(q, last.v), last, key, at: last.at }); }
  return out;
}
function wnCount(rid) { const wn = wnOf(rid); return wrongItems(rid).filter(w => !wn[w.k]?.ok).length + wnxOf(rid).filter(x => !x.ok).length; }
const hwFor = (rid, day) => S.hw.filter(h => h.rid === rid && h.date === day).sort((a, b) => (a.at || 0) - (b.at || 0));
const lateFor = (rid, done) => S.hw.filter(h => h.rid === rid && h.date < today() && !done[h.id]).sort((a, b) => String(a.date).localeCompare(String(b.date)) || (a.at || 0) - (b.at || 0));
const hwData = h => { const o = { title: h.title, rid: h.rid, date: h.date, at: h.at || Date.now() }; if (h.reply) { o.reply = h.reply; o.replyAt = h.replyAt || 0; } return o; };
const fail = e => { console.error(e); const p = document.createElement('p'); p.className = 'err'; p.textContent = '문제가 생겼어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'; app.prepend(p); setTimeout(() => p.remove(), 5000); };
async function save(fn, btn) { if (btn) btn.disabled = true; try { await fn(); return true; } catch (e) { fail(e); return false; } finally { if (btn) btn.disabled = false; } }
function arm(b, go, text = '한 번 더 누르면 삭제') { if (b.dataset.armed !== undefined) { go(); return; } b.dataset.armed = ''; const o = b.textContent; b.textContent = text; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = o; } }, 3000); }

/* ---------- 숙제 그림 ---------- */
function ring(p) { const r = 62, c = 2 * Math.PI * r; return `<svg viewBox="0 0 148 148" aria-hidden="true"><circle cx="74" cy="74" r="${r}" fill="none" stroke="var(--line)" stroke-width="14"/><circle cx="74" cy="74" r="${r}" fill="none" stroke="var(--yel)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}"/></svg>`; }
const dayNav = () => `<div class="dnav"><button data-day="-1" aria-label="이전 날">◀</button><b>${md(S.day)}${S.day === today() ? ' · 오늘' : ''}</b><button data-day="1" aria-label="다음 날">▶</button>${S.day !== today() ? '<button data-day="0">오늘로</button>' : ''}</div>`;
function item(h, done, notes, mode, showDate) {
  const ok = !!done[h.id], late = !ok && h.date < today(), n = notes[h.id];
  const act = mode === 'student' ? `data-act="tog" data-id="${esc(h.id)}"` : 'disabled';
  const right = ok ? `<div class="due"><small>${clock(done[h.id].at)} 완료</small></div>` : late && !showDate ? '<div class="due"><small class="lt">못 했어요</small></div>' : '';
  let extra = '';
  if (n?.text && S.noteOpen !== h.id) extra += `<p class="nt"><b>${mode === 'student' ? '내 메모' : '학생 메모'}</b>${esc(n.text)}</p>`;
  if (h.reply) extra += `<p class="rp"><b>선생님</b>${esc(h.reply)}</p>`;
  const ph = photosOf(h.rid)[h.id] || [];
  extra += thumbs(ph, mode === 'student');
  if (mode === 'student') extra += S.noteOpen === h.id
    ? `<div class="ned"><textarea id="nt" rows="3" maxlength="500" placeholder="예) 5번 못 풀었어요 / 3번은 이렇게 생각했는데 답이 안 나와요">${esc(n?.text || '')}</textarea><div class="row" style="margin-top:6px"><button class="mini pri" data-act="nsave" data-id="${esc(h.id)}">메모 저장</button><button class="mini" data-act="nclose">취소</button></div></div>`
    : `<button class="nb" data-act="nopen" data-id="${esc(h.id)}">${n?.text ? '메모 고치기' : '메모 쓰기'}</button>${ph.length < 3 ? `<label class="pbtn">사진 올리기<input type="file" accept="image/*" multiple data-ph="${esc(h.id)}"></label>` : ''}`;
  return `<li class="hw ${ok ? 'done' : late ? 'late' : ''}"><button class="chk" ${act} aria-pressed="${ok}" aria-label="${esc(h.title)} 완료 표시">${ok ? '✓' : ''}</button>
  <div class="hb"><b>${esc(h.title)}</b>${showDate ? `<p class="lt">${md(h.date)} 숙제</p>` : ''}${extra}</div>${right}</li>`;
}
const listOr = (arr, done, notes, mode, showDate, empty) => arr.length ? `<ul class="list">${arr.map(h => item(h, done, notes, mode, showDate)).join('')}</ul>` : `<p class="empty">${empty}</p>`;

function hwTabHTML(rid, mode) {
  const r = S.roster.find(x => x.id === rid), done = doneOf(rid), notes = notesOf(rid), list = hwFor(rid, S.day);
  const k = list.filter(h => done[h.id]).length, late = lateFor(rid, done);
  const when = S.day === today() ? '오늘' : md(S.day);
  return `<section class="hero"><div class="ring">${ring(list.length ? k / list.length : 0)}<div class="rn"><b>${k}/${list.length}</b><small>완료</small></div></div>
  <div><h1>${esc(r?.name || '학생')}의 ${when} 수학 숙제</h1><p class="lead">${list.length ? (k === list.length ? '다 끝냈어요. 잘했어요!' : `남은 숙제 ${list.length - k}개`) : '이 날은 숙제가 없어요.'}${late.length ? ` · 밀린 숙제 ${late.length}개` : ''}</p></div></section>
  ${dayNav()}${listOr(list, done, notes, mode, false, '이 날은 숙제가 없어요.')}
  ${late.length ? `<h2>밀린 숙제 ${late.length}개</h2>${listOr(late, done, notes, mode, true, '')}` : ''}`;
}
function parentHwHTML(rid) {
  const r = S.roster.find(x => x.id === rid), done = doneOf(rid), notes = notesOf(rid), late = lateFor(rid, done);
  const td = hwFor(rid, today()), tk = td.filter(h => done[h.id]).length;
  const days = Array.from({ length: 7 }, (_, i) => shift(today(), i - 6));
  let wn = 0, wk = 0;
  const strip = days.map(d => { const its = hwFor(rid, d), k = its.filter(h => done[h.id]).length; wn += its.length; wk += k;
    return `<button class="wd ${d === S.day ? 'on' : ''}" data-goto="${d}" aria-label="${md(d)} 보기"><span>${'일월화수목금토'[pd(d).getDay()]}</span><i style="--p:${its.length ? Math.round(k / its.length * 100) : 0}%"></i><small>${its.length ? `${k}/${its.length}` : '-'}</small></button>`; }).join('');
  const list = hwFor(rid, S.day);
  return `<section class="hero"><div class="ring">${ring(td.length ? tk / td.length : 0)}<div class="rn"><b>${tk}/${td.length}</b><small>오늘</small></div></div>
  <div><h1>${esc(r?.name || '자녀')}의 숙제 현황</h1><p class="lead">${late.length ? `밀린 숙제가 ${late.length}개 있어요. 함께 확인해 주세요.` : '밀린 숙제가 없어요.'}</p>
  <div class="stats"><div class="stat"><b>${tk}/${td.length}</b>오늘 완료</div><div class="stat"><b>${wn ? Math.round(wk / wn * 100) : 0}%</b>최근 7일</div><div class="stat ${late.length ? 'bad' : ''}"><b>${late.length}</b>밀린 숙제</div></div></div></section>
  <div class="week">${strip}</div>
  ${dayNav()}${listOr(list, done, notes, 'view', false, '이 날은 숙제가 없어요.')}
  ${late.length ? `<h2>밀린 숙제</h2>${listOr(late, done, notes, 'view', true, '')}` : ''}`;
}
function quizTabHTML(rid, mode) { return dailyHTML(rid, mode) || '<p class="empty">오늘은 퀴즈가 없어요.</p>'; }
function wnTabHTML(rid, mode) {
  const wn = wnOf(rid), me = mode === 'student', ph = photosOf(rid);
  const items = [...wrongItems(rid).map(w => ({ t: 'b', w, key: w.k, ok: !!wn[w.k]?.ok, memo: wn[w.k]?.memo || '', at: w.at })),
    ...wnxOf(rid).map(x => ({ t: 'x', x, key: 'x:' + x.id, ok: !!x.ok, memo: x.memo || '', at: x.at }))].sort((a, b) => (b.at || 0) - (a.at || 0));
  const left = items.filter(i => !i.ok).length, shown = S.wnAll ? items : items.filter(i => !i.ok);
  const card = it => { const editing = me && S.wnEdit === it.key, pics = it.t === 'x' ? ph['w_' + it.x.id] || [] : [];
    const head = it.t === 'b'
      ? `<span class="src">빈칸 퀴즈 · ${mode === 'view' ? `${esc(it.w.q.cat)} · ${esc(it.w.q.sub)} · ` : ''}${md(it.w.last.day)}</span>${bImgTag(it.w.q)}${it.w.q.text ? `<p class="qt">${esc(mode === 'view' ? bText(it.w.q) : noTag(bText(it.w.q)))}</p>` : ''}<p class="bres">${(it.w.q.labels || ['']).map((l, j) => `${ansLabel(l, j) ? `${esc(ansLabel(l, j))}: ` : ''}내 답 <b>${esc(it.w.last.ans?.[j] ? bShow(it.w.q, it.w.last.ans[j]) : '(안 씀)')}</b> · 정답 <b>${esc(bShow(it.w.q, String(it.w.key[j]).split(',')[0]))}</b>`).join('<br>')}</p>`
      : `<span class="src">직접 추가 · ${clock(it.x.at)}</span><p class="qt"><b>${esc(it.x.title)}</b></p>${thumbs(pics, me)}`;
    const memo = editing
      ? `<textarea id="wnv" rows="3" maxlength="800" placeholder="왜 틀렸는지, 바른 풀이를 적어 봐요">${esc(it.memo)}</textarea><div class="row" style="margin-top:6px"><button class="mini pri" data-act="wnsave" data-id="${esc(it.key)}">저장</button><button class="mini" data-act="wncancel">취소</button></div>`
      : it.memo ? `<p class="nt"><b>풀이 메모</b>${esc(it.memo)}</p>` : '';
    const btns = me && !editing ? `<div class="row" style="margin-top:8px"><button class="mini" data-act="wnedit" data-id="${esc(it.key)}">${it.memo ? '메모 고치기' : '풀이 메모 쓰기'}</button><button class="mini ${it.ok ? '' : 'pri'}" data-act="wnok" data-id="${esc(it.key)}">${it.ok ? '아직 모르겠어요' : '이해했어요 ✓'}</button>${it.t === 'x' ? `${pics.length < 3 ? `<label class="pbtn">사진 올리기<input type="file" accept="image/*" multiple data-ph="w_${esc(it.x.id)}"></label>` : ''}<button class="mini danger" data-act="wndel" data-id="${esc(it.x.id)}">삭제</button>` : ''}</div>` : '';
    return `<div class="wn ${it.ok ? 'ok' : ''}">${it.ok ? '<span class="mo" style="float:right">이해함</span>' : ''}${head}${memo}${btns}</div>`; };
  return `<section class="hero" style="padding-bottom:0"><div><h1>오답노트</h1><p class="lead">${items.length ? (left ? `아직 정리할 문제 ${left}개` : '모두 이해했어요!') : '퀴즈에서 틀린 문제가 여기 모여요.'}</p></div></section>
  <div class="row">${me ? `<button class="pri" data-act="wnadd">${S.wnAdd ? '추가 취소' : '+ 오답 직접 추가'}</button>` : ''}${items.length - left ? `<button data-act="wnall">${S.wnAll ? '모르는 것만 보기' : `이해한 것도 보기 (${items.length - left})`}</button>` : ''}</div>
  ${me && S.wnAdd ? `<div class="wn"><label>어떤 문제인가요?<input id="wxt" maxlength="120" placeholder="예: 교재 32쪽 5번"></label><label style="margin-top:8px">풀이 메모 (선택)<textarea id="wxm" rows="3" maxlength="800" placeholder="왜 틀렸는지, 바른 풀이"></textarea></label><div class="row" style="margin-top:8px"><button class="mini pri" data-act="wnxsave">추가</button></div><p class="note">추가한 뒤에 사진도 올릴 수 있어요.</p></div>` : ''}
  ${shown.length ? shown.map(card).join('') : `<p class="empty">${items.length ? '모두 이해했어요. 잘했어요!' : '아직 오답이 없어요.'}</p>`}`;
}
/* ---------- 동영상 자료 ---------- */
S.media = []; S.medit = null;
function mediaUrl(v) { v = String(v || '').trim(); if (!v) return ''; if (!/^[a-z][a-z\d+.-]*:/i.test(v)) v = 'https://' + v;
  try { const u = new URL(v); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch { return ''; } }
function mediaSite(url) { const h = new URL(url).hostname.replace(/^(www|m)\./, '');
  return /(^|\.)(youtube\.com|youtu\.be)$/.test(h) ? '유튜브' : /(^|\.)desmos\.com$/.test(h) ? '데스모스' : /(^|\.)geogebra\.org$/.test(h) ? '지오지브라' : h; }
/* 앱 안에서 바로 보여 줄 수 있는 주소로 바꿔요. 못 바꾸는 사이트면 null이고, 그때는 새 창으로 열어요. */
function mediaEmbed(url) {
  const u = new URL(url), h = u.hostname.replace(/^(www|m)\./, ''), seg = u.pathname.split('/').filter(Boolean);
  if (h === 'youtu.be' || h === 'youtube.com') {
    const id = h === 'youtu.be' ? seg[0] : seg[0] === 'watch' ? u.searchParams.get('v') : ['shorts', 'embed', 'live'].includes(seg[0]) ? seg[1] : '';
    if (!/^[\w-]{6,20}$/.test(id || '')) return null;
    const t = String(u.searchParams.get('t') || u.searchParams.get('start') || '').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/), at = t ? (+t[1] || 0) * 3600 + (+t[2] || 0) * 60 + (+t[3] || 0) : 0;
    return { src: `https://www.youtube.com/embed/${id}?playsinline=1&rel=0${at ? `&start=${at}` : ''}`, vid: true };
  }
  if (h === 'desmos.com' && ['calculator', '3d', 'geometry'].includes(seg[0]) && seg[1]) {
    const full = `https://www.desmos.com/${seg[0]}/${seg[1]}?lang=ko`;
    return seg[0] === 'calculator' ? { src: `https://www.desmos.com/calculator/${seg[1]}?embed&lang=ko`, full } : { src: full };
  }
  if (h === 'geogebra.org' && ['m', 'material'].includes(seg[0])) { const id = seg[0] === 'm' ? seg[1] : seg[seg.length - 1]; return /^\w+$/.test(id || '') ? { src: `https://www.geogebra.org/material/iframe/id/${id}` } : null; }
  if (h === 'drive.google.com' && seg[0] === 'file' && seg[1] === 'd' && seg[2]) return { src: `https://drive.google.com/file/d/${seg[2]}/preview` };
  if (u.protocol === 'https:' && /\.(mp4|webm|mov)$/i.test(u.pathname)) return { src: url, file: true, vid: true };
  return null;
}
function mediaCard(m, btns = '') { const url = mediaUrl(m.url); if (!url && !btns) return '';
  const inApp = url && mediaEmbed(url), body = `<i aria-hidden="true">▶</i><span><b>${esc(m.text)}</b><small>${url ? esc(mediaSite(url)) + (inApp ? '' : ' · 새 창에서 열려요') : '링크를 다시 넣어 주세요'}</small>${m.note ? `<em>${esc(m.note)}</em>` : ''}</span>`;
  return `<li>${inApp ? `<button type="button" class="mda" data-mv="${esc(m.id)}">${body}</button>` : `<a class="mda"${url ? ` href="${esc(url)}" target="_blank" rel="noopener noreferrer"` : ''}>${body}</a>`}${btns}</li>`; }
/* 보는 창은 #app 밖에 둬서, 뒤에서 화면이 새로 그려져도 영상이 처음으로 돌아가지 않아요. */
function closeMedia() { $('#mdv')?.remove(); }
function openMedia(id) {
  const m = S.media.find(x => x.id === id), url = m && mediaUrl(m.url), e = url && mediaEmbed(url); if (!e) return; closeMedia();
  const d = document.createElement('dialog'); d.id = 'mdv'; d.setAttribute('aria-label', m.text);
  d.innerHTML = `<div class="mvh"><b>${esc(m.text)}</b>${e.full ? '<button type="button" data-mvfull aria-pressed="false">수식 보기</button>' : ''}<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">새 창</a><button type="button" class="mvx" data-mvx>닫기</button></div>
  <div class="mvb${e.vid ? ' vid' : ''}">${e.file ? `<video src="${esc(e.src)}" controls playsinline></video>` : `<iframe src="${esc(e.src)}" title="${esc(m.text)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`}</div>`;
  d.addEventListener('close', () => d.remove());
  const f = d.querySelector('[data-mvfull]');
  if (f) f.onclick = () => { const on = f.getAttribute('aria-pressed') !== 'true'; f.setAttribute('aria-pressed', on); f.textContent = on ? '그래프만 보기' : '수식 보기'; d.querySelector('iframe').src = on ? e.full : e.src; };
  document.body.append(d); d.showModal();
}
function mediaTabHTML() { return S.media.length ? `<ul class="adm" style="margin-top:16px">${S.media.map(m => mediaCard(m)).join('')}</ul>` : '<p class="empty">아직 올라온 자료가 없어요.</p>'; }
function mediaForm(m) {
  S.medit = m ? m.id : null; $('#mdt').value = m?.text || ''; $('#mdu').value = m?.url || ''; $('#mdn').value = m?.note || '';
  $('#mdh').textContent = m ? '자료 수정' : '동영상 자료 넣기'; $('#mds').textContent = m ? '수정 저장' : '자료 넣기'; $('#mdc').hidden = !m; $('#mdmsg').textContent = '';
}
function mediaRefresh() {
  $('#mdlist').innerHTML = S.media.length ? S.media.map(m => mediaCard(m, `<div class="row" style="margin-top:8px"><button class="mini" data-act="mdedit" data-id="${esc(m.id)}">${S.medit === m.id ? '수정 중' : '수정'}</button><button class="mini danger" data-act="mddel" data-id="${esc(m.id)}">삭제</button></div>`)).join('') : '<p class="empty">아직 넣은 자료가 없어요. 위에서 첫 자료를 넣어 보세요.</p>';
}
function studentHTML(rid, mode) {
  const r = S.roster.find(x => x.id === rid), done = doneOf(rid);
  const hwLeft = hwFor(rid, today()).filter(h => !done[h.id]).length + lateFor(rid, done).length;
  const qLeft = dailyLeft(rid), wLeft = wnCount(rid);
  const todayCl = r && lessonsOn(r, today()).some(l => !isPast({ d: today(), ...l })) ? '오늘' : 0;
  const tabs = [['hw', '숙제', hwLeft], ['qz', '퀴즈', qLeft], ['wn', '오답노트', wLeft], ['cl', '수업', todayCl], ['md', '동영상', 0]];
  const body = S.stab === 'qz' ? quizTabHTML(rid, mode) : S.stab === 'wn' ? wnTabHTML(rid, mode) : S.stab === 'cl' ? classTabHTML(rid, mode) : S.stab === 'md' ? mediaTabHTML() : mode === 'view' ? parentHwHTML(rid) : hwTabHTML(rid, mode);
  return `<nav class="tabs stabs" role="tablist">${tabs.map(([k, t, n]) => `<button role="tab" data-stab="${k}" aria-selected="${S.stab === k}">${t}${n ? `<span class="bd">${n}</span>` : ''}</button>`).join('')}</nav>` + body;
}
const parentHTML = rid => studentHTML(rid, 'view');

/* ---------- 첫 화면 ---------- */
function landing(errText = '') {
  const p = S.pick;
  app.innerHTML = `<section class="join"><h1>${esc(NAME)}</h1><p class="lead">누구인지 고르고 시작하세요.</p>
  <div class="seg" role="group" aria-label="역할">${[['student', '학생', '코드로 시작'], ['parent', '학부모', '코드로 시작'], ['admin', '선생님', '로그인']].map(([k, t, s]) => `<button type="button" data-pick="${k}" aria-pressed="${p === k}">${t}<small>${s}</small></button>`).join('')}</div>
  ${p === 'admin' ? `<form id="af"><div class="grid"><label>이메일<input id="ae" type="email" required autocomplete="username"></label><label>비밀번호<input id="ap" type="password" required autocomplete="current-password"></label></div>
    <div class="row"><button class="pri" type="submit" style="flex:1">로그인</button><button type="button" class="ghost" id="areset">비밀번호를 잊었어요</button></div>`
    : `<form id="jf"><label>${p === 'student' ? '학생' : '학부모'} 코드 6자리<input id="jc" required maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="선생님께 받은 코드" style="text-transform:uppercase;letter-spacing:.1em"></label>
    <div class="row"><button class="pri" type="submit" style="flex:1">시작하기</button></div>`}
  <p class="err" id="jerr" role="alert">${esc(errText)}</p></form></section>`;
}
async function joinWithCode(code, role, btn) {
  const err = $('#jerr'); btn.disabled = true; err.textContent = '';
  try {
    if (!auth.currentUser) await signInAnonymously(auth);
    const c = await getDoc(doc(db, 'codes', code));
    if (!c.exists()) { err.textContent = '코드를 찾을 수 없어요. 다시 확인해 주세요.'; return; }
    if (c.data().role !== role) { err.textContent = `이 코드는 ${role === 'student' ? '학부모' : '학생'}용이에요. 위에서 역할을 바꿔 주세요.`; return; }
    await setDoc(doc(db, 'people', auth.currentUser.uid), { role, rid: c.data().rid, code, at: Date.now() });
    await loadProfile(auth.currentUser);
  } catch (e) { console.error(e); err.textContent = '연결에 문제가 있어요. 잠시 후 다시 시도해 주세요.'; }
  finally { if (btn.isConnected) btn.disabled = false; }
}
const AUTH_ERR = { 'auth/invalid-credential': '이메일이나 비밀번호가 맞지 않아요.', 'auth/wrong-password': '비밀번호가 맞지 않아요.', 'auth/user-not-found': '등록된 계정이 없어요.', 'auth/too-many-requests': '시도가 너무 많아요. 잠시 후 다시 해 주세요.', 'auth/operation-not-allowed': 'Firebase에서 이메일/비밀번호 로그인을 켜 주세요.' };

/* ---------- 관리자 ---------- */
const chipsHTML = (set, attr) => S.roster.length ? `<button type="button" ${attr}="all" aria-pressed="${S.roster.length > 0 && set.size === S.roster.length}">전체</button>` + byName().map(r => `<button type="button" ${attr}="${esc(r.id)}" aria-pressed="${set.has(r.id)}">${esc(r.name)}</button>`).join('') : '<span class="note">먼저 [학생·학부모] 탭에서 학생을 추가해 주세요.</span>';
function adminFrame() {
  app.innerHTML = `<nav class="tabs" role="tablist">${[['ov', '현황'], ['hw', '숙제 관리'], ['bk', '문제은행'], ['md', '동영상 자료'], ['cl', '수업'], ['st', '학생·학부모'], ['pv', '미리보기']].map(([k, t]) => `<button role="tab" data-tab="${k}" aria-selected="${S.tab === k}">${t}</button>`).join('')}</nav><div id="tb"></div>`;
  const tb = $('#tb');
  if (S.tab === 'ov') {
    tb.innerHTML = `<div id="ovbody"></div>`;
  } else if (S.tab === 'cl') {
    tb.innerHTML = `<div id="clbody"></div>`;
  } else if (S.tab === 'bk') {
    const cats = Object.keys(CATS), c0 = CATS[S.bdraft.cat] ? S.bdraft.cat : cats[0];
    S.bedit = null; S.bdraft.keep = false; S.bdraft.img = '';
    tb.innerHTML = `<div class="panel"><h2 style="margin-top:0">지금 문제 내기</h2><p class="note" style="margin-top:0">고른 학생에게 바로 빈칸 문제가 나가요. 학생마다 아래 '학생별 출제 범위'에서, 안 푼 문제·틀린 문제부터 골라요. 학생이 앱을 열면 보여요.</p>
    <fieldset class="pick"><legend>받을 학생</legend><div class="chips" id="bpwho"></div></fieldset>
    <div class="row"><label class="il">문제 수<select id="bpn" style="width:auto">${Array.from({ length: 10 }, (_, i) => `<option${i === 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label><button type="button" class="pri" data-bact="push">지금 문제 내기</button><span class="note" id="bpmsg" role="status"></span></div>
    <h3>아침 9시 자동 출제</h3><p class="note" style="margin-top:0">파란색인 학생에게만 매일 아침 9시에 문제가 자동으로 나가요. 문제 수는 아래 학생별 출제 범위에서 학생 이름을 눌러 정해요(기본 2문제). 눌러서 끄고 켤 수 있어요.</p><div class="chips" id="bpauto"></div></div>
    <form class="panel" id="bkf"><h2 style="margin-top:0" id="bkfh">빈칸 문제 넣기</h2>
    <div class="grid"><label>대분류<select id="bcat">${cats.map(c => `<option${c === c0 ? ' selected' : ''}>${c}</option>`).join('')}</select></label><label>소분류<select id="bsub">${CATS[c0].map(x => `<option${x === S.bdraft.sub ? ' selected' : ''}>${x}</option>`).join('')}</select></label></div>
    <label style="margin-top:12px">문제 그림 (수식을 쓴 이미지·교재 사진)<input type="file" id="bimgin" accept="image/*"></label><div id="bprev"></div>
    <label style="margin-top:12px">문제 글 (선택)<textarea id="btext" rows="2" maxlength="600" placeholder="그림만으로 충분하면 비워도 돼요"></textarea></label>
    <div id="bbl"></div><div class="row"><button type="button" class="mini" data-bact="add">+ 빈칸 추가</button></div>
    <div class="row"><button class="pri" type="submit" id="bsave">문제 저장</button><button type="button" id="bcancel" data-bact="cancel" hidden>수정 취소</button><span class="note" id="bmsg" role="status"></span></div></form>
    <h2>학생별 출제 범위</h2><p class="note">체크한 범위에서 매일 아침 9시에 정한 개수(기본 2문제)만큼 자동으로 나가요. 학생 이름을 눌러 하루 문제 수와 범위를 고르세요. 아무것도 체크하지 않으면 문제은행 전체에서 나가요. 안 푼 문제·틀린 문제가 먼저 나오고, 맞힌 문제는 4일 동안 안 나와요.</p><ul class="adm" id="bkrange"></ul>
    <h2>빈칸 퀴즈 결과 (오늘 · 아직 안 끝난 것)</h2><ul class="adm" id="bkres"></ul>
    <h2>문제 목록</h2><div class="row" style="margin-top:0"><select id="bkfilter" style="width:auto">${filterOpts()}</select><span class="note" id="bimsg" role="status">${esc(S.bimsg)}</span></div><ul class="adm" id="bklist"></ul>`;
    renderBlanks([{ l: '', a: '' }]);
  } else if (S.tab === 'hw') {
    tb.innerHTML = `<div id="inbox"></div><form class="panel" id="hwf"><h2 style="margin-top:0">수학 숙제 내기</h2>
    <div class="grid"><label>날짜<input id="fd" type="date" required value="${S.day}"></label></div>
    <fieldset class="pick"><legend>받을 학생 (여러 명 고를 수 있어요)</legend><div class="chips" id="who"></div></fieldset>
    <label>숙제 내용 · 한 줄에 하나씩<textarea id="fx" required rows="3" placeholder="익힘책 24~25쪽&#10;연산 문제지 2장"></textarea></label>
    <div class="row"><button class="pri" type="submit">숙제 내기</button><span class="note" id="fmsg" role="status"></span></div></form>
    <div id="dnav"></div><ul class="adm" id="daybody"></ul>`;
  } else if (S.tab === 'md') {
    S.medit = null;
    tb.innerHTML = `<form class="panel" id="mdf"><h2 style="margin-top:0" id="mdh">동영상 자료 넣기</h2><p class="note" style="margin-top:0">유튜브 영상, 데스모스 그래프처럼 링크가 있는 자료를 넣으면 모든 학생과 학부모의 [동영상] 탭에서 바로 볼 수 있어요.</p>
    <label>제목<input id="mdt" required maxlength="80" placeholder="예: 이차함수 그래프 움직여 보기"></label>
    <label style="margin-top:12px">링크<input id="mdu" required maxlength="1000" inputmode="url" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="https://www.desmos.com/calculator/…"></label>
    <label style="margin-top:12px">설명 (선택)<textarea id="mdn" rows="2" maxlength="300" placeholder="예: a 값을 움직이면서 그래프가 어떻게 바뀌는지 보세요"></textarea></label>
    <div class="row"><button class="pri" type="submit" id="mds">자료 넣기</button><button type="button" id="mdc" data-act="mdcancel" hidden>수정 취소</button><span class="note" id="mdmsg" role="status"></span></div></form>
    <h2>자료 목록</h2><ul class="adm" id="mdlist"></ul>`;
  } else if (S.tab === 'st') {
    tb.innerHTML = `<form class="panel" id="stf"><h2 style="margin-top:0">학생 추가</h2><div class="row" style="margin-top:0"><input id="sn" required maxlength="20" placeholder="학생 이름" style="flex:1 1 200px"><button class="pri" type="submit">추가</button></div>
    <p class="note">학생마다 학생 코드와 학부모 코드가 만들어져요. 앱 주소와 함께 코드를 보내 주세요.</p></form>
    <h2>학생 명단</h2><ul class="adm" id="stlist"></ul>`;
  } else {
    tb.innerHTML = `<div class="panel"><label>미리 볼 학생<select id="pvsel"></select></label><p class="note">학생과 학부모에게 보이는 화면이에요. 여기서는 체크할 수 없어요.</p></div><div class="pv" id="pvbody"></div>`;
  }
}
function pendingNotes() { const pend = []; for (const r of S.roster) { const ns = notesOf(r.id); for (const [hid, n] of Object.entries(ns)) { const h = S.hw.find(x => x.id === hid); if (h && n.text && (!h.reply || (h.replyAt || 0) < (n.at || 0))) pend.push({ r, h, n }); } } return pend; }
function renderBlanks(list) {
  $('#bbl').innerHTML = list.map((b, j) => `<div class="addrow" data-bj="${j}"><span class="il">빈칸 ${j + 1}</span><input data-bf="l" value="${esc(b.l)}" maxlength="20" placeholder="이름 (선택) 예: (가)" style="width:9.5em"><input data-bf="a" value="${esc(b.a)}" maxlength="100" placeholder="정답 (여러 개 인정하면 쉼표)" style="flex:1 1 12em"><button type="button" class="mini" data-bact="del" data-j="${j}" aria-label="빈칸 삭제"${list.length < 2 ? ' disabled' : ''}>×</button></div>`).join('');
}
function bankForm(q) {
  S.bedit = q ? q.id : null; S.bdraft.img = ''; S.bdraft.keep = !!q?.hasImg; $('#bimgin').value = '';
  const cat = q && CATS[q.cat] ? q.cat : CATS[S.bdraft.cat] ? S.bdraft.cat : Object.keys(CATS)[0];
  $('#bcat').value = cat; $('#bsub').innerHTML = CATS[cat].map(x => `<option>${x}</option>`).join('');
  if (q && CATS[cat].includes(q.sub)) $('#bsub').value = q.sub; else if (!q && S.bdraft.sub && CATS[cat].includes(S.bdraft.sub)) $('#bsub').value = S.bdraft.sub;
  $('#btext').value = q?.text || '';
  const key = q ? bkeyOf(q.id) || [] : [];
  renderBlanks(q ? (q.labels || ['']).map((l, j) => ({ l: l || '', a: key[j] ?? '' })) : [{ l: '', a: '' }]);
  $('#bprev').innerHTML = q?.hasImg ? `<span id="bold">${bImgTag(q)}</span><button type="button" class="mini" data-bact="noimg">그림 빼기</button><p class="note">새 그림을 고르면 바뀌어요.</p>` : '';
  $('#bkfh').textContent = q ? `문제 수정 · ${q.cat} · ${q.sub}` : '빈칸 문제 넣기';
  $('#bsave').textContent = q ? '수정 저장' : '문제 저장'; $('#bcancel').hidden = !q; $('#bmsg').textContent = '';
}
const readBlanks = () => [...document.querySelectorAll('#bbl [data-bj]')].map(r => ({ l: r.querySelector('[data-bf=l]').value, a: r.querySelector('[data-bf=a]').value }));
function bankRefresh() {
  catsSync();
  const bo = $('#bold'), eq = S.bedit && S.bank.find(x => x.id === S.bedit); if (bo && eq && S.bdraft.keep && !S.bdraft.img && !bo.querySelector('img')) bo.innerHTML = bImgTag(eq);
  const all = S.bank.slice().sort((a, b) => (b.at || 0) - (a.at || 0)), f = S.bkf;
  const keep = { ...Object.fromEntries([...document.querySelectorAll('#bkrange details')].map(d => [d.dataset.rid, d.open])) };
  $('#bkrange').innerHTML = S.roster.length ? byName().map(r => { const set = new Set(r.range || []), n = S.bank.filter(q => set.has(bkey(q))).length, live = [...set].filter(hasCat).length;
    return `<li data-rid="${esc(r.id)}"><details${keep[r.id] ? ' open' : ''} data-rid="${esc(r.id)}"><summary style="margin:0;color:var(--ink)"><b>${esc(r.name)}</b> <span class="note" style="margin:0">하루 ${qnOf(r)}문제 · ${set.size && n ? `${live}개 단원 · 문제 ${n}개` : set.size ? `고른 범위에 문제가 없어서 전체 ${S.bank.length}문제에서 나가요 · 범위를 다시 골라 주세요` : `전체 범위 · 문제 ${S.bank.length}개`}</span></summary><div class="rng"><label class="ck" style="margin-bottom:8px"><b>하루 문제 수</b> <select data-qn style="width:auto">${Array.from({ length: QN_MAX }, (_, i) => i + 1).map(k => `<option value="${k}"${k === qnOf(r) ? ' selected' : ''}>${k}개</option>`).join('')}</select></label>${Object.entries(CATS).map(([c, subs]) => { const on = subs.filter(x => set.has(c + '/' + x)).length;
      return `<div class="rg"><label class="ck"><input type="checkbox" data-rc="${c}"${on === subs.length ? ' checked' : ''}${on && on < subs.length ? ' data-mixed="1"' : ''}><b>${c}</b></label>${subs.map(x => `<label class="ck"><input type="checkbox" data-rs="${c}/${x}"${set.has(c + '/' + x) ? ' checked' : ''}>${x}</label>`).join('')}</div>`; }).join('')}</div></details></li>`; }).join('') : '<p class="empty">먼저 학생을 추가해 주세요.</p>';
  document.querySelectorAll('[data-mixed]').forEach(el => { el.indeterminate = true; });
  for (const id of [...S.bsel]) if (!S.roster.some(r => r.id === id)) S.bsel.delete(id);
  $('#bpwho').innerHTML = chipsHTML(S.bsel, 'data-bsel');
  $('#bpauto').innerHTML = chipsHTML(new Set(S.roster.filter(autoOn).map(r => r.id)), 'data-bauto');
  $('#bkres').innerHTML = S.roster.length ? byName().map(r => { const sets = openSets(r.id);
    if (!sets.length) return `<li><b>${esc(r.name)}</b> <span class="note" style="margin:0">${!poolFor(r).length ? '문제은행이 비어 있어요' : autoOn(r) ? '아직 오늘 문제를 안 열었어요' : '오늘 나간 문제가 없어요 (아침 자동 출제 꺼짐)'}</span></li>`;
    return `<li><b>${esc(r.name)}</b>${sets.map(d => `<br><span class="note" style="margin:0">${setTitle(d)}</span> ` + (d.qids || []).map(id => { const q = S.bank.find(x => x.id === id), h = hOf(r.id, id, d); if (!q) return '삭제된 문제';
      return `${esc(q.sub)} ${h ? (bAllOk(vkeyOf(id, h.v), h.ans) ? '<span class="mo">○</span>' : '<span class="mx">×</span>') : '<span class="note" style="margin:0">안 품</span>'}`; }).join(' · ')).join('')}</li>`; }).join('') : '';
  const list = all.filter(q => !f || (f.includes('/') ? bkey(q) === f : q.cat === f));
  $('#bklist').innerHTML = list.length ? list.map(q => { const key = bkeyOf(q.id) || [], tries = S.batt.flatMap(a => a.qid === q.id ? a.hist || [] : []), ok = tries.filter(h => bAllOk(vkeyOf(q.id, h.v), h.ans)).length;
    return `<li><div class="bkit">${q.hasImg ? bImgTag(q, 'bthumb') : ''}<div class="bb"><div class="ah"><span class="src">${esc(q.cat)} · ${esc(q.sub)}</span><span class="sp"><button class="mini" data-bact="edit" data-id="${esc(q.id)}"${S.bedit === q.id ? ' aria-pressed="true"' : ''}>${S.bedit === q.id ? '수정 중' : '수정'}</button> <button class="mini danger" data-act="bdel" data-id="${esc(q.id)}">삭제</button></span></div>
    ${q.text ? `<p class="qt" style="margin:4px 0">${esc(bText(q))}</p>` : ''}<p class="meta">정답: ${(q.labels || ['']).map((l, j) => `${esc(l || `빈칸 ${j + 1}`)} <b>${esc(key[j] ?? '')}</b>`).join(' · ')}</p>
    <p class="meta">${tries.length ? `푼 횟수 ${tries.length}번 · 정답률 ${Math.round(ok / tries.length * 100)}%` : '아직 아무도 안 풀었어요'}</p>${canVary(q) ? varyHTML(q) : ''}</div></div></li>`; }).join('') : `<p class="empty">${S.bank.length ? '이 분류에는 문제가 없어요.' : '아직 넣은 문제가 없어요. 위에서 첫 문제를 넣어 보세요.'}</p>`;
}
/* 선생님이 확인할 수 있게, 숫자를 바꾼 문제 두 개를 정답과 함께 보여 줘요. */
const varyHTML = q => `<details class="vx"><summary>맞힌 학생에게는 숫자를 바꿔서 내요 · 예시 보기</summary>${[1, 2].map(n => { const v = seedOf(q.id + '|' + n), x = vqOf(q, v), key = vkeyOf(q.id, v);
  return `<p class="qt" style="margin:8px 0 4px">${esc(noTag(x.text))}</p><p class="meta">정답: ${(q.labels || ['']).map((l, j) => `${ansLabel(l, j) ? esc(ansLabel(l, j)) + ' ' : ''}<b>${esc(bShow(x, String(key[j]).split(',')[0]))}</b>`).join(' · ')}</p>`; }).join('')}</details>`;
const calDays = () => { const a = shift(S.cm + '-01', -pd(S.cm + '-01').getDay()), last = new Date(+S.cm.slice(0, 4), +S.cm.slice(5), 0), n = Math.ceil((pd(S.cm + '-01').getDay() + last.getDate()) / 7) * 7; return Array.from({ length: n }, (_, i) => shift(a, i)); };
function dayMap(a, b) { const m = {}; for (const r of byName()) for (const l of lessonsSpan(r, a, b)) (m[l.d] = m[l.d] || []).push({ ...l, rid: r.id, name: r.name }); for (const k in m) m[k].sort((x, y) => String(x.s).localeCompare(String(y.s))); return m; }
function calHTML() {
  const ds = calDays(), m = dayMap(ds[0], ds[ds.length - 1]), [y, mo] = S.cm.split('-').map(Number);
  return `<div class="calh"><button class="mini" data-lk="mon" data-n="-1" aria-label="이전 달">◀</button><h2><small>${y}</small>${mo}월</h2><button class="mini" data-lk="mon" data-n="1" aria-label="다음 달">▶</button>${S.cm !== today().slice(0, 7) ? '<button class="mini" data-lk="mon" data-n="0">이번 달</button>' : ''}<span class="sp"><button class="mini" data-lk="time" aria-pressed="${S.ctime}">시간</button><button class="mini" data-tab="st">학생 등록</button></span></div>
  <div class="cal">${[...DOW].map((w, i) => `<span class="cw d${i}">${w}</span>`).join('')}${ds.map((d, i) => { const L = m[d] || [];
    return `<button type="button" class="cd d${i % 7}${d.slice(0, 7) !== S.cm ? ' out' : ''}${d === today() ? ' now' : ''}" data-lk="day" data-d="${d}" aria-label="${md(d)} 수업 ${L.length}개"><span class="cn">${pd(d).getDate()}${L.length ? `<i>${L.length}</i>` : ''}</span>${L.slice(0, 4).map(l => `<span class="cs${isPast(l) ? ' y' : ''}">${S.ctime ? `<small>${esc(l.s)}</small> ` : ''}${esc(l.name)}</span>`).join('')}${L.length > 4 ? `<span class="cs">+${L.length - 4}명</span>` : ''}</button>`; }).join('')}</div>`;
}
function classHTML() {
  if (!S.roster.length) return '<p class="empty">먼저 [학생·학부모] 탭에서 학생을 추가해 주세요.</p>';
  return `${calHTML()}<p class="note">날짜를 누르면 시간표가 열리고, 시간을 누르면 수업을 예약해요. 이름이 흐린 수업은 끝난 수업이에요.</p>
  <button data-lk="msg">안내 멘트 복사</button>
  <h2>학생별 회차·지난 수업</h2><ul class="adm">${byName().map(r => { const rid = esc(r.id);
    const slots = (r.sched || []).map((x, i) => ({ ...x, i })).filter(x => !(x.end && x.end < today())).sort((a, b) => (a.d + 6) % 7 - (b.d + 6) % 7 || String(a.s).localeCompare(String(b.s)));
    const cs = (r.courses || []).map((c, i) => ({ c, i })).filter(x => !(x.c.end && x.c.end < today())), offs = (r.off || []).filter(d => d >= today()).sort();
    return `<li data-rid="${rid}"><div class="ah"><b>${esc(r.name)}</b><span class="sp"><button class="mini" data-lk="msg" data-rid="${rid}">안내 멘트</button><button class="mini pri" data-lk="new" data-rid="${rid}">수업 예약</button></span></div>
    ${cycleHTML(r)}
    ${perHTML(r)}
    ${slots.length || cs.length ? `<div class="note">매주 계속되는 수업</div><div class="slots">${slots.map(x => `<span class="slot">매주 ${DOW[x.d]} ${esc(x.s)}~${esc(x.e)}<button data-act="cdel" data-id="${rid}" data-i="${x.i}" aria-label="지난 기록까지 삭제">×</button></span>`).join('')}${cs.map(({ c, i }) => { const lb = courseLabel(c, r); return `<span class="slot ${lb.endsWith('끝남') ? 'done' : ''}">${lb}<button data-act="ccdel" data-id="${rid}" data-i="${i}" aria-label="지난 기록까지 삭제">×</button></span>`; }).join('')}</div><p class="note" style="margin:4px 0 0">×는 지난 수업 기록까지 지워요. 앞으로의 수업만 끝내려면 달력에서 그 수업을 눌러 [이후 반복 모두 취소]를 누르세요.</p>` : ''}
    ${offs.length ? `<div class="note">휴강</div><div class="slots">${offs.map(d => `<span class="slot off">${md(d)} 휴강<button data-act="xoff" data-id="${rid}" data-d="${esc(d)}" aria-label="휴강 취소">×</button></span>`).join('')}</div>` : ''}</li>`; }).join('')}</ul>`;
}

function perHTML(r) {
  const rid = esc(r.id), ps = [...(r.per || [])].sort((a, b) => b.start.localeCompare(a.start)), live = ps.filter(p => p.end >= today()), old = ps.filter(p => p.end < today());
  const row = p => { const k = perLessons(r, p).length, left = p.n - k;
    return `<li><span><b>${md(p.start)} ~ ${md(p.end)}</b><small>${p.n}회 중 ${k}회 넣음${left > 0 ? ` · <span class="lt">${left}회 남음</span>` : left < 0 ? ` · <span class="lt">${-left}회 많음</span>` : ' ✓'}</small></span><button class="mini${left > 0 ? ' pri' : ''}" data-lk="pick" data-rid="${rid}" data-id="${esc(p.id)}">${left > 0 ? '수업 넣기' : '날짜 보기'}</button></li>`; };
  return `<div class="note">기간별 회차</div>${live.length ? `<ul class="pers">${live.reverse().map(row).join('')}</ul>` : ''}${old.length ? `<details><summary>지난 기간 (${old.length})</summary><ul class="pers">${old.map(row).join('')}</ul></details>` : ''}<button class="mini" style="margin-top:8px" data-lk="per" data-rid="${rid}">+ 기간·회차 정하기</button>`;
}

/* ---------- 수업 시간표·예약 창 ---------- */
const lkd = document.createElement('dialog'); lkd.id = 'lk'; document.body.append(lkd);
lkd.addEventListener('close', () => { S.lk = null; lkd.innerHTML = ''; });
const lkOpen = () => { if (!lkd.open) lkd.showModal(); };
const kTime = hm => { const [h, m] = hm.split(':'); return `${+h < 12 ? '오전' : '오후'} ${+h % 12 || 12}:${m}`; };
const p2 = n => String(n).padStart(2, '0');
function lkDay(d, at) {
  const same = S.lk?.v === 'day' && S.lk.d === d, top = same ? lkd.querySelector('.lkb')?.scrollTop : null;
  S.lk = { v: 'day', d };
  const L = dayMap(d, d)[d] || [], hs = L.map(l => Math.floor(hmMin(l.s) / 30)), a = Math.min(16, ...hs), rowsN = Array.from({ length: 48 - a }, (_, i) => a + i);
  lkd.className = 'lkday';
  lkd.innerHTML = `<div class="lkh"><button data-lk="day" data-d="${shift(d, -1)}" aria-label="전날">◀</button><b>${md(d)}</b><button data-lk="day" data-d="${shift(d, 1)}" aria-label="다음 날">▶</button><button class="sp" data-lk="close">닫기</button></div>
  <div class="lkb">${rowsN.map(i => { const t = `${p2(Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`, here = L.filter((_, k) => hs[k] === i);
    return `<div class="lkr" data-i="${i}"><button class="lkt" data-lk="new" data-d="${d}" data-s="${t}" aria-label="${t} 수업 예약">${t}${here.length ? '<span>+</span>' : ''}</button>${here.map(l => `<button class="lkl${isPast(l) ? ' y' : ''}" data-lk="edit" data-rid="${esc(l.rid)}" data-d="${d}" data-src="${l.src}" data-ref="${esc(l.ref)}"><b>${esc(l.name)}</b><span>${esc(l.s)}~${esc(l.e)}${nthTxt(l)}${isPast(l) ? ' · 완료' : ''}</span>${l.memo ? `<span>${esc(l.memo)}</span>` : ''}</button>`).join('')}</div>`; }).join('')}</div>`;
  lkOpen();
  const box = lkd.querySelector('.lkb');
  if (top != null) box.scrollTop = top;
  else { const el = box.querySelector(`[data-i="${at ? Math.floor(hmMin(at) / 30) : Math.min(28, ...hs)}"]`); if (el) box.scrollTop = el.offsetTop - box.offsetTop; }
}
function lkTime(s, D) {
  const [h, m] = s.split(':').map(Number), mins = [...new Set([...Array.from({ length: 12 }, (_, i) => i * 5), m])].sort((a, b) => a - b), durs = [...new Set([30, 40, 50, 60, 80, 90, 100, 120, 150, 180, 240, D])].sort((a, b) => a - b);
  return `<label class="lkw">시작 시간<span class="lktm"><select id="lkh" aria-label="시">${Array.from({ length: 24 }, (_, i) => `<option value="${p2(i)}"${i === h ? ' selected' : ''}>${i < 12 ? '오전' : '오후'} ${i % 12 || 12}시</option>`).join('')}</select><select id="lkm" aria-label="분">${mins.map(i => `<option value="${p2(i)}"${i === m ? ' selected' : ''}>${p2(i)}분</option>`).join('')}</select></span></label>
    <label>수업 길이<select id="lkdur">${durs.map(x => `<option value="${x}"${x === D ? ' selected' : ''}>${durTxt(x)}</option>`).join('')}</select></label>`;
}
function lkForm(o) {
  const ed = !!o.ref, r = S.roster.find(x => x.id === o.rid), l = ed ? lessonsOn(r, o.d).find(x => x.src === o.src && x.ref === o.ref) : null;
  if (ed && !l) return lkDay(o.d);
  const s = l ? l.s : o.s || '16:00', D = l ? hmMin(l.e) - hmMin(l.s) : durOf(r);
  const many = l && (l.src === 'sched' || l.src === 'course' || (l.g && (r.les || []).some(x => x.g === l.g && x.d > o.d))), past = l && isPast({ d: o.d, ...l });
  S.lk = { v: 'form', ...o, ed, l, days: new Set([pd(o.d).getDay()]) };
  lkd.className = 'lkform';
  lkd.innerHTML = `<div class="lkh"><button data-lk="day" data-d="${o.d}">← 시간표</button><b>${ed ? '수업 변경' : '수업 예약'}</b><button class="sp" data-lk="close">닫기</button></div>
  <div class="lkb pad">
    ${ed ? `<p class="lkn">${esc(r.name)}</p>` : `<label>학생<select id="lkrid"><option value="">학생을 골라요</option>${byName().map(x => `<option value="${esc(x.id)}"${x.id === o.rid ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`}
    <div class="lk2"><label>날짜<input type="date" id="lkd0" value="${o.d}"></label>
    ${lkTime(s, D)}</div>
    ${ed ? '' : `<label class="ck"><input type="checkbox" id="lkrep"> 반복 예약</label>
    <div id="lkrbox" hidden><div class="dtgs">${[1, 2, 3, 4, 5, 6, 0].map(i => `<button type="button" class="dtg" data-lk="dow" data-n="${i}" aria-pressed="${S.lk.days.has(i)}">${DOW[i]}</button>`).join('')}</div>
    <div class="lk2"><label>언제까지<select id="lkend"><option value="n">반복 횟수</option><option value="d">반복 종료일</option><option value="w">매주 계속</option></select></label>
    <label id="lknw">반복 횟수<select id="lkn">${Array.from({ length: 60 }, (_, i) => `<option value="${i + 1}"${i + 1 === 4 ? ' selected' : ''}>${i + 1}회</option>`).join('')}</select></label>
    <label id="lkuw" hidden>반복 종료일<input type="date" id="lku" value="${shift(o.d, 28)}"></label></div></div>`}
    <label id="lkmw">학생에게 전하는 메모<textarea id="lkmemo" maxlength="200" rows="2" placeholder="학생·학부모 화면의 수업 탭에 보여요">${esc(l?.memo || '')}</textarea></label>
    <p class="note" id="lkpv"></p><p class="err" id="lkerr" role="alert"></p>
  </div>
  <div class="lkf">${ed ? `<button class="pri" data-lk="save">저장</button>${past && !l.done ? '' : `<button data-lk="done">${l.done ? '완료 취소' : '수업 완료'}</button>`}<button class="danger" data-lk="cancel">이 수업 취소</button>${many ? '<button class="danger" data-lk="cancelall">이후 반복 모두 취소</button>' : ''}` : '<button class="pri" data-lk="save">수업 예약</button><button data-lk="savedone">수업 완료</button>'}</div>`;
  lkOpen(); lkPreview();
}
/* 기간·회차 정하기 */
function lkPer(rid) {
  const r = S.roster.find(x => x.id === rid); if (!r) return;
  const last = [...(r.per || [])].sort((a, b) => a.end.localeCompare(b.end)).pop(), st = last && last.end >= today() ? shift(last.end, 1) : today().slice(0, 8) + '01', c = pd(st);
  S.lk = { v: 'per', rid };
  lkd.className = 'lkform';
  lkd.innerHTML = `<div class="lkh"><b>기간·회차 정하기</b><button class="sp" data-lk="close">닫기</button></div>
  <div class="lkb pad"><p class="lkn">${esc(r.name)}</p>
    <div class="lk2"><label>시작일<input type="date" id="pks" value="${esc(st)}"></label><label>종료일<input type="date" id="pke" value="${shift(ymd(new Date(c.getFullYear(), c.getMonth() + 1, c.getDate())), -1)}"></label>
    <label>이 기간의 회차 수<input type="number" id="pkn" min="1" max="100" inputmode="numeric" value="${last?.n || 8}"></label></div>
    <p class="note">이 기간의 수업은 1회차부터 새로 세요.</p><p class="err" id="lkerr" role="alert"></p></div>
  <div class="lkf"><button class="pri" data-lk="persave">저장하고 수업 넣기</button></div>`;
  lkOpen();
}
async function lkPerSave(btn) {
  const K = S.lk, r = S.roster.find(x => x.id === K.rid), start = $('#pks').value, end = $('#pke').value, n = Math.floor(+$('#pkn').value), err = $('#lkerr'); if (!r) return;
  if (!start || !end || end < start) { err.textContent = '시작일과 종료일을 확인해 주세요.'; return; }
  if (end > shift(start, 366)) { err.textContent = '기간은 1년 안으로 정해 주세요.'; return; }
  if (!(n >= 1 && n <= 100)) { err.textContent = '회차 수는 1~100 사이로 적어 주세요.'; return; }
  const hit = (r.per || []).find(p => p.start <= end && start <= p.end);
  if (hit) { err.textContent = `${md(hit.start)}~${md(hit.end)} 기간과 겹쳐요.`; return; }
  const id = uid('p');
  if (!await save(() => updateDoc(doc(db, 'roster', r.id), { per: [...(r.per || []), { id, start, end, n }] }), btn)) { err.textContent = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'; return; }
  adminRefresh(); lkPick(r.id, id);
}
/* 기간 안에서 날짜를 눌러 회차만큼 수업 넣기. 이미 넣은 수업을 누르면 1회차로 정할 수 있어요 */
function lkPick(rid, id, o = {}) {
  const r = S.roster.find(x => x.id === rid), p = (r?.per || []).find(x => x.id === id); if (!p) return lkd.close();
  const all = lessonsAll(r, p.end), have = {}; for (const l of all) if (l.d >= p.start) (have[l.d] = have[l.d] || []).push(l);
  const room = p.n - all.filter(l => l.per === id).length, from = p.one?.d || p.start, D = o.dur || durOf(r), sel = new Set((o.sel || []).filter(d => d >= from && !have[d]).slice(0, Math.max(0, room)));
  S.lk = { v: 'pick', rid, id, sel, room, have };
  const months = []; for (let c = pd(p.start.slice(0, 8) + '01'); ymd(c) <= p.end; c = new Date(c.getFullYear(), c.getMonth() + 1, 1)) months.push(ymd(c));
  lkd.className = 'lkform';
  lkd.innerHTML = `<div class="lkh"><b>${room > 0 ? '수업 넣기' : '날짜 보기'}</b><button class="sp" data-lk="close">닫기</button></div>
  <div class="lkb pad"><p class="lkn">${esc(r.name)} <small>${md(p.start)} ~ ${md(p.end)} · ${p.n}회</small></p>
    ${room > 0 ? `<div class="lk2">${lkTime(o.s || all[all.length - 1]?.s || '16:00', D)}</div>` : ''}
    ${Object.keys(have).length ? '<p class="note">초록색 수업을 누르면 그 수업을 1회차로 정하고 총 회차 수를 적을 수 있어요.</p>' : ''}
    ${months.map(m => { const f = pd(m), n = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate();
      return `<div><b class="pkm">${f.getFullYear()}년 ${f.getMonth() + 1}월</b><div class="pk">${[...DOW].map(w => `<span>${w}</span>`).join('')}${'<i></i>'.repeat(f.getDay())}${Array.from({ length: n }, (_, i) => { const d = shift(m, i), h = have[d];
        return h ? `<button type="button" data-lk="p1" data-d="${d}" class="has" aria-pressed="false" aria-label="${md(d)} 수업${h[0].n ? ` ${h[0].n}회차` : ''}">${i + 1}<small>${h.map(l => l.n ? l.n + '회' : '수업').join(',')}</small></button>`
          : `<button type="button" data-lk="pd" data-d="${d}" aria-pressed="${sel.has(d)}" aria-label="${md(d)}"${d < from || d > p.end ? ' disabled' : ''}>${i + 1}</button>`; }).join('')}</div></div>`; }).join('')}
    </div>
  <div class="lkf"><p class="note" id="pkc" role="status"></p><p class="err" id="lkerr" role="alert"></p><div id="pk1"></div><button class="pri" data-lk="picksave">고른 날짜에 넣기</button><button class="danger" data-lk="perdel">기간 삭제</button></div>`;
  lkOpen(); lkPickCount();
}
function lkPickCount() {
  const K = S.lk, n = K.sel.size, left = K.room - n;
  $('#pkc').textContent = K.room <= 0 ? '정한 회차만큼 다 넣었어요. 수업을 바꾸거나 취소하려면 달력에서 그 수업을 누르세요.' : `${n}회 골랐어요 · ${left ? `${left}회 더 넣을 수 있어요` : '회차를 다 채웠어요'}`;
  lkd.querySelector('[data-lk=picksave]').hidden = K.room <= 0;
}
/* 학생과 수업한 날을 여러 개 골라 학부모님께 보낼 안내 멘트 복사하기 */
const SURN = '김이박최정강조윤장임한오서신권황안송류유홍전고문양손배백허남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국';
/* 세 글자 이름은 성을 빼고 불러요: 김민준 → 민준 */
const callName = n => { const t = String(n || '').trim(); return /^[가-힣]{3}$/.test(t) && SURN.includes(t[0]) ? t.slice(1) : t; };
function lkMsg(rid, o = {}) {
  const r = S.roster.find(x => x.id === rid), td = today(), have = {};
  const all = r ? lessonsAll(r, td) : [], c0 = pd(all[all.length - 1]?.d || td), from = o.from || ymd(new Date(c0.getFullYear(), c0.getMonth() - 1, 1));
  for (const l of all) (have[l.d] = have[l.d] || []).push(l);
  S.lk = { v: 'msg', rid: r ? rid : '', from, have, sel: new Set((o.sel || []).filter(d => have[d])) };
  /* 첫 수업 달부터 마지막 수업 달까지만 보여 줘요 */
  const months = []; for (let c = pd(from); all.length && ymd(c) <= all[all.length - 1].d; c = new Date(c.getFullYear(), c.getMonth() + 1, 1)) if (shift(ymd(c), 31) > all[0].d) months.push(ymd(c));
  lkd.className = 'lkform';
  lkd.innerHTML = `<div class="lkh"><b>안내 멘트 복사</b><button class="sp" data-lk="close">닫기</button></div>
  <div class="lkb pad"><label>학생<select id="mgrid"><option value="">학생을 골라요</option>${byName().map(x => `<option value="${esc(x.id)}"${x.id === rid ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    ${!r ? '' : !all.length ? '<p class="note">아직 수업한 날이 없어요.</p>' : `<p class="note">멘트에 넣을 수업을 모두 누르세요. 오늘까지의 수업만 고를 수 있어요.</p>
    ${all[0].d < from ? '<button type="button" data-lk="msgmore">이전 달 더 보기</button>' : ''}
    ${months.map(m => { const f = pd(m), n = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate();
      return `<div><b class="pkm">${f.getFullYear()}년 ${f.getMonth() + 1}월</b><div class="pk">${[...DOW].map(w => `<span>${w}</span>`).join('')}${'<i></i>'.repeat(f.getDay())}${Array.from({ length: n }, (_, i) => { const d = shift(m, i), h = have[d];
        return h ? `<button type="button" data-lk="msgd" data-d="${d}" class="has" aria-pressed="${S.lk.sel.has(d)}" aria-label="${md(d)} 수업">${i + 1}<small>${h.map(l => l.n ? l.n + '회' : '수업').join(',')}</small></button>` : `<button type="button" disabled>${i + 1}</button>`; }).join('')}</div></div>`; }).join('')}`}
  </div>
  <div class="lkf"${all.length ? '' : ' hidden'}><p class="note" id="mgc" role="status"></p><textarea id="mgt" aria-label="안내 멘트" hidden></textarea><button class="pri" data-lk="msgcopy">멘트 복사</button></div>`;
  lkOpen(); lkMsgText();
}
function lkMsgText() {
  const K = S.lk, r = S.roster.find(x => x.id === K.rid); if (!r) return;
  const ds = [...K.sel].sort(), cnt = ds.reduce((a, d) => a + K.have[d].length, 0), nm = callName(r.name), sl = d => { const x = pd(d); return `${x.getMonth() + 1}/${x.getDate()}`; }, f = pd(ds[0] || today());
  $('#mgc').textContent = cnt ? `${cnt}회 골랐어요 · 아래 글은 고쳐서 복사할 수 있어요.` : '수업을 누르면 여기에 멘트가 만들어져요.';
  $('#mgt').hidden = !cnt; lkd.querySelector('[data-lk=msgcopy]').disabled = !cnt;
  $('#mgt').value = !cnt ? '' : `안녕하세요~! ${nm} 어머님!\n\n다름이 아니라 ${nm} 지난 차수를 모두 진행해서 점검차 연락드렸습니다.\n\n지난 차수는 ${f.getMonth() + 1}월 ${f.getDate()}일을 1회로 ${ds.map(d => sl(d) + (K.have[d].length > 1 ? `(${K.have[d].length}회)` : '')).join(', ')}까지 총 ${cnt}회 진행했습니다.`;
}
async function lkMsgCopy(t) {
  const el = $('#mgt');
  try { await navigator.clipboard.writeText(el.value); t.textContent = '복사했어요'; } catch { el.focus(); el.select(); t.textContent = '복사가 막혔어요. 글을 길게 눌러 복사해 주세요'; }
  setTimeout(() => { if (t.isConnected) t.textContent = '멘트 복사'; }, 2500);
}
/* 고른 수업을 1회차로 정하고, 총 몇 회차인지 적기 */
function lkOneAsk(d) {
  const K = S.lk, L = K.have[d] || [], on = lkd.querySelector(`[data-lk=p1][data-d="${d}"]`), was = on?.getAttribute('aria-pressed') === 'true', p = (S.roster.find(x => x.id === K.rid)?.per || []).find(x => x.id === K.id);
  lkd.querySelectorAll('[data-lk=p1]').forEach(b => b.setAttribute('aria-pressed', !was && b === on));
  $('#lkerr').textContent = '';
  $('#pk1').innerHTML = was || !p ? '' : `<label class="pk1n">총 회차 수<input type="number" id="pk1n" min="1" max="100" inputmode="numeric" value="${+p.n}"></label>${L.map(l => l.n === 1 ? `<button class="pri" data-lk="oneset">${md(d)}${L.length > 1 ? ' ' + esc(l.s) : ''} 수업이 1회차예요 · 총 회차 저장</button>` : `<button class="pri" data-lk="oneset" data-d="${d}" data-s="${esc(l.s)}">${md(d)}${L.length > 1 ? ' ' + esc(l.s) : ''} 수업을 1회차로 정하기</button>`).join('')}`;
}
async function lkOneSet(btn, d, s) {
  const K = S.lk, r = S.roster.find(x => x.id === K.rid), n = Math.floor(+$('#pk1n').value), err = $('#lkerr'); if (!r) return;
  if (!(n >= 1 && n <= 100)) { err.textContent = '총 회차 수는 1~100 사이로 적어 주세요.'; return; }
  const keep = { sel: [...K.sel], ...($('#lkh') ? { s: `${$('#lkh').value}:${$('#lkm').value}`, dur: +$('#lkdur').value } : {}) };
  if (!await save(() => updateDoc(doc(db, 'roster', r.id), { per: (r.per || []).map(p => p.id === K.id ? { ...p, n, ...(d ? { one: { d, s } } : {}) } : p) }), btn)) { err.textContent = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'; return; }
  adminRefresh(); lkPick(K.rid, K.id, keep); $('#pk1').innerHTML = `<p class="note">${d ? `${md(d)} 수업을 1회차로, ` : ''}총 ${n}회차로 정했어요.</p>`;
}
async function lkPickSave(btn) {
  const K = S.lk, r = S.roster.find(x => x.id === K.rid), err = $('#lkerr'), s = `${$('#lkh').value}:${$('#lkm').value}`, dur = +$('#lkdur').value || 60, e = addMin(s, dur), ds = [...K.sel].sort();
  if (!r) return;
  if (!ds.length) { err.textContent = '수업할 날짜를 눌러 주세요.'; return; }
  if (e <= s) { err.textContent = '시작 시간을 확인해 주세요.'; return; }
  if (!await save(() => updateDoc(doc(db, 'roster', r.id), { dur, les: [...(r.les || []), ...ds.map(d => ({ id: uid('l'), d, s, e }))] }), btn)) { err.textContent = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'; return; }
  S.cm = ds[0].slice(0, 7); adminRefresh();
  if (ds.length < K.room) { lkPick(K.rid, K.id, { s, dur }); $('#pkc').textContent = `${ds.length}회 넣었어요. ` + $('#pkc').textContent.split(' · ').pop(); } else lkd.close();
}
/* 예약 창에 적힌 값 → 만들 수업 날짜들 */
function lkRead() {
  const v = id => $('#' + id)?.value || '', s = `${v('lkh')}:${v('lkm')}`, dur = +v('lkdur') || 60, e = addMin(s, dur), d = v('lkd0'), rep = !!$('#lkrep')?.checked, end = v('lkend');
  const o = { rid: S.lk.ed ? S.lk.rid : v('lkrid'), d, s, e, dur, memo: v('lkmemo').trim().slice(0, 200), rep, weekly: rep && end === 'w', days: [...S.lk.days], dates: d ? [d] : [] };
  if (!d) o.err = '날짜를 골라 주세요.';
  else if (e <= s) o.err = '시작 시간을 확인해 주세요.';
  else if (rep) {
    if (!o.days.length) o.err = '반복할 요일을 골라 주세요.';
    else if (o.weekly) o.dates = courseDates({ days: o.days, start: d }, [], shift(d, 6)).map(x => x.d);
    else { const u = v('lku');
      if (end === 'd' && (!u || u < d)) o.err = '반복 종료일을 확인해 주세요.';
      else if (end === 'd' && u > shift(d, 366)) o.err = '반복 종료일은 1년 안으로 골라 주세요.';
      else o.dates = courseDates({ days: o.days, start: d, ...(end === 'n' ? { count: +v('lkn') } : {}) }, [], u).map(x => x.d);
      if (!o.err && !o.dates.length) o.err = '그 기간에는 고른 요일이 없어요.'; } }
  return o;
}
function lkPreview() {
  if (S.lk?.v !== 'form') return; const o = lkRead(), el = $('#lkpv'); $('#lkerr').textContent = '';
  if ($('#lkrep')) { $('#lkrbox').hidden = !o.rep; $('#lknw').hidden = $('#lkend').value !== 'n'; $('#lkuw').hidden = $('#lkend').value !== 'd'; $('#lkmw').hidden = o.weekly; lkd.querySelector('[data-lk=savedone]').hidden = o.rep; }
  if (o.err) { el.textContent = o.err; return; }
  const t = `${kTime(o.s)} ~ ${kTime(o.e)}`, n = o.dates.length;
  el.textContent = o.weekly ? `매주 ${dayList(o.days)} ${t}, ${md(o.dates[0])}부터 계속` : n > 1 ? `모두 ${n}회 · ${t} · ${o.dates.slice(0, 8).map(md).join(', ')}${n > 8 ? ` … ${md(o.dates[n - 1])}` : ''}` : `${md(o.dates[0])} ${t}`;
}
/* 매주 계속되는 수업·예전 보강에서 하루를 떼어 낸 결과 */
function lkDetach(r, o) {
  if (o.src === 'les') return { les: (r.les || []).filter(x => x.id !== o.ref) };
  if (o.src === 'extra') return { extra: (r.extra || []).filter((_, i) => String(i) !== o.ref) };
  return { skip: [...new Set([...(r.skip || []), `${o.d}|${o.src}|${o.ref}`])] };
}
async function lkSave(btn, done) {
  const K = S.lk, o = lkRead(), err = $('#lkerr'), r = S.roster.find(x => x.id === o.rid);
  if (!r) { err.textContent = '학생을 골라 주세요.'; return; }
  if (o.err) { err.textContent = o.err; return; }
  const taken = (d, skip) => lessonsOn(r, d).some(l => l.s === o.s && !(skip && d === skip.d && l.src === skip.src && l.ref === skip.ref)), mk = (d, x) => ({ id: uid('l'), d, s: o.s, e: o.e, ...(o.memo ? { memo: o.memo } : {}), ...x });
  let upd;
  if (K.ed) {
    if (taken(o.d, K)) { err.textContent = '그 시간에 이미 이 학생 수업이 있어요.'; return; }
    const g = K.l.g || (K.src === 'course' ? K.ref : ''), dn = done ?? K.l.done, det = lkDetach(r, K);
    upd = { ...det, les: [...(det.les || r.les || []), mk(o.d, { ...(K.src === 'les' ? { id: K.ref } : {}), ...(g ? { g } : {}), ...(dn ? { done: true } : {}) })] };
    if ((r.per || []).some(p => p.one && p.one.d === K.d && p.one.s === K.l.s && p.start <= o.d && o.d <= p.end)) upd.per = r.per.map(p => p.one && p.one.d === K.d && p.one.s === K.l.s ? { ...p, one: { d: o.d, s: o.s } } : p);
  } else if (o.weekly) {
    if (o.dates.some(d => taken(d))) { err.textContent = '그 시간에 이미 이 학생 수업이 있어요.'; return; }
    upd = { dur: o.dur, courses: [...(r.courses || []), { id: uid('c'), days: o.days, s: o.s, e: o.e, start: o.d, count: 0 }] };
  } else {
    const free = o.dates.filter(d => !taken(d)), g = o.rep ? uid('g') : '';
    if (free.length < o.dates.length) { err.textContent = `이미 이 학생 수업이 있는 날이 있어요: ${o.dates.filter(d => taken(d)).slice(0, 5).map(md).join(', ')}`; return; }
    upd = { dur: o.dur, les: [...(r.les || []), ...free.map(d => mk(d, { ...(g ? { g } : {}), ...(done ? { done: true } : {}) }))] };
  }
  await lkWrite(r.id, upd, btn, o.dates[0], o.s);
}
async function lkWrite(rid, upd, btn, d, at) {
  if (await save(() => updateDoc(doc(db, 'roster', rid), upd), btn)) { S.cm = d.slice(0, 7); adminRefresh(); lkDay(d, at); }
  else if ($('#lkerr')) $('#lkerr').textContent = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.';
}
function lkCancel(btn, all) {
  const K = S.lk, r = S.roster.find(x => x.id === K.rid); if (!r) return;
  let upd;
  if (!all) {
    const weekly = lessonsOn(r, K.d).filter(l => l.src === 'sched' || l.src === 'course');
    upd = (K.src === 'sched' || K.src === 'course') && weekly.length === 1 ? { off: [...new Set([...(r.off || []), K.d])] } : lkDetach(r, K);
  } else {
    const g = K.src === 'course' ? K.ref : K.l.g, end = shift(K.d, -1);
    upd = {};
    if (g) upd.les = (r.les || []).filter(x => !(x.g === g && x.d >= K.d));
    if (K.src === 'course' || (r.courses || []).some(c => c.id && c.id === g)) upd.courses = (r.courses || []).map((c, i) => (c.id || String(i)) === g ? { ...c, end } : c);
    if (K.src === 'sched') upd.sched = (r.sched || []).map((x, i) => String(i) === K.ref ? { ...x, end } : x);
  }
  return lkWrite(r.id, upd, btn, K.d, K.l.s);
}
document.addEventListener('click', e => {
  if (e.target === lkd) { lkd.close(); return; }
  const t = e.target.closest('[data-lk]'); if (!t) return; const x = t.dataset, k = x.lk;
  if (k === 'mon') { const c = pd(S.cm + '-01'); S.cm = +x.n ? ymd(new Date(c.getFullYear(), c.getMonth() + +x.n, 1)).slice(0, 7) : today().slice(0, 7); adminRefresh(); }
  else if (k === 'time') { S.ctime = !S.ctime; adminRefresh(); }
  else if (k === 'day') lkDay(x.d);
  else if (k === 'close') lkd.close();
  else if (k === 'new') lkForm({ d: x.d || today(), s: x.s, rid: x.rid || '' });
  else if (k === 'edit') lkForm({ rid: x.rid, d: x.d, src: x.src, ref: x.ref });
  else if (k === 'dow') { const n = +x.n; S.lk.days.has(n) ? S.lk.days.delete(n) : S.lk.days.add(n); t.setAttribute('aria-pressed', S.lk.days.has(n)); lkPreview(); }
  else if (k === 'msg') lkMsg(x.rid || '');
  else if (k === 'msgd') { const Q = S.lk.sel; Q.has(x.d) ? Q.delete(x.d) : Q.add(x.d); t.setAttribute('aria-pressed', Q.has(x.d)); lkMsgText(); }
  else if (k === 'msgmore') { const c = pd(S.lk.from); lkMsg(S.lk.rid, { sel: [...S.lk.sel], from: ymd(new Date(c.getFullYear(), c.getMonth() - 1, 1)) }); }
  else if (k === 'msgcopy') lkMsgCopy(t);
  else if (k === 'per') lkPer(x.rid);
  else if (k === 'persave') lkPerSave(t);
  else if (k === 'perdel') arm(t, async () => { const K = S.lk, r = S.roster.find(y => y.id === K.rid); if (r && await save(() => updateDoc(doc(db, 'roster', r.id), { per: (r.per || []).filter(p => p.id !== K.id) }), t)) lkd.close(); }, '한 번 더 누르면 삭제 (수업은 남아요)');
  else if (k === 'pick') lkPick(x.rid, x.id);
  else if (k === 'pd') { const Q = S.lk.sel; $('#lkerr').textContent = ''; if (Q.has(x.d)) Q.delete(x.d); else if (Q.size >= S.lk.room) $('#lkerr').textContent = '정한 회차를 다 채웠어요.'; else Q.add(x.d); t.setAttribute('aria-pressed', Q.has(x.d)); lkPickCount(); }
  else if (k === 'p1') lkOneAsk(x.d);
  else if (k === 'oneset') lkOneSet(t, x.d, x.s);
  else if (k === 'picksave') lkPickSave(t);
  else if (k === 'save') lkSave(t);
  else if (k === 'savedone') lkSave(t, true);
  else if (k === 'done') lkSave(t, !S.lk.l.done);
  else if (k === 'cancel') arm(t, () => lkCancel(t), '한 번 더 누르면 취소');
  else if (k === 'cancelall') arm(t, () => lkCancel(t, true), '한 번 더 누르면 모두 취소');
});
lkd.addEventListener('change', e => {
  if (e.target.id === 'mgrid') { lkMsg(e.target.value); return; }
  if (e.target.id === 'lkrid') { const r = S.roster.find(x => x.id === e.target.value); if (r) { const D = String(durOf(r)), el = $('#lkdur'); if (![...el.options].some(o => o.value === D)) el.add(new Option(durTxt(+D), D)); el.value = D; } }
  if (e.target.id === 'lkd0' && e.target.value && !S.lk.ed && !$('#lkrep').checked) { S.lk.days = new Set([pd(e.target.value).getDay()]); lkd.querySelectorAll('.dtg').forEach(b => b.setAttribute('aria-pressed', S.lk.days.has(+b.dataset.n))); }
  lkPreview();
});
/* 그날 푼 퀴즈. 문제가 나온 날이 아니라 학생이 제출한 날(at) 기준이고, 채점할 수 없는 삭제된 문제는 세지 않아요. */
function solvedOn(rid, day) {
  const out = [];
  for (const a of S.batt) { const q = a.rid === rid && S.bank.find(x => x.id === a.qid), key = q && bkeyOf(q.id); if (!key) continue;
    for (const h of a.hist || []) if (h.at && ymd(new Date(h.at)) === day) out.push({ q, h, ok: bAllOk(vkeyOf(q.id, h.v), h.ans) }); }
  return out.sort((x, y) => x.h.at - y.h.at);
}
/* 현황에서 퀴즈 칸을 누르면 학생이 제출한 뒤 보는 화면 그대로 보여 줘요(보기만 하고 고칠 수 없어요). */
function solvedHTML({ rid, day }) {
  const r = S.roster.find(x => x.id === rid), L = solvedOn(rid, day);
  return `<div class="row"><button data-ovq="">← 현황으로</button></div><h2 id="ovqh" tabindex="-1" style="margin-top:16px">${esc(r?.name || '학생')} · ${md(day)} 푼 퀴즈 ${L.filter(x => x.ok).length}/${L.length}</h2><p class="note" style="margin-top:0">학생에게 보이는 화면이에요. 여기서는 보기만 할 수 있어요.</p>
  <div class="panel qset">${L.map((x, i) => bqHTML(x.q, rid, { id: '', day: x.h.day, set: x.h.set }, 'preview', i)).join('') || '<p class="note">이 날 푼 퀴즈가 없어요.</p>'}</div>`;
}
function overviewHTML() {
  if (!S.roster.length) return '<p class="empty">먼저 [학생·학부모] 탭에서 학생을 추가해 주세요.</p>';
  const days = Array.from({ length: 7 }, (_, i) => shift(S.ovEnd, i - 6)), td = today();
  let gotT = 0, doneT = 0, lateN = 0;
  const body = byName().map(r => {
    const done = doneOf(r.id), late = lateFor(r.id, done).length; let wn = 0, wk = 0;
    const t = hwFor(r.id, td); if (t.length) { gotT++; if (t.every(h => done[h.id])) doneT++; } if (late) lateN++;
    const cells = days.map(d => { const its = hwFor(r.id, d), k = its.filter(h => done[h.id]).length, qz = solvedOn(r.id, d), qk = qz.filter(x => x.ok).length; wn += its.length; wk += k;
      const cls = !its.length ? 'none' : k === its.length ? 'full' : k ? 'part' : d < td ? 'miss' : '';
      return `<td><button class="c ${cls}" data-ov="${d}" aria-label="${esc(r.name)} ${md(d)} ${its.length ? `${k}/${its.length}` : '숙제 없음'}">${its.length ? `${k}/${its.length}` : '-'}</button>${qz.length ? `<button class="qn" data-ovq="${esc(r.id)}" data-d="${d}" aria-label="${esc(r.name)} ${md(d)} 퀴즈 ${qz.length}문제 풀고 ${qk}문제 맞음, 푼 화면 보기">${qk}/${qz.length}</button>` : ''}</td>`; }).join('');
    return `<tr><td><b>${esc(r.name)}</b><small>7일 ${wn ? Math.round(wk / wn * 100) + '%' : '-'}${late ? ` · <b class="lt">밀린 ${late}</b>` : ''}</small></td>${cells}</tr>`; }).join('');
  const pend = pendingNotes().length;
  return `<div class="ovs"><div class="stat"><b>${doneT}/${gotT}</b>오늘 숙제 다 한 학생</div><div class="stat ${lateN ? 'bad' : ''}"><b>${lateN}</b>밀린 숙제 있는 학생</div>${pend ? `<button class="stat bad" data-pend="1"><b>${pend}</b>답글 기다리는 메모 ›</button>` : '<div class="stat"><b>0</b>답글 기다리는 메모</div>'}</div>
  <div class="dnav"><button data-ovw="-7" aria-label="이전 주">◀</button><b>${md(days[0])} ~ ${md(days[6])}</b><button data-ovw="7" aria-label="다음 주">▶</button>${S.ovEnd !== td ? '<button data-ovw="0">이번 주</button>' : ''}</div>
  <div class="ovk"><span><i>위 칸</i>숙제 (한 수/낸 수)</span><span class="k2"><i>아래 칸</i>퀴즈 (맞은 수/푼 수)</span></div>
  <div class="scroll"><table class="ov"><tr><th>학생</th>${days.map(d => `<th>${pd(d).getMonth() + 1}/${pd(d).getDate()}<br>${'일월화수목금토'[pd(d).getDay()]}</th>`).join('')}</tr>${body}</table></div>
  <div class="legend"><span><i style="background:var(--ok)"></i>다 함</span><span><i style="background:var(--yel)"></i>일부만</span><span><i style="background:var(--red)"></i>안 함</span><span>숙제 칸을 누르면 그날 숙제 화면으로, 퀴즈 칸을 누르면 학생이 푼 퀴즈 화면으로 가요</span></div>`;
}
function adminRefresh() {
  for (const id of [...S.sel]) if (!S.roster.find(r => r.id === id)) S.sel.delete(id);
  if (S.tab === 'ov') { $('#ovbody').innerHTML = S.ovq ? solvedHTML(S.ovq) : overviewHTML(); return; }
  if (S.tab === 'cl') { $('#clbody').innerHTML = classHTML(); if (S.lk?.v === 'day') lkDay(S.lk.d); return; }
  if (S.tab === 'bk') { bankRefresh(); return; }
  if (S.tab === 'md') { mediaRefresh(); return; }
  if (S.tab === 'hw') {
    const pend = pendingNotes().sort((a, b) => (b.n.at || 0) - (a.n.at || 0));
    $('#inbox').innerHTML = pend.length ? `<div class="inbox"><h3>답글을 기다리는 학생 메모 ${pend.length}개</h3><ul style="list-style:none;margin:0;padding:0">${pend.slice(0, 20).map(p => `<li><span><b>${esc(p.r.name)}</b> · ${md(p.h.date)} ${esc(p.h.title)}<br>${esc(p.n.text.slice(0, 80))}${p.n.text.length > 80 ? '…' : ''}</span><button class="mini" data-goto="${esc(p.h.date)}" data-rid="${esc(p.h.id)}">보기</button></li>`).join('')}</ul></div>` : '';
    $('#who').innerHTML = chipsHTML(S.sel, 'data-sel');
    const prevDay = S.roster.some(r => hwFor(r.id, shift(S.day, -1)).length);
    $('#dnav').innerHTML = dayNav() + (prevDay ? `<button class="mini" id="copyprev">전날 숙제를 이 날로 복사</button>` : '');
    const keep = $('#edv')?.value, keepR = $('#rpv')?.value;
    $('#daybody').innerHTML = S.roster.length ? byName().map(r => {
      const its = hwFor(r.id, S.day), done = doneOf(r.id), notes = notesOf(r.id), photos = photosOf(r.id), k = its.filter(h => done[h.id]).length;
      return `<li><div class="ah"><b>${esc(r.name)}</b><span class="meta" style="margin:0">${its.length ? `완료 ${k}/${its.length}` : ''}</span></div>
      ${its.length ? `<div class="bar"><i style="width:${k / its.length * 100}%"></i></div><ul class="items">${its.map(h => { const n = notes[h.id];
        const row = S.editing === h.id
          ? `<li class="it"><input id="edv" maxlength="80" value="${esc(h.title)}" aria-label="숙제 내용 수정"><button class="mini pri" data-act="esave" data-id="${esc(h.id)}">저장</button><button class="mini" data-act="ecancel">취소</button></li>`
          : `<li class="it ${done[h.id] ? 'y' : ''}"><span class="dot">${done[h.id] ? '✓' : ''}</span><span class="tt">${esc(h.title)}</span><button class="mini" data-act="edit" data-id="${esc(h.id)}">수정</button><button class="mini danger" data-act="del" data-id="${esc(h.id)}">삭제</button></li>`;
        const note = n?.text || h.reply || S.replying === h.id ? `<li class="itn" id="n-${esc(h.id)}">${n?.text ? `<p class="nt"><b>학생 메모</b>${esc(n.text)}</p>` : ''}${S.replying === h.id
          ? `<textarea id="rpv" rows="2" maxlength="500" placeholder="학생에게 보낼 답글">${esc(h.reply || '')}</textarea><div class="row" style="margin-top:6px"><button class="mini pri" data-act="rsave" data-id="${esc(h.id)}">답글 저장</button><button class="mini" data-act="rcancel">취소</button></div>`
          : `${h.reply ? `<p class="rp"><b>내 답글</b>${esc(h.reply)}</p>` : ''}<button class="nb" data-act="reply" data-id="${esc(h.id)}">${h.reply ? '답글 고치기' : '답글 달기'}</button>`}</li>` : '';
        const ph = photos[h.id] || [];
        return row + note + (ph.length ? `<li class="itn">${thumbs(ph, true)}</li>` : ''); }).join('')}</ul>` : '<p class="note" style="margin:6px 0 0">이 날 숙제 없음</p>'}</li>`;
    }).join('') : '';
    if (keep != null && $('#edv')) { $('#edv').value = keep; $('#edv').focus(); }
    if (keepR != null && $('#rpv')) { $('#rpv').value = keepR; $('#rpv').focus(); }
  } else if (S.tab === 'st') {
    const ppl = Object.values(S.people);
    $('#stlist').innerHTML = S.roster.length ? byName().map(r => {
      const sJ = ppl.some(p => p.rid === r.id && p.role === 'student'), pJ = ppl.filter(p => p.rid === r.id && p.role === 'parent').length;
      const late = lateFor(r.id, doneOf(r.id)).length;
      return `<li><div class="ah"><b>${esc(r.name)}</b><span class="sp"><button class="danger" data-act="sdel" data-id="${esc(r.id)}">삭제</button></span></div>
      <div class="codes"><div><span>학생 코드</span><b class="code">${esc(r.sc)}</b></div><div><span>학부모 코드</span><b class="code">${esc(r.pc)}</b></div>
      <button data-act="copy" data-id="${esc(r.id)}">안내문 복사</button></div>
      <div class="meta">${sJ ? '학생 참여함' : '학생 아직 안 들어옴'} · 학부모 ${pJ}명 참여${late ? ` · <span class="lt">밀린 숙제 ${late}개</span>` : ''}</div></li>`;
    }).join('') : '<p class="empty">학생을 추가하면 참여 코드가 만들어져요.</p>';
  } else {
    const sel = $('#pvsel'); if (!S.roster.find(r => r.id === S.prev)) S.prev = S.roster[0]?.id || '';
    sel.innerHTML = byName().map(r => `<option value="${esc(r.id)}"${r.id === S.prev ? ' selected' : ''}>${esc(r.name)}</option>`).join('') || '<option>학생이 없어요</option>';
    $('#pvbody').innerHTML = S.prev ? `<section><h3>학생 화면</h3>${studentHTML(S.prev, 'preview')}</section><section><h3>학부모 화면</h3>${parentHTML(S.prev)}</section>` : '<p class="empty">먼저 학생을 추가해 주세요.</p>';
  }
}

/* ---------- 화면 전환 ---------- */
function setView(v) {
  S.view = v; closeMedia();
  $('#role').hidden = !['admin', 'student', 'parent'].includes(v);
  $('#role').textContent = { admin: '선생님', student: '학생', parent: '학부모' }[v] || '';
  $('#logout').hidden = !auth.currentUser || v === 'landing';
  if (v === 'admin') adminFrame(); else if (v === 'landing') landing();
}
function refresh() {
  if (S.view === 'admin') adminRefresh();
  else if (S.view === 'student') {
    const ids = ['nt', 'wnv', 'wxt', 'wxm'], keep = ids.map(i => document.getElementById(i)?.value), act = document.activeElement?.id;
    app.innerHTML = studentHTML(S.profile.rid, 'student');
    ids.forEach((i, k) => { const el = document.getElementById(i); if (el && keep[k] != null) el.value = keep[k]; });
    if (act) { const el = document.getElementById(act); if (el && el !== document.activeElement) { el.focus(); if (el.setSelectionRange && el.value) el.setSelectionRange(el.value.length, el.value.length); } }
    ensureDaily();
  }
  else if (S.view === 'parent') app.innerHTML = parentHTML(S.profile.rid);
}
const listen = (ref, fn) => S.unsub.push(onSnapshot(ref, fn, e => { console.error(e); msg('데이터를 읽을 권한이 없거나 연결이 끊겼어요. 보안 규칙을 새것으로 바꿨는지 확인하고 다시 로그인해 주세요.'); }));

function startAdmin() {
  stopAll(); S.day = today(); S.tab = 'ov'; S.ovq = null; setView('admin');
  listen(collection(db, 'hw'), s => { S.hw = rows(s); refresh(); });
  listen(collection(db, 'roster'), s => { S.roster = rows(s); refresh(); });
  listen(collection(db, 'people'), s => { S.people = {}; for (const p of rows(s)) S.people[p.id] = p; refresh(); });
  listen(collection(db, 'subs'), s => { S.subs = rows(s); refresh(); });
  let autoImp = false;
  listen(collection(db, 'bank'), s => { setBank(rows(s)); refresh(); if (!autoImp && !s.metadata?.fromCache) { autoImp = true; importBank(); } });
  listen(collection(db, 'bankKeys'), s => { for (const k of rows(s)) S.bkeys[k.id] = k.ans; refresh(); });
  listen(collection(db, 'battempts'), s => { S.batt = rows(s); refresh(); });
  listen(query(collection(db, 'bdaily'), where('day', '>=', shift(today(), -14))), s => { S.bdaily = rows(s); refresh(); });
}
function startMember(p) {
  stopAll(); S.profile = p; S.day = today(); setView(p.role); msg('불러오는 중…');
  listen(query(collection(db, 'hw'), where('rid', '==', p.rid)), s => { S.hw = rows(s); refresh(); });
  listen(doc(db, 'roster', p.rid), s => {
    if (!s.exists()) { stopAll(); setView('landing'); landing('명단에서 빠졌어요. 선생님께 새 코드를 받아 주세요.'); return; }
    S.roster = [{ ...s.data(), id: s.id }]; refresh();
  });
  listen(query(collection(db, 'subs'), where('rid', '==', p.rid)), s => { S.subs = rows(s); refresh(); });
  S.ld = {}; S.bkeys = {};
  listen(collection(db, 'bank'), s => { setBank(rows(s)); S.ld.bank = true; refresh(); });
  listen(query(collection(db, 'battempts'), where('rid', '==', p.rid)), s => { S.batt = rows(s); S.ld.batt = true; refresh(); });
  listen(query(collection(db, 'bdaily'), where('rid', '==', p.rid)), s => { S.bdaily = rows(s); S.ld.bdaily = true; refresh(); });
}
async function loadProfile(u) {
  if (u.email && u.email.toLowerCase() === ADMIN) return startAdmin();
  if (!u.isAnonymous) { await signOut(auth); landing('선생님 계정이 아니에요.'); return; }
  const snap = await getDoc(doc(db, 'people', u.uid));
  if (snap.exists()) startMember(snap.data()); else { stopAll(); setView('landing'); }
}
onAuthStateChanged(auth, async u => {
  if (!u) { stopAll(); S.profile = null; setView('landing'); return; }
  try { await loadProfile(u); } catch (e) { console.error(e); msg('연결에 문제가 있어요. 새로고침해 주세요.'); }
});

/* ---------- 버튼과 입력 ---------- */
const mySub = () => S.subs.find(s => s.id === auth.currentUser?.uid);
function subPayload(over) { const cur = mySub(); return { rid: S.profile.rid, done: { ...(cur?.done || {}) }, notes: { ...(cur?.notes || {}) }, photos: { ...(cur?.photos || {}) }, wn: { ...(cur?.wn || {}) }, wnx: [...(cur?.wnx || [])], ...over }; }
const saveMine = (done, notes, btn) => save(() => setDoc(doc(db, 'subs', auth.currentUser.uid), subPayload({ done, notes })), btn);
async function upPhotos(inp) {
  const hid = inp.dataset.ph, files = [...inp.files].slice(0, 3), lab = inp.parentElement; inp.value = ''; if (!files.length || !S.profile) return;
  if (lab?.firstChild) lab.firstChild.textContent = '올리는 중…';
  await save(async () => {
    const cur = mySub(), photos = { ...(cur?.photos || {}) }, list = [...(photos[hid] || [])];
    for (const f of files) { if (list.length >= 3) break; const data = await shrink(f), id = uid('p'), at = Date.now();
      await setDoc(doc(db, 'photos', id), { rid: S.profile.rid, hw: hid, data, at, by: auth.currentUser.uid }); S.pics[id] = data; list.push({ id, at }); }
    photos[hid] = list;
    await setDoc(doc(db, 'subs', auth.currentUser.uid), subPayload({ photos }));
  });
  refresh();
}
/* 선생님이 로그인하면 bank-data.json대로 문제은행을 맞춰요. 진행 상황과 실패 안내는 문제은행 탭의 문제 목록 옆에 보여요.
   - resetBefore 이전에 만든 문제와, 파일에 없는 교재 문제(t_/u_/v_)는 지워요. 그 뒤에 선생님이 직접 만든 문제는 남겨요.
   - 파일에서 rev(고친 번호)가 올라간 문제는 id와 풀이 기록을 그대로 두고 내용만 고쳐요. 선생님이 직접 수정한 문제는 건드리지 않아요.
   - 파일의 문제 중 아직 없는 것만 넣어요(선생님이 삭제한 문제는 다시 넣지 않아요). 여러 번 실행해도 결과가 같아요. */
async function importBank() {
  const m = { set textContent(v) { S.bimsg = v; const el = $('#bimsg'); if (el) el.textContent = v; } };
  m.textContent = '문제 파일 읽는 중…';
  try {
    const res = await fetch('./bank-data.json?v=' + Date.now(), { cache: 'no-store' }); if (!res.ok) throw new Error('bank-data.json 파일을 찾을 수 없어요.');
    const data = await res.json(), qs = (data.questions || []).filter(q => q.id), keep = new Set(qs.map(q => q.id)), cut = +data.resetBefore || 0;
    const gone = S.bankAll.filter(q => isBook(q.id) ? !keep.has(q.id) : cut > 0 && (q.at || 0) < cut).map(q => q.id);
    for (let i = 0; i < gone.length; i += 150) {
      const b = writeBatch(db);
      for (const id of gone.slice(i, i + 150)) { b.delete(doc(db, 'bank', id)); b.delete(doc(db, 'bankKeys', id)); b.delete(doc(db, 'bankImg', id)); }
      await b.commit(); m.textContent = `예전 문제 ${Math.min(i + 150, gone.length)} / ${gone.length}개 지우는 중…`;
    }
    const goneSet = new Set(gone), have = new Set(S.bankAll.map(q => q.id).filter(id => !goneSet.has(id)));
    const old = new Map(S.bankAll.map(q => [q.id, q])), fix = q => { const o = old.get(q.id); return !!o && !o.del && !o.edited && (+q.rev || 0) > (+o.rev || 0); };
    const todo = qs.filter(q => !have.has(q.id) || fix(q));
    let done = 0; const base = Date.now();
    for (let i = 0; i < todo.length; i += 200) {
      const b = writeBatch(db);
      todo.slice(i, i + 200).forEach((q, k) => {
        b.set(doc(db, 'bank', q.id), { cat: q.cat, sub: q.sub, text: String(q.text).slice(0, 600), labels: (q.labels || ['정답']).map(x => String(x).slice(0, 20)), hasImg: false, at: old.get(q.id)?.at || base - (i + k), ...(q.rev ? { rev: q.rev } : {}) });
        b.set(doc(db, 'bankKeys', q.id), { ans: q.ans.map(x => String(x).slice(0, 100)) });
      });
      await b.commit(); done += Math.min(200, todo.length - i); m.textContent = `${done} / ${todo.length}문제 넣는 중…`;
    }
    if (!gone.length && !done) { m.textContent = ''; return; }
    m.textContent = `${gone.length ? `예전 문제 ${gone.length}개를 지우고 ` : ''}${done}문제를 넣었어요.`;
  } catch (e) { console.error(e); if (/bank-data/.test(e.message)) { m.textContent = ''; return; } m.textContent = '문제은행 맞추기 실패: ' + (e.code || e.message || '알 수 없는 오류'); }
}
function goDay(d) { S.day = d; S.editing = null; S.replying = null; S.noteOpen = null; const fd = $('#fd'); if (fd) fd.value = d; refresh(); }
function pickChip(set, id) { if (id === 'all') { if (set.size === S.roster.length) set.clear(); else S.roster.forEach(r => set.add(r.id)); } else if (set.has(id)) set.delete(id); else set.add(id); adminRefresh(); }
document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.pick) { S.pick = t.dataset.pick; landing(); return; }
  if (t.dataset.tab) { S.tab = t.dataset.tab; S.ovq = null; S.editing = S.replying = null; adminFrame(); adminRefresh(); return; }
  if (t.dataset.day) { const n = +t.dataset.day; goDay(n === 0 ? today() : shift(S.day, n)); return; }
  if (t.dataset.goto) { goDay(t.dataset.goto); const el = t.dataset.rid && document.getElementById('n-' + t.dataset.rid); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (t.dataset.sel) { pickChip(S.sel, t.dataset.sel); return; }
  if (t.dataset.bact === 'add') { const l = readBlanks(); l.push({ l: '', a: '' }); renderBlanks(l); document.querySelector('#bbl [data-bj]:last-child [data-bf=a]')?.focus(); return; }
  if (t.dataset.bact === 'del') { const l = readBlanks(); l.splice(+t.dataset.j, 1); renderBlanks(l); return; }
  if (t.dataset.bact === 'edit') { const q = S.bank.find(x => x.id === t.dataset.id); if (!q) return; if (!bkeyOf(q.id)) loadBKey(q.id); bankForm(q); bankRefresh(); $('#bkf').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (t.dataset.bact === 'cancel') { bankForm(null); bankRefresh(); return; }
  if (t.dataset.bact === 'noimg') { S.bdraft.keep = false; S.bdraft.img = ''; $('#bprev').innerHTML = ''; $('#bimgin').value = ''; return; }
  if (t.dataset.btf) { (S.bans[t.dataset.btf] || (S.bans[t.dataset.btf] = []))[+t.dataset.bi] = t.dataset.v; t.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === t)); return; }
  if (t.dataset.bmc) { S.bans[t.dataset.bmc] = [t.dataset.v]; t.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === t)); return; }
  if (t.dataset.bact === 'push') { pushNow(t); return; }
  if (t.dataset.bsel) { pickChip(S.bsel, t.dataset.bsel); return; }
  if (t.dataset.bauto) { const id = t.dataset.bauto, allOn = S.roster.every(autoOn);
    const tg = id === 'all' ? S.roster.map(r => [r, !allOn]) : [[S.roster.find(r => r.id === id), !autoOn(S.roster.find(r => r.id === id))]];
    for (const [r, on] of tg) if (r && autoOn(r) !== on) save(() => updateDoc(doc(db, 'roster', r.id), { auto: on }), t);
    return; }
  if (t.id === 'logout') {
    if (auth.currentUser?.isAnonymous && t.dataset.armed === undefined) { t.dataset.armed = ''; t.textContent = '코드를 다시 넣어야 해요. 한 번 더 누르기'; setTimeout(() => { if (t.isConnected) { delete t.dataset.armed; t.textContent = '로그아웃'; } }, 4000); return; }
    delete t.dataset.armed; t.textContent = '로그아웃';
    if (auth.currentUser?.isAnonymous) await deleteDoc(doc(db, 'people', auth.currentUser.uid)).catch(() => {});
    stopAll(); await signOut(auth); return;
  }
  if (t.id === 'areset') {
    const em = $('#ae').value.trim(), err = $('#jerr');
    if (!em) { err.textContent = '이메일을 먼저 적어 주세요.'; return; }
    try { await sendPasswordResetEmail(auth, em); err.innerHTML = '<span class="ok">비밀번호 재설정 메일을 보냈어요.</span>'; }
    catch (x) { err.textContent = AUTH_ERR[x.code] || '실패했어요: ' + (x.code || '알 수 없는 오류'); }
    return;
  }
  if (t.id === 'copyprev') {
    arm(t, () => save(async () => {
      const from = shift(S.day, -1), b = writeBatch(db); let n = 0;
      for (const r of S.roster) hwFor(r.id, from).forEach((h, i) => { b.set(doc(db, 'hw', uid('h')), { title: h.title, rid: r.id, date: S.day, at: Date.now() + i }); n++; });
      if (n) await b.commit();
    }, t), '한 번 더 누르면 복사');
    return;
  }
  if (t.dataset.mv) { openMedia(t.dataset.mv); return; }
  if (t.dataset.mvx !== undefined) { closeMedia(); return; }
  if (t.dataset.stab) { S.stab = t.dataset.stab; S.wnEdit = null; refresh(); return; }
  if (t.dataset.ov) { S.tab = 'hw'; S.day = t.dataset.ov; adminFrame(); adminRefresh(); window.scrollTo(0, 0); return; }
  // 답글 기다리는 메모: 하나면 그 메모로, 여러 개면 숙제 관리 맨 위의 메모 목록으로 가요
  if (t.dataset.pend) { const L = pendingNotes(), one = L.length === 1 && L[0]; if (!L.length) return;
    S.tab = 'hw'; S.editing = S.replying = null; if (one) S.day = one.h.date; adminFrame(); adminRefresh();
    (one ? document.getElementById('n-' + one.h.id) : $('#inbox'))?.scrollIntoView({ block: one ? 'center' : 'start' }); return; }
  if (t.dataset.ovq !== undefined) { const open = !!t.dataset.ovq; if (open) S.ovY = scrollY;
    S.ovq = open ? { rid: t.dataset.ovq, day: t.dataset.d } : null; adminRefresh(); scrollTo(0, open ? 0 : S.ovY); if (open) $('#ovqh').focus({ preventScroll: true }); return; }
  if (t.dataset.ovw) { const n = +t.dataset.ovw; S.ovEnd = n === 0 ? today() : shift(S.ovEnd, n); adminRefresh(); return; }
  if (t.id === 'vclose') { closeViewer(); return; }
  if (t.id === 'vdel') {
    const pid = S.view2;
    arm(t, () => save(async () => {
      await deleteDoc(doc(db, 'photos', pid));
      if (S.view === 'student') { const cur = mySub(), photos = {}; for (const [k, v] of Object.entries(cur?.photos || {})) { const f = (v || []).filter(p => p.id !== pid); if (f.length) photos[k] = f; }
        await setDoc(doc(db, 'subs', auth.currentUser.uid), subPayload({ photos })); }
      S.pics[pid] = 'gone'; closeViewer(); refresh();
    }, t), '한 번 더 누르면 사진 삭제');
    return;
  }
  const id = t.dataset.id, a = t.dataset.act;
  if (a === 'phview') { openViewer(id, t.dataset.del === '1'); return; }
  if (a === 'tog') {
    if (!S.profile) return; const cur = mySub(), done = { ...(cur?.done || {}) };
    if (done[id]) delete done[id]; else done[id] = { at: Date.now() };
    await saveMine(done, { ...(cur?.notes || {}) }, t);
  } else if (a === 'nopen') { S.noteOpen = id; refresh(); $('#nt')?.focus(); }
  else if (a === 'nclose') { S.noteOpen = null; refresh(); }
  else if (a === 'nsave') {
    const cur = mySub(), notes = { ...(cur?.notes || {}) }, v = ($('#nt')?.value || '').trim();
    if (v) notes[id] = { text: v.slice(0, 500), at: Date.now() }; else delete notes[id];
    if (await saveMine({ ...(cur?.done || {}) }, notes, t)) { S.noteOpen = null; refresh(); }
  }
  else if (a === 'cdel' || a === 'ccdel' || a === 'xoff') {
    const r = S.roster.find(x => x.id === id); if (!r) return; const i = +t.dataset.i;
    const upd = a === 'cdel' ? { sched: (r.sched || []).filter((_, k) => k !== i) } : a === 'ccdel' ? { courses: (r.courses || []).filter((_, k) => k !== i) } : { off: (r.off || []).filter(d => d !== t.dataset.d) };
    if (a === 'xoff') await save(() => updateDoc(doc(db, 'roster', id), upd)); else arm(t, () => save(() => updateDoc(doc(db, 'roster', id), upd)), '삭제?');
  }
  else if (a === 'bsub') {
    const q = S.bank.find(x => x.id === id); if (!q || !S.profile) return;
    const A = S.bans[id] || [], labels = q.labels || [''], left = labels.filter((_, j) => !String(A[j] || '').trim()).length;
    const d = allSets().find(x => x.id === t.dataset.set); if (!d) return;
    arm(t, async () => { const rid = S.profile.rid, day = d.day, set = setKey(d), cur = attOf(rid, id), v = nextV(q, rid, d); if (v === null) return;
      const hist = [...(cur?.hist || []).filter(h => !(h.day === day && (h.set || '') === set)), { day, ...(set ? { set } : {}), ...(v ? { v } : {}), ans: labels.map((_, j) => String(A[j] || '').trim().slice(0, 100)), at: Date.now() }].slice(-30);
      if (await save(() => setDoc(doc(db, 'battempts', rid + '_' + id), { rid, qid: id, hist }), t)) { delete S.bkeys[id]; delete S.bans[id]; refresh(); } },
      left ? (tfOf(q) ? `안 고른 보기가 ${left}개 있어요. 그래도 제출하려면 한 번 더` : `빈칸 ${left}개가 비었어요. 그래도 제출하려면 한 번 더`) : '한 번 더 누르면 제출');
  }
  else if (a === 'bdel') arm(t, () => save(async () => { const b = writeBatch(db), q = S.bank.find(x => x.id === id);
    if (isBook(id) && q) b.set(doc(db, 'bank', id), { cat: q.cat, sub: q.sub, text: '(삭제한 문제)', labels: q.labels || ['정답'], hasImg: false, at: q.at || Date.now(), del: true }); else b.delete(doc(db, 'bank', id));
    b.delete(doc(db, 'bankImg', id)); b.delete(doc(db, 'bankKeys', id)); await b.commit(); if (S.bedit === id && $('#bkf')) bankForm(null); }));
  else if (a === 'mdedit') { const m = S.media.find(x => x.id === id); if (!m) return; mediaForm(m); mediaRefresh(); $('#mdf').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (a === 'mdcancel') { mediaForm(null); mediaRefresh(); }
  else if (a === 'mddel') arm(t, () => save(async () => { await deleteDoc(doc(db, 'bank', id)); if (S.medit === id && $('#mdf')) mediaForm(null); }));
  else if (a === 'wnadd') { S.wnAdd = !S.wnAdd; refresh(); $('#wxt')?.focus(); }
  else if (a === 'wnall') { S.wnAll = !S.wnAll; refresh(); }
  else if (a === 'wnedit') { S.wnEdit = id; refresh(); $('#wnv')?.focus(); }
  else if (a === 'wncancel') { S.wnEdit = null; refresh(); }
  else if (a === 'wnsave' || a === 'wnok') {
    if (!S.profile) return; const cur = mySub(), wn = { ...(cur?.wn || {}) }, wnx = [...(cur?.wnx || [])], memo = () => ($('#wnv')?.value || '').trim().slice(0, 800);
    if (id.startsWith('x:')) { const xid = id.slice(2), base = wnxOf(S.profile.rid).find(x => x.id === xid); if (!base) return;
      const x = { ...base, at: base.at || Date.now() }; if (a === 'wnsave') x.memo = memo(); else x.ok = !x.ok;
      const j = wnx.findIndex(y => y.id === xid); if (j >= 0) wnx[j] = x; else wnx.push(x); }
    else { const e = { ...(wnOf(S.profile.rid)[id] || {}), at: Date.now() }; if (a === 'wnsave') e.memo = memo(); else e.ok = !e.ok; wn[id] = e; }
    if (await save(() => setDoc(doc(db, 'subs', auth.currentUser.uid), subPayload({ wn, wnx })), t)) { S.wnEdit = null; refresh(); }
  }
  else if (a === 'wnxsave') {
    const title = ($('#wxt')?.value || '').trim(); if (!title) { $('#wxt')?.focus(); return; }
    const wnx = [...(mySub()?.wnx || [])]; wnx.push({ id: uid('w'), title: title.slice(0, 120), memo: ($('#wxm')?.value || '').trim().slice(0, 800), ok: false, at: Date.now() });
    if (await save(() => setDoc(doc(db, 'subs', auth.currentUser.uid), subPayload({ wnx })), t)) { S.wnAdd = false; refresh(); }
  }
  else if (a === 'wndel') arm(t, () => save(async () => { await setDoc(doc(db, 'subs', auth.currentUser.uid), subPayload({ wnx: (mySub()?.wnx || []).filter(x => x.id !== id) })); refresh(); }));
  else if (a === 'edit') { S.editing = id; adminRefresh(); const ed = $('#edv'); if (ed) { ed.focus(); ed.select(); } }
  else if (a === 'ecancel') { S.editing = null; adminRefresh(); }
  else if (a === 'esave') {
    const h = S.hw.find(x => x.id === id), v = $('#edv')?.value.trim(); if (!h || !v) return;
    if (await save(() => setDoc(doc(db, 'hw', id), { ...hwData(h), title: v.slice(0, 80) }), t)) { S.editing = null; adminRefresh(); }
  }
  else if (a === 'reply') { S.replying = id; adminRefresh(); $('#rpv')?.focus(); }
  else if (a === 'rcancel') { S.replying = null; adminRefresh(); }
  else if (a === 'rsave') {
    const h = S.hw.find(x => x.id === id), v = ($('#rpv')?.value || '').trim(); if (!h) return;
    const d = hwData(h); if (v) { d.reply = v.slice(0, 500); d.replyAt = Date.now(); } else { delete d.reply; delete d.replyAt; }
    if (await save(() => setDoc(doc(db, 'hw', id), d), t)) { S.replying = null; adminRefresh(); }
  }
  else if (a === 'del') arm(t, () => save(() => deleteDoc(doc(db, 'hw', id))));
  else if (a === 'sdel') arm(t, () => save(async () => {
    const r = S.roster.find(x => x.id === id), old = await getDocs(query(collection(db, 'quizSubs'), where('rid', '==', id))); const b = writeBatch(db);
    b.delete(doc(db, 'roster', id)); if (r?.sc) b.delete(doc(db, 'codes', r.sc)); if (r?.pc) b.delete(doc(db, 'codes', r.pc));
    for (const p of Object.values(S.people)) if (p.rid === id) b.delete(doc(db, 'people', p.id));
    for (const h of S.hw) if (h.rid === id) b.delete(doc(db, 'hw', h.id));
    old.forEach(s => b.delete(s.ref)); // 예전 [퀴즈 내기]로 푼 기록
    await b.commit();
  }));
  else if (a === 'copy') {
    const r = S.roster.find(x => x.id === id); if (!r) return;
    const url = location.href.split('#')[0].split('?')[0];
    const txt = `[${NAME}] ${r.name} 학생 참여 안내\n앱 주소: ${url}\n학생 코드: ${r.sc}\n학부모 코드: ${r.pc}\n(앱에서 학생/학부모를 고르고 코드를 넣으세요)`;
    try { await navigator.clipboard.writeText(txt); t.textContent = '복사했어요'; } catch { t.textContent = '복사가 막혔어요'; }
    setTimeout(() => { if (t.isConnected) t.textContent = '안내문 복사'; }, 2500);
  }
});
document.addEventListener('input', e => {
  if (e.target.dataset?.bq) { (S.bans[e.target.dataset.bq] || (S.bans[e.target.dataset.bq] = []))[+e.target.dataset.bi] = e.target.value; }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#viewer')) closeViewer();
  if (e.target.id === 'edv' && e.key === 'Enter') { e.preventDefault(); document.querySelector('[data-act="esave"]')?.click(); }
  if (e.target.id === 'edv' && e.key === 'Escape') { S.editing = null; adminRefresh(); }
});
document.addEventListener('change', async e => {
  if (e.target.dataset?.ph) { upPhotos(e.target); return; }
  if (e.target.id === 'bcat') { S.bdraft.cat = e.target.value; $('#bsub').innerHTML = CATS[e.target.value].map(x => `<option>${x}</option>`).join(''); S.bdraft.sub = $('#bsub').value; return; }
  if (e.target.id === 'bsub') { S.bdraft.sub = e.target.value; return; }
  if (e.target.id === 'bkfilter') { S.bkf = e.target.value; bankRefresh(); return; }
  if (e.target.id === 'bimgin') { const f = e.target.files?.[0]; if (!f) return; $('#bprev').innerHTML = '<p class="note">그림 줄이는 중…</p>';
    try { S.bdraft.img = await shrink(f, 1600, 0.85, 700000); S.bdraft.keep = false; $('#bprev').innerHTML = `<img class="bimg" src="${S.bdraft.img}" alt="미리보기"><button type="button" class="mini" data-bact="noimg">그림 빼기</button>`; } catch { $('#bprev').innerHTML = '<p class="err">그림을 열 수 없어요.</p>'; } return; }
  if (e.target.dataset?.qn !== undefined) { const r = S.roster.find(x => x.id === e.target.closest('li[data-rid]')?.dataset.rid); if (!r) return;
    save(() => updateDoc(doc(db, 'roster', r.id), { qn: qnOf({ qn: e.target.value }) })); return; }
  if (e.target.dataset?.rc || e.target.dataset?.rs) {
    const li = e.target.closest('li[data-rid]'), r = S.roster.find(x => x.id === li?.dataset.rid); if (!r) return;
    const set = new Set(r.range || []);
    if (e.target.dataset.rc) { const c = e.target.dataset.rc; for (const x of CATS[c]) e.target.checked ? set.add(c + '/' + x) : set.delete(c + '/' + x); }
    else e.target.checked ? set.add(e.target.dataset.rs) : set.delete(e.target.dataset.rs);
    save(() => updateDoc(doc(db, 'roster', r.id), { range: [...set].filter(hasCat) })); return; }
  if (e.target.id === 'pvsel') { S.prev = e.target.value; adminRefresh(); }
  if (e.target.id === 'fd' && e.target.value) { S.day = e.target.value; S.editing = null; adminRefresh(); }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, btn = f.querySelector('[type=submit]');
  if (f.id === 'jf') return joinWithCode($('#jc').value.trim().toUpperCase(), S.pick, btn);
  if (f.id === 'af') {
    const err = $('#jerr'); btn.disabled = true;
    try { await signInWithEmailAndPassword(auth, $('#ae').value.trim(), $('#ap').value); }
    catch (x) { err.textContent = AUTH_ERR[x.code] || '로그인 실패: ' + (x.code || '알 수 없는 오류'); }
    finally { if (btn.isConnected) btn.disabled = false; }
    return;
  }
  if (f.id === 'hwf') {
    const date = $('#fd').value, lines = $('#fx').value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 20), fm = $('#fmsg');
    const rids = [...S.sel].filter(id => S.roster.find(r => r.id === id));
    if (!rids.length) { fm.textContent = '받을 학생을 골라 주세요.'; return; }
    if (!date || !lines.length) return;
    const b = writeBatch(db), now = Date.now();
    for (const rid of rids) lines.forEach((title, i) => b.set(doc(db, 'hw', uid('h')), { title: title.slice(0, 80), rid, date, at: now + i }));
    if (await save(() => b.commit(), btn)) { $('#fx').value = ''; fm.textContent = `${rids.length}명에게 숙제 ${lines.length}개를 냈어요.`; S.day = date; refresh(); }
  } else if (f.id === 'bkf') {
    const fm = $('#bmsg'), cat = $('#bcat').value, sub = $('#bsub').value, text = $('#btext').value.trim(), bl = readBlanks();
    const old = S.bedit ? S.bank.find(x => x.id === S.bedit) : null;
    if (S.bedit && !old) { bankForm(null); bankRefresh(); fm.textContent = '이 문제는 이미 삭제됐어요.'; return; }
    const keep = !!old && S.bdraft.keep;
    if (!S.bdraft.img && !keep && !text) { fm.textContent = '문제 그림이나 문제 글을 넣어 주세요.'; return; }
    if (bl.some(b => !b.a.trim())) { fm.textContent = '모든 빈칸의 정답을 적어 주세요.'; return; }
    const id = old ? old.id : uid('b'), b = writeBatch(db), img = S.bdraft.img;
    b.set(doc(db, 'bank', id), { cat, sub, text: text.slice(0, 600), labels: bl.map(x => x.l.trim().slice(0, 20)), hasImg: !!img || keep, at: old ? old.at || Date.now() : Date.now(), ...(old ? { edited: Date.now() } : {}) });
    b.set(doc(db, 'bankKeys', id), { ans: bl.map(x => x.a.trim().slice(0, 100)) });
    if (img) b.set(doc(db, 'bankImg', id), { data: img });
    else if (old?.hasImg && !keep) b.delete(doc(db, 'bankImg', id));
    if (old) { if (await save(() => b.commit(), btn)) { if (img) S.bimg[id] = img; else if (!keep) delete S.bimg[id]; bankForm(null); bankRefresh(); $('#bmsg').textContent = `${cat} · ${sub} 문제를 고쳤어요.`; } return; }
    if (await save(() => b.commit(), btn)) { if (img) S.bimg[id] = img; S.bdraft.img = ''; $('#bprev').innerHTML = ''; $('#bimgin').value = ''; $('#btext').value = ''; renderBlanks([{ l: '', a: '' }]); fm.textContent = `${cat} · ${sub} 문제를 저장했어요.`; }
  } else if (f.id === 'mdf') {
    const fm = $('#mdmsg'), text = $('#mdt').value.trim(), url = mediaUrl($('#mdu').value), note = $('#mdn').value.trim(), old = S.medit ? S.media.find(x => x.id === S.medit) : null;
    if (S.medit && !old) { mediaForm(null); mediaRefresh(); $('#mdmsg').textContent = '이 자료는 이미 삭제됐어요.'; return; }
    if (!text) { fm.textContent = '제목을 적어 주세요.'; return; }
    if (!url) { fm.textContent = '링크 주소를 확인해 주세요. https:// 로 시작하는 주소를 그대로 붙여 넣으면 돼요.'; return; }
    const d = { cat: '동영상 자료', sub: '자료', text, labels: ['정답'], hasImg: false, at: old?.at || Date.now(), del: true, media: true, url, note };
    if (await save(() => setDoc(doc(db, 'bank', old ? old.id : uid('m')), d), btn) && $('#mdf')) { mediaForm(null); mediaRefresh(); $('#mdmsg').textContent = old ? '자료를 고쳤어요.' : '자료를 넣었어요.'; }
  } else if (f.id === 'stf') {
    const name = $('#sn').value.trim(); if (!name) return;
    const used = new Set(S.roster.flatMap(r => [r.sc, r.pc])); let sc, pc;
    do { sc = mkCode(); } while (used.has(sc)); do { pc = mkCode(); } while (used.has(pc) || pc === sc);
    const rid = uid('s'), b = writeBatch(db);
    b.set(doc(db, 'roster', rid), { name, sc, pc, at: Date.now() });
    b.set(doc(db, 'codes', sc), { rid, role: 'student' });
    b.set(doc(db, 'codes', pc), { rid, role: 'parent' });
    if (await save(() => b.commit(), btn)) f.reset();
  }
});

/* 앱을 켜 둔 채로 아침 9시가 지나도 새 문제가 나오도록, 날짜가 바뀌었는지 1분마다·앱으로 돌아올 때 확인해요. */
let lastQday = qday();
const dayCheck = () => { if (qday() === lastQday) return; lastQday = qday(); if (S.view === 'student' || S.view === 'parent' || S.view === 'admin') refresh(true); };
setInterval(dayCheck, 60e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden) dayCheck(); });
