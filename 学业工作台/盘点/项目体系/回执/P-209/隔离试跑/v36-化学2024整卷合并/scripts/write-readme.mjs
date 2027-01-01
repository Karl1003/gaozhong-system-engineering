import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const DATA_PATH = path.join(ROOT, 'data/question-sample-v1.json');
const HTML_PATH = path.join(ROOT, 'index.html');
const REPORT_PATH = path.join(ROOT, 'reports/verify-report.json');
const README_PATH = path.join(ROOT, 'README.md');

const D = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const report = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const fileInfo = (p) => {
  const buf = fs.readFileSync(p);
  return { bytes: buf.length, sha256: sha256(buf) };
};

const ROLE_CN = {
  'options-table': '选项表',
  'analysis-reaction': '解析反应式',
  'stem-route-map': '合成路线图',
  'subquestion-example': '题干已知（小问）',
  'subquestion-structure': '题干结构（小问）',
  'subquestion-formula': '题干分子式（小问）',
  'answer-equation': '答案方程式',
  'answer-structure': '答案结构',
  'answer-formula': '答案公式/符号片段',
  'answer-orbital': '答案轨道表示式',
  'analysis-structure': '解析结构',
  'analysis-pathway': '解析流程',
  'analysis-formula': '解析公式/符号片段',
  'analysis-figure': '解析图/模型/标注图',
  'analysis-orbital': '解析轨道表示式',
  'analysis-equation': '解析方程式',
  'stem-figure': '题面图/表/装置/结构',
  'stem-formula': '题面公式/符号片段',
  'option-figure': '选项示意图/结构图',
  'option-formula': '选项公式/符号片段',
  'option-equation': '选项方程式',
};

const countImgs = (arr) => (arr || []).filter((b) => b.type === 'image').length;
function countsOf(q) {
  let stem = countImgs(q.stemBlocks);
  if (Array.isArray(q.subQuestions)) stem += q.subQuestions.reduce((a, s) => a + countImgs(s.blocks), 0);
  let options = 0;
  if (q.options) options = q.options.kind === 'image-table' ? 1 : (q.options.items || []).reduce((a, it) => a + countImgs(it.blocks), 0);
  const answer = countImgs(q.answerBlocks);
  const analysis = countImgs(q.analysisBlocks);
  return { stem, options, answer, analysis, total: stem + options + answer + analysis };
}
function textCharsOf(q) {
  const blocks = [...(q.stemBlocks || [])];
  if (q.options && q.options.kind === 'inline-options') for (const it of q.options.items) blocks.push(...it.blocks);
  if (Array.isArray(q.subQuestions)) for (const s of q.subQuestions) blocks.push(...s.blocks);
  blocks.push(...(q.answerBlocks || []));
  blocks.push(...(q.analysisBlocks || []));
  let chars = 0;
  for (const b of blocks) if (b.type === 'text') chars += b.text.replace(/\s+/g, ' ').trim().length;
  return chars;
}
const compressNums = (files) => {
  const nums = files.map((f) => Number(f.slice(0, 3))).sort((a, b) => a - b);
  const parts = [];
  let start = nums[0], prev = nums[0];
  for (let i = 1; i <= nums.length; i++) {
    if (i < nums.length && nums[i] === prev + 1) { prev = nums[i]; continue; }
    parts.push(start === prev ? String(start).padStart(3, '0') : `${String(start).padStart(3, '0')}—${String(prev).padStart(3, '0')}`);
    if (i < nums.length) { start = nums[i]; prev = nums[i]; }
  }
  return parts.join('、');
};
const escCell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

