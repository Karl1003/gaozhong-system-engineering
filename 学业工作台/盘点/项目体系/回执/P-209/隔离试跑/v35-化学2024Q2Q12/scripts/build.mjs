import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE = path.resolve(HERE, '..');
const REPO = path.resolve(HERE, ...Array(8).fill('..'));

const SRC_MD_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-016_2024-湖北高考-湖北卷-化学-网页正文.md';
const SRC_IMG_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-016/ext';
const SRC_MD = path.join(REPO, SRC_MD_REL);
const SRC_IMG_DIR = path.join(REPO, SRC_IMG_REL);
const OUT_DATA = path.join(SAMPLE, 'data/question-sample-v1.json');
const OUT_ASSETS = path.join(SAMPLE, 'assets');
const OUT_HTML = path.join(SAMPLE, 'index.html');
const GEN_DATE = '2027-01-01';

if (!fs.existsSync(SRC_MD)) throw new Error('source md missing: ' + SRC_MD);
if (!fs.existsSync(SRC_IMG_DIR)) throw new Error('source img dir missing: ' + SRC_IMG_DIR);

const SPLIT = /(\d{1,2})题型：(单选题|简答题)\|分值:\s*(\d+)分/g;
const IMG_TOKEN = /!\[图\]\(([^)]+)\)/g;
const FORMULA_ALT = '公式/符号片段（源图，未转写）';

const IMG_META = {
  '013.jpg': {
    role: 'option-figure', review: 'figure',
    alt: '据图面：p 轨道“肩并肩”重叠形成 π 键的示意图（两组 p 轨道接近并重叠，最后形成环状电子云）；未逐图转写',
  },
  '022.jpg': {
    role: 'stem-figure', review: 'figure',
    alt: '据图面：鹰爪甲素的二维键线结构式（含六元环与五元环稠合骨架、过氧桥 —O—O—、环外双键侧链及 —OH 羟基，图上方另标 HO—）；未逐原子转写',
  },
  '025.jpg': {
    role: 'analysis-figure', review: 'figure',
    alt: '据图面：鹰爪甲素结构式加注图（在骨架的 5 个碳位点上标有黑色圆点，用以标示手性碳）；未逐原子转写',
  },
  '033.jpg': {
    role: 'options-table', review: 'options-table',
    alt: '据图面：Q7 选项表（列：溶液、现象、化学方程式；A Na₂S 产生淡黄色沉淀；B FeCl₃ 溶液由棕黄色变浅绿色；C CuCl₂ 溶液褪色、产生白色沉淀；D Na₂CO₃（含酚酞）溶液由红色变无色）；表中化学方程式未逐符号转写核对',
  },
  '046.jpg': {
    role: 'options-table', review: 'options-table',
    alt: '据图面：Q8 选项表（列：事实、解释；A 甘油是黏稠液体——甘油分子间的氢键较强；B 王水溶解铂——浓盐酸增强了浓硝酸的氧化性；C 冰的密度小于干冰——冰晶体中水分子的空间利用率相对较低；D 石墨能导电——未杂化的 p 轨道重叠使电子可在整个碳原子平面内运动）',
  },
  '047.jpg': {
    role: 'analysis-structure', review: 'structure',
    alt: '据图面：甘油的二维键线结构式（HO—CH₂—CH(OH)—CH₂—OH，三碳链两端与中间各带一个羟基）；未逐原子转写',
  },
  '048.jpg': {
    role: 'analysis-figure', review: 'figure',
    alt: '据图面：冰晶体中水分子有序排列的球棍模型图（多个水分子以氢键相连成立体网状结构，空隙较大）；未逐原子转写',
  },
  '050.jpg': {
    role: 'stem-figure', review: 'figure',
    alt: '据图面：离子结构示意式 Z⁺[X—Y—X—W]⁻（中心 Y 的上下各以双键连接一个 X，右侧 X 连 W；方括号左上标 Z⁺、右上标 −）；未代入元素',
  },
  '056.jpg': {
    role: 'stem-figure', review: 'figure',
    alt: '据图面：锂与液氨反应实验装置图（分液漏斗盛浓氨水，滴入碱石灰；经干燥管进入干冰-丙酮冷却体系（−77℃）中的双口烧瓶，瓶内有锂片；末端接干燥管）；未逐部件转写',
  },
  '064.jpg': {
    role: 'stem-figure', review: 'figure',
    alt: '据图面：Au–Cu 合金的三种晶胞结构图（I/II/III；图例：实心球 Au、空心球 Cu；I 为立方体顶点与体心，II 为顶点与面心，III 为顶点与内部/面心组合）；未逐个原子计数',
  },
  '080.jpg': {
    role: 'stem-figure', review: 'figure',
    alt: '据图面：O₈ 分子的平行六面体结构示意图（8 个 O 原子位于平行六面体顶点，以实线和虚线表示两种氧氧键）；未逐键转写',
  },
};

