# 课堂知识转化与接入规范（2026-12-21）

> 定位：课堂整理稿不是流程终点；每节 B 站网课都要把例题、表格、概念/规则/易错点转成统一 Markdown + JSON 知识包，能直接对接学业工作台（守中致通）的知识资产与后续内容接入。

## 一、为什么必做

只写一份 `课堂整理.md`，其他线只能读长文，不能按编号调用。转化后要同时满足：

1. **人可读**：Markdown 笔记保留讲解顺序、截图和纠错表。
2. **机可读**：JSON 索引给出稳定 id、字段、来源锚点和资产路径。
3. **可接入**：知识资产索引能查到；后续进入内容卡/题库时不需要重新爬笔记。

## 二、落点

| 资产 | 位置 |
| --- | --- |
| 课堂整理稿 | `数据收集\学科知识采集\课堂语稿\YYYYMMDD-学科-课题-课堂整理.md` |
| 例题图像资产 | `学业工作台\料\知识资产\例题图像\YYYYMMDD-学科-课题\` |
| 课堂知识包 | `学业工作台\料\知识资产\课堂知识包\YYYYMMDD-学科-课题\` |
| 知识资产总索引 | `学业工作台\料\知识资产\知识资产索引.md` |

## 三、知识包最小结构

```text
课堂知识包/YYYYMMDD-学科-课题/
├── README.md          # 人读入口：本包有什么、怎么调用、边界
├── manifest.json      # 机器入口：schema、来源、计数、全部文件指针
├── concepts.json      # 概念/规则/易错点条目
├── tables.json        # 课堂表格结构化数据
├── examples.json      # 例题索引：题面图、答案、知识点与方法卡关联
├── methods.json       # 题型识别与解题步骤卡：一题型/一考点一卡，不按单题建卡
├── absorption.json    # 消化与吸收：一句话主张、去向、自测/迁移、样本记录（见 digest-and-absorption.md）
├── <题名>-例题精讲.md   # 可选：单题深挖，不带编号、不带题目无关背景（见 problem-to-demo.md）
├── <题名>-数形结合演示.html  # 可选：单文件本地交互演示，与知识包互链（见 problem-to-demo.md）
└── 白板板书.md         # 可选但出现必写：白板/黑板/手写板书逐字转文字（原文结构＋结构化文字版＋对应 id）
```

例题题面图放 `例题图像/` 目录；`examples.json` 用相对路径指向它，不重复复制图片。跨知识包的题型识别总入口为 `课堂知识包\方法卡索引.md`。

## 四、字段约定

### manifest.json

- `schema`: `course-knowledge-pack/v1`
- `generated_at`、`subject`、`topic`、`source_lesson`、`source_video`
- `status`: `converted`（已转化）/ `pending_intake`（待接入内容卡或题库）
- `counts`: `concepts`、`tables`、`examples`、`methods`
- `files`: `readme`、`concepts`、`tables`、`examples`、`methods`、`example_images_index`、`absorption`、`board_notes`（有白板/板书时必填）；可选 `digest`（单题精讲）、`demo`（交互演示）
- `intake_targets`: 后续可接入位置（如概念卡、题库、复习卡），只登记方向，不自动改产品源码

### concepts.json

每条至少包含：

- `id`（如 `KP-20261220-SW-01`）、`title`、`summary`
- `rules`（判定规则/步骤）、`pitfalls`（易错点）
- `source_anchor`（整理稿章节）
- `related_examples`（例题编号数组）

### tables.json

每条至少包含：

- `id`（如 `TB-20261220-SW-01`）、`title`
- `columns`（列名数组）、`rows`（二维数组）
- `source_anchor`

### examples.json

每条至少包含：

- `id`（与 `例题图像索引.json` 一致，如 `EX-20261220-SW-01`）
- `label`、`title`、`answer`
- `image`（相对知识包的题面图路径）
- `knowledge_ids`（关联概念 id）
- `method_ids`（关联方法卡 id 数组；反例题可同时挂“误用方法卡”和“推荐方法卡”）
- `method_role`（核心 / 变式 / 反例；反例需写明改用哪张卡）
- `status`、`note_ref`
- 可选 `digest_ref`（单题精讲相对路径）、`demo_ref`（交互演示相对路径）；有对应产物时必填，保证题目、精讲、演示三者互链

### methods.json（题型识别与解题步骤卡）

> **粒度铁律：一题型/一考点一张卡，不按单题建卡。** 多道题考点相同则共用一张卡，只在 `examples.json` 里绑定；不要每题复制一张步骤卡。

顶层：`schema`（`course-knowledge-pack-methods/v1`）、`generated_at`、`subject`、`topic`、`note`、`items`。

每条至少包含：

- `id`（如 `MS-20261221-WL-01`，全工程唯一，不与 `KP/TB/EX` 撞号）、`title`、`type`、`summary`
- `recognition`：如何判断这道题考的是本类型——
  - `keywords`（题面信号词）
  - `force_pattern`（受力/运动结构特征）
  - `decision_rule`（判定规则：先看什么、再数什么、满足什么用本卡）
  - `distinguish_from`（易混题型及对应方法卡）
- `steps`：有序步骤数组，每步含 `order`、`action`（做什么）、`key_point`（要点/判据）
- `decision_points`（关键判断点）、`pitfalls`（易错点）、`formula`（核心公式或口诀，可为空）
- `related_concepts`（概念 id 数组）
- `related_examples`（`[{id, role}]`，role 用 核心/变式/反例）
- `source_anchor`（课堂整理稿章节）

题型识别总入口 `课堂知识包\方法卡索引.md` 只做“题面信号 → 方法卡”导航，不重复存步骤正文。

## 五、接入检查

1. `manifest.json` 可解析，`counts` 与实际数组长度一致。
2. 每个 `examples.json` 的 `image` 文件存在；`method_ids` 中的本包卡能在对应 `methods.json` 找到，跨包推荐卡（如反例改用的拉密定理卡）须能在 `方法卡索引.md` 定位。
3. 每张方法卡的 `related_examples` 与例题的 `method_ids` 双向一致；一道题可挂多张卡（如反例挂误用卡与推荐卡），但不得为单题复制步骤卡。
4. `知识资产索引.md` 已登记本包；课堂整理稿的“可复用到学业工作台的部分”有入口；跨包方法卡已登记在 `方法卡索引.md`。
5. 需要进入学业工作台内容卡/题库时，另走 `content-intake` 与 `workbench-content` 校验；**不在课堂流程里直接改 `content\knowledge\boards` 或 `content\quiz`**。
6. 接入失败只标记 `pending_intake`，不编造字段，不代改他人板块。
7. 知识包校验通过后执行 `references/digest-and-absorption.md`，写 `absorption.json` 并登记样本库；`manifest.files.absorption` 可选指向它，不破坏旧包 schema。

## 六、边界

- 拍照/截图里看不到、听不清的题面或答案写 `待核`，不因转化而补造。
- 表格数据以整理稿和题面截图为准；课堂口诀注明“课堂口径”。
- 知识包不改教材、课标和现有 `KJ-*` 资料卡的判据。