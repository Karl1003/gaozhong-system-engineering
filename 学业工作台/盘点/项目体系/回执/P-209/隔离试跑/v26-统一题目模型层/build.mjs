import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_REL = 'data/unified-model-cards.json';
const REPORT_REL = 'data/build-report.json';
const SCHEMA = 'p209/exam-model-card-layer/v2';
const VERSION = 'v2.0-unified-164';
const LEGACY_SOURCE_HASHES = Object.freeze({
  v22: '595df7b993071ab596374c51e0eeccadd62dca589607a0a5cf8dcffced53a648',
  v24: '5689d41e0683a10f2fb8c6c2a30df49798707bd3a0409626a5017ef9f520fe89'
});
const LEGACY_FAMILY_ID_REPAIRS = Object.freeze({ v22: 0, v24: 130 });

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function validate(data) {
  if (!data || data.schema !== SCHEMA || data.version !== VERSION) throw new Error('统一模型层 schema/version 不匹配');
  const cards = data.modelCards;
  const families = data.families;
  if (!Array.isArray(cards) || !Array.isArray(families)) throw new Error('统一模型层缺少 modelCards/families');
  if (cards.length !== 164 || families.length !== 86) throw new Error('统一模型层数量不是 164 卡 / 86 族');
  if (!data.sources || data.sources.v22.sha256 !== LEGACY_SOURCE_HASHES.v22 || data.sources.v24.sha256 !== LEGACY_SOURCE_HASHES.v24) throw new Error('历史源哈希留档不匹配');
  const familyById = new Map();
  const byCard = new Map();
  for (const family of families) {
    if (familyById.has(family.id)) throw new Error('模型族 id 重复：' + family.id);
    familyById.set(family.id, family);
    if (!Array.isArray(family.cardIds) || family.cardIds.length !== family.count) throw new Error('模型族计数不一致：' + family.id);
    for (const id of family.cardIds) {
      if (byCard.has(id)) throw new Error('模型卡归属多个族：' + id);
      byCard.set(id, family.id);
    }
  }
  for (const card of cards) {
    const family = familyById.get(card.familyId);
    if (!family || byCard.get(card.id) !== card.familyId) throw new Error('模型卡族归属不闭合：' + card.id);
    if (family.name !== card.familyName || family.subjectCode !== card.subjectCode) throw new Error('模型卡族名/学科不一致：' + card.id);
  }
  if (byCard.size !== cards.length) throw new Error('模型族成员数与卡数不一致');
}

export function build() {
  const diskText = fs.readFileSync(path.join(HERE, DATA_REL), 'utf8');
  const data = JSON.parse(diskText);
  validate(data);
  const text = JSON.stringify(data, null, 2) + '\n';
  const report = {
    schema: 'p209/unified-model-layer-build-report/v1',
    generatedAt: '2026-12-31',
    output: DATA_REL,
    bytes: Buffer.byteLength(text, 'utf8'),
    sha256: sha256(Buffer.from(text, 'utf8')),
    sources: data.sources,
    stats: data.stats,
    repairedFamilyIds: LEGACY_FAMILY_ID_REPAIRS,
    repairs: data.repairs.map((item) => ({ cardId: item.cardId, field: item.field, from: item.from, to: item.to }))
  };
  return { data, text, report };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = build();
  fs.writeFileSync(path.join(HERE, DATA_REL), result.text, 'utf8');
  fs.writeFileSync(path.join(HERE, REPORT_REL), JSON.stringify(result.report, null, 2) + '\n', 'utf8');
  console.log('UNIFIED_MODEL_BUILD_OK bytes=' + result.report.bytes + ' sha256=' + result.report.sha256 + ' cards=' + result.data.stats.modelCards + ' families=' + result.data.stats.families + ' repairs=' + result.data.repairs.length + ' familyIdFixed=' + (result.report.repairedFamilyIds.v22 + result.report.repairedFamilyIds.v24));
}
