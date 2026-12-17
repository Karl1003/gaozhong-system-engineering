---
name: workbench-evolve
description: 学业工作台的自我进化循环：收工复盘、每周批次规划、问题聚类、指标对比、反馈扫描、提案与受控 Skill 升级/回滚。当用户说「复盘」「下一步做什么」「自进化」「把经验做成能力」「这周该改什么」「别再重复踩坑」，或一轮交付完成后要决定下一批改动时使用。
---

# 学业工作台 · 自我进化

## 循环

观测 → 聚类 → 评分 → 立批 → 执行 → 验收 → 记账 → 改 Skill → 下一轮观测。

一轮只做一批，一批不超过 3 件；做完必须有数字。先做局部闭环：**自动观测与提案 → 人工/MainAgent 确认 → 受控应用与回滚 → 运行记录验证**；不自动改写规则，不自动部署。

## 1. 观测

```powershell
cd E:\高中系统工程
node 本地AGENTS\.skills\workbench-evolve\scripts\evolve-scan.mjs
node 本地AGENTS\.skills\workbench-evolve\scripts\evolve-scan.mjs --no-write   # 只看不落盘
```

扫描写入两处产物（同一实现的两种视图）：

- 机器快照：`学业工作台\工作台账\进化扫描.json`（信号、指标、提案、已应用状态）
- 人读报告：`学业工作台\应用\docs\反馈与提案.md`

扫描七类信号：

1. `学业工作台\工作台账\未完成.md` 的 `[开]` / `[半]` 项；
2. `学业工作台\工作台账\人机连接\*.md` 的**未关闭**问题件（带 `关闭：` 的计入已关闭，不再算待处理）；
3. `学业工作台\工作台账\学习记录\记录.jsonl` 的真实学习反馈与 `study-report.mjs --no-write` 的三项转化指标（闭环率/首次正确率/D7 保持率；空样本写 `n/a`，不造数）；
4. `学业工作台\工作台账\工作流运行.jsonl` 的失败、警告、慢步骤与重复失败；
5. 体量：`src/data.js`、`src/app.js`、工具站 `app.js`；
6. 七项原则 Skill（`principle-*`，含 `principle-engineering`）是否存在、最近变更日期；
7. Skill 文档旧口径漂移（原则数、闸门数、旧验收数字等）与 `Skill变更.jsonl` 已应用提案。

## 2. 聚类与评分

按「同一真事」聚类，不按文件聚类。每件按三项打分，1–5：

- 真事收益：明天学习/交付是否更快或更省力；
- 证据强度：有复现、有数字、有失败样本；
- 改动半径：越小越优先，跨三模块以上的拆批。

总分相同，先做有闸门可验收的那件。只出现一次的问题件不立项，留在台账。提案只是候选，改哪条由主线按评分决定。

## 3. 立批

写 `学业工作台\规划\进化批次-YYYYMMDD.md`，只写四段：本批三件、每件判据、不做清单、回滚点。批次文件不写代码。

## 4. 执行与受控应用

- 工程/构建/闸门：`gaozhong-system-workbench`、`engineering-playbook`
- 视觉/动效/主题：`workbench-fx`
- 地图/板块/公式/课表：`workbench-bridge`
- 工作流/自动化：`workflow-automation`

每次改完至少跑对应专项脚本 + `check-all`；页面可见改动加真实浏览器截图。工作流用 `node scripts\run-workflow.mjs <id>` 跑并留运行记录。

### Skill 受控升级（唯一入口）

```powershell
cd E:\高中系统工程
node 本地AGENTS\.skills\workbench-evolve\scripts\apply-skill-change.mjs --list
node 本地AGENTS\.skills\workbench-evolve\scripts\apply-skill-change.mjs --apply 补丁.json --dry-run
node 本地AGENTS\.skills\workbench-evolve\scripts\apply-skill-change.mjs --apply 补丁.json
node 本地AGENTS\.skills\workbench-evolve\scripts\apply-skill-change.mjs --rollback <变更id> --dry-run
```

