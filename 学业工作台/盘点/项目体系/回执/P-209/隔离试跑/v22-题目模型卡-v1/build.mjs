import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { FAMILIES, MODEL_CATALOG } from './catalog.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '../../../../../../..');
const P209 = path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-209/隔离试跑');
const V19_PATH = path.join(P209, 'v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const WL_PATH = path.join(P209, '物理15题判断卡-v1/data/物理15题判断卡-v1.json');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const v19Buf = fs.readFileSync(V19_PATH);
const wlBuf = fs.readFileSync(WL_PATH);
const v19 = JSON.parse(v19Buf.toString('utf8'));
const wl = JSON.parse(wlBuf.toString('utf8'));
const familyById = Object.fromEntries(FAMILIES.map((f) => [f.id, f]));

const mathQuestions = v19.questionCards.filter((q) => q.subjectCode === 'SX');
const physicsQuestions = wl.questionCards;
const sourceByQuestion = {};
for (const q of mathQuestions) sourceByQuestion[q.id] = { source: 'math', card: q };
for (const q of physicsQuestions) sourceByQuestion[q.id] = { source: 'physics', card: q };

const trimPeriod = (s) => String(s || '').replace(/[。.\s]+$/u, '');
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;
const nonEmptyList = (v, min = 1) => Array.isArray(v) && v.length >= min && v.every(nonEmpty);

const failures = [];
const fail = (msg) => failures.push(msg);

const modelCards = MODEL_CATALOG.map((entry) => {
  const fam = familyById[entry.familyId];
  if (!fam) { fail(`${entry.id}: unknown family ${entry.familyId}`); return null; }
  if (fam.subjectCode !== entry.subjectCode) fail(`${entry.id}: subject/family mismatch`);
  if (!Array.isArray(entry.questionIds) || entry.questionIds.length === 0) { fail(`${entry.id}: no questionIds`); return null; }
  const sources = entry.questionIds.map((qid) => sourceByQuestion[qid]);
  if (sources.some((s) => !s)) { fail(`${entry.id}: missing source question`); return null; }
  const first = sources[0].card;
  const queryIds = sources.map((s) => s.card.id);
  const compositeIds = [...new Set(sources.flatMap((s) => s.card.compositeIds || []))];
  const sp = first.sentenceParts || {};
  const lg = first.logic || {};
  const rawSignal = String(lg.signal || sp.recognize || '');
  const lead = /^看到/u.test(rawSignal) ? rawSignal : `看到${rawSignal}`;
  const recognize = `${trimPeriod(lead)}，先想题目模型「${entry.name}」。`;
  const judge = sp.judge || '';
  const exclude = sp.exclude || '';
  const steps = sources.flatMap((s) => s.card.steps || []);
  const pitfalls = [...new Set(sources.flatMap((s) => s.card.pitfalls || []))];
  const see = [...new Set(sources.flatMap((s) => s.card.see || []))];
  return {
    id: entry.id,
    subject: fam.subject,
    subjectCode: entry.subjectCode,
    modelKey: entry.modelKey,
    name: entry.name,
    familyId: fam.id,
    familyName: fam.name,
    questionIds: queryIds,
    questionNums: sources.map((s) => s.card.n),
    knowledge: first.knowledge,
    short: first.short,
    toolName: first.toolName,
    aliases: entry.aliases || [],
    typeCardId: first.typeCardId,
    compositeIds,
    see,
    think: first.think,
    basis: first.basis,
    sentenceParts: { recognize, judge, exclude },
    logic: {
      signal: lg.signal || '',
      model: entry.name,
      tool: lg.tool || first.toolName || '',
      criterion: lg.criterion || '',
      boundary: entry.boundary,
      check: lg.check || first.answerCheck || ''
    },
    steps,
    answerForm: first.answerForm,
    answerCheck: first.answerCheck,
    pitfalls,
    reviewStatus: 'draft',
    source: {
      questionCardId: first.id,
      sourceKind: sources.length === 1 ? sources[0].source : 'mixed',
      sourceFile: first.sourceFile || '',
      questionCardSha256: sources.length === 1 && sources[0].source === 'math' ? sha256(v19Buf) : sources[0].source === 'physics' ? sha256(wlBuf) : ''
    }
  };
}).filter(Boolean);

const modelIds = new Set();
const modelKeys = new Set();
for (const c of modelCards) {
  if (modelIds.has(c.id)) fail(`duplicate model id ${c.id}`);
  if (modelKeys.has(c.modelKey)) fail(`duplicate modelKey ${c.modelKey}`);
  modelIds.add(c.id);
  modelKeys.add(c.modelKey);
  if (!nonEmpty(c.name) || !nonEmpty(c.modelKey) || !nonEmpty(c.familyName)) fail(`${c.id}: name/key/family empty`);
  if (!nonEmptyList(c.questionIds) || !Array.isArray(c.questionNums) || c.questionNums.length === 0) fail(`${c.id}: question refs`);
  if (!nonEmpty(c.knowledge) || !nonEmpty(c.short) || !nonEmpty(c.toolName)) fail(`${c.id}: knowledge/tool empty`);
  if (!nonEmpty(c.think) || !nonEmpty(c.basis)) fail(`${c.id}: think/basis empty`);
  if (!nonEmpty(c.answerForm) || !nonEmpty(c.answerCheck)) fail(`${c.id}: answer fields empty`);
  if (!nonEmptyList(c.see, 2)) fail(`${c.id}: see <2`);
  if (!nonEmptyList(c.steps, 2)) fail(`${c.id}: steps <2`);
  if (!nonEmptyList(c.pitfalls, 2)) fail(`${c.id}: pitfalls <2`);
  if (!nonEmpty(c.logic.signal) || !nonEmpty(c.logic.criterion) || !nonEmpty(c.logic.boundary) || !nonEmpty(c.logic.check)) fail(`${c.id}: logic incomplete`);
  const sp = c.sentenceParts;
  if (!nonEmpty(sp.recognize) || !nonEmpty(sp.judge) || !nonEmpty(sp.exclude)) fail(`${c.id}: sentenceParts missing`);
  if (!sp.recognize.includes('看到') || !sp.judge.includes('发现') || !sp.exclude.includes('若')) fail(`${c.id}: sentence phrase mismatch`);
  if (c.reviewStatus !== 'draft') fail(`${c.id}: reviewStatus must be draft`);
  if (JSON.stringify(c).includes('待核')) fail(`${c.id}: contains 待核`);
}

const covered = modelCards.flatMap((c) => c.questionIds);
const expectedIds = [...mathQuestions.map((q) => q.id), ...physicsQuestions.map((q) => q.id)];
const coveredSet = new Set(covered);
if (covered.length !== coveredSet.size) fail('question covered more than once');
for (const id of expectedIds) if (!coveredSet.has(id)) fail(`uncovered question ${id}`);
for (const id of covered) if (!expectedIds.includes(id)) fail(`unknown question ${id}`);
for (const c of modelCards) {
  for (const qid of c.questionIds) {
    const src = sourceByQuestion[qid].card;
    if (JSON.stringify(c.compositeIds) !== JSON.stringify(src.compositeIds || [])) fail(`${c.id}: compositeIds mismatch with ${qid}`);
    if (c.typeCardId !== src.typeCardId) fail(`${c.id}: typeCardId mismatch with ${qid}`);
  }
}

const typeIds = new Set(v19.typeCards.map((c) => c.id));
const mathCompositeIds = new Set(v19.compositeCards.map((c) => c.id));
const wlCompositeIds = new Set(wl.compositeCards.map((c) => c.id));
for (const c of modelCards) {
  if (!typeIds.has(c.typeCardId)) fail(`${c.id}: typeCardId not in v19 typeCards`);
  for (const cid of c.compositeIds) {
    const pool = c.subjectCode === 'SX' ? mathCompositeIds : wlCompositeIds;
    if (!pool.has(cid)) fail(`${c.id}: compositeId ${cid} missing in source`);
  }
}

const familyStats = FAMILIES.map((f) => {
  const cards = modelCards.filter((c) => c.familyId === f.id);
  return { ...f, count: cards.length, cardIds: cards.map((c) => c.id) };
});
for (const f of familyStats) if (f.count === 0) fail(`empty family ${f.id}`);
if (familyStats.reduce((n, f) => n + f.count, 0) !== modelCards.length) fail('family count mismatch');

const subjectStats = {
  SX: { name: '数学', count: modelCards.filter((c) => c.subjectCode === 'SX').length },
  WL: { name: '物理', count: modelCards.filter((c) => c.subjectCode === 'WL').length }
};
if (subjectStats.SX.count !== 19) fail(`math model count ${subjectStats.SX.count}`);
if (subjectStats.WL.count !== 15) fail(`physics model count ${subjectStats.WL.count}`);
if (modelCards.length !== 34) fail(`total model count ${modelCards.length}`);

const stats = {
  modelCards: modelCards.length,
  subjects: subjectStats,
  families: familyStats.length,
  compositeLinkedQuestions: modelCards.filter((c) => c.compositeIds.length > 0).length,
  singlePointModels: modelCards.filter((c) => c.compositeIds.length === 0).length,
  linkedTypeCards: new Set(modelCards.map((c) => c.typeCardId)).size,
  linkedCompositeCards: new Set(modelCards.flatMap((c) => c.compositeIds)).size,
  sourceQuestions: expectedIds.length
};

const checks = {
  catalogCount: modelCards.length === MODEL_CATALOG.length && modelCards.length === 34,
  subjectsCovered: subjectStats.SX.count === 19 && subjectStats.WL.count === 15,
  questionsExactOnce: failures.every((x) => !x.startsWith('question covered') && !x.startsWith('uncovered') && !x.startsWith('unknown question')),
  familiesComplete: familyStats.every((f) => f.count > 0) && familyStats.reduce((n, f) => n + f.count, 0) === modelCards.length,
  fieldsComplete: failures.every((x) => !x.includes(': logic') && !x.includes(': sentenceParts') && !x.includes(': knowledge') && !x.includes(': think') && !x.includes(': answer') && !x.includes(': see') && !x.includes(': steps') && !x.includes(': pitfalls') && !x.includes(': name')),
  sentencesPattern: failures.every((x) => !x.includes('sentence phrase')),
  linksValid: failures.every((x) => !x.includes('typeCard') && !x.includes('composite') && !x.includes('family')),
  reviewStatusDraft: modelCards.every((c) => c.reviewStatus === 'draft'),
  noPendingMark: modelCards.every((c) => !JSON.stringify(c).includes('待核')),
  sourceShasLocked: sha256(v19Buf) === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783' && sha256(wlBuf) === '15769ed89f457fa0fa703597b0fcfc449e3b0671733beda49443061d05e919f2'
};
if (failures.length) checks.failureList = failures;

const out = {
  schema: 'p209/exam-model-card-layer/v1',
  version: 'v1.0',
  title: '2026 湖北高考数学19题+物理15题 题目模型卡层（隔离草案）',
  generatedAt: '2026-12-31',
  reviewStatus: 'draft',
  note: '全部为从2026湖北卷真题反推的题目模型卡草案·未教师审定；模型卡不替代题型卡、复合卡、考点卡与真题卡。',
  sources: {
    math: {
      path: '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json',
      sha256: sha256(v19Buf)
    },
    physics: {
      path: '隔离试跑/物理15题判断卡-v1/data/物理15题判断卡-v1.json',
      sha256: sha256(wlBuf)
    }
  },
  stats,
  families: familyStats.map((f) => ({ id: f.id, subjectCode: f.subjectCode, subject: f.subject, name: f.name, count: f.count, cardIds: f.cardIds })),
  modelCards
};

const dataDir = path.join(DIR, 'data');
fs.mkdirSync(dataDir, { recursive: true });
const outPath = path.join(dataDir, '题目模型卡-v1.json');
const json = JSON.stringify(out, null, 2) + '\n';
fs.writeFileSync(outPath, json, 'utf8');
const outSha = sha256(Buffer.from(json, 'utf8'));

const bySubject = (code) => modelCards.filter((c) => c.subjectCode === code);
const row = (c) => `| ${c.id} | ${c.name} | ${c.questionNums.join('、')} | ${c.knowledge} | ${c.toolName} | ${c.typeCardId} | ${c.compositeIds.length ? c.compositeIds.join('、') : '单点'} |`;
const md = `# 2026 湖北高考数学19题+物理15题 题目模型卡总表（隔离草案 v1）

> 全部为规则草案·未教师审定；从 2026 湖北卷真题反推的“具体题目模型”层，不替代 30 张卷面题型卡、考点卡、复合卡与真题卡。

- 数据：\`data/题目模型卡-v1.json\`（SHA-256 \`${outSha}\`）
- 规模：模型卡 ${stats.modelCards} 张（数学 ${stats.subjects.SX.count} / 物理 ${stats.subjects.WL.count}）；模型族 ${stats.families} 个；挂复合考法 ${stats.compositeLinkedQuestions} 张（数学 10 / 物理 7）；单点模型 ${stats.singlePointModels} 张
- 口径：每张卡按“看到…先想模型…／发现…就判…／若…改走…”写；同卷 34 题按具体模型去重后为 34 张，后续跨卷同模型可把多题并入同卡 \`questionIds\`

## 模型族分布

| 学科 | 模型族 | 卡数 | 模型卡 |
| --- | --- | ---: | --- |
${familyStats.map((f) => `| ${f.subject} | ${f.name} | ${f.count} | ${f.cardIds.join('、')} |`).join('\n')}

## 数学 19 题

| 模型卡 | 模型名 | 题号 | 知识点 | 工具 | 题型卡 | 复合卡 |
| --- | --- | ---: | --- | --- | --- | --- |
${bySubject('SX').map(row).join('\n')}

## 物理 15 题

| 模型卡 | 模型名 | 题号 | 知识点 | 工具 | 题型卡 | 复合卡 |
| --- | --- | ---: | --- | --- | --- | --- |
${bySubject('WL').map(row).join('\n')}

## 来源与边界

- 数学 19 题来源：\`v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json\`（SHA-256 \`${sha256(v19Buf)}\`）的 \`questionCards\`。
- 物理 15 题来源：\`物理15题判断卡-v1/data/物理15题判断卡-v1.json\`（SHA-256 \`${sha256(wlBuf)}\`）的 \`questionCards\`。
- 边界：本目录只在 \`隔离试跑/\` 落盘；正式 \`prototype/v2-split\` v1.6 只读消费本目录数学 19 张模型卡，不反向修改本目录；未改 \`content/\`、\`应用/\`、\`法/\`、\`项目总表.json\` 与 P-200 文件；不部署不打包。
- 仍缺：教师审定 0 张；其余四科 130 题（化学 19 / 生物 22 / 英语 67 / 语文 22）模型卡待扩；物理 15 张模型卡暂留本隔离层，正式入口当前只接入数学 19 张。
`;

fs.writeFileSync(path.join(DIR, 'README.md'), md, 'utf8');
fs.writeFileSync(path.join(DIR, '模型卡总表.md'), md, 'utf8');

const report = {
  schema: 'p209-model-cards-build/v1',
  date: '2026-12-31',
  ok: failures.length === 0 && Object.values(checks).every(Boolean),
  checks,
  stats,
  outputSha256: outSha,
  sources: out.sources,
  ids: modelCards.map((c) => c.id)
};
fs.writeFileSync(path.join(DIR, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
if (!report.ok) {
  console.error('MODEL_CARDS_BUILD_FAIL');
  console.error(failures.slice(0, 20).join('\n'));
  console.error(JSON.stringify(checks, null, 2));
  process.exit(1);
}
console.log(`MODEL_CARDS_BUILD_PASS cards=${stats.modelCards} families=${stats.families} compositeLinked=${stats.compositeLinkedQuestions} sha=${outSha.slice(0, 12)}`);
