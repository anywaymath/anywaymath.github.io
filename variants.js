// 숫자 바꿔 내기 — 교재 빈칸 문제를 두 번 이상 맞힌 학생에게, 같은 개념을 다른 숫자로 물어보는 문제를 만들어요.
// 정답과 보기는 바뀐 숫자로 다시 계산해요. 같은 문제 id와 같은 번호(v)로는 언제나 똑같은 문제가 나와요.
// 이미 푼 문제를 다시 그릴 때도 이 번호를 쓰니, 아래 식이나 차례를 고치면 예전에 푼 화면의 숫자도 달라져요.

/* 정해진 번호에서 늘 같은 차례로 나오는 난수 */
function rng(seed) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const pick = arr => arr[int(0, arr.length - 1)];
  const mix = arr => { const x = [...arr]; for (let i = x.length - 1; i > 0; i--) { const j = int(0, i); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  return { int, pick, mix };
}
const fact = n => { let v = 1; for (let i = 2; i <= n; i++) v *= i; return v; };
const P = (n, r) => { let v = 1; for (let i = 0; i < r; i++) v *= n - i; return v; };
const C = (n, r) => Math.round(P(n, r) / fact(r));
const H = (n, r) => C(n + r - 1, r);
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const m = s => `\\(${s}\\)`;                              // 수식
const op = (n, k, r) => `{}_{${n}}\\mathrm{${k}}_{${r}}`; // nCr, nPr, nHr
const fr = (a, b) => { const g = gcd(Math.abs(a), b); return b / g === 1 ? `${a / g}` : `\\dfrac{${a / g}}{${b / g}}`; };
const HEAD = '[개념 빈칸] ', GAP = '(   )', MGAP = '(\\quad)';

/* 객관식: opts는 [보기 글, 값] 5개이고 첫째가 정답. 값이 겹치는 보기가 있으면 null(숫자를 다시 뽑아요). */
function mc(R, stem, opts) {
  if (opts.some(([, v], i) => !Number.isFinite(v) || opts.some(([, w], j) => j < i && Math.abs(v - w) < 1e-9))) return null;
  const s = R.mix(opts), k = s.indexOf(opts[0]);
  return { text: HEAD + stem + s.map(([t], i) => `\n${'①②③④⑤'[i]} ${m(t)}`).join(''), ans: [`${'①②③④⑤'[k]},${k + 1}`] };
}
const nums = (...v) => v.map(x => [String(x), x]);
const fracs = (...v) => v.map(([a, b]) => [fr(a, b), a / b]);
const blank = (stem, ...ans) => ({ text: HEAD + stem, ans });

const GEN = {
  /* ---- 경우의 수 ---- */
  v_s01b_00: R => { const a = R.int(8, 20), b = R.int(7, 18), c = R.int(2, 6); if (a === b) return null;
    return mc(R, `두 사건 ${m('A')}, ${m('B')}에 대하여 ${m(`n(A)=${a}`)}, ${m(`n(B)=${b}`)}, ${m(`n(A\\cap B)=${c}`)}일 때, ${m(`n(A\\cup B)=${MGAP}`)}이다.`, nums(a + b - c, a + b, a + b + c, a + b - 2 * c, a - c)); },
  v_s01b_01: R => { const s = R.int(20, 50), none = R.int(3, 9), both = R.int(3, 9), u = s - both; if (none + both >= s - 4) return null;
    return mc(R, `전체 경우의 수가 ${s}이고 ${m(`n(A^{C}\\cap B^{C})=${none}`)}, ${m(`n(A^{C}\\cup B^{C})=${u}`)}일 때, 여사건을 이용하면 ${m(`n(A\\cup B)=${MGAP}`)}이다.`, nums(s - none, s - u, u - none, none, u)); },
  v_s01b_02: R => { const n = R.int(4, 7); return blank(`서로 다른 ${n}개를 일렬로 나열하는 경우의 수는 ${GAP}이다.`, `${fact(n)},${n}!`); },
  v_s01b_03: R => { const n = R.int(7, 15), r = R.int(2, 6), o = [n - r, n - r + 1, n - r - 1, r - 1, r + 1]; if (o.includes(r)) return null;
    return mc(R, `조합 ${m(op(n, 'C', r))}에 대해 ${m(`${op(n, 'C', r)}=${op(n, 'C', MGAP)}`)}가 성립한다.`, nums(...o)); },
  v_s01b_04: R => { const r = R.int(2, 5), n = R.int(r + 2, 10);
    return blank(`서로 다른 ${n}개에서 ${r}개를 순서를 고려해 선택하는 경우의 수는 ${m(`${op(n, 'P', r)}=${op(n, 'C', r)}\\times${MGAP}`)}이다.`, `${fact(r)},${r}!`); },
  v_s01b_06: R => { const k = R.int(3, 4), n = R.int(k + 2, 8);
    return mc(R, `학생 ${n}명을 일렬로 세울 때, 특정한 ${k}명이 이웃하는 경우의 수는 ${m(`${n - k + 1}!\\times${MGAP}`)}이다.`, [[`${k}!`, fact(k)], [`${k}`, k], [`${k - 1}!`, fact(k - 1)], ['1', 1], [`${k}^{2}`, k * k]]); },
  v_s01b_07: R => { const n = R.int(5, 9);
    return mc(R, `학생 ${n}명을 일렬로 세울 때, 특정한 2명이 이웃하지 않는 경우의 수는 ${m(`${n}!-${MGAP}`)}이다.`, [[`${n - 1}!\\times 2!`, fact(n - 1) * 2], [`${n - 1}!`, fact(n - 1)], [`${n - 2}!\\times 2!`, fact(n - 2) * 2], [`${n - 2}!`, fact(n - 2)], [`${n - 1}!\\times 3!`, fact(n - 1) * 6]]); },
  v_s01b_08: R => { const k = R.int(3, 4), a = R.int(k + 1, 7);
    return mc(R, `남학생 ${a}명과 여학생 ${k}명을 일렬로 세울 때, 여학생끼리는 서로 이웃하지 않는 경우의 수는 ${GAP}이다.`, [[`${a}!\\times ${op(a + 1, 'P', k)}`, fact(a) * P(a + 1, k)], [`${a}!\\times ${op(a + 1, 'C', k)}`, fact(a) * C(a + 1, k)], [`${a}!\\times ${op(a, 'P', k)}`, fact(a) * P(a, k)], [`${a}!\\times ${k}!`, fact(a) * fact(k)], [`${a + 1}!\\times ${k}!`, fact(a + 1) * fact(k)]]); },
  v_s01b_09r: R => { const a = R.int(3, 6), b = R.int(2, 5); if ((a === 5 && b === 3) || a === b || b ** a > 1100) return null;
    return blank(`편지 ${a}개를 우체통 ${b}개에 넣는 경우의 수는 ${GAP}이다.`, `${b ** a},${b}^${a}`); },
  v_s01b_10: R => { const k = R.int(2, 5), n = R.int(k + 2, 10);
    return blank(`서로 다른 ${n}개에서 순서를 생각하지 않고 ${k}개를 택하는 경우의 수는, 순서를 생각한 ${m(op(n, 'P', k))}를 ${GAP}로 나누어 구한다.`, `${fact(k)},${k}!`); },
  v_s01b_11r: R => { const s1 = R.int(3, 5), s2 = R.int(2, s1 - 1), g1 = R.int(2, 3), g2 = R.int(2, 3), n = s1 * g1 + s2 * g2;
    if (n > 16 || (s1 === 3 && s2 === 2 && g1 === 2 && g2 === 3)) return null;
    const sz = [...Array(g1).fill(s1), ...Array(g2).fill(s2)]; let left = n; const top = sz.map(s => { const t = op(left, 'C', s); left -= s; return t; }).join('\\times ');
    return blank(`사람 ${n}명을 ${sz.map(s => `${s}명`).join(', ')}으로 ${g1 + g2}개조로 나누는 경우의 수는 ${m(`\\dfrac{${top}}{\\text{(가)}\\times\\text{(나)}}`)}이다. ${s1}명씩 ${g1}개 그룹의 순서를 없애기 위해 ${m('\\times\\dfrac{1}{\\text{(가)}}')}, ${s2}명씩 ${g2}개 그룹의 순서를 없애기 위해 ${m('\\times\\dfrac{1}{\\text{(나)}}')}을 한다.`, `${g1}!,${fact(g1)}`, `${g2}!,${fact(g2)}`); },
  v_s01b_12: R => { if (R.int(0, 1)) { const n = R.int(5, 8);
      return mc(R, `서로 다른 공 ${n}개를 서로 다른 상자 2개에 빈 상자가 없도록 나누어 넣는 경우의 수는 ${GAP}이다.`, nums(2 ** n - 2, 2 ** n, 2 ** n - 1, n * n - 2, 2 ** (n - 1) - 1)); }
    const n = R.int(4, 6);
    return mc(R, `서로 다른 공 ${n}개를 서로 다른 상자 3개에 빈 상자가 없도록 나누어 넣는 경우의 수는 ${GAP}이다.`, nums(3 ** n - 3 * 2 ** n + 3, 3 ** n, 3 ** n - 3, 3 ** n - 3 * 2 ** n, 3 ** n - 2 ** n)); },
  v_s01b_13r: R => { const [n, k] = R.pick([[4, 2], [5, 2], [6, 4], [7, 5]]);
    const two = k === 2 ? [[n - 1, 1], [n - 2, 2]] : [[3, ...Array(k - 1).fill(1)], [2, 2, ...Array(k - 2).fill(1)]];
    const f = p => [p.join('/'), p.join(''), p.join('-'), [...p].reverse().join('/')].filter((x, i, a) => a.indexOf(x) === i).join(',');
    return blank(`서로 다른 ${n}개의 공을 서로 다른 ${k}개의 그릇에 빈 그릇이 없도록 나눠 담을 때, 빈 그릇이 없으므로 그룹화한다. ${n}개 공을 ${k}개의 그룹으로 그룹화하는 경우는 (가)와 (나)이다. (단, 각 그룹의 공의 개수를 큰 수부터 ${'abcde'.slice(0, k).split('').join('/')} 꼴로 쓰고, (가)의 첫 수가 (나)의 첫 수보다 크다.)`, f(two[0]), f(two[1])); },
  v_s01b_14: R => { const n = R.int(3, 7), r = R.int(3, 7);
    return mc(R, `서로 다른 ${n}개에서 중복을 허락해 ${r}개를 택하는 중복조합 ${m(op(n, 'H', r))}은 ${m(`${op(n, 'H', r)}=${op(MGAP, 'C', r)}`)}로 계산한다.`, nums(n + r - 1, n + r, n + r + 1, n + r - 2, n * r)); },
  v_s01b_18w: R => { const a = R.int(3, 4), b = R.int(a + 1, 8);
    return mc(R, `${m(`n(X)=${a},\\ n(Y)=${b}`)}, 함수 ${m('f:X\\to Y')}에 대해 ${m('x_{1}<x_{2}')}이면 ${m('f(x_{1})<f(x_{2})')}를 만족하는 함수 ${m('f')}의 개수는 ${GAP}이다. (단, ${m('X')}, ${m('Y')}의 원소는 실수이다.)`, [[op(b, 'C', a), C(b, a)], [op(b, 'P', a), P(b, a)], [op(b, 'H', a), H(b, a)], [`${b}^{${a}}`, b ** a], [`${a}^{${b}}`, a ** b]]); },
  v_s01b_19x: R => { const a = R.int(3, 5), b = R.int(3, 7); if (a >= b) return null;
    return mc(R, `${m(`n(X)=${a},\\ n(Y)=${b}`)}, 함수 ${m('f:X\\to Y')}에 대해 ${m('x_{1}<x_{2}')}이면 ${m('f(x_{1})\\le f(x_{2})')}를 만족시키는 함수 ${m('f')}의 개수는 ${GAP}이다. (단, ${m('X')}, ${m('Y')}의 원소는 실수이다.)`, [[op(b, 'H', a), H(b, a)], [op(b, 'C', a), C(b, a)], [op(b, 'P', a), P(b, a)], [`${b}^{${a}}`, b ** a], [op(a, 'H', b), H(a, b)]]); },
  /* ---- 확률 ---- */
  v_s02b_00: R => { const d = R.pick([10, 12, 15, 20]), a = R.int(4, d - 3), b = R.int(3, d - 3), c = R.int(1, Math.min(a, b) - 1); if (a + b - c > d) return null;
    return mc(R, `${m(`P(A)=${fr(a, d)}`)}, ${m(`P(B)=${fr(b, d)}`)}, ${m(`P(A\\cap B)=${fr(c, d)}`)}일 때, 사건 ${m('A')}가 일어났을 때의 사건 ${m('B')}의 조건부확률은 ${m(`P(B\\mid A)=${MGAP}`)}이다.`, fracs([c, a], [c, b], [c, d], [a * b, d * d], [a - c, a])); },
  v_s02b_05: R => { const A = R.mix([1, 2, 3, 4, 5, 6]), a = A.slice(0, 2), o = A.slice(2), set = x => `\\{${[...x].sort((p, q) => p - q).join(',\\,')}\\}`;
    const L = [[o[0], o[1]], [a[0], o[0]], [a[1], o[2]], [a[0], o[1], o[3]], [a[0], a[1], o[2]]];
    return mc(R, `한 개의 주사위를 한 번 던지는 시행에서 사건 ${m(`A=${set(a)}`)}와 서로 배반인 사건은 ${GAP}이다.`, L.map((x, i) => [set(x), i])); },
  v_s02b_08: R => { const d = R.int(5, 12), a = R.int(2, d - 1); if (gcd(a, d) > 1) return null;
    return blank(`여사건의 확률 : ${m(`P(A)=${fr(a, d)}`)}일 때, ${m(`P(A^{C})=${MGAP}`)}이다. (분수는 a/b 꼴로 쓴다.)`, `${d - a}/${d}`); },
  v_s02b_09: R => { const d = R.int(8, 15), c = R.int(2, d - 5), both = R.int(1, d - c - 2), u = d - both;
    return mc(R, `${m(`P(A^{C}\\cap B^{C})=${fr(c, d)}`)}, ${m(`P(A^{C}\\cup B^{C})=${fr(u, d)}`)}일 때, 여사건을 이용하면 ${m(`P(A\\cup B)=${MGAP}`)}이다.`, fracs([d - c, d], [both, d], [u - c, d], [c, d], [u, d])); },
  v_s02b_10: R => { const [a, b] = R.pick(PR), [c, d] = R.pick(PR);
    return mc(R, `두 사건 ${m('A')}, ${m('B')}가 독립이고 ${m(`P(A)=${fr(a, b)}`)}, ${m(`P(B)=${fr(c, d)}`)}일 때, ${m(`P(B\\mid A^{C})=${MGAP}`)}이다.`, fracs([c, d], [d - c, d], [a, b], [a * c, b * d], [(b - a) * c, b * d])); },
  v_s02b_11: R => { const [a, b] = R.pick(PR), [c, d] = R.pick(PR), s = a * d + b * c; if (s >= b * d) return null;
    return mc(R, `두 사건 ${m('A')}, ${m('B')}가 독립이고 ${m(`P(A)=${fr(a, b)}`)}, ${m(`P(B)=${fr(c, d)}`)}일 때, ${m(`P(A\\cap B)=${MGAP}`)}이다.`, fracs([a * c, b * d], [0, 1], [s, b * d], [s - a * c, b * d], [(b - a) * c, b * d])); },
  v_s02b_13: R => { const [a, b] = R.pick(PR), n = R.int(4, 7), r = R.int(2, n - 2); if (2 * r === n) return null;
    const p = a / b, q = 1 - p, pw = (x, k) => `\\left(${fr(x, b)}\\right)^{${k}}`, z = n - r;
    return mc(R, `매회의 시행에서 사건 ${m('A')}가 일어날 확률이 ${m(fr(a, b))}로 일정할 때, 이 시행을 ${n}회 반복하는 독립시행에서 사건 ${m('A')}가 ${r}회 일어날 확률은 ${GAP}이다.`, [
      [`${op(n, 'C', r)}\\times ${pw(a, r)}${pw(b - a, z)}`, C(n, r) * p ** r * q ** z], [`${pw(a, r)}${pw(b - a, z)}`, p ** r * q ** z], [`${op(n, 'P', r)}\\times ${pw(a, r)}${pw(b - a, z)}`, P(n, r) * p ** r * q ** z],
      [`${op(n, 'C', r)}\\times ${pw(a, z)}${pw(b - a, r)}`, C(n, r) * p ** z * q ** r], [`${op(n, 'C', r)}\\times ${pw(a, r)}`, C(n, r) * p ** r]]); },
  v_s02b_14: R => { const n = R.int(4, 12);
    return blank(`어떤 시행을 ${n}회 반복하는 독립시행에서 사건 ${m('A')}가 ${m('r')}회 일어날 확률을 구할 때, ${m('r')}이 될 수 있는 값은 ${m('r=')}(가)${m(',\\ 1,\\ 2,\\ \\cdots,\\ ')}(나)이다.`, '0,영', `${n},${n}회`); },
};
/* 서로소인 [분자, 분모] 확률. 1/2은 p와 1-p가 같아서 뺐어요. */
const PR = [[1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5]];

/* ---- 중급 1. 경우의 수 ---- */
const val = x => String(x);                    // 음수·일차식 표시용
const lin = (a, b) => `${a === 1 ? '' : a}n${b > 0 ? `+${b}` : b < 0 ? `${b}` : ''}`; // an+b
const same = (...a) => a.map((t, i) => [t, i]); // 값이 아니라 글로 된 보기(서로 다른지는 글자로 확인)
const mct = (R, stem, ...t) => new Set(t).size === t.length ? mc(R, stem, same(...t)) : null;
/* 보기가 수식이 아니라 한글이 섞인 글일 때 */
function mck(R, stem, ...t) { if (new Set(t).size !== t.length) return null; const x = R.mix(t), k = x.indexOf(t[0]);
  return { text: HEAD + stem + x.map((y, i) => `\n${'①②③④⑤'[i]} ${y}`).join(''), ans: [`${'①②③④⑤'[k]},${k + 1}`] }; }
/* 숫자 뒤의 조사를 읽는 소리에 맞춰요(5를, 6을 / 4로, 6으로) */
const JOSA = { 을: ['을', '를'], 를: ['을', '를'], 이: ['이', '가'], 가: ['이', '가'], 은: ['은', '는'], 는: ['은', '는'], 과: ['과', '와'], 와: ['과', '와'] };
const josa = t => t.replace(/(\d)(\\\))?(으로|로|[을를이가은는과와])(?=[ ,.])/g, (_, d, c = '', j) => d + c + (JOSA[j] ? JOSA[j]['013678'.includes(d) ? 0 : 1] : '036'.includes(d) ? '으로' : '로'));
const DIG = { 5: '다섯', 6: '여섯', 7: '일곱', 8: '여덟', 9: '아홉' };
const list = (...g) => g.flatMap(([x, n]) => Array(n).fill(x)).join(', '); // 1, 1, 2, 2, 3
const KIMBAP = (k, t) => `참치김밥, 야채김밥, 치즈김밥이 각각 ${k}줄씩 있다. 이 ${3 * k}줄의 김밥 중에서 ${t}줄의 김밥을 선택하는 경우의 수를 구할 때 (단, 같은 종류의 김밥은 구별하지 않는다), `;
const PICK4 = (lo, hi) => `${lo}부터 ${hi}까지 ${hi - lo + 1}개의 자연수에서 4개의 자연수를 선택하는 경우의 수를 두 수의 차를 정해서 구할 때, 선택한 4개의 수를 작은 순으로 ${m('a,\\ b,\\ c,\\ d')}라 하고, ${m('b-a=x,\\ c-b=y,\\ d-c=z')}라 하면 `;
const PICK4B = (lo, hi) => `${PICK4(lo, hi)}${m(`${lo}\\le a+x+y+z\\le ${hi}`)}이고, ${m(`${lo}\\le a,\\ x\\ge1,\\ y\\ge1,\\ z\\ge1`)}이 성립한다. 또, ${m(`a=a'+${lo},\\ x=x'+1,\\ y=y'+1,\\ z=z'+1`)}이라 하면 `;
const range4 = R => { const lo = R.int(2, 6), k = R.int(4, 9); return lo === 3 && k === 7 ? null : [lo, lo + 3 + k, k]; };
const PAR = hi => `${m(`1\\le a<b<c<d\\le ${hi}`)}을 만족하는 네 자연수 ${m('a,\\ b,\\ c,\\ d')}의 개수를 구할 때 (단, ${m('a,\\ c')}는 짝수이고, ${m('b,\\ d')}는 홀수), `;
const PARV = `${m('a=2a\'+2,\\ b-a=2x+1,\\ c-b=2y+1,\\ d-c=2z+1')}이라 하`;
const seqs = R => { const a = R.int(1, 6), d = R.int(2, 6); return a === d || (a === 1 && d === 3) ? null : [a, d]; };
const remq = (R, sign) => { const p = R.pick([5, 7, 8, 9, 11]), a = R.int(2, p - 1), b = R.int(2, p - 1); if (a === b || a + b <= p) return null;
  const ok = sign === '+' ? (a + b) % p : (a * b) % p, no = sign === '+' ? (a * b) % p : (a + b) % p; if (!ok) return null;
  return mc(R, `두 자연수 ${m('A')}, ${m('B')}를 ${p}로 나눈 나머지가 각각 ${a}, ${b}일 때, 수 ${m(sign === '+' ? 'A+B' : 'A\\times B')}를 ${p}로 나눈 나머지는 ${GAP}이다.`, nums(ok, sign === '+' ? a + b : a * b, no, Math.abs(a - b), p - ok)); };

