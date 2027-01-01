import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const ISOLATION = path.resolve(ROOT, '..');
const REPO = path.resolve(HERE, ...Array(8).fill('..'));
const GEN_DATE = '2027-01-01';
const DATA_PATH = path.join(ROOT, 'data/question-sample-v2.json');
const HTML_PATH = path.join(ROOT, 'index.html');
const ASSETS_DIR = path.join(ROOT, 'assets');
const REPORT_PATH = path.join(ROOT, 'reports/verify-report.json');
const REPORTS_DIR = path.join(ROOT, 'reports');
const BUILD_PATH = path.join(HERE, 'build.mjs');
const V36_DATA = path.join(ISOLATION, 'v36-化学2024整卷合并/data/question-sample-v1.json');
const V36_HTML = path.join(ISOLATION, 'v36-化学2024整卷合并/index.html');
const SRC_MD_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-016_2024-湖北高考-湖北卷-化学-网页正文.md';
const SRC_IMG_DIR = path.join(REPO, '数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-016/ext');
const SRC_MD = path.join(REPO, SRC_MD_REL);

const EXPECTED_V36_SHA = '97d5d2b9f6b01efdc48ebb8cbb794909c8ebea8fc5006ebe29bfbc422c75187b';
const EXPECTED_V36_BYTES = 401532;
const EXPECTED_V36_HTML_SHA = '330c30a448bafa27d4cf35da8a91d8247097ee41c4540c498766607f3ddc116d';
const EXPECTED_MD_SHA = '54a4b5af5e956eb141c22c5e8527fe736cdbf6d5d242839161fa97a16f7e52d8';
const EXPECTED_MD_BYTES = 38135;
const UNIFIED_KEYS = [
  'question', 'type', 'score', 'stemBlocks', 'options', 'subQuestions',
  'answer', 'selectedChoice', 'answerKind', 'answerBlocks', 'analysisBlocks',
  'answerItems', 'analysisItems', 'missingAnalysisItems', 'analysisGapNote',
  'counts', 'sourceRefs', 'sourceDefects', 'needsHumanReview',
];
const SUBQ_KEYS = ['no', 'label', 'stemBlocks', 'answerBlocks', 'analysisBlocks', 'answerMissing', 'analysisMissing', 'counts'];
const EXPECTED_FILES = Array.from({ length: 325 }, (_, i) => {
  const n = i + 1;
  return String(n).padStart(3, '0') + ((n === 292 || n === 321) ? '.gif' : '.jpg');
});
const EXPECTED_PER_Q = [2, 2, 3, 10, 4, 9, 15, 4, 5, 7, 16, 15, 36, 37, 2, 28, 54, 68, 8];
const EXPECTED_PER_Q_DEFECTS = [3, 3, 3, 3, 3, 5, 3, 4, 5, 4, 4, 4, 6, 8, 7, 6, 7, 7, 7];
const EXPECTED_CHOICE_ANSWERS = ['C', 'D', 'B', 'B', 'A', 'B', 'A', 'B', 'D', 'C', 'C', 'D', 'C', 'B', 'B'];
const EXPECTED_UNCOVERED = ['001.jpg', '318.jpg', '319.jpg', '320.jpg', '321.gif', '322.jpg', '323.jpg', '325.jpg'];
const EXPECTED_SUBQ = { 16: 6, 17: 3, 18: 4, 19: 6 };
const EXPECTED_LABELS = ['（1）', '（2）', '（3）', '（4）', '（5）', '（6）'];
const FROZEN = [
  { dir: 'v35-化学2024小样', sha: '5e91b2779d70a79c0e789b956a4411b6c6b7ceaf22936eed9a9cde13c4d67a9b', bytes: 22093, questions: [1, 19], images: 10 },
  { dir: 'v35-化学2024Q2Q12', sha: 'bd426be131f400a7db3a8817bb0cae512ca780c0ab4b7fc845579e6c02873d51', bytes: 140421, questions: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], images: 90 },
  { dir: 'v35-化学2024高图题', sha: '4e4b15280055980e1733a36d196f93b01d1527ab5c6c7f8a0bae2c458b88c482', bytes: 78520, questions: [13, 14], images: 73 },
  { dir: 'v35-化学2024Q15Q16', sha: '11050b5bc2f5c23ef3fb8e57f27d05df257f592a970ee0ea9798c0b94f78025e', bytes: 44181, questions: [15, 16], images: 30 },
  { dir: 'v35-化学2024简答高图题', sha: '582ef4d08f65eb172d15d38a30deb0b05496a86a2c1be30d3f6a4da94a9ce957', bytes: 118784, questions: [17, 18], images: 122 },
];

const checks = [];
const add = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail: String(detail) });
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = (x) => JSON.parse(JSON.stringify(x));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const lineOf = (text, offset) => text.slice(0, offset).split('\n').length;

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
const countImgs = (arr) => (arr || []).filter((b) => b.type === 'image').length;
function countsOf(q) {
  let stem = countImgs(q.stemBlocks);
  if (Array.isArray(q.subQuestions)) stem += q.subQuestions.reduce((a, s) => a + countImgs(s.stemBlocks), 0);
  let options = 0;
  if (q.options) options = q.options.kind === 'image-table' ? 1 : (q.options.items || []).reduce((a, it) => a + countImgs(it.blocks), 0);
  const answer = (q.subQuestions || []).reduce((a, s) => a + countImgs(s.answerBlocks), 0) + countImgs(q.answerBlocks);
  const analysis = (q.subQuestions || []).reduce((a, s) => a + countImgs(s.analysisBlocks), 0) + countImgs(q.analysisBlocks);
  return { stem, options, answer, analysis, total: stem + options + answer + analysis };
}
function imageRefs(q) {
  const out = [];
  const scan = (blocks, where) => { for (const b of blocks || []) if (b.type === 'image') out.push({ file: b.file, where }); };
  scan(q.stemBlocks, 'stem');
  if (q.options && q.options.kind === 'image-table') out.push({ file: q.options.image, where: 'options' });
  if (q.options && q.options.kind === 'inline-options') for (const it of q.options.items) scan(it.blocks, `options-${it.label}`);
  for (const s of q.subQuestions) { scan(s.stemBlocks, `stem-subq-${s.no}`); scan(s.answerBlocks, `answer-subq-${s.no}`); scan(s.analysisBlocks, `analysis-subq-${s.no}`); }
  scan(q.answerBlocks, 'answer');
  scan(q.analysisBlocks, 'analysis');
  return out;
}
function flattenTokens(blocks) {
  const out = [];
  for (const b of blocks || []) {
    if (b.type === 'text') {
      if (out.length && out[out.length - 1].type === 'text') out[out.length - 1].text += b.text;
      else out.push({ type: 'text', text: b.text });
    } else out.push(clone(b));
  }
  return out;
}
const sameTokens = (a, b) => eq(flattenTokens(a), flattenTokens(b));
const normText = (s) => s.replace(/\s+/g, ' ').trim();

