# P-312 / P-315 运行态盘点 audit（只读）

> 范围：只读 `学业工作台/应用/zones/lab/`；只写本目录。日期 2026-12-29。依据日期 2026-12-29。
> 方法：静态读码（read_file / search_files），**未启动浏览器、未跑 git、未联网**；凡“运行态读数/像素”一律未做，已在 §4 列明。
> 所有结论带 file:line；file 相对 `学业工作台/应用/zones/lab/`。

## 1. 物理模式总表（页面：物理演示.html）

物理演示页 9 个子页签由 `data-phy` 按钮声明（物理演示.html:51-59）；哈希激活入口：`phy-basics.js:476-477`（`#<k>` → 点击 `.subtab[data-phy=<k>]`）、`phy-projectile.js:325-329`、`phy-pendulum.js:250-254`、`phy-exam.js:214-215`（`#phy-exam@<id>`）、`phy-graph.js:222`（`#graph*`）。
脚本加载顺序见 物理演示.html:591-632；动态 canvas：`phyExamCanvas` 由 `phy-exam.js:184` innerHTML 创建；`phy-graph` 由 `phy-graph.js:201-205` 挂 4 张卡（每卡 1 canvas）；`createElement('canvas')` 在 lab 下仅 4 处（full-lab-fp-art.js:6、lab-coach.js:1156、lab-sim-input.js:153、phy-problem.js:2806），均不新增页面可见台。

| # | 模式 / 台名称 | 深链 hash | 本台 canvas 数 | 依赖脚本（主） | 依据 |
|---|---|---|---|---|---|
| 1 | 斜面小车（incline） | `#incline` | 3（phyCanvas / phyTape / phyGraph） | phy-basics.js | 物理演示.html:51,84,100,141；phy-basics.js:476-477 |
| 2 | 探究弹簧形变（spring） | `#spring` | 2（springCanvas / spGraph） | phy-basics.js | 物理演示.html:52,171,206 |
| 3 | 探究平抛运动（projectile） | `#projectile` | 1（projCanvas） | phy-projectile.js | 物理演示.html:53,231；phy-projectile.js:325-329 |
| 4 | 电路 · 欧姆定律（circuit） | `#circuit` | 1（circCanvas） | phy-circuit.js | 物理演示.html:54,409 |
| 5 | 单摆测重力加速度（pendulum） | `#pendulum` | 1（pendCanvas） | phy-pendulum.js | 物理演示.html:55,344；phy-pendulum.js:250-254 |
| 6 | 共点力动态平衡（equilibrium） | `#equilibrium` | 1（eqCanvas） | phy-equilibrium.js | 物理演示.html:56,292 |
| 7 | 题图转模拟（problem） | `#problem` | 1（probCanvas） | phy-problem.js | 物理演示.html:57,488 |
| 8 | 教材核心实验台（phy-exam） | `#phy-exam`；子模式 `#phy-exam@<id>` | 1（phyExamCanvas，JS 注入） | phy-exam.js | 物理演示.html:58,63；phy-exam.js:184,214-215 |
| 9 | 运动与电磁图像（graph） | `#graph`（`#graph*` 前缀） | 4（xt/vt/it/ui 各 1） | phy-graph.js + phy-graph-config.js + phy-graph-model.js | 物理演示.html:59,64,630-632；phy-graph.js:201-205,222 |

### 1.1 子模式展开（与上表同台，按 hash 粒度列）

