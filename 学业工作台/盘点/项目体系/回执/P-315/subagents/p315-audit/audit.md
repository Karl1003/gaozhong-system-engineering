# P-315 数学演示 · 首棒盘点（子智能体 p315-audit 实测；主对话代写落盘）

> 说明：子智能体 `p315-audit` 读盘核验完成但工具预算（14 次）耗尽未写盘，本文件由主对话按其回传正文**代写落盘**；数字为其实测（`node --check` PASS、24 键对齐 0 差异）。主对话未逐条复跑，引用时以「实测（子智能体）」标注。

- 只读盘点；未改 `应用/`、`content/`、`registry.json`
- 证据口径：`文件:行号`｜日期：2026-12-29

## 1 24 模块表

注册表：`应用/zones/lab/math-lab.js:9`（KEYS，24 键）／`:10-35`（META title/en/route）／`:36-61`（DEFAULTS）；滑块定义：`应用/zones/lab/数学演示.html`。参数写作 `名=默认 [min,max] step（文件:行号）`。

| # | 键 | 标题 | route | META 行 | DEFAULTS 行 | 可调参数（滑块变量 / 默认 / 范围 / 行号） |
|---|---|---|---|---|---|---|
| 1 | func | 函数图像与变换 | #func | 11 | 37 | a=1 [-2,2] 0.1（数学演示.html:106）；h=0 [-3,3] 0.1（:107）；k=0 [-2,2] 0.1（:108） |
| 2 | trig | 单位圆与三角函数 | #trig | 12 | 38 | theta=30 [0,720] 1（:153） |
| 3 | vector | 平面向量与数量积 | #vector | 13 | 39 | ax=3 [-5,5] 0.5（:203）；ay=1 [-5,5] 0.5（:204）；bx=1 [-5,5] 0.5（:205）；by=3 [-5,5] 0.5（:206） |
| 4 | ellipse | 椭圆定义与离心率 | #ellipse | 14 | 40 | a=5 [3,6] 0.5（:252）；c=3 [0,5.5] 0.1（:253）；phi=60 [0,360] 1（:254） |
| 5 | seq | 数列与求和 | #seq | 15 | 41 | mode='arith'（按钮 :298-299）；a1=2 [-10,10] 0.5（:301）；d=1 [-5,5] 0.5（:302）；q=1.5 [0.5,2] 0.1（:303）；n=10 [1,12] 1（:304） |
| 6 | deriv | 导数与单调性 | #deriv | 16 | 42 | a=1 [-2,2] 0.1（:348）；b=0 [-3,3] 0.1（:349）；c=-3 [-4,4] 0.1（:350）；x0=1 [-3,3] 0.1（derivX :351） |
| 7 | prob | 二项分布与概率 | #prob | 17 | 43 | n=10 [1,20] 1（:396）；p=0.5 [0.05,0.95] 0.05（:397）；k=5 [0,20] 1（:398） |
| 8 | solid | 立体几何与 2.5D 投影 | #solid | 18 | 44 | a=4 [1,6] 0.5（:443）；theta=35 [0,360] 1（:444）；phi=20 [5,70] 1（:445） |
| 9 | stats | 频率分布直方图与数字特征 | #stats | 19 | 45 | binWidth=10（按钮 :493-494）；q=75 [25,95] 1（statsQ :497）；sel=2（内部选中，无滑块） |
| 10 | hyper | 双曲线与渐近线 | #hyper | 20 | 46 | a=4 [2,6] 0.5（:544）；b=3 [1,6] 0.5（:545）；t=0.9 [-1.2,1.2] 0.1（:546） |
| 11 | parabola | 抛物线与焦点准线 | #parabola | 21 | 47 | p=2 [1,6] 0.5（:592）；t=1.2 [-1.8,1.8] 0.05（:593） |
| 12 | normal | 正态分布与 3σ 原则 | #normal | 22 | 48 | mu=0 [-3,3] 0.5（:639）；sigma=1 [0.5,2] 0.1（:640）；k=1 [0.5,3] 0.25（:641） |
| 13 | regression | 线性回归与最小二乘 | #regression | 23 | 49 | slope=1.2 [-2,2] 0.1（:688）；intercept=0.5 [-3,3] 0.5（:689）；noise=1 [0,2] 0.1（:690）；pull=0 [-6,6] 0.1（:691） |
| 14 | indep | 独立性检验与 2×2 列联表 | #indep | 24 | 50 | a=28 [1,60] 1（:740）；b=22 [1,60] 1（:741）；c=16 [1,60] 1（:742）；d=34 [1,60] 1（:743） |
| 15 | triangle | 解三角形与正余弦定理 | #triangle | 25 | 51 | a=6 [2,10] 0.5（:790）；b=5 [2,10] 0.5（:791）；C=60 [20,160] 1（:792） |
| 16 | binomial | 计数原理与二项式定理 | #binomial | 26 | 52 | n=6 [1,10] 1（binN :839）；k=2 [0,10] 1（binK :840） |
| 17 | perm | 排列与组合 | #perm | 27 | 53 | mode='comb'（按钮 :890-891）；n=6 [2,10] 1（permN :893）；m=2 [1,6] 1（permM :894） |
| 18 | hypergeo | 超几何分布与不放回抽样 | #hypergeo | 28 | 54 | N=10 [5,20] 1（geoN :942）；M=4 [0,10] 1（geoM :943）；n=4 [1,8] 1（geoS :944）；k=1 [0,4] 1（geoK :945） |
| 19 | condprob | 条件概率与事件独立性 | #condprob | 29 | 55 | pA=0.5 [0.05,0.95] 0.05（condPA :993）；pB=0.4 [0.05,0.95] 0.05（:994）；pAB=0.2 [0,0.4] 0.05（:995）；dir='BA'（按钮 :998-999） |
| 20 | bayes | 全概率公式与贝叶斯公式 | #bayes | 30 | 56 | prior=0.2 [0.01,0.6] 0.01（:1047）；sens=0.9 [0.5,0.99] 0.01（:1048）；fpr=0.1 [0.01,0.5] 0.01（:1049）；focus='tp'（按钮 :1052-1053） |
| 21 | explog | 指数函数与对数函数 | #explog | 31 | 57 | a=2 [0.2,3] 0.1（explogA :1100）；x0=1.2 [-1.5,1.5] 0.1（explogX :1101） |
| 22 | complex | 复数与复平面 | #complex | 32 | 58 | a=3 [-4,4] 0.5（:1152）；b=2（:1153）；c=1（:1154）；d=1（:1155）；mode='mul'（按钮 :1149-1150） |
| 23 | zero | 函数零点与二分法 | #zero | 33 | 59 | c=1 [-2,2] 0.1（:1202）；lo=1 [-2.5,2.3] 0.1（:1203）；hi=2 [-2.3,2.5] 0.1（:1204）；k=3 [0,6] 1（:1205） |
| 24 | ineq | 基本不等式与均值链 | #ineq | 34 | 60 | a=1 [0.4,4] 0.2（:1252）；b=4 [0.4,4] 0.2（:1253） |

