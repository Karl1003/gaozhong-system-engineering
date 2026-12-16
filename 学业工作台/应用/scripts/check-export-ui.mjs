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
const quizBankFile = path.join(APP, 'data', 'quiz-bank.js');
if (fs.existsSync(quizBankFile)) vm.runInContext(fs.readFileSync(quizBankFile, 'utf8'), sandbox);
const ccDir = path.join(APP, 'data', 'card-content');
for (const f of fs.readdirSync(ccDir).filter((x) => x.endsWith('.js'))) vm.runInContext(fs.readFileSync(path.join(ccDir, f), 'utf8'), sandbox);
const taxDir = path.join(APP, 'data', 'taxonomy');
for (const f of fs.readdirSync(taxDir).filter((x) => x.endsWith('.js'))) vm.runInContext(fs.readFileSync(path.join(taxDir, f), 'utf8'), sandbox);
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

let quizExported = 0;
for (const s of subjects) {
  const q = await ui.buildModel({ subject: s, scope: 'quiz' });
  quizExported += q.quiz.length;
  rows.push({ 学科: s, 整科卡: '', 缺正文: '', 实验: '', 例句: '练习题 ' + q.quiz.length });
}
const bankTotal = (sandbox.window.WB_QUIZ_BANK && sandbox.window.WB_QUIZ_BANK.questions.length) || 0;
if (!bankTotal) fails.push('题库按需文件 data/quiz-bank.js 没载入或为空');
if (DATA.quiz && Array.isArray(DATA.quiz.questions) && DATA.quiz.questions.length) fails.push('首屏 data.js 仍带题库');
if (!quizExported) fails.push('练习题取法 0 题');

console.table(rows);
if (fails.length) {
  console.error('FAIL ' + fails.length + '：' + fails.slice(0, 6).join('；'));
  process.exit(1);
}
console.log(`合订 ${twoBoards.join('+')} 得到 ${merged.cards.length} 张`);

const TAX = sandbox.window.__TAXONOMY__ || {};
let bookCount = 0;
let chapCount = 0;
for (const code of Object.keys(TAX)) {
  const books = (TAX[code].textbook && TAX[code].textbook.books) || [];
  const subject = books[0] && books[0].subject;
  const sv = subjects.find((s) => ({ WL: '物理', HX: '化学', SW: '生物', SX: '数学', YW: '语文', YY: '英语' }[code] === s)) || subject;
  for (const b of books) {
    if (!b.count) continue;
    const m = await ui.buildModel({ subject: sv, scope: 'book', book: b.id });
    if (!m.cards.length) fails.push(`按册 ${b.title} 0 卡`);
    else bookCount++;
    const ch = (b.chapters || []).find((c) => c.count > 0);
    if (ch) {
      const mc = await ui.buildModel({ subject: sv, scope: 'book', book: b.id, chapter: ch.id });
      if (!mc.cards.length) fails.push(`按章 ${b.title}/${ch.title} 0 卡`);
      else chapCount++;
    }
  }
}
console.log(`按册可导 ${bookCount} 本 / 按章可导 ${chapCount} 章`);
console.log(`PASS 学科 ${subjects.length} 个 / 板块 ${boards.length} 个 / 单卡 / 练习题`); 

