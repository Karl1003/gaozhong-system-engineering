import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = path.resolve(SCRIPT, '..');
const PRODUCT = path.resolve(CONTENT, '..');
const APP = path.join(PRODUCT, '应用');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const norm = (s) => String(s || '').toLowerCase().replace(/[\s\u3000“”‘’"'（）()【】\[\]{}，,。.、；;：:！!？?\-—_·~`]/g, '');
const bump = (obj, key) => { obj[key] = (obj[key] || 0) + 1; };
const SUBJECT_NAME = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物' };

const boardDir = path.join(CONTENT, 'knowledge', 'boards');
const boards = fs.readdirSync(boardDir).filter((f) => f.endsWith('.json')).sort().map((f) => readJson(path.join(boardDir, f)));
const unassigned = readJson(path.join(CONTENT, 'knowledge', 'unassigned.json'));
const cardIndex = readJson(path.join(CONTENT, 'knowledge', 'card-index.json'));
const quiz = readJson(path.join(CONTENT, 'knowledge', 'quiz.json')).questions || [];
const termsDoc = readJson(path.join(CONTENT, 'knowledge', 'terms.json'));
const modelsDoc = readJson(path.join(CONTENT, 'knowledge', 'models.json'));
const figures = readJson(path.join(CONTENT, 'knowledge', 'figures.json')).items || [];
const mapDoc = readJson(path.join(CONTENT, 'knowledge', 'map.json'));
const examTables = readJson(path.join(CONTENT, 'exam', 'tables.json'));
const examContrast = readJson(path.join(CONTENT, 'exam', 'contrast.json'));
const examFormat = readJson(path.join(CONTENT, 'exam', 'format.json'));
const resourcesDoc = readJson(path.join(PRODUCT, '料', '外部资源', '资源地图.json'));
const recordsFile = path.join(PRODUCT, '工作台账', '学习记录', '记录.jsonl');
const records = fs.existsSync(recordsFile) ? fs.readFileSync(recordsFile, 'utf8').split(/\r?\n/).filter((l) => l.trim()).length : 0;

const allCards = [...boards.flatMap((b) => b.cards), ...(unassigned.cards || [])];
const cardBoard = new Map();
const boardIds = new Set();
const cardsBySubject = {};
const quizBySubject = {};
const quizByBoard = {};
const quizLinkage = {};
const quizUnlinkedByType = {};
const duplicateQuizIds = [];
const quizMissingFields = [];
const brokenQuizRefs = [];
const seenQuizNo = new Set();
const termsBySubject = {};
const termsByLevel = {};
const termsBySrcType = {};
const modelsBySubject = {};
const figuresBySubject = {};
const figuresByKind = {};
const figuresByLicense = {};
const resourcesBySubject = {};
const resourcesByUsage = {};
const quizByType = {};
const quizByLevel = {};
const boardRows = [];

for (const b of boards) {
  cardsBySubject[b.board.subject] = (cardsBySubject[b.board.subject] || 0) + b.cards.length;
  boardIds.add(b.board.id);
  for (const c of b.cards) cardBoard.set(c.id, b.board.id);
  boardRows.push({ id: b.board.id, subject: b.board.subject, title: b.board.title, cards: b.cards.length });
}
for (const c of unassigned.cards || []) bump(cardsBySubject, c.s);

const quizSubjectOf = (q) => {
  const m = String(q.no || '').match(/^Q[A-Z]-([A-Z]{2})/) || String(q.no || '').match(/^([A-Z]{2})-/);
  return m ? (SUBJECT_NAME[m[1]] || m[1]) : '其他';
};
for (const q of quiz) {
  bump(quizByType, q.type || '?');
  bump(quizByLevel, q.lv || '?');
  const subject = quizSubjectOf(q);
  bump(quizBySubject, subject);
  if (!q.no || seenQuizNo.has(q.no)) duplicateQuizIds.push(q.no || '(空编号)');
  else seenQuizNo.add(q.no);
  const missing = ['q', 'ans', 'exp'].filter((k) => !String(q[k] ?? '').trim());
  if (missing.length) quizMissingFields.push({ no: q.no || '(空编号)', missing });
  const link = quizLinkage[subject] || (quizLinkage[subject] = { total: 0, linked: 0, byBid: 0, bySrcCard: 0, unlinked: 0 });
  link.total++;
  let bid = '';
  if (q.bid) {
    if (boardIds.has(q.bid)) { bid = q.bid; link.byBid++; }
    else brokenQuizRefs.push({ no: q.no, field: 'bid', value: q.bid });
  } else if (q.src && cardBoard.has(q.src)) {
    bid = cardBoard.get(q.src);
    link.bySrcCard++;
  } else if (q.src && /^[A-Z]{2}-[A-Z]+-\d+$/.test(String(q.src))) {
    brokenQuizRefs.push({ no: q.no, field: 'src', value: q.src });
  }
  if (bid) { link.linked++; quizByBoard[bid] = (quizByBoard[bid] || 0) + 1; }
  else { link.unlinked++; bump(quizUnlinkedByType, q.type || '?'); }
}
for (const link of Object.values(quizLinkage)) link.linkedRatio = link.total ? Math.round(link.linked / link.total * 1000) / 1000 : 0;
const quizLinkedTotal = Object.values(quizLinkage).reduce((s, x) => s + x.linked, 0);
const quizUnlinkedTotal = Object.values(quizLinkage).reduce((s, x) => s + x.unlinked, 0);
const termEntries = Object.entries(termsDoc.terms || {});
for (const [key, t] of termEntries) {
  const subject = key.split('|')[0];
  bump(termsBySubject, subject);
  bump(termsByLevel, t.lv || '?');
  bump(termsBySrcType, t.src_type || '?');
}
for (const line of ['aLine', 'bLine', 'cLine']) {
  for (const m of modelsDoc.models?.[line] || []) bump(modelsBySubject, m.subject || '?');
}
for (const f of figures) {
  bump(figuresBySubject, SUBJECT_NAME[f.subject] || f.subject || '?');
  bump(figuresByKind, f.kind || '?');
  bump(figuresByLicense, f.license || '?');
}
const resItems = resourcesDoc.items || [];
const urlMap = new Map();
for (const r of resItems) {
  bump(resourcesBySubject, r.subject || '?');
  bump(resourcesByUsage, r.usage || '?');
  const u = String(r.url || '').trim();
  if (u) urlMap.set(u, (urlMap.get(u) || 0) + 1);
}
const resUrls = new Set(urlMap.keys());
const dupUrlGroups = [...urlMap.values()].filter((n) => n > 1).length;
const repeatEntries = [...urlMap.values()].reduce((s, n) => s + Math.max(0, n - 1), 0);

const seenTitles = new Map();
const duplicateCardTitles = [];
for (const b of boards) {
  for (const c of b.cards) {
    const key = `${c.s}|${norm(c.disp_name || c.c)}`;
    if (seenTitles.has(key)) duplicateCardTitles.push([seenTitles.get(key), c.id]); else seenTitles.set(key, c.id);
  }
}
const titleSeen = new Map();
const duplicateFigureTitles = [];
for (const f of figures) {
  const key = `${f.subject}|${norm(f.title)}`;
  if (titleSeen.has(key)) duplicateFigureTitles.push([titleSeen.get(key), f.id]); else titleSeen.set(key, f.id);
}

const mapCounts = { subjects: 0, chapters: 0, sections: 0, nodes: 0 };
for (const s of mapDoc.subjects || []) {
  mapCounts.subjects++;
  for (const ch of s.chapters || []) {
    mapCounts.chapters++;
    for (const sec of ch.sections || []) {
      mapCounts.sections++;
      mapCounts.nodes += (sec.nodes || []).length;
    }
  }
}

const taxonomyDir = path.join(APP, 'data', 'taxonomy');
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of fs.readdirSync(taxonomyDir).filter((x) => x.endsWith('.js'))) vm.runInContext(fs.readFileSync(path.join(taxonomyDir, f), 'utf8'), sandbox);
const tax = sandbox.window.__TAXONOMY__ || {};
const indexIds = new Set((cardIndex.cards || []).map((c) => c.id));
const taxRefs = new Set();
let taxDupRefs = 0;
for (const t of Object.values(tax)) {
  const boardSet = new Set();
  for (const b of t.knowledge?.boards || []) {
    for (const id of b.cards || []) { if (boardSet.has(id)) taxDupRefs++; boardSet.add(id); taxRefs.add(id); }
  }
  const bookSet = new Set();
  for (const b of t.textbook?.books || []) {
    for (const ch of b.chapters || []) {
      for (const sec of ch.sections || []) {
        for (const id of sec.cards || []) { if (bookSet.has(id)) taxDupRefs++; bookSet.add(id); taxRefs.add(id); }
      }
    }
  }
  for (const id of t.textbook?.unmapped || []) { if (bookSet.has(id)) taxDupRefs++; bookSet.add(id); taxRefs.add(id); }
}
const staleTaxonomyIds = [...taxRefs].filter((id) => !indexIds.has(id));

const audit = {
  schema: 'data-audit/v1',
  generatedAt: new Date().toISOString(),
  counts: {
    boards: boards.length,
    cardsInBoards: boards.reduce((s, b) => s + b.cards.length, 0),
    unassigned: (unassigned.cards || []).length,
    cardsTotal: allCards.length,
    cardIndex: cardIndex.count,
    quiz: quiz.length,
    terms: termEntries.length,
    models: Object.values(modelsDoc.models || {}).filter(Array.isArray).reduce((s, a) => s + a.length, 0),
    figures: figures.length,
    resources: resItems.length,
    examFormat: (examFormat.items || []).length,
    examContrast: (examContrast.rows || []).length,
    examTables: (examTables.tables || []).length,
    learningRecords: records
  },
  cardsBySubject,
  quiz: {
    byType: quizByType,
    byLevel: quizByLevel,
    bySubject: quizBySubject,
    ratioPerCard: Object.fromEntries(Object.entries(cardsBySubject).map(([s, n]) => [s, quizBySubject[s] ? Math.round(quizBySubject[s] / n * 1000) / 1000 : 0])),
    linkage: quizLinkage,
    coverage: {
      linked: quizLinkedTotal,
      unlinked: quizUnlinkedTotal,
      linkedRatio: Math.round(quizLinkedTotal / quiz.length * 1000) / 1000,
      byBoard: quizByBoard,
      boardsWithQuiz: Object.keys(quizByBoard).length,
      boardsWithoutQuiz: boards.map((b) => b.board.id).filter((id) => !quizByBoard[id]),
      unlinkedByType: quizUnlinkedByType
    }
  },
  terms: { bySubject: termsBySubject, byLevel: termsByLevel, bySrcType: termsBySrcType },
  models: { bySubject: modelsBySubject },
  figures: { bySubject: figuresBySubject, byKind: figuresByKind, byLicense: figuresByLicense },
  resources: { bySubject: resourcesBySubject, byUsage: resourcesByUsage, uniqueUrls: resUrls.size, duplicateUrlGroups: dupUrlGroups, repeatEntries },
  map: mapCounts,
  boards: boardRows,
  checks: {
    duplicateCardTitlesWithinSubject: duplicateCardTitles,
    duplicateFigureTitles: duplicateFigureTitles,
    staleTaxonomyIds,
    taxDupRefs,
    cardIndexSynced: JSON.stringify((cardIndex.cards || []).map((c) => c.id)) === JSON.stringify(allCards.map((c) => c.id)),
    duplicateQuizIds,
    quizMissingFields,
    brokenQuizRefs,
    legacyIndexFiles: ['status.json', 'gates.json', 'subject-index.v1.json'].filter((f) => fs.existsSync(path.join(CONTENT, 'indexes', f)))
  }
};

const out = path.join(CONTENT, 'reports', 'data-audit.json');
fs.writeFileSync(out, JSON.stringify(audit, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ counts: audit.counts, checks: { duplicateCardTitlesWithinSubject: duplicateCardTitles.length, duplicateFigureTitles: duplicateFigureTitles.length, staleTaxonomyIds: staleTaxonomyIds.length, taxDupRefs, cardIndexSynced: audit.checks.cardIndexSynced, duplicateQuizIds: duplicateQuizIds.length, quizMissingFields: quizMissingFields.length, brokenQuizRefs: brokenQuizRefs.length, legacyIndexFiles: audit.checks.legacyIndexFiles }, quiz: { linked: quizLinkedTotal, unlinked: quizUnlinkedTotal, linkedRatio: audit.quiz.coverage.linkedRatio, boardsWithoutQuiz: audit.quiz.coverage.boardsWithoutQuiz }, report: out }, null, 2));
if (duplicateCardTitles.length || duplicateFigureTitles.length || staleTaxonomyIds.length || taxDupRefs || !audit.checks.cardIndexSynced || duplicateQuizIds.length || quizMissingFields.length || brokenQuizRefs.length || audit.checks.legacyIndexFiles.length) process.exitCode = 1;