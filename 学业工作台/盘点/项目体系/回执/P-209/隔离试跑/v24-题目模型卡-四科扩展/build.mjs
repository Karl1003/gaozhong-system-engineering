import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '../../../../../../../');
const V19_PATH = path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const OUT_DIR = path.join(DIR, 'data');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const trimPeriod = (value) => String(value || '').replace(/[。.\s]+$/u, '');
const nonEmpty = (value) => typeof value === 'string' && value.trim().length > 0;
const nonEmptyList = (value, min = 1) => Array.isArray(value) && value.length >= min && value.every(nonEmpty);

const SUBJECTS = [
  { name: '化学', code: 'HX', prefix: 'hx' },
  { name: '生物', code: 'SW', prefix: 'sw' },
  { name: '语文', code: 'YW', prefix: 'yw' },
  { name: '英语', code: 'YY', prefix: 'yy' }
];

const v19Buf = fs.readFileSync(V19_PATH);
const v19Sha = sha256(v19Buf);
const v19 = JSON.parse(v19Buf.toString('utf8').replace(/^\uFEFF/, ''));
const sourceQuestions = Array.isArray(v19.questionCards) ? v19.questionCards : [];
const failures = [];
const fail = (message) => failures.push(message);

const modelCards = [];
for (const subject of SUBJECTS) {
  const cards = sourceQuestions.filter((item) => item.subject === subject.name);
  let index = 0;
  for (const first of cards) {
    index += 1;
    const short = first.short || first.knowledge || first.id;
    const name = short;
    const signal = trimPeriod(first.logic && first.logic.signal ? first.logic.signal : '');
    const sp = first.sentenceParts || {};
    const lg = first.logic || {};
    const exclude = trimPeriod(sp.exclude || '');
    const boundary = exclude || `若第一反应不是「${first.toolName}」，说明走错模型。`;
    const id = `MD-${subject.code}-${String(index).padStart(2, '0')}`;
    const modelKey = `${subject.prefix}-model-${String(index).padStart(2, '0')}`;
    const items = [first];
    modelCards.push({
      id,
      subject: subject.name,
      subjectCode: subject.code,
      modelKey,
      name,
      familyId: `${subject.prefix}-${String(index).padStart(2, '0')}`,
      familyName: short.includes('·') ? short.split('·')[0] : short,
      questionIds: [first.id],
      questionNums: [first.n],
      knowledge: first.knowledge,
      short,
      toolName: first.toolName,
      aliases: [first.knowledge].filter((value) => value && value !== name),
      typeCardId: first.typeCardId || '',
      compositeIds: first.compositeIds || [],
      see: first.see || [],
      think: first.think,
      basis: first.basis,
      sentenceParts: {
        recognize: `看到「${signal}」，先想题目模型「${name}」。`,
        judge: sp.judge || `发现「${lg.criterion || ''}」，就选工具「${first.toolName}」。`,
        exclude
      },
      logic: {
        signal,
        model: name,
        tool: first.toolName,
        criterion: lg.criterion || '',
        boundary,
        check: first.answerCheck || lg.check || ''
      },
      steps: first.steps || [],
      answerForm: first.answerForm,
      answerCheck: first.answerCheck,
      pitfalls: first.pitfalls || [],
      reviewStatus: 'draft',
      source: {
        questionCardId: first.id,
        sourceKind: 'v19-question-card',
        sourceFile: '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json',
        questionCardSha256: v19Sha
      }
    });
  }
}

