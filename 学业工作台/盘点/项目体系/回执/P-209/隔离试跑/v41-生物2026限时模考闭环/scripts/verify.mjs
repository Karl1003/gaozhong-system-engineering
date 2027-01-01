import { spawn, spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const REPO = path.resolve(HERE, '../../../../../../../..');
const SRC_MD = path.join(REPO, '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-006_2026年高考湖北卷生物高考真题试卷含详解.md');
const BUILD = path.join(HERE, 'build.mjs');
const INDEX = path.join(ROOT, 'index.html');
const DATA = path.join(ROOT, 'data/exam-model-v1.json');
const REPORT = path.join(ROOT, 'reports/verify-report.json');
const BUILD_REPORT = path.join(ROOT, 'reports/build-report.json');
const SCREEN_DIR = path.join(ROOT, 'reports');
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const INDEX_URL = pathToFileURL(INDEX).href;
const STORAGE_KEY = 'p209-v41-bio2026-exam-v1';
const VERSION = 'v41-bio2026-exam-v1';
const BASE_DATE = '2027-01-01';
const PINS = {
  source: { bytes: 38204, sha256: '8e181339ed6d525c31c4c0b44e661b3fe4a7ec8565841c2625609920e4964e3c' },
  assets: { files: 8, bytes: 2064315, manifestSha256: '53c90a8802c2bd003b581e505149128bccb9e7e85b2a03746f6532090414f62e' },
  answers: 'A,C,A,A,D,B,D,B,B,D,A,C,D,C,D,C,C,B',
  subQuestionCounts: [5, 4, 4, 5],
  tableShapes: { 7: [3, 6], 15: [5, 5], 17: [4, 3] },
  imageDims: {
    'doc-0001.png': [2657, 694],
    'doc-0002.png': [3233, 1141],
    'doc-0003.png': [487, 374],
    'doc-0004.png': [2031, 528],
    'doc-0005.png': [637, 407],
    'doc-0006.png': [55, 84],
    'doc-0007.png': [1517, 488],
    'doc-0008.png': [1921, 640],
  },
};

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assertions = [];
const assert = (name, cond, observed) => {
  assertions.push({ name, ok: !!cond, observed });
  if (!cond) throw new Error(`断言失败：${name} observed=${JSON.stringify(observed)}`);
};
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

class CDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
  }
  async connect() {
    await new Promise((resolve, reject) => {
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
        } else {
          this.events.push(msg);
          if (this.onEvent) this.onEvent(msg);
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

async function launch() {
  if (!fs.existsSync(EDGE)) throw new Error('找不到 Edge：' + EDGE);
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v41-cdp-'));
  const proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${userDir}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('等待 DevTools 端口超时：' + errBuf.slice(-500))), 20000);
    proc.stderr.on('data', (chunk) => {
      errBuf += chunk.toString();
      const m = errBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    proc.on('exit', (code) => {
      if (!/DevTools listening on/.test(errBuf)) { clearTimeout(timer); reject(new Error('Edge 提前退出 code=' + code + ' err=' + errBuf.slice(-500))); }
    });
  });
  return { proc, userDir, wsUrl };
}

function staticChecks() {
  const run1 = spawnSync(process.execPath, [BUILD], { encoding: 'utf8' });
  assert('build 第一次运行 exit 0', run1.status === 0, run1.stderr || run1.stdout);
  const h = { data: sha256(fs.readFileSync(DATA)), html: sha256(fs.readFileSync(INDEX)), buildReport: sha256(fs.readFileSync(BUILD_REPORT)) };
  const run2 = spawnSync(process.execPath, [BUILD], { encoding: 'utf8' });
  assert('build 第二次运行 exit 0', run2.status === 0, run2.stderr || run2.stdout);
  assert('两次构建 data 哈希一致（确定性）', h.data === sha256(fs.readFileSync(DATA)), h.data);
  assert('两次构建 index.html 哈希一致（确定性）', h.html === sha256(fs.readFileSync(INDEX)), h.html);
  assert('两次构建 build-report 哈希一致（确定性）', h.buildReport === sha256(fs.readFileSync(BUILD_REPORT)), h.buildReport);

  const srcBuf = fs.readFileSync(SRC_MD);
  assert('HB-006 源 MD pin 未变', srcBuf.length === PINS.source.bytes && sha256(srcBuf) === PINS.source.sha256, { bytes: srcBuf.length, sha: sha256(srcBuf) });
  const srcText = srcBuf.toString('utf8');
  const model = readJson(DATA);
  const report = readJson(BUILD_REPORT);
  assert('build-report result PASS', report.result === 'PASS', report.result);
  assert('build-report 输出哈希与文件一致', report.output.data.sha256 === h.data && report.output.html.sha256 === h.html, report.output);
  assert('模型版本/存储键/回炉配置正确', model.version === VERSION && model.exam.storageKey === STORAGE_KEY && model.exam.review && model.exam.review.rule === 'R2_RELEARN' && model.exam.review.dueOffsetHours === 24 && model.exam.review.storage === 'localStorage-only' && model.exam.review.scope === 'single-choice-only', { version: model.version, storageKey: model.exam.storageKey, review: model.exam.review });
  assert('build-report 声明考试闭环/回炉复测与 16 分显示假设', report.features && report.features.examLoop === true && report.features.reviewRetest === true && report.assumptions && report.assumptions.subjectiveEachScore === 16 && report.counts.tables === 3, { features: report.features, assumptions: report.assumptions, counts: report.counts });
  assert('模型 22 题 / 100 分 / 75 分钟', model.questions.length === 22 && model.exam.totalScore === 100 && model.exam.durationMinutes === 75 && model.exam.durationMs === 4500000, { n: model.questions.length, total: model.exam.totalScore, min: model.exam.durationMinutes });
  assert('模型 18 单选（每题 2）+ 4 非选择题（各 16 显示假设）', model.questions.filter((q) => q.answerKind === 'single-choice').length === 18 && model.questions.filter((q) => q.answerKind === 'reference-answer').length === 4 && model.questions.every((q, i) => i < 18 ? q.score === 2 && q.type === '单选题' && !q.scoreAssumed : q.score === 16 && q.type === '非选择题' && q.scoreAssumed === true), model.questions.map((q) => q.score).join(','));
  assert('模型分值口径 36/64 与源分数一致', model.exam.objectiveScore === 36 && model.exam.subjectiveScore === 64 && model.exam.objectiveCount === 18 && model.exam.subjectiveCount === 4 && model.exam.subjectiveEachScore === 16 && srcText.includes('共36分') && srcText.includes('共64分'), { obj: model.exam.objectiveScore, subj: model.exam.subjectiveScore });
  assert('模型答案序列与源一致', model.exam.answerKey === PINS.answers, model.exam.answerKey);
  const subCounts = model.questions.slice(18).map((q) => q.subQuestions.length);
  assert('主观小问 18 个（5/4/4/5）', JSON.stringify(subCounts) === JSON.stringify(PINS.subQuestionCounts) && model.questions.reduce((a, q) => a + q.subQuestions.length, 0) === 18, subCounts);
  assert('模型 sections 2 节（18 单选 / 4 非选择）', model.sections.length === 2 && model.sections[0].questionIds.length === 18 && model.sections[1].questionIds.join(',') === '19,20,21,22', model.sections.map((s) => s.questionIds.length));

  const textOf = (blocks) => (blocks || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
  assert('22 题题干均有文本', model.questions.every((q) => textOf(q.stemBlocks).trim().length > 0), model.questions.filter((q) => !textOf(q.stemBlocks).trim()).map((q) => q.question));
  assert('18 道单选选项均为 4 个且 A—D 非空', model.questions.slice(0, 18).every((q) => q.options && q.options.kind === 'inline-options' && q.options.items.length === 4 && q.options.items.map((it) => it.label).join('') === 'ABCD' && q.options.items.every((it) => textOf(it.blocks).trim().length > 0)), 'options invalid');
  assert('18 道单选解析均非空且无【详解】残留', model.questions.slice(0, 18).every((q) => q.analysisBlocks.length >= 1 && textOf(q.analysisBlocks).trim().length > 0 && !textOf(q.analysisBlocks).includes('【详解】')), 'analysis invalid');
  const tableBlocks = [];
  for (const q of model.questions) for (const b of q.stemBlocks) if (b.type === 'table') tableBlocks.push({ question: q.question, rows: b.rows.length, cols: b.rows[0].length, rowsData: b.rows });
  assert('3 张 Markdown 表在 Q7/Q15/Q17 且形状 3×6 / 5×5 / 4×3', tableBlocks.length === 3 && tableBlocks.every((t) => PINS.tableShapes[t.question] && PINS.tableShapes[t.question][0] === t.rows && PINS.tableShapes[t.question][1] === t.cols), tableBlocks.map((t) => `${t.question}:${t.rows}x${t.cols}`));
  assert('Q15 表头/数据与源一致（4 组嫁接）', tableBlocks.find((t) => t.question === 15).rowsData[1].join('|') === '1|野生型|野生型|有|建立' && tableBlocks.find((t) => t.question === 15).rowsData[4].join('|') === '4|突变体|野生型|有|建立', tableBlocks.find((t) => t.question === 15).rowsData);
  assert('Q7/Q17 表头与源一致', tableBlocks.find((t) => t.question === 7).rowsData[0].join('|') === '试管编号|1|2|3|4|5' && tableBlocks.find((t) => t.question === 17).rowsData[0].join('|') === '基因型|黄色与绿色表型比|圆粒与皱粒表型比', [tableBlocks[0].rowsData[0], tableBlocks[2].rowsData[0]]);

  const imageBlocks = [];
  const collectImages = (blocks) => { for (const b of blocks || []) if (b.type === 'image') imageBlocks.push(b); };
  for (const q of model.questions) {
    collectImages(q.stemBlocks);
    if (q.options) for (const it of q.options.items) collectImages(it.blocks);
    for (const s of q.subQuestions) collectImages(s.stemBlocks);
  }
  assert('8 张原图各引用 1 次且尺寸正确', imageBlocks.length === 8 && new Set(imageBlocks.map((b) => b.file)).size === 8 && imageBlocks.every((b) => PINS.imageDims[b.file] && PINS.imageDims[b.file][0] === b.width && PINS.imageDims[b.file][1] === b.height), imageBlocks.map((b) => `${b.file}@${b.width}x${b.height}`));
  assert('8 张原图均在题干区（Q10/14/15/18/19/21/22）', imageBlocks.every((b) => model.questions.some((q) => q.stemBlocks.some((x) => x.type === 'image' && x.file === b.file))), imageBlocks.map((b) => b.file));
  assert('18 个主观小问答案/解析均非空且无缺口', model.questions.slice(18).every((q) => q.subQuestions.length > 0 && q.subQuestions.every((s) => s.answerBlocks.length >= 1 && s.analysisBlocks.length >= 1 && textOf(s.answerBlocks).trim() && textOf(s.analysisBlocks).trim() && textOf(s.stemBlocks).trim())), 'subq gap');
  assert('Q22(3) 小题含 A—D 选项行（源文保留）', textOf(model.questions[21].subQuestions[2].stemBlocks).includes("A．5'-GCTTCCATGATGCACAGAC-3'") && textOf(model.questions[21].subQuestions[2].stemBlocks).includes("D．5'-CGAAGGUACUACGUGUCUG-3'"), textOf(model.questions[21].subQuestions[2].stemBlocks).slice(0, 80));
  assert('模型无 Markdown 图片/HTML 注释/外链残留', !['![', '<!--', 'http://', 'https://'].some((s) => JSON.stringify(model).includes(s)), 'leak found');
  assert('模型 source 指向 HB-006 源并带 pin', model.source && model.source.mdBytes === PINS.source.bytes && model.source.mdSha256 === PINS.source.sha256 && model.source.assetFiles === 8 && model.source.assetBytes === PINS.assets.bytes && model.source.assetManifestSha256 === PINS.assets.manifestSha256, model.source);

  const html = fs.readFileSync(INDEX, 'utf8');
  const count = (re, s = html) => (s.match(re) || []).length;
  assert('HTML 含 8 个 assets 原图引用', count(/<img src="assets\/doc-000[1-8]\.png"/g) === 8, count(/<img src="assets\/doc-000[1-8]\.png"/g));
  const examPart = html.split('<div id="exam-card-list">')[1].split('<div class="bottom-actions">')[0];
  const resultPart = html.split('<div id="result-list">')[1].split('<div class="entry-cta">')[0];
  assert('作答区 8 图、结果区 0 图', count(/<img src="assets\/doc-000[1-8]\.png"/g, examPart) === 8 && count(/<img src="assets\/doc-000[1-8]\.png"/g, resultPart) === 0, { exam: count(/<img src="assets\/doc-000[1-8]\.png"/g, examPart), result: count(/<img src="assets\/doc-000[1-8]\.png"/g, resultPart) });
  assert('HTML 3 张表格均在作答区', count(/class="md-table"/g) === 3 && count(/class="md-table"/g, examPart) === 3 && count(/class="md-table"/g, resultPart) === 0, count(/class="md-table"/g));
  assert('HTML 22 张作答卡 / 22 张结果卡 / 22 个导航', count(/class="card exam-card"/g) === 22 && count(/class="card result-card"/g) === 22 && count(/class="qnav-btn"/g) === 22, { exam: count(/class="card exam-card"/g), result: count(/class="card result-card"/g), nav: count(/class="qnav-btn"/g) });
  assert('HTML 18 个小问作答框 / 4 个自评输入 / 18 个错因选择', count(/class="subq-text"/g) === 18 && count(/class="self-score"/g) === 4 && count(/class="reason-select"/g) === 18, { subq: count(/class="subq-text"/g), self: count(/class="self-score"/g), reason: count(/class="reason-select"/g) });
  assert('HTML 含 18 道单选 ×4 选项 = 72 个 radio', count(/class="choice-input"/g) === 72, count(/class="choice-input"/g));
  assert('HTML 离线：无 http(s):// / 外链 script / link', !/https?:\/\//.test(html) && !/<script[^>]+src=/.test(html) && !/<link\b/.test(html), 'external reference found');
  assert('HTML 无 fetch / XMLHttpRequest', !/\bfetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html), 'network api found');
  assert('初始隐藏作答区与结果区', /<section id="view-exam"[^>]*hidden>/.test(html) && /<section id="view-result"[^>]*hidden>/.test(html), 'initial hidden check');
  assert('HTML 含回炉复测弹层与关键控件', ['id="retest-modal"', 'id="retest-question"', 'id="retest-feedback"', 'id="retest-submit"', 'id="retest-close"', 'id="review-summary"', 'id="res-review-line"'].every((s) => html.includes(s)), 'missing retest controls');
  assert('HTML 含回炉复测初始隐藏态', /<div class="modal" id="retest-modal" hidden /.test(html) && /<div class="retest-feedback" id="retest-feedback" hidden>/.test(html), 'retest initial hidden');
  assert('HTML 不含旧版手动标记已回炉按钮/字段', !html.includes('data-review-done-q') && !html.includes('reviewDone') && html.includes('data-retest-open'), 'legacy mark found');
  const assetFiles = fs.readdirSync(path.join(ROOT, 'assets')).filter((f) => fs.statSync(path.join(ROOT, 'assets', f)).isFile()).sort();
  let assetBytes = 0;
  const manifest = [];
  for (const f of assetFiles) { const buf = fs.readFileSync(path.join(ROOT, 'assets', f)); assetBytes += buf.length; manifest.push(`${f}:${buf.length}:${sha256(buf)}`); }
  const manifestSha = sha256(Buffer.from(manifest.join('\n'), 'utf8'));
  assert('v41 assets 8 文件 2,064,315 B 清单一致', assetFiles.length === PINS.assets.files && assetBytes === PINS.assets.bytes && manifestSha === PINS.assets.manifestSha256, { files: assetFiles.length, bytes: assetBytes, manifestSha });
  const refFiles = [...html.matchAll(/<img src="assets\/(doc-000[1-8]\.png)"/g)].map((m) => m[1]).sort();
  assert('HTML 8 图引用无重复且与 assets 清单一一对应', refFiles.length === 8 && new Set(refFiles).size === 8 && JSON.stringify(refFiles) === JSON.stringify(assetFiles), { refs: refFiles.length, unique: new Set(refFiles).size });
  return { model, html, h, buildReport: report };
}

function runtimeChecks(staticResult) {
  return (async () => {
    const { model } = staticResult;
    const startedAt = Date.now();
    const { proc, userDir, wsUrl } = await launch();
    const cdp = new CDP(wsUrl);
    await cdp.connect();
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params) => cdp.send(method, params, sessionId);
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 980, deviceScaleFactor: 1, mobile: false });
    const pageErrors = [];
    const consoleErrors = [];
    cdp.onEvent = (ev) => {
      if (ev.method === 'Runtime.exceptionThrown') pageErrors.push(ev.params.exceptionDetails.text + ' ' + (ev.params.exceptionDetails.exception?.description || ''));
      if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error') consoleErrors.push(ev.params.entry.text);
    };
    async function evalJS(expression) {
      const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (res.exceptionDetails) throw new Error('页面脚本异常：' + (res.exceptionDetails.exception?.description || res.exceptionDetails.text));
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
    async function click(selector, label) {
      const ok = await evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; if (el.disabled) return 'disabled'; el.click(); return true; })()`);
      if (ok !== true) throw new Error('点击失败 ' + (label || selector) + '：' + JSON.stringify(ok));
      await sleep(80);
    }
    async function text(selector) {
      return evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); return el ? el.textContent.trim() : null; })()`);
    }
    async function state() {
      return evalJS(`(() => { const raw = localStorage.getItem(${JSON.stringify(STORAGE_KEY)}); return raw ? JSON.parse(raw) : null; })()`);
    }
    async function screenshot(name) {
      const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      const file = path.join(SCREEN_DIR, name);
      fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
      return { file: 'reports/' + name, bytes: fs.statSync(file).size };
    }
    const steps = [];
    const screenshots = [];
    const addStep = (step, detail) => steps.push({ step, ...detail });
    try {
      await send('Page.navigate', { url: INDEX_URL });
      await waitFor(`document.readyState === 'complete' && document.body && document.body.dataset.view === 'entry' && !!document.getElementById('btn-start')`, 15000, '入口页加载');
      await evalJS(`localStorage.removeItem(${JSON.stringify(STORAGE_KEY)}); true`);
      await send('Page.reload', { ignoreCache: true });
      await waitFor(`document.readyState === 'complete' && document.body && document.body.dataset.view === 'entry' && document.querySelectorAll('#exam-card-list .exam-card').length === 22`, 15000, '清空状态后入口页');
      await waitFor(`document.images.length === 8 && Array.from(document.images).every(i => i.complete && i.naturalWidth > 0)`, 15000, '8 张图片加载完成');

      const entry = {
        view: await evalJS('document.body.dataset.view'),
        h1: await text('h1'),
        notice: await text('#view-entry .notice'),
        startText: await text('#btn-start'),
        imgCount: await evalJS('document.images.length'),
        imgLoaded: await evalJS('Array.from(document.images).filter(i => i.complete && i.naturalWidth > 0).length'),
        cardCount: await evalJS("document.querySelectorAll('#exam-card-list .exam-card').length"),
        navCount: await evalJS("document.querySelectorAll('#qnav .qnav-btn').length"),
        subqCount: await evalJS("document.querySelectorAll('.subq-text').length"),
      };
      assert('入口页 h1 含 2026 湖北生物', entry.h1.includes('2026 湖北生物'), entry.h1);
      assert('入口页声明可重做原题/提交复测且不写 P-204', entry.notice.includes('重做原题') && entry.notice.includes('提交复测') && entry.notice.includes('不写 P-204') && entry.notice.includes('不等同于官方掌握') && entry.notice.includes('非选择题只自评，不进复测'), entry.notice);
      assert('入口页显示 75:00 开始按钮', entry.startText.includes('开始考试') && entry.startText.includes('75:00'), entry.startText);
      assert('入口页 8 图全部加载', entry.imgCount === 8 && entry.imgLoaded === 8, { count: entry.imgCount, loaded: entry.imgLoaded });
      assert('入口页 22 题卡 / 22 导航 / 18 小问框', entry.cardCount === 22 && entry.navCount === 22 && entry.subqCount === 18, { card: entry.cardCount, nav: entry.navCount, subq: entry.subqCount });
      screenshots.push(await screenshot('edge-entry.png'));
      addStep('entry-loaded', entry);

      const timerBefore = await text('#exam-timer');
      await click('#btn-start', '开始考试');
      await waitFor(`document.body.dataset.view === 'exam' && !document.getElementById('exam-q1').hidden`, 8000, '进入作答视图');
      await sleep(1300);
      const timerAfter = await text('#exam-timer');
      const exam = {
        view: await evalJS('document.body.dataset.view'),
        timerState: await text('#timer-state'),
        timerBefore,
        timerAfter,
        current: await evalJS(`document.querySelector('#qnav .qnav-btn[data-current="true"]').getAttribute('data-goto')`),
        visibleCards: await evalJS("Array.from(document.querySelectorAll('#exam-card-list .exam-card')).filter(c => !c.hidden).map(c => c.getAttribute('data-exam-q'))"),
        progress: await text('#exam-progress'),
      };
      assert('点击开始后进入 exam 视图', exam.view === 'exam', exam.view);
      assert('计时器进入计时中', exam.timerState === '计时中', exam.timerState);
      assert('计时 1.3 秒后倒计时下降', exam.timerAfter !== exam.timerBefore && /^7[45]:\d\d$/.test(exam.timerAfter), { before: exam.timerBefore, after: exam.timerAfter });
      assert('初始只显示第 1 题', exam.current === '1' && JSON.stringify(exam.visibleCards) === JSON.stringify(['1']), exam.visibleCards);
      assert('初始进度已答 0/22', exam.progress === '已答 0/22', exam.progress);
      screenshots.push(await screenshot('edge-exam-q1.png'));
      addStep('exam-started', exam);

      const key = Object.fromEntries(model.exam.answerKey.split(',').map((a, i) => [i + 1, a]));
      for (let n = 1; n <= 18; n++) {
        if (n === 2 || n === 17) continue;
        await click(`input.choice-input[data-choice-q="${n}"][data-choice-value="${key[n]}"]`, `Q${n}=${key[n]}`);
      }
      await click('input.choice-input[data-choice-q="2"][data-choice-value="A"]', 'Q2=A（故意错选，正确 C）');
      await evalJS(`(() => { const ta = document.querySelector('.subq-text[data-text-q="19"][data-subq="1"]'); ta.value = '测试作答：聚乙二醇（PEG）'; ta.dispatchEvent(new Event('input', { bubbles: true })); const tb = document.querySelector('.subq-text[data-text-q="19"][data-subq="2"]'); tb.value = '测试作答：A、C、F'; tb.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await sleep(120);
      const progressAfter = await text('#exam-progress');
      assert('作答 16 单选（Q17 留空）+ Q19 两小问后进度 18/22', progressAfter === '已答 18/22', progressAfter);
      await click('#qnav .qnav-btn[data-goto="19"]', '导航到 Q19');
      await waitFor(`!document.getElementById('exam-q19').hidden && document.querySelector('#qnav .qnav-btn[data-current="true"]').getAttribute('data-goto') === '19'`, 5000, '切到 Q19');
      screenshots.push(await screenshot('edge-exam-q19.png'));
      await click('#btn-next', '下一题 Q20');
      assert('下一题到 Q20', await evalJS(`!document.getElementById('exam-q20').hidden`), 'Q20 hidden');
      await click('#btn-prev', '上一题 Q19');
      assert('上一题回 Q19', await evalJS(`!document.getElementById('exam-q19').hidden`), 'Q19 hidden');
      await click('#qnav .qnav-btn[data-goto="7"]', '导航到 Q7（表格题）');
      await waitFor(`!document.getElementById('exam-q7').hidden`, 4000, '切到 Q7');
      const q7 = {
        rows: await evalJS(`document.querySelectorAll('#exam-q7 table.md-table tr').length`),
        hasRate: await evalJS(`document.querySelector('#exam-q7 table.md-table').textContent.includes('6.3×10-6')`),
      };
      assert('Q7 表格渲染 3 行并含 6.3×10-6', q7.rows === 3 && q7.hasRate, q7);
      screenshots.push(await screenshot('edge-exam-q7.png'));
      await click('#qnav .qnav-btn[data-goto="15"]', '导航到 Q15（图表题）');
      await waitFor(`!document.getElementById('exam-q15').hidden && Array.from(document.querySelectorAll('#exam-q15 img')).every(i => i.complete && i.naturalWidth > 0)`, 4000, '切到 Q15 且图已加载');
      const q15 = {
        rows: await evalJS(`document.querySelectorAll('#exam-q15 table.md-table tr').length`),
        hasGraftRow: await evalJS(`document.querySelector('#exam-q15 table.md-table').textContent.includes('突变体') && document.querySelector('#exam-q15 table.md-table').textContent.includes('建立')`),
        imgCount: await evalJS(`document.querySelectorAll('#exam-q15 .fig img').length`),
        imgWidth: await evalJS(`document.querySelector('#exam-q15 .fig img').naturalWidth`),
      };
      assert('Q15 表格渲染 5 行并含嫁接数据 + 图 doc-0003 已加载', q15.rows === 5 && q15.hasGraftRow && q15.imgCount === 1 && q15.imgWidth === 487, q15);
      screenshots.push(await screenshot('edge-exam-q15.png'));
      await click('#qnav .qnav-btn[data-goto="1"]', '回到 Q1');
      await sleep(300);
      const timerBeforeReload = await text('#exam-timer');
      const stateBeforeReload = await state();
      addStep('answered-and-navigated', { progress: progressAfter, stateBeforeReload: { choicesCount: Object.keys(stateBeforeReload.choices).length, texts19: stateBeforeReload.texts['19'], current: stateBeforeReload.current } });

      await send('Page.reload', { ignoreCache: true });
      await waitFor(`document.readyState === 'complete' && document.body && document.body.dataset.view === 'exam' && !document.getElementById('exam-q1').hidden`, 15000, '刷新恢复作答视图');
      await sleep(350);
      const restored = {
        view: await evalJS('document.body.dataset.view'),
        choice1: await evalJS(`document.querySelector('input.choice-input[data-choice-q="1"]:checked')?.value || null`),
        choice2: await evalJS(`document.querySelector('input.choice-input[data-choice-q="2"]:checked')?.value || null`),
        choice17: await evalJS(`document.querySelector('input.choice-input[data-choice-q="17"]:checked')?.value || null`),
        text19a: await evalJS(`document.querySelector('.subq-text[data-text-q="19"][data-subq="1"]').value`),
        text19b: await evalJS(`document.querySelector('.subq-text[data-text-q="19"][data-subq="2"]').value`),
        progress: await text('#exam-progress'),
        timer: await text('#exam-timer'),
        timerBeforeReload,
        state: await state(),
      };
      assert('刷新后仍在 exam 视图', restored.view === 'exam', restored.view);
      assert('刷新后 Q1/Q2 选项恢复且 Q17 未答', restored.choice1 === 'A' && restored.choice2 === 'A' && restored.choice17 === null, { q1: restored.choice1, q2: restored.choice2, q17: restored.choice17 });
      assert('刷新后 Q19 文字作答恢复', restored.text19a === '测试作答：聚乙二醇（PEG）' && restored.text19b === '测试作答：A、C、F', { a: restored.text19a, b: restored.text19b });
      assert('刷新后进度仍 18/22', restored.progress === '已答 18/22', restored.progress);
      assert('刷新后计时未重置（未回到 75:00）', restored.timer !== '75:00' && restored.state.started === true, { timer: restored.timer });
      assert('刷新后状态已答 17 个单选', Object.keys(restored.state.choices).length === 17, Object.keys(restored.state.choices).length);
      addStep('refresh-restore', { timer: restored.timer, progress: restored.progress });

      await click('#btn-submit', '打开交卷确认');
      await waitFor(`!document.getElementById('submit-modal').hidden`, 4000, '交卷弹层显示');
      const modalText = await text('#submit-modal-text');
      assert('交卷弹层提示客观题未答 1 题、主观题未填 16 小问', modalText.includes('客观题未答 1 题') && modalText.includes('主观题未填 16 个小问'), modalText);
      await click('#cancel-submit', '取消交卷');
      assert('取消交卷后弹层隐藏且仍在 exam', await evalJS(`document.getElementById('submit-modal').hidden && document.body.dataset.view === 'exam'`), 'cancel failed');
      await click('#btn-submit', '再次打开交卷确认');
      await click('#confirm-submit', '确认交卷');
      await waitFor(`document.body.dataset.view === 'result' && document.getElementById('res-objective').textContent.includes('32 / 36')`, 8000, '进入结果视图');
      await sleep(250);
      const result = {
        view: await evalJS('document.body.dataset.view'),
        objective: await text('#res-objective'),
        subjective: await text('#res-subjective'),
        total: await text('#res-total'),
        correct: await text('#res-correct'),
        status: await text('#res-status'),
        timer: await text('#exam-timer'),
        timerState: await text('#timer-state'),
        verdictQ1: await text('[data-verdict-q="1"]'),
        verdictQ2: await text('[data-verdict-q="2"]'),
        verdictQ17: await text('[data-verdict-q="17"]'),
        yourQ2: await text('[data-your-q="2"]'),
        reasonBoxQ1Hidden: await evalJS(`document.querySelector('[data-reason-box-q="1"]').hidden`),
        reasonBoxQ2Hidden: await evalJS(`document.querySelector('[data-reason-box-q="2"]').hidden`),
        reviewItems: await evalJS(`document.querySelectorAll('#review-list li').length`),
        reviewText: await text('#review-list'),
        reviewSummary: await text('#review-summary'),
        reviewLine: await text('#res-review-line'),
        reviewHasOpenButtons: await evalJS(`document.querySelectorAll('#review-list [data-retest-open]').length`),
        imgCount: await evalJS('document.images.length'),
        imgLoaded: await evalJS('Array.from(document.images).filter(i => i.complete && i.naturalWidth > 0).length'),
        state: await state(),
      };
      assert('交卷后进入 result 视图', result.view === 'result', result.view);
      assert('单选自动判分 32/36', result.objective === '32 / 36', result.objective);
      assert('非选择题初始自评 0/64，总分 32/100', result.subjective === '0 / 64' && result.total === '32 / 100', { subj: result.subjective, total: result.total });
      assert('单选统计对 16 / 错 1 / 未答 1', result.correct === '对 16 · 错 1 · 未答 1', result.correct);
      assert('结果页注明 16 分显示假设', result.status.includes('非选择题不自动判分') && result.status.includes('每题 2 分') && result.status.includes('各 16 分显示') && result.status.includes('源未逐题标分'), result.status);
      assert('交卷后计时器显示已交卷', result.timer === '已交卷' && result.timerState === '已交卷', { timer: result.timer, state: result.timerState });
      assert('Q1 判正确 / Q2 判错误 / Q17 判未作答', result.verdictQ1 === '正确' && result.verdictQ2 === '错误' && result.verdictQ17 === '未作答', { q1: result.verdictQ1, q2: result.verdictQ2, q17: result.verdictQ17 });
      assert('Q2 显示我的答案 A 且错因框可见；Q1 错因框隐藏', result.yourQ2 === 'A' && result.reasonBoxQ2Hidden === false && result.reasonBoxQ1Hidden === true, { yourQ2: result.yourQ2, box2Hidden: result.reasonBoxQ2Hidden, box1Hidden: result.reasonBoxQ1Hidden });
      assert('待回炉清单 2 项（Q2/Q17）', result.reviewItems === 2 && result.reviewText.includes('Q2') && result.reviewText.includes('Q17') && result.reviewText.includes('R2_RELEARN'), result.reviewText);
      assert('待回炉初始状态：2 个复测按钮、0 通过', result.reviewHasOpenButtons === 2 && result.reviewSummary === '待回炉 2 · 已通过 0' && result.reviewLine.includes('待回炉 2 题 · 已通过 0 题') && result.reviewText.includes('进入回炉复测'), { summary: result.reviewSummary, line: result.reviewLine, buttons: result.reviewHasOpenButtons });
      assert('结果视图 8 图全部加载', result.imgCount === 8 && result.imgLoaded === 8, { count: result.imgCount, loaded: result.imgLoaded });
      assert('提交状态已写入 localStorage', result.state.submitted === true && result.state.choices['2'] === 'A' && !result.state.choices['17'], { submitted: result.state.submitted, q17: result.state.choices['17'] });
      screenshots.push(await screenshot('edge-result.png'));
      addStep('submitted-result', { objective: result.objective, correct: result.correct, reviewItems: result.reviewItems });

      await evalJS(`(() => { const sel = document.querySelector('.reason-select[data-reason-q="2"]'); sel.value = 'reading'; sel.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
      await sleep(120);
      assert('Q2 错因写入 reading 并显示审题失误', (await text('#review-list')).includes('审题失误') && (await state()).reasons['2'] === 'reading', await state().then((s) => s.reasons));

      await click('button[data-retest-open="2"]', '打开 Q2 回炉复测');
      await waitFor(`!document.getElementById('retest-modal').hidden && document.querySelectorAll('#retest-question input[type="radio"]').length === 4`, 5000, 'Q2 回炉复测弹层');
      const retestOpen = {
        title: await text('#retest-title'),
        sub: await text('#retest-sub'),
        radios: await evalJS(`document.querySelectorAll('#retest-question input[type="radio"]').length`),
        checked: await evalJS(`document.querySelectorAll('#retest-question input[type="radio"]:checked').length`),
        feedbackHidden: await evalJS(`document.getElementById('retest-feedback').hidden`),
        originalChoice: await evalJS(`document.querySelector('input.choice-input[data-choice-q="2"]:checked')?.value || null`),
        cloneName: await evalJS(`document.querySelector('#retest-question input[type="radio"]').name`),
        cloneChoiceCount: await evalJS(`document.querySelectorAll('#retest-question input[type="radio"]').length`),
      };
      assert('Q2 复测弹层：标题/原定复测日/4 选项/无默认选中/无反馈', retestOpen.title.includes('Q2') && retestOpen.sub.includes('原定复测') && retestOpen.sub.includes('审题失误') && retestOpen.radios === 4 && retestOpen.checked === 0 && retestOpen.feedbackHidden === true, retestOpen);
      assert('复测克隆不污染原作答单选组', retestOpen.originalChoice === 'A' && retestOpen.cloneName === 'retest-q2', { originalChoice: retestOpen.originalChoice, cloneName: retestOpen.cloneName });

      await click('#retest-submit', '未选直接提交复测');
      await sleep(100);
      const retestEmpty = {
        feedback: await text('#retest-feedback'),
        cls: await evalJS(`document.getElementById('retest-feedback').className`),
        state: await state(),
      };
      assert('未选答案提交：提示先选择且不记入复测记录', retestEmpty.feedback.includes('请先选择一个答案') && retestEmpty.cls.includes('warn') && (!retestEmpty.state.review || !retestEmpty.state.review['2'] || retestEmpty.state.review['2'].attempts.length === 0), retestEmpty);

      await click('#retest-question input[type="radio"][value="B"]', 'Q2 复测选 B（错）');
      await click('#retest-submit', '提交 Q2 第 1 次复测（错）');
      await waitFor(`document.getElementById('retest-feedback').className.includes('fail')`, 4000, 'Q2 复测未通过反馈');
      const retestFail = {
        feedback: await text('#retest-feedback'),
        cls: await evalJS(`document.getElementById('retest-feedback').className`),
        submitText: await text('#retest-submit'),
        submitDisabled: await evalJS(`document.getElementById('retest-submit').disabled`),
        reviewText: await text('#review-list'),
        summary: await text('#review-summary'),
        state: await state(),
      };
      assert('Q2 第 1 次复测选 B 判未通过并记录 1 次', retestFail.feedback.includes('未通过') && retestFail.feedback.includes('你的答案 B') && retestFail.feedback.includes('正确答案 C') && retestFail.feedback.includes('第 1 次复测未通过') && retestFail.cls.includes('fail'), retestFail.feedback);
      assert('Q2 未通过后状态：未通过 1 次、仍待回炉、按钮可再次提交', retestFail.submitDisabled === false && retestFail.submitText === '再次提交复测' && retestFail.state.review['2'].passed === false && retestFail.state.review['2'].attempts.length === 1 && retestFail.state.review['2'].attempts[0].choice === 'B' && retestFail.state.review['2'].attempts[0].correct === false && retestFail.summary === '待回炉 2 · 已通过 0' && retestFail.reviewText.includes('已复测 1 次 · 未通过') && retestFail.reviewText.includes('继续回炉复测'), { submitText: retestFail.submitText, review: retestFail.state.review['2'], summary: retestFail.summary });
      screenshots.push(await screenshot('edge-retest-q2-fail.png'));
      addStep('retest-q2-fail', { attempts: retestFail.state.review['2'].attempts.length, summary: retestFail.summary });

      await click('#retest-question input[type="radio"][value="C"]', 'Q2 复测选 C（对）');
      await click('#retest-submit', '提交 Q2 第 2 次复测（对）');
      await waitFor(`document.getElementById('retest-feedback').className.includes('pass')`, 4000, 'Q2 复测通过反馈');
      const retestPass = {
        feedback: await text('#retest-feedback'),
        submitText: await text('#retest-submit'),
        submitDisabled: await evalJS(`document.getElementById('retest-submit').disabled`),
        q2OpenButtons: await evalJS(`document.querySelectorAll('#review-list [data-retest-open="2"]').length`),
        reviewText: await text('#review-list'),
        summary: await text('#review-summary'),
        line: await text('#res-review-line'),
        state: await state(),
      };
      assert('Q2 第 2 次复测选 C 通过并写明第 2 次', retestPass.feedback.includes('通过') && retestPass.feedback.includes('你的答案 C') && retestPass.feedback.includes('第 2 次复测通过'), retestPass.feedback);
      assert('Q2 通过后状态：passed/2 次记录/按钮禁用', retestPass.submitDisabled === true && retestPass.submitText === '已通过' && retestPass.state.review['2'].passed === true && typeof retestPass.state.review['2'].passedAt === 'number' && retestPass.state.review['2'].attempts.length === 2 && retestPass.state.review['2'].attempts[0].choice === 'B' && retestPass.state.review['2'].attempts[1].choice === 'C' && retestPass.state.review['2'].attempts[1].correct === true, retestPass.state.review['2']);
      assert('Q2 通过后清单与汇总：待回炉 1 / 已通过 1', retestPass.summary === '待回炉 1 · 已通过 1' && retestPass.line.includes('待回炉 1 题 · 已通过 1 题') && retestPass.reviewText.includes('Q2') && retestPass.reviewText.includes('已通过 ✓ · 复测 2 次') && retestPass.q2OpenButtons === 0, { summary: retestPass.summary, line: retestPass.line, review: retestPass.reviewText, q2OpenButtons: retestPass.q2OpenButtons });
      screenshots.push(await screenshot('edge-retest-q2-pass.png'));
      addStep('retest-q2-pass', { attempts: retestPass.state.review['2'].attempts.length, summary: retestPass.summary });

      await click('#retest-close', '关闭 Q2 复测弹层');
      await waitFor(`document.getElementById('retest-modal').hidden && document.getElementById('retest-question').children.length === 0`, 4000, '关复测弹层并清空克隆');
      await waitFor(`document.images.length === 8`, 4000, '关闭后回到 8 图');
      assert('关闭复测后清空克隆且 8 图保持', await evalJS(`document.getElementById('retest-modal').hidden && document.getElementById('retest-question').children.length === 0 && document.images.length === 8`), await evalJS(`document.images.length`));

      await click('button[data-retest-open="17"]', '打开 Q17 回炉复测');
      await waitFor(`!document.getElementById('retest-modal').hidden && document.querySelectorAll('#retest-question input[type="radio"]').length === 4`, 5000, 'Q17 回炉复测弹层');
      assert('Q17 复测弹层：标题 Q17、未选错因、4 选项', (await text('#retest-title')).includes('Q17') && (await text('#retest-sub')).includes('未选错因') && await evalJS(`document.querySelectorAll('#retest-question input[type="radio"]').length === 4`), await text('#retest-title'));
      await click('#retest-question input[type="radio"][value="C"]', 'Q17 复测选 C（对）');
      await click('#retest-submit', '提交 Q17 第 1 次复测（对）');
      await waitFor(`document.getElementById('retest-feedback').className.includes('pass')`, 4000, 'Q17 复测通过反馈');
      const retestQ17 = {
        feedback: await text('#retest-feedback'),
        summary: await text('#review-summary'),
        line: await text('#res-review-line'),
        reviewText: await text('#review-list'),
        state: await state(),
      };
      assert('Q17 第 1 次复测选 C 通过并记录', retestQ17.feedback.includes('第 1 次复测通过') && retestQ17.state.review['17'].passed === true && retestQ17.state.review['17'].attempts.length === 1 && retestQ17.state.review['17'].attempts[0].choice === 'C' && retestQ17.state.review['17'].attempts[0].correct === true, retestQ17.state.review['17']);
      assert('全部回炉通过后汇总：待回炉 0 / 已通过 2', retestQ17.summary === '待回炉 0 · 已通过 2' && retestQ17.line.includes('待回炉 0 题 · 已通过 2 题') && retestQ17.reviewText.includes('Q17') && retestQ17.reviewText.includes('已通过 ✓ · 复测 1 次'), { summary: retestQ17.summary, line: retestQ17.line });
      await click('#retest-close', '关闭 Q17 复测弹层');
      await waitFor(`document.getElementById('retest-modal').hidden`, 4000, '关闭 Q17 复测弹层');

      await evalJS(`(() => { const inp = document.querySelector('.self-score[data-self-q="19"]'); inp.value = '11'; inp.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await sleep(150);
      const scored = { subjective: await text('#res-subjective'), total: await text('#res-total'), state: await state() };
      assert('Q19 自评 11 分后非选择题 11/64、总分 43/100', scored.subjective === '11 / 64' && scored.total === '43 / 100' && scored.state.selfScores['19'] === 11, { subjective: scored.subjective, total: scored.total, self19: scored.state.selfScores['19'] });
      await evalJS(`(() => { const inp = document.querySelector('.self-score[data-self-q="19"]'); inp.value = '99'; inp.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await sleep(120);
      assert('自评超过题分被夹到 16', (await state()).selfScores['19'] === 16, (await state()).selfScores['19']);
      await evalJS(`(() => { const inp = document.querySelector('.self-score[data-self-q="19"]'); inp.value = '11'; inp.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await sleep(180);
      const reviewedResult = {
        total: await text('#res-total'),
        subjective: await text('#res-subjective'),
        summary: await text('#review-summary'),
        line: await text('#res-review-line'),
        reviewText: await text('#review-list'),
        openButtons: await evalJS(`document.querySelectorAll('#review-list [data-retest-open]').length`),
        imgCount: await evalJS('document.images.length'),
        imgLoaded: await evalJS('Array.from(document.images).filter(i => i.complete && i.naturalWidth > 0).length'),
      };
      assert('回炉后总分保持 43/100、无待回炉入口', reviewedResult.total === '43 / 100' && reviewedResult.subjective === '11 / 64' && reviewedResult.summary === '待回炉 0 · 已通过 2' && reviewedResult.openButtons === 0 && reviewedResult.line.includes('已通过 2 题'), reviewedResult);
      assert('回炉后结果页 8 图仍全部加载', reviewedResult.imgCount === 8 && reviewedResult.imgLoaded === 8, { count: reviewedResult.imgCount, loaded: reviewedResult.imgLoaded });
      screenshots.push(await screenshot('edge-result-reviewed.png'));
      addStep('review-retest-complete', { q2: '2 次通过（B 错→C 对）', q17: '1 次通过（C 对）', q19Self: '11/16', total: reviewedResult.total, summary: reviewedResult.summary });

      await send('Page.reload', { ignoreCache: true });
      await waitFor(`document.readyState === 'complete' && document.body && document.body.dataset.view === 'result' && document.getElementById('res-total').textContent.includes('43 / 100')`, 15000, '刷新恢复结果视图');
      await sleep(300);
      const restoredResult = {
        view: await evalJS('document.body.dataset.view'),
        total: await text('#res-total'),
        subjective: await text('#res-subjective'),
        review: await text('#review-list'),
        summary: await text('#review-summary'),
        line: await text('#res-review-line'),
        self19: await evalJS(`document.querySelector('.self-score[data-self-q="19"]').value`),
        reason2: await evalJS(`document.querySelector('.reason-select[data-reason-q="2"]').value`),
        modalHidden: await evalJS(`document.getElementById('retest-modal').hidden`),
        retestChildren: await evalJS(`document.getElementById('retest-question').children.length`),
        openButtons: await evalJS(`document.querySelectorAll('#review-list [data-retest-open]').length`),
        state: await state(),
        imgCount: await evalJS('document.images.length'),
        imgLoaded: await evalJS('Array.from(document.images).filter(i => i.complete && i.naturalWidth > 0).length'),
      };
      assert('刷新后仍在 result 且总分 43/100 保持', restoredResult.view === 'result' && restoredResult.total === '43 / 100' && restoredResult.subjective === '11 / 64', { view: restoredResult.view, total: restoredResult.total, subjective: restoredResult.subjective });
      assert('刷新后错因/自评/复测通过记录保持', restoredResult.self19 === '11' && restoredResult.reason2 === 'reading' && restoredResult.review.includes('审题失误') && restoredResult.review.includes('Q2') && restoredResult.review.includes('已通过 ✓ · 复测 2 次') && restoredResult.review.includes('Q17') && restoredResult.review.includes('已通过 ✓ · 复测 1 次') && restoredResult.state.review['2'].passed === true && restoredResult.state.review['2'].attempts.length === 2 && restoredResult.state.review['17'].passed === true && restoredResult.state.review['17'].attempts.length === 1, { self19: restoredResult.self19, reason2: restoredResult.reason2, q2: restoredResult.state.review['2'], q17: restoredResult.state.review['17'] });
      assert('刷新后汇总保持 0 待回炉 / 2 通过且无复测入口', restoredResult.summary === '待回炉 0 · 已通过 2' && restoredResult.line.includes('待回炉 0 题 · 已通过 2 题') && restoredResult.openButtons === 0, { summary: restoredResult.summary, line: restoredResult.line, openButtons: restoredResult.openButtons });
      assert('刷新后复测弹层隐藏且无克隆残留', restoredResult.modalHidden === true && restoredResult.retestChildren === 0, { modalHidden: restoredResult.modalHidden, children: restoredResult.retestChildren });
      assert('刷新后结果页 8 图全部加载', restoredResult.imgCount === 8 && restoredResult.imgLoaded === 8, { count: restoredResult.imgCount, loaded: restoredResult.imgLoaded });
      addStep('result-refresh-restore', { total: restoredResult.total, summary: restoredResult.summary });

      await click('#btn-restart', '打开重做确认');
      await waitFor(`!document.getElementById('restart-modal').hidden`, 4000, '重做弹层显示');
      await click('#confirm-restart', '确认清空并重来');
      await waitFor(`document.body.dataset.view === 'entry' && localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) === null`, 8000, '重置回入口');
      assert('重新作答清空记录并回入口', await evalJS(`document.body.dataset.view === 'entry' && document.getElementById('exam-timer').textContent === '75:00'`), await evalJS(`document.getElementById('exam-timer').textContent`));
      addStep('reset-entry', { view: 'entry' });

      assert('运行期无 page error', pageErrors.length === 0, pageErrors);
      assert('运行期无 console error', consoleErrors.length === 0, consoleErrors);

      const report = {
        schema: 'p209/exam-runtime-report/v1',
        runDate: BASE_DATE,
        result: 'PASS',
        assertions: assertions.length,
        passed: assertions.filter((a) => a.ok).length,
        edge: (() => { try { return execFileSync(EDGE, ['--version'], { encoding: 'utf8' }).trim(); } catch (e) { return 'Microsoft Edge'; } })(),
        steps,
        screenshots: screenshots.map((s) => s.file),
        pageErrors,
        consoleErrors,
        assertionsDetail: assertions,
        durationMs: Date.now() - startedAt,
      };
      fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8');
      return report;
    } finally {
      cdp.close();
      try { proc.kill(); } catch (e) {}
      await sleep(200);
      try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
    }
  })();
}

async function main() {
  try {
    const staticResult = staticChecks();
    const report = await runtimeChecks(staticResult);
    console.log('P209_V41_BIO_EXAM_VERIFY PASS ' + report.passed + '/' + report.assertions);
    console.log('data ' + staticResult.h.data.slice(0, 16) + ' html ' + staticResult.h.html.slice(0, 16) + ' edge ' + report.edge);
  } catch (e) {
    console.error('P209_V41_BIO_EXAM_VERIFY FAIL: ' + e.stack);
    try {
      fs.mkdirSync(SCREEN_DIR, { recursive: true });
      const failReport = { schema: 'p209/exam-runtime-report/v1', runDate: BASE_DATE, result: 'FAIL', error: String(e.stack || e), assertions };
      fs.writeFileSync(REPORT, JSON.stringify(failReport, null, 2) + '\n', 'utf8');
    } catch (e2) {}
    process.exit(1);
  }
}
main();
