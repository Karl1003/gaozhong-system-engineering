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
const pad3 = (n) => String(n).padStart(3, '0') + '.jpg';
const EXPECT_FILES = Array.from({ length: 73 }, (_, i) => pad3(93 + i));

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
const q13 = d.questions.find((q) => q.question === 13);
const q14 = d.questions.find((q) => q.question === 14);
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
const R = { 13: srcRegion(13), 14: srcRegion(14) };
for (const no of [13, 14]) {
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
  for (const it of q.options.items) for (const b of it.blocks) arr.push({ ...b, where: 'options', option: it.label });
  for (const b of q.answerBlocks) arr.push({ ...b, where: 'answer' });
  for (const b of q.analysisBlocks) arr.push({ ...b, where: 'analysis' });
  return arr;
};
const textAll = (q) => {
  const arr = [];
  for (const b of q.stemBlocks) if (b.type === 'text') arr.push(b.text);
  for (const it of q.options.items) for (const b of it.blocks) if (b.type === 'text') arr.push(b.text);
  for (const b of q.answerBlocks) if (b.type === 'text') arr.push(b.text);
  for (const b of q.analysisBlocks) if (b.type === 'text') arr.push(b.text);
  return arr.join('\n');
};
const fb13 = flattenBlocks(q13);
const fb14 = flattenBlocks(q14);
const allImgBlocks = [...fb13, ...fb14].filter((b) => b.type === 'image');
const refFiles = allImgBlocks.map((b) => b.file);

// ---------- 结构 ----------
check('01 schema=p209/question-sample/v1 · version=v1 · questions=2 · questionNumbers=[13,14]',
  d.schema === 'p209/question-sample/v1' && d.version === 'v1' && d.questions.length === 2 && JSON.stringify(d.source.questionNumbers) === '[13,14]',
  `schema=${d.schema} version=${d.version} questions=${d.questions.length}`);

check('02 两题题型=单选题、分值=3，且与源题号标记一致',
  q13.type === '单选题' && q13.score === 3 && q14.type === '单选题' && q14.score === 3 && R[13].type === '单选题' && R[13].score === 3 && R[14].type === '单选题' && R[14].score === 3,
  `Q13 ${q13.type}/${q13.score} | Q14 ${q14.type}/${q14.score}`);

check('03 源文切分得 19 题（1—19 连续）；Q13 标记在 L77 行内、Q14 标记在 L81 行内、Q15 标记在 L85 行内',
  (() => {
    const ms = [...MD.matchAll(/(\d{1,2})题型：(单选题|简答题)\|分值:\s*(\d+)分/g)];
    return R[13].count === 19 && ms.map((m) => Number(m[1])).join(',') === Array.from({ length: 19 }, (_, i) => i + 1).join(',')
      && lineOf(R[13].markStart) === 77 && lineOf(R[14].markStart) === 81 && lineOf(srcRegion(15).markStart) === 85;
  })(),
  `count=${R[13].count} L13=${lineOf(R[13].markStart)} L14=${lineOf(R[14].markStart)} L15=${lineOf(srcRegion(15).markStart)}`);

// ---------- 图片清单 ----------
const invCount = (no) => inv.filter((x) => x.question === no).length;
check('04 清单 73 张、文件名 093.jpg—165.jpg 连续；Q13=36、Q14=37（独立扫描源：Q13 区间 36 张、Q14 区间 37 张）',
  inv.length === 73 && inv.map((x) => x.file).join(',') === EXPECT_FILES.join(',') && invCount(13) === 36 && invCount(14) === 37
  && countImgs(R[13].raw) === 36 && countImgs(R[14].raw) === 37,
  `inv=${inv.length} q13=${invCount(13)} q14=${invCount(14)} src=${countImgs(R[13].raw)}/${countImgs(R[14].raw)}`);

check('05 清单宽高与独立重测值一致（73/73）',
  inv.every((x) => { const sz = imageSize(fs.readFileSync(path.join(SRC_IMG_DIR, x.file)), x.file); return sz.width === x.width && sz.height === x.height; }),
  inv.filter((x) => { const sz = imageSize(fs.readFileSync(path.join(SRC_IMG_DIR, x.file)), x.file); return sz.width !== x.width || sz.height !== x.height; }).map((x) => x.file).join(',') || '73/73');

