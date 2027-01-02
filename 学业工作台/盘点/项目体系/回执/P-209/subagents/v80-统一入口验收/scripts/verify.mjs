// =====================================================================
// v46 · 六科限时模考统一入口（隔离样板索引页）· verify.mjs
// 第80棒 B 线验收脚本草案（子智能体 v80-统一入口验收）
// 契约：隔离试跑/v46-六科统一入口/SPEC.md
//   §1 六卡数据表（144 题 / 845 断言 / 七包 932）
//   §2 DOM 契约（class 名不得改）
//   §3 data/entry-manifest-v1.json schema
//   §5 验收 8 步（静态 + 链接 + 目标报告 + Edge 运行态 + 逐卡导航 + 外链 + manifest 一致 + 报告截图）
// 用法：
//   node verify.mjs [PKG_DIR_OR_INDEX.html] [--smoke]
//   环境变量：
//     VERIFY_TARGET  显式指定 index.html 绝对路径或包目录（最高优先于自动探测，但低于本地 ../index.html）
//     P209_EDGE      Edge 可执行文件路径（否则按候选列表探测）
// 目标定位（相对本脚本所在 scripts/ 目录）：
//   1) ../index.html                       集成布局：隔离试跑/v46-六科统一入口/scripts/ → 包根
//   2) ../dist/index.html                  dist 布局
//   3) VERIFY_TARGET / argv[0]
//   4) 开发态并行构建：../../v80-统一入口构建/dist/index.html、.../index.html
//   5) 规范包兜底：../../../隔离试跑/v46-六科统一入口/index.html
// 产物：
//   集成布局（index 在规范 v46 包内）→ <PKG>/reports/verify-report.json + edge-*.png
//   草案试跑（index 在 subagents/v80-统一入口构建/dist 等外部草案目录）
//       → 本草案 reports/（不写坏并行构建目录）
// 末行：P209_V46_LIUKE_ENTRY_VERIFY PASS <pass>/<total>
//       失败：P209_V46_LIUKE_ENTRY_VERIFY FAIL <pass>/<total>（非零退出）
// 纪律：只读被测包与六个样板包；不联网；不跑 git；不改任何被测文件
//       （报告与截图除外，且草案试跑只写本草案 reports/）。
// 说明：本脚本严格按 SPEC §5 八步断言，不放宽、不改 SPEC。
//       兼容三代目标 verify-report schema（v39—v41 result/passed；v42 assertionsPassed；
//       v43—v45 ok/assertionsPassed 或 verdict/pass/total）。
// =====================================================================

import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DRAFT_ROOT = path.resolve(HERE, '..');
const argv = process.argv.slice(2);
const SMOKE = argv.includes('--smoke');
const positional = argv.filter((a) => !a.startsWith('--'));

// ---------------- 契约常量（全部来自 SPEC，不得擅改） ----------------
const TOKEN = 'P209_V46_LIUKE_ENTRY_VERIFY';
const VERSION = 'v46-liuke-entry-v1';
const VIEWPORT = { width: 1280, height: 980 };
const MANIFEST_REL = path.join('data', 'entry-manifest-v1.json');
const CANON_V46 = path.resolve(HERE, '..', '..', '..', '隔离试跑', 'v46-六科统一入口');
const SAMPLES_ROOT = path.dirname(CANON_V46); // 隔离试跑/

// SPEC §1 六卡固定表（独立核算基准；同时用于 step3 目标报告与 step7 manifest 交叉核对）
// fields: questions/totalScore/durationMinutes/autoCount/autoScore/selfCount/selfScore/pass/total
const SUBJECTS = [
  {
    key: 'chem', subject: '化学', dir: 'v40-化学2024回炉复测闭环', keyword: '化学',
    href: '../v40-化学2024回炉复测闭环/index.html',
    questions: 19, totalScore: 100, durationMinutes: 75,
    autoCount: 15, autoScore: 45, selfCount: 4, selfScore: 55, pass: 109, total: 109,
  },
  {
    key: 'bio', subject: '生物', dir: 'v41-生物2026限时模考闭环', keyword: '生物',
    href: '../v41-生物2026限时模考闭环/index.html',
    questions: 22, totalScore: 100, durationMinutes: 75,
    autoCount: 18, autoScore: 36, selfCount: 4, selfScore: 64, pass: 102, total: 102,
  },
  {
    key: 'yuwen', subject: '语文', dir: 'v42-语文2026限时模考闭环', keyword: '语文',
    href: '../v42-语文2026限时模考闭环/index.html',
    questions: 22, totalScore: 150, durationMinutes: 150,
    autoCount: 9, autoScore: 27, selfCount: 13, selfScore: 123, pass: 103, total: 103,
  },
  {
    key: 'wuli', subject: '物理', dir: 'v43-物理2026限时模考闭环', keyword: '物理',
    href: '../v43-物理2026限时模考闭环/index.html',
    questions: 15, totalScore: 100, durationMinutes: 75,
    autoCount: 10, autoScore: 40, selfCount: 5, selfScore: 60, pass: 220, total: 220,
  },
  {
    key: 'shuxue', subject: '数学', dir: 'v44-数学2026限时模考闭环', keyword: '数学',
    href: '../v44-数学2026限时模考闭环/index.html',
    questions: 19, totalScore: 150, durationMinutes: 120,
    autoCount: 11, autoScore: 58, selfCount: 8, selfScore: 92, pass: 218, total: 218,
  },
  {
    key: 'yingyu', subject: '英语', dir: 'v45-英语2026非听力限时模考闭环', keyword: '英语',
    href: '../v45-英语2026非听力限时模考闭环/index.html',
    questions: 47, totalScore: 120, durationMinutes: 100,
    autoCount: 35, autoScore: 65, selfCount: 12, selfScore: 55, pass: 93, total: 93,
  },
];

const RULING_STRINGS = ['双形态过渡', '化学样板先行', '六科规则分层', '不批量升正式'];
const ENGLISH_CARD_STRINGS = ['不含听力 30 分', '120 分', '47 题', '回忆版', '非官方全卷'];
const REQUIRED_SCREENSHOTS = [
  'edge-entry.png',
  'edge-entry-cards.png',
  'edge-after-nav-yingyu.png',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s == null ? '' : s).replace(/\s+/g, '');
const sha256File = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

