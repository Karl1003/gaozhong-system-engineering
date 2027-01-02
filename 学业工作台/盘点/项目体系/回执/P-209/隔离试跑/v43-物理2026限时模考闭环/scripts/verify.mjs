// v43 · 2026 湖北物理 HB-005 整卷限时模考 + 回炉复测闭环 · verify.mjs（子智能体 C 验收草案）
// 契约：隔离试跑/v43-物理2026限时模考闭环/SPEC.md §8
// 用法：node verify.mjs [PKG_DIR] [--dry]
//   默认 PKG_DIR = path.resolve(HERE, '..')（最终复制到 隔离试跑/v43.../scripts/ 下运行）
//   --dry：跳过全部静态断言与 build 复跑，仅用 Edge CDP 对 PKG_DIR/index.html 做启动—采集—截图干跑；
//          干跑产物只写本草案目录 reports-dry/，不写 PKG_DIR（用于对 v42 旧包验证驱动代码）。
// 纪律：只读 DOM / 属性 / localStorage / document.title；不读页面内部 JS 变量；不联网；不跑 git。

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DRAFT_ROOT = path.resolve(HERE, '..');
const argv = process.argv.slice(2);
const DRY = argv.includes('--dry');
const positional = argv.filter((a) => !a.startsWith('--'));
const PKG_DIR = path.resolve(positional[0] || DRAFT_ROOT);

// ---------- 常量（全部来自 SPEC §1/§2/§5/§7/§8，不得擅改） ----------
const VERSION = 'v43-wuli2026-exam-v1';
const STORAGE_KEY = 'p209-v43-wuli2026-exam-v1';
const BASE_DATE = '2027-01-02';
const EXAM_ID = 'HB-005-2026-wuli';
const DURATION_MIN = 75;
const DURATION_MS = 4500000;
const EXPECT_SCORES = [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 8, 9, 9, 16, 18];
const EXPECT_KINDS = ['single', 'single', 'single', 'single', 'single', 'single', 'single', 'multi', 'multi', 'multi', 'subj', 'subj', 'subj', 'subj', 'subj'];
const SINGLE_ANSWERS = ['D', 'C', 'B', 'C', 'C', 'B', 'B'];
const MULTI_ANSWERS = ['AC', 'BD', 'AD'];
const ANSWER_KEY = 'D,C,B,C,C,B,B | AC,BD,AD';
const SCORE_TOTAL = 100;
const OBJECTIVE_SCORE = 40;
const SUBJECTIVE_SCORE = 60;
const FIGURE_TOTAL_REFS = 12;
const FIGURE_FILE_COUNT = 12; // 勘误（2027-01-02 主对话）：11 题带图，Q11 两文件，故文件=12、引用=12
const FIGURE_QUESTION_COUNT = 11;
const FIGURE_BYTES_TOTAL = 1580275;
const FIGNOTE_TOTAL = 9;
const REASON_CODES = ['reading', 'concept', 'calc', 'method', 'careless', 'time'];
const OLD_WORDS = ['2026 湖北生物', 'v41-', 'HB-006', 'HB-002', 'v42-', '150 分钟', 'C,D,A,D,C,A,D,D,B', '文语文'];
const ENTRY_PHRASES = [
  ['7 单选（勘误：非 9 单选）', '7 单选'],
  ['3 多选', '3 多选'],
  ['5 非选择', '5 非选择'],
  ['100 分', '100 分'],
  ['75 分钟', '75 分钟'],
  ['多选部分分规则', '选对不全'],
  ['多选 2 分', '2 分'],
  ['非选择整题自评', '整题自评'],
  ['只写本地', '只写本地'],
  ['不写 P-204', 'P-204'],
  ['不等同官方掌握结论', '官方掌握'],
  ['非选择题不进复测', '非选择题不进复测'],
];

// §5 图清单：题 -> 文件（Q11 两个文件，顺序固定）
const FIGURE_MAP = {
  4: ['doc-0004.png'],
  5: ['doc-0011.png'],
  7: ['doc-0032.png'],
  8: ['doc-0042.png'],
  9: ['doc-0047.png'],
  10: ['doc-0051.png'],
  11: ['doc-0061.png', 'doc-0073.png'],
  12: ['doc-0076.png'],
  13: ['doc-0089.png'],
  14: ['doc-0101.png'],
  15: ['doc-0104.png'],
};
const IMAGE_PINS = [
  { file: 'doc-0004.png', bytes: 22050, sha16: 'dd66cc5b92588740' },
  { file: 'doc-0011.png', bytes: 69500, sha16: '0380d6f36e77baa2' },
  { file: 'doc-0032.png', bytes: 15565, sha16: '87a55fed524713df' },
  { file: 'doc-0042.png', bytes: 23468, sha16: '26c035661fb2540c' },
  { file: 'doc-0047.png', bytes: 100130, sha16: 'de0d8764b3ccab2d' },
  { file: 'doc-0051.png', bytes: 48609, sha16: 'd418171508dbded5' },
  { file: 'doc-0061.png', bytes: 259753, sha16: 'f31e1dac98a032d3' },
  { file: 'doc-0073.png', bytes: 530275, sha16: 'fd3c719cf04bdfb5' },
  { file: 'doc-0076.png', bytes: 147794, sha16: '334586d19aeb6bf0' },
  { file: 'doc-0089.png', bytes: 200807, sha16: '5e1f3d38a2b841b2' },
  { file: 'doc-0101.png', bytes: 132317, sha16: 'ec83a76f67f77ee1' },
  { file: 'doc-0104.png', bytes: 30007, sha16: 'df70b56f6aafb2b6' },
];

const PINS = {
  bank: { bytes: 41033, sha256: '53ef3eb00ce2727644d21c9751a73bee563d34bbc886af7af5b0d0d1b5ad0903' },
  md: { bytes: 34517, sha256: '1d594311748dda8c2db402f5f52cf494d50a4d662dee6aa5d1031fe118a7889b' },
  katex: { bytes: 275414, sha256: 'e6bfe5deebd4c7ccd272055bab63bd3ab2c73b907b6e6a22d352740a81381fd4' },
};

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s == null ? '' : s).replace(/\s+/g, '');
const basename = (p) => String(p || '').split(/[\\/]/).pop();

function findRepoRoot(start) {
  let d = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(d, '学业工作台', 'content', 'quiz', 'banks', 'gk2026-hb-WL.json'))) return d;
    const parent = path.dirname(d);
    if (parent === d) return null;
    d = parent;
  }
}
const REPO = findRepoRoot(HERE);
if (!REPO) throw new Error('向上找不到仓库根（缺 学业工作台/content/quiz/banks/gk2026-hb-WL.json），HERE=' + HERE);

const SRC_BANK = path.join(REPO, '学业工作台', 'content', 'quiz', 'banks', 'gk2026-hb-WL.json');
const SRC_MD = path.join(REPO, '数据收集', '题库与真题', '真题Markdown库-2026-12-20', 'papers', 'HB', 'HB-005_2026年高考湖北卷物理高考真题试卷含详解.md');
const SRC_KATEX = path.join(REPO, '学业工作台', '应用', 'vendor', 'katex', 'katex.min.js');
const SRC_IMG_DIR = path.join(REPO, '数据收集', '题库与真题', '真题Markdown库-2026-12-20', 'images', 'HB-005');

const BUILD = path.join(HERE, 'build.mjs');
const INDEX = path.join(PKG_DIR, 'index.html');
const DATA = path.join(PKG_DIR, 'data', 'exam-model-v1.json');
const BUILD_REPORT = path.join(PKG_DIR, 'reports', 'build-report.json');
const ASSETS_DIR = path.join(PKG_DIR, 'assets');
const SCREEN_DIR = DRY ? path.join(DRAFT_ROOT, 'reports-dry') : path.join(PKG_DIR, 'reports');
const REPORT = DRY ? path.join(DRAFT_ROOT, 'reports-dry', 'dry-report.json') : path.join(PKG_DIR, 'reports', 'verify-report.json');
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const INDEX_URL = pathToFileURL(INDEX).href;

// ---------- 断言收集（v42 骨架：收集 + 首条失败即抛，报告仍写 items） ----------
const assertions = [];
function assert(name, cond, observed) {
  const ok = !!cond;
  assertions.push({ name, ok, observed: observed === undefined ? null : observed });
  if (!ok) throw new Error(`断言失败：${name} observed=${JSON.stringify(observed)}`);
}
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

// ---------- 通用文本/HTML 工具 ----------
function textOf(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map(textOf).join('\n');
  if (typeof v === 'object') {
    if (typeof v.text === 'string') return v.text;
    if (Array.isArray(v.blocks)) return textOf(v.blocks);
    if (Array.isArray(v.children)) return textOf(v.children);
    return '';
  }
  return String(v);
}
function parseScore(v) {
  if (typeof v === 'number') return v;
  const m = String(v == null ? '' : v).match(/\d+/);
  return m ? parseInt(m[0], 10) : NaN;
}
function scanTags(html, tag) {
  const re = new RegExp('<' + tag + '\\b([^>]*)>', 'gi');
  const out = [];
  let m;
  while ((m = re.exec(html))) out.push(parseAttrs(m[1]));
  return out;
}
function scanAllTags(html) {
  const out = [];
  const re = /<([a-zA-Z][\w:-]*)\b([^>]*)>/gi;
  let m;
  while ((m = re.exec(html))) out.push({ tag: m[1].toLowerCase(), attrs: parseAttrs(m[2]) });
  return out;
}
function parseAttrs(s) {
  const o = {};
  const re = /([\w:-]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+)))?/gi;
  let m;
  while ((m = re.exec(s))) o[m[1].toLowerCase()] = m[3] != null ? m[3] : (m[4] != null ? m[4] : (m[5] != null ? m[5] : ''));
  return o;
}
const hasHidden = (t) => !!t && Object.prototype.hasOwnProperty.call(t.attrs || {}, 'hidden');
function stripNonVisible(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<annotation\b[\s\S]*?<\/annotation>/gi, '')
    .replace(/\saria-label="[^"]*"/gi, '');
}
function deepFindKey(obj, re, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 8) return null;
  if (Array.isArray(obj)) {
    for (const it of obj) {
      const f = deepFindKey(it, re, depth + 1);
      if (f) return f;
    }
    return null;
  }
  for (const k of Object.keys(obj)) {
    if (re.test(k)) return { path: k, value: obj[k] };
    const f = deepFindKey(obj[k], re, depth + 1);
    if (f) return f;
  }
  return null;
}

