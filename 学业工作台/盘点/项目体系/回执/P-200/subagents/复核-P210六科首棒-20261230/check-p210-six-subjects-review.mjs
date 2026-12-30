import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectSystem = path.resolve(here, '../../../..');
const appRoot = path.resolve(projectSystem, '../..');

const EXPECT_SECTIONS = {
  'YW-1-1': { subject: 'P-211', total: 4, 可用: 1, 待修: 0, 待接: 0, 无配套: 3 },
  'YY-0-2': { subject: 'P-213', total: 4, 可用: 0, 待修: 0, 待接: 0, 无配套: 4 },
  'SX-4-4': { subject: 'P-212', total: 5, 可用: 2, 待修: 2, 待接: 1, 无配套: 0 },
  'WL-3-4': { subject: 'P-214', total: 10, 可用: 3, 待修: 4, 待接: 0, 无配套: 3 },
  'HX-1-2': { subject: 'P-215', total: 16, 可用: 9, 待修: 6, 待接: 0, 无配套: 1 },
  'SW-1-2': { subject: 'P-216', total: 13, 可用: 6, 待修: 5, 待接: 0, 无配套: 2 }
};
const EXPECT_TOTAL = { total: 52, 可用: 21, 待修: 17, 待接: 1, 无配套: 13 };
const EXPECT_NINE = {
  'YW-1-1': { filled: 9, gap: 0 },
  'YY-0-2': { filled: 9, gap: 0 },
  'SX-4-4': { filled: 9, gap: 0 },
  'WL-3-4': { filled: 7, gap: 2 },
  'HX-1-2': { filled: 9, gap: 0 },
  'SW-1-2': { filled: 9, gap: 0 }
};
const STATUS_WORDS = ['可用', '待修', '待接', '无配套'];
const SUBJECTS = ['P-211', 'P-212', 'P-213', 'P-214', 'P-215', 'P-216'];

const errors = [];
const notes = [];
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const must = (cond, msg) => { if (!cond) errors.push(msg); };

const mapPath = path.join(projectSystem, '回执/P-205/unitId-targetId-map.v1.1.json');
const map = readJson(mapPath);
must(Array.isArray(map.links), `正式 v1.1 映射缺 links 数组: ${mapPath}`);

