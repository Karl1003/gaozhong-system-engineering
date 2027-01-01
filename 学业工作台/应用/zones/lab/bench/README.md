# 台面操作模式（LabBenchWork）· 第十三—二十八轮

> 位置：`学业工作台/应用/zones/lab/bench/`。全真实验室纯 3D 页进入工位后，由 `full-lab-fp-stations.js` 委托给本目录接管；旧「右侧表单 + 标签页 + 下拉选试剂」面板已不再用于实验操作。

## 一、结构

| 路径 | 作用 |
| --- | --- |
| `bench-models.js` | 物件模型注册表 `LabBenchModels`：`add(id, name, desc, hit, build, anchor)` / `get` / `ids` / `count` / `it` / `rgb` |
| `bench-geom.js` | 第十九轮新增几何辅助 `LabBenchGeom`：`lathe(profile, n, opt)` 多点旋转成瓶身/瓶肩/瓶盖/胶头、`torus`、`ring`、`faceNormal`，供玻璃器皿建模复用 |
| `references/lab-references.json` | 真实实验资料库（权威数据，v1.2.0）：`meta` / 11 个实验解析（现象要点、判据、真实数据表、步骤、易错、来源、媒体）/ 11 类器皿与器材规格（细口瓶、滴瓶、洗瓶、容量瓶、试管/烧杯、烧杯、酒精灯、试管架、玻璃棒、显微镜、灵敏电流计）与建模数据提示 / 30 张本地参考图 / 43 条实验视频链接 / 8 条可试听声音（WAV）/ 来源表 |
| `references/build-references.cjs` | 资料库生成与校验脚本：校验实验字段非空、图片/视频/音效文件存在（WAV 头与时长核对）、生成浏览器可读的 `lab-references.js`（`window.LabBenchReferences`）；改 JSON 后必须重跑 |
| `references/lab-references.js` | 由脚本生成的资料库脚本，全真页在 `bench-work.js` 之前加载 |
| `references/assets/*.jpg` `assets/sounds/*.wav` | 30 张本地真实参考图（滴瓶/试剂瓶、平衡/原电池/弹簧/双缝/质壁分离/临时装片/容量瓶实拍等，均带来源 URL）+ 8 条本地程序合成 WAV 音效（`synth-sounds.cjs` 可重复生成，22.05 kHz 单声道，非现场录音） |
| `models/*.js`（56 个） | 每个物件一个独立文件、一个 `build(data, t, place)`，返回 3D items；本地原点在台面中心，Y 向上、底部 y=0；改模型只改一个文件，可按 `model` id 在任意实验台配方中复用；第二十三轮新增 `funnel.js`（铁架台铁圈+漏斗+滤纸+泥沙滤渣）与 `evaporating-dish.js`（瓷蒸发皿+滤液/蒸汽/白色精盐）；第二十七轮新增 `carbon-rod.js`（石墨电极：红/黑导线夹、阳极气泡、阴极铜层渐进生长）与 `test-paper.js`（表面皿上的湿润淀粉碘化钾试纸，随 Cl₂ 检验变蓝） |
| `recipes/chem-electrolysis.js` | 第二十七轮新增「电解氯化铜溶液（电解原理）」：烧杯 + CuCl₂ 溶液 + 两根石墨电极 + 6 V 直流电源 + 淀粉碘化钾试纸，5 步（倒液 → 插入阳极/阴极 → 接通电源 → 试纸检验阳极气体 → 记入记录本）；阴极析出红色铜、阳极气泡、溶液蓝绿渐浅、试纸变蓝；NaCl 误倒拦截、未通电先检验拦截、试纸碰到阴极拦截、烧杯有电极时禁止换液/清洗 |
| `recipes/chem-complex.js` | 第二十八轮新增「简单配合物的形成（Cu²⁺ 与 NH₃ · Fe³⁺ 与 SCN⁻）」：四孔试管架 + ①—④号试管 + CuSO₄/NaOH/FeCl₃/KSCN/乙醇 5 瓶 + 浓氨水滴瓶，7 步；②号 CuSO₄→蓝色 Cu(OH)₂↓→浓氨水溶解得深蓝色 [Cu(NH₃)₄]²⁺→继续加浓氨水至过量→乙醇析出深蓝色晶体 [Cu(NH₃)₄]SO₄·H₂O；④号 FeCl₃→KSCN 血红色 Fe(SCN)₃ 溶液（不是沉淀）；试剂滴错管、未生成沉淀先加氨水、未过量先加乙醇、对照管滴 KSCN 等均拦截 |
| `bench-env.js` | 分站环境 `LabBenchEnv`（v1.1.0）：`build(sub, station)` 返回 `{ items, bg, lights, fog }`；12 个工位 × 3 学科 = 36 组场景，含通风柜、超净台、光学暗室、电学洞洞板、力学挂杆、热学窗光、近代物理暗室与各科通用实验室墙面（窗/百叶窗/瓷砖墙/搁板/海报/挂钟/台柜）；挂墙搁板（玻璃器皿 / 容量瓶 / 标本）已换成 `3d/fulllab-3d-vessels.js` 的真实瓶罐（9 个真瓶 / 5 容量瓶+2 瓶+洗瓶 / 4 标本盒+4 标本瓶），带挡杆、立柱与前沿标签条 |
| `recipes/recipe-kit.js` | 配方工具包 `LabBenchRecipes`：物件创建 `mk / obj / byModel / home / near`、倾倒 `pourBeaker`、试剂与数据查询、幂次与化学式格式化、反应匹配 |
| `recipes/chem.js` / `bio.js` / `phy.js` | 基础台面实验配方（化学 8 / 生物 6 / 物理 7），每个配方声明 `setup / steps / actions / act / drop / readouts / result / tick / inset / tag`；与下列专项文件合计 33 个 |
| `recipes/chem-more.js` | 「配制一定物质的量浓度的 NaCl 溶液」（容量瓶、电子天平、称量纸、洗瓶、胶头滴管，13 步） |
| `recipes/chem-equil.js` | 第十五轮新增「浓度对化学平衡的影响（Fe³⁺–SCN⁻）」：3 支试管 + 三孔试管架 + FeCl₃/KSCN/NaOH，颜色与沉淀状态联动，4 步 |
| `recipes/bio-more.js` | 「观察植物细胞的质壁分离与复原」（0.3 g/mL 蔗糖溶液、清水滴管、吸水纸、显微镜，9 步，带 40× 目镜视野重绘与 `insetLabel`） |
| `recipes/phy-more.js` | 第十五轮新增「探究弹簧弹力与形变量的关系」：弹簧悬挂架带刻度尺与指针，逐挂 0–4 个 50 g 钩码，F=mg、Δx、k=24.5 N/m，4 步 |
| `recipes/chem-titration.js` | 第十七轮新增「酸碱中和滴定（0.1000 mol/L NaOH 滴定盐酸）」：滴定台 + 碱式滴定管 + 锥形瓶 + 酚酞，6 步（放锥形瓶 → 检查润洗 → 装液排气调零 → 滴酚酞 → 逐滴/缓慢/半滴至浅粉红终点 20.04 mL → 记录），c(HCl)=0.1002 mol/L、相对误差 +0.2%；跳步/未加指示剂/未到 20 mL 点半滴均有拦截 |
| `recipes/bio-prep-catalase.js` | 第十七轮新增「比较过氧化氢在不同条件下的分解」：四孔试管架 4 支 H₂O₂ 试管 + 90℃ 恒温水浴锅 + FeCl₃ 与肝脏研磨液滴瓶，5 步（2 号入水浴 → 1 号常温对照 → 3 号加 FeCl₃ → 4 号加肝脏研磨液 → 记录），气泡速率 4号＞3号＞2号＞1号，说明酶的高效性 |
| `recipes/chem-iron.js` | 第二十二轮新增「铁及其化合物的性质（Fe³⁺ / Fe²⁺ 转化与检验）」：四孔试管架 + 4 支试管 + FeCl₃/FeSO₄/KSCN/NaOH/氯水 5 瓶，9 步（FeCl₃→①②；FeSO₄→③④；KSCN→①血红色；NaOH→②红褐色 Fe(OH)₃↓；NaOH→③白色 Fe(OH)₂↓；③振荡两次白色→灰绿→红褐；KSCN→④无明显现象；氯水→④被氧化后血红色；记入记录本），拖放与按钮双通道，错误试剂/顺序拦截并给教学提示 |
| `recipes/chem-rate.js` | 第十八轮新增「探究温度、浓度对化学反应速率的影响（Na₂S₂O₃ 与稀硫酸）」：三孔试管架 3 支试管 + 60℃ 恒温水浴锅（空载，放入 2 号后只显示 1 支）+ 稀硫酸滴瓶 + 秒表，5 步（2 号入 60℃ 水浴预热 → 1 号 25℃ 加酸 8.0 s 浑浊 → 向水浴锅上松手给 2 号加酸 2.5 s 浑浊 → 3 号 0.05 mol/L 加酸 16.0 s 浑浊 → 比较归纳），未预热先给 2 号加酸、跳步加酸均拦截；结论：升温、增大浓度都加快反应速率 |
| `recipes/chem-salt.js` | 第二十三轮新增「粗盐中难溶性杂质的去除（溶解 · 过滤 · 蒸发结晶）」：表面皿粗盐样品 + 烧杯 + 蒸馏水洗瓶 + 玻璃棒 + 过滤装置（铁架台铁圈、漏斗、滤纸）+ 承接烧杯 + 三脚架石棉网 + 蒸发皿 + 酒精灯，9 步（取粗盐 → 加蒸馏水 → 玻璃棒搅拌溶解 → 沿玻璃棒过滤 → 滤液倒入蒸发皿 → 蒸发皿放三脚架 → 酒精灯加热并搅拌 → 出现较多固体时停止加热余热蒸干 → 记入记录本）；未溶解先过滤、未放三脚架先加热等错误顺序均拦截并给教学提示，现象浮签含“泥沙留在滤纸”“滤液澄清”“大量水蒸气”“白色精盐” |
| `recipes/bio-prep-pigment.js` | 第十八轮新增「绿叶中色素的提取和分离」：研钵（带研杵与菠菜叶）+ 无水乙醇滴瓶 + CaCO₃/SiO₂ 广口粉末瓶（第十九轮由滴瓶改为 `wide+powder` 广口瓶、用药匙取粉）+ 玻璃棒 + 层析液烧杯 + 层析滤纸条，8 步（依次加三种试剂 → 充分研磨得深绿色提取液 → 玻璃棒蘸取滤液 → 在滤纸条铅笔细线上画 2–3 次滤液细线 → 把滤纸条放入层析液烧杯 → 观察 4 条色素带：胡萝卜素橙黄/叶黄素黄/叶绿素a蓝绿最宽/叶绿素b黄绿 → 记录）；未研磨、未蘸取、未画线、未层析均拦截 |
| `bench-notebook.js` | 实验记录本数据层 `LabBenchNotebook`（v1.1.0）：本机 `localStorage` 键 `sz-labbench-notebook-v1`，上限 120 页；`add / get / list / updateNote / remove / clear / count / markdown(entries?) / csv(entries?) / download`，记录字段含目的、步骤完成态、现象、读数、结论、自动操作时间线 `ops[{time,text,tone}]`（含被拦截的失败操作）与可编辑「我的记录」；Markdown 含「### 操作记录」，CSV 增加「操作记录」列；导出可传当前筛选后的页集合 |
| `bench-notebook-view.js` | 实验记录本视图 `LabBenchNotebookView`（v1.2.0）：纸质本子双页样式（左目录 P.01… + 学科筛选胶囊「全部/化学/生物/物理」 + 关键字搜索框 `#lbwNbSearch`（匹配标题/目的/学科/工位/日期/现象/读数/标签/操作记录/结论/我的记录）；右纸页：日期、学科工位、已记录印章、目的、「同一实验 · 历次记录」历史页互跳条、步骤打勾、操作记录时间线、现象与读数、结论、横线「我的记录」自动保存、删除本页二次确认、按当前筛选/搜索范围导出 Markdown/CSV（文件名带「-筛选」）、Esc 合上本子），移动端目录横排与筛选栏横滚 |
| `bench-work.js` | 台面操作控制器 `LabBenchWork`：PPE 门禁、实验卡切换、3D 台面（画布 + DOM 标签 + 拾取 + 拖放 + 视角）、按工位加载分站环境、拖动微抬与目标金圈 + 浮字动作提示、源容器倾倒倾斜姿态、拖错目标弹回原位、步骤栏（步骤徽章 + 进度点 + 步骤文字/提示 + 「最近操作」）、顶部「物件归位」「实验记录本 N」「真实资料库」、选中物件「放回原位」、右栏物件/读数（含现象行）/结论、现象浮签与成功操作脉冲光环、操作日志 `oplog`（去连续重复、上限 60 条，失败拖放也记入，随记录写入记录本）、滴定管滴落动画 `dripAt`、`dropVerb` 覆盖滴瓶→研钵/广口瓶用药匙→研钵/玻璃棒→研钵/玻璃棒→滤纸条/滤纸条→烧杯、记录本自动翻开新页、键盘拦截、测试钩子（`objData(uid)` 读取物件数据、`project/center(uid)` 取物件屏幕坐标、`openRefs/closeRefs` 控制资料库）；第十九轮新增资料库弹层（分类页签、跨分类搜索、当前实验自动定位、图片/视频/声音/器皿/数据表渲染，Esc 优先关闭）与全站光照调校（`LIGHTS` 主光/冷补光/顶光/侧光/前补光）；第二十三轮物件注释改为**默认全部隐藏**，仅当鼠标悬浮到该物件、选中该物件、拖动该物件或拖放到该物件上时显示，光标移出台面物件即隐藏 |
| `bench-work.css` | 浅色洁净实验室界面样式；桌面三栏 `262 / 1fr / 278`，≤980 单列（台面在前），≤640 移动端；含 `.lbw-drophint` 拖放浮字提示、`.lbw-hint-l` 进度点与 `.lbw-hint .last` 最近操作、`.lbw-phen-chip` 现象浮签、`.lbw-home` 放回原位、`.lbw-nb*` 纸质记录本；第二十三轮 `.lbw-tag` 默认 `display:none`，底板与边框全透明、无投影，仅保留文字白色描边，选中态用极淡青色半透明底和细描边，不再遮挡台面视野 |
| `bench-test.cjs` | Node 离线回归：56 模型 build 冒烟（1082 items / 0 bad）+ 8 组瓶型变体 + **ANIM 25 组过渡样本 × 6 时刻（无 NaN/alpha 越界）** + **SCREENS 仪器屏显断言（pH/天平/电源/水浴锅、滴定管 6 刻度、玻璃棒搅拌与滴定液滴）** + 资料库校验 + 36 环境 + 33 配方 + 33 通关 + 记录本 + 现象 + 目录底账 + 负例 |

