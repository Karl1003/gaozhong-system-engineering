import fs from 'node:fs';
import path from 'node:path';
const dir = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑/回写-v32';
const groups = ['A', 'B', 'C', 'D'];
const rows = [];
for (const g of groups) {
  const f = path.join(dir, '抽检-结论-组' + g + '.json');
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  const items = j.items || j.results || [];
  console.log('组' + g, 'keys=' + Object.keys(j).join(','), 'items=' + items.length, JSON.stringify(j.counts || j.summary || {}));
  for (const it of items) rows.push({ g, ...it });
}
const cnt = { 通过: 0, 有疑问: 0, 错误: 0 };
for (const r of rows) cnt[r.verdict] = (cnt[r.verdict] || 0) + 1;
console.log('TOTAL', rows.length, JSON.stringify(cnt));
for (const r of rows) console.log([r.g, r.no, r.seq || '', r.cardId, r.path, r.verdict, (r.issue || r.kind || '')].join(' | '));
fs.writeFileSync(path.join(dir, '_merged.json'), JSON.stringify({ counts: cnt, rows }, null, 2), 'utf8');
