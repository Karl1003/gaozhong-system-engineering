import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(HERE, '../../../../../..');
const V22_REL = '盘点/项目体系/回执/P-209/隔离试跑/v22-题目模型卡-v1/data/题目模型卡-v1.json';
const V24_REL = '盘点/项目体系/回执/P-209/隔离试跑/v24-题目模型卡-四科扩展/data/题目模型卡四科扩展-v1.json';
const V22_SHA = '595df7b993071ab596374c51e0eeccadd62dca589607a0a5cf8dcffced53a648';
const V24_SHA = '5689d41e0683a10f2fb8c6c2a30df49798707bd3a0409626a5017ef9f520fe89';
const SCHEMA = 'p209/exam-model-card-layer/v2';
const VERSION = 'v2.0-unified-164';
const OUT_REL = 'data/unified-model-cards.json';
const REPORT_REL = 'data/build-report.json';
const SUBJECT_ORDER = ['SX', 'WL', 'HX', 'SW', 'YW', 'YY'];
const SUBJECT_NAMES = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YW: '语文', YY: '英语' };

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function readSource(relPath, expectedSha) {
  const buffer = fs.readFileSync(path.join(WORKSPACE, relPath));
  const actual = sha256(buffer);
  if (actual !== expectedSha) throw new Error('源哈希不匹配：' + relPath + ' ' + actual);
  const parsed = JSON.parse(buffer.toString('utf8').replace(/^\uFEFF/, ''));
  return { parsed, sha256: actual, bytes: buffer.length };
}

function canonicalFamilies(source) {
  const cardIds = new Set(source.modelCards.map((card) => card.id));
  return source.families.map((family) => {
    const ids = Array.isArray(family.cardIds) ? family.cardIds.slice() : (family.modelIds || []).slice();
    if (!ids.length) throw new Error('空模型族：' + family.id);
    for (const id of ids) if (!cardIds.has(id)) throw new Error('模型族指向不存在卡：' + family.id + ' -> ' + id);
    const subjectCode = family.subjectCode;
    return {
      id: family.id,
      subjectCode,
      subject: family.subject || SUBJECT_NAMES[subjectCode],
      name: family.name,
      count: ids.length,
      cardIds: ids
    };
  });
}

function familyIndex(families) {
  const byCard = new Map();
  for (const family of families) {
    for (const id of family.cardIds) {
      if (byCard.has(id)) throw new Error('模型卡归属多个族：' + id);
      byCard.set(id, family);
    }
  }
  return byCard;
}

function closeTruncatedKnowledge(card, repairs) {
  const raw = card.knowledge;
  if (typeof raw !== 'string') return raw;
  let balance = 0;
  for (const ch of raw) {
    if (ch === '（' || ch === '(') balance += 1;
    if (ch === '）' || ch === ')') balance -= 1;
  }
  if (balance <= 0) return raw;
  const fixed = raw + (raw.includes('(') && !raw.includes('（') ? ')' : '）').repeat(balance);
  repairs.push({ cardId: card.id, subjectCode: card.subjectCode, field: 'knowledge', from: raw, to: fixed, reason: '源字段括号截断，补全闭合括号' });
  return fixed;
}

function sortCards(cards) {
  return cards.slice().sort((a, b) => {
    const subjectDelta = SUBJECT_ORDER.indexOf(a.subjectCode) - SUBJECT_ORDER.indexOf(b.subjectCode);
    if (subjectDelta !== 0) return subjectDelta;
    const numA = Number(a.questionNums && a.questionNums[0]) || 0;
    const numB = Number(b.questionNums && b.questionNums[0]) || 0;
    return numA - numB || a.id.localeCompare(b.id);
  });
}

