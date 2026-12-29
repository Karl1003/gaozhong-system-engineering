#!/usr/bin/env node
/* check-e04-v0.2-825.mjs · P-206 全量 825 条 v0.2 渲染预演（P-200 子智能体草案，只读）
 * 只读：build-formal-candidate.mjs 的 findWorkspace/resolvePaths/loadPipeline → pipeline-v0.2.mjs 的
 *       listPopulation/buildRecord/validateFields/hashSourceFiles + 原原型 render-exam-method.js。
 * 内存生成 825 条 v0.2 记录，不落全量数据文件、不写 content；仅写本目录 e04-v0.2-825-report.json。
 * 校验：825/825 渲染成功（errors=0）、六字段结构/顺序、全部渲染单块≤120、无截断、原文逐字子串、
 *       缺失态与降级文案（stepsMissing=13、examplesMissing=192、pitfallsMissing=0、motherMissing=0、longSlice=0）、
 *       44 源文件 sha256 前后未变并与 pilot 基线一致。全过 exit 0，否则 exit 1。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SUBAGENTS = path.resolve(HERE, '..');
const PROTO_DIR = path.join(SUBAGENTS, 'P206-E04前端分块原型');
const FORMAL_DIR = path.join(SUBAGENTS, 'P206正式第一棒候选包');
const RENDERER_PATH = process.env.P206_RENDERER_PATH || path.join(PROTO_DIR, 'render-exam-method.js');
const FORMAL_BUILD_PATH = path.join(FORMAL_DIR, 'build-formal-candidate.mjs');
const PILOT_V02_PATH = path.join(FORMAL_DIR, 'pilot-100.v0.2.draft.json');
const REPORT_PATH = path.join(HERE, 'e04-v0.2-825-report.json');
const THRESHOLD_EXPECTED = 120;

const FIELD_ORDER = ['angles', 'steps', 'template', 'pitfalls', 'motherQuestions', 'examples'];
const SLICE_FIELDS = ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples'];
const LABELS = ['考察角度', '解题步骤', '模板', '易错', '母题', '示例'];
const REASON_KEY = { angles: null, steps: 'stepsMissingReason', template: 'stepsMissingReason', pitfalls: 'pitfallsMissingReason', motherQuestions: 'motherQuestionsMissingReason', examples: 'examplesMissingReason' };
const REASON_REQUIRED = ['steps', 'pitfalls', 'motherQuestions', 'examples'];

const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const sha256Text = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

let pass = 0;
let failCount = 0;
const failures = [];
function check(name, cond, detail) {
  if (cond) { pass += 1; return true; }
  failCount += 1;
  if (failures.length < 80) failures.push(name + (detail ? ' — ' + detail : ''));
  return false;
}

function decodeEntities(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}
function textBlocks(html) {
  const s = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '');
  return s.split(/<[^>]+>/).map(decodeEntities).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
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
function isEmptyField(rec, field) {
  const f = rec.fields || {};
  if (field === 'template') {
    return !f.template || !Array.isArray(f.template.parts) || f.template.parts.length === 0 || !Array.isArray(f.steps) || f.steps.length === 0;
  }
  return !Array.isArray(f[field]) || f[field].length === 0;
}
function reasonOf(rec, field) {
  const key = REASON_KEY[field];
  const val = key ? (rec.fields || {})[key] : '';
  return typeof val === 'string' ? val.trim() : '';
}

/* ===== 只读加载 ===== */
for (const [label, p] of [['原 render-exam-method.js', RENDERER_PATH], ['build-formal-candidate.mjs', FORMAL_BUILD_PATH], ['pilot-100.v0.2.draft.json', PILOT_V02_PATH]]) {
  check('只读输入存在：' + label, fs.existsSync(p), p);
}
const builder = await import(pathToFileURL(FORMAL_BUILD_PATH).href);
const mod = await import(pathToFileURL(RENDERER_PATH).href);
const R = mod.default || mod;
const renderExamMethod = mod.renderExamMethod || R.renderExamMethod;
check('原 renderer 可被 Node import 且导出 renderExamMethod', typeof renderExamMethod === 'function');
check('renderer E05 阈值常量为 120 字', R.BLOCK_TEXT_THRESHOLD === THRESHOLD_EXPECTED, String(R.BLOCK_TEXT_THRESHOLD));
check('renderer 六字段顺序与标签常量一致', Array.isArray(R.FIELD_ORDER) && R.FIELD_ORDER.join(',') === FIELD_ORDER.join(',') && LABELS.every((l) => Object.values(R.LABELS || {}).includes(l)));
const THRESHOLD = R.BLOCK_TEXT_THRESHOLD;

