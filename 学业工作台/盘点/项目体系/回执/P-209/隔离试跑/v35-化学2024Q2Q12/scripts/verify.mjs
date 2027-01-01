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
const QNOS = Array.from({ length: 11 }, (_, i) => i + 2);
const EXPECT_FILES = Array.from({ length: 90 }, (_, i) => String(3 + i).padStart(3, '0') + '.jpg');
const SPECIAL_FILES = ['013.jpg', '022.jpg', '025.jpg', '033.jpg', '046.jpg', '047.jpg', '048.jpg', '050.jpg', '056.jpg', '064.jpg', '080.jpg'];
const SINGLE_KINDS = { '013.jpg': 'figure', '022.jpg': 'figure', '025.jpg': 'figure', '033.jpg': 'options-table', '046.jpg': 'options-table', '047.jpg': 'structure', '048.jpg': 'figure', '050.jpg': 'figure', '056.jpg': 'figure', '064.jpg': 'figure', '080.jpg': 'figure' };
const EXPECT_ANSWER = { 2: 'D', 3: 'B', 4: 'B', 5: 'A', 6: 'B', 7: 'A', 8: 'B', 9: 'D', 10: 'C', 11: 'C', 12: 'D' };
const EXPECT_COUNTS = {
  2: { stem: 0, options: 0, answer: 0, analysis: 2, total: 2 },
  3: { stem: 0, options: 3, answer: 0, analysis: 0, total: 3 },
  4: { stem: 0, options: 8, answer: 0, analysis: 2, total: 10 },
  5: { stem: 0, options: 3, answer: 0, analysis: 1, total: 4 },
  6: { stem: 1, options: 2, answer: 0, analysis: 6, total: 9 },
  7: { stem: 2, options: 1, answer: 0, analysis: 12, total: 15 },
  8: { stem: 0, options: 1, answer: 0, analysis: 3, total: 4 },
  9: { stem: 1, options: 4, answer: 0, analysis: 0, total: 5 },
  10: { stem: 2, options: 3, answer: 0, analysis: 2, total: 7 },
  11: { stem: 3, options: 5, answer: 0, analysis: 8, total: 16 },
  12: { stem: 3, options: 5, answer: 0, analysis: 7, total: 15 },
};
const EXPECT_ROLES = { 'stem-figure': 5, 'stem-formula': 7, 'option-figure': 1, 'option-formula': 32, 'options-table': 2, 'analysis-figure': 2, 'analysis-structure': 1, 'analysis-formula': 40 };
const EXPECT_SECTIONS = { stem: 12, options: 35, answer: 0, analysis: 43 };
const EXPECT_DEFECTS = { 2: 3, 3: 3, 4: 3, 5: 3, 6: 5, 7: 3, 8: 4, 9: 5, 10: 4, 11: 4, 12: 4 };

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
const qs = d.questions;
const qBy = Object.fromEntries(qs.map((q) => [q.question, q]));
const inv = d.imageInventory;

function srcRegion(no) {
  const re = /(\d{1,2})题型：(单选题|简答题)\|分值:\s*(\d+)分/g;
  const ms = [...MD.matchAll(re)];
  const i = ms.findIndex((m) => Number(m[1]) === no);
  if (i < 0) throw new Error('source question not found: ' + no);
  const start = ms[i].index + ms[i][0].length;
  const end = i + 1 < ms.length ? ms[i + 1].index : MD.length;
  return { markStart: ms[i].index, markEnd: start, start, end, raw: MD.slice(start, end), type: ms[i][2], score: Number(ms[i][3]), count: ms.length };
}
const R = {};
for (const no of QNOS) {
  R[no] = srcRegion(no);
  const raw = R[no].raw;
  const a = raw.indexOf('正确答案');
  const b = raw.indexOf('解析', a + 4);
  R[no].ansAt = a; R[no].anaAt = b;
  R[no].stem = raw.slice(0, a);
  R[no].ans = raw.slice(a + 4, b);
  R[no].ana = raw.slice(b + 2);
}
const countImgs = (s) => (s.match(/!\[图\]\([^)]*\)/g) || []).length;
const srcFilesInRegion = (from, to) => uniq([...MD.slice(from, to).matchAll(/!\[图\]\(([^)]+)\)/g)].map((m) => path.basename(m[1])));
const stripImgs = (s) => s.replace(/!\[图\]\([^)]*\)/g, '');

function flattenBlocks(q) {
  const arr = [];
  for (const b of q.stemBlocks) arr.push({ ...b, where: 'stem' });
  if (q.options && q.options.items) {
    for (const it of q.options.items) for (const b of it.blocks) arr.push({ ...b, where: 'options', option: it.label });
  } else if (q.options && q.options.kind === 'image-table') {
    arr.push({ type: 'image', file: q.options.image, width: q.options.width, height: q.options.height, alt: q.options.alt, role: q.options.role, srcLine: q.options.srcLine, where: 'options' });
  }
  for (const b of q.answerBlocks) arr.push({ ...b, where: 'answer' });
  for (const b of q.analysisBlocks) arr.push({ ...b, where: 'analysis' });
  return arr;
}
function textAll(q) {
  const arr = [];
  for (const b of q.stemBlocks) if (b.type === 'text') arr.push(b.text);
  if (q.options && q.options.items) for (const it of q.options.items) for (const b of it.blocks) if (b.type === 'text') arr.push(b.text);
  for (const b of q.answerBlocks) if (b.type === 'text') arr.push(b.text);
  for (const b of q.analysisBlocks) if (b.type === 'text') arr.push(b.text);
  return arr.join('\n');
}
function expectedSquash(no) {
  const raw = R[no].raw;
  const a = R[no].ansAt, b = R[no].anaAt;
  let exp = raw.slice(0, a) + raw.slice(a + 4, b) + raw.slice(b + 2);
  exp = stripImgs(exp);
  if (qBy[no].options.kind === 'image-table') exp = exp.replace('AA BB CC DD', '');
  return squash(exp);
}

