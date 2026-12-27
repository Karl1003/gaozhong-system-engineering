import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = 'E:/高中系统工程';
const OUT = path.join(ROOT, '学业工作台/收件箱/20261227-主线-6.1出包覆盖安装');
const src = (rel) => path.join(ROOT, rel);
const walk = (relDir) => fs.readdirSync(src(relDir), { withFileTypes: true }).filter((e) => e.isFile()).map((e) => relDir + '/' + e.name).sort();
const rels = [
  '学业工作台/收件箱/20261227-主线-6.1出包覆盖安装/交付回执.md',
  ...walk('学业工作台/盘点/改革回执/6.1-出包覆盖安装-20261227'),
  ...walk('学业工作台/盘点/改革回执/确认五步-6.1'),
  '学业工作台/应用/desktop/main.js',
  '学业工作台/应用/scripts/build-desktop.ps1',
  '学业工作台/盘点/新版守中致通-6.1-版本计划-20261227.md',
  '本地AGENTS/现在.md',
  '学业工作台/盘点/改革接力台/状态-主线.md',
  '学业工作台/更新日志.md',
  '学业工作台/盘点/改革执行台账-20261224.md',
  '本地AGENTS/决策台账.md',
  '学业工作台/盘点/四线任务分配体系-20261227.md',
  '本地AGENTS/工作总线/锁表.md',
  '本地AGENTS/工作总线/总控台.md',
  '本地AGENTS/工作总线/流水.jsonl'
];
const files = [];
for (const rel of rels) {
  const full = src(rel);
  if (!fs.existsSync(full)) { console.error('MISSING ' + rel); continue; }
  const buf = fs.readFileSync(full);
  files.push({ path: rel, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') });
}
const installer = src('学业工作台/发布/桌面安装包/守中致通-6.1.0-setup.exe');
const ibuf = fs.readFileSync(installer);
const manifest = {
  schema: 'inbox-manifest/v1',
  package: '20261227-主线-6.1出包覆盖安装',
  title: '6.1 出包覆盖安装＋确认五步前四步＋托盘图标修复',
  topic: '6.1 稳定覆盖版出包并覆盖安装，确认五步机制验证，安装版回归',
  target: 'app',
  status: '待验收',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-37', 'ML-20261227-38'],
  task: '接力-6.1出包覆盖安装',
  summary: '6.1.0-M5D179 已出包并覆盖安装 D:\\Apps\\守中致通（退出码 0；resources/web/VERSION 6.1.0-M5D179；卸载项 6.1.0；用户数据目录 D:\\Data\\ShouzhongZhitong 未动）；确认五步前 4 步在真实 Electron 窗口界面点击 PASS、第 5 步仅结构预览（真实次日待 2026-12-28 复核，未宣告完整验收通过）；出包中修掉安装版托盘图标缺失（build-desktop.ps1 暂存复制 app-icon.ico、main.js 记录 tray create failed），重建重装后安装版探针 29/0 PASS、后台播放探针通过；check-all 28/0、build-all -VerifyIdempotent 16 节点 344 产物幂等 PASS 9e94473d6afd、合宪 PASS。',
  installer: {
    path: '学业工作台/发布/桌面安装包/守中致通-6.1.0-setup.exe',
    bytes: ibuf.length,
    sha256: crypto.createHash('sha256').update(ibuf).digest('hex')
  },
  files
};
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('manifest written files=' + files.length);