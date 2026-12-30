import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const cliArgs = process.argv.slice(2);
const cardDir = cliArgs.find((a) => !a.startsWith('--')) ? path.resolve(cliArgs.find((a) => !a.startsWith('--'))) : here;
const onlyArg = (cliArgs.find((a) => a.startsWith('--only=')) || '').slice(7);
const projectSystem = path.resolve(here, '../../../../..');
const appRoot = path.resolve(projectSystem, '../..');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readText = (p) => fs.readFileSync(p, 'utf8');
const strip = (s) => String(s ?? '').trim().replace(/^`|`$/g, '').trim();

const EXPECT = {
  'YW-1-1': { code: 'YW', proj: 'P-211', links: 4, dist: { 可用: 1, 待修: 0, 待接: 0, 无配套: 3 }, typesDefined: false, nodes: 7 },
  'YY-0-2': { code: 'YY', proj: 'P-213', links: 4, dist: { 可用: 0, 待修: 0, 待接: 0, 无配套: 4 }, typesDefined: false, nodes: 7 },
  'SX-4-4': { code: 'SX', proj: 'P-212', links: 5, dist: { 可用: 2, 待修: 2, 待接: 1, 无配套: 0 }, typesDefined: true, nodes: 7 },
  'WL-3-4': { code: 'WL', proj: 'P-214', links: 10, dist: { 可用: 3, 待修: 4, 待接: 0, 无配套: 3 }, typesDefined: true, nodes: 0 },
  'HX-1-2': { code: 'HX', proj: 'P-215', links: 16, dist: { 可用: 9, 待修: 6, 待接: 0, 无配套: 1 }, typesDefined: true, nodes: 8 },
  'SW-1-2': { code: 'SW', proj: 'P-216', links: 13, dist: { 可用: 6, 待修: 5, 待接: 0, 无配套: 2 }, typesDefined: true, nodes: 0 }
};
const STATUS = ['可用', '待修', '待接', '无配套'];
if (onlyArg && !EXPECT[onlyArg]) { console.error(`FAIL: --only=${onlyArg} 不是六节之一`); process.exit(1); }
const targets = onlyArg ? { [onlyArg]: EXPECT[onlyArg] } : EXPECT;
const REQUIRED_SECTIONS = ['标识', 'nodes', 'types', 'links', 'evidence', 'gaps', '运行路径', 'sourceRefs', '待补清单'];

const mapCtx = { window: {} };
vm.createContext(mapCtx);
vm.runInContext(readText(path.join(appRoot, '应用/data/map.js')), mapCtx);
const MAP = mapCtx.window.WB_MAP;
const resCtx = { window: {} };
vm.createContext(resCtx);
vm.runInContext(readText(path.join(appRoot, '应用/data/resources.js')), resCtx);
const RES = resCtx.window.WB_RESOURCES || {};
const v11 = readJson(path.join(projectSystem, '回执/P-205/unitId-targetId-map.v1.1.json'));
const nine = readJson(path.join(projectSystem, '回执/P-209/六科九面样板数据-v0.1.json'));
const qEntries = readJson(path.join(appRoot, 'content/learning/question-map.json')).entries;
const secLabs = readJson(path.join(appRoot, 'content/learning/section-labs.json')).links || [];
const toolIndex = readJson(path.join(appRoot, 'content/indexes/tool-index.json'));
const toolIds = new Set((toolIndex.tools || []).map((t) => t.id));
const stateDir = path.join(projectSystem, '状态');
const stateIds = new Set(fs.readdirSync(stateDir).filter((f) => /^P-\d{3}\.json$/.test(f)).map((f) => f.slice(0, -5)));

function findSection(id) {
  for (const sub of MAP.subjects) {
    for (const ch of sub.chapters || []) {
      for (const sec of ch.sections || []) if (sec.id === id) return { sub, ch, sec };
    }
  }
  return null;
}

function parseSections(text) {
  const lines = text.split(/\r?\n/);
  const out = {};
  let cur = null;
  for (const line of lines) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) { cur = m[1]; out[cur] = []; continue; }
    if (cur) out[cur].push(line);
  }
  return out;
}

function parseTable(lines) {
  const rows = lines.filter((l) => l.trim().startsWith('|'));
  if (rows.length < 2) return [];
  const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  const header = cells(rows[0]);
  const body = rows.slice(2).map(cells);
  return { header, body };
}

