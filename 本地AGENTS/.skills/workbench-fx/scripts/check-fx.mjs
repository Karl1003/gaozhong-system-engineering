import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const app = resolve(root, '学业工作台/应用');

const read = (p) => readFileSync(resolve(app, p), 'utf8');
const depth = read('styles/depth.css');
const increments = read('styles/increments.css');
const inline = read('styles/app-inline.css');
const bridge = read('src/modules/tool-bridge.js');
const settings = read('config/settings.js');
const index = read('index.html');

let pass = 0;
let fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name}${detail ? ' · ' + detail : ''}`); }
}

check('场景有透视', /\.wb-depth\s*\{[^}]*perspective:\s*\d+px/.test(depth));
check('三层各自 translateZ', (depth.match(/translate3d\(/g) || []).length >= 3);
check('有 rotateY(px)', /rotateY\(calc\(var\(--px/.test(depth));
check('有 rotateX(py)', /rotateX\(calc\(var\(--py/.test(depth));
check('reduce 复位 perspective', /perspective:\s*none\s*!important/.test(depth));
check('reduce 复位 transform', /\.wb-plane,\s*\.overview-hero\s*\{\s*transform:\s*none\s*!important/.test(depth));
check('日间光标改用 multiply', /body\[data-theme="light"\] #cursorFx[\s\S]*?mix-blend-mode:\s*multiply/.test(increments));
check('悬浮窗可缩放', /\.float-window\{[^}]*resize:both/.test(inline));
check('主题桥覆盖悬浮层', /#floatBound iframe/.test(bridge));
check('主题桥走 postMessage', /postMessage\(data,\s*'\*'\)/.test(bridge));
check('工具页监听 wb-theme', /wb-theme/.test(bridge));
check('默认开视差', /parallax:\s*true/.test(settings));
check('默认开光标', /cursor:\s*true/.test(settings));
check('入口加载 tool-bridge', /src\/modules\/tool-bridge\.js/.test(index));

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);