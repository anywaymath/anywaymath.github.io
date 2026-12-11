// 숙제 알림장 — 앱 동작 코드 (고칠 필요 없어요. 설정은 config.js 에서)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, doc, getDoc, setDoc, deleteDoc, onSnapshot, query, where, writeBatch } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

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
const S = { user: null, profile: null, view: null, tab: 'hw', prev: '', pick: 'student', day: today(), sel: new Set(), editing: null, hw: [], roster: [], people: {}, subs: [], unsub: [] };
const stopAll = () => { S.unsub.forEach(f => f()); S.unsub = []; };
const rows = snap => snap.docs.map(d => ({ ...d.data(), id: d.id }));
const byName = () => [...S.roster].sort((a, b) => String(a.name).localeCompare(String(b.name), 'ko'));
function doneOf(rid) { const o = {}; for (const s of S.subs) if (s.rid === rid) Object.assign(o, s.done || {}); return o; }
const hwFor = (rid, day) => S.hw.filter(h => h.rid === rid && h.date === day).sort((a, b) => (a.at || 0) - (b.at || 0));
const lateFor = (rid, done) => S.hw.filter(h => h.rid === rid && h.date < today() && !done[h.id]).sort((a, b) => String(a.date).localeCompare(String(b.date)) || (a.at || 0) - (b.at || 0));
const fail = e => { console.error(e); const p = document.createElement('p'); p.className = 'err'; p.textContent = '문제가 생겼어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'; app.prepend(p); setTimeout(() => p.remove(), 5000); };
async function save(fn, btn) { if (btn) btn.disabled = true; try { await fn(); return true; } catch (e) { fail(e); return false; } finally { if (btn) btn.disabled = false; } }
function arm(b, go, text = '한 번 더 누르면 삭제') { if (b.dataset.armed !== undefined) { go(); return; } b.dataset.armed = ''; const o = b.textContent; b.textContent = text; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = o; } }, 3000); }

/* ---------- 공통 그림 ---------- */
function ring(p) { const r = 62, c = 2 * Math.PI * r; return `<svg viewBox="0 0 148 148" aria-hidden="true"><circle cx="74" cy="74" r="${r}" fill="none" stroke="var(--line)" stroke-width="14"/><circle cx="74" cy="74" r="${r}" fill="none" stroke="var(--yel)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}"/></svg>`; }
const dayNav = () => `<div class="dnav"><button data-day="-1" aria-label="이전 날">◀</button><b>${md(S.day)}${S.day === today() ? ' · 오늘' : ''}</b><button data-day="1" aria-label="다음 날">▶</button>${S.day !== today() ? '<button data-day="0">오늘로</button>' : ''}</div>`;
function item(h, done, mode, showDate) {
  const ok = !!done[h.id], late = !ok && h.date < today();
  const act = mode === 'student' ? `data-act="tog" data-id="${esc(h.id)}"` : 'disabled';
  const right = ok ? `<div class="due"><small>${clock(done[h.id].at)} 완료</small></div>` : late && !showDate ? '<div class="due"><small class="lt">못 했어요</small></div>' : '';
  return `<li class="hw ${ok ? 'done' : late ? 'late' : ''}"><button class="chk" ${act} aria-pressed="${ok}" aria-label="${esc(h.title)} 완료 표시">${ok ? '✓' : ''}</button>
  <div class="hb"><b>${esc(h.title)}</b>${showDate ? `<p class="lt">${md(h.date)} 숙제</p>` : ''}</div>${right}</li>`;
}
const listOr = (arr, done, mode, showDate, empty) => arr.length ? `<ul class="list">${arr.map(h => item(h, done, mode, showDate)).join('')}</ul>` : `<p class="empty">${empty}</p>`;

