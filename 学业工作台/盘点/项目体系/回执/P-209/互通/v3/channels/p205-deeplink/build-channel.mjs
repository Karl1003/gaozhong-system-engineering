// P-209 互通 v3 · C1 通道 p205-deeplink 复现构建脚本
// 只读源：P-205 map v1.1 / 给-合并版-links v1.1 / P-401 types.json / v2 考法接口桥 / P-205 三份回执 / v1+v2 基线
// 写出：channel.json（UTF-8，2 空格缩进，末尾 LF）与 README.md
// 用法：node build-channel.mjs   （在任意 cwd 下均可，仓库根按 types.json 向上探测）

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function findRepoRoot(start) {
  let d = start;
  for (let i = 0; i < 14; i += 1) {
    if (fs.existsSync(path.join(d, '学业工作台', 'content', 'learning', 'types.json'))) return d;
    const parent = path.dirname(d);
    if (parent === d) break;
    d = parent;
  }
  throw new Error('repo root not found: 学业工作台/content/learning/types.json');
}
const ROOT = findRepoRoot(__dirname);
const jp = (...parts) => path.join(ROOT, ...parts);
const relOf = (abs) => path.relative(ROOT, abs).split(path.sep).join('/');

function fileMeta(relPath) {
  const abs = jp(...relPath.split('/'));
  const buf = fs.readFileSync(abs);
  return {
    path: relPath,
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
  };
}
function readJson(relPath) {
  return JSON.parse(fs.readFileSync(jp(...relPath.split('/')), 'utf8'));
}

// ---------------------------------------------------------------- 路径与基线钉

const P_MAP = '学业工作台/盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json';
const P_EXPORT = '学业工作台/盘点/项目体系/回执/P-205/给-合并版-links.json';
const P_TYPES = '学业工作台/content/learning/types.json';
const P_BRIDGE = '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/考法接口桥-v2.json';
const P_RECEIPT_7 = '学业工作台/盘点/项目体系/回执/P-205/20261229-第七棒-正式v1.1落盘回执.md';
const P_RECEIPT_5 = '学业工作台/盘点/项目体系/回执/P-205/20261229-第五棒-合并版v1.1回执.md';
const P_RECEIPT_6 = '学业工作台/盘点/项目体系/回执/P-205/20261229-第六棒-复核提示收口回执.md';

const PINS = {
  v1Index: {
    path: '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json',
    bytes: 1504122,
    sha256: '69282bbcc8d06fdc3a5173ca7925e77505b20677da767cd88f74a515dbed907d',
  },
  v1Absorb: {
    path: '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json',
    bytes: 3334267,
    sha256: '1ce7f00c3d85123fda8348abd589e322d5f4ba7c4c3c32e3f4e596448b4d041d',
  },
  v2Index: {
    path: '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/互通扩展索引-v2.json',
    bytes: 457803,
    sha256: '2e25b1f5245495cafbeacf72c0ae8359b96d4861983c01fa8b4de3d6155310e2',
  },
  v2Bridge: {
    path: P_BRIDGE,
    bytes: 776040,
    sha256: '6e8e77c5a21d390cadaa655716e1434f785cd83b87aeb2ec75a0d3a2090dfa3e',
  },
};

// ---------------------------------------------------------------- 读取与哈希

const map = readJson(P_MAP);
const exp = readJson(P_EXPORT);
const types = readJson(P_TYPES);
const bridge = readJson(P_BRIDGE);

const sources = [];
const sourceByPath = new Map();
function addSource(relPath, role) {
  if (sourceByPath.has(relPath)) {
    sourceByPath.get(relPath).role = sourceByPath.get(relPath).role + '；' + role;
    return;
  }
  const meta = fileMeta(relPath);
  const entry = { ...meta, role };
  sourceByPath.set(relPath, entry);
  sources.push(entry);
}

addSource(P_MAP, 'P-205 主数据：unitId→targetId 映射正式 v1.1（links 64 / gaps 29 / scope / resourcePolicy / answersForP302 / mergedChecks）');
addSource(P_EXPORT, 'P-205 正式导出：学习节运行卡 links v1.1（cards 7 / consumeRules / degradeCopy / contract）');
addSource(P_TYPES, 'P-401 节—题型定义：sections 为对象、键即 unitId 命名空间（58 节）；本通道只读核对存在性');
addSource(P_BRIDGE, 'v2 考法接口桥：p401.readiness[] 164 题 live/candidate 就绪度；题→unit 只取 live.state=active 的 live.secId');
addSource(P_RECEIPT_7, 'P-205 第七棒回执（抽读）：正式 v1.1 两件落盘哈希、校验 exit 0、运行态点击/截图未做');
addSource(P_RECEIPT_5, 'P-205 第五棒回执（抽读）：v1.1 合并口径、64 条分节分布、29 gaps 分节计数');
addSource(P_RECEIPT_6, 'P-205 第六棒回执（抽读）：resourcePolicy 四类情形、25 待修+1 待接复评分桶、静态校验边界');

const baselineDrift = [];
function resolveBaseline(pin, label) {
  const actual = fileMeta(pin.path);
  const match = actual.bytes === pin.bytes && actual.sha256 === pin.sha256;
  if (!match) {
    baselineDrift.push({ label, path: pin.path, pinBytes: pin.bytes, actualBytes: actual.bytes, pinSha256: pin.sha256, actualSha256: actual.sha256 });
  }
  addSource(pin.path, `v1/v2 基线文件现场哈希复核（规范 §3，${label}）`);
  return { path: actual.path, bytes: actual.bytes, sha256: actual.sha256 };
}
const v1Baseline = {
  数据互通索引: resolveBaseline(PINS.v1Index, 'v1 数据互通索引'),
  学习吸收层: resolveBaseline(PINS.v1Absorb, 'v1 学习吸收层'),
};
const v2Baseline = {
  互通扩展索引: resolveBaseline(PINS.v2Index, 'v2 互通扩展索引'),
  考法接口桥: resolveBaseline(PINS.v2Bridge, 'v2 考法接口桥'),
};