## 二、怎么像做实验一样用

1. **进入**：3D 里准星对准工位按 E／点击，先过 PPE 门禁（缺防护可一键穿戴），进入台面操作模式；台面切换到该工位的专属环境（如通风柜有视窗与气流条、光学平台是暗室打孔台面）。
2. **拖放**：按住台面物件拖到另一件上松手——拖动中物件微抬、阴影放大减淡；目标物上方出现暖金色命中环并浮出动作提示（如「松手 · 倒入烧杯」「松手 · 装片到载物台」「松手 · 滴入试管」「松手 · 挂到弹簧下端」），试剂瓶/滴瓶/洗瓶/烧杯/试管/容量瓶等源容器在可倾倒动作下会向目标倾斜；松手即执行；拖错目标物件会弹回原位并提示原因；拖到空白处可重新摆放，选中后可点「放回原位」，顶部「物件归位」可一次整理台面。
3. **点选**：单击或刚拖起物件即选中，右栏显示它是什么、当前状态、现在能做什么；固定仪器（导轨、电源、开关、激光器、光源、目镜等）也能点选并调参数。
4. **操作反馈与现象**：底部步骤栏左侧是步骤徽章与进度点（已完成绿 / 当前金 / 未做灰），右侧是步骤文字、提示与「最近操作」一行；每次操作结果同时会留在「最近操作」直到切换实验或重做。台面会亮起紫色现象浮签（配方声明的专属现象 + 通用扫描 `gas/bubbles/precip/steam/boiling/glow/used` 自动生成如“产生气泡”“生成沉淀”），成功操作在目标物件上闪一圈绿色脉冲；右栏「读数与现象」同步列出当前现象与读数。步骤全部完成后出现「实验结论与记录」，右栏自动滚到结论卡。
5. **纸质实验记录本**：点顶部「实验记录本 N」随时翻看；点「记入记录本」会写入记录本并自动翻开新的一页（第 N 页）。本子左页是目录（按时间倒序，P.01 起）、「全部/化学/生物/物理」筛选与关键字搜索（筛选/搜索时保留全局页码，副标题显示「匹配 M 页」或「筛选 M 页」）；右页是纸页：日期/学科/工位/页码与「已记录」印章、实验目的、「同一实验 · 历次记录」历史页按钮（可直接跳看同实验的旧页）、步骤打勾、**自动记下的操作时间线（每条操作带 HH:MM:SS，警告/失败标红）**、现象与读数、实验结论，底部「我的记录」是横线纸可写反思与疑问并自动保存；本机持久保存，导出 Markdown（含「### 操作记录」）/ CSV（含「操作记录」列）只导出当前筛选/搜索到的页面（文件名带「-筛选」）、二次确认删除本页；按 Esc 或「合上本子」返回台面，不会误退出实验台。
6. **视角**：空白处拖动旋转、滚轮缩放、双击或「复位视角」还原；`Esc` 在本子关闭后离开实验台回到 3D 漫游（WASD 等漫游键在台面模式被拦截）。
7. **多实验卡**：一个工位多张实验卡可来回切换，每张卡在 `api.memory.labBench[工位:任务]` 中各自保存，互不覆盖；记录本保留每次记入的历史页，重做本实验不会删除旧页。