const SECTION_DEFAULT_ROLE = { stem: 'stem-formula', options: 'option-formula', answer: 'answer-formula', analysis: 'analysis-formula' };
const ROLE_DEFS = {
  'stem-figure': '题面：图/表/装置图/结构图（据图面描述）',
  'stem-formula': '题面：公式/符号片段（源图，未转写）',
  'option-figure': '选项：示意图/结构图（据图面描述）',
  'option-formula': '选项：公式/符号片段（源图，未转写）',
  'options-table': '选项：选项表图片（据图面描述）',
  'analysis-figure': '解析：图/模型/标注图（据图面描述）',
  'analysis-structure': '解析：二维结构式（据图面描述）',
  'analysis-formula': '解析：公式/符号片段（源图，未转写）',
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

const md = fs.readFileSync(SRC_MD, 'utf8');

function lineOf(absIndex) {
  let n = 1;
  for (let i = 0; i < absIndex && i < md.length; i++) if (md.charCodeAt(i) === 10) n++;
  return n;
}

const marks = [...md.matchAll(SPLIT)].map((m) => ({ no: Number(m[1]), type: m[2], score: Number(m[3]), start: m.index, end: m.index + m[0].length }));
const blocks = marks.map((m, i) => ({ ...m, blockStart: m.end, blockEnd: i + 1 < marks.length ? marks[i + 1].start : md.length }));

const WANT = Array.from({ length: 11 }, (_, i) => i + 2);
const inventory = [];

function splitParas(raw, absBase) {
  const out = [];
  const re = /\r?\n[ \t]*\r?\n/g;
  let last = 0;
  const push = (a, b) => {
    const chunk = raw.slice(a, b);
    const trimmed = chunk.replace(/^\s+|\s+$/g, '');
    if (!trimmed) return;
    const lead = chunk.length - chunk.replace(/^\s+/, '').length;
    out.push({ text: trimmed, abs: absBase + a + lead });
  };
  let m;
  while ((m = re.exec(raw)) !== null) { push(last, m.index); last = m.index + m[0].length; }
  push(last, raw.length);
  return out;
}

function tokenize(para, questionNo, section, optionLabel) {
  const out = [];
  const emitText = (seg, absStart) => {
    const parts = seg.split(/(\r?\n)/);
    let off = absStart;
    for (let i = 0; i < parts.length; i += 2) {
      const ln = parts[i];
      const sep = parts[i + 1] || '';
      const t = ln.replace(/^[ \t]+|[ \t]+$/g, '');
      if (t) {
        const lead = ln.length - ln.replace(/^[ \t]+/, '').length;
        out.push({ type: 'text', text: t, srcLine: lineOf(off + lead) });
      }
      off += ln.length + sep.length;
    }
  };
  let last = 0;
  let m;
  IMG_TOKEN.lastIndex = 0;
  while ((m = IMG_TOKEN.exec(para.text)) !== null) {
    emitText(para.text.slice(last, m.index), para.abs + last);
    const file = path.basename(m[1]);
    const buf = fs.readFileSync(path.join(SRC_IMG_DIR, file));
    const sz = imageSize(buf, file);
    const meta = IMG_META[file] || { role: SECTION_DEFAULT_ROLE[section], alt: FORMULA_ALT };
    const block = { type: 'image', file, width: sz.width, height: sz.height, alt: meta.alt, role: meta.role, srcLine: lineOf(para.abs + m.index) };
    out.push(block);
    inventory.push({
      question: questionNo,
      file,
      width: sz.width,
      height: sz.height,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex'),
      role: meta.role,
      section,
      ...(optionLabel ? { option: optionLabel } : {}),
      srcLine: block.srcLine,
      alt: meta.alt,
    });
    last = m.index + m[0].length;
  }
  emitText(para.text.slice(last), para.abs + last);
  return out;
}

function tokenizeRegion(raw, absBase, questionNo, section, optionLabel) {
  return splitParas(raw, absBase).flatMap((p) => tokenize(p, questionNo, section, optionLabel));
}

function parseQuestion(no) {
  const blk = blocks.find((b) => b.no === no);
  if (!blk) throw new Error('question not found: ' + no);
  const raw = md.slice(blk.blockStart, blk.blockEnd);
  const base = blk.blockStart;
  const ansAt = raw.indexOf('正确答案');
  const anaAt = raw.indexOf('解析', ansAt + 4);
  if (ansAt < 0 || anaAt < 0) throw new Error('markers not found Q' + no);
  const stemRaw = raw.slice(0, ansAt);
  const ansRaw = raw.slice(ansAt + 4, anaAt);
  const anaRaw = raw.slice(anaAt + 2);
  return {
    blk, raw, stemRaw, ansRaw, anaRaw,
    stemAbs: base,
    ansAbs: base + ansAt + 4,
    anaAbs: base + anaAt + 2,
    ansMarkAbs: base + ansAt,
    anaMarkAbs: base + anaAt,
  };
}

function defectId(no, i) { return `Q${no}-D${i}`; }

function reviewEntries(no, refImages) {
  const allFiles = refImages.map((x) => x.file);
  const special = allFiles.filter((f) => IMG_META[f] && IMG_META[f].review);
  const singles = special.map((f) => ({
    file: f,
    kind: IMG_META[f].review,
    reason: IMG_META[f].review === 'options-table'
      ? '选项表：alt 为「据图面」描述，未逐格逐式转写核对，需人工复核。'
      : IMG_META[f].review === 'structure'
        ? '二维结构式：alt 为「据图面」描述，未逐原子转写，需人工复核。'
        : '图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。',
  }));
  const groupFiles = allFiles.filter((f) => !(IMG_META[f] && IMG_META[f].review));
  const group = groupFiles.length ? [{
    file: null,
    files: groupFiles,
    count: groupFiles.length,
    kind: 'formula-fragments',
    reason: `公式/符号片段未逐张转写：本题 ${groupFiles.length} 张公式/方程式/符号片段未做文字转写，alt 统一为「${FORMULA_ALT}」，未逐张目视核对。`,
  }] : [];
  return [...singles, ...group];
}

const LABELS = ['A', 'B', 'C', 'D'];
function findOptionStarts(stemRaw) {
  const masked = stemRaw.replace(/!\[图\]\([^)]+\)/g, (m0) => '\u0001'.repeat(m0.length));
  const starts = [];
  let from = 0;
  for (const L of LABELS) {
    let found = -1;
    for (let i = from; i < masked.length; i++) {
      if (masked[i] !== L) continue;
      const prev = i === 0 ? ' ' : masked[i - 1];
      const next = i + 1 < masked.length ? masked[i + 1] : '';
      const okPrev = prev === ' ' || prev === '\n' || prev === '\r' || prev === '\u0001' || prev === '）';
      const okNext = next === '\u0001' || next === 'I' || next === 'Ⅱ' || /[\u4e00-\u9fff]/.test(next);
      if (okPrev && okNext) { found = i; break; }
    }
    if (found < 0) throw new Error('option label not found: ' + L);
    if (starts.length && found <= starts[starts.length - 1]) throw new Error('option label out of order: ' + L);
    starts.push(found);
    from = found + 1;
  }
  return starts;
}

