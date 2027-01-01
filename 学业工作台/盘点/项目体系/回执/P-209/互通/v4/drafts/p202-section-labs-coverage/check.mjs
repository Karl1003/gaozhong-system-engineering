// P209 互通 v4 草案只读验收：p202-section-labs-coverage
// 只读取目标文件与本目录 draft.json；绝不写盘、不联网、不执行目标项目脚本。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DRAFT_ID = 'p202-section-labs-coverage';
const HERE = path.dirname(fileURLToPath(import.meta.url));

function findRepoRoot(start) {
  let d = start;
  for (let i = 0; i < 14; i++) {
    if (fs.existsSync(path.join(d, '学业工作台', 'content', 'learning', 'section-labs.json'))) return d;
    const parent = path.dirname(d);
    if (parent === d) break;
    d = parent;
  }
  return null;
}
const ROOT = findRepoRoot(HERE);
const P = (rel) => path.join(ROOT, ...rel.split('/'));
const readText = (rel) => { try { return fs.readFileSync(P(rel), 'utf8'); } catch { return null; } };
function readJson(rel) {
  const t = readText(rel);
  if (t === null) return { missing: true };
  try { return { value: JSON.parse(t.replace(/^﻿/, '')) }; } catch (e) { return { parseError: e.message }; }
}
function balancedEnd(text, openIdx) {
  let depth = 0, q = null, esc = false;
  for (let j = openIdx; j < text.length; j++) {
    const c = text[j];
    if (q) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { depth--; if (depth === 0) return j + 1; }
  }
  return -1;
}
const clip = (s, n = 200) => {
  const t = String(s).replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};

const SL = '学业工作台/content/learning/section-labs.json';
const MAP = '学业工作台/content/knowledge/map.json';
const TYPES = '学业工作台/content/learning/types.json';
const CAT = '学业工作台/应用/zones/lab/experiments-data.js';
const PLUGIN = '学业工作台/应用/zones/lab/plugin.json';
const MATH = '学业工作台/应用/zones/lab/math-lab.js';
const TOOLBOX = '学业工作台/content/toolbox/registry.json';
const V3 = '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/互通扩展索引-v3.json';
const CH = '学业工作台/盘点/项目体系/回执/P-209/互通/v4/channels/content-resource/channel.json';
const GAP = '学业工作台/content/learning/section-lab-gaps.v1.json';
const MATH_HTML = '学业工作台/应用/zones/lab/数学演示.html';

let draft = null;
try { draft = JSON.parse(fs.readFileSync(path.join(HERE, 'draft.json'), 'utf8')); } catch { draft = null; }
const dCounts = draft ? {
  fields: (draft.fields || []).length,
  ops: (draft.ops || []).length,
  acceptance: (draft.acceptance || []).length
} : { fields: '?', ops: '?', acceptance: '?' };

const lines = [];
const out = (s) => lines.push(s);
const checks = [];
const add = (id, state, evidence) => checks.push({ id, state, evidence });

const slR = readJson(SL);
const mapR = readJson(MAP);
const typesR = readJson(TYPES);
const pluginR = readJson(PLUGIN);
const toolR = readJson(TOOLBOX);
const v3R = readJson(V3);
const chR = readJson(CH);
const gapR = readJson(GAP);
const catText = readText(CAT);
const mathText = readText(MATH);

const drift = [];
if (!ROOT) drift.push('无法定位仓库根（应含 学业工作台/content/learning/section-labs.json）');
for (const [name, r] of [['section-labs', slR], ['map', mapR], ['types', typesR], ['plugin', pluginR], ['toolbox', toolR], ['v3-index', v3R], ['channel', chR]]) {
  if (r.missing) drift.push(`${name} 缺失`);
  else if (r.parseError) drift.push(`${name} 不可解析：${clip(r.parseError)}`);
}
if (catText === null) drift.push(`实验清单缺失：${CAT}`);
if (mathText === null) drift.push(`math-lab.js 缺失：${MATH}`);

