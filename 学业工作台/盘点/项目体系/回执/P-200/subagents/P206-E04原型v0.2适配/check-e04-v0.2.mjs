#!/usr/bin/env node
/* check-e04-v0.2.mjs · P-206 E04 原型切到 v0.2 候选的适配只读校验（P-200 子智能体草案）
 * 只读 import 原 prototype/render-exam-method.js（不复制、不改原文件），对正式候选包 pilot-100.v0.2.draft.json
 * 全部 100 条真实渲染/分块校验：字段顺序、每片≤120、无截断、缺失字段占位/降级文案、evidence 原文逐字子串。
 * 不写任何文件；全过 exit 0，失败 exit 1。可选环境变量覆盖路径（正式窗落位后按需）：
 *   P206_RENDERER_PATH / P206_V02_PILOT_PATH / P206_SCHEMA_V02_PATH / P206_CSS_PATH / P206_V01_PILOT_PATH
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SUBAGENTS = path.resolve(HERE, '..');
const PROTO_DIR = path.join(SUBAGENTS, 'P206-E04前端分块原型');
const FORMAL_DIR = path.join(SUBAGENTS, 'P206正式第一棒候选包');
const V01_DIR = path.join(SUBAGENTS, 'P206首棒-100卡试点');
const RENDERER_PATH = process.env.P206_RENDERER_PATH || path.join(PROTO_DIR, 'render-exam-method.js');
const CSS_PATH = process.env.P206_CSS_PATH || path.join(PROTO_DIR, 'exam-method.css');
const PILOT_PATH = process.env.P206_V02_PILOT_PATH || path.join(FORMAL_DIR, 'pilot-100.v0.2.draft.json');
const SCHEMA_PATH = process.env.P206_SCHEMA_V02_PATH || path.join(FORMAL_DIR, 'schema.v0.2.draft.json');
const V01_PILOT_PATH = process.env.P206_V01_PILOT_PATH || path.join(V01_DIR, 'pilot-100.draft.json');

let pass = 0;
const failures = [];
function check(name, cond, detail) {
  if (cond) { pass += 1; return true; }
  failures.push(name + (detail ? ' — ' + detail : ''));
  return false;
}
const read = (p) => fs.readFileSync(p, 'utf8');
const exists = (p) => fs.existsSync(p);

for (const [label, p] of [['原 render-exam-method.js', RENDERER_PATH], ['v0.2 pilot', PILOT_PATH], ['schema.v0.2', SCHEMA_PATH], ['原 exam-method.css', CSS_PATH]]) {
  check('只读输入存在：' + label, exists(p), p);
}
const mod = await import(pathToFileURL(RENDERER_PATH).href);
const R = mod.default || mod;
const renderExamMethod = mod.renderExamMethod || R.renderExamMethod;
check('原 render-exam-method.js 可直接被 Node import 且导出 renderExamMethod', typeof renderExamMethod === 'function');
check('renderer 导出六字段顺序与标签', Array.isArray(R.FIELD_ORDER) && R.FIELD_ORDER.join(',') === 'angles,steps,template,pitfalls,motherQuestions,examples' && R.LABELS && R.LABELS.angles === '考察角度' && R.LABELS.steps === '解题步骤' && R.LABELS.template === '模板' && R.LABELS.pitfalls === '易错' && R.LABELS.motherQuestions === '母题' && R.LABELS.examples === '示例');
check('renderer 的 E05 阈值常量为 120 字', R.BLOCK_TEXT_THRESHOLD === 120, String(R.BLOCK_TEXT_THRESHOLD));
check('renderer 自报 SCHEMA 仍为 v0.1（与记录内 schema 字段沿用 v0.1 一致）', R.SCHEMA === 'shouzhong/p206/exam-method/v0.1', String(R.SCHEMA));

const pilot = JSON.parse(read(PILOT_PATH));
const schemaV02 = JSON.parse(read(SCHEMA_PATH));
const items = Array.isArray(pilot.items) ? pilot.items : [];
check('v0.2 pilot 有 100 条', items.length === 100, String(items.length));
check('v0.2 pilot 顶层 schema 沿用 record v0.1', pilot.schema === 'shouzhong/p206/exam-method/v0.1', String(pilot.schema));
check('v0.2 pilot meta 指向 schemaId=v0.2 / recordSchema=v0.1 / threshold=120', pilot.meta && pilot.meta.schemaId === 'shouzhong/p206/exam-method/v0.2' && pilot.meta.recordSchema === 'shouzhong/p206/exam-method/v0.1' && pilot.meta.threshold === 120, JSON.stringify(pilot.meta && { schemaId: pilot.meta.schemaId, recordSchema: pilot.meta.recordSchema, threshold: pilot.meta.threshold }));
check('schema.v0.2 文件标识 v0.2、record.props.schema.const 仍 v0.1、含 longSlice + threshold 120 门禁', schemaV02.schema === 'shouzhong/p206/exam-method/v0.2' && schemaV02.record && schemaV02.record.props && schemaV02.record.props.schema && schemaV02.record.props.schema.const === 'shouzhong/p206/exam-method/v0.1' && schemaV02.fields.slice.props.longSlice && schemaV02.fields.longSliceRule.threshold === 120, JSON.stringify({ schema: schemaV02.schema, const: schemaV02.record && schemaV02.record.props && schemaV02.record.props.schema && schemaV02.record.props.schema.const }));
check('100 条 record.schema 全部为 v0.1、reviewStatus 全部为「待核」', items.every((r) => r.schema === 'shouzhong/p206/exam-method/v0.1') && items.every((r) => r.reviewStatus === '待核'));

if (exists(V01_PILOT_PATH)) {
  const v01 = JSON.parse(read(V01_PILOT_PATH));
  const v01Items = Array.isArray(v01.items) ? v01.items : [];
  check('v0.2 pilot items 与 v0.1 pilot items 逐字段 0 差异（100/100）', v01Items.length === 100 && isDeepStrictEqual(v01Items, items), `v01=${v01Items.length}, v02=${items.length}`);
} else {
  check('v0.1 pilot 基线存在以便核对 0 差异', false, V01_PILOT_PATH);
}

const LABELS = ['考察角度', '解题步骤', '模板', '易错', '母题', '示例'];
const FIELDS = ['angles', 'steps', 'template', 'pitfalls', 'motherQuestions', 'examples'];
const SLICE_FIELDS = ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples'];
const REASON_KEY = { angles: null, steps: 'stepsMissingReason', template: 'stepsMissingReason', pitfalls: 'pitfallsMissingReason', motherQuestions: 'motherQuestionsMissingReason', examples: 'examplesMissingReason' };
const REASON_REQUIRED = ['steps', 'pitfalls', 'motherQuestions', 'examples'];
const escapeHtml = R.escapeHtml;
const THRESHOLD = R.BLOCK_TEXT_THRESHOLD;

function decodeEntities(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}
function textBlocks(html) {
  const s = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '');
  return s.split(/<[^>]+>/).map(decodeEntities).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
function maxBlock(html) {
  const blocks = textBlocks(html);
  let max = 0, where = '';
  for (const b of blocks) { if (b.length > max) { max = b.length; where = b.slice(0, 40); } }
  return { max, where, count: blocks.length };
}
function blockOf(html, field) {
  const re = new RegExp('<section class="em-block" data-field="' + field + '"[\\s\\S]*?</section>');
  const m = re.exec(html);
  return m ? m[0] : '';
}
function countOccurrences(hay, needle) {
  if (!needle) return 0;
  let n = 0, i = 0;
  while ((i = hay.indexOf(needle, i)) !== -1) { n += 1; i += needle.length; }
  return n;
}
function sliceTexts(rec, field) {
  return (rec.fields && Array.isArray(rec.fields[field]) ? rec.fields[field] : []).map((it) => (it && typeof it === 'object' ? it.text : it));
}
function isEmptyField(rec, field) {
  const f = rec.fields || {};
  if (field === 'template') return !f.template || !Array.isArray(f.template.parts) || f.template.parts.length === 0 || !Array.isArray(f.steps) || f.steps.length === 0;
  return !Array.isArray(f[field]) || f[field].length === 0;
}
function reasonOf(rec, field) {
  const key = REASON_KEY[field];
  const val = key ? (rec.fields || {})[key] : '';
  return typeof val === 'string' ? val.trim() : '';
}

/* ===== 全局统计 ===== */
let recordPass = 0;
let sliceTotal = 0;
let partTotal = 0;
let maxSlice = { len: 0, id: '', field: '' };
let maxPart = { len: 0, id: '', idx: -1 };
let overSlice = 0;
let overRenderedBlock = 0;
let globalMax = { max: 0, where: '', record: '' };
let evidenceChecked = 0;
let evidenceBad = [];
let longSliceCount = 0;
let emptyReasonCases = 0;
let stepsMissingCases = 0;
let templateNullCases = 0;
let templatesAnomaly = 0;
let renderedItemsTotal = 0;
const subjectSet = new Set();
const perFieldSliceCount = { angles: 0, steps: 0, pitfalls: 0, motherQuestions: 0, examples: 0 };

