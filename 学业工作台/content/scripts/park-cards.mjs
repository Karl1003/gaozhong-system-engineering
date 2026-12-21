// 概念卡清理：按 content/indexes/concept-park.v1.json 把指定卡片移出板块，放进 unassigned。
// 只动内容源与索引计数；不删卡。改完必须跑 validate-content 与 build-data。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const content = path.resolve(import.meta.dirname, '..');
const root = path.resolve(content, '..');
const read = (rel) => JSON.parse(fs.readFileSync(path.join(content, rel), 'utf8'));
const write = (rel, obj) => fs.writeFileSync(path.join(content, rel), JSON.stringify(obj, null, 2) + '\n', 'utf8');
const hash = (obj) => 'sha256:' + crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');

const parkDoc = read('indexes/concept-park.v1.json');
const parkMap = new Map((parkDoc.cards || []).filter((x) => x && x.id).map((x) => [x.id, x]));
const parkIds = new Set(parkMap.keys());
const parkDate = parkDoc.updated || '2026-12-21';
if (!parkIds.size) {
  console.log('concept-park：没有待移卡片');
  process.exit(0);
}

const boardDir = path.join(content, 'knowledge/boards');
const boardFiles = fs.readdirSync(boardDir).filter((f) => f.endsWith('.json'));
const moved = [];
const changedBoards = [];

for (const f of boardFiles) {
  const file = path.join(boardDir, f);
  const b = JSON.parse(fs.readFileSync(file, 'utf8'));
  const keep = [];
  let hit = 0;
  for (const card of b.cards || []) {
    if (parkIds.has(card.id)) {
      moved.push({ card, fromBoard: b.board.id, reason: parkMap.get(card.id).reason });
      hit++;
    } else {
      keep.push(card);
    }
  }
  if (!hit) continue;
  b.cards = keep;
  b.cardCount = keep.length;
  if (b.board && Number.isInteger(b.board.declaredCount)) b.board.declaredCount = keep.length;
  const payload = { schemaVersion: b.schemaVersion, kind: b.kind, source: b.source, board: b.board, cardCount: b.cardCount, cards: b.cards };
  b.contentHash = hash(payload);
  write(path.join('knowledge/boards', f), b);
  changedBoards.push({ id: b.board.id, hash: b.contentHash, count: keep.length });
}

if (!moved.length) {
  console.log('concept-park：板块里没有匹配的卡，未写入');
  process.exit(0);
}

const unassigned = read('knowledge/unassigned.json');
const existing = new Set((unassigned.cards || []).map((c) => c.id));
for (const { card, fromBoard, reason } of moved) {
  if (existing.has(card.id)) continue;
  unassigned.cards.push({
    ...card,
    bid: '',
    bcode: '',
    board: '★非概念·视图层清除',
    noncon: true,
    noncon_reason: `${parkDate} 概念卡清理：${reason || 'OCR/FRAG 残片，移出板块'}`,
    fromBoard
  });
  existing.add(card.id);
}
unassigned.cardCount = unassigned.cards.length;
unassigned.note = `bid 不在 43 板块中的卡；当前 ${unassigned.cardCount} 张，board=★非概念·视图层清除。保留在源仓，不静默丢失。`;
const unassignedPayload = {
  schemaVersion: unassigned.schemaVersion,
  kind: unassigned.kind,
  source: unassigned.source,
  note: unassigned.note,
  cardCount: unassigned.cardCount,
  cards: unassigned.cards
};
unassigned.contentHash = hash(unassignedPayload);
write('knowledge/unassigned.json', unassigned);

const manifest = read('manifest.json');
manifest.counts.cardsInBoards -= moved.length;
manifest.counts.unassigned = unassigned.cardCount;
manifest.counts.cardsTotal = manifest.counts.cardsInBoards + manifest.counts.unassigned;
manifest.generatedAt = new Date().toISOString();
for (const b of changedBoards) manifest.boardHashes[b.id] = b.hash;
write('manifest.json', manifest);

const index = read('indexes/board-index.json');
const byId = new Map(changedBoards.map((b) => [b.id, b.count]));
for (const b of index.boards) if (byId.has(b.id)) b.count = byId.get(b.id);
index.updated = parkDate;
write('indexes/board-index.json', index);

console.log(`concept-park：移出 ${moved.length} 张，blocks ${changedBoards.length} 个；板块 ${manifest.counts.cardsInBoards}，未归 ${manifest.counts.unassigned}，总 ${manifest.counts.cardsTotal}`);