const DEFECTS = {
  2: [
    { where: '题号边界', kind: 'boundary-glue', text: '「2题型：单选题|分值: 3分」紧贴 Q1 解析末「…正确故选C 」之后，且标记后紧接题干「2024年5月8日…」（L33）；已按切分正则剥离题号标记，未改文字。' },
    { where: '答案/解析标记', kind: 'marker-glue', text: '「…的是（ ）A发蓝处理…D喷涂油漆正确答案D解析本题结合时事…」中「正确答案」「D」「解析」与选项 D、解析正文连续无分隔（L33）；解析末「…错误故选D」后又紧贴下一题标记；已按标记剥离。' },
    { where: '选项区', kind: 'inline-options', text: '选项 A–D 同行内联：「…（ ）A发蓝处理 B阳极氧化 C表面渗镀 D喷涂油漆」——选项号只有单字母（无「A.」「A、」），选项间仅以空格分隔（L33）；按行内选项拆四项，文字逐字保留。' },
  ],
  3: [
    { where: '题号边界', kind: 'boundary-glue', text: '「3题型：单选题|分值: 3分」紧贴 Q2 解析末「…错误故选D 」之后，标记后紧接「关于物质的分离、提纯…」（L37）；已剥离题号标记，未改文字。' },
    { where: '答案/解析标记', kind: 'marker-glue', text: '「…D重结晶法提纯含有少量食盐和泥沙的苯甲酸正确答案B解析本题考查了物质分离提纯的方法…」中「正确答案」「B」「解析」与选项 D、解析正文连续无分隔（L37）；已按标记剥离。' },
    { where: '选项区', kind: 'inline-options', text: '选项 A–D 同行内联且含图：A「蒸馏法分离![005]和![006]」、B「过滤法分离苯酚和![007]溶液」、C/D 纯文字，选项间仅以空格分隔、选项号只有单字母（L37）；按行内图文选项拆四项。' },
  ],
  4: [
    { where: '题号边界', kind: 'boundary-glue', text: '「4题型：单选题|分值: 3分」紧贴 Q3 解析末「…正确故选B 」之后，标记后紧接「化学用语可以表达化学过程…」（L41）；已剥离题号标记，未改文字。' },
    { where: '答案/解析标记', kind: 'marker-glue', text: '「…D制备芳纶纤维凯芙拉：![014]![015]正确答案B解析本题考查了化学用语的使用…」中「正确答案」「B」「解析」紧贴选项 D 末图与解析正文（L41）；已按标记剥离。' },
    { where: '选项区', kind: 'inline-options', text: '选项 A–D 同行内联且每项含图：A 含 008/009、B 含 010/011、C 含 012/013、D 含 014/015，选项间仅以空格分隔（L41）；按行内图文选项拆四项。' },
  ],
  5: [
    { where: '题号边界', kind: 'boundary-glue', text: '「5题型：单选题|分值: 3分」紧贴 Q4 解析末「…正确故选B 」之后，标记后紧接「基本概念和理论是化学思维的基石…」（L45）；已剥离题号标记，未改文字。' },
    { where: '答案/解析标记', kind: 'marker-glue', text: '「…D![020]杂化轨道由1个s轨道和3个p轨道混杂而成正确答案A解析本题考查了元素、原子和分子的相关理论…」中「正确答案」「A」「解析」连续无分隔（L45）；已按标记剥离。' },
    { where: '选项区', kind: 'inline-options', text: '选项 A–D 同行内联且含图：A 以图 ![018] 开头含 ![019]、D 含 ![020]，B/C 为纯文字，选项间仅以空格分隔（L45）；按行内图文选项拆四项。' },
  ],
  6: [
    { where: '题号边界', kind: 'boundary-glue', text: '「6题型：单选题|分值: 3分」紧贴 Q5 解析末「…正确故选A 」之后，标记后紧接「鹰爪甲素（如图）…」（L49）；已剥离题号标记，未改文字。' },
    { where: '答案/解析标记', kind: 'marker-glue', text: '「…D红外光谱中出现了![024]以上的吸收峰正确答案B解析本题考查了陌生有机化合物的结构和性质…」中「正确答案」「B」「解析」连续无分隔（L49）；已按标记剥离。' },
    { where: '选项区', kind: 'inline-options', text: '选项 A–D 同行内联且含图：B 含 ![023]、D 含 ![024]，选项间仅以空格分隔（L49）；按行内图文选项拆四项。' },
    { where: '题干/解析配图位置', kind: 'figure-position', text: '题干「…下列说法错误的是（ ）」后紧跟图 ![022]（鹰爪甲素结构式）且与选项 A 无分隔；解析 A 段末「…正确」后又紧跟图 ![025]（手性碳标注图）并带行尾空格（L49–L50）；按源顺序保留。' },
    { where: '解析 C', kind: 'suspect-ocr-residue', text: '解析 C「…与鹰爪甲素中氢原子数不等额」中「不等额」疑为「不相等」或「不等」之误（L52）；源文如此，原样保留，待人工复核。' },
  ],
  7: [
    { where: '题号边界', kind: 'boundary-glue', text: '「7题型：单选题|分值: 3分」紧贴 Q6 解析末「…正确故选B 」之后，标记后紧接「过量![031]与以下![032]的溶液反应…」（L53）；已剥离题号标记，未改文字。' },
    { where: '答案/解析标记', kind: 'marker-glue', text: '「…AA BB CCDD正确答案A解析本题考查了化学方程式书写…」中「正确答案」「A」「解析」紧贴选项占位噪声与解析正文（L53）；已按标记剥离。' },
    { where: '选项区', kind: 'placeholder-noise', text: '选项不是文本：源文在题干图 ![033] 之后只有「AA BB CC DD」占位（L53），真实选项表在 033.jpg 中；本小样按图显示选项表，不把「AA BB CC DD」当选项文本。' },
  ],
  8: [
    { where: '题号边界', kind: 'boundary-glue', text: '「8题型：单选题|分值: 3分」紧贴 Q7 解析末「…正确故选A 」之后，标记后紧接「结构决定性质，性质决定用途…」（L57）；已剥离题号标记，未改文字。' },
    { where: '答案/解析标记', kind: 'marker-glue', text: '「…DD正确答案B解析本题考查了化学物质结构与性质的对应关系…」中「正确答案」「B」「解析」紧贴选项占位噪声与解析正文（L57）；已按标记剥离。' },
    { where: '选项区', kind: 'placeholder-noise', text: '选项不是文本：源文在题干图 ![046] 之后只有「AA BB CC DD」占位（L57），真实选项表在 046.jpg 中；本小样按图显示选项表，不把「AA BB CC DD」当选项文本。' },
    { where: '解析 D', kind: 'suspect-ocr-residue', text: '解析 D「…在石墨的二维结构平面内，第个碳原子以C-C键与相邻的3个碳原子结合」中「第个碳原子」疑脱「一」字（L60）；源文如此，原样保留，待人工复核。' },
  ],
  9: [
    { where: '题号边界', kind: 'boundary-glue', text: '「9题型：单选题|分值: 3分」紧贴 Q8 解析末「…正确故选B 」之后，标记后紧接「主族元素W、X、Y、Z原子序数依次增大…」（L61）；已剥离题号标记，未改文字。' },
    { where: '答案/解析标记', kind: 'marker-glue', text: '「…D氧化物溶于水所得溶液的![054]正确答案D解析本题考查了元素推断…」中「正确答案」「D」「解析」紧贴选项 D 末图与解析正文（L61）；已按标记剥离。' },
    { where: '选项区', kind: 'inline-options', text: '选项 A–D 同行内联且每项末尾含图：A 含 ![051]、B 含 ![052]、C 含 ![053]、D 含 ![054]，选项间仅以空格分隔（L61）；按行内图文选项拆四项。' },
    { where: '解析首段', kind: 'paragraph-merged', text: '解析首段「本题考查了元素推断，及相应化合物的性质主族元素W、X、Y、Z…」中「性质」后缺标点，总评句与元素推断过程连排（L61）；原样保留。' },
    { where: '解析 A–D', kind: 'suspect-ocr-residue', text: '解析中「所以Y是S，X是0」「4个0一共呈-8价」「H、0基态原子未成对电子数」「0元素」以数字 0 代 O，且 A 项「S元素颠覆性更强」疑为 OCR 残句（L61–L64）；源文如此，原样保留，待人工复核。' },
  ],
  10: [
    { where: '题号边界', kind: 'boundary-glue', text: '「10题型：单选题|分值: 3分」紧贴 Q9 解析末「…正确故选D 」之后，标记后紧接「碱金属的液氨溶液…」（L65）；已剥离题号标记，未改文字。' },
    { where: '答案/解析标记', kind: 'marker-glue', text: '「…D双口烧瓶中发生的变化是![059]正确答案C解析本题考查了实验装置设计及制备过程分析…」中「正确答案」「C」「解析」紧贴选项 D 末图与解析正文（L65）；已按标记剥离。' },
    { where: '题干', kind: 'sentence-punctuation-missing', text: '题干「…锂与液氨反应的装置如图（夹持装置略）下列说法错误的是（ ）」中「（夹持装置略）」后缺标点（L65）；原样保留。' },
    { where: '选项区', kind: 'inline-options', text: '选项 A–D 同行内联且含图：A 含 ![057]、C 含 ![058]、D 含 ![059]，选项间仅以空格分隔（L65）；按行内图文选项拆四项。' },
  ],
  11: [
    { where: '题号边界', kind: 'boundary-glue', text: '「11题型：单选题|分值: 3分」紧贴 Q10 解析末「…正确故选C 」之后，标记后紧接「黄金按质量分数分级…」（L69）；已剥离题号标记，未改文字。' },
    { where: '答案/解析标记', kind: 'marker-glue', text: '「…与![069]原子个数比依次为1：1、1：3、3：1正确答案C解析本题考查了晶胞结构及原子数目的计算方法…」中「正确答案」「C」「解析」连续无分隔（L69）；已按标记剥离。' },
    { where: '选项区', kind: 'inline-options', text: '选项 A–D 同行内联且含图：A 含 ![065]、B 含 ![066]、C 含 ![067]、D 含 ![068] 与 ![069]，选项间仅以空格分隔（L69）；按行内图文选项拆四项。' },
    { where: '选项与解析', kind: 'mixed-roman-latin', text: '选项与解析以罗马数字Ⅰ/Ⅱ/Ⅲ和拉丁字母 I 混排（如「AI为」「BⅡ中」「CI中」「DI、Ⅱ、Ⅲ中」），且选项号与内容首字母 I 直接相连（L69–L72）；源文如此，原样保留。' },
  ],
  12: [
    { where: '题号边界', kind: 'boundary-glue', text: '「12题型：单选题|分值: 3分」紧贴 Q11 解析末「…正确故选C 」之后，标记后紧接「![078]在超高压下转化为…」（L73）；已剥离题号标记，未改文字。' },
    { where: '答案/解析标记', kind: 'marker-glue', text: '「…D常压低温下![085]能稳定存在正确答案D解析本题给出了特定反应…」中「正确答案」「D」「解析」连续无分隔（L73）；已按标记剥离。' },
    { where: '选项区', kind: 'inline-options', text: '选项 A–D 同行内联且含图：A 含 ![081]、B 含 ![082]、C 含 ![083] 与 ![084]、D 含 ![085]；A 选项文字中「O8」为纯文本（L73）；按行内图文选项拆四项。' },
    { where: '解析 A/B', kind: 'suspect-ocr-residue', text: '解析 A「![086]和0g是0元素形成的不同单质」、B「0g分子为平行六面体…0中存在两种氧氧键」以数字 0 代 O，且「O8」「0g」等纯文本与公式图混排（L74–L75）；源文如此，原样保留，待人工复核。' },
  ],
};