// ---------- CDP 驱动（继承 v42：随机端口=0、无头、1280×980、file://） ----------
class CDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    this.onEvent = null;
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
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v43-cdp-'));
  const proc = spawn(EDGE, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', '--window-size=1280,980', `--user-data-dir=${userDir}`, 'about:blank',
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

// ---------- 静态断言（SPEC §8 静态断言逐条；建议 70—100+，本草案实际 110+） ----------
function staticChecks() {
  const requiredFiles = [['build.mjs', BUILD], ['index.html', INDEX], ['exam-model', DATA], ['build-report', BUILD_REPORT], ['题库', SRC_BANK], ['源 MD', SRC_MD], ['KaTeX', SRC_KATEX]];
  const missingFiles = requiredFiles.filter(([, p]) => !fs.existsSync(p)).map(([label, p]) => ({ label, p }));
  assert('前置文件全部存在（build/index/model/report/题库/MD/KaTeX）', missingFiles.length === 0, missingFiles);

  // 两次 build 同哈希（确定性）
  const run1 = spawnSync(process.execPath, [BUILD], { encoding: 'utf8' });
  assert('build 第一次运行 exit 0', run1.status === 0, (run1.stderr || run1.stdout || '').slice(-800));
  const h = {
    data: sha256(fs.readFileSync(DATA)),
    html: sha256(fs.readFileSync(INDEX)),
    buildReport: sha256(fs.readFileSync(BUILD_REPORT)),
  };
  const run2 = spawnSync(process.execPath, [BUILD], { encoding: 'utf8' });
  assert('build 第二次运行 exit 0', run2.status === 0, (run2.stderr || run2.stdout || '').slice(-800));
  assert('两次构建 data 哈希一致（确定性）', h.data === sha256(fs.readFileSync(DATA)), h.data);
  assert('两次构建 index.html 哈希一致（确定性）', h.html === sha256(fs.readFileSync(INDEX)), h.html);
  assert('两次构建 build-report 哈希一致（确定性）', h.buildReport === sha256(fs.readFileSync(BUILD_REPORT)), h.buildReport);

  // 输入 pins
  const bankBuf = fs.readFileSync(SRC_BANK);
  assert('题库 JSON 字节数 pin（41033）', bankBuf.length === PINS.bank.bytes, { bytes: bankBuf.length });
  assert('题库 JSON sha256 pin', sha256(bankBuf) === PINS.bank.sha256, sha256(bankBuf));
  const mdBuf = fs.readFileSync(SRC_MD);
  assert('HB-005 源 MD 字节数 pin（34517）', mdBuf.length === PINS.md.bytes, { bytes: mdBuf.length });
  assert('HB-005 源 MD sha256 pin', sha256(mdBuf) === PINS.md.sha256, sha256(mdBuf));
  const katexBuf = fs.readFileSync(SRC_KATEX);
  assert('KaTeX katex.min.js 字节数 pin（275414）', katexBuf.length === PINS.katex.bytes, { bytes: katexBuf.length });
  assert('KaTeX katex.min.js sha256 pin', sha256(katexBuf) === PINS.katex.sha256, sha256(katexBuf));

  const mdText = mdBuf.toString('utf8');
  const bank = JSON.parse(bankBuf.toString('utf8'));
  const model = readJson(DATA);
  const buildReport = readJson(BUILD_REPORT);
  const html = fs.readFileSync(INDEX, 'utf8');
  const visibleHtml = stripNonVisible(html);
  const visibleText = visibleHtml.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

  // build-report 顶层契约
  assert('build-report ok=true（或 result=PASS）', buildReport.ok === true || buildReport.result === 'PASS', { ok: buildReport.ok, result: buildReport.result });
  assert('build-report version=v43-wuli2026-exam-v1', buildReport.version === VERSION, buildReport.version);
  assert('build-report tool 字段存在', typeof buildReport.tool === 'string' && buildReport.tool.length > 0, buildReport.tool);
  assert('build-report outputs.model.sha256 与文件一致', buildReport.outputs?.model?.sha256 === h.data, buildReport.outputs?.model);
  assert('build-report outputs.html.sha256 与文件一致', buildReport.outputs?.html?.sha256 === h.html, buildReport.outputs?.html);
  assert('build-report outputs.assets.count=12（勘误：12 个 png）', buildReport.outputs?.assets?.count === FIGURE_FILE_COUNT, buildReport.outputs?.assets?.count);
  const bc = buildReport.counts || {};
  const expectedCounts = { questions: 15, single: 7, multi: 3, freeResponse: 5, scoreTotal: 100, objectiveScore: 40, subjectiveScore: 60, durationMinutes: 75, figures: 12, figureFiles: 12, figureQuestions: 11 };
  const countMismatch = Object.entries(expectedCounts).filter(([k, v]) => bc[k] !== v).map(([k, v]) => ({ k, expected: v, actual: bc[k] }));
  assert('build-report counts 十项守恒（15/7/3/5/100/40/60/75/12/12）', countMismatch.length === 0, { counts: bc, mismatch: countMismatch });
  assert('build-report answerKey 字段正确', norm(buildReport.answerKey) === norm(ANSWER_KEY), buildReport.answerKey);

  // 题库本体守恒（事实源）
  const bankItems = bank.items || [];
  assert('题库 count=15 且 items.length=15', bank.count === 15 && bankItems.length === 15, { count: bank.count, len: bankItems.length });
  assert('题库 n=1..15 不重不漏', bankItems.every((it, i) => it.n === i + 1), bankItems.map((it) => it.n).join(','));
  assert('题库分值序列 [4×10,8,9,9,16,18]', JSON.stringify(bankItems.map((it) => parseScore(it.score))) === JSON.stringify(EXPECT_SCORES), bankItems.map((it) => it.score).join(','));
  const bankKinds = bankItems.map((it) => (it.type === '单选题' ? 'single' : it.type === '多选题' ? 'multi' : 'subj'));
  assert('题库 kind/type 序列 = 7 单选 + 3 多选 + 5 主观', JSON.stringify(bankKinds) === JSON.stringify(EXPECT_KINDS), bankItems.map((it) => it.type).join('|'));
  const bankRawKinds = bankItems.map((it) => String(it.kind));
  assert('题库原始 kind 序列 = choice×7 / multi×3 / subjective×5（勘误）', JSON.stringify(bankRawKinds) === JSON.stringify([...Array(7).fill('choice'), ...Array(3).fill('multi'), ...Array(5).fill('subjective')]), bankRawKinds.join(','));
  assert('题库单选答案 D,C,B,C,C,B,B', JSON.stringify(bankItems.slice(0, 7).map((it) => it.answer)) === JSON.stringify(SINGLE_ANSWERS), bankItems.slice(0, 7).map((it) => it.answer).join(','));
  assert('题库多选答案 AC,BD,AD', JSON.stringify(bankItems.slice(7, 10).map((it) => it.answer)) === JSON.stringify(MULTI_ANSWERS), bankItems.slice(7, 10).map((it) => it.answer).join(','));
  assert('题库 quality 15/15 = 真题原卷解析版', bankItems.every((it) => it.quality === '真题原卷解析版'), bankItems.map((it) => it.quality).join('|'));
  assert('题库 ocr 15/15 = false', bankItems.every((it) => it.ocr === false), bankItems.map((it) => it.ocr).join(','));
  assert('题库 hasAnswer 15/15 true', bankItems.every((it) => it.hasAnswer === true), bankItems.map((it) => it.hasAnswer).join(','));
  assert('题库 hasSolution 15/15 true', bankItems.every((it) => it.hasSolution === true), bankItems.map((it) => it.hasSolution).join(','));
  assert('题库 answer 15/15 trim 非空', bankItems.every((it) => String(it.answer || '').trim().length > 0), 'empty answer');
  assert('题库 solution 15/15 trim 非空', bankItems.every((it) => String(it.solution || '').trim().length > 0), 'empty solution');

  // 答案合法性（题库侧，聚合；明细进 observed）
  const optionBad = [];
  const answerBad = [];
  for (const it of bankItems.slice(0, 10)) {
    const keys = (it.options || []).map((o) => o.key);
    if (keys.join('') !== 'ABCD' || !(it.options || []).every((o) => String(o.text || '').trim().length > 0)) optionBad.push({ q: it.n, keys: keys.join('') });
    const ans = String(it.answer || '').toUpperCase();
    if (it.type === '单选题') {
      if (!/^[ABCD]$/.test(ans)) answerBad.push({ q: it.n, ans });
    } else {
      const letters = ans.split('').sort();
      const ok = letters.length >= 2 && letters.length <= 3 && new Set(letters).size === letters.length && letters.join('') === ans && letters.every((l) => 'ABCD'.includes(l));
      if (!ok) answerBad.push({ q: it.n, ans });
    }
  }
  assert('题库 10 道选择选项 A—D 齐备且非空', optionBad.length === 0, optionBad);
  assert('题库选择答案合法（单选唯一字母；多选 2—3 不重复升序且⊆ABCD）', answerBad.length === 0, answerBad);

  // 源 MD 原句
  assert('源 MD L31 时长原句存在', mdText.includes('本试卷满分100分,考试时间75分钟。'), 'L31 missing');
  assert('源 MD L33 多选规则原句存在', mdText.includes('每小题全部选对的得4分,选对但不全的得2分,有选错的得0分。'), 'L33 missing');

  // model 守恒（字段名兼容 build 草案）
  const exam = model.exam || model;
  const qs = Array.isArray(model.questions) ? model.questions : (Array.isArray(model.items) ? model.items : []);
  assert('model schema=p209/exam-model/v1', model.schema === 'p209/exam-model/v1', model.schema);
  assert('model 题目数=15', qs.length === 15, qs.length);
  const qn = (q) => Number(q.n ?? q.question ?? q.no ?? q.index);
  const qscore = (q) => parseScore(q.score ?? q.points ?? q.fullScore);
  const qanswer = (q) => String(q.answer ?? q.answerKey ?? '').trim();
  const qkind = (q) => {
    const k = String(q.kind ?? q.answerKind ?? q.type ?? '').toLowerCase();
    const t = String(q.type || '');
    if (/multi/.test(k) || t.includes('多选')) return 'multi';
    if (/subject|free|reference|essay|calc|experiment/.test(k) || t.includes('实验') || t.includes('计算') || t.includes('简答')) return 'subj';
    if (/single|choice/.test(k) || t.includes('单选')) return 'single';
    return 'unknown';
  };
  const qsolution = (q) => textOf(q.solution ?? q.analysis ?? q.analysisBlocks ?? q.solutionBlocks);
  const qstem = (q) => textOf(q.stem ?? q.stemBlocks);
  const qfigs = (q) => (q.figures || q.figureFiles || q.images || []).map((f) => (typeof f === 'string' ? f : (f.file || f.src || f.path || f.name || f.url || '')));

  assert('model n=1..15', qs.every((q, i) => qn(q) === i + 1), qs.map(qn).join(','));
  assert('model 分值序列', JSON.stringify(qs.map(qscore)) === JSON.stringify(EXPECT_SCORES), qs.map(qscore).join(','));
  assert('model 分值合计 100', qs.reduce((a, q) => a + qscore(q), 0) === SCORE_TOTAL, qs.reduce((a, q) => a + qscore(q), 0));
  assert('model kind 序列 7 单/3 多/5 主观', JSON.stringify(qs.map(qkind)) === JSON.stringify(EXPECT_KINDS), qs.map((q) => qkind(q) + ':' + (q.kind || q.answerKind || q.type)).join('|'));
  if (qs.every((q) => q.answerKind != null)) {
    const expectedAnswerKinds = [...Array(7).fill('single-choice'), ...Array(3).fill('multi-choice'), ...Array(5).fill('reference-answer')];
    assert('model answerKind 归一序列 single-choice×7/multi-choice×3/reference-answer×5（勘误）', JSON.stringify(qs.map((q) => q.answerKind)) === JSON.stringify(expectedAnswerKinds), qs.map((q) => q.answerKind).join(','));
  }
  assert('model exam.totalScore=100', (exam.totalScore ?? exam.total ?? model.totalScore) === 100, exam.totalScore ?? exam.total);
  assert('model exam.objectiveScore=40', (exam.objectiveScore ?? exam.objective?.score) === OBJECTIVE_SCORE, exam.objectiveScore);
  assert('model exam.subjectiveScore=60', (exam.subjectiveScore ?? exam.subjective?.score) === SUBJECTIVE_SCORE, exam.subjectiveScore);
  assert('model 客观=40 且 主观=60（100=40+60）', (exam.objectiveScore ?? 0) + (exam.subjectiveScore ?? 0) === 100, { o: exam.objectiveScore, s: exam.subjectiveScore });
  assert('model 单选 7×4=28 + 多选 3×4=12 = 客观 40', (exam.singleScore ?? 28) === 28 && (exam.multiScore ?? 12) === 12, { single: exam.singleScore, multi: exam.multiScore });
  assert('model 答案序列 answerKey 精确', norm(exam.answerKey || model.answerKey) === norm(ANSWER_KEY), exam.answerKey);
  const modelSingle = qs.slice(0, 7).map(qanswer);
  const modelMulti = qs.slice(7, 10).map(qanswer);
  assert('model 单选答案 D,C,B,C,C,B,B', JSON.stringify(modelSingle) === JSON.stringify(SINGLE_ANSWERS), modelSingle.join(','));
  assert('model 多选答案 AC,BD,AD', JSON.stringify(modelMulti) === JSON.stringify(MULTI_ANSWERS), modelMulti.join(','));
  const modelMultiBad = qs.slice(7, 10).map((q) => {
    const a = qanswer(q).toUpperCase();
    const letters = a.split('').sort();
    const ok = letters.join('') === a && letters.every((l) => 'ABCD'.includes(l));
    return ok ? null : { q: qn(q), ans: a };
  }).filter(Boolean);
  assert('model 多选答案字母升序且 ⊆A—D（Q8/9/10）', modelMultiBad.length === 0, modelMultiBad);
  assert('model exam.id=HB-005-2026-wuli', exam.id === EXAM_ID || model.examId === EXAM_ID, exam.id || model.examId);
  assert('model durationMinutes=75', (exam.durationMinutes ?? model.durationMinutes) === DURATION_MIN, exam.durationMinutes);
  assert('model durationMs=4500000', (exam.durationMs ?? model.durationMs) === DURATION_MS, exam.durationMs);
  const durationNote = exam.durationNote || model.durationNote || exam.paper?.durationNote || '';
  assert('model durationNote 引 MD L31 原句', durationNote.includes('本试卷满分100分,考试时间75分钟。'), durationNote);
  const scoringNote = exam.scoringNote || model.scoringNote || '';
  assert('model scoringNote 引 MD L33 多选规则原句', scoringNote.includes('每小题全部选对的得4分,选对但不全的得2分,有选错的得0分。'), scoringNote);
  assert('model storageKey=p209-v43-wuli2026-exam-v1', (exam.storageKey || model.storageKey) === STORAGE_KEY, exam.storageKey || model.storageKey);
  assert('model version=v43-wuli2026-exam-v1', model.version === VERSION || exam.version === VERSION, model.version);
  const baseDateVal = exam.baseDate || model.baseDate || exam.builtAt || model.builtAt;
  assert('model baseDate=2027-01-02（R2 原定复测日基准）', baseDateVal === BASE_DATE, baseDateVal);

  // 答案/解析非空（model 侧，聚合；明细进 observed）
  const emptyAnswer = [], emptySolution = [];
  for (const q of qs) {
    const a = qanswer(q) || textOf(q.answerBlocks);
    const s = qsolution(q) || textOf(q.solutionBlocks);
    if (!String(a || '').trim()) emptyAnswer.push(qn(q));
    if (!String(s || '').trim()) emptySolution.push(qn(q));
  }
  assert('model 15/15 答案非空', emptyAnswer.length === 0, emptyAnswer);
  assert('model 15/15 解析非空', emptySolution.length === 0, emptySolution);
  // 题干前缀清理（聚合）
  const prefixScoreBad = qs.slice(10).filter((q) => /^（\s*\d+\s*分\s*）/.test(qstem(q).trim())).map(qn);
  assert('model Q11—Q15 题干已去开头「（N 分）」前缀', prefixScoreBad.length === 0, prefixScoreBad);
  const prefixNoBad = qs.slice(0, 10).filter((q) => /^\d{1,2}[.．、]/.test(qstem(q).trim())).map(qn);
  assert('model Q1—Q10 选择题题干无 n． 前缀', prefixNoBad.length === 0, prefixNoBad);

  // 多选部分分常量与判分函数
  const partialConst = deepFindKey(model, /partial/i);
  assert('model 存在多选部分分常量（multiPartial 或等价字段）且 =2', !!partialConst && partialConst.value === 2, partialConst);
  const scoringRuleText = JSON.stringify(exam.scoring || exam.rules || model.scoring || {});
  assert('model 判分规则含全对4/部分2/错选0', exam.multiFullScore === 4 && exam.multiPartialScore === 2 && /选对但不全的得2分/.test(exam.scoringNote || ''), { multiFullScore: exam.multiFullScore, multiPartialScore: exam.multiPartialScore, scoringNote: String(exam.scoringNote || '').slice(0, 80), scoringRuleText: scoringRuleText.slice(0, 80) });
  assert('HTML 内含多选判分逻辑（partial/部分 分支）', /partial/i.test(html) && /部分/.test(html), 'no partial branch');
  assert('HTML 内含判分函数（function 或箭头函数评分器）', /function\s+\w*(grade|score|judge|check)\w*/i.test(html) || /(grade|scoreAnswer|judgeAnswer|calcScore)\s*[=:]\s*(function|\()/i.test(html), 'no grader function');

  // 图映射：12 引用 / 11 唯一 / 无图题空
  const allRefs = qs.flatMap((q) => qfigs(q).map((f) => ({ q: qn(q), file: basename(f) })));
  assert('model question.figures 合计 12 条引用', allRefs.length === FIGURE_TOTAL_REFS, allRefs.length);
  assert('model figures 唯一文件 12 个（勘误：12 文件 / 12 引用）', new Set(allRefs.map((r) => r.file)).size === FIGURE_FILE_COUNT, [...new Set(allRefs.map((r) => r.file))].join(','));
  const figMapBad = [];
  for (const [q, files] of Object.entries(FIGURE_MAP)) {
    const got = qfigs(qs[Number(q) - 1]).map(basename);
    if (JSON.stringify(got) !== JSON.stringify(files)) figMapBad.push({ q: Number(q), expected: files, actual: got });
  }
  assert('model 11 个带图题的 figures 映射与顺序正确（Q11=doc-0061→doc-0073）', figMapBad.length === 0, figMapBad);
  const noFigBad = [1, 2, 3, 6].filter((q) => qfigs(qs[q - 1]).length !== 0);
  assert('model 无图题 Q1/Q2/Q3/Q6 figures 为空', noFigBad.length === 0, noFigBad);

  // assets 12 文件：存在 + 字节 + sha16 + 与图源逐字节一致（四类聚合，明细进 observed）
  let assetsBytes = 0;
  const assetMissing = [], assetBytesBad = [], assetShaBad = [], assetDiffBad = [];
  for (const img of IMAGE_PINS) {
    const dst = path.join(ASSETS_DIR, img.file);
    const src = path.join(SRC_IMG_DIR, img.file);
    if (!fs.existsSync(dst)) { assetMissing.push(img.file); continue; }
    const buf = fs.readFileSync(dst);
    assetsBytes += buf.length;
    const sha = sha256(buf);
    if (buf.length !== img.bytes) assetBytesBad.push({ file: img.file, expected: img.bytes, actual: buf.length });
    if (sha.slice(0, 16) !== img.sha16) assetShaBad.push({ file: img.file, expected: img.sha16, actual: sha.slice(0, 16) });
    if (!fs.existsSync(src) || !buf.equals(fs.readFileSync(src))) assetDiffBad.push(img.file);
  }
  assert('assets 12 个文件全部存在', assetMissing.length === 0, assetMissing);
  assert('assets 12 文件字节数与 §5 一致', assetBytesBad.length === 0, assetBytesBad);
  assert('assets 12 文件 sha256 前 16 位与 §5 一致', assetShaBad.length === 0, assetShaBad);
  assert('assets 12 文件与图源逐字节一致', assetDiffBad.length === 0, assetDiffBad);
  assert('assets 12 文件总字节=1,580,275', assetsBytes === FIGURE_BYTES_TOTAL, assetsBytes);
  const assetPngs = fs.existsSync(ASSETS_DIR) ? fs.readdirSync(ASSETS_DIR).filter((f) => f.toLowerCase().endsWith('.png')) : [];
  assert('assets 目录恰好 12 个 png（Q11 两文件，无多余图）', assetPngs.length === FIGURE_FILE_COUNT, assetPngs.join(','));

  // HTML 结构计数（script/style 剥离后数静态 DOM，避免 JS 模板与内嵌 JSON 干扰）
  const countRe = (re, s = visibleHtml) => (s.match(re) || []).length;
  const allTags = scanAllTags(visibleHtml);
  const hasClass = (a, cls) => new RegExp('(^|\\s)' + cls + '(\\s|$)').test(a.class || '');
  const examCards = allTags.filter((t) => hasClass(t.attrs, 'card') && hasClass(t.attrs, 'exam-card')).map((t) => t.attrs);
  const resultCards = allTags.filter((t) => hasClass(t.attrs, 'card') && hasClass(t.attrs, 'result-card')).map((t) => t.attrs);
  const navBtns = allTags.filter((t) => hasClass(t.attrs, 'qnav-btn')).map((t) => t.attrs);
  assert('HTML 15 张作答卡 .card.exam-card', examCards.length === 15, examCards.length);
  assert('HTML 15 张结果卡 .card.result-card', resultCards.length === 15, resultCards.length);
  assert('HTML 15 个导航 .qnav-btn', navBtns.length === 15, navBtns.length);
  assert('作答卡 data-q=1..15', JSON.stringify(examCards.map((a) => Number(a['data-q']))) === JSON.stringify(Array.from({ length: 15 }, (_, i) => i + 1)), examCards.map((a) => a['data-q']).join(','));
  assert('结果卡 data-q=1..15', JSON.stringify(resultCards.map((a) => Number(a['data-q']))) === JSON.stringify(Array.from({ length: 15 }, (_, i) => i + 1)), resultCards.map((a) => a['data-q']).join(','));
  assert('导航 data-goto=1..15', JSON.stringify(navBtns.map((a) => Number(a['data-goto']))) === JSON.stringify(Array.from({ length: 15 }, (_, i) => i + 1)), navBtns.map((a) => a['data-goto']).join(','));

  const inputs = scanTags(visibleHtml, 'input');
  const radios = inputs.filter((a) => (a.type || '').toLowerCase() === 'radio' && /choice-input/.test(a.class || ''));
  const checks = inputs.filter((a) => (a.type || '').toLowerCase() === 'checkbox' && /choice-input/.test(a.class || ''));
  assert('HTML 28 个单选 radio（7×4）', radios.length === 28, radios.length);
  assert('HTML 12 个多选 checkbox（3×4）', checks.length === 12, checks.length);
  assert('HTML 12 个 checkbox 带 multi-input 类', checks.filter((a) => /multi-input/.test(a.class || '')).length === 12, checks.filter((a) => /multi-input/.test(a.class || '')).length);
  const radioNameBad = [];
  for (let n = 1; n <= 7; n++) {
    const g = radios.filter((a) => a.name === `q${n}`);
    const ok = g.length === 4 && ['A', 'B', 'C', 'D'].every((k) => g.some((a) => a.id === `q${n}-${k}` && a.value === k));
    if (!ok) radioNameBad.push({ q: n, ids: g.map((a) => a.id) });
  }
  assert('Q1—Q7 单选 name=q{n} 且各 4 项 id/value=q{n}-A..D', radioNameBad.length === 0, radioNameBad);
  const checkNameBad = [];
  for (let n = 8; n <= 10; n++) {
    const g = checks.filter((a) => a.name === `q${n}`);
    const ok = g.length === 4 && ['A', 'B', 'C', 'D'].every((k) => g.some((a) => a.id === `q${n}-${k}` && a.value === k));
    if (!ok) checkNameBad.push({ q: n, ids: g.map((a) => a.id) });
  }
  assert('Q8—Q10 多选 name=q{n} 且各 4 项 id/value=q{n}-A..D', checkNameBad.length === 0, checkNameBad);

  const textareas = scanTags(visibleHtml, 'textarea');
  assert('HTML 5 个 textarea.ans-text', textareas.filter((a) => /ans-text/.test(a.class || '')).length === 5, textareas.length);
  assert('5 个 textarea data-q=11/12/13/14/15 且 rows=5', JSON.stringify(textareas.filter((a) => /ans-text/.test(a.class || '')).map((a) => Number(a['data-q']))) === JSON.stringify([11, 12, 13, 14, 15]) && textareas.filter((a) => /ans-text/.test(a.class || '')).every((a) => a.rows === '5'), textareas.map((a) => a['data-q'] + ':' + a.rows).join(','));

  const selfScores = inputs.filter((a) => (a.type || '').toLowerCase() === 'number' && /self-score/.test(a.class || ''));
  assert('HTML 5 个 input.self-score[type=number]', selfScores.length === 5, selfScores.length);
  const selfMax = { 11: '8', 12: '9', 13: '9', 14: '16', 15: '18' };
  const selfMaxBad = Object.entries(selfMax).map(([q, max]) => {
    const el = selfScores.find((a) => a['data-q'] === q);
    return el && el.min === '0' && el.max === max ? null : { q, expectedMax: max, actual: el && { min: el.min, max: el.max } };
  }).filter(Boolean);
  assert('5 个自评框 min=0 且 max=题分（8/9/9/16/18）', selfMaxBad.length === 0, selfMaxBad);

  const selects = scanTags(visibleHtml, 'select');
  const reasonSelects = selects.filter((a) => /reason-select/.test(a.class || ''));
  assert('HTML 10 个 select.reason-select（仅客观题）', reasonSelects.length === 10, reasonSelects.length);
  assert('reason-select data-q 为 1..10', JSON.stringify(reasonSelects.map((a) => Number(a['data-q']))) === JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), reasonSelects.map((a) => a['data-q']).join(','));
  // 逐 select 块解析 option（兼容单/双引号、属性顺序、占位空值）
  const reasonOptionValues = (() => {
    const out = [];
    const selRe = /<select\b([^>]*)>([\s\S]*?)<\/select>/gi;
    let sm;
    while ((sm = selRe.exec(visibleHtml))) {
      const attrs = parseAttrs(sm[1]);
      if (!/reason-select/.test(attrs.class || '')) continue;
      const opts = [...sm[2].matchAll(/<option\b([^>]*)>/gi)]
        .map((o) => parseAttrs(o[1]).value)
        .filter((v) => v !== undefined && v !== '');
      out.push(opts);
    }
    return out;
  })();
  assert('每个 reason-select 含 6 个错因 code（reading/concept/calc/method/careless/time；占位空 option 不计）', reasonOptionValues.length === 10 && reasonOptionValues.every((v) => JSON.stringify(v) === JSON.stringify(REASON_CODES)), reasonOptionValues[0] && reasonOptionValues[0].join(','));

  const figures = scanTags(visibleHtml, 'figure').filter((a) => /\bfig\b/.test(a.class || ''));
  const figImgs = scanTags(visibleHtml, 'img').filter((a) => /fig-img/.test(a.class || ''));
  assert('HTML 12 个 figure.fig（勘误：Q11 两图）', figures.length === FIGURE_FILE_COUNT, figures.length);
  assert('HTML 12 个 img.fig-img', figImgs.length === FIGURE_FILE_COUNT, figImgs.length);
  const figImgBad = figImgs.map((img) => {
    const src = img.src || '';
    const ok = /^assets\/doc-\d+\.png$/.test(src) && /第\s*\d+\s*题.*图/.test(img.alt || '');
    return ok ? null : { src, alt: img.alt };
  }).filter(Boolean);
  assert('12 个 fig-img 的 src=assets/doc-*.png 且 alt 含“第…题…图”', figImgBad.length === 0, figImgBad);
  const fignotes = scanTags(visibleHtml, 'p').filter((a) => /fignote/.test(a.class || ''));
  const bankFignoteCount = bankItems.reduce((n, it) => n + ((it.stem || '').match(/（见图：/g) || []).length, 0);
  assert(`HTML p.fignote 条数=${FIGNOTE_TOTAL}（题库“（见图：”实测 ${bankFignoteCount}）`, fignotes.length === FIGNOTE_TOTAL && bankFignoteCount === FIGNOTE_TOTAL, { html: fignotes.length, bank: bankFignoteCount });

  // KaTeX 公式渲染
  const katexFrags = countRe(/class="[^"]*\bkatex\b/g, visibleHtml);
  assert('KaTeX 片段 ≥30 处', katexFrags >= 30, katexFrags);
  assert('渲染产物无 katex-error（style 已剥离）', !/katex-error/.test(visibleHtml), 'katex-error found');
  assert('可见 HTML 无裸 $ 分隔符（script/style/annotation/aria-label 已剥离）', !/\$|&#36;/i.test(visibleHtml), 'bare $ found');
  assert('可见 HTML 无裸 \\dfrac', !/\\dfrac/.test(visibleHtml), 'dfrac found');
  assert('可见 HTML 无裸 \\sqrt', !/\\sqrt/.test(visibleHtml), 'sqrt found');
  assert('KaTeX 字体已内联为 data:font/woff2;base64', /data:font\/woff2;base64,/.test(html), 'font not inlined');
  assert('无外部 fonts/ url 引用', !/url\(\s*["']?fonts\//i.test(html), 'external font url');

  // 离线
  const externalAttrs = [];
  for (const tag of ['img', 'script', 'link', 'a', 'source', 'iframe']) {
    for (const a of scanTags(html, tag)) {
      for (const attr of ['src', 'href']) {
        if (a[attr] && /^https?:\/\//i.test(a[attr])) externalAttrs.push(tag + '[' + attr + ']=' + a[attr]);
      }
    }
  }
  assert('无 http(s) 外链 src/href', externalAttrs.length === 0, externalAttrs.slice(0, 5));
  assert('无 <script src= 外链', !/<script\b[^>]*\bsrc\s*=/i.test(html), 'external script');
  assert('无 <link href= 外链样式', !/<link\b[^>]*\bhref\s*=/i.test(html), 'external link');
  assert('无 fetch( 调用', !/\bfetch\s*\(/.test(html), 'fetch found');
  assert('无 XMLHttpRequest', !/XMLHttpRequest/.test(html), 'XHR found');

  // 三视图初始状态 + 计时（标签无关：section/div/main 均可）
  const viewTags = {};
  for (const v of ['entry', 'exam', 'result']) {
    viewTags[v] = allTags.find((t) => t.attrs.id === 'view-' + v) || null;
  }
  assert('三个视图容器 #view-entry/exam/result 均存在', !!viewTags.entry && !!viewTags.exam && !!viewTags.result, Object.fromEntries(Object.entries(viewTags).map(([k, t]) => [k, t ? t.tag + '#' + t.attrs.id : null])));
  assert('初始 #view-entry 无 hidden', !!viewTags.entry && !hasHidden(viewTags.entry), viewTags.entry && viewTags.entry.tag);
  assert('初始 #view-exam 带 hidden', !!viewTags.exam && hasHidden(viewTags.exam), viewTags.exam && viewTags.exam.attrs);
  assert('初始 #view-result 带 hidden', !!viewTags.result && hasHidden(viewTags.result), viewTags.result && viewTags.result.attrs);
  const bodyTag = (html.match(/<body\b[^>]*>/i) || [''])[0];
  assert('body data-view="entry"（若实现放在 body）', !/data-view=/.test(bodyTag) || /data-view="entry"/.test(bodyTag), bodyTag);
  const timerInitRaw = (html.match(/id="exam-timer"[^>]*>([\s\S]{0,160}?)(?:<\/(?:b|span|div|strong)>)/i) || [])[1] || '';
  const timerInit = timerInitRaw.replace(/<[^>]+>/g, '').trim();
  assert('初始计时文本 75:00（允许内层嵌套标签）', norm(timerInit) === '75:00', timerInitRaw);

  // 旧口径残留（聚合；命中串进 observed）
  const oldWordHits = OLD_WORDS.filter((w) => html.includes(w));
  assert('旧口径残留串全无（生物/v41-/HB-006/HB-002/v42-/150 分钟/v42 答案串/文语文）', oldWordHits.length === 0, oldWordHits);

  // 标题 / 页脚 / 入口声明
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, ''])[1];
  assert('标题含 2026 湖北物理 / v43 / 隔离样板', title.includes('2026 湖北物理') && title.includes('v43') && title.includes('隔离样板'), title);
  const footerText = visibleText;
  assert('页脚/正文含 v43', footerText.includes('v43'), 'no v43 in visible text');
  assert('页脚/正文含 第77棒', footerText.includes('第77棒'), 'no 第77棒');
  assert('页脚/正文含 隔离样板', footerText.includes('隔离样板'), 'no 隔离样板');
  const missingPhrases = ENTRY_PHRASES.filter(([, frag]) => !visibleText.includes(frag)).map(([label]) => label);
  assert('入口声明 12 项关键文案齐全（7 单选/3 多选/5 非选择/100 分/75 分钟/部分分/整题自评/不写 P-204/不等同掌握/不进复测等）', missingPhrases.length === 0, missingPhrases);

  // 关键弹层/面板控件（聚合）
  const REQUIRED_IDS = ['btn-start', 'btn-prev', 'btn-next', 'btn-submit', 'btn-restart', 'submit-modal', 'submit-modal-text', 'cancel-submit', 'confirm-submit', 'restart-modal', 'cancel-restart', 'confirm-restart', 'retest-modal', 'retest-title', 'retest-sub', 'retest-question', 'retest-feedback', 'retest-submit', 'retest-close', 'review-panel', 'review-summary', 'review-list', 'res-review-line', 'res-objective', 'res-subjective', 'res-total', 'res-correct', 'res-status', 'exam-progress', 'exam-timer', 'timer-state', 'exam-card-list', 'qnav'];
  const missingIds = REQUIRED_IDS.filter((id) => !html.includes('id="' + id + '"'));
  assert(`关键控件 #id 全部存在（${REQUIRED_IDS.length} 个）`, missingIds.length === 0, missingIds);
  assert('交卷弹层初始 hidden', hasHidden(allTags.find((t) => t.attrs.id === 'submit-modal')), 'submit modal not hidden');
  assert('重做弹层初始 hidden', hasHidden(allTags.find((t) => t.attrs.id === 'restart-modal')), 'restart modal not hidden');
  assert('复测弹层初始 hidden', hasHidden(allTags.find((t) => t.attrs.id === 'retest-modal')), 'retest modal not hidden');

  // 内嵌 model 副本 #exam-data
  const dataScript = html.match(/<script\b[^>]*id="exam-data"[^>]*>([\s\S]*?)<\/script>/i);
  assert('存在内嵌 #exam-data application/json model 副本', !!dataScript, 'missing exam-data');
  if (dataScript) {
    const embedded = JSON.parse(dataScript[1]);
    assert('内嵌 model 题数=15', (embedded.questions || embedded.items || []).length === 15, 'embedded len');
    assert('内嵌 model answerKey 正确', norm(embedded.exam?.answerKey || embedded.answerKey) === norm(ANSWER_KEY), embedded.exam?.answerKey);
  }

  return { model, html, h, buildReport, bank, mdText, counts: { examCards: examCards.length, resultCards: resultCards.length, nav: navBtns.length, radios: radios.length, checkboxes: checks.length, textareas: textareas.length, selfScores: selfScores.length, reasonSelects: reasonSelects.length, figures: figures.length, figImgs: figImgs.length, fignotes: fignotes.length, katex: katexFrags, assetsBytes } };
}

// ---------- 运行态：Edge CDP 8 步 + 5 截图（SPEC §8 固定样例） ----------
function runtimeChecks(staticResult) {
  return (async () => {
    const startedAt = Date.now();
    const { proc, userDir, wsUrl } = await launch();
    const cdp = new CDP(wsUrl);
    await cdp.connect();
    let browserVersion = null;
    try { browserVersion = (await cdp.send('Browser.getVersion')).product; } catch (e) {}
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
      if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error' && !/favicon/i.test(ev.params.entry.text || '')) consoleErrors.push(ev.params.entry.text);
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
      const ok = await evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return 'missing'; if (el.disabled) return 'disabled'; el.scrollIntoView({block:'center'}); el.click(); return true; })()`);
      if (ok !== true) throw new Error('点击失败 ' + (label || selector) + '：' + JSON.stringify(ok));
      await sleep(90);
    }
    async function text(selector) {
      return evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); return el ? el.textContent.trim() : null; })()`);
    }
    async function setValue(selector, value) {
      return evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return 'missing'; el.focus(); el.value = ${JSON.stringify(String(value))}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); el.blur(); return el.value; })()`);
    }
    async function storageRaw() {
      return evalJS(`localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`);
    }
    async function storage() {
      const raw = await storageRaw();
      return raw ? JSON.parse(raw) : null;
    }
    function findReviewRecord(st, q) {
      if (!st || typeof st !== 'object') return null;
      const direct = [st.review, st.reviews, st.state && st.state.review, st.data && st.data.review];
      for (const c of direct) { if (c && c[String(q)]) return c[String(q)]; }
      let found = null;
      const walk = (o, depth) => {
        if (found || !o || typeof o !== 'object' || depth > 7) return;
        if (o[String(q)] && (Array.isArray(o[String(q)].attempts) || o[String(q)].passed !== undefined)) { found = o[String(q)]; return; }
        for (const k of Object.keys(o)) walk(o[k], depth + 1);
      };
      walk(st, 0);
      return found;
    }
    async function screenshot(name) {
      fs.mkdirSync(SCREEN_DIR, { recursive: true });
      const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      const file = path.join(SCREEN_DIR, name);
      fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
      return { file: 'reports/' + name, bytes: fs.statSync(file).size };
    }
    async function currentView() {
      return evalJS(`(() => {
        const bv = document.body && document.body.dataset ? document.body.dataset.view : null;
        const vis = ['entry','exam','result'].map(v => { const el = document.getElementById('view-' + v); return { v, hidden: el ? el.hidden : null, display: el ? getComputedStyle(el).display : null }; });
        const active = vis.find(x => x.hidden === false && x.display !== 'none');
        return { bodyView: bv, active: active ? active.v : null, views: vis };
      })()`);
    }
    async function visibleExamCards() {
      return evalJS(`Array.from(document.querySelectorAll('#exam-card-list .exam-card')).filter(c => !c.hidden && c.getBoundingClientRect().height > 0).map(c => c.getAttribute('data-q'))`);
    }
    async function cardText(q, scope = 'result') {
      return evalJS(`(() => { const c = document.querySelector('.${scope}-card[data-q="${q}"]'); return c ? c.innerText.replace(/\\s+/g, ' ').trim() : null; })()`);
    }
    async function reviewItem(q) {
      return evalJS(`(() => {
        const items = Array.from(document.querySelectorAll('#review-list .review-item'));
        const it = items.find(x => (x.getAttribute('data-review-q') || x.getAttribute('data-q')) === String(${q}) || x.textContent.replace(/\\s+/g,'').includes('Q${q}'));
        if (!it) return null;
        const btn = it.querySelector('.review-done-btn') || it.querySelector('[data-retest-open]') || it.querySelector('button');
        return { text: it.innerText.replace(/\\s+/g,' ').trim().slice(0, 260), hasBtn: !!btn, disabled: btn ? btn.disabled : null, btnText: btn ? btn.textContent.trim() : null };
      })()`);
    }
    async function openReview(q) {
      return evalJS(`(() => {
        const items = Array.from(document.querySelectorAll('#review-list .review-item'));
        const it = items.find(x => (x.getAttribute('data-review-q') || x.getAttribute('data-q')) === String(${q}) || x.textContent.replace(/\\s+/g,'').includes('Q${q}'));
        if (!it) return 'no-item';
        const btn = it.querySelector('.review-done-btn') || it.querySelector('[data-retest-open]') || it.querySelector('button');
        if (!btn) return 'no-btn';
        if (btn.disabled) return 'disabled';
        btn.click();
        return true;
      })()`);
    }

    const steps = [];
    const screenshots = [];
    runtimeHolder = { steps, screenshots, browser: null, durationMs: 0 };
    async function runStep(name, fn) {
      const t0 = Date.now();
      try {
        const detail = await fn();
        const rec = { name, ok: true, ms: Date.now() - t0, ...(detail || {}) };
        steps.push(rec);
        return detail;
      } catch (e) {
        steps.push({ name, ok: false, ms: Date.now() - t0, error: String(e && e.message || e) });
        throw e;
      }
    }

    try {
      await send('Page.navigate', { url: INDEX_URL });
      await waitFor(`document.readyState === 'complete' && !!document.getElementById('btn-start')`, 15000, '入口页加载');
      // 清掉本键旧状态（临时 profile，不影响用户真实浏览器）
      await evalJS(`localStorage.removeItem(${JSON.stringify(STORAGE_KEY)}); true`);
      await send('Page.reload', { ignoreCache: true });
      await waitFor(`document.readyState === 'complete' && !!document.getElementById('btn-start') && document.querySelectorAll('#exam-card-list .exam-card').length === 15`, 15000, '清空状态后入口页');

      // ===== 步 1 entry-loaded =====
      await runStep('entry-loaded', async () => {
        const entry = await evalJS(`(() => {
          const view = document.body.dataset.view || (['entry','exam','result'].find(v => { const e = document.getElementById('view-'+v); return e && !e.hidden; }) || null);
          const statEls = Array.from(document.querySelectorAll('#view-entry [class*="stat"], #view-entry .hero [class*="cell"], #view-entry .stat-grid > *'));
          const statCells = statEls.map(s => s.textContent.replace(/\\s+/g,' ').trim());
          const statText = statCells.join(' | ');
          const notice = (document.querySelector('#view-entry .notice') || document.querySelector('#view-entry'))?.innerText || '';
          return {
            view,
            h1: (document.querySelector('#view-entry h1') || {}).textContent || null,
            startText: (document.querySelector('#btn-start') || {}).textContent || null,
            cardCount: document.querySelectorAll('#exam-card-list .exam-card').length,
            navCount: document.querySelectorAll('#qnav .qnav-btn').length,
            ansCount: document.querySelectorAll('.ans-text').length,
            statCount: statEls.length,
            statCells,
            statText,
            notice: notice.replace(/\\s+/g,' ').trim().slice(0, 600),
            title: document.title,
            timer: document.querySelector('#exam-timer')?.textContent.trim() || null,
          };
        })()`);
        assert('步1 入口视图可见（view=entry）', entry.view === 'entry', entry.view);
        assert('步1 标题含 2026 湖北物理/v43', /2026\s*湖北物理/.test(entry.title) && entry.title.includes('v43'), entry.title);
        assert('步1 15 题卡 / 15 导航 / 5 文字框', entry.cardCount === 15 && entry.navCount === 15 && entry.ansCount === 5, { card: entry.cardCount, nav: entry.navCount, ans: entry.ansCount });
        assert('步1 四格统计数字 = 15 / 100 / 75:00 / 12（勘误：12 个图文件；11 题带图）', entry.statCount >= 4 && entry.statText.includes('15') && entry.statText.includes('100') && entry.statText.includes('75:00') && entry.statText.includes('12'), { cells: entry.statCells, joined: entry.statText });
        assert('步1 统计区含“图”字样（12 图/11 题带图文案不脆断言）', /图/.test(entry.statText), entry.statText);
        assert('步1 声明含「选对不全 2 分」', entry.notice.includes('选对不全') && entry.notice.includes('2 分'), entry.notice.slice(0, 300));
        assert('步1 声明含「不写 P-204」', entry.notice.includes('P-204'), entry.notice.slice(0, 300));
        assert('步1 声明含「非选择题不进复测」', entry.notice.includes('非选择题不进复测'), entry.notice.slice(0, 400));
        assert('步1 初始计时 75:00', norm(entry.timer) === '75:00', entry.timer);
        const innerTextCheck = await evalJS(`document.body.innerText`);
        assert('步1 innerText 无裸 $ / \\dfrac / \\sqrt', !/\$|\\dfrac|\\sqrt/.test(innerTextCheck), innerTextCheck.match(/.{0,20}(\$|\\dfrac|\\sqrt).{0,20}/)?.[0]);
        screenshots.push(await screenshot('edge-entry.png'));
        return entry;
      });

      // ===== 步 2 exam-started =====
      await runStep('exam-started', async () => {
        const timerBefore = await text('#exam-timer');
        await click('#btn-start', '开始考试');
        await waitFor(`(document.body.dataset.view === 'exam' || (!document.getElementById('view-exam').hidden)) && document.querySelectorAll('#exam-card-list .exam-card:not([hidden])').length >= 1`, 8000, '进入作答视图');
        const timerState = await text('#timer-state');
        await sleep(1300);
        let timerAfter = await text('#exam-timer');
        if (norm(timerAfter) !== '74:59') {
          const t0 = Date.now();
          while (Date.now() - t0 < 2500) {
            timerAfter = await text('#exam-timer');
            if (norm(timerAfter) === '74:59') break;
            await sleep(100);
          }
        }
        const visible = await visibleExamCards();
        const current = await evalJS(`document.querySelector('#qnav .qnav-btn[data-current="true"]')?.getAttribute('data-goto') || document.querySelector('#qnav .qnav-btn.current')?.getAttribute('data-goto') || null`);
        const currentOk = current === null || String(current) === '1';
        const progress = await text('#exam-progress');
        const q1Radios = await evalJS(`document.querySelectorAll('.exam-card[data-q="1"] input[type="radio"]').length`);
        const q1Figs = await evalJS(`document.querySelectorAll('.exam-card[data-q="1"] figure.fig').length`);
        assert('步2 进入 exam 视图', (await currentView()).active === 'exam' || (await currentView()).bodyView === 'exam', await currentView());
        assert('步2 计时器状态=计时中', timerState === '计时中', timerState);
        assert('步2 1.3s 后计时=74:59（倒计时已启动）', norm(timerAfter) === '74:59', { before: timerBefore, after: timerAfter });
        assert('步2 只显示 Q1（可见卡仅 Q1；导航当前态若有标记须为 1）', JSON.stringify(visible) === JSON.stringify(['1']) && currentOk, { visible, current });
        assert('步2 进度含 0/15', norm(progress).includes('0/15'), progress);
        assert('步2 Q1 四个 radio 且无 figure', q1Radios === 4 && q1Figs === 0, { radios: q1Radios, figs: q1Figs });
        screenshots.push(await screenshot('edge-exam-q1.png'));

        await click('#qnav .qnav-btn[data-goto="4"]', '导航 Q4');
        await waitFor(`(() => { const c = document.querySelector('.exam-card[data-q="4"]'); return c && !c.hidden && c.getBoundingClientRect().height > 0; })()`, 5000, 'Q4 可见');
        const q4fig = await evalJS(`(() => { const f = document.querySelector('.exam-card[data-q="4"] figure.fig'); const img = f && f.querySelector('img.fig-img'); return f ? { src: img?.getAttribute('src'), complete: img?.complete, nw: img?.naturalWidth || 0 } : null; })()`);
        await waitFor(`(() => { const img = document.querySelector('.exam-card[data-q="4"] img.fig-img'); return img && img.complete && img.naturalWidth > 0; })()`, 8000, 'Q4 图片解码');
        assert('步2 Q4 有 1 个 figure.fig 且为 doc-0004.png', q4fig && /doc-0004\.png$/.test(q4fig.src || '') && q4fig.nw > 0, q4fig);
        screenshots.push(await screenshot('edge-exam-q4.png'));
        return { timerBefore, timerAfter, timerState, visible, current, progress, q4fig };
      });

      // ===== 步 3 answered-and-navigated =====
      await runStep('answered-and-navigated', async () => {
        // 单选固定样例：Q1=D Q2=C Q3=B Q4=A(错,正解C) Q5=C Q6=B Q7 留空
        for (const [q, k] of [[1, 'D'], [2, 'C'], [3, 'B'], [4, 'A'], [5, 'C'], [6, 'B']]) {
          await click(`#q${q}-${k}`, `Q${q}=${k}`);
        }
        // 多选：Q8 仅 A（部分2）；Q9 B+D（全对）；Q10 A+B（错0）
        await click('#q8-A', 'Q8=A');
        await click('#q9-B', 'Q9=B');
        await click('#q9-D', 'Q9=D');
        await click('#q10-A', 'Q10=A');
        await click('#q10-B', 'Q10=B');
        // 文字：Q11/Q12/Q15 非空；Q13/Q14 留空
        await setValue('.ans-text[data-q="11"]', '实验数据记录与处理：伏安法测电阻，螺旋测微器读数 0.500 mm。');
        await setValue('.ans-text[data-q="12"]', '平衡摩擦力；a=2nm0g/(m+20m0)；正比。');
        await setValue('.ans-text[data-q="15"]', '受力分析与动量能量守恒联立，分三段讨论 k。');
        await sleep(150);
        const progress = await text('#exam-progress');
        assert('步3 进度=12/15（6 单选+3 多选+3 文字）', norm(progress).includes('12/15'), progress);

        await click('#qnav .qnav-btn[data-goto="11"]', '导航 Q11');
        await waitFor(`(() => { const c = document.querySelector('.exam-card[data-q="11"]'); return c && c.getBoundingClientRect().height > 0; })()`, 5000, 'Q11 可见');
        const q11figs = await evalJS(`Array.from(document.querySelectorAll('.exam-card[data-q="11"] figure.fig img.fig-img')).map(i => i.getAttribute('src'))`);
        assert('步3 Q11 有 2 图 doc-0061/doc-0073（顺序）', q11figs.length === 2 && /doc-0061\.png$/.test(q11figs[0]) && /doc-0073\.png$/.test(q11figs[1]), q11figs);

        await click('#btn-prev', '上一题');
        await waitFor(`(() => { const c = document.querySelector('.exam-card[data-q="10"]'); return c && c.getBoundingClientRect().height > 0; })()`, 4000, 'prev→Q10');
        const atQ10 = await evalJS(`(() => { const c = document.querySelector('.exam-card[data-q="10"]'); return c && c.getBoundingClientRect().height > 0; })()`);
        assert('步3 #btn-prev 可往返到 Q10', atQ10 === true, atQ10);
        await click('#btn-next', '下一题');
        await waitFor(`(() => { const c = document.querySelector('.exam-card[data-q="11"]'); return c && c.getBoundingClientRect().height > 0; })()`, 4000, 'next→Q11');
        const atQ11 = await evalJS(`(() => { const c = document.querySelector('.exam-card[data-q="11"]'); return c && c.getBoundingClientRect().height > 0; })()`);
        assert('步3 #btn-next 可往返到 Q11', atQ11 === true, atQ11);
        return { progress, q11figs };
      });

      // ===== 步 4 refresh-restore =====
      await runStep('refresh-restore', async () => {
        const timerBeforeReload = await text('#exam-timer');
        const progressBefore = await text('#exam-progress');
        await send('Page.reload', { ignoreCache: true });
        await waitFor(`document.readyState === 'complete' && (document.body.dataset.view === 'exam' || !document.getElementById('view-exam').hidden) && document.querySelectorAll('#exam-card-list .exam-card').length === 15`, 15000, '刷新恢复 exam');
        await sleep(400);
        const restored = await evalJS(`(() => {
          const ck = id => !!document.getElementById(id)?.checked;
          const val = q => document.querySelector('.ans-text[data-q="'+q+'"]')?.value || '';
          return {
            view: document.body.dataset.view || (!document.getElementById('view-exam').hidden ? 'exam' : null),
            q1D: ck('q1-D'), q4A: ck('q4-A'), q7any: document.querySelectorAll('.exam-card[data-q="7"] input[type=radio]:checked').length,
            q8A: ck('q8-A'), q8B: ck('q8-B'), q8C: ck('q8-C'), q8D: ck('q8-D'),
            q9B: ck('q9-B'), q9D: ck('q9-D'), q10A: ck('q10-A'), q10B: ck('q10-B'),
            t11: val(11), t12: val(12), t15: val(15), t13: val(13), t14: val(14),
            progress: document.querySelector('#exam-progress')?.textContent.trim(),
            timer: document.querySelector('#exam-timer')?.textContent.trim(),
          };
        })()`);
        assert('步4 刷新后仍 exam', restored.view === 'exam', restored.view);
        assert('步4 Q1=D / Q4=A / Q7 未选', restored.q1D === true && restored.q4A === true && restored.q7any === 0, restored);
        assert('步4 Q8 仅 A（B/C/D 未选）', restored.q8A === true && restored.q8B === false && restored.q8C === false && restored.q8D === false, restored);
        assert('步4 Q9=B+D、Q10=A+B 恢复', restored.q9B && restored.q9D && restored.q10A && restored.q10B, restored);
        assert('步4 Q11/Q12/Q15 文本保留，Q13/Q14 仍空', restored.t11.length > 0 && restored.t12.length > 0 && restored.t15.length > 0 && restored.t13 === '' && restored.t14 === '', { t11: restored.t11.slice(0, 12), t13: restored.t13 });
        assert('步4 进度仍 12/15', norm(restored.progress).includes('12/15'), restored.progress);
        const sec = (s) => { const m = String(s || '').match(/(\d+):(\d+)/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
        assert('步4 计时未重置（非 75:00 且不回退）', norm(restored.timer) !== '75:00' && sec(restored.timer) != null && sec(restored.timer) <= sec(timerBeforeReload) + 2, { before: timerBeforeReload, after: restored.timer });
        return { progress: restored.progress, timer: restored.timer, timerBeforeReload };
      });

      // ===== 步 5 submitted-result =====
      await runStep('submitted-result', async () => {
        await click('#btn-submit', '打开交卷确认');
        await waitFor(`!document.getElementById('submit-modal').hidden`, 4000, '交卷弹层');
        const modalText = await text('#submit-modal-text');
        assert('步5 弹层含「客观题未答 1 题」', norm(modalText).includes('客观题未答1题'), modalText);
        assert('步5 弹层含「主观题未填 2 题」', norm(modalText).includes('主观题未填2题'), modalText);
        await click('#cancel-submit', '取消交卷');
        const stillExam = await evalJS(`document.getElementById('submit-modal').hidden && (document.body.dataset.view === 'exam' || !document.getElementById('view-exam').hidden)`);
        assert('步5 取消后弹层隐藏且仍在 exam', stillExam === true, stillExam);
        await click('#btn-submit', '再次打开交卷');
        await click('#confirm-submit', '确认交卷');
        await waitFor(`(document.body.dataset.view === 'result' || !document.getElementById('view-result').hidden) && document.getElementById('res-total').textContent.replace(/\\s+/g,'').includes('26/100')`, 8000, '进入结果页 26/100');
        await sleep(300);
        const result = await evalJS(`(() => {
          const g = id => document.getElementById(id)?.textContent.trim() || null;
          const card = q => document.querySelector('.result-card[data-q="'+q+'"]');
          const cardInfo = q => { const c = card(q); if (!c) return null; return { text: c.textContent.replace(/\\s+/g,' ').trim(), verdict: c.querySelector('[data-verdict-q]')?.textContent.trim() || null, your: c.querySelector('[data-your-q]')?.textContent.trim() || null }; };
          return {
            view: document.body.dataset.view || (!document.getElementById('view-result').hidden ? 'result' : null),
            objective: g('res-objective'), subjective: g('res-subjective'), total: g('res-total'),
            correct: g('res-correct'), status: g('res-status'), reviewLine: g('res-review-line'), reviewSummary: g('review-summary'),
            viewText: (document.getElementById('view-result')?.textContent || '').replace(/\\s+/g, ''),
            reviewItems: document.querySelectorAll('#review-list .review-item').length,
            q4: cardInfo(4), q8: cardInfo(8), q10: cardInfo(10), q9: cardInfo(9),
            reasonQ4: document.querySelector('.reason-select[data-q="4"]')?.value || null,
            reasonQ1Hidden: (() => { const s = document.querySelector('.reason-select[data-q="1"]'); if (!s) return null; const box = s.closest('.reason-box') || s; const cs = getComputedStyle(box); return s.hidden || box.hidden || cs.display === 'none' || cs.visibility === 'hidden' || box.getBoundingClientRect().height === 0; })(),
            reasonQ4Hidden: (() => { const s = document.querySelector('.reason-select[data-q="4"]'); if (!s) return null; const box = s.closest('.reason-box') || s; const cs = getComputedStyle(box); return s.hidden || box.hidden || cs.display === 'none' || cs.visibility === 'hidden' || box.getBoundingClientRect().height === 0; })(),
          };
        })()`);
        assert('步5 进入 result 视图', result.view === 'result', result.view);
        assert('步5 客观 26/40', norm(result.objective) === '26/40', result.objective);
        assert('步5 非选择初始 0/60', norm(result.subjective) === '0/60', result.subjective);
        assert('步5 总分 26/100', norm(result.total) === '26/100', result.total);
        const c = norm(result.correct);
        const all = c + norm(result.viewText);
        assert('步5 单选统计 对5/错1/未答1', c.includes('对5') && c.includes('错1') && c.includes('未答1'), result.correct);
        assert('步5 多选统计 全对1/部分1/错1（允许单列于 #res-correct 之外）', all.includes('全对1') && all.includes('部分1') && all.includes('错1'), { correct: result.correct, viewText: result.viewText.slice(0, 400) });
        assert('步5 Q4 判错且显示你的 A / 正确 C', !!result.q4 && /错|不正确/.test(result.q4.verdict || result.q4.text) && (result.q4.your === 'A' || /你的答案\s*A/.test(result.q4.text)) && /正确答案\s*C/.test(result.q4.text), result.q4);
        assert('步5 Q8 判「部分 +2」', !!result.q8 && /部分/.test(result.q8.text) && /(\+?\s*2\s*分|2\s*\/\s*4|得\s*2|\+2)/.test(result.q8.text), result.q8);
        assert('步5 Q10 判错（错选 0 分）', !!result.q10 && /错|0\s*分/.test((result.q10.verdict || '') + result.q10.text), result.q10);
        assert('步5 Q9 全对 4 分', !!result.q9 && /全对|正确/.test(result.q9.text) && /4\s*分/.test(result.q9.text), result.q9);
        assert('步5 回炉清单 4 项（Q4/Q7/Q8/Q10）', result.reviewItems === 4, result.reviewItems);
        const reviewText = await text('#review-list');
        for (const q of [4, 7, 8, 10]) assert(`步5 回炉清单含 Q${q}`, reviewText.replace(/\s+/g, '').includes('Q' + q), reviewText.slice(0, 300));
        assert('步5 回炉清单不含 Q9（全对）', !reviewText.replace(/\s+/g, '').includes('Q9'), reviewText.slice(0, 300));
        assert('步5 #res-review-line 待回炉 4 / 已通过 0', norm(result.reviewLine).includes('待回炉4') && norm(result.reviewLine).includes('已通过0'), result.reviewLine);
        if (result.reviewSummary) assert('步5 #review-summary 待回炉 4 · 已通过 0', norm(result.reviewSummary).includes('待回炉4') && norm(result.reviewSummary).includes('已通过0'), result.reviewSummary);
        assert('步5 错因框：Q1 隐藏、Q4 显示', result.reasonQ1Hidden === true && result.reasonQ4Hidden === false, { q1: result.reasonQ1Hidden, q4: result.reasonQ4Hidden });
        screenshots.push(await screenshot('edge-result.png'));
        return result;
      });

      // ===== 步 6 retest-flow（Q4 错一次对一次；Q8 部分再全对） =====
      await runStep('retest-flow', async () => {
        // ---- Q4 ----
        await setValue('.reason-select[data-q="4"]', 'careless');
        await sleep(120);
        assert('步6 Q4 错因选中 careless 并回显', (await evalJS(`document.querySelector('.reason-select[data-q="4"]').value`)) === 'careless', 'careless');
        const q4item = await reviewItem(4);
        assert('步6 Q4 回炉项有复测按钮', !!q4item && q4item.hasBtn && q4item.disabled !== true, q4item);
        assert('步6 点击 Q4 review-done-btn 打开复测', (await openReview(4)) === true, 'open Q4');
        await waitFor(`!document.getElementById('retest-modal').hidden`, 4000, 'Q4 复测弹层');
        const q4modal = await evalJS(`(() => {
          const title = document.getElementById('retest-title')?.textContent.trim() || '';
          const sub = document.getElementById('retest-sub')?.textContent.trim() || '';
          const root = document.getElementById('retest-question');
          return {
            title, sub,
            radios: root.querySelectorAll('input[type="radio"][name="retest-q4"]').length,
            figs: root.querySelectorAll('figure.fig').length,
            figSrc: root.querySelector('figure.fig img.fig-img')?.getAttribute('src') || null,
            hasStem: !!root.querySelector('.stem'),
          };
        })()`);
        assert('步6 Q4 标题含 Q4/单选/4 分', /Q4/.test(q4modal.title) && /单选/.test(q4modal.title) && /4\s*分/.test(q4modal.title), q4modal.title);
        assert('步6 Q4 副标题含原定复测日（24h 本地日期）', /原定复测\s*2027-01-03/.test(q4modal.sub) || /2027-01-03/.test(q4modal.sub), q4modal.sub);
        assert('步6 Q4 克隆题干含 figure doc-0004 与 4 个 retest-q4 radio', q4modal.figs === 1 && /doc-0004\.png$/.test(q4modal.figSrc || '') && q4modal.radios === 4 && q4modal.hasStem, q4modal);

        // 空提交
        const submitDisabledEmpty = await evalJS(`document.getElementById('retest-submit').disabled`);
        if (submitDisabledEmpty !== true) await click('#retest-submit', 'Q4 空提交');
        const warn = await text('#retest-feedback');
        const stWarn = await storage();
        const recWarn = findReviewRecord(stWarn, 4);
        assert('步6 Q4 未选提交被拦截（请先选择类提示或按钮禁用）且 attempts 不增', submitDisabledEmpty === true || /请先选择|请选择|选择/.test(warn || ''), { disabled: submitDisabledEmpty, warn });
        assert('步6 Q4 空提交不产生 attempt', !recWarn || !Array.isArray(recWarn.attempts) || recWarn.attempts.length === 0, recWarn);

        // 错选 B
        await evalJS(`document.querySelector('#retest-question input[type="radio"][value="B"]').click(); true`);
        await click('#retest-submit', 'Q4 错选 B 提交');
        await sleep(150);
        const failFb = await text('#retest-feedback');
        let st1 = await storage();
        let rec1 = findReviewRecord(st1, 4);
        assert('步6 Q4 选 B 未通过（反馈含未通过/错误）', /未通过|错误|不正确/.test(failFb || ''), failFb);
        assert('步6 Q4 第 1 次 attempt：picked=B score=0 passed=false', rec1 ? rec1.attempts?.length === 1 && rec1.attempts[0].passed === false && /B/.test(String(rec1.attempts[0].picked ?? rec1.attempts[0].choice ?? '')) : /第\s*1\s*次/.test(failFb || ''), rec1 || failFb);

        // 选 C 通过
        await evalJS(`document.querySelector('#retest-question input[type="radio"][value="C"]').click(); true`);
        await click('#retest-submit', 'Q4 选 C 提交');
        await sleep(150);
        const passFb = await text('#retest-feedback');
        const submitState = await evalJS(`({ disabled: document.getElementById('retest-submit').disabled, text: document.getElementById('retest-submit').textContent.trim() })`);
        st1 = await storage();
        rec1 = findReviewRecord(st1, 4);
        assert('步6 Q4 选 C 通过（反馈含通过且非未通过）', /通过/.test(passFb || '') && !/未通过/.test(passFb || ''), passFb);
        assert('步6 Q4 attempts=2 且 passed=true', rec1 ? rec1.attempts?.length === 2 && rec1.passed === true : /第\s*2\s*次/.test(passFb || ''), rec1 || passFb);
        assert('步6 Q4 通过后提交按钮禁用/文案已通过', submitState.disabled === true && /已通过/.test(submitState.text), submitState);
        screenshots.push(await screenshot('edge-retest-pass.png'));

        await click('#retest-close', '关闭 Q4 复测');
        await waitFor(`document.getElementById('retest-modal').hidden`, 4000, 'Q4 弹层关闭');
        const cloneChildren = await evalJS(`document.getElementById('retest-question').children.length`);
        assert('步6 关闭后 #retest-question 克隆子节点=0', cloneChildren === 0, cloneChildren);

        // ---- Q8 多选 ----
        await setValue('.reason-select[data-q="8"]', 'concept');
        await sleep(120);
        assert('步6 Q8 错因选中 concept', (await evalJS(`document.querySelector('.reason-select[data-q="8"]').value`)) === 'concept', 'concept');
        assert('步6 点击 Q8 review-done-btn 打开复测', (await openReview(8)) === true, 'open Q8');
        await waitFor(`!document.getElementById('retest-modal').hidden`, 4000, 'Q8 复测弹层');
        const q8modal = await evalJS(`(() => {
          const title = document.getElementById('retest-title')?.textContent.trim() || '';
          const root = document.getElementById('retest-question');
          return { title, checks: root.querySelectorAll('input[type="checkbox"][name="retest-q8"]').length, figs: root.querySelectorAll('figure.fig').length };
        })()`);
        assert('步6 Q8 标题含 Q8/多选/4 分，4 个 checkbox', /Q8/.test(q8modal.title) && /多选/.test(q8modal.title) && /4\s*分/.test(q8modal.title) && q8modal.checks === 4, q8modal);

        await evalJS(`document.querySelector('#retest-question input[type="checkbox"][value="A"]').click(); true`);
        await click('#retest-submit', 'Q8 仅选 A 提交（部分 2 分）');
        await sleep(150);
        const partialFb = await text('#retest-feedback');
        let st8 = await storage();
        let rec8 = findReviewRecord(st8, 8);
        assert('步6 Q8 仅 A 判部分（2 分）且不算通过', /部分/.test(partialFb || '') && /得\s*2\s*分/.test(partialFb || '') && /未通过尝试|不算通过|记为一次未通过/.test(partialFb || '') && !/复测通过/.test(partialFb || ''), partialFb);
        assert('步6 Q8 第 1 次 attempt：picked=A score=2 passed=false', rec8 ? rec8.attempts?.length === 1 && rec8.attempts[0].passed === false && Number(rec8.attempts[0].score ?? rec8.attempts[0].points) === 2 : /第\s*1\s*次/.test(partialFb || ''), rec8 || partialFb);

        await evalJS(`(() => { const root = document.getElementById('retest-question'); for (const k of ['A','C']) { const el = root.querySelector('input[type="checkbox"][value="'+k+'"]'); if (el && !el.checked) el.click(); } return Array.from(root.querySelectorAll('input[type="checkbox"]:checked')).map(i => i.value).sort().join(''); })()`);
        await click('#retest-submit', 'Q8 选 A+C 提交（全对）');
        await sleep(150);
        const pass8Fb = await text('#retest-feedback');
        st8 = await storage();
        rec8 = findReviewRecord(st8, 8);
        assert('步6 Q8 选 AC 全对通过（attempts=2 passed=true）', /通过/.test(pass8Fb || '') && !/未通过/.test(pass8Fb || '') && (rec8 ? rec8.attempts?.length === 2 && rec8.passed === true : /第\s*2\s*次/.test(pass8Fb || '')), { fb: pass8Fb, rec: rec8 });
        await click('#retest-close', '关闭 Q8 复测');
        await waitFor(`document.getElementById('retest-modal').hidden`, 4000, 'Q8 弹层关闭');
        const clone8 = await evalJS(`document.getElementById('retest-question').children.length`);
        assert('步6 Q8 关闭后克隆子节点=0', clone8 === 0, clone8);

        const line = await text('#res-review-line');
        const summary = await text('#review-summary');
        assert('步6 回炉行 待回炉 2 / 已通过 2', norm(line).includes('待回炉2') && norm(line).includes('已通过2'), line);
        if (summary) assert('步6 回炉摘要 待回炉 2 · 已通过 2', norm(summary).includes('待回炉2') && norm(summary).includes('已通过2'), summary);
        return { q4pass: passFb, q8pass: pass8Fb, line, summary };
      });

      // ===== 步 7 refresh-result-restore（自评夹取 + 刷新保持） =====
      await runStep('refresh-result-restore', async () => {
        await setValue('.self-score[data-q="11"]', '99');
        await sleep(180);
        const q11val = await evalJS(`document.querySelector('.self-score[data-q="11"]').value`);
        const subj1 = await text('#res-subjective');
        const total1 = await text('#res-total');
        assert('步7 Q11 输入 99 夹到 8，非选择 8/60、总分 34/100', q11val === '8' && norm(subj1) === '8/60' && norm(total1) === '34/100', { q11val, subj1, total1 });

        await setValue('.self-score[data-q="12"]', '6');
        await sleep(180);
        const subj2 = await text('#res-subjective');
        const total2 = await text('#res-total');
        assert('步7 Q12=6 → 14/60、40/100', norm(subj2) === '14/60' && norm(total2) === '40/100', { subj2, total2 });

        await setValue('.self-score[data-q="15"]', '18');
        await sleep(180);
        const subj3 = await text('#res-subjective');
        const total3 = await text('#res-total');
        assert('步7 Q15=18 → 32/60、58/100', norm(subj3) === '32/60' && norm(total3) === '58/100', { subj3, total3 });

        await send('Page.reload', { ignoreCache: true });
        await waitFor(`document.readyState === 'complete' && (document.body.dataset.view === 'result' || !document.getElementById('view-result').hidden) && document.getElementById('res-total').textContent.replace(/\\s+/g,'').includes('58/100')`, 15000, '刷新恢复结果 58/100');
        await sleep(400);
        const after = await evalJS(`(() => {
          const st = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) || 'null');
          const findRec = q => {
            if (!st) return null;
            const c = [st.review, st.reviews, st.state && st.state.review];
            for (const x of c) if (x && x[String(q)]) return x[String(q)];
            return null;
          };
          return {
            view: document.body.dataset.view || (!document.getElementById('view-result').hidden ? 'result' : null),
            total: document.getElementById('res-total')?.textContent.trim(),
            subjective: document.getElementById('res-subjective')?.textContent.trim(),
            line: document.getElementById('res-review-line')?.textContent.trim(),
            q4reason: document.querySelector('.reason-select[data-q="4"]')?.value || null,
            q8reason: document.querySelector('.reason-select[data-q="8"]')?.value || null,
            q11score: document.querySelector('.self-score[data-q="11"]')?.value || null,
            q12score: document.querySelector('.self-score[data-q="12"]')?.value || null,
            q15score: document.querySelector('.self-score[data-q="15"]')?.value || null,
            q4passed: findRec(4)?.passed ?? null,
            q8passed: findRec(8)?.passed ?? null,
          };
        })()`);
        assert('步7 刷新后仍 result 且 58/100、32/60', after.view === 'result' && norm(after.total) === '58/100' && norm(after.subjective) === '32/60', after);
        assert('步7 自评值保持 8/6/18', after.q11score === '8' && after.q12score === '6' && after.q15score === '18', after);
        assert('步7 Q4/Q8 错因保持 careless/concept', after.q4reason === 'careless' && after.q8reason === 'concept', { q4: after.q4reason, q8: after.q8reason });
        const passedReadable = after.q4passed !== null && after.q8passed !== null;
        const passedOk = !passedReadable || (after.q4passed === true && after.q8passed === true);
        assert('步7 Q4/Q8 passed 保持 true（localStorage 可读时必须均为 true；不可读则由回炉行断言兜底）', passedOk, { q4: after.q4passed, q8: after.q8passed });
        assert('步7 刷新后回炉行仍 待回炉 2 / 已通过 2', norm(after.line).includes('待回炉2') && norm(after.line).includes('已通过2'), after.line);
        return after;
      });

      // ===== 步 8 restart-cleared =====
      await runStep('restart-cleared', async () => {
        await click('#btn-restart', '打开重做确认');
        await waitFor(`!document.getElementById('restart-modal').hidden`, 4000, '重做弹层');
        await click('#confirm-restart', '确认重做');
        await waitFor(`document.body.dataset.view === 'entry' || (!document.getElementById('view-entry').hidden && document.getElementById('view-exam').hidden)`, 6000, '回到入口');
        await sleep(250);
        const after = await evalJS(`(() => {
          const raw = localStorage.getItem(${JSON.stringify(STORAGE_KEY)});
          let parsed = null;
          try { parsed = raw ? JSON.parse(raw) : null; } catch (e) {}
          const answerKeys = ['answers', 'choices', 'texts', 'selfScores', 'reasons', 'review', 'reviews'];
          const emptyish = parsed == null || answerKeys.every(k => { const v = parsed[k]; return v == null || (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0) || (Array.isArray(v) && v.length === 0); });
          return {
            view: document.body.dataset.view || (!document.getElementById('view-entry').hidden ? 'entry' : null),
            progress: document.querySelector('#exam-progress')?.textContent.trim(),
            checked: document.querySelectorAll('#exam-card-list input.choice-input:checked').length,
            filled: Array.from(document.querySelectorAll('.ans-text')).filter(t => t.value.trim()).length,
            timer: document.querySelector('#exam-timer')?.textContent.trim(),
            raw,
            emptyish,
          };
        })()`);
        assert('步8 回到 entry 视图', after.view === 'entry', after.view);
        assert('步8 进度 0/15、无选中、文字框空', norm(after.progress).includes('0/15') && after.checked === 0 && after.filled === 0, after);
        assert('步8 计时复位 75:00', norm(after.timer) === '75:00', after.timer);
        assert('步8 localStorage 键被清或值为空', after.raw === null || after.emptyish === true, after.raw);
        return after;
      });

      assert('运行期无未捕获页面异常', pageErrors.length === 0, pageErrors.slice(0, 3));
      assert('运行期无 console error（favicon 已过滤）', consoleErrors.length === 0, consoleErrors.slice(0, 3));
    } finally {
      cdp.close();
      try { proc.kill(); } catch (e) {}
      try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
    }
    return { browser: browserVersion, steps, screenshots, durationMs: Date.now() - startedAt, holder: runtimeHolder };
  })();
}
let runtimeHolder = null;

