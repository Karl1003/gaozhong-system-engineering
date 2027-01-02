// =====================================================================
// v45 · 英语 2026 非听力裁剪卷（HB-003）限时模考闭环 · verify.mjs
// 第79棒 A 线验收脚本草案（子智能体 v45-验收草案）
// 契约：隔离试跑/v45-英语2026非听力限时模考闭环/SPEC.md
//   §4 DOM 契约 / §4.1 静态计数表 / §5 验收 8 步固定样例 + 6 截图 + 0 error
// 用法：
//   node verify.mjs [PKG_DIR_OR_INDEX.html] [--smoke]
//   环境变量：
//     VERIFY_TARGET  显式指定 index.html 绝对路径或包目录（最高优先）
//     P209_EDGE      Edge 可执行文件路径（否则按候选列表探测）
// 定位 index.html（未显式指定时，相对本脚本所在目录）：
//   1) ../index.html        （集成布局：隔离试跑/v45.../scripts/ → 包根）
//   2) ../dist/index.html   （dist 布局）
//   3) 开发态草案：../../v45-构建草案/dist/index.html、../../v45-构建草案/index.html
// 产物（写入 index.html 所在包的 reports/；找不到包时写本草案 reports/）：
//   reports/verify-report.json
//   reports/edge-entry.png / edge-exam-q44.png / edge-result.png /
//   edge-retest-partial.png / edge-selfscore.png / edge-after-reset.png
// 末行：P209_V45_YINGYU_EXAM_VERIFY PASS <pass>/<total>
//       失败：P209_V45_YINGYU_EXAM_VERIFY FAIL <pass>/<total>
// 纪律：只读 DOM / 属性 / localStorage / document.title；不读页面内部 JS 变量；
//       不联网；不跑 git；不修改被测包任何文件（截图与报告除外）。
// 说明：本脚本严格按 SPEC 断言，不放宽、不改契约。SPEC 内部冲突/表述风险见
//       同目录上级《验收说明.md》「疑似 SPEC 错误/歧义」一节，由主对话裁决。
// =====================================================================

import { spawn, spawnSync } from 'node:child_process';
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
const TOKEN = 'P209_V45_YINGYU_EXAM_VERIFY';
const VERSION = 'v45-yingyu2026-exam-v1';
const STORAGE_KEY = 'p209-v45-yingyu2026-exam-v1';
const VIEWPORT = { width: 1280, height: 980 };
const DURATION_MIN = 100;
const TOTAL_SCORE = 120;
const OBJECTIVE_FULL = 65;
const SUBJECTIVE_FULL = 55;

// step3 固定作答脚本（null = 不选；与 SPEC §5 step3 逐题一致）
const SCRIPTED_ANSWERS = {
  // 阅读第一节 Q21—Q35（Q25 留空）
  21: 'B', 22: 'A', 23: 'B', 24: 'A', 25: null, 26: 'C', 27: 'B', 28: 'C',
  29: 'C', 30: 'B', 31: 'A', 32: 'B', 33: 'A', 34: 'D', 35: 'D',
  // 七选五 Q36—Q40（全对）
  36: 'C', 37: 'F', 38: 'A', 39: 'D', 40: 'B',
  // 完形 Q41—Q55（Q44 错选 A，正解 C）
  41: 'C', 42: 'A', 43: 'B', 44: 'A', 45: 'A', 46: 'D', 47: 'B', 48: 'C',
  49: 'A', 50: 'D', 51: 'A', 52: 'B', 53: 'D', 54: 'C', 55: 'B',
};
const Q56_TEXT = 'to be held';
const Q66_TEXT = 'Dear Chris, I am writing to tell you about my school life and the upcoming English speech contest.';

// step7 自评固定值（Q56 先 1.5 再做 99 违规夹取；Q67=0）
const SELF_SCORES = {
  56: '1.5', 57: '1.5', 58: '1.5', 59: '1', 60: '0',
  61: '1.5', 62: '0', 63: '1.5', 64: '0', 65: '0',
  66: '12', 67: '0',
};
const GRAMMAR_SUBTOTAL = '8.5/15';
const WRITING_SUBTOTAL = '12/40';
const SELF_TOTAL = '20.5/55';
const FINAL_TOTAL = '79.5/120';

const REQUIRED_SCREENSHOTS = [
  'edge-entry.png',
  'edge-exam-q44.png',
  'edge-result.png',
  'edge-retest-partial.png',
  'edge-selfscore.png',
  'edge-after-reset.png',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s == null ? '' : s).replace(/\s+/g, '');
