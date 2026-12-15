import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../..');
const content = path.join(root, 'content');
const read = rel => JSON.parse(fs.readFileSync(path.join(content, rel), 'utf8'));
const hash = obj => 'sha256:' + crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');
const errors = [];
const warnings = [];
const counts = {};

const boardFiles = fs.readdirSync(path.join(content, 'knowledge/boards')).filter(f => f.endsWith('.json'));
const boards = [];
const cardIds = new Set();
let cardCount = 0;
for (const f of boardFiles) {
  const b = read(`knowledge/boards/${f}`);
  counts.boards = (counts.boards || 0) + 1;
  if (!b.board?.id) errors.push(`${f}: missing board.id`);
  if (!Array.isArray(b.cards)) { errors.push(`${f}: cards not array`); continue; }
  if (b.cardCount !== b.cards.length) errors.push(`${f}: cardCount ${b.cardCount} != ${b.cards.length}`);
  if (b.board?.declaredCount !== b.cards.length) warnings.push(`${f}: declared ${b.board?.declaredCount} != actual ${b.cards.length}`);
  const payload = { schemaVersion: b.schemaVersion, kind: b.kind, source: b.source, board: b.board, cardCount: b.cardCount, cards: b.cards };
  if (b.contentHash !== hash(payload)) errors.push(`${f}: contentHash mismatch`);
  for (const c of b.cards) {
    if (!c.id) errors.push(`${f}: card without id`);
    if (cardIds.has(c.id)) errors.push(`duplicate card id: ${c.id}`);
    cardIds.add(c.id);
    cardCount++;
  }
  boards.push({ id: b.board.id, title: b.board.title, subject: b.board.subject, cards: b.cards.length, hash: b.contentHash });
}
counts.cardsInBoards = cardCount;

const unassigned = read('knowledge/unassigned.json');
counts.unassigned = unassigned.cards?.length || 0;
for (const c of unassigned.cards || []) {
  if (!c.id) errors.push('unassigned card without id');
  if (cardIds.has(c.id)) errors.push(`duplicate card id: ${c.id}`);
  cardIds.add(c.id);
}
counts.cardsTotal = cardCount + counts.unassigned;

const quiz = read('knowledge/quiz.json');
counts.quiz = quiz.questions?.length || 0;
const terms = read('knowledge/terms.json');
counts.terms = Object.keys(terms.terms || {}).length;
const models = read('knowledge/models.json');
counts.models = (models.models?.aLine?.length || 0) + (models.models?.bLine?.length || 0) + (models.models?.cLine?.length || 0);
const tables = read('build/tables.json');
counts.buildTables = tables.tables?.length || 0;
for (const t of tables.tables || []) {
  if (!t.id) errors.push('build table without id');
  if (!Array.isArray(t.rows)) errors.push(`${t.id}: rows not array`);
}
const sections = read('build/sections.json');
counts.sections = sections.sections?.length || 0;
counts.quicklook = sections.quicklook ? 1 : 0;
const methods = read('methods/registry.json');
counts.methods = methods.methods?.length || 0;
const tools = read('toolbox/registry.json');
counts.tools = tools.tools?.length || 0;

const expected = read('manifest.json').counts;
for (const [k, v] of Object.entries(expected)) if (counts[k] !== v) errors.push(`count ${k}: ${counts[k]} != ${v}`);

const boardHashes = Object.fromEntries(boards.map(b => [b.id, b.hash]));
const prev = read('manifest.json');
const stable = Boolean(prev.generatedAt)
  && JSON.stringify(prev.counts) === JSON.stringify(counts)
  && JSON.stringify(prev.boardHashes) === JSON.stringify(boardHashes);

const manifest = {
  schemaVersion: 'content/v1',
  kind: 'content-manifest',
  generatedAt: stable ? prev.generatedAt : new Date().toISOString(),
  source: {
    knowledge: '学业工作台-数据-v3.8.11.json',
    build: '建设区/AI主题全景.html',
    methods: '应用-v2/methods/methods.registry.json',
    tools: '应用-v2/contracts/tool-index.json'
  },
  counts,
  boardHashes,
  status: errors.length ? 'invalid' : 'm4-indexed',
  errors,
  warnings
};
fs.writeFileSync(path.join(content, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
const report = { ...manifest, boards: boards.sort((a, b) => a.id.localeCompare(b.id)) };
fs.writeFileSync(path.join(content, 'reports/validate-content.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ status: manifest.status, counts, errors: errors.length, warnings: warnings.length }, null, 2));
if (errors.length) { console.error(errors.slice(0, 20).join('\n')); process.exitCode = 1; }
