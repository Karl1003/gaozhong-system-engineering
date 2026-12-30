#!/usr/bin/env node
/* check-modules.mjs · M1/M2/M3/M4 模块化最小门禁 + 五项原则机检（无依赖） */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = resolve(fileURLToPath(new URL('..', import.meta.url)));
const files = {
  registry: join(APP, 'src', 'registry.js'),
  router: join(APP, 'src', 'router.js'),
  index: join(APP, 'src', 'modules.index.js'),
  viewRegistry: join(APP, 'src', 'view-registry.js'),
  today: join(APP, 'src', 'modules', 'today.js'),
  status: join(APP, 'src', 'modules', 'status.js'),
  methods: join(APP, 'src', 'modules', 'methods.js'),
  practice: join(APP, 'src', 'modules', 'practice.js'),
  practiceBank: join(APP, 'src', 'practice-bank.js'),
  board: join(APP, 'src', 'modules', 'board.js'),
  toolbox: join(APP, 'src', 'modules', 'toolbox.js'),
  build: join(APP, 'src', 'modules', 'build.js'),
  knowledge: join(APP, 'src', 'modules', 'knowledge.js'),
  card: join(APP, 'src', 'modules', 'card.js'),
  periodic: join(APP, 'src', 'modules', 'periodic.js'),
  app: join(APP, 'src', 'app.js'),
  style: join(APP, 'styles', 'style-lib.js'),
  html: join(APP, 'index.html'),
};
const errors = [];
const APP_BASELINE = 1339;
const read = p => existsSync(p) ? readFileSync(p, 'utf8') : null;
const ownershipPath = join(APP, 'contracts', 'module-ownership.json');
if (!existsSync(ownershipPath)) {
  errors.push('missing contracts/module-ownership.json');
} else {
  const ownership = JSON.parse(readFileSync(ownershipPath, 'utf8'));
  const owners = new Map();
  for (const pkg of ownership.packages || []) {
    for (const f of pkg.files || []) {
      if (owners.has(f)) errors.push(`模块归属重复：${f}（${owners.get(f)} / ${pkg.id}）`);
      owners.set(f, pkg.id);
      if (!existsSync(join(APP, f))) errors.push(`模块归属文件不存在：${f}`);
    }
  }
  const actual = readdirSync(join(APP, 'src', 'modules')).filter(f => f.endsWith('.js')).map(f => `src/modules/${f}`);
  for (const f of actual) if (!owners.has(f)) errors.push(`模块文件未归属：${f}`);
}
for (const [name, path] of Object.entries(files)) {
  if (!existsSync(path)) errors.push(`missing:${path}`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

const registry = read(files.registry);
const router = read(files.router);
const index = read(files.index);
const viewRegistry = read(files.viewRegistry);
const today = read(files.today);
const status = read(files.status);
const methods = read(files.methods);
const practice = read(files.practice);
const practiceBank = read(files.practiceBank) || '';
const board = read(files.board);
const toolbox = read(files.toolbox);
const build = read(files.build);
const knowledge = read(files.knowledge);
const card = read(files.card);
const periodic = read(files.periodic);
const app = read(files.app);
const style = read(files.style);
const html = read(files.html);

function ok(cond, label, detail = '') { if (!cond) errors.push(`${label}${detail ? `:${detail}` : ''}`); }

ok(registry.includes('WB.registry') && registry.includes('WB.register') && registry.includes('register') && registry.includes('has'), 'registry API');
ok(router.includes('WB.router') && router.includes('idFromHash'), 'router API');
ok(index.includes('WB.ARCH.views') && index.includes('WB.modules.index'), 'modules.index 由 view-registry 派生');
ok(viewRegistry.includes("id: 'today'") && viewRegistry.includes("styleSlot: 'K1'"), 'view-registry today/K1');
ok(viewRegistry.includes("id: 'status'") && viewRegistry.includes("styleSlot: 'K2'"), 'view-registry status/K2');
ok(today.includes("id: 'today'") && today.includes("styleSlot: 'K1'"), 'today manifest');
ok(today.includes('function mount(') && today.includes('function unmount('), 'today lifecycle');
ok(today.includes("root.dataset.wbModule") && today.includes("root.dataset.wbSlot"), 'today root contract');
ok(!today.includes('document.'), 'today no direct document access');
ok(status.includes("id: 'status'") && status.includes("route: '#status'") && status.includes("styleSlot: 'K2'"), 'status manifest');
ok(status.includes('function mount(') && status.includes('function unmount('), 'status lifecycle');
ok(status.includes("root.dataset.wbModule") && status.includes("root.dataset.wbSlot"), 'status root contract');
ok(!status.includes('document.'), 'status no direct document access');
ok(status.includes("data: ['manifest', 'contentDebt']"), 'status declared ctx data');
ok(viewRegistry.includes("id: 'methods'") && viewRegistry.includes("styleSlot: 'K1'"), 'view-registry methods/K1');
ok(methods.includes("id: 'methods'") && methods.includes("route: '#methods'") && methods.includes("styleSlot: 'K1'"), 'methods manifest');
ok(methods.includes('function mount(') && methods.includes('function unmount('), 'methods lifecycle');
ok(methods.includes("root.dataset.wbModule") && methods.includes("root.dataset.wbSlot"), 'methods root contract');
ok(!methods.includes('document.'), 'methods no direct document access');
ok(methods.includes("data: ['methods']"), 'methods declared ctx data');
ok(viewRegistry.includes("id: 'practice'") && viewRegistry.includes("styleSlot: 'K1'"), 'view-registry practice/K1');
ok(practice.includes("id: 'practice'") && practice.includes("route: '#practice'") && practice.includes("styleSlot: 'K1'"), 'practice manifest');
ok(practice.includes('function mount(') && practice.includes('function unmount('), 'practice lifecycle');
ok(practice.includes("root.dataset.wbModule") && practice.includes("root.dataset.wbSlot"), 'practice root contract');
ok(!practice.includes('document.'), 'practice no direct document access');
ok(practice.includes("data: ['practice']"), 'practice declared ctx data');
ok(practice.includes('真实题库') && (practice.includes('WB_QUIZ_INDEX') || practiceBank.includes('WB_QUIZ_INDEX')) && !practice.includes('quarantine/quiz') && !practiceBank.includes('quarantine/quiz'), 'practice authentic bank');
ok(viewRegistry.includes("id: 'board'") && viewRegistry.includes("styleSlot: 'K1'"), 'view-registry board/K1');
ok(board.includes("id: 'board'") && board.includes("route: '#board'") && board.includes("styleSlot: 'K1'"), 'board manifest');
ok(board.includes('function mount(') && board.includes('function unmount('), 'board lifecycle');
ok(board.includes('root.dataset.wbModule') && board.includes('root.dataset.wbSlot'), 'board root contract');
ok(!board.includes('document.'), 'board no direct document access');
ok(board.includes("data: ['board']"), 'board declared ctx data');
ok(viewRegistry.includes("id: 'toolbox'") && viewRegistry.includes("styleSlot: 'K2'"), 'view-registry toolbox/K2');
ok(toolbox.includes("id: 'toolbox'") && toolbox.includes("route: '#toolbox'") && toolbox.includes("styleSlot: 'K2'"), 'toolbox manifest');
ok(toolbox.includes('function mount(') && toolbox.includes('function unmount('), 'toolbox lifecycle');
ok(toolbox.includes('root.dataset.wbModule') && toolbox.includes('root.dataset.wbSlot'), 'toolbox root contract');
ok(!toolbox.includes('document.'), 'toolbox no direct document access');
ok(toolbox.includes("data: ['tools']"), 'toolbox declared ctx data');
ok(viewRegistry.includes("id: 'build'") && viewRegistry.includes("styleSlot: 'K2'"), 'view-registry build/K2');
ok(build.includes("id: 'build'") && build.includes("route: '#build'") && build.includes("styleSlot: 'K2'"), 'build manifest');
ok(build.includes('function mount(') && build.includes('function unmount('), 'build lifecycle');
ok(build.includes('root.dataset.wbModule') && build.includes('root.dataset.wbSlot'), 'build root contract');
ok(!build.includes('document.'), 'build no direct document access');
ok(build.includes("data: ['build']"), 'build declared ctx data');
ok(viewRegistry.includes("id: 'knowledge'") && viewRegistry.includes("styleSlot: 'K1'"), 'view-registry knowledge/K1');
ok(knowledge.includes("id: 'knowledge'") && knowledge.includes("route: '#knowledge'") && knowledge.includes("styleSlot: 'K1'"), 'knowledge manifest');
ok(knowledge.includes('function mount(') && knowledge.includes('function unmount('), 'knowledge lifecycle');
ok(knowledge.includes("root.dataset.wbModule") && knowledge.includes("root.dataset.wbSlot"), 'knowledge root contract');
ok(!knowledge.includes('document.'), 'knowledge no direct document access');
ok(knowledge.includes("data: ['knowledge']"), 'knowledge declared ctx data');
ok(viewRegistry.includes("id: 'card'") && viewRegistry.includes("styleSlot: 'K1'"), 'view-registry card/K1');
ok(card.includes("id: 'card'") && card.includes("route: '#card'") && card.includes("styleSlot: 'K1'"), 'card manifest');
ok(card.includes('function mount(') && card.includes('function unmount('), 'card lifecycle');
ok(card.includes("root.dataset.wbModule") && card.includes("root.dataset.wbSlot"), 'card root contract');
ok(!card.includes('document.'), 'card no direct document access');
ok(card.includes("data: ['card']"), 'card declared ctx data');
ok(viewRegistry.includes("id: 'periodic'") && viewRegistry.includes("styleSlot: 'K1'"), 'view-registry periodic/K1');
ok(periodic.includes("id: 'periodic'") && periodic.includes("route: '#periodic'") && periodic.includes("styleSlot: 'K1'"), 'periodic manifest');
ok(periodic.includes('function mount(') && periodic.includes('function unmount('), 'periodic lifecycle');
ok(periodic.includes("root.dataset.wbModule") && periodic.includes("root.dataset.wbSlot"), 'periodic root contract');
ok(!periodic.includes('document.'), 'periodic no direct document access');
ok(periodic.includes("data: ['periodic']"), 'periodic declared ctx data');
ok(viewRegistry.includes("id: 'board'") && router.includes('WB.ARCH.staticViews'), 'router board/static views from registry');
ok(app.includes('board: boardModuleCtx()') && app.includes('tools: {') && app.includes('build: {'), 'app board/tools/build ctx');
ok(!app.includes('practiceRun') && !app.includes('quizLoader') && !app.includes('state.quiz'), 'app no quiz runtime');
ok(app.includes("practice: { status: 'authentic', quiz: DATA.quiz }"), 'app practice authentic ctx');
ok(app.includes('methods: DATA.methods.methods') && app.includes("action === 'open-method'") && app.includes('openMethod(payload.id)'), 'app methods emit bridge');
for (const id of [...viewRegistry.matchAll(/\{\s*id:\s*'([^']+)'/g)].map(m => m[1])) {
  const legacy = 'function view' + id[0].toUpperCase() + id.slice(1) + '(';
  ok(!app.includes(legacy), `app.js 不得保留已注册视图旧实现 view${id[0].toUpperCase()}${id.slice(1)}`);
}
ok((app.match(/\n/g) || []).length + 1 <= APP_BASELINE, `app.js 不增长（基线 ${APP_BASELINE} 行）`);
ok((today.match(/\n/g) || []).length + 1 < 800, 'today line count < 800');
ok(style.includes("el.getAttribute('data-wb-slot')") && style.includes('DEFAULTS[slot]'), 'style-lib slot resolution');

const expectedOrder = ['src/data.js', 'src/view-registry.js', 'src/registry.js', 'src/router.js', 'src/modules/today.js', 'src/modules/progress.js', 'src/modules/status.js', 'src/modules/methods.js', 'src/modules/practice.js', 'src/modules/board.js', 'src/modules/toolbox.js', 'src/modules/build.js', 'src/modules/knowledge.js', 'src/modules/card.js', 'src/modules/periodic.js', 'src/modules.index.js', 'src/app.js'];
const positions = expectedOrder.map(x => html.indexOf(x));
ok(positions.every(p => p >= 0), 'index module script order');
ok(positions.every((p, i) => i === 0 || p > positions[i - 1]), 'index script order ascending');

const m1m4Fail = errors.length;
if (m1m4Fail) {
  errors.forEach(e => console.error(`FAIL ${e}`));
} else {
  console.log('check-modules：M1/M2/M3/M4 module contract PASS');
}

// ---------- 五项原则机检 ----------
// 阈值理由：
//  模块文件 ≤ 800 行——一个模块只回答一个主问题，沿用 M1-M4 today<800 口径；
//  顶层业务文件 ≤ 1500 行——认知负荷上限；src/data.js 为 build-data.mjs 生成物，不参与行数考核；
//  模块级样式（module-*.css）裸 hex 必须为 0——令牌唯一源在 config/theme.css；全局基底遗留双源另列 WARN；
//  模块 id 命名：小写字母开头，仅小写字母/数字，无下划线、无连字符。
const argv = process.argv.slice(2);
const rawOnly = (argv.find(a => a.startsWith('--only=')) || '').slice(7) || null;
/* 兼容旧命令：小型化→模块化；集成化/统一性→一体化；代码优先→工程化 */
const ONLY_ALIAS = { '小型化': '模块化', '集成化': '一体化', '统一性': '一体化', '代码优先': '工程化' };
const only = rawOnly ? (ONLY_ALIAS[rawOnly] || rawOnly) : null;
const SRC = join(APP, 'src');
const STYLES = join(APP, 'styles');
const CONTRACT = join(APP, 'contracts', 'module-contract.json');
const MODULE_LIMIT = 800;
const TOP_LIMIT = 1500;

function walk(dir, out = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name.endsWith('.js')) out.push(p);
  }
  return out;
}
const rel = p => p.startsWith(APP) ? p.slice(APP.length).replace(/^[\\/]/, '') : p;
const srcFiles = walk(SRC).filter(p => !/[\\/]data\.js$/.test(p));
const cssFiles = existsSync(STYLES) ? readdirSync(STYLES).filter(n => n.endsWith('.css')).map(n => join(STYLES, n)) : [];

// 注册表清单（view-registry.js 由 module-contract.json 生成；每个 id 须在对应模块文件内 WB.register）
const indexEntries = [...viewRegistry.matchAll(/\{\s*id:\s*'([^']+)',\s*title:[^,]+,\s*route:\s*'([^']+)'/g)]
  .map(m => ({ id: m[1], route: m[2] }));

function moduleManifestId(text) {
  const m = text.match(/const\s+manifest\s*=\s*\{([\s\S]*?)\};/);
  if (!m) return null;
  const id = m[1].match(/id:\s*'([^']+)'/);
  return id ? id[1] : null;
}

const five = [];
function record(name, pass, count, lines) { five.push({ name, pass, count, lines }); }

// 1 实用性：注册视图必须在 index.html 侧栏/总览有可达按钮或入口
if (!only || only === '实用性') {
  const navIds = [...html.matchAll(/data-nav="([^"]+)"/g)].map(m => m[1]);
  /* 深链视图（board/card/periodic 等）由模块内跳转进入，也算真实入口：查 src 里的 navigate/route/hash 引用 */
  const srcText = srcFiles.filter(f => !/router\.js$/.test(f)).map(f => readFileSync(f, 'utf8')).join('\n');
  const SYSTEM_VIEWS = new Set(['subview', 'missing']);
  const reach = (id) => SYSTEM_VIEWS.has(id) || navIds.includes(id) || html.includes('#' + id)
    || new RegExp(`navigate\\(['"]${id}['"]`).test(srcText)
    || new RegExp(`#/?${id}(/|['"\`])`).test(srcText)
    || srcText.includes(`data-nav="${id}"`);
  const missing = indexEntries
    .filter(e => !reach(e.id))
    .map(e => `${e.id}（${e.route}）侧栏/总览与模块内都无入口`);
  const UX_HOOKS = ['data-board-page', 'data-board-search', 'data-board-filter', 'data-board-clear', 'data-board-showing', 'data-board-empty', 'data-action="board-start"', 'data-action="board-add-task"', 'data-action="open-card-page"'];
  const uxMissing = UX_HOOKS.filter(h => !board.includes(h));
  const uxIssues = uxMissing.map(h => `board.js 缺少体验钩子 ${h}`);
  if (/MAX_CARDS|\.slice\(\s*0\s*,\s*\d+\s*\)/.test(board)) uxIssues.push('board.js 不得截断本板块知识卡列表');
  if (!board.includes('removeEventListener')) uxIssues.push('board.js 未清理页内事件监听');
  const glossaryPath = join(SRC, 'glossary.js');
  const glossaryText = existsSync(glossaryPath) ? readFileSync(glossaryPath, 'utf8') : '';
  const GLOSS_HOOKS = ['#wbGlossPop', 'data-glp-open', 'data-glp-take', 'handleContext', 'caretRangeFromPoint'];
  const glossMissing = GLOSS_HOOKS.filter(h => !glossaryText.includes(h));
  glossMissing.forEach(h => uxIssues.push(`glossary.js 缺少术语便签钩子 ${h}`));
  const exportText = readFileSync(join(SRC, 'modules', 'export-ui.js'), 'utf8');
  if (!exportText.includes('function takeCard') || !exportText.includes('fab.hidden = false')) uxIssues.push('取用器缺 takeCard 或仍在普通页面隐藏');
  if (!/replace\(\/\^#\\\/\?\/, ''\)/.test(exportText)) uxIssues.push('取用器路由解析未兼容 #/ 前缀');
  const actionsText = readFileSync(join(SRC, 'actions.js'), 'utf8');
  const chromeText = readFileSync(join(SRC, 'chrome.js'), 'utf8');
  if (!/nextBestCursor/.test(actionsText) || !/reason:/.test(actionsText) || !/cycleNextBest/.test(actionsText)) uxIssues.push('actions.js 缺少下一步依据/换一个实现');
  if (!chromeText.includes('Alt+Shift+N') || !chromeText.includes('pick.reason')) uxIssues.push('chrome.js 缺少下一步依据提示或换一个快捷键');
  const uxPass = UX_HOOKS.length - uxMissing.length;
  record('实用性', missing.length === 0 && uxIssues.length === 0, `注册视图 ${indexEntries.length} / 有入口 ${indexEntries.length - missing.length}；板块页体验契约 ${uxPass}/${UX_HOOKS.length}；术语便签契约 ${GLOSS_HOOKS.length - glossMissing.length}/${GLOSS_HOOKS.length}`, [...missing, ...uxIssues]);
}

// 2 体系化：v2 契约条目须含 11 项字段；注册视图须挂契约且与契约同源
if (!only || only === '体系化') {
  const contract = JSON.parse(readFileSync(CONTRACT, 'utf8'));
  const FIELDS = ['source', 'style', 'data', 'acceptance', 'owner', 'layer', 'slot', 'entry', 'failState', 'retire', 'version'];
  const owners = Object.keys(contract.owners || {});
  const layers = Object.keys(contract.layers || {});
  const gaps = contract.modules.map(m => ({
    id: m.id,
    g: FIELDS.filter(f => !m[f] || (Array.isArray(m[f]) && !m[f].length))
      .concat(owners.length && !owners.includes(m.owner) ? ['owner非法'] : [])
      .concat(layers.length && !layers.includes(m.layer) ? ['layer非法'] : []),
  })).filter(x => x.g.length);
  const schemaIssues = contract.schema === 'workbench/module-contract/v2' ? [] : [`schema=${contract.schema || '空'}`];
  const contractViews = contract.modules.filter(m => m.kind === 'view').map(m => ({
    id: m.id.replace(/^view\./, ''), title: m.title || m.name, route: m.entry || '#',
    styleSlot: m.styleSlot || 'K1', version: m.version
  }));
  const drift = [];
  if (contractViews.length !== indexEntries.length) drift.push(`契约视图 ${contractViews.length} ≠ 注册视图 ${indexEntries.length}`);
  for (const v of contractViews) {
    const entry = indexEntries.find(e => e.id === v.id);
    if (!entry || entry.route !== v.route) drift.push(`${v.id} 路由/条目与契约不一致`);
  }
  const contractSources = new Set(contract.modules.map(m => (m.source || '').replace(/^应用\//, '')));
  const unmatched = indexEntries.map(e => contractSources.has(`src/modules/${e.id}.js`) ? null : e.id).filter(Boolean);
  const lines = [
    ...schemaIssues,
    ...gaps.map(x => `${x.id} 缺 ${x.g.join('/')}`),
    ...drift,
    ...unmatched.map(x => `${x.id} 无契约条目`),
  ];
  record('体系化', gaps.length === 0 && unmatched.length === 0 && drift.length === 0 && schemaIssues.length === 0, `契约 v2 缺口 ${gaps.length} 项；视图同源偏差 ${drift.length} 项；未挂契约 ${unmatched.length} 个`, lines);
}

// 全局跨模块引用扫描（模块化与一体化共用）
const crossRefs = [];
{
  const refRe = /WB\.get\(\s*['"]([^'"]+)['"]\s*\)|WB\.registry\.get\(\s*['"]([^'"]+)['"]\s*\)|WB\.modules\.([A-Za-z0-9_]+)/g;
  for (const f of srcFiles) {
    const text = readFileSync(f, 'utf8');
    const own = moduleManifestId(text);
    text.split('\n').forEach((line, i) => {
      for (const m of line.matchAll(refRe)) {
        const target = m[1] || m[2] || m[3];
        if (target && target !== own && target !== 'index') crossRefs.push(`${rel(f)}:${i + 1} 引用 WB.${target}`);
      }
    });
  }
}

// 3 模块化（含原小型化）：一模块一 id、不跨模块引用；+ 认知预算：单文件行数上限，超限列清单
if (!only || only === '模块化') {
  const idViolations = [];
  for (const f of srcFiles) {
    const text = readFileSync(f, 'utf8');
    const registers = (text.match(/WB\.register\(/g) || []).length;
    if (registers > 1) idViolations.push(`${rel(f)} 注册了 ${registers} 个模块`);
    const own = moduleManifestId(text);
    const manifestBlock = text.match(/const\s+manifest\s*=\s*\{([\s\S]*?)\};/);
    if (own && registers === 1 && manifestBlock) {
      const manifestIds = [...manifestBlock[1].matchAll(/id:\s*'([^']+)'/g)].map(m => m[1]);
      if (manifestIds.length !== 1) idViolations.push(`${rel(f)} manifest 内 id 数=${manifestIds.length}`);
    }
  }
  const over = [];
  const debt = [];
  let max = { file: '', lines: 0 };
  for (const f of srcFiles) {
    const lines = readFileSync(f, 'utf8').split('\n').length;
    if (lines > max.lines) max = { file: rel(f), lines };
    const isApp = /[\\/]src[\\/]app\.js$/.test(f);
    const limit = isApp ? APP_BASELINE : (/[\\/]modules[\\/]/.test(f) ? MODULE_LIMIT : TOP_LIMIT);
    if (lines > limit) over.push(`${rel(f)} ${lines} 行（上限 ${limit}）`);
    else if (isApp && lines > TOP_LIMIT) debt.push(`${rel(f)} ${lines} 行，超目标 ${TOP_LIMIT}（U-40 待拆）`);
  }
  record('模块化', idViolations.length === 0 && crossRefs.length === 0 && over.length === 0,
    `多注册/多 id 违规 ${idViolations.length}；跨模块引用 ${crossRefs.length}；超限文件 ${over.length}；最大文件 ${max.file} ${max.lines} 行；欠账 ${debt.length} 条不卡闸门`,
    [...idViolations, ...crossRefs, ...over, ...debt]);
}

// 4 一体化（集成＋统一）：同一能力只留一套实现（路由 / 令牌 / 跨模块）；模块 id 命名统一；模块级样式只从令牌取色
if (!only || only === '一体化') {
  const routeHits = [];
  for (const f of srcFiles) {
    if (/router\.js$/.test(f)) continue;
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/ROUTES\s*=|idFromHash\s*[:=]|function\s+resolve\s*\(/.test(line)) routeHits.push(`${rel(f)}:${i + 1} 重复定义路由解析`);
    });
  }
  const themeText = existsSync(join(APP, 'config', 'theme.css')) ? readFileSync(join(APP, 'config', 'theme.css'), 'utf8') : '';
  const themeTokens = new Set([...themeText.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
  const tokenByFile = new Map();
  for (const f of cssFiles) {
    const text = readFileSync(f, 'utf8');
    const set = new Set();
    for (const b of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = b[1].trim();
      /* 令牌唯一源在 theme.css；只有 :root/html/body 这类全局选择器再定义才算重复，按基底/按模块的局部覆盖合法 */
      if (!/^(?::root|html|body)(?:\s*,\s*(?::root|html|body))*$/.test(sel)) continue;
      for (const m of b[2].matchAll(/(--[\w-]+)\s*:/g)) if (themeTokens.has(m[1])) set.add(m[1]);
    }
    if (set.size) tokenByFile.set(rel(f), set);
  }
  const tokenHits = [...tokenByFile].map(([file, set]) => `${file} 重定义令牌 ${[...set].join(', ')}`);
  const idBad = indexEntries.filter(e => !/^[a-z][a-z0-9]*$/.test(e.id))
    .map(e => `${e.id} 不符合 小写字母+数字 命名`);
  const moduleHex = [];
  const legacyHex = [];
  const hexRe = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g;
  for (const f of cssFiles) {
    /* 令牌定义处（--x: #hex）是唯一源，不算裸用；只数规则里直接写的色值 */
    const text = readFileSync(f, 'utf8').replace(/--[\w-]+\s*:\s*#[0-9a-fA-F]{3,8}/g, '--tok: DEF');
    const n = (text.match(hexRe) || []).length;
    if (n === 0) continue;
    if (/^module-/.test(f.split(/[\\/]/).pop())) moduleHex.push(`${rel(f)} 裸 hex ${n} 处`);
    else legacyHex.push(`${rel(f)} 裸 hex ${n} 处（全局基底遗留，另列）`);
  }
  const hits = [...routeHits, ...tokenHits, ...crossRefs, ...idBad, ...moduleHex];
  record('一体化', hits.length === 0,
    `重复实现 ${routeHits.length + tokenByFile.size + crossRefs.length}（路由 ${routeHits.length} / 令牌 ${tokenByFile.size} 文件 / 跨模块 ${crossRefs.length}）；id 违规 ${idBad.length}；模块级裸 hex ${moduleHex.length}`,
    [...hits, ...legacyHex]);
}

// 5 工程化（含原代码优先/可执行单一源）：版本同源、DAG/闸门脚本、模块归属；状态文档版本同源；check-numbers 入闸门；五项清单与 5 个 Skill 已登记、旧 3 个已退场
if (!only || only === '工程化') {
  const version = readFileSync(join(APP, 'VERSION'), 'utf8').trim();
  const wb = JSON.parse(readFileSync(join(APP, 'config', 'workbench.json'), 'utf8'));
  const idxVer = (html.match(/window\.APP_VERSION="([^"]+)"/) || [])[1] || '';
  let statusVer = '';
  try { statusVer = JSON.parse(readFileSync(join(APP, 'status.json'), 'utf8')).version || ''; } catch (e) { statusVer = ''; }
  const verIssues = [];
  if (!version) verIssues.push('VERSION 为空');
  if (version && !/^\d+\.\d+\.\d+-M\d+D\d+$/.test(version)) verIssues.push(`VERSION 格式须为 主.次.修订-M里程碑：${version}`);
  if ((wb.product || {}).version !== version) verIssues.push(`workbench.json ${(wb.product || {}).version || '空'} ≠ VERSION ${version}`);
  if (idxVer !== version) verIssues.push(`index.html ${idxVer || '空'} ≠ VERSION ${version}`);
  if (statusVer !== version) verIssues.push(`status.json ${statusVer || '空'} ≠ VERSION ${version}`);
  const scriptIssues = [];
  const checkCmd = (label, cmdText) => {
    const files = [...String(cmdText || '').matchAll(/(?:[\w.-]+[\\/])*scripts[\\/][A-Za-z0-9_.-]+\.(?:mjs|js|ps1|py)/g)].map(m => m[0].replace(/\\/g, '/'));
    if (!files.length) scriptIssues.push(`${label} 未绑定脚本`);
    files.forEach(s => { if (!existsSync(join(APP, s))) scriptIssues.push(`${label} 缺 ${s}`); });
  };
  const dag = JSON.parse(readFileSync(join(APP, 'contracts', 'build-dag.json'), 'utf8'));
  const nodes = dag.nodes || [];
  if (!nodes.length) scriptIssues.push('build-dag 无节点');
  nodes.forEach(n => checkCmd(`build:${n.id}`, (n.cmd || []).join(' ')));
  const gates = JSON.parse(readFileSync(join(APP, 'contracts', 'gate-catalog.json'), 'utf8')).gates || [];
  if (!gates.length) scriptIssues.push('gate-catalog 无闸门');
  gates.forEach(g => checkCmd(`gate:${g.id}`, g.cmd || ''));
  const gateFiles = gates.map(g => ((String(g.cmd || '').match(/[A-Za-z0-9_.-]+\.(?:mjs|js|ps1|py)/g) || []).pop() || '')).filter(Boolean);
  const checkAllText = readFileSync(join(APP, 'scripts', 'check-all.ps1'), 'utf8');
  const checkAllFiles = new Set([...checkAllText.matchAll(/scripts[\\/]([A-Za-z0-9_.-]+\.(?:mjs|js|ps1|py))/g)].map(m => m[1]));
  const onlyInCheckAll = [...checkAllFiles].filter(f => !gateFiles.includes(f));
  const onlyInCatalog = gateFiles.filter(f => !checkAllFiles.has(f));
  if (onlyInCheckAll.length) scriptIssues.push(`check-all 有但 gate-catalog 未登记：${onlyInCheckAll.join('、')}`);
  if (onlyInCatalog.length) scriptIssues.push(`gate-catalog 有但 check-all 未执行：${onlyInCatalog.join('、')}`);
  const own = JSON.parse(readFileSync(join(APP, 'contracts', 'module-ownership.json'), 'utf8'));
  const owned = new Set([...(own.shared || []), ...((own.packages || []).flatMap(p => p.files || []))]);
  const moduleDir = join(APP, 'src', 'modules');
  const moduleFiles = existsSync(moduleDir) ? readdirSync(moduleDir).filter(n => n.endsWith('.js')).map(n => `src/modules/${n}`) : [];
  const unowned = moduleFiles.filter(f => !owned.has(f));
  const ROOT = resolve(APP, '..', '..');
  const readMaybe = p => existsSync(p) ? readFileSync(p, 'utf8') : '';
  const codeIssues = [];
  let cardVer = '';
  try { cardVer = JSON.parse(readMaybe(join(ROOT, '本地AGENTS', '接手卡.json')) || '{}').meta?.version || ''; } catch (e) { cardVer = ''; }
  if (cardVer !== version) codeIssues.push(`接手卡.json ${cardVer || '空'} ≠ VERSION ${version}`);
  const mustHave = [
    ['本地AGENTS/现在.md', join(ROOT, '本地AGENTS', '现在.md')],
    ['本地AGENTS/工程现状.md', join(ROOT, '本地AGENTS', '工程现状.md')],
    ['学业工作台/规划/治理索引.md', join(ROOT, '学业工作台', '规划', '治理索引.md')],
    ['本地AGENTS/上下文入口.md', join(ROOT, '本地AGENTS', '上下文入口.md')],
    ['本地AGENTS/重启包.md', join(ROOT, '本地AGENTS', '重启包.md')]
  ];
  mustHave.forEach(([label, p]) => { if (!readMaybe(p).includes(version)) codeIssues.push(`${label} 未包含当前版本 ${version}`); });
  const restartVer = (readMaybe(join(ROOT, '本地AGENTS', '重启包.md')).match(/"ver"\s*:\s*"([^"]+)"/) || [])[1] || '';
  if (restartVer !== version) codeIssues.push(`重启包.json ver ${restartVer || '空'} ≠ VERSION ${version}`);
  const logText = readMaybe(join(ROOT, '学业工作台', '更新日志.md'));
  const latestLog = (logText.match(/^##\s+.*?(\d+\.\d+\.\d+-M5D\d+)/m) || [])[1] || '';
  if (latestLog !== version) codeIssues.push(`更新日志最新条 ${latestLog || '空'} ≠ VERSION ${version}`);
  const listText = readMaybe(join(APP, 'docs', '五项原则执行清单.md'));
  if (!listText.includes('工程化')) codeIssues.push('五项原则执行清单缺少「工程化」');
  if (!listText.includes('可执行单一源')) codeIssues.push('五项原则执行清单未写明工程化含可执行单一源');
  const contractDoc = JSON.parse(readFileSync(join(APP, 'contracts', 'module-contract.json'), 'utf8'));
  if (contractDoc.version !== version) codeIssues.push(`module-contract.json 版本 ${contractDoc.version || '空'} ≠ VERSION ${version}`);
  const desktopPkgPath = join(APP, 'desktop', 'package.json');
  if (existsSync(desktopPkgPath)) {
    const semver = version.split('-')[0];
    const dp = JSON.parse(readMaybe(desktopPkgPath) || '{}');
    if (dp.version !== semver) codeIssues.push(`desktop/package.json ${dp.version || '空'} ≠ VERSION 语义版本 ${semver}`);
    const dl = JSON.parse(readMaybe(join(APP, 'desktop', 'package-lock.json')) || '{}');
    if (dl.version !== semver || (dl.packages && dl.packages[''] && dl.packages[''].version !== semver)) codeIssues.push('desktop/package-lock.json 版本未对齐 VERSION 语义版本');
    const extra = Array.isArray(dp.build && dp.build.extraResources) ? dp.build.extraResources : [];
    if (!extra.some(x => x && x.from === 'build/web-runtime' && x.to === 'web')) codeIssues.push('desktop/package.json 未把 build/web-runtime 作为 extraResources 打进 resources/web');
    const mainJs = readMaybe(join(APP, 'desktop', 'main.js'));
    if (!mainJs.includes('process.resourcesPath') || !mainJs.includes("path.join(process.resourcesPath, 'web')")) codeIssues.push('desktop/main.js 未优先加载安装包内置 resources/web');
    const desktopBuild = readMaybe(join(APP, 'scripts', 'build-desktop.ps1'));
    if (!desktopBuild.includes('web-runtime') || !desktopBuild.includes('resources\\web')) codeIssues.push('build-desktop.ps1 未把网页版内容打入安装包并校验 resources/web');
  }
  const skillDoc = JSON.parse(readMaybe(join(APP, 'config', 'skills.json')) || '{}');
  const gateAllSkill = (skillDoc.skills || []).find(s => s.id === 'gate.all');
  if (!gateAllSkill || !(Number(gateAllSkill.timeoutMs) >= 900000)) codeIssues.push('gate.all 的 timeoutMs 需 ≥900000，避免全量闸门被工作流 300s 默认超时误杀');
  const renderScript = readMaybe(join(APP, 'scripts', 'check-render.mjs'));
  if (!renderScript.includes('--edge-skip-compat-layer-relaunch')) codeIssues.push('check-render.mjs 需传 --edge-skip-compat-layer-relaunch，避免 Edge 重启动吞掉 --dump-dom 输出');
  if (!renderScript.includes('RENDER_CONCURRENCY') || !renderScript.includes('renderWorker')) codeIssues.push('check-render.mjs 需保留有限并发 worker，避免 36 条路径串行拖慢全量闸门');
  if (!readMaybe(join(APP, 'scripts', 'check-paths.mjs')).includes('desktop[\\\\/]build')) codeIssues.push('check-paths.mjs 需跳过 desktop/build 生成物，避免打包副本被当成源');
  const toolSiteDir = join(ROOT, '学业工作台', '工具链', '巧传成范', 'site');
  const toolIndex = readMaybe(join(toolSiteDir, 'index.html'));
  const toolLazy = readMaybe(join(toolSiteDir, 'lazy-tools.js'));
  if (!toolLazy.includes('MOJU_LAZY') || !toolIndex.includes('lazy-tools.js')) codeIssues.push('巧传成范站点需保留 lazy-tools.js 按需加载器（U-99）');
  if (/<script\s+src="(?:moju-english-data|moju-vocab-cards|moju-solver-data)\.js/.test(toolIndex) || /<script\s+src="modules\/(?:words|solve|chem)\.js/.test(toolIndex)) codeIssues.push('巧传成范首屏不得同步加载词句镜/解题台大数据脚本');
  const toolPanelDir = join(toolSiteDir, 'panels');
  const toolPanelFiles = existsSync(toolPanelDir) ? readdirSync(toolPanelDir).filter((n) => /^panel-[a-z]+\.js$/.test(n)) : [];
  if (toolPanelFiles.length !== 18) codeIssues.push('巧传成范 18 个面板 DOM 片段需落在 site/panels/panel-*.js（U-99）');
  if ((toolIndex.match(/<section class="panel/g) || []).length) codeIssues.push('巧传成范 index.html 不得保留内联 panel DOM（U-99 已拆片段）');
  const toolA11y = readMaybe(join(toolSiteDir, 'a11y-tabs.js'));
  if (!toolA11y.includes('ArrowRight') || !toolA11y.includes('ArrowLeft') || !toolA11y.includes('aria-controls') || !toolA11y.includes('aria-labelledby') || !toolA11y.includes('Home') || !toolA11y.includes('End')) codeIssues.push('巧传成范需保留 a11y-tabs.js 标签页方向键/Home/End 与 ARIA 关联');
  if (!/groups\.js"><\/script>\s*<script\s+src="a11y-tabs\.js"><\/script>/.test(toolIndex)) codeIssues.push('巧传成范 index.html 需在 groups.js 之后引入 a11y-tabs.js');
  const archDocPath = join(APP, 'docs', '架构总纲.md');
  if (!existsSync(archDocPath) || !readMaybe(archDocPath).includes('module-contract.json')) codeIssues.push('docs/架构总纲.md 缺失或未引用 module-contract.json');
  if (!readMaybe(join(APP, 'docs', 'INDEX.md')).includes('架构总纲.md')) codeIssues.push('docs/INDEX.md 未登记架构总纲.md');
  for (const k of ['principle-practicality', 'principle-systematic', 'principle-modularity', 'principle-integration', 'principle-engineering']) {
    if (!existsSync(join(ROOT, '本地AGENTS', '.skills', k, 'SKILL.md'))) codeIssues.push(`缺少 ${k} Skill`);
  }
  for (const old of ['principle-codeification', 'principle-minimalism', 'principle-unification']) {
    if (existsSync(join(ROOT, '本地AGENTS', '.skills', old, 'SKILL.md'))) codeIssues.push(`${old} 应已合并退场，不得保留双源`);
  }
  if (!gates.some(g => /check-numbers\.mjs/.test(g.cmd || ''))) codeIssues.push('gate-catalog 未登记 check-numbers.mjs');
  ['build-all.ps1', 'check-all.ps1', 'check-numbers.mjs', 'check-generated.mjs'].forEach(n => {
    if (!existsSync(join(APP, 'scripts', n))) codeIssues.push(`缺脚本 scripts/${n}`);
  });
  let libFive = [];
  try { libFive = JSON.parse(readFileSync(join(APP, '..', 'content', 'face', 'engineering-library.json'), 'utf8')).fivePrinciples || []; } catch (e) { libFive = []; }
  if (!Array.isArray(libFive) || libFive.length !== 5) codeIssues.push('engineering-library.fivePrinciples 必须正好 5 条');
  const archText = readFileSync(join(SRC, 'build-arch.js'), 'utf8');
  const buildText = readFileSync(join(SRC, 'modules', 'build.js'), 'utf8');
  if (!archText.includes('fivePrinciplesPanel') || !archText.includes('data-build-principles') || !buildText.includes('data-build-principles')) codeIssues.push('法依程式缺少五项原则页面面板');
  let sitesDoc = {};
  try { sitesDoc = JSON.parse(readFileSync(join(APP, 'contracts', 'sites.json'), 'utf8')); } catch (e) { sitesDoc = {}; }
  if (!Array.isArray(sitesDoc.changelog) || !sitesDoc.changelog.length || sitesDoc.changelog[0].version !== version) codeIssues.push('sites.json changelog 最新条未对齐当前版本');
  const engLines = [...verIssues, ...scriptIssues, ...unowned.map(f => `模块未登记归属 ${f}`), ...codeIssues];
  record('工程化', engLines.length === 0,
    `版本同源 ${verIssues.length === 0 ? '是' : '否'}；构建节点 ${nodes.length} / 闸门 ${gates.length} 脚本有效；未登记模块 ${unowned.length}；状态文档版本同源 ${codeIssues.filter(x => /≠|未包含/.test(x)).length === 0 ? '是' : '否'}；check-numbers 入闸门 ${gates.some(g => /check-numbers\.mjs/.test(g.cmd || '')) ? '是' : '否'}`, engLines);
}

let principleFail = 0;
for (const r of five) {
  const head = `${r.pass ? 'PASS' : 'FAIL'} [${r.name}] ${r.count}`;
  console.log(r.lines.length ? head + '；' : head);
  r.lines.forEach(l => console.log('    - ' + l));
  if (!r.pass) principleFail++;
}
console.log(`五项原则：${five.length - principleFail}/${five.length} PASS`);
if (m1m4Fail > 0 || principleFail > 0) process.exit(1);