## 三、场景与视觉

- 分站环境随工位自动切换：化学 bench 浅冷灰墙+搁板，hood 后挡板气流槽+侧玻璃+前视窗+橙色气流条+暖光，instrument 瓷砖墙+百叶窗+容量瓶搁板；生物 prep 准备台，micro 暗室+遮光帘+暖光台垫，culture 超净台冷光不锈钢台面+HEPA 格栅+生物危害标识，wash 瓷砖墙不锈钢台面；物理 mech 强光+挂杆砝码，elec 洞洞板工具墙+绿色防静电台垫，optics 暗室打孔光学台+激光警示（暗场雾），thermal 暖色窗光，modern 百叶调暗+原子轨迹海报。
- 光照：每个环境自带一组灯光（环境光 + 暖/冷主补 + 点光），暗室降低光照并加雾；物件底部 soft 径向软阴影；拖动微抬；目标物件暖金呼吸环、选中物件冷青环。
- 默认 3/4 侧视角（`yaw = -π/2 + 0.36`、`pitch = -0.52`、`fov 38`）；物件注释标签默认全部隐藏，仅在鼠标悬浮到物件、选中、拖动或拖放到目标时显示；标签底色透明、无投影，不拦截指针；拾取按「射线命中 AABB 且投影中心离指针最近」。

