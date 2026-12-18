#!/usr/bin/env node
/* 学习周报：读 记录.jsonl（或 --in），输出三项转化指标并写周报到 工作台账/学习记录/week-YYYYWww.md。
   用法：node scripts/study-report.mjs [--in 文件.jsonl] [--out 周报.md] [--json 周报.json] [--today YYYY-MM-DD] [--no-write] */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRODUCT = path.resolve(APP, '..');
const DEFAULT_IN = path.join(PRODUCT, '工作台账', '学习记录', '记录.jsonl');
const args = process.argv.slice(2);
function arg(name) { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : ''; }
const inFile = path.resolve(arg('--in') || DEFAULT_IN);
const todayArg = arg('--today');
const today = todayArg && /^\d{4}-\d{2}-\d{2}$/.test(todayArg) ? todayArg : localDate(new Date());
const noWrite = args.includes('--no-write');

function pad(n) { return String(n).padStart(2, '0'); }
function localDate(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function mondayOf(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const off = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - off);
  return d;
}
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function isoWeek(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}W${pad(week)}`;
}
function parseRecords(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim()).map((line, i) => {
    try { return JSON.parse(line); } catch (e) { throw new Error(`第 ${i + 1} 行不是合法 JSON`); }
  });
}
function pct(a, b) { return b ? Math.round(a / b * 1000) / 1000 : null; }
function keyOf(r) { return r.node || r.card || r.text || ''; }

const all = parseRecords(inFile);
const start = mondayOf(today);
const end = addDays(start, 6);
const from = localDate(start), to = localDate(end), week = isoWeek(today);
const v2 = all.filter(r => r && r.schema === 'study-note/v2');
const inWeek = r => r && r.date >= from && r.date <= to;
const dueInWeek = v2.filter(r => r.due && r.due >= from && r.due <= to);

const completed = r => {
  if (r.done) return true;
  const k = keyOf(r);
  return v2.some(x => x !== r && keyOf(x) === k && x.date >= r.due && ['review', 'test'].includes(x.act) && ['right', 'partial'].includes(x.result));
};
const closedDen = dueInWeek.length;
const closedNum = dueInWeek.filter(completed).length;
const closedLoopRate = pct(closedNum, closedDen);

const tests = v2.filter(r => r.act === 'test' && r.result).slice().sort((a, b) => String(a.createdAt || a.date).localeCompare(String(b.createdAt || b.date)));
const seenTest = new Set();
const firstTests = [];
for (const r of tests) {
  const k = keyOf(r);
  if (!k || seenTest.has(k)) continue;
  seenTest.add(k);
  firstTests.push(r);
}
const firstTryAccuracy = pct(firstTests.filter(r => r.result === 'right').length, firstTests.length);

const retention = dueInWeek.filter(r => ['review', 'test'].includes(r.act) && r.result);
const d7Retention = pct(retention.filter(r => r.result === 'right').length, retention.length);

const subjectName = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', ALL: '通用' };
const bySub = {};
v2.forEach(r => {
  const k = r.subject || 'ALL';
  bySub[k] = bySub[k] || { total: 0, tests: 0, right: 0, wrong: 0 };
  bySub[k].total += 1;
  if (r.act === 'test' && r.result) { bySub[k].tests += 1; if (r.result === 'right') bySub[k].right += 1; }
  if (r.result === 'wrong') bySub[k].wrong += 1;
});
const weekRecords = v2.filter(inWeek).map(r => ({
  date: r.date || '', subject: r.subject || 'ALL', kind: r.kind || '',
  text: r.text || '', act: r.act || '', result: r.result || ''
}));

const metrics = {
  schema: 'workbench/study-report/v1',
  week, from, to, total: all.length,
  v1: all.filter(r => r.schema === 'study-note/v1').length,
  v2: v2.length,
  weekAdded: v2.filter(inWeek).length,
  closedLoopRate,
  firstTryAccuracy,
  d7Retention,
  samples: { due: closedDen, closed: closedNum, firstTests: firstTests.length, retention: retention.length },
  subjects: bySub,
  weekRecords
};
const fmt = v => v == null ? 'n/a' : (Math.round(v * 1000) / 10) + '%';
const md = [
  `# 学习周报 ${week}（${from} ~ ${to}）`,
  '',
  '> 由 `应用/scripts/study-report.mjs` 从 `工作台账/学习记录/记录.jsonl` 生成；空样本写 `n/a`，不编数。',
  '',
  '## 三项转化指标',
  '',
  '| 指标 | 本周 | 样本 | 口径 |',
  '| --- | --- | --- | --- |',
  `| 闭环率 | ${fmt(closedLoopRate)} | ${closedNum}/${closedDen} | 本周到期（due 落在区间）的 v2 记录中已完成（done 或到期后有 review/test 命中）的比例 |`,
  `| 首次正确率 | ${fmt(firstTryAccuracy)} | ${firstTests.length} 个考点 | 每个 node/card/text 首次 act=test 的记录中 result=right 的比例 |`,
  `| D7 保持率 | ${fmt(d7Retention)} | ${retention.length} 条 | 本周到期且带 result 的 review/test 记录中 result=right 的比例 |`,
  '',
  '## 六科分布',
  '',
  '| 学科 | v2 记录 | test | test 正确 | 错题 |',
  '| --- | --- | --- | --- | --- |',
  ...Object.keys(bySub).sort().map(k => `| ${subjectName[k] || k} | ${bySub[k].total} | ${bySub[k].tests} | ${bySub[k].right} | ${bySub[k].wrong} |`),
  ...(Object.keys(bySub).length ? [] : ['| — | 0 | 0 | 0 | 0 |']),
  '',
  '## 本周记录',
  '',
  ...(v2.filter(inWeek).length
    ? v2.filter(inWeek).map(r => `- [${r.date}][${subjectName[r.subject] || r.subject || '通用'}][${r.kind || ''}] ${r.text}${r.act ? '（' + r.act + (r.result ? '/' + r.result : '') + '）' : ''}`)
    : ['_本周暂无 v2 学习记录。_']),
  ''
].join('\n');

const outDefault = path.join(PRODUCT, '工作台账', '学习记录', `week-${week}.md`);
const outFile = arg('--out') ? path.resolve(arg('--out')) : outDefault;
const outJson = arg('--json') ? path.resolve(arg('--json')) : path.join(PRODUCT, '工作台账', '学习记录', 'study-report.json');
if (!noWrite) {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, md, 'utf8');
  fs.mkdirSync(path.dirname(outJson), { recursive: true });
  fs.writeFileSync(outJson, JSON.stringify(metrics, null, 2) + '\n', 'utf8');
}
console.log(JSON.stringify({ ...metrics, report: noWrite ? '' : outFile, data: noWrite ? '' : outJson }));