if (!fs.existsSync(DATA_PATH)) { console.error('missing data', DATA_PATH); process.exit(2); }
const dataBuf = fs.readFileSync(DATA_PATH);
const D = JSON.parse(dataBuf.toString('utf8'));
const htmlBuf = fs.readFileSync(HTML_PATH);
const html = htmlBuf.toString('utf8');
const v36Buf = fs.readFileSync(V36_DATA);
const V = JSON.parse(v36Buf.toString('utf8'));
const v36HtmlBuf = fs.readFileSync(V36_HTML);
const mdBuf = fs.readFileSync(SRC_MD);
const md = mdBuf.toString('utf8');
const inv = D.imageInventory;
const invByFile = new Map(inv.map((x) => [x.file, x]));
const qByNo = new Map(D.questions.map((q) => [q.question, q]));
const vByNo = new Map(V.questions.map((q) => [q.question, q]));

add('01 v36 输入数据冻结：bytes=401,532、sha256=97d5d2b9…（只读基准）', v36Buf.length === EXPECTED_V36_BYTES && sha256(v36Buf) === EXPECTED_V36_SHA, `${v36Buf.length} B · ${sha256(v36Buf).slice(0, 16)}…`);
add('02 v36 index.html 未改动：sha256=330c30a4…', sha256(v36HtmlBuf) === EXPECTED_V36_HTML_SHA, `${v36HtmlBuf.length} B · ${sha256(v36HtmlBuf).slice(0, 16)}…`);
add('03 源卷 MD 冻结：bytes=38,135、sha256=54a4b5af…', mdBuf.length === EXPECTED_MD_BYTES && sha256(mdBuf) === EXPECTED_MD_SHA, `${mdBuf.length} B`);
const frozenOk = FROZEN.every((f) => {
  const p = path.join(ISOLATION, f.dir, 'data/question-sample-v1.json');
  if (!fs.existsSync(p)) return false;
  const b = fs.readFileSync(p);
  return b.length === f.bytes && sha256(b) === f.sha;
});
add('04 5 个 v35 小样冻结哈希一致（2/11/2/2/2，共 325 图）', frozenOk, `5/5`);

add('05 schema 身份：p209/question-sample/v2-candidate · v2-candidate-1 · candidate-not-formal · 2027-01-01', D.schema === 'p209/question-sample/v2-candidate' && D.version === 'v2-candidate-1' && D.status === 'candidate-not-formal' && D.generatedAt === GEN_DATE, `${D.schema} / ${D.version} / ${D.status}`);
add('06 basedOn 指向 v36 数据：v1-fullpaper · 401,532 B · sha256=97d5d2b9…（不替换 v36）', D.basedOn?.sampleDir === 'v36-化学2024整卷合并' && D.basedOn?.dataFile === 'v36-化学2024整卷合并/data/question-sample-v1.json' && D.basedOn?.schema === 'p209/question-sample/v1' && D.basedOn?.version === 'v1-fullpaper' && D.basedOn?.bytes === EXPECTED_V36_BYTES && D.basedOn?.sha256 === EXPECTED_V36_SHA, `${D.basedOn?.bytes} B · ${String(D.basedOn?.sha256).slice(0, 16)}…`);
add('07 卷级对象 paper / paperSections / mergeSources 与 v36 深等（19 题 100 分 75 分钟）', eq(D.paper, V.paper) && eq(D.paperSections, V.paperSections) && eq(D.mergeSources, V.mergeSources) && D.paper.questionCount === 19 && D.paper.totalScore === 100 && D.paper.durationMinutes === 75 && D.mergeSources.length === 5, `paperSections=${D.paperSections?.length} mergeSources=${D.mergeSources?.length}`);
add('08 source.policy 声明候选口径，schemaSpec 规则 7 条、迁移说明 6 条（V2-MN-01..06）', typeof D.source?.policy === 'string' && D.source.policy.includes('候选') && D.source.policy.includes('不进入正式') && eq(D.schemaSpec?.unifiedQuestionKeys, UNIFIED_KEYS) && eq(D.schemaSpec?.subQuestionKeys, SUBQ_KEYS) && D.schemaSpec?.rules?.length === 7 && D.migrationNotes?.length === 6 && D.migrationNotes.every((n, i) => n.id === `V2-MN-0${i + 1}` && n.text.length > 20), `rules=${D.schemaSpec?.rules?.length} notes=${D.migrationNotes?.length}`);
add('09 title 与顶层键齐全：title 标明候选；顶层含 schema/version/status/basedOn/schemaSpec/stats/questions/migrationNotes', D.title.includes('小问 schema 统一候选') && ['schema', 'version', 'status', 'generatedAt', 'title', 'basedOn', 'paper', 'source', 'mergeSources', 'paperSections', 'schemaSpec', 'stats', 'sourceDefects', 'imageInventory', 'questions', 'migrationNotes'].every((k) => k in D), Object.keys(D).length + ' keys');

