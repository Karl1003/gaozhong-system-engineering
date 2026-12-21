import fs from 'node:fs';
import path from 'node:path';

const WB = path.resolve(import.meta.dirname, '../..');
const PACK_ROOT = path.join(WB, '料', '知识资产', '课堂知识包');
const CONTENT = path.join(WB, 'content');
const args = process.argv.slice(2);
const stageIdx = args.indexOf('--stage');
const STAGE = stageIdx >= 0 ? path.resolve(args[stageIdx + 1]) : null;
const CHECK = args.includes('--check');
const BOARD_BY_SUBJECT = { 物理: 'WL-B01', 生物: 'SW-B01' };

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const loadBoard = (id) => readJson(path.join(CONTENT, 'knowledge', 'boards', `${id}.json`));
const norm = (s) => String(s || '').toLowerCase().replace(/[\s\u3000“”‘’"'（）()【】\[\]{}，,。.、；;：:！!？?\-—_·~`]/g, '');

const boardCache = new Map();
const boardInfo = (id) => {
  if (!boardCache.has(id)) {
    const d = loadBoard(id);
    const cards = d.cards || [];
    boardCache.set(id, {
      id: d.board.id,
      title: d.board.title,
      subject: d.board.subject,
      prefix: d.board.displayPrefix,
      cards,
      ids: new Set(cards.map((c) => c.id)),
      titles: new Set(cards.map((c) => norm(c.disp_name || c.c || c.title))),
    });
  }
  return boardCache.get(id);
};

const methodRegistry = readJson(path.join(CONTENT, 'methods', 'registry.json'));
const existingMethodIds = new Set();
for (const m of methodRegistry.methods || []) existingMethodIds.add(m.id);
for (const sm of methodRegistry.subjectMethods || []) for (const it of sm.items || []) existingMethodIds.add(it.id);
const existingSubjectFields = new Set(Object.keys(((methodRegistry.subjectMethods || [])[0] || {}).items?.[0] || {}));

const packs = fs.readdirSync(PACK_ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const candidates = { schema: 'knowledge-intake/staging/v1', generated: '2026-12-21', packs: [], summary: {} };
const totals = { packs: packs.length, concepts: 0, concepts_candidate: 0, concepts_id_collision: 0, concepts_title_collision: 0, methods: 0, methods_id_collision: 0, examples: 0, examples_quiz_eligible: 0, tables: 0, tables_build_eligible: 0, images_missing: 0, missing_expected: 0 };

for (const pack of packs) {
  const dir = path.join(PACK_ROOT, pack);
  const man = readJson(path.join(dir, 'manifest.json'));
  const subject = man.subject;
  const boardId = BOARD_BY_SUBJECT[subject];
  const board = boardId ? boardInfo(boardId) : null;
  const entry = { pack, subject, topic: man.topic, status: man.status, source_lesson: man.source_lesson, candidate_board: board ? board.id : null, concepts: [], methods: [], examples: [], tables: [] };

  const conceptsFile = path.join(dir, 'concepts.json');
  if (fs.existsSync(conceptsFile)) {
    for (const c of readJson(conceptsFile).items || []) {
      totals.concepts++;
      const idCol = Boolean(board?.ids.has(c.id));
      const titleCol = Boolean(board && board.titles.has(norm(c.title)));
      if (idCol) totals.concepts_id_collision++;
      if (titleCol) totals.concepts_title_collision++;
      const card = {
        id: c.id,
        bid: board?.id || '',
        board: board?.title || '',
        s: subject,
        c: c.title,
        disp_name: c.title,
        ex: [c.summary, ...(c.rules || []).map((x) => `规则：${x}`), ...(c.pitfalls || []).map((x) => `易错：${x}`)].filter(Boolean).join('\n'),
        kind: 'OK',
        prov: { state: 'partial', source: `${pack}/${c.source_anchor || 'concepts.json'}` },
        lifecycle: 'active',
        publishState: 'draft',
        intake: { pack, source_anchor: c.source_anchor || '', rules: c.rules || [], pitfalls: c.pitfalls || [], related_examples: c.related_examples || [] },
      };
      if (board && !idCol && !titleCol) totals.concepts_candidate++;
      entry.concepts.push({ source: c, candidate: card, id_collision: idCol, title_collision: titleCol });
    }
  }

  const methodsFile = path.join(dir, 'methods.json');
  if (fs.existsSync(methodsFile)) {
    for (const m of readJson(methodsFile).items || []) {
      totals.methods++;
      const idCol = existingMethodIds.has(m.id);
      if (idCol) totals.methods_id_collision++;
      entry.methods.push({
        id: m.id,
        id_collision: idCol,
        target: board ? `content/methods/registry.json#subjectMethods[${subject}]` : null,
        legacy_preview: {
          id: m.id,
          name: m.title,
          oneLine: m.summary,
          useIn: m.recognition?.keywords || [],
          steps: (m.steps || []).map((s) => (typeof s === 'string' ? s : s.action)),
          sourcePage: m.source_anchor || '',
          sourceFile: pack,
        },
        extended: {
          type: m.type || '',
          steps_detail: m.steps || [],
          recognition: m.recognition || {},
          decision_points: m.decision_points || [],
          pitfalls: m.pitfalls || [],
          formula: m.formula || '',
          related_concepts: m.related_concepts || [],
          related_examples: m.related_examples || [],
          source_anchor: m.source_anchor || '',
        },
        field_gap: {
          existing_subject_fields: [...existingSubjectFields].sort(),
          pack_fields: Object.keys(m).sort(),
          missing_in_existing: ['recognition', 'decision_points', 'pitfalls', 'formula', 'related_concepts', 'related_examples', 'steps_detail'].filter((k) => !existingSubjectFields.has(k)),
        },
      });
    }
  }

  const examplesFile = path.join(dir, 'examples.json');
  if (fs.existsSync(examplesFile)) {
    for (const e of readJson(examplesFile).items || []) {
      totals.examples++;
      const missing = ['type', 'no', 'q'].filter((k) => !(k in e));
      const eligible = missing.length === 0;
      if (eligible) totals.examples_quiz_eligible++;
      const image = e.image ? path.resolve(dir, e.image) : null;
      const imageOk = Boolean(image && fs.existsSync(image));
      if (!imageOk) {
        totals.images_missing++;
        if (subject === '生物' && pack.includes('被动运输')) totals.missing_expected++;
      }
      entry.examples.push({ id: e.id, title: e.title, answer: e.answer, image_ok: imageOk, eligible_for_quiz: eligible, missing_quiz_fields: missing, target: 'knowledge-pack-only' });
    }
  }

  const tablesFile = path.join(dir, 'tables.json');
  if (fs.existsSync(tablesFile)) {
    for (const t of readJson(tablesFile).items || []) {
      totals.tables++;
      const missing = ['headers', 'boardId', 'sectionId'].filter((k) => !(k in t));
      const eligible = missing.length === 0;
      if (eligible) totals.tables_build_eligible++;
      entry.tables.push({ id: t.id, title: t.title, eligible_for_build_tables: eligible, missing_build_fields: missing, target: 'knowledge-pack-only' });
    }
  }

  candidates.packs.push(entry);
}
candidates.summary = totals;

if (STAGE) {
  fs.mkdirSync(STAGE, { recursive: true });
  const out = path.join(STAGE, 'staging-candidates.json');
  fs.writeFileSync(out, JSON.stringify(candidates, null, 2), 'utf8');
  console.log(`STAGED ${out}`);
}
if (CHECK) {
  const bad = totals.concepts_id_collision + totals.concepts_title_collision + totals.methods_id_collision;
  console.log(JSON.stringify({ check: bad === 0 ? 'PASS' : 'FAIL', summary: totals }, null, 2));
  process.exit(bad === 0 ? 0 : 1);
}
console.log(JSON.stringify(totals, null, 2));