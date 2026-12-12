import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(APP, 'src', 'data.js');
const TAX = path.join(APP, 'data', 'taxonomy', 'YY.js');
const START = '/* add-english-taxonomy:start */';
const END = '/* add-english-taxonomy:end */';

const s = { window: {} };
vm.createContext(s);
vm.runInContext(fs.readFileSync(DATA, 'utf8') + '\nwindow.__D=DATA;', s);
vm.runInContext(fs.readFileSync(TAX, 'utf8'), s);

const cards = (s.window.__D.cards || []).filter((c) => c.subject === '英语');
const yy = s.window.__TAXONOMY__.YY;
const mapped = new Set();
for (const b of yy.textbook.books || []) {
  for (const ch of b.chapters || []) {
    for (const sec of ch.sections || []) (sec.cards || []).forEach((id) => mapped.add(id));
  }
}

const groups = new Map();
for (const c of cards) {
  if (mapped.has(c.id)) continue;
  if (!groups.has(c.board)) groups.set(c.board, []);
  groups.get(c.board).push(c.id);
}

const order = [...groups.keys()];
const chapters = order.map((board, i) => {
  const ids = groups.get(board);
  return {
    id: `YY-6-C${i + 1}`,
    title: board,
    count: ids.length,
    sections: [{ id: `YY-6-C${i + 1}-S1`, title: '全部条目', count: ids.length, cards: ids }],
  };
});
const total = chapters.reduce((n, c) => n + c.count, 0);
const book = {
  id: 'YY-6',
  title: '题型与语法（非语篇）',
  count: total,
  chapters,
};

let text = fs.readFileSync(TAX, 'utf8');
const a = text.indexOf(START);
if (a >= 0) {
  const b = text.indexOf(END);
  text = text.slice(0, a) + text.slice(b >= 0 ? b + END.length : text.length);
  text = text.replace(/\s+$/, '');
}
const block =
  `\n${START}\n` +
  ';(function(){var TX=window.__TAXONOMY__&&window.__TAXONOMY__["YY"];if(!TX||!TX.textbook)return;' +
  'TX.textbook.books=(TX.textbook.books||[]).filter(function(b){return b.id!=="YY-6"});' +
  `TX.textbook.books.push(${JSON.stringify(book)});` +
  'TX.textbook.bookCount=TX.textbook.books.length;})();\n' +
  `${END}\n`;
fs.writeFileSync(TAX, text + block, 'utf8');

console.log(`英语卡 ${cards.length} 张；已有落点 ${mapped.size}；补入 ${total} 张 / ${chapters.length} 个章`);
chapters.forEach((c) => console.log(`  ${c.id} ${c.title} ${c.count}`));
