import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE = path.resolve(HERE, '..');
const REPO = path.resolve(HERE, '../../../../../../../..');
const DATA_PATH = path.join(SAMPLE, 'data/question-sample-v1.json');
const HTML_PATH = path.join(SAMPLE, 'index.html');
const ASSETS = path.join(SAMPLE, 'assets');
const REPORT_DIR = path.join(SAMPLE, 'reports');

const SRC_MD_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-016_2024-湖北高考-湖北卷-化学-网页正文.md';
const SRC_IMG_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-016/ext';
const MD = fs.readFileSync(path.join(REPO, SRC_MD_REL), 'utf8');
const SRC_IMG_DIR = path.join(REPO, SRC_IMG_REL);

const checks = [];
let passed = 0;
let failed = 0;
function check(name, ok, detail = '') {
  checks.push({ name, pass: !!ok, detail: String(detail).slice(0, 300) });
  if (ok) passed++; else { failed++; console.error('FAIL', name, String(detail).slice(0, 300)); }
}
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const bytes = (p) => fs.statSync(p).size;
const squash = (s) => s.replace(/\s+/g, '');

const d = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const html = fs.readFileSync(HTML_PATH, 'utf8');
const q1 = d.questions.find((q) => q.question === 1);
const q19 = d.questions.find((q) => q.question === 19);

const EXPECTED = [
  ['001.jpg', 657, 165, 'options-table', 'options'],
  ['002.jpg', 406, 49, 'analysis-reaction', 'analysis'],
  ['318.jpg', 576, 268, 'stem-route-map', 'stem'],
  ['319.jpg', 421, 123, 'subquestion-example', 'subQuestions'],
  ['320.jpg', 198, 163, 'subquestion-structure', 'subQuestions'],
  ['321.gif', 152, 48, 'subquestion-formula', 'subQuestions'],
  ['322.jpg', 960, 224, 'answer-equation', 'answer'],
  ['323.jpg', 264, 168, 'answer-structure', 'answer'],
  ['324.jpg', 262, 206, 'analysis-structure', 'analysis'],
  ['325.jpg', 664, 270, 'analysis-pathway', 'analysis'],
];
const FILES = EXPECTED.map((e) => e[0]);

check('01 data schema/版本/题量', d.schema === 'p209/question-sample/v1' && d.version === 'v1' && d.questions.length === 2, `schema=${d.schema} q=${d.questions.length}`);
check('02 题号=1,19 且题型分值与源一致', q1 && q19 && q1.type === '单选题' && q1.score === 3 && q19.type === '简答题' && q19.score === 14 && d.questions.map((q) => q.question).join(',') === '1,19');
check('03 源文切分得 19 题且 1—19 连续', (() => { const m = [...MD.matchAll(/(\d{1,2})题型：(单选题|简答题)\|分值:\s*(\d+)分/g)].map((x) => Number(x[1])); return m.length === 19 && m.join(',') === Array.from({ length: 19 }, (_, i) => i + 1).join(','); })());

// 图片清单
const inv = d.imageInventory;
check('04 图片清单 10 张、文件名与顺序正确', inv.length === 10 && inv.map((x) => x.file).join(',') === FILES.join(','));
check('05 清单宽高与独立测量值一致', inv.every((x, i) => x.width === EXPECTED[i][1] && x.height === EXPECTED[i][2]));
check('06 清单 role/section 与用途一致', inv.every((x, i) => x.role === EXPECTED[i][3] && x.section === EXPECTED[i][4]), inv.map((x) => `${x.file}:${x.role}/${x.section}`).join(' '));
check('07 清单 sha256/bytes 与源文件逐字节一致', inv.every((x) => { const p = path.join(SRC_IMG_DIR, x.file); return fs.existsSync(p) && sha(p) === x.sha256 && bytes(p) === x.bytes; }));

// assets
const assetFiles = fs.existsSync(ASSETS) ? fs.readdirSync(ASSETS).sort() : [];
check('08 assets/ 恰为 10 张原图（无多余文件）', assetFiles.length === 10 && FILES.slice().sort().join(',') === assetFiles.join(','), assetFiles.join(','));
let byteOk = 0;
for (const f of FILES) {
  const a = path.join(ASSETS, f);
  const s = path.join(SRC_IMG_DIR, f);
  if (fs.existsSync(a) && fs.existsSync(s) && sha(a) === sha(s) && bytes(a) === bytes(s)) byteOk++;
}
check('09 assets 10/10 与源逐字节一致', byteOk === 10, `${byteOk}/10`);
const totalBytes = assetFiles.reduce((n, f) => n + bytes(path.join(ASSETS, f)), 0);
check('10 assets 总大小 < 1 MB', totalBytes < 1024 * 1024, `${totalBytes} B`);

