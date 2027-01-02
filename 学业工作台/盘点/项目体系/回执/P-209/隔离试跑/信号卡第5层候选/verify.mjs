import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const EVIDENCE_DIR = path.join(HERE, 'evidence');
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const HTML_FILE = path.join(HERE, 'index.html');
const JSON_FILE = path.join(HERE, 'data/应试判断逻辑库.json');
const REPORT_FILE = path.join(HERE, 'build-report.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assertions = [];
let failed = 0;
function assert(name, cond, detail = '') {
  const ok = !!cond;
  const detailText = typeof detail === 'string' ? detail : JSON.stringify(detail);
  assertions.push({ name, ok, detail: detailText });
  if (!ok) { failed++; console.error('FAIL ' + name + (detailText ? ' :: ' + detailText : '')); }
}
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

class CDP {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.nextId = 1; this.pending = new Map(); this.events = []; }
  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.onopen = () => resolve();
      ws.onerror = (ev) => reject(new Error('WebSocket 连接失败：' + (ev.message || 'error')));
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id) {
          const p = this.pending.get(msg.id); if (!p) return;
          this.pending.delete(msg.id);
          if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else p.resolve(msg.result);
        } else if (this.onEvent) this.onEvent(msg);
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
    srv.listen(0, '127.0.0.1', () => { const port = srv.address().port; srv.close(() => resolve(port)); });
  });
}
async function launchEdge() {
  if (!fs.existsSync(EDGE)) throw new Error('找不到 Edge：' + EDGE);
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v19-logic-cdp-'));
  const port = await freePort();
  const proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + port, '--user-data-dir=' + userDir, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  proc.stderr.on('data', (c) => { errBuf += c.toString(); });
  const t0 = Date.now();
  let wsUrl = null;
  while (Date.now() - t0 < 20000) {
    try {
      const res = await fetch('http://127.0.0.1:' + port + '/json/version');
      if (res.ok) { const info = await res.json(); if (info.webSocketDebuggerUrl) { wsUrl = info.webSocketDebuggerUrl; break; } }
    } catch (e) {}
    await sleep(150);
  }
  if (!wsUrl) throw new Error('等待 DevTools 端口超时：' + errBuf.slice(-500));
  return { proc, userDir, wsUrl };
}

