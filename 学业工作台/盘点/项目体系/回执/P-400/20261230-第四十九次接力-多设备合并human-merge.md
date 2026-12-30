# 会话回执 · 2026-12-30 · 法依程式大项目第四十九次接力（人的系统多设备合并 human-merge：12 用例 + 并入 check-human 9/9）

- 项目号：P-400（法依程式·治理演化）→ 人的系统（落位与接入）
- 对话：法依程式-大项目（常驻大窗）
- 子智能体：本轮不新开（合并脚本 + 自测，主对话直做）
- 开工三行：我是谁＝法依程式-大项目统筹（P-400）；有没有下一棒＝有（用户口径「不同设备、不同用户，不同记录，保护隐私不串」的落点）；是否先开子智能体＝否
- 用户口径落实：先想方案（缺口：同 userId 两台设备的导出件没有合并工具；总装拍板「以后多设备再议」但 P-400 可先出只读合并草案）→ 先写规则再动手

## 五步三刀声明

- 定边界：只写 `回执/P-400/deliverables/人的系统-落位与接入-20261229/`（human-merge.mjs、selftest-human-merge.mjs、使用说明、README）、`subagents/p400-human-validators/`、`治理一键复核/`、本回执、状态、台账；不写数据根、不写 `应用/`。
- 拆结构：3 件 = 合并函数 `mergeExports(inputs)`（纯函数）｜CLI（`<out> <in...> [--strict]`）｜自测 12 用例（去重/冲突/排序/分类计数/跨用户拒绝/可导入/严格模式）。
- 找接口：输入/输出均为 `shouzhong/human-record/v0.2` 导出件 → 输出可直接 `human-store.mjs import`；冲突行给 `fields`（差异字段）；`device` 不参与同内容比较（同一条记录两台设备 device 不同）。
- 看反馈：`selftest-human-merge` 12/12；`selftest-human-pipeline` 12/12；`selftest-human-store` 12/12；`check-human` 9/9；`check-governance` 9 行（HUMAN-VALIDATORS 9）；`relay-dispatch --check` PASS；`合宪自检` pass=true。
- 算权衡：冲突默认保留 ts 较晚者（并列取先输入），并全部列出冲突字段；`--strict` 时冲突 → exit 1 让用户先看；跨 userId 直接报错且不写输出（防串桶优先于便利）。

## 9 字段回执

| 字段 | 内容 |
| --- | --- |
| 包号 | P-400-四十九次接力-20261230 |
| 渠道 | 商汤小浣熊 · 法依程式-大项目（常驻大窗） |
| 交付时间 | 2026-12-30 |
| 应交付条数 | 1 项（多设备合并 + 自测）+ 回执/状态 |
| 实交付条数 | 6 件（human-merge.mjs、selftest-human-merge.mjs、使用说明 4.5 节、README、check-human 第 9 子、治理 README）+ 回执/状态/台账 |
| 自检结果 | PASS：`selftest-human-merge` 12/12；`selftest-human-pipeline` 12/12；`selftest-human-store` 12/12；`check-human` `{"ok":true,"passed":9,"total":9}`；`check-governance` exit 0（9 行，HUMAN-VALIDATORS 9）；`relay-dispatch --check` PASS；`合宪自检` pass=true |
| 未过项清单 | 合并只做「导出件 ↔ 导出件」；数据根目录直接合并留待多设备真实出现；外部 SE-GATE 行仍因 `提案/P-100-写窗冲突.md` fail 1（已登记） |
| 复核人 | P-400 主对话；非独立验收线终审 |
| 依据版本 | 第四十二次接力（human-signal v0.2 / weekly v0.2）；human-store v0.1；用户口径「不同设备、不同用户不串」 |

## 1. 本轮完成什么