function addInventoryForImage(no, file, section, srcLine, optionLabel) {
  const buf = fs.readFileSync(path.join(SRC_IMG_DIR, file));
  const sz = imageSize(buf, file);
  const meta = IMG_META[file] || { role: SECTION_DEFAULT_ROLE[section], alt: FORMULA_ALT };
  inventory.push({
    question: no,
    file,
    width: sz.width,
    height: sz.height,
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    role: meta.role,
    section,
    ...(optionLabel ? { option: optionLabel } : {}),
    srcLine,
    alt: meta.alt,
  });
  return { type: 'image', file, width: sz.width, height: sz.height, alt: meta.alt, role: meta.role, srcLine };
}

function buildInlineChoice(no) {
  const P = parseQuestion(no);
  const starts = findOptionStarts(P.stemRaw);
  const stemRaw = P.stemRaw.slice(0, starts[0]);
  const optRaw = [0, 1, 2, 3].map((k) => P.stemRaw.slice(starts[k], k < 3 ? starts[k + 1] : P.stemRaw.length));
  const stemBlocks = tokenizeRegion(stemRaw, P.stemAbs, no, 'stem');
  const items = optRaw.map((r, k) => ({
    label: LABELS[k],
    blocks: tokenizeRegion(r, P.stemAbs + starts[k], no, 'options', LABELS[k]),
  }));
  for (const it of items) {
    const first = it.blocks[0];
    if (!first || first.type !== 'text' || !first.text.startsWith(it.label)) throw new Error(`Q${no} option ${it.label} does not start with its label`);
  }
  const answerBlocks = tokenizeRegion(P.ansRaw, P.ansAbs, no, 'answer');
  const answerText = P.ansRaw.trim();
  if (!/^[A-D]$/.test(answerText)) throw new Error(`Q${no} answer not single letter: ${answerText}`);
  const analysisBlocks = tokenizeRegion(P.anaRaw, P.anaAbs, no, 'analysis');
  const sel = /故选\s*([A-D])/.exec(P.anaRaw);
  if (!sel) throw new Error(`Q${no} selectedChoice not found`);
  if (sel[1] !== answerText) throw new Error(`Q${no} answer ${answerText} != 故选${sel[1]}`);

  const imgCount = (arr) => arr.filter((b) => b.type === 'image').length;
  const optImgs = items.reduce((n, it) => n + imgCount(it.blocks), 0);
  const counts = { stem: imgCount(stemBlocks), options: optImgs, answer: imgCount(answerBlocks), analysis: imgCount(analysisBlocks) };
  counts.total = counts.stem + counts.options + counts.answer + counts.analysis;

  const refImages = [
    ...stemBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'stem' })),
    ...items.flatMap((it) => it.blocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'options', option: it.label }))),
    ...answerBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'answer' })),
    ...analysisBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'analysis' })),
  ];

  return {
    question: no,
    type: P.blk.type,
    score: P.blk.score,
    stemBlocks,
    options: { kind: 'inline-options', label: optImgs ? 'A–D 行内图文选项（源文单字母后接文字/图片）' : 'A–D 行内文字选项（源文单字母后接文字，空格分隔）', items },
    answer: answerText,
    selectedChoice: sel[1],
    answerBlocks,
    analysisBlocks,
    counts,
    sourceRefs: {
      mdStartLine: lineOf(P.stemAbs),
      mdEndLine: lineOf(P.blk.blockEnd - 1),
      mdStartOffset: P.blk.blockStart,
      mdEndOffset: P.blk.blockEnd,
      anchors: {
        stem: { line: lineOf(P.stemAbs), offset: P.stemAbs },
        optionsStart: { line: lineOf(P.stemAbs + starts[0]), offset: P.stemAbs + starts[0] },
        answer: { line: lineOf(P.ansAbs), offset: P.ansAbs },
        analysis: { line: lineOf(P.anaAbs), offset: P.anaAbs },
      },
      images: refImages,
    },
    sourceDefects: DEFECTS[no].map((d, i) => ({ id: defectId(no, i + 1), ...d })),
    needsHumanReview: reviewEntries(no, refImages),
  };
}