// 静态校验
const report = JSON.parse(fs.readFileSync(REPORT_FILE, 'utf8'));
const html = fs.readFileSync(HTML_FILE, 'utf8');
const lib = JSON.parse(fs.readFileSync(JSON_FILE, 'utf8'));
assert('构建报告 ok=true 且 31 项检查全绿', report.ok === true && Object.values(report.checks).every(Boolean) && Object.keys(report.checks).length === 31, report.checks);
assert('数据计数：825 考法 / 30 题型 / 51 复合 / 149 真题 / 15 物理索引', lib.stats.knowledgeCards === 825 && lib.stats.typeCards === 30 && lib.stats.compositeCards === 51 && lib.stats.questionCards === 149 && lib.stats.physicsIndexed === 15, lib.stats);
assert('v2.1.3 判断链四层全覆盖：1055/1055 张三句判据 + 判定链（audit-patch 996 条 = v32 924 + v33 72）', lib.version === 'v2.1.3' && report.auditPatch.edits === 996 && report.auditPatch.applied === 993 && report.auditPatch.alreadyApplied === 3 && lib.stats.judgmentCoverage.totalCards === 1055 && lib.stats.judgmentCoverage.withSentenceParts === 1055 && lib.stats.judgmentCoverage.withLogic === 1055 && lib.stats.judgmentCoverage.layers.type.sentenceParts === 30 && lib.stats.judgmentCoverage.layers.knowledge.sentenceParts === 825 && lib.stats.judgmentCoverage.layers.composite.sentenceParts === 51 && lib.stats.judgmentCoverage.layers.question.sentenceParts === 149, { ...lib.stats.judgmentCoverage, version: lib.version, auditPatch: report.auditPatch });
assert('v2 判断链覆盖：825/825 有对比边界，149/149 有工具排除', lib.stats.knowledgeWithContrasts === 825 && lib.stats.knowledgeContrastPairs >= 825 && lib.stats.knowledgeContrastMulti === 110 && lib.stats.questionWithToolExclusions === 149 && lib.stats.questionToolChoiceTotal === 596, { kc: lib.stats.knowledgeWithContrasts, pairs: lib.stats.knowledgeContrastPairs, multi: lib.stats.knowledgeContrastMulti, qex: lib.stats.questionWithToolExclusions, qtc: lib.stats.questionToolChoiceTotal });
assert('825 考法卡四要素齐全（看到/先想/依据/边界）', lib.knowledgeCards.every((c) => c.see.length && c.think && c.basis && c.boundary), lib.stats.knowledgeMissing);
assert('825 考法卡三句判据与判定链齐全', lib.knowledgeCards.every((c) => c.sentenceParts.recognize && c.sentenceParts.judge && c.sentenceParts.exclude && c.logic.signal && c.logic.criterion && c.basisParts.contrasts.length > 0), lib.knowledgeCards.filter((c) => !(c.sentenceParts && c.logic && c.basisParts.contrasts.length)).map((c) => c.id).slice(0, 5));
assert('149 题级卡四要素齐全（看到/先想/依据/作答形态）', lib.questionCards.every((q) => q.see.length && q.think && q.basis && q.answerForm), lib.questionCards.filter((q) => !(q.see.length && q.think && q.basis && q.answerForm)).map((q) => q.id));
assert('149 题级卡四工具/三错项/三句判据齐全', lib.questionCards.every((q) => q.toolChoices.length === 4 && q.toolExclusions.length === 3 && q.sentenceParts.judge && q.sentenceParts.exclude), lib.questionCards.filter((q) => !(q.toolChoices.length === 4 && q.toolExclusions.length === 3)).map((q) => q.id));
assert('复合卡覆盖 91/149 真题（v2.1.3 起 CP-YW-04 收窄后语文 20 挂复合）', lib.stats.compositeLinkedQuestions === 91 && lib.compositeCards.every((c) => c.questionIds.every((id) => lib.questionCards.some((q) => q.id === id))), lib.stats);
assert('离线约束：HTML 无 http(s):// / fetch( / XMLHttpRequest', !/https?:\/\//.test(html) && !/\bfetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html));
assert('单文件内联数据：含 window.__examLogic 与 DATA', html.includes('window.__examLogic') && html.includes('const DATA ='));
assert('HTML 体积 > 4MB（数据内联）', Buffer.byteLength(html) > 4000000, { bytes: Buffer.byteLength(html) });

// ===== 第 5 层 signalCards 候选断言（独立新增；原 36 项断言保持不变）=====
const signalDraft = JSON.parse(fs.readFileSync(path.join(HERE, 'data/signal-cards-draft.json'), 'utf8'));
assert('[信号层] S1 独立版本与草案身份：signalLayer v0.1.0-draft / 草案·未审定，base 库版本仍 v2.1.3', Boolean(lib.signalLayer) && lib.signalLayer.version === 'v0.1.0-draft' && lib.signalLayer.status === '草案·未审定' && lib.signalLayer.statusCode === 'draft-unreviewed' && lib.signalLayer.independentLayer === true && lib.version === 'v2.1.3', { layer: lib.signalLayer, version: lib.version });
const SIGNAL_CARD_IDS = ['SIG-2026-YW-01', 'SIG-2026-SX-01', 'SIG-2026-SX-03', 'SIG-2026-HX-01', 'SIG-2026-SW-02'];
assert('[信号层] S2 5 张新卡 id/kind/草案状态/必填字段齐全', Array.isArray(lib.signalCards) && lib.signalCards.length === 5 && SIGNAL_CARD_IDS.every((id) => {
  const c = lib.signalCards.find((x) => x.id === id);
  return c && c.kind === 'signalCard' && c.layer === 'signalCards' && c.status === '草案·未审定' && c.statusCode === 'draft-unreviewed'
    && c.name && c.signal && c.see && c.think && c.criterion && c.sentence && c.boundary
    && Array.isArray(c.evidenceQuestionIds) && c.evidenceQuestionIds.length > 0
    && Array.isArray(c.relatedCardIds) && c.relatedCardIds.length > 0;
}), (lib.signalCards || []).map((c) => c.id));
assert('[信号层] S3 3 个别名仅索引：关键词齐全、目标卡均在四层、不与新卡撞号', Array.isArray(lib.signalCardAliases) && lib.signalCardAliases.length === 3 && lib.signalCardAliases.every((a) => {
  const inFour = (tid) => [lib.typeCards, lib.knowledgeCards, lib.compositeCards, lib.questionCards].some((arr) => arr.some((x) => x.id === tid));
  return a.kind === 'signalCardAlias' && a.layer === 'signalCards' && a.disposition === 'index-only-alias-to-existing' && a.status === '草案·未审定'
    && Array.isArray(a.aliasKeywords) && a.aliasKeywords.length > 0
    && Array.isArray(a.targetCardIds) && a.targetCardIds.length > 0 && a.targetCardIds.every(inFour);
}) && !lib.signalCardAliases.some((a) => lib.signalCards.some((c) => c.id === a.aliasId)), (lib.signalCardAliases || []).map((a) => a.aliasId));
assert('[信号层] S4 四层计数与判断链不被信号层改变：825/30/51/149、1055，stats 不挂 signalCards', lib.stats.knowledgeCards === 825 && lib.stats.typeCards === 30 && lib.stats.compositeCards === 51 && lib.stats.questionCards === 149 && lib.stats.judgmentCoverage.totalCards === 1055 && lib.stats.judgmentCoverage.withSentenceParts === 1055 && !Object.prototype.hasOwnProperty.call(lib.stats, 'signalCards'), lib.stats);
assert('[信号层] S5 草稿文件与内联数据同源（5 卡 + 3 别名，版本一致）', signalDraft.version === lib.signalLayer.version && signalDraft.cards.length === lib.signalCards.length && signalDraft.aliases.length === lib.signalCardAliases.length && JSON.stringify(signalDraft.cards.map((c) => c.id)) === JSON.stringify(lib.signalCards.map((c) => c.id)) && JSON.stringify(signalDraft.aliases.map((a) => a.aliasId)) === JSON.stringify(lib.signalCardAliases.map((a) => a.aliasId)));
assert('[信号层] S6 页面内联第 5 层展示区、草案标记与全部 8 个 SIG id', html.includes('signalCards') && html.includes('草案·未审定') && html.includes('v0.1.0-draft') && html.includes('signalEntry') && [...SIGNAL_CARD_IDS, 'SIG-2026-SX-02', 'SIG-2026-HX-03', 'SIG-2026-SW-03'].every((id) => html.includes(id)));

// 浏览器运行态验收
const { proc, userDir, wsUrl } = await launchEdge();
const cdp = new CDP(wsUrl);
await cdp.connect();
const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
const send = (method, params) => cdp.send(method, params, sessionId);
await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
const pageErrors = [];
const consoleErrors = [];
const netRequests = [];
cdp.onEvent = (ev) => {
  if (ev.method === 'Runtime.exceptionThrown') pageErrors.push(ev.params.exceptionDetails.text + ' ' + (ev.params.exceptionDetails.exception && ev.params.exceptionDetails.exception.description || ''));
  if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error') consoleErrors.push(ev.params.entry.text);
  if (ev.method === 'Network.requestWillBeSent') netRequests.push(ev.params.request.url);
};
async function evalJS(expression) {
  const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (res.exceptionDetails) throw new Error('页面脚本异常：' + (res.exceptionDetails.exception && res.exceptionDetails.exception.description || res.exceptionDetails.text));
  return res.result.value;
}
async function waitFor(expression, timeoutMs = 15000, label = expression) {
  const t0 = Date.now(); let lastErr = '';
  while (Date.now() - t0 < timeoutMs) {
    try { if (await evalJS(expression)) return true; } catch (e) { lastErr = e.message; }
    await sleep(80);
  }
  throw new Error('等待超时：' + label + (lastErr ? '（' + lastErr + '）' : ''));
}
async function click(selector) {
  const ok = await evalJS('(() => { const el = document.querySelector(' + JSON.stringify(selector) + '); if (!el) return false; el.click(); return true; })()');
  if (ok !== true) throw new Error('点击失败 ' + selector + '：' + ok);
  await sleep(120);
}
async function setSearch(value) {
  const v = await evalJS('(() => { const el = document.querySelector("#search"); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(el, ' + JSON.stringify(value) + '); el.dispatchEvent(new Event("input", { bubbles: true })); return el.value; })()');
  if (v !== value) throw new Error('搜索框设置失败');
  await sleep(180);
}
async function clickChip(subject) {
  const ok = await evalJS('(() => { const el = Array.from(document.querySelectorAll("#subjectChips .chip")).find((x) => x.dataset.subject === ' + JSON.stringify(subject) + '); if (!el) return false; el.click(); return true; })()');
  if (!ok) throw new Error('找不到学科筛选：' + subject);
  await sleep(180);
}
const shots = [];
async function screenshot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const file = path.join(EVIDENCE_DIR, name);
  fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
  shots.push({ file: 'evidence/' + name, bytes: fs.statSync(file).size });
}
async function cardCount() { return evalJS('document.querySelectorAll("#app .card").length'); }
async function metaText() { return evalJS('document.querySelector("#resultMeta").innerText'); }

