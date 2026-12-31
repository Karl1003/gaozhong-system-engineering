# 应试判断逻辑库 v1.0（P-209 隔离试跑 v17）

> 目的：把 P-209 应试专项从“有真实整卷闭环 + 单题方法卡”推进到“每一种题型、每一个知识点考法、每一类多知识点复合考法都有数”——说清它怎么考、看到什么、先想什么、判断依据、怎么走、易错与边界，形成“看到什么就想什么”“发现什么就是什么”的做题判断链。

## 一、打开方式

- 直接用浏览器打开本目录 `index.html`（离线单文件，数据与脚本全内联，无远程请求）。
- 机器可读数据：`data/应试判断逻辑库.json`（schema `p209/exam-judgment-library/v1`）。
- 本目录为隔离试跑产物，**未接入正式 `prototype/v2-split` 应用**；不部署、不打包、不改 `应用/`、`content/`、`法/`。

## 二、内容与计数

| 层 | 数量 | 说明 |
| --- | ---: | --- |
| 总纲 · 判据模板 | 4 句 + 8 环节 + 5 步 | 识别句 / 判定句 / 排除句 / 复合句；逻辑与思维速查八环节；系统工程五步三刀 |
| 题型判断卡 | 30 | 数学 4、化学 5、生物 3、英语 7、语文 7、物理 4（物理仅结构登记） |
| 考点考法卡 | 825 | 数学 76、化学 15、生物 251、语文 46、英语 68、物理 363、未分科 6；全部含“怎么考 / 看到什么 / 先想什么 / 判断依据 / 判句 / 步骤 / 易错 / 边界” |
| 复合考法卡 | 48 | 数学 10、化学 8、生物 14、英语 6、语文 6、物理 4（仅结构待核）；五科 149 题中 **92/149** 挂到复合或多线索卡 |
| 真题判断卡 | 149 | 数学 19、化学 19、生物 22、英语 67、语文 22；每题含看到什么 / 先想什么 / 依据 / 思考链 / 作答形态 / 易错，并挂题型卡与复合卡 |
| 物理结构索引 | 14 | 2026 湖北物理 A 级 14 题（缺第 7 题，答案均待核）；**不建题级方法卡、不自动判分** |

- 825 条来自 `学业工作台/content/knowledge/exam-structured/{SX,HX,SW,YW,YY,WL,unassigned}.json` 原卡只读抽取；其中 13 条原卡缺 steps，用 `data/补编/步骤补全-13.json` 从原卡 `gaokao` 原文提炼补齐，逐条标 `stepsSource: supplement-from-gaokao`。
- 9 条原卡注明“高考不直接考查该术语”的概念卡（如猜想、宇称、定片、电刷等），判句改为“情境/选项提及 → 用定义边界辨析”，不硬写成“看到名词就考名词”。
- 149 题方法卡来源：数学 v8 `questions.json` + v7 `method-cards-math.json`；化学 v12；生物 v11；英语 v15；语文 v16（均在 `隔离试跑/` 下，只读复用）。
- 所有卡保持源状态：知识卡 `待核`，方法卡 `draft`，物理 `待核-仅结构登记`；本库是判断逻辑草案，**不是教师审定稿，不伪造“已过关”**。

## 三、字段约定

### 考点考法卡（knowledgeCards）
`id, subject, subjectCode, boardId, boardName, cardId, name, howTested, angles[], steps[], stepsSource, pitfalls[], motherQuestions[], see[], think, basis, basisParts{note,keyStep,boundary}, boundary, sentence, reviewStatus, derivation, sourceRefs[]`

### 题型判断卡（typeCards）
`id, subject, name, scope, howTested, see[], think, basis[], steps[], answerForm, traps[], status, questionIds[], physicsRefs[]`

### 复合考法卡（compositeCards）
`id, subject, kind（多知识点复合 / 多线索复合 / 结构登记待核）, name, components[], questionIds[], physicsRefs[], howCombine, see[], think, basis[], order[], interface, traps[], status`

### 真题判断卡（questionCards）
`id, subject, subjectCode, n, type, section, sectionName, maxScore, knowledge, short, toolName, see[], think, basis, steps[], answerForm, pitfalls[], typeCardId, compositeIds[], reviewStatus, sourceFile`

### 物理索引（physicsIndex）
`id, n, subject, subjectCode, type, knowledge, stemExcerpt, typeCardId, status`

## 四、构建与验收

在本目录执行（Node 22，Windows 本机；Edge 路径可用 `P209_EDGE` 覆盖）：

```powershell
node build.mjs
node verify.mjs
```

- `build.mjs`：读 825 考法、30 题型卡、48 复合卡、五科 149 题、物理 14 题，做 18 项构建校验，写 `data/应试判断逻辑库.json`、`index.html`、`build-report.json`。
- `verify.mjs`：静态 + Edge headless CDP 运行态 29 项断言（计数、页签、题型/考点/复合/真题渲染、搜索“交集运算”、数学 76 筛选、加载更多 48→108、复合卡关联题跳转、物理空态、零 pageerror/console error/远程请求），写 `evidence/runtime-evidence.json` 与 6 张截图。
- 最近一次结果：`P209_V17_LOGIC_LIBRARY_BUILD_PASS knowledge=825 types=30 composite=48 questions=149 linked=92/149 physicsIndexed=14`（18 checks true）；`P209_V17_LOGIC_LIBRARY_VERIFY_PASS 29/29`。

### 当前产物指纹（最后一次构建）

- `index.html`：2,971,468 B，SHA-256 `fbe3c30a2e4659922d28ce3016e6a4040ff363d418d1c63173c64f3a3104a46b`
- `data/应试判断逻辑库.json`：3,357,981 B，SHA-256 `7b935b400645383ac12e4d9409ceb6154100d31cb8cd7eca0c665a795e9fc747`

## 五、边界与待核

1. 825 考法原卡与 149 题方法卡均待教师审定；本库只做“判据化改写/补全”，不改写原卡。
2. 物理 14 题缺第 7 题、答案待核，仅登记题型与 4 组复合结构，不参与判分，不计入 149。
3. 英语听力 20 题缺真实音频；英语 67 题方法卡是听后复盘口径，不冒充真实听力训练。
4. 英语阅读推断类 7 题（Q25/26/27/29/31/34/35）与其余阅读细节题按“多线索复合”挂接；未挂复合卡的 57 题按单点题处理，不为了覆盖率硬凑复合。
5. 825 考法按科分布不均（化学 15 vs 物理 363），是现有资产现状，不代表高考覆盖均衡。
6. 本库不接入正式应用、不触发线上部署/出包；接入方式与教师审定安排见 `../20261231-应试判断逻辑库-总纲与判据模板-v1.0.md` 的规划与决策简报。