## 四、56 个物件模型

化学/通用 33：`beaker, reagent-bottle, glass-rod, alcohol-lamp, tripod, round-flask, delivery-tube, weigh-paper, sample-dish, dropper-bottle, wash-bottle, balance, ph-meter, ph-electrode, electrode-strip, galvanometer, power-supply, water-bath, circuit-board, volumetricFlask, absorbPaper, testTube, testTubeRack, titrationStand, burette, erlenmeyerFlask, stopwatch, mortar, chromatographyStrip, funnel, evaporatingDish, carbonRod, testPaper`；生物 9：`slide-kit, microscope, petri-dish, inoculation-loop, pcr-machine, pcr-tube, electrophoresis, incubator, autoclave`；物理 14：`air-track, resistor-box, switch-box, meter-box, laser, optics-rail, optics-plate, mirror, screen, calorimeter, light-source, phototube, springStand, hookWeight`。

第十七轮新增/扩展：独立模型 `titration-stand.js`（铁架滴定台 + 白瓷板 + 滴定夹）、`burette.js`（50 mL 碱式滴定管：玻璃管/刻度/橡胶管+玻璃珠/尖嘴/液面随 `reading` 下降/气泡 `bubble`/滴落动画 `dripAt`）、`erlenmeyer-flask.js`（锥形瓶：透明锥体+细颈、液体颜色与液位、酚酞滴数）；`test-tube-rack.js` 支持 `data.holes=4` 四孔；第二十八轮改为镂空框架（前后横梁 + 孔间横档 + 蓝色孔圈 + 暗色孔位，三孔与四孔统一），避免实体顶板遮住试管液体；`water-bath.js` 支持 `running && bubbles` 时在试管位绘制上升气泡。

第十八轮新增/扩展：独立模型 `stopwatch.js`（倾斜表盘秒表：12 刻度、随 `data.seconds` 旋转的红色指针、两个按钮、侧面表冠与计时绿色 LED）、`mortar.js`（陶瓷研钵 + 研杵 + 菠菜叶，`data.grind` 研磨后出现深绿色提取液）、`chromatography-strip.js`（带夹座层析滤纸条：铅笔细线、`data.origin` 深绿色滤液细线、`data.developed` 四条色素带——胡萝卜素橙黄/叶黄素黄/叶绿素a蓝绿最宽/叶绿素b黄绿）；`test-tube.js` 支持 `data.turbid`（浅黄色浑浊覆盖层与硫颗粒点）、`glass-rod.js` 支持 `data.tipColor`（棒尖蘸取绿色滤液）、`water-bath.js` 支持 `noTubes / tubeCount`（空载不显示试管，放入后只显示实际数量；默认仍 2 支保持旧调用兼容）。

