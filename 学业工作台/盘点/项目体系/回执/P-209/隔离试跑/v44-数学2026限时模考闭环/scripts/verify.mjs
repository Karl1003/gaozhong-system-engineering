// v44 · 2026 湖北数学 HB-001 整卷限时模考 + 回炉复测闭环 · verify.mjs（子智能体 C 验收草案）
// 契约：隔离试跑/v44-数学2026限时模考闭环/SPEC.md §1/§2/§3/§4/§5/§7/§8
// 用法：node verify.mjs [PKG_DIR] [--dry]
//   默认 PKG_DIR = path.resolve(HERE, '..')（集成时复制到 隔离试跑/v44.../scripts/ 下运行）
//   --dry：跳过全部静态断言与 build 复跑，仅用 Edge CDP 对 PKG_DIR/index.html 做启动—采集—截图干跑；
//          干跑产物只写本草案目录 reports-dry/，不写 PKG_DIR（用于对 v43 旧包验证驱动代码）。
// 纪律：只读 DOM / 属性 / localStorage / document.title；不读页面内部 JS 变量；不联网；不跑 git。
// 勘误同步（主对话 2027-01-02）：MD 行号 单选 L39 / 多选 L73 / 填空 L91 / 解答 L99；
//   步3/4 进度=13/19（7 单选+3 多选+3 文本）；题干字数 16—406（最小 Q9）。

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

// ---------- 常量（全部来自 SPEC §1/§2/§5/§7/§8 + 主对话勘误，不得擅改） ----------
const VERSION = 'v44-shuxue2026-exam-v1';
const STORAGE_KEY = 'p209-v44-shuxue2026-exam-v1';
const BASE_DATE = '2027-01-02';
const EXAM_ID = 'HB-001-2026-shuxue';
const DURATION_MIN = 120;
const DURATION_MS = 7200000;
const TOTAL_SCORE = 150;
const OBJECTIVE_SCORE = 58;
const SUBJECTIVE_SCORE = 92;
const EXPECT_SCORES = [5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 5, 5, 5, 13, 15, 15, 17, 17];
const EXPECT_KINDS = ['choice', 'choice', 'choice', 'choice', 'choice', 'choice', 'choice', 'choice', 'multi', 'multi', 'multi', 'fill', 'fill', 'fill', 'subjective', 'subjective', 'subjective', 'subjective', 'subjective'];
const EXPECT_ANSWER_KINDS = [
  ...Array(8).fill('single-choice'), ...Array(3).fill('multi-choice'),
  ...Array(3).fill('fill-in'), ...Array(5).fill('reference-answer'),
];
const SINGLE_ANSWERS = ['B', 'A', 'C', 'D', 'D', 'B', 'B', 'A'];
const MULTI_ANSWERS = ['ACD', 'BC', 'BCD'];
const ANSWER_KEY = 'B,A,C,D,D,B,B,A | ACD,BC,BCD';
const SELF_SCORE_MAX = { 12: '5', 13: '5', 14: '5', 15: '13', 16: '15', 17: '15', 18: '17', 19: '17' };
const REASON_CODES = ['reading', 'concept', 'calc', 'method', 'careless', 'time'];
const OLD_WORDS = ['75:00', '75 分钟', '/100', '100 分', 'v43', '物理', 'HB-005', 'wuli', '第77棒', '4500000', 'D,C,B,C,C,B,B', 'AC,BD,AD'];
// 注：不放 '/100'——判分四舍五入代码含 `*100)/100`（压缩后可能成 /100），会误红；旧「100 分」由可见文本 OLD_WORDS 查。
const OLD_NUMERIC_RAW = ['75:00', '4500000', 'HB-005', 'wuli'];
const ENTRY_PHRASES = [
  ['多选全对 6 分', '全对6分'],
  ['比例部分分 6×选对个数÷正确项数', '6×选对个数'],
  ['待核官方评分细则', '待核官方评分细则'],
  ['填空解答 8 题 92 分整题自评', '92分'],
  ['整题自评', '整题自评'],
  ['只写本地', '只写本地'],
  ['不写 P-204', 'P-204'],
  ['填空与解答不进复测', '不进复测'],
  ['v44 版本', 'v44'],
  ['第78棒', '第78棒'],
  ['隔离样板', '隔离样板'],
];

const IMAGE_PIN = { file: 'doc-0115.png', question: 15, bytes: 98952, sha256: '13c4acaddbd21c1253e72357ab2b5ea1fd10ea6ab818e72296844350456315a5' };
const PINS = {
  bank: { bytes: 58230, sha256: '4bbca92f6456417e8c00b8f79f0189f9211ce942dea6b9a4a2cf55acd1b28a89' },
  md: { bytes: 67521, sha256: 'a0a52ca66eff521c7d9f7bbc51b67b49b6d11fa2c866b9da76b0615d3e411a2d' },
  image: { bytes: 98952, sha256: '13c4acaddbd21c1253e72357ab2b5ea1fd10ea6ab818e72296844350456315a5' },
  katexJs: { bytes: 275414, sha256: 'e6bfe5deebd4c7ccd272055bab63bd3ab2c73b907b6e6a22d352740a81381fd4' },
  katexCss: { bytes: 23335, sha256: '717bc9ae7853b61f0f76455dddf0ecd4f527a783f42de2ac24684899c1c46258' },
  fonts: { count: 20, bytes: 259792 },
};

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s == null ? '' : s).replace(/\s+/g, '');
const basename = (p) => String(p || '').split(/[\\/]/).pop();

function findRepoRoot(start) {
  let d = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(d, '学业工作台', 'content', 'quiz', 'banks', 'gk2026-hb-SX.json'))) return d;
    const parent = path.dirname(d);
    if (parent === d) return null;
    d = parent;
  }
}
const REPO = findRepoRoot(HERE);
if (!REPO) throw new Error('向上找不到仓库根（缺 学业工作台/content/quiz/banks/gk2026-hb-SX.json），HERE=' + HERE);

const SRC_BANK = path.join(REPO, '学业工作台', 'content', 'quiz', 'banks', 'gk2026-hb-SX.json');
const SRC_MD = path.join(REPO, '数据收集', '题库与真题', '真题Markdown库-2026-12-20', 'papers', 'HB', 'HB-001_2026年全国1卷数学高考真题含详解.md');
const SRC_IMAGE = path.join(REPO, '数据收集', '题库与真题', '真题Markdown库-2026-12-20', 'images', 'HB-001', IMAGE_PIN.file);
const SRC_KATEX_JS = path.join(REPO, '学业工作台', '应用', 'vendor', 'katex', 'katex.min.js');
const SRC_KATEX_CSS = path.join(REPO, '学业工作台', '应用', 'vendor', 'katex', 'katex.min.css');
const SRC_FONTS_DIR = path.join(REPO, '学业工作台', '应用', 'vendor', 'katex', 'fonts');

// 集成布局：PKG_DIR/scripts/build.mjs（verify 与 build 同目录）；兼容从草案目录指向 B 草案包
const BUILD_CANDIDATES = [path.join(PKG_DIR, 'scripts', 'build.mjs'), path.join(HERE, 'build.mjs')];
const BUILD = BUILD_CANDIDATES.find((p) => fs.existsSync(p)) || BUILD_CANDIDATES[0];
const INDEX = path.join(PKG_DIR, 'index.html');
const DATA = path.join(PKG_DIR, 'data', 'exam-model-v1.json');
const BUILD_REPORT = path.join(PKG_DIR, 'reports', 'build-report.json');
const ASSETS_DIR = path.join(PKG_DIR, 'assets');
const SCREEN_DIR = DRY ? path.join(DRAFT_ROOT, 'reports-dry') : path.join(PKG_DIR, 'reports');
const REPORT = DRY ? path.join(DRAFT_ROOT, 'reports-dry', 'dry-report.json') : path.join(PKG_DIR, 'reports', 'verify-report.json');
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const INDEX_URL = pathToFileURL(INDEX).href;

// ---------- 断言收集（收集 + 首条失败即抛；section 捕获后继续后续组，报告仍写 items） ----------
const assertions = [];
function record(name, ok, observed) {
  assertions.push({ name, ok: !!ok, observed: observed === undefined ? null : observed });
  return !!ok;
}
function assert(name, cond, observed) {
  if (!record(name, cond, observed)) throw new Error(`断言失败：${name} observed=${JSON.stringify(observed)}`);
}
function section(name, fn) {
  try { fn(); }
  catch (e) {
    record(`【${name}】组执行中断：${String(e && e.message || e)}`, false, String(e && e.stack || e).slice(0, 800));
  }
}
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

