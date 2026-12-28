---
name: sz-lab-boundary-freeze
description: 实验室项目群（P-310）边界与接口冻结：把 P-311—P-317 子项目范围/输入/输出/验收与 K-01—K-06 共用内核接口写成冻结表，并整理力的合成等深链候选。用于实验室分层、K 接口冻结、子项目首棒（触发：实验室边界、K-01、lab boundary）。
---

# sz-lab-boundary-freeze · 实验室边界与接口冻结

- 项目号：P-310（巧传成范 P-300 下，项目群）
- 成熟度：草稿（1 次试跑：p310-boundary-drafter / r2 两轮草案，未验收）
- 何时用：要给实验室 7 个子项目划边界；要冻结 K-01—K-06 共用内核接口；要给 P-311/P-312/P-316 发首棒；要提供「力的合成」等深链时。

## 输入
- `应用/zones/lab/README.md`、`应用/contracts/lab-modules.json`（v3）、`应用/zones/lab/plugin.json`（hashRoutes）
- `立项卡/P-310.md`—`P-317.md`、`状态/P-310.json`—`P-317.json`
- `盘点/LAB架构完善包-检查报告-20261227.md`（候选未验收，只作输入）
- `回执/P-205/unitId-targetId-map.json`、`力的合成和分解-第一条链.md`、`接口需求-节上下文与深链.md`（R-04、R-06）

## 输出
- 边界表：P-311—P-317 各「范围 / 输入 / 输出 / 不做什么 / 独立验收判据」（附立项卡依据）
- K-01—K-06 接口表（接口名、签名草案、调用方、落位文件、现状 已有/待建/待核）
- 力的合成深链候选表（`lab-anchor` `<page>#<hash>`，逐条 status）
- 统一实验目录与深链清单 v0 骨架（expId/subject/title/targetId/params/status）
- 子项目首棒要点（P-311/P-312/P-316/P-315）

## 工作流步骤
1. 读 README / 契约 / 检查报告，记录现状数字（103 卡、55 场景、18 交互台＋69 模式、24 模型、数学 24 模块、全真 15 分区＋19 站点）。
2. 逐子项目写边界五栏，标「卡依据（立项卡行号）」；卡未明文写「待核」。
3. 冻结 K-01—K-06：每项写签名草案、调用方、落位文件、现状；注明与 P-205 命名空间不冲突。
4. 深链对齐 P-205：`#equilibrium`＝共点力动态平衡拓展（非本体力合成）；`#WL-06`、`#exp-WL-06` 可用；无配套不硬塞。
5. 写首棒要点（含 R-04：保留 `#equilibrium`、补 `hashRoutes #exp-WL-06`、新 hash `#parallelogram`；R-06：数学演示 `#explog` 登记 `lab-math`）。
6. 出 v0 目录骨架与 5 个 lab 入口归属（lab-catalog / lab-phy / lab-chem / lab-bio / lab-model）。

## 自动化命令
- `node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check`
- 人工核：`grep -n "hashRoutes" 应用/zones/lab/plugin.json`

## 数据反馈字段
`成功/失败`、`卡点`、`样例`（边界表/接口表路径）、`耗时`、`下一步`。

## 来源借鉴与许可
- 内部依据：README、lab-modules 契约 v3、LAB 检查报告、P-205 映射表与 R-04/R-06。开源：已查无直接可并入组件，写「已查无合适，不硬凑」。

## 验收命令
- 7 份边界齐全且有卡依据；K-01—K-06 六项齐全（签名/调用方/落位/现状）；深链候选 ≥3 条带文件:行号；目录 v0 骨架字段齐；首棒要点齐。

## 常见坑
- 把 LAB 完善包（候选、未验收）当既成事实；把 `#equilibrium` 当「力的合成」本体演示；把全真重做一遍；用 `sectionId` 而不是 `from=<unitId>`；未冻结就发首棒。
