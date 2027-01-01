import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE = path.resolve(HERE, '..');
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
if (!fs.existsSync(SRC_IMG_DIR)) throw new Error('source image dir missing: ' + SRC_IMG_DIR);

const SPLIT = /(\d{1,2})题型：(单选题|简答题)\|分值:\s*(\d+)分/g;
const IMG_TOKEN = /!\[图\]\(([^)]+)\)/g;
const FORMULA_ALT = '公式/符号片段（源图，未转写）';

const IMG_META = {
  '166.jpg': {
    role: 'stem-figure',
    review: 'figure',
    alt: '据图面：纳米“分子客车”结构示意图（上下两层平行的环状分子骨架，顶部标注横向尺寸 2.2 nm，左侧标注层间距 0.7 nm，右端标注 4+ 电荷）；未逐原子转写',
  },
  '167.jpg': {
    role: 'stem-figure',
    review: 'figure',
    alt: '据图面：三种芳烃与“分子客车”的结合常数表（表头：芳烃、结构、结合常数；列为芘 385、并四苯 3764、蔻 176000，各配稠环芳烃结构简图）；数值按图面读取，结构未逐原子转写',
  },
  '169.jpg': {
    role: 'stem-figure',
    review: 'figure',
    alt: '据图面：从铝硅酸盐提取铍的工艺流程图（Be₃Al₂(SiO₃)₆ → 热熔冷却 → 玻璃态 → 稀硫酸酸浸过滤 → 滤液1 → 含HA的煤油萃取分液 → 有机相 → 过量NaOH反萃取分液 → 水相2 → 加热过滤 → Be(OH)₂ → … → Be；分支标注：滤渣、水相1、含NaA的煤油、滤液2）；未逐字转写',
  },
  '182.jpg': {
    role: 'answer-orbital',
    review: 'orbital-diagram',
    alt: '据图面：1s 轨道表示式（方框内一对自旋相反的箭头 ↑↓，框下标注 1s）',
  },
  '187.jpg': {
    role: 'analysis-orbital',
    review: 'orbital-diagram',
    alt: '据图面：1s 轨道表示式（方框内一对自旋相反的箭头 ↑↓，框下标注 1s）',
  },
};

const SECTION_DEFAULT_ROLE = { stem: 'stem-formula', options: 'option-formula', answer: 'answer-formula', analysis: 'analysis-formula' };
const ROLE_DEFS = {
  'stem-figure': '题面：图/表/流程图（据图面描述）',
  'stem-formula': '题面：公式/符号片段（源图，未转写）',
  'option-formula': '选项：公式/符号片段（源图，未转写）',
  'answer-formula': '答案：公式/符号片段（源图，未转写）',
  'answer-orbital': '答案：轨道表示式（据图面描述）',
  'analysis-formula': '解析：公式/符号片段（源图，未转写）',
  'analysis-orbital': '解析：轨道表示式（据图面描述）',
};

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

const md = fs.readFileSync(SRC_MD, 'utf8');

function lineOf(absIndex) {
  let n = 1;
  for (let i = 0; i < absIndex && i < md.length; i++) if (md.charCodeAt(i) === 10) n++;
  return n;
}

const marks = [...md.matchAll(SPLIT)].map((m) => ({ no: Number(m[1]), type: m[2], score: Number(m[3]), start: m.index, end: m.index + m[0].length }));
const blocks = marks.map((m, i) => ({ ...m, blockStart: m.end, blockEnd: i + 1 < marks.length ? marks[i + 1].start : md.length }));

const WANT = [15, 16];
const inventory = [];

function splitParas(raw, absBase) {
  const out = [];
  const re = /\r?\n[ \t]*\r?\n/g;
  let last = 0;
  const push = (a, b) => {
    const chunk = raw.slice(a, b);
    const trimmed = chunk.replace(/^\s+|\s+$/g, '');
    if (!trimmed) return;
    const lead = chunk.length - chunk.replace(/^\s+/, '').length;
    out.push({ text: trimmed, abs: absBase + a + lead });
  };
  let m;
  while ((m = re.exec(raw)) !== null) { push(last, m.index); last = m.index + m[0].length; }
  push(last, raw.length);
  return out;
}

