import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../..');
const sourceFile = path.join(root, '学业工作台-数据-v3.8.11.json');
const content = path.join(root, 'content');
const boardDir = path.join(content, 'knowledge', 'boards');
const schemaVersion = 'content/v1';

fs.mkdirSync(boardDir, { recursive: true });

const kb = JSON.parse(fs.readFileSync(sourceFile, 'utf8'));
const sourceMeta = {
  file: '学业工作台-数据-v3.8.11.json',
  version: kb.meta?.version || '',
  dataRev: kb.meta?.data_rev || '',
  generated: kb.meta?.generated || '',
  sha256: crypto.createHash('sha256').update(fs.readFileSync(sourceFile)).digest('hex')
};

const hash = (obj) => 'sha256:' + crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');

const boards = (kb.boards || []).map(b => ({
  id: b['板块编号'],
  subject: b['学科'],
  title: b['板块名'],
  code: b['板块码'],
  displayPrefix: b['显示前缀'],
  declaredCount: b['概念数']
}));

const cards = Object.values(kb.cards || {});
const byBoard = new Map(boards.map(b => [b.id, []]));
const unassigned = [];
for (const card of cards) {
  if (byBoard.has(card.bid)) byBoard.get(card.bid).push(card);
  else unassigned.push(card);
}

const boardReports = [];
for (const b of boards) {
  const list = byBoard.get(b.id) || [];
  const payload = {
    schemaVersion,
    kind: 'knowledge-board',
    source: sourceMeta,
    board: b,
    cardCount: list.length,
    cards: list
  };
  const contentHash = hash(payload);
  const out = { ...payload, contentHash };
  fs.writeFileSync(path.join(boardDir, `${b.id}.json`), JSON.stringify(out, null, 2) + '\n', 'utf8');
  boardReports.push({ id: b.id, subject: b.subject, title: b.title, declared: b.declaredCount, actual: list.length, contentHash });
}

const unassignedPayload = {
  schemaVersion,
  kind: 'knowledge-unassigned',
  source: sourceMeta,
  note: 'bid 不在 43 板块中的卡；当前 10 张，board=★非概念·视图层清除。保留在源仓，不静默丢失。',
  cardCount: unassigned.length,
  cards: unassigned
};
fs.writeFileSync(path.join(content, 'knowledge', 'unassigned.json'), JSON.stringify({ ...unassignedPayload, contentHash: hash(unassignedPayload) }, null, 2) + '\n', 'utf8');

const quiz = Object.values(kb.quiz || {});
const terms = kb.terms || {};
const models = kb.visual_models || {};
const cardIndex = cards.map(c => ({ id: c.id, bid: c.bid || '', subject: c.s || '', board: c.board || '', title: c.c || c.disp_name || '', kind: c.kind || '' }));

const write = (rel, obj) => fs.writeFileSync(path.join(content, rel), JSON.stringify(obj, null, 2) + '\n', 'utf8');
write('knowledge/quiz.json', { schemaVersion, kind: 'knowledge-quiz', source: sourceMeta, count: quiz.length, questions: quiz });
write('knowledge/terms.json', { schemaVersion, kind: 'knowledge-terms', source: sourceMeta, count: Object.keys(terms).length, terms });
write('knowledge/models.json', { schemaVersion, kind: 'knowledge-models', source: sourceMeta, count: (models.aLine?.length || 0) + (models.bLine?.length || 0) + (models.cLine?.length || 0), models });
write('knowledge/card-index.json', { schemaVersion, kind: 'knowledge-card-index', source: sourceMeta, count: cardIndex.length, cards: cardIndex });

const report = {
  schemaVersion,
  generatedAt: new Date().toISOString(),
  source: sourceMeta,
  counts: {
    boards: boards.length,
    cards: cards.length,
    unassigned: unassigned.length,
    quiz: quiz.length,
    terms: Object.keys(terms).length,
    models: (models.aLine?.length || 0) + (models.bLine?.length || 0) + (models.cLine?.length || 0)
  },
  boards: boardReports,
  unassigned: unassigned.length,
  notes: [
    '本步只抽源，不切换 UI；正文未改写。',
    '10 张 bid 为空的卡进入 knowledge/unassigned.json，避免静默丢失。',
    'quiz/terms/models 保留原始结构；未在此步重建。'
  ]
};
write('reports/extract-knowledge-report.json', report);
console.log(JSON.stringify(report.counts, null, 2));
console.log('board files:', boardReports.length, 'report:', path.join(content, 'reports/extract-knowledge-report.json'));
