#!/usr/bin/env node
/* P-209 互通 v2 · 查询 CLI（只读）
 * node lookup-v2.mjs stats
 * node lookup-v2.mjs question GK2026-SX-06
 * node lookup-v2.mjs relearn <task.json> [--expand]
 * node lookup-v2.mjs evidence <event.json> [--expand]
 * node lookup-v2.mjs p206 P206-EXAM-0267
 * node lookup-v2.mjs relation GK2026-SX-06
 * node lookup-v2.mjs proposals [--to P-204]
 * node lookup-v2.mjs contract
 * node lookup-v2.mjs channels
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveRelearnTask } from './adapters/relearn-resolver.mjs';
import { resolveEvidenceEvent } from './adapters/evidence-resolver.mjs';
import { resolveP206, resolveRelation } from './adapters/exam-resolver.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(HERE, 'data');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

function fail(msg) { console.error('未找到：' + msg); process.exit(1); }

const [cmd, arg, ...rest] = process.argv.slice(2);
const LOOK = ['stats', 'question', 'relearn', 'evidence', 'p206', 'relation', 'proposals', 'contract', 'channels'];
if (!cmd || !LOOK.includes(cmd)) { console.error('用法: node lookup-v2.mjs <' + LOOK.join('|') + '> [参数]'); process.exit(2); }

if (cmd === 'stats') {
  const idx = readJson(path.join(DATA, '互通扩展索引-v2.json'));
  console.log(JSON.stringify({ schema: idx.schema, version: idx.version, generatedAt: idx.generatedAt, summary: idx.summary, consumption: idx.consumption, channels: idx.channels }, null, 2));
} else if (cmd === 'channels') {
  const idx = readJson(path.join(DATA, '互通扩展索引-v2.json'));
  console.log(JSON.stringify(idx.channels, null, 2));
} else if (cmd === 'contract') {
  const c = readJson(path.join(DATA, '接口契约-v2.json'));
  console.log(JSON.stringify({ schema: c.schema, version: c.version, interfaces: c.interfaces, rules: c.rules, nonGoals: c.nonGoals, idNamespaces: c.idNamespaces }, null, 2));
} else if (cmd === 'proposals') {
  const p = readJson(path.join(DATA, '提案-其他项目-v2.json'));
  let list = p.proposals;
  if (arg === '--to') list = list.filter((x) => x.to === rest[0]);
  console.log(JSON.stringify({ summary: p.summary, count: list.length, proposals: list }, null, 2));
} else if (cmd === 'question') {
  if (!arg) fail('缺题号');
  const idx = readJson(path.join(DATA, '互通扩展索引-v2.json'));
  const q = idx.byQuestionId[arg];
  if (!q) fail('未知题号 ' + arg);
  const rb = readJson(path.join(DATA, '回炉接口桥-v2.json')).byQuestionId[arg];
  const eb = readJson(path.join(DATA, '证据接口桥-v2.json')).byQuestionId[arg];
  console.log(JSON.stringify({ question: q, relearn: rb, evidence: eb }, null, 2));
} else if (cmd === 'relation') {
  if (!arg) fail('缺题号');
  const r = resolveRelation(arg);
  console.log(JSON.stringify(r, null, 2));
  if (!r.ok) process.exit(1);
} else if (cmd === 'p206') {
  if (!arg) fail('缺 recordId');
  const r = resolveP206(arg);
  console.log(JSON.stringify(r, null, 2));
  if (!r.ok) process.exit(1);
} else if (cmd === 'relearn' || cmd === 'evidence') {
  if (!arg) fail('缺 JSON 文件路径');
  const obj = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), arg), 'utf8'));
  const expand = rest.includes('--expand');
  const res = cmd === 'relearn' ? resolveRelearnTask(obj, { expand }) : resolveEvidenceEvent(obj, { expand });
  console.log(JSON.stringify(res, null, 2));
  if (!res.ok) process.exit(1);
}
