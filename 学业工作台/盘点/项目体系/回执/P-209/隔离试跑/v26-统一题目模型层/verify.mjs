import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(HERE, '../../../../../..');
const DATA_FILE = path.join(HERE, 'data/unified-model-cards.json');
const REPORT_FILE = path.join(HERE, 'data/build-report.json');
const SUBJECT_COUNTS = { SX: 19, WL: 15, HX: 19, SW: 22, YW: 22, YY: 67 };
const SUBJECT_FAMILIES = { SX: 9, WL: 6, HX: 19, SW: 22, YW: 21, YY: 9 };
const CARD_KEYS = ['id', 'subject', 'subjectCode', 'modelKey', 'name', 'familyId', 'familyName', 'questionIds', 'questionNums', 'knowledge', 'short', 'toolName', 'aliases', 'typeCardId', 'compositeIds', 'see', 'think', 'basis', 'sentenceParts', 'logic', 'steps', 'answerForm', 'answerCheck', 'pitfalls', 'reviewStatus', 'source'];
const results = [];
let failed = 0;

function check(name, cond, detail = '') {
  const ok = Boolean(cond);
  results.push({ name, ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });
  if (!ok) {
    failed += 1;
    console.error('FAIL ' + name + (detail ? ' :: ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
  }
}

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function balanced(text) {
  let depth = 0;
  for (const ch of text) {
    if (ch === '（' || ch === '(') depth += 1;
    if (ch === '）' || ch === ')') depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0;
}

const first = build();
const second = build();
const diskText = fs.readFileSync(DATA_FILE, 'utf8');
const diskReport = JSON.parse(fs.readFileSync(REPORT_FILE, 'utf8'));
const data = JSON.parse(diskText);
const cards = data.modelCards;
const families = data.families;
const cardByFamily = new Map();
const familyById = new Map();

check('构建确定性：连续两次重建文本逐字节一致', first.text === second.text);
check('磁盘数据与当前源码重建一致', diskText === first.text, diskReport.sha256);
check('build-report 的 bytes/sha 与数据文件一致', diskReport.bytes === Buffer.byteLength(diskText, 'utf8') && diskReport.sha256 === sha256(diskText));
check('schema/version/date/reviewStatus 固定', data.schema === 'p209/exam-model-card-layer/v2' && data.version === 'v2.0-unified-164' && data.generatedAt === '2026-12-31' && data.reviewStatus === 'draft');
check('六科 164 张模型卡 / 86 族 / 164 题 / 164 单选题号', cards.length === 164 && families.length === 86 && data.stats.modelCards === 164 && data.stats.families === 86 && data.stats.questions === 164 && data.stats.subjects === 6);
check('学科张数 SX19 WL15 HX19 SW22 YW22 YY67', Object.entries(SUBJECT_COUNTS).every(([code, count]) => cards.filter((card) => card.subjectCode === code).length === count));
check('学科模型族 SX9 WL6 HX19 SW22 YW21 YY9', Object.entries(SUBJECT_FAMILIES).every(([code, count]) => families.filter((family) => family.subjectCode === code).length === count));
check('模型卡 id 164 个全部唯一', new Set(cards.map((card) => card.id)).size === 164);
check('modelKey 164 个全部唯一', new Set(cards.map((card) => card.subjectCode + ':' + card.modelKey)).size === 164);
check('questionIds 164 个全部唯一且一卡一题', cards.every((card) => Array.isArray(card.questionIds) && card.questionIds.length === 1 && card.questionNums.length === 1) && new Set(cards.flatMap((card) => card.questionIds)).size === 164);
check('题号前缀与学科一致', cards.every((card) => card.questionIds[0] === 'GK2026-' + card.subjectCode + '-' + String(card.questionNums[0]).padStart(2, '0')));
check('全部为草案', cards.every((card) => card.reviewStatus === 'draft') && data.stats.draftOnly === true);
check('模型卡字段集一致且完整', cards.every((card) => JSON.stringify(Object.keys(card).sort()) === JSON.stringify(CARD_KEYS.slice().sort())));
check('模型族 schema 统一为 id/subjectCode/subject/name/count/cardIds', families.every((family) => ['id', 'subjectCode', 'subject', 'name', 'count', 'cardIds'].every((key) => key in family) && family.count === family.cardIds.length && family.count > 0));
check('模型族 id 86 个唯一且都挂到对应学科', new Set(families.map((family) => family.id)).size === 86 && families.every((family) => family.subject === ({ SX: '数学', WL: '物理', HX: '化学', SW: '生物', YW: '语文', YY: '英语' })[family.subjectCode]));
for (const family of families) {
  familyById.set(family.id, family);
  for (const id of family.cardIds) {
    if (cardByFamily.has(id)) cardByFamily.set(id, null);
    else cardByFamily.set(id, family.id);
  }
}
check('每张卡都在且只在一个族的 cardIds 中', cards.every((card) => cardByFamily.get(card.id) === card.familyId) && cardByFamily.size === 164);
check('每张卡 familyId 存在且 familyName 与族名一致', cards.every((card) => familyById.has(card.familyId) && familyById.get(card.familyId).name === card.familyName && familyById.get(card.familyId).subjectCode === card.subjectCode));
check('v24 原 130 条错链已全部修正（familyId 与族 id 一致）', cards.filter((card) => ['HX', 'SW', 'YW', 'YY'].includes(card.subjectCode)).every((card) => card.familyId === familyById.get(card.familyId).id && card.familyId !== card.familyId.replace(/^[a-z]{2}-/, '') ) && diskReport.repairedFamilyIds.v22 === 0 && diskReport.repairedFamilyIds.v24 === 130, diskReport.repairedFamilyIds);
check('源哈希锁定 v22 与 v24', data.sources.v22.sha256 === '595df7b993071ab596374c51e0eeccadd62dca589607a0a5cf8dcffced53a648' && data.sources.v24.sha256 === '5689d41e0683a10f2fb8c6c2a30df49798707bd3a0409626a5017ef9f520fe89');
check('两份源文件现状与锁定哈希一致', sha256(fs.readFileSync(path.join(WORKSPACE, data.sources.v22.path))) === data.sources.v22.sha256 && sha256(fs.readFileSync(path.join(WORKSPACE, data.sources.v24.path))) === data.sources.v24.sha256);
check('字段完整性：名称/短名/工具/思考/依据/答题形式/检查/步骤/陷阱均非空', cards.every((card) => [card.name, card.short, card.toolName, card.think, card.basis, card.answerForm, card.answerCheck, card.typeCardId].every((value) => typeof value === 'string' && value.trim().length > 0) && card.see.length > 0 && card.steps.length > 0 && card.pitfalls.length > 0));
check('四层句法 recognize/judge/exclude 全部非空', cards.every((card) => card.sentenceParts && ['recognize', 'judge', 'exclude'].every((key) => typeof card.sentenceParts[key] === 'string' && card.sentenceParts[key].trim().length > 0)));
check('逻辑六键 signal/model/tool/criterion/boundary/check 全部非空', cards.every((card) => card.logic && ['signal', 'model', 'tool', 'criterion', 'boundary', 'check'].every((key) => typeof card.logic[key] === 'string' && card.logic[key].trim().length > 0)));
check('20 条截断括号已补全，全部 knowledge 括号配平', data.repairs.length === 20 && cards.every((card) => balanced(card.knowledge)) && data.repairs.every((item) => item.reason.includes('括号')) && data.repairs.map((item) => item.cardId).join(',') === Array.from({ length: 20 }, (_, i) => 'MD-YY-' + String(i + 1).padStart(2, '0')).join(','));
check('补全后的英语听力考点为第一节/第二节', cards.filter((card) => card.subjectCode === 'YY' && card.questionNums[0] <= 20).every((card) => card.knowledge === (card.questionNums[0] <= 5 ? '听力理解（第一节）' : '听力理解（第二节）')));
check('统计一致：题型 30 / 复合 51 / 挂复合 99 / 单点 65', data.stats.typeCardsLinked === 30 && data.stats.compositeCardsLinked === 51 && data.stats.compositeLinkedQuestions === 99 && data.stats.singlePointModels === 65 && data.stats.compositeLinkedQuestions + data.stats.singlePointModels === 164 && data.stats.repairedFields === 20);
check('每科统计与实体一致', data.stats.subjectStats.length === 6 && data.stats.subjectStats.every((row) => row.count === SUBJECT_COUNTS[row.subjectCode] && row.familyCount === SUBJECT_FAMILIES[row.subjectCode] && row.questionIds.length === row.count) && data.stats.subjectStats.map((row) => row.subjectCode).join(',') === 'SX,WL,HX,SW,YW,YY');
check('源分量统计锁定 34 + 130', data.sources.v22.cardCount === 34 && data.sources.v24.cardCount === 130 && data.sources.v22.familyCount === 15 && data.sources.v24.familyCount === 71);
check('无生成时刻漂移（无 ISO 时间串）', !cards.some((card) => Object.values(card).some((value) => typeof value === 'string' && /\d{4}-\d{2}-\d{2}T\d{2}:/.test(value))));

const report = {
  schema: 'p209/unified-model-layer-verify-report/v1',
  checkedAt: '2026-12-31',
  passed: results.filter((item) => item.ok).length,
  total: results.length,
  failed,
  dataSha256: sha256(diskText),
  checks: results
};
fs.writeFileSync(path.join(HERE, 'data/verify-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log('UNIFIED_MODEL_VERIFY_' + (failed === 0 ? 'PASS ' : 'FAIL ') + report.passed + '/' + report.total + ' sha256=' + report.dataSha256);
if (failed) process.exit(1);