const perSection = {};
let grand = { total: 0, 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
for (const [sec, exp] of Object.entries(EXPECT_SECTIONS)) {
  const rows = map.links.filter((r) => r.unitId === sec);
  const c = { total: rows.length, 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
  for (const r of rows) {
    if (!STATUS_WORDS.includes(r.status)) errors.push(`${sec} 存在非法 status: ${r.status} (${r.targetType}/${r.targetId})`);
    else c[r.status] += 1;
  }
  perSection[sec] = c;
  for (const k of ['total', ...STATUS_WORDS]) {
    if (c[k] !== exp[k]) errors.push(`${sec} ${k} 期望 ${exp[k]}，实得 ${c[k]}`);
    grand[k] += c[k];
  }
}
for (const k of ['total', ...STATUS_WORDS]) {
  if (grand[k] !== EXPECT_TOTAL[k]) errors.push(`六节合计 ${k} 期望 ${EXPECT_TOTAL[k]}，实得 ${grand[k]}`);
}

const ninePath = path.join(projectSystem, '回执/P-209/六科九面样板数据-v0.1.json');
const nine = readJson(ninePath);
const filledBySum = Object.values(nine.summary?.bySection || {}).reduce((a, b) => a + (b.filled || 0), 0);
const gapBySum = Object.values(nine.summary?.bySection || {}).reduce((a, b) => a + (b.gap || 0), 0);
must(nine.summary?.filledFaces === 52, `九面 filledFaces 期望 52，实得 ${nine.summary?.filledFaces}`);
must(nine.summary?.gapFaces === 2, `九面 gapFaces 期望 2，实得 ${nine.summary?.gapFaces}`);
must(filledBySum === 52, `九面逐节 filled 合计期望 52，实得 ${filledBySum}`);
must(gapBySum === 2, `九面逐节 gap 合计期望 2，实得 ${gapBySum}`);
must(filledBySum + gapBySum === 54, `九面总面数期望 54，实得 ${filledBySum + gapBySum}`);
const nineSubjects = Array.isArray(nine.subjects) ? nine.subjects : [];
for (const [sec, exp] of Object.entries(EXPECT_NINE)) {
  const by = nine.summary?.bySection?.[sec];
  must(!!by, `九面 summary.bySection 缺 ${sec}`);
  if (by) {
    must(by.filled === exp.filled && by.gap === exp.gap, `九面 ${sec} 期望 ${exp.filled}/${exp.gap}，实得 ${by.filled}/${by.gap}`);
  }
  const rec = nineSubjects.find((s) => s.sectionId === sec);
  must(!!rec, `九面 subjects 数组缺 ${sec}`);
  if (rec) {
    const rawFaces = rec.faces;
    const faces = Array.isArray(rawFaces) ? rawFaces : Object.values(rawFaces || {});
    must(faces.length === 9, `九面 ${sec} faces 明细期望 9 面，实得 ${faces.length}`);
    const f = faces.filter((x) => x.status === 'filled').length;
    const g = faces.filter((x) => x.status === 'gap').length;
    must(f === exp.filled && g === exp.gap, `九面 ${sec} faces 明细期望 ${exp.filled}/${exp.gap}，实得 ${f}/${g}`);
    must(rec.coverage?.filled === exp.filled && rec.coverage?.gap === exp.gap, `九面 ${sec} coverage 期望 ${exp.filled}/${exp.gap}，实得 ${rec.coverage?.filled}/${rec.coverage?.gap}`);
  }
}

const receipts = {};
for (const p of SUBJECTS) {
  const statePath = path.join(projectSystem, `状态/${p}.json`);
  if (!fs.existsSync(statePath)) { errors.push(`缺状态文件 ${statePath}`); continue; }
  const st = readJson(statePath);
  must(st.projectId === p, `${p}.json projectId 不符`);
  must(st.status === '进行中', `${p}.json status 期望「进行中」，实得 ${st.status}`);
  must(Array.isArray(st.workItems) && st.workItems.length > 0, `${p}.json workItems 为空`);
  const lr = st.lastReceipt ? path.join(projectSystem, st.lastReceipt) : null;
  must(!!lr && fs.existsSync(lr), `${p}.json lastReceipt 不存在: ${st.lastReceipt}`);
  const dir = path.join(projectSystem, `回执/${p}`);
  const md = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')) : [];
  must(md.length >= 1, `回执/${p}/ 下无 .md 回执`);
  receipts[p] = { status: st.status, lastReceipt: st.lastReceipt, lastReceiptExists: !!lr && fs.existsSync(lr), mdCount: md.length, workItems: st.workItems.length };
}

const readText = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '');
for (const [sec, exp] of Object.entries(EXPECT_SECTIONS)) {
  const receiptPath = path.join(projectSystem, `回执/${exp.subject}`, receipts[exp.subject]?.lastReceipt?.split(`回执/${exp.subject}/`)[1] || '');
  const txt = readText(receiptPath);
  must(txt.includes(sec), `${exp.subject} 首棒回执未出现样板节 ${sec}`);
}

const qmap = readJson(path.join(appRoot, 'content/learning/question-map.json'));
const qarr = qmap.entries || qmap.items || [];
const qBy = (sec) => qarr.filter((x) => x.secId === sec);
const sx = qBy('SX-4-4');
must(sx.length === 38, `question-map SX-4-4 期望 38 题，实得 ${sx.length}`);
must(sx.filter((x) => x.status === 'active').length === 29, `question-map SX-4-4 active 期望 29，实得 ${sx.filter((x) => x.status === 'active').length}`);
must(sx.filter((x) => x.status === 'needs-repair').length === 9, `question-map SX-4-4 needs-repair 期望 9`);
const wl = qBy('WL-3-4');
must(wl.length === 7 && wl.every((x) => x.status === 'needs-repair'), `question-map WL-3-4 期望 7 条全 needs-repair，实得 ${wl.length}`);
const hx = qBy('HX-1-2');
must(hx.length === 9 && hx.every((x) => x.status === 'needs-repair'), `question-map HX-1-2 期望 9 条全 needs-repair，实得 ${hx.length}`);
const sw = qBy('SW-1-2');
must(sw.length === 5 && sw.every((x) => x.status === 'needs-repair'), `question-map SW-1-2 期望 5 条全 needs-repair，实得 ${sw.length}`);
must(qarr.filter((x) => x.subject === 'YW' || x.subject === 'YY').length === 0, 'question-map 出现 YW/YY 条目，与语英「0 条如实」声明冲突');

const mapjs = readText(path.join(appRoot, '应用/data/map.js'));
for (const sec of ['YW-1-1', 'YY-0-2', 'SX-4-4', 'HX-1-2', 'SW-1-2']) {
  must(mapjs.includes(`"${sec}"`) || mapjs.includes(`'${sec}'`), `应用/data/map.js 缺 ${sec}`);
}
const sl = readJson(path.join(appRoot, 'content/learning/section-labs.json'));
const slLinks = sl.links || [];
must(slLinks.some((x) => x.secId === 'WL-3-4' && x.labId === 'WL-06'), 'section-labs 缺 WL-3-4→WL-06');
for (const id of ['HX-LAB-1.2', 'HX-LAB-1.3']) must(slLinks.some((x) => x.labId === id), `section-labs 缺 ${id}`);
must(slLinks.some((x) => x.labId === 'SW-01'), 'section-labs 缺 SW-01');

for (const f of ['P-212/数学学习节样板-SX-4-4.md', 'P-214/物理学习节样板-WL-3-4.md']) {
  const p = path.join(projectSystem, '回执', f);
  if (!fs.existsSync(p)) notes.push(`交付文件不存在: 回执/${f}`);
}

if (errors.length) {
  console.error('FAIL');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
const fmt = Object.entries(perSection).map(([s, c]) => `${s}=${c.total}(${c.可用}/${c.待修}/${c.待接}/${c.无配套})`).join(' · ');
console.log(`check-p210-six-subjects-review: PASS`);
console.log(`六节 links=${grand.total}（可用${grand.可用}/待修${grand.待修}/待接${grand.待接}/无配套${grand.无配套}）`);
console.log(fmt);
console.log(`九面=${filledBySum + gapBySum}（有据${filledBySum}/缺口${gapBySum}）`);
console.log(`六科回执存在=${SUBJECTS.filter((p) => receipts[p]?.lastReceiptExists).length}/${SUBJECTS.length}，六科状态均进行中`);
for (const p of SUBJECTS) console.log(` - ${p} ${receipts[p].status} | md=${receipts[p].mdCount} | workItems=${receipts[p].workItems} | ${receipts[p].lastReceipt}`);
if (notes.length) for (const n of notes) console.log(' 注: ' + n);
process.exit(0);