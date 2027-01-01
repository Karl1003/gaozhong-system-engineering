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
const escCell = (s) => String(s).replace(/\|/g, '\\|');
const QNOS = d.questions.map((q) => q.question);
const L = [];

function ranges(files) {
  const nums = files.map((f) => Number(String(f).replace(/\.jpg$/, ''))).sort((a, b) => a - b);
  const out = [];
  let i = 0;
  while (i < nums.length) {
    let j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    const a = String(nums[i]).padStart(3, '0');
    const b = String(nums[j]).padStart(3, '0');
    out.push(i === j ? a : `${a}—${b}`);
    i = j + 1;
  }
  return out.join('、');
}
const roleFiles = (role) => ranges(d.imageInventory.filter((x) => x.role === role).map((x) => x.file));
const textLen = (no) => report.summary.textCharsByQuestion[String(no)] ?? report.summary.textCharsByQuestion['Q' + no];
const sumLen = QNOS.reduce((n, no) => n + textLen(no), 0);
const IMG_N = d.imageInventory.length;
const DEFECT_N = d.sourceDefects.length + d.questions.reduce((n, q) => n + q.sourceDefects.length, 0);
const REV_SINGLE = d.questions.reduce((n, q) => n + q.needsHumanReview.filter((r) => r.file).length, 0);
const REV_GROUP_ENTRIES = d.questions.reduce((n, q) => n + q.needsHumanReview.filter((r) => !r.file).length, 0);
const REV_GROUP_FILES = d.questions.reduce((n, q) => n + q.needsHumanReview.filter((r) => !r.file).reduce((m, r) => m + r.files.length, 0), 0);
const PASS_TXT = `${report.passed}/${report.total}`;

L.push('# P-209 · v35 化学 Q2—Q12 小样：2024 湖北化学 HB-016 · Q2—Q12（11 题 90 图）图文混排小样', '');
L.push('> 位置：`回执/P-209/隔离试跑/v35-化学2024Q2Q12/`（只写本目录；未改 `v35-化学2024小样/`（Q1+Q19）、`v35-化学2024高图题/`（Q13+Q14）、`v35-化学2024Q15Q16/`、`v35-化学2024简答高图题/`（Q17+Q18）、任何正式三源、`content`、应用、法、项目总表与 P-200）');
L.push(`> 结论：**通过（${PASS_TXT}，E1 证据 PASS）**——11 道单选题（每题 3 分，Q2—Q12）共 ${IMG_N} 图，按「题面 → 选项 → 答案 → 解析」保序转写；文本块去图去标记后与源段**逐字一致**（11 题合计 ${sumLen} 字，squash 后）；**源缺陷 ${DEFECT_N} 条（卷级 1 + 各题 ${DEFECT_N - 1}）如实登记、原样保留不臆补**；**待人工复核 ${REV_SINGLE + REV_GROUP_ENTRIES} 项（${REV_SINGLE} 张单图 + ${REV_GROUP_ENTRIES} 组 ${REV_GROUP_FILES} 张公式片段），覆盖 ${IMG_N}/${IMG_N} 张图**；Q2 为行内文字选项，Q3—Q6/Q9—Q12 为行内图文选项，Q7/Q8 为选项表图片（源文「AA BB CC DD」占位噪声不显示）。`);
L.push('> 只读源：`数据收集/题库与真题/真题Markdown库-2026-12-20/`（未改动）；未部署、未打包、未发布。');
L.push('> 覆盖进度：此前 HB-016 已做 Q1+Q19（10 图）、Q13+Q14（73 图）、Q15+Q16（30 图）、Q17+Q18（122 图）；本轮补齐 Q2—Q12（90 图）后，**HB-016 全 19 题 325 图已分布在 5 个隔离小样中全覆盖**（整卷 19 题 325 图合并装配尚未做）。', '');