// 块级
const flattenBlocks = (q) => {
  const arr = [];
  for (const b of q.stemBlocks) arr.push({ ...b, where: 'stem' });
  for (const s of q.subQuestions) for (const b of s.blocks) arr.push({ ...b, where: 'subQ' + s.no });
  for (const b of q.answerBlocks) arr.push({ ...b, where: 'answer' });
  for (const b of q.analysisBlocks) arr.push({ ...b, where: 'analysis' });
  return arr;
};
const q1Imgs = [...q1.stemBlocks, ...q1.answerBlocks, ...q1.analysisBlocks].filter((b) => b.type === 'image').map((b) => b.file);
const q1OptImg = q1.options && q1.options.kind === 'image-table' ? q1.options.image : null;
const q19Imgs = flattenBlocks(q19).filter((b) => b.type === 'image').map((b) => b.file);
const allImgBlocks = [...flattenBlocks(q1), ...flattenBlocks(q19)].filter((b) => b.type === 'image');
const refCount = allImgBlocks.length + (q1OptImg ? 1 : 0);
check('11 图片引用总数 = 10（含 Q1 选项表），无缺图', refCount === 10, `blocks=${allImgBlocks.length} + options=${q1OptImg ? 1 : 0}`);
const refFiles = [q1OptImg, ...q1Imgs, ...q19Imgs];
check('12 文档顺序图片序列 = 001,002,318…325', refFiles.join(',') === FILES.join(','), refFiles.join(','));
check('13 所有图片块含 file/width/height/alt/role 且 alt 非空', allImgBlocks.every((b) => b.file && b.width > 0 && b.height > 0 && typeof b.alt === 'string' && b.alt.length > 6 && b.role));
check('14 每种被引用图片均在 assets 中存在', refFiles.every((f) => fs.existsSync(path.join(ASSETS, f))));

// Q1 结构
check('15 Q1 题干区无图、正文以「劳动人民」开头', q1.stemBlocks.every((b) => b.type === 'text') && q1.stemBlocks[0].text.startsWith('劳动人民的发明创造') && q1.stemBlocks.map((b) => b.text).join('').trimEnd().endsWith('（ ）'), q1.stemBlocks.map((b) => b.type).join(','));
check('16 Q1 选项是图片表 001.jpg，占位噪声 AA BB CC DD 不当选项文本', q1.options && q1.options.kind === 'image-table' && q1.options.image === '001.jpg' && q1.options.placeholderNoise === 'AA BB CC DD' && q1.options.width === 657 && q1.options.height === 165);
check('17 Q1 答案 C、故选 C、answerBlocks="C"', q1.answer === 'C' && q1.selectedChoice === 'C' && q1.answerBlocks.length === 1 && q1.answerBlocks[0].type === 'text' && q1.answerBlocks[0].text === 'C');
const q1a = q1.analysisBlocks;
const i002 = q1a.findIndex((b) => b.type === 'image' && b.file === '002.jpg');
check('18 Q1 解析含 A/B/C/D 四段且 002.jpg 在 D 段（「D、反应方程式为」之后、「个，」之前）', q1a.filter((b) => b.type === 'text' && /^[ABCD]、/.test(b.text)).length === 4 && i002 > 0 && q1a[i002 - 1].text === 'D、反应方程式为' && q1a[i002 + 1].text.startsWith('个，硫磺被还原') && q1a.filter((b) => b.type === 'image').length === 1);

// Q19 结构
check('19 Q19 无 options；stemBlocks 图序 = [318.jpg]', q19.options === null && q19.stemBlocks.filter((b) => b.type === 'image').map((b) => b.file).join(',') === '318.jpg');
check('20 Q19 路线图 318 位于「探索：」与「回答下列问题：」之间', q19.stemBlocks.length === 3 && q19.stemBlocks[0].type === 'text' && q19.stemBlocks[0].text.endsWith('探索：') && q19.stemBlocks[1].file === '318.jpg' && q19.stemBlocks[2].text === '回答下列问题：');
check('21 Q19 6 个小问齐且编号 1—6', q19.subQuestions.map((s) => s.no).join(',') === '1,2,3,4,5,6');
const subImgs = q19.subQuestions.flatMap((s) => s.blocks.filter((b) => b.type === 'image').map((b) => `${s.no}:${b.file}`));
check('22 Q19 小问内图片：5→319,320；6→321.gif，顺序一致', subImgs.join(',') === '5:319.jpg,5:320.jpg,6:321.gif', subImgs.join(','));
const s5 = q19.subQuestions.find((s) => s.no === 5).blocks.map((b) => b.type === 'text' ? 'T' : b.file).join('>');
check('23 小问（5）块序 T>319>T>320>T', s5 === 'T>319.jpg>T>320.jpg>T', s5);
check('24 Q19 答案覆盖（1）—（6）且含 322、323 两图', q19.answerItems.join(',') === '1,2,3,4,5,6' && q19.answerBlocks.filter((b) => b.type === 'image').map((b) => b.file).join(',') === '322.jpg,323.jpg' && q19.answerBlocks.some((b) => b.text && b.text.includes('碱石灰')) && q19.answerBlocks.some((b) => b.text && b.text.includes('甲基丙烯腈')) && q19.answerBlocks.some((b) => b.text && b.text.includes('（3）bc')));
check('25 Q19 解析仅（2）（3）（5）（6），缺（1）（4）如实登记', q19.analysisItems.join(',') === '2,3,5,6' && q19.missingAnalysisItems.join(',') === '1,4' && q19.analysisBlocks.filter((b) => b.type === 'image').map((b) => b.file).join(',') === '324.jpg,325.jpg');
check('26 Q19 解析图 324 在第（5）问、325 在第（6）问', q19.analysisBlocks.find((b) => b.file === '324.jpg').item === 5 && q19.analysisBlocks.find((b) => b.file === '325.jpg').item === 6);

