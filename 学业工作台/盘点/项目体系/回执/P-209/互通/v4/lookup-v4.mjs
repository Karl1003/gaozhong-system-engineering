import path from 'node:path';
import { V4_DIR, readJsonAbs, ID_SHAPES, exitOf, targetIds } from './lib/interop-v4.mjs';

const DATA = path.join(V4_DIR, 'data');
const read = (f) => readJsonAbs(path.join(DATA, f));
const out = (o) => process.stdout.write(JSON.stringify(o, null, 2) + '\n');
const die = (code, msg) => { process.stderr.write(code + ': ' + msg + '\n'); process.exit(exitOf(code)); };

const USAGE = 'usage: node lookup-v4.mjs stats | q <questionId> | u <unitId> | k <knowledgeId> | m <modelId> | adoption [--to X] [--status S] | drafts | proposals [--to X] | contract';
const KINDS = { q: 'question', u: 'unit', k: 'knowledge', m: 'model' };

const args = process.argv.slice(2);
const cmd = args[0];
if (!cmd) die('E_USAGE', USAGE);

function flag(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
}

function requireId(kind) {
  const id = args[1];
  if (!id) die('E_USAGE', 'lookup-v4 ' + cmd + ' <' + kind + 'Id>');
  if (!ID_SHAPES[kind].test(id)) die('E_SHAPE', id + ' 形状不符合 ' + kind + ' 命名空间（' + ID_SHAPES[kind].source + '）');
  return id;
}

function toMatches(item, to) {
  const ids = Array.isArray(item.toIds) && item.toIds.length ? item.toIds : targetIds(item.to);
  return ids.includes(to) || item.to === to;
}

if (cmd === 'stats') {
  const idx = read('统一查询索引-v4.json');
  out({ schema: idx.schema, version: idx.version, generatedAt: idx.generatedAt, lookupKeys: idx.lookupKeys, summary: idx.summary, keys: { byQuestionId: Object.keys(idx.byQuestionId).length, byUnitId: Object.keys(idx.byUnitId).length, byKnowledgeId: Object.keys(idx.byKnowledgeId).length, byModelId: Object.keys(idx.byModelId).length, p206Alias: Object.keys(idx.aliases.p206RecordIdToKnowledgeId).length } });
} else if (cmd === 'q' || cmd === 'question') {
  const id = requireId('question');
  const idx = read('统一查询索引-v4.json');
  const v = idx.byQuestionId[id];
  if (!v) die('E_UNKNOWN_QUESTION', 'questionId not found in unified index: ' + id);
  out(v);
} else if (cmd === 'u' || cmd === 'unit') {
  const id = requireId('unit');
  const idx = read('统一查询索引-v4.json');
  const v = idx.byUnitId[id];
  if (!v) die('E_UNKNOWN_UNIT', 'unitId not found in unified index: ' + id);
  out(v);
} else if (cmd === 'k' || cmd === 'knowledge') {
  const id = requireId('knowledge');
  const idx = read('统一查询索引-v4.json');
  let v = idx.byKnowledgeId[id];
  let resolvedVia = 'knowledgeId';
  if (!v && idx.aliases.p206RecordIdToKnowledgeId[id]) {
    v = idx.byKnowledgeId[idx.aliases.p206RecordIdToKnowledgeId[id]];
    resolvedVia = 'alias:p206RecordId';
  }
  if (!v) die('E_UNKNOWN_KNOWLEDGE', 'knowledgeId not found in unified index: ' + id);
  out({ resolvedVia, ...v });
} else if (cmd === 'm' || cmd === 'model') {
  const id = requireId('model');
  const idx = read('统一查询索引-v4.json');
  const v = idx.byModelId[id];
  if (!v) die('E_UNKNOWN_MODEL', 'modelId not found in unified index: ' + id);
  out(v);
} else if (cmd === 'adoption') {
  const acc = read('提案采纳账-v4.json');
  const to = flag('--to');
  const status = flag('--status');
  let entries = acc.entries;
  if (to) entries = entries.filter((e) => toMatches(e, to));
  if (status) entries = entries.filter((e) => e.adoption === status);
  const byAdoption = {}, byTo = {};
  for (const e of entries) { byAdoption[e.adoption] = (byAdoption[e.adoption] || 0) + 1; byTo[e.to] = (byTo[e.to] || 0) + 1; }
  out({ schema: acc.schema, generatedAt: acc.generatedAt, filter: { to, status }, total: entries.length, byAdoption, byTo, needsFieldDraft: entries.filter((e) => e.needsFieldDraft).length, entries });
} else if (cmd === 'drafts') {
  const di = read('采用草案索引-v4.json');
  out({ schema: di.schema, generatedAt: di.generatedAt, summary: di.summary, drafts: di.drafts.map((d) => ({ draftId: d.draftId, title: d.title, target: d.target.project, fromProposals: d.fromProposals, counts: d.counts, check: d.check })) });
} else if (cmd === 'proposals') {
  const p = read('提案-其他项目-v4.json');
  const to = flag('--to');
  let items = p.proposals;
  if (to) items = items.filter((x) => toMatches(x, to));
  out({ schema: p.schema, generatedAt: p.generatedAt, filter: { to }, total: items.length, proposals: items });
} else if (cmd === 'contract') {
  out(read('接口契约-v4.json'));
} else {
  die('E_USAGE', 'unknown command "' + cmd + '"; ' + USAGE);
}
