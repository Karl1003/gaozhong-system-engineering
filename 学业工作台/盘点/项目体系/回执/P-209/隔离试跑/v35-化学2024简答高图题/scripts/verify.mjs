import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE = path.resolve(HERE, '..');
const REPO = path.resolve(HERE, ...Array(8).fill('..'));
const DATA_PATH = path.join(SAMPLE, 'data/question-sample-v1.json');
const HTML_PATH = path.join(SAMPLE, 'index.html');
const ASSETS = path.join(SAMPLE, 'assets');
const REPORT_DIR = path.join(SAMPLE, 'reports');

const SRC_MD_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-016_2024-湖北高考-湖北卷-化学-网页正文.md';
const SRC_IMG_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-016/ext';
const MD = fs.readFileSync(path.join(REPO, SRC_MD_REL), 'utf8');
const SRC_IMG_DIR = path.join(REPO, SRC_IMG_REL);
const FORMULA_ALT = '公式/符号片段（源图，未转写）';
const GEN_DATE = '2027-01-01';

const checks = [];
let passed = 0;
let failed = 0;
function check(name, ok, detail = '') {
  checks.push({ name, pass: !!ok, detail: String(detail).slice(0, 400) });
  if (ok) passed++; else { failed++; console.error('FAIL', name, String(detail).slice(0, 400)); }
}
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const bytes = (p) => fs.statSync(p).size;
const squash = (s) => s.replace(/\s+/g, '');
const uniq = (a) => [...new Set(a)];
const EXPECT_FILES = Array.from({ length: 122 }, (_, i) => { const n = 196 + i; return String(n).padStart(3, '0') + (n === 292 ? '.gif' : '.jpg'); });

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
function lineOf(absIndex) {
  let n = 1;
  for (let i = 0; i < absIndex && i < MD.length; i++) if (MD.charCodeAt(i) === 10) n++;
  return n;
}

const d = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const html = fs.readFileSync(HTML_PATH, 'utf8');
const q17 = d.questions.find((q) => q.question === 17);
const q18 = d.questions.find((q) => q.question === 18);
const inv = d.imageInventory;

function srcRegion(no) {
  const re = /(\d{1,2})题型：(单选题|简答题)\|分值:\s*(\d+)分/g;
  const ms = [...MD.matchAll(re)];
  const i = ms.findIndex((m) => Number(m[1]) === no);
  if (i < 0) throw new Error('source question not found: ' + no);
  const start = ms[i].index + ms[i][0].length;
  const end = i + 1 < ms.length ? ms[i + 1].index : MD.length;
  return { markStart: ms[i].index, start, end, raw: MD.slice(start, end), type: ms[i][2], score: Number(ms[i][3]), count: ms.length };
}
const R = { 17: srcRegion(17), 18: srcRegion(18) };
for (const no of [17, 18]) {
  const raw = R[no].raw;
  const a = raw.indexOf('正确答案');
  const b = raw.indexOf('解析', a + 4);
  R[no].stem = raw.slice(0, a);
  R[no].ans = raw.slice(a + 4, b);
  R[no].ana = raw.slice(b + 2);
}
const stripImgs = (s) => s.replace(/!\[图\]\([^)]*\)/g, '');
const countImgs = (s) => (s.match(/!\[图\]\([^)]*\)/g) || []).length;
const srcFilesInRegion = (from, to) => uniq([...MD.slice(from, to).matchAll(/!\[图\]\(([^)]+)\)/g)].map((m) => path.basename(m[1])));

const flattenBlocks = (q) => {
  const arr = [];
  for (const b of q.stemBlocks) arr.push({ ...b, where: 'stem' });
  for (const b of q.answerBlocks) arr.push({ ...b, where: 'answer' });
  for (const b of q.analysisBlocks) arr.push({ ...b, where: 'analysis' });
  return arr;
};
const textAll = (q) => {
  const arr = [];
  for (const b of q.stemBlocks) if (b.type === 'text') arr.push(b.text);
  for (const b of q.answerBlocks) if (b.type === 'text') arr.push(b.text);
  for (const b of q.analysisBlocks) if (b.type === 'text') arr.push(b.text);
  return arr.join('\n');
};
const fb17 = flattenBlocks(q17);
const fb18 = flattenBlocks(q18);
const allImgBlocks = [...fb17, ...fb18].filter((b) => b.type === 'image');
const refFiles = allImgBlocks.map((b) => b.file);
const sectionFiles = (q, sec) => q[sec + 'Blocks'].filter((b) => b.type === 'image').map((b) => b.file);

