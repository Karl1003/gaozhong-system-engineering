// =====================================================================
// P-209 · v46 统一入口 · Edge 无头自检（第80棒 B 线草案）
// 用 CDP 驱动本机 Edge：1280×980 打开 dist/index.html，
//   - 收集 page error / console error / Log error（favicon 噪声单列）；
//   - DOM 计数（6 卡 / 6 链接 / ≥7 规则项 / ≥7 闸门）；
//   - SPEC 必备连续子串与禁用串检查；
//   - 两张截图：首屏 edge-entry-top.png、卡片区 edge-entry-cards.png；
//   - Node 侧按「v46 包根」解析 6 个 href，比对 manifest 字节/sha256。
// 用法：node scripts/edge-selfcheck.mjs
// 末行：V80_EDGE_SELFCHECK PASS（或 FAIL + 非零退出）
// =====================================================================

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_ROOT = path.resolve(HERE, '..');
const INTEGRATED_LAYOUT = path.basename(SCRIPT_ROOT) === 'v46-六科统一入口'
  && fs.existsSync(path.join(SCRIPT_ROOT, 'SPEC.md'));
const HTML_PATH = INTEGRATED_LAYOUT
  ? path.join(SCRIPT_ROOT, 'index.html')
  : path.join(SCRIPT_ROOT, 'dist', 'index.html');
const MANIFEST_PATH = path.join(SCRIPT_ROOT, 'data', 'entry-manifest-v1.json');
const SHOT_DIR = path.join(SCRIPT_ROOT, 'reports', 'selfcheck');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const EDGE_CANDIDATES = [
  process.env.EDGE_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);

function findIsolatedDir(start) {
  const anchor = 'v40-化学2024回炉复测闭环';
  const looks = (d) => fs.existsSync(path.join(d, anchor, 'data', 'exam-model-v1.json'));
  let dir = path.resolve(start);
  for (;;) {
    if (path.basename(dir) === '隔离试跑' && looks(dir)) return dir;
    const direct = path.join(dir, '隔离试跑');
    if (fs.existsSync(direct) && looks(direct)) return direct;
    const nested = path.join(dir, '学业工作台', '盘点', '项目体系', '回执', 'P-209', '隔离试跑');
    if (fs.existsSync(nested) && looks(nested)) return nested;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error('未找到隔离试跑目录');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = [];
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const h of this.handlers) h(msg);
      }
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(handler) { this.handlers.push(handler); }
  waitFor(method, timeoutMs = 15000, predicate = () => true) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('waitFor timeout: ' + method)), timeoutMs);
      this.on((msg) => {
        if (msg.method === method && predicate(msg.params)) {
          clearTimeout(timer);
          resolve(msg.params);
        }
      });
    });
  }
  close() { try { this.ws.close(); } catch { /* noop */ } }
}

async function launchEdge() {
  const edge = EDGE_CANDIDATES.find((p) => fs.existsSync(p));
  if (!edge) throw new Error('未找到 msedge.exe，请设 EDGE_PATH');
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'v80-edge-'));
  const port = 9333;
  const child = spawn(edge, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', `--user-data-dir=${userDataDir}`,
    `--remote-debugging-port=${port}`, '--window-size=1280,980', '--hide-scrollbars',
    'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  let stderr = '';
  child.stderr.on('data', (d) => { stderr += d.toString(); });
  const deadline = Date.now() + 20000;
  let version = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) { version = await res.json(); break; }
    } catch { /* retry */ }
    await sleep(300);
  }
  if (!version) { child.kill(); throw new Error('Edge DevTools 未就绪。stderr=' + stderr.slice(-800)); }

  const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const page = list.find((t) => t.type === 'page');
  if (!page) { child.kill(); throw new Error('未找到 page target'); }
  return { child, userDataDir, wsUrl: page.webSocketDebuggerUrl, browserWs: version.webSocketDebuggerUrl, version };
}

const REQUIRED_SUBSTRINGS = [
  '六科限时模考统一入口',
  '双形态过渡', '化学样板先行', '六科规则分层', '不批量升正式', '2027-01-02',
  '845', '144', '七包含 v39 前身 = 932',
  '不含听力 30 分', '120 分', '47 题', '回忆版', '非官方全卷',
  'verify PASS 109/109', 'verify PASS 102/102', 'verify PASS 103/103',
  'verify PASS 220/220', 'verify PASS 218/218', 'verify PASS 93/93',
  'R2_RELEARN 本地回炉',
  '练习默认、非官方', '隔离练习假设', '只登记',
  '隔离基线（前身 v39 87/87）', '隔离可复跑基线（未升正式）',
  '100 分钟（练习默认、非官方）', '120 分钟（依据官方核定件，只登记）',
  '9 题 27 分（口径 A，冻结）', '4 题 64 分（16 分/题显示假设）',
  '10 题 40 分（单选 7×4 + 多选 3×4 部分 2）',
  '11 题 58 分（单选 8×5 + 多选 3×6，部分分 6k/n 为隔离假设）',
  'HB-016', 'HB-006', 'HB-002', 'HB-005', 'HB-001', 'HB-003',
];