function tokenize(para, questionNo, section, optionLabel) {
  const out = [];
  const emitText = (seg, absStart) => {
    const parts = seg.split(/(\r?\n)/);
    let off = absStart;
    for (let i = 0; i < parts.length; i += 2) {
      const ln = parts[i];
      const sep = parts[i + 1] || '';
      const t = ln.replace(/^[ \t]+|[ \t]+$/g, '');
      if (t) {
        const lead = ln.length - ln.replace(/^[ \t]+/, '').length;
        out.push({ type: 'text', text: t, srcLine: lineOf(off + lead) });
      }
      off += ln.length + sep.length;
    }
  };
  let last = 0;
  let m;
  IMG_TOKEN.lastIndex = 0;
  while ((m = IMG_TOKEN.exec(para.text)) !== null) {
    emitText(para.text.slice(last, m.index), para.abs + last);
    const file = path.basename(m[1]);
    const buf = fs.readFileSync(path.join(SRC_IMG_DIR, file));
    const sz = imageSize(buf, file);
    const meta = IMG_META[file] || { role: SECTION_DEFAULT_ROLE[section], alt: FORMULA_ALT };
    const block = { type: 'image', file, width: sz.width, height: sz.height, alt: meta.alt, role: meta.role, srcLine: lineOf(para.abs + m.index) };
    out.push(block);
    inventory.push({
      question: questionNo,
      file,
      width: sz.width,
      height: sz.height,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex'),
      role: meta.role,
      section,
      ...(optionLabel ? { option: optionLabel } : {}),
      srcLine: block.srcLine,
      alt: meta.alt,
    });
    last = m.index + m[0].length;
  }
  emitText(para.text.slice(last), para.abs + last);
  return out;
}

function tokenizeRegion(raw, absBase, questionNo, section, optionLabel) {
  return splitParas(raw, absBase).flatMap((p) => tokenize(p, questionNo, section, optionLabel));
}

function parseQuestion(no) {
  const blk = blocks.find((b) => b.no === no);
  if (!blk) throw new Error('question not found: ' + no);
  const raw = md.slice(blk.blockStart, blk.blockEnd);
  const base = blk.blockStart;
  const ansAt = raw.indexOf('正确答案');
  const anaAt = raw.indexOf('解析', ansAt + 4);
  if (ansAt < 0 || anaAt < 0) throw new Error('markers not found Q' + no);
  const stemRaw = raw.slice(0, ansAt);
  const ansRaw = raw.slice(ansAt + 4, anaAt);
  const anaRaw = raw.slice(anaAt + 2);
  return {
    blk, raw, stemRaw, ansRaw, anaRaw,
    stemAbs: base,
    ansAbs: base + ansAt + 4,
    anaAbs: base + anaAt + 2,
    ansMarkAbs: base + ansAt,
    anaMarkAbs: base + anaAt,
  };
}

function defectId(no, i) { return `Q${no}-D${i}`; }

function subquestionLabels(stemBlocks) {
  const labels = [];
  for (const b of stemBlocks) {
    if (b.type !== 'text') continue;
    const m = /^（(\d+)）/.exec(b.text);
    if (m && !labels.includes(`（${m[1]}）`)) labels.push(`（${m[1]}）`);
  }
  return labels;
}

