// =====================================================================
// P-209 · v47 六科闭环内核预检 · B 组契约构建器（第81棒草案）
// 子智能体 v81-契约构建 只写本草案目录；只读 v39—v45 七个冻结包。
//
// 职责（SPEC v47-kernel-precheck-v1 §3）：
//   1. 逐包只读 reports/verify-report.json + data/exam-model-v1.json，
//      按字段探测归一 D1-runtime-v1 / D2-verify-v1-result /
//      D3-verify-v1-ok / D4-verdict-token 四种方言；
//   2. 统计 reports/*.png 磁盘截图数，生成
//      data/unified-report-index-v1.json（契约 exam-loop-report-v1）；
//   3. 生成 reports/build-report.json（token P209_V47_KERNEL_PRECHECK_BUILD）
//      与包根 统一报告契约-v1.md；
//   4. 确定性：generatedAt/builtAt 固定 2027-01-02T00:00:00+08:00，
//      不使用 new Date()/Date.now()/随机数；JSON 固定 2 空格 + 末尾换行，
//      对象键顺序固定；同一输入连跑产物字节一致。
//
// 用法：
//   node scripts/build.mjs                      # 默认输出到脚本上级目录（包根）
//   node scripts/build.mjs --out <目录>         # 草案态重定向输出根
//   $env:V47_BUILD_OUT='<目录>' node scripts/build.mjs
//   可选 --trial-root <隔离试跑目录> / V47_TRIAL_ROOT 覆盖输入根（默认向上探测）
//
// 末行成功：P209_V47_KERNEL_PRECHECK_BUILD OK；失败：... BUILD FAIL（exit 1）
// 零第三方依赖（node:fs / node:path / node:crypto / node:url），不联网、不启浏览器。
// =====================================================================

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

// ---------------------------------------------------------------------
// 常量（固定值，禁止用系统时间覆盖）
// ---------------------------------------------------------------------
const FIXED_AT = '2027-01-02T00:00:00+08:00';
const INDEX_SCHEMA = 'p209/exam-loop-report/unified/v1';
const CONTRACT_NAME = 'exam-loop-report-v1';
const INDEX_VERSION = 'v1';
const BUILD_SCHEMA = 'p209/build-report/v1';
const BUILD_VERSION = 'v47-kernel-precheck-v1';
const BUILD_TOKEN = 'P209_V47_KERNEL_PRECHECK_BUILD';
const MD_FILE_NAME = '统一报告契约-v1.md';
const INDEX_REL = 'data/unified-report-index-v1.json';
const BUILD_REPORT_REL = 'reports/build-report.json';

// SPEC §3 契约期望值：仅用于构建期断言（checks），绝不用于填充产物数值；
// 产物里的每个数字都来自磁盘读取或对读取值的求和。
const SPEC_EXPECT = {
  cards: 6,
  assertions: 845,
  screenshots: 38,
  withV39Assertions: 932,
  withV39Screenshots: 43,
  predecessor: { pkg: 'v39-化学2024限时模考闭环', dialect: 'D1-runtime-v1', pass: 87, total: 87, png: 5, questions: 19, score: 100 },
};

// 固定顺序：chem, bio, yuwen, wuli, shuxue, yingyu（v40—v45）
const CARDS = [
  {
    key: 'chem', subject: '化学', pkg: 'v40-化学2024回炉复测闭环',
    dialect: 'D1-runtime-v1', pass: 109, total: 109, png: 7, questions: 19, score: 100,
    errorsRecorded: true,
  },
  {
    key: 'bio', subject: '生物', pkg: 'v41-生物2026限时模考闭环',
    dialect: 'D1-runtime-v1', pass: 102, total: 102, png: 9, questions: 22, score: 100,
    errorsRecorded: true,
  },
  {
    key: 'yuwen', subject: '语文', pkg: 'v42-语文2026限时模考闭环',
    dialect: 'D2-verify-v1-result', pass: 103, total: 103, png: 5, questions: 22, score: 150,
    errorsRecorded: false,
  },
  {
    key: 'wuli', subject: '物理', pkg: 'v43-物理2026限时模考闭环',
    dialect: 'D3-verify-v1-ok', pass: 220, total: 220, png: 5, questions: 15, score: 100,
    errorsRecorded: false,
  },
  {
    key: 'shuxue', subject: '数学', pkg: 'v44-数学2026限时模考闭环',
    dialect: 'D3-verify-v1-ok', pass: 218, total: 218, png: 6, questions: 19, score: 150,
    errorsRecorded: true, // 实测错误字段位于 runtime.pageErrors/consoleErrors（嵌套容器）
  },
  {
    key: 'yingyu', subject: '英语', pkg: 'v45-英语2026非听力限时模考闭环',
    dialect: 'D4-verdict-token', pass: 93, total: 93, png: 6, questions: 47, score: 120,
    errorsRecorded: true,
  },
];

// ---------------------------------------------------------------------
// 路径与参数
// ---------------------------------------------------------------------
const SCRIPT_FILE = fileURLToPath(import.meta.url);
const SCRIPT_DIR = path.dirname(SCRIPT_FILE);
const PKG_ROOT_DEFAULT = path.resolve(SCRIPT_DIR, '..'); // <pkg>/scripts/ 的上级＝包根

function parseArgs(argv) {
  const opts = {
    out: process.env.V47_BUILD_OUT || null,
    trialRoot: process.env.V47_TRIAL_ROOT || null,
  };
  for (let i = 2; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--out') opts.out = argv[++i];
    else if (a.startsWith('--out=')) opts.out = a.slice('--out='.length);
    else if (a === '--trial-root') opts.trialRoot = argv[++i];
    else if (a.startsWith('--trial-root=')) opts.trialRoot = a.slice('--trial-root='.length);
  }
  return opts;
}
const OPTS = parseArgs(process.argv);
const OUT_ROOT = OPTS.out ? path.resolve(OPTS.out) : PKG_ROOT_DEFAULT;

