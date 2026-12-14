import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BOX = path.resolve(APP, '..', '收件箱', '20261211-实验-必修一实验卡');
const CARDS = path.join(BOX, '实验卡-必修一.json');
const ICONS = path.join(BOX, 'icons', '_icons.json');
const LABS = path.join(APP, 'data', 'labs.js');
const OUTDIR = path.join(APP, 'assets', 'lab-icons');
const START = '/* merge-labs-hx:start */';
const END = '/* merge-labs-hx:end */';

const cards = (JSON.parse(fs.readFileSync(CARDS, 'utf8')).cards || []).slice();
const icons = JSON.parse(fs.readFileSync(ICONS, 'utf8'));
const iconIds = new Set(icons.map((x) => x.id));

fs.mkdirSync(OUTDIR, { recursive: true });
let copied = 0;
for (const f of fs.readdirSync(path.join(BOX, 'icons'))) {
  if (!f.endsWith('.svg')) continue;
  fs.copyFileSync(path.join(BOX, 'icons', f), path.join(OUTDIR, f));
  copied++;
}

const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const asList = (v) => (Array.isArray(v) ? v : v ? [v] : []).map(clean).filter(Boolean);

const labs = cards.map((c) => {
  const nums = String(c.code || '').replace(/[^\d-]/g, '');
  const id = 'HX-LAB-' + nums.replace(/-/g, '.');
  const equip = Array.isArray(c.equip) ? c.equip : [];
  const gear = equip.map((e) => clean(e.name) || clean(e.icon));
  const gIcons = equip.map((e) => (iconIds.has(e.icon) ? e.icon : ''));
  return {
    id,
    s: 'HX',
    ch: clean(c.source).replace(/^必修第一册\s*/, '') || '必修第一册',
    title: clean(c.name),
    kind: clean(c.kind),
    gear,
    gearIcons: gIcons,
    steps: asList(c.steps),
    see: asList(c.phenomena).join(' '),
    why: asList(c.conclusion).join(' '),
    traps: asList(c.pitfalls),
  };
});

/* 教材里「思考与讨论（图3-5）」与「实验3-5」同号，直接派生会撞 id；
   同号第二条起加 b/c 后缀，保证 43 条实验卡 id 唯一。 */
const used = new Set();
for (const l of labs) {
  if (!used.has(l.id)) { used.add(l.id); continue; }
  let n = 0;
  let next = l.id;
  while (used.has(next)) next = l.id + 'bcdefgh'[n++];
  l.id = next;
  used.add(next);
}
for (const l of labs) l.fig = l.id;

const bad = labs.filter((l) => !l.title || !l.steps.length || !l.why);
if (bad.length) {
  console.error('字段不完整：' + bad.map((b) => b.id).join(', '));
  process.exit(2);
}

let text = fs.readFileSync(LABS, 'utf8');
const a = text.indexOf(START);
if (a >= 0) {
  const b = text.indexOf(END);
  text = text.slice(0, a) + text.slice(b >= 0 ? b + END.length : text.length);
  text = text.replace(/\s+$/, '');
}
const prefix = labs.length ? labs[0].id.slice(0, 7) : 'HX-LAB-';
const block =
  `\n${START}\n` +
  ';(function(){var L=window.WB_LABS;if(!L)return;' +
  `L.labs=(L.labs||[]).filter(function(x){return String(x.id).indexOf("${prefix}")!==0&&!/^HX-\\d+$/.test(String(x.id))});` +
  `L.labs=L.labs.concat(${JSON.stringify(labs)});` +
  'L.updated="2026-12-12";})();\n' +
  `${END}\n`;
fs.writeFileSync(LABS, text + block, 'utf8');

console.log(`并入 ${labs.length} 张必修一实验卡；复制 ${copied} 枚器材图标 → assets/lab-icons`);
console.log('样例：' + labs[0].id + ' ' + labs[0].title + ' · 器材 ' + labs[0].gear.length + ' 件');
