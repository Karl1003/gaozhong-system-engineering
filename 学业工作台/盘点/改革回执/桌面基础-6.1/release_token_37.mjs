import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
const token = 'ML-20261227-37';

let lock = fs.readFileSync(lockPath, 'utf8');
const lines = lock.split(/\r?\n/);
const idx = lines.findIndex((l) => l.startsWith('| ' + token + ' |'));
if (idx < 0) throw new Error('token row not found');
const cols = lines[idx].split('|');
if (!cols[cols.length - 2].includes('已释放')) {
  cols[cols.length - 2] = ' 已释放（2026-12-27 16:20） ';
  cols[cols.length - 3] = ' 已完成：6.1 桌面基础 B1—B5（关于/版本构建号/更新说明、F11/Esc/Ctrl+±0/Ctrl+R 快捷键＋调试入口屏蔽、托盘「软件」子菜单、设置内重载/重启/退出/日志目录/复制诊断、desktop.log 本地轮转日志）＋版本统一 6.1.0-M5D179＋本地网页版重建；Electron 探针 41/41、check-all 28/0、build-all 16 节点 344 产物幂等 PASS 9e94473d6afd、合宪 PASS；RC-5 前置 ①②③⑤⑥ 齐，④ 确认五步仍缺 → 不出包不装 D 盘 ';
  cols[cols.length - 4] = ' 已完成 ';
  lines[idx] = cols.join('|');
  fs.writeFileSync(lockPath, lines.join('\n'), 'utf8');
}

let ctl = fs.readFileSync(consolePath, 'utf8');
const line = '\n> 2026-12-27 16:20 A 登记：主线 6.1 桌面基础 / ' + token + ' 完成——桌面基础 B1—B5 落地（关于/版本构建号/更新说明、F11/Esc/Ctrl+±0/Ctrl+R 快捷键＋F12 与 DevTools 组合键屏蔽＋打包态关 devTools、托盘「软件」子菜单四项、设置内关于/更新说明/重载/重启/退出/日志目录/复制诊断、`logs/desktop.log` 本地轮转日志）；版本统一 `6.1.0-M5D179`（display `v6.1.0`）并重建本地网页版（未生成上线包/未部署）；Electron 探针 41/41 PASS、`check-all` 28/0、`build-all -VerifyIdempotent` 16 节点 344 产物幂等 PASS（`9e94473d6afd`）、合宪 PASS；RC-5 前置 ①②③⑤⑥ 齐，④ 确认五步仍缺 → 不出包不跑 build-desktop不覆盖安装、不动 D 盘。\n';
if (!ctl.includes('主线 6.1 桌面基础 / ' + token + ' 完成')) ctl += line;
fs.writeFileSync(consolePath, ctl, 'utf8');

const events = [
  { event: 'mainline-fix-landed', by: '主线(A 总控与施工)', ts: '2026-12-27T16:20:00+08:00', summary: '6.1 桌面基础 B1—B5（' + token + '）：desktop/main.js＋preload.js＋config/settings.js＋desktop/更新说明.md＋package*.json 落地关于/版本构建号/更新说明、F11/Esc/Ctrl+±0/Ctrl+R 快捷键与调试入口屏蔽、托盘「软件」子菜单、设置内重载/重启/退出/日志目录/复制诊断、logs/desktop.log 轮转日志；VERSION／config／contracts／status／engineering／index 统一 6.1.0-M5D179 并重建本地网页版；Electron 探针 41/41、check-all 28/0、build-all 16 节点 344 产物幂等 PASS 9e94473d6afd、合宪 PASS；RC-5 前置 ①②③⑤⑥ 齐，④ 确认五步仍缺 → 不出包不装 D 盘' },
  { event: 'mainline-write-token-release', by: '主线(A 总控与施工)', ts: '2026-12-27T16:20:00+08:00', summary: '释放 ' + token + '（6.1 桌面基础 B1—B5 与版本收口已完成并留痕）' }
];
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
for (const ev of events) {
  if (!flow.includes(ev.summary)) flow += JSON.stringify(ev) + '\n';
}
fs.writeFileSync(flowPath, flow, 'utf8');
console.log('RELEASED ' + token);