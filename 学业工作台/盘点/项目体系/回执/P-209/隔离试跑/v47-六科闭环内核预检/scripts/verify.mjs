// P209_V47_KERNEL_PRECHECK_VERIFY
// v47 六科闭环内核预检 · 纯 Node ESM 验收脚本（零依赖 / 不启浏览器 / 不联网）
// 目标包 = 本脚本所在目录的上一级（<pkg>/scripts/verify.mjs）
// 只读：本包、隔离试跑 v39—v45 七包、隔离盘点 v46 总览 v2；sourceRefs 仅做存在性 stat。
// 只写：<pkg>/reports/verify-report.json
// 退出码：0 全部断言通过；1 数据在位但断言失败；2 缺目标/缺必需数据/报告无法写出（不抛栈）。

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const TOKEN = 'P209_V47_KERNEL_PRECHECK_VERIFY';
const SCHEMA = 'p209/v47-kernel-precheck-verify-report/v1';
const VERSION = 'v1';
const FIXED_TS = '2027-01-02T00:00:00+08:00';
const REPORT_NAME = 'verify-report.json';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const pkg = path.resolve(__dirname, '..');

const STEP_DEFS = [
  { step: 1, name: '包文件在位与交付页禁令' },
  { step: 2, name: '决策登记 decision-registry-v1' },
  { step: 3, name: '统一索引与六包报告归一' },
  { step: 4, name: '只读性、构建 pin 与产物哈希' },
  { step: 5, name: 'readiness 矩阵结构' },
  { step: 6, name: 'readiness 纪律与人读版报告' },
  { step: 7, name: '跨件口径一致（845/144/38/932/43）' },
  { step: 8, name: '验收报告自身与 errors 记录口径' },
];

const CARDS = [
  { key: 'chem', subject: '化学', dir: 'v40-化学2024回炉复测闭环', dialect: 'D1-runtime-v1', pass: 109, total: 109, shots: 7, questions: 19, score: 100 },
  { key: 'bio', subject: '生物', dir: 'v41-生物2026限时模考闭环', dialect: 'D1-runtime-v1', pass: 102, total: 102, shots: 9, questions: 22, score: 100 },
  { key: 'yuwen', subject: '语文', dir: 'v42-语文2026限时模考闭环', dialect: 'D2-verify-v1-result', pass: 103, total: 103, shots: 5, questions: 22, score: 150 },
  { key: 'wuli', subject: '物理', dir: 'v43-物理2026限时模考闭环', dialect: 'D3-verify-v1-ok', pass: 220, total: 220, shots: 5, questions: 15, score: 100 },
  { key: 'shuxue', subject: '数学', dir: 'v44-数学2026限时模考闭环', dialect: 'D3-verify-v1-ok', pass: 218, total: 218, shots: 6, questions: 19, score: 150 },
  { key: 'yingyu', subject: '英语', dir: 'v45-英语2026非听力限时模考闭环', dialect: 'D4-verdict-token', pass: 93, total: 93, shots: 6, questions: 47, score: 120 },
];
const V39 = { dir: 'v39-化学2024限时模考闭环', dialect: 'D1-runtime-v1', pass: 87, total: 87, shots: 5 };

const EXPECTED_TOTALS = { cards: 6, questions: 144, assertions: 845, screenshots: 38, withV39Assertions: 932, withV39Screenshots: 43 };

const DR_IDS = Array.from({ length: 12 }, (_, i) => `DR-${String(i + 1).padStart(2, '0')}`);
const DR_SPEC = {
  'DR-01': { token: '双形态过渡', layer: '流程裁定' },
  'DR-02': { token: '化学样板先行', layer: '流程裁定' },
  'DR-03': { token: '不批量升正式', layer: '流程裁定' },
  'DR-04': { token: 'U-Time', layer: '隔离练习假设' },
  'DR-05': { token: 'U-Fill', layer: '隔离练习假设' },
  'DR-06': { token: 'U-Writing', layer: '隔离练习假设' },
  'DR-07': { token: 'U-Multi', layer: '隔离练习假设' },
  'DR-08': { token: 'U-Bio16', layer: '隔离练习假设' },
  'DR-09': { token: 'YU-Q10', layer: '排下一阶段' },
  'DR-10': { token: 'M17', layer: '交并行窗' },
  'DR-11': { token: '听力', layer: '不处理' },
  'DR-12': { token: '数学 120', layer: '已裁依据登记' },
};
const BY_LAYER_EXPECTED = { '流程裁定': 3, '隔离练习假设': 5, '排下一阶段': 1, '交并行窗': 1, '不处理': 1, '已裁依据登记': 1 };
const SUBJECT_DOMAIN = new Set(['chem', 'bio', 'yuwen', 'wuli', 'shuxue', 'yingyu', 'all']);
const GATE_IDS = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'];
const GATE_STATUS = new Set(['pass', 'hold', 'blocked', 'na']);
const ASSUMPTION_FLAGS = {
  chem: [],
  bio: ['U-Bio16'],
  yuwen: ['YU-Q10-B(下一阶段)'],
  wuli: ['U-Multi-4/2/0'],
  shuxue: ['U-Multi-6k/n', 'U-Time-120-登记'],
  yingyu: ['U-Time-100-练习默认', 'U-Fill', 'U-Writing', 'U-Listen-已裁'],
};
const ASSET_EXPECT = {
  chem: { figures: 0, katexSegments: 0 },
  bio: { figures: 8, katexSegments: 0 },
  yuwen: { figures: 0, katexSegments: 0 },
  wuli: { figures: 12, katexSegments: 387 },
  shuxue: { figures: 1, katexSegments: 1298 },
  yingyu: { figures: 0, katexSegments: 0 },
};
const GATE_LEGEND_KEYWORDS = {
  G1: ['口令', '正式化'],
  G2: ['外部校验'],
  G3: ['销项', 'U-'],
  G4: ['浏览器', '窄屏'],
  G5: ['五步', '确认'],
  G6: ['证据', '截图', '体积'],
  G7: ['边界', 'P-204', '应用'],
};
const SUBJECT_NAMES = { chem: '化学', bio: '生物', yuwen: '语文', wuli: '物理', shuxue: '数学', yingyu: '英语' };
const STATUS_BLOCK_LABELS = ['已用编号', '已定粒度', '已用词表', '已定边界', '对齐声明'];
const CANONICAL_NUMBERS = [144, 845, 38, 932, 43];

// ---------- 路径与 IO 工具 ----------

function findRepoRoot(start) {
  let d = path.resolve(start);
  for (let i = 0; i < 12; i += 1) {
    const marker = path.join(d, '学业工作台', '盘点', '项目体系', '回执', 'P-209', '隔离试跑');
    if (fs.existsSync(marker)) return d;
    const parent = path.dirname(d);
    if (parent === d) break;
    d = parent;
  }
  return path.resolve(start, '..', '..', '..', '..', '..', '..', '..');
}

const repoRoot = findRepoRoot(pkg);
const p209Dir = path.join(repoRoot, '学业工作台', '盘点', '项目体系', '回执', 'P-209');
const isoRoot = path.join(p209Dir, '隔离试跑');
const inventoryV46 = path.join(
  p209Dir, '隔离盘点', 'v46-六科整卷限时模考闭环总览-v2-20270102',
  '六科整卷限时模考闭环总览-v2-20270102.md',
);
const BASES = [repoRoot, p209Dir, isoRoot, pkg];

function resolveRepoPath(rel) {
  if (typeof rel !== 'string' || !rel.trim()) return null;
  const candidates = [];
  if (path.isAbsolute(rel)) candidates.push(path.resolve(rel));
  const norm = rel.replace(/\\/g, '/');
  for (const b of BASES) {
    if (b) candidates.push(path.resolve(b, norm));
  }
  for (const c of candidates) {
    try { if (fs.existsSync(c)) return c; } catch { /* ignore */ }
  }
  return null;
}

function readTextSafe(abs) {
  try {
    if (!abs || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) return { exists: false, text: null, error: null };
    return { exists: true, text: fs.readFileSync(abs, 'utf8'), error: null };
  } catch (e) {
    return { exists: false, text: null, error: e && e.message ? e.message : String(e) };
  }
}

function readJsonSafe(abs) {
  const r = readTextSafe(abs);
  if (!r.exists) return { exists: false, data: null, parseError: null, readError: r.error };
  try {
    return { exists: true, data: JSON.parse(r.text), parseError: null, readError: null };
  } catch (e) {
    return { exists: true, data: null, parseError: e && e.message ? e.message : String(e), readError: null };
  }
}

function sha256File(abs) {
  const buf = fs.readFileSync(abs);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function statSafe(abs) {
  try { return fs.statSync(abs); } catch { return null; }
}

function countPng(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isFile() && e.name.toLowerCase().endsWith('.png')).length;
  } catch { return null; }
}

function normNum(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
}

function deepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function escRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function numberPresent(text, n) {
  return new RegExp(`(?<![0-9])${n}(?![0-9])`).test(text);
}

// ---------- 断言收集 ----------

const steps = STEP_DEFS.map((d) => ({ ...d, pass: 0, total: 0 }));
const failures = [];
function check(step, id, name, cond, detail) {
  const s = steps[step - 1];
  s.total += 1;
  const ok = Boolean(cond);
  if (ok) s.pass += 1;
  else failures.push({ step, id, name, detail: detail === undefined ? null : String(detail) });
  return ok;
}

