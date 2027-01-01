import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validateSample, SCHEMA_PATH, DEFAULT_DATA_PATH, DEFAULT_ASSETS_DIR } from './validate.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const REPORT_PATH = path.join(ROOT, 'reports', 'validation-report.json');
const V37_DIR = path.resolve(ROOT, '../v37-化学2024整卷schema统一');
const V36_DATA = path.resolve(ROOT, '../v36-化学2024整卷合并/data/question-sample-v1.json');

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const PINS = {
  v37Data: {
    path: path.relative(ROOT, DEFAULT_DATA_PATH).replaceAll('\\', '/'),
    bytes: 421958,
    sha256: '5187f9938690cf6408e46e72c28d27c259d9f9370d7d239970d0e356cbc8413d'
  },
  v37Index: {
    path: '../v37-化学2024整卷schema统一/index.html',
    bytes: 183116,
    sha256: '581ff99f693392f4c913ca0597f802c004d4423240969087ca7d5e694c30091f'
  },
  v36Data: {
    path: '../v36-化学2024整卷合并/data/question-sample-v1.json',
    bytes: 401532,
    sha256: '97d5d2b9f6b01efdc48ebb8cbb794909c8ebea8fc5006ebe29bfbc422c75187b'
  },
  assets: { files: 325, bytes: 706475 }
};

const EXPECTED_SUMMARY = {
  questions: 19,
  singleChoice: 15,
  freeResponse: 4,
  subQuestions: 19,
  images: 325,
  totalScore: 100,
  countsTotal: 325,
  defects: 93,
  reviewEntries: 47,
  reviewCoveredImages: 317,
  uncoveredImages: 8
};

const failures = [];
const fail = (msg) => failures.push(msg);
const assert = (cond, msg) => { if (!cond) fail(msg); };

const report = {
  program: 'P209_QUESTION_SCHEMA_REVIEW_SELFTEST',
  baseDate: '2027-01-01',
  schemaPath: 'schema/question-sample-v2.schema.json',
  pins: {},
  baseline: null,
  extraInvariants: [],
  negativeSummary: { total: 0, passed: 0 },
  negativeCases: [],
  result: 'PENDING',
  failures
};

const data = JSON.parse(fs.readFileSync(DEFAULT_DATA_PATH, 'utf8'));
const schemaBuf = fs.readFileSync(SCHEMA_PATH);
const schema = JSON.parse(schemaBuf.toString('utf8'));
const baseline = validateSample(data, { schema, assetsDir: DEFAULT_ASSETS_DIR });
report.baseline = {
  ok: baseline.ok,
  structuralErrorCount: baseline.structuralErrorCount,
  semanticErrorCount: baseline.semanticErrorCount,
  errorCount: baseline.errorCount,
  semanticRan: baseline.semanticRan,
  summary: baseline.summary,
  ruleCount: baseline.rulesApplied.length,
  rulesApplied: baseline.rulesApplied,
  sampleErrors: baseline.errors.slice(0, 10)
};
assert(baseline.ok, `baseline validation failed with ${baseline.errorCount} errors: ${JSON.stringify(baseline.errors.slice(0, 5))}`);
assert(baseline.semanticRan, 'baseline semantic rules did not run');
assert(baseline.rulesApplied.length >= 20, `expected >=20 semantic rules, got ${baseline.rulesApplied.length}`);
assert(JSON.stringify(baseline.summary) === JSON.stringify(EXPECTED_SUMMARY), `baseline summary mismatch: ${JSON.stringify(baseline.summary)}`);