check('06 清单 bytes/sha256 与源文件逐字节一致（73/73）',
  inv.every((x) => { const p = path.join(SRC_IMG_DIR, x.file); return fs.existsSync(p) && sha(p) === x.sha256 && bytes(p) === x.bytes; }),
  `${inv.filter((x) => sha(path.join(SRC_IMG_DIR, x.file)) !== x.sha256).length} 不一致`);

check('07 清单 role 分布符合口径（stem-figure 2 / stem-formula 18 / option-formula 12 / option-equation 2 / analysis-formula 33 / analysis-structure 4 / analysis-equation 2）',
  (() => {
    const m = inv.reduce((a, x) => { a[x.role] = (a[x.role] || 0) + 1; return a; }, {});
    const exp = { 'stem-figure': 2, 'stem-formula': 18, 'option-formula': 12, 'option-equation': 2, 'analysis-formula': 33, 'analysis-structure': 4, 'analysis-equation': 2 };
    return JSON.stringify(m, Object.keys(m).sort()) === JSON.stringify(exp, Object.keys(exp).sort());
  })(),
  JSON.stringify(inv.reduce((a, x) => { a[x.role] = (a[x.role] || 0) + 1; return a; }, {})));

const occ = [...MD.matchAll(/!\[图\]\(([^)]+)\)/g)].map((m) => ({ file: path.basename(m[1]), line: lineOf(m.index) }));
check('08 清单 section 分布 = stem 20 / options 14 / analysis 39；每张 srcLine = 该图在源 MD 的实际行号、且落在本题源行区间（Q13 L77—81、Q14 L81—85）',
  inv.filter((x) => x.section === 'stem').length === 20 && inv.filter((x) => x.section === 'options').length === 14 && inv.filter((x) => x.section === 'analysis').length === 39
  && inv.every((x) => {
    const lo = x.question === 13 ? 77 : 81;
    const hi = x.question === 13 ? 81 : 85;
    const hit = occ.filter((o) => o.file === x.file);
    return hit.length === 1 && hit[0].line === x.srcLine && x.srcLine >= lo && x.srcLine <= hi;
  }),
  `stem=${inv.filter((x) => x.section === 'stem').length} options=${inv.filter((x) => x.section === 'options').length} analysis=${inv.filter((x) => x.section === 'analysis').length}`);

// ---------- assets ----------
const assetFiles = fs.existsSync(ASSETS) ? fs.readdirSync(ASSETS).sort() : [];
check('09 assets/ 恰为 73 张原图（无多余文件、名字不变）',
  assetFiles.length === 73 && assetFiles.join(',') === EXPECT_FILES.slice().sort().join(','),
  `count=${assetFiles.length}`);

let byteOk = 0;
for (const f of EXPECT_FILES) {
  const a = path.join(ASSETS, f);
  const s = path.join(SRC_IMG_DIR, f);
  if (fs.existsSync(a) && fs.existsSync(s) && sha(a) === sha(s) && bytes(a) === bytes(s)) byteOk++;
}
check('10 assets 73/73 与源逐字节一致（sha256 + 字节数）', byteOk === 73, `${byteOk}/73`);

const totalBytes = assetFiles.reduce((n, f) => n + bytes(path.join(ASSETS, f)), 0);
const invBytes = inv.reduce((n, x) => n + x.bytes, 0);
check('11 assets 总大小 = 清单字节合计且 < 1 MB', totalBytes === invBytes && totalBytes < 1024 * 1024, `${totalBytes} B`);

// ---------- 文档顺序与引用 ----------
const srcRegionFiles = srcFilesInRegion(R[13].start, R[14].end);
check('12 独立扫描源 Q13+Q14 区间得图序 = 093.jpg—165.jpg（73 张，无重复）',
  srcRegionFiles.length === 73 && srcRegionFiles.join(',') === EXPECT_FILES.join(','),
  `n=${srcRegionFiles.length} first=${srcRegionFiles[0]} last=${srcRegionFiles[srcRegionFiles.length - 1]}`);

check('13 数据块级文档顺序（Q13 题面→选项→答案→解析，再 Q14 同）= 源图序 093—165',
  refFiles.join(',') === EXPECT_FILES.join(','), `blocks=${refFiles.length} first=${refFiles[0]} last=${refFiles[refFiles.length - 1]}`);