// ---------- 磁盘数据加载（缺文件不抛） ----------

const filePaths = {
  spec: path.join(pkg, 'SPEC.md'),
  decision: path.join(pkg, 'data', 'decision-registry-v1.json'),
  index: path.join(pkg, 'data', 'unified-report-index-v1.json'),
  readiness: path.join(pkg, 'data', 'readiness-matrix-v1.json'),
  contract: path.join(pkg, '统一报告契约-v1.md'),
  buildReport: path.join(pkg, 'reports', 'build-report.json'),
  precheckMd: path.join(pkg, '预检报告-v1.md'),
  self: __filename,
  v46: inventoryV46,
};

const D = {
  spec: readTextSafe(filePaths.spec),
  decision: readJsonSafe(filePaths.decision),
  index: readJsonSafe(filePaths.index),
  readiness: readJsonSafe(filePaths.readiness),
  contract: readTextSafe(filePaths.contract),
  buildReport: readJsonSafe(filePaths.buildReport),
  precheckMd: readTextSafe(filePaths.precheckMd),
  v46: readTextSafe(filePaths.v46),
};

let sumQuestions = 0;

const requiredArtifacts = [
  ['SPEC.md', D.spec.exists],
  ['data/decision-registry-v1.json', D.decision.exists && !D.decision.parseError],
  ['data/unified-report-index-v1.json', D.index.exists && !D.index.parseError],
  ['data/readiness-matrix-v1.json', D.readiness.exists && !D.readiness.parseError],
  ['统一报告契约-v1.md', D.contract.exists],
  ['reports/build-report.json', D.buildReport.exists && !D.buildReport.parseError],
  ['预检报告-v1.md', D.precheckMd.exists],
];
const missingRequired = requiredArtifacts.filter(([, ok]) => !ok).map(([name]) => name);

// 六包 + v39 磁盘报告/模型
const disk = {};
for (const c of CARDS) {
  const dir = path.join(isoRoot, c.dir);
  const reportAbs = path.join(dir, 'reports', REPORT_NAME);
  const modelAbs = path.join(dir, 'data', 'exam-model-v1.json');
  const htmlAbs = path.join(dir, 'index.html');
  disk[c.key] = {
    dir,
    reportAbs,
    modelAbs,
    htmlAbs,
    report: readJsonSafe(reportAbs),
    model: readJsonSafe(modelAbs),
    htmlStat: statSafe(htmlAbs),
    modelStat: statSafe(modelAbs),
    png: countPng(path.join(dir, 'reports')),
  };
}
disk.v39 = {
  dir: path.join(isoRoot, V39.dir),
  reportAbs: path.join(isoRoot, V39.dir, 'reports', REPORT_NAME),
  report: readJsonSafe(path.join(isoRoot, V39.dir, 'reports', REPORT_NAME)),
  png: countPng(path.join(isoRoot, V39.dir, 'reports')),
};

// ---------- 方言探测（与 SPEC §3 表一致） ----------

function detectDialect(r) {
  if (!r || typeof r !== 'object') return 'UNKNOWN';
  if (r.schema === 'p209/exam-runtime-report/v1' && 'result' in r && 'assertions' in r && 'passed' in r) {
    return 'D1-runtime-v1';
  }
  if (r.schema === 'p209/exam-verify-report/v1' && 'assertionsPassed' in r && 'assertions' in r) {
    if (r.ok === true && !('result' in r) && !('token' in r)) return 'D3-verify-v1-ok';
    if ('result' in r && !('ok' in r) && !('token' in r)) return 'D2-verify-v1-result';
  }
  if ('token' in r && 'verdict' in r && 'pass' in r && 'total' in r && 'env' in r && 'errors' in r) {
    return 'D4-verdict-token';
  }
  return 'UNKNOWN';
}

function extractPassTotal(r, dialect) {
  if (!r) return { pass: null, total: null };
  if (dialect === 'D1-runtime-v1') return { pass: normNum(r.passed), total: normNum(r.assertions) };
  if (dialect === 'D2-verify-v1-result' || dialect === 'D3-verify-v1-ok') {
    return { pass: normNum(r.assertionsPassed), total: normNum(r.assertions) };
  }
  if (dialect === 'D4-verdict-token') return { pass: normNum(r.pass), total: normNum(r.total) };
  return { pass: null, total: null };
}

function extractErrors(r) {
  if (!r || typeof r !== 'object') return { recorded: false, pageErrors: null, consoleErrors: null };
  const containers = [];
  if (r.errors && typeof r.errors === 'object') containers.push(r.errors);
  if (r.runtime && typeof r.runtime === 'object') containers.push(r.runtime);
  containers.push(r);
  for (const c of containers) {
    const hasPage = 'pageErrors' in c || 'pageerrors' in c;
    const hasConsole = 'consoleErrors' in c || 'consoleerrors' in c;
    if (!hasPage && !hasConsole) continue;
    const page = c.pageerrors !== undefined ? c.pageerrors : (c.pageErrors !== undefined ? c.pageErrors : null);
    const consoleE = c.consoleErrors !== undefined ? c.consoleErrors : (c.consoleerrors !== undefined ? c.consoleerrors : null);
    return { recorded: true, pageErrors: page, consoleErrors: consoleE };
  }
  return { recorded: false, pageErrors: null, consoleErrors: null };
}

function extractCheckedAt(r) {
  if (!r || typeof r !== 'object') return null;
  for (const k of ['checkedAt', 'runDate', 'builtAt', 'finishedAt']) {
    if (typeof r[k] === 'string' && r[k]) return r[k];
  }
  return null;
}

function extractSteps(r, dialect) {
  if (!r) return null;
  if (dialect === 'D1-runtime-v1' && Array.isArray(r.steps)) return r.steps.length;
  if ((dialect === 'D2-verify-v1-result' || dialect === 'D3-verify-v1-ok') && r.runtime && Array.isArray(r.runtime.steps)) return r.runtime.steps.length;
  if (dialect === 'D4-verdict-token' && Array.isArray(r.steps)) return r.steps.length;
  if (Array.isArray(r.steps)) return r.steps.length;
  return null;
}

function extractModelQuestions(model) {
  if (!model || typeof model !== 'object') return null;
  if (Array.isArray(model.questions)) return model.questions.length;
  if (model.exam && normNum(model.exam.questionCount) !== null) return normNum(model.exam.questionCount);
  return null;
}

function extractModelScore(model) {
  if (!model || !model.exam) return null;
  return normNum(model.exam.totalScore);
}

// =====================================================================
// 步骤 1：包文件在位与交付页禁令
// =====================================================================

function step1() {
  const s = 1;
  check(s, 'S1-01', '目标包目录存在且为目录', fs.existsSync(pkg) && statSafe(pkg)?.isDirectory(), pkg);
  check(s, 'S1-02', 'SPEC.md 在位且非空', D.spec.exists && D.spec.text.length > 0, filePaths.spec);
  check(s, 'S1-03', 'data/ 目录存在', fs.existsSync(path.join(pkg, 'data')) && statSafe(path.join(pkg, 'data'))?.isDirectory());
  check(s, 'S1-04', 'data/decision-registry-v1.json 在位', D.decision.exists, filePaths.decision);
  check(s, 'S1-05', 'data/unified-report-index-v1.json 在位', D.index.exists, filePaths.index);
  check(s, 'S1-06', 'data/readiness-matrix-v1.json 在位', D.readiness.exists, filePaths.readiness);
  check(s, 'S1-07', '统一报告契约-v1.md 在位', D.contract.exists, filePaths.contract);
  check(s, 'S1-08', 'reports/ 目录存在', fs.existsSync(path.join(pkg, 'reports')) && statSafe(path.join(pkg, 'reports'))?.isDirectory());
  check(s, 'S1-09', 'reports/build-report.json 在位', D.buildReport.exists, filePaths.buildReport);
  check(s, 'S1-10', '预检报告-v1.md 在位', D.precheckMd.exists, filePaths.precheckMd);
  check(s, 'S1-11', 'scripts/verify.mjs 自身在位', fs.existsSync(filePaths.self));
  check(s, 'S1-12', '目标包根不得存在 index.html 交付页', !fs.existsSync(path.join(pkg, 'index.html')));
  let rootHtml = [];
  try {
    rootHtml = fs.readdirSync(pkg).filter((n) => /\.html?$/i.test(n));
  } catch { /* ignore */ }
  check(s, 'S1-13', '目标包根不得存在任何 .html/.htm 交付页', rootHtml.length === 0, rootHtml.join(','));
  check(s, 'S1-14', '仓库根定位成功（含 学业工作台/盘点/项目体系/回执/P-209/隔离试跑）', fs.existsSync(path.join(repoRoot, '学业工作台', '盘点', '项目体系', '回执', 'P-209', '隔离试跑')), repoRoot);
  check(s, 'S1-15', 'v46 总览 v2 主件可读（步骤⑦交叉源）', D.v46.exists && D.v46.text.length > 0, filePaths.v46);
}

// =====================================================================
// 步骤 2：决策登记
// =====================================================================