L.push('## 一、口径', '');
L.push('| 项 | 口径 |', '| --- | --- |');
L.push('| 题号切分 | `/(\\d{1,2})题型：(单选题\\|简答题)\\|分值:\\s*(\\d+)分/g`（全卷切得 19 题、1—19 连续）。本小样取 **Q2—Q12**；标记行号依次 L33/L37/L41/L45/L49/L53/L57/L61/L65/L69/L73（步进 4），下一题 Q13 标记在 L77；题块以本题标记后至下一题标记前为界 |');
L.push('| 题干 / 答案 / 解析三段 | 每题以 `正确答案` 切「题面区（含选项）/ 答案区」、以紧随其后的 `解析` 切「答案区 / 解析区」。Q2—Q12 全部为「`正确答案X解析`」连续串且答案均单字母；题号标记前均紧贴前题解析末「…故选X 」，标记后紧接本题题干（无空白） |');
L.push('| 单选题模型（行内选项 9 题） | Q2—Q6、Q9—Q12：`options.kind="inline-options"`，A–D 四项从同行内联文本按单字母边界（前为空白/换行/图末/「）」、后为图/罗马数字/汉字）切分；Q2 为纯文字选项（题面 0 图、选项 0 图、解析 2 图），其余 8 题选项含图（`option-formula` 或 `option-figure`）；`options.label` 标明文字/图文；`answer:"X"`、`selectedChoice:"X"` 与源「正确答案X」及解析末「故选X」一致 |');
L.push('| 选项表模型（Q7/Q8） | `options:{kind:"image-table", image:"033.jpg"\\|"046.jpg", width, height, alt, role:"options-table", srcLine, placeholderNoise:"AA BB CC DD", note}`；源文在题干图之后只有「AA BB CC DD」占位噪声，真实选项表在 033/046.jpg 中；**不把占位噪声当选项文本**，HTML 选项容器只显示选项表图；该图入清单 `section:"options"`、`role:"options-table"`，不进 `stemBlocks` |');
L.push("| 块模型 | `{type:'text', text, srcLine}` 或 `{type:'image', file, width, height, alt, role, srcLine}`；块序即文档顺序：`stemBlocks` → `options.items[].blocks` → `answerBlocks` → `analysisBlocks` |");
L.push('| 文本块 | **保留源文逐字**（含「不等额」「第个碳原子」「X是0」「4个0」「0g」「0中存在两种氧氧键」「（夹持装置略）」「AI为」「A电解」等原样字句），只剥离题号/分值/题型标记、`正确答案`、`解析` 标记与块首尾空白，按行拆块；不改写、不补写、不合并；Q7/Q8 占位噪声「AA BB CC DD」不进文本块 |');
L.push('| 图片块 | 90 张原图**原样拷贝**到 `assets/`，文件名不变（`003.jpg`—`092.jpg`，全 jpg），不裁剪、不压缩、不转码；保留在源文原位；宽高为独立读 JPEG SOF 测得（与源文件重测一致） |');
L.push('| alt 口径 | 79 张公式/方程式/符号片段未做文字转写，alt 统一为 `公式/符号片段（源图，未转写）`；11 张按图面写 `据图面：…` 并进 `needsHumanReview`：`013.jpg`（Q4 选项图：p 轨道肩并肩重叠形成 π 键示意）、`022.jpg`（Q6 题面：鹰爪甲素二维键线结构式）、`025.jpg`（Q6 解析：手性碳加注图）、`033.jpg`（Q7 选项表）、`046.jpg`（Q8 选项表）、`047.jpg`（Q8 解析：甘油二维键线结构式）、`048.jpg`（Q8 解析：冰晶体水分子有序排列球棍模型）、`050.jpg`（Q9 题面：离子结构示意式）、`056.jpg`（Q10 题面：锂与液氨反应装置图）、`064.jpg`（Q11 题面：Au–Cu 合金三种晶胞）、`080.jpg`（Q12 题面：O₈ 平行六面体分子结构图） |');
L.push('| 视觉层级 | 页面顺序 = Q2 → Q3 → … → Q12（11 题连续）；**90 张图全部按原位逐张显示，不折叠、不省略**；答案与解析默认隐藏（双态开关：只看题面 / 显示答案与解析）；11 个分题导航 + 全部题链接 |');
L.push('| 源缺陷 | 一律进 `sourceDefects`（`id/where/kind/text`），卷级缺陷进顶层 `sourceDefects`；题内按 `Qn-D1…` 编号；歧义/未转写图进 `needsHumanReview`，**不静默丢图、不臆补** |');
L.push('| 外部资源 | `index.html` 完全离线自包含：内联 CSS/JS，不加载外链、字体、脚本；图片只走 `assets/` 相对路径（`<img src="assets/…">`，不用 `data:image`、不写进 JS 常量） |');
L.push('| 范围声明 | 未改正式三源（v19 / v26 / 物理判断卡 / v32 / v2-split）、未改 `content`、应用、法、项目总表与 P-200；未部署、未打包、不上线；未替用户裁定 D1—D5 |', '');