| # | 子模式名称 | 深链 hash | canvas | 依据 |
|---|---|---|---|---|
| 10 | 共点力 · 动态三角形 | 无独立 hash（仅按钮 `data-eq-mode`） | 同 #6 | 物理演示.html:286；phy-equilibrium.js:7-8,560-573 |
| 11 | 共点力 · 拉密定理 | 无独立 hash | 同 #6 | 物理演示.html:287；phy-equilibrium.js:8 |
| 12 | 共点力 · 相似三角形 | 无独立 hash | 同 #6 | 物理演示.html:288；phy-equilibrium.js:8 |
| 13 | 共点力 · 辅助圆 | 无独立 hash | 同 #6 | 物理演示.html:289；phy-equilibrium.js:8 |
| 14 | 共点力 · 晾衣绳 | 无独立 hash | 同 #6 | 物理演示.html:290；phy-equilibrium.js:8 |
| 15 | 题图 · 斜面 incline | 无独立 hash（`data-scen`） | 同 #7 | 物理演示.html:479 |
| 16 | 题图 · 水平面 horizontal | 无独立 hash | 同 #7 | 物理演示.html:480 |
| 17 | 题图 · 传送带 conveyor | 无独立 hash | 同 #7 | 物理演示.html:481 |
| 18 | 题图 · 倾斜传送带 inclineconveyor | 无独立 hash | 同 #7 | 物理演示.html:482 |
| 19 | 题图 · 板块模型 slab | 无独立 hash | 同 #7 | 物理演示.html:483 |
| 20 | 题图 · 滑轮连接体 pulley | 无独立 hash | 同 #7 | 物理演示.html:484 |
| 21 | 题图 · 抛体运动 projectile | 无独立 hash | 同 #7 | 物理演示.html:485 |
| 22 | 图像 · x–t 位移—时间 | `#graph`（卡 key `xt`） | 1（该卡） | phy-graph-config.js:12；phy-graph.js:204 |
| 23 | 图像 · v–t 速度—时间 | `#graph`（卡 key `vt`） | 1 | phy-graph-config.js:26；phy-graph.js:204 |
| 24 | 图像 · i–t 电流—时间 | `#graph`（卡 key `it`） | 1 | phy-graph-config.js:40；phy-graph.js:204 |
| 25 | 图像 · U–I / I–U 伏安特性 | `#graph`（卡 key `ui`） | 1 | phy-graph-config.js:54；phy-graph.js:204 |
| 26 | 教材实验台 · 15 个实验（wl11/wl16/wl18/wl19/wl23/wl24/wl01/wl03/wl05/wl08/wl10/wl12/wl20/wl21/wl22） | `#phy-exam@<id>`（如 `#phy-exam@wl11`） | 1 | phy-exam.js:17-172,214-215,217 |

注：共点力 5 个子模式、题图 7 个场景均无独立 hash（grep `location.hash` 在 phy-equilibrium.js / phy-problem.js 无匹配；物理演示.html:479-485 仅 `data-scen`）——属“未见”，未逐行穷举（见 §4）。

## 2. 物理缺陷表（核对 `回执/P-312/candidate-patch-phy-equilibrium.json`）

**结论：缺陷现状仍在（未修）**。目标文件 `phy-equilibrium.js` 的 448/449/450 三行仍为 `x.F+' N'` / `x.N+' N'` / `x.Fmin+' N'`，与补丁 `before` 完全一致（candidate-patch-phy-equilibrium.json:9-11）。根因：`solve()` 的 `x` 字段走精确式路径（phy-equilibrium.js:93 `ratioExact` / `prodTrig`），非特殊角返回字符串式而非数值；且 `prodTrig` 回退分支 `E.format(G)` 把**数值型** G 传给 `format`，`fromExact` 对非 `{terms}` 输入回落 `int(0)`，于是显示「0 sin 35°」（lab-exact.js:33,89-92；phy-equilibrium.js:57-60,53-56）。