function step2() {
  const s = 2;
  const reg = D.decision.data;
  check(s, 'S2-01', 'decision schema=p209/decision-registry/v1', reg && reg.schema === 'p209/decision-registry/v1', reg && reg.schema);
  check(s, 'S2-02', 'decision version=v1', reg && reg.version === 'v1', reg && reg.version);
  check(s, 'S2-03', 'generatedAt 为固定值 2027-01-02T00:00:00+08:00', reg && reg.generatedAt === FIXED_TS, reg && reg.generatedAt);
  check(s, 'S2-04', 'round 非空（第81棒）', reg && typeof reg.round === 'string' && reg.round.trim().length > 0, reg && reg.round);
  check(s, 'S2-05', 'confirmedBy 非空', reg && typeof reg.confirmedBy === 'string' && reg.confirmedBy.trim().length > 0);
  check(s, 'S2-06', 'decisions 为数组', reg && Array.isArray(reg.decisions));

  const decisions = reg && Array.isArray(reg.decisions) ? reg.decisions : [];
  const byId = new Map();
  for (const d of decisions) {
    if (d && typeof d.id === 'string') byId.set(d.id, d);
  }
  check(s, 'S2-07', 'decision id 无重复', byId.size === decisions.length, `unique=${byId.size} len=${decisions.length}`);

  for (const id of DR_IDS) {
    const spec = DR_SPEC[id];
    const d = byId.get(id);
    check(s, `S2-${id}-01`, `${id} 存在`, Boolean(d));
    if (!d) {
      for (const k of ['layer', 'confirmed', 'topic', 'ruling', 'evidence', 'subjects', 'sourceRefs']) {
        check(s, `S2-${id}-${k}`, `${id} 缺项 ${k}（跳过细化）`, false, 'decision missing');
      }
      continue;
    }
    check(s, `S2-${id}-layer`, `${id} layer 固定为「${spec.layer}」`, d.layer === spec.layer, d.layer);
    check(s, `S2-${id}-confirmed`, `${id} confirmed===true`, d.confirmed === true, d.confirmed);
    check(s, `S2-${id}-topic`, `${id} topic 含 token「${spec.token}」`, typeof d.topic === 'string' && d.topic.includes(spec.token), d.topic);
    check(s, `S2-${id}-ruling`, `${id} ruling 为非空可判定表述`, typeof d.ruling === 'string' && d.ruling.trim().length > 0);
    check(s, `S2-${id}-evidence`, `${id} evidence 非空（客观证据）`, typeof d.evidence === 'string' && d.evidence.trim().length > 0);
    const subjectsOk = Array.isArray(d.subjects) && d.subjects.length > 0 && d.subjects.every((x) => SUBJECT_DOMAIN.has(x));
    check(s, `S2-${id}-subjects`, `${id} subjects 非空且取值域合法`, subjectsOk, JSON.stringify(d.subjects));
    const refs = Array.isArray(d.sourceRefs) ? d.sourceRefs : [];
    check(s, `S2-${id}-refs`, `${id} sourceRefs 为非空数组`, refs.length > 0);
    for (let i = 0; i < refs.length; i += 1) {
      const r = refs[i];
      check(s, `S2-${id}-ref${i}-keys`, `${id} sourceRefs[${i}] 含 path/locator/note 键`, r && typeof r.path === 'string' && 'locator' in r && 'note' in r, JSON.stringify(r && Object.keys(r)));
      const abs = r && typeof r.path === 'string' ? resolveRepoPath(r.path) : null;
      check(s, `S2-${id}-ref${i}-exists`, `${id} sourceRefs[${i}].path 真实存在：${r && r.path}`, Boolean(abs), r && r.path);
    }
  }

  // 强制 path 子串
  const dr12 = byId.get('DR-12');
  const dr09 = byId.get('DR-09');
  const dr02 = byId.get('DR-02');
  const pathsOf = (d) => (d && Array.isArray(d.sourceRefs) ? d.sourceRefs.map((r) => (r && r.path) || '') : []);
  check(s, 'S2-FORCE-12', 'DR-12 至少一条 sourceRef path 含 20261231-湖北高考六科考试时长官方核定.md',
    pathsOf(dr12).some((p) => p.includes('20261231-湖北高考六科考试时长官方核定.md')));
  check(s, 'S2-FORCE-09', 'DR-09 至少一条 sourceRef path 含 v42-语文Q10口径对齐候选',
    pathsOf(dr09).some((p) => p.includes('v42-语文Q10口径对齐候选')));
  check(s, 'S2-FORCE-02', 'DR-02 至少一条 sourceRef path 含 v44-化学2024正式化',
    pathsOf(dr02).some((p) => p.includes('v44-化学2024正式化')));

  // totals 自洽
  const totals = reg && reg.totals;
  check(s, 'S2-TOT-OBJ', 'totals 为对象', Boolean(totals && typeof totals === 'object'));
  check(s, 'S2-TOT-DECISIONS', 'totals.decisions === decisions.length', totals && totals.decisions === decisions.length, `${totals && totals.decisions} vs ${decisions.length}`);
  const confirmedCount = decisions.filter((d) => d && d.confirmed === true).length;
  check(s, 'S2-TOT-CONFIRMED', 'totals.confirmed === confirmed===true 条数', totals && totals.confirmed === confirmedCount, `${totals && totals.confirmed} vs ${confirmedCount}`);
  const byLayerActual = {};
  for (const d of decisions) {
    if (d && typeof d.layer === 'string') byLayerActual[d.layer] = (byLayerActual[d.layer] || 0) + 1;
  }
  check(s, 'S2-TOT-BYLAYER-OBJ', 'totals.byLayer 为对象', totals && totals.byLayer && typeof totals.byLayer === 'object');
  for (const [layer, n] of Object.entries(BY_LAYER_EXPECTED)) {
    check(s, `S2-TOT-LAYER-${layer}`, `totals.byLayer「${layer}」与逐条统计一致`,
      totals && totals.byLayer && totals.byLayer[layer] === (byLayerActual[layer] || 0),
      `declared=${totals && totals.byLayer && totals.byLayer[layer]} actual=${byLayerActual[layer]}`);
    check(s, `S2-TOT-LAYER-MIN-${layer}`, `「${layer}」层至少 ${n} 条（DR-01…12 的底）`,
      (byLayerActual[layer] || 0) >= n, `actual=${byLayerActual[layer] || 0} min=${n}`);
  }
  const layerSum = totals && totals.byLayer ? Object.values(totals.byLayer).reduce((a, b) => a + (normNum(b) || 0), 0) : -1;
  check(s, 'S2-TOT-LAYER-SUM', 'totals.byLayer 各值之和 === decisions.length（无未登记 layer）', layerSum === decisions.length, `${layerSum} vs ${decisions.length}`);

  // 追加项 DR-13+ 合法
  const extras = decisions.filter((d) => d && /^DR-\d+$/.test(d.id) && Number(d.id.slice(3)) >= 13);
  check(s, 'S2-EXTRA-IDS', '追加项 id 均为 DR-13 起且不与 12 个 required 撞号',
    extras.every((d) => !DR_IDS.includes(d.id)) && extras.length === decisions.length - 12,
    `extras=${extras.map((d) => d.id).join(',')}`);
  for (const d of extras) {
    check(s, `S2-EXTRA-${d.id}-confirmed`, `${d.id} confirmed===true`, d.confirmed === true);
    check(s, `S2-EXTRA-${d.id}-layer`, `${d.id} layer 属于固定六类`, Object.prototype.hasOwnProperty.call(BY_LAYER_EXPECTED, d.layer), d.layer);
    check(s, `S2-EXTRA-${d.id}-evidence`, `${d.id} evidence 非空`, typeof d.evidence === 'string' && d.evidence.trim().length > 0);
    const refs = Array.isArray(d.sourceRefs) ? d.sourceRefs : [];
    check(s, `S2-EXTRA-${d.id}-refs`, `${d.id} sourceRefs 非空且路径存在`,
      refs.length > 0 && refs.every((r) => r && resolveRepoPath(r.path)),
      refs.map((r) => r && r.path).join('|'));
  }
}

// =====================================================================
// 步骤 3：统一索引
// =====================================================================

