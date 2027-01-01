import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PATCH_FILE = path.join(HERE, 'audit-patch.json');

const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function parsePath(p) {
  const parts = [];
  for (const seg of String(p).split('.')) {
    const m = seg.match(/^([A-Za-z0-9_]+)((\[\d+\])*)$/);
    if (!m) throw new Error('bad path ' + p);
    parts.push(m[1]);
    for (const ix of m[2].match(/\[\d+\]/g) || []) parts.push(Number(ix.slice(1, -1)));
  }
  return parts;
}
function getPath(o, parts) { let v = o; for (const k of parts) { if (v === null || v === undefined || !(k in v)) return undefined; v = v[k]; } return v; }
function setPath(o, parts, val) { let v = o; for (let i = 0; i < parts.length - 1; i++) v = v[parts[i]]; v[parts[parts.length - 1]] = val; }

export function loadAuditPatch() {
  return JSON.parse(fs.readFileSync(PATCH_FILE, 'utf8'));
}

export function applyAuditPatch(layers) {
  const patch = loadAuditPatch();
  if (patch.schema !== 'p209/judgment-audit-patch/v1') throw new Error('audit-patch schema 不匹配：' + patch.schema);
  const byId = new Map();
  for (const key of ['typeCards', 'knowledgeCards', 'compositeCards', 'questionCards']) {
    for (const card of layers[key]) {
      if (byId.has(card.id)) throw new Error('audit-patch 卡 id 重复：' + card.id);
      byId.set(card.id, { card, layerKey: key });
    }
  }
  const touched = new Set();
  const byKind = {};
  const byLayer = {};
  let alreadyApplied = 0;
  for (const e of patch.edits) {
    const loc = byId.get(e.cardId);
    if (!loc) throw new Error('audit-patch 找不到卡：' + e.cardId);
    const parts = parsePath(e.path);
    const cur = getPath(loc.card, parts);
    if (eq(cur, e.after)) { alreadyApplied++; touched.add(e.cardId); continue; }
    if (!eq(cur, e.before)) throw new Error(`audit-patch before 不一致 ${e.seq} ${e.cardId} ${e.path}`);
    setPath(loc.card, parts, e.after);
    touched.add(e.cardId);
    byKind[e.kind] = (byKind[e.kind] || 0) + 1;
    byLayer[loc.layerKey] = (byLayer[loc.layerKey] || 0) + 1;
  }
  return {
    edits: patch.edits.length,
    applied: patch.edits.length - alreadyApplied,
    alreadyApplied,
    cardsTouched: touched.size,
    byKind,
    byLayer
  };
}