const fileUrl = pathToFileURL(HTML_FILE).href;
await send('Page.navigate', { url: fileUrl });
await waitFor('document.readyState === "complete" && !!window.__examLogic && document.querySelectorAll("#heroStats .stat").length === 6', 15000, 'v19 页面就绪');
await sleep(250);

// 1 总纲
const guideInfo = await evalJS('({title: document.title, stats: window.__examLogic.data.stats, tabs: document.querySelectorAll("#tabs .tab").length, layers: document.querySelectorAll(".layer").length, tpls: document.querySelectorAll(".tpl").length, checks: document.querySelectorAll(".check").length, se: document.querySelectorAll(".se-row").length, usage: document.querySelectorAll(".usage .u").length, failures: document.querySelectorAll(".failure").length, guidePanel: document.querySelectorAll(".panel").length, bodyText: document.body.innerText.length})');
assert('页面标题与数据同源（v2.1.3 / 825/30/51/149/15/91）', guideInfo.title.includes('v2.1.3') && guideInfo.stats.knowledgeCards === 825 && guideInfo.stats.typeCards === 30 && guideInfo.stats.compositeCards === 51 && guideInfo.stats.questionCards === 149 && guideInfo.stats.physicsIndexed === 15 && guideInfo.stats.compositeLinkedQuestions === 91, { title: guideInfo.title, stats: guideInfo.stats });
assert('总纲页五页签 + 四层 + 四句模板 + 八环节 + 五步 + 四错因', guideInfo.tabs === 5 && guideInfo.layers === 4 && guideInfo.tpls === 4 && guideInfo.checks === 8 && guideInfo.se === 5 && guideInfo.usage === 4 && guideInfo.failures === 4 && guideInfo.guidePanel >= 6, guideInfo);
const guideText = await evalJS('document.querySelector("#app").innerText');
assert('总纲含关键口径：v2.1.3 四层 1055 张 / 识别句判定句排除句 / 判据失守 / 模型提出逻辑验收 / 优先队列', guideText.includes('v2.1.3') && guideText.includes('v2.1.2') && guideText.includes('1055') && guideText.includes('识别句') && guideText.includes('判定句') && guideText.includes('排除句') && guideText.includes('判据失守') && guideText.includes('模型负责提出') && guideText.includes('优先队列'));
const headerText = await evalJS('document.querySelector(".eyebrow").innerText');
assert('页头标注 v19 / v2.1.3，不带旧版 v18 / v2.1.2 / v2.0', headerText.includes('v19') && headerText.includes('v2.1.3') && !headerText.includes('v18') && !headerText.includes('v2.1.2') && !headerText.includes('v2.0'), headerText);
await screenshot('01-总纲.png');

