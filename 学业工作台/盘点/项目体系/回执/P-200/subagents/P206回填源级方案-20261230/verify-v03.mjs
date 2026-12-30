// 只读验证 P-206 v0.3 草案实现层：
//   node verify-v03.mjs
// 使用同目录 pipeline-v0.3.draft.mjs（官方 pipeline-v0.2.mjs 的副本 + R1–R4），
// 将 plan.json 的 sourceEdits 应用到内存板源副本（不写盘），对 825 条全量抽取并断言。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = 'E:/高中系统工程/学业工作台';
const PROJ = `${WS}/盘点/项目体系`;
const plan = JSON.parse(fs.readFileSync(path.join(HERE, 'plan.json'), 'utf8'));
const draftData = JSON.parse(fs.readFileSync(`${PROJ}/回执/P-200/proposals/20261230-P206回填29条修复数据-草案.json`, 'utf8'));

const draftPipe = await import(pathToFileURL(path.join(HERE, 'pipeline-v0.3.draft.mjs')).href);
const official = await import(pathToFileURL(`${PROJ}/回执/P-206/pipeline-v0.2.mjs`).href);
const rendererMod = await import(pathToFileURL(`${PROJ}/回执/P-206/e04/render-exam-method.js`).href);
const renderExamMethod = rendererMod.renderExamMethod;

let pass = 0;
let fail = 0;
const failures = [];
function check(name, cond, detail = '') {
  if (cond) { pass += 1; console.log('  PASS ' + name); }
  else { fail += 1; failures.push(name + (detail ? ' :: ' + detail : '')); console.log('  FAIL ' + name + (detail ? ' :: ' + detail : '')); }
}

// ---------- 0. draft 文件与官方脚本 ----------
console.log('== 0. draft 管线与官方隔离 ==');
check('pipeline-v0.3.draft.mjs 存在且 EXTRACTOR_VERSION=v0.3-draft', draftPipe.EXTRACTOR_VERSION === 'v0.3-draft');
check('官方 pipeline-v0.2.mjs 仍为 v0.2-candidate（未改官方）', official.EXTRACTOR_VERSION === 'v0.2-candidate');
check('draft 导出 R3/R4 表：2 条步骤保护 + 10 条示例修订', Object.keys(draftPipe.STEP_PROTECT_ANCHORS).length === 2 && Object.keys(draftPipe.EXAMPLE_REVISIONS).length === 10);

// ---------- 1. 读当前正式记录（仅读） ----------
const EDIR = `${WS}/content/knowledge/exam-structured`;
const currentById = new Map();
for (const code of ['YW', 'SX', 'YY', 'WL', 'HX', 'SW', 'unassigned']) {
  const doc = JSON.parse(fs.readFileSync(`${EDIR}/${code}.json`, 'utf8'));
  for (const r of doc.records || []) currentById.set(r.id, r);
}
check('当前正式记录 825 条', currentById.size === 825, String(currentById.size));

// ---------- 2. 应用 sourceEdits 到内存板源副本 ----------
console.log('== 1. 内存板源副本应用 20 处 sourceEdits（不写盘） ==');
const population = draftPipe.listPopulation(WS); // 官方口径：boards + unassigned，ga>150
const virtualHits = population.map((hit) => ({ ...hit, card: JSON.parse(JSON.stringify(hit.card)) }));
const vhitById = new Map(virtualHits.map((h) => [h.card.id, h]));
let editFail = 0;
for (const e of plan.sourceEdits) {
  const hit = vhitById.get(e.cardId);
  if (!hit) { editFail += 1; console.log('    no virtual card', e.cardId); continue; }
  let cur;
  if (e.field === 'disp_name') cur = hit.card.disp_name;
  else if (e.field === 'gsrc.gaokao') cur = hit.card.gsrc?.gaokao;
  else { editFail += 1; continue; }
  if (typeof cur !== 'string' || !cur.includes(e.old)) { editFail += 1; console.log('    old missing', e.id, e.cardId, e.field); continue; }
  const first = cur.indexOf(e.old);
  if (cur.indexOf(e.old, first + 1) !== -1) { editFail += 1; console.log('    old duplicate', e.id); continue; }
  const next = cur.slice(0, first) + e.new + cur.slice(first + e.old.length);
  if (e.field === 'disp_name') hit.card.disp_name = next;
  else hit.card.gsrc.gaokao = next;
}
check('20 处 sourceEdits 全部单次命中并应用到内存副本', editFail === 0 && plan.sourceEdits.length === 20, 'fail=' + editFail + ' n=' + plan.sourceEdits.length);
check('内存板源仍 825 张且 gaokao>150', virtualHits.length === 825 && virtualHits.every((h) => String(h.card.gsrc?.gaokao ?? '').length > 150));

