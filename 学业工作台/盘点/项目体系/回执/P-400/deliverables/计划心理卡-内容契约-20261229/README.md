# 计划卡 / 心理卡 · 内容契约与校验（第三十五次接力 · 2026-12-29）

> 写窗冻结期：不写 `content/`；本目录只放草案与校验脚本。

| 件 | 内容 |
| --- | --- |
| `validate-plan-psych.mjs` | 只读校验 04 数据件：计划卡 3 张 + 心理卡 13 张（2026-12-30 起；旧 8 张版作废），12 项断言（schema / 张数 / id 唯一 / 字段齐 / 边界含 12356 / 无越界词） |
| `content-contract-plan-psych.draft.json` | 内容契约草案：落位 `content/learning/plan-cards.json`、`psych-cards.json`；必填字段、枚举、id 规则、边界规则、禁止项、回滚 |

## 实跑

| 项 | 结果 |
| --- | --- |
| 正例 `node validate-plan-psych.mjs` | `{"ok":true,...}` 12 项 PASS，exit 0 |
| 反例 a：PSY-03 boundary 改成「非治疗」 | exit 1，`FAIL 每张心理卡 boundary 含 12356` |
| 反例 b：PLAN-02 id 改成与 PLAN-01 相同 | exit 1，`FAIL 计划卡 id 唯一且 PLAN-YYYYMMDD-NN` |
| 反例 c：PSY-01 notFor 写成「可以确诊焦虑」 | exit 1，`FAIL 无越界词（确诊/治愈/建议服药/你患有）` |

## 本轮数据修正

- 校验发现 8 张心理卡各自 `boundary` 只有「非治疗」，不含 12356；已把每张卡 `boundary` 统一为全局文案（非心理治疗、不诊断、不贴标签、不替代专业帮助；紧急资源 120/110/12356；持续两周以上情绪低落/失眠请转专业帮助），并加 `boundaryRev` 标记。
- 计划卡 `level` 实际取值 `stage` / `project`（提案里的「阶段/周/日/工程」→ 工程级对应 `project`；周/日级暂未用），校验枚举按实际取值。
