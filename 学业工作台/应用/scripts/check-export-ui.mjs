import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const el = () => ({ addEventListener() {}, appendChild() {}, classList: { toggle() {}, add() {}, remove() {} }, style: {}, setAttribute() {}, querySelector: () => el(), click() {}, remove() {}, selectedOptions: [], innerHTML: '', value: '' });
const sandbox = { window: {}, console, setTimeout, clearTimeout, Blob: class {}, URL: { createObjectURL: () => '', revokeObjectURL() {} } };
sandbox.document = { readyState: 'complete', body: el(), head: el(), getElementById: () => null, createElement: () => el() };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

vm.runInContext(fs.readFileSync(path.join(APP, 'src', 'data.js'), 'utf8') + '\n;window.DATA = DATA;', sandbox);
const labsFile = path.join(APP, 'data', 'labs.js');
if (fs.existsSync(labsFile)) vm.runInContext(fs.readFileSync(labsFile, 'utf8'), sandbox);
const ccDir = path.join(APP, 'data', 'card-content');
for (const f of fs.readdirSync(ccDir).filter((x) => x.endsWith('.js'))) vm.runInContext(fs.readFileSync(path.join(ccDir, f), 'utf8'), sandbox);
vm.runInContext(fs.readFileSync(path.join(APP, 'src', 'modules', 'export-ui.js'), 'utf8'), sandbox);

const ui = sandbox.window.WB.exportUi;
const DATA = sandbox.window.DATA;
const fails = [];
const rows = [];
const subjects = [...new Set(DATA.cards.map((c) => c.subject).filter(Boolean))];

for (const s of subjects) {
  const m = await ui.buildModel({ subject: s, scope: 'subject' });
  const empty = m.cards.filter((c) => !c.ex && !c.pos && !c.gaokao).length;
  if (!m.cards.length) fails.push(`${s} 整科 0 卡`);
  if (empty) fails.push(`${s} 整科有 ${empty} 张缺正文`);
  rows.push({ 学科: s, 整科卡: m.cards.length, 缺正文: empty, 实验: m.labs.length, 例句: (m.cards[0] || {}).name || '' });
}

const boards = (DATA.boards && DATA.boards.boards) || [];
for (const b of boards) {
  const m = await ui.buildModel({ subject: b.subject, scope: 'board', board: b.id, boardTitle: b.title });
  if (!m.cards.length) fails.push(`${b.id} ${b.title} 0 卡`);
}

const first = DATA.cards[0];
const one = await ui.buildModel({ scope: 'card', card: first.id });
if (one.cards.length !== 1 || !one.cards[0].ex) fails.push('单卡取法失败');

const twoBoards = boards.slice(0, 2).map((b) => b.id);
const merged = await ui.buildModel({ scope: 'merge', subject: boards[0].subject, boards: twoBoards });
const sum = twoBoards.reduce((n, id) => n + (boards.find((b) => b.id === id).count || 0), 0);
if (merged.cards.length !== sum) fails.push(`合订取法 ${merged.cards.length} ≠ ${sum}`);

for (const s of subjects) {
  const q = await ui.buildModel({ subject: s, scope: 'quiz' });
  rows.push({ 学科: s, 整科卡: '', 缺正文: '', 实验: '', 例句: '练习题 ' + q.quiz.length });
}

console.table(rows);
if (fails.length) {
  console.error('FAIL ' + fails.length + '：' + fails.slice(0, 6).join('；'));
  process.exit(1);
}
console.log(`合订 ${twoBoards.join('+')} 得到 ${merged.cards.length} 张`);
console.log(`PASS 学科 ${subjects.length} 个 / 板块 ${boards.length} 个 / 单卡 / 练习题`); 

