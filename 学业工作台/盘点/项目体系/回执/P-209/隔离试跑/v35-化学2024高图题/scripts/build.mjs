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
  '100.jpg': { role: 'stem-figure', review: 'figure', alt: '据图面：铅物种分布图（横轴 pH 约 4—10，纵轴 δ/% 约 0—100；曲线标注 Pb²⁺、Pb(OH)⁺、PbCO₃(s)、Pb(CO₃)₂²⁻）；未读点转写数值' },
  '140.jpg': { role: 'stem-figure', review: 'figure', alt: '据图面：电化学装置原理图（外接电源；左侧 PbCu 电极浸于 H₂SO₄ 溶液，右侧 Cu 电极浸于 KOH 溶液，中间为双极膜；左侧附 Pb 面 / Cu 面两步表面转化示意）；未逐字转写' },
  '147.jpg': { role: 'analysis-structure', review: 'structure', alt: '据图面：二维键线结构式（HO–C(=O)–C(=O)–OH 形态，草酸类二羧酸骨架）；未逐原子转写' },
  '150.jpg': { role: 'analysis-structure', review: 'structure', alt: '据图面：二维键线结构式（HO–C(=O)–C(=O)–OH 形态，草酸类二羧酸骨架）；未逐原子转写' },
  '149.jpg': { role: 'analysis-structure', review: 'structure', alt: '据图面：二维结构式（HO–C(=O)–CH₂–N⁺H₃ 形态的氨基酸两性离子）；未逐原子转写' },
  '152.jpg': { role: 'analysis-structure', review: 'structure', alt: '据图面：二维结构式（HO–C(=O)–CH₂–N⁺H₃ 形态的氨基酸两性离子）；未逐原子转写' },
  '144.jpg': { role: 'option-equation', alt: FORMULA_ALT },
  '145.jpg': { role: 'option-equation', alt: FORMULA_ALT },
  '151.jpg': { role: 'analysis-equation', alt: FORMULA_ALT },
  '156.jpg': { role: 'analysis-equation', alt: FORMULA_ALT },
};

const SECTION_DEFAULT_ROLE = { stem: 'stem-formula', options: 'option-formula', answer: 'answer-formula', analysis: 'analysis-formula' };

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

const WANT = [13, 14];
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
    const relPath = m[1];
    const file = path.basename(relPath);
    const buf = fs.readFileSync(path.join(SRC_IMG_DIR, file));
    const sz = imageSize(buf, file);
    const meta = IMG_META[file] || { role: SECTION_DEFAULT_ROLE[section], alt: FORMULA_ALT };
    const block = { type: 'image', file, width: sz.width, height: sz.height, alt: meta.alt, role: meta.role, srcLine: lineOf(para.abs + m.index) };
    out.push(block);
    inventory.push({
      question: questionNo, file, width: sz.width, height: sz.height, bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex'),
      role: meta.role, section, ...(optionLabel ? { option: optionLabel } : {}), srcLine: block.srcLine, alt: meta.alt,
    });
    last = m.index + m[0].length;
  }
  emitText(para.text.slice(last), para.abs + last);
  return out;
}

function tokenizeRegion(raw, absBase, questionNo, section, optionLabel) {
  return splitParas(raw, absBase).flatMap((p) => tokenize(p, questionNo, section, optionLabel));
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
    stemAbs: base, ansAbs: base + ansAt + 4, anaAbs: base + anaAt + 2,
    ansMarkAbs: base + ansAt, anaMarkAbs: base + anaAt,
  };
}

function defectId(no, i) { return `Q${no}-D${i}`; }

