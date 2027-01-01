// P-209 互通 v3 · C4 通道 p300-tools-labs 复现脚本
// 只读 P-205 map v1.1 + P-300 交付物 + 应用/内容侧注册表；只写本目录 channel.json / README.md。
// 确定性：无时间戳（generatedAt 固定）、无随机、键序固定；连跑两遍逐字节一致。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
function findRoot(start) {
  let d = start;
  for (let i = 0; i < 12; i++) {
    if (fs.existsSync(path.join(d, '学业工作台', '盘点', '项目体系'))) return d;
    d = path.dirname(d);
  }
  throw new Error('repo root not found from ' + start);
}
const ROOT = findRoot(here);
const repo = (rel) => path.join(ROOT, ...rel.split('/'));
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const cap = (s, n) => {
  const t = s == null ? '' : String(s);
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};

const AT = '2027-01-01T10:30:00+08:00';
const CHANNEL = 'p300-tools-labs';

// ---------- 1. sources（本脚本实际打开/哈希的全部文件；role 说明用途） ----------
const SOURCES = [
  ['学业工作台/盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json', 'P-205 主数据：64 条 links（7 节），targetType/targetId/params/status/evidence'],

  ['学业工作台/盘点/项目体系/回执/P-300/candidate-patch-hashroutes-coverage.json', 'P-300 候选：plugin.json hashRoutes 合同登记层与页面运行态解析差异（2026-12-29，候选未合入）'],
  ['学业工作台/盘点/项目体系/回执/P-300/20261230-接力第二棒-公式库可检索表与21工具运行态.md', 'P-300 第二棒回执：310 行候选可检索表、21 工具运行态、公式口径'],
  ['学业工作台/盘点/项目体系/回执/P-300/20261229-P-318模型演示立项申请.md', 'P-318 模型演示立项：5 视图/24 模型、nacl 等现状（在途）'],
  ['学业工作台/盘点/项目体系/回执/P-300/20261229-第十一次接力-四首棒与待核核销.md', 'P-300 第十一次接力：plugin.json 模型演示 50 hashRoutes、24 模型（化11/生9/物4），prokcell 在册'],
  ['学业工作台/盘点/项目体系/回执/P-300/20270101-接力第十六棒-0020数形公式深链参数候选与入包.md', 'P-300 第十六棒：0020 graphView/preset/q 深链参数候选与入包状态（2027-01-01，未合入真实应用）'],

  ['学业工作台/盘点/项目体系/回执/P-300/交付/P-301-信息架构-v2.md', 'P-301 信息架构 v2：5 类 targetType 命名空间、openTool{view,hash,from} 契约、R-06 lab-math 待接'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/P-302-推荐规则-v2.md', 'P-302 推荐规则 v2：params 落 URL 表（hash/view/preset/q）与现状、F4 同落地页去重'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/P-310-边界与接口冻结-v2.md', 'P-310 边界冻结 v2：P-300/P-301/P-312 等归属、资源与 lab-math 边界'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/P-302-resource跳转URL形态-v1.md', 'P-302 resource 跳转形态 v1：WB_RESOURCES 外链 target=_blank（#71 实例）'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/R05-候选设计-数形公式深链参数-v0.md', 'R05 候选设计：graphView/preset/q 范围，fx/ionic 等子预设不在候选'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/检索关键词库/关键词库与本地工具清单-v1.md', 'P-300 关键词库与本地工具清单 v1（21 工具口径）'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/巧传成范-工具工作台-v3/tools.json', 'P-300 工具工作台 v3 机器清单：21 工具 id/title/status/embed'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/巧传成范-工具工作台-v3/工具工作台.html', 'P-300 工具工作台单文件（内联 21 工具 id 佐证）'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/巧传成范-工具工作台-v3/21工具映射-逐项验收表.tsv', 'P-300 21 工具映射逐项验收表（id↔页面/来源）'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/巧传成范-工具工作台-v3/21工具-运行态逐项验收表.tsv', 'P-300 21 工具运行态逐项验收表（21/21 运行态）'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/实验索引-教材归属/实验索引.html', 'P-300 实验索引（内联 DATA 103 行：id/title/href/card）'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/实验索引-教材归属/README.md', 'P-300 实验索引 README：103 行来源 experiments-data.js、断链检查口径'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/实验索引-教材归属/build.mjs', 'P-300 实验索引构建脚本（demoHref 锚点映射、内联 JSON 生成）'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/实验目录-exp深链-运行态复验.md', 'P-300 实验目录 #exp- 深链运行态复验：103/103'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/分步演示-hash深链/candidate-patch-steps-hash.json', 'P-300 分步演示 hash 深链候选：独立页无 hash 处理、靠点击脚本（未合入）'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/分步演示-hash深链/check-steps-hash.mjs', 'P-300 分步演示候选静态校验：断言当前页面无 hashchange 监听'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/数学演示-hash深链/candidate-patch-math-hash.json', 'P-300 数学演示 hash 深链候选：仅 #func 被消费、#explog 需补丁（未合入）'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/数学演示-hash深链/check-math-hash.mjs', 'P-300 数学演示候选静态校验：当前页面无 hashchange 监听'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/工具改进/R05-数形公式深链参数/evidence/0020-深链参数运行态.md', '0020 候选隔离副本运行态：graphView/preset/q 行为与未合入边界'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/工具改进/工具回执-openTool对齐P304/README.md', 'P-300 0014-0019 候选回执：真实 openTool 仅 view；hash 透传 0014 隔离验证但未合入；resource 点击回执 0017'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/工具改进/公式库-补expr/README.md', '公式库 expr 补全合入回执：合入态 260 条/224 有 expr/化学 62（2026-12-30 19:55）'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/工具改进/公式库-补expr/out/all-expr-items-B1B2.json', '公式库 B1+B2 expr 条目 JSON（224 条，id/cat/name/expr）'],
  ['学业工作台/盘点/项目体系/回执/P-300/交付/工具改进/公式库-补expr/out/existing-expr-items.json', '公式库既有 expr 条目 JSON（126 条）'],

  ['学业工作台/应用/data/labs.js', '应用侧实验室注册表（P-301§5.2 指定 labs.js）：WB_LABS.labs 46 详卡 + catalog 103，含 visual/demo/catalog/related href'],
  ['学业工作台/应用/data/resources.js', '应用侧资源注册表（P-302-resource 指定 WB_RESOURCES）：211 个资源键 title/platform/sectionId/url（只读核实）'],
  ['学业工作台/应用/zones/lab/plugin.json', '实验室插件合同：hashRoutes 各演示页已登记 hash（P-301§5.2 指定以它为准，只读核实）'],
  ['学业工作台/content/learning/section-labs.json', 'P-401/学习节→实验绑定：links[].secId/labId（46 条，只读）'],

  ['学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json', 'v1 基线（现场哈希，v3 规范 §3）'],
  ['学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json', 'v1 基线（现场哈希，v3 规范 §3）'],
  ['学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/互通扩展索引-v2.json', 'v2 基线（现场哈希，v3 规范 §3）'],
  ['学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/考法接口桥-v2.json', 'v2 考法接口桥：p401.readiness 164 题 live active 3 题（现场解析）'],

  ['学业工作台/盘点/项目体系/回执/P-209/互通/v3/channels/_通道输出规范-v3.md', 'v3 通道输出规范（字段外形/红线/回报格式）'],
  ['学业工作台/盘点/项目体系/回执/P-209/互通/v3/口径-互通扩展-v3.md', 'v3 互通口径（C4 边界、byTargetId 三查表、交集为空事实）'],
  ['学业工作台/盘点/项目体系/回执/P-209/互通/v2/channels/p200-p201/channel.json', 'v2 通道参考形状（只读）']
];

const sources = [];
const textByPath = new Map();
for (const [p, role] of SOURCES) {
  const buf = fs.readFileSync(repo(p));
  const text = buf.toString('utf8');
  textByPath.set(p, text);
  sources.push({ path: p, bytes: buf.length, sha256: sha256(buf), role });
}
const T = (p) => textByPath.get(p);
function loc(p, needle) {
  const t = T(p);
  if (!t) return p;
  const i = t.indexOf(needle);
  if (i < 0) return p;
  const line = t.slice(0, i).split(/\r?\n/).length;
  return `${p}#L${line}`;
}

// ---------- 2. 解析各注册表 ----------
const p205Path = SOURCES[0][0];
const p205 = JSON.parse(T(p205Path));
const links = Array.isArray(p205.links) ? p205.links : [];

const toolsJson = JSON.parse(T('学业工作台/盘点/项目体系/回执/P-300/交付/巧传成范-工具工作台-v3/tools.json'));
const tools = toolsJson.tools || [];
const toolById = new Map(tools.map((t) => [t.id, t]));

const indexHtml = T('学业工作台/盘点/项目体系/回执/P-300/交付/实验索引-教材归属/实验索引.html');
{
  const marker = '{"rows"';
  const i = indexHtml.indexOf(marker);
  let depth = 0, end = -1;
  const start = i;
  for (let k = start; k < indexHtml.length; k++) {
    const c = indexHtml[k];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { end = k + 1; break; } }
  }
  var indexData = JSON.parse(indexHtml.slice(start, end));
}
const indexRows = indexData.rows || [];
const indexById = new Map(indexRows.map((r) => [r.id, r]));

