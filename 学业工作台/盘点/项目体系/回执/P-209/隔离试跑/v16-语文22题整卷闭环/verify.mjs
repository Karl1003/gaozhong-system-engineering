import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const INDEX_URL = pathToFileURL(path.join(HERE, 'index.html')).href;
const STORAGE_KEY = 'p209-v16-yw-exam-state-v1';
const SCREEN_DIR = path.join(HERE, 'evidence');
fs.mkdirSync(SCREEN_DIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

async function launch() {
  if (!fs.existsSync(EDGE)) throw new Error('找不到 Edge：' + EDGE);
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v16-cdp-'));
  const port = await freePort();
  const proc = spawn(EDGE, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDir}`, 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  proc.stderr.on('data', (chunk) => { errBuf += chunk.toString(); });
  const t0 = Date.now();
  let wsUrl = null;
  while (Date.now() - t0 < 20000) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) {
        const info = await res.json();
        if (info.webSocketDebuggerUrl) { wsUrl = info.webSocketDebuggerUrl; break; }
      }
    } catch (e) {}
    await sleep(150);
  }
  if (!wsUrl) throw new Error('等待 DevTools 端口超时：' + errBuf.slice(-500));
  return { proc, userDir, wsUrl, port };
}

async function main() {
  const startedAt = new Date().toISOString();
  const edgeVer = (() => {
    try { return execFileSync(EDGE, ['--version'], { encoding: 'utf8' }).trim(); }
    catch (e) { return 'Microsoft Edge (version unknown)'; }
  })();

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
  async function waitFor(expression, timeoutMs = 12000, label = expression) {
    const t0 = Date.now();
    let lastErr = '';
    while (Date.now() - t0 < timeoutMs) {
      try { if (await evalJS(expression)) return true; } catch (e) { lastErr = e.message; }
      await sleep(80);
    }
    throw new Error('等待超时：' + label + (lastErr ? '（最后错误：' + lastErr + '）' : ''));
  }
  async function click(selector, stepName) {
    const ok = await evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; if (el.disabled) return 'disabled'; el.click(); return true; })()`);
    if (ok !== true) throw new Error(`点击失败 ${stepName || selector}：${ok}`);
    await sleep(30);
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
    return { file: 'evidence/' + name, bytes: fs.statSync(file).size };
  }
  async function setValue(selector, value) {
    const ok = await evalJS(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    if (!ok) throw new Error('找不到输入框：' + selector + '（' + value + '）');
    await sleep(15);
  }
  async function clickRadio(scope, qid, value) {
    const sel = `${scope} input[type=radio][data-qid="${qid}"][value="${value}"]`;
    const ok = await evalJS(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
    if (!ok) throw new Error('找不到单选：' + sel);
    await sleep(15);
  }
  async function setDuanju(scope, qid, letters) {
    const ok = await evalJS(`(() => {
      const want = new Set(${JSON.stringify(letters)}.split(''));
      const els = Array.from(document.querySelectorAll(${JSON.stringify(scope)} + ' input[type=checkbox][data-kind="duanju"][data-qid="${qid}"]'));
      if (!els.length) return false;
      els.forEach((el) => { const should = want.has(el.value); if (el.checked !== should) el.click(); });
      return true;
    })()`);
    if (!ok) throw new Error('找不到断句选项：' + qid);
    await sleep(15);
  }
  async function selectValue(selector, value) {
    const ok = await evalJS(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
      setter.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    if (!ok) throw new Error('找不到下拉框：' + selector);
    await sleep(15);
  }

  const assertions = [];
  const steps = [];
  const dom = {};
  const addAssert = (name, ok, observed) => {
    assertions.push({ name, ok: !!ok, observed });
    if (!ok) throw new Error('断言失败：' + name + ' observed=' + JSON.stringify(observed));
  };
  const addStep = (step, detail) => steps.push({ at: new Date().toISOString(), step, ...detail });

  try {
    await send('Page.navigate', { url: INDEX_URL });
    await waitFor(`document.readyState === 'complete' && !!document.body && document.body.dataset.view === 'entry' && document.getElementById('days-left').textContent === '26'`, 20000, '入口页加载');
    await evalJS(`localStorage.removeItem(${JSON.stringify(STORAGE_KEY)}); location.reload(); true`).catch(() => {});
    await waitFor(`document.readyState === 'complete' && !!document.body && document.body.dataset.view === 'entry' && document.getElementById('days-left').textContent === '26'`, 20000, '清空状态后入口页加载');
    await sleep(250);

    const entry = {
      view: await evalJS('document.body.dataset.view'),
      daysLeft: await text('#days-left'),
      weakest: await text('#weakest-text'),
      first: await text('#today-first-text'),
      cta: await text('#cta-enter'),
      ctaNote: await text('#cta-note'),
      methodLink: await evalJS(`document.getElementById('method-link').getAttribute('href')`),
      source: (await text('.source-box')).slice(0, 1000)
    };
    dom.initialEntry = entry;
    addAssert('本次构建日期口径 2026-12-30 → 2027-01-25 为 26 天', entry.daysLeft === '26', entry.daysLeft);
    addAssert('入口页显示倒计时 26 天', entry.daysLeft === '26', entry.daysLeft);
    addAssert('首次进入诚实显示尚未诊断', entry.weakest.includes('尚未诊断'), entry.weakest);
    addAssert('入口页显示今天先做 2026 湖北高考语文整卷（22 题）', entry.first.includes('2026 湖北高考语文') && entry.first.includes('22 题'), entry.first);
    addAssert('入口页提供 v13 语文五步方法卡链接', entry.methodLink === '../v13-语文22题方法卡/index.html', entry.methodLink);
    addAssert('入口页显式声明客观 30、简答＋作文自评 120 与 150 分钟待核', entry.source.includes('客观合计 30 分') && entry.ctaNote.includes('120 分') && entry.source.includes('待核'), { ctaNote: entry.ctaNote, source: entry.source.slice(0, 400) });
    addStep('打开入口', { view: entry.view, cta: entry.cta });
    const shotEntry = await screenshot('entry.png');

    await click('#cta-enter', '进入整卷');
    await waitFor(`document.body.dataset.view === 'exam'`, 5000, '进入作答视图');
    await sleep(200);

    dom.exam = await evalJS(`(() => {
      const exam = document.getElementById('view-exam');
      const qs = Array.from(exam.querySelectorAll('.question'));
      return {
        view: document.body.dataset.view,
        questionCount: qs.length,
        groupCount: exam.querySelectorAll('.material-group').length,
        groupLabels: Array.from(exam.querySelectorAll('.group-label')).map((el) => el.textContent.trim()),
        passagePanels: exam.querySelectorAll('.passage-panel').length,
        timerInitial: document.getElementById('exam-timer').textContent.trim(),
        radioControls: exam.querySelectorAll('input[type=radio][data-kind=choice]').length,
        duanjuControls: exam.querySelectorAll('input[type=checkbox][data-kind=duanju]').length,
        shortInputs: exam.querySelectorAll('textarea.short-input').length,
        essayInputs: exam.querySelectorAll('textarea.essay-input').length,
        progress: document.getElementById('answer-progress').textContent.trim(),
        writingGroupPassage: !!exam.querySelector('.material-group[data-group="writing-22"] .passage-panel'),
        labels: Array.from(exam.querySelectorAll('.q-title')).map((el) => el.textContent.trim()),
        firstStem: exam.querySelector('.question[data-qid="GK2026-YW-01"] .q-stem').textContent.trim().slice(0, 80)
      };
    })()`);
    addAssert('作答视图渲染 22 道真实题', dom.exam.questionCount === 22, dom.exam.questionCount);
    addAssert('按材料组渲染为 6 组（信息类/文学类/文言文/诗歌/语言文字运用/写作）', dom.exam.groupCount === 6 && dom.exam.passagePanels === 5 && dom.exam.writingGroupPassage === false, { groups: dom.exam.groupCount, passages: dom.exam.passagePanels, writingPassage: dom.exam.writingGroupPassage });
    addAssert('初始倒计时为 150:00', dom.exam.timerInitial === '150:00', dom.exam.timerInitial);
    addAssert('9 道单选共 36 个单选框、第 10 题断句 8 个多选框、11 个简答输入、1 个作文输入', dom.exam.radioControls === 36 && dom.exam.duanjuControls === 8 && dom.exam.shortInputs === 11 && dom.exam.essayInputs === 1, { radio: dom.exam.radioControls, duanju: dom.exam.duanjuControls, short: dom.exam.shortInputs, essay: dom.exam.essayInputs });
    addAssert('22 题题干全部渲染且第 1 题为信息类文本', dom.exam.labels.length === 22 && dom.exam.firstStem.includes('材料相关内容'), { labels: dom.exam.labels.length, firstStem: dom.exam.firstStem });
    addStep('进入整卷', { questions: dom.exam.questionCount, groups: dom.exam.groupCount });
    const shotExam = await screenshot('exam.png');
    await evalJS(`(() => { const el = document.querySelector('.question[data-qid="GK2026-YW-10"]'); el && el.scrollIntoView({ block: 'start' }); return true; })()`);
    await sleep(120);
    const shotDuanju = await screenshot('exam-duanju.png');
    await evalJS('window.scrollTo(0, 0); true');

    await click('#btn-start', '开始计时');
    await waitFor(`document.getElementById('timer-state').textContent === '计时中'`, 3000, '计时开始');
    const timerBefore = await text('#exam-timer');
    await sleep(1300);
    const timerAfter = await text('#exam-timer');
    dom.timer = { before: timerBefore, after: timerAfter, state: await text('#timer-state') };
    addAssert('点击开始后进入计时中', dom.timer.state === '计时中', dom.timer.state);
    addAssert('计时 1.3 秒后倒计时文本下降', dom.timer.after !== '150:00' && dom.timer.after < dom.timer.before, dom.timer);

    await clickRadio('#view-exam', 'GK2026-YW-01', 'B');
    await setDuanju('#view-exam', 'GK2026-YW-10', 'BE');
    await setValue('#view-exam textarea[data-qid="GK2026-YW-04"]', '先答草稿：技术领先、科研成果丰硕、作业高效；刷新后应恢复。');
    await setValue('#view-exam textarea[data-qid="GK2026-YW-22"]', 'Draft before reload：我对“成功”的理解发生了变化。');
    await sleep(80);
    addAssert('作答 4 题后进度显示 4 / 22', (await text('#answer-progress')) === '已作答 4 / 22', await text('#answer-progress'));
    addStep('开始计时并作答 4 题', { timerBefore, timerAfter });

    await send('Page.reload');
    await waitFor(`document.readyState === 'complete' && document.body.dataset.view === 'exam' && document.getElementById('timer-state').textContent === '计时中'`, 15000, '刷新恢复作答页');
    await sleep(250);
    dom.reloadExam = await evalJS(`(() => {
      const exam = document.getElementById('view-exam');
      return {
        view: document.body.dataset.view,
        timerState: document.getElementById('timer-state').textContent.trim(),
        timerText: document.getElementById('exam-timer').textContent.trim(),
        progress: document.getElementById('answer-progress').textContent.trim(),
        q1Checked: !!exam.querySelector('input[type=radio][data-qid="GK2026-YW-01"][value="B"]:checked'),
        q10Checked: Array.from(exam.querySelectorAll('input[type=checkbox][data-kind=duanju][data-qid="GK2026-YW-10"]:checked')).map((el) => el.value).sort().join(''),
        q4Value: exam.querySelector('textarea[data-qid="GK2026-YW-04"]').value,
        q22Value: exam.querySelector('textarea[data-qid="GK2026-YW-22"]').value
      };
    })()`);
    addAssert('刷新后仍停留在作答视图并恢复计时中', dom.reloadExam.view === 'exam' && dom.reloadExam.timerState === '计时中', dom.reloadExam);
    addAssert('刷新后倒计时继续（非重新从 150:00 开始）', dom.reloadExam.timerText !== '150:00', dom.reloadExam.timerText);
    addAssert('刷新后恢复已作答 4 题、第 1 题选项、第 10 题断句 B/E、第 4 题草稿与第 22 题作文草稿', dom.reloadExam.progress === '已作答 4 / 22' && dom.reloadExam.q1Checked && dom.reloadExam.q10Checked === 'BE' && dom.reloadExam.q4Value.includes('刷新后应恢复') && dom.reloadExam.q22Value.includes('Draft before reload'), dom.reloadExam);

    const plan = {
      choice: [
        ['GK2026-YW-01', 'A'], ['GK2026-YW-02', 'D'], ['GK2026-YW-03', 'A'],
        ['GK2026-YW-06', 'D'], ['GK2026-YW-07', 'C'], ['GK2026-YW-11', 'A'],
        ['GK2026-YW-12', 'D'], ['GK2026-YW-15', ''], ['GK2026-YW-19', 'A']
      ],
      duanju: ['B', 'E', 'G'],
      shorts: {
        'GK2026-YW-04': '①技术领先：拥有“奋斗者”号等装备；②科研成果丰硕：发现化能动物群、提出假说；③作业高效：75小时5潜次；④牵头全球深渊探索计划。',
        'GK2026-YW-05': '问题一：计划目前进展如何？理由：计划已获批准，公众关心实施进度。问题二：探索中有哪些新发现？理由：此前深渊探索刷新了对海洋生命的认识。',
        'GK2026-YW-09': '列文望着周围的农民，心里涌起一股亲近感，也跟着笑了起来，觉得自己和他们像是在一起多年的老友。',
        'GK2026-YW-22': '我对“成功”的理解发生了变化。小时候以为成功是考高分、拿奖项；后来在一次长跑和一次失败中，我慢慢明白，成功是找到热爱并坚持，是在不确定中仍然行动。'
      }
    };
    for (const [qid, val] of plan.choice) {
      if (val) await clickRadio('#view-exam', qid, val);
    }
    await setDuanju('#view-exam', 'GK2026-YW-10', 'BEG');
    for (const [qid, val] of Object.entries(plan.shorts)) {
      await setValue(`#view-exam textarea[data-qid="${qid}"]`, val);
    }
    const progressBeforeSubmit = await text('#answer-progress');
    addAssert('补全后已作答 13 / 22（Q15 选择留空，8 道简答留空：Q8/13/14/16/17/18/20/21）', progressBeforeSubmit === '已作答 13 / 22', progressBeforeSubmit);
    addStep('补全客观与部分主观答案', { progressBeforeSubmit, wrong: plan.choice.filter(([, v]) => !v), duanju: plan.duanju });

    await click('#btn-submit', '提交判分');
    await waitFor(`document.body.dataset.view === 'result'`, 5000, '进入判分结果');
    await sleep(250);
    dom.result = await evalJS(`(() => {
      const view = document.getElementById('view-result');
      const item = (id) => view.querySelector('.detail-item[data-qid="' + id + '"]');
      const status = (id) => { const el = item(id) && item(id).querySelector('.status-pill'); return el ? el.textContent.trim() : ''; };
      return {
        view: document.body.dataset.view,
        meta: document.getElementById('result-meta').textContent.trim(),
        score: document.getElementById('score-auto').textContent.trim(),
        wrongCount: document.getElementById('wrong-count').textContent.trim(),
        subjectiveSelf: document.getElementById('subjective-self').textContent.trim(),
        scoreNote: document.getElementById('subjective-score-note').textContent.trim(),
        weakest: document.getElementById('result-weakest').textContent.trim(),
        next: document.getElementById('result-next').textContent.trim(),
        detailCount: view.querySelectorAll('.detail-item').length,
        methodBlocks: view.querySelectorAll('.detail-item details.method-details').length,
        rubricCounts: Object.fromEntries(Array.from(view.querySelectorAll('.detail-item')).map((el) => [el.dataset.qid, el.querySelectorAll('input[data-self-qid]').length]).filter(([, n]) => n > 0)),
        q1Status: status('GK2026-YW-01'),
        q10Status: status('GK2026-YW-10'),
        q15Status: status('GK2026-YW-15'),
        q19Status: status('GK2026-YW-19'),
        q10Standard: (item('GK2026-YW-10') && item('GK2026-YW-10').querySelector('.solution-body') ? item('GK2026-YW-10').querySelector('.solution-body').textContent : '').slice(0, 120),
        wrongItems: Array.from(view.querySelectorAll('.wrong-item')).map((el) => el.dataset.qid),
        reviewHint: document.getElementById('review-action-hint').textContent.trim(),
        q1MethodTools: item('GK2026-YW-01') ? item('GK2026-YW-01').querySelectorAll('.tool-right,.tool-wrong').length : 0,
        q1MethodText: item('GK2026-YW-01') ? item('GK2026-YW-01').querySelector('.method-details').textContent.slice(0, 1200) : '',
        q22AnswerSaved: item('GK2026-YW-22') ? item('GK2026-YW-22').querySelector('.readonly-answer').textContent : ''
      };
    })()`);
    addAssert('提交后进入判分结果视图', dom.result.view === 'result', dom.result.view);
    addAssert('自动判分 18 / 30（错 Q1/Q10/Q19，未答 Q15；其余 6 题正确）', dom.result.score === '18 / 30', dom.result.score);
    addAssert('错题/未答计数为 4', dom.result.wrongCount === '4', dom.result.wrongCount);
    addAssert('主观自评初始显示未自评 12 题（不自动判分）', dom.result.subjectiveSelf === '未自评 12 题', dom.result.subjectiveSelf);
    addAssert('诊断最弱指向第1题（信息类文本阅读人物通讯筛选并整合信息）', dom.result.weakest.includes('人物通讯＋科研报道：筛选并整合文中信息'), dom.result.weakest);
    addAssert('今日先做指向重做第 1 题', dom.result.next.includes('第 1 题'), dom.result.next);
    addAssert('错题归档按序为 Q1/Q10/Q15/Q19', JSON.stringify(dom.result.wrongItems) === JSON.stringify(['GK2026-YW-01', 'GK2026-YW-10', 'GK2026-YW-15', 'GK2026-YW-19']), dom.result.wrongItems);
    addAssert('逐题判分列出 22 题且 22 题均带方法卡', dom.result.detailCount === 22 && dom.result.methodBlocks === 22, { detail: dom.result.detailCount, method: dom.result.methodBlocks });
    addAssert('Q10 断句误选 BEG 判错误，标准答案显示 B、E、H；Q15 未答、Q19 错选 A', dom.result.q10Status.includes('错误') && dom.result.q10Standard.includes('B、E、H') && dom.result.q15Status.includes('未作答') && dom.result.q19Status.includes('错误'), { q10: dom.result.q10Status, q10Standard: dom.result.q10Standard, q15: dom.result.q15Status, q19: dom.result.q19Status });
    addAssert('主观自评维度条数为 Q4=3、Q5=3、Q22=4', dom.result.rubricCounts['GK2026-YW-04'] === 3 && dom.result.rubricCounts['GK2026-YW-05'] === 3 && dom.result.rubricCounts['GK2026-YW-22'] === 4, dom.result.rubricCounts);
    addAssert('第1题方法卡含四选一工具（1 正解＋3 干扰）', dom.result.q1MethodTools === 4 && dom.result.q1MethodText.includes('正解工具'), { tools: dom.result.q1MethodTools, head: dom.result.q1MethodText });
    addAssert('作文作答原文保留到判分页', dom.result.q22AnswerSaved.includes('长跑和一次失败'), dom.result.q22AnswerSaved.slice(0, 80));
    addAssert('回炉提示列出 4 题与 2026-12-31', dom.result.reviewHint.includes('2026-12-31') && dom.result.reviewHint.includes('4 题'), dom.result.reviewHint);
    addStep('提交判分', { score: dom.result.score, wrongCount: dom.result.wrongCount, weakest: dom.result.weakest });
    const shotResult = await screenshot('result.png');

    for (let i = 0; i < 3; i++) await click(`#view-result input[data-self-qid="GK2026-YW-04"][data-self-idx="${i}"]`, 'Q4 自评第 ' + (i + 1) + ' 条');
    for (let i = 0; i < 1; i++) await click(`#view-result input[data-self-qid="GK2026-YW-05"][data-self-idx="${i}"]`, 'Q5 自评第 ' + (i + 1) + ' 条');
    for (let i = 0; i < 4; i++) await click(`#view-result input[data-self-qid="GK2026-YW-22"][data-self-idx="${i}"]`, 'Q22 自评第 ' + (i + 1) + ' 条');
    await sleep(120);
    dom.selfEval = await evalJS(`(() => {
      return {
        summary: document.getElementById('subjective-self').textContent.trim(),
        scoreNote: document.getElementById('subjective-score-note').textContent.trim(),
        pill4: document.getElementById('self-pill-GK2026-YW-04').textContent.trim(),
        result4: document.getElementById('self-result-GK2026-YW-04').textContent.trim(),
        pill5: document.getElementById('self-pill-GK2026-YW-05').textContent.trim(),
        result5: document.getElementById('self-result-GK2026-YW-05').textContent.trim(),
        pill22: document.getElementById('self-pill-GK2026-YW-22').textContent.trim(),
        result22: document.getElementById('self-result-GK2026-YW-22').textContent.trim(),
        state: JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})).selfEval
      };
    })()`);
    addAssert('主观自评汇总为 完整 2 · 部分会 1 · 未评 9', dom.selfEval.summary === '完整 2 · 部分会 1 · 未评 9', dom.selfEval.summary);
    addAssert('自评参考分换算为 66 / 120（Q4 4 + Q5 2 + Q22 60）', dom.selfEval.scoreNote.includes('66 / 120') && dom.selfEval.scoreNote.includes('已评 3/12'), dom.selfEval.scoreNote);
    addAssert('Q4 勾选 3/3 显示完整，Q5 勾选 1/3 显示部分会，Q22 勾选 4/4 显示完整', dom.selfEval.pill4.includes('完整') && dom.selfEval.result4.includes('3 / 3') && dom.selfEval.result4.includes('4 / 4') && dom.selfEval.pill5.includes('部分会') && dom.selfEval.result5.includes('1 / 3') && dom.selfEval.pill22.includes('完整') && dom.selfEval.result22.includes('4 / 4'), dom.selfEval);
    addAssert('主观自评写入本地状态', dom.selfEval.state['GK2026-YW-04'].rating === 'full' && dom.selfEval.state['GK2026-YW-05'].rating === 'partial' && dom.selfEval.state['GK2026-YW-22'].rating === 'full', dom.selfEval.state);
    addStep('逐条勾选主观自评', { summary: dom.selfEval.summary, scoreNote: dom.selfEval.scoreNote });

    const reflect = {
      prep: '先看了 v13 方法卡，但整卷没有按 150 分钟完整限时。',
      errors: '第 1 题信息比对没回原文；第 10 题断句把假设分句切错；第 19 题语句复位没看主语衔接。',
      next: '现代文先圈题干关键词再回原文比对；文言断句先找主谓和句末语气词；默写每天滚动 10 分钟。'
    };
    await setValue('#reflect-prep', reflect.prep);
    await setValue('#reflect-errors', reflect.errors);
    await setValue('#reflect-next', reflect.next);
    await selectValue('#view-result select.error-type[data-qid="GK2026-YW-01"]', '信息比对错');
    await selectValue('#view-result select.error-type[data-qid="GK2026-YW-10"]', '文言断句错');
    await sleep(100);
    dom.reflection = await evalJS(`document.getElementById('reflect-next').value`);
    addAssert('交卷后三问（Exam Wrapper）可写入', dom.reflection === reflect.next, dom.reflection);
    const sReflect = await state();
    addAssert('交卷后三问写入本地状态', sReflect.reflection.prep === reflect.prep && sReflect.reflection.errors === reflect.errors && sReflect.reflection.next === reflect.next, sReflect.reflection);
    addAssert('错因写入本地状态（Q1 信息比对错、Q10 文言断句错）', sReflect.errorTypes['GK2026-YW-01'] === '信息比对错' && sReflect.errorTypes['GK2026-YW-10'] === '文言断句错', sReflect.errorTypes);
    addStep('填写交卷后三问与错因', { prep: reflect.prep.length, errors: reflect.errors.length, next: reflect.next.length });

    await click('#btn-make-review', '生成回炉任务');
    await sleep(150);
    dom.reviewCreated = await evalJS(`(() => {
      const s = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}));
      return s.reviewTask;
    })()`);
    addAssert('生成 2026-12-31 回炉任务', dom.reviewCreated.dueDate === '2026-12-31', dom.reviewCreated.dueDate);
    addAssert('回炉原因码为 R2_RELEARN', dom.reviewCreated.reasonCode === 'R2_RELEARN', dom.reviewCreated.reasonCode);
    addAssert('回炉任务包含 4 道自动判分错题/未答', JSON.stringify(dom.reviewCreated.questionIds) === JSON.stringify(['GK2026-YW-01', 'GK2026-YW-10', 'GK2026-YW-15', 'GK2026-YW-19']), dom.reviewCreated.questionIds);
    addAssert('回炉任务创建后按钮区显示已生成', (await text('#review-created')).includes('4 题'), await text('#review-created'));
    addStep('生成次日回炉任务', { dueDate: dom.reviewCreated.dueDate, ids: dom.reviewCreated.questionIds });

    await send('Page.reload');
    await waitFor(`document.readyState === 'complete' && document.body.dataset.view === 'entry' && document.getElementById('days-left').textContent === '26'`, 15000, '刷新后入口加载');
    await sleep(250);
    dom.reloadEntry = await evalJS(`(() => ({
      view: document.body.dataset.view,
      weakest: document.getElementById('weakest-text').textContent.trim(),
      weakestSub: document.getElementById('weakest-sub').textContent.trim(),
      lastVisible: !document.getElementById('last-diagnosis').hidden,
      lastText: document.getElementById('last-diagnosis-text').textContent.trim(),
      reviewTag: document.getElementById('review-status-tag').textContent.trim(),
      reviewSummary: document.getElementById('review-summary').textContent.trim(),
      startReviewVisible: !document.getElementById('btn-start-review').hidden
    }))()`);
    addAssert('刷新后回到入口视图', dom.reloadEntry.view === 'entry', dom.reloadEntry.view);
    addAssert('刷新后恢复最该补知识点（信息类文本阅读·人物通讯）', dom.reloadEntry.weakest.includes('信息类文本阅读') && dom.reloadEntry.weakestSub.includes('第 1 题'), dom.reloadEntry);
    addAssert('刷新后恢复上次判分摘要 18/30、错题 4 题与主观自评', dom.reloadEntry.lastVisible && dom.reloadEntry.lastText.includes('18/30') && dom.reloadEntry.lastText.includes('错题/未答 4 题') && dom.reloadEntry.lastText.includes('完整 2 · 部分会 1 · 未评 9'), dom.reloadEntry.lastText);
    addAssert('刷新后恢复待回炉任务 2026-12-31 4 题', dom.reloadEntry.reviewSummary.includes('2026-12-31') && dom.reloadEntry.reviewSummary.includes('4 题'), dom.reloadEntry.reviewSummary);
    addAssert('刷新后显示开始回炉入口', dom.reloadEntry.startReviewVisible === true, dom.reloadEntry.startReviewVisible);
    const shotReload = await screenshot('entry-after-reload.png');
    addStep('刷新入口恢复', { weakest: dom.reloadEntry.weakest, reviewSummary: dom.reloadEntry.reviewSummary });

    await click('#btn-open-last', '查看上次判分');
    await waitFor(`document.body.dataset.view === 'result'`, 5000, '重开判分结果');
    await sleep(180);
    dom.resultAfterReload = await evalJS(`(() => ({
      score: document.getElementById('score-auto').textContent.trim(),
      subjective: document.getElementById('subjective-self').textContent.trim(),
      scoreNote: document.getElementById('subjective-score-note').textContent.trim(),
      q4Checked: document.querySelectorAll('#view-result input[data-self-qid="GK2026-YW-04"]:checked').length,
      q5Checked: document.querySelectorAll('#view-result input[data-self-qid="GK2026-YW-05"]:checked').length,
      q22Checked: document.querySelectorAll('#view-result input[data-self-qid="GK2026-YW-22"]:checked').length,
      reflectPrep: document.getElementById('reflect-prep').value,
      reflectNext: document.getElementById('reflect-next').value,
      err1: document.querySelector('#view-result select.error-type[data-qid="GK2026-YW-01"]').value
    }))()`);
    addAssert('刷新后判分结果保持 18 / 30', dom.resultAfterReload.score === '18 / 30', dom.resultAfterReload.score);
    addAssert('刷新后主观自评汇总与参考分保持', dom.resultAfterReload.subjective === '完整 2 · 部分会 1 · 未评 9' && dom.resultAfterReload.scoreNote.includes('66 / 120'), dom.resultAfterReload);
    addAssert('刷新后 Q4 勾选 3 项、Q5 勾选 1 项、Q22 勾选 4 项保持', dom.resultAfterReload.q4Checked === 3 && dom.resultAfterReload.q5Checked === 1 && dom.resultAfterReload.q22Checked === 4, dom.resultAfterReload);
    addAssert('刷新后交卷后三问内容保持', dom.resultAfterReload.reflectPrep === reflect.prep && dom.resultAfterReload.reflectNext === reflect.next, dom.resultAfterReload);
    addAssert('刷新后错因选择保持', dom.resultAfterReload.err1 === '信息比对错', dom.resultAfterReload.err1);

    await evalJS(`(() => { const d = document.querySelector('#view-result .detail-item[data-qid="GK2026-YW-01"] details.method-details'); if (d) d.open = true; d && d.scrollIntoView({block:'start'}); return true; })()`);
    await sleep(150);
    const shotMethod = await screenshot('method-q1.png');

    await click('#btn-start-review-result', '从结果页开始回炉');
    await waitFor(`document.body.dataset.view === 'review'`, 5000, '进入回炉视图');
    await sleep(200);
    dom.review = await evalJS(`(() => {
      const view = document.getElementById('view-review');
      return {
        view: document.body.dataset.view,
        questionIds: Array.from(view.querySelectorAll('.question')).map((el) => el.dataset.qid),
        progress: document.getElementById('review-progress').textContent.trim(),
        materialOpenCount: view.querySelectorAll('.review-material').length,
        q1HasPassage: !!view.querySelector('.question[data-qid="GK2026-YW-01"] .review-material'),
        q10HasDuanju: view.querySelectorAll('.question[data-qid="GK2026-YW-10"] input[data-kind="duanju"]').length,
        title: document.getElementById('review-title').textContent.trim(),
        meta: document.getElementById('review-meta').textContent.trim()
      };
    })()`);
    addAssert('回炉视图按序显示 4 道错题', JSON.stringify(dom.review.questionIds) === JSON.stringify(['GK2026-YW-01', 'GK2026-YW-10', 'GK2026-YW-15', 'GK2026-YW-19']), dom.review.questionIds);
    addAssert('回炉视图初始进度 0 / 4 并展开 4 份材料', dom.review.progress === '回炉已作答 0 / 4' && dom.review.materialOpenCount === 4, { progress: dom.review.progress, materials: dom.review.materialOpenCount });
    addAssert('回炉第 1 题带完整信息类材料，第 10 题带 8 个断句多选框', dom.review.q1HasPassage === true && dom.review.q10HasDuanju === 8, { q1Passage: dom.review.q1HasPassage, q10Duanju: dom.review.q10HasDuanju });
    addStep('进入回炉视图', { ids: dom.review.questionIds, progress: dom.review.progress });

    await clickRadio('#view-review', 'GK2026-YW-01', 'A');
    await setDuanju('#view-review', 'GK2026-YW-10', 'BEG');
    await clickRadio('#view-review', 'GK2026-YW-15', 'A');
    await clickRadio('#view-review', 'GK2026-YW-19', 'A');
    await sleep(80);
    addAssert('回炉 4 题全部作答应显示 4 / 4', (await text('#review-progress')) === '回炉已作答 4 / 4', await text('#review-progress'));
    await click('#btn-submit-review', '提交回炉首轮');
    await sleep(200);
    dom.reviewFail = await evalJS(`(() => {
      const s = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}));
      return { status: s.reviewTask.status, nextDue: s.reviewTask.nextDue, attempts: s.reviewTask.reviewAttempts.length, feedback: document.getElementById('review-feedback').textContent.trim().slice(0, 200) };
    })()`);
    addAssert('回炉首轮有错题：状态 failed、下次仍为 2026-12-31', dom.reviewFail.status === 'failed' && dom.reviewFail.nextDue === '2026-12-31', dom.reviewFail);
    addAssert('回炉失败反馈明确显示未通过', dom.reviewFail.feedback.includes('回炉未通过'), dom.reviewFail.feedback);
    await evalJS(`(() => { const el = document.getElementById('review-feedback'); el && el.scrollIntoView({ block: 'center' }); return true; })()`);
    await sleep(120);
    const shotRevFail = await screenshot('review-failed.png');
    addStep('回炉首轮未通过', { status: dom.reviewFail.status, attempts: dom.reviewFail.attempts });

    await clickRadio('#view-review', 'GK2026-YW-01', 'C');
    await setDuanju('#view-review', 'GK2026-YW-10', 'BEH');
    await clickRadio('#view-review', 'GK2026-YW-15', 'D');
    await clickRadio('#view-review', 'GK2026-YW-19', 'B');
    await sleep(80);
    await click('#btn-submit-review', '提交回炉订正');
    await sleep(200);
    dom.reviewPass = await evalJS(`(() => {
      const s = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}));
      return { status: s.reviewTask.status, nextDue: s.reviewTask.nextDue, passedAt: s.reviewTask.passedAt, attempts: s.reviewTask.reviewAttempts.length, feedback: document.getElementById('review-feedback').textContent.trim().slice(0, 200) };
    })()`);
    addAssert('回炉订正全对后状态 passed、下次复习 2027-01-02', dom.reviewPass.status === 'passed' && dom.reviewPass.nextDue === '2027-01-02' && dom.reviewPass.passedAt === '2026-12-30', dom.reviewPass);
    addAssert('回炉通过留下 2 次尝试记录并显示回炉通过', dom.reviewPass.attempts === 2 && dom.reviewPass.feedback.includes('回炉通过'), dom.reviewPass);
    await evalJS(`(() => { const el = document.getElementById('review-feedback'); el && el.scrollIntoView({ block: 'center' }); return true; })()`);
    await sleep(120);
    const shotRevPass = await screenshot('review-passed.png');
    addStep('回炉订正通过', { status: dom.reviewPass.status, nextDue: dom.reviewPass.nextDue, attempts: dom.reviewPass.attempts });

    await click('#btn-back-entry-review', '返回入口');
    await waitFor(`document.body.dataset.view === 'entry'`, 5000, '回炉后返回入口');
    await sleep(150);
    dom.entryAfterReview = {
      reviewTag: await text('#review-status-tag'),
      reviewSummary: await text('#review-summary'),
      weakest: await text('#weakest-text'),
      startReviewHidden: await evalJS(`document.getElementById('btn-start-review').hidden`)
    };
    addAssert('入口显示回炉已通过', dom.entryAfterReview.reviewTag === '已通过', dom.entryAfterReview.reviewTag);
    addAssert('入口显示下次复习 2027-01-02 且隐藏再次回炉按钮', dom.entryAfterReview.reviewSummary.includes('2027-01-02') && dom.entryAfterReview.startReviewHidden === true, dom.entryAfterReview);
    const shotReviewEntry = await screenshot('entry-after-review-passed.png');

    addAssert('页面无未捕获异常', pageErrors.length === 0, pageErrors);
    addAssert('页面无 error 级控制台日志', consoleErrors.length === 0, consoleErrors);

    const finalState = await state();
    const evidence = {
      schema: 'p209-v16-yw-exam-runtime-evidence/v1',
      generatedAt: new Date().toISOString(),
      startedAt,
      browser: edgeVer + '（headless=new，CDP 驱动真实点击、刷新与回炉）',
      url: INDEX_URL,
      baseDate: '2026-12-30',
      examDate: '2027-01-25',
      storageKey: STORAGE_KEY,
      steps,
      assertions,
      dom,
      finalState,
      screenshots: [shotEntry, shotExam, shotDuanju, shotResult, shotMethod, shotReload, shotRevFail, shotRevPass, shotReviewEntry],
      pageErrors,
      consoleErrors
    };
    const evidencePath = path.join(SCREEN_DIR, 'runtime-evidence.json');
    fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n', 'utf8');

    console.log('P209_V16_YW_EXAM_PASS');
    console.log(JSON.stringify({
      assertions: assertions.length,
      steps: steps.length,
      score: dom.result.score,
      wrongCount: dom.result.wrongCount,
      subjectiveSelf: dom.selfEval.summary,
      reviewTaskCount: dom.reviewCreated.questionIds.length,
      reviewFail: dom.reviewFail.status,
      reviewPass: dom.reviewPass.status,
      screenshots: evidence.screenshots,
      evidence: path.relative(process.cwd(), evidencePath)
    }, null, 2));
  } finally {
    try { await cdp.send('Browser.close'); } catch (e) {}
    cdp.close();
    await sleep(400);
    try { if (!proc.killed) proc.kill(); } catch (e) {}
    try { await sleep(300); fs.rmSync(userDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }); } catch (e) {}
  }
}

main().catch((err) => {
  console.error('P209_V16_YW_EXAM_FAIL');
  console.error(err && err.stack ? err.stack : String(err));
  process.exit(1);
});