function studentHTML(rid, mode) {
  const r = S.roster.find(x => x.id === rid), done = doneOf(rid), list = hwFor(rid, S.day);
  const k = list.filter(h => done[h.id]).length, late = lateFor(rid, done);
  const when = S.day === today() ? '오늘' : md(S.day);
  return `<section class="hero"><div class="ring">${ring(list.length ? k / list.length : 0)}<div class="rn"><b>${k}/${list.length}</b><small>완료</small></div></div>
  <div><h1>${esc(r?.name || '학생')}의 ${when} 수학 숙제</h1><p class="lead">${list.length ? (k === list.length ? '다 끝냈어요. 잘했어요!' : `남은 숙제 ${list.length - k}개`) : '이 날은 숙제가 없어요.'}${late.length ? ` · 밀린 숙제 ${late.length}개` : ''}</p></div></section>
  ${dayNav()}${listOr(list, done, mode, false, '이 날은 숙제가 없어요.')}
  ${late.length ? `<h2>밀린 숙제 ${late.length}개</h2>${listOr(late, done, mode, true, '')}` : ''}`;
}
function parentHTML(rid) {
  const r = S.roster.find(x => x.id === rid), done = doneOf(rid), late = lateFor(rid, done);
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
  ${dayNav()}${listOr(list, done, 'view', false, '이 날은 숙제가 없어요.')}
  ${late.length ? `<h2>밀린 숙제</h2>${listOr(late, done, 'view', true, '')}` : ''}`;
}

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
function adminFrame() {
  app.innerHTML = `<nav class="tabs" role="tablist">${[['hw', '숙제 관리'], ['st', '학생·학부모'], ['pv', '화면 미리보기']].map(([k, t]) => `<button role="tab" data-tab="${k}" aria-selected="${S.tab === k}">${t}</button>`).join('')}</nav><div id="tb"></div>`;
  const tb = $('#tb');
  if (S.tab === 'hw') {
    tb.innerHTML = `<form class="panel" id="hwf"><h2 style="margin-top:0">수학 숙제 내기</h2>
    <div class="grid"><label>날짜<input id="fd" type="date" required value="${S.day}"></label></div>
    <fieldset class="pick"><legend>받을 학생 (여러 명 고를 수 있어요)</legend><div class="chips" id="who"></div></fieldset>
    <label>숙제 내용 · 한 줄에 하나씩<textarea id="fx" required rows="3" placeholder="익힘책 24~25쪽&#10;연산 문제지 2장"></textarea></label>
    <div class="row"><button class="pri" type="submit">숙제 내기</button><span class="note" id="fmsg" role="status"></span></div></form>
    <div id="dnav"></div><ul class="adm" id="daybody"></ul>`;
  } else if (S.tab === 'st') {
    tb.innerHTML = `<form class="panel" id="stf"><h2 style="margin-top:0">학생 추가</h2><div class="row" style="margin-top:0"><input id="sn" required maxlength="20" placeholder="학생 이름" style="flex:1 1 200px"><button class="pri" type="submit">추가</button></div>
    <p class="note">학생마다 학생 코드와 학부모 코드가 만들어져요. 앱 주소와 함께 코드를 보내 주세요.</p></form>
    <h2>학생 명단</h2><ul class="adm" id="stlist"></ul>`;
  } else {
    tb.innerHTML = `<div class="panel"><label>미리 볼 학생<select id="pvsel"></select></label><p class="note">학생과 학부모에게 보이는 화면이에요. 여기서는 체크할 수 없어요.</p></div><div class="pv" id="pvbody"></div>`;
  }
}
function adminRefresh() {
  if (S.tab === 'hw') {
    for (const id of [...S.sel]) if (!S.roster.find(r => r.id === id)) S.sel.delete(id);
    const all = S.roster.length && S.sel.size === S.roster.length;
    $('#who').innerHTML = S.roster.length ? `<button type="button" data-sel="all" aria-pressed="${all}">전체</button>` + byName().map(r => `<button type="button" data-sel="${esc(r.id)}" aria-pressed="${S.sel.has(r.id)}">${esc(r.name)}</button>`).join('') : '<span class="note">먼저 [학생·학부모] 탭에서 학생을 추가해 주세요.</span>';
    const prevDay = S.roster.some(r => hwFor(r.id, shift(S.day, -1)).length);
    $('#dnav').innerHTML = dayNav() + (prevDay ? `<button class="mini" id="copyprev">전날 숙제를 이 날로 복사</button>` : '');
    const keep = $('#edv')?.value;
    $('#daybody').innerHTML = S.roster.length ? byName().map(r => {
      const its = hwFor(r.id, S.day), done = doneOf(r.id), k = its.filter(h => done[h.id]).length;
      return `<li><div class="ah"><b>${esc(r.name)}</b><span class="meta" style="margin:0">${its.length ? `완료 ${k}/${its.length}` : ''}</span></div>
      ${its.length ? `<div class="bar"><i style="width:${k / its.length * 100}%"></i></div><ul class="items">${its.map(h => S.editing === h.id
        ? `<li class="it"><input id="edv" maxlength="80" value="${esc(h.title)}" aria-label="숙제 내용 수정"><button class="mini pri" data-act="esave" data-id="${esc(h.id)}">저장</button><button class="mini" data-act="ecancel">취소</button></li>`
        : `<li class="it ${done[h.id] ? 'y' : ''}"><span class="dot">${done[h.id] ? '✓' : ''}</span><span class="tt">${esc(h.title)}</span><button class="mini" data-act="edit" data-id="${esc(h.id)}">수정</button><button class="mini danger" data-act="del" data-id="${esc(h.id)}">삭제</button></li>`).join('')}</ul>`
        : '<p class="note" style="margin:6px 0 0">이 날 숙제 없음</p>'}</li>`;
    }).join('') : '';
    if (keep != null && $('#edv')) { $('#edv').value = keep; $('#edv').focus(); }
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
  S.view = v;
  $('#role').hidden = !['admin', 'student', 'parent'].includes(v);
  $('#role').textContent = { admin: '선생님', student: '학생', parent: '학부모' }[v] || '';
  $('#logout').hidden = !auth.currentUser || v === 'landing';
  if (v === 'admin') adminFrame(); else if (v === 'landing') landing();
}
function refresh() {
  if (S.view === 'admin') adminRefresh();
  else if (S.view === 'student') app.innerHTML = studentHTML(S.profile.rid, 'student');
  else if (S.view === 'parent') app.innerHTML = parentHTML(S.profile.rid);
}
const listen = (ref, fn) => S.unsub.push(onSnapshot(ref, fn, e => { console.error(e); msg('데이터를 읽을 권한이 없거나 연결이 끊겼어요. 보안 규칙을 새것으로 바꿨는지 확인하고 다시 로그인해 주세요.'); }));

function startAdmin() {
  stopAll(); S.day = today(); setView('admin');
  listen(collection(db, 'hw'), s => { S.hw = rows(s); refresh(); });
  listen(collection(db, 'roster'), s => { S.roster = rows(s); refresh(); });
  listen(collection(db, 'people'), s => { S.people = {}; for (const p of rows(s)) S.people[p.id] = p; refresh(); });
  listen(collection(db, 'subs'), s => { S.subs = rows(s); refresh(); });
}
function startMember(p) {
  stopAll(); S.profile = p; S.day = today(); setView(p.role); msg('불러오는 중…');
  listen(query(collection(db, 'hw'), where('rid', '==', p.rid)), s => { S.hw = rows(s); refresh(); });
  listen(doc(db, 'roster', p.rid), s => {
    if (!s.exists()) { stopAll(); setView('landing'); landing('명단에서 빠졌어요. 선생님께 새 코드를 받아 주세요.'); return; }
    S.roster = [{ ...s.data(), id: s.id }]; refresh();
  });
  listen(query(collection(db, 'subs'), where('rid', '==', p.rid)), s => { S.subs = rows(s); refresh(); });
}
async function loadProfile(u) {
  if (u.email && u.email.toLowerCase() === ADMIN) return startAdmin();
  if (!u.isAnonymous) { await signOut(auth); landing('선생님 계정이 아니에요.'); return; }
  const snap = await getDoc(doc(db, 'people', u.uid));
  if (snap.exists()) startMember(snap.data()); else { stopAll(); setView('landing'); }
}
onAuthStateChanged(auth, async u => {
  S.user = u;
  if (!u) { stopAll(); S.profile = null; setView('landing'); return; }
  try { await loadProfile(u); } catch (e) { console.error(e); msg('연결에 문제가 있어요. 새로고침해 주세요.'); }
});

/* ---------- 버튼과 입력 ---------- */
function goDay(d) { S.day = d; S.editing = null; const fd = $('#fd'); if (fd) fd.value = d; refresh(); }
document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.pick) { S.pick = t.dataset.pick; landing(); return; }
  if (t.dataset.tab) { S.tab = t.dataset.tab; S.editing = null; adminFrame(); adminRefresh(); return; }
  if (t.dataset.day) { const n = +t.dataset.day; goDay(n === 0 ? today() : shift(S.day, n)); return; }
  if (t.dataset.goto) { goDay(t.dataset.goto); return; }
  if (t.dataset.sel) {
    const id = t.dataset.sel;
    if (id === 'all') { if (S.sel.size === S.roster.length) S.sel.clear(); else S.roster.forEach(r => S.sel.add(r.id)); }
    else if (S.sel.has(id)) S.sel.delete(id); else S.sel.add(id);
    adminRefresh(); return;
  }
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
  const id = t.dataset.id, a = t.dataset.act;
  if (a === 'tog') {
    const me = S.profile; if (!me) return;
    const cur = S.subs.find(s => s.id === auth.currentUser?.uid), done = { ...(cur?.done || {}) };
    if (done[id]) delete done[id]; else done[id] = { at: Date.now() };
    await save(() => setDoc(doc(db, 'subs', auth.currentUser.uid), { rid: me.rid, done }), t);
  } else if (a === 'edit') { S.editing = id; adminRefresh(); const ed = $('#edv'); if (ed) { ed.focus(); ed.select(); } }
  else if (a === 'ecancel') { S.editing = null; adminRefresh(); }
  else if (a === 'esave') {
    const h = S.hw.find(x => x.id === id), v = $('#edv')?.value.trim(); if (!h || !v) return;
    if (await save(() => setDoc(doc(db, 'hw', id), { title: v.slice(0, 80), rid: h.rid, date: h.date, at: h.at || Date.now() }), t)) { S.editing = null; adminRefresh(); }
  }
  else if (a === 'del') arm(t, () => save(() => deleteDoc(doc(db, 'hw', id))));
  else if (a === 'sdel') arm(t, () => save(async () => {
    const r = S.roster.find(x => x.id === id); const b = writeBatch(db);
    b.delete(doc(db, 'roster', id)); if (r?.sc) b.delete(doc(db, 'codes', r.sc)); if (r?.pc) b.delete(doc(db, 'codes', r.pc));
    for (const p of Object.values(S.people)) if (p.rid === id) b.delete(doc(db, 'people', p.id));
    for (const h of S.hw) if (h.rid === id) b.delete(doc(db, 'hw', h.id));
    await b.commit();
  }));
  else if (a === 'copy') {
    const r = S.roster.find(x => x.id === id); if (!r) return;
    const url = location.href.split('#')[0].split('?')[0];
    const txt = `[${NAME}] ${r.name} 참여 안내\n앱 주소: ${url}\n학생 코드: ${r.sc}\n학부모 코드: ${r.pc}\n(앱에서 학생/학부모를 고르고 코드를 넣으세요)`;
    try { await navigator.clipboard.writeText(txt); t.textContent = '복사했어요'; } catch { t.textContent = '복사가 막혔어요'; }
    setTimeout(() => { if (t.isConnected) t.textContent = '안내문 복사'; }, 2500);
  }
});
document.addEventListener('keydown', e => { if (e.target.id === 'edv' && e.key === 'Enter') { e.preventDefault(); document.querySelector('[data-act="esave"]')?.click(); } if (e.target.id === 'edv' && e.key === 'Escape') { S.editing = null; adminRefresh(); } });
document.addEventListener('change', e => {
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