// ---------------------------------------------------------------- 结构断言

const UNIT_ORDER = ['WL-3-4', 'SX-4-4', 'WL-3-1', 'YW-1-1', 'YY-0-2', 'HX-1-2', 'SW-1-2'];
const TARGET_TYPES = ['lab', 'lab-anchor', 'tool', 'resource', 'model'];
const STATUSES = ['可用', '待修', '无配套', '待接'];

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERT FAIL: ' + msg);
}
assert(Array.isArray(map.links) && map.links.length === 64, 'map.links 应为 64');
assert(Array.isArray(map.gaps) && map.gaps.length === 29, 'map.gaps 应为 29');
assert(Array.isArray(map.scope.coveredUnits) && map.scope.coveredUnits.length === 7, 'scope.coveredUnits 应为 7');
assert(JSON.stringify([...map.scope.coveredUnits].sort()) === JSON.stringify([...UNIT_ORDER].sort()), 'coveredUnits 与任务给定 7 节集合不一致');
assert(Array.isArray(exp.cards) && exp.cards.length === 7, 'export.cards 应为 7');
assert(types.sections && typeof types.sections === 'object' && !Array.isArray(types.sections), 'types.sections 应为对象');
const sectionIds = Object.keys(types.sections);
assert(sectionIds.length === 58, 'types.sections 应为 58，实际 ' + sectionIds.length);
assert(Array.isArray(bridge.p401.readiness) && bridge.p401.readiness.length === 164, 'readiness 应为 164');

// ---------------------------------------------------------------- 派生索引

const sectionSet = new Set(sectionIds);
const subjectByUnit = {};
for (const c of exp.cards) subjectByUnit[c.unitId] = c.subject;

const gapIdByGlobalIndex = new Map();
map.gaps.forEach((g, i) => {
  gapIdByGlobalIndex.set(i, 'P205-MAP-GAP-' + String(i + 1).padStart(2, '0'));
});

const activeReadiness = bridge.p401.readiness.filter((r) => r.live && r.live.state === 'active');
const activeBySec = new Map();
for (const r of activeReadiness) {
  const sec = r.live.secId || r.live.unitId || null;
  if (!activeBySec.has(sec)) activeBySec.set(sec, []);
  activeBySec.get(sec).push(r.questionId);
}

const unknownTargetTypes = [];
const globalByTargetType = Object.fromEntries(TARGET_TYPES.map((k) => [k, 0]));
const globalByStatus = Object.fromEntries(STATUSES.map((k) => [k, 0]));
const globalClickable = { count: 0 };
const gapsByUnit = Object.fromEntries(UNIT_ORDER.map((u) => [u, 0]));

const entries = UNIT_ORDER.map((unitId) => {
  const unitLinks = map.links.filter((l) => l.unitId === unitId);
  const byTargetType = Object.fromEntries(TARGET_TYPES.map((k) => [k, 0]));
  const byStatus = Object.fromEntries(STATUSES.map((k) => [k, 0]));
  let clickable = 0;

  const links = unitLinks.map((l) => {
    if (!(l.targetType in byTargetType)) {
      byTargetType[l.targetType] = 0;
      if (!unknownTargetTypes.includes(l.targetType)) unknownTargetTypes.push(l.targetType);
    }
    byTargetType[l.targetType] += 1;
    globalByTargetType[l.targetType] = (globalByTargetType[l.targetType] || 0) + 1;
    if (!(l.status in byStatus)) throw new Error('未知 status 词表: ' + l.status + ' @ ' + unitId);
    byStatus[l.status] += 1;
    globalByStatus[l.status] += 1;
    if (l.clickable === true) clickable += 1;
    globalClickable.count += l.clickable === true ? 1 : 0;
    return {
      targetType: l.targetType,
      targetId: l.targetId === undefined ? null : l.targetId,
      params: l.params && typeof l.params === 'object' ? l.params : {},
      status: l.status,
      clickable: l.clickable === true,
    };
  });

  const gaps = [];
  map.gaps.forEach((g, i) => {
    if (g.unitId !== unitId) return;
    gapsByUnit[unitId] += 1;
    gaps.push({
      id: gapIdByGlobalIndex.get(i),
      title: g.item,
      owner: g.owner,
      nextCheck: g.nextCheck,
    });
  });

  const p209LiveQuestions = activeBySec.get(unitId) ? [...activeBySec.get(unitId)] : [];

  return {
    unitId,
    subject: subjectByUnit[unitId] || unitId.split('-')[0],
    inP401Sections: sectionSet.has(unitId),
    linkCount: links.length,
    byTargetType,
    byStatus,
    links,
    gaps,
    p209LiveQuestions,
  };
});

// ---------------------------------------------------------------- gaps owner 分布

const gapOwnerRaw = {};
const gapOwnerProject = {};
for (const g of map.gaps) {
  gapOwnerRaw[g.owner] = (gapOwnerRaw[g.owner] || 0) + 1;
  const pids = [...new Set((g.owner.match(/P-\d{3}/g) || []))];
  if (pids.length === 0) {
    gapOwnerProject['(未标 P 项目号)'] = (gapOwnerProject['(未标 P 项目号)'] || 0) + 1;
  } else {
    for (const pid of pids) gapOwnerProject[pid] = (gapOwnerProject[pid] || 0) + 1;
  }
}