// 从脚本位置向上找「隔离试跑」目录（锚点：v40 包的 exam-model-v1.json）。
function findTrialRoot(start) {
  const anchor = path.join('v40-化学2024回炉复测闭环', 'data', 'exam-model-v1.json');
  const looksLike = (d) => fs.existsSync(path.join(d, anchor));
  let dir = path.resolve(start);
  for (;;) {
    if (path.basename(dir) === '隔离试跑' && looksLike(dir)) return dir;
    const direct = path.join(dir, '隔离试跑');
    if (fs.existsSync(direct) && looksLike(direct)) return direct;
    const nested = path.join(dir, '学业工作台', '盘点', '项目体系', '回执', 'P-209', '隔离试跑');
    if (fs.existsSync(nested) && looksLike(nested)) return nested;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

// 仓库根：向上找同时含 学业工作台/ 与 AGENTS.md 的目录；找不到则按层级回退。
function findRepoRoot(start, trialRoot) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, '学业工作台')) && fs.existsSync(path.join(dir, 'AGENTS.md'))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return path.resolve(trialRoot, '..', '..', '..', '..', '..'); // P-209→回执→项目体系→盘点→学业工作台→根
}

const TRIAL_ROOT = OPTS.trialRoot ? path.resolve(OPTS.trialRoot) : findTrialRoot(SCRIPT_DIR);
if (!TRIAL_ROOT || !fs.existsSync(TRIAL_ROOT)) {
  console.error('[build] 致命：找不到隔离试跑目录（可用 --trial-root 或 V47_TRIAL_ROOT 指定）');
  console.error(`${BUILD_TOKEN} FAIL`);
  process.exit(1);
}
const REPO_ROOT = findRepoRoot(SCRIPT_DIR, TRIAL_ROOT);

const repoRel = (abs) => path.relative(REPO_ROOT, abs).split(path.sep).join('/');
const pkgDir = (pkg) => path.join(TRIAL_ROOT, pkg);
const reportAbs = (pkg) => path.join(pkgDir(pkg), 'reports', 'verify-report.json');
const modelAbs = (pkg) => path.join(pkgDir(pkg), 'data', 'exam-model-v1.json');
const reportsDirAbs = (pkg) => path.join(pkgDir(pkg), 'reports');

// ---------------------------------------------------------------------
// 通用工具
// ---------------------------------------------------------------------
function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function readJsonFile(abs) {
  try {
    const buf = fs.readFileSync(abs);
    return { ok: true, buf, json: JSON.parse(buf.toString('utf8')) };
  } catch (err) {
    return { ok: false, buf: null, json: null, error: err && err.message ? err.message : String(err) };
  }
}

function countPngOnDisk(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isFile() && e.name.toLowerCase().endsWith('.png')).length;
  } catch {
    return null;
  }
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

// 方言探测：只看字段形态，不看包名（包名仅用于固定顺序与期望断言）。
function detectDialect(j) {
  if (!isPlainObject(j)) return 'UNKNOWN';
  const has = (k) => Object.prototype.hasOwnProperty.call(j, k);
  // D4 优先：v45 同时带 schema=p209/exam-verify-report/v1，但有 token/verdict/pass/total。
  if (has('token') && has('verdict') && has('pass') && has('total')) return 'D4-verdict-token';
  if (j.schema === 'p209/exam-runtime-report/v1'
    && has('result') && has('assertions') && has('passed')) {
    return 'D1-runtime-v1';
  }
  if (j.schema === 'p209/exam-verify-report/v1'
    && has('result') && has('assertionsPassed') && has('assertions')
    && !has('ok') && !has('token')) {
    return 'D2-verify-v1-result';
  }
  if (j.schema === 'p209/exam-verify-report/v1'
    && j.ok === true && has('assertionsPassed') && has('assertions') && !has('result')) {
    return 'D3-verify-v1-ok';
  }
  return 'UNKNOWN';
}

function normalizeReport(j, dialect) {
  let pass = null;
  let total = null;
  let verdict = null;
  if (dialect === 'D1-runtime-v1') {
    pass = j.passed;
    total = j.assertions;
    verdict = j.result;
  } else if (dialect === 'D2-verify-v1-result') {
    pass = j.assertionsPassed;
    total = j.assertions;
    verdict = j.result;
  } else if (dialect === 'D3-verify-v1-ok') {
    pass = j.assertionsPassed;
    total = j.assertions;
    verdict = j.ok === true ? 'PASS' : 'FAIL';
  } else if (dialect === 'D4-verdict-token') {
    pass = j.pass;
    total = j.total;
    verdict = j.verdict;
  }
  if (typeof verdict === 'string') verdict = verdict.trim().toUpperCase();

  // steps：D1/D4 在根；D2/D3 在 runtime.steps（数组或数字都兼容）。
  let steps = null;
  const stepsSource = (j.steps !== undefined) ? j.steps : (isPlainObject(j.runtime) ? j.runtime.steps : undefined);
  if (Array.isArray(stepsSource)) steps = stepsSource.length;
  else if (typeof stepsSource === 'number' && Number.isFinite(stepsSource)) steps = stepsSource;

  const env = (j.env !== undefined) ? j.env : null;
  // SPEC §3 优先级：checkedAt / runDate / builtAt / finishedAt（原值字符串，不归一时区）。
  const checkedAt = j.checkedAt ?? j.runDate ?? j.builtAt ?? j.finishedAt ?? null;

  return { pass, total, verdict, token: j.token ?? null, steps, env, checkedAt };
}