function reviewEntries(no, refImages) {
  const allFiles = refImages.map((x) => x.file);
  const special = allFiles.filter((f) => IMG_META[f] && IMG_META[f].review);
  const singles = special.map((f) => ({
    file: f,
    kind: IMG_META[f].review,
    reason: IMG_META[f].review === 'orbital-diagram'
      ? '轨道表示式：alt 为「据图面」描述，未逐笔转写，需人工复核。'
      : '图/表/流程图：alt 为「据图面」描述，未逐字转写，需人工复核。',
  }));
  const groupFiles = allFiles.filter((f) => !(IMG_META[f] && IMG_META[f].review));
  const group = groupFiles.length ? [{
    file: null,
    files: groupFiles,
    count: groupFiles.length,
    kind: 'formula-fragments',
    reason: `公式/符号片段未逐张转写：本题 ${groupFiles.length} 张公式/方程式/符号片段未做文字转写，alt 统一为「${FORMULA_ALT}」，未逐张目视核对。`,
  }] : [];
  return [...singles, ...group];
}

const LABELS = ['A', 'B', 'C', 'D'];
function findOptionStarts(stemRaw) {
  const masked = stemRaw.replace(/!\[图\]\([^)]+\)/g, (m0) => '\u0001'.repeat(m0.length));
  const starts = [];
  let from = 0;
  for (const L of LABELS) {
    let found = -1;
    for (let i = from; i < masked.length; i++) {
      if (masked[i] !== L) continue;
      const prev = i === 0 ? ' ' : masked[i - 1];
      const next = i + 1 < masked.length ? masked[i + 1] : '';
      const okPrev = prev === ' ' || prev === '\u0001' || prev === '\n' || prev === '\r';
      const okNext = next === '\u0001' || /[\u4e00-\u9fff]/.test(next);
      if (okPrev && okNext) { found = i; break; }
    }
    if (found < 0) throw new Error('option label not found: ' + L);
    if (starts.length && found <= starts[starts.length - 1]) throw new Error('option label out of order: ' + L);
    starts.push(found);
    from = found + 1;
  }
  return starts;
}

const Q15_DEFECTS = [
  { where: '题号边界', kind: 'boundary-glue', text: '「15题型：单选题|分值: 3分」紧贴 Q14 解析末「…正确故选B 」之后（L85）；「16题型：简答题|分值: 13分」紧贴本节导语「…简答应写出文字说明、证明过程或演算步骤。」之后（L89）；已按切分正则剥离题号标记，未改文字。' },
  { where: '答案/解析标记', kind: 'marker-glue', text: '「…结合正确答案B解析本题通过提供新型有机分子…」中「正确答案」「B」「解析」与前后文连续无分隔（L85）；解析 D 末「…结合，正确故选B简答题（综合题）…」中「故选B」后紧贴「简答题（综合题）」大题导语（L89）；已按标记剥离并单列 paperSections，未改文字。' },
  { where: '选项区', kind: 'inline-options', text: '选项 A–D 同行内联：「…![166]![167]A芳烃与…超分子 B并四苯… C从分子… D芳烃元电子数…」——选项号只有单个字母（无「A.」「A、」），选项之间仅以一个空格分隔，且部分选项末尾有多余空格（L85）；按行内选项 A/B/C/D 拆四项，文字逐字保留。' },
  { where: '选项 D / 解析 D', kind: 'suspect-ocr-residue', text: '选项 D「芳烃元电子数越多越有利于和“分子客车”的结合」中「元电子数」与解析 D「芘、并四苯、蔻中π电子数逐渐增多…芳烃π电子数越多」不一致，「元」疑为「π」的 OCR 误识；按保留源文原则原样保留，待人工复核。' },
  { where: '题干/配图位置', kind: 'figure-position', text: '题干「…下列说法错误的是（ ）」后紧跟图 ![166]（“分子客车”结构示意图）与表 ![167]（结合常数表）两张图，图与图、图与选项 A 之间无标点或换行分隔（L85）；按源顺序归题面区，未拆分。' },
  { where: '解析 A–D 段', kind: 'sentence-punctuation-missing', text: '解析首段「本题通过提供新型有机分子，考查了阅读和获取信息的能力」句末无标点且尾随两空格；解析 A/B/C/D 四段分别以「正确」「错误」「正确」「正确」收尾亦均无句末标点（L85–L89）；原样保留。' },
  { where: '大题导语', kind: 'section-heading-glue', text: '「简答题（综合题）本大题共55分。简答应写出文字说明、证明过程或演算步骤。」是卷面大题导语，却紧贴 Q15 解析 D 末「…正确故选B」之后、位于 Q15 题块源区间内（L89）；已单列 paperSections（Q15 后、Q16 前），不混入 Q15 解析。' },
];

