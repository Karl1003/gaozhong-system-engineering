// P-200 只读派生：六节候选考法卡质量审计（不改 exam-structured）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const projectSystem = root;
const content = path.resolve(root, '../../content');
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const map = read(path.join(here, 'proposals/20261230-P210题卡映射建议-草案.json'));
const all = new Map();
let population = { total: 0, review: {}, examplesMissing: 0, flags: { noKeyStepPhrase: 0, noCommonPitfallPhrase: 0, noQuote: 0 } };
for (const code of ['YW', 'YY', 'SX', 'WL', 'HX', 'SW', 'unassigned']) {
  const raw = read(path.join(content, 'knowledge/exam-structured', code + '.json'));
  for (const r of (Array.isArray(raw) ? raw : raw.records)) {
    all.set(r.id, r);
    population.total += 1;
    population.review[r.reviewStatus] = (population.review[r.reviewStatus] || 0) + 1;
    if (!(r.fields?.examples || []).length) population.examplesMissing += 1;
    for (const k of Object.keys(population.flags)) if (r.flags?.[k]) population.flags[k] += 1;
  }
}

const sections = (map.sections || []).map((s) => {
  const cands = s.candidates.map((c) => {
    const r = all.get(c.examId);
    return {
      role: c.role, examId: c.examId, cardId: r.cardId, name: r.name,
      reviewStatus: r.reviewStatus,
      steps: (r.fields?.steps || []).length,
      pitfalls: (r.fields?.pitfalls || []).length,
      examples: (r.fields?.examples || []).length,
      examplesMissing: !(r.fields?.examples || []).length,
      flags: r.flags || {}
    };
  });
  return {
    sectionId: s.sectionId, subject: s.subject, primaryExamId: cands.find((c) => c.role === 'primary')?.examId,
    primaryExamplesMissing: cands.find((c) => c.role === 'primary')?.examplesMissing === true,
    candidates: cands
  };
});
const allC = sections.flatMap((s) => s.candidates);
const pC = sections.map((s) => s.candidates.find((c) => c.role === 'primary'));
const summary = {
  candidates: allC.length,
  reviewPending: allC.filter((c) => c.reviewStatus === '待核').length,
  examplesMissing: allC.filter((c) => c.examplesMissing).length,
  primaryExamplesMissing: pC.filter((c) => c.examplesMissing).length,
  noQuote: allC.filter((c) => c.flags?.noQuote).length,
  noCommonPitfallPhrase: allC.filter((c) => c.flags?.noCommonPitfallPhrase).length,
  noKeyStepPhrase: allC.filter((c) => c.flags?.noKeyStepPhrase).length
};
const out = {
  schema: 'shouzhong/p200/p210-candidate-card-quality-audit/v0.1',
  date: '2026-12-30',
  status: '只读派生审计（不改 exam-structured / 不把待核卡当已审）',
  sourceMetaSha256: read(path.join(content, 'knowledge/exam-structured/meta.json')).meta?.sha256 || read(path.join(content, 'knowledge/exam-structured/meta.json')).sha256 || null,
  population,
  summary,
  sections
};
fs.writeFileSync(path.join(here, 'proposals/20261230-P210候选考法卡质量审计.json'), JSON.stringify(out, null, 2) + '\n');
console.log('wrote candidate quality audit:', JSON.stringify(summary));