function buildImageTableChoice(no) {
  const tableFile = no === 7 ? '033.jpg' : '046.jpg';
  const P = parseQuestion(no);
  let token = null;
  IMG_TOKEN.lastIndex = 0;
  let m;
  while ((m = IMG_TOKEN.exec(P.stemRaw)) !== null) {
    if (path.basename(m[1]) === tableFile) { token = { index: m.index, len: m[0].length }; break; }
  }
  if (!token) throw new Error(`Q${no} option table token not found`);
  const after = P.stemRaw.slice(token.index + token.len).trim();
  if (after !== 'AA BB CC DD') throw new Error(`Q${no} options placeholder unexpected: ${after}`);
  const stemRaw = P.stemRaw.slice(0, token.index);
  const stemBlocks = tokenizeRegion(stemRaw, P.stemAbs, no, 'stem');
  const imgBlock = addInventoryForImage(no, tableFile, 'options', lineOf(P.stemAbs + token.index));
  const buf = fs.readFileSync(path.join(SRC_IMG_DIR, tableFile));
  const sz = imageSize(buf, tableFile);
  const meta = IMG_META[tableFile];
  const options = {
    kind: 'image-table',
    image: tableFile,
    width: sz.width,
    height: sz.height,
    alt: meta.alt,
    role: meta.role,
    srcLine: imgBlock.srcLine,
    placeholderNoise: 'AA BB CC DD',
    note: `原 Markdown 的 AA BB CC DD 是占位噪声，不是选项文本；选项表在 ${tableFile} 中，按图显示。`,
  };
  const answerBlocks = tokenizeRegion(P.ansRaw, P.ansAbs, no, 'answer');
  const answerText = P.ansRaw.trim();
  if (!/^[A-D]$/.test(answerText)) throw new Error(`Q${no} answer not single letter: ${answerText}`);
  const analysisBlocks = tokenizeRegion(P.anaRaw, P.anaAbs, no, 'analysis');
  const sel = /故选\s*([A-D])/.exec(P.anaRaw);
  if (!sel) throw new Error(`Q${no} selectedChoice not found`);
  if (sel[1] !== answerText) throw new Error(`Q${no} answer ${answerText} != 故选${sel[1]}`);
  const imgCount = (arr) => arr.filter((b) => b.type === 'image').length;
  const counts = { stem: imgCount(stemBlocks), options: 1, answer: imgCount(answerBlocks), analysis: imgCount(analysisBlocks) };
  counts.total = counts.stem + counts.options + counts.answer + counts.analysis;
  const refImages = [
    ...stemBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'stem' })),
    { file: tableFile, line: imgBlock.srcLine, section: 'options' },
    ...answerBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'answer' })),
    ...analysisBlocks.filter((b) => b.type === 'image').map((b) => ({ file: b.file, line: b.srcLine, section: 'analysis' })),
  ];
  return {
    question: no,
    type: P.blk.type,
    score: P.blk.score,
    stemBlocks,
    options,
    answer: answerText,
    selectedChoice: sel[1],
    answerBlocks,
    analysisBlocks,
    counts,
    sourceRefs: {
      mdStartLine: lineOf(P.stemAbs),
      mdEndLine: lineOf(P.blk.blockEnd - 1),
      mdStartOffset: P.blk.blockStart,
      mdEndOffset: P.blk.blockEnd,
      anchors: {
        stem: { line: lineOf(P.stemAbs), offset: P.stemAbs },
        optionsImage: { line: lineOf(P.stemAbs + token.index), offset: P.stemAbs + token.index },
        answer: { line: lineOf(P.ansAbs), offset: P.ansAbs },
        analysis: { line: lineOf(P.anaAbs), offset: P.anaAbs },
      },
      images: refImages,
    },
    sourceDefects: DEFECTS[no].map((d, i) => ({ id: defectId(no, i + 1), ...d })),
    needsHumanReview: reviewEntries(no, refImages),
  };
}

