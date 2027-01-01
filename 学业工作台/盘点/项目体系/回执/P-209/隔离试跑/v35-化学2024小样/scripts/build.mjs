import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE = path.resolve(HERE, '..');
const REPO = path.resolve(HERE, '../../../../../../../..');

const SRC_MD_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-016_2024-湖北高考-湖北卷-化学-网页正文.md';
const SRC_IMG_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-016/ext';
const OUT_DATA = path.join(SAMPLE, 'data/question-sample-v1.json');
const OUT_ASSETS = path.join(SAMPLE, 'assets');
const OUT_HTML = path.join(SAMPLE, 'index.html');

const SPLIT = /(\d{1,2})题型：(单选题|简答题)\|分值:\s*(\d+)分/g;
const IMG_TOKEN = /!\[图\]\(([^)]+)\)/g;

function imgMeta(file) {
  const table = {
    '001.jpg': { role: 'options-table', section: 'options', alt: 'Q1 选项表（据图转录）：A 制墨｜关键操作「松木在窑内焖烧」｜化学原理「发生不完全燃烧」；B 陶瓷｜「黏土高温烧结」｜「形成新的化学键」；C 造纸｜「草木灰水浸泡树皮」｜「促进纤维素溶解」；D 火药｜「硫黄、硝石和木炭混合，点燃」｜「发生氧化还原反应」' },
    '002.jpg': { role: 'analysis-reaction', section: 'analysis', alt: 'Q1 解析 D 项配图：火药反应的化学方程式（源图 406×49；未做 OCR 转写，仅按源文上下文标注用途）' },
    '318.jpg': { role: 'stem-route-map', section: 'stem', alt: 'Q19 合成路线图：A（丙酮）→HCN、催化剂→B（含 OH 与 CN）→Al₂O₃→C（甲基丙烯腈）→C₆H₁₀O₃、K₂CO₃→D→①H₂、H⁺、催化剂 ②OH⁻→E→甲苯、加热回流→F（内酰胺）' },
    '319.jpg': { role: 'subquestion-example', section: 'subQuestions', alt: '题干（5）配图：已知信息——亚胺生成通式（C=O 与 R—NH₂ 生成 C=N—R）' },
    '320.jpg': { role: 'subquestion-structure', section: 'subQuestions', alt: '题干（5）配图：E 在室温下主要生成的 G 的结构简式（含 C=C 双键与 NH 的环状结构）' },
    '321.gif': { role: 'subquestion-formula', section: 'subQuestions', alt: '题干（6）配图：化合物 H 的分子式 C₁₀H₁₉NO₂' },
    '322.jpg': { role: 'answer-equation', section: 'answer', alt: '答案（4）配图：C→D 的化学方程式（甲基丙烯腈 + 乙酰乙酸乙酯，K₂CO₃ 条件下生成 D）' },
    '323.jpg': { role: 'answer-structure', section: 'answer', alt: '答案（6）②配图：化合物 H 的结构简式（六元环上连 —NH₂、—CH₃ 与 —COOCH₂CH₃）' },
    '324.jpg': { role: 'analysis-structure', section: 'analysis', alt: '解析（5）配图：亚胺结构片段（六元环内含 C=N 双键，环上带 CH₃ 与 —COOCH₂CH₃）' },
    '325.jpg': { role: 'analysis-pathway', section: 'analysis', alt: '解析（6）配图：不加酸时生成 H 的可能流程（6 个结构式依次转化）' },
  };
  return table[file] || null;
}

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

const md = fs.readFileSync(path.join(REPO, SRC_MD_REL), 'utf8');
const imgDirAbs = path.join(REPO, SRC_IMG_REL);

function lineOf(absIndex) {
  let n = 1;
  for (let i = 0; i < absIndex; i++) if (md.charCodeAt(i) === 10) n++;
  return n;
}

const marks = [...md.matchAll(SPLIT)].map((m) => ({ no: Number(m[1]), type: m[2], score: Number(m[3]), start: m.index, end: m.index + m[0].length }));
const blocks = marks.map((m, i) => ({ ...m, blockStart: m.end, blockEnd: i + 1 < marks.length ? marks[i + 1].start : md.length }));

const WANT = [1, 19];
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

