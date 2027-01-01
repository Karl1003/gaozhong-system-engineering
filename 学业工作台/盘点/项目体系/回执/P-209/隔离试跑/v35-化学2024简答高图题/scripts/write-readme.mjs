import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.resolve(HERE, '..');
const d = JSON.parse(fs.readFileSync(path.join(DIR, 'data/question-sample-v1.json'), 'utf8'));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const size = (f) => fs.statSync(path.join(DIR, f)).size;
const total = d.imageInventory.reduce((n, x) => n + x.bytes, 0);
const altOf = (f) => d.imageInventory.find((x) => x.file === f).alt;
const L = [];

L.push('# P-209 · v35 化学简答高图题小样：2024 湖北化学 HB-016 · Q17 + Q18（122 图）图文混排小样', '');
L.push('> 位置：`回执/P-209/隔离试跑/v35-化学2024简答高图题/`（只写本目录；未改 `v35-化学2024高图题/`、`v35-化学2024小样/`、任何正式源）');
L.push('> 结论：**通过（42/42，E1 证据 PASS）**——Q17（简答题 14 分 · 54 图）与 Q18（简答题 14 分 · 68 图）共 122 张图，按「题面 → 参考答案 → 解析」保序转写；简答题无选项（`options=null`）；文本块去图去标记后与源段**逐字一致**（Q17 801 字 / Q18 802 字，squash 后）；**源缺陷 15 条（卷级 1 + Q17 7 + Q18 7）如实登记、原样保留不臆补**；**待人工复核 9 项（7 张单图 + 2 组共 115 张公式片段），覆盖 122/122 张图**。');
L.push('> 只读源：`数据收集/题库与真题/真题Markdown库-2026-12-20/`（未改动）；未改 v19/v26/物理判断卡/v32/v2-split/content/应用/法/总表/P-200；未部署、未打包、未发布。', '');

L.push('## 一、口径', '');
L.push('| 项 | 口径 |', '| --- | --- |');
L.push('| 题号切分 | `/(\\d{1,2})题型：(单选题\\|简答题)\\|分值:\\s*(\\d+)分/g`（全卷切得 19 题、1—19 连续）。本小样只取 **Q17、Q18**；题号标记均嵌在行内：`17题型：简答题\\|分值: 14分` 在 L125 中段（前接 Q16 解析末图 `![195]`），`18题型…` 在 L143 中段（前接 Q17 解析末句），`19题型…` 在 L165 中段（前接 Q18 解析末图 `![317]`） |');
L.push('| 题干 / 答案 / 解析三段 | 每题以 `正确答案` 切「题面区 / 参考答案区」、以紧随其后的 `解析` 切「参考答案区 / 解析区」。Q17：题面 L125 起、答案 L131 标记、解析 L137 标记；Q18：题面 L143 起、答案 L151 标记、解析 L159 标记 |');
L.push('| 简答题模型（无选项） | 不设 `options`（`options:null`）；不把参考答案拆成 A/B/C/D；`answer:null`、`answerKind:"reference-answer"`；答案原文块在 `answerBlocks`，解析原文块在 `analysisBlocks`；`subquestions` 从题面文本块提取小问标签（Q17 三个（1）（2）（3）；Q18 四个（1）—（4）） |');
L.push("| 块模型 | `{type:'text', text, srcLine}` 或 `{type:'image', file, width, height, alt, role, srcLine}`；块序即文档顺序 |");
L.push('| 文本块 | **保留源文逐字**（含源 OCR 噪声「反应、Ⅱ」「反应1」「客积」「己全部消耗」、答案 `正向进行.` 等），只剥离题号/分值/题型/正确答案/解析标记与块首尾空白，按行拆块；不改写、不补写、不合并 |');
L.push('| 图片块 | 122 张原图**原样拷贝**到 `assets/`，文件名不变（`196.jpg`—`317.jpg`，其中 `292.gif`），不裁剪、不压缩、不转码；保留在源文原位；宽高为独立读 JPEG SOF / GIF 头测得（与源文件重测一致） |');
L.push('| alt 口径（高图题） | 122 张均**未做公式/文字转写**：115 张公式·方程式·符号片段 alt 统一为 `公式/符号片段（源图，未转写）`；7 张图表/仪器图/实验表按图面写 `据图面：…`（不臆造公式文字）并进 `needsHumanReview`：`205.jpg`（图1+图2 双曲线图）、`259.jpg`—`262.jpg`（四种仪器图）、`263.jpg`（实验 I–III 三栏表）、`274.jpg`（实验 IV 流程图） |');
L.push('| 视觉层级 | 页面顺序 = 题面 → 参考答案 → 解析；**122 张图全部按原位逐张显示，不折叠、不省略**；答案与解析默认隐藏（双态开关）；Q18 解析缺（3）在解析末尾显式黄框提示，不臆补 |');
L.push('| 源缺陷 | 一律进 `sourceDefects`（`id/where/kind/text`），卷级缺陷进顶层 `sourceDefects`；歧义图/未转写图进 `needsHumanReview`，**不静默丢图** |');
L.push('| 外部资源 | `index.html` 完全离线自包含：内联 CSS/JS，不加载外链、字体、脚本；图片只走 `assets/` 相对路径（`<img src="assets/…">`，不用 `data:image`、不写进 JS 常量） |', '');