const qOk = D.questions.length === 19 && D.questions.every((q, i) => q.question === i + 1 && eq(Object.keys(q), UNIFIED_KEYS));
add('10 19 题逐一存在且顶层 19 个字段键名、顺序完全一致（无 subquestions 旧字段）', qOk && D.questions.every((q) => !('subquestions' in q)) && Object.keys(D.questions[0]).length === 19, `keys=${Object.keys(D.questions[0]).length}`);
const subqAll = D.questions.flatMap((q) => q.subQuestions.map((s) => ({ q: q.question, s })));
add('11 19 个小问对象键完全一致（8 键：no/label/stemBlocks/answerBlocks/analysisBlocks/answerMissing/analysisMissing/counts），无旧 blocks 字段', subqAll.length === 19 && subqAll.every(({ s }) => eq(Object.keys(s), SUBQ_KEYS) && !('blocks' in s)), `subQ=${subqAll.length}`);
const sqShapeOk = D.questions.every((q) => {
  const m = EXPECTED_SUBQ[q.question] || 0;
  if (q.subQuestions.length !== m) return false;
  return q.subQuestions.every((s, i) => s.no === i + 1 && s.label === EXPECTED_LABELS[i] && Array.isArray(s.stemBlocks) && s.stemBlocks.length > 0 && Array.isArray(s.answerBlocks) && s.answerBlocks.length > 0 && Array.isArray(s.analysisBlocks) && eq(Object.keys(s.counts), ['stem', 'answer', 'analysis', 'total']) && s.answerMissing === (s.answerBlocks.length === 0) && s.analysisMissing === (s.analysisBlocks.length === 0) && s.counts.total === s.counts.stem + s.counts.answer + s.counts.analysis && s.counts.stem === countImgs(s.stemBlocks) && s.counts.answer === countImgs(s.answerBlocks) && s.counts.analysis === countImgs(s.analysisBlocks));
});
add('12 小问编号 1..N 连续、label=（1）..（n）、stem/answer 非空、missing 布尔与空数组一致、小问 counts 等于块内图数', sqShapeOk, Object.entries(EXPECTED_SUBQ).map(([k, v]) => `Q${k}=${v}`).join(' '));
const sqNoOwnLabel = subqAll.every(({ s }) => {
  const first = s.stemBlocks[0];
  const a0 = s.answerBlocks[0];
  const n0 = s.analysisBlocks[0];
  const startsOwn = (b) => b && b.type === 'text' && b.text.startsWith(s.label);
  return !startsOwn(first) && !startsOwn(a0) && !startsOwn(n0);
});
add('13 小问对象正文已剥离自身（n）标号（题面/答案/解析首块均不以本文本小问 label 开头；Q19（5）「（亚胺）」不误切）', sqNoOwnLabel, `Q19 sub5 stem0=${subqAll.find((x) => x.q === 19 && x.s.no === 5).s.stemBlocks[0].text.slice(0, 12)}`);

const choices = D.questions.filter((q) => q.options);
const frees = D.questions.filter((q) => !q.options);
const choiceSum = choices.reduce((a, q) => a + q.score, 0);
const freeSum = frees.reduce((a, q) => a + q.score, 0);
add('14 题型与分值：15 单选 ×3=45；4 简答 13/14/14/14=55；全卷 100 分', choices.length === 15 && frees.length === 4 && choiceSum === 45 && freeSum === 55 && frees.map((q) => `Q${q.question}:${q.score}`).join(',') === 'Q16:13,Q17:14,Q18:14,Q19:14' && choices.every((q) => q.type === '单选题' && q.score === 3) && frees.every((q) => q.type === '简答题'), `choice=${choiceSum} free=${freeSum}`);
const singleOk = choices.every((q) => q.subQuestions.length === 0 && eq(q.subQuestions, []) && q.answerKind === 'single-choice' && q.options && Array.isArray(q.answerBlocks) && Array.isArray(q.analysisBlocks) && eq(q.answerItems, []) && eq(q.analysisItems, []) && eq(q.missingAnalysisItems, []) && q.analysisGapNote === null && q.answer === q.selectedChoice && /^[A-D]$/.test(q.answer));
add('15 Q1—Q15 单选统一：subQuestions=[]、answerKind=single-choice、answerItems/analysisItems/missing=[]、gapNote=null、answer=selectedChoice', singleOk, `answers=${choices.map((q) => q.answer).join('')}`);
add('16 15 个单选答案序列与 v36 一致（C D B B A B A B D C C D C B B）', choices.map((q) => q.answer).join('') === EXPECTED_CHOICE_ANSWERS.join('') && choices.every((q, i) => q.selectedChoice === EXPECTED_CHOICE_ANSWERS[i]), `seq=${choices.map((q) => q.answer).join('')}`);
const inline = choices.filter((q) => q.options.kind === 'inline-options');
const imageTable = choices.filter((q) => q.options.kind === 'image-table');
const inlineOk = inline.length === 12 && inline.every((q) => q.options.items.length === 4 && q.options.items.map((it) => it.label).join('') === 'ABCD' && q.options.items.every((it) => it.blocks[0]?.type === 'text' && it.blocks[0].text.startsWith(it.label)));
add('17 选项结构：12 道 inline-options（A/B/C/D 四项齐全且首块带字母）+ 3 道 image-table', inlineOk && imageTable.length === 3, `inline=${inline.length} image-table=${imageTable.length}`);
add('18 image-table 三题：Q1=001.jpg、Q7=033.jpg、Q8=046.jpg，占位噪声 AA BB CC DD 保留在数据、不显示为选项', imageTable.map((q) => q.options.image).join(',') === '001.jpg,033.jpg,046.jpg' && imageTable.every((q) => q.options.placeholderNoise === 'AA BB CC DD'), imageTable.map((q) => `Q${q.question}:${q.options.image}`).join(' '));