check('14 图片引用总数 = 73，无重复、无缺图（块引用 73 = 清单 73），且每张被引图都在 assets/',
  refFiles.length === 73 && uniq(refFiles).length === 73 && refFiles.join(',') === inv.map((x) => x.file).join(',') && refFiles.every((f) => fs.existsSync(path.join(ASSETS, f))),
  `refs=${refFiles.length} unique=${uniq(refFiles).length}`);

check('15 全部图块字段齐全（file/width/height/alt/role/srcLine），alt 非空（>6 字符）、srcLine 为正整数',
  allImgBlocks.every((b) => b.file && Number.isInteger(b.width) && b.width > 0 && Number.isInteger(b.height) && b.height > 0 && typeof b.alt === 'string' && b.alt.length > 6 && typeof b.role === 'string' && b.role.length > 0 && Number.isInteger(b.srcLine) && b.srcLine > 0),
  `blocks=${allImgBlocks.length}`);

const figureAltFiles = ['100.jpg', '140.jpg', '147.jpg', '149.jpg', '150.jpg', '152.jpg'];
check('16 alt 口径：6 张图/结构式 alt 以「据图面：」开头（100/140/147/149/150/152），其余 67 张统一为「公式/符号片段（源图，未转写）」',
  inv.filter((x) => figureAltFiles.includes(x.file)).every((x) => x.alt.startsWith('据图面：'))
  && inv.filter((x) => !figureAltFiles.includes(x.file)).every((x) => x.alt === FORMULA_ALT)
  && inv.filter((x) => !figureAltFiles.includes(x.file)).length === 67,
  `据图面=${inv.filter((x) => x.alt.startsWith('据图面：')).length} 统一=${inv.filter((x) => x.alt === FORMULA_ALT).length}`);

// ---------- Q13 ----------
const q13StemImgs = q13.stemBlocks.filter((b) => b.type === 'image').map((b) => b.file);
check('17 Q13 题面 8 图 = 093—100，首块为 093 图、末块为 100 图（在「下列说法错误的是（ ）」之后），无图丢在选项外',
  q13StemImgs.length === 8 && q13StemImgs.join(',') === EXPECT_FILES.slice(0, 8).join(',')
  && q13.stemBlocks[0].type === 'image' && q13.stemBlocks[0].file === '093.jpg'
  && q13.stemBlocks[q13.stemBlocks.length - 1].type === 'image' && q13.stemBlocks[q13.stemBlocks.length - 1].file === '100.jpg'
  && q13.stemBlocks.some((b) => b.type === 'text' && b.text.endsWith('下列说法错误的是（ ）')),
  q13StemImgs.join(','));

check('18 Q13 选项 4 项 A—D，行内图文：A→101,102；B→103,104；C→105,106；D→107,108,109；每项首块为以本项字母开头的文本块',
  q13.options.kind === 'inline-options' && q13.options.items.map((i) => i.label).join(',') === 'A,B,C,D'
  && q13.options.items.map((i) => i.blocks.filter((b) => b.type === 'image').map((b) => b.file).join('+')).join('|') === '101.jpg+102.jpg|103.jpg+104.jpg|105.jpg+106.jpg|107.jpg+108.jpg+109.jpg'
  && q13.options.items.every((i) => i.blocks[0].type === 'text' && i.blocks[0].text.startsWith(i.label)),
  q13.options.items.map((i) => i.label + '→' + i.blocks.filter((b) => b.type === 'image').map((b) => b.file).join('+')).join(' | '));

check('19 Q14 题面 12 图 = 129—140（末块为 140 图，位于「（ ）」之后）；选项 4 项 A—D：A→141；B→142,143；C→144；D→145',
  q14.stemBlocks.filter((b) => b.type === 'image').map((b) => b.file).join(',') === EXPECT_FILES.slice(36, 48).join(',')
  && q14.stemBlocks[q14.stemBlocks.length - 1].file === '140.jpg'
  && q14.options.kind === 'inline-options' && q14.options.items.map((i) => i.label).join(',') === 'A,B,C,D'
  && q14.options.items.map((i) => i.blocks.filter((b) => b.type === 'image').map((b) => b.file).join('+')).join('|') === '141.jpg|142.jpg+143.jpg|144.jpg|145.jpg'
  && q14.options.items.every((i) => i.blocks[0].type === 'text' && i.blocks[0].text.startsWith(i.label)),
  q14.options.items.map((i) => i.label + '→' + i.blocks.filter((b) => b.type === 'image').map((b) => b.file).join('+')).join(' | '));