| 缺陷 | file:line | 证据（代码行摘录） | 建议修法 | 手算对照 |
|---|---|---|---|---|
| D1 F 最小值显示「0 sin 35°」应为 10 sin 35° ≈ 5.74 N | phy-equilibrium.js:450（根因 57-60、lab-exact.js:33,92） | `setMetric(3,'F 最小值',x.Fmin+' N');`（:450）；`return v?E.format(v):E.format(G)+' '+name+' '+deg+'°';`（:59）；`function fromExact(x){return x&&x.terms?x:int(0)}`（lab-exact.js:33） | 按候选补丁：`x.Fmin+' ≈ '+(s.G*Math.sin(s.alpha*Math.PI/180)).toFixed(2)+' N'`（candidate-patch:11）；或修 `prodTrig` 回退为 `E.format(E.int(G))` 并保留式+数值 | G=10 N, α=35°：F_min = G·sinα = 10×sin35° = 10×0.573576 = **5.7358 ≈ 5.74 N**（θ=90°−35°=55° 取到） |
| D2 可变力 F 只给符号式无数值 | phy-equilibrium.js:448（值源 :93 `x.F`） | `setMetric(1,'可变力 F',x.F+' N');`（:448）；`x:{F:ratioExact(p.p1,p.p2,p.p2+p.p3),…}`（:93） | 按补丁：`x.F+' ≈ '+(s.G*Math.sin(s.alpha*Math.PI/180)/Math.sin((s.alpha+s.theta)*Math.PI/180)).toFixed(2)+' N'`（candidate-patch:9） | F = G·sinα/sin(α+θ) = 10×0.573576/sin55°(0.819152) = **7.0024 ≈ 7.00 N** |
| D3 固定方向力 N 只给符号式无数值 | phy-equilibrium.js:449（值源 :93 `x.N`） | `setMetric(2,'固定方向力 N',x.N+' N');`（:449）；`N:ratioExact(p.p1,p.p3,p.p2+p.p3)`（:93） | 按补丁：`x.N+' ≈ '+(s.G*Math.sin(s.theta*Math.PI/180)/Math.sin((s.alpha+s.theta)*Math.PI/180)).toFixed(2)+' N'`（candidate-patch:10） | N = G·sinθ/sin(α+θ) = 10×0.342020/0.819152 = **4.1752 ≈ 4.18 N** |
| D4 结论文案同样只有符号式（x.Fmin / x.F / x.N） | phy-equilibrium.js:453（同源 :93） | `txt='…F 最小='+x.Fmin+' N。当前 θ='+s.theta+'°，F='+x.F+' N，N='+x.N+' N。';`（:453） | 按补丁在 x.Fmin/x.F/x.N 后各补 `' ≈ '+数值+' N'`（candidate-patch:12） | 同上：F_min≈5.74 N、F≈7.00 N、N≈4.18 N |
| D5 自检脚本对照：`θ=55°` 时 F 公式值应等于 F_min | phy-equilibrium.js:90,92 | `var F=ok?p.p1*Math.sin(a)/den:NaN;`（:90） | 无需改；作回归断言 | F(55°)=10×0.573576/sin90°=5.7358=F_min ✓；N(55°)=10×0.342020/0.819152=4.1752 ✓（与 D2/D3 同值，因 α+θ=90°） |

补丁验收值来源：`回执/P-312/check-equilibrium-numbers.draft.mjs:20-22`（F≈7.0024、N≈4.1752、Fmin≈5.7358），本轮手算独立复现一致（sin35°=0.573576，sin55°=0.819152，sin20°=0.342020）。

### 2.1 「未运行态实测的模式」清单

本轮**未打开浏览器、无运行态读数**；范围内唯一有运行态实测记录的是 `#equilibrium`（candidate-patch-phy-equilibrium.json:7 “运行态实测：…显示「0 sin 35° N」”）。故以下均标“未运行态实测”，原因＝本子智能体只读代码：

| 模式 | 状态 | 原因 |
|---|---|---|
| 斜面小车 #incline | 未运行态实测 | 只读代码，未开浏览器 |
| 探究弹簧形变 #spring | 未运行态实测 | 同上 |
| 探究平抛运动 #projectile | 未运行态实测 | 同上 |
| 电路 #circuit | 未运行态实测 | 同上 |
| 单摆 #pendulum | 未运行态实测 | 同上 |
| 共点力动态平衡 #equilibrium | **有**运行态实测记录（缺陷 D1–D4） | candidate-patch-phy-equilibrium.json:7 |
| 题图转模拟 #problem | 未运行态实测 | 同上 |
| 教材核心实验台 #phy-exam（15 实验） | 未运行态实测 | 同上 |
| 图像 #graph（4 卡） | 未运行态实测 | 同上 |

## 3. 数学 24 键表（`MathLab.keys`）

来源：`math-lab.js:9`（KEYS 24 项，顺序即页面顺序）；`META` route = `#<key>`（math-lab.js:11-34）；`getParams(key)` = `P[key]` 深拷贝（math-lab.js:2993），默认值见 `DEFAULTS`（math-lab.js:36-61）；哈希入口 `location.hash` 解析（math-lab.js:3975-3977）、`hashchange`（:3982-3985），未识别键回落 `'func'`（:3976）。24 个模块**全部有 canvas**（数学演示.html:89,134,185,234,279,330,378,425,473,526,574,621,670,722,772,821,871,924,975,1029,1082,1130,1184,1234）。风险点均为**静态推断（未运行）**，依据滑杆区间与默认值。

