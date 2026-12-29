#!/usr/bin/env node
/* check-formal-v1.1.mjs — P-205 正式 v1.1 候选（本目录）只读校验
   等价覆盖 P-205 check-merged-v1.1.mjs（合并映射 + 导出 + resources.js 反扫）
   与 check-e05-e06-merged.mjs（7 节 64 条 E05/E06 静态），并追加：
     - 正式件口径（version=v1.1 / draftKind / status / sourceMap / purpose / consumeRules 末条）
     - 与第六棒草案的升版差异白名单（仅升版字段，内容 7 节 64 条 / 7 卡 / answersForP302 8 键逐字等价）
     - 现行 v1 三件 + 四科两件 + 合并草案两件 sha256 与升版前一致
     - 以环境变量覆盖方式外部复跑 P-205 原两脚本（不改其目录）
   只读：不写任何文件；全部通过 exit 0，否则 exit 1。 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WB = path.resolve(HERE, '../../../../../..');
const P205 = path.resolve(HERE, '../../../P-205');
const MAP_FILE = path.join(HERE, 'unitId-targetId-map.v1.1.json');
const EXPORT_FILE = path.join(HERE, '给-合并版-links.json');
const DRAFT_MAP = path.join(P205, '合并版-unitId-targetId-map.v1.1-draft.json');
const DRAFT_EXPORT = path.join(P205, '给-合并版-links.draft.json');
const V1_MAP_FILE = path.join(P205, 'unitId-targetId-map.json');
const FOUR_MAP_FILE = path.join(P205, '四科新节-unitId-targetId-map.v1.1-draft.json');

const UNIT_ORDER = ['WL-3-4', 'SX-4-4', 'WL-3-1', 'YW-1-1', 'YY-0-2', 'HX-1-2', 'SW-1-2'];
const V1_UNITS = ['WL-3-4', 'SX-4-4', 'WL-3-1'];
const FOUR_UNITS = ['YW-1-1', 'YY-0-2', 'HX-1-2', 'SW-1-2'];
const CARD_META = {
  'WL-3-4': { forProject: 'P-214', subject: 'WL' },
  'SX-4-4': { forProject: 'P-212', subject: 'SX' },
  'WL-3-1': { forProject: 'P-214', subject: 'WL' },
  'YW-1-1': { forProject: 'P-211', subject: 'YW' },
  'YY-0-2': { forProject: 'P-213', subject: 'YY' },
  'HX-1-2': { forProject: 'P-215', subject: 'HX' },
  'SW-1-2': { forProject: 'P-216', subject: 'SW' }
};
const ANSWER_KEYS = ['unitId口径', 'targetType命名空间', 'params键', 'v1字段', '落盘与校验', '第五棒增补', '无配套降级归属', '资源行口径'];
const BASELINE = {
  'unitId-targetId-map.json': '3466aaf2e586b6b7ba169c9edcb5e357b429c72c8e92499fa2bed41132e6ca1a',
  '给-P212-P214-学习节links.json': '896c8d96f00714ec79ad77a435c779d23d9c9fff8ecc1d3427230500c7602911',
  '给-WL-3-1-links.json': 'b5d0e362cfaa5f4ddbd43b755d4914c88941acdd6c48ce13208f54b0d9b49c88',
  '四科新节-unitId-targetId-map.v1.1-draft.json': '8ba5ab5b100f44ebf370ce7c7fdf03c6957b7cd00938096387cdada626c83a3a',
  '给-四科新节-links.draft.json': '314bb143df5cffa87c4ccec24184480c3754ccc597ffa1fe93567e1ed49ca0cb',
  '合并版-unitId-targetId-map.v1.1-draft.json': 'd872250115df7fd29c2c7baf6e7c0b15dc0f9d714000c9fbc0769091ab6346c4',
  '给-合并版-links.draft.json': '3937d57ea880d59d02a89f1de669b8cd7db61fe3f1f6507e4bb3c9a299c77427'
};

const problems = [];
const pfail = (m) => problems.push(m);
const checks = [];
function ok(cond, label) { checks.push({ cond: !!cond, label }); if (!cond) console.log('FAIL: ' + label); }
function group(label, fn) { const before = problems.length; try { fn(); } catch (e) { pfail('异常: ' + (e && e.stack || e)); } ok(problems.length === before, label); }

const readJson = (p, label) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { pfail(`${label} 读取失败：${p}`); return null; } };
const shaFile = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const shaObj = (o) => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
const eqJson = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
function loadWin(rel) {
  try { const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(WB, rel), 'utf8'), ctx); return ctx.window; }
  catch (e) { pfail(`${rel} 加载失败：${e.message}`); return {}; }
}
function deepDiff(a, b, p, out) {
  if (eqJson(a, b)) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) deepDiff(a[k], b[k], p ? p + '.' + k : k, out);
    return out;
  }
  out.push(p);
  return out;
}
const rowsOf = (arr, u) => arr.filter((l) => l.unitId === u);
const unitSummary = (rows) => {
  const c = { total: rows.length, 可用: 0, 待修: 0, 待接: 0, 无配套: 0, clickable: 0 };
  for (const r of rows) { if (r.status in c) c[r.status] += 1; if (r.clickable === true) c.clickable += 1; }
  c.pairingState = c.clickable > 0 ? 'has_clickable' : ((c.可用 + c.待修) > 0 ? 'pending' : 'no_pairing');
  return c;
};

/* ===== A. 读入 ===== */
let map = null, exp = null, draftMap = null, draftExp = null, v1 = null, four = null;
group('A1 候选两件存在且可解析', () => {
  if (!fs.existsSync(MAP_FILE)) pfail('缺 unitId-targetId-map.v1.1.json');
  if (!fs.existsSync(EXPORT_FILE)) pfail('缺 给-合并版-links.json');
  map = readJson(MAP_FILE, '正式候选映射');
  exp = readJson(EXPORT_FILE, '正式候选导出');
  draftMap = readJson(DRAFT_MAP, '第六棒合并草案映射');
  draftExp = readJson(DRAFT_EXPORT, '第六棒合并草案导出');
  v1 = readJson(V1_MAP_FILE, 'v1 映射表');
  four = readJson(FOUR_MAP_FILE, '四科草案映射表');
  if (!map || !exp || !draftMap || !draftExp || !v1 || !four) pfail('关键 JSON 读取失败');
});
if (!map || !exp || !draftMap || !draftExp || !v1 || !four) { finish(); }