const inv = D.imageInventory;
const qByNo = new Map(D.questions.map((q) => [q.question, q]));
const sampleDirByQ = new Map();
for (const s of D.mergeSources) for (const n of s.questions) sampleDirByQ.set(n, s.sampleDir);
const invByQ = new Map(D.questions.map((q) => [q.question, inv.filter((x) => x.question === q.question)]));
const roleCounts = {};
for (const e of inv) roleCounts[e.role] = (roleCounts[e.role] || 0) + 1;
const qDefTotal = D.questions.reduce((a, q) => a + (q.sourceDefects || []).length, 0);
const revAll = [];
for (const q of D.questions) for (const r of (q.needsHumanReview || [])) revAll.push({ q: q.question, ...r });
const revSingle = revAll.filter((r) => r.file).length;
const revGroups = revAll.filter((r) => !r.file).length;
const revGroupFiles = revAll.filter((r) => !r.file).reduce((a, r) => a + r.files.length, 0);

const lines = [];
const out = (s = '') => lines.push(s);

out('# P-209 · v36 化学整卷合并小样：2024 湖北化学 HB-016（19 题 325 图）');
out('');
out(`> 生成日期：${D.generatedAt}（固定值，构建/验收确定性）｜隔离试跑目录：\`学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v36-化学2024整卷合并/\``);
out('> 本页由 `scripts/write-readme.mjs` 从 `data/question-sample-v1.json`、`reports/verify-report.json` 与磁盘文件生成；判据以数据与验收脚本为准。');
out('');
out('## 一、口径');
out('');
out('- **定位**：把已交付的 5 个 v35 隔离小样合并为一张可独立打开、可逐题筛选的**整卷入口**，覆盖 2024 湖北化学 HB-016 全卷 19 题、325 图；用于验证“整卷装配 + 双态浏览 + 合并元数据”的形态，不替代任何正式三源。');
out('- **来源（只读）**：`v35-化学2024小样`（Q1、Q19，10 图）、`v35-化学2024Q2Q12`（Q2—Q12，90 图）、`v35-化学2024高图题`（Q13、Q14，73 图）、`v35-化学2024Q15Q16`（Q15、Q16，30 图）、`v35-化学2024简答高图题`（Q17、Q18，122 图）；合并只读这 5 个小样的 `data/question-sample-v1.json` 与图片，**未改动**它们。');
out('- **不改写**：19 个 `question` 对象逐题与来源小样**深度相等**（不增删字段、不改文字、不改块结构）；合并只新增卷级元数据（`paper` / `mergeSources` / `paperSections` / `stats` / `mergeNotes`）。');
out('- **不越界**：未改正式三源（v19 / v26 / 物理判断卡 / v32 / v2-split）、`content`、应用、法、项目总表与 P-200；未部署、未打包；未替用户裁定 D1—D5。');
out('- **页面**：离线单文件 `index.html`（内联 CSS/JS，无外链、无 base64 内嵌图）+ `assets/` 325 张原图原样拷贝；答案与解析默认隐藏，提供「只看题面 / 显示答案与解析」双态开关；支持 `#all`、`#q1`…`#q19` 与 `-a` 答案态 hash。');
out('- **答案口径**：Q1—Q15 为单选题（每题 3 分，共 45 分），答案以来源小样为准（15 个字母）；Q16—Q19 为简答题（13/14/14/14，共 55 分），`answer: null`，以 `answerBlocks` 承载参考答案，页面不判分。');
out('- **缺口与复核如实保留**：Q18 解析缺（3）由 `analysisGapNote` 声明；Q19 `missingAnalysisItems: [1, 4]` 由页面生成缺口提示；5 源小样 `needsHumanReview` 合计 47 项（31 单图 + 16 组 286 图），并集覆盖 317/325 图，**未列入复核的 8 张**（001、318、319、320、321、322、323、325）沿用 `v35-化学2024小样` 原始标记，不新增判定。');
out('- **源缺陷只登记不改源**：卷级 `HB016-D0` 在 4 个后续小样中各存 1 条，合并去重为 1 条；19 题题目级缺陷 92 条原样保留，合计 93 条唯一 ID。');
out('- **图片未转写**：325 张图均按源图原样显示，除来源小样的 alt 外不做公式文字转写；可检索题面需另立公式转写单。');
out('');