const expectedTotal = SUBJECTS.reduce((sum, subject) => sum + sourceQuestions.filter((item) => item.subject === subject.name).length, 0);
const coveredQuestions = modelCards.flatMap((card) => card.questionIds);
const coveredSet = new Set(coveredQuestions);
const expectedIds = sourceQuestions.filter((item) => SUBJECTS.some((subject) => subject.name === item.subject)).map((item) => item.id);
const ids = new Set();
const keys = new Set();
for (const card of modelCards) {
  if (ids.has(card.id)) fail(`${card.id}: duplicate id`);
  if (keys.has(card.modelKey)) fail(`${card.id}: duplicate modelKey`);
  ids.add(card.id);
  keys.add(card.modelKey);
  if (!nonEmpty(card.name) || !nonEmpty(card.familyName) || !nonEmpty(card.knowledge)) fail(`${card.id}: name/family/knowledge empty`);
  if (!nonEmptyList(card.questionIds)) fail(`${card.id}: questionIds empty`);
  if (!nonEmptyList(card.see, 2)) fail(`${card.id}: see <2`);
  if (!nonEmptyList(card.steps, 2)) fail(`${card.id}: steps <2`);
  if (!nonEmptyList(card.pitfalls, 2)) fail(`${card.id}: pitfalls <2`);
  if (!nonEmpty(card.answerForm) || !nonEmpty(card.answerCheck)) fail(`${card.id}: answer fields empty`);
  const parts = card.sentenceParts;
  if (!nonEmpty(parts.recognize) || !nonEmpty(parts.judge) || !nonEmpty(parts.exclude)) fail(`${card.id}: sentenceParts empty`);
  if (!parts.recognize.includes('看到') || !parts.judge.includes('发现') || !parts.exclude.includes('若')) fail(`${card.id}: sentence pattern`);
  const logic = card.logic;
  if (!nonEmpty(logic.signal) || !nonEmpty(logic.model) || !nonEmpty(logic.tool) || !nonEmpty(logic.criterion) || !nonEmpty(logic.boundary) || !nonEmpty(logic.check)) fail(`${card.id}: logic incomplete`);
  if (card.reviewStatus !== 'draft') fail(`${card.id}: reviewStatus must be draft`);
}
if (coveredQuestions.length !== expectedIds.length) fail(`covered ${coveredQuestions.length} vs expected ${expectedIds.length}`);
if (expectedIds.some((id) => !coveredSet.has(id))) fail('missing question coverage');
if (JSON.stringify(modelCards).includes('待核')) fail('contains 待核');

const subjectStats = SUBJECTS.map((subject) => {
  const cards = modelCards.filter((card) => card.subjectCode === subject.code);
  const questionCount = cards.reduce((sum, card) => sum + card.questionIds.length, 0);
  return { subject: subject.name, subjectCode: subject.code, questionCount, modelCount: cards.length, familyCount: new Set(cards.map((card) => card.familyName)).size };
});
const stats = {
  subjects: SUBJECTS.length,
  questions: expectedTotal,
  modelCards: modelCards.length,
  families: new Set(modelCards.map((card) => card.subjectCode + ':' + card.familyName)).size,
  compositeLinkedQuestions: sourceQuestions.filter((item) => expectedIds.includes(item.id) && (item.compositeIds || []).length > 0).length,
  draftOnly: modelCards.every((card) => card.reviewStatus === 'draft'),
  subjectStats
};
const payload = {
  schema: 'p209/exam-model-card-layer/v1',
  version: 'v1.1-extended-4subjects',
  title: '题目模型卡·化学/生物/语文/英语130题扩展草案',
  generatedAt: '2026-12-31',
  reviewStatus: 'draft',
  note: '从 v19 真题判断卡逐题扩展的隔离草案，一题一卡（同短名英语题保留分卡），全部 draft，未并入正式.',
  sources: {
    v19Path: '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json',
    v19Sha256: v19Sha,
    v19Schema: v19.schema,
    v19Version: v19.version
  },
  stats,
  families: [...new Set(modelCards.map((card) => card.subjectCode + ':' + card.familyName))].map((key) => {
    const [subjectCode, name] = key.split(':');
    const cards = modelCards.filter((card) => card.subjectCode === subjectCode && card.familyName === name);
    return { id: subjectCode.toLowerCase() + '-' + name, subjectCode, name, modelIds: cards.map((card) => card.id) };
  }),
  modelCards
};

fs.mkdirSync(OUT_DIR, { recursive: true });
const jsonText = JSON.stringify(payload, null, 2) + '\n';
const jsonPath = path.join(OUT_DIR, '题目模型卡四科扩展-v1.json');
fs.writeFileSync(jsonPath, jsonText, 'utf8');
const report = {
  ok: failures.length === 0,
  generatedAt: '2026-12-31',
  failures,
  schema: payload.schema,
  version: payload.version,
  stats,
  sourceSha256: v19Sha,
  dataSha256: sha256(Buffer.from(jsonText, 'utf8')),
  bytes: Buffer.byteLength(jsonText, 'utf8')
};
fs.writeFileSync(path.join(DIR, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exit(1);
