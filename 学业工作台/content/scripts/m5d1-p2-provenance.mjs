/* M5D1-P2：给抽样卡补“教材定位”溯源，不伪造单句定义。
 * 规则：
 * - 主题卡：ex 内已有本节原文引用，但教材未给单句定义 -> fuzzy / defHit:false
 * - 主干概念：正文为教材定位综述，不是逐句原文 -> fuzzy / defHit:false
 * - 主观题：只有 ref 参考要点，没有可核验标准答案 -> ansStatus:pending-source，不生成 ans/exp
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const boardDir = path.join(root, 'content/knowledge/boards');
const quizPath = path.join(root, 'content/knowledge/quiz.json');

const themeIds = [
  'HX-C-0740', 'HX-C-0746', 'HX-C-0747', 'HX-C-0749', 'HX-C-0748',
  'SW-C-0888', 'SW-C-0890', 'SW-C-0891', 'SW-C-0894', 'SW-C-0896',
  'SX-C-1182', 'SX-C-1185', 'SX-C-1187', 'SX-C-1194', 'SX-C-1200',
  'WL-C-1119', 'WL-C-1121', 'WL-C-1125', 'WL-C-1127', 'WL-C-1128'
];
const mainIds = [
  'HX-C-0750', 'HX-C-0752',
  'SW-C-0895', 'SW-C-0897',
  'SX-C-1181', 'SX-C-1183', 'SX-C-1203',
  'WL-C-1115', 'WL-C-1131', 'WL-C-1142'
];

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function writeJson(p, value) { fs.writeFileSync(p, JSON.stringify(value, null, 2) + '\n', 'utf8'); }

const cardsById = new Map();
const files = fs.readdirSync(boardDir).filter(f => f.endsWith('.json'));
const docs = new Map();
for (const f of files) {
  const p = path.join(boardDir, f);
  const doc = readJson(p);
  docs.set(f, doc);
  for (const c of (doc.cards || [])) cardsById.set(c.id, { card: c, file: f });
}

function requireCard(id) {
  const hit = cardsById.get(id);
  if (!hit) throw new Error('missing card ' + id);
  if (!hit.card.base) throw new Error('card without base: ' + id);
  return hit;
}

let themeAdded = 0, mainAdded = 0, already = 0;
for (const id of themeIds) {
  const { card } = requireCard(id);
  if (!String(card.ex || '').startsWith('【教材定位|B·教学主题卡】')) throw new Error('not a theme card: ' + id);
  if (card.prov) { already++; continue; }
  card.prov = {
    st: 'fuzzy',
    cov: 0.6,
    defHit: false,
    rev: 'm5d1-p2-sample-20261207',
    src: card.base,
    note: '主题卡：教材本节原文定位与引用，非单句定义'
  };
  themeAdded++;
}
for (const id of mainIds) {
  const { card } = requireCard(id);
  if (!card.ex || String(card.ex).startsWith('【教材定位|B·教学主题卡】')) throw new Error('not a main-real card: ' + id);
  if (card.prov) { already++; continue; }
  card.prov = {
    st: 'fuzzy',
    cov: 0.75,
    defHit: false,
    rev: 'm5d1-p2-sample-20261207',
    src: card.base,
    note: '主干概念正文：教材定位综述，非逐句原文'
  };
  mainAdded++;
}

for (const [file, doc] of docs) {
  if (doc.cards && doc.cards.some(c => themeIds.includes(c.id) || mainIds.includes(c.id))) writeJson(path.join(boardDir, file), doc);
}

const quiz = readJson(quizPath);
const subjective = (quiz.questions || []).filter(q => q.type === '主观');
if (subjective.length !== 28) throw new Error('subjective count changed: ' + subjective.length);
let statusAdded = 0;
for (const q of subjective) {
  if (!q.ansStatus) {
    q.ansStatus = 'pending-source';
    q.ansNote = '现有 ref 仅为参考要点，尚无可核验标准答案；不自动生成。';
    statusAdded++;
  }
}
writeJson(quizPath, quiz);

console.log(JSON.stringify({
  ok: true,
  themeAdded,
  mainAdded,
  already,
  totalProvAdded: themeAdded + mainAdded,
  subjectiveStatusAdded: statusAdded,
  themeIds,
  mainIds
}, null, 2));
