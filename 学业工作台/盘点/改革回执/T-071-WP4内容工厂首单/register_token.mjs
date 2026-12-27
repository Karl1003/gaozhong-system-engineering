import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const ts = '2026-12-27T11:20:00+08:00';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
const lockRow = '| ML-20261227-31 | 主线 T-071 WP-4 内容工厂首单：新增 `src/content-factory.js`（`WB.ContentFactory`，6 态内容工厂、准入卡校验、activeStock/repairQueue/weeklyActiveDelta、法依程式内容工厂面板）；`scripts/build-content-factory.mjs` 从答案+解析齐全的 2026 湖北卷数理化生真题选出 50 题（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题）生成 `content/content-factory/batch-20261227-A.json` 与 `data/content-factory.js`（50 题全 active、每題准入卡、抽检 10 题全 PASS）；`scripts/check-content-factory.mjs` 机检（含非法题回退 needs-repair 夹具）；`src/modules/build.js` 法依程式首屏接入内容工厂面板；原 800 道 needs-repair 为教材 OCR 缺答案缺解析，本包不伪造答案、不批量激活；不改双基底、不新增一级导航、不打包/部署/安装版/用户数据 | 应用/src/content-factory.js（新）、应用/scripts/build-content-factory.mjs（新）、应用/scripts/check-content-factory.mjs（新）、学业工作台/content/content-factory/batch-20261227-A.json（新）、应用/data/content-factory.js（新）、应用/src/modules/build.js、应用/styles/module-build.css、应用/index.html、盘点/改革回执/T-071-WP4内容工厂首单/、收件箱/20261227-主线-WP4内容工厂首单/、台账/状态/接力台/总控台/锁表/流水/现在/更新日志/验收清单 | 已占用（2026-12-27 11:20） | 写入中 |';
const consoleLine = '\n\n> 2026-12-27 11:20 A 登记：主线 T-071 / ML-20261227-31 WP-4 内容工厂首单（新增 src/content-factory.js 六态状态机＋准入卡＋指标，build-content-factory 生成 50 题 active 批次与抽检 10 题，build.js 法依程式接入内容工厂面板；原 800 道 needs-repair 缺答案缺解析，不伪造答案、不批量激活；不改双基底、不新增一级导航）；写入中，完成后回报。';
const flowRows = [{
  event: 'mainline-write-token', by: '主线(A 总控与施工)', ts,
  summary: '登记写令牌 ML-20261227-31 → T-071 WP-4 内容工厂首单：新增 src/content-factory.js 六态状态机＋准入卡校验＋activeStock/repairQueue/weeklyActiveDelta；build-content-factory 生成 50 题 active 批次（2026 湖北卷数理化生真题，答案+解析齐全，SX 16＋HX 19＋WL 14＋SW 1）与抽检 10 题记录；法依程式 build.js 接入内容工厂面板；不改双基底、不新增一级导航、不打包部署不动安装版与用户数据'
}];
let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes('ML-20261227-31')) { if (!lock.endsWith('\n')) lock += '\n'; lock += lockRow + '\n'; fs.writeFileSync(lockPath, lock, 'utf8'); }
let ctl = fs.readFileSync(consolePath, 'utf8');
if (!ctl.includes('T-071 / ML-20261227-31')) { ctl += consoleLine; fs.writeFileSync(consolePath, ctl, 'utf8'); }
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
if (!flow.includes('ML-20261227-31')) { flow += flowRows.map((x) => JSON.stringify(x)).join('\n') + '\n'; fs.writeFileSync(flowPath, flow, 'utf8'); }
console.log('TOKEN_REGISTERED ML-20261227-31 T-071');