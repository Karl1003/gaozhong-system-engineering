// P-206 正式第一棒候选包 · 真校验
// 校验：schema.v0.2 与门禁、试点 100 卡（与 v0.1 / v0.2 快照 0 差异、evidence 逐字 original.gaokao、longSlice）、
//       825 全量只读复演（gatePass=825/825、超 120=0、longSlice=0、源文件 sha256 前后一致）、dry-run 不落盘。
// 只读 content/ 与 P-200 前棒基线；只在 spawn 测试中运行本目录 build-formal-candidate.mjs（仅写本目录 pilot-100.v0.2.draft.json）。
// 用法：node check-formal-pack.mjs ；exit 0 表示全过。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { resolvePaths, loadPipeline, buildCandidatePack, sha256File, OUT_NAME } from './build-formal-candidate.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FILES = {
  schema: 'schema.v0.2.draft.json',
  build: 'build-formal-candidate.mjs',
  check: 'check-formal-pack.mjs',
  readme: 'README-给P206正式窗.md',
  findings: 'findings.md',
  pilot: OUT_NAME
};
const EXPECTED_FILES = Object.values(FILES).slice().sort();
const SLICE_FIELDS = ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples'];
const FIELD_LABEL = { angles: '考察角度', steps: '解题步骤', pitfalls: '易错', motherQuestions: '母题', examples: '示例' };
const THRESHOLD = 120;

let pass = 0;
let fail = 0;
const failures = [];
function ok(name, cond, detail = '') {
  if (cond) { pass += 1; return true; }
  fail += 1;
  failures.push(name + (detail ? ' :: ' + detail : ''));
  return false;
}
function eq(name, a, b) {
  return ok(name, isDeepStrictEqual(a, b), `got=${JSON.stringify(a)} want=${JSON.stringify(b)}`);
}

const rd = (p) => fs.readFileSync(p, 'utf8');
const rj = (p) => JSON.parse(rd(p));
const hereFile = (n) => path.join(HERE, n);
const fileSha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const dirList = (d) => fs.readdirSync(d).filter((f) => !f.startsWith('.')).sort();

function strictGates(fields, ga, threshold = THRESHOLD) {
  const fails = [];
  const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
  const sub = (hay, needle) => { const n = norm(needle); return n.length > 0 && norm(hay).includes(n); };
  for (const k of SLICE_FIELDS) {
    for (const s of fields[k] || []) {
      if (!s || typeof s.text !== 'string') { fails.push(k + '：slice 缺 text'); continue; }
      if (!sub(ga, s.text)) fails.push(k + '：text 非 original.gaokao 逐字子串');
      if (typeof s.evidence !== 'string' || !sub(ga, s.evidence)) fails.push(k + '：evidence 非 original.gaokao 逐字子串');
      if (s.text.length > threshold && s.longSlice !== true) fails.push(k + '：text.length=' + s.text.length + '>120 但未标 longSlice===true');
      if (Object.prototype.hasOwnProperty.call(s, 'longSlice')) {
        if (typeof s.longSlice !== 'boolean') fails.push(k + '：longSlice 非 boolean');
        else if (s.longSlice === false) fails.push(k + '：longSlice 不应为 false（≤120 切片应缺省该键）');
        else if (s.text.length <= threshold) fails.push(k + '：longSlice===true 但 text.length≤120');
      }
    }
  }
  if (fields.template && Array.isArray(fields.template.parts)) {
    for (const p of fields.template.parts) if (typeof p !== 'string' || !sub(ga, p)) fails.push('template.parts 非 original.gaokao 逐字子串');
  }
  return fails;
}

function templateGates(fields) {
  const fails = [];
  const steps = fields.steps || [];
  const tp = fields.template;
  if (steps.length === 0) {
    if (tp !== null) fails.push('steps=[] 但 template 非 null');
    if (!(typeof fields.stepsMissingReason === 'string' && fields.stepsMissingReason.trim().length >= 4)) fails.push('steps=[] 缺 stepsMissingReason(≥4字)');
  } else {
    if (!tp || typeof tp !== 'object' || !Array.isArray(tp.parts) || typeof tp.text !== 'string') { fails.push('steps>0 但 template 缺 text/parts'); return fails; }
    if (tp.parts.length !== steps.length) fails.push('template.parts 长度≠steps 数');
    if (tp.parts.some((p, i) => p !== steps[i].text)) fails.push('template.parts≠steps[].text');
    if (tp.text !== tp.parts.join(' → ')) fails.push('template.text≠parts.join(" → ")');
    if (tp.parts.length < 1) fails.push('template.parts 为空');
  }
  return fails;
}

function reasonGates(fields) {
  const fails = [];
  const req = [['steps', 'stepsMissingReason'], ['pitfalls', 'pitfallsMissingReason'], ['motherQuestions', 'motherQuestionsMissingReason'], ['examples', 'examplesMissingReason']];
  for (const [k, r] of req) {
    const arr = fields[k] || [];
    if (!Array.isArray(arr)) { fails.push(k + ' 非数组'); continue; }
    if (arr.length === 0) {
      if (!(typeof fields[r] === 'string' && fields[r].trim().length >= 4)) fails.push(`${k}=[] 缺 ${r}(≥4字)`);
    }
  }
  if (!Array.isArray(fields.angles) || fields.angles.length < 1) fails.push('angles 为空');
  return fails;
}

