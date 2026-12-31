export const FAMILIES = [
  { id: 'FAM-SX-STAT', subjectCode: 'SX', subject: '数学', name: '统计与概率' },
  { id: 'FAM-SX-VEC', subjectCode: 'SX', subject: '数学', name: '平面向量' },
  { id: 'FAM-SX-SETTRIG', subjectCode: 'SX', subject: '数学', name: '集合与三角函数' },
  { id: 'FAM-SX-FUNC', subjectCode: 'SX', subject: '数学', name: '函数与导数' },
  { id: 'FAM-SX-SEQ', subjectCode: 'SX', subject: '数学', name: '数列' },
  { id: 'FAM-SX-COMPLEX', subjectCode: 'SX', subject: '数学', name: '复数' },
  { id: 'FAM-SX-SOLID', subjectCode: 'SX', subject: '数学', name: '立体几何' },
  { id: 'FAM-SX-ANALYTIC', subjectCode: 'SX', subject: '数学', name: '解析几何' },
  { id: 'FAM-SX-TRI', subjectCode: 'SX', subject: '数学', name: '解三角形' },
  { id: 'FAM-WL-ATOM', subjectCode: 'WL', subject: '物理', name: '原子与光电' },
  { id: 'FAM-WL-THERMO', subjectCode: 'WL', subject: '物理', name: '热学' },
  { id: 'FAM-WL-MECH', subjectCode: 'WL', subject: '物理', name: '力学' },
  { id: 'FAM-WL-EM', subjectCode: 'WL', subject: '物理', name: '电磁学' },
  { id: 'FAM-WL-LAB', subjectCode: 'WL', subject: '物理', name: '实验' },
  { id: 'FAM-WL-WAVE', subjectCode: 'WL', subject: '物理', name: '机械波' }
];