// ---------- --dry：仅验证 CDP 驱动（启动—采集—截图），不跑断言/不写 PKG_DIR ----------
async function dryRun() {
  fs.mkdirSync(SCREEN_DIR, { recursive: true });
  const { proc, userDir, wsUrl } = await launch();
  const cdp = new CDP(wsUrl);
  await cdp.connect();
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (m, p) => cdp.send(m, p, sessionId);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 980, deviceScaleFactor: 1, mobile: false });
  const evalJS = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    return res.result.value;
  };
  const out = { pkg: PKG_DIR, index: INDEX, startedAt: new Date().toISOString(), checks: {} };
  try {
    await send('Page.navigate', { url: INDEX_URL });
    const t0 = Date.now();
    while (Date.now() - t0 < 15000) {
      if (await evalJS(`document.readyState === 'complete' && !!document.getElementById('btn-start')`)) break;
      await sleep(100);
    }
    out.checks.entry = await evalJS(`(() => ({ title: document.title, view: document.body.dataset.view || null, cards: document.querySelectorAll('#exam-card-list .exam-card').length, nav: document.querySelectorAll('#qnav .qnav-btn').length, timer: document.querySelector('#exam-timer')?.textContent.trim() || null, h1: document.querySelector('h1')?.textContent.trim() || null }))()`);
    const shot1 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SCREEN_DIR, 'dry-entry.png'), Buffer.from(shot1.data, 'base64'));
    await evalJS(`document.getElementById('btn-start')?.click(); true`);
    await sleep(1600);
    out.checks.exam = await evalJS(`(() => ({ view: document.body.dataset.view || null, timer: document.querySelector('#exam-timer')?.textContent.trim() || null, progress: document.querySelector('#exam-progress')?.textContent.trim() || null, visibleCards: Array.from(document.querySelectorAll('#exam-card-list .exam-card')).filter(c => !c.hidden && c.getBoundingClientRect().height > 0).map(c => c.getAttribute('data-q')) }))()`);
    const shot2 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SCREEN_DIR, 'dry-exam.png'), Buffer.from(shot2.data, 'base64'));
    out.ok = true;
  } catch (e) {
    out.ok = false;
    out.error = String(e && e.stack || e);
  } finally {
    cdp.close();
    try { proc.kill(); } catch (e) {}
    try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
  }
  fs.writeFileSync(REPORT, JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log('DRY RUN', out.ok ? 'OK' : 'FAIL', REPORT);
  console.log(JSON.stringify(out.checks, null, 2));
  process.exit(out.ok ? 0 : 1);
}