// 实验清单：window.LAB_CATALOG={schema,totals,labs:[...]}
let catalog = null;
if (catText !== null) {
  const b = catText.indexOf('{', catText.indexOf('=', catText.indexOf('window.LAB_CATALOG')));
  const e = balancedEnd(catText, b);
  try { catalog = JSON.parse(catText.slice(b, e)); } catch (err) { drift.push(`LAB_CATALOG 解析失败：${clip(err.message)}`); }
}
const labIds = new Set((catalog?.labs || []).map((l) => l.id));

const mapSec = new Map();
if (mapR.value?.subjects) for (const sub of mapR.value.subjects) for (const c of sub.chapters || []) for (const s of c.sections || [])
  mapSec.set(s.id, { title: s.title, nodes: (s.nodes || []).map((n) => n && n.k).filter(Boolean) });

const links = slR.value?.links || [];
const secIds = [...new Set(links.map((l) => l.secId))].sort();
const byPrefix = {};
for (const s of secIds) byPrefix[s.split('-')[0]] = (byPrefix[s.split('-')[0]] || 0) + 1;
const typesSections = typesR.value?.sections || {};
const unindexed = secIds.filter((s) => !typesSections[s]);

const v3Units = v3R.value?.byUnitId || {};
const unitIds = Object.keys(v3Units).sort();
const boundUnits = [];
const unboundUnits = [];
for (const u of unitIds) {
  const ts = v3Units[u].deepLinkTargets || [];
  if (ts.some((t) => t.targetType === 'lab' && t.clickable === true && t.targetId)) boundUnits.push(u);
  else unboundUnits.push(u);
}

const modules = pluginR.value?.labMath?.modules || [];
const routes = pluginR.value?.labMath?.routes || {};
const toolIds = new Set((toolR.value?.tools || []).map((t) => t.id));

function mathTitle(id) {
  const m = mathText?.match(new RegExp(id + "\\s*:\\s*\\{[^}]*title\\s*:\\s*['\"]([^'\"]+)['\"]"));
  return m ? m[1] : null;
}
const candidatePlan = {
  'SX-3-2': 'func', 'SX-4-2': 'explog', 'SX-4-4': 'explog', 'SX-4-5': 'zero', 'SX-5-4': 'trig'
};

// ---------- C 基线 ----------
{
  const ok = draft && dCounts.fields >= 2 && dCounts.ops >= 2 && dCounts.acceptance >= 3
    && Array.isArray(draft.fromProposals) && draft.fromProposals.includes('p209-v4-c5-p7')
    && draft.schema === 'p209/interop-v4/adoption-draft-v1';
  add('C0', ok ? 'PASS' : 'DRIFT', ok
    ? `draft.json：fields=${dCounts.fields} ops=${dCounts.ops} acceptance=${dCounts.acceptance} fromProposals=[${draft.fromProposals.join(',')}]`
    : 'draft.json 字段或提案 id 不满足契约');
}

{
  const errs = [];
  const nodeBad = [];
  for (const l of links) {
    if (!labIds.has(l.labId)) errs.push(`labId 不在 LAB_CATALOG：${l.secId}→${l.labId}`);
    const m = mapSec.get(l.secId);
    if (!m) { errs.push(`secId 不在 map：${l.secId}`); continue; }
    const set = new Set(m.nodes);
    for (const n of (l.nodeIds || [])) if (!set.has(n)) nodeBad.push(`${l.secId}:${n}`);
  }
  if (nodeBad.length) errs.push(`nodeIds 越界 ${nodeBad.length}：${nodeBad.slice(0, 3).join('；')}`);
  const ok = links.length === 46 && secIds.length === 29
    && JSON.stringify(byPrefix) === JSON.stringify({ HX: 9, SW: 12, WL: 8 }) && errs.length === 0;
  add('C1', ok ? 'PASS' : 'FAIL', ok
    ? `46 links / 29 secId（${JSON.stringify(byPrefix)}）；labId 全在 ${labIds.size} 项 catalog、secId 全在 ${mapSec.size} 节 map、nodeIds 全合法`
    : `基线与预期不符：links=${links.length} secIds=${secIds.length} prefix=${JSON.stringify(byPrefix)}；${errs.slice(0, 5).join('；')}`);
}

