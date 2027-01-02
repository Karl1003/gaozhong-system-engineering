import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const REPO = path.resolve(HERE, '../../../../../../../..');
const SRC_BANK = path.join(REPO, '学业工作台/content/quiz/banks/gk2026-hb-YW.json');
const SRC_MD = path.join(REPO, '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-002_2026年全国1卷语文高考真题含详解.md');
const BUILD = path.join(HERE, 'build.mjs');
const INDEX = path.join(ROOT, 'index.html');
const DATA = path.join(ROOT, 'data/exam-model-v1.json');
const REPORT = path.join(ROOT, 'reports/verify-report.json');
const BUILD_REPORT = path.join(ROOT, 'reports/build-report.json');
const SCREEN_DIR = path.join(ROOT, 'reports');
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const INDEX_URL = pathToFileURL(INDEX).href;
const STORAGE_KEY = 'p209-v42-yuwen2026-exam-v1-q10align-candidate';
const VERSION = 'v42-yuwen2026-exam-v1-q10align-candidate';
const PARITY = path.join(HERE, 'parity-v2-split.mjs');
const BASE_DATE = '2027-01-01';
const PINS = {
  bank: { bytes: 131043, sha256: 'd6698b3402a06a240904d13689564c65d74ad8617a078245e6ebd7a1179e8e65' },
  md: { bytes: 57810, sha256: 'd739064f76107684410e2b5840503279131dd4a90336f2019e5eac9846a42442' },
  answers: 'C,D,A,D,C,A,D,D,B',
  scores: [3, 3, 3, 4, 6, 3, 3, 6, 8, 3, 3, 3, 8, 3, 3, 6, 6, 4, 3, 4, 5, 60],
  sections: ['信息类文本阅读', '文学类文本阅读', '文言文阅读', '古代诗歌阅读', '名篇名句默写', '语言文字运用', '写作'],
  passageGroups: [[1, 2, 3, 4, 5], [6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17], [18, 19, 20, 21]],
  passageChars: [1956, 2377, 801, 94, 768],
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
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v42-cdp-'));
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

  const parityRun = spawnSync(process.execPath, [PARITY], { encoding: 'utf8' });
  assert('v2-split 正式判分 parity 脚本通过（multi-exact B/E/H + 客观30/主观120）', parityRun.status === 0, (parityRun.stdout || '') + (parityRun.stderr || ''));

  const bankBuf = fs.readFileSync(SRC_BANK);
  assert('语文题库 JSON pin 未变', bankBuf.length === PINS.bank.bytes && sha256(bankBuf) === PINS.bank.sha256, { bytes: bankBuf.length, sha: sha256(bankBuf) });
  const mdBuf = fs.readFileSync(SRC_MD);
  assert('HB-002 源 MD 对照 pin 未变', mdBuf.length === PINS.md.bytes && sha256(mdBuf) === PINS.md.sha256, { bytes: mdBuf.length, sha: sha256(mdBuf) });
  const mdText = mdBuf.toString('utf8');
  const bank = JSON.parse(bankBuf.toString('utf8'));
  const model = readJson(DATA);
  const report = readJson(BUILD_REPORT);
  assert('build-report result PASS', report.result === 'PASS', report.result);
  assert('build-report 输出哈希与文件一致', report.output.data.sha256 === h.data && report.output.html.sha256 === h.html, report.output);
  assert('模型版本/存储键/回炉配置正确（候选 scope=objective-auto-only，含 multi-exact）', model.version === VERSION && model.exam.storageKey === STORAGE_KEY && model.exam.review.rule === 'R2_RELEARN' && model.exam.review.dueOffsetHours === 24 && model.exam.review.storage === 'localStorage-only' && model.exam.review.scope === 'objective-auto-only' && JSON.stringify(model.exam.review.retestKinds) === JSON.stringify(['single-choice', 'multi-exact']), { version: model.version, storageKey: model.exam.storageKey, review: model.exam.review });
  assert('build-report 声明考试闭环/回炉复测/材料共用', report.features.examLoop === true && report.features.reviewRetest === true && report.features.passageShared === true, report.features);
  assert('模型 22 题 / 150 分 / 150 分钟', model.questions.length === 22 && model.exam.totalScore === 150 && model.exam.durationMinutes === 150 && model.exam.durationMs === 9000000, { n: model.questions.length, total: model.exam.totalScore, min: model.exam.durationMinutes });
  assert('时长口径取 HB-002 源文 L31 原句（考试用时150分钟）；题库无时长字段', model.paper.durationNote.includes('考试用时150分钟') && model.paper.durationNote.includes('HB-002 源文 L31') && mdText.includes('考试用时150分钟'), model.paper.durationNote);
  assert('候选模型：9 单选 + 1 multi-exact（Q10）+ 12 非选择；22 题分值序列仍与源标分一致', model.questions.filter((q) => q.answerKind === 'single-choice').length === 9 && model.questions.filter((q) => q.answerKind === 'multi-exact').length === 1 && model.questions.filter((q) => q.answerKind === 'reference-answer').length === 12 && JSON.stringify(model.questions.map((q) => q.score)) === JSON.stringify(PINS.scores), model.questions.map((q) => q.score).join(','));
  assert('候选分值口径 客观30/主观120（原始题库口径 27/123 留痕于 build-report）', model.exam.objectiveScore === 30 && model.exam.subjectiveScore === 120 && model.exam.objectiveCount === 10 && model.exam.subjectiveCount === 12, { obj: model.exam.objectiveScore, subj: model.exam.subjectiveScore, raw: report.counts });
  assert('9 单选答案序列与源一致（C,D,A,D,C,A,D,D,B），Q10 多选答案 BEH', model.exam.answerKey === PINS.answers && model.exam.multiAnswerKey === 'BEH', { answerKey: model.exam.answerKey, multi: model.exam.multiAnswerKey });
  assert('build-report 留痕原始 27/123 与候选 30/120、multiExact=1', report.counts.rawBankObjectiveScore === 27 && report.counts.rawBankSubjectiveScore === 123 && report.counts.objectiveScore === 30 && report.counts.subjectiveScore === 120 && report.counts.multiExact === 1 && report.q10Alignment && report.q10Alignment.status === 'candidate-aligned-to-formal-v2-split-multi-exact', report.counts);
  assert('模型 sections 7 节（信息类—写作）', model.sections.length === 7 && JSON.stringify(model.sections.map((s) => s.title)) === JSON.stringify(PINS.sections), model.sections.map((s) => s.title));
  assert('sections 题号覆盖 1—22 不重不漏', model.sections.flatMap((s) => s.questionIds).join(',') === Array.from({ length: 22 }, (_, i) => i + 1).join(','), model.sections.map((s) => s.questionIds.join('-')).join(' | '));

  assert('模型 5 份阅读材料分组与字数正确', model.passages.length === 5 && model.passages.every((p, i) => JSON.stringify(p.questionIds) === JSON.stringify(PINS.passageGroups[i]) && p.chars === PINS.passageChars[i]), model.passages.map((p) => p.id + ':' + p.questionIds.join('-') + ':' + p.chars));
  assert('每题 passageId 与分组一致（Q22 无材料）', model.questions.every((q) => q.question === 22 ? q.passageId === null : (model.passages.find((p) => p.id === q.passageId) || { questionIds: [] }).questionIds.includes(q.question)), model.questions.map((q) => q.passageId).join(','));

  const textOf = (blocks) => (blocks || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
  assert('22 题题干均有文本', model.questions.every((q) => textOf(q.stemBlocks).trim().length > 0), model.questions.filter((q) => !textOf(q.stemBlocks).trim()).map((q) => q.question));
  assert('题干题号前缀已去除（Q4/Q10/Q17/Q22）', model.questions.every((q) => !/^\d{1,2}[.．、]/.test(textOf(q.stemBlocks).trim())), model.questions.slice(0, 22).map((q) => textOf(q.stemBlocks).trim().slice(0, 4)).join(' | '));
  const choices = model.questions.filter((q) => q.answerKind === 'single-choice');
  assert('9 道单选选项均为 4 个且 A—D 非空', choices.every((q) => q.options && q.options.kind === 'inline-options' && q.options.items.length === 4 && q.options.items.map((it) => it.label).join('') === 'ABCD' && q.options.items.every((it) => textOf(it.blocks).trim().length > 0)), 'options invalid');
  assert('9 道单选解析均非空且含【答案】与答案字母', choices.every((q) => q.analysisBlocks.length >= 1 && textOf(q.analysisBlocks).includes('【答案】' + q.answer)), 'analysis invalid');
  assert('12 道非选择题参考答案/解析均非空（Q10 已转 multi-exact）', model.questions.filter((q) => q.answerKind === 'reference-answer').every((q) => q.answerBlocks.length >= 1 && textOf(q.answerBlocks).trim().length > 0 && q.analysisBlocks.length >= 1 && textOf(q.analysisBlocks).trim().length > 0), 'free gap');
  assert('模型题号连续；除 Q10 候选归一化外 kind 与只读题库一致（Q10 源 kind=subjective 留痕）', model.questions.every((q, i) => q.question === i + 1 && (q.question === 10 ? (q.kind === 'duanju' && q.candidateAlignment.sourceKind === bank.items[i].kind) : q.kind === bank.items[i].kind)), model.questions.map((q) => q.question + ':' + q.kind).join(','));
  const q10Model = model.questions[9];
  assert('Q10 已对齐 multi-exact：answer=BEH/acceptedLetters=[B,E,H]/8 个 A—H 位置选项/3 分/候选来源齐全', q10Model.answerKind === 'multi-exact' && q10Model.scoringMode === 'multi-exact' && q10Model.answer === 'BEH' && JSON.stringify(q10Model.acceptedLetters) === JSON.stringify(['B', 'E', 'H']) && q10Model.score === 3 && q10Model.options.kind === 'inline-letter-options' && q10Model.options.items.length === 8 && q10Model.options.items.map((it) => it.label).join('') === 'ABCDEFGH' && q10Model.candidateAlignment.sourceDefect.includes('D2') && q10Model.candidateAlignment.formalRef.includes('判分.mjs'), q10Model);
  assert('Q10 题干含断句标记（小人A实不才B…）且源答案 B E H 留痕', textOf(q10Model.stemBlocks).includes('小人A实不才B') && textOf(q10Model.stemBlocks).includes('赖之H') && q10Model.candidateAlignment.sourceAnswerRaw.replace(/\s/g, '') === 'BEH', textOf(q10Model.stemBlocks).slice(0, 60));
  assert('Q17 默写答案含 烟柳画桥/风帘翠幕 且 type=默写题', textOf(model.questions[16].answerBlocks).includes('烟柳画桥') && textOf(model.questions[16].answerBlocks).includes('风帘翠幕') && model.questions[16].type === '默写题' && model.questions[16].score === 6, textOf(model.questions[16].answerBlocks).slice(0, 40));
  assert('Q22 作文 60 分且解析含命题解读与例文', model.questions[21].score === 60 && model.questions[21].type === '作文' && textOf(model.questions[21].analysisBlocks).includes('命题解读') && textOf(model.questions[21].analysisBlocks).includes('例文'), textOf(model.questions[21].analysisBlocks).slice(0, 40));
  assert('Q22 题干含“不少于 800 字”', textOf(model.questions[21].stemBlocks).includes('不少于 800 字'), textOf(model.questions[21].stemBlocks).slice(-40));
  assert('Q19 语句复位答案 B 且选项为语序串', model.questions[18].answer === 'B' && textOf(model.questions[18].options.items[0].blocks) === '①⑤③④②', textOf(model.questions[18].options.items[0].blocks));
  assert('材料一含 材料一/材料二 并含出处', textOf(model.passages[0].blocks).includes('材料一') && textOf(model.passages[0].blocks).includes('材料二') && textOf(model.passages[0].blocks).includes('摘编自'), textOf(model.passages[0].blocks).slice(0, 30));
  assert('模型无 Markdown 图片/HTML 注释/外链残留', !['![', '<!--', 'http://', 'https://'].some((s) => JSON.stringify(model).includes(s)), 'leak found');
  assert('模型 source 指向语文题库并带双 pin', model.source && model.source.bankBytes === PINS.bank.bytes && model.source.bankSha256 === PINS.bank.sha256 && model.source.mdBytes === PINS.md.bytes && model.source.mdSha256 === PINS.md.sha256 && model.source.quality === '真题原卷解析版', model.source);

  const html = fs.readFileSync(INDEX, 'utf8');
  const count = (re, s = html) => (s.match(re) || []).length;
  const examPart = html.split('<div id="exam-card-list">')[1].split('<div class="bottom-actions">')[0];
  const resultPart = html.split('<div id="result-list">')[1].split('<div class="entry-cta">')[0];
  assert('HTML 22 张作答卡 / 22 张结果卡 / 22 个导航', count(/class="card exam-card"/g) === 22 && count(/class="card result-card"/g) === 22 && count(/class="qnav-btn"/g) === 22, { exam: count(/class="card exam-card"/g), result: count(/class="card result-card"/g), nav: count(/class="qnav-btn"/g) });
  assert('HTML 9 单选 ×4 选项 = 36 个 radio（全在作答区）；Q10 另有 8 个 multi checkbox', count(/class="choice-input"/g) === 36 && count(/class="choice-input"/g, examPart) === 36 && count(/class="multi-input"/g) === 8 && count(/class="multi-input"/g, examPart) === 8, { radio: count(/class="choice-input"/g), multi: count(/class="multi-input"/g) });
  assert('HTML 12 个文字作答框（Q10 已移除）/ 12 个自评输入 / 10 个错因选择（9 单选+Q10）', count(/class="ans-text"/g) === 12 && count(/class="self-score"/g) === 12 && count(/class="reason-select"/g) === 10, { ans: count(/class="ans-text"/g), self: count(/class="self-score"/g), reason: count(/class="reason-select"/g) });
  assert('HTML 21 处阅读材料折叠块（5/4/5/3/4 共用）', count(/class="material"/g) === 21 && count(/class="material"/g, examPart) === 21 && count(/class="material"/g, resultPart) === 0, count(/class="material"/g));
  assert('HTML 12 处自评框全在结果区、36 radio 与 8 checkbox 均不在结果区', count(/class="self-score"/g, resultPart) === 12 && count(/class="choice-input"/g, resultPart) === 0 && count(/class="multi-input"/g, resultPart) === 0, { selfResult: count(/class="self-score"/g, resultPart), radioResult: count(/class="choice-input"/g, resultPart), multiResult: count(/class="multi-input"/g, resultPart) });
  const q10ExamHtml = examPart.split('id="exam-q10"')[1].split('id="exam-q11"')[0];
  assert('HTML Q10 作答区为 8 个复选框且无文字框，结果卡含集合全等口径', q10ExamHtml.includes('multi-options') && !q10ExamHtml.includes('ans-text') && (q10ExamHtml.match(/type="checkbox"/g) || []).length === 8 && resultPart.includes('B、E、H（集合全等'), { checkbox: (q10ExamHtml.match(/type="checkbox"/g) || []).length, hasTextarea: q10ExamHtml.includes('ans-text') });
  assert('HTML 离线：无 http(s):// / 外链 script / link', !/https?:\/\//.test(html) && !/<script[^>]+src=/.test(html) && !/<link\b/.test(html), 'external reference found');
  assert('HTML 无 fetch / XMLHttpRequest', !/\bfetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html), 'network api found');
  assert('初始隐藏作答区与结果区', /<section id="view-exam"[^>]*hidden>/.test(html) && /<section id="view-result"[^>]*hidden>/.test(html), 'initial hidden check');
  assert('HTML 含回炉复测弹层与关键控件', ['id="retest-modal"', 'id="retest-question"', 'id="retest-feedback"', 'id="retest-submit"', 'id="retest-close"', 'id="review-summary"', 'id="res-review-line"'].every((s) => html.includes(s)), 'missing retest controls');
  assert('HTML 含回炉复测初始隐藏态', /<div class="modal" id="retest-modal" hidden /.test(html) && /<div class="retest-feedback" id="retest-feedback" hidden>/.test(html), 'retest initial hidden');
  assert('HTML 不含旧版手动标记已回炉按钮/字段', !html.includes('data-review-done-q') && !html.includes('reviewDone') && html.includes('data-retest-open'), 'legacy mark found');
  assert('HTML 标题与页脚含 v42/语文/第76棒', html.includes('<title>P-209 · 2026 湖北语文 · 限时模考与回炉复测闭环（v42 隔离样板）</title>') && html.includes('v42 隔离试跑 · 2026 湖北语文 HB-002') && html.includes('第76棒'), 'title/footer text');
  assert('HTML 入口声明 150:00 / 30 / 120 / 150 分（候选口径）', html.includes('开始考试（150:00）') && html.includes('0 / 30') && html.includes('0 / 120') && html.includes('0 / 150') && html.includes('客观题 10 题 30 分'), 'entry numbers');
  assert('HTML 不含 v41 生物口径残留（2026 湖北生物/v41-/HB-006/75 分钟/36 分）', !html.includes('2026 湖北生物') && !html.includes('v41-') && !html.includes('HB-006') && !html.includes('75 分钟') && !html.includes('36 分'), 'old wording leak');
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

      const entry = {
        view: await evalJS('document.body.dataset.view'),
        h1: await text('h1'),
        notice: await text('#view-entry .notice'),
        startText: await text('#btn-start'),
        cardCount: await evalJS("document.querySelectorAll('#exam-card-list .exam-card').length"),
        navCount: await evalJS("document.querySelectorAll('#qnav .qnav-btn').length"),
        ansCount: await evalJS("document.querySelectorAll('.ans-text').length"),
        materialCount: await evalJS("document.querySelectorAll('.material').length"),
        statText: await evalJS("Array.from(document.querySelectorAll('.hero .stat')).map(s => s.textContent.replace(/\\s+/g,' ').trim()).join(' | ')"),
      };
      assert('入口页 h1 含 2026 湖北语文', entry.h1.includes('2026 湖北语文'), entry.h1);
      assert('入口页声明可重做原题/提交复测且不写 P-204', entry.notice.includes('重做原题') && entry.notice.includes('提交复测') && entry.notice.includes('不写 P-204') && entry.notice.includes('不等同于官方掌握') && entry.notice.includes('非选择题只自评，不进复测'), entry.notice.slice(0, 120));
      assert('入口页显示 150:00 开始按钮', entry.startText.includes('开始考试') && entry.startText.includes('150:00'), entry.startText);
      assert('入口页 22 题卡 / 22 导航 / 12 文字框（Q10 转多选）/ 21 材料块', entry.cardCount === 22 && entry.navCount === 22 && entry.ansCount === 12 && entry.materialCount === 21, { card: entry.cardCount, nav: entry.navCount, ans: entry.ansCount, mat: entry.materialCount });
      assert('入口页四格数据 22 题 / 150 分 / 150:00 / 5 份材料', entry.statText.includes('22') && entry.statText.includes('150') && entry.statText.includes('150:00') && entry.statText.includes('5'), entry.statText);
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
        q1Mat: await evalJS(`(() => { const m = document.querySelector('#exam-q1 .material'); return m ? m.textContent.slice(0, 80) : null; })()`),
        q1Opts: await evalJS("document.querySelectorAll('#exam-q1 .choice-input').length"),
      };
      assert('点击开始后进入 exam 视图', exam.view === 'exam', exam.view);
      assert('计时器进入计时中', exam.timerState === '计时中', exam.timerState);
      assert('计时 1.3 秒后倒计时下降（150:00 → 14x:xx）', exam.timerAfter !== exam.timerBefore && /^14\d:\d\d$/.test(exam.timerAfter), { before: exam.timerBefore, after: exam.timerAfter });
      assert('初始只显示第 1 题', exam.current === '1' && JSON.stringify(exam.visibleCards) === JSON.stringify(['1']), exam.visibleCards);
      assert('初始进度已答 0/22', exam.progress === '已答 0/22', exam.progress);
      assert('第 1 题挂共用阅读材料（含“阅读下面的文字”）且有 4 个选项', /阅读下面的文字/.test(exam.q1Mat || '') && exam.q1Opts === 4, { mat: (exam.q1Mat || '').slice(0, 30), opts: exam.q1Opts });
      screenshots.push(await screenshot('edge-exam-q1.png'));
      addStep('exam-started', exam);

      const key = {};
      model.questions.filter((q) => q.answerKind === 'single-choice').forEach((q) => { key[q.question] = q.answer; });
      for (const n of [1, 2, 3, 7, 11, 12, 15]) {
        await click(`input.choice-input[data-choice-q="${n}"][data-choice-value="${key[n]}"]`, `Q${n}=${key[n]}`);
      }
      await click('input.choice-input[data-choice-q="6"][data-choice-value="A"]', 'Q6=A（故意错选，正确 D）');
      await evalJS(`(() => { const set = (sel, v) => { const el = document.querySelector(sel); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }; set('.ans-text[data-text-q="4"]', '测试作答：深渊科考走向领跑'); set('.ans-text[data-text-q="17"]', '烟柳画桥，风帘翠幕'); set('.ans-text[data-text-q="22"]', '测试作文：我对“成长”一词的理解发生了变化。'); return true; })()`);
      await sleep(150);
      const progressAfter = await text('#exam-progress');
      assert('作答 8 单选（Q19 留空）+ 3 题文字后进度 11/22', progressAfter === '已答 11/22', progressAfter);
      await click('#qnav .qnav-btn[data-goto="10"]', '导航到 Q10');
      await waitFor(`!document.getElementById('exam-q10').hidden && document.querySelector('#qnav .qnav-btn[data-current="true"]').getAttribute('data-goto') === '10'`, 5000, '切到 Q10');
      const q10 = {
        mat: await evalJS(`(() => { const m = document.querySelector('#exam-q10 .material'); return m ? m.textContent.includes('文言文') || m.textContent.includes('材料一') : false; })()`),
        stem: await evalJS(`document.querySelector('#exam-q10 .stem').textContent.slice(0, 40)`),
        checkboxCount: await evalJS(`document.querySelectorAll('#exam-q10 .multi-input').length`),
        hasTextarea: await evalJS(`!!document.querySelector('#exam-q10 .ans-text')`),
        hook: await evalJS(`(() => { const g = window.__v42Exam.gradeObjective; const q = window.__v42Exam.DATA.questions.find(x => x.question === 10); return ['BEH','HBE','B E H','BE','BEG',''].map(c => { const r = g(q, c); return c + ':' + r.verdict + '/' + r.score; }); })()`),
      };
      assert('Q10 挂文言文材料、题干含断句标记、8 个复选框且无文字作答框', q10.mat && q10.stem.includes('断句') && q10.checkboxCount === 8 && q10.hasTextarea === false, q10);
      assert('Q10 页面判分钩子与正式 multi-exact 同口径（BEH/HBE/带空格=正确3分；BE/BEG=错0；空=blank0）', JSON.stringify(q10.hook) === JSON.stringify(['BEH:correct/3', 'HBE:correct/3', 'B E H:correct/3', 'BE:wrong/0', 'BEG:wrong/0', ':blank/0']), q10.hook);
      await evalJS(`(() => { ['B','E','H'].forEach(k => { document.querySelector('#exam-q10 .multi-input[value="' + k + '"]').click(); }); return true; })()`);
      await sleep(120);
      const q10Checked = await evalJS(`({ checked: Array.from(document.querySelectorAll('#exam-q10 .multi-input:checked')).map(i => i.value).join(''), progress: document.getElementById('exam-progress').textContent, stored: JSON.parse(localStorage.getItem('p209-v42-yuwen2026-exam-v1-q10align-candidate')).choices[10] })`);
      assert('Q10 勾选 B/E/H 后进度变 12/22，本地存储规范化为 BEH', q10Checked.checked === 'BEH' && q10Checked.progress === '已答 12/22' && q10Checked.stored === 'BEH', q10Checked);
      screenshots.push(await screenshot('edge-exam-q10.png'));
      await click('#btn-next', '下一题 Q11');
      assert('下一题到 Q11', await evalJS(`!document.getElementById('exam-q11').hidden`), 'Q11 hidden');
      await click('#btn-prev', '上一题 Q10');
      assert('上一题回 Q10', await evalJS(`!document.getElementById('exam-q10').hidden`), 'Q10 hidden');
      await click('#qnav .qnav-btn[data-goto="22"]', '导航到 Q22（作文）');
      await waitFor(`!document.getElementById('exam-q22').hidden`, 4000, '切到 Q22');
      const q22 = {
        hasMat: await evalJS(`!!document.querySelector('#exam-q22 .material')`),
        textareaRows: await evalJS(`document.querySelector('#exam-q22 .ans-text').getAttribute('rows')`),
        stemHas800: await evalJS(`document.querySelector('#exam-q22 .stem').textContent.includes('不少于 800 字')`),
      };
      assert('Q22 作文无阅读材料、12 行作答框、题干含“不少于 800 字”', q22.hasMat === false && q22.textareaRows === '12' && q22.stemHas800, q22);
      await click('#qnav .qnav-btn[data-goto="1"]', '回到 Q1');
      await sleep(300);
      const timerBeforeReload = await text('#exam-timer');
      const stateBeforeReload = await state();
      addStep('answered-and-navigated', { progress: progressAfter, stateBeforeReload: { choicesCount: Object.keys(stateBeforeReload.choices).length, texts: Object.keys(stateBeforeReload.texts).length, current: stateBeforeReload.current } });

      await send('Page.reload', { ignoreCache: true });
      await waitFor(`document.readyState === 'complete' && document.body && document.body.dataset.view === 'exam' && !document.getElementById('exam-q1').hidden`, 15000, '刷新恢复作答视图');
      await sleep(350);
      const restored = {
        view: await evalJS('document.body.dataset.view'),
        choice1: await evalJS(`document.querySelector('input.choice-input[data-choice-q="1"]:checked')?.value || null`),
        choice6: await evalJS(`document.querySelector('input.choice-input[data-choice-q="6"]:checked')?.value || null`),
        choice19: await evalJS(`document.querySelector('input.choice-input[data-choice-q="19"]:checked')?.value || null`),
        q10: await evalJS(`Array.from(document.querySelectorAll('#exam-q10 .multi-input:checked')).map(i => i.value).join('')`),
        text4: await evalJS(`document.querySelector('.ans-text[data-text-q="4"]').value`),
        text22: await evalJS(`document.querySelector('.ans-text[data-text-q="22"]').value`),
        progress: await text('#exam-progress'),
        timer: await text('#exam-timer'),
        timerBeforeReload,
        state: await state(),
      };
      assert('刷新后仍在 exam 视图', restored.view === 'exam', restored.view);
      assert('刷新后 Q1/Q6 选项恢复且 Q19 未答、Q10 多选 BEH 恢复', restored.choice1 === 'C' && restored.choice6 === 'A' && restored.choice19 === null && restored.q10 === 'BEH', { q1: restored.choice1, q6: restored.choice6, q19: restored.choice19, q10: restored.q10 });
      assert('刷新后 Q4/Q22 文字作答恢复', restored.text4 === '测试作答：深渊科考走向领跑' && restored.text22.includes('成长'), { t4: restored.text4, t22: restored.text22 });
      assert('刷新后进度仍 12/22（8 单选 + Q10 + 3 文字）', restored.progress === '已答 12/22', restored.progress);
      assert('刷新后计时未重置（未回到 150:00）', restored.timer !== '150:00' && restored.state.started === true, { timer: restored.timer });
      assert('刷新后状态已答 9 个客观题（8 单选+Q10）+ 3 题文字', Object.keys(restored.state.choices).length === 9 && Object.keys(restored.state.texts).length === 3, { choices: Object.keys(restored.state.choices).length, texts: Object.keys(restored.state.texts).length });
      addStep('refresh-restore', { timer: restored.timer, progress: restored.progress });

      await click('#btn-submit', '打开交卷确认');
      await waitFor(`!document.getElementById('submit-modal').hidden`, 4000, '交卷弹层显示');
      const modalText = await text('#submit-modal-text');
      assert('交卷弹层提示客观题未答 1 题（Q19）、主观题未填 9 题（12 主观-3 已填）', modalText.includes('客观题未答 1 题') && modalText.includes('主观题未填 9 题'), modalText);
      await click('#cancel-submit', '取消交卷');
      assert('取消交卷后弹层隐藏且仍在 exam', await evalJS(`document.getElementById('submit-modal').hidden && document.body.dataset.view === 'exam'`), 'cancel failed');
      await click('#btn-submit', '再次打开交卷确认');
      await click('#confirm-submit', '确认交卷');
      await waitFor(`document.body.dataset.view === 'result' && document.getElementById('res-objective').textContent.includes('24 / 30')`, 8000, '进入结果视图');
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
        verdictQ6: await text('[data-verdict-q="6"]'),
        verdictQ10: await text('[data-verdict-q="10"]'),
        verdictQ19: await text('[data-verdict-q="19"]'),
        yourQ6: await text('[data-your-q="6"]'),
        yourQ10: await text('[data-your-q="10"]'),
        q10SelfScore: await evalJS(`!!document.querySelector('.self-score[data-self-q="10"]')`),
        reasonBoxQ1Hidden: await evalJS(`document.querySelector('[data-reason-box-q="1"]').hidden`),
        reasonBoxQ6Hidden: await evalJS(`document.querySelector('[data-reason-box-q="6"]').hidden`),
        reasonBoxQ19Hidden: await evalJS(`document.querySelector('[data-reason-box-q="19"]').hidden`),
        reviewItems: await evalJS(`document.querySelectorAll('#review-list li').length`),
        reviewText: await text('#review-list'),
        reviewSummary: await text('#review-summary'),
        reviewLine: await text('#res-review-line'),
        reviewHasOpenButtons: await evalJS(`document.querySelectorAll('#review-list [data-retest-open]').length`),
        state: await state(),
      };
      assert('交卷后进入 result 视图', result.view === 'result', result.view);
      assert('客观题自动判分 24 / 30（7 单选对 21 + Q10 断句 3）', result.objective === '24 / 30', result.objective);
      assert('非选择题自评初始 0 / 120', result.subjective === '0 / 120', result.subjective);
      assert('总分 24 / 150', result.total === '24 / 150', result.total);
      assert('客观题统计 对 8 · 错 1 · 未答 1（含 Q10）', result.correct === '对 8 · 错 1 · 未答 1', result.correct);
      assert('结果口径文案含 30 分/120 分/multi-exact 集合全等/整题自评', result.status.includes('30 分') && result.status.includes('120 分') && result.status.includes('集合全等') && result.status.includes('整题自评'), result.status);
      assert('交卷后计时停为“已交卷”', result.timer === '已交卷' && result.timerState === '已交卷', { timer: result.timer, s: result.timerState });
      assert('逐题判定 Q1 正确 / Q6 错误 / Q10 正确 / Q19 未作答', result.verdictQ1 === '正确' && result.verdictQ6 === '错误' && result.verdictQ10 === '正确' && result.verdictQ19 === '未作答', [result.verdictQ1, result.verdictQ6, result.verdictQ10, result.verdictQ19]);
      assert('Q6 你的答案显示 A；Q10 你的答案规范化显示 B、E、H 且无自评框', result.yourQ6 === 'A' && result.yourQ10 === 'B、E、H' && result.q10SelfScore === false, { q6: result.yourQ6, q10: result.yourQ10, self: result.q10SelfScore });
      assert('错因框：Q1 隐藏，Q6/Q19 显示', result.reasonBoxQ1Hidden === true && result.reasonBoxQ6Hidden === false && result.reasonBoxQ19Hidden === false, [result.reasonBoxQ1Hidden, result.reasonBoxQ6Hidden, result.reasonBoxQ19Hidden]);
      assert('回炉清单 2 题（Q6 错题、Q19 未答）', result.reviewItems === 2 && result.reviewText.includes('Q6 错题') && result.reviewText.includes('Q19 未答') && result.reviewHasOpenButtons === 2, result.reviewText.slice(0, 120));
      assert('回炉摘要 待回炉 2 · 已通过 0', result.reviewSummary === '待回炉 2 · 已通过 0' && result.reviewLine.includes('待回炉 2 题'), [result.reviewSummary, result.reviewLine]);
      addStep('submitted-result', { objective: result.objective, correct: result.correct, review: result.reviewSummary });
      screenshots.push(await screenshot('edge-result.png'));

      await evalJS(`(() => { const el = document.querySelector('.self-score[data-self-q="4"]'); el.value = '99'; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await sleep(120);
      const clamp = {
        q4: await evalJS(`document.querySelector('.self-score[data-self-q="4"]').value`),
        subj: await text('#res-subjective'),
        total: await text('#res-total'),
      };
      assert('自评超上限被钳到该题满分（Q4 输入 99 → 4）', clamp.q4 === '4' && clamp.subj === '4 / 120' && clamp.total === '28 / 150', clamp);
      await evalJS(`(() => { const set = (q, v) => { const el = document.querySelector('.self-score[data-self-q="' + q + '"]'); el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }; set(17, 6); set(22, 60); return true; })()`);
      await sleep(120);
      const scored = {
        subj: await text('#res-subjective'),
        total: await text('#res-total'),
        state: await state(),
      };
      assert('自评 Q4=4 + Q17=6 + Q22=60 → 非选择 70 / 120，总分 94 / 150（客观 24）', scored.subj === '70 / 120' && scored.total === '94 / 150', { subj: scored.subj, total: scored.total });
      assert('自评写入 localStorage 且仅 3 题', Object.keys(scored.state.selfScores).length === 3 && scored.state.selfScores['22'] === 60, scored.state.selfScores);

      await evalJS(`(() => { const sel = document.querySelector('.reason-select[data-reason-q="6"]'); sel.value = 'reading'; sel.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
      await sleep(120);
      const reasonText = await text('#review-list');
      assert('为 Q6 选错因“审题失误”后回炉清单显示该错因', reasonText.includes('审题失误') && reasonText.includes('Q6 错题'), reasonText.slice(0, 100));

      await click('#review-list [data-retest-open="6"]', '打开 Q6 回炉复测');
      await waitFor(`!document.getElementById('retest-modal').hidden`, 4000, '回炉复测弹层显示');
      const retest = {
        title: await text('#retest-title'),
        sub: await text('#retest-sub'),
        radioCount: await evalJS(`document.querySelectorAll('#retest-question input[type="radio"]').length`),
        stem: await evalJS(`document.querySelector('#retest-question .stem')?.textContent.slice(0, 30) || null`),
        hasMaterial: await evalJS(`!!document.querySelector('#retest-question .material')`),
        materialText: await evalJS(`document.querySelector('#retest-question .material') ? document.querySelector('#retest-question .material').textContent.slice(0, 60) : null`),
      };
      assert('回炉复测弹层：标题含 Q6 与 客观题 3 分·单选，原题 4 选项克隆，带共用阅读材料（含“割草”）', retest.title.includes('Q6') && retest.title.includes('客观题 3 分') && retest.title.includes('单选') && retest.radioCount === 4 && retest.hasMaterial === true && /割草/.test(retest.materialText || '') && (retest.stem || '').length > 0, retest);
      assert('回炉复测副标题含原定复测日与错因', /原定复测 \d{4}-\d{2}-\d{2}/.test(retest.sub) && retest.sub.includes('审题失误'), retest.sub);
      await click('#retest-submit', '未选就提交复测');
      const warnText = await text('#retest-feedback');
      assert('未选答案提交复测 → 提示先选择一个答案', warnText.includes('请先选择一个答案'), warnText);
      await evalJS(`(() => { const r = document.querySelector('#retest-question input[type="radio"][value="B"]'); r.click(); return true; })()`);
      await click('#retest-submit', '选择错误答案 B 提交复测');
      const failText = await text('#retest-feedback');
      const stAfterFail = await state();
      assert('复测选错 B → 未通过反馈并记录第 1 次尝试', failText.includes('未通过') && failText.includes('正确答案 D') && stAfterFail.review['6'].attempts.length === 1 && stAfterFail.review['6'].passed === false, { failText, rec: stAfterFail.review['6'] });
      await evalJS(`(() => { const r = document.querySelector('#retest-question input[type="radio"][value="D"]'); r.click(); return true; })()`);
      await click('#retest-submit', '选择正确答案 D 提交复测');
      const passText = await text('#retest-feedback');
      const stAfterPass = await state();
      const retestDone = {
        passText,
        submitText: await text('#retest-submit'),
        submitDisabled: await evalJS(`document.getElementById('retest-submit').disabled`),
        summary: await text('#review-summary'),
        reviewText: await text('#review-list'),
        rec: stAfterPass.review['6'],
      };
      assert('复测选对 D → 通过反馈、第 2 次通过、按钮禁用', passText.includes('通过') && retestDone.submitDisabled === true && retestDone.submitText === '已通过' && retestDone.rec.passed === true && retestDone.rec.attempts.length === 2, retestDone.passText);
      assert('通过后回炉摘要 待回炉 1 · 已通过 1，Q6 显示已通过', retestDone.summary === '待回炉 1 · 已通过 1' && retestDone.reviewText.includes('已通过 ✓') && retestDone.reviewText.includes('复测 2 次'), retestDone.summary);
      screenshots.push(await screenshot('edge-retest-pass.png'));
      addStep('retest-flow', { summary: retestDone.summary, attempts: retestDone.rec.attempts.length });

      await click('#retest-close', '关闭复测弹层');
      const closeRetest = { hidden: await evalJS(`document.getElementById('retest-modal').hidden`), view: await evalJS('document.body.dataset.view'), cloneChildren: await evalJS(`document.getElementById('retest-question').children.length`) };
      assert('关闭复测弹层后回到成绩页且克隆的作答区已清空', closeRetest.hidden === true && closeRetest.view === 'result' && closeRetest.cloneChildren === 0, closeRetest);

      await send('Page.reload', { ignoreCache: true });
      await waitFor(`document.readyState === 'complete' && document.body && document.body.dataset.view === 'result' && document.getElementById('res-total').textContent.includes('94 / 150')`, 15000, '刷新恢复结果视图');
      await sleep(300);
      const afterReload = {
        view: await evalJS('document.body.dataset.view'),
        objective: await text('#res-objective'),
        subjective: await text('#res-subjective'),
        total: await text('#res-total'),
        summary: await text('#review-summary'),
        reviewText: await text('#review-list'),
        q6Reason: await evalJS(`document.querySelector('.reason-select[data-reason-q="6"]').value`),
        state: await state(),
      };
      assert('刷新后仍为 result 视图且分数保持 24+70=94（30/120 口径）', afterReload.view === 'result' && afterReload.objective === '24 / 30' && afterReload.subjective === '70 / 120' && afterReload.total === '94 / 150', { o: afterReload.objective, s: afterReload.subjective, t: afterReload.total });
      assert('刷新后回炉通过/错因记录保持（待回炉 1 · 已通过 1）', afterReload.summary === '待回炉 1 · 已通过 1' && afterReload.q6Reason === 'reading' && afterReload.reviewText.includes('已通过 ✓'), { summary: afterReload.summary, reason: afterReload.q6Reason });
      addStep('refresh-result-restore', { total: afterReload.total, summary: afterReload.summary });

      await click('#btn-restart', '打开重新作答确认');
      await waitFor(`!document.getElementById('restart-modal').hidden`, 4000, '重新作答弹层显示');
      await click('#confirm-restart', '确认清空并重来');
      await waitFor(`document.body.dataset.view === 'entry'`, 5000, '回到入口页');
      await sleep(200);
      const afterRestart = {
        view: await evalJS('document.body.dataset.view'),
        storage: await state(),
        progress: await text('#exam-progress'),
        checked: await evalJS(`document.querySelectorAll('input.choice-input:checked').length`),
        ansFilled: await evalJS(`Array.from(document.querySelectorAll('.ans-text')).filter(t => t.value.trim()).length`),
        timer: await text('#exam-timer'),
      };
      assert('清空后回到入口页、localStorage 记录已清除', afterRestart.view === 'entry' && afterRestart.storage === null, { view: afterRestart.view, storage: afterRestart.storage });
      assert('清空后作答/文字/自评控件归零、计时回 150:00', afterRestart.checked === 0 && afterRestart.ansFilled === 0 && afterRestart.timer === '150:00' && afterRestart.progress === '已答 0/22', afterRestart);
      addStep('restart-cleared', { view: afterRestart.view, progress: afterRestart.progress });

      assert('运行期无未捕获页面异常', pageErrors.length === 0, pageErrors.slice(0, 3));
      assert('运行期无 console error', consoleErrors.length === 0, consoleErrors.slice(0, 3));
    } finally {
      cdp.close();
      try { proc.kill(); } catch (e) {}
      try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
    }
    return { steps, screenshots, durationMs: Date.now() - startedAt };
  })();
}