function buildChoice(no, defects, reviewSingles) {
  const P = parseQuestion(no);
  const starts = findOptionStarts(P.stemRaw);
  const stemRaw = P.stemRaw.slice(0, starts[0]);
  const optRaw = [0, 1, 2, 3].map((k) => P.stemRaw.slice(starts[k], k < 3 ? starts[k + 1] : P.stemRaw.length));

  const stemBlocks = tokenizeRegion(stemRaw, P.stemAbs, no, 'stem');
  const items = optRaw.map((r, k) => ({
    label: LABELS[k],
    blocks: tokenizeRegion(r, P.stemAbs + starts[k], no, 'options', LABELS[k]),
  }));
  for (const it of items) {
    const first = it.blocks[0];
    if (!first || first.type !== 'text' || !first.text.startsWith(it.label)) throw new Error(`Q${no} option ${it.label} does not start with its label`);
    if (it.blocks.filter((b) => b.type === 'image').length < 1) throw new Error(`Q${no} option ${it.label} has no image`);
  }
  const answerBlocks = tokenizeRegion(P.ansRaw, P.ansAbs, no, 'answer');
  const analysisBlocks = tokenizeRegion(P.anaRaw, P.anaAbs, no, 'analysis');

  const answerText = P.ansRaw.trim();
  if (!/^[A-D]$/.test(answerText)) throw new Error(`Q${no} answer is not a single letter: ${answerText}`);
  const sel = /故选\s*([A-D])/.exec(P.anaRaw);
  if (!sel) throw new Error(`Q${no} selectedChoice not found`);
  if (sel[1] !== answerText) throw new Error(`Q${no} answer ${answerText} != 故选${sel[1]}`);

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

  const allFiles = refImages.map((x) => x.file);
  const special = allFiles.filter((f) => IMG_META[f] && IMG_META[f].review);
  const singles = special.map((f) => ({
    file: f,
    kind: IMG_META[f].review,
    reason: IMG_META[f].review === 'figure'
      ? '图/装置图：alt 为「据图面」描述，未逐点/逐字转写，需人工复核。'
      : '结构式：alt 为「据图面」描述，未逐原子转写，需人工复核。',
  }));
  const groupFiles = allFiles.filter((f) => !(IMG_META[f] && IMG_META[f].review));
  const group = {
    file: null,
    files: groupFiles,
    count: groupFiles.length,
    kind: 'formula-fragments',
    reason: `高图题公式片段未逐张转写：本题 ${groupFiles.length} 张公式/方程式/符号片段未做文字转写，alt 统一为「${FORMULA_ALT}」，未逐张目视核对。`,
  };

  return {
    question: no,
    type: P.blk.type,
    score: P.blk.score,
    stemBlocks,
    options: { kind: 'inline-options', label: 'A–D 行内图文（源文单字母后接图/文字）', items },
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
    sourceDefects: defects.map((d, i) => ({ id: defectId(no, i + 1), ...d })),
    needsHumanReview: [...singles, group],
  };
}

const Q13_DEFECTS = [
  { where: '题号边界', kind: 'boundary-glue', text: '「13题型：单选题|分值: 3分」紧贴 Q12 解析末句「…错误故选D 」之后（L77），「14题型：单选题|分值: 3分」紧贴 Q13 解析末「…正确故选C 」之后（L81）；已按切分正则剥离题号标记，未改文字。' },
  { where: '答案/解析标记', kind: 'marker-glue', text: '「正确答案C解析本题考查了…」中「正确答案」「C」「解析」与解析首字连续无分隔（L77）；已按标记剥离，答案字母取源「正确答案」字段。' },
  { where: '选项区', kind: 'inline-options', text: 'A–D 选项为行内图文混排：选项号只有单个字母（无「A.」「A、」标点），选项之间仅以一个空格分隔（「…![102] B![103]时，![104] C…」）；源文如此，按行内选项 A/B/C/D 四项解析，文字逐字保留。' },
  { where: '解析 A–D 段', kind: 'sentence-punctuation-missing', text: '解析 A/B/C/D 四段以「…正确」「…错误」收尾但均无句末标点（L78–L81），末段「…而溶解，正确故选C」中「故选C」与正文无分隔；原样保留。' },
  { where: '题干/选项交界', kind: 'figure-position', text: '题干「下列说法错误的是（ ）」后紧跟分布图 ![100] 无分隔符，随后才是选项 A（L77）；100 按源顺序归题面区末尾（36 图 = 题面 8 + 选项 9 + 解析 19）。' },
  { where: '解析 C 项', kind: 'text-image-mixed', text: '解析 C 项「…电荷守恒为![118]，pH=7时溶液中![119]，则![120]，那么![121]，错误」中「pH=7」以纯文本写出，同题其余量以图片给出（L80）；原样保留，未统一成图。' },
];

