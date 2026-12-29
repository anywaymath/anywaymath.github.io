// 숫자 바꿔 내기 — 교재 빈칸 문제를 맞힌 학생에게, 같은 개념을 다른 숫자로 물어보는 문제를 만들어요.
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

export const VARIANT_IDS = Object.keys(GEN);
export const hasVariant = id => Object.prototype.hasOwnProperty.call(GEN, id);
/* { text, ans } 또는 null */
export function variantOf(id, v) {
  if (!hasVariant(id) || !Number.isInteger(v) || v < 1) return null;
  const R = rng(v);
  for (let i = 0; i < 500; i++) { const x = GEN[id](R); if (x) return x; }
  return null;
}
/* 글자에서 1 이상의 정수를 만들어요(학생·문제·묶음마다 다른 번호). */
export function seedOf(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return ((h ^ (h >>> 13)) >>> 0) % 2000000000 + 1; }