const questions = WANT.map((no) => (no === 7 || no === 8 ? buildImageTableChoice(no) : buildInlineChoice(no)));

const EXPECTED = Array.from({ length: 90 }, (_, i) => String(3 + i).padStart(3, '0') + '.jpg');
const invFiles = inventory.map((x) => x.file);
if (invFiles.join(',') !== EXPECTED.join(',')) throw new Error('inventory order mismatch: ' + invFiles.length + ' ' + invFiles.slice(0, 8).join(',') + ' …');

const data = {
  schema: 'p209/question-sample/v1',
  version: 'v1',
  generatedAt: GEN_DATE,
  title: 'P-209 v35 · 2024 湖北化学 HB-016 · Q2—Q12 图文混排小样（90 图）',
  source: {
    paper: 'HB-016',
    title: '2024-湖北高考-湖北卷-化学-网页正文',
    markdown: SRC_MD_REL,
    imageDir: SRC_IMG_REL,
    splitRegex: String(SPLIT),
    questionNumbers: WANT,
    policy: '文本块保留源文逐字不改写、不补写；图片原样拷贝、不改文件名；Q2—Q12 均为单选题 3 分，其中 Q2 为行内文字选项、其余含图题为行内图文选项、Q7/Q8 为选项表图片（源文仅有 AA BB CC DD 占位噪声）；79 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」；11 张图/表/结构/装置/模型图按图面写「据图面：…」并进 needsHumanReview；源缺陷如实登记 sourceDefects，不臆补。',
    altPolicy: { untranscribedFormulaAlt: FORMULA_ALT, figureAltPrefix: '据图面：', humanReviewKinds: ['figure', 'options-table', 'structure', 'formula-fragments'] },
    roleDefinitions: ROLE_DEFS,
  },
  sourceDefects: [
    { id: 'HB016-D0', scope: '卷级', where: 'md front-matter / 说明行', kind: 'meta-inconsistent', text: '源 MD 头部 `images: 325`，而正文首行说明写「配图：0」（L21）；与实际 325 个图引用 / 325 张图不一致，属源元信息缺陷。本小样只登记，不改源。' },
  ],
  imageInventory: inventory,
  questions,
};

fs.mkdirSync(path.dirname(OUT_DATA), { recursive: true });
fs.mkdirSync(OUT_ASSETS, { recursive: true });
fs.writeFileSync(OUT_DATA, JSON.stringify(data, null, 2) + '\n', 'utf8');