function step3() {
  const s = 3;
  const idx = D.index.data;
  check(s, 'S3-01', 'index schema=p209/exam-loop-report/unified/v1', idx && idx.schema === 'p209/exam-loop-report/unified/v1', idx && idx.schema);
  check(s, 'S3-02', 'index contract=exam-loop-report-v1', idx && idx.contract === 'exam-loop-report-v1', idx && idx.contract);
  check(s, 'S3-03', 'index version=v1', idx && idx.version === 'v1', idx && idx.version);
  check(s, 'S3-04', 'index generatedAt 固定值', idx && idx.generatedAt === FIXED_TS, idx && idx.generatedAt);
  check(s, 'S3-05', 'index readOnly===true', idx && idx.readOnly === true, idx && idx.readOnly);

  const pkgs = idx && Array.isArray(idx.packages) ? idx.packages : [];
  check(s, 'S3-06', 'packages 长度恰为 6', pkgs.length === 6, pkgs.length);

  let sumPass = 0;
  let sumTotal = 0;
  let sumShots = 0;
  sumQuestions = 0;
  let questionsAllReadable = true;

  CARDS.forEach((c, i) => {
    const p = pkgs[i];
    const d = disk[c.key];
    const tag = c.key;
    check(s, `S3-${tag}-exists`, `packages[${i}] 存在（${c.subject}）`, Boolean(p));
    if (!p) return;
    check(s, `S3-${tag}-key`, `packages[${i}].key=${c.key} 且顺序固定`, p.key === c.key, p.key);
    check(s, `S3-${tag}-pkg`, `packages[${i}].pkg=${c.dir}`, p.pkg === c.dir, p.pkg);

    const diskReport = d.report.data;
    const diskDialect = detectDialect(diskReport);
    const diskPT = extractPassTotal(diskReport, diskDialect);
    const diskErrors = extractErrors(diskReport);
    const diskSteps = extractSteps(diskReport, diskDialect);
    const diskQ = extractModelQuestions(d.model.data);
    const diskScore = extractModelScore(d.model.data);

    check(s, `S3-${tag}-dialect`, `dialect=${c.dialect}（索引值）`, p.dialect === c.dialect, p.dialect);
    check(s, `S3-${tag}-dialect-disk`, `dialect 与磁盘报告字段探测一致（${diskDialect}）`, diskDialect === c.dialect, diskDialect);

    const pAssert = p.assertions || {};
    check(s, `S3-${tag}-equal`, 'assertions.equal===true 且 pass===total', pAssert.equal === true && pAssert.pass === pAssert.total, JSON.stringify(pAssert));
    check(s, `S3-${tag}-pass-disk`, '索引 pass 与磁盘报告一致', pAssert.pass === diskPT.pass, `idx=${pAssert.pass} disk=${diskPT.pass}`);
    check(s, `S3-${tag}-total-disk`, '索引 total 与磁盘报告一致', pAssert.total === diskPT.total, `idx=${pAssert.total} disk=${diskPT.total}`);
    check(s, `S3-${tag}-pass-canonical`, `索引 pass=${c.pass}（冻结口径）`, pAssert.pass === c.pass, pAssert.pass);
    check(s, `S3-${tag}-total-canonical`, `索引 total=${c.total}（冻结口径）`, pAssert.total === c.total, pAssert.total);
    sumPass += normNum(pAssert.pass) || 0;
    sumTotal += normNum(pAssert.total) || 0;

    check(s, `S3-${tag}-shots-disk`, `screenshotsOnDisk=${c.shots} 与 reports/*.png 实测一致`,
      p.screenshotsOnDisk === d.png && d.png === c.shots, `idx=${p.screenshotsOnDisk} disk=${d.png} expect=${c.shots}`);
    sumShots += normNum(p.screenshotsOnDisk) || 0;

    check(s, `S3-${tag}-steps`, `steps 与磁盘报告步骤数一致（${diskSteps}）`, p.steps === diskSteps, `idx=${p.steps} disk=${diskSteps}`);

    const tokenExpected = c.key === 'yingyu' ? 'P209_V45_YINGYU_EXAM_VERIFY' : null;
    check(s, `S3-${tag}-token`, c.key === 'yingyu' ? 'v45 token 有值（P209_V45_YINGYU_EXAM_VERIFY）' : '非 v45 包 token 必须为 null',
      c.key === 'yingyu' ? (typeof p.token === 'string' && p.token.length > 0 && p.token === tokenExpected) : p.token === null, p.token);

    const pErr = p.errors || {};
    check(s, `S3-${tag}-errors-recorded`, `errors.recorded=${diskErrors.recorded}（顶层 errors/pageErrors/consoleErrors 探测）`,
      pErr.recorded === diskErrors.recorded, `idx=${pErr.recorded} disk=${diskErrors.recorded}`);
    if (diskErrors.recorded) {
      check(s, `S3-${tag}-errors-page`, 'recorded=true 时 pageErrors 与磁盘一致', deepEqual(pErr.pageErrors, diskErrors.pageErrors), JSON.stringify(pErr.pageErrors));
      check(s, `S3-${tag}-errors-console`, 'recorded=true 时 consoleErrors 与磁盘一致', deepEqual(pErr.consoleErrors, diskErrors.consoleErrors), JSON.stringify(pErr.consoleErrors));
    } else {
      check(s, `S3-${tag}-errors-page-null`, 'recorded=false 时 pageErrors 必须为 null（不得用 [] 冒充未记录）', pErr.pageErrors === null, JSON.stringify(pErr.pageErrors));
      check(s, `S3-${tag}-errors-console-null`, 'recorded=false 时 consoleErrors 必须为 null', pErr.consoleErrors === null, JSON.stringify(pErr.consoleErrors));
    }

    const reportStat = statSafe(d.reportAbs);
    const reportSha = reportStat ? sha256File(d.reportAbs) : null;
    check(s, `S3-${tag}-bytes`, 'reportBytes 与磁盘字节一致', p.reportBytes === reportStat?.size, `idx=${p.reportBytes} disk=${reportStat?.size}`);
    check(s, `S3-${tag}-sha`, 'reportSha256 与磁盘哈希一致', p.reportSha256 === reportSha, `idx=${p.reportSha256} disk=${reportSha}`);

    check(s, `S3-${tag}-verdict`, 'verdict 归一为大写 PASS/FAIL 且与磁盘一致',
      (p.verdict === 'PASS' || p.verdict === 'FAIL') && p.verdict === String(diskReport?.result || diskReport?.verdict || (diskReport?.ok === true ? 'PASS' : '')).toUpperCase(),
      `idx=${p.verdict} disk=${diskReport?.result || diskReport?.verdict || diskReport?.ok}`);

    const rpResolved = resolveRepoPath(p.reportPath);
    check(s, `S3-${tag}-reportPath`, 'reportPath 可解析到对应包 reports/verify-report.json',
      rpResolved && path.resolve(rpResolved) === path.resolve(d.reportAbs), p.reportPath);

    check(s, `S3-${tag}-questions`, `questions=${c.questions} 与 exam-model-v1.json 一致（读不到须 null 且进 unrecognized）`,
      p.questions === diskQ && diskQ === c.questions, `idx=${p.questions} disk=${diskQ} expect=${c.questions}`);
    check(s, `S3-${tag}-score`, `totalScore=${c.score} 与 exam-model-v1.json 一致`,
      p.totalScore === diskScore && diskScore === c.score, `idx=${p.totalScore} disk=${diskScore} expect=${c.score}`);
    if (p.questions === null || diskQ === null) questionsAllReadable = false;
    sumQuestions += normNum(p.questions) || 0;

    check(s, `S3-${tag}-checkedAt`, 'checkedAt 取报告可用时间字段（字符串或 null）', p.checkedAt === extractCheckedAt(diskReport), `idx=${p.checkedAt} disk=${extractCheckedAt(diskReport)}`);
    check(s, `S3-${tag}-env`, 'env 与磁盘一致（无则 null）',
      deepEqual(p.env === undefined ? null : p.env, diskReport?.env ?? null), JSON.stringify(p.env));
  });

  // v39 前身
  const v39 = (idx && idx.predecessorV39) || {};
  const v39Disk = disk.v39.report.data;
  const v39Dialect = detectDialect(v39Disk);
  const v39PT = extractPassTotal(v39Disk, v39Dialect);
  check(s, 'S3-V39-exists', 'predecessorV39 存在', Boolean(idx && idx.predecessorV39));
  check(s, 'S3-V39-pkg', 'v39 pkg 目录名正确', v39.pkg === V39.dir, v39.pkg);
  check(s, 'S3-V39-dialect', 'v39 dialect=D1-runtime-v1', v39.dialect === 'D1-runtime-v1' && v39Dialect === 'D1-runtime-v1', `${v39.dialect}/${v39Dialect}`);
  check(s, 'S3-V39-pt', 'v39 assertions 87/87 且 equal=true',
    v39.assertions && v39.assertions.pass === 87 && v39.assertions.total === 87 && v39.assertions.equal === true &&
    v39PT.pass === 87 && v39PT.total === 87, JSON.stringify(v39.assertions));
  check(s, 'S3-V39-shots', 'v39 screenshotsOnDisk=5 与磁盘一致', v39.screenshotsOnDisk === 5 && disk.v39.png === 5, `idx=${v39.screenshotsOnDisk} disk=${disk.v39.png}`);
  const v39Stat = statSafe(disk.v39.reportAbs);
  check(s, 'S3-V39-sha', 'v39 reportSha256 与磁盘一致', v39.reportSha256 === (v39Stat ? sha256File(disk.v39.reportAbs) : null));
  check(s, 'S3-V39-path', 'v39 reportPath 可解析', (() => { const a = resolveRepoPath(v39.reportPath); return a && path.resolve(a) === path.resolve(disk.v39.reportAbs); })(), v39.reportPath);

  // totals
  const t = (idx && idx.totals) || {};
  check(s, 'S3-TOT-cards', 'totals.cards===6', t.cards === 6, t.cards);
  check(s, 'S3-TOT-assertions', 'totals.assertions===845', t.assertions === EXPECTED_TOTALS.assertions, t.assertions);
  check(s, 'S3-TOT-allEqual', 'totals.allEqual===true', t.allEqual === true, t.allEqual);
  check(s, 'S3-TOT-screenshots', 'totals.screenshots===38', t.screenshots === EXPECTED_TOTALS.screenshots, t.screenshots);
  check(s, 'S3-TOT-v39a', 'totals.withV39.assertions===932', t.withV39 && t.withV39.assertions === EXPECTED_TOTALS.withV39Assertions, JSON.stringify(t.withV39));
  check(s, 'S3-TOT-v39s', 'totals.withV39.screenshots===43', t.withV39 && t.withV39.screenshots === EXPECTED_TOTALS.withV39Screenshots, JSON.stringify(t.withV39));
  check(s, 'S3-TOT-unrecognized', 'unrecognized 为空数组', Boolean(idx && Array.isArray(idx.unrecognized) && idx.unrecognized.length === 0), idx && JSON.stringify(idx.unrecognized));
  check(s, 'S3-TOT-sum-pass', '六包 pass 实加=845', sumPass === 845, sumPass);
  check(s, 'S3-TOT-sum-total', '六包 total 实加=845', sumTotal === 845, sumTotal);
  check(s, 'S3-TOT-sum-shots', '六包截图实加=38', sumShots === 38, sumShots);
  check(s, 'S3-TOT-sum-questions', '六包 questions 实加=144（模型可读时）', questionsAllReadable && sumQuestions === 144, `${sumQuestions} readable=${questionsAllReadable}`);
  if (t.questions !== undefined) check(s, 'S3-TOT-questions-field', 'totals.questions 若提供则=144', t.questions === 144, t.questions);
}

