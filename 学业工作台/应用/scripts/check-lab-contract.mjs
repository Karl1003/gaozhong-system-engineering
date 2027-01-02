#!/usr/bin/env node
/* check-lab-contract.mjs · 实验室模块契约 v3 机检：全量登记 / 无未登记 / 无断链 / API 名在源文件出现 / 行数棘轮 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const LAB = path.join(APP, 'zones', 'lab');
const CONTRACT = path.join(APP, 'contracts', 'lab-modules.json');
const args = process.argv.slice(2);
const errors = [];

const exists = (rel) => fs.existsSync(path.join(LAB, rel));
const isFile = (p) => fs.existsSync(p) && fs.statSync(p).isFile();
const linesOf = (abs) => fs.readFileSync(abs, 'utf8').replace(/\r\n/g, '\n').split('\n').length;

function actualRuntime() {
  const list = [];
  for (const f of fs.readdirSync(LAB)) if (/\.(html|js|css)$/.test(f) && isFile(path.join(LAB, f))) list.push(f);
  const k01 = path.join(LAB, 'k01');
  if (fs.existsSync(k01) && fs.statSync(k01).isDirectory()) {
    for (const f of fs.readdirSync(k01)) if (f.endsWith('.js') && isFile(path.join(k01, f))) list.push('k01/' + f);
  }
  const ohmLaw = path.join(LAB, 'ohm-law');
  if (fs.existsSync(ohmLaw) && fs.statSync(ohmLaw).isDirectory()) {
    for (const f of fs.readdirSync(ohmLaw)) if ((f.endsWith('.js') || f.endsWith('.css')) && isFile(path.join(ohmLaw, f))) list.push('ohm-law/' + f);
  }
  return list.sort();
}

if (!isFile(CONTRACT)) {
  console.error('check-lab-contract：FAIL（缺 contracts/lab-modules.json）');
  process.exit(1);
}
let c;
try {
  c = JSON.parse(fs.readFileSync(CONTRACT, 'utf8'));
} catch (e) {
  console.error('check-lab-contract：FAIL（contract JSON 不可解析：' + e.message + '）');
  process.exit(1);
}
const actual = actualRuntime();
if (args.includes('--list')) {
  console.log(actual.join('\n'));
  process.exit(0);
}

const need = (ok, label, detail = '') => { if (!ok) errors.push(label + (detail ? '：' + detail : '')); };
need(c.schema === 'workbench/lab-module-contract/v3', 'schema', String(c.schema || 'missing'));
for (const k of ['updated', 'status', 'versionSource', 'acceptance', 'runtimeSource']) need(typeof c[k] === 'string' && c[k].trim(), 'contract字段:' + k);
for (const k of ['pages', 'modules', 'support', 'mainlineExtras', 'limits', 'suites']) need(!!c[k] && typeof c[k] === 'object', 'contract字段:' + k);
if (!Array.isArray(c.pages)) c.pages = [];
if (!Array.isArray(c.modules)) c.modules = [];
if (!Array.isArray(c.support)) c.support = [];
if (!Array.isArray(c.mainlineExtras)) c.mainlineExtras = [];
if (!c.limits || typeof c.limits !== 'object') c.limits = {};

const pageFiles = new Set(c.pages.map((p) => p && p.file).filter(Boolean));
const actualHtml = actual.filter((f) => f.endsWith('.html'));
for (const f of actualHtml) need(pageFiles.has(f), '页面未登记', f);
for (const f of pageFiles) need(actualHtml.includes(f), '页面登记断链', f);
for (const p of c.pages) {
  need(typeof p.title === 'string' && p.title.trim(), '页面缺 title', String(p.file));
  need(p.subject === '' || ['WL', 'HX', 'SW', 'SX', '物理', '化学', '生物', '数学', '模型'].includes(p.subject), '页面 subject 非法', p.file + ':' + p.subject);
}

const ids = new Set();
const registered = new Set();
for (const x of c.mainlineExtras) need(exists(x), 'mainlineExtras 断链', x);
for (const [kind, arr] of [['modules', c.modules], ['support', c.support]]) {
  for (const it of arr) {
    const tag = kind + '.' + (it && it.id ? it.id : '?');
    need(!!it && typeof it.id === 'string' && it.id.trim(), '条目缺 id', tag);
    if (!it) continue;
    need(!ids.has(it.id), '条目 id 重复', it.id);
    ids.add(it.id);
    need(typeof it.kind === 'string' && it.kind.trim(), '条目缺 kind', tag);
    need(typeof it.source === 'string' && it.source.trim(), '条目缺 source', tag);
    if (it.source) {
      need(exists(it.source), 'source 断链', tag + ' → ' + it.source);
      registered.add(it.source);
      if (it.source.endsWith('.js')) {
        need(typeof it.api === 'string' && it.api.trim(), 'JS 条目缺 api', tag);
        if (it.api && exists(it.source)) {
          const text = fs.readFileSync(path.join(LAB, it.source), 'utf8');
          need(text.includes(it.api), 'api 名未在源文件出现', tag + ' → ' + it.api);
        }
      }
    }
    for (const key of ['style', 'data']) {
      const v = it[key];
      if (!v) continue;
      need(exists(v), key + ' 断链', tag + ' → ' + v);
      registered.add(v);
    }
    if (it.page) need(pageFiles.has(it.page), '条目 page 未登记', tag + ' → ' + it.page);
    if (Array.isArray(it.pages)) for (const pg of it.pages) if (pg !== 'all') need(pageFiles.has(pg), '条目 pages 未登记', tag + ' → ' + pg);
    if (it.suite) {
      need(c.suites && typeof c.suites[it.suite] === 'string', 'suite 未定义', tag + ' → ' + it.suite);
      if (c.suites && c.suites[it.suite]) need(isFile(path.join(APP, c.suites[it.suite])), 'suite 脚本不存在', it.suite + ' → ' + c.suites[it.suite]);
    }
  }
}
for (const f of pageFiles) registered.add(f);

const missing = actual.filter((f) => !registered.has(f));
const stale = [...registered].filter((f) => !exists(f));
need(!missing.length, '运行时文件未登记', missing.join(', '));
need(!stale.length, '登记文件断链', stale.join(', '));

for (const id of ['lab-exact', 'math-exact-bridge', 'math-exact-more']) {
  need(c.support.some((x) => x.id === id), '精确层未进 support', id);
}
for (const id of ['lab-model', 'lab-model-atom', 'lab-model-drop', 'lab-model-equilibrium', 'lab-model-lab', 'lab-model-titration']) {
  need(c.modules.some((x) => x.id === id), '建模模块未进 modules', id);
}
need(c.support.some((x) => x.id === 'lab-exact' && x.role === 'exact-layer'), 'lab-exact 未标 exact-layer');
for (const id of ['math-exact-bridge', 'math-exact-more']) need(c.support.some((x) => x.id === id && x.role === 'exact-layer'), '精确桥未标 exact-layer', id);

const pluginPath = path.join(LAB, 'plugin.json');
need(isFile(pluginPath), 'versionSource 断链', c.versionSource || '');
if (isFile(pluginPath)) {
  try {
    const plugin = JSON.parse(fs.readFileSync(pluginPath, 'utf8'));
    need(typeof plugin.version === 'string' && plugin.version.trim(), 'plugin.json 缺 version');
    const manifestPath = path.join(LAB, 'lab-manifest.js');
    need(isFile(manifestPath), 'lab-manifest.js 缺失');
    if (isFile(manifestPath)) {
      const mm = fs.readFileSync(manifestPath, 'utf8').match(/"version"\s*:\s*"([^"]+)"/);
      need(!!mm, 'lab-manifest.js 缺 version');
      if (mm && typeof plugin.version === 'string' && plugin.version.trim()) need(mm[1] === plugin.version, '版本不一致', 'plugin.json ' + plugin.version + ' ≠ lab-manifest.js ' + mm[1]);
    }
    const routes = plugin.hashRoutes && typeof plugin.hashRoutes === 'object' ? plugin.hashRoutes : {};
    const tabAttrs = { '物理演示.html': ['data-phy'], '化学演示.html': ['data-chem'], '生物演示.html': ['data-bio'], '数学演示.html': ['data-math', 'data-phy'] };
    for (const [page, attrs] of Object.entries(tabAttrs)) {
      const pf = path.join(LAB, page);
      if (!isFile(pf) || !Array.isArray(routes[page])) continue;
      const phtml = fs.readFileSync(pf, 'utf8');
      for (const attr of attrs) {
        for (const m of phtml.matchAll(new RegExp(attr + '="([a-z0-9-]+)"', 'g'))) {
          need(routes[page].includes('#' + m[1]), 'hashRoutes 缺路由', page + ' #' + m[1]);
        }
      }
    }
    for (const [page, route] of [['化学演示.html', '#planar'], ['生物演示.html', '#planar'], ['模型演示.html', '#kit'], ['模型演示.html', '#kit-nacl'], ['模型演示.html', '#kit-cscl'], ['模型演示.html', '#kit-h2o'], ['模型演示.html', '#units'], ['数学演示.html', '#family'], ['数学演示.html', '#shuli'], ['数学演示.html', '#shuli-adv']]) {
      need(Array.isArray(routes[page]) && routes[page].includes(route), 'hashRoutes 缺路由', page + ' ' + route);
    }
  } catch (e) { errors.push('plugin.json 不可解析：' + e.message); }
}

const bridgeEntry = c.support.find((x) => x.id === 'lab-data-bridge');
if (bridgeEntry) {
  const bridgePages = new Set(bridgeEntry.pages || []);
  for (const f of actualHtml) {
    const ph = fs.readFileSync(path.join(LAB, f), 'utf8');
    if (ph.includes('src="lab-data-bridge.js"')) need(bridgePages.has(f), '页面加载数据桥未登记', f);
  }
}
const v2Src = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
const v2Seg = v2Src.match(/var MODULE_DEFS=\[([\s\S]*?)\];/);
if (v2Seg) {
  const defsIds = [...v2Seg[1].matchAll(/\['([a-z0-9-]+)'/g)].map((m) => m[1]);
  need(defsIds.length >= 30, 'MODULE_DEFS 解析异常', '仅 ' + defsIds.length);
  const contractIds = new Set([...c.modules, ...c.support].map((x) => x && x.id));
  const orphan = defsIds.filter((id) => !contractIds.has(id));
  need(!orphan.length, 'MODULE_DEFS 存在契约外模块', orphan.join(', '));
}

/* P-A：流程键与 LABS host 双登记交叉（人工易漏点机检化） */
{
  const procText = fs.readFileSync(path.join(LAB, 'lab-procedures.js'), 'utf8') + '\n' + fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8');
  const procKeys = new Set([...procText.matchAll(/"((?:chem|bio|phy):[a-z0-9-]+)":\s*\{/g)].map((m) => m[1]));
  const coachText = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');
  const labKeys = [...coachText.matchAll(/'((?:chem|bio|phy):[a-z0-9-]+)':\{name:/g)].map((m) => m[1]);
  const orphanLab = labKeys.filter((k) => !procKeys.has(k));
  need(orphanLab.length === 0, 'LABS host 无对应流程键（双登记漏流程侧）', orphanLab.join(', '));
  need(labKeys.length >= 17, 'LABS host 数棘轮', '当前 ' + labKeys.length + '，下限 17');
}

/* P-B：五页本地引用存在性（防 404 断链；引用未登记属方案 A 宿主页标注口径，仅观察不 FAIL） */
{
  let unregistered = 0;
  for (const page of actualHtml) {
    const html = fs.readFileSync(path.join(LAB, page), 'utf8');
    const refs = [...html.matchAll(/(?:href|src)="([^"#]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:|data:|mailto:)/.test(u));
    for (const u of refs) {
      const f = u.split('?')[0];
      if (!/\.(js|css|svg|png|jpg|jpeg|json|csv|md)$/.test(f)) continue;
      need(exists(f), '页面引用断链（404）', page + ' → ' + u);
      if (!registered.has(f) && f.indexOf('/') < 0) unregistered++;
    }
  }
  console.log('check-lab-contract：观察（方案 A 口径，不 FAIL）：页面一层引用中未单列登记 ' + unregistered + ' 件（框架件由宿主页标注覆盖）');
}

const legacy = c.limits && c.limits.legacy && typeof c.limits.legacy === 'object' ? c.limits.legacy : {};
const maxNew = Number(c.limits && c.limits.newFileMaxLines) || 800;
for (const [f, cap] of Object.entries(legacy)) {
  need(typeof cap === 'number' && cap > maxNew, 'legacy 记录非法', f + ':' + cap);
  need(exists(f), 'legacy 文件不存在', f);
  if (exists(f)) {
    const n = linesOf(path.join(LAB, f));
    need(n <= cap, 'legacy 行数超棘轮', f + ' 当前 ' + n + ' > 记录 ' + cap);
    need(n === cap, 'legacy 记录过期（按现行行数更新）', f + ' 当前 ' + n + ' ≠ 记录 ' + cap);
  }
}
const seenJs = new Set();
for (const it of [...c.modules, ...c.support]) {
  if (!it || !it.source || !it.source.endsWith('.js') || seenJs.has(it.source)) continue;
  seenJs.add(it.source);
  if (!exists(it.source)) continue;
  if (legacy[it.source] !== undefined) continue;
  const n = linesOf(path.join(LAB, it.source));
  need(n <= maxNew, '单文件超 800 行且未登记 legacy', it.source + ' = ' + n);
}

const legacyCount = Object.keys(legacy).length;
if (errors.length) {
  console.error('check-lab-contract：FAIL（' + errors.length + ' 项）');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log('check-lab-contract：PASS（modules ' + c.modules.length + ' / support ' + c.support.length + ' / pages ' + c.pages.length + ' / runtime ' + actual.length + ' / legacy ' + legacyCount + '）');