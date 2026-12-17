import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const taxDir = path.join(APP, 'data', 'taxonomy');
const sandbox = { window: {} };
vm.createContext(sandbox);

for (const f of fs.readdirSync(taxDir).filter((x) => x.endsWith('.js'))) {
  vm.runInContext(fs.readFileSync(path.join(taxDir, f), 'utf8'), sandbox);
}

const TAX = sandbox.window.__TAXONOMY__ || {};
const map = {};
let books = 0;
let chapters = 0;
let sections = 0;

for (const code of Object.keys(TAX)) {
  const tx = (TAX[code] && TAX[code].textbook) || {};
  for (const b of tx.books || []) {
    books++;
    for (const ch of b.chapters || []) {
      chapters++;
      for (const sec of ch.sections || []) {
        sections++;
        for (const id of sec.cards || []) {
          if (!map[id]) map[id] = { code, book: b.title, bookId: b.id, chap: ch.title, chapId: ch.id, sec: sec.title, secId: sec.id };
        }
      }
    }
  }
}

const body = 'window.__CARD_BOOK__=' + JSON.stringify(map) + ';\n';
const cardIndex = JSON.parse(fs.readFileSync(path.join(APP, '..', 'content', 'knowledge', 'card-index.json'), 'utf8'));
const known = new Set((cardIndex.cards || []).map(c => c.id));
const stale = Object.keys(map).filter(id => !known.has(id));
if (stale.length) {
  console.error(`按册分类含已移除卡 ${stale.length} 张：${stale.slice(0, 8).join('、')}；请先清理 data/taxonomy/`);
  process.exit(1);
}
const out = path.join(APP, 'data', 'card-book.js');
fs.writeFileSync(out, body, 'utf8');

const total = Object.keys(map).length;
console.log(`按册标记：${books} 册 / ${chapters} 章 / ${sections} 节 → ${total} 张卡有册章`);
console.log(`输出 ${out}（${(Buffer.byteLength(body) / 1024).toFixed(1)} KB）`);