| # | 键 | 参数（getParams 默认值） | canvas | 深链 hash | 风险点 |
|---|---|---|---|---|---|
| 1 | func | `{a:1,h:0,k:0}`（:37） | mathFuncCanvas（:89） | `#func` | 滑杆 a∈[-2,2] step0.1 **含 a=0**（:106），标签却写「a ≠ 0」（:105）→ 退化/除零风险 |
| 2 | trig | `{theta:30}`（:38） | mathTrigCanvas（:134） | `#trig` | θ∈[0,720]（:153）；90°/270° 时 cos=0、tan 无意义（精确表 lab-exact.js:158-181 中 put(90,int(1),int(0))）→ 显示兜底未核 |
| 3 | vector | `{ax:3,ay:1,bx:1,by:3}`（:39） | mathVecCanvas（:185） | `#vector` | 四分量 ∈[-5,5] 含 (0,0)（:203-206）→ 零向量时夹角/投影分母 \|b\| 风险 |
| 4 | ellipse | `{a:5,c:3,phi:60}`（:40） | mathEllipseCanvas（:234） | `#ellipse` | c∈[0,5.5]（:253）可 > a 最小值 3（:252），标签称「自动满足 c < a」→ 是否 clamp 未核 |
| 5 | seq | `{mode:'arith',a1:2,d:1,q:1.5,n:10}`（:41） | mathSeqCanvas（:279） | `#seq` | q∈[0.5,2] step0.1 **含 q=1**（:303）→ 等比求和须分 q=1；arith 模式下 q 行隐藏（:303） |
| 6 | deriv | `{a:1,b:0,c:-3,x0:1}`（:42） | mathDerivCanvas（:330） | `#deriv` | a∈[-2,2] **含 0**（:348），标签「a ≠ 0」（:347）→ 退化为二次函数 |
| 7 | prob | `{n:10,p:0.5,k:5}`（:43） | mathProbCanvas（:378） | `#prob` | k 滑杆 0–20（:398）与 n 1–20（:396）独立 → k>n 组合；是否 clamp 未核 |
| 8 | solid | `{a:4,theta:35,phi:20}`（:44） | mathSolidCanvas（:425） | `#solid` | θ∈[0,360]、φ∈[5,70]（:444-445）为 2.5D 投影角，页面自述「不替代真实角度计算」（:446）→ 读数以公式为准 |
| 9 | stats | `{binWidth:10,q:75,sel:2}`（:45） | mathStatsCanvas（:473） | `#stats` | 组距 10/5 切换（:493-494）后 sel 索引语义不同；百分位数按教材定义（:498） |
| 10 | hyper | `{a:4,b:3,t:0.9}`（:46） | mathHyperCanvas（:526） | `#hyper` | t∈[-1.2,1.2] **含 0**（:546）→ P 落在顶点；a∈[2,6]、b∈[1,6]（:544-545）下界安全 |
| 11 | parabola | `{p:2,t:1.2}`（:47） | mathParabolaCanvas（:574） | `#parabola` | t∈[-1.8,1.8] **含 0**（:593）→ P 在顶点 (0,0)；p∈[1,6]（:592）安全 |
| 12 | normal | `{mu:0,sigma:1,k:1}`（:48） | mathNormalCanvas（:621） | `#normal` | σ∈[0.5,2]（:640）无 0 风险；k∈[0.5,3]（:641）；Φ 数值精度未核 |
| 13 | regression | `{slope:1.2,intercept:0.5,noise:1,pull:0}`（:49） | mathRegressionCanvas（:670） | `#regression` | noise∈[0,2] **含 0**（:690）→ 完全共线 R²=1 边界；pull∈[-6,6]（:691） |
| 14 | indep | `{a:28,b:22,c:16,d:34}`（:50） | mathIndepCanvas（:722） | `#indep` | a,b,c,d∈[1,60]（:740-743）→ 合计>0，χ² 分母安全；期望频数<5 时近似失效（静态，未运行） |
| 15 | triangle | `{a:6,b:5,C:60}`（:51） | mathTriangleCanvas（:772） | `#triangle` | a,b∈[2,10]、C∈[20,160]（:790-792）→ 两边夹角恒构成三角形；钝角/正弦定理多解判定未核 |
| 16 | binomial | `{n:6,k:2}`（:52） | mathBinomialCanvas（:821） | `#binomial` | n∈[1,10]（:839）与 k∈[0,10]（:840）独立 → k>n 组合；未核 |
| 17 | perm | `{n:6,m:2,mode:'comb'}`（:53） | mathPermCanvas（:871） | `#perm` | m 滑杆上界固定 6（:894）、n 可 2–10（:893）→ m>n 组合；未核 |
| 18 | hypergeo | `{N:10,M:4,n:4,k:1}`（:54） | mathHypergeoCanvas（:924） | `#hypergeo` | M∈[0,10] 与 N∈[5,20] 独立（:942-943）、k∈[0,4]（:945）→ M>N、k>min(n,M) 非法组合；未核 |
| 19 | condprob | `{pA:0.5,pB:0.4,pAB:0.2,dir:'BA'}`（:55） | mathCondprobCanvas（:975） | `#condprob` | pAB 上界固定 0.4（:995），pA/pB 可低至 0.05（:993-994）→ pAB>min(pA,pB) 非法概率；标签称「受约束」（:995）但滑杆静态 |
| 20 | bayes | `{prior:0.2,sens:0.9,fpr:0.1,focus:'tp'}`（:56） | mathBayesCanvas（:1029） | `#bayes` | prior∈[0.01,0.6]、sens∈[0.5,0.99]、fpr∈[0.01,0.5]（:1047-1049）→ 分母>0；风险低 |
| 21 | explog | `{a:2.0,x0:1.2}`（:57） | mathExplogCanvas（:1082） | `#explog` | a∈[0.2,3] step0.1 **含 a=1.0**（:1100），标签「a > 0 且 a ≠ 1」→ 底数 1 退化 |
| 22 | complex | `{a:3,b:2,c:1,d:1,mode:'mul'}`（:58） | mathComplexCanvas（:1130） | `#complex` | c,d∈[-4,4] step0.5 **含 (0,0)**（:1154-1155）→ 除法模式 w=0 除零；默认 mul（:58） |
| 23 | zero | `{c:1,lo:1,hi:2,k:3}`（:59） | mathZeroCanvas（:1184） | `#zero` | lo∈[-2.5,2.3]、hi∈[-2.3,2.5]（:1203-1204）→ lo≥hi 或 f(lo)·f(hi)>0（无变号）风险 |
| 24 | ineq | `{a:1,b:4}`（:60） | mathIneqCanvas（:1234） | `#ineq` | a,b∈[0.4,4]（:1252-1253）正数安全；H≤G≤A≤Q 均值链显示精度未核 |