const allBlocks = qs.flatMap(flattenBlocks);
const allImgBlocks = allBlocks.filter((b) => b.type === 'image');
const refFiles = allImgBlocks.map((b) => b.file);
const invCount = (no) => inv.filter((x) => x.question === no).length;
const sectionCount = (sec) => inv.filter((x) => x.section === sec).length;

// ---------- 结构 ----------
check('01 schema=p209/question-sample/v1 · version=v1 · questions=11 · questionNumbers=[2..12]',
  d.schema === 'p209/question-sample/v1' && d.version === 'v1' && qs.length === 11 && JSON.stringify(d.source.questionNumbers) === JSON.stringify(QNOS),
  `schema=${d.schema} version=${d.version} questions=${qs.length}`);

check('02 11 题均为单选题 3 分；答案 D/B/B/A/B/A/B/D/C/C/D 与 selectedChoice、源文一致',
  QNOS.every((no) => qBy[no].type === '单选题' && qBy[no].score === 3 && qBy[no].answer === EXPECT_ANSWER[no] && qBy[no].selectedChoice === EXPECT_ANSWER[no]
    && R[no].type === '单选题' && R[no].score === 3 && R[no].ans.trim() === EXPECT_ANSWER[no]
    && new RegExp('故选\\s*' + EXPECT_ANSWER[no]).test(R[no].ana)),
  QNOS.map((no) => `${no}${qBy[no].answer}`).join(' '));

check('03 源文切分得 19 题（1—19 连续）；Q2—Q12 标记行号 33/37/41/45/49/53/57/61/65/69/73，Q13 在 L77',
  (() => {
    const ms = [...MD.matchAll(/(\d{1,2})题型：(单选题|简答题)\|分值:\s*(\d+)分/g)];
    const lines = QNOS.map((no) => lineOf(R[no].markStart));
    return R[2].count === 19 && ms.map((m) => Number(m[1])).join(',') === Array.from({ length: 19 }, (_, i) => i + 1).join(',')
      && lines.join(',') === '33,37,41,45,49,53,57,61,65,69,73' && lineOf(srcRegion(13).markStart) === 77;
  })(),
  `count=${R[2].count} lines=${QNOS.map((no) => lineOf(R[no].markStart)).join(',')}`);

check('04 源文粘连事实核对：11 题标记前紧贴前题「故选X」、标记后紧接题干非空白；每题均为「正确答案X解析」连续串',
  QNOS.every((no) => {
    const p = R[no].markStart;
    const before = MD.slice(Math.max(0, p - 80), p);
    const afterChar = MD.slice(R[no].markEnd, R[no].markEnd + 1);
    return /故选\s*[A-D]\s*$/.test(before) && afterChar && !/\s/.test(afterChar)
      && new RegExp('正确答案' + EXPECT_ANSWER[no] + '解析').test(R[no].raw);
  }),
  QNOS.map((no) => no + ':' + /故选\s*[A-D]\s*$/.test(MD.slice(Math.max(0, R[no].markStart - 80), R[no].markStart))).join(' '));

// ---------- 图片清单 ----------
check('05 清单 90 张、003.jpg—092.jpg 连续（全 jpg）；各题数量与独立扫源一致',
  inv.length === 90 && inv.map((x) => x.file).join(',') === EXPECT_FILES.join(',') && inv.every((x) => x.file.endsWith('.jpg'))
  && QNOS.every((no) => invCount(no) === EXPECT_COUNTS[no].total && countImgs(R[no].raw) === EXPECT_COUNTS[no].total),
  `inv=${inv.length} perQ=${QNOS.map((no) => invCount(no)).join(',')}`);

check('06 清单宽高与独立重测值一致（90/90）',
  inv.every((x) => { const sz = imageSize(fs.readFileSync(path.join(SRC_IMG_DIR, x.file)), x.file); return sz.width === x.width && sz.height === x.height; }),
  inv.filter((x) => { const sz = imageSize(fs.readFileSync(path.join(SRC_IMG_DIR, x.file)), x.file); return sz.width !== x.width || sz.height !== x.height; }).map((x) => x.file).join(',') || '90/90');

check('07 清单 bytes/sha256 与源文件逐字节一致（90/90）',
  inv.every((x) => { const p = path.join(SRC_IMG_DIR, x.file); return fs.existsSync(p) && sha(p) === x.sha256 && bytes(p) === x.bytes; }),
  `${inv.filter((x) => sha(path.join(SRC_IMG_DIR, x.file)) !== x.sha256).length} 不一致`);