// 文本逐字重建（独立于 build 的解析）
function sourceRegions(no) {
  const re = /(\d{1,2})题型：(单选题|简答题)\|分值:\s*(\d+)分/g;
  const ms = [...MD.matchAll(re)];
  const i = ms.findIndex((m) => Number(m[1]) === no);
  const start = ms[i].index + ms[i][0].length;
  const end = i + 1 < ms.length ? ms[i + 1].index : MD.length;
  const raw = MD.slice(start, end);
  const a = raw.indexOf('正确答案');
  const b = raw.indexOf('解析', a + 4);
  return { stem: raw.slice(0, a), answer: raw.slice(a + 4, b), analysis: raw.slice(b + 2) };
}
const textAll = (q) => {
  const arr = [];
  for (const bl of q.stemBlocks) if (bl.type === 'text') arr.push(bl.text);
  for (const s of q.subQuestions) for (const bl of s.blocks) if (bl.type === 'text') arr.push(bl.text);
  for (const bl of q.answerBlocks) if (bl.type === 'text') arr.push(bl.text);
  for (const bl of q.analysisBlocks) if (bl.type === 'text') arr.push(bl.text);
  return arr.join('\n');
};
const strip = (raw) => raw.replace(/!\[图\]\([^)]*\)/g, '').replace(/AA BB CC DD/g, '');
const r1 = sourceRegions(1);
const r19 = sourceRegions(19);
const exp1 = squash(strip(r1.stem) + strip(r1.answer) + strip(r1.analysis));
const exp19 = squash(strip(r19.stem) + strip(r19.answer) + strip(r19.analysis));
const act1 = squash(textAll(q1));
const act19 = squash(textAll(q19));
check('27 Q1 文本块重建 = 源段去图去标记（逐字）', act1 === exp1, `len act=${act1.length} src=${exp1.length}`);
check('28 Q19 文本块重建 = 源段去图去标记（逐字）', act19 === exp19, `len act=${act19.length} src=${exp19.length}`);
check('29 Q1 答案区源文 = C（与 answer 一致）', r1.answer.trim() === 'C' && q1.answer === r1.answer.trim());
check('30 题目块行锚点落在源行内且单调', q1.sourceRefs.mdStartLine === 28 && q1.sourceRefs.mdEndLine === 33 && q19.sourceRefs.mdStartLine === 165 && q19.sourceRefs.mdEndLine === 197 && inv.every((x) => typeof x.srcLine === 'number' && x.srcLine > 0));

// 源缺陷登记
const q1Def = q1.sourceDefects.map((x) => x.id + x.text).join('|');
const q19Def = q19.sourceDefects.map((x) => x.id + x.text).join('|');
check('31 源缺陷登记：Q1 含占位噪声/粘连；Q19 含缺(1)(4)且声明未臆补', q1Def.includes('AA BB CC DD') && q1Def.includes('个，') && q19Def.includes('缺（1）（4）') && q19Def.includes('未臆补') && q19Def.includes('垂排') && q19Def.includes('配图：0'));
check('32 needsHumanReview 只标疑点、不丢图（002/324 已原样保留显示）', q1.needsHumanReview.length >= 1 && q19.needsHumanReview.length >= 1 && [q1.needsHumanReview[0].file, q19.needsHumanReview[0].file].every((f) => refFiles.includes(f)) && refCount === 10);

