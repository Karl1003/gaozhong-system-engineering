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
const EXPECT_FILES = Array.from({ length: 30 }, (_, i) => String(166 + i).padStart(3, '0') + '.jpg');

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
const q15 = d.questions.find((q) => q.question === 15);
const q16 = d.questions.find((q) => q.question === 16);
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
const R = { 15: srcRegion(15), 16: srcRegion(16) };
for (const no of [15, 16]) {
  const raw = R[no].raw;
  const a = raw.indexOf('正确答案');
  const b = raw.indexOf('解析', a + 4);
  R[no].stem = raw.slice(0, a);
  R[no].ans = raw.slice(a + 4, b);
  R[no].ana = raw.slice(b + 2);
}
const SECTION_HEADER = '简答题（综合题）本大题共55分。简答应写出文字说明、证明过程或演算步骤。';
{
  const at = R[15].ana.indexOf(SECTION_HEADER);
  R[15].anaQuestion = at >= 0 ? R[15].ana.slice(0, at) : R[15].ana;
  R[15].anaSection = at >= 0 ? R[15].ana.slice(at) : '';
}
const stripImgs = (s) => s.replace(/!\[图\]\([^)]*\)/g, '');
const countImgs = (s) => (s.match(/!\[图\]\([^)]*\)/g) || []).length;
const srcFilesInRegion = (from, to) => uniq([...MD.slice(from, to).matchAll(/!\[图\]\(([^)]+)\)/g)].map((m) => path.basename(m[1])));

const flattenBlocks = (q) => {
  const arr = [];
  for (const b of q.stemBlocks) arr.push({ ...b, where: 'stem' });
  if (q.options && q.options.items) for (const it of q.options.items) for (const b of it.blocks) arr.push({ ...b, where: 'options', option: it.label });
  for (const b of q.answerBlocks) arr.push({ ...b, where: 'answer' });
  for (const b of q.analysisBlocks) arr.push({ ...b, where: 'analysis' });
  return arr;
};
const textAll = (q) => {
  const arr = [];
  for (const b of q.stemBlocks) if (b.type === 'text') arr.push(b.text);
  if (q.options && q.options.items) for (const it of q.options.items) for (const b of it.blocks) if (b.type === 'text') arr.push(b.text);
  for (const b of q.answerBlocks) if (b.type === 'text') arr.push(b.text);
  for (const b of q.analysisBlocks) if (b.type === 'text') arr.push(b.text);
  return arr.join('\n');
};
const fb15 = flattenBlocks(q15);
const fb16 = flattenBlocks(q16);
const allImgBlocks = [...fb15, ...fb16].filter((b) => b.type === 'image');
const refFiles = allImgBlocks.map((b) => b.file);
const sectionFiles = (q, sec) => q[sec + 'Blocks'].filter((b) => b.type === 'image').map((b) => b.file);

// ---------- 结构 ----------
check('01 schema=p209/question-sample/v1 · version=v1 · questions=2 · questionNumbers=[15,16]',
  d.schema === 'p209/question-sample/v1' && d.version === 'v1' && d.questions.length === 2 && JSON.stringify(d.source.questionNumbers) === '[15,16]',
  `schema=${d.schema} version=${d.version} questions=${d.questions.length}`);

check('02 题型/分值/答案模型：Q15 单选 3 分（行内文字选项，answer=B/selectedChoice=B）；Q16 简答 13 分（options=null、answer=null、answerKind=reference-answer）',
  q15.type === '单选题' && q15.score === 3 && q15.options && q15.options.kind === 'inline-options' && q15.answer === 'B' && q15.selectedChoice === 'B'
  && q16.type === '简答题' && q16.score === 13 && q16.options === null && q16.answer === null && q16.answerKind === 'reference-answer'
  && R[15].type === '单选题' && R[15].score === 3 && R[16].type === '简答题' && R[16].score === 13,
  `Q15 ${q15.type}/${q15.score} ${q15.answer} | Q16 ${q16.type}/${q16.score}`);

