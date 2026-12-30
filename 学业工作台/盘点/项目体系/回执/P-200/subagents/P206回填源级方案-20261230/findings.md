# P-206 回填 29 条 · 源级修复方案 findings（只读调研，2026-12-30）

> 冻结期内只读方案，不写 `content/**`、不写 P-206/P-209 正式文件与任何状态文件。
> 机器可读计划：`回执/P-200/subagents/P206回填源级方案-20261230/plan.json`
> 只读验证：`node verify-plan.mjs` → 当前 **PASS（15/15）**

## 1. 结论摘要

29 条都能在**源级**修掉，不需要把 P-209 的展示层覆盖表继续留着，也不需要直接手改 `exam-structured/*.json`：

- **板源改动 20 处，分布在 10 个文件**：
  - 14 条 `FIELD_FIX`：把 `gsrc.gaokao`「常见易错是……、……、……」中**条目之间的顿号**规范为 `；`（条目内部顿号保留），消除顿号串联歧义；目标子串逐字不变。
  - 2 条 `TEXT_REPLACEMENT`：修 `gsrc.gaokao` 里错引号（`…增大」`、`«核子」`）。
  - 4 条 `NAME_FIX`：补全 `unassigned.json` 四条卡片的 `disp_name`（`脱水缩→脱水缩合`、`氧化型→氧化型辅酶Ⅰ`、`类囊→类囊体`、`自变→自变量`）。
- **pipeline 需修 4 条规则（R1–R4）**：
  - **R1** `splitTopV02` 增加 `['[', ']']` 配平跟踪 → 修 `[a,b]` / `[0,2π]` 内 ASCII 逗号被切成 steps（0282 / 0287 / 0328）。全量 825 条仅这 3 条变化，零附带。
  - **R2** `常见易错是`（dunhao 模式）在 `buf.pit` 含 `；` 时优先按 `；` 切，否则沿用 `、` → 配合 14 条板源分号改动，逐条恢复易错项（含被丢的单字项「苯」）。
  - **R3** 源锚定步骤保护表（2 条：0594「…这条链，即压阻效应…」不切；0719 冒号后「散文…，小说…，戏剧…」不切）。
  - **R4** 源锚定示例修订表（10 条：examples 改为源卡 gaokao 里连续的载体/情境整句，不再被 `，,、` 碎切；全局整句化会波及 405 条，超出本单范围，故只对这 10 条做源锚定修订）。
- **重建影响**：模拟 825 条重建，29 条全部达到草案目标，**其余 796 条零漂移**；825/825 通过 `pipeline.validateFields` 与 check 更严格的 gaokao-only 子串检查。
- **60 项校验**：`check-exam-structured.mjs` 只有 **2 处字面基线**必须随重建更新（第 105 行 `stepsSingle 98→99`、第 203 行 `textBlockTotal 40343→40293`）；第 139 行是动态读 `meta.stats` 的断言（值为 `7896*2+1796=17588`），PASS，仅提示文案里的 17670 建议同步。其余 58 项不变、PASS。

## 2. 根因分类

| 类 | 根因 | 涉及条目 | 修法 |
|---|---|---|---|
| A 方括号内 ASCII 逗号 | `splitTopV02` 未把 `[ ]` 纳入括号深度，`[a,b]` `[0,2π]` 被 `，,；` 切开 | steps：0282、0287、0328 | R1 |
| B 「常见易错是」顿号串联 | 条目分隔与条目内部列举都用 `、`，`splitTop(buf.pit,'、')` 无法区分，且长度 <2 的字被过滤（如「苯」） | pitfalls：0392、0006、0003、0010、0363、0371、0426、0523、0625、0464、0594、0023、0085、0318（14 条） | 板源条目间 `、→；` + R2 |
| C 步骤同句含逗号 | 0594 解释句「，即…」被切两步；0719 冒号后并列分句被切三步 | steps：0594、0719 | R3 源锚定保护 |
| D examples 被碎切 | v0.2 examples 对 intro 分句按 `，,、` 再切，且只保留命中正则的碎片 | examples：0282、0287、0003、0023、0318、0298、0354、0359、0361、0380（10 条） | R4 源锚定整句修订 |
| E 原文错引号 | 源卡 `gsrc.gaokao` 原文多引号/书名号写错 | 0580（WL-GN-134）、0679（WL-GN-298） | 板源替换，rebuild 自动传播到 `original` 与所有字段 |
| F 名称截断 | `unassigned.json` 4 条 OCR 截断卡 `disp_name` 截断 | 0820、0822、0823、0824 | 板源 `disp_name` 补全 |

