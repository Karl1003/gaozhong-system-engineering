#!/usr/bin/env node
/* check-modules.mjs · M1/M2/M3/M4 模块化最小门禁（无依赖） */
import { existsSync, readFileSync } from 'node:fs';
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
  practiceRun: join(APP, 'src', 'modules', 'practice-run.js'),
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
const read = p => existsSync(p) ? readFileSync(p, 'utf8') : null;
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
const practiceRun = read(files.practiceRun);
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
ok(status.includes("data: ['manifest', 'contentDebt', 'quizCount']"), 'status declared ctx data');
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
ok(practiceRun.includes('WB.practiceRun') && practiceRun.includes('create(env)'), 'practice-run API');
ok(practiceRun.includes('function startPractice(') && practiceRun.includes('function finishPractice('), 'practice-run runtime');
ok(!practiceRun.includes('document.'), 'practice-run no direct document access');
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
ok(router.includes("board: 'board'"), 'router board route');
ok(app.includes('board: boardModuleCtx()') && app.includes('tools: {') && app.includes('build: {'), 'app board/tools/build ctx');
ok(app.includes('practiceRun = WB.practiceRun.create(') && app.includes('state.quiz = practiceRun.load()'), 'app practice-run bridge');
ok(app.includes('practice: {') && app.includes('state: state.quiz') && app.includes('stats: practiceStats()'), 'app practice ctx');
ok(app.includes('methods: DATA.methods.methods') && app.includes("action === 'open-method'") && app.includes('openMethod(payload.id)'), 'app methods emit bridge');
ok(!app.includes('function viewToday('), 'app.js viewToday removed');
ok((app.match(/\n/g) || []).length + 1 <= 2400, 'app.js line count <= 2400');
ok((today.match(/\n/g) || []).length + 1 < 800, 'today line count < 800');
ok(style.includes("el.getAttribute('data-wb-slot')") && style.includes('DEFAULTS[slot]'), 'style-lib slot resolution');

const expectedOrder = ['src/data.js', 'src/registry.js', 'src/router.js', 'src/modules/today.js', 'src/modules/status.js', 'src/modules/methods.js', 'src/modules/practice.js', 'src/modules/practice-run.js', 'src/modules/board.js', 'src/modules/toolbox.js', 'src/modules/build.js', 'src/modules/knowledge.js', 'src/modules/card.js', 'src/modules/periodic.js', 'src/modules.index.js', 'src/app.js'];
const positions = expectedOrder.map(x => html.indexOf(x));
ok(positions.every(p => p >= 0), 'index module script order');
ok(positions.every((p, i) => i === 0 || p > positions[i - 1]), 'index script order ascending');

if (errors.length) {
  console.error('FAIL');
  errors.forEach(e => console.error(`FAIL ${e}`));
  process.exit(1);
}
console.log('check-modules：M1/M2/M3/M4 module contract PASS');