// errors 记录口径（SPEC §3 + 派单澄清）：
//  报告「里」存在 errors 对象，或 pageErrors/consoleErrors 字段即 recorded=true；
//  识别位置＝报告根，以及 D3 方言的 runtime 容器（v44 实测错误字段在 runtime 内）。
//  不做全树递归：断言明细 items[].*.katexErrors 这类计数不是错误日志，不得误判。
//  recorded=false 时三个值一律 null；源字段为空数组 [] 属于「已记录且为 0」，原样保留。
function extractErrors(j) {
  const containers = [j, isPlainObject(j.runtime) ? j.runtime : null];
  for (const c of containers) {
    if (!isPlainObject(c)) continue;
    if (isPlainObject(c.errors)) {
      const e = c.errors;
      const pageErrors = e.pageErrors !== undefined ? e.pageErrors
        : (e.pageerrors !== undefined ? e.pageerrors : null);
      const consoleErrors = e.consoleErrors !== undefined ? e.consoleErrors
        : (e.consoleerrors !== undefined ? e.consoleerrors : null);
      return { recorded: true, pageErrors, consoleErrors, location: c === j ? 'root.errors' : 'runtime.errors' };
    }
    if (Object.prototype.hasOwnProperty.call(c, 'pageErrors')
      || Object.prototype.hasOwnProperty.call(c, 'consoleErrors')) {
      return {
        recorded: true,
        pageErrors: c.pageErrors !== undefined ? c.pageErrors : null,
        consoleErrors: c.consoleErrors !== undefined ? c.consoleErrors : null,
        location: c === j ? 'root.pageErrors/consoleErrors' : 'runtime.pageErrors/consoleErrors',
      };
    }
  }
  return { recorded: false, pageErrors: null, consoleErrors: null, location: null };
}

function readModel(abs) {
  const r = readJsonFile(abs);
  if (!r.ok || !isPlainObject(r.json)) return { questions: null, totalScore: null };
  const m = r.json;
  const questions = Array.isArray(m.questions) ? m.questions.length : null;
  let totalScore = null;
  if (isPlainObject(m.paper) && m.paper.totalScore !== undefined) totalScore = m.paper.totalScore;
  else if (isPlainObject(m.exam) && m.exam.totalScore !== undefined) totalScore = m.exam.totalScore;
  return { questions, totalScore };
}

// ---------------------------------------------------------------------
// 构建期断言（每条 check 计 1 个 assertion；assertionCount=checks.length）
// ---------------------------------------------------------------------
const checks = [];
function check(id, ok, message) {
  checks.push({ id, ok: Boolean(ok), message: String(message) });
}

check('TRIAL-ROOT', Boolean(TRIAL_ROOT),
  `隔离试跑目录已定位：${repoRel(TRIAL_ROOT)}（锚点 v40 data/exam-model-v1.json）`);
check('REPO-ROOT', Boolean(REPO_ROOT) && fs.existsSync(path.join(REPO_ROOT, 'AGENTS.md')),
  `仓库根已定位：${repoRel(REPO_ROOT) || '.'}（含 AGENTS.md 与 学业工作台/）`);

const pinMap = new Map(); // path -> {path,bytes,sha256}
const unrecognized = [];
const entries = [];
const cardContexts = [];