// ============================================================
// 0. 路径解析 + 产物存在 + 目录边界
// ============================================================
const paths = resolvePaths();
const WS = paths.ws;
const BASE = path.join(WS, '盘点', '项目体系', '回执', 'P-200', 'subagents');
const P200 = {
  pilot: path.join(BASE, 'P206首棒-100卡试点'),
  rehearse: path.join(BASE, 'P206-825全量预演'),
  v02: path.join(BASE, 'P206-抽取器v0.2候选')
};
const p = await loadPipeline(paths.pipeline);
const v01Schema = rj(path.join(P200.pilot, 'schema.v0.1.json'));
const v01Pilot = rj(path.join(P200.pilot, 'pilot-100.draft.json'));
const v02Report = rj(path.join(P200.v02, 'v02-report.json'));
const v02PilotSnap = rj(path.join(P200.v02, 'pilot-100.v0.2.draft.json'));
const sample = rj(path.join(P200.pilot, 'sample-100.json'));

for (const [k, f] of Object.entries(FILES)) ok(`产物存在：${f}`, fs.existsSync(hereFile(f)));
eq('本目录文件集＝6 项交付（无越界产物）', dirList(HERE), EXPECTED_FILES);

// ============================================================
// 1. schema.v0.2 与门禁
// ============================================================
const schemaPath = hereFile(FILES.schema);
const schema = rj(schemaPath);
const schemaShaStart = fileSha(schemaPath);
eq('schema 文件标识 v0.2', schema.schema, 'shouzhong/p206/exam-method/v0.2');
eq('schema meta.version', schema.meta.version, '0.2.0');
eq('schema meta.date', schema.meta.date, '2026-12-29');
eq('schema meta.basedOnSha256＝v0.1 文件 sha256', schema.meta.basedOnSha256, fileSha(path.join(P200.pilot, 'schema.v0.1.json')));
ok('schema meta.status 标注候选', /候选/.test(schema.meta.status || ''), String(schema.meta.status));
ok('schema changelog 覆盖 longSlice / original.gaokao / templateMissingReason', Array.isArray(schema.meta.changelog) && /longSlice/.test(JSON.stringify(schema.meta.changelog)) && /original\.gaokao/.test(JSON.stringify(schema.meta.changelog)) && /templateMissingReason/.test(JSON.stringify(schema.meta.changelog)));
eq('schema record.props.schema.const 沿用 v0.1', schema.record.props.schema.const, 'shouzhong/p206/exam-method/v0.1');
eq('schema record.props.schema.const＝v0.1 原值', schema.record.props.schema.const, v01Schema.record.props.schema.const);
ok('schema record.props.schema.note 说明沿用 v0.1', /v0\.1/.test(schema.record.props.schema.note || '') && /0 差异/.test(schema.record.props.schema.note || ''));
eq('schema record.required 未改', schema.record.required, v01Schema.record.required);
eq('schema reviewStatus 未改（待核/已核，default 待核）', schema.record.props.reviewStatus, v01Schema.record.props.reviewStatus);
ok('schema reviewStatus.enum 含 待核 且 default=待核', schema.record.props.reviewStatus.enum.includes('待核') && schema.record.props.reviewStatus.default === '待核');
eq('schema fields.labels 未改', schema.fields.labels, v01Schema.fields.labels);
eq('schema fields.definition 未改', schema.fields.definition, v01Schema.fields.definition);
eq('schema fields.definition.required 未改', schema.fields.definition.required, v01Schema.fields.definition.required);
eq('schema fields.reasonFields 未改', schema.fields.reasonFields, v01Schema.fields.reasonFields);
ok('schema 无强制 templateMissingReason 必填字段', !('templateMissingReason' in (schema.fields.reasonFields || {})) && !JSON.stringify(schema.fields.definition.required).includes('templateMissingReason'));
ok('schema fields.templateMissingReasonNote 说明理由', typeof schema.fields.templateMissingReasonNote === 'string' && schema.fields.templateMissingReasonNote.includes('stepsMissingReason'));
eq('schema fields.slice.required 未改', schema.fields.slice.required, v01Schema.fields.slice.required);
eq('schema fields.slice.props.text 未改', schema.fields.slice.props.text, v01Schema.fields.slice.props.text);
eq('schema fields.slice.props.evidence 未改', schema.fields.slice.props.evidence, v01Schema.fields.slice.props.evidence);
eq('schema fields.slice.props.longSlice.type=boolean', schema.fields.slice.props.longSlice?.type, 'boolean');
eq('schema fields.slice.props.longSlice.optional=true', schema.fields.slice.props.longSlice?.optional, true);
ok('schema slice.props.longSlice.note 标明 >120 必须 true', /120/.test(schema.fields.slice.props.longSlice?.note || '') && /longSlice/.test(schema.fields.slice.props.longSlice?.note || ''));
eq('schema fields.longSliceRule.threshold=120', schema.fields.longSliceRule?.threshold, 120);
eq('schema fields.longSliceRule.appliesTo＝五切片数组', schema.fields.longSliceRule?.appliesTo, SLICE_FIELDS);
ok('schema fields.longSliceRule.gate 含「>120 ⇒ 必须 longSlice===true」', /120/.test(schema.fields.longSliceRule?.gate || '') && /longSlice===true/.test(schema.fields.longSliceRule?.gate || ''));
eq('schema fields.extraction.rules 条数 3', schema.fields.extraction?.rules?.length, 3);
eq('schema fields.extraction.threshold=120', schema.fields.extraction?.threshold, 120);
eq('schema fields.extraction.extractorVersion=v0.2', schema.fields.extraction?.extractorVersion, 'v0.2');
ok('schema extraction R1 配平感知 / R2 ≤120 / R3 缺失不补写', /配平/.test(JSON.stringify(schema.fields.extraction.rules?.[0])) && /120/.test(JSON.stringify(schema.fields.extraction.rules?.[1])) && /MissingReason/.test(JSON.stringify(schema.fields.extraction.rules?.[2])));
eq('schema hardConstraints 4→6 条', schema.hardConstraints.length, 6);
eq('schema hardConstraints 前 4 条与 v0.1 逐字一致', schema.hardConstraints.slice(0, 4), v01Schema.hardConstraints);
eq('schema validatorRules 6→9 条', schema.validatorRules.length, 9);
eq('schema validatorRules 前 6 条与 v0.1 逐字一致', schema.validatorRules.slice(0, 6), v01Schema.validatorRules);
const allGatesText = JSON.stringify(schema.hardConstraints) + JSON.stringify(schema.validatorRules);
ok('schema 门禁含「切片 length>120 ⇒ 必须 longSlice===true」', /length\s*>\s*120/.test(allGatesText) && /longSlice===true/.test(allGatesText));
ok('schema 门禁含「片文本必须是 original.gaokao 逐字子串」', /original\.gaokao/.test(allGatesText) && /逐字子串/.test(allGatesText));
eq('schema sourceData.totals 未改', schema.sourceData.totals, v01Schema.sourceData.totals);
eq('schema sourceData.gaokaoOnlySubstring.pilot100', schema.sourceData.gaokaoOnlySubstring?.pilot100, { slicesChecked: 1162, fail: 0 });
eq('schema sourceData.gaokaoOnlySubstring.all825', schema.sourceData.gaokaoOnlySubstring?.all825, { slicesChecked: 9736, fail: 0 });
eq('schema meta.scope 未改', schema.meta.scope, v01Schema.meta.scope);
eq('schema meta.namingBoundary 未改', schema.meta.namingBoundary, v01Schema.meta.namingBoundary);

