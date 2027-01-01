import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ISO = path.resolve(HERE, '..');
const CHANGES = path.join(ISO, '修订候选-v32/data/changes.json');
const MODELS = path.join(ISO, 'v26-统一题目模型层/data/unified-model-cards.json');
const PHYS_CARDS = path.join(ISO, '物理15题判断卡-v1/cards.mjs');

const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

export function parsePath(p) {
  const parts = [];
  for (const seg of String(p).split('.')) {
    const m = seg.match(/^([A-Za-z0-9_]+)((\[\d+\])*)$/);
    if (!m) throw new Error('bad path ' + p);
    parts.push(m[1]);
    for (const ix of m[2].match(/\[\d+\]/g) || []) parts.push(Number(ix.slice(1, -1)));
  }
  return parts;
}
export function getPath(o, parts) { let v = o; for (const k of parts) { if (v === null || v === undefined || !(k in v)) return undefined; v = v[k]; } return v; }
export function setPath(o, parts, val) { let v = o; for (let i = 0; i < parts.length - 1; i++) v = v[parts[i]]; v[parts[parts.length - 1]] = val; }

export function loadChanges() { return JSON.parse(fs.readFileSync(CHANGES, 'utf8')); }

export function applyJsonEdits(file, items, cardKey, arrKey) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const byId = new Map(data[arrKey].map((c) => [c.id, c]));
  const log = [];
  for (const c of items) {
    const card = byId.get(c.cardId);
    if (!card) throw new Error('card missing ' + c.cardId);
    const parts = parsePath(c.path);
    const cur = getPath(card, parts);
    if (!eq(cur, c.before)) throw new Error(`before mismatch ${c.cardId} ${c.path}: got ${JSON.stringify(cur).slice(0, 80)}`);
    setPath(card, parts, c.after);
    log.push(`${c.seq} ${c.cardId} ${c.path}`);
  }
  return { data, log };
}

export function runModels() {
  const d = loadChanges();
  const items = d.changes.filter((c) => c.source === 'models');
  const before = sha256(fs.readFileSync(MODELS));
  const { data, log } = applyJsonEdits(MODELS, items, 'modelCards', 'modelCards');
  const out = JSON.stringify(data, null, 2) + '\n';
  fs.writeFileSync(MODELS, out, 'utf8');
  console.log(`WRITEBACK_MODELS_OK edits=${items.length} cards=${new Set(items.map((c) => c.cardId)).size} sha=${before.slice(0, 8)}->${sha256(out).slice(0, 8)}`);
}

export function runPhysics() {
  const d = loadChanges();
  const items = d.changes.filter((c) => c.source === 'physics');
  const srcData = JSON.parse(fs.readFileSync(path.join(ISO, '物理15题判断卡-v1/data/物理15题判断卡-v1.json'), 'utf8'));
  const cardById = new Map([...srcData.typeCards, ...srcData.compositeCards, ...srcData.questionCards].map((c) => [c.id, c]));
  let text = fs.readFileSync(PHYS_CARDS, 'utf8');
  const beforeSha = sha256(Buffer.from(text, 'utf8'));
  const hit = [];
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const pairs = new Map();
  for (const c of items) {
    if (typeof c.before !== 'string' || typeof c.after !== 'string') throw new Error('physics edit not string ' + c.seq);
    let srcField = c.path;
    const m = c.path.match(/^toolExclusions\[(\d+)\]\.(name|feedback)$/);
    if (m) {
      const card = cardById.get(c.cardId);
      const exclIdx = Number(m[1]);
      const ex = card.toolExclusions[exclIdx];
      if (!ex || ex[m[2]] !== c.before) throw new Error(`physics toolExclusions mapping mismatch seq=${c.seq}`);
      const nonCorrect = card.toolChoices.map((x, i) => (x.correct ? -1 : i)).filter((i) => i >= 0);
      const k = nonCorrect[exclIdx];
      if (card.toolChoices[k][m[2]] !== c.before) throw new Error(`physics toolChoices derived mismatch seq=${c.seq}`);
      srcField = `toolChoices[${k}].${m[2]}（toolExclusions 派生自 toolChoices）`;
    } else {
      const cur = getPath(cardById.get(c.cardId), parsePath(c.path));
      if (cur !== c.before) throw new Error(`physics before mismatch vs data json seq=${c.seq}`);
    }
    if (pairs.has(c.before) && pairs.get(c.before) !== c.after) throw new Error('physics conflicting after for same before ' + c.seq);
    pairs.set(c.before, c.after);
    hit.push(`${c.seq} ${c.cardId} ${c.path} ⇐ ${srcField}`);
  }
  for (const [before, after] of pairs) {
    const from = "'" + esc(before) + "'";
    const to = "'" + esc(after) + "'";
    const n = text.split(from).length - 1;
    if (n !== 1) throw new Error(`physics literal occurrences=${n} (expect 1): ${before.slice(0, 40)}`);
    text = text.replace(from, () => to);
  }
  const metaFrom = "version: 'v1.0.1'";
  const metaTo = "version: 'v1.0.2'";
  if (!text.includes(metaFrom)) throw new Error('physics META.version v1.0.1 not found');
  text = text.replace(metaFrom, metaTo);
  fs.writeFileSync(PHYS_CARDS, text, 'utf8');
  console.log(`WRITEBACK_PHYSICS_OK edits=${items.length} pairs=${pairs.size} sha=${beforeSha.slice(0, 8)}->${sha256(Buffer.from(text, 'utf8')).slice(0, 8)}`);
  for (const h of hit) console.log('  ' + h);
}

export function makeJudgmentPatch() {
  const d = loadChanges();
  const items = d.changes.filter((c) => c.source === 'judgment').map((c) => ({
    seq: c.seq, cardId: c.cardId, layer: c.layer, path: c.path, before: c.before, after: c.after, kind: c.kind, issues: c.issues, owner: c.owner,
  }));
  const out = {
    schema: 'p209/judgment-audit-patch/v1',
    packageVersion: 'v2.1.2',
    generatedAt: '2027-01-01',
    basis: '回执/P-209/隔离试跑/修订候选-v32/data/changes.json（source=judgment 的 924 条）',
    note: 'v32 AI 审定修订回写：build.mjs 在生成四层卡片后按卡按路径应用，before 必须与生成值逐字相等，否则构建失败。',
    edits: items,
  };
  const target = path.join(ISO, 'v19-应试判断逻辑库-v2.1/audit-patch.json');
  fs.writeFileSync(target, JSON.stringify(out, null, 1), 'utf8');
  console.log(`JUDGMENT_PATCH_OK edits=${items.length} cards=${new Set(items.map((c) => c.cardId)).size} bytes=${fs.statSync(target).size} sha=${sha256(fs.readFileSync(target)).slice(0, 12)}`);
}

const mode = process.argv[2];
if (mode === 'models') runModels();
if (mode === 'physics') runPhysics();
if (mode === 'judgment-patch') makeJudgmentPatch();
