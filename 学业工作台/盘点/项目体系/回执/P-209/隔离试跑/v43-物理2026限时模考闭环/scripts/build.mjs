// P-209 v43 · 2026 湖北物理 HB-005 整卷限时模考 + 回炉复测闭环 · 隔离样板构建脚本（子智能体 B 草案）
// 只读输入：学业工作台/content/quiz/banks/gk2026-hb-WL.json、HB-005 源 MD（对照）、images/HB-005、vendor/katex
// 只写 ROOT（本草案目录）：data/、index.html、assets/、reports/
// 确定性：无 Date.now()/随机；builtAt 固定 BASE_DATE；两次运行 data/html/report sha256 一致。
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
    const probe = path.join(dir, '学业工作台', 'content', 'quiz', 'banks', 'gk2026-hb-WL.json');
    if (fs.existsSync(probe)) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) throw new Error('向上查找仓库根失败：未找到 学业工作台/content/quiz/banks/gk2026-hb-WL.json');
    dir = parent;
  }
}
const REPO = findRepoRoot(HERE);

const SRC_BANK_REL = '学业工作台/content/quiz/banks/gk2026-hb-WL.json';
const SRC_MD_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-005_2026年高考湖北卷物理高考真题试卷含详解.md';
const SRC_IMG_DIR_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-005';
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

const VERSION = 'v43-wuli2026-exam-v1';
const STORAGE_KEY = 'p209-v43-wuli2026-exam-v1';
const BASE_DATE = '2027-01-02';
const EXAM_ID = 'HB-005-2026-wuli';
const DURATION_MINUTES = 75;
const DURATION_MS = DURATION_MINUTES * 60 * 1000;
const TOTAL_SCORE = 100;
const OBJECTIVE_SCORE = 40;
const SUBJECTIVE_SCORE = 60;
const MULTI_FULL = 4;
const MULTI_PARTIAL = 2;
const ANSWER_KEY = 'D,C,B,C,C,B,B | AC,BD,AD';
const DURATION_NOTE = '本试卷满分100分,考试时间75分钟。';
const SCORING_NOTE = '每小题全部选对的得4分,选对但不全的得2分,有选错的得0分。';

const BANK_PIN = { bytes: 41033, sha256: '53ef3eb00ce2727644d21c9751a73bee563d34bbc886af7af5b0d0d1b5ad0903' };
const MD_PIN = { bytes: 34517, sha256: '1d594311748dda8c2db402f5f52cf494d50a4d662dee6aa5d1031fe118a7889b' };
const EXPECT_SCORES = [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 8, 9, 9, 16, 18];
const EXPECT_SINGLE_ANSWERS = ['D', 'C', 'B', 'C', 'C', 'B', 'B'];
const EXPECT_MULTI_ANSWERS = ['AC', 'BD', 'AD'];