// ---------- 答案 ----------
check('20 答案字母与源「正确答案」字段一致：Q13=C、Q14=B；均为 A—D 单字母；selectedChoice=「故选X」同字母',
  /^[A-D]$/.test(q13.answer) && /^[A-D]$/.test(q14.answer) && q13.answer === 'C' && q14.answer === 'B'
  && q13.answer === R[13].ans.trim() && q14.answer === R[14].ans.trim()
  && q13.selectedChoice === q13.answer && q14.selectedChoice === q14.answer,
  `Q13 ${q13.answer}/${q13.selectedChoice} (src ${JSON.stringify(R[13].ans.trim())}) | Q14 ${q14.answer}/${q14.selectedChoice} (src ${JSON.stringify(R[14].ans.trim())})`);

check('21 answerBlocks：Q13=[text「C」@L77]、Q14=[text「B」@L81]，与答案字母一致',
  q13.answerBlocks.length === 1 && q13.answerBlocks[0].type === 'text' && q13.answerBlocks[0].text === 'C' && q13.answerBlocks[0].srcLine === 77
  && q14.answerBlocks.length === 1 && q14.answerBlocks[0].type === 'text' && q14.answerBlocks[0].text === 'B' && q14.answerBlocks[0].srcLine === 81,
  JSON.stringify([q13.answerBlocks, q14.answerBlocks]));

const q13AnaImgs = q13.analysisBlocks.filter((b) => b.type === 'image').map((b) => b.file);
check('22 Q13 解析 19 图 = 110—128；文本含 A、/B、/C、/D、 段首；首文本=「本题考查了溶液中的离子浓度分布及浓度比较…」；末文本含「故选C」',
  q13AnaImgs.length === 19 && q13AnaImgs.join(',') === EXPECT_FILES.slice(17, 36).join(',')
  && ['A、', 'B、', 'C、', 'D、'].every((p) => q13.analysisBlocks.some((b) => b.type === 'text' && b.text.startsWith(p)))
  && q13.analysisBlocks.filter((b) => b.type === 'text')[0].text.startsWith('本题考查了溶液中的离子浓度分布及浓度比较')
  && q13.analysisBlocks[q13.analysisBlocks.length - 1].text.includes('故选C'),
  `imgs=${q13AnaImgs.length} first=${q13AnaImgs[0]} last=${q13AnaImgs[q13AnaImgs.length - 1]}`);

const q14AnaImgs = q14.analysisBlocks.filter((b) => b.type === 'image').map((b) => b.file);
check('23 Q14 解析 20 图 = 146—165；文本含 A、/B、/C、/D、 段首；C 项=「C、见分析，正确」；末文本含「故选B」',
  q14AnaImgs.length === 20 && q14AnaImgs.join(',') === EXPECT_FILES.slice(53, 73).join(',')
  && ['A、', 'B、', 'C、', 'D、'].every((p) => q14.analysisBlocks.some((b) => b.type === 'text' && b.text.startsWith(p)))
  && q14.analysisBlocks.some((b) => b.type === 'text' && b.text === 'C、见分析，正确')
  && q14.analysisBlocks.filter((b) => b.type === 'text')[0].text.startsWith('本题考查了电解池有关概念及陌生方程式书写')
  && q14.analysisBlocks[q14.analysisBlocks.length - 1].text.includes('故选B'),
  `imgs=${q14AnaImgs.length} first=${q14AnaImgs[0]} last=${q14AnaImgs[q14AnaImgs.length - 1]}`);

// ---------- 逐字重建 ----------
const act13 = squash(textAll(q13));
const exp13 = squash(stripImgs(R[13].stem) + stripImgs(R[13].ans) + stripImgs(R[13].ana));
check('24 Q13 文本块去图去标记后 = 源段逐字（squash 后相等）',
  act13 === exp13, `act=${act13.length} src=${exp13.length}`);
const act14 = squash(textAll(q14));
const exp14 = squash(stripImgs(R[14].stem) + stripImgs(R[14].ans) + stripImgs(R[14].ana));
check('25 Q14 文本块去图去标记后 = 源段逐字（squash 后相等）',
  act14 === exp14, `act=${act14.length} src=${exp14.length}`);