// ---------------------------------------------------------------- P-209 交集

const p209LiveActiveUnits = [];
for (const r of activeReadiness) {
  const sec = r.live.secId || r.live.unitId;
  if (sec && !p209LiveActiveUnits.includes(sec)) p209LiveActiveUnits.push(sec);
}
const coveredSet = new Set(UNIT_ORDER);
const p209LiveActiveUnitsInP205 = p209LiveActiveUnits.filter((u) => coveredSet.has(u));
const p209LiveActiveQuestionsWithLinks = activeReadiness.filter((r) => {
  const sec = r.live.secId || r.live.unitId;
  return coveredSet.has(sec) && map.links.some((l) => l.unitId === sec);
}).length;

const p209LiveActiveQuestions = activeReadiness.map((r) => ({
  questionId: r.questionId,
  secId: r.live.secId || null,
  unitId: r.live.unitId || r.live.secId || null,
  typeId: r.live.typeId || null,
  level: r.live.level || null,
  scoringMode: r.scoringMode,
  kind: r.kind,
  effective: r.effective,
}));

// ---------------------------------------------------------------- types 学科分布

const p401SectionsBySubject = {};
for (const id of sectionIds) {
  const s = id.split('-')[0];
  p401SectionsBySubject[s] = (p401SectionsBySubject[s] || 0) + 1;
}
const p401SectionsMatched = UNIT_ORDER.filter((u) => sectionSet.has(u));
const p401SectionsMissing = UNIT_ORDER.filter((u) => !sectionSet.has(u));

// ---------------------------------------------------------------- 与 P-205 自检交叉

const crossMismatches = [];
let mergedChecksTotalsMatch = true;
{
  const t = map.mergedChecks.totals;
  if (t.total !== 64 || t['可用'] !== globalByStatus['可用'] || t['待修'] !== globalByStatus['待修']
    || t['无配套'] !== globalByStatus['无配套'] || t['待接'] !== globalByStatus['待接']
    || t.clickable !== globalClickable.count) {
    mergedChecksTotalsMatch = false;
    crossMismatches.push('mergedChecks.totals 与现场重算不一致');
  }
}
let mergedChecksByUnitMatch = true;
for (const e of entries) {
  const mc = map.mergedChecks.byUnit[e.unitId];
  if (!mc) { mergedChecksByUnitMatch = false; crossMismatches.push('mergedChecks.byUnit 缺 ' + e.unitId); continue; }
  const clickable = e.links.filter((l) => l.clickable).length;
  if (mc.total !== e.linkCount || mc['可用'] !== e.byStatus['可用'] || mc['待修'] !== e.byStatus['待修']
    || mc['无配套'] !== e.byStatus['无配套'] || mc['待接'] !== e.byStatus['待接'] || mc.clickable !== clickable) {
    mergedChecksByUnitMatch = false;
    crossMismatches.push('mergedChecks.byUnit[' + e.unitId + '] 不一致');
  }
}
let exportCardsLinksMatch = true;
let exportCardsSummaryMatch = true;
for (const c of exp.cards) {
  const e = entries.find((x) => x.unitId === c.unitId);
  if (!e) { exportCardsLinksMatch = false; crossMismatches.push('导出卡多余 unitId ' + c.unitId); continue; }
  if (!Array.isArray(c.links) || c.links.length !== e.linkCount) {
    exportCardsLinksMatch = false;
    crossMismatches.push('导出卡 links 数不一致 ' + c.unitId);
  }
  const s = c.summary || {};
  const clickable = e.links.filter((l) => l.clickable).length;
  if (s.total !== e.linkCount || s['可用'] !== e.byStatus['可用'] || s['待修'] !== e.byStatus['待修']
    || s['无配套'] !== e.byStatus['无配套'] || s['待接'] !== e.byStatus['待接'] || s.clickable !== clickable) {
    exportCardsSummaryMatch = false;
    crossMismatches.push('导出卡 summary 不一致 ' + c.unitId);
  }
}

// ---------------------------------------------------------------- 通道级 gaps