## 4. 未核项（不许编，逐条写原因）

1. **运行态实测全部缺失**：本子智能体只读代码，未开浏览器，24 个数学键与 9 个物理台的运行态读数、canvas 像素、事件响应均未测；§3 风险点一律为“静态推断”。
2. **动态 canvas 数**：#phy-exam 的 `phyExamCanvas`（phy-exam.js:184）与 #graph 的 4 卡（phy-graph.js:201-205）依据源码推断，未实测 DOM 数量。
3. **equilibrium 5 子模式 / problem 7 场景无独立 hash**：仅 grep 未见 `location.hash` 匹配（phy-equilibrium.js、phy-problem.js），未逐行穷举确认“确实没有”。
4. **数学越界参数是否被 clamp**：`math-lab.js` 3992 行，本轮只读头部（:1-120）、尾部（:3940-3992）与 HTML 控件，未逐函数读 24 个 `draw*`（:204-2711）；ellipse c>a、prob/binomial k>n、perm m>n、hypergeo 非法组合、condprob pAB 越界、func a=0、explog a=1、complex w=0、zero 区间无效、vector 零向量等是否兜底，**未核**。
5. **数学 `#key@info-xxx` 浮层深链**：lab-coach.js:1259 有 `#[a-z0-9]+@info-([a-z]+)` 匹配，是否对 24 键生效未核。
6. **物理 hash 前缀冲突**：phy-graph.js:222 用 `indexOf('#graph')===0` 前缀匹配，`#graph` 与假设的 `#graph@xt` 是否都进 graph 未核。
7. **回执依据边界**：candidate-patch-phy-equilibrium.json 的“运行态实测”是他人记录，本轮未复跑浏览器，仅静态确认缺陷仍在（phy-equilibrium.js:448-450,453）。

