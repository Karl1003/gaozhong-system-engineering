// P-206 考法结构化 v0.2 · 全量旁挂数据正式校验（只读 content/knowledge/exam-structured 与源卡）
// 校验：目录文件集/哈希、schema、825 条与源重建逐字一致、门禁与统计、44 源 hash 未变、E04 真实渲染 825/825 且块≤120/无截断/缺失态正确。
// 全过 exit 0；任一失败打印并 exit 1。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildPayload, serialize, findWorkspace, SUBJECTS, EXPECTED_TOTAL } from './build-exam-structured.mjs';
import * as pipeline from './pipeline-v0.3.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = findWorkspace();
const DIR = path.join(WS, 'content/knowledge/exam-structured');
const THRESHOLD = 120;
const FIELD_ORDER = ['angles', 'steps', 'template', 'pitfalls', 'motherQuestions', 'examples'];
const SLICE_FIELDS = ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples'];
const LABELS = ['考察角度', '解题步骤', '模板', '易错', '母题', '示例'];
const REASON_KEY = { angles: null, steps: 'stepsMissingReason', template: 'stepsMissingReason', pitfalls: 'pitfallsMissingReason', motherQuestions: 'motherQuestionsMissingReason', examples: 'examplesMissingReason' };
const EXPECTED_FILES = ['HX.json', 'SW.json', 'SX.json', 'WL.json', 'YW.json', 'YY.json', 'meta.json', 'schema.v0.2.json', 'unassigned.json'].sort();
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const shaFile = (p) => sha256(fs.readFileSync(p));
const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const isSub = (hay, needle) => { const n = norm(needle); return n.length > 0 && norm(hay).includes(n); };

let pass = 0;
let fail = 0;
const failures = [];
function ok(name, cond, detail = '') {
  if (cond) { pass += 1; return true; }
  fail += 1;
  if (failures.length < 80) failures.push(name + (detail ? ' :: ' + detail : ''));
  return false;
}

function decodeEntities(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}
function textBlocks(html) {
  const s = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '');
  return s.split(/<[^>]+>/).map(decodeEntities).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
function countOccurrences(hay, needle) {
  if (!needle) return 0;
  let n = 0;
  let i = 0;
  while ((i = hay.indexOf(needle, i)) !== -1) { n += 1; i += needle.length; }
  return n;
}
function blockOf(html, field) {
  const re = new RegExp('<section class="em-block" data-field="' + field + '"[\\s\\S]*?</section>');
  const m = re.exec(html);
  return m ? m[0] : '';
}

/* 0. 目录与 schema */
const actualFiles = fs.readdirSync(DIR).filter((f) => !f.startsWith('.')).sort();
ok('目录文件集=9 项（schema+meta+7 学科分片）', JSON.stringify(actualFiles) === JSON.stringify(EXPECTED_FILES), actualFiles.join(','));
const meta = JSON.parse(fs.readFileSync(path.join(DIR, 'meta.json'), 'utf8'));
const schema = JSON.parse(fs.readFileSync(path.join(DIR, 'schema.v0.2.json'), 'utf8'));
ok('schema 标识 v0.2 且正式定稿', schema.schema === 'shouzhong/p206/exam-method/v0.2' && /正式定稿/.test(schema.meta?.status || ''), String(schema.meta?.status));
ok('schema 与 回执/P-206/schema.v0.2.json 逐字节一致', shaFile(path.join(DIR, 'schema.v0.2.json')) === shaFile(path.join(HERE, 'schema.v0.2.json')));
ok('meta.schemaSha256=schema 实算 sha256', meta.schemaSha256 === shaFile(path.join(DIR, 'schema.v0.2.json')));
ok('meta 标识与版本正确', meta.schema === 'shouzhong/p206/exam-structured-manifest/v0.2' && meta.version === '0.2.0' && meta.totalRecords === EXPECTED_TOTAL && meta.threshold === THRESHOLD);