check('08 清单 role 分布 = stem-figure 5 / stem-formula 7 / option-figure 1 / option-formula 32 / options-table 2 / analysis-figure 2 / analysis-structure 1 / analysis-formula 40',
  (() => {
    const m = inv.reduce((a, x) => { a[x.role] = (a[x.role] || 0) + 1; return a; }, {});
    return JSON.stringify(m, Object.keys(m).sort()) === JSON.stringify(EXPECT_ROLES, Object.keys(EXPECT_ROLES).sort());
  })(),
  JSON.stringify(inv.reduce((a, x) => { a[x.role] = (a[x.role] || 0) + 1; return a; }, {})));

const occ = [...MD.matchAll(/!\[图\]\(([^)]+)\)/g)].map((m) => ({ file: path.basename(m[1]), line: lineOf(m.index) }));
check('09 清单 section 分布 = stem 12 / options 35 / analysis 43；每张 srcLine = 源 MD 实际行号且落在本题源行区间（Q2 L33–37 … Q12 L73–77）',
  sectionCount('stem') === 12 && sectionCount('options') === 35 && sectionCount('answer') === 0 && sectionCount('analysis') === 43
  && inv.every((x) => {
    const lo = lineOf(R[x.question].markStart);
    const hi = lineOf(srcRegion(x.question + 1).markStart);
    const hit = occ.filter((o) => o.file === x.file);
    return hit.length === 1 && hit[0].line === x.srcLine && x.srcLine >= lo && x.srcLine <= hi;
  }),
  `stem=${sectionCount('stem')} options=${sectionCount('options')} analysis=${sectionCount('analysis')}`);

check('10 各题 options 图数 = 0/3/8/3/2/1/1/4/3/5/5（Q2—Q12）且等于 counts.options',
  QNOS.every((no) => qBy[no].counts.options === EXPECT_COUNTS[no].options), QNOS.map((no) => qBy[no].counts.options).join(','));

check('11 各题三段计数与预期逐题一致，合计 90 图（题面 12 · 选项 35 · 解析 43）',
  QNOS.every((no) => JSON.stringify(qBy[no].counts) === JSON.stringify(EXPECT_COUNTS[no]))
  && qs.reduce((n, q) => n + q.counts.total, 0) === 90,
  QNOS.map((no) => 'Q' + no + JSON.stringify(qBy[no].counts)).join(' '));

// ---------- assets ----------
const assetFiles = fs.existsSync(ASSETS) ? fs.readdirSync(ASSETS).sort() : [];
check('12 assets/ 恰为 90 张原图（无多余文件、名字不变）',
  assetFiles.length === 90 && assetFiles.join(',') === EXPECT_FILES.slice().sort().join(','), `count=${assetFiles.length}`);

let byteOk = 0;
for (const f of EXPECT_FILES) {
  const a = path.join(ASSETS, f); const s = path.join(SRC_IMG_DIR, f);
  if (fs.existsSync(a) && fs.existsSync(s) && sha(a) === sha(s) && bytes(a) === bytes(s)) byteOk++;
}
check('13 assets 90/90 与源逐字节一致（sha256 + 字节数）', byteOk === 90, `${byteOk}/90`);

const totalBytes = assetFiles.reduce((n, f) => n + bytes(path.join(ASSETS, f)), 0);
const invBytes = inv.reduce((n, x) => n + x.bytes, 0);
check('14 assets 总大小 = 清单字节合计且 < 1 MB', totalBytes === invBytes && totalBytes < 1024 * 1024, `${totalBytes} B`);

// ---------- 文档顺序与引用 ----------
const srcRegionFiles = srcFilesInRegion(R[2].start, R[12].end);
check('15 独立扫描源 Q2—Q12 区间得图序 = 003.jpg—092.jpg（90 张，无重复）',
  srcRegionFiles.length === 90 && srcRegionFiles.join(',') === EXPECT_FILES.join(','),
  `n=${srcRegionFiles.length} first=${srcRegionFiles[0]} last=${srcRegionFiles[srcRegionFiles.length - 1]}`);

check('16 数据块级文档顺序（各题 题面→选项→答案→解析，再按题号）= 源图序 003—092',
  refFiles.join(',') === EXPECT_FILES.join(','), `blocks=${refFiles.length} first=${refFiles[0]} last=${refFiles[refFiles.length - 1]}`);

check('17 图片引用总数 = 90，无重复、无缺图（块引用 90 = 清单 90），且每张被引图都在 assets/',
  refFiles.length === 90 && uniq(refFiles).length === 90 && refFiles.join(',') === inv.map((x) => x.file).join(',') && refFiles.every((f) => fs.existsSync(path.join(ASSETS, f))),
  `refs=${refFiles.length} unique=${uniq(refFiles).length}`);

check('18 全部图块字段齐全（file/width/height/alt/role/srcLine），alt 非空（>6 字符）、srcLine 为正整数',
  allImgBlocks.every((b) => b.file && Number.isInteger(b.width) && b.width > 0 && Number.isInteger(b.height) && b.height > 0 && typeof b.alt === 'string' && b.alt.length > 6 && typeof b.role === 'string' && b.role.length > 0 && Number.isInteger(b.srcLine) && b.srcLine > 0),
  `blocks=${allImgBlocks.length}`);

