import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const ISOLATION = path.resolve(ROOT, '..');
const DATA_PATH = path.join(ROOT, 'data/question-sample-v2.json');
const REPORT_PATH = path.join(ROOT, 'reports/verify-report.json');
const README_PATH = path.join(ROOT, 'README.md');
const V36_PATH = path.join(ISOLATION, 'v36-化学2024整卷合并/data/question-sample-v1.json');

const D = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const R = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
const V = JSON.parse(fs.readFileSync(V36_PATH, 'utf8'));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const bytes = (p) => fs.statSync(p).size;
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

const dataSha = sha(DATA_PATH);
const htmlPath = path.join(ROOT, 'index.html');
const htmlSha = sha(htmlPath);
const v = new Map(V.questions.map((q) => [q.question, q]));
const invByFile = new Map(D.imageInventory.map((x) => [x.file, x]));

function refWhere(q) {
  const map = new Map();
  const add = (blocks, where) => { for (const b of blocks || []) if (b.type === 'image') map.set(b.file, where); };
  add(q.stemBlocks, '题面');
  if (q.options?.kind === 'image-table') map.set(q.options.image, '选项表');
  if (q.options?.kind === 'inline-options') for (const it of q.options.items) add(it.blocks, `选项${it.label}`);
  for (const s of q.subQuestions) {
    add(s.stemBlocks, `小问${s.label}题面`);
    add(s.answerBlocks, `小问${s.label}答案`);
    add(s.analysisBlocks, `小问${s.label}解析`);
  }
  add(q.answerBlocks, '答案');
  add(q.analysisBlocks, '解析');
  return map;
}
const whereByFile = new Map();
for (const q of D.questions) for (const [f, w] of refWhere(q)) whereByFile.set(f, `Q${q.question}·${w}`);

const roleCounts = D.stats.roleCounts;
const roleRows = Object.entries(roleCounts).sort((a, b) => b[1] - a[1]).map(([k, n]) => `| \`${k}\` | ${n} |`).join('\n');

const qRows = D.questions.map((q) => {
  const sub = q.subQuestions.length
    ? `${q.subQuestions.length}（${q.missingAnalysisItems.length ? `缺解析 ${q.missingAnalysisItems.map((n) => `（${n}）`).join('、')}` : '全解析'}）`
    : '0';
  const ans = q.options ? q.answer : '—';
  return `| Q${q.question} | ${q.type} | ${q.score} | ${q.stemBlocks.length} | ${q.options ? (q.options.kind === 'image-table' ? `image-table ${q.options.image}` : `inline-options ${q.options.items.length} 项`) : '—'} | ${sub} | ${q.answerBlocks.length} | ${q.analysisBlocks.length} | ${q.counts.stem}/${q.counts.options}/${q.counts.answer}/${q.counts.analysis} | **${q.counts.total}** | ${ans} |`;
}).join('\n');

const migRows = [16, 17, 18, 19].map((n) => {
  const q = D.questions.find((x) => x.question === n);
  const vq = v.get(n);
  const before = vq.subquestions ? `subquestions ${vq.subquestions.length} 项标签数组` : `subQuestions ${vq.subQuestions.length} 项 {no, blocks}`;
  const beforeShape = vq.subquestions
    ? `顶层 stem ${vq.stemBlocks.length} 块（标号内嵌）/ answer ${vq.answerBlocks.length} 块 / analysis ${vq.analysisBlocks.length} 块`
    : `顶层 stem ${vq.stemBlocks.length} 块 + 6 个独立 blocks / answer ${vq.answerBlocks.length} 块 / analysis ${vq.analysisBlocks.length} 块`;
  return `| Q${n} | ${vq.score} | ${before}；${beforeShape} | ${q.subQuestions.length} 个对象；顶层 stem ${q.stemBlocks.length} 块（公共导语）+ 顶层 answer/analysis 0 块 | ${q.answerItems.join(',')} | ${q.analysisItems.join(',')} | ${q.missingAnalysisItems.length ? q.missingAnalysisItems.join(',') : '—'} | ${q.answerKind} |`;
}).join('\n');