/* 1. 文件哈希 */
for (const f of meta.files) {
  const p = path.join(DIR, f.name);
  const buf = fs.existsSync(p) ? fs.readFileSync(p) : Buffer.alloc(0);
  ok(`文件哈希与字节数：${f.name}`, buf.length === f.bytes && sha256(buf) === f.sha256, `${buf.length}/${f.bytes}`);
}

/* 2. 读入数据 */
const byCode = {};
const records = [];
for (const s of SUBJECTS) {
  const doc = JSON.parse(fs.readFileSync(path.join(DIR, s.code + '.json'), 'utf8'));
  ok(`分片结构：${s.code}`, doc.schema === 'shouzhong/p206/exam-structured/v0.2' && doc.fileKind === 'exam-structured-subject' && doc.subject === s.subject && doc.subjectCode === s.code && doc.recordSchema === 'shouzhong/p206/exam-method/v0.1' && doc.schemaSha256 === meta.schemaSha256, `${doc.subject}/${doc.count}`);
  ok(`分片计数：${s.code}`, doc.count === doc.records.length && Array.isArray(doc.records), `${doc.count}/${doc.records.length}`);
  byCode[s.code] = doc.records;
  records.push(...doc.records);
}
ok('总记录数 825', records.length === EXPECTED_TOTAL, String(records.length));
const ids = records.map((r) => r.id);
const sortedIds = [...ids].sort();
ok('ID 唯一且覆盖 P206-EXAM-0001..0825', new Set(ids).size === EXPECTED_TOTAL && sortedIds.every((id, i) => id === 'P206-EXAM-' + String(i + 1).padStart(4, '0')), `${new Set(ids).size}`);
ok('cardId 唯一 825', new Set(records.map((r) => r.cardId)).size === EXPECTED_TOTAL);
ok('reviewStatus 全为待核', records.every((r) => r.reviewStatus === '待核'));

/* 3. 与源重建逐字一致 + 源哈希未变 */
const built = buildPayload();
const rebuilt = serialize(built.ws, built.records, built.byCode, built.sourceHashes, built.stats);
ok('源哈希 44 文件与 meta 完全一致', JSON.stringify(built.sourceHashes) === JSON.stringify(meta.sourceHashes) && Object.keys(meta.sourceHashes).length === 44, `${Object.keys(meta.sourceHashes).length}`);
ok('meta.sourceHashesUnchanged=true 且 before/after 一致', meta.sourceHashesUnchanged === true);
const byIdSorted = (arr) => [...arr].sort((a, b) => String(a.id).localeCompare(String(b.id)));
ok('全量记录与源重建逐字段完全一致（825/825）', JSON.stringify(byIdSorted(records)) === JSON.stringify(byIdSorted(built.records)));
for (const s of SUBJECTS) {
  ok(`分片与重建字节一致：${s.code}`, JSON.stringify(byCode[s.code]) === JSON.stringify(built.byCode.get(s.code)));
}
for (const f of rebuilt.files) {
  const disk = fs.readFileSync(path.join(DIR, f.name));
  ok(`重建确定性 sha256：${f.name}`, sha256(disk) === sha256(f.buf));
}
ok('meta.stats 与实算完全一致', JSON.stringify(meta.stats) === JSON.stringify(built.stats));
ok('超 120=0 / longSlice=0', meta.stats.over120 === 0 && meta.stats.longSlice === 0 && meta.stats.maxSlice.length === 118);
ok('缺失统计匹配基线 13/99/0/0/192', meta.stats.stepsMissing === 13 && meta.stats.stepsSingle === 99 && meta.stats.pitfallsMissing === 0 && meta.stats.motherMissing === 0 && meta.stats.examplesMissing === 192);