// =====================================================================
// 步骤 4：只读性、构建 pin 与产物哈希
// =====================================================================

function step4() {
  const s = 4;
  const br = D.buildReport.data;
  check(s, 'S4-01', 'build-report.json 可解析', D.buildReport.exists && !D.buildReport.parseError, D.buildReport.parseError);
  check(s, 'S4-02', 'build token=P209_V47_KERNEL_PRECHECK_BUILD', br && br.token === 'P209_V47_KERNEL_PRECHECK_BUILD', br && br.token);
  check(s, 'S4-03', 'build ok===true', br && br.ok === true, br && br.ok);
  check(s, 'S4-04', 'build deterministic===true', br && br.deterministic === true, br && br.deterministic);
  check(s, 'S4-05', 'build schema 非空字符串', br && typeof br.schema === 'string' && br.schema.length > 0, br && br.schema);
  check(s, 'S4-06', 'build version=v47-kernel-precheck-v1', br && br.version === 'v47-kernel-precheck-v1', br && br.version);
  check(s, 'S4-07', 'build builtAt 为固定值', br && br.builtAt === FIXED_TS, br && br.builtAt);
  check(s, 'S4-08', 'build assertionCount 为非负整数', br && Number.isInteger(br.assertionCount) && br.assertionCount >= 0, br && br.assertionCount);
  check(s, 'S4-09', 'build checks 为数组且长度===assertionCount', br && Array.isArray(br.checks) && br.checks.length === br.assertionCount,
    br && `${br.checks?.length} vs ${br.assertionCount}`);
  check(s, 'S4-10', 'build totals 为对象', br && br.totals && typeof br.totals === 'object');

  // pins：13 个目标（7 verify 报告 + 6 exam-model）
  const pins = br && Array.isArray(br.pins) ? br.pins : [];
  check(s, 'S4-PIN-LEN', 'pins 恰为 13 项（7 verify 报告 + 6 exam-model-v1.json）', pins.length === 13, pins.length);
  const expectedPins = [];
  for (const c of CARDS) {
    expectedPins.push({ label: `${c.key}-verify`, abs: disk[c.key].reportAbs });
    expectedPins.push({ label: `${c.key}-model`, abs: disk[c.key].modelAbs });
  }
  expectedPins.push({ label: 'v39-verify', abs: disk.v39.reportAbs });
  const usedPinIdx = new Set();
  for (const ep of expectedPins) {
    let matchIdx = -1;
    let match = null;
    pins.forEach((p, i) => {
      if (match) return;
      const abs = p && p.path ? resolveRepoPath(p.path) : null;
      if (abs && path.resolve(abs) === path.resolve(ep.abs)) { matchIdx = i; match = p; }
    });
    check(s, `S4-PIN-${ep.label}-found`, `pin 覆盖 ${path.relative(isoRoot, ep.abs)}`, Boolean(match), ep.abs);
    if (!match) continue;
    usedPinIdx.add(matchIdx);
    const st = statSafe(ep.abs);
    const diskSha = st ? sha256File(ep.abs) : null;
    check(s, `S4-PIN-${ep.label}-bytes`, `${ep.label} pin.bytes 与磁盘一致`, Boolean(st) && match.bytes === st.size, `pin=${match.bytes} disk=${st?.size}`);
    check(s, `S4-PIN-${ep.label}-sha`, `${ep.label} pin.sha256 与磁盘一致`, Boolean(st) && match.sha256 === diskSha, match.sha256);
  }
  check(s, 'S4-PIN-UNIQUE', 'pins 路径无重复且无多余项', usedPinIdx.size === pins.length && pins.length === 13, `used=${usedPinIdx.size} total=${pins.length}`);

  // outputs 哈希
  const outputs = br && br.outputs && typeof br.outputs === 'object' ? br.outputs : {};
  const outKeys = Object.keys(outputs);
  check(s, 'S4-OUT-OBJ', 'outputs 为非空对象', outKeys.length > 0, outKeys.length);
  for (const key of outKeys) {
    const entry = outputs[key];
    const abs = resolveRepoPath(key);
    const st = abs ? statSafe(abs) : null;
    check(s, `S4-OUT-${key}-exists`, `outputs[${key}] 可解析到磁盘产物`, Boolean(st && st.isFile()), key);
    if (!st) continue;
    check(s, `S4-OUT-${key}-bytes`, `outputs[${key}].bytes 与磁盘一致`, entry && entry.bytes === st.size, `${entry?.bytes} vs ${st.size}`);
    check(s, `S4-OUT-${key}-sha`, `outputs[${key}].sha256 与磁盘一致`, entry && entry.sha256 === sha256File(abs), entry?.sha256);
  }

  // 六包 index.html / exam-model 存在且字节>0
  for (const c of CARDS) {
    const d = disk[c.key];
    check(s, `S4-${c.key}-html`, `${c.dir}/index.html 存在且字节>0`, d.htmlStat && d.htmlStat.isFile() && d.htmlStat.size > 0, d.htmlStat?.size);
    check(s, `S4-${c.key}-model`, `${c.dir}/data/exam-model-v1.json 存在且字节>0`, d.modelStat && d.modelStat.isFile() && d.modelStat.size > 0, d.modelStat?.size);
  }
  check(s, 'S4-SELF-NOHTML', '本包 index.html 不得存在（无 HTML 交付页）', !fs.existsSync(path.join(pkg, 'index.html')));
}

// =====================================================================
// 步骤 5：readiness 矩阵结构（硬规则 1/2/4/5/6/7/8）
// =====================================================================