// ============================================================
// 2. 试点 100 卡
// ============================================================
const pilot = rj(hereFile(FILES.pilot));
const cards = p.loadSourceCards(WS);
const beforePilot = p.hashSourceFiles(WS);
eq('试点 recordCount=100', pilot.meta.recordCount, 100);
eq('试点 items 长度=100', pilot.items.length, 100);
eq('试点 schema 字段＝record schema', pilot.schema, schema.record.props.schema.const);
eq('试点 meta.v01ItemsDiff=0', pilot.meta.v01ItemsDiff, 0);
eq('试点 meta.v02SnapshotItemsDiff=0', pilot.meta.v02SnapshotItemsDiff, 0);
eq('试点 meta.schemaId＝schema v0.2 文件标识', pilot.meta.schemaId, schema.schema);
eq('试点 meta.recordSchema＝v0.1 记录标识', pilot.meta.recordSchema, 'shouzhong/p206/exam-method/v0.1');
ok('试点 meta.extractorVersion=v0.2 且 threshold=120', pilot.meta.extractorVersion === 'v0.2' && pilot.meta.threshold === 120);
eq('试点 sourceHashesUnchanged=true', pilot.meta.sourceHashesUnchanged, true);
eq('试点 sourceHashesBefore 文件数=44', Object.keys(pilot.meta.sourceHashesBefore || {}).length, 44);
eq('试点 sourceHashesBefore 与当前 44 源一致', pilot.meta.sourceHashesBefore, beforePilot);
eq('试点 sourceHashesAfter 与 before 一致', pilot.meta.sourceHashesAfter, pilot.meta.sourceHashesBefore);
eq('试点 stats 基线', pilot.meta.stats, { stepsMissing: 5, stepsSingle: 14, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 22, noKeyStepPhrase: 5, noCommonPitfallPhrase: 7, noQuote: 37, longSlice: 0 });

let pilotDiffV01 = 0;
let pilotDiffSnap = 0;
for (let i = 0; i < 100; i++) {
  if (JSON.stringify(pilot.items[i]) !== JSON.stringify(v01Pilot.items[i])) pilotDiffV01 += 1;
  if (JSON.stringify(pilot.items[i]) !== JSON.stringify(v02PilotSnap.items[i])) pilotDiffSnap += 1;
}
eq('试点 100 条与 v0.1 试点 items 逐字段差异数=0', pilotDiffV01, 0);
eq('试点 100 条与 v0.2 快照 items 逐字段差异数=0', pilotDiffSnap, 0);
eq('试点 items 整体与 v0.1 pilot items 深等', pilot.items, v01Pilot.items);