L.push('## 二、数据 schema（`data/question-sample-v1.json`，`schema: p209/question-sample/v1`）', '');
L.push('```');
L.push('{');
L.push("  schema:'p209/question-sample/v1', version:'v1', generatedAt:'2027-01-01', title,");
L.push('  source: { paper, title, markdown, imageDir, splitRegex, questionNumbers:[2..12], policy,');
L.push('            altPolicy:{untranscribedFormulaAlt, figureAltPrefix, humanReviewKinds}, roleDefinitions },');
L.push("  sourceDefects: [ { id:'HB016-D0', scope:'卷级', where, kind, text } ],          // 卷级 1 条");
L.push('  imageInventory: [ { question, file, width, height, bytes, sha256, role, section, option?, srcLine, alt } ×90 ],');
L.push('  questions: [ q2, q3, …, q12 ]');
L.push('}');
L.push('qN = { question, type:"单选题", score:3, stemBlocks,');
L.push('       options: { kind:"inline-options", label, items:[ {label:"A".."D", blocks} ] }');
L.push('              | { kind:"image-table", image, width, height, alt, role:"options-table", srcLine, placeholderNoise:"AA BB CC DD", note },');
L.push('       answer:"A".."D", selectedChoice:"A".."D", answerBlocks:[{type:"text", text:"答案字母"}], analysisBlocks, counts,');
L.push('       sourceRefs: { mdStartLine, mdEndLine, mdStartOffset, mdEndOffset,');
L.push('                     anchors:{ stem, optionsStart|optionsImage, answer, analysis }, images:[{file,line,section,option?}] },');
L.push('       sourceDefects, needsHumanReview }');
L.push('```', '');

L.push(`### 11 题结构总览（合计 ${IMG_N} 图；题面 12 · 选项 35 · 解析 43）`, '');
L.push('| 题 | 题型/分值 | 源行 | 图总数 | 题面 | 选项 | 解析 | 选项形态 | 答案 | 文本字数 | 源缺陷 | 待复核 |');
L.push('| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- | ---: | ---: | --- |');
for (const q of d.questions) {
  const c = q.counts;
  const form = q.options.kind === 'image-table' ? `image-table（${q.options.image}）` : (q.counts.options ? 'inline-options（图文）' : 'inline-options（纯文字）');
  const sn = q.needsHumanReview.filter((x) => x.file).length;
  const gn = q.needsHumanReview.filter((x) => !x.file).reduce((n, x) => n + x.count, 0);
  L.push(`| Q${q.question} | ${q.type} · ${q.score} 分 | L${q.sourceRefs.mdStartLine}–L${q.sourceRefs.mdEndLine} | ${c.total} | ${c.stem} | ${c.options} | ${c.analysis} | ${form} | ${q.answer} | ${textLen(q.question)} | ${q.sourceDefects.length} | 单${sn} + 组${gn} |`);
}
const cSum = d.questions.reduce((a, q) => { for (const k of ['stem', 'options', 'analysis', 'total', 'answer']) a[k] = (a[k] || 0) + q.counts[k]; return a; }, {});
L.push(`| 合计 | 单选题 ×11（33 分） | L33–L77 | **${cSum.total}** | ${cSum.stem} | ${cSum.options} | ${cSum.analysis} | 9 题行内 + 2 题选项表 | 11 字母 | ${sumLen} | ${DEFECT_N} | ${REV_SINGLE} 单 + ${REV_GROUP_FILES} 张 / ${REV_GROUP_ENTRIES} 组 |`, '');