function step5() {
  const s = 5;
  const r = D.readiness.data;
  check(s, 'S5-01', 'readiness schema=p209/formalization-readiness/v1', r && r.schema === 'p209/formalization-readiness/v1', r && r.schema);
  check(s, 'S5-02', 'readiness version=v1', r && r.version === 'v1', r && r.version);
  check(s, 'S5-03', 'readiness generatedAt 固定值', r && r.generatedAt === FIXED_TS, r && r.generatedAt);
  check(s, 'S5-04', 'readiness basis 非空（依据链）', r && typeof r.basis === 'string' && r.basis.trim().length > 0);

  const subjects = r && Array.isArray(r.subjects) ? r.subjects : [];
  check(s, 'S5-SUB-LEN', 'subjects 恰 6 条', subjects.length === 6, subjects.length);
  const orderOk = subjects.length === 6 && subjects.every((x, i) => x && x.key === CARDS[i].key);
  check(s, 'S5-SUB-ORDER', 'subjects key 顺序 chem,bio,yuwen,wuli,shuxue,yingyu', orderOk, subjects.map((x) => x && x.key).join(','));

  const passCountActual = {};
  for (const c of CARDS) {
    passCountActual[c.key] = 0;
    const subj = subjects.find((x) => x && x.key === c.key);
    if (!subj) {
      for (const g of GATE_IDS) check(s, `S5-${c.key}-${g}`, `${c.key} 缺 subject，闸门 ${g} 跳过`, false, 'subject missing');
      continue;
    }
    const gates = subj.gates && typeof subj.gates === 'object' ? subj.gates : {};
    const gateKeys = Object.keys(gates).sort();
    check(s, `S5-${c.key}-GKEYS`, `${c.key} gates 恰好 G1—G7 七键`, deepEqual(gateKeys, [...GATE_IDS].sort()), gateKeys.join(','));
    for (const g of GATE_IDS) {
      const gate = gates[g];
      check(s, `S5-${c.key}-${g}-obj`, `${c.key} ${g} 为对象`, Boolean(gate && typeof gate === 'object'));
      if (!gate) continue;
      check(s, `S5-${c.key}-${g}-status`, `${c.key} ${g}.status∈{pass,hold,blocked,na}`, GATE_STATUS.has(gate.status), gate.status);
      check(s, `S5-${c.key}-${g}-evidence`, `${c.key} ${g}.evidence 非空字符串`, typeof gate.evidence === 'string' && gate.evidence.trim().length > 0);
      const srcAbs = resolveRepoPath(gate.source);
      check(s, `S5-${c.key}-${g}-source`, `${c.key} ${g}.source 为真实存在的仓库相对路径`, Boolean(srcAbs), gate.source);
      if (gate.status === 'pass') passCountActual[c.key] += 1;
    }

    check(s, `S5-${c.key}-flags`, `${c.key} assumptionFlags 固定为 ${JSON.stringify(ASSUMPTION_FLAGS[c.key])}`,
      Array.isArray(subj.assumptionFlags) && deepEqual(subj.assumptionFlags, ASSUMPTION_FLAGS[c.key]), JSON.stringify(subj.assumptionFlags));

    check(s, `S5-${c.key}-open`, `${c.key} openItems 为非空数组`, Array.isArray(subj.openItems) && subj.openItems.length > 0, JSON.stringify(subj.openItems));
    if (c.key === 'chem') {
      check(s, 'S5-chem-M17', 'chem openItems 必须含 M17', Array.isArray(subj.openItems) && subj.openItems.some((x) => String(x).includes('M17')), JSON.stringify(subj.openItems));
    }

    check(s, `S5-${c.key}-assets-obj`, `${c.key} assets 含 figures/katexSegments 非负整数`,
      subj.assets && Number.isInteger(subj.assets.figures) && subj.assets.figures >= 0 &&
      Number.isInteger(subj.assets.katexSegments) && subj.assets.katexSegments >= 0, JSON.stringify(subj.assets));
    check(s, `S5-${c.key}-blockers`, `${c.key} blockers 为数组`, Array.isArray(subj.blockers));
    if (Array.isArray(subj.blockers)) {
      subj.blockers.forEach((b, i) => {
        check(s, `S5-${c.key}-blocker${i}`, `${c.key} blockers[${i}] 含 id/severity/owner/desc/next`,
          b && ['id', 'severity', 'owner', 'desc', 'next'].every((k) => typeof b[k] === 'string' && b[k].trim().length > 0),
          JSON.stringify(b));
      });
    }
    check(s, `S5-${c.key}-next`, `${c.key} nextMinimalAction 非空`, typeof subj.nextMinimalAction === 'string' && subj.nextMinimalAction.trim().length > 0);
    check(s, `S5-${c.key}-baseline`, `${c.key} formalBaseline 非空`, typeof subj.formalBaseline === 'string' && subj.formalBaseline.trim().length > 0);
  }

  // ranking
  const ranking = r && Array.isArray(r.ranking) ? r.ranking : [];
  check(s, 'S5-RANK-LEN', 'ranking 恰 6 条', ranking.length === 6, ranking.length);
  const ranks = ranking.map((x) => x && x.rank);
  check(s, 'S5-RANK-1-6', 'rank 覆盖 1..6 不重复', deepEqual([...ranks].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6]), JSON.stringify(ranks));
  const rankKeys = ranking.map((x) => x && x.key);
  check(s, 'S5-RANK-KEYS', 'ranking key 覆盖六科不重复', deepEqual([...rankKeys].sort(), CARDS.map((c) => c.key).sort()), JSON.stringify(rankKeys));
  for (const item of ranking) {
    if (!item) continue;
    check(s, `S5-RANK-${item.key}-rationale`, `ranking[${item.rank}] ${item.key} rationale 非空`, typeof item.rationale === 'string' && item.rationale.trim().length > 0);
    check(s, `S5-RANK-${item.key}-evidence`, `ranking[${item.rank}] ${item.key} evidence 非空且提到具体事实（数字/闸门/U-*/文件）`,
      typeof item.evidence === 'string' && item.evidence.trim().length > 0 && /[0-9]|G[1-7]|U-[A-Za-z]|M17|v4[0-5]|\.md/.test(item.evidence), item.evidence);
    check(s, `S5-RANK-${item.key}-blocking`, `ranking[${item.rank}] ${item.key} blockingGates 每项∈G1..G7`,
      Array.isArray(item.blockingGates) && item.blockingGates.every((g) => GATE_IDS.includes(g)), JSON.stringify(item.blockingGates));
  }

  const rec = r && r.recommendation;
  check(s, 'S5-REC-OBJ', 'recommendation 为对象', Boolean(rec && typeof rec === 'object'));
  const rank1 = ranking.find((x) => x && x.rank === 1);
  check(s, 'S5-REC-PRIMARY', 'recommendation.primary===ranking rank=1 的 key', rec && rank1 && rec.primary === rank1.key, `${rec && rec.primary} vs ${rank1 && rank1.key}`);
  const primarySubj = rank1 ? subjects.find((x) => x.key === rank1.key) : null;
  check(s, 'S5-REC-PRIMARY-G1', 'primary 科目 G1.status 不得为 pass', primarySubj && primarySubj.gates && primarySubj.gates.G1 && primarySubj.gates.G1.status !== 'pass',
    primarySubj && primarySubj.gates && primarySubj.gates.G1 && primarySubj.gates.G1.status);
  check(s, 'S5-REC-WHY', 'recommendation.why 非空', rec && typeof rec.why === 'string' && rec.why.trim().length > 0);
  check(s, 'S5-REC-SECOND', 'recommendation.second 非空', rec && typeof rec.second === 'string' && rec.second.trim().length > 0);
  check(s, 'S5-REC-NOTREC', 'recommendation.notRecommended 为数组', rec && Array.isArray(rec.notRecommended));
  check(s, 'S5-REC-CAVEAT', 'recommendation.caveat 非空', rec && typeof rec.caveat === 'string' && rec.caveat.trim().length > 0);

  // summary
  const summary = r && r.summary;
  check(s, 'S5-SUM-OBJ', 'summary 为对象', Boolean(summary));
  check(s, 'S5-SUM-SUBJECTS', 'summary.subjects===6', summary && summary.subjects === 6, summary && summary.subjects);
  check(s, 'S5-SUM-COUNT', 'summary.formalizationApprovedCount===0', summary && summary.formalizationApprovedCount === 0, summary && summary.formalizationApprovedCount);
  const gp = summary && summary.gatesPass;
  check(s, 'S5-SUM-GP-OBJ', 'summary.gatesPass 含六科键', gp && typeof gp === 'object' && CARDS.every((c) => Object.prototype.hasOwnProperty.call(gp, c.key)), JSON.stringify(gp));
  for (const c of CARDS) {
    check(s, `S5-SUM-GP-${c.key}`, `summary.gatesPass.${c.key}===实际 pass 闸门数（${passCountActual[c.key]}）`,
      gp && gp[c.key] === passCountActual[c.key], `declared=${gp && gp[c.key]} actual=${passCountActual[c.key]}`);
  }

  // gateLegend
  const legend = r && r.gateLegend;
  check(s, 'S5-LEG-OBJ', 'gateLegend 为对象', Boolean(legend && typeof legend === 'object'));
  if (legend) {
    check(s, 'S5-LEG-KEYS', 'gateLegend 恰为 G1—G7 七键', deepEqual(Object.keys(legend).sort(), [...GATE_IDS].sort()), Object.keys(legend).join(','));
    for (const g of GATE_IDS) {
      const val = legend[g];
      const text = typeof val === 'string' ? val : (val && (val.name || val.title || val.label)) || '';
      check(s, `S5-LEG-${g}-NONEMPTY`, `gateLegend.${g} 非空`, typeof text === 'string' && text.trim().length > 0, JSON.stringify(val));
      const kwOk = GATE_LEGEND_KEYWORDS[g].some((k) => text.includes(k));
      check(s, `S5-LEG-${g}-NAME`, `gateLegend.${g} 名称可辨认（含 ${GATE_LEGEND_KEYWORDS[g].join('/')} 之一，抄自 v46 §6）`, kwOk, text);
    }
  }
}

// =====================================================================
// 步骤 6：readiness 纪律（硬规则 3/9/10 + 人读报告）
// =====================================================================