for (const rec of items) {
  const before = failures.length;
  const id = rec.id;
  subjectSet.add(rec.subject);
  const html = renderExamMethod(rec);
  const fields = rec.fields || {};
  const orig = rec.original && typeof rec.original.gaokao === 'string' ? rec.original.gaokao : '';

  /* 1. 六字段块齐全/顺序/标签/data 属性 */
  const blockFields = [...html.matchAll(/<section class="em-block" data-field="([^"]+)"/g)].map((m) => m[1]);
  const orderAttr = /data-field-order="([^"]+)"/.exec(html);
  const schemaAttr = /data-schema="([^"]*)"/.exec(html);
  const statusAttrs = [...html.matchAll(/data-review-status="([^"]*)"/g)].map((m) => decodeEntities(m[1]));
  const labelsOk = LABELS.every((lb) => html.includes('>' + lb + '<'));
  check('v0.2 渲染六字段块齐全且顺序固定 angles→steps→template→pitfalls→motherQuestions→examples：' + id,
    blockFields.length === 6 && blockFields.join(',') === FIELDS.join(',') && orderAttr && orderAttr[1] === FIELDS.join(',') && labelsOk,
    JSON.stringify({ blockFields, orderAttr: orderAttr && orderAttr[1], labelsOk }));
  check('v0.2 渲染保留 record 标识/schema=v0.1/reviewStatus=待核 可见标识：' + id,
    schemaAttr && schemaAttr[1] === rec.schema && html.includes('data-pilot-id="' + escapeHtml(rec.id) + '"') && html.includes('data-card-id="' + escapeHtml(rec.cardId) + '"') && statusAttrs.length >= 2 && statusAttrs.every((s) => s === '待核') && html.includes('>待核<'),
    JSON.stringify({ schemaAttr: schemaAttr && schemaAttr[1], recSchema: rec.schema, statusAttrs }));

  /* 2. 非模板字段：逐片完整渲染、计数、无截断、空字段占位 */
  let slicesOk = true;
  const sliceReason = [];
  let renderedSliceCount = 0;
  let expectedSliceCount = 0;
  for (const field of SLICE_FIELDS) {
    const block = blockOf(html, field);
    if (!block) { slicesOk = false; sliceReason.push(field + ':缺块'); continue; }
    if (isEmptyField(rec, field)) {
      const reason = reasonOf(rec, field);
      const missOk = block.includes('data-missing="1"') && block.includes('data-missing-field="' + field + '"') && (reason ? block.includes(escapeHtml(reason)) : block.includes('不得补写'));
      if (!missOk) { slicesOk = false; sliceReason.push(field + ':缺失占位不符'); }
      if (REASON_REQUIRED.includes(field)) {
        emptyReasonCases += 1;
        check('v0.2 空字段走缺失态并显示 schema reason：' + id + ' / ' + field, !!reason && reason.length >= 4 && block.includes(escapeHtml(reason)) && block.includes('data-missing-source="' + REASON_KEY[field] + '"'), reason || '缺 reason');
      }
      continue;
    }
    const texts = sliceTexts(rec, field);
    expectedSliceCount += texts.length;
    const liCount = countOccurrences(block, '<li class="em-item ');
    renderedSliceCount += liCount;
    if (liCount !== texts.length) { slicesOk = false; sliceReason.push(`${field}:li=${liCount}≠${texts.length}`); }
    if (block.includes('data-missing="1"')) { slicesOk = false; sliceReason.push(field + ':非空却缺失占位'); }
    for (const text of texts) {
      const esc = escapeHtml(text);
      if (!block.includes(esc)) { slicesOk = false; sliceReason.push(field + ':未完整渲染文本'); break; }
    }
  }
  renderedItemsTotal += renderedSliceCount;
  check('v0.2 非模板切片逐片完整渲染/无截断（' + renderedSliceCount + ' 片）：' + id, slicesOk && renderedSliceCount === expectedSliceCount, sliceReason.join('；'));

  /* 3. 模板分支：有步骤对象/parts 完整；无步骤 null + stepsMissingReason 降级占位 */
  const tplBlock = blockOf(html, 'template');
  let tplOk = true;
  let tplNote = '';
  if (isEmptyField(rec, 'template')) {
    const reason = reasonOf(rec, 'steps');
    templateNullCases += 1;
    stepsMissingCases += 1;
    const ok = fields.template === null && tplBlock.includes('data-missing="1"') && tplBlock.includes('data-missing-field="template"') && !!reason && tplBlock.includes(escapeHtml(reason)) && tplBlock.includes('随解题步骤缺失');
    if (!ok) { tplOk = false; tplNote = 'template 空但缺占位/reason'; }
    check('v0.2 steps 为空时 template=null 并走 stepsMissingReason 降级占位：' + id, ok, JSON.stringify({ template: fields.template, reason: reason.slice(0, 30) }));
  } else {
    const parts = fields.template && Array.isArray(fields.template.parts) ? fields.template.parts : [];
    partTotal += parts.length;
    const liCount = countOccurrences(tplBlock, '<li class="em-flow-step"');
    const partsOk = parts.length >= 1 && liCount === parts.length && tplBlock.includes('data-template-parts="' + parts.length + '"') && parts.every((p) => tplBlock.includes(escapeHtml(p))) && !tplBlock.includes('data-missing="1"');
    const shapeOk = Array.isArray(fields.steps) && fields.steps.length === parts.length && fields.steps.every((s, i) => (s && s.text) === parts[i]) && fields.template.text === parts.join(' → ');
    if (!partsOk || !shapeOk) { tplOk = false; tplNote = JSON.stringify({ liCount, parts: parts.length, partsOk, shapeOk }); templatesAnomaly += 1; }
    for (let i = 0; i < parts.length; i += 1) {
      const len = String(parts[i]).length;
      if (len > maxPart.len) maxPart = { len, id, idx: i };
      if (len > THRESHOLD) overSlice += 1;
      evidenceChecked += 1;
      if (!orig.includes(String(parts[i]))) { evidenceBad.push(`${id} template.parts[${i}] 非 original.gaokao 子串`); }
    }
    check('v0.2 模板 parts 逐段完整渲染且无截断/形状一致（' + parts.length + ' 段）：' + id, tplOk, tplNote);
  }

  /* 4. 每片≤120 + 切片/hover evidence 原文逐字子串 */
  let sliceLenOk = true;
  let evOk = true;
  const lenBad = [];
  for (const field of SLICE_FIELDS) {
    for (const it of (fields[field] || [])) {
      const text = it && typeof it === 'object' ? it.text : it;
      const evidence = it && typeof it === 'object' ? it.evidence : undefined;
      sliceTotal += 1;
      perFieldSliceCount[field] = (perFieldSliceCount[field] || 0) + 1;
      const len = String(text === undefined ? '' : text).length;
      if (len > maxSlice.len) maxSlice = { len, id, field };
      if (it && it.longSlice === true) longSliceCount += 1;
      if (len > THRESHOLD || (it && it.longSlice === true && len <= THRESHOLD)) { sliceLenOk = false; overSlice += 1; lenBad.push(`${field}:${len}${it && it.longSlice ? ':longSlice' : ''}`); }
      evidenceChecked += 1;
      const textOk = typeof text === 'string' && text.length >= 2 && orig.includes(text);
      const evStrOk = typeof evidence === 'string' && evidence.length >= 2 && orig.includes(evidence) && evidence.includes(text);
      if (!textOk || !evStrOk) { evOk = false; if (evidenceBad.length < 8) evidenceBad.push(`${id}/${field}: textOk=${textOk} evOk=${evStrOk}`); }
    }
  }
  check('v0.2 每片长度 ≤' + THRESHOLD + ' 且 longSlice 门禁一致：' + id, sliceLenOk, lenBad.join(','));
  check('v0.2 每个切片/证据均为 original.gaokao 原文逐字子串：' + id, evOk, evidenceBad.slice(0, 2).join('；'));

  /* 5. 渲染后单块文本 ≤120（E05 大段文字回归） */
  const mb = maxBlock(html);
  if (mb.max > THRESHOLD) { overRenderedBlock += 1; }
  if (mb.max > globalMax.max) globalMax = { max: mb.max, where: mb.where, record: id };
  check('v0.2 E05 渲染单块文本 ≤' + THRESHOLD + ' 字：' + id, mb.max <= THRESHOLD, '最大 ' + mb.max + ' 字：' + mb.where);

  if (failures.length === before) recordPass += 1;
}

