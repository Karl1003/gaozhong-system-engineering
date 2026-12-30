# 治理一键只读复核 · 使用说明（第十九次接力 · 2026-12-29）

> 位置：`回执/P-400/deliverables/治理一键复核/`
> 性质：只读汇总脚本 + 总表；**不改** 任何产品/content/法/状态

## 1. 是什么

`check-governance.mjs` 依次运行 9 个只读子脚本并汇总成一张表（第二十九次接力扩到 6 个；第四十一次扩到 7 个；第四十六次扩到 8 个；第四十七次扩到 9 个）：

| 子脚本 | 覆盖 | 目录 |
| --- | --- | --- |
| `p403-p0-rerun/check-p0.mjs` | P-403 P0 四项（tables id 唯一 / 版本落后 / 计数两套 / check-state） | `subagents/p403-p0-rerun/` |
| `p402-p210-pending/check-pending.mjs` | P-402/P-210 8 条待核接口本地核验 | `subagents/p402-p210-pending/` |
| `p405-handoff-check/check-handoff.mjs` | P-405 移交单 21 项落地状态 | `subagents/p405-handoff-check/` |
| `p404-prereq-check/check-prereq.mjs` | P-404 第 9/13/3/15/17 项前置条件 | `subagents/p404-prereq-check/` |
| `系统工程改造-20261229/check-se-declaration.mjs` | 系统工程声明闸门（新卡 2026-12-30 起强制、旧卡 legacy） | `deliverables/系统工程改造-20261229/` |
| `p400-proposal-ledger/check-ledger.mjs` | 提案受理台账（7 份提案：五步三刀/命令/受理方） | `subagents/p400-proposal-ledger/` |
| `p400-human-validators/check-human.mjs` | 人的系统 / P-406 校验：计划心理卡 13 张、方法卡 6 张、交叉引用 5 项、推荐自测 7/7、落盘自测 12/12、信号/周报联调 12/12、迷茫入口原型 10 项、案例台账 12 项、多设备合并 12 例 | `subagents/p400-human-validators/` |
| `p400-patch-queue/check-patch-queue.mjs` | 可合入 patch 队列（Q1—Q6：源件存在、依赖顺序、验收命令脚本存在、回滚点、done 证据） | `subagents/p400-patch-queue/` |
| `p400-skill-check/validate-skill-draft.mjs` | Skill 草案自验（2 份：frontmatter/10 节/无废件/草案位/描述预算）+ `.skills` 基线 `pack-skills --validate` | `subagents/p400-skill-check/` |

## 2. 怎么跑

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-400\deliverables\治理一键复核\check-governance.mjs"
```

- 退出码 0；输出 JSON（`rows[].ok / items / summary / verdicts`）并写本目录 `result.json`。
- 只读：不修改任何项目文件；子脚本各自写自己的 `result.json`（同内容覆盖）。

## 3. 验收命令（本接力）

| 命令 | 预期 |
| --- | --- |
| `node 学业工作台/盘点/项目体系/回执/P-400/deliverables/治理一键复核/check-governance.mjs` | exit 0；9 行 `ok:true` |
| `node 学业工作台/盘点/项目体系/relay-dispatch.mjs --check` | PASS（50/249/46/0） |
| `node 学业工作台/法/执行器/合宪自检.mjs --json` | `pass: true` |

## 4. 数据反馈字段

- 每行：`key`（P403-P0 / P402-P210 / P405-HANDOFF / P404-PREREQ / SE-GATE / PROPOSAL-LEDGER / HUMAN-VALIDATORS / PATCH-QUEUE / SKILL-DRAFT）、`ok`、`exit`、`items`、`summary`、`verdicts`。
- 复用：下次接力直接跑本脚本即可得到「治理复核总表」，无需重写。

## 5. 状态块

| 字段 | 内容 |
| --- | --- |
| 已用编号 | 无 |
| 已定粒度 | 9 子脚本 → 1 总表 |
| 已用词表 | 一键复核、只读汇总、总表、verdicts |
| 已定边界 | 只读；只写 `deliverables/治理一键复核/` 与子目录 result.json |
| 对齐声明 | 汇总第十四至十七次接力只读复核 |
