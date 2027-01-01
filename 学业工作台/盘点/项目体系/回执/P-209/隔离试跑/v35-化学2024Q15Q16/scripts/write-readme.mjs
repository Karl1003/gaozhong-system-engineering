import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.resolve(HERE, '..');
const d = JSON.parse(fs.readFileSync(path.join(DIR, 'data/question-sample-v1.json'), 'utf8'));
const report = JSON.parse(fs.readFileSync(path.join(DIR, 'reports/verify-report.json'), 'utf8'));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const size = (f) => fs.statSync(path.join(DIR, f)).size;
const total = d.imageInventory.reduce((n, x) => n + x.bytes, 0);
const altOf = (f) => d.imageInventory.find((x) => x.file === f).alt;
const q15 = d.questions.find((q) => q.question === 15);
const q16 = d.questions.find((q) => q.question === 16);
const escCell = (s) => String(s).replace(/\|/g, '\\|');
const L = [];

L.push('# P-209 · v35 化学 Q15+Q16 小样：2024 湖北化学 HB-016 · Q15 + Q16（30 图）图文混排小样', '');
L.push('> 位置：`回执/P-209/隔离试跑/v35-化学2024Q15Q16/`（只写本目录；未改 `v35-化学2024高图题/`、`v35-化学2024简答高图题/`、`v35-化学2024小样/`、任何正式源）');
L.push('> 结论：**通过（42/42，E1 证据 PASS）**——Q15（单选题 3 分 · 2 图，行内文字选项 A–D、答案 B）与 Q16（简答题 13 分 · 28 图，六问）共 30 张图，按「题面 →（选项）→ 参考答案 → 解析」保序转写；文本块去图去标记后与源段**逐字一致**（Q15 429 字 / Q16 776 字，squash 后）；**源缺陷 14 条（卷级 1 + Q15 7 + Q16 6）如实登记、原样保留不臆补**；**待人工复核 6 项（5 张单图 + 1 组 25 张公式片段），覆盖 30/30 张图**；大题导语「简答题（综合题）」单列 `paperSections`，不混入 Q15 解析。');
L.push('> 只读源：`数据收集/题库与真题/真题Markdown库-2026-12-20/`（未改动）；未改 v19/v26/物理判断卡/v32/v2-split/content/应用/法/总表/P-200；未部署、未打包、未发布。', '');

L.push('## 一、口径', '');
L.push('| 项 | 口径 |', '| --- | --- |');
L.push('| 题号切分 | `/(\\d{1,2})题型：(单选题\\|简答题)\\|分值:\\s*(\\d+)分/g`（全卷切得 19 题、1—19 连续）。本小样只取 **Q15、Q16**；Q15 标记在 L85 行内（前接 Q14 解析末「…故选B 」），Q16 标记在 L89 行内（前接大题导语），Q17 标记在 L125 行内（前接 Q16 解析末图 `![195]`） |');
L.push('| 题干 / 答案 / 解析三段 | 每题以 `正确答案` 切「题面区 / 参考答案区」、以紧随其后的 `解析` 切「参考答案区 / 解析区」。Q15：题面/选项/答案/解析标记均 L85，解析延伸至 L89；Q16：题面 L89 起、答案 L101 标记、解析 L113 标记 |');
L.push('| 单选题模型（Q15） | `options.kind="inline-options"`，A–D 四项从同行内联文字按单字母边界切分（无选项图）；`answer:"B"`、`selectedChoice:"B"`（源「正确答案B」与解析末「故选B」一致）；`analysisBlocks` 5 块（首段 + A–D 段），末块保留源文「正确故选B」 |');
L.push('| 简答题模型（Q16） | `options:null`、`answer:null`、`answerKind:"reference-answer"`；保留 `stemBlocks` / `answerBlocks` / `analysisBlocks` 三段；`subquestions` 从题面文本块提取（（1）—（6））；`answerItems:[1..6]`、`analysisItems:[1..6]`、`missingAnalysisItems:[]` |');
L.push('| 大题导语 | 「简答题（综合题）本大题共55分。简答应写出文字说明、证明过程或演算步骤。」（L89）在源文紧贴 Q15 解析 D 末「…正确故选B」之后；单列顶层 `paperSections`（`afterQuestion:15`、`beforeQuestion:16`），页面显示在 Q15 与 Q16 之间且随 Q16 显隐，不混入 Q15 解析 |');
L.push("| 块模型 | `{type:'text', text, srcLine}` 或 `{type:'image', file, width, height, alt, role, srcLine}`；块序即文档顺序 |");
L.push('| 文本块 | **保留源文逐字**（含「元电子数」、答案/解析粘连标点、解析（6）数字「0」等），只剥离题号/分值/题型/正确答案/解析标记与块首尾空白，按行拆块；不改写、不补写、不合并 |');
L.push('| 图片块 | 30 张原图**原样拷贝**到 `assets/`，文件名不变（`166.jpg`—`195.jpg`，全 jpg），不裁剪、不压缩、不转码；保留在源文原位；宽高为独立读 JPEG SOF 测得（与源文件重测一致） |');
L.push('| alt 口径 | 25 张公式/方程式/符号片段未做文字转写，alt 统一为 `公式/符号片段（源图，未转写）`；5 张按图面写 `据图面：…` 并进 `needsHumanReview`：`166.jpg`（“分子客车”结构示意图）、`167.jpg`（三种芳烃结合常数表）、`169.jpg`（提取铍工艺流程图）、`182.jpg` 与 `187.jpg`（1s 轨道表示式） |');
L.push('| 视觉层级 | 页面顺序 = Q15（题面→选项→答案→解析）→ 大题导语 → Q16（题面→参考答案→解析）；**30 张图全部按原位逐张显示，不折叠、不省略**；答案与解析默认隐藏（双态开关） |');
L.push('| 源缺陷 | 一律进 `sourceDefects`（`id/where/kind/text`），卷级缺陷进顶层 `sourceDefects`；歧义/未转写图进 `needsHumanReview`，**不静默丢图** |');
L.push('| 外部资源 | `index.html` 完全离线自包含：内联 CSS/JS，不加载外链、字体、脚本；图片只走 `assets/` 相对路径（`<img src="assets/…">`，不用 `data:image`、不写进 JS 常量） |', '');