check('v0.2 全量 100 条逐条渲染断言通过 100/100', recordPass === 100, String(recordPass));
check('v0.2 全量无超 120 切片/part（超阈值计数=0，longSlice=0）', overSlice === 0 && longSliceCount === 0, `overSlice=${overSlice}, longSlice=${longSliceCount}`);
check('v0.2 E05 全量 100 条渲染无超阈值单块文本', overRenderedBlock === 0, String(overRenderedBlock));
check('v0.2 原文子串校验记录数 >0 且无坏项', evidenceChecked > 0 && evidenceBad.length === 0, `checked=${evidenceChecked}, bad=${evidenceBad.length}`);
check('v0.2 切片/模板总数与正式基线一致（切片 953 / parts 209）', sliceTotal === 953 && partTotal === 209, `slice=${sliceTotal}, parts=${partTotal}`);
check('v0.2 无模板异常（步骤/模板/parts 全部一致）', templatesAnomaly === 0, String(templatesAnomaly));
check('v0.2 缺失字段 reason 用例全部占位（steps 5 + examples 22 = 27）', emptyReasonCases === 27 && stepsMissingCases === 5 && templateNullCases === 5, `reason=${emptyReasonCases}, stepsMissing=${stepsMissingCases}, templateNull=${templateNullCases}`);
check('v0.2 学科覆盖六科 + 未分科（pilot 分布）', ['语文', '数学', '英语', '物理', '化学', '生物'].every((s) => subjectSet.has(s)), [...subjectSet].join('、'));