let copied = 0;
for (const f of EXPECTED) {
  fs.copyFileSync(path.join(SRC_IMG_DIR, f), path.join(OUT_ASSETS, f));
  copied++;
}
for (const f of fs.readdirSync(OUT_ASSETS)) {
  if (!EXPECTED.includes(f)) fs.rmSync(path.join(OUT_ASSETS, f));
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function renderBlocks(blocks) {
  return blocks.map((b) => {
    if (b.type === 'text') return `<p class="txt">${esc(b.text)}</p>`;
    return `<figure class="fig"><img src="assets/${b.file}" width="${b.width}" height="${b.height}" alt="${esc(b.alt)}"><figcaption>${b.file} · ${b.width}×${b.height} · ${esc(ROLE_DEFS[b.role] || b.role)}</figcaption></figure>`;
  }).join('\n');
}

function renderOptions(q) {
  if (!q.options) return '';
  if (q.options.kind === 'image-table') {
    const o = q.options;
    return `<div class="options"><div class="olabel">选项（image-table：${esc(o.image)}，据图面显示；源文占位噪声不显示）</div><figure class="fig"><img src="assets/${o.image}" width="${o.width}" height="${o.height}" alt="${esc(o.alt)}"><figcaption>${o.image} · ${o.width}×${o.height} · ${esc(ROLE_DEFS[o.role] || o.role)}</figcaption></figure></div>`;
  }
  const parts = [`<div class="options"><div class="olabel">选项（inline-options：A/B/C/D 行内${q.counts.options ? '图文' : '文字'}）</div>`];
  for (const it of q.options.items) {
    parts.push(`<div class="opt" data-opt="${esc(it.label)}" aria-label="选项 ${esc(it.label)}">\n${renderBlocks(it.blocks)}\n</div>`);
  }
  parts.push('</div>');
  return parts.join('\n');
}

function renderSolution(q) {
  const parts = [`<section class="solution" aria-label="答案与解析">`];
  parts.push(`<h3>答案</h3>`);
  parts.push(`<p class="ansline">正确答案 <b>${esc(q.answer)}</b>（解析末「故选${esc(q.selectedChoice)}」）</p>`);
  const onlyAnswerLetter = q.answerBlocks.length === 1 && q.answerBlocks[0].type === 'text' && q.answerBlocks[0].text === q.answer;
  if (!onlyAnswerLetter) parts.push(renderBlocks(q.answerBlocks));
  parts.push(`<h3>解析</h3>`);
  parts.push(renderBlocks(q.analysisBlocks));
  parts.push(`</section>`);
  return parts.join('\n');
}

function renderQuestion(q) {
  const parts = [];
  parts.push(`<article class="card" id="q${q.question}" data-q="q${q.question}">`);
  parts.push(`<div class="qhd"><span class="no">Q${q.question}</span><span class="meta">${esc(q.type)} · ${q.score} 分</span><span class="cnt">${q.counts.total} 图（题面 ${q.counts.stem} · 选项 ${q.counts.options} · 解析 ${q.counts.analysis}）</span><span class="anchor">MD L${q.sourceRefs.mdStartLine}–L${q.sourceRefs.mdEndLine}</span></div>`);
  parts.push(`<div class="stem" aria-label="题面">\n${renderBlocks(q.stemBlocks)}\n</div>`);
  parts.push(renderOptions(q));
  parts.push(renderSolution(q));
  const revList = q.needsHumanReview.map((r) => r.file
    ? `<li>${esc(r.file)} · ${esc(r.kind)} · ${esc(r.reason)}</li>`
    : `<li>批量 ${r.count} 张（${esc(r.files[0])}—${esc(r.files[r.files.length - 1])}） · ${esc(r.kind)} · ${esc(r.reason)}</li>`).join('');
  parts.push(`<details class="src"><summary>源锚点（${q.sourceRefs.images.length} 图）/ 源缺陷（${q.sourceDefects.length}）/ 待人工复核（${q.needsHumanReview.length} 项）</summary><ul class="anchors">${q.sourceRefs.images.map((i) => `<li>${esc(i.file)} · L${i.line} · ${esc(i.section)}${i.option ? ' ' + esc(i.option) : ''}</li>`).join('')}</ul><ul class="defects">${q.sourceDefects.map((d) => `<li><b>${esc(d.id)}</b> · ${esc(d.kind)} · ${esc(d.text)}</li>`).join('')}</ul><ul class="reviews">${revList}</ul></details>`);
  parts.push(`</article>`);
  return parts.join('\n');
}

const mainParts = questions.map(renderQuestion);

const css = `
:root{--bg:#0a0f1c;--panel:#101828;--line:#22304a;--txt:#e6edf7;--dim:#8ea3c0;--acc:#4cc9f0;--ok:#5eead4;--warn:#f6c453;--radius:16px;}
*{box-sizing:border-box;}
body{margin:0;background:radial-gradient(1200px 600px at 20% -10%,#16233d 0%,var(--bg) 60%);color:var(--txt);font:16px/1.75 "Noto Sans SC","Microsoft YaHei","PingFang SC",system-ui,sans-serif;padding:28px 18px 60px;}
.wrap{max-width:1040px;margin:0 auto;}
.top{border:1px solid var(--line);background:linear-gradient(180deg,#111c31,#0d1526);border-radius:var(--radius);padding:22px 24px 18px;}
.kicker{margin:0;color:var(--acc);letter-spacing:.14em;font-size:12px;}
h1{margin:6px 0 4px;font-size:24px;line-height:1.35;}
.sub{margin:0;color:var(--dim);font-size:14px;}
.bar{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;margin-top:16px;}
.seg{display:inline-flex;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#0b1322;}
.seg.nav{flex-wrap:wrap;}
.seg button,.seg a{appearance:none;border:0;background:transparent;color:var(--dim);font:inherit;font-size:14px;padding:8px 14px;cursor:pointer;text-decoration:none;}
.seg button[aria-pressed="true"],.seg a.on{background:#17304d;color:var(--txt);}
.seg button:focus-visible,.seg a:focus-visible{outline:2px solid var(--acc);outline-offset:-2px;}
.note{margin:14px 0 0;color:var(--dim);font-size:13px;}
.card{margin-top:22px;border:1px solid var(--line);background:var(--panel);border-radius:var(--radius);padding:20px 24px 16px;}
.card[hidden]{display:none;}
.qhd{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:8px;}
.no{font-size:20px;font-weight:700;color:var(--acc);}
.meta{color:var(--dim);font-size:14px;}
.cnt{color:var(--dim);font-size:13px;}
.anchor{margin-left:auto;color:var(--dim);font-size:12px;font-family:ui-monospace,Consolas,monospace;}
.txt{margin:8px 0;}
.fig{margin:10px 0 14px;display:block;}
.fig img{max-width:100%;height:auto;background:#fff;border-radius:8px;padding:6px;border:1px solid var(--line);display:block;}
.fig figcaption{margin-top:6px;color:var(--dim);font-size:12px;font-family:ui-monospace,Consolas,monospace;}
.olabel{margin:14px 0 4px;color:var(--dim);font-size:13px;letter-spacing:.04em;}
.options{border:1px dashed var(--line);border-radius:12px;padding:4px 14px 8px;margin:10px 0;}
.opt{padding:4px 0;border-bottom:1px dashed #1b2942;}
.opt:last-child{border-bottom:0;}
.solution{margin-top:18px;border-top:1px solid var(--line);padding-top:12px;}
.solution h3{margin:14px 0 4px;font-size:15px;color:var(--ok);letter-spacing:.06em;}
.answers-hidden .solution{display:none;}
.ansline{margin:6px 0 10px;}
.src{margin-top:14px;border-top:1px dashed var(--line);padding-top:8px;color:var(--dim);font-size:13px;}
.src summary{cursor:pointer;}
.src li{margin:3px 0;}
.defects li{margin:4px 0;}
footer{margin-top:26px;color:var(--dim);font-size:12px;text-align:center;}
@media (max-width:640px){body{padding:16px 10px 40px}.card{padding:16px 14px}.qhd{flex-wrap:wrap}.anchor{margin-left:0;width:100%}}
`;

const QIDS = questions.map((q) => 'q' + q.question);
const js = `
(function(){
  var body=document.body;
  var bS=document.getElementById('btn-stem');
  var bA=document.getElementById('btn-answer');
  var links=[].slice.call(document.querySelectorAll('.seg.nav a[data-q]'));
  var QIDS=${JSON.stringify(QIDS)};
  function setAnswers(on){
    body.classList.toggle('answers-hidden', !on);
    bS.setAttribute('aria-pressed', String(!on));
    bA.setAttribute('aria-pressed', String(on));
  }
  function showQuestion(q){
    [].forEach.call(document.querySelectorAll('article.card'), function(a){ a.hidden = !(q==='all' || a.id===q); });
    links.forEach(function(a){ a.classList.toggle('on', a.getAttribute('data-q')===q); });
  }
  function applyHash(){
    var h=(location.hash||'').replace('#','');
    var q='all', ans=false;
    if(QIDS.indexOf(h)>=0){ q=h; }
    else if(h==='all-a'){ ans=true; }
    else if(/-a$/.test(h) && QIDS.indexOf(h.slice(0,-2))>=0){ q=h.slice(0,-2); ans=true; }
    showQuestion(q);
    setAnswers(ans);
  }
  bS.addEventListener('click', function(){ setAnswers(false); });
  bA.addEventListener('click', function(){ setAnswers(true); });
  window.addEventListener('hashchange', applyHash);
  applyHash();
})();
`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>P-209 · 2024 湖北化学 HB-016 · Q2—Q12 图文混排小样（90 图）</title>
<style>${css}</style>
</head>
<body class="answers-hidden">
<div class="wrap">
<header class="top">
  <p class="kicker">P-209 · v35 隔离小样 · 整卷剩余单选补齐（Q2—Q12）</p>
  <h1>2024 湖北化学 HB-016 · Q2—Q12（90 图）</h1>
  <p class="sub">11 道单选题（每题 3 分）· 90 图：Q2 行内文字选项，Q3—Q6/Q9—Q12 行内图文选项，Q7/Q8 选项表图片 · 源：真题 Markdown 库 HB-016（只读）</p>
  <div class="bar">
    <div class="seg" role="group" aria-label="答案与解析显示">
      <button id="btn-stem" type="button" aria-pressed="true">只看题面</button>
      <button id="btn-answer" type="button" aria-pressed="false">显示答案与解析</button>
    </div>
    <nav class="seg nav" aria-label="题目筛选">
      <a href="#all" data-q="all" class="on">Q2—Q12</a>
      ${QIDS.map((id) => `<a href="#${id}" data-q="${id}">仅 Q${id.slice(1)}</a>`).join('\n      ')}
    </nav>
  </div>
  <p class="note">口径：90 张源图按源顺序原位显示，不折叠不丢弃；79 张公式/方程式/符号片段未做文字转写（alt 统一为「公式/符号片段（源图，未转写）」），11 张图/表/结构/装置/模型图按图面写「据图面：…」并标待人工复核；Q7/Q8 的选项表在 033/046.jpg 中，源文「AA BB CC DD」为占位噪声不显示；答案与解析默认隐藏。</p>
</header>
<main>
${mainParts.join('\n')}
</main>
<footer>数据：data/question-sample-v1.json · 图片：assets/（90 张原图原样拷贝）· 本页离线自包含、不加载外部资源</footer>
</div>
<script>${js}</script>
</body>
</html>
`;
fs.writeFileSync(OUT_HTML, html, 'utf8');

const h = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 16);
console.log('P209_HB016_Q2Q12_BUILD OK');
console.log('data   ', OUT_DATA, h(OUT_DATA), 'questions', questions.length, 'images', inventory.length, 'assetsCopied', copied);
console.log('html   ', OUT_HTML, h(OUT_HTML));
console.log('counts', questions.map((q) => `Q${q.question} ${JSON.stringify(q.counts)} ${q.answer}`).join(' | '));