check('03 源文切分得 19 题（1—19 连续）；Q15 标记在 L85、Q16 标记在 L89、Q17 标记在 L125 行内',
  (() => {
    const ms = [...MD.matchAll(/(\d{1,2})题型：(单选题|简答题)\|分值:\s*(\d+)分/g)];
    return R[15].count === 19 && ms.map((m) => Number(m[1])).join(',') === Array.from({ length: 19 }, (_, i) => i + 1).join(',')
      && lineOf(R[15].markStart) === 85 && lineOf(R[16].markStart) === 89 && lineOf(srcRegion(17).markStart) === 125;
  })(),
  `count=${R[15].count} L15=${lineOf(R[15].markStart)} L16=${lineOf(R[16].markStart)} L17=${lineOf(srcRegion(17).markStart)}`);

// ---------- 图片清单 ----------
const invCount = (no) => inv.filter((x) => x.question === no).length;
check('04 清单 30 张、文件名 166.jpg—195.jpg 连续（全 jpg）；Q15=2、Q16=28（独立扫描源同）',
  inv.length === 30 && inv.map((x) => x.file).join(',') === EXPECT_FILES.join(',') && invCount(15) === 2 && invCount(16) === 28
  && countImgs(R[15].raw) === 2 && countImgs(R[16].raw) === 28 && inv.every((x) => x.file.endsWith('.jpg')),
  `inv=${inv.length} q15=${invCount(15)} q16=${invCount(16)} src=${countImgs(R[15].raw)}/${countImgs(R[16].raw)}`);

check('05 清单宽高与独立重测值一致（30/30）',
  inv.every((x) => { const sz = imageSize(fs.readFileSync(path.join(SRC_IMG_DIR, x.file)), x.file); return sz.width === x.width && sz.height === x.height; }),
  inv.filter((x) => { const sz = imageSize(fs.readFileSync(path.join(SRC_IMG_DIR, x.file)), x.file); return sz.width !== x.width || sz.height !== x.height; }).map((x) => x.file).join(',') || '30/30');

check('06 清单 bytes/sha256 与源文件逐字节一致（30/30）',
  inv.every((x) => { const p = path.join(SRC_IMG_DIR, x.file); return fs.existsSync(p) && sha(p) === x.sha256 && bytes(p) === x.bytes; }),
  `${inv.filter((x) => sha(path.join(SRC_IMG_DIR, x.file)) !== x.sha256).length} 不一致`);

check('07 清单 role 分布符合口径（stem-figure 3 / stem-formula 13 / answer-orbital 1 / answer-formula 2 / analysis-formula 10 / analysis-orbital 1）',
  (() => {
    const m = inv.reduce((a, x) => { a[x.role] = (a[x.role] || 0) + 1; return a; }, {});
    const exp = { 'stem-figure': 3, 'stem-formula': 13, 'answer-orbital': 1, 'answer-formula': 2, 'analysis-formula': 10, 'analysis-orbital': 1 };
    return JSON.stringify(m, Object.keys(m).sort()) === JSON.stringify(exp, Object.keys(exp).sort());
  })(),
  JSON.stringify(inv.reduce((a, x) => { a[x.role] = (a[x.role] || 0) + 1; return a; }, {})));

const occ = [...MD.matchAll(/!\[图\]\(([^)]+)\)/g)].map((m) => ({ file: path.basename(m[1]), line: lineOf(m.index) }));
check('08 清单 section 分布 = stem 16 / answer 3 / analysis 11；每张 srcLine = 源 MD 实际行号且落在本题源行区间（Q15 L85—89、Q16 L89—125）',
  inv.filter((x) => x.section === 'stem').length === 16 && inv.filter((x) => x.section === 'answer').length === 3 && inv.filter((x) => x.section === 'analysis').length === 11
  && inv.every((x) => {
    const lo = x.question === 15 ? 85 : 89;
    const hi = x.question === 15 ? 89 : 125;
    const hit = occ.filter((o) => o.file === x.file);
    return hit.length === 1 && hit[0].line === x.srcLine && x.srcLine >= lo && x.srcLine <= hi;
  }),
  `stem=${inv.filter((x) => x.section === 'stem').length} answer=${inv.filter((x) => x.section === 'answer').length} analysis=${inv.filter((x) => x.section === 'analysis').length}`);

// ---------- assets ----------
const assetFiles = fs.existsSync(ASSETS) ? fs.readdirSync(ASSETS).sort() : [];
check('09 assets/ 恰为 30 张原图（无多余文件、名字不变）',
  assetFiles.length === 30 && assetFiles.join(',') === EXPECT_FILES.slice().sort().join(','),
  `count=${assetFiles.length}`);