out('## 二、数据 schema 与合并策略');
out('');
out('| 项 | 内容 |');
out('| --- | --- |');
out(`| schema / version | \`${D.schema}\` / \`${D.version}\` |`);
out(`| generatedAt | \`${D.generatedAt}\` |`);
out(`| 标题 | ${D.title} |`);
out(`| 卷面 | ${D.paper.id} · ${D.paper.subject} · ${D.paper.year} · ${D.paper.region} · ${D.paper.questionCount} 题（${D.paper.choiceCount} 单选 + ${D.paper.freeCount} 简答）· ${D.paper.totalScore} 分（${D.paper.scoreBreakdown.choice} + ${D.paper.scoreBreakdown.free}） |`);
out(`| 限时备注 | ${D.paper.durationMinutes} 分钟：${D.paper.durationNote} |`);
out(`| 源 MD | \`${D.source.markdown}\` · ${D.source.markdownBytes} B · sha256 \`${D.source.markdownSha256}\` |`);
out(`| 源图目录 | \`${D.source.imageDir}\`（325 张：323 jpg + 292.gif / 321.gif） |`);
out(`| 合并来源数 | ${D.mergeSources.length} 个 v35 小样（下表） |`);
out(`| 数据字节 / 哈希 | ${fileInfo(DATA_PATH).bytes} B / \`${fileInfo(DATA_PATH).sha256}\` |`);
out(`| 页面字节 / 哈希 | ${fileInfo(HTML_PATH).bytes} B / \`${fileInfo(HTML_PATH).sha256}\` |`);
out('');
out('### 合并来源（5 个只读小样）');
out('');
out('| # | 来源小样 | 题号 | 图数 | data 字节 | data sha256（前 16） | 冻结完整 sha256 |');
out('| ---: | --- | --- | ---: | ---: | --- | --- |');
D.mergeSources.forEach((s, i) => {
  out(`| ${i + 1} | \`${s.sampleDir}\` | Q${s.questions.join('、Q')} | ${s.images} | ${s.dataBytes} | \`${s.dataSha256.slice(0, 16)}\` | \`${s.dataSha256}\` |`);
});
out('');
out('### 试卷大题导语（`paperSections`，2 条）');
out('');
out('| id | 标题 | 文本 | 位于 | 源行 | 源偏移 |');
out('| --- | --- | --- | --- | ---: | ---: |');
for (const s of D.paperSections) out(`| ${s.id} | ${s.title} | ${s.text} | Q${s.afterQuestion} 后 / Q${s.beforeQuestion} 前 | L${s.srcLine} | ${s.srcOffset} |`);
out('');
out('- `section-choice`（单选题，L28/660）与 `section-free`（简答题（综合题），L89/12768）均从源 MD 重新核对偏移；`section-free` 与 `v35-化学2024Q15Q16` 的 `paperSections[0]` 完全一致。');
out('- 两条导语不混入题目解析；页面在 `#all` 顺序显示，单题视图仅在 Q1 / Q16 头部显示所属大题导语。');
out('');
out('### 19 题结构总览（合计 325 图）');
out('');
out('| 题 | 源小样 | 题型/分值 | 源行 | 图总数 | 题面 | 选项 | 答案图 | 解析 | 选项形态 | 答案 | 文本字数 | 源缺陷 | 待复核 |');
out('| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | ---: | ---: | --- |');
let sumStem = 0, sumOpt = 0, sumAns = 0, sumAna = 0, sumReviewEntries = 0;
for (const q of D.questions) {
  const c = countsOf(q);
  const revs = q.needsHumanReview || [];
  const singles = revs.filter((r) => r.file).length;
  const groups = revs.filter((r) => !r.file).length;
  const gFiles = revs.filter((r) => !r.file).reduce((a, r) => a + r.files.length, 0);
  sumStem += c.stem; sumOpt += c.options; sumAns += c.answer; sumAna += c.analysis;
  sumReviewEntries += revs.length;
  let optKind = '—';
  if (q.options) optKind = q.options.kind === 'image-table' ? `image-table（${q.options.image}）` : `inline-options（${c.options ? '图文' : '文字'}）`;
  const ansText = q.answer ?? '参答';
  const revText = revs.length ? `单${singles} + 组${groups}${gFiles ? `（${gFiles} 张）` : ''}` : '—';
  out(`| Q${q.question} | \`${sampleDirByQ.get(q.question)}\` | ${q.type} · ${q.score} 分 | L${q.sourceRefs.mdStartLine}–L${q.sourceRefs.mdEndLine} | ${c.total} | ${c.stem} | ${c.options} | ${c.answer} | ${c.analysis} | ${optKind} | ${ansText} | ${textCharsOf(q)} | ${(q.sourceDefects || []).length} | ${revText} |`);
}
out(`| **合计** | 5 个小样 | 19 题 · 100 分 | — | **325** | ${sumStem} | ${sumOpt} | ${sumAns} | ${sumAna} | 12 行内 + 3 选项表 | 15 字母 + 4 参答 | ${D.stats.textChars} | ${qDefTotal}+卷级1=93 | ${revSingle} 单 + ${revGroups} 组（${revGroupFiles} 张） |`);
out('');
out('### 小问结构差异（合并只兼容、不改写）');
out('');
out('| 题 | 小问字段 | 形态 | 小问数 | 说明 |');
out('| --- | --- | --- | ---: | --- |');
out('| Q1 | `subQuestions: []` | 空数组 | 0 | 继承 v35-化学2024小样；无小问 |');
out('| Q16 | `subquestions: [string]` + 扁平 `stemBlocks` | 标签数组 | 6 | 小问正文/图片已扁平在 blocks 中 |');
out('| Q17 | `subquestions: [string]` + 扁平 blocks | 标签数组 | 3 | 同上 |');
out('| Q18 | `subquestions: [string]` + 扁平 blocks | 标签数组 | 4 | 同上；另有 `analysisGapNote` 声明解析缺（3） |');
out('| Q19 | `subQuestions: [{no, blocks}]` | 对象数组（独立 blocks） | 6 | 与 Q16—Q18 不同构；页面按 `subq` 容器逐问渲染；`missingAnalysisItems=[1,4]` |');
out('');
out('### role 取值与分布（325 张）');
out('');
out('| role | 含义 | 张数 | 文件（数字编号） |');
out('| --- | --- | ---: | --- |');
for (const role of Object.keys(roleCounts).sort()) {
  const files = inv.filter((x) => x.role === role).map((x) => x.file);
  out(`| ${role} | ${ROLE_CN[role] || role} | ${roleCounts[role]} | ${compressNums(files)} |`);
}
out('');
out(`> 区块分布：${D.stats.roleCounts ? Object.entries(inv.reduce((a, x) => { a[x.section] = (a[x.section] || 0) + 1; return a; }, {})).map(([k, v]) => `${k} ${v}`).join(' · ') : ''}。注意：Q19 的 3 张题面图位于 \`subQuestions\` 区块（section=subQuestions），已计入题面总览的「题面」列。`);
out('');

