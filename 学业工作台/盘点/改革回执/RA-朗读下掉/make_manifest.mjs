import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:/高中系统工程';
const pkgRel = '学业工作台/收件箱/20261227-主线-第三轮收口';
const evRels = [
  '学业工作台/盘点/改革回执/RA-朗读下掉',
  '学业工作台/盘点/改革回执/BA1-复核',
];
const codeRels = [
  'README.md',
  '学业工作台/应用/contracts/curriculum-policy.json',
  '学业工作台/应用/scripts/check-policy.mjs',
  '学业工作台/content/scripts/validate-content.mjs',
  '学业工作台/content/scripts/extract-quiz.mjs',
  '学业工作台/content/quiz/manifest.json',
  '学业工作台/content/manifest.json',
  '学业工作台/content/reports/validate-content.json',
  '学业工作台/规划/治理索引.md',
  '学业工作台/应用/assets/audio/LICENSE.json',
  '学业工作台/应用/data/templates.js',
  '学业工作台/应用/src/store.js',
  '学业工作台/应用/src/modules/subject.js',
  '学业工作台/应用/src/actions.js',
  '学业工作台/应用/src/app.js',
  '学业工作台/应用/src/connect.js',
  '学业工作台/应用/config/settings.js',
  '学业工作台/应用/config/workbench.json',
  '学业工作台/应用/config/state-keys.json',
  '学业工作台/应用/data/recite-extra.js',
  '学业工作台/应用/desktop/main.js',
  '学业工作台/应用/desktop/preload.js',
  '学业工作台/应用/desktop/package.json',
  '学业工作台/应用/desktop/README.md',
  '学业工作台/应用/contracts/module-contract.json',
  '学业工作台/应用/contracts/line-integration.json',
  '学业工作台/应用/scripts/check-sound.mjs',
  '学业工作台/应用/scripts/build-web.ps1',
  '学业工作台/应用/docs/对象连接总表.md',
  '学业工作台/应用/docs/学习运行总架构.md',
  '学业工作台/应用/docs/资源与内容架构.md',
  '学业工作台/应用/index.html',
  '学业工作台/应用/data/module-contract.js',
  '学业工作台/应用/data/stage-pack.js',
];
const docRels = [
  '学业工作台/盘点/改革接力台/状态-主线.md',
  '本地AGENTS/现在.md',
  '学业工作台/盘点/四线任务分配体系-20261227.md',
  '学业工作台/盘点/改革执行台账-20261224.md',
  '学业工作台/更新日志.md',
  '本地AGENTS/决策台账.md',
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
const all = [];
for (const r of codeRels) all.push(r);
walk(path.join(root, pkgRel), pkgRel, all);
for (const evRel of evRels) walk(path.join(root, evRel), evRel, all);
for (const r of docRels) all.push(r);
const seen = new Set();
const files = all
  .filter((r) => !r.endsWith('/manifest.json'))
  .filter((r) => {
    if (seen.has(r)) return false;
    seen.add(r);
    return true;
  })
  .sort()
  .map((r) => {
    const b = fs.readFileSync(path.join(root, r));
    return { path: r, bytes: b.length, sha256: crypto.createHash('sha256').update(b).digest('hex') };
  });
const manifest = {
  schema: 'inbox-manifest/v1',
  package: '20261227-主线-第三轮收口',
  title: '第三轮收口（RC-1／B 版口径改造／朗读下掉／BA-1 独立复核／RC-5 前置复查不出包）',
  target: 'app',
  status: '待验收',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-34'],
  task: '第三轮-收口',
  summary: '按第三轮主线指令四项按序完成：① RC-1 收口（commit c94641a9）；② B 版口径改造（commit 21ca94ed 已推送：B 版题融题库、挂人教A版节、参与练习与过关判定；A 版定教材目录/学校教学范围；B 版题标来源与原始定位；curriculum-policy／check-policy／validate-content／extract-quiz／题库 manifest＋文档；check-policy FAIL 0 740 题中 555 挂接 A 版节，validate-content errors 0）；③ 朗读 42/42 条公开授权拿不到 → 按用户口径下调整条朗读链路（删 42 mp3、LICENSE 93→51、templates 42 audio、store.js 871→157、subject 朗读按钮/播放器/设置、actions 5 分支、settings 朗读组、desktop msedge-tts/desktop:tts；check-sound 硬断言朗读 0 条；不写 Flash 交接包）；④ BA-1 独立复核：00–03＋候选/补丁/测试在，缺 04–07＋manifest、weeks 仅占位；候选 18/18 PASS、现行产品 6/12（12 项缺陷复现属实）→ 证据不足未合并；RC-5 前置①⑤⑥ 齐、②③④ 不齐 → 不出包、不覆盖安装、未跑 build-desktop、未动 D 盘。验证 check-all 28/0、build-all 16 节点 344 产物幂等 PASS（SHA256=94e749439394）、check-learning 59/0、Electron 探针 7/7 PASS、合宪自检 PASS。',
  files,
};
fs.writeFileSync(path.join(root, pkgRel, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('manifest written files=' + files.length);