第十九轮新增/扩展：重写 `reagent-bottle.js`（细口瓶 16 段旋转瓶身、圆肩、厚底与内底玻璃环；`wide` 广口短颈大瓶口/宽盖玻璃塞；`powder` 显示粉末层、粉堆与颗粒；琥珀玻璃、塑料螺旋盖防滑筋、环绕纸标签/色带/三条字线/危险菱形标/高光条）、`dropper-bottle.js`（英式滴瓶旋转瓶身、磨口套环与磨砂带、贯穿瓶内细长滴管与膨大部、金棕色胶圈、红色胶头与高光、4 条刻度、纸标签）、`wash-bottle.js`（半透明 PE 瓶身、内置吸管、螺旋盖底环/顶盖/防滑筋、弯形出水管与出水嘴、`data.flow` 水滴、`alcohol` 橙盖橙标易燃标、刻度与标签）；`test-tube.js` 浑浊升级为渐进动画（`turbidAt/turbidDur`：浑浊层由淡到浓、9 颗硫颗粒旋转上浮后沉底、完成时底部硫沉淀）；全真页新增「真实资料库」入口与弹层；全站 `LIGHTS` 调整为主光 + 冷补光 + 顶光/侧光/前补光，让玻璃器皿高光与阴影更接近明亮实验室。其他配方（`chem-rate`、`chem-equil`、`chem-titration`、`bio-prep-catalase`、`bio.js`）的试剂瓶补齐 `glass/level/tagColor` 等瓶型数据。

第二十轮扩容与深化：资料库 v1.2.0 扩至 **11 实验 / 11 器皿 / 30 图 / 43 视频 / 8 可试听 WAV / 62 来源**（103 条），新增实验解析 `chem-equilibrium`、`chem-electro`、`chem-volflask`、`phy-spring`、`phy-double`、`bio-plasmolysis`、`bio-slide`；新增器皿 `beaker`、`alcohol-lamp`、`test-tube-rack`、`glass-rod`、`microscope`、`galvanometer`；新增 19 张本地真实参考图与 28 条视频线索；`sounds` 全部配 `assets/sounds/*.wav`（`synth-sounds.cjs` 合成滴液、倾倒、振荡、秒表、玻璃轻碰、通气、燃焰、通风 8 条）并在资料库「声音」页用 `<audio controls>` 离线试听。`REF_TASK_MAP` 扩到 11 个任务自动定位当前实验；选中物件右栏新增「▤ 查看『器皿名』真实器皿资料」直达器皿卡并聚焦。顶栏新增「🔊 音效 / 🔇 静音」按钮（记忆 `labBenchSfx`），`finish()` 按操作文本匹配 `滴液/倾倒/振荡/燃焰/玻璃轻碰/秒表` 触发操作音效，`state()` 增 `sfx/sfxLast/sfxCount`。`build-references.cjs` 增 WAV 头与时长、视频索引校验；`bench-test.cjs` 校验资料库 11/11/30/43/8 与 8 个 WAV。

第二十一轮瓶罐真实化：新增共享瓶罐模型库 `../3d/fulllab-3d-vessels.js`（v1.0.0，UMD，`FullLab3DVessels`；8 种瓶型：细口瓶 / 广口瓶 / 培养基瓶 / 塑料试剂瓶 / 滴瓶 / 洗瓶 / 容量瓶 / 标本瓶；尺寸依据 JY/T 0452—2011、GB/T 11414—2007、GB/T 12806—2011；三档细节 full / mid / lite；旋转成型瓶身、圆肩收颈、磨口塞/螺旋盖、环绕标签与色标、液体/粉末内容物）。`bench-env.js` 顶栏挂 `FullLab3DVessels`，`addShelf` 三类搁板改用真瓶成排陈列并保留防滑挡杆、立柱、前沿标签条与 accent 色条；`bench-test.cjs` 注入 `global.FullLab3DVessels`，15 项环境断言与 36 场景全部通过。

新增物件：在 `models/` 写 `LabBenchModels.add(id, 名称, 说明, [宽,高,深], build, anchor?)`，并在 `全真实验室.html` 的 bench 脚本区按序加一行 `<script>`；配方里用 `K.mk(S, { uid, model: id, label, x, z, data })` 摆放。

## 五、33 个实验任务

- **化学 16**：`chem-bench-mix`、`chem-hood-mix`、`chem-bench-electro`、`chem-bench-plating`、`chem-bench-waterbath`、`chem-hood-ester`、`chem-instrument-ph`、`chem-instrument-balance`、`chem-instrument-volflask`、`chem-bench-electrolysis`、`chem-bench-equilibrium`、`chem-bench-titration`、`chem-bench-rate`、`chem-bench-iron`、`chem-bench-complex`、`chem-bench-salt`
- **生物 9**：`bio-prep-slide`、`bio-prep-pcr`、`bio-prep-gel`、`bio-micro`、`bio-micro-plasmolysis`、`bio-culture`、`bio-wash-autoclave`、`bio-prep-catalase`、`bio-prep-pigment`
- **物理 8**：`phy-mech`、`phy-mech-spring`、`phy-elec`、`phy-optics-double`、`phy-optics-malus`、`phy-optics-michelson`、`phy-thermal`、`phy-modern`

## 六、验收命令