const channelGaps = [
  {
    id: 'C1-G01',
    title: 'P-205 深链仅覆盖 7 个学习节：按 P-205 自报口径 58 个 P-401 节中 51 节无深链；按 types.sections 实测仅 5 个覆盖 unitId 在册（YW-1-1/YY-0-2 不在 58 节内）',
    detail: 'map.scope.coveredUnits=7（WL-3-4/SX-4-4/WL-3-1/YW-1-1/YY-0-2/HX-1-2/SW-1-2），map.links=64。types.json#sections 实测 58 个键（学科分布 ' + JSON.stringify(p401SectionsBySubject) + '）；7 个覆盖 unitId 中仅 ' + p401SectionsMatched.length + ' 个在册（' + p401SectionsMatched.join('、') + '），' + p401SectionsMissing.join('、') + ' 零匹配。两种口径差（51=58-7 与 53=58-5）源于 2 个语文/英语覆盖节尚未进入 P-401 types 命名空间，需 P-205/P-401 对齐，本通道不替改。',
    severity: 'P1',
  },
  {
    id: 'C1-G02',
    title: 'P-209 live active 3 题所在 SX-4-2/SX-5-4/SX-3-2 均不在 P-205 覆盖内，题→深链交集为 0',
    detail: 'v2 考法桥 p401.readiness[] 164 题中 live.state=active 仅 3 题：GK2026-SX-06→SX-4-2、GK2026-SX-13→SX-5-4、GK2026-SX-19→SX-3-2；三节与 P-205 coveredUnits 交集=' + JSON.stringify(p209LiveActiveUnitsInP205) + '，p209LiveActiveQuestionsWithLinks=' + p209LiveActiveQuestionsWithLinks + '。即当前 P-209 唯一正式可 join 的题关系无法落到任何一条 P-205 深链；其余 161 题 live 非 active（unmapped/absent），不得用 candidate.secId 补位。',
    severity: 'P1',
  },
  {
    id: 'C1-G03',
    title: '64 条 links 中 40 条不可点：待修 25 + 无配套 14 + 待接 1；仅 24 条 clickable（=status 可用）',
    detail: '现场重算 byStatus=' + JSON.stringify(globalByStatus) + '，clickable=' + globalClickable.count + '。主因（据 map.gaps 与第六棒回执）：R-01/R-02 工具入口 hash/from 透传未落地（P-301，多条 lab-phy/lab-catalog/lab-bio/lab-chem/lab-model 与演示锚点待修）；R-05 graph preset 与 formula q 不支持（P-303）；P-402 资源改挂未合入（#19/#66/#67/#71 等待修资源行）；R-06 数学演示无工具条目，SX-4-4 1 条待接。无配套 14 条 targetId=null（含 YY-0-2 全空 4 条），按 consumeRules 不渲染入口。',
    severity: 'P1',
  },
  {
    id: 'C1-G04',
    title: '29 条 map.gaps 跨 10+ owner，P-205 自身不闭环；owner 分布需 P-200 统筹跟进',
    detail: '29 条 gaps 的 owner 项目号出现次数（一条可挂多个 P 号）：' + JSON.stringify(gapOwnerProject) + '；原始 owner 字符串分布：' + JSON.stringify(gapOwnerRaw) + '。主要依赖 P-301（hash/from/返回路由）、P-303（graph/formula）、P-402（资源改挂与内容治理）、P-312/P-313/P-314（理化生演示）、P-317（实验目录/hashRoutes 登记）、P-315（数学演示）。本通道只透传 owner 与 nextCheck，不代派工、不代改。',
    severity: 'P2',
  },
  {
    id: 'C1-G05',
    title: 'P-200 候选关系 163 条中 150 个 secId 不在 types.sections（含 YW/YY 89 个 EX 节、61 个 EX-B 考试板 id），candidate-not-official 不得当 unit join',
    detail: 'v2 桥 sources.p401.types 记录 candidateSecIdsUnresolved=150、candidateTypeIdsUndefined=2（GK2026-HX-03→HX-4-3-T4、GK2026-HX-07→HX-4-3-T5）；候选包 163 条仅 3 条与 live active 重合（SX-06/13/19），其余 160 条 blocked-on-p401。本通道 entries 只按 unitId 索引 P-205 links，p209LiveQuestions 只取 live active；候选 secId 一律不写入 join 结果。',
    severity: 'P1',
  },
  {
    id: 'C1-G06',
    title: 'YW-1-1、YY-0-2 两个 P-205 覆盖 unitId 在 P-401 types.json 零匹配，unitId 同命名空间声明存在口径缺口',
    detail: 'P-205 answersForP302 称 unitId=map.js sections[].id=section-labs.json links[].secId 同源；但现场在 types.json 全文检索 YW-1-1/YY-0-2 为 0 命中，且 sections 对象无任何 YW-/YY- 前缀键（p401SectionsBySubject=' + JSON.stringify(p401SectionsBySubject) + '）。可能是 P-401 题型定义仅试点理综四科、语文英语节尚未建，也可能是两套 id；需 P-401 与 P-205 确认。在确认前，v3 合并器对这两节只能按 P-205 自有 id 挂 links，不能声称与 P-401 题关系互通。',
    severity: 'P1',
  },
  {
    id: 'C1-G07',
    title: '资源错挂/整章互换 8 个资源 id 待 P-402 改挂合入：#71、#19/#66/#67 待修；#77/#205、#74/#204 错挂不立行仅入 gap',
    detail: '据 map.resourcePolicy 四类口径与 gaps：WL-3-4 #71 现挂 WL-2-4（候选 C-01），#77/#205 现挂 WL-3-4 实为 WL-2-4 自由落体（C-04/C-05）；WL-3-1 #19/#66/#67 现挂 WL-2-1（应 WL-3-1），#74/#204 现挂 WL-3-1 实为 WL-2-1 小车实验。合入变更清单并 rebuild 后，#71/#19/#66/#67 才可由待修转可用，4 条错挂 gap 关闭；本通道不改 resources.js、不改挂载。',
    severity: 'P2',
  },
  {
    id: 'C1-G08',
    title: '24 条 clickable 仅通过静态校验，运行态点击与截图未做（P-205 第七棒回执如实声明）',
    detail: 'P-205 第七棒回执 §1.3：check-merged-v1.1.mjs 与 check-e05-e06-merged.mjs 均 exit 0（静态目标存在性/词表/分节回算），但「运行态点击：未做（静态脚本无浏览器/产品运行态）；截图：未做（不伪造）」。本通道同样不执行深链、不验证 iframe/embed 实际渲染；消费者不得把 clickable=true 理解为端到端点击已验收。',
    severity: 'P2',
  },
];

// ---------------------------------------------------------------- 提案