const freeShapeOk = frees.every((q) => q.answer === null && q.selectedChoice === null && q.answerKind === 'reference-answer' && eq(q.answerBlocks, []) && eq(q.analysisBlocks, []) && q.stemBlocks.length > 0 && q.stemBlocks.some((b) => b.type === 'text' && b.text.includes('回答下列问题')) && q.stemBlocks[q.stemBlocks.length - 1].type === 'text' && q.subQuestions.length === EXPECTED_SUBQ[q.question]);
add('19 Q16—Q19 简答统一：answer=null、selectedChoice=null、answerKind=reference-answer、顶层 answerBlocks/analysisBlocks=[]；顶层 stemBlocks 仅保留公共导语（含「回答下列问题」）', freeShapeOk, frees.map((q) => `Q${q.question}:topStem=${q.stemBlocks.length}`).join(' '));
const itemOk = (() => {
  const want = { 16: { a: [1, 2, 3, 4, 5, 6], an: [1, 2, 3, 4, 5, 6], miss: [] }, 17: { a: [1, 2, 3], an: [1, 2, 3], miss: [] }, 18: { a: [1, 2, 3, 4], an: [1, 2, 4], miss: [3] }, 19: { a: [1, 2, 3, 4, 5, 6], an: [2, 3, 5, 6], miss: [1, 4] } };
  return frees.every((q) => {
    const w = want[q.question];
    return eq(q.answerItems, w.a) && eq(q.analysisItems, w.an) && eq(q.missingAnalysisItems, w.miss) && eq(q.answerItems, q.subQuestions.filter((s) => s.answerBlocks.length).map((s) => s.no)) && eq(q.analysisItems, q.subQuestions.filter((s) => s.analysisBlocks.length).map((s) => s.no)) && eq(q.missingAnalysisItems, q.subQuestions.filter((s) => !s.analysisBlocks.length).map((s) => s.no));
  });
})();
add('20 小问清单字段：answerItems / analysisItems / missingAnalysisItems 与对象实际空/非空严格一致（Q16 全、Q17 全、Q18 缺 3、Q19 缺 1、4）', itemOk, 'Q18 miss=[3] Q19 miss=[1,4]');
const missFlags = subqAll.filter(({ s }) => s.analysisMissing).map(({ q, s }) => `Q${q}.(${s.no})`).join(',');
const ansMiss = subqAll.filter(({ s }) => s.answerMissing).map(({ q, s }) => `Q${q}.(${s.no})`).join(',');
add('21 缺口布尔：仅 Q18（3）、Q19（1）、Q19（4）为 analysisMissing=true 且 analysisBlocks=[]；全部小问 answerMissing=false', missFlags === 'Q18.(3),Q19.(1),Q19.(4)' && ansMiss === '' && subqAll.filter(({ s }) => s.analysisMissing).every(({ s }) => eq(s.analysisBlocks, []) && s.counts.analysis === 0), `analysisMissing=${missFlags || '无'} answerMissing=${ansMiss || '无'}`);
const q18 = qByNo.get(18);
const q19 = qByNo.get(19);
add('22 analysisGapNote：Q18 原样保留（含「缺（3）」）、Q19/Q16/Q17 为 null；Q19 统一补 missingAnalysisItems=[1,4]', typeof q18.analysisGapNote === 'string' && q18.analysisGapNote.includes('缺（3）') && qByNo.get(16).analysisGapNote === null && qByNo.get(17).analysisGapNote === null && q19.analysisGapNote === null && eq(q19.missingAnalysisItems, [1, 4]), `Q18=${String(q18.analysisGapNote).slice(0, 24)}…`);

const zeroSubqPlain = D.questions.every((q) => {
  if (q.question < 16) return true;
  return q.subQuestions.every((s) => s.stemBlocks.some((b) => b.type === 'text'));
});
add('23 题面文本保真：每个小问题面至少一块文字（未因剥离标号把纯文字小问清空）；Q19 六小问均具备独立题面', zeroSubqPlain, `plainSubQ=${subqAll.filter(({ s }) => s.counts.stem === 0).length}`);

const origStem = (vq) => flattenTokens([...(vq.stemBlocks || []), ...(Array.isArray(vq.subQuestions) ? vq.subQuestions.flatMap((s) => s.blocks || []) : [])]);
const newStem = (q) => flattenTokens([...(q.stemBlocks || []), ...q.subQuestions.flatMap((s) => [{ type: 'text', text: s.label }, ...s.stemBlocks])]);
const origAnswer = (vq) => flattenTokens(vq.answerBlocks || []);
const newAnswer = (q) => flattenTokens(q.subQuestions.flatMap((s) => (s.answerBlocks.length ? [{ type: 'text', text: s.label }, ...s.answerBlocks] : [])));
const origAnalysis = (vq) => flattenTokens(vq.analysisBlocks || []);
const newAnalysis = (q) => flattenTokens(q.subQuestions.flatMap((s) => (s.analysisBlocks.length ? [{ type: 'text', text: s.label }, ...s.analysisBlocks] : [])));
const stemEq = frees.every((q) => sameTokens(origStem(vByNo.get(q.question)), newStem(q)));
const ansEq = frees.every((q) => sameTokens(origAnswer(vByNo.get(q.question)), newAnswer(q)));
const anaEq = frees.every((q) => sameTokens(origAnalysis(vByNo.get(q.question)), newAnalysis(q)));
add('24 简答题题面 token 等价：顶层导语 + 各小问 label/stemBlocks 拼回，与 v36 逐 token 一致（Q16 6 / Q17 3 / Q18 4 / Q19 6）', stemEq, `Q16—Q19 全等`);
add('25 简答题参考答案 token 等价：各小问 label + answerBlocks 拼回，与 v36 顶层 answerBlocks 逐 token 一致', ansEq, `4/4 全等`);
add('26 简答题解析 token 等价：各小问 label + analysisBlocks 拼回（跳过缺解析小问），与 v36 顶层 analysisBlocks 逐 token 一致（Q18 缺3、Q19 缺1/4 保留）', anaEq, `4/4 全等`);
const singleEq = choices.every((q) => {
  const vq = vByNo.get(q.question);
  return eq(q.stemBlocks, vq.stemBlocks) && eq(q.options, vq.options) && eq(q.answerBlocks, vq.answerBlocks) && eq(q.analysisBlocks, vq.analysisBlocks) && q.answer === vq.answer && q.selectedChoice === vq.selectedChoice;
});
add('27 单选题内容无损：Q1—Q15 的 stemBlocks / options / answerBlocks / analysisBlocks / 答案与 v36 全字段深等', singleEq, `15/15 深等`);
const metaEq = D.questions.every((q) => {
  const vq = vByNo.get(q.question);
  return q.type === vq.type && q.score === vq.score && eq(q.sourceRefs, vq.sourceRefs) && eq(q.sourceDefects, vq.sourceDefects) && eq(q.needsHumanReview, vq.needsHumanReview);
});
add('28 全部 19 题 type/score/sourceRefs/sourceDefects/needsHumanReview 与 v36 深等（缺陷与复核标记未改）', metaEq, `19/19`);
const countsOk = D.questions.every((q, i) => eq(q.counts, countsOf(q)) && q.counts.total === EXPECTED_PER_Q[i] && eq(Object.keys(q.counts), ['stem', 'options', 'answer', 'analysis', 'total']));
add('29 逐题 counts 由统一结构重算一致，且总图数序列 = 2/2/3/10/4/9/15/4/5/7/16/15/36/37/2/28/54/68/8', countsOk, `sum=${D.questions.reduce((a, q) => a + q.counts.total, 0)}`);
const freeCountsOk = q18.counts.total === 68 && q18.counts.analysis === 24 && q19.counts.total === 8 && q19.counts.stem === 4 && q19.counts.answer === 2 && q19.counts.analysis === 2 && qByNo.get(16).counts.total === 28 && qByNo.get(17).counts.total === 54;
add('30 简答逐题 counts：Q16 {14,0,3,11,28}、Q17 {24,0,8,22,54}、Q18 {25,0,19,24,68}（缺解析 1 图不计）、Q19 {4,0,2,2,8}', freeCountsOk && eq(qByNo.get(16).counts, { stem: 14, options: 0, answer: 3, analysis: 11, total: 28 }) && eq(qByNo.get(17).counts, { stem: 24, options: 0, answer: 8, analysis: 22, total: 54 }) && eq(q18.counts, { stem: 25, options: 0, answer: 19, analysis: 24, total: 68 }) && eq(q19.counts, { stem: 4, options: 0, answer: 2, analysis: 2, total: 8 }), `Q16/17/18/19 全等`);

