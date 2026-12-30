import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRODUCT = path.resolve(APP, '..');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));

const dataSrc = fs.readFileSync(path.join(APP, 'src', 'data.js'), 'utf8');
const start = dataSrc.indexOf('const DATA = ');
const end = dataSrc.lastIndexOf('};');
if (start < 0 || end < start) {
  console.log('FAIL 读不出 src/data.js 的 DATA 对象');
  process.exit(1);
}
const DATA = JSON.parse(dataSrc.slice(start + 'const DATA = '.length, end + 1));
const linkOverrides = readJson(path.join(PRODUCT, 'content', 'indexes', 'link-overrides.json'));

const dangling = [];
const counts = { tools: 0, boards: 0, methods: 0, sections: 0 };
const add = (scope, where, ref) => dangling.push({ scope, where, ref: String(ref) });

const toolIds = new Set(DATA.tools.tools.map((t) => t.id));
const boardIds = new Set(DATA.boards.boards.map((b) => b.id));
const cardIds = new Set(DATA.cards.map((c) => c.id));

for (const t of DATA.tools.tools) {
  counts.tools += 1;
  if (t.route !== `toolbox://tool/${t.id}`) add('tools', `tools.${t.id}.route`, t.route);
}
for (const b of DATA.boards.boards) {
  for (const t of b.tools || []) {
    const id = typeof t === 'string' ? t : t.id;
    counts.tools += 1;
    if (!toolIds.has(id)) add('tools', `boards.${b.id}.tools`, id);
  }
}
for (const c of DATA.cards) {
  for (const t of c.tools || []) {
    const id = typeof t === 'string' ? t : t.id;
    counts.tools += 1;
    if (!toolIds.has(id)) add('tools', `cards.${c.id}.tools`, id);
  }
}
for (const [id, list] of Object.entries(linkOverrides.boards || {})) {
  for (const t of list || []) {
    counts.tools += 1;
    if (!toolIds.has(t.id)) add('tools', `link-overrides.boards.${id}`, t.id);
  }
}
for (const [id, list] of Object.entries(linkOverrides.cards || {})) {
  for (const t of list || []) {
    counts.tools += 1;
    if (!toolIds.has(t.id)) add('tools', `link-overrides.cards.${id}`, t.id);
  }
}

for (const c of DATA.cards) {
  counts.boards += 1;
  if (!boardIds.has(c.bid)) add('boards', `cards.${c.id}.bid`, c.bid);
}
for (const id of Object.keys(DATA.quiz.byBoard || {})) {
  counts.boards += 1;
  if (!boardIds.has(id)) add('boards', 'quiz.byBoard', id);
}
for (const id of Object.keys(linkOverrides.boards || {})) {
  counts.boards += 1;
  if (!boardIds.has(id)) add('boards', 'link-overrides.boards', id);
}
for (const id of Object.keys(linkOverrides.cards || {})) {
  counts.boards += 1;
  if (!cardIds.has(id)) add('boards', 'link-overrides.cards', id);
}
const boardDir = path.join(PRODUCT, 'content', 'knowledge', 'boards');
const boardFiles = fs.readdirSync(boardDir).filter((f) => f.endsWith('.json')).sort();
const fileBoardIds = new Set();
for (const f of boardFiles) {
  const doc = readJson(path.join(boardDir, f));
  const id = doc.board && doc.board.id;
  fileBoardIds.add(id);
  counts.boards += 1;
  if (!boardIds.has(id)) add('boards', `content/knowledge/boards/${f}`, id);
}
for (const id of boardIds) {
  counts.boards += 1;
  if (!fileBoardIds.has(id)) add('boards', 'content/knowledge/boards', id);
}