// ---------- 结构 ----------
check('01 schema=p209/question-sample/v1 · version=v1 · questions=2 · questionNumbers=[17,18]',
  d.schema === 'p209/question-sample/v1' && d.version === 'v1' && d.questions.length === 2 && JSON.stringify(d.source.questionNumbers) === '[17,18]',
  `schema=${d.schema} version=${d.version} questions=${d.questions.length}`);

check('02 两题题型=简答题、分值=14；简答题无选项（options=null、answer=null、answerKind=reference-answer）',
  q17.type === '简答题' && q17.score === 14 && q18.type === '简答题' && q18.score === 14
  && R[17].type === '简答题' && R[17].score === 14 && R[18].type === '简答题' && R[18].score === 14
  && q17.options === null && q18.options === null && q17.answer === null && q18.answer === null
  && q17.answerKind === 'reference-answer' && q18.answerKind === 'reference-answer',
  `Q17 ${q17.type}/${q17.score} | Q18 ${q18.type}/${q18.score}`);

check('03 源文切分得 19 题（1—19 连续）；Q17 标记在 L125 行内、Q18 标记在 L143 行内、Q19 标记在 L165 行内',
  (() => {
    const ms = [...MD.matchAll(/(\d{1,2})题型：(单选题|简答题)\|分值:\s*(\d+)分/g)];
    return R[17].count === 19 && ms.map((m) => Number(m[1])).join(',') === Array.from({ length: 19 }, (_, i) => i + 1).join(',')
      && lineOf(R[17].markStart) === 125 && lineOf(R[18].markStart) === 143 && lineOf(srcRegion(19).markStart) === 165;
  })(),
  `count=${R[17].count} L17=${lineOf(R[17].markStart)} L18=${lineOf(R[18].markStart)} L19=${lineOf(srcRegion(19).markStart)}`);

// ---------- 图片清单 ----------
const invCount = (no) => inv.filter((x) => x.question === no).length;
check('04 清单 122 张、文件名 196.jpg—317.jpg 连续（292 为 292.gif）；Q17=54、Q18=68（独立扫描源同）',
  inv.length === 122 && inv.map((x) => x.file).join(',') === EXPECT_FILES.join(',') && invCount(17) === 54 && invCount(18) === 68
  && countImgs(R[17].raw) === 54 && countImgs(R[18].raw) === 68 && inv.filter((x) => x.file.endsWith('.gif')).map((x) => x.file).join(',') === '292.gif',
  `inv=${inv.length} q17=${invCount(17)} q18=${invCount(18)} src=${countImgs(R[17].raw)}/${countImgs(R[18].raw)}`);

check('05 清单宽高与独立重测值一致（122/122）',
  inv.every((x) => { const sz = imageSize(fs.readFileSync(path.join(SRC_IMG_DIR, x.file)), x.file); return sz.width === x.width && sz.height === x.height; }),
  inv.filter((x) => { const sz = imageSize(fs.readFileSync(path.join(SRC_IMG_DIR, x.file)), x.file); return sz.width !== x.width || sz.height !== x.height; }).map((x) => x.file).join(',') || '122/122');

check('06 清单 bytes/sha256 与源文件逐字节一致（122/122）',
  inv.every((x) => { const p = path.join(SRC_IMG_DIR, x.file); return fs.existsSync(p) && sha(p) === x.sha256 && bytes(p) === x.bytes; }),
  `${inv.filter((x) => sha(path.join(SRC_IMG_DIR, x.file)) !== x.sha256).length} 不一致`);

check('07 清单 role 分布符合口径（stem-figure 7 / stem-formula 42 / answer-formula 27 / analysis-formula 46）',
  (() => {
    const m = inv.reduce((a, x) => { a[x.role] = (a[x.role] || 0) + 1; return a; }, {});
    const exp = { 'stem-figure': 7, 'stem-formula': 42, 'answer-formula': 27, 'analysis-formula': 46 };
    return JSON.stringify(m, Object.keys(m).sort()) === JSON.stringify(exp, Object.keys(exp).sort());
  })(),
  JSON.stringify(inv.reduce((a, x) => { a[x.role] = (a[x.role] || 0) + 1; return a; }, {})));