// SPEC §5 唯一映射表（11 道有图题；Q11 两个文件；表内共 12 个文件 / 12 条引用）。
// 放置规则（主对话 2027-01-02 补充，四核组目检确认）：
//   figures[0] 插在该题第一个 p.fignote 之后；无 fignote（Q5/Q8/Q9/Q10）则追加到题干末尾（最后一段之后）；
//   若有第二个 figure（仅 Q11），插在最后一个 fignote 之后。
const FIGURE_PLAN = {
  4: [{ file: 'doc-0004.png', cap: '第 4 题图 1 · v-t 图像：0→2t₀ 匀加速、2t₀→3t₀ 匀速、3t₀→4t₀ 匀减速', bytes: 22050, sha16: 'dd66cc5b92588740' }],
  5: [{ file: 'doc-0011.png', cap: '第 5 题图 1 · 竖直圆环、弹簧与小球', bytes: 69500, sha16: '0380d6f36e77baa2' }],
  7: [{ file: 'doc-0032.png', cap: '第 7 题图 1 · 水平导轨、电阻 R 与正方形 abcd 磁场区', bytes: 15565, sha16: '87a55fed524713df' }],
  8: [{ file: 'doc-0042.png', cap: '第 8 题图 1 · 理想变压器（原线圈与多个副线圈）', bytes: 23468, sha16: '26c035661fb2540c' }],
  9: [{ file: 'doc-0047.png', cap: '第 9 题图 1 · 竖直圆环轨道内的小球', bytes: 100130, sha16: 'de0d8764b3ccab2d' }],
  10: [{ file: 'doc-0051.png', cap: '第 10 题图 1 · 山沟竖直截面与圆弧', bytes: 48609, sha16: 'd418171508dbded5' }],
  11: [
    { file: 'doc-0061.png', cap: '第 11 题图 1 · 图（a）电路图 + 图（b）螺旋测微器（合图）', bytes: 259753, sha16: 'f31e1dac98a032d3' },
    { file: 'doc-0073.png', cap: '第 11 题图 2 · 图（c）U–IL 图像', bytes: 530275, sha16: 'fd3c719cf04bdfb5' },
  ],
  12: [{ file: 'doc-0076.png', cap: '第 12 题图 1 · 气垫导轨与光电门装置', bytes: 147794, sha16: '334586d19aeb6bf0' }],
  13: [{ file: 'doc-0089.png', cap: '第 13 题图 1 · 波形图（y/cm −1~1，x/m 0~12）', bytes: 200807, sha16: '5e1f3d38a2b841b2' }],
  14: [{ file: 'doc-0101.png', cap: '第 14 题图 1 · xOy 平面：电场、半圆磁场与 M/N 点', bytes: 132317, sha16: 'ec83a76f67f77ee1' }],
  15: [{ file: 'doc-0104.png', cap: '第 15 题图 1 · 两侧 30° 斜面与水平轨道 A/B，甲、乙', bytes: 30007, sha16: 'df70b56f6aafb2b6' }],
};

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const assert = (cond, msg) => { if (!cond) throw new Error('ASSERT FAIL: ' + msg); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const assertions = [];
const check = (cond, msg) => { assert(cond, msg); assertions.push(msg); };

fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
fs.mkdirSync(OUT_ASSETS, { recursive: true });

// ---------- 输入 pins ----------
assert(fs.existsSync(SRC_BANK), '找不到题库 JSON：' + SRC_BANK);
const bankBuf = fs.readFileSync(SRC_BANK);
check(bankBuf.length === BANK_PIN.bytes && sha256(bankBuf) === BANK_PIN.sha256, '题库 gk2026-hb-WL.json 字节/sha256 与 SPEC §1 一致');
assert(fs.existsSync(SRC_MD), '找不到 HB-005 源 MD：' + SRC_MD);
const mdBuf = fs.readFileSync(SRC_MD);
check(mdBuf.length === MD_PIN.bytes && sha256(mdBuf) === MD_PIN.sha256, 'HB-005 源 MD 字节/sha256 与 SPEC §1 一致');
assert(fs.existsSync(KATEX_JS) && fs.existsSync(KATEX_CSS), '找不到 vendor KaTeX');
const katexJsBuf = fs.readFileSync(KATEX_JS);
const katexCssBuf = fs.readFileSync(KATEX_CSS);
check(katexJsBuf.length === 275414 && katexCssBuf.length === 23335, 'KaTeX js/css 字节与 SPEC §6 一致（275414/23335）');

const bank = JSON.parse(bankBuf.toString('utf8'));
check(bank.schema === 'quiz-bank/v1' && bank.source === 'gk2026-hb' && bank.subject === 'WL' && bank.count === 15 && bank.items.length === 15, '题库 schema/source/subject/count=15');

// ---------- KaTeX 构建期渲染 ----------
const katex = require(KATEX_JS);
assert(typeof katex.renderToString === 'function', 'katex.min.js 未导出 renderToString');
let katexRenderCount = 0;
const katexErrors = [];
function renderTex(tex, ctx) {
  let html;
  try {
    html = katex.renderToString(tex, { throwOnError: false, output: 'html', displayMode: false, strict: 'ignore' });
  } catch (e) {
    katexErrors.push({ ctx, tex, error: String(e && e.message || e) });
    return esc(tex);
  }
  katexRenderCount += 1;
  // HTML5 内联 SVG 不需要 xmlns；移除其中的 w3.org 命名空间字面量（非网络请求），保证产物全文无 http(s)。
  html = html.replace(/\s+xmlns="https?:\/\/www\.w3\.org\/2000\/svg"/g, '');
  if (html.includes('katex-error')) katexErrors.push({ ctx, tex });
  return '<span class="tex">' + html + '</span>';
}
// 把一段纯文本中的每个 $...$ 内联公式渲染；非公式部分 HTML 转义。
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
check(items.every((q, i) => q.n === i + 1), '题号 n=1..15 不重不漏');
check(items.every((q) => q.source === 'gk2026-hb' && q.subject === 'WL' && q.id === 'GK2026-WL-' + String(q.n).padStart(2, '0')), '题库 id/source/subject 一致');

const parseScore = (s) => {
  const mm = String(s).match(/^(\d+)\s*分$/);
  assert(!!mm, '分值字段无法解析：' + s);
  return Number(mm[1]);
};
const stripNo = (s) => String(s).trim().replace(/^\d{1,2}[.．、]\s*/, '');
const stripScorePrefix = (s) => String(s).trim().replace(/^（\s*\d+\s*分\s*）\s*/, '');
const paras = (s) => String(s).replace(/\r/g, '').split(/\n+/).map((t) => t.trim()).filter(Boolean).map((text) => ({ type: 'text', text }));

const scores = items.map((q) => parseScore(q.score));
check(JSON.stringify(scores) === JSON.stringify(EXPECT_SCORES), '分值序列 [4×10,8,9,9,16,18] 与 SPEC §2 一致：' + scores.join(','));
check(scores.reduce((a, b) => a + b, 0) === TOTAL_SCORE, '分值合计 100');

function answerKindOf(q) {
  if (q.kind === 'subjective') return 'reference-answer';
  if (q.kind === 'multi' || String(q.type).includes('多选')) return 'multi-choice';
  return 'single-choice';
}

// ---------- 图：复制 + sha 校验 + 建引用 ----------
const allPlanFiles = [];
for (const n of Object.keys(FIGURE_PLAN).map(Number).sort((a, b) => a - b)) {
  for (const f of FIGURE_PLAN[n]) allPlanFiles.push({ q: n, ...f });
}
check(allPlanFiles.length === 12, '§5 映射表共 12 条图引用（11 道有图题，Q11 两条）');
const uniqueFiles = [...new Set(allPlanFiles.map((f) => f.file))];
check(uniqueFiles.length === 12, '§5 映射表含 12 个唯一 png 文件（SPEC 文字“11 个文件”与表/字节总数矛盾，以表+磁盘为准）');
const assetRecords = [];
let assetBytesTotal = 0;
for (const f of allPlanFiles) {
  const src = path.join(SRC_IMG_DIR, f.file);
  assert(fs.existsSync(src), '图源缺失：' + f.file);
  const buf = fs.readFileSync(src);
  const fullSha = sha256(buf);
  assert(buf.length === f.bytes, `图 ${f.file} 字节不符：${buf.length} != ${f.bytes}`);
  assert(fullSha.startsWith(f.sha16), `图 ${f.file} sha 前缀不符：${fullSha.slice(0, 16)} != ${f.sha16}`);
  const dest = path.join(OUT_ASSETS, f.file);
  fs.copyFileSync(src, dest);
  const copied = fs.readFileSync(dest);
  assert(sha256(copied) === fullSha, '复制后 sha 不一致：' + f.file);
  assetBytesTotal += buf.length;
  assetRecords.push({ file: f.file, bytes: buf.length, sha256: fullSha, question: f.q });
}
check(assetBytesTotal === 1580275, '12 张图字节合计 1,580,275 与 SPEC §5 总数一致');

// 每个文件的完整 sha 映射，供题干块引用
const fileSha = Object.fromEntries(assetRecords.map((r) => [r.file, r.sha256]));
const fileBytes = Object.fromEntries(assetRecords.map((r) => [r.file, r.bytes]));

// ---------- 逐题建模 ----------
const questions = items.map((q) => {
  const n = q.n;
  const answerKind = answerKindOf(q);
  const score = scores[n - 1];
  const isObjective = answerKind !== 'reference-answer';

  let stemRaw = String(q.stem).replace(/\r/g, '');
  if (answerKind === 'reference-answer') stemRaw = stripScorePrefix(stemRaw);
  else stemRaw = stripNo(stemRaw);
  assert(stemRaw.trim().length > 0, `Q${n} 题干为空`);

  // 题干按行切块：（见图：…）→ fignote；其余 text
  const rawLines = stemRaw.split('\n').map((t) => t.trim()).filter(Boolean);
  const stemBlocks = [];
  let fignoteOrdinal = 0;
  for (const line of rawLines) {
    if (/^（见图：/.test(line)) {
      fignoteOrdinal += 1;
      stemBlocks.push({ type: 'fignote', text: line, fignoteOrdinal });
    } else {
      stemBlocks.push({ type: 'text', text: line });
    }
  }

  // 图引用与插入位置（统一规则：首图随第一个 fignote；无 fignote 追加段末；第二图随最后一个 fignote）
  const plan = FIGURE_PLAN[n] || [];
  const figures = [];
  const figureBlocks = [];
  for (let k = 0; k < plan.length; k += 1) {
    const p = plan[k];
    const ordinal = k + 1;
    const ref = {
      file: p.file,
      src: 'assets/' + p.file,
      alt: `第${n}题图${ordinal}`,
      caption: p.cap,
      bytes: fileBytes[p.file],
      sha256: fileSha[p.file],
      ordinal,
    };
    figures.push(ref);
    figureBlocks.push({ type: 'figure', figure: ref });
  }
  if (figureBlocks.length) {
    const fignoteIdx = [];
    stemBlocks.forEach((b, i) => { if (b.type === 'fignote') fignoteIdx.push(i); });
    const insertAfter = new Map();
    const addAfter = (idx, blocks) => {
      if (!insertAfter.has(idx)) insertAfter.set(idx, []);
      insertAfter.get(idx).push(...blocks);
    };
    if (fignoteIdx.length === 0) {
      // Q5/Q8/Q9/Q10：无图注，追加到题干最后一个段落之后
      addAfter(stemBlocks.length - 1, figureBlocks);
    } else {
      addAfter(fignoteIdx[0], [figureBlocks[0]]);
      for (let k = 1; k < figureBlocks.length; k += 1) addAfter(fignoteIdx[fignoteIdx.length - 1], [figureBlocks[k]]);
    }
    const merged = [];
    stemBlocks.forEach((b, i) => {
      merged.push(b);
      if (insertAfter.has(i)) merged.push(...insertAfter.get(i));
    });
    stemBlocks.length = 0;
    stemBlocks.push(...merged);
  }

  const base = {
    question: n,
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
    assert(/^[A-D]{2,3}$/.test(ans) && ans.split('').every((c, i, a) => a.indexOf(c) === i), `Q${n} 多选答案应为 2—3 个不重复字母：${ans}`);
    assert(ans.split('').join('') === ans.split('').sort().join(''), `Q${n} 多选答案字母应升序：${ans}`);
    return {
      ...base,
      answer: ans,
      options: { kind: 'inline-options', items: q.options.map((o) => ({ label: o.key, blocks: paras(o.text) })) },
      answerBlocks: [],
      analysisBlocks: paras(q.solution),
    };
  }

  // subjective
  assert(String(q.answer).trim().length > 0, `Q${n} 缺参考答案`);
  assert(String(q.solution).trim().length > 0, `Q${n} 缺解析`);
  assert(!q.options || (Array.isArray(q.options) && q.options.length === 0), `Q${n} 非选择题不应带选项（Q13—Q15 省略 options 键，Q11/Q12 为空数组）`);
  return {
    ...base,
    answer: null,
    options: null,
    answerBlocks: paras(q.answer),
    analysisBlocks: paras(q.solution),
  };
});

// ---------- 答案序列与分值口径 ----------
const singleQs = questions.filter((q) => q.answerKind === 'single-choice');
const multiQs = questions.filter((q) => q.answerKind === 'multi-choice');
const freeQs = questions.filter((q) => q.answerKind === 'reference-answer');
check(singleQs.length === 7 && multiQs.length === 3 && freeQs.length === 5, '题型计数 7 单选 / 3 多选 / 5 非选择');
check(JSON.stringify(singleQs.map((q) => q.answer)) === JSON.stringify(EXPECT_SINGLE_ANSWERS), '单选答案序列 D,C,B,C,C,B,B');
check(JSON.stringify(multiQs.map((q) => q.answer)) === JSON.stringify(EXPECT_MULTI_ANSWERS), '多选答案序列 AC,BD,AD');
const answerKeyBuilt = singleQs.map((q) => q.answer).join(',') + ' | ' + multiQs.map((q) => q.answer).join(',');
check(answerKeyBuilt === ANSWER_KEY, 'answerKey 字符串与 SPEC §1/§7 一致：' + answerKeyBuilt);

const objectiveScore = singleQs.reduce((a, q) => a + q.score, 0) + multiQs.reduce((a, q) => a + q.score, 0);
const subjectiveScore = freeQs.reduce((a, q) => a + q.score, 0);
check(objectiveScore === OBJECTIVE_SCORE && subjectiveScore === SUBJECTIVE_SCORE && objectiveScore + subjectiveScore === TOTAL_SCORE, '分值口径 40 客观（28 单选+12 多选）/ 60 主观 / 100 总');
check(singleQs.reduce((a, q) => a + q.score, 0) === 28 && multiQs.reduce((a, q) => a + q.score, 0) === 12, '单选 7×4=28、多选 3×4=12');

check(items.every((q) => q.hasAnswer === true && q.hasSolution === true && String(q.answer).trim() && String(q.solution).trim()), '15/15 hasAnswer/hasSolution 且 answer/solution 非空');
check(items.every((q) => q.quality === '真题原卷解析版' && q.ocr === false), '15/15 quality=真题原卷解析版、ocr=false');

const fignoteCount = questions.reduce((a, q) => a + q.stemBlocks.filter((b) => b.type === 'fignote').length, 0);
const figureRefCount = questions.reduce((a, q) => a + q.figures.length, 0);
check(fignoteCount === 9, `「（见图：…）」图注块 9 条（实际 ${fignoteCount}）`);
check(figureRefCount === 12, `question.figures 引用合计 12（实际 ${figureRefCount}）`);
check(questions.filter((q) => [1, 2, 3, 6].includes(q.question)).every((q) => q.figures.length === 0), 'Q1/Q2/Q3/Q6 无图');

// 注：KaTeX 错误与渲染段数在 HTML 渲染完成后统一断言（见 html 生成之后）。

// ---------- exam / paper / model ----------
const exam = {
  id: EXAM_ID,
  title: '2026 湖北物理 · 限时模考（v43 · 隔离样板）',
  storageKey: STORAGE_KEY,
  version: VERSION,
  durationMinutes: DURATION_MINUTES,
  durationMs: DURATION_MS,
  totalScore: TOTAL_SCORE,
  objectiveScore,
  subjectiveScore,
  objectiveCount: 10,
  singleCount: 7,
  multiCount: 3,
  subjectiveCount: 5,
  singleFullScore: 4,
  multiFullScore: MULTI_FULL,
  multiPartialScore: MULTI_PARTIAL,
  answerKey: ANSWER_KEY,
  durationNote: DURATION_NOTE,
  scoringNote: SCORING_NOTE,
  scoreNote: '选择题 10 题共 40 分：单选 7 题×4 分自动判分；多选 3 题×4 分，全对 4 分、选对但不全 2 分、有错选 0 分（自动判分）。非选择题 5 题共 60 分（Q11 8 / Q12 9 / Q13 9 / Q14 16 / Q15 18）整题自评，不拆小问均分，不代表官方评分细则。',
  review: {
    rule: 'R2_RELEARN',
    label: '本地回炉复测',
    dueOffsetHours: 24,
    storage: 'localStorage-only',
    scope: 'objective-only（单选 + 多选；多选部分分 2 分也算待回炉，复测须全对 4 分才算通过）',
    note: '客观题得分低于题分即进入待回炉（单选错/未答；多选 0 分或 2 分部分分）；非选择题只自评不进复测；只记本地，不写 P-204，不等于官方掌握。',
  },
};

const paper = {
  id: 'HB-005',
  subject: '物理',
  year: 2026,
  region: '湖北',
  sourceTitle: String(bank.sourceTitle),
  questionCount: 15,
  singleCount: 7,
  multiCount: 3,
  choiceCount: 10,
  freeCount: 5,
  totalScore: TOTAL_SCORE,
  scoreBreakdown: '单选 7×4=28；多选 3×4=12（全对 4 / 部分 2 / 错选 0）；非选择 Q11 8、Q12 9、Q13 9、Q14 16、Q15 18 共 60，整题自评',
  durationMinutes: DURATION_MINUTES,
  durationNote: 'HB-005 源 MD L31 原句「' + DURATION_NOTE + '」；题库 JSON 无时长字段',
  scoringNote: 'HB-005 源 MD L33 原句「' + SCORING_NOTE + '」',
  figureQuestionCount: 11,
  figureReferenceCount: 12,
  figureFileCount: 12,
  fignoteCount,
};

const model = {
  schema: 'p209/exam-model/v1',
  version: VERSION,
  builtAt: BASE_DATE,
  exam,
  paper,
  figures: assetRecords.map((r) => ({ file: r.file, question: r.question, bytes: r.bytes, sha256: r.sha256 })),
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
  },
  questions,
};

