import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = 'E:/高中系统工程';
const OUT_DIR = path.join(ROOT, '学业工作台/收件箱/20261227-主线-桌面基础6.1');
const rels = [
  '学业工作台/收件箱/20261227-主线-桌面基础6.1/交付回执.md',
  '学业工作台/盘点/改革回执/桌面基础-6.1/桌面基础复核记录.md',
  '学业工作台/盘点/改革回执/桌面基础-6.1/register_token_37.mjs',
  '学业工作台/盘点/改革回执/桌面基础-6.1/release_token_37.mjs',
  '学业工作台/盘点/改革回执/桌面基础-6.1/make_manifest.mjs',
  '学业工作台/盘点/改革回执/桌面基础-6.1/probe-desktop-basics.cjs',
  '学业工作台/盘点/改革回执/桌面基础-6.1/probe-result.json',
  '学业工作台/盘点/改革回执/桌面基础-6.1/probe-desktop.log',
  '学业工作台/盘点/改革回执/桌面基础-6.1/probe-electron.log',
  '学业工作台/盘点/改革回执/桌面基础-6.1/build-all.log',
  '学业工作台/盘点/改革回执/桌面基础-6.1/合宪自检.log',
  '学业工作台/应用/VERSION',
  '学业工作台/应用/desktop/main.js',
  '学业工作台/应用/desktop/preload.js',
  '学业工作台/应用/desktop/package.json',
  '学业工作台/应用/desktop/package-lock.json',
  '学业工作台/应用/desktop/README.md',
  '学业工作台/应用/desktop/更新说明.md',
  '学业工作台/应用/config/workbench.json',
  '学业工作台/应用/config/workbench.js',
  '学业工作台/应用/config/settings.js',
  '学业工作台/应用/contracts/product-manifest.json',
  '学业工作台/应用/contracts/module-contract.json',
  '学业工作台/应用/contracts/sites.json',
  '学业工作台/应用/data/module-contract.js',
  '学业工作台/应用/src/engineering.js',
  '学业工作台/应用/status.json',
  '学业工作台/应用/index.html',
  'README.md',
  '学业工作台/更新日志.md',
  '学业工作台/盘点/改革接力台/状态-主线.md',
  '本地AGENTS/现在.md',
  '本地AGENTS/决策台账.md',
  '学业工作台/盘点/四线任务分配体系-20261227.md',
  '学业工作台/盘点/新版守中致通-6.1-版本计划-20261227.md',
  '学业工作台/盘点/改革执行台账-20261224.md',
  '本地AGENTS/工作总线/锁表.md',
  '本地AGENTS/工作总线/总控台.md',
  '本地AGENTS/工作总线/流水.jsonl'
];
const files = [];
for (const rel of rels) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) { console.error('MISSING ' + rel); continue; }
  const buf = fs.readFileSync(full);
  files.push({ path: rel, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') });
}
const manifest = {
  schema: 'inbox-manifest/v1',
  package: '20261227-主线-桌面基础6.1',
  title: '6.1 桌面基础 B1—B5 补全＋版本收口 6.1.0-M5D179',
  target: 'app',
  status: '待验收',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-37'],
  task: '接力-6.1桌面基础',
  summary: '6.1 桌面基础 B1—B5：关于/版本构建号/更新说明（appInfo＋trayMenu＋window 状态）、F11/Esc/Ctrl+±0/Ctrl+R 快捷键（F12 与 Ctrl+Shift+I/J/C 屏蔽、打包态 devTools 关闭）、托盘「软件」子菜单（重新加载/重启/关于/打开数据目录）、设置内关于/更新说明/重载/重启/退出/日志目录/复制诊断、本地 desktop.log 轮转日志；版本统一 6.1.0-M5D179（display v6.1.0）并重建本地网页版（未生成上线包/未部署）。Electron 探针 41/41 PASS、check-all 28/0、build-all -VerifyIdempotent 16 节点 344 产物幂等 PASS（9e94473d6afd）、合宪 PASS。RC-5 前置 ①②③⑤⑥ 齐，④ 确认五步仍缺 → 未出包、未跑 build-desktop、未覆盖安装、未动 D:\\Apps\\守中致通 与 D:\\Data\\ShouzhongZhitong。',
  files
};
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('manifest written files=' + files.length);