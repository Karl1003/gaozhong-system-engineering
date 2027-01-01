import fs from 'node:fs';
import path from 'node:path';
const dir = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑/回写-v32';
const merged = JSON.parse(fs.readFileSync(path.join(dir, '_merged.json'), 'utf8'));
const left = merged.rows.filter((r) => r.verdict !== '通过').map((r) => ({
  group: r.g, no: r.no, seq: r.seq, cardId: r.cardId, path: r.path, verdict: r.verdict, note: r.note,
}));
fs.writeFileSync(path.join(dir, '抽检-遗留疑问-16.json'), JSON.stringify({ schema: 'p209/v32-audit-spotcheck-leftovers/v1', generatedAt: '2027-01-01', counts: { 有疑问: left.filter((x) => x.verdict === '有疑问').length, 错误: left.filter((x) => x.verdict === '错误').length, 错误已回修: 1 }, items: left }, null, 2), 'utf8');
console.log('leftovers', left.length);