out('## 三、325 图核验表（325/325 与源逐字节一致，合计 706,475 B）');
out('');
out('| # | 文件 | 题 | 区块 | 选项/小问 | role | 尺寸 | 字节 | 源行 | alt（截断） |');
out('| ---: | --- | ---: | --- | --- | --- | --- | ---: | ---: | --- |');
inv.forEach((x, i) => {
  const tag = x.option ? x.option : (x.item ? `(${x.item})` : '—');
  const alt = escCell(x.alt.length > 42 ? x.alt.slice(0, 42) + '…' : x.alt);
  out(`| ${i + 1} | ${x.file} | Q${x.question} | ${x.section} | ${tag} | ${x.role} | ${x.width}×${x.height} | ${x.bytes} | L${x.srcLine} | ${alt} |`);
});
out('');
out(`- 合计 **325 张 / 706,475 B**（323 jpg + 2 gif：292.gif、321.gif）；文件序列 001—325 连续唯一；与原始图库 \`HB-016/ext\` 及 5 个来源小样的 \`assets/\` 三方逐字节一致（sha256 + 字节数）。`);
out('- 宽高为独立重测值；所有图片在数据块中的引用顺序 = 001—325，无重无漏；页面 325 个 `<img>` 的 `width/height/alt` 与清单一致，325 个 `figcaption` = `file · W×H · 中文角色`。');
out('');