const ws = builder.findWorkspace(FORMAL_DIR);
const paths = builder.resolvePaths({ ws });
const pipeline = await builder.loadPipeline(paths.pipeline);
const pilotV02 = JSON.parse(fs.readFileSync(PILOT_V02_PATH, 'utf8'));
check('pipeline-v0.2 导出函数齐全（listPopulation/buildRecord/validateFields/hashSourceFiles）', ['listPopulation', 'buildRecord', 'validateFields', 'hashSourceFiles'].every((k) => typeof pipeline[k] === 'function'));

/* ===== 源文件 44 个 sha256 前快照（含与 pilot 基线比对） ===== */
const sourceBefore = pipeline.hashSourceFiles(ws);
const sourceKeys = Object.keys(sourceBefore).sort();
const sourceCount = sourceKeys.length;
const pilotBefore = pilotV02.meta && pilotV02.meta.sourceHashesBefore ? pilotV02.meta.sourceHashesBefore : {};
const pilotAfter = pilotV02.meta && pilotV02.meta.sourceHashesAfter ? pilotV02.meta.sourceHashesAfter : {};
const pilotMatchedBefore = sourceKeys.filter((k) => pilotBefore[k] && pilotBefore[k].sha256 === sourceBefore[k].sha256 && pilotBefore[k].bytes === sourceBefore[k].bytes).length;
check('源文件扫描数量为 44（43 boards + unassigned）', sourceCount === 44, String(sourceCount));
check('源文件前快照与 pilot-100 基线 44/44 哈希一致', pilotMatchedBefore === 44 && Object.keys(pilotBefore).length === 44, `matched=${pilotMatchedBefore}, baseline=${Object.keys(pilotBefore).length}`);

/* ===== 内存生成 825 条 v0.2 记录（不写全量数据文件） ===== */
const population = pipeline.listPopulation(ws);
check('全量 population 为 825 条（gsrc.gaokao.length>150）', Array.isArray(population) && population.length === 825, String(population && population.length));

const records = [];
let buildErrors = 0;
for (let i = 0; i < population.length; i += 1) {
  const hit = population[i];
  try {
    records.push(pipeline.buildRecord(i + 1, hit, pipeline.LONG_SLICE_THRESHOLD));
  } catch (err) {
    buildErrors += 1;
    if (failures.length < 80) failures.push('buildRecord 异常 slot=' + (i + 1) + ' — ' + String(err && err.message || err));
  }
}
check('内存构建 825 条 v0.2 记录无异常', buildErrors === 0 && records.length === 825, `built=${records.length}, errors=${buildErrors}`);

/* ===== 逐条真实渲染与校验 ===== */
const stats = {
  records: records.length,
  renderSuccess: 0,
  renderErrors: 0,
  recordPass: 0,
  recordFail: 0,
  stepsMissing: 0,
  templateNull: 0,
  examplesMissing: 0,
  pitfallsMissing: 0,
  motherMissing: 0,
  anglesMissing: 0,
  stepsSingle: 0,
  noKeyStepPhrase: 0,
  noCommonPitfallPhrase: 0,
  noQuote: 0,
  longSliceCount: 0,
  templateAnomalies: 0,
  validateFieldsFails: 0,
  originalMismatch: 0,
  evidenceBad: 0,
  sliceRenderMissing: 0,
  missingPlaceholderErrors: 0
};
const render = {
  fieldSectionsByField: { angles: 0, steps: 0, template: 0, pitfalls: 0, motherQuestions: 0, examples: 0 },
  fieldSectionsTotal: 0,
  textBlocksTotal: 0,
  textBlocksByField: { angles: 0, steps: 0, template: 0, pitfalls: 0, motherQuestions: 0, examples: 0 },
  maxTextBlock: { length: 0, id: '', fields: [], preview: '' },
  overThresholdTextBlocks: 0,
  recordsOverThreshold: 0,
  htmlBytesTotal: 0
};
const slices = {
  byField: { angles: 0, steps: 0, pitfalls: 0, motherQuestions: 0, examples: 0 },
  total: 0,
  maxSlice: { length: 0, id: '', cardId: '', field: '' },
  overThreshold: 0,
  templatePartsTotal: 0,
  maxTemplatePart: { length: 0, id: '', cardId: '', index: -1 },
  templatePartsOverThreshold: 0
};
const missing = {
  placeholdersRendered: 0,
  byField: { angles: 0, steps: 0, template: 0, pitfalls: 0, motherQuestions: 0, examples: 0 },
  reasonPlaceholdersValid: 0,
  templateStepsMissingFallback: 0
};
const errors = [];
const escapeHtml = R.escapeHtml;

