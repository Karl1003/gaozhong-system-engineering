import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT_JSON = path.join(HERE, '审计报告.json');
const OUT_MD = path.join(HERE, '审计报告.md');

const SUBJECTS = [
  { code: 'SX', name: '数学', pack: 'v8-数学19题整卷/questions.json', expected: 19, source: 'v19' },
  { code: 'WL', name: '物理', pack: 'v23-物理15题整卷/data/physics-exam-pack.json', expected: 15, source: 'physics' },
  { code: 'HX', name: '化学', pack: 'v25-化学19题整卷/data/chemistry-exam-pack.json', expected: 19, source: 'v19' },
  { code: 'SW', name: '生物', pack: 'v27-生物22题整卷/data/biology-exam-pack.json', expected: 22, source: 'v19' },
  { code: 'YY', name: '英语', pack: 'v28-英语67题整卷/data/english-exam-pack.json', expected: 67, source: 'v19' }
];

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function sha256(rel) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex');
}

function norm(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function balanced(text) {
  let depth = 0;
  for (const ch of String(text ?? '')) {
    if (ch === '（' || ch === '(') depth += 1;
    if (ch === '）' || ch === ')') depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0;
}

const v19 = readJson('v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const physics = readJson('物理15题判断卡-v1/data/物理15题判断卡-v1.json');
const models = readJson('v26-统一题目模型层/data/unified-model-cards.json');
const modelById = new Map(models.modelCards.map((card) => [card.id, card]));
const familyById = new Map(models.families.map((family) => [family.id, family]));

const errors = [];
const warnings = [];
const subjectStats = {};

function err(subject, code, message, extra = {}) {
  errors.push({ subject, code, message, ...extra });
}

function warn(subject, code, message, extra = {}) {
  warnings.push({ subject, code, message, ...extra });
}

const v19TypeById = new Map(v19.typeCards.map((card) => [card.id, card]));
const v19CompositeById = new Map(v19.compositeCards.map((card) => [card.id, card]));
const physicsTypeById = new Map(physics.typeCards.map((card) => [card.id, card]));
const physicsCompositeById = new Map(physics.compositeCards.map((card) => [card.id, card]));

const judgmentIds = new Set();
const modelQuestionIds = new Map();

for (const subject of SUBJECTS) {
  const pack = readJson(subject.pack);
  const source = subject.source === 'v19' ? v19 : physics;
  const typeById = subject.source === 'v19' ? v19TypeById : physicsTypeById;
  const compositeById = subject.source === 'v19' ? v19CompositeById : physicsCompositeById;
  const questions = pack.questions || [];
  const cards = source.questionCards.filter((card) => card.subjectCode === subject.code);
  const subjectModels = models.modelCards.filter((card) => card.subjectCode === subject.code);
  const stats = {
    packQuestions: questions.length,
    judgmentCards: cards.length,
    modelCards: subjectModels.length,
    typeCards: [...typeById.values()].filter((card) => (card.subject === subject.name || card.id.includes('-' + subject.code + '-'))).length,
    compositeCards: [...compositeById.values()].filter((card) => (card.subject === subject.name || card.id.includes('-' + subject.code + '-'))).length,
    objective: questions.filter((q) => q.scoringMode !== 'self-eval').length,
    subjective: questions.filter((q) => q.scoringMode === 'self-eval').length
  };
  subjectStats[subject.code] = stats;

  if (questions.length !== subject.expected) err(subject.code, 'pack-count', `题包题数 ${questions.length} ≠ ${subject.expected}`);
  if (new Set(questions.map((q) => q.id)).size !== questions.length) err(subject.code, 'pack-duplicate-id', '题包题号重复');
  if (cards.length !== questions.length) err(subject.code, 'judgment-count', `判断卡 ${cards.length} ≠ 题数 ${questions.length}`);
  if (subjectModels.length !== questions.length) err(subject.code, 'model-count', `模型卡 ${subjectModels.length} ≠ 题数 ${questions.length}`);

  const cardById = new Map(cards.map((card) => [card.id, card]));
  const cmpByQuestion = new Map();
  for (const composite of compositeById.values()) {
    if (composite.subject && composite.subject !== subject.name) continue;
    if (composite.id && !composite.id.includes('-' + subject.code + '-')) continue;
    for (const id of composite.questionIds || []) {
      if (!cmpByQuestion.has(id)) cmpByQuestion.set(id, []);
      cmpByQuestion.get(id).push(composite.id);
    }
  }
  for (const card of subjectModels) {
    for (const id of card.questionIds || []) {
      if (!modelQuestionIds.has(id)) modelQuestionIds.set(id, []);
      modelQuestionIds.get(id).push(card.id);
    }
  }

  const seenJudgment = new Set();
  for (const card of cards) {
    if (seenJudgment.has(card.id)) err(subject.code, 'judgment-duplicate', `判断卡重复 ${card.id}`);
    seenJudgment.add(card.id);
    judgmentIds.add(card.id);
    if (!cardById.has(card.id)) continue;
    if (!balanced(card.knowledge)) warn(subject.code, 'judgment-knowledge-bracket', `${card.id} knowledge 括号不闭合：${card.knowledge}`);
    if (!balanced(card.short)) warn(subject.code, 'judgment-short-bracket', `${card.id} short 括号不闭合：${card.short}`);
    for (const field of ['see', 'think', 'basis', 'sentence', 'steps', 'answerForm', 'answerCheck', 'pitfalls']) {
      const value = card[field];
      if (Array.isArray(value) ? value.length === 0 || value.some((item) => !String(item ?? '').trim()) : !String(value ?? '').trim()) err(subject.code, 'judgment-field-empty', `${card.id} ${field} 为空`);
    }
    if (!Array.isArray(card.see) || card.see.length < 3) warn(subject.code, 'judgment-see-short', `${card.id} see 少于 3 条`);
    if (!card.basisParts || !card.basisParts.correctFeedback || !card.basisParts.answerCheck || !card.basisParts.toolName) err(subject.code, 'judgment-basis-parts', `${card.id} basisParts 不完整`);
    if (!card.sentenceParts || !card.sentenceParts.recognize || !card.sentenceParts.judge || !card.sentenceParts.exclude) err(subject.code, 'judgment-sentence-parts', `${card.id} sentenceParts 不完整`);
    const logicKeys = ['signal', 'candidate', 'tool', 'criterion', 'check'];
    if (!card.logic || logicKeys.some((key) => !String(card.logic[key] ?? '').trim())) err(subject.code, 'judgment-logic-empty', `${card.id} logic 六键不完整`);
    const choices = card.toolChoices || [];
    if (choices.length !== 4) err(subject.code, 'tools-count', `${card.id} toolChoices=${choices.length}`);
    if (new Set(choices.map((item) => item.name)).size !== choices.length) err(subject.code, 'tools-duplicate', `${card.id} toolChoices 工具名重复`);
    const correctChoices = choices.filter((item) => item.correct === true);
    if (correctChoices.length !== 1 || correctChoices[0].name !== card.toolName) err(subject.code, 'tools-correct', `${card.id} 正确工具不唯一或与 toolName 不一致`);
    if (choices.some((item) => !String(item.feedback ?? '').trim())) err(subject.code, 'tools-feedback-empty', `${card.id} 工具反馈为空`);
    const exclusions = card.toolExclusions || [];
    if (exclusions.length !== 3) err(subject.code, 'tools-exclusions-count', `${card.id} toolExclusions=${exclusions.length}`);
    const choiceWrong = choices.filter((item) => item.correct !== true).map((item) => item.name).sort().join('|');
    const exclusionNames = exclusions.map((item) => item.name).sort().join('|');
    if (choiceWrong !== exclusionNames) err(subject.code, 'tools-exclusions-match', `${card.id} toolExclusions 与错误工具不一致`);
    if (card.typeCardId && !typeById.has(card.typeCardId)) err(subject.code, 'type-unresolved', `${card.id} typeCardId 未解析：${card.typeCardId}`);
    for (const compositeId of card.compositeIds || []) {
      if (!compositeById.has(compositeId)) err(subject.code, 'composite-unresolved', `${card.id} compositeId 未解析：${compositeId}`);
    }
    if (!card.typeCardId) err(subject.code, 'type-missing', `${card.id} 缺少 typeCardId`);
  }

  for (const typeCard of typeById.values()) {
    const isSubject = typeCard.id.includes('-' + subject.code + '-') || typeCard.subject === subject.name;
    if (!isSubject) continue;
    for (const qid of typeCard.questionIds || []) {
      if (!cardById.has(qid)) err(subject.code, 'type-question-dangling', `${typeCard.id} 指向不存在的判断卡 ${qid}`);
    }
  }
  for (const composite of compositeById.values()) {
    const isSubject = composite.id.includes('-' + subject.code + '-') || composite.subject === subject.name;
    if (!isSubject) continue;
    if (!composite.howCombine || !composite.think || !composite.basis) err(subject.code, 'composite-field-empty', `${composite.id} 关键字段为空`);
    for (const qid of composite.questionIds || []) {
      if (!cardById.has(qid)) err(subject.code, 'composite-question-dangling', `${composite.id} 指向不存在的判断卡 ${qid}`);
    }
  }

  for (const q of questions) {
    const card = cardById.get(q.id);
    const qModels = modelQuestionIds.get(q.id) || [];
    if (!card) {
      err(subject.code, 'judgment-missing', `${q.id} 缺少判断卡`);
    }
    if (qModels.length !== 1) err(subject.code, 'model-link-count', `${q.id} 关联模型卡数=${qModels.length}`);
    if (card && Array.isArray(card.compositeIds)) {
      const derived = [...new Set(cmpByQuestion.get(q.id) || [])].sort().join('|');
      const declared = [...card.compositeIds].sort().join('|');
      if (derived !== declared) err(subject.code, 'composite-link-mismatch', `${q.id} compositeIds=${declared || '∅'}，复合卡 questionIds 反查=${derived || '∅'}`);
    }
    const mode = q.scoringMode || '';
    if (mode === 'single-exact') {
      const letters = (q.answer || '').replace(/\s+/g, '').split('');
      if (!letters.length) err(subject.code, 'answer-empty', `${q.id} 答案为空`);
      const keys = (q.options || []).map((opt) => opt.key);
      if (new Set(keys).size !== keys.length) err(subject.code, 'options-duplicate', `${q.id} 选项键重复`);
      if (letters.some((letter) => !keys.includes(letter))) err(subject.code, 'answer-not-in-options', `${q.id} 答案 ${q.answer} 不在选项 ${keys.join('')}`);
      if (letters.length !== 1) err(subject.code, 'single-answer-length', `${q.id} 单选答案长度=${letters.length}`);
    } else if (mode === 'multi-partial-v1') {
      const letters = (q.answer || '').replace(/\s+/g, '').split('');
      const keys = (q.options || []).map((opt) => opt.key);
      if (letters.length < 2 || new Set(letters).size !== letters.length || letters.some((letter) => !keys.includes(letter))) err(subject.code, 'multi-answer-invalid', `${q.id} 多选答案 ${q.answer}`);
    } else if (mode === 'fill-normalized') {
      const accepted = q.acceptedAnswers || [];
      if (!accepted.length) err(subject.code, 'fill-accepted-empty', `${q.id} acceptedAnswers 为空`);
      if (accepted.some((item) => !String(item ?? '').trim())) err(subject.code, 'fill-accepted-blank', `${q.id} acceptedAnswers 含空值`);
    } else if (mode === 'self-eval') {
      if (q.acceptedAnswers && q.acceptedAnswers.length) warn(subject.code, 'essay-has-accepted', `${q.id} 自评题带 acceptedAnswers`);
      const rubric = q.rubric;
      const rubricCount = Array.isArray(rubric) ? rubric.length : (rubric && typeof rubric === 'object' ? Object.keys(rubric).length : 0);
      if (rubricCount === 0 && subject.code === 'YY') warn(subject.code, 'essay-rubric-empty', `${q.id} 作文无 rubric`);
    } else {
      err(subject.code, 'scoring-mode-unknown', `${q.id} scoringMode=${mode}`);
    }
    if (card && Object.prototype.hasOwnProperty.call(card, 'verifiedAnswer')) {
      if (norm(card.verifiedAnswer) !== norm(q.answer)) err(subject.code, 'verified-answer-mismatch', `${q.id} 判断卡 verifiedAnswer=${card.verifiedAnswer}，题包 answer=${q.answer}`);
    }
    if (card) {
      for (const [key, value] of Object.entries(card.sentenceParts || {})) {
        if (!String(value ?? '').trim()) err(subject.code, 'sentence-part-empty', `${q.id} sentenceParts.${key} 为空`);
      }
      for (const [key, value] of Object.entries(card.logic || {})) {
        const allowed = ['signal', 'candidate', 'tool', 'criterion', 'check'];
        if (!allowed.includes(key) && String(value ?? '').trim()) err(subject.code, 'logic-extra-key', `${q.id} logic 多出键 ${key}`);
      }
    }
  }

  for (const modelCard of subjectModels) {
    const family = familyById.get(modelCard.familyId);
    if (!family) err(subject.code, 'model-family-unresolved', `${modelCard.id} familyId 未解析`);
    else {
      if (!family.cardIds.includes(modelCard.id)) err(subject.code, 'model-family-membership', `${modelCard.id} 未列入 family.cardIds`);
      if (family.name !== modelCard.familyName) err(subject.code, 'model-family-name', `${modelCard.id} familyName 与族表不一致`);
    }
    if (!balanced(modelCard.knowledge)) warn(subject.code, 'model-knowledge-bracket', `${modelCard.id} knowledge 括号不闭合：${modelCard.knowledge}`);
    for (const alias of Array.isArray(modelCard.aliases) ? modelCard.aliases : []) {
      if (!balanced(alias)) warn(subject.code, 'model-alias-bracket', `${modelCard.id} alias 括号不闭合：${alias}`);
    }
    if (!Array.isArray(modelCard.questionIds) || modelCard.questionIds.length !== 1) err(subject.code, 'model-question-cardinality', `${modelCard.id} questionIds 长度=${(modelCard.questionIds || []).length}`);
    for (const qid of modelCard.questionIds || []) {
      const card = cardById.get(qid);
      if (!card) {
        err(subject.code, 'model-question-dangling', `${modelCard.id} 指向不存在判断卡 ${qid}`);
        continue;
      }
      if (modelCard.toolName !== card.toolName) err(subject.code, 'model-tool-mismatch', `${modelCard.id} toolName 与判断卡不一致`);
      if (modelCard.typeCardId !== card.typeCardId) err(subject.code, 'model-type-mismatch', `${modelCard.id} typeCardId 与判断卡不一致`);
      if (JSON.stringify([...(modelCard.compositeIds || [])].sort()) !== JSON.stringify([...(card.compositeIds || [])].sort())) err(subject.code, 'model-composite-mismatch', `${modelCard.id} compositeIds 与判断卡不一致`);
      if (modelCard.knowledge !== card.knowledge) warn(subject.code, 'model-knowledge-mismatch', `${modelCard.id} knowledge 与判断卡不一致`);
    }
  }

  const typeSet = new Set(cards.map((card) => card.typeCardId).filter(Boolean));
  for (const typeId of typeSet) {
    const typeCard = typeById.get(typeId);
    if (!typeCard) continue;
    const members = (typeCard.questionIds || []).filter((id) => cardById.has(id));
    if (members.length < 2) warn(subject.code, 'type-singleton', `${typeId} 仅含 ${members.length} 题`);
  }
}

const OFFICIAL_YY = {
  1: 'C', 2: 'B', 3: 'A', 4: 'A', 5: 'C', 6: 'A', 7: 'B', 8: 'C', 9: 'A', 10: 'C',
  11: 'B', 12: 'C', 13: 'A', 14: 'C', 15: 'B', 16: 'A', 17: 'B', 18: 'A', 19: 'C', 20: 'B',
  21: 'B', 22: 'A', 23: 'C', 24: 'A', 25: 'D', 26: 'C', 27: 'B', 28: 'C', 29: 'C', 30: 'B',
  31: 'A', 32: 'B', 33: 'A', 34: 'D', 35: 'D', 36: 'C', 37: 'F', 38: 'A', 39: 'D', 40: 'B',
  41: 'C', 42: 'A', 43: 'B', 44: 'C', 45: 'A', 46: 'D', 47: 'B', 48: 'C', 49: 'A', 50: 'D',
  51: 'A', 52: 'B', 53: 'D', 54: 'C', 55: 'B', 56: 'to be held', 57: 'frequency', 58: 'the',
  59: 'were', 60: 'necessities', 61: 'for', 62: 'drawn', 63: 'that/which', 64: 'heading', 65: 'cheaper'
};

const yyPack = readJson('v28-英语67题整卷/data/english-exam-pack.json');
for (const q of yyPack.questions) {
  if (q.n > 65) continue;
  const expected = OFFICIAL_YY[q.n];
  if (q.scoringMode === 'single-exact') {
    if (String(q.answer).trim().toUpperCase() !== expected) err('YY', 'official-answer-mismatch', `${q.id} 题包答案 ${q.answer} ≠ 官方 ${expected}`);
  } else if (q.scoringMode === 'fill-normalized') {
    const accepted = (q.acceptedAnswers || []).map(norm);
    const variants = expected.split('/');
    if (!variants.every((variant) => accepted.includes(variant))) err('YY', 'official-answer-mismatch', `${q.id} acceptedAnswers=${JSON.stringify(q.acceptedAnswers)} 未覆盖官方 ${expected}`);
  }
}

for (const qid of modelQuestionIds.keys()) {
  if (judgmentIds.has(qid) === false) err('CROSS', 'model-orphan-question', `模型卡题号 ${qid} 未出现在任何判断卡`);
}

const activeDocs = [
  'prototype/v2-split/源码/应试/判断.mjs',
  'prototype/v2-split/源码/应试/数据.mjs',
  'prototype/v2-split/源码/应试/界面.mjs',
  'prototype/v2-split/源码/报告/内部检查.mjs',
  'prototype/v2-split/验收-应试模块.mjs',
  'prototype/v2-split/skill/p209-split-maintain/scripts/重建并校验.mjs'
];
for (const rel of activeDocs) {
  const file = path.resolve(ROOT, '../..', rel);
  if (!fs.existsSync(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  if (/v22-题目模型卡|v24-题目模型卡|595df7b9|5689d41e/.test(text)) err('CROSS', 'legacy-model-ref', `${rel} 仍引用已删除的 v22/v24 模型层`);
}

const summary = {
  generatedAt: new Date().toISOString(),
  ok: errors.length === 0,
  totals: {
    subjects: SUBJECTS.length,
    questions: Object.values(subjectStats).reduce((sum, item) => sum + item.packQuestions, 0),
    judgmentCards: Object.values(subjectStats).reduce((sum, item) => sum + item.judgmentCards, 0),
    modelCards: Object.values(subjectStats).reduce((sum, item) => sum + item.modelCards, 0),
    errors: errors.length,
    warnings: warnings.length
  },
  subjectStats,
  sources: {
    v19: sha256('v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json'),
    physicsJudgment: sha256('物理15题判断卡-v1/data/物理15题判断卡-v1.json'),
    models: sha256('v26-统一题目模型层/data/unified-model-cards.json'),
    packs: Object.fromEntries(SUBJECTS.map((s) => [s.code, sha256(s.pack)]))
  },
  errors,
  warnings
};

fs.writeFileSync(OUT_JSON, JSON.stringify(summary, null, 2) + '\n', 'utf8');
const lines = [
  '# 答案与判断模型卡一致性审计报告',
  '',
  `- 生成时间：${summary.generatedAt}`,
  `- 结论：${summary.ok ? 'PASS' : 'FAIL'}（错误 ${errors.length} / 警告 ${warnings.length}）`,
  `- 覆盖：${summary.totals.questions} 题、判断卡 ${summary.totals.judgmentCards}、模型卡 ${summary.totals.modelCards}`,
  '',
  '| 学科 | 题数 | 判断卡 | 模型卡 | 题型卡 | 复合卡 | 客观 | 主观 |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...SUBJECTS.map((s) => {
    const stat = subjectStats[s.code];
    return `| ${s.name}(${s.code}) | ${stat.packQuestions} | ${stat.judgmentCards} | ${stat.modelCards} | ${stat.typeCards} | ${stat.compositeCards} | ${stat.objective} | ${stat.subjective} |`;
  }),
  '',
  '## 错误',
  ...(errors.length ? errors.map((item) => `- [${item.subject}/${item.code}] ${item.message}`) : ['- 无']),
  '',
  '## 警告',
  ...(warnings.length ? warnings.map((item) => `- [${item.subject}/${item.code}] ${item.message}`) : ['- 无']),
  ''
];
fs.writeFileSync(OUT_MD, lines.join('\n'), 'utf8');
console.log(JSON.stringify({ ok: summary.ok, totals: summary.totals, subjectStats, errorCodes: [...new Set(errors.map((e) => e.code))], warningCodes: [...new Set(warnings.map((w) => w.code))] }, null, 2));
process.exit(summary.ok ? 0 : 1);