const Q16_DEFECTS = [
  { where: '题号边界', kind: 'boundary-glue', text: '「16题型：简答题|分值: 13分」紧贴 Q15 后的大题导语「…简答应写出文字说明、证明过程或演算步骤。」之后（L89）；「17题型：简答题|分值: 14分」紧贴 Q16 解析（6）末图 ![195] 之后（L125）；已按切分正则剥离题号标记，未改文字。' },
  { where: '答案/解析标记', kind: 'marker-glue', text: '「…其化学式为______________________。正确答案」中「正确答案」紧贴题干（6）末句（L101）；答案（6）「![184]解析」中「解析」紧贴答案图 ![184]（L113）；已按标记剥离，未改文字。' },
  { where: '参考答案（1）（6）', kind: 'answer-image-only', text: '参考答案（1）只有图 ![182]（1s 轨道表示式）、（6）只有图 ![184]（配合物化学式），无文字答案（L103、L113）；源文如此，未臆补文字。' },
  { where: '解析（1）（4）（6）', kind: 'sentence-punctuation-missing', text: '解析（1）「基态![185]电子排布为![186]，由泡利原理得为![187]」以图收尾无句末标点；解析（4）「…可以在反萃取分液步再利用」以「再利用」收尾无标点；解析（6）「…Be与Be之间总共有六个![195]」以图收尾无标点（L115、L121、L125）；原样保留。' },
  { where: '解析（4）（6）', kind: 'suspect-ocr-residue', text: '解析（4）「可以在反萃取分液步再利用」疑脱「骤」字（应为「反萃取分液步骤」）；解析（6）「四面体中心只有一个0」把 O 原子写作数字「0」；源文如此，原样保留，待人工复核。' },
  { where: '题干（4）', kind: 'multi-blank-subquestion', text: '题干（4）在同一小问内并列两个空（「化学方程式______________________。」与「“滤液2”可以进入______步骤再利用。」），答案以「![183]；反萃取分液」对应两空（L97、L109）；原样保留，未拆成两小问。' },
];