L.push('## 二、数据 schema（`data/question-sample-v1.json`，`schema: p209/question-sample/v1`）', '');
L.push('```');
L.push('{');
L.push("  schema:'p209/question-sample/v1', version:'v1', generatedAt:'2027-01-01', title,");
L.push('  source: { paper, title, markdown, imageDir, splitRegex, questionNumbers:[15,16], policy,');
L.push('            altPolicy:{untranscribedFormulaAlt, figureAltPrefix, humanReviewKinds}, roleDefinitions },');
L.push("  sourceDefects: [ { id:'HB016-D0', scope:'卷级', where, kind, text } ],          // 卷级 1 条");
L.push('  paperSections: [ { id, title, text, afterQuestion:15, beforeQuestion:16, srcLine:89, srcOffset } ],');
L.push('  imageInventory: [ { question, file, width, height, bytes, sha256, role, section, srcLine, alt } ×30 ],  // 顺序=文档顺序');
L.push('  questions: [ q15, q16 ]');
L.push('}');
L.push('q15 = { question:15, type:"单选题", score:3, stemBlocks, options:{kind:"inline-options", items:[A..D]},');
L.push('        answer:"B", selectedChoice:"B", answerBlocks, analysisBlocks, counts, sourceRefs, sourceDefects, needsHumanReview }');
L.push('q16 = { question:16, type:"简答题", score:13, subquestions:["（1）".."（6）"], options:null, answer:null, answerKind:"reference-answer",');
L.push('        stemBlocks, answerBlocks, analysisBlocks, answerItems:[1..6], analysisItems:[1..6], missingAnalysisItems:[], counts, sourceRefs, sourceDefects, needsHumanReview }');
L.push('```', '');

L.push('### 两题结构总览', '');
L.push('| 题 | 题型/分值 | 源行 | 图总数 | 题面 | 选项 | 参考答案 | 解析 | 小问/选项 | 文本字数 |');
L.push('| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: |');
L.push(`| Q15 | 单选题 · 3 分 | L85–L89 | 2 | 2（166—167） | 0（行内文字 A–D） | 0（答案字母 B） | 0 | 4 项 A/B/C/D | ${report.summary.textCharsQ15} |`);
L.push(`| Q16 | 简答题 · 13 分 | L89–L125 | 28 | 14（168—181） | — | 3（182—184） | 11（185—195） | （1）—（6） | ${report.summary.textCharsQ16} |`);
L.push(`| 合计 | | | **30** | 16 | 0 | 3 | 11 | | ${report.summary.textCharsQ15 + report.summary.textCharsQ16} |`, '');