const errors = [];
const notes = [];
let cardsChecked = 0;

for (const [secId, exp] of Object.entries(targets)) {
  const cardPath = path.join(cardDir, `${secId}-学习节运行卡.md`);
  if (!fs.existsSync(cardPath)) { errors.push(`${secId} 缺卡文件 ${cardPath}`); continue; }
  cardsChecked += 1;
  const text = readText(cardPath);
  const sec = parseSections(text);
  for (const s of REQUIRED_SECTIONS) if (!sec[s]) errors.push(`${secId} 缺节 ## ${s}`);

  const ident = parseTable(sec['标识'] || []);
  const idMap = {};
  for (const r of ident.body || []) idMap[r[0]] = r[1] || '';
  for (const k of ['schema', 'subject', 'sectionId', 'title', 'book', 'unit']) {
    if (!idMap[k] || idMap[k].includes('待补')) errors.push(`${secId} 标识字段 ${k} 缺失或待补`);
  }
  if (idMap.schema !== 'shouzhong/learning-run-card/v1') errors.push(`${secId} schema 不符: ${idMap.schema}`);
  if (idMap.subject !== exp.code) errors.push(`${secId} subject 不符: ${idMap.subject}`);
  if (idMap.sectionId !== secId) errors.push(`${secId} sectionId 不符: ${idMap.sectionId}`);
  const mapSec = findSection(secId);
  if (!mapSec) { errors.push(`${secId} map.js 中不存在`); continue; }
  if (idMap.title !== mapSec.sec.title) errors.push(`${secId} title 与 map.js 不符: ${idMap.title} ≠ ${mapSec.sec.title}`);
  if (!idMap.unit.includes(mapSec.ch.title)) errors.push(`${secId} unit 未含 map.js 章节 ` + mapSec.ch.title);
  if (!idMap.book.includes(mapSec.sub.book)) errors.push(`${secId} book 未含 map.js subject.book`);
  const p209 = nine.subjects.find((s) => s.sectionId === secId);
  if (!idMap.book.includes(p209.book)) errors.push(`${secId} book 未含 P-209 book`);

  const nodesT = parseTable(sec['nodes'] || []);
  const nodeRows = (nodesT.body || []).filter((r) => r[0] !== '—').map((r) => r[1]);
  const mapNodes = (mapSec.sec.nodes || []).map((n) => n.k);
  if (mapNodes.length !== exp.nodes) errors.push(`${secId} 期望 map.js nodes=${exp.nodes}，实得 ${mapNodes.length}`);
  if (mapNodes.length === 0) {
    if (nodeRows.length !== 0) errors.push(`${secId} map nodes 为空但卡内列出 ${nodeRows.length} 个节点`);
    if (!(sec['nodes'] || []).join('\n').includes('nodes=[]')) errors.push(`${secId} nodes 为空未标 nodes=[]`);
  } else {
    if (nodeRows.length !== mapNodes.length) errors.push(`${secId} nodes 行数 ${nodeRows.length} ≠ map.js ${mapNodes.length}`);
    for (let i = 0; i < Math.min(nodeRows.length, mapNodes.length); i++) {
      if (nodeRows[i] !== mapNodes[i]) errors.push(`${secId} 节点#${i + 1} 与 map.js 不一致`);
    }
  }

  const typesT = parseTable(sec['types'] || []);
  const typesText = (sec['types'] || []).join('\n');
  if (!exp.typesDefined) {
    if (!typesText.includes('待补')) errors.push(`${secId} 题型未定义但 types 未标待补`);
    const fake = (typesT.body || []).filter((r) => /^[A-Z]{2}-\d/.test(r[0]));
    if (fake.length) errors.push(`${secId} 题型未定义却列出 typeId 行: ${fake.map((r) => r[0]).join(',')}`);
  } else {
    if (!p209.sectionStats.types.defined) errors.push(`${secId} P-209 题型未定义，与期望不一致`);
    const rows = (typesT.body || []).filter((r) => r[0] && !r[0].includes('待补'));
    if (rows.length !== p209.sectionStats.types.count) errors.push(`${secId} types 行数 ${rows.length} ≠ ${p209.sectionStats.types.count}`);
    const qByType = {};
    for (const q of qEntries.filter((x) => x.secId === secId)) {
      qByType[q.typeId] = qByType[q.typeId] || { active: 0, needsRepair: 0 };
      if (q.status === 'active') qByType[q.typeId].active += 1;
      if (q.status === 'needs-repair') qByType[q.typeId].needsRepair += 1;
    }
    for (const r of rows) {
      const [tid, name, act, rep] = r;
      const expectedName = p209.sectionStats.types.names.find((n) => n.startsWith(tid + ' '));
      if (!expectedName) errors.push(`${secId} typeId ${tid} 不在 P-209 types.names`);
      else if (name !== expectedName.slice(tid.length + 1)) errors.push(`${secId} 题型名不符: ${tid}`);
      const c = qByType[tid] || { active: 0, needsRepair: 0 };
      if (Number(act) !== c.active || Number(rep) !== c.needsRepair) errors.push(`${secId} ${tid} counts 不符: 卡 ${act}/${rep} vs question-map ${c.active}/${c.needsRepair}`);
    }
  }

  const linksT = parseTable(sec['links'] || []);
  const vLinks = v11.links.filter((r) => r.unitId === secId);
  const dist = { 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
  for (const r of vLinks) dist[r.status] += 1;
  for (const k of STATUS) if (dist[k] !== exp.dist[k]) errors.push(`${secId} v1.1 ${k} 期望 ${exp.dist[k]}，实得 ${dist[k]}`);
  if (vLinks.length !== exp.links) errors.push(`${secId} v1.1 links ${vLinks.length} ≠ ${exp.links}`);
  const cardLinkRows = linksT.body || [];
  if (cardLinkRows.length !== vLinks.length) errors.push(`${secId} 卡片 links 行数 ${cardLinkRows.length} ≠ v1.1 ${vLinks.length}`);
  const canon = (o) => JSON.stringify(o);
  const key = (tt, tid, params, st) => [tt, tid, canon(JSON.parse(params)), st].join('|');
  const expectedKeys = vLinks.map((r) => key(r.targetType, r.targetId === null || r.targetId === undefined ? 'null' : String(r.targetId), JSON.stringify(r.params || {}), r.status));
  const cardKeys = [];
  for (const r of cardLinkRows) {
    const tt = strip(r[1]), tid = strip(r[2]), params = strip(r[3]), st = strip(r[4]);
    let p;
    try { p = JSON.stringify(JSON.parse(params)); } catch { errors.push(`${secId} links params 非法 JSON: ${params}`); continue; }
    if (!STATUS.includes(st)) errors.push(`${secId} links status 非法: ${st}`);
    const k = [tt, tid, p, st].join('|');
    cardKeys.push(k);
    if (tid !== 'null') {
      if (tt === 'resource' && !Object.prototype.hasOwnProperty.call(RES, tid)) errors.push(`${secId} resource 目标 ${tid} 不在 resources.js`);
      if (tt === 'lab' && !secLabs.some((x) => x.labId === tid)) errors.push(`${secId} lab 目标 ${tid} 不在 section-labs`);
      if (tt === 'tool' && !toolIds.has(tid)) errors.push(`${secId} tool 目标 ${tid} 不在 tool-index`);
    }
  }
  const expSorted = [...expectedKeys].sort();
  const cardSorted = [...cardKeys].sort();
  if (JSON.stringify(expSorted) !== JSON.stringify(cardSorted)) {
    const missing = expSorted.filter((k) => !cardSorted.includes(k));
    const extra = cardSorted.filter((k) => !expSorted.includes(k));
    errors.push(`${secId} links 与 v1.1 不一致；缺 ${JSON.stringify(missing)}；多 ${JSON.stringify(extra)}`);
  }

  const evT = parseTable(sec['evidence'] || []);
  const ev = {};
  for (const r of evT.body || []) ev[r[0]] = r[1] || '';
  if (!ev['objective.mode']) errors.push(`${secId} evidence 缺 objective.mode`);
  else if (!(ev['objective.mode'].startsWith('none') || ev['objective.mode'].includes('待补'))) errors.push(`${secId} objective.mode 应为 none/待补: ${ev['objective.mode']}`);
  if (!('objective.sampleIds' in ev)) errors.push(`${secId} evidence 缺 objective.sampleIds`);
  if (!ev['self']) errors.push(`${secId} evidence 缺 self`);
  else if (!(ev['self'].includes('未提供') || ev['self'].includes('待补') || ev['self'] === 'true' || ev['self'] === 'false')) errors.push(`${secId} self 取值未标未提供/待补: ${ev['self']}`);

  const gapsT = parseTable(sec['gaps'] || []);
  const gapRows = gapsT.body || [];
  if (gapRows.length < (v11.gaps || []).filter((g) => g.unitId === secId).length + (p209.gaps || []).length) errors.push(`${secId} gaps 行数不足`);
  for (const r of gapRows) {
    if (r.length < 5 || r.slice(0, 5).some((c) => !c || !c.trim())) errors.push(`${secId} gaps 行字段不全: ${r[0]}`);
  }
  const gapsText = gapRows.map((r) => r.join(' | ')).join('\n');
  const escCell = (s) => String(s ?? '').replace(/\|/g, '／').replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  for (const g of (v11.gaps || []).filter((x) => x.unitId === secId)) {
    if (!gapsText.includes(escCell(g.item))) errors.push(`${secId} gaps 缺 v1.1 gap: ${g.item}`);
  }
  for (const g of p209.gaps || []) if (!gapsText.includes(g.id)) errors.push(`${secId} gaps 缺 P-209 gap ${g.id}`);
  const pidTokens = new Set((gapsText.match(/P-\d{3}/g) || []));
  for (const t of pidTokens) if (!stateIds.has(t)) errors.push(`${secId} gaps owner 引用不存在项目 ${t}`);

  const pathT = parseTable(sec['运行路径'] || []);
  if ((pathT.body || []).length !== 6) errors.push(`${secId} 运行路径应为 6 步，实得 ${(pathT.body || []).length}`);
  for (const r of pathT.body || []) {
    if (!r[0] || !r[1] || !r[2]) errors.push(`${secId} 运行路径行缺步骤/提供方/已核: ${r[0]}`);
    if (!/P-\d{3}/.test(r[1])) errors.push(`${secId} 运行路径步骤 ${r[0]} 未标提供方项目号`);
  }

  const refLines = (sec['sourceRefs'] || []).filter((l) => l.trim().startsWith('-'));
  const refPaths = [];
  for (const l of refLines) {
    const m = l.match(/`([^`]+)`/);
    if (!m) { errors.push(`${secId} sourceRefs 行无路径: ${l.slice(0, 40)}`); continue; }
    refPaths.push(m[1]);
    const abs = path.join(appRoot, m[1]);
    if (!fs.existsSync(abs)) errors.push(`${secId} sourceRefs 路径不存在: ${m[1]}`);
  }
  for (const must of ['应用/data/map.js', 'content/learning/question-map.json', 'content/learning/section-labs.json', 'content/learning/node-card.json', '回执/P-205/unitId-targetId-map.v1.1.json', '回执/P-209/六科九面样板数据-v0.1.json', '回执/P-210/边界与接口冻结.md', `状态/${exp.proj}.json`, `回执/${exp.proj}/`]) {
    if (!refPaths.some((p) => p.includes(must))) errors.push(`${secId} sourceRefs 缺必需来源 ${must}`);
  }
  if (refPaths.length < 8) errors.push(`${secId} sourceRefs 少于 8 条，实得 ${refPaths.length}`);

  const todoT = parseTable(sec['待补清单'] || []);
  if ((todoT.body || []).length < 3) errors.push(`${secId} 待补清单不足 3 项`);
  if (!text.includes('待补') && !text.includes('未提供')) errors.push(`${secId} 卡内未出现 待补/未提供 标记`);
}

if (errors.length) {
  console.error('FAIL');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log(`check-run-cards: PASS 运行卡 ${cardsChecked}/${Object.keys(targets).length}${onlyArg ? `（--only=${onlyArg}）` : '（六科草案/落盘同构校验）'}`);
for (const [secId, exp] of Object.entries(targets)) {
  console.log(` - ${secId}：字段齐全（标识/nodes/types/links/evidence/gaps/运行路径/sourceRefs/待补清单）｜links ${exp.links}（${exp.dist.可用}/${exp.dist.待修}/${exp.dist.待接}/${exp.dist.无配套}）与 v1.1 一致｜来源路径全部存在｜无编造 id`);
}
if (notes.length) for (const n of notes) console.log(' 注: ' + n);
process.exit(0);