const invRows = [...D.imageInventory].sort((a, b) => a.file.localeCompare(b.file)).map((x, i) => `| ${i + 1} | ${x.file} | Q${x.question} | \`${x.role}\` | ${x.width}×${x.height} | ${fmt(x.bytes)} | \`${x.sha256.slice(0, 12)}…\` | ${esc(whereByFile.get(x.file) || '')} |`).join('\n');

const defectRows = D.questions.map((q) => {
  const items = (q.sourceDefects || []).map((d) => `- **${d.id}** · \`${d.kind}\` · ${d.where ? `[${d.where}] ` : ''}${d.text}`);
  return `**Q${q.question}（${(q.sourceDefects || []).length} 条）**\n\n${items.join('\n')}`;
}).join('\n\n');

const reviewRows = D.questions.map((q) => {
  const items = (q.needsHumanReview || []).map((r) => r.file
    ? `- 单图 \`${r.file}\` · ${r.kind ? `\`${r.kind}\` · ` : '（无 kind，原样保留）'}${r.reason}`
    : `- 批量组 ${r.count} 张（\`${r.files[0]}\`—\`${r.files[r.files.length - 1]}\`）· \`${r.kind}\` · ${r.reason}`);
  return `**Q${q.question}（${(q.needsHumanReview || []).length} 项）**\n\n${items.join('\n')}`;
}).join('\n\n');

const checkRows = R.checks.map((c) => `| ${c.name.slice(0, 2)} | ${esc(c.name.slice(3))} | ${c.pass ? 'PASS' : 'FAIL'} | ${esc(c.detail)} |`).join('\n');
const evRows = R.evidence.map((e) => `| \`${e.file}\` | ${esc(e.name.replace(/^E1 /, ''))} | ${e.pass ? 'PASS' : 'FAIL'} | ${esc(e.detail)} |`).join('\n');

const productRows = [
  ['data/question-sample-v2.json', fmt(bytes(DATA_PATH)), `\`${dataSha}\``],
  ['index.html', fmt(bytes(htmlPath)), `\`${htmlSha}\``],
  ['assets/（325 张）', fmt(D.stats.imageBytes), '逐字节与源图库一致（见 325 图核验表）'],
  ['scripts/build.mjs', fmt(bytes(path.join(HERE, 'build.mjs'))), '确定性重建 data / assets / index.html'],
  ['scripts/verify.mjs', fmt(bytes(path.join(HERE, 'verify.mjs'))), '56 条断言 + E1 4 图 + 两次重建哈希比对'],
  ['scripts/write-readme.mjs', fmt(bytes(path.join(HERE, 'write-readme.mjs'))), '数据/报告驱动生成 README'],
  ['reports/verify-report.json', fmt(bytes(REPORT_PATH)), '56/56 PASS 明细'],
].map(([f, b, h]) => `| \`${f}\` | ${b} | ${h} |`).join('\n');