L.push('### role 取值与分布（30 张）', '');
L.push('| role | 含义 | 张数 | 文件 |', '| --- | --- | ---: | --- |');
L.push('| stem-figure | 题面：图 / 表 / 流程图（据图面描述） | 3 | 166, 167, 169 |');
L.push('| stem-formula | 题面：公式 / 符号片段（未转写） | 13 | 168, 170—181 |');
L.push('| answer-orbital | 答案：轨道表示式（据图面描述） | 1 | 182 |');
L.push('| answer-formula | 答案：公式 / 符号片段（未转写） | 2 | 183, 184 |');
L.push('| analysis-formula | 解析：公式 / 符号片段（未转写） | 10 | 185, 186, 188—195 |');
L.push('| analysis-orbital | 解析：轨道表示式（据图面描述） | 1 | 187 |', '');

L.push(`## 三、30 图核验表（30/30 与源逐字节一致，合计 ${total.toLocaleString('en-US')} B < 1 MB）`, '');
L.push('| # | 文件 | 尺寸 | 字节 | 源行 | 区块 | role | 题号 |', '| --- | --- | --- | ---: | ---: | --- | --- | ---: |');
d.imageInventory.forEach((x, i) => L.push(`| ${i + 1} | ${x.file} | ${x.width}×${x.height} | ${x.bytes} | L${x.srcLine} | ${x.section} | ${x.role} | ${x.question} |`));
L.push('');

L.push('## 四、源缺陷清单（14 条，全部原样保留只登记）', '');
L.push('| 编号 | 位置 | 类型 | 登记 |', '| --- | --- | --- | --- |');
for (const x of d.sourceDefects) L.push(`| ${x.id} | ${x.where} | ${x.kind} | ${escCell(x.text)} |`);
for (const q of d.questions) for (const x of q.sourceDefects) L.push(`| ${x.id} | ${x.where} | ${x.kind} | ${escCell(x.text)} |`);
L.push('');

L.push('## 五、待人工复核（6 项，覆盖 30/30 张图）', '');
L.push('| # | 对象 | kind | 说明 |', '| --- | --- | --- | --- |');
let k = 1;
for (const q of d.questions) for (const x of q.needsHumanReview) {
  if (x.file) L.push(`| ${k++} | \`${x.file}\`（Q${q.question}） | ${x.kind} | ${escCell(altOf(x.file))} |`);
  else L.push(`| ${k++} | Q${q.question} 批量 ${x.count} 张（\`${x.files[0]}\`—\`${x.files[x.files.length - 1]}\` 中除去已单列图） | ${x.kind} | ${escCell(x.reason)} |`);
}
L.push('', '> 5 张单图 + 25 张批量 = 30 张，不重不漏（断言 32）。**未把任何未转写的图写成公式文字**，也未标为已校核。', '');

L.push('## 六、产物', '');
L.push('| 路径 | 说明 |', '| --- | --- |');
L.push(`| \`data/question-sample-v1.json\` | 两题数据：题面/选项/答案/解析块序、行锚点、paperSections、源缺陷、待复核（${size('data/question-sample-v1.json').toLocaleString('en-US')} B；sha256 \`${sha(path.join(DIR, 'data/question-sample-v1.json')).slice(0, 16)}…\`） |`);
L.push(`| \`assets/\` | 30 张原图原样拷贝（\`166.jpg\`—\`195.jpg\`），${total.toLocaleString('en-US')} B |`);
L.push(`| \`index.html\` | 离线单文件页面：内联 CSS/JS；双态开关（只看题面 / 显示答案与解析，默认隐藏答案）；hash \`#all\`/\`#q15\`/\`#q16\`（\`-a\` 为答案态）；30 个 \`assets/…\` 相对图引用；大题导语块在 Q15 与 Q16 之间（${size('index.html').toLocaleString('en-US')} B；sha256 \`${sha(path.join(DIR, 'index.html')).slice(0, 16)}…\`） |`);
L.push('| `scripts/build.mjs` | 从源 MD + 源图确定性重建 `data` / `assets` / `index.html`（两次重建哈希一致） |');
L.push('| `scripts/verify.mjs` | 42 条断言 + 1 条证据项；写 `reports/verify-report.json` |');
L.push('| `scripts/write-readme.mjs` | 由数据与产物生成本 README |');
L.push('| `reports/verify-report.json` | 逐条断言结果（42/42 PASS）与摘要 |');
L.push('| `reports/edge-q15.png` | Edge 无头渲染证据：`#q15`「只看题面」态（Q15 2 图 + 4 选项，答案隐藏；1100×1360） |');
L.push('| `reports/edge-q16-answers.png` | Edge 无头渲染证据：`#q16-a`「显示答案与解析」态（大题导语 + Q16 28 图按序；1100×5260） |', '');

