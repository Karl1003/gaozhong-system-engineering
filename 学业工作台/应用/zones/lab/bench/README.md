# 台面操作模式（LabBenchWork）· 第十三—十五轮

> 位置：`学业工作台/应用/zones/lab/bench/`。全真实验室纯 3D 页进入工位后，由 `full-lab-fp-stations.js` 委托给本目录接管；旧「右侧表单 + 标签页 + 下拉选试剂」面板已不再用于实验操作。

## 一、结构

| 路径 | 作用 |
| --- | --- |
| `bench-models.js` | 物件模型注册表 `LabBenchModels`：`add(id, name, desc, hit, build, anchor)` / `get` / `ids` / `count` / `it` / `rgb` |
| `models/*.js`（46 个） | 每个物件一个独立文件、一个 `build(data, t, place)`，返回 3D items；本地原点在台面中心，Y 向上、底部 y=0；改模型只改一个文件，可按 `model` id 在任意实验台配方中复用 |
| `bench-env.js` | 分站环境 `LabBenchEnv`（v1.0.0）：`build(sub, station)` 返回 `{ items, bg, lights, fog }`；12 个工位 × 3 学科 = 36 组场景，含通风柜、超净台、光学暗室、电学洞洞板、力学挂杆、热学窗光、近代物理暗室与各科通用实验室墙面（窗/百叶窗/瓷砖墙/搁板/海报/挂钟/台柜） |
| `recipes/recipe-kit.js` | 配方工具包 `LabBenchRecipes`：物件创建 `mk / obj / byModel / home / near`、倾倒 `pourBeaker`、试剂与数据查询、幂次与化学式格式化、反应匹配 |
| `recipes/chem.js` / `bio.js` / `phy.js` | 21 个台面实验配方（化学 8 / 生物 6 / 物理 7），每个配方声明 `setup / steps / actions / act / drop / readouts / result / tick / inset / tag` |
| `recipes/chem-more.js` | 「配制一定物质的量浓度的 NaCl 溶液」（容量瓶、电子天平、称量纸、洗瓶、胶头滴管，13 步） |
| `recipes/chem-equil.js` | 第十五轮新增「浓度对化学平衡的影响（Fe³⁺–SCN⁻）」：3 支试管 + 三孔试管架 + FeCl₃/KSCN/NaOH，颜色与沉淀状态联动，4 步 |
| `recipes/bio-more.js` | 「观察植物细胞的质壁分离与复原」（0.3 g/mL 蔗糖溶液、清水滴管、吸水纸、显微镜，9 步，带 40× 目镜视野重绘与 `insetLabel`） |
| `recipes/phy-more.js` | 第十五轮新增「探究弹簧弹力与形变量的关系」：弹簧悬挂架带刻度尺与指针，逐挂 0–4 个 50 g 钩码，F=mg、Δx、k=24.5 N/m，4 步 |
| `bench-work.js` | 台面操作控制器 `LabBenchWork`：PPE 门禁、实验卡切换、3D 台面（画布 + DOM 标签 + 拾取 + 拖放 + 视角）、按工位加载分站环境、拖动微抬与目标金圈 + 浮字动作提示、源容器倾倒倾斜姿态、拖错目标弹回原位、步骤栏「最近操作」持久提示、顶部「物件归位」、选中物件「放回原位」、右栏物件/读数/结论、记录本、键盘拦截、测试钩子 |
| `bench-work.css` | 浅色洁净实验室界面样式；桌面三栏 `262 / 1fr / 278`，≤980 单列（台面在前），≤640 移动端；含 `.lbw-drophint` 拖放浮字提示、`.lbw-hint .last` 最近操作、`.lbw-home` 放回原位样式 |
| `bench-test.cjs` | Node 离线回归：46 模型 build 冒烟 + 36 组环境场景 + 25 配方初始化 + 25 配方自动通关 + 负例（含容量瓶/质壁分离/平衡滴错试管/弹簧未记原长与超限拦截） |

## 二、怎么像做实验一样用

