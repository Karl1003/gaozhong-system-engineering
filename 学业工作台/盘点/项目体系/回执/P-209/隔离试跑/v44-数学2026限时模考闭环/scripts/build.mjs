// P-209 v44 · 2026 湖北数学 HB-001 整卷限时模考 + 回炉复测闭环 · 隔离样板构建脚本（子智能体 B 草案）
// 基底：v43-物理 build.mjs（主线定稿版）；差异见 SPEC v44 §1—§7。
// 只读输入：gk2026-hb-SX.json、HB-001 源 MD（仅 pin/规则引文核对）、images/HB-001/doc-0115.png、vendor/katex
// 只写 ROOT（本草案目录）：data/、index.html、assets/、reports/
// 确定性：无 Date.now()/随机；builtAt 固定 BASE_DATE；连跑两次 data/html/report sha256 一致。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const require = createRequire(import.meta.url);

// ---------- 仓库根：从 HERE 逐级上溯，直到存在题库 JSON（不写死层数） ----------
function findRepoRoot(start) {
  let dir = path.resolve(start);
  for (;;) {
    const probe = path.join(dir, '学业工作台', 'content', 'quiz', 'banks', 'gk2026-hb-SX.json');
    if (fs.existsSync(probe)) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) throw new Error('向上查找仓库根失败：未找到 学业工作台/content/quiz/banks/gk2026-hb-SX.json');
    dir = parent;
  }
}
const REPO = findRepoRoot(HERE);

const SRC_BANK_REL = '学业工作台/content/quiz/banks/gk2026-hb-SX.json';
const SRC_MD_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-001_2026年全国1卷数学高考真题含详解.md';
const SRC_IMG_DIR_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-001';
const KATEX_JS_REL = '学业工作台/应用/vendor/katex/katex.min.js';
const KATEX_CSS_REL = '学业工作台/应用/vendor/katex/katex.min.css';
const SRC_BANK = path.join(REPO, SRC_BANK_REL);
const SRC_MD = path.join(REPO, SRC_MD_REL);
const SRC_IMG_DIR = path.join(REPO, SRC_IMG_DIR_REL);
const KATEX_JS = path.join(REPO, KATEX_JS_REL);
const KATEX_CSS = path.join(REPO, KATEX_CSS_REL);
const KATEX_FONTS = path.join(REPO, '学业工作台', '应用', 'vendor', 'katex', 'fonts');

const OUT_DATA = path.join(ROOT, 'data', 'exam-model-v1.json');
const OUT_HTML = path.join(ROOT, 'index.html');
const OUT_REPORT = path.join(ROOT, 'reports', 'build-report.json');
const OUT_ASSETS = path.join(ROOT, 'assets');

const VERSION = 'v44-shuxue2026-exam-v1';
const STORAGE_KEY = 'p209-v44-shuxue2026-exam-v1';
const BASE_DATE = '2027-01-02';
const EXAM_ID = 'HB-001-2026-shuxue';
const DURATION_MINUTES = 120;
const DURATION_MS = DURATION_MINUTES * 60 * 1000;
const TOTAL_SCORE = 150;
const OBJECTIVE_SCORE = 58;
const SUBJECTIVE_SCORE = 92;
const SINGLE_FULL = 5;
const MULTI_FULL = 6;
const ANSWER_KEY = 'B,A,C,D,D,B,B,A | ACD,BC,BCD';
const DURATION_NOTE = '源 MD 未载考试时长（全文“分钟”0 次）；按 2026 新课标Ⅰ卷数学科目 120 分钟设定（待核 U-Time，D 项），非源卷引文。';
// 多选比例部分分规则（U-Multi：源卷仅写“部分选对的得部分分”，6k/n 折算为本包细则，待核官方评分细则）
const MULTI_PARTIAL_RULE = '多选部分分 = 6 × 选对个数 ÷ 正确选项总数（所选须为正确项的非空真子集；含错选或空选得 0 分；按 6×选对个数÷正确项数 折算，待核官方评分细则 U-Multi）';

const BANK_PIN = { bytes: 58230, sha256: '4bbca92f6456417e8c00b8f79f0189f9211ce942dea6b9a4a2cf55acd1b28a89' };
const MD_PIN = { bytes: 67521, sha256: 'a0a52ca66eff521c7d9f7bbc51b67b49b6d11fa2c866b9da76b0615d3e411a2d' };
const IMG_PIN = { file: 'doc-0115.png', bytes: 98952, sha256: '13c4acaddbd21c1253e72357ab2b5ea1fd10ea6ab818e72296844350456315a5' };
const KATEX_JS_PIN = { bytes: 275414, sha256: 'e6bfe5deebd4c7ccd272055bab63bd3ab2c73b907b6e6a22d352740a81381fd4' };
const KATEX_CSS_PIN = { bytes: 23335, sha256: '717bc9ae7853b61f0f76455dddf0ecd4f527a783f42de2ac24684899c1c46258' };
const FONT_COUNT = 20;
const FONT_BYTES = 259792;

const EXPECT_SCORES = [5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 5, 5, 5, 13, 15, 15, 17, 17];
const EXPECT_SINGLE_ANSWERS = ['B', 'A', 'C', 'D', 'D', 'B', 'B', 'A'];
const EXPECT_MULTI_ANSWERS = ['ACD', 'BC', 'BCD'];

