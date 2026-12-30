// 课堂知识包 → content 的检查 / 暂存 / 写入
// 用法：
//   node scripts/knowledge-pack-intake.mjs --check
//   node scripts/knowledge-pack-intake.mjs --stage <dir>
//   node scripts/knowledge-pack-intake.mjs --apply
// 边界：概念卡写入 content/knowledge/boards（publishState=draft），方法卡追加进 content/methods/registry.json 的 subjectMethods；
// 例题、表格留在知识包内不转；跨包撞号按「非冲突编号最小序号」定先后，后出包冲突号顺延到同前缀下一个空号。
// 写入后：node scripts/build-indexes.mjs && node scripts/validate-content.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const WB = path.resolve(import.meta.dirname, '../..');
const PACK_ROOT = path.join(WB, '料', '知识资产', '课堂知识包');
const CONTENT = path.join(WB, 'content');
const args = process.argv.slice(2);
const STAGE = args.includes('--stage') ? path.resolve(args[args.indexOf('--stage') + 1]) : null;
const CHECK = args.includes('--check');
const APPLY = args.includes('--apply');
const BOARD_BY_SUBJECT = { 物理: 'WL-B01', 生物: 'SW-B01' };
const CODE_BY_SUBJECT = { 物理: 'WL', 生物: 'SW' };
const PACK_SOURCE = '料/知识资产/课堂知识包';
const TITLE_OVERRIDES = {
  '20261223-数学-06-23-二倍角公式的进阶方法\u0000KP-W06-C23-03': '找角关系（二倍角）',
  '20261223-数学-06-24-三角函数基础知识辅助角公式中档\u0000KP-W06-C24-04': '降次升角（辅助角）',
  '20261223-数学-06-26-三角函数常考模型恒等变换大梳理中档\u0000KP-W06-C26-04': '辅助角公式（模型梳理）',
  '20261223-数学-06-27-三角恒等变换：不会做题30分钟学会思路\u0000KP-W06-C27-03': '找角关系（配角换元）',
  '20261223-数学-06-27-三角恒等变换：不会做题30分钟学会思路\u0000KP-W06-C27-04': '缩角（三角形内角）',
  '20261223-物理-15-BV1DaCoY8EtC-自由落体\u0000KP-20261223-WL-85': '自由落体运动（三公式与比例）',
  '20261223-物理-17-BV1ZF14YoEiA-重力\u0000KP-20261223-WL-96': '重心（重力与悬挂法）'
};
const conceptTitle = (pack, c) => TITLE_OVERRIDES[`${pack.name}\u0000${c.id}`] || c.title;