function tokenize(para, questionNo) {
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
    const buf = fs.readFileSync(path.join(imgDirAbs, file));
    const sz = imageSize(buf, file);
    const meta = imgMeta(file);
    if (!meta) throw new Error('no alt meta for ' + file);
    const block = {
      type: 'image',
      file,
      width: sz.width,
      height: sz.height,
      alt: meta.alt,
      role: meta.role,
      srcLine: lineOf(para.abs + m.index),
    };
    out.push(block);
    inventory.push({ question: questionNo, file, width: sz.width, height: sz.height, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex'), role: meta.role, section: meta.section, srcLine: block.srcLine, alt: meta.alt });
    last = m.index + m[0].length;
  }
  emitText(para.text.slice(last), para.abs + last);
  return out;
}

function parseQuestion(no) {
  const blk = blocks.find((b) => b.no === no);
  const raw = md.slice(blk.blockStart, blk.blockEnd);
  const base = blk.blockStart;
  const ansAt = raw.indexOf('正确答案');
  const anaAt = raw.indexOf('解析', ansAt + 4);
  if (ansAt < 0 || anaAt < 0) throw new Error('markers not found Q' + no);
  const stemRaw = raw.slice(0, ansAt);
  const ansRaw = raw.slice(ansAt + 4, anaAt);
  const anaRaw = raw.slice(anaAt + 2);
  const stemParas = splitParas(stemRaw, base);
  const ansParas = splitParas(ansRaw, base + ansAt + 4);
  const anaParas = splitParas(anaRaw, base + anaAt + 2);
  return { blk, stemRaw, ansRaw, anaRaw, stemParas, ansParas, anaParas, stemStart: base, ansStart: base + ansAt + 4, anaStart: base + anaAt + 2 };
}

function buildQ1() {
  const P = parseQuestion(1);
  const stemTokens = P.stemParas.flatMap((p) => tokenize(p, 1));
  const imgIdx = stemTokens.findIndex((t) => t.type === 'image');
  const placeholder = stemTokens[stemTokens.length - 1];
  if (imgIdx < 0 || placeholder.type !== 'text' || placeholder.text !== 'AA BB CC DD') throw new Error('Q1 options layout unexpected: ' + JSON.stringify(stemTokens.map((t) => t.type + ':' + (t.text || t.file))));
  const stemBlocks = stemTokens.slice(0, imgIdx);
  const optImg = stemTokens[imgIdx];
  const options = {
    kind: 'image-table',
    image: optImg.file,
    width: optImg.width,
    height: optImg.height,
    alt: optImg.alt,
    role: optImg.role,
    srcLine: optImg.srcLine,
    placeholderNoise: 'AA BB CC DD',
    note: '原 Markdown 的 AA BB CC DD 是占位噪声，不是选项文本；选项表在 001.jpg 中，按图显示。',
  };
  const answerBlocks = P.ansParas.flatMap((p) => tokenize(p, 1));
  const analysisBlocks = P.anaParas.flatMap((p) => tokenize(p, 1));
  const answer = P.ansRaw.trim();
  const sel = /故选\s*([A-D])/.exec(P.anaRaw);
  const defects = [
    { id: 'Q1-D1', where: 'stem/options', kind: 'placeholder-noise', text: '选项不是文本，原 Markdown 只有占位「AA BB CC DD」，真实选项表在 001.jpg（已按图显示，未把占位当选项文本）。' },
    { id: 'Q1-D2', where: 'analysis D', kind: 'ocr-glue', text: 'D 项「反应方程式为![图](002.jpg)个，硫磺被还原」中，图后紧跟的「个，」为图占位与正文粘连的噪声；按「保留源文」原样保留，未删改。' },
    { id: 'Q1-D3', where: 'question boundary', kind: 'boundary-glue', text: '题号/答案/解析标记与相邻题文粘连（「1题型…分值: 3分劳动人民…」「…正确故选C 2题型…」），已按切分正则剥离标记，题块纯净。' },
  ];
  return {
    question: 1,
    type: P.blk.type,
    score: P.blk.score,
    stemBlocks,
    options,
    subQuestions: [],
    answer,
    selectedChoice: sel ? sel[1] : null,
    answerBlocks,
    analysisBlocks,
    sourceRefs: {
      mdStartLine: lineOf(P.stemStart),
      mdEndLine: lineOf(P.blk.blockEnd - 1),
      mdStartOffset: P.blk.blockStart,
      mdEndOffset: P.blk.blockEnd,
      anchors: {
        stem: { line: lineOf(P.stemStart), offset: P.stemStart },
        optionsImage: { line: optImg.srcLine, offset: null },
        answer: { line: lineOf(P.ansStart), offset: P.ansStart },
        analysis: { line: lineOf(P.anaStart), offset: P.anaStart },
      },
      images: [{ file: '001.jpg', line: optImg.srcLine, section: 'options' }, ...analysisBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'analysis' }))],
    },
    sourceDefects: defects,
    needsHumanReview: [{ file: '002.jpg', reason: '仅按源文上下文标注为「D 项火药反应方程式」，未做文字转写校核；图已原样保留显示。' }],
  };
}