for (let idx = 0; idx < records.length; idx += 1) {
  const rec = records[idx];
  const hit = population[idx];
  const id = rec.id;
  const cardId = rec.cardId;
  const orig = rec.original && typeof rec.original.gaokao === 'string' ? rec.original.gaokao : '';
  const beforeFail = failCount;

  /* 0. 字段缺失统计 + validateFields + 源原文一致性 */
  const fields = rec.fields || {};
  const sourceGa = String(hit.card.gsrc?.gaokao ?? '');
  if (orig !== sourceGa) { stats.originalMismatch += 1; }
  check('记录 original.gaokao 与源卡逐字一致：' + id, orig === sourceGa, `len=${orig.length}/${sourceGa.length}`);
  if (!fields.steps || fields.steps.length === 0) { stats.stepsMissing += 1; if (fields.template === null) stats.templateNull += 1; } else if (fields.steps.length === 1) stats.stepsSingle += 1;
  if (!fields.examples || fields.examples.length === 0) stats.examplesMissing += 1;
  if (!fields.pitfalls || fields.pitfalls.length === 0) stats.pitfallsMissing += 1;
  if (!fields.motherQuestions || fields.motherQuestions.length === 0) stats.motherMissing += 1;
  if (!fields.angles || fields.angles.length === 0) stats.anglesMissing += 1;
  if (rec.flags?.noKeyStepPhrase) stats.noKeyStepPhrase += 1;
  if (rec.flags?.noCommonPitfallPhrase) stats.noCommonPitfallPhrase += 1;
  if (rec.flags?.noQuote) stats.noQuote += 1;
  let validateFails = [];
  try { validateFails = pipeline.validateFields(fields, orig, hit.card.gsrc, THRESHOLD); } catch (err) { validateFails = ['validateFields 抛错: ' + String(err && err.message || err)]; }
  if (validateFails.length) stats.validateFieldsFails += 1;
  check('pipeline.validateFields 门禁通过：' + id, validateFails.length === 0, validateFails.slice(0, 3).join('；'));

  /* 1. 真实渲染 */
  let html = '';
  let renderOk = false;
  try {
    html = renderExamMethod(rec);
    renderOk = typeof html === 'string' && html.length > 0 && html.includes('<article');
  } catch (err) {
    stats.renderErrors += 1;
    if (errors.length < 200) errors.push({ id, cardId, stage: 'render', message: String(err && err.stack || err) });
  }
  if (renderOk) stats.renderSuccess += 1;
  render.htmlBytesTotal += html.length;
  check('原 renderer 渲染成功（返回非空 HTML）：' + id, renderOk, renderOk ? '' : 'render threw/empty');
  if (!renderOk) {
    stats.recordFail += 1;
    if (failCount === beforeFail && errors.length < 200) errors.push({ id, cardId, stage: 'render', message: 'empty html' });
    continue;
  }

  /* 2. 六字段块齐全/顺序/标签/record 标识 */
  const blockMatches = [...html.matchAll(/<section class="em-block" data-field="([^"]+)"/g)].map((m) => m[1]);
  const orderAttr = /data-field-order="([^"]+)"/.exec(html);
  const schemaAttr = /data-schema="([^"]*)"/.exec(html);
  const statusAttrs = [...html.matchAll(/data-review-status="([^"]*)"/g)].map((m) => decodeEntities(m[1]));
  const labelsOk = LABELS.every((lb) => html.includes('>' + lb + '<'));
  const sixOrderOk = blockMatches.length === 6 && blockMatches.join(',') === FIELD_ORDER.join(',') && orderAttr && orderAttr[1] === FIELD_ORDER.join(',') && labelsOk;
  check('六字段块齐全且顺序 angles→steps→template→pitfalls→motherQuestions→examples / 标签正确：' + id, sixOrderOk, JSON.stringify({ blockMatches, orderAttr: orderAttr && orderAttr[1], labelsOk }));
  const identOk = schemaAttr && schemaAttr[1] === rec.schema && rec.schema === 'shouzhong/p206/exam-method/v0.1' && html.includes('data-pilot-id="' + escapeHtml(id) + '"') && html.includes('data-card-id="' + escapeHtml(cardId) + '"') && statusAttrs.length >= 2 && statusAttrs.every((s) => s === '待核') && html.includes('>待核<');
  check('渲染保留 record 标识 / record.schema=v0.1 / reviewStatus=待核：' + id, identOk, JSON.stringify({ schemaAttr: schemaAttr && schemaAttr[1], recSchema: rec.schema, statusAttrs }));

  /* 3. 字段结构与缺失态/降级占位 */
  let structureOk = true;
  const structBad = [];
  let expectedMissing = 0;
  for (const field of FIELD_ORDER) {
    render.fieldSectionsByField[field] += 1;
    render.fieldSectionsTotal += 1;
    if (!Object.prototype.hasOwnProperty.call(fields, field)) { structureOk = false; structBad.push(field + ':字段键缺失'); }
    const block = blockOf(html, field);
    if (!block) { structureOk = false; structBad.push(field + ':渲染块缺失'); continue; }
    const expectMissing = isEmptyField(rec, field);
    const actualMissing = block.includes('data-missing="1"');
    if (expectMissing) {
      expectedMissing += 1;
      missing.byField[field] += 1;
      const reason = reasonOf(rec, field);
      const hasReason = REASON_REQUIRED.includes(field) ? typeof reason === 'string' && reason.length >= 4 : true;
      let missOk = hasReason && block.includes('data-missing-field="' + field + '"');
      if (REASON_KEY[field]) missOk = missOk && block.includes('data-missing-source="' + REASON_KEY[field] + '"') && (hasReason ? block.includes(escapeHtml(reason)) : false);
      else missOk = missOk && block.includes('不得补写');
      if (field === 'template') missOk = missOk && block.includes('随解题步骤缺失') && fields.template === null;
      if (field === 'steps') missOk = missOk && fields.steps.length === 0;
      if (!missOk) { structureOk = false; structBad.push(field + ':缺失占位不符'); stats.missingPlaceholderErrors += 1; }
      if (hasReason) missing.reasonPlaceholdersValid += 1;
      if (field === 'template' && block.includes('随解题步骤缺失')) missing.templateStepsMissingFallback += 1;
    } else if (actualMissing) {
      structureOk = false; structBad.push(field + ':非空却出现缺失占位');
    }
  }
  const missingCountInHtml = countOccurrences(html, 'data-missing="1"');
  missing.placeholdersRendered += missingCountInHtml;
  const missingCountOk = missingCountInHtml === expectedMissing;
  if (!missingCountOk) { structureOk = false; structBad.push(`占位数=${missingCountInHtml}≠预期${expectedMissing}`); stats.missingPlaceholderErrors += 1; }
  check('六字段结构/缺失态占位与缺失原因正确（缺失 ' + expectedMissing + ' 处）：' + id, structureOk, structBad.join('；'));

  /* 4. 非模板切片逐片完整渲染、无截断 */
  let sliceRenderOk = true;
  const sliceRenderBad = [];
  for (const field of SLICE_FIELDS) {
    const block = blockOf(html, field);
    const arr = Array.isArray(fields[field]) ? fields[field] : [];
    if (arr.length === 0) continue;
    const liCount = countOccurrences(block, '<li class="em-item ');
    if (liCount !== arr.length) { sliceRenderOk = false; sliceRenderBad.push(`${field}:li=${liCount}≠${arr.length}`); }
    for (const it of arr) {
      const text = it && typeof it === 'object' ? it.text : it;
      if (typeof text !== 'string' || text.length < 2) { sliceRenderOk = false; sliceRenderBad.push(field + ':text 非法'); break; }
      if (!block.includes(escapeHtml(text))) { sliceRenderOk = false; sliceRenderBad.push(field + ':完整文本未渲染'); break; }
    }
  }
  if (!sliceRenderOk) stats.sliceRenderMissing += 1;
  check('非模板切片逐片完整渲染且无截断：' + id, sliceRenderOk, sliceRenderBad.join('；'));

  /* 5. 模板分支：parts 完整，或 steps 缺失时 template=null 走 stepsMissingReason */
  let tplOk = true;
  let tplBad = '';
  const tplBlock = blockOf(html, 'template');
  if (isEmptyField(rec, 'template')) {
    const reason = reasonOf(rec, 'steps');
    tplOk = fields.template === null && tplBlock.includes('data-missing="1"') && tplBlock.includes('data-missing-field="template"') && tplBlock.includes('data-missing-source="stepsMissingReason"') && !!reason && tplBlock.includes(escapeHtml(reason)) && tplBlock.includes('随解题步骤缺失');
    if (!tplOk) tplBad = JSON.stringify({ template: fields.template, reason: reason.slice(0, 40) });
  } else {
    const parts = fields.template && Array.isArray(fields.template.parts) ? fields.template.parts : [];
    slices.templatePartsTotal += parts.length;
    const liCount = countOccurrences(tplBlock, '<li class="em-flow-step"');
    const shapeOk = Array.isArray(fields.steps) && parts.length >= 1 && fields.steps.length === parts.length && fields.steps.every((s, i) => (s && s.text) === parts[i]) && fields.template.text === parts.join(' → ');
    const renderOk = liCount === parts.length && tplBlock.includes('data-template-parts="' + parts.length + '"') && parts.every((p) => typeof p === 'string' && p.length >= 2 && tplBlock.includes(escapeHtml(p))) && !tplBlock.includes('data-missing="1"');
    if (!shapeOk || !renderOk) { tplOk = false; stats.templateAnomalies += 1; tplBad = JSON.stringify({ liCount, parts: parts.length, shapeOk, renderOk }); }
    for (let i = 0; i < parts.length; i += 1) {
      const len = String(parts[i]).length;
      if (len > slices.maxTemplatePart.length) slices.maxTemplatePart = { length: len, id, cardId, index: i };
      if (len > THRESHOLD) { slices.templatePartsOverThreshold += 1; }
    }
  }
  check('模板 parts 完整渲染或 steps 缺失时 template=null 降级占位：' + id, tplOk, tplBad);

  /* 6. 切片/part 长度≤120、longSlice 门禁、原文逐字子串 */
  let sliceGateOk = true;
  let origSubOk = true;
  const gateBad = [];
  let recordLongSlice = 0;
  for (const field of SLICE_FIELDS) {
    for (const it of (Array.isArray(fields[field]) ? fields[field] : [])) {
      const text = it && typeof it === 'object' ? it.text : it;
      const evidence = it && typeof it === 'object' ? it.evidence : undefined;
      const isLong = !!(it && it.longSlice === true);
      if (isLong) { recordLongSlice += 1; stats.longSliceCount += 1; }
      slices.byField[field] += 1;
      slices.total += 1;
      const len = typeof text === 'string' ? text.length : -1;
      if (len > slices.maxSlice.length) slices.maxSlice = { length: len, id, cardId, field };
      if (len > THRESHOLD || isLong || (len > THRESHOLD) !== isLong) {
        if (len > THRESHOLD) slices.overThreshold += 1;
        sliceGateOk = false;
        if (gateBad.length < 3) gateBad.push(`${field}:len=${len},longSlice=${isLong}`);
      }
    }
  }
  for (const field of SLICE_FIELDS) {
    for (const it of (Array.isArray(fields[field]) ? fields[field] : [])) {
      const text = it && typeof it === 'object' ? it.text : it;
      const evidence = it && typeof it === 'object' ? it.evidence : undefined;
      if (typeof text !== 'string' || text.length < 2 || typeof evidence !== 'string' || evidence.length < 2 || !orig.includes(text) || !orig.includes(evidence) || !evidence.includes(text)) {
        origSubOk = false; stats.evidenceBad += 1;
        if (gateBad.length < 4) gateBad.push(`${field}:原文/evidence 非同源子串`);
        break;
      }
    }
  }
  if (fields.template && Array.isArray(fields.template.parts)) {
    for (const p of fields.template.parts) {
      if (typeof p !== 'string' || p.length < 2 || !orig.includes(p)) {
        origSubOk = false; stats.evidenceBad += 1;
        if (gateBad.length < 5) gateBad.push('template.parts 非原文子串');
        break;
      }
    }
  }
  check('切片/模板 part ≤' + THRESHOLD + ' 字且 longSlice 门禁一致：' + id, sliceGateOk, gateBad.join('；'));
  check('切片 text/evidence 与模板 part 均为 original.gaokao 逐字子串：' + id, origSubOk, gateBad.join('；'));

  /* 7. 渲染单块文本 ≤120（全 HTML + 各字段块计数） */
  const allBlocks = textBlocks(html);
  render.textBlocksTotal += allBlocks.length;
  let recordOver = 0;
  let recordMax = 0;
  let recordMaxPreview = '';
  for (const b of allBlocks) {
    if (b.length > THRESHOLD) { render.overThresholdTextBlocks += 1; recordOver += 1; }
    if (b.length > recordMax) { recordMax = b.length; recordMaxPreview = b.slice(0, 60); }
  }
  const recordMaxFields = [];
  for (const field of FIELD_ORDER) {
    const fbs = textBlocks(blockOf(html, field));
    render.textBlocksByField[field] += fbs.length;
    let fmax = 0;
    for (const b of fbs) if (b.length > fmax) fmax = b.length;
    if (fmax > 0 && fmax === recordMax) recordMaxFields.push(field);
  }
  if (recordMax > render.maxTextBlock.length) render.maxTextBlock = { length: recordMax, id, fields: recordMaxFields, preview: recordMaxPreview };
  if (recordOver > 0) render.recordsOverThreshold += 1;
  check('E05 渲染单块文本全部 ≤' + THRESHOLD + ' 字（最大 ' + recordMax + '）：' + id, recordOver === 0 && recordMax <= THRESHOLD, recordOver ? '超阈值块=' + recordOver : '');

  if (failCount === beforeFail) stats.recordPass += 1; else stats.recordFail += 1;
}

