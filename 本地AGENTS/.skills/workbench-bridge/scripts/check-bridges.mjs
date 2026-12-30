import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const app = resolve(root, '学业工作台/应用');
const tool = resolve(root, '学业工作台/工具链/巧传成范/site');
const read = (base, p) => readFileSync(resolve(base, p), 'utf8');

let pass = 0;
let fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name}${detail ? ' · ' + detail : ''}`); }
}

const dataSource = read(app, 'src/data.js');
const context = { window: {} };
vm.createContext(context);
vm.runInContext(dataSource + ';globalThis.__D=DATA;', context);
const boards = context.__D.boards.boards;
const ids = new Set(boards.map((b) => b.id));
check('板块唯一 id', ids.size === boards.length && boards.length > 0, `${boards.length} 板块`);

const bridge = read(app, 'src/modules/tool-bridge.js');
const mapSource = read(app, 'src/map.js');
const appSource = read(app, 'src/app.js');
const toolApp = read(tool, 'app.js');
const toolIndex = read(tool, 'index.html');
const labPalette = read(resolve(root, '学业工作台/收件箱/20261217-专题化内容架构/实验室原型'), 'lab-palette.js');

const block = /var TOPIC_BOARD = \{([\s\S]*?)\n  \};/.exec(bridge);
check('主题表存在', Boolean(block));
const pairs = block ? [...block[1].matchAll(/'([^']+)':\s*'([A-Z]{2}-B\d{2})'/g)] : [];
check('主题条目 ≥30', pairs.length >= 30, `${pairs.length} 条`);
const bad = pairs.filter((p) => !ids.has(p[2]));
check('主题 id 全部存在', bad.length === 0, bad.map((p) => p[1] + '→' + p[2]).join(', '));

check('消息协议 wb-open-board', /wb-open-board/.test(bridge));
check('消息协议 wb-connect', /wb-connect/.test(bridge) && /wb-connect/.test(labPalette));
check('来源校验 fromToolFrame', /function fromToolFrame/.test(bridge) && /contentWindow === source/.test(bridge));
check('打开板块函数存在', /function openBoardPage/.test(appSource));
check('打开学科函数存在', /function openSubject/.test(appSource));

check('地图有本科板块卡', /function mapBoardCard/.test(mapSource));
check('地图按钮走 open-board-page', /data-action="open-board-page"/.test(mapSource));
check('地图四层路径', /#map/.test(mapSource) && /subjects/.test(mapSource));

check('工具站发 wb-open-board', /wb-open-board/.test(toolApp));
check('公式详情有去板块按钮', /formulaToBoard/.test(toolApp));
check('公式桥含主题', /item\.topic/.test(toolApp));

for (const id of ['scheduleImport', 'scheduleImportBox', 'scheduleImportApply', 'scheduleFilePick']) {
  check(`课表导入控件 ${id}`, toolIndex.includes(`id="${id}"`));
}
for (const fn of ['scheduleImportTable', 'scheduleImportApply', 'scheduleEnsurePeriods']) {
  check(`课表解析 ${fn}`, new RegExp('function ' + fn + '\\(').test(toolApp));
}

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);