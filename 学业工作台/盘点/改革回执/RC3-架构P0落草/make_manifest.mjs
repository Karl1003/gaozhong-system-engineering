import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:/高中系统工程';
const pkgRel = '学业工作台/收件箱/20261227-主线-RC3架构P0落草';
const evRel = '学业工作台/盘点/改革回执/RC3-架构P0落草';
const codeRels = [
  '学业工作台/应用/src/stage-pack.js',
  '学业工作台/应用/src/review-engine.js',
  '学业工作台/应用/src/schedule-engine.js',
  '学业工作台/应用/src/today-start.js',
  '学业工作台/应用/src/stage-console.js',
  '学业工作台/应用/src/final-exam.js',
  '学业工作台/应用/src/exam-mode.js',
  '学业工作台/应用/data/stage-pack.js',
  '学业工作台/应用/data/final-exam.js',
  '学业工作台/应用/data/face.js',
  '学业工作台/应用/index.html',
  '学业工作台/应用/scripts/check-learning.mjs',
  '学业工作台/content/face/engineering-face.json',
];
const docRels = [
  '学业工作台/盘点/改革接力台/状态-主线.md',
  '本地AGENTS/现在.md',
  '学业工作台/盘点/四线任务分配体系-20261227.md',
  '学业工作台/盘点/改革执行台账-20261224.md',
  '学业工作台/更新日志.md',
  '本地AGENTS/工作总线/锁表.md',
  '本地AGENTS/工作总线/总控台.md',
  '本地AGENTS/工作总线/流水.jsonl',
];
function walk(dir, rel, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel + '/' + e.name;
    if (e.isDirectory()) walk(path.join(dir, e.name), r, out);
    else out.push(r);
  }
}
const all = [...codeRels];
walk(path.join(root, pkgRel), pkgRel, all);
walk(path.join(root, evRel), evRel, all);
for (const r of docRels) all.push(r);
const files = all.filter((r) => !r.endsWith('/manifest.json')).sort().map((r) => {
  const b = fs.readFileSync(path.join(root, r));
  return { path: r, bytes: b.length, sha256: crypto.createHash('sha256').update(b).digest('hex') };
});
const manifest = {
  schema: 'inbox-manifest/v1',
  package: '20261227-主线-RC3架构P0落草',
  title: 'RC-3 架构 P0 落草（P0-1 判定补回炉＋词表统一／P0-2 巩固引擎／P0-3 考试日单一源）',
  target: 'app',
  status: '待验收',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-33'],
  task: 'RC-3',
  summary: '三项落草：P0-1 定位判定补「错题回炉通过」＋统一四态词表（未学／在学／已过关／需回炉，旧词别名兼容；data/stage-pack.js 升 2026-12-27.3）；P0-2 新增 src/review-engine.js（WB.ReviewEngine，间隔 1/3/7/14、复测错转回炉、回炉对重置、末档入 stale；plan() 接入 reviewQueue）；P0-3 考试日单一源＝data/stage-pack.js window.examDate（全应用字面量仅剩 1 文件 1 处，末档周表改 examWeek 派生）。check-learning 59/0、check-all 28/0、build-all 16 节点幂等 PASS（344 产物 54f43cfe0115）、Electron 探针 11/11 PASS、合宪自检 SC-01～SC-05 PASS。',
  files,
};
fs.writeFileSync(path.join(root, pkgRel, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('manifest written files=' + files.length);