import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '../../../../../../../');
const DATA_PATH = path.join(DIR, 'data/题目模型卡四科扩展-v1.json');
const REPORT_PATH = path.join(DIR, 'build-report.json');
const V19_PATH = path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const dataBuf = fs.readFileSync(DATA_PATH);
const data = JSON.parse(dataBuf.toString('utf8'));
const report = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
const v19 = JSON.parse(fs.readFileSync(V19_PATH, 'utf8').replace(/^\uFEFF/, ''));
const v19Sha = sha256(fs.readFileSync(V19_PATH));
const cards = data.modelCards || [];
const expectedQuestions = v19.questionCards.filter((item) => ['化学', '生物', '语文', '英语'].includes(item.subject));
const expectedIds = expectedQuestions.map((item) => item.id).sort();
const coveredIds = cards.flatMap((card) => card.questionIds).sort();
const assertions = [];
const add = (name, ok, detail) => assertions.push({ name, ok: Boolean(ok), detail: detail === undefined ? '' : detail });
const nonEmpty = (value) => typeof value === 'string' && value.trim().length > 0;

add('schema', data.schema === 'p209/exam-model-card-layer/v1', data.schema);
add('version', data.version === 'v1.1-extended-4subjects', data.version);
add('source-sha', data.sources.v19Sha256 === v19Sha && v19Sha === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783', v19Sha);
add('data-sha', report.dataSha256 === sha256(dataBuf), report.dataSha256);
add('report-ok', report.ok === true && Array.isArray(report.failures) && report.failures.length === 0, report.failures);
add('count-130', cards.length === 130 && data.stats.modelCards === 130, cards.length);
add('questions-130', expectedIds.length === 130 && coveredIds.length === 130, expectedIds.length);
add('coverage-exact', JSON.stringify(coveredIds) === JSON.stringify(expectedIds), coveredIds.length);
add('subject-counts', JSON.stringify(data.stats.subjectStats.map((item) => [item.subjectCode, item.questionCount, item.modelCount])) === JSON.stringify([['HX', 19, 19], ['SW', 22, 22], ['YW', 22, 22], ['YY', 67, 67]]), data.stats.subjectStats);
add('unique-ids', new Set(cards.map((card) => card.id)).size === cards.length, new Set(cards.map((card) => card.id)).size);
add('unique-keys', new Set(cards.map((card) => card.modelKey)).size === cards.length, new Set(cards.map((card) => card.modelKey)).size);
add('one-question-per-card', cards.every((card) => Array.isArray(card.questionIds) && card.questionIds.length === 1), cards.length);
add('draft-only', cards.every((card) => card.reviewStatus === 'draft') && data.reviewStatus === 'draft' && data.stats.draftOnly === true, true);
add('no-pending', !JSON.stringify(data).includes('待核'), true);
add('sentence-pattern', cards.every((card) => card.sentenceParts.recognize.includes('看到') && card.sentenceParts.judge.includes('发现') && card.sentenceParts.exclude.includes('若')), cards.length);
add('logic-complete', cards.every((card) => ['signal', 'model', 'tool', 'criterion', 'boundary', 'check'].every((key) => nonEmpty(card.logic[key]))), cards.length);
add('model-name', cards.every((card) => nonEmpty(card.name) && nonEmpty(card.familyName) && nonEmpty(card.knowledge) && nonEmpty(card.toolName)), cards.length);
add('steps-pitfalls-see', cards.every((card) => card.steps.length >= 2 && card.pitfalls.length >= 2 && card.see.length >= 2), cards.filter((card) => card.steps.length < 2 || card.pitfalls.length < 2 || card.see.length < 2).map((card) => card.id));
add('source-card-link', cards.every((card) => card.source.questionCardId === card.questionIds[0] && card.source.questionCardSha256 === v19Sha), cards.length);
add('families-71', data.stats.families === 71 && new Set(cards.map((card) => card.subjectCode + ':' + card.familyName)).size === 71, data.stats.families);
add('english-duplicate-names', cards.filter((card) => card.subjectCode === 'YY' && cards.filter((other) => other.subjectCode === 'YY' && other.name === card.name).length > 1).length === 17 && new Set(cards.filter((card) => card.subjectCode === 'YY').map((card) => card.name)).size === 56, new Set(cards.filter((card) => card.subjectCode === 'YY').map((card) => card.name)).size);
add('composite-linked-82', data.stats.compositeLinkedQuestions === 82 && cards.filter((card) => card.compositeIds.length > 0).length === 82, data.stats.compositeLinkedQuestions);
add('family-refs', Array.isArray(data.families) && data.families.length === 71 && data.families.every((family) => Array.isArray(family.modelIds) && family.modelIds.length >= 1), data.families.length);
add('size', dataBuf.length === report.bytes, dataBuf.length);

const failed = assertions.filter((item) => !item.ok);
const result = { schema: 'p209-model-card-v24-verify/v1', ok: failed.length === 0, total: assertions.length, passed: assertions.length - failed.length, failed, assertions };
fs.writeFileSync(path.join(DIR, 'verify-report.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
if (failed.length) {
  console.log('P209_V24_MODEL_EXT_FAIL');
  console.log(JSON.stringify(failed, null, 2));
  process.exit(1);
}
console.log('P209_V24_MODEL_EXT_PASS');
console.log(JSON.stringify({ total: assertions.length, passed: assertions.length, cards: cards.length, questions: coveredIds.length }, null, 2));