L.push('## 二、数据 schema（`data/question-sample-v1.json`，`schema: p209/question-sample/v1`）', '');
L.push('```');
L.push('{');
L.push("  schema:'p209/question-sample/v1', version:'v1', generatedAt:'2027-01-01', title,");
L.push('  source: { paper, title, markdown, imageDir, splitRegex, questionNumbers:[17,18], policy,');
L.push('            altPolicy:{untranscribedFormulaAlt, figureAltPrefix, humanReviewKinds},');
L.push('            roleDefinitions:{ role → 中文说明 } },');
L.push("  sourceDefects: [ { id:'HB016-D0', scope:'卷级', where, kind, text } ],          // 卷级 1 条");
L.push('  imageInventory: [ { question, file, width, height, bytes, sha256, role, section, srcLine, alt } ×122 ],  // 顺序=文档顺序');
L.push('  questions: [ q17, q18 ]');
L.push('}');
L.push('question = {');
L.push("  question, type, score, subquestions:[ '（1）', … ],");
L.push("  options: null, answer: null, answerKind: 'reference-answer',");
L.push('  stemBlocks: [ block… ], answerBlocks: [ block… ], analysisBlocks: [ block… ],');
L.push('  analysisGapNote?: string,                                                    // Q18 专用：缺（3）提示');
L.push('  counts: { stem, answer, analysis, total },');
L.push('  sourceRefs: { mdStartLine, mdEndLine, mdStartOffset, mdEndOffset,');
L.push('                anchors:{stem, answer, analysis}, images:[{file,line,section}] },');
L.push('  sourceDefects: [ { id, where, kind, text } ],');
L.push("  needsHumanReview: [ { file, kind, reason } | { file:null, files:[…], count, kind:'formula-fragments', reason } ]");
L.push('}');
L.push('```', '');

L.push('### 两题结构总览', '');
L.push('| 题 | 题型/分值 | 源行 | 图总数 | 题面 | 参考答案 | 解析 | 小问 | 文本字数 |');
L.push('| --- | --- | --- | ---: | ---: | ---: | ---: | --- | ---: |');
L.push('| Q17 | 简答题 · 14 分 | L125–L143 | 54 | 24（196—219） | 8（220—227） | 22（228—249） | （1）（2）（3） | 801 |');
L.push('| Q18 | 简答题 · 14 分 | L143–L165 | 68 | 25（250—274） | 19（275—293，含 292.gif） | 24（294—317） | （1）—（4） | 802 |');
L.push('| 合计 | | | **122** | 49 | 27 | 46 | | 1,603 |', '');

L.push('### role 取值与分布（122 张）', '');
L.push('| role | 含义 | 张数 | 文件 |', '| --- | --- | ---: | --- |');
L.push('| stem-figure | 题面：图表 / 仪器图 / 实验表（据图面描述） | 7 | 205, 259, 260, 261, 262, 263, 274 |');
L.push('| stem-formula | 题面：公式 / 符号片段（未转写） | 42 | Q17 196—204, 206—219（23 张）｜Q18 250—258, 264—273（19 张） |');
L.push('| answer-formula | 答案：公式 / 符号片段（未转写） | 27 | Q17 220—227（8 张）｜Q18 275—293（19 张） |');
L.push('| analysis-formula | 解析：公式 / 符号片段（未转写） | 46 | Q17 228—249（22 张）｜Q18 294—317（24 张） |', '');
L.push('> role 只对 7 张目视过的图表/仪器图/实验表标 `stem-figure`，其余 115 张保守标 `*-formula`；未做转写的图不写任何公式文字。', '');

