import fs from 'node:fs';
const src = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑/修订候选-v32/data/changes.json';
const outDir = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑/回写-v32';
const j = JSON.parse(fs.readFileSync(src, 'utf8'));
const pending = j.pending;
const bucket = (x) => {
  const id = x.cardId;
  if (/^GK2026-YY-(\d+)$/.test(id)) return 'A';
  const bank = ['GK2026-HX-17', 'MD-HX-17', 'GK2026-SX-03', 'MD-SX-03', 'GK2026-SX-07', 'MD-SX-07', 'GK2026-HX-06', 'MD-HX-06', 'GK2026-YW-21', 'MD-YW-21', 'GK2026-SW-10', 'MD-SW-10', 'GK2026-SW-22', 'MD-SW-22', 'P206-EXAM-0738', 'P206-EXAM-0744'];
  return bank.includes(id) ? 'B' : 'C';
};
const groups = { A: [], B: [], C: [] };
for (const x of pending) groups[bucket(x)].push(x);
const meta = {
  A: { name: '听力截断（20）', owner: 'P-402 英语内容包 / content 题库（随源修复）', note: 'GK2026-YY-01—20 knowledge 截断为「听力理解（第X节」，题库同源；等 content/quiz 题库与 v19 官方考点名补全后随源修，卡内答案/工具四选一/steps 已正确。' },
  B: { name: '题库/原卷（16）', owner: 'P-402 / P-401（题库 answer·评分、原卷图、原卷核对）', note: '根因在题库 answer/score 或原卷图缺失、年份卷别误标，须回题库/原卷核定后再改卡，不臆改。' },
  C: { name: '结构裁定（26，其中复合卡 13 优先）', owner: 'P-206 考法结构化 + P-209 应试专项（学科口径裁定）', note: '涉及卡名重锚/合并去重、复合卡拼盘改真实传递链、判据口径裁定等结构级决定；复合卡 13 张（CP-SW 8 + CP-YW 5）排最前。' },
};
const row = (x) => `| ${x.cardId} | ${x.layer} | ${x.subject} | ${(x.issues || []).join('+')} | ${x.fromBatch || ''} | ${(x.reason || '').replace(/\|/g, '\\|').replace(/\n/g, ' ')} |`;
let md = '';
for (const k of ['A', 'B', 'C']) {
  md += `\n### ${k}. ${meta[k].name}\n\n- 责任口：${meta[k].owner}\n- 处置口径：${meta[k].note}\n\n| 卡号 | 层 | 学科 | 编号 | 来源批 | 挂账原因（原文） |\n| --- | --- | --- | --- | --- | --- |\n`;
  md += groups[k].map(row).join('\n') + '\n';
}
fs.writeFileSync(outDir + '/pending62-转单.md', md, 'utf8');
fs.writeFileSync(outDir + '/pending62-转单.json', JSON.stringify({
  schema: 'p209/pending-62-handoff/v1',
  generatedAt: '2027-01-01',
  total: pending.length,
  buckets: {
    A: { name: '听力截断', count: groups.A.length, cards: groups.A.map((x) => x.cardId) },
    B: { name: '题库/原卷', count: groups.B.length, cards: groups.B.map((x) => x.cardId) },
    C: { name: '结构裁定', count: groups.C.length, priorityComposite: groups.C.filter((x) => x.layer === 'C').map((x) => x.cardId), cards: groups.C.map((x) => x.cardId) },
  },
  items: pending.map((x) => ({ ...x, bucket: bucket(x) })),
}, null, 2), 'utf8');
console.log('A', groups.A.length, 'B', groups.B.length, 'C', groups.C.length, 'composite', groups.C.filter((x) => x.layer === 'C').length);
