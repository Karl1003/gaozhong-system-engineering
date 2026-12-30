import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = path.join(APP, 'zones', 'lab', 'experiments-data.js');
const MANIFEST = path.join(APP, 'zones', 'lab', 'lab-manifest.js');
const LABS = path.join(APP, 'data', 'labs.js');
const CHECK = process.argv.includes('--check');
const BOOKS = new Set(['必修第一册', '必修1 分子与细胞']);
const LAB_ROOT = 'zones/lab/';
const EXT_BASE = 'https://wedulab.com/labs/';

const loadWindow = (file, key) => {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
  return ctx.window[key];
};

function labHref(v) {
  if (!v) return '';
  const enc = encodeURIComponent;
  if (v.type === 'compare') return `模型演示.html#compare-${enc(v.key)}`;
  if (v.type === 'reaction') return `模型演示.html#reaction-${enc(v.key)}`;
  if (v.type === 'periodic') return `模型演示.html#periodic-${enc(v.key)}`;
  if (v.type === 'model') return `模型演示.html#${enc(v.key)}`;
  if (v.type === 'exam' || /^(phy|chem|bio)-/.test(String(v.key || ''))) {
    const key = String(v.key || '');
    const mode = v.mode ? '@' + enc(v.mode) : '';
    if (key.startsWith('chem')) return `化学演示.html#${enc(key)}${mode}`;
    if (key.startsWith('bio')) return `生物演示.html#${enc(key)}${mode}`;
    return `物理演示.html#${enc(key)}${mode}`;
  }
  if (['microscope', 'plasmolysis', 'transport', 'respiration', 'blood', 'pigments'].includes(v.key)) return `生物演示.html#${v.key}`;
  if (['bench', 'co2', 'prep', 'titration', 'balance', 'limit'].includes(v.key)) return `化学演示.html#${v.key}`;
  return `物理演示.html#${v.key}`;
}

function withEmbed(href) {
  return href.replace(/(\.html)(#|$)/, '$1?embed=1$2');
}

function target(type, label, note, rawHref) {
  if (!rawHref) return null;
  return { type, label, note: note || '', href: LAB_ROOT + rawHref };
}

function buildBridge(c, ext) {
  const related = [];
  const seen = new Set();
  const push = (t) => {
    if (!t || seen.has(t.href)) return;
    seen.add(t.href);
    related.push(t);
  };
  (c.related || []).forEach((r) => push(target(r.type, r.label || r.key || '相关入口', r.note || '', labHref(r))));
  if (c.rx) push(target('reaction', '反应微观演示', '配合实验卡查看反应微观过程', labHref({ type: 'reaction', key: c.rx })));
  const visual = c.visual ? target(c.visual.type || 'bench', c.visual.label || '交互演示', c.labNote || '', labHref(c.visual)) : null;
  const demo = target('demo', '分步演示', '按实验步骤逐步看原理示意', `分步演示.html#${encodeURIComponent(c.id)}`);
  const catalog = target('catalog', '实验目录', '在实验目录看器材、考点与覆盖状态', `实验目录.html#exp-${encodeURIComponent(c.id)}`);
  const primary = visual || related[0] || demo;
  const preview = primary ? { label: primary.label, href: LAB_ROOT + withEmbed(primary.href.slice(LAB_ROOT.length)) } : null;
  const external = ext ? { label: ext.name, note: ext.note || '', href: `${EXT_BASE}${ext.slug}?lang=zh-CN` } : null;
  return { note: c.labNote || '', visual, related, demo, catalog, preview, external };
}

const catalog = loadWindow(CATALOG, 'LAB_CATALOG');
const external = loadWindow(CATALOG, 'LAB_EXTERNAL') || {};
const labManifest = loadWindow(MANIFEST, 'LAB_MANIFEST');
const SECTION_LABS = path.join(APP, '..', 'content', 'learning', 'section-labs.json');
const sectionLinks = fs.existsSync(SECTION_LABS) ? (JSON.parse(fs.readFileSync(SECTION_LABS, 'utf8')).links || []) : [];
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
  item.lab = buildBridge(c, external[c.id]);
  return item;
});

if (labs.length !== picked.length) {
  console.error(`卡片数不一致：labs=${labs.length} catalog(必修一)=${picked.length}`);
  process.exit(2);
}

const known = new Set(labs.map((x) => x.id));
const bySection = {};
for (const link of sectionLinks) {
  if (!link || !link.secId || !known.has(link.labId)) continue;
  const list = (bySection[link.secId] = bySection[link.secId] || []);
  if (!list.includes(link.labId)) list.push(link.labId);
}
for (const list of Object.values(bySection)) list.sort();

const catalogIndex = (catalog.labs || []).map((c) => {
  const raw = c.visual ? labHref(c.visual) : `实验目录.html#exp-${encodeURIComponent(c.id)}`;
  const hay = [c.title, c.id, c.book, c.ch, c.type, c.rtype || '', c.see || '', c.why || '',
    ...(c.equip || []), ...(c.points || []).slice(0, 4), ...(c.traps || []).slice(0, 3)]
    .filter(Boolean).join(' ');
  return {
    id: c.id,
    s: c.s,
    book: c.book,
    ch: c.ch,
    type: c.type,
    title: c.title,
    kind: c.visual ? 'visual' : 'catalog',
    href: LAB_ROOT + withEmbed(raw),
    page: LAB_ROOT + withEmbed(`实验目录.html#exp-${encodeURIComponent(c.id)}`),
    hay,
  };
});

const meta = {
  version: labManifest?.version || '',
  experiments: labManifest?.counts?.experiments || catalogIndex.length,
  bySubject: labManifest?.counts?.bySubject || {},
  examModes: labManifest?.counts?.examModes || {},
};

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
const payload = {
  schema: 'workbench/labs/v1',
  version: old.version || '1.0.0',
  updated: today,
  source: 'zones/lab/experiments-data.js ＋ lab-manifest.js ＋ content/learning/section-labs.json（节绑定）；scripts/sync-labs.mjs 生成',
  meta,
  labs,
  catalog: catalogIndex,
  bySection,
};
const text = `/* labs.js — 必修一理科实验卡视图 + 全量实验速查索引；源：zones/lab 与 content/learning/section-labs.json；勿手改，跑 node scripts/sync-labs.mjs */\nwindow.WB_LABS = ${JSON.stringify(payload, null, 2)};\n`;

if (CHECK) {
  const cur = fs.readFileSync(LABS, 'utf8');
  const curData = loadWindow(LABS, 'WB_LABS');
  const same = JSON.stringify(curData.labs || []) === JSON.stringify(labs) && JSON.stringify(curData.bySection || {}) === JSON.stringify(bySection) && JSON.stringify(curData.meta || {}) === JSON.stringify(meta) && JSON.stringify(curData.catalog || []) === JSON.stringify(catalogIndex);
  if (!same) {
    console.error('FAIL labs.js 与 zones/lab 目录不一致，请跑 node scripts/sync-labs.mjs');
    process.exit(1);
  }
  console.log(`PASS labs.js 与 zones/lab 目录一致（必修一 ${labs.length} 张 / 全量速查 ${catalogIndex.length} 张）`);
  process.exit(0);
}

fs.writeFileSync(LABS, text, 'utf8');
console.log(`已从 zones/lab 同步必修一实验卡 ${labs.length} 张、全量速查索引 ${catalogIndex.length} 张 → data/labs.js`);
console.log(`分布：${JSON.stringify(labs.reduce((acc, x) => (acc[x.s] = (acc[x.s] || 0) + 1, acc), {}))}`);