function buildChoice15() {
  const P = parseQuestion(15);
  const starts = findOptionStarts(P.stemRaw);
  const stemRaw = P.stemRaw.slice(0, starts[0]);
  const optRaw = [0, 1, 2, 3].map((k) => P.stemRaw.slice(starts[k], k < 3 ? starts[k + 1] : P.stemRaw.length));
  const stemBlocks = tokenizeRegion(stemRaw, P.stemAbs, 15, 'stem');
  const items = optRaw.map((r, k) => ({
    label: LABELS[k],
    blocks: tokenizeRegion(r, P.stemAbs + starts[k], 15, 'options', LABELS[k]),
  }));
  for (const it of items) {
    const first = it.blocks[0];
    if (!first || first.type !== 'text' || !first.text.startsWith(it.label)) throw new Error(`Q15 option ${it.label} does not start with its label`);
  }
  const answerBlocks = tokenizeRegion(P.ansRaw, P.ansAbs, 15, 'answer');
  const answerText = P.ansRaw.trim();
  if (!/^[A-D]$/.test(answerText)) throw new Error('Q15 answer is not a single letter: ' + answerText);
  const SECTION_HEADER = '简答题（综合题）本大题共55分。简答应写出文字说明、证明过程或演算步骤。';
  const secAt = P.anaRaw.indexOf(SECTION_HEADER);
  if (secAt < 0) throw new Error('Q15 section header not found');
  if (P.anaRaw.indexOf(SECTION_HEADER, secAt + SECTION_HEADER.length) >= 0) throw new Error('Q15 section header duplicated');
  const qAnaRaw = P.anaRaw.slice(0, secAt);
  const analysisBlocks = tokenizeRegion(qAnaRaw, P.anaAbs, 15, 'analysis');
  const sel = /故选\s*([A-D])/.exec(qAnaRaw);
  if (!sel) throw new Error('Q15 selectedChoice not found');
  if (sel[1] !== answerText) throw new Error(`Q15 answer ${answerText} != 故选${sel[1]}`);

  const imgCount = (arr) => arr.filter((b) => b.type === 'image').length;
  const counts = {
    stem: imgCount(stemBlocks),
    options: items.reduce((n, it) => n + imgCount(it.blocks), 0),
    answer: imgCount(answerBlocks),
    analysis: imgCount(analysisBlocks),
  };
  counts.total = counts.stem + counts.options + counts.answer + counts.analysis;

  const refImages = [
    ...stemBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'stem' })),
    ...items.flatMap((it) => it.blocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'options', option: it.label }))),
    ...answerBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'answer' })),
    ...analysisBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'analysis' })),
  ];

  return {
    question: 15,
    type: P.blk.type,
    score: P.blk.score,
    stemBlocks,
    options: { kind: 'inline-options', label: 'A–D 行内文字选项（源文单字母后接文字，空格分隔）', items },
    answer: answerText,
    selectedChoice: sel[1],
    answerBlocks,
    analysisBlocks,
    counts,
    sourceRefs: {
      mdStartLine: lineOf(P.stemAbs),
      mdEndLine: lineOf(P.blk.blockEnd - 1),
      mdStartOffset: P.blk.blockStart,
      mdEndOffset: P.blk.blockEnd,
      anchors: {
        stem: { line: lineOf(P.stemAbs), offset: P.stemAbs },
        optionsStart: { line: lineOf(P.stemAbs + starts[0]), offset: P.stemAbs + starts[0] },
        answer: { line: lineOf(P.ansAbs), offset: P.ansAbs },
        analysis: { line: lineOf(P.anaAbs), offset: P.anaAbs },
      },
      images: refImages,
    },
    sourceDefects: Q15_DEFECTS.map((d, i) => ({ id: defectId(15, i + 1), ...d })),
    needsHumanReview: reviewEntries(15, refImages),
  };
}

function buildFree16() {
  const P = parseQuestion(16);
  const stemBlocks = tokenizeRegion(P.stemRaw, P.stemAbs, 16, 'stem');
  const answerBlocks = tokenizeRegion(P.ansRaw, P.ansAbs, 16, 'answer');
  const analysisBlocks = tokenizeRegion(P.anaRaw, P.anaAbs, 16, 'analysis');
  const imgCount = (arr) => arr.filter((b) => b.type === 'image').length;
  const counts = { stem: imgCount(stemBlocks), answer: imgCount(answerBlocks), analysis: imgCount(analysisBlocks) };
  counts.total = counts.stem + counts.answer + counts.analysis;

  const refImages = [
    ...stemBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'stem' })),
    ...answerBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'answer' })),
    ...analysisBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'analysis' })),
  ];
  const labelsFrom = (arr) => {
    const out = [];
    for (const b of arr) {
      if (b.type !== 'text') continue;
      const m = /^（(\d+)）/.exec(b.text);
      if (m && !out.includes(Number(m[1]))) out.push(Number(m[1]));
    }
    return out;
  };
  const subNums = subquestionLabels(stemBlocks).map((s) => Number(s.replace(/[（）]/g, '')));
  const ansNums = labelsFrom(answerBlocks);
  const anaNums = labelsFrom(analysisBlocks);
  const missingAnalysisItems = subNums.filter((n) => !anaNums.includes(n));

  return {
    question: 16,
    type: P.blk.type,
    score: P.blk.score,
    subquestions: subquestionLabels(stemBlocks),
    options: null,
    stemBlocks,
    answer: null,
    answerKind: 'reference-answer',
    answerBlocks,
    analysisBlocks,
    answerItems: ansNums,
    analysisItems: anaNums,
    missingAnalysisItems,
    counts,
    sourceRefs: {
      mdStartLine: lineOf(P.stemAbs),
      mdEndLine: lineOf(P.blk.blockEnd - 1),
      mdStartOffset: P.blk.blockStart,
      mdEndOffset: P.blk.blockEnd,
      anchors: {
        stem: { line: lineOf(P.stemAbs), offset: P.stemAbs },
        answer: { line: lineOf(P.ansAbs), offset: P.ansAbs },
        analysis: { line: lineOf(P.anaAbs), offset: P.anaAbs },
      },
      images: refImages,
    },
    sourceDefects: Q16_DEFECTS.map((d, i) => ({ id: defectId(16, i + 1), ...d })),
    needsHumanReview: reviewEntries(16, refImages),
  };
}