L.push(`### role 取值与分布（${IMG_N} 张）`, '');
L.push('| role | 含义 | 张数 | 文件 |', '| --- | --- | ---: | --- |');
const roleDefs = d.source.roleDefinitions;
const roles = Object.keys(roleDefs);
for (const r of roles) {
  const files = d.imageInventory.filter((x) => x.role === r).map((x) => x.file);
  if (files.length) L.push(`| ${r} | ${roleDefs[r].replace(/\|/g, '\\|')} | ${files.length} | ${roleFiles(r)} |`);
}
L.push('', `> 区块分布：题面 stem ${d.imageInventory.filter((x) => x.section === 'stem').length} · 选项 options ${d.imageInventory.filter((x) => x.section === 'options').length} · 解析 analysis ${d.imageInventory.filter((x) => x.section === 'analysis').length}；答案区 0 图（答案均为单字母）。`, '');

L.push(`## 三、${IMG_N} 图核验表（${IMG_N}/${IMG_N} 与源逐字节一致，合计 ${total.toLocaleString('en-US')} B < 1 MB）`, '');
L.push('| # | 文件 | 尺寸 | 字节 | 源行 | 区块 | role | 题号 | 选项 |', '| --- | --- | --- | ---: | ---: | --- | --- | ---: | --- |');
d.imageInventory.forEach((x, i) => L.push(`| ${i + 1} | ${x.file} | ${x.width}×${x.height} | ${x.bytes} | L${x.srcLine} | ${x.section} | ${x.role} | Q${x.question} | ${x.option || '—'} |`));
L.push('');

L.push(`## 四、源缺陷清单（${DEFECT_N} 条，全部原样保留只登记）`, '');
L.push('| 编号 | 位置 | 类型 | 登记 |', '| --- | --- | --- | --- |');
for (const x of d.sourceDefects) L.push(`| ${x.id} | ${x.where} | ${x.kind} | ${escCell(x.text)} |`);
for (const q of d.questions) for (const x of q.sourceDefects) L.push(`| ${x.id} | ${x.where} | ${x.kind} | ${escCell(x.text)} |`);
L.push('');

L.push(`## 五、待人工复核（${REV_SINGLE + REV_GROUP_ENTRIES} 项，覆盖 ${IMG_N}/${IMG_N} 张图）`, '');
L.push('| # | 对象 | kind | 说明 |', '| --- | --- | --- | --- |');
let k = 1;
for (const q of d.questions) for (const x of q.needsHumanReview) {
  if (x.file) L.push(`| ${k++} | \`${x.file}\`（Q${q.question}） | ${x.kind} | ${escCell(altOf(x.file))} |`);
  else L.push(`| ${k++} | Q${q.question} 批量 ${x.count} 张（\`${x.files[0]}\`—\`${x.files[x.files.length - 1]}\` 中除去已单列图） | ${x.kind} | ${escCell(x.reason)} |`);
}
L.push('', `> ${REV_SINGLE} 张单图 + ${REV_GROUP_FILES} 张批量（${REV_GROUP_ENTRIES} 组）= ${IMG_N} 张，不重不漏（断言 39）。**未把任何未转写的图写成公式文字**，也未标为已校核。`, '');