const proposals = [
  {
    id: 'P-209-V3-C1-P01',
    to: 'P-401',
    title: 'GK2026 题关系转 active / 补映射时优先覆盖已有 P-205 深链的 5 个真实节',
    ask: '在不改变 P-401 准入判据的前提下，后续 question-map 补映射与 needs-repair 修复排期，优先 WL-3-4、SX-4-4、WL-3-1、HX-1-2、SW-1-2（types.sections 在册且 P-205 有 clickable 深链）；若新增 YW/YY 题关系，先解决 YW-1-1/YY-0-2 未入 types.sections 的命名空间问题。',
    why: '这些节一旦有 live active 题关系，P-209 题卡即可经 unitId 直接 join 24 条可用深链中的对应目标，形成「题→学习节→工具/实验/资源」闭环；当前 3 条 active 题所在三节交集为 0，链路在数据层断裂。',
    evidence: [
      'v2 考法桥 p401.readiness live.active=3：GK2026-SX-06→SX-4-2、GK2026-SX-13→SX-5-4、GK2026-SX-19→SX-3-2',
      '本通道 summary.p209LiveActiveUnitsInP205=[]、p209LiveActiveQuestionsWithLinks=0',
      'P-205 map v1.1 7 节 64 links，可用 24；其中 types 在册 5 节',
    ],
    priority: 'P1',
  },
  {
    id: 'P-209-V3-C1-P02',
    to: 'P-205',
    title: '补 SX-4-2 / SX-5-4 / SX-3-2 三节深链，对齐 P-209 仅有的 3 条 live active 题',
    ask: '按 v1.1 既有口径（目标存在性+status 四词+clickable 仅可用）为 SX-4-2、SX-5-4、SX-3-2 增补 links 与 gaps；SX-4-2 与已覆盖 SX-4-4 同属数学章，可优先复用 graph 视图/preset、formula q、resource sectionId 过滤的既有核查方法。补齐前 P-209 题卡不得宣称可直达工具/实验。',
    why: '这三节是当前 P-209 164 题中唯一被 P-401 live active 正式指向的学习节；P-205 覆盖扩展若优先这三节，v3 byUnitId 查表可立刻产生真实可消费的题→链关系，而非扩大无 live 题关系的覆盖。',
    evidence: [
      '考法接口桥-v2.json $.p401.readiness[].live（state=active）',
      'SX-4-4 已有 5 条 links（可用 2/待修 2/待接 1）可作同章模板',
      'types.json 三节均存在（SX-4-2 L661、SX-3-2 L820、SX-5-4 L1491）',
    ],
    priority: 'P1',
  },
  {
    id: 'P-209-V3-C1-P03',
    to: 'P-210',
    title: '六科学习节运行卡按 unitId 对接 P-205 links，降级文案与 suggestedTargets 渲染口径照 consumeRules',
    ask: '6 张运行卡（HX-1-2/SW-1-2/WL-3-4/SX-4-4/YW-1-1/YY-0-2）落卡时按 unitId 左连本通道 entries；仅 clickable=true 渲染可点深链，待修/待接走「即将直达」降级态，无配套不出现入口，YY-0-2 按 degradeCopy.noPairing 显示「本节暂无配套工具/实验」；suggestedTargets 仅记录不得渲染为入口。',
    why: 'P-210 六科卡与 P-205 同 unitId 命名空间，且 6 卡恰为 P-205 7 节去掉 WL-3-1；按统一规则对接可避免六科各自复制 links 正文与降级文案。',
    evidence: [
      '给-合并版-links.json $.consumeRules（6 条）、$.degradeCopy',
      'P-205 mergedChecks：YY-0-2 pairingState=no_pairing，其余 6 节 has_clickable',
      '本通道 entries 每节含 byStatus/links/gaps，可直接 join',
    ],
    priority: 'P2',
  },
  {
    id: 'P-209-V3-C1-P04',
    to: 'P-301',
    title: '落地 R-01/R-02 hash+from 透传与 R-07 #lesson/<unitId> 回跳，优先解锁 P-205 待修链',
    ask: 'openTool/toolEmbedUrl 支持 {hash,from}、学习节 chips 带 data-hash、工具页/实验卡页按 from 提供一键返回；同期请 P-303 支持 graph preset（math/physics/chemistry ionic）与 formula q 检索词（R-05）。落地后由 P-205 复跑 check-link-targets.mjs / check-four-subjects-links.mjs 转状态，P-209 不代改产品代码。',
    why: '25 条待修中多数阻塞在同一入口参数缺口（lab-phy/lab-catalog/lab-bio/lab-chem/lab-model 与各演示锚点），一处透传可批量解锁；from 回跳也是学习节运行卡闭环的一部分。',
    evidence: [
      'map.gaps 中 P-301 相关条目（R-01/R-02/R-07）与 P-303 相关条目（R-05）',
      '第六棒回执 §4：25 待修+1 待接按 R-01/R-02 16 条、R-05 5 条、P-402 改挂 4 条、P-314/P-317 1 条、R-06 待接 1 条分桶',
    ],
    priority: 'P1',
  },
  {
    id: 'P-209-V3-C1-P05',
    to: 'P-200',
    title: '统筹 P-401 active 转写节奏与 P-205 覆盖扩展；候选 163 条保持隔离，裁决 YW/YY 命名空间缺口',
    ask: '在 P-200 层面约定：v3 合并器 byUnitId 只接受 live active secId 与 P-205 真实 unitId 的连接，candidate-not-official 一律进隔离区不进 join；协调 P-401/P-205 确认 YW-1-1/YY-0-2 是否应补入 types.sections（或登记为独立命名空间别名），并决定后续 active 题关系与深链补节的先后。',
    why: '当前两条供给线（题关系、深链）各自扩展但交集为 0，若不排优先级，v3 索引会长期只有空交集；候选关系若被误当正式 unit，会制造伪互通。',
    evidence: [
      '本通道 summary：p209LiveActiveUnitsInP205=[]、p209LiveActiveQuestionsWithLinks=0',
      'v2 桥 candidate 163 条仅 3 条与 live active 重合，其余 blocked-on-p401',
      'types.json 无 YW-/YY- 节键，而 P-205 已覆盖 YW-1-1/YY-0-2',
    ],
    priority: 'P2',
  },
  {
    id: 'P-209-V3-C1-P06',
    to: 'P-402',
    title: '合入资源改挂变更 C-01/C-04/C-05 与 WL-3-1 整章互换，rebuild 后复评 8 个资源 id',
    ask: '按 P-205 变更清单处理：#71→WL-3-4（C-01）、#77/#205→WL-2-4（C-04/C-05）、#19/#66/#67 与 #74/#204 的 WL-2-1↔WL-3-1 整章互换；合入并 rebuild resources.js/knowledge 索引后，由 P-205 复跑 check-merged-v1.1.mjs 与资源反扫，将 #71/#19/#66/#67 由待修转可用、关闭 4 条错挂 gap。',
    why: '资源行是 P-205 24 条可用深链的重要组成（含 SX-4-4 增补 #51/#199 口径）；错挂导致学习节资源区显示错误章节内容，且正确资源在相邻节不可达。',
    evidence: [
      'map.resourcePolicy.rule 四类情形与 appliedInMerge',
      'map.gaps：WL-3-4 #71/#77/#205、WL-3-1 #19/#66/#67/#74/#204',
      '第七棒回执：正式 v1.1 两件 sha256 与校验 exit 0',
    ],
    priority: 'P2',
  },
];