const occ = [...MD.matchAll(/!\[图\]\(([^)]+)\)/g)].map((m) => ({ file: path.basename(m[1]), line: lineOf(m.index) }));
check('08 清单 section 分布 = stem 49 / answer 27 / analysis 46；每张 srcLine = 源 MD 实际行号且落在本题源行区间（Q17 L125—143、Q18 L143—165）',
  inv.filter((x) => x.section === 'stem').length === 49 && inv.filter((x) => x.section === 'answer').length === 27 && inv.filter((x) => x.section === 'analysis').length === 46
  && inv.every((x) => {
    const lo = x.question === 17 ? 125 : 143;
    const hi = x.question === 17 ? 143 : 165;
    const hit = occ.filter((o) => o.file === x.file);
    return hit.length === 1 && hit[0].line === x.srcLine && x.srcLine >= lo && x.srcLine <= hi;
  }),
  `stem=${inv.filter((x) => x.section === 'stem').length} answer=${inv.filter((x) => x.section === 'answer').length} analysis=${inv.filter((x) => x.section === 'analysis').length}`);

// ---------- assets ----------
const assetFiles = fs.existsSync(ASSETS) ? fs.readdirSync(ASSETS).sort() : [];
check('09 assets/ 恰为 122 张原图（无多余文件、名字不变）',
  assetFiles.length === 122 && assetFiles.join(',') === EXPECT_FILES.slice().sort().join(','),
  `count=${assetFiles.length}`);

let byteOk = 0;
for (const f of EXPECT_FILES) {
  const a = path.join(ASSETS, f);
  const s = path.join(SRC_IMG_DIR, f);
  if (fs.existsSync(a) && fs.existsSync(s) && sha(a) === sha(s) && bytes(a) === bytes(s)) byteOk++;
}
check('10 assets 122/122 与源逐字节一致（sha256 + 字节数）', byteOk === 122, `${byteOk}/122`);

const totalBytes = assetFiles.reduce((n, f) => n + bytes(path.join(ASSETS, f)), 0);
const invBytes = inv.reduce((n, x) => n + x.bytes, 0);
check('11 assets 总大小 = 清单字节合计且 < 1 MB', totalBytes === invBytes && totalBytes < 1024 * 1024, `${totalBytes} B`);

// ---------- 文档顺序与引用 ----------
const srcRegionFiles = srcFilesInRegion(R[17].start, R[18].end);
check('12 独立扫描源 Q17+Q18 区间得图序 = 196.jpg—317.jpg（122 张，含 292.gif，无重复）',
  srcRegionFiles.length === 122 && srcRegionFiles.join(',') === EXPECT_FILES.join(','),
  `n=${srcRegionFiles.length} first=${srcRegionFiles[0]} last=${srcRegionFiles[srcRegionFiles.length - 1]}`);

check('13 数据块级文档顺序（Q17 题面→答案→解析，再 Q18 同）= 源图序 196—317',
  refFiles.join(',') === EXPECT_FILES.join(','), `blocks=${refFiles.length} first=${refFiles[0]} last=${refFiles[refFiles.length - 1]}`);

check('14 图片引用总数 = 122，无重复、无缺图（块引用 122 = 清单 122），且每张被引图都在 assets/',
  refFiles.length === 122 && uniq(refFiles).length === 122 && refFiles.join(',') === inv.map((x) => x.file).join(',') && refFiles.every((f) => fs.existsSync(path.join(ASSETS, f))),
  `refs=${refFiles.length} unique=${uniq(refFiles).length}`);

check('15 全部图块字段齐全（file/width/height/alt/role/srcLine），alt 非空（>6 字符）、srcLine 为正整数',
  allImgBlocks.every((b) => b.file && Number.isInteger(b.width) && b.width > 0 && Number.isInteger(b.height) && b.height > 0 && typeof b.alt === 'string' && b.alt.length > 6 && typeof b.role === 'string' && b.role.length > 0 && Number.isInteger(b.srcLine) && b.srcLine > 0),
  `blocks=${allImgBlocks.length}`);