> 兼容性观察：R3/R4 的锚串均要求「逐字存在于改后板源 gaokao、且唯一」，构建脚本应断言；若后续板源改字，锚点失配会立刻报错，不会静默失效。

## 3. pipeline 修改位置与建议（供解冻后 P-206 施工）

文件：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-206\pipeline-v0.2.mjs`（版本可升为 `v0.3`，`SCHEMA_ID` 不变）

1. **R1**（第 67–68 行 `splitTopV02`）：`pairs` 增加 `['[', ']']`。仅配平才纳入（沿用现有 co===cc 判定）。
2. **R2**（第 161–164 行）：`const parts = buf.pitMode === 'dunhao' ? (buf.pit.includes('；') ? splitTop(buf.pit, '；') : splitTop(buf.pit, '、')) : ...`
3. **R3**（第 155–160 行步骤切分）：`splitTop(buf.steps, '，,；')` 改为先按 `STEP_PROTECT_ANCHORS` 计算保护区间的扫描式切分（区间内不切）；锚串见 `plan.json → pipelineRules[R3].guards`：
   - `WL-GN-359`（0594）：`抓住「受力→应变片形变→电阻率（或阻值）改变→电信号输出」这条链，即压阻效应的本质是应力引起电阻变化`
   - `YW-B02-09`（0719）：`按该文体的答题角度组织答案：散文抓形散神聚与情思，小说抓人物情节环境，戏剧抓冲突与台词动作`
4. **R4**（第 193–199 行 examples 抽取之后）：以 `EXAMPLE_ANCHORS`（`plan.json → pipelineRules[R4].guards`，10 条卡片 ID + 目标文本数组）覆盖 examples；每条断言目标文本是 `gsrc.gaokao` 逐字子串且 ≤120 字。**不做全局 examples 整句化**：实测会把 405 条记录的 examples 一并改掉，超本单范围，应在 P-206 后续版本单独立项评审。
5. 同步把提取版本号 `EXTRACTOR_VERSION` 升为 `v0.3`（可选，便于 P-209 追溯）；`build-exam-structured.mjs` 的 `sourceHashes/meta.stats` 会自动重算；`schema.v0.2` 与 `SCHEMA_ID` 无需变。

**R3 / R4 为什么不用全局规则**：
- 全局「逗号后接即不切」会多改 `P206-EXAM-0333`（同类但不在 29 条内）；
- 全局「冒号后不切」会多改 40+ 条；
- 全局 examples 整句化会改 405 条。
因此在 P-206 v0.3 用「源锚定 + 断言」收口 29 条，保证本单零附带漂移；全局重设计留待解冻后专项评审。

## 4. 板源改动清单（20 处 / 10 文件；old→new 为字段内单次替换）

> 精确 JSON 字符串（含全角标点）见 `plan.json → sourceEdits`；下表为同一份数据的可读视图。

### 4.1 常见易错条目间 `、→；`（14 处，`gsrc.gaokao`）

| ID | 板源文件 | 卡片 | 原文（old） | 目标文（new） |
|---|---|---|---|---|
| P206-EXAM-0392 | boards/WL-B01.json | WL-GN-062 | 把 cm、g、min、h 当 SI 单位、把「国际单位」与「国际单位制单位」混、在运算中途换单位导致数量级错误 | 把 cm、g、min、h 当 SI 单位；把「国际单位」与「国际单位制单位」混；在运算中途换单位导致数量级错误 |
| P206-EXAM-0006 | boards/HX-B01.json | HX-GN-006 | 把25 ℃、101 kPa的条件仍按22.4 L·mol⁻¹计算、对水、SO₃、CCl₄、苯、乙醇等在此条件下非气态的物质按气体处理、把气体的摩尔体积误用于溶液体积 | 把25 ℃、101 kPa的条件仍按22.4 L·mol⁻¹计算；对水、SO₃、CCl₄、苯、乙醇等在此条件下非气态的物质按气体处理；把气体的摩尔体积误用于溶液体积 |
| P206-EXAM-0003 | boards/HX-B01.json | HX-GN-003 | 把盐酸、氨水等混合物当电解质、把Cl₂、SO₂、CO₂等自身不电离的物质当电解质、认为电解质在任何状态下都导电 | 把盐酸、氨水等混合物当电解质；把Cl₂、SO₂、CO₂等自身不电离的物质当电解质；认为电解质在任何状态下都导电 |
| P206-EXAM-0010 | boards/HX-B02.json | HX-GN-011 | 把NaOH、Na₂O₂、NH₄Cl这类含共价键的离子化合物判成共价化合物、把AlCl₃当离子化合物、认为共价化合物在熔融状态下都能导电 | 把NaOH、Na₂O₂、NH₄Cl这类含共价键的离子化合物判成共价化合物；把AlCl₃当离子化合物；认为共价化合物在熔融状态下都能导电 |
| P206-EXAM-0363 | boards/WL-B01.json | WL-GN-027 | 把速度、加速度当基本量、把基本量与基本单位混为一谈、误以为国际单位制下基本量只有三个（实为七个） | 把速度、加速度当基本量；把基本量与基本单位混为一谈；误以为国际单位制下基本量只有三个（实为七个） |
| P206-EXAM-0371 | boards/WL-B01.json | WL-GN-039 | 把热现象、电磁现象的运动归入力学的机械运动、把力学等同于「力的计算」 | 把热现象、电磁现象的运动归入力学的机械运动；把力学等同于「力的计算」 |
| P206-EXAM-0426 | boards/WL-B01.json | WL-GN-176 | 把内能、电能算入机械能、忘记弹性势能而漏项、认为机械能一定守恒 | 把内能、电能算入机械能；忘记弹性势能而漏项；认为机械能一定守恒 |
| P206-EXAM-0523 | boards/WL-B03.json | WL-GN-330 | 把热量、功当状态参量、认为一个参量即可确定状态、把状态参量与过程量混 | 把热量、功当状态参量；认为一个参量即可确定状态；把状态参量与过程量混 |
| P206-EXAM-0625 | boards/WL-B04.json | WL-GN-397 | 把 L 与电流、电动势混、认为 L 随电流变、忽略加铁芯可使 L 大增 | 把 L 与电流、电动势混；认为 L 随电流变；忽略加铁芯可使 L 大增 |
| P206-EXAM-0464 | boards/WL-B02.json | WL-GN-203 | 把入射角取为入射线与界面的夹角、法线画错导致整体角度偏移、入射角与反射角、折射角混读 | 把入射角取为入射线与界面的夹角；法线画错导致整体角度偏移；入射角与反射角、折射角混读 |
| P206-EXAM-0594 | boards/WL-B04.json | WL-GN-359 | 把压阻效应与热敏、光敏效应混、认为形变只改长度不改变电阻率、把金属丝应变片与半导体压阻笼统等同 | 把压阻效应与热敏、光敏效应混；认为形变只改长度不改变电阻率；把金属丝应变片与半导体压阻笼统等同 |
| P206-EXAM-0023 | boards/SW-B01.json | SW-GN-008 | 把 Fe、Zn 当大量元素（作用重要但含量极少）、把 Ca 与 B 的地位对调、把含量最多的元素 C 与含量最多的化合物水混为一谈 | 把 Fe、Zn 当大量元素（作用重要但含量极少）；把 Ca 与 B 的地位对调；把含量最多的元素 C 与含量最多的化合物水混为一谈 |
| P206-EXAM-0085 | boards/SW-B01.json | SW-GN-302 | 把蓝细菌、细菌当真菌、认为原核生物都没有细胞壁、把拟核当作真正的细胞核 | 把蓝细菌、细菌当真菌；认为原核生物都没有细胞壁；把拟核当作真正的细胞核 |
| P206-EXAM-0318 | boards/SX-B04.json | SX-GN-063 | 直接取 x=0、π/2 等标准值而忽略相位 φ 与系数 ω 导致整体错位、五点取在一个周期内却多取或少取、连线时波峰波谷高度与 ±A 不符 | 直接取 x=0、π/2 等标准值而忽略相位 φ 与系数 ω 导致整体错位；五点取在一个周期内却多取或少取；连线时波峰波谷高度与 ±A 不符 |

### 4.2 原文错引号（2 处，`gsrc.gaokao`）

| ID | 板源文件 | 卡片 | old | new |
|---|---|---|---|---|
| P206-EXAM-0580 | boards/WL-B04.json | WL-GN-134 | 「负载增大」指电阻减小还是增大」 | 「负载增大」指电阻减小还是增大 |
| P206-EXAM-0679 | boards/WL-B06.json | WL-GN-298 | «核力作用于相邻核子」 | 「核力作用于相邻核子」 |

### 4.3 名称补全（4 处，`disp_name`；均在 `content/knowledge/unassigned.json`）

| ID | 卡片 | old | new |
|---|---|---|---|
| P206-EXAM-0820 | SW-GN-018 | 脱水缩 | 脱水缩合 |
| P206-EXAM-0822 | SW-GN-294 | 氧化型 | 氧化型辅酶Ⅰ |
| P206-EXAM-0823 | SW-GN-298 | 类囊 | 类囊体 |
| P206-EXAM-0824 | SW-GN-301 | 自变 | 自变量 |

### 4.4 触及的 10 个板源文件

`content/knowledge/boards/HX-B01.json`、`HX-B02.json`、`SW-B01.json`、`SX-B04.json`、`WL-B01.json`、`WL-B02.json`、`WL-B03.json`、`WL-B04.json`、`WL-B06.json`、`content/knowledge/unassigned.json`

> 说明：`SX-B02.json`（0282/0287）、`WL-B01.json` 等同时出现无源改动的 FIELD_FIX，只走 pipeline 规则，不改板源文字。4 条 `unassigned` 卡片保留 `noncon=true` 与 `noncon_reason` 原样不动，只改 `disp_name`（`buildRecord` 用它生成 `record.name`）。

## 5. 29 条逐条目标（字段级）

| ID | 类型 | 板源文件 / 卡片 | 改动字段 | 源改动 | 规则 | 目标（草案 next）|
|---|---|---|---|---|---|---|
| 0282 | FIELD_FIX | SX-B02 / SX-GN-002 | steps, examples | 无 | R1, R4 | steps: [验证…[a,b] 上连续不断, 逐个计算中点函数值、保留含零点的那半个区间, 按精确度比较区间长度是否达标]；examples: 载体整句至「…选择题与填空题中」 |
| 0287 | FIELD_FIX | SX-B02 / SX-GN-007 | steps, examples | 无 | R1, R4 | steps 3 步（[a,b] 不切）；examples 整句「以区间端点函数值乘积的符号、…或在解答题中作为确定初始区间的一步」 |
| 0328 | FIELD_FIX | SX-B04 / SX-GN-074 | steps | 无 | R1 | [把问题化到 [0,2π] 的一个周期内求解, 用 2kπ 推广到全体实数, 写成一串区间] |
| 0392 | FIELD_FIX | WL-B01 / WL-GN-062 | pitfalls | 4.1 行 1 | R2 | 3 项（含「把 cm、g、min、h 当 SI 单位」） |
| 0006 | FIELD_FIX | HX-B01 / HX-GN-006 | pitfalls | 4.1 行 2 | R2 | 3 项（补回「苯」） |
| 0003 | FIELD_FIX | HX-B01 / HX-GN-003 | pitfalls, examples | 4.1 行 3 | R2, R4 | pitfalls 3 项；examples 2 项（载体检句 + 实验题解释句） |
| 0010 | FIELD_FIX | HX-B02 / HX-GN-011 | pitfalls | 4.1 行 4 | R2 | 3 项 |
| 0363 | FIELD_FIX | WL-B01 / WL-GN-027 | pitfalls | 4.1 行 5 | R2 | 3 项 |
| 0371 | FIELD_FIX | WL-B01 / WL-GN-039 | pitfalls | 4.1 行 6 | R2 | 2 项 |
| 0426 | FIELD_FIX | WL-B01 / WL-GN-176 | pitfalls | 4.1 行 7 | R2 | 3 项 |
| 0523 | FIELD_FIX | WL-B03 / WL-GN-330 | pitfalls | 4.1 行 8 | R2 | 3 项 |
| 0625 | FIELD_FIX | WL-B04 / WL-GN-397 | pitfalls | 4.1 行 9 | R2 | 3 项 |
| 0464 | FIELD_FIX | WL-B02 / WL-GN-203 | pitfalls | 4.1 行 10 | R2 | 3 项 |
| 0594 | FIELD_FIX | WL-B04 / WL-GN-359 | steps, pitfalls | 4.1 行 11 | R2, R3 | steps 合并为 1 步（「…这条链，即压阻效应…」）；pitfalls 3 项 |
| 0023 | FIELD_FIX | SW-B01 / SW-GN-008 | pitfalls, examples | 4.1 行 12 | R2, R4 | pitfalls 3 项；examples 整句载体 |
| 0085 | FIELD_FIX | SW-B01 / SW-GN-302 | pitfalls | 4.1 行 13 | R2 | 3 项 |
| 0318 | FIELD_FIX | SX-B04 / SX-GN-063 | pitfalls, examples | 4.1 行 14 | R2, R4 | pitfalls 3 项；examples 整句载体 |
| 0298 | FIELD_FIX | SX-B02 / SX-GN-019 | examples | 无 | R4 | 整句「作为函数建模与统计题的情境量出现——…或作简单预测」 |
| 0354 | FIELD_FIX | WL-B01 / WL-GN-012 | examples | 无 | R4 | 整句「以 F–x 图像（过原点直线）、弹簧串联与并联、弹簧测力计读数、加速度计情境为载体」 |
| 0359 | FIELD_FIX | WL-B01 / WL-GN-017 | examples | 无 | R4 | 整句「以 v-t 图像（倾斜直线）、先加速后匀速再减速的多过程、追及相遇情境为载体」 |
| 0361 | FIELD_FIX | WL-B01 / WL-GN-020 | examples | 无 | R4 | 整句「以打点计时器或光电门测 g 的数据表、g 随高度与纬度变化、天体表面 g 的题干为载体」 |
| 0380 | FIELD_FIX | WL-B01 / WL-GN-049 | examples | 无 | R4 | 整句「以两力（或三力）合成的作图与计算题、给出夹角求合力大小、多个力依次合成的矢量图为载体」 |
| 0719 | FIELD_FIX | YW-B02 / YW-B02-09 | steps | 无 | R3 | 2 步（判文体 / 答题角度整句） |
| 0580 | TEXT_REPLACEMENT | WL-B04 / WL-GN-134 | gaokao→所有字段 | 4.2 行 1 | rebuild | 去除多余 `」` |
| 0679 | TEXT_REPLACEMENT | WL-B06 / WL-GN-298 | gaokao→所有字段 | 4.2 行 2 | rebuild | `«核力作用于相邻核子」`→`「核力作用于相邻核子」` |
| 0820 | NAME_FIX | unassigned / SW-GN-018 | disp_name→name | 4.3 行 1 | rebuild | 脱水缩合 |
| 0822 | NAME_FIX | unassigned / SW-GN-294 | disp_name→name | 4.3 行 2 | rebuild | 氧化型辅酶Ⅰ |
| 0823 | NAME_FIX | unassigned / SW-GN-298 | disp_name→name | 4.3 行 3 | rebuild | 类囊体 |
| 0824 | NAME_FIX | unassigned / SW-GN-301 | disp_name→name | 4.3 行 4 | rebuild | 自变量 |

> 完整 `old/next` 文本与每条的 `targetSubstrings` 都在 `plan.json → items[].fields`；本节表格为摘要。

## 6. 重建后 60 项校验与统计

模拟重建（不改真文件）结果：

| 指标 | 重建前 | 重建后 | check-exam-structured 断言 |
|---|---|---|---|
| 记录数 | 825 | 825 | 825 不变 PASS |
| 切片总数 | 7934 | 7896（-38） | only 第 139 行动态公式（= 7896×2+1796=17588）PASS |
| 模板段 | 1802 | 1796（-6） | 同上动态 |
| 最长切片 | 118（P206-EXAM-0759） | 118（同一条未改） | 第 104 行 `maxSlice.length===118` PASS |
| 超 120 / longSlice | 0 / 0 | 0 / 0 | PASS |
| stepsMissing / pitfallsMissing / motherMissing / examplesMissing | 13 / 0 / 0 / 192 | 13 / 0 / 0 / 192 | build 守卫与第 105 行 PASS |
| stepsSingle | 98 | **99** | **第 105 行需改 98→99** |
| E04 渲染文本块总数 | 40343 | **40293**（-50） | **第 203 行需改 40343→40293** |
| E04 最大块 | 118 | 118 | 第 204 行 PASS |
| E04 缺失占位 | 218 | 218 | 第 205 行 PASS |

其他校验结论：
- `validateFields` 825/825 PASS；check 更严格的「仅以 `original.gaokao` 做逐字子串」825/825 PASS；
- `sourceHashes` 需重建后写回 meta（10 个板源/未分科文件哈希变化）；44 源文件数不变；
- 16 条板源 gaokao 改动后，重建记录的 `original.gaokao` 会同步为改正后的文本（这是与「干跑快照只改 fields」的差异点；`validateFields` 与 check 都以重建后的 `original.gaokao` 为准，自洽）。

### 对 P-209 的下游提示（不在本单执行）
撤 `curation.mjs` 的 `FIELD_FIXES` / `TEXT_REPLACEMENTS` / `NAME_FIXES` 三表；同步更新 `check-preview-v2.mjs` 中的硬编码展示层基线（`meta.stats.slices.total 7934→7896`、`templateParts 1802→1796`、`data-field-fix 25→0`、`curation.fieldFixed 23→0` 等）并重建 `index.html`/`report.json`；`field-fix` 归零后 `round-gate 8/8` 应可达成。

## 7. 验证脚本用法

```powershell
cd E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230
node verify-plan.mjs
# 期望末行：verify-plan: PASS（15/15）
```

`verify-plan.mjs` 验证：① plan 覆盖 29 条且 kind=23/2/4；② 20 处 sourceEdit 的 old 在板源原字段单次命中；③ 29 条目标在改后板源逐字存在；④ 模拟重建 825 条 validateFields + ga-only 子串全过；⑤ 29 条达目标、796 条零漂移；⑥ 重建前后统计与计划一致；⑦ R3/R4 锚点存在。全程只读，不改任何正式文件。

## 8. 未决/建议

1. R3/R4 采用「源锚定 + 构建期断言」而不是全局规则，是为了本单 29 条零附带漂移；P-206 后续若要重写 examples/steps 抽取，建议单独立项并重算全量基线（预计影响 405 条 examples / 40+ steps）。
2. 4 条 NAME_FIX 来自 `unassigned.json` 的 OCR 截断卡（`noncon=true`）；本方案只补 `disp_name`（P-206 记录名来源），不改 `c`/`noncon_reason`。若 P-402 要求 `c` 同步补全，可在解冻后加相同 4 处 `c` 替换（不影响 P-206 记录，不影响 60 项）。
3. 板源改分号属于内容文本标点规范化（不改字义），解冻后写回前建议交 P-402/内容主控确认；若内容侧不接受改板源，则退路是保留 P-209 的 14 条 pitfalls 展示层覆盖（不推荐，违背源级修复目标）。