const md = `# P-209 · v37 化学整卷 schema 统一候选：2024 湖北化学 HB-016（19 题 · 19 小问 · 325 图）

> **定位**：本目录是**隔离试跑候选**（\`candidate-not-formal\`），把 v36 整卷合并小样中 Q16—Q19 的小问结构统一为同一对象数组 \`subQuestions[]\`。只统一结构、不改写任何题面/答案/解析内容；不替换 v36、不进入正式三源、不升正式 schema、不部署不打包。是否升正式 schema / 正式样例位由用户在 D4 裁定。

## 一、口径

1. **输入**：\`v36-化学2024整卷合并/data/question-sample-v1.json\`（\`p209/question-sample/v1\` · \`v1-fullpaper\`，401,532 B，sha256 \`${D.basedOn.sha256}\`，只读冻结）；源卷 MD 38,135 B sha256 \`54a4b5af…\`，325 张源图在 \`数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-016/ext/\`。
2. **输出**：\`data/question-sample-v2.json\`（\`p209/question-sample/v2-candidate\` · \`v2-candidate-1\` · \`candidate-not-formal\` · 2027-01-01，${fmt(bytes(DATA_PATH))} B，sha256 \`${dataSha}\`）+ 离线单页 \`index.html\`（${fmt(bytes(htmlPath))} B，sha256 \`${htmlSha}\`）+ \`assets/\` 325 张原图原样拷贝（${fmt(D.stats.imageBytes)} B）。
3. **只改结构不改内容**：原题文字、图片顺序、答案字母、解析文字、93 条源缺陷、47 项待人工复核（覆盖 317/325，未列 8 张）、2 条大题导语、5 个合并来源全部保留；缺解析的 Q18（3）与 Q19（1）（4）不臆补，Q18 原 \`analysisGapNote\` 原文保留。
4. **边界**：只写本目录与共享留痕（回执/缺口账/子智能体台账/状态/接力入口）；不改 v36、v35、源卷 MD/源图、正式三源、应用、法、项目总表、P-200；不跑部署/打包；不代裁 D1—D5。

## 二、统一 schema 设计（候选 v2-candidate-1）

### 顶层：19 题全部使用相同的 19 个字段

| # | 字段 | 说明 |
| --- | --- | --- |
| 1 | \`question\` | 题号 1—19 |
| 2 | \`type\` | 单选题 / 简答题 |
| 3 | \`score\` | 3 / 13 / 14 / 14 / 14 |
| 4 | \`stemBlocks\` | 顶层题面块；单选题为完整题面（含图），简答题只保留公共引导题干（Q16—Q19 末块含「回答下列问题」），小问题面进各小问对象 |
| 5 | \`options\` | 单选：inline-options 或 image-table；简答：null |
| 6 | \`subQuestions\` | **恒为对象数组**：Q1—Q15 为 \`[]\`；Q16—Q19 依次 6 / 3 / 4 / 6 个对象 |
| 7 | \`answer\` | 单选：答案字母 C/D/B/B/A/B/A/B/D/C/C/D/C/B/B；简答：null |
| 8 | \`selectedChoice\` | 单选：答案字母（与 answer 一致）；简答：null |
| 9 | \`answerKind\` | 统一：单选 \`single-choice\`，简答 \`reference-answer\`（Q19 原缺，候选补元数据） |
| 10 | \`answerBlocks\` | 单选：源答案块（Q1/Q19 图等照旧）；简答：\`[]\`（内容已进小问对象） |
| 11 | \`analysisBlocks\` | 单选：源解析块；简答：\`[]\`（内容已进小问对象） |
| 12 | \`answerItems\` | 有小问答案的编号数组；单选 \`[]\`；Q16/Q17/Q18/Q19 = 1..6 / 1..3 / 1..4 / 1..6 |
| 13 | \`analysisItems\` | 有小问解析的编号数组；单选 \`[]\`；Q16/Q17/Q18/Q19 = 1..6 / 1..3 / 1,2,4 / 2,3,5,6 |
| 14 | \`missingAnalysisItems\` | 缺解析小问编号；单选 \`[]\`；Q18 \`[3]\`、Q19 \`[1,4]\`（Q18 原缺该字段，候选补登记） |
| 15 | \`analysisGapNote\` | Q18 原 gapNote 原文保留；Q16/Q17/Q19 与单选均 null |
| 16 | \`counts\` | \`{stem, options, answer, analysis, total}\` 四类图数，全部由统一结构重算并与 v36 逐题一致 |
| 17 | \`sourceRefs\` | 源 MD 行范围、图片锚点（L 号/章节/选项/小问），与 v36 深等 |
| 18 | \`sourceDefects\` | 题目级源缺陷数组，与 v36 深等 |
| 19 | \`needsHumanReview\` | 待人工复核数组，与 v36 深等 |

### 小问对象：统一 8 个字段（19 个小问合计）

| # | 字段 | 说明 |
| --- | --- | --- |
| 1 | \`no\` | 小问编号 1..N |
| 2 | \`label\` | 标号 \`（1）\`…\`（n）\`；每个小问只存一次，题面/答案/解析统一引用 |
| 3 | \`stemBlocks\` | 该小问题面块（已剥离开头自身标号；至少一块文字） |
| 4 | \`answerBlocks\` | 该小问参考答案块（19/19 非空） |
| 5 | \`analysisBlocks\` | 该小问解析块（缺失小问为 \`[]\`） |
| 6 | \`answerMissing\` | 答案缺失布尔（本卷全 false） |
| 7 | \`analysisMissing\` | 解析缺失布尔（Q18(3)、Q19(1)、Q19(4) 为 true） |
| 8 | \`counts\` | \`{stem, answer, analysis, total}\` 该小问图数，total = 三项之和 |

### schemaSpec 规则（7 条，写入数据 \`schemaSpec.rules\`）

${D.schemaSpec.rules.map((r, i) => `${i + 1}. ${r}`).join('\n')}

### 页面渲染规则（\`index.html\`）

- 离线单文件、内联 CSS/JS；无外链/无 \`<link>\`/无 \`@import\`/无 \`url()\`/无 base64。
- 双态开关：**只看题面**（默认）/ **显示答案与解析**；默认 \`<body class="answers-hidden">\`。
- hash 路由：\`#all\`、\`#q1\`…\`#q19\`（题面态）；题号后加 \`-a\`（如 \`#q16-a\`、\`#q19-a\`）为答案态；单选时同步显隐两条大题导语。
- 19 张题卡；头部全部 + Q1—Q19 共 20 个导航链接；325 个 \`<img>\` 与 325 个 \`<figcaption>\` 按 001—325 文档顺序输出。
- Q16—Q19 题面区渲染 \`.subqs\` 19 个 \`.subq\`（label 单列）；答案区渲染「参考答案（按小问对象）」19 个 \`.subsolution[data-kind=answer]\`；解析区渲染 19 个 \`.subsolution[data-kind=analysis]\`，缺解析小问显示黄色缺口占位（3 处）并保留两条整题 gapnote（Q18、Q19）。
- 页头/说明明示候选身份、schema id、19 题/325 图/100 分/706,475 B/缺陷 93/复核 317/325/小问 6/3/4/6；默认隐藏答案，简答只显示参考答案、本页不判分。

## 三、19 题 / 19 小问结构总览

| 题 | 题型 | 分 | 顶层题面块 | 选项 | 小问数（缺口） | 顶层答案块 | 顶层解析块 | 图数（题/选/答/析） | 总图 | 答案 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
${qRows}

- 合计：19 题 100 分（15 单选 ×3 = 45；4 简答 13+14+14+14 = 55）；**19 个小问对象**（Q16=6、Q17=3、Q18=4、Q19=6）；325 张图；文本块 475 + label 19（说明见 §四）。
- 选择题 15 个答案序列：\`${D.questions.filter((q) => q.options).map((q) => q.answer).join('')}\`（C D B B A B A B D C C D C B B）。
- 选项形态：inline-options 12 题（Q2—Q6、Q9—Q15）；image-table 3 题（Q1=001.jpg、Q7=033.jpg、Q8=046.jpg，占位噪声 \`AA BB CC DD\` 保留在数据但不显示为选项）。

### 小问迁移对照（v36 → v37）

| 题 | 分 | v36 原形态 | v37 统一后 | answerItems | analysisItems | missingAnalysisItems | answerKind |
| --- | --- | --- | --- | --- | --- | --- | --- |
${migRows}

### 迁移说明（\`migrationNotes\`，6 条）

${D.migrationNotes.map((n) => `- **${n.id}**（\`${n.kind}\`）${n.text}`).join('\n')}