// 2 题型卡
await click('#tabs .tab[data-view="types"]');
await waitFor('document.querySelectorAll("#app .card").length === 30', 8000, '题型卡 30 张');
const typeInfo = await evalJS('({n: document.querySelectorAll("#app .card").length, first: document.querySelector("#app .card").dataset.id, hasSee: !!document.querySelector("#app .card .block.see"), hasThink: !!document.querySelector("#app .card .block.think"), hasBasis: !!document.querySelector("#app .card .block.basis"), hasWarn: !!document.querySelector("#app .card .block.warn"), hasJudge: !!document.querySelector("#app .card .sentence"), hasSentence: !!document.querySelector("#app .card details"), cardText: document.querySelector("#app .card").innerText})');
assert('题型卡页渲染 30 张且首卡为数学 QT-SX-CHOICE', typeInfo.n === 30 && typeInfo.first === 'QT-SX-CHOICE', typeInfo.n);
assert('题型卡含“识别句/判定句/排除句/判断依据/动作链”五块', typeInfo.hasSee && typeInfo.hasThink && typeInfo.hasBasis && typeInfo.hasWarn && typeInfo.hasJudge && typeInfo.hasSentence && typeInfo.cardText.includes('就判为') && typeInfo.cardText.includes('排除句'), { hasSee: typeInfo.hasSee, hasThink: typeInfo.hasThink, hasBasis: typeInfo.hasBasis, hasWarn: typeInfo.hasWarn, hasJudge: typeInfo.hasJudge, hasSentence: typeInfo.hasSentence });
await screenshot('02-题型卡.png');
await clickChip('物理');
await waitFor('document.querySelectorAll("#app .card").length === 4', 5000, '物理题型卡 4 张');
const physTypeText = await evalJS('document.querySelector("#app").innerText');
assert('物理题型卡 4 张且同源正式物理判断卡', physTypeText.includes('单选题（物理）') && physTypeText.includes('物理卷单项选择题') && !physTypeText.includes('待核'), physTypeText.slice(0, 120));
await clickChip('全部');

