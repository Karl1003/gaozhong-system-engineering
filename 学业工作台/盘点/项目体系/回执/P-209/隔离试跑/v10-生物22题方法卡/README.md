# P-209 生物 22 题方法卡 v10（隔离试跑）

> 2026-12-30：把 2026 湖北高考生物 A 级 22 题接入五步方法教练（判据 → 选工具 → 怎么想 → 怎么答 → 回顾/校准）。**仅隔离试跑，未合入正式 v2-split，不改应用/content/法/项目总表。**

## 一、这版是什么

- 数据：`data/method-cards-bio.json`（22 张卡，`M-SW-01…M-SW-22` ↔ `GK2026-SW-01…22`）。
- 题源：`content/quiz/banks/gk2026-hb-SW.json`（22 题：18 单选 2 分 + 4 实验/填空 16 分，满分 100；`hasAnswer=true`，解析为原卷解析版）；原卷 HTML 在 `学业工作台/料/题库/2026湖北新高考I卷-A级打印版/2026高考湖北新高考I卷-生物-打印版.html`。
- 每卡结构：`firstLook`（≥3 条，先看什么判据）、`toolChoices`（4 选 1，选错立即反馈并锁思考步）、`thinking`（≥3 步）、`answer.form/check`（怎么答、怎么查）、`pitfalls`（≥2 条）、`reviewStatus=draft`、结构化 `review`（status/reviewer/reviewedAt/methodLibrary/notes）、`methodLibrary=self-authored-bio-v0.1`、双 `sourceRefs`。
- 首点/计时埋点：每张卡首次点工具时记录 `firstToolMs`（进入该卡到首点的毫秒数）、`firstToolCorrect`、`firstToolName`、累计 `attempts` 与 `wrongTools`，写 `localStorage` 键 `p209-v10-bio-metrics-v1`；侧栏「首点 / 计时」显示已记录题数、首点对/错题数与平均首点用时。
- 工具库说明：生物不在既有 `method-tool-library.json`（数学/物理/化学/英语有导引方法名）覆盖内，本版 22 个生物方法名（分类判据法、模型匹配法、概念边界法、因果链分析法、信息流追踪法、表格读图法、调控链推断法、限定词排除法、读图对照法、变量区分法、生态位概念法、图像识读法、对照实验法、功能定位法、分离比分析法、酶切图谱法、交集定位法、材料对应法、实验思路法、条件匹配法等）为**本版自拟 draft**，待学科教师审定后并入方法库；不冒充导引原方法名。

## 二、本轮修复的两个题库显示缺陷

1. **第 14、17 题 A 项错位**：题库解析把「A 项之前的材料/设问」并进了 `options[0].text`，导致题干截断、A 项混入「下列叙述…」。`build.mjs` 只在 pack 副本中按题库自身文本重排（`repairSplitOptionStem`），不新增/改写任何题目内容；原题库不改。构建检查 `splitOptionStemRepaired=true`，记录 `repairedIds=['GK2026-SW-14','GK2026-SW-17']`。
2. **Markdown 表格原样显示**：第 7、15、17 题题干含 Markdown 表格；`app.js` 增加 `renderStem()` 把连续 `|…|` 行转成 HTML `<table class="qTable">`，去掉 `|---|` 分隔行；无头验收断言第 7 题渲染 `≥3` 行且无原始分隔行。
3. **图依赖提示**：第 10、14、15、18、19、21、22 共 7 题标 `figureDependent=true`，题卡头部显示「图依赖·以原卷图为准」；数据仍以题库文字转写为准，正式使用必须对照原卷图。

## 三、验收命令与结果（实跑）

```powershell
Set-Location 'E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v10-生物22题方法卡'
node build.mjs
node verify.mjs
```