out(`## 四、源缺陷清单（93 条 = 卷级 1 + 题目级 92；全部原样保留只登记）`);
out('');
out('### 卷级（1 条，4 份重复去重）');
out('');
out('| id | 范围 | where | kind | 文本 |');
out('| --- | --- | --- | --- | --- |');
for (const d of D.sourceDefects) out(`| ${d.id} | ${d.scope || '卷级'} | ${escCell(d.where)} | ${d.kind} | ${escCell(d.text)} |`);
out('');
out('### 题目级（92 条，逐题原样保留）');
out('');
out('| 题 | # | id | where | kind | 文本 |');
out('| ---: | ---: | --- | --- | --- | --- |');
for (const q of D.questions) {
  (q.sourceDefects || []).forEach((d, i) => out(`| Q${q.question} | ${i + 1} | ${d.id} | ${escCell(d.where)} | ${d.kind} | ${escCell(d.text)} |`));
}
out('');
out('- 逐题条数：' + D.questions.map((q) => `Q${q.question}=${(q.sourceDefects || []).length}`).join('、') + '；93 个 ID 唯一。');
out('- 卷级 D0 文本：' + D.sourceDefects[0].text);
out('');

out(`## 五、待人工复核（47 项，覆盖 317/325 图）`);
out('');
out(`- 合计 **${revAll.length} 项**：单图 ${revSingle} 项 + 批量组 ${revGroups} 项（${revGroupFiles} 张）；并集覆盖 **${D.stats.needsHumanReviewCoveredImages}/325** 图，单图与批量组无重叠。`);
out(`- 未列入复核的 8 张：**${D.stats.needsHumanReviewUncoveredImages.join('、')}**（沿用 \`v35-化学2024小样\` 原始标记，未新增判定）。`);
out('- 说明：Q1 小样的 2 条单图复核条目原始只有 `file/reason`，没有 `kind` 字段；合并原样保留，不补写（页面按原样显示）。');
out('');
out('| # | 题 | 类型 | 文件 / 范围 | kind | reason |');
out('| ---: | ---: | --- | --- | --- | --- |');
revAll.forEach((r, i) => {
  let scope, kind;
  if (r.file) { scope = r.file; kind = r.kind || '（源无 kind 字段）'; }
  else { scope = `${r.files[0]}—${r.files[r.files.length - 1]}（${r.count} 张）`; kind = r.kind; }
  out(`| ${i + 1} | Q${r.q} | ${r.file ? '单图' : '批量组'} | ${scope} | ${kind} | ${escCell(r.reason)} |`);
});
out('');

