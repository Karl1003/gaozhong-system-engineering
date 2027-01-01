import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE = path.resolve(HERE, '..');
const ISOLATION = path.resolve(SAMPLE, '..');
const REPO = path.resolve(HERE, ...Array(8).fill('..'));
const V36_DIR = path.join(ISOLATION, 'v36-化学2024整卷合并');
const V36_DATA = path.join(V36_DIR, 'data/question-sample-v1.json');
const SRC_MD_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-016_2024-湖北高考-湖北卷-化学-网页正文.md';
const SRC_IMG_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-016/ext';
const SRC_MD = path.join(REPO, SRC_MD_REL);
const SRC_IMG_DIR = path.join(REPO, SRC_IMG_REL);
const OUT_DATA = path.join(SAMPLE, 'data/question-sample-v2.json');
const OUT_ASSETS = path.join(SAMPLE, 'assets');
const OUT_HTML = path.join(SAMPLE, 'index.html');
const GEN_DATE = '2027-01-01';
const EXPECTED_V36_SHA = '97d5d2b9f6b01efdc48ebb8cbb794909c8ebea8fc5006ebe29bfbc422c75187b';
const EXPECTED_V36_BYTES = 401532;
const EXPECTED_MD_SHA = '54a4b5af5e956eb141c22c5e8527fe736cdbf6d5d242839161fa97a16f7e52d8';
const EXPECTED_MD_BYTES = 38135;
const EXPECTED_IMAGES = 325;
const EXPECTED_IMAGE_BYTES = 706475;
const EXPECTED_TEXT_CHARS = 8383;
const EXPECTED_QDEFECTS = 92;
const EXPECTED_REVIEW_ENTRIES = 47;
const EXPECTED_REVIEW_COVERED = 317;
const EXPECTED_ANSWERS = ['C','D','B','B','A','B','A','B','D','C','C','D','C','B','B'];

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const clone = (x) => JSON.parse(JSON.stringify(x));

if (!fs.existsSync(V36_DATA)) throw new Error('v36 data missing: ' + V36_DATA);
if (!fs.existsSync(SRC_MD)) throw new Error('source md missing: ' + SRC_MD);
if (!fs.existsSync(SRC_IMG_DIR)) throw new Error('source img dir missing: ' + SRC_IMG_DIR);

const mdBuf = fs.readFileSync(SRC_MD);
if (sha256(mdBuf) !== EXPECTED_MD_SHA || mdBuf.length !== EXPECTED_MD_BYTES) {
  throw new Error('source md baseline mismatch: ' + sha256(mdBuf) + ' bytes=' + mdBuf.length);
}
const v36Buf = fs.readFileSync(V36_DATA);
if (sha256(v36Buf) !== EXPECTED_V36_SHA || v36Buf.length !== EXPECTED_V36_BYTES) {
  throw new Error('v36 data baseline mismatch: ' + sha256(v36Buf) + ' bytes=' + v36Buf.length);
}
const v36 = JSON.parse(v36Buf.toString('utf8'));
if (v36.schema !== 'p209/question-sample/v1' || v36.version !== 'v1-fullpaper') throw new Error('v36 schema/version unexpected');
if (!Array.isArray(v36.questions) || v36.questions.length !== 19) throw new Error('v36 questions count mismatch');
if (!Array.isArray(v36.imageInventory) || v36.imageInventory.length !== EXPECTED_IMAGES) throw new Error('v36 inventory count mismatch');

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

const countImgs = (arr) => (arr || []).filter((b) => b.type === 'image').length;
function countsOfLegacy(q) {
  let stem = countImgs(q.stemBlocks);
  if (Array.isArray(q.subQuestions)) stem += q.subQuestions.reduce((a, s) => a + countImgs(s.blocks), 0);
  let options = 0;
  if (q.options) options = q.options.kind === 'image-table' ? 1 : (q.options.items || []).reduce((a, it) => a + countImgs(it.blocks), 0);
  const answer = countImgs(q.answerBlocks);
  const analysis = countImgs(q.analysisBlocks);
  return { stem, options, answer, analysis, total: stem + options + answer + analysis };
}
function allBlocksLegacy(q) {
  const out = [...(q.stemBlocks || [])];
  if (q.options && q.options.kind === 'inline-options') for (const it of q.options.items) out.push(...it.blocks);
  if (q.options && q.options.kind === 'image-table') out.push({ type: 'image', file: q.options.image, syntheticOption: true });
  if (Array.isArray(q.subQuestions)) for (const s of q.subQuestions) out.push(...s.blocks);
  out.push(...(q.answerBlocks || []));
  out.push(...(q.analysisBlocks || []));
  return out;
}
const normText = (s) => s.replace(/\s+/g, ' ').trim();

function flattenTokens(blocks) {
  const out = [];
  for (const b of blocks || []) {
    if (b.type === 'text') {
      if (out.length && out[out.length - 1].type === 'text') out[out.length - 1].text += b.text;
      else out.push({ type: 'text', text: b.text });
    } else {
      out.push(clone(b));
    }
  }
  return out;
}
function sameTokens(a, b) {
  return JSON.stringify(flattenTokens(a)) === JSON.stringify(flattenTokens(b));
}

