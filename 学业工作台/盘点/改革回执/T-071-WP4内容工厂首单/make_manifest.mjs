import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:/高中系统工程';
const outDir = path.join(root, '学业工作台/收件箱/20261227-主线-WP4内容工厂首单');
const files = [
  '学业工作台/应用/src/content-factory.js',
  '学业工作台/应用/scripts/build-content-factory.mjs',
  '学业工作台/应用/scripts/check-content-factory.mjs',
  '学业工作台/content/content-factory/batch-20261227-A.json',
  '学业工作台/应用/data/content-factory.js',
  '学业工作台/应用/src/modules/build.js',
  '学业工作台/应用/styles/module-build.css',
  '学业工作台/应用/index.html',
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
  '学业工作台/收件箱/20261227-主线-WP4内容工厂首单/交付回执.md',
  '学业工作台/盘点/改革回执/T-071-WP4内容工厂首单'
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
  package: '20261227-主线-WP4内容工厂首单',
  title: '内容工厂首单 WP-4（T-071）',
  target: 'app',
  status: '待验收',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-31'],
  task: 'T-071',
  summary: '主线 WP-4 内容工厂首单：新增 应用/src/content-factory.js（WB.ContentFactory，schema workbench/content-factory/v1，VERSION 1.0.0，六态 raw/drafted/needs-repair/active/quarantined/retired、canTransition/transition、validateCard、admit 不达标回退 needs-repair 且不改原对象、summarize、getModel、renderPanel）；新增 应用/scripts/build-content-factory.mjs 从答案+解析齐全的 2026 湖北卷数理化生真题按序取 50 题（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题）生成 学业工作台/content/content-factory/batch-20261227-A.json（schema content-factory/batch/v1，ruleId CF-ADMIT-01，version 1.0.0，每题独立准入卡 sourceRef/sourceSha256/itemSha256/answerSha256/solutionSha256/readable/hasAnswer/hasSolution/attached/verifiedBy，抽检 10 题）与 应用/data/content-factory.js（schema workbench/content-factory/v1，digest a9ed5debb43bf81e，50 条精简题卡）；新增 应用/scripts/check-content-factory.mjs 35 项机检（独立读源批次、题库哈希、数据 digest、引擎六态与非法题回退 needs-repair、指标、渲染 data 属性、build.js/index 顺序/CSS 接线）；应用/src/modules/build.js 在法依程式首屏 rolesPanel 后接入内容工厂面板（六态流、activeStock 50 / repairQueue 800 / weeklyActiveDelta +50 / 抽检 10/10、样本 6 题、可见文本不显示题号 ID）；应用/styles/module-build.css 增 .cf-* 样式与窄屏适配；应用/index.html 加载 data/content-factory.js 与 src/content-factory.js；原 800 道 needs-repair 全为教材/textbook-b OCR 缺答案缺解析，不伪造答案、不批量激活；check-content-factory 35/0、check-learning 58/0、verify-learning-loop 9/9 PASS、check-all 28/28 PASS、build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 cad56d54a05a）、Electron 内容工厂探针 8/8 PASS（#build 页 .cf-panel、data-cf-active=50/repair=800/week=50/audit=10/10、六态、6 样本、不泄题号、1440/390 无横向溢出、pageErrors/consoleErrors 0）、截图 electron-build-1440.png 与 electron-build-390.png、合宪自检 SC-01～SC-05 PASS；同步主线文档与停点；不打包不部署不动安装版与用户数据。',
  files: all.map((rel) => {
    const buf = fs.readFileSync(path.join(root, rel));
    return { path: rel, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
  })
};
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('manifest files:', all.length);