check('26 源锚点：Q13 mdStartLine=77/mdEndLine=81；Q14 mdStartLine=81/mdEndLine=85；anchors 行号 = 77/77/77/77 与 81/81/81/81，偏移单调且在块内',
  q13.sourceRefs.mdStartLine === 77 && q13.sourceRefs.mdEndLine === 81 && q14.sourceRefs.mdStartLine === 81 && q14.sourceRefs.mdEndLine === 85
  && ['stem', 'optionsStart', 'answer', 'analysis'].every((k) => q13.sourceRefs.anchors[k].line === 77 && q14.sourceRefs.anchors[k].line === 81)
  && [q13, q14].every((q) => q.sourceRefs.mdStartOffset <= q.sourceRefs.anchors.stem.offset && q.sourceRefs.anchors.stem.offset < q.sourceRefs.anchors.optionsStart.offset && q.sourceRefs.anchors.optionsStart.offset < q.sourceRefs.anchors.answer.offset && q.sourceRefs.anchors.answer.offset < q.sourceRefs.anchors.analysis.offset && q.sourceRefs.anchors.analysis.offset < q.sourceRefs.mdEndOffset)
  && lineOf(q13.sourceRefs.mdStartOffset) === 77 && lineOf(q14.sourceRefs.mdStartOffset) === 81,
  `Q13 L${q13.sourceRefs.mdStartLine}–L${q13.sourceRefs.mdEndLine} | Q14 L${q14.sourceRefs.mdStartLine}–L${q14.sourceRefs.mdEndLine}`);

check('27 源缺陷条目结构完整（id/where/kind/text 非空；id 唯一且按题编号）：Q13=6 条 Q14=8 条',
  [...q13.sourceDefects, ...q14.sourceDefects].every((x) => x.id && x.where && x.kind && x.text && x.text.length > 10)
  && q13.sourceDefects.map((x) => x.id).join(',') === 'Q13-D1,Q13-D2,Q13-D3,Q13-D4,Q13-D5,Q13-D6'
  && q14.sourceDefects.map((x) => x.id).join(',') === Array.from({ length: 8 }, (_, i) => 'Q14-D' + (i + 1)).join(','),
  q13.sourceDefects.map((x) => x.id + '/' + x.kind).join(' ') + ' | ' + q14.sourceDefects.map((x) => x.id + '/' + x.kind).join(' '));

const d13 = q13.sourceDefects.map((x) => x.text).join('|');
check('28 Q13 源缺陷内容登记到位：题号粘连「故选D」、标记粘连「正确答案C解析」、行内选项、缺标点「故选C」、100 在（ ）后、纯文本「pH=7」',
  ['故选D', '正确答案C解析', '行内图文', '故选C', '![100]', 'pH=7'].every((k) => d13.includes(k)),
  d13.slice(0, 120));

const d14 = q14.sourceDefects.map((x) => x.text).join('|');
check('29 Q14 源缺陷内容登记到位：「正确答案B解析」「A电解」分隔不一致、「书写首先」缺标点、连续图 ![151]![152]![153]、「共删除6mol」、C 项仅「见分析」、![140] 位置',
  ['正确答案B解析', 'A电解', '书写首先', '![151]![152]![153]', '共删除6mol', 'C、见分析，正确', '![140]'].every((k) => d14.includes(k)),
  d14.slice(0, 120));

check('30 卷级缺陷：源 MD 头 `images: 325` 与正文说明行「配图：0」矛盾已登记；缺陷均声明原样保留/未臆补/未改源',
  d.sourceDefects.length === 1 && d.sourceDefects[0].text.includes('配图：0') && d.sourceDefects[0].text.includes('images: 325')
  && /原样保留|未臆补|未改文字|未改源|只登记/.test([...q13.sourceDefects, ...q14.sourceDefects].map((x) => x.text).join('|')),
  d.sourceDefects.map((x) => x.id).join(','));

