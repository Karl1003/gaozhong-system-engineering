import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_SYSTEM = path.resolve(HERE, '..', '..', '..');
const REPO = path.resolve(PROJECT_SYSTEM, '..', '..', '..');
const WS = path.join(REPO, '学业工作台');
const PROPOSAL = path.join(HERE, '20261230-P210题卡映射表-契约提案.json');
const MD = path.join(HERE, '20261230-P210题卡映射表-契约提案.md');
const DRAFT = path.join(PROJECT_SYSTEM, '回执', 'P-200', 'proposals', '20261230-P210题卡映射建议-草案.json');
const EXAM_DIR = path.join(WS, 'content', 'knowledge', 'exam-structured');
const errors = [];
const must = (cond, msg) => { if (!cond) errors.push(msg); };
const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const p = json(PROPOSAL);
const md = fs.readFileSync(MD, 'utf8');
must(p.schema === 'shouzhong/p200/p210-question-card-map-proposal/v0.2', 'schema mismatch');
must(String(p.status).startsWith('proposal-only'), 'status not proposal-only');
must(p.targetFile.includes('question-card-map.json（只提案，不落盘）'), 'targetFile marker missing');
const contractFields = ['questionId', 'sectionId', 'examIds', 'primaryExamId', 'status', 'evidence', 'reviewedBy', 'updatedAt'];
must(JSON.stringify(p.contractFields) === JSON.stringify(contractFields), 'contractFields mismatch');
must(Array.isArray(p.records) && p.records.length === 6, 'records != 6');
must(p.summary?.sections === 6 && p.summary?.records === 6 && p.summary?.examIds === 12 && p.summary?.primaryFilled === 6 && p.summary?.reviewed === 0, 'summary mismatch');

const exams = new Map();
for (const code of ['YW', 'YY', 'SX', 'WL', 'HX', 'SW', 'unassigned']) {
  const raw = json(path.join(EXAM_DIR, code + '.json'));
  for (const r of raw.records || []) exams.set(r.id, r);
}
must(exams.size === 825, `exam records ${exams.size} != 825`);

const draft = json(DRAFT);
must(draft.sourceExamData?.includes('65c5cb7630c66079c9684ec2c578ce3d0931f10697b9901c35c159a5336f9f4b'), 'source exam meta hash marker missing in draft');
const expectedBySection = new Map((draft.sections || []).map(s => [s.sectionId, s]));
const seenSections = new Set();
let candCount = 0;
for (const r of p.records || []) {
  for (const k of ['questionId', 'sectionId', 'examIds', 'primaryExamId', 'status', 'evidence', 'reviewedBy', 'updatedAt']) must(k in r, `${r.sectionId || '?'} missing field ${k}`);
  must(!seenSections.has(r.sectionId), `duplicate section ${r.sectionId}`);
  seenSections.add(r.sectionId);
  must(r.status === 'proposed', `${r.sectionId} status != proposed`);
  must(r.reviewedBy === null, `${r.sectionId} reviewedBy != null`);
  must(r.updatedAt === '2026-12-30', `${r.sectionId} updatedAt mismatch`);
  const sec = expectedBySection.get(r.sectionId);
  must(!!sec, `no draft section ${r.sectionId}`);
  if (!sec) continue;
  must(r.questionId === sec.questionId, `${r.sectionId} questionId mismatch`);
  must(Array.isArray(r.examIds) && r.examIds.length === sec.candidates.length, `${r.sectionId} examIds count mismatch`);
  must(r.examIds.includes(r.primaryExamId), `${r.sectionId} primaryExamId not in examIds`);
  must(r.evidence.length === r.examIds.length, `${r.sectionId} evidence count mismatch`);
  for (const c of sec.candidates) {
    must(r.examIds.includes(c.examId), `${r.sectionId} missing examId ${c.examId}`);
    const e = r.evidence.find(x => x.examId === c.examId);
    must(!!e, `${r.sectionId} missing evidence ${c.examId}`);
    if (!e) continue;
    const rec = exams.get(c.examId);
    must(!!rec, `${r.sectionId} exam ${c.examId} not in exam-structured`);
    if (rec) {
      must(rec.cardId === e.cardId, `${r.sectionId} ${c.examId} cardId mismatch`);
      must(rec.name === e.name, `${r.sectionId} ${c.examId} name mismatch`);
    }
    must(e.role === c.role && e.strength === c.strength && e.rationale === c.rationale, `${r.sectionId} ${c.examId} evidence differs from draft`);
    candCount += 1;
  }
}
must(candCount === 12, `candidates ${candCount} != 12`);
must(seenSections.size === 6, 'sections seen != 6');
let directHits = 0;
for (const r of p.records || []) {
  const token = r.questionId;
  for (const rec of exams.values()) if (JSON.stringify(rec).includes(token)) directHits += 1;
}
must(directHits === 0, `direct hits ${directHits} != 0`);
must(md.includes('# P-210 六节样板题 → 考法卡映射表契约提案'), 'MD title missing');
must(md.includes(p.source.draftSha256), 'MD missing draft hash');
for (const r of p.records || []) must(md.includes(r.sectionId) && md.includes(r.questionId), `MD missing ${r.sectionId}`);
must(p.problems?.length === 0, 'problems not empty');
must(p.gate.includes('P-206/P-300') && p.gate.includes('quarantine') && p.gate.includes('needs-repair'), 'gate prerequisites missing');
if (errors.length) { console.error('FAIL: ' + errors.join(' ; ')); process.exit(1); }
console.log(`check-p210-question-card-contract-proposal: PASS 6 节 / 12 examId / 主挂 6/6 / status 全 proposed / 直接命中 ${directHits}（只提案，不落盘）`);