// ---------- HTML 渲染 ----------
function renderInline(text, ctx) {
  return inlineHtml(text, ctx);
}
function renderBlocks(blocks, ctxPrefix) {
  return (blocks || []).map((b, i) => {
    const ctx = ctxPrefix + '#b' + i;
    if (b.type === 'fignote') return `<p class="fignote">${renderInline(b.text, ctx)}</p>`;
    if (b.type === 'figure') {
      const f = b.figure;
      return `<figure class="fig"><img class="fig-img" src="${f.src}" alt="${esc(f.alt)}" loading="lazy"><figcaption class="fig-cap">${esc(f.caption)}</figcaption></figure>`;
    }
    return `<p class="txt">${renderInline(b.text, ctx)}</p>`;
  }).join('\n');
}

function renderExamOptions(q) {
  if (!q.options) return '';
  const multi = q.answerKind === 'multi-choice';
  const itemsHtml = q.options.items.map((it) => {
    const inputType = multi ? 'checkbox' : 'radio';
    const cls = multi ? 'choice-input multi-input' : 'choice-input';
    const id = `q${q.question}-${it.label}`;
    return `<label class="opt choice-opt" for="${id}"><input type="${inputType}" class="${cls}" name="q${q.question}" id="${id}" value="${esc(it.label)}" data-choice-q="${q.question}" data-choice-value="${esc(it.label)}"><span class="opt-body">${renderBlocks(it.blocks, `Q${q.question}-opt${it.label}`)}</span></label>`;
  }).join('\n');
  const hint = multi ? '<p class="multi-hint">多选题：全对 4 分；选对但不全得 2 分；有错选或不选得 0 分。</p>' : '';
  return `<div class="options">${hint}${itemsHtml}</div>`;
}