补丁是单次精确替换的 JSON 文件（一次只改一条规则、只改一个文件）：

```json
{
  "proposalId": "doc-drift-xxx",
  "target": "workbench-evolve",
  "file": "SKILL.md",
  "oldText": "原文中唯一的一段",
  "newText": "替换后的单条规则",
  "reason": "为什么改",
  "signal": "哪条扫描信号/真实反馈触发"
}
```

硬约束：

- `oldText` 必须恰好命中 1 次；`target` 只能是 `.skills/` 下的技能目录，`file` 不能越出技能目录。
- `proposalId` 若填写，必须存在于当前 `进化扫描.json` 且未应用；改了 Skill 后重跑 `evolve-scan`，提案自动标记 `applied`。
- 应用前备份到 `E:\高中系统工程-归档\YYYYMMDD-skill-evolve\`，记录写 `工作台账\Skill变更.jsonl`；回滚前核对哈希，当前文件被另行改动时拒绝覆盖。
- 应用后必须跑 `node 本地AGENTS\.skills\skill-packager\scripts\pack-skills.mjs --validate` 和对应专项闸门；不通过就回滚。

## 5. 验收与记账

- 判据未达成的件不能标完成，只能改判据或留 `[开]`。
- 结论写 `现在.md`；长期规则写 `决策台账.md`；遗留写 `未完成.md`；问题件关闭时在原文件末尾追加 `关闭：日期 · 改成了什么 · commit`。
- 一批结束跑一次 `evolve-scan`，把前后数字并排写进批次文件末尾。

## 6. 改 Skill

满足任一条件就改对应 SKILL，而不是只写台账：

- 同一故障第二次出现；
- 某条步骤连续两次被跳过；
- 新闸门/新脚本已经能替代人工检查；
- 实测数字推翻了 Skill 里的旧口径；
- 学习记录或用户反馈连续指向同一类「用不上、找不到、走不通」。

归属判断：

- 原则判据/入口/契约/模块边界/体量/单一实现/命名令牌/工程化 → 改对应的 `principle-practicality`、`principle-systematic`、`principle-modularity`、`principle-minimalism`、`principle-integration`、`principle-unification`、`principle-engineering`；每条只改对应那一个 Skill，并先跑它写的机检命令。
- 观测、评分、立批、验收、受控应用流程 → 改本 Skill 或本目录脚本。
- 可复用的工程/工作经验 → 先写 `engineering-playbook`。

改 Skill 也是交付物，要和代码同批提交；一次只改一条规则，改完在对应文件 `## 变更` 记一行日期、信号与原因。对应 Skill 的 `## 变更` 连续 30 天无新证据就检查是否该删旧规则，不为「保留以防万一」续命。

## 自进化阶段

| 级别 | 内容 | 现状 |
| --- | --- | --- |
| 局部 | 数据反馈自动扫描、提案、受控应用/回滚、应用后复核 | 已实现并由 `evolve-scan` + `apply-skill-change` 承担 |
| 全面 | 提案经自动判定与多重闸门后无人值守合并、部署 | 未开放；先积累运行样本，不冒进 |

## 不做

- 不为“架构更完整”立项；答不出「明天哪件真事更快」就不做。
- 不把一次性排障写成长期规则。
- 不同时开三条互不改判据的线。
- 不在没有补丁与回滚点的情况下自动改 Skill。

## 变更

- 2026-12-15：建立循环；扫描脚本首版，接入未完成、人机连接与体量三项信号。
- 2026-12-17：扫描扩展为六类信号（加入学习记录、工作流运行、原则 Skill 状态）；把原则类修改分流到六个 `principle-*` Skill。
- 2026-12-17（V4）：学习记录升级 `study-note/v2`，观测增加周报三项转化指标与 `#progress` 学情反馈；空样本写 n/a，不造数。
- 2026-12-17（自进化）：原则扩到七项；关闭问题件过滤；扫描写 JSON 快照与 `反馈与提案.md`；新增 `apply-skill-change.mjs` 受控补丁/回滚与 `Skill变更.jsonl`。