function stripLeadingLabel(block, n) {
  const m = (block.text || '').match(/^（(\d+)）/);
  if (!m || Number(m[1]) !== n) return null;
  const rest = (block.text || '').slice(m[0].length);
  return { label: m[0], rest };
}

function splitLabeledBlocks(blocks, labels, field, allowPreamble) {
  const total = labels.length;
  const byNo = Object.fromEntries(Array.from({ length: total }, (_, i) => [i + 1, []]));
  const preamble = [];
  let current = 0;
  const seen = new Set();
  for (const b of blocks || []) {
    if (b.type === 'text') {
      const m = (b.text || '').match(/^（(\d+)）/);
      if (m) {
        const n = Number(m[1]);
        if (n < 1 || n > total) throw new Error(`${field}: unexpected subquestion label ${m[0]}`);
        if (seen.has(n)) throw new Error(`${field}: duplicate label ${m[0]}`);
        if (labels[n - 1] !== m[0]) throw new Error(`${field}: label mismatch expected ${labels[n - 1]} got ${m[0]}`);
        seen.add(n);
        current = n;
        const rest = (b.text || '').slice(m[0].length);
        if (rest) byNo[n].push({ ...clone(b), text: rest });
        continue;
      }
    }
    if (current === 0) {
      if (!allowPreamble) throw new Error(`${field}: block before first label without preamble`);
      preamble.push(clone(b));
    } else {
      byNo[current].push(clone(b));
    }
  }
  return { preamble, byNo, seen };
}

const UNIFIED_KEYS = [
  'question', 'type', 'score', 'stemBlocks', 'options', 'subQuestions',
  'answer', 'selectedChoice', 'answerKind', 'answerBlocks', 'analysisBlocks',
  'answerItems', 'analysisItems', 'missingAnalysisItems', 'analysisGapNote',
  'counts', 'sourceRefs', 'sourceDefects', 'needsHumanReview',
];
const SUBQ_KEYS = ['no', 'label', 'stemBlocks', 'answerBlocks', 'analysisBlocks', 'answerMissing', 'analysisMissing', 'counts'];
const LABELS_BY_Q = { 16: 6, 17: 3, 18: 4, 19: 6 };