const pilotStats = { slices: 0, parts: 0, substringChecks: 0, max: { length: 0, cardId: '', fieldKey: '', field: '' }, over120: 0, over120Items: [], longSlice: 0, fieldCount: {}, fieldMax: {}, hist: { null: 0 }, stepsMissing: 0, stepsSingle: 0, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 0, noKeyStepPhrase: 0, noCommonPitfallPhrase: 0, noQuote: 0 };
const pilotSubjects = {};
const pilotIds = new Set();
for (let i = 0; i < pilot.items.length; i++) {
  const it = pilot.items[i];
  const tag = `[${it.id}/${it.cardId}]`;
  const hit = cards.get(it.cardId);
  ok(`${tag} 源卡存在且 schema/reviewStatus 合法`, !!hit && it.schema === 'shouzhong/p206/exam-method/v0.1' && it.reviewStatus === '待核' && ['语文', '数学', '英语', '物理', '化学', '生物', '未分科'].includes(it.subject));
  ok(`${tag} id 唯一且格式 P206-EXAM-dddd`, /^P206-EXAM-\d{4}$/.test(it.id) && !pilotIds.has(it.id)); pilotIds.add(it.id);
  pilotSubjects[it.subject] = (pilotSubjects[it.subject] || 0) + 1;
  if (!hit) continue;
  const c = hit.card;
  const g = c.gsrc || {};
  const ga = String(g.gaokao ?? '');
  const srcOk = it.cardId === c.id && it.name === c.disp_name && it.subject === hit.subject && it.boardId === hit.boardId &&
    it.source.file === hit.file && it.source.cardId === c.id && it.source.field === 'gsrc.gaokao' && it.source.anchor === (c.anchor ?? '') && it.source.disp === (c.disp ?? '') &&
    it.source.src_type === (g.src_type ?? '') && it.source.src_name === (g.src_name ?? '') && it.source.note === (g.note ?? '') &&
    it.original.gaokao === ga && it.original.value === (g.value ?? '') && it.original.note === (g.note ?? '') && it.original.src_type === (g.src_type ?? '') && it.original.src_name === (g.src_name ?? '') &&
    ga.length > 150;
  ok(`${tag} source/original 与源卡逐字一致 (ga.len=${ga.length})`, srcOk);
  const flagsOk = isDeepStrictEqual(it.flags, { noKeyStepPhrase: !ga.includes('关键一步是'), noCommonPitfallPhrase: !ga.includes('常见易错是'), noQuote: !ga.includes('「') && !ga.includes('“') });
  ok(`${tag} flags 与重算一致`, flagsOk);
  const vf = p.validateFields(it.fields, ga, g, THRESHOLD);
  ok(`${tag} pipeline validateFields 0 fail`, vf.length === 0, vf.join('; '));
  const sg = strictGates(it.fields, ga);
  ok(`${tag} v0.2 严格门禁（original.gaokao 逐字 + longSlice）0 fail`, sg.length === 0, sg.join('; '));
  const tg = templateGates(it.fields);
  ok(`${tag} template 门禁 0 fail`, tg.length === 0, tg.join('; '));
  const rg = reasonGates(it.fields);
  ok(`${tag} 空字段 reason 门禁 0 fail`, rg.length === 0, rg.join('; '));
  ok(`${tag} 字段六键齐全且无 templateMissingReason 强制键`, ['angles', 'steps', 'template', 'pitfalls', 'motherQuestions', 'examples'].every((k) => k in it.fields) && !('templateMissingReason' in it.fields));
  for (const k of SLICE_FIELDS) {
    for (const s of it.fields[k]) {
      pilotStats.slices += 1;
      pilotStats.fieldCount[k] = (pilotStats.fieldCount[k] || 0) + 1;
      pilotStats.fieldMax[k] = Math.max(pilotStats.fieldMax[k] || 0, s.text.length);
      pilotStats.substringChecks += 1;
      if (s.text.length > pilotStats.max.length) pilotStats.max = { length: s.text.length, cardId: it.cardId, fieldKey: k, field: FIELD_LABEL[k] };
      if (s.text.length > THRESHOLD) { pilotStats.over120 += 1; pilotStats.over120Items.push({ cardId: it.cardId, subject: it.subject, fieldKey: k, length: s.text.length }); }
      if (s.longSlice === true) pilotStats.longSlice += 1;
    }
  }
  if (it.fields.template) { pilotStats.parts += it.fields.template.parts.length; pilotStats.substringChecks += it.fields.template.parts.length; }
  if (it.fields.steps.length === 0) { pilotStats.hist.null += 1; pilotStats.stepsMissing += 1; }
  else pilotStats.hist[String(it.fields.steps.length)] = (pilotStats.hist[String(it.fields.steps.length)] || 0) + 1;
  if (it.fields.steps.length === 1) pilotStats.stepsSingle += 1;
  if (it.fields.pitfalls.length === 0) pilotStats.pitfallsMissing += 1;
  if (it.fields.motherQuestions.length === 0) pilotStats.motherMissing += 1;
  if (it.fields.examples.length === 0) pilotStats.examplesMissing += 1;
  if (it.flags.noKeyStepPhrase) pilotStats.noKeyStepPhrase += 1;
  if (it.flags.noCommonPitfallPhrase) pilotStats.noCommonPitfallPhrase += 1;
  if (it.flags.noQuote) pilotStats.noQuote += 1;
}
eq('试点学科分布', pilotSubjects, { 物理: 44, 生物: 30, 数学: 9, 英语: 8, 语文: 6, 化学: 2, 未分科: 1 });
eq('试点切片数=953', pilotStats.slices, 953);
eq('试点模板 parts 数=209', pilotStats.parts, 209);
eq('试点切片数+模板 parts 数=1162（schema 实测口径）', pilotStats.slices + pilotStats.parts, 1162);
eq('试点字段切片数/最大长度基线', [JSON.stringify(pilotStats.fieldCount), JSON.stringify(pilotStats.fieldMax)], [JSON.stringify({ angles: 203, steps: 209, pitfalls: 312, motherQuestions: 108, examples: 121 }), JSON.stringify({ angles: 98, steps: 73, pitfalls: 56, motherQuestions: 97, examples: 81 })]);
eq('试点模板 parts 直方图', pilotStats.hist, { 1: 14, 2: 50, 3: 29, 4: 2, null: 5 });
eq('试点切片原文子串检查数=1162 且 0 失败', pilotStats.substringChecks, 1162);
eq('试点 maxSlice=98（YW-B06-01/angles）', pilotStats.max, { length: 98, cardId: 'YW-B06-01', fieldKey: 'angles', field: '考察角度' });
eq('试点 超120切片=0', pilotStats.over120, 0);
eq('试点 longSlice=0', pilotStats.longSlice, 0);
eq('试点 自算 stats 与 meta.stats 一致', {
  stepsMissing: pilotStats.stepsMissing, stepsSingle: pilotStats.stepsSingle, pitfallsMissing: pilotStats.pitfallsMissing, motherMissing: pilotStats.motherMissing, examplesMissing: pilotStats.examplesMissing,
  noKeyStepPhrase: pilotStats.noKeyStepPhrase, noCommonPitfallPhrase: pilotStats.noCommonPitfallPhrase, noQuote: pilotStats.noQuote, longSlice: pilotStats.longSlice
}, pilot.meta.stats);