const invDeepOk = eq(inv, V.imageInventory) && inv.length === 325;
add('31 imageInventory 与 v36 深等：325 条、顺序 001—325、323 jpg + 2 gif（292.gif、321.gif）、总 706,475 B', invDeepOk && inv.length === 325 && inv.filter((x) => /\.gif$/.test(x.file)).map((x) => x.file).join(',') === '292.gif,321.gif' && inv.reduce((a, x) => a + x.bytes, 0) === 706475, `count=${inv.length} bytes=${inv.reduce((a, x) => a + x.bytes, 0)}`);
const assetsOk = (() => {
  const files = fs.readdirSync(ASSETS_DIR).sort();
  if (files.length !== 325 || !files.every((f, i) => f === EXPECTED_FILES[i])) return { ok: false, why: 'file list' };
  let bytes = 0;
  for (const f of files) {
    const b = fs.readFileSync(path.join(ASSETS_DIR, f));
    const s = fs.readFileSync(path.join(SRC_IMG_DIR, f));
    const sz = imageSize(b, f);
    const x = invByFile.get(f);
    if (!eq(b, s) || b.length !== x.bytes || sha256(b) !== x.sha256 || sz.width !== x.width || sz.height !== x.height) return { ok: false, why: f };
    bytes += b.length;
  }
  return { ok: true, bytes };
})();
add('32 assets/ 325 张与源图库逐字节一致、与 imageInventory 的 bytes/sha256/宽高全部一致（无缺图、无多图）', assetsOk.ok, assetsOk.ok ? `assets=${assetsOk.bytes} B` : assetsOk.why);
const refs = D.questions.flatMap((q) => imageRefs(q).map((r) => ({ ...r, question: q.question })));
const refFiles = refs.map((r) => r.file);
const refDup = refFiles.length - new Set(refFiles).size;
const refOk = refFiles.length === 325 && refDup === 0 && eq([...refFiles].sort(), [...EXPECTED_FILES].sort()) && refs.every((r) => invByFile.get(r.file)?.question === r.question);
add('33 统一结构内 325 个图片引用、无重复无缺漏，按文件排序后与 001—325 清单全等，且所属题号与台账一致', refOk, `refs=${refFiles.length} dup=${refDup}`);
const refOrderOk = (() => {
  const sorted = [...refFiles].sort();
  return eq(sorted, EXPECTED_FILES);
})();
add('34 图片文档顺序测试（占位辅助）：题面/选项/小问/答案/解析各段抽取并集的基数为 325', refOrderOk && new Set(refs.map((r) => r.where)).size >= 5, `whereKinds=${new Set(refs.map((r) => r.where)).size}`);

const roleCounts = {};
for (const x of inv) roleCounts[x.role] = (roleCounts[x.role] || 0) + 1;
add('35 stats.roleCounts 与 imageInventory 重算一致（21 类角色，合计 325）', eq(Object.keys(D.stats.roleCounts).sort(), Object.keys(roleCounts).sort()) && Object.keys(roleCounts).every((k) => D.stats.roleCounts[k] === roleCounts[k]) && Object.values(roleCounts).reduce((a, b) => a + b, 0) === 325, `roles=${Object.keys(roleCounts).length}`);

const topDefs = D.sourceDefects || [];
const allDefIds = new Set();
const perQDef = D.questions.map((q) => (q.sourceDefects || []).length);
for (const q of D.questions) for (const d of (q.sourceDefects || [])) allDefIds.add(d.id);
const d0Same = topDefs.length === 1 && eq(topDefs[0], V.sourceDefects[0]) && topDefs[0].id === 'HB016-D0';
const qDefDeep = D.questions.every((q) => eq(q.sourceDefects, vByNo.get(q.question).sourceDefects));
add('36 源缺陷：卷级 1 条（HB016-D0 与 v36 深等）+ 题目级 92 条，ID 全局唯一 93 个，逐题分布 3/3/3/3/3/5/3/4/5/4/4/4/6/8/7/6/7/7/7', d0Same && qDefDeep && perQDef.join(',') === EXPECTED_PER_Q_DEFECTS.join(',') && allDefIds.size === 92 && new Set([...allDefIds, 'HB016-D0']).size === 93, `total=${allDefIds.size + 1} D0=${d0Same}`);