/* ===== 边界分支单测（内存拷贝，不改 pilot/原文件）：缺失态/降级文案 ===== */
const base = items.find((r) => r.id === 'P206-EXAM-0001') || items[0];
const existingReason = (items.find((r) => reasonOf(r, 'examples')) || {}).fields?.examplesMissingReason || '原文无示例片段（不得补写）';
{
  const c1 = JSON.parse(JSON.stringify(base));
  c1.fields.pitfalls = [];
  c1.fields.pitfallsMissingReason = existingReason;
  const h1 = renderExamMethod(c1);
  check('边界分支：pitfalls=[] + pitfallsMissingReason → 显示占位与 reason，不空白', blockOf(h1, 'pitfalls').includes('data-missing="1"') && blockOf(h1, 'pitfalls').includes('data-missing-source="pitfallsMissingReason"') && blockOf(h1, 'pitfalls').includes(escapeHtml(existingReason)));
  const c2 = JSON.parse(JSON.stringify(base));
  c2.fields.motherQuestions = [];
  c2.fields.motherQuestionsMissingReason = existingReason;
  const h2 = renderExamMethod(c2);
  check('边界分支：motherQuestions=[] + motherQuestionsMissingReason → 显示占位与 reason', blockOf(h2, 'motherQuestions').includes('data-missing="1"') && blockOf(h2, 'motherQuestions').includes('data-missing-source="motherQuestionsMissingReason"') && blockOf(h2, 'motherQuestions').includes(escapeHtml(existingReason)));
  const c3 = JSON.parse(JSON.stringify(base));
  c3.fields.angles = [];
  const h3 = renderExamMethod(c3);
  check('边界分支：angles=[]（schema 无 *MissingReason）→ 降级占位「不得补写」，不空白', blockOf(h3, 'angles').includes('data-missing="1"') && blockOf(h3, 'angles').includes('data-missing-field="angles"') && blockOf(h3, 'angles').includes('不得补写'));
  const c4 = JSON.parse(JSON.stringify(base));
  c4.fields.steps = [];
  c4.fields.template = null;
  c4.fields.stepsMissingReason = existingReason;
  const h4 = renderExamMethod(c4);
  check('边界分支：steps=[] / template=null + stepsMissingReason → steps 与 template 双占位并显示同一 reason', blockOf(h4, 'steps').includes(escapeHtml(existingReason)) && blockOf(h4, 'template').includes(escapeHtml(existingReason)) && blockOf(h4, 'template').includes('随解题步骤缺失') && h4.includes('data-missing-field="template"'));
}

