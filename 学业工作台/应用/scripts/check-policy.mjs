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
const volumeOrder = Array.isArray(rec.volumeOrder) ? rec.volumeOrder : [];
if (!volumeOrder.length) fails.push('chineseRecitation.volumeOrder 不能为空');
if (!required.length) fails.push('chineseRecitation.required 不能为空');
if (reqNorm.size !== required.length) fails.push(`required 去重后 ${reqNorm.size} 篇，共 ${required.length} 条（存在重名或空名）`);
for (const x of required) {
  if (!x.title) fails.push('required 存在空篇名');
  if (!['文言文', '诗词曲'].includes(x.kind)) fails.push('required 类别非法：' + (x.title || '（空）'));
  if (!volumeOrder.includes(x.volume)) fails.push('required 册次非法：' + (x.title || '（空）') + ' → ' + (x.volume || '（空）'));
}
const usedVolumes = new Set(required.map((x) => x.volume));
for (const v of volumeOrder) if (!usedVolumes.has(v)) fails.push('volumeOrder 声明了无篇目的册次：' + v);
if (!wen) fails.push('required 缺少文言文篇目');
if (!shi) fails.push('required 缺少诗词曲篇目');
for (const needle of ['静女', '鹊桥仙', '赤壁赋', '劝学', '师说', '沁园春']) {
  const hit = [...reqNorm].some((x) => x.includes(needle));
  if (needle === '沁园春') { if (hit) fails.push('《沁园春·长沙》不应在必背考查篇目内'); }
  else if (!hit) fails.push('必背考查篇目缺少关键篇目：' + needle);
}
const reciteSection = Array.isArray(rec.recitationSection) ? rec.recitationSection : [];
if (!reciteSection.length) fails.push('古诗词诵读在列篇目不能为空');
for (const t of reciteSection) {
  if (!reqNorm.has(norm(t))) fails.push('古诗词诵读篇目不在必背考查篇目内：' + t);
}
const extra = Array.isArray(rec.schoolExtra) ? rec.schoolExtra : [];
if (!extra.some((x) => norm(x) === norm('沁园春·长沙'))) fails.push('schoolExtra 必须记《沁园春·长沙》为课内拓展');
const sync = Array.isArray(rec.textbookSync) ? rec.textbookSync : [];
const syncNorm = new Set(sync.map((x) => norm(x.title)));
if (!sync.length) fails.push('textbookSync 不能为空');
if (syncNorm.size !== sync.length) fails.push('textbookSync 存在重名或空名');
for (const x of sync) {
  if (!x.title || !x.kind || !x.volume) fails.push('textbookSync 条目字段不全');
  if (reqNorm.has(norm(x.title))) fails.push('textbookSync 与必背考查篇目重叠：' + (x.title || '（空）'));
}
const otherTextbook = Array.isArray(rec.textbookOther) ? rec.textbookOther : [];
const otherTextbookNorm = new Set(otherTextbook.map((x) => norm(x.title)));
if (otherTextbookNorm.size !== otherTextbook.length) fails.push('textbookOther 存在重名或空名');
for (const x of otherTextbook) {
  if (!x.title || !x.kind || !x.volume) fails.push('textbookOther 条目字段不全');
  if (reqNorm.has(norm(x.title))) fails.push('textbookOther 与必背考查篇目重叠：' + (x.title || '（空）'));
}
const bookFramework = rec.bookFramework || {};
if (!bookFramework.title || !Array.isArray(bookFramework.sections) || !bookFramework.sections.length) fails.push('bookFramework 缺少书名或分栏清单');
else for (const s of bookFramework.sections) if (!s.key || !s.name || !s.state) fails.push('bookFramework 分栏字段不全：' + (s.key || '（空）'));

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
if (badTpl.length) fails.push('背诵模板不在必背考查篇目或 schoolExtra 内：' + badTpl.join('、'));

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
  if (typeof format.count === 'number' && format.count !== formatCount) fails.push('format.json count 与 items 长度不一致：' + format.count + '/' + formatCount);
  if (typeof contrast.count === 'number' && contrast.count !== contrastCount) fails.push('contrast.json count 与 rows 长度不一致：' + contrast.count + '/' + contrastCount);
  if (typeof tables.count === 'number' && tables.count !== tableCount) fails.push('tables.json count 与 tables 长度不一致：' + tables.count + '/' + tableCount);
  if (typeof tables.subjectTables === 'number' && tables.subjectTables !== subjectTables) fails.push('tables.json subjectTables 与学科表数不一致：' + tables.subjectTables + '/' + subjectTables);
  if (typeof tables.crossTables === 'number' && typeof tables.count === 'number' && tables.crossTables !== tables.count - subjectTables) fails.push('tables.json crossTables 与总数差不一致：' + tables.crossTables + '/' + (tables.count - subjectTables));
  if (format.sourceSha256 && !/^[0-9a-f]{64}$/.test(format.sourceSha256)) fails.push('format.json 缺少源哈希');
} catch (e) {
  fails.push('考试事实层不可读：' + e.message + '（先跑 node content/scripts/extract-exam.mjs）');
}

for (const f of fails) console.log('FAIL ' + f);
if (bRefs) console.log(`WARN 答题格式来源含人教B版表述 ${bRefs} 条（按A版口径标待核复核，不阻断）`);
console.log(`check-policy：FAIL ${fails.length}`);
if (!fails.length) console.log(`PASS 教材口径：${regionText} · 数学${math.primary} · 语文必背${required.length}篇（文言${wen}/诗词${shi}，古诗词诵读${reciteSection.length}在列）· 工作台已收全文${covered}/${required.length}篇 · 课内拓展${extra.length}篇 · 教材同步${sync.length}篇 · 教材其他${otherTextbook.length}篇 · 事实层：答题格式${formatCount}/考点${contrastCount}/知识表${tableCount}（学科${subjectTables}）`);
process.exit(fails.length ? 1 : 0);