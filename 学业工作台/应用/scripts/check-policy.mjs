import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import vm from 'node:vm';

const app = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const product = path.join(app, '..');
const fails = [];
const norm = (s) => String(s || '').trim().replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, '');

let policy;
try {
  policy = JSON.parse(fs.readFileSync(path.join(app, 'contracts', 'curriculum-policy.json'), 'utf8').replace(/^\uFEFF/, ''));
} catch (e) {
  console.log('FAIL 教材口径文件无法读取：' + e.message);
  process.exit(1);
}

const regionText = [policy.region && policy.region.province, policy.region && policy.region.city].filter(Boolean).join('');
if (!regionText.includes('湖北')) fails.push('region.province 必须为湖北省');
if (!regionText.includes('武汉')) fails.push('region.city 必须为武汉市');
const math = policy.math || {};
if (!String(math.primary || '').includes('人教A版')) fails.push('math.primary 必须是人教A版');
if (!Array.isArray(math.supplementary) || !math.supplementary.some((x) => String(x).includes('B版'))) fails.push('math.supplementary 必须登记人教B版仅作补充');
const chapters = Array.isArray(math.chapters) ? math.chapters : [];
if (chapters.length < 5 || !chapters.some((x) => String(x).includes('三角函数'))) fails.push('math.chapters 缺少人教A版必修第一册核心章节');

const rec = policy.chineseRecitation || {};
const required = Array.isArray(rec.required) ? rec.required : [];
const reqTitles = required.map((x) => String(x.title || ''));
const reqNorm = new Set(reqTitles.map(norm));
const wen = required.filter((x) => x.kind === '文言文').length;
const shi = required.filter((x) => x.kind === '诗词曲').length;
if (required.length !== 60) fails.push(`required 篇数=${required.length}，应为 60`);
if (wen !== 20) fails.push(`文言文篇数=${wen}，应为 20`);
if (shi !== 40) fails.push(`诗词曲篇数=${shi}，应为 40`);
if (reqNorm.size !== 60) fails.push(`required 去重后 ${reqNorm.size} 篇，存在重名或空名`);
for (const needle of ['静女', '鹊桥仙', '赤壁赋', '劝学', '师说', '沁园春']) {
  const hit = [...reqNorm].some((x) => x.includes(needle));
  if (needle === '沁园春') { if (hit) fails.push('《沁园春·长沙》不应在 60 篇内'); }
  else if (!hit) fails.push('60 篇缺少关键篇目：' + needle);
}
const reciteSection = Array.isArray(rec.recitationSection) ? rec.recitationSection : [];
if (reciteSection.length !== 19) fails.push(`古诗词诵读在列篇数=${reciteSection.length}，应为 19`);
for (const t of reciteSection) {
  if (!reqNorm.has(norm(t))) fails.push('古诗词诵读篇目不在 60 篇内：' + t);
}
const extra = Array.isArray(rec.schoolExtra) ? rec.schoolExtra : [];
if (!extra.some((x) => norm(x) === norm('沁园春·长沙'))) fails.push('schoolExtra 必须记《沁园春·长沙》为课内拓展');

let tplTitles = [];
try {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(app, 'data', 'templates.js'), 'utf8'), ctx);
  tplTitles = ((ctx.window.WB_TEMPLATES || {}).list || []).filter((x) => x.s === 'YW' && x.kind === '背诵').map((x) => String(x.title || ''));
} catch (e) {
  fails.push('无法读取 data/templates.js：' + e.message);
}
const extraNorm = new Set(extra.map(norm));
const partialNorm = new Set((Array.isArray(rec.partialTitles) ? rec.partialTitles : []).map(norm));
const badTpl = [];
let covered = 0;
for (const t of tplTitles) {
  const n = norm(t);
  const hit = [...reqNorm].some((x) => x === n || x.startsWith(n) || n.startsWith(x));
  if (hit) { if (![...partialNorm].some((p) => n === p || n.startsWith(p))) covered++; }
  else if (!extraNorm.has(n) && ![...extraNorm].some((x) => x === n || x.startsWith(n) || n.startsWith(x))) badTpl.push(t);
}
if (partialNorm.size) {
  const seen = new Set(tplTitles.map(norm));
  for (const p of partialNorm) if (![...seen].some((x) => x === p || x.startsWith(p))) fails.push('partialTitles 无对应模板：' + p);
}
if (badTpl.length) fails.push('背诵模板不在 60 篇或 schoolExtra 内：' + badTpl.join('、'));

let extraTpl = [];
try {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(app, 'data', 'recite-extra.js'), 'utf8'), ctx);
  extraTpl = Object.keys(ctx.window.WB_RECITE_EXTRA || {});
  for (const t of extraTpl) {
    const n = norm(t);
    const hit = [...reqNorm].some((x) => x === n || x.startsWith(n) || n.startsWith(x)) || [...extraNorm].some((x) => x === n || x.startsWith(n) || n.startsWith(x));
    if (!hit) fails.push('recite-extra 篇目不在口径内：' + t);
  }
} catch (e) {
  fails.push('无法读取 data/recite-extra.js：' + e.message);
}

let bRefs = 0;
let formatCount = 0, contrastCount = 0, tableCount = 0, subjectTables = 0;
try {
  const examDir = path.join(product, 'content', 'exam');
  const format = JSON.parse(fs.readFileSync(path.join(examDir, 'format.json'), 'utf8').replace(/^\uFEFF/, ''));
  const contrast = JSON.parse(fs.readFileSync(path.join(examDir, 'contrast.json'), 'utf8').replace(/^\uFEFF/, ''));
  const tables = JSON.parse(fs.readFileSync(path.join(examDir, 'tables.json'), 'utf8').replace(/^\uFEFF/, ''));
  formatCount = (format.items || []).length;
  contrastCount = (contrast.rows || []).length;
  tableCount = (tables.tables || []).length;
  subjectTables = (tables.tables || []).filter((x) => x.code).length;
  bRefs = (format.items || []).filter((x) => /人教B版|B版必修/.test(x.basis || '')).length;
  if (formatCount !== 27) fails.push('content/exam/format.json 条数=' + formatCount + '，应为 27');
  if (contrastCount !== 396) fails.push('content/exam/contrast.json 条数=' + contrastCount + '，应为 396');
  if (tableCount !== 68 || subjectTables !== 58) fails.push('content/exam/tables.json 表数=' + tableCount + '/学科' + subjectTables + '，应为 68/58');
  if (format.sourceSha256 && !/^[0-9a-f]{64}$/.test(format.sourceSha256)) fails.push('format.json 缺少源哈希');
} catch (e) {
  fails.push('考试事实层不可读：' + e.message + '（先跑 node content/scripts/extract-exam.mjs）');
}

for (const f of fails) console.log('FAIL ' + f);
if (bRefs) console.log(`WARN 答题格式来源含人教B版表述 ${bRefs} 条（按A版口径标待核复核，不阻断）`);
console.log(`check-policy：FAIL ${fails.length}`);
if (!fails.length) console.log(`PASS 教材口径：${regionText} · 数学${math.primary} · 语文必背${required.length}篇（文言${wen}/诗词${shi}，古诗词诵读${reciteSection.length}在列）· 工作台已收全文${covered}/${required.length}篇 · 课内拓展${extra.length}篇 · 事实层：答题格式${formatCount}/考点${contrastCount}/知识表${tableCount}（学科${subjectTables}）`);
process.exit(fails.length ? 1 : 0);