// ---------------- 目标 / 清单 / 样板定位 ----------------
function resolveTarget() {
  const explicit = process.env.VERIFY_TARGET || positional[0] || null;
  const candidates = [];
  // 任务约定优先级：../index.html → ../dist/index.html → VERIFY_TARGET/argv
  candidates.push(
    path.join(HERE, '..', 'index.html'),
    path.join(HERE, '..', 'dist', 'index.html'),
  );
  if (explicit) {
    const p = path.resolve(explicit);
    candidates.push(fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p);
  }
  candidates.push(
    // 并行构建草案（B 组 v80-统一入口构建）
    path.join(HERE, '..', '..', 'v80-统一入口构建', 'dist', 'index.html'),
    path.join(HERE, '..', '..', 'v80-统一入口构建', 'index.html'),
    // 规范包兜底
    path.join(CANON_V46, 'index.html'),
  );
  const seen = new Set();
  const uniq = candidates.filter((p) => {
    const k = path.resolve(p);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const index = uniq.find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
  return { index: index || null, tried: uniq };
}

function findEdge() {
  const envEdge = process.env.P209_EDGE || process.env.EDGE_PATH;
  const candidates = [
    envEdge,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    '/usr/bin/microsoft-edge',
    '/usr/bin/microsoft-edge-stable',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ].filter(Boolean);
  for (const p of candidates) {
    try { if (fs.existsSync(p)) return p; } catch (e) {}
  }
  for (const cmd of ['msedge', 'microsoft-edge', 'microsoft-edge-stable']) {
    const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [cmd], { encoding: 'utf8' });
    if (r.status === 0 && r.stdout.trim()) return r.stdout.split(/\r?\n/)[0].trim();
  }
  return null;
}

// 清单定位：PKG/data → PKG/../data（dist 布局）→ 规范 v46 包/data
function resolveManifest(pkgDir) {
  const candidates = [
    path.join(pkgDir, MANIFEST_REL),
    path.join(pkgDir, '..', MANIFEST_REL),
    path.join(CANON_V46, MANIFEST_REL),
  ];
  const file = candidates.find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
  return { file: file || null, tried: candidates };
}

// 样板文件解析：先相对当前 PKG（集成布局），找不到再相对规范 v46 包（草案 dist 试跑）
function resolveSampleFile(href, pkgDir) {
  const rel = String(href || '').replace(/^\.\//, '');
  const a = path.resolve(pkgDir, rel);
  if (fs.existsSync(a)) return { file: a, base: 'pkg' };
  const b = path.resolve(CANON_V46, rel);
  if (fs.existsSync(b)) return { file: b, base: 'canon-v46' };
  return { file: a, base: 'pkg-missing' };
}

// 目标 verify-report.json 解析（兼容三代 schema）
function parseTargetReport(rawText) {
  const j = JSON.parse(rawText);
  const passMarker = j.result === 'PASS' || j.ok === true || j.verdict === 'PASS';
  let total = null;
  let passed = null;
  if (typeof j.assertions === 'number') {
    total = j.assertions;
    if (typeof j.passed === 'number') passed = j.passed;
    else if (typeof j.assertionsPassed === 'number') passed = j.assertionsPassed;
    else if (typeof j.pass === 'number') passed = j.pass;
  } else if (typeof j.total === 'number') {
    total = j.total;
    if (typeof j.pass === 'number') passed = j.pass;
    else if (typeof j.assertionsPassed === 'number') passed = j.assertionsPassed;
    else if (typeof j.passed === 'number') passed = j.passed;
  }
  const internalConsistent =
    (typeof j.passed === 'number' && typeof j.assertions === 'number' && j.passed === j.assertions) ||
    (typeof j.assertionsPassed === 'number' && typeof j.assertions === 'number' && j.assertionsPassed === j.assertions) ||
    (typeof j.pass === 'number' && typeof j.total === 'number' && j.pass === j.total);
  const verdict = j.verdict || j.result || (j.ok === true ? 'PASS' : j.ok === false ? 'FAIL' : null);
  return { json: j, passMarker, total, passed, internalConsistent, verdict, schema: j.schema || null };
}

// ---------------- 报告收集（8 步；每步 pass/total/failures） ----------------
function createReporter() {
  const steps = [];
  let cur = null;
  const startedAt = new Date().toISOString();

  function begin(step, name) {
    cur = { step, name, pass: 0, total: 0, failures: [], observations: [] };
    steps[step - 1] = cur;
    return cur;
  }
  function check(name, cond, observed) {
    const ok = !!cond;
    if (!cur) begin(0, '未分组');
    cur.total += 1;
    if (ok) cur.pass += 1;
    else cur.failures.push({ name, observed: observed === undefined ? null : safe(observed) });
    return ok;
  }
  function observe(name, observed) {
    if (cur) cur.observations.push({ name, observed: safe(observed) });
  }
  function stepError(e) {
    if (!cur) begin(0, '未分组');
    cur.total += 1;
    cur.failures.push({
      name: `【步骤异常】${String((e && e.message) || e)}`,
      observed: safe(String((e && e.stack) || e).slice(0, 1200)),
    });
  }
  function safe(v) {
    try {
      return JSON.parse(JSON.stringify(v, (k, val) => (typeof val === 'function' ? '[Function]' : val)));
    } catch (e) {
      return String(v).slice(0, 1200);
    }
  }
  function totals() {
    return steps.reduce((a, s) => ({ pass: a.pass + (s ? s.pass : 0), total: a.total + (s ? s.total : 0) }), { pass: 0, total: 0 });
  }
  function ensureEightSteps() {
    const names = [
      'step1 静态结构',
      'step2 链接可达 6/6（文件层）',
      'step3 目标报告 PASS 6/6（证据层）',
      'step4 Edge 打开入口',
      'step5 逐卡点击导航 6/6（运行态）',
      'step6 无外链运行态',
      'step7 与 manifest 一致（6×6=36）',
      'step8 报告与截图',
    ];
    for (let i = 1; i <= 8; i += 1) {
      if (!steps[i - 1]) {
        const s = { step: i, name: names[i - 1], pass: 0, total: 1, failures: [{ name: '步骤未执行（前置致命异常）', observed: null }], observations: [] };
        steps[i - 1] = s;
      }
    }
    return steps;
  }
  return { steps, startedAt, begin, check, observe, stepError, totals, ensureEightSteps };
}

// ---------------- CDP 驱动（沿用 v43/v44/v45：随机端口、无头、1280×980、file://） ----------------
class CDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.onEvent = null;
  }
  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.onopen = () => resolve();
      ws.onerror = (ev) => reject(new Error('WebSocket 连接失败：' + (ev.message || 'error')));
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id) {
          const p = this.pending.get(msg.id);
          if (!p) return;
          this.pending.delete(msg.id);
          if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else p.resolve(msg.result);
        } else if (this.onEvent) {
          this.onEvent(msg);
        }
      };
    });
  }
  send(method, params = {}, sessionId) {
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }
  close() { try { this.ws && this.ws.close(); } catch (e) {} }
}