function processPackage(def, isPredecessor) {
  const tag = isPredecessor ? 'V39' : def.key.toUpperCase();
  const rp = reportAbs(def.pkg);
  const mp = modelAbs(def.pkg);
  const rd = reportsDirAbs(def.pkg);
  const reportRel = repoRel(rp);
  const modelRel = repoRel(mp);

  const reportRead = readJsonFile(rp);
  const modelRead = readJsonFile(mp);

  if (reportRead.ok) {
    pinMap.set(reportRel, { path: reportRel, bytes: reportRead.buf.length, sha256: sha256Buffer(reportRead.buf) });
  } else {
    pinMap.set(reportRel, { path: reportRel, bytes: null, sha256: null });
    unrecognized.push({
      key: isPredecessor ? 'v39' : def.key, pkg: def.pkg,
      reason: `verify-report.json 不可读/非 JSON：${reportRead.error}`, reportPath: reportRel,
    });
  }
  if (modelRead.ok) {
    pinMap.set(modelRel, { path: modelRel, bytes: modelRead.buf.length, sha256: sha256Buffer(modelRead.buf) });
  } else {
    pinMap.set(modelRel, { path: modelRel, bytes: null, sha256: null });
    unrecognized.push({
      key: isPredecessor ? 'v39' : def.key, pkg: def.pkg,
      reason: `exam-model-v1.json 不可读/非 JSON：${modelRead.error}`, modelPath: modelRel,
    });
  }

  if (!reportRead.ok) {
    check(`REPORT-${tag}`, false, `报告读取失败：${reportRel}（${reportRead.error}）`);
    return null;
  }
  check(`REPORT-${tag}`, true, `报告可读且为 JSON：${reportRel}（${reportRead.buf.length} B）`);

  const j = reportRead.json;
  const dialect = detectDialect(j);
  check(`DIALECT-${tag}`, dialect === def.dialect,
    `方言探测=${dialect}，期望 ${def.dialect}（schema=${j.schema ?? 'null'}）`);

  const norm = normalizeReport(j, dialect);
  const errors = extractErrors(j);
  const png = countPngOnDisk(rd);
  const model = readModel(mp);

  check(`ASSERT-EQUAL-${tag}`,
    norm.pass !== null && norm.total !== null && norm.pass === norm.total,
    `断言 pass=${norm.pass} / total=${norm.total}（equal=${norm.pass === norm.total}）`);
  check(`ASSERT-EXPECT-${tag}`,
    norm.pass === def.pass && norm.total === def.total,
    `断言数与 SPEC 契约一致：${norm.pass}/${norm.total}（期望 ${def.pass}/${def.total}）`);
  check(`PNG-${tag}`, png === def.png,
    `reports/*.png 磁盘计数=${png}（期望 ${def.png}）`);
  check(`MODEL-VALUES-${tag}`,
    model.questions === def.questions && model.totalScore === def.score,
    `exam-model：questions=${model.questions}（期望 ${def.questions}），totalScore=${model.totalScore}（期望 ${def.score}）`);
  check(`ERRORS-${tag}`,
    errors.recorded === def.errorsRecorded
      && (errors.recorded || (errors.pageErrors === null && errors.consoleErrors === null)),
    `errors.recorded=${errors.recorded}（期望 ${def.errorsRecorded}）`
      + (errors.location ? `，识别位置=${errors.location}，pageErrors=${summarizeValue(errors.pageErrors)}，consoleErrors=${summarizeValue(errors.consoleErrors)}` : '，无 errors 对象/字段，值为 null'));

  if (!modelRead.ok) {
    check(`MODEL-${tag}`, false, `模型读取失败：${modelRel}（${modelRead.error}）`);
  } else {
    check(`MODEL-${tag}`, true, `模型可读且为 JSON：${modelRel}（${modelRead.buf.length} B）`);
  }

  if (dialect === 'UNKNOWN') {
    unrecognized.push({
      key: isPredecessor ? 'v39' : def.key, pkg: def.pkg,
      reason: `无法识别报告方言（顶层键：${Object.keys(j).join(',')}）`, reportPath: reportRel,
    });
  }

  const context = {
    tag, def, dialect, norm, errors, png, model, reportRel, modelRel,
    reportBytes: reportRead.buf.length, reportSha: sha256Buffer(reportRead.buf),
  };

  if (isPredecessor) {
    return {
      pkg: def.pkg,
      dialect,
      assertions: { pass: norm.pass, total: norm.total, equal: norm.pass === norm.total },
      screenshotsOnDisk: png,
      reportPath: reportRel,
      reportSha256: context.reportSha,
      _context: context,
    };
  }

  const entry = {
    key: def.key,
    subject: def.subject,
    pkg: def.pkg,
    reportPath: reportRel,
    reportBytes: context.reportBytes,
    reportSha256: context.reportSha,
    dialect,
    verdict: norm.verdict,
    token: norm.token,
    assertions: { pass: norm.pass, total: norm.total, equal: norm.pass === norm.total },
    steps: norm.steps,
    screenshotsOnDisk: png,
    errors: {
      recorded: errors.recorded,
      pageErrors: errors.pageErrors,
      consoleErrors: errors.consoleErrors,
    },
    env: norm.env,
    checkedAt: norm.checkedAt,
    questions: model.questions,
    totalScore: model.totalScore,
  };
  cardContexts.push(context);
  return entry;
}

function summarizeValue(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return `[Array ${v.length}]`;
  if (isPlainObject(v)) return `{${Object.keys(v).join(',')}}`;
  return JSON.stringify(v);
}

// 六卡（固定顺序）
for (const def of CARDS) {
  const entry = processPackage(def, false);
  if (entry) entries.push(entry);
}

// 前身 v39 单列
const v39Def = { ...SPEC_EXPECT.predecessor, errorsRecorded: true };
const predecessor = processPackage(v39Def, true);

// ---------------------------------------------------------------------
// 汇总（全部由磁盘值求和，不手编）
// ---------------------------------------------------------------------
const sum = (arr, pick) => arr.reduce((acc, x) => acc + (typeof pick(x) === 'number' ? pick(x) : 0), 0);
const cardAssertions = sum(entries, (e) => e.assertions.total);
const cardPass = sum(entries, (e) => e.assertions.pass);
const cardPng = sum(entries, (e) => e.screenshotsOnDisk);
const allEqual = entries.length === SPEC_EXPECT.cards
  && entries.every((e) => e.assertions.equal === true && e.verdict === 'PASS');
const v39Assertions = predecessor ? predecessor.assertions.total : null;
const v39Png = predecessor ? predecessor.screenshotsOnDisk : null;

check('ORDER-KEYS',
  entries.map((e) => e.key).join(',') === CARDS.map((c) => c.key).join(','),
  `包顺序固定为 ${CARDS.map((c) => c.key).join(',')}（实得 ${entries.map((e) => e.key).join(',')}）`);
check('TOTAL-CARDS', entries.length === SPEC_EXPECT.cards, `packages.length=${entries.length}（期望 6）`);
check('TOTAL-ASSERTIONS', cardAssertions === SPEC_EXPECT.assertions && cardPass === SPEC_EXPECT.assertions,
  `六卡断言合计 total=${cardAssertions} / pass=${cardPass}（契约期望 845）`);
check('TOTAL-SCREENSHOTS', cardPng === SPEC_EXPECT.screenshots,
  `六卡磁盘截图合计=${cardPng}（期望 38）`);
check('TOTAL-WITH-V39',
  cardAssertions + (v39Assertions ?? 0) === SPEC_EXPECT.withV39Assertions
  && cardPng + (v39Png ?? 0) === SPEC_EXPECT.withV39Screenshots,
  `含 v39：断言 ${cardAssertions}+${v39Assertions}=${cardAssertions + (v39Assertions ?? 0)}（期望 932），`
  + `截图 ${cardPng}+${v39Png}=${cardPng + (v39Png ?? 0)}（期望 43）`);
check('ALL-EQUAL', allEqual === true, `六卡 pass===total 且 verdict=PASS：${allEqual}`);
check('UNRECOGNIZED-EMPTY', unrecognized.length === 0,
  `unrecognized.length=${unrecognized.length}${unrecognized.length ? '：' + JSON.stringify(unrecognized) : ''}`);