let byteOk = 0;
for (const f of EXPECT_FILES) {
  const a = path.join(ASSETS, f);
  const s = path.join(SRC_IMG_DIR, f);
  if (fs.existsSync(a) && fs.existsSync(s) && sha(a) === sha(s) && bytes(a) === bytes(s)) byteOk++;
}
check('10 assets 30/30 与源逐字节一致（sha256 + 字节数）', byteOk === 30, `${byteOk}/30`);

const totalBytes = assetFiles.reduce((n, f) => n + bytes(path.join(ASSETS, f)), 0);
const invBytes = inv.reduce((n, x) => n + x.bytes, 0);
check('11 assets 总大小 = 清单字节合计且 < 1 MB', totalBytes === invBytes && totalBytes < 1024 * 1024, `${totalBytes} B`);

// ---------- 文档顺序与引用 ----------
const srcRegionFiles = srcFilesInRegion(R[15].start, R[16].end);
check('12 独立扫描源 Q15+Q16 区间得图序 = 166.jpg—195.jpg（30 张，无重复）',
  srcRegionFiles.length === 30 && srcRegionFiles.join(',') === EXPECT_FILES.join(','),
  `n=${srcRegionFiles.length} first=${srcRegionFiles[0]} last=${srcRegionFiles[srcRegionFiles.length - 1]}`);

check('13 数据块级文档顺序（Q15 题面→解析，再 Q16 题面→答案→解析）= 源图序 166—195',
  refFiles.join(',') === EXPECT_FILES.join(','), `blocks=${refFiles.length} first=${refFiles[0]} last=${refFiles[refFiles.length - 1]}`);

check('14 图片引用总数 = 30，无重复、无缺图（块引用 30 = 清单 30），且每张被引图都在 assets/',
  refFiles.length === 30 && uniq(refFiles).length === 30 && refFiles.join(',') === inv.map((x) => x.file).join(',') && refFiles.every((f) => fs.existsSync(path.join(ASSETS, f))),
  `refs=${refFiles.length} unique=${uniq(refFiles).length}`);

check('15 全部图块字段齐全（file/width/height/alt/role/srcLine），alt 非空（>6 字符）、srcLine 为正整数',
  allImgBlocks.every((b) => b.file && Number.isInteger(b.width) && b.width > 0 && Number.isInteger(b.height) && b.height > 0 && typeof b.alt === 'string' && b.alt.length > 6 && typeof b.role === 'string' && b.role.length > 0 && Number.isInteger(b.srcLine) && b.srcLine > 0),
  `blocks=${allImgBlocks.length}`);

const specialFiles = ['166.jpg', '167.jpg', '169.jpg', '182.jpg', '187.jpg'];
check('16 alt 口径：5 张图（166/167/169/182/187）alt 以「据图面：」开头，其余 25 张统一为「公式/符号片段（源图，未转写）」',
  inv.filter((x) => specialFiles.includes(x.file)).every((x) => x.alt.startsWith('据图面：'))
  && inv.filter((x) => !specialFiles.includes(x.file)).every((x) => x.alt === FORMULA_ALT)
  && inv.filter((x) => !specialFiles.includes(x.file)).length === 25,
  `据图面=${inv.filter((x) => x.alt.startsWith('据图面：')).length} 统一=${inv.filter((x) => x.alt === FORMULA_ALT).length}`);

// ---------- Q15 ----------
const q15StemImgs = sectionFiles(q15, 'stem');
const q15AnaImgs = sectionFiles(q15, 'analysis');
check('17 Q15 图数 2 = 题面 2（166—167）+ 选项 0 + 答案 0 + 解析 0，三段逐张对齐',
  q15StemImgs.join(',') === '166.jpg,167.jpg' && q15AnaImgs.length === 0 && q15.answerBlocks.filter((b) => b.type === 'image').length === 0
  && q15.options.items.every((it) => it.blocks.every((b) => b.type === 'text'))
  && q15.counts.stem === 2 && q15.counts.options === 0 && q15.counts.answer === 0 && q15.counts.analysis === 0 && q15.counts.total === 2,
  `stem=${q15StemImgs.length} ana=${q15AnaImgs.length} counts=${JSON.stringify(q15.counts)}`);