{
  const audit = chR.value?.summary?.audits?.sectionLabs;
  const auditOk = audit && audit.links === 46 && audit.distinctSecIds?.length === 29
    && JSON.stringify(audit.byPrefix) === JSON.stringify({ HX: 9, SW: 12, WL: 8 })
    && JSON.stringify(audit.unindexedSecIds?.sort()) === JSON.stringify([...unindexed].sort())
    && JSON.stringify(audit.boundUnits?.sort()) === JSON.stringify([...boundUnits].sort())
    && JSON.stringify(audit.unboundUnits?.sort()) === JSON.stringify([...unboundUnits].sort());
  const ok = unitIds.length === 11 && boundUnits.length === 4 && unboundUnits.length === 7 && auditOk;
  add('C2', ok ? 'PASS' : 'FAIL',
    `v3 在册 ${unitIds.length} 单元；bound=${boundUnits.join(',')}；unbound=${unboundUnits.join(',')}；通道 audits.sectionLabs 一致=${auditOk}`);
}

{
  const missingMod = modules.filter((id) => !routes[id]);
  const titles = Object.values(candidatePlan).map((id) => [id, mathTitle(id)]);
  const noTitle = titles.filter(([, t]) => !t);
  const toolLeak = modules.filter((id) => toolIds.has(id));
  const htmlExists = fs.existsSync(P(MATH_HTML));
  const ok = modules.length === 24 && missingMod.length === 0 && noTitle.length === 0 && toolLeak.length === 0 && htmlExists
    && toolR.value?.tools?.length === 21;
  add('C3', ok ? 'PASS' : 'FAIL', ok
    ? `labMath 24 模块且 routes 齐备；候选标题可解析（${titles.map(([i, t]) => `${i}=${t}`).join('；')}）；数学演示.html 存在；toolbox 21 工具无模块 id 冒充`
    : `证据基线异常：缺 route=${missingMod}、缺标题=${noTitle.map(([i]) => i)}、工具冲突=${toolLeak}、html=${htmlExists}、tools=${toolR.value?.tools?.length}`);
}

{
  const gapExists = !gapR.missing;
  const pointer = slR.value?.gapRegistryRef;
  const moduleInLinks = [...new Set(links.map((l) => l.labId).filter((id) => modules.includes(id)))];
  const ok = !gapExists && pointer === undefined && moduleInLinks.length === 0;
  add('C4', ok ? 'PASS' : 'DRIFT', ok
    ? '修前状态：gap 登记文件不存在、section-labs 无 gapRegistryRef、46 条 link 无 math 模块 id'
    : `修前状态已变化：gapExists=${gapExists}、pointer=${pointer}、links 中 math id=${moduleInLinks.join(',') || '无'}（若为合法采纳请以 D1-D6 为准）`);
}

// ---------- D 采纳态 ----------
const adopted = !gapR.missing && !gapR.parseError;

{
  if (!adopted) add('D1', 'PENDING', 'section-lab-gaps.v1.json 尚未新增；缺口登记方案待 P-205/P-202 采纳');
  else {
    const g = gapR.value;
    const ok = g.schema === 'learning/section-lab-gaps/v1' && Array.isArray(g.units) && g.units.length === 7
      && Array.isArray(g.unindexedLabSections) && g.unindexedLabSections.length === 9
      && Array.isArray(g.contractRules) && g.contractRules.length >= 6;
    add('D1', ok ? 'PASS' : 'FAIL', ok
      ? `gap 文件合法：units=7、unindexedLabSections=9、contractRules=${g.contractRules.length}、status=${g.status}`
      : `gap 文件形状不符：schema=${g.schema} units=${g.units?.length} sw=${g.unindexedLabSections?.length} rules=${g.contractRules?.length}`);
  }
}