function step6() {
  const s = 6;
  const r = D.readiness.data;
  const subjects = r && Array.isArray(r.subjects) ? r.subjects : [];

  for (const c of CARDS) {
    const subj = subjects.find((x) => x && x.key === c.key);
    const g1 = subj && subj.gates && subj.gates.G1;
    check(s, `S6-${c.key}-G1`, `${c.key} G1 不得为 pass（无升正式口令）`, Boolean(g1) && g1.status !== 'pass', g1 && g1.status);
    check(s, `S6-${c.key}-APPROVED`, `${c.key} formalizationApproved===false`, subj && subj.formalizationApproved === false, subj && subj.formalizationApproved);

    // 硬规则 9 衍生一致性：G3=pass 时不得仍挂 U-* 假设或 openItems
    const g3 = subj && subj.gates && subj.gates.G3;
    if (g3 && g3.status === 'pass') {
      const flags = Array.isArray(subj.assumptionFlags) ? subj.assumptionFlags : [];
      const opens = Array.isArray(subj.openItems) ? subj.openItems : [];
      check(s, `S6-${c.key}-G3-CONSIST`, `${c.key} 若 G3=pass 则 assumptionFlags/openItems 必须清空（不得把假设写成已过闸）`,
        flags.length === 0 && opens.length === 0, `flags=${JSON.stringify(flags)} open=${JSON.stringify(opens)}`);
    } else {
      check(s, `S6-${c.key}-G3-CONSIST`, `${c.key} G3 非 pass（假设未销项，符合纪律）`, Boolean(g3) && g3.status !== 'pass', g3 && g3.status);
    }
  }
  check(s, 'S6-COUNT', 'summary.formalizationApprovedCount===0', r && r.summary && r.summary.formalizationApprovedCount === 0);

  // 硬规则 9：ranking 文本不得把假设类写成已过闸/已升正式
  const ranking = r && Array.isArray(r.ranking) ? r.ranking : [];
  const banned = ['已过闸', '已升正式'];
  for (const item of ranking) {
    if (!item) continue;
    const text = `${item.rationale || ''}\n${item.evidence || ''}`;
    const hits = banned.filter((b) => affirmativeBanned(text, b).length > 0);
    check(s, `S6-RANK-${item.key}-DISC`, `ranking[${item.rank}] ${item.key} 不得把假设/口径B写成已过闸或已升正式`, hits.length === 0, hits.join(';'));
  }

  // 硬规则 10：assets 溯源（与 SPEC 表一致；不一致须人读报告说明实测来源）
  const md = D.precheckMd.text || '';
  for (const c of CARDS) {
    const subj = subjects.find((x) => x && x.key === c.key);
    if (!subj || !subj.assets) continue;
    const exp = ASSET_EXPECT[c.key];
    const figOk = subj.assets.figures === exp.figures;
    const katexOk = subj.assets.katexSegments === exp.katexSegments;
    if (figOk && katexOk) {
      check(s, `S6-${c.key}-ASSETS`, `${c.key} assets 与 SPEC 溯源表一致（${exp.figures} 图/${exp.katexSegments} 公式段）`, true);
    } else {
      const documented = md.includes('实测') &&
        (md.includes(String(subj.assets.figures)) || md.includes(String(subj.assets.katexSegments))) &&
        (md.includes(c.subject) || md.includes(c.key));
      check(s, `S6-${c.key}-ASSETS`, `${c.key} assets 与 SPEC 表不同但已在预检报告说明实测来源（fig=${subj.assets.figures}/${exp.figures}, katex=${subj.assets.katexSegments}/${exp.katexSegments}）`,
        documented, '需含「实测」+实际数值+学科名');
    }
  }

  // 人读版预检报告
  check(s, 'S6-MD-EXISTS', '预检报告-v1.md 存在且非空', D.precheckMd.exists && md.trim().length > 0);
  check(s, 'S6-MD-NOT-FORMAL', '报告含「未升正式」类声明（未升正式/尚未升正式/不升正式/未批量升正式）',
    /未升正式|尚未升正式|不升正式|未批量升正式/.test(md));
  // SPEC §4 与任务书步骤⑥均为字面「不得写/不含」：严格子串禁止（即使是否定式引用也要求改写措辞，避免双源歧义）。
  check(s, 'S6-MD-NO-FORMAL', '报告不得出现「已升正式」字样（含否定式引用；如需声明请用「未升正式」）', !md.includes('已升正式'),
    md.includes('已升正式') ? '命中「已升正式」' : '');
  check(s, 'S6-MD-NO-GATE', '报告不得出现「已过闸」字样（含否定式引用；如需声明请改写为「未整体过闸」）', !md.includes('已过闸'),
    md.includes('已过闸') ? '命中「已过闸」' : '');
  for (const c of CARDS) {
    check(s, `S6-MD-NAME-${c.key}`, `报告含六科名称「${c.subject}」`, md.includes(c.subject));
  }
  for (const label of STATUS_BLOCK_LABELS) {
    check(s, `S6-MD-STATUS-${label}`, `报告状态块含「${label}」行`, md.includes(label));
  }
  const passLines = md.split(/\r?\n/).filter((l) => /PASS/.test(l));
  const unqualified = passLines.filter((l) => !/隔离/.test(l));
  check(s, 'S6-MD-PASS-QUAL', '每处 PASS 所在行均注明「隔离」（隔离验收 PASS）', passLines.length > 0 && unqualified.length === 0,
    unqualified.slice(0, 3).join(' || '));
  check(s, 'S6-MD-PASS-TOKEN', '报告至少出现一次「隔离验收 PASS」', /隔离验收\s*PASS/.test(md));
}

function affirmativeBanned(text, phrase) {
  const out = [];
  const re = new RegExp(escRe(phrase), 'g');
  let m;
  while ((m = re.exec(text))) {
    const before = text.slice(Math.max(0, m.index - 14), m.index);
    if (!/(不得|不准|禁止|严禁|不写|不含|未写|没有|勿|拒绝|不能|不可|非)/.test(before)) {
      out.push(text.slice(Math.max(0, m.index - 18), m.index + phrase.length + 18).replace(/\s+/g, ' ').trim());
    }
  }
  return out;
}

// =====================================================================
// 步骤 7：跨件口径一致
// =====================================================================

function step7() {
  const s = 7;
  const idx = D.index.data;
  const reg = D.decision.data;
  const rd = D.readiness.data;
  const md = D.precheckMd.text || '';
  const v46 = D.v46.text || '';

  const pkgs = idx && Array.isArray(idx.packages) ? idx.packages : [];
  const sumA = pkgs.reduce((a, p) => a + (normNum(p?.assertions?.pass) || 0), 0);
  const sumS = pkgs.reduce((a, p) => a + (normNum(p?.screenshotsOnDisk) || 0), 0);
  check(s, 'S7-IDX-SUM-A', '统一索引六包 pass 合计=845', sumA === 845, sumA);
  check(s, 'S7-IDX-SUM-S', '统一索引截图合计=38', sumS === 38, sumS);
  check(s, 'S7-IDX-T-A', 'index.totals.assertions=845', idx?.totals?.assertions === 845);
  check(s, 'S7-IDX-T-S', 'index.totals.screenshots=38', idx?.totals?.screenshots === 38);
  check(s, 'S7-IDX-T-932', 'index.totals.withV39.assertions=932', idx?.totals?.withV39?.assertions === 932);
  check(s, 'S7-IDX-T-43', 'index.totals.withV39.screenshots=43', idx?.totals?.withV39?.screenshots === 43);
  const v39a = idx?.predecessorV39?.assertions?.pass;
  check(s, 'S7-IDX-932-BRIDGE', '845 + v39 87 = 932（桥接自洽）', 845 + (v39a || 0) === 932 && v39a === 87, `v39=${v39a}`);

  const decLen = Array.isArray(reg?.decisions) ? reg.decisions.length : -1;
  check(s, 'S7-DEC-12', '决策登记 totals.decisions === decisions.length 且 ≥12', reg?.totals?.decisions === decLen && decLen >= 12, `declared=${reg?.totals?.decisions} len=${decLen}`);
  check(s, 'S7-DEC-CONF', '决策登记 totals.confirmed === decisions.length', reg?.totals?.confirmed === decLen, `declared=${reg?.totals?.confirmed} len=${decLen}`);

  check(s, 'S7-RD-SUBJ', 'readiness summary.subjects=6', rd?.summary?.subjects === 6);
  check(s, 'S7-RD-APPROVED', 'readiness summary.formalizationApprovedCount=0', rd?.summary?.formalizationApprovedCount === 0);
  const rdPassGates = (rd?.subjects || []).reduce((acc, subj) => {
    for (const g of GATE_IDS) if (subj?.gates?.[g]?.status === 'pass') acc += 1;
    return acc;
  }, 0);
  const gpSum = Object.values(rd?.summary?.gatesPass || {}).reduce((a, b) => a + (normNum(b) || 0), 0);
  check(s, 'S7-RD-GPSUM', 'readiness summary.gatesPass 之和=矩阵实际 pass 闸门数', gpSum === rdPassGates, `${gpSum} vs ${rdPassGates}`);

  // 人读预检报告含五个关键数（边界匹配，避免 138 误中 38）
  for (const n of CANONICAL_NUMBERS) {
    check(s, `S7-MD-${n}`, `预检报告-v1.md 含关键数字 ${n}`, numberPresent(md, n));
  }
  // v46 总览 v2 主件含五个关键数
  for (const n of CANONICAL_NUMBERS) {
    check(s, `S7-V46-${n}`, 'v46 总览 v2 主件含关键数字 ' + n, numberPresent(v46, n));
  }

  // 交叉：索引结构化值与两份文本的数字一致（文本中必须出现同一数值）
  check(s, 'S7-CROSS-845', '845：索引 totals 与预检报告/v46 文本一致',
    idx?.totals?.assertions === 845 && numberPresent(md, 845) && numberPresent(v46, 845));
  check(s, 'S7-CROSS-38', '38：索引 totals 与预检报告/v46 文本一致',
    idx?.totals?.screenshots === 38 && numberPresent(md, 38) && numberPresent(v46, 38));
  check(s, 'S7-CROSS-932', '932：索引 withV39 与预检报告/v46 文本一致',
    idx?.totals?.withV39?.assertions === 932 && numberPresent(md, 932) && numberPresent(v46, 932));
  check(s, 'S7-CROSS-43', '43：索引 withV39 与预检报告/v46 文本一致',
    idx?.totals?.withV39?.screenshots === 43 && numberPresent(md, 43) && numberPresent(v46, 43));
  check(s, 'S7-CROSS-144', '144：六包 questions 合计与预检报告/v46 文本一致',
    sumQuestions === 144 && numberPresent(md, 144) && numberPresent(v46, 144), `sumQ=${sumQuestions}`);

  check(s, 'S7-BASIS', 'readiness.basis 引用总览 v2 或统一索引（依据链可追溯）',
    typeof rd?.basis === 'string' && /总览|统一索引|unified-report|v46/.test(rd.basis), rd?.basis);
}