// ---------- 人工复核 ----------
const rev13 = q13.needsHumanReview;
const rev14 = q14.needsHumanReview;
const singleFiles = [...rev13, ...rev14].filter((r) => r.file).map((r) => r.file);
const groupFilesAll = [...rev13, ...rev14].filter((r) => !r.file).flatMap((r) => r.files);
check('31 needsHumanReview 单图 6 条 = 100/140/147/149/150/152；组 2 条（Q13 35 张 + Q14 32 张）；并集覆盖 73 张不重不漏',
  singleFiles.join(',') === '100.jpg,140.jpg,147.jpg,149.jpg,150.jpg,152.jpg'
  && rev13.filter((r) => !r.file).length === 1 && rev13.filter((r) => !r.file)[0].count === 35
  && rev14.filter((r) => !r.file).length === 1 && rev14.filter((r) => !r.file)[0].count === 32
  && uniq([...singleFiles, ...groupFilesAll]).length === 73 && singleFiles.length === 6 && groupFilesAll.length === 67,
  `singles=${singleFiles.length} group=${groupFilesAll.length} union=${uniq([...singleFiles, ...groupFilesAll]).length}`);

check('32 needsHumanReview 条目有 kind 与 reason：单图 kind ∈ {figure, structure}；组 kind=formula-fragments 且 reason 含「高图题公式片段未逐张转写」',
  [...rev13, ...rev14].every((r) => r.kind && r.reason && r.reason.length > 10)
  && [...rev13, ...rev14].filter((r) => r.file).every((r) => r.kind === 'figure' || r.kind === 'structure')
  && [...rev13, ...rev14].filter((r) => !r.file).every((r) => r.kind === 'formula-fragments' && r.reason.includes('高图题公式片段未逐张转写')),
  [...rev13, ...rev14].map((r) => (r.file || 'GROUP') + '/' + r.kind).join(' '));

