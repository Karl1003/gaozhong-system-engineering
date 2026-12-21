import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = path.join(APP, 'zones', 'lab', 'experiments-data.js');
const LABS = path.join(APP, 'data', 'labs.js');
const CHECK = process.argv.includes('--check');
const BOOKS = new Set(['必修第一册', '必修1 分子与细胞']);

const loadWindow = (file, key) => {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
  return ctx.window[key];
};

const catalog = loadWindow(CATALOG, 'LAB_CATALOG');
const old = fs.existsSync(LABS) ? loadWindow(LABS, 'WB_LABS') : { labs: [] };
const oldById = new Map((old.labs || []).map((x) => [x.id, x]));
const picked = (catalog.labs || []).filter((x) => BOOKS.has(x.book));
const byId = new Map(picked.map((x) => [x.id, x]));
const order = [];
for (const x of old.labs || []) if (byId.has(x.id)) order.push(x.id);
for (const x of picked) if (!order.includes(x.id)) order.push(x.id);

const labs = order.map((id) => {
  const c = byId.get(id);
  const o = oldById.get(id);
  const item = { id: c.id, s: c.s, ch: c.ch, title: c.title };
  if (o?.kind || c.s === 'HX') item.kind = c.type || o?.kind || '';
  item.gear = o?.gear || c.equip || [];
  if (o?.gearIcons) item.gearIcons = o.gearIcons;
  else if (c.s === 'HX') item.gearIcons = [];
  item.steps = [...(c.steps || [])];
  item.see = c.see || '';
  item.why = c.why || '';
  item.traps = [...(c.traps || [])];
  if (o?.fig) item.fig = o.fig;
  else if (c.s === 'HX') item.fig = c.id;
  return item;
});

if (labs.length !== picked.length) {
  console.error(`卡片数不一致：labs=${labs.length} catalog(必修一)=${picked.length}`);
  process.exit(2);
}

const payload = {
  schema: 'workbench/labs/v1',
  version: old.version || '1.0.0',
  updated: '2026-12-21',
  source: 'zones/lab/experiments-data.js（必修一子集，scripts/sync-labs.mjs 生成）',
  labs,
};
const text = `/* labs.js — 必修一理科实验卡的学科页视图；源：zones/lab/experiments-data.js（必修一子集，勿手改，跑 node scripts/sync-labs.mjs） */\nwindow.WB_LABS = ${JSON.stringify(payload, null, 2)};\n`;

if (CHECK) {
  const cur = fs.readFileSync(LABS, 'utf8');
  const curData = loadWindow(LABS, 'WB_LABS');
  const same = JSON.stringify(curData.labs || []) === JSON.stringify(labs);
  if (!same) {
    console.error('FAIL labs.js 与 zones/lab 必修一子集不一致，请跑 node scripts/sync-labs.mjs');
    process.exit(1);
  }
  console.log(`PASS labs.js 与 zones/lab 必修一子集一致（${labs.length} 张）`);
  process.exit(0);
}

fs.writeFileSync(LABS, text, 'utf8');
console.log(`已从 zones/lab 目录同步必修一实验卡 ${labs.length} 张 → data/labs.js`);
console.log(`分布：${JSON.stringify(labs.reduce((acc, x) => (acc[x.s] = (acc[x.s] || 0) + 1, acc), {}))}`);