import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const ISOLATION = path.resolve(ROOT, '..');
const REPO = path.resolve(HERE, ...Array(8).fill('..'));
const GEN_DATE = '2027-01-01';

const DATA_PATH = path.join(ROOT, 'data/question-sample-v1.json');
const HTML_PATH = path.join(ROOT, 'index.html');
const ASSETS_DIR = path.join(ROOT, 'assets');
const REPORT_PATH = path.join(ROOT, 'reports/verify-report.json');
const BUILD_PATH = path.join(HERE, 'build.mjs');
const REPORTS_DIR = path.join(ROOT, 'reports');

const SRC_MD_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-016_2024-湖北高考-湖北卷-化学-网页正文.md';
const SRC_IMG_DIR = path.join(REPO, '数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-016/ext');
const SRC_MD = path.join(REPO, SRC_MD_REL);

const FROZEN = [
  { dir: 'v35-化学2024小样', questions: [1, 19], images: 10, bytes: 22093, sha256: '5e91b2779d70a79c0e789b956a4411b6c6b7ceaf22936eed9a9cde13c4d67a9b' },
  { dir: 'v35-化学2024Q2Q12', questions: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], images: 90, bytes: 140421, sha256: 'bd426be131f400a7db3a8817bb0cae512ca780c0ab4b7fc845579e6c02873d51' },
  { dir: 'v35-化学2024高图题', questions: [13, 14], images: 73, bytes: 78520, sha256: '4e4b15280055980e1733a36d196f93b01d1527ab5c6c7f8a0bae2c458b88c482' },
  { dir: 'v35-化学2024Q15Q16', questions: [15, 16], images: 30, bytes: 44181, sha256: '11050b5bc2f5c23ef3fb8e57f27d05df257f592a970ee0ea9798c0b94f78025e' },
  { dir: 'v35-化学2024简答高图题', questions: [17, 18], images: 122, bytes: 118784, sha256: '582ef4d08f65eb172d15d38a30deb0b05496a86a2c1be30d3f6a4da94a9ce957' },
];
const EXPECTED_MD_SHA = '54a4b5af5e956eb141c22c5e8527fe736cdbf6d5d242839161fa97a16f7e52d8';
const EXPECTED_MD_BYTES = 38135;
const EXPECTED_FILES = Array.from({ length: 325 }, (_, i) => {
  const n = i + 1;
  return String(n).padStart(3, '0') + ((n === 292 || n === 321) ? '.gif' : '.jpg');
});
const EXPECTED_PER_Q = [2, 2, 3, 10, 4, 9, 15, 4, 5, 7, 16, 15, 36, 37, 2, 28, 54, 68, 8];
const EXPECTED_PER_Q_DEFECTS = [3, 3, 3, 3, 3, 5, 3, 4, 5, 4, 4, 4, 6, 8, 7, 6, 7, 7, 7];
const EXPECTED_CHOICE_ANSWERS = ['C', 'D', 'B', 'B', 'A', 'B', 'A', 'B', 'D', 'C', 'C', 'D', 'C', 'B', 'B'];
const EXPECTED_UNCOVERED = ['001.jpg', '318.jpg', '319.jpg', '320.jpg', '321.gif', '322.jpg', '323.jpg', '325.jpg'];
const EXPECTED_ROLE_CN = {
  'options-table': '选项表', 'analysis-reaction': '解析反应式', 'stem-route-map': '合成路线图',
  'subquestion-example': '题干已知（小问）', 'subquestion-structure': '题干结构（小问）', 'subquestion-formula': '题干分子式（小问）',
  'answer-equation': '答案方程式', 'answer-structure': '答案结构', 'answer-formula': '答案公式/符号片段', 'answer-orbital': '答案轨道表示式',
  'analysis-structure': '解析结构', 'analysis-pathway': '解析流程', 'analysis-formula': '解析公式/符号片段', 'analysis-figure': '解析图/模型/标注图',
  'analysis-orbital': '解析轨道表示式', 'analysis-equation': '解析方程式',
  'stem-figure': '题面图/表/装置/结构', 'stem-formula': '题面公式/符号片段',
  'option-figure': '选项示意图/结构图', 'option-formula': '选项公式/符号片段', 'option-equation': '选项方程式',
};

