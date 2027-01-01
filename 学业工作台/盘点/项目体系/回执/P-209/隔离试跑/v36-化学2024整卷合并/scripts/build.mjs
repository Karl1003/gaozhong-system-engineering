import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE = path.resolve(HERE, '..');
const ISOLATION = path.resolve(SAMPLE, '..');
const REPO = path.resolve(HERE, ...Array(8).fill('..'));

const SRC_MD_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-016_2024-湖北高考-湖北卷-化学-网页正文.md';
const SRC_IMG_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-016/ext';
const SRC_MD = path.join(REPO, SRC_MD_REL);
const SRC_IMG_DIR = path.join(REPO, SRC_IMG_REL);
const OUT_DATA = path.join(SAMPLE, 'data/question-sample-v1.json');
const OUT_ASSETS = path.join(SAMPLE, 'assets');
const OUT_HTML = path.join(SAMPLE, 'index.html');
const GEN_DATE = '2027-01-01';

if (!fs.existsSync(SRC_MD)) throw new Error('source md missing: ' + SRC_MD);
if (!fs.existsSync(SRC_IMG_DIR)) throw new Error('source img dir missing: ' + SRC_IMG_DIR);

const SAMPLE_SPECS = [
  { dir: 'v35-化学2024小样', questions: [1, 19], images: 10, bytes: 22093, sha256: '5e91b2779d70a79c0e789b956a4411b6c6b7ceaf22936eed9a9cde13c4d67a9b' },
  { dir: 'v35-化学2024Q2Q12', questions: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], images: 90, bytes: 140421, sha256: 'bd426be131f400a7db3a8817bb0cae512ca780c0ab4b7fc845579e6c02873d51' },
  { dir: 'v35-化学2024高图题', questions: [13, 14], images: 73, bytes: 78520, sha256: '4e4b15280055980e1733a36d196f93b01d1527ab5c6c7f8a0bae2c458b88c482' },
  { dir: 'v35-化学2024Q15Q16', questions: [15, 16], images: 30, bytes: 44181, sha256: '11050b5bc2f5c23ef3fb8e57f27d05df257f592a970ee0ea9798c0b94f78025e' },
  { dir: 'v35-化学2024简答高图题', questions: [17, 18], images: 122, bytes: 118784, sha256: '582ef4d08f65eb172d15d38a30deb0b05496a86a2c1be30d3f6a4da94a9ce957' },
];

const EXPECTED_MD_SHA = '54a4b5af5e956eb141c22c5e8527fe736cdbf6d5d242839161fa97a16f7e52d8';
const EXPECTED_MD_BYTES = 38135;
const EXPECTED_IMAGES = 325;
const EXPECTED_IMAGE_BYTES = 706475;
const EXPECTED_TEXT_BLOCKS = 482;
const EXPECTED_TEXT_CHARS = 8383;

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function imageSize(buf, file) {
  if (/\.gif$/i.test(file)) return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xc3) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    const len = buf.readUInt16BE(i + 2);
    i += 2 + len;
  }
  throw new Error('cannot read size: ' + file);
}

