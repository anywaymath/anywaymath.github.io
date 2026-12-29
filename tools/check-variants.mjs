// 문제은행 검사: node tools/check-variants.mjs
// 교재 문제(bank-data.json)마다 숫자 변형(variants.js의 GEN)이 있거나, 바꿀 수 없는 이유(NO_VARIANT)가 적혀 있는지 봐요.
// 변형이 있으면 여러 번 뽑아서 보기·정답의 모양도 검사해요. 정답이 수학적으로 맞는지는 따로 계산해서 확인해야 해요.
import fs from 'node:fs';
import { hasVariant, variantOf, NO_VARIANT, VARIANT_IDS } from '../variants.js';
const { questions } = JSON.parse(fs.readFileSync(new URL('../bank-data.json', import.meta.url)));
const bad = [], ids = new Set(questions.map(q => q.id));
for (const id of [...VARIANT_IDS, ...Object.keys(NO_VARIANT)]) if (!ids.has(id)) bad.push(`${id}: 문제은행에 없는 id예요`);
for (const q of questions) {
  if (/^\s*\[참·거짓\]/.test(q.text)) continue;
  if (!hasVariant(q.id)) { if (!NO_VARIANT[q.id]) bad.push(`${q.id}: 숫자 변형도, 바꿀 수 없는 이유도 없어요`); continue; }
  for (let v = 1; v <= 400; v++) {
    const x = variantOf(q.id, v), say = t => bad.push(`${q.id} (번호 ${v}): ${t}`);
    if (!x) { say('문제를 만들지 못했어요'); break; }
    const opts = x.text.split('\n').filter(l => /^[①②③④⑤] /.test(l)).map(l => l.slice(2));
    if (/undefined|NaN|null/.test(x.text + x.ans)) { say('이상한 글자가 있어요'); break; }
    if (x.ans.length !== q.labels.length) { say('빈칸 수와 정답 수가 달라요'); break; }
    if (x.text.split('\n')[0] === q.text.split('\n')[0]) { say('원래 문제와 숫자가 같아요'); break; }
    if (/^[①②③④⑤]/.test(x.ans[0]) && (opts.length !== 5 || new Set(opts).size !== 5)) { say('보기가 5개가 아니거나 겹쳐요'); break; }
  }
}
console.log(bad.length ? bad.join('\n') : `문제 ${questions.length}개 이상 없음 (숫자 변형 ${VARIANT_IDS.length}개)`);
process.exit(bad.length ? 1 : 0);