const q15 = buildChoice15();
const q16 = buildFree16();
const questions = [q15, q16];

const P15 = parseQuestion(15);
const SECTION_HEADER = '简答题（综合题）本大题共55分。简答应写出文字说明、证明过程或演算步骤。';
const secAbs = P15.anaAbs + P15.anaRaw.indexOf(SECTION_HEADER);
const PAPER_SECTIONS = [
  { id: 'section-free', title: '简答题（综合题）', text: '本大题共55分。简答应写出文字说明、证明过程或演算步骤。', afterQuestion: 15, beforeQuestion: 16, srcLine: lineOf(secAbs), srcOffset: secAbs },
];

const EXPECTED = Array.from({ length: 30 }, (_, i) => String(166 + i).padStart(3, '0') + '.jpg');
const invFiles = inventory.map((x) => x.file);
if (invFiles.join(',') !== EXPECTED.join(',')) throw new Error('inventory order mismatch: ' + invFiles.slice(0, 5).join(',') + ' … ' + invFiles.length);

const data = {
  schema: 'p209/question-sample/v1',
  version: 'v1',
  generatedAt: GEN_DATE,
  title: 'P-209 v35 · 2024 湖北化学 HB-016 · Q15+Q16 图文混排小样（30 图）',
  source: {
    paper: 'HB-016',
    title: '2024-湖北高考-湖北卷-化学-网页正文',
    markdown: SRC_MD_REL,
    imageDir: SRC_IMG_REL,
    splitRegex: String(SPLIT),
    questionNumbers: WANT,
    policy: '文本块保留源文逐字不改写、不补写；图片原样拷贝、不改文件名；单选题选项为行内文字 A–D（无选项图）；简答题无选项，按题面→参考答案→解析顺序原位显示；公式/符号片段 25 张未做文字转写时 alt 统一为「公式/符号片段（源图，未转写）」；图/表/流程图与轨道表示式 5 张按图面写「据图面：…」并进 needsHumanReview；大题导语单列 paperSections，不混入题目解析；源缺陷如实登记 sourceDefects，不臆补。',
    altPolicy: { untranscribedFormulaAlt: FORMULA_ALT, figureAltPrefix: '据图面：', humanReviewKinds: ['figure', 'orbital-diagram', 'formula-fragments'] },
    roleDefinitions: ROLE_DEFS,
  },
  sourceDefects: [
    { id: 'HB016-D0', scope: '卷级', where: 'md front-matter / 说明行', kind: 'meta-inconsistent', text: '源 MD 头部 `images: 325`，而正文首行说明写「配图：0」（L21）；与实际 325 个图引用 / 325 张图不一致，属源元信息缺陷。本小样只登记，不改源。' },
  ],
  paperSections: PAPER_SECTIONS,
  imageInventory: inventory,
  questions,
};

