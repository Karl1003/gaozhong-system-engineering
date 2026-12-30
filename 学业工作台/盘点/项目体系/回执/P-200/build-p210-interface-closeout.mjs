// P-200 只读派生：P-210 六科接口单收口（不写 P-210/六科/content）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

const v11 = read('回执/P-205/unitId-targetId-map.v1.1.json');
const nine = read('回执/P-209/六科九面样板数据-v0.1.json');
const map = read('回执/P-200/proposals/20261230-P210题卡映射建议-草案.json');
const readiness = read('回执/P-200/proposals/20261230-P210六节首学就绪度记分卡.json');
const audit = read('回执/P-200/proposals/20261230-P210候选考法卡质量审计.json');

const META = {
  'YW-1-1': { proj: 'P-211', order: 3 },
  'YY-0-2': { proj: 'P-213', order: 4 },
  'SX-4-4': { proj: 'P-212', order: 1 },
  'WL-3-4': { proj: 'P-214', order: 2 },
  'HX-1-2': { proj: 'P-215', order: 5 },
  'SW-1-2': { proj: 'P-216', order: 6 }
};
const units = ['YW-1-1', 'YY-0-2', 'SX-4-4', 'WL-3-4', 'HX-1-2', 'SW-1-2'];
const byStatus = (links, st) => links.filter((l) => l.status === st).map((l) => l.targetId);
const count = (arr, fn) => arr.filter(fn).length;

const sections = units.map((u) => {
  const s = nine.subjects.find((x) => x.sectionId === u);
  const links = v11.links.filter((l) => l.unitId === u);
  const m = map.sections.find((x) => x.sectionId === u);
  const rd = readiness.sections.find((x) => x.sectionId === u);
  const qa = audit.sections.find((x) => x.sectionId === u);
  const gaps = s.gaps || [];
  const owners = [...new Set(gaps.flatMap((g) => String(g.returnTo || '').split(/[\/、，,；;]/).map((x) => x.trim()).filter(Boolean)))];
  return {
    sectionId: u,
    projectId: META[u].proj,
    subject: s.subjectName,
    sectionTitle: s.sectionTitle,
    book: s.book,
    sample: { questionId: s.questionId, title: s.questionTitle, status: s.questionStatus, source: s.questionSource },
    links: {
      total: links.length,
      available: count(links, (l) => l.status === '可用'),
      repair: count(links, (l) => l.status === '待修'),
      waiting: count(links, (l) => l.status === '待接'),
      none: count(links, (l) => l.status === '无配套'),
      idsByStatus: {
        '可用': byStatus(links, '可用'), '待修': byStatus(links, '待修'),
        '待接': byStatus(links, '待接'), '无配套': byStatus(links, '无配套')
      },
      problemLinks: links.filter((l) => l.status !== '可用' && l.status !== '无配套').map((l) => ({ targetType: l.targetType, targetId: l.targetId, status: l.status, owner: l.owner }))
    },
    gaps: gaps.map((g) => ({ id: g.id, kind: g.kind, detail: g.detail, returnTo: g.returnTo })),
    owners,
    questionCardMap: {
      confirmed: [],
      confirmedCount: 0,
      candidates: m.candidates,
      statusNote: '全部为候选建议，直接命中 0/6；须 P-206/P-300 确认后才可称已确认'
    },
    readiness: { score: rd.score, maxScore: rd.maxScore, priority: rd.priority, blockers: rd.blockers.map((b) => b.gate), nextStep: rd.nextStep },
    quality: { primary: qa.primaryExamId, primaryExamplesMissing: qa.primaryExamplesMissing, reviewPending: qa.candidates.filter((c) => c.reviewStatus === '待核').length + '/' + qa.candidates.length },
    acceptance: {
      runCardCommand: `node 回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/check-run-cards.mjs 回执/${META[u].proj} --only=${u}（落盘后）`,
      sampleRunCard: `回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/${u}-学习节运行卡.md（草案样本，未落盘）`
    }
  };
});

const summary = {
  linksTotal: sections.reduce((a, s) => a + s.links.total, 0),
  available: sections.reduce((a, s) => a + s.links.available, 0),
  repair: sections.reduce((a, s) => a + s.links.repair, 0),
  waiting: sections.reduce((a, s) => a + s.links.waiting, 0),
  none: sections.reduce((a, s) => a + s.links.none, 0),
  confirmedQuestionCardMaps: sections.reduce((a, s) => a + s.questionCardMap.confirmedCount, 0),
  candidateQuestionCardMaps: sections.reduce((a, s) => a + s.questionCardMap.candidates.length, 0)
};
const out = {
  schema: 'shouzhong/p200/p210-six-subject-interface-closeout/v0.1',
  date: '2026-12-30',
  status: '只读收口接口单（No formal P-210 landing）',
  source: ['回执/P-205/unitId-targetId-map.v1.1.json', '回执/P-209/六科九面样板数据-v0.1.json', '回执/P-200/proposals/20261230-P210题卡映射建议-草案.json', '回执/P-200/proposals/20261230-P210六节首学就绪度记分卡.json', 'content/knowledge/exam-structured/*.json'],
  summary,
  mainlineConsume: {
    links: '回执/P-205/unitId-targetId-map.v1.1.json（正式 v1.1；六节 52 条）',
    runCards: '回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/（只读草案；正式落盘待授权）',
    questionCardMap: '无已确认映射；只有回执/P-200/proposals/20261230-P210题卡映射建议-草案.json（候选）',
    acceptanceCommands: [
      'node 回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs',
      'node 回执/P-200/check-p210-question-card-map.mjs',
      'node 回执/P-200/check-p210-first-run-readiness.mjs',
      'node 回执/P-200/check-p210-candidate-card-quality-audit.mjs'
    ]
  },
  sections
};
fs.writeFileSync(path.join(here, 'proposals/20261230-P210六科接口单收口.json'), JSON.stringify(out, null, 2) + '\n');
console.log('wrote', JSON.stringify(summary));