- **数 = 24**（KEYS 24 / META 24 / DEFAULTS 24，无缺项；子智能体脚本核验 missing=[]）。
- 轮播与导航：`math-lab.js:3941-3946`（`mathPos` 显示「i+1 / 24 · 标题」）；`:3965-3968` `stepModule(±1)`（上一个/下一个，`mathPrev`/`mathNext` 绑定 `:3979-3980`）；`:3953-3963` `startTour()` 轮播（3200ms 间隔，`:3981` 按钮绑定）。
- **hash 路由**：初始化 `:3975-3976`（读 `location.hash` → 命中 KEYS 则 setModule，否则回落 `func`）；**hashchange 监听 `:3982-3984`**（`KEYS.indexOf(k)>=0 && k!==state.key` 才切换）。
- 对外句柄 `window.MathLab`（`:3989`，version 3.1.0，含 `modules/keys/setModule/setParams/getParams/tour`）；`setModule` 定义 `:2824`，`setParams` 定义 `:2839`，`getParams` 定义 `:2993`。
- 附注：副标签文案与 META 标题存在措辞差（如 stats「…与统计」vs META「…与数字特征」），不影响路由键。

## 2 hashRoutes 对齐

- `plugin.json` 的 `hashRoutes['数学演示.html']`：**24 键**，起始行 `plugin.json:114`。
- 比对结果（程序核验）：route→hashRoutes 缺 **0**；hashRoutes→route 多 **0**；**顺序完全一致** → **差异数 = 0**。