function buildUniformQuestion(orig) {
  const n = orig.question;
  if (!LABELS_BY_Q[n]) {
    const counts = countsOfLegacy(orig);
    if (orig.counts && JSON.stringify(orig.counts) !== JSON.stringify(counts)) {
      throw new Error(`Q${n} counts mismatch legacy=${JSON.stringify(orig.counts)} computed=${JSON.stringify(counts)}`);
    }
    const q = {
      question: n,
      type: orig.type,
      score: orig.score,
      stemBlocks: clone(orig.stemBlocks || []),
      options: orig.options ? clone(orig.options) : null,
      subQuestions: [],
      answer: orig.answer,
      selectedChoice: orig.selectedChoice ?? orig.answer ?? null,
      answerKind: 'single-choice',
      answerBlocks: clone(orig.answerBlocks || []),
      analysisBlocks: clone(orig.analysisBlocks || []),
      answerItems: [],
      analysisItems: [],
      missingAnalysisItems: [],
      analysisGapNote: null,
      counts,
      sourceRefs: clone(orig.sourceRefs),
      sourceDefects: clone(orig.sourceDefects || []),
      needsHumanReview: clone(orig.needsHumanReview || []),
    };
    return q;
  }

  const total = LABELS_BY_Q[n];
  let labels;
  let stemPreamble;
  let stemByNo;
  if (n === 19) {
    if (!Array.isArray(orig.subQuestions) || orig.subQuestions.length !== total) throw new Error('Q19 subQuestions count mismatch');
    labels = orig.subQuestions.map((s) => `（${s.no}）`);
    stemPreamble = clone(orig.stemBlocks || []);
    stemByNo = {};
    for (const s of orig.subQuestions) {
      if (s.no < 1 || s.no > total) throw new Error('Q19 invalid subquestion no ' + s.no);
      const bs = clone(s.blocks || []);
      if (!bs.length || bs[0].type !== 'text') throw new Error(`Q19 subQ ${s.no} missing leading label text block`);
      const m = (bs[0].text || '').match(/^（(\d+)）/);
      if (!m || Number(m[1]) !== s.no) throw new Error(`Q19 subQ ${s.no} label mismatch`);
      const rest = bs[0].text.slice(m[0].length);
      if (rest) bs[0] = { ...bs[0], text: rest };
      else bs.shift();
      stemByNo[s.no] = bs;
    }
  } else {
    if (!Array.isArray(orig.subquestions) || orig.subquestions.length !== total) throw new Error(`Q${n} subquestions count mismatch`);
    labels = orig.subquestions.map((lab, i) => {
      if (lab !== `（${i + 1}）`) throw new Error(`Q${n} subquestions[${i}] unexpected label ${lab}`);
      return lab;
    });
    const stemSplit = splitLabeledBlocks(orig.stemBlocks || [], labels, `Q${n}.stemBlocks`, true);
    for (let i = 1; i <= total; i++) if (!stemSplit.seen.has(i)) throw new Error(`Q${n} stem missing label ${i}`);
    stemPreamble = stemSplit.preamble;
    stemByNo = stemSplit.byNo;
  }

  const answerSplit = splitLabeledBlocks(orig.answerBlocks || [], labels, `Q${n}.answerBlocks`, false);
  const analysisSplit = splitLabeledBlocks(orig.analysisBlocks || [], labels, `Q${n}.analysisBlocks`, false);

  const subQuestions = [];
  for (let no = 1; no <= total; no++) {
    const stemBlocks = stemByNo[no] || [];
    const answerBlocks = answerSplit.byNo[no] || [];
    const analysisBlocks = analysisSplit.byNo[no] || [];
    if (!stemBlocks.length) throw new Error(`Q${n} subQ ${no} empty stemBlocks`);
    if (!answerBlocks.length) throw new Error(`Q${n} subQ ${no} empty answerBlocks`);
    subQuestions.push({
      no,
      label: labels[no - 1],
      stemBlocks,
      answerBlocks,
      analysisBlocks,
      answerMissing: answerBlocks.length === 0,
      analysisMissing: analysisBlocks.length === 0,
      counts: {
        stem: countImgs(stemBlocks),
        answer: countImgs(answerBlocks),
        analysis: countImgs(analysisBlocks),
        total: countImgs(stemBlocks) + countImgs(answerBlocks) + countImgs(analysisBlocks),
      },
    });
  }

  const stem = stemPreamble.reduce((a, b) => a + countImgs([b]), 0) + subQuestions.reduce((a, s) => a + s.counts.stem, 0);
  const answer = subQuestions.reduce((a, s) => a + s.counts.answer, 0);
  const analysis = subQuestions.reduce((a, s) => a + s.counts.analysis, 0);
  const counts = { stem, options: 0, answer, analysis, total: stem + answer + analysis };
  const legacyCounts = countsOfLegacy(orig);
  if (JSON.stringify(counts) !== JSON.stringify(legacyCounts)) {
    throw new Error(`Q${n} counts mismatch legacy=${JSON.stringify(legacyCounts)} computed=${JSON.stringify(counts)}`);
  }

  const answerItems = subQuestions.filter((s) => s.answerBlocks.length).map((s) => s.no);
  const analysisItems = subQuestions.filter((s) => s.analysisBlocks.length).map((s) => s.no);
  const missingAnalysisItems = subQuestions.filter((s) => !s.analysisBlocks.length).map((s) => s.no);
  if (Array.isArray(orig.answerItems) && JSON.stringify(orig.answerItems) !== JSON.stringify(answerItems)) {
    throw new Error(`Q${n} answerItems mismatch`);
  }
  if (Array.isArray(orig.analysisItems) && JSON.stringify(orig.analysisItems) !== JSON.stringify(analysisItems)) {
    throw new Error(`Q${n} analysisItems mismatch`);
  }
  if (Array.isArray(orig.missingAnalysisItems) && JSON.stringify(orig.missingAnalysisItems) !== JSON.stringify(missingAnalysisItems)) {
    throw new Error(`Q${n} missingAnalysisItems mismatch`);
  }

  const origStemAll = n === 19
    ? [...(orig.stemBlocks || []), ...orig.subQuestions.flatMap((s) => s.blocks || [])]
    : (orig.stemBlocks || []);
  if (!sameTokens(origStemAll, [...stemPreamble, ...subQuestions.flatMap((s) => [{ type: 'text', text: s.label }, ...s.stemBlocks])])) throw new Error(`Q${n} stem equivalence fail`);
  if (!sameTokens(orig.answerBlocks || [], subQuestions.flatMap((s) => (s.answerBlocks.length ? [{ type: 'text', text: s.label }, ...s.answerBlocks] : [])))) throw new Error(`Q${n} answer equivalence fail`);
  if (!sameTokens(orig.analysisBlocks || [], subQuestions.flatMap((s) => (s.analysisBlocks.length ? [{ type: 'text', text: s.label }, ...s.analysisBlocks] : [])))) throw new Error(`Q${n} analysis equivalence fail`);

  const q = {
    question: n,
    type: orig.type,
    score: orig.score,
    stemBlocks: stemPreamble,
    options: null,
    subQuestions,
    answer: orig.answer,
    selectedChoice: null,
    answerKind: orig.answerKind || 'reference-answer',
    answerBlocks: [],
    analysisBlocks: [],
    answerItems,
    analysisItems,
    missingAnalysisItems,
    analysisGapNote: orig.analysisGapNote || null,
    counts,
    sourceRefs: clone(orig.sourceRefs),
    sourceDefects: clone(orig.sourceDefects || []),
    needsHumanReview: clone(orig.needsHumanReview || []),
  };
  return q;
}

const questions = v36.questions.map(buildUniformQuestion);
if (questions.map((q) => q.question).join(',') !== Array.from({ length: 19 }, (_, i) => i + 1).join(',')) throw new Error('question order mismatch');
for (const q of questions) {
  const keys = Object.keys(q);
  if (JSON.stringify(keys) !== JSON.stringify(UNIFIED_KEYS)) throw new Error(`Q${q.question} keys not uniform: ${keys.join(',')}`);
  for (const s of q.subQuestions) {
    const skeys = Object.keys(s);
    if (JSON.stringify(skeys) !== JSON.stringify(SUBQ_KEYS)) throw new Error(`Q${q.question} subQ${s.no} keys not uniform: ${skeys.join(',')}`);
  }
  if ('subquestions' in q) throw new Error(`Q${q.question} legacy subquestions still present`);
}

