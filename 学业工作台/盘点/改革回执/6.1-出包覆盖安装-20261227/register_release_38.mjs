import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
const token = 'ML-20261227-38';

let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes('| ' + token + ' |')) {
  const row = '| ' + token + ' | 主线 6.1 确认五步与出包覆盖安装：6.1.0-M5D179 出包并静默覆盖 `D:\\Apps\\守中致通`（数据目录 `D:\\Data\\ShouzhongZhitong` 不动）＋确认五步前 4 步真用、第 5 步结构预览（真实次日待 2026-12-28）＋出包中修安装版托盘图标缺失（`build-desktop.ps1` 暂存复制 `app-icon.ico`＋`main.js` 记录 tray 失败）＋安装版探针 29/0 与后台播放回归＋回执/台账/状态/总线留痕 | `学业工作台/应用/{desktop/main.js,scripts/build-desktop.ps1}`、`学业工作台/发布/桌面安装包/守中致通-6.1.0-setup.exe`（gitignored）、`盘点/改革回执/6.1-出包覆盖安装-20261227/`、`盘点/改革回执/确认五步-6.1/`、`收件箱/20261227-主线-6.1出包覆盖安装/`、状态-主线.md／现在.md／更新日志／6.1版本计划／四线任务分配体系／执行台账／决策台账／总控台／锁表／流水 | 已完成 | 已完成：安装包 245,945,897 字节 SHA256 7129e15707b467305b4400d4da7994683603cc32074ce3bbdb47f92145154f8f；覆盖安装退出码 0、resources/web/VERSION 6.1.0-M5D179、卸载项 6.1.0、数据目录 564 文件未动（用户存储时间未变）；确认五步前 4 步真实点击 PASS（今日 2 件→SX-4-4 课次→跟课练自评写 quiz_attempt→收口完成、今日进度 0→7），第 5 步仅结构预览 nextDayConfirmed=false；首次安装托盘 4 项失败→修图标随包＋tray 失败写日志→重建重装后安装版探针 29/29 PASS、后台播放探针通过；check-all 28/0、build-all -VerifyIdempotent 16 节点 344 产物幂等 PASS 9e94473d6afd、合宪 PASS；git push 因 github.com:443 不可达未推 | 已释放（2026-12-27 16:41） |';
  if (!lock.endsWith('\n')) lock += '\n';
  lock += row + '\n';
  fs.writeFileSync(lockPath, lock, 'utf8');
}

let ctl = fs.readFileSync(consolePath, 'utf8');
const lines = [
  '> 2026-12-27 16:41 A 登记：主线 6.1 确认五步与出包覆盖安装 / ' + token + '——按用户预授权出 6.1.0-M5D179 稳定覆盖版并静默覆盖 `D:\\Apps\\守中致通`（数据目录 `D:\\Data\\ShouzhongZhitong` 不动）；确认五步前 4 步真用、第 5 步次日待 2026-12-28；修安装版托盘图标缺失后重装复测（安装版探针 29/0＋后台播放通过）；不部署线上、不动手机版与双基底。',
  '> 2026-12-27 16:41 A 登记：主线 6.1 确认五步与出包覆盖安装 / ' + token + ' 完成——安装包 `守中致通-6.1.0-setup.exe`（245,945,897 字节，SHA256 `7129e157…`）覆盖安装退出码 0、`resources/web/VERSION=6.1.0-M5D179`、卸载项 `6.1.0`、数据目录用户数据未动；确认五步前 4 步 PASS（今日 2 件→`SX-4-4` 课次→自评写 `quiz_attempt`→收口完成，进度 0→7）、第 5 步仅结构预览（`nextDayConfirmed=false`，真实次日待 2026-12-28 复核）；出包中修托盘图标缺失，重建重装后安装版探针 29/0、后台播放通过；`check-all` 28/0、`build-all -VerifyIdempotent` 16 节点 344 产物幂等 PASS（`9e94473d6afd`）、合宪 PASS；6.1 已可先用，不宣告完整验收通过；`git push` 因网络不可达待补推。'
];
for (const l of lines) if (!ctl.includes(l)) ctl += '\n' + l + '\n';
fs.writeFileSync(consolePath, ctl, 'utf8');

const events = [
  { event: 'mainline-write-token-register', by: '主线(A 总控与施工)', ts: '2026-12-27T16:41:00+08:00', summary: token + ' 登记：6.1 确认五步与出包覆盖安装（6.1.0-M5D179 出包并覆盖 D:\\Apps\\守中致通，数据目录不动）' },
  { event: 'mainline-fix-landed', by: '主线(A 总控与施工)', ts: '2026-12-27T16:41:00+08:00', summary: token + ' 完成：6.1.0-M5D179 出包覆盖安装（退出码 0，resources/web/VERSION 6.1.0-M5D179，卸载项 6.1.0，数据目录未动）；确认五步前 4 步真用 PASS、第 5 步仅结构预览（nextDayConfirmed=false）；安装版托盘图标缺失修复（build-desktop.ps1 暂存复制 app-icon.ico＋main.js 记录 tray create failed），重建重装后安装版探针 29/0、后台播放通过；check-all 28/0、build-all 幂等 9e94473d6afd、合宪 PASS；6.1 可先用，不宣告完整验收通过' },
  { event: 'mainline-write-token-release', by: '主线(A 总控与施工)', ts: '2026-12-27T16:41:00+08:00', summary: '释放 ' + token + '（6.1 出包覆盖安装与确认五步留痕完成）' }
];
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
for (const ev of events) if (!flow.includes(ev.summary)) flow += JSON.stringify(ev) + '\n';
fs.writeFileSync(flowPath, flow, 'utf8');
console.log('OK ' + token);