/* ===== 样式/圆角基线（只读原 exam-method.css，证明未改样式即可复用） ===== */
const css = read(CSS_PATH);
check('原 CSS 外圆角 28px / 内边距 17px 基线存在', /--em-r-outer:\s*28px/.test(css) && /--em-card-pad:\s*17px/.test(css));
check('原 CSS 同心圆角公式：内圆角 = max(0, outer − bw − pad)', /--em-r-inner:\s*max\(0px,\s*calc\(var\(--em-r-outer\)\s*-\s*var\(--em-bw\)\s*-\s*var\(--em-card-pad\)\)\)/.test(css));
check('原 CSS 嵌套条目圆角按公式取 0：max(0, inner − block-bw − block-pad)', /--em-r-item:\s*max\(0px,\s*calc\(var\(--em-r-inner\)\s*-\s*var\(--em-block-bw\)\s*-\s*var\(--em-block-pad\)\)\)/.test(css));
check('原 CSS 使用宿主令牌 var(--line/--tx/--panel/--acc) 或内置回退', /var\(--line,/.test(css) && /var\(--tx,/.test(css) && /var\(--panel,/.test(css) && /var\(--acc,/.test(css));
check('同心圆角算术：28 − 1 − 17 = 10；10 − 1 − 12 < 0 → 0', (28 - 1 - 17) === 10 && Math.max(0, 10 - 1 - 12) === 0);

/* ===== 汇总输出 ===== */
const total = pass + failures.length;
console.log('check-e04-v0.2（只读）：原 render-exam-method.js × P-206 正式候选 pilot-100.v0.2.draft.json');
console.log('输入：renderer=' + RENDERER_PATH);
console.log('输入：pilot=' + PILOT_PATH);
console.log('渲染器可直接 import（无需复制/改写）：' + (typeof renderExamMethod === 'function') + '；记录 schema=' + (pilot.schema || '') + '；pilot.meta.schemaId=' + (pilot.meta && pilot.meta.schemaId) + '；阈值=' + THRESHOLD);
console.log('全量：' + items.length + ' 条；逐条通过 ' + recordPass + '/' + items.length + '；切片总数 ' + sliceTotal + '（' + JSON.stringify(perFieldSliceCount) + '）；模板 parts 总数 ' + partTotal);
console.log('长度：最大切片 ' + maxSlice.len + ' 字（' + maxSlice.id + '/' + maxSlice.field + '）；最大模板 part ' + maxPart.len + ' 字（' + maxPart.id + '#part' + (maxPart.idx + 1) + '）；超 120 切片=' + overSlice + '；longSlice=' + longSliceCount + '；渲染最大单块 ' + globalMax.max + ' 字（' + globalMax.record + '：' + globalMax.where + '）；超阈值单块=' + overRenderedBlock);
console.log('缺失统一占位：空字段 reason 用例=' + emptyReasonCases + '；stepsMissing=' + stepsMissingCases + '；template=null=' + templateNullCases + '；模板异常=' + templatesAnomaly + '；evidence/原文子串检查=' + evidenceChecked + ' 项，坏项=' + evidenceBad.length);
if (failures.length) {
  console.error('FAIL 项（' + failures.length + '）：');
  for (const f of failures) console.error(' - ' + f);
  console.log('check-e04-v0.2: FAIL（通过 ' + pass + ' / 共 ' + total + '；失败 ' + failures.length + '）');
  process.exit(1);
}
console.log('check-e04-v0.2: PASS（通过 ' + pass + ' / 共 ' + total + '；100/100 条）');
process.exit(0);