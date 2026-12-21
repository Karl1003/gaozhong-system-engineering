// 范围另册：按 curriculum-policy.json 的 examScope.cards 把越界卡片从活动板块移入另册。
// 只动范围归属与索引计数；保留原卡与来源，不删卡。改完必须跑 validate-content 与 build-all。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../..');
const contentDir = path.join(root, 'content');
const appDir = path.join(root, '应用');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const writeJson = (p, obj) => fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8');
const hash = (obj) => 'sha256:' + crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');

const policy = readJson(path.join(appDir, 'contracts', 'curriculum-policy.json'));
const cardScope = policy.examScope && policy.examScope.cards;
if (!cardScope || !cardScope.subjects) {
  console.error('FAIL curriculum-policy.json 缺少 examScope.cards.subjects');
  process.exit(1);
}

const boardsDir = path.join(contentDir, 'knowledge', 'boards');
const boardFiles = fs.readdirSync(boardsDir).filter((f) => f.endsWith('.json')).sort();
const boardDocs = new Map(boardFiles.map((f) => [f, readJson(path.join(boardsDir, f))]));
const unassigned = readJson(path.join(contentDir, 'knowledge', 'unassigned.json'));
const existingIndex = readJson(path.join(contentDir, 'knowledge', 'card-index.json'));
const SUBJECT_NAME = { SX: '数学' };
const ARCHIVE_REASON = (code) => `非人教A版必修第一册主题（examScope.cards.${code}.out）`;
const errors = [];
const changes = [];

