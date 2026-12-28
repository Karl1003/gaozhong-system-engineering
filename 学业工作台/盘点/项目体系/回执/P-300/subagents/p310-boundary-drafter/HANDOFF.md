# HANDOFF · p310-boundary-drafter · 第 1 轮

- 状态：完成
- 本轮完成：
  - P-310 边界与接口冻结 v1 草案：P-311—P-317 七份边界表（范围/输入/输出/不做什么/独立验收判据）；K-01—K-06 接口表（接口名/签名草案/调用方/落位文件/现状）；力的合成深链候选 6 条（带文件:行号＋targetId＋params）；统一实验目录与深链清单 v0 骨架（expId/subject/title/targetId/params/status）＋5 个 lab 入口归属；P-311/P-312/P-316 首棒要点各 8 条（含验收判据）；待核 8 项；状态块。
  - 补充核验：`学业工作台/content/toolbox/registry.json` L21-77 确认 5 个 `lab-*` 入口（lab-catalog / lab-phy / lab-chem / lab-bio / lab-model）与 embed 路径，无「数学演示」条目；`phy-equilibrium.js` L7-8 确认 equilibrium 五模式键 `triangle / lami / similar / circle / clothesline`。
- 产物路径：
  - `回执/P-300/subagents/p310-boundary-drafter/P-310-边界与接口冻结-v1-草案.md`
  - `回执/P-300/subagents/p310-boundary-drafter/HANDOFF.md`
- 未完成与下一步（交主对话）：
  - 本子智能体写权只到 `回执/P-300/subagents/p310-boundary-drafter/`；未写 `回执/P-310/边界与接口冻结.md`、`调度/P-311/312/316.md`、`状态/P-310.json`，需主对话复核后落正式位。
  - 未读 P-313/P-314/P-315/P-317 立项卡（任务只许读 4 张卡），其边界为推断并标「待核（以立项卡为准）」，请主对话按卡补齐元素级验收。
  - 待核项 8 条见草案 §6：`zones/lab/dist/` 是否存在、`k01/*.js`、全真 `#chem/#bio/#phy` 实测、题图 scenarios 全表与 103 卡权威文件、K-02 落位文件与签名、K-06 校验脚本路径、`lab-math` 是否补登记、`分步演示` 参数单位与 `数学演示#vector` 参数 schema、目录页 `@info-<module>` 可达性。
  - 下一棒：主对话合并草案 → 落 `回执/P-310/边界与接口冻结.md` v1.0 与 `调度/P-311/312/316.md` → 发首棒；P-312-E05 稳定深链清单由 P-312 首棒产出。
- 下一句续跑提示词：
  ```
  继续做 p310-boundary-drafter，不要重新开题。
  先读：回执/P-300/subagents/p310-boundary-drafter/HANDOFF.md 与 P-310-边界与接口冻结-v1-草案.md。
  本次只补：<主对话指定的待核项，如：补读立项卡 P-313/P-314/P-315/P-317 并补齐其边界表；或实测 全真 #chem/#bio/#phy 深链与 分步演示 参数单位>。
  写权不变：只写 回执/P-300/subagents/p310-boundary-drafter/ 草案，不改正式状态、总表、产品、法、content。
  做完更新 HANDOFF.md 与 manifest；回 12 行内：状态（完成/待续）/ 产物路径 / 未完成与下一句续跑提示词。
  ```