fs.mkdirSync(path.dirname(OUT_DATA), { recursive: true });
fs.mkdirSync(OUT_ASSETS, { recursive: true });
fs.writeFileSync(OUT_DATA, JSON.stringify(data, null, 2) + '\n', 'utf8');

let copied = 0;
for (const f of EXPECTED) {
  fs.copyFileSync(path.join(SRC_IMG_DIR, f), path.join(OUT_ASSETS, f));
  copied++;
}
for (const f of fs.readdirSync(OUT_ASSETS)) {
  if (!EXPECTED.includes(f)) fs.rmSync(path.join(OUT_ASSETS, f));
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function renderBlocks(blocks) {
  return blocks.map((b) => {
    if (b.type === 'text') return `<p class="txt">${esc(b.text)}</p>`;
    return `<figure class="fig"><img src="assets/${b.file}" width="${b.width}" height="${b.height}" alt="${esc(b.alt)}"><figcaption>${b.file} · ${b.width}×${b.height} · ${esc(ROLE_DEFS[b.role] || b.role)}</figcaption></figure>`;
  }).join('\n');
}

function renderSolution(q) {
  const parts = [];
  parts.push(`<section class="solution" aria-label="答案与解析">`);
  if (q.options) {
    parts.push(`<h3>答案</h3>`);
    parts.push(`<p class="ansline">正确答案 <b>${esc(q.answer)}</b>（解析末「故选${esc(q.selectedChoice)}」）</p>`);
    const onlyAnswerLetter = q.answerBlocks.length === 1 && q.answerBlocks[0].type === 'text' && q.answerBlocks[0].text === q.answer;
    if (!onlyAnswerLetter) parts.push(renderBlocks(q.answerBlocks));
    parts.push(`<h3>解析</h3>`);
    parts.push(renderBlocks(q.analysisBlocks));
  } else {
    parts.push(`<h3>参考答案</h3>`);
    parts.push(renderBlocks(q.answerBlocks));
    parts.push(`<h3>解析</h3>`);
    parts.push(renderBlocks(q.analysisBlocks));
    if (q.analysisGapNote) parts.push(`<p class="gapnote">${esc(q.analysisGapNote)}</p>`);
  }
  parts.push(`</section>`);
  return parts.join('\n');
}

function renderQuestion(q) {
  const parts = [];
  parts.push(`<article class="card" id="q${q.question}" data-q="q${q.question}">`);
  const cntText = q.options
    ? `${q.counts.total} 图（题面 ${q.counts.stem} · 选项 ${q.counts.options} · 解析 ${q.counts.analysis}）`
    : `${q.counts.total} 图（题面 ${q.counts.stem} · 答案 ${q.counts.answer} · 解析 ${q.counts.analysis}）`;
  parts.push(`<div class="qhd"><span class="no">Q${q.question}</span><span class="meta">${esc(q.type)} · ${q.score} 分</span><span class="cnt">${esc(cntText)}</span><span class="anchor">MD L${q.sourceRefs.mdStartLine}–L${q.sourceRefs.mdEndLine}</span></div>`);
  parts.push(`<div class="stem" aria-label="题面">\n${renderBlocks(q.stemBlocks)}\n</div>`);
  if (q.options) {
    parts.push(`<div class="options"><div class="olabel">选项（${esc(q.options.kind)}：A/B/C/D 行内文字）</div>`);
    for (const it of q.options.items) {
      parts.push(`<div class="opt" data-opt="${esc(it.label)}" aria-label="选项 ${esc(it.label)}">\n${renderBlocks(it.blocks)}\n</div>`);
    }
    parts.push(`</div>`);
  }
  parts.push(renderSolution(q));
  const revList = q.needsHumanReview.map((r) => r.file
    ? `<li>${esc(r.file)} · ${esc(r.kind)} · ${esc(r.reason)}</li>`
    : `<li>批量 ${r.count} 张（${esc(r.files[0])}—${esc(r.files[r.files.length - 1])}） · ${esc(r.kind)} · ${esc(r.reason)}</li>`).join('');
  parts.push(`<details class="src"><summary>源锚点（${q.sourceRefs.images.length} 图）/ 源缺陷（${q.sourceDefects.length}）/ 待人工复核（${q.needsHumanReview.length} 项）</summary><ul class="anchors">${q.sourceRefs.images.map((i) => `<li>${esc(i.file)} · L${i.line} · ${esc(i.section)}${i.option ? ' ' + esc(i.option) : ''}</li>`).join('')}</ul><ul class="defects">${q.sourceDefects.map((d) => `<li><b>${esc(d.id)}</b> · ${esc(d.kind)} · ${esc(d.text)}</li>`).join('')}</ul><ul class="reviews">${revList}</ul></details>`);
  parts.push(`</article>`);
  return parts.join('\n');
}

const mainParts = [];
for (const q of questions) {
  const sec = PAPER_SECTIONS.find((s) => s.beforeQuestion === q.question);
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
.seg button,.seg a{appearance:none;border:0;background:transparent;color:var(--dim);font:inherit;font-size:14px;padding:8px 14px;cursor:pointer;text-decoration:none;}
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
  var links=[].slice.call(document.querySelectorAll('.seg a[data-q]'));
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
<title>P-209 · 2024 湖北化学 HB-016 · Q15+Q16 图文混排小样（30 图）</title>
<style>${css}</style>
</head>
<body class="answers-hidden">
<div class="wrap">
<header class="top">
  <p class="kicker">P-209 · v35 隔离小样 · 图文混排验证（Q15+Q16）</p>
  <h1>2024 湖北化学 HB-016 · Q15 + Q16（30 图）</h1>
  <p class="sub">Q15 纳米“分子客车”（单选题 3 分 · 2 图）· Q16 从铝硅酸盐提取铍（简答题 13 分 · 28 图）· 源：真题 Markdown 库 HB-016（只读）</p>
  <div class="bar">
    <div class="seg" role="group" aria-label="答案与解析显示">
      <button id="btn-stem" type="button" aria-pressed="true">只看题面</button>
      <button id="btn-answer" type="button" aria-pressed="false">显示答案与解析</button>
    </div>
    <nav class="seg" aria-label="题目筛选">
      <a href="#all" data-q="all" class="on">Q15 + Q16</a>
      <a href="#q15" data-q="q15">仅 Q15</a>
      <a href="#q16" data-q="q16">仅 Q16</a>
    </nav>
  </div>
  <p class="note">口径：30 张源图按源顺序原位显示，不折叠不丢弃；公式/符号片段 25 张未做文字转写（alt 统一为「公式/符号片段（源图，未转写）」），图/表/流程图与轨道表示式 5 张按图面写「据图面：…」并标待人工复核；Q15 为行内文字选项（无选项图），Q16 为简答题无选项；「简答题（综合题）」大题导语单列于 Q15 与 Q16 之间，不混入 Q15 解析。</p>
</header>
<main>
${mainParts.join('\n')}
</main>
<footer>数据：data/question-sample-v1.json · 图片：assets/（30 张原图原样拷贝）· 本页离线自包含、不加载外部资源</footer>
</div>
<script>${js}</script>
</body>
</html>
`;
fs.writeFileSync(OUT_HTML, html, 'utf8');

const h = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 16);
console.log('P209_HB016_Q15Q16_BUILD OK');
console.log('data   ', OUT_DATA, h(OUT_DATA), 'questions', questions.length, 'images', inventory.length, 'assetsCopied', copied);
console.log('html   ', OUT_HTML, h(OUT_HTML));
console.log('counts Q15', JSON.stringify(q15.counts), 'answer', q15.answer, '| Q16', JSON.stringify(q16.counts), 'sub', q16.subquestions.join(''));