function buildQ19() {
  const P = parseQuestion(19);
  const stemBlocks = tokenize(P.stemParas[0], 19);
  const subQuestions = [];
  for (const p of P.stemParas.slice(1)) {
    const mm = /^（(\d+)）/.exec(p.text);
    if (!mm) throw new Error('Q19 stem para without label: ' + p.text.slice(0, 30));
    subQuestions.push({ no: Number(mm[1]), blocks: tokenize(p, 19) });
  }
  const answerBlocks = [];
  for (const p of P.ansParas) {
    const mm = /^（(\d+)）/.exec(p.text);
    if (!mm) throw new Error('Q19 answer para without label: ' + p.text.slice(0, 30));
    for (const b of tokenize(p, 19)) answerBlocks.push({ ...b, item: Number(mm[1]) });
  }
  const analysisBlocks = [];
  for (const p of P.anaParas) {
    const mm = /^（(\d+)）/.exec(p.text);
    if (!mm) throw new Error('Q19 analysis para without label: ' + p.text.slice(0, 30));
    for (const b of tokenize(p, 19)) analysisBlocks.push({ ...b, item: Number(mm[1]) });
  }
  const subNos = subQuestions.map((s) => s.no);
  const ansNos = [...new Set(answerBlocks.map((b) => b.item))];
  const anaNos = [...new Set(analysisBlocks.map((b) => b.item))];
  const missAna = subNos.filter((n) => !anaNos.includes(n));
  const defects = [
    { id: 'Q19-D1', where: 'analysis', kind: 'missing-analysis', text: `解析只给出（${anaNos.join('）（')}），缺（${missAna.join('）（')}）的解析；源文如此，未臆补。` },
    { id: 'Q19-D2', where: 'analysis (5)', kind: 'suspect-ocr-term', text: '「容易发生垂排反应生成有机物G」中「垂排」疑为「重排」的 OCR 误识；按「保留源文」原样保留，请人工复核。' },
    { id: 'Q19-D3', where: 'answer (6) / analysis (6)', kind: 'ocr-duplicate', text: '「氰基与氢气发生加成反应生成亚胺结构生成的亚胺结构更易被还原成氨基」重复「生成亚胺结构」，且「促进反应的 发生」夹有空格；原样保留。' },
    { id: 'Q19-D4', where: 'analysis (2)', kind: 'ocr-space', text: '解析（2）「生成有 机玻璃」「a 聚丙烯酸乙二醇酯」等夹有 OCR 空格；原样保留。' },
    { id: 'Q19-D5', where: 'answer (4)', kind: 'image-only-answer', text: '答案（4）只有结构式图片 322.jpg，没有文字；解析（4）缺失（见 Q19-D1）。' },
    { id: 'Q19-D6', where: 'question boundary', kind: 'boundary-glue', text: '题号标记「19题型：简答题|分值: 14分」紧跟上一题（Q18）解析文字与 317.jpg 之后，答案（6）末尾又紧跟「正确答案」、答案（4）② 后紧跟「解析」；已按标记剥离，未改文字。' },
    { id: 'Q19-D7', where: 'md front-matter', kind: 'meta-inconsistent', text: '源 MD 头部写「配图：0」，实际本卷 325 张图片且有 325 个图引用；属源元信息缺陷。' },
  ];
  return {
    question: 19,
    type: P.blk.type,
    score: P.blk.score,
    stemBlocks,
    options: null,
    subQuestions,
    answer: null,
    selectedChoice: null,
    answerBlocks,
    analysisBlocks,
    answerItems: ansNos,
    analysisItems: anaNos,
    missingAnalysisItems: missAna,
    sourceRefs: {
      mdStartLine: lineOf(P.stemStart),
      mdEndLine: lineOf(P.blk.blockEnd - 1 > 0 ? P.blk.blockEnd - 1 : md.length - 1),
      mdStartOffset: P.blk.blockStart,
      mdEndOffset: P.blk.blockEnd,
      anchors: {
        stem: { line: lineOf(P.stemStart), offset: P.stemStart },
        answer: { line: lineOf(P.ansStart), offset: P.ansStart },
        analysis: { line: lineOf(P.anaStart), offset: P.anaStart },
      },
      images: [
        ...stemBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'stem' })),
        ...subQuestions.flatMap((s) => s.blocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'subQuestions', item: s.no }))),
        ...answerBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'answer', item: b.item })),
        ...analysisBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'analysis', item: b.item })),
      ],
    },
    sourceDefects: defects,
    needsHumanReview: [{ file: '324.jpg', reason: '解析（5）亚胺结构片段字迹较细，alt 按图面描述，未作正式转写校核；图已原样保留显示。' }],
  };
}

