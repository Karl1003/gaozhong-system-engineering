# 针对性消化与吸收规范（2026-12-22）

> 定位：`课堂整理稿 → 知识包` 解决「存下来、可调用」；**消化与吸收**解决「这节课到底给我们的系统增加了什么、下一步怎么用」。
> 每节课在知识包校验通过后执行，产出 `absorption.json` + README「消化与吸收」段 + 样本库登记。不写 `study-backfill` 学习台账，不直接改 `content/`。

## 一、四层递进

| 层 | 动作 | 产物 | 判定 |
| --- | --- | --- | --- |
| 转化 convert | 把视频变成整理稿 + 五件套知识包 | `README/manifest/concepts/tables/examples/methods.json` | 字段闭合、校验通过 |
| 消化 digest | 用自己的话压缩成「一句主张 + 结构 + 边界 + 缺口」 | `absorption.json` 的 `digest` | 不看原视频能复述，且不丢适用条件 |
| 吸收 absorb | 挂到工程现成位置：概念卡 / 方法卡 / 表 / 例题映射 / 学习行动 / 图谱 | `absorption.json` 的 `absorb_targets`、`study_actions` | 每个目标有明确去向或标 `pending` |
| 回流 feedback | 自测、迁移任务、样本库记录、流程调整 | `self_test`、`transfer_tasks`、`样本库.md/json` | 能测出是否真懂；样本能反哺分型 |

**铁律**：没有消化吸收的包只算 `converted`，不算「已为本工程所用」；吸收不能编造视频里没有的结论，推断要标 `assistant_distilled`。

## 二、先定「吸收画像」

每条视频先写 `absorption_profile`：

```
学科基座（怎么想） × 课程类型（主产什么） × 来源形态（单课 / 多P系列 / 订阅合集 / 科普动画 / 方法分享 / 拔高专题）
```

- **学科基座**见 `_合集\合集处理总计划.md` §三；英语暂按「规则/构词网络 → 例词 → 辨析 → 输出应用」，学习方法按「场景 → 动作步骤 → 反例」。
- **课程类型**见 §四；未收录的新类型先记 `type=待定`，不要硬塞旧类型。
- **来源形态**决定拆解粒度：单课一课一包；多P/订阅合集先出「系列地图」，再按单P或主题包吸收，不把 200P 硬做成 200 个重包。

## 三、`absorption.json` 最小结构

放在 `学业工作台\料\知识资产\课堂知识包\<课名>\absorption.json`，schema `course-absorption/v1`：

```json
{
  "schema": "course-absorption/v1",
  "lesson": "20261222-学科-课题",
  "subject": "数学",
  "course_type": "SX-T2",
  "source_form": "single | multipage | season | popular_science | method_talk | advanced",
  "absorption_profile": "学科基座 × 课程类型 × 来源形态",
  "digest": {
    "one_line": "一句话主张",
    "core_claim": "这节课最值得带走的判断",
    "structure": ["3—6 条骨架"],
    "boundaries": ["前提/适用范围/不适用"],
    "open_questions": ["待核或未讲清"]
  },
  "connections": {
    "prerequisites": ["先修概念/旧卡 id"],
    "next_hooks": ["后续课/题型/章节"],
    "cross_subject": ["可迁移到其他科的方法"]
  },
  "absorb_targets": [
    {"target": "method_card|concept|table|example|quiz|knowledge_map|study_action|gap|intuition",
     "status": "absorbed|linked|pending", "refs": ["MS-..."], "note": "去向说明"}
  ],
  "study_actions": [
    {"action": "可执行动作", "when": "触发场景", "timebox": "建议时长", "source_anchor": "整理稿锚点"}
  ],
  "self_test": [
    {"q": " retrieval 问题", "a": "参考要点", "source_anchor": "整理稿锚点"}
  ],
  "transfer_tasks": [
    {"scenario": "新情境", "prompt": "让用户/系统调用本课知识解决的问题"}
  ],
  "conflicts_or_gaps": [
    {"type": "待核|冲突|缺口|表述差异", "desc": "说明"}
  ],
  "sample": {
    "sample_id": "S-20261222-001",
    "type_tags": ["英语", "构词法", "多P"],
    "novelty": "这节给样本库补了什么类型",
    "workflow_adjustment": "由此发现的流程调整（没有写无）"
  }
}
```