const v37Buf = fs.readFileSync(DEFAULT_DATA_PATH);
const v37IndexBuf = fs.readFileSync(path.join(V37_DIR, 'index.html'));
const v36Buf = fs.readFileSync(V36_DATA);
const assetNames = fs.readdirSync(DEFAULT_ASSETS_DIR).filter((f) => fs.statSync(path.join(DEFAULT_ASSETS_DIR, f)).isFile());
let assetBytes = 0;
const assetManifest = [];
for (const name of assetNames.sort()) {
  const buf = fs.readFileSync(path.join(DEFAULT_ASSETS_DIR, name));
  assetBytes += buf.length;
  assetManifest.push(`${name}:${buf.length}:${sha256(buf)}`);
}
report.pins = {
  schema: { path: report.schemaPath, bytes: schemaBuf.length, sha256: sha256(schemaBuf) },
  v37Data: { path: PINS.v37Data.path, bytes: v37Buf.length, sha256: sha256(v37Buf), expected: PINS.v37Data },
  v37Index: { path: PINS.v37Index.path, bytes: v37IndexBuf.length, sha256: sha256(v37IndexBuf), expected: PINS.v37Index },
  v36Data: { path: PINS.v36Data.path, bytes: v36Buf.length, sha256: sha256(v36Buf), expected: PINS.v36Data },
  assets: { files: assetNames.length, bytes: assetBytes, manifestSha256: sha256(Buffer.from(assetManifest.join('\n'), 'utf8')), expected: PINS.assets }
};
assert(v37Buf.length === PINS.v37Data.bytes && sha256(v37Buf) === PINS.v37Data.sha256, 'v37 data pin mismatch');
assert(v37IndexBuf.length === PINS.v37Index.bytes && sha256(v37IndexBuf) === PINS.v37Index.sha256, 'v37 index pin mismatch');
assert(v36Buf.length === PINS.v36Data.bytes && sha256(v36Buf) === PINS.v36Data.sha256, 'v36 data pin mismatch (must stay read-only)');
assert(assetNames.length === PINS.assets.files && assetBytes === PINS.assets.bytes, `assets pin mismatch: ${assetNames.length} files ${assetBytes} bytes`);

const extra = [];
const invCheck = (id, cond, detail) => {
  extra.push({ id, pass: !!cond, detail });
  assert(cond, `extra invariant ${id} failed: ${detail}`);
};
invCheck('questions-19', data.questions.length === 19, `len=${data.questions.length}`);
invCheck('subQuestions-19', data.questions.reduce((a, q) => a + q.subQuestions.length, 0) === 19, `sum=${data.questions.reduce((a, q) => a + q.subQuestions.length, 0)}`);
invCheck('subQuestions-6-3-4-6', JSON.stringify(data.stats.subQuestionsByQuestion) === JSON.stringify({ Q16: 6, Q17: 3, Q18: 4, Q19: 6 }), JSON.stringify(data.stats.subQuestionsByQuestion));
invCheck('missing-analysis-18-3-19-1-4', JSON.stringify(data.questions.filter((q) => q.missingAnalysisItems.length).map((q) => [q.question, q.missingAnalysisItems])) === JSON.stringify([[18, [3]], [19, [1, 4]]]), 'missingAnalysisItems map differs');
invCheck('counts-sum-325', JSON.stringify(['stem', 'options', 'answer', 'analysis', 'total'].map((k) => data.questions.reduce((a, q) => a + q.counts[k], 0))) === JSON.stringify([101, 50, 32, 142, 325]), 'counts sum differs');
invCheck('uncovered-8', JSON.stringify(data.stats.needsHumanReviewUncoveredImages) === JSON.stringify(['001.jpg', '318.jpg', '319.jpg', '320.jpg', '321.gif', '322.jpg', '323.jpg', '325.jpg']), JSON.stringify(data.stats.needsHumanReviewUncoveredImages));
invCheck('defects-ids-unique', new Set([...data.sourceDefects, ...data.questions.flatMap((q) => q.sourceDefects)].map((x) => x.id)).size === 93, 'defect id uniqueness');
invCheck('status-candidate', data.status === 'candidate-not-formal' && data.schema === 'p209/question-sample/v2-candidate' && data.version === 'v2-candidate-1', `${data.schema}/${data.version}/${data.status}`);
report.extraInvariants = extra;

const findQ = (d, n) => d.questions.find((q) => q.question === n);
const clone = (v) => structuredClone(v);