// ---------- HTML ----------
const imgsInHtml = [...html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
check('33 index.html 存在且恰含 73 个 <img>，src 全为 assets/ 相对路径',
  fs.existsSync(HTML_PATH) && imgsInHtml.length === 73 && imgsInHtml.every((s) => /^assets\/\d{3}\.jpg$/.test(s)),
  `refs=${imgsInHtml.length}`);

check('34 HTML 图序 = assets/093.jpg … assets/165.jpg（与源一致）',
  imgsInHtml.join(',') === EXPECT_FILES.map((f) => 'assets/' + f).join(','),
  `${imgsInHtml[0]} … ${imgsInHtml[imgsInHtml.length - 1]}`);

const art13 = html.slice(html.indexOf('id="q13"'), html.indexOf('id="q14"'));
const art14 = html.slice(html.indexOf('id="q14"'));
const [body13, sol13] = art13.split('<section class="solution"');
const [body14, sol14] = art14.split('<section class="solution"');
const cnt = (s) => (s.match(/<img\b/g) || []).length;
check('35 HTML 分区计数：#q13 36 图（题面+选项 17、解析 19）、#q14 37 图（题面+选项 17、解析 20）；两题各 4 个选项容器',
  cnt(body13) === 17 && cnt(sol13) === 19 && cnt(body14) === 17 && cnt(sol14) === 20
  && (art13.match(/class="opt"/g) || []).length === 4 && (art14.match(/class="opt"/g) || []).length === 4
  && cnt(art13) === 36 && cnt(art14) === 37,
  `q13 body=${cnt(body13)} sol=${cnt(sol13)} | q14 body=${cnt(body14)} sol=${cnt(sol14)}`);

check('36 HTML 无外链/外部资源：无 http(s)://、无 <link>、无外链 script、无 @import、无 url(http)、无协议相对 src/href',
  !/https?:\/\//i.test(html) && !/<link\b/i.test(html) && !/<script[^>]+\bsrc=/i.test(html) && !/@import/i.test(html) && !/url\(\s*['"]?https?:/i.test(html) && !/(src|href)\s*=\s*["']\/\//i.test(html),
  `len=${html.length}`);

check('37 HTML 无 base64 内嵌图（data:image）',
  !/data:image/i.test(html), 'no data:image');

check('38 HTML 双态开关存在且默认隐藏答案：body.answers-hidden、只看题面/显示答案与解析、aria-pressed、classList.toggle',
  html.includes('只看题面') && html.includes('显示答案与解析') && /<body class="answers-hidden">/.test(html)
  && html.includes("classList.toggle('answers-hidden'") && html.includes('aria-pressed') && html.includes('.answers-hidden .solution{display:none;}'),
  'default hidden');

check('39 HTML hash 路由：#all / #q13 / #q14 及 -a 答案态（#q13-a/#q14-a/#all-a），题筛选链接 data-q=all/q13/q14',
  ["h==='q13'||h==='q14'", "h==='q13-a'||h==='q14-a'", "h==='all-a'"].every((s) => html.includes(s))
  && html.includes('href="#all" data-q="all"') && html.includes('href="#q13" data-q="q13"') && html.includes('href="#q14" data-q="q14"'),
  'routes ok');

check('40 HTML 73 个 img 的 width/height/alt 属性与数据一致',
  (() => {
    const ws = [...html.matchAll(/<img\b[^>]*\bsrc="assets\/([^"]+)"[^>]*\bwidth="(\d+)"[^>]*\bheight="(\d+)"[^>]*\balt="([^"]*)"/g)];
    if (ws.length !== 73) return false;
    const byFile = new Map(inv.map((x) => [x.file, x]));
    const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
    return ws.every((m) => { const e = byFile.get(m[1]); return e && Number(m[2]) === e.width && Number(m[3]) === e.height && unesc(m[4]) === e.alt; });
  })(),
  '73 img attrs');

check('41 HTML 73 个 figure 且 figcaption = 「file · W×H · role 中文名」（与数据逐张一致）',
  (() => {
    const caps = [...html.matchAll(/<figcaption>(\d{3}\.jpg) · (\d+)×(\d+) · ([^<]*)<\/figcaption>/g)];
    if (caps.length !== 73) return false;
    const byFile = new Map(inv.map((x) => [x.file, x]));
    return caps.every((m) => { const e = byFile.get(m[1]); return e && Number(m[2]) === e.width && Number(m[3]) === e.height && m[4] === (d.source.roleDefinitions[e.role] || e.role); });
  })(),
  'figcaptions 73');

// ---------- 确定性 ----------
const dataSha0 = sha(DATA_PATH), htmlSha0 = sha(HTML_PATH), assetSha0 = EXPECT_FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
execFileSync(process.execPath, [path.join(HERE, 'build.mjs')], { stdio: 'pipe' });
const dataSha1 = sha(DATA_PATH), htmlSha1 = sha(HTML_PATH), assetSha1 = EXPECT_FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
execFileSync(process.execPath, [path.join(HERE, 'build.mjs')], { stdio: 'pipe' });
const dataSha2 = sha(DATA_PATH), htmlSha2 = sha(HTML_PATH), assetSha2 = EXPECT_FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
check('42 确定性：两次重建 data / index.html / assets(73) 哈希一致',
  dataSha0 === dataSha1 && dataSha1 === dataSha2 && htmlSha0 === htmlSha1 && htmlSha1 === htmlSha2 && assetSha0 === assetSha1 && assetSha1 === assetSha2,
  `data=${dataSha2.slice(0, 12)} html=${htmlSha2.slice(0, 12)} assets=${crypto.createHash('sha256').update(assetSha2).digest('hex').slice(0, 12)}`);

// ---------- 证据（不计入断言） ----------
const evidence = [];
{
  const shots = ['edge-q13.png', 'edge-q14-answers.png'];
  const have = shots.filter((f) => fs.existsSync(path.join(REPORT_DIR, f)) && bytes(path.join(REPORT_DIR, f)) > 5000);
  evidence.push({ name: 'E1 Edge 无头渲染证据图（Q13 题面态 / Q14 答案态）', pass: have.length === shots.length, detail: have.length ? have.join(', ') : '未生成（见 README 说明）' });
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
    imagesQ13: invCount(13),
    imagesQ14: invCount(14),
    assetsTotalBytes: totalBytes,
    textCharsQ13: act13.length,
    textCharsQ14: act14.length,
    defects: { total: d.sourceDefects.length + q13.sourceDefects.length + q14.sourceDefects.length, sourceLevel: d.sourceDefects.length, q13: q13.sourceDefects.length, q14: q14.sourceDefects.length },
    needsHumanReview: { entries: rev13.length + rev14.length, singleImages: singleFiles.length, groupEntries: 2, groupFiles: groupFilesAll.length },
    dataSha256: dataSha2,
    htmlSha256: htmlSha2,
  },
  checks,
  evidence,
};
fs.writeFileSync(path.join(REPORT_DIR, 'verify-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`P209_HB016_DENSE_VERIFY ${result} ${passed}/${passed + failed}`);
console.log(`evidence: ${evidence.map((e) => `${e.name}=${e.pass ? 'PASS' : 'MISSING'}`).join(' ; ')}`);
if (failed) process.exit(1);