const checks = [];
const add = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail: String(detail) });
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const lineOf = (text, offset) => {
  let n = 1;
  for (let i = 0; i < offset && i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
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
function countImgs(arr) { return (arr || []).filter((b) => b.type === 'image').length; }
function countsOf(q) {
  let stem = countImgs(q.stemBlocks);
  if (Array.isArray(q.subQuestions)) stem += q.subQuestions.reduce((a, s) => a + countImgs(s.blocks), 0);
  let options = 0;
  if (q.options) options = q.options.kind === 'image-table' ? 1 : (q.options.items || []).reduce((a, it) => a + countImgs(it.blocks), 0);
  const answer = countImgs(q.answerBlocks);
  const analysis = countImgs(q.analysisBlocks);
  return { stem, options, answer, analysis, total: stem + options + answer + analysis };
}
function textStats(qs) {
  const blocks = [];
  for (const q of qs) {
    blocks.push(...(q.stemBlocks || []));
    if (q.options && q.options.kind === 'inline-options') for (const it of q.options.items) blocks.push(...it.blocks);
    if (Array.isArray(q.subQuestions)) for (const s of q.subQuestions) blocks.push(...s.blocks);
    blocks.push(...(q.answerBlocks || []));
    blocks.push(...(q.analysisBlocks || []));
  }
  let n = 0, chars = 0;
  for (const b of blocks) if (b.type === 'text') { n++; chars += b.text.replace(/\s+/g, ' ').trim().length; }
  return { blocks: n, chars };
}
function imageRefs(q) {
  const out = [];
  for (const b of (q.stemBlocks || [])) if (b.type === 'image') out.push({ file: b.file, width: b.width, height: b.height, alt: b.alt, role: b.role, srcLine: b.srcLine });
  if (q.options && q.options.kind === 'inline-options') {
    for (const it of q.options.items) for (const b of it.blocks) if (b.type === 'image') out.push({ file: b.file, width: b.width, height: b.height, alt: b.alt, role: b.role, srcLine: b.srcLine });
  } else if (q.options && q.options.kind === 'image-table') {
    const o = q.options;
    out.push({ file: o.image, width: o.width, height: o.height, alt: o.alt, role: o.role, srcLine: o.srcLine });
  }
  if (Array.isArray(q.subQuestions)) for (const s of q.subQuestions) for (const b of s.blocks) if (b.type === 'image') out.push({ file: b.file, width: b.width, height: b.height, alt: b.alt, role: b.role, srcLine: b.srcLine });
  for (const b of (q.answerBlocks || [])) if (b.type === 'image') out.push({ file: b.file, width: b.width, height: b.height, alt: b.alt, role: b.role, srcLine: b.srcLine });
  for (const b of (q.analysisBlocks || [])) if (b.type === 'image') out.push({ file: b.file, width: b.width, height: b.height, alt: b.alt, role: b.role, srcLine: b.srcLine });
  return out;
}

const D = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const dataBuf = fs.readFileSync(DATA_PATH);
const html = fs.readFileSync(HTML_PATH, 'utf8');
const htmlBuf = Buffer.from(html, 'utf8');
const inv = D.imageInventory;
const invByFile = new Map(inv.map((x) => [x.file, x]));
const qByNo = new Map(D.questions.map((q) => [q.question, q]));
const sources = new Map();
const sourceActual = new Map();
for (const f of FROZEN) {
  const p = path.join(ISOLATION, f.dir, 'data/question-sample-v1.json');
  const buf = fs.readFileSync(p);
  sourceActual.set(f.dir, { buf, data: JSON.parse(buf.toString('utf8')), sha256: sha256(buf), bytes: buf.length });
}

const srcMeta = D.mergeSources || [];
const frozenOk = srcMeta.length === 5 && srcMeta.every((m) => {
  const f = FROZEN.find((x) => x.dir === m.sampleDir);
  const a = sourceActual.get(m.sampleDir);
  return !!f && !!a && m.dataBytes === a.bytes && m.bytes === undefined && m.dataSha256 === a.sha256 && a.sha256 === f.sha256 && a.bytes === f.bytes;
});
add('01 五个来源小样 data 均冻结：bytes/sha256 与预期及 mergeSources 一致（只读未改）', frozenOk, srcMeta.map((m) => `${m.sampleDir}:${m.dataSha256.slice(0, 8)}/${m.dataBytes}`).join(' '));

const mdBuf = fs.readFileSync(SRC_MD);
const md = mdBuf.toString('utf8');
add('02 源 MD 冻结：sha256/bytes 与 source 元数据及预期一致', sha256(mdBuf) === EXPECTED_MD_SHA && mdBuf.length === EXPECTED_MD_BYTES && D.source.markdownSha256 === EXPECTED_MD_SHA && D.source.markdownBytes === EXPECTED_MD_BYTES, `${sha256(mdBuf).slice(0, 16)} ${mdBuf.length} B`);

add('03 schema=p209/question-sample/v1 · version=v1-fullpaper · generatedAt 固定 · 标题含 19 题 325 图', D.schema === 'p209/question-sample/v1' && D.version === 'v1-fullpaper' && D.generatedAt === GEN_DATE && /整卷合并小样（19 题 325 图）/.test(D.title), `${D.schema} / ${D.version} / ${D.generatedAt}`);

const p = D.paper || {};
const pOk = p.id === 'HB-016' && p.subject === '化学' && p.year === 2024 && p.region === '湖北' && p.questionCount === 19 && p.choiceCount === 15 && p.freeCount === 4 && p.totalScore === 100 && p.scoreBreakdown?.choice === 45 && p.scoreBreakdown?.free === 55 && p.durationMinutes === 75 && Object.keys(p.scoreBreakdown?.byQuestion || {}).length === 19;
add('04 卷面元数据：HB-016 化学 2024 湖北 · 19 题（15 单选 + 4 简答）· 100 分 · 75 分钟备注', pOk, `choice=${p.choiceCount} free=${p.freeCount} score=${p.totalScore} duration=${p.durationMinutes}`);

add('05 questions 恰 19 题且题号 1—19 连续唯一', D.questions.length === 19 && D.questions.map((q) => q.question).join(',') === Array.from({ length: 19 }, (_, i) => i + 1).join(','), D.questions.map((q) => q.question).join(','));

for (let n = 1; n <= 19; n++) {
  const q = qByNo.get(n);
  const m = srcMeta.find((s) => (s.questions || []).includes(n));
  const srcQ = m ? sourceActual.get(m.sampleDir)?.data.questions.find((x) => x.question === n) : null;
  add(`Q${String(n).padStart(2, '0')} 合并题对象与来源小样深度相等（不改写）`, !!q && !!srcQ && JSON.stringify(q) === JSON.stringify(srcQ), `${m?.sampleDir || '?'} · Q${n}`);
}

const choices = D.questions.filter((q) => q.options);
const frees = D.questions.filter((q) => !q.options);
const choiceSum = choices.reduce((a, q) => a + q.score, 0);
const freeSum = frees.reduce((a, q) => a + q.score, 0);
const freeScores = frees.map((q) => `Q${q.question}:${q.score}`).join(',');
add('06 题型分值：15 单选×3=45 分；Q16—Q19 简答 13/14/14/14=55 分；合计 100 分', choices.length === 15 && choices.every((q) => q.type === '单选题' && q.score === 3) && frees.length === 4 && frees.every((q) => q.type === '简答题') && freeSum === 55 && choiceSum === 45 && freeScores === 'Q16:13,Q17:14,Q18:14,Q19:14', `choice=${choices.length}/${choiceSum} free=${frees.length}/${freeSum} ${freeScores}`);

const ansSeq = choices.map((q) => q.answer);
const ansOk = choices.length === 15 && ansSeq.join('') === EXPECTED_CHOICE_ANSWERS.join('') && choices.every((q, i) => q.selectedChoice === EXPECTED_CHOICE_ANSWERS[i] && q.answer === q.selectedChoice);
add('07 15 道单选答案序列与 selectedChoice 一致：C/D/B/B/A/B/A/B/D/C/C/D/C/B/B', ansOk, ansSeq.join(' '));

const freeOk = frees.length === 4 && frees.every((q) => q.answer === null && Array.isArray(q.answerBlocks) && q.answerBlocks.length > 0 && Array.isArray(q.analysisBlocks) && q.analysisBlocks.length > 0);
add('08 4 道简答题 answer=null，均以 answerBlocks 承载参考答案且有 analysisBlocks', freeOk, frees.map((q) => `Q${q.question} ansBlocks=${q.answerBlocks.length} anaBlocks=${q.analysisBlocks.length}`).join(' '));

const q18 = qByNo.get(18);
const q19 = qByNo.get(19);
const gapOk = typeof q18.analysisGapNote === 'string' && q18.analysisGapNote.includes('缺（3）') && Array.isArray(q19.missingAnalysisItems) && q19.missingAnalysisItems.join(',') === '1,4';
add('09 解析缺口如实保留：Q18 analysisGapNote 声明缺（3）；Q19 missingAnalysisItems=[1,4]', gapOk, `Q18=${(q18.analysisGapNote || '').slice(0, 24)}… Q19=${JSON.stringify(q19.missingAnalysisItems)}`);

add('10 小题结构双形态兼容：Q16/Q17/Q18 的 subquestions 标签 6/3/4 个；Q19 subQuestions 6 个对象且 no=1—6；Q1 subQuestions=[]', Array.isArray(qByNo.get(16).subquestions) && qByNo.get(16).subquestions.length === 6 && Array.isArray(qByNo.get(17).subquestions) && qByNo.get(17).subquestions.length === 3 && Array.isArray(qByNo.get(18).subquestions) && qByNo.get(18).subquestions.length === 4 && Array.isArray(q19.subQuestions) && q19.subQuestions.length === 6 && q19.subQuestions.map((s) => s.no).join(',') === '1,2,3,4,5,6' && Array.isArray(qByNo.get(1).subQuestions) && qByNo.get(1).subQuestions.length === 0, `Q16=${qByNo.get(16).subquestions} Q17=${qByNo.get(17).subquestions} Q18=${qByNo.get(18).subquestions} Q19 subQuestions=${q19.subQuestions.map((s) => s.no).join('')}`);

const inline = choices.filter((q) => q.options.kind === 'inline-options');
const imageTable = choices.filter((q) => q.options.kind === 'image-table');
const inlineOk = inline.length === 12 && inline.every((q) => q.options.items.length === 4 && q.options.items.map((it) => it.label).join('') === 'ABCD' && q.options.items.every((it) => it.blocks[0]?.type === 'text' && it.blocks[0].text.startsWith(it.label)));
const tableFiles = imageTable.map((q) => q.options.image).join(',');
const tableOk = imageTable.length === 3 && tableFiles === '001.jpg,033.jpg,046.jpg' && imageTable.every((q) => q.options.placeholderNoise === 'AA BB CC DD');
add('11 选项模型：12 道 inline-options（各 4 项 A—D 且首块以字母开头）+ 3 道 image-table（001/033/046.jpg，占位噪声 AA BB CC DD）', inlineOk && tableOk, `inline=${inline.length} table=${imageTable.length} [${tableFiles}]`);

add('12 325 图清单：数量 325、唯一 325、文件序列 001—325（323 jpg + 292.gif + 321.gif）', inv.length === 325 && new Set(inv.map((x) => x.file)).size === 325 && inv.map((x) => x.file).join(',') === EXPECTED_FILES.join(','), `${inv.length} unique=${new Set(inv.map((x) => x.file)).size}`);

const orderOk = inv.every((x, i) => i === 0 || inv[i - 1].question <= x.question) && inv.every((x) => x.question >= 1 && x.question <= 19);
add('13 清单按题号单调排列，题号均在 1—19 内', orderOk, `first=${inv[0].question}/${inv[0].file} last=${inv[inv.length - 1].question}/${inv[inv.length - 1].file}`);

for (let n = 1; n <= 19; n++) {
  const nInv = inv.filter((x) => x.question === n);
  const files = nInv.map((x) => x.file);
  const ok = nInv.length === EXPECTED_PER_Q[n - 1] && files.join(',') === EXPECTED_FILES.slice(files.length ? EXPECTED_FILES.indexOf(files[0]) : 0, files.length ? EXPECTED_FILES.indexOf(files[0]) + files.length : 0).join(',');
  const c = countsOf(qByNo.get(n));
  const cntOk = c.total === EXPECTED_PER_Q[n - 1] && c.total === nInv.length;
  add(`IMG-Q${String(n).padStart(2, '0')} 本题清单图数=${EXPECTED_PER_Q[n - 1]} 且文件连续、与块计数 total=${c.total} 一致`, ok && cntOk, files.length ? `${files[0]}—${files[files.length - 1]} (${files.length}) counts=${JSON.stringify(c)}` : 'none');
}

const assetFiles = fs.readdirSync(ASSETS_DIR).sort();
const expectedSet = new Set(EXPECTED_FILES);
const assetsOk = assetFiles.length === 325 && assetFiles.every((f) => expectedSet.has(f));
add('14 assets/ 恰为 325 张原图（无多余/无缺图、文件名与清单一致）', assetsOk, `count=${assetFiles.length}`);

let assetMatch = 0, assetBad = [];
let assetBytes = 0, jpg = 0, gif = 0;
for (const f of assetFiles) {
  const buf = fs.readFileSync(path.join(ASSETS_DIR, f));
  assetBytes += buf.length;
  if (/\.gif$/i.test(f)) gif++; else jpg++;
  const e = invByFile.get(f);
  if (e && sha256(buf) === e.sha256 && buf.length === e.bytes) assetMatch++;
  else assetBad.push(f);
}
add('15 assets 与清单逐字节一致：sha256 + 字节数 325/325', assetMatch === 325 && assetBad.length === 0, `${assetMatch}/325 bad=${assetBad.join(',') || '无'}`);

let srcMatch = 0, srcBad = [];
for (const e of inv) {
  const buf = fs.readFileSync(path.join(SRC_IMG_DIR, e.file));
  if (sha256(buf) === e.sha256 && buf.length === e.bytes) srcMatch++;
  else srcBad.push(e.file);
}
add('16 清单与原始图库 HB-016/ext 逐字节一致：sha256 + 字节数 325/325', srcMatch === 325 && srcBad.length === 0, `${srcMatch}/325 bad=${srcBad.join(',') || '无'}`);

let dimMatch = 0, dimBad = [];
for (const f of assetFiles) {
  const buf = fs.readFileSync(path.join(ASSETS_DIR, f));
  const e = invByFile.get(f);
  const sz = imageSize(buf, f);
  if (e && sz.width === e.width && sz.height === e.height) dimMatch++;
  else dimBad.push(f);
}
add('17 清单宽高独立重测一致：325/325', dimMatch === 325 && dimBad.length === 0, `${dimMatch}/325 bad=${dimBad.join(',') || '无'}`);

add('18 assets 总字节 = 清单合计 = 706,475 B；jpg 323 + gif 2', assetBytes === 706475 && inv.reduce((a, x) => a + x.bytes, 0) === 706475 && jpg === 323 && gif === 2, `${assetBytes} B jpg=${jpg} gif=${gif}`);

const blockRefs = D.questions.flatMap((q) => imageRefs(q));
const refFiles = blockRefs.map((r) => r.file);
const refCounts = {};
for (const f of refFiles) refCounts[f] = (refCounts[f] || 0) + 1;
const refOk = refFiles.length === 325 && refFiles.join(',') === EXPECTED_FILES.join(',') && Object.keys(refCounts).length === 325 && Object.values(refCounts).every((v) => v === 1);
add('19 数据块级文档顺序引图 = 325 张、无重无漏，顺序 001—325 与清单完全一致', refOk, `refs=${refFiles.length} unique=${Object.keys(refCounts).length} first=${refFiles[0]} last=${refFiles[refFiles.length - 1]}`);

let refAttrOk = 0, refAttrBad = [];
for (const r of blockRefs) {
  const e = invByFile.get(r.file);
  if (e && r.width === e.width && r.height === e.height && r.alt === e.alt && r.role === e.role && Number.isInteger(r.srcLine) && r.srcLine > 0) refAttrOk++;
  else refAttrBad.push(r.file);
}
add('20 全部 325 个图引用块字段与清单一致（width/height/alt/role/srcLine 正整数）', refAttrOk === 325 && refAttrBad.length === 0, `${refAttrOk}/325 bad=${refAttrBad.join(',') || '无'}`);

const roleCounts = {};
for (const e of inv) roleCounts[e.role] = (roleCounts[e.role] || 0) + 1;
const roleKeys = Object.keys(roleCounts).sort();
const statsRoleOk = eq(Object.keys(D.stats.roleCounts || {}).sort(), roleKeys) && roleKeys.every((k) => D.stats.roleCounts[k] === roleCounts[k]);
add('21 清单 role 分布与 stats.roleCounts 一致（21 类角色）', statsRoleOk && roleKeys.length === 21, roleKeys.map((k) => `${k}=${roleCounts[k]}`).join(' '));

const tsMerged = textStats(D.questions);
const tsSource = FROZEN.reduce((acc, f) => {
  const s = textStats(sourceActual.get(f.dir).data.questions);
  return { blocks: acc.blocks + s.blocks, chars: acc.chars + s.chars };
}, { blocks: 0, chars: 0 });
add('22 文本块合计：482 块 / 8,383 字（squash），与 5 源小样逐项合计一致，且等于 stats', tsMerged.blocks === 482 && tsMerged.chars === 8383 && eq(tsMerged, tsSource) && D.stats.textBlocks === 482 && D.stats.textChars === 8383, `merged=${JSON.stringify(tsMerged)} source=${JSON.stringify(tsSource)}`);

const topDefs = D.sourceDefects || [];
const srcD0 = FROZEN.map((f) => sourceActual.get(f.dir).data.sourceDefects || []).flat();
const d0Same = srcD0.length === 4 && srcD0.every((d) => eq(d, topDefs[0]));
const allDefIds = new Set();
for (const d of topDefs) allDefIds.add(d.id);
let qDefCount = 0;
const perQDef = [];
for (const q of D.questions) {
  const ds = q.sourceDefects || [];
  perQDef.push(ds.length);
  qDefCount += ds.length;
  for (const d of ds) allDefIds.add(d.id);
}
const qDefOk = qDefCount === 92 && perQDef.join(',') === EXPECTED_PER_Q_DEFECTS.join(',') && allDefIds.size === 93 && topDefs.length === 1 && topDefs[0]?.id === 'HB016-D0' && d0Same;
add('23 源缺陷：卷级 4 条重复 D0 去重为 1 条 + 题目级 92 条 = 93 条，id 唯一，逐题条数 3/3/3/3/3/5/3/4/5/4/4/4/6/8/7/6/7/7/7', qDefOk, `paper=${topDefs.length} q=${qDefCount} uniqueIds=${allDefIds.size} perQ=${perQDef.join(',')}`);

const qDefDeepOk = D.questions.every((q) => {
  const m = srcMeta.find((s) => (s.questions || []).includes(q.question));
  const sq = m ? sourceActual.get(m.sampleDir).data.questions.find((x) => x.question === q.question) : null;
  return !!sq && eq(q.sourceDefects || [], sq.sourceDefects || []);
});
add('24 19 题题目级 sourceDefects 与来源小样逐项深度相等（只登记不改源）', qDefDeepOk, `checked=19`);

let revEntries = 0, revSingles = 0, revGroups = 0, revGroupFiles = 0, revMissingKindSingles = 0;
const reviewed = new Set();
const singleFiles = new Set(), groupFiles = new Set();
let revShapeOk = true;
for (const q of D.questions) {
  for (const r of (q.needsHumanReview || [])) {
    revEntries++;
    if (!r.reason || r.reason.length < 4) revShapeOk = false;
    if (r.file) {
      revSingles++; reviewed.add(r.file); singleFiles.add(r.file);
      if ('kind' in r) { if (!r.kind) revShapeOk = false; } else revMissingKindSingles++;
    } else {
      revGroups++;
      const fsArr = r.files || [];
      if (!r.kind || fsArr.length !== r.count || fsArr.length === 0) revShapeOk = false;
      revGroupFiles += fsArr.length;
      for (const f of fsArr) { reviewed.add(f); groupFiles.add(f); if (!invByFile.has(f)) revShapeOk = false; }
    }
  }
}
const overlap = [...singleFiles].filter((f) => groupFiles.has(f));
const uncovered = inv.map((x) => x.file).filter((f) => !reviewed.has(f));
const revOk = revEntries === 47 && revSingles === 31 && revGroups === 16 && revGroupFiles === 286 && revMissingKindSingles === 2 && reviewed.size === 317 && overlap.length === 0 && uncovered.join(',') === EXPECTED_UNCOVERED.join(',') && revShapeOk;
add('25 待人工复核：47 项 = 31 单图 + 16 组 286 图；并集 317/325，未列 8 张=001/318/319/320/321/322/323/325；Q1 两条单图按源无 kind 字段原样保留', revOk, `entries=${revEntries} singles=${revSingles} groups=${revGroups} groupFiles=${revGroupFiles} covered=${reviewed.size} missingKindSingles=${revMissingKindSingles} uncovered=${uncovered.join(',')}`);

const statsOk = D.stats.questions === 19 && D.stats.images === 325 && D.stats.imageBytes === 706475 && D.stats.jpgImages === 323 && D.stats.gifImages === 2 && D.stats.sourceDefectsTotal === 93 && D.stats.sourceDefectsPaperLevel === 1 && D.stats.sourceDefectsQuestionLevel === 92 && D.stats.needsHumanReviewEntries === 47 && D.stats.needsHumanReviewSingles === 31 && D.stats.needsHumanReviewGroups === 16 && D.stats.needsHumanReviewGroupFiles === 286 && D.stats.needsHumanReviewCoveredImages === 317 && eq(D.stats.needsHumanReviewUncoveredImages, EXPECTED_UNCOVERED);
add('26 stats 汇总字段与独立重算一致', statsOk, JSON.stringify({ images: D.stats.images, bytes: D.stats.imageBytes, defects: D.stats.sourceDefectsTotal, review: D.stats.needsHumanReviewEntries, covered: D.stats.needsHumanReviewCoveredImages }));

const ps = D.paperSections || [];
const psShapeOk = ps.length === 2 && ps[0].id === 'section-choice' && ps[0].title === '单选题' && ps[0].text === '本大题共15小题，每小题3分，共45分。在每小题给出的4个选项中，有且只有一项是符合题目要求。' && ps[0].afterQuestion === 0 && ps[0].beforeQuestion === 1 && ps[0].srcLine === 28 && ps[0].srcOffset === 660 && ps[1].id === 'section-free' && ps[1].title === '简答题（综合题）' && ps[1].text === '本大题共55分。简答应写出文字说明、证明过程或演算步骤。' && ps[1].afterQuestion === 15 && ps[1].beforeQuestion === 16 && ps[1].srcLine === 89 && ps[1].srcOffset === 12768;
const psSourceOk = ps.every((s) => md.slice(s.srcOffset, s.srcOffset + s.title.length + s.text.length) === s.title + s.text && lineOf(md, s.srcOffset) === s.srcLine && md.indexOf(s.title + s.text, s.srcOffset + 1) < 0);
const psFreeEq = eq(ps[1], sourceActual.get('v35-化学2024Q15Q16').data.paperSections[0]);
add('27 paperSections 2 条：单选题（L28/660）与简答题（综合题）（L89/12768）；源偏移/行号精确；section-free 与 Q15Q16 小样一致', psShapeOk && psSourceOk && psFreeEq, ps.map((s) => `${s.id}:${s.title}@${s.srcOffset}/L${s.srcLine}`).join(' | '));

const msOk = srcMeta.length === 5 && new Set(srcMeta.map((s) => s.sampleDir)).size === 5 && srcMeta.map((s) => s.sampleDir).sort().join(',') === FROZEN.map((f) => f.dir).sort().join(',') && srcMeta.flatMap((s) => s.questions).sort((a, b) => a - b).join(',') === Array.from({ length: 19 }, (_, i) => i + 1).join(',') && srcMeta.reduce((a, s) => a + s.images, 0) === 325 && srcMeta.every((s) => s.images === FROZEN.find((f) => f.dir === s.sampleDir).images && eq(s.questions, FROZEN.find((f) => f.dir === s.sampleDir).questions));
add('28 mergeSources 5 个来源：题号并集 1—19 不重不漏、图数合计 325、来源目录与冻结表一致', msOk, srcMeta.map((s) => `${s.sampleDir}:Q${s.questions.join('/')}:${s.images}图`).join(' | '));

const notes = D.mergeNotes || [];
const notesOk = notes.length === 6 && notes.every((n, i) => n.id === `MN-0${i + 1}` && n.kind && n.text && n.text.length > 20);
add('29 mergeNotes 6 条（schema 差异 / 缺陷去重 / 复核覆盖 / 答案口径 / 行锚点 / generatedAt），id 连续且文本非空', notesOk, notes.map((n) => n.id).join(','));

const cards = [...html.matchAll(/<article class="card" id="q(\d+)" data-q="q(\d+)" data-source-sample="([^"]+)"/g)];
const cardsOk = cards.length === 19 && cards.every((m, i) => Number(m[1]) === i + 1 && m[2] === m[1] && (() => { const ms = srcMeta.find((s) => (s.questions || []).includes(i + 1)); return ms && m[3] === ms.sampleDir; })());
add('30 index.html 恰 19 个题卡（id/data-q = q1—q19，data-source-sample 与来源一致）', cardsOk, `cards=${cards.length}`);

const nav = [...html.matchAll(/<a href="#([^"]+)" data-q="([^"]+)"(?: class="on")?>/g)].filter((m) => m[1] === 'all' || /^q\d+$/.test(m[1]));
const navOk = nav.length === 20 && nav[0][1] === 'all' && nav[0][2] === 'all' && nav.slice(1).every((m, i) => m[1] === `q${i + 1}` && m[2] === `q${i + 1}`);
add('31 页面导航：全部 + Q1—Q19 共 20 个筛选链接，href/data-q 对应正确', navOk, `links=${nav.length}`);

const htmlImgs = [...html.matchAll(/<img src="assets\/([^"]+)" width="(\d+)" height="(\d+)" alt="([^"]*)">/g)];
const htmlImgFiles = htmlImgs.map((m) => m[1]);
add('32 HTML 恰 325 个 <img>，全部为 assets/ 相对路径，图序 001—325 与清单一致', htmlImgs.length === 325 && htmlImgFiles.join(',') === EXPECTED_FILES.join(',') && !/data:image/.test(html), `img=${htmlImgs.length} first=${htmlImgFiles[0]} last=${htmlImgFiles[htmlImgFiles.length - 1]}`);

let htmlAttrOk = 0, htmlAttrBad = [];
for (const m of htmlImgs) {
  const e = invByFile.get(m[1]);
  if (e && Number(m[2]) === e.width && Number(m[3]) === e.height && m[4] === esc(e.alt)) htmlAttrOk++;
  else htmlAttrBad.push(m[1]);
}
add('33 HTML 325 张图的 width/height/alt 与清单逐项一致（alt 经 HTML 转义比对）', htmlAttrOk === 325 && htmlAttrBad.length === 0, `${htmlAttrOk}/325 bad=${htmlAttrBad.join(',') || '无'}`);

const figs = [...html.matchAll(/<figure class="fig"><img src="assets\/([^"]+)"[^>]*><figcaption>([^<]+)<\/figcaption><\/figure>/g)];
const figOk = figs.length === 325 && figs.every((m) => {
  const e = invByFile.get(m[1]);
  return e && m[2] === `${e.file} · ${e.width}×${e.height} · ${EXPECTED_ROLE_CN[e.role] || e.role}`;
});
add('34 HTML 325 个 figcaption = 「file · W×H · 角色中文名」，与清单 role 映射一致', figOk, `figcaptions=${figs.length}`);

const secHeads = [...html.matchAll(/<div class="sectionhead" id="([^"]+)" data-before="(q\d+)"><b>([^<]+)<\/b><span>([^<]+)<\/span><\/div>/g)];
const secOk = secHeads.length === 2 && secHeads[0][1] === 'section-choice' && secHeads[0][2] === 'q1' && secHeads[0][3] === '单选题' && secHeads[0][4] === ps[0].text && secHeads[1][1] === 'section-free' && secHeads[1][2] === 'q16' && secHeads[1][3] === '简答题（综合题）' && secHeads[1][4] === ps[1].text;
const idxChoice = html.indexOf('id="section-choice"');
const idxQ1 = html.indexOf('id="q1"');
const idxQ15 = html.indexOf('id="q15"');
const idxFree = html.indexOf('id="section-free"');
const idxQ16 = html.indexOf('id="q16"');
const secOrder = idxChoice >= 0 && idxChoice < idxQ1 && idxQ1 < idxQ15 && idxQ15 < idxFree && idxFree < idxQ16;
add('35 大题导语 2 条位于正确位置：section-choice 在 Q1 前，section-free 在 Q15 后 Q16 前（DOM 顺序）', secOk && secOrder, `idx choice=${idxChoice} q1=${idxQ1} q15=${idxQ15} free=${idxFree} q16=${idxQ16}`);

const subqDivs = [...html.matchAll(/<div class="subq" data-no="(\d)">/g)].map((m) => Number(m[1]));
add('36 Q19 结构化小问渲染：恰 6 个 subq（no=1—6），其他题不产生 subq 容器', subqDivs.join(',') === '1,2,3,4,5,6' && (html.match(/<div class="subqs">/g) || []).length === 1, `subq=${subqDivs.join(',')}`);

const gapNotes = [...html.matchAll(/<p class="gapnote">([^<]+)<\/p>/g)].map((m) => m[1]);
const gapHtmlOk = gapNotes.length === 2 && gapNotes[0].includes('缺（3）') && gapNotes[0].includes('未臆补') && gapNotes[1].includes('缺（1）（4）') && gapNotes[1].includes('未臆补');
add('37 页面解析缺口提示 2 条：Q18 缺（3）原样 + Q19 缺（1）（4）生成提示，均声明未臆补', gapHtmlOk, gapNotes.join(' | '));

const answersHiddenCss = html.includes('.answers-hidden .solution{display:none;}');
const toggleOk = /<body class="answers-hidden">/.test(html) && html.includes('id="btn-stem"') && html.includes('id="btn-answer"') && html.includes('只看题面') && html.includes('显示答案与解析') && html.includes('aria-pressed="true"') && html.includes('aria-pressed="false"') && html.includes("classList.toggle('answers-hidden'");
add('38 双态开关：默认 body.answers-hidden；CSS 隐藏 .solution；只看题面/显示答案与解析按钮与 aria-pressed 齐全', answersHiddenCss && toggleOk, `defaultHidden=${toggleOk} css=${answersHiddenCss}`);

const qidsJs = Array.from({ length: 19 }, (_, i) => `"q${i + 1}"`).join(',');
const routeOk = html.includes(`var QIDS=[${qidsJs}]`) && html.includes("h==='all-a'") && html.includes('/-a$/') && html.includes("addEventListener('hashchange', applyHash)") && html.includes("q==='all' || a.id===q") && html.includes("q==='all' || q===s.getAttribute('data-before')");
add('39 hash 路由：QIDS 19 个、#all/#qN 与 -a 答案态、hashchange 监听、单题时同步显隐导语', routeOk, `qids=${19} all-a=true -a=true`);

const noExternal = !/https?:\/\//.test(html) && !/<link\b/i.test(html) && !/<script[^>]+src=/i.test(html) && !/@import/i.test(html) && !/url\(/i.test(html) && !/src="\/\//.test(html) && !/href="\/\//.test(html) && !/data:image/i.test(html);
add('40 离线单文件：无 http(s) 外链、无 <link>/外链 script/@import/url()/协议相对链接/base64 内嵌图', noExternal, `len=${html.length}`);

const solCount = (html.match(/<section class="solution" aria-label="答案与解析">/g) || []).length;
const ansLineCount = (html.match(/<p class="ansline">正确答案 <b>[A-D]<\/b>（解析末「故选[A-D]」）<\/p>/g) || []).length;
const refAnsH3 = (html.match(/<h3>参考答案<\/h3>/g) || []).length;
const analysisH3 = (html.match(/<h3>解析<\/h3>/g) || []).length;
add('41 解答区结构：19 个 solution；15 条单选题「正确答案 + 故选」行；4 个「参考答案」标题；19 个「解析」标题', solCount === 19 && ansLineCount === 15 && refAnsH3 === 4 && analysisH3 === 19, `solution=${solCount} ansline=${ansLineCount} refAns=${refAnsH3} analysis=${analysisH3}`);

const q1Card = html.slice(html.indexOf('id="q1"'), html.indexOf('id="q2"'));
const q19Card = html.slice(html.indexOf('id="q19"'));
const q19HasSix = q19Card.includes('<div class="subqs"><div class="olabel">小问（6）</div>') && (q19Card.match(/<div class="subq" data-no="\d">/g) || []).length === 6 && q19Card.includes('assets/318.jpg') && q19Card.includes('assets/321.gif') && q19Card.includes('assets/323.jpg') && q19Card.includes('assets/325.jpg');
const q1HasTable = q1Card.includes('选项（image-table：001.jpg') && !q1Card.includes('AA BB CC DD</p>');
add('42 端题渲染要点：Q1 选项表 001.jpg 且不把占位噪声当选项文本；Q19 六个小问 + 318/321/323/325 图均在卡内', q1HasTable && q19HasSix, `q1=${q1HasTable} q19=${q19HasSix}`);

const htmlSrcSamples = [...html.matchAll(/data-source-sample="([^"]+)"/g)].map((m) => m[1]);
const sampleCounts = {};
for (const s of htmlSrcSamples) sampleCounts[s] = (sampleCounts[s] || 0) + 1;
const sampleCountOk = Object.keys(sampleCounts).length === 5 && FROZEN.every((f) => sampleCounts[f.dir] === f.questions.length);
add('43 页面来源署名：19 张题卡按 5 个来源小样分布 2/11/2/2/2', sampleCountOk, Object.entries(sampleCounts).map(([k, v]) => `${k}=${v}`).join(' '));

const headerOk = html.includes('2024 湖北化学 HB-016 · 整卷合并（19 题 · 325 图）') && html.includes('全卷 100 分') && html.includes('706,475 B') && html.includes('源缺陷 93 条') && html.includes('317/325');
add('44 页头/页脚口径：19 题 325 图、100 分、706,475 B、源缺陷 93、复核 317/325 均有明示', headerOk, `header/footer stats`);

const beforeDigest = (() => {
  const af = fs.readdirSync(ASSETS_DIR).sort().map((f) => `${f}:${sha256(fs.readFileSync(path.join(ASSETS_DIR, f)))}`).join('\n');
  return sha256(Buffer.from(`${sha256(dataBuf)}\n${sha256(htmlBuf)}\n${sha256(Buffer.from(af))}`));
})();
let buildOut1 = '', buildOut2 = '', buildOk = false;
try {
  buildOut1 = execFileSync(process.execPath, [BUILD_PATH], { cwd: HERE, encoding: 'utf8' });
  buildOut2 = execFileSync(process.execPath, [BUILD_PATH], { cwd: HERE, encoding: 'utf8' });
  buildOk = buildOut1.includes('P209_HB016_FULLPAPER_BUILD OK') && buildOut2.includes('P209_HB016_FULLPAPER_BUILD OK');
} catch (e) {
  buildOut1 = String(e.message || e);
}
const afterDigest = (() => {
  const af = fs.readdirSync(ASSETS_DIR).sort().map((f) => `${f}:${sha256(fs.readFileSync(path.join(ASSETS_DIR, f)))}`).join('\n');
  const db = fs.readFileSync(DATA_PATH);
  const hb = fs.readFileSync(HTML_PATH);
  return sha256(Buffer.from(`${sha256(db)}\n${sha256(hb)}\n${sha256(Buffer.from(af))}`));
})();
add('45 确定性：连续两次重建 data / index.html / assets(325) 联合哈希一致', buildOk && beforeDigest === afterDigest, `digest=${afterDigest.slice(0, 16)}`);

const evidenceFiles = [
  { file: 'edge-q1.png', desc: 'Q1 题面态（单选题导语 + 选项表 001.jpg）' },
  { file: 'edge-q16.png', desc: 'Q16 题面态（简答题导语 + 长题干）' },
  { file: 'edge-q19-answers.png', desc: 'Q19 答案态（6 小问 + 参考答案/解析 + 缺口提示）' },
  { file: 'edge-all-top.png', desc: '全部视图顶部（整卷导航 + 导语 + Q1）' },
];
const evidence = [];
for (const e of evidenceFiles) {
  const pth = path.join(REPORTS_DIR, e.file);
  if (!fs.existsSync(pth)) { evidence.push({ name: `E1 ${e.desc}`, file: e.file, pass: false, detail: 'missing' }); continue; }
  const b = fs.readFileSync(pth);
  const sig = b.length > 24 && b.toString('ascii', 1, 4) === 'PNG';
  const w = sig ? b.readUInt32BE(16) : 0;
  const h = sig ? b.readUInt32BE(20) : 0;
  evidence.push({ name: `E1 ${e.desc}`, file: e.file, pass: sig && w > 0 && h > 0, detail: `${w}×${h} · ${b.length} B` });
}

const summary = {
  questions: D.questions.length,
  images: inv.length,
  imagesByQuestion: Object.fromEntries(D.questions.map((q) => [`Q${q.question}`, inv.filter((x) => x.question === q.question).length])),
  countsByQuestion: Object.fromEntries(D.questions.map((q) => [`Q${q.question}`, countsOf(q)])),
  assetsTotalBytes: assetBytes,
  textBlocks: tsMerged.blocks,
  textChars: tsMerged.chars,
  textCharsByQuestion: Object.fromEntries(D.questions.map((q) => [String(q.question), textStats([q]).chars])),
  paperSections: ps.map((s) => ({ id: s.id, title: s.title, srcLine: s.srcLine, srcOffset: s.srcOffset })),
  defects: { total: 93, sourceLevel: 1, questionLevel: 92, perQuestion: Object.fromEntries(D.questions.map((q) => [`Q${q.question}`, (q.sourceDefects || []).length])) },
  needsHumanReview: { entries: revEntries, singleImages: revSingles, groupEntries: revGroups, groupFiles: revGroupFiles, coveredImages: reviewed.size, uncoveredImages: uncovered },
  roleCounts,
  dataBytes: fs.statSync(DATA_PATH).size,
  htmlBytes: fs.statSync(HTML_PATH).size,
  dataSha256: sha256(fs.readFileSync(DATA_PATH)),
  htmlSha256: sha256(fs.readFileSync(HTML_PATH)),
};

const passed = checks.filter((c) => c.pass).length;
const failed = checks.length - passed;
const evidenceFailed = evidence.filter((e) => !e.pass).length;
const allPass = failed === 0 && evidenceFailed === 0;
const report = {
  schema: 'p209/question-sample-verify/v1',
  generatedAt: GEN_DATE,
  result: allPass ? 'PASS' : 'FAIL',
  passed,
  failed,
  total: checks.length,
  summary,
  checks,
  evidence,
};

fs.mkdirSync(REPORTS_DIR, { recursive: true });
fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');

for (const c of checks.filter((x) => !x.pass)) console.log('FAIL', c.name, '::', c.detail);
for (const e of evidence.filter((x) => !x.pass)) console.log('FAIL', e.name, '::', e.detail);
console.log(`P209_HB016_FULLPAPER_VERIFY ${allPass ? 'PASS' : 'FAIL'} ${passed}/${checks.length}`);
console.log(`evidence: E1 整卷合并 Edge 无头渲染证据图（${evidence.map((e) => `${e.file}:${e.pass ? 'PASS' : 'FAIL'}`).join(', ')}）`);
process.exit(allPass ? 0 : 1);