function answerTag(q) {
  if (q.answerKind === 'single-choice') return '单选 · 自动判分';
  if (q.answerKind === 'multi-choice') return '多选 · 部分分自动判分';
  return '非选择 · 整题自评';
}

function renderExamQuestion(q) {
  const hidden = q.question === 1 ? '' : ' hidden';
  const textarea = q.answerKind === 'reference-answer'
    ? `<div class="ansbox"><label class="subq-label" for="ans-q${q.question}">作答区（本页只保存你的文字答案，不自动判分）</label><textarea id="ans-q${q.question}" class="ans-text" data-q="${q.question}" data-text-q="${q.question}" rows="5" aria-label="第${q.question}题作答"></textarea></div>`
    : '';
  return `<article class="card exam-card" id="exam-q${q.question}" data-exam-q="${q.question}" data-q="${q.question}"${hidden}>
<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.type)}</span><span class="pts">${q.score} 分</span><span class="src-tag">${answerTag(q)}</span></div>
<div class="stem">${renderBlocks(q.stemBlocks, `Q${q.question}-stem`)}</div>
${renderExamOptions(q)}
${textarea}
</article>`;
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
  if (q.answerKind !== 'reference-answer') {
    return `<article class="card result-card" id="result-q${q.question}" data-result-q="${q.question}" data-q="${q.question}">
<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.type)}</span><span class="pts">${q.score} 分</span><span class="src-tag">${answerTag(q)}</span></div>
<div class="verdict-row"><span class="verdict" data-verdict-q="${q.question}">—</span><span class="ansline">你的答案 <b data-your-q="${q.question}">—</b> · 正确答案 <b>${esc(q.answer)}</b> · 得分 <b data-score-q="${q.question}">—</b>/${q.score}</span></div>
<div class="reason-box" data-reason-box-q="${q.question}"><label>错因归档 <select class="reason-select" data-reason-q="${q.question}" data-q="${q.question}">${reasonOptionsHtml()}</select></label><span class="meta">写入本地回炉清单（R2_RELEARN，未写 P-204）；多选部分分（2 分）同样进入回炉，复测须全对。</span></div>
<details class="analysis" open><summary>解析</summary>${renderBlocks(q.analysisBlocks, `Q${q.question}-ana`)}</details>
</article>`;
  }
  return `<article class="card result-card" id="result-q${q.question}" data-result-q="${q.question}" data-q="${q.question}">
<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.type)}</span><span class="pts">${q.score} 分</span><span class="src-tag">${answerTag(q)}</span></div>
<div class="self-score-box"><label>本题自评得分（0–${q.score}）：<input type="number" class="self-score" data-self-q="${q.question}" data-q="${q.question}" min="0" max="${q.score}" step="1" value="0"> / ${q.score}</label><span class="meta">非选择题整题自评，不拆小问均分；请对照参考答案与解析，输入超限自动夹到题分。</span></div>
<h3>参考答案</h3><div class="subsolutions"><div class="subsolution">${renderBlocks(q.answerBlocks, `Q${q.question}-ans`)}</div></div>
<h3>解析</h3><div class="subsolutions"><div class="subsolution">${renderBlocks(q.analysisBlocks, `Q${q.question}-ana`)}</div></div>
</article>`;
}