const EVAL_EXPR = `(() => {
  const txt = document.body.innerText || '';
  const html = document.documentElement.outerHTML || '';
  const q = (s) => document.querySelectorAll(s).length;
  const cards = [...document.querySelectorAll('section.subject-card')].map((el) => ({
    subject: el.getAttribute('data-subject'),
    pkg: el.getAttribute('data-pkg'),
    token: el.getAttribute('data-token'),
    pass: el.getAttribute('data-pass'),
    total: el.getAttribute('data-total'),
    visible: !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length),
    verify: (el.querySelector('.card-verify') || {}).textContent || '',
    title: (el.querySelector('.card-title') || {}).textContent || '',
    href: (el.querySelector('a.enter-link') || {}).getAttribute('href') || '',
  }));
  const links = [...document.querySelectorAll('a.enter-link')].map((a) => ({
    href: a.getAttribute('href'), pkg: a.getAttribute('data-pkg'), subject: a.getAttribute('data-subject'),
    text: a.textContent.trim(),
  }));
  const rules = [...document.querySelectorAll('div.rule-item[data-rule]')].map((el) => el.getAttribute('data-rule'));
  const gates = q('#seven-gates li.gate-item');
  const required = ${JSON.stringify(REQUIRED_SUBSTRINGS)}.map((s) => ({ s, ok: txt.includes(s) }));
  const forbidden = {
    http: html.includes('http://') || html.includes('https://'),
    undefined: txt.includes('undefined'),
    NaN: txt.includes('NaN'),
    objectObject: txt.includes('[object Object]'),
  };
  const resources = performance.getEntriesByType('resource').map((r) => r.name);
  return JSON.stringify({
    title: document.title,
    cardCount: q('section.subject-card'),
    linkCount: q('a.enter-link'),
    ruleCount: q('div.rule-item[data-rule]'),
    gateCount: gates,
    imgCount: q('img'), figureCount: q('figure'), katexCount: q('.katex'),
    externalResourceCount: resources.filter((u) => /^https?:\\/\\//.test(u)).length,
    resourceCount: resources.length,
    resources,
    cards, links, rules,
    required, forbidden,
    bodyTextLength: txt.length,
    scrollHeight: document.documentElement.scrollHeight,
    innerWidth: window.innerWidth, innerHeight: window.innerHeight,
  });
})()`;

