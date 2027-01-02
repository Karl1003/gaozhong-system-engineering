---
name: sz-lab-subject-excellence
description: 单科实验室极致化方法（P-316 试点：化学）。当要把某学科实验室从平均推进到极致、或把领先学科的对象建模/场景接入/实验配方/现象记录/证据验收方法迁移到其他学科或其他工程时使用。触发词：单科极致、优先一门、化学做到极致、实验室深化、模型复用、方法迁移、subject excellence。
---

# sz-lab-subject-excellence · 单科实验室极致化与迁移

- 项目号：P-316（守中致通 · 全真实验室）
- 成熟度：试跑（第二十二轮以化学为首个试点；第二十四轮形成通用现象过渡引擎并覆盖化学 14 配方；第二十五轮形成通用仪器屏显引擎 `M.screen`＋`drawScreens` 与实时屏显放大镜、玻璃棒搅拌、滴定逐滴/半滴细节；同一流程在第二、第三个学科或工程稳定跑通 ≥3 次后升「可交接」）
- 定位：不要求各科同步完善；先把一门学科做到「对象真实、场景完整、实验可做、现象可见、记录可查、证据可验」，再把过程资产抽象成可迁移接口与清单，供其他学科与其他工程复用。

## 一、输入

1. 学科课程要求实验清单（如化学 18 项必做）与工位/场景清单。
2. 真实参照：国家标准/行业标准尺寸、真实实验视频与实拍图片、教材装置图、真实试剂颜色与现象描述。
3. 现有代码入口：对象模型库、3D 场景构建、台面配方与操作内核、记录本、测试与真机冒烟脚本。
4. 约束：性能预算（面数/帧耗）、既有测试断言、并行窗口边界（只改本线路径）。

## 二、输出

1. 对象层：每物件独立代码模型（真实比例、厚度、刻度、标签、瓶塞/盖子、液体/粉末/沉淀/气体状态），支持 full/mid/lite 档与统一构建函数。
2. 场景层：在对应工位接入新对象，保留可拾取 ID、动态引用（`d.liquids` 等）与测试颜色标记。
3. 实验层：至少一个课程核心实验进入台面操作，支持拖放 + 旁侧动作按钮双通道、错误操作教学化提示、步骤状态机。
4. 现象层：颜色变化、沉淀生成与转化、气体、分层、渐进演化等可见；记录本自动沉淀实验名、现象、结论与操作时间线。
5. 证据层：离线测试全绿 + 真机无头 Edge 冒烟 + 截图 + 面数/帧耗记录 + 回执与状态。
6. 复用层：本 Skill 与接口契约（新增模块、导出函数、测试命令、常见坑）。

## 三、五步三刀对账

- 定边界：一次只选一门学科，不与其余学科同步；试点外学科不改或只保留兼容。
- 拆结构：对象建模 → 场景接入 → 实验配方 → 现象与记录 → 证据与复用，五层分开验收。
- 找接口：对象库暴露稳定 `make*/add*` 函数；配方走 `LabBenchRecipes.add` 统一字段；场景调用只替换静态外观，不碰动态引用与拾取协议。
- 看反馈：每步都有可机检信号（面数、NaN、配方通关、现象颜色、记录写入、截图可读）。
- 算权衡：优先细节密度与可操作性的平衡；新增面数控制在预算内，性能退化超 30% 先减档或合并零件。

## 四、工作流（七步）

1. **清单盘点**：把学科课程实验逐项打勾：对象模型 / 场景模型 / 台面配方 / 现象 / 记录 / 证据；列出空白与粗糙点，选 1 个「高辨识度 + 可贯穿多种现象」的实验作为本轮样板。
2. **对象建模**：先写真实尺寸表与来源标准；用旋转成型（lathe）做玻璃器皿轮廓、口沿、厚底、刻度、液面、沉淀/内容物；每类构件独立函数可单测。
3. **场景接入**：在 `3d/fulllab-3d-world.js` 中只替换静态占位几何，保留既有 pick id、`d.*` 动态件与测试颜色常量；新模块必须按依赖顺序挂到页面与 Node 测试加载列表。
4. **实验配方**：按状态机写 `setup / steps / actions / act / drop / tag / phenomenon / readouts / result`；每个步骤同时可在台面拖放与按钮触发；错误操作给「为什么错 + 应该怎么做」的提示；至少一条多阶段演化（如白色→灰绿→红褐）。
5. **现象与记录**：把反应结果写进对象 `data`（颜色/液位/沉淀/气体/浊度），浮签 `phenomenon` 指向具体物件；`readouts` 列关键读数与方程式；完成时 `result()` 输出结论，记录本自动入库。
6. **证据验收**：离线测试 + 真机冒烟 + 截图；记录面数、绘制耗时、配方通关数、错误路径零失败。
7. **抽象复用**：把本轮新增的函数签名、加载顺序、测试命令、断言陷阱、现象数据字段写回本 Skill；下一个学科只换「内容数据 + 构件清单」，复用同一接口与验收表。

## 五、接口契约（化学试点样例）

- 3D 瓶罐：`FullLab3DVessels`（`build/place/put/addWallShelf/addWallCabinet/addStore/addBench/addCounterSet/addStationSet/addTableBottles`）。
- 3D 化学器皿：`FullLab3DChem`（`makeBeaker/makeConical/makeRoundFlask/makeCylinder/makeTestTube/makeFunnel/makeEvapDish`、`beakerShell/addBenchSet/addHoodSet`），文件 `zones/lab/3d/fulllab-3d-chem.js`，加载顺序在 `fulllab-3d-vessels.js` 之后、`fulllab-3d-world.js` 之前（HTML 与 `fulllab-3d-test.cjs` 同步）。
- 台面对象：`LabBenchModels.add(id, name, desc, size, buildFn, center)`，每物件一个 `bench/models/<kebab>.js`，HTML 按序引入。
- 台面配方：`LabBenchRecipes.add({ id, station, subject, title, goal, note, safety, setup, steps, actions, act, drop, tag, phenomenon, readouts, result })`，每配方一个 `bench/recipes/<kebab>.js`，HTML 与 `bench-test.cjs` 同步加载并补通关器。
- 现象过渡（第二十四轮）：模型层 `M.sec(t) / M.prog(d,t,key,dur) / M.ramp(d,t,key,dur) / M.mix / M.fade(d,t,key,fallback,dur)`；配方层 `K.tint(data,key,val,dur)`（`key='liquid'` 自动写 `liquidColor` 与 `liquidColorFrom`）、`K.lvl(data,val,dur)`、`K.grow(data,key,dur)`、`K.tween(data,key,val,dur)`、`K.fx(S,dur)`、`K.clearTw(data,keys)`；数据契约＝目标值 + `From` + `At` + `Dur`；调度层 `needsAnim` 扫描 `S.fxUntil` 与全部 `*At/*Dur`。字段即时终值必须保留，模型负责从 `From` 渐变到目标值。
- 仪器屏显（第二十五轮）：模型文件调 `M.screen(id, function(data, tSec, obj){ return {pos, text, size, maxW, text, color, alpha, align, glow, tiltX, halo, minPx} | [...] })`；`pos` 为模型局部坐标（`drawScreens` 自动叠加物件的 `o.x/z` 与台面高度）；`bench-work.js` 在 `C.render` 之后统一做屏幕投影绘制，**最小字号默认 7.2px**（避免远处小仪器因像素小于阈值被整段跳过），`halo` 给深色玻璃刻度加白描边；**选中或悬浮任一屏显 ≤3 行的仪器时，画布右上角自动显示「实时屏显」放大镜**（>3 行刻度类不触发）。数据契约：`K.display(d,val,dur)` 写 `display/displayFrom/displayAt/displayDur`，模型用 `M.prog(d,t,'display',dur)` 在 `At..At+Dur` 内滚动；连续电源用 `on/onAt/onDur/voltage/current` 且 `M.prog(d,t,'on',1.15)` 的键必须与数据字段前缀一致。
- 搅拌与滴定（第二十五轮）：配方调 `K.stirRod(S, rod, beaker, dur)` 把玻璃棒落位到 `beaker.x-0.084, beaker.z` 并写 `stirAt/stirDur` 与杯内 `swirlAt/swirlDur`；`models/glass-rod.js` 绕尖端做 ±0.016 m 圆周摆动，结束回静止。滴定配方 `dropAt(S, mode, count, dur)` 写 `dripAt/dripMode/dripCount/dripDur`：`fast` 6 滴/1.15s、`slow` 5 滴/1.1s、`half` 1 滴/1.3s（尖嘴悬挂→胀大→滑向瓶壁淡出）；`models/burette.js` 用 6 条 `M.screen` 输出 50/40/30/20/10/0 刻度数字，滴液先胀大再加速下落并带短液尾；锥形瓶另有 `place` 按钮动作与拖放双通道。
- 截图/冒烟：真实无头 Edge CDP 脚本放 `回执/P-316/tools/roundNN-*.mjs`，输出 JSON + PNG 到 `回执/P-316/验收证据/roundNN-*/`。

## 六、验收命令（应用根：`E:\高中系统工程\学业工作台\应用`）

```powershell
node zones/lab/3d/fulllab-3d-test.cjs
node scripts/check-fulllab-3d.cjs
node zones/lab/bench/bench-test.cjs
node scripts/check-lab-data-bridge.cjs
node scripts/check-lab-contract.mjs
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-316\tools\round25-chem-smoke.mjs"
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-316\tools\round24-chem-smoke.mjs"
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-316\tools\round23-chem-smoke.mjs"
```

判据：离线测试全 PASS；配方 `SOLVE solved=total`；真机冒烟 `jsError=0` 且关键步骤/截图可读；新增无 NaN；面数不超新预算；未触碰并行线文件。

## 七、数据反馈字段

- 对象层：类别数、单件面数、总面数、是否有 NaN/空网格、真实尺寸标准命中数。
- 场景层：学科总面数、新增物件数、pick 覆盖是否保持、动态件数量是否不变。
- 实验层：配方总数、自动通关数、步骤数、错误路径数、拖放与按钮双通道覆盖。
- 现象层：现象阶段数、颜色/沉淀/气体/渐变覆盖、记录本写入成功率。
- 性能：真机帧耗时均值/95 分位、JS 测试代理耗时、单帧可见面数。

## 八、常见坑

1. 新模块只在 HTML 引入、忘了 Node `vm` 加载列表，导致测试仍走旧分支；两处必须同步，且放在依赖方之前。
2. 替换场景占位几何前不 grep 颜色断言与动态引用：`pick` ID、`d.liquids/precip/gas/needles/glows` 等一删就坏测试或交互。
3. 3D 世界构建函数有单文件行数上限（≤800），大块器材要抽到独立模块，用 `if (MODULE)` 兼容加载顺序。
4. 实验现象只改 `message` 不改物件 `data`，画面上看不到变化；每条现象必须落到颜色/液位/沉淀/气体/浊度等可渲染字段。
5. 只做拖放不做按钮、或只做按钮不做拖放，都会降低可用性；两通道共用同一个 `applyReagent` 核心。
6. 多个窗口并行时不要 `git add -A`；共享注册表被并行改动时，避免把他人改动一并提交。
7. 面数预算阈值写在测试里，新增真实细节后需同步阈值并在回执里说明依据，不可悄悄删断言。
8. 现象顺序不能跳：状态机 `steps[].done` 与 `target` 必须和实际允许的操作顺序一致；错误前置操作给提示而不是静默。
9. 时间基准不要用 `Date.now() % 100000 / 1000`（每 100 秒回绕一次）：跨回绕点的 `At` 会让过渡卡在起始帧；统一用 `Date.now()/1000` 单调秒，并让 `buildItems`、`needsAnim`、`K.nowSec`、模型默认 `M.sec` 四处同源。
10. `needsAnim` 对持续状态（`steam/boiling/lit/on/dripping`）要区分「持续现象」与「有限时长的过渡」：有时长的用 `*At/*Dur` 调度，到时模型必须画回终态（不画任何中间粒子），否则停帧后会留下冻结水珠/粒子。
11. 屏显投影必须有最小字号保底：1080/1280 宽下台面深度约 2.7 m、像素约 347 px/m，0.0115 m 字高只有 4 px，按 `fs < 4.5 跳过` 会让电源屏与滴定管刻度整段消失；用 `minPx`（默认 7.2）保底并配合 `maxW` 收窄，别用删屏显来「解决」重叠。
12. `M.prog(d,t,'on',1.15)` 的键必须与数据 `onAt/onDur` 的前缀一致；写错成 `'power'` 时 `prog` 读不到 `powerAt` 会永远停在 0，测试需断言中段读数非终值才能发现。
13. 屏显数据滚动（`displayFrom→display`）期间，模型取 `M.prog(d,t,'display',dur)` 的 `dur` 要小于或等于配方 `K.display` 写入的 `displayDur`；终点必须回落到目标字符串（`Math.abs(num-v)<0.005` 取 `num`），否则最后一帧会卡在 4.99 之类的邻近值。
14. 滴定管液滴是**标量网格**（每滴一个 sphere/cylinder），不要给单个 item 传数组 `scale`；`half` 滴必须在 `dripDur` 内走完悬挂→靠壁→淡出三段并回到基线，否则停帧后尖嘴会残留半滴。
15. 模型测试用 `LabBenchModels.get(id).screen(data, tSec)` 直接断言文本；真机验证还要断言几何/投影落位（例如玻璃棒 `rod.x = beaker.x-0.084`），并检查截图确认放大镜与物理屏显均清晰、无遮挡。

## 九、来源与许可

- 本 Skill 为本工程自建方法资产，无外部代码拷贝。
- 真实尺寸与器材参照：GB/T 28211-2011（烧杯）、GB/T 24464-2009（锥形瓶）、GB/T 21298-2007（试管）、QB/T 1457-2006（漏斗）、JY/T 0452-2011（试剂瓶）、GB/T 11414-2007（广口/细口瓶）、GB/T 12806-2011（容量瓶）。
- 学科现象依据高中化学教材（必修第一册铁及其化合物、选择性必修化学平衡与滴定）通用表述。
## 十、实验目录唯一底账与 3D 分层互通（第二十六轮）

- 唯一底账是 zones/lab/experiments-data.js 的 LAB_CATALOG（103 卡）；不要另建第二份实验清单。演示侧读卡内 isual（2D/2.5D），全真侧读追加的 ench3d（3D），顶层 channels 记录两种维度。
- ench3d 只追加不改原卡：C.labs[].bench3d = { recipeIds, relation, note }；关系用 xact / variant / partial / related 四类；无法对应的通用/仪器/拓展配方放 C.bench3d.extensions，保证每个 LabBenchRecipes.ids() 都有归属。
- 改映射后跑 回执/P-316/tools/catalog-links-apply.mjs 幂等重写追加块（脚本尾部有 MARK，会先裁掉旧块），再跑 ench-test.cjs 的 CATALOG 段核对：103 卡、mappedCards 19、卡内配方 21、总配方 31、extensions 10、抽检映射与页面脚本加载。
- 全真页要加载 xperiments-data.js 与 ench/bench-catalog.js；ench-work.js 右侧实验便签显示目录卡徽标（编号·卡名·关系·差异说明），记录本保存并导出 catalog（Markdown 行 / CSV「目录卡」列 / 纸页）。
- 关系不要硬凑：粗盐提纯（物理法）只 elated 化学沉淀法 HX-LAB-4；气垫导轨只 elated WL-02；伏安法测电阻只 partial WL-13；PCR 与电泳分别 partial 同一张 SW-36。差异写进 
ote，由目录侧裁定，不擅自改目录卡正文。
- 需要真机验证时跑 回执/P-316/tools/round26-catalog-smoke.mjs（真实 Edge 8 项，断言目录统计、徽标文本、拓展提示、记录本导出）。

## 十一、电解类实验与仪器屏显（第二十七轮）

