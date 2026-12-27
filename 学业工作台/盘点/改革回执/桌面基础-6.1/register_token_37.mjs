import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
const token = 'ML-20261227-37';
const row = '| ' + token + ' | 主线 6.1 桌面基础 B1—B4：关于与版本（版本＋构建号＋内核＋数据目录，关于对话框＋更新说明入口）、标准桌面快捷键（F11／Ctrl+±0／Ctrl+R，屏蔽调试入口）、托盘补项（重新加载／重启／关于／打开数据目录）、设置内软件操作（构建号／关于／重启／退出／日志与诊断）；版本升 6.1.0-M5D179；补桌面探针与闸门 | `学业工作台/应用`、`学业工作台/盘点/改革回执/桌面基础-6.1/`、`学业工作台/收件箱/20261227-主线-桌面基础6.1/`、状态-主线.md／现在.md／更新日志／执行台账／总控台／锁表／流水 | 已占用（2026-12-27 15:53）／写入中 | 进行中：桌面基础 B1—B4 开发与探针 | — |';
let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.endsWith('\n')) lock += '\n';
if (!lock.includes('| ' + token + ' |')) lock += row + '\n';
fs.writeFileSync(lockPath, lock, 'utf8');

let ctl = fs.readFileSync(consolePath, 'utf8');
const line = '\n> 2026-12-27 15:53 A 登记：主线 6.1 桌面基础 / ' + token + '——补关于与版本（版本/构建号/内核/数据目录/更新说明）、标准快捷键（F11 全屏、Ctrl+±0 缩放、Ctrl+R 刷新，屏蔽调试入口）、托盘补项（重新加载/重启/关于/打开数据目录）、设置内软件操作（构建号/关于/重启/退出/诊断日志），并升版本 6.1.0-M5D179；不打包不部署不动安装版与用户数据。\n';
if (!ctl.includes('主线 6.1 桌面基础 / ' + token)) ctl += line;
fs.writeFileSync(consolePath, ctl, 'utf8');

let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
const ev = { event: 'mainline-write-token-register', by: '主线(A 总控与施工)', ts: '2026-12-27T15:53:30+08:00', summary: '登记 ' + token + '：6.1 桌面基础 B1—B4（关于/构建号/快捷键/托盘/设置操作/诊断日志）＋版本升 6.1.0-M5D179＋桌面探针；不打包不部署不动安装版与用户数据' };
if (!flow.includes(token + '：6.1 桌面基础')) flow += JSON.stringify(ev) + '\n';
fs.writeFileSync(flowPath, flow, 'utf8');
console.log('REGISTERED ' + token);