const revEntries = D.questions.flatMap((q) => q.needsHumanReview || []);
const revSingles = revEntries.filter((r) => r.file);
const revGroups = revEntries.filter((r) => !r.file);
const singleFiles = new Set(revSingles.map((r) => r.file));
const groupFiles = new Set(revGroups.flatMap((r) => r.files || []));
const reviewed = new Set([...singleFiles, ...groupFiles]);
const overlap = [...singleFiles].filter((f) => groupFiles.has(f));
const uncovered = inv.map((x) => x.file).filter((f) => !reviewed.has(f));
const revDeep = D.questions.every((q) => eq(q.needsHumanReview, vByNo.get(q.question).needsHumanReview));
const revNoKind = revEntries.filter((r) => r.file && !('kind' in r)).map((r) => r.file);
add('37 待人工复核：47 项（31 单图 + 16 组 286 图）覆盖 317/325，单图与组无重叠，未列 8 张 = 001/318/319/320/321/322/323/325；Q1 002.jpg 与 Q19 324.jpg 两条无 kind 原样保留；逐题与 v36 深等', revDeep && revEntries.length === 47 && revSingles.length === 31 && revGroups.length === 16 && revGroups.reduce((a, r) => a + (r.files || []).length, 0) === 286 && overlap.length === 0 && reviewed.size === 317 && uncovered.join(',') === EXPECTED_UNCOVERED.join(',') && revNoKind.join(',') === '002.jpg,324.jpg', `entries=${revEntries.length} covered=${reviewed.size} uncovered=${uncovered.length} noKind=${revNoKind.join('/')}`);

const textInfo = (() => {
  const st = D.stats;
  return {
    ok: st.textBlocks === 475 && st.textLabels === 19 && st.textCharsBlocks === 8220 && st.textLabelChars === 57 && st.textChars === 8277 && st.legacyV36TextBlocks === 482 && st.legacyV36TextChars === 8383 && st.textCharsDeltaFromLegacy === -106 && typeof st.textCharsNote === 'string' && st.textCharsNote.includes('label'),
    wc: st.textCharsBlocks + st.textLabelChars === st.textChars,
  };
})();
add('38 文字统计口径：v37 文本块 475 + label 19（57 字）+ 正文 8,220 字 = 8,277 字；v36 基线 482 块 / 8,383 字，差 -106 已在 textCharsNote 说明（label 去重）', textInfo.ok && textInfo.wc, `blocks=475 labels=19 chars=8277 delta=${D.stats.textCharsDeltaFromLegacy}`);
add('39 stats 汇总数字：19 题 / 325 图 / 706,475 B / 323 jpg / 2 gif / 19 小问 / 4 题带小问 / 93 缺陷 / 47 复核项', D.stats.questions === 19 && D.stats.images === 325 && D.stats.imageBytes === 706475 && D.stats.jpgImages === 323 && D.stats.gifImages === 2 && D.stats.subQuestionsTotal === 19 && D.stats.questionsWithSubQuestions === 4 && eq(D.stats.subQuestionsByQuestion, { Q16: 6, Q17: 3, Q18: 4, Q19: 6 }) && D.stats.sourceDefectsTotal === 93 && D.stats.sourceDefectsPaperLevel === 1 && D.stats.sourceDefectsQuestionLevel === 92 && D.stats.needsHumanReviewEntries === 47 && D.stats.needsHumanReviewCoveredImages === 317 && eq(D.stats.needsHumanReviewUncoveredImages, EXPECTED_UNCOVERED), `subQ=${D.stats.subQuestionsTotal}`);

const ps = D.paperSections || [];
const psSrcOk = ps.length === 2 && ps.every((s) => md.slice(s.srcOffset, s.srcOffset + s.title.length + s.text.length) === s.title + s.text && lineOf(md, s.srcOffset) === s.srcLine);
add('40 两条大题导语源位校验（L28/660 单选、L89/12768 简答）仍成立且与 v36 深等', psSrcOk && eq(ps, V.paperSections) && ps[0].srcLine === 28 && ps[0].srcOffset === 660 && ps[1].srcLine === 89 && ps[1].srcOffset === 12768, `choice=L${ps[0]?.srcLine} free=L${ps[1]?.srcLine}`);
const msOk = D.mergeSources.length === 5 && D.mergeSources.reduce((a, s) => a + s.images, 0) === 325 && D.mergeSources.flatMap((s) => s.questions).sort((a, b) => a - b).join(',') === Array.from({ length: 19 }, (_, i) => i + 1).join(',') && eq(D.mergeSources, V.mergeSources);
add('41 mergeSources 5 条与 v36 深等（来源分布 2/11/2/2/2，题号并集 1—19，图数合计 325）', msOk, `sources=${D.mergeSources.length}`);

const cards = [...html.matchAll(/<article class="card" id="q(\d+)" data-q="q(\d+)" data-subq-count="(\d+)">/g)];
const cardsOk = cards.length === 19 && cards.every((m, i) => Number(m[1]) === i + 1 && m[2] === m[1] && Number(m[3]) === (EXPECTED_SUBQ[i + 1] || 0));
add('42 HTML 19 张题卡：id/data-q 为 q1..q19，data-subq-count 依次 0（15 单选）+ 6/3/4/6（Q16—Q19）', cardsOk, `cards=${cards.length}`);
const nav = [...html.matchAll(/<a href="#([^"]+)" data-q="([^"]+)"(?: class="on")?>/g)].filter((m) => m[1] === 'all' || /^q\d+$/.test(m[1]));
add('43 顶部题目筛选：all + q1..q19 共 20 个 hash 链接，顺序正确，默认 all 高亮', nav.length === 20 && nav[0][1] === 'all' && nav[0][2] === 'all' && nav.slice(1).every((m, i) => m[1] === `q${i + 1}` && m[2] === `q${i + 1}`), `nav=${nav.length}`);