### role 取值与分布（21 类，合计 325 张）

| role | 数量 |
| --- | --- |
${roleRows}

## 四、无损校验与字符统计口径

### 逐字段 token 等价（构建与验收双重断言）

- **Q16—Q19 题面**：v37 顶层 \`stemBlocks\` 后依次拼「各小问 \`label\` + \`stemBlocks\`」，与 v36 原题面（Q16—Q18 取扁平 \`stemBlocks\` 字段；Q19 取顶层 \`stemBlocks\` + \`subQuestions[].blocks\`）做 token 归一化比对：相邻 text token 合并后逐 token 深等，图块深等。结果 **4/4 全等**（验收 #24）。
- **Q16—Q19 参考答案**：各小问「\`label\` + \`answerBlocks\`」（缺答案小问跳过）拼回，与 v36 顶层 \`answerBlocks\` 逐 token 一致：**4/4 全等**（#25）。
- **Q16—Q19 解析**：各小问「\`label\` + \`analysisBlocks\`」（缺解析小问跳过）拼回，与 v36 顶层 \`analysisBlocks\` 逐 token 一致：**4/4 全等**（#26）。
- **Q1—Q15 单选**：\`stemBlocks\` / \`options\` / \`answerBlocks\` / \`analysisBlocks\` / \`answer\` / \`selectedChoice\` 与 v36 全字段深等：**15/15 深等**（#27）。
- **元数据**：19 题 \`type\` / \`score\` / \`sourceRefs\` / \`sourceDefects\` / \`needsHumanReview\` 与 v36 深等（#28）。
- **标号剥离**：19 个小问对象题面/答案/解析首块均不再以自身 label 开头（#13）；Q19 小问（5）内「（亚胺）」不是标号，未被误切（验收实测 stem0 以「已知」开头，见 #13 detail）。
- **缺解析**：Q18(3)、Q19(1)、Q19(4) 的 \`analysisBlocks=[]\`、\`analysisMissing=true\`；其余小问解析非空；Q18 \`analysisGapNote\` 原文保留（#21、#22、#48）。

### 文字统计口径差异（为什么 8,277 ≠ 8,383）

| 指标 | v36 | v37 统一后 | 说明 |
| --- | --- | --- | --- |
| 文本块 \`textBlocks\` | 482 | 475 | 7 个仅含标号的文本块并入 \`label\` 字段（未丢文字） |
| 单独存放的标号 \`textLabels\` | — | 19（57 字） | 每个小问只存一个 \`label\` |
| 正文块字数 \`textCharsBlocks\` | — | 8,220 | 按 normText（空白压缩、首尾裁剪）计 |
| 合计 \`textChars\` | 8,383 | 8,277 | 差 **-106** |

- 差 -106 = v36 在题面/答案/解析三个字段里重复计了同一小问标号共 **108 字**（Q16 多计 12 次×3=36；Q17 6×3=18；Q18 8×3=24；Q19 10×3=30），统一 schema 后每个小问只存一个 label；另有 **+2 字**来自剥离标号后按块 \`normText\` 的首尾空白处理差异。
- 该差异只影响「计数口径」，不影响文字内容：逐字段 token 等价（§四 上）保留原始字符与空白；数据中 \`label\` 与正文分离存放，渲染时仍按「label + 正文」显示。

## 五、325 图核验表（与源图逐字节一致，合计 706,475 B）

- 依据：v37 \`assets/\` 325 张与源图库 \`images/HB-016/ext/\` 逐字节比对通过；\`imageInventory\` 与 v36 深等（325 条，323 jpg + 2 gif：292.gif、321.gif）；全表下方 \`sha256\` 前 12 位用于快速目检，完整哈希见 \`data/question-sample-v2.json\`。
- 文档顺序 001—325 与 \`index.html\` 中 325 个 \`<img>\` 一一对应（验收 #33、#44、#45）。

| # | 文件 | 题 | role | 宽×高 | bytes | sha256（前12） | 渲染位置 |
| --- | --- | --- | --- | --- | --- | --- | --- |
${invRows}

## 六、源缺陷清单（93 条 = 卷级 1 + 题目级 92；原样保留只登记，不回填源）

### 卷级（1 条）

- **${D.sourceDefects[0].id}** · \`${D.sourceDefects[0].kind}\` · ${D.sourceDefects[0].where ? `[${D.sourceDefects[0].where}] ` : ''}${D.sourceDefects[0].text}

### 题目级（92 条）

${defectRows}

- 校验：93 个 ID 全局唯一（92 个题目级 ID + HB016-D0），逐题分布 3/3/3/3/3/5/3/4/5/4/4/4/6/8/7/6/7/7/7；逐题数组与 v36 深等（#36）。

## 七、待人工复核（47 项，覆盖 317/325 图；未列 8 张 = 001/318/319/320/321/322/323/325）

- 组成：31 个单图项 + 16 个批量组（286 图）= 317 图覆盖；单图与组无重叠；未列 8 张沿用 v36 原始状态（其中 001 选项表、318 路线图、319/320/321/322/323/325 合成题关键图）。
- 原样保留：Q1 的 \`002.jpg\` 与 Q19 的 \`324.jpg\` 两条单图项无 \`kind\` 字段（v36 原样），未补造。
- 逐题与 v36 深等（#37）。

${reviewRows}

## 八、产物

| 路径 | 大小（B） | sha256 / 说明 |
| --- | --- | --- |
${productRows}
| \`reports/edge-q1.png\` | 301,888 | E1 Q1 题面态（1100×1200） |
| \`reports/edge-q16-answers.png\` | 727,805 | E1 Q16 答案态（1100×6000） |
| \`reports/edge-q19-answers.png\` | 539,974 | E1 Q19 答案态（1100×4200） |
| \`reports/edge-all-top.png\` | 324,851 | E1 全部视图顶部（1100×1800） |
| \`README.md\` | — | 本文件（由 \`scripts/write-readme.mjs\` 在验收后生成；不参与重建哈希） |

## 九、验收命令与实跑输出

\`\`\`powershell
# 构建（确定性：从 v36 冻结数据 + 源图重建 data/assets/index.html）
node "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v37-化学2024整卷schema统一\\scripts\\build.mjs"

# 验收（56 条断言 + E1 4 图 + 两次重建联合哈希比对）
node "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v37-化学2024整卷schema统一\\scripts\\verify.mjs"

# README（数据 + verify-report 驱动重建）
node "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v37-化学2024整卷schema统一\\scripts\\write-readme.mjs"
\`\`\`

### 实跑输出（最近一次）

\`\`\`
P209_HB016_SCHEMA_UNIFY_BUILD OK
data    …\\v37-化学2024整卷schema统一\\data\\question-sample-v2.json ${dataSha.slice(0, 16)} questions 19 images 325 assetsCopied 325
html    …\\v37-化学2024整卷schema统一\\index.html ${htmlSha.slice(0, 16)}
schema  p209/question-sample/v2-candidate v2-candidate-1 subQuestions 19 {"Q16":6,"Q17":3,"Q18":4,"Q19":6}
stats   {"textBlocks":475,"textLabels":19,"textCharsBlocks":8220,"textLabelChars":57,"textChars":8277,"legacyV36TextBlocks":482,"legacyV36TextChars":8383,"defects":93,"reviewEntries":47,"reviewCovered":317,"uncovered":8}

P209_HB016_SCHEMA_UNIFY_VERIFY PASS 56/56
evidence: E1 schema 统一候选 Edge 无头渲染证据图（edge-q1.png:PASS, edge-q16-answers.png:PASS, edge-q19-answers.png:PASS, edge-all-top.png:PASS）
\`\`\`

### 56 条断言明细（\`reports/verify-report.json\`）

| # | 断言 | 结果 | 说明 |
| --- | --- | --- | --- |
${checkRows}

### E1 证据图（\`reports/\`）

| 文件 | 内容 | 结果 | 尺寸/字节 |
| --- | --- | --- | --- |
${evRows}

### Edge 无头截图命令（可复跑，PowerShell；本机实测 \`--headless\` 旧模式可正常按窗口尺寸落盘）

\`\`\`powershell
$edge = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
$dir  = "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v37-化学2024整卷schema统一"
$base = "file:///E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v37-化学2024整卷schema统一/index.html"
& $edge --headless --disable-gpu --hide-scrollbars --no-first-run --virtual-time-budget=2500 --user-data-dir="D:\\Temp\\p209_v37_edge_q1"  "--window-size=1100,1200" --screenshot="$dir\\reports\\edge-q1.png" "$base#q1"
& $edge --headless --disable-gpu --hide-scrollbars --no-first-run --virtual-time-budget=2500 --user-data-dir="D:\\Temp\\p209_v37_edge_q16" "--window-size=1100,6000" --screenshot="$dir\\reports\\edge-q16-answers.png" "$base#q16-a"
& $edge --headless --disable-gpu --hide-scrollbars --no-first-run --virtual-time-budget=2500 --user-data-dir="D:\\Temp\\p209_v37_edge_q19" "--window-size=1100,4200" --screenshot="$dir\\reports\\edge-q19-answers.png" "$base#q19-a"
& $edge --headless --disable-gpu --hide-scrollbars --no-first-run --virtual-time-budget=2500 --user-data-dir="D:\\Temp\\p209_v37_edge_all" "--window-size=1100,1800" --screenshot="$dir\\reports\\edge-all-top.png" "$base#all"
\`\`\`

- 注：本机 Edge 157 用 \`--headless=new\` 时首轮曾出现窗口尺寸未生效（746×483）或未及时落盘；改用 \`--headless\` 并轮询等待文件落盘后，4 张图尺寸正确（见上表）。命令里 \`--window-size\` 整体加双引号避免 PowerShell 把逗号拆成数组。
- 目检：**edge-q1.png** 显示候选页头、单选导语、Q1 题干、选项表 001.jpg（不显示 AA BB CC DD 占位）与页脚；**edge-q16-answers.png** 显示简答导语、Q16 题面 28 图、6 个小问的「参考答案（按小问对象）」与「解析（按小问对象）」；**edge-q19-answers.png** 显示 Q19 六小问题面、参考答案（含 322.jpg 等）、解析（缺（1）（4）两条黄色占位）；**edge-all-top.png** 显示全部视图顶部导航 20 项、候选口径说明与 Q1 开头。

## 十、判断与下一步建议（候选，不代裁）

1. **统一候选已成立**：v37 用同一 19 字段顶层结构 + 同一 8 字段小问对象，覆盖 19 题（15 单选 \`subQuestions: []\`，4 简答 19 个小问）；构建与验收双层 token 等价证明未丢任何文字/图片/答案/解析；页面双态、hash 路由、325 图、19 小问答案/解析区、缺口提示均已实渲染。
2. **对下游的价值**：后续若做判分、错题回炉、检索或 AI 解析，可直接按 \`questions[].subQuestions[].{no,label,stemBlocks,answerBlocks,analysisBlocks,analysisMissing,counts}\` 读取，不再需要同时兼容 \`subquestions: string[]\` 与 \`subQuestions: [{no,blocks}]\` 两套形态；Q19 原有的 \`answerKind\` / \`counts\` / \`missingAnalysisItems\` 缺口也已在候选元数据层补齐。
3. **保持候选的边界**：本目录不替换 v36、不进入正式三源、不修改正式 schema / 应用 / 法 / 项目总表；正式 schema 与正式样例位仍待用户在 D4 一并裁定。
4. **仍挂账（未变）**：8 张未列入人工复核（001/318/319/320/321/322/323/325）；Q18 解析缺（3）、Q19 解析缺（1）（4）；325 图未做公式文字转写（含大量公式片段）；93 条源缺陷只登记未回填题库源；G-08 课标全文 diff、英语词表、2025 附录字体等旧账未动。
5. **D4 决策简报（供用户裁定，本窗不投）**：
   - 待决：2024 湖北化学 HB-016 整卷与本次 schema 统一候选的后继处置（正式样例位 / 正式 schema / 正式链路接入）。
   - 可选：**A. 先定正式 schema**——把 \`p209/question-sample/v2-candidate\` 评审后升为正式 schema，并保留 v36→v37 迁移脚本作为正式兼容层；**B. 双形态过渡**——v36 保持现状、v37 留候选，正式链路暂只读 v36，等教师复核后再定；**C. 暂缓**——本轮只留档，不进行任何正式化。
   - 后果/风险/成本：A 收益最大但需正式 schema 评审与全链路适配（改动面较大）；B 零风险但下游仍需适配两套形态；C 成本最低但候选会搁置。
   - 推荐：先做 **A 的评审前置**（本候选 56/56 已具备评审条件），是否正式化仍由用户签字；D1—D5 其余项维持原推荐（D1-A、D2-A、D3-A、D5-②）未变。
6. **推荐下一步（等用户口令，不自动做）**：若用户同意，再单开正式接入评估（schema 评审、与 v19 判断库/判分回炉的接口映射、教师复核 8 图与缺失解析）；不自动部署、不打包、不改正式三源。

## 十一、借鉴与复用说明

- **复用本工程既有资产**：v36 整卷合并数据（只读冻结，sha256 核对）、v36 的离线单页 CSS/JS 双态模板、hash 路由与 \`renderBlocks\` / \`renderOptions\` 写法、v36 verify 的 83 条断言分组方式与确定性双重构建校验。
- **外部开源借鉴**：本轮未引入外部库或外部代码；仅使用本机 Node.js 22 标准库（fs/path/crypto/child_process/url）与 Microsoft Edge 157 无头截图，许可无新增约束；已查无额外引入必要（沿用工程内模板，不硬凑）。
- **可复用产物**：\`scripts/build.mjs\`（v36 冻结基线校验 → 统一 schema 转换 → token 等价断言 → 资产逐字节拷贝 → 确定性渲染）、\`scripts/verify.mjs\`（56 条断言 + E1 证据检查 + 两次重建联合哈希）、\`scripts/write-readme.mjs\`（数据/报告驱动 README）；后续各科整卷 schema 统一可直接换数据源复用。

---

| 字段 | 内容 |
| --- | --- |
| 已用编号 | P-209 · v37-化学2024整卷schema统一（隔离试跑候选，不占正式版本号） |
| 已定粒度 | 19 题统一 19 顶层字段；Q16—Q19 19 个小问对象统一 8 字段（6/3/4/6）；325 图逐字节核验；93 源缺陷 / 47 复核项 / 2 条导语 / 5 个来源保持；点击验收 56/56 + E1 4 图 |
| 已用词表 | \`p209/question-sample/v2-candidate\` · \`v2-candidate-1\` · \`candidate-not-formal\` · \`subQuestions\`（对象数组） · \`label\` · \`answerMissing\` / \`analysisMissing\` · \`answerKind\` · \`counts\` · \`migrationNotes\` · 隔离试跑 · token 等价 |
| 已定边界 | 在内＝本目录 \`data/index.html/assets/scripts/reports/README.md\` 与共享留痕（回执/缺口账/子智能体台账/状态/接力入口）/Git；在外＝v36 等 5 个 v35 小样、源卷 MD/源图、正式三源、正式 schema、应用、法、项目总表、P-200、部署打包、D1—D5 代裁 |
| 对齐声明 | 2027-01-01 用户「继续」推进 P-209；以 v36 整卷合并小样为唯一输入做小问 schema 统一**候选**，无损转换 19 题 325 图 19 小问；验收 \`P209_HB016_SCHEMA_UNIFY_VERIFY PASS 56/56\`，E1 4 张 Edge 证据图 PASS；v36 未被改动 |
`;

fs.writeFileSync(README_PATH, md, 'utf8');
console.log('P209_HB016_SCHEMA_UNIFY_README OK');
console.log('README', README_PATH, fs.statSync(README_PATH).size, 'B', 'lines', md.split('\n').length);