const now = new Date();
const TODAY = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha256 = (s) => 'sha256:' + crypto.createHash('sha256').update(s).digest('hex');
const norm = (s) => String(s || '').toLowerCase().replace(/[\s\u3000“”‘’"'（）()【】\[\]{}，,。.、；;：:！!？?\-—_·~`]/g, '');
const writeIfChanged = (file, text) => {
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (old === text) return false;
  fs.writeFileSync(file, text, 'utf8');
  return true;
};
const parseSeq = (id) => {
  const m = /^(.*)-(\d+)$/.exec(String(id || ''));
  return m ? { prefix: m[1], seq: Number(m[2]), width: m[2].length } : null;
};

const kinds = ['concepts', 'methods', 'examples', 'tables'];
const packs = fs.readdirSync(PACK_ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort().map((name) => {
  const dir = path.join(PACK_ROOT, name);
  const manifest = readJson(path.join(dir, 'manifest.json'));
  const items = (file) => (fs.existsSync(path.join(dir, file)) ? readJson(path.join(dir, file)).items || [] : []);
  return { name, dir, manifest, concepts: items('concepts.json'), methods: items('methods.json'), examples: items('examples.json'), tables: items('tables.json') };
});

const owners = new Map();
for (const p of packs) for (const k of kinds) for (const it of p[k]) {
  if (!owners.has(it.id)) owners.set(it.id, new Set());
  owners.get(it.id).add(p.name);
}
const isShared = (id) => owners.get(id).size > 1;

const packRank = (p) => {
  let min = Infinity;
  for (const k of kinds) for (const it of p[k]) if (!isShared(it.id)) {
    const s = parseSeq(it.id);
    if (s) min = Math.min(min, s.seq);
  }
  return min;
};
const claimOrder = [...packs].sort((a, b) => packRank(a) - packRank(b) || a.name.localeCompare(b.name));
const maxSeq = new Map();
for (const id of owners.keys()) {
  const s = parseSeq(id);
  if (s) maxSeq.set(s.prefix, Math.max(maxSeq.get(s.prefix) || 0, s.seq));
}
const remap = new Map();
const remapLog = [];
const claimed = new Set();
for (const p of claimOrder) {
  for (const c of p.concepts) {
    let id = c.id;
    if (claimed.has(id)) {
      const s = parseSeq(id);
      if (!s) throw new Error(`编号无法顺延：${id}`);
      let n = (maxSeq.get(s.prefix) || 0) + 1;
      let to = `${s.prefix}-${String(n).padStart(s.width, '0')}`;
      while (claimed.has(to) || owners.has(to)) { n++; to = `${s.prefix}-${String(n).padStart(s.width, '0')}`; }
      maxSeq.set(s.prefix, n);
      remap.set(`${p.name}\u0000${id}`, to);
      remapLog.push({ pack: p.name, from: id, to });
      id = to;
    }
    claimed.add(id);
  }
}

const boardCache = new Map();
const boardDoc = (id) => {
  if (!boardCache.has(id)) {
    const file = path.join(CONTENT, 'knowledge', 'boards', `${id}.json`);
    const doc = readJson(file);
    const cards = doc.cards || [];
    boardCache.set(id, {
      file, doc, cards,
      byId: new Map(cards.map((c) => [c.id, c])),
      titles: new Map(cards.map((c) => [norm(c.disp_name || c.c || c.title), c])),
    });
  }
  return boardCache.get(id);
};
const boardIndexEntry = (boardId) => {
  const doc = boardDoc(boardId).doc;
  return { id: doc.board.id, title: doc.board.title, subject: doc.board.subject, bcode: doc.board.code || '' };
};

const registryFile = path.join(CONTENT, 'methods', 'registry.json');
const registryRaw = fs.readFileSync(registryFile, 'utf8');
const registry = JSON.parse(registryRaw);
const methodGroup = (code, subject) => {
  let g = (registry.subjectMethods || []).find((x) => x.code === code);
  if (!g) {
    g = { code, subject, sourceFile: '', sourcePath: '', items: [] };
    registry.subjectMethods = registry.subjectMethods || [];
    registry.subjectMethods.push(g);
  }
  return g;
};
const findMethod = (code, id) => {
  for (const g of registry.subjectMethods || []) for (const it of g.items || []) if (it.id === id) return { group: g, item: it };
  return null;
};

const shortPage = (anchor, topic) => {
  const tail = String(anchor || '').split('#').pop() || '';
  return tail ? `课堂整理稿 · ${tail}` : `课堂整理稿 · ${topic || ''}`.trim();
};

const buildCard = (pack, c, finalId, board) => ({
  id: finalId,
  s: board.subject,
  c: conceptTitle(pack, c),
  disp_name: conceptTitle(pack, c),
  board: board.title,
  bid: board.id,
  bcode: board.bcode,
  base: '',
  ex: [c.summary, ...(c.rules || []).map((x) => `规则：${x}`), ...(c.pitfalls || []).map((x) => `易错：${x}`)].filter(Boolean).join('\n'),
  kind: 'OK',
  glv: '',
  noncon: false,
  prov: { state: 'partial', source: `${PACK_SOURCE}/${pack.name}/concepts.json#${c.id}` },
  lifecycle: 'active',
  publishState: 'draft',
  intake: {
    schema: 'knowledge-intake/card/v1',
    pack: pack.name,
    sourceId: c.id,
    sourceTitle: c.title,
    sourceAnchor: c.source_anchor || '',
    rules: c.rules || [],
    pitfalls: c.pitfalls || [],
    relatedExamples: c.related_examples || [],
  },
});

const buildMethodItem = (pack, m, conceptIdOf) => ({
  id: m.id,
  origin: 'knowledge-pack',
  name: m.title,
  oneLine: m.summary || '',
  useIn: (m.recognition && m.recognition.keywords) || [],
  steps: (m.steps || []).map((s) => (typeof s === 'string' ? s : s.action)).filter(Boolean),
  sourcePage: shortPage(m.source_anchor, pack.manifest.topic),
  sourceFile: pack.name,
  type: m.type || '',
  recognition: m.recognition || {},
  stepsDetail: m.steps || [],
  decisionPoints: m.decision_points || [],
  pitfalls: m.pitfalls || [],
  formula: m.formula || '',
  relatedConcepts: (m.related_concepts || []).map((x) => conceptIdOf(x)),
  relatedExamples: m.related_examples || [],
  sourceAnchor: m.source_anchor || '',
});

const totals = {
  packs: packs.length,
  concepts: 0, concepts_new: 0, concepts_imported: 0, concepts_id_collision: 0, concepts_title_collision: 0,
  id_remap: remapLog.length,
  methods: 0, methods_new: 0, methods_imported: 0, methods_id_collision: 0,
  examples: 0, examples_quiz_eligible: 0,
  tables: 0, tables_build_eligible: 0,
  images_missing: 0, missing_expected: 0,
};
const candidates = { schema: 'knowledge-intake/staging/v1', generated: TODAY, remap: remapLog, packs: [], summary: totals };
const batch = [];
const seenTitles = new Map();

for (const pack of packs) {
  const man = pack.manifest;
  const subject = man.subject;
  const boardId = BOARD_BY_SUBJECT[subject];
  const board = boardId ? boardIndexEntry(boardId) : null;
  const bd = boardId ? boardDoc(boardId) : null;
  const code = CODE_BY_SUBJECT[subject];
  const entry = { pack: pack.name, subject, topic: man.topic, status: man.status, source_lesson: man.source_lesson, candidate_board: board ? board.id : null, remap: remapLog.filter((r) => r.pack === pack.name), concepts: [], methods: [], examples: [], tables: [] };

  for (const c of pack.concepts) {
    totals.concepts++;
    const finalId = remap.get(`${pack.name}\u0000${c.id}`) || c.id;
    const card = buildCard(pack, c, finalId, board || { id: '', title: '', subject, bcode: '' });
    const existing = bd ? bd.byId.get(finalId) : null;
    const own = Boolean(existing && existing.intake && existing.intake.pack === pack.name && existing.intake.sourceId === c.id);
    const titleKey = `${subject}|${norm(conceptTitle(pack, c))}`;
    let state = 'new';
    if (own) state = 'imported';
    else if (existing) state = 'id_collision';
    else if (bd && bd.titles.has(norm(conceptTitle(pack, c)))) state = 'title_collision';
    else if (seenTitles.has(titleKey) && seenTitles.get(titleKey) !== pack.name) state = 'title_collision';
    if (state === 'new') seenTitles.set(titleKey, pack.name);
    else if (state === 'imported') seenTitles.set(titleKey, pack.name);
    if (state === 'new') totals.concepts_new++;
    if (state === 'imported') totals.concepts_imported++;
    if (state === 'id_collision') totals.concepts_id_collision++;
    if (state === 'title_collision') totals.concepts_title_collision++;
    entry.concepts.push({ source: c, final_id: finalId, state, id_collision: state === 'id_collision', title_collision: state === 'title_collision', card });
    if (state === 'new' || state === 'imported') batch.push({ kind: 'card', boardId, pack: pack.name, sourceId: c.id, state, card });
  }

  for (const m of pack.methods) {
    totals.methods++;
    const conceptIdOf = (id) => remap.get(`${pack.name}\u0000${id}`) || id;
    const item = buildMethodItem(pack, m, conceptIdOf);
    const found = code ? findMethod(code, m.id) : null;
    const own = Boolean(found && found.item.origin === 'knowledge-pack');
    const state = own ? 'imported' : (found ? 'id_collision' : 'new');
    if (state === 'new') totals.methods_new++;
    if (state === 'imported') totals.methods_imported++;
    if (state === 'id_collision') totals.methods_id_collision++;
    entry.methods.push({ id: m.id, state, id_collision: state === 'id_collision', target: code ? `content/methods/registry.json#subjectMethods[${code}]` : null, item });
    if (state === 'new' || state === 'imported') batch.push({ kind: 'method', code, subject, pack: pack.name, item, state });
  }

  for (const e of pack.examples) {
    totals.examples++;
    const missing = ['type', 'no', 'q'].filter((k) => !(k in e));
    if (!missing.length) totals.examples_quiz_eligible++;
    const image = e.image ? path.resolve(pack.dir, e.image) : null;
    const imageOk = Boolean(image && fs.existsSync(image));
    if (!imageOk) {
      totals.images_missing++;
      if (subject === '生物' && pack.name.includes('被动运输')) totals.missing_expected++;
    }
    entry.examples.push({ id: e.id, title: e.title, answer: e.answer, image_ok: imageOk, eligible_for_quiz: !missing.length, missing_quiz_fields: missing, target: 'knowledge-pack-only' });
  }

  for (const t of pack.tables) {
    totals.tables++;
    const missing = ['headers', 'boardId', 'sectionId'].filter((k) => !(k in t));
    if (!missing.length) totals.tables_build_eligible++;
    entry.tables.push({ id: t.id, title: t.title, eligible_for_build_tables: !missing.length, missing_build_fields: missing, target: 'knowledge-pack-only' });
  }

  candidates.packs.push(entry);
}
candidates.summary = totals;

const bad = totals.concepts_id_collision + totals.concepts_title_collision + totals.methods_id_collision;

if (STAGE) {
  fs.mkdirSync(STAGE, { recursive: true });
  const out = path.join(STAGE, 'staging-candidates.json');
  fs.writeFileSync(out, JSON.stringify(candidates, null, 2), 'utf8');
  console.log(`STAGED ${out}`);
}
if (CHECK) {
  console.log(JSON.stringify({ check: bad === 0 ? 'PASS' : 'FAIL', summary: totals }, null, 2));
  process.exit(bad === 0 ? 0 : 1);
}
if (APPLY) {
  if (bad) {
    console.log(JSON.stringify({ applied: false, reason: '冲突未清，未写入', summary: totals }, null, 2));
    process.exit(1);
  }
  const written = [];
  const byBoard = new Map();
  for (const row of batch) {
    if (row.kind !== 'card') continue;
    if (!row.boardId) continue;
    if (!byBoard.has(row.boardId)) byBoard.set(row.boardId, []);
    byBoard.get(row.boardId).push(row);
  }
  for (const [boardId, rows] of byBoard) {
    const bd = boardDoc(boardId);
    let changed = false;
    for (const row of rows) {
      const idx = bd.cards.findIndex((c) => c.id === row.card.id);
      if (idx >= 0) {
        const cur = bd.cards[idx];
        const own = cur.intake && cur.intake.pack === row.pack && cur.intake.sourceId === row.sourceId;
        if (!own) throw new Error(`卡号被占用：${row.card.id}`);
        if (JSON.stringify(cur) !== JSON.stringify(row.card)) { bd.cards[idx] = row.card; changed = true; }
      } else {
        bd.cards.push(row.card);
        changed = true;
      }
    }
    const doc = bd.doc;
    doc.cards = bd.cards;
    doc.cardCount = bd.cards.length;
    if (doc.board) doc.board.declaredCount = bd.cards.length;
    const payload = { schemaVersion: doc.schemaVersion, kind: doc.kind, source: doc.source, board: doc.board, cardCount: doc.cardCount, cards: doc.cards };
    const next = sha256(JSON.stringify(payload));
    if (next !== doc.contentHash) { doc.contentHash = next; changed = true; }
    if (changed && writeIfChanged(bd.file, JSON.stringify(doc, null, 2) + '\n')) written.push(`content/knowledge/boards/${boardId}.json`);
  }

  const boardsDir = path.join(CONTENT, 'knowledge', 'boards');
  const boardFiles = fs.readdirSync(boardsDir).filter((f) => f.endsWith('.json')).sort();
  const allCards = boardFiles.flatMap((f) => readJson(path.join(boardsDir, f)).cards || []).concat(readJson(path.join(CONTENT, 'knowledge', 'unassigned.json')).cards || []);
  const indexFile = path.join(CONTENT, 'knowledge', 'card-index.json');
  const indexDoc = readJson(indexFile);
  const nextIndex = { ...indexDoc, count: allCards.length, cards: allCards.map((c) => ({ id: c.id, bid: c.bid || '', subject: c.s || '', board: c.board || '', title: c.disp_name || c.c || c.title || '', kind: c.kind || '' })) };
  if (writeIfChanged(indexFile, JSON.stringify(nextIndex, null, 2) + '\n')) written.push('content/knowledge/card-index.json');

  const before = registryRaw;
  for (const row of batch) {
    if (row.kind !== 'method' || !row.code) continue;
    const g = methodGroup(row.code, row.subject);
    const idx = g.items.findIndex((x) => x.id === row.item.id);
    if (idx >= 0) {
      if (g.items[idx].origin !== 'knowledge-pack') throw new Error(`方法号被占用：${row.item.id}`);
      g.items[idx] = row.item;
    } else {
      g.items.push(row.item);
    }
  }
  const eol = before.includes('\r\n') ? '\r\n' : '\n';
  let registryText = JSON.stringify(registry, null, 2).replace(/\n/g, eol);
  if (registryText !== before) {
    if (registry.updated !== TODAY) registry.updated = TODAY;
    registryText = JSON.stringify(registry, null, 2).replace(/\n/g, eol);
    if (writeIfChanged(registryFile, registryText)) written.push('content/methods/registry.json');
  }
  console.log(JSON.stringify({ applied: true, written, summary: totals }, null, 2));
  process.exit(0);
}
console.log(JSON.stringify(totals, null, 2));