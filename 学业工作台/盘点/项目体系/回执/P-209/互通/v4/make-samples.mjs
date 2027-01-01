import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const V4 = __dirname + path.sep;
const read = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, 'data', f), 'utf8'));
const outDir = path.join(__dirname, 'samples');
fs.mkdirSync(outDir, { recursive: true });
const w = (name, obj) => { fs.writeFileSync(path.join(outDir, name), JSON.stringify(obj, null, 2) + '\n', 'utf8'); return name; };

const idx = read('统一查询索引-v4.json');
const acc = read('提案采纳账-v4.json');
const di = read('采用草案索引-v4.json');
const files = [];
files.push(w('question-GK2026-SX-06.json', { sampleOf: 'byQuestionId[GK2026-SX-06]', ...idx.byQuestionId['GK2026-SX-06'] }));
files.push(w('question-GK2026-SX-01.json', { sampleOf: 'byQuestionId[GK2026-SX-01]', ...idx.byQuestionId['GK2026-SX-01'] }));
files.push(w('unit-SX-4-4.json', { sampleOf: 'byUnitId[SX-4-4]', ...idx.byUnitId['SX-4-4'] }));
files.push(w('unit-SX-4-2.json', { sampleOf: 'byUnitId[SX-4-2]', ...idx.byUnitId['SX-4-2'] }));
files.push(w('knowledge-SX-GN-030.json', { sampleOf: 'byKnowledgeId[SX-GN-030]', ...idx.byKnowledgeId['SX-GN-030'] }));
files.push(w('model-MD-SX-01.json', { sampleOf: 'byModelId[MD-SX-01]', ...idx.byModelId['MD-SX-01'] }));
files.push(w('adoption-summary.json', {
  sampleOf: '提案采纳账-v4.json#summary',
  generatedAt: acc.generatedAt,
  summary: acc.summary,
  needsFieldDraft: acc.entries.filter((e) => e.needsFieldDraft).map((e) => ({ proposalId: e.proposalId, to: e.to, draftRef: e.draftRef })),
  noActiveWindow: acc.entries.filter((e) => e.adoption === 'no-active-window').map((e) => ({ proposalId: e.proposalId, to: e.to, adoption: e.adoption }))
}));
files.push(w('drafts-state.json', {
  sampleOf: '采用草案索引-v4.json',
  generatedAt: di.generatedAt,
  summary: di.summary,
  drafts: di.drafts.map((d) => ({ draftId: d.draftId, target: d.target.project, fromProposals: d.fromProposals, check: d.check }))
}));
files.push(w('fixture-unified-request.fixture.json', {
  fixtureOnly: true,
  note: '样例请求（非正式数据，不得进入任何正式写入路径）',
  requests: [
    { kind: 'question', id: 'GK2026-SX-06', expect: { resolvedVia: 'questionId', hasUnit: true, liveState: 'active' } },
    { kind: 'question', id: 'GK2026-SX-01', expect: { resolvedVia: 'questionId', hasUnit: false, liveState: 'unmapped' } },
    { kind: 'unit', id: 'SX-4-4', expect: { resolvedVia: 'unitId', hasDeepLinks: true, hasSixCard: true } },
    { kind: 'knowledge', id: 'P206-EXAM-0267', expect: { resolvedVia: 'alias:p206RecordId', knowledgeId: 'SX-GN-030' } },
    { kind: 'model', id: 'MD-SX-01', expect: { resolvedVia: 'modelId', familyId: 'FAM-SX-STAT' } }
  ]
}));
console.log('P209_INTEROP_V4_SAMPLES_OK ' + files.length + ' files: ' + files.join(', '));