// ---------- 3. 用 draft pipeline 全量构建 825 条 ----------
console.log('== 2. draft pipeline 全量抽取 825 条 ==');
const built = virtualHits.map((hit, i) => draftPipe.buildRecord(i + 1, hit, draftPipe.LONG_SLICE_THRESHOLD));
check('抽取记录数 825 / ID 唯一', built.length === 825 && new Set(built.map((r) => r.id)).size === 825);
const builtByCardId = new Map(built.map((r) => [r.cardId, r]));
check('每张卡对应记录 ID 与现网 exam-structured 一致', built.every((r) => currentById.get(r.id)?.cardId === r.cardId));

// ---------- 4. 29 条达草案目标 / 其余 796 条零漂移 ----------
console.log('== 3. 29 条达目标 + 796 条零漂移 ==');
function replaceInFields(fields, pairs) {
  const f = JSON.parse(JSON.stringify(fields));
  for (const k of ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples']) {
    if (!Array.isArray(f[k])) continue;
    f[k] = f[k].map((s) => ({ ...s, text: s.text.split(pairs[0][0]).join(pairs[0][1]), evidence: s.evidence.split(pairs[0][0]).join(pairs[0][1]) }));
  }
  if (f.template && Array.isArray(f.template.parts)) {
    f.template.parts = f.template.parts.map((p) => p.split(pairs[0][0]).join(pairs[0][1]));
    f.template.text = f.template.parts.join(' → ');
  }
  return f;
}
let targetFail = 0;
let driftFail = 0;
const targetIds = new Set(plan.items.map((x) => x.id));
for (const item of plan.items) {
  const r = builtByCardId.get(item.cardId);
  const cur = currentById.get(item.id);
  if (!r) { targetFail += 1; console.log('    no built record', item.id); continue; }
  if (item.kind === 'FIELD_FIX') {
    for (const [k, v] of Object.entries(item.fields)) {
      const got = JSON.stringify(r.fields[k]);
      const exp = JSON.stringify(v.next.map((text) => ({ text, evidence: text })));
      if (got !== exp) { targetFail += 1; console.log('    target mismatch', item.id, k); }
      if (k === 'steps') {
        const expT = { text: v.next.join(' → '), parts: [...v.next] };
        if (JSON.stringify(r.fields.template) !== JSON.stringify(expT)) { targetFail += 1; console.log('    template mismatch', item.id); }
      }
    }
  } else if (item.kind === 'TEXT_REPLACEMENT') {
    const expFields = replaceInFields(cur.fields, item.pairs);
    if (JSON.stringify(r.fields) !== JSON.stringify(expFields)) { targetFail += 1; console.log('    TEXT fields mismatch', item.id); }
    if (JSON.stringify(r.fields).includes(item.pairs[0][0])) { targetFail += 1; console.log('    TEXT old remains', item.id); }
  } else if (item.kind === 'NAME_FIX') {
    if (r.name !== item.targetName) { targetFail += 1; console.log('    NAME mismatch', item.id); }
  }
}
for (const cur of currentById.values()) {
  if (targetIds.has(cur.id)) continue;
  const r = builtByCardId.get(cur.cardId);
  if (!r) { driftFail += 1; continue; }
  if (r.name !== cur.name || JSON.stringify(r.fields) !== JSON.stringify(cur.fields) || JSON.stringify(r.flags) !== JSON.stringify(cur.flags)) {
    driftFail += 1;
    if (driftFail <= 5) console.log('    drift', cur.id, cur.cardId);
  }
}
check('29 条达到草案目标（fields/template/name/TEXT 替换）', targetFail === 0, 'fail=' + targetFail);
check('其余 796 条零漂移（name/fields/flags）', driftFail === 0, 'fail=' + driftFail);

// ---------- 5. 825 validateFields + gaokao-only 子串检查 ----------
console.log('== 4. 825 validateFields + gaokao-only 子串检查 ==');
let vFail = 0;
let subFail = 0;
for (const r of built) {
  const hit = vhitById.get(r.cardId);
  const ga = String(hit.card.gsrc?.gaokao ?? '');
  const vf = draftPipe.validateFields(r.fields, ga, hit.card.gsrc, draftPipe.LONG_SLICE_THRESHOLD);
  if (vf.length) { vFail += 1; if (vFail <= 5) console.log('    validateFields fail', r.id, vf.join('|')); }
  for (const k of ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples']) {
    for (const s of r.fields[k] || []) {
      if (!draftPipe.isSub(ga, s.text) || !draftPipe.isSub(ga, s.evidence)) { subFail += 1; if (subFail <= 5) console.log('    ga sub fail', r.id, k); }
      if (s.text.length > 120 && s.longSlice !== true) { subFail += 1; }
    }
  }
  if (r.fields.template && Array.isArray(r.fields.template.parts)) {
    for (const p of r.fields.template.parts) if (!draftPipe.isSub(ga, p)) subFail += 1;
  }
}
check('825/825 validateFields 无失败', vFail === 0, 'fail=' + vFail);
check('825/825 gaokao-only 子串检查无失败（含 template.parts）', subFail === 0, 'fail=' + subFail);