/* ===== 全局聚合断言 ===== */
check('825/825 条渲染成功且 render errors=0', stats.renderSuccess === 825 && stats.renderErrors === 0, `success=${stats.renderSuccess}, errors=${stats.renderErrors}`);
check('825/825 条逐条全部断言通过（recordPass=825）', stats.recordPass === 825 && stats.recordFail === 0, `pass=${stats.recordPass}, fail=${stats.recordFail}`);
check('缺失态统计：stepsMissing=13 且 templateNull=13（均走 stepsMissingReason）', stats.stepsMissing === 13 && stats.templateNull === 13 && missing.byField.steps === 13 && missing.byField.template === 13, JSON.stringify({ stepsMissing: stats.stepsMissing, templateNull: stats.templateNull, byField: missing.byField }));
check('缺失态统计：examplesMissing=192', stats.examplesMissing === 192 && missing.byField.examples === 192, String(stats.examplesMissing));
check('缺失态统计：pitfallsMissing=0、motherMissing=0、anglesMissing=0', stats.pitfallsMissing === 0 && stats.motherMissing === 0 && stats.anglesMissing === 0 && missing.byField.pitfalls === 0 && missing.byField.motherQuestions === 0 && missing.byField.angles === 0, JSON.stringify({ pitfallsMissing: stats.pitfallsMissing, motherMissing: stats.motherMissing, anglesMissing: stats.anglesMissing }));
check('缺失占位总数=218（steps 13 + template 13 + examples 192）且占位渲染与记录一致', missing.placeholdersRendered === 218 && missing.placeholdersRendered === Object.values(missing.byField).reduce((a, b) => a + b, 0) && stats.missingPlaceholderErrors === 0, JSON.stringify({ rendered: missing.placeholdersRendered, byField: missing.byField, errors: stats.missingPlaceholderErrors }));
check('template=null 降级占位 13 次全部含「随解题步骤缺失」与 stepsMissingReason', missing.templateStepsMissingFallback === 13 && missing.templateStepsMissingFallback === missing.byField.template, String(missing.templateStepsMissingFallback));
check('longSlice=0 且超 120 切片=0、模板 part 超 120=0', stats.longSliceCount === 0 && slices.overThreshold === 0 && slices.templatePartsOverThreshold === 0, JSON.stringify({ longSlice: stats.longSliceCount, overSlice: slices.overThreshold, overPart: slices.templatePartsOverThreshold }));
check('模板异常=0', stats.templateAnomalies === 0, String(stats.templateAnomalies));
check('全部渲染单块超阈值=0，全局最大渲染单块 ≤120', render.overThresholdTextBlocks === 0 && render.recordsOverThreshold === 0 && render.maxTextBlock.length <= THRESHOLD, JSON.stringify({ overBlocks: render.overThresholdTextBlocks, recordsOver: render.recordsOverThreshold, max: render.maxTextBlock }));
check('全部 825 条 pipeline.validateFields=0 失败', stats.validateFieldsFails === 0, String(stats.validateFieldsFails));
check('全部 825 条 original.gaokao 与源卡逐字一致', stats.originalMismatch === 0, String(stats.originalMismatch));
check('全部 825 条 evidence/原文子串坏项=0', stats.evidenceBad === 0, String(stats.evidenceBad));
check('全部 825 条非模板切片完整渲染缺项=0', stats.sliceRenderMissing === 0, String(stats.sliceRenderMissing));
check('切片统计：总数>0 且各字段均有切片、模板 parts>0', slices.total > 0 && Object.values(slices.byField).every((n) => n > 0) && slices.templatePartsTotal > 0, JSON.stringify({ slices: slices.total, byField: slices.byField, parts: slices.templatePartsTotal }));
check('切片与模板 part 最大值均≤120', slices.maxSlice.length <= THRESHOLD && slices.maxTemplatePart.length <= THRESHOLD, JSON.stringify({ maxSlice: slices.maxSlice.length, maxPart: slices.maxTemplatePart.length }));
check('渲染结构：六字段 section 总数=825×6=4950，每字段 825 块', render.fieldSectionsTotal === 4950 && FIELD_ORDER.every((f) => render.fieldSectionsByField[f] === 825), JSON.stringify(render.fieldSectionsByField));