// SPEC §5 唯一图映射：仅 Q15 doc-0115.png；放置＝Q15 题干导入段（含“如图”及紧随的“（见图：…）”说明）之后、(1) 小问之前。
const FIGURE_PLAN = {
  15: [{ file: 'doc-0115.png', bytes: 98952, sha256: '13c4acaddbd21c1253e72357ab2b5ea1fd10ea6ab818e72296844350456315a5', placement: 'after-stem' }],
};

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const assert = (cond, msg) => { if (!cond) throw new Error('ASSERT FAIL: ' + msg); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const assertions = [];
const check = (cond, msg) => { assert(cond, msg); assertions.push(msg); };

fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
// 资产目录只允许恰好 1 个文件：重建（仅删本草案 assets 内生成物），避免残留。
fs.rmSync(OUT_ASSETS, { recursive: true, force: true });
fs.mkdirSync(OUT_ASSETS, { recursive: true });

// ---------- 输入 pins ----------
assert(fs.existsSync(SRC_BANK), '找不到题库 JSON：' + SRC_BANK);
const bankBuf = fs.readFileSync(SRC_BANK);
check(bankBuf.length === BANK_PIN.bytes && sha256(bankBuf) === BANK_PIN.sha256, '题库 gk2026-hb-SX.json 字节/sha256 与 SPEC §1 一致');
assert(fs.existsSync(SRC_MD), '找不到 HB-001 源 MD：' + SRC_MD);
const mdBuf = fs.readFileSync(SRC_MD);
check(mdBuf.length === MD_PIN.bytes && sha256(mdBuf) === MD_PIN.sha256, 'HB-001 源 MD 字节/sha256 与 SPEC §1 一致');
assert(fs.existsSync(KATEX_JS) && fs.existsSync(KATEX_CSS), '找不到 vendor KaTeX');
const katexJsBuf = fs.readFileSync(KATEX_JS);
const katexCssBuf = fs.readFileSync(KATEX_CSS);
check(katexJsBuf.length === KATEX_JS_PIN.bytes && sha256(katexJsBuf) === KATEX_JS_PIN.sha256, 'katex.min.js 字节/sha256 与 SPEC §1 一致（275414）');
check(katexCssBuf.length === KATEX_CSS_PIN.bytes && sha256(katexCssBuf) === KATEX_CSS_PIN.sha256, 'katex.min.css 字节/sha256 与 SPEC §1 一致（23335）');

const bank = JSON.parse(bankBuf.toString('utf8'));
check(bank.schema === 'quiz-bank/v1' && bank.source === 'gk2026-hb' && bank.subject === 'SX' && bank.count === 19 && bank.items.length === 19, '题库 schema/source/subject/count=19');
check(bank.sourceTitle === '2026年湖北高考（新高考 I 卷）', '题库 sourceTitle 与 SPEC §1 一致：' + bank.sourceTitle);

// ---------- 源 MD 规则引文（按内容定位行号；SPEC 所写 L33/L35/L37/L39 与实测有偏移，以实测为准） ----------
const mdText = mdBuf.toString('utf8');
const mdLines = mdText.split(/\r?\n/);
const findMdLine = (re) => mdLines.findIndex((l) => re.test(l));
const singleRuleIdx = findMdLine(/一,选择题[：:].*每小题5分/);
const multiRuleIdx = findMdLine(/全部选对的得6分/);
const fillSectionIdx = findMdLine(/三,填空题/);
const answerSectionIdx = findMdLine(/四,解答题/);
// 主对话 2027-01-02 勘误：规则行号以内容定位实测为准（SPEC 初稿 L33/35/37/39 偏移）。
check(singleRuleIdx === 38, 'MD 单选规则行实测 L39（实际 L' + (singleRuleIdx + 1) + '）：' + (mdLines[singleRuleIdx] || '').slice(0, 40));
check(multiRuleIdx === 72 && /部分选对的得部分分/.test(mdLines[multiRuleIdx]), 'MD 多选规则行实测 L73（实际 L' + (multiRuleIdx + 1) + '）');
check(fillSectionIdx === 90, 'MD 填空节标题行实测 L91（实际 L' + (fillSectionIdx + 1) + '）');
check(answerSectionIdx === 98, 'MD 解答节标题行实测 L99（实际 L' + (answerSectionIdx + 1) + '）');
check(!mdText.includes('分钟'), '源 MD 全文不含“分钟”（U-Time：时长为设定值，非源卷引文）');
const MULTI_RULE_QUOTE = mdLines[multiRuleIdx].trim();
const singleRuleLineNo = singleRuleIdx + 1;
const multiRuleLineNo = multiRuleIdx + 1;
const fillSectionLineNo = fillSectionIdx + 1;
const answerSectionLineNo = answerSectionIdx + 1;

// ---------- KaTeX 构建期渲染（throwOnError:true，失败即抛、非零退出） ----------
const katex = require(KATEX_JS);
assert(typeof katex.renderToString === 'function', 'katex.min.js 未导出 renderToString');
let katexRenderCount = 0;
const katexErrors = [];
function renderTex(tex, ctx) {
  let html;
  try {
    html = katex.renderToString(tex, { throwOnError: true, output: 'html', displayMode: false, strict: 'ignore' });
  } catch (e) {
    katexErrors.push({ ctx, tex, error: String((e && e.message) || e) });
    throw new Error('KaTeX 渲染失败 @' + ctx + ' :: ' + tex + ' :: ' + String((e && e.message) || e));
  }
  katexRenderCount += 1;
  // HTML5 内联 SVG 不需要 xmlns；移除其中的 w3.org 命名空间字面量（非网络请求），保证产物全文无 http(s)。
  html = html.replace(/\s+xmlns(?::[a-zA-Z0-9-]+)?="https?:\/\/[^"]+"/g, '');
  if (html.includes('katex-error')) {
    katexErrors.push({ ctx, tex });
    throw new Error('KaTeX 输出含 katex-error @' + ctx + ' :: ' + tex);
  }
  return '<span class="tex">' + html + '</span>';
}
// 把一段纯文本中的每个 $...$ 内联公式渲染；非公式部分 HTML 转义后再做 \n→<br>（不得对 KaTeX 输出整段替换，v43 坑）。
function inlineHtml(raw, ctx) {
  const s = String(raw);
  let out = '';
  const re = /\$([^$]+)\$/g;
  let last = 0;
  let m;
  while ((m = re.exec(s)) !== null) {
    out += esc(s.slice(last, m.index)).replace(/\n/g, '<br>');
    out += renderTex(m[1], ctx);
    last = re.lastIndex;
  }
  out += esc(s.slice(last)).replace(/\n/g, '<br>');
  return out;
}

// ---------- 解析与守恒 ----------
const items = bank.items.slice().sort((a, b) => a.n - b.n);
check(items.every((q, i) => q.n === i + 1), '题号 n=1..19 不重不漏');
check(items.every((q) => q.source === 'gk2026-hb' && q.subject === 'SX' && q.id === 'GK2026-SX-' + String(q.n).padStart(2, '0')), '题库 id/source/subject 一致');

const parseScore = (s) => {
  const mm = String(s).match(/^(\d+)\s*分$/);
  assert(!!mm, '分值字段无法解析：' + s);
  return Number(mm[1]);
};
const stripNo = (s) => String(s).trim().replace(/^\d{1,2}[.．、]\s*/, '');
const stripScorePrefix = (s) => String(s).trim().replace(/^（\s*\d+\s*分\s*）\s*/, '');
const paras = (s) => String(s).replace(/\r/g, '').split(/\n+/).map((t) => t.trim()).filter(Boolean).map((text) => ({ type: 'text', text }));

const scores = items.map((q) => parseScore(q.score));
check(JSON.stringify(scores) === JSON.stringify(EXPECT_SCORES), '分值序列 [8×5,3×6,3×5,13,15,15,17,17] 与 SPEC §2 一致：' + scores.join(','));
check(scores.reduce((a, b) => a + b, 0) === TOTAL_SCORE, '分值合计 150');

// 题干字数区间（主对话勘误 2：16—406，最小 Q9=16；按题库原始 stem 码点计，含 LaTeX 源码、空白与换行）。
const stemLengths = items.map((q) => ({ n: q.n, chars: [...String(q.stem || '')].length }));
const stemMin = stemLengths.reduce((a, x) => (x.chars < a.chars ? x : a), stemLengths[0]);
const stemMax = stemLengths.reduce((a, x) => (x.chars > a.chars ? x : a), stemLengths[0]);
check(stemMin.n === 9 && stemMin.chars === 16 && stemMax.n === 19 && stemMax.chars === 406,
  '题干字数区间 16—406（min Q9=16 / max Q19=406）；实测 min Q' + stemMin.n + '=' + stemMin.chars + ' / max Q' + stemMax.n + '=' + stemMax.chars);

function answerKindOf(q) {
  if (q.kind === 'subjective' || String(q.type).includes('解答')) return 'reference-answer';
  if (q.kind === 'fill' || String(q.type).includes('填空')) return 'fill-in';
  if (q.kind === 'multi' || String(q.type).includes('多选')) return 'multi-choice';
  return 'single-choice';
}

// ---------- 图：复制 + sha 校验 + 建引用（assets 恰好 1 文件） ----------
const allPlanFiles = [];
for (const n of Object.keys(FIGURE_PLAN).map(Number).sort((a, b) => a - b)) {
  for (const f of FIGURE_PLAN[n]) allPlanFiles.push({ q: n, ...f });
}
check(allPlanFiles.length === 1, '§5 映射表共 1 条图引用（Q15 doc-0115.png）');
const uniqueFiles = [...new Set(allPlanFiles.map((f) => f.file))];
check(uniqueFiles.length === 1 && uniqueFiles[0] === IMG_PIN.file, '§5 唯一图文件 doc-0115.png');
const assetRecords = [];
let assetBytesTotal = 0;
for (const f of allPlanFiles) {
  const src = path.join(SRC_IMG_DIR, f.file);
  assert(fs.existsSync(src), '图源缺失：' + f.file);
  const buf = fs.readFileSync(src);
  const fullSha = sha256(buf);
  assert(buf.length === f.bytes, `图 ${f.file} 字节不符：${buf.length} != ${f.bytes}`);
  assert(fullSha === f.sha256, `图 ${f.file} sha256 不符：${fullSha}`);
  const dest = path.join(OUT_ASSETS, f.file);
  fs.copyFileSync(src, dest);
  const copied = fs.readFileSync(dest);
  assert(sha256(copied) === fullSha, '复制后 sha 不一致：' + f.file);
  assetBytesTotal += buf.length;
  assetRecords.push({ file: f.file, bytes: buf.length, sha256: fullSha, question: f.q, placement: f.placement });
}
check(assetBytesTotal === IMG_PIN.bytes, '唯一图字节合计 98,952 与 SPEC §1/§5 一致');
check(fs.readdirSync(OUT_ASSETS).length === 1, 'assets/ 目录恰好 1 个文件');

const fileSha = Object.fromEntries(assetRecords.map((r) => [r.file, r.sha256]));
const fileBytes = Object.fromEntries(assetRecords.map((r) => [r.file, r.bytes]));

// ---------- 独立公式段计数（SPEC §1.3 口径：题干+选项+参考答案+解析，/\$\$?([^$\n]+?)\$/） ----------
const rawFormulaText = items.map((q) => [
  q.stem || '',
  ...(Array.isArray(q.options) ? q.options.map((o) => o.text || '') : []),
  q.answer || '',
  q.solution || '',
].join('\n')).join('\n');
const SPEC_FORMULA_RE = /\$\$?([^$\n]+?)\$/g;
const rawFormulaMatches = rawFormulaText.match(SPEC_FORMULA_RE) || [];
const displayMathCount = (rawFormulaText.match(/\$\$/g) || []).length;
check(rawFormulaMatches.length === 1298, 'SPEC 口径原始 $…$ 片段数=1298（实际 ' + rawFormulaMatches.length + '）');
check(displayMathCount === 0, '本卷无 $$ 展示公式分隔符（实际 ' + displayMathCount + ' 处 $$）');
const rawDollarCount = (rawFormulaText.match(/\$/g) || []).length;
check(rawDollarCount === 2 * rawFormulaMatches.length, '原始文本 $ 总数为公式段 2 倍（无残留/不成对 $）：' + rawDollarCount);

// ---------- 逐题建模 ----------
const questions = items.map((q) => {
  const n = q.n;
  const answerKind = answerKindOf(q);
  const score = scores[n - 1];
  const isObjective = answerKind === 'single-choice' || answerKind === 'multi-choice';
  const isSelf = answerKind === 'fill-in' || answerKind === 'reference-answer';

  let stemRaw = String(q.stem).replace(/\r/g, '');
  if (answerKind === 'reference-answer') stemRaw = stripScorePrefix(stemRaw);
  else stemRaw = stripNo(stemRaw);
  assert(stemRaw.trim().length > 0, `Q${n} 题干为空`);

  // 题干按行切块。v44 不产生 fignote 块（fignoteCount=0）：源题干中的“（见图：…）”文字说明保留为普通 text 段。
  const rawLines = stemRaw.split('\n').map((t) => t.trim()).filter(Boolean);
  const stemBlocks = rawLines.map((text) => ({ type: 'text', text }));

  // 图引用与插入位置（v44 唯一规则：Q15 插入到第一个 (1)/（1） 小问块之前，即题干导入段与图说明之后）。
  const plan = FIGURE_PLAN[n] || [];
  const figures = [];
  const figureBlocks = [];
  for (let k = 0; k < plan.length; k += 1) {
    const p = plan[k];
    const ordinal = k + 1;
    const ref = {
      file: p.file,
      question: n,
      src: 'assets/' + p.file,
      alt: `第${n}题图`,
      bytes: fileBytes[p.file],
      sha256: fileSha[p.file],
      ordinal,
      placement: p.placement,
    };
    figures.push(ref);
    figureBlocks.push({ type: 'figure', figure: ref });
  }
  if (figureBlocks.length) {
    let insertAt = stemBlocks.length;
    if (n === 15) {
      const subIdx = stemBlocks.findIndex((b) => /^\s*[（(]\s*1\s*[)）]/.test(b.text));
      if (subIdx >= 0) insertAt = subIdx;
    }
    stemBlocks.splice(insertAt, 0, ...figureBlocks);
  }

  const base = {
    question: n,
    id: q.id,
    kind: q.kind,
    type: q.type,
    answerKind,
    score,
    knowledge: q.knowledge,
    page: q.page,
    stemBlocks,
    figures,
    subQuestions: [],
  };

  if (isObjective) {
    assert(Array.isArray(q.options) && q.options.length === 4 && q.options.map((o) => o.key).join('') === 'ABCD', `Q${n} 选项应恰为 A—D`);
    assert(q.options.every((o) => String(o.text).trim().length > 0), `Q${n} 选项文本为空`);
    assert(String(q.solution).trim().length > 0, `Q${n} 缺解析`);
    assert(q.hasAnswer === true && q.hasSolution === true, `Q${n} hasAnswer/hasSolution 应为 true`);
    if (answerKind === 'single-choice') {
      assert(/^[ABCD]$/.test(String(q.answer).trim()), `Q${n} 单选答案非法：${q.answer}`);
      return {
        ...base,
        answer: String(q.answer).trim(),
        options: { kind: 'inline-options', items: q.options.map((o) => ({ label: o.key, blocks: paras(o.text) })) },
        answerBlocks: [],
        analysisBlocks: paras(q.solution),
      };
    }
    // multi-choice
    const ans = String(q.answer).trim();
    assert(/^[A-D]{2,4}$/.test(ans) && ans.split('').every((c, i, a) => a.indexOf(c) === i), `Q${n} 多选答案应为 2—4 个不重复字母：${ans}`);
    assert(ans.split('').join('') === ans.split('').sort().join(''), `Q${n} 多选答案字母应升序：${ans}`);
    return {
      ...base,
      answer: ans,
      options: { kind: 'inline-options', items: q.options.map((o) => ({ label: o.key, blocks: paras(o.text) })) },
      answerBlocks: [],
      analysisBlocks: paras(q.solution),
    };
  }

  // 自评题：fill-in（Q12—Q14）与 reference-answer（Q15—Q19）。options 固定为 []；参考答案与解析均结构化保留。
  assert(String(q.answer).trim().length > 0, `Q${n} 缺参考答案`);
  assert(String(q.solution).trim().length > 0, `Q${n} 缺解析`);
  assert(!q.options || (Array.isArray(q.options) && q.options.length === 0), `Q${n} 自评题不应带选项（fill/subjective 的 options 为 []）`);
  return {
    ...base,
    answer: String(q.answer).trim(),
    options: [],
    answerBlocks: paras(q.answer),
    analysisBlocks: paras(q.solution),
  };
});

// ---------- 答案序列与分值口径 ----------
const singleQs = questions.filter((q) => q.answerKind === 'single-choice');
const multiQs = questions.filter((q) => q.answerKind === 'multi-choice');
const fillQs = questions.filter((q) => q.answerKind === 'fill-in');
const freeQs = questions.filter((q) => q.answerKind === 'reference-answer');
const selfQs = questions.filter((q) => q.answerKind === 'fill-in' || q.answerKind === 'reference-answer');
check(singleQs.length === 8 && multiQs.length === 3 && fillQs.length === 3 && freeQs.length === 5, '题型计数 8 单选 / 3 多选 / 3 填空 / 5 解答');
check(selfQs.length === 8, '自评题合计 8（3 填空 + 5 解答）');
check(JSON.stringify(singleQs.map((q) => q.answer)) === JSON.stringify(EXPECT_SINGLE_ANSWERS), '单选答案序列 B,A,C,D,D,B,B,A');
check(JSON.stringify(multiQs.map((q) => q.answer)) === JSON.stringify(EXPECT_MULTI_ANSWERS), '多选答案序列 ACD,BC,BCD');
const answerKeyBuilt = singleQs.map((q) => q.answer).join(',') + ' | ' + multiQs.map((q) => q.answer).join(',');
check(answerKeyBuilt === ANSWER_KEY, 'answerKey 字符串与 SPEC §1.3/§7 一致：' + answerKeyBuilt);

const objectiveScore = singleQs.reduce((a, q) => a + q.score, 0) + multiQs.reduce((a, q) => a + q.score, 0);
const subjectiveScore = fillQs.reduce((a, q) => a + q.score, 0) + freeQs.reduce((a, q) => a + q.score, 0);
check(objectiveScore === OBJECTIVE_SCORE && subjectiveScore === SUBJECTIVE_SCORE && objectiveScore + subjectiveScore === TOTAL_SCORE, '分值口径 58 客观（40 单选+18 多选）/ 92 自评（15 填空+77 解答）/ 150 总');
check(singleQs.reduce((a, q) => a + q.score, 0) === 40 && multiQs.reduce((a, q) => a + q.score, 0) === 18, '单选 8×5=40、多选 3×6=18');
check(fillQs.reduce((a, q) => a + q.score, 0) === 15, '填空 3×5=15');
check(freeQs.reduce((a, q) => a + q.score, 0) === 77, '解答 13+15+15+17+17=77');
check(JSON.stringify(selfQs.map((q) => q.score)) === JSON.stringify([5, 5, 5, 13, 15, 15, 17, 17]), '自评题分值序列 5,5,5,13,15,15,17,17');

check(items.every((q) => q.hasAnswer === true && q.hasSolution === true && String(q.answer).trim() && String(q.solution).trim()), '19/19 hasAnswer/hasSolution 且 answer/solution 非空');
check(items.every((q) => q.quality === '真题原卷解析版' && q.ocr === false), '19/19 quality=真题原卷解析版、ocr=false');

const fignoteCount = questions.reduce((a, q) => a + q.stemBlocks.filter((b) => b.type === 'fignote').length, 0);
const figureRefCount = questions.reduce((a, q) => a + q.figures.length, 0);
check(fignoteCount === 0, 'v44 不产生 fignote 块（实际 ' + fignoteCount + '）');
check(figureRefCount === 1, 'question.figures 引用合计 1（实际 ' + figureRefCount + '）');
check(questions.filter((q) => q.question !== 15).every((q) => q.figures.length === 0), '仅 Q15 有图');
const q15 = questions.find((q) => q.question === 15);
const q15FigIdx = q15.stemBlocks.findIndex((b) => b.type === 'figure');
const q15SubIdx = q15.stemBlocks.findIndex((b) => b.type === 'text' && /^\s*[（(]\s*1\s*[)）]/.test(b.text));
check(q15FigIdx >= 0 && q15SubIdx > q15FigIdx, 'Q15 图块位于 (1) 小问块之前（fig#' + q15FigIdx + ' < sub#' + q15SubIdx + '）');
check(q15.stemBlocks[q15FigIdx - 1] && q15.stemBlocks[q15FigIdx - 1].type === 'text', 'Q15 图块前为题干文本段（如图/见图说明）');

// ---------- exam / paper / model ----------
const exam = {
  id: EXAM_ID,
  title: '2026 湖北·数学 · 限时模考（v44 · 隔离样板）',
  storageKey: STORAGE_KEY,
  version: VERSION,
  durationMinutes: DURATION_MINUTES,
  durationMs: DURATION_MS,
  totalScore: TOTAL_SCORE,
  objectiveScore,
  subjectiveScore,
  objectiveCount: 11,
  singleCount: 8,
  multiCount: 3,
  fillCount: 3,
  subjectiveCount: 5,
  selfScoreCount: 8,
  singleFullScore: SINGLE_FULL,
  multiFullScore: MULTI_FULL,
  multiPartialRule: MULTI_PARTIAL_RULE,
  answerKey: ANSWER_KEY,
  durationNote: DURATION_NOTE,
  scoringNote: '源 MD L' + singleRuleLineNo + ' 为单选规则（8 小题×5 分共 40 分）；L' + multiRuleLineNo + ' 原句：「' + MULTI_RULE_QUOTE + '」其中“部分选对的得部分分”的具体折算比例源卷未写明；本包按 6×选对个数÷正确项数 折算（如 Q9 ACD 选 AC 得 4 分、选 A 得 2 分；Q10 BC 选 B 得 3 分；Q11 BCD 选 BC 得 4 分、选 B 得 2 分），待核官方评分细则（U-Multi）。',
  scoreNote: '选择题 11 题共 58 分：单选 8 题×5 分自动判分（40 分）；多选 3 题×6 分，全对 6 分、部分选对按 6×选对个数÷正确项数 折算、有错选或不选 0 分（18 分，自动判分，比例细则待核 U-Multi）。填空 3 题×5 分（Q12—Q14，共 15 分）与解答 5 题（Q15 13 / Q16 15 / Q17 15 / Q18 17 / Q19 17，共 77 分）合计 8 题 92 分整题自评：参考答案含 LaTeX，不做文本等价比对，不拆小问均分，不代表官方评分细则；填空与解答不进回炉。',
  review: {
    rule: 'R2_RELEARN',
    label: '本地回炉复测',
    dueOffsetHours: 24,
    storage: 'localStorage-only',
    scope: 'objective-only（11 道客观题：单选 + 多选；多选按比例折算的部分分 <6 分也算待回炉，复测须全对 6 分才算通过；填空 Q12—Q14 与解答 Q15—Q19 共 8 题整题自评，不进回炉）',
    note: '客观题得分低于题分即进入待回炉（单选错/未答；多选 0 分或比例部分分均入）；复测须满分才通过：单选对得 5 分；多选全对得 6 分，部分分不算通过并记一次未通过 attempt；自评 8 题不进复测；只记本地，不写 P-204，不等于官方掌握。',
  },
};

const paper = {
  id: 'HB-001',
  subject: '数学',
  year: 2026,
  region: '湖北',
  sourceTitle: String(bank.sourceTitle),
  questionCount: 19,
  singleCount: 8,
  multiCount: 3,
  fillCount: 3,
  subjectiveCount: 5,
  choiceCount: 11,
  selfScoreCount: 8,
  totalScore: TOTAL_SCORE,
  scoreBreakdown: '单选 8×5=40；多选 3×6=18（全对 6 / 部分按 6×选对个数÷正确项数 / 错选 0）；填空 Q12—Q14 3×5=15；解答 Q15 13、Q16 15、Q17 15、Q18 17、Q19 17 共 77；自评 8 题合计 92',
  durationMinutes: DURATION_MINUTES,
  durationNote: DURATION_NOTE,
  scoringNote: '源 MD 规则行：单选 L' + singleRuleLineNo + '（8×5=40）、多选 L' + multiRuleLineNo + '：「' + MULTI_RULE_QUOTE + '」（比例折算 6k/n 为 U-Multi 待裁细则）；填空节 L' + fillSectionLineNo + '、解答节 L' + answerSectionLineNo + '。',
  figureQuestionCount: 1,
  figureReferenceCount: 1,
  figureFileCount: 1,
  fignoteCount,
};

const model = {
  schema: 'p209/exam-model/v1',
  version: VERSION,
  builtAt: BASE_DATE,
  exam,
  paper,
  figures: assetRecords.map((r) => ({ file: r.file, question: r.question, bytes: r.bytes, sha256: r.sha256, placement: r.placement })),
  source: {
    bankPath: SRC_BANK_REL,
    bankBytes: bankBuf.length,
    bankSha256: BANK_PIN.sha256,
    mdPath: SRC_MD_REL,
    mdBytes: mdBuf.length,
    mdSha256: MD_PIN.sha256,
    quality: items[0].quality,
    ocr: items[0].ocr,
    sourceFile: items[0].sourceFile,
    schema: bank.schema,
    katexVersion: '0.16.11',
    katexJsSha256: KATEX_JS_PIN.sha256,
    katexCssSha256: KATEX_CSS_PIN.sha256,
    fontCount: FONT_COUNT,
    fontBytes: FONT_BYTES,
  },
  questions,
};

// ---------- HTML 渲染 ----------
function renderBlocks(blocks, ctxPrefix) {
  return (blocks || []).map((b, i) => {
    const ctx = ctxPrefix + '#b' + i;
    if (b.type === 'fignote') return `<p class="fignote">${inlineHtml(b.text, ctx)}</p>`;
    if (b.type === 'figure') {
      const f = b.figure;
      return `<figure class="fig" data-q="${f.question}"><img class="fig-img" src="${f.src}" alt="${esc(f.alt)}" loading="lazy"></figure>`;
    }
    return `<p class="txt">${inlineHtml(b.text, ctx)}</p>`;
  }).join('\n');
}

function renderExamOptions(q) {
  if (!q.options || !Array.isArray(q.options.items)) return '';
  const multi = q.answerKind === 'multi-choice';
  const itemsHtml = q.options.items.map((it) => {
    const inputType = multi ? 'checkbox' : 'radio';
    const cls = multi ? 'choice-input multi-input' : 'choice-input';
    const id = `q${q.question}-${it.label}`;
    return `<label class="opt choice-opt" for="${id}"><input type="${inputType}" class="${cls}" name="q${q.question}" id="${id}" value="${esc(it.label)}" data-choice-q="${q.question}" data-choice-value="${esc(it.label)}"><span class="opt-body">${renderBlocks(it.blocks, `Q${q.question}-opt${it.label}`)}</span></label>`;
  }).join('\n');
  const hint = multi ? '<p class="multi-hint">多选题：全部选对得 6 分；部分选对按 6×选对个数÷正确项数 折算（待核官方评分细则）；有错选或不选得 0 分。</p>' : '';
  return `<div class="options">${hint}${itemsHtml}</div>`;
}

function answerTag(q) {
  if (q.answerKind === 'single-choice') return '单选 · 自动判分';
  if (q.answerKind === 'multi-choice') return '多选 · 比例部分分自动判分';
  if (q.answerKind === 'fill-in') return '填空 · 整题自评';
  return '解答 · 整题自评';
}

function renderExamQuestion(q) {
  const hidden = q.question === 1 ? '' : ' hidden';
  const isSelf = q.answerKind === 'fill-in' || q.answerKind === 'reference-answer';
  const textarea = isSelf
    ? `<div class="ansbox"><label class="subq-label" for="ans-q${q.question}">作答区（本页只保存你的文字答案，不自动判分；提交后对照参考答案整题自评）</label><textarea id="ans-q${q.question}" class="ans-text" name="ans${q.question}" data-q="${q.question}" data-text-q="${q.question}" rows="5" aria-label="第${q.question}题作答"></textarea></div>`
    : '';
  return `<section class="card exam-card q-card" id="exam-q${q.question}" data-exam-q="${q.question}" data-q="${q.question}"${hidden}>
<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.type)}</span><span class="pts">${q.score} 分</span><span class="src-tag">${answerTag(q)}</span></div>
<div class="stem">${renderBlocks(q.stemBlocks, `Q${q.question}-stem`)}</div>
${renderExamOptions(q)}
${textarea}
</section>`;
}

const REASON_OPTIONS = [
  ['', '未选择'],
  ['reading', '审题/漏条件'],
  ['concept', '概念不清'],
  ['calc', '计算失误'],
  ['method', '方法不会'],
  ['careless', '粗心'],
  ['time', '时间不够'],
];
function reasonOptionsHtml() {
  return REASON_OPTIONS.map(([v, label]) => `<option value="${v}">${label}</option>`).join('');
}

function renderResultQuestion(q) {
  const isObjective = q.answerKind === 'single-choice' || q.answerKind === 'multi-choice';
  if (isObjective) {
    return `<article class="card result-card" id="result-q${q.question}" data-result-q="${q.question}" data-q="${q.question}">
<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.type)}</span><span class="pts">${q.score} 分</span><span class="src-tag">${answerTag(q)}</span></div>
<div class="verdict-row"><span class="verdict" data-verdict-q="${q.question}">—</span><span class="ansline">你的答案 <b data-your-q="${q.question}">—</b> · 正确答案 <b>${esc(q.answer)}</b> · 得分 <b data-score-q="${q.question}">—</b>/${q.score}</span></div>
<div class="reason-box" data-reason-box-q="${q.question}"><label>错因归档 <select class="reason-select" data-reason-q="${q.question}" data-q="${q.question}">${reasonOptionsHtml()}</select></label><span class="meta">写入本地回炉清单（R2_RELEARN，未写 P-204）；多选比例部分分（&lt;6 分）同样进入回炉，复测须满分 6 分。</span></div>
<details class="analysis" open><summary>解析</summary>${renderBlocks(q.analysisBlocks, `Q${q.question}-ana`)}</details>
</article>`;
  }
  return `<article class="card result-card" id="result-q${q.question}" data-result-q="${q.question}" data-q="${q.question}">
<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.type)}</span><span class="pts">${q.score} 分</span><span class="src-tag">${answerTag(q)}</span></div>
<div class="self-score-box"><label>本题自评得分（0–${q.score}）：<input type="number" class="self-score" data-self-q="${q.question}" data-q="${q.question}" min="0" max="${q.score}" step="1" value="0"> / ${q.score}</label><span class="meta">${q.answerKind === 'fill-in' ? '填空题参考答案含 LaTeX，不做文本等价比对，整题自评；' : '解答题整题自评，不拆小问均分；'}请对照参考答案与解析，输入超限自动夹到题分。填空与解答不进回炉。</span></div>
<h3>参考答案</h3><div class="subsolutions"><div class="subsolution">${renderBlocks(q.answerBlocks, `Q${q.question}-ans`)}</div></div>
<h3>解析</h3><div class="subsolutions"><div class="subsolution">${renderBlocks(q.analysisBlocks, `Q${q.question}-ana`)}</div></div>
</article>`;
}

const examCards = questions.map(renderExamQuestion).join('\n');
const resultCards = questions.map(renderResultQuestion).join('\n');
const qnav = questions.map((q) => `<button type="button" class="qnav-btn nav-btn" data-goto="${q.question}" data-q="${q.question}" aria-label="跳到第${q.question}题">${q.question}</button>`).join('');

// ---------- KaTeX CSS 内联：woff2 转 base64，删除 woff/ttf 回退 ----------
let katexCss = katexCssBuf.toString('utf8');
const fontData = {};
let woff2BytesTotal = 0;
const fontFiles = fs.readdirSync(KATEX_FONTS).filter((f) => f.endsWith('.woff2')).sort();
for (const f of fontFiles) {
  const fb = fs.readFileSync(path.join(KATEX_FONTS, f));
  woff2BytesTotal += fb.length;
  fontData[f] = 'data:font/woff2;base64,' + fb.toString('base64');
}
katexCss = katexCss.replace(/url\(\s*['"]?fonts\/([^)'"]+?\.woff2)['"]?\s*\)/g, (whole, name) => {
  assert(fontData[name], 'KaTeX CSS 引用了未找到的 woff2：' + name);
  return 'url(' + fontData[name] + ')';
});
katexCss = katexCss.replace(/,\s*url\(\s*['"]?fonts\/[^)'"]+?\.(?:woff|ttf)['"]?\s*\)\s*format\(\s*['"][^'"]+['"]\s*\)/g, '');
assert(!/url\(\s*['"]?fonts\//.test(katexCss), 'KaTeX CSS 仍有未内嵌的 fonts url');
assert(!/https?:\/\//.test(katexCss), 'KaTeX CSS 含 http(s) 外链');
check(Object.keys(fontData).length === FONT_COUNT, 'KaTeX 20 个 woff2 全部 base64 内嵌');
check(woff2BytesTotal === FONT_BYTES, 'KaTeX 20 个 woff2 合计 259,792 B，实际 ' + woff2BytesTotal + ' B');

const css = `
:root{--bg:#07101f;--panel:#0e1a2e;--panel2:#111f36;--line:#22324e;--txt:#e8eefb;--dim:#93a7c4;--acc:#53d6ff;--ok:#5eead4;--warn:#ffd166;--bad:#ff7b8a;--radius:16px;}
*{box-sizing:border-box;}
html{scroll-behavior:smooth;}
body{margin:0;background:radial-gradient(1100px 620px at 15% -10%,#16325a 0%,var(--bg) 62%);color:var(--txt);font:16px/1.72 "Noto Sans SC","Microsoft YaHei","PingFang SC",system-ui,sans-serif;padding:20px 14px 80px;}
.wrap{max-width:1060px;margin:0 auto;}
.view[hidden],.exam-card[hidden],.modal[hidden],.reason-box[hidden]{display:none !important;}
.top{border:1px solid var(--line);background:linear-gradient(180deg,#111f38,#0b1528);border-radius:var(--radius);padding:20px 24px 16px;}
.kicker{margin:0;color:var(--ok);letter-spacing:.12em;font-size:12px;}
h1{margin:6px 0 4px;font-size:25px;line-height:1.35;}
h2{margin:18px 0 8px;font-size:19px;}
h3{margin:14px 0 4px;font-size:15px;color:var(--ok);letter-spacing:.04em;}
.sub,.meta,.note{color:var(--dim);font-size:13px;}
.sub{margin:0;font-size:14px;}
.hero{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:18px 0 8px;}
.stat{border:1px solid var(--line);border-radius:14px;padding:14px;background:#0b1528;}
.stat b{display:block;font-size:26px;color:var(--acc);line-height:1.25;}
.stat span{color:var(--dim);font-size:13px;}
.notice{margin:14px 0;padding:12px 14px;border:1px dashed var(--line);border-radius:12px;color:var(--dim);font-size:13px;background:#0a1426;}
.primary,.ghost,.choice-pill,.qnav-btn,.review-done-btn{cursor:pointer;font:inherit;}
.primary{appearance:none;border:1px solid #58e0ff;background:linear-gradient(180deg,#1a6b86,#12455c);color:#fff;padding:11px 22px;border-radius:12px;font-weight:700;font-size:16px;min-height:44px;}
.primary:hover{filter:brightness(1.08);}
.ghost{appearance:none;border:1px solid var(--line);background:#0b1528;color:var(--txt);padding:9px 16px;border-radius:12px;min-height:40px;}
.ghost:hover{border-color:var(--acc);}
.primary:focus-visible,.ghost:focus-visible,.choice-pill:focus-within,.qnav-btn:focus-visible,.review-done-btn:focus-visible,.ans-text:focus-visible,.self-score:focus-visible,.reason-select:focus-visible{outline:2px solid var(--acc);outline-offset:2px;}
.entry-cta{margin:16px 0 10px;display:flex;gap:12px;flex-wrap:wrap;align-items:center;}
details.src,details.analysis{margin-top:12px;border-top:1px dashed var(--line);padding-top:8px;}
details summary{cursor:pointer;color:var(--dim);}
.exambar{position:sticky;top:0;z-index:20;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;border:1px solid var(--line);border-radius:14px;background:#0b1528ee;backdrop-filter:blur(8px);padding:10px 14px;margin-bottom:10px;}
.timer{font:700 20px/1.2 ui-monospace,Consolas,monospace;color:var(--warn);letter-spacing:.04em;}
.qnav{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px;}
.qnav-btn{width:38px;height:36px;border-radius:9px;border:1px solid var(--line);background:#0b1528;color:var(--dim);font-size:13px;}
.qnav-btn[data-current="true"]{border-color:var(--acc);color:#fff;background:#143657;}
.qnav-btn[data-answered="true"]{border-color:#2f8f89;color:var(--ok);}
.qnav-btn[data-current="true"][data-answered="true"]{background:#15505a;color:#fff;}
.card{margin-top:14px;border:1px solid var(--line);background:var(--panel);border-radius:var(--radius);padding:20px 24px 18px;}
.qhd{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:8px;}
.no{font-size:20px;font-weight:700;color:var(--acc);}
.badge{font-size:12px;border:1px solid var(--line);border-radius:999px;padding:2px 9px;color:var(--dim);}
.pts{color:var(--warn);font-size:14px;font-weight:700;}
.src-tag{margin-left:auto;color:var(--dim);font-size:12px;}
.txt{margin:8px 0;}
.fignote{margin:8px 0;padding:6px 12px;border-left:3px solid #2a4a6b;background:#0a1426;border-radius:0 8px 8px 0;color:var(--dim);font-size:13.5px;}
.fig{margin:14px auto;border:1px solid var(--line);border-radius:12px;background:#08111f;padding:10px 12px;text-align:center;max-width:680px;}
.fig-img{max-width:100%;height:auto;border-radius:8px;display:block;margin:0 auto;}
.fig-cap{color:var(--dim);font-size:12.5px;margin-top:8px;line-height:1.6;}
.options{border:1px dashed var(--line);border-radius:12px;padding:6px 14px 10px;margin:12px 0;}
.multi-hint{color:var(--warn);font-size:12.5px;margin:6px 0 2px;}
.opt{display:flex;gap:10px;align-items:flex-start;padding:8px 4px;border-bottom:1px dashed #1b2942;cursor:pointer;}
.opt:last-child{border-bottom:0;}
.opt input{margin-top:6px;accent-color:#53d6ff;width:18px;height:18px;flex:none;}
.opt-body{flex:1;min-width:0;}
.opt-body .txt{margin:0 0 4px;}
.choice-opt:has(input:checked){background:#102c46;border-radius:8px;}
.ansbox{margin:14px 0 4px;border-left:3px solid var(--acc);padding-left:14px;}
.subq-label{color:var(--acc);font-weight:700;font-size:14px;margin:2px 0;display:block;}
.ans-text{width:100%;min-height:84px;resize:vertical;border:1px solid var(--line);border-radius:10px;background:#08111f;color:var(--txt);font:15px/1.6 inherit;padding:10px 12px;margin-top:6px;}
.bottom-actions{position:sticky;bottom:10px;z-index:15;display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;border:1px solid var(--line);border-radius:14px;background:#0b1528ee;backdrop-filter:blur(8px);padding:10px 14px;margin-top:16px;}
.bottom-actions .spacer{flex:1;}
.modal{position:fixed;inset:0;z-index:60;background:#02060db8;display:flex;align-items:center;justify-content:center;padding:18px;}
.modal[hidden]{display:none !important;}
.modal-card{max-width:520px;width:100%;border:1px solid var(--line);border-radius:16px;background:#0e1a2e;padding:20px 22px;}
.modal-card.wide{max-width:860px;max-height:90vh;overflow:auto;}
.modal-card h2{margin:0 0 8px;}
.modal-actions{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:16px;}
.summary{border:1px solid var(--line);border-radius:var(--radius);background:linear-gradient(180deg,#12233d,#0d182b);padding:18px 22px;}
.summary-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0;}
.summary-grid > div{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:#0a1426;}
.summary-grid span{display:block;color:var(--dim);font-size:12px;}
.summary-grid b{font-size:20px;color:var(--acc);}
#review-panel,.review-panel{margin-top:16px;border:1px solid var(--line);border-radius:var(--radius);background:#0e1a2e;padding:14px 20px;}
#review-list{margin:8px 0 0;padding-left:20px;}
#review-list li{margin:8px 0;}
.review-item{display:flex;gap:10px;align-items:center;flex-wrap:wrap;}
.r2tag{font-size:11px;color:var(--warn);border:1px solid #6b5a22;border-radius:999px;padding:1px 8px;}
.review-done{color:var(--ok);font-size:13px;}
.review-done-btn{border:1px solid var(--line);background:#0b1528;color:var(--txt);border-radius:9px;padding:5px 10px;font-size:13px;cursor:pointer;}
.review-fail{color:var(--bad);font-size:13px;}
.review-wait{color:var(--warn);font-size:13px;}
.review-summary{font-size:13px;font-weight:400;color:var(--acc);margin-left:8px;}
.retest-question{margin:12px 0;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#08111f;}
.retest-question .stem,.retest-question .options{margin-top:0;}
.retest-feedback{margin:12px 0 0;padding:10px 12px;border-radius:10px;border:1px solid var(--line);font-size:14px;line-height:1.6;}
.retest-feedback[hidden]{display:none !important;}
.retest-feedback.pass{color:var(--ok);border-color:#246a63;background:#0b2a28;}
.retest-feedback.fail{color:var(--bad);border-color:#7a2c3b;background:#2b1119;}
.retest-feedback.warn{color:var(--warn);border-color:#6b5a22;background:#2a2410;}
.verdict-row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0;}
.verdict{font-weight:700;border-radius:999px;padding:2px 10px;font-size:13px;border:1px solid var(--line);}
.verdict.ok{color:var(--ok);border-color:#246a63;background:#0b2a28;}
.verdict.partial{color:var(--warn);border-color:#6b5a22;background:#2a2410;}
.verdict.bad{color:var(--bad);border-color:#7a2c3b;background:#2b1119;}
.verdict.blank{color:var(--warn);border-color:#6b5a22;background:#2a2410;}
.reason-box{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0;padding:10px 12px;border:1px dashed var(--line);border-radius:10px;background:#0b1528;}
.reason-select,.self-score{font:inherit;background:#08111f;color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:5px 8px;}
.self-score{width:76px;}
.self-score-box{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0 4px;padding:10px 12px;border:1px dashed var(--line);border-radius:10px;background:#0b1528;}
.subsolutions{border-left:2px solid #1b2942;padding-left:14px;}
.subsolution{padding:6px 0;border-bottom:1px dashed #1b2942;}
.subsolution:last-child{border-bottom:0;}
.result-card{margin-top:18px;}
.katex{font-size:1.06em;}
footer{margin-top:24px;color:var(--dim);font-size:12px;text-align:center;line-height:1.7;}
@media (max-width:720px){body{padding:12px 8px 60px}.top,.card,.summary{padding:14px}.hero,.summary-grid{grid-template-columns:repeat(2,minmax(0,1fr))}h1{font-size:21px}.card{padding:14px 12px}.src-tag{margin-left:0;width:100%}.bottom-actions{position:sticky;bottom:6px}.qnav-btn{width:36px;height:34px}.fig{padding:8px}}
`;

const js = `
(function(){
  var STORAGE_KEY = "${STORAGE_KEY}";
  var STATE_VERSION = "${VERSION}";
  var DATA = JSON.parse(document.getElementById("exam-data").textContent);
  var QMAP = {};
  DATA.questions.forEach(function(q){ QMAP[q.question] = q; });
  var OBJECTIVE = DATA.questions.filter(function(q){ return q.answerKind === "single-choice" || q.answerKind === "multi-choice"; });
  var SINGLE = DATA.questions.filter(function(q){ return q.answerKind === "single-choice"; });
  var MULTI = DATA.questions.filter(function(q){ return q.answerKind === "multi-choice"; });
  var SELF = DATA.questions.filter(function(q){ return q.answerKind === "fill-in" || q.answerKind === "reference-answer"; });
  var REASONS = { reading: "审题/漏条件", concept: "概念不清", calc: "计算失误", method: "方法不会", careless: "粗心", time: "时间不够" };
  var body = document.body;
  var views = { entry: document.getElementById("view-entry"), exam: document.getElementById("view-exam"), result: document.getElementById("view-result") };
  var timerEl = document.getElementById("exam-timer");
  var timerStateEl = document.getElementById("timer-state");
  var progressEl = document.getElementById("exam-progress");
  var qnavEl = document.getElementById("qnav");
  var submitModal = document.getElementById("submit-modal");
  var restartModal = document.getElementById("restart-modal");
  var retestModal = document.getElementById("retest-modal");
  var retestQuestion = document.getElementById("retest-question");
  var retestFeedback = document.getElementById("retest-feedback");
  var retestSubmit = document.getElementById("retest-submit");
  var retestActiveQ = null;

  function freshState(){
    return { version: STATE_VERSION, examId: DATA.exam.id, view: "entry", started: false, startedAt: null, deadlineAt: null, current: 1, answers: {}, selfScores: {}, reasons: {}, review: {}, submitted: false, submittedAt: null };
  }
  function loadState(){
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== STATE_VERSION || parsed.examId !== DATA.exam.id) return freshState();
      var base = freshState();
      Object.keys(base).forEach(function(k){ if (parsed[k] === undefined) parsed[k] = base[k]; });
      if (!parsed.answers || typeof parsed.answers !== "object" || Array.isArray(parsed.answers)) parsed.answers = {};
      if (!parsed.selfScores || typeof parsed.selfScores !== "object") parsed.selfScores = {};
      if (!parsed.reasons || typeof parsed.reasons !== "object") parsed.reasons = {};
      if (!parsed.review || typeof parsed.review !== "object" || Array.isArray(parsed.review)) parsed.review = {};
      return parsed;
    } catch (e) { return freshState(); }
  }
  function saveState(){
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  var state = loadState();

  function fmt(ms){
    var total = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function remainingMs(){
    if (!state.started || !state.deadlineAt) return DATA.exam.durationMs;
    return Math.max(0, state.deadlineAt - Date.now());
  }
  function isSelfKind(q){ return q.answerKind === "fill-in" || q.answerKind === "reference-answer"; }
  function isAnswered(q){
    var a = state.answers[q.question];
    if (isSelfKind(q)) return String(a == null ? "" : a).trim() !== "";
    return !!String(a == null ? "" : a);
  }
  function answeredCount(){ return DATA.questions.filter(isAnswered).length; }

  // 客观题判分：单选 全对/错误/未作答；多选 全对6 / 非空真子集按 6×选对个数÷正确项数 / 含错选或空 0。
  function gradePicked(q, picked){
    picked = String(picked == null ? "" : picked);
    if (!picked) return { score: 0, verdict: "blank", label: "未作答", picked: "" };
    if (q.answerKind === "multi-choice") {
      var ans = String(q.answer);
      var ps = picked.split("");
      var as = ans.split("");
      var hasWrong = ps.some(function(c){ return as.indexOf(c) < 0; });
      if (hasWrong) return { score: 0, verdict: "wrong", label: "错误", picked: picked };
      if (picked === ans) return { score: q.score, verdict: "full", label: "全对", picked: picked };
      var correctChosen = ps.filter(function(c){ return as.indexOf(c) >= 0; }).length;
      var partial = Math.round(q.score * correctChosen / as.length * 100) / 100;
      return { score: partial, verdict: "partial", label: "部分", picked: picked };
    }
    if (picked === q.answer) return { score: q.score, verdict: "full", label: "全对", picked: picked };
    return { score: 0, verdict: "wrong", label: "错误", picked: picked };
  }
  function gradeObjective(q){ return gradePicked(q, state.answers[q.question]); }

  function statsFor(list){
    var r = { full: 0, partial: 0, wrong: 0, blank: 0, score: 0 };
    list.forEach(function(q){
      var g = gradeObjective(q);
      r.score += g.score;
      if (g.verdict === "full") r.full += 1;
      else if (g.verdict === "partial") r.partial += 1;
      else if (g.verdict === "wrong") r.wrong += 1;
      else r.blank += 1;
    });
    return r;
  }
  function objectiveStats(){
    var s = statsFor(SINGLE);
    var m = statsFor(MULTI);
    return { single: s, multi: m, score: s.score + m.score };
  }
  function selfScoreSum(){
    var sum = 0;
    SELF.forEach(function(q){
      var v = Number(state.selfScores[q.question] || 0);
      if (!isFinite(v) || v < 0) v = 0;
      if (v > q.score) v = q.score;
      sum += v;
    });
    return sum;
  }
  function reviewDueText(){
    var base = state.submittedAt ? new Date(state.submittedAt) : new Date();
    var due = new Date(base.getTime() + DATA.exam.review.dueOffsetHours * 60 * 60 * 1000);
    return due.getFullYear() + "-" + String(due.getMonth() + 1).padStart(2, "0") + "-" + String(due.getDate()).padStart(2, "0");
  }
  function reviewItems(){
    return OBJECTIVE.filter(function(q){ return gradeObjective(q).score < q.score; });
  }

  function renderChrome(){
    progressEl.textContent = "已答 " + answeredCount() + "/" + DATA.questions.length;
    timerEl.textContent = state.submitted ? "已交卷" : fmt(remainingMs());
    timerStateEl.textContent = state.submitted ? "已交卷" : (state.started ? "计时中" : "未开始");
    Array.prototype.forEach.call(qnavEl.querySelectorAll(".qnav-btn"), function(btn){
      var n = Number(btn.getAttribute("data-goto"));
      var q = QMAP[n];
      btn.setAttribute("data-current", String(n === state.current));
      btn.setAttribute("data-answered", String(isAnswered(q)));
    });
  }
  function showExamCard(n){
    Array.prototype.forEach.call(document.querySelectorAll(".exam-card"), function(card){
      card.hidden = Number(card.getAttribute("data-exam-q")) !== n;
    });
    state.current = n;
    renderChrome();
  }
  function setView(name){
    Object.keys(views).forEach(function(k){ views[k].hidden = k !== name; });
    body.dataset.view = name;
    state.view = name;
  }
  function fillControlsFromState(){
    Array.prototype.forEach.call(document.querySelectorAll(".choice-input"), function(input){
      var qAttr = input.getAttribute("data-choice-q");
      if (qAttr === null) return;
      var q = Number(qAttr);
      var cur = String(state.answers[q] || "");
      if (input.type === "checkbox") input.checked = cur.split("").indexOf(input.value) >= 0;
      else input.checked = cur === input.value;
    });
    Array.prototype.forEach.call(document.querySelectorAll(".ans-text"), function(ta){
      var q = Number(ta.getAttribute("data-q") || ta.getAttribute("data-text-q"));
      ta.value = state.answers[q] ? String(state.answers[q]) : "";
    });
    Array.prototype.forEach.call(document.querySelectorAll(".self-score"), function(input){
      var q = Number(input.getAttribute("data-q") || input.getAttribute("data-self-q"));
      input.value = Number(state.selfScores[q] || 0);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".reason-select"), function(sel){
      var q = Number(sel.getAttribute("data-q") || sel.getAttribute("data-reason-q"));
      sel.value = state.reasons[q] || "";
    });
  }

  function renderReview(){
    var list = document.getElementById("review-list");
    var items = reviewItems();
    var dueText = reviewDueText();
    var pending = 0, passed = 0;
    if (!items.length) {
      list.innerHTML = "<li>本次没有待回炉的客观题（单选错/未答、多选 0 分或比例部分分均会进入）。</li>";
    } else {
      var html = "";
      items.forEach(function(q){
        var g = gradeObjective(q);
        var kind = g.verdict === "blank" ? "未答" : (g.verdict === "partial" ? "部分得分" : "错选");
        var reason = state.reasons[q.question] ? REASONS[state.reasons[q.question]] : "未选错因";
        var rec = state.review[q.question] || { attempts: [], passed: false, reason: "" };
        var n = rec.attempts ? rec.attempts.length : 0;
        var stateHtml;
        if (rec.passed) {
          passed += 1;
          stateHtml = '<span class="review-done">已通过 ✓ · 复测 ' + n + ' 次</span>';
        } else {
          pending += 1;
          var label = n ? "继续回炉复测" : "进入回炉复测";
          var statusTxt = n ? '<span class="review-fail">已复测 ' + n + ' 次 · 未通过</span>' : '<span class="review-wait">待回炉</span>';
          stateHtml = statusTxt + '<button type="button" class="review-done-btn" data-retest-open="' + q.question + '">' + label + '</button>';
        }
        html += '<li class="review-item" data-review-q="' + q.question + '"><b>Q' + q.question + ' ' + kind + '</b><span class="r2tag">R2_RELEARN</span><span>你的答案 ' + (g.picked || "—") + " · 得分 " + g.score + "/" + q.score + " · " + reason + " · 原定复测 " + dueText + '</span>' + stateHtml + '</li>';
      });
      list.innerHTML = html;
    }
    var summaryEl = document.getElementById("review-summary");
    if (summaryEl) summaryEl.textContent = "待回炉 " + pending + " · 已通过 " + passed;
    var lineEl = document.getElementById("res-review-line");
    if (lineEl) lineEl.textContent = "待回炉 " + pending + " · 已通过 " + passed + "（客观题得分低于题分即入清单；多选比例部分分不算通过，复测须满分；填空与解答 8 题不进复测；本地隔离记录，不写 P-204，不等于官方掌握）";
  }

  function setRetestFeedback(kind, text){
    retestFeedback.hidden = false;
    retestFeedback.className = "retest-feedback " + kind;
    retestFeedback.textContent = text;
  }
  function closeRetest(){
    retestModal.hidden = true;
    retestActiveQ = null;
    retestQuestion.innerHTML = "";
    retestFeedback.hidden = true;
    retestFeedback.textContent = "";
    retestFeedback.className = "retest-feedback";
  }
  function openRetest(qNum){
    var src = document.getElementById("exam-q" + qNum);
    var obj = QMAP[qNum];
    if (!src || !obj) return;
    var rec = state.review[qNum] || { attempts: [], passed: false, reason: "" };
    if (rec.passed) return;
    retestActiveQ = qNum;
    var kindLabel = obj.answerKind === "multi-choice" ? "多选" : "单选";
    document.getElementById("retest-title").textContent = "回炉复测 · Q" + qNum + "（" + kindLabel + " " + obj.score + " 分）";
    var reason = state.reasons[qNum] ? REASONS[state.reasons[qNum]] : "未选错因";
    var ruleText = obj.answerKind === "multi-choice"
      ? "多选须全部选对（" + obj.score + " 分）才算通过；按 6×选对个数÷正确项数 折算的部分分不算通过，仍记一次未通过尝试。"
      : "单选选对得满分（" + obj.score + " 分）即通过。";
    document.getElementById("retest-sub").textContent = "原定复测 " + reviewDueText() + " · 错因：" + reason + " · " + ruleText + " 隔离演练可随时重做；提交后显示判定并记录，点击「关闭」回到成绩页。";
    retestQuestion.innerHTML = "";
    var stem = src.querySelector(".stem");
    var opts = src.querySelector(".options");
    if (stem) retestQuestion.appendChild(stem.cloneNode(true));
    if (opts) {
      var clonedOpts = opts.cloneNode(true);
      Array.prototype.forEach.call(clonedOpts.querySelectorAll("input"), function(inp){
        inp.checked = false;
        inp.name = "retest-q" + qNum;
        inp.id = "retest-q" + qNum + "-" + inp.value;
        inp.removeAttribute("data-choice-q");
        inp.removeAttribute("data-choice-value");
      });
      // 克隆 label 的 for 仍指向原题 id，移除后由包裹关系关联克隆 input，避免点标签误操作隐藏原题。
      Array.prototype.forEach.call(clonedOpts.querySelectorAll("label.opt"), function(lab){ lab.removeAttribute("for"); });
      retestQuestion.appendChild(clonedOpts);
    }
    retestFeedback.hidden = true;
    retestFeedback.textContent = "";
    retestFeedback.className = "retest-feedback";
    retestSubmit.disabled = false;
    retestSubmit.textContent = "提交复测";
    retestModal.hidden = false;
  }
  function submitRetest(){
    if (retestActiveQ === null) return;
    var qNum = retestActiveQ;
    var obj = QMAP[qNum];
    var checked = retestQuestion.querySelectorAll("input:checked");
    if (!checked.length) {
      setRetestFeedback("warn", "请先选择答案，再提交复测。");
      return;
    }
    var picked = Array.prototype.map.call(checked, function(i){ return i.value; }).sort().join("");
    var g = gradePicked(obj, picked);
    var rec = state.review[qNum] || { attempts: [], passed: false, reason: "" };
    if (!rec.attempts) rec.attempts = [];
    if (state.reasons[qNum]) rec.reason = state.reasons[qNum];
    rec.attempts.push({ picked: picked, score: g.score, passed: g.verdict === "full" });
    if (g.verdict === "full") rec.passed = true;
    state.review[qNum] = rec;
    saveState();
    Array.prototype.forEach.call(retestQuestion.querySelectorAll("input"), function(inp){ inp.checked = false; });
    if (g.verdict === "full") {
      setRetestFeedback("pass", "通过：你的答案 " + picked + "，正确答案 " + obj.answer + "，得 " + g.score + "/" + obj.score + " 分；第 " + rec.attempts.length + " 次复测全对，已记录本地回炉通过。");
      retestSubmit.disabled = true;
      retestSubmit.textContent = "已通过";
    } else if (g.verdict === "partial") {
      setRetestFeedback("warn", "部分得分：你的答案 " + picked + "，正确答案 " + obj.answer + "，按 6×选对个数÷正确项数 折算得 " + g.score + " 分（非空真子集）。多选须全部选对才算通过，本次记为一次未通过尝试；第 " + rec.attempts.length + " 次。");
      retestSubmit.disabled = false;
      retestSubmit.textContent = "再次提交复测";
    } else {
      setRetestFeedback("fail", "未通过：你的答案 " + picked + "，正确答案 " + obj.answer + "，得 0 分；第 " + rec.attempts.length + " 次复测未通过，建议回看解析后再次复测。");
      retestSubmit.disabled = false;
      retestSubmit.textContent = "再次提交复测";
    }
    renderReview();
  }

  function renderResult(){
    var stats = objectiveStats();
    var self = selfScoreSum();
    document.getElementById("res-objective").textContent = stats.score + " / " + DATA.exam.objectiveScore;
    document.getElementById("res-subjective").textContent = self + " / " + DATA.exam.subjectiveScore;
    document.getElementById("res-total").textContent = (stats.score + self) + " / " + DATA.exam.totalScore;
    document.getElementById("res-correct").textContent =
      "对" + stats.single.full + " · 错" + stats.single.wrong + " · 未答" + stats.single.blank +
      " ｜ 多选 全对" + stats.multi.full + " · 部分" + stats.multi.partial + " · 错" + stats.multi.wrong + " · 未答" + stats.multi.blank;
    document.getElementById("res-status").textContent = "客观题 " + DATA.exam.objectiveScore + " 分：单选 " + DATA.exam.singleCount + " 题×5 分，选对得 5 分、错答/未答 0 分；多选 " + DATA.exam.multiCount + " 题×6 分，全对 6 分、部分选对按 6×选对个数÷正确项数 折算、有错选或不选 0 分。填空 3 题 15 分与解答 5 题 77 分共 8 题 92 分整题自评（0—题分，超限夹取），不自动给分、不代表官方评分细则，不进回炉。";
    Array.prototype.forEach.call(document.querySelectorAll("[data-verdict-q]"), function(el){
      var q = Number(el.getAttribute("data-verdict-q"));
      var obj = QMAP[q];
      var g = gradeObjective(obj);
      var cls = g.verdict === "full" ? "ok" : (g.verdict === "partial" ? "partial" : (g.verdict === "wrong" ? "bad" : "blank"));
      el.className = "verdict " + cls;
      el.textContent = g.label + " +" + g.score + " 分";
      var your = document.querySelector("[data-your-q=\\"" + q + "\\"]");
      if (your) your.textContent = g.picked || "—";
      var scoreEl = document.querySelector("[data-score-q=\\"" + q + "\\"]");
      if (scoreEl) scoreEl.textContent = g.score;
      var box = document.querySelector("[data-reason-box-q=\\"" + q + "\\"]");
      if (box) box.hidden = g.verdict === "full";
    });
    Array.prototype.forEach.call(document.querySelectorAll(".self-score"), function(input){
      var q = Number(input.getAttribute("data-q") || input.getAttribute("data-self-q"));
      input.value = Number(state.selfScores[q] || 0);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".reason-select"), function(sel){
      var q = Number(sel.getAttribute("data-q") || sel.getAttribute("data-reason-q"));
      sel.value = state.reasons[q] || "";
    });
    renderReview();
  }
  function showResult(){
    setView("result");
    renderChrome();
    renderResult();
    window.scrollTo(0, 0);
  }
  function openSubmitModal(){
    var uObj = OBJECTIVE.filter(function(q){ return !isAnswered(q); }).length;
    var uSub = SELF.filter(function(q){
      var hasText = !!(state.answers[q.question] && String(state.answers[q.question]).trim());
      var score = Number(state.selfScores[q.question] || 0);
      var hasScore = isFinite(score) && score > 0;
      return !hasText && !hasScore;
    }).length;
    document.getElementById("submit-modal-text").textContent = "客观题未答 " + uObj + " 题；主观题未填 " + uSub + " 题。主观题（填空与解答 8 题）不自动判分，提交后对照参考答案整题自评；交卷后计时停止。";
    submitModal.hidden = false;
  }
  function closeSubmitModal(){ submitModal.hidden = true; }
  function submitExam(){
    if (state.submitted) return;
    state.submitted = true;
    state.submittedAt = Date.now();
    saveState();
    closeSubmitModal();
    showResult();
  }
  function startExam(){
    if (state.submitted) return;
    state.started = true;
    if (!state.startedAt) { state.startedAt = Date.now(); state.deadlineAt = state.startedAt + DATA.exam.durationMs; }
    saveState();
    setView("exam");
    showExamCard(state.current || 1);
    renderChrome();
    window.scrollTo(0, 0);
  }
  function tick(){
    if (state.started && !state.submitted) {
      if (remainingMs() <= 0) {
        state.submitted = true;
        state.submittedAt = Date.now();
        saveState();
        closeSubmitModal();
        showResult();
        return;
      }
      timerEl.textContent = fmt(remainingMs());
      timerStateEl.textContent = "计时中";
    }
  }
  function resetAll(){
    state = freshState();
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    restartModal.hidden = true;
    closeRetest();
    fillControlsFromState();
    setView("entry");
    renderChrome();
    window.scrollTo(0, 0);
  }
  function showEntry(){
    setView("entry");
    renderChrome();
  }

  document.getElementById("btn-start").addEventListener("click", startExam);
  document.getElementById("btn-submit").addEventListener("click", openSubmitModal);
  document.getElementById("cancel-submit").addEventListener("click", closeSubmitModal);
  document.getElementById("confirm-submit").addEventListener("click", submitExam);
  document.getElementById("btn-restart").addEventListener("click", function(){ restartModal.hidden = false; });
  document.getElementById("cancel-restart").addEventListener("click", function(){ restartModal.hidden = true; });
  document.getElementById("confirm-restart").addEventListener("click", resetAll);
  document.getElementById("review-list").addEventListener("click", function(ev){
    var btn = ev.target.closest("[data-retest-open]");
    if (!btn) return;
    openRetest(Number(btn.getAttribute("data-retest-open")));
  });
  document.getElementById("retest-close").addEventListener("click", closeRetest);
  document.getElementById("retest-submit").addEventListener("click", submitRetest);
  document.getElementById("btn-prev").addEventListener("click", function(){
    var n = Math.max(1, (state.current || 1) - 1);
    showExamCard(n); saveState();
  });
  document.getElementById("btn-next").addEventListener("click", function(){
    var n = Math.min(DATA.questions.length, (state.current || 1) + 1);
    showExamCard(n); saveState();
  });
  qnavEl.addEventListener("click", function(ev){
    var btn = ev.target.closest(".qnav-btn");
    if (!btn) return;
    showExamCard(Number(btn.getAttribute("data-goto")));
    saveState();
  });
  document.getElementById("exam-card-list").addEventListener("change", function(ev){
    var input = ev.target.closest(".choice-input");
    if (!input) return;
    var q = Number(input.getAttribute("data-choice-q"));
    if (input.type === "checkbox") {
      var vals = [];
      Array.prototype.forEach.call(document.querySelectorAll('.multi-input[data-choice-q="' + q + '"]:checked'), function(i){ vals.push(i.value); });
      vals.sort();
      state.answers[q] = vals.join("");
    } else {
      state.answers[q] = input.value;
    }
    saveState();
    renderChrome();
  });
  document.getElementById("exam-card-list").addEventListener("input", function(ev){
    var ta = ev.target.closest(".ans-text");
    if (!ta) return;
    var q = Number(ta.getAttribute("data-q") || ta.getAttribute("data-text-q"));
    state.answers[q] = ta.value;
    saveState();
    renderChrome();
  });
  document.getElementById("result-list").addEventListener("input", function(ev){
    var input = ev.target.closest(".self-score");
    if (!input) return;
    var q = Number(input.getAttribute("data-q") || input.getAttribute("data-self-q"));
    var max = QMAP[q].score;
    var v = Math.round(Number(input.value || 0));
    if (!isFinite(v) || v < 0) v = 0;
    if (v > max) { v = max; input.value = max; }
    state.selfScores[q] = v;
    saveState();
    renderResult();
  });
  document.getElementById("result-list").addEventListener("change", function(ev){
    var sel = ev.target.closest(".reason-select");
    if (!sel) return;
    var q = Number(sel.getAttribute("data-q") || sel.getAttribute("data-reason-q"));
    state.reasons[q] = sel.value;
    if (state.review[q]) state.review[q].reason = sel.value;
    saveState();
    renderReview();
  });
  document.addEventListener("keydown", function(ev){
    if (ev.key === "Escape") { closeSubmitModal(); restartModal.hidden = true; closeRetest(); }
    if (!retestModal.hidden) return;
    if (body.dataset.view === "exam" && !submitModal.hidden) return;
    if (body.dataset.view === "exam" && ev.key === "ArrowLeft") { var l = Math.max(1, (state.current || 1) - 1); showExamCard(l); saveState(); }
    if (body.dataset.view === "exam" && ev.key === "ArrowRight") { var r = Math.min(DATA.questions.length, (state.current || 1) + 1); showExamCard(r); saveState(); }
  });

  fillControlsFromState();
  renderChrome();
  if (state.submitted) showResult();
  else if (state.started) { setView("exam"); showExamCard(state.current || 1); renderChrome(); }
  else showEntry();
  setInterval(tick, 250);
})();
`;

// ---------- 内嵌 model（JSON 转义：防 </script>、裸 $、裸反斜杠命令；JSON.parse 可完整还原） ----------
let modelJson = JSON.stringify(model, null, 2);
modelJson = modelJson.replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
modelJson = modelJson.replace(/\$/g, '\\u0024');
modelJson = modelJson.replace(/\\\\/g, '\\u005c');
const embeddedModel = JSON.parse(modelJson);
assert(JSON.stringify(embeddedModel) === JSON.stringify(model), '内嵌 #exam-data JSON 转义后无法还原为同一 model');

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>2026 湖北·数学 · 限时模考（v44 · 隔离样板）</title>
<style>${katexCss}
${css}</style>
</head>
<body data-view="entry">
<div class="wrap">
<header class="top">
<p class="kicker">P-209 · v44 隔离试跑 · 2026 湖北数学 HB-001 · 限时模考与回炉复测闭环（第78棒）</p>
<h1>2026 湖北·数学 · 限时模考（v44 · 隔离样板）</h1>
<p class="sub">2026 年湖北高考（新高考 I 卷）数学 HB-001 · 120 分钟 · 满分 150 分 · 8 单选 40 分 + 3 多选 18 分自动判分 + 3 填空 15 分与 5 解答 77 分共 92 分整题自评 + 客观题回炉复测 · 题目数据来自 gk2026-hb-SX 题库（只读）</p>
</header>

<section id="view-entry" class="view" aria-label="入口">
<div class="hero">
<div class="stat"><b>19</b><span>题（8 单选 + 3 多选 + 3 填空 + 5 解答）</span></div>
<div class="stat"><b>150</b><span>分 / 120 分钟（58 自动判分 + 92 整题自评）</span></div>
<div class="stat"><b>120:00</b><span>限时，交卷即停</span></div>
<div class="stat"><b>1</b><span>道题配图（Q15，doc-0115.png）</span></div>
</div>
<div class="notice">
题型分值构成：8 单选 40 分 + 3 多选 18 分 + 3 填空 15 分 + 5 解答 77 分（客观题 58 分 + 填空解答自评 92 分，合计 150 分）。
真实题源：${esc(model.paper.sourceTitle)}（HB-001，2026 年湖北卷数学，${esc(model.source.quality)}）。本页为隔离样板：<b>8 单选 + 3 多选 + 3 填空 + 5 解答</b>，共 <b>19 题 / 150 分 / 120 分钟</b>；<b>8 单选 40 分 + 3 多选 18 分共 11 道客观题 58 分自动判分；3 填空 15 分 + 5 解答 77 分共 8 题 92 分整题自评</b>。<b>多选全对 6 分、部分选对按 6×选对个数÷正确项数 折算（待核官方评分细则）、有错选 0 分</b>；<b>填空与解答 8 题共 92 分整题自评，不自动判分</b>。客观题（单选 + 多选）得分低于题分即生成次日复测的本地回炉清单，可在清单里<b>重做原题、提交复测、记录每次选择与是否通过</b>；<b>填空与解答不进复测</b>（多选部分分不算通过，复测须满分）。所有记录只写本地，<b>只写本地，不写 P-204</b>、不写线上产品，<b>不等同官方掌握结论</b>。本页离线运行，不加载任何外部资源。
</div>
<div class="entry-cta">
<button id="btn-start" class="primary" type="button">开始考试（120:00）</button>
<span class="meta">开始后计时；刷新页面自动恢复进度与计时。</span>
</div>
<details class="src" open><summary>评分与数据口径（点开/收起）</summary>
<p class="meta">1. 单选 8 题 ×5 分 = 40 分（Q1—Q8，答案 ${EXPECT_SINGLE_ANSWERS.join(',')}；源 MD L${singleRuleLineNo}），选对得 5 分，错答/未答 0 分。</p>
<p class="meta">2. 多选 3 题 ×6 分 = 18 分（Q9—Q11，答案 ${EXPECT_MULTI_ANSWERS.join(',')}）。源 MD L${multiRuleLineNo} 原句：「${MULTI_RULE_QUOTE}」即全部选对得 6 分、部分选对得部分分、有错选得 0 分；本包将“部分分”细化为 <b>6×选对个数÷正确项数</b>（如 Q9 ACD 选 1 项得 2 分、选 2 项得 4 分；Q10 BC 选 1 项得 3 分；Q11 BCD 选 1 项得 2 分、选 2 项得 4 分），该比例折算源卷未写明，<b>待核官方评分细则（U-Multi）</b>；不选按 0 分（未作答）。</p>
<p class="meta">3. 填空 3 题 ×5 分 = 15 分（Q12—Q14，参考答案含 LaTeX 公式，无法文本等价比对）与解答 5 题 77 分（Q15 13 / Q16 15 / Q17 15 / Q18 17 / Q19 17），<b>填空与解答 8 题共 92 分整题自评</b>（0—该题分数，输入超限夹取），不拆小问均分，不代表官方评分细则，<b>不进复测</b>。</p>
<p class="meta">4. 时长：源 MD 全文不含“分钟”（0 次），未载考试时长；本包按 2026 新课标Ⅰ卷数学科目 120 分钟设定（U-Time，待核），不是源卷引文。</p>
<p class="meta">5. 图：按 SPEC §5 唯一映射，仅 Q15 题干导入段之后、(1) 小问之前插入 doc-0115.png（直三棱柱，98,952 B）；源 MD 中其余 9 张详解辅助图与卷头图 doc-0001.png 本包不取（U-Vis），详解文字保留。Q15 题干内“（见图：…）”文字说明按普通段落保留，不另作图注。</p>
<p class="meta">6. 回炉复测（v44）：仅 11 道客观题得分低于题分者入清单（单选错/未答；多选 0 分或比例部分分）。原定复测日为交卷后 24 小时；复测须满分才通过（单选 5 分；多选全对 6 分），多选部分分复测不算通过并记一次未通过 attempt。填空与解答 8 题只自评，不进复测。</p>
<p class="meta">7. 数据：${esc(model.paper.id)} · ${esc(model.source.quality)}；本页由 scripts/build.mjs 从题库 JSON 只读解析（p209/exam-model/v1 · ${VERSION}），1,298 段公式在构建期由 KaTeX 0.16.11 静态渲染、字体已 base64 内嵌，输出确定性可复跑；仅写本机 localStorage 键 ${STORAGE_KEY}。</p>
</details>
</section>

<section id="view-exam" class="view" aria-label="作答" hidden>
<div class="exambar">
<div><b id="exam-progress">已答 0/19</b> · <span id="timer-state">未开始</span></div>
<div class="timer" id="exam-timer">120:00</div>
</div>
<nav class="qnav" id="qnav" aria-label="题目导航">${qnav}</nav>
<div id="exam-card-list">
${examCards}
</div>
<div class="bottom-actions">
<button id="btn-prev" class="ghost" type="button">上一题</button>
<button id="btn-next" class="ghost" type="button">下一题</button>
<span class="spacer"></span>
<button id="btn-submit" class="primary" type="button">交卷</button>
</div>
</section>

<section id="view-result" class="view" aria-label="成绩与解析" hidden>
<div class="summary">
<h2>交卷结果</h2>
<div class="summary-grid">
<div><span>客观题自动判分</span><b id="res-objective">0 / 58</b></div>
<div><span>填空与解答自评</span><b id="res-subjective">0 / 92</b></div>
<div><span>总分</span><b id="res-total">0 / 150</b></div>
<div><span>客观题判定</span><b id="res-correct">—</b></div>
</div>
<p class="meta" id="res-status"></p>
<p class="meta" id="res-review-line"></p>
</div>
<div class="review-panel" id="review-panel">
<h2>待回炉清单（本地隔离）<span class="review-summary" id="review-summary">待回炉 0 · 已通过 0</span></h2>
<p class="meta">规则：客观题（单选 + 多选）得分低于题分 → R2_RELEARN，原定次日复测。单选错/未答、多选 0 分或比例部分分均入清单；点「进入回炉复测」重做原题，每次提交记录所选答案、得分与是否通过；多选部分分不算通过，复测须满分（单选 5 / 多选 6）。填空与解答 8 题只自评，不进本清单。只写本机 localStorage（${STORAGE_KEY}），不写 P-204，不等于官方掌握。</p>
<ul id="review-list"></ul>
</div>
<h2>逐题结果与解析</h2>
<div id="result-list">
${resultCards}
</div>
<div class="entry-cta"><button id="btn-restart" class="ghost" type="button">重新作答（清空本机记录）</button></div>
</section>

<footer>
P-209 · v44 隔离试跑 · 2026 湖北数学 HB-001 · 数据只读解析自 2026 湖北新高考 I 卷数学题库（p209/exam-model/v1 · ${VERSION}）· 页面离线自包含、公式构建期静态渲染、不加载外部资源 · 第78棒 · 隔离样板（非官方结论）
</footer>
</div>

<div class="modal" id="retest-modal" hidden role="dialog" aria-modal="true" aria-labelledby="retest-title">
<div class="modal-card wide">
<h2 id="retest-title">回炉复测</h2>
<p class="meta" id="retest-sub"></p>
<div class="retest-question" id="retest-question"></div>
<div class="retest-feedback" id="retest-feedback" hidden></div>
<div class="modal-actions"><button id="retest-close" class="ghost" type="button">关闭</button><button id="retest-submit" class="primary" type="button">提交复测</button></div>
</div>
</div>
<div class="modal" id="submit-modal" hidden role="dialog" aria-modal="true" aria-labelledby="submit-modal-title">
<div class="modal-card">
<h2 id="submit-modal-title">确认交卷</h2>
<p id="submit-modal-text"></p>
<div class="modal-actions"><button id="cancel-submit" class="ghost" type="button">继续作答</button><button id="confirm-submit" class="primary" type="button">确认交卷</button></div>
</div>
</div>
<div class="modal" id="restart-modal" hidden role="dialog" aria-modal="true" aria-labelledby="restart-modal-title">
<div class="modal-card">
<h2 id="restart-modal-title">重新作答？</h2>
<p class="meta">将清空本机的作答、自评、错因与回炉记录，计时从 120:00 重新开始。此操作不可撤销。</p>
<div class="modal-actions"><button id="cancel-restart" class="ghost" type="button">取消</button><button id="confirm-restart" class="primary" type="button">确认清空并重来</button></div>
</div>
</div>

<script id="exam-data" type="application/json">${modelJson}</script>
<script>${js}</script>
</body>
</html>
`;

// ---------- KaTeX 渲染结果统一断言 ----------
if (katexErrors.length) {
  for (const e of katexErrors) console.error('KATEX ERROR', e.ctx, JSON.stringify(e.tex), e.error || '');
  throw new Error('KaTeX 渲染失败 ' + katexErrors.length + ' 处');
}
check(katexRenderCount === 1298, `KaTeX 构建期渲染段数=1298（实际 ${katexRenderCount}）`);

// ---------- 写产物 ----------
fs.writeFileSync(OUT_DATA, JSON.stringify(model, null, 2) + '\n', 'utf8');
fs.writeFileSync(OUT_HTML, html, 'utf8');

const dataBuf = fs.readFileSync(OUT_DATA);
const htmlBuf = fs.readFileSync(OUT_HTML);
const dataHash = sha256(dataBuf);
const htmlHash = sha256(htmlBuf);

// ---------- 产物结构自检（静态计数，构建期即可判定） ----------
const countOcc = (s, sub) => s.split(sub).length - 1;
check(countOcc(html, 'class="card exam-card q-card"') === 19, 'HTML 含 19 张作答卡 section.q-card');
check(countOcc(html, 'class="card result-card"') === 19, 'HTML 含 19 张结果卡');
check(countOcc(html, 'class="qnav-btn nav-btn"') === 19, 'HTML 含 19 个导航 button.nav-btn[data-q]');
check(countOcc(html, 'type="radio" class="choice-input"') === 32, 'HTML 含 32 个单选 radio');
check(countOcc(html, 'type="checkbox" class="choice-input multi-input"') === 12, 'HTML 含 12 个多选 checkbox.multi-input');
check(countOcc(html, 'class="ans-text"') === 8, 'HTML 含 8 个 textarea.ans-text');
check(countOcc(html, 'class="self-score"') === 8, 'HTML 含 8 个 input.self-score');
check(countOcc(html, 'class="reason-select"') === 11, 'HTML 含 11 个 select.reason-select');
check(countOcc(html, '<figure class="fig" data-q="15">') === 1, 'HTML 含 1 个 figure.fig[data-q="15"]');
check(countOcc(html, 'class="fig-img" src="assets/doc-0115.png"') === 1, 'HTML 含 1 个 img.fig-img 相对引用');
check(countOcc(html, '<p class="fignote">') === 0, 'HTML 无 p.fignote');
check(countOcc(html, '<span class="tex">') === 1298, 'HTML 含 1298 个 KaTeX span.tex');
// 自评 max 序列
const maxSeq = [...html.matchAll(/<input type="number" class="self-score"[^>]*?max="(\d+)"/g)].map((m) => Number(m[1]));
check(JSON.stringify(maxSeq) === JSON.stringify([5, 5, 5, 13, 15, 15, 17, 17]), 'self-score max 序列 5,5,5,13,15,15,17,17：' + maxSeq.join(','));
// textarea name 序列
const taNames = [...html.matchAll(/<textarea[^>]*class="ans-text"[^>]*name="(ans\d+)"/g)].map((m) => m[1]);
check(JSON.stringify(taNames) === JSON.stringify(['ans12', 'ans13', 'ans14', 'ans15', 'ans16', 'ans17', 'ans18', 'ans19']), 'textarea name=ans12..ans19');
// 单选/多选 name 分布
for (let n = 1; n <= 8; n += 1) check(countOcc(html, `name="q${n}"`) === 4, `Q${n} 4 个 radio name=q${n}`);
for (let n = 9; n <= 11; n += 1) check(countOcc(html, `name="q${n}"`) === 4, `Q${n} 4 个 checkbox name=q${n}`);
for (let n = 12; n <= 19; n += 1) check(countOcc(html, `name="q${n}"`) === 0, `Q${n} 自评题无 name=q${n} 选择控件`);
check(!/<script[^>]*src=/i.test(html) && !/<link[^>]*href=/i.test(html), 'HTML 无外部 script/link');
check(!/(?:src|href)\s*=\s*["']https?:/i.test(html), 'HTML 无 http(s) 外链 src/href');
check(!/fetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html), 'HTML 无 fetch(/XMLHttpRequest');
check(!/https?:\/\//.test(html), 'HTML 全文无 http(s) 字面量（SVG xmlns 已移除、内嵌 JSON 已转义）');
check(!html.includes('katex-error'), 'HTML 无 katex-error 类');
// 旧口径扫描：先剥掉 woff2 base64 data URI（base64 字母表内可能随机命中 v43 等纯字母数字 token，属误报）。
const htmlNoB64 = html.replace(/data:font\/woff2;base64,[A-Za-z0-9+/=]+/g, 'data:font/woff2;base64,<B64>');
for (const bad of ['75:00', '100 分', 'v43', '物理', 'HB-005', 'v41-', 'v42-', 'D,C,B,C,C,B,B', '150 分钟']) {
  check(!htmlNoB64.includes(bad), 'HTML 不含旧口径残留串：' + bad);
}
check(html.includes('2026 湖北·数学 · 限时模考（v44 · 隔离样板）') && html.includes('第78棒') && html.includes('隔离样板'), '标题/页脚含 2026 湖北·数学、v44、第78棒、隔离样板');
check(html.includes('data-view="entry"') && html.includes('id="exam-timer">120:00<'), '初始 data-view=entry 且计时器静态为 120:00');
// 入口可见文本（去 script/style/标签）
const visibleText = html
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<[^>]+>/g, '');
for (const phrase of [
  '19', '150', '120:00',
  '8 单选 40 分 + 3 多选 18 分 + 3 填空 15 分 + 5 解答 77 分',
  '多选全对 6 分、部分选对按 6×选对个数÷正确项数 折算（待核官方评分细则）、有错选 0 分',
  '填空与解答 8 题共 92 分整题自评，不自动判分',
  '只写本地，不写 P-204',
  '填空与解答不进复测',
  '6×选对个数',
  'P-204',
]) {
  check(visibleText.includes(phrase), '入口/页面可见文本含规定句：' + phrase.slice(0, 22));
}
check(!visibleText.includes('75:00') && !visibleText.includes('100 分'), '可见文本无旧时长/旧满分');

const report = {
  ok: true,
  tool: 'p209-v44-shuxue-exam-build',
  version: VERSION,
  builtAt: BASE_DATE,
  inputs: {
    bank: { path: SRC_BANK_REL, bytes: bankBuf.length, sha256: BANK_PIN.sha256 },
    md: { path: SRC_MD_REL, bytes: mdBuf.length, sha256: MD_PIN.sha256, singleRuleLine: singleRuleLineNo, multiRuleLine: multiRuleLineNo, fillSectionLine: fillSectionLineNo, answerSectionLine: answerSectionLineNo, minuteOccurrences: 0 },
    image: { path: SRC_IMG_DIR_REL + '/' + IMG_PIN.file, bytes: IMG_PIN.bytes, sha256: IMG_PIN.sha256 },
    katex: {
      path: KATEX_JS_REL, bytes: katexJsBuf.length, sha256: KATEX_JS_PIN.sha256,
      cssPath: KATEX_CSS_REL, cssBytes: katexCssBuf.length, cssSha256: KATEX_CSS_PIN.sha256,
      version: '0.16.11', woff2Count: Object.keys(fontData).length, woff2BytesTotal,
    },
  },
  files: {
    html: { path: 'index.html', bytes: htmlBuf.length, sha256: htmlHash },
    data: { path: 'data/exam-model-v1.json', bytes: dataBuf.length, sha256: dataHash },
    assets: {
      path: 'assets/',
      count: assetRecords.length,
      bytesTotal: assetBytesTotal,
      files: assetRecords.map((r) => ({ file: r.file, bytes: r.bytes, sha256: r.sha256, question: r.question, placement: r.placement })),
    },
  },
  // v43 兼容别名：verify 旧脚本读 outputs.model/html/assets
  outputs: {
    model: { path: 'data/exam-model-v1.json', bytes: dataBuf.length, sha256: dataHash },
    html: { path: 'index.html', bytes: htmlBuf.length, sha256: htmlHash },
    assets: { count: assetRecords.length, bytesTotal: assetBytesTotal, files: assetRecords.map((r) => ({ file: r.file, bytes: r.bytes, sha256: r.sha256, question: r.question })) },
  },
  counts: {
    questions: 19,
    single: 8,
    multi: 3,
    fill: 3,
    subjective: 5,
    choice: 11,
    selfScore: 8,
    scoreTotal: TOTAL_SCORE,
    objectiveScore,
    subjectiveScore,
    durationMinutes: DURATION_MINUTES,
    figures: figureRefCount,
    figureFiles: uniqueFiles.length,
    figureQuestions: 1,
    fignotes: fignoteCount,
    katexRendered: katexRenderCount,
    katexErrors: katexErrors.length,
    displayMath: displayMathCount,
    stemCharsMin: stemMin.chars,
    stemCharsMax: stemMax.chars,
    stemCharsMinQuestion: stemMin.n,
    stemCharsMaxQuestion: stemMax.n,
  },
  stemChars: {
    unit: 'code-points of raw bank stem（含 LaTeX 源码、空白与换行；非渲染后可见字数）',
    min: stemMin.chars, max: stemMax.chars, minQuestion: stemMin.n, maxQuestion: stemMax.n,
  },
  answerKey: ANSWER_KEY,
  assertions,
  assertionCount: assertions.length,
  assumptions: [
    '【multiPartialRule / U-Multi】多选比例部分分按 6×选对个数÷正确项数 折算（非空真子集；含错选或空=0）。源 MD L' + multiRuleLineNo + ' 仅写“全部选对的得6分,部分选对的得部分分,有选错的得0分”，未写折算比例；6k/n 为本包细化细则，待核官方评分细则。固定样例：Q9 ACD 选 A=2、AC=4；Q10 BC 选 B=3；Q11 BCD 选 B=2、BC=4。',
    '【U-Time】源 MD 全文“分钟”0 次，未载考试时长；durationMinutes=120/durationMs=7200000 按 2026 新课标Ⅰ卷数学科目时长设定，非源卷引文，待核（D 项）。',
    '【U-Fill】填空 Q12—Q14 答案含 LaTeX（如 $\\dfrac{\\sqrt{66}}{6}$、Q13 双空 ①②），无法文本等价比对，作“参考答案+整题自评 0—5”，不自动判分、不进回炉；与解答 Q15—Q19 合计自评 8 题 92 分。',
    '【解析图不取 / U-Vis】全卷唯一题干图为 Q15 doc-0115.png（MD L103）；其余 9 张唯一“图”（doc-0257/doc-0367/doc-0428.jpeg/doc-0510/doc-0522/doc-0551/doc-0562/doc-0617 两处）均在详解区，doc-0001.png（206 B）为卷头图，均不取；解析文字保留，可能影响可读性。',
    '【图位】Q15 源题干为“如图…中点。”+独立段“（见图：…）”+“(1)/(2)”；v44 不产出 p.fignote（fignoteCount=0），该“（见图：…）”文字按普通 p.txt 保留；doc-0115.png 以 figure.fig[data-q="15"] 插在第一个 (1) 小问块之前（题干导入段与图说明之后），figure 内仅 img.fig-img（无 figcaption、无 p.fignote）。',
    '【已答口径·主对话 2027-01-02 勘误已确认】“已答”沿用 v43 口径：客观题有选中、自评题有文字即已答；自评分数不作为“已答”依据（Q12 填文字 x 计入）。固定样例已答＝Q1—Q6/Q8 共 7 单选（Q7 空）+Q9/Q10/Q11 共 3 多选+Q12/Q15/Q16 共 3 段文字＝13，进度显示 13/19；SPEC §8 步骤 3/4 所写 12/19 系笔误，以 13/19 为准。交卷确认弹层的主观未填 M 与进度口径不同：M＝8 道自评题中“既无文字且无正自评分数”者（交卷前可先自评打分，故同时看文字与分数）；固定样例交卷时自评均未打分，Q12/Q15/Q16 有文字，M=5，客观未答 N=1（仅 Q7）。',
    '【MD 规则行号·主对话 2027-01-02 勘误】单选 L' + singleRuleLineNo + '（一,选择题：8 小题×5 分共 40 分）、多选 L' + multiRuleLineNo + '（二,选择题：3 小题×6 分共 18 分，含“全部选对的得6分,部分选对的得部分分,有选错的得0分”）、填空 L' + fillSectionLineNo + '（三,填空题：3 小题×5 分共 15 分）、解答 L' + answerSectionLineNo + '（四,解答题：5 小题共 77 分）；构建按内容定位并断言实测行号，report.inputs.md 记录 singleRuleLine/multiRuleLine/fillSectionLine/answerSectionLine。',
    '【D-HB017 / D-EN】用户提示的 HB-017、312 图为 2024 数学且 images/HB-017 为空；2026 数学实为 HB-001（1205 次图片引用/801 文件，其中 1194 次为公式 jpg，公式一律用题库 LaTeX 不 zip 图）。英语 HB-003 未选（听力 30 分无音频、七选五 type/kind 不一致、作文 40 分需大段输入）。',
    '【Q17 表格】Q17 解析含 Markdown 管道表（分布列），v44 不引入 markdown 解析器，按纯文本段落原样展示（其中公式仍构建期 KaTeX 渲染）；不影响判分。',
    '【确定性】构建期无 Date.now()/随机数，builtAt 固定 2027-01-02；运行时计时/交卷时间戳仅存浏览器 localStorage，不影响产物哈希。',
    '【内嵌 JSON 转义】#exam-data 对 $、反斜杠、<>& 做 Unicode 转义（JSON.parse 可完整还原，构建期已深等校验），避免裸 $/\\dfrac 与 </script> 出现在 HTML 源码文本；KaTeX 源码注释（annotation）内的 TeX 位于 span.tex 内，不计为“.tex 外残留”。',
    '【回炉存储】review[q]={reason,attempts:[{picked,score,passed}],passed}；多选部分分 attempt.passed=false，复测全对（verdict=full）才置 passed=true；localStorage 仅写 p209-v44-shuxue2026-exam-v1，不写 P-204、不写 content/应用。',
    '【KaTeX】vendor 0.16.11，katex.min.js 275,414 B、katex.min.css 23,335 B、20 个 woff2 合计 259,792 B 全部 base64 内嵌；renderToString throwOnError:true，1,298/1,298 通过、0 错误；SVG xmlns 已移除，全页无 http(s) 字面量/外链/fetch/XHR。',
  ],
};
fs.writeFileSync(OUT_REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log('P209_V44_SHUXUE_EXAM_BUILD OK');
console.log('data   ', OUT_DATA, dataBuf.length, dataHash.slice(0, 16));
console.log('html   ', OUT_HTML, htmlBuf.length, htmlHash.slice(0, 16));
console.log('assets ', assetRecords.length, 'files /', assetBytesTotal, 'bytes');
console.log('katex  ', katexRenderCount, 'formula segments; fignotes', fignoteCount, '; figures', figureRefCount, '; displayMath', displayMathCount);
console.log('counts ', JSON.stringify(report.counts));
console.log('assertions', assertions.length);