for (const [code, cfg] of Object.entries(cardScope.subjects)) {
  const inSet = new Set(Array.isArray(cfg.in) ? cfg.in : []);
  const outSet = new Set(Array.isArray(cfg.out) ? cfg.out : []);
  if (!cfg.archiveFile) { errors.push(`${code}: 缺少 archiveFile`); continue; }
  for (const id of inSet) if (outSet.has(id)) errors.push(`${code}: 重复归类 ${id}`);
  const archivePath = path.join(root, cfg.archiveFile);
  const oldArchive = fs.existsSync(archivePath) ? readJson(archivePath) : null;
  const archiveById = new Map((oldArchive && oldArchive.cards || []).map((c) => [c.id, c]));
  const activeIds = new Set();
  const seen = new Set();
  const moved = [];
  const restored = [];

  for (const [file, b] of boardDocs) {
    if (!b.board || !String(b.board.id || '').startsWith(code + '-')) continue;
    const keep = [];
    for (const c of b.cards || []) {
      if (seen.has(c.id)) errors.push(`${code}: 卡片 id 重复 ${c.id}`);
      seen.add(c.id);
      if (inSet.has(c.id)) { keep.push(c); activeIds.add(c.id); }
      else if (outSet.has(c.id)) { moved.push({ card: c, fromBoard: b.board.id }); }
      else errors.push(`${code}: ${b.board.id}/${c.id} 不在 examScope.cards 分类内`);
    }
    if (keep.length !== b.cards.length || keep.length !== b.cardCount) {
      b.cards = keep;
      b.cardCount = keep.length;
      if (b.board && Number.isInteger(b.board.declaredCount)) b.board.declaredCount = keep.length;
      const payload = { schemaVersion: b.schemaVersion, kind: b.kind, source: b.source, board: b.board, cardCount: b.cardCount, cards: b.cards };
      b.contentHash = hash(payload);
      writeJson(path.join(boardsDir, file), b);
      changes.push({ board: b.board.id, count: keep.length, hash: b.contentHash });
    }
  }
  for (const b of boardDocs.values()) {
    if (!b.board || !String(b.board.id || '').startsWith(code + '-')) continue;
    for (const c of b.cards || []) if (inSet.has(c.id)) activeIds.add(c.id);
  }

  for (const [id, card] of archiveById) {
    if (!inSet.has(id) && !outSet.has(id)) { errors.push(`${code}: 另册卡片不在 examScope.cards 分类内 ${id}`); continue; }
    if (inSet.has(id)) {
      const targetId = card.archivedFrom;
      const target = [...boardDocs.values()].find((b) => b.board && b.board.id === targetId);
      if (!target) { errors.push(`${code}: 回迁目标板块不存在 ${id} -> ${targetId}`); continue; }
      const { archivedFrom, archiveReason, ...rest } = card;
      target.cards.push(rest);
      target.cardCount = target.cards.length;
      if (target.board && Number.isInteger(target.board.declaredCount)) target.board.declaredCount = target.cardCount;
      const payload = { schemaVersion: target.schemaVersion, kind: target.kind, source: target.source, board: target.board, cardCount: target.cardCount, cards: target.cards };
      target.contentHash = hash(payload);
      restored.push({ card: rest, board: target.board.id });
      archiveById.delete(id);
      activeIds.add(id);
    }
  }
  for (const r of restored) {
    const file = boardFiles.find((f) => boardDocs.get(f).board.id === r.board);
    if (file) {
      writeJson(path.join(boardsDir, file), boardDocs.get(file));
      changes.push({ board: r.board, count: boardDocs.get(file).cardCount, hash: boardDocs.get(file).contentHash, restored: true });
    }
  }

  for (const { card, fromBoard } of moved) {
    archiveById.set(card.id, { ...card, archivedFrom: fromBoard, archiveReason: ARCHIVE_REASON(code) });
  }
  for (const id of inSet) if (!activeIds.has(id)) errors.push(`${code}: in 卡片不存在于活动板块 ${id}`);
  for (const id of outSet) if (!archiveById.has(id)) errors.push(`${code}: out 卡片未落另册 ${id}`);
  for (const id of activeIds) if (outSet.has(id)) errors.push(`${code}: out 卡片仍在活动板块 ${id}`);

  if (errors.length) continue;

  const byBoard = {};
  for (const c of archiveById.values()) {
    const k = c.archivedFrom || '未知';
    byBoard[k] = (byBoard[k] || 0) + 1;
  }
  const sortedByBoard = Object.fromEntries(Object.entries(byBoard).sort(([a], [b]) => a.localeCompare(b)));
  const archiveCards = [...archiveById.values()];
  const note = `另册归档：按人教A版必修第一册主题判为越界的${SUBJECT_NAME[code] || code}卡片；已从活动板块移出，保留原卡与来源，不进入活动板块、card-index、学习推进与范围判定。回迁请改 curriculum-policy.json 的 examScope.cards.${code} 后重跑 archive-cards.mjs。`;
  const payload = {
    schemaVersion: 'content/v1',
    kind: 'knowledge-out-of-scope',
    subject: code,
    subjectName: SUBJECT_NAME[code] || code,
    policy: { source: '应用/contracts/curriculum-policy.json#examScope.cards', updated: cardScope.updated || '', rule: cardScope.rule || '' },
    count: archiveCards.length,
    byBoard: sortedByBoard,
    note,
    cards: archiveCards
  };
  const doc = { ...payload, contentHash: hash(payload) };
  const nextText = JSON.stringify(doc, null, 2) + '\n';
  const prevText = fs.existsSync(archivePath) ? fs.readFileSync(archivePath, 'utf8') : '';
  if (nextText !== prevText) {
    fs.mkdirSync(path.dirname(archivePath), { recursive: true });
    fs.writeFileSync(archivePath, nextText, 'utf8');
  }
  console.log(`${code} 另册：活动 ${activeIds.size} 张，另册 ${archiveCards.length} 张（本轮移出 ${moved.length}，回迁 ${restored.length}）`);
}

if (errors.length) {
  for (const e of errors) console.error('FAIL ' + e);
  process.exit(1);
}

const indexCards = [];
for (const file of boardFiles) {
  const b = boardDocs.get(file);
  for (const c of b.cards || []) {
    indexCards.push({ id: c.id, bid: c.bid || b.board?.id || '', subject: c.s, board: b.board?.title || '', title: c.disp_name || c.c, kind: c.kind || 'OK' });
  }
}
for (const c of unassigned.cards || []) {
  indexCards.push({ id: c.id, bid: '', subject: c.s, board: c.board || '', title: c.disp_name || c.c, kind: c.kind || 'OK' });
}
writeJson(path.join(contentDir, 'knowledge', 'card-index.json'), { ...existingIndex, count: indexCards.length, cards: indexCards });
console.log(`card-index：${indexCards.length} 张（活动板块＋未归类，不含另册）`);