const Q14_DEFECTS = [
  { where: '题号边界', kind: 'boundary-glue', text: '「14题型：单选题|分值: 3分」紧贴 Q13 解析末「…正确故选C 」之后（L81），「15题型：单选题|分值: 3分」紧贴 Q14 解析末「…正确故选B 」之后（L85）；已按切分正则剥离题号标记，未改文字。' },
  { where: '答案/解析标记', kind: 'marker-glue', text: '「正确答案B解析本题考查了电解池有关概念及陌生方程式书写首先，…」——「正确答案」「B」「解析」与解析首句连续无分隔（L81）；已按标记剥离，答案字母取源「正确答案」字段。' },
  { where: '选项区', kind: 'option-separator-inconsistent', text: '选项分隔不一致：A 项「A电解一段时间后阳极区…」字母与汉字直接相连无空格，B、C 项前为一个空格（「…减小 B理论上…」「…解离 C阳极…」），D 项为空格加「D阴极区存在反应」（「…为![144] D阴极区…」）；源文如此，按行内选项 A/B/C/D 四项解析，文字逐字保留。' },
  { where: '解析首段', kind: 'sentence-punctuation-missing', text: '解析首段「本题考查了电解池有关概念及陌生方程式书写首先，有外接电源，…」中「书写」与「首先」之间缺标点（粘连）；原样保留，待人工复核。' },
  { where: '解析首段', kind: 'image-glue', text: '解析首段末「…①![150]、![151]![152]![153]阳极区反应物为![154]生成物为![155]方程式为②![156]」：![151]![152]![153] 三图连续相邻无文字、![153] 紧贴「阳极区」，「生成物为![155]」与「方程式为」之间无标点；原样保留。' },
  { where: '解析 A 项', kind: 'suspect-ocr-residue', text: '解析 A 项「阳极区消耗KOH溶液中的OH-共12mol，得到解离出的OH-共删除6mol，仍然是净减少6mol，正确」中「共删除6mol」疑为编辑/OCR 残留噪声，且「OH-」「12mol」以纯文本写出；原样保留，待人工复核。' },
  { where: '解析 C 项', kind: 'terse-analysis', text: '解析 C 项全句仅「C、见分析，正确」，无推导文本可供机检；源文如此，未臆补。' },
  { where: '题干/配图位置', kind: 'figure-position', text: '题干「电化学催化合成甘氨酸，原理如图，…」所述原理图 ![140] 实际排在「下列说法错误的是（ ）」之后、选项「A电解…」之前（L81）；按源顺序把 140 归题面区末尾（37 图 = 题面 12 + 选项 5 + 解析 20）。' },
];

const ROLE_DEFS = {
  'stem-figure': '题面：图表/装置图（据图面描述）',
  'stem-formula': '题面：公式/符号片段（源图，未转写）',
  'option-formula': '选项：公式/符号片段（源图，未转写）',
  'option-equation': '选项：方程式图片（源图，未转写）',
  'analysis-formula': '解析：公式/符号片段（源图，未转写）',
  'analysis-equation': '解析：方程式图片（源图，未转写）',
  'analysis-structure': '解析：二维结构式（据图面描述）',
  'answer-formula': '答案：公式/符号片段（源图，未转写）',
};

const q13 = buildChoice(13, Q13_DEFECTS);
const q14 = buildChoice(14, Q14_DEFECTS);
const questions = [q13, q14];

const EXPECTED = Array.from({ length: 73 }, (_, i) => String(93 + i).padStart(3, '0') + '.jpg');
const invFiles = inventory.map((x) => x.file);
if (invFiles.join(',') !== EXPECTED.join(',')) throw new Error('inventory order mismatch: ' + invFiles.slice(0, 5).join(',') + ' … ' + invFiles.length);