const figureFiles = ['205.jpg', '259.jpg', '260.jpg', '261.jpg', '262.jpg', '263.jpg', '274.jpg'];
check('16 alt 口径：7 张图（205/259/260/261/262/263/274）alt 以「据图面：」开头，其余 115 张统一为「公式/符号片段（源图，未转写）」',
  inv.filter((x) => figureFiles.includes(x.file)).every((x) => x.alt.startsWith('据图面：'))
  && inv.filter((x) => !figureFiles.includes(x.file)).every((x) => x.alt === FORMULA_ALT)
  && inv.filter((x) => !figureFiles.includes(x.file)).length === 115,
  `据图面=${inv.filter((x) => x.alt.startsWith('据图面：')).length} 统一=${inv.filter((x) => x.alt === FORMULA_ALT).length}`);

// ---------- Q17 ----------
const q17StemImgs = sectionFiles(q17, 'stem');
const q17AnsImgs = sectionFiles(q17, 'answer');
const q17AnaImgs = sectionFiles(q17, 'analysis');
check('17 Q17 图数 54 = 题面 24（196—219）+ 答案 8（220—227）+ 解析 22（228—249），三段逐张对齐',
  q17StemImgs.join(',') === EXPECT_FILES.slice(0, 24).join(',')
  && q17AnsImgs.join(',') === EXPECT_FILES.slice(24, 32).join(',')
  && q17AnaImgs.join(',') === EXPECT_FILES.slice(32, 54).join(',')
  && q17.counts.stem === 24 && q17.counts.answer === 8 && q17.counts.analysis === 22 && q17.counts.total === 54,
  `stem=${q17StemImgs.length} ans=${q17AnsImgs.length} ana=${q17AnaImgs.length}`);

check('18 Q17 小问标签 =（1）（2）（3）；题面文本含「反应I：」「反应II：」「回答下列问题：」「图1」「图2」；首块为文本「用」、次块为 196 图、末块为「其原因是」空栏文本',
  q17.subquestions.join(',') === '（1）,（2）,（3）'
  && q17.stemBlocks[0].type === 'text' && q17.stemBlocks[0].text === '用'
  && q17.stemBlocks[1].type === 'image' && q17.stemBlocks[1].file === '196.jpg'
  && ['反应I：', '反应II：', '回答下列问题：', '图1', '图2'].every((k) => q17.stemBlocks.some((b) => b.type === 'text' && b.text.includes(k))),
  `sub=${q17.subquestions.join('')} first=${q17.stemBlocks[0].type}/${q17.stemBlocks[0].text}`);

// ---------- Q18 ----------
const q18StemImgs = sectionFiles(q18, 'stem');
const q18AnsImgs = sectionFiles(q18, 'answer');
const q18AnaImgs = sectionFiles(q18, 'analysis');
check('19 Q18 图数 68 = 题面 25（250—274）+ 答案 19（275—293，含 292.gif）+ 解析 24（294—317），三段逐张对齐',
  q18StemImgs.join(',') === EXPECT_FILES.slice(54, 79).join(',')
  && q18AnsImgs.join(',') === EXPECT_FILES.slice(79, 98).join(',')
  && q18AnaImgs.join(',') === EXPECT_FILES.slice(98, 122).join(',')
  && q18.counts.stem === 25 && q18.counts.answer === 19 && q18.counts.analysis === 24 && q18.counts.total === 68,
  `stem=${q18StemImgs.length} ans=${q18AnsImgs.length} ana=${q18AnaImgs.length}`);

check('20 Q18 小问标签 =（1）（2）（3）（4）；题面文本含「室温下进行了实验I~IV」「实验V中」；首块为文本「学习小组为探究」、题面倒二块为 274 图、末块为（4）文本',
  q18.subquestions.join(',') === '（1）,（2）,（3）,（4）'
  && q18.stemBlocks[0].type === 'text' && q18.stemBlocks[0].text === '学习小组为探究'
  && q18.stemBlocks[q18.stemBlocks.length - 2].type === 'image' && q18.stemBlocks[q18.stemBlocks.length - 2].file === '274.jpg'
  && q18.stemBlocks[q18.stemBlocks.length - 1].type === 'text' && q18.stemBlocks[q18.stemBlocks.length - 1].text.startsWith('（4）实验V中')
  && ['室温下进行了实验I~IV', '实验V中'].every((k) => q18.stemBlocks.some((b) => b.type === 'text' && b.text.includes(k))),
  `sub=${q18.subquestions.join('')} last=${q18.stemBlocks[q18.stemBlocks.length - 1].type}`);