export function build() {
  const v22 = readSource(V22_REL, V22_SHA);
  const v24 = readSource(V24_REL, V24_SHA);
  const familiesV22 = canonicalFamilies(v22.parsed);
  const familiesV24 = canonicalFamilies(v24.parsed);
  const families = [...familiesV22, ...familiesV24];
  const byCardV22 = familyIndex(familiesV22);
  const byCardV24 = familyIndex(familiesV24);
  const repairs = [];
  const tags = new Map();
  const buildCard = (card, sourceTag, byCard) => {
    const family = byCard.get(card.id);
    if (!family) throw new Error('模型卡缺族归属：' + card.id);
    if (family.subjectCode !== card.subjectCode || family.name !== card.familyName) throw new Error('模型卡族名/学科不一致：' + card.id);
    const originalFamilyId = card.familyId;
    const next = {
      ...card,
      familyId: family.id,
      familyName: family.name,
      knowledge: closeTruncatedKnowledge(card, repairs)
    };
    if (originalFamilyId !== family.id) tags.set(sourceTag, (tags.get(sourceTag) || 0) + 1);
    return next;
  };
  const cards = sortCards([
    ...v22.parsed.modelCards.map((card) => buildCard(card, 'v22', byCardV22)),
    ...v24.parsed.modelCards.map((card) => buildCard(card, 'v24', byCardV24))
  ]);
  const subjectStats = SUBJECT_ORDER.map((code) => {
    const subjectCards = cards.filter((card) => card.subjectCode === code);
    const subjectFamilies = families.filter((family) => family.subjectCode === code);
    return {
      subjectCode: code,
      subject: SUBJECT_NAMES[code],
      count: subjectCards.length,
      familyCount: subjectFamilies.length,
      questionIds: subjectCards.flatMap((card) => card.questionIds)
    };
  });
  const stats = {
    modelCards: cards.length,
    subjects: subjectStats.length,
    families: families.length,
    questions: cards.reduce((sum, card) => sum + card.questionIds.length, 0),
    typeCardsLinked: new Set(cards.map((card) => card.typeCardId).filter(Boolean)).size,
    compositeCardsLinked: new Set(cards.flatMap((card) => card.compositeIds || [])).size,
    compositeLinkedQuestions: cards.filter((card) => (card.compositeIds || []).length > 0).length,
    singlePointModels: cards.filter((card) => !(card.compositeIds || []).length).length,
    draftOnly: cards.every((card) => card.reviewStatus === 'draft'),
    repairedFields: repairs.length,
    subjectStats
  };
  const data = {
    schema: SCHEMA,
    version: VERSION,
    title: '2026 湖北高考六科 164 题统一题目模型层',
    generatedAt: '2026-12-31',
    reviewStatus: 'draft',
    note: '由 v22 数学/物理 34 张与 v24 化学/生物/语文/英语 130 张合并归一；修正 130 条模型族错链并补全 20 条截断考点括号；全部 draft，未教师审定。',
    sourceOrder: SUBJECT_ORDER,
    sources: {
      v22: {
        path: V22_REL,
        sha256: v22.sha256,
        bytes: v22.bytes,
        schema: v22.parsed.schema,
        version: v22.parsed.version,
        title: v22.parsed.title,
        cardCount: v22.parsed.modelCards.length,
        familyCount: v22.parsed.families.length
      },
      v24: {
        path: V24_REL,
        sha256: v24.sha256,
        bytes: v24.bytes,
        schema: v24.parsed.schema,
        version: v24.parsed.version,
        title: v24.parsed.title,
        cardCount: v24.parsed.modelCards.length,
        familyCount: v24.parsed.families.length
      }
    },
    stats,
    repairs,
    families,
    modelCards: cards
  };
  const text = JSON.stringify(data, null, 2) + '\n';
  const report = {
    schema: 'p209/unified-model-layer-build-report/v1',
    generatedAt: '2026-12-31',
    output: OUT_REL,
    bytes: Buffer.byteLength(text, 'utf8'),
    sha256: sha256(Buffer.from(text, 'utf8')),
    sources: data.sources,
    stats,
    repairedFamilyIds: { v22: tags.get('v22') || 0, v24: tags.get('v24') || 0 },
    repairs: repairs.map((item) => ({ cardId: item.cardId, field: item.field, from: item.from, to: item.to }))
  };
  return { data, text, report };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = build();
  fs.mkdirSync(path.join(HERE, 'data'), { recursive: true });
  fs.writeFileSync(path.join(HERE, OUT_REL), result.text, 'utf8');
  fs.writeFileSync(path.join(HERE, REPORT_REL), JSON.stringify(result.report, null, 2) + '\n', 'utf8');
  console.log('UNIFIED_MODEL_BUILD_OK bytes=' + result.report.bytes + ' sha256=' + result.report.sha256 + ' cards=' + result.data.stats.modelCards + ' families=' + result.data.stats.families + ' repairs=' + result.data.repairs.length + ' familyIdFixed=' + (result.report.repairedFamilyIds.v22 + result.report.repairedFamilyIds.v24));
}
