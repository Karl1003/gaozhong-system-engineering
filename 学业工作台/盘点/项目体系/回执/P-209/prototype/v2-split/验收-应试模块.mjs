import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import net from 'node:net';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadExamPack, loadPhysicsPack, loadChemistryPack, loadExamPacks, EXAM_REL_PATH, PHYSICS_EXAM_REL_PATH, CHEMISTRY_EXAM_REL_PATH } from './源码/应试/数据.mjs';
import { gradeOne, gradeAll } from './源码/应试/判分.mjs';
import { createExamStore, EXAM_STORAGE_KEY } from './源码/应试/存储.mjs';
import { EXAM_VERSION } from './源码/应试/界面.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209_ROOT = path.resolve(HERE, '..', '..');
const SANDBOX = path.join(P209_ROOT, '隔离试跑', '验收沙箱');
const WORKSPACE = path.resolve(HERE, '..', '..', '..', '..', '..', '..');
const EVIDENCE_DIR = path.join(HERE, '验收证据');
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const STORAGE_KEY = EXAM_STORAGE_KEY;
const PHYSICS_STORAGE_KEY = EXAM_STORAGE_KEY + '-WL';
const CHEMISTRY_STORAGE_KEY = EXAM_STORAGE_KEY + '-HX';
const BUILD_FILES = ['build-preview-v2.mjs', 'check-preview-v2.mjs', 'curation.mjs', 'essence.mjs', 'quality-review.mjs', 'quality-review-v48.json'];
const FORMAL_HASH_FILES = ['源码/编排.mjs', '源码/模板/作战台.mjs', '源码/报告/报告.mjs', '源码/报告/内部检查.mjs', '源码/应试/数据.mjs', '源码/应试/判分.mjs', '源码/应试/存储.mjs', '源码/应试/界面.mjs', '源码/应试/判断.mjs', 'index.html', 'report.json'];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const assertions = [];
let failed = 0;

function assert(name, cond, detail = '') {
  const ok = Boolean(cond);
  const detailText = typeof detail === 'string' ? detail : JSON.stringify(detail);
  assertions.push({ name, ok, detail: detailText });
  if (!ok) {
    failed += 1;
    console.error('FAIL ' + name + (detailText ? ' :: ' + detailText : ''));
  }
}

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function hashFormal() {
  return Object.fromEntries(FORMAL_HASH_FILES.map((rel) => [rel, sha256File(path.join(HERE, rel))]));
}

function memStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
    dump: () => Object.fromEntries(map.entries())
  };
}

function copyTree(source, destination) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

function copySandbox() {
  fs.rmSync(SANDBOX, { recursive: true, force: true });
  fs.mkdirSync(SANDBOX, { recursive: true });
  for (const name of BUILD_FILES) fs.copyFileSync(path.join(HERE, name), path.join(SANDBOX, name));
  copyTree(path.join(HERE, '源码'), path.join(SANDBOX, '源码'));
  copyTree(path.join(HERE, 'vendor'), path.join(SANDBOX, 'vendor'));
}