async function main() {
  if (!fs.existsSync(HTML_PATH)) throw new Error('dist/index.html 不存在，先跑 node scripts/build.mjs');
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const isolatedDir = findIsolatedDir(HERE);
  const virtualV46Root = path.join(isolatedDir, 'v46-六科统一入口');

  const { child, userDataDir, wsUrl, version } = await launchEdge();
  const cdp = new CDP(new WebSocket(wsUrl));
  const errors = [];
  const faviconNoise = [];
  try {
    await new Promise((r) => { cdp.ws.onopen = r; });
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');

    cdp.on((msg) => {
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        errors.push({ kind: 'exception', text: d.text, detail: d.exception && d.exception.description });
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        const text = (msg.params.args || []).map((a) => a.value || a.description || a.type).join(' ');
        if (/favicon/i.test(text)) faviconNoise.push(text); else errors.push({ kind: 'console.error', text });
      } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
        const e = msg.params.entry;
        if (/favicon/i.test(e.url || '') || /favicon/i.test(e.text || '')) faviconNoise.push(e.text + ' ' + (e.url || ''));
        else errors.push({ kind: 'log.error', text: e.text, url: e.url });
      }
    });

    const loaded = cdp.waitFor('Page.loadEventFired', 15000);
    await cdp.send('Page.navigate', { url: 'file:///' + HTML_PATH.replace(/\\/g, '/') });
    await loaded;
    await sleep(600);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 980, deviceScaleFactor: 1, mobile: false });
    await sleep(300);

    const evalRes = await cdp.send('Runtime.evaluate', { expression: EVAL_EXPR, returnByValue: true });
    if (evalRes.exceptionDetails) throw new Error('自检表达式异常：' + JSON.stringify(evalRes.exceptionDetails));
    const dom = JSON.parse(evalRes.result.value);

    await cdp.send('Runtime.evaluate', { expression: 'window.scrollTo(0,0)' });
    await sleep(300);
    const shot1 = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SHOT_DIR, 'edge-entry.png'), Buffer.from(shot1.data, 'base64'));

    await cdp.send('Runtime.evaluate', { expression: "document.querySelector('#subject-grid').scrollIntoView({block:'start'}); window.scrollBy(0,-12);" });
    await sleep(400);
    const shot2 = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SHOT_DIR, 'edge-entry-cards.png'), Buffer.from(shot2.data, 'base64'));
    // 旧命名清理（早期草案曾用 edge-entry-top.png）
    const legacy = path.join(SHOT_DIR, 'edge-entry-top.png');
    if (fs.existsSync(legacy)) fs.rmSync(legacy, { force: true });

    // Node 侧：href 按 v46 包根解析，比对 manifest 实测字节/sha256
    const linkChecks = manifest.cards.map((c) => {
      const resolved = path.resolve(virtualV46Root, c.href);
      const exists = fs.existsSync(resolved);
      const buf = exists ? fs.readFileSync(resolved) : null;
      const bytes = buf ? buf.length : 0;
      const sha = buf ? crypto.createHash('sha256').update(buf).digest('hex') : null;
      return {
        key: c.key, href: c.href, resolved, exists,
        bytesMatch: bytes === c.indexBytes,
        shaMatch: sha === c.indexSha256,
        manifestBytes: c.indexBytes, actualBytes: bytes,
      };
    });

    const missing = dom.required.filter((r) => !r.ok).map((r) => r.s);
    const checks = {
      titleHasEntry: dom.title.includes('六科限时模考统一入口'),
      cardCount6: dom.cardCount === 6,
      linkCount6: dom.linkCount === 6,
      ruleCountAtLeast7: dom.ruleCount >= 7,
      gateCountAtLeast7: dom.gateCount >= 7,
      allCardsVisible: dom.cards.every((c) => c.visible),
      allVerifyLines: dom.cards.every((c) => c.verify === `verify PASS ${c.pass}/${c.total}`),
      dataAttrsConsistent: dom.cards.every((c, i) => {
        const m = manifest.cards[i];
        return c.subject === m.key && c.pkg === m.pkg && c.pass === String(m.verify.pass)
          && c.total === String(m.verify.total) && c.token === m.verify.token && c.href === m.href;
      }),
      noForbiddenText: Object.values(dom.forbidden).every((v) => v === false),
      noImages: dom.imgCount === 0,
      noFigures: dom.figureCount === 0,
      noKatex: dom.katexCount === 0,
      noExternalResources: dom.externalResourceCount === 0,
      noPageOrConsoleErrors: errors.length === 0,
      allRequiredSubstrings: missing.length === 0,
      allHrefTargetsMatchManifest: linkChecks.every((l) => l.exists && l.bytesMatch && l.shaMatch),
    };

    const report = {
      generatedBy: 'scripts/edge-selfcheck.mjs',
      edgeVersion: version.Browser,
      viewport: { width: 1280, height: 980 },
      htmlPath: HTML_PATH,
      checks,
      missingSubstrings: missing,
      forbidden: dom.forbidden,
      counts: {
        cards: dom.cardCount, links: dom.linkCount, rules: dom.ruleCount, gates: dom.gateCount,
        images: dom.imgCount, figures: dom.figureCount, katex: dom.katexCount,
        externalResources: dom.externalResourceCount, resources: dom.resourceCount,
      },
      rules: dom.rules,
      cards: dom.cards,
      links: dom.links,
      linkChecks,
      pageErrors: errors,
      faviconNoise,
      screenshots: ['reports/selfcheck/edge-entry.png', 'reports/selfcheck/edge-entry-cards.png'],
      bodyTextLength: dom.bodyTextLength,
      scrollHeight: dom.scrollHeight,
    };
    fs.writeFileSync(path.join(SHOT_DIR, 'selfcheck-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');

    console.log('[selfcheck] Edge：' + version.Browser);
    console.log('[selfcheck] 计数：cards=%s links=%s rules=%s gates=%s img=%s figure=%s katex=%s extRes=%s',
      dom.cardCount, dom.linkCount, dom.ruleCount, dom.gateCount, dom.imgCount, dom.figureCount, dom.katexCount, dom.externalResourceCount);
    console.log('[selfcheck] 规则 id：' + dom.rules.join(', '));
    console.log('[selfcheck] 页面/console 错误：' + errors.length + (faviconNoise.length ? `（另有 favicon 噪声 ${faviconNoise.length} 条，已单列）` : ''));
    if (missing.length) console.log('[selfcheck] 缺失子串：' + missing.join(' | '));
    for (const [k, v] of Object.entries(checks)) console.log(`[selfcheck] ${v ? 'PASS' : 'FAIL'}  ${k}`);

    const allPass = Object.values(checks).every(Boolean);
    cdp.close();
    child.kill();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* noop */ }
    if (!allPass) {
      console.log('V80_EDGE_SELFCHECK FAIL');
      process.exit(1);
    }
    console.log('V80_EDGE_SELFCHECK PASS');
  } catch (err) {
    cdp.close();
    child.kill();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* noop */ }
    console.error('V80_EDGE_SELFCHECK ERROR', err);
    process.exit(1);
  }
}

main();