const tokenMatrixOk = entries.every((e) => {
  if (e.key === 'yingyu') return e.token === 'P209_V45_YINGYU_EXAM_VERIFY';
  return e.token === null;
});
check('TOKEN-MATRIX', tokenMatrixOk,
  `token 矩阵：v45=P209_V45_YINGYU_EXAM_VERIFY，其余五卡 null（实得 ${entries.map((e) => `${e.key}=${e.token ?? 'null'}`).join('，')}）`);

const checkedAtAll = entries.length === 6
  && entries.every((e) => typeof e.checkedAt === 'string' && e.checkedAt.length > 0);
check('CHECKEDAT-PRESENT', checkedAtAll,
  `六卡 checkedAt 均取到可用时间字符串：${entries.map((e) => `${e.key}=${e.checkedAt ?? 'null'}`).join('，')}`);

const envMatrixOk = entries.every((e) => (e.key === 'yingyu') ? isPlainObject(e.env) : e.env === null);
check('ENV-MATRIX', envMatrixOk,
  `env 仅 v45 有对象，其余为 null（v45.env=${entries.find((e) => e.key === 'yingyu') ? JSON.stringify(entries.find((e) => e.key === 'yingyu').env) : 'n/a'}）`);

const stepsOk = entries.every((e) => typeof e.steps === 'number' && e.steps > 0);
check('STEPS-PRESENT', stepsOk,
  `六卡 steps 均归一为正整数：${entries.map((e) => `${e.key}=${e.steps}`).join('，')}`);

// pins 顺序：七份 verify 报告（六卡 + v39）在前，六份 exam-model 在后；共 13 项。
const pins = [
  ...CARDS.map((c) => pinMap.get(repoRel(reportAbs(c.pkg)))),
  pinMap.get(repoRel(reportAbs(v39Def.pkg))),
  ...CARDS.map((c) => pinMap.get(repoRel(modelAbs(c.pkg)))),
].filter(Boolean);

// pins 落盘复核：重新读盘比对 bytes/sha（13 项：7 报告 + 6 模型）。
pins.forEach((p, i) => {
  const abs = path.join(REPO_ROOT, p.path);
  let ok = false;
  let detail = '文件缺失';
  try {
    const buf = fs.readFileSync(abs);
    ok = buf.length === p.bytes && sha256Buffer(buf) === p.sha256;
    detail = `${p.path} ${p.bytes} B ${String(p.sha256).slice(0, 12)}… 与磁盘一致`;
  } catch (err) {
    detail = `${p.path} 复核失败：${err.message}`;
  }
  check(`PIN-DISK-${String(i + 1).padStart(2, '0')}`, ok, detail);
});

// ---------------------------------------------------------------------
// 组装统一索引
// ---------------------------------------------------------------------
const indexDoc = {
  schema: INDEX_SCHEMA,
  contract: CONTRACT_NAME,
  version: INDEX_VERSION,
  generatedAt: FIXED_AT,
  packages: entries,
  predecessorV39: predecessor ? {
    pkg: predecessor.pkg,
    dialect: predecessor.dialect,
    assertions: predecessor.assertions,
    screenshotsOnDisk: predecessor.screenshotsOnDisk,
    reportPath: predecessor.reportPath,
    reportSha256: predecessor.reportSha256,
  } : null,
  totals: {
    cards: SPEC_EXPECT.cards,
    assertions: cardAssertions,
    allEqual,
    screenshots: cardPng,
    withV39: {
      assertions: cardAssertions + (v39Assertions ?? 0),
      screenshots: cardPng + (v39Png ?? 0),
    },
  },
  unrecognized,
  readOnly: true,
};