// 3 考点考法
await click('#tabs .tab[data-view="knowledge"]');
await waitFor('document.querySelectorAll("#app .card").length === 48', 8000, '考点考法首批 48 张');
let kmeta = await metaText();
assert('考点页初始显示 48 / 825（分批加载）', kmeta.includes('825') && kmeta.includes('48'), kmeta);
const kFirst = await evalJS('({id: document.querySelector("#app .card").dataset.id, sentence: document.querySelector("#app .card .sentence").innerText, see: !!document.querySelector("#app .card .block.see"), think: !!document.querySelector("#app .card .block.think"), basis: !!document.querySelector("#app .card .block.basis"), warn: !!document.querySelector("#app .card .block.warn"), kv: document.querySelectorAll("#app .card .kv b").length, details: document.querySelector("#app .card details") ? 1 : 0})');
assert('考点卡含判定句 + 看到/先想/依据/排除句 + 边界折叠', kFirst.sentence.includes('就判为') && kFirst.see && kFirst.think && kFirst.basis && kFirst.warn && kFirst.kv >= 2 && kFirst.details === 1, kFirst);
await screenshot('03-考点考法.png');
await click('#app .load-more[data-more="knowledge"]');
await waitFor('document.querySelectorAll("#app .card").length === 108', 5000, '加载更多后 108 张');
assert('“加载更多”后 108 张（48 + 60）', (await cardCount()) === 108);
await setSearch('交集运算');
const kSearch = await evalJS('({meta: document.querySelector("#resultMeta").innerText, n: document.querySelectorAll("#app .card").length, text: document.querySelector("#app").innerText})');
assert('搜索“交集运算”命中考点卡并高亮，排除句指向并集/补集', /筛选后 \d+/.test(kSearch.meta) && kSearch.n >= 1 && kSearch.text.includes('交集运算') && kSearch.text.includes('并集运算') && kSearch.text.includes('排除句') && kSearch.n < 825, { meta: kSearch.meta, n: kSearch.n });
await screenshot('06-搜索筛选.png');
await setSearch('');
await clickChip('数学');
await waitFor('document.querySelector("#resultMeta").innerText.includes("76")', 5000, '数学考法筛选 76');
const mathMeta = await metaText();
assert('学科筛选：数学 76 张', mathMeta.includes('76') && mathMeta.includes('/ 825'), mathMeta);
await clickChip('全部');
await setSearch('');

