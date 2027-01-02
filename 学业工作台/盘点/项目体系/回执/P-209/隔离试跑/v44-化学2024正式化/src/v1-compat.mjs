import fs from 'node:fs';

export const V1_SCHEMA_ID = 'p209/question-sample/v1';
export const V1_VERSION = 'v1-fullpaper';
export const V2_SCHEMA_ID = 'p209/question-sample/v2-candidate';
export const V2_VERSION = 'v2-candidate-1';
export const V2_STATUS = 'candidate-not-formal';

export class V1CompatError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'V1CompatError';
    this.code = code;
    this.details = details;
  }
}

export function detectFormat(doc) {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    throw new V1CompatError('V1_COMPAT_SHAPE_INVALID', '文档不是 JSON 对象');
  }
  if (doc.schema === V1_SCHEMA_ID) return 'v1';
  if (typeof doc.schema === 'string' && doc.schema.startsWith('p209/question-sample/v2')) return 'v2';
  throw new V1CompatError('V1_COMPAT_UNSUPPORTED_SCHEMA', `不支持的 schema: ${String(doc.schema)}`, {
    schema: doc.schema ?? null,
  });
}

function parseLabelNo(label) {
  const match = /^（(\d+)）$/.exec(String(label ?? ''));
  if (!match) return null;
  return Number(match[1]);
}

function normalizeSubQuestion(raw, sourceKey, questionNo) {
  if (typeof raw === 'string') {
    const no = parseLabelNo(raw);
    if (no === null) {
      throw new V1CompatError('V1_COMPAT_SUBQUESTION_SHAPE_UNKNOWN', `Q${questionNo} 小问标签无法解析: ${raw}`, {
        question: questionNo,
        sourceKey,
        raw,
      });
    }
    return {
      no,
      label: raw,
      stemBlocks: [],
      answerBlocks: [],
      analysisBlocks: [],
      answerMissing: null,
      analysisMissing: null,
      counts: null,
      adapter: {
        attachMode: 'label-only',
        sourceKey,
        note: 'v1 该题小问仅保存标签字符串；题面/答案/解析块仍在题目级 stemBlocks/answerBlocks/analysisBlocks，读取方不得把空块解释为“无内容”。',
      },
    };
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    if (Array.isArray(raw.stemBlocks) || Array.isArray(raw.answerBlocks) || Array.isArray(raw.analysisBlocks)) {
      return {
        no: raw.no,
        label: raw.label ?? `（${raw.no}）`,
        stemBlocks: raw.stemBlocks ?? [],
        answerBlocks: raw.answerBlocks ?? [],
        analysisBlocks: raw.analysisBlocks ?? [],
        answerMissing: typeof raw.answerMissing === 'boolean' ? raw.answerMissing : null,
        analysisMissing: typeof raw.analysisMissing === 'boolean' ? raw.analysisMissing : null,
        counts: raw.counts ?? null,
        adapter: { attachMode: 'v2-shaped', sourceKey, note: '小问已是块结构，原样读取。' },
      };
    }
    if (typeof raw.no === 'number' && Array.isArray(raw.blocks)) {
      return {
        no: raw.no,
        label: `（${raw.no}）`,
        stemBlocks: raw.blocks,
        answerBlocks: [],
        analysisBlocks: [],
        answerMissing: null,
        analysisMissing: null,
        counts: null,
        adapter: {
          attachMode: 'stem-blocks-only',
          sourceKey,
          note: 'v1 Q19 小问对象仅含 {no, blocks} 题面块；答案/解析块在题目级 answerBlocks/analysisBlocks，未按小问切分。',
        },
      };
    }
  }
  throw new V1CompatError('V1_COMPAT_SUBQUESTION_SHAPE_UNKNOWN', `Q${questionNo} 存在无法识别的小问形态`, {
    question: questionNo,
    sourceKey,
    raw: JSON.stringify(raw)?.slice(0, 300),
  });
}