const secOf = (s) => {
  const m = String(s || '').match(/(\d+):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

// ---------------- 目标定位 ----------------
function resolveTarget() {
  const explicit = process.env.VERIFY_TARGET || positional[0] || null;
  const candidates = [];
  if (explicit) {
    const p = path.resolve(explicit);
    candidates.push(fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p);
  }
  candidates.push(
    path.join(HERE, '..', 'index.html'),
    path.join(HERE, '..', 'dist', 'index.html'),
    // 开发态：本草案 scripts/ → subagents/v45-构建草案/dist/index.html
    path.join(HERE, '..', '..', 'v45-构建草案', 'dist', 'index.html'),
    path.join(HERE, '..', '..', 'v45-构建草案', 'index.html'),
  );
  const index = candidates.find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
  return { index: index || null, tried: candidates };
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
  // PATH 探测
  for (const cmd of ['msedge', 'microsoft-edge', 'microsoft-edge-stable']) {
    const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [cmd], { encoding: 'utf8' });
    if (r.status === 0 && r.stdout.trim()) return r.stdout.split(/\r?\n/)[0].trim();
  }
  return null;
}

// 六块小计在 Node 侧解析（避免在 evalJS 字符串里构造 RegExp 的双重转义问题）。
// 实测结果页块标签形如：R1 · 阅读理解·第一节（21—35） 32.5/37.5；W1 · 应用文写作（66—66） 12/15。
function parseResultBlocks(raw) {
  const compact = String(raw || '').replace(/\s+/g, '');
  const pick = (labelRe, max) => {
    const m = compact.match(new RegExp(labelRe.source + '[\\s\\S]{0,160}?(\\d+(?:\\.\\d+)?)\\s*\\/\\s*' + max));
    return m ? `${m[1]}/${max}` : null;
  };
  return {
    R1: pick(/R1[·•]?/, '37.5'),
    R2: pick(/R2[·•]?/, '12.5'),
    C: pick(/C[·•]完形/, '15'),
    F: pick(/F[·•]语法填空/, '15'),
    W1: pick(/W1[·•]应用文/, '15'),
    W2: pick(/W2[·•]读后续写/, '25'),
  };
}

// ---------------- 报告收集（8 步；每步 pass/total/failures） ----------------
function createReporter() {
  const steps = [];
  let cur = null;
  const startedAt = new Date().toISOString();

  function begin(step, name) {
    cur = { step, name, pass: 0, total: 0, failures: [], observations: [] };
    steps.push(cur);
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
      name: `【步骤异常】${String(e && e.message || e)}`,
      observed: safe(String(e && e.stack || e).slice(0, 1200)),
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
    return steps.reduce((a, s) => ({ pass: a.pass + s.pass, total: a.total + s.total }), { pass: 0, total: 0 });
  }
  return { steps, startedAt, begin, check, observe, stepError, totals };
}

// ---------------- CDP 驱动（沿用 v43/v44：随机端口、无头、1280×980、file://） ----------------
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
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v45-cdp-'));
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
  // 集成布局：index 在本草案根（=包根）内 → 产物写 <pkg>/reports（SPEC 要求）。
  // 开发试跑外部构建（如 subagents/v45-构建草案/dist）→ 只写本草案 reports/trial-*，不污染构建目录。
  const relToDraft = index ? path.relative(DRAFT_ROOT, index) : '';
  const insideDraft = !!index && !relToDraft.startsWith('..') && !path.isAbsolute(relToDraft);
  let reportDir;
  let artifactRelPrefix = 'reports';
  if (!index) {
    reportDir = path.join(DRAFT_ROOT, 'reports');
  } else if (insideDraft) {
    reportDir = path.join(pkgDir, 'reports');
  } else {
    const seg = pkgDir.split(path.sep).reverse().find((s) => /^v\d+/.test(s)) || path.basename(pkgDir);
    reportDir = path.join(DRAFT_ROOT, 'reports', 'trial-' + seg.replace(/[^\w一-龥-]/g, '_'));
    artifactRelPrefix = path.relative(DRAFT_ROOT, reportDir).split(path.sep).join('/');
  }
  const reportPath = path.join(reportDir, 'verify-report.json');
  const screenshotDir = reportDir;
  fs.mkdirSync(reportDir, { recursive: true });

  const baseReport = {
    token: TOKEN,
    schema: 'p209/exam-verify-report/v1',
    version: VERSION,
    verdict: 'FAIL',
    pass: 0,
    total: 0,
    steps: reporter.steps,
    screenshots: [],
    env: { edgeVersion: null, viewport: VIEWPORT },
    errors: { pageerrors: [], consoleErrors: [] },
    startedAt: reporter.startedAt,
    finishedAt: null,
    pkg: pkgDir,
    index,
    storageKey: STORAGE_KEY,
  };

  if (!index) {
    baseReport.finishedAt = new Date().toISOString();
    baseReport.errors.pageerrors.push('未找到 index.html（候选：' + tried.join(' | ') + '）');
    fs.writeFileSync(reportPath, JSON.stringify(baseReport, null, 2) + '\n', 'utf8');
    console.error(`${TOKEN} FAIL 0/0 未找到被测 index.html；候选：\n` + tried.join('\n'));
    process.exit(2);
  }

  const edgePath = findEdge();
  if (!edgePath) {
    baseReport.finishedAt = new Date().toISOString();
    baseReport.errors.pageerrors.push('未找到 Edge（设置 P209_EDGE 或检查候选路径）');
    fs.writeFileSync(reportPath, JSON.stringify(baseReport, null, 2) + '\n', 'utf8');
    console.error(`${TOKEN} FAIL 0/0 未找到 Edge`);
    process.exit(2);
  }

  const indexUrl = pathToFileURL(index).href;
  const runtime = { screenshots: [], pageErrors: [], consoleErrors: [] };
  let browser = null;
  let launched = null;
  let cdp = null;

  function finish(verdict) {
    const t = reporter.totals();
    baseReport.verdict = verdict;
    baseReport.pass = t.pass;
    baseReport.total = t.total;
    baseReport.steps = reporter.steps;
    baseReport.screenshots = runtime.screenshots;
    baseReport.env.edgeVersion = browser;
    baseReport.errors = {
      pageerrors: [...new Set(runtime.pageErrors)],
      consoleErrors: [...new Set(runtime.consoleErrors)],
    };
    baseReport.finishedAt = new Date().toISOString();
    fs.writeFileSync(reportPath, JSON.stringify(baseReport, null, 2) + '\n', 'utf8');
    const line = `${TOKEN} ${verdict} ${t.pass}/${t.total}`;
    console.log(line);
    for (const s of reporter.steps) {
      console.log(`  step${s.step} ${s.name}: ${s.pass}/${s.total}` + (s.failures.length ? `  FAIL×${s.failures.length}` : ''));
      for (const f of s.failures.slice(0, 12)) console.log('    - ' + f.name + ' observed=' + JSON.stringify(f.observed).slice(0, 300));
    }
    console.log('report:', reportPath);
    return verdict === 'PASS' ? 0 : 1;
  }

  try {
    launched = await launchEdge(edgePath);
    cdp = new CDP(launched.wsUrl);
    await cdp.connect();
    try { browser = (await cdp.send('Browser.getVersion')).product; } catch (e) {}
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params) => cdp.send(method, params, sessionId);
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: VIEWPORT.width, height: VIEWPORT.height, deviceScaleFactor: 1, mobile: false,
    });
    runtime.nativeDialogs = [];
    cdp.onEvent = (ev) => {
      if (ev.method === 'Runtime.exceptionThrown') {
        const d = ev.params.exceptionDetails;
        runtime.pageErrors.push((d.text || 'exception') + ' ' + (d.exception && d.exception.description || ''));
      }
      if (ev.method === 'Runtime.consoleAPICalled' && ev.params.type === 'error') {
        const txt = (ev.params.args || []).map((a) => a.value != null ? String(a.value) : (a.description || '')).join(' ');
        if (!/favicon/i.test(txt)) runtime.consoleErrors.push(txt);
      }
      if (ev.method === 'Log.entryAdded' && ev.params.entry && ev.params.entry.level === 'error') {
        const txt = ev.params.entry.text || '';
        if (!/favicon/i.test(txt)) runtime.consoleErrors.push(txt);
      }
      if (ev.method === 'Page.javascriptDialogOpening') {
        runtime.nativeDialogs.push({ type: ev.params.type, message: ev.params.message || '' });
        // 原生 confirm/alert 兜底：默认接受（自定义模态才是 SPEC 主路径；原生仅防卡死）
        send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
      }
    };

    // 每次求值都幂等预置页面小工具：刷新/上下文重建后也不丢（不依赖一次性注入）
    const PRELUDE = `window.__norm = (s) => String(s == null ? '' : s).replace(/\\s+/g, '');
      window.__vis = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
      window.__visFirst = (sel) => { const els = Array.from(document.querySelectorAll(sel)); return els.find((e) => window.__vis(e)) || null; };
      true;`;
    async function evalJS(expression) {
      const res = await send('Runtime.evaluate', { expression: PRELUDE + '\n;' + expression, awaitPromise: true, returnByValue: true });
      if (res.exceptionDetails) {
        throw new Error('页面脚本异常：' + (res.exceptionDetails.exception && res.exceptionDetails.exception.description || res.exceptionDetails.text));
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
    async function click(selector, label) {
      const ok = await evalJS(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return 'missing';
        if (el.disabled) return 'disabled';
        el.scrollIntoView({ block: 'center' });
        el.click();
        return true;
      })()`);
      if (ok !== true) throw new Error('点击失败 ' + (label || selector) + '：' + JSON.stringify(ok));
      await sleep(120);
    }
    async function clickButton(patternSource, rootSelector = null, label = '') {
      const res = await evalJS(`(() => {
        const re = new RegExp(${JSON.stringify(patternSource)});
        const vis = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
        let roots;
        if (${rootSelector ? 'true' : 'false'}) {
          roots = Array.from(document.querySelectorAll(${JSON.stringify(rootSelector)})).filter(vis);
          if (!roots.length) roots = [document];
        } else roots = [document];
        let b = null;
        for (const root of roots) {
          const btns = Array.from(root.querySelectorAll('button')).filter(vis);
          b = btns.find((x) => re.test(String(x.textContent || '').replace(/\\s+/g, '')));
          if (b) break;
        }
        if (!b) {
          const all = Array.from(document.querySelectorAll('button')).filter(vis).map((x) => String(x.textContent || '').replace(/\\s+/g, '').slice(0, 20));
          return { ok: false, reason: 'no-button', texts: all };
        }
        b.scrollIntoView({ block: 'center' });
        b.click();
        return { ok: true, text: String(b.textContent || '').replace(/\\s+/g, '').slice(0, 40) };
      })()`);
      if (!res || !res.ok) throw new Error('点击按钮失败 ' + (label || patternSource) + '：' + JSON.stringify(res));
      await sleep(140);
      return res;
    }
    async function setFormValue(selector, value) {
      return evalJS(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return 'missing';
        const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype
          : el.tagName === 'SELECT' ? window.HTMLSelectElement.prototype
          : window.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
        el.focus();
        setter.call(el, ${JSON.stringify(String(value))});
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        el.blur();
        return el.value;
      })()`);
    }
    async function storage() {
      const raw = await evalJS(`localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`);
      return raw ? JSON.parse(raw) : null;
    }
    async function visibleView() {
      return evalJS(`(() => {
        const ids = { entry: ['entry-view', 'view-entry'], exam: ['exam-view', 'view-exam'], result: ['result-view', 'view-result'] };
        const out = {};
        for (const [v, list] of Object.entries(ids)) {
          const el = list.map((id) => document.getElementById(id)).find(Boolean);
          if (!el) { out[v] = { exists: false, visible: false }; continue; }
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          out[v] = {
            exists: true,
            visible: !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && r.height > 0,
          };
        }
        const modal = document.getElementById('retest-modal');
        if (modal) {
          const r = modal.getBoundingClientRect(); const cs = getComputedStyle(modal);
          out.retestModal = { exists: true, visible: !modal.hidden && cs.display !== 'none' && r.height > 0 };
        }
        return out;
      })()`);
    }
    async function findVisibleModal() {
      return evalJS(`(() => {
        const vis = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
        const cands = Array.from(document.querySelectorAll('#submit-modal,#confirm-modal,#restart-modal,#reset-modal,#retest-modal,.modal,[role="dialog"]'));
        const m = cands.find(vis);
        if (!m) return null;
        const btns = Array.from(m.querySelectorAll('button')).filter(vis).map((b) => __norm(b.textContent));
        return {
          id: m.id || null,
          selector: m.id ? '#' + m.id : '.' + String(m.className || '').split(/\\s+/)[0],
          text: String(m.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 900),
          buttons: btns,
          // SPEC §4：取消回到作答；构建实际文案可为「取消」或「继续作答」（均为返回作答）
          hasCancel: btns.some((t) => /取消|继续作答|返回作答|再想想|放弃/.test(t)),
          hasConfirm: btns.some((t) => /确认|确定|仍要交卷|继续交卷|提交|重置|清空/.test(t)),
        };
      })()`);
    }
    async function waitForModalOrDialog(timeoutMs = 6000) {
      const t0 = Date.now();
      const dialogStart = runtime.nativeDialogs.length;
      while (Date.now() - t0 < timeoutMs) {
        const modal = await findVisibleModal();
        if (modal) return { kind: 'modal', modal };
        if (runtime.nativeDialogs.length > dialogStart) {
          return { kind: 'native', message: runtime.nativeDialogs[runtime.nativeDialogs.length - 1].message };
        }
        await sleep(120);
      }
      return { kind: 'none' };
    }
    async function retestClear(q) {
      return evalJS(`(() => {
        const it = document.querySelector('div.retest-item[data-q="${q}"]');
        if (!it) return { ok: false };
        let was = null;
        it.querySelectorAll('input[type=radio]').forEach((r) => {
          if (r.checked) { was = r.value; r.checked = false; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }
        });
        return { ok: true, was };
      })()`);
    }
    async function timerText() {
      return evalJS(`(() => {
        const sel = ['#exam-timer', '[data-timer]', '.timer', '.countdown'];
        for (const s of sel) { const el = document.querySelector(s); if (el && /\\d{1,2}:\\d{2}/.test(el.textContent || '')) return el.textContent.trim(); }
        const root = document.getElementById('exam-view') || document.getElementById('view-exam') || document.body;
        const m = String(root.innerText || '').match(/\\b\\d{2}:\\d{2}\\b/);
        return m ? m[0] : null;
      })()`);
    }
    async function progressText() {
      return evalJS(`(() => {
        const root = document.getElementById('exam-view') || document.getElementById('view-exam') || document.body;
        const norm = (s) => String(s || '').replace(/\\s+/g, '');
        const labeled = [];
        const all = [];
        const candidates = Array.from(root.querySelectorAll('#exam-progress,[data-progress],.progress,div,span,p'));
        for (const el of candidates) {
          const txt = el.textContent || '';
          if (!/\\d+\\s*\\/\\s*47/.test(txt)) continue;
          if (el.children.length > 3) continue;
          const compact = norm(txt);
          all.push(compact.slice(0, 60));
          const ctx = norm((el.parentElement && el.parentElement.textContent) || '') + compact;
          if (/已答|进度/.test(ctx)) labeled.push(compact.slice(0, 60));
        }
        const pick = labeled[0] || all[0] || null;
        return pick;
      })()`);
    }
    async function readResult() {
      return evalJS(`(() => {
        const root = ['#result-view', '#view-result'].map((s) => document.querySelector(s)).find(Boolean) || document.body;
        const raw = String(root.innerText || '');
        const ids = {};
        for (const id of ['res-objective', 'res-subjective', 'res-total', 'res-correct', 'res-status', 'res-review-line', 'review-summary']) {
          const el = document.getElementById(id);
          ids[id] = el ? el.textContent.replace(/\\s+/g, ' ').trim() : null;
        }
        const card = (q) => {
          const c = root.querySelector('div.result-card[data-q="' + q + '"]') || document.querySelector('div.result-card[data-q="' + q + '"]');
          if (!c) return null;
          return {
            mark: (c.querySelector('.mark') || {}).className || null,
            markText: (c.querySelector('.mark') || {}).textContent ? c.querySelector('.mark').textContent.trim() : null,
            text: c.textContent.replace(/\\s+/g, ' ').trim().slice(0, 500),
          };
        };
        return {
          raw,
          norm: raw.replace(/\\s+/g, ''),
          ids,
          q23: card(23), q25: card(25), q44: card(44),
          retestButton: (() => { const b = Array.from(root.querySelectorAll('button')).find((x) => /开始回炉复测/.test(String(x.textContent || '').replace(/\\s+/g, ''))); return b ? { text: b.textContent.trim(), visible: !b.hidden && b.getBoundingClientRect().height > 0, disabled: b.disabled } : null; })(),
          resetButton: (() => { const b = Array.from(root.querySelectorAll('button')).find((x) => /重置本次记录/.test(String(x.textContent || '').replace(/\\s+/g, ''))); return b ? { text: b.textContent.trim(), visible: !b.hidden && b.getBoundingClientRect().height > 0 } : null; })(),
        };
      })()`);
    }
    async function readRetest() {
      return evalJS(`(() => {
        const modal = document.getElementById('retest-modal');
        const items = Array.from(document.querySelectorAll('div.retest-item[data-q]'));
        const itemInfo = items.map((it) => {
          const q = it.getAttribute('data-q');
          const checked = it.querySelector('input[type=radio]:checked');
          const fb = it.querySelector('[class*="feedback"],[class*="tip"],[class*="msg"],[class*="hint"],[class*="result"]');
          const reason = it.querySelector('select.reason-select');
          const submit = Array.from(it.querySelectorAll('button')).find((b) => /提交/.test(b.textContent || ''));
          return {
            q,
            radios: it.querySelectorAll('input[type=radio]').length,
            checked: checked ? checked.value : null,
            feedback: fb ? fb.textContent.replace(/\\s+/g, ' ').trim() : '',
            itemText: it.textContent.replace(/\\s+/g, ' ').trim().slice(0, 500),
            hasReason: !!reason,
            reasonValue: reason ? reason.value : null,
            submitDisabled: submit ? submit.disabled : null,
            hasSubmit: !!submit,
          };
        });
        const modalFb = (() => { const el = modal && modal.querySelector('#retest-feedback,[class*="feedback"]'); return el ? el.textContent.replace(/\\s+/g, ' ').trim() : ''; })();
        return {
          modalVisible: modal ? !modal.hidden && getComputedStyle(modal).display !== 'none' : false,
          count: items.length,
          qs: items.map((i) => i.getAttribute('data-q')),
          items: itemInfo,
          modalText: modal ? modal.innerText.replace(/\\s+/g, ' ').trim().slice(0, 1200) : '',
          modalFeedback: modalFb,
        };
      })()`);
    }
    async function retestPick(q, letter) {
      return evalJS(`(() => {
        const it = document.querySelector('div.retest-item[data-q="${q}"]');
        let scope = it;
        let r = it && it.querySelector('input[type=radio][value="${letter}"]');
        if (!r) {
          scope = document.getElementById('retest-modal') || document;
          r = scope.querySelector('input[type=radio][value="${letter}"]');
        }
        if (!r) return { ok: false, reason: 'no-radio', scope: scope === document ? 'modal' : 'item' };
        r.scrollIntoView({ block: 'center' });
        r.click();
        return { ok: true, checked: r.checked, name: r.name };
      })()`);
    }
    async function retestSubmit(q) {
      return evalJS(`(() => {
        const it = document.querySelector('div.retest-item[data-q="${q}"]');
        let btn = null;
        if (it) btn = Array.from(it.querySelectorAll('button')).find((b) => /提交/.test(b.textContent || ''));
        if (!btn) btn = document.querySelector('#retest-submit') || Array.from(document.querySelectorAll('#retest-modal button')).find((b) => /提交/.test(b.textContent || ''));
        if (!btn) return { ok: false, reason: 'no-submit' };
        const disabled = btn.disabled;
        btn.scrollIntoView({ block: 'center' });
        btn.click();
        return { ok: true, disabled, text: btn.textContent.trim() };
      })()`);
    }
    async function selectValue(q) {
      return evalJS(`(() => { const el = document.querySelector('select.self-score[data-q="${q}"]'); return el ? el.value : null; })()`);
    }
    async function setSelectRaw(q, value) {
      // 严格按 SPEC：Q56 违规值测试用直接赋值 select.value="99"（不经过原生 setter）
      return evalJS(`(() => {
        const el = document.querySelector('select.self-score[data-q="${q}"]');
        if (!el) return 'missing';
        el.focus();
        el.value = ${JSON.stringify(String(value))};
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        el.blur();
        return el.value;
      })()`);
    }
    async function setSelectNative(q, value) {
      return setFormValue(`select.self-score[data-q="${q}"]`, value);
    }

    // 初始导航 + 清状态（__norm/__vis 由 evalJS PRELUDE 每次预置）
    await send('Page.navigate', { url: indexUrl });
    await waitFor(`document.readyState === 'complete' && document.querySelectorAll('section.q-card[data-q]').length === 47 && document.querySelectorAll('button.nav-item[data-q]').length === 47`, 20000, '入口加载（47 卡/47 导航）');
    await evalJS(`localStorage.removeItem(${JSON.stringify(STORAGE_KEY)}); true`);
    await send('Page.reload', { ignoreCache: true });
    await waitFor(`document.readyState === 'complete' && document.querySelectorAll('section.q-card[data-q]').length === 47 && document.querySelectorAll('button.nav-item[data-q]').length === 47`, 20000, '清状态后入口');
    await sleep(300);

    // ================= Step 1 入场静态 =================
    reporter.begin(1, '入场静态（SPEC §4.1 + §5 step1）');
    try {
      const s1 = await evalJS(`(() => {
        const q = (sel) => document.querySelectorAll(sel).length;
        const bannerEls = Array.from(document.querySelectorAll('header,[class*="banner" i],[class*="topbar" i],[class*="header" i]')).filter(__vis);
        const bannerText = bannerEls.map((e) => e.innerText).join('\\n');
        const entry = document.getElementById('entry-view') || document.getElementById('view-entry') || document.body;
        const entryText = entry.innerText || '';
        const katexNodes = document.querySelectorAll('.katex,.katex-display,span.katex').length;
        const katexScript = document.querySelectorAll('script[src*="katex" i],link[href*="katex" i]').length;
        const timer = (document.querySelector('#exam-timer,[data-timer],.timer') || {}).textContent || null;
        const visibleText = document.body.innerText || '';
        return {
          title: document.title,
          bannerText: bannerText.replace(/\\s+/g, ' ').trim().slice(0, 800),
          entryText: entryText.replace(/\\s+/g, ' ').trim().slice(0, 2000),
          counts: {
            sectionQCards: q('section.q-card[data-q]'),
            materialsAll: q('div.material[data-material]'),
            materialsExam: q('#exam-view div.material[data-material],#view-exam div.material[data-material]'),
            materialsResult: q('#result-view div.material[data-material],#view-result div.material[data-material]'),
            radios: q('input[type="radio"]'),
            checkboxes: q('input[type="checkbox"]'),
            textareas: q('textarea.answer-input'),
            selfScores: q('select.self-score'),
            reasonSelects: q('select.reason-select'),
            navItems: q('button.nav-item[data-q]'),
            figures: q('figure'),
            fignotes: q('.fignote'),
            katexNodes, katexScript,
            katexGlobal: (typeof window.katexRendered !== 'undefined') ? window.katexRendered : null,
            katexData: (document.documentElement.dataset && document.documentElement.dataset.katexRendered) || (document.body.dataset && document.body.dataset.katexRendered) || null,
          },
          timer: timer ? timer.trim() : null,
          badWords: ['undefined', 'NaN', '[object Object]'].filter((w) => visibleText.includes(w)),
          views: {
            entry: !!document.getElementById('entry-view') || !!document.getElementById('view-entry'),
            exam: !!document.getElementById('exam-view') || !!document.getElementById('view-exam'),
            result: !!document.getElementById('result-view') || !!document.getElementById('view-result'),
            modal: !!document.getElementById('retest-modal'),
          },
        };
      })()`);
      reporter.check('步1 title 含 2026 与 英语', /2026/.test(s1.title) && /英语/.test(s1.title), s1.title);
      const bn = norm(s1.bannerText);
      const en = norm(s1.entryText);
      reporter.check('步1 横幅含「120 分」', bn.includes('120分'), { banner: s1.bannerText });
      reporter.check('步1 横幅含「47 题」', bn.includes('47题'), { banner: s1.bannerText });
      reporter.check('步1 横幅含「回忆版」', bn.includes('回忆版'), { banner: s1.bannerText });
      reporter.check('步1 横幅含「非官方全卷」', bn.includes('非官方全卷'), { banner: s1.bannerText });
      // §4.1 明确要求横幅含「不含听力」字面；注意 §4 引用的横幅原文为「原卷听力30分无音频，已裁」，
      // 不含连续子串「不含听力」——若构建严格照 §4 文案，本条会 FAIL，属 SPEC 内部冲突，见验收说明。
      reporter.check('步1 横幅含「不含听力」字面（§4.1 五要素）', bn.includes('不含听力'), { banner: s1.bannerText });
      // §0 四句必须在入口写明（含「不含听力 30 分」）；入口整页兜底核验实质要求
      reporter.check('步1 入口文本含「不含听力 30 分」（§0 四句）', en.includes('不含听力30分') || en.includes('不含听力') && en.includes('30分'), { entryHead: s1.entryText.slice(0, 600) });
      const c = s1.counts;
      reporter.check('步1 section.q-card[data-q] = 47', c.sectionQCards === 47, c.sectionQCards);
      // §4.1 静态计数表：作答区45 + 结果区45 = 全文档90
      reporter.check('步1 div.material[data-material] 全文档 = 90（§4.1：作答45+结果45）', c.materialsAll === 90, { all: c.materialsAll, exam: c.materialsExam, result: c.materialsResult });
      // §5 step1 写「div.material 45」；按 §4.1 其对应作答区计数，单独严格断言
      reporter.check('步1 作答区 div.material = 45（§5 step1 / §4.1 作答区）', c.materialsExam === 45, { exam: c.materialsExam, all: c.materialsAll });
      reporter.check('步1 input[type=radio] = 155（60+35+60）', c.radios === 155, c.radios);
      reporter.check('步1 input[type=checkbox] = 0', c.checkboxes === 0, c.checkboxes);
      reporter.check('步1 textarea.answer-input = 12', c.textareas === 12, c.textareas);
      reporter.check('步1 select.self-score = 12', c.selfScores === 12, c.selfScores);
      reporter.check('步1 select.reason-select = 35', c.reasonSelects === 35, c.reasonSelects);
      reporter.check('步1 button.nav-item[data-q] = 47', c.navItems === 47, c.navItems);
      reporter.check('步1 figure = 0', c.figures === 0, c.figures);
      reporter.check('步1 .fignote = 0', c.fignotes === 0, c.fignotes);
      const katexMarkerOk = c.katexGlobal === null || c.katexGlobal === 0;
      const katexDataOk = c.katexData === null || c.katexData === '0' || c.katexData === 'false';
      reporter.check('步1 katexRendered = 0（无 .katex 节点/资源；全局或 data 标记若暴露须为 0）',
        c.katexNodes === 0 && c.katexScript === 0 && katexMarkerOk && katexDataOk, c);
      reporter.check('步1 总时显示 100:00', norm(s1.timer) === '100:00', s1.timer);
      reporter.check('步1 可见文本无 undefined / NaN / [object Object]', s1.badWords.length === 0, s1.badWords);
      reporter.check('步1 四区元素齐全（entry/exam/result/retest-modal）',
        s1.views.entry && s1.views.exam && s1.views.result && s1.views.modal, s1.views);
      reporter.observe('步1 入口文本前 800 字', s1.entryText.slice(0, 800));
      const shot = await screenshot('edge-entry.png');
      reporter.check('步1 截图 edge-entry.png 已生成且非空', shot.bytes > 10000, shot);
    } catch (e) { reporter.stepError(e); }

    // ================= Step 2 开始模考 =================
    reporter.begin(2, '开始模考（计时启动 / 进度 0/47）');
    try {
      const before = await timerText();
      await clickButton('开始模考', null, '开始模考');
      await waitFor(`__vis(document.getElementById('exam-view')||document.getElementById('view-exam'))`, 8000, '进入作答视图');
      await sleep(1300);
      let timerAfter = await timerText();
      if (norm(timerAfter) !== '99:59' && norm(timerAfter) !== '100:00') {
        const t0 = Date.now();
        while (Date.now() - t0 < 2500) {
          timerAfter = await timerText();
          if (norm(timerAfter) === '99:59' || norm(timerAfter) === '100:00') break;
          await sleep(100);
        }
      }
      const views = await visibleView();
      const progress = await progressText();
      reporter.check('步2 作答视图可见', views.exam && views.exam.visible, views);
      reporter.check('步2 计时 100:00 起，≤1s 内为 99:59 或 100:00',
        norm(timerAfter) === '99:59' || norm(timerAfter) === '100:00', { before, after: timerAfter });
      reporter.check('步2 进度 0/47', norm(progress).includes('0/47'), progress);
      // §4 横幅在作答页固定可见
      const bannerExam = await evalJS(`(() => { const e = Array.from(document.querySelectorAll('header,[class*="banner" i],[class*="topbar" i]')).find(__vis); return e ? __norm(e.innerText) : ''; })()`);
      reporter.check('步2 作答页横幅含 120分/47题/回忆版/非官方全卷',
        ['120分', '47题', '回忆版', '非官方全卷'].every((k) => bannerExam.includes(k)), bannerExam.slice(0, 300));
    } catch (e) { reporter.stepError(e); }

    // ================= Step 3 作答（客观 + 文本） =================
    reporter.begin(3, '作答与进度（固定样例 36/47 + Q44 导航）');
    try {
      // 客观题逐题选择（Q25 跳过）
      for (const [qStr, letter] of Object.entries(SCRIPTED_ANSWERS)) {
        const q = Number(qStr);
        if (letter === null) continue;
        const sel = `section.q-card[data-q="${q}"] input[type="radio"][value="${letter}"]`;
        const ok = await evalJS(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return 'missing'; el.scrollIntoView({block:'center'}); el.click(); return el.checked; })()`);
        if (ok !== true) throw new Error(`Q${q}=${letter} 选择失败：${JSON.stringify(ok)}`);
        await sleep(25);
      }
      await setFormValue('textarea.answer-input[data-q="56"]', Q56_TEXT);
      await setFormValue('textarea.answer-input[data-q="66"]', Q66_TEXT);
      await sleep(250);

      const answerState = await evalJS(`(() => {
        const mismatches = [];
        const picked = {};
        for (let q = 21; q <= 55; q++) {
          const card = document.querySelector('section.q-card[data-q="' + q + '"]');
          const ck = card && card.querySelector('input[type=radio]:checked');
          picked[q] = ck ? ck.value : null;
        }
        return {
          picked,
          q56: (document.querySelector('textarea.answer-input[data-q="56"]') || {}).value || '',
          q66: (document.querySelector('textarea.answer-input[data-q="66"]') || {}).value || '',
        };
      })()`);
      const mismatches = [];
      for (const [qStr, exp] of Object.entries(SCRIPTED_ANSWERS)) {
        const q = Number(qStr);
        const got = answerState.picked[q] || null;
        if (got !== exp) mismatches.push({ q, exp, got });
      }
      reporter.check('步3 34 道客观题作答与固定脚本一致（Q25 留空；Q23=B/Q44=A 为错选）', mismatches.length === 0, { mismatches, picked: answerState.picked });
      reporter.check('步3 Q56 文本为 to be held', answerState.q56 === Q56_TEXT, answerState.q56);
      reporter.check('步3 Q66 作文文本 ≥20 字', answerState.q66.length >= 20, { len: answerState.q66.length, text: answerState.q66 });

      const progress = await progressText();
      reporter.check('步3 进度 36/47（客观34 + Q56/Q66 文本2）', norm(progress).includes('36/47'), progress);

      // 跳题导航 Q44
      await click('button.nav-item[data-q="44"]', '导航 Q44');
      await waitFor(`(() => { const c = document.querySelector('section.q-card[data-q="44"]'); return c && __vis(c); })()`, 6000, 'Q44 卡可见');
      const at44 = await evalJS(`(() => { const c = document.querySelector('section.q-card[data-q="44"]'); return c ? { visible: __vis(c), q: c.getAttribute('data-q') } : null; })()`);
      reporter.check('步3 nav-item[data-q="44"] 点击后当前卡 = 44', at44 && at44.q === '44' && at44.visible, at44);
      const shot = await screenshot('edge-exam-q44.png');
      reporter.check('步3 截图 edge-exam-q44.png 已生成且非空', shot.bytes > 10000, shot);
    } catch (e) { reporter.stepError(e); }

    // ================= Step 4 刷新恢复 =================
    reporter.begin(4, '刷新恢复（作答/文本/计时）');
    try {
      const timerBefore = await timerText();
      await send('Page.reload', { ignoreCache: true });
      await waitFor(`__vis(document.getElementById('exam-view')||document.getElementById('view-exam')) && document.querySelectorAll('section.q-card[data-q]').length === 47`, 15000, '刷新后仍在作答视图');
      await sleep(500);
      const restored = await evalJS(`(() => {
        const q23 = document.querySelector('section.q-card[data-q="23"] input[type=radio][value="B"]');
        const q56 = document.querySelector('textarea.answer-input[data-q="56"]');
        return {
          view: __vis(document.getElementById('exam-view')||document.getElementById('view-exam')) ? 'exam' : null,
          q23B: !!(q23 && q23.checked),
          q56: q56 ? q56.value : null,
          progress: (document.querySelector('#exam-progress,[data-progress],.progress') || {}).textContent || null,
          timer: (document.querySelector('#exam-timer,[data-timer],.timer') || {}).textContent || null,
        };
      })()`);
      reporter.check('步4 刷新后仍是作答视图（已开始）', restored.view === 'exam', restored);
      reporter.check('步4 进度恢复 36/47', norm(restored.progress).includes('36/47'), restored.progress);
      reporter.check('步4 Q23 radio 仍选中 B', restored.q23B === true, restored);
      reporter.check('步4 Q56 文本仍为 to be held', restored.q56 === Q56_TEXT, restored.q56);
      const beforeSec = secOf(timerBefore);
      const afterSec = secOf(restored.timer);
      reporter.check('步4 计时继续（不回 100:00，且未倒退超过 2s）',
        norm(restored.timer) !== '100:00' && afterSec != null && beforeSec != null && afterSec <= beforeSec + 2,
        { before: timerBefore, after: restored.timer });
    } catch (e) { reporter.stepError(e); }

    // ================= Step 5 交卷判分 =================
    reporter.begin(5, '交卷判分（59/65、0/55、59/120、32·2·1、待回炉3）');
    try {
      await clickButton('提交并判分', null, '提交并判分');
      const dialog = await waitForModalOrDialog(6000);
      const modal = dialog.kind === 'modal' ? dialog.modal : null;
      const mText = dialog.kind === 'native' ? dialog.message : (modal ? modal.text : '');
      const mNorm = norm(mText);
      reporter.check('步5 交卷确认弹窗出现（自定义模态或原生 confirm）', dialog.kind !== 'none', dialog);
      reporter.check('步5 弹窗含「客观题未答 1 题」', mNorm.includes('客观题未答1题'), mText);
      reporter.check('步5 弹窗含「主观题未填 10 题」', mNorm.includes('主观题未填10题'), mText);
      if (modal) {
        reporter.check('步5 自定义弹窗提供取消按钮（取消回到作答）', modal.hasCancel === true, modal.buttons);
        await clickButton('确认|确定|仍要交卷|继续交卷|提交', modal.selector, '确认交卷');
      } else if (dialog.kind === 'native') {
        reporter.observe('步5 原生 confirm 已自动接受（SPEC 主路径为自定义模态）', dialog.message);
      } else {
        throw new Error('交卷确认未出现，无法继续');
      }
      await waitFor(`__vis(document.getElementById('result-view')||document.getElementById('view-result')) && __norm((document.getElementById('res-total')||{}).textContent||'').includes('59/120')`, 10000, '结果页 59/120');
      await sleep(400);
      const r = await readResult();
      const t = r.norm;
      reporter.check('步5 进入结果视图', (await visibleView()).result.visible === true, await visibleView());
      reporter.check('步5 客观 59/65', /客观\s*59\/65/.test(r.raw) || t.includes('客观59/65'), { id: r.ids['res-objective'], text: r.raw.slice(0, 600) });
      reporter.check('步5 自评 0/55', /自评\s*0\/55/.test(r.raw) || t.includes('自评0/55'), { id: r.ids['res-subjective'] });
      reporter.check('步5 总分 59/120', /总分\s*59\/120/.test(r.raw) || t.includes('总分59/120'), { id: r.ids['res-total'] });
      reporter.check('步5 判定计数 对 32 · 错 2 · 未答 1',
        /对\s*32\s*[·•・|｜\-—]?\s*错\s*2\s*[·•・|｜\-—]?\s*未答\s*1/.test(r.raw) || /对32[·•・|｜\-—]?错2[·•・|｜\-—]?未答1/.test(t),
        { id: r.ids['res-correct'], snippet: (r.raw.match(/对[\s\S]{0,40}未答\s*1/) || [])[0] });
      reporter.check('步5 Q23 结果卡 .mark.bad（错选 B，正解 C）', !!(r.q23 && /mark\b[^"]*\bbad\b/.test(r.q23.mark || '')), r.q23);
      reporter.check('步5 Q25 结果卡 .mark.blank（未答）', !!(r.q25 && /mark\b[^"]*\bblank\b/.test(r.q25.mark || '')), r.q25);
      reporter.check('步5 Q44 结果卡 .mark.bad（错选 A，正解 C）', !!(r.q44 && /mark\b[^"]*\bbad\b/.test(r.q44.mark || '')), r.q44);
      reporter.check('步5 回炉区「待回炉 3 · 已通过 0」',
        /待回炉\s*3\s*[·•・|｜]?\s*已通过\s*0/.test(r.raw) || /待回炉3[·•・|｜]?已通过0/.test(t),
        { line: r.ids['res-review-line'], summary: r.ids['review-summary'], snippet: (r.raw.match(/待回炉[\s\S]{0,30}已通过\s*0/) || [])[0] });
      reporter.check('步5 回炉按钮「开始回炉复测」存在且可见', !!(r.retestButton && r.retestButton.visible && !r.retestButton.disabled), r.retestButton);
      const blocks5 = parseResultBlocks(r.raw);
      reporter.observe('步5 六块小计（§4 展示契约，仅观测）', blocks5);
      reporter.observe('步5 结果页文本前 1500 字', r.raw.slice(0, 1500));
      const shot = await screenshot('edge-result.png');
      reporter.check('步5 截图 edge-result.png 已生成且非空', shot.bytes > 10000, shot);
    } catch (e) { reporter.stepError(e); }

    // ================= Step 6 回炉复测 =================
    reporter.begin(6, '回炉复测（Q23 空提交→错→对 attempts=2；Q44 对 attempts=1；余 Q25）');
    try {
      await clickButton('开始回炉复测', null, '开始回炉复测');
      await waitFor(`__vis(document.getElementById('retest-modal')) && document.querySelectorAll('div.retest-item[data-q]').length === 3`, 8000, '回炉模态 3 题');
      await sleep(300);
      let rt = await readRetest();
      reporter.check('步6 回炉模态出现', rt.modalVisible === true, rt.modalText.slice(0, 300));
      reporter.check('步6 div.retest-item[data-q] 数 = 3', rt.count === 3, { count: rt.count, qs: rt.qs });
      reporter.check('步6 三题恰为 Q23/Q25/Q44',
        JSON.stringify([...rt.qs].sort()) === JSON.stringify(['23', '25', '44']), rt.qs);

      // ---- Q23 空提交：提示且不记次 ----
      const cleared = await retestClear(23); // 显式保证未选前置（若模态预填原答案则清掉）
      const emptySubmit = await retestSubmit(23);
      await sleep(250);
      rt = await readRetest();
      const q23Item = rt.items.find((i) => i.q === '23') || {};
      const emptyText = (q23Item.itemText || '') + ' ' + (q23Item.feedback || '') + ' ' + rt.modalFeedback + ' ' + rt.modalText;
      reporter.check('步6 Q23 未选提交提示「请先选择答案」', emptyText.includes('请先选择答案'), { cleared, submit: emptySubmit, item: q23Item, modalFeedback: rt.modalFeedback });
      let st = await storage();
      let rec23 = st && st.retest ? st.retest['23'] : null;
      reporter.check('步6 Q23 空提交不记次（attempts 0/缺失、未通过）',
        !rec23 || (!rec23.attempts && !rec23.passed) || (Number(rec23.attempts) === 0 && !rec23.passed), rec23);

      // ---- Q23 选 A：未通过（第 1 次）----
      const pickA = await retestPick(23, 'A');
      reporter.check('步6 Q23 选中 A', pickA && pickA.ok, pickA);
      await retestSubmit(23);
      await sleep(300);
      rt = await readRetest();
      const q23AfterA = rt.items.find((i) => i.q === '23') || {};
      const failTextA = (q23AfterA.itemText || '') + ' ' + (q23AfterA.feedback || '') + ' ' + rt.modalFeedback + ' ' + rt.modalText;
      reporter.check('步6 Q23 选 A 提示「未通过（第 1 次）」', /未通过[（(]\s*第\s*1\s*次\s*[）)]/.test(failTextA), failTextA.slice(0, 400));
      st = await storage();
      rec23 = st && st.retest ? st.retest['23'] : null;
      reporter.check('步6 Q23 第 1 次：attempts=1 且 passed=false',
        !!rec23 && Number(rec23.attempts) === 1 && rec23.passed === false, rec23);
      reporter.observe('步6 Q23 答错后错因选择器（§4 附带行为）', { itemHasReason: q23AfterA.hasReason, reasonValue: q23AfterA.reasonValue });

      // ---- Q23 选 C：通过（attempts=2）----
      const pickC = await retestPick(23, 'C');
      reporter.check('步6 Q23 改选 C', pickC && pickC.ok, pickC);
      await retestSubmit(23);
      await sleep(300);
      rt = await readRetest();
      const q23AfterC = rt.items.find((i) => i.q === '23') || {};
      const passTextC = (q23AfterC.itemText || '') + ' ' + (q23AfterC.feedback || '') + ' ' + rt.modalFeedback + ' ' + rt.modalText;
      reporter.check('步6 Q23 选 C 通过（反馈含通过且非未通过）', /通过/.test(passTextC) && !/未通过/.test(passTextC), passTextC.slice(0, 400));
      st = await storage();
      rec23 = st && st.retest ? st.retest['23'] : null;
      reporter.check('步6 Q23 通过后 attempts=2 且 passed=true',
        !!rec23 && Number(rec23.attempts) === 2 && rec23.passed === true, rec23);

      // ---- Q44 选 C：通过（attempts=1）----
      const pick44 = await retestPick(44, 'C');
      reporter.check('步6 Q44 选中 C', pick44 && pick44.ok, pick44);
      await retestSubmit(44);
      await sleep(300);
      rt = await readRetest();
      const q44 = rt.items.find((i) => i.q === '44') || {};
      const passText44 = (q44.itemText || '') + ' ' + (q44.feedback || '') + ' ' + rt.modalFeedback + ' ' + rt.modalText;
      reporter.check('步6 Q44 选 C 通过', /通过/.test(passText44) && !/未通过/.test(passText44), passText44.slice(0, 400));
      st = await storage();
      const rec44 = st && st.retest ? st.retest['44'] : null;
      reporter.check('步6 Q44 attempts=1 且 passed=true',
        !!rec44 && Number(rec44.attempts) === 1 && rec44.passed === true, rec44);

      const shot = await screenshot('edge-retest-partial.png');
      reporter.check('步6 截图 edge-retest-partial.png 已生成且非空', shot.bytes > 10000, shot);

      // ---- 关闭模态：待回炉 1 · 已通过 2 ----
      const closed = await evalJS(`(() => {
        const m = document.getElementById('retest-modal');
        const b = document.getElementById('retest-close') || (m && Array.from(m.querySelectorAll('button')).find((x) => /关闭|完成|退出|确定/.test(__norm(x.textContent))));
        if (!b) return 'no-close';
        b.click();
        return true;
      })()`);
      await waitFor(`!__vis(document.getElementById('retest-modal'))`, 5000, '回炉模态关闭');
      await sleep(300);
      const rAfter = await readResult();
      const tAfter = rAfter.norm;
      reporter.check('步6 关闭后回炉区「待回炉 1 · 已通过 2」（Q25 留作未通过演示）',
        /待回炉\s*1\s*[·•・|｜]?\s*已通过\s*2/.test(rAfter.raw) || /待回炉1[·•・|｜]?已通过2/.test(tAfter),
        { line: rAfter.ids['res-review-line'], summary: rAfter.ids['review-summary'], snippet: (rAfter.raw.match(/待回炉[\s\S]{0,30}已通过\s*2/) || [])[0], close: closed });
    } catch (e) { reporter.stepError(e); }

    // ================= Step 7 自评与总分 =================
    reporter.begin(7, '自评（Q56 违规夹取 / 语法8.5 / 写作12 / 20.5 / 79.5 + 刷新保持）');
    try {
      // Q56 先选 1.5
      const v56init = await setSelectNative(56, '1.5');
      await sleep(150);
      reporter.check('步7 Q56 先选 1.5 成功', v56init === '1.5', v56init);
      // 强制违规值：select.value="99"（直接赋值，按 SPEC 原文）
      const v56raw = await setSelectRaw(56, '99');
      await sleep(250);
      const v56after = await selectValue(56);
      reporter.check('步7 Q56 select.value="99" 被夹到/回退为 1.5', v56after === '1.5', { rawAssignReturn: v56raw, after: v56after });

      // 其余 11 题（Q57—Q67；Q56 已在 1.5）
      for (const [qStr, val] of Object.entries(SELF_SCORES)) {
        const q = Number(qStr);
        if (q === 56) continue;
        const v = await setSelectNative(q, val);
        if (v !== val) throw new Error(`Q${q} 自评设置失败：期望 ${val} 实际 ${v}`);
        await sleep(60);
      }
      await sleep(350);
      const r = await readResult();
      const t = r.norm;
      const blocks = parseResultBlocks(r.raw);
      reporter.check('步7 语法填空小计 8.5/15',
        /8\.5\s*\/\s*15/.test(r.raw) || t.includes('8.5/15'), { blocks, snippet: (r.raw.match(/语法填空[\s\S]{0,80}/) || [])[0] });
      // 严格按 §5 step7 固定字面量断言「写作小计 12/40」。
      // 注意：§4.1 结果页只规定六块小计（W1 应用文 0—15、W2 读后续写 0—25），未规定「写作合计 12/40」元素；
      // 若构建只渲染 W1/W2 两块而无合并字面量，本断言按 SPEC 保持 FAIL，交主对话裁决（见验收说明·疑似 SPEC 问题 A）。
      reporter.check('步7 写作小计 12/40（§5 固定字面量；W1 12/15 + W2 0/25）',
        /12\s*\/\s*40/.test(r.raw) || t.includes('12/40'), { blocks, snippet: (r.raw.match(/写作[\s\S]{0,120}/) || [])[0] });
      // 派生核算（不放宽上面的字面量断言）：W1+W2 的分子分母分别相加必须等于 12/40。
      const w1m = blocks.W1 && blocks.W1.match(/^(\d+(?:\.\d+)?)\/(\d+)$/);
      const w2m = blocks.W2 && blocks.W2.match(/^(\d+(?:\.\d+)?)\/(\d+)$/);
      let writingDerived = null;
      if (w1m && w2m) {
        const num = Number(w1m[1]) + Number(w2m[1]);
        const den = Number(w1m[2]) + Number(w2m[2]);
        writingDerived = `${num}/${den}`;
      }
      reporter.check('步7 派生核算 W1 12/15 + W2 0/25 = 写作 12/40（数值正确性，独立于合并标签是否渲染）',
        writingDerived === '12/40', { W1: blocks.W1, W2: blocks.W2, derived: writingDerived });
      reporter.check('步7 自评合计 20.5/55',
        /自评\s*20\.5\/55/.test(r.raw) || t.includes('自评20.5/55'), { id: r.ids['res-subjective'] });
      reporter.check('步7 总分 79.5/120',
        /总分\s*79\.5\/120/.test(r.raw) || t.includes('总分79.5/120'), { id: r.ids['res-total'] });
      // §4 要求六块小计展示，但 §5 未给块级固定值且未给块元素选择器；块值仅观测，不计入固定样例断言
      reporter.observe('步7 六块小计解析（F/W1/W2 期望 8.5/15、12/15、0/25）', blocks);

      // 刷新前各 select 值
      const beforeReload = {};
      for (const q of Object.keys(SELF_SCORES)) beforeReload[q] = await selectValue(Number(q));
      reporter.check('步7 刷新前 12 个自评 select 值正确',
        Object.entries(SELF_SCORES).every(([q, v]) => beforeReload[q] === v), beforeReload);

      const shot = await screenshot('edge-selfscore.png');
      reporter.check('步7 截图 edge-selfscore.png 已生成且非空', shot.bytes > 10000, shot);

      // 刷新保持
      await send('Page.reload', { ignoreCache: true });
      await waitFor(`__vis(document.getElementById('result-view')||document.getElementById('view-result')) && __norm((document.getElementById('res-total')||{}).textContent||'').includes('79.5/120')`, 15000, '刷新后结果页 79.5/120');
      await sleep(500);
      const r2 = await readResult();
      const t2 = r2.norm;
      const blocks2 = parseResultBlocks(r2.raw);
      reporter.check('步7 刷新后仍在结果页且总分保持 79.5/120',
        (await visibleView()).result.visible === true && (/79\.5\s*\/\s*120/.test(r2.raw) || t2.includes('79.5/120')),
        { id: r2.ids['res-total'] });
      reporter.check('步7 刷新后自评合计 20.5/55 保持',
        t2.includes('20.5/55') || /自评\s*20\.5\/55/.test(r2.raw),
        { sub: r2.ids['res-subjective'] });
      reporter.check('步7 刷新后语法填空小计 8.5/15 保持',
        t2.includes('8.5/15') || /8\.5\s*\/\s*15/.test(r2.raw), { blocks: blocks2 });
      // 刷新后写作仍以 W1/W2 两块呈现；派生和 12/40 保持（不强制合并字面量，合并标签缺口见上一条严格断言）
      const w1b = blocks2.W1 && blocks2.W1.match(/^(\d+(?:\.\d+)?)\/(\d+)$/);
      const w2b = blocks2.W2 && blocks2.W2.match(/^(\d+(?:\.\d+)?)\/(\d+)$/);
      const writingAfter = (w1b && w2b) ? `${Number(w1b[1]) + Number(w2b[1])}/${Number(w1b[2]) + Number(w2b[2])}` : null;
      reporter.check('步7 刷新后写作派生 12/40 保持（W1+W2）', writingAfter === '12/40', { W1: blocks2.W1, W2: blocks2.W2, derived: writingAfter });
      const afterReload = {};
      for (const q of Object.keys(SELF_SCORES)) afterReload[q] = await selectValue(Number(q));
      reporter.check('步7 刷新后 12 个自评 select 值保持',
        Object.entries(SELF_SCORES).every(([q, v]) => afterReload[q] === v), afterReload);
      const st2 = await storage();
      reporter.check('步7 localStorage selfScores 已持久化（含 Q56=1.5、Q66=12）',
        !!st2 && st2.selfScores && Number(st2.selfScores['56']) === 1.5 && Number(st2.selfScores['66']) === 12,
        st2 && st2.selfScores);
    } catch (e) { reporter.stepError(e); }

    // ================= Step 8 重做清空 + 全程错误闸门 =================
    reporter.begin(8, '重置清空（回入口 / 0/47 / 100:00）+ 全程 0 error');
    try {
      await clickButton('重置本次记录', null, '重置本次记录');
      const resetDialog = await waitForModalOrDialog(6000);
      if (resetDialog.kind === 'modal') {
        await clickButton('确认|确定|重置|清空', resetDialog.modal.selector, '确认重置');
      } else if (resetDialog.kind === 'native') {
        reporter.observe('步8 重置使用原生 confirm（已自动接受）', resetDialog.message);
      } else {
        throw new Error('重置确认未出现');
      }
      await waitFor(`__vis(document.getElementById('entry-view')||document.getElementById('view-entry'))`, 8000, '回到入口');
      await sleep(300);
      const rawAfterReset = await evalJS(`localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`);
      reporter.check('步8 重置后 localStorage 键已清除（SPEC：清 key）', rawAfterReset === null, rawAfterReset);

      // 重新开始（若出现「已有未交卷记录」提示，选「重做/清空」）。
      // 必须用快速竞态而非无条件长等弹窗：计时在作答视图出现时即启动，点击后白等 2.5s 会把首个计时采样拖到 99:58。
      await clickButton('开始模考', null, '再次开始模考');
      let choseRedo = false;
      let continueDialog = { kind: 'none' };
      const race0 = Date.now();
      while (Date.now() - race0 < 1200) {
        const examVis = await evalJS(`__vis(document.getElementById('exam-view')||document.getElementById('view-exam'))`);
        if (examVis === true) { continueDialog = { kind: 'none' }; break; }
        const m = await findVisibleModal();
        if (m && /未交卷|继续作答|重做|清空|重新开始/.test((m.text || '') + (m.buttons || []).join(''))) {
          continueDialog = { kind: 'modal', modal: m };
          break;
        }
        if (runtime.nativeDialogs.length) {
          continueDialog = { kind: 'native', message: runtime.nativeDialogs[runtime.nativeDialogs.length - 1].message };
          break;
        }
        await sleep(50);
      }
      if (continueDialog.kind === 'modal') {
        await clickButton('重做|清空|重新开始|确认', continueDialog.modal.selector, '选择重做');
        choseRedo = true;
        await sleep(200);
      } else if (continueDialog.kind === 'native' && /未交卷|继续|重做/.test(continueDialog.message || '')) {
        // 原生 confirm 已被自动接受（默认=继续）；若语义为「确定=重做」则符合清空预期
        choseRedo = 'native-accepted';
        await sleep(200);
      }
      await waitFor(`__vis(document.getElementById('exam-view')||document.getElementById('view-exam'))`, 8000, '新作答视图');
      // 计时必须在「点击开始后立即」取首个值：若先跑全量 progressText() 扫描，约 1—2s 延迟会读到 99:58 而误红。
      let firstTimer = null;
      const tPoll0 = Date.now();
      while (Date.now() - tPoll0 < 2500) {
        const tv = norm(await timerText());
        if (/^\d{1,2}:\d{2}$/.test(tv)) { firstTimer = tv; break; }
        await sleep(40);
      }
      await sleep(120);
      const progress = await progressText();
      const timer = norm(await timerText());
      reporter.check('步8 新模考进度 0/47', norm(progress).includes('0/47'), { progress, choseRedo });
      // 重置后计时必须回到满时长；点击后首个采样值为 100:00 或走表 1 秒的 99:59 属正常（与 step2 同口径）。
      reporter.check('步8 计时复位 100:00（点击后首采样允许 99:59）',
        firstTimer === '100:00' || firstTimer === '99:59', { firstTimer, laterTimer: timer });
      // 近满守卫：随后读到的计时仍应在 99:55 以上，排除「从旧的大剩余值/已耗时长续走」。
      const toSec = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
      const curSec = toSec(timer);
      reporter.check('步8 计时近满守卫（当前 ≥99:55，确认从满时长重新走表而非旧值续走）',
        curSec !== null && curSec >= 99 * 60 + 55, { timer, curSec });
      const views = await visibleView();
      const resultHiddenOrZero = !views.result.visible || (() => {
        const root = document.getElementById('result-view') || document.getElementById('view-result');
        return root && norm(root.innerText).includes('待回炉0');
      })();
      reporter.check('步8 结果区不可见或「待回炉 0」', resultHiddenOrZero === true, views);
      const shot = await screenshot('edge-after-reset.png');
      reporter.check('步8 截图 edge-after-reset.png 已生成且非空', shot.bytes > 10000, shot);

      // 全程闸门
      reporter.check('全程 pageerror = 0', runtime.pageErrors.length === 0, runtime.pageErrors.slice(0, 5));
      reporter.check('全程 console.error = 0（favicon 已过滤）', runtime.consoleErrors.length === 0, runtime.consoleErrors.slice(0, 5));
      const missing = REQUIRED_SCREENSHOTS.filter((name) => !runtime.screenshots.some((s) => s.file.endsWith(name) && s.bytes > 10000));
      reporter.check('6 张必需截图齐全（entry/exam-q44/result/retest-partial/selfscore/after-reset）', missing.length === 0, { missing, got: runtime.screenshots.map((s) => s.file) });
    } catch (e) { reporter.stepError(e); }
  } catch (e) {
    reporter.stepError(e);
  } finally {
    if (cdp) cdp.close();
    if (launched) {
      try { launched.proc.kill(); } catch (e) {}
      try { fs.rmSync(launched.userDir, { recursive: true, force: true }); } catch (e) {}
    }
  }

  const t = reporter.totals();
  const errorGateOk = runtime.pageErrors.length === 0 && runtime.consoleErrors.length === 0;
  const verdict = t.pass === t.total && errorGateOk ? 'PASS' : 'FAIL';
  process.exit(finish(verdict));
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
    const v = await send('Runtime.evaluate', { expression: `({title:document.title, cards:document.querySelectorAll('section.q-card[data-q]').length, nav:document.querySelectorAll('button.nav-item[data-q]').length})`, returnByValue: true });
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