// 4 复合考法
await click('#tabs .tab[data-view="composites"]');
await waitFor('document.querySelectorAll("#app .card").length === 51', 8000, '复合卡 51 张');
const compInfo = await evalJS('({n: document.querySelectorAll("#app .card").length, first: document.querySelector("#app .card").dataset.id, hasInterface: !!document.querySelector("#app .card .interface"), chips: document.querySelectorAll("#app .card .comp-chip").length, hasJudge: !!document.querySelector("#app .card .sentence"), hasWarn: !!document.querySelector("#app .card .block.warn"), text: document.querySelector("#app").innerText, firstText: document.querySelector("#app .card").innerText})');
assert('复合卡页 51 张，首卡 CP-SX-01，含接口与组件标签', compInfo.n === 51 && compInfo.first === 'CP-SX-01' && compInfo.hasInterface && compInfo.chips >= 2, { n: compInfo.n, first: compInfo.first, chips: compInfo.chips });
assert('复合卡含“多知识点复合/多线索复合/物理复合”三类', compInfo.text.includes('多知识点复合') && compInfo.text.includes('多线索复合') && compInfo.text.includes('CP-WL-01'));
assert('复合卡含识别句/判定句/排除句/接口', compInfo.hasJudge && compInfo.hasWarn && compInfo.firstText.includes('就判为') && compInfo.firstText.includes('排除句') && compInfo.firstText.includes('接口'), { hasJudge: compInfo.hasJudge, hasWarn: compInfo.hasWarn });
await screenshot('04-复合考法.png');
await setSearch('CP-HX-03');
await waitFor('document.querySelectorAll("#app .card").length === 1', 5000, '搜索 CP-HX-03');
const oneComp = await evalJS('({id: document.querySelector("#app .card").dataset.id, text: document.querySelector("#app .card").innerText})');
assert('搜索 CP-HX-03 命中且含“电化学 × 氧化还原”与“接口”', oneComp.id === 'CP-HX-03' && oneComp.text.includes('电化学') && oneComp.text.includes('接口'), oneComp.id);
await setSearch('');