// ---------- 答案与解析 ----------
const q17AnsTxt = q17.answerBlocks.filter((b) => b.type === 'text').map((b) => b.text);
const q18AnsTxt = q18.answerBlocks.filter((b) => b.type === 'text').map((b) => b.text);
check('21 Q17 参考答案含（1）（2）（3）小问文本；含「速率不变至」「产率接近100%」「所以化学反应速率不变」；答案块 17、解析块 45',
  ['（1）', '（2）', '（3）'].every((k) => q17AnsTxt.some((t) => t.startsWith(k)))
  && q17AnsTxt.some((t) => t.includes('速率不变至')) && q17AnsTxt.some((t) => t.includes('产率接近100%')) && q17AnsTxt.some((t) => t.includes('所以化学反应速率不变'))
  && q17.answerBlocks.length === 17 && q17.analysisBlocks.length === 45,
  `ansBlocks=${q17.answerBlocks.length} anaBlocks=${q17.analysisBlocks.length}`);

const q18AnaTxt = q18.analysisBlocks.filter((b) => b.type === 'text').map((b) => b.text);
check('22 Q18 参考答案含（1）—（4）小问；含「b、c；」「上述反应能够正向进行.」；解析有（1）（2）（4）无（3），analysisGapNote 显式提示缺（3）',
  ['（1）', '（2）', '（3）', '（4）'].every((k) => q18AnsTxt.some((t) => t.startsWith(k)))
  && q18AnsTxt.some((t) => t.startsWith('（1）b、c；')) && q18AnsTxt.some((t) => t.includes('上述反应能够正向进行.'))
  && q18AnsTxt.some((t) => t.includes('（3）实验Ⅲ的现象表明'))
  && q18AnaTxt.some((t) => t.startsWith('（1）')) && q18AnaTxt.some((t) => t.startsWith('（2）')) && q18AnaTxt.some((t) => t.startsWith('（4）'))
  && !q18AnaTxt.some((t) => t.startsWith('（3）'))
  && typeof q18.analysisGapNote === 'string' && q18.analysisGapNote.includes('缺（3）') && q18.analysisGapNote.includes('未臆补')
  && q17.analysisGapNote === undefined,
  `gapNote=${q18.analysisGapNote}`);

// ---------- 逐字重建 ----------
const act17 = squash(textAll(q17));
const exp17 = squash(stripImgs(R[17].stem) + stripImgs(R[17].ans) + stripImgs(R[17].ana));
check('23 Q17 文本块去图去标记后 = 源段逐字（squash 后相等）',
  act17 === exp17, `act=${act17.length} src=${exp17.length}`);
const act18 = squash(textAll(q18));
const exp18 = squash(stripImgs(R[18].stem) + stripImgs(R[18].ans) + stripImgs(R[18].ana));
check('24 Q18 文本块去图去标记后 = 源段逐字（squash 后相等）',
  act18 === exp18, `act=${act18.length} src=${exp18.length}`);

check('25 源锚点：Q17 L125—143（stem L125 / answer L131 / analysis L137）；Q18 L143—165（stem L143 / answer L151 / analysis L159）；偏移单调且在块内',
  q17.sourceRefs.mdStartLine === 125 && q17.sourceRefs.mdEndLine === 143 && q18.sourceRefs.mdStartLine === 143 && q18.sourceRefs.mdEndLine === 165
  && q17.sourceRefs.anchors.stem.line === 125 && q17.sourceRefs.anchors.answer.line === 131 && q17.sourceRefs.anchors.analysis.line === 137
  && q18.sourceRefs.anchors.stem.line === 143 && q18.sourceRefs.anchors.answer.line === 151 && q18.sourceRefs.anchors.analysis.line === 159
  && [q17, q18].every((q) => {
    const a = q.sourceRefs.anchors;
    return q.sourceRefs.mdStartOffset <= a.stem.offset && a.stem.offset < a.answer.offset && a.answer.offset < a.analysis.offset && a.analysis.offset < q.sourceRefs.mdEndOffset;
  })
  && lineOf(q17.sourceRefs.mdStartOffset) === 125 && lineOf(q18.sourceRefs.mdStartOffset) === 143,
  `Q17 L${q17.sourceRefs.mdStartLine}–L${q17.sourceRefs.mdEndLine} anchors=${Object.values(q17.sourceRefs.anchors).map((x) => x.line).join('/')} | Q18 L${q18.sourceRefs.mdStartLine}–L${q18.sourceRefs.mdEndLine} anchors=${Object.values(q18.sourceRefs.anchors).map((x) => x.line).join('/')}`);