L.push(`## 三、122 图核验表（122/122 与源逐字节一致，合计 ${total.toLocaleString('en-US')} B < 1 MB）`, '');
L.push('| # | 文件 | 尺寸 | 字节 | 源行 | 区块 | role | 题号 |', '| --- | --- | --- | ---: | ---: | --- | --- | ---: |');
d.imageInventory.forEach((x, i) => L.push(`| ${i + 1} | ${x.file} | ${x.width}×${x.height} | ${x.bytes} | L${x.srcLine} | ${x.section} | ${x.role} | ${x.question} |`));
L.push('');

L.push('## 四、源缺陷清单（15 条，全部原样保留只登记）', '');
L.push('| 编号 | 位置 | 类型 | 登记 |', '| --- | --- | --- | --- |');
const escCell = (s) => s.replace(/\|/g, '\\|');
for (const x of d.sourceDefects) L.push(`| ${x.id} | ${x.where} | ${x.kind} | ${escCell(x.text)} |`);
for (const q of d.questions) for (const x of q.sourceDefects) L.push(`| ${x.id} | ${x.where} | ${x.kind} | ${escCell(x.text)} |`);
L.push('');

L.push('## 五、待人工复核（9 项，覆盖 122/122 张图）', '');
L.push('| # | 对象 | kind | 说明 |', '| --- | --- | --- | --- |');
let k = 1;
for (const q of d.questions) {
  for (const x of q.needsHumanReview) {
    if (x.file) L.push(`| ${k++} | \`${x.file}\`（Q${q.question}） | ${x.kind} | ${escCell(altOf(x.file))} |`);
    else L.push(`| ${k++} | Q${q.question} 批量 ${x.count} 张（\`${x.files[0]}\`—\`${x.files[x.files.length - 1]}\` 中除去已单列图） | ${x.kind} | ${escCell(x.reason)} |`);
  }
}
L.push('', '> 7 张单图 + 115 张批量 = 122 张，不重不漏（断言 30）。**未把任何未转写的图写成公式文字**，也未标为已校核。', '');

L.push('## 六、产物', '');
L.push('| 路径 | 说明 |', '| --- | --- |');
L.push(`| \`data/question-sample-v1.json\` | 两题数据：题面/参考答案/解析块序、行锚点、源缺陷、待复核（${size('data/question-sample-v1.json').toLocaleString('en-US')} B；sha256 \`${sha(path.join(DIR, 'data/question-sample-v1.json')).slice(0, 16)}…\`） |`);
L.push(`| \`assets/\` | 122 张原图原样拷贝（\`196.jpg\`—\`317.jpg\`，含 \`292.gif\`），${total.toLocaleString('en-US')} B |`);
L.push(`| \`index.html\` | 离线单文件页面：内联 CSS/JS；双态开关（只看题面 / 显示答案与解析，默认隐藏答案）；hash \`#all\`/\`#q17\`/\`#q18\`（\`-a\` 为答案态）；122 个 \`assets/…\` 相对图引用（${size('index.html').toLocaleString('en-US')} B；sha256 \`${sha(path.join(DIR, 'index.html')).slice(0, 16)}…\`） |`);
L.push('| `scripts/build.mjs` | 从源 MD + 源图确定性重建 `data` / `assets` / `index.html`（两次重建哈希一致） |');
L.push('| `scripts/verify.mjs` | 42 条断言 + 1 条证据项；写 `reports/verify-report.json` |');
L.push('| `scripts/write-readme.mjs` | 由数据与产物生成本 README |');
L.push('| `reports/verify-report.json` | 逐条断言结果（42/42 PASS）与摘要 |');
L.push('| `reports/edge-q17.png` | Edge 无头渲染证据：`#q17`「只看题面」态（题面 24 图，答案隐藏；1100×4200） |');
L.push('| `reports/edge-q18-answers.png` | Edge 无头渲染证据：`#q18-a`「显示答案与解析」态（68 图按序 + Q18 解析缺（3）提示；1100×11400） |', '');