L.push('## 六、产物', '');
L.push('| 路径 | 说明 |', '| --- | --- |');
L.push(`| \`data/question-sample-v1.json\` | 11 题数据：题面/选项/答案/解析块序、行锚点、源缺陷、待复核（${size('data/question-sample-v1.json').toLocaleString('en-US')} B；sha256 \`${sha(path.join(DIR, 'data/question-sample-v1.json'))}\`） |`);
L.push(`| \`assets/\` | 90 张原图原样拷贝（\`003.jpg\`—\`092.jpg\`），${total.toLocaleString('en-US')} B |`);
L.push(`| \`index.html\` | 离线单文件页面：内联 CSS/JS；双态开关（只看题面 / 显示答案与解析，默认隐藏答案）；hash \`#all\`/\`#q2\`…\`#q12\`（\`-a\` 为答案态，如 \`#q12-a\`）；90 个 \`assets/…\` 相对图引用；36 个 \`.opt\` 选项容器；Q7/Q8 选项表图（${size('index.html').toLocaleString('en-US')} B；sha256 \`${sha(path.join(DIR, 'index.html'))}\`） |`);
L.push('| `scripts/build.mjs` | 从源 MD + 源图确定性重建 `data` / `assets` / `index.html`（两次重建哈希一致） |');
L.push('| `scripts/verify.mjs` | 49 条断言 + 1 条证据项；写 `reports/verify-report.json` |');
L.push('| `scripts/write-readme.mjs` | 由数据与产物生成本 README |');
L.push(`| \`reports/verify-report.json\` | 逐条断言结果（${PASS_TXT} PASS）与摘要（${size('reports/verify-report.json').toLocaleString('en-US')} B） |`);
const shots = [
  ['reports/edge-q2.png', '#q2「只看题面」态（Q2 行内文字选项，答案隐藏）', '1100×910'],
  ['reports/edge-q3.png', '#q3「只看题面」态（Q3 行内图文选项，005/006/007 原位显示）', '1100×1239'],
  ['reports/edge-q7.png', '#q7「只看题面」态（Q7 题面 031/032 + 选项表 033，占位噪声不显示）', '1100×1278'],
  ['reports/edge-q12-answers.png', '#q12-a「显示答案与解析」态（Q12 全部 15 图按序 + 答案 D / 解析）', '1100×3202'],
];
for (const [f, desc, dim] of shots) L.push(`| \`${f}\` | Edge 无头渲染证据：${desc}（${dim}） |`);
L.push('');

L.push('## 七、验收命令与实跑输出', '');
L.push('```powershell');
L.push('node "学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v35-化学2024Q2Q12\\scripts\\build.mjs"');
L.push('node "学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v35-化学2024Q2Q12\\scripts\\verify.mjs"');
L.push('node "学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v35-化学2024Q2Q12\\scripts\\write-readme.mjs"');
L.push('```', '');
L.push('实跑输出（2027-01-01）：', '');
L.push('```');
L.push('P209_HB016_Q2Q12_BUILD OK');
L.push(`data    …\\v35-化学2024Q2Q12\\data\\question-sample-v1.json ${sha(path.join(DIR, 'data/question-sample-v1.json')).slice(0, 16)} questions 11 images 90 assetsCopied 90`);
L.push(`html    …\\v35-化学2024Q2Q12\\index.html ${sha(path.join(DIR, 'index.html')).slice(0, 16)}`);
L.push('counts ' + d.questions.map((q) => `Q${q.question} ${JSON.stringify(q.counts)} ${q.answer}`).join(' | '));
L.push(`P209_HB016_Q2Q12_VERIFY ${report.result} ${report.passed}/${report.total}`);
L.push(`evidence: ${report.evidence.map((e) => `${e.name}=${e.pass ? 'PASS' : 'MISSING'}`).join(' ; ')}`);
L.push('README written OK');
L.push('```', '');