// ---------------------------------------------------------------------
// 契约 Markdown（确定性生成；含方言表/字段映射/errors 语义/只读声明/复跑）
// ---------------------------------------------------------------------
function renderMarkdown() {
  const L = [];
  L.push('# 统一报告契约 `exam-loop-report-v1`');
  L.push('');
  L.push(`> 契约名：**${CONTRACT_NAME}** ｜ 机读 schema：\`${INDEX_SCHEMA}\` ｜ 版本：${INDEX_VERSION}`);
  L.push(`> 生成方：\`scripts/build.mjs\`（P-209 第81棒 B 组草案，token \`${BUILD_TOKEN}\`）`);
  L.push(`> 固定生成时间：\`${FIXED_AT}\`（构建器不读系统时钟，两次构建字节一致）`);
  L.push('> 本文件由构建器自动生成；如与 SPEC `v47-kernel-precheck-v1` §3 有歧义，以 SPEC 与主对话裁定为准。');
  L.push('');
  L.push('## 1. 目的与只读声明');
  L.push('');
  L.push('- 把 v39—v45 七个隔离闭环包的 `reports/verify-report.json` 归一成**同一索引结构**，供 v47 正式化预检与后续 `verify.mjs` 机读验收。');
  L.push('- **只读**：构建器只读取 v39—v45 的 `reports/verify-report.json`、`data/exam-model-v1.json` 与 `reports/*.png` 目录项；不修改、不移动、不删除冻结包任何文件，不写六包目录。');
  L.push('- **只写本包目录**：`data/unified-report-index-v1.json`、`reports/build-report.json`、包根本 Markdown；草案态经 `--out`/`V47_BUILD_OUT` 重定向到草案目录。');
  L.push('- 不联网、不安装依赖、不启动浏览器、不生成 HTML 页面；不升正式、不接正式链路、不部署、不打包。');
  L.push('- 读不到的字段写 `null` 并进入索引 `unrecognized[]`，**不手编数字、不用 0 或空数组冒充缺失**。');
  L.push('');
  L.push('## 2. 输入包与固定顺序');
  L.push('');
  L.push('索引 `packages[]` 顺序固定为 `chem, bio, yuwen, wuli, shuxue, yingyu`（v40—v45 六卡）；v39 作为前身单列在 `predecessorV39`，不计入六卡合计。');
  L.push('');
  L.push('| 顺序 | key | 科目 | 包目录 |');
  L.push('| ---: | --- | --- | --- |');
  CARDS.forEach((c, i) => L.push(`| ${i + 1} | \`${c.key}\` | ${c.subject} | \`${c.pkg}\` |`));
  L.push(`| 前身 | — | 化学 | \`${SPEC_EXPECT.predecessor.pkg}\`（单列，不计入六卡） |`);
  L.push('');
  L.push('## 3. 方言表（按字段探测，不按包名硬判）');
  L.push('');
  L.push('| dialect | 实测包 | 识别特征 | pass / total 取法 | verdict / token |');
  L.push('| --- | --- | --- | --- | --- |');
  L.push('| `D1-runtime-v1` | v39、v40、v41 | `schema=p209/exam-runtime-report/v1`；有 `result`、`assertions`、`passed`；另有 `steps`、`screenshots`、顶层 `pageErrors/consoleErrors` | `passed` / `assertions` | `verdict=result`（大写）；`token=null` |');
  L.push('| `D2-verify-v1-result` | v42 | `schema=p209/exam-verify-report/v1`；有 `result`、`assertionsPassed`、`assertions`；**无** `ok`、**无** `token`；步骤在 `runtime.steps` | `assertionsPassed` / `assertions` | `verdict=result`；`token=null` |');
  L.push('| `D3-verify-v1-ok` | v43、v44 | 同 schema；有 `ok:true`、`assertionsPassed`、`assertions`；**无** `result`；步骤在 `runtime.steps` | `assertionsPassed` / `assertions` | `verdict` 由 `ok===true` 归一为 `PASS`（否则 `FAIL`）；`token=null` |');
  L.push('| `D4-verdict-token` | v45 | 有 `token=P209_V45_YINGYU_EXAM_VERIFY`、`verdict`、`pass`、`total`、`env`、`errors` | `pass` / `total` | `verdict` 原样大写；`token` 取报告 token |');
  L.push('');
  L.push('探测优先级：D4（token+verdict+pass+total）→ D1（runtime schema）→ D2（verify+result 且无 ok/token）→ D3（verify+ok 且无 result）；均不命中记 `UNKNOWN` 并进入 `unrecognized`，对应条目数值为 `null`。');
  L.push('');
  L.push('## 4. 字段映射（统一索引条目 ← 源报告/模型/磁盘）');
  L.push('');
  L.push('| 索引字段 | 来源与归一规则 |');
  L.push('| --- | --- |');
  L.push('| `key` / `subject` / `pkg` | 构建器固定映射（顺序见 §2），`pkg` 为隔离试跑下目录名。 |');
  L.push('| `reportPath` | 仓库相对路径（正斜杠）：`学业工作台/盘点/项目体系/回执/P-209/隔离试跑/<pkg>/reports/verify-report.json`。 |');
  L.push('| `reportBytes` / `reportSha256` | 报告文件原始字节数与 sha256（读 Buffer，不做换行归一）。 |');
  L.push('| `dialect` | §3 字段探测结果。 |');
  L.push('| `verdict` | 大写字符串 `PASS`/`FAIL`：D1/D2 取 `result`；D3 由 `ok` 归一；D4 取 `verdict`。 |');
  L.push('| `token` | 仅 v45 取报告 `token`；其余方言无 token，写 `null`（不拿 build token 冒充报告 token）。 |');
  L.push('| `assertions.pass` / `.total` / `.equal` | 按方言取数（§3）；`equal = pass===total`（严格相等，类型不同也判 false）。 |');
  L.push('| `steps` | D1/D4 取根 `steps`；D2/D3 取 `runtime.steps`；数组取长度，数字直接用；取不到 `null`。 |');
  L.push('| `screenshotsOnDisk` | 该包 `reports/` 目录下 `*.png` **实际文件数**（不是报告里 `screenshots` 数组长度；两者本次实测一致但以磁盘为准）。 |');
  L.push('| `errors` | 见 §5。 |');
  L.push('| `env` | 仅 v45 有根 `env` 对象（`edgeVersion`/`viewport`），原样透传；其余 `null`。 |');
  L.push('| `checkedAt` | 按 `checkedAt` → `runDate` → `builtAt` → `finishedAt` 顺序取第一个可用值，**保留原字符串**（不做时区/格式归一）；均无则 `null`。v45 取 `finishedAt`。 |');
  L.push('| `questions` | `data/exam-model-v1.json` 的 `questions` 数组长度。 |');
  L.push('| `totalScore` | 优先 `paper.totalScore`，缺省取 `exam.totalScore`（v45 无 `paper` 段，取 `exam.totalScore=120`）；读不到 `null` 并进 `unrecognized`。 |');
  L.push('');
  L.push('`predecessorV39` 只含 `pkg/dialect/assertions/screenshotsOnDisk/reportPath/reportSha256` 六键；`totals` 为六卡合计，`withV39` 为加 v39 后的 932/43 口径。');
  L.push('');
  L.push('## 5. `errors.recorded` 语义：未记录 ≠ 0');
  L.push('');
  L.push('- **`recorded:true`**：报告中存在错误记录容器或字段——识别位置为报告根，以及 D3 方言的 `runtime` 容器（v44 实测 `runtime.pageErrors`/`runtime.consoleErrors` 位于此处）。');
  L.push('  - 根 `errors` 对象：映射 `errors.pageErrors`（兼容小写 `pageerrors`）与 `errors.consoleErrors`；v45 即此形态（`errors={pageerrors:[],consoleErrors:[]}`）。');
  L.push('  - 根或 `runtime` 上直接有 `pageErrors`/`consoleErrors` 字段：原样取该字段值（v39/v40/v41 在根，v44 在 `runtime`）。');
  L.push('- **`recorded:false`**：上述位置均无 `errors` 对象、也无 `pageErrors`/`consoleErrors` 字段（本次为 v42、v43）。此时 `pageErrors`、`consoleErrors` 必须为 **`null`**。');
  L.push('- **禁止混淆**：`false + null` 表示「报告未记录错误字段」；源报告里的空数组 `[]` 表示「已记录，错误数为 0」，二者不得互相替代。不得为了凑齐结构把缺失字段写成 `0` 或 `[]`。');
  L.push('- **不做全树递归**：断言明细内部的计数键（如 v44 `items[63].observed.counts.katexErrors=0`）是检查项计数，不是浏览器/控制台错误日志，不参与本字段判定，避免误报。');
  L.push('- 口径备注：SPEC §3 文字写「报告**顶层**有 `errors` 对象或 `pageErrors/consoleErrors` 字段」，而 v44 的两个字段嵌套在 `runtime` 内；派单澄清为「报告里有 …字段才 true」，且 SPEC §5 验收点只明示 v42/v43 为 `false`。本构建器按「根 + D3 `runtime` 已知容器」的有界探测实现，v44 归一为 `true`（值为空数组）。若主对话裁定必须严格仅认顶层，改 `extractErrors()` 的容器列表即可，预期仅 v44 一项翻为 `false/null`，其余不变。');
  L.push('');
  L.push('## 6. 本次归一结果（构建期实算，非手编）');
  L.push('');
  L.push('| key | 科目 | dialect | pass/total | equal | 截图(磁盘) | errors.recorded | checkedAt（原值） | questions/totalScore |');
  L.push('| --- | --- | --- | ---: | --- | ---: | --- | --- | ---: |');
  for (const e of entries) {
    L.push(`| \`${e.key}\` | ${e.subject} | \`${e.dialect}\` | ${e.assertions.pass}/${e.assertions.total} | ${e.assertions.equal} | ${e.screenshotsOnDisk} | ${e.errors.recorded} | ${e.checkedAt ?? 'null'} | ${e.questions}/${e.totalScore} |`);
  }
  if (predecessor) {
    L.push(`| \`v39\`（前身） | 化学 | \`${predecessor.dialect}\` | ${predecessor.assertions.pass}/${predecessor.assertions.total} | ${predecessor.assertions.equal} | ${predecessor.screenshotsOnDisk} | ${errorsForPred(predecessor) ? 'true' : 'false'} | ${predecessorCheckedAt()} | — |`);
  }
  L.push('');
  L.push(`- 六卡合计：断言 **${indexDoc.totals.assertions}**（pass=${cardPass}）、截图 **${indexDoc.totals.screenshots}**、allEqual=${indexDoc.totals.allEqual}。`);
  L.push(`- 含 v39 前身：断言 **${indexDoc.totals.withV39.assertions}**、截图 **${indexDoc.totals.withV39.screenshots}**。`);
  L.push(`- \`unrecognized.length=${unrecognized.length}\`；\`readOnly=true\`。`);
  L.push('');
  L.push('## 7. 复跑方法');
  L.push('');
  L.push('```powershell');
  L.push('# 集成布局（主对话复制到 隔离试跑/v47-六科闭环内核预检/scripts/ 后，在包根或任意 cwd 均可）');
  L.push('node scripts/build.mjs');
  L.push('# 期望末行：P209_V47_KERNEL_PRECHECK_BUILD OK（exit 0）');
  L.push('');
  L.push('# 草案布局：把产物重定向到草案目录（脚本位置不变，输入仍为真实六包只读路径）');
  L.push('node "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\回执\\P-209\\subagents\\v81-契约构建\\scripts\\build.mjs" --out "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\回执\\P-209\\subagents\\v81-契约构建"');
  L.push('# 或：$env:V47_BUILD_OUT="<草案目录>"; node scripts/build.mjs');
  L.push('```');
  L.push('');
  L.push('- 零依赖，Node.js ≥18（实测 v22.23.2）；不联网、无需 `npm install`。');
  L.push('- 输入根自动向上探测 `回执/P-209/隔离试跑`（锚点 v40 `data/exam-model-v1.json`）；可用 `--trial-root` 或 `V47_TRIAL_ROOT` 覆盖。');
  L.push('- 输出根默认是脚本上级目录（`<pkg>/scripts/` 的父目录＝v47 包根）；`--out`/`V47_BUILD_OUT` 仅重定向物理写入位置，**不改变产物内的仓库相对路径标签**，因此草案布局与集成布局产物字节一致。');
  L.push(`- 确定性：固定 \`generatedAt/builtAt=${FIXED_AT}\`，无 \`new Date()\`/\`Date.now()\`/随机数，不写 cwd、绝对路径、Node 版本等易变字段；JSON 固定 2 空格缩进与末尾换行，键序固定。连跑两次 sha256 必须一致。`);
  L.push('- 产物：`data/unified-report-index-v1.json`、`reports/build-report.json`、本文件。`build-report.json.outputs` 登记前两个文件与本文件的字节/sha256；**build-report.json 自身不入 outputs**（自引用哈希不可解），其完整性由 `pins` 与外部 verify 复核。');
  L.push('');
  L.push('## 8. 与 SPEC 的偏差/待裁定');
  L.push('');
  L.push('1. `errors.recorded` 对 v44 的嵌套 `runtime.pageErrors/consoleErrors` 按「报告里有字段即记录」判 `true`，与 SPEC §3「顶层」措辞存在解释差，详见 §5 口径备注，提请主对话/D 组 verify 裁定。');
  L.push('2. v45 报告 `errors` 内键名为小写 `pageerrors`，映射时兼容；其 `env` 原样透传，未做字段重命名。');
  L.push('3. `checkedAt` 保留各包原始字符串（v40/v41 仅日期 `2027-01-01`，v42—v45 为 ISO 时间戳，v45 取 `finishedAt`），不做时区归一，避免改写证据。');
  L.push('');
  return L.join('\n') + '\n';
}