Object.assign(GEN, {
  v_s04b_01: R => GEN.v_s01b_08(R),
  v_s04b_02: R => { const a = R.int(3, 8); return blank(`남학생 ${a}명을 먼저 일렬로 나열하고 서로 이웃하면 안 되는 여학생들을 그 사이사이에 배열할 때, 여학생이 들어갈 수 있는 자리는 양 끝을 포함하여 ${GAP}곳이다.`, `${a + 1},${a + 1}곳`); },
  v_s04b_03: R => { const a = R.int(12, 25), d = R.int(3, a - 4), e = R.int(2, 9);
    return mc(R, `두 사건 ${m('A')}, ${m('B')}에 대하여 ${m(`n(A)=${a}`)}, ${m(`n(A-B)=${d}`)}, ${m(`n(B-A)=${e}`)}일 때, ${m(`n(A\\cap B)=${MGAP}`)}이다.`, nums(a - d, a - e, a + e, d + e, a + e - d)); },
  v_s04b_04: R => GEN.v_s01b_01(R),
  v_s04b_05: R => { const k = R.int(3, 4), n = R.int(k + 1, 8);
    return mc(R, `서로 구분되지 않는 공 ${n}개를 서로 다른 상자 ${k}개에 나누어 넣는 경우의 수는 ${GAP}이다. (단, 빈 상자가 있을 수 있다.)`, [[op(k, 'H', n), H(k, n)], [op(n, 'H', k), H(n, k)], [op(n, 'C', k), C(n, k)], [`${k}^{${n}}`, k ** n], [`${n}^{${k}}`, n ** k]]); },
  v_s04b_06: R => GEN.v_s01b_19x(R),
  v_s04b_07: R => { const a = R.int(3, 6), b = R.int(2, 4); if (b > a) return null;
    return mc(R, `흰 공 ${a}개와 검은 공 ${b}개를 일렬로 나열하는 경우의 수를 구할 때 (단, 같은 색의 공은 구분하지 않는다), 흰 공을 먼저 나열하고 양 끝을 포함한 사이사이에 검은 공을 끼워 넣으면 ${GAP}이다.`, [[op(a + 1, 'H', b), H(a + 1, b)], [op(a, 'H', b), H(a, b)], [op(a + 1, 'C', b), C(a + 1, b)], [op(a + 1, 'P', b), P(a + 1, b)], [`${a + 1}^{${b}}`, (a + 1) ** b]]); },
  v_s04b_08: R => { const n = R.int(5, 10), k = R.int(3, 4), L = 'abcd'.slice(0, k).split('');
    return mc(R, `방정식 ${m(`${L.join('+')}=${n}`)}을 만족시키는 음이 아닌 정수 ${m(L.join(',\\ '))}의 순서쌍 ${m(`(${L.join(',')})`)}의 개수는 ${GAP}이다.`, [[op(k, 'H', n), H(k, n)], [op(n, 'H', k), H(n, k)], [op(k, 'H', n - k), H(k, n - k)], [op(n, 'C', k), C(n, k)], [`${k}^{${n}}`, k ** n]]); },
  v_s04b_09: R => { const s = R.int(4, 9); if (s === 7) return null; const t = s - 1, a = R.int(0, t), b = R.int(0, t - a), c = R.int(0, t - a - b), d = t - a - b - c;
    return blank(`네 자리의 자연수 중 각 자리의 수의 합이 ${s}인 모든 자연수의 개수를 구할 때, 천의 자리 수를 ${m('a')}, 백의 자리 수를 ${m('b')}, 십의 자리 수를 ${m('c')}, 일의 자리 수를 ${m('d')}라 하면 ${m(`a+b+c+d=${s}`)}이고, ${m('a')}는 0이 아니므로 ${m(`a'+b+c+d=${t}`)}이 성립한다. 이를 만족시키는 경우의 수는 (가)이고, 이 중 ${m(`a'=${a},\\ b=${b},\\ c=${c},\\ d=${d}`)}인 경우는 네 자리 자연수 (나)를 의미한다.`, `4H${t},${H(4, t)}`, `${a + 1}${b}${c}${d}`); },
  v_s04b_12: R => { const k = R.int(5, 15);
    return mct(R, `부등식 ${m(`a+b+c+d\\le ${k}`)} (단, ${m('a,\\ b,\\ c,\\ d')}는 음이 아닌 정수)를 만족시키는 순서쌍 ${m('(a,b,c,d)')}의 개수는 등식 ${GAP} (단, ${m('a,\\ b,\\ c,\\ d,\\ \\alpha')}는 음이 아닌 정수)를 만족시키는 순서쌍 ${m('(a,b,c,d,\\alpha)')}의 개수와 같다.`, `a+b+c+d+\\alpha=${k}`, `a+b+c+d=${k}`, `a+b+c+d+\\alpha=${k + 1}`, `a+b+c+d-\\alpha=${k}`, `a+b+c+d+\\alpha=${k - 1}`); },
  v_s04b_13: R => { const k = R.int(3, 5), n = R.int(5, 12), L = 'abcde'.slice(0, k).split(''), S = L.join('+'), t = n - 1;
    return blank(`음이 아닌 정수 ${m(L.join(',\\ '))}에 대하여 부등식 ${m(`${S}<${n}`)}을 만족시키는 순서쌍 ${m(`(${L.join(',')})`)}의 개수: ${m(`${S}<${n}\\to ${S}\\le ${t}\\to ${S}+\\alpha=${t}\\to${MGAP}`)}`, `${k + 1}H${t},${H(k + 1, t)}`); },
  v_s04b_15: R => { const p = R.int(2, 5), q = R.int(2, 4), n = p + q + 1; if (n > 9 || (p === 4 && q === 3)) return null;
    return blank(`${list([1, p], [2, q], [3, 1])}을 모두 사용하여 만든 ${DIG[n]} 자리 자연수의 개수를 구할 때, 1끼리, 2끼리는 구별되지 않으므로 ${m(`\\dfrac{${n}!}{${p}!\\times${q}!}=${MGAP}`)}가지이다.`, `${fact(n) / fact(p) / fact(q)}`); },
  v_s04b_16: R => { const p = R.int(2, 5), q = R.int(2, 4), n = p + q + 1; if (n > 9 || (p === 4 && q === 3)) return null; const L = 'abcdefg'.slice(0, p + 2).split(''), e = L[p], o = L.filter(x => x !== e);
    return mck(R, `${list([1, p], [2, q], [3, 1])}을 사용하여 만든 ${DIG[n]} 자리 자연수 중에서 1과 3이 서로 이웃하지 않는 것의 개수를 구할 때, ${list([1, p], [3, 1])}만 나열한 결과 중 ${list([1, p], [3, 1])}의 경우, ${p + 1}개의 수의 양 끝과 사이사이에 들어가는 2의 개수를 순서대로 ${m(L.join(',\\ '))}라 하면 ${m(`${L.join('+')}=${q}`)}이고, ${m(o.join(',\\ '))}는 (가)이고, ${m(e)} (나) 1이다. (가), (나)에 알맞은 것은?`, ...[['음이 아닌 정수', '\\ge'], ['자연수', '\\ge'], ['음이 아닌 정수', '\\le'], ['자연수', '='], ['음이 아닌 정수', '=']].map(([x, y]) => `(가) ${x} (나) ${m(y)}`)); },
  v_s04b_17: R => { const p = R.int(3, 5), q = R.int(3, 4), n = p + q + 1; if (n > 9 || (p === 4 && q === 3)) return null; const O = '①②③④⑤⑥', all = Array.from({ length: p + 1 }, (_, i) => `${O[i]} ${list([1, p - i], [3, 1], [1, i])}`).join(' '), mid = O.slice(2, p).split('').join(', ');
    return mck(R, `${list([1, p], [2, q], [3, 1])}을 사용하여 만든 ${DIG[n]} 자리 자연수 중에서 1과 3이 서로 이웃하지 않는 것의 개수를 구할 때, ${list([1, p], [3, 1])}만 나열한 결과를 ${all}이라 하자. ①은 ${m(`${op(p + 2, 'H', q - 1)}=${H(p + 2, q - 1)}`)}이고 ${O[p]}의 경우도 같으므로 (가), ②는 ${m(`${op(p + 2, 'H', q - 2)}=${H(p + 2, q - 2)}`)}이고 ${mid}의 경우도 같으므로 (나)이다. (가), (나)에 알맞은 것은?`, ...[[2, p - 1], [p + 1, p - 1], [2, p], [1, p - 1], [2, 1]].map(([x, y]) => `(가) ×${x} (나) ×${y}`)); },
  v_s04b_19: R => { const s = seqs(R); if (!s) return null; const [a, d] = s;
    return mct(R, `등차수열 ${m('\\{a_{n}\\}')}에 대해 ${m(`a_{1}=${a},\\ a_{2}=${a + d},\\ \\cdots`)}라 하자. 일반항으로 수열 ${m('\\{a_{n}\\}')}을 정의하면 ${m(`a_{n}=${MGAP}`)}이다.`, lin(d, a - d), lin(d, a), lin(1, d), lin(d, a - d + 1), lin(a + d, -d)); },
  v_s04b_20: R => { const s = seqs(R); if (!s) return null; const [a, d] = s;
    return mct(R, `등차수열 ${m('\\{a_{n}\\}')}에 대해 ${m(`a_{1}=${a},\\ a_{2}=${a + d},\\ \\cdots`)}라 하자. 수열의 귀납적 정의로 수열을 정의하면, 모든 자연수 ${m('n')}에 대하여 ${GAP}이 성립하고, ${m(`a_{1}=${a}`)}이다.`, `a_{n+1}-a_{n}=${d}`, `a_{n+1}=${d}a_{n}`, `a_{n+1}+a_{n}=${d}`, `a_{n+1}-a_{n}=${a + d}`, `a_{n+1}=a_{n}+${a}`); },
  v_s04b_21: R => { const s = seqs(R); if (!s) return null; const [a, d] = s;
    return blank(`일반항이 ${m(`a_{n}=${lin(d, a - d)}`)}인 등차수열 ${m('\\{a_{n}\\}')}을 수열의 귀납적 정의로 나타내면, 모든 자연수 ${m('n')}에 대하여 ${m(`a_{n+1}-a_{n}=${d}`)}이 성립하고, ${m(`a_{1}=${MGAP}`)}이다.`, val(a)); },
  v_s04b_22: R => { const r = range4(R); if (!r) return null; const [lo, hi] = r, g = x => `${m(`x\\ge${x}`)}, ${m(`y\\ge${x}`)}, ${m(`z\\ge${x}`)}`, S = 'a+x+y+z';
    return mck(R, `${PICK4(lo, hi)}${GAP}이 성립한다.`, `${m(`${lo}\\le ${S}\\le ${hi}`)}, ${m(`${lo}\\le a`)}, ${g(1)}`, `${m(`${lo}\\le ${S}\\le ${hi}`)}, ${m(`${lo}\\le a`)}, ${g(0)}`, `${m(`${lo}\\le ${S}\\le ${hi - lo + 1}`)}, ${m(`${lo}\\le a`)}, ${g(1)}`, `${m(`${lo}\\le x+y+z\\le ${hi}`)}, ${m('1\\le a')}, ${g(1)}`, `${m(`${S}=${hi}`)}, ${m(`${lo}\\le a`)}, ${g(1)}`); },
  v_s04b_23: R => { const r = range4(R); if (!r) return null; const [lo, hi, k] = r;
    return blank(`${PICK4B(lo, hi)}${m(`a'+x'+y'+z'\\le${MGAP}`)}, ${m("a'\\ge0,\\ x'\\ge0,\\ y'\\ge0,\\ z'\\ge0")}이다.`, val(k)); },
  v_s04b_24: R => { const r = range4(R); if (!r) return null; const [lo, hi, k] = r, S = "a'+x'+y'+z'";
    return mct(R, `${PICK4B(lo, hi)}${m(`${S}\\le ${k}`)}이고, 이 부등식을 등식 ${GAP}로 바꾸어 중복조합으로 센다. (단, 모든 문자는 음이 아닌 정수)`, `${S}+\\alpha=${k}`, `${S}=${k}`, `${S}+\\alpha=${k + 1}`, `${S}-\\alpha=${k}`, `${S}+\\alpha=${k - 1}`); },
  v_s04b_25: R => { const r = range4(R); if (!r) return null; const [lo, hi, k] = r;
    return blank(`${lo}부터 ${hi}까지 ${hi - lo + 1}개의 자연수에서 4개의 자연수를 선택하는 경우의 수를 두 수의 차를 정해서 구하면 ${m(`a'+x'+y'+z'+\\alpha=${k}\\to${MGAP}`)}이다. (단, 모든 문자는 음이 아닌 정수)`, `5H${k},${H(5, k)}`); },
  v_s04b_27: R => { const hi = R.int(9, 18) * 2 + (R.int(0, 1) ? 1 : 0), odd = R.int(0, 1); if ((hi === 21 && !odd) || hi % 2 !== (odd ? 0 : 1)) return null; const c = odd ? 1 : 2, w = odd ? 2 : 1, [p, q] = odd ? ['홀수', '짝수'] : ['짝수', '홀수'], o = (x, y) => `${m(x)}, ${m(y)}`;
    return mck(R, `${m(`1\\le a<b<c<d\\le ${hi}`)}을 만족하는 네 자연수 ${m('a,\\ b,\\ c,\\ d')}의 개수를 구할 때 (단, ${m('a,\\ c')}는 ${p}이고, ${m('b,\\ d')}는 ${q}), ${GAP}, ${m('c-b=2y+1,\\ d-c=2z+1')}이라 하면 ${m(`2a'+${c}+2x+1+2y+1+2z+1\\le ${hi}`)}이고, ${m("0\\le a',\\ x\\ge0,\\ y\\ge0,\\ z\\ge0")}이 성립한다.`, o(`a=2a'+${c}`, 'b-a=2x+1'), o(`a=2a'+${w}`, 'b-a=2x+1'), o(`a=2a'+${c}`, 'b-a=2x'), o(`a=2a'+${w}`, 'b-a=2x'), o(`a=a'+${c}`, 'b-a=2x+1')); },
  v_s04b_29: R => { const k = R.int(4, 11), hi = 2 * k + 5; if (k === 8) return null;
    return mc(R, `${PAR(hi)}${PARV}면 ${m(`a'+x+y+z\\le ${k}\\to a'+x+y+z+\\alpha=${k}\\to${op(5, 'H', k)}=${MGAP}`)}이다.`, [[k + 4, 4], [k + 4, 5], [k + 5, 4], [k + 3, 4], [k + 4, 3]].map(([n, r]) => [op(n, 'C', r), C(n, r)])); },
  v_s04b_30: R => { const k = R.int(5, 11), a = R.int(0, 3), x = R.int(0, 3), y = R.int(0, 3), z = R.int(0, 3), al = k - a - x - y - z; if (k === 8 || al < 0) return null; const A = 2 * a + 2, B = A + 2 * x + 1, D = B + 2 * y + 1;
    return blank(`${PAR(2 * k + 5)}${PARV}자. ${m(op(k + 4, 'C', 4))}가지의 경우의 수에서 ${m(`a'=${a},\\ x=${x},\\ y=${y},\\ z=${z},\\ \\alpha=${al}`)}인 경우는 ${m('a=')}(가), ${m('b=')}(나), ${m('c=')}(다), ${m('d=')}(라)인 경우를 나타낸다.`, val(A), val(B), val(D), val(D + 2 * z + 1)); },
  v_s04b_31: R => { const n = R.int(6, 15), k = R.int(2, n - 2); return 2 * k === n ? null : blank(`둘 중 하나를 고르는 선택을 ${n}번 할 때, 하나를 ${k}번 선택하는 것은 다른 하나를 ${GAP}번 선택하는 것과 같다.`, val(n - k)); },
  v_s04b_32: R => { const n = R.int(5, 12), k = R.int(2, n - 2); return 2 * k === n ? null : blank(`${m(`(a+b)^{${n}}`)}을 전개할 때, ${n}개의 ${m('(a+b)')}에서 ${m('a')}를 ${k}번 선택한 항은 ${n}개의 ${m('(a+b)')}에서 ${m('b')}를 ${GAP}번 선택한 항과 같다.`, val(n - k)); },
  v_s04b_33: R => { const n = R.int(5, 15), k = R.int(2, n - 2); return 2 * k === n ? null : blank(`한 번의 시행에서 사건 ${m('A')}가 발생할 확률이 ${m('p')}일 때, ${n}번의 시행에서 사건 ${m('A')}가 ${k}번 발생할 확률은 ${n}번의 시행에서 사건 ${m('A')}가 ${GAP}번 발생하지 않을 확률과 같다.`, val(n - k)); },
  v_s04b_34: R => { const k = R.int(6, 15), t = R.int(k + 1, 3 * k - 2); return k === 10 ? null : blank(`${KIMBAP(k, t)}선택한 참치김밥의 개수를 ${m('a')}라 하고 참치김밥 ${k}개 중 선택하지 않을 개수를 ${m("a'")}이라 하면 ${m(`a'=${MGAP}`)}이다.`, `${k}-a,${k}−a`); },
  v_s04b_35: R => { const k = R.int(6, 12), D = R.int(k + 1, k + 4), t = 3 * k - D; if (k === 10 || t === D) return null; const q = "a',\\ b',\\ c'", S = "a'+b'+c'", o = (x, y) => `${m(x)}, ${m(y)}`;
    return mck(R, `${KIMBAP(k, t)}참치, 야채, 치즈김밥 ${k}개 중 선택하지 않을 개수를 각각 ${m(q)}이라 하면 ${GAP}이다.`, o(`${S}=${D}`, `0\\le ${q}\\le ${k}`), o(`a+b+c=${D}`, `0\\le a,\\ b,\\ c\\le ${k}`), o(`${S}=${t}`, `0\\le ${q}\\le ${k}`), o(`${S}=${D}`, `1\\le ${q}\\le ${k}`), o(`${S}=${D}`, `0\\le ${q}\\le ${D}`)); },
  v_s04b_36: R => { const k = R.int(5, 12), D = k + 2; if (k === 10) return null;
    return blank(`${KIMBAP(k, 3 * k - D)}선택하지 않을 개수를 각각 ${m("a',\\ b',\\ c'")}이라 하자. ${m(op(3, 'H', D))}에서 ${m("a',\\ b',\\ c'")} 중 하나가 ${k + 1}인 경우의 수는 ${m(`${op(2, 'H', 1)}\\times3`)}, 하나가 ${k + 2}인 경우의 수는 3이므로 구하는 경우의 수는 ${m(`${op(3, 'H', D)}-3(${op(2, 'H', 1)}+1)=${MGAP}`)}이다.`, val(H(3, D) - 9)); },
  v_s04b_37: R => { const k = R.int(3, 5), n = R.int(k + 2, 10);
    return mc(R, `서로 구별되지 않는 공 ${n}개를 서로 다른 상자 ${k}개에 빈 상자가 없도록 나누어 넣는 경우의 수는 ${GAP}이다.`, [[op(k, 'H', n - k), H(k, n - k)], [op(k, 'H', n), H(k, n)], [op(n - k, 'H', k), H(n - k, k)], [op(n, 'C', k), C(n, k)], [`${k}^{${n}}`, k ** n]]); },
  v_s04b_38: R => GEN.v_s01b_12(R),
  v_s04b_40: R => { const d = R.int(3, 4), n = R.int(3, 4), s = R.int(n + 2, d * n - 2); let all = 0; const kinds = new Set(), go = p => { if (p.length === n) { if (p.reduce((x, y) => x + y, 0) === s) { all++; kinds.add([...p].sort().join('')); } return; } for (let i = 1; i <= d; i++) go([...p, i]); }; go([]);
    return mc(R, `숫자 ${list(...Array.from({ length: d }, (_, i) => [i + 1, 1]))} 중에서 중복을 허락하여 ${n}개를 택해 일렬로 나열하여 만든 ${n === 3 ? '세' : '네'} 자리 자연수 중에서 각 자리의 수의 합이 ${s}인 것의 개수는 ${GAP}이다.`, nums(all, kinds.size, kinds.size * fact(n), d ** n, all + n)); },
  v_s04b_41: R => { const n = R.int(5, 12);
    return blank(`1부터 ${n}까지의 자연수가 하나씩 적힌 ${n}장의 카드에서 한 장을 뽑아 수를 확인하고 다시 넣는 시행을 두 번 할 때, 첫 번째 수가 두 번째 수보다 큰 경우의 수를 동등성을 이용하여 구하자. 모든 경우의 수는 (가)이고, 두 수가 같은 경우의 수는 (나)이므로, 구하는 경우의 수는 {(가)−(나)}÷2=(다)이다.`, `${n * n},${n}^2`, val(n), val((n * n - n) / 2)); },
  v_s04b_42: R => remq(R, '+'),
  v_s04b_43: R => { const p = R.pick([3, 4, 5, 7, 9]), c = R.int(1, p - 1); if (p === 3 && c === 2) return null;
    return blank(`${m(`A+${c}`)}가 ${p}의 배수이려면 (단, ${m('A')}는 자연수이다.) ${m('A')}는 ${p}로 나눈 나머지가 ${GAP}인 자연수이다.`, val(p - c)); },
  v_s04b_44: R => remq(R, '×'),
});

/* 숫자를 바꿀 수 없는 교재 문제와 이유. 새 문제를 넣을 때 GEN에도 여기에도 없으면 tools/check-variants.mjs가 알려 줘요. */
const WORD = '용어·문장을 묻는 문제';
export const NO_VARIANT = Object.fromEntries(['v_s01b_05', 'v_s01b_15', 'v_s01b_16', 'v_s01b_17', 'v_s01b_20w', 'v_s02b_01', 'v_s02b_02', 'v_s02b_03', 'v_s02b_04', 'v_s02b_06', 'v_s02b_07', 'v_s02b_12', 'v_s02b_15',
  'v_s04b_10', 'v_s04b_11', 'v_s04b_14m', 'v_s04b_18', 'v_s04b_26', 'v_s04b_28', 'v_s04b_39'].map(id => [id, WORD]));

/* ---- 선생님이 앱에서 직접 넣은 문제: 계산식을 읽어 자동으로 바꾸기 ----
   정답(객관식은 정답 보기)이 5C2, 3^5 같은 계산식이고, 문제 글의 숫자와 식의 숫자가 하나씩 짝이 맞을 때만 바꿔요.
   조금이라도 뜻이 애매하면 null을 돌려주고 원래 문제를 그대로 내요. calc는 app.js의 채점용 계산기예요. */
const OPT = /^(\s*[①②③④⑤]\s*)(.*)$/;
const plain = t => { let s = t.replace(/\\[()]/g, '').replace(/\\left|\\right|\\,|\\ |\s+/g, '').replace(/\{\}(?=_)/g, '').replace(/\\(?:mathrm|rm|text)\{([CPHΠ])\}/g, '$1').replace(/\\times|\\cdot/g, '×').replace(/\\Pi/g, 'Π').replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))');
  s = s.replace(/_\{(\d+)\}/g, '$1').replace(/_(\d)/g, '$1').replace(/\^\{([^{}]*)\}/g, '^($1)'); return /[\\{}_]/.test(s) ? null : s; };
const digits = t => (String(t).match(/\d+(?:\.\d+)?/g) || []);
const SUBS = '₀₁₂₃₄₅₆₇₈₉', SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const ascii = t => String(t).replace(/[₀-₉]/g, c => SUBS.indexOf(c)).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, x => '^' + [...x].map(c => SUPS.indexOf(c)).join('')).replace(/_/g, '');
const isExpr = (e, calc) => /[!^CPHΠ×*+/-]/i.test(e) && digits(e).length > 0 && calc(e) !== null;
function autoPlan(q, key, calc) {
  const text = String(q.text || ''); if (!text || q.hasImg || !Array.isArray(key) || !key.length || /^\s*\[참·거짓\]/.test(text)) return null;
  const lines = text.split('\n'), isMC = lines.filter(l => OPT.test(l)).length >= 2, stem = lines.filter(l => !isMC || !OPT.test(l)).join('\n');
  if (!isMC && /[①②③④⑤]/.test(stem)) return null;
  const S = stem.replace(/1부터/g, '부터');
  const T = digits(S); // 문제 글의 숫자: 서로 다르고, 2 이상 30 이하인 자연수
  if (!T.length || T.length > 4 || new Set(T).size !== T.length || T.some(x => !/^\d+$/.test(x) || +x < 2 || +x > 30)) return null;
  if (/\d\s*(?:\\\))?\s*(?:[명개장권송이줄번회]+\s*)?씩/.test(S)) return null;              // '3명씩'은 나누어떨어져야 해서 애매해요
  if (/\d\s*(?:\\\))?(?:[은는를을과와로]|가(?!지)|으로|이(?![고다며라면므]))/.test(S)) return null; // 숫자 바로 뒤의 조사는 숫자가 바뀌면 어색해져요
  if (/\d\s*(?:자리|의 배수|이상|이하|미만|초과|보다|월|학년|교시|번째)|[<>≤≥]|\\[lg]eq?(?![a-z])/.test(S)) return null; // 조건이 되는 숫자
  if (/회장|반장|총무|서기/.test(S) || /(?:^|[^때면고서며여데\s])\s*[,·]\s*(?:\\\()?[가-힣A-Za-z]/.test(S)) return null; // '회장, 부회장, 총무 3명'처럼 하나씩 적은 것은 수와 이어져 있어요
  const N = T.map(Number); // 5 = 3+2, 6 = 3×2처럼 서로 이어진 숫자는 따로 바꾸면 안 돼요
  for (const a of N) for (const b of N) for (const c of N) if (a !== b && a !== c && b !== c && (a + b === c || a * b === c)) return null;
  let exprs, opts = null, right = -1;
  if (isMC) {
    if (key.length !== 1) return null; const ol = lines.filter(l => OPT.test(l)), mark = String(key[0]).split(',')[0].trim();
    right = ol.findIndex(l => l.trim().startsWith(mark)); if (right < 0) return null;
    opts = ol.map(l => l.match(OPT)[2]); const e = opts.map(plain); if (e.some(x => x === null || calc(x) === null) || !isExpr(e[right], calc)) return null;
    exprs = [e[right]];
  } else {
    exprs = key.map(k => String(k).split(',').map(x => ascii(x.trim())).find(x => isExpr(x, calc))); if (exprs.some(x => !x)) return null;
  }
  const used = exprs.map(digits); if (used.some(u => new Set(u).size !== u.length || u.some(x => !T.includes(x))) || T.some(x => !used.flat().includes(x))) return null;
  return { lines, isMC, T: N, exprs, opts, right };
}
export const canAuto = (q, key, calc) => !!autoVariant(q, key, 1, calc);
export function autoVariant(q, key, v, calc) {
  const p = autoPlan(q, key, calc); if (!p) return null;
  const R = rng(v), asc = [...p.T].sort((a, b) => a - b), base = p.exprs.map(calc);
  const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  for (let i = 0; i < 300; i++) {
    const x = asc.map(a => R.int(Math.max(2, a - 2), a + 3)); if (x.some((a, j) => j && a <= x[j - 1]) || x.every((a, j) => a === asc[j])) continue; // 크기 차례는 그대로
    const map = new Map(asc.map((a, j) => [String(a), String(x[j])])), sub = t => t.replace(/\d+(?:\.\d+)?/g, d => map.get(d) ?? d), stem = t => t.split('1부터').map(sub).join('1부터');
    const ex = p.exprs.map(sub), val = ex.map(calc);
    if (val.some((a, j) => a === null || a <= 0 || a > Math.max(10000, base[j] * 20) || Number.isInteger(base[j]) !== Number.isInteger(a))) continue;
    if (!p.isMC) return { text: p.lines.map(stem).join('\n'), ans: ex.map((e, j) => Number.isInteger(val[j]) ? `${val[j]},${e}` : e) };
    const o = p.opts.map(sub), w = o.map(t => calc(plain(t))); if (w.some((a, j) => a === null || w.some((b, k) => k < j && near(a, b)))) continue;
    const idx = R.mix(o.map((_, j) => j)); let n = 0;
    const text = p.lines.map(l => OPT.test(l) ? `${'①②③④⑤'[n]} ${o[idx[n++]]}` : stem(l)).join('\n'), k = idx.indexOf(p.right);
    return { text, ans: [`${'①②③④⑤'[k]},${k + 1}`] };
  }
  return null;
}

export const VARIANT_IDS = Object.keys(GEN);
export const hasVariant = id => Object.prototype.hasOwnProperty.call(GEN, id);
/* { text, ans } 또는 null */
export function variantOf(id, v) {
  if (!hasVariant(id) || !Number.isInteger(v) || v < 1) return null;
  const R = rng(v);
  for (let i = 0; i < 500; i++) { const x = GEN[id](R); if (x) return /^v_s0[12]b/.test(id) ? x : { ...x, text: josa(x.text) }; }
  return null;
}
/* 글자에서 1 이상의 정수를 만들어요(학생·문제·묶음마다 다른 번호). */
export function seedOf(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return ((h ^ (h >>> 13)) >>> 0) % 2000000000 + 1; }
