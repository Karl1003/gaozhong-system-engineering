#!/usr/bin/env node
/* check-modules.mjs · M1/M2/M3/M4 模块化最小门禁 + 八项原则机检（无依赖） */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = resolve(fileURLToPath(new URL('..', import.meta.url)));
const files = {
  registry: join(APP, 'src', 'registry.js'),
  router: join(APP, 'src', 'router.js'),
  index: join(APP, 'src', 'modules.index.js'),
  today: join(APP, 'src', 'modules', 'today.js'),
  status: join(APP, 'src', 'modules', 'status.js'),
  methods: join(APP, 'src', 'modules', 'methods.js'),
  practice: join(APP, 'src', 'modules', 'practice.js'),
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
const today = read(files.today);
const status = read(files.status);
const methods = read(files.methods);
const practice = read(files.practice);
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
ok(index.includes("id: 'today'") && index.includes("styleSlot: 'K1'"), 'modules.index today/K1');
ok(index.includes("id: 'status'") && index.includes("styleSlot: 'K2'"), 'modules.index status/K2');
ok(today.includes("id: 'today'") && today.includes("styleSlot: 'K1'"), 'today manifest');
ok(today.includes('function mount(') && today.includes('function unmount('), 'today lifecycle');
ok(today.includes("root.dataset.wbModule") && today.includes("root.dataset.wbSlot"), 'today root contract');
ok(!today.includes('document.'), 'today no direct document access');
ok(status.includes("id: 'status'") && status.includes("route: '#status'") && status.includes("styleSlot: 'K2'"), 'status manifest');
ok(status.includes('function mount(') && status.includes('function unmount('), 'status lifecycle');
ok(status.includes("root.dataset.wbModule") && status.includes("root.dataset.wbSlot"), 'status root contract');
ok(!status.includes('document.'), 'status no direct document access');
ok(status.includes("data: ['manifest', 'contentDebt']"), 'status declared ctx data');
ok(index.includes("id: 'methods'") && index.includes("styleSlot: 'K1'"), 'modules.index methods/K1');
ok(methods.includes("id: 'methods'") && methods.includes("route: '#methods'") && methods.includes("styleSlot: 'K1'"), 'methods manifest');
ok(methods.includes('function mount(') && methods.includes('function unmount('), 'methods lifecycle');
ok(methods.includes("root.dataset.wbModule") && methods.includes("root.dataset.wbSlot"), 'methods root contract');
ok(!methods.includes('document.'), 'methods no direct document access');
ok(methods.includes("data: ['methods']"), 'methods declared ctx data');
ok(index.includes("id: 'practice'") && index.includes("styleSlot: 'K1'"), 'modules.index practice/K1');
ok(practice.includes("id: 'practice'") && practice.includes("route: '#practice'") && practice.includes("styleSlot: 'K1'"), 'practice manifest');
ok(practice.includes('function mount(') && practice.includes('function unmount('), 'practice lifecycle');
ok(practice.includes("root.dataset.wbModule") && practice.includes("root.dataset.wbSlot"), 'practice root contract');
ok(!practice.includes('document.'), 'practice no direct document access');
ok(practice.includes("data: ['practice']"), 'practice declared ctx data');
ok(practice.includes('真实题库') && practice.includes('WB_QUIZ_INDEX') && !practice.includes('quarantine/quiz'), 'practice authentic bank');
ok(index.includes("id: 'board'") && index.includes("styleSlot: 'K1'"), 'modules.index board/K1');
ok(board.includes("id: 'board'") && board.includes("route: '#board'") && board.includes("styleSlot: 'K1'"), 'board manifest');
ok(board.includes('function mount(') && board.includes('function unmount('), 'board lifecycle');
ok(board.includes('root.dataset.wbModule') && board.includes('root.dataset.wbSlot'), 'board root contract');
ok(!board.includes('document.'), 'board no direct document access');
ok(board.includes("data: ['board']"), 'board declared ctx data');
ok(index.includes("id: 'toolbox'") && index.includes("styleSlot: 'K2'"), 'modules.index toolbox/K2');
ok(toolbox.includes("id: 'toolbox'") && toolbox.includes("route: '#toolbox'") && toolbox.includes("styleSlot: 'K2'"), 'toolbox manifest');
ok(toolbox.includes('function mount(') && toolbox.includes('function unmount('), 'toolbox lifecycle');
ok(toolbox.includes('root.dataset.wbModule') && toolbox.includes('root.dataset.wbSlot'), 'toolbox root contract');
ok(!toolbox.includes('document.'), 'toolbox no direct document access');
ok(toolbox.includes("data: ['tools']"), 'toolbox declared ctx data');
ok(index.includes("id: 'build'") && index.includes("styleSlot: 'K2'"), 'modules.index build/K2');
ok(build.includes("id: 'build'") && build.includes("route: '#build'") && build.includes("styleSlot: 'K2'"), 'build manifest');
ok(build.includes('function mount(') && build.includes('function unmount('), 'build lifecycle');
ok(build.includes('root.dataset.wbModule') && build.includes('root.dataset.wbSlot'), 'build root contract');
ok(!build.includes('document.'), 'build no direct document access');
ok(build.includes("data: ['build']"), 'build declared ctx data');
ok(index.includes("id: 'knowledge'") && index.includes("styleSlot: 'K1'"), 'modules.index knowledge/K1');
ok(knowledge.includes("id: 'knowledge'") && knowledge.includes("route: '#knowledge'") && knowledge.includes("styleSlot: 'K1'"), 'knowledge manifest');
ok(knowledge.includes('function mount(') && knowledge.includes('function unmount('), 'knowledge lifecycle');
ok(knowledge.includes("root.dataset.wbModule") && knowledge.includes("root.dataset.wbSlot"), 'knowledge root contract');
ok(!knowledge.includes('document.'), 'knowledge no direct document access');
ok(knowledge.includes("data: ['knowledge']"), 'knowledge declared ctx data');
ok(index.includes("id: 'card'") && index.includes("styleSlot: 'K1'"), 'modules.index card/K1');
ok(card.includes("id: 'card'") && card.includes("route: '#card'") && card.includes("styleSlot: 'K1'"), 'card manifest');
ok(card.includes('function mount(') && card.includes('function unmount('), 'card lifecycle');
ok(card.includes("root.dataset.wbModule") && card.includes("root.dataset.wbSlot"), 'card root contract');
ok(!card.includes('document.'), 'card no direct document access');
ok(card.includes("data: ['card']"), 'card declared ctx data');
ok(index.includes("id: 'periodic'") && index.includes("styleSlot: 'K1'"), 'modules.index periodic/K1');
ok(periodic.includes("id: 'periodic'") && periodic.includes("route: '#periodic'") && periodic.includes("styleSlot: 'K1'"), 'periodic manifest');
ok(periodic.includes('function mount(') && periodic.includes('function unmount('), 'periodic lifecycle');
ok(periodic.includes("root.dataset.wbModule") && periodic.includes("root.dataset.wbSlot"), 'periodic root contract');
ok(!periodic.includes('document.'), 'periodic no direct document access');
ok(periodic.includes("data: ['periodic']"), 'periodic declared ctx data');
ok(/VIEWS\s*=\s*\[[^\]]*'board'/.test(router), 'router board route');
ok(app.includes('board: boardModuleCtx()') && app.includes('tools: {') && app.includes('build: {'), 'app board/tools/build ctx');
ok(!app.includes('practiceRun') && !app.includes('quizLoader') && !app.includes('state.quiz'), 'app no quiz runtime');
ok(app.includes("practice: { status: 'authentic', quiz: DATA.quiz }"), 'app practice authentic ctx');
ok(app.includes('methods: DATA.methods.methods') && app.includes("action === 'open-method'") && app.includes('openMethod(payload.id)'), 'app methods emit bridge');
for (const id of [...index.matchAll(/\{\s*id:\s*'([^']+)'/g)].map(m => m[1])) {
  const legacy = 'function view' + id[0].toUpperCase() + id.slice(1) + '(';
  ok(!app.includes(legacy), `app.js 不得保留已注册视图旧实现 view${id[0].toUpperCase()}${id.slice(1)}`);
}
ok((app.match(/\n/g) || []).length + 1 <= APP_BASELINE, `app.js 不增长（基线 ${APP_BASELINE} 行）`);
ok((today.match(/\n/g) || []).length + 1 < 800, 'today line count < 800');
ok(style.includes("el.getAttribute('data-wb-slot')") && style.includes('DEFAULTS[slot]'), 'style-lib slot resolution');

const expectedOrder = ['src/data.js', 'src/registry.js', 'src/router.js', 'src/modules/today.js', 'src/modules/progress.js', 'src/modules/status.js', 'src/modules/methods.js', 'src/modules/practice.js', 'src/modules/board.js', 'src/modules/toolbox.js', 'src/modules/build.js', 'src/modules/knowledge.js', 'src/modules/card.js', 'src/modules/periodic.js', 'src/modules.index.js', 'src/app.js'];
const positions = expectedOrder.map(x => html.indexOf(x));
ok(positions.every(p => p >= 0), 'index module script order');
ok(positions.every((p, i) => i === 0 || p > positions[i - 1]), 'index script order ascending');

const m1m4Fail = errors.length;
if (m1m4Fail) {
  errors.forEach(e => console.error(`FAIL ${e}`));
} else {
  console.log('check-modules：M1/M2/M3/M4 module contract PASS');
}

// ---------- 八项原则机检 ----------
// 阈值理由：
//  模块文件 ≤ 800 行——一个模块只回答一个主问题，沿用 M1-M4 today<800 口径；
//  顶层业务文件 ≤ 1500 行——认知负荷上限；src/data.js 为 build-data.mjs 生成物，不参与行数考核；
//  模块级样式（module-*.css）裸 hex 必须为 0——令牌唯一源在 config/theme.css；全局基底遗留双源另列 WARN；
//  模块 id 命名：小写字母开头，仅小写字母/数字，无下划线、无连字符。
const argv = process.argv.slice(2);
const only = (argv.find(a => a.startsWith('--only=')) || '').slice(7) || null;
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

// 注册表清单（modules.index.js 为唯一视图清单；每个 id 须在对应模块文件内 WB.register）
const indexEntries = [...index.matchAll(/\{\s*id:\s*'([^']+)',\s*title:[^,]+,\s*route:\s*'([^']+)'/g)]
  .map(m => ({ id: m[1], route: m[2] }));

function moduleManifestId(text) {
  const m = text.match(/const\s+manifest\s*=\s*\{([\s\S]*?)\};/);
  if (!m) return null;
  const id = m[1].match(/id:\s*'([^']+)'/);
  return id ? id[1] : null;
}

const six = [];
function record(name, pass, count, lines) { six.push({ name, pass, count, lines }); }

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
  const uxPass = UX_HOOKS.length - uxMissing.length;
  record('实用性', missing.length === 0 && uxIssues.length === 0, `注册视图 ${indexEntries.length} / 有入口 ${indexEntries.length - missing.length}；板块页体验契约 ${uxPass}/${UX_HOOKS.length}；术语便签契约 ${GLOSS_HOOKS.length - glossMissing.length}/${GLOSS_HOOKS.length}`, [...missing, ...uxIssues]);
}

// 2 体系化：契约条目须含 source/style/data/acceptance 四字段；注册视图须挂契约
if (!only || only === '体系化') {
  const contract = JSON.parse(readFileSync(CONTRACT, 'utf8'));
  const FIELDS = ['source', 'style', 'data', 'acceptance'];
  const gaps = contract.modules.map(m => ({
    id: m.id,
    g: FIELDS.filter(f => !m[f] || (Array.isArray(m[f]) && !m[f].length)),
  })).filter(x => x.g.length);
  const contractSources = new Set(contract.modules.map(m => (m.source || '').replace(/^应用\//, '')));
  const unmatched = indexEntries.map(e => contractSources.has(`src/modules/${e.id}.js`) ? null : e.id).filter(Boolean);
  const lines = [
    ...gaps.map(x => `${x.id} 缺 ${x.g.join('/')}`),
    ...unmatched.map(x => `${x.id} 无契约条目`),
  ];
  record('体系化', gaps.length === 0 && unmatched.length === 0, `契约缺口 ${gaps.length} 项；未挂契约 ${unmatched.length} 个`, lines);
}

// 3 模块化：一个模块文件只注册一个 id；不读写别的模块内部状态
const crossRefs = [];
if (!only || only === '模块化') {
  const idViolations = [];
  const refRe = /WB\.get\(\s*['"]([^'"]+)['"]\s*\)|WB\.registry\.get\(\s*['"]([^'"]+)['"]\s*\)|WB\.modules\.([A-Za-z0-9_]+)/g;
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
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      for (const m of line.matchAll(refRe)) {
        const target = m[1] || m[2] || m[3];
        if (target && target !== own && target !== 'index') crossRefs.push(`${rel(f)}:${i + 1} 引用 WB.${target}`);
      }
    });
  }
  record('模块化', idViolations.length === 0 && crossRefs.length === 0,
    `多注册/多 id 违规 ${idViolations.length}；跨模块引用 ${crossRefs.length}`, [...idViolations, ...crossRefs]);
}

// 4 小型化：单文件行数上限，超限列清单
if (!only || only === '小型化') {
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
  record('小型化', over.length === 0, `超限文件 ${over.length}；最大文件 ${max.file} ${max.lines} 行；欠账 ${debt.length} 条不卡闸门`, [...over, ...debt]);
}

// 5 集成化：同一能力只留一套实现（路由表 / 主题令牌 / 跨模块全局状态）
if (!only || only === '集成化') {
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
  const hits = [...routeHits, ...tokenHits, ...crossRefs];
  record('集成化', hits.length === 0, `重复实现命中 ${hits.length}（路由 ${routeHits.length} / 令牌 ${tokenByFile.size} 文件 / 跨模块 ${crossRefs.length}）`, hits);
}

// 6 统一性：模块 id 命名规则；模块级样式只从令牌取色
if (!only || only === '统一性') {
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
  record('统一性', idBad.length === 0 && moduleHex.length === 0,
    `id 违规 ${idBad.length}；模块级裸 hex ${moduleHex.length}`, [...idBad, ...moduleHex, ...legacyHex]);
}

// 7 工程化：版本四处同源；构建 DAG 与闸门目录脚本可定位；模块归属登记完整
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
  const own = JSON.parse(readFileSync(join(APP, 'contracts', 'module-ownership.json'), 'utf8'));
  const owned = new Set([...(own.shared || []), ...((own.packages || []).flatMap(p => p.files || []))]);
  const moduleDir = join(APP, 'src', 'modules');
  const moduleFiles = existsSync(moduleDir) ? readdirSync(moduleDir).filter(n => n.endsWith('.js')).map(n => `src/modules/${n}`) : [];
  const unowned = moduleFiles.filter(f => !owned.has(f));
  const engLines = [...verIssues, ...scriptIssues, ...unowned.map(f => `模块未登记归属 ${f}`)];
  record('工程化', verIssues.length === 0 && scriptIssues.length === 0 && unowned.length === 0,
    `版本同源 ${verIssues.length === 0 ? '是' : '否'}；构建节点 ${nodes.length} / 闸门 ${gates.length} 脚本有效；未登记模块 ${unowned.length}`, engLines);
}