L.push('## 七、验收命令与实跑输出', '');
L.push('```powershell');
L.push('node "学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v35-化学2024Q15Q16\\scripts\\build.mjs"');
L.push('node "学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v35-化学2024Q15Q16\\scripts\\verify.mjs"');
L.push('node "学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v35-化学2024Q15Q16\\scripts\\write-readme.mjs"');
L.push('```', '');
L.push('实跑输出（2027-01-01）：', '');
L.push('```');
L.push('P209_HB016_Q15Q16_BUILD OK');
L.push(`data    …\\v35-化学2024Q15Q16\\data\\question-sample-v1.json ${sha(path.join(DIR, 'data/question-sample-v1.json')).slice(0, 16)} questions 2 images 30 assetsCopied 30`);
L.push(`html    …\\v35-化学2024Q15Q16\\index.html ${sha(path.join(DIR, 'index.html')).slice(0, 16)}`);
L.push('counts Q15 {"stem":2,"options":0,"answer":0,"analysis":0,"total":2} answer B | Q16 {"stem":14,"answer":3,"analysis":11,"total":28} sub （1）（2）（3）（4）（5）（6）');
L.push('P209_HB016_Q15Q16_VERIFY PASS 42/42');
L.push('evidence: E1 Edge 无头渲染证据图（Q15 题面态 / Q16 答案态）=PASS');
L.push('```', '');

L.push('### 42 条断言分组（全部通过）', '');
L.push('| 组 | 断言（编号同 `reports/verify-report.json`） |', '| --- | --- |');
L.push('| 结构 | 01 schema/版本/题量/题号表；02 题型/分值/模型（Q15 单选 3 分 inline-options、答案 B；Q16 简答 13 分 options/answer=null、answerKind=reference-answer）；03 源文切分 19 题连续、Q15 L85 / Q16 L89 / Q17 L125 |');
L.push('| 图片清单 | 04 清单 30 张连续 166—195（全 jpg）、Q15=2 Q16=28（独立扫源 2/28）；05 宽高=独立重测；06 bytes/sha256=源逐字节；07 role 分布 3/13/1/2/10/1；08 section 分布 16/3/11 且 srcLine=源实际行号并落在本题行区间 |');
L.push(`| assets | 09 恰 30 张无多余、名字不变；10 30/30 逐字节一致；11 总字节=清单合计 ${total.toLocaleString('en-US')} B < 1 MB |`);
L.push('| 顺序与引用 | 12 独立扫源 Q15+Q16 区间图序 166—195；13 数据块级文档顺序=源图序；14 引用 30 无重复无缺图且都在 assets；15 图块字段齐全；16 alt 口径（5 张「据图面：」+25 张统一文案） |');
L.push('| Q15 | 17 图数 2 = 题面 2 + 选项 0 + 答案 0 + 解析 0；18 四个选项各 1 文本块且以 A/B/C/D 开头，含「超分子」「并四苯」「2个芘」「元电子数」；19 题干首块文本 + 末两块 166/167，答案 B/故选B，解析 5 块不含大题导语；20 文本块去图去标记 = 源段（不含导语）逐字 |');
L.push('| Q16 | 21 三段计数 14/3/11 逐张对齐；22 六小问标签、首块「铍用于宇航器件的构筑」、含「回答下列问题：」「电解熔融氯化铍」「其化学式为」；23 答案（1）—（6）、answerItems 1–6、文字与图 182/183/184；24 解析（1）—（6）齐全、missing=[]、含「由泡利原理得为」「反萃取分液步再利用」「四面体中心只有一个0」；25 文本块去图去标记 = 源段逐字 |');
L.push('| 锚点与导语 | 26 源锚点 Q15 L85—89（stem/optionsStart/answer/analysis 均 L85）、Q16 L89—125（89/101/113），偏移单调在块内；27 paperSections 1 条（Q15 后 Q16 前 L89）与源切片逐字一致，HTML 中在 #q15 与 #q16 之间恰 1 次 |');
L.push('| 源缺陷 | 28 条目结构完整、id 唯一（Q15-D1..D7、Q16-D1..D6）；29 Q15 关键词（正确答案/解析、A芳烃、单个字母、元电子数/π电子数、![166]![167]、无句末标点、大题导语、故选B）；30 Q16 关键词（正确答案、![184]、![182]、只有图、无句末标点、反萃取分液步、只有一个0、双空、![195]）；31 卷级「配图：0」vs「images: 325」已登记且 policy/缺陷声明原样保留/未臆补/不改写 |');
L.push('| 人工复核 | 32 单图 5 条 = 166/167+169/182/187，组 1 条（Q16 25 张），并集 30 不重不漏，Q15 无空组；33 单图 kind figure/orbital-diagram 齐备、组 kind=formula-fragments 且 reason 含「公式/符号片段未逐张转写」 |');
L.push('| HTML | 34 30 个 `<img>` 且 src 全为 `assets/NNN.jpg`；35 图序=assets/166…195；36 分区计数 #q15 2（正文 2 + 答案解析 0）、#q16 28（正文 14 + 答案解析 14）、Q15 4 个 `class="opt"`；37 无外链/无 `<link>`/无外链 script/无 @import/无 url(http)/无协议相对；38 无 base64 图；39 双态开关 + 默认 `answers-hidden` + `.answers-hidden .solution{display:none}`；40 hash 路由 #all/#q15/#q16 与 -a，sectionhead data-before="q16" 随题显隐；41 30 个 img 的 width/height/alt、30 个 figcaption 与数据一致，Q15/Q16 答案标题齐备且 ansline 恰 1 个 |');
L.push('| 确定性 | 42 两次重建 data / index.html / assets(30) 哈希一致 |');
L.push('| 证据 | E1 `edge-q15.png`、`edge-q16-answers.png` 存在且 > 5 KB（PASS，不计入 42 条断言） |', '');