check('18 Q15 行内选项 = A/B/C/D 四项，各仅 1 个文本块且以选项字母开头；文字含「超分子」「并四苯」「2个芘」「元电子数」',
  q15.options.items.map((it) => it.label).join(',') === 'A,B,C,D'
  && q15.options.items.every((it) => it.blocks.length === 1 && it.blocks[0].type === 'text' && it.blocks[0].text.startsWith(it.label))
  && ['超分子', '并四苯', '2个芘', '元电子数'].every((k) => q15.options.items.some((it) => it.blocks[0].text.includes(k))),
  q15.options.items.map((it) => it.label + ':' + it.blocks[0].text.length).join(' '));

check('19 Q15 题干首块为文本（含「分子客车」「结合常数」「下列说法错误的是」），末两块为 166/167；答案 B、故选B；解析 5 块含 A–D 收尾，不含大题导语',
  q15.stemBlocks.length === 3 && q15.stemBlocks[0].type === 'text' && ['分子客车', '结合常数', '下列说法错误的是'].every((k) => q15.stemBlocks[0].text.includes(k))
  && q15.stemBlocks[1].type === 'image' && q15.stemBlocks[1].file === '166.jpg'
  && q15.stemBlocks[2].type === 'image' && q15.stemBlocks[2].file === '167.jpg'
  && q15.answerBlocks.length === 1 && q15.answerBlocks[0].text === 'B'
  && q15.analysisBlocks.length === 5 && q15.analysisBlocks.every((b) => b.type === 'text')
  && q15.analysisBlocks[4].text.startsWith('D、') && q15.analysisBlocks[4].text.includes('正确故选B')
  && q15.analysisBlocks.every((b) => !b.text.includes('简答题（综合题）')),
  `stem=${q15.stemBlocks.length} ans=${q15.answerBlocks.length} ana=${q15.analysisBlocks.length}`);

const act15 = squash(textAll(q15));
const exp15 = squash(stripImgs(R[15].stem + R[15].ans + R[15].anaQuestion));
check('20 Q15 文本块去图去标记后 = 源段（不含大题导语）逐字（squash 后相等）',
  act15 === exp15, `act=${act15.length} src=${exp15.length}`);

// ---------- Q16 ----------
const q16StemImgs = sectionFiles(q16, 'stem');
const q16AnsImgs = sectionFiles(q16, 'answer');
const q16AnaImgs = sectionFiles(q16, 'analysis');
check('21 Q16 图数 28 = 题面 14（168—181）+ 答案 3（182—184）+ 解析 11（185—195），三段逐张对齐',
  q16StemImgs.join(',') === EXPECT_FILES.slice(2, 16).join(',')
  && q16AnsImgs.join(',') === EXPECT_FILES.slice(16, 19).join(',')
  && q16AnaImgs.join(',') === EXPECT_FILES.slice(19, 30).join(',')
  && q16.counts.stem === 14 && q16.counts.answer === 3 && q16.counts.analysis === 11 && q16.counts.total === 28,
  `stem=${q16StemImgs.length} ans=${q16AnsImgs.length} ana=${q16AnaImgs.length}`);

check('22 Q16 小问标签 =（1）—（6）；题面文本含「铍用于宇航器件的构筑」「回答下列问题：」「电解熔融氯化铍」「其化学式为」；首块以「铍用于」开头',
  q16.subquestions.join('') === '（1）（2）（3）（4）（5）（6）'
  && q16.stemBlocks[0].type === 'text' && q16.stemBlocks[0].text.startsWith('铍用于宇航器件的构筑')
  && ['回答下列问题：', '电解熔融氯化铍', '其化学式为'].every((k) => q16.stemBlocks.some((b) => b.type === 'text' && b.text.includes(k))),
  `sub=${q16.subquestions.join('')} first=${q16.stemBlocks[0].type}/${q16.stemBlocks[0].text.slice(0, 12)}`);

