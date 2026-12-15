// 重算板块 contentHash：改过 cards 但没刷哈希时用，改完必须重跑 validate-content
// 用法：node scripts/stamp-board-hash.mjs [HX-B01.json ...]  不带参数=全部
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const content = path.resolve(import.meta.dirname, '..');
const boardDir = path.join(content, 'knowledge/boards');
const hash = (obj) => 'sha256:' + crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : fs.readdirSync(boardDir).filter((f) => f.endsWith('.json'));
const changed = [];
for (const f of files) {
  const p = path.join(boardDir, f);
  const b = JSON.parse(fs.readFileSync(p, 'utf8'));
  const payload = { schemaVersion: b.schemaVersion, kind: b.kind, source: b.source, board: b.board, cardCount: b.cardCount, cards: b.cards };
  const next = hash(payload);
  if (next === b.contentHash) continue;
  b.contentHash = next;
  fs.writeFileSync(p, JSON.stringify(b, null, 2) + '\n', 'utf8');
  changed.push(f);
}
console.log(changed.length ? `已刷新 ${changed.length} 个：${changed.join('、')}` : '哈希全部已是最新');