const data = {
  schema: 'p209/question-sample/v1',
  version: 'v1',
  generatedAt: GEN_DATE,
  title: 'P-209 v35 · 2024 湖北化学 HB-016 · Q13+Q14 高图题 73 图图文混排小样',
  source: {
    paper: 'HB-016',
    title: '2024-湖北高考-湖北卷-化学-网页正文',
    markdown: SRC_MD_REL,
    imageDir: SRC_IMG_REL,
    splitRegex: String(SPLIT),
    questionNumbers: WANT,
    policy: '文本块保留源文逐字不改写、不补写；图片原样拷贝、不改文件名；高图题公式/符号片段未做转写时 alt 统一为「公式/符号片段（源图，未转写）」；图/表/结构式按图面写「据图面：…」并进 needsHumanReview；源缺陷如实登记 sourceDefects，不臆补。',
    altPolicy: { untranscribedFormulaAlt: FORMULA_ALT, figureAltPrefix: '据图面：', humanReviewKinds: ['figure', 'structure', 'formula-fragments'] },
    roleDefinitions: ROLE_DEFS,
  },
  sourceDefects: [
    { id: 'HB016-D0', scope: '卷级', where: 'md front-matter / 说明行', kind: 'meta-inconsistent', text: '源 MD 头部 `images: 325`，而正文首行说明写「配图：0」（L21）；与实际 325 个图引用 / 325 张图不一致，属源元信息缺陷。本小样只登记，不改源。' },
  ],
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

function renderQuestion(q) {
  const parts = [];
  parts.push(`<article class="card" id="q${q.question}" data-q="q${q.question}">`);
  parts.push(`<div class="qhd"><span class="no">Q${q.question}</span><span class="meta">${esc(q.type)} · ${q.score} 分</span><span class="cnt">${q.counts.total} 图（题面 ${q.counts.stem} · 选项 ${q.counts.options} · 解析 ${q.counts.analysis}）</span><span class="anchor">MD L${q.sourceRefs.mdStartLine}–L${q.sourceRefs.mdEndLine}</span></div>`);
  parts.push(`<div class="stem" aria-label="题面">\n${renderBlocks(q.stemBlocks)}\n</div>`);
  parts.push(`<div class="options"><div class="olabel">选项（${esc(q.options.kind)}：A/B/C/D 行内图文）</div>`);
  for (const it of q.options.items) {
    parts.push(`<div class="opt" data-opt="${esc(it.label)}" aria-label="选项 ${esc(it.label)}">\n${renderBlocks(it.blocks)}\n</div>`);
  }
  parts.push(`</div>`);
  parts.push(`<section class="solution" aria-label="答案与解析">`);
  parts.push(`<h3>答案</h3>`);
  parts.push(`<p class="ansline">正确答案 <b>${esc(q.answer)}</b>（解析末「故选${esc(q.selectedChoice)}」）</p>`);
  parts.push(renderBlocks(q.answerBlocks));
  parts.push(`<h3>解析</h3>`);
  parts.push(renderBlocks(q.analysisBlocks));
  parts.push(`</section>`);
  const revList = q.needsHumanReview.map((r) => r.file
    ? `<li>${esc(r.file)} · ${esc(r.kind)} · ${esc(r.reason)}</li>`
    : `<li>批量 ${r.count} 张（${esc(r.files[0])}—${esc(r.files[r.files.length - 1])}） · ${esc(r.kind)} · ${esc(r.reason)}</li>`).join('');
  parts.push(`<details class="src"><summary>源锚点（${q.sourceRefs.images.length} 图）/ 源缺陷（${q.sourceDefects.length}）/ 待人工复核（${q.needsHumanReview.length} 项）</summary><ul class="anchors">${q.sourceRefs.images.map((i) => `<li>${esc(i.file)} · L${i.line} · ${esc(i.section)}${i.option ? ' ' + esc(i.option) : ''}</li>`).join('')}</ul><ul class="defects">${q.sourceDefects.map((d) => `<li><b>${esc(d.id)}</b> · ${esc(d.kind)} · ${esc(d.text)}</li>`).join('')}</ul><ul class="reviews">${revList}</ul></details>`);
  parts.push(`</article>`);
  return parts.join('\n');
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
.src{margin-top:14px;border-top:1px dashed var(--line);padding-top:8px;color:var(--dim);font-size:13px;}
.src summary{cursor:pointer;}
.src li{margin:3px 0;}
.defects li{margin:4px 0;}
footer{margin-top:26px;color:var(--dim);font-size:12px;text-align:center;}
@media (max-width:640px){body{padding:16px 10px 40px}.card{padding:16px 14px}.qhd{flex-wrap:wrap}.anchor{margin-left:0;width:100%}}
`;

const js = `
(function(){
  var body=document.body;
  var bS=document.getElementById('btn-stem');
  var bA=document.getElementById('btn-answer');
  var links=[].slice.call(document.querySelectorAll('.seg a[data-q]'));
  function setAnswers(on){
    body.classList.toggle('answers-hidden', !on);
    bS.setAttribute('aria-pressed', String(!on));
    bA.setAttribute('aria-pressed', String(on));
  }
  function showQuestion(q){
    [].forEach.call(document.querySelectorAll('article.card'), function(a){ a.hidden = !(q==='all' || a.id===q); });
    links.forEach(function(a){ a.classList.toggle('on', a.getAttribute('data-q')===q); });
  }
  function applyHash(){
    var h=(location.hash||'').replace('#','');
    var q='all', ans=false;
    if(h==='q13'||h==='q14'){ q=h; }
    if(h==='q13-a'||h==='q14-a'){ q=h.slice(0,-2); ans=true; }
    if(h==='all-a'){ ans=true; }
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
<title>P-209 · 2024 湖北化学 HB-016 · Q13+Q14 高图题 73 图图文混排小样</title>
<style>${css}</style>
</head>
<body class="answers-hidden">
<div class="wrap">
<header class="top">
  <p class="kicker">P-209 · v35 隔离小样 · 高图题图文混排验证</p>
  <h1>2024 湖北化学 HB-016 · Q13 + Q14（73 图）</h1>
  <p class="sub">Q13 铅物种分布（单选题 3 分 · 36 图）· Q14 电化学催化合成甘氨酸（单选题 3 分 · 37 图）· 源：真题 Markdown 库 HB-016（只读）</p>
  <div class="bar">
    <div class="seg" role="group" aria-label="答案与解析显示">
      <button id="btn-stem" type="button" aria-pressed="true">只看题面</button>
      <button id="btn-answer" type="button" aria-pressed="false">显示答案与解析</button>
    </div>
    <nav class="seg" aria-label="题目筛选">
      <a href="#all" data-q="all" class="on">Q13 + Q14</a>
      <a href="#q13" data-q="q13">仅 Q13</a>
      <a href="#q14" data-q="q14">仅 Q14</a>
    </nav>
  </div>
  <p class="note">高图题口径：73 张源图均为公式/符号片段或图表、结构式，未做文字转写；公式片段 alt 统一为「公式/符号片段（源图，未转写）」，图/表/结构式按图面写「据图面：…」并标待人工复核。全部图片按源顺序原位显示，不折叠不丢弃。</p>
</header>
<main>
${questions.map(renderQuestion).join('\n')}
</main>
<footer>数据：data/question-sample-v1.json · 图片：assets/（73 张原图原样拷贝）· 本页离线自包含、不加载外部资源</footer>
</div>
<script>${js}</script>
</body>
</html>
`;
fs.writeFileSync(OUT_HTML, html, 'utf8');

const h = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 16);
console.log('P209_HB016_DENSE_BUILD OK');
console.log('data   ', OUT_DATA, h(OUT_DATA), 'questions', questions.length, 'images', inventory.length, 'assetsCopied', copied);
console.log('html   ', OUT_HTML, h(OUT_HTML));
console.log('counts Q13', JSON.stringify(q13.counts), 'answer', q13.answer, '| Q14', JSON.stringify(q14.counts), 'answer', q14.answer);