export const MODEL_CATALOG = [
  {
    id: 'MD-SX-01',
    subjectCode: 'SX',
    modelKey: 'sx-statistics-median',
    name: '统计·中位数定义',
    familyId: 'FAM-SX-STAT',
    questionIds: ['GK2026-SX-01'],
    aliases: ['中位数', '数据排序', '统计量'],
    boundary: '只适用于求中位数或直接用中位数定义；若问平均数、众数、方差，改走对应统计量模型。'
  },
  {
    id: 'MD-SX-02',
    subjectCode: 'SX',
    modelKey: 'sx-vector-basis',
    name: '平面向量·基底表示与系数对应',
    familyId: 'FAM-SX-VEC',
    questionIds: ['GK2026-SX-02'],
    aliases: ['平面向量基本定理', '基底', '系数对应'],
    boundary: '限同一组不共线基底表示同一向量；若要求数量积、模长或夹角，改走向量数量积模型。'
  },
  {
    id: 'MD-SX-03',
    subjectCode: 'SX',
    modelKey: 'sx-set-intersection-trig',
    name: '集合·交集运算（含三角函数求值）',
    familyId: 'FAM-SX-SETTRIG',
    questionIds: ['GK2026-SX-03'],
    aliases: ['交集', '特殊角三角函数值', '集合元素'],
    boundary: '先求元素值再按交集定义找公共元素；若考并集、补集或解不等式，改走对应集合运算模型。'
  },
  {
    id: 'MD-SX-04',
    subjectCode: 'SX',
    modelKey: 'sx-derivative-tangent',
    name: '导数·曲线在点处的切线方程',
    familyId: 'FAM-SX-FUNC',
    questionIds: ['GK2026-SX-04'],
    aliases: ['切线', '导数几何意义', '点斜式'],
    boundary: '适用于已知切点求切线；若切点未知或题干为“过某点的切线”，改走设切点求切线模型。'
  },
  {
    id: 'MD-SX-05',
    subjectCode: 'SX',
    modelKey: 'sx-parabola-focus-distance',
    name: '抛物线·待定系数与焦点距离',
    familyId: 'FAM-SX-ANALYTIC',
    questionIds: ['GK2026-SX-05'],
    aliases: ['抛物线', '焦点坐标', '两点间距离'],
    boundary: '适用于两条抛物线过同一点求焦点距离；若考焦半径、准线或直线与抛物线相交，改走对应圆锥曲线模型。'
  },
  {
    id: 'MD-SX-06',
    subjectCode: 'SX',
    modelKey: 'sx-param-max-hengcheng',
    name: '函数·含参分式最值与恒成立',
    familyId: 'FAM-SX-FUNC',
    questionIds: ['GK2026-SX-06'],
    aliases: ['含参函数', '最大值', '恒成立', '分类讨论'],
    boundary: '先按参数分类定义域，再把最大值转恒成立并校验取等；若不含参或只求单调区间，改走导数单调性/极值模型。'
  },
  {
    id: 'MD-SX-07',
    subjectCode: 'SX',
    modelKey: 'sx-sequence-grouping-parity',
    name: '数列·分组求和与奇偶约束（实际建模）',
    familyId: 'FAM-SX-SEQ',
    questionIds: ['GK2026-SX-07'],
    aliases: ['等差数列', '分组求和', '奇偶性', '实际背景'],
    boundary: '适用于先列项再分组的等差求和；若通项直接给出或需错位相减，改走对应数列求和模型。'
  },
  {
    id: 'MD-SX-08',
    subjectCode: 'SX',
    modelKey: 'sx-expectation-symmetry',
    name: '概率统计·对称配对求离散型期望',
    familyId: 'FAM-SX-STAT',
    questionIds: ['GK2026-SX-08'],
    aliases: ['数学期望', '对称配对', '古典概型', '删点修正'],
    boundary: '适用于样本点关于原点成对且等可能；若分布列不对称或需逐项列分布，改走分布列建模模型。'
  },
  {
    id: 'MD-SX-09',
    subjectCode: 'SX',
    modelKey: 'sx-complex-multi-verify',
    name: '复数·共轭/模/运算逐项判定',
    familyId: 'FAM-SX-COMPLEX',
    questionIds: ['GK2026-SX-09'],
    aliases: ['复数', '共轭复数', '复数的模', '多选逐项'],
    boundary: '多选逐项按定义验证；若考复数几何意义或轨迹方程，改走复数几何模型。'
  },
  {
    id: 'MD-SX-10',
    subjectCode: 'SX',
    modelKey: 'sx-solid-dihedral-reduction',
    name: '立体几何·二面角降维与动态位置判定',
    familyId: 'FAM-SX-SOLID',
    questionIds: ['GK2026-SX-10'],
    aliases: ['二面角', '点到直线距离', '空间位置关系', '动态几何'],
    boundary: '适用于两点到定直线距离固定、垂足位置可变的判定；若给出完整坐标求角或距离，改走空间向量建系模型。'
  },
  {
    id: 'MD-SX-11',
    subjectCode: 'SX',
    modelKey: 'sx-circle-chord-extremum',
    name: '直线与圆·弦长公式与最值（三圆）',
    familyId: 'FAM-SX-ANALYTIC',
    questionIds: ['GK2026-SX-11'],
    aliases: ['直线与圆', '弦长', '点到直线距离', '最值'],
    boundary: '适用于圆心到直线距离与弦长互化；若直线与圆相切或过定点求切线，改走位置关系/切线模型。'
  },
  {
    id: 'MD-SX-12',
    subjectCode: 'SX',
    modelKey: 'sx-hyperbola-eccentricity',
    name: '双曲线·化标准方程求离心率',
    familyId: 'FAM-SX-ANALYTIC',
    questionIds: ['GK2026-SX-12'],
    aliases: ['双曲线', '离心率', '标准方程', '基本量'],
    boundary: '双曲线用 c²=a²+b²；若方程已标准或考渐近线、焦点三角形，改走对应双曲线模型。'
  },
  {
    id: 'MD-SX-13',
    subjectCode: 'SX',
    modelKey: 'sx-trig-parity-monotonic',
    name: '三角函数·偶函数与单调性含参求值',
    familyId: 'FAM-SX-SETTRIG',
    questionIds: ['GK2026-SX-13'],
    aliases: ['三角函数', '偶函数', '单调性', '含参求值'],
    boundary: '适用于 f(x)=A sin(ax+θ) 含参且限定单调区间；若求周期、对称中心或图象变换，改走三角函数图象模型。'
  },
  {
    id: 'MD-SX-14',
    subjectCode: 'SX',
    modelKey: 'sx-sequence-block-ratio',
    name: '数列·三项分块与等比存在性最值',
    familyId: 'FAM-SX-SEQ',
    questionIds: ['GK2026-SX-14'],
    aliases: ['数列', '三项分块', '等比数列', '存在性', '最值'],
    boundary: '适用于只给每连续三项块和的条件；若给出通项或递推关系，改走通项/递推模型。'
  },
  {
    id: 'MD-SX-15',
    subjectCode: 'SX',
    modelKey: 'sx-prism-parallel-distance',
    name: '立体几何·直三棱柱线面平行与点面距离（线面角定参）',
    familyId: 'FAM-SX-SOLID',
    questionIds: ['GK2026-SX-15'],
    aliases: ['直三棱柱', '线面平行', '线面角', '点面距', '中位线'],
    boundary: '适用于直三棱柱中中位线证平行、建系由线面角定参；若求二面角或外接球，改走对应空间角/球模型。'
  },
  {
    id: 'MD-SX-16',
    subjectCode: 'SX',
    modelKey: 'sx-triangle-cosine-coordinate',
    name: '解三角形·余弦定理与建系向量求线段',
    familyId: 'FAM-SX-TRI',
    questionIds: ['GK2026-SX-16'],
    aliases: ['解三角形', '余弦定理', '建系', '向量垂直', '线段长'],
    boundary: '第(1)问两边夹一角用余弦定理；第(2)问平行垂直条件多时建系；若纯边长角度关系，优先正余弦定理。'
  },
  {
    id: 'MD-SX-17',
    subjectCode: 'SX',
    modelKey: 'sx-distribution-stopping',
    name: '概率·停止规则下的分布列与条件概率',
    familyId: 'FAM-SX-STAT',
    questionIds: ['GK2026-SX-17'],
    aliases: ['分布列', '条件概率', '独立事件', '停止规则'],
    boundary: '先明确 X=i 的事件再乘独立事件概率；若每次结果互斥且无停止规则，改走二项/超几何分布模型。'
  },
  {
    id: 'MD-SX-18',
    subjectCode: 'SX',
    modelKey: 'sx-ellipse-vieta-extremum',
    name: '椭圆·直线联立韦达与面积/夹角最值',
    familyId: 'FAM-SX-ANALYTIC',
    questionIds: ['GK2026-SX-18'],
    aliases: ['椭圆', '韦达定理', '面积比', '夹角最值', '中心对称'],
    boundary: '适用于过焦点直线与椭圆交于两点、借中心对称与韦达消元；若焦点在 y 轴或考中点弦，改走对应椭圆模型。'
  },
  {
    id: 'MD-SX-19',
    subjectCode: 'SX',
    modelKey: 'sx-function-set-contrapositive',
    name: '函数·新定义集合 D(x₀) 与奇偶单调反证',
    familyId: 'FAM-SX-FUNC',
    questionIds: ['GK2026-SX-19'],
    aliases: ['新定义集合', '奇偶性', '单调性', '反证法', '抽象函数'],
    boundary: '按新定义集合的严格大于与包含方向逐问分段；若只是常规奇偶/单调判断，改走函数性质模型。'
  },
  {
    id: 'MD-WL-01',
    subjectCode: 'WL',
    modelKey: 'wl-nuclear-conservation',
    name: '核反应方程·质量数电荷数守恒配平',
    familyId: 'FAM-WL-ATOM',
    questionIds: ['GK2026-WL-01'],
    aliases: ['核反应', '质量数守恒', '电荷数守恒', '中子'],
    boundary: '适用于核反应未知粒子或上下标配平；若考半衰期、结合能或质能方程，改走对应原子核模型。'
  },
  {
    id: 'MD-WL-02',
    subjectCode: 'WL',
    modelKey: 'wl-photoelectric-cell',
    name: '光电效应·太阳能电池频率/效率/光强投影',
    familyId: 'FAM-WL-ATOM',
    questionIds: ['GK2026-WL-02'],
    aliases: ['光电效应', '太阳能电池', '极限频率', '光强投影'],
    boundary: '适用于光子激发与电池功率方向判断；若考光电管遏止电压或光电效应方程计算，改走光电方程模型。'
  },
  {
    id: 'MD-WL-03',
    subjectCode: 'WL',
    modelKey: 'wl-ideal-gas-stats',
    name: '理想气体·状态方程与分子平均动能统计',
    familyId: 'FAM-WL-THERMO',
    questionIds: ['GK2026-WL-03'],
    aliases: ['理想气体', '状态方程', '平均动能', '碰撞频率'],
    boundary: '适用于 V/p 变化比与温度、平均动能、碰撞频率判断；若考热力学第一定律或气体做功，改走热力学过程模型。'
  },
  {
    id: 'MD-WL-04',
    subjectCode: 'WL',
    modelKey: 'wl-e-field-vt',
    name: '电场·v-t 图像斜率与电势能',
    familyId: 'FAM-WL-EM',
    questionIds: ['GK2026-WL-04'],
    aliases: ['电场', 'v-t图像', '场强', '电势能', '斜率'],
    boundary: 'v-t 斜率给 a 再连 qE，速度大小连动能/电势能；若给 φ-x 或 E-x 图像，改走对应图象模型。'
  },
  {
    id: 'MD-WL-05',
    subjectCode: 'WL',
    modelKey: 'wl-spring-ring-balance',
    name: '共点力平衡·圆环弹簧几何与正交分解',
    familyId: 'FAM-WL-MECH',
    questionIds: ['GK2026-WL-05'],
    aliases: ['共点力平衡', '弹簧弹力', '圆环', '正交分解'],
    boundary: '适用于三力共点且含几何长度或角度；若含加速度或摩擦，改走牛顿定律/功能关系模型。'
  },
  {
    id: 'MD-WL-06',
    subjectCode: 'WL',
    modelKey: 'wl-kepler-ellipse',
    name: '万有引力·椭圆轨道半长轴与开普勒第三定律',
    familyId: 'FAM-WL-MECH',
    questionIds: ['GK2026-WL-06'],
    aliases: ['万有引力', '椭圆轨道', '半长轴', '开普勒第三定律'],
    boundary: '椭圆轨道用半长轴 a；若圆轨道卫星或变轨，改走圆轨道/变轨模型。'
  },
  {
    id: 'MD-WL-07',
    subjectCode: 'WL',
    modelKey: 'wl-induction-momentum',
    name: '电磁感应·动量定理与分段磁通量求位移',
    familyId: 'FAM-WL-EM',
    questionIds: ['GK2026-WL-07'],
    aliases: ['电磁感应', '动量定理', '磁通量', '电荷量', '位移'],
    boundary: '适用于安培力随速度变化且求位移或电荷量；若恒力做功或求热量，改走动能定理/能量守恒模型。'
  },
  {
    id: 'MD-WL-08',
    subjectCode: 'WL',
    modelKey: 'wl-transformer-multi',
    name: '理想变压器·多副线圈与交流有效值',
    familyId: 'FAM-WL-EM',
    questionIds: ['GK2026-WL-08'],
    aliases: ['理想变压器', '多副线圈', '有效值', '功率守恒'],
    boundary: '适用于理想变压器多副线圈功率分配与有效值/最大值换算；若考远距离输电，改走输电损失模型。'
  },
  {
    id: 'MD-WL-09',
    subjectCode: 'WL',
    modelKey: 'wl-ring-two-balls',
    name: '竖直圆环·机械能守恒与向心力对称性',
    familyId: 'FAM-WL-MECH',
    questionIds: ['GK2026-WL-09'],
    aliases: ['竖直圆环', '机械能守恒', '向心力', '圆周运动', '对称性'],
    boundary: '适用于光滑圆环约束下两球运动与半圈时间对称；若轻杆或轻绳约束，改走杆/绳模型。'
  },
  {
    id: 'MD-WL-10',
    subjectCode: 'WL',
    modelKey: 'wl-projectile-arc-min',
    name: '抛体·圆弧约束与最小速率',
    familyId: 'FAM-WL-MECH',
    questionIds: ['GK2026-WL-10'],
    aliases: ['抛体运动', '圆弧约束', '最小速率', '均值不等式'],
    boundary: '适用于落点在圆弧上的抛体极值，先消元成单变量；若落点在斜面或平面，改走斜面落点模型。'
  },
  {
    id: 'MD-WL-11',
    subjectCode: 'WL',
    modelKey: 'wl-resistivity-lab',
    name: '实验·测电阻率（读数/电路/图像/误差）',
    familyId: 'FAM-WL-LAB',
    questionIds: ['GK2026-WL-11'],
    aliases: ['测电阻率', '螺旋测微器', '伏安法', 'U-I图像', '误差'],
    boundary: '适用于螺旋测微器+伏安法+U-I 图像求 ρ；若测电源电动势/内阻或电表改装，改走对应电学实验模型。'
  },
  {
    id: 'MD-WL-12',
    subjectCode: 'WL',
    modelKey: 'wl-newton2-lab',
    name: '实验·验证牛顿第二定律（光电门/整体法）',
    familyId: 'FAM-WL-LAB',
    questionIds: ['GK2026-WL-12'],
    aliases: ['验证牛顿第二定律', '光电门', '平衡摩擦力', '整体法'],
    boundary: '适用于光电门测速、整体法列牛二与 a–n 图像；若验证机械能守恒或测动摩擦因数，改走对应力学实验模型。'
  },
  {
    id: 'MD-WL-13',
    subjectCode: 'WL',
    modelKey: 'wl-wave-direction-time',
    name: '机械波·波形图判波向与周期/传播时间',
    familyId: 'FAM-WL-WAVE',
    questionIds: ['GK2026-WL-13'],
    aliases: ['机械波', '波形图', '同侧法', '波长', '周期'],
    boundary: '由质点振动方向用同侧法判波向；若考双波源干涉或波的多解，改走干涉/多解模型。'
  },
  {
    id: 'MD-WL-14',
    subjectCode: 'WL',
    modelKey: 'wl-charged-e-b-return',
    name: '带电粒子·电场加速与有界磁场对称返回',
    familyId: 'FAM-WL-EM',
    questionIds: ['GK2026-WL-14'],
    aliases: ['带电粒子', '电场加速', '有界磁场', '圆周运动', '对称返回'],
    boundary: '适用于电场加速后进有界磁场做圆周运动并对称返回；若磁场无界或只求磁偏转半径，改走对应磁场圆周模型。'
  },
  {
    id: 'MD-WL-15',
    subjectCode: 'WL',
    modelKey: 'wl-collision-incline',
    name: '弹性碰撞·斜面往返与多碰撞临界',
    familyId: 'FAM-WL-MECH',
    questionIds: ['GK2026-WL-15'],
    aliases: ['弹性碰撞', '斜面往返', '多次碰撞', '临界条件'],
    boundary: '适用于弹性正碰后沿光滑斜面往返再碰撞的分段临界；若完全非弹性碰撞或含摩擦，改走对应碰撞/功能模型。'
  }
];
