// 数据同步：把图标库标准画法回填进卡片，生成 器材图标.json 与 Markdown，并做校验
// 用法: node _sync.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const cardsPath = path.join(DIR, '实验卡-必修一.json');
const cards = JSON.parse(readFileSync(cardsPath, 'utf8'));
const icons = JSON.parse(readFileSync(path.join(DIR, 'icons', '_icons.json'), 'utf8'));
const byId = new Map(icons.map(i => [i.id, i]));

// 功能段：装配视图按段挑器材
const SEGMENTS = {
  '发生': ['round-flask', 'flat-bottom-flask', 'conical-flask', 'three-neck-flask', 'distillation-flask', 'test-tube', 'hard-glass-tube', 'kipp-generator', 'beaker'],
  '收集': ['gas-jar', 'trough'],
  '净化': ['wash-bottle', 'separating-funnel', 'funnel', 'buchner-funnel'],
  '干燥': ['drying-tube', 'desiccator', 'u-tube'],
  '冷凝': ['liebig-condenser', 'spherical-condenser', 'distillation-head', 'receiver-adapter'],
  '加热': ['alcohol-lamp', 'hot-plate', 'tripod', 'wire-gauze', 'pipe-clay-triangle', 'crucible', 'combustion-spoon', 'evaporating-dish'],
  '导气': ['delivery-tube', 'rubber-stopper'],
  '夹持': ['iron-stand', 'iron-ring', 'test-tube-clamp', 'test-tube-rack'],
  '计量': ['balance', 'weight', 'graduated-cylinder', 'volumetric-flask', 'acid-burette', 'base-burette', 'pipette', 'dropper', 'thermometer'],
  '尾气': ['beaker', 'funnel']
};
const segOf = {};
for (const [seg, ids] of Object.entries(SEGMENTS)) for (const id of ids) (segOf[id] = segOf[id] || []).push(seg);

const errs = [];
if (cards.cards.length !== cards.meta.cardCount) errs.push(`卡片数 ${cards.cards.length} 与 meta.cardCount ${cards.meta.cardCount} 不一致`);

// 回填标准画法 + 收集使用关系
const used = new Map();
const seen = new Set();
for (const c of cards.cards) {
  if (seen.has(c.id)) errs.push('重复卡片 id: ' + c.id);
  seen.add(c.id);
  for (const f of ['equip', 'steps', 'phenomena', 'conclusion', 'pitfalls']) {
    if (!Array.isArray(c[f]) || c[f].length === 0) errs.push(`${c.id} 缺字段 ${f}`);
  }
  if (!c.source || !c.code || !c.name || !c.kind) errs.push(c.id + ' 元信息不全');
  for (const e of c.equip) {
    const ic = byId.get(e.icon);
    if (!ic) { errs.push(`${c.id} 引用不存在的图标 ${e.icon}`); continue; }
    if (!existsSync(path.join(DIR, 'icons', e.icon + '.svg'))) errs.push('缺文件 ' + e.icon + '.svg');
    e.draw = ic.draw; // 画法唯一源 = 图标库
    const rec = used.get(e.icon) || { name: ic.name, cards: [] };
    if (!rec.cards.includes(c.id)) rec.cards.push(c.id);
    used.set(e.icon, rec);
  }
}
writeFileSync(cardsPath, JSON.stringify(cards, null, 1), 'utf8');

const iconRows = icons.map(i => ({
  id: i.id,
  name: i.name,
  group: i.group,
  segments: segOf[i.id] || [],
  draw: i.draw,
  file: 'icons/' + i.id + '.svg',
  cards: used.get(i.id) ? used.get(i.id).cards : []
}));
writeFileSync(path.join(DIR, '器材图标.json'), JSON.stringify({
  meta: {
    title: '必修第一册 实验器材图标',
    count: iconRows.length,
    groups: Object.keys(SEGMENTS).length ? undefined : undefined,
    spec: '64×64 viewBox、单条 path、fill=none、stroke=currentColor、stroke-width 2.2、圆头圆角、无文字、无品牌；同一器材全库只用一种画法',
    note: 'draw 为唯一画法源，卡片里的“要画成什么样”由此回填；segments 为可充当的功能段（发生/收集/净化/干燥/冷凝/加热/导气/夹持/计量/尾气）；cards 为该图标被哪些实验卡使用，空数组表示备库'
  },
  groups: [...new Set(icons.map(i => i.group))],
  icons: iconRows
}, null, 1), 'utf8');

// Markdown
const L = [];
L.push('# 必修第一册 实验卡');
L.push('');
L.push('教材：人教版 化学 必修第一册　｜　卡片：' + cards.cards.length + ' 张　｜　每张固定六段：器材 / 步骤 / 现象 / 结论 / 易错 / 章节出处');
L.push('');
L.push('标记：**必做** = 教材编号实验或实验活动；**演示** = 教师演示或非编号讨论实验。');
L.push('');
for (const c of cards.cards) {
  L.push('---');
  L.push('');
  L.push(`## ${c.code}　${c.name}`);
  L.push('');
  L.push(`**类型**：${c.kind}　**出处**：${c.source}`);
  L.push('');
  L.push('**器材**');
  L.push('');
  for (const e of c.equip) L.push(`- ${e.name}（\`${e.icon}\`）：${e.draw}`);
  L.push('');
  L.push('**步骤**');
  L.push('');
  c.steps.forEach((s, i) => L.push(`${i + 1}. ${s}`));
  L.push('');
  L.push('**现象**');
  L.push('');
  for (const s of c.phenomena) L.push(`- ${s}`);
  L.push('');
  L.push('**结论**');
  L.push('');
  for (const s of c.conclusion) L.push(`- ${s}`);
  L.push('');
  L.push('**易错**');
  L.push('');
  for (const s of c.pitfalls) L.push(`- ${s}`);
  L.push('');
  L.push(`**章节出处**：${c.source}`);
  L.push('');
}
writeFileSync(path.join(DIR, '实验卡-必修一.md'), L.join('\n'), 'utf8');

const g = {};
for (const r of iconRows) g[r.group] = (g[r.group] || 0) + 1;
console.log('cards=' + cards.cards.length + ' icons=' + iconRows.length + ' used=' + iconRows.filter(r => r.cards.length).length);
console.log('分组: ' + Object.entries(g).map(([k, v]) => k + '=' + v).join('  '));
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'NO ERROR');