## 5. 建议的 check 脚本清单（文件名 + 断言点）

| 文件名 | 断言点 |
|---|---|
| `check-phy-modes-hash.mjs` | ① 物理演示.html:51-59 的 `data-phy` 集合 = {incline,spring,projectile,circuit,pendulum,equilibrium,problem,phy-exam,graph}（9 个）；② 每个 tab 对应内容容器 id 存在（:65,153,213,275,327,391,461,63,64）；③ 每台静态 canvas ≥1（incline 3/spring 2/其余 1，graph 4 由 JS）；④ 脚本文件存在且 物理演示.html:591-632 引用齐全 |
| `check-phy-equilibrium-numbers.mjs` | ① G=10,α=35°,θ=20° → F≈7.00 N、N≈4.18 N、Fmin≈5.74 N（θ=55°）；② F(55°)=Fmin（闭合校验）；③ 源码 phy-equilibrium.js:448/449/450/453 含 `≈` 且 `toFixed(2)`（补丁在位即通过，现应为 FAIL）；④ `prodTrig` 对非特殊角不再输出 `0 sin` |
| `check-phy-graph-presets.mjs` | ① phy-graph-config.js 预设 key 集合 = {xt,vt,it,ui}（:12,26,40,54）；② phy-graph.js:204 mountGrid 4 卡；③ 每卡 1 canvas |
| `check-phy-exam-modes.mjs` | ① `PhyExam.keys` 长度=15 且 id 与 phy-exam.js:19-172 一致；② `#phy-exam@wl11` 等深链映射（phy-exam.js:214-215）；③ `phyExamCanvas` 存在（:184） |
| `check-phy-problem-scenarios.mjs` | ① 物理演示.html:479-485 的 `data-scen` 7 个与 phy-problem.js 场景表一致；② 每场景有参数与方程输出 |
| `check-math-keys.mjs` | ① `MathLab.keys.length===24`（math-lab.js:9）；② 与 数学演示.html:43-66 的 24 个 `data-math` 顺序一致；③ 每键 `META[k].route==='#'+k`（:11-34）；④ 每键 canvas 存在（HTML:89…1234）；⑤ `getParams(k)` 返回 DEFAULTS 深拷贝（:2993） |
| `check-math-hash-deeplink.mjs` | ① `#<key>` 初始解析命中（math-lab.js:3975-3977）；② 非法 hash 回落 `func`；③ `hashchange` 切模块（:3982-3985）；④ 24 键逐个不抛错 |
| `check-math-param-bounds.mjs` | ① 各 `<input type="range">` 的 value 与 DEFAULTS 一致；② 对高风险组合（ellipse c>a、func a=0、explog a=1、condprob pAB>min(pA,pB)、perm m>n、prob/binomial k>n、hypergeo M>N 或 k>n、complex w=0、zero lo≥hi、vector 零向量）断言输出不含 NaN/Infinity 且读数栏有兜底 |

## 6. 状态块

| 字段 | 内容 |
|---|---|
| 已用编号 | 无（只读盘点，不占知识点编号） |
| 已定粒度 | 物理：9 台 + 5 子模式 + 7 场景 + 4 图像卡 + 15 教材实验；数学：24 键 |
| 已用词表 | 深链 hash、canvas 数、依赖脚本、未运行态实测、静态推断 |
| 已定边界 | 只读 `应用/zones/lab/`；只写本目录 audit.md 与 HANDOFF.md；未跑 git/打包/联网/浏览器 |
| 对齐声明 | 物理缺陷以 candidate-patch-phy-equilibrium.json 为对照，结论＝仍在（phy-equilibrium.js:448-450,453）；数学键表以 math-lab.js:9,36-61 为准 |