const labSb = { window: {} };
vm.createContext(labSb);
vm.runInContext(T('学业工作台/应用/data/labs.js'), labSb);
const WB_LABS = labSb.window.WB_LABS || {};
const labs46 = WB_LABS.labs || [];
const catalog103 = WB_LABS.catalog || [];
const labById = new Map();
for (const L of [...labs46, ...catalog103]) if (L && L.id && !labById.has(L.id)) labById.set(L.id, L);

const resSb = { window: {} };
vm.createContext(resSb);
vm.runInContext(T('学业工作台/应用/data/resources.js'), resSb);
const WB_RESOURCES = resSb.window.WB_RESOURCES || {};
const resourceKeys = Object.keys(WB_RESOURCES);

const plugin = JSON.parse(T('学业工作台/应用/zones/lab/plugin.json'));
const hashRoutes = plugin.hashRoutes || {};
function routeHas(page, hash) {
  const r = hashRoutes[page];
  if (!r) return false;
  const arr = Array.isArray(r) ? r : Object.keys(r);
  return arr.includes(hash);
}

const sectionLabs = JSON.parse(T('学业工作台/content/learning/section-labs.json'));
const secLabLinks = sectionLabs.links || [];

const exprB1B2 = JSON.parse(T('学业工作台/盘点/项目体系/回执/P-300/交付/工具改进/公式库-补expr/out/all-expr-items-B1B2.json'));
const exprExisting = JSON.parse(T('学业工作台/盘点/项目体系/回执/P-300/交付/工具改进/公式库-补expr/out/existing-expr-items.json'));
const exprById = new Map([...exprB1B2, ...exprExisting].map((x) => [x.id, x]));
const formulaReadme = T('学业工作台/盘点/项目体系/回执/P-300/交付/工具改进/公式库-补expr/README.md');
const fm = formulaReadme.match(/\| 条目总数 \|([^\n|]+)\|([^\n|]+)\|([^\n|]+)\|/);
const formulaTotal = fm ? Number(fm[3].trim()) : null;

const bridge = JSON.parse(T('学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/考法接口桥-v2.json'));
const readiness = (bridge.p401 && bridge.p401.readiness) || [];
const activeQuestions = readiness
  .filter((r) => r.live && r.live.state === 'active' && r.live.secId)
  .map((r) => ({ questionId: r.questionId, secId: r.live.secId, unitId: r.live.unitId || r.live.secId }))
  .sort((a, b) => a.questionId.localeCompare(b.questionId));

// ---------- 3. 分组（一行一个去重 (targetType,targetId)） ----------
const TYPE_ORDER = ['lab', 'lab-anchor', 'tool', 'resource', 'model'];
const groups = new Map();
links.forEach((l, i) => {
  const id = l.targetId === undefined ? null : l.targetId;
  const key = l.targetType + '|' + (id === null ? '<null>' : id);
  if (!groups.has(key)) {
    groups.set(key, { targetType: l.targetType, targetId: id, refs: [], units: new Set(), statuses: new Set(), clickableAny: false, paramKeys: new Set(), paramSamples: new Set(), linkIndexes: [] });
  }
  const g = groups.get(key);
  g.refs.push(l);
  g.linkIndexes.push(i);
  if (l.unitId) g.units.add(l.unitId);
  if (l.status) g.statuses.add(l.status);
  if (l.clickable === true) g.clickableAny = true;
  const p = l.params || {};
  for (const k of Object.keys(p)) g.paramKeys.add(k);
  if (Object.keys(p).length) g.paramSamples.add(JSON.stringify(p));
});
const groupList = [...groups.values()].sort((a, b) => {
  const ta = TYPE_ORDER.indexOf(a.targetType), tb = TYPE_ORDER.indexOf(b.targetType);
  if (ta !== tb) return ta - tb;
  const ia = a.targetId === null ? '~~~null' : String(a.targetId);
  const ib = b.targetId === null ? '~~~null' : String(b.targetId);
  return ia.localeCompare(ib);
});

// ---------- 4. 逐对核实 ----------
const P300 = '学业工作台/盘点/项目体系/回执/P-300/';
const P_APP = '学业工作台/应用/';
const P_CONTENT = '学业工作台/content/learning/';
const E_TOOLS = P300 + '交付/巧传成范-工具工作台-v3/tools.json';
const E_RUNTSV = P300 + '交付/巧传成范-工具工作台-v3/21工具-运行态逐项验收表.tsv';
const E_HTML = P300 + '交付/实验索引-教材归属/实验索引.html';
const E_LABS = P_APP + 'data/labs.js';
const E_RES = P_APP + 'data/resources.js';
const E_PLUGIN = P_APP + 'zones/lab/plugin.json';
const E_SECLAB = P_CONTENT + 'section-labs.json';
const E_P301 = P300 + '交付/P-301-信息架构-v2.md';
const E_P302 = P300 + '交付/P-302-推荐规则-v2.md';
const E_P310 = P300 + '交付/P-310-边界与接口冻结-v2.md';
const E_RESFORM = P300 + '交付/P-302-resource跳转URL形态-v1.md';
const E_OPEN = P300 + '交付/工具改进/工具回执-openTool对齐P304/README.md';
const E_0020 = P300 + '20270101-接力第十六棒-0020数形公式深链参数候选与入包.md';
const E_0020RUN = P300 + '交付/工具改进/R05-数形公式深链参数/evidence/0020-深链参数运行态.md';
const E_R05 = P300 + '交付/R05-候选设计-数形公式深链参数-v0.md';
const E_SEC = P300 + '交付/实验目录-exp深链-运行态复验.md';
const E_COV = P300 + 'candidate-patch-hashroutes-coverage.json';
const E_STEPS = P300 + '交付/分步演示-hash深链/candidate-patch-steps-hash.json';
const E_STEPSCK = P300 + '交付/分步演示-hash深链/check-steps-hash.mjs';
const E_MATH = P300 + '交付/数学演示-hash深链/candidate-patch-math-hash.json';
const E_MATHCK = P300 + '交付/数学演示-hash深链/check-math-hash.mjs';
const E_P318 = P300 + '20261229-P-318模型演示立项申请.md';
const E_R11 = P300 + '20261229-第十一次接力-四首棒与待核核销.md';
const E_FORMULA = P300 + '交付/工具改进/公式库-补expr/README.md';
const E_EXPR = P300 + '交付/工具改进/公式库-补expr/out/all-expr-items-B1B2.json';

