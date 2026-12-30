// 只读验证：node verify-plan.mjs
// 校验 P-200 冻结期 P-206 回填 29 条「源级修复方案」plan.json。
// 不写任何 content/**、回执/P-206/**、回执/P-209/** 或状态文件；只在内存中模拟板源改动 + v0.3 规则重建。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadBoardCards, loadRecords, splitTop, extractCustom, norm, isSub } from './lab.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = 'E:/高中系统工程/学业工作台';
const PROJ = `${WS}/盘点/项目体系`;
const plan = JSON.parse(fs.readFileSync(path.join(HERE, 'plan.json'), 'utf8'));
const draft = JSON.parse(fs.readFileSync(`${PROJ}/回执/P-200/proposals/20261230-P206回填29条修复数据-草案.json`, 'utf8'));
const pipeline = await import(pathToFileURL(`${PROJ}/回执/P-206/pipeline-v0.2.mjs`).href);
const rendererMod = await import(pathToFileURL(`${PROJ}/回执/P-206/e04/render-exam-method.js`).href);
const renderExamMethod = rendererMod.renderExamMethod;
const cards = loadBoardCards();
const recs = loadRecords();
const recById = new Map(recs.map((r) => [r.id, r]));

let pass = 0;
let fail = 0;
const failures = [];
function check(name, cond, detail = '') {
  if (cond) { pass += 1; console.log('  PASS ' + name); }
  else { fail += 1; failures.push(name + (detail ? ' :: ' + detail : '')); console.log('  FAIL ' + name + (detail ? ' :: ' + detail : '')); }
}