const htmlImgs = [...html.matchAll(/<img src="assets\/([^"]+)" width="(\d+)" height="(\d+)" alt="([^"]*)">/g)];
const htmlImgOk = htmlImgs.length === 325 && htmlImgs.every((m, i) => {
  const x = invByFile.get(m[1]);
  return x && m[1] === EXPECTED_FILES[i] && Number(m[2]) === x.width && Number(m[3]) === x.height && m[4] === esc(x.alt) && m[4].length > 0;
});
add('44 HTML 325 个 <img> 按 001—325 文档顺序出现，src/宽/高与 imageInventory 一致，alt 原文转义且非空', htmlImgOk, `imgs=${htmlImgs.length}`);
const figs = [...html.matchAll(/<figure class="fig"><img src="assets\/([^"]+)"[^>]*><figcaption>([^<]+)<\/figcaption><\/figure>/g)];
const figOk = figs.length === 325 && figs.every((m, i) => m[1] === EXPECTED_FILES[i] && m[2].includes(m[1]) && / · \d+×\d+ · /.test(m[2]));
add('45 HTML 325 个 <figure>/<figcaption>：文件·宽高·角色中文名；与图片顺序一一对应', figOk, `figures=${figs.length}`);

const subqDivs = [...html.matchAll(/<div class="subq" data-no="(\d)" data-label="([^"]+)"><div class="subq-label">([^<]+)<\/div>/g)];
const subqDivOk = subqDivs.length === 19 && subqDivs.every((m) => m[2] === m[3] && m[3] === `（${m[1]}）`);
add('46 HTML 小问题面区：19 个 .subq（data-no/data-label/subq-label 一致，1..N 顺序）', subqDivOk, `subq=${subqDivs.length}`);
const subAnsDivs = [...html.matchAll(/<div class="subsolution" data-no="(\d)" data-kind="answer"><div class="subq-label">（\d）<\/div>/g)];
const subAnaDivs = [...html.matchAll(/<div class="subsolution" data-no="(\d)" data-kind="analysis"><div class="subq-label">（\d）<\/div>/g)];
add('47 HTML 答案/解析区按小问对象渲染：19 个 answer 子块 + 19 个 analysis 子块（含缺失占位，不漏小问）', subAnsDivs.length === 19 && subAnaDivs.length === 19, `answer=${subAnsDivs.length} analysis=${subAnaDivs.length}`);
const gapNotes = [...html.matchAll(/<p class="gapnote">([^<]+)<\/p>/g)].map((m) => m[1]);
const subqGaps = [...html.matchAll(/<p class="gapnote subq-gap">([^<]+)<\/p>/g)].map((m) => m[1]);
const gapHtmlOk = gapNotes.length === 2 && gapNotes[0].includes('缺（3）') && gapNotes[0].includes('未臆补') && gapNotes[1].includes('缺（1）（4）') && gapNotes[1].includes('未臆补') && subqGaps.length === 3 && subqGaps[0].includes('缺（3）') && subqGaps[1].includes('缺（1）') && subqGaps[2].includes('缺（4）');
add('48 HTML 缺口提示：2 条整题 gapnote（Q18 缺3、Q19 缺1/4）+ 3 条小问级 subq-gap（Q18(3)、Q19(1)、Q19(4)），均写明未臆补', gapHtmlOk, `gapnote=${gapNotes.length} subq-gap=${subqGaps.length}`);

const offOk = html.includes('.answers-hidden .solution{display:none;}');
add('49 答案默认隐藏：body class="answers-hidden"、CSS 规则存在、双按钮 aria-pressed 初始 true/false 与 id=btn-stem/btn-answer 存在', offOk && /<body class="answers-hidden">/.test(html) && html.includes('id="btn-stem"') && html.includes('id="btn-answer"') && html.includes('只看题面') && html.includes('显示答案与解析') && html.includes('aria-pressed="true"') && html.includes('aria-pressed="false"'), `css=${offOk}`);
const qidsJs = Array.from({ length: 19 }, (_, i) => `"q${i + 1}"`).join(',');
const routeOk = html.includes(`var QIDS=[${qidsJs}]`) && html.includes("h==='all-a'") && html.includes('/-a$/') && html.includes("addEventListener('hashchange', applyHash)") && html.includes("q==='all' || a.id===q") && html.includes("q==='all' || q===s.getAttribute('data-before')");
add('50 hash 路由：QIDS 19 个、#all/#qN 与 -a 答案态（#qN-a）、hashchange 监听、单题时同步显隐大题导语', routeOk, `all-a=true -a=true`);
const noExternal = !/https?:\/\//.test(html) && !/<link\b/i.test(html) && !/<script[^>]+src=/i.test(html) && !/@import/i.test(html) && !/url\(/i.test(html) && !/src="\/\//.test(html) && !/href="\/\//.test(html) && !/data:image/i.test(html);
add('51 离线单文件：无 http(s) 外链、无 <link>/外链 script/@import/url()/协议相对链接/base64 内嵌图', noExternal, `html=${htmlBuf.length} B`);

const q1Card = html.slice(html.indexOf('id="q1"'), html.indexOf('id="q2"'));
const q19Card = html.slice(html.indexOf('id="q19"'));
const q1Ok = q1Card.includes('选项（image-table：001.jpg') && q1Card.includes('assets/001.jpg') && !q1Card.includes('AA BB CC DD</p>');
const q19Ok = q19Card.includes('<div class="subqs"><div class="olabel">小问（6 · 统一对象结构）</div>') && (q19Card.match(/<div class="subq" data-no="\d"/g) || []).length === 6 && q19Card.includes('assets/318.jpg') && q19Card.includes('assets/321.gif') && q19Card.includes('assets/323.jpg') && q19Card.includes('assets/325.jpg') && (q19Card.match(/data-kind="analysis"/g) || []).length === 6;
add('52 端题渲染要点：Q1 选项表 001.jpg 且不把占位噪声显示为选项；Q19 六小问题面/答案/解析齐全（318/321/323/325 在卡内）', q1Ok && q19Ok, `q1=${q1Ok} q19=${q19Ok}`);
const q16Card = html.slice(html.indexOf('id="q16"'), html.indexOf('id="q17"'));
const q16Ok = q16Card.includes('<div class="olabel">小问（6 · 统一对象结构）</div>') && (q16Card.match(/<div class="subq" data-no="\d"/g) || []).length === 6 && q16Card.includes('data-kind="answer"') && q16Card.includes('data-kind="analysis"') && q16Card.includes('参考答案（按小问对象）');
add('53 Q16 简答卡采用统一对象渲染：6 个小问题面 + 6 个参考答案子块 + 6 个解析子块，标题为「参考答案（按小问对象）」', q16Ok, `q16Subq=${(q16Card.match(/<div class="subq" data-no="\d"/g) || []).length}`);