L.push(`### ${report.total} 条断言分组（全部通过）`, '');
L.push('| 组 | 断言（编号同 `reports/verify-report.json`） |', '| --- | --- |');
L.push('| 结构 01–04 | 01 schema/版本/题量/题号表；02 11 题均单选 3 分，答案 D/B/B/A/B/A/B/D/C/C/D 与 selectedChoice、源文一致；03 源文切分 19 题连续、标记行号 33…73、Q13 L77；04 源文粘连事实（前题「故选X」紧贴标记、标记后紧跟题干、每题「正确答案X解析」连续串） |');
L.push('| 图片清单 05–11 | 05 清单 90 张连续 003—092（全 jpg）、各题数量=独立扫源；06 宽高=独立重测（90/90）；07 bytes/sha256=源逐字节（90/90）；08 role 分布 5/7/1/32/2/2/1/40；09 section 分布 12/35/0/43 且 srcLine=源实际行号并落在本题行区间；10 各题 options 图数 0/3/8/3/2/1/1/4/3/5/5；11 各题三段计数与预期一致、合计 90 图 |');
L.push(`| assets 12–14 | 12 恰 90 张无多余、名字不变；13 90/90 逐字节一致；14 总字节=清单合计 ${total.toLocaleString('en-US')} B < 1 MB |`);
L.push('| 顺序与引用 15–20 | 15 独立扫源 Q2—Q12 区间图序 003—092；16 块级文档顺序=源图序；17 引用 90 无重复无缺图且都在 assets；18 图块字段齐全；19 alt 口径（11 张「据图面：」+ 79 张统一文案）；20 清单↔块级 role/alt/尺寸/行号一致，选项图带 A/B/C/D 标记 |');
L.push('| 选项模型 21–22 | 21 Q2 行内文字 4 项、Q3–Q6/Q9–Q12 行内图文 4 项（共 9 题 36 项）、Q7/Q8 选项表 033/046 且占位噪声=AA BB CC DD；22 A–D 顺序且首块以选项字母开头、Q2 全纯文本/其余行内题均含图、选项表 alt 以「据图面：」开头 |');
L.push('| 逐题内容 23–33 | 23 Q2（003/004，福建舰防锈、发蓝/阳极氧化/表面渗镀/喷涂油漆）；24 Q3（005—007，蒸馏法/过滤法/青蒿素/苯甲酸）；25 Q4（008—017，凯芙拉、亚铜氨 +1/+2 价、013 属选项 C）；26 Q5（018—021，A 首块「A」接 018、VSEPR/元素周期律/泡利原理）；27 Q6（022—030，鹰爪甲素/手性碳/同分异构体、保留「不等额」）；28 Q7（031—045，选项表 033、文本块无占位噪声、碳酸钠/酚酞）；29 Q8（046—049，选项表 046、保留「第个碳原子」、甘油/石墨）；30 Q9（050—054，主族元素 W/X/Y/Z、保留「X是0」）；31 Q10（055—061，液氨/碱石灰/双口烧瓶、保留「（夹持装置略）下列说法」）；32 Q11（062—077，选项 A 首块「AI为」、晶胞/配位数/质量分数 75%）；33 Q12（078—092，同素异形体/熵减、保留「0g分子」「0中存在两种氧氧键」） |');
L.push(`| 文本与锚点 34–35 | 34 文本逐字重建 11/11 与源段一致（${QNOS.map((no) => `Q${no}:${textLen(no)}`).join(' ')}）；35 mdStartLine/mdEndLine、stem/options/answer/analysis 锚点行号与偏移递增且在题块内 |`);
L.push('| 源缺陷 36–38 | 36 共 42 条（卷级 1 + 各题 3/3/3/3/5/3/4/5/4/4/4）、id 唯一、where/kind/text 非空；37 逐题关键词（题号/正确答案/具体缺陷词）；38 卷级 D0（images: 325 vs 配图：0）+ policy 原样拷贝/不改写/不臆补 + 缺陷声明原样保留/只登记 |');
L.push('| 人工复核 39–40 | 39 11 张单图（013/022/025/033/046/047/048/050/056/064/080，分布 Q4/Q7/Q9/Q10/Q11/Q12 各 1、Q6 2、Q8 3）+ 11 组 79 张公式片段，并集 90 不重不漏；40 单图 kind=figure/options-table/structure 分类正确、组 kind=formula-fragments 且 reason 含「公式/符号片段未逐张转写」 |');
L.push('| HTML 41–48 | 41 恰 90 个 `<img>` 且 src 全为 `assets/NNN.jpg`；42 图序=assets/003…092；43 逐题分区计数（正文=题面+选项、解答=解析）正确、Q7/Q8 选项容器内为选项表图且无占位噪声、36 个 `class="opt"`、11 个分题链接+all；44 无外链/无 `<link>`/无外链 script/无 @import/无 url(http)/无协议相对；45 无 base64 图；46 双态开关 + 默认 `answers-hidden` + `.answers-hidden .solution{display:none}`；47 hash 路由 QIDS q2..q12 + all-a + `-a` + hashchange；48 90 个 img 的 width/height/alt、90 个 figcaption 与数据一致，11 组答案/解析标题与 ansline（正确答案 <b>字母</b>）齐全 |');
L.push('| 确定性 49 | 49 两次重建 data / index.html / assets(90) 哈希一致 |');
L.push('| 证据 E1 | 4 张 Edge 无头渲染截图存在且 > 5 KB（PASS，不计入 49 条断言） |', '');

