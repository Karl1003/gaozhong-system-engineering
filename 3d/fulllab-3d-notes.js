/* fulllab-3d-notes.js — 全真实验室 3D 内核 · 实验便签与设备批注（数据化，P-316 · 工作包 A）
 * 作用：每个工位一张「便签」：做什么 / 怎么用；每台设备一条「批注」：怎么操作 / 读数怎么看。渲染层与面板只消费本数据。
 * 结构：stations[<kind>]（可用 <subject>:<kind> 覆盖，如 phy:safety）；devices 的 id 与 fulllab-3d-world.js 的设备建模一一对应。
 */
(function (root) {
  'use strict';
  var stations = {
    ppe: {
      title: '入口防护站', what: '进入实验区前穿戴并检查个人防护装备（PPE），这是实验安全的第一道防线。', how: ['面对穿衣镜，核对护目镜是否贴合、实验服袖口是否收紧', '依次点击或按 C 一键穿戴护目镜、实验服、手套', '离开时按手套→护目镜→实验服顺序脱下，手套投入指定废物桶'],
      devices: [
        { id: 'mirror', name: '穿衣镜', howTo: '站在镜前 0.5 m，正面与侧面各看一次', readout: '无读数；目视检查装备贴合与无破损' },
        { id: 'goggles', name: '护目镜', howTo: '双手佩戴，镜框贴合眼眶；实验全程不摘', readout: '状态：已穿戴 / 未穿戴（HUD 与面板同步）' },
        { id: 'coat', name: '实验服', howTo: '袖口收紧、扣好前襟；长发束起', readout: '状态：已穿戴 / 未穿戴' },
        { id: 'gloves', name: '一次性手套', howTo: '选取合适号码，手腕处翻边；接触试剂前检查漏气', readout: '状态：已穿戴 / 未穿戴' }
      ]
    },
    bench: {
      title: '中央实验台', what: '常规试剂配制、混合与现象观察；挥发性、有毒气体反应请转通风橱。', how: ['在烧杯 A / B 中各选一种试剂（面板中选择）', '点击「混合」倒入锥形瓶：观察颜色、沉淀、气泡与温度变化', '读出混合液 pH，判断酸过量、碱过量或恰好中和', '把结论记入实验记录本'],
      devices: [
        { id: 'beakerA', name: '烧杯 A', howTo: '面板「试剂 A」选择；取用后放回原位', readout: '试剂名称与标签颜色' },
        { id: 'beakerB', name: '烧杯 B', howTo: '面板「试剂 B」选择；不得与 A 相同', readout: '试剂名称与标签颜色' },
        { id: 'flask', name: '锥形瓶（混合瓶）', howTo: '点击「混合」后 A、B 等体积倒入；瓶内液色 / 沉淀 / 气泡随计算结果变化', readout: '混合液 pH（按摩尔量净酸碱计算）、ΔT、总体积' },
        { id: 'rod', name: '玻璃棒', howTo: '混合后点击搅拌可加速显示沉淀', readout: '无读数' },
        { id: 'burner', name: '酒精灯', howTo: '本台仅作展示，禁止在敞口台加热挥发试剂', readout: '火焰高度（常量）' }
      ]
    },
    hood: {
      title: '通风橱', what: '处理挥发性、有毒或有刺激性气体的反应：排风把气体抽走，玻璃视窗把人与试剂隔开。', how: ['先开排风，把视窗开度调到 0.15—0.30 m（面风速 0.4—0.8 m/s）', '选择两种试剂并混合（如次氯酸钠 + 盐酸）', '读面风速与反应现象；操作时头不要伸进橱内', '实验后继续排风 2—5 min 再关'],
      devices: [
        { id: 'sash', name: '玻璃视窗', howTo: '面板滑块调节开度；身体始终在视窗之外', readout: '视窗开度（m）；面风速 = 排风量 ÷ (橱宽 × 开度)' },
        { id: 'fan', name: '排风开关', howTo: '面板「排风」切换', readout: '排风量 0.42 m³/s（开）/ 0（关）' },
        { id: 'gauge', name: '面风速表', howTo: '橱顶指示灯：绿=达标，黄=偏低，红=湍流或未开', readout: '面风速 m/s，目标 0.4—0.8 m/s' },
        { id: 'bottle', name: '试剂瓶', howTo: '面板选择试剂 A / B', readout: '混合液 pH 与反应现象' }
      ]
    },
    instrument: {
      title: '天平与仪器台', what: '精密称量固体、测量溶液 pH：仪器都要先调平 / 校准，再测量。', how: ['天平：检查水平泡 → 调平 → 放称量纸 → 去皮 → 放样品 → 等稳定再读数', 'pH 计：pH 4.00 缓冲液校准 → 蒸馏水冲洗并吸干电极 → 插入待测液 → 读数', '对比未校准时的示值偏差，理解校准的意义'],
      devices: [
        { id: 'balance', name: '电子天平（0.01 g）', howTo: '面板「调平」「去皮」「称量」；读数稳定指示由二阶欠阻尼模型决定', readout: '克（g）；末位在 ±0.005 g 内波动视为稳定' },
        { id: 'phmeter', name: 'pH 计', howTo: '「校准」后「冲洗」，再选择待测液测量', readout: 'pH 值；未校准时斜率 0.93、偏移 +0.20，示值偏低约 7%' },
        { id: 'buffer', name: 'pH 缓冲液瓶', howTo: '校准用 pH 4.00 标准液，用后盖紧', readout: '标准值 4.00（25 ℃）' },
        { id: 'bottle', name: '待测试剂瓶', howTo: '面板选择溶液', readout: '标签：名称与标称 pH' }
      ]
    },
    store: {
      title: '试剂与废液区', what: '分类存放试剂与收集危废：酸、碱、氧化剂、有机、含重金属废液分开，标签朝外。', how: ['阅读标签看板与各桶颜色', '完成废液分类判定：读出废液名称，选择对应桶', '错分会提示原因；全部答对记入记录本'],
      devices: [
        { id: 'shelf', name: '试剂柜', howTo: '只读展示：酸碱分层、氧化剂远离有机物', readout: '柜内标签分区' },
        { id: 'barrels', name: '废液桶组', howTo: '面板中选择废液应投入的桶', readout: '桶色：蓝=含重金属、灰=一般无机、棕=有机、黄=氧化性' },
        { id: 'label', name: '标签看板', howTo: '显示当前判定结果与原因', readout: '正确数 / 总题数' }
      ]
    },
    safety: {
      title: '安全应急区', what: '学习洗眼、喷淋、灭火与急救流程：先保护人，再处理试剂。', how: ['依次查看洗眼器、喷淋、灭火器与急救箱的批注', '在面板回答安全情景题（如浓硫酸溅到皮肤）', '记住口诀：大量清水 ≥15 min、脱去污染衣物、报告'],
      devices: [
        { id: 'eyewash', name: '洗眼器', howTo: '压下手柄，睁眼用流水冲洗 ≥15 min', readout: '无读数；冲洗时长由人计时' },
        { id: 'shower', name: '紧急喷淋', howTo: '拉下拉杆，全身冲洗；衣物边冲边脱', readout: '无读数' },
        { id: 'extinguisher', name: '灭火器', howTo: '拔销、对准火焰根部压把；电器火灾先断电', readout: '压力表指针在绿区为可用' },
        { id: 'aid', name: '急救箱', howTo: '含纱布、烫伤膏、剪刀；严重灼伤立即就医', readout: '无读数' }
      ]
    },
    prep: {
      title: '准备与制片台', what: '制作显微镜装片：滴液 → 取材 → 展平 → 盖盖玻片，顺序不能错。', how: ['选择样品与染色液', '按「滴液、取材、展平、盖盖玻片」顺序点击，错误会提示原因', '盖盖玻片时先让一侧接触液滴再缓缓放下，避免气泡', '把装片拿到显微镜站观察'],
      devices: [
        { id: 'slide', name: '载玻片与盖玻片', howTo: '面板顺序操作；破损玻片放锐器盒', readout: '完成步骤 0—4' },
        { id: 'dropper', name: '染色滴瓶', howTo: '选择碘液 / 亚甲基蓝 / 清水；滴管不触碰液面', readout: '染液名称与颜色' },
        { id: 'forceps', name: '镊子与解剖针', howTo: '取材、展平；用力要轻', readout: '无读数' },
        { id: 'lamp', name: '台灯', howTo: '侧光观察材料厚薄', readout: '亮度常量' }
      ]
    },
    micro: {
      title: '显微镜站', what: '低倍找像、移中、换高倍、细准焦；观察洋葱表皮、口腔上皮、酵母与黑藻叶片。', how: ['选择装片，先用 10× 物镜', '调节粗准焦螺旋直到清晰度 ≥84%，把物像移到视野中央', '换 40× 物镜，只用细准焦螺旋调焦', '读放大倍数、分辨率与视野，记录观察结果'],
      devices: [
        { id: 'scope', name: '显微镜', howTo: '面板滑块调焦与光量；高倍镜景深更浅', readout: '清晰度 %（高斯曲线）、阿贝分辨率 µm' },
        { id: 'slide', name: '载物台装片', howTo: '观察到的颜色随染色变化', readout: '样品名称' },
        { id: 'light', name: '光源与光圈', howTo: '面板滑块调光量，弱光下看不清结构', readout: '光量 %' },
        { id: 'turret', name: '物镜转换器', howTo: '面板切换 10× / 40×；换高倍前先低倍找像', readout: '放大倍数 100× / 400×' }
      ]
    },
    culture: {
      title: '无菌培养区', what: '在生物安全柜内按无菌操作接种与培养：口腔样品按 BSL-2 操作。', how: ['按「消毒台面 → 灼烧接种环 → 接种 → 倒置培养」顺序操作', '选择样品与培养基，培养皿倒置放入 37 ℃ 培养箱', '观察菌落数随时间按指数增长（20 min 翻倍）', '记录菌落形态'],
      devices: [
        { id: 'cabinet', name: '生物安全柜', howTo: '面板步骤操作；柜内保持气流稳定，手臂缓慢进出', readout: '气流状态常量' },
        { id: 'loop', name: '接种环', howTo: '灼烧至红热，冷却后再取菌', readout: '无读数' },
        { id: 'burner', name: '酒精灯', howTo: '在火焰旁接种，形成无菌区', readout: '火焰高度' },
        { id: 'plates', name: '培养皿', howTo: '面板选样品 / 培养基；菌落数随培养时间变化', readout: '菌落数 CFU、菌落颜色与形态' },
        { id: 'incubator', name: '培养箱', howTo: '37 ℃ 倒置培养', readout: '温度 37.0 ℃' }
      ]
    },
    wash: {
      title: '洗消与灭菌区', what: '玻璃器皿清洗消毒，培养物与废弃物先高压灭菌再处置。', how: ['把培养物与废弃物放入灭菌锅', '关盖升温：表压升至约 0.1 MPa（121 ℃）', '保温 15 min 后自然降压至零再开盖', '载玻片等锐器投入锐器盒'],
      devices: [
        { id: 'autoclave', name: '高压灭菌锅', howTo: '面板「升温」；温度按 0.9 ℃/s 上升至 121 ℃', readout: '温度 ℃、表压 kPa（安托因方程：121 ℃ 饱和蒸汽压约 206 kPa 绝压）' },
        { id: 'sink', name: '水槽', howTo: '洗涤剂清洗、自来水冲净、蒸馏水润洗', readout: '无读数' },
        { id: 'sharps', name: '锐器盒', howTo: '针头、破损玻片直接投入，不超 3/4', readout: '装载量' },
        { id: 'gauge', name: '压力表', howTo: '表压回零前不得开盖', readout: '表压 kPa' }
      ]
    },
    mech: {
      title: '力学实验台', what: '气垫导轨消摩擦，光电门测挡光时间，验证匀加速运动规律。', how: ['调平导轨后设置倾角与滑行距离', '点击「释放」，滑块做初速为零的匀加速运动', '由 a = g·sinθ、v = √(2as) 算出末速度与挡光时间 Δt = d/v', '改变倾角重复，比较 Δt'],
      devices: [
        { id: 'track', name: '气垫导轨', howTo: '面板滑块设倾角 θ；底端光电门测速', readout: '倾角（°）' },
        { id: 'cart', name: '滑块（挡光条 1 cm）', howTo: '「释放」后位置按 s = ½at² 运动，到底后循环', readout: '位移 s 与速度 v' },
        { id: 'gate', name: '光电门', howTo: '挡光条通过时计时', readout: '挡光时间 Δt（ms）' },
        { id: 'ruler', name: '刻度尺', howTo: '读滑行距离', readout: '距离 s（m）' }
      ]
    },
    elec: {
      title: '电学实验台', what: '连接电路、读取电压与电流，验证欧姆定律 I = U/R。', how: ['设置电源电压与定值电阻', '闭合开关，读电流表与电压表', '改变 U 或 R，比较 I 与 U/R 是否一致', '注意电流表量程 0.6 A'],
      devices: [
        { id: 'supply', name: '直流电源', howTo: '面板滑块调输出电压', readout: '电压 U（V）' },
        { id: 'ammeter', name: '电流表', howTo: '串联接入；指针按 0.6 A 量程偏转', readout: '指针角度 → 电流 A' },
        { id: 'voltmeter', name: '电压表', howTo: '并联接入；3 V 量程', readout: '指针角度 → 电压 V' },
        { id: 'resistor', name: '定值电阻', howTo: '面板滑块改变阻值', readout: 'R（Ω）' },
        { id: 'rheostat', name: '滑动变阻器', howTo: '滑片位置随阻值变化', readout: '接入阻值比例' },
        { id: 'switch', name: '开关', howTo: '面板「闭合 / 断开」；断开时读数为零', readout: '通 / 断' }
      ]
    },
    optics: {
      title: '光学实验台', what: '双缝干涉、迈克尔逊干涉、马吕斯定律与透镜成像；小功率激光严禁直视。', how: ['戴激光护目镜，选择实验模式', '双缝：调 λ、d、L，读条纹间距 Δy = λL/d；光屏条纹间距随之变化', '马吕斯：旋转检偏器，读 I/I₀ = cos²θ', '记录结果'],
      devices: [
        { id: 'laser', name: 'He-Ne 激光器', howTo: '面板开关；光束高度低于视线', readout: '波长 632.8 nm' },
        { id: 'slit', name: '双缝片', howTo: '面板改缝距 d（mm）', readout: 'd = 0.250 mm' },
        { id: 'screen', name: '光屏', howTo: '屏上条纹间距随 Δy 变化', readout: 'Δy（mm）' },
        { id: 'polar', name: '偏振片', howTo: '面板旋转检偏器角度', readout: 'I/I₀ = cos²θ' },
        { id: 'bench', name: '光具座', howTo: '器件沿导轨滑动', readout: '距离 L（m）' }
      ]
    },
    thermal: {
      title: '热学实验台', what: '量热器混合法测热平衡温度：热水放热 = 冷水与内筒吸热。', how: ['设置热水质量与温度、冷水质量与温度', '点击「混合」并缓慢搅拌', '读混合温度 T = (m₁c₁T₁ + m₂c₂T₂ + m筒c筒T₂) / Σmc', '观察温度随时间向室温回落（热损）'],
      devices: [
        { id: 'calorimeter', name: '量热器', howTo: '面板「混合」；内筒热容计入', readout: '混合温度 T（℃）' },
        { id: 'thermometer', name: '温度计', howTo: '液柱高度随温度变化', readout: '温度（℃）' },
        { id: 'heater', name: '加热器', howTo: '设定热水初温', readout: 'T₁（℃）' },
        { id: 'stirrer', name: '搅拌器', howTo: '缓慢搅拌使温度均匀', readout: '无读数' }
      ]
    },
    modern: {
      title: '近代物理实验台', what: '光电效应：光子能量 E = hc/λ，截止电压 Uc = (E − W)/e。', how: ['遮光调零，设置逸出功 W', '选择波长并打开光源，读光子能量与截止电压', '改变光强，观察饱和电流变化而 Uc 不变', 'λ 太长时光子能量低于 W，无光电子'],
      devices: [
        { id: 'source', name: '单色光源', howTo: '面板选波长 400—700 nm 与光强', readout: 'λ（nm）、光强 %' },
        { id: 'tube', name: '光电管', howTo: '光照阴极，发光颜色随波长变化', readout: '逸出功 W（eV）' },
        { id: 'voltmeter', name: '电压表', howTo: '读截止电压', readout: 'Uc（V）' },
        { id: 'galvanometer', name: '灵敏电流计', howTo: '读光电流', readout: '电流（µA）' }
      ]
    }
  };
  stations['phy:safety'] = Object.assign({}, stations.safety, { what: '处理激光、用电与热液事故：先断电、断光，再处理伤情并报告。', devices: stations.safety.devices.map(function (d, i) {
    return i === 0 ? { id: 'eyewash', name: '应急断电按钮', howTo: '按下总闸切断实验台电源', readout: '指示灯：红=通电，绿=断电' } : d;
  }) });
  function get(subject, kind) { return stations[subject + ':' + kind] || stations[kind] || null; }
  root.FullLab3DNotes = { version: '1.0.0', stations: stations, get: get };
})(typeof window !== 'undefined' ? window : globalThis);