// ---------- 6. 全量 stats 对照 plan.rebuildImpact.statsAfter ----------
console.log('== 5. 全量 stats / E04 文本块 ==');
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
function decodeEntities(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}
function textBlocks(html) {
  const s = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '');
  return s.split(/<[^>]+>/).map(decodeEntities).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
let blockTotal = 0;
let maxBlock = 0;
let missingTotal = 0;
let renderErrors = 0;
for (const r of built) {
  let html = '';
  try { html = renderExamMethod(r); } catch { renderErrors += 1; continue; }
  const blocks = textBlocks(html);
  blockTotal += blocks.length;
  for (const b of blocks) if (b.length > maxBlock) maxBlock = b.length;
  missingTotal += (html.match(/data-missing="1"/g) || []).length;
}
const st = computeStats(built);
console.log('  stats=' + JSON.stringify(st));
console.log('  render=' + JSON.stringify({ blockTotal, maxBlock, missingTotal, renderErrors }));
const sa = plan.rebuildImpact.statsAfter;
check('statsAfter 一致：切片 7896 / 模板 1796 / stepsSingle 99', st.slices.total === 7896 && st.templateParts === 1796 && st.stepsSingle === 99, `${st.slices.total}/${st.templateParts}/${st.stepsSingle}`);
check('statsAfter 一致：textBlockTotal 40293 / maxSlice 118 / over120 0', blockTotal === 40293 && st.maxSlice.length === 118 && st.over120 === 0, `${blockTotal}/${st.maxSlice.length}/${st.over120}`);
check('statsAfter 其他项一致：13/0/0/192、longSlice 0、maxBlock 118、缺失占位 218、渲染无错', st.stepsMissing === 13 && st.pitfallsMissing === 0 && st.motherMissing === 0 && st.examplesMissing === 192 && st.longSlice === 0 && maxBlock === 118 && missingTotal === 218 && renderErrors === 0);
check('stats 其他值与 plan.rebuildImpact.statsAfter 完全一致', sa.slicesTotal === st.slices.total && sa.templateParts === st.templateParts && sa.maxSlice === st.maxSlice.length && sa.over120 === st.over120 && sa.longSlice === st.longSlice && sa.stepsMissing === st.stepsMissing && sa.stepsSingle === st.stepsSingle && sa.pitfallsMissing === st.pitfallsMissing && sa.motherMissing === st.motherMissing && sa.examplesMissing === st.examplesMissing && sa.textBlockTotal === blockTotal && sa.maxBlock === maxBlock && sa.missingPlaceholders === missingTotal);

// ---------- 7. R3/R4 锚点断言触发 ----------
console.log('== 6. R3/R4 锚点断言触发（负向） ==');
let r3Trigger = false;
try {
  const baseGa = vhitById.get('WL-GN-359').card.gsrc.gaokao;
  const badGa = baseGa.replace('这条链，即压阻效应', '这条链：即压阻效应');
  if (badGa === baseGa) throw new Error('fixture not mutated');
  draftPipe.extractFieldsV03(badGa, { cardId: 'WL-GN-359' });
} catch (e) { r3Trigger = /R3 anchor missing/.test(String(e.message)); }
check('R3 锚点缺失时抛 R3 anchor missing', r3Trigger);

let r4Trigger = false;
try {
  const baseGa = vhitById.get('SX-GN-002').card.gsrc.gaokao;
  const anchor = draftPipe.EXAMPLE_REVISIONS['SX-GN-002'][0];
  const badGa = baseGa.split(anchor).join(anchor.replace('二分法', '二分'));
  if (badGa === baseGa) throw new Error('fixture not mutated');
  draftPipe.extractFieldsV03(badGa, { cardId: 'SX-GN-002' });
} catch (e) { r4Trigger = /R4 anchor missing/.test(String(e.message)); }
check('R4 目标缺失时抛 R4 anchor missing', r4Trigger);

// 正向：所有锚点均在改后板源中
let anchorOk = true;
for (const [cardId, anchors] of Object.entries(draftPipe.STEP_PROTECT_ANCHORS)) {
  const ga = vhitById.get(cardId)?.card.gsrc.gaokao ?? '';
  for (const a of anchors) if (!ga.includes(a)) anchorOk = false;
}
for (const [cardId, targets] of Object.entries(draftPipe.EXAMPLE_REVISIONS)) {
  const ga = vhitById.get(cardId)?.card.gsrc.gaokao ?? '';
  for (const t of targets) if (!ga.includes(t) || t.length > 120) anchorOk = false;
}
check('R3/R4 全部源锚点逐字存在于改后板源且 ≤120', anchorOk);

console.log('\nverify-v03: ' + (fail === 0 ? `PASS（${pass}/${pass}）` : `FAIL（通过 ${pass} / 共 ${pass + fail}，失败 ${fail}）`));
if (fail) { for (const f of failures) console.log('- ' + f); process.exit(1); }