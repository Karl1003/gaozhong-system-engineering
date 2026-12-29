# Skill 草案 · sz-today-single-source

- 用途：总览英雄区、今日任务、学情今日执行三处只读同一个 `todayPlan` 对象；禁止各自计算任务数。
- 输入：阶段包、`today`、`capacityMin`、到期回炉队列、当前 slice。
- 步骤：按 `R1→R2→R3→R4→R5` 排序装入 `items`（总分钟 ≤ `capacityMin`），其余入 `deferred`；输出带 `source{id,version}`。
- 校验：`node 回执/P-201/check-today-plan.mjs` 断言三处 `total/pending/dueCount` 相等。
- 边界：不写阶段包、不改判分；证据回写只改掌握状态，不重排当天已定任务。
- sourceRefs：`confirm-five-result.json`；`应用/src/today-start.js:223,231,301,304`；`stage-console.js:140,163,196`；`progress-status.js:103`；`todayPlan-contract-v0.md`。