async function main() {
  let staticResult = null;
  let runtime = null;
  try {
    staticResult = staticChecks();
    runtime = await runtimeChecks(staticResult);
    // 「全部断言通过」必须在写报告前计入 items
    assert('全部断言通过', assertions.every((a) => a.ok), assertions.filter((a) => !a.ok).map((a) => a.name));
    const report = {
      schema: 'p209/exam-verify-report/v1',
      ok: true,
      tool: 'verify.mjs (v43-验收草案)',
      version: VERSION,
      checkedAt: new Date().toISOString(),
      pkg: PKG_DIR,
      assertions: assertions.length,
      assertionsPassed: assertions.filter((a) => a.ok).length,
      items: assertions,
      failed: [],
      static: {
        pins: PINS,
        hashes: staticResult.h,
        counts: staticResult.counts,
        model: {
          schema: staticResult.model.schema,
          answerKey: staticResult.model.exam?.answerKey || staticResult.model.answerKey,
          questions: (staticResult.model.questions || staticResult.model.items || []).length,
        },
      },
      runtime: {
        browser: runtime.browser,
        steps: runtime.steps,
        screenshots: runtime.screenshots,
        durationMs: runtime.durationMs,
      },
      reports: {
        build: { path: BUILD_REPORT, exists: fs.existsSync(BUILD_REPORT), sha256: staticResult.h.buildReport },
        verify: { path: REPORT },
      },
    };
    fs.mkdirSync(path.dirname(REPORT), { recursive: true });
    fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8');
    console.log(`P209_V43_WULI_EXAM_VERIFY PASS ${assertions.length}/${assertions.length}`);
    console.log('runtimeSteps', runtime.steps.length, 'screenshots', runtime.screenshots.length, 'ms', runtime.durationMs);
    for (const s of runtime.screenshots) console.log('shot', s.file, s.bytes);
    process.exit(0);
  } catch (err) {
    const first = assertions.find((a) => !a.ok);
    console.error('P209_V43_WULI_EXAM_VERIFY FAIL');
    console.error('首条失败：', first ? first.name + ' observed=' + JSON.stringify(first.observed) : err && err.message);
    console.error(err && err.stack ? err.stack : err);
    try {
      fs.mkdirSync(path.dirname(REPORT), { recursive: true });
      fs.writeFileSync(REPORT, JSON.stringify({
        schema: 'p209/exam-verify-report/v1',
        ok: false,
        tool: 'verify.mjs (v43-验收草案)',
        version: VERSION,
        checkedAt: new Date().toISOString(),
        pkg: PKG_DIR,
        assertions: assertions.length,
        assertionsPassed: assertions.filter((a) => a.ok).length,
        items: assertions,
        failed: assertions.filter((a) => !a.ok).map((a) => ({ name: a.name, observed: a.observed })),
        firstFailure: first ? { name: first.name, observed: first.observed } : String(err && err.message || err),
        static: staticResult ? { hashes: staticResult.h, counts: staticResult.counts } : null,
        runtime: runtime ? { browser: runtime.browser, steps: runtime.steps, screenshots: runtime.screenshots } : (runtimeHolder ? { browser: runtimeHolder.browser, steps: runtimeHolder.steps, screenshots: runtimeHolder.screenshots } : { steps: [] }),
        reports: { build: { path: BUILD_REPORT, exists: fs.existsSync(BUILD_REPORT) }, verify: { path: REPORT } },
      }, null, 2) + '\n', 'utf8');
    } catch (e) {}
    process.exit(1);
  }
}

if (DRY) {
  dryRun().catch((e) => { console.error('DRY FAIL', e); process.exit(1); });
} else {
  main();
}