const NEGATIVE_CASES = [
  {
    id: 'top_missing_basedOn',
    description: '删除顶层 basedOn 字段',
    mutate: (d) => { delete d.basedOn; },
    expected: ['SCHEMA_REQUIRED']
  },
  {
    id: 'top_extra_key',
    description: '新增未知顶层字段',
    mutate: (d) => { d.extraKey = true; },
    expected: ['SCHEMA_ADDITIONAL_PROPERTIES']
  },
  {
    id: 'top_schema_id_changed',
    description: '把候选 schema id 改为其他值',
    mutate: (d) => { d.schema = 'p209/question-sample/v2'; },
    expected: ['SCHEMA_CONST']
  },
  {
    id: 'top_status_marked_formal',
    description: '把候选状态改为 formal',
    mutate: (d) => { d.status = 'formal'; },
    expected: ['SCHEMA_CONST']
  },
  {
    id: 'schema_rules_empty',
    description: '清空 schemaSpec.rules',
    mutate: (d) => { d.schemaSpec.rules = []; },
    expected: ['SCHEMA_MIN_ITEMS']
  },
  {
    id: 'question_missing_answerKind',
    description: 'Q1 删除 answerKind 字段',
    mutate: (d) => { delete findQ(d, 1).answerKind; },
    expected: ['SCHEMA_REQUIRED']
  },
  {
    id: 'question_extra_key',
    description: 'Q1 增加未知字段',
    mutate: (d) => { findQ(d, 1).extraKey = 1; },
    expected: ['SCHEMA_ADDITIONAL_PROPERTIES']
  },
  {
    id: 'question_type_unknown',
    description: 'Q1 题型改为不在枚举内的多选题',
    mutate: (d) => { findQ(d, 1).type = '多选题'; },
    expected: ['SCHEMA_ENUM']
  },
  {
    id: 'subq_wrong_type',
    description: 'Q1 subQuestions 改为字符串数组',
    mutate: (d) => { findQ(d, 1).subQuestions = ['（1）']; },
    expected: ['SCHEMA_TYPE']
  },
  {
    id: 'subq_missing_key',
    description: 'Q16 第 1 小问删除 analysisMissing 字段',
    mutate: (d) => { delete findQ(d, 16).subQuestions[0].analysisMissing; },
    expected: ['SCHEMA_REQUIRED']
  },
  {
    id: 'subq_label_bad',
    description: 'Q16 第 1 小问 label 去掉中文括号',
    mutate: (d) => { findQ(d, 16).subQuestions[0].label = '1'; },
    expected: ['SCHEMA_PATTERN']
  },
  {
    id: 'subq_extra_key',
    description: 'Q16 第 1 小问增加未知字段',
    mutate: (d) => { findQ(d, 16).subQuestions[0].extraKey = 1; },
    expected: ['SCHEMA_ADDITIONAL_PROPERTIES']
  },
  {
    id: 'block_bad_shape',
    description: 'Q1 解析图块 alt 置空（oneOf 两分支均失败）',
    mutate: (d) => { findQ(d, 1).analysisBlocks.find((b) => b.type === 'image').alt = ''; },
    expected: ['SCHEMA_ONE_OF']
  },
  {
    id: 'block_unknown_image',
    description: 'Q1 解析图块引用不存在于 imageInventory 的 999.jpg',
    mutate: (d) => { findQ(d, 1).analysisBlocks.find((b) => b.type === 'image').file = '999.jpg'; },
    expected: ['SEM_IMAGE_INVENTORY_REF']
  },
  {
    id: 'subq_no_gap',
    description: 'Q16 第 2 小问 no 改为 3（序号断档）',
    mutate: (d) => { findQ(d, 16).subQuestions[1].no = 3; },
    expected: ['SEM_SUBQ_NO_SEQUENCE']
  },
  {
    id: 'single_subq_nonempty',
    description: 'Q1 单选题塞入 Q16 第 1 小问对象',
    mutate: (d) => { findQ(d, 1).subQuestions = [clone(findQ(d, 16).subQuestions[0])]; },
    expected: ['SEM_CHOICE_SUBQ_EMPTY']
  },
  {
    id: 'free_options_not_null',
    description: 'Q16 简答题 options 改为 Q1 的选项对象',
    mutate: (d) => { findQ(d, 16).options = clone(findQ(d, 1).options); },
    expected: ['SEM_FREE_OPTIONS_NULL']
  },
  {
    id: 'choice_answer_invalid',
    description: 'Q1 answer 改为 E（超出 A-D）',
    mutate: (d) => { findQ(d, 1).answer = 'E'; },
    expected: ['SEM_CHOICE_ANSWER']
  },
  {
    id: 'choice_selected_mismatch',
    description: 'Q1 selectedChoice 改为 D（与 answer C 不一致）',
    mutate: (d) => { findQ(d, 1).selectedChoice = 'D'; },
    expected: ['SEM_CHOICE_SELECTED']
  },
  {
    id: 'free_missing_items_tamper',
    description: 'Q18 missingAnalysisItems 清空',
    mutate: (d) => { findQ(d, 18).missingAnalysisItems = []; },
    expected: ['SEM_MISSING_ANALYSIS_ITEMS']
  },
  {
    id: 'subq_analysis_flag_tamper',
    description: 'Q18 第 3 小问解析为空却把 analysisMissing 改为 false',
    mutate: (d) => { findQ(d, 18).subQuestions[2].analysisMissing = false; },
    expected: ['SEM_SUBQ_ANALYSIS_FLAG']
  },
  {
    id: 'top_counts_tamper',
    description: 'Q16 counts.stem 加 1',
    mutate: (d) => { findQ(d, 16).counts.stem += 1; },
    expected: ['SEM_COUNTS_MISMATCH']
  },
  {
    id: 'subq_counts_tamper',
    description: 'Q16 第 1 小问 counts.stem 加 1',
    mutate: (d) => { findQ(d, 16).subQuestions[0].counts.stem += 1; },
    expected: ['SEM_SUBQ_COUNTS']
  },
  {
    id: 'question_sequence_dup',
    description: 'Q2 题号改为 1（重复题号）',
    mutate: (d) => { findQ(d, 2).question = 1; },
    expected: ['SEM_QUESTION_SEQUENCE']
  },
  {
    id: 'paper_score_tamper',
    description: 'paper.totalScore 改为 99',
    mutate: (d) => { d.paper.totalScore = 99; },
    expected: ['SEM_PAPER_SCORE']
  },
  {
    id: 'stats_images_tamper',
    description: 'stats.images 改为 324',
    mutate: (d) => { d.stats.images = 324; },
    expected: ['SEM_STATS_MISMATCH']
  },
  {
    id: 'defect_duplicate_id',
    description: 'Q2 首条缺陷 id 改为 Q1-D1（与 Q1 重复）',
    mutate: (d) => { findQ(d, 2).sourceDefects[0].id = 'Q1-D1'; },
    expected: ['SEM_DEFECT_ID_DUPLICATE']
  },
  {
    id: 'inventory_duplicate_push',
    description: 'imageInventory 末尾追加一条 001.jpg 副本',
    mutate: (d) => { d.imageInventory.push(clone(d.imageInventory[0])); },
    expected: ['SEM_IMAGE_INVENTORY_DUPLICATE']
  },
  {
    id: 'review_group_count_tamper',
    description: '首个复核分组的 count 加 1',
    mutate: (d) => { const q = d.questions.find((x) => x.needsHumanReview.some((r) => r.files)); q.needsHumanReview.find((r) => r.files).count += 1; },
    expected: ['SEM_REVIEW_COUNT']
  },
  {
    id: 'merge_questions_overlap',
    description: '第二项 mergeSources.questions 首项改为 1（与前项重叠）',
    mutate: (d) => { d.mergeSources[1].questions[0] = 1; },
    expected: ['SEM_MERGE_SOURCES']
  }
];

