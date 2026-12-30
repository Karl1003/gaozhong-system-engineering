// P-200 只读派生：P-210 六节首学就绪度记分卡（不改任何正式文件）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const nine = JSON.parse(fs.readFileSync(path.join(root, '回执/P-209/六科九面样板数据-v0.1.json'), 'utf8'));
const qmap = JSON.parse(fs.readFileSync(path.join(here, 'proposals/20261230-P210题卡映射建议-草案.json'), 'utf8'));

const strengthById = Object.fromEntries((qmap.sections || []).map((s) => [s.sectionId, s.candidates.find((c) => c.role === 'primary')]));
const extra = {
  'YW-1-1': { nextStep: 'P-400 先准入样板题；P-206/P-402 补本节题型定义；P-402/P-401 补 question-map 与节点卡。', priority: '后' },
  'YY-0-2': { nextStep: 'P-400 先准入样板题；P-206/P-402 补本节题型定义；P-402/P-401 补 question-map 与节点卡。', priority: '后' },
  'SX-4-4': { nextStep: '最接近首学：P-206/P-300 确认定义域考法卡映射与 exam-chain intent，即可用 active 题 TEXTBOOK-SX-57 试跑首学。', priority: '首推' },
  'WL-3-4': { nextStep: 'P-402/P-401 先修 7 条题缺失答案/解析（含样板题）并补 2 个九面 gap；P-402/P-206 补节点卡，再谈首学。', priority: '后' },
  'HX-1-2': { nextStep: 'P-402/P-401 修 9 条 needs-repair 题或 P-400 准入样例题；P-206/P-402 补 3 张空节点卡与 exam-chain。', priority: '次' },
  'SW-1-2': { nextStep: 'P-400 先准入样例题或 P-402 修 5 条 needs-repair 题；P-402/P-206 补节点卡与 exam-chain。', priority: '次' }
};

const gatesDef = [
  ['sampleUsable', '样例题可用（active）'],
  ['typesDefined', '本节题型定义已定义'],
  ['activeQuestionMap', '有 active 题挂接（question-map active>0）'],
  ['nineFacesFull', '九面 9/9 填满（gap=0）'],
  ['nodeCardsNonEmpty', '节点卡非空（nodeCardNodes>0）'],
  ['examChainIntent', '样例题有 exam-chain intent'],
  ['examCardMapConfirmed', '题→考法卡映射已确认（非草案）']
];

const sections = (nine.subjects || []).map((s) => {
  const st = s.sectionStats || {};
  const gates = {
    sampleUsable: String(s.questionStatus || '').startsWith('active'),
    typesDefined: st.types?.defined === true,
    activeQuestionMap: (st.questionMap?.byStatus?.active || 0) > 0,
    nineFacesFull: s.coverage?.filled === 9 && (s.coverage?.gap || 0) === 0,
    nodeCardsNonEmpty: (st.nodeCardNodes || 0) > 0,
    examChainIntent: st.examChain?.intentForSample === true,
    examCardMapConfirmed: false
  };
  const score = Object.values(gates).filter(Boolean).length;
  const blockers = gatesDef.filter(([k]) => !gates[k]).map(([k, label]) => ({ gate: k, label }));
  return {
    sectionId: s.sectionId,
    subject: s.subjectName,
    sectionTitle: s.sectionTitle,
    questionId: s.questionId,
    questionTitle: s.questionTitle,
    questionStatus: s.questionStatus,
    gates,
    score,
    maxScore: gatesDef.length,
    blockers,
    primaryCardCandidate: strengthById[s.sectionId] || null,
    priority: extra[s.sectionId].priority,
    nextStep: extra[s.sectionId].nextStep,
    stats: {
      knowledgeNodes: st.knowledgeMap?.nodes ?? null,
      questionCount: st.questionMap?.count ?? null,
      questionByStatus: st.questionMap?.byStatus || {},
      nodeCardNodes: st.nodeCardNodes ?? null,
      labs: st.labs || [],
      faces: { filled: s.coverage?.filled ?? null, gap: s.coverage?.gap ?? null }
    }
  };
}).sort((a, b) => b.score - a.score);

const out = {
  schema: 'shouzhong/p200/p210-first-run-readiness/v0.1',
  date: '2026-12-30',
  status: '只读派生记分卡·草案（不改 P-210/六科/P-206/P-300）',
  source: '回执/P-209/六科九面样板数据-v0.1.json + 20261230-P210题卡映射建议-草案.json',
  gatesDefinition: Object.fromEntries(gatesDef),
  note: 'examCardMapConfirmed 全为 false：目前只有续十一映射建议草案，直接命中 0/6；不得把候选当已确认。',
  sections
};
fs.writeFileSync(path.join(here, 'proposals/20261230-P210六节首学就绪度记分卡.json'), JSON.stringify(out, null, 2) + '\n');
console.log('wrote readiness scorecard:', sections.map((s) => `${s.sectionId} ${s.score}/${s.maxScore}`).join(' | '));