async function launchEdge(edgePath) {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v46-cdp-'));
  const proc = spawn(edgePath, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', `--window-size=${VIEWPORT.width},${VIEWPORT.height}`,
    `--user-data-dir=${userDir}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('等待 DevTools 端口超时：' + errBuf.slice(-500))), 20000);
    proc.stderr.on('data', (chunk) => {
      errBuf += chunk.toString();
      const m = errBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    proc.on('exit', (code) => {
      if (!/DevTools listening on/.test(errBuf)) {
        clearTimeout(timer);
        reject(new Error('Edge 提前退出 code=' + code + ' err=' + errBuf.slice(-500)));
      }
    });
  });
  return { proc, userDir, wsUrl };
}

// =====================================================================
// 主流程
// =====================================================================
async function main() {
  const reporter = createReporter();
  const { index, tried } = resolveTarget();
  const pkgDir = index ? path.dirname(index) : DRAFT_ROOT;

  // 报告目录：规范 v46 包内 → PKG/reports；外部草案（并行构建 dist 等）→ 本草案 reports/
  let reportDir;
  const inCanonV46 = index && (() => {
    const rel = path.relative(CANON_V46, index);
    return !rel.startsWith('..') && !path.isAbsolute(rel);
  })();
  if (!index) {
    reportDir = path.join(DRAFT_ROOT, 'reports');
  } else if (inCanonV46) {
    reportDir = path.join(pkgDir, 'reports');
  } else {
    reportDir = path.join(DRAFT_ROOT, 'reports');
  }
  const artifactRelPrefix = 'reports';
  const reportPath = path.join(reportDir, 'verify-report.json');
  const screenshotDir = reportDir;
  fs.mkdirSync(reportDir, { recursive: true });

  const baseReport = {
    token: TOKEN,
    schema: 'p209/entry-verify-report/v1',
    version: VERSION,
    verdict: 'FAIL',
    pass: 0,
    total: 0,
    steps: reporter.steps,
    screenshots: [],
    env: { edgeVersion: null, viewport: { width: VIEWPORT.width, height: VIEWPORT.height } },
    errors: { pageerrors: [], consoleErrors: [] },
    startedAt: reporter.startedAt,
    checkedAt: null,
    finishedAt: null,
    pkg: pkgDir,
    index,
    manifest: null,
  };

  if (!index) {
    reporter.begin(8, 'step8 报告与截图（无目标）');
    reporter.check('存在被测 index.html', false, { tried });
    reporter.ensureEightSteps();
    baseReport.checkedAt = new Date().toISOString();
    baseReport.finishedAt = baseReport.checkedAt;
    baseReport.errors.pageerrors.push('未找到 index.html（候选：' + tried.join(' | ') + '）');
    const t0 = reporter.totals();
    baseReport.pass = t0.pass; baseReport.total = t0.total; baseReport.steps = reporter.steps;
    fs.writeFileSync(reportPath, JSON.stringify(baseReport, null, 2) + '\n', 'utf8');
    console.error(`${TOKEN} FAIL 0/0 未找到被测 index.html；候选：\n` + tried.join('\n'));
    console.error('report:', reportPath);
    process.exit(2);
  }

  const edgePath = findEdge();
  if (!edgePath) {
    reporter.begin(8, 'step8 报告与截图（无 Edge）');
    reporter.check('找到 Edge 可执行文件', false, { P209_EDGE: process.env.P209_EDGE || null });
    reporter.ensureEightSteps();
    baseReport.checkedAt = new Date().toISOString();
    baseReport.finishedAt = baseReport.checkedAt;
    baseReport.errors.pageerrors.push('未找到 Edge（设置 P209_EDGE 或检查候选路径）');
    const t0 = reporter.totals();
    baseReport.pass = t0.pass; baseReport.total = t0.total; baseReport.steps = reporter.steps;
    fs.writeFileSync(reportPath, JSON.stringify(baseReport, null, 2) + '\n', 'utf8');
    console.error(`${TOKEN} FAIL ${t0.pass}/${t0.total} 未找到 Edge`);
    process.exit(2);
  }

  // ---------------- 清单读取（Node 侧） ----------------
  const manifestLoc = resolveManifest(pkgDir);
  let manifest = null;
  if (manifestLoc.file) {
    try {
      manifest = JSON.parse(fs.readFileSync(manifestLoc.file, 'utf8'));
      baseReport.manifest = manifestLoc.file;
    } catch (e) {
      baseReport.manifest = { file: manifestLoc.file, parseError: String(e.message || e) };
    }
  }

  const indexUrl = pathToFileURL(index).href;
  const runtime = { screenshots: [], pageErrors: [], consoleErrors: [], navs: [] };
  let browser = null;
  let launched = null;
  let cdp = null;
  let sessionId = null;
  let entryTargetId = null;

  function finish() {
    reporter.ensureEightSteps();
    baseReport.checkedAt = new Date().toISOString();

    // ---- step8 写盘前结构自检（全部计入 step8） ----
    const preChecks = [
      ['报告 token 正确', baseReport.token === TOKEN, { token: baseReport.token }],
      ['verdict ∈ {PASS,FAIL}', baseReport.verdict === 'PASS' || baseReport.verdict === 'FAIL', { verdict: baseReport.verdict }],
      ['steps 长度 = 8', reporter.steps.length === 8, { length: reporter.steps.length }],
      ['screenshots 为数组且 ≥3', Array.isArray(runtime.screenshots) && runtime.screenshots.length >= 3, { count: runtime.screenshots.length }],
      ['env.edgeVersion 非空', typeof browser === 'string' && browser.length > 0, { edgeVersion: browser }],
      ['env.viewport = 1280×980', baseReport.env.viewport.width === 1280 && baseReport.env.viewport.height === 980, baseReport.env.viewport],
      ['errors 含 pageerrors/consoleErrors 数组', Array.isArray(runtime.pageErrors) && Array.isArray(runtime.consoleErrors), { pageerrors: runtime.pageErrors.length, consoleErrors: runtime.consoleErrors.length }],
      ['checkedAt 为 ISO 时间', typeof baseReport.checkedAt === 'string' && !Number.isNaN(Date.parse(baseReport.checkedAt)), { checkedAt: baseReport.checkedAt }],
    ];
    for (const [name, ok, obs] of preChecks) reporter.check('step8 ' + name, ok, obs);
    for (const name of REQUIRED_SCREENSHOTS) {
      const rec = runtime.screenshots.find((x) => x.file.endsWith(name));
      const onDisk = path.join(screenshotDir, name);
      const exists = fs.existsSync(onDisk);
      const bytes = exists ? fs.statSync(onDisk).size : 0;
      // 必须是本次运行新捕获（防止 reports/ 残留旧截图蒙混），且落盘非空
      reporter.check(`step8 本次运行截图 ${name} 已捕获且 >10KB`,
        !!rec && rec.bytes > 10000 && exists && bytes > 10000,
        { capturedThisRun: !!rec, recBytes: rec ? rec.bytes : 0, diskBytes: bytes });
    }

    const t0 = reporter.totals();
    baseReport.steps = reporter.steps;
    baseReport.screenshots = runtime.screenshots;
    baseReport.env.edgeVersion = browser;
    baseReport.errors = {
      pageerrors: [...new Set(runtime.pageErrors)],
      consoleErrors: [...new Set(runtime.consoleErrors)],
    };
    baseReport.finishedAt = baseReport.checkedAt;
    // 首次写盘：供写盘回读校验（解析 / token / 字段 / 末行格式）
    baseReport.verdict = t0.pass === t0.total ? 'PASS' : 'FAIL';
    baseReport.pass = t0.pass;
    baseReport.total = t0.total;
    fs.writeFileSync(reportPath, JSON.stringify(baseReport, null, 2) + '\n', 'utf8');

    // ---- 写盘回读校验（真实文件；计入 step8） ----
    let readbackOk = true;
    try {
      const rr = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
      const lineRe = new RegExp(`^${TOKEN} (PASS|FAIL) \\d+/\\d+$`);
      const diskChecks = [
        ['报告文件可解析且 token 正确', rr.token === TOKEN],
        ['报告 pass/total 与步骤合计一致（首次写盘）', rr.pass === t0.pass && rr.total === t0.total && t0.total > 0],
        ['报告 steps 长度 = 8（落盘）', Array.isArray(rr.steps) && rr.steps.length === 8],
        ['报告 screenshots ≥3（落盘）', Array.isArray(rr.screenshots) && rr.screenshots.length >= 3],
        ['报告 env/errors/checkedAt 字段齐全（落盘）',
          rr.env && typeof rr.env.edgeVersion === 'string' && rr.env.viewport &&
          Array.isArray(rr.errors && rr.errors.pageerrors) && Array.isArray(rr.errors && rr.errors.consoleErrors) &&
          typeof rr.checkedAt === 'string'],
        ['末行格式 P209_V46_LIUKE_ENTRY_VERIFY (PASS|FAIL) n/n',
          lineRe.test(`${TOKEN} ${rr.verdict} ${rr.pass}/${rr.total}`)],
      ];
      for (const [name, ok] of diskChecks) {
        reporter.check('step8 写盘校验：' + name, ok, { reportPath });
        if (!ok) readbackOk = false;
      }
    } catch (e) {
      readbackOk = false;
      reporter.check('step8 报告文件回读解析', false, { readbackErr: String((e && e.message) || e), reportPath });
    }

    // ---- 全部断言（含回读）完成：最终合计 + 终写 ----
    const t = reporter.totals();
    const verdict = t.pass === t.total && readbackOk ? 'PASS' : 'FAIL';
    baseReport.verdict = verdict;
    baseReport.pass = t.pass;
    baseReport.total = t.total;
    baseReport.steps = reporter.steps;
    fs.writeFileSync(reportPath, JSON.stringify(baseReport, null, 2) + '\n', 'utf8');

    const line = `${TOKEN} ${verdict} ${t.pass}/${t.total}`;
    console.log(line);
    for (const s of reporter.steps) {
      console.log(`  step${s.step} ${s.name}: ${s.pass}/${s.total}` + (s.failures.length ? `  FAIL×${s.failures.length}` : ''));
      for (const f of s.failures.slice(0, 12)) console.log('    - ' + f.name + ' observed=' + JSON.stringify(f.observed).slice(0, 320));
    }
    console.log('report:', reportPath);
    return verdict === 'PASS' ? 0 : 1;
  }

  // ===================================================================
  // step1 静态结构（Node 源码层先查；DOM 层在浏览器连接后补查）
  // ===================================================================
  reporter.begin(1, '静态结构（DOM 计数 / 裁定串 / 禁令 / 文本污染）');
  let htmlRaw = '';
  try {
    htmlRaw = fs.readFileSync(index, 'utf8');
    reporter.check('被测 index.html 可读且非空', htmlRaw.length > 1000, { bytes: Buffer.byteLength(htmlRaw) });
  } catch (e) {
    reporter.check('被测 index.html 可读且非空', false, String(e.message || e));
  }
  if (htmlRaw) {
    reporter.check('无 <script src=...> 外链脚本', !/<script\b[^>]*\bsrc\s*=/i.test(htmlRaw), {
      matches: (htmlRaw.match(/<script\b[^>]*\bsrc\s*=[^>]*>/gi) || []).slice(0, 5),
    });
    const linkTags = (htmlRaw.match(/<link\b[^>]*>/gi) || []);
    const extStylesheets = linkTags.filter((tag) => {
      const isStyle = /\brel\s*=\s*["']?stylesheet["']?/i.test(tag);
      const isHttp = /\bhref\s*=\s*["']?https?:/i.test(tag);
      return isStyle && isHttp;
    });
    reporter.check('无 <link rel="stylesheet" href="http..."> 外链样式表', extStylesheets.length === 0, extStylesheets.slice(0, 5));
  }

  try {
    launched = await launchEdge(edgePath);
    cdp = new CDP(launched.wsUrl);
    await cdp.connect();
    try { browser = (await cdp.send('Browser.getVersion')).product; } catch (e) {}
    const created = await cdp.send('Target.createTarget', { url: 'about:blank' });
    entryTargetId = created.targetId;
    const attached = await cdp.send('Target.attachToTarget', { targetId: entryTargetId, flatten: true });
    sessionId = attached.sessionId;
    const send = (method, params) => cdp.send(method, params, sessionId);
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Target.setDiscoverTargets', { discover: true }).catch(() => {});
    await send('Emulation.setDeviceMetricsOverride', {
      width: VIEWPORT.width, height: VIEWPORT.height, deviceScaleFactor: 1, mobile: false,
    });

    cdp.onEvent = (ev) => {
      if (ev.sessionId && sessionId && ev.sessionId !== sessionId) return;
      if (ev.method === 'Runtime.exceptionThrown') {
        const d = ev.params.exceptionDetails;
        runtime.pageErrors.push((d.text || 'exception') + ' ' + ((d.exception && d.exception.description) || ''));
      }
      if (ev.method === 'Runtime.consoleAPICalled' && ev.params.type === 'error') {
        const txt = (ev.params.args || []).map((a) => (a.value != null ? String(a.value) : (a.description || ''))).join(' ');
        if (!/favicon/i.test(txt)) runtime.consoleErrors.push(txt);
      }
      if (ev.method === 'Log.entryAdded' && ev.params.entry && ev.params.entry.level === 'error') {
        const txt = ev.params.entry.text || '';
        if (!/favicon/i.test(txt)) runtime.consoleErrors.push(txt);
      }
      if (ev.method === 'Page.javascriptDialogOpening') {
        // 原生 alert/confirm/beforeunload 兜底：自动接受，防止 history.back() 被对话框卡死
        send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
      }
    };

    const PRELUDE = `window.__norm = (s) => String(s == null ? '' : s).replace(/\\s+/g, '');
      window.__vis = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
      true;`;
    async function evalJS(expression) {
      const res = await send('Runtime.evaluate', { expression: PRELUDE + '\n;' + expression, awaitPromise: true, returnByValue: true });
      if (res.exceptionDetails) {
        throw new Error('页面脚本异常：' + ((res.exceptionDetails.exception && res.exceptionDetails.exception.description) || res.exceptionDetails.text));
      }
      return res.result.value;
    }
    async function waitFor(expression, timeoutMs = 15000, label = expression) {
      const t0 = Date.now();
      let lastErr = '';
      while (Date.now() - t0 < timeoutMs) {
        try { if (await evalJS(expression)) return true; } catch (e) { lastErr = e.message; }
        await sleep(100);
      }
      throw new Error('等待超时：' + label + (lastErr ? '（' + lastErr + '）' : ''));
    }
    async function screenshot(name) {
      fs.mkdirSync(screenshotDir, { recursive: true });
      const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      const file = path.join(screenshotDir, name);
      fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
      const rec = { file: artifactRelPrefix + '/' + name, abs: file, bytes: fs.statSync(file).size, at: new Date().toISOString() };
      runtime.screenshots.push(rec);
      return rec;
    }
    async function currentPathname() {
      return evalJS('location.pathname');
    }
    function pathMatchesDir(p, dir) {
      let dec = p || '';
      try { dec = decodeURIComponent(dec); } catch (e) {}
      return dec.includes('/' + dir + '/index.html') || dec.endsWith('/' + dir) || dec.endsWith('/' + dir + '/');
    }
    async function attachIfNewTarget(dir) {
      // 兼容 target="_blank"：若点击打开新标签且 URL 命中目标目录，附加到新会话
      try {
        const { targetInfos } = await cdp.send('Target.getTargets');
        const hit = (targetInfos || []).find((t) => t.type === 'page' && t.targetId !== entryTargetId &&
          (t.url || '').includes(encodeURIComponent(dir).replace(/%20/g, '%20')) &&
          decodeURIComponent(t.url || '').includes(dir));
        if (hit) {
          const a = await cdp.send('Target.attachToTarget', { targetId: hit.targetId, flatten: true });
          sessionId = a.sessionId;
          await send('Page.enable');
          await send('Runtime.enable');
          await send('Log.enable');
          await send('Emulation.setDeviceMetricsOverride', {
            width: VIEWPORT.width, height: VIEWPORT.height, deviceScaleFactor: 1, mobile: false,
          });
          return hit.targetId;
        }
      } catch (e) {}
      return null;
    }

    // ---------------- 打开入口（step4 主路径；step1 DOM 检查复用已加载页面） ----------------
    await send('Page.navigate', { url: indexUrl });
    await waitFor(`document.querySelectorAll('section.subject-card').length === 6`, 15000, '入口六张 subject-card');
    await sleep(400);

    // ===== step1 DOM 静态断言 =====
    try {
      const dom1 = await evalJS(`(() => {
        const q = (s) => document.querySelectorAll(s).length;
        const text = document.body ? (document.body.innerText || '') : '';
        const ruling = (document.getElementById('ruling-block') || {}).innerText || '';
        const ta = (document.querySelector('.total-assertions') || {}).textContent || '';
        const tq = (document.querySelector('.total-questions') || {}).textContent || '';
        const katexGlobal = (typeof window.katexRendered === 'number') ? window.katexRendered : null;
        return {
          cards: q('section.subject-card'),
          links: q('a.enter-link'),
          ruling,
          ruleItems: q('div.rule-item'),
          gates: q('li.gate-item'),
          totalAssertions: ta,
          totalQuestions: tq,
          has932: text.includes('932'),
          figures: q('figure'),
          katexNodes: q('.katex'),
          katexGlobal,
          entryApp: q('#entry-app'),
          text,
        };
      })()`);
      reporter.check('step1 section.subject-card = 6', dom1.cards === 6, { got: dom1.cards });
      reporter.check('step1 a.enter-link = 6', dom1.links === 6, { got: dom1.links });
      for (const s of RULING_STRINGS) {
        reporter.check(`step1 #ruling-block 含裁定串「${s}」`, norm(dom1.ruling).includes(norm(s)), { ruling: String(dom1.ruling).slice(0, 600) });
      }
      reporter.check('step1 div.rule-item ≥ 7', dom1.ruleItems >= 7, { got: dom1.ruleItems });
      reporter.check('step1 li.gate-item ≥ 7', dom1.gates >= 7, { got: dom1.gates });
      reporter.check('step1 .total-assertions 含 845', norm(dom1.totalAssertions).includes('845'), { text: dom1.totalAssertions });
      reporter.check('step1 .total-questions 含 144', norm(dom1.totalQuestions).includes('144'), { text: dom1.totalQuestions });
      reporter.check('step1 页底说明七包含 v39 前身 = 932（SPEC §2）', norm(dom1.text).includes('932'), { has932: dom1.has932 });
      reporter.check('step1 figure = 0', dom1.figures === 0, { got: dom1.figures });
      const katexMeasured = dom1.katexGlobal == null ? dom1.katexNodes : dom1.katexGlobal;
      reporter.check('step1 katexRendered = 0（全局标志或 .katex 节点计数）', katexMeasured === 0, { global: dom1.katexGlobal, nodes: dom1.katexNodes });
      reporter.check('step1 #entry-app 存在', dom1.entryApp === 1, { got: dom1.entryApp });
      reporter.check('step1 页面文本无 http://', !dom1.text.includes('http://'), { sample: (dom1.text.match(/http:\/\/\S+/g) || []).slice(0, 3) });
      reporter.check('step1 页面文本无 https://', !dom1.text.includes('https://'), { sample: (dom1.text.match(/https:\/\/\S+/g) || []).slice(0, 3) });
      reporter.check('step1 页面文本无 undefined', !dom1.text.includes('undefined'), { sample: (dom1.text.match(/.{0,20}undefined.{0,20}/g) || []).slice(0, 3) });
      reporter.check('step1 页面文本无 NaN', !dom1.text.includes('NaN'), { sample: (dom1.text.match(/.{0,20}NaN.{0,20}/g) || []).slice(0, 3) });
      reporter.check('step1 页面文本无 [object Object]', !dom1.text.includes('[object Object]'), { sample: (dom1.text.match(/.{0,20}\[object Object\].{0,20}/g) || []).slice(0, 3) });
    } catch (e) { reporter.stepError(e); }

    // ===================================================================
    // step2 链接可达 6/6（文件层）
    // ===================================================================
    reporter.begin(2, '链接可达 6/6（文件存在 / 字节 / sha256 / data-pkg / 卡面 verify）');
    let cardsDom = [];
    try {
      cardsDom = await evalJS(`(() => Array.from(document.querySelectorAll('section.subject-card[data-subject]')).map((c) => {
        const a = c.querySelector('a.enter-link');
        const v = c.querySelector('.card-verify');
        return {
          key: c.getAttribute('data-subject'),
          pkg: c.getAttribute('data-pkg'),
          token: c.getAttribute('data-token'),
          pass: c.getAttribute('data-pass'),
          total: c.getAttribute('data-total'),
          href: a ? a.getAttribute('href') : null,
          hrefResolved: a ? a.href : null,
          verifyText: v ? v.textContent : '',
          cardText: c.innerText || '',
        };
      }))()`);
    } catch (e) { reporter.stepError(e); }

    for (const s of SUBJECTS) {
      const dom = cardsDom.find((c) => c.key === s.key);
      const mCard = manifest && Array.isArray(manifest.cards) ? manifest.cards.find((c) => c.key === s.key) : null;
      const tag = `step2 ${s.subject}(${s.key})`;
      if (!dom || !dom.href) {
        reporter.check(`${tag} a.enter-link[href] 存在`, false, { dom: dom || null });
        continue;
      }
      reporter.check(`${tag} href 非空且为相对路径（不以 http 开头）`, !/^https?:/i.test(dom.href), { href: dom.href });
      const resolved = resolveSampleFile(dom.href, pkgDir);
      reporter.check(`${tag} 目标 index.html 文件存在`, fs.existsSync(resolved.file), { href: dom.href, resolved: resolved.file, base: resolved.base });
      const hrefDir = path.basename(path.dirname(dom.href.replace(/[\\/]+$/, '')));
      reporter.check(`${tag} data-pkg 与 href 目录一致（${hrefDir}）`, dom.pkg === hrefDir, { dataPkg: dom.pkg, hrefDir });
      reporter.check(`${tag} data-pass 与卡面 verify 文本一致（${s.pass}）`,
        String(dom.pass) === String(s.pass) && norm(dom.verifyText).includes(`PASS${s.pass}/${s.total}`),
        { dataPass: dom.pass, dataTotal: dom.total, verifyText: dom.verifyText });
      reporter.check(`${tag} data-total 与卡面 verify 文本一致（${s.total}）`,
        String(dom.total) === String(s.total) && norm(dom.verifyText).includes(`${s.pass}/${s.total}`),
        { dataTotal: dom.total, verifyText: dom.verifyText });

      if (!mCard) {
        reporter.check(`${tag} manifest.cards[${s.key}] 存在`, false, { manifest: baseReport.manifest });
        reporter.check(`${tag} 字节数与 manifest indexBytes 一致`, false, { reason: 'manifest 缺失' });
        reporter.check(`${tag} sha256 与 manifest indexSha256 一致`, false, { reason: 'manifest 缺失' });
        reporter.check(`${tag} manifest.href 与页面 href 一致`, false, { reason: 'manifest 缺失' });
      } else {
        reporter.check(`${tag} manifest.cards[${s.key}] 存在`, true, { href: mCard.href });
        if (fs.existsSync(resolved.file)) {
          const bytes = fs.statSync(resolved.file).size;
          const hash = sha256File(resolved.file);
          reporter.check(`${tag} 字节数与 manifest indexBytes 一致（${mCard.indexBytes}）`,
            Number(mCard.indexBytes) === bytes, { manifest: mCard.indexBytes, actual: bytes });
          reporter.check(`${tag} sha256 与 manifest indexSha256 一致`,
            String(mCard.indexSha256 || '').toLowerCase() === hash, { manifest: mCard.indexSha256, actual: hash });
        } else {
          reporter.check(`${tag} 字节数与 manifest indexBytes 一致`, false, { reason: '目标文件不存在' });
          reporter.check(`${tag} sha256 与 manifest indexSha256 一致`, false, { reason: '目标文件不存在' });
        }
        const mHref = String(mCard.href || '').replace(/^\.\//, '');
        const domHref = String(dom.href || '').replace(/^\.\//, '');
        reporter.check(`${tag} manifest.href 与页面 href 一致`, mHref === domHref, { manifest: mHref, dom: domHref });
      }
    }

    // ===================================================================
    // step3 目标报告 PASS 6/6（证据层；三代 schema 兼容）
    // ===================================================================
    reporter.begin(3, '六个样板 reports/verify-report.json PASS 且计数正确（三代 schema 兼容）');
    for (const s of SUBJECTS) {
      const mCard = manifest && Array.isArray(manifest.cards) ? manifest.cards.find((c) => c.key === s.key) : null;
      const tag = `step3 ${s.subject}(${s.key})`;
      const candidates = [];
      if (mCard && mCard.verify && mCard.verify.reportPath) {
        candidates.push(path.resolve(pkgDir, mCard.verify.reportPath));
        candidates.push(path.resolve(CANON_V46, mCard.verify.reportPath));
      }
      candidates.push(path.join(SAMPLES_ROOT, s.dir, 'reports', 'verify-report.json'));
      candidates.push(path.join(pkgDir, '..', s.dir, 'reports', 'verify-report.json'));
      const reportFile = candidates.find((p) => fs.existsSync(p));
      reporter.check(`${tag} 目标 verify-report.json 存在`, !!reportFile, { tried: candidates });
      if (!reportFile) {
        reporter.check(`${tag} PASS 标记（result/ok/verdict）`, false, { reason: '报告缺失' });
        reporter.check(`${tag} 内部计数自洽（passed==assertions 等）`, false, { reason: '报告缺失' });
        reporter.check(`${tag} 计数 = ${s.pass}/${s.total}（pass）`, false, { reason: '报告缺失' });
        reporter.check(`${tag} 计数 = ${s.pass}/${s.total}（total）`, false, { reason: '报告缺失' });
        reporter.check(`${tag} manifest.verify 与报告一致`, false, { reason: '报告缺失' });
        continue;
      }
      let parsed = null;
      let parseErr = null;
      try { parsed = parseTargetReport(fs.readFileSync(reportFile, 'utf8')); } catch (e) { parseErr = String(e.message || e); }
      reporter.check(`${tag} 报告 JSON 可解析且含 PASS 标记（result==='PASS' / ok===true / verdict==='PASS'）`,
        !!parsed && parsed.passMarker === true, { file: reportFile, parseErr, result: parsed && parsed.json.result, ok: parsed && parsed.json.ok, verdict: parsed && parsed.verdict });
      reporter.check(`${tag} 内部计数自洽（passed==assertions / assertionsPassed==assertions / pass==total 任一）`,
        !!parsed && parsed.internalConsistent === true,
        parsed ? { assertions: parsed.json.assertions, passed: parsed.json.passed, assertionsPassed: parsed.json.assertionsPassed, pass: parsed.json.pass, total: parsed.json.total } : { parseErr });
      reporter.check(`${tag} 报告 pass = ${s.pass}`, !!parsed && parsed.passed === s.pass, { actual: parsed && parsed.passed });
      reporter.check(`${tag} 报告 total = ${s.total}`, !!parsed && parsed.total === s.total, { actual: parsed && parsed.total });

      if (mCard && mCard.verify) {
        const mv = mCard.verify;
        const samePass = Number(mv.pass) === s.pass && parsed && Number(parsed.passed) === Number(mv.pass);
        const sameTotal = Number(mv.total) === s.total && parsed && Number(parsed.total) === Number(mv.total);
        const sameVerdict = String(mv.verdict || '').toUpperCase() === 'PASS' && parsed && parsed.passMarker;
        reporter.check(`${tag} manifest.verify.pass 与报告一致（${s.pass}）`, samePass, { manifest: mv.pass, report: parsed && parsed.passed });
        reporter.check(`${tag} manifest.verify.total 与报告一致（${s.total}）`, sameTotal, { manifest: mv.total, report: parsed && parsed.total });
        reporter.check(`${tag} manifest.verify.verdict=PASS 且与报告一致`, sameVerdict, { manifest: mv.verdict, report: parsed && parsed.verdict });
      } else {
        reporter.check(`${tag} manifest.verify 与报告一致（manifest 缺失）`, false, { manifest: baseReport.manifest });
        reporter.check(`${tag} manifest.verify.total 与报告一致（manifest 缺失）`, false, { manifest: baseReport.manifest });
        reporter.check(`${tag} manifest.verify.verdict 与报告一致（manifest 缺失）`, false, { manifest: baseReport.manifest });
      }
    }

    // ===================================================================
    // step4 Edge 打开入口（title / 6 卡 / 六科名 / 英语卡五串 / 0 error / 截图）
    // ===================================================================
    reporter.begin(4, 'Edge 无头打开入口：title / 卡数 / 科名 / 英语卡要点 / 0 error / 截图');
    try {
      const s4 = await evalJS(`(() => {
        const cards = Array.from(document.querySelectorAll('section.subject-card'));
        const vis = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
        const y = document.querySelector('section.subject-card[data-subject="yingyu"]');
        return {
          title: document.title,
          cardCount: cards.length,
          cardVisible: cards.map((c) => vis(c)),
          bodyText: document.body.innerText || '',
          yingyuText: y ? (y.innerText || '') : '',
        };
      })()`);
      reporter.check('step4 document.title 含「六科限时模考统一入口」', s4.title.includes('六科限时模考统一入口'), { title: s4.title });
      reporter.check('step4 DOM 卡数 = 6', s4.cardCount === 6, { got: s4.cardCount });
      for (const s of SUBJECTS) {
        reporter.check(`step4 六科名齐全：${s.subject}`, norm(s4.bodyText).includes(s.subject), {});
      }
      for (const s of SUBJECTS) {
        const idx = SUBJECTS.indexOf(s);
        reporter.check(`step4 第 ${idx + 1} 张卡（${s.subject}）可见`, s4.cardVisible[idx] === true, { visible: s4.cardVisible[idx] });
      }
      const yyNorm = norm(s4.yingyuText);
      for (const str of ENGLISH_CARD_STRINGS) {
        reporter.check(`step4 英语卡含「${str}」`, yyNorm.includes(norm(str)), { yingyuText: s4.yingyuText.slice(0, 700) });
      }
      // 入口页 error 闸门（step4 期间累计；导航前为 about:blank）
      reporter.check('step4 入口 pageerror = 0', runtime.pageErrors.length === 0, runtime.pageErrors.slice(0, 5));
      reporter.check('step4 入口 console.error = 0（favicon 已过滤）', runtime.consoleErrors.length === 0, runtime.consoleErrors.slice(0, 5));

      const shot1 = await screenshot('edge-entry.png');
      reporter.check('step4 截图 edge-entry.png 已生成且非空（>10KB）', shot1.bytes > 10000, shot1);

      // 卡片区截图：滚动到 #subject-grid 顶部后视口截图
      await evalJS(`(() => { const g = document.getElementById('subject-grid'); if (g) g.scrollIntoView({ block: 'start' }); window.scrollBy(0, -10); return true; })()`);
      await sleep(350);
      const shotCards = await screenshot('edge-entry-cards.png');
      reporter.check('step4 截图 edge-entry-cards.png 已生成且非空（>10KB）', shotCards.bytes > 10000, shotCards);
      await evalJS('window.scrollTo(0,0); true');
      await sleep(200);
    } catch (e) { reporter.stepError(e); }

    // ===================================================================
    // step5 逐卡点击导航 6/6（运行态）+ history.back + 英语目标页截图
    // ===================================================================
    reporter.begin(5, '逐卡点击 a.enter-link：目标目录 / title 关键字 / 0 pageerror / history.back 回入口');
    for (const s of SUBJECTS) {
      const tag = `step5 ${s.subject}(${s.key})`;
      const errBeforeP = runtime.pageErrors.length;
      const errBeforeC = runtime.consoleErrors.length;
      let targetTitle = '';
      try {
        const clickRes = await evalJS(`(() => {
          const a = document.querySelector(${JSON.stringify(`a.enter-link[data-subject="${s.key}"]`)});
          if (!a) return 'missing';
          a.scrollIntoView({ block: 'center' });
          a.click();
          return true;
        })()`);
        reporter.check(`${tag} 点击 a.enter-link 成功`, clickRes === true, { clickRes });
        if (clickRes === true) {
          const t0 = Date.now();
          let matched = false;
          while (Date.now() - t0 < 10000) {
            const p = await currentPathname().catch(() => '');
            if (pathMatchesDir(p, s.dir)) { matched = true; break; }
            await attachIfNewTarget(s.dir).catch(() => {});
            const p2 = await currentPathname().catch(() => '');
            if (pathMatchesDir(p2, s.dir)) { matched = true; break; }
            await sleep(120);
          }
          const curHref = await evalJS('location.href').catch(() => null);
          reporter.check(`${tag} location.pathname 以目标目录 ${s.dir} 结尾（或目标 file URL）`, matched, { pathname: await currentPathname().catch(() => null), href: curHref });
          if (matched) {
            await waitFor('document.readyState === "complete" && document.title && document.title.length > 0', 10000, `${s.subject}目标页加载`).catch(() => {});
            await sleep(500);
            targetTitle = await evalJS('document.title').catch(() => '');
            reporter.check(`${tag} 新页面 document.title 非空`, typeof targetTitle === 'string' && targetTitle.trim().length > 0, { title: targetTitle });
            reporter.check(`${tag} 新页面 title 含科名关键字「${s.keyword}」`, String(targetTitle || '').includes(s.keyword), { title: targetTitle });
            const newPageErrors = runtime.pageErrors.slice(errBeforeP);
            reporter.check(`${tag} 目标页 pageerror = 0`, newPageErrors.length === 0, newPageErrors.slice(0, 5));
            runtime.navs.push({ key: s.key, dir: s.dir, title: targetTitle, pageErrors: newPageErrors.length, consoleErrors: runtime.consoleErrors.length - errBeforeC });

            if (s.key === 'yingyu') {
              const shotYy = await screenshot('edge-after-nav-yingyu.png');
              reporter.check('step5 截图 edge-after-nav-yingyu.png（英语目标页）已生成且非空（>10KB）', shotYy.bytes > 10000, shotYy);
            }

            // history.back() 回入口
            await evalJS('history.back()').catch(() => {});
            await waitFor(`document.querySelectorAll('section.subject-card').length === 6`, 10000, 'history.back 回入口六卡').catch(async () => {
              // 兜底：若 bfcache 恢复慢，再轮询一次 location
              await sleep(800);
            });
            await sleep(300);
            const backCards = await evalJS(`document.querySelectorAll('section.subject-card').length`).catch(() => 0);
            const backPath = await currentPathname().catch(() => '');
            const backDecoded = decodeURIComponent(backPath);
            const entryDecoded = path.resolve(index).replace(/\\/g, '/');
            const pathIsEntry = backDecoded.replace(/^\/([A-Za-z]:)/, '$1').replace(/\\/g, '/') === entryDecoded ||
              backDecoded.endsWith('/' + path.basename(path.dirname(index)) + '/index.html');
            reporter.check(`${tag} history.back() 后回到入口（section.subject-card 重新出现 = 6，且 URL 为入口 index.html）`,
              backCards === 6 && pathIsEntry, { backCards, backPath: backDecoded, entry: entryDecoded });
          } else {
            // 导航未成功时恢复入口，避免后续卡片因页面已离开而级联 missing（失败断言已记录，不放宽）
            try { await evalJS('history.back()').catch(() => {}); } catch (e) {}
            await sleep(600);
            const stillCards = await evalJS(`document.querySelectorAll('section.subject-card').length`).catch(() => 0);
            if (stillCards !== 6) {
              await send('Page.navigate', { url: indexUrl }).catch(() => {});
              await waitFor(`document.querySelectorAll('section.subject-card').length === 6`, 15000, '失败恢复：重回入口').catch(() => {});
              await sleep(300);
            }
          }
        }
      } catch (e) {
        reporter.stepError(e);
      }
    }

    // ===================================================================
    // step6 无外链运行态（回到入口后）
    // ===================================================================
    reporter.begin(6, '无外链运行态：外链元素计数 + performance resource 条目');
    try {
      // 确保停在入口
      const onEntry = await evalJS(`document.querySelectorAll('section.subject-card').length === 6`).catch(() => false);
      if (!onEntry) {
        await send('Page.navigate', { url: indexUrl });
        await waitFor(`document.querySelectorAll('section.subject-card').length === 6`, 15000, 'step6 重回入口');
        await sleep(300);
      }
      const s6 = await evalJS(`(() => {
        const cnt = (sel) => document.querySelectorAll(sel).length;
        const resources = performance.getEntriesByType('resource').map((r) => r.name);
        return {
          a: cnt('a[href^="http"]'),
          link: cnt('link[href^="http"]'),
          script: cnt('script[src^="http"]'),
          img: cnt('img[src^="http"]'),
          httpResources: resources.filter((u) => /^https?:/.test(u)),
          resourceCount: resources.length,
        };
      })()`);
      reporter.check('step6 a[href^="http"] = 0', s6.a === 0, { got: s6.a });
      reporter.check('step6 link[href^="http"] = 0', s6.link === 0, { got: s6.link });
      reporter.check('step6 script[src^="http"] = 0', s6.script === 0, { got: s6.script });
      reporter.check('step6 img[src^="http"] = 0', s6.img === 0, { got: s6.img });
      reporter.check('step6 performance resource 中 https?: 条目 = 0', s6.httpResources.length === 0, { httpResources: s6.httpResources.slice(0, 5), resourceCount: s6.resourceCount });
    } catch (e) { reporter.stepError(e); }

    // ===================================================================
    // step7 与 manifest 一致（6 卡 × 6 字段 = 36 项）+ manifest 对 SPEC §1 固定表
    // ===================================================================
    reporter.begin(7, '六卡文本 36 项与 entry-manifest 一致；manifest 对 SPEC §1 固定表');
    try {
      const facts = await evalJS(`(() => {
        const norm = (s) => String(s == null ? '' : s).replace(/\\s+/g, '');
        return Array.from(document.querySelectorAll('section.subject-card[data-subject]')).map((c) => {
          const out = { key: c.getAttribute('data-subject'), facts: {}, verifyText: '' };
          const dts = c.querySelectorAll('dl.card-facts dt');
          if (dts.length) {
            dts.forEach((dt) => {
              const dd = dt.nextElementSibling;
              if (dd) out.facts[norm(dt.textContent)] = norm(dd.textContent);
            });
          }
          if (!Object.keys(out.facts).length) {
            // 兜底：行结构（label 与 value 在同一行/相邻 div）
            c.querySelectorAll('dl.card-facts > div, .card-facts .fact-row, .card-facts > *').forEach((row) => {
              const t = norm(row.textContent);
              const labels = ['题量', '总分', '时长', '自动判分', '自评', '回炉规则'];
              for (const lb of labels) {
                if (t.startsWith(lb) && !out.facts[lb]) out.facts[lb] = t.slice(lb.length);
              }
            });
          }
          const v = c.querySelector('.card-verify');
          out.verifyText = v ? norm(v.textContent) : norm(c.textContent).match(/verifyPASS\\d+\\/\\d+/)?.[0] || '';
          out.cardText = norm(c.innerText || c.textContent || '');
          return out;
        });
      })()`);

      const labelValue = (f, ...keys) => {
        for (const k of Object.keys(f.facts || {})) {
          if (keys.some((x) => k.includes(x))) return f.facts[k];
        }
        return null;
      };

      for (const s of SUBJECTS) {
        const f = facts.find((x) => x.key === s.key);
        const mCard = manifest && Array.isArray(manifest.cards) ? manifest.cards.find((c) => c.key === s.key) : null;
        const tag = `step7 ${s.subject}(${s.key})`;
        if (!f) {
          reporter.check(`${tag} 卡片 DOM 存在`, false, {});
          continue;
        }
        // ---- 7a 卡面文本 vs manifest（6 项 ×6 = 36） ----
        if (!mCard) {
          for (const field of ['题量', '总分', '时长', '自动判分', '自评', 'verify']) {
            reporter.check(`${tag} 卡面${field} 与 manifest 一致（manifest 缺失）`, false, {});
          }
        } else {
          const qv = labelValue(f, '题量');
          const sv = labelValue(f, '总分');
          const dv = labelValue(f, '时长');
          const av = labelValue(f, '自动');
          const selfv = labelValue(f, '自评');
          const expected = {
            题量: `${mCard.questions}题`,
            总分: `${mCard.totalScore}分`,
            时长: `${mCard.durationMinutes}分钟`,
            自动判分: `${mCard.autoCount}题${mCard.autoScore}分`,
            自评: `${mCard.selfCount}题${mCard.selfScore}分`,
          };
          reporter.check(`${tag} 题量一致（${expected.题量}）`, !!qv && qv.includes(expected.题量), { dom: qv, manifest: expected.题量, facts: f.facts });
          reporter.check(`${tag} 总分一致（${expected.总分}）`, !!sv && sv.includes(expected.总分), { dom: sv, manifest: expected.总分 });
          reporter.check(`${tag} 时长一致（${expected.时长}）`, !!dv && dv.includes(expected.时长), { dom: dv, manifest: expected.时长 });
          reporter.check(`${tag} 自动判分一致（${expected.自动判分}）`, !!av && av.includes(expected.自动判分), { dom: av, manifest: expected.自动判分 });
          reporter.check(`${tag} 自评一致（${expected.自评}）`, !!selfv && selfv.includes(expected.自评), { dom: selfv, manifest: expected.自评 });
          const verifyExpect = `PASS${mCard.verify.pass}/${mCard.verify.total}`;
          reporter.check(`${tag} verify 一致（${verifyExpect}）`,
            f.verifyText.includes(verifyExpect) && /PASS/i.test(f.verifyText), { dom: f.verifyText, manifest: verifyExpect });
        }

        // ---- 7b manifest vs SPEC §1 固定表（防止清单本身编错；6 项 ×6 = 36） ----
        if (mCard) {
          const specChecks = [
            ['questions', s.questions, mCard.questions],
            ['totalScore', s.totalScore, mCard.totalScore],
            ['durationMinutes', s.durationMinutes, mCard.durationMinutes],
            ['auto', `${s.autoCount}题${s.autoScore}分`, `${mCard.autoCount}题${mCard.autoScore}分`],
            ['self', `${s.selfCount}题${s.selfScore}分`, `${mCard.selfCount}题${mCard.selfScore}分`],
            ['verify', `${s.pass}/${s.total}`, `${mCard.verify.pass}/${mCard.verify.total}`],
          ];
          for (const [field, expect, actual] of specChecks) {
            reporter.check(`${tag} manifest.${field} = SPEC §1 固定值 ${expect}`, String(actual) === String(expect), { actual, expect });
          }
        }
      }

      // 合计块与 manifest totals 一致（附加一致性，不计入 36 项）
      if (manifest && manifest.totals) {
        reporter.check('step7 manifest.totals.questions = 144', Number(manifest.totals.questions) === 144, manifest.totals);
        reporter.check('step7 manifest.totals.assertions = 845', Number(manifest.totals.assertions) === 845, manifest.totals);
        reporter.check('step7 manifest.totals.assertionsWithV39 = 932', Number(manifest.totals.assertionsWithV39) === 932, manifest.totals);
      }
    } catch (e) { reporter.stepError(e); }

    // ===================================================================
    // step8 报告与截图（结构自检在 finish() 写盘前后统一执行）
    // ===================================================================
    reporter.begin(8, 'verify-report.json 字段 / 截图 ≥3 / env / errors / checkedAt / 末行格式');
  } catch (e) {
    reporter.stepError(e);
  } finally {
    if (cdp) cdp.close();
    if (launched) {
      try { launched.proc.kill(); } catch (e) {}
      try { fs.rmSync(launched.userDir, { recursive: true, force: true }); } catch (e) {}
    }
  }

  process.exit(finish());
}

