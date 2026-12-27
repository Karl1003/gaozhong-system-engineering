import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = 'E:/高中系统工程';
const OUT_DIR = path.join(ROOT, '学业工作台/收件箱/20261227-主线-BA1收口合并');
const rels = [
  '学业工作台/收件箱/20261227-主线-BA1收口合并/交付回执.md',
  '学业工作台/盘点/改革回执/BA1-合并/BA1合并复核记录.md',
  '学业工作台/盘点/改革回执/BA1-合并/register_token_36.mjs',
  '学业工作台/盘点/改革回执/BA1-合并/release_token_36.mjs',
  '学业工作台/盘点/改革回执/BA1-合并/make_manifest.mjs',
  '学业工作台/盘点/改革回执/BA1-合并/verify-ba1-learning.log',
  '学业工作台/盘点/改革回执/BA1-合并/stage-pack-lite.log',
  '学业工作台/盘点/改革回执/BA1-合并/check-learning.log',
  '学业工作台/盘点/改革回执/BA1-合并/check-all.log',
  '学业工作台/盘点/改革回执/BA1-合并/build-all.log',
  '学业工作台/盘点/改革回执/BA1-合并/合宪自检.log',
  '学业工作台/应用/src/stage-pack.js',
  '学业工作台/应用/src/review-engine.js',
  '学业工作台/应用/src/schedule-engine.js',
  '学业工作台/应用/src/stage-console.js',
  '学业工作台/应用/src/final-exam.js',
  '学业工作台/应用/src/exam-mode.js',
  '学业工作台/应用/src/modules/practice.js',
  '学业工作台/应用/data/stage-pack.js',
  '学业工作台/应用/contracts/learning-evidence.json',
  '学业工作台/应用/scripts/check-learning.mjs',
  '学业工作台/应用/scripts/verify-ba1-learning.mjs',
  '学业工作台/应用/index.html',
  '学业工作台/盘点/改革接力台/状态-主线.md',
  '本地AGENTS/现在.md',
  '本地AGENTS/决策台账.md',
  '学业工作台/盘点/四线任务分配体系-20261227.md',
  '学业工作台/盘点/新版守中致通-6.1-版本计划-20261227.md',
  '学业工作台/盘点/改革执行台账-20261224.md',
  '学业工作台/更新日志.md',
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
  package: '20261227-主线-BA1收口合并',
  title: 'BA-1 学习回路 12 缺陷合并＋阶段包 scope/weeks 数据回填',
  target: 'app',
  status: '待验收',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-36'],
  task: '接力-BA1收口合并',
  summary: 'BA-1 12 项学习回路缺陷合并（stage-pack／review-engine／schedule-engine／stage-console／final-exam／exam-mode／practice），learning-evidence.json 升 1.1.1，data/stage-pack.js 升 2026-12-27.5 并回填四科 scope／必修上 16 篇必背／语文英语题型／198 词／5 周 weeks；主线独立修旧 check-learning 夹具与 F-C 冲突断言，新增 verify-ba1-learning 18/18；check-learning 59/0、check-all 28/0、build-all 16 节点 344 产物幂等 PASS（47820df2a757）、合宪 PASS；stage-pack-lite 7 错 6 警→1 错 2 警（D5 已知）；RC-5 前置 ①②⑤⑥ 齐，④ 确认五步无真用证据、桌面基础未补 → 不出包不覆盖安装不碰 D 盘。',
  files
};
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('manifest written files=' + files.length);