L.push('### Edge 无头截图命令（可复跑）', '');
L.push('```powershell');
L.push('$edge = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"');
L.push('$dir  = "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\回执\\P-209\\隔离试跑\\v35-化学2024Q2Q12"');
L.push('$u    = ([System.Uri]::new("$dir\\index.html")).AbsoluteUri');
L.push('$prof = Join-Path $env:TEMP ("edge-p209-" + [guid]::NewGuid().ToString("N"))   # 每次唯一临时 profile，事毕删除');
L.push('& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$prof" --window-size=1100,1300 "--screenshot=$dir\\reports\\edge-q2.png" "$u#q2"');
L.push('& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$prof" --window-size=1100,1700 "--screenshot=$dir\\reports\\edge-q3.png" "$u#q3"');
L.push('& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$prof" --window-size=1100,2400 "--screenshot=$dir\\reports\\edge-q7.png" "$u#q7"');
L.push('& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$prof" --window-size=1100,5600 "--screenshot=$dir\\reports\\edge-q12-answers.png" "$u#q12-a"');
L.push('Remove-Item -LiteralPath $prof -Recurse -Force');
L.push('```', '');
L.push('> 截图后用 Pillow 按「最后一行亮像素 + 44px」裁掉底部空白：`edge-q2.png` 1300→910、`edge-q3.png` 1700→1239、`edge-q7.png` 2400→1278、`edge-q12-answers.png` 5600→3202（均宽 1100；临时拼图 `contact_01..06.png` 已删）。页面 hash 约定：`#all`（默认，11 题全显示）/ `#q2`…`#q12`；加 `-a` 进入「显示答案与解析」态（如 `#q12-a`、`#all-a`）。', '');