字段要求：

- `absorb_targets` 的 `refs` 必须指向本包/索引中真实存在的 id；没有对应 id 的函数写 `[]` 并在 `note` 说明 `pending` 原因。
- `self_test` 每题答案必须能在整理稿找到依据；`source_anchor` 用整理稿标题。
- `study_actions` 只写候选动作，不写日期打卡，不写入学习台账。
- `sample` 与 `_合集\样本库.json` 对应。

## 四、按类型的针对性吸收矩阵

| 类型 | 主吸收去向 | 吸收动作 | 不做什么 |
| --- | --- | --- | --- |
| 概念/理论（T1） | 概念卡 + 判定表 | 抽一句话定义、成立条件、反例、与旧概念连接；自测用「辨是非/给反例」 | 不把整段讲义复制成概念卡 |
| 模型/方法（T2） | 方法卡（识别→步骤→决策点→易错） | 老师给步骤照记 `teacher_explicit`；没给则由同型例题提炼 `assistant_distilled` | 不把单题演算当步骤；不按题建卡 |
| 刷题/例题（T3/T6） | 例题映射 + 既有卡 | 每题挂已有卡；缺卡才补新卡；题面转 Markdown 入独立习题库 | 不重复造步骤卡；不改 `content/quiz` |
| 梳理/复习（T4） | 总表/图谱/决策树 | 跨节归并，补旧卡 `decision_points/pitfalls`（只追加） | 不复制方法卡正文 |
| 实验/实操（T4） | 实验流程卡 + 对照表 | 目的→原理→器材→步骤→现象→误差 | 不把装置图当装饰，关键截图要留 |
| 科普/直觉/开拓（如微积分本质） | 直觉卡 `intuition` + 可视化解释 + 课内锚点 | 解释「为什么这样想」、几何/动画直觉、和教材定义的接口；标「非应试主线」 | 不硬套题型识别卡；不把科普当考纲 |
| 学习方法/工具（如背词法） | 学习行动卡 + 场景触发 | 场景→动作步骤→常见坑→自测/迁移；挂学习方法专题 | 不混入学科解题卡；不写学习台账 |
| 拔高/强基/竞赛 | 拔高专题卡（难度层：课内/强基/竞赛） | 按专题建卡，独立索引；标前置知识；与常规方法卡分开 | 不冒充课内必学；不拉高常规题步骤 |
| 语言规则/词汇（英语） | 规则卡 + 构词网络表 + 例词表 + 应用任务 | 规则→例词→反例/例外→输出练习（造句/拆词/阅读） | 不把构词法做成数学式解题步骤；例词不编造 |
| 多P/订阅合集 | 系列地图 + 单P吸收 | 先列 part→主题→类型→状态；系列内同型合并吸收，异型单拆 | 不合并课次；不写死数量 |

## 五、执行顺序（接在知识包校验之后）

1. 读本课整理稿 + 知识包，写 `absorption.json` 初稿（先 digest，再 connections，再 targets/actions/self_test/transfer）。
2. 检查每个 `refs` 是否存在；自测答案回链整理稿标题。
3. 在知识包 `README.md` 追加「消化与吸收」段：一句主张、吸收去向、自测题、迁移任务、样本价值；`manifest.files.absorption` 指向 `absorption.json`。
4. 登记 `_合集\样本库.md/json`：新增一条样本，写清类型、样本价值、流程调整。
5. 更新 `知识资产索引.md`（该课行补 `absorption` 标记）与 `课堂语稿\README.md` 状态。
6. 校验：`absorption.json` 可解析、schema 正确、refs 有回链、sample_id 唯一、自测题非空。

## 六、样本库与流程进化

- 位置：`数据收集\学科知识采集\课堂语稿\_合集\样本库.md`（人读）+ `样本库.json`（机读，schema `bilibili-sample-library/v1`）。
- 每条样本记录：`sample_id / bv / title / subject / source_form / course_type / status / pack / absorption / type_tags / sample_value / workflow_adjustment`。
- **触发升级**：同一新类型累计 ≥3 条样本，或出现旧流程无法处理的形态（多P 200集、科普动画、纯方法分享、英语构词、强基拔高），在 `合集处理总计划.md` 增加/修订类型口径，并回写本文件矩阵。
- 不预删旧样本；类型调整只追加说明，保留历史判断。