- **human-merge.mjs**：`mergeExports(inputs)` 纯函数 + CLI；规则：同 userId（跨 userId 报错 exit 1 且不写输出）、按 id 去重（device 不参与比较）、同 id 不同内容算冲突（保留 ts 较晚者，并列取先输入，列出差异字段）、输出按 ts 升序、`deviceId=merged` 且保留每条原 `device`、`--strict` 冲突 exit 1。
- **selftest-human-merge.mjs** 12 用例：A+B 8 条→5 条、重复 1、冲突 2、冲突字段 title、并列取先输入、ts 晚者胜、排序、分类计数 state 4 / plan 1、跨 userId 拒绝且不写文件、合并件可被 `human-store import`（5/5）、`--strict` 有冲突 1 / 无冲突 0、deviceId=merged 与原 device 保留。
- **文档**：使用说明 v0.3 加 §4.5 多设备；README 加 2 行。
- **并网**：`check-human.mjs` 第 9 子 → 9/9；治理 README HUMAN-VALIDATORS 描述更新。

## 2. 证据在哪

- `回执/P-400/deliverables/人的系统-落位与接入-20261229/human-merge.mjs`、`selftest-human-merge.mjs`、`使用说明-人的系统与迷茫入口-v0.3.md`、`README.md`
- `回执/P-400/subagents/p400-human-validators/check-human.mjs`、`result.json`

## 3. 验证命令与结果

| 命令 | 结果 |
| --- | --- |
| `node …/人的系统-落位与接入-20261229/selftest-human-merge.mjs` | exit 0；`{"passed":12,"total":12}` |
| `node …/人的系统-落位与接入-20261229/selftest-human-pipeline.mjs` | exit 0；12/12 |
| `node …/人的系统-落位与接入-20261229/selftest-human-store.mjs` | exit 0；12/12 |
| `node …/subagents/p400-human-validators/check-human.mjs` | exit 0；`{"ok":true,"passed":9,"total":9}` |
| `node …/治理一键复核/check-governance.mjs` | exit 0；9 行 ok（HUMAN-VALIDATORS 9） |
| `node 学业工作台/盘点/项目体系/relay-dispatch.mjs --check` | PASS |
| `node 学业工作台/法/执行器/合宪自检.mjs --json` | pass=true |

## 4. 未完成 / 边界

- 只合并导出件；不直接读写数据根（未获当次口令）。
- 外部 SE-GATE fail 1 不属本窗。

## 5. Git 存档

- 只 `git add` 本轮路径：`回执/P-400/deliverables/人的系统-落位与接入-20261229/`（human-merge、selftest、使用说明、README）、`subagents/p400-human-validators/`、`deliverables/治理一键复核/`、`subagents/_子智能体台账.md`、本回执、`状态/P-400.json`；不 `git add -A`。
- 本轮提交：`da0f3417`（P-400 第四十九次接力）。
- commit 短哈希：`da0f3417`（本回执补记短哈希后另作一次只含回执的小提交）。

## 6. 五项原则验收表

| 层 | 原则 | 依据是否成立 | 证据 | 档位 |
|---|---|---|---|---|
| 一、目的层 | 实用性 | 是 | 两台设备各记各的，一条命令合并并指出冲突 | 2 |
| 二、体系层 | 体系化 | 是 | 导出件 schema 不变 → 合并件可直接 import | 2 |
| 三、模块层 | 模块化 | 是 | 纯函数 + CLI + 自测独立 | 2 |
| 四、集成层 | 一体化 | 部分 | 未接页面/数据根直读 | 1 |
| 五、保障层 | 工程化 | 是 | 12 用例 + 跨用户拒绝 + 9/9 并网 | 2 |

**缺口与下一动作**：下一轮做录入器 v0.3（集成迷茫自查入口）或收口复核；C-02/C-03 待用户真实记录。

## 7. 开源借鉴卡

| 层 | 名称 | 查了什么 | 命中 | 借用级别 | 借哪一块 | 落盘位置 |
| --- | --- | --- | --- | --- | --- | --- |
| 小模块 | human-merge | 无外部代码 | 无 | L5 | 不借用 | 不适用 |

## 8. 状态块

| 字段 | 内容 |
| --- | --- |
| 已用编号 | 沿用 |
| 已定粒度 | 合并规则 5 条；自测 12 例；校验汇总 9 子 |
| 已用词表 | 五步三刀、多设备合并、冲突、去重、串桶 |
| 已定边界 | 只写 P-400 回执/deliverables/subagents/状态；不写数据根、应用、内容 |
| 对齐声明 | 对齐用户「不同设备/不同用户不同记录、隐私不串」口径、总装拍板「以后多设备再议」、闸门 v0.2 |