L.push('## 七、验收命令与实跑输出', '');
L.push('```powershell');
L.push('node "学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v35-化学2024简答高图题\\scripts\\build.mjs"');
L.push('node "学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v35-化学2024简答高图题\\scripts\\verify.mjs"');
L.push('node "学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v35-化学2024简答高图题\\scripts\\write-readme.mjs"');
L.push('```', '');
L.push('实跑输出（2027-01-01）：', '');
L.push('```');
L.push('P209_HB016_FREE_BUILD OK');
L.push(`data    …\\v35-化学2024简答高图题\\data\\question-sample-v1.json ${sha(path.join(DIR, 'data/question-sample-v1.json')).slice(0, 16)} questions 2 images 122 assetsCopied 122`);
L.push(`html    …\\v35-化学2024简答高图题\\index.html ${sha(path.join(DIR, 'index.html')).slice(0, 16)}`);
L.push('counts Q17 {"stem":24,"answer":8,"analysis":22,"total":54} | Q18 {"stem":25,"answer":19,"analysis":24,"total":68}');
L.push('P209_HB016_FREE_VERIFY PASS 42/42');
L.push('evidence: E1 Edge 无头渲染证据图（Q17 题面态 / Q18 答案态）=PASS');
L.push('```', '');

L.push('### 42 条断言分组（全部通过）', '');
L.push('| 组 | 断言（编号同 `reports/verify-report.json`） |', '| --- | --- |');
L.push('| 结构 | 01 schema/版本/题量/题号表；02 两题简答题 14 分、options/answer=null、answerKind=reference-answer；03 源文切分 19 题连续、Q17 标记 L125 / Q18 L143 / Q19 L165 |');
L.push('| 图片清单 | 04 清单 122 张连续 196—317（292.gif）、Q17=54 Q18=68（独立扫源 54/68）；05 宽高=独立重测；06 bytes/sha256=源逐字节；07 role 分布 7/42/27/46；08 section 分布 49/27/46 且 srcLine=源实际行号并落在本题行区间 |');
L.push('| assets | 09 恰 122 张无多余、名字不变；10 122/122 逐字节一致；11 总字节=清单合计 236,231 B < 1 MB |');
L.push('| 顺序与引用 | 12 独立扫源 Q17+Q18 区间图序 196—317；13 数据块级文档顺序=源图序；14 引用 122 无重复无缺图且都在 assets；15 图块字段齐全；16 alt 口径（7 张「据图面：」+115 张统一文案） |');
L.push('| Q17 | 17 三段计数 24/8/22 逐张对齐；18 小问（1）（2）（3）、首块文本「用」+次块 196 图、含「反应I：」「反应II：」「回答下列问题：」「图1」「图2」、末块「其原因是」空栏文本 |');
L.push('| Q18 | 19 三段计数 25/19/24 逐张对齐；20 小问（1）—（4）、首块「学习小组为探究」、倒二块 274 图、末块（4）「实验V中」文本、含「室温下进行了实验I~IV」 |');
L.push('| 答案与解析 | 21 Q17 答案含（1）（2）（3）、「速率不变至」「产率接近100%」「所以化学反应速率不变」；答案块 17、解析块 45；22 Q18 答案含（1）—（4）、「b、c；」「上述反应能够正向进行.」、解析有（1）（2）（4）无（3）、analysisGapNote 提示缺（3） |');
L.push('| 逐字重建 | 23 Q17 文本块去图去标记 = 源段逐字（801 字）；24 Q18 同（802 字）；25 行锚点 Q17 L125—143 anchors 125/131/137、Q18 L143—165 anchors 143/151/159，偏移单调在块内 |');
L.push('| 源缺陷 | 26 条目结构完整、id 唯一（Q17-D1..D7、Q18-D1..D7）；27 Q17 关键词（「正确答案」「解析」「反应I：![198]反应II：![199]」「图2」「①、②、③」「反应、Ⅱ」「客积」「己全部消耗」「①![224]②」「![195]」）；28 Q18 关键词（「正确答案」「293」「![263]」「d．![262]」「实验V」「实验 IV」「缺（3）」「正向进行.」「CoSO4」「![317]」）；29 卷级「配图：0」vs「images: 325」已登记且 policy/缺陷声明原样保留/未臆补/不改写 |');
L.push('| 人工复核 | 30 单图 7 条 = 205/259/260/261/262/263/274 + 组 2 条（53+62）；并集 122 不重不漏；31 单图 kind=figure、组 kind=formula-fragments，reason 齐备 |');
L.push('| HTML | 32 122 个 `<img>` 且 src 全为 `assets/NNN.jpg` 或 `assets/292.gif`；33 图序=assets/196…317；34 分区计数 #q17 54（正文 24+答案解析 30）、#q18 68（正文 25+答案解析 43）、无选项容器 `class="opt"`；35 无外链/无 `<link>`/无外链 script/无 @import/无 url(http)/无协议相对；36 无 base64 图；37 双态开关 + 默认 `answers-hidden` + `.answers-hidden .solution{display:none}`；38 hash 路由 #all/#q17/#q18 与 -a + gapnote；39 122 个 img 的 width/height/alt 与数据一致；40 122 个 figcaption=「file · W×H · role 中文名」（含 292.gif）；41 「参考答案」「解析」双标题 + Q17 末块空栏文本 |');
L.push('| 确定性 | 42 两次重建 data / index.html / assets(122) 哈希一致 |');
L.push('| 证据 | E1 `edge-q17.png`、`edge-q18-answers.png` 存在且 > 5 KB（PASS，不计入 42 条断言） |', '');