check('19 alt 口径：11 张（013/022/025/033/046/047/048/050/056/064/080）以「据图面：」开头，其余 79 张统一为「公式/符号片段（源图，未转写）」',
  inv.filter((x) => SPECIAL_FILES.includes(x.file)).every((x) => x.alt.startsWith('据图面：'))
  && inv.filter((x) => !SPECIAL_FILES.includes(x.file)).every((x) => x.alt === FORMULA_ALT)
  && inv.filter((x) => !SPECIAL_FILES.includes(x.file)).length === 79,
  `据图面=${inv.filter((x) => x.alt.startsWith('据图面：')).length} 统一=${inv.filter((x) => x.alt === FORMULA_ALT).length}`);

check('20 清单与块级字段一致：每张图的 role/alt/尺寸/行号 = 图片清单；选项图带 option 标记 A/B/C/D',
  (() => {
    const byFile = new Map(inv.map((x) => [x.file, x]));
    return allImgBlocks.every((b) => {
      const e = byFile.get(b.file);
      return e && e.role === b.role && e.alt === b.alt && e.width === b.width && e.height === b.height && e.srcLine === b.srcLine;
    }) && inv.filter((x) => x.section === 'options' && x.role !== 'options-table').every((x) => ['A', 'B', 'C', 'D'].includes(x.option));
  })(),
  'inventory ↔ blocks');

// ---------- 选项模型 ----------
check('21 选项模型：Q2 行内文字 4 项；Q3–Q6/Q9–Q12 行内图文 4 项（共 9 题 36 项）；Q7/Q8 为选项表图片（033.jpg / 046.jpg），占位噪声均为 AA BB CC DD',
  qBy[2].options.kind === 'inline-options' && qBy[2].options.items.length === 4 && qBy[2].counts.options === 0
  && [3, 4, 5, 6, 9, 10, 11, 12].every((no) => qBy[no].options.kind === 'inline-options' && qBy[no].options.items.length === 4 && qBy[no].counts.options > 0)
  && [7, 8].every((no) => qBy[no].options.kind === 'image-table' && qBy[no].options.placeholderNoise === 'AA BB CC DD' && qBy[no].options.image === (no === 7 ? '033.jpg' : '046.jpg'))
  && qs.filter((q) => q.options.items).length === 9 && qs.filter((q) => q.options.items).reduce((n, q) => n + q.options.items.length, 0) === 36,
  `inline=${qs.filter((q) => q.options.kind === 'inline-options').length} table=${qs.filter((q) => q.options.kind === 'image-table').length}`);

check('22 行内选项 A–D 顺序且首块为以选项字母开头的文本块；Q2 全部纯文本，其余行内题均含图片；Q7/Q8 选项表 alt 以「据图面：」开头',
  qs.filter((q) => q.options.items).every((q) => q.options.items.map((it) => it.label).join(',') === 'A,B,C,D'
    && q.options.items.every((it) => it.blocks.length > 0 && it.blocks[0].type === 'text' && it.blocks[0].text.startsWith(it.label)))
  && qBy[2].options.items.every((it) => it.blocks.every((b) => b.type === 'text'))
  && [3, 4, 5, 6, 9, 10, 11, 12].every((no) => qBy[no].options.items.some((it) => it.blocks.some((b) => b.type === 'image')))
  && [7, 8].every((no) => qBy[no].options.alt.startsWith('据图面：') && qBy[no].options.role === 'options-table'),
  'labels/block shape');

// ---------- 逐题内容 ----------
const txt = (q) => flattenBlocks(q).filter((b) => b.type === 'text').map((b) => b.text).join('|');
const imgSeq = (no) => flattenBlocks(qBy[no]).filter((b) => b.type === 'image').map((b) => b.file);

check('23 Q2：题面无图、行内文字选项含发蓝处理/阳极氧化/表面渗镀/喷涂油漆；解析图 003/004 且含防锈分析（答案 D）',
  imgSeq(2).join(',') === '003.jpg,004.jpg' && qBy[2].stemBlocks.every((b) => b.type === 'text')
  && ['福建舰', '防锈措施', '不形成表面钝化膜'].every((k) => qBy[2].stemBlocks.map((b) => b.text || '').join('').includes(k))
  && ['发蓝处理', '阳极氧化', '表面渗镀', '喷涂油漆'].every((k) => qBy[2].options.items.map((it) => it.blocks[0].text).join('|').includes(k))
  && ['发蓝处理', '阳极氧化', '表面渗镀', '喷涂油漆'].every((k) => txt(qBy[2]).includes(k)),
  imgSeq(2).join(','));

check('24 Q3：选项图 005/006/007，选项含蒸馏法/过滤法/青蒿素/苯甲酸；解析无图且有总评文字',
  imgSeq(3).join(',') === '005.jpg,006.jpg,007.jpg' && qBy[3].analysisBlocks.every((b) => b.type === 'text')
  && ['蒸馏法分离', '过滤法分离苯酚和', '青蒿素', '苯甲酸'].every((k) => txt(qBy[3]).includes(k))
  && txt(qBy[3]).includes('本题考查了物质分离提纯的方法'),
  imgSeq(3).join(','));