// 5 真题卡
await click('#tabs .tab[data-view="questions"]');
await waitFor('document.querySelectorAll("#app .card").length === 36', 8000, '真题首批 36 题');
let qmeta = await metaText();
assert('真题页初始 36 / 149', qmeta.includes('149') && qmeta.includes('36'), qmeta);
const qFirst = await evalJS('({id: document.querySelector("#app .card").dataset.id, sentence: document.querySelector("#app .card .sentence").innerText, text: document.querySelector("#app .card").innerText, warn: !!document.querySelector("#app .card .block.warn"), details: document.querySelector("#app .card details") ? document.querySelector("#app .card details").innerText : ""})');
assert('真题首卡 GK2026-SX-01 含判定句/排除句/四工具/思考链', qFirst.id === 'GK2026-SX-01' && qFirst.sentence.includes('就选工具') && qFirst.warn && qFirst.text.includes('排除句') && qFirst.text.includes('判断依据') && qFirst.details.includes('四个工具') && qFirst.details.includes('思考链'), qFirst.id);
assert('真题首卡工具排除列出三个错项', qFirst.text.includes('平均数公式') && qFirst.text.includes('众数统计') && qFirst.text.includes('极差法'), qFirst.text.slice(0, 120));
await screenshot('05-真题判断卡.png');
await click('#tabs .tab[data-view="composites"]');
await waitFor('document.querySelectorAll("#app .card").length === 51', 5000, '回复核页');
const jumped = await evalJS('(() => { const btn = document.querySelector(".link-btn[data-qid=\\"GK2026-SX-03\\"]"); if (!btn) return "no-btn"; btn.click(); return "clicked"; })()');
if (jumped !== 'clicked') {
  // 首屏可能没有该按钮，改用搜索定位再点
  await setSearch('CP-SX-01');
  await waitFor('!!document.querySelector(".link-btn[data-qid=\\"GK2026-SX-03\\"]")', 4000, 'CP-SX-01 关联按钮');
  await evalJS('document.querySelector(".link-btn[data-qid=\\"GK2026-SX-03\\"]").click()');
}
await waitFor('window.__examLogic.state.view === "questions" && window.__examLogic.state.q === "GK2026-SX-03"', 5000, '关联题跳转');
const jumpInfo = await evalJS('({view: window.__examLogic.state.view, q: window.__examLogic.state.q, search: document.querySelector("#search").value, n: document.querySelectorAll("#app .card").length, text: document.querySelector("#app").innerText})');
assert('复合卡关联题按钮跳转到真题卡并按题号过滤', jumpInfo.view === 'questions' && jumpInfo.search === 'GK2026-SX-03' && jumpInfo.n === 1 && jumpInfo.text.includes('GK2026-SX-03'), { view: jumpInfo.view, q: jumpInfo.q, n: jumpInfo.n });
await setSearch('');
await click('#tabs .tab[data-view="questions"]');
await clickChip('物理');
await waitFor('document.querySelector("#resultMeta").innerText.includes("0") || document.querySelector("#app .empty")', 4000, '物理真题空态');
const physEmpty = await evalJS('document.querySelector("#app").innerText');
assert('物理在真题卡显示空态并指向正式物理判断卡，不混入 149', physEmpty.includes('物理 15 题题级判断卡见正式'), physEmpty.slice(0, 100));
await clickChip('全部');