- `node 学业工作台/应用/zones/lab/bench/references/build-references.cjs`（改资料库 JSON 后重建 `lab-references.js`，输出 `REFERENCES {"experiments":11,"vessels":11,"images":30,"videos":43,"sounds":8,"audioFiles":8}`；如需重新生成 8 条 WAV 先跑 `node references/synth-sounds.cjs`）
- `node 学业工作台/应用/zones/lab/bench/bench-test.cjs`（应输出 MODELS 56 模型/1082 items/0 bad、MODEL_DETAIL 8 变体/0 失败、ANIM 25 样本/0 失败、SCREENS fails []、REFERENCES 0 失败、NOTEBOOK fails []、PHENOMENON fails []、ENV 36 场景 0 失败、RECIPES 33、SOLVE 33/33、CATALOG 103 卡/21 映射/33 配方/0 失败、NEG 无失败）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round28-chem-smoke.mjs`（第二十八轮真实 Edge 冒烟 14/14、jsError 0：简单配合物的形成 HX-LAB-17 全流程、Cu(OH)₂ 蓝色沉淀→浓氨水溶解深蓝→过量氨水→乙醇析出深蓝色晶体、FeCl₃+KSCN 血红色、记录本结论；7 张实拍在 `验收证据/round28-chem/`）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round27-chem-smoke.mjs`（第二十七轮真实 Edge 冒烟 15/15、jsError 0：电解氯化铜溶液 HX-LAB-15 全流程、阴极铜层/阳极气泡/试纸变蓝/记录本结论、水浴锅待机 `25.0℃ / 设定 37℃ 待机` 与运行 `37.0℃ / 设定 37℃ 恒温`；7 张实拍在 `验收证据/round27-chem/`）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round25-chem-smoke.mjs`（第二十五轮真实 Edge 冒烟 23/23、jsError 0：pH 计 `--→4.00→1.00` 滚动、天平 `0.00→2.35 g` 与 `OK` 状态、直流电源 `2.50 V / 0.18 A` 渐升、玻璃棒落位搅拌、滴定管 6 个刻度与逐滴 6 滴/慢滴 5 滴/半滴悬挂靠壁、锥形瓶按钮落位；13 张实拍在 `验收证据/round25-chem/`）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round24-chem-smoke.mjs`（第二十四轮真实 Edge 冒烟 16/16、jsError 0：粗盐提纯与化学平衡的渐进展、余热淡出、颜色/沉淀/旋纹过渡字段断言；14 张实拍在 `验收证据/round24-chem/`）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round23-chem-smoke.mjs`（第二十三轮真实 Edge 冒烟 15/15、jsError 0：54 模型/31 配方加载、粗盐提纯 9 步全流程、注释默认隐藏/悬浮显示/透明底、过滤装置与蒸发皿状态、记录本；10 张实拍在 `验收证据/round23-chem/`）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round22-chem-smoke.mjs`（第二十二轮真实 Edge 冒烟 12/12、jsError 0；10 张实拍在 `验收证据/round22-chem/`）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round21-vessels-smoke.mjs`（第二十一轮真实 Edge 冒烟 6/6、jsError 0：模块/版本/8 瓶型、三科世界合法与面数预算、36 组台面环境与化学实验台真瓶货架、台面模式打开、首帧性能 <40ms；6 张实拍在 `验收证据/round21-vessels/`）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round20-bench-smoke.mjs`（第二十轮真实 Edge 冒烟 13/13、jsError 0；13 张实拍在 `验收证据/round20-bench/`：平衡初始与完成、平衡/原电池/弹簧/双缝/质壁分离/临时装片/容量瓶资料库、8 条可试听声音页、物件资料直达、搜索盐桥、390 宽移动端声音页）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round19-bench-smoke.mjs`（第十九轮真实 Edge 冒烟 13/13、jsError 0；计数已同步第二十轮资料库；12 张实拍在 `验收证据/round19-bench/`）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round18-bench-smoke.mjs`（第十八轮真实 Edge 冒烟 30/30、jsError 0；9 张实拍在 `验收证据/round18-bench/`：反应速率初始/2号水浴预热/完成结论、速率记录本页、色素提取初始/层析完成四条色素带、色素记录本页、390 宽移动端搜索与历次记录互跳）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round17-bench-smoke.mjs`（第十七轮冒烟 21/21、jsError 0；8 张实拍在 `验收证据/round17-bench/`）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round16-bench-smoke.mjs`（第十六轮冒烟 20/20、jsError 0；9 张实拍在 `验收证据/round16-bench/`）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round15-bench-smoke.mjs`（第十五轮冒烟 19/19）
- `node 学业工作台/盘点/项目体系/回执/P-316/tools/round14-bench-smoke.mjs`（第十四轮冒烟 18/18）
- `node 学业工作台/应用/zones/lab/3d/fulllab-3d-test.cjs`；`node 学业工作台/应用/scripts/check-fulllab-3d.cjs`；`node 学业工作台/应用/scripts/check-lab-data-bridge.cjs`

## 七、边界

- 全真实验室只能真 3D；2.5D 自由台面只在演示实验室。
- 台面模式只读写 3D 记录（`api.record`）与本机实验记录本（`localStorage` 键 `sz-labbench-notebook-v1`，含自动操作时间线），不改切片、不写回切片参数、不出包、不部署。
- 旧 `full-lab-fp-stations.js` 面板保留为回退；bench 接管时不再显示旧表单面板。

第二十二轮化学单科极致化：新增共享化学器材模块 `../3d/fulllab-3d-chem.js`（v1.0.0，UMD，`FullLab3DChem`；7 类旋转成型器皿 + 台面套件 91 件 + 通风柜套件，标准依据 GB/T 28211—2011、GB/T 24464—2009、GB/T 21298—2007、QB/T 1457—2006），3D 化学中央台与通风柜的旧占位方块几何换成真实器皿；新增配方 `recipes/chem-iron.js`「铁及其化合物的性质（Fe³⁺ / Fe²⁺ 转化与检验）」；`test-tube.js` 沉淀层改为静态圆柱沉淀层 + 3 颗粒，③号试管白色→灰绿→红褐沉淀更清楚；`bench-work.css` `.lbw-read b` 增加 `min-width:0 / flex:1 1 auto / overflow-wrap:anywhere`，关键离子方程式在右栏自动换行不再被截断。验证：`bench-test.cjs` **52 模型/1006 items/0 bad · ENV 36 场景 0 失败 · RECIPES 30 · SOLVE 30/30 · NEG 无失败**；`round22-chem-smoke.mjs` 真实 Edge **12/12 · jsError 0**（10 张实拍在 `验收证据/round22-chem/`）。

第二十三轮注释悬浮化与粗盐提纯：`bench-work.js` 增加 `hover` 状态，`onMove` 仅在指针位于画布上时按 `pickAt` 更新悬停物件并即时重排标签；`positionLabels` 只对“悬浮 / 选中 / 拖动中 / 拖放目标”的物件显示 `.lbw-tag`，其余默认隐藏；现象浮签仍独立显示。`bench-work.css` `.lbw-tag` 改为透明底、无投影、透明边框，文字加白色描边保证在深色台面和浅色背景上都可读；选中态只保留极淡青色半透明底与细边。新增独立模型 `models/funnel.js`（铁架台底座/立杆/铁圈/夹持臂 + 旋转成型玻璃漏斗 + 紧贴滤纸 + 滤渣颗粒，`data.residue/wet/dripping`）与 `models/evaporating-dish.js`（瓷蒸发皿旋转成型 + 滤液层 + 加热气泡/水蒸气 + 白色精盐晶体，`data.solution/heating/steam/solid/lift`）；新增配方 `recipes/chem-salt.js`（「粗盐中难溶性杂质的去除（溶解 · 过滤 · 蒸发结晶）」9 步，支持拖放与按钮双通道，错误顺序拦截，滤纸留泥沙/滤液澄清/水蒸气/精盐现象与记录本结论）。验证：`bench-test.cjs` **54 模型/1014 items/0 bad · ENV 36 场景 0 失败 · RECIPES 31 · SOLVE 31/31 · NEG 无失败**；`round23-chem-smoke.mjs` 真实 Edge **15/15 · jsError 0**（10 张实拍在 `验收证据/round23-chem/`）；`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 31/31。

