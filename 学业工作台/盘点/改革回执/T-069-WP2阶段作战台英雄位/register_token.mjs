import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const ts = '2026-12-27T10:00:00+08:00';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');

const lockRow = '| ML-20261227-29 | 主线 T-069 WP-2 阶段作战台入「学情 · 周报」英雄位：阶段包补三支进度基线（四科逐节 82 / 语文 22 / 英语 8，总 112 · 已学 47 基线），新建 `src/stage-console.js`（阶段性英雄区模型与五视角渲染：六科总览 / 四科逐节 / 语文题型 / 英语题型 / 今日执行），`progress.js` 首屏接入，`learning-store.js` prefs 增 `stageView`，`actions.js` 增 `stage-view` 切换，`styles/module-progress.css` 响应式样式，`index.html` 加载脚本，`check-learning.mjs` 增模型与五视角夹具；不改双基底、不新增一级导航、不打包/部署/安装版/用户数据 | `学业工作台/应用/data/stage-pack.js`、`应用/src/stage-console.js`（新）、`应用/src/modules/progress.js`、`应用/src/learning-store.js`、`应用/src/actions.js`、`应用/styles/module-progress.css`、`应用/index.html`、`应用/scripts/check-learning.mjs`、`盘点/改革回执/T-069-WP2阶段作战台英雄位/`、`收件箱/20261227-主线-WP2阶段作战台英雄位/`、台账/状态/接力台/总控台/锁表/流水/现在/更新日志/验收清单 | 已占用（2026-12-27 10:00） | 写入中 |';
const consoleLine = '\n\n> 2026-12-27 10:00 A 登记：主线 T-069 / ML-20261227-29 WP-2 阶段作战台入「学情 · 周报」英雄位（阶段包三支进度基线 + `src/stage-console.js` 五视角英雄区 + `progress.js` 首屏接入 + `stageView` 偏好 + 响应式样式 + 测试夹具；不新增一级导航，不改双基底）；写入中，完成后回报。';
const flowRows = [
  {
    event: 'mainline-write-token',
    by: '主线(A 总控与施工)',
    ts,
    summary: '登记写令牌 ML-20261227-29 → T-069 WP-2 阶段作战台入「学情 · 周报」英雄位：阶段包补三支进度基线（82/22/8，总 112，已学 47 基线），新建 src/stage-console.js（五视角：六科总览/四科逐节/语文题型/英语题型/今日执行；读阶段包+定位+调度），progress.js 首屏接入，prefs 增 stageView，actions 增 stage-view 切换，module-progress.css 响应式，check-learning 增夹具；不新增一级导航、不改双基底、不打包部署、不动安装版与用户数据'
  }
];

let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes('ML-20261227-29')) {
  if (!lock.endsWith('\n')) lock += '\n';
  lock += lockRow + '\n';
}
fs.writeFileSync(lockPath, lock, 'utf8');

let ctl = fs.readFileSync(consolePath, 'utf8');
if (!ctl.includes('T-069 / ML-20261227-29')) ctl += consoleLine;
fs.writeFileSync(consolePath, ctl, 'utf8');

let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
if (!flow.includes('ML-20261227-29')) flow += flowRows.map((x) => JSON.stringify(x)).join('\n') + '\n';
fs.writeFileSync(flowPath, flow, 'utf8');
console.log('TOKEN_REGISTERED ML-20261227-29 T-069');