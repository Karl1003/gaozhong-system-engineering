# 治理一键只读复核 · 使用说明（第十九次接力 · 2026-12-29）

> 位置：`回执/P-400/deliverables/治理一键复核/`
> 性质：只读汇总脚本 + 总表；**不改** 任何产品/content/法/状态

## 1. 是什么

`check-governance.mjs` 依次运行 4 个只读子脚本并汇总成一张表：

| 子脚本 | 覆盖 | 目录 |
| --- | --- | --- |
| `p403-p0-rerun/check-p0.mjs` | P-403 P0 四项（tables id 唯一 / 版本落后 / 计数两套 / check-state） | `subagents/p403-p0-rerun/` |
| `p402-p210-pending/check-pending.mjs` | P-402/P-210 8 条待核接口本地核验 | `subagents/p402-p210-pending/` |
| `p405-handoff-check/check-handoff.mjs` | P-405 移交单 21 项落地状态 | `subagents/p405-handoff-check/` |
| `p404-prereq-check/check-prereq.mjs` | P-404 第 9/13/3/15/17 项前置条件 | `subagents/p404-prereq-check/` |

## 2. 怎么跑

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-400\deliverables\治理一键复核\check-governance.mjs"
```

- 退出码 0；输出 JSON（`rows[].ok / items / summary / verdicts`）并写本目录 `result.json`。
- 只读：不修改任何项目文件；子脚本各自写自己的 `result.json`（同内容覆盖）。

## 3. 验收命令（本接力）

| 命令 | 预期 |
| --- | --- |
| `node 学业工作台/盘点/项目体系/回执/P-400/deliverables/治理一键复核/check-governance.mjs` | exit 0；4 行 `ok:true` |
| `node 学业工作台/盘点/项目体系/relay-dispatch.mjs --check` | PASS（50/249/46/0） |
| `node 学业工作台/法/执行器/合宪自检.mjs --json` | `pass: true` |

## 4. 数据反馈字段

- 每行：`key`（P403-P0 / P402-P210 / P405-HANDOFF / P404-PREREQ）、`ok`、`exit`、`items`、`summary`、`verdicts`。
- 复用：下次接力直接跑本脚本即可得到「治理复核总表」，无需重写。

## 5. 状态块

| 字段 | 内容 |
| --- | --- |
| 已用编号 | 无 |
| 已定粒度 | 4 子脚本 → 1 总表 |
| 已用词表 | 一键复核、只读汇总、总表、verdicts |
| 已定边界 | 只读；只写 `deliverables/治理一键复核/` 与子目录 result.json |
| 对齐声明 | 汇总第十四至十七次接力只读复核 |