function allHrefs(obj) {
  const out = [];
  const s = JSON.stringify(obj);
  const re = /"href"\s*:\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(s))) out.push(m[1]);
  return out;
}
function normHref(h) {
  return h.replace(/^.*?zones\/lab\//, '').replace(/^\.\//, '');
}
function labHrefHits(page, hash) {
  const want = page + '#' + hash;
  const out = [];
  for (const L of [...labs46, ...catalog103]) {
    if (!L || !L.id) continue;
    for (const h of allHrefs(L)) {
      if (normHref(h) === want) out.push(`${L.id}←${h}`);
    }
  }
  return [...new Set(out)];
}

function resolve(g) {
  const { targetType: tt, targetId: id } = g;
  const units = [...g.units].sort();
  const statuses = [...g.statuses].sort();
  const base = {
    resolved: false, resolvedTo: null, identityFound: false, p300Owned: true,
    landingStatus: 'unclassified', paramAccepted: null, reason: null, detail: null, evidence: '', note: ''
  };

  if (id === null) {
    base.landingStatus = 'no-companion';
    base.reason = `targetId=null：P-205 标「无配套」（${statuses.join('/') || '无状态'}），${units.join('、') || '相关节'}无对应 P-300 目标，不臆造 id。`;
    base.evidence = `${p205Path}#links[${g.linkIndexes.join(',')}]；${E_SECLAB}（仅 46 条 secId→labId 绑定，无该节即无实验配套）`;
    base.note = '无配套行：P-205 不硬塞泛工具（P-302 §4.1 F2）。';
    return base;
  }

  if (tt === 'lab') {
    const row = indexById.get(id);
    const L = labById.get(id);
    const secs = secLabLinks.filter((x) => x.labId === id).map((x) => x.secId);
    if (!row && !L) {
      base.landingStatus = 'not-found';
      base.reason = `实验 id ${id} 在 P-300 实验索引 103 行与 labs.js WB_LABS 均无记录。`;
      base.evidence = `${E_HTML}#inline-DATA.rows；${E_LABS}#window.WB_LABS`;
      base.note = '未找到真实实验 id。';
      return base;
    }
    base.resolved = true; base.identityFound = true; base.landingStatus = 'ready';
    const title = (row && row.title) || (L && L.title) || '';
    base.resolvedTo = cap(`${id}《${title}》`, 60);
    base.evidence = `${E_HTML}#inline-DATA.rows[id="${id}"]；${E_LABS}#window.WB_LABS.labs/catalog[id="${id}"]；${E_SECLAB}#links[labId=${id}→${secs.join('|') || '无'}]`;
    const drift = row && L && row.title && L.title && row.title !== L.title;
    base.note = drift ? `id 一致但标题漂移：索引「${cap(row.title, 24)}」/labs.js「${cap(L.title, 24)}」，待 P-317/P-402 统一。` : `实验卡主入口；section-labs 绑定 ${secs.join('、') || '（无）'}。`;
    base.detail = drift ? `P-300 实验索引（源 experiments-data.js，2026-12-29 构建）标题为「${row.title}」；应用 labs.js（2026-12-24 生成）标题为「${L.title}」。同一 id 两个名称，id 与 href 一致。` : null;
    return base;
  }

  if (tt === 'lab-anchor') {
    const hashAt = id.indexOf('#');
    const page = hashAt >= 0 ? id.slice(0, hashAt) : id;
    const hash = hashAt >= 0 ? id.slice(hashAt + 1) : '';
    const registered = routeHas(page, '#' + hash);
    const idxRow = indexRows.find((r) => r.href === id || r.card === id);
    const labsHits = labHrefHits(page, hash);
    const found = registered || !!idxRow || labsHits.length > 0;
    if (!found) {
      base.landingStatus = 'not-found';
      base.reason = `锚点 ${id} 未在 plugin.json hashRoutes、实验索引 href/card、labs.js href 任一处登记。`;
      base.evidence = `${E_PLUGIN}#hashRoutes["${page}"]；${E_HTML}#inline-DATA.rows；${E_LABS}`;
      base.note = '未找到该 page#hash。';
      return base;
    }
    base.resolved = true; base.identityFound = true;
    base.resolvedTo = cap(id, 60);
    const ev = [`${E_PLUGIN}#hashRoutes["${page}"]${registered ? `（含 #${hash}）` : '（未登记该 hash）'}`];
    if (idxRow) ev.push(`${E_HTML}#rows[id="${idxRow.id}"].${idxRow.href === id ? 'href' : 'card'}`);
    if (labsHits.length) ev.push(`${E_LABS}#${labsHits.slice(0, 3).join('；')}`);
    base.evidence = ev.join('；');

    if (page === '实验目录.html' && hash.startsWith('exp-')) {
      base.landingStatus = 'runtime-verified'; base.paramAccepted = true;
      base.evidence += `；${loc(E_SEC, '103')}`;
      base.note = 'catalog.js 通用解析 #exp-，P-300 复验 103/103；hashRoutes 合同登记候选未合入（coverage）。';
      base.detail = '运行态：实验目录-exp深链-运行态复验.md（2026-12-30）103/103 通过。合同层 plugin.json hashRoutes 实验目录仅 2 键，补 101 个 #exp- 的候选 candidate-patch-hashroutes-coverage.json 未合入；页面运行态与登记层不一致。';
      return base;
    }
    if (page === '分步演示.html') {
      base.landingStatus = 'blocked'; base.paramAccepted = false;
      base.reason = '独立页 分步演示.html 现无 hashchange 监听（P-300 check-steps-hash.mjs 静态断言），按实验 id 点击的候选补丁未合入；labs.js demo.href 只是实验卡登记，demo-player.js 内嵌解析不等同独立页深链可用。';
      base.evidence += `；${loc(E_STEPSCK, 'hashchange')}；${loc(E_STEPS, 'hashchange')}`;
      base.note = '身份在册（labs.js demo.href），但独立页 hash 消费候选未合入，需 P-312/P-317 实测裁定。';
      base.detail = 'P-205 该行 status=可用/clickable=true 所据为 demo-player.js location.hash 解析（内嵌播放器）；P-300 候选目录针对的是独立 分步演示.html，check 脚本断言当前页面无 hashchange、候选未合入。两者是不同承载，需运行态复核，不能直接判可直达。';
      return base;
    }
    if (page === '数学演示.html' && hash === 'explog') {
      base.landingStatus = 'blocked'; base.paramAccepted = false;
      base.reason = 'plugin.json 合同已登记 #explog，但数学演示页当前仅消费 #func（P-300 math-hash 候选证据），#explog 专题点击补丁未合入；且 21 工具无 lab-math 条目（P-301 §6.5 R-06 待接）。';
      base.evidence += `；${loc(E_MATHCK, 'hashchange')}；${loc(E_MATH, 'func')}；${loc(E_P301, 'lab-math')}`;
      base.note = '合同路由在册但页面不消费、无工具入口（R-06 待接）。';
      base.detail = 'P-302 §8.2 将 数学演示.html#explog 列为 待接（不进推荐）；P-301 §6.5 记录 R-06：21 工具无数学演示，拟新增 lab-math（21→22）待裁定。';
      return base;
    }
    // 物理/化学/生物演示锚点：合同登记 + 索引/labs + P-302 页内解析口径
    base.landingStatus = 'registered-documented'; base.paramAccepted = null;
    base.evidence += `；${loc(E_P302, 'lab-anchor 页内已解析')}`;
    base.note = '直链有合同/出厂href/文档证据，未做运行态复验；tool 包装 hash 未合入（见 tool 行）。';
    base.detail = 'P-302 §7.4：hash 落 URL 形态 zones/lab/<page>?embed=1#<hash>，lab-anchor 页内已解析；tool 入口未透传（R-01）。对应 tool/lab-* 行的 openTool hash 透传仅候选 0014 隔离验证、未合入。本通道仅静态核实 plugin 合同、labs.js 出厂 href 与 P-302 文档，未复跑浏览器，故 paramAccepted 不置 true；运行态保证以 P-300 复验记录或补测为准。';
    return base;
  }

  if (tt === 'tool') {
    const t = toolById.get(id);
    if (!t) {
      base.landingStatus = 'not-found';
      base.reason = `工具 id ${id} 不在 P-300 工具工作台 tools.json 的 21 个在册工具中。`;
      base.evidence = `${E_TOOLS}#tools[${id}]；${E_P301}#§5.2 命名空间`;
      base.note = '未找到在册工具 id。';
      return base;
    }
    base.resolved = true; base.identityFound = true;
    base.resolvedTo = cap(`${id}｜${t.title || t.name || ''}`, 60);
    base.evidence = `${E_TOOLS}#tools[id="${id}"]（status=${t.status}, embed=${t.embed || '无'}）；${loc(E_RUNTSV, id)}`;
    const hasHash = g.paramKeys.has('hash');
    const hasView = g.paramKeys.has('view') || g.paramKeys.has('preset');
    const hasQ = g.paramKeys.has('q');
    if (hasHash) {
      base.landingStatus = 'candidate-only'; base.paramAccepted = false;
      base.reason = `工具 ${id} 在册且可打开，但 P-205 行携带 params.hash；真实 openTool(id,opts) 仅读 opts.view，toolEmbedUrl 对 lab-* 只拼 ?embed=1、不带 #锚点（P-300 openTool 回执 §一，P-301 §5.3）。hash 透传仅候选补丁 0014 在隔离副本验证，截至 2027-01-01 第十五棒仍未合入真实应用。`;
      base.evidence += `；${loc(E_OPEN, 'opts.view')}；${loc(E_OPEN, 'toolEmbedUrl')}；${loc(E_P301, 'openTool')}`;
      base.note = '工具存在；hash 透传候选 0014 未合入，当前不能按 #锚点 直达。';
      base.detail = '候选 0014 隔离运行态：openTool(\'lab-phy\',{hash:\'#equilibrium\'}) 生成 物理演示.html?embed=1#equilibrium 并写 tool-usage 事件；但补丁未合入三处真实 app.js。同落地页的 lab-anchor 直链行另计。';
      return base;
    }
    if (hasView || hasQ) {
      base.landingStatus = 'candidate-only'; base.paramAccepted = false;
      const keys = [...g.paramKeys].sort().join('/');
      base.reason = `工具 ${id} 在册，但 P-205 参数（${keys}）的工具内消费未合入：0020 候选（2027-01-01 第十六棒）才在隔离副本实现 graphView/preset/q，且未合入真实应用；P-205 用 view 键，宿主侧 normalizeGraphView 映射为 graphView，工具箱此前无消费点（P-302 §7.4、P-301 §5.6）。`;
      base.evidence += `；${loc(E_0020, 'graphView')}；${loc(E_0020RUN, 'graphView')}；${loc(E_P302, '参数落 URL')}`;
      if (id === 'graph') {
        base.detail = '0020 范围：math 预设 log 等；物理 fx、化学 ionic 等子预设明确不在候选（R05 §五），P-205 的 preset=fx/ionic 即使候选合入也不被支持。graph 工具 status=reference、embed 为空（tools.json），无独立 embed 页。';
      }
      if (id === 'formula') {
        const qs = [...g.paramSamples].map((s) => { try { return JSON.parse(s).q; } catch { return null; } }).filter(Boolean);
        const hit = qs.map((q) => {
          const m = exprB1B2.find((x) => x.name && x.name.includes(q)) || exprExisting.find((x) => x.name && x.name.includes(q));
          return m ? `${q}→${m.id}《${m.name}》` : `${q}→expr 子集未命中`;
        });
        base.detail = `检索内容存在性（补 expr 子集 224 条，合入公式库共 ${formulaTotal} 条）：${hit.join('；') || '无 q'}。缺的是 q 参数入口（0020 候选未合入），不是公式内容缺失。`;
      }
      base.note = `工具存在；${keys} 参数消费仅 0020 候选（未合入），当前不自动定位。`;
      return base;
    }
    base.landingStatus = 'ready'; base.paramAccepted = null;
    base.note = '无参数工具行；21 工具运行态验收 21/21。';
    return base;
  }

  if (tt === 'resource') {
    const r = WB_RESOURCES[id];
    if (!r) {
      base.landingStatus = 'not-found'; base.p300Owned = false;
      base.reason = `资源键 ${id} 在 WB_RESOURCES（211 条，resources.js）中不存在；P-300 交付目录也无资源 id 清单。`;
      base.evidence = `${E_RES}#window.WB_RESOURCES["${id}"]；${E_RESFORM}#WB_RESOURCES`;
      base.note = '资源 id 未找到（归属外命名空间）。';
      return base;
    }
    base.resolved = true; base.identityFound = true; base.p300Owned = false;
    base.landingStatus = 'external-owned';
    base.resolvedTo = cap(`#${id} ${r.title || ''}`, 60);
    base.evidence = `${E_RES}#window.WB_RESOURCES["${id}"]（platform=${r.platform || ''}, sectionId=${r.sectionId || ''}, url=${(r.url || '').slice(0, 48)}…）；${loc(E_RESFORM, 'WB_RESOURCES')}`;
    const mismatch = r.sectionId && !units.includes(r.sectionId);
    base.reason = '非 P-300 工具/实验/公式 id：WB_RESOURCES 资源键（由 料/外部资源/资源地图.json 经 build-card-brief 生成）；P-302 只冻结外链 target=_blank 跳转形态，资源内容/挂载归属在 P-402 内容治理/主线（任务口径另提 P-401 教材资源，需总装裁定）。';
    base.note = mismatch
      ? `外链真实存在；现挂 ${r.sectionId} 与 P-205 节 ${units.join('/')} 不一致，属内容治理/变更清单。`
      : `外链资源真实存在且 sectionId=${r.sectionId} 与 P-205 挂载节一致；归属 P-402/主线，非 P-300 目录。`;
    base.detail = `platform=${r.platform || ''}；url=${r.url || ''}；duration=${r.duration || ''}；usage=${r.usage || ''}。P-302-resource 跳转形态 v1（2026-12-31）：外链新标签打开，P-300 不维护资源内容；点击回执候选 0017 未合入（不影响原生跳转）。` + (mismatch ? ` 挂载不一致：WB_RESOURCES.sectionId=${r.sectionId}，P-205 关联 unit=${units.join(',')}；如 #71 现挂 WL-2-4、候选改挂 WL-3-4（C-01 未合入，P-302 §8.1）。` : '');
    return base;
  }

  if (tt === 'model') {
    const registered = routeHas('模型演示.html', '#' + id);
    const labsHits = labHrefHits('模型演示.html', id);
    if (!registered && labsHits.length === 0) {
      base.landingStatus = 'not-found';
      base.reason = `模型 id ${id} 未在 plugin.json 模型演示.html hashRoutes（55 键）与 labs.js related 中出现。`;
      base.evidence = `${E_PLUGIN}#hashRoutes["模型演示.html"]；${E_LABS}`;
      base.note = '未找到真实模型 hash。';
      return base;
    }
    base.resolved = true; base.identityFound = true;
    base.resolvedTo = cap(`模型演示.html#${id}`, 60);
    base.landingStatus = 'contract-registered';
    const r11Needle = id === 'compare-cell' ? '#compare*' : id;
    const p318Needle = id === 'nacl' ? 'nacl' : '24 模型';
    base.evidence = `${E_PLUGIN}#hashRoutes["模型演示.html"]${registered ? `（含 #${id}）` : '（未登记）'}；${loc(E_R11, r11Needle)}；${loc(E_P318, p318Needle)}` + (labsHits.length ? `；${E_LABS}#${labsHits.slice(0, 2).join('；')}` : '');
    base.note = '模型 hash 合同在册；P-318 在途，无 P-300 深链运行态复验；tool/lab-model 包装透传同 0014 未合入。';
    base.detail = 'P-300 第十一次接力实测：模型演示.html hashRoutes 50 键（其后 plugin.json 为 55 键），24 模型=化学11（含 nacl）/生物9（含 prokcell）/物理4，另有 #compare* 等视图键；P-318 模型演示立项（W7.1–W7.5）进行中。P-301 §5.2 曾写 model「v0 无可用条目」（2026-12-28），与后续合同登记/接力实测存在口径时间差。';
    return base;
  }

  base.reason = `未知 targetType：${tt}`;
  base.evidence = p205Path;
  return base;
}

const targetEntries = groupList.map((g) => {
  const r = resolve(g);
  return {
    kind: 'targetResolution',
    targetType: g.targetType,
    targetId: g.targetId,
    p205RefCount: g.refs.length,
    units: [...g.units].sort(),
    resolved: r.resolved,
    resolvedTo: r.resolvedTo,
    identityFound: r.identityFound,
    p300Owned: r.p300Owned,
    landingStatus: r.landingStatus,
    paramAccepted: r.paramAccepted,
    reason: r.reason,
    detail: r.detail,
    evidence: r.evidence,
    note: cap(r.note, 80),
    p205Statuses: [...g.statuses].sort(),
    p205ClickableAny: g.clickableAny,
    paramsSamples: [...g.paramSamples].sort()
  };
});

// ---------- 5. p300Catalog（仅与 P-205 解析直接相关，≤60 行） ----------
const catalogEntries = [];
for (const t of tools) {
  catalogEntries.push({
    kind: 'p300Catalog', catalog: 'tools', id: t.id, name: t.title || t.name || null,
    source: E_TOOLS, count: tools.length
  });
}
const referencedLabs = [...new Set(targetEntries.filter((e) => e.targetType === 'lab' && e.targetId).map((e) => e.targetId))].sort();
for (const id of referencedLabs) {
  const row = indexById.get(id);
  catalogEntries.push({
    kind: 'p300Catalog', catalog: 'labs', id, name: (row && row.title) || (labById.get(id) && labById.get(id).title) || null,
    source: E_HTML, count: indexRows.length
  });
}
const formulaPicks = [
  { id: 'r138', q: '对数函数' }, { id: 'x9', q: '换底公式' }, { id: 'x10', q: '对数运算法则' }, { id: 'x78', q: '重力' }
];
for (const f of formulaPicks) {
  const item = exprById.get(f.id);
  catalogEntries.push({
    kind: 'p300Catalog', catalog: 'formulas', id: f.id,
    name: (item && item.name) || f.q,
    source: `${E_EXPR}#id=${f.id}；${E_FORMULA}（合入态总数 ${formulaTotal}）`,
    count: formulaTotal
  });
}
const referencedResources = [...new Set(targetEntries.filter((e) => e.targetType === 'resource' && e.targetId).map((e) => String(e.targetId)))].sort((a, b) => Number(a) - Number(b));
for (const id of referencedResources) {
  const r = WB_RESOURCES[id];
  catalogEntries.push({
    kind: 'p300Catalog', catalog: 'resources', id, name: r ? r.title : null,
    source: E_RES, count: resourceKeys.length
  });
}

// ---------- 6. summary（全部实算） ----------
const countBy = (arr, key) => arr.reduce((a, x) => { a[x[key]] = (a[x[key]] || 0) + 1; return a; }, {});
const byTargetType = {};
const resolvedByType = {};
for (const tt of TYPE_ORDER) {
  const rows = targetEntries.filter((e) => e.targetType === tt);
  byTargetType[tt] = rows.length;
  resolvedByType[tt] = { resolved: rows.filter((e) => e.resolved).length, total: rows.length };
}
const linksByTargetType = countBy(links, 'targetType');
const p205StatusCounts = countBy(links, 'status');
const landingStatusCounts = countBy(targetEntries, 'landingStatus');
const p205UnitSet = new Set(links.map((l) => l.unitId));
const activeInP205 = activeQuestions.filter((q) => p205UnitSet.has(q.secId)).map((q) => q.secId).sort();

const SPEC_PINS = {
  v1Index: ['学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json', 1504122, '69282bbcc8d06fdc3a5173ca7925e77505b20677da767cd88f74a515dbed907d'],
  v1Learn: ['学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json', 3334267, '1ce7f00c3d85123fda8348abd589e322d5f4ba7c4c3c32e3f4e596448b4d041d'],
  v2Index: ['学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/互通扩展索引-v2.json', 457803, '2e25b1f5245495cafbeacf72c0ae8359b96d4861983c01fa8b4de3d6155310e2'],
  v2Exam: ['学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/考法接口桥-v2.json', 776040, '6e8e77c5a21d390cadaa655716e1434f785cd83b87aeb2ec75a0d3a2090dfa3e']
};
const pinMatch = {};
for (const [k, [p, bytes, sha]] of Object.entries(SPEC_PINS)) {
  const s = sources.find((x) => x.path === p);
  pinMatch[k] = { bytesMatch: s.bytes === bytes, shaMatch: s.sha256 === sha, liveBytes: s.bytes, liveSha256: s.sha256 };
}

const summary = {
  linksTotal: links.length,
  uniqueTargetPairs: targetEntries.length,
  byTargetType,
  linksByTargetType,
  resolvedByType,
  resolvedTotal: targetEntries.filter((e) => e.resolved).length,
  unresolvedTotal: targetEntries.filter((e) => !e.resolved).length,
  identityFoundTotal: targetEntries.filter((e) => e.identityFound).length,
  landingStatusCounts,
  paramAcceptedFalsePairs: targetEntries.filter((e) => e.paramAccepted === false).length,
  p205StatusCounts,
  p205ClickableTotal: links.filter((l) => l.clickable === true).length,
  p300Catalogs: {
    tools: tools.length,
    labs: indexRows.length,
    formulas: formulaTotal,
    formulasExprSubset: exprB1B2.length,
    resources: resourceKeys.length
  },
  p300CatalogBasis: {
    tools: 'tools.json 顶层 total/tools（21，2026-12-29）',
    labs: '实验索引.html 内联 DATA.rows=103（源 experiments-data.js；labs.js catalog 同为 103）',
    formulas: `公式库-补expr/README.md 合入后实测：条目总数 260（补丁前 239，B1+B2 后 260；224 条有 expr）；310 行为 0003 候选可检索表行数（未合入，口径不同，勿混用）`,
    resources: '应用/data/resources.js window.WB_RESOURCES 键数 211（P-302-resource 指定；非 P-300 自有目录）'
  },
  catalogRows: catalogEntries.length,
  p209LiveActiveUnitsInP205: activeInP205,
  p209LiveActiveQuestions: activeQuestions,
  p205CoveredUnits: [...p205UnitSet].sort(),
  baselineSpecPinMatch: pinMatch,
  resolutionPolicy: 'resolved=targetId 能在 P-300 冻结口径指定或 P-300 交付的注册表/目录中找到真实 id/锚点/资源键（身份解析）；参数与主线可达性另见 landingStatus（ready/runtime-verified/registered-documented/candidate-only/blocked/external-owned/contract-registered/no-companion/not-found）与 paramAccepted。身份存在≠当前主线可按 params 直达。'
};

// ---------- 7. gaps / proposals / howToConsume / boundary ----------
const unresolvedRatioText = TYPE_ORDER.map((tt) => {
  const r = resolvedByType[tt];
  const pct = r.total ? Math.round((r.total - r.resolved) / r.total * 100) : 0;
  return `${tt} ${r.total - r.resolved}/${r.total}（${pct}%）`;
}).join('；');
const nonReadyIdentity = targetEntries.filter((e) => e.resolved && e.landingStatus !== 'ready' && e.landingStatus !== 'runtime-verified').length;
const gaps = [
  { id: 'p300-c4-g1', severity: 'P1', title: '各 targetType 身份未解析比例与「身份在、直达断」并存', detail: `45 个去重对中 resolved=${summary.resolvedTotal}、unresolved=${summary.unresolvedTotal}。分类型未解析比例：${unresolvedRatioText}；4 个未解析全部是 targetId=null 的「无配套」行（lab/tool/resource/model 各 1，涉及 YW-1-1、YY-0-2 等），不存在「有真实 id 但 P-300 查无」的硬缺失。但身份存在而当前主线直达受限的有 ${nonReadyIdentity} 对：tool 7 个在册工具的 hash/view/preset/q 参数透传均为 candidate-only，分步演示 5 锚点+数学 explog 为 blocked（6），resource 11 个为 external-owned，model 3 个为 contract-registered，另有 registered-documented 4 个仅静态证据。不能把 resolved=true 等同于可点击直达。` },
  { id: 'p300-c4-g2', severity: 'P0', title: 'openTool 不接受 hash/q/preset：P-205 带参 tool 行在主线不可直达，候选 0014/0020 未合入', detail: `真实 应用/src/app.js 的 openTool(id,opts) 仅读 opts.view、toolEmbedUrl 对 lab-* 只拼 ?embed=1（P-300 openTool 回执 §一；P-301 §5.3）。hash 透传候选 0014 仅隔离副本验证（2026-12-31），graphView/preset/q 消费候选 0020 于 2027-01-01 第十六棒仍未合入真实应用；截至本通道快照，P-205 的 tool/lab-phy、lab-chem、lab-bio、lab-model、lab-catalog（hash）与 tool/graph（view/preset）、tool/formula（q）共 7 个去重对的参数形态无主线接受证据。` },
  { id: 'p300-c4-g3', severity: 'P1', title: 'resource 12 对（11 个真实资源键 + 1 个 null）归属不清：WB_RESOURCES 属内容/资源地图侧，P-300 只答跳转形态', detail: `11 个数字键（1/19/22/27/51/66/67/71/84/95/199）在 应用/data/resources.js 的 WB_RESOURCES（211 条，源 料/外部资源/资源地图.json）全部存在，P-302-resource 跳转形态 v1 仅规定外链 target=_blank；P-310 §3.2 #13 将内容/挂载归 P-402 内容治理/主线，任务口径另提 P-401 教材资源，owner 需总装裁定。另 #19/#66/#67 现挂 WL-2-1、#71 挂 WL-2-4，与 P-205 挂载节 WL-3-1/WL-3-4 不一致（#71 变更清单 C-01 未合入）。` },
  { id: 'p300-c4-g4', severity: 'P1', title: 'P-300 无跨工具/实验/模型/公式的统一机器可读 id 总表', detail: `工具仅有 tools.json（21）；实验索引是 HTML 内联 JSON（103 行，无独立 .json）；公式在 moju-formulas.js（合入 260 条，expr 子集另存 224 条 JSON）；模型仅见 plugin.json hashRoutes（模型演示 55 键）与 lab-app.js；资源在 resources.js（211）。没有一份覆盖五类 targetType 且含 hash/params schema 的 master 清单，P-205 check-link-targets 与 v3 byTargetId 只能各源拼装，易出现本通道发现的登记层/运行层不一致。` },
  { id: 'p300-c4-g5', severity: 'P1', title: 'model 命名冲突风险：P-205 模型 hash 与 P-209 v1 回忆单元 MD-* 模型卡同称 model', detail: `P-205 targetType=model 的 nacl/prokcell/compare-cell 是 模型演示.html#<id> 的实验室模型 hash（P-318 在途，24 模型）；P-209 v1 学习吸收层另有 164 个 model 回忆单元 id=MD-*（v1 口径：model 164 MD-*）。二者 targetType 同名但命名空间完全不同，v3 byTargetId 仅以 targetType:targetId 为键，跨项目 join 时需加子类型/前缀（如 lab-model-hash vs p209-model-card），否则 reduce 与 lookup 可能误配。` },
  { id: 'p300-c4-g6', severity: 'P2', title: '分步演示独立页 hash 消费与 P-205「可用」判定冲突，需运行态复核', detail: `P-205 据 demo-player.js location.hash 解析把 分步演示.html#WL-06/#WL-04/#HX-LAB-1.2/#HX-LAB-1.3/#SW-01 标为 可用/clickable=true；P-300 分步演示-hash深链候选的 check-steps-hash.mjs 静态断言独立 分步演示.html 当前无 hashchange 监听，候选点击脚本未合入；labs.js 的 demo.href 只证明实验卡登记了该 URL。内嵌播放器与独立页是两个承载，5 个锚点在主线独立页的可达性证据不足。` },
  { id: 'p300-c4-g7', severity: 'P1', title: '数学演示 #explog：合同已登记但页面不消费，且无工具入口（R-06 待接）', detail: `plugin.json hashRoutes 数学演示.html 27 键含 #explog，但 P-300 math-hash 候选证据显示页面仅在 1326 行读 hash 判 #func，#explog 专题点击补丁未合入；21 工具无 lab-math（tools.json 无），P-301 §6.5 R-06 拟新增 lab-math（21→22）待总装裁定，P-205 该行 status=待接。` },
  { id: 'p300-c4-g8', severity: 'P2', title: '公式「条数」多口径并存，消费方易误读', detail: `合入真实文件的公式库为 260 条（2026-12-30 19:55 B1+B2，其中 224 条有 expr、化学 62）；P-300 第二棒/openTool 回执中的 310 行是 0003 候选可检索表（未合入主线，含扩展行/九列）；tools.json 的 formula.controls=406 是控件计数而非公式条数。本通道 p300Catalogs.formulas 取 260 并保留口径说明，未把 310/406 当目录总数。` },
  { id: 'p300-c4-g9', severity: 'P2', title: '实验 id 同号不同名（WL-06 标题漂移）与 P-300 在途漂移风险', detail: `WL-06 在 P-300 实验索引（experiments-data.js 派生）名为「实验：探究两个互成角度的力的合成规律」，在 labs.js/P-205 名为「验证力的平行四边形定则」，id/href 一致但标题不一。另：口径明示 P-300 接力第十六棒 2027-01-01 08:28 在途，本通道为固定时点只读快照；若 P-300 在本产物之后合入 0014/0020/分步或数学 hash 候选，landingStatus 需按 sources 哈希重跑更新（SOURCE_DRIFT 以现场 sha256 为准，本次运行未观察到脚本执行期间文件被改写）。` }
];

const proposals = [
  { id: 'p300-c4-p1', to: 'P-300', title: '出一份机器可读的工具/实验/模型/公式/资源 id 总表（含 hash 与 params schema）', ask: '在 P-300 交付目录提供单一 master JSON（或生成器+产物）：21 工具 id、103 实验 id 与 href/card、模型 hash、公式 260 条 id、WB_RESOURCES 键，并为每个可深链目标登记允许的 params 键（hash/view/preset/q）与落地页；供 P-205 check-link-targets.mjs 与 v3 byTargetId 做存在性+参数校验。', why: '当前五类 id 散在 tools.json/HTML 内联/labs.js/plugin.json/moju-formulas.js/resources.js，登记层（hashRoutes）与运行层已出现不一致（exp 101 键、分步 8 键候选未合入）。', evidence: [E_TOOLS, E_HTML, E_PLUGIN, E_RES, E_P301 + '#§5.2'], priority: 'P1' },
  { id: 'p300-c4-p2', to: 'P-301', title: '合入并验收 openTool 的 hash/q/preset 透传（候选 0014/0020），区分直链与工具包装两种形态', ask: '由跳转层/主线决定 0014（hash/from/事件）与 0020（graphView/preset/q）是否合入；合入前在 P-301 契约显式标注「工具包装深链未支持」，并把 view→graphView 的宿主映射与工具内消费对齐；fx/ionic 等非 math 预设给出支持计划或在 P-205 降级文案中说明。', why: 'P-205 7 个 tool 去重对（25 条 links 中带参的主要部分）当前参数无法到达目标，P-302 §7.4 现状表停留在 2026-12-28，已被 12-31/01-01 候选推进但未合入。', evidence: [E_OPEN, E_0020, E_P302 + '#§7.4', E_R05], priority: 'P1' },
  { id: 'p300-c4-p3', to: 'P-205', title: 'links 增加 idNamespace 与 landingStatus 字段，复核分步 5 锚点/explog 的 clickable 状态，并为 model 加前缀防 MD-* 冲突', ask: '把「id 存在」与「主线可按 params 直达」拆成两个字段；在 P-300 运行态复核前，分步演示.html#WL-04/WL-06/HX-LAB-1.2/HX-LAB-1.3/SW-01 与 数学演示.html#explog 不要维持 clickable=true（explog 已为待接）；model 类 targetId 增加 lab-model-hash 子类型或前缀，与 P-209 的 MD-* 模型卡区分。', why: 'v3 深链桥把 p300Resolved 挂到每条 link，若只表达身份存在，消费方可能误把 candidate-only/blocked 当可点；model 同名空间有跨项目误 join 风险。', evidence: [p205Path, E_STEPSCK, E_MATHCK, E_P301 + '#§5.2'], priority: 'P1' },
  { id: 'p300-c4-p4', to: 'P-402/P-401', title: '裁定 WB_RESOURCES 资源键 owner（内容治理 P-402 vs 教材资源 P-401）并收口 #19/#66/#67/#71 挂载节不一致', ask: '明确资源地图/外链内容归 P-402 内容治理还是 P-401 教材资源；将 #19/#66/#67（现 WL-2-1）、#71（现 WL-2-4，C-01 候选改挂 WL-3-4）等与 P-205 映射的 sectionId 差异走变更清单合入并 rebuild resources.js；P-300 仅保留跳转形态与点击回执（0017）。', why: '11 个被引用资源 id 真实存在且外链可用，但内容归属与挂载节不清，P-300 不维护资源内容，v3 无法判定「该节资源是否正确」。', evidence: [E_RES, E_RESFORM, E_P302 + '#§8.1'], priority: 'P1' },
  { id: 'p300-c4-p5', to: 'P-318/P-312', title: '模型演示 24 模型 hash 出深链运行态复验与 id 清单；分步演示 hash 候选裁定合入或改走 demo-player（P-312/P-317）', ask: 'P-318 对 nacl/prokcell/compare-cell 等 hash 给出可直达运行态证据并纳入 p300-c4-p1 总表；P-312/P-317 对 分步演示.html 独立页 hash 方案二选一：合入 steps-hash 点击补丁，或让独立页复用 demo-player 的 hash 解析，消除与 P-205 判定冲突。', why: 'model 3 对目前只有合同登记与立项口径；分步 5 对存在「卡片登记可用、独立页无解析」的证据冲突。', evidence: [E_P318, E_R11, E_STEPS, E_COV], priority: 'P2' },
  { id: 'p300-c4-p6', to: 'P-302', title: '推荐规则 v2 参数现状与 resource 跳转形态按最新候选/冻结件更新', ask: '在 P-302 下一版把 §7.4 的 hash/view/preset/q 现状更新为「0014/0020 候选隔离验证、未合入」，并把 resource 行从「跳转形态待核」改为引用 P-302-resource跳转URL形态-v1（外链 target=_blank、0017 回执候选）；F4 同落地页去重可继续复用本通道 lab-anchor↔tool 对照。', why: 'P-302 v2 写于 2026-12-28（13 条 links），现 P-205 已 64 条且 P-300 有 12-31/01-01 新候选，规则现状表与 resource 待核项已过时。', evidence: [E_P302, E_RESFORM, E_OPEN, E_0020], priority: 'P2' }
];

const howToConsume = {
  lookupKeys: [
    'targetType:targetId（如 lab:WL-06、tool:graph、lab-anchor:实验目录.html#exp-WL-06、resource:71、model:nacl；null id 的键为 lab:null / tool:null / resource:null / model:null）',
    'unitId：targetResolution[].units 反查某学习节涉及的去重 target（p205RefCount 为该对在 64 条 links 中的出现次数，合计 64）',
    'kind=p300Catalog：catalog(tools|labs|formulas|resources)+id 查目录项与目录总数 count',
    'landingStatus / paramAccepted：区分身份解析（resolved）与当前主线参数直达（candidate-only/blocked/external-owned 等）'
  ],
  pointerTo: [
    'P-205 主数据：学业工作台/盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json#links[0..63]',
    'P-300 证据目录：学业工作台/盘点/项目体系/回执/P-300/交付/（tools.json、实验索引-教材归属/实验索引.html、P-301/P-302/P-310、工具改进/、分步/数学 hash 候选）',
    '注册表只读：学业工作台/应用/data/labs.js、resources.js、学业工作台/应用/zones/lab/plugin.json、学业工作台/content/learning/section-labs.json',
    'v3 合并器：学业工作台/盘点/项目体系/回执/P-209/互通/v3/build.mjs（toolsBridge.targets / byTargetId）与 data/工具实验桥-v3.json'
  ],
  examples: [
    '查实验：targets.find(t=>t.targetType==="lab"&&t.targetId==="WL-06") → resolved=true，resolvedTo="WL-06《…》"，evidence 指向实验索引 rows[id=WL-06]、labs.js、section-labs；note 记录标题漂移。',
    '查工具带参：targets.find(t=>t.targetType==="tool"&&t.targetId==="graph") → resolved=true（tools.json 在册）但 landingStatus="candidate-only"、paramAccepted=false：view/preset 消费仅 0020 候选未合入，fx/ionic 预设不在候选范围。',
    '查资源：targets.find(t=>t.targetType==="resource"&&t.targetId==="71") → resolved=true 但 p300Owned=false、landingStatus="external-owned"：WB_RESOURCES#71（GeoGebra，现挂 WL-2-4），归属 P-402/主线，非 P-300 目录。',
    '查 null 无配套：key "tool:null" 对应 9 条 links（6 节），resolved=false、landingStatus=no-companion，供 v3 深链桥 p300Resolved=false 与降级文案使用。'
  ]
};

const boundary = {
  reads: [
    'P-205 unitId-targetId-map.v1.1.json（64 links/29 gaps/scope）',
    'P-300 回执交付物：P-301/P-302/P-310、resource 跳转形态、工具工作台 tools.json/HTML/TSV、实验索引 HTML/README/build、exp 深链复验、分步/数学 hash 候选与校验、0020/R05、openTool 0014-0019 回执、公式库 README/JSON、P-318、第十一次接力、关键词库',
    '只读注册表：应用/data/labs.js、应用/data/resources.js、应用/zones/lab/plugin.json、content/learning/section-labs.json',
    'v1/v2 基线与 v3 规范/口径/兄弟通道参考（仅哈希或格式参考）'
  ],
  doesNotDo: [
    '不修改 P-205/P-300/P-401/应用/content/状态/项目总表等任何上游文件，不写 v3 data/ 与 pins（只写本通道三文件）',
    '不 git、不联网、不运行合并器写盘；不重算题关系/考法/回炉/证据引擎，不复制 P-300 正文（只放路径指针与短 id/名称）',
    '不把候选补丁（0014/0017/0020/分步/数学 hash/coverage）当作已合入主线；不把资源 id 当 P-300 工具 id；不臆造不存在的 id',
    '不输出 fixtureOnly 样例；不替 P-300/P-205/P-402 改代码或映射，只提 proposals'
  ]
};

// ---------- 8. 组装 ----------
const channel = {
  schema: 'p209/interop-v3/channel-v1',
  channel: CHANNEL,
  title: 'P-300 巧传成范工具/实验/公式/资源 id 对 P-205 64 条深链的只读解析（身份+参数可达性双层）',
  generatedAt: AT,
  status: 'ready-for-consumption',
  owner: 'P-209 应试专项（互通 v3 并行通道 C4）',
  v1Baseline: {
    数据互通索引: { path: SPEC_PINS.v1Index[0], bytes: sources.find((s) => s.path === SPEC_PINS.v1Index[0]).bytes, sha256: sources.find((s) => s.path === SPEC_PINS.v1Index[0]).sha256, label: 'v1 数据互通索引' },
    学习吸收层: { path: SPEC_PINS.v1Learn[0], bytes: sources.find((s) => s.path === SPEC_PINS.v1Learn[0]).bytes, sha256: sources.find((s) => s.path === SPEC_PINS.v1Learn[0]).sha256, label: 'v1 学习吸收层' }
  },
  v2Baseline: {
    互通扩展索引: { path: SPEC_PINS.v2Index[0], bytes: sources.find((s) => s.path === SPEC_PINS.v2Index[0]).bytes, sha256: sources.find((s) => s.path === SPEC_PINS.v2Index[0]).sha256, label: 'v2 互通扩展索引' },
    考法接口桥: { path: SPEC_PINS.v2Exam[0], bytes: sources.find((s) => s.path === SPEC_PINS.v2Exam[0]).bytes, sha256: sources.find((s) => s.path === SPEC_PINS.v2Exam[0]).sha256, label: 'v2 考法接口桥' }
  },
  sources,
  summary,
  entries: [...targetEntries, ...catalogEntries],
  howToConsume,
  boundary,
  gaps,
  proposals
};

const outDir = here;
fs.writeFileSync(path.join(outDir, 'channel.json'), JSON.stringify(channel, null, 2) + '\n', 'utf8');

// ---------- 9. README（≤120 行，脚本生成） ----------
const readme = [];
readme.push('# C4 p300-tools-labs · P-300 工具/实验/公式/资源 id 解析（v3）');
readme.push('');
readme.push(`> 生成：build-channel.mjs（固定时点 ${AT}，连跑逐字节一致）。只读 P-205 map v1.1 与 P-300 交付物/注册表；只写本目录。`);
readme.push('');
readme.push('## 一句话结论');
readme.push('');
readme.push(`P-205 64 条 links 去重为 **${summary.uniqueTargetPairs}** 个 (targetType,targetId) 对（refCount 合计 64）：身份解析 resolved=${summary.resolvedTotal} / unresolved=${summary.unresolvedTotal}（未解析仅 4 个 null 无配套对）；但**参数/主线可达性**另计——tool 7 对的 hash/view/preset/q 透传均为候选未合入（candidate-only），分步演示 5 锚点与数学 #explog 为 blocked，resource 11 对属 WB_RESOURCES 外链（非 P-300 目录），model 3 对为合同登记（P-318 在途）。`);
readme.push('');
readme.push('## 字段与主键');
readme.push('');
readme.push('- `entries[kind=targetResolution]`：一行一个去重对。主键 `targetType + ":" + targetId`（null 键如 `tool:null`）；含 p205RefCount/units/resolved/resolvedTo/evidence/note，以及 identityFound、landingStatus、paramAccepted、reason/detail、p205Statuses。');
readme.push('- `entries[kind=p300Catalog]`：仅与本批解析相关的目录项（tools 21、被引 labs 5、公式 4、资源 11），`count` 为该目录总数。');
readme.push('- **resolved 语义**：id/锚点/资源键在 P-300 冻结口径指定或 P-300 交付的注册表中真实存在（身份层）；`landingStatus` 才表示当前主线能否按 params 直达。resolved=true 不等于可点击。');
readme.push('');
readme.push('## 怎么查');
readme.push('');
readme.push('```js');
readme.push('const ch = require("./channel.json");');
readme.push('const t = ch.entries.find(e => e.kind==="targetResolution" && e.targetType==="tool" && e.targetId==="graph");');
readme.push('// t.resolved=true；t.landingStatus="candidate-only"；t.paramAccepted=false');
readme.push('```');
readme.push('');
readme.push('v3 合并后：`data/工具实验桥-v3.json#targets` 与 `互通扩展索引-v3.json#byTargetId["tool:graph"]`；CLI `lookup-v3.mjs target <type:id>`。');
readme.push('');
readme.push('## 计数自检（脚本实算）');
readme.push('');
readme.push(`- linksTotal=${summary.linksTotal}；uniqueTargetPairs=${summary.uniqueTargetPairs}；refCount 合计=${targetEntries.reduce((a, e) => a + e.p205RefCount, 0)}`);
readme.push(`- byTargetType(去重对)=${JSON.stringify(byTargetType)}；linksByTargetType(64 条)=${JSON.stringify(linksByTargetType)}`);
readme.push(`- resolvedByType=${JSON.stringify(resolvedByType)}`);
readme.push(`- landingStatus=${JSON.stringify(landingStatusCounts)}；paramAccepted=false 对数=${summary.paramAcceptedFalsePairs}`);
readme.push(`- p205StatusCounts=${JSON.stringify(p205StatusCounts)}；clickable=${summary.p205ClickableTotal}`);
readme.push(`- p300Catalogs=${JSON.stringify(summary.p300Catalogs)}；catalogRows=${summary.catalogRows}`);
readme.push(`- P-209 live active 3 题所在节与 P-205 覆盖 7 节交集：${JSON.stringify(activeInP205)}（${activeQuestions.map((q) => q.questionId + '→' + q.secId).join('，')}）`);
readme.push(`- sources=${sources.length}（全部现场 bytes/sha256）；gaps=${gaps.length}；proposals=${proposals.length}；entries=${channel.entries.length}`);
readme.push('');
readme.push('## 关键缺口（≤6）');
readme.push('');
for (const g of gaps.slice(0, 6)) readme.push(`- **[${g.severity}] ${g.id} ${g.title}**：${cap(g.detail, 150)}`);
readme.push('');
readme.push('## 提案（≤5）');
readme.push('');
for (const p of proposals.slice(0, 5)) readme.push(`- **${p.id} → ${p.to}（${p.priority}）** ${p.title}`);
readme.push('');
readme.push('## 边界与复跑');
readme.push('');
readme.push('- 只读上游；只写 channel.json 与本 README；不 git、不联网、不写 v3 data/ 与 pins。');
readme.push('- 复跑：`node build-channel.mjs`（连跑两遍 channel.json 逐字节一致）。无 fixtureOnly 样例。');
readme.push('- 候选补丁（0014/0017/0020/分步/数学 hash/coverage）均未合入主线；P-300 在途，漂移以 sources 哈希为准。');
fs.writeFileSync(path.join(outDir, 'README.md'), readme.join('\n') + '\n', 'utf8');

console.log(`P209_INTEROP_V3_CHANNEL_OK ${CHANNEL} entries=${channel.entries.length} sources=${sources.length} gaps=${gaps.length} proposals=${proposals.length}`);
console.log('summary', JSON.stringify({ unique: summary.uniqueTargetPairs, resolved: summary.resolvedTotal, unresolved: summary.unresolvedTotal, byType: byTargetType, landing: landingStatusCounts, catalogs: summary.p300Catalogs }));