function normalizeQuestion(q) {
  if (!q || typeof q !== 'object' || typeof q.question !== 'number') {
    throw new V1CompatError('V1_COMPAT_SHAPE_INVALID', '题目对象缺少数字 question 字段', { q });
  }
  const lower = Array.isArray(q.subquestions);
  const camel = Array.isArray(q.subQuestions);
  const sourceKey = lower ? 'subquestions' : camel ? 'subQuestions' : 'subQuestions';
  const rawSubs = lower ? q.subquestions : camel ? q.subQuestions : [];
  const subQuestions = rawSubs.map((s) => normalizeSubQuestion(s, sourceKey, q.question));
  const hasAnswerKind = typeof q.answerKind === 'string';
  return {
    question: q.question,
    type: q.type,
    score: q.score,
    stemBlocks: Array.isArray(q.stemBlocks) ? q.stemBlocks : [],
    options: q.options ?? null,
    subQuestions,
    answer: q.answer ?? null,
    selectedChoice: q.selectedChoice ?? null,
    answerKind: hasAnswerKind ? q.answerKind : q.type === '单选题' ? 'single-choice' : 'reference-answer',
    answerBlocks: Array.isArray(q.answerBlocks) ? q.answerBlocks : [],
    analysisBlocks: Array.isArray(q.analysisBlocks) ? q.analysisBlocks : [],
    answerItems: Array.isArray(q.answerItems) ? q.answerItems : [],
    analysisItems: Array.isArray(q.analysisItems) ? q.analysisItems : [],
    missingAnalysisItems: Array.isArray(q.missingAnalysisItems) ? q.missingAnalysisItems : [],
    analysisGapNote: q.analysisGapNote ?? null,
    counts: q.counts ?? null,
    sourceRefs: q.sourceRefs ?? null,
    sourceDefects: Array.isArray(q.sourceDefects) ? q.sourceDefects : [],
    needsHumanReview: Array.isArray(q.needsHumanReview) ? q.needsHumanReview : [],
    adapter: {
      subQuestionSourceKey: lower ? 'subquestions(lowercase)' : camel ? 'subQuestions(camelCase)' : 'subQuestions(empty-array)',
      countsPresent: Boolean(q.counts),
      answerKindDerived: !hasAnswerKind,
      selectedChoiceNormalized: q.selectedChoice === undefined ? 'undefined->null' : 'as-is',
    },
  };
}

export function adaptV1ToReadView(v1) {
  if (!v1 || typeof v1 !== 'object') {
    throw new V1CompatError('V1_COMPAT_SHAPE_INVALID', 'v1 文档为空或非对象');
  }
  if (!Array.isArray(v1.questions) || v1.questions.length === 0) {
    throw new V1CompatError('V1_COMPAT_SHAPE_INVALID', 'v1.questions 必须是非空数组');
  }
  const questions = v1.questions.map(normalizeQuestion);
  const labelOnly = questions.filter((q) => q.subQuestions.some((s) => s.adapter.attachMode === 'label-only')).map((q) => q.question);
  const stemOnly = questions.filter((q) => q.subQuestions.some((s) => s.adapter.attachMode === 'stem-blocks-only')).map((q) => q.question);
  return {
    schema: 'p209/question-sample/v1-read-adapter',
    sourceSchema: v1.schema,
    sourceVersion: v1.version,
    generatedAt: v1.generatedAt ?? null,
    title: v1.title ?? null,
    paper: v1.paper ?? null,
    source: v1.source ?? null,
    mergeSources: Array.isArray(v1.mergeSources) ? v1.mergeSources : [],
    paperSections: Array.isArray(v1.paperSections) ? v1.paperSections : [],
    stats: v1.stats ?? null,
    sourceDefects: Array.isArray(v1.sourceDefects) ? v1.sourceDefects : [],
    imageInventory: Array.isArray(v1.imageInventory) ? v1.imageInventory : [],
    questions,
    compatibility: {
      mode: 'lossless-read-adapter',
      v2SchemaConformant: false,
      conformantReason: '读取视图把 v1 异构小问归一为统一数组，但 Q16—Q18 小问块仍在题级、Q19 答案/解析块仍在题级，且单选题缺 counts、卷级缺 schemaSpec/basedOn/v2 派生 stats；它是读取适配，不是 v2 实例迁移。完整 v2 迁移由 v37 生成器基于源 Markdown 重解析完成，本层不臆造小问切分。',
      labelOnlyQuestions: labelOnly,
      stemOnlyQuestions: stemOnly,
      preservesRawDocument: true,
    },
  };
}