// 5.5 第 5 层 signalCards 运行态（独立入口，不占 #tabs 页签）
await click('#signalEntry');
await waitFor('document.querySelectorAll(".signal-card").length === 5', 8000, '信号卡 5 张');
const sigInfo = await evalJS('(() => { const cards=[...document.querySelectorAll(".signal-card")]; const aliases=document.querySelectorAll(".signal-alias tbody tr"); const tabs=document.querySelectorAll("#tabs .tab").length; const badges=document.querySelectorAll(".signal-card .signal-badge").length; const aliasBadges=document.querySelectorAll(".signal-alias .signal-badge").length; return { n:cards.length, aliases:aliases.length, tabs, badges, aliasBadges, first:cards[0]?cards[0].dataset.id:"", meta:document.querySelector("#resultMeta").innerText, banner:document.querySelector(".signal-draft-banner")?document.querySelector(".signal-draft-banner").innerText:"" }; })()');
assert('[信号层] R1 进入第5层：5 张信号卡 + 3 别名行；#tabs 仍为 5 个页签（独立入口不占页签）', sigInfo.n === 5 && sigInfo.aliases === 3 && sigInfo.tabs === 5 && sigInfo.badges === 5 && sigInfo.aliasBadges === 3, sigInfo);
assert('[信号层] R2 首卡 YW-01，元信息与横幅标注独立版本和草案身份', sigInfo.first === 'SIG-2026-YW-01' && sigInfo.meta.includes('v0.1.0-draft') && sigInfo.banner.includes('草案·未审定'), sigInfo);
await screenshot('07-信号卡第5层候选.png');
await setSearch('化学图像');
await waitFor('document.querySelectorAll(".signal-card").length === 1', 5000, '信号卡搜索 化学图像');
const sigSearch = await evalJS('({n:document.querySelectorAll(".signal-card").length,id:document.querySelector(".signal-card").dataset.id,text:document.querySelector("#app").innerText})');
assert('[信号层] R3 搜索“化学图像”仅命中 SIG-2026-HX-01 且含三读口径', sigSearch.n === 1 && sigSearch.id === 'SIG-2026-HX-01' && sigSearch.text.includes('轴 → 点 → 曲线'), sigSearch);
await setSearch('');
await clickChip('数学');
await waitFor('document.querySelectorAll(".signal-card").length === 2', 5000, '数学信号卡 2 张');
const sigMath = await evalJS('Array.from(document.querySelectorAll(".signal-card")).map((c)=>c.dataset.id).join(",")');
assert('[信号层] R4 学科筛选“数学”得 SX-01/SX-03 两张', sigMath === 'SIG-2026-SX-01,SIG-2026-SX-03', sigMath);
await clickChip('全部');
const jumpedSig = await evalJS('(() => { const b=document.querySelector(".signal-card .link-btn[data-qid]"); if(!b) return "no-btn"; const id=b.dataset.qid; b.click(); return id; })()');
await waitFor('window.__examLogic.state.view === "questions"', 5000, '信号卡证据跳转真题');
const sigJump = await evalJS('({view:window.__examLogic.state.view,q:window.__examLogic.state.q,n:document.querySelectorAll("#app .card").length})');
assert('[信号层] R5 证据真题按钮跳转真题卡并按题号过滤（关联互通）', jumpedSig && jumpedSig !== 'no-btn' && sigJump.view === 'questions' && sigJump.q === jumpedSig && sigJump.n === 1, { jumpedSig, sigJump });
await click('#tabs .tab[data-view="guide"]');
await waitFor('document.querySelectorAll(".layer").length === 4', 6000, '回总纲原四层');
const guideAfter = await evalJS('({layers:document.querySelectorAll(".layer").length, panels:document.querySelectorAll(".panel").length, tabs:document.querySelectorAll("#tabs .tab").length, entry:!!document.querySelector("#signalEntry"), guideCta:!!document.querySelector(".signal-guide-panel [data-view=\\"signals\\"]")})');
assert('[信号层] R6 回总纲：原四层仍为 4、页签 5、候选入口与总纲面板均在（不破坏原页面）', guideAfter.layers === 4 && guideAfter.tabs === 5 && guideAfter.entry === true && guideAfter.guideCta === true && guideAfter.panels >= 7, guideAfter);

// 6 运行态错误与网络
assert('页面零 pageerror', pageErrors.length === 0, pageErrors);
assert('控制台零 error', consoleErrors.length === 0, consoleErrors);
const remoteReqs = netRequests.filter((u) => /^https?:/i.test(u));
assert('运行态零远程请求（全离线 file://）', remoteReqs.length === 0, remoteReqs);

// 证据落盘
const evidence = {
  schema: 'p209/exam-judgment-library/runtime-evidence/v2.1.3',
  checkedAt: new Date().toISOString(),
  html: { path: 'index.html', bytes: fs.statSync(HTML_FILE).size, sha256: sha256(fs.readFileSync(HTML_FILE)) },
  data: { path: 'data/应试判断逻辑库.json', bytes: fs.statSync(JSON_FILE).size, sha256: sha256(fs.readFileSync(JSON_FILE)) },
  stats: lib.stats,
  signalLayer: lib.signalLayer,
  pageTitle: await evalJS('document.title'),
  netRequests: [...new Set(netRequests)],
  remoteReqCount: remoteReqs.length,
  pageErrors,
  consoleErrors,
  shots,
  assertions
};
fs.writeFileSync(path.join(EVIDENCE_DIR, 'runtime-evidence.json'), JSON.stringify(evidence, null, 2), 'utf8');
console.log(`P209_V19_LOGIC_LIBRARY_VERIFY_${failed ? 'FAIL' : 'PASS'} ${assertions.length - failed}/${assertions.length}`);
if (failed) {
  for (const a of assertions.filter((x) => !x.ok)) console.error(' - ' + a.name + ' :: ' + a.detail.slice(0, 300));
}
cdp.close();
try { proc.kill(); } catch (e) {}
try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
process.exit(failed ? 1 : 0);
