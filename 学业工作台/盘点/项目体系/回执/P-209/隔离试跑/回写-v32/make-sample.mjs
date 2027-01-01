import fs from 'node:fs';
import crypto from 'node:crypto';
const base = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑';
const d = JSON.parse(fs.readFileSync(base + '/修订候选-v32/data/changes.json', 'utf8'));
const all = d.changes;
const h = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const top = (p) => p.replace(/\[\d+\]/g, '[]');
const picked = []; const seen = new Set();
function take(list, n, label, maxPerPath = 1) {
  if (n <= 0) return;
  const cand = list.filter((c) => !seen.has(c.seq)).sort((a, b) => h(a.seq + label).localeCompare(h(b.seq + label)));
  const perPath = {}; let got = 0;
  for (const c of cand) { if (got >= n) break; const k = c.owner + '|' + top(c.path); perPath[k] = perPath[k] || 0; if (perPath[k] >= maxPerPath) continue; perPath[k]++; picked.push({ ...c, quota: label }); seen.add(c.seq); got++; }
  for (const c of cand) { if (got >= n) break; if (seen.has(c.seq)) continue; picked.push({ ...c, quota: label }); seen.add(c.seq); got++; }
  if (got < n) throw new Error('quota short ' + label + ' got ' + got);
}
function force(seq, label) { const c = all.find((x) => x.seq === seq); if (!c) throw new Error('no seq ' + seq); if (seen.has(seq)) return; picked.push({ ...c, quota: label }); seen.add(seq); }
const by = (o) => all.filter((c) => c.owner === o);
// 物理 13
for (const c of all.filter((c) => c.source === 'physics' && c.kind === '硬伤修复')) { picked.push({ ...c, quota: '物理·physics源硬伤(全取)' }); seen.add(c.seq); }
force(613, '物理·硬伤(name)');
take(by('物理全层审定').filter((c) => c.kind === '硬伤修复'), 5, '物理·硬伤', 2);
take(by('物理全层审定').filter((c) => c.kind === '表述修复'), 2, '物理·表述', 2);
// 数学 12
force(478, '数学·硬伤(name)');
take(by('数学真题审定').filter((c) => c.kind === '硬伤修复'), 9, '数学·硬伤', 2);
take(by('数学真题审定').filter((c) => c.kind === '表述修复'), 2, '数学·表述', 2);
// 化学 12
force(16, '化学·硬伤(name)'); force(83, '化学·表述(模型卡名)'); force(87, '化学·表述(模型卡名)'); force(85, '化学·表述(models aliases)');
take(by('化学全层审定').filter((c) => c.kind === '硬伤修复'), 8, '化学·硬伤', 2);
// 语文 8
force(777, '语文·表述(models aliases)'); force(786, '语文·表述(models aliases)'); force(791, '语文·表述(models aliases)');
take(by('语文全层审定').filter((c) => c.kind === '硬伤修复' && c.source === 'judgment'), 4, '语文·硬伤', 2);
take(by('语文全层审定').filter((c) => c.kind === '表述修复' && c.source === 'judgment'), 1, '语文·表述(判断卡)', 1);
const out = picked.map((c, i) => ({ no: i + 1, seq: c.seq, cardId: c.cardId, owner: c.owner, source: c.source, layer: c.layer, layerName: c.layerName, subject: c.subject, kind: c.kind, issues: c.issues, path: c.path, before: c.before, after: c.after, reason: c.reason, fromBatch: c.fromBatch, quota: c.quota }));
if (out.length !== 45) throw new Error('total ' + out.length);
fs.writeFileSync(base + '/回写-v32/抽检样本-45.json', JSON.stringify({ schema: 'p209/writeback-spotcheck-sample/v1', generatedAt: '2027-01-01', basis: '回执/P-209/隔离试跑/修订候选-v32/data/changes.json', method: '分层定向抽样：physics 源硬伤全取 5；各审定口按硬伤优先、路径分散（每口≤2 同路径）；强制纳入 5 条卡名重锚（613/478/16/83/87）与 4 条模型卡 aliases 改写。', total: out.length, items: out }, null, 1), 'utf8');
const grp = (pred) => out.filter(pred);
fs.writeFileSync(base + '/回写-v32/抽检-组A-数学.json', JSON.stringify(grp((x) => x.owner === '数学真题审定'), null, 1), 'utf8');
fs.writeFileSync(base + '/回写-v32/抽检-组B-物理.json', JSON.stringify(grp((x) => x.owner === '物理全层审定'), null, 1), 'utf8');
fs.writeFileSync(base + '/回写-v32/抽检-组C-化学.json', JSON.stringify(grp((x) => x.owner === '化学全层审定'), null, 1), 'utf8');
fs.writeFileSync(base + '/回写-v32/抽检-组D-语文.json', JSON.stringify(grp((x) => x.owner === '语文全层审定'), null, 1), 'utf8');
const cnt = {}; for (const o of out) cnt[o.quota] = (cnt[o.quota] || 0) + 1;
console.log('total', out.length, JSON.stringify(cnt));
console.log('by owner', JSON.stringify(out.reduce((a, x) => (a[x.owner] = (a[x.owner] || 0) + 1, a), {})));
console.log('by kind', JSON.stringify(out.reduce((a, x) => (a[x.kind] = (a[x.kind] || 0) + 1, a), {})));
console.log('by source', JSON.stringify(out.reduce((a, x) => (a[x.source] = (a[x.source] || 0) + 1, a), {})));
