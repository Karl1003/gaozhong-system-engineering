import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = 'E:/高中系统工程';
const OUT_DIR = path.join(ROOT, '学业工作台/收件箱/20261227-主线-H1合入');
const rels = [
  '学业工作台/收件箱/20261227-主线-H1合入/交付回执.md',
  '学业工作台/盘点/改革回执/H1合入/H1异源复核记录.md',
  '学业工作台/盘点/改革回执/H1合入/merge_h1.mjs',
  '学业工作台/盘点/改革回执/H1合入/register_token_35.mjs',
  '学业工作台/盘点/改革回执/H1合入/release_token_35.mjs',
  '学业工作台/盘点/改革回执/H1合入/probe-sound-split.cjs',
  '学业工作台/盘点/改革回执/H1合入/sound-split-probe-result.json',
  '学业工作台/盘点/改革回执/H1合入/sound-split-electron.log',
  '学业工作台/盘点/改革回执/H1合入/build-all.log',
  '学业工作台/盘点/改革回执/H1合入/check-all.log',
  '学业工作台/应用/src/modules/sound.js',
  '学业工作台/应用/src/modules/sound-sfx.js',
  '学业工作台/应用/index.html',
  '学业工作台/应用/contracts/module-ownership.json',
  '学业工作台/应用/scripts/check-sound.mjs',
  '学业工作台/应用/scripts/check-learning.mjs',
  '学业工作台/应用/scripts/build-content-factory.mjs',
  '学业工作台/应用/scripts/check-content-factory.mjs',
  '学业工作台/content/quiz/banks/textbook-SX.json',
  '学业工作台/content/quiz/banks/textbook-b-SX.json',
  '学业工作台/content/learning/types.json',
  '学业工作台/content/learning/admission-status.json',
  '学业工作台/content/learning/question-map.json',
  '学业工作台/content/content-factory/batch-20261227-A.json',
  '学业工作台/应用/data/content-factory.js',
  '学业工作台/应用/data/quiz/textbook-SX.js',
  '学业工作台/应用/data/quiz/textbook-b-SX.js',
  '学业工作台/应用/data/assistant-admission.js',
  '学业工作台/应用/data/learning-index-SX.js',
  '学业工作台/应用/data/learning-index-HX.js',
  '学业工作台/应用/data/learning-index-SW.js',
  '学业工作台/应用/data/learning-index-WL.js',
  '学业工作台/应用/data/quiz-index.js',
  '学业工作台/应用/data/recitation-policy.js',
  '学业工作台/盘点/改革接力台/状态-主线.md',
  '本地AGENTS/现在.md',
  '本地AGENTS/决策台账.md',
  '学业工作台/盘点/四线任务分配体系-20261227.md',
  '学业工作台/盘点/改革执行台账-20261224.md',
  '学业工作台/更新日志.md',
  '学业工作台/规划/基底与配乐保留基线-20261226.md',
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
  package: '20261227-主线-H1合入',
  title: '接力清第 23 批红灯＋H1 29 道 SX-4-4 候选合入置 active',
  target: 'app',
  status: '待验收',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-35'],
  task: '接力-H1合入',
  summary: '清验收线第23批两项红灯（sound.js 927→779 行抽 sound-sfx.js；check-learning 排除 desktop/build 生成副本）＋H1 29 道 SX-4-4 候选主线异源复核 29/29 合入题库置 active（SX-4-4 active 0→29/38，全库 active 3→32、needs-repair 800→771），TEXTBOOK-B-SX-411 更正 4.1.2 对数运算并保持挂 SX-4-4；check-all 28/0、build-all 16 节点 344 产物幂等 PASS（d8efc5baea64）、Electron 拆分探针 PASS、合宪自检 PASS；RC-5 前置 ③⑤ 齐、②④ 不齐 → 仍不出包不覆盖安装不碰 D 盘。',
  files
};
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('manifest written files=' + files.length);