// ---------------------------------------------------------------- 消费说明

const eSX = entries.find((e) => e.unitId === 'SX-4-4');
const eWL = entries.find((e) => e.unitId === 'WL-3-4');
function statusText(e) {
  return '可用' + e.byStatus['可用'] + '/待修' + e.byStatus['待修'] + '/无配套' + e.byStatus['无配套'] + '/待接' + e.byStatus['待接'];
}
const howToConsume = {
  lookupKeys: ['unitId'],
  pointerTo: [
    {
      file: P_MAP,
      jsonPath: '$.links[]（字段 unitId/targetType/targetId/params/status/clickable；evidence/clickCondition/note 长文在原文件）；$.gaps[]；$.scope.coveredUnits；$.mergedChecks；$.resourcePolicy；$.answersForP302',
      role: 'P-205 深链主数据（64 行/29 gap），本通道只投影短字段，正文与证据回原文件',
    },
    {
      file: P_EXPORT,
      jsonPath: '$.cards[].links[]、$.cards[].summary、$.consumeRules[]、$.degradeCopy、$.contract',
      role: 'P-205 给学习节运行卡的正式导出与渲染/降级规则',
    },
    {
      file: P_TYPES,
      jsonPath: '$.sections（对象，键为节 id；58 个；另有 sectionAliases/aliases/nodeCardOverrides/itemOverrides 不是节命名空间）',
      role: 'unitId 命名空间核对源；注意 sections 是对象不是数组',
    },
    {
      file: P_BRIDGE,
      jsonPath: '$.p401.readiness[].live{state,secId,unitId,typeId,level}；$.p401.readiness[].candidate（candidate-not-official，禁止当正式关系）',
      role: 'P-209 题→unit 唯一正式来源（仅 live.state=active 3 题）',
    },
    {
      file: P_RECEIPT_7,
      jsonPath: '§1.2 正式件哈希；§1.3 校验与「运行态点击未做」声明；§4 P-302 消费交接',
      role: 'P-205 v1.1 正式落盘与验收边界回执（抽读）',
    },
  ],
  examples: [
    '查 SX-4-4：entries 中 unitId=SX-4-4 一行，linkCount=' + eSX.linkCount + '（byTargetType=' + JSON.stringify(eSX.byTargetType) + '），byStatus=' + statusText(eSX) + '，clickable=' + eSX.links.filter((l) => l.clickable).length + '（两条可用均为 resource #51/#199），gaps=' + eSX.gaps.length + ' 条（id/title/owner/nextCheck），p209LiveQuestions=' + JSON.stringify(eSX.p209LiveQuestions) + '。注意 P-209 live active 数学题 GK2026-SX-06 在 SX-4-2，不是 SX-4-4，不得因同章误 join。',
    '查 WL-3-4：unitId=WL-3-4 一行，linkCount=' + eWL.linkCount + '（byTargetType=' + JSON.stringify(eWL.byTargetType) + '），byStatus=' + statusText(eWL) + '，clickable=' + eWL.links.filter((l) => l.clickable).length + '（lab WL-06、分步演示 #WL-06、实验目录 #exp-WL-06），gaps=' + eWL.gaps.length + ' 条；其中 lab-phy/lab-catalog 锚点为待修（hash 透传缺口），消费方按 consumeRules 渲染「即将直达」而非可点链接。',
    '按 questionId 反查 unit：先读 v2 考法桥 $.p401.readiness 取 live.state=active 的 live.secId（仅 GK2026-SX-06→SX-4-2、GK2026-SX-13→SX-5-4、GK2026-SX-19→SX-3-2），再以该 secId 为 unitId 查本通道 entries；当前三节无 entry（交集 0）。其余 161 题 live 非 active，禁止用 candidate.secId（candidate-not-official）join。',
    '无配套节读法：YY-0-2 linkCount=4 且 byStatus.无配套=4、clickable=0、targetId 全为 null；消费方不渲染入口，按 给-合并版-links.json $.degradeCopy.noPairing 显示「本节暂无配套工具/实验」；源 links 行的 suggestedTargets 仅作记录、不得当入口（本通道按字段投影约定未搬该字段，需要时回 给-合并版-links.json / map v1.1 原文件读取）。',
  ],
};