/* ===== 源文件 44 个 sha256 后快照（必须与前快照、pilot 基线一致） ===== */
const sourceAfter = pipeline.hashSourceFiles(ws);
const sourceKeysAfter = Object.keys(sourceAfter).sort();
const sourceAggregateBefore = sha256Text(JSON.stringify(sourceKeys.map((k) => [k, sourceBefore[k].bytes, sourceBefore[k].sha256])));
const sourceAggregateAfter = sha256Text(JSON.stringify(sourceKeysAfter.map((k) => [k, sourceAfter[k].bytes, sourceAfter[k].sha256])));
const sameCount = sourceKeys.filter((k) => sourceAfter[k] && sourceAfter[k].sha256 === sourceBefore[k].sha256 && sourceAfter[k].bytes === sourceBefore[k].bytes).length;
const pilotMatchedAfter = sourceKeys.filter((k) => pilotAfter[k] && pilotAfter[k].sha256 === sourceAfter[k].sha256 && pilotAfter[k].bytes === sourceAfter[k].bytes).length;
check('44 源文件 sha256 渲染前后未变（after===before，44/44）', sourceKeysAfter.length === 44 && sameCount === 44 && sourceAggregateBefore === sourceAggregateAfter, `keys=${sourceKeysAfter.length}, same=${sameCount}, before=${sourceAggregateBefore}, after=${sourceAggregateAfter}`);
check('44 源文件与 pilot-100 基线 after 快照一致（44/44）', pilotMatchedAfter === 44 && Object.keys(pilotAfter).length === 44, `matched=${pilotMatchedAfter}, baseline=${Object.keys(pilotAfter).length}`);