第二十四轮化学现象渐进过渡：`bench-models.js` 增 `M.sec/clamp01/ease/out/prog/ramp/mix/fade`，`recipe-kit.js` 增 `K.nowSec/fx/tween/tint/lvl/grow/clearTw` 并改造 `pourBeaker`；时钟统一 `Date.now()/1000` 消除 `% 100000` 每 100 秒回绕导致过渡卡起始帧的 bug。15 个模型接入渐进：烧杯（液位/液色/浑浊/油层/暖色/旋纹/沉淀/气泡/烟雾/粉末）、试管（液位/液色/沉淀色与下落/气体/浑浊/旋纹）、锥形瓶（羽流/旋纹）、圆底烧瓶（分段液柱/沸腾/余热蒸汽）、水浴锅（管液色渐变/温度条/气泡）、蒸发皿（滤液渐显/晶体逐颗/余热蒸汽淡出，并修复 t 未声明错误）、漏斗（滤纸润湿/滤渣显色/水珠）、电极片（镀层增厚/阳极溶解/红铜沉积/蚀点）、灵敏电流计（阻尼指针）、酒精灯（焰心闪烁）、称量纸（粉堆渐大/落粉）、容量瓶（瓶底液球修正/混合底环/旋纹）、滴瓶（管内滴落）、样品皿（取样变矮）、洗瓶（动态水流）；化学 14 个配方（chem、chem-more、chem-equil、chem-titration、chem-rate、chem-iron、chem-salt 及经 pourBeaker/stir 自动受益的 mix）全部改为过渡字段驱动，字段终值保持兼容，`autoPhenomena` 增烟雾/浑浊/微热/油层/镀层/滤渣/固体标签；`needsAnim` 支持 `fxUntil` 与所有 `*At/*Dur` 扫描。`bench-test.cjs` 增 ANIM 18 组×6 时刻压力测试；`round24-chem-smoke.mjs` 真实 Edge 16/16、jsError 0（14 张实拍在 `验收证据/round24-chem/`），round23 回归 15/15。验证：`bench-test.cjs` **54 模型/1042 items/0 bad · ANIM 18/0 · ENV 36 场景 0 失败 · RECIPES 31 · SOLVE 31/31 · NEG 无失败**；`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 32/32。

第二十五轮仪器屏显、搅拌与滴定细节：`bench-models.js` 增 `M.screen(id, fn)`，`bench-work.js` 的 `drawScreens` 在 3D 场景上做屏幕投影绘制，新增**最小字号 7.2px 保底**（小仪器远处不再被跳过）与 `halo` 白描边、**选中/悬浮仪器右上角显示「实时屏显」放大镜**（≤3 行屏显自动出现，6 刻度滴定管不触发）；滴定管新增 6 个玻璃刻度数字（50/40/30/20/10/0，白描边），滴液改为先胀大再加速下落并带短液尾，`dripMode='half'` 时半滴在尖嘴悬挂—胀大—滑向瓶壁淡出，`fast/slow` 按 `dripCount` 连发（最多 8 滴）；`models/glass-rod.js` 重写为绕尖端旋转 ±0.016 m 圆周摆动搅拌（`stirAt/stirDur`）；pH 计、天平、直流电源接入滚动屏显（电源两行 `2.50 V / 0.18 A`，屏幕尺寸与字色对比度加强）；`recipe-kit.js` 增 `K.display(d,val,dur)`、`K.stirRod(S, rod, beaker, dur)`，化学 pH/天平/电镀/混合/粗盐/滴定配方接入，并为锥形瓶新增 `place` 按钮动作（与拖放双通道）。`bench-test.cjs` 增 ANIM 4 样本（共 22 组）与 SCREENS 段；`round25-chem-smoke.mjs` 真实 Edge 23/23、jsError 0（13 张实拍在 `验收证据/round25-chem/`）。验证：`bench-test.cjs` **54 模型/1043 items/0 bad · ANIM 22/0 · SCREENS 无失败 · ENV 36 场景 0 失败 · RECIPES 31 · SOLVE 31/31 · NEG 无失败**；`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 32/32。
第二十六轮唯一底账与 3D 分层互通：`zones/lab/experiments-data.js` 追加共享通道 `channels`（演示 2D/2.5D、全真 3D）与 `bench3d` 映射——103 张目录卡中 19 张挂接全真台面（21 个配方，exact / variant / partial / related 四类关系），10 个通用/仪器/拓展配方登记在 `bench3d.extensions`，31 个配方全部有归属。目录卡保留原有 `visual` 给演示侧，新增 `bench3d` 给全真侧，同一张卡两种呈现、不再两套清单。新增 `bench/bench-catalog.js`（`LabBenchCatalog` v1.0.0：`info/cardsOf/label/relationLabel/stats`）；`全真实验室.html` 载入 `experiments-data.js` 与 `bench-catalog.js`；`bench-work.js` 右侧实验便签显示目录卡号/卡名/关系/差异说明，拓展配方显示「拓展实验·目录暂无对应卡」；记录本（`bench-notebook.js` / `bench-notebook-view.js`）保存并导出目录卡字段（Markdown 行、CSV「目录卡」列、纸页显示）。验证：`bench-test.cjs` 新增 CATALOG 段（103 卡 / mappedCards 19 / 卡内配方 21 / 全部 31 配方归属 / 31 extensions 10 / 映射抽检 / 页面脚本加载），NOTEBOOK 增目录卡断言；`round26-catalog-smoke.mjs` 真实 Edge 8/8、jsError 0（实拍 1 张在 `验收证据/round26-catalog/`）；`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33。边界：本次只在目录里追加只读/附加字段，未改演示页、未改演示侧 `visual` 与卡片正文；`HX-LAB-11` 的滴定方向差异已写入 note 待目录侧裁定。

第二十七轮电解氯化铜与仪器屏显：新增试剂 `cucl2`（0.5 mol/L 蓝绿色）与 `RCOL.tealBlue`；新增独立模型 `models/carbon-rod.js`（石墨电极：红/黑导线夹与导线、阳极气泡、阴极铜层按 `coatedAt/coatedDur` 渐进生长）与 `models/test-paper.js`（表面皿上的湿润淀粉碘化钾试纸，`wet` 后 `blue` 随 Cl₂ 检验由淡黄渐变为深蓝）；`models/water-bath.js` 前面板重做为深色 LCD 面板、两枚按键、旋钮与指示灯，接入 `M.screen('waterBath')` 双行数字屏（待机 `25.0℃ / 设定 37℃ 待机`，运行 `37.0℃ / 设定 37℃ 恒温`）；新增配方 `recipes/chem-electrolysis.js`「电解氯化铜溶液（电解原理）」5 步，支持拖放与按钮双通道，阴极析铜、阳极气泡、溶液蓝绿渐浅、试纸变蓝，NaCl 误倒/未通电先检验/试纸碰阴极/带电极换液清洗均拦截；`bench-work.js` 现象浮签改挂在物件下方并向下避让，不再遮挡烧杯与电极本体；目录唯一底账将 `HX-LAB-15` 以 `exact` 挂接 `chem-bench-electrolysis`（mappedCards 20、卡内配方 22、全部 32 配方）。验证：`bench-test.cjs` **56 模型/1077 items/0 bad · ANIM 24/0 · SCREENS 无失败 · ENV 36 场景 0 失败 · RECIPES 32 · SOLVE 32/32 · CATALOG 20 映射/32 配方/0 失败 · NEG 无失败**；`round27-chem-smoke.mjs` 真实 Edge **15/15 · jsError 0**（7 张实拍在 `验收证据/round27-chem/`）；`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.js` 59/59、`check-lab-data-bridge.cjs` 33/33。

第二十八轮简单配合物的形成与试管架透光改造：新增试剂 `nh3h2o`（浓氨水，约 25%，腐蚀/刺激、强挥发性，waste base）；`models/test-tube.js` 沉淀层支持 `dissolveAt/dissolveDur` 渐溶（与 `precipAt` 叠加），用于 Cu(OH)₂ 在浓氨水中逐渐溶解、再加乙醇重新析出深蓝色晶体；重做 `models/test-tube-rack.js` 为**镂空框架**（前后横梁 + 孔间横档 + 每孔蓝色定位圈 + 底部暗色孔位），解决默认斜视角下实体顶板遮挡第 3、4 支试管液体、血红色 Fe(SCN)₃ 看不见的问题，全部用试管架的实验同步受益；新增配方 `recipes/chem-complex.js`「简单配合物的形成（Cu²⁺ 与 NH₃ · Fe³⁺ 与 SCN⁻）」7 步（CuSO₄ 对照 → Cu(OH)₂ 蓝色沉淀 → 浓氨水溶解深蓝 → FeCl₃ 对照 → KSCN 血红色 → 过量氨水稳定 → 乙醇析出深蓝色晶体 → 记录），支持拖放/按钮双通道与错误试剂/顺序拦截；`experiments-data.js` 清理遗留旧映射块（原 51–75 行重复无 MARK 块），`catalog-links-apply.mjs` 改为按 `window.LAB_EXTERNAL` 之后的首个映射 IIFE 截断重写，保证唯一 MARK 块；`HX-LAB-17` 以 `exact` 挂接 `chem-bench-complex`（第 4 步“改变试剂用量比较颜色与稳定性”由过量氨水+乙醇析晶覆盖，note 已注明）。验证：`bench-test.cjs` **56 模型/1082 items/0 bad · ANIM 25/0 · SCREENS 无失败 · ENV 36 场景 0 失败 · RECIPES 33 · SOLVE 33/33 · CATALOG 21 映射/23 卡内配方/33 配方/0 失败 · NEG 无失败**；`round28-chem-smoke.mjs` 真实 Edge **14/14 · jsError 0**（7 张实拍在 `验收证据/round28-chem/`，缺省视角下 4 支试管蓝/深蓝/黄/血红全部可见）；`fulllab-3d-test.cjs` 59/59、`check-fulllab-3d.cjs` 59/59、`check-lab-data-bridge.cjs` 33/33。