// ---------------- --smoke：仅验证 CDP 驱动与截图（不跑断言） ----------------
async function smoke() {
  const { index } = resolveTarget();
  const edgePath = findEdge();
  if (!index || !edgePath) {
    console.error('SMOKE 缺少 index 或 Edge', { index, edgePath });
    process.exit(2);
  }
  const { proc, userDir, wsUrl } = await launchEdge(edgePath);
  const cdp = new CDP(wsUrl);
  await cdp.connect();
  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    const send = (m, p) => cdp.send(m, p, sessionId);
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 980, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: pathToFileURL(index).href });
    await sleep(2500);
    const v = await send('Runtime.evaluate', {
      expression: `({title:document.title,cards:document.querySelectorAll('section.subject-card').length,links:document.querySelectorAll('a.enter-link').length})`,
      returnByValue: true,
    });
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const out = path.join(DRAFT_ROOT, 'reports', 'smoke.png');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
    console.log('SMOKE OK', JSON.stringify(v.result.value), out);
  } finally {
    cdp.close();
    try { proc.kill(); } catch (e) {}
    try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
  }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  if (SMOKE) smoke().catch((e) => { console.error('SMOKE FAIL', e); process.exit(1); });
  else main().catch((e) => { console.error(TOKEN + ' FATAL', e); process.exit(1); });
}