// HTML
const imgsInHtml = [...html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
check('33 index.html 存在且含 10 个图片引用', fs.existsSync(HTML_PATH) && imgsInHtml.length === 10, `${imgsInHtml.length} refs`);
check('34 HTML 图序 = 001,002,318…325，且均为 assets/ 相对路径', imgsInHtml.join(',') === FILES.map((f) => 'assets/' + f).join(','), imgsInHtml.join(','));
const art1 = html.slice(html.indexOf('id="q1"'), html.indexOf('id="q19"'));
const art19 = html.slice(html.indexOf('id="q19"'));
check('35 HTML 内 Q1 2 图、Q19 8 图', (art1.match(/<img\b/g) || []).length === 2 && (art19.match(/<img\b/g) || []).length === 8, `q1=${(art1.match(/<img\b/g) || []).length} q19=${(art19.match(/<img\b/g) || []).length}`);
check('36 HTML 无任何外链/外部资源（http/https/协议相对/<link/外链 script/url()）', !/https?:\/\//i.test(html) && !/<link\b/i.test(html) && !/<script[^>]+\bsrc=/i.test(html) && !/url\(\s*['"]?https?:/i.test(html) && !/(src|href)\s*=\s*["']\/\//i.test(html));
check('37 HTML 无 base64 内嵌图（data:image）', !/data:image/i.test(html));
check('38 HTML 含「只看题面 / 显示答案与解析」双态开关，默认隐藏答案', html.includes('只看题面') && html.includes('显示答案与解析') && /<body class="answers-hidden">/.test(html) && html.includes("classList.toggle('answers-hidden'") && html.includes('aria-pressed'));
check('39 HTML 含 6 个小问容器与 hash 筛选（#q1/#q19）', (art19.match(/class="subq"/g) || []).length === 6 && html.includes("h==='q1'||h==='q19'") && html.includes('id="q1"') && html.includes('id="q19"'));
check('40 HTML img 的 width/height 属性与数据一致', (() => { const ws = [...html.matchAll(/<img\b[^>]*\bsrc="assets\/([^"]+)"[^>]*\bwidth="(\d+)"[^>]*\bheight="(\d+)"/g)]; if (ws.length !== 10) return false; return ws.every((m) => { const e = EXPECTED.find((x) => x[0] === m[1]); return e && Number(m[2]) === e[1] && Number(m[3]) === e[2]; }); })());

// 确定性：重跑 build 两次
const dataSha0 = sha(DATA_PATH), htmlSha0 = sha(HTML_PATH), assetSha0 = FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
execFileSync(process.execPath, [path.join(HERE, 'build.mjs')], { stdio: 'pipe' });
const dataSha1 = sha(DATA_PATH), htmlSha1 = sha(HTML_PATH), assetSha1 = FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
execFileSync(process.execPath, [path.join(HERE, 'build.mjs')], { stdio: 'pipe' });
const dataSha2 = sha(DATA_PATH), htmlSha2 = sha(HTML_PATH), assetSha2 = FILES.map((f) => sha(path.join(ASSETS, f))).join('|');
check('41 确定性：两次重建 data/index.html/assets 哈希一致', dataSha0 === dataSha1 && dataSha1 === dataSha2 && htmlSha0 === htmlSha1 && htmlSha1 === htmlSha2 && assetSha0 === assetSha1 && assetSha1 === assetSha2, `data=${dataSha2.slice(0, 12)} html=${htmlSha2.slice(0, 12)}`);

const evidence = [];
{
  const shots = ['edge-q1.png', 'edge-q19-answers.png'];
  const have = shots.filter((f) => fs.existsSync(path.join(REPORT_DIR, f)) && bytes(path.join(REPORT_DIR, f)) > 5000);
  evidence.push({ name: 'E1 Edge 无头渲染证据图（Q1 / Q19 答案态）', pass: have.length === shots.length, detail: have.length ? have.join(', ') : '未生成（见 README 说明）' });
}

fs.mkdirSync(REPORT_DIR, { recursive: true });
const result = failed === 0 ? 'PASS' : 'FAIL';
const report = {
  schema: 'p209/question-sample-verify/v1',
  generatedAt: '2027-01-01',
  result,
  passed,
  failed,
  total: passed + failed,
  summary: { questions: 2, images: 10, assetsTotalBytes: totalBytes, textCharsQ1: act1.length, textCharsQ19: act19.length, dataSha256: dataSha2, htmlSha256: htmlSha2 },
  checks,
  evidence,
};
fs.writeFileSync(path.join(REPORT_DIR, 'verify-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`P209_HB016_SAMPLE_VERIFY ${result} ${passed}/${passed + failed}`);
console.log(`evidence: ${evidence.map((e) => `${e.name}=${e.pass ? 'PASS' : 'MISSING'}`).join(' ; ')}`);
if (failed) process.exit(1);