function runBuild(cwd, envExtra = {}) {
  try {
    const stdout = execFileSync(process.execPath, ['build-preview-v2.mjs'], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, ...envExtra },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const match = stdout.match(/checks (\{.*\})\n/);
    const checks = match ? JSON.parse(match[1]) : null;
    const report = JSON.parse(fs.readFileSync(path.join(cwd, 'report.json'), 'utf8'));
    const html = fs.readFileSync(path.join(cwd, 'index.html'), 'utf8');
    return { exit: 0, stdout, stderr: '', checks, report, html };
  } catch (error) {
    return {
      exit: error.status || 1,
      stdout: error.stdout ? String(error.stdout) : '',
      stderr: error.stderr ? String(error.stderr) : String(error.message || error),
      checks: null,
      report: null,
      html: ''
    };
  }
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
    try {
      if (this.ws) this.ws.close();
    } catch (error) {}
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
  if (!fs.existsSync(EDGE)) throw new Error('找不到 Edge：' + EDGE);
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v2split-exam-cdp-'));
  const port = await freePort();
  const proc = spawn(EDGE, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=' + port,
    '--user-data-dir=' + userDir,
    'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  proc.stderr.on('data', (chunk) => { errBuf += chunk.toString(); });
  const started = Date.now();
  let wsUrl = null;
  while (Date.now() - started < 20000) {
    try {
      const response = await fetch('http://127.0.0.1:' + port + '/json/version');
      if (response.ok) {
        const info = await response.json();
        if (info.webSocketDebuggerUrl) {
          wsUrl = info.webSocketDebuggerUrl;
          break;
        }
      }
    } catch (error) {}
    await sleep(150);
  }
  if (!wsUrl) throw new Error('等待 DevTools 端口超时：' + errBuf.slice(-500));
  return { proc, userDir, wsUrl };
}

async function main() {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  const startedAt = new Date().toISOString();
  const formalHashesBefore = hashFormal();

  const pack = loadExamPack(WORKSPACE);
  assert('M1 读取真实 v8 数据：19 题 / 150 分 / 客观 73 / 主观 77', pack.ok && pack.questionCount === 19 && pack.objectiveCount === 14 && pack.subjectiveCount === 5 && pack.totalScore === 150 && pack.objectiveScore === 73 && pack.subjectiveScore === 77);
  assert('M1 显式字段输出且不含 raw 扩散字段', pack.ok && !Object.prototype.hasOwnProperty.call(pack, 'raw') && pack.sourceHashes.questionsSha256 === 'a78003864ada0b15850c4594c4eb10b7edfcad9a582ca7c8a68e27ef032b8727' && pack.sourceHashes.methodSha256 === '8b4a3b04f7becf41c2b1b951b7e8ee712a55adf035d0c65f94a388cf936623e3' && pack.sourceHashes.sourceHtmlSha256 === 'a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b');
  assert('M1 数据闸门检查项 10/10 全过', pack.ok && pack.checks && Object.keys(pack.checks).length === 10 && Object.values(pack.checks).every(Boolean), pack.checks);
  assert('M1 题型分布 8 单选 + 3 多选 + 3 填空 + 5 解答', pack.questions.filter((q) => q.scoringMode === 'single-exact').length === 8 && pack.questions.filter((q) => q.scoringMode === 'multi-partial-v1').length === 3 && pack.questions.filter((q) => q.scoringMode === 'fill-normalized').length === 3 && pack.questions.filter((q) => q.scoringMode === 'self-eval').length === 5);
  assert('M1 sourceHtmlSha256 19/19 与 v8 审计一致', pack.questions.every((q) => q.sourceHtmlSha256 === 'a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b'));
  assert('M1 缺目录时拒绝加载而非编造', loadExamPack(path.join(os.tmpdir(), 'p209-no-such-workspace-xyz')).ok === false);
  const tempWorkspace = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-bad-json-'));
  try {
    const badFile = path.join(tempWorkspace, EXAM_REL_PATH);
    fs.mkdirSync(path.dirname(badFile), { recursive: true });
    fs.writeFileSync(badFile, '{broken json', 'utf8');
    const bad = loadExamPack(tempWorkspace);
    assert('M1 区分缺文件与解析失败：坏 JSON 报解析错误', bad.ok === false && bad.reason.includes('解析 v8 数据失败'), bad.reason);
  } finally {
    fs.rmSync(tempWorkspace, { recursive: true, force: true });
  }
  assert('M1 读取 v7 数学方法卡 19/19，题号一一对应且 SHA 固定', pack.methodCardCount === 19 && pack.methodCards && Object.keys(pack.methodCards).length === 19 && pack.questions.every((q) => Boolean(pack.methodCards[q.id])) && pack.methodCards['GK2026-SX-01'].firstLook.length >= 3 && pack.methodCards['GK2026-SX-01'].toolChoices.length === 4 && pack.methodCards['GK2026-SX-01'].toolChoices.filter((item) => item.correct).length === 1);

  const physicsPack = loadPhysicsPack(WORKSPACE);
  assert('M1 读取 v23 物理整卷：15 题 / 100 分 / 客观 40 / 主观 60 / 75 分钟', physicsPack.ok && physicsPack.questionCount === 15 && physicsPack.objectiveCount === 10 && physicsPack.subjectiveCount === 5 && physicsPack.totalScore === 100 && physicsPack.objectiveScore === 40 && physicsPack.subjectiveScore === 60 && physicsPack.timeLimitSeconds === 4500, physicsPack.reason || physicsPack.questionsSha256);
  assert('M1 物理数据闸门 12/12 全过且哈希锁定', physicsPack.ok && physicsPack.checks && Object.keys(physicsPack.checks).length === 12 && Object.values(physicsPack.checks).every(Boolean) && physicsPack.questionsSha256 === 'c984f5d1badb3ee552a0687f225d626b770b638482074d71fd8a39c24bdf1e22' && physicsPack.checks.figureDependent === undefined && physicsPack.sourceHashes.verifiedSha256 === '53ef3eb00ce2727644d21c9751a73bee563d34bbc886af7af5b0d0d1b5ad0903' && physicsPack.sourceHashes.pdfSha256 === '22674a86ce1a120e8a9554de7a115228ce5b46ada1fb31cabb01db14a1dae80d', physicsPack.checks);
  assert('M1 物理题型 7 单选 + 3 多选 + 5 主观、11 题图依赖 12 张内嵌原图、17 条自评细则', physicsPack.questions.filter((q) => q.scoringMode === 'single-exact').length === 7 && physicsPack.questions.filter((q) => q.scoringMode === 'multi-partial-v1').length === 3 && physicsPack.questions.filter((q) => q.scoringMode === 'self-eval').length === 5 && physicsPack.questions.filter((q) => q.figure && q.figure.dependent).length === 11 && physicsPack.questions.reduce((sum, q) => sum + ((q.figure && q.figure.items) || []).length, 0) === 12 && physicsPack.questions.reduce((sum, q) => sum + (q.rubric || []).length, 0) === 17);
  assert('M1 多卷加载器返回数学 19 + 物理 15 + 化学 19 三套整卷', (() => { const all = loadExamPacks(WORKSPACE); return all.ok && all.packs.length === 3 && all.packs[0].subjectName === '数学' && all.packs[1].subjectName === '物理' && all.packs[2].subjectName === '化学'; })());
  const chemistryPack = loadChemistryPack(WORKSPACE);
  assert('M1 读取 v25 化学整卷：19 题 / 100 分 / 客观 45 / 主观 55 / 75 分钟', chemistryPack.ok && chemistryPack.questionCount === 19 && chemistryPack.objectiveCount === 15 && chemistryPack.subjectiveCount === 4 && chemistryPack.totalScore === 100 && chemistryPack.objectiveScore === 45 && chemistryPack.subjectiveScore === 55 && chemistryPack.timeLimitSeconds === 4500 && chemistryPack.source.includes('v25-化学19题整卷'), chemistryPack.reason || chemistryPack.questionsSha256);
  assert('M1 化学数据闸门 16/16 全过且哈希锁定', chemistryPack.ok && chemistryPack.checks && Object.keys(chemistryPack.checks).length === 16 && Object.values(chemistryPack.checks).every(Boolean) && chemistryPack.questionsSha256 === 'c2e97e7a6b615d76bac2186a79bad8ecc7e381fdc3c4dfb8a5e31759b7ccaef9' && chemistryPack.sourceHashes.methodSha256 === 'fd4b2014dc96c086614c639bda485ef7cb99e01b44fa3891caf2a7878ff061d5' && chemistryPack.sourceHashes.pdfSha256 === 'e7ec049214094c425d3fafbdbe75b998da7743b0692d441bd437b73cb8118681', chemistryPack.checks);
  assert('M1 化学 14 题图依赖 / 19 张官方原卷图内嵌、逐图标名、Q4/Q13 表格题清洗', chemistryPack.figureDependentCount === 14 && chemistryPack.figureImageCount === 19 && chemistryPack.questions.filter((q) => q.figure && q.figure.dependent).length === 14 && chemistryPack.questions.reduce((sum, q) => sum + q.figure.items.length, 0) === 19 && chemistryPack.questions.flatMap((q) => q.figure.items).every((item) => item.dataUri.startsWith('data:image/jpeg;base64,') && item.label.length > 0) && chemistryPack.questions[3].stem === '根据实验目的进行实验，下列实验示意图正确的是' && chemistryPack.questions[3].options.every((opt) => opt.text === opt.key) && chemistryPack.questions[12].stem === '物质的性质与其结构密切相关。下列事实与结构因素不相符的是' && chemistryPack.questions[12].options.every((opt) => opt.text === opt.key) && chemistryPack.questions.every((q) => !/（见图|见图：/.test(q.stem) && q.options.every((opt) => !/（见图|见图：/.test(opt.text) && !opt.text.includes('|'))));
  assert('M1 化学题型 15 单选 + 4 主观自评、23 条自评细则、19 张方法卡一一对应', chemistryPack.questions.filter((q) => q.scoringMode === 'single-exact').length === 15 && chemistryPack.questions.filter((q) => q.scoringMode === 'self-eval').length === 4 && chemistryPack.questions.reduce((sum, q) => sum + (q.rubric || []).length, 0) === 23 && chemistryPack.questions.slice(15).map((q) => q.rubric.length).join(',') === '6,7,6,4' && chemistryPack.methodCardCount === 19 && Object.keys(chemistryPack.methodCards).length === 19 && chemistryPack.questions.every((q) => Boolean(chemistryPack.methodCards[q.id]) && typeof q.rubric !== 'undefined' && Array.isArray(q.rubric)));
  const badChemistryWorkspace = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-bad-chemistry-'));
  try {
    fs.mkdirSync(path.join(badChemistryWorkspace, path.dirname(CHEMISTRY_EXAM_REL_PATH)), { recursive: true });
    fs.writeFileSync(path.join(badChemistryWorkspace, CHEMISTRY_EXAM_REL_PATH), '{broken', 'utf8');
    const bad = loadChemistryPack(badChemistryWorkspace);
    assert('M1 区分化学缺文件与解析失败：坏 JSON 报解析错误', bad.ok === false && bad.reason.includes('解析 v25 化学整卷数据失败'), bad.reason);
  } finally {
    fs.rmSync(badChemistryWorkspace, { recursive: true, force: true });
  }
  const badPhysicsWorkspace = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-bad-physics-'));
  try {
    fs.mkdirSync(path.join(badPhysicsWorkspace, path.dirname(PHYSICS_EXAM_REL_PATH)), { recursive: true });
    fs.writeFileSync(path.join(badPhysicsWorkspace, PHYSICS_EXAM_REL_PATH), '{broken', 'utf8');
    const bad = loadPhysicsPack(badPhysicsWorkspace);
    assert('M1 区分物理缺文件与解析失败：坏 JSON 报解析错误', bad.ok === false && bad.reason.includes('解析 v23 物理整卷数据失败'), bad.reason);
  } finally {
    fs.rmSync(badPhysicsWorkspace, { recursive: true, force: true });
  }

  const gEmpty = gradeAll(pack, {});
  assert('M2 空卷：客观 0/73，14 道客观题全进回炉，主观不计自动分', gEmpty.autoScore === 0 && gEmpty.objectiveMax === 73 && gEmpty.reviewIds.length === 14 && gEmpty.subjectiveMax === 77);
  const fullAns = {};
  for (const q of pack.questions) {
    if (q.scoringMode === 'single-exact' || q.scoringMode === 'multi-partial-v1') fullAns[q.id] = q.answer;
    if (q.scoringMode === 'fill-normalized') fullAns[q.id] = q.acceptedAnswers[0];
  }
  const gFull = gradeAll(pack, fullAns);
  assert('M2 全对：客观 73/73、全对 14/14、无回炉题', gFull.autoScore === 73 && gFull.objectiveMax === 73 && gFull.correctCount === 14 && gFull.reviewIds.length === 0);
  const g9 = gradeOne(pack.questions[8], 'AC');
  assert('M2 多选部分得分：Q9 选 AC 得 4/6（非全对）', g9.score === 4 && g9.partial === true && g9.correct === false && g9.verdict === 'partial');
  const g9bad = gradeOne(pack.questions[8], 'AB');
  assert('M2 多选错选：Q9 选 AB 得 0/6', g9bad.score === 0 && g9bad.correct === false && g9bad.verdict === 'wrong');
  const g9empty = gradeOne({ id: 'synthetic', n: 1, scoringMode: 'multi-partial-v1', maxScore: 6, answer: '' }, 'A');
  assert('M2 多选空标准答案保护：不产生 NaN', g9empty.score === 0 && g9empty.correct === false);
  const g12 = gradeOne(pack.questions[11], '\\frac{\\sqrt{66}}{6}');
  assert('M2 填空归一化：Q12 变体匹配得 5/5', g12.score === 5 && g12.correct === true);
  const g15 = gradeOne(pack.questions[14], '略');
  assert('M2 主观题只标自评，不给自动分', g15.auto === false && g15.score === 0 && g15.verdict === 'self-eval' && g15.max === 13);
  const mixedAns = {};
  for (let index = 0; index < 8; index += 1) mixedAns[pack.questions[index].id] = index === 0 ? (pack.questions[0].answer === 'A' ? 'B' : 'A') : pack.questions[index].answer;
  mixedAns['GK2026-SX-09'] = 'AC';
  mixedAns['GK2026-SX-10'] = 'BC';
  mixedAns['GK2026-SX-11'] = '';
  mixedAns['GK2026-SX-12'] = '\\frac{\\sqrt{66}}{6}';
  mixedAns['GK2026-SX-13'] = '';
  mixedAns['GK2026-SX-14'] = '';
  mixedAns['GK2026-SX-15'] = '自评：第(1)问证线面平行，第(2)问建系求距离。';
  const expectedReviewIds = [pack.questions[0].id, 'GK2026-SX-09', 'GK2026-SX-11', 'GK2026-SX-13', 'GK2026-SX-14'];
  const gMixed = gradeAll(pack, mixedAns);
  assert('M2 混合卷：客观 50/73、全对 9/14、回炉 5 题（1 错 + 1 部分 + 3 未答）', gMixed.autoScore === 50 && gMixed.correctCount === 9 && gMixed.wrongIds.length === 1 && gMixed.partialIds.length === 1 && gMixed.blankIds.length === 3 && gMixed.reviewIds.length === 5, { auto: gMixed.autoScore, correct: gMixed.correctCount, wrong: gMixed.wrongIds, partial: gMixed.partialIds, blank: gMixed.blankIds });
  assert('M2 reviewIds 按原题顺序输出', JSON.stringify(gMixed.reviewIds) === JSON.stringify(expectedReviewIds), gMixed.reviewIds);

  const phEmpty = gradeAll(physicsPack, {});
  assert('M2 物理空卷：客观 0/40、10 题全进回炉、主观上限 60', phEmpty.autoScore === 0 && phEmpty.objectiveMax === 40 && phEmpty.correctCount === 0 && phEmpty.reviewIds.length === 10 && phEmpty.subjectiveMax === 60);
  const phFullAns = {};
  for (const q of physicsPack.questions) if (q.scoringMode !== 'self-eval') phFullAns[q.id] = q.answer;
  const phFull = gradeAll(physicsPack, phFullAns);
  assert('M2 物理全对：客观 40/40、全对 10/10、无回炉', phFull.autoScore === 40 && phFull.objectiveMax === 40 && phFull.correctCount === 10 && phFull.reviewIds.length === 0);
  const phPartial = gradeAll(physicsPack, { ...phFullAns, 'GK2026-WL-01': 'A', 'GK2026-WL-08': 'A', 'GK2026-WL-09': 'AB' });
  assert('M2 物理混合：Q1 错 0、Q8 部分得 2、Q9 错选得 0、Q10 全对，客观 30/40、回炉 3 题', phPartial.autoScore === 30 && phPartial.correctCount === 7 && phPartial.wrongIds.length === 2 && phPartial.partialIds.length === 1 && phPartial.blankIds.length === 0 && phPartial.reviewIds.length === 3, { auto: phPartial.autoScore, correct: phPartial.correctCount, wrong: phPartial.wrongIds, partial: phPartial.partialIds, blank: phPartial.blankIds });
  const phSelf = gradeOne(physicsPack.questions[14], '自评');
  assert('M2 物理主观题只标自评，18 分不自动计入', phSelf.auto === false && phSelf.score === 0 && phSelf.max === 18 && phSelf.verdict === 'self-eval');
  const chEmpty = gradeAll(chemistryPack, {});
  assert('M2 化学空卷：客观 0/45、15 题全进回炉、主观上限 55', chEmpty.autoScore === 0 && chEmpty.objectiveMax === 45 && chEmpty.correctCount === 0 && chEmpty.reviewIds.length === 15 && chEmpty.subjectiveMax === 55);
  const chFullAns = {};
  for (const q of chemistryPack.questions) if (q.scoringMode !== 'self-eval') chFullAns[q.id] = q.answer;
  const chFull = gradeAll(chemistryPack, chFullAns);
  assert('M2 化学全对：客观 45/45、全对 15/15、无回炉', chFull.autoScore === 45 && chFull.objectiveMax === 45 && chFull.correctCount === 15 && chFull.reviewIds.length === 0);
  const chWrong = chemistryPack.questions[0].answer === 'A' ? 'B' : 'A';
  const chPartial = gradeAll(chemistryPack, { ...chFullAns, 'GK2026-HX-01': chWrong, 'GK2026-HX-15': '' });
  assert('M2 化学混合：Q1 错 0 分、Q15 未答 0 分，客观 39/45、全对 13/15、回炉 2 题', chPartial.autoScore === 39 && chPartial.correctCount === 13 && chPartial.wrongIds.length === 1 && chPartial.partialIds.length === 0 && chPartial.blankIds.length === 1 && chPartial.reviewIds.length === 2 && chPartial.reviewIds.join(',') === 'GK2026-HX-01,GK2026-HX-15', { auto: chPartial.autoScore, correct: chPartial.correctCount, wrong: chPartial.wrongIds, blank: chPartial.blankIds });
  const chSelf = gradeOne(chemistryPack.questions[18], '自评');
  assert('M2 化学主观题只标自评，14 分不自动计入', chSelf.auto === false && chSelf.score === 0 && chSelf.max === 14 && chSelf.verdict === 'self-eval');
  assert('M3 化学独立存储键（-HX）不与数学/物理键串写', (() => { const mem3 = memStorage(); const ms = createExamStore(mem3, STORAGE_KEY); const ps = createExamStore(mem3, PHYSICS_STORAGE_KEY); const cs = createExamStore(mem3, CHEMISTRY_STORAGE_KEY); ms.save({ version: 1, answers: { math: 'A' }, submitted: true }); ps.save({ version: 1, answers: { phys: 'B' }, submitted: false }); cs.save({ version: 1, answers: { chem: 'C' }, submitted: true }); return ms.load().answers.math === 'A' && ps.load().answers.phys === 'B' && cs.load().answers.chem === 'C' && cs.load().submitted === true && ps.load().submitted === false && Object.keys(cs.load().answers).length === 1; })());
  assert('M3 物理独立存储键（-WL）不与数学键串写', (() => { const mem2 = memStorage(); const ms = createExamStore(mem2, STORAGE_KEY); const ps = createExamStore(mem2, PHYSICS_STORAGE_KEY); ms.save({ version: 1, answers: { math: 'A' }, submitted: true }); ps.save({ version: 1, answers: { phys: 'B' }, submitted: false }); return ms.load().answers.math === 'A' && ps.load().answers.phys === 'B' && ms.load().submitted === true && ps.load().submitted === false && Object.keys(ps.load().answers).length === 1; })());

  const mem = memStorage();
  const store = createExamStore(mem);
  assert('M3 空存储返回默认态并含 review.answers 字段', store.load().version === 1 && store.load().submitted === false && store.load().review.status === 'idle' && store.load().timer.startedAt === null && store.load().timer.autoSubmitted === false && store.load().review.answers && Object.keys(store.load().review.answers).length === 0);
  store.save({ version: 1, answers: { a: 'B' }, submitted: true, selfEval: { q: [true, false] }, review: { status: 'due', attempts: 0, wrongIds: ['x'], answers: { x: 'B' } }, timer: { startedAt: 1767000000000, autoSubmitted: true } });
  const loaded = store.load();
  assert('M3 保存/读取往返一致，回炉草稿 answers 同步持久化', loaded.answers.a === 'B' && loaded.submitted === true && loaded.selfEval.q[0] === true && loaded.review.wrongIds[0] === 'x' && loaded.review.answers.x === 'B' && loaded.timer.startedAt === 1767000000000 && loaded.timer.autoSubmitted === true);
  mem.setItem(STORAGE_KEY, 'not-json');
  assert('M3 坏 JSON 自动退回默认态', store.load().version === 1 && Object.keys(store.load().answers).length === 0);
  mem.setItem(STORAGE_KEY, JSON.stringify({ version: 99, submitted: true }));
  assert('M3 旧版本存储不污染当前态', store.load().submitted === false);
  const brokenStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
  const brokenStore = createExamStore(brokenStorage);
  let brokenStoreOk = true;
  try {
    const emptyState = brokenStore.load();
    const savedState = brokenStore.save({ version: 1, answers: { a: 'A' } });
    const clearedState = brokenStore.clear();
    brokenStoreOk = emptyState.submitted === false && savedState.answers.a === 'A' && clearedState.submitted === false;
  } catch (error) {
    brokenStoreOk = false;
  }
  assert('M3 本机存储异常时读写清除均不抛错', brokenStoreOk);
  store.clear();
  assert('M3 clear 后为空态', mem.getItem(STORAGE_KEY) === null);

  copySandbox();
  const build1 = runBuild(SANDBOX);
  assert('正式源码构建通过（exit 0）且 57 项检查全绿', build1.exit === 0 && build1.checks && Object.keys(build1.checks).length === 57 && Object.values(build1.checks).every(Boolean), build1.stderr || '');
  const checkKeys = build1.checks ? Object.keys(build1.checks) : [];
  assert('内部检查保留原 51 键并增补物理 3 项 + 化学 3 项 = 57 项', checkKeys.length === 57 && ['examPatchCardTwice', 'examPatchData19', 'examPatchRoot', 'examPatchReport', 'examPatchRuntime', 'judgmentGate', 'judgmentRuntime', 'judgmentClosedByDefault', 'physicsJudgmentGate', 'physicsJudgmentRuntime', 'physicsFigureRuntime', 'chemistryJudgmentGate', 'chemistryJudgmentRuntime', 'chemistryFigureRuntime'].every((key) => key in build1.checks));
  const rep1 = build1.report;
  assert('report.json 新增 examPatch 且版本/字段/哈希完整（数学 19 题原契约 + 物理 15 题第二卷 + 化学 19 题第三卷）', rep1 && rep1.version === 'v5.1' && rep1.schema === 'p209-exam-fusion/v5.1' && rep1.examPatch && rep1.examPatch.ok === true && rep1.examPatch.enabled === true && rep1.examPatch.version === 'v2split-exam-v1.9' && rep1.examPatch.paperCount === 3 && Array.isArray(rep1.examPatch.papers) && rep1.examPatch.papers.map((item) => item.id).join(',') === 'SX,WL,HX' && rep1.examPatch.questionCount === 19 && rep1.examPatch.objectiveCount === 14 && rep1.examPatch.subjectiveCount === 5 && rep1.examPatch.objectiveScore === 73 && rep1.examPatch.subjectiveScore === 77 && rep1.examPatch.totalScore === 150 && rep1.examPatch.methodCardCount === 19 && rep1.examPatch.physics && rep1.examPatch.physics.questionCount === 15 && rep1.examPatch.physics.totalScore === 100 && rep1.examPatch.physics.objectiveScore === 40 && rep1.examPatch.physics.subjectiveScore === 60 && rep1.examPatch.physics.checks === 12 && rep1.examPatch.chemistry && rep1.examPatch.chemistry.questionCount === 19 && rep1.examPatch.chemistry.totalScore === 100 && rep1.examPatch.chemistry.objectiveCount === 15 && rep1.examPatch.chemistry.subjectiveCount === 4 && rep1.examPatch.chemistry.objectiveScore === 45 && rep1.examPatch.chemistry.subjectiveScore === 55 && rep1.examPatch.chemistry.methodCardCount === 19 && rep1.examPatch.chemistry.figureDependentCount === 14 && rep1.examPatch.chemistry.figureImageCount === 19 && rep1.examPatch.chemistry.checks === 16 && rep1.examPatch.chemistry.sourceHashes.questionsSha256 === 'c2e97e7a6b615d76bac2186a79bad8ecc7e381fdc3c4dfb8a5e31759b7ccaef9' && rep1.examPatch.chemistry.sourceHashes.methodSha256 === 'fd4b2014dc96c086614c639bda485ef7cb99e01b44fa3891caf2a7878ff061d5' && rep1.examPatch.chemistry.sourceHashes.pdfSha256 === 'e7ec049214094c425d3fafbdbe75b998da7743b0692d441bd437b73cb8118681' && Object.values(rep1.examPatch.modules).every(Boolean) && rep1.examPatch.sourceHashes && rep1.examPatch.sourceHashes.questionsSha256 === 'a78003864ada0b15850c4594c4eb10b7edfcad9a582ca7c8a68e27ef032b8727' && rep1.examPatch.sourceHashes.sourceHtmlSha256 === 'a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b' && rep1.examPatch.sourceHashes.methodSha256 === '8b4a3b04f7becf41c2b1b951b7e8ee712a55adf035d0c65f94a388cf936623e3', rep1 && rep1.examPatch);
  assert('report.json 判断逻辑摘要：19 真题卡 + 4 题型卡 + 10 复合卡 + 19 统一模型卡、v19 与 v26 哈希锁定、状态草案', rep1 && rep1.judgment && rep1.judgment.enabled === true && rep1.judgment.ok === true && rep1.judgment.reason === '' && rep1.judgment.count === 19 && rep1.judgment.typeCount === 4 && rep1.judgment.compositeCount === 10 && rep1.judgment.linkedCompositeQuestions === 10 && rep1.judgment.schema === 'p209/exam-judgment-library/v2.1' && rep1.judgment.version === 'v2.1' && rep1.judgment.reviewStatus === 'draft' && rep1.judgment.modelCount === 19 && rep1.judgment.modelSource && rep1.judgment.modelSource.includes('v26-统一题目模型层') && rep1.judgment.modelSourceSha256 === '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9' && rep1.judgment.modelSchema === 'p209/exam-model-card-layer/v2' && rep1.judgment.modelVersion === 'v2.0-unified-164' && rep1.judgment.modelLayerCount === 164 && rep1.judgment.modelFamilyCount === 86 && rep1.judgment.ids.length === 19 && rep1.judgment.sourceSha256 === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783' && rep1.judgment.source.includes('v19-应试判断逻辑库-v2.1'), rep1 && rep1.judgment);
  assert('report.json 物理判断摘要：15 真题卡 + 4 题型卡 + 7 复合卡（7 题挂复合）+ 15 统一模型卡、物理判断卡与 v26 哈希锁定、状态草案', rep1 && rep1.physicsJudgment && rep1.physicsJudgment.enabled === true && rep1.physicsJudgment.ok === true && rep1.physicsJudgment.reason === '' && rep1.physicsJudgment.count === 15 && rep1.physicsJudgment.typeCount === 4 && rep1.physicsJudgment.compositeCount === 7 && rep1.physicsJudgment.linkedCompositeQuestions === 7 && rep1.physicsJudgment.schema === 'p209-physics-judgment-cards/v1' && rep1.physicsJudgment.version === 'v1.0' && rep1.physicsJudgment.reviewStatus === 'draft' && rep1.physicsJudgment.modelCount === 15 && rep1.physicsJudgment.modelSource && rep1.physicsJudgment.modelSource.includes('v26-统一题目模型层') && rep1.physicsJudgment.modelSourceSha256 === '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9' && rep1.physicsJudgment.modelSchema === 'p209/exam-model-card-layer/v2' && rep1.physicsJudgment.modelVersion === 'v2.0-unified-164' && rep1.physicsJudgment.modelLayerCount === 164 && rep1.physicsJudgment.modelFamilyCount === 86 && rep1.physicsJudgment.ids.length === 15 && rep1.physicsJudgment.sourceSha256 === '15769ed89f457fa0fa703597b0fcfc449e3b0671733beda49443061d05e919f2' && rep1.physicsJudgment.source.includes('物理15题判断卡-v1'), rep1 && rep1.physicsJudgment);
  assert('report.json 化学判断摘要：19 真题卡 + 5 题型卡 + 8 复合卡（8 题挂复合）+ 19 统一模型卡、v19 与 v26 哈希锁定、状态草案', rep1 && rep1.chemistryJudgment && rep1.chemistryJudgment.enabled === true && rep1.chemistryJudgment.ok === true && rep1.chemistryJudgment.reason === '' && rep1.chemistryJudgment.count === 19 && rep1.chemistryJudgment.typeCount === 5 && rep1.chemistryJudgment.compositeCount === 8 && rep1.chemistryJudgment.linkedCompositeQuestions === 8 && rep1.chemistryJudgment.schema === 'p209/exam-judgment-library/v2.1' && rep1.chemistryJudgment.version === 'v2.1' && rep1.chemistryJudgment.reviewStatus === 'draft' && rep1.chemistryJudgment.modelCount === 19 && rep1.chemistryJudgment.modelSource && rep1.chemistryJudgment.modelSource.includes('v26-统一题目模型层') && rep1.chemistryJudgment.modelSourceSha256 === '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9' && rep1.chemistryJudgment.modelSchema === 'p209/exam-model-card-layer/v2' && rep1.chemistryJudgment.modelVersion === 'v2.0-unified-164' && rep1.chemistryJudgment.modelLayerCount === 164 && rep1.chemistryJudgment.modelFamilyCount === 86 && rep1.chemistryJudgment.ids.length === 19 && rep1.chemistryJudgment.sourceSha256 === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783' && rep1.chemistryJudgment.source.includes('v19-应试判断逻辑库-v2.1'), rep1 && rep1.chemistryJudgment);
  const unifiedLayer = JSON.parse(fs.readFileSync(path.join(WORKSPACE, '盘点/项目体系/回执/P-209/隔离试跑/v26-统一题目模型层/data/unified-model-cards.json'), 'utf8'));
  assert('v26 统一题目模型层：164 卡 / 86 族 / 六科 / 20 条括号修复 / 130 条族错链已归一 / 全 draft', unifiedLayer.schema === 'p209/exam-model-card-layer/v2' && unifiedLayer.version === 'v2.0-unified-164' && unifiedLayer.modelCards.length === 164 && unifiedLayer.families.length === 86 && unifiedLayer.modelCards.every((card) => card.reviewStatus === 'draft') && unifiedLayer.repairs.length === 20 && unifiedLayer.stats.subjectStats.map((row) => row.subjectCode + ':' + row.count).join(',') === 'SX:19,WL:15,HX:19,SW:22,YW:22,YY:67' && unifiedLayer.modelCards.every((card) => unifiedLayer.families.some((family) => family.id === card.familyId && family.cardIds.includes(card.id) && family.name === card.familyName)), unifiedLayer.stats);
  const html1 = build1.html;
  assert('总览与今日各注入 1 张同源应试卡（2 卡 / 5 区 tab 未增）', (html1.match(/class="p2-ovcard p2-exam-card"/g) || []).length === 2 && html1.includes('id="p2-ov-exam-slot"') && html1.includes('id="p2-today-exam-slot"') && (html1.match(/id="p2-ztab-/g) || []).length === 5);
  assert('应试样式只在 head 注入一份，不再出现第二套 style#p2ex-style', !html1.includes('<style id="p2ex-style">') && html1.split('</head>')[0].includes('.p2ex-mask{position:fixed') && html1.split('</head>')[0].includes('.p2ex-dialog{width:min(980px,100%)') && (html1.match(/\.p2ex-mask\{position:fixed/g) || []).length === 1);
  assert('应试卡文案由 pack 动态生成：数学/物理/化学三卷、静态回退倒计时与动态倒计时脚本、不写死最小补丁', html1.includes('data-exam-countdown="2027-01-25"') && html1.includes('距 2027-01-25 · 26 天（基准 2026-12-30）') && html1.includes('function updateExamCountdown') && html1.includes('限时 120:00') && html1.includes('限时 75:00') && html1.includes('19 题 / 150 分') && html1.includes('15 题 / 100 分') && html1.includes('化学 19 题 / 100 分') && html1.includes('data-exam-open="WL"') && html1.includes('data-exam-status="WL"') && html1.includes('p2-exam-root-WL') && html1.includes('data-exam-open="HX"') && html1.includes('data-exam-status="HX"') && html1.includes('p2-exam-root-HX') && !html1.includes('最小补丁') && html1.includes('v2split-exam-v1.9') && !html1.includes('v2split-patch-v1.3') && html1.includes('规则草案 · 未审定'));
  assert('公式预渲染仍离线自包含：无 http(s) / fetch / XHR，MathML 已静默嵌入，物理 12 张 + 化学 19 张原图内嵌 dataURI', !/https?:\/\//.test(html1) && !/\bfetch\s*\(/.test(html1) && !/XMLHttpRequest/.test(html1) && html1.includes('p2ex-math') && html1.includes('p2ex-method') && (html1.match(/data:image\/jpeg;base64,/g) || []).length === 31 && html1.includes('图依赖 · 官方原卷图') && html1.includes('p2ex-figcap') && html1.includes('实验表格（A—D 四项）') && html1.includes('图 2（反应历程能量变化）'));
  const sha1 = sha256File(path.join(SANDBOX, 'index.html'));
  const build2 = runBuild(SANDBOX);
  const sha2 = sha256File(path.join(SANDBOX, 'index.html'));
  assert('构建确定性：连续两次构建 index.html 同哈希', build2.exit === 0 && sha1 === sha2, { sha1, sha2 });
  assert('正式 index.html 与正式源码重建结果一致', sha1 === sha256File(path.join(HERE, 'index.html')));
  const formalReport = JSON.parse(fs.readFileSync(path.join(HERE, 'report.json'), 'utf8'));
  assert('正式 report.json 的 examPatch 与源码一致（v1.9 三卷）', formalReport.examPatch && formalReport.examPatch.ok === true && formalReport.examPatch.version === 'v2split-exam-v1.9' && formalReport.examPatch.questionCount === 19 && formalReport.examPatch.paperCount === 3 && formalReport.examPatch.physics && formalReport.examPatch.physics.questionCount === 15 && formalReport.examPatch.chemistry && formalReport.examPatch.chemistry.questionCount === 19);

  const knockouts = [];
  const koMap = [['数据.mjs', 'data'], ['判分.mjs', 'grade'], ['存储.mjs', 'storage'], ['界面.mjs', 'interface']];
  for (const [name, key] of koMap) {
    const file = path.join(SANDBOX, '源码/应试', name);
    const backup = file + '.bak';
    fs.renameSync(file, backup);
    const build = runBuild(SANDBOX, { P209_EXAM_ALLOW_DEGRADED: '1' });
    const okBuild = build.exit === 0 && build.checks && Object.values(build.checks).every(Boolean);
    const report = build.report && build.report.examPatch ? build.report.examPatch : null;
    const structureIntact = build.html.includes('id="p2-zone-tabs"') && build.html.includes('id="p2-ov-exam-slot"') && build.html.includes('id="p2-today-exam-slot"') && (build.html.match(/id="p2-ztab-/g) || []).length === 5 && build.html.includes('id="p2-zone-today"');
    const moduleFlag = report && report.modules && report.modules[key] === false && Object.entries(report.modules).filter(([other]) => other !== key).every(([, value]) => value === true);
    const otherFlags = report && report.modules && Object.entries(report.modules).filter(([other]) => other !== key).every(([, value]) => value === true);
    let degradedCard = false;
    if (name === '界面.mjs') {
      degradedCard = report && report.enabled === false && report.ok === false && report.version === '' && !build.html.includes('data-exam-card="ready"') && !build.html.includes('data-exam-card="degraded"') && !build.html.includes('window.__p209ExamPatch = {');
    } else {
      degradedCard = report && report.enabled === true && report.ok === false && (build.html.match(/class="p2-ovcard p2-exam-card p2-exam-card--degraded"/g) || []).length === 2 && !build.html.includes('window.__p209ExamPatch = {');
    }
    const countsRight = name === '数据.mjs' ? report && report.questionCount === 0 : (name === '界面.mjs' ? true : report && report.questionCount === 19 && report.totalScore === 150);
    assert('拿掉 ' + name + '：构建仍通过（allow-degraded，56 检查全绿）', okBuild, build.stderr || '');
    assert('拿掉 ' + name + '：报告标记 ok=false 且 modules.' + key + '=false', report && report.ok === false && moduleFlag, report);
    assert('拿掉 ' + name + '：主工作台五区与两处插槽不塌且降级占位正确', structureIntact && degradedCard && countsRight, { structureIntact, degradedCard, countsRight, reason: report && report.reason });
    knockouts.push({ module: name, key, buildExit: build.exit, reportOk: report ? report.ok : null, enabled: report ? report.enabled : null, version: report ? report.version : '', modules: report ? report.modules : null, reason: report ? report.reason : '', structureIntact, degradedCard, countsRight });
    fs.renameSync(backup, file);
  }
  const buildFinal = runBuild(SANDBOX);
  const shaFinal = sha256File(path.join(SANDBOX, 'index.html'));
  assert('四轮拿掉检验后重建正常版：检查全绿、哈希与首次一致', buildFinal.exit === 0 && buildFinal.checks && Object.values(buildFinal.checks).every(Boolean) && shaFinal === sha1);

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
      if (event.method === 'Runtime.exceptionThrown') {
        const details = event.params.exceptionDetails;
        pageErrors.push(details.text + ' ' + ((details.exception && details.exception.description) || ''));
      }
      if (event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error') {
        consoleErrors.push(event.params.args.map((arg) => arg.value || arg.description || '').join(' '));
      }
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
        try {
          if (await evalJS(expression)) return true;
        } catch (error) {
          lastError = error.message;
        }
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
      shots.push({ file: '验收证据/' + name, bytes: fs.statSync(file).size });
    }
    async function reloadAndWait() {
      await send('Page.reload', { ignoreCache: true });
      await waitFor('document.readyState === "complete" && !!window.__p209ExamPatch', 15000, '刷新后应试模块就绪');
      await sleep(250);
    }
    async function setInputs(map, rootId = 'p2-exam-root') {
      const ok = await evalJS(`(() => {
        const map = ${JSON.stringify(map)};
        const targets = [];
        Object.keys(map).forEach((id) => {
          const els = Array.from(document.querySelectorAll('#${rootId} [data-input-qid="' + id + '"]'));
          if (!els.length) return;
          const want = String(map[id] == null ? '' : map[id]).toUpperCase();
          els.forEach((el) => {
            if (el.type === 'radio' || el.type === 'checkbox') {
              el.checked = want.indexOf(String(el.value).toUpperCase()) >= 0;
              targets.push(el);
            } else {
              const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
              Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, map[id] == null ? '' : String(map[id]));
              targets.push(el);
            }
          });
        });
        targets.forEach((el) => {
          const eventName = (el.type === 'radio' || el.type === 'checkbox') ? 'change' : 'input';
          el.dispatchEvent(new Event(eventName, { bubbles: true }));
        });
        return true;
      })()`);
      if (!ok) throw new Error('设置输入失败');
      await sleep(80);
    }

    const indexUrl = pathToFileURL(path.join(SANDBOX, 'index.html')).href;
    await send('Page.navigate', { url: indexUrl });
    await waitFor('document.readyState === "complete" && !!window.__p209ExamPatch', 20000, '页面加载与应试脚本就绪');
    await evalJS('localStorage.removeItem(' + JSON.stringify(STORAGE_KEY) + '); localStorage.removeItem(' + JSON.stringify(PHYSICS_STORAGE_KEY) + '); localStorage.removeItem(' + JSON.stringify(CHEMISTRY_STORAGE_KEY) + '); true');
    await sleep(200);
    await reloadAndWait();

    const initInfo = await evalJS(`(() => ({
      tabs: document.querySelectorAll('#p2-zone-tabs [role="tab"]').length,
      readyCards: document.querySelectorAll('[data-exam-card="ready"]').length,
      slots: document.querySelectorAll('#p2-ov-exam-slot, #p2-today-exam-slot').length,
      rootExists: !!document.getElementById('p2-exam-root'),
      rootHidden: document.getElementById('p2-exam-root').hidden,
      rootWlHidden: document.getElementById('p2-exam-root-WL').hidden,
      rootHxHidden: document.getElementById('p2-exam-root-HX').hidden,
      version: window.__p209ExamPatch.version,
      papers: window.__p209ExamPatch.papers(),
      active: window.__p209ExamPatch.activePaper(),
      pack: window.__p209ExamPatch.pack(),
      judgment: window.__p209ExamPatch.judgment(),
      state: window.__p209ExamPatch.state(),
      cardText: document.querySelector('#p2-ov-exam-slot [data-exam-card="ready"]') ? document.querySelector('#p2-ov-exam-slot [data-exam-card="ready"]').textContent : ''
    }))()`);
    assert('运行态：五区 tab 仍为 5 个', initInfo.tabs === 5, initInfo.tabs);
    assert('运行态：总览与今日两处均渲染可用应试卡', initInfo.readyCards === 2 && initInfo.slots === 2);
    assert('运行态：M4 动态创建数学/物理/化学三 root 且初始隐藏，默认活动卷为数学', initInfo.rootExists === true && initInfo.rootHidden === true && initInfo.rootWlHidden === true && initInfo.rootHxHidden === true && initInfo.active === 'SX');
    assert('运行态：应试 API 版本与 pack 摘要正确（v1.9 / 数学 757 公式）', initInfo.version === 'v2split-exam-v1.9' && initInfo.pack.questionCount === 19 && initInfo.pack.objectiveScore === 73 && initInfo.pack.subjectiveScore === 77 && initInfo.pack.totalScore === 150 && initInfo.pack.formulaCount === 757 && initInfo.pack.formulaMissing === 0 && initInfo.pack.methodCardCount === 19, initInfo.pack);
    assert('运行态：多卷门面列出数学 19 题 + 物理 15 题 + 化学 19 题三套试卷', Array.isArray(initInfo.papers) && initInfo.papers.length === 3 && initInfo.papers[0].id === 'SX' && initInfo.papers[0].questionCount === 19 && initInfo.papers[0].totalScore === 150 && initInfo.papers[1].id === 'WL' && initInfo.papers[1].questionCount === 15 && initInfo.papers[1].totalScore === 100 && initInfo.papers[1].pack.timeLimitSeconds === 4500 && initInfo.papers[2].id === 'HX' && initInfo.papers[2].questionCount === 19 && initInfo.papers[2].totalScore === 100 && initInfo.papers[2].pack.timeLimitSeconds === 4500 && initInfo.papers[2].judgment.count === 19 && initInfo.papers[2].judgment.typeCount === 5 && initInfo.papers[2].judgment.compositeCount === 8 && initInfo.papers[2].judgment.modelCount === 19, initInfo.papers);
    assert('运行态：判断逻辑 API 挂载 19 真题卡 + 4 题型卡 + 10 复合卡 + 19 题目模型卡', initInfo.judgment.count === 19 && initInfo.judgment.ids.length === 19 && initInfo.judgment.ids[0] === 'GK2026-SX-01' && initInfo.judgment.ids[18] === 'GK2026-SX-19' && initInfo.judgment.typeCount === 4 && initInfo.judgment.compositeCount === 10 && initInfo.judgment.modelCount === 19, initInfo.judgment);
    assert('运行态：初始无本机存储记录', initInfo.state.submitted === false && initInfo.state.review.status === 'idle');
    assert('运行态：卡片文案动态显示三卷题量、数学 120:00 / 物理与化学 75:00 限时', initInfo.cardText.includes('120:00') && initInfo.cardText.includes('75:00') && initInfo.cardText.includes('19 题') && initInfo.cardText.includes('15 题') && initInfo.cardText.includes('化学 19 题'), initInfo.cardText);
    const nowLocal = new Date();
    const daysToExam = Math.round((Date.UTC(2027, 0, 25) - Date.UTC(nowLocal.getFullYear(), nowLocal.getMonth(), nowLocal.getDate())) / 86400000);
    const countdownInfo = await evalJS(`(() => { const els = Array.from(document.querySelectorAll('[data-exam-countdown]')); return { count: els.length, texts: els.map((el) => el.textContent) }; })()`);
    const expectedCountdown = daysToExam >= 0 ? '距 2027-01-25 · ' + daysToExam + ' 天' : '考试日 2027-01-25 已过';
    assert('运行态：总览与今日两处倒计时均按当天日期实时刷新（不再停留在基准日）', countdownInfo.count === 2 && countdownInfo.texts.every((text) => text === expectedCountdown), { countdownInfo, expectedCountdown });

    const overviewVisible = await evalJS(`(() => { const card = document.querySelector('#p2-ov-exam-slot [data-exam-card="ready"]'); return !!card && card.getBoundingClientRect().width > 200 && card.getBoundingClientRect().height > 100; })()`);
    assert('运行态：总览应试卡实际可见（非隐藏占位）', overviewVisible);
    await evalJS('document.querySelector("#p2-ov-exam-slot").scrollIntoView({ block: "center" }); true');
    await sleep(200);
    await screenshot('01-overview-card.png');

    await click('#p2-ztab-today');
    await sleep(200);
    const todayVisible = await evalJS(`(() => { const zone = document.getElementById('p2-zone-today'); const card = document.querySelector('#p2-today-exam-slot [data-exam-card="ready"]'); if (!zone || !card || zone.hidden) return false; const r = card.getBoundingClientRect(); return r.width > 200 && r.height > 100; })()`);
    assert('运行态：切到今日作战可见今日应试卡', todayVisible);
    await evalJS('document.querySelector("#p2-today-exam-slot").scrollIntoView({ block: "center" }); true');
    await sleep(200);
    await screenshot('02-today-card.png');
    await click('#p2-ztab-overview');
    await sleep(150);

    await click('#p2-ov-exam-slot [data-exam-open]');
    await waitFor('!document.getElementById("p2-exam-root").hidden && document.querySelectorAll("#p2-exam-root .p2ex-q").length === 19', 8000, '整卷弹层打开');
    const examInfo = await evalJS(`(() => ({
      q: document.querySelectorAll('#p2-exam-root .p2ex-q').length,
      single: document.querySelectorAll('#p2-exam-root .p2ex-q[data-mode="single-exact"]').length,
      multi: document.querySelectorAll('#p2-exam-root .p2ex-q[data-mode="multi-partial-v1"]').length,
      fill: document.querySelectorAll('#p2-exam-root .p2ex-q[data-mode="fill-normalized"]').length,
      self: document.querySelectorAll('#p2-exam-root .p2ex-q[data-mode="self-eval"]').length,
      totalMath: document.querySelectorAll('#p2-exam-root math').length,
      stemMath: document.querySelectorAll('#p2-exam-root .p2ex-stem math').length,
      optMath: document.querySelectorAll('#p2-exam-root .p2ex-opts math').length,
      mathStemText: document.querySelector('#p2-exam-root .p2ex-q[data-qid="GK2026-SX-02"] .p2ex-stem') ? document.querySelector('#p2-exam-root .p2ex-q[data-qid="GK2026-SX-02"] .p2ex-stem').textContent : '',
      timerText: document.querySelector('#p2-exam-root #p2ex-timer') ? document.querySelector('#p2-exam-root #p2ex-timer').textContent : '',
      timer: window.__p209ExamPatch.timer(),
      answersShownBeforeSubmit: document.querySelectorAll('#p2-exam-root .p2ex-answer').length,
      judgmentCardsBeforeSubmit: document.querySelectorAll('#p2-exam-root .p2ex-judgment').length,
      title: document.querySelector('#p2-exam-root #p2ex-title').textContent
    }))()`);
    assert('一键进入 19 题整卷：8 单选 / 3 多选 / 3 填空 / 5 解答', examInfo.q === 19 && examInfo.single === 8 && examInfo.multi === 3 && examInfo.fill === 3 && examInfo.self === 5, examInfo);
    assert('作答页公式渲染为 MathML：题干/选项均有公式且 Q2 题干无残美元符', examInfo.totalMath >= 100 && examInfo.stemMath >= 20 && examInfo.optMath >= 20 && !examInfo.mathStemText.includes('$'), { totalMath: examInfo.totalMath, stemMath: examInfo.stemMath, optMath: examInfo.optMath });
    assert('首次打开即启动 120:00 倒计时并显示剩余时间', examInfo.timer.startedAt > 0 && examInfo.timer.remainingSeconds >= 7180 && examInfo.timer.remainingSeconds <= 7200 && /^剩余 (120:00|119:\d\d)$/.test(examInfo.timerText), { timerText: examInfo.timerText, timer: examInfo.timer });
    assert('作答前不泄露答案/解析', examInfo.answersShownBeforeSubmit === 0);
    assert('作答页不渲染判断逻辑卡，不提前泄露判据', examInfo.judgmentCardsBeforeSubmit === 0, examInfo.judgmentCardsBeforeSubmit);
    await screenshot('03-exam-modal.png');

    await setInputs(mixedAns);
    const draftInfo = await evalJS(`(() => {
      const st = window.__p209ExamPatch.state();
      const raw = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) || 'null');
      return {
        submitted: st.submitted,
        submittedAtSave: raw ? raw.submitted : null,
        q1: st.answers[${JSON.stringify(pack.questions[0].id)}],
        q9: st.answers['GK2026-SX-09'],
        q12: st.answers['GK2026-SX-12'],
        q15: st.answers['GK2026-SX-15'],
        storedQ1: raw && raw.answers ? raw.answers[${JSON.stringify(pack.questions[0].id)}] : null,
        storedQ15: raw && raw.answers ? raw.answers['GK2026-SX-15'] : null,
        startedAt: st.timer.startedAt,
        remaining: window.__p209ExamPatch.timer().remainingSeconds
      };
    })()`);
    assert('作答即自动保存：未交卷时 state 与 localStorage 同步写入答案', draftInfo.submitted === false && draftInfo.submittedAtSave === false && draftInfo.q1 === mixedAns[pack.questions[0].id] && draftInfo.q9 === 'AC' && draftInfo.q12 === mixedAns['GK2026-SX-12'] && draftInfo.q15.includes('自评：第(1)问') && draftInfo.storedQ1 === draftInfo.q1 && draftInfo.storedQ15 === draftInfo.q15, draftInfo);
    const startedAtBeforeReload = draftInfo.startedAt;

    await reloadAndWait();
    const resumeInfo = await evalJS(`(() => ({
      st: window.__p209ExamPatch.state(),
      timer: window.__p209ExamPatch.timer(),
      cards: Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent)
    }))()`);
    assert('自动保存刷新恢复：作答与倒计时起点保留，状态仍未交卷', resumeInfo.st.submitted === false && resumeInfo.st.answers[pack.questions[0].id] === mixedAns[pack.questions[0].id] && resumeInfo.st.answers['GK2026-SX-09'] === 'AC' && resumeInfo.st.answers['GK2026-SX-12'] === mixedAns['GK2026-SX-12'] && resumeInfo.timer.startedAt === startedAtBeforeReload && resumeInfo.timer.remainingSeconds <= draftInfo.remaining && resumeInfo.timer.remainingSeconds > 0 && resumeInfo.cards.every((text) => text.includes('尚未诊断')), { timer: resumeInfo.timer, cards: resumeInfo.cards });

    await click('#p2-ov-exam-slot [data-exam-open]');
    await waitFor('!document.getElementById("p2-exam-root").hidden && document.querySelectorAll("#p2-exam-root .p2ex-q").length === 19', 8000, '刷新后重开整卷');
    const restoredControls = await evalJS(`(() => {
      const q1 = document.querySelector('#p2-exam-root input[data-input-qid="${pack.questions[0].id}"]:checked');
      const q9 = Array.from(document.querySelectorAll('#p2-exam-root input[data-input-qid="GK2026-SX-09"]:checked')).map((el) => el.value).sort().join('');
      const q12 = document.querySelector('#p2-exam-root input[data-input-qid="GK2026-SX-12"]');
      const q15 = document.querySelector('#p2-exam-root textarea[data-input-qid="GK2026-SX-15"]');
      return {
        q1: q1 ? q1.value : '',
        q9,
        q12: q12 ? q12.value : '',
        q15: q15 ? q15.value : '',
        timer: window.__p209ExamPatch.timer(),
        startedAt: window.__p209ExamPatch.state().timer.startedAt
      };
    })()`);
    assert('刷新重开后作答控件回填已保存答案', restoredControls.q1 === mixedAns[pack.questions[0].id] && restoredControls.q9 === 'AC' && restoredControls.q12 === mixedAns['GK2026-SX-12'] && restoredControls.q15.includes('自评：第(1)问') && restoredControls.startedAt === startedAtBeforeReload, restoredControls);

    await click('#p2ex-submit');
    await waitFor('!!document.querySelector("#p2-exam-root #p2ex-result-summary")', 8000, '判分结果出现');
    const afterSubmit = await evalJS(`(() => {
      const st = window.__p209ExamPatch.state();
      const r = window.__p209ExamPatch.result();
      return {
        auto: r.autoScore,
        max: r.objectiveMax,
        correct: r.correctCount,
        wrong: r.wrongIds.length,
        partial: r.partialIds.length,
        blank: r.blankIds.length,
        review: r.reviewIds.length,
        submitted: st.submitted,
        reviewStatus: st.review.status,
        reviewWrong: st.review.wrongIds.length,
        reviewAnswers: st.review.answers,
        summary: document.querySelector('#p2ex-result-summary').textContent,
        answersShown: document.querySelectorAll('#p2-exam-root .p2ex-answer').length,
        editableInputs: document.querySelectorAll('#p2-exam-root [data-input-qid]').length,
        editableTexts: document.querySelectorAll('#p2-exam-root .p2ex-fill, #p2-exam-root .p2ex-text').length,
        solutionMath: document.querySelectorAll('#p2-exam-root .p2ex-answer math').length,
        methodCards: document.querySelectorAll('#p2-exam-root .p2ex-method').length,
        methodOpen: document.querySelectorAll('#p2-exam-root .p2ex-method[open]').length,
        methodFirst: document.querySelectorAll('#p2-exam-root .p2ex-method-first').length,
        methodTools: document.querySelectorAll('#p2-exam-root .p2ex-method-tools').length,
        methodThinking: document.querySelectorAll('#p2-exam-root .p2ex-method-thinking').length,
        methodPitfalls: document.querySelectorAll('#p2-exam-root .p2ex-method-pitfalls').length,
        judgmentCards: document.querySelectorAll('#p2-exam-root .p2ex-judgment').length,
        judgmentOpen: document.querySelectorAll('#p2-exam-root .p2ex-judgment[open]').length,
        judgmentDraft: document.querySelectorAll('#p2-exam-root .p2ex-judgment[data-judgment-status="draft"]').length,
        judgmentDraftLabels: Array.from(document.querySelectorAll('#p2-exam-root .p2ex-judgment')).filter((el) => el.querySelector('summary') && el.querySelector('summary').textContent.includes('规则草案 · 未审定')).length,
        judgmentTypes: document.querySelectorAll('#p2-exam-root .p2ex-judgment-type').length,
        judgmentCompositeSections: document.querySelectorAll('#p2-exam-root .p2ex-judgment-comp').length,
        judgmentCompositeCards: document.querySelectorAll('#p2-exam-root .p2ex-jcomp').length,
        judgmentSingleNotes: document.querySelectorAll('#p2-exam-root .p2ex-judgment-single').length,
        rubricBoxes: document.querySelectorAll('#p2-exam-root .p2ex-rubric-box').length,
        selfScores: document.querySelectorAll('#p2-exam-root [data-selfscore]').length,
        autoSubmitted: st.timer.autoSubmitted,
        timerShown: !!document.querySelector('#p2-exam-root #p2ex-timer'),
        stored: !!localStorage.getItem(${JSON.stringify(STORAGE_KEY)})
      };
    })()`);
    assert('交卷判分：客观 50/73、全对 9/14、错 1 + 部分 1 + 未答 3、回炉 5 题', afterSubmit.auto === 50 && afterSubmit.max === 73 && afterSubmit.correct === 9 && afterSubmit.wrong === 1 && afterSubmit.partial === 1 && afterSubmit.blank === 3 && afterSubmit.review === 5, afterSubmit);
    assert('交卷后状态进入 due、本机存储落盘，回炉草稿清空', afterSubmit.submitted === true && afterSubmit.reviewStatus === 'due' && afterSubmit.reviewWrong === 5 && afterSubmit.stored === true && afterSubmit.reviewAnswers && Object.keys(afterSubmit.reviewAnswers).length === 0);
    assert('手动交卷：autoSubmitted 保持 false 且倒计时已停止并隐藏', afterSubmit.autoSubmitted === false && afterSubmit.timerShown === false);
    assert('结果页不再渲染可编辑作答输入框，仅保留主观自评勾选', afterSubmit.editableInputs === 0 && afterSubmit.editableTexts === 0 && afterSubmit.rubricBoxes >= 10);
    assert('结果页显示客观得分且 19 题解析/5 题自评细则齐全', afterSubmit.summary.includes('客观得分 50 / 73') && afterSubmit.answersShown === 19 && afterSubmit.selfScores === 5, { answersShown: afterSubmit.answersShown, rubricBoxes: afterSubmit.rubricBoxes, selfScores: afterSubmit.selfScores });
    assert('结果页解析与标准答案同样渲染 MathML（含折叠区）', afterSubmit.solutionMath >= 100, { solutionMath: afterSubmit.solutionMath });
    assert('结果页 19 题均挂五步方法卡，5 道未全对题默认展开方法卡', afterSubmit.methodCards === 19 && afterSubmit.methodOpen === 5 && afterSubmit.methodFirst === 19 && afterSubmit.methodTools === 19 && afterSubmit.methodThinking === 19 && afterSubmit.methodPitfalls === 19, { methodCards: afterSubmit.methodCards, methodOpen: afterSubmit.methodOpen });
    assert('结果页 19 题均挂四层判断逻辑卡，默认折叠且逐张标注规则草案·未审定', afterSubmit.judgmentCards === 19 && afterSubmit.judgmentOpen === 0 && afterSubmit.judgmentDraft === 19 && afterSubmit.judgmentDraftLabels === 19, { judgmentCards: afterSubmit.judgmentCards, judgmentOpen: afterSubmit.judgmentOpen, judgmentDraft: afterSubmit.judgmentDraft, judgmentDraftLabels: afterSubmit.judgmentDraftLabels });
    assert('结果页四层判断分布：19 题目模型段 + 19 题型段 + 10 复合段（10 题挂复合卡、9 题按单点处理）', afterSubmit.judgmentTypes === 19 && afterSubmit.judgmentCompositeSections === 10 && afterSubmit.judgmentCompositeCards === 10 && afterSubmit.judgmentSingleNotes === 9, { types: afterSubmit.judgmentTypes, compSections: afterSubmit.judgmentCompositeSections, compCards: afterSubmit.judgmentCompositeCards, singleNotes: afterSubmit.judgmentSingleNotes });
    await screenshot('04-result.png');
    const judgmentQ1 = await evalJS(`(() => {
      const el = document.querySelector('#p2-exam-root .p2ex-judgment[data-judgment-qid="GK2026-SX-01"]');
      if (!el) return null;
      el.querySelector('summary').click();
      el.scrollIntoView({ block: 'center' });
      const q = el.querySelector('.p2ex-judgment-q');
      const type = el.querySelector('.p2ex-judgment-type');
      const model = el.querySelector('.p2ex-jmodel');
      const text = el.textContent;
      return {
        open: el.open,
        model: model ? {
          id: model.getAttribute('data-model-card'),
          name: model.querySelector('b').textContent,
          lines: model.querySelectorAll('.p2ex-jline').length,
          chainRows: model.querySelectorAll('.p2ex-jchain-row').length
        } : null,
        qLines: q ? q.querySelectorAll('.p2ex-jline').length : 0,
        qRecognize: !!(q && q.querySelector('.p2ex-jline--recognize')),
        qJudge: !!(q && q.querySelector('.p2ex-jline--judge')),
        qExclude: !!(q && q.querySelector('.p2ex-jline--exclude')),
        qChainRows: q ? q.querySelectorAll('.p2ex-jchain-row').length : 0,
        qChoices: q ? q.querySelectorAll('li').length : 0,
        qOkChoices: q ? q.querySelectorAll('li.is-ok').length : 0,
        qNoChoices: q ? q.querySelectorAll('li.is-no').length : 0,
        typeName: type ? type.querySelector('b').textContent : '',
        typeChainRows: type ? type.querySelectorAll('.p2ex-jchain-row').length : 0,
        typeLines: type ? type.querySelectorAll('.p2ex-jline').length : 0,
        singleNote: !!el.querySelector('.p2ex-judgment-single') && el.querySelector('.p2ex-judgment-single').textContent.includes('未挂复合考法卡'),
        compositeCount: el.getAttribute('data-composite-count'),
        draftLabel: text.includes('规则草案 · 未审定'),
        draftNote: text.includes('仅作做题思路提示'),
        text
      };
    })()`);
    assert('展开 Q1 四层判断卡：题目模型三句六行链 + 真题三句判别 + 5 行链 + 四工具 1 正 3 错；题型段 4 行链；单点题提示', judgmentQ1 && judgmentQ1.open && judgmentQ1.model && judgmentQ1.model.id === 'MD-SX-01' && judgmentQ1.model.name.includes('统计·中位数定义') && judgmentQ1.model.lines === 3 && judgmentQ1.model.chainRows === 6 && judgmentQ1.qLines === 3 && judgmentQ1.qRecognize && judgmentQ1.qJudge && judgmentQ1.qExclude && judgmentQ1.qChainRows === 5 && judgmentQ1.qChoices === 4 && judgmentQ1.qOkChoices === 1 && judgmentQ1.qNoChoices === 3 && judgmentQ1.typeName.includes('题型判断') && judgmentQ1.typeLines === 3 && judgmentQ1.typeChainRows === 4 && judgmentQ1.singleNote && judgmentQ1.compositeCount === '0' && judgmentQ1.draftLabel && judgmentQ1.draftNote && judgmentQ1.text.includes('中位数') && judgmentQ1.text.includes('定义法'), judgmentQ1);
    await screenshot('08-judgment-card.png');
    const judgmentQ3 = await evalJS(`(() => {
      const el = document.querySelector('#p2-exam-root .p2ex-judgment[data-judgment-qid="GK2026-SX-03"]');
      if (!el) return null;
      el.querySelector('summary').click();
      el.scrollIntoView({ block: 'center' });
      const comp = el.querySelector('.p2ex-jcomp');
      const model = el.querySelector('.p2ex-jmodel');
      return {
        open: el.open,
        compositeCount: el.getAttribute('data-composite-count'),
        modelId: model ? model.getAttribute('data-model-card') : '',
        modelName: model && model.querySelector('b') ? model.querySelector('b').textContent : '',
        compId: comp ? comp.getAttribute('data-composite-id') : '',
        compHead: comp ? comp.querySelector('.p2ex-jcomp-head').textContent : '',
        compMeta: comp ? comp.querySelector('.p2ex-jcomp-meta').textContent : '',
        compLines: comp ? comp.querySelectorAll('.p2ex-jline').length : 0,
        compChainRows: comp ? comp.querySelectorAll('.p2ex-jchain-row').length : 0,
        compSections: el.querySelectorAll('.p2ex-judgment-comp').length,
        typeSections: el.querySelectorAll('.p2ex-judgment-type').length
      };
    })()`);
    assert('展开 Q3 四层判断卡：题目模型 MD-SX-03 + 复合考法段显示组件、接口、三句与边界检查链', judgmentQ3 && judgmentQ3.open && judgmentQ3.modelId === 'MD-SX-03' && judgmentQ3.modelName.includes('集合·交集运算') && judgmentQ3.compositeCount === '1' && judgmentQ3.compId && judgmentQ3.compHead.includes('集合运算') && judgmentQ3.compHead.includes('三角函数') && judgmentQ3.compMeta.includes('组件：') && judgmentQ3.compMeta.includes('接口：') && judgmentQ3.compLines === 3 && judgmentQ3.compChainRows === 2 && judgmentQ3.compSections === 1 && judgmentQ3.typeSections === 1, judgmentQ3);
    await screenshot('09-judgment-composite-q3.png');

    await evalJS(`(() => { const boxes = Array.from(document.querySelectorAll('#p2-exam-root [data-rubric-qid="GK2026-SX-15"]')); boxes.slice(0, 2).forEach((el) => el.click()); return true; })()`);
    await sleep(150);
    const selfEval = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); const note = document.querySelector('#p2-exam-root [data-selfscore="GK2026-SX-15"]'); const r = window.__p209ExamPatch.result(); const raw = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) || 'null'); return { ticks: (st.selfEval['GK2026-SX-15'] || []).filter(Boolean).length, note: note ? note.textContent : '', auto: r.autoScore, storedTicks: raw && raw.selfEval && raw.selfEval['GK2026-SX-15'] ? raw.selfEval['GK2026-SX-15'].filter(Boolean).length : 0 }; })()`);
    assert('主观题自评：勾选 2 条更新参考分并落盘，不影响客观 50 分', selfEval.ticks === 2 && selfEval.storedTicks === 2 && /自评参考分：8\.7 \/ 13/.test(selfEval.note) && selfEval.auto === 50, selfEval);

    await reloadAndWait();
    const afterReload = await evalJS(`(() => ({ cards: Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent), st: window.__p209ExamPatch.state() }))()`);
    assert('刷新恢复：仍为已判分/待回炉 5 题，自评勾选保留', afterReload.st.submitted === true && afterReload.st.review.status === 'due' && afterReload.st.review.wrongIds.length === 5 && afterReload.st.selfEval['GK2026-SX-15'].filter(Boolean).length === 2 && afterReload.cards.every((text) => text.includes('已判分') && text.includes('待回炉 5 题')), afterReload.cards);

    await click('#p2-ov-exam-slot [data-exam-open]');
    await waitFor('!!document.querySelector("#p2-exam-root #p2ex-result-summary")', 8000, '刷新后结果页恢复');
    const reloadedJudgment = await evalJS(`(() => ({ cards: document.querySelectorAll('#p2-exam-root .p2ex-judgment').length, open: document.querySelectorAll('#p2-exam-root .p2ex-judgment[open]').length, draft: document.querySelectorAll('#p2-exam-root .p2ex-judgment[data-judgment-status="draft"]').length, types: document.querySelectorAll('#p2-exam-root .p2ex-judgment-type').length, comps: document.querySelectorAll('#p2-exam-root .p2ex-judgment-comp').length, models: document.querySelectorAll('#p2-exam-root .p2ex-jmodel').length }))()`);
    assert('刷新后恢复结果页：19 张判断卡、19 题目模型段、19 题型段、10 复合段、默认折叠与草案标注保持', reloadedJudgment.cards === 19 && reloadedJudgment.open === 0 && reloadedJudgment.draft === 19 && reloadedJudgment.types === 19 && reloadedJudgment.comps === 10 && reloadedJudgment.models === 19, reloadedJudgment);
    await click('#p2ex-open-review');
    await waitFor('document.querySelectorAll("#p2-exam-root .p2ex-q").length === 5', 8000, '回炉 5 题打开');
    const failReview = {};
    failReview[pack.questions[0].id] = pack.questions[0].answer === 'A' ? 'B' : 'A';
    failReview['GK2026-SX-09'] = 'ACD';
    failReview['GK2026-SX-11'] = 'BCD';
    failReview['GK2026-SX-13'] = pack.questions[12].acceptedAnswers[0];
    failReview['GK2026-SX-14'] = pack.questions[13].acceptedAnswers[0];
    await setInputs(failReview);
    const reviewDraftBefore = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); const raw = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) || 'null'); return { q1: st.review.answers[${JSON.stringify(pack.questions[0].id)}], storedQ1: raw && raw.review && raw.review.answers ? raw.review.answers[${JSON.stringify(pack.questions[0].id)}] : null }; })()`);
    assert('回炉作答即自动保存：失败前 review.answers 已写入并落盘', reviewDraftBefore.q1 === failReview[pack.questions[0].id] && reviewDraftBefore.storedQ1 === failReview[pack.questions[0].id], reviewDraftBefore);
    await screenshot('05-review-modal.png');
    await click('#p2ex-review-submit');
    await waitFor('window.__p209ExamPatch.state().review.status === "failed"', 8000, '首轮回炉失败反馈');
    const failInfo = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); const raw = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) || 'null'); return { status: st.review.status, attempts: st.review.attempts, wrongIds: st.review.wrongIds, answers: st.review.answers, storedAnswers: raw && raw.review ? raw.review.answers : null, q: document.querySelectorAll('#p2-exam-root .p2ex-q').length, msg: document.querySelector('#p2-exam-root .p2ex-msg') ? document.querySelector('#p2-exam-root .p2ex-msg').textContent : '' }; })()`);
    assert('回炉首轮有错：状态 failed、剩 1 题重做、仅保留剩余题草稿并落盘', failInfo.status === 'failed' && failInfo.attempts === 1 && failInfo.wrongIds.length === 1 && failInfo.wrongIds[0] === pack.questions[0].id && failInfo.q === 1 && failInfo.msg.includes('还有 1 题未全对') && failInfo.answers[pack.questions[0].id] === failReview[pack.questions[0].id] && Object.keys(failInfo.answers).length === 1 && failInfo.storedAnswers && failInfo.storedAnswers[pack.questions[0].id] === failReview[pack.questions[0].id], failInfo);

    await reloadAndWait();
    const afterFailReload = await evalJS(`(() => ({ st: window.__p209ExamPatch.state(), cards: Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent) }))()`);
    assert('回炉失败后刷新：failed 状态与剩余题草稿保留', afterFailReload.st.review.status === 'failed' && afterFailReload.st.review.attempts === 1 && afterFailReload.st.review.wrongIds.length === 1 && afterFailReload.st.review.answers[pack.questions[0].id] === failReview[pack.questions[0].id] && afterFailReload.cards.every((text) => text.includes('待回炉 1 题')), { state: afterFailReload.st.review, cards: afterFailReload.cards });
    await click('#p2-ov-exam-slot [data-exam-open]');
    await waitFor('!!document.querySelector("#p2-exam-root #p2ex-result-summary")', 8000, '失败刷新后结果页恢复');
    const reviewButtonText = await evalJS('document.querySelector("#p2-exam-root #p2ex-open-review") ? document.querySelector("#p2-exam-root #p2ex-open-review").textContent : ""');
    assert('失败刷新后结果页回炉按钮按剩余 1 题计数', reviewButtonText.includes('回炉错题（1 题）'), reviewButtonText);
    await click('#p2ex-open-review');
    await waitFor('document.querySelectorAll("#p2-exam-root .p2ex-q").length === 1', 8000, '失败刷新后重开 1 题回炉');
    const resumedReview = await evalJS(`(() => { const checked = document.querySelector('#p2-exam-root input[data-input-qid="${pack.questions[0].id}"]:checked'); return { status: window.__p209ExamPatch.state().review.status, q: document.querySelectorAll('#p2-exam-root .p2ex-q').length, q1Value: checked ? checked.value : '', answers: window.__p209ExamPatch.state().review.answers }; })()`);
    assert('刷新后重开回炉：上次未通过的 1 题作答已回填（不再丢失）', resumedReview.status === 'failed' && resumedReview.q === 1 && resumedReview.q1Value === failReview[pack.questions[0].id] && resumedReview.answers[pack.questions[0].id] === failReview[pack.questions[0].id], resumedReview);
    await screenshot('06-review-restored.png');

    const passReview = {};
    passReview[pack.questions[0].id] = pack.questions[0].answer;
    await setInputs(passReview);
    await click('#p2ex-review-submit');
    await waitFor('window.__p209ExamPatch.state().review.status === "passed"', 8000, '回炉通过');
    const passInfo = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); const r = window.__p209ExamPatch.result(); return { status: st.review.status, attempts: st.review.attempts, nextDue: st.review.nextDue, passedAt: st.review.passedAt, wrongIds: st.review.wrongIds.length, answers: st.review.answers, auto: r.autoScore, cards: Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent), body: document.getElementById('p2ex-body').textContent }; })()`);
    assert('回炉订正通过：status=passed、下次 2027-01-02、次数 2、草稿清空、原客观分不变', passInfo.status === 'passed' && passInfo.attempts === 2 && passInfo.nextDue === '2027-01-02' && passInfo.wrongIds === 0 && passInfo.auto === 50 && passInfo.answers && Object.keys(passInfo.answers).length === 0, passInfo);
    assert('通过后结果页与两张卡同步显示已通过回炉/下次日期', passInfo.body.includes('回炉已通过') && passInfo.cards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-02')), passInfo.cards);
    await screenshot('07-review-passed.png');

    await reloadAndWait();
    const finalInfo = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); return { status: st.review.status, nextDue: st.review.nextDue, attempts: st.review.attempts, cards: Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent) }; })()`);
    assert('二次刷新：回炉通过状态与下次日期仍保留', finalInfo.status === 'passed' && finalInfo.nextDue === '2027-01-02' && finalInfo.attempts === 2 && finalInfo.cards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-02')), finalInfo);
    const passedRaw = await evalJS(`localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`);
    await evalJS(`(() => {
      const KEY = ${JSON.stringify(STORAGE_KEY)};
      const raw = JSON.parse(localStorage.getItem(KEY));
      raw.submitted = false;
      raw.answers = {};
      raw.selfEval = {};
      raw.review = { status: 'idle', attempts: 0, passedAt: null, nextDue: null, wrongIds: [], answers: {} };
      raw.timer = { startedAt: Date.now() - 7200 * 1000 - 2000, autoSubmitted: false };
      localStorage.setItem(KEY, JSON.stringify(raw));
      return true;
    })()`);
    await reloadAndWait();
    await waitFor('window.__p209ExamPatch && window.__p209ExamPatch.state().submitted === true && window.__p209ExamPatch.state().timer.autoSubmitted === true', 8000, '超时自动交卷');
    const timeoutInfo = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); const r = window.__p209ExamPatch.result(); return { submitted: st.submitted, auto: st.timer.autoSubmitted, review: st.review.status, wrong: st.review.wrongIds.length, autoScore: r.autoScore, remaining: window.__p209ExamPatch.timer().remainingSeconds }; })()`);
    assert('超过 120:00 自动交卷：空卷 submitted=true、autoSubmitted=true、14 题待回炉', timeoutInfo.submitted === true && timeoutInfo.auto === true && timeoutInfo.review === 'due' && timeoutInfo.wrong === 14 && timeoutInfo.autoScore === 0 && timeoutInfo.remaining === 0, timeoutInfo);
    await click('#p2-ov-exam-slot [data-exam-open]');
    await waitFor('!!document.querySelector("#p2-exam-root #p2ex-result-summary")', 8000, '自动交卷结果页');
    const timeoutBanner = await evalJS('document.querySelector("#p2-exam-root .p2ex-msg") ? document.querySelector("#p2-exam-root .p2ex-msg").textContent : ""');
    assert('自动交卷结果页显示「时间到已自动交卷」提示', timeoutBanner.includes('时间到已自动交卷'), timeoutBanner);
    await evalJS(`localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, ${JSON.stringify(passedRaw)}); true`);
    await reloadAndWait();
    const restoredInfo = await evalJS(`(() => ({ st: window.__p209ExamPatch.state(), cards: Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent) }))()`);
    assert('自动交卷测试后恢复已通过回炉状态，不破坏原有存储', restoredInfo.st.review.status === 'passed' && restoredInfo.st.review.nextDue === '2027-01-02' && restoredInfo.st.timer.autoSubmitted === false && restoredInfo.cards.every((text) => text.includes('已通过回炉')), { cards: restoredInfo.cards, state: restoredInfo.st.review });

    await evalJS('localStorage.removeItem(' + JSON.stringify(PHYSICS_STORAGE_KEY) + '); true');
    await reloadAndWait();
    const beforePhysics = await evalJS(`(() => ({ active: window.__p209ExamPatch.activePaper(), wlCards: Array.from(document.querySelectorAll('[data-exam-status="WL"]')).map((el) => el.textContent), sxCards: Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent), wlRootExists: !!document.getElementById('p2-exam-root-WL'), wlHidden: document.getElementById('p2-exam-root-WL').hidden }))()`);
    assert('物理卷初始独立：默认仍回数学，物理两张卡显示未诊断且物理 root 隐藏', beforePhysics.active === 'SX' && beforePhysics.wlRootExists === true && beforePhysics.wlHidden === true && beforePhysics.wlCards.length === 2 && beforePhysics.wlCards.every((text) => text.includes('尚未诊断')) && beforePhysics.sxCards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-02')), beforePhysics);

    await click('#p2-ov-exam-slot [data-exam-open="WL"]');
    await waitFor('!document.getElementById("p2-exam-root-WL").hidden && document.querySelectorAll("#p2-exam-root-WL .p2ex-q").length === 15', 8000, '物理整卷弹层打开');
    const physicsExamInfo = await evalJS(`(() => {
      const root = document.getElementById('p2-exam-root-WL');
      const imgs = Array.from(root.querySelectorAll('.p2ex-figure-img'));
      const q = (n) => root.querySelector('.p2ex-q[data-qid="GK2026-WL-' + String(n).padStart(2, '0') + '"]');
      return {
        active: window.__p209ExamPatch.activePaper(),
        q: root.querySelectorAll('.p2ex-q').length,
        single: root.querySelectorAll('.p2ex-q[data-mode="single-exact"]').length,
        multi: root.querySelectorAll('.p2ex-q[data-mode="multi-partial-v1"]').length,
        fill: root.querySelectorAll('.p2ex-q[data-mode="fill-normalized"]').length,
        self: root.querySelectorAll('.p2ex-q[data-mode="self-eval"]').length,
        figures: root.querySelectorAll('.p2ex-figure').length,
        badges: root.querySelectorAll('.p2ex-figure-badge').length,
        imgs: imgs.length,
        imgsDataUri: imgs.filter((img) => (img.getAttribute('src') || '').startsWith('data:image/jpeg;base64,')).length,
        notes: root.querySelectorAll('.p2ex-fignote').length,
        q1Figure: !!q(1).querySelector('.p2ex-figure'),
        q2Figure: !!q(2).querySelector('.p2ex-figure'),
        q3Figure: !!q(3).querySelector('.p2ex-figure'),
        q4Figure: !!q(4).querySelector('.p2ex-figure'),
        q6Figure: !!q(6).querySelector('.p2ex-figure'),
        q11Figures: q(11).querySelectorAll('.p2ex-figure').length,
        q11Images: q(11).querySelectorAll('.p2ex-figure-img').length,
        q15Figure: !!q(15).querySelector('.p2ex-figure'),
        timerText: root.querySelector('#p2ex-timer') ? root.querySelector('#p2ex-timer').textContent : '',
        timer: window.__p209ExamPatch.timer(),
        pack: (() => { const p = window.__p209ExamPatch.pack(); return { questionCount: p.questionCount, totalScore: p.totalScore, objectiveCount: p.objectiveCount, objectiveScore: p.objectiveScore, subjectiveCount: p.subjectiveCount, subjectiveScore: p.subjectiveScore, timeLimitSeconds: p.timeLimitSeconds, formulaCount: p.formulaCount, formulaMissing: p.formulaMissing, methodCardCount: p.methodCardCount, paperId: p.paperId, storageKey: p.storageKey }; })(),
        judgment: (() => { const j = window.__p209ExamPatch.judgment(); return { count: j.count, typeCount: j.typeCount, compositeCount: j.compositeCount, linkedCompositeQuestions: j.linkedCompositeQuestions, modelCount: j.modelCount, reviewStatus: j.reviewStatus, ids: j.ids }; })(),
        answersShownBeforeSubmit: root.querySelectorAll('.p2ex-answer').length,
        judgmentCardsBeforeSubmit: root.querySelectorAll('.p2ex-judgment').length,
        title: root.querySelector('#p2ex-title') ? root.querySelector('#p2ex-title').textContent : '',
        slotWl: Array.from(document.querySelectorAll('[data-exam-status="WL"]')).map((el) => el.textContent),
        slotSx: Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent),
        mathDraftUntouched: localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) === ${JSON.stringify(passedRaw)}
      };
    })()`);
    assert('一键进入物理 15 题整卷：7 单选 / 3 多选 / 5 自评 / 0 填空，活动卷切到 WL', physicsExamInfo.active === 'WL' && physicsExamInfo.q === 15 && physicsExamInfo.single === 7 && physicsExamInfo.multi === 3 && physicsExamInfo.fill === 0 && physicsExamInfo.self === 5 && physicsExamInfo.title.includes('物理 15 题整卷'), physicsExamInfo);
    assert('物理包展示契约：15 题 / 100 分 / 客观 40 / 主观 60 / 75 分钟 / 无数学方法卡 / 8 项源哈希', physicsExamInfo.pack.questionCount === 15 && physicsExamInfo.pack.totalScore === 100 && physicsExamInfo.pack.objectiveCount === 10 && physicsExamInfo.pack.objectiveScore === 40 && physicsExamInfo.pack.subjectiveCount === 5 && physicsExamInfo.pack.subjectiveScore === 60 && physicsExamInfo.pack.timeLimitSeconds === 4500 && physicsExamInfo.pack.methodCardCount === 0 && physicsExamInfo.pack.paperId === 'WL' && physicsExamInfo.pack.storageKey === PHYSICS_STORAGE_KEY && physicsExamInfo.pack.formulaMissing === 0 && physicsExamInfo.pack.formulaCount > 20, physicsExamInfo.pack);
    assert('物理判断 API 挂载 15 真题卡 + 4 题型卡 + 7 复合卡（7 题挂复合）+ 15 题目模型卡、全草案', physicsExamInfo.judgment.count === 15 && physicsExamInfo.judgment.typeCount === 4 && physicsExamInfo.judgment.compositeCount === 7 && physicsExamInfo.judgment.linkedCompositeQuestions === 7 && physicsExamInfo.judgment.modelCount === 15 && physicsExamInfo.judgment.reviewStatus === 'draft' && physicsExamInfo.judgment.ids.length === 15 && physicsExamInfo.judgment.ids[0] === 'GK2026-WL-01' && physicsExamInfo.judgment.ids[14] === 'GK2026-WL-15', physicsExamInfo.judgment);
    assert('物理作答页 11 题 12 张官方原卷图全部内嵌渲染，无图题 Q1/Q2/Q3/Q6 不挂图，Q11 一图两原图', physicsExamInfo.figures === 11 && physicsExamInfo.badges === 11 && physicsExamInfo.imgs === 12 && physicsExamInfo.imgsDataUri === 12 && physicsExamInfo.notes === 7 && physicsExamInfo.q1Figure === false && physicsExamInfo.q2Figure === false && physicsExamInfo.q3Figure === false && physicsExamInfo.q6Figure === false && physicsExamInfo.q4Figure === true && physicsExamInfo.q11Figures === 1 && physicsExamInfo.q11Images === 2 && physicsExamInfo.q15Figure === true, { figures: physicsExamInfo.figures, imgs: physicsExamInfo.imgs, notes: physicsExamInfo.notes, q11Figures: physicsExamInfo.q11Figures, q11Images: physicsExamInfo.q11Images, badges: physicsExamInfo.badges, imgsDataUri: physicsExamInfo.imgsDataUri });
    assert('物理首次打开启动 75:00 倒计时，作答前不泄露答案/判断卡，数学卡不被改写', physicsExamInfo.timer.startedAt > 0 && physicsExamInfo.timer.remainingSeconds >= 4480 && physicsExamInfo.timer.remainingSeconds <= 4500 && /^剩余 (75:00|74:\d\d)$/.test(physicsExamInfo.timerText) && physicsExamInfo.answersShownBeforeSubmit === 0 && physicsExamInfo.judgmentCardsBeforeSubmit === 0 && physicsExamInfo.slotWl.every((text) => text.includes('尚未诊断') || text.includes('进行中') || text.includes('答题中')) && physicsExamInfo.slotSx.every((text) => text.includes('已通过回炉') && text.includes('2027-01-02')) && physicsExamInfo.mathDraftUntouched === true, { timerText: physicsExamInfo.timerText, timer: physicsExamInfo.timer, slotWl: physicsExamInfo.slotWl, mathDraftUntouched: physicsExamInfo.mathDraftUntouched });
    await screenshot('10-physics-exam.png');

    const phAnswers = {};
    for (const q of physicsPack.questions) {
      if (q.scoringMode === 'self-eval') phAnswers[q.id] = '自评：第' + q.n + '题写出关键方程与结果要点。';
      else if (q.id === 'GK2026-WL-01') phAnswers[q.id] = 'A';
      else if (q.id === 'GK2026-WL-08') phAnswers[q.id] = 'A';
      else phAnswers[q.id] = q.answer;
    }
    await setInputs(phAnswers, 'p2-exam-root-WL');
    const phDraftInfo = await evalJS(`(() => {
      const st = window.__p209ExamPatch.state();
      const raw = JSON.parse(localStorage.getItem(${JSON.stringify(PHYSICS_STORAGE_KEY)}) || 'null');
      const mathRaw = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) || 'null');
      return {
        submitted: st.submitted,
        q1: st.answers['GK2026-WL-01'],
        q8: st.answers['GK2026-WL-08'],
        q15: st.answers['GK2026-WL-15'],
        storedQ1: raw && raw.answers ? raw.answers['GK2026-WL-01'] : null,
        storedQ8: raw && raw.answers ? raw.answers['GK2026-WL-08'] : null,
        storedQ15: raw && raw.answers ? raw.answers['GK2026-WL-15'] : null,
        mathUntouched: mathRaw && mathRaw.submitted === true && mathRaw.review && mathRaw.review.status === 'passed' && mathRaw.review.nextDue === '2027-01-02'
      };
    })()`);
    assert('物理作答自动保存到独立 -WL 键，数学键原样不被串写', phDraftInfo.submitted === false && phDraftInfo.q1 === 'A' && phDraftInfo.q8 === 'A' && phDraftInfo.q15.includes('第15题') && phDraftInfo.storedQ1 === 'A' && phDraftInfo.storedQ8 === 'A' && phDraftInfo.storedQ15 === phDraftInfo.q15 && phDraftInfo.mathUntouched === true, phDraftInfo);

    await click('#p2-exam-root-WL #p2ex-submit');
    await waitFor('!!document.querySelector("#p2-exam-root-WL #p2ex-result-summary")', 8000, '物理判分结果出现');
    const phResult = await evalJS(`(() => {
      const root = document.getElementById('p2-exam-root-WL');
      const st = window.__p209ExamPatch.state();
      const r = window.__p209ExamPatch.result();
      return {
        auto: r.autoScore,
        max: r.objectiveMax,
        correct: r.correctCount,
        objectiveCount: r.objectiveCount,
        wrong: r.wrongIds.length,
        partial: r.partialIds.length,
        blank: r.blankIds.length,
        review: r.reviewIds.length,
        subjectiveMax: r.subjectiveMax,
        submitted: st.submitted,
        reviewStatus: st.review.status,
        reviewWrong: st.review.wrongIds.length,
        summary: root.querySelector('#p2ex-result-summary') ? root.querySelector('#p2ex-result-summary').textContent : '',
        answersShown: root.querySelectorAll('.p2ex-answer').length,
        editableInputs: root.querySelectorAll('[data-input-qid]').length,
        editableTexts: root.querySelectorAll('.p2ex-fill, .p2ex-text').length,
        solutionMath: root.querySelectorAll('.p2ex-answer math').length,
        rubricBoxes: root.querySelectorAll('.p2ex-rubric-box').length,
        selfScores: root.querySelectorAll('[data-selfscore]').length,
        figures: root.querySelectorAll('.p2ex-figure').length,
        imgs: root.querySelectorAll('.p2ex-figure-img').length,
        methodCards: root.querySelectorAll('.p2ex-method').length,
        judgmentCards: root.querySelectorAll('.p2ex-judgment').length,
        judgmentOpen: root.querySelectorAll('.p2ex-judgment[open]').length,
        judgmentDraft: root.querySelectorAll('.p2ex-judgment[data-judgment-status="draft"]').length,
        judgmentDraftLabels: Array.from(root.querySelectorAll('.p2ex-judgment')).filter((el) => el.querySelector('summary') && el.querySelector('summary').textContent.includes('规则草案 · 未审定')).length,
        judgmentTypes: root.querySelectorAll('.p2ex-judgment-type').length,
        judgmentCompositeSections: root.querySelectorAll('.p2ex-judgment-comp').length,
        judgmentCompositeCards: root.querySelectorAll('.p2ex-jcomp').length,
        judgmentSingleNotes: root.querySelectorAll('.p2ex-judgment-single').length,
        timerShown: !!root.querySelector('#p2ex-timer'),
        autoSubmitted: st.timer.autoSubmitted,
        stored: !!localStorage.getItem(${JSON.stringify(PHYSICS_STORAGE_KEY)})
      };
    })()`);
    assert('物理交卷判分：客观 34/40、全对 8/10、错 1（Q1）+ 部分 1（Q8 得 2）+ 未答 0、回炉 2 题', phResult.auto === 34 && phResult.max === 40 && phResult.correct === 8 && phResult.objectiveCount === 10 && phResult.wrong === 1 && phResult.partial === 1 && phResult.blank === 0 && phResult.review === 2 && phResult.subjectiveMax === 60, phResult);
    assert('物理交卷后状态进入 due、落盘独立键、倒计时停止，结果页摘要按物理口径显示', phResult.submitted === true && phResult.reviewStatus === 'due' && phResult.reviewWrong === 2 && phResult.stored === true && phResult.timerShown === false && phResult.autoSubmitted === false && phResult.summary.includes('客观得分 34 / 40') && phResult.summary.includes('全对 8 / 10') && phResult.summary.includes('错题 1 · 部分 1 · 未答 0') && phResult.summary.includes('主观 5 题只自评（满分 60）'), phResult.summary);
    assert('物理结果页 15 题解析 + 17 条自评细则 + 5 个自评框 + 11 题 12 张原图，不再有输入框/数学方法卡', phResult.answersShown === 15 && phResult.editableInputs === 0 && phResult.editableTexts === 0 && phResult.rubricBoxes === 17 && phResult.selfScores === 5 && phResult.figures === 11 && phResult.imgs === 12 && phResult.methodCards === 0, { answersShown: phResult.answersShown, rubricBoxes: phResult.rubricBoxes, selfScores: phResult.selfScores, figures: phResult.figures });
    assert('物理结果页 15 题均挂四层判断卡：默认折叠、全草案标注、15 题型段 + 7 复合段 + 8 单点提示', phResult.judgmentCards === 15 && phResult.judgmentOpen === 0 && phResult.judgmentDraft === 15 && phResult.judgmentDraftLabels === 15 && phResult.judgmentTypes === 15 && phResult.judgmentCompositeSections === 7 && phResult.judgmentCompositeCards === 7 && phResult.judgmentSingleNotes === 8, { cards: phResult.judgmentCards, open: phResult.judgmentOpen, types: phResult.judgmentTypes, comps: phResult.judgmentCompositeSections, single: phResult.judgmentSingleNotes });
    await screenshot('11-physics-result.png');

    const phJudgmentQ4 = await evalJS(`(() => {
      const root = document.getElementById('p2-exam-root-WL');
      const el = root.querySelector('.p2ex-judgment[data-judgment-qid="GK2026-WL-04"]');
      if (!el) return null;
      el.querySelector('summary').click();
      el.scrollIntoView({ block: 'center' });
      const q = el.querySelector('.p2ex-judgment-q');
      const type = el.querySelector('.p2ex-judgment-type');
      const model = el.querySelector('.p2ex-jmodel');
      const comp = el.querySelector('.p2ex-jcomp');
      const text = el.textContent;
      return {
        open: el.open,
        modelId: model ? model.getAttribute('data-model-card') : '',
        modelName: model && model.querySelector('b') ? model.querySelector('b').textContent : '',
        modelLines: model ? model.querySelectorAll('.p2ex-jline').length : 0,
        modelChainRows: model ? model.querySelectorAll('.p2ex-jchain-row').length : 0,
        qLines: q ? q.querySelectorAll('.p2ex-jline').length : 0,
        qChoices: q ? q.querySelectorAll('li').length : 0,
        qOkChoices: q ? q.querySelectorAll('li.is-ok').length : 0,
        qNoChoices: q ? q.querySelectorAll('li.is-no').length : 0,
        qChainRows: q ? q.querySelectorAll('.p2ex-jchain-row').length : 0,
        typeName: type && type.querySelector('b') ? type.querySelector('b').textContent : '',
        typeLines: type ? type.querySelectorAll('.p2ex-jline').length : 0,
        compositeCount: el.getAttribute('data-composite-count'),
        compId: comp ? comp.getAttribute('data-composite-id') : '',
        compHead: comp ? comp.querySelector('.p2ex-jcomp-head').textContent : '',
        compMeta: comp ? comp.querySelector('.p2ex-jcomp-meta').textContent : '',
        compLines: comp ? comp.querySelectorAll('.p2ex-jline').length : 0,
        compChainRows: comp ? comp.querySelectorAll('.p2ex-jchain-row').length : 0,
        draftLabel: text.includes('规则草案 · 未审定'),
        text
      };
    })()`);
    assert('展开物理 Q4 四层判断卡：模型 MD-WL-04（电场·v-t 图像）+ 真题三句/5 行链/四工具 + 题型段 + 复合 CP-WL-01（电场×v-t）', phJudgmentQ4 && phJudgmentQ4.open && phJudgmentQ4.modelId === 'MD-WL-04' && phJudgmentQ4.modelName.includes('电场') && phJudgmentQ4.modelName.includes('v-t') && phJudgmentQ4.modelLines === 3 && phJudgmentQ4.modelChainRows === 6 && phJudgmentQ4.qLines === 3 && phJudgmentQ4.qChoices === 4 && phJudgmentQ4.qOkChoices === 1 && phJudgmentQ4.qNoChoices === 3 && phJudgmentQ4.qChainRows === 5 && phJudgmentQ4.typeName.includes('题型判断') && phJudgmentQ4.typeLines === 3 && phJudgmentQ4.compositeCount === '1' && phJudgmentQ4.compId === 'CP-WL-01' && phJudgmentQ4.compHead.includes('电场') && phJudgmentQ4.compHead.includes('v-t') && phJudgmentQ4.compMeta.includes('组件：') && phJudgmentQ4.compMeta.includes('接口：') && phJudgmentQ4.compLines === 3 && phJudgmentQ4.compChainRows >= 2 && phJudgmentQ4.draftLabel, phJudgmentQ4);
    await screenshot('12-physics-judgment-q4.png');
    const phJudgmentQ11 = await evalJS(`(() => {
      const root = document.getElementById('p2-exam-root-WL');
      const el = root.querySelector('.p2ex-judgment[data-judgment-qid="GK2026-WL-11"]');
      if (!el) return null;
      const model = el.querySelector('.p2ex-jmodel');
      const single = el.querySelector('.p2ex-judgment-single');
      return { modelId: model ? model.getAttribute('data-model-card') : '', compositeCount: el.getAttribute('data-composite-count'), compSections: el.querySelectorAll('.p2ex-judgment-comp').length, typeSections: el.querySelectorAll('.p2ex-judgment-type').length, singleNote: !!single && single.textContent.includes('未挂复合考法卡') };
    })()`);
    assert('物理单点题 Q11：模型 MD-WL-11 + 1 题型段 + 0 复合段 + 单点提示', phJudgmentQ11 && phJudgmentQ11.modelId === 'MD-WL-11' && phJudgmentQ11.compositeCount === '0' && phJudgmentQ11.compSections === 0 && phJudgmentQ11.typeSections === 1 && phJudgmentQ11.singleNote === true, phJudgmentQ11);

    await evalJS(`(() => { const boxes = Array.from(document.querySelectorAll('#p2-exam-root-WL [data-rubric-qid="GK2026-WL-15"]')); boxes.slice(0, 2).forEach((el) => el.click()); return true; })()`);
    await sleep(150);
    const phSelfEval = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); const note = document.querySelector('#p2-exam-root-WL [data-selfscore="GK2026-WL-15"]'); const r = window.__p209ExamPatch.result(); const raw = JSON.parse(localStorage.getItem(${JSON.stringify(PHYSICS_STORAGE_KEY)}) || 'null'); return { ticks: (st.selfEval['GK2026-WL-15'] || []).filter(Boolean).length, note: note ? note.textContent : '', auto: r.autoScore, storedTicks: raw && raw.selfEval && raw.selfEval['GK2026-WL-15'] ? raw.selfEval['GK2026-WL-15'].filter(Boolean).length : 0 }; })()`);
    assert('物理主观自评：Q15 勾 2 条参考分 12 / 18 并落盘，不影响客观 34 分', phSelfEval.ticks === 2 && phSelfEval.storedTicks === 2 && /自评参考分：12 \/ 18/.test(phSelfEval.note) && phSelfEval.auto === 34, phSelfEval);

    await reloadAndWait();
    const phAfterReload = await evalJS(`(() => {
      const active = window.__p209ExamPatch.activePaper();
      const wlCards = Array.from(document.querySelectorAll('[data-exam-status="WL"]')).map((el) => el.textContent);
      const sxCards = Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent);
      const wlRaw = JSON.parse(localStorage.getItem(${JSON.stringify(PHYSICS_STORAGE_KEY)}) || 'null');
      return { active, wlCards, sxCards, wlSubmitted: wlRaw && wlRaw.submitted, wlWrong: wlRaw && wlRaw.review ? wlRaw.review.wrongIds.length : -1, wlTicks: wlRaw && wlRaw.selfEval && wlRaw.selfEval['GK2026-WL-15'] ? wlRaw.selfEval['GK2026-WL-15'].filter(Boolean).length : 0 };
    })()`);
    assert('刷新后两卷状态各自独立恢复：默认活动数学，物理卡显示已判分/待回炉 2 题且自评保留', phAfterReload.active === 'SX' && phAfterReload.wlCards.length === 2 && phAfterReload.wlCards.every((text) => text.includes('已判分') && text.includes('待回炉 2 题')) && phAfterReload.sxCards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-02')) && phAfterReload.wlSubmitted === true && phAfterReload.wlWrong === 2 && phAfterReload.wlTicks === 2, phAfterReload);
    await evalJS('window.__p209ExamPatch.openPaper("WL"); true');
    await waitFor('!!document.querySelector("#p2-exam-root-WL #p2ex-result-summary")', 8000, '物理刷新后结果页恢复');
    const phReloadedResult = await evalJS(`(() => { const root = document.getElementById('p2-exam-root-WL'); const r = window.__p209ExamPatch.result(); return { active: window.__p209ExamPatch.activePaper(), auto: r.autoScore, cards: root.querySelectorAll('.p2ex-judgment').length, open: root.querySelectorAll('.p2ex-judgment[open]').length, draft: root.querySelectorAll('.p2ex-judgment[data-judgment-status="draft"]').length, types: root.querySelectorAll('.p2ex-judgment-type').length, comps: root.querySelectorAll('.p2ex-judgment-comp').length, models: root.querySelectorAll('.p2ex-jmodel').length, figures: root.querySelectorAll('.p2ex-figure').length, imgs: root.querySelectorAll('.p2ex-figure-img').length, reviewBtn: root.querySelector('#p2ex-open-review') ? root.querySelector('#p2ex-open-review').textContent : '' }; })()`);
    assert('物理刷新恢复结果页：34 分、15 张判断卡默认折叠/草案、11 题 12 图、回炉按钮 2 题', phReloadedResult.active === 'WL' && phReloadedResult.auto === 34 && phReloadedResult.cards === 15 && phReloadedResult.open === 0 && phReloadedResult.draft === 15 && phReloadedResult.types === 15 && phReloadedResult.comps === 7 && phReloadedResult.models === 15 && phReloadedResult.figures === 11 && phReloadedResult.imgs === 12 && phReloadedResult.reviewBtn.includes('回炉错题（2 题）'), phReloadedResult);
    await click('#p2-exam-root-WL #p2ex-open-review');
    await waitFor('document.querySelectorAll("#p2-exam-root-WL .p2ex-q").length === 2', 8000, '物理回炉 2 题打开');
    const phReviewFill = {};
    phReviewFill['GK2026-WL-01'] = physicsPack.questions[0].answer;
    phReviewFill['GK2026-WL-08'] = physicsPack.questions[7].answer;
    await setInputs(phReviewFill, 'p2-exam-root-WL');
    await click('#p2-exam-root-WL #p2ex-review-submit');
    await waitFor('window.__p209ExamPatch.activePaper() === "WL" && window.__p209ExamPatch.state().review.status === "passed"', 8000, '物理回炉通过');
    const phPass = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); const r = window.__p209ExamPatch.result(); return { status: st.review.status, attempts: st.review.attempts, nextDue: st.review.nextDue, auto: r.autoScore, wrongIds: st.review.wrongIds.length, wlCards: Array.from(document.querySelectorAll('[data-exam-status="WL"]')).map((el) => el.textContent), sxCards: Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent), body: document.getElementById('p2ex-body').textContent }; })()`);
    assert('物理回炉订正通过：下次 2027-01-03、原 34 分不变、物理卡显示已通过而数学卡仍 2027-01-02', phPass.status === 'passed' && phPass.attempts === 1 && phPass.nextDue === '2027-01-03' && phPass.auto === 34 && phPass.wrongIds === 0 && phPass.body.includes('回炉已通过') && phPass.wlCards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-03')) && phPass.sxCards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-02')), phPass);
    const passedRawWl = await evalJS(`localStorage.getItem(${JSON.stringify(PHYSICS_STORAGE_KEY)})`);

    await evalJS(`(() => {
      const KEY = ${JSON.stringify(PHYSICS_STORAGE_KEY)};
      const raw = JSON.parse(localStorage.getItem(KEY));
      raw.submitted = false;
      raw.answers = {};
      raw.selfEval = {};
      raw.review = { status: 'idle', attempts: 0, passedAt: null, nextDue: null, wrongIds: [], answers: {} };
      raw.timer = { startedAt: Date.now() - 4500 * 1000 - 2000, autoSubmitted: false };
      localStorage.setItem(KEY, JSON.stringify(raw));
      return true;
    })()`);
    await reloadAndWait();
    await waitFor('(() => { const raw = JSON.parse(localStorage.getItem(' + JSON.stringify(PHYSICS_STORAGE_KEY) + ') || "null"); return raw && raw.submitted === true && raw.timer && raw.timer.autoSubmitted === true; })()', 8000, '物理超时自动交卷');
    const phTimeout = await evalJS(`(() => { const raw = JSON.parse(localStorage.getItem(${JSON.stringify(PHYSICS_STORAGE_KEY)}) || 'null'); const mathRaw = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) || 'null'); return { submitted: raw && raw.submitted, autoSubmitted: raw && raw.timer ? raw.timer.autoSubmitted : false, review: raw && raw.review ? raw.review.status : '', wrong: raw && raw.review ? raw.review.wrongIds.length : -1, mathStillPassed: mathRaw && mathRaw.review && mathRaw.review.status === 'passed' && mathRaw.review.nextDue === '2027-01-02' }; })()`);
    assert('物理超过 75:00 自动交卷：空卷 submitted=true、autoSubmitted=true、10 题待回炉，数学存储不受影响', phTimeout.submitted === true && phTimeout.autoSubmitted === true && phTimeout.review === 'due' && phTimeout.wrong === 10 && phTimeout.mathStillPassed === true, phTimeout);
    await evalJS(`localStorage.setItem(${JSON.stringify(PHYSICS_STORAGE_KEY)}, ${JSON.stringify(passedRawWl)}); true`);
    await reloadAndWait();
    const phRestored = await evalJS(`(() => ({ wlCards: Array.from(document.querySelectorAll('[data-exam-status="WL"]')).map((el) => el.textContent), sxCards: Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent) }))()`);
    assert('物理超时测试后恢复已通过状态：物理/数学各自下次日期不串', phRestored.wlCards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-03')) && phRestored.sxCards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-02')), phRestored);

    await evalJS('localStorage.removeItem(' + JSON.stringify(CHEMISTRY_STORAGE_KEY) + '); true');
    await reloadAndWait();
    const beforeChem = await evalJS(`(() => ({
      active: window.__p209ExamPatch.activePaper(),
      hxCards: Array.from(document.querySelectorAll('[data-exam-status="HX"]')).map((el) => el.textContent),
      hxRootExists: !!document.getElementById('p2-exam-root-HX'),
      hxHidden: document.getElementById('p2-exam-root-HX').hidden,
      sxCards: Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent),
      wlCards: Array.from(document.querySelectorAll('[data-exam-status="WL"]')).map((el) => el.textContent)
    }))()`);
    assert('化学卷初始独立：默认仍回数学，化学两张卡显示未诊断且化学 root 隐藏，数学/物理状态不被改写', beforeChem.active === 'SX' && beforeChem.hxRootExists === true && beforeChem.hxHidden === true && beforeChem.hxCards.length === 2 && beforeChem.hxCards.every((text) => text.includes('尚未诊断') && text.includes('化学 19 题')) && beforeChem.wlCards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-03')) && beforeChem.sxCards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-02')), beforeChem);

    await click('#p2-ov-exam-slot [data-exam-open="HX"]');
    await waitFor('!document.getElementById("p2-exam-root-HX").hidden && document.querySelectorAll("#p2-exam-root-HX .p2ex-q").length === 19', 8000, '化学整卷弹层打开');
    const chemExamInfo = await evalJS(`(() => {
      const root = document.getElementById('p2-exam-root-HX');
      const pack = window.__p209ExamPatch.pack();
      const j = window.__p209ExamPatch.judgment();
      const mathRaw = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) || 'null');
      const wlRaw = JSON.parse(localStorage.getItem(${JSON.stringify(PHYSICS_STORAGE_KEY)}) || 'null');
      return {
        active: window.__p209ExamPatch.activePaper(),
        q: root.querySelectorAll('.p2ex-q').length,
        single: root.querySelectorAll('.p2ex-q[data-mode="single-exact"]').length,
        multi: root.querySelectorAll('.p2ex-q[data-mode="multi-partial-v1"]').length,
        fill: root.querySelectorAll('.p2ex-q[data-mode="fill-normalized"]').length,
        self: root.querySelectorAll('.p2ex-q[data-mode="self-eval"]').length,
        timerText: root.querySelector('#p2ex-timer') ? root.querySelector('#p2ex-timer').textContent : '',
        timer: window.__p209ExamPatch.timer(),
        pack: { questionCount: pack.questionCount, totalScore: pack.totalScore, objectiveCount: pack.objectiveCount, objectiveScore: pack.objectiveScore, subjectiveCount: pack.subjectiveCount, subjectiveScore: pack.subjectiveScore, timeLimitSeconds: pack.timeLimitSeconds, formulaCount: pack.formulaCount, formulaMissing: pack.formulaMissing, methodCardCount: pack.methodCardCount, paperId: pack.paperId, storageKey: pack.storageKey },
        judgment: { count: j.count, typeCount: j.typeCount, compositeCount: j.compositeCount, linkedCompositeQuestions: j.linkedCompositeQuestions, modelCount: j.modelCount, reviewStatus: j.reviewStatus, ids: j.ids },
        answersShownBeforeSubmit: root.querySelectorAll('.p2ex-answer').length,
        judgmentCardsBeforeSubmit: root.querySelectorAll('.p2ex-judgment').length,
        figures: root.querySelectorAll('.p2ex-figure').length,
        imgs: root.querySelectorAll('.p2ex-figure-img').length,
        imgsDataUri: Array.from(root.querySelectorAll('.p2ex-figure-img')).filter((el) => el.getAttribute('src').startsWith('data:image/jpeg;base64,')).length,
        figcaps: root.querySelectorAll('.p2ex-figcap').length,
        figureCounts: Array.from({ length: 19 }, (_, i) => root.querySelectorAll('.p2ex-q[data-qid="GK2026-HX-' + String(i + 1).padStart(2, '0') + '"] .p2ex-figure-img').length).join(','),
        captions: Array.from(root.querySelectorAll('.p2ex-figcap')).map((el) => el.textContent),
        q4OptionTexts: Array.from(root.querySelectorAll('.p2ex-q[data-qid="GK2026-HX-04"] .p2ex-opts label span')).map((el) => el.textContent.trim()),
        q13OptionTexts: Array.from(root.querySelectorAll('.p2ex-q[data-qid="GK2026-HX-13"] .p2ex-opts label span')).map((el) => el.textContent.trim()),
        title: root.querySelector('#p2ex-title') ? root.querySelector('#p2ex-title').textContent : '',
        slotHx: Array.from(document.querySelectorAll('[data-exam-status="HX"]')).map((el) => el.textContent),
        mathPassed: mathRaw && mathRaw.submitted === true && mathRaw.review && mathRaw.review.status === 'passed' && mathRaw.review.nextDue === '2027-01-02',
        wlPassed: wlRaw && wlRaw.submitted === true && wlRaw.review && wlRaw.review.status === 'passed' && wlRaw.review.nextDue === '2027-01-03'
      };
    })()`);
    assert('一键进入化学 19 题整卷：15 单选 / 4 自评 / 0 多选 / 0 填空，活动卷切到 HX', chemExamInfo.active === 'HX' && chemExamInfo.q === 19 && chemExamInfo.single === 15 && chemExamInfo.multi === 0 && chemExamInfo.fill === 0 && chemExamInfo.self === 4 && chemExamInfo.title.includes('化学 19 题整卷'), chemExamInfo);
    assert('化学包展示契约：19 题 / 100 分 / 客观 45 / 主观 55 / 75 分钟 / 19 张方法卡 / 16 项数据闸门 / 独立 -HX 键', chemExamInfo.pack.questionCount === 19 && chemExamInfo.pack.totalScore === 100 && chemExamInfo.pack.objectiveCount === 15 && chemExamInfo.pack.objectiveScore === 45 && chemExamInfo.pack.subjectiveCount === 4 && chemExamInfo.pack.subjectiveScore === 55 && chemExamInfo.pack.timeLimitSeconds === 4500 && chemExamInfo.pack.methodCardCount === 19 && chemExamInfo.pack.paperId === 'HX' && chemExamInfo.pack.storageKey === CHEMISTRY_STORAGE_KEY && chemExamInfo.pack.formulaMissing === 0 && chemExamInfo.pack.formulaCount > 20, chemExamInfo.pack);
    assert('化学作答页 14 题图依赖 / 19 张官方原卷图全部内嵌渲染，Q4/Q13 表格图与 Q17/Q19 多图齐全', chemExamInfo.figures === 14 && chemExamInfo.imgs === 19 && chemExamInfo.imgsDataUri === 19 && chemExamInfo.figcaps === 19 && chemExamInfo.figureCounts === '0,0,0,1,0,1,2,0,1,1,1,2,1,1,1,1,3,1,2', chemExamInfo.figureCounts);
    assert('化学题干/选项清洗：Q4/Q13 选项纯字母且无「见图」注记，19 条题注含 Q4 实验表格与图 2', chemExamInfo.q4OptionTexts.join('|') === 'A. A|B. B|C. C|D. D' && chemExamInfo.q13OptionTexts.join('|') === 'A. A|B. B|C. C|D. D' && chemExamInfo.captions.every((text) => !text.includes('见图') && text.includes('官方原卷图')) && chemExamInfo.captions.some((text) => text.includes('实验表格（A—D 四项）')) && chemExamInfo.captions.some((text) => text.includes('图 2（反应历程能量变化）')), chemExamInfo.q4OptionTexts.join('|') + ' :: ' + chemExamInfo.q13OptionTexts.join('|'));
    assert('化学判断 API 挂载 19 真题卡 + 5 题型卡 + 8 复合卡（8 题挂复合）+ 19 题目模型卡、全草案', chemExamInfo.judgment.count === 19 && chemExamInfo.judgment.typeCount === 5 && chemExamInfo.judgment.compositeCount === 8 && chemExamInfo.judgment.linkedCompositeQuestions === 8 && chemExamInfo.judgment.modelCount === 19 && chemExamInfo.judgment.reviewStatus === 'draft' && chemExamInfo.judgment.ids.length === 19 && chemExamInfo.judgment.ids[0] === 'GK2026-HX-01' && chemExamInfo.judgment.ids[18] === 'GK2026-HX-19', chemExamInfo.judgment);
    assert('化学首次打开启动 75:00 倒计时，作答前不泄露答案/判断卡，数学与物理存储不被改写', chemExamInfo.timer.startedAt > 0 && chemExamInfo.timer.remainingSeconds >= 4480 && chemExamInfo.timer.remainingSeconds <= 4500 && /^剩余 (75:00|74:\d\d)$/.test(chemExamInfo.timerText) && chemExamInfo.answersShownBeforeSubmit === 0 && chemExamInfo.judgmentCardsBeforeSubmit === 0 && chemExamInfo.slotHx.every((text) => text.includes('尚未诊断') || text.includes('进行中') || text.includes('答题中')) && chemExamInfo.mathPassed === true && chemExamInfo.wlPassed === true, { timerText: chemExamInfo.timerText, timer: chemExamInfo.timer, slotHx: chemExamInfo.slotHx });
    await screenshot('13-chemistry-exam.png');

    const chAnswers = {};
    for (const q of chemistryPack.questions) {
      if (q.scoringMode === 'self-eval') chAnswers[q.id] = '自评：第' + q.n + '题写出关键步骤与结果要点。';
      else if (q.id === 'GK2026-HX-01') chAnswers[q.id] = chWrong;
      else if (q.id === 'GK2026-HX-15') chAnswers[q.id] = '';
      else chAnswers[q.id] = q.answer;
    }
    await setInputs(chAnswers, 'p2-exam-root-HX');
    const chDraftInfo = await evalJS(`(() => {
      const st = window.__p209ExamPatch.state();
      const raw = JSON.parse(localStorage.getItem(${JSON.stringify(CHEMISTRY_STORAGE_KEY)}) || 'null');
      const mathRaw = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) || 'null');
      const wlRaw = JSON.parse(localStorage.getItem(${JSON.stringify(PHYSICS_STORAGE_KEY)}) || 'null');
      return {
        submitted: st.submitted,
        q1: st.answers['GK2026-HX-01'],
        q15: st.answers['GK2026-HX-15'],
        q16: st.answers['GK2026-HX-16'],
        storedQ1: raw && raw.answers ? raw.answers['GK2026-HX-01'] : null,
        storedQ16: raw && raw.answers ? raw.answers['GK2026-HX-16'] : null,
        mathPassed: mathRaw && mathRaw.review && mathRaw.review.status === 'passed' && mathRaw.review.nextDue === '2027-01-02',
        wlPassed: wlRaw && wlRaw.review && wlRaw.review.status === 'passed' && wlRaw.review.nextDue === '2027-01-03'
      };
    })()`);
    assert('化学作答自动保存到独立 -HX 键，数学与物理键原样不被串写', chDraftInfo.submitted === false && chDraftInfo.q1 === chWrong && !chDraftInfo.q15 && chDraftInfo.q16.includes('第16题') && chDraftInfo.storedQ1 === chWrong && chDraftInfo.storedQ16 === chDraftInfo.q16 && chDraftInfo.mathPassed === true && chDraftInfo.wlPassed === true, chDraftInfo);

    await click('#p2-exam-root-HX #p2ex-submit');
    await waitFor('!!document.querySelector("#p2-exam-root-HX #p2ex-result-summary")', 8000, '化学判分结果出现');
    const chResult = await evalJS(`(() => {
      const root = document.getElementById('p2-exam-root-HX');
      const st = window.__p209ExamPatch.state();
      const r = window.__p209ExamPatch.result();
      return {
        auto: r.autoScore,
        max: r.objectiveMax,
        correct: r.correctCount,
        objectiveCount: r.objectiveCount,
        wrong: r.wrongIds.length,
        partial: r.partialIds.length,
        blank: r.blankIds.length,
        review: r.reviewIds.length,
        subjectiveMax: r.subjectiveMax,
        submitted: st.submitted,
        reviewStatus: st.review.status,
        reviewWrong: st.review.wrongIds.length,
        summary: root.querySelector('#p2ex-result-summary') ? root.querySelector('#p2ex-result-summary').textContent : '',
        answersShown: root.querySelectorAll('.p2ex-answer').length,
        editableInputs: root.querySelectorAll('[data-input-qid]').length,
        editableTexts: root.querySelectorAll('.p2ex-fill, .p2ex-text').length,
        solutionMath: root.querySelectorAll('.p2ex-answer math').length,
        rubricBoxes: root.querySelectorAll('.p2ex-rubric-box').length,
        selfScores: root.querySelectorAll('[data-selfscore]').length,
        methodCards: root.querySelectorAll('.p2ex-method').length,
        figures: root.querySelectorAll('.p2ex-figure').length,
        imgs: root.querySelectorAll('.p2ex-figure-img').length,
        figcaps: root.querySelectorAll('.p2ex-figcap').length,
        judgmentCards: root.querySelectorAll('.p2ex-judgment').length,
        judgmentOpen: root.querySelectorAll('.p2ex-judgment[open]').length,
        judgmentDraft: root.querySelectorAll('.p2ex-judgment[data-judgment-status="draft"]').length,
        judgmentModels: root.querySelectorAll('.p2ex-jmodel').length,
        judgmentTypes: root.querySelectorAll('.p2ex-judgment-type').length,
        judgmentCompositeSections: root.querySelectorAll('.p2ex-judgment-comp').length,
        judgmentCompositeCards: root.querySelectorAll('.p2ex-jcomp').length,
        judgmentSingleNotes: root.querySelectorAll('.p2ex-judgment-single').length,
        timerShown: !!root.querySelector('#p2ex-timer'),
        stored: !!localStorage.getItem(${JSON.stringify(CHEMISTRY_STORAGE_KEY)})
      };
    })()`);
    assert('化学交卷判分：客观 39/45、全对 13/15、错 1（Q1）+ 未答 1（Q15）、回炉 2 题', chResult.auto === 39 && chResult.max === 45 && chResult.correct === 13 && chResult.objectiveCount === 15 && chResult.wrong === 1 && chResult.partial === 0 && chResult.blank === 1 && chResult.review === 2 && chResult.subjectiveMax === 55, chResult);
    assert('化学交卷后状态进入 due、落盘独立键、倒计时停止，结果页摘要按化学口径显示', chResult.submitted === true && chResult.reviewStatus === 'due' && chResult.reviewWrong === 2 && chResult.stored === true && chResult.timerShown === false && chResult.summary.includes('客观得分 39 / 45') && chResult.summary.includes('全对 13 / 15') && chResult.summary.includes('错题 1 · 部分 0 · 未答 1') && chResult.summary.includes('主观 4 题只自评（满分 55）'), chResult.summary);
    assert('化学结果页 19 题解析 + 23 条自评细则 + 4 个自评框 + 19 张方法卡，不再有输入框', chResult.answersShown === 19 && chResult.editableInputs === 0 && chResult.editableTexts === 0 && chResult.rubricBoxes === 23 && chResult.selfScores === 4 && chResult.methodCards === 19 && chResult.solutionMath > 0, { answersShown: chResult.answersShown, rubricBoxes: chResult.rubricBoxes, selfScores: chResult.selfScores, methodCards: chResult.methodCards, solutionMath: chResult.solutionMath });
    assert('化学结果页保留 14 题 19 张官方原卷图与 19 条图名题注', chResult.figures === 14 && chResult.imgs === 19 && chResult.figcaps === 19, { figures: chResult.figures, imgs: chResult.imgs, figcaps: chResult.figcaps });
    assert('化学结果页 19 题均挂四层判断卡：默认折叠、全草案标注、19 模型 + 19 题型段 + 8 复合段 + 11 单点提示', chResult.judgmentCards === 19 && chResult.judgmentOpen === 0 && chResult.judgmentDraft === 19 && chResult.judgmentModels === 19 && chResult.judgmentTypes === 19 && chResult.judgmentCompositeSections === 8 && chResult.judgmentCompositeCards === 8 && chResult.judgmentSingleNotes === 11, chResult);
    await screenshot('14-chemistry-result.png');

    const chJudgmentQ5 = await evalJS(`(() => {
      const root = document.getElementById('p2-exam-root-HX');
      const el = root.querySelector('.p2ex-judgment[data-judgment-qid="GK2026-HX-05"]');
      if (!el) return null;
      el.querySelector('summary').click();
      el.scrollIntoView({ block: 'center' });
      const q = el.querySelector('.p2ex-judgment-q');
      const type = el.querySelector('.p2ex-judgment-type');
      const model = el.querySelector('.p2ex-jmodel');
      const comp = el.querySelector('.p2ex-jcomp');
      const text = el.textContent;
      return {
        open: el.open,
        modelId: model ? model.getAttribute('data-model-card') : '',
        modelName: model && model.querySelector('b') ? model.querySelector('b').textContent : '',
        modelLines: model ? model.querySelectorAll('.p2ex-jline').length : 0,
        modelChainRows: model ? model.querySelectorAll('.p2ex-jchain-row').length : 0,
        qLines: q ? q.querySelectorAll('.p2ex-jline').length : 0,
        qChoices: q ? q.querySelectorAll('li').length : 0,
        qOkChoices: q ? q.querySelectorAll('li.is-ok').length : 0,
        qNoChoices: q ? q.querySelectorAll('li.is-no').length : 0,
        qChainRows: q ? q.querySelectorAll('.p2ex-jchain-row').length : 0,
        typeName: type && type.querySelector('b') ? type.querySelector('b').textContent : '',
        typeLines: type ? type.querySelectorAll('.p2ex-jline').length : 0,
        compositeCount: el.getAttribute('data-composite-count'),
        compId: comp ? comp.getAttribute('data-composite-id') : '',
        compHead: comp ? comp.querySelector('.p2ex-jcomp-head').textContent : '',
        compMeta: comp ? comp.querySelector('.p2ex-jcomp-meta').textContent : '',
        compLines: comp ? comp.querySelectorAll('.p2ex-jline').length : 0,
        compChainRows: comp ? comp.querySelectorAll('.p2ex-jchain-row').length : 0,
        draftLabel: text.includes('规则草案 · 未审定')
      };
    })()`);
    assert('展开化学 Q5 四层判断卡：模型 MD-HX-05（元素推断·位构性）+ 真题三句/五工具 + 题型段 + 复合 CP-HX-01', chJudgmentQ5 && chJudgmentQ5.open && chJudgmentQ5.modelId === 'MD-HX-05' && chJudgmentQ5.modelName.includes('元素推断') && chJudgmentQ5.modelLines === 3 && chJudgmentQ5.modelChainRows === 6 && chJudgmentQ5.qLines === 3 && chJudgmentQ5.qChoices === 4 && chJudgmentQ5.qOkChoices === 1 && chJudgmentQ5.qNoChoices === 3 && chJudgmentQ5.qChainRows >= 5 && chJudgmentQ5.typeName.includes('题型判断') && chJudgmentQ5.typeLines === 3 && chJudgmentQ5.compositeCount === '1' && chJudgmentQ5.compId === 'CP-HX-01' && chJudgmentQ5.compHead.includes('元素推断') && chJudgmentQ5.compMeta.includes('组件：') && chJudgmentQ5.compMeta.includes('接口：') && chJudgmentQ5.compLines === 3 && chJudgmentQ5.compChainRows >= 2 && chJudgmentQ5.draftLabel, chJudgmentQ5);
    await screenshot('15-chemistry-judgment-q5.png');
    const chJudgmentQ1 = await evalJS(`(() => {
      const root = document.getElementById('p2-exam-root-HX');
      const el = root.querySelector('.p2ex-judgment[data-judgment-qid="GK2026-HX-01"]');
      if (!el) return null;
      const model = el.querySelector('.p2ex-jmodel');
      const single = el.querySelector('.p2ex-judgment-single');
      return { modelId: model ? model.getAttribute('data-model-card') : '', compositeCount: el.getAttribute('data-composite-count'), compSections: el.querySelectorAll('.p2ex-judgment-comp').length, typeSections: el.querySelectorAll('.p2ex-judgment-type').length, singleNote: !!single && single.textContent.includes('未挂复合考法卡') };
    })()`);
    assert('化学单点题 Q1：模型 MD-HX-01 + 1 题型段 + 0 复合段 + 单点提示', chJudgmentQ1 && chJudgmentQ1.modelId === 'MD-HX-01' && chJudgmentQ1.compositeCount === '0' && chJudgmentQ1.compSections === 0 && chJudgmentQ1.typeSections === 1 && chJudgmentQ1.singleNote === true, chJudgmentQ1);

    await reloadAndWait();
    const chAfterReload = await evalJS(`(() => {
      const active = window.__p209ExamPatch.activePaper();
      const hxCards = Array.from(document.querySelectorAll('[data-exam-status="HX"]')).map((el) => el.textContent);
      const sxCards = Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent);
      const wlCards = Array.from(document.querySelectorAll('[data-exam-status="WL"]')).map((el) => el.textContent);
      const hxRaw = JSON.parse(localStorage.getItem(${JSON.stringify(CHEMISTRY_STORAGE_KEY)}) || 'null');
      return { active, hxCards, sxCards, wlCards, hxSubmitted: hxRaw && hxRaw.submitted, hxWrong: hxRaw && hxRaw.review ? hxRaw.review.wrongIds.length : -1 };
    })()`);
    assert('刷新后三卷状态各自独立恢复：默认活动数学，化学卡显示已判分/待回炉 2 题，数学/物理日期不串', chAfterReload.active === 'SX' && chAfterReload.hxCards.length === 2 && chAfterReload.hxCards.every((text) => text.includes('已判分') && text.includes('待回炉 2 题')) && chAfterReload.sxCards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-02')) && chAfterReload.wlCards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-03')) && chAfterReload.hxSubmitted === true && chAfterReload.hxWrong === 2, chAfterReload);
    await evalJS('window.__p209ExamPatch.openPaper("HX"); true');
    await waitFor('!!document.querySelector("#p2-exam-root-HX #p2ex-result-summary")', 8000, '化学刷新后结果页恢复');
    const chReloadedResult = await evalJS(`(() => { const root = document.getElementById('p2-exam-root-HX'); const r = window.__p209ExamPatch.result(); return { active: window.__p209ExamPatch.activePaper(), auto: r.autoScore, cards: root.querySelectorAll('.p2ex-judgment').length, open: root.querySelectorAll('.p2ex-judgment[open]').length, draft: root.querySelectorAll('.p2ex-judgment[data-judgment-status="draft"]').length, models: root.querySelectorAll('.p2ex-jmodel').length, types: root.querySelectorAll('.p2ex-judgment-type').length, comps: root.querySelectorAll('.p2ex-judgment-comp').length, selfScores: root.querySelectorAll('[data-selfscore]').length, rubricBoxes: root.querySelectorAll('.p2ex-rubric-box').length, reviewBtn: root.querySelector('#p2ex-open-review') ? root.querySelector('#p2ex-open-review').textContent : '' }; })()`);
    assert('化学刷新恢复结果页：39 分、19 张判断卡默认折叠/草案、19 模型 + 19 题型 + 8 复合、4 自评框 + 23 细则、回炉按钮 2 题', chReloadedResult.active === 'HX' && chReloadedResult.auto === 39 && chReloadedResult.cards === 19 && chReloadedResult.open === 0 && chReloadedResult.draft === 19 && chReloadedResult.models === 19 && chReloadedResult.types === 19 && chReloadedResult.comps === 8 && chReloadedResult.selfScores === 4 && chReloadedResult.rubricBoxes === 23 && chReloadedResult.reviewBtn.includes('回炉错题（2 题）'), chReloadedResult);
    await click('#p2-exam-root-HX #p2ex-open-review');
    await waitFor('document.querySelectorAll("#p2-exam-root-HX .p2ex-q").length === 2', 8000, '化学回炉 2 题打开');
    const chReviewFill = {};
    chReviewFill['GK2026-HX-01'] = chemistryPack.questions[0].answer;
    chReviewFill['GK2026-HX-15'] = chemistryPack.questions[14].answer;
    await setInputs(chReviewFill, 'p2-exam-root-HX');
    await click('#p2-exam-root-HX #p2ex-review-submit');
    await waitFor('window.__p209ExamPatch.activePaper() === "HX" && window.__p209ExamPatch.state().review.status === "passed"', 8000, '化学回炉通过');
    const chPass = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); const r = window.__p209ExamPatch.result(); return { status: st.review.status, attempts: st.review.attempts, nextDue: st.review.nextDue, auto: r.autoScore, wrongIds: st.review.wrongIds.length, hxCards: Array.from(document.querySelectorAll('[data-exam-status="HX"]')).map((el) => el.textContent), sxCards: Array.from(document.querySelectorAll('[data-exam-status="SX"]')).map((el) => el.textContent), wlCards: Array.from(document.querySelectorAll('[data-exam-status="WL"]')).map((el) => el.textContent), body: document.getElementById('p2ex-body').textContent }; })()`);
    assert('化学回炉订正通过：下次按化学包日期、原 39 分不变、三卷状态互不串写', chPass.status === 'passed' && chPass.attempts === 1 && chPass.nextDue === chemistryPack.reviewNextDueAfterPass && chPass.auto === 39 && chPass.wrongIds === 0 && chPass.body.includes('回炉已通过') && chPass.hxCards.every((text) => text.includes('已通过回炉') && text.includes(chemistryPack.reviewNextDueAfterPass)) && chPass.sxCards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-02')) && chPass.wlCards.every((text) => text.includes('已通过回炉') && text.includes('2027-01-03')), chPass);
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

  const formalHashesAfter = hashFormal();
  assert('正式工程源码与产物在验收期间未被误改', JSON.stringify(formalHashesBefore) === JSON.stringify(formalHashesAfter));

  const passed = assertions.filter((item) => item.ok).length;
  const evidence = {
    schema: 'p209-v2split-exam-evidence/v1',
    generatedAt: new Date().toISOString(),
    startedAt,
    examVersion: EXAM_VERSION,
    source: {
      pack: pack.source,
      questionsSha256: pack.questionsSha256,
      sourceHtmlSha256: pack.sourceHashes.sourceHtmlSha256,
      methodSha256: pack.methodSha256,
      physicsPack: physicsPack.source,
      physicsQuestionsSha256: physicsPack.questionsSha256,
      physicsSourceHashes: physicsPack.sourceHashes
    },
    sandbox: {
      path: '回执/P-209/隔离试跑/验收沙箱',
      indexSha256: shaFinal,
      bytes: fs.statSync(path.join(SANDBOX, 'index.html')).size,
      reportExamPatch: rep1.examPatch
    },
    build: { checks: buildFinal.checks, checkCount: Object.keys(buildFinal.checks).length, deterministic: sha1 === sha2, formalIndexMatchesBuild: sha1 === sha256File(path.join(HERE, 'index.html')), judgment: formalReport.judgment, physicsJudgment: formalReport.physicsJudgment, examPatchVersion: formalReport.examPatch.version, paperCount: formalReport.examPatch.paperCount },
    knockouts,
    runtime: {
      steps: ['初始化', '总览卡', '今日卡', '数学整卷 19 题', '作答自动保存', '刷新恢复并回填控件', '数学作答判分 50/73', '结果页无输入框', '数学四层判断逻辑卡 19+19+10 默认折叠与草案标注', '展开数学 Q1 模型/真题/题型/单点提示', '展开数学 Q3 模型/复合判断', '数学主观自评', '刷新恢复', '数学回炉首轮失败保留草稿', '失败刷新恢复草稿', '数学订正通过', '二次刷新', '数学超时自动交卷', '恢复数学已通过状态', '物理整卷入口 15 题与 75:00', '物理 11 题 12 张原卷图与图注', '物理作答自动保存 -WL 独立键', '物理交卷判分 34/40', '物理结果页 17 自评条与 15 四层判断卡', '展开物理 Q4 模型/真题/题型/复合 CP-WL-01', '物理单点题 Q11 提示', '物理主观自评', '刷新后两卷独立恢复', '物理回炉 2 题订正通过', '物理超时自动交卷', '恢复物理已通过状态'],
      screenshots: shots,
      pageErrors,
      consoleErrors
    },
    assertions: { total: assertions.length, passed, failed, items: assertions },
    passed: failed === 0
  };
  fs.writeFileSync(path.join(EVIDENCE_DIR, 'runtime-evidence.json'), JSON.stringify(evidence, null, 2) + '\n', 'utf8');
  if (failed) {
    console.error('FAILED assertions=' + failed + ' / ' + assertions.length);
    process.exit(1);
  }
  console.log('P209_V2SPLIT_EXAM_PASS ' + passed + '/' + assertions.length);
  console.log('sandbox index sha256=' + shaFinal + ' bytes=' + fs.statSync(path.join(SANDBOX, 'index.html')).size);
  console.log('formal index sha256=' + sha256File(path.join(HERE, 'index.html')));
}

main().catch((error) => {
  console.error('FATAL ' + ((error && error.stack) || error));
  process.exit(1);
});
