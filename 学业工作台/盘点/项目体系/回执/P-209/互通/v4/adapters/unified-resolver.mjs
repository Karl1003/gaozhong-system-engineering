import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { V4, V4_DIR, KIND_LIST, ID_SHAPES, EXIT, exitOf } from '../lib/interop-v4.mjs';

const INDEX = V4_DIR + '/data/统一查询索引-v4.json';
const KINDS = new Set(KIND_LIST);
const SHAPES = ID_SHAPES;

let cached = null;
function loadIndex(indexFile) {
  if (indexFile) return JSON.parse(fs.readFileSync(indexFile, 'utf8'));
  if (!cached) cached = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
  return cached;
}

export function resolveUnified(kind, id, opts = {}) {
  if (!KINDS.has(kind)) {
    return { ok: false, code: 'E_KIND', message: 'kind 必须是 question | unit | knowledge | model', got: kind === undefined ? null : kind };
  }
  if (typeof id !== 'string' || !SHAPES[kind].test(id)) {
    return { ok: false, code: 'E_SHAPE', message: 'id 形状不符合 ' + kind + ' 命名空间', got: id === undefined ? null : id };
  }
  let index;
  try {
    index = loadIndex(opts.indexFile);
  } catch (e) {
    return { ok: false, code: 'E_INDEX', message: 'v4 统一索引不可读: ' + e.message };
  }
  const viewMap = { question: ['byQuestionId', 'E_UNKNOWN_QUESTION'], unit: ['byUnitId', 'E_UNKNOWN_UNIT'], knowledge: ['byKnowledgeId', 'E_UNKNOWN_KNOWLEDGE'], model: ['byModelId', 'E_UNKNOWN_MODEL'] };
  const [viewName, unknownCode] = viewMap[kind];
  const view = index[viewName] || {};
  let resolvedVia = kind + 'Id';
  let value = view[id];
  if (!value && kind === 'knowledge') {
    const alias = (index.aliases && index.aliases.p206RecordIdToKnowledgeId) || {};
    if (alias[id]) { value = view[alias[id]]; resolvedVia = 'alias:p206RecordId'; }
  }
  if (!value) return { ok: false, code: unknownCode, message: kind + ' 不在 v4 统一索引：' + id, got: id };
  return {
    ok: true, kind, id, resolvedVia,
    view: value,
    pointers: {
      index: V4 + 'data/统一查询索引-v4.json#' + viewName + '[' + JSON.stringify(id) + ']',
      contract: V4 + '契约-跨项目互通-v4.md',
      lookup: 'node lookup-v4.mjs ' + { question: 'q', unit: 'u', knowledge: 'k', model: 'm' }[kind] + ' ' + id
    }
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const [kind, id] = args;
  if (!kind || !id) {
    console.error('E_USAGE: usage: node adapters/unified-resolver.mjs <question|unit|knowledge|model> <id>');
    process.exit(EXIT.USAGE);
  }
  const r = resolveUnified(kind, id);
  if (!r.ok) {
    console.error(r.code + ': ' + r.message);
    process.exit(exitOf(r.code));
  }
  console.log(JSON.stringify(r, null, 2));
}