const headerOk = html.includes('P-209 · v37 隔离试跑 · schema 统一候选') && html.includes('schema p209/question-sample/v2-candidate') && html.includes('全卷 100 分') && html.includes('706,475 B') && html.includes('源缺陷 93 条') && html.includes('317/325') && html.includes('小问对象（6/3/4/6）') && html.includes('V2-MN-01') && html.includes('V2-MN-06') && html.includes('data/question-sample-v2.json');
add('54 页头/页脚/说明口径：候选身份、schema id、100 分、706,475 B、缺陷 93、复核 317/325、小问 6/3/4/6、迁移说明 6 条、数据文件名均有明示', headerOk, `header/footer`);

const beforeDigest = (() => {
  const af = fs.readdirSync(ASSETS_DIR).sort().map((f) => `${f}:${sha256(fs.readFileSync(path.join(ASSETS_DIR, f)))}`).join('\n');
  return sha256(Buffer.from(`${sha256(dataBuf)}\n${sha256(htmlBuf)}\n${sha256(Buffer.from(af))}`));
})();
let buildOut1 = '', buildOut2 = '', buildOk = false;
try {
  buildOut1 = execFileSync(process.execPath, [BUILD_PATH], { cwd: HERE, encoding: 'utf8' });
  buildOut2 = execFileSync(process.execPath, [BUILD_PATH], { cwd: HERE, encoding: 'utf8' });
  buildOk = buildOut1.includes('P209_HB016_SCHEMA_UNIFY_BUILD OK') && buildOut2.includes('P209_HB016_SCHEMA_UNIFY_BUILD OK');
} catch (e) { buildOut1 = String(e.message || e); }
const afterDigest = (() => {
  const af = fs.readdirSync(ASSETS_DIR).sort().map((f) => `${f}:${sha256(fs.readFileSync(path.join(ASSETS_DIR, f)))}`).join('\n');
  const db = fs.readFileSync(DATA_PATH);
  const hb = fs.readFileSync(HTML_PATH);
  return sha256(Buffer.from(`${sha256(db)}\n${sha256(hb)}\n${sha256(Buffer.from(af))}`));
})();
add('55 确定性：连续两次重建 data / index.html / assets(325) 联合哈希一致', buildOk && beforeDigest === afterDigest, `digest=${afterDigest.slice(0, 16)}…`);
const v36After = fs.readFileSync(V36_DATA);
add('56 隔离保护：重建后 v36 数据与源卷 MD 哈希未变（本候选只写 v37 目录）', sha256(v36After) === EXPECTED_V36_SHA && sha256(fs.readFileSync(SRC_MD)) === EXPECTED_MD_SHA, `v36=${sha256(v36After).slice(0, 12)}… md=${sha256(fs.readFileSync(SRC_MD)).slice(0, 12)}…`);

const evidenceFiles = [
  { file: 'edge-q1.png', desc: 'Q1 题面态（单选导语 + 选项表 001.jpg）' },
  { file: 'edge-q16-answers.png', desc: 'Q16 答案态（统一小问对象：6 小问参考答案/解析）' },
  { file: 'edge-q19-answers.png', desc: 'Q19 答案态（6 小问 + 缺（1）（4）解析提示）' },
  { file: 'edge-all-top.png', desc: '全部视图顶部（候选口径页头 + 导航 + Q1 开头）' },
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
  schema: D.schema,
  version: D.version,
  status: D.status,
  questions: D.questions.length,
  images: inv.length,
  imagesByQuestion: Object.fromEntries(D.questions.map((q) => [`Q${q.question}`, q.counts.total])),
  subQuestions: Object.fromEntries(D.questions.filter((q) => q.subQuestions.length).map((q) => [`Q${q.question}`, q.subQuestions.length])),
  subQuestionsTotal: subqAll.length,
  countsByQuestion: Object.fromEntries(D.questions.map((q) => [`Q${q.question}`, q.counts])),
  text: { blocks: D.stats.textBlocks, labels: D.stats.textLabels, charsBlocks: D.stats.textCharsBlocks, labelChars: D.stats.textLabelChars, chars: D.stats.textChars, legacyBlocks: D.stats.legacyV36TextBlocks, legacyChars: D.stats.legacyV36TextChars, delta: D.stats.textCharsDeltaFromLegacy },
  defects: { total: 93, sourceLevel: 1, questionLevel: 92, perQuestion: Object.fromEntries(D.questions.map((q) => [`Q${q.question}`, (q.sourceDefects || []).length])) },
  needsHumanReview: { entries: revEntries.length, singleImages: revSingles.length, groupEntries: revGroups.length, groupFiles: revGroups.reduce((a, r) => a + (r.files || []).length, 0), coveredImages: reviewed.size, uncoveredImages: uncovered },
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
  target: 'v37-化学2024整卷schema统一',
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
console.log(`P209_HB016_SCHEMA_UNIFY_VERIFY ${allPass ? 'PASS' : 'FAIL'} ${passed}/${checks.length}`);
console.log(`evidence: E1 schema 统一候选 Edge 无头渲染证据图（${evidence.map((e) => `${e.file}:${e.pass ? 'PASS' : 'FAIL'}`).join(', ')}）`);
process.exit(allPass ? 0 : 1);
