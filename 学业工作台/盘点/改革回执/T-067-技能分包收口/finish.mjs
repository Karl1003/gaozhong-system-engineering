import fs from 'node:fs';
const R = 'E:/高中系统工程/';
const lockPath = R + '本地AGENTS/工作总线/锁表.md';
let lock = fs.readFileSync(lockPath, 'utf8');
const rowRe = /^\| ML-20261227-27 \|.*$/m;
if (!rowRe.test(lock)) throw new Error('lock row missing');
const newRow = '| ML-20261227-27 | 技能分包收口（T-067）：`dev-quality-kit` 登记进 `本地AGENTS/skill-packs.json`（core-engineering 核心工程包），更新分包清单日期，清掉 `check-all` 契约项唯一 FAIL（dev-quality-kit 未归包），同步活跃文档当前基线为 check-all 28/28 PASS；不打包、不部署、不动安装版与用户数据 | `本地AGENTS/skill-packs.json`、`本地AGENTS/工具/build_capability_catalog.py`、`本地AGENTS/能力总目录.{md,csv}`、`本地AGENTS/.skills/platform-skill-router/SKILL.md`、`本地AGENTS/{现在.md,重启包.md,接手卡.json,工程现状.md,上下文入口.md,决策台账.md}`、`学业工作台/盘点/{改革成果验收清单-20261226.md,改革执行台账-20261224.md,改革接力台/*}`、`学业工作台/{更新日志.md,规划/治理索引.md}`、`收件箱/20261227-主线-技能分包收口/`、`盘点/改革回执/T-067-技能分包收口/`、总控台/锁表/流水 | 已释放（2026-12-27 09:10） | PASS：check-engineering-contract 100/0（38/38 技能全部入包）、check-modules PASS（五项 5/5＋体系化缺口 0＋16 节点/28 闸门）、check-architecture 29/0、check-all 28/28 FAIL 0、合宪自检 PASS；能力总目录 413 条/项目技能 38；未改产品代码、不打包不部署不动安装版与用户数据 |';
lock = lock.replace(rowRe, newRow);
fs.writeFileSync(lockPath, lock, 'utf8');

fs.appendFileSync(R + '本地AGENTS/工作总线/总控台.md', '\n> 2026-12-27 09:10 A 登记：主线 T-067 / ML-20261227-27 技能分包与目录收口落地——`dev-quality-kit` 登记进 `本地AGENTS/skill-packs.json` 的 `core-engineering`（核心包 14→15），`build_capability_catalog.py` 与 `能力总目录.md/.csv` 同步（项目技能 37→38、总条目 412→413），`platform-skill-router` 描述计数同步；`check-engineering-contract` PASS 100/0、`check-modules` PASS、`check-architecture` 29/0、`check-all` **28 项 28/28 PASS**（原唯一 FAIL 已清）；未改产品代码、不打包不部署不动安装版与用户数据；写令牌 ML-20261227-27 已释放；留痕 `收件箱/20261227-主线-技能分包收口/` 与 `盘点/改革回执/T-067-技能分包收口/`。\n', 'utf8');

const flow = R + '本地AGENTS/工作总线/流水.jsonl';
fs.appendFileSync(flow, JSON.stringify({ event: 'mainline-fix-landed', by: '主线(A 总控与施工)', ts: '2026-12-27T09:10:00+08:00', summary: 'T-067 落地：dev-quality-kit 登记进 本地AGENTS/skill-packs.json 的 core-engineering（核心包 14→15），build_capability_catalog.py 补中文名并重生成 能力总目录.md/.csv（项目技能 37→38、总条目 412→413），platform-skill-router 描述同步；check-engineering-contract PASS 100/0、check-modules PASS、check-architecture 29/0、check-all 28/28 PASS（原唯一契约项 FAIL 已清）；同步现在/重启包/接手卡/工程现状/上下文入口/决策台账/更新日志/治理索引/验收清单/接力台/状态-主线/文件与分工/改革执行台账；不打包不部署不动安装版与用户数据' }) + '\n', 'utf8');
fs.appendFileSync(flow, JSON.stringify({ event: 'mainline-write-token-release', by: '主线(A 总控与施工)', ts: '2026-12-27T09:10:00+08:00', summary: '释放 ML-20261227-27；留痕 收件箱/20261227-主线-技能分包收口/ 与 盘点/改革回执/T-067-技能分包收口/；停点=T-044..T-067已落地，ML-20261226-04..25、ML-20261227-26..27已释放，check-all 28/28 PASS；等用户审阅 T-065/T-066 架构成果与验收清单，OK 后再更新守中致通；下一棒按用户架构反馈继续加码（候选：架构层下一切口、新增44篇注译/句式/朗读分批、U-94）' }) + '\n', 'utf8');
console.log('bus updated');