const subQCountsByQ = Object.fromEntries(questions.filter((q) => q.subQuestions.length).map((q) => [`Q${q.question}`, q.subQuestions.length]));
const subQuestionsTotal = questions.reduce((a, q) => a + q.subQuestions.length, 0);
if (JSON.stringify(subQCountsByQ) !== JSON.stringify({ Q16: 6, Q17: 3, Q18: 4, Q19: 6 }) || subQuestionsTotal !== 19) throw new Error('subQuestions totals mismatch');

let textBlocks = 0;
let labelBlocks = 0;
let textCharsBlocks = 0;
let textLabelChars = 0;
function countText(blocks) {
  for (const b of blocks || []) {
    if (b.type === 'text') { textBlocks++; textCharsBlocks += normText(b.text).length; }
  }
}
for (const q of questions) {
  countText(q.stemBlocks);
  if (q.options && q.options.kind === 'inline-options') for (const it of q.options.items) countText(it.blocks);
  for (const s of q.subQuestions) { labelBlocks++; textLabelChars += normText(s.label).length; countText(s.stemBlocks); countText(s.answerBlocks); countText(s.analysisBlocks); }
  countText(q.answerBlocks);
  countText(q.analysisBlocks);
}
const textChars = textCharsBlocks + textLabelChars;
if (labelBlocks !== subQuestionsTotal) throw new Error('label count mismatch');

const legacyTextBlocks = v36.stats.textBlocks;
const legacyTextChars = v36.stats.textChars;
if (legacyTextBlocks !== 482 || legacyTextChars !== EXPECTED_TEXT_CHARS) throw new Error('v36 text stats baseline unexpected');

const imageInventory = clone(v36.imageInventory);
if (imageInventory.length !== EXPECTED_IMAGES) throw new Error('inventory length mismatch');
const invFiles = imageInventory.map((x) => x.file);
if (new Set(invFiles).size !== EXPECTED_IMAGES) throw new Error('inventory duplicate');
for (let n = 1; n <= 325; n++) {
  const expected = String(n).padStart(3, '0') + ((n === 292 || n === 321) ? '.gif' : '.jpg');
  if (invFiles[n - 1] !== expected) throw new Error(`inventory order mismatch ${n}: ${invFiles[n - 1]}`);
}
let imageBytes = 0;
let jpgImages = 0;
let gifImages = 0;
for (const inv of imageInventory) {
  const srcBuf = fs.readFileSync(path.join(SRC_IMG_DIR, inv.file));
  if (sha256(srcBuf) !== inv.sha256 || srcBuf.length !== inv.bytes) throw new Error('source image mismatch ' + inv.file);
  const sz = imageSize(srcBuf, inv.file);
  if (sz.width !== inv.width || sz.height !== inv.height) throw new Error('source image dims mismatch ' + inv.file);
  imageBytes += inv.bytes;
  if (/\.gif$/i.test(inv.file)) gifImages++; else jpgImages++;
}
if (imageBytes !== EXPECTED_IMAGE_BYTES || jpgImages !== 323 || gifImages !== 2) throw new Error(`image bytes/format mismatch ${imageBytes}/${jpgImages}/${gifImages}`);

function collectImageRefs(q) {
  const out = [];
  const scan = (blocks, where) => { for (const b of blocks || []) if (b.type === 'image') out.push({ file: b.file, where }); };
  scan(q.stemBlocks, 'stem');
  if (q.options && q.options.kind === 'image-table') out.push({ file: q.options.image, where: 'options' });
  if (q.options && q.options.kind === 'inline-options') for (const it of q.options.items) scan(it.blocks, `options-${it.label}`);
  for (const s of q.subQuestions) { scan(s.stemBlocks, `subq-${s.no}-stem`); scan(s.answerBlocks, `subq-${s.no}-answer`); scan(s.analysisBlocks, `subq-${s.no}-analysis`); }
  scan(q.answerBlocks, 'answer');
  scan(q.analysisBlocks, 'analysis');
  return out;
}
const refs = [];
for (const q of questions) for (const r of collectImageRefs(q)) refs.push({ ...r, question: q.question });
const refFiles = refs.map((r) => r.file);
if (refs.length !== EXPECTED_IMAGES || new Set(refFiles).size !== EXPECTED_IMAGES) throw new Error(`image refs mismatch total=${refs.length} unique=${new Set(refFiles).size}`);
const refSorted = [...refFiles].sort();
if (JSON.stringify(refSorted) !== JSON.stringify(invFiles)) throw new Error('image refs != inventory files');
const refByFile = new Map(refs.map((r) => [r.file, r]));
for (const inv of imageInventory) {
  const r = refByFile.get(inv.file);
  if (!r || r.question !== inv.question) throw new Error(`image ref question mismatch ${inv.file}`);
}