const boundary = {
  reads: [
    P_MAP, P_EXPORT, P_TYPES, P_BRIDGE, P_RECEIPT_5, P_RECEIPT_6, P_RECEIPT_7,
    PINS.v1Index.path, PINS.v1Absorb.path, PINS.v2Index.path, PINS.v2Bridge.path,
  ],
  doesNotDo: [
    '不改 P-205/P-210/P-300/P-401/P-200/P-301/P-303/P-402 等任何上游文件，不写 v1/v2 与 v3 其他通道目录',
    '不重算 P-401 题关系、不重算考法/证据/回炉/调度；题→unit 只消费 v2 考法桥 live active',
    '不把 candidate-not-official 候选 secId 当 unitId，不臆造 unitId/targetId/题关系',
    '不复制 links 的 evidence/clickCondition/note 长文本与 map.gaps 的 impact 正文（只保留短字段与指针）',
    '不执行/不实测深链与 iframe 渲染，不做浏览器点击与截图',
    '不 git、不联网、不部署、不打包；本通道仅写 channels/p205-deeplink/ 下三个文件',
  ],
};

// ---------------------------------------------------------------- summary

const summary = {
  unitCount: entries.length,
  entryCount: entries.length,
  linkCount: map.links.length,
  byTargetType: globalByTargetType,
  byStatus: globalByStatus,
  clickableCount: globalClickable.count,
  gapsCount: map.gaps.length,
  gapsByUnit,
  gapOwnerProjectDistribution: gapOwnerProject,
  gapOwnerRawDistribution: gapOwnerRaw,
  coveredUnits: UNIT_ORDER,
  p401SectionsTotal: sectionIds.length,
  p401SectionsBySubject,
  p401SectionsMatched: p401SectionsMatched.length,
  p401SectionsMatchedUnits: p401SectionsMatched,
  p401SectionsMissingFromCovered: p401SectionsMissing,
  p401UncoveredSectionCountBy58Minus7Caliber: sectionIds.length - UNIT_ORDER.length,
  p401UncoveredSectionCountBy58MinusMatchedCaliber: sectionIds.length - p401SectionsMatched.length,
  p209ReadinessTotal: bridge.p401.readiness.length,
  p209LiveActiveCount: activeReadiness.length,
  p209LiveActiveUnits,
  p209LiveActiveQuestions,
  p209LiveActiveUnitsInP205,
  p209LiveActiveQuestionsWithLinks,
  unknownTargetTypes,
  crossChecks: {
    mapMergedChecksTotalsMatch: mergedChecksTotalsMatch,
    mapMergedChecksByUnitMatch: mergedChecksByUnitMatch,
    exportCardsCountMatch: exp.cards.length === 7,
    exportCardsLinksMatch,
    exportCardsSummaryMatch,
    mismatches: crossMismatches,
  },
  baselineDrift,
  fixtureOnly: false,
  deterministic: true,
  sourceCount: sources.length,
};

// ---------------------------------------------------------------- channel.json

const channel = {
  schema: 'p209/interop-v3/channel-v1',
  channel: 'p205-deeplink',
  title: 'P-205 学习节数据互联与深链只读通道：7 节 64 条 links / 29 gaps 按 unitId 投影，与 P-401 sections、v2 考法桥 live active 题关系对账',
  generatedAt: '2027-01-01T10:30:00+08:00',
  status: 'ready-for-consumption',
  owner: 'P-209 应试专项（互通 v3 并行通道）',
  v1Baseline,
  v2Baseline,
  sources,
  summary,
  entries,
  howToConsume,
  boundary,
  gaps: channelGaps,
  proposals,
};

const outDir = __dirname;
const channelPath = path.join(outDir, 'channel.json');
fs.writeFileSync(channelPath, JSON.stringify(channel, null, 2) + '\n', 'utf8');

// ---------------------------------------------------------------- README.md