function getCardField(card, field) {
  if (field === 'disp_name') return card.disp_name;
  const parts = field.split('.');
  let cur = card;
  for (const p of parts) cur = cur?.[p];
  return cur;
}
function replaceAllOnce(text, oldS, newS) {
  const idx = text.indexOf(oldS);
  if (idx < 0) throw new Error('old not found');
  if (text.indexOf(oldS, idx + 1) !== -1) throw new Error('old not unique');
  return text.slice(0, idx) + newS + text.slice(idx + oldS.length);
}
function expandSlices(slices, threshold = 120) {
  const out = [];
  for (const s of slices || []) {
    if (s.text.length <= threshold) { out.push(s); continue; }
    let parts = splitTop(s.text, '，,；;', { brackets: true });
    parts = parts.flatMap((p) => (p.length > threshold ? splitTop(p, '、', { brackets: true }) : [p]));
    for (const p of parts) { const item = { text: p, evidence: p }; if (p.length > threshold) item.longSlice = true; out.push(item); }
  }
  return out;
}
function fieldExtract(ga, opts) {
  const raw = extractCustom(ga, opts);
  for (const k of ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples']) raw[k] = expandSlices(raw[k], 120);
  if (opts.exampleOverride) raw.examples = opts.exampleOverride.map((t) => ({ text: t, evidence: t }));
  const fields = { angles: raw.angles, steps: raw.steps, template: null, pitfalls: raw.pitfalls, motherQuestions: raw.motherQuestions, examples: raw.examples };
  if (fields.steps.length >= 1) { const parts = fields.steps.map((s) => s.text); fields.template = { text: parts.join(' → '), parts }; }
  else fields.stepsMissingReason = '原文无「关键一步是」步骤句；不补写步骤';
  if (!fields.pitfalls.length) fields.pitfallsMissingReason = '原文无「常见易错」或「易错/边界」段；不编造';
  if (!fields.motherQuestions.length) fields.motherQuestionsMissingReason = '原文无引号题干且无「题干」分句；不自造母题';
  if (!fields.examples.length) fields.examplesMissingReason = '原文未列举具体示例片段；不补写';
  return fields;
}

console.log('== 1. 方案覆盖 29 条 ==');
check('plan.schema 正确', plan.schema === 'shouzhong/p200/p206-source-fix-plan/v0.1');
check('计划条目数=29', plan.items.length === 29, String(plan.items.length));
const draftIds = draft.items.map((x) => x.id).sort();
const planIds = plan.items.map((x) => x.id).sort();
check('覆盖草案 29 个 ID 完全一致', JSON.stringify(draftIds) === JSON.stringify(planIds));
const kindCount = {};
for (const x of plan.items) kindCount[x.kind] = (kindCount[x.kind] || 0) + 1;
check('kind 计数 23/2/4', kindCount.FIELD_FIX === 23 && kindCount.TEXT_REPLACEMENT === 2 && kindCount.NAME_FIX === 4, JSON.stringify(kindCount));

console.log('== 2. 板源原串存在 & 单次命中 ==');
const virtualGaCache = new Map();
let oldMissing = 0; let oldNotUnique = 0;
for (const e of plan.sourceEdits) {
  const hit = cards.get(e.cardId);
  if (!hit) { oldMissing += 1; continue; }
  const cur = getCardField(hit.card, e.field);
  if (typeof cur !== 'string' || !cur.includes(e.old)) { oldMissing += 1; console.log('    missing old', e.id, e.cardId, e.field); }
  else {
    const first = cur.indexOf(e.old);
    if (cur.indexOf(e.old, first + 1) !== -1) { oldNotUnique += 1; console.log('    duplicate old', e.id); }
  }
}
check('20 处源编辑的 old 原串均在板源原字段中', oldMissing === 0, 'missing=' + oldMissing);
check('每处 old 原串单次命中', oldNotUnique === 0, 'dup=' + oldNotUnique);

// 构建内存虚拟板源
const editedCardFields = new Map(); // `${cardId}.${field}` -> newValue
for (const e of plan.sourceEdits) {
  const hit = cards.get(e.cardId);
  const key = `${e.cardId}.${e.field}`;
  const cur = editedCardFields.get(key) ?? getCardField(hit.card, e.field);
  if (!cur.includes(e.old)) throw new Error('apply old not found ' + e.id);
  editedCardFields.set(key, replaceAllOnce(cur, e.old, e.new));
}
function virtualGa(cardId) {
  if (virtualGaCache.has(cardId)) return virtualGaCache.get(cardId);
  const hit = cards.get(cardId);
  const ga = editedCardFields.get(`${cardId}.gsrc.gaokao`) ?? hit.card.gsrc.gaokao;
  virtualGaCache.set(cardId, ga);
  return ga;
}
function virtualName(cardId) {
  return editedCardFields.get(`${cardId}.disp_name`) ?? cards.get(cardId).card.disp_name;
}

console.log('== 3. 目标经 validateFields / 逐字子串检查 ==');
const stepGuardsByCard = new Map();
for (const g of plan.pipelineRules.find((r) => r.id === 'R3').guards) stepGuardsByCard.set(g.cardId, [g.anchor]);
const exampleByCard = new Map();
for (const g of plan.pipelineRules.find((r) => r.id === 'R4').guards) exampleByCard.set(g.cardId, g.targets);

let targetSubFail = 0;
const sampleTargets = [];
for (const item of plan.items) {
  const rec = recById.get(item.id);
  const hit = cards.get(item.cardId);
  if (item.kind === 'FIELD_FIX') {
    const ga = virtualGa(item.cardId);
    for (const sub of item.targetSubstrings) {
      if (!isSub(ga, sub)) { targetSubFail += 1; console.log('    target not substring', item.id, sub.slice(0, 30)); }
      if (sub.length > 120) { targetSubFail += 1; console.log('    target >120', item.id, sub.length); }
    }
  } else if (item.kind === 'TEXT_REPLACEMENT') {
    const ga = virtualGa(item.cardId);
    for (const [oldS, newS] of item.pairs) {
      if (ga.includes(oldS)) { targetSubFail += 1; console.log('    typo old still present', item.id); }
    }
    for (const sub of item.targetSubstrings) if (!isSub(ga, sub)) { targetSubFail += 1; console.log('    REPL target not substring', item.id); }
  } else if (item.kind === 'NAME_FIX') {
    if (virtualName(item.cardId) !== item.targetName) { targetSubFail += 1; console.log('    name mismatch', item.id); }
  }
}
check('29 条目标文本（文本/字段/名字）在改后板源中逐字存在', targetSubFail === 0, 'fail=' + targetSubFail);

// 模拟 v0.3 全量重建
function computeStats(records) {
  const stats = { total: records.length, slices: { angles: 0, steps: 0, pitfalls: 0, motherQuestions: 0, examples: 0, total: 0 }, templateParts: 0, maxSlice: { length: 0, id: '', field: '' }, over120: 0, longSlice: 0, stepsMissing: 0, stepsSingle: 0, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 0 };
  for (const r of records) {
    const f = r.fields || {};
    if (!f.steps || f.steps.length === 0) stats.stepsMissing += 1;
    if (f.steps && f.steps.length === 1) stats.stepsSingle += 1;
    if (!f.pitfalls || f.pitfalls.length === 0) stats.pitfallsMissing += 1;
    if (!f.motherQuestions || f.motherQuestions.length === 0) stats.motherMissing += 1;
    if (!f.examples || f.examples.length === 0) stats.examplesMissing += 1;
    for (const k of ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples']) {
      for (const s of f[k] || []) {
        stats.slices[k] += 1; stats.slices.total += 1;
        const len = String(s.text ?? '').length;
        if (len > stats.maxSlice.length) stats.maxSlice = { length: len, id: r.id, field: k };
        if (len > 120) stats.over120 += 1;
        if (s.longSlice) stats.longSlice += 1;
      }
    }
    if (f.template && Array.isArray(f.template.parts)) stats.templateParts += f.template.parts.length;
  }
  return stats;
}
function textBlocks(html) {
  const s = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '');
  return s.split(/<[^>]+>/).map((x) => x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
function renderStats(records) {
  let total = 0, max = 0, over = 0, missing = 0, errors = 0;
  for (const r of records) {
    let html = '';
    try { html = renderExamMethod(r); } catch { errors += 1; continue; }
    const blocks = textBlocks(html);
    total += blocks.length;
    for (const b of blocks) { if (b.length > max) max = b.length; if (b.length > 120) over += 1; }
    missing += (html.match(/data-missing="1"/g) || []).length;
  }
  return { total, max, over, missing, errors };
}

const simulated = [];
let validateFail = 0;
let gaSubFail = 0;
for (const r of recs) {
  const cardId = r.cardId;
  const ga = virtualGa(cardId);
  const opts = { brackets: true, pitSemi: true, stepProtect: stepGuardsByCard.get(cardId) || [], exampleOverride: exampleByCard.get(cardId) || null };
  const fields = fieldExtract(ga, opts);
  const hit = cards.get(cardId);
  const gForValidate = { ...hit.card.gsrc, gaokao: ga };
  const vf = pipeline.validateFields(fields, ga, gForValidate, 120);
  if (vf.length) { validateFail += 1; console.log('    validateFields FAIL', r.id, vf.join('|')); }
  // check-exam-structured 更严格：仅以 original.gaokao 做子串判定
  for (const k of ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples']) {
    for (const s of fields[k] || []) {
      if (!isSub(ga, s.text) || !isSub(ga, s.evidence)) { gaSubFail += 1; console.log('    ga-only sub FAIL', r.id, k, s.text.slice(0, 30)); }
      if (s.text.length > 120) { gaSubFail += 1; console.log('    >120', r.id, k); }
    }
  }
  const simRec = { ...r, name: virtualName(cardId), original: { ...r.original, gaokao: ga }, fields };
  simulated.push(simRec);
}
check('模拟重建 825 条全部通过 pipeline.validateFields', validateFail === 0, 'fail=' + validateFail);
check('模拟重建 825 条全部通过 check 的更严格 gaokao-only 子串检查', gaSubFail === 0, 'fail=' + gaSubFail);

console.log('== 4. 重建后 29 条掩码等于目标、其余 796 条零漂移 ==');
let targetFail = 0; let drift = 0;
for (const r of recs) {
  const sim = simulated.find((x) => x.id === r.id);
  const item = plan.items.find((x) => x.id === r.id);
  if (item) {
    if (item.kind === 'FIELD_FIX') {
      for (const [k, v] of Object.entries(item.fields)) {
        const got = JSON.stringify(sim.fields[k]);
        const exp = JSON.stringify(v.next.map((text) => ({ text, evidence: text })));
        if (got !== exp) { targetFail += 1; console.log('    target mismatch', r.id, k); }
        if (k === 'steps') {
          const expT = { text: v.next.join(' → '), parts: [...v.next] };
          if (JSON.stringify(sim.fields.template) !== JSON.stringify(expT)) { targetFail += 1; console.log('    template mismatch', r.id); }
        }
      }
    } else if (item.kind === 'TEXT_REPLACEMENT') {
      // 重建结果应与策划下的文本替换后记录一致：原串不再出现为新串
      const bad = JSON.stringify(sim.fields).includes(item.pairs[0][0]);
      if (bad) { targetFail += 1; console.log('    replacement old remains', r.id); }
    } else if (item.kind === 'NAME_FIX') {
      if (sim.name !== item.targetName) { targetFail += 1; console.log('    name mismatch', r.id); }
    }
  } else {
    const keys = ['angles', 'steps', 'template', 'pitfalls', 'motherQuestions', 'examples'];
    for (const k of keys) {
      if (JSON.stringify(sim.fields[k]) !== JSON.stringify(r.fields[k])) { drift += 1; console.log('    collateral drift', r.id, k); }
    }
    if (sim.name !== r.name) { drift += 1; }
  }
}
check('29 条字段修复/文本替换/名称修复达到草案目标', targetFail === 0, 'fail=' + targetFail);
check('非 29 条 796 条记录零漂移', drift === 0, 'drift=' + drift);

console.log('== 5. 重建后统计与 check-exam-structured 影响 ==');
const beforeStats = computeStats(recs);
const afterStats = computeStats(simulated);
const beforeRender = renderStats(recs);
const afterRender = renderStats(simulated);
console.log('  before stats=' + JSON.stringify(beforeStats));
console.log('  after  stats=' + JSON.stringify(afterStats));
console.log('  before render=' + JSON.stringify(beforeRender));
console.log('  after  render=' + JSON.stringify(afterRender));
check('变更前统计=plan.rebuildImpact.statsBefore', JSON.stringify({ slicesTotal: beforeStats.slices.total, templateParts: beforeStats.templateParts, maxSlice: beforeStats.maxSlice.length, over120: beforeStats.over120, longSlice: beforeStats.longSlice, stepsMissing: beforeStats.stepsMissing, stepsSingle: beforeStats.stepsSingle, pitfallsMissing: beforeStats.pitfallsMissing, motherMissing: beforeStats.motherMissing, examplesMissing: beforeStats.examplesMissing, textBlockTotal: beforeRender.total, maxBlock: beforeRender.max, missingPlaceholders: beforeRender.missing }) === JSON.stringify(plan.rebuildImpact.statsBefore));
check('变更后统计=plan.rebuildImpact.statsAfter', JSON.stringify({ slicesTotal: afterStats.slices.total, templateParts: afterStats.templateParts, maxSlice: afterStats.maxSlice.length, over120: afterStats.over120, longSlice: afterStats.longSlice, stepsMissing: afterStats.stepsMissing, stepsSingle: afterStats.stepsSingle, pitfallsMissing: afterStats.pitfallsMissing, motherMissing: afterStats.motherMissing, examplesMissing: afterStats.examplesMissing, textBlockTotal: afterRender.total, maxBlock: afterRender.max, missingPlaceholders: afterRender.missing, gaokaoSubChecks: afterStats.slices.total * 2 + afterStats.templateParts }) === JSON.stringify(plan.rebuildImpact.statsAfter));
check('check 中 60 项里仅 2 项字面基线需更新（stepsSingle 99 / textBlockTotal 40293）', plan.rebuildImpact.checkAssertionsRequiringBaselineUpdate.length === 2 && afterStats.stepsSingle === 99 && afterRender.total === 40293 && afterStats.maxSlice.length === 118 && afterStats.stepsMissing === 13 && afterStats.examplesMissing === 192 && afterStats.pitfallsMissing === 0 && afterStats.motherMissing === 0 && afterRender.missing === 218 && afterRender.max === 118 && afterRender.errors === 0);

console.log('== 6. 规则锚点存在性 ==');
let anchorFail = 0;
for (const g of plan.pipelineRules.find((r) => r.id === 'R3').guards) {
  if (!isSub(virtualGa(g.cardId), g.anchor)) { anchorFail += 1; console.log('    missing step anchor', g.id); }
}
for (const g of plan.pipelineRules.find((r) => r.id === 'R4').guards) {
  for (const t of g.targets) if (!isSub(virtualGa(g.cardId), t)) { anchorFail += 1; console.log('    missing example anchor', g.id, t.slice(0, 24)); }
}
check('R3/R4 源锚点均逐字存在于改后板源 gaokao', anchorFail === 0, 'fail=' + anchorFail);

console.log('\nverify-plan: ' + (fail === 0 ? `PASS（${pass}/${pass}）` : `FAIL（通过 ${pass} / 共 ${pass + fail}，失败 ${fail}）`));
if (fail) { for (const f of failures) console.log('- ' + f); process.exit(1); }