const q16AnsTxt = q16.answerBlocks.filter((b) => b.type === 'text').map((b) => b.text);
check('23 Q16 参考答案含（1）—（6）条目，answerItems=[1..6]；含「短时间快速冷却」「发生酸碱中和反应，无明显现象」「反萃取分液」「增加熔融氯化铍的导电性」',
  q16.answerItems.join(',') === '1,2,3,4,5,6'
  && ['（1）', '（2）', '（3）', '（4）', '（5）', '（6）'].every((k) => q16AnsTxt.some((t) => t.startsWith(k)))
  && ['短时间快速冷却', '发生酸碱中和反应，无明显现象', '反萃取分液', '增加熔融氯化铍的导电性'].every((k) => q16AnsTxt.some((t) => t.includes(k)))
  && q16.answerBlocks.filter((b) => b.type === 'image').map((b) => b.file).join(',') === '182.jpg,183.jpg,184.jpg',
  `ansItems=${q16.answerItems.join(',')} blocks=${q16.answerBlocks.length}`);

const q16AnaTxt = q16.analysisBlocks.filter((b) => b.type === 'text').map((b) => b.text);
check('24 Q16 解析含（1）—（6）全部小问（missingAnalysisItems=[]）；含「由泡利原理得为」「反萃取分液步再利用」「四面体中心只有一个0」',
  q16.analysisItems.join(',') === '1,2,3,4,5,6' && q16.missingAnalysisItems.length === 0
  && ['（1）', '（2）', '（3）', '（4）', '（5）', '（6）'].every((k) => q16AnaTxt.some((t) => t.startsWith(k)))
  && ['由泡利原理得为', '反萃取分液步再利用', '四面体中心只有一个0'].every((k) => q16AnaTxt.some((t) => t.includes(k))),
  `anaItems=${q16.analysisItems.join(',')} missing=${q16.missingAnalysisItems.join(',')} blocks=${q16.analysisBlocks.length}`);

const act16 = squash(textAll(q16));
const exp16 = squash(stripImgs(R[16].stem + R[16].ans + R[16].ana));
check('25 Q16 文本块去图去标记后 = 源段逐字（squash 后相等）',
  act16 === exp16, `act=${act16.length} src=${exp16.length}`);

check('26 源锚点：Q15 L85—89（stem/optionsStart/answer/analysis 均 L85）；Q16 L89—125（stem L89 / answer L101 / analysis L113）；偏移单调且在块内',
  q15.sourceRefs.mdStartLine === 85 && q15.sourceRefs.mdEndLine === 89 && q16.sourceRefs.mdStartLine === 89 && q16.sourceRefs.mdEndLine === 125
  && q15.sourceRefs.anchors.stem.line === 85 && q15.sourceRefs.anchors.optionsStart.line === 85 && q15.sourceRefs.anchors.answer.line === 85 && q15.sourceRefs.anchors.analysis.line === 85
  && q16.sourceRefs.anchors.stem.line === 89 && q16.sourceRefs.anchors.answer.line === 101 && q16.sourceRefs.anchors.analysis.line === 113
  && [q15, q16].every((q) => {
    const a = q.sourceRefs.anchors;
    return q.sourceRefs.mdStartOffset <= a.stem.offset && a.stem.offset < a.answer.offset && a.answer.offset < a.analysis.offset && a.analysis.offset < q.sourceRefs.mdEndOffset;
  })
  && lineOf(q15.sourceRefs.mdStartOffset) === 85 && lineOf(q15.sourceRefs.anchors.optionsStart.offset) === 85
  && lineOf(q16.sourceRefs.mdStartOffset) === 89 && lineOf(q16.sourceRefs.anchors.answer.offset) === 101 && lineOf(q16.sourceRefs.anchors.analysis.offset) === 113,
  `Q15 L${q15.sourceRefs.mdStartLine}–L${q15.sourceRefs.mdEndLine} | Q16 L${q16.sourceRefs.mdStartLine}–L${q16.sourceRefs.mdEndLine}`);

check('27 大题导语单列 paperSections：1 条「简答题（综合题）」位于 Q15 后/Q16 前（L89），源切片与导语逐字一致；Q15 解析不含导语；HTML 导语在 #q15 之后、#q16 之前且恰 1 次',
  d.paperSections.length === 1 && R[15].anaSection === SECTION_HEADER
  && d.paperSections[0].title === '简答题（综合题）' && d.paperSections[0].text === '本大题共55分。简答应写出文字说明、证明过程或演算步骤。'
  && d.paperSections[0].afterQuestion === 15 && d.paperSections[0].beforeQuestion === 16 && d.paperSections[0].srcLine === 89
  && (html.match(/class="sectionhead"/g) || []).length === 1
  && html.indexOf('id="q15"') < html.indexOf('class="sectionhead"') && html.indexOf('class="sectionhead"') < html.indexOf('id="q16"'),
  `sections=${d.paperSections.length} line=${d.paperSections[0] && d.paperSections[0].srcLine}`);

