import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import net from 'node:net';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EVIDENCE_DIR = path.join(HERE, 'evidence');
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const assertions = [];

function assert(name, cond, detail = '') {
  const ok = Boolean(cond);
  assertions.push({ name, ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });
  if (!ok) console.error('FAIL ' + name + ' :: ' + JSON.stringify(detail));
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function build(on) {
  const env = { ...process.env };
  if (on) env.P209_JUDGMENT_PILOT = '1';
  else delete env.P209_JUDGMENT_PILOT;
  const stdout = execFileSync(process.execPath, ['build-preview-v2.mjs'], { cwd: HERE, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const match = stdout.match(/checks (\{.*\})\r?\n/);
  return { report: JSON.parse(fs.readFileSync(path.join(HERE, 'report.json'), 'utf8')), checks: match ? JSON.parse(match[1]) : null };
}

class CDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.onEvent = null;
  }
  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.onopen = () => resolve();
      ws.onerror = (event) => reject(new Error('WebSocket 连接失败：' + (event.message || 'error')));
      ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.id) {
          const pending = this.pending.get(message.id);
          if (!pending) return;
          this.pending.delete(message.id);
          if (message.error) pending.reject(new Error(message.error.message || JSON.stringify(message.error)));
          else pending.resolve(message.result);
        } else if (this.onEvent) this.onEvent(message);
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
  close() {
    try { if (this.ws) this.ws.close(); } catch (error) {}
  }
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

async function launchEdge() {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v21-judgment-cdp-'));
  const port = await freePort();
  const proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + port, '--user-data-dir=' + userDir, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  proc.stderr.on('data', (chunk) => { errBuf += chunk.toString(); });
  const started = Date.now();
  let wsUrl = null;
  while (Date.now() - started < 20000) {
    try {
      const response = await fetch('http://127.0.0.1:' + port + '/json/version');
      if (response.ok) {
        const info = await response.json();
        if (info.webSocketDebuggerUrl) { wsUrl = info.webSocketDebuggerUrl; break; }
      }
    } catch (error) {}
    await sleep(150);
  }
  if (!wsUrl) throw new Error('等待 DevTools 端口超时：' + errBuf.slice(-500));
  return { proc, userDir, wsUrl };
}

async function main() {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  const offBuild = build(false);
  const offReport = offBuild.report;
  const offHash = sha256(path.join(HERE, 'index.html'));
  const offBytes = fs.statSync(path.join(HERE, 'index.html')).size;
  assert('默认关闭：未设 P209_JUDGMENT_PILOT 时 report.judgmentPilot.enabled=false 且 count=0', offReport.judgmentPilot && offReport.judgmentPilot.enabled === false && offReport.judgmentPilot.ok === true && offReport.judgmentPilot.count === 0 && offReport.judgmentPilot.sourceSha256 === '');
  assert('默认关闭：构建内部检查 51/51 全绿', offBuild.checks && Object.keys(offBuild.checks).length === 51 && Object.values(offBuild.checks).every(Boolean), offBuild.checks && { count: Object.keys(offBuild.checks).length, failed: Object.entries(offBuild.checks).filter(([, v]) => !v).map(([k]) => k) });

  const onBuild = build(true);
  const on1 = onBuild.report;
  const on1Hash = sha256(path.join(HERE, 'index.html'));
  const on1Bytes = fs.statSync(path.join(HERE, 'index.html')).size;
  const onBuild2 = build(true);
  const on2Hash = sha256(path.join(HERE, 'index.html'));
  assert('开关打开：19 张数学真题卡 + 4 题型卡 + 10 复合卡 / 哈希锁定 v19 数据 / id 全为 GK2026-SX-*', on1.judgmentPilot.enabled === true && on1.judgmentPilot.ok === true && on1.judgmentPilot.count === 19 && on1.judgmentPilot.sourceSha256 === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783' && on1.judgmentPilot.schema === 'p209/exam-judgment-library/v2.1' && on1.judgmentPilot.version === 'v2.1' && on1.judgmentPilot.typeCount === 4 && on1.judgmentPilot.compositeCount === 10 && on1.judgmentPilot.linkedCompositeQuestions === 10 && on1.judgmentPilot.ids.every((id) => id.startsWith('GK2026-SX-')));
  assert('开关打开：构建内部检查 51/51 全绿', onBuild.checks && Object.keys(onBuild.checks).length === 51 && Object.values(onBuild.checks).every(Boolean) && onBuild2.checks && Object.values(onBuild2.checks).every(Boolean), onBuild.checks && { count: Object.keys(onBuild.checks).length, failed: Object.entries(onBuild.checks).filter(([, v]) => !v).map(([k]) => k) });
  assert('开关打开：连续两次构建同哈希（确定性）', on1Hash === on2Hash && on1Bytes === fs.statSync(path.join(HERE, 'index.html')).size, { on1Hash, on2Hash, on1Bytes });
  const onHtml = fs.readFileSync(path.join(HERE, 'index.html'), 'utf8');
  assert('开关打开：HTML 内联 JUDGMENT（cards/types/composites）且无第二个 <style>', onHtml.includes('var JUDGMENT = {') && onHtml.includes('p2ex-judgment') && onHtml.includes('data-type-card=') && onHtml.includes('data-composite-id=') && (onHtml.match(/<style id="p2ex-style">/g) || []).length === 0);

  let edge = null;
  let cdp = null;
  const pageErrors = [];
  const consoleErrors = [];
  const shots = [];
  try {
    edge = await launchEdge();
    cdp = new CDP(edge.wsUrl);
    await cdp.connect();
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params) => cdp.send(method, params, sessionId);
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1360, height: 1000, deviceScaleFactor: 1, mobile: false });
    cdp.onEvent = (event) => {
      if (event.method === 'Runtime.exceptionThrown') pageErrors.push(event.params.exceptionDetails.text + ' ' + ((event.params.exceptionDetails.exception && event.params.exceptionDetails.exception.description) || ''));
      if (event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error') consoleErrors.push(event.params.args.map((arg) => arg.value || arg.description || '').join(' '));
      if (event.method === 'Log.entryAdded' && event.params.entry.level === 'error') consoleErrors.push(event.params.entry.text);
    };
    async function evalJS(expression) {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error('页面脚本异常：' + ((result.exceptionDetails.exception && result.exceptionDetails.exception.description) || result.exceptionDetails.text));
      return result.result.value;
    }
    async function waitFor(expression, timeoutMs = 15000, label = expression) {
      const started = Date.now();
      let lastError = '';
      while (Date.now() - started < timeoutMs) {
        try { if (await evalJS(expression)) return true; } catch (error) { lastError = error.message; }
        await sleep(80);
      }
      throw new Error('等待超时：' + label + (lastError ? '（' + lastError + '）' : ''));
    }
    async function click(selector) {
      const clicked = await evalJS('(() => { const el = document.querySelector(' + JSON.stringify(selector) + '); if (!el) return false; if (el.disabled) return "disabled"; el.click(); return true; })()');
      if (clicked !== true) throw new Error('点击失败 ' + selector + '：' + clicked);
      await sleep(60);
    }
    async function screenshot(name) {
      const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      const file = path.join(EVIDENCE_DIR, name);
      fs.writeFileSync(file, Buffer.from(result.data, 'base64'));
      shots.push({ file: 'evidence/' + name, bytes: fs.statSync(file).size });
    }

    await send('Page.navigate', { url: pathToFileURL(path.join(HERE, 'index.html')).href });
    await waitFor('document.readyState === "complete" && !!window.__p209ExamPatch', 20000, '试点页加载');
    await evalJS('localStorage.removeItem("p209-v2split-exam-v1"); true');
    await send('Page.reload', { ignoreCache: true });
    await waitFor('document.readyState === "complete" && !!window.__p209ExamPatch', 15000, '刷新后试点页加载');
    await sleep(200);

    const init = await evalJS(`(() => ({
      tabs: document.querySelectorAll('#p2-zone-tabs [role="tab"]').length,
      cards: document.querySelectorAll('[data-exam-card="ready"]').length,
      count: window.__p209ExamPatch.judgment().count,
      typeCount: window.__p209ExamPatch.judgment().typeCount,
      compositeCount: window.__p209ExamPatch.judgment().compositeCount,
      ids: window.__p209ExamPatch.judgment().ids,
      beforeSubmit: document.querySelectorAll('#p2-exam-root .p2ex-judgment').length
    }))()`);
    assert('运行态：主工作台五区与两处应试卡保持', init.tabs === 5 && init.cards === 2);
    assert('运行态：JUDGMENT 注入 19 张真题卡 + 4 题型卡 + 10 复合卡，id 一一对应数学 19 题', init.count === 19 && init.typeCount === 4 && init.compositeCount === 10 && init.ids.length === 19 && init.ids[0] === 'GK2026-SX-01' && init.ids[18] === 'GK2026-SX-19', init);
    assert('运行态：交卷前页面不渲染判断逻辑卡（不泄露答案/判据）', init.beforeSubmit === 0);

    await click('#p2-ov-exam-slot [data-exam-open]');
    await waitFor('!document.getElementById("p2-exam-root").hidden && document.querySelectorAll("#p2-exam-root .p2ex-q").length === 19', 8000, '整卷弹层打开');
    const preSubmit = await evalJS('({ judgmentCards: document.querySelectorAll("#p2-exam-root .p2ex-judgment").length, methodCards: document.querySelectorAll("#p2-exam-root .p2ex-method").length })');
    assert('运行态：作答页 0 张方法卡、0 张判断逻辑卡（交卷前不泄露判据）', preSubmit.methodCards === 0 && preSubmit.judgmentCards === 0, preSubmit);

    await click('#p2ex-submit');
    await waitFor('!!document.querySelector("#p2-exam-root #p2ex-result-summary")', 8000, '判分结果出现');
    const result = await evalJS(`(() => {
      const cards = Array.from(document.querySelectorAll('#p2-exam-root .p2ex-judgment'));
      const first = cards[0];
      const q1 = document.querySelector('#p2-exam-root .p2ex-q[data-qid="GK2026-SX-01"]');
      const beforeOpen = cards.every((el) => !el.open);
      if (first) first.querySelector('summary').click();
      const opened = first ? first.open : false;
      const firstSingle = first ? first.querySelector('.p2ex-judgment-single') : null;
      const q3Card = cards.find((el) => el.getAttribute('data-judgment-qid') === 'GK2026-SX-03');
      if (q3Card) q3Card.querySelector('summary').click();
      const q3Opened = q3Card ? q3Card.open : false;
      return {
        count: cards.length,
        beforeOpen,
        opened,
        methodCards: document.querySelectorAll('#p2-exam-root .p2ex-method').length,
        q1Text: q1 ? q1.textContent : '',
        recognize: first ? first.querySelectorAll('.p2ex-judgment-q .p2ex-jline--recognize').length : 0,
        judge: first ? first.querySelectorAll('.p2ex-judgment-q .p2ex-jline--judge').length : 0,
        exclude: first ? first.querySelectorAll('.p2ex-judgment-q .p2ex-jline--exclude').length : 0,
        qChain: first ? first.querySelectorAll('.p2ex-judgment-q .p2ex-jchain-row').length : 0,
        typeChain: first ? first.querySelectorAll('.p2ex-judgment-type .p2ex-jchain-row').length : 0,
        okTools: first ? first.querySelectorAll('.p2ex-judgment-q li.is-ok').length : 0,
        noTools: first ? first.querySelectorAll('.p2ex-judgment-q li.is-no').length : 0,
        firstType: first ? first.querySelectorAll('.p2ex-judgment-type').length : 0,
        firstComp: first ? first.querySelectorAll('.p2ex-jcomp').length : 0,
        firstSingle: Boolean(firstSingle),
        q3Opened,
        q3Type: q3Card ? q3Card.querySelectorAll('.p2ex-judgment-type').length : 0,
        q3Comp: q3Card ? q3Card.querySelectorAll('.p2ex-jcomp').length : 0,
        q3Text: q3Card ? q3Card.textContent.slice(-1200) : '',
        typeSectionsAll: cards.length === 19 && cards.every((el) => el.querySelectorAll('.p2ex-judgment-type').length === 1),
        compositeTotal: cards.reduce((n, el) => n + el.querySelectorAll('.p2ex-jcomp').length, 0),
        tags: cards.every((el) => el.querySelector('summary').textContent.includes('判断逻辑卡') && el.querySelector('summary').textContent.includes('三层判读'))
      };
    })()`);
    assert('运行态：交卷后 19 题均出现三段判断逻辑卡，方法卡仍 19 张', result.count === 19 && result.methodCards === 19, result);
    assert('运行态：判断逻辑卡默认折叠（未手动展开前全 closed）', result.beforeOpen === true);
    assert('运行态：展开 Q1 显示真题三句 + 5 行链 + 四工具（1 对 3 错）+ 题型判断 4 行链 + 单点题提示', result.opened === true && result.recognize === 1 && result.judge === 1 && result.exclude === 1 && result.qChain === 5 && result.typeChain === 4 && result.okTools === 1 && result.noTools === 3 && result.firstType === 1 && result.firstComp === 0 && result.firstSingle === true, result);
    assert('运行态：Q1 判断卡含中位数考法/工具语义', result.q1Text.includes('中位数') && result.q1Text.includes('定义法') && result.q1Text.includes('平均数公式'), result.q1Text.slice(0, 120));
    assert('运行态：展开 Q3 显示 1 类复合判断（组件 × 接口）', result.q3Opened === true && result.q3Type === 1 && result.q3Comp === 1 && result.q3Text.includes('集合运算 × 三角函数特殊角求值') && result.q3Text.includes('接口'), result.q3Text);
    assert('运行态：19 张卡全部挂题型卡；10 张复合卡按 compositeIds 准确挂到 10 题', result.typeSectionsAll === true && result.compositeTotal === 10, { typeSectionsAll: result.typeSectionsAll, compositeTotal: result.compositeTotal });
    assert('运行态：19 张卡均带“三层判读”摘要', result.tags === true);

    await evalJS('document.querySelector("#p2-exam-root .p2ex-judgment").scrollIntoView({ block: "center" }); true');
    await sleep(200);
    await screenshot('01-judgment-result.png');

    await evalJS('document.querySelector("#p2-exam-root .p2ex-judgment[data-composite-count=\\"1\\"] .p2ex-jcomp").scrollIntoView({ block: "center" }); true');
    await sleep(200);
    await screenshot('02-judgment-composite-q3.png');

    await send('Page.reload', { ignoreCache: true });
    await waitFor('document.readyState === "complete" && !!window.__p209ExamPatch', 15000, '刷新后恢复');
    await sleep(200);
    await click('#p2-ov-exam-slot [data-exam-open]');
    await waitFor('!!document.querySelector("#p2-exam-root #p2ex-result-summary")', 8000, '刷新后结果页恢复');
    const afterReload = await evalJS('({ judgmentCards: document.querySelectorAll("#p2-exam-root .p2ex-judgment").length, methodCards: document.querySelectorAll("#p2-exam-root .p2ex-method").length, count: window.__p209ExamPatch.judgment().count, typeSections: document.querySelectorAll("#p2-exam-root .p2ex-judgment-type").length, compositeCards: document.querySelectorAll("#p2-exam-root .p2ex-jcomp").length })');
    assert('运行态：刷新后仍为 19 张判断卡 + 19 题型段 + 10 复合段 + 19 张方法卡', afterReload.judgmentCards === 19 && afterReload.methodCards === 19 && afterReload.count === 19 && afterReload.typeSections === 19 && afterReload.compositeCards === 10, afterReload);
    assert('运行态：全程无页面异常', pageErrors.length === 0, pageErrors.slice(0, 3));
    assert('运行态：全程无控制台 error', consoleErrors.length === 0, consoleErrors.slice(0, 3));
  } finally {
    if (cdp) {
      try { await cdp.send('Browser.close'); } catch (error) {}
      cdp.close();
    }
    if (edge) {
      try { edge.proc.kill(); } catch (error) {}
      if (process.platform === 'win32') {
        try { execFileSync('taskkill', ['/pid', String(edge.proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (error) {}
      }
      try { fs.rmSync(edge.userDir, { recursive: true, force: true }); } catch (error) {}
    }
  }

  const failed = assertions.filter((item) => !item.ok).length;
  const evidence = {
    schema: 'p209-v21-judgment-pilot-evidence/v1',
    generatedAt: new Date().toISOString(),
    off: { bytes: offBytes, sha256: offHash },
    on: { bytes: on1Bytes, sha256: on1Hash, deterministic: on1Hash === on2Hash, judgmentPilot: on1.judgmentPilot },
    shots,
    pageErrors,
    consoleErrors,
    assertions: { total: assertions.length, passed: assertions.length - failed, failed, items: assertions },
    passed: failed === 0
  };
  fs.writeFileSync(path.join(EVIDENCE_DIR, 'runtime-evidence.json'), JSON.stringify(evidence, null, 2) + '\n', 'utf8');
  if (failed) {
    console.error('FAILED assertions=' + failed + ' / ' + assertions.length);
    process.exit(1);
  }
  console.log('P209_V21_JUDGMENT_PILOT_PASS ' + assertions.length + '/' + assertions.length);
  console.log('off bytes=' + offBytes + ' sha256=' + offHash);
  console.log('on  bytes=' + on1Bytes + ' sha256=' + on1Hash);
}

main().catch((error) => {
  console.error('FATAL ' + ((error && error.stack) || error));
  process.exit(1);
});
