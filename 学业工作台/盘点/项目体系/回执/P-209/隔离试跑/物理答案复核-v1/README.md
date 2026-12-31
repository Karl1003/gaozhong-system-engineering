# 物理 15 题答案复核（隔离备料 v1）

- 原题库只读：`学业工作台/content/quiz/banks/gk2026-hb-WL.json`，SHA-256 `f507f08c7af2a5cf7f271773af7997ebffcef27ee435993aa2b45156c07978a8`（未修改）。
- 复核后数据：`data/gk2026-hb-WL.verified.json`（15 题，含补入的第 7 题；`verification` 块记录来源与修正清单）。
- 复核表：`答案复核表.md`。
- 复核方式：逐题自解 + 2026 湖北卷物理官方答案页（PDF/两个公开解析站点）交叉核对；所有 15 题答案以官方答案页为准。
- 主要修正：补第 7 题（B）；Q8 C→AC；Q9 CD→BD；Q11（3）7.0×10⁻⁶→6.4×10⁻⁶；Q15（3）补全官方三段不等式；Q1 题干核反应式按官方题面校正（答案 D 不变）；Q14（2）写法归一；Q11、Q12 题干合完整且 options 清空。
- 验收：`node build.mjs && node verify.mjs` → `PHYSICS_VERIFY_PASS 27/27`。
- 边界：不改 `content/`、`应用/`、`法/`、`项目总表.json`、P-200；不部署、不打包。