export function readQuestionSample(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const doc = JSON.parse(raw);
  const format = detectFormat(doc);
  if (format === 'v2') {
    return {
      format,
      schemaId: doc.schema,
      version: doc.version,
      doc,
      readView: doc,
      compatibility: { mode: 'native-v2', v2SchemaConformant: '由 external-validate  Ajv/Python 复核结果为准' },
    };
  }
  const readView = adaptV1ToReadView(doc);
  return {
    format,
    schemaId: doc.schema,
    version: doc.version,
    doc,
    readView,
    compatibility: readView.compatibility,
  };
}

export function questionImageFiles(q, format) {
  const files = [];
  const walk = (blocks) => {
    for (const b of blocks || []) {
      if (b && b.type === 'image' && b.file) files.push(b.file);
    }
  };
  walk(q.stemBlocks);
  walk(q.answerBlocks);
  walk(q.analysisBlocks);
  if (q.options) {
    if (q.options.kind === 'image-table' && q.options.image) files.push(q.options.image);
    if (q.options.kind === 'inline-options') {
      for (const item of q.options.items || []) walk(item.blocks);
    }
  }
  const subs = format === 'v1'
    ? (Array.isArray(q.subquestions) ? q.subquestions : q.subQuestions || [])
    : (q.subQuestions || []);
  for (const s of subs) {
    if (typeof s === 'string') continue;
    walk(s.blocks);
    walk(s.stemBlocks);
    walk(s.answerBlocks);
    walk(s.analysisBlocks);
  }
  return files.sort();
}

function labelsOf(q, format) {
  if (format === 'v1') {
    const raw = Array.isArray(q.subquestions) ? q.subquestions : q.subQuestions || [];
    return raw.map((s) => (typeof s === 'string' ? s : s.label ?? `（${s.no}）`));
  }
  return (q.subQuestions || []).map((s) => s.label);
}

const CANON = (value) => JSON.stringify(value);