for (const c of NEGATIVE_CASES) {
  const mutated = clone(data);
  c.mutate(mutated);
  const res = validateSample(mutated, { schema });
  const codes = [...new Set(res.errors.map((e) => e.code))].sort();
  const pass = !res.ok && c.expected.every((code) => codes.includes(code));
  const record = {
    id: c.id,
    description: c.description,
    expectedCodes: c.expected,
    pass,
    errorCount: res.errorCount,
    gotCodes: codes
  };
  report.negativeCases.push(record);
  if (!pass) fail(`negative case ${c.id} expected ${c.expected.join('/')} but got ${codes.join(',')}`);
}
report.negativeSummary = {
  total: report.negativeCases.length,
  passed: report.negativeCases.filter((x) => x.pass).length
};
assert(report.negativeSummary.passed === report.negativeSummary.total, `negative cases ${report.negativeSummary.passed}/${report.negativeSummary.total}`);

report.result = failures.length === 0 ? 'PASS' : 'FAIL';
fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
fs.writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

console.log(`P209_QUESTION_SCHEMA_REVIEW_SELFTEST ${report.result} baseline=${baseline.ok ? 'PASS' : 'FAIL'} rules=${baseline.rulesApplied.length} negative=${report.negativeSummary.passed}/${report.negativeSummary.total} pins=${failures.length === 0 ? 'PASS' : 'CHECK'}`);
if (failures.length) {
  for (const f of failures.slice(0, 20)) console.log(`FAIL: ${f}`);
  process.exit(1);
}