let qDefects = 0;
const qDefectIds = new Set();
for (const q of questions) for (const d of (q.sourceDefects || [])) { qDefects++; if (qDefectIds.has(d.id)) throw new Error('duplicate defect id ' + d.id); qDefectIds.add(d.id); }
if (qDefects !== EXPECTED_QDEFECTS) throw new Error('qDefects mismatch ' + qDefects);
if ((v36.sourceDefects || []).length !== 1) throw new Error('paper defects mismatch');
if (qDefectIds.has(v36.sourceDefects[0].id)) throw new Error('defect id collision');
const reviewEntries = [];
let reviewSingles = 0;
let reviewGroups = 0;
let reviewGroupFiles = 0;
const reviewedFiles = new Set();
for (const q of questions) {
  for (const r of (q.needsHumanReview || [])) {
    reviewEntries.push(r);
    if (r.file) { reviewSingles++; reviewedFiles.add(r.file); }
    else { reviewGroups++; reviewGroupFiles += (r.files || []).length; for (const f of (r.files || [])) reviewedFiles.add(f); }
  }
}
const uncovered = invFiles.filter((f) => !reviewedFiles.has(f));
if (reviewEntries.length !== EXPECTED_REVIEW_ENTRIES || reviewedFiles.size !== EXPECTED_REVIEW_COVERED || uncovered.length !== 8) {
  throw new Error(`review stats mismatch entries=${reviewEntries.length} covered=${reviewedFiles.size} uncovered=${uncovered.length}`);
}
const choices = questions.filter((q) => q.options);
const frees = questions.filter((q) => !q.options);
const answersSeq = choices.map((q) => q.answer);
if (JSON.stringify(answersSeq) !== JSON.stringify(EXPECTED_ANSWERS)) throw new Error('answer sequence mismatch');
const roleCounts = {};
for (const inv of imageInventory) roleCounts[inv.role] = (roleCounts[inv.role] || 0) + 1;

