# v9 化学做题方法论教练（P-209 隔离试跑样板）

> 目的：把 2026 湖北高考化学 A 级 19 题全部做成可点击的五步方法卡（判读 → 选工具 → 怎么想 → 怎么答 → 回顾/校准），延续 v7 数学样板，检验方法论能否跨科复用。
> 范围：**2026 湖北高考化学 A 级全部 19 题**（单选 01–15、解答 16–19，满分 100 分）；隔离样板，未合入正式学业工作台。

## 1. 产物

| 文件 | 作用 |
|---|---|
| `data/method-cards-chem.json` | 19 张化学方法卡（schema `p209/method-card/v0.2`）：`firstLook` ≥3 条、`tool`+`toolChoices` 4 选 1、`thinking` ≥3 步、`answer.form/check`、`pitfalls` ≥2 条、`reviewStatus`（19 张均 `draft`）、`sourceRefs`（题库+原卷）、`short` ≤8 字 |
| `template.html` / `styles.css` / `app.js` | 五步教练页；本地 MathJax 3.2.2 **完整包**（内置 mhchem，支持第 3 题 `\ce{}` 化学式）；localStorage 键 `p209-v9-chem-progress-v1` / `p209-v9-chem-review-v1` |
| `build.mjs` | 从只读 `content/quiz/banks/gk2026-hb-HX.json` 取 19 题题面与答案，编译单文件 `index.html`；固定 `generatedAt` 保证确定性 |
| `index.html` | 成品页面，可直接浏览器打开（隔离目录内相对引用 vendor） |
| `verify.mjs` | 无头 Edge CDP 运行态验收（30 项断言、6 步操作、6 张截图，含 mhchem 渲染断言） |
| `evidence/runtime-evidence.json` | 运行态证据（断言逐项 observed、步骤、截图清单、无页面异常/控制台错误） |
| `vendor/tex-svg-full.js` | MathJax 3.2.2 完整 TeX 包（Apache-2.0，来自 `https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-svg-full.js`） |

## 2. 复跑命令

```powershell
Set-Location 'E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v9-化学19题方法卡'
node build.mjs
node verify.mjs
```

- 构建结果：`ok=true`；**14 项检查全 true**（含 `allQuestionsHaveAnswers`、`hasFifthStepReview`、`hasMhchem`）；19 题、19 卡、76 个工具选项。
- 验收结果：**`P209_V9_CHEM_METHOD_RUNTIME_PASS`，30/30 断言通过、6 步操作、6 张截图**，`pageErrors=[]`、`consoleErrors=[]`。
- mhchem 教训：只加 `loader.load: ['[tex]/mhchem']` 会让本地 `file://` 页面等待远程扩展加载而挂起；改用内置 mhchem 的 `tex-svg-full.js` 并把 `tex.packages` 设为 `{'[+]': ['mhchem']}` 后渲染正常。第 3 题断言 `math>0 && rawCe=false`，并留截图 `evidence/v9-chem-mhchem-q3.png`。
- 已知内容风险：第 3 题 C 项电子式在原卷以图呈现，题库文字转写为 `\ce{:\dot{C}l...}`，mhchem 可渲染但电子点位置以原卷图为准；第 17 题结构简式答案在题库中以「见图」描述，方法卡按文字说明给判据，不替代原图。

### 2.1 覆盖的 30 项断言（摘要）

1. 页面标题含「化学做题方法论教练」；侧栏 19 张题卡；初始绑定 `GK2026-HX-01`；进度条 5 段；未选工具前思考步锁定；未展开作答前回顾步锁定；初始判据收起；初始回炉队列为空。
2. 展开判据显示 ≥3 条；选错工具显示「✗+原因」且不解除锁定；选对工具显示「✓+原因」、解锁思考步、写入 localStorage。
3. 展开思考链 ≥3 步；展开作答规范含「答案形态/检查点/易错点」；作答后回顾步解锁。
4. 第五步：场内检查 4 条；错因 8 类；保存「概念不清」→ 需回炉、队列 1 题、题卡 ↻；复测遮住并锁定后续步骤、保留记录；复测选「无错（回顾通过）」→ 通过、移出队列、题卡 ★。
5. 19 张题卡逐一切换并绑定 `GK2026-HX-01`…`GK2026-HX-19`，每卡 4 工具、状态归零。
6. 第 3 题 mhchem 渲染：`mjx-container` 数量 >0 且页面文本不再出现原始 `\ce`。
7. 刷新后完成标记保留 1 张，回顾通过记录保留，回炉队列为空；页面无异常、无 error 控制台日志。

### 2.2 截图