{
  if (!adopted) add('D2', 'PENDING', '7 个未绑单元的处置/候选登记待校验（5 个数学演示仅 bindable=false 候选；YW/YY 必须空候选）');
  else {
    const g = gapR.value;
    const errs = [];
    const byId = new Map((g.units || []).map((u) => [u.unitId, u]));
    for (const uid of unboundUnits) {
      const u = byId.get(uid);
      if (!u) { errs.push(`缺单元 ${uid}`); continue; }
      const actualLinks = links.filter((l) => l.secId === uid).length;
      if (u.boundLinkCount !== actualLinks) errs.push(`${uid} boundLinkCount=${u.boundLinkCount}≠实际 ${actualLinks}`);
      const cands = u.candidateTargets || [];
      if (uid.startsWith('SX')) {
        const want = candidatePlan[uid];
        if (cands.length !== 1) { errs.push(`${uid} 应有 1 个候选，实际 ${cands.length}`); continue; }
        const c = cands[0];
        if (c.targetId !== want) errs.push(`${uid} 候选模块 ${c.targetId}≠${want}`);
        if (!modules.includes(c.targetId)) errs.push(`${uid} 候选 ${c.targetId} 不在 labMath.modules`);
        if (c.hash !== routes[c.targetId]) errs.push(`${uid} hash ${c.hash}≠routes.${c.targetId}=${routes[c.targetId]}`);
        if (c.bindable !== false) errs.push(`${uid} 候选必须 bindable=false`);
        if (!String(c.matchBasis || '').includes('title-semantic')) errs.push(`${uid} 缺 title-semantic 依据标记`);
        if (!String(c.entryFile || '').endsWith('数学演示.html')) errs.push(`${uid} entryFile 必须指向数学演示.html`);
      } else {
        if (cands.length !== 0) errs.push(`${uid} 无证据却填了候选：${cands.map((c) => c.targetId).join(',')}（禁止冒充）`);
        if (!u.noBindingReason || String(u.noBindingReason).length < 20) errs.push(`${uid} 缺 noBindingReason 证据说明`);
      }
    }
    add('D2', errs.length === 0 ? 'PASS' : 'FAIL', errs.length
      ? errs.slice(0, 6).join('；')
      : '7 单元处置正确：SX-3-2/4-2/4-4/4-5/5-4 候选模块与 hash 可回溯且 bindable=false；YW-1-1/YY-0-2 空候选并附无配套证据');
  }
}

{
  if (!adopted) add('D3', 'PENDING', '9 个 SW 未登记绑定节的 keep/跨草案处置待校验（交 p207，不撤合法 link）');
  else {
    const g = gapR.value;
    const errs = [];
    const list = g.unindexedLabSections || [];
    if (list.length !== unindexed.length) errs.push(`条数 ${list.length}≠${unindexed.length}`);
    for (const secId of unindexed) {
      const row = list.find((x) => x.secId === secId);
      if (!row) { errs.push(`缺 ${secId}`); continue; }
      const want = links.filter((l) => l.secId === secId).map((l) => l.labId).sort();
      const got = [...(row.labIds || [])].sort();
      if (JSON.stringify(want) !== JSON.stringify(got)) errs.push(`${secId} labIds ${got}≠${want}`);
      if (row.disposition !== 'keep-existing-link-pending-types-registration') errs.push(`${secId} disposition 错误：${row.disposition}`);
      if (row.crossDraft !== 'p207-types-section-registry') errs.push(`${secId} crossDraft 错误`);
    }
    add('D3', errs.length === 0 ? 'PASS' : 'FAIL', errs.length ? errs.slice(0, 5).join('；') : '9 个 SW 节 secId/labId 与现有 link 一致，处置为保留绑定＋待 p207 登记');
  }
}

