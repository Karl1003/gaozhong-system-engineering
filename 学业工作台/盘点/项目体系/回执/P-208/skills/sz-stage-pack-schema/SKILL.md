# Skill 草案 · sz-stage-pack-schema

- 用途：阶段包只存一份、只算一次；换阶段 = 换一个 `stage-pack` 文件，不写死在入口或视图。
- 必填：`id/name/phase/version/updatedAt/window{start,end}/examDate/scope.sections/passLine/budget/weekPlan/tripwires(TW-01..04)`。
- 读取：`getStagePack(packId, today)`；所有「是否在窗口内、距考试日几天」由调用方传入 `today` 计算。
- 禁止：视图里写死考试日、容量档位、过关线缺省值；回炉/今日计划结果不写回阶段包。
- 校验：`node 回执/P-208/check-stage-pack.mjs`。
- sourceRefs：`应用/data/stage-pack.js:14-18,51,66-69,118-122`；`应用/data/final-exam.js:15-16,75-79`；`应用/src/stage-pack.js:155-156,229-230`；`应用/src/schedule-engine.js:206`；`应用/src/today-start.js:13`；`stage-pack.schema.v0.json`。