check('25 Q4：选项图 008—015 连续、解析图 016/017；题干含化学用语，选项含凯芙拉，解析含亚铜氨 +1/+2 价判断',
  imgSeq(4).join(',') === '008.jpg,009.jpg,010.jpg,011.jpg,012.jpg,013.jpg,014.jpg,015.jpg,016.jpg,017.jpg'
  && txt(qBy[4]).includes('化学用语可以表达化学过程') && txt(qBy[4]).includes('凯芙拉')
  && txt(qBy[4]).includes('亚铜氨中铜元素为+1价') && qBy[4].sourceRefs.images.find((x) => x.file === '013.jpg').option === 'C',
  imgSeq(4).join(','));

check('26 Q5：选项图 018/019（A 图文夹排）与 020（D）、解析图 021；选项 A 首块「A」后接图 018；解析含 VSEPR / 元素周期律 / 泡利原理',
  imgSeq(5).join(',') === '018.jpg,019.jpg,020.jpg,021.jpg'
  && qBy[5].options.items[0].blocks[0].type === 'text' && qBy[5].options.items[0].blocks[0].text === 'A'
  && qBy[5].options.items[0].blocks[1].file === '018.jpg' && qBy[5].options.items[1].blocks.length === 1
  && ['VSEPR模型包括孤电子对', '元素周期律', '泡利不相容原理', '本题考查了元素、原子和分子的相关理论'].every((k) => txt(qBy[5]).includes(k)),
  imgSeq(5).join(','));

check('27 Q6：题面 022、选项 023/024、解析 025—030；含鹰爪甲素/手性碳/同分异构体，保留源文「不等额」',
  imgSeq(6).join(',') === '022.jpg,023.jpg,024.jpg,025.jpg,026.jpg,027.jpg,028.jpg,029.jpg,030.jpg'
  && ['鹰爪甲素', '手性碳', '同分异构体', '不等额'].every((k) => txt(qBy[6]).includes(k))
  && qBy[6].sourceRefs.images.find((x) => x.file === '022.jpg').section === 'stem'
  && qBy[6].sourceRefs.images.find((x) => x.file === '025.jpg').section === 'analysis',
  imgSeq(6).join(','));

check('28 Q7：题面 031/032、选项表 033、解析 034—045；所有文本块不含占位「AA BB CC DD」；解析含碳酸钠/酚酞',
  imgSeq(7).join(',') === Array.from({ length: 15 }, (_, i) => String(31 + i).padStart(3, '0') + '.jpg').join(',')
  && !txt(qBy[7]).includes('AA BB CC DD') && qBy[7].options.image === '033.jpg'
  && ['碳酸钠', '酚酞', '本题考查了化学方程式书写'].every((k) => txt(qBy[7]).includes(k)),
  imgSeq(7).join(','));

check('29 Q8：选项表 046、解析 047/048/049；所有文本块不含占位「AA BB CC DD」；保留源文「第个碳原子」',
  imgSeq(8).join(',') === '046.jpg,047.jpg,048.jpg,049.jpg'
  && !txt(qBy[8]).includes('AA BB CC DD') && qBy[8].options.image === '046.jpg'
  && ['结构决定性质', '第个碳原子', '甘油', '石墨'].every((k) => txt(qBy[8]).includes(k)),
  imgSeq(8).join(','));

check('30 Q9：题面 050、选项 051—054、解析无图；含主族元素 W/X/Y/Z 与元素推断答案；保留源文「X是0」',
  imgSeq(9).join(',') === '050.jpg,051.jpg,052.jpg,053.jpg,054.jpg'
  && qBy[9].analysisBlocks.every((b) => b.type === 'text')
  && ['主族元素W、X、Y、Z', 'X是0', '本题考查了元素推断'].every((k) => txt(qBy[9]).includes(k)),
  imgSeq(9).join(','));

check('31 Q10：题面 055/056、选项 057/058/059、解析 060/061；含液氨与「（夹持装置略）下列说法」原文',
  imgSeq(10).join(',') === '055.jpg,056.jpg,057.jpg,058.jpg,059.jpg,060.jpg,061.jpg'
  && ['液氨', '（夹持装置略）下列说法', '碱石灰', '双口烧瓶'].every((k) => txt(qBy[10]).includes(k)),
  imgSeq(10).join(','));

check('32 Q11：题面 062—064、选项 065—069、解析 070—077；选项 A 首块「AI为」以 A 开头；含晶胞/配位数/质量分数分析',
  imgSeq(11).join(',') === Array.from({ length: 16 }, (_, i) => String(62 + i).padStart(3, '0') + '.jpg').join(',')
  && qBy[11].options.items[0].blocks[0].text === 'AI为'
  && ['晶胞', '配位数', 'Au原子有1个', '质量分数为75%'].every((k) => txt(qBy[11]).includes(k)),
  imgSeq(11).join(','));

check('33 Q12：题面 078—080、选项 081—085、解析 086—092；含同素异形体/熵减；保留源文「0g分子」「0中存在两种氧氧键」',
  imgSeq(12).join(',') === Array.from({ length: 15 }, (_, i) => String(78 + i).padStart(3, '0') + '.jpg').join(',')
  && ['同素异形体', '熵减', '0g分子', '0中存在两种氧氧键'].every((k) => txt(qBy[12]).includes(k)),
  imgSeq(12).join(','));

