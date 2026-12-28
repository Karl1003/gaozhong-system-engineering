---
name: sz-lab-shared-kernel
description: P-311 实验室共用内核 K-01—K-06 接口盘点与契约冻结（草稿）。用于盘点应用/zones/lab 共用模块、核 K-01—K-06 落位与签名、出 K-06 迁移清单校验草案；触发词：实验室共用内核、K-01—K-06、接口清单、lab shared kernel、kernel contract。
---

# sz-lab-shared-kernel（P-311 · 草稿）

- 项目号：P-311（实验室共用内核，L3，隶属 P-300 巧传成范）
- 成熟度：**草稿**（仅首棒试跑 1 次，未达「可交接」的 ≥3 次连续稳定）
- 输入：`应用/zones/lab/README.md`、`应用/zones/lab/` 共用模块（只读头部/导出名）、`回执/P-310/边界与接口冻结-v2.md` §2/§5.1、`调度/P-311.md`
- 输出：`K-01-K-06-接口清单.md`（接口 v1 ＋ 共用模块盘点表 ＋ 重复实现清单 ＋ 待核结论）、`check-catalog-migration.draft.mjs`

## 工作流步骤

1. 读调度件与冻结 v2 §2，确认 K-01—K-06 六项与三态口径（已有/待建/待核）。
2. 用 `search_files`/`grep` 收集 `window.*` 导出与行号证据（`grep 'window\.[A-Za-z0-9_]+\s*='`），**只读头部/导出名，不通读实现体**。
3. 逐项写接口表：落位文件（文件:行号）→ 导出/入口名 → 签名草案 v1 → 调用方（P-312—P-316）→ 现状三态。
4. 出共用模块盘点表（文件 + 导出证据 + 角色 + 归哪个 K）。
5. 出重复实现清单：每条带证据；未逐行比对一律标「待核」，不写结论。
6. 核待核项：`dist/`、`k01/*.js`、`panel-graph.js`、K-03 注册文件、`check-lab-contract.mjs`、103 卡权威文件——逐项写「已核 / 待核＋证据」。
7. 落 K-06 schema 草案与校验脚本草案；写回执（验收判据逐项对照 ＋ 状态块）；只写 `回执/P-311/`。

## 自动化命令

- 主对话代跑：`node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check`
- K-06 草案校验器：`node "回执/P-311/check-catalog-migration.draft.mjs" [迁移清单.json]`

## 数据反馈字段

`kInterfaceId`（K-01—K-06）、`state`（已有/待建/待核）、`evidence`（文件:行号）、`callers`、`signatureDraft`、`blocker`

## 来源借鉴与许可

`sourceRefs`：**已查无合适，不硬凑**（本轮无外部来源；全部证据来自本工程 `应用/zones/lab/` 既有文件与 P-310 冻结件）。

## 验收命令

见上「自动化命令」；本 SKILL 自身验收＝接口清单六项齐全、每条重复点带证据或标待核、回执状态块五字段齐全。

## 常见坑

- 只读导出名不等于读完实现：重复点不要写成结论，标「待核」。
- `full-lab-physics.js:3` 常量写 `g:9.8` 且无 unit/source 字段：门面 `LabConst.get` 需补 unit/source，勿写成「已有」。
- 调度与本棒任务书的 Skill 名不一致（`sz-lab-kernel-contract` vs `sz-lab-shared-kernel`）：交主对话裁定，不自行双写。
- 子智能体只写 `回执/P-311/`，不改 `状态/P-311.json` 与产品文件。