check('28 源缺陷条目结构完整（id/where/kind/text 非空；id 唯一按题编号）：Q15=7 条 Q16=6 条',
  [...q15.sourceDefects, ...q16.sourceDefects].every((x) => x.id && x.where && x.kind && x.text && x.text.length > 10)
  && q15.sourceDefects.map((x) => x.id).join(',') === Array.from({ length: 7 }, (_, i) => 'Q15-D' + (i + 1)).join(',')
  && q16.sourceDefects.map((x) => x.id).join(',') === Array.from({ length: 6 }, (_, i) => 'Q16-D' + (i + 1)).join(','),
  q15.sourceDefects.map((x) => x.id + '/' + x.kind).join(' ') + ' | ' + q16.sourceDefects.map((x) => x.id + '/' + x.kind).join(' '));

const d15 = q15.sourceDefects.map((x) => x.text).join('|');
check('29 Q15 源缺陷登记到位：边界粘连、正确答案/解析标记粘连、行内选项、元电子数/π电子数、166+167 连排、无句末标点、大题导语',
  ['正确答案', '解析', 'A芳烃', '单个字母', '元电子数', 'π电子数', '![166]', '![167]', '无句末标点', '简答题（综合题）', '故选B'].every((k) => d15.includes(k)),
  d15.slice(0, 120));

const d16 = q16.sourceDefects.map((x) => x.text).join('|');
check('30 Q16 源缺陷登记到位：边界粘连、正确答案/解析标记粘连、答案（1）（6）仅图、标点缺失、反萃取分液步/数字0、4小问双空',
  ['正确答案', '![184]', '![182]', '只有图', '无句末标点', '反萃取分液步', '只有一个0', '化学方程式______________________', '反萃取分液', '![195]'].every((k) => d16.includes(k)),
  d16.slice(0, 120));

check('31 卷级缺陷：源 MD 头 `images: 325` 与正文说明行「配图：0」矛盾已登记；policy 声明原样保留/未臆补/不改写',
  d.sourceDefects.length === 1 && d.sourceDefects[0].text.includes('配图：0') && d.sourceDefects[0].text.includes('images: 325')
  && /原样拷贝/.test(d.source.policy) && /不臆补/.test(d.source.policy) && /不改写/.test(d.source.policy)
  && /原样保留|未臆补|未改文字|只登记/.test([...q15.sourceDefects, ...q16.sourceDefects].map((x) => x.text).join('|')),
  d.sourceDefects.map((x) => x.id).join(','));

// ---------- 人工复核 ----------
const rev15 = q15.needsHumanReview;
const rev16 = q16.needsHumanReview;
const singleFiles = [...rev15, ...rev16].filter((r) => r.file).map((r) => r.file);
const groupFilesAll = [...rev15, ...rev16].filter((r) => !r.file).flatMap((r) => r.files);
check('32 needsHumanReview 单图 5 条 = 166/167（Q15）+ 169/182/187（Q16）；组 1 条（Q16 25 张公式片段）；并集覆盖 30 张不重不漏；Q15 无空组',
  singleFiles.join(',') === '166.jpg,167.jpg,169.jpg,182.jpg,187.jpg'
  && rev15.length === 2 && rev15.every((r) => r.file)
  && rev16.filter((r) => !r.file).length === 1 && rev16.filter((r) => !r.file)[0].count === 25
  && uniq([...singleFiles, ...groupFilesAll]).length === 30 && singleFiles.length === 5 && groupFilesAll.length === 25
  && [...singleFiles, ...groupFilesAll].sort().join(',') === EXPECT_FILES.slice().sort().join(','),
  `singles=${singleFiles.length} group=${groupFilesAll.length} union=${uniq([...singleFiles, ...groupFilesAll]).length}`);