/* 4. 逐条门禁（gaokaoOnly 子串、模板、缺失、长度） */
let gateFail = 0;
let gaokaoSubChecks = 0;
for (const r of records) {
  const ga = r.original?.gaokao ?? '';
  const f = r.fields || {};
  if (!Array.isArray(f.angles) || !f.angles.length) gateFail += 1;
  for (const k of SLICE_FIELDS) {
    for (const s of f[k] || []) {
      gaokaoSubChecks += 2;
      if (!s || typeof s.text !== 'string' || !isSub(ga, s.text)) gateFail += 1;
      if (!s || typeof s.evidence !== 'string' || !isSub(ga, s.evidence)) gateFail += 1;
      if (s?.text && s.text.length > THRESHOLD) gateFail += 1;
      if (s && Object.prototype.hasOwnProperty.call(s, 'longSlice')) gateFail += 1;
    }
  }
  const steps = f.steps || [];
  if (!steps.length) {
    if (f.template !== null) gateFail += 1;
    if (typeof f.stepsMissingReason !== 'string' || f.stepsMissingReason.trim().length < 4) gateFail += 1;
  } else {
    const tp = f.template;
    if (!tp || !Array.isArray(tp.parts) || tp.parts.length !== steps.length || tp.text !== tp.parts.join(' → ')) gateFail += 1;
    else if (tp.parts.some((p, i) => p !== steps[i].text)) gateFail += 1;
    for (const p of tp?.parts || []) { gaokaoSubChecks += 1; if (!isSub(ga, p)) gateFail += 1; }
  }
  if (!(f.pitfalls || []).length && (typeof f.pitfallsMissingReason !== 'string' || f.pitfallsMissingReason.trim().length < 4)) gateFail += 1;
  if (!(f.motherQuestions || []).length && (typeof f.motherQuestionsMissingReason !== 'string' || f.motherQuestionsMissingReason.trim().length < 4)) gateFail += 1;
  if (!(f.examples || []).length && (typeof f.examplesMissingReason !== 'string' || f.examplesMissingReason.trim().length < 4)) gateFail += 1;
  if (ga.length <= 150) gateFail += 1;
}
ok('逐条严格门禁 0 失败（gaokao 逐字子串含 text/evidence/template.parts）', gateFail === 0, `gateFail=${gateFail}`);
ok('gaokaoOnly 子串检查项 = 切片*2+模板part = 17588', gaokaoSubChecks === meta.stats.slices.total * 2 + meta.stats.templateParts, `${gaokaoSubChecks}/${meta.stats.slices.total * 2 + meta.stats.templateParts}`);