const textLens = {};
check('34 文本逐字重建：11 题文本块去图、去题号/正确答案/解析标记、去 Q7/Q8 占位噪声后与源段逐字一致（squash 比对）',
  QNOS.every((no) => {
    const act = squash(textAll(qBy[no]));
    textLens[no] = act.length;
    return act === expectedSquash(no);
  }),
  QNOS.map((no) => `Q${no}:${textLens[no]}`).join(' '));

check('35 源锚点与偏移：11 题 mdStartLine=题号行、mdEndLine=下一题号行；stem/options/answer/analysis 锚点行号与偏移递增且落在题块内',
  QNOS.every((no) => {
    const q = qBy[no]; const r = R[no]; const a = q.sourceRefs.anchors;
    const nextNo = no + 1;
    const endLine = lineOf(srcRegion(nextNo).markStart);
    const ansLine = lineOf(r.start + r.ansAt);
    const anaLine = lineOf(r.start + r.anaAt);
    const optAnchor = a.optionsStart || a.optionsImage;
    return q.sourceRefs.mdStartLine === lineOf(r.markStart)
      && q.sourceRefs.mdEndLine === endLine
      && q.sourceRefs.mdStartOffset === r.start
      && q.sourceRefs.mdEndOffset === r.end
      && a.stem.line === lineOf(r.markStart) && a.answer.line === ansLine && a.analysis.line === anaLine
      && optAnchor && optAnchor.line === lineOf(r.markStart)
      && a.stem.offset === r.start && optAnchor.offset > a.stem.offset && a.answer.offset > optAnchor.offset && a.analysis.offset > a.answer.offset
      && a.analysis.offset < r.end;
  }),
  QNOS.map((no) => `${no}:${qBy[no].sourceRefs.mdStartLine}-${qBy[no].sourceRefs.mdEndLine}`).join(' '));

// ---------- 源缺陷 ----------
const allDefects = [...d.sourceDefects, ...qs.flatMap((q) => q.sourceDefects)];
const defectIds = allDefects.map((x) => x.id);
check('36 源缺陷结构完整：卷级 1 + 各题 3/3/3/3/5/3/4/5/4/4/4 = 42 条；id 唯一；where/kind/text 非空',
  allDefects.length === 42 && uniq(defectIds).length === 42
  && QNOS.every((no) => qBy[no].sourceDefects.length === EXPECT_DEFECTS[no])
  && allDefects.every((x) => x.id && x.where && x.kind && x.text && x.text.length > 15),
  `total=${allDefects.length} perQ=${QNOS.map((no) => qBy[no].sourceDefects.length).join(',')}`);

check('37 逐题源缺陷关键词到位（边界粘连、标记粘连、选项形态、OCR/占位/标点疑点等）',
  (() => {
    const kw = {
      2: ['2题型', '正确答案', '发蓝处理'],
      3: ['3题型', '正确答案', '蒸馏法分离'],
      4: ['4题型', '正确答案', '凯芙拉'],
      5: ['5题型', '正确答案', '![018]'],
      6: ['6题型', '正确答案', '不等额'],
      7: ['7题型', '正确答案', 'AA BB CC DD'],
      8: ['8题型', '正确答案', '第个碳原子'],
      9: ['9题型', '正确答案', 'X是0'],
      10: ['10题型', '正确答案', '（夹持装置略）'],
      11: ['11题型', '正确答案', 'AI为'],
      12: ['12题型', '正确答案', '0g'],
    };
    return QNOS.every((no) => { const t = qBy[no].sourceDefects.map((x) => x.text + '|' + x.kind).join('|'); return kw[no].every((k) => t.includes(k)); });
  })(),
  QNOS.map((no) => `${no}:${qBy[no].sourceDefects.length}`).join(' '));

check('38 卷级缺陷与口径：源 MD 头 images: 325 与「配图：0」矛盾已登记；policy 声明原样拷贝/不改写/不臆补；缺陷文本声明原样保留/只登记',
  d.sourceDefects.length === 1 && d.sourceDefects[0].text.includes('配图：0') && d.sourceDefects[0].text.includes('images: 325')
  && /原样拷贝/.test(d.source.policy) && /不臆补/.test(d.source.policy) && /不改写/.test(d.source.policy)
  && /原样保留|未改文字|只登记/.test(allDefects.map((x) => x.text).join('|')),
  d.sourceDefects.map((x) => x.id).join(','));