// =====================================================================
// 步骤 8：报告自身（对象结构在写出前校验；磁盘回读为写出后守卫）
// =====================================================================

function step8() {
  const s = 8;
  const candidate = buildReportObject(failures.length === 0 ? 'PASS' : 'FAIL');
  check(s, 'S8-TOKEN', '报告 token 正确', candidate.token === TOKEN, candidate.token);
  check(s, 'S8-SCHEMA', '报告 schema 非空字符串', typeof candidate.schema === 'string' && candidate.schema.length > 0, candidate.schema);
  check(s, 'S8-VERSION', '报告 version=v1', candidate.version === VERSION, candidate.version);
  check(s, 'S8-VERDICT', '报告 verdict∈{PASS,FAIL}', candidate.verdict === 'PASS' || candidate.verdict === 'FAIL', candidate.verdict);
  check(s, 'S8-PASS-INT', 'pass 为非负整数', Number.isInteger(candidate.pass) && candidate.pass >= 0, candidate.pass);
  check(s, 'S8-TOTAL-INT', 'total 为非负整数', Number.isInteger(candidate.total) && candidate.total >= 0, candidate.total);
  check(s, 'S8-PASS-LE-TOTAL', 'pass<=total', candidate.pass <= candidate.total, `${candidate.pass}/${candidate.total}`);
  check(s, 'S8-STEPS-LEN', 'steps 恰 8 步', Array.isArray(candidate.steps) && candidate.steps.length === 8, candidate.steps?.length);
  const stepNums = (candidate.steps || []).map((x) => x.step);
  check(s, 'S8-STEPS-NUMS', 'steps.step 为 1..8 且名称非空、计数为整数',
    deepEqual(stepNums, [1, 2, 3, 4, 5, 6, 7, 8]) &&
    candidate.steps.every((x) => typeof x.name === 'string' && x.name.length > 0 && Number.isInteger(x.pass) && Number.isInteger(x.total) && x.pass <= x.total),
    JSON.stringify(stepNums));
  check(s, 'S8-CHECKEDAT', 'checkedAt 为固定时间字符串（确定性产物，不用 new Date()）', candidate.checkedAt === FIXED_TS, candidate.checkedAt);
  check(s, 'S8-ERRORS-OBJ', 'errors 含 pageerrors/consoleErrors 空数组且 nonBrowser=true',
    candidate.errors && Array.isArray(candidate.errors.pageerrors) && Array.isArray(candidate.errors.consoleErrors) &&
    candidate.errors.pageerrors.length === 0 && candidate.errors.consoleErrors.length === 0 && candidate.errors.nonBrowser === true,
    JSON.stringify(candidate.errors));
  check(s, 'S8-PKG', 'pkg 字段为目标包绝对路径', typeof candidate.pkg === 'string' && path.resolve(candidate.pkg) === path.resolve(pkg), candidate.pkg);
  check(s, 'S8-PKG-ABS', 'pkg 为绝对路径', path.isAbsolute(candidate.pkg), candidate.pkg);

  // 序列化往返（等价磁盘 JSON 校验）
  let round = null;
  let roundError = null;
  try {
    round = JSON.parse(JSON.stringify(candidate));
  } catch (e) { roundError = e.message; }
  check(s, 'S8-ROUNDTRIP', '报告可 JSON 序列化/反序列化', Boolean(round), roundError);
  if (round) {
    check(s, 'S8-RT-TOKEN', '往返后 token 不变', round.token === TOKEN);
    check(s, 'S8-RT-VERDICT', '往返后 verdict 不变', round.verdict === candidate.verdict);
    check(s, 'S8-RT-TOTAL', '往返后 total 不变', round.total === candidate.total);
    check(s, 'S8-RT-STEPS', '往返后 steps 长度不变', Array.isArray(round.steps) && round.steps.length === 8);
    check(s, 'S8-RT-ERRORS', '往返后 errors.nonBrowser 保持', round.errors && round.errors.nonBrowser === true);
    check(s, 'S8-RT-PKG', '往返后 pkg 保持', round.pkg === candidate.pkg);
  }

  // errors.recorded 口径（任务指定 v42/v43=false、v45=true）
  const idx = D.index.data;
  const pkgs = idx && Array.isArray(idx.packages) ? idx.packages : [];
  const byKey = Object.fromEntries(pkgs.map((p) => [p.key, p]));
  check(s, 'S8-ERR-V42', 'v42 errors.recorded===false（无顶层错误字段，不得用 [] 冒充）', byKey.yuwen?.errors?.recorded === false, JSON.stringify(byKey.yuwen?.errors));
  check(s, 'S8-ERR-V43', 'v43 errors.recorded===false', byKey.wuli?.errors?.recorded === false, JSON.stringify(byKey.wuli?.errors));
  check(s, 'S8-ERR-V45', 'v45 errors.recorded===true（顶层 errors 对象，小写键）', byKey.yingyu?.errors?.recorded === true, JSON.stringify(byKey.yingyu?.errors));
  check(s, 'S8-BUILD-EXISTS', 'reports/build-report.json 存在（步骤④已深查）', D.buildReport.exists);

  // 汇总一致性：快照由 steps 计数构建，校验报告装配器的顶层计数与分步汇总同源；
  // 写出后 finalize 还会回读磁盘文件复核同一不变量（见 run() 磁盘守卫）。
  const snapshot = buildReportObject(failures.length === 0 ? 'PASS' : 'FAIL');
  const sumT = steps.reduce((a, x) => a + x.total, 0);
  const sumP = steps.reduce((a, x) => a + x.pass, 0);
  check(s, 'S8-SUM-TOTAL', 'steps[].total 之和===报告顶层 total', snapshot.total === sumT, `sum=${sumT} snapshot=${snapshot.total}`);
  check(s, 'S8-SUM-PASS', 'steps[].pass 之和===报告顶层 pass', snapshot.pass === sumP, `sum=${sumP} snapshot=${snapshot.pass}`);
}

// ---------- 主流程 ----------

function buildReportObject(verdict) {
  const total = steps.reduce((a, x) => a + x.total, 0);
  const pass = steps.reduce((a, x) => a + x.pass, 0);
  return {
    token: TOKEN,
    schema: SCHEMA,
    version: VERSION,
    verdict,
    pass,
    total,
    steps: steps.map(({ step, name, pass: p, total: t }) => ({ step, name, pass: p, total: t })),
    checkedAt: FIXED_TS,
    errors: { pageerrors: [], consoleErrors: [], nonBrowser: true },
    pkg,
    generatedAt: FIXED_TS,
    readOnly: true,
    missingRequired,
    failures: failures.slice(0, 500),
    failureCount: failures.length,
  };
}

function writeReport(report) {
  const reportsDir = path.join(pkg, 'reports');
  fs.mkdirSync(reportsDir, { recursive: true });
  const abs = path.join(reportsDir, REPORT_NAME);
  fs.writeFileSync(abs, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  return abs;
}

function finalize(exitCode, verdictOverride) {
  const total = steps.reduce((a, x) => a + x.total, 0);
  const pass = steps.reduce((a, x) => a + x.pass, 0);
  const verdict = verdictOverride || (failures.length === 0 && missingRequired.length === 0 ? 'PASS' : 'FAIL');
  const report = buildReportObject(verdict);
  let written = null;
  let writeError = null;
  try {
    written = writeReport(report);
    // 磁盘回读守卫（不计入断言；失败则 exit 2）
    const reread = JSON.parse(fs.readFileSync(written, 'utf8'));
    if (reread.token !== TOKEN || reread.total !== report.total || !Array.isArray(reread.steps) || reread.steps.length !== 8) {
      throw new Error('verify-report 磁盘回读不一致');
    }
  } catch (e) {
    writeError = e && e.message ? e.message : String(e);
    process.stderr.write(`[${TOKEN}] 报告写出失败：${writeError}\n`);
    exitCode = 2;
  }
  const last = verdict === 'PASS' ? `${TOKEN} PASS ${pass}/${total}` : `${TOKEN} FAIL ${pass}/${total}`;
  process.stdout.write(`${last}\n`, () => process.exit(exitCode));
}

function run() {
  try {
    step1();
    step2();
    step3();
    step4();
    step5();
    step6();
    step7();
    step8();

    const hasMissing = missingRequired.length > 0 || !fs.existsSync(pkg) || !statSafe(pkg)?.isDirectory();
    if (hasMissing) {
      finalize(2, 'FAIL');
    } else if (failures.length > 0) {
      finalize(1, 'FAIL');
    } else {
      finalize(0, 'PASS');
    }
  } catch (e) {
    // 兜底：任何意外都不抛栈，尽力写 FAIL 报告并 exit 2
    const msg = e && e.message ? e.message : String(e);
    process.stderr.write(`[${TOKEN}] 运行异常（已捕获，不抛栈）：${msg}\n`);
    try {
      const report = buildReportObject('FAIL');
      report.fatalError = { name: e && e.name ? e.name : 'Error', message: msg };
      writeReport(report);
    } catch { /* 报告也写不出时仅 stderr */ }
    const ct = steps.reduce((a, x) => a + x.total, 0);
    const cp = steps.reduce((a, x) => a + x.pass, 0);
    process.stdout.write(`${TOKEN} FAIL ${cp}/${ct}\n`, () => process.exit(2));
  }
}

run();