const questions = [buildQ1(), buildQ19()];
const EXPECTED = ['001.jpg', '002.jpg', '318.jpg', '319.jpg', '320.jpg', '321.gif', '322.jpg', '323.jpg', '324.jpg', '325.jpg'];
const invByFile = new Map(inventory.map((x) => [x.file, x]));
const orderedInv = EXPECTED.map((f) => invByFile.get(f)).filter(Boolean);
if (orderedInv.length !== inventory.length) throw new Error('inventory mismatch: ' + inventory.map((x) => x.file).join(','));

const data = {
  schema: 'p209/question-sample/v1',
  version: 'v1',
  generatedAt: '2027-01-01',
  title: 'P-209 v35 · 2024 湖北化学 HB-016 · Q1+Q19 十图图文混排小样',
  source: {
    paper: 'HB-016',
    title: '2024-湖北高考-湖北卷-化学-网页正文',
    markdown: SRC_MD_REL,
    imageDir: SRC_IMG_REL,
    splitRegex: String(SPLIT),
    questionNumbers: WANT,
    policy: '文本块保留源文逐字不改写；图片原样拷贝、不改文件名；源解析残缺如实登记 sourceDefects，不替源补写。',
  },
  imageInventory: orderedInv,
  questions,
};

fs.mkdirSync(path.dirname(OUT_DATA), { recursive: true });
fs.mkdirSync(OUT_ASSETS, { recursive: true });
fs.writeFileSync(OUT_DATA, JSON.stringify(data, null, 2) + '\n', 'utf8');

