---
name: science-interactive-model-pack
version: 1.0.0
description: |
  理科交互模型目录包——把任一理科知识点变成零外部依赖单文件 HTML
  交互模型的完整源层：任务书纲要、五型判型库、技术模板、自检兜底、范例。
  与 skill「science-interactive-model」构成"骨架 vs 完整"分工；
  与「systems-engineering-lens」在 M1 选型处互联（仅引用不复制）。
description_zh: "理科交互模型完整源层：判型库/模板/自检/范例，单文件 HTML 流水线 M1–M7。"
agent_created: true
display_name: "理科交互模型目录包"
author: WorkBuddy
trigger:
  - 交互模型
  - 判型
  - 模型模板
  - 自检机检
---

# 理科交互模型目录包（AI 入口）

本文件只给 AI 读。人类读者请读 README.md，不要读本节。

零、AI 执行协议
（一）判定提问类型（四类，判定不出按 A）
    A 要做一个交互模型 → 走 skill science-interactive-model 的 M1–M7；
      仅当需要模板代码或判型判据时才来读本包。
    B 查判型判据（某知识点该做哪种模型）→ 02-判型库.md 对应条目。
    C 要模板/绘图函数 → 03-技术红线与模板.md 对应节。
    D 查自检方法/兜底/机检 → 04-自检与兜底.md ＋ scripts/check_model.js。
    E 要范例复盘 → applications/01-第一批范例.md。
（二）最小读取路径（不得全量读包）
    A → skill 主文件即可，本包不读。
    B → 02 对应型的条目（判定＋骨架＋高映射），不读其他型。
    C → 03 第二节（HTML 骨架）或第三节（绘图函数），按缺什么读什么。
    D → 04 第一节（11 项自检）或第二节（兜底 12 条），机检直接跑脚本。
    E → 01-第一批范例 对应模型的复盘段。
（三）上下文预算铁律
    1. 一次只读一个文件的目标节，不连带相邻节。
    2. 需读第二文件先给已有结论再读，不静默续读。
    3. 读到目标内容即停。
（四）三条禁止
    1. 不现编：包内没有的判据/模板/函数，回"本包暂未收录"。
    2. 不跨层：源层 references 不混入具体学科知识点正文；
       学科映射只作为判型库的"高映射"索引存在。
    3. 不复制 systems-engineering 原文：所有引用只写一句依赖声明。
（五）输出前自检
    1. 判型编号（T-xx-nn）与自检编号（S-nn）引用自洽，无悬空编号。
    2. 产出 HTML 必须过 scripts/check_model.js 全绿才算交付。
    3. 模型档位遵守 01-任务书纲要 第三节（DeepSeek 日常/GLM·Kimi 升级）。

一、核心骨架（一行版，完整版在 skill science-interactive-model）
    红线 R-01~R-05 → 流水线 M1–M7 → 自检 S-01~S-11 → 兜底 F-01~F-12。
    M1 判型时引用 systems-engineering-lens「定义→定理→题型」，仅引用。

二、文件路由（按需读，不预读）
    编号规则/悬空检查　　　→ references/00-编号总表.md
    任务书纲要/模型档位　　→ references/01-任务书纲要.md
    判型判据/学科映射　　　→ references/02-判型库.md
    HTML 模板/绘图函数　　 → references/03-技术红线与模板.md
    自检方法/兜底全表　　　→ references/04-自检与兜底.md
    范例复盘　　　　　　　→ applications/01-第一批范例.md
    机检脚本　　　　　　　→ scripts/check_model.js

三、层次与范围
    源层 references/：判据/模板/规程，与具体学科无关，可复用。
    应用层 applications/：源层在高中理科的实践产物，仅作"怎么用"的范例。
    本包与 skill science-interactive-model 同源；
    skill 是运行时入口，本包是深查源层，二者编号一致。