// ---------- 通用文本/HTML 工具（纯函数，供临时解析器自测导入） ----------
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
function parseAttrs(s) {
  const o = {};
  const re = /([\w:-]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+)))?/gi;
  let m;
  while ((m = re.exec(s))) o[m[1].toLowerCase()] = m[3] != null ? m[3] : (m[4] != null ? m[4] : (m[5] != null ? m[5] : ''));
  return o;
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
const hasHidden = (t) => !!t && Object.prototype.hasOwnProperty.call(t.attrs || {}, 'hidden');
const hasClass = (attrs, cls) => new RegExp('(^|\\s)' + cls + '(\\s|$)').test(attrs.class || '');
function stripNonVisible(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<annotation\b[\s\S]*?<\/annotation>/gi, '')
    .replace(/\saria-label="[^"]*"/gi, '');
}
// 删除 class 含指定 token 的成对 span（KaTeX 外层 .tex 包裹），用于「.tex 外无裸公式命令」检查
function stripClassSpans(html, cls) {
  const tagRe = /<(\/?)(span)\b([^>]*)>/gi;
  const stack = [];
  const ranges = [];
  let m;
  while ((m = tagRe.exec(html))) {
    const closing = m[1] === '/';
    if (!closing) {
      const attrs = m[3] || '';
      const isTarget = new RegExp('\\bclass\\s*=\\s*(["\'])([^"\']*\\b' + cls + '\\b[^"\']*)\\1', 'i').test(attrs);
      stack.push({ start: m.index, isTarget });
    } else {
      const top = stack.pop();
      if (top && top.isTarget) ranges.push([top.start, m.index + m[0].length]);
    }
  }
  if (!ranges.length) return html;
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push(r.slice());
  }
  let out = '', last = 0;
  for (const [s, e] of merged) { out += html.slice(last, s); last = e; }
  out += html.slice(last);
  return out;
}
function countOuterKatexSpans(visibleHtml) {
  return scanTags(visibleHtml, 'span').filter((a) => String(a.class || '').split(/\s+/).includes('katex')).length;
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

// ---------- CDP 驱动（继承 v43：随机端口=0、无头、1280×980、file://） ----------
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
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v44-cdp-'));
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

// =====================================================================
// 静态断言（6 组；目标 70—110 条调用点，聚合断言明细进 observed）
// =====================================================================
function staticChecks() {
  const result = { h: null, counts: {}, model: null, buildReport: null, html: '', visibleHtml: '', bank: null };

  // ---------- G1 pins + build 确定性 ----------
  section('G1-pins与构建确定性', () => {
    const requiredFiles = [['index.html', INDEX], ['exam-model', DATA], ['build-report', BUILD_REPORT], ['题库', SRC_BANK], ['源 MD', SRC_MD], ['KaTeX-JS', SRC_KATEX_JS], ['KaTeX-CSS', SRC_KATEX_CSS], ['题图', SRC_IMAGE]];
    const missingFiles = requiredFiles.filter(([, p]) => !fs.existsSync(p)).map(([label, p]) => ({ label, p }));
    assert('【G1】前置文件全部存在（index/model/build-report/题库/MD/KaTeX/题图）', missingFiles.length === 0, missingFiles);
    assert('【G1】scripts/build.mjs 存在（集成时与 verify.mjs 同目录）', fs.existsSync(BUILD), BUILD);

    let h = null;
    if (fs.existsSync(BUILD) && fs.existsSync(DATA) && fs.existsSync(INDEX) && fs.existsSync(BUILD_REPORT)) {
      const run1 = spawnSync(process.execPath, [BUILD], { encoding: 'utf8' });
      assert('【G1】build 第一次运行 exit 0', run1.status === 0, (run1.stderr || run1.stdout || '').slice(-800));
      h = {
        data: sha256(fs.readFileSync(DATA)),
        html: sha256(fs.readFileSync(INDEX)),
        buildReport: sha256(fs.readFileSync(BUILD_REPORT)),
      };
      const run2 = spawnSync(process.execPath, [BUILD], { encoding: 'utf8' });
      assert('【G1】build 第二次运行 exit 0', run2.status === 0, (run2.stderr || run2.stdout || '').slice(-800));
      assert('【G1】两次构建 data 哈希一致（确定性）', h.data === sha256(fs.readFileSync(DATA)), h.data);
      assert('【G1】两次构建 index.html 哈希一致（确定性）', h.html === sha256(fs.readFileSync(INDEX)), h.html);
      assert('【G1】两次构建 build-report 哈希一致（确定性）', h.buildReport === sha256(fs.readFileSync(BUILD_REPORT)), h.buildReport);
    } else {
      record('【G1】build 复跑与三哈希比对（产物缺失，跳过）', false, 'build.mjs 或产物缺失');
    }
    result.h = h;

    const bankBuf = fs.readFileSync(SRC_BANK);
    assert('【G1】题库 JSON 字节数 pin（58230）', bankBuf.length === PINS.bank.bytes, { bytes: bankBuf.length });
    assert('【G1】题库 JSON sha256 pin', sha256(bankBuf) === PINS.bank.sha256, sha256(bankBuf));
    const mdBuf = fs.readFileSync(SRC_MD);
    assert('【G1】HB-001 源 MD 字节数 pin（67521）', mdBuf.length === PINS.md.bytes, { bytes: mdBuf.length });
    assert('【G1】HB-001 源 MD sha256 pin', sha256(mdBuf) === PINS.md.sha256, sha256(mdBuf));
    const imgBuf = fs.readFileSync(SRC_IMAGE);
    assert('【G1】doc-0115.png 字节数 pin（98952）', imgBuf.length === PINS.image.bytes, { bytes: imgBuf.length });
    assert('【G1】doc-0115.png sha256 pin（13c4acad…5315a5）', sha256(imgBuf) === PINS.image.sha256, sha256(imgBuf));
    const kjsBuf = fs.readFileSync(SRC_KATEX_JS);
    assert('【G1】katex.min.js 字节/sha pin（275414）', kjsBuf.length === PINS.katexJs.bytes && sha256(kjsBuf) === PINS.katexJs.sha256, { bytes: kjsBuf.length, sha: sha256(kjsBuf) });
    const kcssBuf = fs.readFileSync(SRC_KATEX_CSS);
    assert('【G1】katex.min.css 字节/sha pin（23335）', kcssBuf.length === PINS.katexCss.bytes && sha256(kcssBuf) === PINS.katexCss.sha256, { bytes: kcssBuf.length, sha: sha256(kcssBuf) });
    const fontFiles = fs.existsSync(SRC_FONTS_DIR) ? fs.readdirSync(SRC_FONTS_DIR).filter((f) => f.endsWith('.woff2')) : [];
    const fontBytes = fontFiles.reduce((a, f) => a + fs.statSync(path.join(SRC_FONTS_DIR, f)).size, 0);
    assert('【G1】vendor woff2 20 个合计 259792 B', fontFiles.length === PINS.fonts.count && fontBytes === PINS.fonts.bytes, { count: fontFiles.length, bytes: fontBytes });

    const mdText = mdBuf.toString('utf8');
    const mdLines = mdText.split(/\r?\n/);
    const mdRule = {
      singleL39: /一,选择题：本题共8小题,每小题5分,共40分/.test(mdLines[38] || ''),
      multiL73: mdLines[72] || '',
      fillL91: /三,填空题：本题共3小题,每小题5分,共15分/.test(mdLines[90] || ''),
      subjL99: /四,解答题：本题共5小题,共77分/.test(mdLines[98] || ''),
    };
    assert('【G1】源 MD 四大题行位与原句（单选 L39 / 多选 L73 / 填空 L91 / 解答 L99）',
      mdRule.singleL39 && mdRule.fillL91 && mdRule.subjL99 && mdRule.multiL73.includes('全部选对的得6分,部分选对的得部分分,有选错的得0分'),
      { L39: mdLines[38], L73: mdLines[72], L91: mdLines[90], L99: mdLines[98] });
  });

  // 后续组依赖产物；缺失则整段跳过（G1 已记 FAIL）
  if (!fs.existsSync(INDEX) || !fs.existsSync(DATA) || !fs.existsSync(BUILD_REPORT)) {
    record('【G2-G6】产物缺失，跳过题库/model/HTML 静态解析', false, { INDEX, DATA, BUILD_REPORT });
    return result;
  }

  const bank = JSON.parse(fs.readFileSync(SRC_BANK, 'utf8'));
  const model = readJson(DATA);
  const buildReport = readJson(BUILD_REPORT);
  const html = fs.readFileSync(INDEX, 'utf8');
  const visibleHtml = stripNonVisible(html);
  const visibleText = visibleHtml.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  // B 组提示：woff2 base64 随机串可能偶然出现 v43/数字串，原始 HTML 扫描前先剥除 data URI
  const htmlNoData = html.replace(/data:[^"')\s]+/gi, 'data:inline');
  result.bank = bank; result.model = model; result.buildReport = buildReport;
  result.html = html; result.visibleHtml = visibleHtml; result.htmlNoData = htmlNoData;

  // ---------- G2 题库守恒（事实源 gk2026-hb-SX.json） ----------
  section('G2-题库守恒', () => {
    const items = bank.items || [];
    assert('【G2】bank.schema=quiz-bank/v1，source=gk2026-hb，count=19，sourceTitle 正确',
      bank.schema === 'quiz-bank/v1' && bank.source === 'gk2026-hb' && bank.count === 19 &&
      bank.sourceTitle === '2026年湖北高考（新高考 I 卷）',
      { schema: bank.schema, source: bank.source, count: bank.count, sourceTitle: bank.sourceTitle });
    assert('【G2】items.length=19 且 n=1..19 不重不漏', items.length === 19 && items.every((it, i) => it.n === i + 1), items.map((it) => it.n).join(','));
    assert('【G2】分值序列 [5×8,6×3,5×3,13,15,15,17,17]', JSON.stringify(items.map((it) => parseScore(it.score))) === JSON.stringify(EXPECT_SCORES), items.map((it) => it.score).join('|'));
    assert('【G2】分值合计 150', items.reduce((a, it) => a + parseScore(it.score), 0) === TOTAL_SCORE, items.reduce((a, it) => a + parseScore(it.score), 0));
    assert('【G2】kind 序列 choice×8/multi×3/fill×3/subjective×5', JSON.stringify(items.map((it) => String(it.kind))) === JSON.stringify(EXPECT_KINDS), items.map((it) => it.kind).join(','));
    const typeSeq = items.map((it) => String(it.type));
    assert('【G2】type 序列 单选×8/多选×3/填空×3/解答×5',
      JSON.stringify(typeSeq) === JSON.stringify([...Array(8).fill('单选题'), ...Array(3).fill('多选题'), ...Array(3).fill('填空题'), ...Array(5).fill('解答题')]),
      typeSeq.join('|'));
    assert('【G2】单选答案 B,A,C,D,D,B,B,A', JSON.stringify(items.slice(0, 8).map((it) => String(it.answer).trim())) === JSON.stringify(SINGLE_ANSWERS), items.slice(0, 8).map((it) => it.answer).join(','));
    assert('【G2】多选答案 ACD,BC,BCD', JSON.stringify(items.slice(8, 11).map((it) => String(it.answer).trim())) === JSON.stringify(MULTI_ANSWERS), items.slice(8, 11).map((it) => it.answer).join(','));
    const fillAns = items.slice(11, 14).map((it) => String(it.answer || ''));
    assert('【G2】Q12—Q14 填空答案为 LaTeX 文本且非空（含 $ 公式）', fillAns.every((a) => a.trim().length > 0 && a.includes('$')), fillAns);
    const subjAns = items.slice(14, 19).map((it) => String(it.answer || ''));
    assert('【G2】Q15—Q19 解答参考答案非空（参考解答文本）', subjAns.every((a) => a.trim().length > 0), subjAns.map((a) => a.length));
    assert('【G2】quality 19/19=真题原卷解析版；ocr 19/19=false',
      items.every((it) => it.quality === '真题原卷解析版') && items.every((it) => it.ocr === false),
      { quality: [...new Set(items.map((it) => it.quality))], ocr: [...new Set(items.map((it) => it.ocr))] });
    assert('【G2】hasAnswer/hasSolution 19/19=true，answer/solution 非空',
      items.every((it) => it.hasAnswer === true && it.hasSolution === true && String(it.answer || '').trim() && String(it.solution || '').trim()),
      items.map((it) => ({ q: it.n, ha: it.hasAnswer, hs: it.hasSolution, a: String(it.answer || '').length, s: String(it.solution || '').length })));
    const optBad = [];
    for (const it of items.slice(0, 11)) {
      const keys = (it.options || []).map((o) => o.key);
      if (keys.join('') !== 'ABCD' || !(it.options || []).every((o) => String(o.text || '').trim().length > 0)) optBad.push({ q: it.n, keys: keys.join('') });
    }
    assert('【G2】Q1—Q11 选项 A—D 齐备且非空', optBad.length === 0, optBad);
    const noOptBad = items.slice(11).filter((it) => Array.isArray(it.options) && it.options.length !== 0).map((it) => it.n);
    assert('【G2】Q12—Q19 fill/subjective 无 options 字段或为空数组', noOptBad.length === 0, noOptBad);
    const ansBad = [];
    for (const it of items.slice(0, 11)) {
      const ans = String(it.answer || '').toUpperCase();
      if (it.kind === 'choice') { if (!/^[ABCD]$/.test(ans)) ansBad.push({ q: it.n, ans }); }
      else {
        const letters = ans.split('').sort();
        const ok = letters.length >= 2 && letters.length <= 4 && new Set(letters).size === letters.length && letters.join('') === ans && letters.every((l) => 'ABCD'.includes(l));
        if (!ok) ansBad.push({ q: it.n, ans });
      }
    }
    assert('【G2】选择答案合法（单选唯一；多选不重复升序且⊆ABCD）', ansBad.length === 0, ansBad);
    const knowBad = items.filter((it) => !String(it.knowledge || '').trim() || !String(it.page || '').trim()).map((it) => it.n);
    assert('【G2】19 题 knowledge/page 齐全', knowBad.length === 0, knowBad);
    const allText = items.map((it) => [it.stem, ...(it.options || []).map((o) => o.text), it.answer, it.solution].join('\n')).join('\n');
    const dollarSegs = allText.match(/\$\$?([^$\n]+?)\$/g) || [];
    assert('【G2】题库 LaTeX 片段 1298 段（同一口径 \\$\\$?([^$\\n]+?)\\$）', dollarSegs.length === 1298, dollarSegs.length);
    assert('【G2】题库文本无残留裸 $（2596 个 = 1298×2）', (allText.match(/\$/g) || []).length === 2596, (allText.match(/\$/g) || []).length);
    const stemLens = items.map((it) => String(it.stem || '').length);
    assert('【G2】题干字数区间 16—406（最小 Q9=16，最大 Q19=406；主对话勘误）',
      Math.min(...stemLens) === 16 && Math.max(...stemLens) === 406, { min: Math.min(...stemLens), max: Math.max(...stemLens), byQ: stemLens });
  });

  // ---------- G3 model 常量 + build-report ----------
  section('G3-model常量与build报告', () => {
    const exam = model.exam || model;
    const qs = Array.isArray(model.questions) ? model.questions : (Array.isArray(model.items) ? model.items : []);
    const qn = (q) => Number(q.question ?? q.n ?? q.no ?? q.index);
    const qscore = (q) => parseScore(q.score ?? q.points ?? q.fullScore);
    const qanswer = (q) => String(q.answer ?? q.answerKey ?? '').trim();
    const qkind = (q) => {
      const k = String(q.kind ?? '').toLowerCase();
      const ak = String(q.answerKind ?? '').toLowerCase();
      const t = String(q.type || '');
      if (k === 'multi' || ak === 'multi-choice' || t.includes('多选')) return 'multi';
      if (k === 'fill' || ak === 'fill-in' || t.includes('填空')) return 'fill';
      if (k === 'subjective' || /reference|essay|calc|solve/.test(ak) || t.includes('解答')) return 'subjective';
      if (k === 'choice' || ak === 'single-choice' || t.includes('单选')) return 'choice';
      return 'unknown';
    };
    assert('【G3】model.schema=p209/exam-model/v1', model.schema === 'p209/exam-model/v1', model.schema);
    assert('【G3】model.version=v44-shuxue2026-exam-v1', model.version === VERSION || exam.version === VERSION, { top: model.version, exam: exam.version });
    assert('【G3】model.builtAt=2027-01-02（固定日期，无时间戳）', (model.builtAt || exam.builtAt) === BASE_DATE, model.builtAt || exam.builtAt);
    assert('【G3】exam.id=HB-001-2026-shuxue', exam.id === EXAM_ID || model.examId === EXAM_ID, exam.id || model.examId);
    assert('【G3】exam.storageKey=p209-v44-shuxue2026-exam-v1', (exam.storageKey || model.storageKey) === STORAGE_KEY, exam.storageKey || model.storageKey);
    assert('【G3】durationMinutes=120 / durationMs=7200000', exam.durationMinutes === DURATION_MIN && exam.durationMs === DURATION_MS, { m: exam.durationMinutes, ms: exam.durationMs });
    assert('【G3】totalScore=150 / objectiveScore=58 / subjectiveScore=92',
      exam.totalScore === TOTAL_SCORE && exam.objectiveScore === OBJECTIVE_SCORE && exam.subjectiveScore === SUBJECTIVE_SCORE,
      { total: exam.totalScore, obj: exam.objectiveScore, subj: exam.subjectiveScore });
    assert('【G3】58+92=150 守恒', Number(exam.objectiveScore) + Number(exam.subjectiveScore) === TOTAL_SCORE, { o: exam.objectiveScore, s: exam.subjectiveScore });
    assert('【G3】题量计数 11 客观 / 8 单选 / 3 多选 / 3 填空 / 5 解答 / 8 自评',
      exam.objectiveCount === 11 && exam.singleCount === 8 && exam.multiCount === 3 && exam.fillCount === 3 &&
      exam.subjectiveCount === 5 && exam.selfScoreCount === 8,
      { objectiveCount: exam.objectiveCount, single: exam.singleCount, multi: exam.multiCount, fill: exam.fillCount, subjective: exam.subjectiveCount, self: exam.selfScoreCount });
    assert('【G3】singleFullScore=5 / multiFullScore=6', exam.singleFullScore === 5 && exam.multiFullScore === 6, { s: exam.singleFullScore, m: exam.multiFullScore });
    const multiRule = String(exam.multiPartialRule || model.multiPartialRule || '');
    assert('【G3】multiPartialRule 含「6×选对个数÷正确项数」比例折算口径',
      norm(multiRule).includes('6×选对个数') && (multiRule.includes('正确项数') || multiRule.includes('正确选项总数') || multiRule.includes('正确项')),
      multiRule);
    assert('【G3】exam.answerKey 精确 = B,A,C,D,D,B,B,A | ACD,BC,BCD', norm(exam.answerKey || model.answerKey) === norm(ANSWER_KEY), exam.answerKey || model.answerKey);
    const scoringNote = String(exam.scoringNote || model.scoringNote || '');
    assert('【G3】scoringNote 含源 MD L73 原句「部分选对的得部分分」', scoringNote.includes('部分选对的得部分分'), scoringNote.slice(0, 300));
    const durationNote = String(exam.durationNote || model.durationNote || exam.paper?.durationNote || '');
    assert('【G3】durationNote 如实标注「源 MD 未载时长 + 120 分钟设定 + 待核 U-Time」，不得伪称源卷引文',
      durationNote.includes('120') && /未载|未含|无.*时长|没有.*分钟/.test(durationNote) && /待核|U-Time/.test(durationNote),
      durationNote);
    const paper = model.paper || {};
    assert('【G3】paper 身份 HB-001/数学/2026/湖北，19 题 150 分 120 分钟',
      paper.id === 'HB-001' && paper.subject === '数学' && paper.year === 2026 && paper.region === '湖北' &&
      paper.questionCount === 19 && paper.totalScore === 150 && paper.durationMinutes === 120,
      paper);
    assert('【G3】paper 图计数 1/1/1/0（question/reference/file/fignote）',
      paper.figureQuestionCount === 1 && paper.figureReferenceCount === 1 && paper.figureFileCount === 1 && paper.fignoteCount === 0,
      { q: paper.figureQuestionCount, ref: paper.figureReferenceCount, file: paper.figureFileCount, note: paper.fignoteCount });
    const figs = Array.isArray(model.figures) ? model.figures : (paper.figures || []);
    const fig0 = figs[0] || {};
    assert('【G3】figures[0]=doc-0115.png/Q15/98952/sha 前缀 13c4acad/placement after-stem',
      figs.length === 1 && fig0.file === IMAGE_PIN.file && fig0.question === 15 && fig0.bytes === 98952 &&
      fig0.sha256 === IMAGE_PIN.sha256 &&
      /after/i.test(String(fig0.placement || '')),
      figs);
    const src = model.source || {};
    assert('【G3】source 块 pins/quality/ocr/katex/font 齐全',
      src.schema === 'quiz-bank/v1' && src.quality === '真题原卷解析版' && src.ocr === false &&
      src.bankBytes === 58230 && src.mdBytes === 67521 &&
      String(src.bankSha256 || '').startsWith('4bbca92f') && String(src.mdSha256 || '').startsWith('a0a52ca6') &&
      src.katexVersion === '0.16.11' && src.fontCount === 20 && src.fontBytes === 259792 &&
      String(src.katexJsSha256 || '').startsWith('e6bfe5de') && String(src.katexCssSha256 || '').startsWith('717bc9ae'),
      src);
    assert('【G3】questions.length=19 且 n=1..19', qs.length === 19 && qs.every((q, i) => qn(q) === i + 1), qs.map(qn).join(','));
    assert('【G3】model 分值序列与合计 150', JSON.stringify(qs.map(qscore)) === JSON.stringify(EXPECT_SCORES) && qs.reduce((a, q) => a + qscore(q), 0) === 150, qs.map(qscore).join(','));
    assert('【G3】model kind 序列 choice×8/multi×3/fill×3/subjective×5', JSON.stringify(qs.map(qkind)) === JSON.stringify(EXPECT_KINDS), qs.map((q) => qkind(q) + ':' + (q.kind || q.answerKind || q.type)).join('|'));
    if (qs.every((q) => q.answerKind != null)) {
      assert('【G3】model answerKind 归一 single-choice×8/multi-choice×3/fill-in×3/reference-answer×5',
        JSON.stringify(qs.map((q) => q.answerKind)) === JSON.stringify(EXPECT_ANSWER_KINDS), qs.map((q) => q.answerKind).join(','));
    } else {
      record('【G3】model answerKind 字段缺失（SPEC §7 要求）', false, qs.map((q) => q.answerKind));
    }
    assert('【G3】model 单选/多选答案与 answerKey 一致',
      JSON.stringify(qs.slice(0, 8).map(qanswer)) === JSON.stringify(SINGLE_ANSWERS) &&
      JSON.stringify(qs.slice(8, 11).map(qanswer)) === JSON.stringify(MULTI_ANSWERS),
      { single: qs.slice(0, 8).map(qanswer), multi: qs.slice(8, 11).map(qanswer) });
    const requiredQKeys = ['question', 'id', 'kind', 'type', 'answerKind', 'score', 'knowledge', 'page', 'stemBlocks', 'figures', 'options', 'subQuestions', 'answer', 'answerBlocks', 'analysisBlocks'];
    const keyBad = qs.filter((q) => requiredQKeys.some((k) => !(k in q))).map((q) => ({ q: qn(q), missing: requiredQKeys.filter((k) => !(k in q)) }));
    assert('【G3】每题含 SPEC §7 全部字段（含 stemBlocks/answerBlocks/analysisBlocks）', keyBad.length === 0, keyBad);
    const optBadModel = qs.slice(11).filter((q) => !Array.isArray(q.options) || q.options.length !== 0).map(qn);
    assert('【G3】Q12—Q19 model.options 为 []（fill/subjective 无选项）', optBadModel.length === 0, optBadModel);

    // build-report
    assert('【G3】build-report ok=true', buildReport.ok === true || buildReport.result === 'PASS', { ok: buildReport.ok, result: buildReport.result });
    assert('【G3】build-report version=v44-shuxue2026-exam-v1', buildReport.version === VERSION, buildReport.version);
    const bc = buildReport.counts || {};
    const countAlias = (k) => {
      if (bc[k] !== undefined) return bc[k];
      const aliases = {
        questions: ['questionCount'], single: ['singleCount'], multi: ['multiCount'],
        fill: ['fillCount'], subjective: ['subjectiveCount', 'freeResponse'],
        scoreTotal: ['totalScore'], objectiveScore: ['objective'], subjectiveScore: ['subjective'],
        durationMinutes: ['durationMin'], figures: ['figureCount'], figureFiles: ['figureFileCount'],
        figureQuestions: ['figureQuestionCount'], fignotes: ['fignoteCount'],
        katexRendered: ['katex', 'katexCount'], katexErrors: ['katexErrorCount', 'errors'],
      };
      for (const a of (aliases[k] || [])) if (bc[a] !== undefined) return bc[a];
      return undefined;
    };
    const countMismatch = Object.entries({
      questions: 19, single: 8, multi: 3, fill: 3, subjective: 5,
      scoreTotal: 150, objectiveScore: 58, subjectiveScore: 92, durationMinutes: 120,
      figures: 1, figureFiles: 1, figureQuestions: 1, fignotes: 0, katexRendered: 1298, katexErrors: 0,
    }).filter(([k, v]) => countAlias(k) !== v).map(([k, v]) => ({ k, expected: v, actual: countAlias(k) }));
    assert('【G3】build-report counts 十五项守恒（19/8/3/3/5/150/58/92/120/1/1/1/0/1298/0）', countMismatch.length === 0, { counts: bc, mismatch: countMismatch });
    const files = buildReport.files || buildReport.outputs || {};
    const dataSha = files.data?.sha256 || files.model?.sha256;
    const htmlSha = files.html?.sha256;
    assert('【G3】build-report files 哈希与磁盘一致（data/html）',
      !!result.h && dataSha === result.h.data && htmlSha === result.h.html,
      { reportData: dataSha, reportHtml: htmlSha, diskData: result.h && result.h.data, diskHtml: result.h && result.h.html });
    const dataScript = html.match(/<script\b[^>]*id="exam-data"[^>]*>([\s\S]*?)<\/script>/i);
    assert('【G3】HTML 内嵌 #exam-data application/json model 副本', !!dataScript, 'missing exam-data');
    if (dataScript) {
      const embedded = JSON.parse(dataScript[1]);
      assert('【G3】内嵌 model 题数=19 且 answerKey 正确',
        (embedded.questions || embedded.items || []).length === 19 &&
        norm(embedded.exam?.answerKey || embedded.answerKey) === norm(ANSWER_KEY),
        { len: (embedded.questions || []).length, key: embedded.exam?.answerKey });
    }
  });

  // ---------- G4 图与 assets ----------
  section('G4-图与assets', () => {
    const assetFiles = fs.existsSync(ASSETS_DIR) ? fs.readdirSync(ASSETS_DIR) : [];
    assert('【G4】assets/ 恰好 1 个文件', assetFiles.length === 1, assetFiles);
    assert('【G4】assets 唯一文件=doc-0115.png', assetFiles[0] === IMAGE_PIN.file, assetFiles);
    const dst = path.join(ASSETS_DIR, IMAGE_PIN.file);
    const buf = fs.readFileSync(dst);
    assert('【G4】doc-0115.png 字节=98952 且 sha256 全匹配', buf.length === IMAGE_PIN.bytes && sha256(buf) === IMAGE_PIN.sha256, { bytes: buf.length, sha: sha256(buf) });
    assert('【G4】assets 图与源 MD 引用图源逐字节一致', fs.existsSync(SRC_IMAGE) && buf.equals(fs.readFileSync(SRC_IMAGE)), SRC_IMAGE);
    const pngs = assetFiles.filter((f) => f.toLowerCase().endsWith('.png'));
    assert('【G4】assets 恰好 1 个 .png（无多余图/无 jpg/jpeg）', pngs.length === 1 && assetFiles.length === pngs.length, assetFiles);
  });

  // ---------- G5 HTML 结构 ----------
  section('G5-HTML结构', () => {
    const allTags = scanAllTags(visibleHtml);
    const answerCards = allTags.filter((t) => hasClass(t.attrs, 'q-card') || hasClass(t.attrs, 'exam-card'));
    const resultCards = allTags.filter((t) => hasClass(t.attrs, 'result-card'));
    const navBtns = allTags.filter((t) => t.tag === 'button' && (hasClass(t.attrs, 'nav-btn') || hasClass(t.attrs, 'qnav-btn')));
    assert('【G5】19 张作答卡（section.q-card 或 article.exam-card）', answerCards.length === 19, answerCards.length);
    assert('【G5】作答卡 data-q=1..19', JSON.stringify(answerCards.map((a) => Number(a.attrs['data-q'] || a.attrs['data-exam-q']))) === JSON.stringify(Array.from({ length: 19 }, (_, i) => i + 1)), answerCards.map((a) => a.attrs['data-q'] || a.attrs['data-exam-q']).join(','));
    assert('【G5】19 张结果卡 .result-card', resultCards.length === 19, resultCards.length);
    assert('【G5】结果卡 data-q=1..19', JSON.stringify(resultCards.map((a) => Number(a.attrs['data-q'] || a.attrs['data-result-q']))) === JSON.stringify(Array.from({ length: 19 }, (_, i) => i + 1)), resultCards.map((a) => a.attrs['data-q']).join(','));
    assert('【G5】19 个导航按钮（.nav-btn[data-q] 或 .qnav-btn[data-goto]）', navBtns.length === 19, navBtns.length);
    const navQs = navBtns.map((a) => Number(a.attrs['data-q'] || a.attrs['data-goto']));
    assert('【G5】导航题号=1..19', JSON.stringify(navQs) === JSON.stringify(Array.from({ length: 19 }, (_, i) => i + 1)), navQs.join(','));

    const inputs = scanTags(visibleHtml, 'input');
    const radios = inputs.filter((a) => (a.type || '').toLowerCase() === 'radio' && /choice-input/.test(a.class || ''));
    const checks = inputs.filter((a) => (a.type || '').toLowerCase() === 'checkbox' && /choice-input/.test(a.class || ''));
    assert('【G5】32 个单选 radio（8×4）', radios.length === 32, radios.length);
    assert('【G5】12 个多选 checkbox（3×4）', checks.length === 12, checks.length);
    assert('【G5】12 个 checkbox 全部带 multi-input 类', checks.filter((a) => /multi-input/.test(a.class || '')).length === 12, checks.map((a) => a.class).join('|'));
    const radioNameBad = [];
    for (let n = 1; n <= 8; n++) {
      const g = radios.filter((a) => a.name === `q${n}`);
      if (!(g.length === 4 && ['A', 'B', 'C', 'D'].every((k) => g.some((a) => a.value === k)))) radioNameBad.push({ q: n, n: g.length });
    }
    assert('【G5】Q1—Q8 radio name=q{n} 且各 4 项 A—D', radioNameBad.length === 0, radioNameBad);
    const checkNameBad = [];
    for (let n = 9; n <= 11; n++) {
      const g = checks.filter((a) => a.name === `q${n}`);
      if (!(g.length === 4 && ['A', 'B', 'C', 'D'].every((k) => g.some((a) => a.value === k)))) checkNameBad.push({ q: n, n: g.length });
    }
    assert('【G5】Q9—Q11 checkbox name=q{n} 且各 4 项 A—D', checkNameBad.length === 0, checkNameBad);

    const textareas = scanTags(visibleHtml, 'textarea').filter((a) => /ans-text/.test(a.class || ''));
    assert('【G5】8 个 textarea.ans-text（Q12—Q19）', textareas.length === 8, textareas.length);
    const taQ = textareas.map((a) => Number(a['data-q']));
    assert('【G5】textarea data-q=12..19 且 name/id 含 ans{n}',
      JSON.stringify(taQ) === JSON.stringify([12, 13, 14, 15, 16, 17, 18, 19]) &&
      textareas.every((a) => (a.name || '').replace(/^ans/, '') === String(a['data-q']) || (a.id || '').replace(/^ans-q?/, '') === String(a['data-q'])),
      textareas.map((a) => ({ q: a['data-q'], name: a.name, id: a.id })));

    const selfScores = inputs.filter((a) => (a.type || '').toLowerCase() === 'number' && /self-score/.test(a.class || ''));
    assert('【G5】8 个 input.self-score[type=number]', selfScores.length === 8, selfScores.length);
    const selfMaxBad = Object.entries(SELF_SCORE_MAX).map(([q, max]) => {
      const el = selfScores.find((a) => a['data-q'] === q || a['data-self-q'] === q);
      return el && el.min === '0' && el.max === max ? null : { q, expectedMax: max, actual: el && { min: el.min, max: el.max, dq: el['data-q'], dsq: el['data-self-q'] } };
    }).filter(Boolean);
    assert('【G5】8 个自评框 min=0，max=5/5/5/13/15/15/17/17', selfMaxBad.length === 0, selfMaxBad);

    const selects = scanTags(visibleHtml, 'select');
    const reasonSelects = selects.filter((a) => /reason-select/.test(a.class || ''));
    assert('【G5】11 个 select.reason-select（仅客观题 Q1—Q11）', reasonSelects.length === 11, reasonSelects.length);
    const reasonQ = reasonSelects.map((a) => Number(a['data-q'] || a['data-reason-q']));
    assert('【G5】reason-select data-q=1..11', JSON.stringify(reasonQ) === JSON.stringify(Array.from({ length: 11 }, (_, i) => i + 1)), reasonQ.join(','));
    const reasonOptionValues = (() => {
      const out = [];
      const selRe = /<select\b([^>]*)>([\s\S]*?)<\/select>/gi;
      let sm;
      while ((sm = selRe.exec(visibleHtml))) {
        const attrs = parseAttrs(sm[1]);
        if (!/reason-select/.test(attrs.class || '')) continue;
        const opts = [...sm[2].matchAll(/<option\b([^>]*)>/gi)].map((o) => parseAttrs(o[1]).value).filter((v) => v !== undefined && v !== '');
        out.push(opts);
      }
      return out;
    })();
    assert('【G5】每个 reason-select 含 6 个错因 code（reading/concept/calc/method/careless/time）',
      reasonOptionValues.length === 11 && reasonOptionValues.every((v) => JSON.stringify(v) === JSON.stringify(REASON_CODES)),
      reasonOptionValues[0] || []);

    const figures = scanTags(visibleHtml, 'figure').filter((a) => hasClass(a, 'fig'));
    const figImgs = scanTags(visibleHtml, 'img').filter((a) => /fig-img/.test(a.class || ''));
    assert('【G5】恰好 1 个 figure.fig', figures.length === 1, figures.length);
    assert('【G5】恰好 1 个 img.fig-img[src$="doc-0115.png"]',
      figImgs.length === 1 && /doc-0115\.png$/.test(figImgs[0].src || ''), figImgs);
    const fignotes = scanTags(visibleHtml, 'p').filter((a) => /fignote/.test(a.class || ''));
    assert('【G5】0 个 p.fignote（v44 无文字图注）', fignotes.length === 0, fignotes.length);

    const viewTags = {};
    for (const v of ['entry', 'exam', 'result']) viewTags[v] = allTags.find((t) => t.attrs.id === 'view-' + v) || null;
    assert('【G5】#view-entry/exam/result 三容器均存在', !!viewTags.entry && !!viewTags.exam && !!viewTags.result, Object.fromEntries(Object.entries(viewTags).map(([k, t]) => [k, t ? t.tag + '#' + t.attrs.id : null])));
    assert('【G5】初始仅 #view-entry 可见（exam/result hidden）',
      !hasHidden(viewTags.entry) && hasHidden(viewTags.exam) && hasHidden(viewTags.result),
      { entry: hasHidden(viewTags.entry), exam: hasHidden(viewTags.exam), result: hasHidden(viewTags.result) });
    const bodyTag = (html.match(/<body\b[^>]*>/i) || [''])[0];
    assert('【G5】body data-view="entry"', !/data-view=/.test(bodyTag) || /data-view="entry"/.test(bodyTag), bodyTag);
    const timerInitRaw = (html.match(/id="exam-timer"[^>]*>([\s\S]{0,160}?)(?:<\/(?:b|span|div|strong)>)/i) || [])[1] || '';
    assert('【G5】初始计时文本 120:00', norm(timerInitRaw.replace(/<[^>]+>/g, '')) === '120:00', timerInitRaw);

    const REQUIRED_IDS = ['btn-start', 'btn-prev', 'btn-next', 'btn-submit', 'btn-restart', 'submit-modal', 'submit-modal-text', 'cancel-submit', 'confirm-submit', 'restart-modal', 'cancel-restart', 'confirm-restart', 'retest-modal', 'retest-title', 'retest-sub', 'retest-question', 'retest-feedback', 'retest-submit', 'retest-close', 'review-panel', 'review-summary', 'review-list', 'res-review-line', 'res-objective', 'res-subjective', 'res-total', 'res-correct', 'res-status', 'exam-progress', 'exam-timer', 'timer-state', 'exam-card-list', 'qnav', 'result-list'];
    const missingIds = REQUIRED_IDS.filter((id) => !html.includes('id="' + id + '"'));
    assert(`【G5】关键控件 #id 全部存在（${REQUIRED_IDS.length} 个）`, missingIds.length === 0, missingIds);
    assert('【G5】submit/restart/retest 三弹层初始 hidden',
      hasHidden(allTags.find((t) => t.attrs.id === 'submit-modal')) &&
      hasHidden(allTags.find((t) => t.attrs.id === 'restart-modal')) &&
      hasHidden(allTags.find((t) => t.attrs.id === 'retest-modal')), 'modal hidden state');

    const katexOuter = countOuterKatexSpans(visibleHtml);
    assert('【G5】KaTeX 外层 span.katex 恰好 1298 个（与 katexRendered 同口径）', katexOuter === 1298, katexOuter);
    assert('【G5】渲染产物无 katex-error 类', !/katex-error/.test(visibleHtml), 'katex-error found');
    const htmlBytes = Buffer.byteLength(html, 'utf8');
    record('【G5】观察项（不阻断）：index.html 体积（SPEC §6 预期约 2—3.5MB，无字节硬上限，仅性能观察）', true, { bytes: htmlBytes, mb: +(htmlBytes / 1048576).toFixed(2), inExpectedRange: htmlBytes >= 2000000 && htmlBytes <= 4000000 });
  });

  // ---------- G6 公式/离线/文案 ----------
  section('G6-公式离线文案', () => {
    const noTex = stripClassSpans(stripNonVisible(html), 'tex');
    const noTexText = noTex.replace(/<[^>]+>/g, ' ');
    assert('【G6】.tex 之外无裸 $ 分隔符', !/\$/.test(noTexText), (noTexText.match(/.{0,20}\$.{0,20}/) || [])[0]);
    assert('【G6】.tex 之外无裸 \\dfrac 命令', !/\\dfrac/.test(noTexText), (noTexText.match(/.{0,20}\\dfrac.{0,20}/) || [])[0]);
    assert('【G6】.tex 之外无裸 \\sqrt 命令', !/\\sqrt/.test(noTexText), (noTexText.match(/.{0,20}\\sqrt.{0,20}/) || [])[0]);
    assert('【G6】无 katex-error（原始 HTML 兜底）', !/katex-error/.test(html), 'katex-error');
    assert('【G6】KaTeX 字体已内联 data:font/woff2;base64', /data:font\/woff2;base64,/.test(html), 'font not inlined');
    assert('【G6】无外部 fonts/ url 引用', !/url\(\s*["']?fonts\//i.test(html), 'external font url');

    const externalAttrs = [];
    for (const tag of ['img', 'script', 'link', 'a', 'source', 'iframe']) {
      for (const a of scanTags(html, tag)) {
        for (const attr of ['src', 'href']) {
          if (a[attr] && /^https?:\/\//i.test(a[attr])) externalAttrs.push(tag + '[' + attr + ']=' + a[attr]);
        }
      }
    }
    assert('【G6】无 http(s) 外链 src/href', externalAttrs.length === 0, externalAttrs.slice(0, 5));
    assert('【G6】无 <script src= 外链', !/<script\b[^>]*\bsrc\s*=/i.test(html), 'external script');
    assert('【G6】无 <link href= 外链样式', !/<link\b[^>]*\bhref\s*=/i.test(html), 'external link');
    assert('【G6】无 fetch( 调用', !/\bfetch\s*\(/.test(html), 'fetch found');
    assert('【G6】无 XMLHttpRequest', !/XMLHttpRequest/.test(html), 'XHR found');
    const httpLiterals = htmlNoData.match(/https?:\/\/[^\s"'<>\\)]{0,80}/gi) || [];
    assert('【G6】全页无 http(s) 字面量（剥 base64；含 xmlns，KaTeX svg 已去 xmlns）', httpLiterals.length === 0, httpLiterals.slice(0, 5));

    const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, ''])[1];
    assert('【G6】标题含 2026 湖北·数学 / v44 / 隔离样板',
      /2026\s*湖北/.test(title) && /数学/.test(title) && title.includes('v44') && title.includes('隔离样板'), title);
    const bodyNorm = norm(visibleText);
    const missingPhrases = ENTRY_PHRASES.filter(([, frag]) => !bodyNorm.includes(norm(frag))).map(([label]) => label);
    assert('【G6】入口/页脚关键文案齐全（6×选对个数/待核细则/92 自评/P-204/不进复测/v44/第78棒/隔离样板等 11 项）',
      missingPhrases.length === 0, { missing: missingPhrases, sample: bodyNorm.slice(0, 600) });
    const breakdownFrags = ['8单选40分', '3多选18分', '3填空15分', '5解答77分'];
    const missingBreakdown = breakdownFrags.filter((f) => !bodyNorm.includes(f));
    assert('【G6】入口分值整句纯文本齐全：8 单选 40 + 3 多选 18 + 3 填空 15 + 5 解答 77（<b> 断开不影响）',
      missingBreakdown.length === 0, missingBreakdown);
    const oldVisibleHits = OLD_WORDS.filter((w) => bodyNorm.includes(norm(w)));
    assert('【G6】可见文本无旧口径残留（75:00//100/v43/物理/HB-005/wuli/第77棒/旧答案串等 12 项）', oldVisibleHits.length === 0, oldVisibleHits);
    const rawNumericHits = OLD_NUMERIC_RAW.filter((w) => htmlNoData.includes(w));
    assert('【G6】原始 HTML/JS（剥 base64 后）无旧数值与旧卷 id（75:00、/100、4500000、HB-005、wuli）', rawNumericHits.length === 0, rawNumericHits);
    const rawV43 = (htmlNoData.match(/v43/g) || []).length;
    const rawWuli = (htmlNoData.match(/物理/g) || []).length;
    record('【G6】提示项（不阻断）：剥 base64 后原始 HTML 注释/脚本中 v43/物理 出现次数（可见文本已要求为 0）', true, { v43Raw: rawV43, wuliRaw: rawWuli });
  });

  result.counts = {
    answerCards: (scanAllTags(visibleHtml).filter((t) => hasClass(t.attrs, 'q-card') || hasClass(t.attrs, 'exam-card'))).length,
    resultCards: (scanAllTags(visibleHtml).filter((t) => hasClass(t.attrs, 'result-card'))).length,
    katexOuter: countOuterKatexSpans(visibleHtml),
  };
  return result;
}

// ---------- 运行态：Edge CDP 8 步固定样例（SPEC §8；逐值写死） ----------
function runtimeChecks(staticResult) {
  return (async () => {
    const startedAt = Date.now();
    const runtime = { steps: [], screenshots: [], browser: null, pageErrors: [], consoleErrors: [] };
    const { proc, userDir, wsUrl } = await launch();
    const cdp = new CDP(wsUrl);
    await cdp.connect();
    try { runtime.browser = (await cdp.send('Browser.getVersion')).product; } catch (e) {}
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params) => cdp.send(method, params, sessionId);
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 980, deviceScaleFactor: 1, mobile: false });
    cdp.onEvent = (ev) => {
      if (ev.method === 'Runtime.exceptionThrown') runtime.pageErrors.push(ev.params.exceptionDetails.text + ' ' + (ev.params.exceptionDetails.exception?.description || ''));
      if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error' && !/favicon/i.test(ev.params.entry.text || '')) runtime.consoleErrors.push(ev.params.entry.text);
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
    async function storageRaw() { return evalJS(`localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`); }
    async function storage() { const raw = await storageRaw(); return raw ? JSON.parse(raw) : null; }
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
      return { file: 'reports/' + name, abs: file, bytes: fs.statSync(file).size };
    }
    async function currentView() {
      return evalJS(`(() => {
        const bv = document.body && document.body.dataset ? document.body.dataset.view : null;
        const vis = ['entry','exam','result'].map(v => { const el = document.getElementById('view-' + v); return { v, hidden: el ? el.hidden : null, display: el ? getComputedStyle(el).display : null }; });
        const active = vis.find(x => x.hidden === false && x.display !== 'none');
        return { bodyView: bv, active: active ? active.v : null, views: vis };
      })()`);
    }
    // :is() 包裹逗号列表，保证后续 :not()/后代后缀整体作用于两个兼容类名（否则逗号只作用于最后一个选择器）
    const CARD_SEL = ':is(.q-card[data-q], .exam-card[data-q])';
    const cardSel = (q) => `:is(.q-card[data-q="${q}"], .exam-card[data-q="${q}"])`;
    async function visibleExamCards() {
      return evalJS(`Array.from(document.querySelectorAll(${JSON.stringify(CARD_SEL)})).filter(c => !c.hidden && c.getBoundingClientRect().height > 0).map(c => c.getAttribute('data-q') || c.getAttribute('data-exam-q'))`);
    }
    async function gotoNav(q) {
      return evalJS(`(() => { const b = document.querySelector('#qnav .nav-btn[data-q="${q}"], #qnav .qnav-btn[data-goto="${q}"]'); if (!b) return 'missing'; b.scrollIntoView({block:'center'}); b.click(); return true; })()`);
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
    async function setRetestChecks(q, letters) {
      return evalJS(`(() => {
        const root = document.getElementById('retest-question');
        const want = ${JSON.stringify(letters)};
        for (const k of ['A','B','C','D']) {
          const el = root.querySelector('input[type="checkbox"][value="' + k + '"]');
          if (!el) continue;
          const should = want.includes(k);
          if (el.checked !== should) el.click();
        }
        return Array.from(root.querySelectorAll('input[type="checkbox"]:checked')).map(i => i.value).sort().join('');
      })()`);
    }

    async function runStep(name, fn) {
      const t0 = Date.now();
      try {
        const detail = await fn();
        runtime.steps.push({ name, ok: true, ms: Date.now() - t0, ...(detail || {}) });
        return detail;
      } catch (e) {
        runtime.steps.push({ name, ok: false, ms: Date.now() - t0, error: String(e && e.message || e) });
        throw e;
      }
    }

    try {
      await send('Page.navigate', { url: INDEX_URL });
      await waitFor(`document.readyState === 'complete' && !!document.getElementById('btn-start')`, 15000, '入口页加载');
      await evalJS(`localStorage.removeItem(${JSON.stringify(STORAGE_KEY)}); true`);
      await send('Page.reload', { ignoreCache: true });
      await waitFor(`document.readyState === 'complete' && !!document.getElementById('btn-start') && document.querySelectorAll(${JSON.stringify(CARD_SEL)}).length === 19`, 15000, '清空状态后入口页');

      // ===== 步 1 entry-loaded =====
      await runStep('entry-loaded', async () => {
        const entry = await evalJS(`(() => {
          const view = document.body.dataset.view || (['entry','exam','result'].find(v => { const e = document.getElementById('view-'+v); return e && !e.hidden; }) || null);
          const statEls = Array.from(document.querySelectorAll('#view-entry .stat, #view-entry .hero [class*="stat"], #view-entry .stat-grid > *'));
          const statCells = statEls.map(s => s.textContent.replace(/\\s+/g,' ').trim());
          const notice = (document.querySelector('#view-entry .notice') || document.querySelector('#view-entry'))?.innerText || '';
          return {
            view,
            h1: (document.querySelector('#view-entry h1') || {}).textContent || null,
            startText: (document.querySelector('#btn-start') || {}).textContent || null,
            cardCount: document.querySelectorAll(${JSON.stringify(CARD_SEL)}).length,
            navCount: document.querySelectorAll('#qnav .nav-btn, #qnav .qnav-btn').length,
            ansCount: document.querySelectorAll('.ans-text').length,
            statCells,
            statText: statCells.join(' | '),
            notice: notice.replace(/\\s+/g,' ').trim().slice(0, 900),
            title: document.title,
            timer: document.querySelector('#exam-timer')?.textContent.trim() || null,
          };
        })()`);
        assert('步1 入口视图可见（view=entry）', entry.view === 'entry', entry.view);
        assert('步1 标题含 2026 湖北·数学/v44/隔离样板', /2026\s*湖北/.test(entry.title) && /数学/.test(entry.title) && entry.title.includes('v44') && entry.title.includes('隔离样板'), entry.title);
        assert('步1 19 题卡 / 19 导航 / 8 文字框', entry.cardCount === 19 && entry.navCount === 19 && entry.ansCount === 8, { card: entry.cardCount, nav: entry.navCount, ans: entry.ansCount });
        const cells = entry.statCells.map((c) => norm(c));
        const cellHas = (re) => cells.some((c) => re.test(c));
        assert('步1 四格=19 题 / 150 分 / 120:00 / 1 图',
          cellHas(/^19/) && cellHas(/^150/) && cellHas(/120:00/) && cells.some((c) => /^1/.test(c) && /图/.test(c)),
          { cells: entry.statCells, joined: entry.statText });
        const noticeN = norm(entry.notice);
        assert('步1 声明含「选对个数」比例规则与「待核官方评分细则」', noticeN.includes('选对个数') && noticeN.includes('待核官方评分细则'), entry.notice.slice(0, 400));
        assert('步1 声明含「不写 P-204」', noticeN.includes('P-204'), entry.notice.slice(0, 400));
        assert('步1 声明含「不进复测」与 92 分整题自评', noticeN.includes('不进复测') && noticeN.includes('92分') && noticeN.includes('整题自评'), entry.notice.slice(0, 500));
        assert('步1 初始计时 120:00', norm(entry.timer) === '120:00', entry.timer);
        // 排除 KaTeX <annotation> 内的 TeX 源码（innerText 可能纳入裁剪的 MathML 源）与 hidden 视图
        const innerTextCheck = await evalJS(`(() => {
          const out = [];
          const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode(n) {
            const p = n.parentElement;
            if (!p) return NodeFilter.FILTER_REJECT;
            if (p.closest('.katex-mathml, annotation, script, style, [hidden]')) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          } });
          let t; while ((t = w.nextNode())) out.push(t.nodeValue);
          return out.join(' ');
        })()`);
        assert('步1 可见文本无裸 $ / \\dfrac / \\sqrt（已排除 KaTeX annotation 源码）', !/\$|\\dfrac|\\sqrt/.test(innerTextCheck), (innerTextCheck.match(/.{0,20}(\$|\\dfrac|\\sqrt).{0,20}/) || [])[0]);
        runtime.screenshots.push(await screenshot('edge-entry.png'));
        return entry;
      });

      // ===== 步 2 exam-started =====
      await runStep('exam-started', async () => {
        const timerBefore = await text('#exam-timer');
        await click('#btn-start', '开始考试');
        await waitFor(`(document.body.dataset.view === 'exam' || (!document.getElementById('view-exam').hidden)) && document.querySelectorAll(${JSON.stringify(CARD_SEL + ':not([hidden])')}).length >= 1`, 8000, '进入作答视图');
        const timerState = await text('#timer-state');
        await sleep(1300);
        let timerAfter = await text('#exam-timer');
        if (norm(timerAfter) !== '119:59') {
          const t0 = Date.now();
          while (Date.now() - t0 < 2500) {
            timerAfter = await text('#exam-timer');
            if (norm(timerAfter) === '119:59') break;
            await sleep(100);
          }
        }
        const visible = await visibleExamCards();
        const current = await evalJS(`document.querySelector('#qnav .nav-btn[data-current="true"], #qnav .qnav-btn[data-current="true"], #qnav .nav-btn.current, #qnav .qnav-btn.current')?.getAttribute('data-q') || document.querySelector('#qnav .nav-btn[data-current="true"], #qnav .qnav-btn[data-current="true"]')?.getAttribute('data-goto') || null`);
        const progress = await text('#exam-progress');
        const q1Radios = await evalJS(`document.querySelectorAll(${JSON.stringify(cardSel(1) + ' input[type="radio"]')}).length`);
        const q1Figs = await evalJS(`document.querySelectorAll(${JSON.stringify(cardSel(1) + ' figure.fig')}).length`);
        assert('步2 进入 exam 视图', (await currentView()).active === 'exam' || (await currentView()).bodyView === 'exam', await currentView());
        assert('步2 计时器状态=计时中', timerState === '计时中', timerState);
        assert('步2 1.3s 后计时=119:59（倒计时已启动）', norm(timerAfter) === '119:59', { before: timerBefore, after: timerAfter });
        assert('步2 只显示 Q1（可见卡仅 Q1；导航当前态若有标记须为 1）', JSON.stringify(visible) === JSON.stringify(['1']) && (current === null || String(current) === '1'), { visible, current });
        assert('步2 进度含 0/19', norm(progress).includes('0/19'), progress);
        assert('步2 Q1 四个 radio 且无 figure', q1Radios === 4 && q1Figs === 0, { radios: q1Radios, figs: q1Figs });
        runtime.screenshots.push(await screenshot('edge-exam-q1.png'));

        await gotoNav(15);
        await waitFor(`(() => { const c = document.querySelector(${JSON.stringify(cardSel(15))}); return c && !c.hidden && c.getBoundingClientRect().height > 0; })()`, 5000, 'Q15 可见');
        const q15fig = await evalJS(`(() => { const f = document.querySelector(${JSON.stringify(cardSel(15) + ' figure.fig')}); const img = f && f.querySelector('img.fig-img'); return f ? { src: img?.getAttribute('src'), complete: img?.complete, nw: img?.naturalWidth || 0 } : null; })()`);
        await waitFor(`(() => { const img = document.querySelector(${JSON.stringify(cardSel(15) + ' img.fig-img')}); return img && img.complete && img.naturalWidth > 0; })()`, 8000, 'Q15 图片解码');
        assert('步2 Q15 有 1 个 figure.fig 且为 doc-0115.png、自然宽度>0', q15fig && /doc-0115\.png$/.test(q15fig.src || '') && q15fig.nw > 0, q15fig);
        const q15order = await evalJS(`(() => {
          const c = document.querySelector(${JSON.stringify(cardSel(15))});
          const f = c && c.querySelector('figure.fig');
          if (!c || !f) return { ok: false, reason: 'no-card-or-fig' };
          const stemEl = f.closest('[class*="stem"]');
          let afterStem = null;
          if (stemEl) afterStem = stemEl.contains(f) || !!(stemEl.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING);
          let subEl = null;
          const walker = document.createTreeWalker(c, NodeFilter.SHOW_TEXT, { acceptNode(n) { return /^[（(]\\s*1\\s*[）)]/.test(n.nodeValue.trim()) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP; } });
          let tn;
          while ((tn = walker.nextNode())) { if (!f.contains(tn)) { subEl = tn.parentElement; break; } }
          let figBeforeSub = null;
          if (subEl) figBeforeSub = !!(f.compareDocumentPosition(subEl) & Node.DOCUMENT_POSITION_FOLLOWING);
          return { ok: figBeforeSub !== false && afterStem !== false, afterStem, figBeforeSub, hasSubMarker: !!subEl };
        })()`);
        assert('步2 Q15 图位于题干块之后、(1) 小问之前（找不到小问标记时仅记录不阻断）', q15order.ok === true, q15order);
        runtime.screenshots.push(await screenshot('edge-exam-q15.png'));
        return { timerBefore, timerAfter, timerState, visible, current, progress, q15fig };
      });

      // ===== 步 3 answered-and-navigated（固定样例；进度 13/19 主对话勘误锁定） =====
      await runStep('answered-and-navigated', async () => {
        for (const [q, k] of [[1, 'B'], [2, 'A'], [3, 'C'], [4, 'D'], [5, 'B'], [6, 'B'], [8, 'A']]) {
          await click(`#q${q}-${k}`, `Q${q}=${k}`);
        }
        await click('#q9-A', 'Q9=A'); await click('#q9-C', 'Q9=C');
        await click('#q10-B', 'Q10=B'); await click('#q10-D', 'Q10=D');
        await click('#q11-B', 'Q11=B'); await click('#q11-C', 'Q11=C'); await click('#q11-D', 'Q11=D');
        await setValue('.ans-text[data-q="12"]', 'x');
        await setValue('.ans-text[data-q="15"]', '见解析 1');
        await setValue('.ans-text[data-q="16"]', '见解析 2');
        await sleep(150);
        const progress = await text('#exam-progress');
        const answered = await evalJS(`(() => {
          const cards = Array.from(document.querySelectorAll(${JSON.stringify(CARD_SEL)}));
          let n = 0; const detail = [];
          for (const c of cards) {
            const q = c.getAttribute('data-q') || c.getAttribute('data-exam-q');
            const ck = c.querySelectorAll('input.choice-input:checked').length;
            const tx = (c.querySelector('textarea.ans-text')?.value || '').trim().length;
            if (ck || tx) { n++; detail.push(q); }
          }
          return { n, detail };
        })()`);
        const pm = norm(progress).match(/(\d+)\s*\/\s*19/);
        assert('步3 进度=13/19（7 单选 Q1-6/Q8 + 3 多选 + 3 文本；主对话勘误，SPEC 旧写 12/19 作废）', pm && pm[1] === '13', { progress, answered: answered.n, detail: answered.detail });
        assert('步3 进度分子与 DOM 实际已答卡数一致（v43 口径：有选中/有文字即已答）', pm && Number(pm[1]) === answered.n, { progress, dom: answered.n });

        await gotoNav(15);
        await waitFor(`(() => { const c = document.querySelector(${JSON.stringify(cardSel(15))}); return c && c.getBoundingClientRect().height > 0; })()`, 5000, 'Q15 可见');
        const q15figs = await evalJS(`Array.from(document.querySelectorAll(${JSON.stringify(cardSel(15) + ' figure.fig img.fig-img')})).map(i => i.getAttribute('src'))`);
        assert('步3 Q15 卡内 figure.fig 可见且为 doc-0115.png', q15figs.length === 1 && /doc-0115\.png$/.test(q15figs[0]), q15figs);
        await click('#btn-prev', '上一题');
        await waitFor(`(() => { const c = document.querySelector(${JSON.stringify(cardSel(14))}); return c && c.getBoundingClientRect().height > 0; })()`, 4000, 'prev→Q14');
        const atQ14 = await evalJS(`(() => { const c = document.querySelector(${JSON.stringify(cardSel(14))}); return c && c.getBoundingClientRect().height > 0; })()`);
        assert('步3 #btn-prev 可往返到 Q14', atQ14 === true, atQ14);
        await click('#btn-next', '下一题');
        await waitFor(`(() => { const c = document.querySelector(${JSON.stringify(cardSel(15))}); return c && c.getBoundingClientRect().height > 0; })()`, 4000, 'next→Q15');
        const atQ15 = await evalJS(`(() => { const c = document.querySelector(${JSON.stringify(cardSel(15))}); return c && c.getBoundingClientRect().height > 0; })()`);
        assert('步3 #btn-next 可往返到 Q15', atQ15 === true, atQ15);
        return { progress, answered, q15figs };
      });

      // ===== 步 4 refresh-restore =====
      await runStep('refresh-restore', async () => {
        const timerBeforeReload = await text('#exam-timer');
        const progressBefore = await text('#exam-progress');
        await send('Page.reload', { ignoreCache: true });
        await waitFor(`document.readyState === 'complete' && (document.body.dataset.view === 'exam' || !document.getElementById('view-exam').hidden) && document.querySelectorAll(${JSON.stringify(CARD_SEL)}).length === 19`, 15000, '刷新恢复 exam');
        await sleep(400);
        const restored = await evalJS(`(() => {
          const ck = id => !!document.getElementById(id)?.checked;
          const val = q => document.querySelector('.ans-text[data-q="'+q+'"]')?.value || '';
          return {
            view: document.body.dataset.view || (!document.getElementById('view-exam').hidden ? 'exam' : null),
            q1B: ck('q1-B'), q5B: ck('q5-B'), q7any: document.querySelectorAll(${JSON.stringify(cardSel(7) + ' input[type=radio]:checked')}).length,
            q9A: ck('q9-A'), q9B: ck('q9-B'), q9C: ck('q9-C'), q9D: ck('q9-D'),
            q10B: ck('q10-B'), q10D: ck('q10-D'),
            q11B: ck('q11-B'), q11C: ck('q11-C'), q11D: ck('q11-D'),
            t12: val(12), t15: val(15), t16: val(16), t13: val(13), t14: val(14),
            progress: document.querySelector('#exam-progress')?.textContent.trim(),
            timer: document.querySelector('#exam-timer')?.textContent.trim(),
          };
        })()`);
        assert('步4 刷新后仍 exam', restored.view === 'exam', restored.view);
        assert('步4 Q1=B / Q5=B / Q7 未选', restored.q1B === true && restored.q5B === true && restored.q7any === 0, restored);
        assert('步4 Q9=A+C（B/D 未选）', restored.q9A === true && restored.q9C === true && restored.q9B === false && restored.q9D === false, restored);
        assert('步4 Q10=B+D、Q11=B+C+D 恢复', restored.q10B && restored.q10D && restored.q11B && restored.q11C && restored.q11D, restored);
        assert('步4 Q12/Q15/Q16 文本保留，Q13/Q14 仍空', restored.t12.length > 0 && restored.t15.length > 0 && restored.t16.length > 0 && restored.t13 === '' && restored.t14 === '', { t12: restored.t12, t15: restored.t15, t16: restored.t16 });
        assert('步4 进度仍 13/19', norm(restored.progress).includes('13/19'), restored.progress);
        const sec = (s) => { const m = String(s || '').match(/(\d+):(\d+)/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
        assert('步4 计时未重置（非 120:00 且不回退）', norm(restored.timer) !== '120:00' && sec(restored.timer) != null && sec(restored.timer) <= sec(timerBeforeReload) + 2, { before: timerBeforeReload, after: restored.timer });
        return { progress: restored.progress, timer: restored.timer, timerBeforeReload };
      });

      // ===== 步 5 submitted-result（40/58、0/92、40/150） =====
      await runStep('submitted-result', async () => {
        await click('#btn-submit', '打开交卷确认');
        await waitFor(`!document.getElementById('submit-modal').hidden`, 4000, '交卷弹层');
        const modalText = await text('#submit-modal-text');
        assert('步5 弹层含「客观题未答 1 题」', norm(modalText).includes('客观题未答1题'), modalText);
        assert('步5 弹层含「主观题未填 5 题」（Q13/Q14/Q17/Q18/Q19）', norm(modalText).includes('主观题未填5题'), modalText);
        await click('#cancel-submit', '取消交卷');
        const stillExam = await evalJS(`document.getElementById('submit-modal').hidden && (document.body.dataset.view === 'exam' || !document.getElementById('view-exam').hidden)`);
        assert('步5 取消后弹层隐藏且仍在 exam', stillExam === true, stillExam);
        await click('#btn-submit', '再次打开交卷');
        await click('#confirm-submit', '确认交卷');
        await waitFor(`(document.body.dataset.view === 'result' || !document.getElementById('view-result').hidden) && document.getElementById('res-total').textContent.replace(/\\s+/g,'').includes('40/150')`, 8000, '进入结果页 40/150');
        await sleep(300);
        const result = await evalJS(`(() => {
          const g = id => document.getElementById(id)?.textContent.trim() || null;
          const card = q => document.querySelector('.result-card[data-q="'+q+'"]');
          const cardInfo = q => { const c = card(q); if (!c) return null; return { text: c.textContent.replace(/\\s+/g,' ').trim(), verdict: c.querySelector('[data-verdict-q]')?.textContent.trim() || null, your: c.querySelector('[data-your-q]')?.textContent.trim() || null, score: c.querySelector('[data-score-q]')?.textContent.trim() || null }; };
          return {
            view: document.body.dataset.view || (!document.getElementById('view-result').hidden ? 'result' : null),
            objective: g('res-objective'), subjective: g('res-subjective'), total: g('res-total'),
            correct: g('res-correct'), status: g('res-status'), reviewLine: g('res-review-line'), reviewSummary: g('review-summary'),
            viewText: (document.getElementById('view-result')?.textContent || '').replace(/\\s+/g, ''),
            reviewItems: document.querySelectorAll('#review-list .review-item').length,
            q5: cardInfo(5), q9: cardInfo(9), q10: cardInfo(10), q11: cardInfo(11),
            reasonQ1Hidden: (() => { const s = document.querySelector('.reason-select[data-q="1"]'); if (!s) return null; const box = s.closest('.reason-box') || s; const cs = getComputedStyle(box); return s.hidden || box.hidden || cs.display === 'none' || cs.visibility === 'hidden' || box.getBoundingClientRect().height === 0; })(),
            reasonQ5Hidden: (() => { const s = document.querySelector('.reason-select[data-q="5"]'); if (!s) return null; const box = s.closest('.reason-box') || s; const cs = getComputedStyle(box); return s.hidden || box.hidden || cs.display === 'none' || cs.visibility === 'hidden' || box.getBoundingClientRect().height === 0; })(),
          };
        })()`);
        assert('步5 进入 result 视图', result.view === 'result', result.view);
        assert('步5 客观 40/58', norm(result.objective) === '40/58', result.objective);
        assert('步5 自评初始 0/92', norm(result.subjective) === '0/92', result.subjective);
        assert('步5 总分 40/150', norm(result.total) === '40/150', result.total);
        const c = norm(result.correct);
        assert('步5 单选统计 对6/错1/未答1', c.includes('对6') && c.includes('错1') && c.includes('未答1'), result.correct);
        assert('步5 多选统计 全对1/部分1/错1/未答0', c.includes('全对1') && c.includes('部分1') && c.includes('错1') && c.includes('未答0'), result.correct);
        const q5norm = result.q5 ? norm(result.q5.text) : '';
        assert('步5 Q5 判错且你的 B / 正确 D', !!result.q5 && /错|不正确/.test((result.q5.verdict || '') + q5norm) && (result.q5.your === 'B' || /你的答案B/.test(q5norm)) && /正确答案D/.test(q5norm), result.q5);
        assert('步5 Q9 判「部分」且 +4（6×2/3）', !!result.q9 && /部分/.test(result.q9.text) && /4\s*分|4\s*\/\s*6|得\s*4|\+4/.test(result.q9.text), result.q9);
        assert('步5 Q10 判错（含错选 0 分）', !!result.q10 && /错|0\s*分/.test((result.q10.verdict || '') + result.q10.text), result.q10);
        assert('步5 Q11 全对 +6', !!result.q11 && /全对|正确/.test(result.q11.text) && /6\s*分|6\s*\/\s*6|\+6/.test(result.q11.text), result.q11);
        assert('步5 回炉清单 4 项（Q5/Q7/Q9/Q10）', result.reviewItems === 4, result.reviewItems);
        const reviewText = await text('#review-list');
        const reviewN = reviewText.replace(/\s+/g, '');
        for (const q of [5, 7, 9, 10]) assert(`步5 回炉清单含 Q${q}`, reviewN.includes('Q' + q), reviewText.slice(0, 400));
        assert('步5 回炉清单不含 Q11（全对）', !reviewN.includes('Q11'), reviewText.slice(0, 400));
        assert('步5 #res-review-line 待回炉4/已通过0', norm(result.reviewLine).includes('待回炉4') && norm(result.reviewLine).includes('已通过0'), result.reviewLine);
        if (result.reviewSummary) assert('步5 #review-summary 待回炉 4 · 已通过 0', norm(result.reviewSummary).includes('待回炉4') && norm(result.reviewSummary).includes('已通过0'), result.reviewSummary);
        assert('步5 错因框：Q1 隐藏（对）、Q5 显示（错）', result.reasonQ1Hidden === true && result.reasonQ5Hidden === false, { q1: result.reasonQ1Hidden, q5: result.reasonQ5Hidden });
        runtime.screenshots.push(await screenshot('edge-result.png'));
        return result;
      });

      // ===== 步 6 retest-flow：Q5 单选 B 错→D 对；Q9 多选 A+C 部分→ACD 全对 =====
      await runStep('retest-flow', async () => {
        // ---- Q5 ----
        await setValue('.reason-select[data-q="5"]', 'careless');
        await sleep(120);
        assert('步6 Q5 错因选中 careless 并回显', (await evalJS(`document.querySelector('.reason-select[data-q="5"]').value`)) === 'careless', 'careless');
        const q5item = await reviewItem(5);
        assert('步6 Q5 回炉项有复测按钮', !!q5item && q5item.hasBtn && q5item.disabled !== true, q5item);
        assert('步6 点击 Q5 复测按钮打开弹层', (await openReview(5)) === true, 'open Q5');
        await waitFor(`!document.getElementById('retest-modal').hidden`, 4000, 'Q5 复测弹层');
        const q5modal = await evalJS(`(() => {
          const title = document.getElementById('retest-title')?.textContent.trim() || '';
          const sub = document.getElementById('retest-sub')?.textContent.trim() || '';
          const root = document.getElementById('retest-question');
          return { title, sub, radios: root.querySelectorAll('input[type="radio"][name="retest-q5"]').length, figs: root.querySelectorAll('figure.fig').length, hasStem: !!root.querySelector('.stem, .qhd, .stem-blocks, [class*="stem"]') };
        })()`);
        assert('步6 Q5 标题含 Q5/单选/5 分', /Q5/.test(q5modal.title) && /单选/.test(q5modal.title) && /5\s*分/.test(q5modal.title), q5modal.title);
        assert('步6 Q5 克隆 4 个 retest-q5 radio、无 figure、含题干', q5modal.radios === 4 && q5modal.figs === 0 && q5modal.hasStem, q5modal);

        const submitDisabledEmpty = await evalJS(`document.getElementById('retest-submit').disabled`);
        if (submitDisabledEmpty !== true) await click('#retest-submit', 'Q5 空提交');
        const warn = await text('#retest-feedback');
        const stWarn = await storage();
        const recWarn = findReviewRecord(stWarn, 5);
        assert('步6 Q5 未选提交被拦截且 attempts 不增', submitDisabledEmpty === true || /请先选择|请选择|选择/.test(warn || ''), { disabled: submitDisabledEmpty, warn });
        assert('步6 Q5 空提交不产生 attempt', !recWarn || !Array.isArray(recWarn.attempts) || recWarn.attempts.length === 0, recWarn);

        await evalJS(`document.querySelector('#retest-question input[type="radio"][value="B"]').click(); true`);
        await click('#retest-submit', 'Q5 错选 B 提交');
        await sleep(150);
        const failFb = await text('#retest-feedback');
        let st1 = await storage();
        let rec1 = findReviewRecord(st1, 5);
        assert('步6 Q5 选 B 未通过（反馈含未通过/错误）', /未通过|错误|不正确/.test(failFb || ''), failFb);
        assert('步6 Q5 第 1 次 attempt：picked=B score=0 passed=false', rec1 ? rec1.attempts?.length === 1 && rec1.attempts[0].passed === false && /B/.test(String(rec1.attempts[0].picked ?? rec1.attempts[0].choice ?? '')) : /第\s*1\s*次/.test(failFb || ''), rec1 || failFb);

        await evalJS(`document.querySelector('#retest-question input[type="radio"][value="D"]').click(); true`);
        await click('#retest-submit', 'Q5 选 D 提交');
        await sleep(150);
        const passFb = await text('#retest-feedback');
        const submitState = await evalJS(`({ disabled: document.getElementById('retest-submit').disabled, text: document.getElementById('retest-submit').textContent.trim() })`);
        st1 = await storage();
        rec1 = findReviewRecord(st1, 5);
        assert('步6 Q5 选 D 通过（反馈含通过且非未通过）', /通过/.test(passFb || '') && !/未通过/.test(passFb || ''), passFb);
        assert('步6 Q5 attempts=2 且 passed=true', rec1 ? rec1.attempts?.length === 2 && rec1.passed === true : /第\s*2\s*次/.test(passFb || ''), rec1 || passFb);
        assert('步6 Q5 通过后提交按钮禁用/文案「已通过」', submitState.disabled === true && /已通过/.test(submitState.text), submitState);
        runtime.screenshots.push(await screenshot('edge-retest-pass.png'));

        await click('#retest-close', '关闭 Q5 复测');
        await waitFor(`document.getElementById('retest-modal').hidden`, 4000, 'Q5 弹层关闭');
        const cloneChildren = await evalJS(`document.getElementById('retest-question').children.length`);
        assert('步6 Q5 关闭后 #retest-question 克隆子节点=0', cloneChildren === 0, cloneChildren);

        // ---- Q9 多选 ----
        await setValue('.reason-select[data-q="9"]', 'concept');
        await sleep(120);
        assert('步6 Q9 错因选中 concept', (await evalJS(`document.querySelector('.reason-select[data-q="9"]').value`)) === 'concept', 'concept');
        assert('步6 点击 Q9 复测按钮打开弹层', (await openReview(9)) === true, 'open Q9');
        await waitFor(`!document.getElementById('retest-modal').hidden`, 4000, 'Q9 复测弹层');
        const q9modal = await evalJS(`(() => {
          const title = document.getElementById('retest-title')?.textContent.trim() || '';
          const root = document.getElementById('retest-question');
          return { title, checks: root.querySelectorAll('input[type="checkbox"][name="retest-q9"]').length, figs: root.querySelectorAll('figure.fig').length };
        })()`);
        assert('步6 Q9 标题含 Q9/多选/6 分，4 个 checkbox，无 figure', /Q9/.test(q9modal.title) && /多选/.test(q9modal.title) && /6\s*分/.test(q9modal.title) && q9modal.checks === 4 && q9modal.figs === 0, q9modal);

        const picked1 = await setRetestChecks(9, ['A', 'C']);
        assert('步6 Q9 首次勾选 A+C', picked1 === 'AC', picked1);
        await click('#retest-submit', 'Q9 选 A+C 提交（部分 4 分）');
        await sleep(180);
        const partialFb = await text('#retest-feedback');
        let st9 = await storage();
        let rec9 = findReviewRecord(st9, 9);
        assert('步6 Q9 A+C 判部分得 4 分且不算通过（attempts 1）',
          /部分/.test(partialFb || '') && /4\s*分|4\s*\/\s*6|得\s*4/.test(partialFb || '') && /未通过|不算通过|记为一次未通过|未通过尝试/.test(partialFb || '') && !/复测通过/.test(partialFb || ''),
          partialFb);
        assert('步6 Q9 第 1 次 attempt：picked=AC score=4 passed=false',
          rec9 ? rec9.attempts?.length === 1 && rec9.attempts[0].passed === false && Number(rec9.attempts[0].score ?? rec9.attempts[0].points) === 4 : /第\s*1\s*次/.test(partialFb || ''),
          rec9 || partialFb);
        runtime.screenshots.push(await screenshot('edge-retest-partial.png'));

        const picked2 = await setRetestChecks(9, ['A', 'C', 'D']);
        assert('步6 Q9 二次勾选 A+C+D', picked2 === 'ACD', picked2);
        await click('#retest-submit', 'Q9 选 A+C+D 提交（全对 6 分）');
        await sleep(180);
        const pass9Fb = await text('#retest-feedback');
        st9 = await storage();
        rec9 = findReviewRecord(st9, 9);
        assert('步6 Q9 ACD 全对通过（attempts=2 passed=true）',
          /通过/.test(pass9Fb || '') && !/未通过/.test(pass9Fb || '') &&
          (rec9 ? rec9.attempts?.length === 2 && rec9.passed === true : /第\s*2\s*次/.test(pass9Fb || '')),
          { fb: pass9Fb, rec: rec9 });
        await click('#retest-close', '关闭 Q9 复测');
        await waitFor(`document.getElementById('retest-modal').hidden`, 4000, 'Q9 弹层关闭');
        const clone9 = await evalJS(`document.getElementById('retest-question').children.length`);
        assert('步6 Q9 关闭后克隆子节点=0', clone9 === 0, clone9);

        const line = await text('#res-review-line');
        const summary = await text('#review-summary');
        assert('步6 回炉行 待回炉 2 / 已通过 2（剩 Q7/Q10）', norm(line).includes('待回炉2') && norm(line).includes('已通过2'), line);
        if (summary) assert('步6 回炉摘要 待回炉 2 · 已通过 2', norm(summary).includes('待回炉2') && norm(summary).includes('已通过2'), summary);
        return { q5pass: passFb, q9partial: partialFb, q9pass: pass9Fb, line, summary };
      });

      // ===== 步 7 refresh-result-restore（自评夹取 + 刷新保持；36/92、76/150） =====
      await runStep('refresh-result-restore', async () => {
        async function scoreStep(q, val, expSubj, expTotal, label) {
          await setValue(`.self-score[data-q="${q}"]`, String(val));
          await sleep(200);
          const v = await evalJS(`document.querySelector('.self-score[data-q="${q}"]').value`);
          const subj = await text('#res-subjective');
          const total = await text('#res-total');
          assert(`步7 ${label}：Q${q}=${val}→${v}，自评 ${expSubj}、总分 ${expTotal}`,
            v === String(val) || (q === 12 && val === 99 && v === '5'),
            { q, val, v, subj, total });
          assert(`步7 累计自评 ${expSubj} / 总分 ${expTotal}`, norm(subj) === expSubj && norm(total) === expTotal, { subj, total });
          return { v, subj, total };
        }
        // Q12 输 99 夹到 5；Q13=5；Q14 留 0；Q15=8；Q16=6；Q17 留 0；Q18=12；Q19 留 0
        await scoreStep(12, 99, '5/92', '45/150', '超限夹取');
        await scoreStep(13, 5, '10/92', '50/150', '满分');
        await scoreStep(15, 8, '18/92', '58/150', '解答自评');
        await scoreStep(16, 6, '24/92', '64/150', '解答自评');
        await scoreStep(18, 12, '36/92', '76/150', '解答自评');

        await send('Page.reload', { ignoreCache: true });
        await waitFor(`document.readyState === 'complete' && (document.body.dataset.view === 'result' || !document.getElementById('view-result').hidden) && document.getElementById('res-total').textContent.replace(/\\s+/g,'').includes('76/150')`, 15000, '刷新恢复结果 76/150');
        await sleep(400);
        const after = await evalJS(`(() => {
          const st = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) || 'null');
          const findRec = q => {
            if (!st) return null;
            const c = [st.review, st.reviews, st.state && st.state.review, st.data && st.data.review];
            for (const x of c) if (x && x[String(q)]) return x[String(q)];
            let found = null;
            const walk = (o, d) => { if (found || !o || typeof o !== 'object' || d > 7) return; if (o[String(q)] && (Array.isArray(o[String(q)].attempts) || o[String(q)].passed !== undefined)) { found = o[String(q)]; return; } for (const k of Object.keys(o)) walk(o[k], d + 1); };
            walk(st, 0);
            return found;
          };
          return {
            view: document.body.dataset.view || (!document.getElementById('view-result').hidden ? 'result' : null),
            total: document.getElementById('res-total')?.textContent.trim(),
            subjective: document.getElementById('res-subjective')?.textContent.trim(),
            line: document.getElementById('res-review-line')?.textContent.trim(),
            q5reason: document.querySelector('.reason-select[data-q="5"]')?.value || null,
            q9reason: document.querySelector('.reason-select[data-q="9"]')?.value || null,
            q12score: document.querySelector('.self-score[data-q="12"]')?.value || null,
            q13score: document.querySelector('.self-score[data-q="13"]')?.value || null,
            q15score: document.querySelector('.self-score[data-q="15"]')?.value || null,
            q16score: document.querySelector('.self-score[data-q="16"]')?.value || null,
            q18score: document.querySelector('.self-score[data-q="18"]')?.value || null,
            q5passed: findRec(5)?.passed ?? null,
            q9passed: findRec(9)?.passed ?? null,
          };
        })()`);
        assert('步7 刷新后仍 result 且 76/150、36/92', after.view === 'result' && norm(after.total) === '76/150' && norm(after.subjective) === '36/92', after);
        assert('步7 自评值保持 5/5/8/6/12', after.q12score === '5' && after.q13score === '5' && after.q15score === '8' && after.q16score === '6' && after.q18score === '12', after);
        assert('步7 Q5/Q9 错因保持 careless/concept', after.q5reason === 'careless' && after.q9reason === 'concept', { q5: after.q5reason, q9: after.q9reason });
        const passedReadable = after.q5passed !== null && after.q9passed !== null;
        assert('步7 Q5/Q9 passed 保持 true（storage 可读时必须均 true；不可读由回炉行兜底）', !passedReadable || (after.q5passed === true && after.q9passed === true), { q5: after.q5passed, q9: after.q9passed });
        assert('步7 刷新后回炉行仍 待回炉2/已通过2', norm(after.line).includes('待回炉2') && norm(after.line).includes('已通过2'), after.line);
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
          const selfVals = Array.from(document.querySelectorAll('.self-score')).map(i => i.value);
          return {
            view: document.body.dataset.view || (!document.getElementById('view-entry').hidden ? 'entry' : null),
            progress: document.querySelector('#exam-progress')?.textContent.trim(),
            checked: document.querySelectorAll(${JSON.stringify(CARD_SEL)} + ' input.choice-input:checked').length,
            filled: Array.from(document.querySelectorAll('.ans-text')).filter(t => t.value.trim()).length,
            selfVals,
            timer: document.querySelector('#exam-timer')?.textContent.trim(),
            raw,
            emptyish,
          };
        })()`);
        assert('步8 回到 entry 视图', after.view === 'entry', after.view);
        assert('步8 进度 0/19、无选中、文字框空', norm(after.progress).includes('0/19') && after.checked === 0 && after.filled === 0, after);
        assert('步8 计时复位 120:00', norm(after.timer) === '120:00', after.timer);
        assert('步8 localStorage 键被清或值为空', after.raw === null || after.emptyish === true, after.raw);
        // 提示项（不阻断）：B 当前 resetAll 会把全部 .self-score 回填 0；若后续构建不重置隐藏结果 DOM，storage 清空仍是硬判据
        record('步8 观察项：自评输入框均为 0/空（隐藏结果 DOM 残留不影响 storage 已清的硬判据）', true, { allZero: after.selfVals.every((v) => v === '0' || v === ''), selfVals: after.selfVals });
        return after;
      });

      assert('运行期无未捕获页面异常', runtime.pageErrors.length === 0, runtime.pageErrors.slice(0, 3));
      assert('运行期无 console error（favicon 已过滤）', runtime.consoleErrors.length === 0, runtime.consoleErrors.slice(0, 3));
    } finally {
      cdp.close();
      try { proc.kill(); } catch (e) {}
      try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
    }
    return { ...runtime, durationMs: Date.now() - startedAt };
  })();
}

// ---------- --dry：仅验证 CDP 驱动（启动—采集—截图），不跑断言/不写 PKG_DIR ----------
async function dryRun() {
  fs.mkdirSync(SCREEN_DIR, { recursive: true });
  const pkgTag = /v43/.test(PKG_DIR) ? 'v43' : /v44/.test(PKG_DIR) ? 'v44' : path.basename(PKG_DIR).replace(/[^\w一-龥-]/g, '_').slice(0, 24);
  const dryReport = path.join(SCREEN_DIR, `dry-report-${pkgTag}.json`);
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
  const out = { schema: 'p209/exam-verify-dry/v1', pkg: PKG_DIR, index: INDEX, startedAt: new Date().toISOString(), checks: {} };
  try {
    await send('Page.navigate', { url: INDEX_URL });
    const t0 = Date.now();
    while (Date.now() - t0 < 15000) {
      if (await evalJS(`document.readyState === 'complete' && !!document.getElementById('btn-start')`)) break;
      await sleep(100);
    }
    out.checks.entry = await evalJS(`(() => ({ title: document.title, view: document.body.dataset.view || null, cards: document.querySelectorAll('.q-card[data-q], .exam-card[data-q]').length, nav: document.querySelectorAll('#qnav .nav-btn, #qnav .qnav-btn').length, textareas: document.querySelectorAll('.ans-text').length, timer: document.querySelector('#exam-timer')?.textContent.trim() || null, h1: document.querySelector('h1')?.textContent.trim() || null, statCells: Array.from(document.querySelectorAll('#view-entry .stat')).map(s => s.textContent.replace(/\\s+/g,' ').trim()) }))()`);
    const shot1 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SCREEN_DIR, `dry-${pkgTag}-entry.png`), Buffer.from(shot1.data, 'base64'));
    await evalJS(`document.getElementById('btn-start')?.click(); true`);
    await sleep(1600);
    out.checks.exam = await evalJS(`(() => ({ view: document.body.dataset.view || null, timer: document.querySelector('#exam-timer')?.textContent.trim() || null, progress: document.querySelector('#exam-progress')?.textContent.trim() || null, visibleCards: Array.from(document.querySelectorAll('.q-card[data-q], .exam-card[data-q]')).filter(c => !c.hidden && c.getBoundingClientRect().height > 0).map(c => c.getAttribute('data-q') || c.getAttribute('data-exam-q')) }))()`);
    const shot2 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SCREEN_DIR, `dry-${pkgTag}-exam.png`), Buffer.from(shot2.data, 'base64'));
    out.ok = true;
  } catch (e) {
    out.ok = false;
    out.error = String(e && e.stack || e);
  } finally {
    cdp.close();
    try { proc.kill(); } catch (e) {}
    try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
  }
  fs.writeFileSync(dryReport, JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log('DRY RUN', out.ok ? 'OK' : 'FAIL', dryReport);
  console.log(JSON.stringify(out.checks, null, 2));
  process.exit(out.ok ? 0 : 1);
}

function groupCounts(items) {
  const g = {};
  for (const it of items) {
    const m = String(it.name).match(/【(G\d[^】]*)】/);
    const key = m ? m[1].split(/[与-]/)[0] : (it.name.startsWith('步') ? 'RUNTIME' : 'OTHER');
    g[key] = g[key] || { total: 0, passed: 0 };
    g[key].total++;
    if (it.ok) g[key].passed++;
  }
  return g;
}

async function main() {
  let staticResult = null;
  let runtime = null;
  try {
    staticResult = staticChecks();
    const staticFailed = assertions.some((a) => !a.ok);
    if (staticFailed) {
      runtime = { steps: [], screenshots: [], browser: null, pageErrors: [], consoleErrors: [], skipped: '静态断言存在失败，跳过 CDP 运行态（避免级联噪声）' };
      throw new Error('static checks failed');
    }
    runtime = await runtimeChecks(staticResult);
    record('全部断言通过', assertions.every((a) => a.ok), assertions.filter((a) => !a.ok).map((a) => a.name));
    const report = {
      schema: 'p209/exam-verify-report/v1',
      ok: true,
      tool: 'verify.mjs (v44-验收草案 C 组)',
      version: VERSION,
      checkedAt: new Date().toISOString(),
      pkg: PKG_DIR,
      assertions: assertions.length,
      assertionsPassed: assertions.filter((a) => a.ok).length,
      failed: [],
      items: assertions,
      groups: groupCounts(assertions),
      static: {
        pins: PINS,
        hashes: staticResult.h,
        counts: staticResult.counts,
        model: {
          schema: staticResult.model?.schema,
          answerKey: staticResult.model?.exam?.answerKey || staticResult.model?.answerKey,
          questions: (staticResult.model?.questions || staticResult.model?.items || []).length,
        },
      },
      runtime: {
        steps: runtime.steps,
        screenshots: runtime.screenshots,
        browser: runtime.browser,
        pageErrors: runtime.pageErrors,
        consoleErrors: runtime.consoleErrors,
        durationMs: runtime.durationMs,
      },
      reports: {
        build: { path: BUILD_REPORT, exists: fs.existsSync(BUILD_REPORT), sha256: staticResult.h && staticResult.h.buildReport },
        verify: { path: REPORT },
      },
    };
    fs.mkdirSync(path.dirname(REPORT), { recursive: true });
    fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8');
    console.log(`P209_V44_SHUXUE_EXAM_VERIFY PASS ${assertions.length}/${assertions.length}`);
    console.log('groups', JSON.stringify(report.groups));
    console.log('runtimeSteps', runtime.steps.length, 'screenshots', runtime.screenshots.length, 'ms', runtime.durationMs);
    for (const s of runtime.screenshots) console.log('shot', s.file, s.bytes);
    process.exit(0);
  } catch (err) {
    const first = assertions.find((a) => !a.ok);
    console.error('P209_V44_SHUXUE_EXAM_VERIFY FAIL');
    console.error('首条失败：', first ? first.name + ' observed=' + JSON.stringify(first.observed) : err && err.message);
    if (err && err.stack && !/static checks failed/.test(err.message)) console.error(err.stack);
    try {
      fs.mkdirSync(path.dirname(REPORT), { recursive: true });
      fs.writeFileSync(REPORT, JSON.stringify({
        schema: 'p209/exam-verify-report/v1',
        ok: false,
        tool: 'verify.mjs (v44-验收草案 C 组)',
        version: VERSION,
        checkedAt: new Date().toISOString(),
        pkg: PKG_DIR,
        assertions: assertions.length,
        assertionsPassed: assertions.filter((a) => a.ok).length,
        failed: assertions.filter((a) => !a.ok).map((a) => ({ name: a.name, observed: a.observed })),
        items: assertions,
        groups: groupCounts(assertions),
        firstFailure: first ? { name: first.name, observed: first.observed } : String(err && err.message || err),
        static: staticResult ? { hashes: staticResult.h, counts: staticResult.counts } : null,
        runtime: runtime ? { steps: runtime.steps, screenshots: runtime.screenshots, browser: runtime.browser, pageErrors: runtime.pageErrors, consoleErrors: runtime.consoleErrors, skipped: runtime.skipped || null } : { steps: [] },
        reports: { build: { path: BUILD_REPORT, exists: fs.existsSync(BUILD_REPORT) }, verify: { path: REPORT } },
      }, null, 2) + '\n', 'utf8');
    } catch (e) {}
    process.exit(1);
  }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  if (DRY) dryRun().catch((e) => { console.error('DRY FAIL', e); process.exit(1); });
  else main();
}

export { parseAttrs, scanTags, scanAllTags, stripNonVisible, stripClassSpans, countOuterKatexSpans, norm, groupCounts, PINS, EXPECT_SCORES, EXPECT_KINDS, EXPECT_ANSWER_KINDS, ANSWER_KEY, STORAGE_KEY, VERSION };
