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
  '205.jpg': {
    role: 'stem-figure',
    review: 'figure',
    alt: '据图面：图1 lgK 与 T 的关系曲线（横轴 T/K 约 1200—2000，纵轴 lgK 约 -4—4；实线标注反应I并标出 (1320, 0)、(1585, 2.5)，虚线标注反应II并标出 (1585, -1.5)）；图2 BaC₂产率与时间的关系曲线（横轴时间 t₁—t₃，纵轴 BaC₂产率/% 0—100；实线 1823 K 升至接近 100%，虚线 1400 K 接近 0）；未读点转写数值',
  },
  '259.jpg': { role: 'stem-figure', review: 'figure', alt: '据图面：实验仪器图（带塞圆底烧瓶，选项 a）；未转写文字' },
  '260.jpg': { role: 'stem-figure', review: 'figure', alt: '据图面：实验仪器图（带塞容量瓶，选项 b）；未转写文字' },
  '261.jpg': { role: 'stem-figure', review: 'figure', alt: '据图面：实验仪器图（胶头滴管，选项 c）；未转写文字' },
  '262.jpg': { role: 'stem-figure', review: 'figure', alt: '据图面：实验仪器图（试管，选项 d）；未转写文字' },
  '263.jpg': {
    role: 'stem-figure',
    review: 'figure',
    alt: '据图面：实验 I/II/III 三栏实验表（上行操作示意、下行现象：实验I无明显变化；实验II溶液变为红色并伴有气泡产生；实验III溶液变为墨绿色并持续产生能使带火星木条复燃的气体）；未逐字转写',
  },
  '274.jpg': {
    role: 'stem-figure',
    review: 'figure',
    alt: '据图面：实验 IV 流程图（A 管新制 1 mol·L⁻¹ 钴配合物溶液，慢慢加入稀硫酸酸化得到 B，稍长时间放置得到 C）；未逐字转写',
  },
};

const SECTION_DEFAULT_ROLE = { stem: 'stem-formula', answer: 'answer-formula', analysis: 'analysis-formula' };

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

const WANT = [17, 18];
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

function tokenize(para, questionNo, section) {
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
      srcLine: block.srcLine,
      alt: meta.alt,
    });
    last = m.index + m[0].length;
  }
  emitText(para.text.slice(last), para.abs + last);
  return out;
}