const methodIds = new Set();
for (const m of DATA.methods.methods || []) {
  counts.methods += 1;
  if (!m.id) add('methods', 'methods.list', '(missing id)');
  else if (methodIds.has(m.id)) add('methods', `methods.${m.id}`, 'duplicate');
  else methodIds.add(m.id);
}
const subjectCode = { HX: '化学', SX: '数学', WL: '物理', YY: '英语', YW: '语文', SW: '生物' };
for (const group of DATA.methods.subjectMethods || []) {
  counts.methods += 1;
  if (!subjectCode[group.code]) add('methods', 'subjectMethods.code', group.code);
  else if (subjectCode[group.code] !== group.subject) add('methods', `subjectMethods.${group.code}`, group.subject);
  for (const item of group.items || []) {
    counts.methods += 1;
    if (!item.id) add('methods', `subjectMethods.${group.code}`, '(missing id)');
    else if (methodIds.has(item.id)) add('methods', `methods.${group.code}`, `duplicate ${item.id}`);
    else methodIds.add(item.id);
  }
}

const sectionIds = new Set(DATA.sections.sections.map((s) => s.id));
const buildBoardIds = new Set(DATA.sections.sections.map((s) => s.boardId));
buildBoardIds.add('B0');
for (const s of DATA.sections.sections) {
  counts.sections += 1;
  if (!/^B[0-7]$/.test(s.boardId)) add('sections', `sections.${s.id}.boardId`, s.boardId);
}
for (const t of DATA.tables.tables) {
  counts.sections += 1;
  if (t.sectionId !== 'B0-S00' && !sectionIds.has(t.sectionId)) add('sections', `tables.${t.id}.sectionId`, t.sectionId);
  if (!buildBoardIds.has(t.boardId)) add('sections', `tables.${t.id}.boardId`, t.boardId);
  if (t.boardId === 'B0' && t.sectionId !== 'B0-S00') add('sections', `tables.${t.id}`, `${t.boardId}/${t.sectionId}`);
  const sec = DATA.sections.sections.find((s) => s.id === t.sectionId);
  if (sec && sec.boardId !== t.boardId) add('sections', `tables.${t.id}.boardId`, `${t.boardId} ≠ ${sec.boardId}`);
}
for (const b of DATA.boards.boards) {
  const seen = new Set();
  for (const sec of b.sections || []) {
    counts.sections += 1;
    if (!sec.id) add('sections', `boards.${b.id}.sections`, '(missing id)');
    else if (seen.has(sec.id)) add('sections', `boards.${b.id}.sections`, `duplicate ${sec.id}`);
    else seen.add(sec.id);
  }
}

// 契约 module-contract tool.* → DATA.tools（M8；清账裁决 §2.4：tool.console 归工具壳，列例外）
{
  const mcFile = path.join(APP, 'contracts', 'module-contract.json');
  if (fs.existsSync(mcFile)) {
    const mc = readJson(mcFile);
    const EXEMPT = new Set(['tool.console']);
    const missing = (mc.modules || []).filter((m) => String(m.id || '').startsWith('tool.') && !EXEMPT.has(m.id)).map((m) => String(m.id).slice(5)).filter((id) => !toolIds.has(id));
    for (const id of missing) add('tools', 'module-contract.modules', 'tool.' + id);
    if (!missing.length) console.log('PASS 契约 tool.* 模块均能在 DATA.tools 找到（例外 tool.console 归工具壳）');
  }
}
const labels = { tools: '工具 id', boards: '板块/卡片 id', methods: '方法 code/id', sections: '节 id' };
for (const scope of Object.keys(labels)) {
  const bad = dangling.filter((d) => d.scope === scope);
  console.log(`${bad.length ? 'FAIL' : 'PASS'} ${labels[scope]}：检查 ${counts[scope]} 条，悬空 ${bad.length}`);
  for (const d of bad.slice(0, 8)) console.log(`  - ${d.where} -> ${d.ref}`);
  if (bad.length > 8) console.log(`  … 另有 ${bad.length - 8} 条`);
}
console.log(`check-refs：悬空 ${dangling.length}，FAIL ${dangling.length ? 1 : 0}`);
process.exit(dangling.length ? 1 : 0);