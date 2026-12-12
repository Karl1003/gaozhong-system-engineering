import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../..');
const content = path.join(root, 'content');
const boardDir = path.join(content, 'knowledge/boards');
const index = JSON.parse(fs.readFileSync(path.join(root, '应用-v2/methods/board-index.json'), 'utf8'));
const meta = new Map((index.boards || []).map(b => [b.id, b]));
const hash = obj => 'sha256:' + crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');
const errors = [];
const updated = [];

for (const f of fs.readdirSync(boardDir).filter(f => f.endsWith('.json'))) {
  const p = path.join(boardDir, f);
  const b = JSON.parse(fs.readFileSync(p, 'utf8'));
  const m = meta.get(b.board.id);
  if (!m) { errors.push(`${b.board.id}: not in board-index`); continue; }
  b.board.template = m.template || 'concept';
  b.board.status = m.status || 'active';
  b.board.route = m.route || `knowledge://board/${b.board.id}`;
  const payload = { schemaVersion: b.schemaVersion, kind: b.kind, source: b.source, board: b.board, cardCount: b.cardCount, cards: b.cards };
  b.contentHash = hash(payload);
  fs.writeFileSync(p, JSON.stringify(b, null, 2) + '\n', 'utf8');
  updated.push({ id: b.board.id, template: b.board.template, status: b.board.status, hash: b.contentHash });
}
const report = {
  schemaVersion: 'content/v1',
  kind: 'normalize-board-meta',
  generatedAt: new Date().toISOString(),
  updated: updated.length,
  errors,
  boards: updated
};
fs.mkdirSync(path.join(content, 'reports'), { recursive: true });
fs.writeFileSync(path.join(content, 'reports/normalize-board-meta.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ updated: updated.length, errors: errors.length }, null, 2));
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