// 前身表格辅助（从 processPackage 上下文取，避免在渲染期重复读盘）
function errorsForPred(pred) {
  return pred._context ? pred._context.errors.recorded : false;
}
function predecessorCheckedAt() {
  return predecessor && predecessor._context ? predecessor._context.norm.checkedAt : null;
}

const markdown = renderMarkdown();

// ---------------------------------------------------------------------
// 写产物（只写 OUT_ROOT 下 data/、reports/ 与包根 md）
// ---------------------------------------------------------------------
fs.mkdirSync(path.join(OUT_ROOT, 'data'), { recursive: true });
fs.mkdirSync(path.join(OUT_ROOT, 'reports'), { recursive: true });

const indexAbs = path.join(OUT_ROOT, INDEX_REL);
const mdAbs = path.join(OUT_ROOT, MD_FILE_NAME);
const buildReportAbs = path.join(OUT_ROOT, BUILD_REPORT_REL);

const indexText = JSON.stringify(indexDoc, null, 2) + '\n';
const mdText = markdown;
fs.writeFileSync(indexAbs, indexText, 'utf8');
fs.writeFileSync(mdAbs, mdText, 'utf8');

function fileMeta(abs) {
  const buf = fs.readFileSync(abs);
  return { bytes: buf.length, sha256: sha256Buffer(buf) };
}
const indexMeta = fileMeta(indexAbs);
const mdMeta = fileMeta(mdAbs);

