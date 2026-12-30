// E04 看板入口候选补丁生成器（build-health-entry-patch.mjs）——只读 应用/src/modules/build.js，写 candidate-patch-health-dashboard-entry.json。
// 用法：node build-health-entry-patch.mjs ；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const rel = (p) => path.relative(root, p).split(path.sep).join('/');
const f = '学业工作台/应用/src/modules/build.js';
const t = fs.readFileSync(path.join(root, f), 'utf8');
const anchor = '<a class="btn ghost small" href="全景图.html" target="_blank" rel="noopener">工程面貌总图 ↗</a>';
const n = t.split(anchor).length - 1;
if (n !== 1) { console.error(JSON.stringify({ ok: false, why: '锚点不唯一', hits: n })); process.exit(1); }
const insert = '<a class="btn ghost small" href="内容健康度看板.html" target="_blank" rel="noopener">内容健康度看板 ↗</a>';
const src = `${rel(here)}/内容健康度看板-v0.2.html`;
const patch = {
  schema: 'shouzhong/candidate-patch/v0.1',
  id: 'Q7',
  from: '法依程式-大项目 长跑批次 20261230（P-400）· build-health-entry-patch.mjs',
  date: '2026-12-30',
  status: '候选（未改应用；写权在 main 线）',
  basis: '总装长跑批次令 14:55 第 1 条：E04 内容健康度看板入口候选补丁，纳入工单队列',
  owner: 'main线（单写者）',
  title: '内容健康度看板入口（法依程式页顶栏 1 个链接 + 静态看板 HTML 落应用根）',
  why: 'E04 看板 v0.2 已在回执区，未入队、无入口；按既有「全景图.html」同款链接模式并入法依程式页顶栏，不新增一级导航、不加脚本、不改数据',
  targets: [
    { id: 'T1', op: 'insert-after', file: f, anchor, insert, why: '紧跟「工程面貌总图 ↗」之后加 1 个链接（同 target=_blank）；不碰 Q4 T5/T7 的锚点' },
  ],
  copy: [
    { from: src, to: '学业工作台/应用/内容健康度看板.html', note: 'E04 v0.2 看板（自包含静态 HTML，18,059 字节，无外链）' },
  ],
  expectedAfter: {
    '法依程式页顶栏': '出现「内容健康度看板 ↗」链接，href=内容健康度看板.html，target=_blank',
    '应用根': '多 1 个 内容健康度看板.html（双击可开）',
  },
  acceptanceCommands: [
    'node -e "const s=require(\'fs\').readFileSync(\'学业工作台/应用/src/modules/build.js\',\'utf8\');console.log(s.includes(\'href=\\"内容健康度看板.html\\"\')?\'PASS\':\'FAIL\')"',
    'node 学业工作台/应用/scripts/check-render.mjs',
    'node 学业工作台/盘点/项目体系/回执/P-400/deliverables/写窗工单-20261230/validate-all-patches.mjs',
  ],
  rollback: 'git revert 合入提交；或删 build.js 插入的 1 个 <a> 与 应用/内容健康度看板.html',
  note: '与 Q4（减键）同改 build.js：本补丁锚点在「全景图.html」链接上，Q4 T5/T7 锚点在「系统状态/复制全检命令」按钮上，互不改写；建议 Q7 先套、Q4 后套（工单已声明 Q4 dependsOn Q7）',
};
fs.writeFileSync(path.join(here, 'candidate-patch-health-dashboard-entry.json'), JSON.stringify(patch, null, 2) + '\n');
console.log(JSON.stringify({ ok: true, id: patch.id, hits: n, copyFrom: src, copyExists: fs.existsSync(path.join(root, src)) }));