const examCards = questions.map(renderExamQuestion).join('\n');
const resultCards = questions.map(renderResultQuestion).join('\n');
const qnav = questions.map((q) => `<button type="button" class="qnav-btn" data-goto="${q.question}" aria-label="跳到第${q.question}题">${q.question}</button>`).join('');

// ---------- KaTeX CSS 内联：woff2 转 base64，删除 woff/ttf 回退 ----------
let katexCss = katexCssBuf.toString('utf8');
const fontData = {};
let woff2BytesTotal = 0;
for (const f of fs.readdirSync(KATEX_FONTS)) {
  if (f.endsWith('.woff2')) {
    const fb = fs.readFileSync(path.join(KATEX_FONTS, f));
    woff2BytesTotal += fb.length;
    fontData[f] = 'data:font/woff2;base64,' + fb.toString('base64');
  }
}
katexCss = katexCss.replace(/url\(\s*['"]?fonts\/([^)'"]+?\.woff2)['"]?\s*\)/g, (whole, name) => {
  assert(fontData[name], 'KaTeX CSS 引用了未找到的 woff2：' + name);
  return 'url(' + fontData[name] + ')';
});
katexCss = katexCss.replace(/,\s*url\(\s*['"]?fonts\/[^)'"]+?\.(?:woff|ttf)['"]?\s*\)\s*format\(\s*['"][^'"]+['"]\s*\)/g, '');
assert(!/url\(\s*['"]?fonts\//.test(katexCss), 'KaTeX CSS 仍有未内嵌的 fonts url');
assert(!/https?:\/\//.test(katexCss), 'KaTeX CSS 含 http(s) 外链');
check(Object.keys(fontData).length === 20, 'KaTeX 20 个 woff2 全部 base64 内嵌');
check(woff2BytesTotal === 259792, 'KaTeX 20 个 woff2 合计 259,792 B（主对话勘误实测），实际 ' + woff2BytesTotal + ' B');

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
  var SUBJECTIVE = DATA.questions.filter(function(q){ return q.answerKind === "reference-answer"; });
  var REASONS = { reading: "审题/漏条件", concept: "概念不清", calc: "计算失误", method: "方法不会", careless: "粗心", time: "时间不够" };
  var MULTI_PARTIAL = DATA.exam.multiPartialScore || 2;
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
  function isAnswered(q){
    var a = state.answers[q.question];
    if (q.answerKind === "reference-answer") return String(a == null ? "" : a).trim() !== "";
    return !!String(a == null ? "" : a);
  }
  function answeredCount(){ return DATA.questions.filter(isAnswered).length; }

  // 客观题判分：单选 全对/错误/未作答；多选 全对4 / 非空真子集部分2 / 含错0 / 空0。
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
      return { score: MULTI_PARTIAL, verdict: "partial", label: "部分", picked: picked };
    }
    if (picked === q.answer) return { score: q.score, verdict: "full", label: "全对", picked: picked };
    return { score: 0, verdict: "wrong", label: "错误", picked: picked };
  }
  function gradeObjective(q){ return gradePicked(q, state.answers[q.question]); }

  function statsFor(list, isMulti){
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
    var s = statsFor(SINGLE, false);
    var m = statsFor(MULTI, true);
    return { single: s, multi: m, score: s.score + m.score };
  }
  function subjectiveScore(){
    var sum = 0;
    SUBJECTIVE.forEach(function(q){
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
      list.innerHTML = "<li>本次没有待回炉的客观题（单选错/未答、多选 0 分或部分分均会进入）。</li>";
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
    if (lineEl) lineEl.textContent = "待回炉 " + pending + " · 已通过 " + passed + "（客观题得分低于题分即入清单；多选部分分 2 分不算通过，复测须全对；本地隔离记录，不写 P-204，不等于官方掌握）";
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
    var ruleText = obj.answerKind === "multi-choice" ? "多选须全部选对（4 分）才算通过；只选对一部分得 2 分，仍记一次未通过。" : "单选选对得满分即通过。";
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
      setRetestFeedback("warn", "部分得分：你的答案 " + picked + "，正确答案 " + obj.answer + "，得 " + g.score + " 分（非空真子集）。多选须全部选对才算通过，本次记为一次未通过尝试；第 " + rec.attempts.length + " 次。");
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
    var self = subjectiveScore();
    document.getElementById("res-objective").textContent = stats.score + " / " + DATA.exam.objectiveScore;
    document.getElementById("res-subjective").textContent = self + " / " + DATA.exam.subjectiveScore;
    document.getElementById("res-total").textContent = (stats.score + self) + " / " + DATA.exam.totalScore;
    document.getElementById("res-correct").textContent =
      "对" + stats.single.full + " · 错" + stats.single.wrong + " · 未答" + stats.single.blank +
      " ｜ 多选 全对" + stats.multi.full + " · 部分" + stats.multi.partial + " · 错" + stats.multi.wrong + " · 未答" + stats.multi.blank;
    document.getElementById("res-status").textContent = "客观题 " + DATA.exam.objectiveScore + " 分：单选 " + DATA.exam.singleCount + " 题×4 分，选对得 4 分、错答/未答 0 分；多选 " + DATA.exam.multiCount + " 题×4 分，全对 4 分、选对但不全 2 分、有错选或不选 0 分。非选择题 " + DATA.exam.subjectiveCount + " 题共 " + DATA.exam.subjectiveScore + " 分整题自评（0—题分，超限夹取），不自动给分、不代表官方评分细则。";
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
    var uSub = SUBJECTIVE.filter(function(q){ return !(state.answers[q.question] && String(state.answers[q.question]).trim()); }).length;
    document.getElementById("submit-modal-text").textContent = "客观题未答 " + uObj + " 题；主观题未填 " + uSub + " 题。主观题不自动判分，提交后对照参考答案自评；交卷后计时停止。";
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
// 校验内嵌副本可还原且与 model 深等
const embeddedModel = JSON.parse(modelJson);
assert(JSON.stringify(embeddedModel) === JSON.stringify(model), '内嵌 #exam-data JSON 转义后无法还原为同一 model');

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>2026 湖北物理 · 限时模考（v43 · 隔离样板）</title>
<style>${katexCss}
${css}</style>
</head>
<body data-view="entry">
<div class="wrap">
<header class="top">
<p class="kicker">P-209 · v43 隔离试跑 · 2026 湖北物理 HB-005 · 限时模考与回炉复测闭环</p>
<h1>2026 湖北物理 · 限时模考（v43 · 隔离样板）</h1>
<p class="sub">2026 年湖北高考（新高考 I 卷）物理 HB-005 · 75 分钟 · 满分 100 分 · 单选 28 分 + 多选 12 分自动判分 + 非选择 60 分整题自评 + 客观题回炉复测 · 题目数据来自 gk2026-hb-WL 题库（只读）</p>
</header>

<section id="view-entry" class="view" aria-label="入口">
<div class="hero">
<div class="stat"><b>15</b><span>题（7 单选 + 3 多选 + 5 非选择）</span></div>
<div class="stat"><b>100</b><span>分 / 75 分钟（40 自动 + 60 自评）</span></div>
<div class="stat"><b>75:00</b><span>限时，交卷即停</span></div>
<div class="stat"><b>11</b><span>道题配图（映射 12 张图片，Q11 为合图）</span></div>
</div>
<div class="notice">
真实题源：${esc(model.paper.sourceTitle)}（HB-005，2026 年湖北卷物理，${esc(model.source.quality)}）。本页为隔离样板：<b>7 单选 + 3 多选 + 5 非选择</b>，共 <b>100 分 / 75 分钟</b>；<b>10 道选择题（7 单选 28 分 + 3 多选 12 分）自动判分 + 5 道非选择题 60 分整题自评</b>。<b>单选 4 分自动判分；多选全对 4 分、选对不全 2 分、错选 0 分（自动判分）</b>；<b>非选择题整题自评 0—题分</b>，不拆小问均分。客观题（单选 + 多选）得分低于题分即生成次日复测的本地回炉清单，可在清单里<b>重做原题、提交复测、记录每次选择与是否通过</b>；<b>错题可重做原题并提交复测，非选择题不进复测</b>（多选只选对一部分得 2 分不算通过，复测须全对）。所有记录只写本地，<b>不写 P-204</b>、不写线上产品，<b>不等同官方掌握结论</b>。本页离线运行，不加载任何外部资源。
</div>
<div class="entry-cta">
<button id="btn-start" class="primary" type="button">开始考试（75:00）</button>
<span class="meta">开始后计时；刷新页面自动恢复进度与计时。</span>
</div>
<details class="src" open><summary>评分与数据口径（点开/收起）</summary>
<p class="meta">1. 单选 7 题 ×4 分 = 28 分（Q1—Q7，答案 ${EXPECT_SINGLE_ANSWERS.join(',')}），选对得 4 分，错答/未答 0 分。</p>
<p class="meta">2. 多选 3 题 ×4 分 = 12 分（Q8—Q10，答案 ${EXPECT_MULTI_ANSWERS.join(',')}）。源 MD L33 原句：「${SCORING_NOTE}」即全对 4 分、选对但不全 2 分、有选错 0 分；不选按 0 分（未作答）。</p>
<p class="meta">3. 非选择题 5 题共 60 分（Q11 8 / Q12 9 / Q13 9 / Q14 16 / Q15 18），整题自评（0—该题分数，输入超限夹取），不拆小问均分，不代表官方评分细则。</p>
<p class="meta">4. 时长与满分引自源 MD L31：「${DURATION_NOTE}」。</p>
<p class="meta">5. 图：按源 MD 行序与 SPEC §5 映射，11 道有图题共 12 张 png（Q11 的图(a)(b)为 doc-0061 合图、图(c)为 doc-0073）；题库中 9 条「（见图：…）」文字图注原样展示为图注块。详解区 3 张解答配图与卷头图本包不取。</p>
<p class="meta">6. 回炉复测（v43）：仅客观题得分低于题分者入清单（单选错/未答；多选 0 分或 2 分部分分）。原定复测日为交卷后 24 小时；多选部分分复测不算通过，须全对 4 分。非选择题只自评，不进复测。</p>
<p class="meta">7. 数据：${esc(model.paper.id)} · ${esc(model.source.quality)}；本页由 scripts/build.mjs 从题库 JSON 只读解析（p209/exam-model/v1 · ${VERSION}），公式在构建期由 KaTeX 静态渲染、字体已内嵌，输出确定性可复跑。</p>
</details>
</section>

<section id="view-exam" class="view" aria-label="作答" hidden>
<div class="exambar">
<div><b id="exam-progress">已答 0/15</b> · <span id="timer-state">未开始</span></div>
<div class="timer" id="exam-timer">75:00</div>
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
<div><span>客观题自动判分</span><b id="res-objective">0 / 40</b></div>
<div><span>非选择题自评</span><b id="res-subjective">0 / 60</b></div>
<div><span>总分</span><b id="res-total">0 / 100</b></div>
<div><span>客观题判定</span><b id="res-correct">—</b></div>
</div>
<p class="meta" id="res-status"></p>
<p class="meta" id="res-review-line"></p>
</div>
<div class="review-panel" id="review-panel">
<h2>待回炉清单（本地隔离）<span class="review-summary" id="review-summary">待回炉 0 · 已通过 0</span></h2>
<p class="meta">规则：客观题（单选 + 多选）得分低于题分 → R2_RELEARN，原定次日复测。单选错/未答、多选 0 分或 2 分部分分均入清单；点「进入回炉复测」重做原题，每次提交记录所选答案、得分与是否通过；多选只选对一部分不算通过，须全对。非选择题只自评，不进本清单。只写本机 localStorage，不写 P-204，不等于官方掌握。</p>
<ul id="review-list"></ul>
</div>
<h2>逐题结果与解析</h2>
<div id="result-list">
${resultCards}
</div>
<div class="entry-cta"><button id="btn-restart" class="ghost" type="button">重新作答（清空本机记录）</button></div>
</section>

<footer>
P-209 · v43 隔离试跑 · 2026 湖北物理 HB-005 · 数据只读解析自 2026 湖北新高考 I 卷物理题库（p209/exam-model/v1 · ${VERSION}）· 页面离线自包含、公式构建期静态渲染、不加载外部资源 · 第77棒 · 隔离样板（非官方结论）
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
<p class="meta">将清空本机的作答、自评、错因与回炉记录，计时从 75:00 重新开始。此操作不可撤销。</p>
<div class="modal-actions"><button id="cancel-restart" class="ghost" type="button">取消</button><button id="confirm-restart" class="primary" type="button">确认清空并重来</button></div>
</div>
</div>

<script id="exam-data" type="application/json">${modelJson}</script>
<script>${js}</script>
</body>
</html>
`;

// ---------- KaTeX 渲染结果统一断言（此时 stem/options/answer/solution 均已渲染） ----------
if (katexErrors.length) {
  for (const e of katexErrors) console.error('KATEX ERROR', e.ctx, JSON.stringify(e.tex), e.error || '');
  throw new Error('KaTeX 渲染失败 ' + katexErrors.length + ' 处');
}
check(katexRenderCount >= 30, `KaTeX 渲染公式段数 ≥30（实际 ${katexRenderCount}）`);

// ---------- 写产物 ----------
fs.writeFileSync(OUT_DATA, JSON.stringify(model, null, 2) + '\n', 'utf8');
fs.writeFileSync(OUT_HTML, html, 'utf8');

const dataBuf = fs.readFileSync(OUT_DATA);
const htmlBuf = fs.readFileSync(OUT_HTML);
const dataHash = sha256(dataBuf);
const htmlHash = sha256(htmlBuf);

// 产物结构自检（静态计数，构建期即可判定）
const countOcc = (s, sub) => s.split(sub).length - 1;
check(countOcc(html, 'class="card exam-card') === 15, 'HTML 含 15 张作答卡');
check(countOcc(html, 'class="card result-card') === 15, 'HTML 含 15 张结果卡');
check(countOcc(html, 'class="qnav-btn"') === 15, 'HTML 含 15 个导航按钮');
check(countOcc(html, 'type="radio" class="choice-input"') === 28, 'HTML 含 28 个单选 radio');
check(countOcc(html, 'type="checkbox" class="choice-input multi-input"') === 12, 'HTML 含 12 个多选 checkbox');
check(countOcc(html, 'class="ans-text"') === 5, 'HTML 含 5 个 textarea');
check(countOcc(html, 'class="self-score"') === 5, 'HTML 含 5 个 self-score');
check(countOcc(html, 'class="reason-select"') === 10, 'HTML 含 10 个 reason-select');
check(countOcc(html, '<figure class="fig">') === 12, 'HTML 含 12 个 figure.fig（映射表 12 条引用）');
check(countOcc(html, 'class="fig-img"') === 12, 'HTML 含 12 个 img.fig-img');
check(countOcc(html, '<p class="fignote">') === fignoteCount, `HTML p.fignote 数=${fignoteCount}`);
check(countOcc(html, 'class="katex"') >= 30, 'HTML 含 ≥30 处 katex 片段');
check(!/<script[^>]*src=/i.test(html) && !/<link[^>]*href=/i.test(html), 'HTML 无外部 script/link');
check(!/(?:src|href)\s*=\s*["']https?:/i.test(html), 'HTML 无 http(s) 外链 src/href');
check(!/fetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html), 'HTML 无 fetch(/XMLHttpRequest');
check(!/https?:\/\//.test(html), 'HTML 全文无 http(s) 字面量（SVG xmlns 已移除、内嵌 JSON 不含外链）');
for (const bad of ['2026 湖北生物', 'v41-', 'HB-006', 'HB-002', 'v42-', '150 分钟', 'C,D,A,D,C,A,D,D,B', '文语文']) {
  check(!html.includes(bad), 'HTML 不含旧口径残留串：' + bad);
}
check(html.includes('2026 湖北物理 · 限时模考（v43 · 隔离样板）') && html.includes('第77棒') && html.includes('隔离样板'), '标题/页脚含 v43、第77棒、隔离样板');
// 入口声明按“可见文本”校验（允许句中夹 <b> 等行内标签）
const visibleText = html
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<[^>]+>/g, '');
for (const phrase of ['7 单选 + 3 多选 + 5 非选择', '10 道选择题（7 单选 28 分 + 3 多选 12 分）自动判分 + 5 道非选择题 60 分整题自评', '100 分 / 75 分钟', '单选 4 分自动判分；多选全对 4 分、选对不全 2 分、错选 0 分（自动判分）', '非选择题整题自评 0—题分', '只写本地，不写 P-204', '不等同官方掌握结论', '错题可重做原题并提交复测，非选择题不进复测']) {
  check(visibleText.includes(phrase), '入口声明含规定句：' + phrase.slice(0, 18));
}
check(!visibleText.includes('9 单选'), '入口可见文本不得残留勘误前的“9 单选”');

const report = {
  ok: true,
  tool: 'p209-v43-wuli-exam-build',
  version: VERSION,
  builtAt: BASE_DATE,
  inputs: {
    bank: { path: SRC_BANK_REL, bytes: bankBuf.length, sha256: BANK_PIN.sha256 },
    md: { path: SRC_MD_REL, bytes: mdBuf.length, sha256: MD_PIN.sha256 },
    katex: { path: KATEX_JS_REL, bytes: katexJsBuf.length, sha256: sha256(katexJsBuf), cssPath: KATEX_CSS_REL, cssBytes: katexCssBuf.length, cssSha256: sha256(katexCssBuf), woff2Count: Object.keys(fontData).length, woff2BytesTotal },
  },
  outputs: {
    model: { path: 'data/exam-model-v1.json', bytes: dataBuf.length, sha256: dataHash },
    html: { path: 'index.html', bytes: htmlBuf.length, sha256: htmlHash },
    assets: {
      count: assetRecords.length,
      bytesTotal: assetBytesTotal,
      files: assetRecords.map((r) => ({ file: r.file, bytes: r.bytes, sha256: r.sha256, question: r.question })),
    },
  },
  counts: {
    questions: 15,
    single: 7,
    multi: 3,
    freeResponse: 5,
    scoreTotal: TOTAL_SCORE,
    objectiveScore,
    subjectiveScore,
    durationMinutes: DURATION_MINUTES,
    figures: figureRefCount,
    figureFiles: uniqueFiles.length,
    figureQuestions: 11,
    fignotes: fignoteCount,
    katexRendered: katexRenderCount,
  },
  answerKey: ANSWER_KEY,
  assertions,
  assumptions: [
    '【SPEC 勘误 2027-01-02 主对话确认】图计数以勘误为准：有图题=11 题（Q4/5/7/8/9/10/11/12/13/14/15），文件=12 个（Q11 含 doc-0061、doc-0073）、figure 引用=12 条、assets=12 个 png、总字节 1,580,275；页面 figure.fig/img.fig-img 各 12，counts.figures=12、figureFiles=12、figureQuestions=11。SPEC 旧文“11 个文件/11 个 figure”按“12 文件/11 题”理解。入口第四格大数字按 SPEC §4 运行态样例显示 11（道题配图），副文案注明 12 张图片。',
    '【SPEC 勘误 2027-01-02 主对话确认】题库 kind 实测为 choice×7（单选）、multi×3（Q8—Q10 多选）、subjective×5；构建把 kind==="multi"（并以 q.type 含“多选”兜底断言）归一为 answerKind="multi-choice"。SPEC §2 旧述“Q8—Q10 kind=choice”作废；答案 AC/BD/AD 与分值不变。',
    'KaTeX vendor 实测 20 个 woff2 合计 259,792 B（SPEC §6“480,xxx B”经主对话勘误确认为笔误，以实测为准）；katex.min.js 275,414 B、katex.min.css 23,335 B 与 SPEC 一致。',
    '题库无 passage 字段，已删除 v42 的阅读材料折叠块（details.material）及相关逻辑。',
    '详解区 3 张解答配图 doc-0131.png/doc-0228.png/doc-0247.png 与卷头 doc-0001.png 按 SPEC §5 不取。',
    '非选择题题干开头“（N 分）”标记已去除后存入 stemBlocks；选择题题干本无“n．”前缀，stripNo 仅作兼容。',
    '多选部分分规则不在题库内，原文引自 HB-005 源 MD L33，写入 exam.scoringNote；时长原文引自 L31，写入 exam.durationNote。',
    '构建期无 Date.now()/随机数，builtAt 固定 BASE_DATE=2027-01-02；运行时计时与交卷时间戳仅存在于浏览器 localStorage，不影响产物哈希。',
    '#exam-data 内嵌 JSON 对 $、反斜杠、<>& 做 Unicode 转义（JSON.parse 可完整还原，构建期已深等校验），避免裸 $/\\dfrac 与 </script> 出现在 HTML 源码文本中。',
    '图位统一规则（主对话 2027-01-02 补充、四核组目检确认）：figures[0] 插在该题第一个 p.fignote 之后；无 fignote 的 Q5/Q8/Q9/Q10 追加到题干最后一段之后；若有第二个 figure（仅 Q11），插在最后一个 fignote 之后。实证 Q11：doc-0061（图a 电路+图b 螺旋测微器合图）落在第 1 条图注 p2 之后，doc-0073（图c U–IL）落在末条图注 p7 之后，与题干段序一致；p.fignote 原文不改字。',
    '回炉记录字段为 review[q]={reason,attempts:[{picked,score,passed}],passed}；多选部分分（2 分）attempt.passed=false，复测全对才置 passed=true。',
  ],
};
fs.writeFileSync(OUT_REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log('P209_V43_WULI_EXAM_BUILD OK');
console.log('data   ', OUT_DATA, dataBuf.length, dataHash.slice(0, 16));
console.log('html   ', OUT_HTML, htmlBuf.length, htmlHash.slice(0, 16));
console.log('assets ', assetRecords.length, 'files /', assetBytesTotal, 'bytes');
console.log('katex  ', katexRenderCount, 'formula segments; fignotes', fignoteCount, '; figures', figureRefCount);
console.log('counts ', JSON.stringify(report.counts));
