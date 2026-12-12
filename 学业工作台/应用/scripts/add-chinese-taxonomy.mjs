import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(APP, 'src', 'data.js');
const TAX = path.join(APP, 'data', 'taxonomy', 'YW.js');
const START = '/* add-chinese-taxonomy:start */';
const END = '/* add-chinese-taxonomy:end */';

const s = { window: {} };
vm.createContext(s);
vm.runInContext(fs.readFileSync(DATA, 'utf8') + '\nwindow.__D=DATA;', s);
vm.runInContext(fs.readFileSync(TAX, 'utf8'), s);

const cards = (s.window.__D.cards || []).filter((c) => c.subject === '语文');
const yw = s.window.__TAXONOMY__.YW;
const mapped = new Set();
for (const b of yw.textbook.books || []) {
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

const chapters = [...groups.keys()].map((board, i) => {
  const ids = groups.get(board);
  return {
    id: `YW-1-C${i + 1}`,
    title: board,
    count: ids.length,
    sections: [{ id: `YW-1-C${i + 1}-S1`, title: '全部条目', count: ids.length, cards: ids }],
  };
});
const total = chapters.reduce((n, c) => n + c.count, 0);
const book = {
  id: 'YW-1',
  title: '通用题型方法（必修上·下通用）',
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
  ';(function(){var TX=window.__TAXONOMY__&&window.__TAXONOMY__["YW"];if(!TX||!TX.textbook)return;' +
  'TX.textbook.books=(TX.textbook.books||[]).filter(function(b){return b.id!=="YW-1"});' +
  `TX.textbook.books.unshift(${JSON.stringify(book)});` +
  'TX.textbook.bookCount=TX.textbook.books.length;})();\n' +
  `${END}\n`;
fs.writeFileSync(TAX, text + block, 'utf8');

console.log(`语文卡 ${cards.length} 张；已有落点 ${mapped.size}；补入 ${total} 张 / ${chapters.length} 个章`);
chapters.forEach((c) => console.log(`  ${c.id} ${c.title} ${c.count}`));