// ============================================================
// 3. 825 全量只读复演（v0.2）
// ============================================================
const pop = p.listPopulation(WS);
eq('全量 population=825', pop.length, 825);
ok('全量 cardId 唯一=825', new Set(pop.map((x) => x.card.id)).size === 825);
const r825 = {
  total: 0, gatePass: 0, gateFail: 0, extractionFailures: 0, emptyWithoutReason: 0,
  bySubject: {}, failItems: [], templateAnomalies: [], sliceFails: [],
  stats: { stepsMissing: 0, stepsSingle: 0, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 0, noKeyStepPhrase: 0, noCommonPitfallPhrase: 0, noQuote: 0, longSlice: 0 },
  slices: 0, parts: 0, substringChecks: 0, substringFail: 0, max: { length: 0, cardId: '', fieldKey: '', field: '' },
  over120: 0, over120Items: [], fieldCount: {}, fieldMax: {}, hist: { null: 0 },
  rawOver120: 0, rawOver120Cards: new Set(), resplitAfterMax: 0, resplitAfterOver120: 0, resplitItems: []
};
for (const x of pop) {
  const c = x.card;
  const g = c.gsrc || {};
  const ga = String(g.gaokao ?? '');
  r825.total += 1;
  r825.bySubject[x.subject] = (r825.bySubject[x.subject] || 0) + 1;
  let fields;
  try {
    fields = p.extractFieldsV02(ga);
  } catch (e) {
    r825.extractionFailures += 1;
    r825.failItems.push({ cardId: c.id, subject: x.subject, stage: 'extract', error: String(e && e.message || e) });
    continue;
  }
  const vf = p.validateFields(fields, ga, g, THRESHOLD);
  const sg = strictGates(fields, ga);
  const tg = templateGates(fields);
  const rg = reasonGates(fields);
  const allFails = [...vf, ...sg, ...tg, ...rg];
  if (allFails.length) r825.gateFail += 1;
  else r825.gatePass += 1;
  if (allFails.length) r825.failItems.push({ cardId: c.id, subject: x.subject, fails: allFails });
  r825.sliceFails.push(...sg.map((m) => c.id + '：' + m));
  r825.emptyWithoutReason += rg.filter((m) => /缺.*MissingReason/.test(m)).length;
  if (tg.length) r825.templateAnomalies.push({ cardId: c.id, subject: x.subject, fails: tg });
  // stats
  if (fields.steps.length === 0) r825.stats.stepsMissing += 1;
  if (fields.steps.length === 1) r825.stats.stepsSingle += 1;
  if (fields.pitfalls.length === 0) r825.stats.pitfallsMissing += 1;
  if (fields.motherQuestions.length === 0) r825.stats.motherMissing += 1;
  if (fields.examples.length === 0) r825.stats.examplesMissing += 1;
  if (!ga.includes('关键一步是')) r825.stats.noKeyStepPhrase += 1;
  if (!ga.includes('常见易错是')) r825.stats.noCommonPitfallPhrase += 1;
  if (!ga.includes('「') && !ga.includes('“')) r825.stats.noQuote += 1;
  for (const k of SLICE_FIELDS) {
    for (const s of fields[k]) {
      r825.slices += 1;
      r825.fieldCount[k] = (r825.fieldCount[k] || 0) + 1;
      r825.fieldMax[k] = Math.max(r825.fieldMax[k] || 0, s.text.length);
      r825.substringChecks += 1;
      if (s.text.length > r825.max.length) r825.max = { length: s.text.length, cardId: c.id, fieldKey: k, field: FIELD_LABEL[k] };
      if (s.text.length > THRESHOLD) { r825.over120 += 1; r825.over120Items.push({ cardId: c.id, subject: x.subject, fieldKey: k, length: s.text.length }); }
      if (s.longSlice === true) r825.stats.longSlice += 1;
    }
  }
  if (fields.template && Array.isArray(fields.template.parts)) {
    r825.parts += fields.template.parts.length;
    r825.substringChecks += fields.template.parts.length;
  }
  if (fields.steps.length === 0) r825.hist.null += 1;
  else r825.hist[String(fields.steps.length)] = (r825.hist[String(fields.steps.length)] || 0) + 1;
  // 重切模拟：raw（v0.1 同算法）超 120 切片 → splitLongText 之后
  const raw = p.extractRawV02(ga);
  for (const k of SLICE_FIELDS) {
    for (const s of raw[k]) {
      if (s.text.length > THRESHOLD) {
        r825.rawOver120 += 1;
        r825.rawOver120Cards.add(c.id);
        const pieces = p.splitLongText(s.text, THRESHOLD);
        for (const piece of pieces) {
          r825.resplitAfterMax = Math.max(r825.resplitAfterMax, piece.text.length);
          if (piece.text.length > THRESHOLD) r825.resplitAfterOver120 += 1;
        }
        r825.resplitItems.push({ cardId: c.id, subject: x.subject, fieldKey: k, before: s.text.length, pieces: pieces.map((q) => q.text.length), afterMax: Math.max(...pieces.map((q) => q.text.length)), longSlice: pieces.some((q) => q.longSlice === true) });
      }
    }
  }
}
const after825 = p.hashSourceFiles(WS);
eq('825 全量总数=825', r825.total, 825);
eq('825 六科+未分科分布', r825.bySubject, { 化学: 15, 生物: 251, 数学: 76, 物理: 363, 语文: 46, 英语: 68, 未分科: 6 });
eq('825 gatePass=825', r825.gatePass, 825);
eq('825 gateFail=0', r825.gateFail, 0);
eq('825 extractionFailures=0', r825.extractionFailures, 0);
eq('825 空字段无 reason=0', r825.emptyWithoutReason, 0);
eq('825 模板异常=0', r825.templateAnomalies.length, 0);
eq('825 切片+parts 逐字子串检查=9736', r825.substringChecks, 9736);
eq('825 严格门禁（original.gaokao 逐字 + longSlice）失败=0', r825.sliceFails.length, 0);
eq('825 切片数=7934', r825.slices, 7934);
eq('825 模板 parts 数=1802', r825.parts, 1802);
eq('825 stats 基线', r825.stats, { stepsMissing: 13, stepsSingle: 98, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 192, noKeyStepPhrase: 13, noCommonPitfallPhrase: 30, noQuote: 335, longSlice: 0 });
eq('825 字段 maxLen 基线', r825.fieldMax, { angles: 118, steps: 89, pitfalls: 71, motherQuestions: 118, examples: 81 });
eq('825 字段切片数基线', r825.fieldCount, { angles: 1666, steps: 1802, pitfalls: 2640, motherQuestions: 884, examples: 942 });
eq('825 maxSlice=118（YY-B01-08/angles）', r825.max, { length: 118, cardId: 'YY-B01-08', fieldKey: 'angles', field: '考察角度' });
eq('825 超120切片=0', r825.over120, 0);
eq('825 longSlice=0', r825.stats.longSlice, 0);
eq('825 模板 parts 直方图', r825.hist, { 1: 98, 2: 470, 3: 214, 4: 28, 5: 2, null: 13 });
eq('825 重切模拟：raw 超120=8 切片/4 卡', [r825.rawOver120, r825.rawOver120Cards.size], [8, 4]);
eq('825 重切模拟：重切后 max=102、超120=0', [r825.resplitAfterMax, r825.resplitAfterOver120], [102, 0]);
eq('825 重切 8 条明细（4 卡 × angles+motherQuestions，before/pieces/afterMax/longSlice）', r825.resplitItems, [
  { cardId: 'YY-B02-01', subject: '英语', fieldKey: 'angles', before: 133, pieces: [21, 99, 11], afterMax: 99, longSlice: false },
  { cardId: 'YY-B02-01', subject: '英语', fieldKey: 'motherQuestions', before: 133, pieces: [21, 99, 11], afterMax: 99, longSlice: false },
  { cardId: 'YY-B02-06', subject: '英语', fieldKey: 'angles', before: 127, pieces: [11, 102, 12], afterMax: 102, longSlice: false },
  { cardId: 'YY-B02-06', subject: '英语', fieldKey: 'motherQuestions', before: 127, pieces: [11, 102, 12], afterMax: 102, longSlice: false },
  { cardId: 'YY-B02-07', subject: '英语', fieldKey: 'angles', before: 134, pieces: [35, 86, 11], afterMax: 86, longSlice: false },
  { cardId: 'YY-B02-07', subject: '英语', fieldKey: 'motherQuestions', before: 134, pieces: [35, 86, 11], afterMax: 86, longSlice: false },
  { cardId: 'YY-B02-10', subject: '英语', fieldKey: 'angles', before: 124, pieces: [33, 79, 10], afterMax: 79, longSlice: false },
  { cardId: 'YY-B02-10', subject: '英语', fieldKey: 'motherQuestions', before: 124, pieces: [33, 79, 10], afterMax: 79, longSlice: false }
]);
{
  const four = pop.filter((x) => ['YY-B02-01', 'YY-B02-06', 'YY-B02-07', 'YY-B02-10'].includes(x.card.id));
  const shapes = four.map((x) => { const f = p.extractFieldsV02(String(x.card.gsrc?.gaokao ?? '')); return { id: x.card.id, subject: x.subject, a: f.angles.length, m: f.motherQuestions.length, same: f.motherQuestions.every((q, j) => f.angles[j] && q.text === f.angles[j].text) }; });
  ok('YY-B02 四卡实况：motherQuestions=angles 前三片（同文载体句重切），非重复编造', shapes.length === 4 && shapes.every((z) => z.subject === '英语' && z.a === 4 && z.m === 3 && z.same), JSON.stringify(shapes));
}
eq('825 重切模拟：重切后 max=102、超120=0', [r825.resplitAfterMax, r825.resplitAfterOver120], [102, 0]);
eq('825 源文件 sha256 前后一致', after825, beforePilot);
eq('825 源文件数=44', Object.keys(after825).length, 44);
eq('825 复演统计与 v0.2 报告基线一致：totals', [r825.total, r825.gatePass, r825.gateFail, r825.extractionFailures, r825.emptyWithoutReason, JSON.stringify(r825.bySubject)], [v02Report.totals.gaokaoOver150, v02Report.totals.gatePass, v02Report.totals.gateFail, v02Report.totals.extractionFailures, v02Report.totals.emptyWithoutReason, JSON.stringify(v02Report.totals.bySubject)]);
eq('825 复演统计与 v0.2 报告基线一致：stats', r825.stats, v02Report.totals.stats);
eq('825 复演统计与 v0.2 报告基线一致：maxSlice/totalSlices/模板直方图', [r825.max.length, r825.max.cardId, r825.max.fieldKey, r825.slices, JSON.stringify(r825.hist)], [v02Report.slices.maxSlice.length, v02Report.slices.maxSlice.cardId, v02Report.slices.maxSlice.fieldKey, v02Report.slices.totalSlices, JSON.stringify(v02Report.templates.histogram)]);
eq('825 复演统计与 v0.2 报告基线一致：resplit', [r825.rawOver120, r825.rawOver120Cards.size, r825.resplitAfterMax, r825.resplitAfterOver120], [v02Report.slices.resplit.rawSlicesOver120, v02Report.slices.resplit.cardCount, v02Report.slices.resplit.afterMaxLen, v02Report.slices.resplit.afterOver120]);
eq('825 源文件哈希与 v0.2 报告基线一致', after825, v02Report.meta.sourceHashesBefore);