// ---------- 人工复核 ----------
const allReview = qs.flatMap((q) => q.needsHumanReview);
const singles = allReview.filter((r) => r.file);
const groups = allReview.filter((r) => !r.file);
const groupFiles = groups.flatMap((r) => r.files);
const singlesPerQ = Object.fromEntries(QNOS.map((no) => [no, qBy[no].needsHumanReview.filter((r) => r.file).length]));
check('39 needsHumanReview：11 张单图（013/022/025/033/046/047/048/050/056/064/080，分布 Q4/Q7/Q9/Q10/Q11/Q12 各 1、Q6 2、Q8 3）+ 11 组公式片段（每题 1 组，共 79 张）；并集 90 张不重不漏',
  singles.length === 11 && singles.map((r) => r.file).join(',') === SPECIAL_FILES.join(',')
  && groups.length === 11 && groups.every((r) => r.count === r.files.length && r.files.length > 0)
  && groupFiles.length === 79
  && QNOS.every((no) => qBy[no].needsHumanReview.some((r) => !r.file))
  && singlesPerQ[6] === 2 && singlesPerQ[8] === 3
  && [4, 7, 9, 10, 11, 12].every((no) => singlesPerQ[no] === 1) && [2, 3, 5].every((no) => singlesPerQ[no] === 0)
  && uniq([...singles.map((r) => r.file), ...groupFiles]).length === 90
  && [...singles.map((r) => r.file), ...groupFiles].sort().join(',') === EXPECT_FILES.slice().sort().join(','),
  `singles=${singles.length} groups=${groups.length} groupFiles=${groupFiles.length}`);

check('40 needsHumanReview kind/reason：单图 kind 按 figure/options-table/structure 分类；组 kind=formula-fragments 且 reason 含「公式/符号片段未逐张转写」；全部 reason>10 字',
  singles.every((r) => SINGLE_KINDS[r.file] === r.kind && r.reason.length > 10)
  && groups.every((r) => r.kind === 'formula-fragments' && r.reason.includes('公式/符号片段未逐张转写') && r.reason.length > 10)
  && singles.filter((r) => r.kind === 'options-table').map((r) => r.file).join(',') === '033.jpg,046.jpg'
  && singles.filter((r) => r.kind === 'structure').map((r) => r.file).join(',') === '047.jpg',
  singles.map((r) => r.file + '/' + r.kind).join(' '));