const data = {
  schema: 'p209/question-sample/v2-candidate',
  version: 'v2-candidate-1',
  status: 'candidate-not-formal',
  generatedAt: GEN_DATE,
  title: 'P-209 v37 · 2024 湖北化学 HB-016 · 小问 schema 统一候选（19 题 325 图）',
  basedOn: {
    sampleDir: 'v36-化学2024整卷合并',
    dataFile: 'v36-化学2024整卷合并/data/question-sample-v1.json',
    schema: v36.schema,
    version: v36.version,
    bytes: EXPECTED_V36_BYTES,
    sha256: EXPECTED_V36_SHA,
  },
  paper: clone(v36.paper),
  source: {
    ...clone(v36.source),
    policy: '以 v36 整卷合并小样（只读、冻结哈希）为输入，仅做小问结构统一为对象数组的候选转换；原题文字、图片、答案、解析、缺陷与复核标记不改写、不补写；转换前后逐题按字段做文字/图片等价校验。本目录为候选，不替换 v36，不进入正式三源或正式 schema。',
  },
  mergeSources: clone(v36.mergeSources),
  paperSections: clone(v36.paperSections),
  schemaSpec: {
    id: 'p209/question-sample/v2-candidate',
    status: 'candidate-not-formal',
    unifiedQuestionKeys: UNIFIED_KEYS,
    subQuestionKeys: SUBQ_KEYS,
    rules: [
      '19 个题目对象使用完全相同的 19 个顶层字段。',
      'subQuestions 恒为对象数组：Q1—Q15 为 []；Q16—Q19 按小问编号 1..N 给出对象。',
      '每个小问对象含 no / label / stemBlocks / answerBlocks / analysisBlocks / answerMissing / analysisMissing / counts；label 单独存放，原正文中的（n）标号不丢失。',
      '简答题的题面小问、参考答案、解析均进入 subQuestions[]；顶层 stemBlocks 只保留共享引导题干；顶层 answerBlocks / analysisBlocks 置空。',
      '单选题保持顶层 stemBlocks / options / answerBlocks / analysisBlocks；answerKind 统一 single-choice；简答题统一 reference-answer。',
      '缺解析小问不补写内容：analysisBlocks 为 []、analysisMissing 为 true，顶层 missingAnalysisItems 列出编号，原 analysisGapNote 原样保留。',
      'counts 统一按题面 / 选项 / 答案 / 解析四类图数计算；answerItems / analysisItems 列出有答案 / 解析的小问编号。',
    ],
  },
  stats: {
    questions: 19,
    images: 325,
    imageBytes,
    jpgImages,
    gifImages,
    subQuestionsTotal,
    questionsWithSubQuestions: Object.keys(subQCountsByQ).length,
    subQuestionsByQuestion: subQCountsByQ,
    textBlocks,
    textLabels: labelBlocks,
    textCharsBlocks,
    textLabelChars,
    textChars,
    legacyV36TextBlocks: legacyTextBlocks,
    legacyV36TextChars: legacyTextChars,
    textCharsDeltaFromLegacy: textChars - legacyTextChars,
    textCharsNote: 'v36 的 8,383 字按每个字段内的（n）标号各计一次；统一 schema 后每个小问只存一个 label，答案/解析字段复用同一 label，不再重复计数，且剥离标号时的首尾空白按 normText 裁剪，故合计数小于 8,383；逐字段 token 等价由构建断言保证，未删减任何题面/答案/解析文字。',
    sourceDefectsTotal: 93,
    sourceDefectsPaperLevel: 1,
    sourceDefectsQuestionLevel: qDefects,
    needsHumanReviewEntries: reviewEntries.length,
    needsHumanReviewSingles: reviewSingles,
    needsHumanReviewGroups: reviewGroups,
    needsHumanReviewGroupFiles: reviewGroupFiles,
    needsHumanReviewCoveredImages: reviewedFiles.size,
    needsHumanReviewUncoveredImages: uncovered,
    roleCounts,
  },
  sourceDefects: clone(v36.sourceDefects),
  imageInventory,
  questions,
  migrationNotes: [
    { id: 'V2-MN-01', kind: 'schema', text: '输入 v36 的 `p209/question-sample/v1`（v1-fullpaper）冻结 data sha256 `97d5d2b9…c75187b`；输出候选 schema `p209/question-sample/v2-candidate`（v2-candidate-1），只改结构不改题目内容。' },
    { id: 'V2-MN-02', kind: 'subquestion-unify', text: 'Q16—Q18 的 `subquestions` 标签数组与扁平 stemBlocks/answerBlocks/analysisBlocks，以及 Q19 的 `subQuestions: [{no, blocks}]`，统一为 `subQuestions: [{no, label, stemBlocks, answerBlocks, analysisBlocks, answerMissing, analysisMissing, counts}]`；19 个小问对象（6/3/4/6）逐项对齐。' },
    { id: 'V2-MN-03', kind: 'label-separation', text: '原位正文里的（n）标号从文本块剥离到 `label` 字段；构建时按字段重建并做 token 等价校验（文字拼接与图片顺序完全一致），不删除原标号文字。' },
    { id: 'V2-MN-04', kind: 'top-level-answer', text: 'Q16—Q19 顶层 `answerBlocks` / `analysisBlocks` 统一为 []，参考答案与解析全部进入各小问对象；Q1—Q15 顶层结构不变。Q19 原缺 `answerKind` / `counts`，候选统一补为 `reference-answer` 与计算 counts（只补元数据，不改答案内容）。' },
    { id: 'V2-MN-05', kind: 'missing-analysis', text: 'Q18 原 `analysisGapNote` 声明缺（3）解析、无 `missingAnalysisItems` 字段，候选保留原 gapNote 并统一登记 `missingAnalysisItems:[3]`；Q19 保留 `missingAnalysisItems:[1,4]`；缺解析小问 analysisBlocks 为 []，不臆补。' },
    { id: 'V2-MN-06', kind: 'preserve', text: '19 题图片引用 325 张、imageInventory 325 条、93 条源缺陷（1 卷级 + 92 题目级）、47 项待人工复核（覆盖 317/325，未列 8 张）、15 个单选答案、2 条 paperSections 与 5 个 mergeSources 全部保留；本候选不自动升正式 schema。' },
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

const ROLE_CN = {
  'options-table': '选项表', 'analysis-reaction': '解析反应式', 'stem-route-map': '合成路线图',
  'subquestion-example': '题干已知（小问）', 'subquestion-structure': '题干结构（小问）', 'subquestion-formula': '题干分子式（小问）',
  'answer-equation': '答案方程式', 'answer-structure': '答案结构', 'answer-formula': '答案公式/符号片段', 'answer-orbital': '答案轨道表示式',
  'analysis-structure': '解析结构', 'analysis-pathway': '解析流程', 'analysis-formula': '解析公式/符号片段', 'analysis-figure': '解析图/模型/标注图',
  'analysis-orbital': '解析轨道表示式', 'analysis-equation': '解析方程式', 'stem-figure': '题面图/表/装置/结构', 'stem-formula': '题面公式/符号片段',
  'option-figure': '选项示意图/结构图', 'option-formula': '选项公式/符号片段', 'option-equation': '选项方程式',
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const invByFile = new Map(imageInventory.map((x) => [x.file, x]));

function renderBlocks(blocks) {
  return (blocks || []).map((b) => {
    if (b.type === 'text') return `<p class="txt">${esc(b.text)}</p>`;
    const inv = invByFile.get(b.file) || b;
    return `<figure class="fig"><img src="assets/${b.file}" width="${inv.width}" height="${inv.height}" alt="${esc(inv.alt)}"><figcaption>${b.file} · ${inv.width}×${inv.height} · ${esc(ROLE_CN[inv.role] || inv.role)}</figcaption></figure>`;
  }).join('\n');
}
function renderOptions(q) {
  if (!q.options) return '';
  if (q.options.kind === 'image-table') {
    const o = q.options;
    return `<div class="options"><div class="olabel">选项（image-table：${esc(o.image)}，据图面显示；源文占位噪声 ${esc(o.placeholderNoise || '')} 不显示）</div><figure class="fig"><img src="assets/${o.image}" width="${o.width}" height="${o.height}" alt="${esc(o.alt)}"><figcaption>${o.image} · ${o.width}×${o.height} · ${esc(ROLE_CN[o.role] || o.role)}</figcaption></figure></div>`;
  }
  const parts = [`<div class="options"><div class="olabel">选项（inline-options：A/B/C/D 行内${q.counts.options ? '图文' : '文字'}）</div>`];
  for (const it of q.options.items) parts.push(`<div class="opt" data-opt="${esc(it.label)}" aria-label="选项 ${esc(it.label)}">\n${renderBlocks(it.blocks)}\n</div>`);
  parts.push('</div>');
  return parts.join('\n');
}
function renderSubqStem(q) {
  if (!q.subQuestions.length) return '';
  const parts = [`<div class="subqs"><div class="olabel">小问（${q.subQuestions.length} · 统一对象结构）</div>`];
  for (const s of q.subQuestions) {
    parts.push(`<div class="subq" data-no="${s.no}" data-label="${esc(s.label)}"><div class="subq-label">${esc(s.label)}</div>\n${renderBlocks(s.stemBlocks)}\n</div>`);
  }
  parts.push('</div>');
  return parts.join('\n');
}
function renderSolution(q) {
  const parts = ['<section class="solution" aria-label="答案与解析">'];
  if (q.options) {
    parts.push('<h3>答案</h3>');
    parts.push(`<p class="ansline">正确答案 <b>${esc(q.answer)}</b>（解析末「故选${esc(q.selectedChoice)}」）</p>`);
    const onlyLetter = (q.answerBlocks || []).length === 1 && q.answerBlocks[0].type === 'text' && q.answerBlocks[0].text === q.answer;
    if (!onlyLetter) parts.push(renderBlocks(q.answerBlocks || []));
    parts.push('<h3>解析</h3>');
    parts.push(renderBlocks(q.analysisBlocks || []));
  } else {
    parts.push('<h3>参考答案（按小问对象）</h3>');
    parts.push('<div class="subsolutions">');
    for (const s of q.subQuestions) {
      parts.push(`<div class="subsolution" data-no="${s.no}" data-kind="answer"><div class="subq-label">${esc(s.label)}</div>${s.answerBlocks.length ? renderBlocks(s.answerBlocks) : `<p class="gapnote">源答案缺（${s.no}）；未臆补。</p>`}</div>`);
    }
    parts.push('</div>');
    parts.push('<h3>解析（按小问对象）</h3>');
    parts.push('<div class="subsolutions">');
    for (const s of q.subQuestions) {
      parts.push(`<div class="subsolution" data-no="${s.no}" data-kind="analysis"><div class="subq-label">${esc(s.label)}</div>${s.analysisBlocks.length ? renderBlocks(s.analysisBlocks) : `<p class="gapnote subq-gap">源解析缺（${s.no}）；未臆补。</p>`}</div>`);
    }
    parts.push('</div>');
    if (q.analysisGapNote) parts.push(`<p class="gapnote">${esc(q.analysisGapNote)}</p>`);
    else if (q.missingAnalysisItems.length) {
      const miss = q.missingAnalysisItems.map((n) => `（${n}）`).join('');
      parts.push(`<p class="gapnote">源解析缺${miss}的解析；此处只显示源文已有解析，未臆补。</p>`);
    }
  }
  parts.push('</section>');
  return parts.join('\n');
}
function renderQuestion(q) {
  const parts = [];
  parts.push(`<article class="card" id="q${q.question}" data-q="q${q.question}" data-subq-count="${q.subQuestions.length}">`);
  parts.push(`<div class="qhd"><span class="no">Q${q.question}</span><span class="meta">${esc(q.type)} · ${q.score} 分</span><span class="cnt">${q.counts.total} 图（题面 ${q.counts.stem} · 选项 ${q.counts.options} · 答案 ${q.counts.answer} · 解析 ${q.counts.analysis}）</span><span class="anchor">schema v2 候选 · MD L${q.sourceRefs.mdStartLine}–L${q.sourceRefs.mdEndLine}</span></div>`);
  parts.push(`<div class="stem" aria-label="题面">\n${renderBlocks(q.stemBlocks || [])}\n</div>`);
  if (q.options) parts.push(renderOptions(q));
  if (q.subQuestions.length) parts.push(renderSubqStem(q));
  parts.push(renderSolution(q));
  const revList = (q.needsHumanReview || []).map((r) => r.file
    ? `<li>${esc(r.file)} · ${esc(r.kind)} · ${esc(r.reason)}</li>`
    : `<li>批量 ${r.count} 张（${esc((r.files || [])[0])}—${esc((r.files || [])[(r.files || []).length - 1])}） · ${esc(r.kind)} · ${esc(r.reason)}</li>`).join('');
  parts.push(`<details class="src"><summary>源台账：v36 合并小样 · 图 ${q.sourceRefs.images.length} / 源缺陷 ${(q.sourceDefects || []).length} / 待人工复核 ${(q.needsHumanReview || []).length} 项 / 小问 ${q.subQuestions.length}</summary><ul class="anchors">${q.sourceRefs.images.map((i) => `<li>${esc(i.file)} · L${i.line} · ${esc(i.section)}${i.option ? ' ' + esc(i.option) : ''}${i.item ? ' · 第' + i.item + '小问' : ''}</li>`).join('')}</ul><ul class="defects">${(q.sourceDefects || []).map((d) => `<li><b>${esc(d.id)}</b> · ${esc(d.kind)} · ${esc(d.text)}</li>`).join('')}</ul><ul class="reviews">${revList}</ul></details>`);
  parts.push('</article>');
  return parts.join('\n');
}

const mainParts = [];
for (const q of questions) {
  const sec = data.paperSections.find((s) => s.beforeQuestion === q.question);
  if (sec) mainParts.push(`<div class="sectionhead" id="${sec.id}" data-before="q${q.question}"><b>${esc(sec.title)}</b><span>${esc(sec.text)}</span></div>`);
  mainParts.push(renderQuestion(q));
}

const css = `
:root{--bg:#0a0f1c;--panel:#101828;--line:#22304a;--txt:#e6edf7;--dim:#8ea3c0;--acc:#4cc9f0;--ok:#5eead4;--warn:#f6c453;--radius:16px;}
*{box-sizing:border-box;}
body{margin:0;background:radial-gradient(1200px 600px at 20% -10%,#16233d 0%,var(--bg) 60%);color:var(--txt);font:16px/1.75 "Noto Sans SC","Microsoft YaHei","PingFang SC",system-ui,sans-serif;padding:28px 18px 60px;}
.wrap{max-width:1040px;margin:0 auto;}
.top{border:1px solid var(--line);background:linear-gradient(180deg,#111c31,#0d1526);border-radius:var(--radius);padding:22px 24px 18px;}
.kicker{margin:0;color:var(--ok);letter-spacing:.14em;font-size:12px;}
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
.subq-label{color:var(--acc);font-weight:700;font-size:14px;margin:2px 0;}
.solution{margin-top:18px;border-top:1px solid var(--line);padding-top:12px;}
.solution h3{margin:14px 0 4px;font-size:15px;color:var(--ok);letter-spacing:.06em;}
.answers-hidden .solution{display:none;}
.ansline{margin:6px 0 10px;}
.subsolutions{border-left:2px solid #1b2942;padding-left:14px;}
.subsolution{padding:4px 0;border-bottom:1px dashed #1b2942;}
.subsolution:last-child{border-bottom:0;}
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
<title>P-209 · 2024 湖北化学 HB-016 · 小问 schema 统一候选（19 题 325 图）</title>
<style>${css}</style>
</head>
<body class="answers-hidden">
<div class="wrap">
<header class="top">
  <p class="kicker">P-209 · v37 隔离试跑 · schema 统一候选（不替换 v36，不升正式）</p>
  <h1>2024 湖北化学 HB-016 · 小问 schema 统一候选（19 题 · 325 图）</h1>
  <p class="sub">15 道单选题（每题 3 分，共 45 分）+ 4 道简答题（Q16 13 / Q17 14 / Q18 14 / Q19 14，共 55 分）· 全卷 100 分 · 输入 v36 整卷合并小样（只读冻结）· schema p209/question-sample/v2-candidate</p>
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
  <p class="note">口径：本页由 v37 统一小问 schema 数据渲染，19 题全部为相同顶层字段；Q16—Q19 共 19 个小问对象（6/3/4/6），小问的题面、参考答案、解析分置于各小问对象；Q18 解析缺（3）、Q19 解析缺（1）（4）保留缺口提示；图 325 张、源缺陷 93 条、复核 47 项（覆盖 317/325，未列 8 张沿用原标记）原样保留；答案与解析默认隐藏，简答题按参考答案显示、本页不判分。</p>
  <details class="src"><summary>卷级源缺陷（1）/ 迁移说明（6）/ schema 规则（7）/ 来源（5）</summary>
    <ul class="defects"><li><b>${esc(data.sourceDefects[0].id)}</b> · ${esc(data.sourceDefects[0].kind)} · ${esc(data.sourceDefects[0].text)}</li></ul>
    <ul class="reviews">${data.migrationNotes.map((n) => `<li><b>${esc(n.id)}</b> · ${esc(n.kind)} · ${esc(n.text)}</li>`).join('')}</ul>
    <ul class="anchors">${data.schemaSpec.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    <ul class="anchors">${data.mergeSources.map((s) => `<li>${esc(s.sampleDir)} · Q${s.questions.join('/Q')} · ${s.images} 图 · data ${s.dataBytes} B sha256 ${esc(s.dataSha256.slice(0, 16))}…</li>`).join('')}</ul>
  </details>
</header>
<main>
${mainParts.join('\n')}
</main>
<footer>数据：data/question-sample-v2.json（候选 schema p209/question-sample/v2-candidate · v2-candidate-1）· 图片：assets/ 325 张原图原样拷贝（706,475 B）· 输入：v36 整卷合并小样（sha256 ${EXPECTED_V36_SHA.slice(0, 16)}…）· 本页离线自包含、不加载外部资源</footer>
</div>
<script>${js}</script>
</body>
</html>
`;
fs.writeFileSync(OUT_HTML, html, 'utf8');

const h = (p) => sha256(fs.readFileSync(p)).slice(0, 16);
console.log('P209_HB016_SCHEMA_UNIFY_BUILD OK');
console.log('data   ', OUT_DATA, h(OUT_DATA), 'questions', questions.length, 'images', imageInventory.length, 'assetsCopied', copied);
console.log('html   ', OUT_HTML, h(OUT_HTML));
console.log('schema ', data.schema, data.version, 'subQuestions', subQuestionsTotal, JSON.stringify(subQCountsByQ));
console.log('stats  ', JSON.stringify({ textBlocks, textLabels: labelBlocks, textCharsBlocks, textLabelChars, textChars, legacyV36TextBlocks: legacyTextBlocks, legacyV36TextChars: legacyTextChars, defects: 93, reviewEntries: reviewEntries.length, reviewCovered: reviewedFiles.size, uncovered: uncovered.length }));
