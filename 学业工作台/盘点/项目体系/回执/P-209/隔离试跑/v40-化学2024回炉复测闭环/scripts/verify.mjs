import { spawn, spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const V37 = path.resolve(HERE, '../../v37-化学2024整卷schema统一');
const BUILD = path.join(HERE, 'build.mjs');
const INDEX = path.join(ROOT, 'index.html');
const DATA = path.join(ROOT, 'data/exam-model-v1.json');
const REPORT = path.join(ROOT, 'reports/verify-report.json');
const BUILD_REPORT = path.join(ROOT, 'reports/build-report.json');
const SCREEN_DIR = path.join(ROOT, 'reports');
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const INDEX_URL = pathToFileURL(INDEX).href;
const STORAGE_KEY = 'p209-v40-chem2024-exam-v1';
const BASE_DATE = '2027-01-01';
const PINS = {
  v37Data: { bytes: 421958, sha256: '5187f9938690cf6408e46e72c28d27c259d9f9370d7d239970d0e356cbc8413d' },
  assets: { files: 325, bytes: 706475, manifestSha256: '44cc9a8d015ccfb03cf2d71baa6005c37c953b883d65eb4dd9990ac8431e57f0' },
  answers: 'C,D,B,B,A,B,A,B,D,C,C,D,C,B,B',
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
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v40-cdp-'));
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

  const srcBuf = fs.readFileSync(path.join(V37, 'data/question-sample-v2.json'));
  assert('v37 data pin 未变', srcBuf.length === PINS.v37Data.bytes && sha256(srcBuf) === PINS.v37Data.sha256, { bytes: srcBuf.length, sha: sha256(srcBuf) });
  const src = JSON.parse(srcBuf.toString('utf8'));
  const model = readJson(DATA);
  const report = readJson(BUILD_REPORT);
  assert('build-report result PASS', report.result === 'PASS', report.result);
  assert('build-report 输出哈希与文件一致', report.output.data.sha256 === h.data && report.output.html.sha256 === h.html, report.output);
  assert('v40 模型版本/存储键/回炉配置正确', model.version === 'v40-chem2024-exam-v1' && model.exam.storageKey === STORAGE_KEY && model.exam.review && model.exam.review.rule === 'R2_RELEARN' && model.exam.review.dueOffsetHours === 24 && model.exam.review.storage === 'localStorage-only', { version: model.version, storageKey: model.exam.storageKey, review: model.exam.review });
  assert('build-report 声明回炉复测能力', report.features && report.features.examLoop === true && report.features.reviewRetest === true, report.features);
  assert('模型题数 19', model.questions.length === 19, model.questions.length);
  assert('模型分值 100 / 时长 75', model.exam.totalScore === 100 && model.exam.durationMinutes === 75 && model.exam.durationMs === 4500000, { total: model.exam.totalScore, min: model.exam.durationMinutes });
  assert('模型题型 15 单选 + 4 简答', model.questions.filter((q) => q.answerKind === 'single-choice').length === 15 && model.questions.filter((q) => q.answerKind === 'reference-answer').length === 4, model.questions.map((q) => q.answerKind).join(','));
  assert('模型答案序列与源一致', model.exam.answerKey === PINS.answers && model.exam.answerKey === src.questions.slice(0, 15).map((q) => q.answer).join(','), model.exam.answerKey);
  assert('模型小问 19 个（6/3/4/6）', JSON.stringify(model.questions.slice(15).map((q) => q.subQuestions.length)) === JSON.stringify([6, 3, 4, 6]), model.questions.slice(15).map((q) => q.subQuestions.length));
  for (let i = 0; i < 19; i++) {
    const a = src.questions[i];
    const b = model.questions[i];
    assert(`Q${a.question} 题面/选项/答案/解析内容与源深等`,
      JSON.stringify(a.stemBlocks) === JSON.stringify(b.stemBlocks) &&
      JSON.stringify(a.options) === JSON.stringify(b.options) &&
      JSON.stringify(a.answerBlocks) === JSON.stringify(b.answerBlocks) &&
      JSON.stringify(a.analysisBlocks) === JSON.stringify(b.analysisBlocks) &&
      JSON.stringify(a.subQuestions.map((s) => [s.no, s.label, s.stemBlocks, s.answerBlocks, s.analysisBlocks])) === JSON.stringify(b.subQuestions.map((s) => [s.no, s.label, s.stemBlocks, s.answerBlocks, s.analysisBlocks])) &&
      a.answer === b.answer && a.score === b.score && a.type === b.type && a.analysisGapNote === b.analysisGapNote,
      `Q${a.question}`);
  }
  const html = fs.readFileSync(INDEX, 'utf8');
  const count = (re) => (html.match(re) || []).length;
  assert('HTML 含 325 个 assets 图片引用', count(/<img src="assets\/[0-9]{3}\.(?:jpg|gif)"/g) === 325, count(/<img src="assets\/[0-9]{3}\.(?:jpg|gif)"/g));
  const examPart = html.split('<div id="exam-card-list">')[1].split('<div class="bottom-actions">')[0];
  const resultPart = html.split('<div id="result-list">')[1].split('<div class="entry-cta">')[0];
  const countImg = (s) => (s.match(/<img src="assets\/[0-9]{3}\.(?:jpg|gif)"/g) || []).length;
  assert('作答区仅含题面+选项 151 图', countImg(examPart) === 151, countImg(examPart));
  assert('结果区仅含答案+解析 174 图', countImg(resultPart) === 174, countImg(resultPart));
  assert('HTML 含 19 张作答卡', count(/class="card exam-card"/g) === 19, count(/class="card exam-card"/g));
  assert('HTML 含 19 张结果卡', count(/class="card result-card"/g) === 19, count(/class="card result-card"/g));
  assert('HTML 含 19 个小问作答框', count(/class="subq-text"/g) === 19, count(/class="subq-text"/g));
  assert('HTML 含 4 个自评输入', count(/class="self-score"/g) === 4, count(/class="self-score"/g));
  assert('HTML 含 15 个错因选择', count(/class="reason-select"/g) === 15, count(/class="reason-select"/g));
  assert('HTML 含 19 个题号导航', count(/class="qnav-btn"/g) === 19, count(/class="qnav-btn"/g));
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
  assert('v40 assets 325 文件 706,475 B 清单一致', assetFiles.length === PINS.assets.files && assetBytes === PINS.assets.bytes && manifestSha === PINS.assets.manifestSha256, { files: assetFiles.length, bytes: assetBytes, manifestSha });
  const refFiles = [...html.matchAll(/<img src="assets\/([0-9]{3}\.(?:jpg|gif))"/g)].map((m) => m[1]).sort();
  assert('HTML 325 图引用无重复且与 assets 清单一一对应', refFiles.length === 325 && new Set(refFiles).size === 325 && JSON.stringify(refFiles) === JSON.stringify(assetFiles), { refs: refFiles.length, unique: new Set(refFiles).size });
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
      await waitFor(`document.readyState === 'complete' && document.body && document.body.dataset.view === 'entry' && document.querySelectorAll('#exam-card-list .exam-card').length === 19`, 15000, '清空状态后入口页');
      await waitFor(`document.images.length === 325 && Array.from(document.images).every(i => i.complete && i.naturalWidth > 0)`, 15000, '325 张图片加载完成');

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
      assert('入口页 h1 含 2024 湖北化学', entry.h1.includes('2024 湖北化学'), entry.h1);
      assert('入口页声明可重做原题/提交复测且不写 P-204', entry.notice.includes('重做原题') && entry.notice.includes('提交复测') && entry.notice.includes('不写 P-204') && entry.notice.includes('不等同于官方掌握'), entry.notice);
      assert('入口页显示 75:00 开始按钮', entry.startText.includes('开始考试') && entry.startText.includes('75:00'), entry.startText);
      assert('入口页 325 图全部加载', entry.imgCount === 325 && entry.imgLoaded === 325, { count: entry.imgCount, loaded: entry.imgLoaded });
      assert('入口页 19 题卡 / 19 导航 / 19 小问框', entry.cardCount === 19 && entry.navCount === 19 && entry.subqCount === 19, { card: entry.cardCount, nav: entry.navCount, subq: entry.subqCount });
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
      assert('初始进度已答 0/19', exam.progress === '已答 0/19', exam.progress);
      screenshots.push(await screenshot('edge-exam-q1.png'));
      addStep('exam-started', exam);

      const key = Object.fromEntries(model.exam.answerKey.split(',').map((a, i) => [i + 1, a]));
      for (let n = 1; n <= 14; n++) {
        if (n === 2) continue;
        await click(`input.choice-input[data-choice-q="${n}"][data-choice-value="${key[n]}"]`, `Q${n}=${key[n]}`);
      }
      await click('input.choice-input[data-choice-q="2"][data-choice-value="A"]', 'Q2=A（故意错选）');
      await evalJS(`(() => { const ta = document.querySelector('.subq-text[data-text-q="16"][data-subq="1"]'); ta.value = '测试作答：基态 Be 的轨道表示式'; ta.dispatchEvent(new Event('input', { bubbles: true })); const tb = document.querySelector('.subq-text[data-text-q="16"][data-subq="2"]'); tb.value = '短时间快速冷却'; tb.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await sleep(120);
      const progressAfter = await text('#exam-progress');
      assert('作答 14 单选 + Q16 两小问后进度 15/19', progressAfter === '已答 15/19', progressAfter);
      await click('#qnav .qnav-btn[data-goto="16"]', '导航到 Q16');
      await waitFor(`!document.getElementById('exam-q16').hidden && document.querySelector('#qnav .qnav-btn[data-current="true"]').getAttribute('data-goto') === '16'`, 5000, '切到 Q16');
      screenshots.push(await screenshot('edge-exam-q16.png'));
      await click('#btn-next', '下一题 Q17');
      assert('下一题到 Q17', await evalJS(`!document.getElementById('exam-q17').hidden`), 'Q17 hidden');
      await click('#btn-prev', '上一题 Q16');
      assert('上一题回 Q16', await evalJS(`!document.getElementById('exam-q16').hidden`), 'Q16 hidden');
      await click('#qnav .qnav-btn[data-goto="1"]', '回到 Q1');
      await sleep(300);
      const timerBeforeReload = await text('#exam-timer');
      const stateBeforeReload = await state();
      addStep('answered-and-navigated', { progress: progressAfter, stateBeforeReload: { choicesCount: Object.keys(stateBeforeReload.choices).length, texts16: stateBeforeReload.texts['16'], current: stateBeforeReload.current } });

      await send('Page.reload', { ignoreCache: true });
      await waitFor(`document.readyState === 'complete' && document.body && document.body.dataset.view === 'exam' && !document.getElementById('exam-q1').hidden`, 15000, '刷新恢复作答视图');
      await sleep(350);
      const restored = {
        view: await evalJS('document.body.dataset.view'),
        choice1: await evalJS(`document.querySelector('input.choice-input[data-choice-q="1"]:checked')?.value || null`),
        choice2: await evalJS(`document.querySelector('input.choice-input[data-choice-q="2"]:checked')?.value || null`),
        choice15: await evalJS(`document.querySelector('input.choice-input[data-choice-q="15"]:checked')?.value || null`),
        text16: await evalJS(`document.querySelector('.subq-text[data-text-q="16"][data-subq="1"]').value`),
        text16b: await evalJS(`document.querySelector('.subq-text[data-text-q="16"][data-subq="2"]').value`),
        progress: await text('#exam-progress'),
        timer: await text('#exam-timer'),
        timerBeforeReload,
        state: await state(),
      };
      assert('刷新后仍在 exam 视图', restored.view === 'exam', restored.view);
      assert('刷新后 Q1/Q2 选项恢复且 Q15 未答', restored.choice1 === 'C' && restored.choice2 === 'A' && restored.choice15 === null, { q1: restored.choice1, q2: restored.choice2, q15: restored.choice15 });
      assert('刷新后 Q16 文字作答恢复', restored.text16 === '测试作答：基态 Be 的轨道表示式' && restored.text16b === '短时间快速冷却', { a: restored.text16, b: restored.text16b });
      assert('刷新后进度仍 15/19', restored.progress === '已答 15/19', restored.progress);
      assert('刷新后计时未重置（未回到 75:00）', restored.timer !== '75:00' && restored.state.started === true, { timer: restored.timer });
      assert('刷新后状态已答 14 个单选', Object.keys(restored.state.choices).length === 14, Object.keys(restored.state.choices).length);
      addStep('refresh-restore', { timer: restored.timer, progress: restored.progress });

      await click('#btn-submit', '打开交卷确认');
      await waitFor(`!document.getElementById('submit-modal').hidden`, 4000, '交卷弹层显示');
      const modalText = await text('#submit-modal-text');
      assert('交卷弹层提示客观题未答 1 题、主观题未填 17 小问', modalText.includes('客观题未答 1 题') && modalText.includes('主观题未填 17 个小问'), modalText);
      await click('#cancel-submit', '取消交卷');
      assert('取消交卷后弹层隐藏且仍在 exam', await evalJS(`document.getElementById('submit-modal').hidden && document.body.dataset.view === 'exam'`), 'cancel failed');
      await click('#btn-submit', '再次打开交卷确认');
      await click('#confirm-submit', '确认交卷');
      await waitFor(`document.body.dataset.view === 'result' && document.getElementById('res-objective').textContent.includes('39 / 45')`, 8000, '进入结果视图');
      await sleep(250);
      const result = {
        view: await evalJS('document.body.dataset.view'),
        objective: await text('#res-objective'),
        subjective: await text('#res-subjective'),
        total: await text('#res-total'),
        correct: await text('#res-correct'),
        timer: await text('#exam-timer'),
        timerState: await text('#timer-state'),
        verdictQ1: await text('[data-verdict-q="1"]'),
        verdictQ2: await text('[data-verdict-q="2"]'),
        verdictQ15: await text('[data-verdict-q="15"]'),
        yourQ2: await text('[data-your-q="2"]'),
        reasonBoxQ1Hidden: await evalJS(`document.querySelector('[data-reason-box-q="1"]').hidden`),
        reasonBoxQ2Hidden: await evalJS(`document.querySelector('[data-reason-box-q="2"]').hidden`),
        reviewItems: await evalJS(`document.querySelectorAll('#review-list li').length`),
        reviewText: await text('#review-list'),
        reviewSummary: await text('#review-summary'),
        reviewLine: await text('#res-review-line'),
        reviewHasOpenButtons: await evalJS(`document.querySelectorAll('#review-list [data-retest-open]').length`),
        gapQ18: await text('#result-q18 .gapnote'),
        gapQ19: await evalJS(`Array.from(document.querySelectorAll('#result-q19 .gapnote')).map(e => e.textContent.trim()).join(' | ')`),
        imgCount: await evalJS('document.images.length'),
        imgLoaded: await evalJS('Array.from(document.images).filter(i => i.complete && i.naturalWidth > 0).length'),
        state: await state(),
      };
      assert('交卷后进入 result 视图', result.view === 'result', result.view);
      assert('单选自动判分 39/45', result.objective === '39 / 45', result.objective);
      assert('简答初始自评 0/55，总分 39/100', result.subjective === '0 / 55' && result.total === '39 / 100', { subj: result.subjective, total: result.total });
      assert('单选统计对 13 / 错 1 / 未答 1', result.correct === '对 13 · 错 1 · 未答 1', result.correct);
      assert('交卷后计时器显示已交卷', result.timer === '已交卷' && result.timerState === '已交卷', { timer: result.timer, state: result.timerState });
      assert('Q1 判正确 / Q2 判错误 / Q15 判未作答', result.verdictQ1 === '正确' && result.verdictQ2 === '错误' && result.verdictQ15 === '未作答', { q1: result.verdictQ1, q2: result.verdictQ2, q15: result.verdictQ15 });
      assert('Q2 显示我的答案 A 且错因框可见；Q1 错因框隐藏', result.yourQ2 === 'A' && result.reasonBoxQ2Hidden === false && result.reasonBoxQ1Hidden === true, { yourQ2: result.yourQ2, box2Hidden: result.reasonBoxQ2Hidden, box1Hidden: result.reasonBoxQ1Hidden });
      assert('待回炉清单 2 项（Q2/Q15）', result.reviewItems === 2 && result.reviewText.includes('Q2') && result.reviewText.includes('Q15') && result.reviewText.includes('R2_RELEARN'), result.reviewText);
      assert('待回炉初始状态：2 个复测按钮、0 通过', result.reviewHasOpenButtons === 2 && result.reviewSummary === '待回炉 2 · 已通过 0' && result.reviewLine.includes('待回炉 2 题 · 已通过 0 题') && result.reviewText.includes('进入回炉复测'), { summary: result.reviewSummary, line: result.reviewLine, buttons: result.reviewHasOpenButtons });
      assert('Q18 缺（3）与 Q19 缺（1）（4）缺口提示保留', result.gapQ18.includes('缺（3）') && result.gapQ19.includes('（1）') && result.gapQ19.includes('（4）'), { q18: result.gapQ18, q19: result.gapQ19 });
      assert('结果视图 325 图全部加载', result.imgCount === 325 && result.imgLoaded === 325, { count: result.imgCount, loaded: result.imgLoaded });
      assert('提交状态已写入 localStorage', result.state.submitted === true && result.state.choices['2'] === 'A', { submitted: result.state.submitted });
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
      assert('Q2 第 1 次复测选 B 判未通过并记录 1 次', retestFail.feedback.includes('未通过') && retestFail.feedback.includes('你的答案 B') && retestFail.feedback.includes('正确答案 D') && retestFail.feedback.includes('第 1 次复测未通过') && retestFail.cls.includes('fail'), retestFail.feedback);
      assert('Q2 未通过后状态：未通过 1 次、仍待回炉、按钮可再次提交', retestFail.submitDisabled === false && retestFail.submitText === '再次提交复测' && retestFail.state.review['2'].passed === false && retestFail.state.review['2'].attempts.length === 1 && retestFail.state.review['2'].attempts[0].choice === 'B' && retestFail.state.review['2'].attempts[0].correct === false && retestFail.summary === '待回炉 2 · 已通过 0' && retestFail.reviewText.includes('已复测 1 次 · 未通过') && retestFail.reviewText.includes('继续回炉复测'), { submitText: retestFail.submitText, review: retestFail.state.review['2'], summary: retestFail.summary });
      screenshots.push(await screenshot('edge-retest-q2-fail.png'));
      addStep('retest-q2-fail', { attempts: retestFail.state.review['2'].attempts.length, summary: retestFail.summary });

      await click('#retest-question input[type="radio"][value="D"]', 'Q2 复测选 D（对）');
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
      assert('Q2 第 2 次复测选 D 通过并写明第 2 次', retestPass.feedback.includes('通过') && retestPass.feedback.includes('你的答案 D') && retestPass.feedback.includes('第 2 次复测通过'), retestPass.feedback);
      assert('Q2 通过后状态：passed/2 次记录/按钮禁用', retestPass.submitDisabled === true && retestPass.submitText === '已通过' && retestPass.state.review['2'].passed === true && typeof retestPass.state.review['2'].passedAt === 'number' && retestPass.state.review['2'].attempts.length === 2 && retestPass.state.review['2'].attempts[0].choice === 'B' && retestPass.state.review['2'].attempts[1].choice === 'D' && retestPass.state.review['2'].attempts[1].correct === true, retestPass.state.review['2']);
      assert('Q2 通过后清单与汇总：待回炉 1 / 已通过 1', retestPass.summary === '待回炉 1 · 已通过 1' && retestPass.line.includes('待回炉 1 题 · 已通过 1 题') && retestPass.reviewText.includes('Q2') && retestPass.reviewText.includes('已通过 ✓ · 复测 2 次') && retestPass.q2OpenButtons === 0, { summary: retestPass.summary, line: retestPass.line, review: retestPass.reviewText, q2OpenButtons: retestPass.q2OpenButtons });
      screenshots.push(await screenshot('edge-retest-q2-pass.png'));
      addStep('retest-q2-pass', { attempts: retestPass.state.review['2'].attempts.length, summary: retestPass.summary });

      await click('#retest-close', '关闭 Q2 复测弹层');
      await waitFor(`document.getElementById('retest-modal').hidden && document.getElementById('retest-question').children.length === 0`, 4000, '关复测弹层并清空克隆');
      await waitFor(`document.images.length === 325`, 4000, '关闭后回到 325 图');
      assert('关闭复测后清空克隆且 325 图保持', await evalJS(`document.getElementById('retest-modal').hidden && document.getElementById('retest-question').children.length === 0 && document.images.length === 325`), await evalJS(`document.images.length`));

      await click('button[data-retest-open="15"]', '打开 Q15 回炉复测');
      await waitFor(`!document.getElementById('retest-modal').hidden && document.querySelectorAll('#retest-question input[type="radio"]').length === 4`, 5000, 'Q15 回炉复测弹层');
      assert('Q15 复测弹层：标题 Q15、未选错因、4 选项', (await text('#retest-title')).includes('Q15') && (await text('#retest-sub')).includes('未选错因') && await evalJS(`document.querySelectorAll('#retest-question input[type="radio"]').length === 4`), await text('#retest-title'));
      await click('#retest-question input[type="radio"][value="B"]', 'Q15 复测选 B（对）');
      await click('#retest-submit', '提交 Q15 第 1 次复测（对）');
      await waitFor(`document.getElementById('retest-feedback').className.includes('pass')`, 4000, 'Q15 复测通过反馈');
      const retestQ15 = {
        feedback: await text('#retest-feedback'),
        summary: await text('#review-summary'),
        line: await text('#res-review-line'),
        reviewText: await text('#review-list'),
        state: await state(),
      };
      assert('Q15 第 1 次复测选 B 通过并记录', retestQ15.feedback.includes('第 1 次复测通过') && retestQ15.state.review['15'].passed === true && retestQ15.state.review['15'].attempts.length === 1 && retestQ15.state.review['15'].attempts[0].choice === 'B' && retestQ15.state.review['15'].attempts[0].correct === true, retestQ15.state.review['15']);
      assert('全部回炉通过后汇总：待回炉 0 / 已通过 2', retestQ15.summary === '待回炉 0 · 已通过 2' && retestQ15.line.includes('待回炉 0 题 · 已通过 2 题') && retestQ15.reviewText.includes('Q15 未答') && retestQ15.reviewText.includes('已通过 ✓ · 复测 1 次'), { summary: retestQ15.summary, line: retestQ15.line });
      await click('#retest-close', '关闭 Q15 复测弹层');
      await waitFor(`document.getElementById('retest-modal').hidden`, 4000, '关闭 Q15 复测弹层');

      await evalJS(`(() => { const inp = document.querySelector('.self-score[data-self-q="16"]'); inp.value = '8'; inp.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await sleep(150);
      const scored = { subjective: await text('#res-subjective'), total: await text('#res-total'), state: await state() };
      assert('Q16 自评 8 分后简答 8/55、总分 47/100', scored.subjective === '8 / 55' && scored.total === '47 / 100' && scored.state.selfScores['16'] === 8, { subjective: scored.subjective, total: scored.total, self16: scored.state.selfScores['16'] });
      await evalJS(`(() => { const inp = document.querySelector('.self-score[data-self-q="16"]'); inp.value = '99'; inp.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await sleep(120);
      assert('自评超过题分被夹到 13', (await state()).selfScores['16'] === 13, (await state()).selfScores['16']);
      await evalJS(`(() => { const inp = document.querySelector('.self-score[data-self-q="16"]'); inp.value = '8'; inp.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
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
      assert('回炉后总分保持 47/100、无待回炉入口', reviewedResult.total === '47 / 100' && reviewedResult.subjective === '8 / 55' && reviewedResult.summary === '待回炉 0 · 已通过 2' && reviewedResult.openButtons === 0 && reviewedResult.line.includes('已通过 2 题'), reviewedResult);
      assert('回炉后结果页 325 图仍全部加载', reviewedResult.imgCount === 325 && reviewedResult.imgLoaded === 325, { count: reviewedResult.imgCount, loaded: reviewedResult.imgLoaded });
      screenshots.push(await screenshot('edge-result-reviewed.png'));
      addStep('review-retest-complete', { q2: '2 次通过（B 错→D 对）', q15: '1 次通过（B 对）', summary: reviewedResult.summary });

      await send('Page.reload', { ignoreCache: true });
      await waitFor(`document.readyState === 'complete' && document.body && document.body.dataset.view === 'result' && document.getElementById('res-total').textContent.includes('47 / 100')`, 15000, '刷新恢复结果视图');
      await sleep(300);
      const restoredResult = {
        view: await evalJS('document.body.dataset.view'),
        total: await text('#res-total'),
        subjective: await text('#res-subjective'),
        review: await text('#review-list'),
        summary: await text('#review-summary'),
        line: await text('#res-review-line'),
        self16: await evalJS(`document.querySelector('.self-score[data-self-q="16"]').value`),
        reason2: await evalJS(`document.querySelector('.reason-select[data-reason-q="2"]').value`),
        modalHidden: await evalJS(`document.getElementById('retest-modal').hidden`),
        retestChildren: await evalJS(`document.getElementById('retest-question').children.length`),
        openButtons: await evalJS(`document.querySelectorAll('#review-list [data-retest-open]').length`),
        state: await state(),
        imgCount: await evalJS('document.images.length'),
        imgLoaded: await evalJS('Array.from(document.images).filter(i => i.complete && i.naturalWidth > 0).length'),
      };
      assert('刷新后仍在 result 且总分 47/100 保持', restoredResult.view === 'result' && restoredResult.total === '47 / 100' && restoredResult.subjective === '8 / 55', { view: restoredResult.view, total: restoredResult.total, subjective: restoredResult.subjective });
      assert('刷新后错因/自评/复测通过记录保持', restoredResult.self16 === '8' && restoredResult.reason2 === 'reading' && restoredResult.review.includes('审题失误') && restoredResult.review.includes('Q2') && restoredResult.review.includes('已通过 ✓ · 复测 2 次') && restoredResult.review.includes('Q15') && restoredResult.review.includes('已通过 ✓ · 复测 1 次') && restoredResult.state.review['2'].passed === true && restoredResult.state.review['2'].attempts.length === 2 && restoredResult.state.review['15'].passed === true && restoredResult.state.review['15'].attempts.length === 1, { self16: restoredResult.self16, reason2: restoredResult.reason2, q2: restoredResult.state.review['2'], q15: restoredResult.state.review['15'] });
      assert('刷新后汇总保持 0 待回炉 / 2 通过且无复测入口', restoredResult.summary === '待回炉 0 · 已通过 2' && restoredResult.line.includes('待回炉 0 题 · 已通过 2 题') && restoredResult.openButtons === 0, { summary: restoredResult.summary, line: restoredResult.line, openButtons: restoredResult.openButtons });
      assert('刷新后复测弹层隐藏且无克隆残留', restoredResult.modalHidden === true && restoredResult.retestChildren === 0, { modalHidden: restoredResult.modalHidden, children: restoredResult.retestChildren });
      assert('刷新后结果页 325 图全部加载', restoredResult.imgCount === 325 && restoredResult.imgLoaded === 325, { count: restoredResult.imgCount, loaded: restoredResult.imgLoaded });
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
    console.log('P209_V40_EXAM_VERIFY PASS ' + report.passed + '/' + report.assertions);
    console.log('data ' + staticResult.h.data.slice(0, 16) + ' html ' + staticResult.h.html.slice(0, 16) + ' edge ' + report.edge);
  } catch (e) {
    console.error('P209_V40_EXAM_VERIFY FAIL: ' + e.stack);
    try {
      fs.mkdirSync(SCREEN_DIR, { recursive: true });
      const failReport = { schema: 'p209/exam-runtime-report/v1', runDate: BASE_DATE, result: 'FAIL', error: String(e.stack || e), assertions };
      fs.writeFileSync(REPORT, JSON.stringify(failReport, null, 2) + '\n', 'utf8');
    } catch (e2) {}
    process.exit(1);
  }
}
main();