check('26 源缺陷条目结构完整（id/where/kind/text 非空；id 唯一按题编号）：Q17=7 条 Q18=7 条',
  [...q17.sourceDefects, ...q18.sourceDefects].every((x) => x.id && x.where && x.kind && x.text && x.text.length > 10)
  && q17.sourceDefects.map((x) => x.id).join(',') === Array.from({ length: 7 }, (_, i) => 'Q17-D' + (i + 1)).join(',')
  && q18.sourceDefects.map((x) => x.id).join(',') === Array.from({ length: 7 }, (_, i) => 'Q18-D' + (i + 1)).join(','),
  q17.sourceDefects.map((x) => x.id + '/' + x.kind).join(' ') + ' | ' + q18.sourceDefects.map((x) => x.id + '/' + x.kind).join(' '));

const d17 = q17.sourceDefects.map((x) => x.text).join('|');
check('27 Q17 源缺陷登记到位：边界粘连、正确答案/解析标记粘连、反应式粘连、图2合图位置、小问编号③、OCR「反应、Ⅱ」「客积」「己全部消耗」、答案①②③连排',
  ['正确答案', '解析', '反应I：![198]反应II：![199]', '图2', '①、②、③', '反应、Ⅱ', '客积', '己全部消耗', '①![224]②', '![195]'].every((k) => d17.includes(k)),
  d17.slice(0, 120));

const d18 = q18.sourceDefects.map((x) => x.text).join('|');
check('28 Q18 源缺陷登记到位：边界粘连、正确答案/解析标记粘连、263 表图接 d．![262]、实验V vs 实验IV、解析缺（3）、英文句点「正向进行.」、CoSO4 纯文本',
  ['正确答案', '293', '![263]', 'd．![262]', '实验V', '实验 IV', '缺（3）', '正向进行.', 'CoSO4', '![317]'].every((k) => d18.includes(k)),
  d18.slice(0, 120));

check('29 卷级缺陷：源 MD 头 `images: 325` 与正文说明行「配图：0」矛盾已登记；policy 声明原样保留/未臆补/不改写',
  d.sourceDefects.length === 1 && d.sourceDefects[0].text.includes('配图：0') && d.sourceDefects[0].text.includes('images: 325')
  && /原样拷贝|原样保留/.test(d.source.policy) && /不臆补/.test(d.source.policy) && /不改写/.test(d.source.policy)
  && /原样保留|未臆补|未改文字|只登记/.test([...q17.sourceDefects, ...q18.sourceDefects].map((x) => x.text).join('|')),
  d.sourceDefects.map((x) => x.id).join(','));

// ---------- 人工复核 ----------
const rev17 = q17.needsHumanReview;
const rev18 = q18.needsHumanReview;
const singleFiles = [...rev17, ...rev18].filter((r) => r.file).map((r) => r.file);
const groupFilesAll = [...rev17, ...rev18].filter((r) => !r.file).flatMap((r) => r.files);
check('30 needsHumanReview 单图 7 条 = 205/259/260/261/262/263/274；组 2 条（Q17 53 张 + Q18 62 张）；并集覆盖 122 张不重不漏',
  singleFiles.join(',') === '205.jpg,259.jpg,260.jpg,261.jpg,262.jpg,263.jpg,274.jpg'
  && rev17.filter((r) => !r.file).length === 1 && rev17.filter((r) => !r.file)[0].count === 53
  && rev18.filter((r) => !r.file).length === 1 && rev18.filter((r) => !r.file)[0].count === 62
  && uniq([...singleFiles, ...groupFilesAll]).length === 122 && singleFiles.length === 7 && groupFilesAll.length === 115,
  `singles=${singleFiles.length} group=${groupFilesAll.length} union=${uniq([...singleFiles, ...groupFilesAll]).length}`);

check('31 needsHumanReview 条目有 kind 与 reason：单图 kind=figure；组 kind=formula-fragments 且 reason 含「高图题公式片段未逐张转写」',
  [...rev17, ...rev18].every((r) => r.kind && r.reason && r.reason.length > 10)
  && [...rev17, ...rev18].filter((r) => r.file).every((r) => r.kind === 'figure')
  && [...rev17, ...rev18].filter((r) => !r.file).every((r) => r.kind === 'formula-fragments' && r.reason.includes('高图题公式片段未逐张转写')),
  [...rev17, ...rev18].map((r) => (r.file || 'GROUP') + '/' + r.kind).join(' '));