/* ===== 输出报告 JSON（仅写本目录） ===== */
const total = pass + failCount;
const exitCode = failCount === 0 ? 0 : 1;
const report = {
  schema: 'p200/p206-e04-v0.2-825-report/v1',
  date: '2026-12-29',
  mode: 'read-only in-memory 825 full population render rehearsal',
  inputs: {
    workspace: ws,
    rendererPath: RENDERER_PATH,
    rendererSha256: sha256File(RENDERER_PATH),
    pipelinePath: paths.pipeline,
    pipelineSha256: sha256File(paths.pipeline),
    builderPath: FORMAL_BUILD_PATH,
    builderSha256: sha256File(FORMAL_BUILD_PATH),
    pilotBaselinePath: PILOT_V02_PATH,
    pilotBaselineSha256: sha256File(PILOT_V02_PATH),
    rendererSchema: R.SCHEMA,
    pipelineExtractorVersion: pipeline.EXTRACTOR_VERSION,
    threshold: THRESHOLD
  },
  records: {
    population: population.length,
    built: records.length,
    recordSchema: 'shouzhong/p206/exam-method/v0.1',
    buildErrors
  },
  stats,
  missing,
  slices,
  render,
  sourceHashes: {
    count: sourceKeys.length,
    countAfter: sourceKeysAfter.length,
    unchanged: sourceKeysAfter.length === 44 && sameCount === 44 && sourceAggregateBefore === sourceAggregateAfter,
    sameCount,
    matchedPilotBefore: pilotMatchedBefore,
    matchedPilotAfter: pilotMatchedAfter,
    aggregateBefore: sourceAggregateBefore,
    aggregateAfter: sourceAggregateAfter
  },
  checks: { pass, fail: failCount, total, exitCode, failures },
  renderErrors: errors
};
fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');

