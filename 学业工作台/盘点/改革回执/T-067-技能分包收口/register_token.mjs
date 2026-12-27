import fs from 'node:fs';
const R = 'E:/高中系统工程/';
const lockPath = R + '本地AGENTS/工作总线/锁表.md';
const ctrlPath = R + '本地AGENTS/工作总线/总控台.md';
const flowPath = R + '本地AGENTS/工作总线/流水.jsonl';
const fmt = (cells) => '| ' + cells.join(' | ') + ' |';
const lockRow = fmt([
  'ML-20261227-27',
  '技能分包收口（T-067）：`dev-quality-kit` 登记进 `本地AGENTS/skill-packs.json`（core-engineering 核心工程包），更新分包清单日期，清掉 `check-all` 契约项唯一 FAIL（dev-quality-kit 未归包），同步活跃文档当前基线为 check-all 28/28 PASS；不打包、不部署、不动安装版与用户数据',
  '`本地AGENTS/skill-packs.json`、`学业工作台/盘点/改革成果验收清单-20261226.md`、`学业工作台/盘点/改革接力台/*`、`学业工作台/盘点/改革执行台账-20261224.md`、`学业工作台/更新日志.md`、`学业工作台/规划/治理索引.md`、`本地AGENTS/{现在.md,重启包.md,接手卡.json,工程现状.md,上下文入口.md,决策台账.md}`、`收件箱/20261227-主线-技能分包收口/`、`盘点/改革回执/T-067-技能分包收口/`、台账/状态/总控台/锁表/流水',
  '写入中（2026-12-27 08:52）',
  '待验：skill-packs.json 合法且 dev-quality-kit 入包、check-engineering-contract 0 FAIL、check-all 28/28 PASS、check-modules PASS、回执 manifest bad 0'
]);
fs.appendFileSync(lockPath, lockRow + '\n', 'utf8');
fs.appendFileSync(ctrlPath, '\n> 2026-12-27 08:52 A 登记：主线 T-067 / ML-20261227-27 技能分包收口：把 `dev-quality-kit` 登记进 `本地AGENTS/skill-packs.json` 的 core-engineering 核心工程包，清掉 check-all 契约项唯一 FAIL；写入中，完成后回报。\n', 'utf8');
fs.appendFileSync(flowPath, JSON.stringify({ event: 'mainline-write-token', by: '主线(A 总控与施工)', ts: '2026-12-27T08:52:00+08:00', summary: '登记写令牌 ML-20261227-27 → T-067 技能分包收口：dev-quality-kit 入 skill-packs.json core-engineering，清掉 check-all 唯一 FAIL；范围 skill-packs.json、验收清单/主线状态/更新日志/规划/收件箱与回执；不打包不部署不动安装版与用户数据' }) + '\n', 'utf8');
console.log('token registered');