// ---------- HTML ----------
const imgsInHtml = [...html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
check('32 index.html 存在且恰含 122 个 <img>，src 全为 assets/ 相对路径（jpg/gif）',
  fs.existsSync(HTML_PATH) && imgsInHtml.length === 122 && imgsInHtml.every((s) => /^assets\/\d{3}\.(jpg|gif)$/.test(s)),
  `refs=${imgsInHtml.length}`);

check('33 HTML 图序 = assets/196.jpg … assets/317.jpg（292.gif 在列，与源一致）',
  imgsInHtml.join(',') === EXPECT_FILES.map((f) => 'assets/' + f).join(','),
  `${imgsInHtml[0]} … ${imgsInHtml[imgsInHtml.length - 1]}`);

const art17 = html.slice(html.indexOf('id="q17"'), html.indexOf('id="q18"'));
const art18 = html.slice(html.indexOf('id="q18"'));
const [body17, sol17] = art17.split('<section class="solution"');
const [body18, sol18] = art18.split('<section class="solution"');
const cnt = (s) => (s.match(/<img\b/g) || []).length;
check('34 HTML 分区计数：#q17 54 图（题面 24、答案+解析 30）、#q18 68 图（题面 25、答案+解析 43）；简答题无选项容器 class="opt"',
  cnt(body17) === 24 && cnt(sol17) === 30 && cnt(body18) === 25 && cnt(sol18) === 43
  && cnt(art17) === 54 && cnt(art18) === 68
  && (html.match(/class="opt"/g) || []).length === 0,
  `q17 body=${cnt(body17)} sol=${cnt(sol17)} | q18 body=${cnt(body18)} sol=${cnt(sol18)}`);

check('35 HTML 无外链/外部资源：无 http(s)://、无 <link>、无外链 script、无 @import、无 url(http)、无协议相对 src/href',
  !/https?:\/\//i.test(html) && !/<link\b/i.test(html) && !/<script[^>]+\bsrc=/i.test(html) && !/@import/i.test(html) && !/url\(\s*['"]?https?:/i.test(html) && !/(src|href)\s*=\s*["']\/\//i.test(html),
  `len=${html.length}`);

check('36 HTML 无 base64 内嵌图（data:image）',
  !/data:image/i.test(html), 'no data:image');

check('37 HTML 双态开关存在且默认隐藏答案：body.answers-hidden、只看题面/显示答案与解析、aria-pressed、classList.toggle',
  html.includes('只看题面') && html.includes('显示答案与解析') && /<body class="answers-hidden">/.test(html)
  && html.includes("classList.toggle('answers-hidden'") && html.includes('aria-pressed') && html.includes('.answers-hidden .solution{display:none;}'),
  'default hidden');

check('38 HTML hash 路由：#all / #q17 / #q18 及 -a 答案态（#q17-a/#q18-a/#all-a），题筛选链接 data-q=all/q17/q18',
  ["h==='q17'||h==='q18'", "h==='q17-a'||h==='q18-a'", "h==='all-a'"].every((s) => html.includes(s))
  && html.includes('href="#all" data-q="all"') && html.includes('href="#q17" data-q="q17"') && html.includes('href="#q18" data-q="q18"')
  && html.includes('gapnote') && html.includes('源解析只给（1）（2）（4），缺（3）的解析'),
  'routes ok + gapnote');

check('39 HTML 122 个 img 的 width/height/alt 属性与数据一致',
  (() => {
    const ws = [...html.matchAll(/<img\b[^>]*\bsrc="assets\/([^"]+)"[^>]*\bwidth="(\d+)"[^>]*\bheight="(\d+)"[^>]*\balt="([^"]*)"/g)];
    if (ws.length !== 122) return false;
    const byFile = new Map(inv.map((x) => [x.file, x]));
    const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
    return ws.every((m) => { const e = byFile.get(m[1]); return e && Number(m[2]) === e.width && Number(m[3]) === e.height && unesc(m[4]) === e.alt; });
  })(),
  '122 img attrs');

check('40 HTML 122 个 figure 且 figcaption = 「file · W×H · role 中文名」（与数据逐张一致，含 292.gif）',
  (() => {
    const caps = [...html.matchAll(/<figcaption>(\d{3}\.(?:jpg|gif)) · (\d+)×(\d+) · ([^<]*)<\/figcaption>/g)];
    if (caps.length !== 122) return false;
    const byFile = new Map(inv.map((x) => [x.file, x]));
    return caps.every((m) => { const e = byFile.get(m[1]); return e && Number(m[2]) === e.width && Number(m[3]) === e.height && m[4] === (d.source.roleDefinitions[e.role] || e.role); });
  })(),
  'figcaptions 122');

check('41 题面/答案/解析标题与题面图序：Q17 题面末块为原因空栏文本、答案含「参考答案」「解析」双标题；页面无选项 ABCD 容器',
  html.includes('<h3>参考答案</h3>') && html.includes('<h3>解析</h3>')
  && q17.stemBlocks[q17.stemBlocks.length - 1].type === 'text'
  && q17.stemBlocks[q17.stemBlocks.length - 1].text.includes('其原因是______________________。'),
  `q17 last=${q17.stemBlocks[q17.stemBlocks.length - 1].text.slice(0, 30)}`);

// ---------- 确定性 ----------
const dataSha0 = sha(DATA_PATH), htmlSha0 = sha(HTML_PATH), assetSha0 = EXPECT_FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
execFileSync(process.execPath, [path.join(HERE, 'build.mjs')], { stdio: 'pipe' });
const dataSha1 = sha(DATA_PATH), htmlSha1 = sha(HTML_PATH), assetSha1 = EXPECT_FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
execFileSync(process.execPath, [path.join(HERE, 'build.mjs')], { stdio: 'pipe' });
const dataSha2 = sha(DATA_PATH), htmlSha2 = sha(HTML_PATH), assetSha2 = EXPECT_FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
check('42 确定性：两次重建 data / index.html / assets(122) 哈希一致',
  dataSha0 === dataSha1 && dataSha1 === dataSha2 && htmlSha0 === htmlSha1 && htmlSha1 === htmlSha2 && assetSha0 === assetSha1 && assetSha1 === assetSha2,
  `data=${dataSha2.slice(0, 12)} html=${htmlSha2.slice(0, 12)} assets=${crypto.createHash('sha256').update(assetSha2).digest('hex').slice(0, 12)}`);

// ---------- 证据（不计入断言） ----------
const evidence = [];
{
  const shots = ['edge-q17.png', 'edge-q18-answers.png'];
  const have = shots.filter((f) => fs.existsSync(path.join(REPORT_DIR, f)) && bytes(path.join(REPORT_DIR, f)) > 5000);
  evidence.push({ name: 'E1 Edge 无头渲染证据图（Q17 题面态 / Q18 答案态）', pass: have.length === shots.length, detail: have.length ? have.join(', ') : '未生成（见 README 说明）' });
}

fs.mkdirSync(REPORT_DIR, { recursive: true });
const result = failed === 0 ? 'PASS' : 'FAIL';
const report = {
  schema: 'p209/question-sample-verify/v1',
  generatedAt: GEN_DATE,
  result,
  passed,
  failed,
  total: passed + failed,
  summary: {
    questions: 2,
    images: inv.length,
    imagesQ17: invCount(17),
    imagesQ18: invCount(18),
    assetsTotalBytes: totalBytes,
    textCharsQ17: act17.length,
    textCharsQ18: act18.length,
    defects: { total: d.sourceDefects.length + q17.sourceDefects.length + q18.sourceDefects.length, sourceLevel: d.sourceDefects.length, q17: q17.sourceDefects.length, q18: q18.sourceDefects.length },
    needsHumanReview: { entries: rev17.length + rev18.length, singleImages: singleFiles.length, groupEntries: 2, groupFiles: groupFilesAll.length },
    dataSha256: dataSha2,
    htmlSha256: htmlSha2,
  },
  checks,
  evidence,
};
fs.writeFileSync(path.join(REPORT_DIR, 'verify-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`P209_HB016_FREE_VERIFY ${result} ${passed}/${passed + failed}`);
console.log(`evidence: ${evidence.map((e) => `${e.name}=${e.pass ? 'PASS' : 'MISSING'}`).join(' ; ')}`);
if (failed) process.exit(1);