const toolIndex = readJson(path.join(WB, 'content/indexes/tool-index.json'), 'tool-index.json');
const sectionLabs = readJson(path.join(WB, 'content/learning/section-labs.json'), 'section-labs.json');
const plugin = readJson(path.join(WB, '应用/zones/lab/plugin.json'), 'zones/lab/plugin.json');
const resources = loadWin('应用/data/resources.js').WB_RESOURCES || {};
const MAPJS = loadWin('应用/data/map.js').WB_MAP || {};
const LABS = loadWin('应用/data/labs.js').WB_LABS || {};

const sectionIds = new Set();
const secSubject = new Map();
for (const sub of MAPJS.subjects || []) {
  const subId = sub.id || sub.code || sub.subject || '';
  for (const ch of sub.chapters || []) for (const sec of ch.sections || []) { sectionIds.add(sec.id); secSubject.set(sec.id, subId); }
}
const tools = toolIndex.tools || [];
const toolIds = new Set(tools.map((t) => t.id));
const toolById = new Map(tools.map((t) => [t.id, t]));
const labIds = new Set((LABS.labs || []).map((l) => l.id));
const catalogIds = new Set((LABS.catalog || []).map((c) => c.id));
const labLinks = new Set((sectionLabs.links || []).map((l) => `${l.secId}|${l.labId}`));
const hashRoutes = plugin.hashRoutes || {};
const LAB_DIR = path.join(WB, '应用/zones/lab');
const graphPanel = path.join(WB, '工具链/巧传成范/site/panels/panel-graph.js');
const formulaData = path.join(WB, '工具链/巧传成范/site/moju-formulas.js');
const demoFiles = ['demo-stage.js', 'demo-interact.js', 'demo-player.js'].map((f) => path.join(LAB_DIR, f));
const graphTool = tools.find((t) => t.id === 'graph') || null;
const links = Array.isArray(map.links) ? map.links : [];

/* ===== B. 正式件形式口径 ===== */
group('B1 正式件形式：schema/version/draftKind/status/sourceMap/purpose/consumeRules 均按交接单 §2 升正式', () => {
  if (map.schema !== 'shouzhong/unit-target-map/v1') pfail('map.schema 不符');
  if (map.version !== 'v1.1') pfail(`map.version 应为 v1.1，实为 ${map.version}`);
  if (map.draftKind !== 'merged（正式 v1.1）') pfail(`map.draftKind 应为 merged（正式 v1.1），实为 ${map.draftKind}`);
  if (!String(map.draftKind || '').includes('merged')) pfail('map.draftKind 不含 merged');
  if (!/正式/.test(String(map.status)) || /draft|草案/.test(String(map.status))) pfail(`map.status 非正式口径：${map.status}`);
  if (map.exportDraftFile !== '回执/P-205/给-合并版-links.json') pfail(`map.exportDraftFile 应指向正式导出，实为 ${map.exportDraftFile}`);
  if (exp.schema !== 'shouzhong/learning-run-card-links/v1') pfail('export.schema 不符');
  if (exp.version !== 'v1.1') pfail(`export.version 应为 v1.1，实为 ${exp.version}`);
  if (exp.sourceMapVersion !== 'v1.1') pfail(`export.sourceMapVersion 应为 v1.1，实为 ${exp.sourceMapVersion}`);
  if (exp.sourceMapVersion !== map.version) pfail(`export.sourceMapVersion=${exp.sourceMapVersion} 与 map.version=${map.version} 不一致`);
  if (exp.sourceMap !== '回执/P-205/unitId-targetId-map.v1.1.json') pfail(`export.sourceMap 应为 回执/P-205/unitId-targetId-map.v1.1.json，实为 ${exp.sourceMap}`);
  if (/草案|draft/i.test(String(exp.purpose))) pfail('export.purpose 仍含草案/draft');
  if (!Array.isArray(exp.consumeRules) || exp.consumeRules.length !== 6) pfail(`export.consumeRules 应为 6 条，实为 ${exp.consumeRules?.length}`);
  if (/草案|draft/i.test(String(exp.consumeRules?.[5]))) pfail('export.consumeRules[5] 仍含草案/draft');
  if (exp.degradeCopy?.noPairing !== '本节暂无配套工具/实验') pfail('export.degradeCopy.noPairing 不符');
});

/* ===== C. 升版差异白名单（vs 第六棒草案） ===== */
group('C1 映射升版差异仅 4 处（version/draftKind/status/exportDraftFile），其余与第六棒草案逐字等价', () => {
  const d = deepDiff(draftMap, map, '', []).sort();
  const want = ['draftKind', 'exportDraftFile', 'status', 'version'];
  if (JSON.stringify(d) !== JSON.stringify(want)) pfail(`映射变化路径 ${JSON.stringify(d)} 应恰为 ${JSON.stringify(want)}`);
  for (const k of ['schema', 'updated', 'owner', 'note', 'mergedFrom', 'resourcePolicy', 'scope', 'mergedChecks', 'mergedChanges', 'answersForP302', 'links', 'gaps']) {
    if (!eqJson(draftMap[k], map[k])) pfail(`map.${k} 与草案不一致（应原样保留）`);
  }
});
group('C2 导出升版差异仅 5 处（version/sourceMap/sourceMapVersion/purpose/consumeRules.5），7 卡与草案逐字等价', () => {
  const d = deepDiff(draftExp, exp, '', []).sort();
  const want = ['consumeRules.5', 'purpose', 'sourceMap', 'sourceMapVersion', 'version'];
  if (JSON.stringify(d) !== JSON.stringify(want)) pfail(`导出变化路径 ${JSON.stringify(d)} 应恰为 ${JSON.stringify(want)}`);
  for (const k of ['schema', 'generated', 'owner', 'contract', 'cardTitleNote', 'degradeCopy', 'cards']) {
    if (!eqJson(draftExp[k], exp[k])) pfail(`export.${k} 与草案不一致（应原样保留）`);
  }
  for (let i = 0; i < 5; i++) if (exp.consumeRules[i] !== draftExp.consumeRules[i]) pfail(`consumeRules[${i}] 与草案不一致`);
});
group('C3 answersForP302 8 键齐全且与第六棒草案逐字等价', () => {
  const keys = Object.keys(map.answersForP302 || {});
  if (JSON.stringify(keys) !== JSON.stringify(ANSWER_KEYS)) pfail(`answersForP302 键应为 ${JSON.stringify(ANSWER_KEYS)}，实为 ${JSON.stringify(keys)}`);
  if (keys.length !== 8) pfail(`answersForP302 应为 8 键，实为 ${keys.length}`);
  if (!eqJson(map.answersForP302, draftMap.answersForP302)) pfail('answersForP302 与草案不一致');
});