1. **进入**：3D 里准星对准工位按 E／点击，先过 PPE 门禁（缺防护可一键穿戴），进入台面操作模式；台面切换到该工位的专属环境（如通风柜有视窗与气流条、光学平台是暗室打孔台面）。
2. **拖放**：按住台面物件拖到另一件上松手——拖动中物件微抬、阴影放大减淡；目标物上方出现暖金色命中环并浮出动作提示（如「松手 · 倒入烧杯」「松手 · 装片到载物台」「松手 · 滴入试管」「松手 · 挂到弹簧下端」），试剂瓶/滴瓶/洗瓶/烧杯/试管/容量瓶等源容器在可倾倒动作下会向目标倾斜；松手即执行；拖错目标物件会弹回原位并提示原因；拖到空白处可重新摆放，选中后可点「放回原位」，顶部「物件归位」可一次整理台面。
3. **点选**：单击或刚拖起物件即选中，右栏显示它是什么、当前状态、现在能做什么；固定仪器（导轨、电源、开关、激光器、光源、目镜等）也能点选并调参数。
4. **操作反馈**：底部步骤栏在步骤提示下方保留「最近操作」一行（最近一次操作/拦截原因，切换实验或重做时清空）；右栏「读数与现象」实时刷新；步骤全部完成后出现「实验结论与记录」，点「记入记录本」写入 3D 实验记录（`api.record`），3D 工位标记为已完成。
5. **视角**：空白处拖动旋转、滚轮缩放、双击或「复位视角」还原；`Esc` 离开实验台回到 3D 漫游（WASD 等漫游键在台面模式被拦截）。
6. **多实验卡**：一个工位多张实验卡可来回切换，每张卡在 `api.memory.labBench[工位:任务]` 中各自保存，互不覆盖。

## 三、场景与视觉

- 分站环境随工位自动切换：化学 bench 浅冷灰墙+搁板，hood 后挡板气流槽+侧玻璃+前视窗+橙色气流条+暖光，instrument 瓷砖墙+百叶窗+容量瓶搁板；生物 prep 准备台，micro 暗室+遮光帘+暖光台垫，culture 超净台冷光不锈钢台面+HEPA 格栅+生物危害标识，wash 瓷砖墙不锈钢台面；物理 mech 强光+挂杆砝码，elec 洞洞板工具墙+绿色防静电台垫，optics 暗室打孔光学台+激光警示（暗场雾），thermal 暖色窗光，modern 百叶调暗+原子轨迹海报。
- 光照：每个环境自带一组灯光（环境光 + 暖/冷主补 + 点光），暗室降低光照并加雾；物件底部 soft 径向软阴影；拖动微抬；目标物件暖金呼吸环、选中物件冷青环。
- 默认 3/4 侧视角（`yaw = -π/2 + 0.36`、`pitch = -0.52`、`fov 38`）；标签自动避让且不拦截指针；拾取按「射线命中 AABB 且投影中心离指针最近」。

## 四、46 个物件模型

化学/通用 23：`beaker, reagent-bottle, glass-rod, alcohol-lamp, tripod, round-flask, delivery-tube, weigh-paper, sample-dish, dropper-bottle, wash-bottle, balance, ph-meter, ph-electrode, electrode-strip, galvanometer, power-supply, water-bath, circuit-board, volumetricFlask, absorbPaper, testTube, testTubeRack`；生物 9：`slide-kit, microscope, petri-dish, inoculation-loop, pcr-machine, pcr-tube, electrophoresis, incubator, autoclave`；物理 14：`air-track, resistor-box, switch-box, meter-box, laser, optics-rail, optics-plate, mirror, screen, calorimeter, light-source, phototube, springStand, hookWeight`。

新增物件：在 `models/` 写 `LabBenchModels.add(id, 名称, 说明, [宽,高,深], build, anchor?)`，并在 `全真实验室.html` 的 bench 脚本区按序加一行 `<script>`；配方里用 `K.mk(S, { uid, model: id, label, x, z, data })` 摆放。

## 五、25 个实验任务

- **化学 10**：`chem-bench-mix`、`chem-hood-mix`、`chem-bench-electro`、`chem-bench-plating`、`chem-bench-waterbath`、`chem-hood-ester`、`chem-instrument-ph`、`chem-instrument-balance`、`chem-instrument-volflask`、`chem-bench-equilibrium`
- **生物 7**：`bio-prep-slide`、`bio-prep-pcr`、`bio-prep-gel`、`bio-micro`、`bio-micro-plasmolysis`、`bio-culture`、`bio-wash-autoclave`
- **物理 8**：`phy-mech`、`phy-mech-spring`、`phy-elec`、`phy-optics-double`、`phy-optics-malus`、`phy-optics-michelson`、`phy-thermal`、`phy-modern`

## 六、验收命令

- `node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（应输出 MODELS 46/833/0、ENV 36 场景 0 失败、RECIPES 25、SOLVE 25/25、NEG 无失败）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round15-bench-smoke.mjs`（真实 Edge 冒烟 19/19、jsError 0；10 张实拍在 `验收证据/round15-bench/`）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round14-bench-smoke.mjs`（第十四轮冒烟 18/18）
- `node 学业工作台/应用/zones/lab/3d/fulllab-3d-test.cjs`；`node 学业工作台/应用/scripts/check-fulllab-3d.cjs`；`node 学业工作台/应用/scripts/check-lab-data-bridge.cjs`

## 七、边界

- 全真实验室只能真 3D；2.5D 自由台面只在演示实验室。
- 台面模式只读写 3D 记录（`api.record`），不改切片、不写回切片参数、不出包、不部署。
- 旧 `full-lab-fp-stations.js` 面板保留为回退；bench 接管时不再显示旧表单面板。