// ---------- HTML ----------
const imgsInHtml = [...html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
check('41 index.html 存在且恰含 90 个 <img>，src 全为 assets/ 相对路径（jpg）',
  fs.existsSync(HTML_PATH) && imgsInHtml.length === 90 && imgsInHtml.every((s) => /^assets\/\d{3}\.jpg$/.test(s)),
  `refs=${imgsInHtml.length}`);

check('42 HTML 图序 = assets/003.jpg … assets/092.jpg（与源一致）',
  imgsInHtml.join(',') === EXPECT_FILES.map((f) => 'assets/' + f).join(','),
  `${imgsInHtml[0]} … ${imgsInHtml[imgsInHtml.length - 1]}`);

check('43 HTML 逐题分区计数：11 题各卡图片数 = 源计数；正文（题面+选项）与解答（解析）分区计数正确；Q7/Q8 选项容器内为选项表图且不含占位噪声文本；36 个 class="opt"；导航 12 链接',
  (() => {
    let ok = true;
    const cnt = (s) => (s.match(/<img\b/g) || []).length;
    for (const no of QNOS) {
      const start = html.indexOf(`<article class="card" id="q${no}"`);
      const end = no < 12 ? html.indexOf(`<article class="card" id="q${no + 1}"`) : html.indexOf('</main>');
      const art = html.slice(start, end);
      const [body, sol] = art.split('<section class="solution"');
      const q = qBy[no];
      if (cnt(art) !== q.counts.total || cnt(body) !== q.counts.stem + q.counts.options || cnt(sol) !== q.counts.answer + q.counts.analysis) ok = false;
      const optCount = (art.match(/class="opt"/g) || []).length;
      if (q.options.items ? optCount !== 4 : optCount !== 0) ok = false;
      if (q.options.kind === 'image-table') {
        const opts = art.slice(art.indexOf('<div class="options">'), art.indexOf('<section class="solution"'));
        if (!opts.includes(`assets/${q.options.image}`) || opts.includes('AA BB CC DD')) ok = false;
      }
    }
    return ok && (html.match(/class="opt"/g) || []).length === 36
      && (html.match(/<article class="card" id="q\d+"/g) || []).length === 11
      && (html.match(/href="#q\d+" data-q="q\d+"/g) || []).length === 11
      && html.includes('href="#all" data-q="all"');
  })(),
  `imgs=${imgsInHtml.length} opts=${(html.match(/class="opt"/g) || []).length}`);

check('44 HTML 无外链/外部资源：无 http(s)://、无 <link>、无外链 script、无 @import、无 url(http)、无协议相对 src/href',
  !/https?:\/\//i.test(html) && !/<link\b/i.test(html) && !/<script[^>]+\bsrc=/i.test(html) && !/@import/i.test(html) && !/url\(\s*['"]?https?:/i.test(html) && !/(src|href)\s*=\s*["']\/\//i.test(html),
  `len=${html.length}`);

check('45 HTML 无 base64 内嵌图（data:image）', !/data:image/i.test(html), 'no data:image');

check('46 HTML 双态开关存在且默认隐藏答案：body.answers-hidden、只看题面/显示答案与解析、aria-pressed、classList.toggle、.answers-hidden .solution{display:none;}',
  html.includes('只看题面') && html.includes('显示答案与解析') && /<body class="answers-hidden">/.test(html)
  && html.includes("classList.toggle('answers-hidden'") && html.includes('aria-pressed') && html.includes('.answers-hidden .solution{display:none;}'),
  'default hidden');

check('47 HTML hash 路由：#all / #q2..#q12 及 -a 答案态；11 个题目筛选 href 与 data-q；QIDS 列表完整；hashchange 监听',
  html.includes('var QIDS=["q2","q3","q4","q5","q6","q7","q8","q9","q10","q11","q12"]')
  && html.includes("h==='all-a'") && html.includes("QIDS.indexOf(h.slice(0,-2))>=0")
  && QNOS.every((no) => html.includes(`href="#q${no}" data-q="q${no}"`))
  && html.includes("window.addEventListener('hashchange', applyHash)"),
  'routes');

check('48 HTML 90 个 img 的 width/height/alt 与数据一致；90 个 figcaption = 「file · W×H · role 中文名」；11 组答案/解析标题与 ansline（正确答案 <b>字母</b>）齐全',
  (() => {
    const ws = [...html.matchAll(/<img\b[^>]*\bsrc="assets\/([^"]+)"[^>]*\bwidth="(\d+)"[^>]*\bheight="(\d+)"[^>]*\balt="([^"]*)"/g)];
    if (ws.length !== 90) return false;
    const byFile = new Map(inv.map((x) => [x.file, x]));
    const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
    if (!ws.every((m) => { const e = byFile.get(m[1]); return e && Number(m[2]) === e.width && Number(m[3]) === e.height && unesc(m[4]) === e.alt; })) return false;
    const caps = [...html.matchAll(/<figcaption>(\d{3}\.jpg) · (\d+)×(\d+) · ([^<]*)<\/figcaption>/g)];
    if (caps.length !== 90) return false;
    if (!caps.every((m) => { const e = byFile.get(m[1]); return e && Number(m[2]) === e.width && Number(m[3]) === e.height && m[4] === (d.source.roleDefinitions[e.role] || e.role); })) return false;
    return (html.match(/<h3>答案<\/h3>/g) || []).length === 11 && (html.match(/<h3>解析<\/h3>/g) || []).length === 11
      && (html.match(/class="ansline"/g) || []).length === 11
      && QNOS.every((no) => html.includes(`正确答案 <b>${EXPECT_ANSWER[no]}</b>（解析末「故选${EXPECT_ANSWER[no]}」）`));
  })(),
  '90 img attrs + 90 figcaptions + 11 ansline');

// ---------- 确定性 ----------
const dataSha0 = sha(DATA_PATH), htmlSha0 = sha(HTML_PATH), assetSha0 = EXPECT_FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
execFileSync(process.execPath, [path.join(HERE, 'build.mjs')], { stdio: 'pipe' });
const dataSha1 = sha(DATA_PATH), htmlSha1 = sha(HTML_PATH), assetSha1 = EXPECT_FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
execFileSync(process.execPath, [path.join(HERE, 'build.mjs')], { stdio: 'pipe' });
const dataSha2 = sha(DATA_PATH), htmlSha2 = sha(HTML_PATH), assetSha2 = EXPECT_FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
check('49 确定性：两次重建 data / index.html / assets(90) 哈希一致',
  dataSha0 === dataSha1 && dataSha1 === dataSha2 && htmlSha0 === htmlSha1 && htmlSha1 === htmlSha2 && assetSha0 === assetSha1 && assetSha1 === assetSha2,
  `data=${dataSha2.slice(0, 12)} html=${htmlSha2.slice(0, 12)} assets=${crypto.createHash('sha256').update(assetSha2).digest('hex').slice(0, 12)}`);

// ---------- 证据（不计入断言） ----------
const evidence = [];
{
  const shots = ['edge-q2.png', 'edge-q3.png', 'edge-q7.png', 'edge-q12-answers.png'];
  const have = shots.filter((f) => fs.existsSync(path.join(REPORT_DIR, f)) && bytes(path.join(REPORT_DIR, f)) > 5000);
  evidence.push({ name: 'E1 Edge 无头渲染证据图（Q2 行内文字题面态 / Q3 行内图文选项题面态 / Q7 选项表题面态 / Q12 答案与解析态）', pass: have.length === shots.length, detail: have.length ? have.join(', ') : '未生成（见 README 说明）' });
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
    questions: 11,
    images: inv.length,
    imagesByQuestion: Object.fromEntries(QNOS.map((no) => ['Q' + no, invCount(no)])),
    countsByQuestion: Object.fromEntries(QNOS.map((no) => ['Q' + no, qBy[no].counts])),
    assetsTotalBytes: totalBytes,
    textCharsByQuestion: textLens,
    defects: { total: allDefects.length, sourceLevel: d.sourceDefects.length, perQuestion: Object.fromEntries(QNOS.map((no) => ['Q' + no, qBy[no].sourceDefects.length])) },
    needsHumanReview: { entries: allReview.length, singleImages: singles.length, groupEntries: groups.length, groupFiles: groupFiles.length },
    dataSha256: dataSha2,
    htmlSha256: htmlSha2,
  },
  checks,
  evidence,
};
fs.writeFileSync(path.join(REPORT_DIR, 'verify-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`P209_HB016_Q2Q12_VERIFY ${result} ${passed}/${passed + failed}`);
console.log(`evidence: ${evidence.map((e) => `${e.name}=${e.pass ? 'PASS' : 'MISSING'}`).join(' ; ')}`);
if (failed) process.exit(1);