check('OUTPUT-INDEX-HASH',
  indexMeta.sha256 === sha256Buffer(Buffer.from(indexText, 'utf8'))
    && indexMeta.bytes === Buffer.byteLength(indexText, 'utf8'),
  `data/unified-report-index-v1.json 落盘 ${indexMeta.bytes} B ${indexMeta.sha256.slice(0, 16)}… 与内存序列化一致`);
check('OUTPUT-MD-HASH',
  mdMeta.sha256 === sha256Buffer(Buffer.from(mdText, 'utf8'))
    && mdMeta.bytes === Buffer.byteLength(mdText, 'utf8'),
  `${MD_FILE_NAME} 落盘 ${mdMeta.bytes} B ${mdMeta.sha256.slice(0, 16)}… 与内存序列化一致`);

// 确定性自检：对索引再做一次序列化必须字节稳定（键序固定的旁证）。
const reStringified = JSON.stringify(JSON.parse(indexText), null, 2) + '\n';
check('DETERMINISTIC-JSON', reStringified === indexText, '索引 JSON 反序列化后重序列化字节一致（无键序漂移）');

const failedChecks = checks.filter((c) => !c.ok);
const buildReport = {
  schema: BUILD_SCHEMA,
  token: BUILD_TOKEN,
  version: BUILD_VERSION,
  builtAt: FIXED_AT,
  ok: failedChecks.length === 0,
  assertionCount: checks.length,
  passedCount: checks.length - failedChecks.length,
  failedCount: failedChecks.length,
  checks,
  totals: indexDoc.totals,
  pins,
  outputs: {
    [INDEX_REL]: indexMeta,
    [MD_FILE_NAME]: mdMeta,
  },
  deterministic: true,
  generator: {
    script: 'scripts/build.mjs',
    contract: CONTRACT_NAME,
    schema: INDEX_SCHEMA,
    fixedGeneratedAt: FIXED_AT,
    zeroDependency: true,
    note: 'build-report.json 自身不入 outputs，避免自引用 sha256；输出根可用 --out/V47_BUILD_OUT 重定向。',
  },
};

fs.writeFileSync(buildReportAbs, JSON.stringify(buildReport, null, 2) + '\n', 'utf8');

// ---------------------------------------------------------------------
// 控制台摘要（stdout 不进产物；末行必须是约定 token）
// ---------------------------------------------------------------------
console.log(`[build] 输入根：${repoRel(TRIAL_ROOT)}`);
for (const e of entries) {
  console.log(`[build] ${e.key.padEnd(7)} ${e.dialect.padEnd(22)} ${e.assertions.pass}/${e.assertions.total} `
    + `png=${e.screenshotsOnDisk} errors.recorded=${e.errors.recorded} checkedAt=${e.checkedAt ?? 'null'}`);
}
if (predecessor) {
  console.log(`[build] v39(前身) ${predecessor.dialect} ${predecessor.assertions.pass}/${predecessor.assertions.total} png=${predecessor.screenshotsOnDisk}`);
}
console.log(`[build] 合计 assertions=${indexDoc.totals.assertions} screenshots=${indexDoc.totals.screenshots} `
  + `withV39=${indexDoc.totals.withV39.assertions}/${indexDoc.totals.withV39.screenshots} `
  + `checks=${checks.length} failed=${failedChecks.length} unrecognized=${unrecognized.length}`);
console.log(`[build] outputs: ${INDEX_REL} ${indexMeta.bytes}B ${indexMeta.sha256.slice(0, 16)}…`);
console.log(`[build] outputs: ${MD_FILE_NAME} ${mdMeta.bytes}B ${mdMeta.sha256.slice(0, 16)}…`);
console.log(`[build] outputs: ${BUILD_REPORT_REL} ${fs.statSync(buildReportAbs).size}B`);

if (failedChecks.length > 0) {
  for (const c of failedChecks) console.error(`[build][FAIL] ${c.id} — ${c.message}`);
  console.error(`${BUILD_TOKEN} FAIL`);
  process.exit(1);
}
console.log(`${BUILD_TOKEN} OK`);