check('33 needsHumanReview 条目有 kind 与 reason：单图 166/167/169=figure、182/187=orbital-diagram；组 kind=formula-fragments 且 reason 含「公式/符号片段未逐张转写」',
  [...rev15, ...rev16].every((r) => r.kind && r.reason && r.reason.length > 10)
  && ['166.jpg', '167.jpg', '169.jpg'].every((f) => [...rev15, ...rev16].find((r) => r.file === f).kind === 'figure')
  && ['182.jpg', '187.jpg'].every((f) => [...rev15, ...rev16].find((r) => r.file === f).kind === 'orbital-diagram')
  && [...rev15, ...rev16].filter((r) => !r.file).every((r) => r.kind === 'formula-fragments' && r.reason.includes('公式/符号片段未逐张转写')),
  [...rev15, ...rev16].map((r) => (r.file || 'GROUP') + '/' + r.kind).join(' '));

// ---------- HTML ----------
const imgsInHtml = [...html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
check('34 index.html 存在且恰含 30 个 <img>，src 全为 assets/ 相对路径（jpg）',
  fs.existsSync(HTML_PATH) && imgsInHtml.length === 30 && imgsInHtml.every((s) => /^assets\/\d{3}\.jpg$/.test(s)),
  `refs=${imgsInHtml.length}`);

check('35 HTML 图序 = assets/166.jpg … assets/195.jpg（与源一致）',
  imgsInHtml.join(',') === EXPECT_FILES.map((f) => 'assets/' + f).join(','),
  `${imgsInHtml[0]} … ${imgsInHtml[imgsInHtml.length - 1]}`);

const art15 = html.slice(html.indexOf('id="q15"'), html.indexOf('class="sectionhead"'));
const art16 = html.slice(html.indexOf('id="q16"'));
const [body15, sol15] = art15.split('<section class="solution"');
const [body16, sol16] = art16.split('<section class="solution"');
const cnt = (s) => (s.match(/<img\b/g) || []).length;
check('36 HTML 分区计数：#q15 2 图（题面 2、答案+解析 0）、#q16 28 图（题面 14、答案+解析 14）；Q15 4 个选项容器 class="opt"，Q16 无选项',
  cnt(body15) === 2 && cnt(sol15) === 0 && cnt(art15) === 2
  && cnt(body16) === 14 && cnt(sol16) === 14 && cnt(art16) === 28
  && (art15.match(/class="opt"/g) || []).length === 4
  && (html.match(/class="opt"/g) || []).length === 4,
  `q15 body=${cnt(body15)} sol=${cnt(sol15)} | q16 body=${cnt(body16)} sol=${cnt(sol16)} opts=${(html.match(/class="opt"/g) || []).length}`);

check('37 HTML 无外链/外部资源：无 http(s)://、无 <link>、无外链 script、无 @import、无 url(http)、无协议相对 src/href',
  !/https?:\/\//i.test(html) && !/<link\b/i.test(html) && !/<script[^>]+\bsrc=/i.test(html) && !/@import/i.test(html) && !/url\(\s*['"]?https?:/i.test(html) && !/(src|href)\s*=\s*["']\/\//i.test(html),
  `len=${html.length}`);

check('38 HTML 无 base64 内嵌图（data:image）',
  !/data:image/i.test(html), 'no data:image');

check('39 HTML 双态开关存在且默认隐藏答案：body.answers-hidden、只看题面/显示答案与解析、aria-pressed、classList.toggle',
  html.includes('只看题面') && html.includes('显示答案与解析') && /<body class="answers-hidden">/.test(html)
  && html.includes("classList.toggle('answers-hidden'") && html.includes('aria-pressed') && html.includes('.answers-hidden .solution{display:none;}'),
  'default hidden');

check('40 HTML hash 路由：#all / #q15 / #q16 及 -a 答案态；题目筛选 data-q=all/q15/q16；sectionhead 带 data-before="q16" 并在 showQuestion 中随 q16 显隐',
  ["var QIDS=[\"q15\",\"q16\"]", "h==='all-a'", "QIDS.indexOf(h.slice(0,-2))>=0", "class=\"sectionhead\" id=\"section-free\" data-before=\"q16\""].every((s) => html.includes(s))
  && html.includes('href="#all" data-q="all"') && html.includes('href="#q15" data-q="q15"') && html.includes('href="#q16" data-q="q16"')
  && html.includes("document.querySelectorAll('.sectionhead')"),
  'routes + section toggle');

check('41 HTML 30 个 img 的 width/height/alt 属性与数据一致；30 个 figcaption = 「file · W×H · role 中文名」；Q15/Q16 答案标题与题干一致',
  (() => {
    const ws = [...html.matchAll(/<img\b[^>]*\bsrc="assets\/([^"]+)"[^>]*\bwidth="(\d+)"[^>]*\bheight="(\d+)"[^>]*\balt="([^"]*)"/g)];
    if (ws.length !== 30) return false;
    const byFile = new Map(inv.map((x) => [x.file, x]));
    const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
    if (!ws.every((m) => { const e = byFile.get(m[1]); return e && Number(m[2]) === e.width && Number(m[3]) === e.height && unesc(m[4]) === e.alt; })) return false;
    const caps = [...html.matchAll(/<figcaption>(\d{3}\.jpg) · (\d+)×(\d+) · ([^<]*)<\/figcaption>/g)];
    if (caps.length !== 30) return false;
    if (!caps.every((m) => { const e = byFile.get(m[1]); return e && Number(m[2]) === e.width && Number(m[3]) === e.height && m[4] === (d.source.roleDefinitions[e.role] || e.role); })) return false;
    return html.includes('<h3>答案</h3>') && html.includes('<h3>参考答案</h3>') && html.includes('<h3>解析</h3>')
      && (html.match(/class="ansline"/g) || []).length === 1
      && html.includes('正确答案 <b>B</b>（解析末「故选B」）');
  })(),
  '30 img attrs + 30 figcaptions + headings');

// ---------- 确定性 ----------
const dataSha0 = sha(DATA_PATH), htmlSha0 = sha(HTML_PATH), assetSha0 = EXPECT_FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
execFileSync(process.execPath, [path.join(HERE, 'build.mjs')], { stdio: 'pipe' });
const dataSha1 = sha(DATA_PATH), htmlSha1 = sha(HTML_PATH), assetSha1 = EXPECT_FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
execFileSync(process.execPath, [path.join(HERE, 'build.mjs')], { stdio: 'pipe' });
const dataSha2 = sha(DATA_PATH), htmlSha2 = sha(HTML_PATH), assetSha2 = EXPECT_FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
check('42 确定性：两次重建 data / index.html / assets(30) 哈希一致',
  dataSha0 === dataSha1 && dataSha1 === dataSha2 && htmlSha0 === htmlSha1 && htmlSha1 === htmlSha2 && assetSha0 === assetSha1 && assetSha1 === assetSha2,
  `data=${dataSha2.slice(0, 12)} html=${htmlSha2.slice(0, 12)} assets=${crypto.createHash('sha256').update(assetSha2).digest('hex').slice(0, 12)}`);

// ---------- 证据（不计入断言） ----------
const evidence = [];
{
  const shots = ['edge-q15.png', 'edge-q16-answers.png'];
  const have = shots.filter((f) => fs.existsSync(path.join(REPORT_DIR, f)) && bytes(path.join(REPORT_DIR, f)) > 5000);
  evidence.push({ name: 'E1 Edge 无头渲染证据图（Q15 题面态 / Q16 答案态）', pass: have.length === shots.length, detail: have.length ? have.join(', ') : '未生成（见 README 说明）' });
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
    imagesQ15: invCount(15),
    imagesQ16: invCount(16),
    assetsTotalBytes: totalBytes,
    textCharsQ15: act15.length,
    textCharsQ16: act16.length,
    defects: { total: d.sourceDefects.length + q15.sourceDefects.length + q16.sourceDefects.length, sourceLevel: d.sourceDefects.length, q15: q15.sourceDefects.length, q16: q16.sourceDefects.length },
    needsHumanReview: { entries: rev15.length + rev16.length, singleImages: singleFiles.length, groupEntries: 1, groupFiles: groupFilesAll.length },
    dataSha256: dataSha2,
    htmlSha256: htmlSha2,
  },
  checks,
  evidence,
};
fs.writeFileSync(path.join(REPORT_DIR, 'verify-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`P209_HB016_Q15Q16_VERIFY ${result} ${passed}/${passed + failed}`);
console.log(`evidence: ${evidence.map((e) => `${e.name}=${e.pass ? 'PASS' : 'MISSING'}`).join(' ; ')}`);
if (failed) process.exit(1);