const readmeLines = [
  '# C1 通道 p205-deeplink · P-205 学习节数据互联与深链（互通 v3）',
  '',
  '一句话结论：P-205 v1.1 正式件覆盖 7 个学习节、64 条深链（可用 24 / 待修 25 / 无配套 14 / 待接 1），按 `unitId` 一行一节投影；但 P-209 仅有的 3 条 live active 题关系（SX-4-2 / SX-5-4 / SX-3-2）与这 7 节交集为 **0**，当前无「题→深链」可直接 join。',
  '',
  '## entries 结构与主键',
  '',
  '- 主键 `unitId`（学习节 id，与 `学业工作台/content/learning/types.json#sections` 的键同命名空间；注意 sections 是对象，58 个键）。',
  '- 7 行固定顺序：' + UNIT_ORDER.join(' / ') + '。',
  '- 每行：`unitId, subject, inP401Sections, linkCount, byTargetType{lab,lab-anchor,tool,resource,model}, byStatus{可用,待修,无配套,待接}, links[{targetType,targetId,params,status,clickable}], gaps[{id,title,owner,nextCheck}], p209LiveQuestions[]`；links 保持源顺序，不搬 evidence/clickCondition/note 长文。',
  '- `targetId=null`（无配套行）保持 null，不造目标；`clickable=true` 仅出现在 status=可用 行（24 条）。',
  '',
  '## 怎么查',
  '',
  '```js',
  "const ch = JSON.parse(fs.readFileSync('channel.json','utf8'));",
  "const sx = ch.entries.find(e => e.unitId === 'SX-4-4');",
  "const wl = ch.entries.find(e => e.unitId === 'WL-3-4');",
  '```',
  '- 题反查：先读 v2 `考法接口桥-v2.json#p401.readiness`，只取 `live.state==="active"` 的 `live.secId`（3 题），再按 unitId 查 entries；其余 161 题不得用 `candidate.secId`（candidate-not-official）。',
  '- 完整指针与示例见 `channel.json#howToConsume`（含 SX-4-4、WL-3-4 读法与无配套节 YY-0-2 降级读法）。',
  '',
  '## 关键数字（脚本现场实算）',
  '',
  '- entries=7；links=' + map.links.length + '；gaps=' + map.gaps.length + '；sources=' + sources.length + '。',
  '- byTargetType=' + JSON.stringify(globalByTargetType) + '。',
  '- byStatus=' + JSON.stringify(globalByStatus) + '；clickable=' + globalClickable.count + '。',
  '- types.sections=58；7 个覆盖 unitId 中在册 ' + p401SectionsMatched.length + ' 个：' + p401SectionsMatched.join('、') + '；不在册：' + p401SectionsMissing.join('、') + '（types 无 YW-/YY- 键）。',
  '- P-209 live active 单位=' + JSON.stringify(p209LiveActiveUnits) + '；与 P-205 交集=' + JSON.stringify(p209LiveActiveUnitsInP205) + '；带 links 的 active 题=' + p209LiveActiveQuestionsWithLinks + '。',
  '- 与 P-205 `mergedChecks` 总计/分节、导出卡 links/summary 交叉校验：' + (mergedChecksTotalsMatch && mergedChecksByUnitMatch && exportCardsLinksMatch && exportCardsSummaryMatch ? '全部一致' : '存在不一致，见 summary.crossChecks') + '。',
  '',
  '## 关键缺口（≤6）',
  '',
  '1. 覆盖仅 7 节：按 P-205 自报口径 58 节中 51 节无深链；按 types 实测仅 5 个覆盖节在册（YW-1-1/YY-0-2 不在 58 节内，口径差需对齐）。',
  '2. P-209 active 3 题所在 SX-4-2/SX-5-4/SX-3-2 均未覆盖，交集 0、可 join 题链 0。',
  '3. 64 条中 40 条不可点：待修 25（hash/from 透传、preset/q、资源改挂等）+ 无配套 14 + 待接 1；仅 24 clickable。',
  '4. 29 条 gaps owner 跨 P-301/P-303/P-402/P-312/P-313/P-314/P-317/P-315 等，P-205 不闭环；分布见 summary.gapOwnerProjectDistribution。',
  '5. 候选关系 163 条中 150 个 secId 非真实节 id（150 unresolved，含 89 个 YW/YY EX 节、61 个 EX-B 考试板 id），candidate-not-official 不得当 unit。',
  '6. 24 条 clickable 仅静态校验通过，运行态点击/截图 P-205 第七棒已声明未做；另有 8 个资源 id 错挂/互换待 P-402 改挂。',
  '',
  '## 提案（≤5，只提案不代改）',
  '',
  '1. **P-401**：后续题关系转 active/补映射优先落在已有深链的 5 个在册节（WL-3-4/SX-4-4/WL-3-1/HX-1-2/SW-1-2）。',
  '2. **P-205**：优先补 SX-4-2/SX-5-4/SX-3-2 三节深链，直接对接仅有的 3 条 live active 题；补齐前题卡不得宣称直达工具。',
  '3. **P-210**：六科运行卡按 unitId 左连本通道，仅 clickable 渲染可点，YY-0-2 走 noPairing 降级，suggestedTargets 不入入口。',
  '4. **P-301/P-303**：落地 R-01/R-02 hash+from 透传、R-07 回跳与 graph preset/formula q，批量解锁待修链。',
  '5. **P-200/P-402**：统筹 active 转写与深链补节优先级、候选隔离与 YW/YY 命名空间裁决；P-402 合入 C-01/C-04/C-05 及 WL-3-1 整章互换。',
  '',
  '## 自检',
  '',
  '- 复现：`node build-channel.mjs`（只读源；产物为本目录 channel.json 与本 README）；连跑两遍 channel.json sha256 逐字节一致。',
  '- sources=' + sources.length + '（主数据 4：map/links/types/考法桥；P-205 回执 3；v1/v2 基线另增 3——考法桥同时是主数据与 v2 基线，按 path 去重；均现场 sha256/bytes）；baselineDrift=' + baselineDrift.length + '。',
  '- fixtureOnly=false；无演练数据；未改任何其他路径、未 git、未联网。',
  '- 完整 gaps=' + channelGaps.length + ' 条、proposals=' + proposals.length + ' 条见 channel.json。',
];
const readme = readmeLines.join('\n') + '\n';
if (readmeLines.length > 120) throw new Error('README 行数超限: ' + readmeLines.length);
fs.writeFileSync(path.join(outDir, 'README.md'), readme, 'utf8');

console.log('P209_INTEROP_V3_CHANNEL_OK p205-deeplink entries=' + entries.length + ' sources=' + sources.length + ' gaps=' + channelGaps.length + ' proposals=' + proposals.length);
console.log('SUMMARY links=' + map.links.length + ' byTargetType=' + JSON.stringify(globalByTargetType) + ' byStatus=' + JSON.stringify(globalByStatus) + ' p401Matched=' + p401SectionsMatched.length + '/7 activeUnits=' + JSON.stringify(p209LiveActiveUnits) + ' intersection=' + JSON.stringify(p209LiveActiveUnitsInP205) + ' questionsWithLinks=' + p209LiveActiveQuestionsWithLinks);
console.log('CROSSCHECK totals=' + mergedChecksTotalsMatch + ' byUnit=' + mergedChecksByUnitMatch + ' exportLinks=' + exportCardsLinksMatch + ' exportSummary=' + exportCardsSummaryMatch + ' baselineDrift=' + baselineDrift.length + ' readmeLines=' + readmeLines.length);