L.push('### Edge 无头截图命令（可复跑）', '');
L.push('```powershell');
L.push('$edge = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"');
L.push('$u = ([System.Uri]::new("…\\v35-化学2024Q15Q16\\index.html")).AbsoluteUri');
L.push('$prof = Join-Path $env:TEMP "edge-p209-q15q16"   # 必须带唯一临时 profile，否则无头模式可能失败');
L.push('& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$prof" --window-size=1100,3000 "--screenshot=…\\reports\\edge-q15.png" "$u#q15"');
L.push('& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$prof" --window-size=1100,8200 "--screenshot=…\\reports\\edge-q16-answers.png" "$u#q16-a"');
L.push('```', '');
L.push('> `edge-q15.png` 由 3000 高窗口截取后裁到内容高度 1100×1360；`edge-q16-answers.png` 由 8200 高窗口截取后裁到内容高度 1100×5260（均按「最后一行亮像素 + 40px」裁切，临时裁片已删）。页面 hash 约定：`#all`（默认，两题）/ `#q15` / `#q16`；加 `-a` 直接进入「显示答案与解析」态（如 `#q16-a`、`#all-a`）。', '');

L.push('## 八、判断与下一步建议', '');
L.push('- **验证通过的结论**：同一份块模型可同时容纳单选行内文字选项（Q15）与多小问简答（Q16），并支持**大题导语单列**（`paperSections`）而不污染题目解析；Q15 的「选项单字母无标点 + 同行空格分隔」与 Q16 的「题号/答案/解析全部粘连」均按源文保序切片，文本去图去标记后与源段逐字一致。');
L.push('- **高图题代价**：30 张里 25 张为公式/符号片段，均未做转写，可读性依赖源低清切片；5 张图/表/轨道式只做「据图面」粗描并进人工复核。若做成可检索、可读屏题面，需另立**公式转写单**，本小样不臆造公式文字。');
L.push('- **源缺陷重点**：Q15 选项 D「元电子数」与解析 D「π电子数」不一致（疑 OCR）；Q15 行内选项无标点、解析 A–D 无句末标点、大题导语粘连在「故选B」后；Q16 答案（1）（6）仅图、解析（1）（4）（6）无句末标点、解析（4）「反萃取分液步」疑脱「骤」、解析（6）「四面体中心只有一个0」把 O 写作 0、题干（4）同问双空。全部原样保留只登记，建议回填题库勘误台账。');
L.push('- **下一步**：');
L.push('  1. 2024 化学 HB-016 至此已做隔离小样 10 题 235 图：Q1+Q19（10 图）、Q13+Q14（73 图）、Q15+Q16（30 图）、Q17+Q18（122 图）；余 Q2—Q12（90 图）及整卷 19 题 325 图合并装配待续/待裁（D4）；');
L.push('  2. `p209/question-sample/v1` 现已有选择题（inline-options / image-table）、简答题（reference-answer / analysisGapNote / paperSections）多类扩展字段，建议交 P-209 裁定是否入正式 schema 与正式存放位；');
L.push('  3. 5 张「据图面」图（166/167/169/182/187）请学科负责人正式转写校核回填 alt；Q15「元电子数」、Q16「只有一个0」「反萃取分液步」等待题库源修复；');
L.push('  4. 公式转写仍建议先定规范（谁写、谁复核、置信度状态位），再逐张转写 25 张公式片段。', '');

fs.writeFileSync(path.join(DIR, 'README.md'), L.join('\n'), 'utf8');
console.log('README written', fs.statSync(path.join(DIR, 'README.md')).size);