export function dualReadCheck(v1Doc, v2Doc) {
  const checks = [];
  const add = (id, ok, detail) => checks.push({ id, ok: Boolean(ok), detail });

  add('both-schema-identity',
    v1Doc.schema === V1_SCHEMA_ID && v2Doc.schema === V2_SCHEMA_ID,
    { v1: v1Doc.schema, v2: v2Doc.schema });

  add('question-count-and-sequence',
    v1Doc.questions.length === 19 && v2Doc.questions.length === 19
      && v1Doc.questions.every((q, i) => q.question === i + 1)
      && v2Doc.questions.every((q, i) => q.question === i + 1),
    { v1: v1Doc.questions.length, v2: v2Doc.questions.length });

  const paperV1 = v1Doc.paper || {};
  const paperV2 = v2Doc.paper || {};
  add('paper-identity',
    paperV1.id === paperV2.id && paperV1.subject === paperV2.subject
      && paperV1.year === paperV2.year && paperV1.totalScore === paperV2.totalScore,
    { v1: { id: paperV1.id, subject: paperV1.subject, year: paperV1.year, totalScore: paperV1.totalScore },
      v2: { id: paperV2.id, subject: paperV2.subject, year: paperV2.year, totalScore: paperV2.totalScore } });

  const choiceFields = ['question', 'type', 'score', 'stemBlocks', 'options', 'answer', 'selectedChoice', 'answerBlocks', 'analysisBlocks'];
  let choiceEqual = 0;
  const choiceMismatches = [];
  for (let i = 0; i < 15; i += 1) {
    const a = v1Doc.questions[i];
    const b = v2Doc.questions[i];
    const diff = choiceFields.filter((f) => CANON(a[f] ?? null) !== CANON(b[f] ?? null));
    if (diff.length === 0) choiceEqual += 1;
    else choiceMismatches.push({ question: a.question, fields: diff });
  }
  add('choice-q1-q15-shared-surface-deep-equal', choiceEqual === 15, { equal: choiceEqual, total: 15, mismatches: choiceMismatches });

  const labelMismatches = [];
  for (let i = 15; i < 19; i += 1) {
    const a = labelsOf(v1Doc.questions[i], 'v1');
    const b = labelsOf(v2Doc.questions[i], 'v2');
    if (CANON(a) !== CANON(b)) labelMismatches.push({ question: v1Doc.questions[i].question, v1: a, v2: b });
  }
  add('free-q16-q19-subquestion-labels-equal', labelMismatches.length === 0, { mismatches: labelMismatches });

  const imageMismatches = [];
  let totalImagesV1 = 0;
  let totalImagesV2 = 0;
  for (let i = 0; i < 19; i += 1) {
    const a = questionImageFiles(v1Doc.questions[i], 'v1');
    const b = questionImageFiles(v2Doc.questions[i], 'v2');
    totalImagesV1 += a.length;
    totalImagesV2 += b.length;
    if (CANON(a) !== CANON(b)) imageMismatches.push({ question: i + 1, v1: a.length, v2: b.length, v1Files: a, v2Files: b });
  }
  add('per-question-image-multiset-conserved', imageMismatches.length === 0 && totalImagesV1 === 325 && totalImagesV2 === 325,
    { totalV1: totalImagesV1, totalV2: totalImagesV2, mismatches: imageMismatches });

  const answerKeyV1 = v1Doc.questions.filter((q) => q.type === '单选题').map((q) => q.answer).join(',');
  const answerKeyV2 = v2Doc.questions.filter((q) => q.type === '单选题').map((q) => q.answer).join(',');
  add('choice-answer-key-equal', answerKeyV1 === answerKeyV2, { answerKey: answerKeyV2 });

  const ok = checks.every((c) => c.ok);
  return {
    ok,
    scope: 'v1 只读兼容双读：身份/题号/试卷元数据、Q1—Q15 九字段深等、Q16—Q19 小问标签序列、19 题图片多重集（325 张）、答案序列。不声称简答块在 v1/v2 间逐块相等（v37 做了标签抽取与重分块）。',
    checks,
    summary: {
      checkCount: checks.length,
      passed: checks.filter((c) => c.ok).length,
      failed: checks.filter((c) => !c.ok).length,
      choiceSharedSurfaceEqual: choiceEqual,
      images: { v1: totalImagesV1, v2: totalImagesV2 },
    },
  };
}

const V2_STATS_KEYS = [
  'questions', 'images', 'imageBytes', 'jpgImages', 'gifImages',
  'subQuestionsTotal', 'questionsWithSubQuestions', 'subQuestionsByQuestion',
  'textBlocks', 'textLabels', 'textCharsBlocks', 'textLabelChars', 'textChars',
  'legacyV36TextBlocks', 'legacyV36TextChars', 'textCharsDeltaFromLegacy', 'textCharsNote',
  'sourceDefectsTotal', 'sourceDefectsPaperLevel', 'sourceDefectsQuestionLevel',
  'needsHumanReviewEntries', 'needsHumanReviewSingles', 'needsHumanReviewGroups',
  'needsHumanReviewGroupFiles', 'needsHumanReviewCoveredImages',
  'needsHumanReviewUncoveredImages', 'roleCounts',
];