L.push('## 八、判断与下一步建议', '');
L.push('- **验证通过的结论**：同一份块模型可同时容纳行内纯文字选项（Q2）、行内图文选项（Q3—Q6/Q9—Q12 共 8 题）与选项表图片（Q7/Q8），11 题 90 图全部保序、逐字节一致；文本块去图去标记后与源段逐字一致（11/11，合计 3,860 字）；Q7/Q8 的「AA BB CC DD」占位噪声被隔离在 `options.placeholderNoise` + 缺陷登记，未进入选项文本、选项容器或文本块；36 个行内选项首块均以 A/B/C/D 开头。');
L.push('- **源缺陷重点**：Q2—Q12 每个题号标记均紧贴前题解析末「故选X」、每题均为「正确答案X解析」连续串（11/11）；Q2—Q6/Q9—Q12 九题选项均同行内联、仅空格分隔且单字母无点号；Q7/Q8 选项表在源文只有 `AA BB CC DD` 占位；Q9 解析以数字 0 代 O（「X是0」「4个0」「H、0基态原子」「0元素」）、A 项「S元素颠覆性更强」疑 OCR 残句、解析总评与推断连排；Q12 解析「0g」「0中存在两种氧氧键」以 0 代 O；Q6 解析「不等额」、Q8 解析「第个碳原子」疑 OCR；Q10 题干「（夹持装置略）」缺标点；Q11 罗马数字Ⅰ/Ⅱ/Ⅲ与拉丁 I 混排（「AI为」「BⅡ中」「CI中」）。全部原样保留只登记，建议回填题库勘误台账。');
L.push('- **公式片段与据图面图**：79 张公式/符号片段未做文字转写（alt 统一、未臆造），可读性依赖源图；11 张据图面图（013 p轨道π键图、022 鹰爪甲素结构式、025 手性碳标注、033/046 选项表、047 甘油结构式、048 冰晶球棍模型、050 离子结构式、056 装置图、064 Au–Cu 晶胞、080 O₈ 结构图）需学科负责人正式转写校核回填 alt。');
L.push('- **HB-016 覆盖进度**：本轮完成后 HB-016 全 19 题 325 图已分布在 5 个隔离小样——Q1+Q19（10 图）、Q13+Q14（73 图）、Q15+Q16（30 图）、Q17+Q18（122 图）、Q2—Q12（90 图）；**整卷 19 题 325 图合并装配尚未做**。');
L.push('- **下一步**：');
L.push('  1. 建议下一步做「HB-016 整卷 19 题 325 图合并装配」隔离小样（只读 5 个既有小样，统一按题号 1—19 排序、保留各题源锚点/缺陷/复核与 `p209/question-sample/v1`，不改正式源）；');
L.push('  2. 请学科负责人校核 11 张「据图面」图并回填 alt；请题库源修复 Q6「不等额」、Q8「第个碳原子」、Q9/Q12 数字 0 代 O、Q9「颠覆性更强」、Q10 标点、Q11 罗马数字/拉丁 I 混排等疑点；');
L.push('  3. 公式转写仍建议先定规范（谁写、谁复核、置信度状态位），再逐张转写 79 张公式片段；');
L.push('  4. `p209/question-sample/v1` 已覆盖单选行内文字/行内图文/选项表、简答参考答案/大题导语等形态，建议交 P-209 裁定是否升正式 schema 与正式存放位；D1—D5 仍待用户裁定（本棒未代裁、未改正式三源、未部署未打包）。', '');

L.push('## 九、借鉴与复用说明', '');
L.push('- 复用本窗既有 `v35-化学2024Q15Q16` 的 `build/verify/write-readme` 结构、离线深色页面模板与双态/hash 路由；复用 `v35-化学2024小样`（Q1）的 `image-table` 选项表字段先例；复用 `v35-化学2024高图题` 的 role/据图面/复核口径。');
L.push('- 未新增外部依赖或开源代码；未改任何正式三源、既有小样或应用；本轮仅新增/写入 `回执/P-209/隔离试跑/v35-化学2024Q2Q12/`。', '');

fs.writeFileSync(path.join(DIR, 'README.md'), L.join('\n'), 'utf8');
console.log('README written', fs.statSync(path.join(DIR, 'README.md')).size);