- `node build.mjs`：`ok=true`，**17/17 检查全 true**；`questions=22`、`cards=22`、`toolChoices=88`、`repairedIds=[14,17]`、`figureDependentCount=7`。
- `node verify.mjs`：**`P209_V10_BIO_METHOD_RUNTIME_PASS`**，**34/34 断言**、6 步真实点击链、8 张截图、`pageErrors=[]`、`consoleErrors=[]`。
- 验收主故事线：第 1 题展开判据 → 选错工具（锁思考步）→ 选对工具（解锁并写进度）→ 展开思考/作答 → 第五步保存「需回炉（概念不清）」→ 回炉队列 1 题 → 遮住重做复测 → 保存「回顾通过」→ 移出队列并带 ★；首点埋点记录首点选错、2 次尝试与 1 个错选工具，刷新后 attempts=3、首点仍为选错、摘要含「首点选错 1 题」；22 张卡逐一切换均绑定正确题号且四步状态归零；第 7 题表格、第 14 题错位修复与图依赖标签、第 22 题图依赖标签均断言通过；刷新后完成标记 1 张、回顾通过记录保留。
- 运行证据：`evidence/runtime-evidence.json`；8 张截图：`v10-bio-tool-wrong.png`、`v10-bio-method-pass.png`、`v10-bio-review-relearn.png`、`v10-bio-review-passed.png`、`v10-bio-last-card.png`、`v10-bio-table-q7.png`、`v10-bio-figure-q14.png`、`v10-bio-figure-q22.png`。

## 四、文件哈希（2026-12-30）

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `index.html` | 111,051 | `a06104bf3ded175dc816324490e74799185dccf28edfc91c886c8e445617e075` |
| `data/method-cards-bio.json` | 65,227 | `742fcf1bf12868e355eadc3b58e0fde1061b3d029677b88b20113584a4fb4975` |
| `app.js` | 15,628 | `460cf71de655aa2a9df38bbf01968137a1235b584c0009296fd7ebe385710af3` |
| `template.html` | 6,696 | `70dfe41b808020e6ef9f5d9f6cc3a5ad7434ca7614ebfb2fce8f3b48139e7b2c` |
| `styles.css` | 10,049 | `8e8f02bf0032639af9ffde4634bba80eb01369997ef8062809cfdc50099d96a9` |
| `build.mjs` | 5,326 | `a43f62f1e70b82d9397e7591c4f8340f56a8503d8e7b747f0a37e7305c86200b` |
| `verify.mjs` | 24,454 | `c608009b7ab529d6a5c68dd335d58ffa40a57a0fe32a82ea3ced0ec48b08ec13` |
| `vendor/tex-svg-full.js` | 2,275,113 | `a4354ff94fd868aea0cc6eaaa79a57fda0588646fc46ee3700a349ee0a11cbe6` |
| `evidence/runtime-evidence.json` | 24,050 | `ad730cd44fc1f1adc5341271d7485183f7cde34520046ed22a946825ad34babf` |

> 注：`evidence/*.png` 被仓库 `.gitignore` 的 `*.png` 忽略，本机留存；证据 JSON 入库。旧化学 v9 的 localStorage 键与页面互不干扰（本版键 `p209-v10-bio-progress-v1` / `p209-v10-bio-review-v1` / `p209-v10-bio-metrics-v1`）。

## 五、边界与已知局限

1. **全部 22 卡为 `draft`**，未经一线生物教师逐卡审定；方法名自拟，正式合入前需并入生物方法工具库并复核。
2. **7 题图依赖**（10/14/15/18/19/21/22）：题库只含图文字摘要，页眉已显示「图依赖·以原卷图为准」；图形数据（柱高、荧光点、酶切位点、嫁接组别等）以原卷图为准，正式版需补原图。
3. 第 14/17 题的错位修复只作用于 v10 pack 副本，不回改 `content/quiz/banks/gk2026-hb-SW.json`；若要修源库，需走内容治理归口。
4. 第 17 题选项与表格来自题库解析碎片重排；表内数据（AA 24∶1、Aa 21∶4、aa 9∶16）与解析一致，第 17 题选项 A 仍保留题库原选项文本。
5. 本页只做方法卡（无自动判分/回炉数据落盘到 P-200）；与 v8 数学整卷的 P-200 适配器投影同口径的隔离自检见 `v8-数学19题整卷/p200-adapter-check.mjs`（14/14 PASS）。
6. 隔离样板：不修改 `content/`、`学业工作台/应用/`、法区、项目总表，不打包不部署。