{
  if (!adopted) add('D4', 'PENDING', 'section-labs.json#/gapRegistryRef 可选指针待加（值=section-lab-gaps.v1.json）');
  else {
    const pointer = slR.value?.gapRegistryRef;
    const resolves = pointer === 'section-lab-gaps.v1.json' && fs.existsSync(P('学业工作台/content/learning/' + pointer));
    add('D4', resolves ? 'PASS' : 'FAIL', resolves ? 'gapRegistryRef 指向同目录 gap 文件且可解析' : `指针异常：${pointer}（应为 section-lab-gaps.v1.json 且文件存在）`);
  }
}

{
  if (!adopted) add('D5', 'PENDING', '采纳后防伪造复核：links 仍 46 条、全部 labId∈catalog、无 math 模块/演示锚点混入');
  else {
    const errs = [];
    if (links.length !== 46) errs.push(`links 被增删：${links.length}≠46（本草案零 link op）`);
    for (const l of links) {
      if (!labIds.has(l.labId)) errs.push(`catalog 外 labId：${l.labId}`);
      if (modules.includes(l.labId)) errs.push(`math 模块混入 links：${l.labId}`);
      if (String(l.labId).includes('数学演示.html')) errs.push(`演示锚点混入 labId：${l.labId}`);
      if (!mapSec.has(l.secId)) errs.push(`map 外 secId：${l.secId}`);
    }
    add('D5', errs.length === 0 ? 'PASS' : 'FAIL', errs.length ? errs.slice(0, 5).join('；') : '零伪造：46 条 link 原样合法，候选演示未进入绑定');
  }
}

{
  if (!adopted) add('D6', 'PENDING', 'gap.statistics 与现盘重算一致性待采纳后复核（46/29、103、11/4/7、9、24）');
  else {
    const g = gapR.value.statistics || {};
    const expect = {
      sectionLabsLinks: 46, distinctSecIds: 29, byPrefix,
      catalogLabs: catalog.labs.length, catalogBySubject: catalog.totals.bySubject,
      inRegisterUnits: 11, boundUnits: 4, unboundUnits: 7, unindexedSwSections: 9,
      mathDemoModules: 24, gapUnits: 7, candidateUnits: 5, emptyCandidateUnits: 2
    };
    const errs = [];
    for (const [k, v] of Object.entries(expect)) {
      if (JSON.stringify(g[k]) !== JSON.stringify(v)) errs.push(`${k}=${JSON.stringify(g[k])}≠${JSON.stringify(v)}`);
    }
    add('D6', errs.length === 0 ? 'PASS' : 'FAIL', errs.length ? errs.slice(0, 5).join('；') : '统计字段全部与现盘重算一致');
  }
}

// ---------- 汇总 ----------
const passed = checks.filter((c) => c.state === 'PASS').length;
const total = checks.length;
let state;
if (drift.length) state = 'DRIFT';
else {
  const adoption = checks.filter((c) => c.id.startsWith('D'));
  const hasFail = adoption.some((c) => c.state === 'FAIL');
  const allPass = adoption.every((c) => c.state === 'PASS');
  const allPending = adoption.every((c) => c.state === 'PENDING');
  if (hasFail) state = 'PARTIAL';
  else if (allPass) state = 'PASS';
  else if (allPending) state = 'PENDING';
  else state = 'PARTIAL';
}

out(`P209_V4_DRAFT_OK ${DRAFT_ID} fields=${dCounts.fields} ops=${dCounts.ops} acceptance=${dCounts.acceptance} state=${state}`);
out(`[BASELINE] 46 links/29 secId（HX9/SW12/WL8）；catalog 103（WL24/HX40/SW39）；v3 11 单元 bound4/unbound7；9 SW 节未登记 types；math 24 演示模块无 secId 映射；YW/YY 无实验配套`);
if (drift.length) for (const r of drift) out(`[DRIFT] ${r}`);
for (const c of checks) out(`[${c.id}] ${c.state} ${c.evidence}`);
out(`P209_V4_DRAFT ${DRAFT_ID} ${state} ${passed}/${total} checks`);

process.stdout.write(lines.join('\n') + '\n');
process.exit(state === 'PENDING' || state === 'PASS' ? 0 : 2);