- 每个新物件仍是一物一文件：`models/carbon-rod.js` 单文件承载石墨电极全部状态（红/黑导线夹与导线、`bubbles/bubbleIntensity`、`coated/coatedAt/coatedDur` 铜层渐进生长）；`models/test-paper.js` 承载湿润淀粉碘化钾试纸（`wet`、`blue/blueAt/blueDur` 随 Cl₂ 变蓝）。新增试剂与颜色统一进 `full-lab-data.js` 与 `recipe-kit.js` 的 `RCOL`，不要写死在配方里。
- 电解类配方用「状态字段 + At/Dur 过渡」驱动画面：阴极镀层、阳极气泡、溶液颜色由 `[58,142,178]` 渐变到 `[198,224,216]`、试纸变蓝；`result` 必须写出电极反应与总反应，记录本结论里要能检索到 `Cu²⁺ + 2e⁻ = Cu`、`Cu + Cl₂↑`。
- 反例拦截写进 `act/drop`：NaCl 误倒给「阴极产生 H₂，不是本实验」并拒绝通电；未通电先检验只给 warn；试纸拖到阴极给 warn；烧杯有电极时禁止换液/清洗；取电极复位实验状态。
- 仪器数字屏统一走 `M.screen(id, fn)` + 模型前面板；水浴锅待机 `25.0℃ / 设定 37℃ 待机`，运行 `37.0℃ / 设定 37℃ 恒温`。注意水浴锅 `act('bath','run')` 前置是 `flags.tempSet`，测试/冒烟必须先点「设定温度」再启动。
- 现象浮签挂在物件下方并向下避让（`base = p.y + 96`），避免多个浮签盖住烧杯与电极；验证时看截图确认装置本体完整可见。
- 改完跑 `node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `MODELS 56 / 1077 items / 0 bad`、`RECIPES 32`、`SOLVE 32/32`、`CATALOG 20 映射 / 32 配方`），再跑 `round27-chem-smoke.mjs`（真实 Edge 15/15）；目录映射改动先跑 `catalog-links-apply.mjs` 幂等重写追加块。
- 常见坑：`LabBenchWork.state()` 不含 `flags`；记录本条目字段是 `conclusion`（`{title, lines}`），不要在冒烟里取错字段名；`LabBenchWork.record()` 无返回值，需从 `LabBenchNotebook.list()` 回读。

## 十二、配合物实验、沉淀渐溶与试管架透光（第二十八轮）

- 试管沉淀溶解复用现有过渡约定：`test-tube.js` 在 `precip` 上叠加 `dissolveAt/dissolveDur`（`pp *= 1 - ease(prog(d,t,'dissolve',1.8))`）；配方里「先溶后析」用 `delete d.dissolveAt; delete d.dissolveDur; d.precip = 新色; K.grow(d,'precip',dur)` 重置 `precipAt` 重新生长，不要新建另一套字段。
- 配合物类配方要区分「沉淀」与「溶液」：Fe(SCN)₃ 是血红色溶液、`precip` 保持 `null`；Cu(OH)₂ 才是蓝色沉淀。`phenomenon()` 自定义覆盖 `autoPhenomena`，避免已溶解的沉淀仍被通用扫描写出“生成沉淀”。
- 步骤状态机按「先对照、再反应、再过量、再析晶」设计：错误试剂滴到对照管只 warn 不误改状态；浓氨水必须先有 Cu(OH)₂ 才能溶解、过量后才允许加乙醇；KSCN 只接受已加 FeCl₃ 的④号管。
- **默认视角可见性是验收项，不是数据对就算完**：模型输出的颜色/沉淀字段正确、`result` 正确，不代表画面能看到。`testTube` 在四孔实体顶板试管架中，默认斜视角下第 3、4 支试管的液体会被顶板遮住（`t4` 红色像素数为 0）；把 `test-tube-rack.js` 改为镂空框架（前后横梁 + 孔间横档 + 蓝色孔圈 + 底部暗色孔位）后血红/黄色均可见。改完务必看实拍并可按颜色扫描像素（`round28-chem` 血红色像素从 0 → 88）。
- 布局上把四支试管与 6 只试剂瓶整体保持在台面中部偏左，避免最右侧物件贴近侧栏被裁切；六个瓶位按 `CuSO₄ / NaOH / FeCl₃ / KSCN / 浓氨水（滴瓶）/ 乙醇` 从左到右排列，便于按步骤取用。
- 第 28 轮改动文件清单：`models/test-tube.js`（溶解）、`models/test-tube-rack.js`（镂空）、`recipes/chem-complex.js`（新配方）、`full-lab-data.js`（`nh3h2o`）、`全真实验室.html`、`experiments-data.js`、`catalog-links-apply.mjs`、`bench-test.cjs`、`README.md`；新配方不改模型数量（仍 56），但试管架零件数 +5（items 1077→1082），配方 32→33，目录映射 20→21、卡内配方 22→23。
- 目录底账脚本 `catalog-links-apply.mjs` 已改为从 `window.LAB_EXTERNAL=` 之后的第一个 `(function (C) {` 截断重写，能同时清掉历史上无 MARK 的旧映射块；每次改映射先跑脚本，再确认文件内 `P-316 bench3d links v1` 与 `(function (C) {` 各只有 1 处。
- 验收命令：`bench-test.cjs`（期望 `MODELS 56 / 1082 items / 0 bad`、`ANIM 25/0`、`RECIPES 33`、`SOLVE 33/33`、`CATALOG 21 映射 / 23 卡内配方 / 33 配方`），`round28-chem-smoke.mjs`（真实 Edge 14/14），`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33。
- 常见坑：`KSCN` 滴到③号黄色对照管必须给 warn（不要照着“FeCl₃ 管都可能变红”放行）；记录本结论断言用 `p.conclusion.lines`，条目里没有顶层 `conclusion` 字符串；新增试剂后 `full-lab-data.js` 的 `reagents` 数量变化不影响现有测试，但需保持 `waste` 与 `tags` 完整。

## 十三、盐类水解、胶体/油层过渡与画布遮挡（第二十九轮）

- 需要“液面上的薄物件”（pH 试纸、油层、滤纸等）时，先考虑本页是画布**画家算法**而非 Z-buffer：`fulllab-3d-core.js` 按面 centroid 深度从远到近绘制，同一块大顶面（centroid 更靠近相机）会整块盖住放在远端的小物件。`ph-paper.js` 最初一块整瓷板 + 两条试纸，结果只有近侧蓝条可见、远侧红条像素为 0；把瓷板拆成左右两块独立底板（`PLATE/TOP` 各放各的试纸）后红条 187 像素、蓝条 193 像素，干燥时两条淡黄试纸也都可见。以后遇到“数据对、截图里某件小东西消失”，先按这种面 centroid 排序问题排查，不要只怀疑颜色或坐标。
- 烧杯新增 `lift`（坐三脚架，整体抬高，默认 0.18 与 `evaporatingDish` 一致）、`colloid`（红褐色胶体：透明液 + 大柔光团 + 9 颗低速悬浮小颗粒，与 `precip` 沉底颗粒区分）与 `oilFadeAt/oilFadeDur`（油层 2.2 s 渐隐，`op<=0.02` 不再画）；试管与 `water-bath.js` 管口也支持 `oil/oilFadeAt/oilFadeDur`，`water-bath` 油层画在试管液面 `y≈0.1765`，渐隐后自动消失。
- `autoPhenomena` 扫描 `d.oil` 会自动生成“液面出现油状液层”。若配方初始就有油层（冷/热水浴对照），给对应物件 data 加 `oilQuiet:true`，让通用扫描闭嘴，只用 `phenomenon()` 的专属浮签（如“④号冷水对照：油污仍在水面”“80℃ 热水：油污逐渐消失”），否则初始台面会出现多条重复浮签并与专属现象矛盾。注意 `oilQuiet` 是 data 级开关，不影响模型渲染。
- 状态机守卫要写进动作处理器本身，不能只靠 `actions()` 禁用按钮：`putHot(S, tube)` 在 `act` 里能拿到任意传进来的 obj，必须显式 `if (tube.uid !== 't5') return warn`，否则直接调用 `act('t4','to-bath')` 会把④号冷水对照管放进水浴并误置 `sodaHot`。离线 NEG 专门测这条。
- 方向性物质守恒：胶体不是沉淀（`d.colloid` 不写 `precip`）；Fe₂(SO₄)₃ ②号“不加酸”是颜色加深并略浑浊（`turbid + turbidColor` + 液色加深），③号加酸是颜色变浅澄清（`PALE`），不要都做成沉淀或同一个颜色。
- 目录修改仍走 `catalog-links-apply.mjs` 幂等重写，再让 `bench-test.cjs` 的 CATALOG 段核对：103 卡 / mappedCards 22 / 卡内配方 24 / 全部 34 配方 / extensions 10。
- 冒烟脚本常见坑：`LabBenchWork.act()` 本身无返回值（返回 undefined），要断言警告文本需读 `#lbwToast` 的 `textContent` 与 `className`（含 `tone-warn`）；`LabBenchWork.state().geom.phenomena` 是 `"uid:文本"` 字符串数组，不是 `{uid,text}` 对象，断言用 `join(' ')` 配正则；`LabBenchWork.objData('t5')` 返回的是 `o.data`，不含对象级 `hidden`，不要用它断言已收入水浴，改查 `bath.data.tubeCount/noTubes` 与 `flags/steps`。
- 第二十九轮改动清单：新增 `models/ph-paper.js`、`recipes/chem-hydrolysis.js`；改 `models/beaker.js`（lift/colloid/oilFade）、`models/test-tube.js`（oil）、`models/water-bath.js`（oil 渐隐）、`bench/bench-work.js`（`oilQuiet`）、`full-lab-data.js`（4 试剂）、`全真实验室.html`、`experiments-data.js`、`catalog-links-apply.mjs`、`bench-test.cjs`、`README.md`。计数：模型 56→57、items 1082→1092、配方 33→34、目录映射 21→22、卡内配方 23→24、ANIM 25→30。
- 验收命令：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `MODELS 57 / 1092 items / 0 bad`、`ANIM 30/0`、`RECIPES 34`、`SOLVE 34/34`、`CATALOG 22 映射 / 24 卡内配方 / 34 配方`、`NEG` 无失败），`node 学业工作台/盘点/项目体系/回执/P-316/tools/round29-chem-smoke.mjs`（真实 Edge 17/17、jsError 0），`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33。

## 十四、催化剂对比、药匙取粉与画家算法遮挡修复（第三十轮）

- **管内气泡/黑粉“数据对、画面白”的根因是画家算法**：液体圆柱与玻璃前壁的面 centroid 比管内颗粒更靠近相机，后绘的 84%~86% 不透明浅色液体把气泡洗白、把黑粉盖成浅灰；把细颗粒往相机侧挪 z 不够（仍比液面 centroid 远）。本页已有 `decal` 分层字段（`fulllab-3d-core.js`：`layer = it.floor ? 0 : (it.decal || 3)`，同层再按深度排序），给管内气泡、泡沫与粉末设 `decal: 3.2~3.3` 让其排在普通几何之后、标签之前即可稳定可见；该手段只用于“必须透过前壁看到的内容物/光标类小件”，大件液体不要整块加 decal，否则会盖住前方其他物件。
- 试管新增两个独立内容状态：`powder`（`powderColor/powderFrom/powderAt/powderDur`，12 颗黑粉从 y=0.152 螺旋下落翻腾到 y=0.038，随后显示 `PWDSED` 沉底黑层 + 6 颗余粉）与 `foam`（`foamAt/foamDur`，白色泡沫盖 + 9 颗翻滚泡沫珠；`gasIntensity>=1.9` 也会自动启用），与原有 `gas/gasIntensity/gasAt` 持续气泡、油层、沉淀互不冲突。气泡数按强度分档：`gi>1.5` 取 `round(5*gi)`，否则 `round(4*gi)`。
- 取粉走「广口瓶 → 药匙 → 试管」两段式：`models/spatula.js` 为独立物件（手柄/握柄/细颈/凹槽/圆环边/粉堆），配方在取粉时写 `spatula.data.powder=true/powderColor=[42,44,50]/powderAt/powderDur`，送入试管后清空并写试管 `powder` 与 `foam/gas`；广口瓶直接拖到试管必须返回 warn，避免学生跳步。
- 浮签文案要短：现象浮签条宽度有限，超过约 20 个汉字会被 CSS 省略号截断；`phenomenon()` 每条压到 16 字内（如“③号 MnO₂：大量气泡 + 白色泡沫”“气泡快慢：③＞②＞①”），详细解释放 `ok()` 消息与右栏读数，同时同步更新 bench-test/smoke 里的正则断言。
- 催化剂对比的对照链不能跳：①号空白观察（要求三管已加 H₂O₂ 且 `gas=false`）→ ②号 FeCl₃（要求已看空白，`gasIntensity=1.35`、浅黄液色 `[226,220,172]`、`foam=false`）→ 药匙取 MnO₂（要求 FeCl₃ 已完成）→ 送③号（`gasIntensity=2.35`、`foam=true`、`powder=true`、液色 `[222,232,232]`）；`actions()` 的禁用态和 `act()` 内部守卫都要写，防止绕过按钮直接调用 `act`。
- 布局把三支试管架与试剂瓶整体收向台面中部（试管 x=-0.29/-0.20/-0.11，z=-0.08），避免默认 3/4 视角下试管控件过小、被左右侧栏挤压；默认视角实拍确认③号白色泡沫/黑粉沉降醒目后，再用 3 倍最近邻放大裁剪复查气泡颗粒。
- 第三十轮改动清单：新增 `models/spatula.js`、`recipes/chem-rate-catalyst.js`；改 `models/test-tube.js`、`full-lab-data.js`（`h2o2_10`、`fecl3_1m`）、`全真实验室.html`、`experiments-data.js`（`catalog-links-apply.mjs`：HX-LAB-7 改 exact 双配方）、`bench-test.cjs`、`README.md`。计数：模型 57→58、items 1092→1105、ANIM 30→32、配方 34→35、目录映射仍 22（HX-LAB-7 由 partial 转 exact）、卡内配方 24→25、全部配方 35。
- 验收命令：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `MODELS 58 / 1105 items / 0 bad`、`ANIM 32/0`、`RECIPES 35`、`SOLVE 35/35`、`CATALOG 22 映射 / 25 卡内配方 / 35 配方`、`NEG` 无失败），`node 学业工作台/盘点/项目体系/回执/P-316/tools/round30-chem-smoke.mjs`（真实 Edge 14/14、jsError 0），`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33。

## 十五、铁及其化合物多组转化、五孔试管架与独立固体样品（第三十一轮）

- **固体样品独立建模，不复用长电极**：`electrode-strip.js` 是带红/黑导线夹的电极或长铁钉，不适合当“一小段铁丝/几片铜片/几粒锌粒”；新增 `models/iron-wire.js`（直杆 + 端头 + 弯杆 + 线圈，hit `[0.15,0.045,0.07]`）、`models/copper-pieces.js`（三片紫红铜片 `C.box`，hit `[0.11,0.04,0.07]`）、`models/zinc-granules.js`（五粒银灰锌粒/锌块，hit `[0.095,0.04,0.07]`），配方里放入试管后把源物件 `hidden=true`，像真实实验一样“样品离开台面进入试管”。
- **试管架按孔数配置而不是复制新模型**：`test-tube-rack.js` 用 `RACKS = {3,4,5}` 统一生成底座/横梁/横档/立柱/定位圈与孔位，三孔与四孔尺寸完全保持原值，五孔新增 `BASE5 0.48×0.012×0.11`、六根横档 `[-0.225,-0.135,-0.045,0.045,0.135,0.225]`、孔位 `[-0.18,-0.09,0,0.09,0.18]`、`hit [0.48,0.1,0.16]`/anchor `[0,0.11,0]`；`bench-test` 的 samples 与 variants 同时覆盖 3/4/5 孔，防止只测新尺寸把旧实验弄坏。
- **试管新增金属与碘状态**：`d.metal='fe'|'cu'|'zn'` 与 `d.iodine`；`metalCoatedAt/metalCoatedDur` 让铁丝从铁灰 `M.mix` 到铜色并在表面长出 6 颗铜粒；`metalDissolveAt/metalDissolveDur` 让铜片缩小变透明、锌粒缩小变暗并析出 4 颗深灰铁粒；`iodineAt/iodineDur` 让 8 颗深蓝 I₂–淀粉小点在液柱中旋动。全部小件沿用画家算法 `decal: 3.12~3.16`，避免被液体前壁洗白。注意 `M.prog(d,t,key,dur)` 的 `key` 要与 data 字段前缀一致（`metalCoated` 对应 `metalCoatedAt/Dur`，`metalDissolve` 对应 `metalDissolveAt/Dur`，`iodine` 对应 `iodineAt/Dur`）。
- **五组转化配方的顺序门**：`chem-iron-conversion` 初态五管已预置试剂（①CuSO₄ 蓝、②FeCl₃ 黄、③水、④FeCl₂ 浅绿、⑤酸性 KMnO₄ 紫红），9 步按 ①铁丝 → ②铜片 → ③FeCl₃ → ③KI → ③淀粉 → ④锌粒 → ⑤FeSO₄ → ⑤KSCN → 归纳 记录；`drop` 与 `act` 双通道都调用同一组 `place*/add*` 函数，内部守卫错管、跳步、重复加与颠倒 KI/淀粉；③号先加淀粉必须 warn 且液色不变；试管互倒（src/dst 都是 testTube）给 warn 不修改状态；`rack tidy` 用 `K.home` 收回五管且 `act` 返回 `tone:'ok'`（返回空 tone 会让 NEG 与冒烟判定失败）。
- **化学事实优先于目录卡笔误**：HX-LAB-2 目录卡第 5 步写“紫色褪去，滴 KSCN 不变红（若变红说明 Fe²⁺ 已被全部氧化）”，但酸性 KMnO₄ 氧化 Fe²⁺ 的离子方程式 `5Fe²⁺ + MnO₄⁻ + 8H⁺ = 5Fe³⁺ + Mn²⁺ + 4H₂O` 必然生成 Fe³⁺，滴 KSCN 实际变血红色；3D 按真实化学实现“紫褪 → 浅黄 → 滴 KSCN 血红色”，并在 `catalog-links-apply.mjs` 的 HX-LAB-2 note、`README.md`、本 Skill 与回执中显式登记差异待目录侧复核，不擅自修改目录卡原文。
- **目录底账**：`catalog-links-apply.mjs` 将 `HX-LAB-2` 由 `partial` 改 `exact`，`recipeIds: ['chem-bench-iron','chem-iron-conversion']`（`chem-bench-iron` 覆盖 KSCN/NaOH/氯水检验与 Fe(OH)₂ 氧化，`chem-iron-conversion` 覆盖第 1—5 步五组转化）；跑脚本后 `bench-test.cjs` 期望 `mappedCards 22`、卡内配方 26、全部配方 36，并在 HTML 脚本检查清单里加入 3 个新模型与 `chem-iron-conversion.js`。
- **离线测试新增内容**：MODELS 61/1118/0；MODEL_DETAIL 12 变体（新增金属/碘/五孔架，最少 items 阈值 8 以容纳铜片简化态 10 items）；ANIM 36 样本（新增铁丝析铜、铜片溶解、锌粒溶解、碘淀粉蓝 4 组 × 6 时刻），外加金属涂层铜粒数量、铜片缩小/变透明、锌粒缩水/深色铁粒、碘蓝点数量 4 组专项断言；SOLVE 36/36 新增 `chem-iron-conversion` 全流程；NEG 新增未完成铁丝先放铜片、铁丝放错管、未加 FeCl₃ 先加 KI、铜片放错管、FeCl₃ 进①号、颠倒淀粉与 KI、试管互倒、未加锌粒先滴 FeSO₄、未加 FeSO₄ 先滴 KSCN、重复滴加 FeSO₄、试管架归位等 11 条守卫检查。
- **冒烟脚本的边界（重要）**：`LabBenchWork.state().objects` 只暴露 `{uid,model,label,x,z,fixed}`，**不含 `hidden` 与 `homeX/homeZ`**；不能用 `state()` 断言“物件已隐藏”或“回到 homeX”，隐藏由 `bench-test` 的 recipe state 断言，冒烟改为检查 `steps`、`objData` 字段、液色、现象、结论与初始坐标对比。另 `LabBenchWork.act()` 无返回值，需读 `#lbwToast` 的 `textContent/className`。
- 第三十一轮改动清单：新增 `models/iron-wire.js`、`copper-pieces.js`、`zinc-granules.js`、`recipes/chem-iron-conversion.js`；改 `models/test-tube-rack.js`、`models/test-tube.js`、`full-lab-data.js`（`ki`/`fecl2`）、`全真实验室.html`、`experiments-data.js`（`catalog-links-apply.mjs`）、`bench-test.cjs`、`README.md`。计数：模型 58→61、items 1105→1118、MODEL_DETAIL 8→12、ANIM 32→36、配方 35→36、目录映射仍 22（HX-LAB-2 由 partial 转 exact）、卡内配方 25→26、全部配方 36。
- 验收命令：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `MODELS 61 / 1118 items / 0 bad`、`MODEL_DETAIL 12/0`、`ANIM 36/0`、`RECIPES 36`、`SOLVE 36/36`、`CATALOG 22 映射 / 26 卡内配方 / 36 配方`、`NEG` 无失败），`node 学业工作台/盘点/项目体系/回执/P-316/tools/round31-chem-smoke.mjs`（真实 Edge 18/18、jsError 0；11 张实拍在 `验收证据/round31-chem/`），`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33。

## 十六、糖类性质、银镜/砖红沉淀与水浴多槽独立状态（第三十二轮）

- **复用时优先深化已有模型而不是新建物件**：本轮不新增模型文件，在 `test-tube.js` 增银镜 `silver/silverAt/silverDur`（内壁银层由下向上渐满：`SMIR` 圆柱按 `sp` 选取高度、银底 `SMIRBOT/SMIRBASE`、高光条 `SMIRHI` 与 7 颗 `SSPARK` 银闪）与砖红 Cu₂O 沉淀 `precipKind:'brick'`（`BRICK` 底层 + 11 颗 `BRICKDOT` 深浅橙红颗粒）；`sample-dish.js` 增 `iodine/iodineAt/iodineDur` 的 7 颗深蓝斑点；`water-bath.js` 槽位 2→3 并引入 `tubeSlots[]`，每槽独立 `{uid,color,turbid,turbidColor,precip,precipAt,precipDur,silver,silverAt,silverDur}`，旧 `tubeColor/turbid/oil` 字段继续兼容。
- **多槽水浴的画家算法遮挡是踩过的坑**：槽位模型原本把沉淀放在液柱内部，液体圆柱质心比沉淀更靠近相机、85% 不透明液体会把砖红沉淀完全洗白；同时锅体大白底座 layer 3 会盖住插槽内的试管下部。修正：①锅体 `BASE/DECK/TANK` 设 `decal: 2.8`，所有槽内件保持 layer 3 后绘；②有沉淀的槽位把液柱下沿抬到 `y=0.118`（高度 0.057）给底泥留空位，砖红底层在盘面上清楚可见；③银镜槽液柱透明度降到 0.32，银镜内壁透出来。验收必须裁切实拍图看槽内颜色，不能只看 `tubeSlots` 数据。
- **水浴温度分阶段状态机**：`chem-sugar` 初始 `bath.data` 直接 80℃ 运行；水解（①⑤）→ 取出冷却 → 砖红检验（①③④同浴 80℃）→ 取出 → 清空后 `temp65` → 银镜（②⑤同浴 65℃）→ 取出。`temp65/temp80` 必须 `tubeCount===0` 才能切；`hydrolize` 要求 ①⑤ 都已入浴且 `temp===80`；`brickHeat` 要求 ①③④ 三管在浴且 80℃；`silverHeat` 要求 ②⑤ 在浴且 65℃；`takeOut` 按 `brickHeated&&!brickTaken` → `silverHeated&&!silverTaken` → `hydrolyzed&&!cooled` 顺序结算阶段，重置 `t?Bath` 并 `K.home` 回架。
- **步骤 done 必须用持久 flag，别用会被取出的浴槽 flag**：`silverIn` 在 ②⑤ 同时入浴时置 true，步骤 10 的 `done` 用 `silverIn || silverHeated || silverTaken`；若直接写 `t2Bath && t5Bath`，下一步 `takeOut` 清掉后步骤 10 会重新变未完成（本轮首跑 SOLVE 实测踩到）。
- **糖类实验的化学顺序门**：碘水只能滴表面皿或①冷却水解液（①未水解/未冷却/已中和均 warn）；稀硫酸只加①⑤；①先碘检（不显蓝）再 NaOH 中和至碱性后才能加 Cu(OH)₂（未中和就加会警告“Cu(OH)₂ 被硫酸溶解”）；②⑤银氨前⑤必须先 NaOH 中和（未中和直接警告“银氨溶液被酸破坏”）；沉淀/银镜未取出前拒绝继续放管；液体取 `tween` 到静态终色时同时清掉 `liquidFrom/liquidAt/liquidDur`，避免过渡残留。
- **离线测试要点**：`MODEL_DETAIL` 17 变体（增银镜、砖红、碘蓝表面皿、水浴三槽砖红、水浴两槽银镜）；`ANIM` 41 样本增 4 个专项断言（银镜 8 颗银闪在 2.8 s 后出现且 item 数 +11；砖红 11 颗颗粒在 2.3 s 后出现；表面皿 7 颗碘蓝斑点；水浴三槽砖红沉淀≥2 处且中心槽位 x=-0.02、第四槽蓝液仍在；水浴银镜槽位）。`SCREENS` 不变（水浴屏显仍读 `running/temp/actualTemp`）。
- **SOLVE 与 NEG**：`chem-sugar` 全流程 12 步；NEG 另测 19 条守卫（未水解滴碘/酸错管/未酸化入浴/水解前加 NaOH、水解阶段错管入浴、有管时切温、①先中和后碘检、①未中和就加 Cu(OH)₂、⑤未中和银氨、Cu(OH)₂/碘/银氨错管、砖红阶段②入浴、有管切 65℃、未入浴直接银镜加热、砖红后⑤未中和银氨、只放一管就银镜加热、试管互倒、试剂倒水浴锅后弹回 home 等）。
- **冒烟脚本的边界（再次验证）**：`LabBenchWork.state().objects` 在物件 `hidden`（入浴）时会直接不返回该物件，`objData(uid)` 也拿不到隐藏管数据；因此冒烟里的 `hidden` 必须用“初始可见 uid 集合 − 当前 `state().objects` uid 集合”计算（本轮首跑因 `s.objects.forEach` 只遍历可见物件，`hidden` 恒空导致 7 项误报）。隐藏管的数据验证分两处：浴中只测 `bath.tubeSlots` 与 `phenomena/steps`；取出后再用 `objData` 验证 `precipKind/liquidColor/silver/silverAt` 持久化。另 `state().objects` 不含 `fixed` 的 rack/bath 调整位置对比要只比可移动物件清单。
- 第三十二轮改动清单：新增 `recipes/chem-sugar.js`；改 `models/test-tube.js`、`models/sample-dish.js`、`models/water-bath.js`、`full-lab-data.js`（`glucose/sucrose/silverAmmonia/cuoh2Fresh/h2so4Hydro/naoh1m` 六试剂）、`全真实验室.html`、`experiments-data.js`（`catalog-links-apply.mjs` 加 `HX-LAB-20` exact）、`bench-test.cjs`、`README.md`、本 Skill；新增 `回执/P-316/tools/round32-sugar-smoke.mjs` 与 `验收证据/round32-sugar/`。计数：模型仍 61、items 仍 1118、MODEL_DETAIL 12→17、ANIM 36→41、配方 36→37、目录映射 22→23、卡内配方 26→27、全部配方 37、extensions 仍 10。
- 验收命令：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `MODELS 61 / 1118 items / 0 bad`、`MODEL_DETAIL 17/0`、`ANIM 41/0`、`RECIPES 37`、`SOLVE 37/37`、`CATALOG 23 映射 / 27 卡内配方 / 37 配方`、`NEG` 无失败），`node 学业工作台/盘点/项目体系/回执/P-316/tools/round32-sugar-smoke.mjs`（真实 Edge 29/29、jsError 0；16 张实拍 + 8 张放大诊断在 `验收证据/round32-sugar/`），`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33。

## 十七、常见官能团检验、金属钠独立模型与两阶段水浴共享（第三十三轮）

- **少量固体试剂独立建模、反应物离台入管**：一小块金属钠不适合挂在长条电极或滴瓶上，新增 `models/sodium-piece.js`（`LabBenchModels.add('sodiumPiece', '金属钠', …, [0.125,0.04,0.125])`：表面皿 + 白色滤纸 + 3 块银白钠块与碎屑）；步骤 9 把 `na_piece.hidden=true`，同时给⑥号试管写 `metal:'na'`，像真实操作一样「钠块被放入试管后从台面消失」。
- **试管 `metal:'na'` 与溶解过渡**：`test-tube.js` 的金属分支除 `fe/cu/zn` 外新增 `na`，用 `M.prog(d,t,'metalDissolve',d.metalDissolveDur)` 让钠块按进度缩小并由银灰 `[204,210,214]` 渐混到浅白 `[240,242,238]`、整体 `alpha` 降为 `0.35+0.65*(1-p)`；`p>0.2` 后出现 3 颗钠碎屑（`decal:3.13/3.14` 防液体前壁洗白）。配方写 `metalDissolveAt/金属DissolveDur` 必须用 `K.nowSec()+…`，并保留 `metal:'na'` 终值。
- **六管两架 + 两阶段水浴共用**：`chem-functional-groups` 用四孔架（x=-0.44，①—④）+ 三孔架（x=0，⑤⑥）并排，背排 9 只试剂瓶（x=-0.58…+0.46，z=-0.27），水浴锅初始 `running:true,temp:65,tubeCount:0,tubeSlots:[]`。阶段 1：③号入 65℃ 浴 → `silverHeat` 写槽位 `silver:true` 并同步管体数据 → `takeOut`（`silverTaken`）；阶段 2：`temp80`（有管/未取银镜拒绝）→ ④号入 80℃ 浴 → `brickHeat` 写槽位砖红 `precip:[190,74,42]` → `takeOut`（`brickTaken`）。每次 `takeOut` 前必须判断当前处于哪一阶段，不能只看 `bath.tubeSlots`。
- **现象与化学式一致**：苯酚+溴水生成 2,4,6-三溴苯酚白色沉淀（浑浊 + 浅黄 `[232,224,196]` + precip `[244,243,236]`）；FeCl₃ 遇苯酚显紫色 `[132,62,158]`；乙醛+银氨先澄清、65℃ 水浴才出银镜；乙醛+新制 Cu(OH)₂ 先蓝色悬浊液 `[92,164,222]`，80℃ 才转砖红 Cu₂O `[190,74,42]`；乙酸+石蕊变红 `[208,72,76]`，再滴饱和 Na₂CO₃ 变含 CO₂ 气泡的浅紫 `[196,152,204]`；乙醇+钠块产生 H₂ 气泡（`gasIntensity 1.35`）且钠逐渐溶解。`result()` 需 11 个 flag 全真后才给 8 行结论与关键句，`phenomenon()` 覆盖通用扫描避免把砖红沉淀同时报成“蓝色浑浊”。
- **隐藏试管的即时数据陷阱（重要）**：试管入浴时 `hidden=true`，`LabBenchWork.objData(uid)` 返回的是显示层旧缓存或空对象，不能用来断言浴中的 `silver/precip`；应断言 `bath.tubeSlots[0].silver/silverAt` 或 `precip`，并在 `takeOut` 后用 `objData` 验证管体持久状态。冒烟脚本首跑因在隐藏期查 `objData('t3').silver`、`objData('t4').precipKind` 误报 2 项，修正后 28/28。
- **离线测试与冒烟**：`MODEL_DETAIL` 19 变体（增 `testTube na`、`sodiumPiece`）；`ANIM` 42 样本（增 `testTube na` 6 时刻）；SOLVE 新增 `chem-functional-groups`；NEG 23 条守卫（错阶段入浴、65℃ 下放④号、未取银镜切 80℃、未加试剂直接入浴、Na₂CO₃/乙醇滴入水浴或非试管弹回、钠块放错管、重复放钠块、试管互倒等）；CATALOG 期望 `24 映射 / 28 卡内配方 / 38 配方 / 10 extensions` 并抽检 `['chem-functional-groups','HX-LAB-19','exact']`；HTML 脚本检查含 `sodium-piece.js` 与 `chem-functional-groups.js`。真实 Edge `round33-functional-smoke.mjs` 28/28、jsError 0，19 张实拍在 `验收证据/round33-functional/`（PNG 本地保留）。
- 第三十三轮改动清单：新增 `models/sodium-piece.js`、`recipes/chem-functional-groups.js`、`tools/round33-functional-smoke.mjs`；改 `models/test-tube.js`（na 分支）、`full-lab-data.js`（`phenolAq/acetaldehyde/bromineWater/litmus`）、`全真实验室.html`、`experiments-data.js`（`catalog-links-apply.mjs` 加 `HX-LAB-19 → chem-functional-groups exact`）、`bench-test.cjs`、`README.md`、本 Skill；新增本轮回执与 `验收证据/round33-functional/round33-functional-smoke.json`。计数：模型 61→62、items 1118→1126、MODEL_DETAIL 17→19、ANIM 41→42、配方 37→38、目录映射 23→24、卡内配方 27→28、全部配方 38、extensions 仍 10。
- 验收命令：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `MODELS 62 / 1126 items / 0 bad`、`MODEL_DETAIL 19/0`、`ANIM 42/0`、`RECIPES 38`、`SOLVE 38/38`、`CATALOG 24 映射 / 28 卡内配方 / 38 配方`、`NEG` 无失败），`node 学业工作台/盘点/项目体系/回执/P-316/tools/round33-functional-smoke.mjs`（真实 Edge 28/28、jsError 0；19 张实拍在 `验收证据/round33-functional/`），`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33。

## 十八、焰色试验、铂丝环/钴玻璃独立模型与六色焰色状态机（第三十四轮）

- **按真实器材拆三个独立物件，不蹭酒精灯**：焰色试验用外焰温度更高的焰色灯（酒精喷灯）、带木柄和铂丝环的焰色铂丝、蓝色钴玻璃，三者各有独立操作语义；新增 `models/flame-lamp.js`（`id:'flameLamp'`，底座/顶盖/黄铜灯身/空气调节环/喷嘴/侧旋钮/4 进气孔，`lit` 时外焰+内焰+焰心柔光与 7 点彩色火星，`flameColor/flameColorFrom/At/Dur` 做过色，`flameKey` 控制火星是否显示）、`models/platinum-wire.js`（`id:'platinumWire'`，木柄+两端金属箍/尾帽/箍环/金属颈+铂丝环+试样珠 `sample/sampleColor/sampleAt/sampleDur`+湿润液滴 `wet`；`inFlame` 时全件抬高 `dy=0.138` 且 `decal:3.16` 盖在火焰前）、`models/cobalt-glass.js`（`id:'cobaltGlass'`，平放/竖立两态：平放蓝板+四边框+手柄+高光+铭牌；`viewing` 时 0.15×0.125 透明蓝板 `alpha 0.36, decal 3.45` + 边框手柄 `decal 3.46`）。`LabBenchModels` 的 MODEL_DETAIL 最少 items 阈值是 8，新模型至少做 8 个部件（含动态件），否则离线门禁报错。
- **焰色颜色与观察状态分开记**：火焰当前显色由 `flameKey` 驱动（`base` 底焰 `[255,180,64]`；`na [255,206,70]`；未加钴玻璃的钾用 `kMask [255,196,88]`，同时提示“钠黄光掩盖钾紫光”；透过钴玻璃的钾 `k [172,82,220]`；`ca [228,92,64]`；`sr [224,66,116]`；`ba [186,224,76]`；`cu [84,210,122]`）。`observed.k` 只在 `f.inFlame && f.flameKey==='k'` 时置真，`kMask` 阶段不置真；移开钴玻璃后火焰回到 `kMask`（黄色），但已得到的 `observed.k` 不回退；离开 K 焰（洗丝/熄灭/换样）时由 `leaveGlassIfK` 自动把钴玻璃 `viewing` 置否并 `K.home` 平放。
- **钴玻璃的“在灯前”与“拖到灯上”判定都要认焰上铂丝**：`setViewing(true)` 里必须同时认 `flameKey==='k'` 与 `flameKey==='kMask'`（只认 `'k'` 会漏掉刚透过玻璃的瞬间，重复观察时无法完成步骤）；拖放 `drop` 中 `isGlass(src)` 的目标判定除了 `isBurner(dst)`，还要接住“铂丝正在焰上时拖到铂丝位置”的情况（`isWire(dst) && f.inFlame`）——默认 3/4 视角与拾取规则下，焰上铂丝的投影中心可能比灯身更靠近落点，首轮冒烟之外的人工拖放验证必须覆盖这两条。
- **拖到空白处的已知边界**：`bench-work.js` 的 `finishDrag` 只在命中目标时回调配方 `drop`，拖到空白不会回调；所以 `platinum-wire` 被拖离灯/洗杯后拖到空白、或 `cobalt-glass` 拖到空白，配方状态可能仍保留 `inFlame/viewing` 与焰色。当前不影响动作按钮与正常落点；后续若要让“空白落点”也回写状态，需在核心层统一补充兜底回调并在 `bench-test` 回归，不建议在单个配方里重复造轮子。
- **状态机与化学顺序门**：`washWire` 先清空 `loaded/sample`、置 `wireWet=true, wireClean=false`，并把铂丝移到洗杯右侧 `wash.x+0.11,wash.z+0.02`；`burnWire` 只有无试样且湿润（或已洁净干燥丝预热）才在外焰灼烧至无色；有 `loaded` 才写入对应元素；`loadSample` 依次拦截“有残留/未洁净灼烧/湿润”，并 `extractWire` 归位；`snuff` 先取丝再归位并清焰色过渡键；`tidyBench` 要求六种全部 observed，否则列出未完成元素并 warn，通过后才熄灭、归位、清加载状态并置 `tidied`；`result()` 要求 `allTested && tidied && kGlass`，给出 6 行结论（含物理变化、六色、钠黄光掩盖、蓝色钴玻璃、稀盐酸洗丝、不可用玻璃棒代替铂丝）。
- **现象与读数文案**：`phenomenon()` 当前火焰、已观察各色、钴玻璃滤光、湿润待灼烧、全完成总结与整理完毕都要分时输出；`phen` 断言用 `state().geom.phenomena`（是 `"uid:文本"` 字符串数组）；`readouts` 给出焰色灯/铂丝/钴玻璃/六试样/进度与原理；`tag` 覆盖各物件当前状态（灯是否点燃与焰色、铂丝是否带样/湿润/在内焰外焰、钴玻璃平放/竖立在灯前）。
- **冒烟脚本要测真拖放**：`LabBenchWork.center(uid)` + CDP `Input.dispatchMouseEvent` 按下/分段移动/松手，能真实覆盖物件的拖放路径（本轮的 6 次拖放：铂丝→稀盐酸烧杯、→外焰、→Na₂CO₃ 瓶、→外焰、钴玻璃→灯前、再次→灯前）。轮询 `#lbwToast` 的 `className`（`tone-ok/tone-warn`）与 `textContent`；`state().objects` 只有 `{uid,model,label,x,z,fixed}`，隐藏物件不会出现在列表里；记录本 `LabBenchNotebook.list()` 中现象字段是 `phenomena`（需 `join` 后做包含断言），结论是 `conclusion.title/lines`（没有 `sum` 字段）。
- **目录与试剂**：`full-lab-data.js` 在 `litmus` 后新增 6 个固体试剂 `na2co3Solid/k2co3Solid/cacl2Solid/srcl2Solid/bacl2Solid/cuso4Solid`（含 formula/hazard/ghs/waste/tags/note，化学试剂总数 55）；`catalog-links-apply.mjs` 增 `HX-LAB-2.6 → chem-flame-test / exact`，重跑后 `experiments-data.js` 为 25 映射 / 29 卡内配方 / 39 配方 / 10 extensions。
- 第三十四轮改动清单：新增 `models/flame-lamp.js`、`models/platinum-wire.js`、`models/cobalt-glass.js`、`recipes/chem-flame-test.js`、`tools/round34-flame-smoke.mjs` 与 `验收证据/round34-flame/`；改 `full-lab-data.js`（6 固体试样）、`全真实验室.html`（加载 3 个模型与配方）、`experiments-data.js`（catalog 重写）、`bench-test.cjs`、`README.md`、本 Skill。计数：模型 62→65、items 1126→1163、MODEL_DETAIL 19→25、ANIM 42→47、配方 38→39、目录映射 24→25、卡内配方 28→29、全部配方 39、extensions 仍 10。
- 验收命令：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `MODELS 65 / 1163 items / 0 bad`、`MODEL_DETAIL 25/0`、`ANIM 47/0`、`RECIPES 39`、`SOLVE 39/39`、`CATALOG 25 映射 / 29 卡内配方 / 39 配方`、`NEG` 无失败），`node 学业工作台/盘点/项目体系/回执/P-316/tools/round34-flame-smoke.mjs`（真实 Edge 29/29、jsError 0；16 张实拍在 `验收证据/round34-flame/`），`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33。

## 十九、制作简单燃料电池、U 形管独立建模与空白落点回调（第三十五轮）

- **核心层补“拖到空白台面”的统一回调**：`bench-work.js` 的 `finishDrag(d,cx,cy)` 在 `best && def.drop` 之后新增 `if (!best && typeof def.blankDrop === 'function')` 分支：调用 `def.blankDrop(S,obj,Date.now())`；若返回 `{handled:true,msg,tone}` 走 `finish(rb,null)`（记录操作、音效、刷新界面并保留物件当前落点），否则若带 `msg` 走 `logOp+toast+postChange`。旧配方不实现 `blankDrop` 时任走原逻辑，零破坏。适用场景：拖到空白应改变状态或阻止的“必须在目标上”的物件（电极、玻璃片、滴管等）；不要在 `drop` 首行用 `if(!dst) return null` 处理空白——`drop` 只在命中目标时被调用。
- **`blankDrop` 要区分“阻止并回插”与“取出并留在落点”**：燃料电池配方中 `removeBlock(S)` 统一检查 电源 on / K₂ closed / 已电解未放电；阻断时 `seatRod(S,src)` 回插到 U 形管并 warn；可取出时 `unseatRod(S,src,false)`（`home=false`）保留物件在拖放落点，不调用 `K.home`。焰色试验中钴玻璃取消 `viewing` 后也不 `K.home`，只在正观察 K 焰时恢复 `kMask` 并提示；铂丝则 `extractWire` 后回洗杯位。冒烟用真实拖拽到空白台面（画布 `left+w*0.5, top+h*0.735`）验证“带电阻止/未放电阻止/放电中阻止/断开后可取出”四种路径，并断言坐标：阻止时回到 `utube.x±0.058`，可取出时离开原位。
- **`rot` 的单位是度，不是弧度（本轮实拍抓到的真 bug）**：`FullLab3DCore.rotMatrix(rx,ry,rz)` 内部乘 `DEG=π/180`。`u-tube.js` 首版横放底管与底液柱写成 `rot:[0,0,Math.PI/2]` 实际只转了 1.57°，横管竖成一根白色立柱挡在两臂之间；`MODEL_DETAIL`/`ANIM` 只数部件不会报错，直到裁剪放大实拍才暴露。修复为 `rot:[0,0,90]`，并在 `bench-test.cjs` 的 `uTube` ANIM 块加回归：`Math.min(...items.map(it => FullLab3DCore.itemBounds(it).min[1])) >= -0.001`（竖立错位时最低点约 -0.025）。**凡是横管、倒置、平躺的独立模型，交付前必须放大实拍并校验包围盒最低点/长宽比**。
- **U 形管模型结构**（`models/u-tube.js`，id `uTube`，hit `[0.21,0.215,0.09]`，anchor `[0,0.235,0]`）：底座 `box(0.185,0.012,0.082)` + 铭牌/蓝条；横底管 `cylinder(0.022,0.022,0.116)` 绕 Z `90°`；两侧竖臂 `cylinder(0.022,0.022,0.16)` 中心 `x=±0.058,y=0.114`，管口环 `y=0.198`，每臂 3 条刻度；液柱高度 `lh=0.128*lv`，`lv=M.ramp(d,t,'level',0.95)`，竖臂液柱与底液柱 `M.mix([204,228,237],[224,58,118],p*0.88)`（`pl/pr` 各自 `M.ramp(...,1.5)`）；`p>0.06` 时每侧 3 个柔光雾团 `decal:3.2` 随 `p` 变透明，颜色 `[224,58,118]`；`bubblesLeft/Right` 强度控制 `decal:3.26` 上升气泡数量（H₂ 0.0044、O₂ 0.0034）。**注意 `M.ramp` 的动画由 `keyFrom/keyAt/keyDur` 驱动，`data.pinkLeft` 本身是目标值**；冒烟要断言“开始变红”应查 `pinkLeftFrom===0 && pinkLeftDur===1.8`，不能断言 `pinkLeft<0.95`。
- **碳棒 `raiseY/bubbleRise` 复用**：`models/carbon-rod.js` 末尾统一对 `out` 所有部件加 `raiseY`，插入 U 形管时设 `raiseY:0.06`（浸入液面、露出夹子），取出时 `delete raiseY`；`bubbles` 上升高度改 `d.bubbleRise||0.105`（电解 0.052、放电 0.044），避免硬编码；气泡仍用普通层不加 `decal`，透过薄液柱可见。
- **步骤 `done` 不能用会被整理清空的“当前状态”**：`chem-fuel-cell` 的整理阶段会 `unseatRod` 清 `inH2/inO2`，首版步骤 3/4 `done` 直接返回 `inH2/inO2`，导致 SOLVE 在终态报 `steps not done: 2,3`。正确做法是另立历史标志 `everH2/everO2`（插入即置真），`done` 只看历史；动作可用性与 `target` 仍可用当前状态。这一“操作可逆但步骤完成不可撤回”的模式适用于所有“插入→取出/整理”类配方。
- **`tag` 判定顺序按最终态优先**：`chem-fuel-cell` 的 `utube` 标签首版把 `if (f.electrolyzed)` 写在 `fuelClosed/discharged/tidied` 之前，导致放电与整理后悬浮标签始终显示“电解后…待接入电流计”。改为 `tidied → fuelClosed → discharged → electrolyzing → electrolyzed → 未电解` 后各阶段标签正确；`readouts` 的顺序赋值本身没问题。**悬浮注释和右侧读数必须走同一状态序**。
- **记录本只保存“记录时仍生效”的现象**：`LabBenchNotebook` 的 `phenomena` 是当前现象快照，放电中途出现的“电流计指针偏转”在断开 K₂ 后会消失；若希望记录本保留关键现象，`phenomenon()` 在 `discharged && !fuelClosed` 时输出“燃料电池放电完成：曾观察到电流计指针偏转，后回零”。冒烟断言 `nb.phen.join(' ')` 要按这个最终文案；`nb.ops` 本轮实际 18（4 次拖放、5 次有效 act、4 次被拦截 act、整理等），阈值写 16 即可，别高估。`LabBenchWork.record()` 后测试悬浮注释要先 `LabBenchNotebookView.close()` 与 `LabBenchWork.select(null)`，否则选中态 `.lbw-tag.sel` 仍有 0.14 青色半透明底，不是默认隐藏失败。
- **状态机与化学门**（`chem-fuel-cell`，9 步、8 件、`station:'bench'`）：
  - ① `b_na2so4 → utube`：`K.lvl(ud,0.72,0.95)`，瓶液位 `-0.1` 并 `K.home`；`filled`。
  - ② `phenol → utube`：需先有溶液；`phenolDrops=2`，瓶液位 `-0.03`，`K.home`；提示仍无色（中性）。
  - ③④ `rod_h2/rod_o2 → utube`：需 filled+phenol、电源 off、K₂ open、非“已电解未放电”；`data.in=true, raiseY=0.06`，`seatRod` 到 `utube.x±0.058`；置 `inH2/inO2` 与 `everH2/everO2`。
  - ⑤ `power.toggle`：检查 filled→phenol→双电极→K₂ open；`on=true, onDur=1.15`；两根碳棒 `bubbles,intensity 1.55/0.95, rise .052`，U 形管 `bubblesLeft/Right`；`K.tween(ud,'pinkLeft',1,1.8)`；`electrolyzing=electrolyzed=pink=true`。
  - ⑥ `power.toggle` 再按：停所有气泡与 U 形管气泡、`electrolyzing=false,powerOffAfter=true`，保留红色。
  - ⑦ `sw.toggle`：必须先断电源、已电解、双电极在管；`closed=true`，`meter.needle=34`（`needleFrom=0,needleDur=0.9`），两棒慢气泡 0.55/0.32、U 形管 0.58/0.3，`K.tween(pinkLeft,0.6,2.2)`；`fuelClosed=discharged=meterSwing=true`。
  - ⑧ `utube.tidy`：要求 `discharged` 且电源 off；若 K₂ 还闭合先断开并让指针回零；双电极若在管内则 `unseatRod` 回原位、不在则 `K.home` 并清 `raiseY/bubbles`；保留 `pinkLeft`；`tidied=true`。
  - 安全/顺序拦截：未注入滴酚酞、未注入插电极、filled+phenol 但未插电极开电源、未电解闭 K₂、通电时闭 K₂、通电/电解后未放电时取电极或拖空白、K₂ 闭合时拖空白、带电阻止取出等。
- **目录、试剂与测试计数**：`catalog-links-apply.mjs` 增 `'HX-LAB-14': { recipeIds:['chem-fuel-cell'], relation:'exact', note:... }`，重写 `experiments-data.js` 得 26 映射 / 30 卡内配方 / 40 配方 / 10 extensions；`bench-test.cjs` 增 `uTube` 样例/变体/ANIM（含横管最低点断言）、`carbonRod` raiseY 变体/动画、`chem-fuel-cell` SOLVE 与 NEG 块、焰色 `blankDrop` 断言、HTML 脚本检查；CATALOG 期望 26/30/40/10。注意焰色 `blankDrop` NEG 测试里要先 `A(def2,S2,'burner','ignite')`，否则未点燃时蘸样/灼烧均被正确拦截，测不出空白落点。`chem-fuel-cell` SOLVE 断言 `电流计指针明显偏转`（配方文案有“明显”二字，不能写 `指针偏转` 连续子串）。
- **第三十五轮改动清单**：新增 `models/u-tube.js`、`recipes/chem-fuel-cell.js`、`tools/round35-fuel-cell-smoke.mjs` 与 `验收证据/round35-fuel-cell/`；改 `models/carbon-rod.js`、`bench-work.js`（`finishDrag` blankDrop）、`recipes/chem-flame-test.js`、`全真实验室.html`、`experiments-data.js`、`bench-test.cjs`、`README.md`、本 Skill。计数：模型 65→66、items 1163→1196、MODEL_DETAIL 25→28、ANIM 47→50、配方 39→40、目录映射 25→26、卡内配方 29→30、全部配方 40、extensions 仍 10。真实 Edge 36/36、jsErrors 0（4 次真实拖导入管 + 4 次真实拖到空白台面；14 张实拍 + 5 张放大诊断在 `验收证据/round35-fuel-cell/`，PNG 本地保留）。
- 验收命令：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `MODELS 66 / 1196 items / 0 bad`、`MODEL_DETAIL 28/0`、`ANIM 50/0`、`RECIPES 40`、`SOLVE 40/40`、`CATALOG 26 映射 / 30 卡内配方 / 40 配方`、`NEG` 无失败），`node 学业工作台/盘点/项目体系/回执/P-316/tools/round35-fuel-cell-smoke.mjs`（真实 Edge 36/36、jsErrors 0），`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33。

## 二十、乙醇与乙酸的主要性质、弯曲玻璃导管连续建模与固定装置（第三十六轮）

- **弯曲玻璃导管不要用圆点串珠**：`ester-delivery-tube.js` 首版用一串小球沿中心线拼出拱形，实拍放大后像“珠串/弹簧”。改为每一段用 `C.cylinder(0.0082,0.0082,len+0.006,10,true)` 沿段方向旋转（`rx=Math.asin(clamp(uz,-1,1))*180/Math.PI`、`rz=Math.atan2(-ux,uy)*180/Math.PI`、`rot:[rx,0,rz]`），拐点用半径 0.0082 的 `JOINT` 球补缝，得到连续玻璃管。rig 态 10 件、idle 9 件；若新增弯头或管口件，必须同步更新 `bench-test.cjs` 的 `edIdle/edRig` 数量断言。
- **实验记录本验收链与状态类型**：`K.tween` 目标布尔量一律写 `true/false`（不要 1/0），否则模型里的 `oxidized` 等状态类型漂移；`K.tint` 写入的键是 `liquidFrom/liquidAt/liquidDur`，快照要读这三项，不要写成 `liquidColorFrom/At`；`K.nowSec()` 统一时钟，时间戳用 `t+秒`。
- **拖放型固定装置**：导管拖到反应管口安装后写 `et.fixed=true`，让它不能再被整体拖走；烧杯/试管/酒精灯仍按配方 relocate 与归位。`tidy` 归位只移动非固定物件，保留已安装导管、反应管碎瓷片与接收管油层。
- **密集台面的“空白落点”必须重建相机搜索**：`bench-work.js` 的 `findDropTarget` 在 `pickAt` 为空时仍按台面距离就近吸附（`lim=Math.max(e.r,0.1)+0.2`），固定屏幕坐标（如 0.5w/0.735h）在 20 件台面会误命中酒精灯/容器，导致 `blankDrop` 永远不触发。`round36-ethacid-smoke.mjs` 在页面内复用 `FullLab3DCore.makeCamera/cameraBasis/projectPoint` 与页面默认相机，网格采样计算离所有物件投影/台面距离最大的画布点（排除顶部 100px、底部 135px HUD 和标签安全区），找到真正空白点再 CDP 拖放；以后新增高密度台面冒烟优先复用此做法，不要改 `bench-work.js` 的吸附逻辑。
- **多步对比实验的完成标志用历史布尔量**：铜丝催化氧化要求“外焰灼烧→插入乙醇→夹出”循环 2 次，`cuCycle` 在每次插入时自增；步骤 `done` 看 `cuCycles>=2`，而不是看铜丝当前是否在管内（整理/夹出后仍算完成）；`result()` 再叠加 `combOut && acidLitmus && acidGas && esterified && tidied && !wireIn && !wireFlame`，避免展示层状态变化导致终态回退。
- **乙醇性质与酯化反应状态机**（`chem-ethanol-acetic`，HX-LAB-9，11 步、20 件）：
  - 乙醇燃烧：扇闻（`smell`）→ 点燃燃烧皿（3 层淡蓝火焰）→ 干冷烧杯罩焰（内壁 `mist` 9 珠）→ 加澄清石灰水变浑浊 → 玻璃片 `lid` 盖灭；未扇闻先点、未罩杯先加石灰水、未盖灭先烧铜丝均拦截。
  - 铜丝催化氧化：外焰 `heatWire`（`oxidized=true`，红色→黑色）→ 拖入②号乙醇（`oxidized=false`，`oxidizedFrom=true, oxidizedDur=.8`，液面 `vapor` 4 缕，铜丝 `inTube`，x 对齐 tOx.x-0.08）→ 自动或拖到空白台面 `blankDrop` 夹出（留在落点、保持红色、`inTube=false`）循环 2 次；未灼烧先插入/未先点燃酒精灯/未完成后空白落点均给守卫提示。
  - 乙酸酸性：①号试管加石蕊（`liquidAt/liquidDur`，紫→红 `[212,78,92]`）→ 饱和 Na₂CO₃（浅黄 `[218,224,214]`、`gas=true, gasDur=2.7, gasIntensity=1.35`）；顺序反了先石蕊后碳酸钠。
  - 酯化：严格按 乙醇→碎瓷片→缓加浓硫酸并冷却→冰醋酸 4/4 加料（`b_ethanol`、`chips`、`b_h2so4c`、`b_glacial`，每次 `liquid` 0.26→0.34→0.42…；`b_h2so4c` 液位从 .64 递减；稀乙酸 `b_acet` 倒入踢飞并警告）；导管 `esterTube` 拖到反应管口自动安装 `rig=true, fixed=true`、`dip=false`、x/z 对齐 tEst；`dip` 拖/按返回 `tone bad`（倒吸错误示范）；加热要求灯在旁、导管已装且不浸液，`heatEster` 写 `tEst.boiling`、`boilDur=1.4`，`esterTube.flow=true`，`recv.ester=true, esterDur=3.4`；灯对齐 tEst、3.4s 后油状乙酸乙酯层；未配液/未装管/导管浸液直火拒绝。
  - 整理：`tidy` 熄灯、停沸腾/流动、归位可移动物（保留已安装导管固定、tEst 碎瓷片、recv 油层）；`result()` 只有 `esterified && tidied && combOut && acidGas` 等全满足才给 8 行结论。
- **目录与试剂**：`full-lab-data.js` 增 `ch3coohGlacial`（冰醋酸，化学试剂 56 种）；`catalog-links-apply.mjs` 增 `HX-LAB-9 → chem-ethanol-acetic / exact`（note 标注干冷烧杯、澄清石灰水、冰醋酸需目录侧复核）；`experiments-data.js` 重写为 27 映射 / 31 卡内配方 / 41 配方 / 10 extensions。
- **测试与实拍**：`bench-test.cjs` 计数更新为 `MODELS 70 / 1240 items / 0 bad`、`MODEL_DETAIL 38/0`、`ANIM 57/0`、`RECIPES 41`、`SOLVE 41/41`、`CATALOG 103 卡/27 映射/31 卡内配方/41 配方`、`NEG 无失败`；`round36-ethacid-smoke.mjs` 真实 Edge 49/49、jsErrors 0，覆盖 20 物件、4 新模型、56 试剂、11 步顺序守卫、16 次真实拖放、安装/倒吸/加热/油层/整理、8 行结论、记录本 11/11 步与悬浮透明注释（默认隐藏/透明底/移出隐藏）。15 张主实拍 + 5 张放大在 `验收证据/round36-ethacid/`（PNG 本地保留）。
- **第三十六轮改动清单**：新增 `models/copper-wire.js`、`combustion-dish.js`、`tube-clamp-stand.js`、`ester-delivery-tube.js`、`recipes/chem-ethanol-acetic.js`、`tools/round36-ethacid-smoke.mjs` 与 `验收证据/round36-ethacid/`；改 `models/test-tube.js`（lift/chips/boiling/ester）、`models/beaker.js`（mist）、`full-lab-data.js`（ch3coohGlacial）、`全真实验室.html`、`experiments-data.js`、`catalog-links-apply.mjs`、`bench-test.cjs`、`README.md`、本 Skill。计数：模型 66→70、items 1196→1240、MODEL_DETAIL 28→38、ANIM 50→57、配方 40→41、目录映射 26→27、卡内配方 30→31、全部配方 41、extensions 仍 10。
- 验收命令：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `MODELS 70 / 1240 items / 0 bad`、`MODEL_DETAIL 38/0`、`ANIM 57/0`、`RECIPES 41`、`SOLVE 41/41`、`CATALOG 27 映射 / 31 卡内配方 / 41 配方`、`NEG` 无失败），`node 学业工作台/盘点/项目体系/回执/P-316/tools/round36-ethacid-smoke.mjs`（真实 Edge 49/49、jsErrors 0），`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33。
## 二十一、沉淀生成/溶解/转化、酯的碱性水解与外部审查吸收（第三十七轮）

- **先吸收外部审查再落配方**：本轮先读 P-316 收件箱 HY-007/HY-008、DS-HX16/DS-HX18/DS-HX10/DS-HX6 与 GLM 教学稿驳回意见，再定缺口。HY-008 抓出 `chem-equil.js` 把 Fe³⁺+3SCN⁻⇌Fe(SCN)₃ 加水稀释写成“平衡正向移动但颜色变浅”，与真实（各离子浓度均减小、Q>K，平衡向逆反应方向移动、Fe(SCN)₃ 减少、红色变浅）相反；已同步修正 step hint、动作文案、drop 提示与 result 结论，并把结论从泛化的“减小生成物浓度”收窄为“增大反应物浓度正向、减小反应物浓度（NaOH 消耗 Fe³⁺）逆向”。目录卡原文不改，HX-LAB-10 的 mapping note 补修正说明。**凡外部审查指出化学方向错误，先回查同类配方是否也有同型错误，再改文案与测试。**
- **试管模型本轮两个独立渐变**：`precipColorAt/precipColorDur` 让沉淀主体色在 `precipFrom→precip` 间插值，同时保留 `precipAt/precipDur` 控制沉淀层从无到有的生长（旧配方无 `precipColorAt` 仍走原 `M.fade(d,t,'precip',[156,84,52],1.2)`）；`turbidColorAt/turbidFrom/turbidColorDur` 让浑浊液色独立渐变（旧配方无 `turbidColorAt` 仍用 `turbidColor` 常色）。`turbid` 的 `turbidAt/turbidDur` 只控制浑浊度由 0→1，颜色变化由 `turbidColor*` 三键控制，两套时间轴互不覆盖，才能在 2.4 s 渐色期间同时保留振荡浑浊的旋纹。
- **滴瓶连续滴加**：`dropper-bottle.js` 在 `dripAt` 基础上新增 `dripCount/dripDur`：`dripCount>2` 且 `dp<0.9` 时画 0.05 m 连续液束 + 2 颗循环液滴；无 `dripCount` 保持旧 0.9 s 单滴。配方里“NaCl 24 滴/2.4 s、Na₂S 20 滴/2.0 s、稀硝酸 4 滴/0.4 s、氨水 20 滴/2.0 s、NaOH 18 滴/0.9 s”统一写 `src.data.dripAt=t0; dripCount; dripDur`，并在 `K.fx(S, dur+0.8)` 给足动画窗口；连续滴加时长覆盖整段滴加，不要再写多个 `setTimeout`。
- **沉淀完全检验的两条路径与重置规则（HX-LAB-16）**：T1 只滴 10 滴 NaCl 的半量路径 `solids.agcl=0.05`、体积 1.5 mL、液面 .36；`settle` 后 `tick` 将 `turbid=false, settled=true` 但不置 `f.s1`，而是 warn 提示“可能未沉淀完全”。空滴瓶 `d_clean` 通过 `drop` 到 T1 取 0.5 mL（`hasSample/empty/level` 三键同步），到 T4 转入；T4 滴 1 滴 NaCl 的 `complete` 判定用 `t1d.solids.agcl>=0.095 && t1d.settled && f.t4Filled`，**不要依赖 `f.sampleTaken`（transferSample 会把它置 false，第二轮调试才抓出）**。半量后向 T1 补加 NaCl 时须同时清空 T4 的 `volumeMl/precip/turbid/testResult/settled/precip*`、复位 `d_clean` 与 `f.sampleTaken/f.t4Filled/f.t4Tested`，否则 T4 残留旧浑浊或旧 `complete` 导致重检错误。
- **`tick` 只做时间驱动，`sync` 只由 `tick` 调用**：沉淀的 `f.s1/f.s1v/f.s5` 与水解的 `f.hydrolyzed/f.s4` 均可在 `tick` 中由条件推到历史标志；`f.s1v` 在 T4 `complete` 分支直接置真，避免“取完样 `sampleTaken=false` 后再也判不完整”。`settleTube` 只写 `settleAt`，不自己判完成；`tick` 到点才把 `turbid=false`。这样离线 solver 用假时钟推进与真实页面每帧 tick 走同一条逻辑。
- **平行样 T2/T3 的顺序门**：只有 `f.s4`（T1 完成 Na₂S 转化）后才允许向 T2/T3 滴 NaCl；`f.s5` 要等两管都 `settled && turbid=false` 且 `solids.agcl>=0.095`；T2 只接稀硝酸（4 滴、pH 1.1、AgCl 不溶、`dissolveAt` 不设），T3 只接氨水（20 滴、`solids.agcl=0.002`、`dissolvedAgCl=0.098`、`dissolveAt=t0+0.4`、`dissolveDur=2.5`、phase `dissolved`）。滴错管与提前滴均要 warn 且 `K.home(src)`，否则滴瓶留在屏幕上会被误认为已加。
- **酯的碱性水解（HX-LAB-18，`variant`）的关键点**：水解与制备是两套装置（HY-007 已登记制备配方圆底烧瓶、加料/停止顺序、扇闻法等差异；水解以“已收集 0.5 mL 酯层”虚拟起点，不跨配方传递）。T1/T2 初态 `level .12, oil:true, oilQuiet:true, volumeMl .5`；加碱后 `level .55`、`volumeMl 6.0`、`liquidColor [224,96,132]`、`oil:true`；加蒸馏水后 T2 `liquidColor [214,232,238]`、`volumeMl 6.0`、`flowAt/flowDur .9`。水浴 `start` 写 `running/temp/actualTemp=80/bubbles=true`，`stop` 仅在 `f.hydrolyzed` 后允许（提前停 warn），`stopBath` tone 用 `ok`。`putT1` 写 `src.hidden=true`、`bath.noTubes=false, tubeCount=1, tubeColor=[224,96,132], oil=true, oilAt=t0, oilDur=.6, oilFadeAt=t0+1.2, oilFadeDur=6.0` 与 `f.hydrolyzeAt=t0+7.2`；**`water-bath.js` 的油层淡出读 `oilFadeAt/oilFadeDur`，配方必须显式写 `oilFadeDur:6.0`**（模型默认 2.2 s 会把“模拟 6 min”写成 2.2 s）；`tick` 到点置 `hydrolyzed/s4=true, bath.oil=false, t1.oil=false, t1.hydrolysis=1`。T2 入浴、未加碱/未加水/未启动入浴、完成后再次入浴均要拦截或给出提示；`blankDrop` 归位。
- **冒烟脚本的隐藏物件与状态字段陷阱（真机再犯两处）**：`state().objects` 只含当前可见物件，试管 `hidden=true` 后 `pos.t1` 为 `undefined`、`LabBenchWork.objData('t1')` 返回空对象 `{}`——**入浴后的 T1 不能再用 `objData` 断言语义**，改用 `bath.oil/tubeColor/tubeCount`、`state().steps[3].done`、`geom.phenomena` 与 `result.sum`。`state().steps` 的元素是 `{done, ...}` 对象，轮询必须写 `LabBenchWork.state().steps[0].done === true`，写 `.steps[0] === true` 会永远等不到；本轮因此误报 3 项。沉淀静置 3.0 s、水解 7.2 s 都用 `waitFor` 轮询，不要固定 `sleep` 硬等。
- **目录与化学口径**：`catalog-links-apply.mjs` 增 `HX-LAB-16 → ['chem-bench-precip'] / exact`（note 登记：离心机可选未建模以静置 3.0 s 替代、空滴瓶取样、稀硝酸 1.0 M/氨水 2.0 M、目录 labNote 顺序与 steps 不一致待复核）与 `HX-LAB-18 → ['chem-hood-ester','chem-hood-ester-hydrolysis'] / variant`（note 登记制备差异、虚拟起点不跨配方、水解装置、80℃ 6 min 模拟 7.2 s）；重写 `experiments-data.js` 为 28 映射 / 33 卡内配方 / 43 配方 / 10 extensions。`HX-LAB-10` note 补 HY-008 修正说明，目录卡正文未改。
- **测试与实拍**：`bench-test.cjs` 增 4 条 ANIM（总 61 样本）及连续滴加/中间色/Ag₂S 黑色/水浴油层 6.0 s 曲线断言；增 `chem-bench-precip` 完整路径 + 半量/补加/重检 solver 与 `chem-hood-ester-hydrolysis` 水解 solver（tick 未到/到时）；NEG 覆盖沉淀的 8 类误操作与水解的 13 类误操作；CATALOG 计数改 `mappedCards 28 / cardRecipes 33 / allRecipes 43 / extensions 10`，links 增两条 HX-LAB-16/18 映射，HTML 脚本检查增两配方。`round37-precip-hydro-smoke.mjs` 真实 Edge 49/49、jsErrors 0，25 次真实拖放（含顺序拦截路径：NaCl→T1、空滴瓶→T1/T4、NaCl→T4、NaBr/KI/Na₂S→T1、NaCl→T2/T3、稀硝酸→T2、氨水→T2/T3、NaOH→T1/T2、洗瓶→T1/T2、T1→水浴等），16 张实拍在 `验收证据/round37-precip-hydrolysis/`（PNG 本地保留）。
- **第三十七轮改动清单**：新增 `recipes/chem-bench-precip.js`、`recipes/chem-hood-ester-hydrolysis.js`、`tools/round37-precip-hydro-smoke.mjs` 与 `验收证据/round37-precip-hydrolysis/round37-smoke.json`；改 `models/test-tube.js`、`models/dropper-bottle.js`、`recipes/chem-equil.js`、`全真实验室.html`、`experiments-data.js`、`catalog-links-apply.mjs`、`bench-test.cjs`、`README.md`、本 Skill。计数：模型仍 70、items 仍 1240、MODEL_DETAIL 38、ANIM 57→61、配方 41→43、目录映射 27→28、卡内配方 31→33、全部配方 43、extensions 仍 10、SOLVE 41→43。
- 验收命令：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `MODELS 70 / 1240 items / 0 bad`、`MODEL_DETAIL 38/0`、`ANIM 61/0`、`SCREENS` 无失败、`RECIPES 43`、`SOLVE 43/43`、`NEG` 无失败、`CATALOG 28 映射 / 33 卡内配方 / 43 配方`），`node 学业工作台/盘点/项目体系/回执/P-316/tools/round37-precip-hydro-smoke.mjs`（真实 Edge 49/49、jsErrors 0），`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33。
## 二十二、外部审查闭环 S2（HX-LAB-15）与目录卡安全提示自动回填（第三十八轮）

- **审查闭环优先于新增实验**：HY-001/HY-002/HY-009 指出 `HX-LAB-15` 虽标 `exact`，但 T1–T5（试纸入烧杯、断电检验、通电插取电极、断电观察铜层、串联电流表）五条闸门尚未落地，HY-009 给出“不通过 exact”。本轮先把这五条补齐再谈扩卡；`exact` 不是文案标签，而是逐步可机检的等价覆盖。
- **T1–T5 落地口径**（`recipes/chem-electrolysis.js`）：
  - T1 试纸→烧杯：drop 改为 warn“试纸不得接触或伸入溶液”，不得调用 `testGas`；测试需断言 `blue=false`、`wet=true`、`steps[3].done=false`。
  - T2 断电检验：`testGas` 的守卫从 `!f.electrolyzed` 改为 `!f.running`；动作按钮 `disabled:!f.running`、`primary:!f.tested&&f.running`，步骤 4 target 只在 `running && !tested` 指向 `paper`。
  - T3 通电插取：`insert`/`takeOut` 函数入口先判断 `power.data.on`，命中直接 warn 返回，不能执行 `resetEffects`；`takeOut` 的断电复位逻辑保留在守卫之后。
  - T4 断电观察：步骤从 5 步增至 6 步，新步骤在试纸检验之后、记录之前，`target` 指向仍通电的 `power`，`done = electrolyzed && tested && !power.on`；`result()` 必须加 `!power.data.on`，否则通电状态会提前出结论。先断电后检验会让该步暂不完成，重新通电检验后再断电即可完成。
  - T5 电流表：直接复用 `models/meter-box.js`（`meterBox`，`kind:'A'`），化学台坐标 `(0.38, 0.24)`，0.6 A 量程 → 0.32 A 对应 32°；`syncMeter(S)` 按 `power.on ? current/0.6*60 : 0` 写 `angle`，`resetEffects`、`toggle` 都要调用；读数栏、现象、`tag`、结论统一写 `0.32 A` / `0.00 A（断开）`。不需要新做模型文件，先复用既有独立模型。
- **拖到错误目标必须“弹回原位”**：`bench-work.js finishDrag` 只有在 `res.handled` 为真时才保留物件在落点；warn/bad 返回若也写 `handled=true`，试纸会留在烧杯上，后续拖动中心错位，真机复测因此失败。统一规则：`if (r) r.handled = r.tone !== 'warn' && r.tone !== 'bad';`，让 `bench-work.js` 走 `K.home(o)` 并 toast。所有配方新增错误拖放拦截都应照此写，并断言 `pos` 回到原位。
- **`state()` 不暴露 readouts，位置读 `objects` 不读 `objData`**：`LabBenchWork.state()` 有 `steps/result/geom/objects/notebook`，没有 `readouts`；冒烟要读右栏读数需查询 DOM `#lbwReads .lbw-read`（`span`/`b` 两列）。`LabBenchWork.objData(uid)` 只返回 `data`，不含 `x/z`；判断物件位置必须从 `state().objects.find(o=>o.uid===...)` 取 `x/z`。本轮两个真机失败均来自这两处，不是产品 bug。
- **目录卡 safety 单一来源自动回填**：`catalog-links-apply.mjs` 用 `node:vm` + Proxy 桩（`window.LabBenchRecipes = new Proxy({add(def){...}}, {get:(t,p)=>p in t ? t[p] : noop})`）加载 `bench/recipes/*.js`（跳过 `recipe-kit.js`），取出每个配方 `def.safety`，按 `links[cardId].recipeIds` 聚合、去重、去尾标点、以 `；` 连接并补 `。`，写入生成块 `safetyBackfill`；IIFE 里只回填 `safety` 为空白的已映射卡，已有内容（如 SW-11）不覆盖。当前 43 个配方全部可被该桩加载，`safetyBackfill=28`。**不要把 safety 手工复制到映射表**，改配方 safety 后重跑生成器即可同步。
- **高风险未映射卡的安全兜底**：HY-005 列的 20 张高风险化学卡中，9 张已映射卡随配方回填获得 safety，余下 11 张未映射卡（HX-LAB-2.1/2.2/2.3/2.5/2.7/2.8/3.2/3.5/3.5b/4.1/5）在生成器 `manualSafety` 表补写真实安全提示（钠遇水燃爆、Na₂O₂ 腐蚀、Cl₂/H₂S/SO₂ 通风与 NaOH 吸收、H₂ 验纯、浓硫酸缓加、试管口方向等）；生成块先 `safetyBackfill` 后 `manualSafety`，两者都只在空栏写入。`bench-test.cjs` CATALOG 段断言所有 mapped 卡 safety 非空 + 上述高风险卡非空 + `HX-LAB-15` safety 含“重金属废液/NaOH/通风”且来自配方首条 safety。
- **测试与实拍**：`bench-test.cjs` 更新 `chem-bench-electrolysis` solver 为 6 步（含通电拒取放、result 通电为空、断电观察、0.32/0.00 A 读数/现象/结论），NEG 覆盖试纸入烧杯、阴极试纸、通电插取、通电 result、断电检验、未通电检验 6 组，CATALOG 增 safety 断言。`round38-hx15-s2-smoke.mjs` 真实 Edge 17/17、jsErrors 0，8 张实拍在 `验收证据/round38-hx15-s2/`（PNG 本地保留）。
- **第三十八轮改动清单**：改 `recipes/chem-electrolysis.js`、`bench-test.cjs`、`experiments-data.js`、`tools/catalog-links-apply.mjs`、`README.md`、本 Skill；新增 `tools/round38-hx15-s2-smoke.mjs`、回执与 `验收证据/round38-hx15-s2/round38-smoke.json`。计数：模型 70、items 1240、MODEL_DETAIL 38、ANIM 61、配方 43、SOLVE 43/43、目录 28 映射 / 33 卡内配方 / 43 配方 / 10 extensions 均不变；`safetyBackfill=28`、`manualSafety=11`；`HX-LAB-15` 步骤 5→6。
- 验收命令：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`、`node 学业工作台/盘点/项目体系/回执/P-316/tools/round38-hx15-s2-smoke.mjs`（真实 Edge 17/17、jsErrors 0）、`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33、`check-lab-contract.mjs` PASS。

## 二十三、读数复用模块、量筒与电极组合对比（第三十九轮）

- **读数单一实现**：`bench/bench-readout.js` 定义 `window.LabBenchReadout`（别名 `RD`，`VERSION 1.0.0`，无 DOM 纯函数），模型只在 `RD.def(model, spec)` 声明读数规格、在 `M.add` 末尾调用生成的 `screen`；不要在单模型里各写一套格式化/状态机。`RD.read` 固定返回 `{value,text,unit,dec,valid,state,...}`，`valid` 只在 `steady` 时为真（`tweening/over/off/biased` 都假）；新增仪表先在此登记状态机与 `RD.COLORS`，再由 `bench-test` 的 `UNIT-RD` 和 `SCREENS` 双锁文案。
- **量筒模型**：`models/graduated-cylinder.js` 用 `capacityMl` 选 100 mL/10 mL 两套几何与分度，`volumeMl` 为实际体积、视差用 `parallax:'down'|'up'`（俯视偏大/仰视偏小），`biasMl` 可叠加误差；刻度数字标签必须带 `tick:true`，否则 `bench-work.js drawScreens` 的 `lineLabels` 会把刻度数字误算作屏显行而隐藏 loupe；本轮已在 `drawScreens` 改为 `labels.filter(l => l && l.text && !l.tick)`。量筒目前只进了模型库与离线预览，尚未挂到真实配方（无配方使用 `graduatedCylinder`），后续接配方后需补真实页实拍。
- **电极组合配方（HX-LAB-6 `exact`）**：`recipes/chem-bench-electro-pairs.js` 只给 `electrodeStrip` 加 `kind:'graphite'`/`metal:'c'` 分支，不新建模型；四组严格按 Zn–Cu→Zn–C→Cu–C→Fe–Cu 顺序，`connect` 先判 `connected`、溶液、2 根电极、pair 是否已记录、是否下一组；Cu–C 是负结果不是错误，`connect` 返回 tone `''`、`ok:false`、`current.ok=false`，仍可 `record`。**`busyUntil` 用毫秒并与 `act/drop` 第 4 个参数 `now` 对齐**：UI 传 `Date.now()`，bench-test 的 `A(def,S,uid,id,now)` 可传假毫秒；`actions()` 用 `Date.now()` 判禁用，`act()` 用传入 `now` 二次守卫。换电极前必须先 `record`（`connected=true` 时 `takeOut`/`insert`/`empty` 都 warn 且不改状态），`takeOut` 会清所有电极效应、清 `last` 并把指针用 `needleFrom/At/Dur` 回零；`f.last` 用于记录后到取出前的浮签与矩阵展示，`actions` 在 `f.last` 存在时给禁用的“本组已记录：请取出电极换下一组”，避免记录后又诱导重点连接。`blankDrop` 对 `waste` 仅作为“废液倒水槽”硬拦截测试入口（固定废液杯实际拖不动）。
- **目录与 safety 口径**：`catalog-links-apply.mjs` 中 `HX-LAB-6 → ['chem-bench-electro','chem-bench-electro-pairs'] / exact`，note 登记 Fe 为卡面外拓展组、导线未单独建模、同杯连续换电极不做定量电流；`manualSafety` 22 项且只在 `!safetyBackfill[id]` 时写入，已映射卡（含 HX-LAB-15）保持配方 safety 为唯一来源；重生成 `experiments-data.js` 输出 `links 28 / safetyBackfill 28 / manualSafety 22 / recipes 44`，目录计数 `mappedCards 28 / cardRecipes 34 / allRecipes 44 / extensions 10`。
- **测试与实拍**：`bench-test.cjs` 的 `CATALOG` 计数改 `mappedRecipes 44` 并新增 `chem-bench-electro-pairs → HX-LAB-6 / exact` 断言；`samples.electrodeStrip` 与 `ANIM` 各加石墨棒样本；新增 `chem-bench-electro-pairs` solver（含 N1 无液插电极、N2 单电极连接、N3 第三根、N4 连接中插、N5 未记录取电极、N6 Cu–C 负结果、N7 有电极倒液、N8 未满四组 result=null、N9 废液倒空白台面）与 NEG 专项守卫。`round39-readout-smoke.mjs` 真实 Edge 14/14、jsErrors 0，除原量筒/秒表/电流计/电流表/目录与 coach safety 外，新增电极组合四组全流程 UI 实拍与记录本断言（`验收证据/round39-readout/`，共 11 张主图 + 3 张放大图；旧名 05/06/07 目录与 coach 截图已改名 10/11/12 避免与电极组合 05–09 重号）。
- **本轮计数与回归**：`bench-test.cjs` **71 模型/1257 items/0 bad · MODEL_DETAIL 39 变体/0 · ANIM 63/0 · UNIT-RD 0 · SCREENS 0 · RECIPES 44 · SOLVE 44/44 · NEG 0 · CATALOG 28/34/44/10/0**；`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59。**共享工作区回归注意**：`check-lab-data-bridge.cjs` 当前 `FAIL 2 · 33 项`（未登记 source `phy-friction`）、`check-lab-contract.mjs` 当前 FAIL 2 项（未登记运行时 `phy-friction-view.js/phy-friction.css/phy-friction.js`、缺 `物理演示.html #friction` 路由），均来自并行窗口未提交的物理摩擦演示文件，不是本轮路径；不得代删改他人产出，收口时在回执中据实登记阻塞与归因，待物理窗口登记后复跑。
- **验收命令**：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`、`node 学业工作台/盘点/项目体系/回执/P-316/tools/round39-readout-smoke.mjs`、`node 学业工作台/应用/zones/lab/3d/fulllab-3d-test.cjs`、`node 学业工作台/应用/scripts/check-fulllab-3d.cjs`、`node 学业工作台/盘点/项目体系/回执/P-316/tools/catalog-links-apply.mjs`。

## 二十四、试管 CCl₄ 萃取层、卤素置换配方与外部词表吸收（第四十轮）

- **试管不互溶液层建模约定**：可复用 `models/test-tube.js` 的 `extract` 分支。数据字段：`extract:true`（布尔目标，经 `K.tween(d,'extract',true,1.8)` 驱动生长）、`extractColor:[r,g,b]`（CCl₄ 层颜色）、`extractAt/extractDur`（秒，`M.prog` 算进度并 `M.ease`）、`swirlAt/swirlDur` 与 `K.tint(d,'liquid',…)` 同步做水层变浅。几何：`EX_BOT` 底球（球心 y=0.025）+ `EX_CYL` 三档液柱（h=0.006/0.011/0.016，随进度取档）+ 界面高光环 + 5 颗溶质亮点 + 进度未到 0.99 时的 5 颗下沉液滴；全部 `decal:3.06/3.07/3.08` 排在水层和玻璃内壁之后，才能从默认视角看到有色下层。**没有 `extract` 标记时不得生成任何 `decal 3.06–3.08` 物件**，`bench-test` 用 `tb.build(dn,14,true)` 锁定不泄漏。
- **ANIM 与变体双锁**：新增萃取层的 `ANIM` 样本必须同时给 `liquidFrom/liquidAt/liquidDur` 与 `extractAt/extractDur`，在 `t0`（未起）、萃取中（`e0.length===0`）、`t0+1.2`（`e1.length>0`）、结束后（`e2.length===2` 且 `pos[1]<0.05`）四点断言；`MODEL_DETAIL variants` 增无动画的静态萃取变体锁几何件数。改 `test-tube.js` 时同步跑 ANIM、`MODEL_DETAIL`、既有沉淀/油层/银镜/金属样本，避免新增分支抢画家顺序。
- **卤素置换（HX-LAB-4.1，`chem-halogen-displacement`）**：`station:'hood'`，不是 `bench`——安全文案写“通风柜中少量操作”，台面必须真的落在通风柜工位，验收要断言 `state().station==='hood'`。7 件：`rack` + `t1`（KBr）/`t2`（KI）/`t3`（KI）各 `level:0.42`、初态 `[216,232,236]`；`b_cl2`（浅黄绿滴瓶 level .78）、`b_br2`（橙黄滴瓶 .74）、`b_ccl4`（无色试剂瓶 .72、深色盖）。7 步严格顺序：`t1cl → t1ccl → t2cl → t2ccl → t3br → t3ccl → 记录`；颜色表：t1 水层 `[232,160,58]`、萃取层 `[194,68,32]`、水层 `[236,236,220]`；t2 `[190,128,48]`、萃取层 `[104,38,130]`、水层 `[234,232,216]`；t3 `[190,126,44]`、萃取层 `[104,40,134]`、水层 `[234,232,216]`。滴瓶用 `useDrop(src,0.04)` 降液位并写 `dripAt/dripDur/dripCount:2`；CCl₄ 试剂瓶每次降 0.04，动作 id 为 `to-t1/to-t2/to-t3`，由 `nextCcl(S)` 决定当前可加试管。错误拖放统一 `msg(..., 'warn')` 且 `wrap` 把 `handled` 置假，让 `bench-work` 弹回；试管互倒返回 `handled:true, tone:'warn'`（不弹回也不换位）。`phenomenon` 用 `{uid,text,tone}` 返回数组；`result` 5 行、`readouts` 5 行、`note` 5 行、`safety` 4 行。
- **solver 的 `A` 空返回陷阱**：`act` 只实现 UI 会出现的动作，例如 `b_br2` 只有 `to-t3`；在 solver/NEG 里直接 `A(def,S,'b_br2','to-t1').tone` 会因 `act` 返回 `null` 抛出 `Cannot read properties of null`。错误拖放守卫一律用 `D(def,S,src,dst)`（内置 `drop` 的 `wrap`）或先判空；正向操作再用 `A`。`t3.extract` 在未萃取时是 `undefined` 而不是 `false`，断言写 `!t3.extract`。记录本条目没有 `lines` 字段，结论在 `p.conclusion.title`（值为配方标题）；真实页断言应查 `p.catalog.id/relation`、`p.conclusion` 文本与 `state().steps[6].done/recorded`，不要照搬 `result.lines.length`。
- **目录与 safety 词表**：`catalog-links-apply.mjs` 的 HX-LAB-4.1 note 写清“目录三步由三组置换覆盖；CCl₄ 按材料清单补为每组显色后的萃取验证（6 步操作 + 1 步记录）；初态已分装 2 mL；通风柜工位；未单列废液杯”。2027-01-02 HY-005-R1 已把废液桶标准词表归一为「含氯·含氰废液桶」（中点，不是斜杠），新配方 safety 与 `result.sum` 都要写标准桶名；改配方 safety 后只重跑生成器，不能手改 `experiments-data.js`。`bench-test` 的 CATALOG 增 `HX-LAB-4.1` 含「含氯·含氰废液桶/有机废液桶/通风柜」断言，锁词表不回退。
- **外部线状态（2027-01-02 读取）**：HY-005-R1 通过，HY-012 P1×3/P2×2 全闭合，`safetyBackfill` 29 / `manualSafety` 21、HX 40/40；GLM FT-01 已把 HY-011 的 P1×6/P2×8 并项并入六稿 v1.1 实文，正等 HY-011-R1 复验，未过复审前不嵌入产品；DS 尚无 R39 外发后的新蓝图回件。
- **本轮计数与回归**：`bench-test.cjs` **71 模型/1257 items/0 bad · MODEL_DETAIL 40 变体/0 · ANIM 64/0 · RECIPES 45 · SOLVE 45/45 · NEG 0 · CATALOG 103 卡/29 映射/35 卡内配方/45 配方/10 extensions/0**；`round40-halogen-smoke.mjs` 真实 Edge 11/11、jsErrors 0（13 张截图在 `验收证据/round40-halogen/`，PNG 本地保留）；`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-generated.mjs` 17 项 FAIL 0、`check-bases.mjs`（在 `学业工作台/应用` 目录运行）PASS、`check-lab-data-bridge.cjs` 33/33、`check-lab-contract.mjs` PASS。
- **验收命令**：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`、`node 学业工作台/盘点/项目体系/回执/P-316/tools/round40-halogen-smoke.mjs`、`node 学业工作台/盘点/项目体系/回执/P-316/tools/catalog-links-apply.mjs`（期望 `links 29 / extensions 10 / safetyBackfill 29 / manualSafety 21 / recipes 45`）。

## 二十五、沉浸实验态、工具轨与步骤抽屉（第四十一轮）

- **借鉴来源与边界**：用户提供 `https://vlab.eduyun.cn/`（中央电化教育馆虚拟实验教学服务系统）作为参照。公开首页可见「实验资源（小学科学 / 初中物理 / 初中化学 / 初中生物 / 高中物理 / 高中化学 / 高中生物）」「实验测试（VR/3D）」「教师培训」「教材导航」等栏目；高中化学资源列表公开 1006 条，3D 课件缩略图呈现「大画布 3D 台面 + 左上实验标题 + 右侧用品/步骤/知识点工具轨 + 底部重新开始/最佳视角/全屏/清空桌面/选项/退出实验」的课件播放式布局。3D 课件与试看内容受登录/权限保护，未进入其内部交互、未抓取其资源包、未复用其素材与界面样式；只借鉴其「画布优先、工具按需展开」的空间层级与本实验室「每物件独立代码建模、直接拖放、透明悬浮注释」的自身路线组合。**不能把外部平台封面当成 3D 交互实测证据，回执与文档必须写明观察边界。**
- **布局原则（可复用到物理/生物台面）**：做实验时先保 3D 画面完整，信息与工具不常驻挤占画布。`bench-work.js` 的 `V.focus` 默认 `true`（`api.memory.labBenchFocus === false` 才用标准三栏），`toggleFocus()` 同时写偏好并 `scheduleResize()`；`syncFocusUi()` 统一管理 `.focus`、`.pane-tasks / .pane-steps / .pane-obj`、模式徽章、顶栏按钮、工具轨 active 与全屏按钮文案，新增抽屉或工具必须先在这里登记，避免多处各改 class。`state()` 暴露 `focus/pane`，`LabBenchWork.setFocus(on)`、`setPane(name)` 是测试与外部调用的唯一入口。
- **布局结构**：`#lbw` 顶栏在 focus 下绝对定位悬浮（`top:0`，半透明毛玻璃），`.lbw-main` 改为 `display:block;padding:0`，`.lbw-stage` 绝对铺满 `inset:0`，因此 3D 画布从 1280×760 下的约 720 宽变为全宽 1280；左侧 `.lbw-left`、右侧 `.lbw-right` 与步骤抽屉 `#lbwFSteps` 均改为 `position:absolute` 的 312–330px 浮层抽屉（`top:62/bottom:64`，`z-index:12`），由 `.lbw.focus.pane-*` 控制显隐，点关闭按钮或再次点工具轨收起。**抽屉始终高于底部步骤提示与底部工具条，不允许把舞台压窄或让抽屉盖住工具条。**
- **工具轨与底部工具条**：右轨 5 个按钮用单字印章式图标「实/步/物/知/记」+ 短标签，避免依赖外部图标字体；底部 6 个按钮固定顺序「重新开始 / 最佳视角 / 全屏 / 物件归位 / 操作说明 / 退出实验」。全屏用 `requestFullscreen`，`fullscreenchange` + `webkitfullscreenchange` 同步 `#lbwFullBtn` 文案「⛶ 全屏 / ⛶ 退出全屏」；`Esc` 优先级为「记录本 → 资料库 → 帮助 → 退出全屏 → 离开实验台」，不要在 fullscreen 时直接 `leave()`，否则用户第一次按 Esc 会同时退出全屏和实验。`close()` 也要尝试退出全屏并清空 `V.pane`。
- **步骤抽屉（`renderSteps`）**：不新增第二份步骤数据，每次 `updateAll()` 都从 `V.task.steps[i].done(S)` 现算：已完成 `.done` 绿圆 ✓、当前 `.cur` 暖金高亮并展示 `steps[i].hint`、待做数字序号；头部显示「步骤 n / N」或「全部完成」，目标取自 `task.goal`。步骤抽屉只读展示，不改步骤完成逻辑；新增配方只要按 `steps[].text/hint/done` 写好，就会自动获得完整步骤清单，不需要在 UI 里逐配方配置。
- **点选联动与收敛**：画布 `onUp` 单击物件与标签点击 `data-tag` 在 focus 下自动 `setPane('obj')`；`selectTask()` 非 silent 切换实验时 `setPane(null)` 收起抽屉，防止切实验后仍看不清台面。`openRefs('auto')` 有 `REF_TASK_MAP` 当前实验映射时开 `current`，没有映射（如 `chem-halogen-displacement`）则诚实落到 `experiments` 总览，不硬凑资料条目；若后续补卤素置换资料，只需把新 id 加进 `lab-references` 与 `REF_TASK_MAP`。`redoTask()` 复用现有重置逻辑，工具条的「重新开始」只调用它，不另写清台面逻辑。
- **CSS 陷阱与验收**：① `.lbw-left` 的第一个子节点现在是 `button.lbw-pane-x`，所以卡片选择器必须用 `.lbw-card:first-of-type .lbw-ch` 加右内边距，不能写 `:first-child`；② `lbw-fsteps` 作为 `.lbw-main` 的绝对定位子节点，依赖 `.lbw-main{position:relative}`；③ 标准布局的 `@media (max-width:980px)` 将 `.lbw-main` 改回 grid，focus 规则用 `.lbw.focus .lbw-main` 更高特异性确保仍铺满；④ 真机冒烟必须断言 `stage.w>=1200`、抽屉矩形 `x/right/bottom` 不超 1280×760、`hint.bottom <= tools.y+1`、`#lbwFRail` 与 `#lbwFTools` 可见，以及切标准再切回 focus 后 `stage.w` 恢复 ≥1200，不能只看 state 布尔值。
- **本轮计数与回归**：没有改模型/配方/目录数据，`bench-test.cjs` 仍 **71 模型/1257 items/0 bad · MODEL_DETAIL 40/0 · ANIM 64/0 · RECIPES 45 · SOLVE 45/45 · CATALOG 29 映射/35 卡内配方/45 配方/10 extensions/0**；`round41-focus-smoke.mjs` 真实 Edge **14/14 · jsErrors 0**（9 张截图在 `验收证据/round41-focus/`，PNG 本地保留），断言默认 focus、精简顶栏 3 按钮 + 底部 6 工具、步骤抽屉 7 步且第 1 步完成后当前为第 2 步、实验抽屉/物件抽屉/标签点击联动、知识库入口、记录本入口、标准/沉浸往返、重新开始复位；`round40-halogen-smoke.mjs` 回归 11/11；`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-generated.mjs` 17 项 FAIL 0、`check-bases.mjs`（在 `学业工作台/应用` 目录运行）PASS、`check-lab-data-bridge.cjs` 33/33、`check-lab-contract.mjs` PASS。
- **改动清单**：改 `学业工作台/应用/zones/lab/bench/bench-work.js`、`bench/bench-work.css`、`bench/README.md`、本 Skill；新增 `tools/round41-focus-smoke.mjs`、`验收证据/round41-focus/round41-smoke.json` 与本轮回执。未改 `全真实验室.html`、`experiments-data.js`、模型/配方文件。**下一步可复用到物理/生物**：先把各科工位任务卡接入同一 focus 抽屉框架，再按学科替换底部工具（如物理加「暂停/读数保持」，生物加「目镜视野」快捷），不要为每科复制一套布局代码。
- **验收命令**：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`、`node 学业工作台/盘点/项目体系/回执/P-316/tools/round41-focus-smoke.mjs`（真实 Edge 14/14、jsErrors 0）、`node 学业工作台/盘点/项目体系/回执/P-316/tools/round40-halogen-smoke.mjs`（回归 11/11）、`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59。

## 二十六、标准流程演示、可变视角与真实储物抽屉（第四十二轮）

- **演示计划不要手写，从 solver 录制**：`tools/gen-bench-demo-plans.cjs` 读取 `bench-test.cjs` 中 `const solvers = {...}` 到 `const solveFails = [];` 的源码，用 `new Function('A','D','rec','O','K', src+'\nreturn solvers;')` 取出 45 个 solver；给每个 solver 注入假时钟、假 `A/D/rec`，把求解过程中真实发生的动作与 `tick` 等待录成 `window.LabBenchDemoPlans`（`bench/bench-demo-plans.js`，当前 45 计划 / 415 操作 / 45 条结论 / 等待 36.8 s），页面在 `bench-work.js` 之前加载。这样配方改步骤或等待时间后**只需重跑生成器**，不要另维护一套演示脚本。
- **等待合并与两套时钟**：同一批连续 `tick` 只记等待时不能只留第一条；最终规则是“连续 `wait` 取最大值、清理阶段连续 `wait` 取最大值、去首尾 `wait`、clamp 300–9500 ms 并加 150 ms 余量”。化学 epoch 毫秒时钟用 `now - Date.now() + 150`；生物/物理 solver 用 1000/5000 这类小整数假时钟，`tick` 包装要用 `now - ctx.smallNow + 150` 计算等待，否则会得到极大/错误 wait。生成后必须核对 `fails=[]` 与各配方最长等待是否与真实反应时长一致（如 `chem-hood-ester-hydrolysis` 约 7.45 s、`chem-bench-precip` 两次 3.35 s、生物 PCR 4.15 s）。
- **演示播放器是独立沙盒，不改用户台面与记录本**：`bench-work.js` 的 `startDemo(taskId)` 先快照当前用户任务状态，再在新任务状态上按计划回放；`stopDemo()` 无条件恢复用户快照并清演示条。演示中 `rec` 只写入演示态、不写用户记录本（真机断言 `notebook` 条目数前后不变、退出后 `state().taskId/steps/最近反应` 原样恢复）。演示条显示「演示中 · 步骤 i/N · 当前步骤文字」、进度条、暂停/继续、退出；完成时按钮变「已完成」。演示入口至少三处：左上视角面板「▶ 演示」、每条实验卡右侧 ▶、演示条与工具轨；默认不自动播放，不打断用户自己的实验。
- **视角单一来源与切换规则**：`VIEW_FOCUS = { yaw: -Math.PI/2, pitch: -0.40, zoom: 1 }` 为进入沉浸实验态的默认“正对实验台”；`VIEW_STD = { yaw: -Math.PI/2+0.36, pitch: -0.52, zoom: 1 }` 为标准三栏布局默认；预设 front/top/left/right 及放大/缩小全部走 `applyPreset(name, animate)` → `setView` 平滑补间，用户空白处拖动后 `view.name` 变「自定义」。`updateCam` 聚焦下 `fit = Math.max(2.05, 1.34 / (tan * Math.max(0.55, aspect)))`、`tgt = [-0.04, 0.76, 0]`，标准布局用 `Math.max(1.56, 1.06 / (...))`、`tgt.y = 0.84`。改相机后必须实拍确认三只抽屉完整入镜，不要只挪 `pitch` 而不看抽屉。
- **真实储物抽屉（`bench-env.js` 1.2.0）**：删除仅作装饰的静态假抽屉/假柜门，统一为 `DR_X=[-0.92,0,0.92]` 三只可开合抽屉；`specFor(sub, station)` 按学科与工位给出抽屉名称与内置物品（化学台「玻璃仪器 / 耗材与试纸 / 夹具与防护」各 4 类：试管×2、玻璃棒、小烧杯、胶头滴管、坩埚钳、药匙、试管夹、乳胶管、石棉网、玻璃片等），`drawerDefs` 返回 `{id,label,x,y,w,h,faceZ,pull,contents}`，`drawerItems` 按 `openMap[id].cur` 渲染面板、内部托盘和真实物品模型，`p<=0.01` 时不渲染内容。`bench-work.js` 的 `pickDrawer` 用 `rayAABB` 命中面板，`toggleDrawer` 在 0/1 间切换并每帧 `cur += (tgt-cur)*0.24` 缓动；悬停 `hoverDrawer` 显示名称、点击说明和内置物品。`state().drawers` 暴露每个抽屉 `open/cur/contents`，便于真机断言「拉开后模型件数增加、推回恢复」。
- **半透明与可读性边界**：沉浸态顶栏、实验/步骤/物件抽屉、右工具轨、底部工具条、底部提示条、标准布局悬浮窗统一使用半透明底色 + `backdrop-filter: blur()`，让 3D 台面和试剂瓶隐约透出；但正文、步骤行、抽屉标题文字仍保持高对比与不透明白字，不允许把内容本身调成透明。实拍要检查抽屉矩形、工具条不越界，半透明层不遮住操作热区。
- **测试与实拍口径**：`round42-demo-view-smoke.mjs` 真实 Edge **21/21 · jsErrors 0**，覆盖默认正对视角、视角面板、俯视预设平滑过渡、空白拖动自由旋转、放大/缩小、标准↔沉浸往返、三抽屉初始闭合、悬浮提示、真实点击拉开（items 增加）与推回（items 恢复）、各浮层 computedStyle 半透明+模糊、演示条、暂停/继续、退出恢复用户台面、45 配方全部完整回放并生成结论、默认节奏焰色试验演示完成、演示结束后无残留；10 张截图在 `验收证据/round42-demo-view/`。旧冒烟 `round41-focus` 14/14、`round40-halogen` 11/11、`round34-flame` 29/29、`round37-precip-hydro` 49/49。**共享工作区注意**：其他窗口会并发修改 `bench-test.cjs` 与 `recipes/*`，生成演示计划后若配方又变动需重跑生成器与 `round42`；不要 `git add -A`，只提交本轮路径。
- **陷阱清单**：① `state().steps[i]` 是对象，读布尔用 `.done`；② `objData` 不含 `x/z`，位置读 `state().objects`；③ warn/bad 拖放必须返回 `handled=false` 让 `bench-work` 自动弹回；④ 抽屉推回后模型 items 在 `cur≈0.01` 才撤下，无头 Edge 帧率低时不要固定 sleep，用 `waitFor(open===false && cur<0.01)`；⑤ 收紧 `fit` 时确认台面左右与台柜下部都在画面内；⑥ 演示播放器里的 `stopDemo` 必须幂等，连续退出/切换不报错。
- **本轮计数与回归**：没有改模型与配方数据，`bench-test.cjs` 仍 **71 模型/1257 items/0 bad · MODEL_DETAIL 40/0 · ANIM 64/0 · RECIPES 45 · SOLVE 45/45 · CATALOG 29 映射/35 卡内配方/45 配方/10 extensions/0**；`round41-focus-smoke` 14/14、`round40-halogen-smoke` 11/11、`round34-flame-smoke` 29/29、`round37-precip-hydro-smoke` 49/49 均通过。
- **改动清单**：新增 `bench/bench-demo-plans.js`、`tools/gen-bench-demo-plans.cjs`、`tools/round42-demo-view-smoke.mjs`、回执与 `验收证据/round42-demo-view/`（PNG 本地保留）；改 `bench/bench-work.js`、`bench/bench-work.css`、`bench/bench-env.js`、`全真实验室.html`、`bench/README.md`、本 Skill；同步更新 `round34/37/38` 旧计数期望为 71 模型/45 配方/56 试剂。
- **验收命令**：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `MODELS 71 / 1257 items / 0 bad`、`MODEL_DETAIL 40/0`、`ANIM 64/0`、`RECIPES 45`、`SOLVE 45/45`、`CATALOG 29 映射 / 35 卡内配方 / 45 配方 / 10 extensions`、`NEG` 无失败）；`node 学业工作台/盘点/项目体系/回执/P-316/tools/gen-bench-demo-plans.cjs`（45/45、fails []）；`node 学业工作台/盘点/项目体系/回执/P-316/tools/round42-demo-view-smoke.mjs`（真实 Edge 21/21、jsErrors 0）；回归 `round41-focus-smoke`、`round40-halogen-smoke`、`round34-flame-smoke`、`round37-precip-hydro-smoke`、`round38-hx15-s2-smoke`；全真 `fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-generated.mjs`、`check-bases.mjs`、`check-lab-data-bridge.cjs`、`check-lab-contract.mjs`。

## 二十七、分步演示实验批注（第四十三轮）

- **批注是独立数据层，不侵入 `recipes/*.js`**：`bench/bench-annotations.js` 暴露 `window.LabBenchAnnotations`（v1.0.0，UMD，Node 可直接 require；末尾 IIFE 必须写 `})(typeof window !== 'undefined' ? window : this);`，写 `})();` 在 Node 会因 `root` undefined 报错）。数据按配方 id 存：`{subject, core, examPoints:[...], terms:[[术语,解释],...], calcs:[...], answers:[...], steps:[{notice,exam,term,answer,calc},...]}`。当前 **45 配方 / 288 步（化学 28、生物 9、物理 8）**，每步五字段全部非空。新增或删改配方的 `steps` 后必须同步改批注并在 `bench-test.cjs` 的 ANNOTATIONS 段过校验（数量、五字段非空、`step/overview` API、演示计划对应、页面脚本顺序、CSS 与 work 关键 token）。
- **五栏含义固定**：`notice` 操作与安全注意（通风、防护、废液桶标准词表、仪器使用禁忌）；`exam` 高考考点与易错点（颜色、条件、现象、结论）；`term` 专业术语（化学优先写准，如萃取/置换/氧化性比较/胶体聚沉）；`answer` 规范答题句式（“现象：……；结论：……”）；`calc` 方程式、定量关系、公式与单位（如 `n=cV`、`Δy=Lλ/d`、`E=1240/λ`）。总览 `overview(id)` 复用同配方 `subject/core/examPoints/terms/calcs/answers`，不要另建第二份。
- **当前步骤推导单一来源 `annStepIndex()`**：演示播放器在沙盒 `V.S` 中执行，按 `V.task.steps.findIndex(s => !s.done(V.S))` 取当前步，全部完成取最后一步。不要另存 `V.demoStep` 计数器，避免动作一次完成多步时批注与真实步骤错位。`annStepIndex()` 必须对无 `V.task`、无 `steps`、越界安全返回，`syncAnnUi()` 在 `syncDemoUi()` 与 `updateAll()` 末尾都要调用；`startDemo` 重置 `annOpen=true, annTab='step'`，`stopDemo`/`close` 隐藏。
- **演示条进度口径与批注卡统一**：`syncDemoUi()` 的进度文本用配方步骤数 `annStepIndex()+1 / V.task.steps.length`，不要再用演示计划的“操作数”。典型坑：`bio-prep-pigment` 配方 8 步而立录计划有 9 个非 wait 操作（多一次记录/落位），曾出现演示条写「第 1 / 9 步」、批注卡写「第 1 / 8 步」的不一致；改为步骤口径后统一，完成态仍写「完成 · N 步」。`state().demo.step` 与 `state().ann.step` 同源。
- **批注卡布局与 toast 避让**：`.lbw.focus .lbw-ann` 默认 `right:92px; top:164px; width:330px; max-height:calc(100% - 244px)`；`.pane-obj` 打开时 `right:348px`（让开物件抽屉）；≤1180px 收窄到 `right:88px; top:176px; width:300px; max-height:calc(100% - 256px)`，`pane-obj` 用 `right:342px !important`，≤900px 且物件抽屉打开时隐藏。长现象 toast 原本居中会盖住批注卡头部，`.lbw.focus.demo-on.ann-on .lbw-toast` 改为 `left:14px; right:436px; width:auto; max-width:none; text-align:left`（≤1180px `right:400px`），`#lbw` 在批注可见时挂 `ann-on` 类；改动后必须真机断言卡与演示条/视角面板/工具轨/底部工具条/toast 五组矩形重叠全为 0，并目视复核截图。
- **真机冒烟要真的触发 toast**：`round43-annotation-smoke.mjs` 在点演示前先真实执行一次动作（`select('b_cl2') → act('b_cl2','to-t1')`）让 `.lbw-toast.on` 出现，否则对隐藏/空 toast 的重叠断言是假绿；再断言 `toastOn===true && annOn===true` 与 overlap.toast===0。随后覆盖：未演示隐藏 → 演示出现毛玻璃卡（alpha 0.68、blur）→ 五栏与本步文字对应 → 推进后批注切换 → 总览 → 切回本步 → 「批注：开/关」收起/展开 → 退出隐藏 → 生物 `bio-prep-pigment` 总览 → 物理 `phy-optics-double` 总览 → 最终无残留。当前 14/14、jsErrors 0。
- **内容核对方法**：用工作区 `recipes-dump.json`（或 `dump-recipes.cjs`）对照每步 `steps[i].text` 与批注 `notice`，重点抓“配方写在水浴中、批注写成取出”这类操作方向错误；本轮已抓并修正 `chem-bench-rate` 第 3 步（2 号试管保持在 60℃ 水浴中加酸，不拿出水浴）。化学批注优先引用高考规范表述（卤素置换、CCl₄ 萃取、钝化、盐类水解、银镜/砖红、电解产物检验），生物/物理按教材规范术语与公式（纸层析四条色素带、CaCO₃/SiO₂ 作用、双缝 `Δy=Lλ/d`、马吕斯 `I=I₀cos²θ`、迈克尔逊 `N=2Δd/λ`、光电效应 `E=hc/λ`）。
- **复用到物理/生物台面**：批注层按 `subject` 分科，UI 是通用的；新增学科/工位只需补数据并保证 `recipe.steps.length` 同步，不必复制一套卡片代码。物理/生物后续新增配方时同样先录制演示计划、再写批注、再跑 round43 同口径冒烟。
- **本轮计数与回归**：`bench-test.cjs` **ANNOTATIONS 45/288/化学28·生物9·物理8/0 失败**；其余仍 **71 模型/1257 items/0 bad · MODEL_DETAIL 40/0 · ANIM 64/0 · UNIT-RD 0 · SCREENS 0 · ENV 36/0 · RECIPES 45 · SOLVE 45/45 · CATALOG 29/35/45/10/0**。真机：`round43-annotation-smoke` 14/14、`round42-demo-view-smoke` 21/21、`round41-focus-smoke` 14/14、`round40-halogen-smoke` 11/11，jsErrors 均 0。全真：`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-generated.mjs` 17 项 FAIL 0、`check-bases.mjs` PASS、`check-lab-data-bridge.cjs` 33/33、`check-lab-contract.mjs` PASS。
- **改动清单**：新增 `bench/bench-annotations.js`、`tools/round43-annotation-smoke.mjs`、回执与 `验收证据/round43-annotation/`（PNG 本地保留）；改 `bench-work.js`、`bench-work.css`、`bench-test.cjs`、`全真实验室.html`、`bench/README.md`、本 Skill。未改任何 `models/*.js` / `recipes/*.js` / `experiments-data.js` / 演示页；未出包、未部署。
- **验收命令**：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `ANNOTATIONS {"recipes":45,"steps":288,"subjects":{"化学":28,"生物":9,"物理":8},"fails":[],"count":0}`）；`node 学业工作台/盘点/项目体系/回执/P-316/tools/round43-annotation-smoke.mjs`（真实 Edge 14/14、jsErrors 0）；回归 `round42-demo-view-smoke.mjs`、`round41-focus-smoke.mjs`、`round40-halogen-smoke.mjs`；全真 `fulllab-3d-test.cjs`、`check-fulllab-3d.cjs`、`check-generated.mjs`、`check-bases.mjs`（在 `学业工作台/应用` 目录）、`check-lab-data-bridge.cjs`、`check-lab-contract.mjs`。

## 二十八、演示交互保护、障碍感知避让与窄视口几何（第四十四轮）

- **演示是观看态，拖动/缩放/预设视角都不能退出**：`onDown` 在 `V.demo` 时命中物件置 null，拖动只旋转视角；`dblclick` 演示中仅复位视角；`stopDemo` 与 `startDemo` 用 `V.demoPrev` 快照恢复用户 `{sel,pane,yaw,pitch,zoom,viewName,viewLabel}` 与 `lastReaction`。`startDemo` 若已在演示中要保留原 `demoPrev`（重播不清用户快照）；`redoTask` 在演示中只调用 `startDemo(V.demo.taskId)` 重播，绝不清用户状态。测试要预置“左视 + 物件抽屉 + 已选中某物件 + 完成第 1 步”，再验证退出后逐项恢复。
- **演示中的用户操作守卫要成体系**：`doAction / recordResult / tidyBench / 标签点击 / home` 一律 `warn` 并 return（不写用户记录本、不改台面）；`notebook / help / refs` 打开前 `pauseDemoForOverlay()` 自动暂停；`syncDemoTools()` 统一改底部主按钮为「↺ 重播演示」、抽屉重做按钮为「重播标准流程演示」、禁用 `tidy` 与 `record` 并写 title。演示期间 `toast()` 对非 `warn` 消息只更新底部「最近操作」不弹窗，避免现象长 toast 几乎常驻挡住试剂瓶；`warn` 保留用于守卫与失败提示，也让 `round43` 能真实触发 toast 断言避让。
- **障碍感知标注放置（可复用到所有悬停标签/现象浮签）**：`positionLabels()` 以前只避让已放置标签，完全不知道浮动 UI。现由 `uiObstacles(wr)` 采集可见障碍的 wrap 坐标（`.lbw-top / #lbwCam / #lbwDemo / #lbwAnn / #lbwFRail / #lbwFTools / .lbw-hint / #lbwToast.on / #lbwInset / #lbwFSteps / .lbw-left / .lbw-right`，外扩 2px，跳过 `display:none` 与未激活 toast）；`placeFree()` 在所有障碍四边与视口边界构成候选网格上按「重叠面积×50＋位移×0.02」评分选优，选中/悬浮标签和现象浮签依次避让障碍与已放置标签，并限制在 `[4,W-w-4]` 与底部工具条上方。投影越界时同时移除 `.on/.sel/.tgt`，否则无头审计会抓到 `x=0,y=0` 的隐藏 `.on` 热点。
- **窄视口几何的三个根因**：① `.lbw-ftools` 绝对定位 `left:50%` + `width:auto` 使可用宽度只有右半屏，860px 下按钮换行增高压住底部提示——改 `width:max-content; flex-wrap:nowrap; max-width:calc(100% - 24px)` 并在 ≤700px 缩小字号/间距；② 批注卡 `max-height` 未扣底部提示条高度——聚焦用 `calc(100% - 314px)`、≤1180px 用 `calc(100% - 320px)`；③ ≤1180px 演示条右对齐后 `width:min(430px,100%-330px)` 在 720px 宽会叠到视角面板——≤900px 改 `left:334px; right:82px; width:auto`。`.pane-obj` 打开时批注卡左移，toast 右边界要跟着改成 1280 `right:686px`、≤1180 `right:650px`；≤900 卡片隐藏时 toast 恢复 `left:14px; right:14px`。改任何一条都要在 1280×760 / 1024×700 / 860×640 三档实拍+几何断言，别只看 1280。
- **物件抽屉滚动与结论卡**：`setPane` 必须先把 `V.pane=next; syncFocusUi()`（让抽屉从 `display:none` 变为可见）再设 `.lbw-right.scrollTop=0`，在 display:none 时设 scrollTop 无效；`renderResult` 只在 `!V.focus && !V.demo` 的常显右栏自动 `scrollIntoView` 结论卡，沉浸态/演示中禁止把用户从「选中物件」拽到底部。用 `state`/DOM 断言 `rightScroll===0` 防回归。
- **测试适配而非放宽**：行为变更后 `round43-annotation-smoke.mjs` 原来“演示前制造 toast 并要求演示中仍 `toastOn`”的断言必须改写为“开始演示清旧 toast（`toastOn===false`）+ 演示中调 `LabBenchWork.record()` 触发真实 warn toast”，不能删除 toast 避让覆盖；`bench-test.cjs` 增 `ROUND44` 段做静态 token 与 `onDown` 不含 `stopDemo` 的守卫，并放宽 `setPane` 的正则匹配（`syncFocusUi` 在 `scrollTop` 之前）。`round44-ux-smoke.mjs` 20 项覆盖演示保护、暂停、退出恢复、双击、三档响应式、三档 paneObj+toast、四视角完成态；真机检查几何时过滤器要加 `offsetParent!==null`，避免把隐藏元素算成 `0,0` 标签。**共享工作区**只提交本轮路径，旧冒烟自动改写的其他 round JSON 不代提交。
- **本轮计数与回归**：`bench-test.cjs` **ROUND44 0 失败**，模型/配方/批注计数不变：**71 模型 / 1257 items / 0 bad · MODEL_DETAIL 40/0 · ANIM 64/0 · UNIT-RD 0 · SCREENS 0 · ENV 36/0 · RECIPES 45 · ANNOTATIONS 45/288/0 · SOLVE 45/45 · NEG 0 · CATALOG 29/35/45/10/0**；真机 `round44-ux-smoke` 20/20、`round43` 15/15、`round42` 21/21、`round41` 14/14、`round40` 11/11，jsErrors 均 0；全真 `fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-generated.mjs` 17 项 FAIL 0、`check-bases.mjs` PASS、`check-lab-data-bridge.cjs` 33/33、`check-lab-contract.mjs` PASS。
- **改动清单**：改 `bench-work.js`、`bench-work.css`、`bench-test.cjs`、`tools/round43-annotation-smoke.mjs`；新增 `tools/round44-ux-smoke.mjs`、`验收证据/round44-ux/round44-smoke.json`（PNG 本地保留）、本回执与本节；更新 `验收证据/round43-annotation/round43-smoke.json` 与 `bench/README.md`。未改 `models/*.js`、`recipes/*.js`、`bench-annotations.js`、`bench-demo-plans.js`、`experiments-data.js`、演示页与目录卡。
- **验收命令**：`node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（期望 `ROUND44 {"fails":[],"count":0}`）；`node 学业工作台/盘点/项目体系/回执/P-316/tools/round44-ux-smoke.mjs`（真实 Edge 20/20、jsErrors 0）；回归 `round43-annotation-smoke.mjs`（15/15）、`round42-demo-view-smoke.mjs`、`round41-focus-smoke.mjs`、`round40-halogen-smoke.mjs`；全真六项闸门同第二十七节。

## 二十九、3D 空间防错与性能守卫（第四十五轮，配套 Skill：`sz-lab3d-space-guard`）

- **为什么单列**：本轮问题不是学科内容，而是纯 3D 渲染管线/相机/标签/帧循环的通病。已另立草案 `回执/P-316/skills/sz-lab3d-space-guard/SKILL.md`（穿模、悬空、遮挡、标签压 HUD、俯仰取舍、卡顿的检查单与命令）；本节只记本轮结论与对内容深化的约束。
- **自由俯仰判定（成本 > 收益）**：行走 R/F 与纵向拖动改 pitch 造成视角错位、标签压 HUD、工位取景冲突与晕动；已删除 `PITCH_RATE`、KeyR/KeyF 与拖动 dy 改 pitch。等效替代＝固定 `EYE_PITCH=-0.05` 平视 + 工位 `openStation` 自动取景 pitch + `G` 俯瞰 + `teleport(x,z,ang,pitch)` 仅测试/审计用。以后新增内容/交互不得自行恢复自由俯仰。
- **三处根因与修法**：① `core.render` 画家排序改「面最远顶点深度 dmax」，大墙斜侧不再盖住近处废液桶；② `vessels.addStore` 瓶底由 `T+h+0.017` 改 `h+0.017`（层板绝对高 0.5/1.0/1.5，顶面 = h+0.015），墙面/试剂库/壁挂柜瓶组补 `lod:1/2`；③ `fp` 的 `nearTarget` 用工位 AABB 前表面 `front+0.24` 做题面距离，再按 `WD.inside(...,0.16)` 与房间内域最多 40 次回退，关闭近景统一 `beginNearBack()` 复用当前相机平滑拉回；标签加 `hudObstacles()` DOM rect→canvas 障碍，`drawLabels` 障碍/安全区都触发换位或剔除，`readLabels` 与 `tagLabels` 行走态只显示 4.6m 内（超 9m 的工位在 `render()` 里主动隐藏残留），`font/measureText` 缓存。
- **性能包**：`core 1.1.0` 逐顶点标量投影（无分配 `lightFace/specular/css`）、`lodMax` 默认 2 并按 4.2m/7.5m 裁、同色合批 `fill()`、去逐面 `stroke()`；`fp 1.4.0` DPR 上限 1、24ms 帧节拍（≈41fps）、`adapt()` 每 45 帧自动降/升分辨率、读数 DOM 只随内容重写；`world.setVisual` 风挡 `d._sashSh`、温度计 `d._thermoH` 同值不重建网格。保留地坪 165 片与 soft 光斑径向渐变（既有测试约束）。
- **实测（无头 Edge + `--disable-gpu`，属软件光栅下限）**：`audit-3d` spawn bench 35.6–38ms→约 18–21ms（自适应 scale 0.88–1.0），faces 4486–5197→3815–3856，store 仰视 14.42→3.76–4.24ms；`audit-perf` rAF 20.7→29.9–30（draw cap），frameMs 12.3→约 10.7–13.3，profile program 51.4%→37%、core.render 23.6%→21.6%、GC 2.2%→1.3%。真机仍需用户/同学在有 GPU 的浏览器复核一次。
- **测试**：`fulllab-3d-test.cjs` 新增第 23 段 5 项（试剂库瓶底三行 0.517/1.017/1.517、dmax 遮挡顺序、标签障碍剔除、无 R/F 俯仰静态断言、setVisual 同值复用）→ **64/64 ALL PASS**；`check-fulllab-3d.cjs` 64/64；`check-generated.mjs` 17 项 FAIL 0；新增真机 `tools/round45-space-perf-smoke.mjs` → **8/8、jsErrors 0、19/19 站近景相机在房内且在工位碰撞盒外**。证据：`验收证据/round45-space-perf/round45-smoke.json` 与 10 张 PNG（本地保留）。
- **版本**：`core 1.1.0`、`fp 1.4.0`、`world 1.7.0`（刻意不升，历史 round21/22 脚本断言 1.6.0/1.7.0）、`vessels 1.0.0`。
- **改动清单**：改 `fulllab-3d-core.js`、`fulllab-3d-fp.js`、`fulllab-3d-vessels.js`、`fulllab-3d-world.js`、`fulllab-3d-test.cjs`、`3d/docs/README.md`；新增 `回执/P-316/tools/round45-space-perf-smoke.mjs`、`回执/P-316/skills/sz-lab3d-space-guard/SKILL.md`、`验收证据/round45-space-perf/`。未出包、未部署、未改内容数据/配方。
- **验收命令**：`node 学业工作台/应用/zones/lab/3d/fulllab-3d-test.cjs`（ALL PASS · 64 项）；`node 学业工作台/盘点/项目体系/回执/P-316/tools/round45-space-perf-smoke.mjs`（checks 8 / fail [] / jsErrors 0）；回归 `check-fulllab-3d.cjs`、`check-generated.mjs`。
