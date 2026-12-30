import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRODUCT = path.join(APP, '..');
const taxDir = path.join(APP, 'data', 'taxonomy');
const boardsDir = path.join(PRODUCT, 'content', 'knowledge', 'boards');
const sandbox = { window: {} };
vm.createContext(sandbox);
const errors = [];

for (const f of fs.readdirSync(taxDir).filter((x) => /^[A-Z]{2}\.js$/.test(x))) {
  vm.runInContext(fs.readFileSync(path.join(taxDir, f), 'utf8'), sandbox);
}

const codeOf = { 语文: 'YW', 数学: 'SX', 英语: 'YY', 物理: 'WL', 化学: 'HX', 生物: 'SW' };
const active = new Map();
for (const f of fs.readdirSync(boardsDir).filter((x) => x.endsWith('.json'))) {
  const board = JSON.parse(fs.readFileSync(path.join(boardsDir, f), 'utf8').replace(/^\uFEFF/, ''));
  for (const c of board.cards || []) {
    const code = codeOf[c.s];
    if (!code) errors.push(`未知学科卡：${c.id}/${c.s}`);
    if (active.has(c.id)) errors.push(`活动卡编号重复：${c.id}`);
    active.set(c.id, code);
  }
}

const TAX = sandbox.window.__TAXONOMY__ || {};
const map = {};
let books = 0;
let chapters = 0;
let sections = 0;
const seen = new Set();

for (const code of Object.keys(TAX)) {
  const tx = (TAX[code] && TAX[code].textbook) || {};
  let bookTotal = 0;
  for (const b of tx.books || []) {
    books++;
    if (!b.volume) errors.push(`册缺少 volume 字段：${code}/${b.id || b.title}`);
    let chapterTotal = 0;
    for (const ch of b.chapters || []) {
      chapters++;
      let sectionTotal = 0;
      for (const sec of ch.sections || []) {
        sections++;
        const ids = Array.isArray(sec.cards) ? sec.cards : [];
        if (typeof sec.count === 'number' && sec.count !== ids.length) errors.push(`节计数不符：${sec.id || sec.title} ${sec.count}/${ids.length}`);
        for (const id of ids) {
          if (seen.has(id)) { errors.push(`卡片在按册分类中重复出现：${id}`); continue; }
          seen.add(id);
          if (!active.has(id)) { errors.push(`按册分类含非活动卡：${id}`); continue; }
          if (active.get(id) !== code) errors.push(`按册分类跨科：${id} 属于 ${active.get(id)}，被放进 ${code}`);
          map[id] = { code, book: b.title, bookId: b.id, volume: b.volume || '', chap: ch.title, chapId: ch.id, sec: sec.title, secId: sec.id };
        }
        sectionTotal += ids.length;
      }
      if (typeof ch.count === 'number' && ch.count !== sectionTotal) errors.push(`章计数不符：${ch.id || ch.title} ${ch.count}/${sectionTotal}`);
      chapterTotal += sectionTotal;
    }
    if (typeof b.count === 'number' && b.count !== chapterTotal) errors.push(`册计数不符：${b.id || b.title} ${b.count}/${chapterTotal}`);
    bookTotal += chapterTotal;
  }
  for (const id of tx.unmapped || []) {
    if (!active.has(id)) errors.push(`未归册清单含非活动卡：${code}/${id}`);
    else if (seen.has(id) || map[id]) errors.push(`卡片同时处于已归册与未归册：${id}`);
    else if (active.get(id) !== code) errors.push(`未归册清单跨科：${id}`);
  }
}

const missing = [...active.keys()].filter((id) => !map[id]);
if (missing.length) errors.push(`活动卡未归册 ${missing.length} 张：${missing.slice(0, 10).join('、')}`);
for (const id of Object.keys(map)) if (map[id].volume === '') errors.push(`卡片缺少 volume：${id}`);

const policyPath = path.join(APP, 'contracts', 'curriculum-policy.json');
if (fs.existsSync(policyPath)) {
  const policy = JSON.parse(fs.readFileSync(policyPath, 'utf8').replace(/^\uFEFF/, ''));
  const scol = policy.examScope && policy.examScope.cards && policy.examScope.cards.subjects && policy.examScope.cards.subjects.SX;
  if (scol && Array.isArray(scol.in)) {
    const sxActive = new Set([...active.entries()].filter(([, c]) => c === 'SX').map(([id]) => id));
    const sxIn = new Set(scol.in);
    if (sxIn.size !== scol.in.length) errors.push('policy SX.in 有重复编号');
    for (const id of sxActive) if (!sxIn.has(id)) errors.push(`数学活动卡不在 policy in：${id}`);
    for (const id of sxIn) if (!sxActive.has(id)) errors.push(`policy in 含非活动数学卡：${id}`);
    for (const id of sxIn) {
      const rec = map[id];
      if (rec && rec.volume !== '必修第一册') errors.push(`数学 policy in 卡不在必修第一册：${id} → ${rec.volume}`);
    }
  }
}

if (errors.length) {
  for (const e of errors.slice(0, 30)) console.error('FAIL ' + e);
  console.error(`按册数据校验失败：${errors.length} 项；请先修 data/taxonomy/ 或 policy 口径`);
  process.exit(1);
}

const body = 'window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["card-book"]={"schema":"workbench/card-book/v1","version":"1.0.0"};\n' + 'window.__CARD_BOOK__=' + JSON.stringify(map) + ';\n';
const out = path.join(APP, 'data', 'card-book.js');
fs.writeFileSync(out, body, 'utf8');

const volumes = new Set(Object.values(map).map((x) => x.volume));
const total = Object.keys(map).length;
console.log(`按册标记：${books} 册 / ${chapters} 章 / ${sections} 节 → ${total}/${active.size} 张卡全部归册（未归册 0，volume ${volumes.size} 种）`);
console.log(`输出 ${out}（${(Buffer.byteLength(body) / 1024).toFixed(1)} KB）`);