# 台面操作模式（LabBenchWork）· 第十三轮

> 位置：`学业工作台/应用/zones/lab/bench/`。全真实验室纯 3D 页进入工位后，由 `full-lab-fp-stations.js` 委托给本目录接管；旧「右侧表单 + 标签页 + 下拉选试剂」面板已不再用于实验操作。

## 一、结构

| 路径 | 作用 |
| --- | --- |
| `bench-models.js` | 物件模型注册表 `LabBenchModels`：`add(id, name, desc, hit, build, anchor)` / `get` / `ids` / `count` / `it` / `rgb` |
| `models/*.js`（40 个） | 每个物件一个独立文件、一个 `build(data, t, place)`，返回 3D items；本地原点在台面中心，Y 向上、底部 y=0；改模型只改一个文件，可按 `model` id 在任意实验台配方中复用 |
| `recipes/recipe-kit.js` | 配方工具包 `LabBenchRecipes`：物件创建 `mk/obj/byModel/home/near`、倾倒 `pourBeaker`、试剂与数据查询、幂次与化学式格式化、反应匹配 |
| `recipes/chem.js` / `bio.js` / `phy.js` | 21 个台面实验配方（化学 8 / 生物 6 / 物理 7），每个配方声明 `setup / steps / actions / act / drop / readouts / result / tick / inset / tag` |
| `bench-work.js` | 台面操作控制器 `LabBenchWork`：PPE 门禁、实验卡切换、3D 台面（画布 + DOM 标签 + 拾取 + 拖放 + 视角）、右栏物件/读数/结论、记录本、键盘拦截、测试钩子 |
| `bench-work.css` | 浅色洁净实验室界面样式；桌面三栏 `262 / 1fr / 278`，≤980 单列（台面在前），≤640 移动端 |
| `bench-test.cjs` | Node 离线回归：40 模型 build 冒烟 + 21 配方初始化 + 21 配方自动通关 + 5 个负例 |

## 二、怎么像做实验一样用

1. **进入**：3D 里准星对准工位按 E／点击，先过 PPE 门禁（缺防护可一键穿戴），进入台面操作模式。
2. **拖放**：按住台面物件拖到另一件上松手——试剂瓶→烧杯即倾倒、玻璃棒→烧杯即搅拌、装片→显微镜即装片、电极→烧杯即插入；也可在右栏点动作按钮（同一步的两种做法）。
3. **点选**：单击台面物件即可选中，右栏显示它是什么、当前状态、现在能做什么；固定仪器（导轨、电源、开关、激光器、目镜等）也能点选并调参数。
4. **读数与结论**：右栏「读数与现象」实时刷新；步骤全部完成后出现「实验结论与记录」，点「记入记录本」写入 3D 实验记录（`api.record`），3D 工位标记为已完成。
5. **视角**：空白处拖动旋转、滚轮缩放、双击或「复位视角」还原；`Esc` 离开实验台回到 3D 漫游（WASD 等漫游键在台面模式被拦截）。
6. **多实验卡**：一个工位多张实验卡可来回切换，每张卡在 `api.memory.labBench[工位:任务]` 中各自保存，互不覆盖。

## 三、场景与视觉

- 自建环境 `envItems`：地面、墙面、中央窗（窗框/窗棂/暖色窗光）、墙砖带、挂墙搁板 + 16 件玻璃器皿、挂钟、安全海报、实验台深色台面（前缘厚边 + 柜体 3 抽屉 + 柜门 + 把手 + 两组插座）。
- 光照：环境光 + 暖主光 + 冷补光 + 两盏点光；物件底部 soft 径向软阴影；目标物件暖金呼吸环、选中物件冷青环。
- 默认 3/4 侧视角（`yaw = -π/2 + 0.36`、`pitch = -0.52`、`fov 38`），前后排瓶不互相遮挡；标签自动避让（不重叠、不越界）且不拦截指针。
- 物件拾取按「射线命中 AABB 且投影中心离指针最近」选择，前后排重叠时也能拖到瞄准的那一个。

## 四、40 个物件模型

化学/通用：`beaker, reagent-bottle, glass-rod, alcohol-lamp, tripod, round-flask, delivery-tube, weigh-paper, sample-dish, dropper-bottle, wash-bottle, balance, ph-meter, ph-electrode, electrode-strip, galvanometer, power-supply, water-bath, circuit-board`；生物：`slide-kit, microscope, petri-dish, inoculation-loop, pcr-machine, pcr-tube, electrophoresis, incubator, autoclave`；物理：`air-track, resistor-box, switch-box, meter-box, laser, optics-rail, optics-plate, mirror, screen, calorimeter, light-source, phototube`。

新增物件：在 `models/` 写 `LabBenchModels.add(id, 名称, 说明, [宽,高,深], build, anchor?)`，并在 `全真实验室.html` 的 bench 脚本区按序加一行 `<script>`；配方里用 `K.mk(S, { uid, model: id, label, x, z, data })` 摆放。

## 五、21 个实验任务

- **化学 8**：`chem-bench-mix`、`chem-hood-mix`、`chem-bench-electro`、`chem-bench-plating`、`chem-bench-waterbath`、`chem-hood-ester`、`chem-instrument-ph`、`chem-instrument-balance`
- **生物 6**：`bio-prep-slide`、`bio-prep-pcr`、`bio-prep-gel`、`bio-micro`、`bio-culture`、`bio-wash-autoclave`
- **物理 7**：`phy-mech`、`phy-elec`、`phy-optics-double`、`phy-optics-malus`、`phy-optics-michelson`、`phy-thermal`、`phy-modern`

## 六、验收命令

- `node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（应输出 MODELS 40/734/0、RECIPES 21、SOLVE 21/21、NEG 无失败）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round13-bench-smoke.mjs`（真实 Edge 冒烟 21/21、jsError 0；实拍在 `验收证据/round13-bench/`）
- `node 学业工作台/应用/zones/lab/3d/fulllab-3d-test.cjs`；`node 学业工作台/应用/scripts/check-fulllab-3d.cjs`；`node 学业工作台/应用/scripts/check-lab-data-bridge.cjs`

## 七、边界

- 全真实验室只能真 3D；2.5D 自由台面只在演示实验室。
- 台面模式只读写 3D 记录（`api.record`），不改切片、不写回切片参数、不出包、不部署。
- 旧 `full-lab-fp-stations.js` 面板保留为回退；bench 接管时不再显示旧表单面板。
