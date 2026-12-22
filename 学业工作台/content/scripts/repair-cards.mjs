// 概念卡修复：按 content/indexes/concept-repair.v1.json 修标题与释义，不动 id、不移板块。
// 改完必须跑 build-data、validate-content 与 build-config。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const content = path.resolve(import.meta.dirname, '..');
const read = (rel) => JSON.parse(fs.readFileSync(path.join(content, rel), 'utf8'));
const write = (rel, obj) => fs.writeFileSync(path.join(content, rel), JSON.stringify(obj, null, 2) + '\n', 'utf8');
const hash = (obj) => 'sha256:' + crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');

const repair = read('indexes/concept-repair.v1.json');
const wanted = new Map((repair.cards || []).map((x) => [x.id, x]));
if (!wanted.size) {
  console.log('concept-repair：没有待修复卡片');
  process.exit(0);
}

const boardDir = path.join(content, 'knowledge/boards');
const touched = new Map();
let fixed = 0;

for (const f of fs.readdirSync(boardDir).filter((x) => x.endsWith('.json'))) {
  const file = path.join(boardDir, f);
  const b = JSON.parse(fs.readFileSync(file, 'utf8'));
  let dirty = false;
  for (const card of b.cards || []) {
    const patch = wanted.get(card.id);
    if (!patch) continue;
    const before = JSON.stringify([card.c, card.disp_name, card.ex, card.kind, card.noncon, card.noncon_reason]);
    card.c = patch.title;
    card.disp_name = patch.title;
    if (patch.ex) card.ex = patch.ex;
    card.kind = 'OK';
    delete card.noncon;
    delete card.noncon_reason;
    if (JSON.stringify([card.c, card.disp_name, card.ex, card.kind, card.noncon, card.noncon_reason]) !== before) {
      dirty = true;
      fixed++;
    }
    wanted.delete(card.id);
  }
  if (!dirty) continue;
  const payload = { schemaVersion: b.schemaVersion, kind: b.kind, source: b.source, board: b.board, cardCount: b.cardCount, cards: b.cards };
  b.contentHash = hash(payload);
  write(path.join('knowledge/boards', f), b);
  touched.set(b.board.id, b.contentHash);
}

if (wanted.size) {
  const archiveDir = path.join(content, 'knowledge/out-of-scope');
  let archived = 0;
  if (fs.existsSync(archiveDir)) {
    for (const f of fs.readdirSync(archiveDir).filter((x) => x.endsWith('.json'))) {
      const a = JSON.parse(fs.readFileSync(path.join(archiveDir, f), 'utf8'));
      for (const card of a.cards || []) {
        if (wanted.has(card.id)) {
          wanted.delete(card.id);
          archived++;
        }
      }
    }
  }
  if (archived) console.log(`concept-repair：${archived} 张已在另册，跳过`);
}

if (wanted.size) {
  console.error('concept-repair：以下 id 未在板块中找到：' + [...wanted.keys()].join('、'));
  process.exit(1);
}
if (!fixed) {
  console.log('concept-repair：卡片已是最新，未写入');
  process.exit(0);
}

const manifest = read('manifest.json');
for (const [id, h] of touched) manifest.boardHashes[id] = h;
manifest.generatedAt = new Date().toISOString();
write('manifest.json', manifest);

console.log(`concept-repair：修复 ${fixed} 张，涉及板块 ${touched.size} 个`);