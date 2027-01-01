// 生成 修订候选-v33/任务范围.json：遗留疑问卡（含牵出的派生卡）+ pending62 C 桶复合卡/0276
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ISO = path.resolve(HERE, '..');
const lo = JSON.parse(fs.readFileSync(path.join(ISO, '回写-v32/抽检-遗留疑问-16.json'), 'utf8'));
const p62 = JSON.parse(fs.readFileSync(path.join(ISO, '回写-v32/pending62-转单.json'), 'utf8'));
const ledger = JSON.parse(fs.readFileSync(path.join(ISO, '审定-v1/审定台账.json'), 'utf8'));
const rowOf = new Map(ledger.rows.map((r) => [r.cardId, r]));

const OWNER = {
  'P206-EXAM-0181': '数学真题审定', 'P206-EXAM-0276': '数学真题审定',
  'P206-EXAM-0415': '物理全层审定', 'P206-EXAM-0465': '物理全层审定', 'P206-EXAM-0346': '物理全层审定', 'P206-EXAM-0584': '物理全层审定', 'P206-EXAM-0344': '物理全层审定',
  'P206-EXAM-0015': '化学全层审定', 'MD-HX-06': '化学全层审定', 'P206-EXAM-0001': '化学全层审定', 'P206-EXAM-0403': '化学全层审定',
  'P206-EXAM-0771': '化学全层审定', 'P206-EXAM-0825': '化学全层审定', 'P206-EXAM-0610': '化学全层审定', 'P206-EXAM-0007': '化学全层审定',
  'GK2026-YW-10': '语文全层审定', 'MD-YW-10': '语文全层审定', 'P206-EXAM-0701': '语文全层审定', 'P206-EXAM-0678': '语文全层审定',
};
const DERIVED = {
  'MD-YW-10': { fromNo: 'D41', note: '同一改文亦在模型卡 seq840（MD-YW-10 pitfalls[1]），需一并' },
  'P206-EXAM-0678': { fromNo: 'D43', note: '同叠句见于 P206-EXAM-0678 的 exclude/sentence' },
};

const cards = new Map();
const add = (cardId, origin, extra) => {
  if (cards.has(cardId)) { Object.assign(cards.get(cardId), extra); return; }
  const r = rowOf.get(cardId);
  cards.set(cardId, {
    cardId, origin, owner: OWNER[cardId] || '语文全层审定',
    layer: r?.layer, layerName: r?.layerName, subject: r?.subject,
    ledgerReviewer: r?.ai?.reviewer, fromBatch: r?.ai?.batchId, issues: r?.ai?.issues || [],
    ledgerVerdict: r?.ai?.verdict, ...extra,
  });
};

for (const it of lo.items) {
  if (it.verdict !== '有疑问') continue;
  add(it.cardId, '抽检遗留', { no: `${it.group}${it.no}`, path: it.path, note: it.note, seq: it.seq });
  for (const [id, d] of Object.entries(DERIVED)) if (d.fromNo === `${it.group}${it.no}`) add(id, '抽检遗留-派生', { no: d.fromNo, note: d.note });
}
for (const x of p62.items || []) {
  if (x.bucket !== 'C') continue;
  if (x.cardId === 'P206-EXAM-0276') { add(x.cardId, '积压C桶-同义卡', { reason62: x.reason, note: x.note, fix62: x.fix }); continue; }
  if (x.layerName === '复合考法卡' && /^CP-(SW|YW)/.test(x.cardId)) add(x.cardId, '积压C桶-复合卡', { reason62: x.reason, note: x.note, fix62: x.fix });
}
// 补齐台账原文（复合卡 fix 路线、0276 fix），方便子智能体直接读到
for (const c of cards.values()) {
  const r = rowOf.get(c.cardId);
  if (r?.ai) { c.note = c.note || r.ai.note; c.fix62 = c.fix62 || r.ai.fix; }
  if (c.cardId.startsWith('CP-SW')) c.owner = '化学全层审定';
  if (c.cardId === 'P206-EXAM-0276') c.owner = '数学真题审定';
}
const out = {
  schema: 'p209/v33-scope/v1', generatedAt: '2027-01-01',
  basis: '回写-v32/抽检-遗留疑问-16.json（有疑问 16 条）+ 回写-v32/pending62-转单.json（C 桶复合卡 13 + 同义卡 0276）',
  counts: { total: cards.size }, cards: [...cards.values()],
};
fs.writeFileSync(path.join(HERE, '任务范围.json'), JSON.stringify(out, null, 1) + '\n', 'utf8');
const by = {};
for (const c of cards.values()) by[c.owner] = (by[c.owner] || 0) + 1;
console.log('SCOPE_OK', cards.size, JSON.stringify(by));