async function main() {
  const staticResult = staticChecks();
  const runtime = await runtimeChecks(staticResult);
  const { model, h } = staticResult;
  assert('全部断言通过', assertions.every((a) => a.ok), assertions.filter((a) => !a.ok).map((a) => a.name));
  const report = {
    schema: 'p209/exam-verify-report/v1',
    builtAt: BASE_DATE,
    result: 'PASS',
    version: VERSION,
    storageKey: STORAGE_KEY,
    outputs: { dataSha256: h.data, htmlSha256: h.html, buildReportSha256: h.buildReport },
    counts: { questions: model.questions.length, singleChoice: model.questions.filter((q) => q.answerKind === 'single-choice').length, multiExact: model.questions.filter((q) => q.answerKind === 'multi-exact').length, objectiveAuto: model.exam.objectiveCount, freeResponse: model.exam.subjectiveCount, objectiveScore: model.exam.objectiveScore, subjectiveScore: model.exam.subjectiveScore, passages: model.passages.length, sections: model.sections.length },
    assertions: assertions.length,
    assertionsPassed: assertions.filter((a) => a.ok).length,
    runtime: { steps: runtime.steps.map((s) => s.step), screenshots: runtime.screenshots, durationMs: runtime.durationMs },
    checkedAt: new Date().toISOString(),
  };
  fs.writeFileSync(REPORT, JSON.stringify({ ...report, items: assertions }, null, 2) + '\n', 'utf8');
  console.log('P209_V42_YUWEN_EXAM_VERIFY PASS');
  console.log('assertions', assertions.length, 'runtimeSteps', runtime.steps.length, 'screenshots', runtime.screenshots.length, 'ms', runtime.durationMs);
  for (const s of runtime.screenshots) console.log('shot', s.file, s.bytes);
  for (const a of assertions) console.log('ok', a.name);
}

main().catch((err) => {
  console.error('P209_V42_YUWEN_EXAM_VERIFY FAIL');
  console.error(err && err.stack ? err.stack : err);
  try {
    fs.writeFileSync(REPORT, JSON.stringify({ schema: 'p209/exam-verify-report/v1', result: 'FAIL', error: String(err && err.message || err), assertions: assertions.length, failed: assertions.filter((a) => !a.ok) }, null, 2) + '\n', 'utf8');
  } catch (e) {}
  process.exit(1);
});