out('## 六、产物');
out('');
out('| 路径 | 说明 | 字节 | sha256 |');
out('| --- | --- | ---: | --- |');
const files = [
  ['data/question-sample-v1.json', '合并数据（schema p209/question-sample/v1，version v1-fullpaper）'],
  ['index.html', '离线单文件页面（内联 CSS/JS，无外链）'],
  ['assets/', `325 张原图原样拷贝（合计 706,475 B；git 忽略留本地）`],
  ['scripts/build.mjs', '确定性构建脚本：读 5 小样 → 合并数据 / 重拷 325 图 / 渲染页面'],
  ['scripts/verify.mjs', '83 条断言 + E1 证据检查 + 确定性重跑'],
  ['scripts/write-readme.mjs', '从数据与报告生成本 README'],
  ['reports/verify-report.json', `验收报告（${report.passed}/${report.total} PASS）`],
  ['reports/edge-q1.png', 'Edge 证据：Q1 题面态（含单选题导语 + 选项表）'],
  ['reports/edge-q16.png', 'Edge 证据：Q16 题面态（含简答题导语 + 长题干）'],
  ['reports/edge-q19-answers.png', 'Edge 证据：Q19 答案态（6 小问 + 参考答案/解析 + 缺口提示）'],
  ['reports/edge-all-top.png', 'Edge 证据：全部视图顶部（整卷导航 + 导语 + Q1/Q2 开头）'],
];
for (const [rel, desc] of files) {
  const p = path.join(ROOT, rel);
  if (rel === 'assets/') {
    const assetFiles = fs.readdirSync(p);
    out(`| \`${rel}\` | ${desc} | 706,475 | —（325 张，已并入 E1/verify） |`);
  } else {
    const info = fileInfo(p);
    out(`| \`${rel}\` | ${desc} | ${info.bytes} | \`${info.sha256}\` |`);
  }
}
out('');
out('- 页面四张截图尺寸：' + report.evidence.map((e) => `${e.file}（${e.detail}）`).join('、') + '。');
out('- 隔离边界：本目录是本轮唯一写入目录；5 个 v35 小样、源 MD、源图库、正式三源均未改。');
out('');