/* ===== D. 合并映射校验（等价 check-merged-v1.1） ===== */
const counts = { 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
const seenUnits = new Set();
const oks = [];
const gapsOut = [];
const STATUSES = new Set(['可用', '待修', '待接', '无配套']);
const TYPES = new Set(['tool', 'lab', 'lab-anchor', 'resource', 'model']);
const VIEWS = new Set(['math', 'physics', 'biology', 'chemistry']);
const REQUIRED = ['unitId', 'targetType', 'targetId', 'params', 'source', 'status', 'evidence', 'owner', 'clickable', 'clickCondition', 'note'];

group('D1 mergedFrom 的 v1 / 四科 links 指纹与源文件一致', () => {
  if (!map.mergedFrom) { pfail('缺 mergedFrom'); return; }
  if (map.mergedFrom.v1RowsSha256 !== shaObj(v1.links)) pfail('mergedFrom.v1RowsSha256 与现行 v1 映射 links 指纹不一致');
  if (map.mergedFrom.fourRowsSha256 !== shaObj(four.links)) pfail('mergedFrom.fourRowsSha256 与四科草案 links 指纹不一致');
});
group('D2 resourcePolicy 四类情形齐全（真匹配/挂错节记待修/错挂/无匹配）+ appliedInMerge>=3', () => {
  if (!map.resourcePolicy || !map.resourcePolicy.decision || !map.resourcePolicy.rule) { pfail('缺 resourcePolicy decision/rule'); return; }
  if (!Array.isArray(map.resourcePolicy.appliedInMerge) || map.resourcePolicy.appliedInMerge.length < 3) pfail('resourcePolicy.appliedInMerge < 3 条');
  const need = ['真匹配', '挂错节', '记待修', '错挂', '无匹配'];
  const miss = need.filter((k) => !String(map.resourcePolicy.rule).includes(k));
  if (miss.length) pfail(`resourcePolicy.rule 缺关键词：${miss.join('、')}`);
});
group('D3 scope 覆盖 7 节且均为 map.js 现存节、coveredFor 齐全', () => {
  if (!eqJson(map.scope?.coveredUnits, UNIT_ORDER)) pfail(`scope.coveredUnits 应为 ${JSON.stringify(UNIT_ORDER)}`);
  for (const u of UNIT_ORDER) {
    if (!sectionIds.has(u)) pfail(`unitId 非 map.js 现存节：${u}`);
    if (!(map.scope?.coveredFor || {})[u]) pfail(`scope.coveredFor 缺 ${u}`);
  }
});
group('D4 v1 25 行原样保留（WL-3-4/WL-3-1 整块、SX-4-4 前 3 行）+ SX-4-4 仅新增 resource #51/#199', () => {
  const extraSx = [];
  for (const u of V1_UNITS) {
    const vr = rowsOf(v1.links, u); const mr = rowsOf(links, u);
    if (u === 'SX-4-4') {
      if (mr.length !== vr.length + 2) pfail(`SX-4-4 行数 ${mr.length} 应为 v1 ${vr.length} + 2`);
      for (let i = 0; i < vr.length; i++) if (!eqJson(mr[i], vr[i])) pfail(`v1 行未原样保留：SX-4-4 行[${i}]`);
      for (const t of mr.slice(vr.length)) extraSx.push(t);
    } else {
      if (mr.length !== vr.length) pfail(`${u} 行数 ${mr.length} ≠ v1 ${vr.length}`);
      for (let i = 0; i < Math.min(mr.length, vr.length); i++) if (!eqJson(mr[i], vr[i])) pfail(`v1 行未原样保留：${u} 行[${i}]`);
    }
  }
  if (v1.links.length !== 25) pfail(`v1 行数应为 25，实为 ${v1.links.length}`);
  const sxResIds = extraSx.map((r) => String(r.targetId)).sort();
  if (!eqJson(sxResIds, ['199', '51'])) pfail(`SX-4-4 增补行应恰为 resource 51/199，实为 ${JSON.stringify(sxResIds)}`);
  for (const r of extraSx) if (r.targetType !== 'resource' || r.status !== '可用' || r.clickable !== true) pfail(`SX-4-4 增补行 ${r.targetId} 应 resource/可用/clickable=true`);
});
group('D5 四科草案 37 行原样并入（YW-1-1 4 / YY-0-2 4 / HX-1-2 16 / SW-1-2 13）', () => {
  if (four.links.length !== 37) pfail(`四科草案行数应为 37，实为 ${four.links.length}`);
  for (const u of FOUR_UNITS) {
    const fr = rowsOf(four.links, u); const mr = rowsOf(links, u);
    if (mr.length !== fr.length) pfail(`${u} 行数 ${mr.length} ≠ 四科草案 ${fr.length}`);
    for (let i = 0; i < Math.min(mr.length, fr.length); i++) if (!eqJson(mr[i], fr[i])) pfail(`四科行未原样并入：${u} 行[${i}]`);
  }
});
group('D6 总条数 64 = v1 25 + 增补 2 + 四科 37', () => {
  const expected = v1.links.length + 2 + four.links.length;
  if (links.length !== 64 || links.length !== expected) pfail(`总条数 ${links.length} 应为本 ${expected} / 64`);
});

group('D7 逐行字段/词表/clickable-only-可用/owner/evidence/clickCondition/note/targetId 校验', () => {
  for (const [i, l] of links.entries()) {
    const tag = `links[${i}] ${l.unitId || '?'} ${l.targetType || '?'} ${l.targetId ?? 'null'}`;
    for (const f of REQUIRED) if (!(f in l)) pfail(`${tag} 缺字段 ${f}`);
    if (!STATUSES.has(l.status)) { pfail(`${tag} status 非法：${l.status}`); continue; }
    if (!TYPES.has(l.targetType)) { pfail(`${tag} targetType 非法：${l.targetType}`); continue; }
    if (!UNIT_ORDER.includes(l.unitId)) pfail(`${tag} unitId 不在 7 节范围`);
    seenUnits.add(l.unitId);
    counts[l.status] += 1;
    if (typeof l.clickable !== 'boolean') pfail(`${tag} clickable 非 boolean`);
    else if (l.clickable !== (l.status === '可用')) pfail(`${tag} clickable 只允许 status=可用 时为 true（现 ${l.clickable}/${l.status}）`);
    if (!l.owner) pfail(`${tag} 缺 owner`);
    if (!l.evidence) pfail(`${tag} 缺 evidence`);
    if (typeof l.clickCondition !== 'string' || !l.clickCondition.trim()) pfail(`${tag} 缺 clickCondition`);
    if (typeof l.note !== 'string' || !l.note.trim()) pfail(`${tag} 缺 note`);
    if (l.targetId === null && l.status !== '无配套') pfail(`${tag} 仅 无配套 允许 targetId=null`);
    if (l.status === '无配套') {
      if (l.targetId !== null) pfail(`${tag} 无配套 必须 targetId=null`);
      if (l.suggestedTargets !== undefined) {
        if (!Array.isArray(l.suggestedTargets) || !l.suggestedTargets.every((s) => typeof s === 'string' && s.trim())) pfail(`${tag} suggestedTargets 非字符串数组`);
        else for (const s of l.suggestedTargets) if (!toolIds.has(s) && !labIds.has(s)) pfail(`${tag} suggestedTargets 含不存在候选 ${s}`);
      }
      gapsOut.push(`[无配套] ${l.unitId} · ${l.targetType} → owner: ${l.owner}`);
      continue;
    }
    if (l.status === '可用') oks.push(`[可用] ${tag}`);
    else gapsOut.push(`[${l.status}] ${tag} → owner: ${l.owner}`);
  }
  for (const must of UNIT_ORDER) if (!seenUnits.has(must)) pfail(`未覆盖必需学习节：${must}`);
});

group('D8 graph 行 note 显式标 graph status 与 embed/无 embed', () => {
  for (const [i, l] of links.entries()) {
    if (l.targetType === 'tool' && (l.targetId === 'graph' || (Array.isArray(l.suggestedTargets) && l.suggestedTargets.includes('graph')))) {
      const tag = `links[${i}] ${l.unitId} graph-ref`;
      const note = String(l.note || '');
      if (!graphTool) pfail(`${tag} tool-index.json 无 graph 条目`);
      else {
        if (!note.includes('status=' + graphTool.status)) pfail(`${tag} note 未标 status=${graphTool.status}`);
        if (!graphTool.embed && !note.includes('无 embed')) pfail(`${tag} note 未标 无 embed`);
        if (graphTool.embed && !note.includes('embed=')) pfail(`${tag} note 未标 embed=`);
      }
    }
  }
});

group('D9 目标存在性 + params 校验（tool/lab/lab-anchor/resource/model）', () => {
  const params = (l) => l.params || {};
  for (const [i, l] of links.entries()) {
    const tag = `links[${i}] ${l.unitId} ${l.targetType} ${l.targetId ?? 'null'}`;
    if (l.status === '无配套') continue;
    if (l.targetId === null || l.targetId === '') { pfail(`${tag} status=${l.status} 但 targetId 空`); continue; }
    const ps = params(l);
    if (l.targetType === 'tool') {
      if (!toolIds.has(l.targetId)) { pfail(`${tag} 工具 id 不在 tool-index.json`); continue; }
      if (ps.view !== undefined && !VIEWS.has(ps.view)) pfail(`${tag} params.view 非法：${ps.view}`);
      if (ps.preset !== undefined) {
        if (!ps.view) pfail(`${tag} 带 params.preset 但缺 params.view`);
        if (!fs.existsSync(graphPanel)) pfail(`${tag} 无法核对 preset：缺 panel-graph.js`);
        else {
          const gp = fs.readFileSync(graphPanel, 'utf8').replace(/\\"/g, '"');
          let hit = false;
          if (ps.view === 'math') hit = gp.includes(`data-graph-preset="${ps.preset}"`);
          else if (ps.view === 'physics') hit = gp.includes(`data-physics-type="${ps.preset}"`);
          else if (ps.view === 'chemistry') { const sel = gp.match(/<select[^>]*id="graphChemModel"[^>]*>[\s\S]*?<\/select>/); hit = !!sel && sel[0].includes(`value="${ps.preset}"`); }
          if (!hit) pfail(`${tag} graph 预设不存在：${ps.preset}`);
        }
      }
      if (ps.q !== undefined) {
        if (!fs.existsSync(formulaData)) pfail(`${tag} 无法核对 q：缺 moju-formulas.js`);
        else if (!fs.readFileSync(formulaData, 'utf8').includes(ps.q)) pfail(`${tag} 公式库查无检索词：${ps.q}`);
      }
      if (ps.hash !== undefined) {
        const tool = tools.find((t) => t.id === l.targetId);
        const embed = tool && tool.embed;
        if (!embed) pfail(`${tag} 带 hash 但工具无 embed`);
        else {
          const page = path.basename(embed);
          if (!fs.existsSync(path.join(WB, '应用', embed))) pfail(`${tag} 工具页不存在：应用/${embed}`);
          const routeHit = (hashRoutes[page] || []).includes(ps.hash);
          const genericHit = page === '实验目录.html' && ps.hash.startsWith('#exp-') && catalogIds.has(ps.hash.slice(5));
          if (!routeHit && !genericHit) pfail(`${tag} 工具 ${l.targetId} 页面无锚点 ${ps.hash}`);
        }
      }
    } else if (l.targetType === 'lab') {
      if (!labIds.has(l.targetId)) pfail(`${tag} 实验 id 不在 labs.js`);
      else if (!labLinks.has(`${l.unitId}|${l.targetId}`)) pfail(`${tag} section-labs.json 无 ${l.unitId}→${l.targetId}`);
    } else if (l.targetType === 'lab-anchor') {
      const [page, hash] = String(l.targetId).split('#');
      if (!page || !hash) { pfail(`${tag} 非 <page>#<hash>`); continue; }
      if (!fs.existsSync(path.join(LAB_DIR, page))) { pfail(`${tag} 页面不存在：${page}`); continue; }
      const want = '#' + hash;
      const routeHit = (hashRoutes[page] || []).includes(want);
      let genericHit = false;
      if (!routeHit && page === '实验目录.html' && want.startsWith('#exp-') && catalogIds.has(want.slice(5))) genericHit = true;
      if (!routeHit && !genericHit && page === '分步演示.html') genericHit = demoFiles.some((f) => fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes(`'${hash}'`));
      if (!routeHit && !genericHit) pfail(`${tag} 页面 ${page} 无锚点 ${want}`);
    } else if (l.targetType === 'resource') {
      const r = resources[l.targetId];
      if (!r) pfail(`${tag} 资源编号不在 resources.js`);
      else if (r.sectionId !== l.unitId && l.status === '可用') pfail(`${tag} 声明可用但 sectionId=${r.sectionId} ≠ ${l.unitId}`);
    } else if (l.targetType === 'model') {
      if (!(hashRoutes['模型演示.html'] || []).includes('#' + l.targetId)) pfail(`${tag} 模型演示无此模型`);
      if (ps.hash !== undefined && ps.hash !== '#' + l.targetId) pfail(`${tag} params.hash 与 targetId 不一致`);
    }
  }
});

const KNOWN_MISMOUNT = { 'WL-3-4': ['77', '205'], 'WL-3-1': ['74', '204'] };
const resScan = { total: 0, listed: 0, known: 0, units: 0 };
group('D10 resources.js 可读（反扫非空：WB_RESOURCES 非空对象）', () => {
  if (!resources || Object.keys(resources).length === 0) pfail('WB_RESOURCES 为空或读取失败');
});
group('D11 resources.js 反扫：7 节精确匹配 11 条应列尽列（7 可用）、已知错挂 4 条不立行且入 gaps、无错配可用', () => {
  if (!resources || Object.keys(resources).length === 0) { pfail('反扫未执行'); return; }
  const gapText = JSON.stringify(map.gaps || []);
  for (const u of UNIT_ORDER) {
    const matched = Object.entries(resources).filter(([, r]) => r && r.sectionId === u).map(([id]) => String(id));
    if (matched.length) resScan.units += 1;
    for (const id of matched) {
      resScan.total += 1;
      const known = (KNOWN_MISMOUNT[u] || []).includes(id);
      const listed = links.filter((l) => l.unitId === u && l.targetType === 'resource' && String(l.targetId) === id);
      if (known) {
        resScan.known += 1;
        if (listed.length) pfail(`反扫：${u} 已知错挂 #${id} 不应立行`);
        if (!gapText.includes('#' + id)) pfail(`反扫：${u} 已知错挂 #${id} 未在 gaps 声明`);
        continue;
      }
      const row = listed[0];
      if (!row) { pfail(`反扫：${u} 漏列 sectionId 精确匹配资源 #${id}`); continue; }
      resScan.listed += 1;
      if (row.status !== '可用' || row.clickable !== true) pfail(`反扫：${u} 资源 #${id} 精确匹配应 可用/clickable，实 ${row.status}/${row.clickable}`);
    }
    for (const l of links) {
      if (l.unitId !== u || l.targetType !== 'resource' || l.status !== '可用') continue;
      const r = resources[String(l.targetId)];
      if (!r) pfail(`反扫：${u} 资源 #${l.targetId} 标可用但无此编号`);
      else if (r.sectionId !== u) pfail(`反扫：${u} 资源 #${l.targetId} 标可用但 sectionId=${r.sectionId}`);
    }
  }
  if (resScan.total !== 11 || resScan.listed !== 7 || resScan.known !== 4) pfail(`反扫计数异常：total=${resScan.total}/listed=${resScan.listed}/known=${resScan.known}（期望 11/7/4）`);
});

const computedByUnit = {};
for (const u of UNIT_ORDER) computedByUnit[u] = unitSummary(rowsOf(links, u));
const computedTotals = { ...counts, clickable: oks.length };
group('D12 mergedChecks 计数与实算一致（总 64；可用24/待修25/待接1/无配套14；clickable 24）', () => {
  if (!map.mergedChecks) { pfail('缺 mergedChecks'); return; }
  if (map.mergedChecks.total !== links.length) pfail(`mergedChecks.total=${map.mergedChecks.total} ≠ ${links.length}`);
  for (const u of UNIT_ORDER) if (!eqJson(map.mergedChecks.byUnit?.[u], computedByUnit[u])) pfail(`mergedChecks.byUnit.${u} 与实算不一致`);
  for (const k of ['可用', '待修', '待接', '无配套', 'clickable', 'total']) {
    const want = k === 'total' ? links.length : computedTotals[k];
    if (map.mergedChecks.totals?.[k] !== want) pfail(`mergedChecks.totals.${k}=${map.mergedChecks.totals?.[k]} 应为 ${want}`);
  }
  if (map.mergedChecks.v1Rows !== v1.links.length) pfail('mergedChecks.v1Rows ≠ v1 行数');
  if (map.mergedChecks.fourRows !== four.links.length) pfail('mergedChecks.fourRows ≠ 四科行数');
  if (map.mergedChecks.sxResourcesAdded !== 2) pfail('mergedChecks.sxResourcesAdded ≠ 2');
  if (counts.可用 !== 24 || counts.待修 !== 25 || counts.待接 !== 1 || counts.无配套 !== 14 || oks.length !== 24) pfail(`分布不符：${JSON.stringify({ ...counts, clickable: oks.length })}`);
});

/* ===== E. 导出 7 卡校验 ===== */
const cards = Array.isArray(exp.cards) ? exp.cards : [];
group('E1 导出 7 张卡：顺序/forProject/subject 与 map.js 学科一致', () => {
  if (cards.length !== UNIT_ORDER.length) pfail(`卡数 ${cards.length} 应为 7`);
  const cardUnits = [];
  for (const card of cards) {
    const unit = card.unitId;
    if (!unit) { pfail('card 缺 unitId'); continue; }
    if (cardUnits.includes(unit)) pfail(`card 重复 unitId：${unit}`);
    cardUnits.push(unit);
    if (!UNIT_ORDER.includes(unit)) { pfail(`card unitId 不在 7 节：${unit}`); continue; }
    const meta = CARD_META[unit];
    if (card.forProject !== meta.forProject) pfail(`${unit} forProject=${card.forProject} 应为 ${meta.forProject}`);
    if (card.subject !== meta.subject) pfail(`${unit} subject=${card.subject} 应为 ${meta.subject}`);
    if (secSubject.get(unit) && !String(secSubject.get(unit)).startsWith(meta.subject)) pfail(`${unit} subject 与 map.js 学科 ${secSubject.get(unit)} 不一致`);
  }
  if (!eqJson(cardUnits, UNIT_ORDER)) pfail(`卡片顺序应为 ${JSON.stringify(UNIT_ORDER)}，实为 ${JSON.stringify(cardUnits)}`);
});
group('E2 导出 7 卡逐卡：links 数、逐行字段（含 params/suggestedTargets）与合并映射一致、summary/pairingState 回算一致', () => {
  for (const card of cards) {
    const unit = card.unitId;
    const mapRows = rowsOf(links, unit);
    const cardLinks = Array.isArray(card.links) ? card.links : [];
    if (cardLinks.length !== mapRows.length) pfail(`${unit} links 数 ${cardLinks.length} ≠ 映射 ${mapRows.length}`);
    for (const [j, cl] of cardLinks.entries()) {
      const ml = mapRows[j];
      if (!ml) continue;
      for (const k of ['targetType', 'targetId', 'status', 'clickable', 'clickCondition', 'owner', 'evidence', 'note']) if (!eqJson(cl[k], ml[k])) pfail(`${unit} links[${j}].${k} 与映射不一致`);
      if (!eqJson(cl.params, ml.params)) pfail(`${unit} links[${j}].params 与映射不一致`);
      if (ml.status === '无配套') { if (!eqJson(cl.suggestedTargets, ml.suggestedTargets)) pfail(`${unit} links[${j}].suggestedTargets 与映射不一致`); }
      else if (cl.suggestedTargets !== undefined) pfail(`${unit} links[${j}] 非无配套行不应带 suggestedTargets`);
    }
    const s = card.summary || {}; const c = unitSummary(cardLinks);
    for (const k of ['total', '可用', '待修', '待接', '无配套', 'clickable', 'pairingState']) if (s[k] !== c[k]) pfail(`${unit} summary.${k}=${s[k]} 应为 ${c[k]}`);
  }
});
ok(
  JSON.stringify(cards.map((c) => [c.unitId, c.summary?.pairingState])) === JSON.stringify([
    ['WL-3-4', 'has_clickable'], ['SX-4-4', 'has_clickable'], ['WL-3-1', 'has_clickable'], ['YW-1-1', 'has_clickable'], ['YY-0-2', 'no_pairing'], ['HX-1-2', 'has_clickable'], ['SW-1-2', 'has_clickable']
  ]),
  'E3 7 卡 pairingState：SX-4-4=has_clickable（pending→has_clickable）、YY-0-2=no_pairing、其余 5 节 has_clickable'
);

/* ===== F. E05/E06 静态校验（等价 check-e05-e06-merged） ===== */
const RUNTIME_NOTE = '运行态点击：未做（静态脚本无浏览器/产品运行态；待主线程/验收线）；截图：未做（不伪造）';
const NO_PAIRING_COPY = '本节暂无配套工具/实验';
function staticResolve(l) {
  if (l.status === '无配套') return { ok: true, detail: '无配套' };
  if (l.targetId === null || l.targetId === '') return { ok: false, detail: 'targetId 为空' };
  if (l.targetType === 'tool') {
    if (!toolIds.has(l.targetId)) return { ok: false, detail: 'tool-index 无此 id' };
    const t = toolById.get(l.targetId);
    const hasEmbed = !!t.embed;
    if (l.params && l.params.hash !== undefined) {
      if (!hasEmbed) return { ok: false, detail: '带 hash 但工具无 embed' };
      const page = path.basename(t.embed); const want = l.params.hash;
      let hit = (hashRoutes[page] || []).includes(want);
      if (!hit && page === '实验目录.html' && want.startsWith('#exp-') && catalogIds.has(want.slice(5))) hit = true;
      if (!hit && page === '分步演示.html') hit = demoFiles.some((f) => fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes(`'${want.slice(1)}'`));
      if (!hit) return { ok: false, detail: `页面 ${page} 无锚点 ${want}` };
    }
    return { ok: true, detail: `tool ${l.targetId}` };
  }
  if (l.targetType === 'lab') {
    if (!labIds.has(l.targetId)) return { ok: false, detail: 'labs.js 无此 lab id' };
    if (!labLinks.has(`${l.unitId}|${l.targetId}`)) return { ok: false, detail: 'section-labs 无链接' };
    return { ok: true, detail: `lab ${l.targetId}` };
  }
  if (l.targetType === 'lab-anchor') {
    const [page, hash] = String(l.targetId).split('#');
    if (!page || !hash) return { ok: false, detail: '非 <page>#<hash>' };
    if (!fs.existsSync(path.join(LAB_DIR, page))) return { ok: false, detail: `页面不存在：${page}` };
    const want = '#' + hash;
    let hit = (hashRoutes[page] || []).includes(want);
    if (!hit && page === '实验目录.html' && want.startsWith('#exp-') && catalogIds.has(want.slice(5))) hit = true;
    if (!hit && page === '分步演示.html') hit = demoFiles.some((f) => fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes(`'${hash}'`));
    return hit ? { ok: true, detail: `page ${page} ${want}` } : { ok: false, detail: `页面 ${page} 无锚点 ${want}` };
  }
  if (l.targetType === 'resource') {
    const r = resources[l.targetId];
    if (!r) return { ok: false, detail: 'resources.js 无此编号' };
    return { ok: true, detail: `resource #${l.targetId}` };
  }
  if (l.targetType === 'model') return (hashRoutes['模型演示.html'] || []).includes('#' + l.targetId) ? { ok: true, detail: '模型存在' } : { ok: false, detail: '模型演示无此模型' };
  return { ok: false, detail: '未知 targetType' };
}
function reasonCode(l) {
  if (l.status === '可用') return 'OK';
  if (l.status === '无配套') return 'NO_PAIRING';
  if (l.status === '待接') return 'ENTRY_NOT_REGISTERED';
  if (l.status === '待修') {
    if (l.targetType === 'resource') return 'RESOURCE_MOUNT_PENDING';
    if (l.targetId === 'graph') return 'PARAM_PRESET_UNSUPPORTED';
    if (l.targetId === 'formula') return 'PARAM_Q_UNSUPPORTED';
    if (l.params && l.params.hash !== undefined) return 'PARAM_HASH_UNSUPPORTED';
    return 'PARAM_UNSUPPORTED';
  }
  return 'UNKNOWN';
}
const eRows = [];
const unitAgg = new Map();
group('F1 E06 逐条静态解析：64 条可用链解析成功；待修/待接目标存在（非空目标）；不可用不得 clickable=true、须有 owner/clickCondition；无配套 targetId=null', () => {
  if (links.length !== 64) pfail(`应为 64 条，实为 ${links.length}`);
  for (const [i, l] of links.entries()) {
    const tag = `links[${i}] ${l.unitId} ${l.targetType} ${l.targetId ?? 'null'}`;
    const res = staticResolve(l);
    const rc = reasonCode(l);
    const expectedOk = l.status === '可用';
    if (expectedOk && !res.ok) pfail(`${tag} 可用链静态解析失败：${res.detail}`);
    if (!expectedOk && l.status === '待修' && !res.ok) pfail(`${tag} 待修行目标不存在：${res.detail}`);
    if (l.status === '待接' && !res.ok) pfail(`${tag} 待接行目标不存在：${res.detail}`);
    if (expectedOk && l.clickable !== true) pfail(`${tag} 可用链必须 clickable=true`);
    if (!expectedOk && l.clickable === true) pfail(`${tag} 非可用链不得 clickable=true`);
    if (!expectedOk) {
      if (!l.owner) pfail(`${tag} 不可用链缺 owner`);
      if (!l.clickCondition) pfail(`${tag} 不可用链缺 clickCondition`);
      if (l.status === '无配套' && l.targetId !== null) pfail(`${tag} 无配套必须 targetId=null`);
    }
    eRows.push({ i, unitId: l.unitId, targetType: l.targetType, targetId: l.targetId, status: l.status, clickable: l.clickable === true, reasonCode: rc, resolved: res.ok, detail: res.detail });
    if (!unitAgg.has(l.unitId)) unitAgg.set(l.unitId, { total: 0, 可用: 0, 待修: 0, 待接: 0, 无配套: 0, clickable: 0 });
    const a = unitAgg.get(l.unitId);
    a.total += 1; if (l.status in a) a[l.status] += 1; if (l.clickable === true) a.clickable += 1;
  }
  for (const u of unitAgg.keys()) if (!UNIT_ORDER.includes(u)) pfail(`出现 7 节之外 unitId：${u}`);
});
const unitStates = [];
group('F2 E05 unit 级状态与导出卡 summary 一致：has_clickable×6 + YY-0-2 no_pairing；无配套文案=本节暂无配套工具/实验', () => {
  for (const unit of UNIT_ORDER) {
    if (!sectionIds.has(unit)) pfail(`unitId 非现存学习节：${unit}`);
    if (!unitAgg.has(unit)) { pfail(`未覆盖必需节：${unit}`); continue; }
    const a = unitAgg.get(unit);
    const state = a.可用 > 0 ? 'has_clickable' : (a.待修 > 0 ? 'pending' : 'no_pairing');
    const copy = state === 'no_pairing' ? NO_PAIRING_COPY : (state === 'pending' ? '即将直达（降级态，不跳转）' : '可点深链 + 缺口说明');
    const card = cards.find((c) => c.unitId === unit);
    if (!card) pfail(`导出缺 ${unit} 卡片`);
    else {
      const s = card.summary || {};
      for (const k of ['total', '可用', '待修', '待接', '无配套', 'clickable']) if (s[k] !== a[k]) pfail(`导出 ${unit} summary.${k}=${s[k]} 应为 ${a[k]}`);
      if (s.pairingState !== state) pfail(`导出 ${unit} pairingState=${s.pairingState} 应实算 ${state}`);
    }
    unitStates.push({ unit, ...a, state, copy });
  }
  if (!exp.degradeCopy || exp.degradeCopy.noPairing !== NO_PAIRING_COPY) pfail('导出 degradeCopy.noPairing 不符');
});

const returnToLesson = [];
let routeLessonOk = false, missingReturn = -1;
group('F3 E05-05 返回来源学习节静态：router #lesson 路由字面 OK；R-01/R-02/R-07 3/3 未接通如实记录（不冒充通过）', () => {
  const read = (rel) => fs.readFileSync(path.join(WB, rel), 'utf8');
  const routerSrc = read('应用/src/router.js');
  const appSrc = read('应用/src/app.js');
  const actionSrc = read('应用/src/actions.js');
  routeLessonOk = routerSrc.includes('#lesson') && routerSrc.includes('lesson\\/');
  if (!routeLessonOk) pfail('router.js 未找到 #lesson/<sec> 路由字面');
  const openToolSrc = (appSrc.match(/function openTool\(id, opts\)\{[\s\S]*?\n\}/) || [''])[0];
  const triRailSrc = read('应用/src/tri-rail.js');
  const hashFromWired = /opts\s*&&\s*opts\.(hash|from)|opts\.(hash|from)/.test(openToolSrc) || /opts\s*&&\s*opts\.(hash|from)/.test(appSrc);
  const openToolLine = (actionSrc.match(/action === 'open-tool'[^\n]*/) || [''])[0];
  const chipFromWired = /openTool\([^;\n]*dataset\.(from|hash)/.test(openToolLine) || triRailSrc.includes('data-from=') || triRailSrc.includes('data-hash=');
  const subjectSrc = read('应用/src/modules/subject.js');
  const labFromWired = subjectSrc.includes('from=') && /openLabPage|#\/lab\//.test(subjectSrc) && /location\.hash[^\n]*from/.test(subjectSrc);
  const arr = [
    { id: 'R-01', item: 'openTool/toolEmbedUrl 支持 hash/from', wired: hashFromWired, owner: 'P-301' },
    { id: 'R-02', item: '学习节 chips 带 data-from/data-hash', wired: chipFromWired, owner: 'P-301' },
    { id: 'R-07', item: '实验卡路由 #/lab/<id>?from=<unitId>', wired: labFromWired, owner: 'P-301' }
  ];
  for (const x of arr) returnToLesson.push(x);
  missingReturn = arr.filter((x) => !x.wired).length;
});

/* ===== G. 基线 sha256 未变 ===== */
for (const [f, want] of Object.entries(BASELINE)) {
  const p = path.join(P205, f);
  const got = fs.existsSync(p) ? shaFile(p) : '(缺失)';
  ok(got === want, `基线未变：回执/P-205/${f} sha256=${got.slice(0, 16)}…（期望 ${want.slice(0, 16)}…）`);
}
ok(shaFile(path.join(P205, 'unitId-targetId-map.json')).slice(0, 16) === '3466aaf2e586b6b7', '现行 v1 映射 sha256 前 16 = 3466aaf2e586b6b7');
ok(shaFile(path.join(P205, '给-P212-P214-学习节links.json')).slice(0, 16) === '896c8d96f00714ec', '现行 v1 导出 给-P212-P214-学习节links.json 前 16 = 896c8d96f00714ec');
ok(shaFile(path.join(P205, '给-WL-3-1-links.json')).slice(0, 16) === 'b5d0e362cfaa5f4d', '现行 v1 导出 给-WL-3-1-links.json 前 16 = b5d0e362cfaa5f4d');

/* ===== H. 外部复验：用 P-205 原两脚本 + 环境变量指向本目录候选（只读） ===== */
const env = { ...process.env, P205_MERGED_MAP_FILE: MAP_FILE, P205_MERGED_EXPORT_FILE: EXPORT_FILE };
const r1 = spawnSync(process.execPath, [path.join(P205, 'check-merged-v1.1.mjs')], { encoding: 'utf8', env });
ok(r1.status === 0 && /PASS/.test(r1.stdout), 'P-205 check-merged-v1.1.mjs 指向正式候选复跑 exit 0 / PASS');
const r2 = spawnSync(process.execPath, [path.join(P205, 'check-e05-e06-merged.mjs')], { encoding: 'utf8', env });
ok(r2.status === 0 && /PASS/.test(r2.stdout), 'P-205 check-e05-e06-merged.mjs 指向正式候选复跑 exit 0 / PASS');

const candMapSha = fs.existsSync(MAP_FILE) ? shaFile(MAP_FILE) : '(缺失)';
const candExpSha = fs.existsSync(EXPORT_FILE) ? shaFile(EXPORT_FILE) : '(缺失)';
ok(candMapSha !== '(缺失)' && candMapSha !== shaFile(DRAFT_MAP), '正式映射 sha256 与草案不同（已升版）');
ok(candExpSha !== '(缺失)' && candExpSha !== shaFile(DRAFT_EXPORT), '正式导出 sha256 与草案不同（已升版）');

function finish() {
  const pass = checks.filter((c) => c.cond).length;
  const fail = checks.length - pass;
  const mSha = fs.existsSync(MAP_FILE) ? shaFile(MAP_FILE) : '-';
  const eSha = fs.existsSync(EXPORT_FILE) ? shaFile(EXPORT_FILE) : '-';
  console.log(`candidate map   unitId-targetId-map.v1.1.json bytes=${fs.existsSync(MAP_FILE) ? fs.statSync(MAP_FILE).size : '-'} sha256=${mSha}`);
  console.log(`candidate export 给-合并版-links.json bytes=${fs.existsSync(EXPORT_FILE) ? fs.statSync(EXPORT_FILE).size : '-'} sha256=${eSha}`);
  if (fail === 0 && problems.length === 0) {
    console.log(`分布：可用 ${counts.可用} / 待修 ${counts.待修} / 待接 ${counts.待接} / 无配套 ${counts.无配套}；7 节：` + UNIT_ORDER.map((u) => `${u}=${computedByUnit[u] ? computedByUnit[u].pairingState : '?'}`).join(' '));
    console.log(`resources.js 反扫：7 节精确匹配 ${resScan.total} 条 → 已列 ${resScan.listed} 条 可用、已知错挂不立行 ${resScan.known} 条`);
    console.log(`E05-05 返回来源学习节：路由字面 ${routeLessonOk ? 'OK' : 'FAIL'}；R-01/R-02/R-07 未接通 ${missingReturn}/3（静态如实记录）`);
    console.log(`注意：${RUNTIME_NOTE}；本 PASS 只覆盖静态一致性与升版形式，不代表运行态点击/截图已通过。`);
    console.log('—');
    console.log(`check-formal-v1.1: PASS（通过 ${pass} / 共 ${pass}）`);
    process.exit(0);
  }
  console.log('check-formal-v1.1（只读）：FAIL');
  for (const c of checks.filter((x) => !x.cond)) console.log(' - FAIL 组：' + c.label);
  for (const p of problems) console.log('   · ' + p);
  console.log('—');
  console.log(`check-formal-v1.1: FAIL（通过 ${pass} / 共 ${pass + fail}）`);
  process.exit(1);
}
finish();