// ============================================================
// 4. dry-run 不落盘 + 默认写本目录（确定性）
// ============================================================
const pilotPath = hereFile(FILES.pilot);
const pilotShaBefore = fileSha(pilotPath);
const pipelineShaBefore = fileSha(paths.pipeline);
const buildShaBefore = fileSha(hereFile(FILES.build));
const srcBeforeSpawn = p.hashSourceFiles(WS);
const rDry = spawnSync(process.execPath, [hereFile(FILES.build), '--dry-run'], { cwd: HERE, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
ok('dry-run 退出码=0', rDry.status === 0, String(rDry.stderr || '').slice(0, 300));
ok('dry-run 输出含 DRY-RUN 未写文件', /DRY-RUN/.test(rDry.stdout) && /未写文件/.test(rDry.stdout), rDry.stdout.split('\n')[0]);
ok('dry-run 输出 v01ItemsDiff=0 且 v02SnapshotItemsDiff=0', /v01ItemsDiff=0/.test(rDry.stdout) && /v02SnapshotItemsDiff=0/.test(rDry.stdout));
eq('dry-run 后 pilot 文件字节未变', fileSha(pilotPath), pilotShaBefore);
const rWrite = spawnSync(process.execPath, [hereFile(FILES.build)], { cwd: HERE, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
ok('默认运行退出码=0', rWrite.status === 0, String(rWrite.stderr || '').slice(0, 300));
ok('默认运行输出 WROTE pilot-100.v0.2.draft.json', /WROTE pilot-100\.v0\.2\.draft\.json/.test(rWrite.stdout));
ok('默认运行输出 v01ItemsDiff=0 且 v02SnapshotItemsDiff=0', /v01ItemsDiff=0/.test(rWrite.stdout) && /v02SnapshotItemsDiff=0/.test(rWrite.stdout));
eq('默认运行后 pilot 字节确定性一致（sha256 未变）', fileSha(pilotPath), pilotShaBefore);
eq('spawn 测试后 44 源文件哈希未变', p.hashSourceFiles(WS), srcBeforeSpawn);
eq('spawn 测试后 pipeline-v0.2.mjs 未改（只读）', fileSha(paths.pipeline), pipelineShaBefore);
eq('spawn 测试后 build-formal-candidate.mjs 未改', fileSha(hereFile(FILES.build)), buildShaBefore);
eq('spawn 测试后 schema.v0.2 未改', fileSha(schemaPath), schemaShaStart);
eq('spawn 测试后本目录文件集未变（无多余产物）', dirList(HERE), EXPECTED_FILES);
eq('源文件 mtime 均早于 2026-12-29（只读未触）', p.listSourceFiles(WS).filter((rel) => fs.statSync(path.join(WS, rel)).mtimeMs > Date.parse('2026-12-29T00:00:00+08:00')), []);
ok('content/knowledge 无本棒写入痕迹（未写 content 声明核验：44 源哈希与 v0.2 基线一致）', isDeepStrictEqual(after825, v02Report.meta.sourceHashesBefore));

// ============================================================
// 5. 外部回归（只读前棒校验脚本；若前棒目录在则必跑）
// ============================================================
const extPilot = path.join(P200.pilot, 'check-pilot.mjs');
if (fs.existsSync(extPilot)) {
  const r1 = spawnSync(process.execPath, [extPilot], { cwd: P200.pilot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  ok('外部回归：前棒 check-pilot.mjs exit 0', r1.status === 0, String(r1.stderr || r1.stdout || '').slice(-300));
  ok('外部回归：前棒 check-pilot.mjs 报告 PASS', /check-pilot: PASS/.test(r1.stdout), String(r1.stdout).split('\n').slice(-1)[0]);
}
const extRehearse = path.join(P200.rehearse, 'check-rehearsal.mjs');
if (fs.existsSync(extRehearse)) {
  const r2 = spawnSync(process.execPath, [extRehearse], { cwd: P200.rehearse, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  ok('外部回归：825 预演 check-rehearsal.mjs exit 0', r2.status === 0, String(r2.stderr || r2.stdout || '').slice(-300));
}

// ============================================================
// 汇总输出
// ============================================================
const total = pass + fail;
console.log('===== P-206 正式第一棒候选包 · check-formal-pack =====');
console.log('paths: ' + JSON.stringify({ ws: WS, pipeline: paths.pipeline, schema: paths.schema, sample: paths.sample, v01Pilot: paths.v01Pilot }));
console.log('schema.v0.2.draft.json: ' + JSON.stringify({ bytes: fs.statSync(schemaPath).size, sha256: fileSha(schemaPath) }));
console.log('pilot-100.v0.2.draft.json: ' + JSON.stringify({ bytes: fs.statSync(pilotPath).size, sha256: fileSha(pilotPath), items: pilot.items.length, v01Diff: pilotDiffV01, snapshotDiff: pilotDiffSnap }));
console.log('pilot-100 stats: ' + JSON.stringify({ slices: pilotStats.slices, parts: pilotStats.parts, substringChecks: pilotStats.substringChecks, max: pilotStats.max, over120: pilotStats.over120, longSlice: pilotStats.longSlice, hist: pilotStats.hist }));
console.log('825 rehearsal: ' + JSON.stringify({ total: r825.total, gatePass: r825.gatePass, gateFail: r825.gateFail, bySubject: r825.bySubject, slices: r825.slices, parts: r825.parts, substringChecks: r825.substringChecks, max: r825.max, over120: r825.over120, longSlice: r825.stats.longSlice, hist: r825.hist, stats: r825.stats, resplit: { rawOver120: r825.rawOver120, cards: r825.rawOver120Cards.size, afterMax: r825.resplitAfterMax, afterOver120: r825.resplitAfterOver120 } }));
console.log('825 重切 8 条明细（code 重算）：' + JSON.stringify(r825.resplitItems));
if (failures.length) {
  console.log('FAILURES (' + failures.length + '):');
  for (const f of failures.slice(0, 40)) console.log('  ✗ ' + f);
}
console.log(`check-formal-pack: ${fail === 0 ? 'PASS' : 'FAIL'}（通过 ${pass} / 共 ${total}，失败 ${fail}）`);
process.exit(fail === 0 ? 0 : 1);