/* 5. E04 真实渲染 825 条 */
const rendererMod = await import(pathToFileURL(path.join(HERE, 'e04/render-exam-method.js')).href);
const renderExamMethod = rendererMod.renderExamMethod || rendererMod.default?.renderExamMethod;
const escapeHtml = rendererMod.escapeHtml;
ok('E04 renderer 可 import 且阈值=120', typeof renderExamMethod === 'function' && rendererMod.BLOCK_TEXT_THRESHOLD === 120);
let renderSuccess = 0;
let renderErrors = 0;
let structureFail = 0;
let missingTotal = 0;
let missingExpected = 0;
let missingBlockFail = 0;
let textBlockTotal = 0;
let maxBlock = 0;
let overThresholdBlocks = 0;
let sliceMissingInHtml = 0;
let templateFail = 0;
for (const r of records) {
  let html = '';
  try { html = renderExamMethod(r); } catch { renderErrors += 1; continue; }
  if (typeof html !== 'string' || !html.includes('<article')) { renderErrors += 1; continue; }
  renderSuccess += 1;
  const fields = r.fields || {};
  const order = [...html.matchAll(/<section class="em-block" data-field="([^"]+)"/g)].map((m) => m[1]);
  const structOk = order.join(',') === FIELD_ORDER.join(',') && LABELS.every((l) => html.includes('>' + l + '<')) && html.includes('data-schema="' + r.schema + '"');
  if (!structOk) structureFail += 1;
  const blocks = textBlocks(html);
  textBlockTotal += blocks.length;
  for (const b of blocks) { if (b.length > maxBlock) maxBlock = b.length; if (b.length > 120) overThresholdBlocks += 1; }
  let expMissing = 0;
  for (const field of FIELD_ORDER) {
    const empty = field === 'template'
      ? (!fields.template || !Array.isArray(fields.template.parts) || !fields.template.parts.length || !(fields.steps || []).length)
      : !(fields[field] || []).length;
    if (!empty) continue;
    expMissing += 1;
    const block = blockOf(html, field);
    const rk = REASON_KEY[field];
    const reason = rk ? String(fields[rk] ?? '') : '';
    let okMiss = block.includes('data-missing="1"') && block.includes('data-missing-field="' + field + '"');
    if (rk) okMiss = okMiss && block.includes('data-missing-source="' + rk + '"') && (!reason || block.includes(escapeHtml(reason)));
    else okMiss = okMiss && block.includes('不得补写');
    if (field === 'template') okMiss = okMiss && block.includes('随解题步骤缺失');
    if (!okMiss) missingBlockFail += 1;
  }
  const actualMissing = countOccurrences(html, 'data-missing="1"');
  missingExpected += expMissing;
  missingTotal += actualMissing;
  if (actualMissing !== expMissing) structureFail += 1;
  for (const field of SLICE_FIELDS) {
    const block = blockOf(html, field);
    for (const s of fields[field] || []) {
      if (typeof s.text !== 'string' || !block.includes(escapeHtml(s.text))) sliceMissingInHtml += 1;
    }
  }
  const tp = fields.template;
  if (tp && Array.isArray(tp.parts) && tp.parts.length) {
    const tb = blockOf(html, 'template');
    if (!tb.includes('data-template-parts="' + tp.parts.length + '"') || tp.parts.some((p) => !tb.includes(escapeHtml(p)))) templateFail += 1;
  }
}
ok('E04 渲染成功 825/825 且 0 异常', renderSuccess === 825 && renderErrors === 0, `${renderSuccess}/${renderErrors}`);
ok('E04 六字段结构/顺序/标签正确 825/825', structureFail === 0, `structureFail=${structureFail}`);
ok('E04 渲染文本块总数 40293', textBlockTotal === 40293, String(textBlockTotal));
ok('E04 全部渲染块≤120（无超阈值块）', overThresholdBlocks === 0 && maxBlock === 118, `max=${maxBlock}, over=${overThresholdBlocks}`);
ok('E04 缺失占位 218 次（期望=实际=218，占位块校验 0 失败）', missingTotal === 218 && missingExpected === 218 && missingBlockFail === 0, `${missingTotal}/${missingExpected}/fail=${missingBlockFail}`);
ok('E04 切片文本完整渲染无截断（缺项 0）', sliceMissingInHtml === 0, String(sliceMissingInHtml));
ok('E04 模板 parts 完整渲染（异常 0）', templateFail === 0, String(templateFail));

if (fail) {
  console.error(`check-exam-structured: FAIL（通过 ${pass} / 共 ${pass + fail}，失败 ${fail}）`);
  for (const f of failures) console.error('- ' + f);
  process.exit(1);
}
console.log(`check-exam-structured: PASS（通过 ${pass} / 共 ${pass}，失败 0）`);
console.log(`records=825 subjects=${meta.files.map((f) => f.subjectCode + ':' + f.count).join(' ')}`);
console.log(`内容统计：slices=${meta.stats.slices.total} templateParts=${meta.stats.templateParts} maxSlice=${meta.stats.maxSlice.length} over120=0 longSlice=0 stepsMissing=13 examplesMissing=192`);
console.log(`E04 渲染：825/825 文本块=${textBlockTotal} 最大块=${maxBlock} 超阈值块=0 缺失占位=${missingTotal}`);
console.log(`sha256: schema=${meta.schemaSha256} meta=${shaFile(path.join(DIR, 'meta.json'))}`);