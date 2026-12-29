// 抽样 dump（只读）：按学科各选 5 条（最优/单步/2步/最弱/随机），再加全部 13 条 curated，输出可读文本供人工核读。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url));
const a = JSON.parse(fs.readFileSync(path.join(D, 'audit-raw.json'), 'utf8'));
const recs = a.records;
const picked = new Map();
const take = (r, why) => { if (!r) return; if (!picked.has(r.id)) picked.set(r.id, { ...r, why: [] }); picked.get(r.id).why.push(why); };
const subjects = ['语文', '数学', '英语', '物理', '化学', '生物', '未分科'];
// 可复现的伪随机：id 哈希排序
const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
for (const s of subjects) {
  const rs = recs.filter((r) => r.subject === s);
  const best = [...rs].sort((x, y) => x.weaknessScore - y.weaknessScore || y.essenceLen - x.essenceLen)[0];
  take(best, '最优候选');
  const single = [...rs].filter((r) => r.stepCount === 1).sort((x, y) => hash(x.id) - hash(y.id))[0];
  take(single, '单步');
  const two = rs.filter((r) => r.stepCount === 2).sort((x, y) => hash(x.id + 't') - hash(y.id + 't'))[0];
  take(two, '两步');
  const three = rs.filter((r) => r.stepCount >= 3 && r.pathSource === 'steps').sort((x, y) => x.weaknessScore - y.weaknessScore)[0];
  take(three, '多步');
  const weak = [...rs].sort((x, y) => y.weaknessScore - x.weaknessScore || y.essenceLen - x.essenceLen)[0];
  take(weak, '最弱');
}
for (const r of recs) if (r.pathSource === 'curated') take(r, 'curated 整理主线');

const list = [...picked.values()];
const lines = [];
for (const r of list) {
  lines.push('============================================================');
  lines.push(`ID ${r.id} | ${r.subject} | ${r.name} | cardId ${r.cardId} | 选中理由: ${r.why.join('/')}`);
  lines.push(`本质句(${r.essenceLen}字)[${r.pathSource}] ${r.essence}`);
  lines.push(`步骤(${r.stepCount}): ` + r.path.map((s, i) => `(${i + 1}) ${s}`).join(' || '));
  lines.push(`题面怎么认(${r.angles.length}): ` + r.angles.map((s, i) => `(${i + 1}) ${s}`).join(' || '));
  lines.push(`哪里会丢分(${r.traps.length}): ` + r.traps.map((s, i) => `(${i + 1}) ${s}`).join(' || '));
  lines.push(`母题怎么问(${r.mothers.length}): ` + r.mothers.map((s, i) => `(${i + 1}) ${s}`).join(' || '));
  lines.push(`示例(${r.examples.length}): ` + (r.examples.length ? r.examples.map((s, i) => `(${i + 1}) ${s}`).join(' || ') : '（原卡未给）'));
  lines.push(`弱点分 ${r.weaknessScore}: ${r.weaknessReasons.join(' + ') || '无'}`);
}
fs.writeFileSync(path.join(D, 'sample-dump.txt'), lines.join('\n'), 'utf8');
const bySubject = {};
for (const s of subjects) bySubject[s] = list.filter((r) => r.subject === s).map((r) => ({ id: r.id, name: r.name, why: r.why }));
fs.writeFileSync(path.join(D, 'sample-picks.json'), JSON.stringify({ count: list.length, bySubject }, null, 1), 'utf8');
console.log('picked', list.length, JSON.stringify(bySubject, null, 1));