function lineOf(text, offset) {
  let n = 1;
  for (let i = 0; i < offset && i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

const mdBuf = fs.readFileSync(SRC_MD);
const md = mdBuf.toString('utf8');
if (sha256(mdBuf) !== EXPECTED_MD_SHA || mdBuf.length !== EXPECTED_MD_BYTES) {
  throw new Error('source md baseline mismatch: ' + sha256(mdBuf) + ' bytes=' + mdBuf.length);
}

const sampleData = [];
const sampleByName = new Map();
const allInventory = [];
const questionsBySample = new Map();
const rawPaperDefects = [];

for (const spec of SAMPLE_SPECS) {
  const dataPath = path.join(ISOLATION, spec.dir, 'data/question-sample-v1.json');
  const buf = fs.readFileSync(dataPath);
  const sha = sha256(buf);
  if (sha !== spec.sha256 || buf.length !== spec.bytes) {
    throw new Error(`sample baseline mismatch ${spec.dir}: ${sha} bytes=${buf.length}`);
  }
  const data = JSON.parse(buf.toString('utf8'));
  if ((data.imageInventory || []).length !== spec.images) throw new Error(`${spec.dir} image count mismatch`);
  const qNos = data.questions.map((q) => q.question);
  if (qNos.join(',') !== spec.questions.join(',')) throw new Error(`${spec.dir} question order mismatch: ${qNos.join(',')}`);
  for (const q of data.questions) {
    if (questionsBySample.has(q.question)) throw new Error('duplicate question ' + q.question);
    questionsBySample.set(q.question, { q, sampleDir: spec.dir });
  }
  for (const inv of data.imageInventory) {
    const assetPath = path.join(ISOLATION, spec.dir, 'assets', inv.file);
    const abuf = fs.readFileSync(assetPath);
    if (sha256(abuf) !== inv.sha256 || abuf.length !== inv.bytes) throw new Error(`${spec.dir} asset mismatch ${inv.file}`);
    const sz = imageSize(abuf, inv.file);
    if (sz.width !== inv.width || sz.height !== inv.height) throw new Error(`${spec.dir} dims mismatch ${inv.file}`);
    allInventory.push({ ...inv, _sample: spec.dir });
  }
  if (data.sourceDefects) rawPaperDefects.push(...data.sourceDefects.map((d) => ({ ...d, _sample: spec.dir })));
  sampleData.push({
    dir: spec.dir,
    source: data.source,
    dataSha256: sha,
    dataBytes: buf.length,
    questions: spec.questions,
    images: spec.images,
    questionCount: data.questions.length,
    hasPaperSections: data.paperSections || null,
  });
  sampleByName.set(spec.dir, data);
}

for (let n = 1; n <= 19; n++) if (!questionsBySample.has(n)) throw new Error('missing question ' + n);
if (questionsBySample.size !== 19) throw new Error('question count != 19');

const questions = Array.from({ length: 19 }, (_, i) => questionsBySample.get(i + 1).q);
const questionNumbers = questions.map((q) => q.question);
if (questionNumbers.join(',') !== Array.from({ length: 19 }, (_, i) => i + 1).join(',')) throw new Error('merged question order mismatch');

allInventory.sort((a, b) => a.question - b.question || a.file.localeCompare(b.file));
if (allInventory.length !== EXPECTED_IMAGES) throw new Error('inventory count mismatch ' + allInventory.length);
const invFiles = allInventory.map((x) => x.file);
if (new Set(invFiles).size !== EXPECTED_IMAGES) throw new Error('inventory duplicate file');
for (let n = 1; n <= 325; n++) {
  const expected = String(n).padStart(3, '0') + ((n === 292 || n === 321) ? '.gif' : '.jpg');
  if (invFiles[n - 1] !== expected) throw new Error(`inventory file order mismatch at ${n}: ${invFiles[n - 1]} != ${expected}`);
}

for (const entry of allInventory) {
  const srcPath = path.join(SRC_IMG_DIR, entry.file);
  const srcBuf = fs.readFileSync(srcPath);
  if (sha256(srcBuf) !== entry.sha256 || srcBuf.length !== entry.bytes) throw new Error('source image mismatch ' + entry.file);
  const sz = imageSize(srcBuf, entry.file);
  if (sz.width !== entry.width || sz.height !== entry.height) throw new Error('source image dims mismatch ' + entry.file);
  delete entry._sample;
}

const paperDefectsEqual = rawPaperDefects.every((d) => {
  const a = { ...d }; delete a._sample;
  const b = { ...rawPaperDefects[0] }; delete b._sample;
  return JSON.stringify(a) === JSON.stringify(b);
});
if (rawPaperDefects.length !== 4 || !paperDefectsEqual) throw new Error('paper-level defect baseline unexpected: n=' + rawPaperDefects.length);
const paperDefect = { ...rawPaperDefects[0] };
delete paperDefect._sample;

const SECTION_DEFS = [
  { id: 'section-choice', title: '单选题', text: '本大题共15小题，每小题3分，共45分。在每小题给出的4个选项中，有且只有一项是符合题目要求。', afterQuestion: 0, beforeQuestion: 1 },
  { id: 'section-free', title: '简答题（综合题）', text: '本大题共55分。简答应写出文字说明、证明过程或演算步骤。', afterQuestion: 15, beforeQuestion: 16 },
];
const paperSections = SECTION_DEFS.map((sec) => {
  const combined = sec.title + sec.text;
  const srcOffset = md.indexOf(combined);
  if (srcOffset < 0) throw new Error('paper section text not found: ' + sec.id);
  if (md.indexOf(combined, srcOffset + 1) >= 0) throw new Error('paper section text not unique: ' + sec.id);
  const srcLine = lineOf(md, srcOffset);
  return { ...sec, srcLine, srcOffset };
});
const q15q16Section = sampleByName.get('v35-化学2024Q15Q16').paperSections[0];
if (JSON.stringify(q15q16Section) !== JSON.stringify(paperSections[1])) {
  throw new Error('section-free mismatch with Q15Q16 sample');
}

const ROLE_CN = {
  'options-table': '选项表',
  'analysis-reaction': '解析反应式',
  'stem-route-map': '合成路线图',
  'subquestion-example': '题干已知（小问）',
  'subquestion-structure': '题干结构（小问）',
  'subquestion-formula': '题干分子式（小问）',
  'answer-equation': '答案方程式',
  'answer-structure': '答案结构',
  'answer-formula': '答案公式/符号片段',
  'answer-orbital': '答案轨道表示式',
  'analysis-structure': '解析结构',
  'analysis-pathway': '解析流程',
  'analysis-formula': '解析公式/符号片段',
  'analysis-figure': '解析图/模型/标注图',
  'analysis-orbital': '解析轨道表示式',
  'analysis-equation': '解析方程式',
  'stem-figure': '题面图/表/装置/结构',
  'stem-formula': '题面公式/符号片段',
  'option-figure': '选项示意图/结构图',
  'option-formula': '选项公式/符号片段',
  'option-equation': '选项方程式',
};

const countImgs = (arr) => (arr || []).filter((b) => b.type === 'image').length;
function countsOf(q) {
  let stem = countImgs(q.stemBlocks);
  if (Array.isArray(q.subQuestions)) stem += q.subQuestions.reduce((a, s) => a + countImgs(s.blocks), 0);
  let options = 0;
  if (q.options) options = q.options.kind === 'image-table' ? 1 : (q.options.items || []).reduce((a, it) => a + countImgs(it.blocks), 0);
  const answer = countImgs(q.answerBlocks);
  const analysis = countImgs(q.analysisBlocks);
  return { stem, options, answer, analysis, total: stem + options + answer + analysis };
}

function allBlocks(q) {
  const out = [...(q.stemBlocks || [])];
  if (q.options && q.options.kind === 'inline-options') for (const it of q.options.items) out.push(...it.blocks);
  if (q.options && q.options.kind === 'image-table') out.push({ type: 'image', file: q.options.image, syntheticOption: true });
  if (Array.isArray(q.subQuestions)) for (const s of q.subQuestions) out.push(...s.blocks);
  out.push(...(q.answerBlocks || []));
  out.push(...(q.analysisBlocks || []));
  return out;
}

let textBlocks = 0;
let textChars = 0;
for (const q of questions) {
  for (const b of allBlocks(q)) {
    if (b.type === 'text') {
      textBlocks++;
      textChars += b.text.replace(/\s+/g, ' ').trim().length;
    }
  }
}
if (textBlocks !== EXPECTED_TEXT_BLOCKS || textChars !== EXPECTED_TEXT_CHARS) {
  throw new Error(`text stats mismatch blocks=${textBlocks} chars=${textChars}`);
}

let qDefects = 0;
for (const q of questions) qDefects += (q.sourceDefects || []).length;
if (qDefects !== 92) throw new Error('question-level defect count != 92: ' + qDefects);

const reviewEntries = [];
let reviewSingles = 0;
let reviewGroups = 0;
let reviewGroupFiles = 0;
const reviewedFiles = new Set();
for (const q of questions) {
  for (const r of (q.needsHumanReview || [])) {
    reviewEntries.push(r);
    if (r.file) { reviewSingles++; reviewedFiles.add(r.file); }
    else {
      reviewGroups++;
      reviewGroupFiles += (r.files || []).length;
      for (const f of (r.files || [])) reviewedFiles.add(f);
    }
  }
}
const uncovered = invFiles.filter((f) => !reviewedFiles.has(f));

const choices = questions.filter((q) => q.options);
const frees = questions.filter((q) => !q.options);
const choiceScore = choices.reduce((a, q) => a + q.score, 0);
const freeScore = frees.reduce((a, q) => a + q.score, 0);
if (choices.length !== 15 || frees.length !== 4 || choiceScore !== 45 || freeScore !== 55) {
  throw new Error(`paper score mismatch choice=${choices.length}/${choiceScore} free=${frees.length}/${freeScore}`);
}

const roleCounts = {};
for (const inv of allInventory) roleCounts[inv.role] = (roleCounts[inv.role] || 0) + 1;

const imageInventory = allInventory.map((x) => ({
  question: x.question,
  file: x.file,
  width: x.width,
  height: x.height,
  bytes: x.bytes,
  sha256: x.sha256,
  role: x.role,
  section: x.section,
  ...(x.option ? { option: x.option } : {}),
  ...(x.item ? { item: x.item } : {}),
  srcLine: x.srcLine,
  alt: x.alt,
}));

const data = {
  schema: 'p209/question-sample/v1',
  version: 'v1-fullpaper',
  generatedAt: GEN_DATE,
  title: 'P-209 v36 · 2024 湖北化学 HB-016 · 整卷合并小样（19 题 325 图）',
  paper: {
    id: 'HB-016',
    subject: '化学',
    year: 2024,
    region: '湖北',
    sourceTitle: '2024-湖北高考-湖北卷-化学-网页正文',
    questionCount: 19,
    choiceCount: 15,
    freeCount: 4,
    totalScore: 100,
    scoreBreakdown: { choice: 45, free: 55, byQuestion: Object.fromEntries(questions.map((q) => [`Q${q.question}`, q.score])) },
    durationMinutes: 75,
    durationNote: '湖北省教育考试院 2024 年普通高考考试时间表核定化学 75 分钟（详见回执/P-209/20261231-湖北高考六科考试时长官方核定.md）；本隔离小样不做限时、不判分。',
  },
  source: {
    paper: 'HB-016',
    title: '2024-湖北高考-湖北卷-化学-网页正文',
    markdown: SRC_MD_REL,
    imageDir: SRC_IMG_REL,
    markdownBytes: EXPECTED_MD_BYTES,
    markdownSha256: EXPECTED_MD_SHA,
    questionNumbers,
    policy: '整卷合并自 5 个 v35 隔离小样（只读）：19 个 question 对象逐题与来源小样保持深度相等，不改写、不补写；图片 325 张原样拷贝、文件名不变；合并只新增 paper / mergeSources / paperSections / stats / mergeNotes 等卷级元数据。',
  },
  mergeSources: sampleData.map((s) => ({
    sampleDir: s.dir,
    dataFile: `${s.dir}/data/question-sample-v1.json`,
    dataBytes: s.dataBytes,
    dataSha256: s.dataSha256,
    questions: s.questions,
    images: s.images,
  })),
  paperSections,
  stats: {
    questions: 19,
    images: 325,
    imageBytes: EXPECTED_IMAGE_BYTES,
    jpgImages: 323,
    gifImages: 2,
    textBlocks,
    textChars,
    sourceDefectsTotal: 93,
    sourceDefectsPaperLevel: 1,
    sourceDefectsQuestionLevel: 92,
    needsHumanReviewEntries: reviewEntries.length,
    needsHumanReviewSingles: reviewSingles,
    needsHumanReviewGroups: reviewGroups,
    needsHumanReviewGroupFiles: reviewGroupFiles,
    needsHumanReviewCoveredImages: reviewedFiles.size,
    needsHumanReviewUncoveredImages: uncovered,
    roleCounts,
  },
  sourceDefects: [paperDefect],
  imageInventory,
  questions,
  mergeNotes: [
    { id: 'MN-01', kind: 'schema-difference', text: 'Q19（v35-化学2024小样）用小问对象数组 `subQuestions: [{no, blocks}]`，Q1 同键为空数组；Q16—Q18（v35-化学2024Q15Q16 / v35-化学2024简答高图题）用小问标签数组 `subquestions: [string]` 且正文已扁平入 stemBlocks/answerBlocks/analysisBlocks；合并页兼容两种形态渲染，不改写各题对象，schema 统一待 D4/schema 裁定。' },
    { id: 'MN-02', kind: 'defect-dedupe', text: '四个来源小样（Q2Q12 / 高图题 / Q15Q16 / 简答高图题）各含 1 条卷级 HB016-D0（源 MD `images: 325` 与说明行「配图：0」矛盾），合并去重为 1 条；19 题题目级 sourceDefects 92 条原样保留，总 93 条唯一缺陷。' },
    { id: 'MN-03', kind: 'review-coverage', text: '5 个来源小样 needsHumanReview 合计 47 项（31 单图 + 16 组 286 图），并集覆盖 317/325 图；未列入复核的 8 张为 001.jpg、318.jpg、319.jpg、320.jpg、321.gif、322.jpg、323.jpg、325.jpg，沿用 v35-化学2024小样原始标记，不新增判定。' },
    { id: 'MN-04', kind: 'answer-kind', text: 'Q16—Q19 为简答题：answer 为 null，以 answerBlocks 承载参考答案；Q16—Q18 有 answerKind，Q19（v35-化学2024小样）无 answerKind 字段，页面统一按「参考答案」显示，不判分；Q18 analysisGapNote 声明缺（3）解析，Q19 missingAnalysisItems=[1,4] 由页面生成缺口提示；Q16—Q19 的原始缺省一律保留。' },
    { id: 'MN-05', kind: 'line-anchors', text: '各题 sourceRefs 保留来源小样原值；卷面两条大题导语从源 MD 重新核对偏移（section-choice 660 / L28；section-free 12768 / L89，与 v35-化学2024Q15Q16.paperSections[0] 完全一致），单列 paperSections，不混入题目解析。' },
    { id: 'MN-06', kind: 'generated-at', text: 'generatedAt 固定为 2027-01-01；构建不读取系统时间，两次重建产物哈希一致。' },
  ],
};

fs.mkdirSync(path.dirname(OUT_DATA), { recursive: true });
fs.mkdirSync(OUT_ASSETS, { recursive: true });
fs.writeFileSync(OUT_DATA, JSON.stringify(data, null, 2) + '\n', 'utf8');

let copied = 0;
for (const inv of imageInventory) {
  const srcBuf = fs.readFileSync(path.join(SRC_IMG_DIR, inv.file));
  fs.writeFileSync(path.join(OUT_ASSETS, inv.file), srcBuf);
  copied++;
}
const expectedSet = new Set(imageInventory.map((x) => x.file));
for (const f of fs.readdirSync(OUT_ASSETS)) {
  if (!expectedSet.has(f)) fs.rmSync(path.join(OUT_ASSETS, f));
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const questionSampleDir = new Map(questions.map((q) => [q.question, questionsBySample.get(q.question).sampleDir]));
const invByFile = new Map(imageInventory.map((x) => [x.file, x]));

function renderBlocks(blocks) {
  return blocks.map((b) => {
    if (b.type === 'text') return `<p class="txt">${esc(b.text)}</p>`;
    return `<figure class="fig"><img src="assets/${b.file}" width="${b.width}" height="${b.height}" alt="${esc(b.alt)}"><figcaption>${b.file} · ${b.width}×${b.height} · ${esc(ROLE_CN[b.role] || b.role)}</figcaption></figure>`;
  }).join('\n');
}

function renderOptions(q) {
  if (!q.options) return '';
  if (q.options.kind === 'image-table') {
    const o = q.options;
    return `<div class="options"><div class="olabel">选项（image-table：${esc(o.image)}，据图面显示；源文占位噪声 ${esc(o.placeholderNoise || '')} 不显示）</div><figure class="fig"><img src="assets/${o.image}" width="${o.width}" height="${o.height}" alt="${esc(o.alt)}"><figcaption>${o.image} · ${o.width}×${o.height} · ${esc(ROLE_CN[o.role] || o.role)}</figcaption></figure></div>`;
  }
  const parts = [`<div class="options"><div class="olabel">选项（inline-options：A/B/C/D 行内${countsOf(q).options ? '图文' : '文字'}）</div>`];
  for (const it of q.options.items) {
    parts.push(`<div class="opt" data-opt="${esc(it.label)}" aria-label="选项 ${esc(it.label)}">\n${renderBlocks(it.blocks)}\n</div>`);
  }
  parts.push('</div>');
  return parts.join('\n');
}

function renderSolution(q) {
  const parts = ['<section class="solution" aria-label="答案与解析">'];
  if (q.options) {
    parts.push('<h3>答案</h3>');
    parts.push(`<p class="ansline">正确答案 <b>${esc(q.answer)}</b>（解析末「故选${esc(q.selectedChoice)}」）</p>`);
    const onlyAnswerLetter = (q.answerBlocks || []).length === 1 && q.answerBlocks[0].type === 'text' && q.answerBlocks[0].text === q.answer;
    if (!onlyAnswerLetter) parts.push(renderBlocks(q.answerBlocks || []));
    parts.push('<h3>解析</h3>');
    parts.push(renderBlocks(q.analysisBlocks || []));
  } else {
    parts.push('<h3>参考答案</h3>');
    parts.push(renderBlocks(q.answerBlocks || []));
    parts.push('<h3>解析</h3>');
    parts.push(renderBlocks(q.analysisBlocks || []));
    if (q.analysisGapNote) parts.push(`<p class="gapnote">${esc(q.analysisGapNote)}</p>`);
    else if (Array.isArray(q.missingAnalysisItems) && q.missingAnalysisItems.length) {
      const miss = q.missingAnalysisItems.map((n) => `（${n}）`).join('');
      parts.push(`<p class="gapnote">源解析缺${miss}的解析；此处只显示源文已有解析，未臆补。</p>`);
    }
  }
  parts.push('</section>');
  return parts.join('\n');
}

function renderQuestion(q) {
  const counts = countsOf(q);
  const sampleDir = questionSampleDir.get(q.question);
  const parts = [];
  parts.push(`<article class="card" id="q${q.question}" data-q="q${q.question}" data-source-sample="${esc(sampleDir)}">`);
  parts.push(`<div class="qhd"><span class="no">Q${q.question}</span><span class="meta">${esc(q.type)} · ${q.score} 分</span><span class="cnt">${counts.total} 图（题面 ${counts.stem} · 选项 ${counts.options} · 答案 ${counts.answer} · 解析 ${counts.analysis}）</span><span class="anchor">${esc(sampleDir)} · MD L${q.sourceRefs.mdStartLine}–L${q.sourceRefs.mdEndLine}</span></div>`);
  parts.push(`<div class="stem" aria-label="题面">\n${renderBlocks(q.stemBlocks || [])}\n</div>`);
  if (q.options) parts.push(renderOptions(q));
  if (Array.isArray(q.subQuestions) && q.subQuestions.length) {
    parts.push(`<div class="subqs"><div class="olabel">小问（${q.subQuestions.length}）</div>`);
    for (const s of q.subQuestions) {
      parts.push(`<div class="subq" data-no="${s.no}">\n${renderBlocks(s.blocks || [])}\n</div>`);
    }
    parts.push('</div>');
  }
  parts.push(renderSolution(q));
  const revList = (q.needsHumanReview || []).map((r) => r.file
    ? `<li>${esc(r.file)} · ${esc(r.kind)} · ${esc(r.reason)}</li>`
    : `<li>批量 ${r.count} 张（${esc((r.files || [])[0])}—${esc((r.files || [])[(r.files || []).length - 1])}） · ${esc(r.kind)} · ${esc(r.reason)}</li>`).join('');
  parts.push(`<details class="src"><summary>源台账：源小样 ${esc(sampleDir)} · 图 ${q.sourceRefs.images.length} / 源缺陷 ${(q.sourceDefects || []).length} / 待人工复核 ${(q.needsHumanReview || []).length} 项</summary><ul class="anchors">${q.sourceRefs.images.map((i) => `<li>${esc(i.file)} · L${i.line} · ${esc(i.section)}${i.option ? ' ' + esc(i.option) : ''}${i.item ? ' · 第' + i.item + '小问' : ''}</li>`).join('')}</ul><ul class="defects">${(q.sourceDefects || []).map((d) => `<li><b>${esc(d.id)}</b> · ${esc(d.kind)} · ${esc(d.text)}</li>`).join('')}</ul><ul class="reviews">${revList}</ul></details>`);
  parts.push('</article>');
  return parts.join('\n');
}

const mainParts = [];
for (const q of questions) {
  const sec = paperSections.find((s) => s.beforeQuestion === q.question);
  if (sec) mainParts.push(`<div class="sectionhead" id="${sec.id}" data-before="q${q.question}"><b>${esc(sec.title)}</b><span>${esc(sec.text)}</span></div>`);
  mainParts.push(renderQuestion(q));
}

const css = `
:root{--bg:#0a0f1c;--panel:#101828;--line:#22304a;--txt:#e6edf7;--dim:#8ea3c0;--acc:#4cc9f0;--ok:#5eead4;--warn:#f6c453;--radius:16px;}
*{box-sizing:border-box;}
body{margin:0;background:radial-gradient(1200px 600px at 20% -10%,#16233d 0%,var(--bg) 60%);color:var(--txt);font:16px/1.75 "Noto Sans SC","Microsoft YaHei","PingFang SC",system-ui,sans-serif;padding:28px 18px 60px;}
.wrap{max-width:1040px;margin:0 auto;}
.top{border:1px solid var(--line);background:linear-gradient(180deg,#111c31,#0d1526);border-radius:var(--radius);padding:22px 24px 18px;}
.kicker{margin:0;color:var(--acc);letter-spacing:.14em;font-size:12px;}
h1{margin:6px 0 4px;font-size:24px;line-height:1.35;}
.sub{margin:0;color:var(--dim);font-size:14px;}
.bar{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;margin-top:16px;}
.seg{display:inline-flex;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#0b1322;}
.seg.nav{flex-wrap:wrap;}
.seg button,.seg a{appearance:none;border:0;background:transparent;color:var(--dim);font:inherit;font-size:14px;padding:8px 12px;cursor:pointer;text-decoration:none;}
.seg button[aria-pressed="true"],.seg a.on{background:#17304d;color:var(--txt);}
.seg button:focus-visible,.seg a:focus-visible{outline:2px solid var(--acc);outline-offset:-2px;}
.note{margin:14px 0 0;color:var(--dim);font-size:13px;}
.sectionhead{margin:26px 0 0;padding:12px 18px;border:1px solid var(--line);border-left:4px solid var(--warn);border-radius:12px;background:#0f1a2d;display:flex;gap:12px;flex-wrap:wrap;align-items:baseline;}
.sectionhead[hidden]{display:none;}
.sectionhead b{color:var(--warn);font-size:16px;}
.sectionhead span{color:var(--dim);font-size:14px;}
.card{margin-top:22px;border:1px solid var(--line);background:var(--panel);border-radius:var(--radius);padding:20px 24px 16px;}
.card[hidden]{display:none;}
.qhd{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:8px;}
.no{font-size:20px;font-weight:700;color:var(--acc);}
.meta{color:var(--dim);font-size:14px;}
.cnt{color:var(--dim);font-size:13px;}
.anchor{margin-left:auto;color:var(--dim);font-size:12px;font-family:ui-monospace,Consolas,monospace;}
.txt{margin:8px 0;}
.fig{margin:10px 0 14px;display:block;}
.fig img{max-width:100%;height:auto;background:#fff;border-radius:8px;padding:6px;border:1px solid var(--line);display:block;}
.fig figcaption{margin-top:6px;color:var(--dim);font-size:12px;font-family:ui-monospace,Consolas,monospace;}
.olabel{margin:14px 0 4px;color:var(--dim);font-size:13px;letter-spacing:.04em;}
.options{border:1px dashed var(--line);border-radius:12px;padding:4px 14px 8px;margin:10px 0;}
.opt{padding:4px 0;border-bottom:1px dashed #1b2942;}
.opt:last-child{border-bottom:0;}
.subqs{border-left:3px solid var(--acc);padding-left:16px;margin:14px 0;}
.subq{padding:4px 0;border-bottom:1px dashed #1b2942;}
.subq:last-child{border-bottom:0;}
.solution{margin-top:18px;border-top:1px solid var(--line);padding-top:12px;}
.solution h3{margin:14px 0 4px;font-size:15px;color:var(--ok);letter-spacing:.06em;}
.answers-hidden .solution{display:none;}
.ansline{margin:6px 0 10px;}
.gapnote{margin:10px 0;padding:8px 12px;border:1px dashed var(--warn);border-radius:8px;color:var(--warn);font-size:13px;}
.src{margin-top:14px;border-top:1px dashed var(--line);padding-top:8px;color:var(--dim);font-size:13px;}
.src summary{cursor:pointer;}
.src li{margin:3px 0;}
.defects li{margin:4px 0;}
footer{margin-top:26px;color:var(--dim);font-size:12px;text-align:center;}
@media (max-width:640px){body{padding:16px 10px 40px}.card{padding:16px 14px}.qhd{flex-wrap:wrap}.anchor{margin-left:0;width:100%}}
`;

const QIDS = questions.map((q) => 'q' + q.question);
const js = `
(function(){
  var body=document.body;
  var bS=document.getElementById('btn-stem');
  var bA=document.getElementById('btn-answer');
  var links=[].slice.call(document.querySelectorAll('.seg.nav a[data-q]'));
  var QIDS=${JSON.stringify(QIDS)};
  function setAnswers(on){
    body.classList.toggle('answers-hidden', !on);
    bS.setAttribute('aria-pressed', String(!on));
    bA.setAttribute('aria-pressed', String(on));
  }
  function showQuestion(q){
    [].forEach.call(document.querySelectorAll('article.card'), function(a){ a.hidden = !(q==='all' || a.id===q); });
    [].forEach.call(document.querySelectorAll('.sectionhead'), function(s){ s.hidden = !(q==='all' || q===s.getAttribute('data-before')); });
    links.forEach(function(a){ a.classList.toggle('on', a.getAttribute('data-q')===q); });
  }
  function applyHash(){
    var h=(location.hash||'').replace('#','');
    var q='all', ans=false;
    if(QIDS.indexOf(h)>=0){ q=h; }
    else if(h==='all-a'){ ans=true; }
    else if(/-a$/.test(h) && QIDS.indexOf(h.slice(0,-2))>=0){ q=h.slice(0,-2); ans=true; }
    showQuestion(q);
    setAnswers(ans);
  }
  bS.addEventListener('click', function(){ setAnswers(false); });
  bA.addEventListener('click', function(){ setAnswers(true); });
  window.addEventListener('hashchange', applyHash);
  applyHash();
})();
`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>P-209 · 2024 湖北化学 HB-016 · 整卷合并小样（19 题 325 图）</title>
<style>${css}</style>
</head>
<body class="answers-hidden">
<div class="wrap">
<header class="top">
  <p class="kicker">P-209 · v36 隔离试跑 · 2024 湖北化学 HB-016 整卷合并小样</p>
  <h1>2024 湖北化学 HB-016 · 整卷合并（19 题 · 325 图）</h1>
  <p class="sub">15 道单选题（每题 3 分，共 45 分）+ 4 道简答题（Q16 13 分 / Q17 14 分 / Q18 14 分 / Q19 14 分，共 55 分）· 全卷 100 分 · 合并自 5 个 v35 隔离小样 · 源：真题 Markdown 库 HB-016（只读）</p>
  <div class="bar">
    <div class="seg" role="group" aria-label="答案与解析显示">
      <button id="btn-stem" type="button" aria-pressed="true">只看题面</button>
      <button id="btn-answer" type="button" aria-pressed="false">显示答案与解析</button>
    </div>
    <nav class="seg nav" aria-label="题目筛选">
      <a href="#all" data-q="all" class="on">全部</a>
      ${QIDS.map((id) => `<a href="#${id}" data-q="${id}">Q${id.slice(1)}</a>`).join('\n      ')}
    </nav>
  </div>
  <p class="note">口径：325 张源图按源顺序原位显示（001—325，323 jpg + 292.gif / 321.gif），不折叠不丢弃；答案与解析默认隐藏，简答题按「参考答案」显示、本页不判分；Q18 解析缺（3）、Q19 解析缺（1）（4）均显示缺口提示；源缺陷 93 条（卷级 1 + 题目级 92）只登记不改源；5 源小样待人工复核 47 项并集覆盖 317/325 图，未列入的 8 张（001/318/319/320/321/322/323/325）沿用原始标记、不新增判定。</p>
  <details class="src"><summary>卷级源缺陷（1）/ 合并说明（6）/ 来源小样（5）</summary>
    <ul class="defects"><li><b>${esc(paperDefect.id)}</b> · ${esc(paperDefect.kind)} · ${esc(paperDefect.text)}</li></ul>
    <ul class="reviews">${data.mergeNotes.map((n) => `<li><b>${esc(n.id)}</b> · ${esc(n.kind)} · ${esc(n.text)}</li>`).join('')}</ul>
    <ul class="anchors">${data.mergeSources.map((s) => `<li>${esc(s.sampleDir)} · Q${s.questions.join('/Q')} · ${s.images} 图 · data ${s.dataBytes} B sha256 ${esc(s.dataSha256.slice(0, 16))}…</li>`).join('')}</ul>
  </details>
</header>
<main>
${mainParts.join('\n')}
</main>
<footer>数据：data/question-sample-v1.json · 图片：assets/（325 张原图原样拷贝，706,475 B）· 合并源：5 个 v35 隔离小样（只读）· 本页离线自包含、不加载外部资源</footer>
</div>
<script>${js}</script>
</body>
</html>
`;

fs.writeFileSync(OUT_HTML, html, 'utf8');

const h = (p) => sha256(fs.readFileSync(p)).slice(0, 16);
console.log('P209_HB016_FULLPAPER_BUILD OK');
console.log('data   ', OUT_DATA, h(OUT_DATA), 'questions', questions.length, 'images', imageInventory.length, 'assetsCopied', copied);
console.log('html   ', OUT_HTML, h(OUT_HTML));
console.log('paper  ', `choice=${choices.length}/${choiceScore} free=${frees.length}/${freeScore} total=${choiceScore + freeScore}`);
console.log('stats  ', JSON.stringify({ textBlocks, textChars, defects: 93, reviewEntries: reviewEntries.length, reviewCovered: reviewedFiles.size, uncovered: uncovered.length }));