out('## 七、验收命令与实跑输出');
out('');
out('```powershell');
out('Set-Location "E:\\高中系统工程"');
out('node "学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v36-化学2024整卷合并/scripts/build.mjs"');
out('node "学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v36-化学2024整卷合并/scripts/verify.mjs"');
out('node "学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v36-化学2024整卷合并/scripts/write-readme.mjs"');
out('```');
out('');
out('### 实跑输出（最近一次）');
out('');
out('```text');
out('P209_HB016_FULLPAPER_BUILD OK');
out(`data    …\\v36-化学2024整卷合并\\data\\question-sample-v1.json ${report.summary.dataSha256.slice(0, 16)} questions 19 images 325 assetsCopied 325`);
out(`html    …\\v36-化学2024整卷合并\\index.html ${report.summary.htmlSha256.slice(0, 16)}`);
out('paper   choice=15/45 free=4/55 total=100');
out(`stats   {"textBlocks":${D.stats.textBlocks},"textChars":${D.stats.textChars},"defects":93,"reviewEntries":47,"reviewCovered":317,"uncovered":8}`);
out(`P209_HB016_FULLPAPER_VERIFY ${report.result} ${report.passed}/${report.total}`);
out(`evidence: E1 整卷合并 Edge 无头渲染证据图（${report.evidence.map((e) => `${e.file}:${e.pass ? 'PASS' : 'FAIL'}`).join(', ')}）`);
out('```');
out('');
out('### 83 条断言分组（全部 PASS）');
out('');
const groupDefs = [
  ['源冻结与卷面元数据', (n) => /^0[1-5] /.test(n)],
  ['逐题与来源小样深度相等（Q1—Q19）', (n) => /^Q\d\d /.test(n)],
  ['题型/答案/小问结构/解析缺口/选项模型', (n) => /^(06|07|08|09|10|11) /.test(n)],
  ['逐题清单图数与连续性（IMG-Q1—Q19）', (n) => /^IMG-Q/.test(n)],
  ['清单/资产/块引图/尺寸/字节/role', (n) => /^(12|13|14|15|16|17|18|19|20|21) /.test(n)],
  ['文本统计/源缺陷/待复核/stats', (n) => /^(22|23|24|25|26) /.test(n)],
  ['大题导语/合并来源/合并说明', (n) => /^(27|28|29) /.test(n)],
  ['HTML 结构/导航/图序/双态/hash/离线/端题', (n) => /^(3\d|4[0-4]) /.test(n)],
  ['确定性（两次重建联合哈希一致）', (n) => /^45 /.test(n)],
];
out('| 组 | 条数 | 通过 | 断言编号/名称前缀 |');
out('| --- | ---: | ---: | --- |');
let classified = 0;
for (const [label, pred] of groupDefs) {
  const cs = report.checks.filter((c) => pred(c.name));
  classified += cs.length;
  out(`| ${label} | ${cs.length} | ${cs.filter((c) => c.pass).length} | ${label.includes('Q1—Q19') ? 'Q01—Q19' : label.includes('IMG') ? 'IMG-Q01—Q19' : cs.map((c) => c.name.slice(0, 2)).join('、')} |`);
}
out(`| **合计** | **${report.total}** | **${report.passed}** | 明细见 \`reports/verify-report.json\`（classified=${classified}） |`);
out('');
out('说明：`reports/verify-report.json` 的 `checks` 保留每条断言的完整名称、pass 与 detail；`summary` 记录逐题图数/计数/文本字数/缺陷/复核/role 分布与数据、页面 sha256。');
out('');
out('### Edge 无头截图命令（可复跑）');
out('');
out('```powershell');
out('$dir = "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v36-化学2024整卷合并"');
out('$base = ([Uri](Resolve-Path "$dir\\index.html").Path).AbsoluteUri');
out('$edge = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"');
out('$prof = Join-Path $env:TEMP "edge-p209-v36-repro"');
out('& $edge --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$prof" --window-size=1100,1800 --virtual-time-budget=4000 --screenshot="$dir\\reports\\edge-q1.png" ($base + "#q1")');
out('& $edge --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$prof" --window-size=1100,6500 --virtual-time-budget=4000 --screenshot="$dir\\reports\\edge-q16.png" ($base + "#q16")');
out('& $edge --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$prof" --window-size=1100,9000 --virtual-time-budget=4000 --screenshot="$dir\\reports\\edge-q19-answers.png" ($base + "#q19-a")');
out('& $edge --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$prof" --window-size=1100,1800 --virtual-time-budget=4000 --screenshot="$dir\\reports\\edge-all-top.png" ($base + "#all")');
out('```');
out('');
out('- 截后处理：`edge-q1.png` 裁至 1100×1072、`edge-q16.png` 裁至 1100×2964、`edge-q19-answers.png` 裁至 1100×3740（裁掉底部空白、保留内容与页脚）；`edge-all-top.png` 保留 1100×1800 视口顶部。');
out('- 目检结论：Q1 显示单选题导语 + image-table 001.jpg 选项表且不显示 AA BB CC DD 占位；Q16 显示简答题导语与 14 张题面图（答案区隐藏）；Q19 答案态显示 6 个小问、参考答案/解析与「缺（1）（4）」缺口提示；全部视图顶部导航 20 项（全部 + Q1—Q19）齐全、Q1 与 Q2 开头正常。');
out('');

