# HANDOFF · P-312 / P-315 运行态只读盘点（2026-12-29）

## 状态
已完成（只读盘点；产物已写盘）。未改产品、未跑 git、未打包、未联网、未开浏览器。

## 本轮完成
1. 物理：从 物理演示.html + phy-basics/phy-projectile/phy-pendulum/phy-circuit/phy-equilibrium/phy-problem/phy-exam/phy-graph(-config/-model) 提取 9 个台、5 个共点子模式、7 个题图场景、4 张图像卡、15 个教材实验的深链 hash、canvas 数与依赖脚本（audit.md §1）。
2. 缺陷核对：candidate-patch-phy-equilibrium.json 指出的缺陷**现状仍在**——`phy-equilibrium.js:448`（F）、`:449`（N）、`:450`（F 最小值）、`:453`（结论文案）仍为 `x.F/x.N/x.Fmin + ' N'`；根因是 `solve()` 的精确式分支（:93）在非特殊角返回字符串，且 `prodTrig` 回退 `E.format(G)` 对数值 G 走 `fromExact`→`int(0)`（lab-exact.js:33,92），故显示「0 sin 35°」。手算：F=10·sin35°/sin55°=7.0024≈7.00 N；N=10·sin20°/sin55°=4.1752≈4.18 N；F_min=10·sin35°=5.7358≈5.74 N（θ=55°）（audit.md §2）。
3. 数学：`MathLab.keys` 24 键逐键表（默认参数 / canvas / 深链 `#<key>` / 静态风险点），来源 math-lab.js:9,11-34,36-61,2993,3975-3985 与 数学演示.html:43-66,89…1234（audit.md §3）。
4. 未核项 7 条、建议 check 脚本 8 个（audit.md §4、§5）。

## 产物路径
- `学业工作台/盘点/项目体系/回执/P-300/subagents/20261229-p312-315-runtime/audit.md`
- `学业工作台/盘点/项目体系/回执/P-300/subagents/20261229-p312-315-runtime/HANDOFF.md`

## 未完成与下一步
- 未做浏览器运行态实测（只读代码）；§3 风险点均为静态推断。
- 未逐函数读 math-lab.js 的 24 个 `draw*`，越界参数是否 clamp 未核（见 audit.md §4.4）。
- 下一步（归主线/父级）：① 按 audit.md §2 落 candidate-patch（4 行）；② 落 §5 的 check 脚本并跑 `check-phy-equilibrium-numbers.mjs`（现应 FAIL）；③ 需运行态确认的项（数学越界 clamp、#phy-exam/#graph 动态 canvas）交验收线或主线开浏览器复核。

## 下一句续跑提示词
「读 `学业工作台/盘点/项目体系/回执/P-300/subagents/20261229-p312-315-runtime/audit.md` 与 HANDOFF.md，按 audit.md §2 对 phy-equilibrium.js:448-450,453 落补丁，落 §5 的 8 个 check 脚本并跑 `check-phy-equilibrium-numbers.mjs` 验收；只写回执与脚本，不改产品正文。」
