// P-200 只读校验：P-210 六节首学就绪度记分卡与九面样板数据/题卡映射草案一致
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const errors = [];

const card = json(path.join(here, 'proposals/20261230-P210六节首学就绪度记分卡.json'));
const nine = json(path.join(root, '回执/P-209/六科九面样板数据-v0.1.json'));
const map = json(path.join(here, 'proposals/20261230-P210题卡映射建议-草案.json'));

if (card.schema !== 'shouzhong/p200/p210-first-run-readiness/v0.1') errors.push('schema mismatch');
if ((card.sections || []).length !== 6) errors.push('sections != 6');
if (Object.keys(card.gatesDefinition || {}).length !== 7) errors.push('gates != 7');
const nineBy = new Map((nine.subjects || []).map((s) => [s.sectionId, s]));
const mapBy = new Map((map.sections || []).map((s) => [s.sectionId, s]));

for (const sec of card.sections || []) {
  const s = nineBy.get(sec.sectionId);
  if (!s) { errors.push('unknown section ' + sec.sectionId); continue; }
  const st = s.sectionStats || {};
  const expected = {
    sampleUsable: String(s.questionStatus || '').startsWith('active'),
    typesDefined: st.types?.defined === true,
    activeQuestionMap: (st.questionMap?.byStatus?.active || 0) > 0,
    nineFacesFull: s.coverage?.filled === 9 && (s.coverage?.gap || 0) === 0,
    nodeCardsNonEmpty: (st.nodeCardNodes || 0) > 0,
    examChainIntent: st.examChain?.intentForSample === true,
    examCardMapConfirmed: false
  };
  for (const [k, v] of Object.entries(expected)) {
    if (sec.gates?.[k] !== v) errors.push(`${sec.sectionId} gate ${k}=${sec.gates?.[k]} expected ${v}`);
  }
  const score = Object.values(expected).filter(Boolean).length;
  if (sec.score !== score) errors.push(`${sec.sectionId} score=${sec.score} expected ${score}`);
  if (sec.maxScore !== 7) errors.push(`${sec.sectionId} maxScore != 7`);
  if (sec.blockers.length !== 7 - score) errors.push(`${sec.sectionId} blockers length mismatch`);
  if (sec.examCardMapConfirmed === true || sec.gates.examCardMapConfirmed === true) errors.push(`${sec.sectionId} must not claim confirmed map`);
  const m = mapBy.get(sec.sectionId);
  if (!m) errors.push('map missing ' + sec.sectionId);
  else {
    const p = m.candidates.find((c) => c.role === 'primary');
    if (!p || sec.primaryCardCandidate?.examId !== p.examId) errors.push(`${sec.sectionId} primary candidate mismatch`);
  }
  if (!sec.nextStep) errors.push(`${sec.sectionId} missing nextStep`);
}
const sorted = [...(card.sections || [])].sort((a, b) => b.score - a.score).map((s) => s.sectionId).join(',');
if ((card.sections || []).map((s) => s.sectionId).join(',') !== sorted) errors.push('sections not sorted by score desc');

if (errors.length) { console.error('FAIL: ' + errors.join(' ; ')); process.exit(1); }
console.log('check-p210-first-run-readiness: PASS ' + card.sections.map((s) => `${s.sectionId} ${s.score}/7`).join(' · '));