function tokenizeRegion(raw, absBase, questionNo, section) {
  return splitParas(raw, absBase).flatMap((p) => tokenize(p, questionNo, section));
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

function buildFree(no, defects, analysisGapNote) {
  const P = parseQuestion(no);
  const stemBlocks = tokenizeRegion(P.stemRaw, P.stemAbs, no, 'stem');
  const answerBlocks = tokenizeRegion(P.ansRaw, P.ansAbs, no, 'answer');
  const analysisBlocks = tokenizeRegion(P.anaRaw, P.anaAbs, no, 'analysis');

  const imgCount = (arr) => arr.filter((b) => b.type === 'image').length;
  const counts = {
    stem: imgCount(stemBlocks),
    answer: imgCount(answerBlocks),
    analysis: imgCount(analysisBlocks),
  };
  counts.total = counts.stem + counts.answer + counts.analysis;

  const refImages = [
    ...stemBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'stem' })),
    ...answerBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'answer' })),
    ...analysisBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'analysis' })),
  ];

  const allFiles = refImages.map((x) => x.file);
  const special = allFiles.filter((f) => IMG_META[f] && IMG_META[f].review);
  const singles = special.map((f) => ({
    file: f,
    kind: IMG_META[f].review,
    reason: '图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。',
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
    subquestions: subquestionLabels(stemBlocks),
    options: null,
    stemBlocks,
    answer: null,
    answerKind: 'reference-answer',
    answerBlocks,
    analysisBlocks,
    ...(analysisGapNote ? { analysisGapNote } : {}),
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
    sourceDefects: defects.map((d, i) => ({ id: defectId(no, i + 1), ...d })),
    needsHumanReview: [...singles, group],
  };
}

const Q17_DEFECTS = [
  { where: '题号边界', kind: 'boundary-glue', text: '「17题型：简答题|分值: 14分」紧贴 Q16 解析末图 ![195] 之后（L125）；「18题型：简答题|分值: 14分」紧贴 Q17 解析末句「…所以化学反应速率不变。」之后（L143）；已按切分正则剥离题号标记，未改文字。' },
  { where: '答案/解析标记', kind: 'marker-glue', text: '「…其原因是______________________。正确答案」中「正确答案」紧贴题干末句（L131）；答案末「…所以化学反应速率不变解析」中「解析」紧贴答案末字（L137）；已按标记剥离，未改文字。' },
  { where: '题干反应式', kind: 'inline-equation-glue', text: '「反应I：![198]反应II：![199]」中两反应式图片与「反应II」之间无标点或换行分隔（L125）；原样保留。' },
  { where: '配图位置', kind: 'figure-position', text: '图1（lgK 与 T 关系曲线）与图2（BaC₂产率与时间关系曲线）合为一张图 ![205]（599×263，含「图1」「图2」两子图），排在（2）中「见图1」之后；但（3）才引用图2，图2 实际位于（2）的配图处（L127–L129）；按源顺序归题面区，未拆分。' },
  { where: '小问编号', kind: 'subquestion-numbering', text: '题干（2）只列①、②两小问，而参考答案（2）与解析（2）均出现①、②、③三条（解析③为「K只受温度影响…改变客积…」）；源文小问编号不一致，原样保留，未补写题干。' },
  { where: 'OCR/文字', kind: 'suspect-ocr-residue', text: '「反应、Ⅱ的…」（缺「I」）、「只发生反应1」（「1」疑为「I」）、「改变客积」（疑为「容积」）、「己全部消耗」（疑为「已全部消耗」）；源文如此，原样保留，待人工复核。' },
  { where: '答案（3）', kind: 'answer-numbering-glue', text: '参考答案（3）「①![224]②速率不变至![225]产率接近100%③容器中只有反应Ⅱ：![226]…」中「①」「②」「③」连续排布、图与文字之间无标点或换行（L133–L135）；原样保留。' },
];

const Q18_DEFECTS = [
  { where: '题号边界', kind: 'boundary-glue', text: '「18题型：简答题|分值: 14分」紧贴 Q17 解析末句（L143）；「19题型：简答题|分值: 14分」紧贴 Q18 解析末图 ![317] 之后（L165）；已按切分正则剥离题号标记，未改文字。' },
  { where: '答案/解析标记', kind: 'marker-glue', text: '「…的分子式分别为___________、___________。正确答案」中「正确答案」紧贴题干（L151）；答案末「…②![293]解析」中「解析」紧贴答案图（L159）；已按标记剥离，未改文字。' },
  { where: '配图位置', kind: 'figure-position', text: '实验 I–III 三栏实验表 ![263]（665×223）直接排在（1）器材选项「d．![262]」之后无分隔符，且无「图」编号或引出语；按源顺序归题面区，未移位。' },
  { where: '实验编号', kind: 'experiment-numbering-conflict', text: '题干开头称「室温下进行了实验I~IV」，（4）却称「实验V中，A到B…」；图 ![274] 图题为「实验 IV」，（4）所述 A→B→C 流程实为实验 IV，源文实验编号前后不一致（L145、L151、L155）；原样保留，待人工复核。' },
  { where: '解析（3）', kind: 'analysis-missing', text: '参考答案列有（1）（2）（3）（4），但「解析」部分只有（1）（2）（4），缺（3）的解析（L159–L165）；未臆补，已在页面显式提示。' },
  { where: '答案（3）/解析（2）标点', kind: 'punctuation-glue', text: '答案（3）末句「…因此，上述反应能够正向进行.」以英文句点收尾；「导致![288]几乎不能转化为![289]这样使得…」图后缺标点，且「分别与![284]配位时」前文重复「配位时」；解析（2）末「…离子方程式为![314]、![315].」亦用英文句点（L155、L157、L163）；原样保留。' },
  { where: '解析（2）', kind: 'text-image-mixed', text: '解析（2）中「CoSO4溶液中存在大量的…」「30%的…」「32：3」等以纯文本写出，同题其余化学式多为图片；源文混排如此，未统一改写。' },
];

const ROLE_DEFS = {
  'stem-figure': '题面：图表/装置图/仪器图/实验表（据图面描述）',
  'stem-formula': '题面：公式/符号片段（源图，未转写）',
  'answer-formula': '答案：公式/符号片段（源图，未转写）',
  'analysis-formula': '解析：公式/符号片段（源图，未转写）',
};

const q17 = buildFree(17, Q17_DEFECTS, '');
const q18 = buildFree(18, Q18_DEFECTS, '源解析只给（1）（2）（4），缺（3）的解析；此处只显示源文已有解析，未臆补。');
const questions = [q17, q18];

const EXPECTED = [];
for (let n = 196; n <= 317; n++) EXPECTED.push(String(n).padStart(3, '0') + (n === 292 ? '.gif' : '.jpg'));
const invFiles = inventory.map((x) => x.file);
if (invFiles.join(',') !== EXPECTED.join(',')) throw new Error('inventory order mismatch: ' + invFiles.slice(0, 5).join(',') + ' … ' + invFiles.length);

const data = {
  schema: 'p209/question-sample/v1',
  version: 'v1',
  generatedAt: GEN_DATE,
  title: 'P-209 v35 · 2024 湖北化学 HB-016 · Q17+Q18 简答高图题 122 图图文混排小样',
  source: {
    paper: 'HB-016',
    title: '2024-湖北高考-湖北卷-化学-网页正文',
    markdown: SRC_MD_REL,
    imageDir: SRC_IMG_REL,
    splitRegex: String(SPLIT),
    questionNumbers: WANT,
    policy: '文本块保留源文逐字不改写、不补写；图片原样拷贝、不改文件名；简答题无选项，按题面→参考答案→解析顺序原位显示；高图题公式/符号片段未做转写时 alt 统一为「公式/符号片段（源图，未转写）」；图表/仪器图/实验表按图面写「据图面：…」并进 needsHumanReview；源缺陷如实登记 sourceDefects，不臆补。',
    altPolicy: { untranscribedFormulaAlt: FORMULA_ALT, figureAltPrefix: '据图面：', humanReviewKinds: ['figure', 'formula-fragments'] },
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
  parts.push(`<div class="qhd"><span class="no">Q${q.question}</span><span class="meta">${esc(q.type)} · ${q.score} 分</span><span class="cnt">${q.counts.total} 图（题面 ${q.counts.stem} · 答案 ${q.counts.answer} · 解析 ${q.counts.analysis}）</span><span class="anchor">MD L${q.sourceRefs.mdStartLine}–L${q.sourceRefs.mdEndLine}</span></div>`);
  parts.push(`<div class="stem" aria-label="题面">\n${renderBlocks(q.stemBlocks)}\n</div>`);
  parts.push(`<section class="solution" aria-label="答案与解析">`);
  parts.push(`<h3>参考答案</h3>`);
  parts.push(renderBlocks(q.answerBlocks));
  parts.push(`<h3>解析</h3>`);
  parts.push(renderBlocks(q.analysisBlocks));
  if (q.analysisGapNote) parts.push(`<p class="gapnote">${esc(q.analysisGapNote)}</p>`);
  parts.push(`</section>`);
  const revList = q.needsHumanReview.map((r) => r.file
    ? `<li>${esc(r.file)} · ${esc(r.kind)} · ${esc(r.reason)}</li>`
    : `<li>批量 ${r.count} 张（${esc(r.files[0])}—${esc(r.files[r.files.length - 1])}） · ${esc(r.kind)} · ${esc(r.reason)}</li>`).join('');
  parts.push(`<details class="src"><summary>源锚点（${q.sourceRefs.images.length} 图）/ 源缺陷（${q.sourceDefects.length}）/ 待人工复核（${q.needsHumanReview.length} 项）</summary><ul class="anchors">${q.sourceRefs.images.map((i) => `<li>${esc(i.file)} · L${i.line} · ${esc(i.section)}</li>`).join('')}</ul><ul class="defects">${q.sourceDefects.map((d) => `<li><b>${esc(d.id)}</b> · ${esc(d.kind)} · ${esc(d.text)}</li>`).join('')}</ul><ul class="reviews">${revList}</ul></details>`);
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
.solution{margin-top:18px;border-top:1px solid var(--line);padding-top:12px;}
.solution h3{margin:14px 0 4px;font-size:15px;color:var(--ok);letter-spacing:.06em;}
.answers-hidden .solution{display:none;}
.gapnote{margin:10px 0;padding:8px 12px;border:1px dashed var(--warn);border-radius:8px;color:var(--warn);font-size:13px;}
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
    if(h==='q17'||h==='q18'){ q=h; }
    if(h==='q17-a'||h==='q18-a'){ q=h.slice(0,-2); ans=true; }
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
<title>P-209 · 2024 湖北化学 HB-016 · Q17+Q18 简答高图题 122 图图文混排小样</title>
<style>${css}</style>
</head>
<body class="answers-hidden">
<div class="wrap">
<header class="top">
  <p class="kicker">P-209 · v35 隔离小样 · 简答高图题图文混排验证</p>
  <h1>2024 湖北化学 HB-016 · Q17 + Q18（122 图）</h1>
  <p class="sub">Q17 碳热还原制备乙炔（简答题 14 分 · 54 图）· Q18 钴配合物催化 H₂O₂ 分解探究（简答题 14 分 · 68 图）· 源：真题 Markdown 库 HB-016（只读）</p>
  <div class="bar">
    <div class="seg" role="group" aria-label="答案与解析显示">
      <button id="btn-stem" type="button" aria-pressed="true">只看题面</button>
      <button id="btn-answer" type="button" aria-pressed="false">显示答案与解析</button>
    </div>
    <nav class="seg" aria-label="题目筛选">
      <a href="#all" data-q="all" class="on">Q17 + Q18</a>
      <a href="#q17" data-q="q17">仅 Q17</a>
      <a href="#q18" data-q="q18">仅 Q18</a>
    </nav>
  </div>
  <p class="note">简答高图题口径：122 张源图均为公式/符号片段或图表、仪器图、实验表，未做文字转写；公式片段 alt 统一为「公式/符号片段（源图，未转写）」，图表/仪器图/实验表按图面写「据图面：…」并标待人工复核。全部图片按源顺序原位显示，不折叠不丢弃；题目无选项。</p>
</header>
<main>
${questions.map(renderQuestion).join('\n')}
</main>
<footer>数据：data/question-sample-v1.json · 图片：assets/（122 张原图原样拷贝）· 本页离线自包含、不加载外部资源</footer>
</div>
<script>${js}</script>
</body>
</html>
`;
fs.writeFileSync(OUT_HTML, html, 'utf8');

const h = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 16);
console.log('P209_HB016_FREE_BUILD OK');
console.log('data   ', OUT_DATA, h(OUT_DATA), 'questions', questions.length, 'images', inventory.length, 'assetsCopied', copied);
console.log('html   ', OUT_HTML, h(OUT_HTML));
console.log('counts Q17', JSON.stringify(q17.counts), '| Q18', JSON.stringify(q18.counts));