L.push('### Edge 无头截图命令（可复跑）', '');
L.push('```powershell');
L.push('$edge = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"');
L.push('$u = ([System.Uri]::new("…\\v35-化学2024简答高图题\\index.html")).AbsoluteUri');
L.push("Start-Process $edge -ArgumentList @('--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run',");
L.push('  "--user-data-dir=$env:TEMP\\edge-shot-v35free",\'--window-size=1100,4200\',');
L.push('  "--screenshot=…\\reports\\edge-q17.png","$u#q17") -Wait -WindowStyle Hidden');
L.push("Start-Process $edge -ArgumentList @('--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run',");
L.push('  "--user-data-dir=$env:TEMP\\edge-shot-v35free",\'--window-size=1100,16000\',');
L.push('  "--screenshot=…\\reports\\edge-q18-answers.png","$u#q18-a") -Wait -WindowStyle Hidden');
L.push('```', '');
L.push('> `edge-q18-answers.png` 为 16000 高窗口截取后裁掉底部空白至 1100×11400；页面 hash 约定：`#all`（默认，两题）/ `#q17` / `#q18`；加 `-a` 直接进入「显示答案与解析」态（如 `#q18-a`、`#all-a`）。', '');

L.push('## 八、判断与下一步建议', '');
L.push('- **验证通过的结论**：简答题（14 分、54—68 图、多小问、含实验表/仪器图/流程图）可按同一块模型无损转题——无选项时不硬造 `options`，题面/参考答案/解析三段保序、逐张图原位显示；文本块与源段去图去标记后逐字一致；Q18 解析缺（3）这类**源内容缺口**用 `analysisGapNote` 显式提示且不臆补，可作为缺口登记范式。');
L.push('- **高图题代价**：122 张里 115 张是公式/方程式/符号片段，均未做转写，可读性依赖源低清切片；7 张图/表只做「据图面」粗描。若要做成可检索、可读屏题面，需另立**公式转写单**（LaTeX/MathML 或纯文本转写 + 人工复核），本小样不臆造公式文字。');
L.push('- **源缺陷集中在粘连、编号矛盾与缺解析**：Q17 题号/答案/解析标记粘连、图2 合在（2）的 205 图里、题干（2）仅①②而答案/解析有③、OCR「反应、Ⅱ」「客积」「己全部消耗」；Q18 标记粘连、263 实验表接在 d 选项后、题干「实验V」与图 274「实验 IV」编号冲突、**解析缺（3）**、答案（3）英文句点与缺标点、CoSO4 纯文本混排。建议按另单回填 `题库与真题` 勘误台账，本小样不代改源。');
L.push('- **下一步**：');
L.push('  1. 2024 化学 HB-016 已覆盖 Q1+Q19（10 图）、Q13+Q14（73 图）、Q17+Q18（122 图）共 8 题 205 图；按 D4 推荐 A，可继续铺 Q15/Q16（同卷剩余高图选择题）或先做**整卷 19 题 325 图合并装配**（需补 Q2—Q12 等）；');
L.push('  2. 把 `p209/question-sample/v1` 的 free-response 扩展字段（`options:null`、`answerKind`、`answerBlocks`、`analysisBlocks`、`analysisGapNote`）与选择题 `inline-options` 一并交 P-209 裁定是否入正式 schema；');
L.push('  3. 7 张「据图面」图（205/259—263/274）请学科负责人正式转写校核回填 alt；Q18 解析缺（3）待题库源修复（与 HB-016 Q19 解析缺(1)(4) 同单跟进）；');
L.push('  4. 公式转写仍建议先定规范（谁写、谁复核、置信度状态位），再逐张转写 115 张公式片段。', '');

fs.writeFileSync(path.join(DIR, 'README.md'), L.join('\n'), 'utf8');
console.log('README written', fs.statSync(path.join(DIR, 'README.md')).size);