export function buildV2ShapeDraft(v1, sourceMeta = {}) {
  const readView = adaptV1ToReadView(v1);
  const gaps = [];
  const pushGap = (id, severity, detail, affectedQuestions = []) => gaps.push({ id, severity, detail, affectedQuestions });

  const stats = {};
  for (const key of V2_STATS_KEYS) {
    if (v1.stats && key in v1.stats) stats[key] = v1.stats[key];
    else stats[key] = null;
  }
  const missingStats = V2_STATS_KEYS.filter((k) => !(v1.stats && k in v1.stats));
  if (missingStats.length) {
    pushGap('GAP-V2-STATS', 'blocking-for-v2-schema', `v1.stats 缺少 ${missingStats.length} 个 v2 派生字段：${missingStats.join(', ')}；需由 v37 校验器重算，本转换器不臆造统计。`);
  }

  pushGap('GAP-FREE-SUB-BLOCKS', 'blocking-for-v2-schema',
    'Q16—Q18 在 v1 仅有小问标签字符串、块扁平在题级；Q19 小问仅 {no,blocks} 题面块。无法从 v1 无损机械切出各小问 answerBlocks/analysisBlocks 与 answerMissing/analysisMissing；v37 依据源 Markdown 重解析完成切分。',
    [16, 17, 18, 19]);

  const choiceMissingCounts = readView.questions.filter((q) => q.type === '单选题' && q.counts === null).map((q) => q.question);
  if (choiceMissingCounts.length) {
    pushGap('GAP-CHOICE-COUNTS', 'blocking-for-v2-schema',
      `v1 单选题无题目级 counts（${choiceMissingCounts.join(',')}）；v2 counts 需按块重算。`, choiceMissingCounts);
  }

  pushGap('GAP-SCHEMA-SPEC', 'blocking-for-v2-schema', 'v1 无 schemaSpec（统一键数组与规则清单），需以 v38 schema 的 schemaSpec 为准并由正式发布流程确认。');
  pushGap('GAP-BASED-ON', 'blocking-for-v2-schema', 'v2 顶层 basedOn 需记录 v1 文件字节/sha256；sourceMeta 未提供时为 null。');
  pushGap('GAP-MIGRATION-NOTES', 'advisory', 'v1.mergeNotes 已映射为 migrationNotes；v37 新增的迁移说明（标签抽取、块重分、统计口径）需从 v37 正式产物补齐。');

  const migrationNotes = (Array.isArray(v1.mergeNotes) ? v1.mergeNotes : []).map((n, i) => {
    if (n && typeof n === 'object' && n.id && n.kind && n.text) return { id: n.id, kind: n.kind, text: n.text };
    return { id: `MN-V1-${i + 1}`, kind: 'legacy-note', text: typeof n === 'string' ? n : JSON.stringify(n) };
  });

  const v2Shape = {
    schema: V2_SCHEMA_ID,
    version: V2_VERSION,
    status: V2_STATUS,
    generatedAt: v1.generatedAt ?? '1970-01-01',
    title: v1.title ?? '',
    basedOn: sourceMeta.bytes && sourceMeta.sha256 ? {
      sampleDir: sourceMeta.sampleDir ?? 'v36-化学2024整卷合并',
      dataFile: sourceMeta.dataFile ?? 'data/question-sample-v1.json',
      schema: V1_SCHEMA_ID,
      version: V1_VERSION,
      bytes: sourceMeta.bytes,
      sha256: sourceMeta.sha256,
    } : null,
    paper: v1.paper ?? null,
    source: v1.source ?? null,
    mergeSources: v1.mergeSources ?? [],
    paperSections: v1.paperSections ?? [],
    schemaSpec: null,
    stats,
    sourceDefects: v1.sourceDefects ?? [],
    imageInventory: v1.imageInventory ?? [],
    questions: readView.questions,
    migrationNotes,
  };

  return {
    kind: 'v2-shape-draft-gap-annotated',
    conformant: false,
    conformantReason: '这是供下游按 v2 键名读取的缺口标注草稿，不是通过 v2 schema 的迁移实例；不得作为正式 v2 数据发布。完整迁移以 v37 冻结候选及其生成器为准。',
    v2Shape,
    migrationGaps: gaps,
  };
}