## 3 #vector params schema（草案）

- targetId：`数学演示.html#vector`；模块键 `vector`（`math-lab.js:13`），路由键 `#vector`。
- 写入路径：`MathLab.setParams('vector', patch)`（`math-lab.js:2839`）/ 读 `getParams('vector')`（`:2993`）。

| 键名 | 类型 | 单位 | 默认值 | 范围 | 步长 | 可缺省 | 证据 |
|---|---|---|---|---|---|---|---|
| ax | number | 无（坐标分量） | 3 | [-5, 5] | 0.5 | 是 | math-lab.js:39；数学演示.html:203 |
| ay | number | 无（坐标分量） | 1 | [-5, 5] | 0.5 | 是 | math-lab.js:39；数学演示.html:204 |
| bx | number | 无（坐标分量） | 1 | [-5, 5] | 0.5 | 是 | math-lab.js:39；数学演示.html:205 |
| by | number | 无（坐标分量） | 3 | [-5, 5] | 0.5 | 是 | math-lab.js:39；数学演示.html:206 |

- 默认值 `{ax:3, ay:1, bx:1, by:3}`（`math-lab.js:39`），与 HTML value 一致（:203-206）。
- 单位：输入未定义单位，按坐标分量（无量纲）记，不默认加单位。
- **status = 待接**：`lab-math` 未在 `tool-index` / `registry.json` 登记 → **不得标可用**；`数学演示.html#vector` 只是约定 targetId，登记后方可达。
- 语义参考：`vectorInfo`（`math-lab.js:378-386`）算 dot/cross/|a|/|b|/cos/θ/proj/rel；`syncVectorUI`（`:418-434`）。

## 4 lab-math 登记候选

- 现状：`content/toolbox/registry.json` 共 **21** 条（`total:21`，`tools` 长度 21），`group=lab` 仅 5 条（lab-catalog / lab-phy / lab-chem / lab-bio / lab-model），**无 `lab-math`、无「数学演示」**（程序核验 has=False）。
- 现有条目字段集（并集）：`id / title / group / status / folds / buttons / tables / route / embed / desc`（部分含 `aiCallable`）。注意：现有用 `title`（非 name）、`embed`（非 entry）。
- 候选条目见同目录 `lab-math-registry-entry.json`（含 `entry`、`hashRoutes` 24 键），**未改 registry.json**（归主线/P-301）。
- 登记后可达性实测清单（**需浏览器，待核**）：`openTool('lab-math',{hash:'#explog'})` → `#/lab/...`；本机无浏览器运行态，未实测。

## 5 P-303 联动口径（3 行）

1. 图像数形统一走 K-02 共用接口 `graph?graphView=&preset=` 与 `formula?q=`，数学侧**不另起一套**画布/接口，只提供「模块键 → graphView/preset 名」的参数同步约定。
2. 现状：`graphView`/`preset`/`q` 查询参数**消费点 0 落地**（P-303 盘点：未落地；`normalizeGraphView` 仅产出 view），且 `lab-math` 未登记 → 数学侧同步约定同为 **待接**。
3. 草案约定：数学模块的 `graphView` 恒为 `math`；`preset` 取模块键（候选 func/explog/vector/…）；`formula` 侧 `q` 用模块标题/关键词；preset key 白名单待 P-303 出枚举后冻结，前置阻塞同 R-05。

## 6 静态回归

- `node --check 学业工作台/应用/zones/lab/math-lab.js` → **PASS**（exit 0，子智能体实测）。
- 24 键 vs `plugin.json hashRoutes['数学演示.html']` 24 键对齐脚本 → **0 差异**（子智能体实测）。
- 浏览器运行态 → **待核（需浏览器）**；缺工具：真实浏览器连接器 `available=false`。

## 7 一句话结论

数学演示 24 模块注册表齐备、route 与 plugin hashRoutes 24 键零差异、`#vector` 四参数 schema 已定；`lab-math` 尚未登记（registry 21 条无此条）→ targetId 与 K-02 参数同步均为 **待接**，下一棒：登记 `lab-math`（P-301/主线）+ 浏览器实测可达性。
