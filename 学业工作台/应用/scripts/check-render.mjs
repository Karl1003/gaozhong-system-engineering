/* check-render.mjs — 首屏必须画 + 编号不上屏
   判据一：无 hash 打开 index.html，#view 必须有子节点（防 applyRoute 早退导致整页空白）。
   判据二：各主路径渲染出的可见文本里，不出现实体编号形态（卡片号/板块号/实验号/题号）。
   实体编号仍留在 data-* 与地址里作内部引用，这里只查屏幕上的字。 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const APP = process.cwd();
/* 不写死安装盘：从环境变量拼候选路径，换机器不至于因为盘符被判成退场路径 */
const EDGE_DIRS = [
  path.join(process.env['ProgramFiles(x86)'] || '', 'Microsoft/Edge/Application'),
  path.join(process.env.ProgramFiles || '', 'Microsoft/Edge/Application'),
  path.join(process.env.LOCALAPPDATA || '', 'Microsoft/Edge/Application')
];
const edge = EDGE_DIRS.map((d) => path.join(d, 'msedge.exe')).find((p) => p && fs.existsSync(p));
if (!edge) {
  console.log('check-render：FAIL 找不到 Edge，无法做渲染回归');
  process.exit(1);
}

const base = 'file:///' + path.join(APP, 'index.html').replace(/\\/g, '/');
const profile = path.join(os.tmpdir(), 'wb-render-check');
const ID_RE = /(?<![A-Za-z0-9])(?:YW|SX|YY|WL|HX|SW|QJ|LG)-[A-Z0-9]{1,6}(?:-[A-Z0-9]{1,6})*(?![A-Za-z0-9])/g;

const ROUTES = [
  { hash: '', name: '首屏' },
  { hash: '#knowledge', name: '解行相应' },
  { hash: '#practice', name: '练习' },
  { hash: '#methods', name: '方法' },
  { hash: '#status', name: '状态' },
  { hash: '#build', name: '法依程式' },
  { hash: '#toolbox', name: '巧传成范' },
  { hash: '#subject/HX', name: '学科页' },
  { hash: '#subject/SX/deepen', name: '深化视图' },
  { hash: '#subject/SX/model', name: '模型视图' },
  { hash: '#subject/HX/textbook', name: '教材目录' },
  { hash: '#board/HX-B01', name: '板块页' },
  { hash: '#card/HX-GN-001', name: '卡片页' },
  { hash: '#lab/WL-01', name: '实验卡' }
];

function dump(hash) {
  return execFileSync(edge, [
    '--headless=new', '--disable-gpu', '--no-first-run',
    '--user-data-dir=' + profile, '--virtual-time-budget=6000', '--dump-dom',
    base + hash
  ], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
}

function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');
}

const fails = [];
const rows = [];
for (const route of ROUTES) {
  const dom = dump(route.hash);
  const main = dom.match(/<main id="view"[^>]*>([\s\S]*?)<\/main>/);
  if (!main) { fails.push(`${route.name} 没有 #view 容器`); continue; }
  const inner = main[1].replace(/\s+/g, ' ').trim();
  const emptyView = !inner || /^<\/?(section|div)[^>]*>\s*$/.test(inner);
  if (emptyView) fails.push(`${route.name}（${route.hash || '无 hash'}）的 #view 是空的`);
  const text = visibleText(dom);
  if (route.hash && text.includes('这个地址没有对应页面')) fails.push(`${route.name}（${route.hash}）落到了「找不到」页`);
  const ids = [...new Set(text.match(ID_RE) || [])];
  if (ids.length) fails.push(`${route.name}（${route.hash}）可见文本里有编号：${ids.slice(0, 6).join(' ')}`);
  rows.push(`${route.name.padEnd(6, ' ')} ${String((route.hash || '(无 hash)')).padEnd(22, ' ')} 文本 ${String(text.length).padStart(6)} 字  #view ${inner ? '有内容' : '空'}`);
}

for (const row of rows) console.log(' ' + row);
if (fails.length) {
  console.log(`check-render：FAIL ${fails.length}`);
  for (const f of fails) console.log(' - ' + f);
  process.exit(1);
}
console.log(`check-render：PASS（${ROUTES.length} 条路径：首屏有内容，可见文本 0 编号）`);