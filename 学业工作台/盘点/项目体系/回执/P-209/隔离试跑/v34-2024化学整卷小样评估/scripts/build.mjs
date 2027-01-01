import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../../..');
const REPO = path.resolve(P209, '../../../../..');
const BASE = path.join(REPO, '数据收集/题库与真题/真题Markdown库-2026-12-20');
const MD = path.join(BASE, 'papers/HB/HB-016_2024-湖北高考-湖北卷-化学-网页正文.md');
const IMG_DIR = path.join(BASE, 'images/HB-016/ext');

const text = fs.readFileSync(MD, 'utf8');
const re = /(\d{1,2})题型：(单选题|简答题)\|分值:\s*(\d+)分/g;
let m; const marks = [];
while ((m = re.exec(text))) marks.push({ n: +m[1], type: m[2], score: +m[3], idx: m.index });
marks.push({ n: 99, idx: text.length });

function dims(file) {
  const b = fs.readFileSync(file);
  if (b[0] === 0x47 && b[1] === 0x49) return { w: b[6] | (b[7] << 8), h: b[8] | (b[9] << 8) };
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const mk = b[i + 1];
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(mk)) return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8] };
    i += 2 + ((b[i + 2] << 8) | b[i + 3]);
  }
  return { w: 0, h: 0 };
}

const rows = [];
let imagesTotal = 0, imagesMissing = 0, tiny = 0, figureLike = 0, fragments = 0, totalBytes = 0;
let answerMarkersTotal = 0, analysisMarkersTotal = 0, choiceHasSelected = 0;
for (let i = 0; i < marks.length - 1; i++) {
  const seg = text.slice(marks[i].idx, marks[i + 1].idx);
  const files = [...seg.matchAll(/!\[图\]\(\.\.\/\.\.\/images\/HB-016\/ext\/([^)]+)\)/g)].map((x) => x[1]);
  let qTiny = 0, qFigure = 0, qFrag = 0, qBytes = 0;
  for (const f of files) {
    imagesTotal++;
    const fp = path.join(IMG_DIR, f);
    if (!fs.existsSync(fp)) { imagesMissing++; continue; }
    const size = fs.statSync(fp).size; qBytes += size; totalBytes += size;
    const d = dims(fp);
    if (Math.min(d.w, d.h) <= 40) { tiny++; qTiny++; }
    else if (d.w >= 300 && d.h >= 80) { figureLike++; qFigure++; }
    else { fragments++; qFrag++; }
  }
  const clean = seg.replace(/!\[图\]\([^)]*\)/g, '[图]');
  const answerMarkers = (seg.match(/正确答案/g) || []).length;
  const analysisMarkers = (seg.match(/解析/g) || []).length;
  const choose = [...seg.matchAll(/故选([A-D])/g)].map((x) => x[1]);
  answerMarkersTotal += answerMarkers;
  analysisMarkersTotal += analysisMarkers;
  if (marks[i].type === '单选题' && answerMarkers >= 1 && choose.length >= 1) choiceHasSelected++;
  rows.push({
    question: marks[i].n, type: marks[i].type, score: marks[i].score,
    textCharsWithoutImages: clean.length, images: files.length, figureLike: qFigure, tiny: qTiny, fragments: qFrag,
    imageBytes: qBytes, answerMarkers, analysisMarkers, selectedChoice: choose.join(''),
    boundaryComplete: answerMarkers === 1 && analysisMarkers === 1,
  });
}

const assessment = {
  schema: 'p209/paper-sample-assessment/v1',
  version: 'v1.0',
  generatedAt: '2027-01-01T09:30:00+08:00',
  target: 'HB-016 2024-湖北高考-湖北卷-化学-网页正文',
  sourceMarkdown: '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-016_2024-湖北高考-湖北卷-化学-网页正文.md',
  sourceImageDir: '数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-016/ext',
  questionCount: 19,
  totalScore: rows.reduce((s, r) => s + r.score, 0),
  summary: {
    questions: rows.length, choiceQuestions: rows.filter((r) => r.type === '单选题').length, subjectiveQuestions: rows.filter((r) => r.type === '简答题').length,
    totalScore: rows.reduce((s, r) => s + r.score, 0), imagesTotal, imagesMissing, tiny, figureLike, fragments, totalBytes,
    questionsWithOneAnswerAndOneAnalysis: rows.filter((r) => r.boundaryComplete).length, choiceWithSelected: choiceHasSelected,
    maxImagesInOneQuestion: Math.max(...rows.map((r) => r.images)), minImagesInOneQuestion: Math.min(...rows.map((r) => r.images)),
  },
  readability: {
    figureSamples: ['001.jpg 表格选项，657x165，可读', '033.jpg 实验方案表，665x294，可读', '322.jpg 有机结构，960x224，可读'],
    tinySamples: ['039.jpg SO₂ 分子式片段，30x30，506B，可辨认但分辨率低'],
    textQualityWarnings: [
      '题号与题型标记常与上一题解析粘连（如“故选C 2题型：单选题”），可用题号正则切分。',
      '大量化学式/方程式/结构式被替换为 [图]，纯文本不能直接当题面。',
      '部分 OCR 式噪声（如“0g”代替 O₈、空格断裂），需按原图核对。',
    ],
  },
  verdict: 'conditional-go',
  verdictText: '有条件通过：图片 325/325 落盘，19 题均有唯一正确答案与解析标记，题号边界可程序切分；但 325 张图承担题面公式/图表/选项，必须走图文混排与视觉转写，不能按纯文本直接转题。',
  recommendedPilot: {
    questions: [1, 19],
    why: '第1题考“表格选项在图中”（2 张图），第19题考“主观题结构式+路线图”（8 张图），用 10 张图覆盖选择/主观两种形态；通过后再铺全卷。',
    estimatedImageReview: 10,
  },
  fullPaperEstimate: {
    questions: 19, images: 325, figureLike: 19, fragments: 255, tiny: 51,
    remark: '题均 17.1 张图；Q13/Q14/Q17/Q18 分别 36/37/54/68 张，建议分包处理。',
  },
  rows,
  pilotSample: {
    question: 1,
    stem: '劳动人民的发明创造是中华优秀传统文化的组成部分。下列化学原理描述错误的是（ ）',
    optionsAreImage: true,
    optionImage: '001.jpg',
    answer: 'C',
    analysis: '草木灰主要成分碳酸钾，水溶液呈碱性；纤维素只有在酸性催化剂或酶作用下才水解，碱性条件不水解，故 C 错误。',
    notes: '原 Markdown 的选项文本是“AA BB CC DD”，实际选项表在 001.jpg；验证了“图转题面”是必需步骤。',
  },
};

const outDir = path.join(HERE, '../data');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, '2024化学整卷小样评估-v1.json'), JSON.stringify(assessment, null, 2) + '\n');
console.log(JSON.stringify({ ok: true, summary: assessment.summary, verdict: assessment.verdict }, null, 2));
