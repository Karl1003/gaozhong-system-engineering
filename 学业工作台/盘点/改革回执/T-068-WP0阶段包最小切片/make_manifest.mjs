import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:/高中系统工程';
const outDir = path.join(root, '学业工作台/收件箱/20261227-主线-WP0阶段包最小切片');
const files = [
  '学业工作台/应用/data/stage-pack.js',
  '学业工作台/应用/src/stage-pack.js',
  '学业工作台/应用/src/today-start.js',
  '学业工作台/应用/src/final-exam.js',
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
  '学业工作台/收件箱/20261227-主线-WP0阶段包最小切片/交付回执.md',
  '学业工作台/盘点/改革回执/T-068-WP0阶段包最小切片'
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
  package: '20261227-主线-WP0阶段包最小切片',
  title: '阶段包最小切片 WP-0（T-068）',
  target: 'app',
  status: '待验收',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-28'],
  task: 'T-068',
  summary: '主线阶段包最小切片 WP-0：新建 应用/data/stage-pack.js（考试日 2027-01-25 估算、数学 4.4 对数函数范围、过关线 20 道基础题≥16/正确率≥80%/会不会要回炉/自评不计）与 应用/src/stage-pack.js（纯函数：证据统计只认 quiz_attempt 客观答题、自评不计、容量 1—2 件调度与 R1—R5 reasonCode、顺延不记失败）；today-start.js 英雄区首屏新增「阶段包 · WP-0」slide（1—2 件＋reasonCode＋当前判定＋开始按钮，容量/精力 chips 即时重排）；final-exam.js 倒计时改读阶段包单源；index.html 挂载两脚本；check-learning.mjs 增阶段包 11 项夹具至 56/0；check-all 28/28 PASS、build-all 幂等 344 产物 2ef4138dd392、Electron 隔离档案探针 12/12 PASS、合宪自检 SC-01～SC-05 PASS；同步主线文档与停点；不打包不部署不动安装版与用户数据。',
  files: all.map((rel) => {
    const buf = fs.readFileSync(path.join(root, rel));
    return { path: rel, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
  })
};
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('manifest files:', all.length);