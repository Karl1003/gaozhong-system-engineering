import fs from 'node:fs';
import crypto from 'node:crypto';
const R = 'E:/高中系统工程/';
const paths = [
  '本地AGENTS/skill-packs.json',
  '本地AGENTS/能力总目录.md',
  '本地AGENTS/能力总目录.csv',
  '本地AGENTS/工具/build_capability_catalog.py',
  '本地AGENTS/.skills/platform-skill-router/SKILL.md',
  '本地AGENTS/现在.md',
  '本地AGENTS/重启包.md',
  '本地AGENTS/接手卡.json',
  '本地AGENTS/工程现状.md',
  '本地AGENTS/上下文入口.md',
  '本地AGENTS/决策台账.md',
  '本地AGENTS/工作总线/锁表.md',
  '本地AGENTS/工作总线/总控台.md',
  '本地AGENTS/工作总线/流水.jsonl',
  '学业工作台/更新日志.md',
  '学业工作台/规划/治理索引.md',
  '学业工作台/盘点/改革成果验收清单-20261226.md',
  '学业工作台/盘点/改革执行台账-20261224.md',
  '学业工作台/盘点/改革接力台/接力台.md',
  '学业工作台/盘点/改革接力台/状态-主线.md',
  '学业工作台/盘点/改革接力台/文件与分工-主线整理-20261226.md',
  '学业工作台/收件箱/20261227-主线-技能分包收口/交付回执.md',
  '学业工作台/盘点/改革回执/T-067-技能分包收口/register_token.mjs',
  '学业工作台/盘点/改革回执/T-067-技能分包收口/patch_skill_packs.mjs',
  '学业工作台/盘点/改革回执/T-067-技能分包收口/sync_docs.mjs',
  '学业工作台/盘点/改革回执/T-067-技能分包收口/sync_docs2.mjs',
  '学业工作台/盘点/改革回执/T-067-技能分包收口/finish.mjs',
  '学业工作台/盘点/改革回执/T-067-技能分包收口/make_manifest.mjs',
  '学业工作台/盘点/改革回执/T-067-技能分包收口/check-contract.log',
  '学业工作台/盘点/改革回执/T-067-技能分包收口/check-modules.log',
  '学业工作台/盘点/改革回执/T-067-技能分包收口/check-architecture.log',
  '学业工作台/盘点/改革回执/T-067-技能分包收口/check-all.log',
  '学业工作台/盘点/改革回执/T-067-技能分包收口/constitution-check.log',
];
const files = paths.map((p) => {
  const buf = fs.readFileSync(R + p);
  return { path: p, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
});
const manifest = {
  schema: 'inbox-manifest/v1',
  package: '20261227-主线-技能分包收口',
  title: '技能分包与目录收口（T-067）',
  target: 'app',
  status: '已接入',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-27'],
  task: 'T-067',
  summary: '主线技能分包与目录收口：dev-quality-kit 登记进 本地AGENTS/skill-packs.json 的 core-engineering（核心包 14→15），清掉 check-all 唯一契约项 FAIL；build_capability_catalog.py 补中文名并重生成 能力总目录.md/.csv（项目技能 37→38、总条目 412→413），platform-skill-router 描述同步；活跃文档与验收清单同步 T-067、38/413 与 check-all 28/28 PASS；check-engineering-contract PASS 100/0、check-modules PASS、check-architecture 29/0、check-all 28/28 FAIL 0、合宪自检 PASS；未改产品代码、不打包不部署不动安装版与用户数据。',
  files,
};
fs.writeFileSync(R + '学业工作台/收件箱/20261227-主线-技能分包收口/manifest.json', JSON.stringify(manifest, null, 2) + '\n', 'utf8');
const bad = files.filter((f) => {
  const buf = fs.readFileSync(R + f.path);
  return buf.length !== f.bytes || crypto.createHash('sha256').update(buf).digest('hex') !== f.sha256;
});
console.log(JSON.stringify({ files: files.length, bad: bad.length }));