// 8 代码优先：当前状态文档版本同源；check-numbers 入闸门；原则清单与新 Skill 已登记
if (!only || only === '代码优先') {
  const ROOT = resolve(APP, '..', '..');
  const version = readFileSync(join(APP, 'VERSION'), 'utf8').trim();
  const issues = [];
  const readMaybe = p => existsSync(p) ? readFileSync(p, 'utf8') : '';
  let cardVer = '';
  try { cardVer = JSON.parse(readMaybe(join(ROOT, '本地AGENTS', '接手卡.json')) || '{}').meta?.version || ''; } catch (e) { cardVer = ''; }
  if (cardVer !== version) issues.push(`接手卡.json ${cardVer || '空'} ≠ VERSION ${version}`);
  const mustHave = [
    ['本地AGENTS/现在.md', join(ROOT, '本地AGENTS', '现在.md')],
    ['本地AGENTS/工程现状.md', join(ROOT, '本地AGENTS', '工程现状.md')],
    ['学业工作台/规划/治理索引.md', join(ROOT, '学业工作台', '规划', '治理索引.md')],
    ['本地AGENTS/上下文入口.md', join(ROOT, '本地AGENTS', '上下文入口.md')],
    ['本地AGENTS/重启包.md', join(ROOT, '本地AGENTS', '重启包.md')]
  ];
  mustHave.forEach(([label, p]) => { if (!readMaybe(p).includes(version)) issues.push(`${label} 未包含当前版本 ${version}`); });
  const restartVer = (readMaybe(join(ROOT, '本地AGENTS', '重启包.md')).match(/"ver"\s*:\s*"([^"]+)"/) || [])[1] || '';
  if (restartVer !== version) issues.push(`重启包.json ver ${restartVer || '空'} ≠ VERSION ${version}`);
  const logText = readMaybe(join(ROOT, '学业工作台', '更新日志.md'));
  const latestLog = (logText.match(/^##\s+.*?(\d+\.\d+\.\d+-M5D\d+)/m) || [])[1] || '';
  if (latestLog !== version) issues.push(`更新日志最新条 ${latestLog || '空'} ≠ VERSION ${version}`);
  const listText = readMaybe(join(APP, 'docs', '八项原则执行清单.md'));
  if (!listText.includes('代码优先')) issues.push('八项原则执行清单缺少「代码优先」');
  if (!existsSync(join(ROOT, '本地AGENTS', '.skills', 'principle-codeification', 'SKILL.md'))) issues.push('缺少 principle-codeification Skill');
  const gates = JSON.parse(readFileSync(join(APP, 'contracts', 'gate-catalog.json'), 'utf8')).gates || [];
  if (!gates.some(g => /check-numbers\.mjs/.test(g.cmd || ''))) issues.push('gate-catalog 未登记 check-numbers.mjs');
  ['build-all.ps1', 'check-all.ps1', 'check-numbers.mjs', 'check-generated.mjs'].forEach(n => {
    if (!existsSync(join(APP, 'scripts', n))) issues.push(`缺脚本 scripts/${n}`);
  });
  record('代码优先', issues.length === 0,
    `状态文档版本同源 ${issues.filter(x => /≠|未包含/.test(x)).length === 0 ? '是' : '否'}；check-numbers 入闸门 ${gates.some(g => /check-numbers\.mjs/.test(g.cmd || '')) ? '是' : '否'}；原则清单与 Skill 已登记`, issues);
}

let eightFail = 0;
for (const r of six) {
  const head = `${r.pass ? 'PASS' : 'FAIL'} [${r.name}] ${r.count}`;
  console.log(r.lines.length ? head + '；' : head);
  r.lines.forEach(l => console.log('    - ' + l));
  if (!r.pass) eightFail++;
}
console.log(`八项原则：${six.length - eightFail}/${six.length} PASS`);
if (m1m4Fail > 0 || eightFail > 0) process.exit(1);