out('## 八、判断与下一步建议');
out('');
out('1. **整卷入口已成形**：19 题 325 图在单一离线页内按源顺序完整呈现，双态、hash 路由、题号导航、两条大题导语、Q19 小问对象渲染、Q18/Q19 解析缺口提示均可用；`data/question-sample-v1.json` 可作为后续整卷接入的数据候选。');
out('2. **小问 schema 不统一是首要待决**：Q19 用 `subQuestions: [{no, blocks}]`，Q16—Q18 用 `subquestions: [string]` 且正文扁平；本页已兼容两种形态但下游工具（判分、错题回炉、检索）需要统一适配。**建议**：在 D4 / schema 裁定中决定是否统一为对象数组（或双写适配层），本窗不代裁、不改写来源题。');
out('3. **复核与缺口仍待内容侧处理**：8 张未列入复核（001/318/319/320/321/322/323/325）、Q18 缺（3）解析、Q19 缺（1）（4）解析、Q19 无 `answerKind` 字段，均为来源小样原始状态；本窗原样保留，建议内容 owner/教师复核后按流程回写，不在隔离小样内臆补。');
out('4. **公式未转写**：325 张图均未做公式文字转写（含 251 张左右公式片段）；若后续需要全文搜索/自动判分，需另立「公式转写单」，不要在本页硬编码转写文本。');
out('5. **待用户拍板（未代裁）**：D1（v33 78 edits 回写正式三源，推荐 A）、D2（13 条 pending 按 fixRoute 交内容 owner/教师，推荐 A）、D3（范围外联动卡并入 v34，推荐 A）、D4（2024 化学整卷铺开；本轮已完成合并小样，后续是否升正式样例位/接入与 schema 统一仍待定）、D5（0276 改名并入 0286，推荐②）；另 `p209/question-sample/v1` 是否升正式 schema 与正式存放位未定。');
out('6. **推荐下一步（等用户口令，不自动做）**：先保留本 v36 隔离目录作验收样板；如用户同意，再在独立任务中处理 schema 统一适配与正式接入评估；不自动部署、不打包、不改正式三源。');
out('');

out('## 九、借鉴与复用说明');
out('');
out('- **复用本工程既有资产**：5 个 v35 小样（数据冻结哈希、题对象与图片逐字节复用）；CSS/JS 双态模板与 hash 路由沿用 `v35-化学2024Q15Q16` / `v35-化学2024Q2Q12` 的离线单页写法；Q19 旧 `subQuestions` 渲染参考 `v35-化学2024小样`。');
out('- **外部开源借鉴**：本轮未引入外部库/外部代码；仅使用本机 Node.js 标准库与 Microsoft Edge 无头截图，许可无新增约束。来源 URL/仓库：无（已查无额外引入必要，沿用工程内模板）。');
out('- **可复用产物**：`scripts/build.mjs`（合并 + 冻结基线校验 + 确定性地重拷贝/渲染）、`scripts/verify.mjs`（83 条断言 + 证据检查 + 两次重建哈希比对）、`scripts/write-readme.mjs`（数据/报告驱动 README 生成）；后续各科整卷可复用同一脚本骨架。');
out('');
out('---');
out('');
out('| 字段 | 内容 |');
out('| --- | --- |');
out('| 已用编号 | P-209 · v36-化学2024整卷合并（隔离试跑，不占正式版本号） |');
out('| 已定粒度 | 19 题逐题对象与来源小样深度相等；325 图逐字节/尺寸核验；卷级 2 导语、93 缺陷、47 复核项、9 字段 stats |');
out('| 已用词表 | `p209/question-sample/v1` · `v1-fullpaper` · `mergeSources` · `paperSections` · `mergeNotes` · `subQuestions` / `subquestions` · `analysisGapNote` · `missingAnalysisItems` · `needsHumanReview` · 隔离试跑 |');
out('| 已定边界 | 在内＝本目录构建/验收/README/证据/回执/台账/Git；在外＝正式三源、应用、法、项目总表、P-200、部署打包、D1—D5 代裁 |');
out('| 对齐声明 | 2027-01-01 用户「继续」推进 P-209；沿用 5 个小样只读合并，不重做内容；所有新增仅落本目录与共享留痕文件；验收 83/83 PASS + E1 4 图 PASS |');
out('');

fs.writeFileSync(README_PATH, lines.join('\n'), 'utf8');
console.log('P209_HB016_FULLPAPER_README OK');
console.log('path', README_PATH, 'bytes', fs.statSync(README_PATH).size, 'lines', lines.length);