- `evidence/v9-chem-tool-wrong.png`：选错工具红色反馈、思考步保持锁定。
- `evidence/v9-chem-method-pass.png`：第 1 题完成判据 → 工具 → 思考链后的页面。
- `evidence/v9-chem-review-relearn.png`：第五步回顾/校准，保存「需回炉（概念不清）」。
- `evidence/v9-chem-review-passed.png`：复测保存「无错（回顾通过）」，移出回炉队列。
- `evidence/v9-chem-last-card.png`：第 19 题反应热与球磨平衡方法卡页。
- `evidence/v9-chem-mhchem-q3.png`：第 3 题化学用语题干，mhchem 正常渲染（含 `\ce` 聚丙烯结构式）。

## 3. 文件哈希（SHA-256）

| 文件 | SHA-256 | 字节 |
|---|---|---|
| `index.html` | `22e9fc38e9df33afd31ee444a65a21ff81f2603579fa85b3ba74dede4fd4574c` | 93,861 |
| `data/method-cards-chem.json` | `fd4b2014dc96c086614c639bda485ef7cb99e01b44fa3891caf2a7878ff061d5` | 43,761 |
| `app.js` | `136606a7de5165b61b22a9bb98384ada87b90e336a0bc90826df4b3f884f4b48` | 12,908 |
| `template.html` | `59d3a1cc172410c966198c0ae7957ac992880601b12dd83e3f612420b0bcd2f8` | 6,482 |
| `styles.css` | `cf40ba30dd26409ee5bee103b9b7be520f36c085990d2da8a689977b93dbd1bd` | 9,683 |
| `build.mjs` | `9d0dcc33d5ea5b5034e7ec34191b0bdb16c2ec252a565731787f2aeb69c6287f` | 3,874 |
| `verify.mjs` | `c152dc4a0c13a3a18a56eaf6cdaeba14c566bdf96cc0136fb73e564aeee3ef9d` | 22,649 |
| `vendor/tex-svg-full.js` | `a4354ff94fd868aea0cc6eaaa79a57fda0588646fc46ee3700a349ee0a11cbe6` | 2,275,113 |
| `evidence/runtime-evidence.json` | `54b0c6238bc636955a7cf8361683f490d8a242412282cdc01274ec290dc98e4d` | 19,588 |

## 4. 边界与回滚

- 只写 `回执/P-209/隔离试跑/v9-化学19题方法卡/` 与新回执/状态；未改 `学业工作台/应用/`、`content/`、法、总表、D 盘数据；未合入正式工作台。
- 回滚：删除本目录即可，不影响 v6/v7/v8 与正式基线。
- 质量口径：化学 19 题方法卡均为 `draft`，工具选择与思考链尚未经一线教师逐卡审定；本样板只证明跨科可复用页面与五步流程，不能宣称「六科方法论已上线」。
- 已知不足：英语 67、生物 22、语文 22 的方法卡未做；物理 14 题答案待核且缺第 7 题；v9 同样无首点统计/计时埋点，无真实学生迁移/回炉复错率数据。

## 5. 开源借鉴卡

- 页面沿用 v7 五步教练骨架与 v6 的本地 MathJax 渲染/无头 Edge 验收方式，无新增外部代码仓库依赖。
- 新增第三方资产：MathJax 3.2.2 `tex-svg-full.js`（Apache-2.0，jsDelivr 官方 npm 镜像下载）——仅因内置 mhchem 化学式扩展需要；已随隔离目录本地保存，不上传 CDN 请求。

## 6. 状态块

| 字段 | 内容 |
|---|---|
| 已用编号 | M-HX-01—M-HX-19（方法卡）；GK2026-HX-01—GK2026-HX-19（引用题号） |
| 已定粒度 | 一题一方法卡；五步：判据 / 工具四选一 / 思考链 / 作答规范 / 回顾校准 |
| 已用词表 | 五步教练、方法卡、工具选择、回炉队列、mhchem、均摊法、三段式法、电子守恒法、物料守恒法、递变分析法、氢键模型法、极性分析法、催化分析法、终始态分析法、逆合成推断法、控制变量法、程序选择法、分类研究法、结构分析法、分离模型法 |
| 已定边界 | 在内：P-209 隔离试跑 v9 化学 19 题方法卡与验收；在外：正式应用/content/法/总表/上线包 |
| 对齐声明 | 承接 2026-12-30 接力下一棒「扩化学 19 题方法卡」；沿用 v7 五步与 v8 多选/闭环口径；化学 19 题为 A 级可自动判分题，答案与解析均来自现有题库，不自行编题 |
