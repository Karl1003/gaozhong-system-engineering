import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:/高中系统工程';
const outDir = path.join(root, '学业工作台/收件箱/20261227-主线-WP2阶段作战台英雄位');
const files = [
  '学业工作台/应用/data/stage-pack.js',
  '学业工作台/应用/src/stage-console.js',
  '学业工作台/应用/src/modules/progress.js',
  '学业工作台/应用/src/learning-store.js',
  '学业工作台/应用/src/actions.js',
  '学业工作台/应用/styles/module-progress.css',
  '学业工作台/应用/index.html',
  '学业工作台/应用/scripts/check-learning.mjs',
  '本地AGENTS/现在.md',
  '本地AGENTS/工程现状.md',
  '本地AGENTS/重启包.md',
  '本地AGENTS/接手卡.json',
  '本地AGENTS/上下文入口.md',
  '本地AGENTS/决策台账.md',
  '本地AGENTS/工作总线/锁表.md',
  '本地AGENTS/工作总线/总控台.md',
  '本地AGENTS/工作总线/流水.jsonl',
  '学业工作台/更新日志.md',
  '学业工作台/盘点/改革成果验收清单-20261226.md',
  '学业工作台/盘点/改革执行台账-20261224.md',
  '学业工作台/盘点/改革接力台/接力台.md',
  '学业工作台/盘点/改革接力台/状态-主线.md',
  '学业工作台/收件箱/20261227-主线-WP2阶段作战台英雄位/交付回执.md',
  '学业工作台/盘点/改革回执/T-069-WP2阶段作战台英雄位'
];
function collect(rel) {
  const p = path.join(root, rel);
  if (fs.statSync(p).isDirectory()) {
    let list = [];
    for (const name of fs.readdirSync(p).sort()) {
      const child = path.join(p, name);
      if (fs.statSync(child).isDirectory()) list = list.concat(collect(path.posix.join(rel, name)));
      else list.push(path.posix.join(rel, name));
    }
    return list;
  }
  return [rel];
}
const all = [];
for (const f of files) for (const x of collect(f)) if (!all.includes(x)) all.push(x);
const manifest = {
  schema: 'inbox-manifest/v1',
  package: '20261227-主线-WP2阶段作战台英雄位',
  title: '阶段作战台入「学情 · 周报」英雄位 WP-2（T-069）',
  target: 'app',
  status: '待验收',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-29'],
  task: 'T-069',
  summary: '主线 WP-2 阶段作战台入「学情 · 周报」英雄位：data/stage-pack.js 升 2026-12-27.2 补三支进度基线（四科逐节 82／语文题型 22／英语题型 8，总 112·已学 47，asOf 2026-12-25）；新建 src/stage-console.js（WB.StageConsole，schema workbench/stage-console/v1），读阶段包＋WB_FINAL_EXAM＋学习账本合成模型，学情·周报默认页签顶部提供五视角英雄区（六科总览／四科逐节／语文题型／英语题型／今日执行）＋四本小账本（今日容量／今日执行／到期复习／错题回炉）＋分支条＋本周收口/证据条数（本机另计不并入基线）；progress.js 首屏接入且不新增一级导航（rail-main 仍 5）；learning-store.js prefs 增 stageView 默认 overview 并校验非法回退；actions.js 增 stage-view 切换并持久化；module-progress.css 响应式；index.html 加载脚本；check-learning.mjs 增 WP-2 夹具至 57/0；verify-learning-loop 9/9 PASS；check-all 28/28 PASS；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 68bde328a0e9）；Electron 隔离档案探针 13/13 PASS（1440/390 无横向溢出、五视角、容量重排、stageView 持久化、点区块进 lesson SX-4-4、0 错误）；合宪自检 SC-01～SC-05 PASS；同步主线文档与停点；不打包不部署不动安装版与用户数据。',
  files: all.map((rel) => {
    const buf = fs.readFileSync(path.join(root, rel));
    return { path: rel, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
  })
};
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('manifest files:', all.length);