let copied = 0;
for (const f of EXPECTED) {
  fs.copyFileSync(path.join(imgDirAbs, f), path.join(OUT_ASSETS, f));
  copied++;
}
for (const f of fs.readdirSync(OUT_ASSETS)) {
  if (!EXPECTED.includes(f)) fs.rmSync(path.join(OUT_ASSETS, f));
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ROLE_CN = { 'options-table': '选项表', 'analysis-reaction': '解析反应式', 'stem-route-map': '合成路线图', 'subquestion-example': '题干已知', 'subquestion-structure': '题干结构', 'subquestion-formula': '题干分子式', 'answer-equation': '答案方程式', 'answer-structure': '答案结构', 'analysis-structure': '解析结构', 'analysis-pathway': '解析流程' };

function renderBlocks(blocks) {
  return blocks.map((b) => {
    if (b.type === 'text') return `<p class="txt">${esc(b.text)}</p>`;
    return `<figure class="fig"><img src="assets/${b.file}" width="${b.width}" height="${b.height}" alt="${esc(b.alt)}"><figcaption>${b.file} · ${b.width}×${b.height} · ${ROLE_CN[b.role] || b.role}</figcaption></figure>`;
  }).join('\n');
}

function renderQuestion(q) {
  const parts = [];
  parts.push(`<article class="card" id="q${q.question}" data-q="q${q.question}">`);
  parts.push(`<div class="qhd"><span class="no">Q${q.question}</span><span class="meta">${esc(q.type)} · ${q.score} 分</span><span class="anchor">MD L${q.sourceRefs.mdStartLine}–L${q.sourceRefs.mdEndLine}</span></div>`);
  parts.push(`<div class="stem">\n${renderBlocks(q.stemBlocks)}\n</div>`);
  if (q.options) {
    parts.push(`<div class="options"><div class="olabel">选项（${esc(q.options.kind)}：${esc(q.options.image)}）</div><figure class="fig"><img src="assets/${q.options.image}" width="${q.options.width}" height="${q.options.height}" alt="${esc(q.options.alt)}"><figcaption>${q.options.image} · ${q.options.width}×${q.options.height} · ${ROLE_CN[q.options.role] || q.options.role}</figcaption></figure></div>`);
  }
  if (q.subQuestions.length) {
    parts.push(`<div class="subqs"><div class="olabel">小问（${q.subQuestions.length}）</div>`);
    for (const s of q.subQuestions) {
      parts.push(`<div class="subq" data-no="${s.no}">\n${renderBlocks(s.blocks)}\n</div>`);
    }
    parts.push(`</div>`);
  }
  parts.push(`<section class="solution" aria-label="答案与解析">`);
  parts.push(`<h3>答案</h3>`);
  if (q.answer) parts.push(`<p class="ansline">正确答案 <b>${esc(q.answer)}</b>${q.selectedChoice ? `（解析末「故选${esc(q.selectedChoice)}」）` : ''}</p>`);
  parts.push(renderBlocks(q.answerBlocks));
  parts.push(`<h3>解析</h3>`);
  parts.push(renderBlocks(q.analysisBlocks));
  parts.push(`</section>`);
  parts.push(`<details class="src"><summary>源锚点 / 源缺陷（${q.sourceDefects.length}）</summary><ul class="anchors">${q.sourceRefs.images.map((i) => `<li>${esc(i.file)} · L${i.line} · ${esc(i.section)}${i.item ? '（第' + i.item + '小问）' : ''}</li>`).join('')}</ul><ul class="defects">${q.sourceDefects.map((d) => `<li><b>${esc(d.id)}</b> ${esc(d.text)}</li>`).join('')}</ul></details>`);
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
.card{margin-top:22px;border:1px solid var(--line);background:var(--panel);border-radius:var(--radius);padding:20px 24px 16px;}
.card[hidden]{display:none;}
.qhd{display:flex;align-items:baseline;gap:14px;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:8px;}
.no{font-size:20px;font-weight:700;color:var(--acc);}
.meta{color:var(--dim);font-size:14px;}
.anchor{margin-left:auto;color:var(--dim);font-size:12px;font-family:ui-monospace,Consolas,monospace;}
.txt{margin:8px 0;}
.fig{margin:10px 0 14px;display:block;}
.fig img{max-width:100%;height:auto;background:#fff;border-radius:8px;padding:6px;border:1px solid var(--line);display:block;}
.fig figcaption{margin-top:6px;color:var(--dim);font-size:12px;font-family:ui-monospace,Consolas,monospace;}
.olabel{margin:14px 0 4px;color:var(--dim);font-size:13px;letter-spacing:.04em;}
.options{border:1px dashed var(--line);border-radius:12px;padding:4px 14px 8px;margin:10px 0;}
.subqs{border-left:3px solid var(--acc);padding-left:16px;margin:14px 0;}
.subq{padding:4px 0;border-bottom:1px dashed #1b2942;}
.subq:last-child{border-bottom:0;}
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
    if(h==='q1'||h==='q19'){ q=h; }
    if(h==='q1-a'||h==='q19-a'){ q=h.slice(0,-2); ans=true; }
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
<title>P-209 · 2024 湖北化学 HB-016 · Q1+Q19 图文混排小样</title>
<style>${css}</style>
</head>
<body class="answers-hidden">
<div class="wrap">
<header class="top">
  <p class="kicker">P-209 · v35 隔离小样 · 图文混排验证</p>
  <h1>2024 湖北化学 HB-016 · Q1 + Q19（10 图）</h1>
  <p class="sub">Q1 验「表格选项在图中」· Q19 验「合成路线图 / 条件结构式 / 流程图片段」· 源：真题 Markdown 库 HB-016（只读）</p>
  <div class="bar">
    <div class="seg" role="group" aria-label="答案与解析显示">
      <button id="btn-stem" type="button" aria-pressed="true">只看题面</button>
      <button id="btn-answer" type="button" aria-pressed="false">显示答案与解析</button>
    </div>
    <nav class="seg" aria-label="题目筛选">
      <a href="#all" data-q="all" class="on">Q1 + Q19</a>
      <a href="#q1" data-q="q1">仅 Q1</a>
      <a href="#q19" data-q="q19">仅 Q19</a>
    </nav>
  </div>
</header>
<main>
${questions.map(renderQuestion).join('\n')}
</main>
<footer>数据：data/question-sample-v1.json · 图片：assets/（10 张原图原样拷贝）· 本页离线自包含、不加载外部资源</footer>
</div>
<script>${js}</script>
</body>
</html>
`;
fs.writeFileSync(OUT_HTML, html, 'utf8');

const h = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 16);
console.log('P209_HB016_SAMPLE_BUILD OK');
console.log('data   ', OUT_DATA, h(OUT_DATA), 'questions', questions.length, 'images', inventory.length, 'assetsCopied', copied);
console.log('html   ', OUT_HTML, h(OUT_HTML));
