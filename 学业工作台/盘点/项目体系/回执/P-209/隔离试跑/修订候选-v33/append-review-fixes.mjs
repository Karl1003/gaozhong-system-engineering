// 主窗补录（依第 63 棒交叉复核·化学口判「错误」2 条）：GK2026-YW-10 与 MD-YW-10 的 pitfalls[0]
// 现源 pitfalls[0]「看到“若”就断在“若”前，把“若果行此”拆碎」与答案 BEH 矛盾（“若”前即 B 处，是正确断点）。
// 两张卡均在 v33 任务范围（D41），补 2 条 edits，使 pitfalls[0] 与 pitfalls[1]/steps[1] 口径一致。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ISO = path.resolve(HERE, '..');
const F = path.join(HERE, 'edits/语文全层审定.json');
const v = JSON.parse(fs.readFileSync(F, 'utf8'));
const q = JSON.parse(fs.readFileSync(path.join(ISO, 'v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json'), 'utf8'));
const m = JSON.parse(fs.readFileSync(path.join(ISO, 'v26-统一题目模型层/data/unified-model-cards.json'), 'utf8'));
const qc = q.questionCards.find((c) => c.id === 'GK2026-YW-10');
const mc = m.modelCards.find((c) => c.id === 'MD-YW-10');
const beforeQ = qc.pitfalls[0];
const beforeM = mc.pitfalls[0];
if (beforeQ !== beforeM) throw new Error('两卡 pitfalls[0] 不一致，停止');
const AFTER = '看到“若”就把“若果行此”从中间拆碎（如在“果”与“行”之间C处或“行”与“此”之间D处断开）：其实“若”引出假设、“果”作状语，“若果行此”语意完整，应在E处“此”后断开';
const add = [
  { cardId: 'GK2026-YW-10', layer: 'Q', path: 'pitfalls[0]', before: beforeQ, after: AFTER, kind: '硬伤修复', issues: ['F1'], reason: '原 pitfalls[0] 称「断在“若”前」是把“若果行此”拆碎，与答案 BEH 矛盾：“若”前即 B 处、是正确断点；改为把“若果行此”从中间（C/D 处）拆碎的真错法，并与 pitfalls[1] 的 C/D 标号口径一致。', fromBatch: 'Q-YW-01', origin: '抽检遗留', linkedNo: 'D41', reviewFix: 'cross-review-chem' },
  { cardId: 'MD-YW-10', layer: 'M', path: 'pitfalls[0]', before: beforeM, after: AFTER, kind: '硬伤修复', issues: ['F1', 'F6'], reason: '同一 pitfalls[0] 亦在模型卡（与 Q 卡同句），原句把正确断点当错法且与答案 BEH 矛盾；与 GK2026-YW-10 同句同改，保持 Q/M 一致。', fromBatch: 'M-YW-01', origin: '抽检遗留', linkedNo: 'D41', reviewFix: 'cross-review-chem' },
];
for (const e of add) {
  if (v.edits.some((x) => x.cardId === e.cardId && x.path === e.path)) continue;
  v.edits.push(e);
}
v.notes = v.notes || [];
const note = '主窗补录（依交叉复核·化学口判「错误」2 条）：GK2026-YW-10 / MD-YW-10 的 pitfalls[0]「看到“若”就断在“若”前…」自相矛盾（“若”前即 B 处为正确断点），已同句同改为“把‘若果行此’从中间 C/D 处拆碎”的真错法并补 2 条 edits；化学口另提「单题 C 卡身份尺度（CP-YW-04 vs CP-YW-05）」与「回写时 GK2026-YW-15.compositeIds 反向链接需同步移除 CP-YW-04」记入回执待办。';
if (!v.notes.some((n) => n.startsWith('主窗补录'))) v.notes.push(note);
fs.writeFileSync(F, JSON.stringify(v, null, 2) + '\n', 'utf8');
console.log('APPEND_OK edits', v.edits.length, 'pending', v.pending.length);