/* ===== 控制台汇总 ===== */
console.log('check-e04-v0.2-825（只读全量渲染预演）：build-formal-candidate → pipeline-v0.2 内存 825 条 × 原 render-exam-method.js');
console.log('输入：pipeline=' + paths.pipeline);
console.log('输入：renderer=' + RENDERER_PATH + '（schema=' + R.SCHEMA + '，threshold=' + THRESHOLD + '）');
console.log('记录：population=' + population.length + '，内存构建=' + records.length + '，buildErrors=' + buildErrors + '，record.schema=v0.1');
console.log('渲染：成功=' + stats.renderSuccess + '/825，renderErrors=' + stats.renderErrors + '，逐条通过=' + stats.recordPass + '/825，失败=' + stats.recordFail);
console.log('缺失：stepsMissing=' + stats.stepsMissing + '（templateNull=' + stats.templateNull + '，走 stepsMissingReason）；examplesMissing=' + stats.examplesMissing + '；pitfallsMissing=' + stats.pitfallsMissing + '；motherMissing=' + stats.motherMissing + '；anglesMissing=' + stats.anglesMissing + '；缺失占位渲染=' + missing.placeholdersRendered);
console.log('切片：总数=' + slices.total + '（angles=' + slices.byField.angles + '，steps=' + slices.byField.steps + '，pitfalls=' + slices.byField.pitfalls + '，motherQuestions=' + slices.byField.motherQuestions + '，examples=' + slices.byField.examples + '）；模板 parts=' + slices.templatePartsTotal + '；最大切片=' + slices.maxSlice.length + ' 字（' + slices.maxSlice.id + '/' + slices.maxSlice.cardId + '/' + slices.maxSlice.field + '）；最大 part=' + slices.maxTemplatePart.length + ' 字（' + slices.maxTemplatePart.id + '#part' + (slices.maxTemplatePart.index + 1) + '）；longSlice=' + stats.longSliceCount + '；超120切片=' + slices.overThreshold);
console.log('渲染块：文本块总数=' + render.textBlocksTotal + '；各字段文本块数=' + JSON.stringify(render.textBlocksByField) + '；字段 section 总数=' + render.fieldSectionsTotal + '（每字段 825）；最大块=' + render.maxTextBlock.length + ' 字（' + render.maxTextBlock.id + '：' + render.maxTextBlock.preview + '）；超阈值块=' + render.overThresholdTextBlocks + '；超阈值记录=' + render.recordsOverThreshold);
console.log('源哈希：' + sourceKeys.length + ' 个；前后一致=' + (sourceKeysAfter.length === 44 && sameCount === 44 && sourceAggregateBefore === sourceAggregateAfter) + '（' + sameCount + '/44）；与 pilot 基线 before=' + pilotMatchedBefore + '/44，after=' + pilotMatchedAfter + '/44；aggregate=' + sourceAggregateBefore);
if (failCount > 0) {
  console.error('FAIL 项（共 ' + failCount + '，列出 ' + failures.length + '）：');
  for (const f of failures) console.error(' - ' + f);
  console.log('check-e04-v0.2-825: FAIL（通过 ' + pass + ' / 共 ' + total + '；失败 ' + failCount + '） exit=' + exitCode);
  process.exit(exitCode);
}
console.log('check-e04-v0.2-825: PASS（通过 ' + pass + ' / 共 ' + total + '；825/825 条） exit=' + exitCode);
process.exit(exitCode);