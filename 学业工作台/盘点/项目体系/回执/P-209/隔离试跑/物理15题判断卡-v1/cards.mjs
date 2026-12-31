export const META = {
  schema: 'p209-physics-judgment-cards/v1',
  version: 'v1.0',
  title: '2026 湖北物理 15 题三层判断卡（隔离试点）',
  subject: '物理',
  subjectCode: 'WL',
  date: '2026-12-31',
  reviewStatus: 'draft',
  answerBasis: '物理答案复核-v1（已与 2026 湖北卷官方答案页交叉核对）',
  note: '全部判断卡为规则草案·未教师审定；只作做题判断训练，不冒充官方评分标准。'
};

export const TYPE_CARDS = [
  {
    id: 'QT-WL-CHOICE',
    subject: '物理',
    name: '单选题（物理）',
    scope: '物理卷单项选择题（2026 湖北卷 1—7 题），四选一',
    howTested: '以物理过程、图像或实验情景为壳，四个选项各设一个判断点；常见一步计算或概念辨析',
    see: ['题号在单选区、四个选项只有一个符合', '先判物理过程/模型，再逐项找错'],
    think: '单选题必须且只能有一项符合；选定后仍要用反例、量纲或边界排除另三项',
    basis: ['四个选项互斥，只有一项同时满足题设物理规律与条件'],
    steps: ['读题干圈过程、对象、初末状态与所求量', '逐项翻译成物理判据', '排除三项，留下唯一项'],
    answerForm: '填 A/B/C/D 中唯一一项',
    traps: ['把“可能”当“一定”', '漏看“不计/光滑/至少”等条件', '算出结果后不回头核对选项'],
    status: 'draft',
    boundary: '四个选项只有一个符合；第 8—10 题多选、第 11—12 实验题、第 13—15 计算题不走本卡',
    sentenceParts: {
      recognize: '看到物理卷 1—7 题且四个选项只有一个符合，先判题型「单选题（物理）」。',
      judge: '发现四个选项互斥、只有一个同时满足题设物理规律，就归入单选；逐项用模型与边界排除。',
      exclude: '若题号 8—10 或要求“至少两项符合”，不是单选，改走「多选题（物理）」。'
    },
    logic: {
      signal: '物理卷 1—7 题，四选一',
      candidate: '单选题（物理）',
      criterion: '四个选项只有一个符合题设物理过程',
      boundary: '单选 1—7 题；多选/实验/计算不走本卡',
      check: '逐项判错；选定后确认其余三项各有明确错因'
    },
    questionIds: ['GK2026-WL-01','GK2026-WL-02','GK2026-WL-03','GK2026-WL-04','GK2026-WL-05','GK2026-WL-06','GK2026-WL-07']
  },
  {
    id: 'QT-WL-MULTI',
    subject: '物理',
    name: '多选题（物理）',
    scope: '物理卷多项选择题（2026 湖北卷 8—10 题），多项符合',
    howTested: '同一情景下设多个结论，常考“概念判断+计算判断”混合；全对 4 分，选对不全 2 分，有错 0 分',
    see: ['题号在 8—10 题、题干“下列说法正确的是”且可有多项', '逐项独立判对错，不把多选当单选'],
    think: '多选题按选项逐条判，能确定的才选；拿不准的项先找反例或极端值',
    basis: ['每项都要单独过物理规律与题设条件；选错一项整题 0 分'],
    steps: ['先判情景与模型', '逐项计算/举反例', '把确定正确项全部选上，排除项不选'],
    answerForm: '填全部正确选项字母；不全选按规则得部分分',
    traps: ['只选一个确定项就停', '把“选对不全得 2 分”误解为可以乱选', '一个选项算错导致整题 0 分'],
    status: 'draft',
    boundary: '8—10 题多选；1—7 单选不走本卡；11—12 实验填空也不走',
    sentenceParts: {
      recognize: '看到物理卷第 8—10 题且同一情景下有多个结论，先判题型「多选题（物理）」。',
      judge: '发现每个选项是独立命题、可能有多个正确，就逐项判对错，不套单选唯一解。',
      exclude: '若题号在 1—7 或四个选项互斥只有一个符合，不是多选，改走「单选题（物理）」。'
    },
    logic: {
      signal: '物理卷 8—10 题，多结论、多选项',
      candidate: '多选题（物理）',
      criterion: '每个选项独立符合/违反物理规律',
      boundary: '8—10 题多选；单选/实验/计算不走本卡',
      check: '每项独立给判据；确定项全选，拿不准项找反例'
    },
    questionIds: ['GK2026-WL-08','GK2026-WL-09','GK2026-WL-10']
  },
  {
    id: 'QT-WL-EXPLAB',
    subject: '物理',
    name: '实验题（物理）',
    scope: '物理实验题（2026 湖北卷 11—12 题），含读数、表达式、图像与误差',
    howTested: '以教材实验或变式实验为载体，考原理、操作目的、数据处理、图像斜率和误差来源',
    see: ['看到实验目的、器材、步骤和图像', '看到“主要目的/表达式/图像/误差”这些问法', '先写实验原理式，再找测得量和待求量关系'],
    think: '实验题先问“测什么、依据什么定律”，再把读数/图像/操作翻译成原理式中的量',
    basis: ['实验原理式与测量量的对应；图像斜率/截距的物理意义；误差看是否影响待测量'],
    steps: ['读实验目的与原理', '处理仪器读数/操作目的', '列待求量表达式', '读图像斜率/截距', '判断误差是否有影响'],
    answerForm: '按空填写数值/表达式/文字/选项',
    traps: ['读数漏估读', '公式量纲不对', '图像取点错', '把系统误差当偶然误差'],
    status: 'draft',
    boundary: '第 11—12 实验题；计算题与选择题不走本卡',
    sentenceParts: {
      recognize: '看到题号 11—12、器材步骤与填空，先判题型「实验题（物理）」。',
      judge: '发现题目围绕实验原理、读数、图像或误差设空，就按“原理式→测量量→图像/误差”顺序作答。',
      exclude: '若题目要求多过程推导或求坐标，不是实验题，改走「计算题（物理）」。'
    },
    logic: {
      signal: '实验器材+步骤+填空/图像',
      candidate: '实验题（物理）',
      criterion: '实验原理式能把读数、图像与待测量连起来',
      boundary: '11—12 实验题；选择/计算不走本卡',
      check: '单位、估读位、图像斜率/截距物理量是否对应'
    },
    questionIds: ['GK2026-WL-11','GK2026-WL-12']
  },
  {
    id: 'QT-WL-CALC',
    subject: '物理',
    name: '计算题（物理）',
    scope: '物理卷计算题（2026 湖北卷 13—15 题），多过程、分步给分',
    howTested: '以力学/电学/磁学综合情景考过程拆分、规律选用、几何关系与临界讨论',
    see: ['看到多问、过程长、需要写表达式和坐标', '先画过程图，标对象、初末状态、边界和临界'],
    think: '计算题按过程分段：每段先判“该用什么守恒/定律”，再找段间接口（速度、位置、时间、能量）',
    basis: ['每段规律的适用条件与段间物理量连续；分步写式按步给分'],
    steps: ['画图分段', '每段选定律列式', '解出接口量', '代回求目标量', '检查单位/方向/临界'],
    answerForm: '写出公式、代入、结果与方向/坐标',
    traps: ['过程没分完', '规律适用条件没查', '漏临界讨论', '把矢量方向丢掉'],
    status: 'draft',
    boundary: '第 13—15 计算题；选择/实验题不走本卡',
    sentenceParts: {
      recognize: '看到题号 13—15、多问且要求表达式/数值/坐标，先判题型「计算题（物理）」。',
      judge: '发现过程可拆成若干段、段间由速度/位置/能量连接，就分段列规律并标接口量。',
      exclude: '若只是读数、填表达式或选字母，不是计算题，改走实验题或选择题。'
    },
    logic: {
      signal: '13—15 题，多问计算/推导',
      candidate: '计算题（物理）',
      criterion: '过程可分段且段间物理量连续',
      boundary: '13—15 计算题；选择/实验不走本卡',
      check: '每段规律条件、段间接口、方向与临界是否完整'
    },
    questionIds: ['GK2026-WL-13','GK2026-WL-14','GK2026-WL-15']
  }
];

export const COMPOSITE_CARDS = [
  {
    id: 'CP-WL-01',
    subject: '物理',
    kind: '复合',
    name: '电场 × v-t 图像（场强、电势、电势能）',
    components: ['v-t 图像：斜率→加速度、速度→动能', '电场力与场强：F=ma=qE、电场方向→电势高低', '电场力做功/电势能：ΔEp=−W电，动能相等→电势能相等'],
    questionIds: ['GK2026-WL-04'],
    howCombine: '先用 v-t 斜率求各段加速度，再用 F=ma=qE 把加速度翻译成场强；比较电势能则回到动能定理：动能相等→电势能相等。接口是 a↔E 与 ΔEk↔ΔEp。',
    see: ['看到 v-t 折线图和电场选项同时出现', '看到比较电势/电势能/电场力大小', '先把选项分到“斜率求a”或“速度求动能”两类'],
    think: '图像只给运动学量：斜率给 a，纵坐标给 v；电场量要靠 F=ma=qE 和动能定理翻译',
    basis: ['a=Δv/Δt；F=ma=qE；沿电场线电势降低；只有电场力做功时 ΔEk+ΔEp=0'],
    order: ['读 v-t 分段', '斜率求 a', 'F=ma=qE 判场强', '速度→动能→电势能'],
    interface: 'a = Δv/Δt ↔ F=ma=qE；v ↔ Ek ↔ Ep',
    traps: ['把 v-t 面积当场强', '把速度大小当电势高低', '正电荷电场方向与电势降低方向搞反'],
    status: 'draft',
    boundary: '同一带电粒子直线运动、v-t 图像×电场；磁场/曲线运动不走此卡',
    sentenceParts: {
      recognize: '看到 v-t 图像与电场概念同时考，先判复合卡「电场 × v-t 图像」。',
      judge: '发现选项问场强就回到斜率求 a，问电势能就回到速度求动能，就用 a↔E、ΔEk↔ΔEp 两个接口。',
      exclude: '若图像是 x-t、Φ-t 或轨迹图，不是 v-t，改走对应图像卡，不套本卡。'
    },
    logic: {
      signal: 'v-t 图像 + 电场/电势选项',
      candidate: '电场 × v-t 图像',
      components: ['v-t 图像', '电场力/场强', '电势能'],
      interface: 'a=Δv/Δt → F=ma=qE；Ek=½mv² ↔ Ep',
      check: '斜率正负对应加速度方向；电势能变化与电场力做功符号一致'
    }
  },
  {
    id: 'CP-WL-02',
    subject: '物理',
    kind: '复合',
    name: '抛体运动 × 圆弧约束 × 最小速率',
    components: ['抛体运动分解：x=v₀cosθ·t，h=−v₀sinθ·t+½gt²', '圆弧几何约束：h²+x²=R²', '机械能：v²=v₀²+2gh；均值不等式求最小 h'],
    questionIds: ['GK2026-WL-10'],
    howCombine: '先把“最小速率”用机械能翻译成“最小下落高度 h”，再把落点在圆弧上的几何约束与抛体参数方程联立，消去 θ 得 h(t)，最后用均值不等式取临界。',
    see: ['看到从某点斜抛/平抛落到圆弧、问最小速率或最远/最近', '先写机械能：v²=v₀²+2gh，把速率最值转成高度最值', '落点在圆弧→写 h²+x²=R²'],
    think: '不要直接猜抛射角；先消参数成单变量，再用均值不等式/二次函数求极值',
    basis: ['运动分解；机械能守恒；均值不等式 a+b≥2√(ab) 取等条件'],
    order: ['设 θ 写 x、h', '代入圆弧方程消 θ', '得 h(t)', '均值不等式取最小 h', '回求 v、θ、t'],
    interface: 'v↔h（机械能）；(x,h)↔圆弧（几何）；θ 消元后 h(t)（抛体）',
    traps: ['把斜抛当平抛', '认为最小速率在圆弧最低点', '漏掉初速度方向角对时间和落点的影响'],
    status: 'draft',
    boundary: '抛体运动×圆弧/包络极值；非抛体、非圆约束不走此卡',
    sentenceParts: {
      recognize: '看到抛体落圆弧且问最小速率，先判复合卡「抛体运动 × 圆弧约束 × 最小速率」。',
      judge: '发现速率由高度决定、落点又受 h²+x²=R² 约束，就把“最小 v”转成“最小 h”并消 θ。',
      exclude: '若落点是直线/斜面而不是圆弧，或没有速率最值，不走本卡。'
    },
    logic: {
      signal: '抛体 + 圆弧落点 + 最小速率',
      candidate: '抛体运动 × 圆弧约束 × 最小速率',
      components: ['抛体分解', '圆弧几何', '机械能与均值不等式'],
      interface: 'v²=v₀²+2gh；h²+x²=R²；消 θ 得 h(t)',
      check: '取等条件是否给出合法 θ/t；h 是否小于 R；v_min 是否大于 v₀'
    }
  },
  {
    id: 'CP-WL-03',
    subject: '物理',
    kind: '复合',
    name: '电场加速 × 有界磁场圆周 × 对称返回',
    components: ['匀强电场加速：qE=ma，v₀²=2ay', '有界磁场圆周：qvB=mv²/r，几何求 r₀', '出磁场后电场类斜抛：t=2vy/a，x=vx·t；对称性求第二次出射点'],
    questionIds: ['GK2026-WL-14'],
    howCombine: '电场先把静止粒子加速到 v₀；v₀ 是进入磁场的接口。磁场中由几何关系求 r₀，再用 qvB=mv²/r 求 B。出磁场后的速度分量带入电场，求再入磁场位置，最后用轨迹对称性得第二次出射点。',
    see: ['看到“电场中静止释放→进入有界磁场→第一次射出→第二次射出”', '第一问：匀加速求 v₀；第二问：找圆心/半径几何三角形；第三问：电场中类斜抛+磁场轨迹对称'],
    think: '每段只用一个主规律，段间用速度（大小+方向）和位置坐标接上；磁场题一定画圆心、半径、边界三角形',
    basis: ['v₀²=2ays；qvB=mv²/r；电场中水平匀速、竖直匀变速；轨迹关于 y 轴对称'],
    order: ['电场加速求 v₀', '入/出磁场两点与半圆边界几何求 r₀', 'qvB=mv²/r 求 B', '出磁场速度分解', '电场类斜抛求 x₀', '对称性得第二次出射点'],
    interface: 'v₀（电场→磁场）；r₀（几何→B）；vx,vy（磁场→电场）；位置坐标（段间连续）',
    traps: ['把磁场中轨迹当直线', '几何关系把 r₀ 写成 r', '漏速度分解或符号', '第二次出射点直接猜对称点'],
    status: 'draft',
    boundary: '电场加速×有界磁场圆周×再次进入电场；无磁场或非圆周不走此卡',
    sentenceParts: {
      recognize: '看到带电粒子先电场加速、再有界磁场圆周、再回到电场，先判复合卡「电场加速 × 有界磁场圆周 × 对称返回」。',
      judge: '发现第一问求 v₀、第二问求 B 需几何半径、第三问要位置坐标，就按 v₀→r₀→B→速度分量→对称性逐段接。',
      exclude: '若磁场无边界或粒子不做圆周运动，不是本复合卡。'
    },
    logic: {
      signal: '电场加速 + 有界磁场圆周 + 再次射出',
      candidate: '电场加速 × 有界磁场圆周 × 对称返回',
      components: ['电场加速', '有界磁场圆周', '电场类斜抛与对称性'],
      interface: 'v₀；r₀；vx、vy；位置坐标',
      check: '几何半径是否大于 r；速度方向是否与轨迹圆相切；坐标正负号是否与图中象限一致'
    }
  },
  {
    id: 'CP-WL-04',
    subject: '物理',
    kind: '复合',
    name: '弹性碰撞 × 斜面往返 × 多次碰撞临界',
    components: ['弹性正碰：动量守恒+机械能守恒（动碰静公式）', '斜面往返：a=g sinθ 或能量守恒，返回时间 2v/a', '第二次碰撞前“只有一个物块滑上斜面”的分段临界'],
    questionIds: ['GK2026-WL-15'],
    howCombine: '第一次碰撞先给碰后速度 v甲、v乙；这两个速度是斜面往返的初速度。要判第二次碰撞前谁滑上过斜面，必须按 k 分段比较“到 A/B 的时间”与“对方往返/追上时间”，每段取临界等号解不等式。',
    see: ['看到水平面弹性正碰、两物块到左右斜面距离相同、问多次碰撞条件', '先写碰后速度公式；再按 k<1、k=1、1<k<3、k>3 分段', '每段画时间轴：谁先到斜面、谁先返回、在哪追上'],
    think: '“第二次碰撞前只有一个物块滑上倾斜轨道”不是“两个都滑上”；要分“乙滑上返回追甲”和“甲滑上返回追乙”两类，临界取等号',
    basis: ['弹性正碰：v甲=(1−k)v₀/(1+k)、v乙=2v₀/(1+k)', '斜面加速度 a=g sin30°=g/2；往返时间 2v/a', '相遇条件：同位置同时间'],
    order: ['求 v₀=√(2gh)', '弹性正碰求 v甲、v乙', '按 k 分段', '写各段到斜面/往返/追上时间', '解临界不等式', '合并三段结论'],
    interface: 'v甲、v乙（碰后→斜面往返）；时间 t 与位移 x（往返/追及）；a=g sinθ',
    traps: ['只做 0<k<1', '把斜面往返时间写成 2v/g 漏 sin30°', '把“只有一个滑上”理解成两个都滑上', '不等号方向写反'],
    status: 'draft',
    boundary: '水平面弹性正碰+斜面往返+多次碰撞条件；非弹性碰撞、无斜面不走此卡',
    sentenceParts: {
      recognize: '看到水平轨道两端接斜面、弹性正碰后又问第二次碰撞条件，先判复合卡「弹性碰撞 × 斜面往返 × 多次碰撞临界」。',
      judge: '发现碰后速度随 k 变号、且要按“谁先滑上斜面/谁先追上”分情况，就按 k 分段列时间不等式。',
      exclude: '若碰撞后粘在一起（完全非弹性）或没有斜面往返，不走本卡。'
    },
    logic: {
      signal: '弹性正碰 + 左右斜面 + 第二次碰撞条件',
      candidate: '弹性碰撞 × 斜面往返 × 多次碰撞临界',
      components: ['弹性正碰', '斜面往返', '多次碰撞分段临界'],
      interface: 'v甲、v乙；a=g sin30°；时间/位移比较',
      check: '每段 k 范围与不等式方向；临界等号是否落在该段内；k=1 是否单独检查'
    }
  },
  {
    id: 'CP-WL-05',
    subject: '物理',
    kind: '复合',
    name: '电磁感应 × 动量定理（分段磁场/磁通量求位移）',
    components: ['导体棒切割磁感线：E=BLv，安培力 F=BIL', '电荷量：q=IΔt=ΔΦ/(R总)', '动量定理：−BILΔt=mv末−mv初；分段磁场/面积求 ΔΦ'],
    questionIds: ['GK2026-WL-07'],
    howCombine: '安培力是变力，不能直接 F=ma 求位移；用动量定理把冲量转成电荷量 q，再用 q=ΔΦ/(3R) 与总磁通量变化连起来。过 cd 后磁场变 3B，必须分段算 ΔΦ=3BL²+BL(x−L)。',
    see: ['看到导体棒在磁场中减速到静止、求位移或速度', '看到磁场在极短时间内变化（B→3B）', '先想动量定理+电荷量，不先想动能定理'],
    think: '变力冲量→动量定理；安培力冲量→BLq；q→ΔΦ/(R总)；分段磁场→分段面积/磁通量',
    basis: ['q=IΔt=ΔΦ/ΣR；安培力冲量=BILΔt=BLq；ΔΦ=3BL²+BL(x−L)'],
    order: ['画导轨与区域，标 x', '分段算 ΔΦ', 'q=ΔΦ/(3R)', '动量定理 BLq=mv₀', '解 x 并检查'],
    interface: 'v → E=BLv → I → F安=BIL；q=∫I dt=ΔΦ/R总；F安冲量=BLq',
    traps: ['全程用同一个 B 算冲量', '漏导体棒电阻 2R，分母写成 R', '用动能定理处理变力做功', 'ΔΦ 漏掉 3B 区域'],
    status: 'draft',
    boundary: '导体棒在分段磁场中运动、用动量定理求位移/速度；非变力或非电磁不走此卡',
    sentenceParts: {
      recognize: '看到导轨导体棒、磁场变化、求最终静止位置，先判复合卡「电磁感应 × 动量定理」。',
      judge: '发现安培力随速度变化、题目给初速度求位移，就想到用动量定理+电荷量 q=ΔΦ/(3R)。',
      exclude: '若磁场恒定且求焦耳热，优先能量守恒，不走本卡的动量定理路径。'
    },
    logic: {
      signal: '导体棒+磁场+求位移/末速度',
      candidate: '电磁感应 × 动量定理',
      components: ['电磁感应', '电荷量/磁通量', '动量定理'],
      interface: 'F安=BIL，q=IΔt=ΔΦ/(3R)，冲量=BLq',
      check: '总电阻是否 R+2R；ΔΦ 分段是否含 3BL²；位移 x 是否从起点量'
    }
  },
  {
    id: 'CP-WL-06',
    subject: '物理',
    kind: '复合',
    name: '交流电描述 × 理想变压器多副线圈',
    components: ['交流电：U有=Um/√2，f=ω/(2π)，I_m=√2I有', '理想变压器：U₁/U₂=n₁/n₂，U₁/U₃=n₁/n₃', '多副线圈功率：P入=P出=P₂+P₃；I₁=P₁/U₁'],
    questionIds: ['GK2026-WL-08'],
    howCombine: '先从交流表达式读出 U有和 f；再利用“单匝副线圈 n₃=1”求原线圈匝数；两个副线圈都正常发光→额定功率相加得输入功率；最后求原线圈电流有效值与最大值。',
    see: ['看到 u=Um sinωt 与灯泡额定值', '看到“单匝副线圈”这一关键词', '看到多副线圈和“输入功率/最大电流”'],
    think: '交流表达式先转有效值和频率；变压器电压比看匝数，功率看副线圈输出总和；问最大值先算有效值再乘 √2',
    basis: ['U有=Um/√2；f=ω/(2π)；U₁/U₃=n₁/n₃；P入=P出；I_m=√2I有'],
    order: ['读 Um、ω', '求 U₁、f', '单匝副线圈求 n₁', '功率相加得 P₁', 'I₁=P₁/U₁ 再求最大值', '逐项判'],
    interface: 'ω→f；Um→U有；n₃=1→n₁；P₂+P₃→P₁→I₁→I_m',
    traps: ['把角频率 ω 直接当频率 f', '忽略“单匝”条件', '把有效值 0.11A 当最大值', '把输入功率只算一个灯泡'],
    status: 'draft',
    boundary: '理想变压器+多副线圈+交流电有效值；远距离输电/非理想变压器不走此卡',
    sentenceParts: {
      recognize: '看到交流表达式、两个副线圈灯泡和“单匝副线圈”，先判复合卡「交流电描述 × 理想变压器多副线圈」。',
      judge: '发现要同时求 n₁、输入功率、最大电流，就把交流量、匝比、功率守恒三个接口依次接上。',
      exclude: '若没有交流表达式或不是理想变压器，不走本卡。'
    },
    logic: {
      signal: '交流表达式 + 多副线圈 + 额定功率/电流',
      candidate: '交流电描述 × 理想变压器多副线圈',
      components: ['交流电有效值与频率', '理想变压器匝比', '多副线圈功率与电流'],
      interface: 'Um→U有；ω→f；n₃=1→n₁；P₂+P₃→P₁；I有→I_m',
      check: '有效值/最大值是否分清；单匝是否用上；两灯功率是否相加'
    }
  },
  {
    id: 'CP-WL-07',
    subject: '物理',
    kind: '复合',
    name: '竖直圆环圆周运动 × 机械能守恒 × 向心力',
    components: ['机械能守恒：½mv₀²+mg·2R=½mv₁²', '圆周运动向心力：F_N∓mg=mv²/R', '半圈时间相同→周期相同；非匀速圆周运动不保证始终关于圆心对称'],
    questionIds: ['GK2026-WL-09'],
    howCombine: '先用机械能守恒把端点速度算出来；再用向心力方程判断对环压力；周期由“恰好同时走半圈”得到；任意时刻是否共线要检查速率/角位移是否同步，不能由端点对称外推。',
    see: ['看到光滑圆环、内壁小球、最高点/最低点、初速度含 gR', '已知“甲第一次到最低点时乙恰好第一次到最高点”', '逐项看：初速度、周期、任意时刻共线、对环合力'],
    think: '圆环内光滑动能+势能守恒；向心力总是指向圆心；半圈时间相同≠任意时刻位置对称（只有端点等速时才对）',
    basis: ['机械能守恒；F_N∓mg=mv²/R；周期=2×半圈时间；非匀速圆周运动角速度随位置变'],
    order: ['甲最高→最低求 v₁', '乙最低→最高逆推初速', '判周期', '判任意时刻共线', '端点/一般位置判对环合力'],
    interface: 'v↔高度（机械能）；v↔F_N（向心力）；半圈时间↔周期',
    traps: ['把圆环内运动当匀速圆周', '半圈时间相同就认为连线总过圆心', '漏重力对支持力的正负号', '只算一个端点就下结论'],
    status: 'draft',
    boundary: '竖直光滑圆环内壁、机械能守恒+向心力；非光滑/非圆轨道不走本卡',
    sentenceParts: {
      recognize: '看到竖直光滑圆环、两个质量不同小球分别从最高/最低点出发，先判复合卡「竖直圆环圆周运动 × 机械能守恒 × 向心力」。',
      judge: '发现要算端点速度、周期、任意时刻连线或对环作用力，就用机械能守恒和向心力方程，并检查非匀速导致的角速度差。',
      exclude: '若圆环有摩擦或小球不是沿内壁运动，不走本卡。'
    },
    logic: {
      signal: '光滑竖直圆环 + 两端点小球 + 半圈同时',
      candidate: '竖直圆环圆周运动 × 机械能守恒 × 向心力',
      components: ['机械能守恒', '向心力与支持力', '周期与对称性'],
      interface: 'v↔h；F_N∓mg=mv²/R；半圈时间↔周期',
      check: '支持力正负号；最高点是否临脱离；任意时刻角位移是否同步'
    }
  }
];

export const QUESTION_CARDS = [
  {
    id: 'GK2026-WL-01', subject: '物理', subjectCode: 'WL', n: 1, type: '单选题', section: '选择题', sectionName: '单项选择题', maxScore: 4,
    knowledge: '原子核/核反应方程的配平（中子俘获）', short: '核反应配平·中子俘获',
    toolName: '质量数/电荷数守恒',
    toolChoices: [
      { name: '质量数/电荷数守恒', correct: true, feedback: '核反应只做上下标加减：a+1=90，39+b=39' },
      { name: '只列电荷数守恒', correct: false, feedback: '只能得 b=0，定不了 a，也道不出 X 的质量数 1' },
      { name: '把 X 当质子', correct: false, feedback: '质子电荷数 +1，与 39+b=39 得 b=0 矛盾' },
      { name: '把 X 当电子', correct: false, feedback: '电子电荷数 −1，与 b=0 矛盾' }
    ],
    toolExclusions: [],
    see: ['题干核反应：³⁹ᵃY + ¹_bX → ⁹⁰₃₉Y，问 X 是什么、a/b 是多少', '待定：X 的上标 1、下标 b；反应物 Y 的上标 a、下标 39', '出口：分别列质量数守恒与电荷数守恒，先求 b 再判 X'],
    think: '先判题型「核反应方程配平」，锁定考法「质量数/电荷数守恒」',
    basis: '质量数守恒：a+1=90→a=89；电荷数守恒：39+b=39→b=0；X 质量数 1、电荷数 0，是中子 ¹₀n，D 对。',
    basisParts: { correctFeedback: '核反应上下标分别守恒：a+1=90，39+b=39', answerCheck: 'a=89、b=0；X 为中子；D 正确', toolName: '质量数/电荷数守恒' },
    sentence: '看到核反应方程里未知粒子 X 带上下标，先判题型「核反应方程配平」；发现质量数与电荷数分别守恒，就列 a+1=90、39+b=39，判 X 为中子、b=0；若想把 X 当质子或电子，先被电荷数 b=0 排除。',
    sentenceParts: {
      recognize: '看到核反应方程里待定粒子 X 带未知上下标，先判题型「核反应方程配平」，锁定考法「质量数/电荷数守恒」。',
      judge: '发现 X 上标为 1、下标为 b，且反应前后质量数与电荷数分别守恒，就列 a+1=90、39+b=39，判 X 为中子、b=0。',
      exclude: '若想把 X 当质子或电子，先用电荷数 39+b=39 排除：b=0，不是 +1 也不是 −1，改走守恒配平。'
    },
    logic: { signal: '核反应方程中有待定上下标 a、b 与未知粒子 X', candidate: '核反应方程配平', tool: '质量数/电荷数守恒', criterion: '上标（质量数）与下标（电荷数）反应前后分别相等', check: 'a+1=90、39+b=39；X 为中子 ¹₀n' },
    steps: ['写质量数守恒：a+1=90→a=89', '写电荷数守恒：39+b=39→b=0', 'X 质量数 1、电荷数 0→中子，选 D', '验 C：a=89 不是 90；验 A/B：电荷数 0 不是质子/电子'],
    answerForm: '选择 D', answerCheck: 'a=89；b=0；X 是中子 ¹₀n；不是质子（b=1）也不是电子（b=−1）。',
    pitfalls: ['把 a 算成 1（把未知量绑到 X 上）', '把 X 当质子或电子', '只看电荷数不验质量数'],
    typeCardId: 'QT-WL-CHOICE', compositeIds: [], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-02', subject: '物理', subjectCode: 'WL', n: 2, type: '单选题', section: '选择题', sectionName: '单项选择题', maxScore: 4,
    knowledge: '光电效应/太阳能电池的发电条件与功率', short: '太阳能电池·光电效应条件',
    toolName: '光电效应条件＋能量转化＋光强投影',
    toolChoices: [
      { name: '光电效应条件＋能量转化＋光强投影', correct: true, feedback: 'ν≥ν₀ 才能发电；效率小于 100%；功率 P∝cosθ' },
      { name: '只要光照就能发电', correct: false, feedback: '低于极限频率 ν₀ 的光不能激发出光电子' },
      { name: '光能可以全部转化为电能', correct: false, feedback: '光电转化效率远小于 100%，部分能量转为内能等' },
      { name: '发电功率与照射方向无关', correct: false, feedback: '电池板接收功率 I=I₀cosθ，方向不同功率不同' }
    ],
    toolExclusions: [],
    see: ['题干：太阳能电池、光子激发电子、持续电动势', '选项出现“任何频率”“全部转化”“方向无关”等绝对化词', '出口：用极限频率、能量守恒、光强投影 I=I₀cosθ 逐项判'],
    think: '先判题型「单选题（物理）」，锁定考法「光电效应/太阳能电池的发电条件与功率」',
    basis: 'A 错：ν<ν₀ 不能激发；B 错：效率<100%；C 对：多云白天仍有满足频率的光；D 错：P=I₀S cosθ·η，方向有关。答案 C。',
    basisParts: { correctFeedback: 'ν≥ν₀ 才能发电；光能不会全部转化；功率随入射方向投影变化', answerCheck: 'C 是唯一无绝对化错误的选项', toolName: '光电效应条件＋能量转化＋光强投影' },
    sentence: '看到太阳能电池“光子激发电子”，先判考法「光电效应条件」；发现选项说“任何频率/全部转化/与方向无关”，就用极限频率、能量守恒、I=I₀cosθ 逐个排除；若选项说多云仍能发电，就判只要满足 ν≥ν₀ 即可，选 C。',
    sentenceParts: {
      recognize: '看到太阳能电池中“光子激发电子”形成电动势，先判题型「单选题（物理）」，锁定考法「光电效应/太阳能电池的发电条件与功率」。',
      judge: '发现选项分别考“频率是否有限制、能量是否全转化、功率是否随方向变”，就用 ν≥ν₀、效率<100%、P∝cosθ 逐项判。',
      exclude: '若选项出现“任何频率”“全部转化”“与方向无关”这类绝对化表述，分别被极限频率、能量守恒、投影面积排除。'
    },
    logic: { signal: '太阳能电池＋光子激发电子＋绝对化选项', candidate: '光电效应/太阳能电池', tool: '光电效应条件＋能量转化＋光强投影', criterion: 'ν≥ν₀ 才能发电；η<100%；P∝cosθ', check: '逐项反例：低频光、效率、斜射投影' },
    steps: ['A 错：低于极限频率 ν₀ 无法激发', 'B 错：光电转化效率小于 100%', 'C 对：多云白天仍有满足频率的光', 'D 错：P∝cosθ，照射方向影响功率'],
    answerForm: '选择 C', answerCheck: 'C 对；A/B/D 各有绝对化错误。',
    pitfalls: ['以为有光就能发电，忽略极限频率', '把“光能”与“电能”当成可 100% 转化', '忽略电池板法线与光方向夹角'],
    typeCardId: 'QT-WL-CHOICE', compositeIds: [], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-03', subject: '物理', subjectCode: 'WL', n: 3, type: '单选题', section: '选择题', sectionName: '单项选择题', maxScore: 4,
    knowledge: '理想气体状态方程/温度与分子平均动能、碰撞频率', short: '理想气体状态方程·统计量',
    toolName: 'pV/T=常数＋温度是平均动能标志',
    toolChoices: [
      { name: 'pV/T=常数＋温度是平均动能标志', correct: true, feedback: 'T₂/T₁=(p₂V₂)/(p₁V₁)=3×1/2=1.5；T↑平均动能↑' },
      { name: '只看压强变 3 倍就判温度变 3 倍', correct: false, feedback: '漏了体积变半：T 与 pV 乘积成正比，不是只看 p' },
      { name: '温度升高每个分子速率都变大', correct: false, feedback: '温度只决定平均动能/速率分布，不保证每个分子都加速' },
      { name: '体积变小所以碰撞数更少', correct: false, feedback: '数密度变大、温度升高、压强变 3 倍，单位面积碰撞数更大' }
    ],
    toolExclusions: [],
    see: ['V 变为一半、p 变为 3 倍，问末态与初态比较', '选项：T 倍数、平均动能、每个分子速率、单位时间单位面积碰撞数', '出口：先写 pV/T 常数求 T；统计量不推个体；碰撞数看数密度与平均速率'],
    think: '先判题型「单选题（物理）」，锁定考法「理想气体状态方程/温度与分子平均动能」',
    basis: 'T₂/T₁=(3p₀·V₀/2)/(p₀V₀)=1.5，A 错；T 升高→分子平均动能更大，B 对；平均动能是统计规律，不保证每个分子速率都更大，C 错；体积减半、温度升高、压强增至 3 倍，单位时间单位面积碰撞数更多，D 错。',
    basisParts: { correctFeedback: 'T₂=1.5T₁；温度升高→平均动能更大', answerCheck: 'A 算错倍数；C 把统计当个体；D 碰撞数方向反', toolName: 'pV/T=常数＋温度是平均动能标志' },
    sentence: '看到 V 变半、p 变 3 倍，先判考法「理想气体状态方程」；发现 T 与 pV 乘积成正比，就列 T₂/T₁=3×1/2=1.5，判 A 错、B 对；若选项说“每个分子速率都变大”或“碰撞数更少”，就用统计规律与数密度/平均速率排除。',
    sentenceParts: {
      recognize: '看到理想气体 V→V/2、p→3p，先判题型「单选题（物理）」，锁定考法「理想气体状态方程/温度与分子平均动能、碰撞频率」。',
      judge: '发现问末态与初态比，就先写 pV/T=常数，得 T₂=1.5T₁；发现比较平均动能，就看 T 升降；发现“每个分子”，就判统计量不能推个体。',
      exclude: '若选项由 p 变 3 倍直接推 T 变 3 倍，忽略 V 变半，排除；若说碰撞数更少，与 p 增大、数密度增大矛盾，排除。'
    },
    logic: { signal: 'V 变半、p 变 3 倍＋理想气体', candidate: '理想气体状态方程/平均动能', tool: 'pV/T=常数', criterion: 'T₂/T₁=(p₂V₂)/(p₁V₁)=1.5', check: 'A 错；B 对；C 统计非个体；D 碰撞数更多' },
    steps: ['写 p₁V₁/T₁=p₂V₂/T₂', '代 p₂=3p₁、V₂=V₁/2 → T₂=1.5T₁', 'A 错：不是 3 倍；B 对：T↑平均动能↑', 'C 错：统计规律不能推每个分子', 'D 错：数密度与平均速率均增，碰撞数更多'],
    answerForm: '选择 B', answerCheck: 'T₂=1.5T₁；B 对；C/D 都是把统计量或碰撞数判反。',
    pitfalls: ['只看 p 变 3 倍，忘 V 变半', '把“平均动能增大”推成“每个分子速率都增大”', '碰撞数只由体积小就判少'],
    typeCardId: 'QT-WL-CHOICE', compositeIds: [], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-04', subject: '物理', subjectCode: 'WL', n: 4, type: '单选题', section: '选择题', sectionName: '单项选择题', maxScore: 4,
    knowledge: '电场/由 v-t 图像分析场强与电势、电势能', short: '电场×v-t图像·场强/电势能',
    toolName: 'v-t斜率→a→qE；速度→动能→电势能',
    toolChoices: [
      { name: 'v-t斜率→a→qE；速度→动能→电势能', correct: true, feedback: '斜率给加速度，F=ma=qE 给场强；速度相等则动能相等、电势能相等' },
      { name: 'v-t面积→位移→直接当电场强度', correct: false, feedback: '面积是位移，不是场强；场强要由加速度经 F=ma=qE 得到' },
      { name: '比较a、b速度大小→判电势高低', correct: false, feedback: '电势高低看电场方向（沿电场线电势降低），不是看速度大小' },
      { name: 'a、c加速度相等→电场力相等', correct: false, feedback: 'a 点 a₁=v₀/(2t₀)，c 点 a₃=v₀/t₀，加速度不等，电场力不等' }
    ],
    toolExclusions: [],
    see: ['v-t 三段折线；t₀→a 点、1.5t₀→b 点、3.5t₀→c 点', '选项问电势、场强、电势能、电场力', '出口：场强→斜率求 a；电势→电场方向；电势能→速度求动能；电场力→加速度比'],
    think: '先判题型「单选题（物理）」，锁定考法「电场×v-t图像」',
    basis: '0~2t₀ 匀加速 a₁=v₀/(2t₀)，a、b 同段→E 相等，B 错；正电荷向右加速→电场向右，沿电场线电势降低→b 比 a 低，A 错；a 点 v=v₀/2；c 点 3~4t₀ 匀减速 a₃=−v₀/t₀，3.5t₀ 时 v_c=v₀−v₀/t₀·0.5t₀=v₀/2→动能相等→电势能相等，C 对；F_a=m·v₀/(2t₀)，F_c=m·v₀/t₀，不相等，D 错。',
    basisParts: { correctFeedback: 'v-t 斜率→a→F=qE；a、c 速度相等→动能相等→电势能相等', answerCheck: 'A 方向判反；B 同段场强相等；C 对；D 加速度不等', toolName: 'v-t斜率→a→qE；速度→动能→电势能' },
    sentence: '看到 v-t 折线图和电场选项，先判复合考法「电场×v-t图像」；发现场强就问斜率求 a、再用 F=ma=qE，发现电势能就比速度；若选项拿面积当场强或把速度当电势，立即排除。',
    sentenceParts: {
      recognize: '看到带电粒子直线运动的 v-t 折线图与电场选项，先判题型「单选题（物理）」，锁定复合考法「电场×v-t图像」。',
      judge: '发现问场强就用斜率求 a 再 F=ma=qE；发现问电势能就比速度大小（动能）；发现问电势就由正电荷受力方向判电场方向。',
      exclude: '若选项用 v-t 面积求位移后直接当电场强度，排除（面积不是场强）；若把速度大小当电势高低，排除。'
    },
    logic: { signal: 'v-t 折线图＋电场/电势/电势能选项', candidate: '电场×v-t图像', tool: '斜率→a→F=qE；速度→Ek→Ep', criterion: 'a=Δv/Δt；F=ma=qE；ΔEk+ΔEp=0', check: 'A 方向错；B 同段 E 等；C 速度等；D 加速度比 1:2' },
    steps: ['0~2t₀：a₁=v₀/(2t₀)，方向向右；正电荷→E 向右→b 比 a 低（A 错）', 'a、b 都在 0~2t₀ 匀加速段→E 相等（B 错）', 'a 点 v=v₀/2；c 点 3.5t₀，v=v₀−v₀/t₀·0.5t₀=v₀/2→动能相等→电势能相等（C 对）', 'F_a=ma₁=mv₀/(2t₀)，F_c=ma₃=mv₀/t₀，不相等（D 错）'],
    answerForm: '选择 C', answerCheck: 'C 对；D 的加速度比为 1:2 不是 1:1。',
    pitfalls: ['把 v-t 面积当电场强度', '认为速度大电势高', '把 a、c 两点加速度看相等', '忽略正电荷受力方向与电场方向相同'],
    typeCardId: 'QT-WL-CHOICE', compositeIds: ['CP-WL-01'], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-05', subject: '物理', subjectCode: 'WL', n: 5, type: '单选题', section: '选择题', sectionName: '单项选择题', maxScore: 4,
    knowledge: '共点力平衡/弹簧弹力与几何关系（圆环上套球）', short: '圆环弹簧·三力平衡',
    toolName: '几何求弹簧长＋三力平衡正交分解',
    toolChoices: [
      { name: '几何求弹簧长＋三力平衡正交分解', correct: true, feedback: '几何得 L=√3R，Δx=√3R；三力平衡解得 F=mg，k=F/Δx' },
      { name: '直接用原长 2√3R 当形变量', correct: false, feedback: '形变是原长减平衡时长：2√3R−√3R=√3R' },
      { name: '把弹簧力当水平方向', correct: false, feedback: '平衡时弹簧与水平成 30°，弹力沿弹簧方向，不是水平' },
      { name: '只列重力与弹力平衡，漏支持力', correct: false, feedback: '小球还受圆环支持力 N（沿半径），三力才平衡' }
    ],
    toolExclusions: [],
    see: ['圆环半径 R、弹簧原长 2√3R、固定点与圆心等高、平衡时与水平成 30°', '问劲度系数 k', '出口：先由几何求平衡时弹簧长 L，再求形变 Δx，最后画三力平衡'],
    think: '先判题型「单选题（物理）」，锁定考法「共点力平衡/弹簧弹力与几何关系」',
    basis: '几何得 L=√3R，Δx=2√3R−√3R=√3R；球受重力 mg、环支持力 N、弹簧弹力 F=kΔx；正交分解 N cos60°=F cos30°，N sin60°=F sin30°+mg，解得 F=mg，k=F/Δx=√3mg/(3R)，C 对。',
    basisParts: { correctFeedback: '几何 L=√3R、Δx=√3R；三力平衡 F=mg；k=√3mg/(3R)', answerCheck: 'C 对；注意支持力 N 不能漏', toolName: '几何求弹簧长＋三力平衡正交分解' },
    sentence: '看到圆环上套球、弹簧与水平成 30°，先判考法「共点力平衡＋几何」；发现原长 2√3R，就先由几何求 L=√3R、Δx=√3R，再画三力平衡；若直接拿原长当形变或漏支持力，排除。',
    sentenceParts: {
      recognize: '看到竖直圆环上套小球、弹簧固定点与圆心等高且平衡时与水平成 30°，先判题型「单选题（物理）」，锁定考法「共点力平衡/弹簧弹力与几何关系」。',
      judge: '发现弹簧原长 2√3R、半径 R、夹角 30°，就先用几何求 L=√3R 与 Δx=√3R，再对球列重力、支持力、弹力三力平衡。',
      exclude: '若把原长当形变，排除（Δx=L₀−L）；若只列重力与弹力平衡漏圆环支持力 N，排除。'
    },
    logic: { signal: '圆环+弹簧+30°+求 k', candidate: '共点力平衡/弹簧弹力', tool: '几何求 L＋三力平衡', criterion: 'L=√3R，Δx=√3R；N cos60°=F cos30°，N sin60°=F sin30°+mg', check: 'F=mg；k=√3mg/(3R)' },
    steps: ['几何三角形：L/sin120°=R/sin30°→L=√3R', '形变 Δx=L₀−L=2√3R−√3R=√3R', '受力：重力 mg、环支持力 N、弹簧力 F=kΔx', '正交分解：N cos60°=F cos30°；N sin60°=F sin30°+mg', '解得 F=mg，k=F/Δx=√3mg/(3R)，选 C'],
    answerForm: '选择 C', answerCheck: 'L=√3R；Δx=√3R；F=mg；k=√3mg/(3R)≈0.577mg/R。',
    pitfalls: ['把原长当弹簧长度算形变', '漏圆环支持力', '把 30° 角用错到弹力与竖直方向', '几何关系不会用正弦定理'],
    typeCardId: 'QT-WL-CHOICE', compositeIds: [], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-06', subject: '物理', subjectCode: 'WL', n: 6, type: '单选题', section: '选择题', sectionName: '单项选择题', maxScore: 4,
    knowledge: '万有引力/椭圆轨道半长轴与周期（开普勒第三定律）', short: '椭圆卫星·开普勒第三定律',
    toolName: '万有引力反平方→半长轴→开普勒第三定律',
    toolChoices: [
      { name: '万有引力反平方→半长轴→开普勒第三定律', correct: true, feedback: 'r_p=2R、r_a=4R→a=3R；T/T₀=(a/R)^(3/2)=3√3' },
      { name: '把引力比 1/4、1/16 当半径比', correct: false, feedback: 'F∝1/r²，引力比是 1/4→r=2R；1/16→r=4R，不是半径比 1:4' },
      { name: '把近地点到地面距离当轨道半径', correct: false, feedback: '近地点引力已按地心距离算：F=GMm/r²=mg/4→r=2R' },
      { name: '直接用圆轨道周期公式代 R 当椭圆半长轴', correct: false, feedback: '椭圆用半长轴 a=3R，不能直接代 R' }
    ],
    toolExclusions: [],
    see: ['近地点引力=地面附近 1/4，远地点=1/16', '地面附近 GMm/R²=mg', '出口：由 F∝1/r² 得 r_p=2R、r_a=4R→半长轴 a=3R；再与半径 R 圆轨道周期比'],
    think: '先判题型「单选题（物理）」，锁定考法「万有引力/椭圆轨道半长轴与周期」',
    basis: 'F=GMm/r²，近地点 F=mg/4→r_p=2R；远地点 F=mg/16→r_a=4R；半长轴 a=(2R+4R)/2=3R；半径 R 圆轨道 T₀=2π√(R/g)；开普勒 (a/R)³=(T/T₀)²→T=3√3T₀=6π√(3R/g)，B 对。',
    basisParts: { correctFeedback: 'r_p=2R、r_a=4R、a=3R；T=3√3·2π√(R/g)=6π√(3R/g)', answerCheck: 'B 对；A/C/D 的根号内倍数不对', toolName: '万有引力反平方→半长轴→开普勒第三定律' },
    sentence: '看到椭圆轨道卫星给近地点/远地点引力为地面附近的 1/4、1/16，先判考法「万有引力与开普勒第三定律」；发现 F∝1/r²，就反推 r_p=2R、r_a=4R、a=3R；若把引力比当半径比，立即排除。',
    sentenceParts: {
      recognize: '看到椭圆卫星、近地点/远地点引力与地面附近比 1/4、1/16，先判题型「单选题（物理）」，锁定考法「万有引力/椭圆轨道半长轴与周期」。',
      judge: '发现引力比对应反平方半径，就先求 r_p=2R、r_a=4R，再求半长轴 a=3R，最后用开普勒第三定律与圆轨道 R 的周期比较。',
      exclude: '若把 1/4、1/16 直接当半径比或把近地点到地面距离当轨道半径，排除；若把 R 直接当半长轴，排除。'
    },
    logic: { signal: '椭圆卫星+近/远地点引力比+求周期', candidate: '万有引力/开普勒第三定律', tool: 'F∝1/r²→r；a=(r_p+r_a)/2；T²∝a³', criterion: 'r_p=2R，r_a=4R，a=3R；T=6π√(3R/g)', check: 'T₀=2π√(R/g)；比值 3√3' },
    steps: ['地面附近 GMm/R²=mg→GM=gR²', '近地点 GMm/r_p²=mg/4→r_p=2R', '远地点 GMm/r_a²=mg/16→r_a=4R', '半长轴 a=(2R+4R)/2=3R', '圆轨道 R：GMm/R²=m(4π²/T₀²)R→T₀=2π√(R/g)', '开普勒 (3R)³/T²=R³/T₀²→T=3√3T₀=6π√(3R/g)，选 B'],
    answerForm: '选择 B', answerCheck: 'a=3R；T/T₀=3√3；T₀=2π√(R/g)→T=6π√(3R/g)。',
    pitfalls: ['把引力比当半径比', '把近地点高度当地心距离', '忘记将椭圆半长轴与圆轨道半径比较', '开普勒公式指数用反'],
    typeCardId: 'QT-WL-CHOICE', compositeIds: [], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-07', subject: '物理', subjectCode: 'WL', n: 7, type: '单选题', section: '选择题', sectionName: '单项选择题', maxScore: 4,
    knowledge: '电磁感应/导体棒切割磁感线（动量定理求位移）', short: '电磁感应·动量定理求位移',
    toolName: '动量定理＋分段磁通量/电荷量求位移',
    toolChoices: [
      { name: '动量定理＋分段磁通量/电荷量求位移', correct: true, feedback: '变力冲量用动量定理；q=ΔΦ/(3R)；ΔΦ=3BL²+BL(x−L)' },
      { name: '全程用同一个 B 算安培力冲量', correct: false, feedback: '过 cd 后 abcd 区磁场变 3B，ΔΦ 必须分段算' },
      { name: '用动能定理求位移，忽略安培力变力做功', correct: false, feedback: '安培力随速度变化，中学不能直接写 F·x；应走动量定理+电荷量' },
      { name: '忽略导体棒电阻 2R，电荷量用 ΔΦ/R', correct: false, feedback: '回路总电阻 R+2R=3R，q=ΔΦ/(3R)' }
    ],
    toolExclusions: [],
    see: ['导体棒初速度 4B²L³/(mR)，过 cd 后 abcd 区磁场变 3B 并保持，求最终静止位置离起点距离', '变力冲量→动量定理；电荷量 q=ΔΦ/(R+2R)', '出口：分段算 ΔΦ=3BL²+BL(x−L)，再代 BLq=mv₀'],
    think: '先判复合考法「电磁感应×动量定理」',
    basis: 'q=IΔt=ΔΦ/(3R)，ΔΦ=3BL²+BL(x−L)=2BL²+BLx；安培力冲量大小 BLq=mv₀；代 v₀=4B²L³/(mR) 得 BL·(2BL²+BLx)/(3R)=4B²L³/R→2L+x=12L→x=10L，B 对。',
    basisParts: { correctFeedback: '变力冲量→动量定理；q=ΔΦ/(3R)；ΔΦ=3BL²+BL(x−L)', answerCheck: '解 x=10L，选 B；总电阻 3R 不能漏', toolName: '动量定理＋分段磁通量/电荷量求位移' },
    sentence: '看到导体棒在导轨上减速到静止、磁场还从 B 变到 3B，先判复合考法「电磁感应×动量定理」；发现安培力是变力，就走动量定理和电荷量 q=ΔΦ/(3R)；若想全程用同一个 B 或动能定理，立即排除。',
    sentenceParts: {
      recognize: '看到导轨导体棒、给定初速度、过 cd 后磁场变 3B、求最终静止位置，先判题型「单选题（物理）」，锁定复合考法「电磁感应×动量定理」。',
      judge: '发现安培力随速度变化、求位移，就用动量定理 BLq=mv₀，并用 q=ΔΦ/(3R) 与分段磁通量 ΔΦ=3BL²+BL(x−L) 联立。',
      exclude: '若全程用同一个 B、漏导体棒 2R 写成 ΔΦ/R、或用动能定理处理变力做功，均排除，改走动量定理+电荷量。'
    },
    logic: { signal: '导体棒+分段磁场+求静止位置', candidate: '电磁感应×动量定理', tool: '动量定理+电荷量', criterion: 'q=ΔΦ/(3R)，ΔΦ=3BL²+BL(x−L)，BLq=mv₀', check: '总电阻 3R；解得 x=10L' },
    steps: ['设最终位置离起点 x', '分段算磁通量变化：ΔΦ=3BL²+BL(x−L)=2BL²+BLx', '电荷量 q=ΔΦ/(R+2R)=ΔΦ/(3R)', '对棒用动量定理：BLq=mv₀', '代 v₀=4B²L³/(mR)：B²L²(2L+x)/(3R)=4B²L³/R', '解得 x=10L，选 B'],
    answerForm: '选择 B', answerCheck: 'x=10L；总电阻 3R；ΔΦ 中 3BL² 与 BL(x−L) 均计入。',
    pitfalls: ['全程用 B 算安培力冲量', '漏导体棒电阻 2R', 'ΔΦ 漏 3B 区域或面积起点', '用动能定理写安培力做功'],
    typeCardId: 'QT-WL-CHOICE', compositeIds: ['CP-WL-05'], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-08', subject: '物理', subjectCode: 'WL', n: 8, type: '多选题', section: '选择题', sectionName: '多项选择题', maxScore: 4,
    knowledge: '理想变压器/多副线圈、功率与电流有效值最大值', short: '变压器·多副线圈与有效值',
    toolName: '交流电有效值＋理想变压器电压比与功率守恒',
    toolChoices: [
      { name: '交流电有效值＋理想变压器电压比与功率守恒', correct: true, feedback: 'U₁=100V；单匝 n₃=1→n₁=50；P=11W；I₁=0.11A 有效，最大值 0.11√2 A' },
      { name: '忽略单匝副线圈，认为 n₁ 不能求', correct: false, feedback: '乙接在单匝副线圈，n₃=1 已知，可求 n₁=50' },
      { name: '把角频率 100π 直接当频率 100 Hz', correct: false, feedback: 'f=ω/(2π)=50 Hz，不是 100 Hz' },
      { name: '把原线圈电流有效值 0.11 A 当最大值', correct: false, feedback: '最大值是有效值的 √2 倍：0.11√2 A≈0.156 A' }
    ],
    toolExclusions: [],
    see: ['u=100√2sin100πt→U₁=100V、f=50Hz', '一个副线圈 220V/10W；另一个单匝副线圈 2V/1W 且两灯正常发光', '出口：单匝→n₃=1，U₁/U₃=n₁/n₃ 求 n₁；输出功率相加；原线圈电流先有效值再乘 √2'],
    think: '先判题型「多选题（物理）」，锁定复合考法「交流电描述×理想变压器多副线圈」',
    basis: 'U₁=100V，f=ω/(2π)=50Hz，B 错；n₁/1=100/2→n₁=50，A 对；P₁=P₂+P₃=10+1=11W，C 对；I₁=P/U₁=0.11A（有效值），I_m=0.11√2A≈0.156A，D 错。答案 AC。',
    basisParts: { correctFeedback: 'U₁=100V；n₁=50；P=11W；I_m=0.11√2A', answerCheck: 'AC 对；B 频率错；D 有效值/最大值混', toolName: '交流电有效值＋理想变压器电压比与功率守恒' },
    sentence: '看到交流表达式和两个副线圈灯泡，先判复合考法「交流电描述×理想变压器多副线圈」；发现单匝副线圈，就取 n₃=1 求 n₁；发现两灯正常发光，就把功率相加；若把有效值当最大值，立即排除。',
    sentenceParts: {
      recognize: '看到 u=100√2sin100πt、两个副线圈灯泡和“单匝副线圈”，先判题型「多选题（物理）」，锁定复合考法「交流电描述×理想变压器多副线圈」。',
      judge: '发现求原线圈匝数就用单匝 n₃=1 和 U₁/U₃=n₁/n₃；发现求输入功率就两灯额定功率相加；发现求最大电流就先求有效值 I₁=P/U₁ 再乘 √2。',
      exclude: '若说 n₁ 不能求，忽略“单匝”条件，排除；若把频率写成 100Hz 或把 0.11A 当最大值，排除。'
    },
    logic: { signal: '交流表达式+多副线圈+单匝+灯泡额定值', candidate: '交流电描述×理想变压器多副线圈', tool: '有效值/频率+匝比+功率守恒', criterion: 'U₁=100V，f=50Hz，n₁=50，P=11W，I_m=0.11√2A', check: 'A/C 对；B/D 错' },
    steps: ['U₁=100√2/√2=100V；ω=100π→f=50Hz（B 错）', '单匝副线圈 U₃=2V、n₃=1：n₁/1=100/2→n₁=50（A 对）', '两灯正常发光：P₁=10+1=11W（C 对）', 'I₁=P/U₁=0.11A（有效值）；I_m=√2I₁≈0.156A（D 错）', '选 AC'],
    answerForm: '选择 AC', answerCheck: 'AC；B 错在频率 50Hz；D 错在把有效值当最大值。',
    pitfalls: ['把 ω 当频率', '忽略单匝条件', '只算一个灯泡功率', '有效值与最大值混用'],
    typeCardId: 'QT-WL-MULTI', compositeIds: ['CP-WL-06'], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-09', subject: '物理', subjectCode: 'WL', n: 9, type: '多选题', section: '选择题', sectionName: '多项选择题', maxScore: 4,
    knowledge: '竖直圆环内圆周运动/机械能与对称性、向心力与支持力', short: '圆环双球·机械能与向心力',
    toolName: '机械能守恒＋向心力＋半圈时间对称性',
    toolChoices: [
      { name: '机械能守恒＋向心力＋半圈时间对称性', correct: true, feedback: '甲到最低 √6gR；乙初速 √6gR；半圈同时间→周期等；非匀速→不总过圆心；对环合力恒不为 0' },
      { name: '把圆环内运动当匀速圆周运动', correct: false, feedback: '重力做功，速率随位置变，不是匀速' },
      { name: '半圈时间相同就外推任意时刻连线过圆心', correct: false, feedback: '除端点外速率不同、转角不同，连线不总过圆心' },
      { name: '任意时刻两球对环作用力等大反向，合力为零', correct: false, feedback: '质量不同、支持力不同；不在同一直线时更不可能抵消' }
    ],
    toolExclusions: [],
    see: ['内壁光滑圆环、甲从最高点以 √(2gR) 向右、乙从最低点向左；甲第一次到最低点时乙恰好第一次到最高点', '出口：先算甲到最低点速度 √(6gR)；由“恰好半圈同时”推乙到最高点速度 √(2gR)，再逆推乙初速；逐项看周期、共线、支持力'],
    think: '先判题型「多选题（物理）」，锁定复合考法「竖直圆环圆周运动×机械能守恒×向心力」',
    basis: '甲：½mv₀²+2mgR=½mv₁²→v₁=√(6gR)；乙：½·2m v₀₂²=2mg·2R+½·2m(√(2gR))²→v₀₂=√(6gR)，A 错；半圈时间相同→周期相同，B 对；除端点外速率不同→转角不同→连线不总过圆心，C 错；端点支持力 7mg/2mg/14mg 不等，其他位置不共线→合力恒不为 0，D 对。答案 BD。',
    basisParts: { correctFeedback: '甲最低 √6gR；乙初速 √6gR；半圈同时间→周期等；非匀速→不总共线；合力恒不为 0', answerCheck: 'BD 对；A 错 3√gR；C 错在“任意时刻”', toolName: '机械能守恒＋向心力＋半圈时间对称性' },
    sentence: '看到竖直光滑圆环内两个不同质量小球从最高/最低点出发，先判复合考法「圆周运动×机械能守恒×向心力」；发现半圈时间相同，先判周期相等；若说“任意时刻连线过圆心”或“对环合力为零”，用非匀速与质量不同排除。',
    sentenceParts: {
      recognize: '看到竖直光滑圆环、甲从最高点/乙从最低点同时出发、甲到最低点时乙恰好到最高点，先判题型「多选题（物理）」，锁定复合考法「竖直圆环圆周运动×机械能守恒×向心力」。',
      judge: '发现求乙初速就用机械能守恒和端点速度；发现判断周期就用半圈时间相同；发现判断任意时刻共线/对环合力，就检查速率与支持力是否随位置同步。',
      exclude: '若把圆环内运动当匀速圆周，排除；若由半圈时间相同直接外推任意时刻连线过圆心，排除；若说对环合力恒为零，与质量不同/不共线矛盾，排除。'
    },
    logic: { signal: '光滑竖直圆环+两球端点出发+半圈同时', candidate: '竖直圆环圆周运动×机械能守恒×向心力', tool: '机械能守恒+向心力+对称性', criterion: 'v甲底=√6gR；v乙初=√6gR；半圈同时间→T等；非匀速→不总共线；支持力端点不等', check: 'BD 对；A/C 错' },
    steps: ['甲最高→最低：½mv₀²+2mgR=½mv₁²→v₁=√(6gR)', '乙最低→最高：½·2m v₀₂²=2mg·2R+½·2m(√(2gR))²→v₀₂=√(6gR)（A 错）', '两球均半圈且同时→周期相同（B 对）', '除端点外速率不同→角位移不同步→连线不总过圆心（C 错）', '端点支持力：甲最低 7mg、最高 mg；乙最高 2mg、最低 14mg，不相同；一般位置不共线→合力恒不为 0（D 对）', '选 BD'],
    answerForm: '选择 BD', answerCheck: 'BD；A 的 3√gR 错；C 的“任意时刻”错。',
    pitfalls: ['把圆环内运动当匀速', '半圈对称外推到任意时刻', '向心力方程漏重力项', '认为两球对环作用力总等大反向'],
    typeCardId: 'QT-WL-MULTI', compositeIds: ['CP-WL-07'], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-10', subject: '物理', subjectCode: 'WL', n: 10, type: '多选题', section: '选择题', sectionName: '多项选择题', maxScore: 4,
    knowledge: '平抛/斜抛运动的包络（安全抛物线）与落到圆弧的最小速率', short: '斜抛落圆弧·最小速率',
    toolName: '抛体分解＋机械能＋圆弧几何＋均值不等式',
    toolChoices: [
      { name: '抛体分解＋机械能＋圆弧几何＋均值不等式', correct: true, feedback: '把最小 v 转成最小 h；联立圆弧 h²+x²=R² 消 θ；h(t) 用均值不等式取最小' },
      { name: '把斜抛当平抛，直接 t=√(2R/g)', correct: false, feedback: '初速度方向未知，可能斜上抛；只有取等时才得 t=√(2R/g)，不能先假设平抛' },
      { name: '认为最小速率落点在圆弧最低点', correct: false, feedback: '机械能 v²=v₀²+2gh；最小 v 对应最小 h，不是最大 h' },
      { name: '认为最小速率对应 45° 斜抛', correct: false, feedback: '解得 sinθ=1/2→θ=30°，不是 45°' }
    ],
    toolExclusions: [],
    see: ['从 O 点以 v₀=√(2gR)/2 向圆弧山沟抛物资，要求落到圆弧上速率最小', '速率由机械能：v²=v₀²+2gh，最小 v 等价于最小下落高度 h', '出口：设初速度与水平夹角 θ，写 x=v₀cosθ·t、h=−v₀sinθ·t+½gt²，再用 h²+x²=R² 消 θ'],
    think: '先判题型「多选题（物理）」，锁定复合考法「抛体运动×圆弧约束×最小速率」',
    basis: '消元得 h=¼gt²+R²/(gt²)−R/2；均值不等式 gt²=2R⇒t=√(2R/g)、h_min=R/2；v_min=√(v₀²+2gh_min)=√(gR/2+gR)=√(6gR)/2；代入得 sinθ=1/2→θ=30°。AD 对，BC 错。',
    basisParts: { correctFeedback: 'v²=v₀²+2gh→最小 v 对应最小 h；h(t)=¼gt²+R²/(gt²)−R/2；均值不等式取 t=√(2R/g)，h_min=R/2', answerCheck: 'AD 对；B θ=30°不是 45°；C h=R/2 不是 √2R/2', toolName: '抛体分解＋机械能＋圆弧几何＋均值不等式' },
    sentence: '看到从 O 点斜抛落圆弧、问最小速率，先判复合考法「抛体运动×圆弧约束×最小速率」；发现速率由高度决定，就把最小 v 转成最小 h；联立圆弧 h²+x²=R² 消 θ 得 h(t)，再用均值不等式取临界。',
    sentenceParts: {
      recognize: '看到从 O 点向 1/4 圆弧山沟抛物资、要求落到圆弧上速率最小，先判题型「多选题（物理）」，锁定复合考法「抛体运动×圆弧约束×最小速率」。',
      judge: '发现 v²=v₀²+2gh，就把“最小速率”转成“最小下落高度 h”；发现落点在圆弧上，就写 h²+x²=R²，与抛体参数方程联立消 θ。',
      exclude: '若一开始把斜抛当平抛，排除（初速度方向未知）；若认为最小速率在圆弧最低点，与 v²随 h 增大矛盾，排除；若说 θ=45°，与解出 θ=30°矛盾，排除。'
    },
    logic: { signal: '抛体+圆弧落点+最小速率', candidate: '抛体运动×圆弧约束×最小速率', tool: '抛体分解+机械能+均值不等式', criterion: 'h=¼gt²+R²/(gt²)−R/2；gt²=2R→h_min=R/2；v_min=√(6gR)/2；θ=30°', check: 'AD 对；B/C 错' },
    steps: ['设初速度与水平夹角 θ：x=v₀cosθ·t，−h=v₀sinθ·t−½gt²', '消 θ：x²+(h−½gt²)²=(v₀t)²，再用 x²+h²=R²', '整理得 h=¼gt²+R²/(gt²)−R/2', '均值不等式：¼gt²=R²/(gt²)→gt²=2R→t=√(2R/g)，h_min=R/2', 'v_min=√(v₀²+2gh_min)=√(gR/2+gR)=√(6gR)/2', '代回得 sinθ=1/2→θ=30°', '选 AD'],
    answerForm: '选择 AD', answerCheck: 'AD；B 错在 45°；C 错在高度差 √2R/2。',
    pitfalls: ['默认平抛', '把最小速率当最大高度', '均值不等式取等条件写错', '45° 抛射角惯性套用'],
    typeCardId: 'QT-WL-MULTI', compositeIds: ['CP-WL-02'], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-11', subject: '物理', subjectCode: 'WL', n: 11, type: '实验题', section: '非选择题', sectionName: '实验题', maxScore: 8,
    knowledge: '实验：测量铅笔芯电阻率（螺旋测微器读数、ρ 表达式、图像求值、误差分析）', short: '测电阻率·读数/图像/误差',
    toolName: '螺旋测微器读数＋伏安法＋电阻定律＋U–IL 斜率',
    toolChoices: [
      { name: '螺旋测微器读数＋伏安法＋电阻定律＋U–IL 斜率', correct: true, feedback: 'd=0.500mm；ρ=πUd²/(4IL)；k=4ρ/(πd²)→ρ≈6.4×10⁻⁶Ω·m；内阻不影响 U/I' },
      { name: '螺旋测微器只读固定刻度，漏可动刻度估读', correct: false, feedback: '还要看可动刻度：0.0×0.01mm，且要保留估读位 0.500mm' },
      { name: '把直径 d 直接平方当截面积 S，不乘 π/4', correct: false, feedback: 'S=π(d/2)²=πd²/4，不能漏 π/4' },
      { name: '把 U–IL 图线斜率直接当电阻率 ρ', correct: false, feedback: 'U=(4ρ/(πd²))·IL，斜率 k=4ρ/(πd²)，ρ=πd²k/4' }
    ],
    toolExclusions: [],
    see: ['实验：铅笔芯电阻率，电压表接 B、P 两端，电流表串联，绘 U–IL 图', '出口：d 读固定刻度+可动刻度×0.01；R=U/I；R=ρL/S，S=πd²/4；图像斜率 k=4ρ/(πd²)'],
    think: '先判题型「实验题（物理）」，锁定考法「测量铅笔芯电阻率」',
    basis: '（1）d=0.5mm+0.0×0.01mm=0.500mm；（2）ρ=πUd²/(4IL)；（3）图线取 (70×10⁻³,2.3)，k≈32.9Ω·m，ρ=πd²k/4≈6.4×10⁻⁶Ω·m；（4）电池内阻变化不影响 U/I 测电阻，填“无”。',
    basisParts: { correctFeedback: 'd=0.500mm；ρ=πUd²/(4IL)；k=4ρ/(πd²)；ρ≈6.4×10⁻⁶Ω·m；无影响', answerCheck: '读数估读位、S=πd²/4、斜率换算、误差方向四项', toolName: '螺旋测微器读数＋伏安法＋电阻定律＋U–IL 斜率' },
    sentence: '看到测铅笔芯电阻率实验，先判题型「实验题（物理）」；发现螺旋测微器，就读固定刻度+可动刻度×0.01 并保留估读；发现 U–IL 图，就写斜率 k=4ρ/(πd²) 再反解 ρ；若把斜率直接当 ρ，立即排除。',
    sentenceParts: {
      recognize: '看到测铅笔芯电阻率、螺旋测微器、电压表接 B/P、U–IL 图像，先判题型「实验题（物理）」，锁定考法「测电阻率」。',
      judge: '发现读数就用固定刻度+可动刻度×0.01；发现求 ρ 表达式就用 R=U/I 与 R=ρL/S 联立；发现图像求值就取点算斜率 k 再用 ρ=πd²k/4。',
      exclude: '若读数漏估读位、截面积漏 π/4、把 U–IL 斜率直接当 ρ，均排除，回到原理式重列。'
    },
    logic: { signal: '电阻率实验+螺旋测微器+U–IL图', candidate: '实验：测量铅笔芯电阻率', tool: '读数+电阻定律+图像斜率', criterion: 'd=0.500mm；ρ=πUd²/(4IL)；k=4ρ/(πd²)', check: '估读位、π/4、斜率取点、误差结论' },
    steps: ['（1）固定刻度露 0.5mm，可动刻度 0.0×0.01mm→d=0.500mm', '（2）R=U/I=ρL/S，S=πd²/4→ρ=πUd²/(4IL)', '（3）U=(4ρ/(πd²))IL，k=2.3/(70×10⁻³)≈32.9；ρ=3.14×(5.00×10⁻⁴)²×32.9/4≈6.4×10⁻⁶Ω·m', '（4）电池内阻变化只改变电流/电压分配，U/I 仍为该段电阻→无影响'],
    answerForm: '（1）0.500（2）πUd²/(4IL)（3）6.4×10⁻⁶（4）无',
    answerCheck: 'd=0.500mm；ρ=πUd²/(4IL)；6.4×10⁻⁶Ω·m；无。',
    pitfalls: ['读数漏估读', '截面积忘 π/4', '图线取点或单位换算错', '把内阻影响判“有”'],
    typeCardId: 'QT-WL-EXPLAB', compositeIds: [], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-12', subject: '物理', subjectCode: 'WL', n: 12, type: '实验题', section: '非选择题', sectionName: '实验题', maxScore: 9,
    knowledge: '实验：验证牛顿第二定律（光电门测加速度、平衡摩擦、图像分析）', short: '验证牛二·光电门/平衡摩擦',
    toolName: '平衡摩擦力＋整体法牛二＋光电门测速',
    toolChoices: [
      { name: '平衡摩擦力＋整体法牛二＋光电门测速', correct: true, feedback: '两遮光时间近似相等→匀速→平衡摩擦力；整体合外力 2nm₀g；a=(v₂²−v₁²)/(2s)' },
      { name: '认为必须满足钩码质量远小于小车质量', correct: false, feedback: '本实验对整体列式，钩码质量不必远小于小车质量' },
      { name: '把遮光时间 t 直接当速度 v', correct: false, feedback: '遮光条宽 d，经过光电门速度 v=d/t' },
      { name: '把两光电门时间近似相等当作平衡摩擦力过度', correct: false, feedback: '时间近似相等=速度相等=匀速，正是平衡摩擦力' }
    ],
    toolExclusions: [],
    see: ['验证牛顿第二定律，左右各10个钩码，从左侧取 n 个挂到右侧；光电门1、2遮光时间 t₁、t₂', '出口：步骤ⅱ调导轨使两遮光时间近似相等→平衡摩擦力；整体受力 2nm₀g，总质量 m+20m₀'],
    think: '先判题型「实验题（物理）」，锁定考法「验证牛顿第二定律」',
    basis: '（1）两遮光时间近似相等→匀速→平衡摩擦力；（2）整体法：2nm₀g=(m+20m₀)a→a=2nm₀g/(m+20m₀)；（3）v₁=d/t₁、v₂=d/t₂，v₂²−v₁²=2as→a=d²/(2s)(1/t₂²−1/t₁²)；（4）a–n 过原点→正比；（5）不过原点→平衡摩擦力不恰当，选 B。',
    basisParts: { correctFeedback: '平衡摩擦力；a=2nm₀g/(m+20m₀)；a=d²/(2s)(1/t₂²−1/t₁²)；正比；B', answerCheck: '整体总质量 m+20m₀；光电门速度 d/t；图像过原点→正比', toolName: '平衡摩擦力＋整体法牛二＋光电门测速' },
    sentence: '看到光电门验证牛顿第二定律、左右各10个钩码，先判题型「实验题（物理）」；发现步骤ⅱ两遮光时间近似相等，就判平衡摩擦力；发现取 n 个钩码移到右侧，就用整体法写合外力 2nm₀g、总质量 m+20m₀；若认为必须钩码远小于小车，排除。',
    sentenceParts: {
      recognize: '看到验证牛顿第二定律、光电门1/2、左右各挂10个钩码，先判题型「实验题（物理）」，锁定考法「验证牛顿第二定律」。',
      judge: '发现步骤ⅱ两遮光时间近似相等，就判“匀速→平衡摩擦力”；发现取 n 个钩码从左移到右，就用整体法：合外力 2nm₀g、总质量 m+20m₀；发现 a–n 图像不过原点，就查平衡摩擦力。',
      exclude: '若认为钩码质量必须远小于小车质量，排除（整体法不要求）；若把遮光时间当速度，排除（v=d/t）。'
    },
    logic: { signal: '光电门+左右各10钩码+取n个移动+a–n图', candidate: '实验：验证牛顿第二定律', tool: '平衡摩擦+整体法+光电门测速', criterion: 'a=2nm₀g/(m+20m₀)；a=d²/(2s)(1/t₂²−1/t₁²)', check: '时间近似相等→平衡摩擦；过原点→正比；不过原点→B' },
    steps: ['（1）遮光时间近似相等→速度相等→匀速→平衡摩擦力', '（2）整体：左10−n、右10+n，净拉力 2nm₀g；总质量 m+20m₀→a=2nm₀g/(m+20m₀)', '（3）v₁=d/t₁，v₂=d/t₂；v₂²−v₁²=2as→a=d²/(2s)(1/t₂²−1/t₁²)', '（4）a 与 n 成正比→a 与合外力成正比', '（5）图像不过原点→平衡摩擦力不恰当→B'],
    answerForm: '（1）平衡摩擦力（2）2nm₀g/(m+20m₀)（3）d²/(2s)(1/t₂²−1/t₁²)（4）正比（5）B',
    answerCheck: '整体总质量 m+20m₀；光电门速度 d/t；图像过原点→正比；不过原点→B。',
    pitfalls: ['认为必须钩码质量远小于小车质量', '整体质量漏 20m₀', '把遮光时间当速度', '平衡摩擦目的答偏'],
    typeCardId: 'QT-WL-EXPLAB', compositeIds: [], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-13', subject: '物理', subjectCode: 'WL', n: 13, type: '计算题', section: '非选择题', sectionName: '计算题', maxScore: 9,
    knowledge: '机械波/波形图判断传播方向、波长周期与质点振动时间', short: '机械波·波形/传播方向/时间',
    toolName: '同侧法判波向＋波形图读λ＋平移法/周期求时间',
    toolChoices: [
      { name: '同侧法判波向＋波形图读λ＋平移法/周期求时间', correct: true, feedback: 'P 向下→波沿 −x；λ=2×(11−5)=12m；T=λ/v=6s；第一次 1s+半周期 3s=4s' },
      { name: '把质点振动方向直接当波传播方向', correct: false, feedback: 'P 沿 −y 振动，波沿 −x 传播，方向不同；要用同侧法/上下坡法' },
      { name: '把 x=5m 到 11m 当半个波长，λ 算成 6m', correct: false, feedback: 'x=5m、11m 都处于平衡位置且中间隔一个波谷，是半个波长→λ=12m' },
      { name: 'P 第二次到平衡位置只算第一次 1s', correct: false, feedback: '第一次后还要再经过半个周期 T/2=3s，共 4s' }
    ],
    toolExclusions: [],
    see: ['t=0 波形图；x=3m 处 P 振动沿 −y；x=5m、x=11m 均处于平衡位置', '出口：同侧法由 P 向下判波向；相邻同相平衡位置间隔为半波长→λ；λ=vT；平移法找第一次，再加 T/2 找第二次'],
    think: '先判题型「计算题（物理）」，锁定考法「机械波/波形图判断传播方向、波长周期与质点振动时间」',
    basis: 'P 向下→波沿 x 负方向；λ=2×(11−5)=12m；T=λ/v=12/2=6s；x=5m 平衡状态传到 x=3m 需 Δx/v=2/2=1s（第一次），第二次再加 T/2=3s→4s。',
    basisParts: { correctFeedback: '波沿 −x；λ=12m；T=6s；t₂=1+3=4s', answerCheck: '波向、λ、T、第二次时间四项', toolName: '同侧法＋波形图＋平移法' },
    sentence: '看到波形图＋某质点振动方向＋求第二次到平衡位置，先判题型「计算题（物理）」；发现 P 沿 −y 振动，就用同侧法判波沿 −x；发现 x=5m、11m 均在平衡位置，就读出半波长→λ=12m；求第二次时间，就先找第一次再 T/2。',
    sentenceParts: {
      recognize: '看到 t=0 波形图、P 点振动方向和“第二次到达平衡位置”，先判题型「计算题（物理）」，锁定考法「机械波/波形图与质点振动时间」。',
      judge: '发现给质点振动方向就先用同侧法判波向；发现给两个平衡位置就由间距读半波长求 λ，再由 v=λ/T 求 T；发现“第二次”就先平移找第一次再加 T/2。',
      exclude: '若把质点振动方向当波传播方向，排除；若把第二次直接当第一次，排除。'
    },
    logic: { signal: '波形图+质点振动方向+第二次到平衡位置', candidate: '机械波/波形图与周期', tool: '同侧法+λ=vT+平移法', criterion: 'P 向下→波沿 −x；λ=2×(11−5)=12m；T=6s；t₂=1+T/2=4s', check: '方向、λ、T、第二次时间' },
    steps: ['（1）P 沿 −y 振动，用同侧法得波沿 x 负方向传播', '（2）x=5m 与 x=11m 均平衡位置，间隔半波长：λ=2×(11−5)=12m', '（3）T=λ/v=12/2=6s', '（4）第一次：x=5m 处平衡状态传到 P（3m）：Δt₁=(5−3)/2=1s', '（5）第二次：Δt₂=Δt₁+T/2=1+3=4s'],
    answerForm: '（1）沿 x 负方向，λ=12m，T=6s（2）4s',
    answerCheck: '波向 −x；λ=12m；T=6s；t₂=4s。',
    pitfalls: ['波向判反', 'λ 读成 6m', '第二次只算第一次', '把 T/2 写成 T'],
    typeCardId: 'QT-WL-CALC', compositeIds: [], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-14', subject: '物理', subjectCode: 'WL', n: 14, type: '计算题', section: '非选择题', sectionName: '计算题', maxScore: 16,
    knowledge: '带电粒子在电场中的加速与有界磁场中的圆周运动/几何关系', short: '电场加速·有界磁场·对称返回',
    toolName: '电场加速＋有界磁场圆周几何＋类斜抛与对称性',
    toolChoices: [
      { name: '电场加速＋有界磁场圆周几何＋类斜抛与对称性', correct: true, feedback: 'v₀=√(25qEr/(6m))；r₀=5r/4→B=√(8mE/(3qr))；出磁场后电场类斜抛，x₀=−4r→第二次出射 (0,−r)' },
      { name: '把磁场中轨迹当直线，直接用几何线段', correct: false, feedback: '磁场中做圆周运动，必须找圆心/半径 r₀ 的几何三角形' },
      { name: '几何关系把 r₀ 写成 r', correct: false, feedback: 'r₀+√(r₀²−r²)=2r→r₀=5r/4，不是 r' },
      { name: '把第二次出磁场点直接当 N 的对称点', correct: false, feedback: '要经电场类斜抛求第二次入磁场 (−2r,0)，再由轨迹关于 y 轴对称得 (0,−r)' }
    ],
    toolExclusions: [],
    see: ['y>0 匀强电场竖直向下，粒子从 M(0,25r/12) 静止释放；y<0 半圆空洞无场，外面磁场向里；第一次从 N(2r,0) 射出', '第一问：qE/m 加速；第二问：入磁场点 (0,−r)、出磁场点 N(2r,0)→轨迹圆与半圆边界几何；第三问：出磁场后进电场做类斜抛，再入磁场对称'],
    think: '先判题型「计算题（物理）」，锁定复合考法「电场加速×有界磁场圆周×对称返回」',
    basis: '（1）a=qE/m，y=25r/12，v₀²=2ay→v₀=√(25qEr/(6m))；（2）r₀+√(r₀²−r²)=2r→r₀=5r/4；B=mv₀/(qr₀)=√(8mE/(3qr))；（3）出磁场速度分量 v_x=−4v₀/5、v_y=3v₀/5；电场时间 t=2v_y/(qE/m)=6mv₀/(5qE)，x₀=v_xt=−4r；第二次入磁场 (−2r,0)，轨迹关于 y 轴对称→第二次出磁场 (0,−r)。',
    basisParts: { correctFeedback: 'v₀=√(25qEr/(6m))；r₀=5r/4；B=√(8mE/(3qr))；x₀=−4r；对称→(0,−r)', answerCheck: '半径几何、B 表达式、电场类斜抛、对称性', toolName: '电场加速＋有界磁场圆周几何＋类斜抛与对称性' },
    sentence: '看到电场静止释放→进入有界磁场→第一次射出→求第二次出射，先判题型「计算题（物理）」，锁定复合考法「电场加速×有界磁场圆周×对称返回」；发现第一问求速度就用匀加速；发现第二问求 B 就找轨迹圆与半圆边界的几何三角形；发现第三问就出磁场速度分解进电场类斜抛，再用轨迹对称性。',
    sentenceParts: {
      recognize: '看到粒子在 y>0 电场静止释放、y<0 有半圆空洞与外侧磁场、第一次从 N 射出，先判题型「计算题（物理）」，锁定复合考法「电场加速×有界磁场圆周×对称返回」。',
      judge: '发现求第一次入磁场速度就用 qE=ma 与 v₀²=2ay；发现求 B 就用入/出磁场两点和半圆边界列 r₀ 的几何关系；发现求第二次出射坐标就先求电场类斜抛的水平位移，再用轨迹关于 y 轴对称。',
      exclude: '若把磁场中轨迹当直线、把 r₀ 写成 r、或直接把 N 的对称点当第二次出射点，均排除，回到分段物理规律。'
    },
    logic: { signal: '电场加速+有界磁场圆周+第二次出射坐标', candidate: '电场加速×有界磁场圆周×对称返回', tool: '匀加速+圆周几何+类斜抛对称', criterion: 'v₀²=2ay；r₀=5r/4；B=√(8mE/(3qr))；x₀=−4r；对称 (0,−r)', check: '半圆半径 r 与轨迹半径 r₀ 几何；坐标正负；轨迹关于 y 轴对称' },
    steps: ['（1）qE=ma，y=25r/12；v₀²=2ay→v₀=√(25qEr/(6m))', '（2）第一次入磁场 (0,−r)，出磁场 N(2r,0)；设半径 r₀，几何 r₀+√(r₀²−r²)=2r→r₀=5r/4', '（3）qv₀B=mv₀²/r₀→B=mv₀/(qr₀)=√(8mE/(3qr))', '（4）第一次出磁场：cosθ=r/r₀=4/5，sinθ=3/5；v_x=−4v₀/5，v_y=3v₀/5', '（5）电场类斜抛：t=2v_y/a=6mv₀/(5qE)；x₀=v_xt=−4r；再入磁场 (−2r,0)', '（6）由对称性，第二次出磁场为 (0,−r)'],
    answerForm: '（1）√(25qEr/(6m))（2）√(8mE/(3qr))（3）(0,−r)',
    answerCheck: '三问结果与官方答案一致；第（2）问等价形式 2√6/3·√(Em/(qr)) 也对。',
    pitfalls: ['磁场轨迹当直线', '半径几何漏 √(r₀²−r²)', '速度分量正负号错', '第二次出射直接猜对称点'],
    typeCardId: 'QT-WL-CALC', compositeIds: ['CP-WL-03'], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  },
  {
    id: 'GK2026-WL-15', subject: '物理', subjectCode: 'WL', n: 15, type: '计算题', section: '非选择题', sectionName: '计算题', maxScore: 18,
    knowledge: '机械能与动量/弹性正碰、斜面往返与多次碰撞的条件分析', short: '弹性碰撞·斜面往返·多碰撞条件',
    toolName: '弹性正碰＋斜面往返＋分段临界讨论',
    toolChoices: [
      { name: '弹性正碰＋斜面往返＋分段临界讨论', correct: true, feedback: 'v甲=(1−k)v₀/(1+k)、v乙=2v₀/(1+k)；分 0<k<1、k=1、1<k<3、k>3 四段，按谁滑上斜面/谁先追上列临界不等式' },
      { name: '只讨论 0<k<1，漏掉 k>1 的分支', correct: false, feedback: 'k>1 时甲向左，还分“乙滑右斜面返回追甲”和“甲滑左斜面返回追乙”两段' },
      { name: '把斜面上往返时间写成 2v/g，漏 sin30°', correct: false, feedback: '斜面上 a=g sin30°=g/2，往返时间 2v/a=4v/g' },
      { name: '把“第二次碰撞前只有一个物块滑上倾斜轨道”理解成两个都滑上', correct: false, feedback: '题意是“只有一个滑上过”，另一个始终在水平轨道上' }
    ],
    toolExclusions: [],
    see: ['光滑轨道：左右斜面 30°、中间水平；甲从左侧高 h 释放，乙在水平中点，到 A、B 均 h；弹性正碰', '第三问：第二次碰撞前只有一个物块滑上倾斜轨道；求 k 的关系式', '出口：碰后 v甲=(1−k)v₀/(1+k)、v乙=2v₀/(1+k)，v₀=√(2gh)；斜面上 a=g sin30°=g/2；分 0<k<1、k=1、1<k<3、k>3 四段找临界'],
    think: '先判题型「计算题（物理）」，锁定复合考法「弹性碰撞×斜面往返×多次碰撞临界」',
    basis: '（1）v₀=√(2gh)；（2）I=kmv乙=2km√(2gh)/(1+k)；（3）0<k<1：乙先滑右斜面返回，撞甲前甲未到 B→k³+3k²+35k−31>0；k=1 符合；1<k<3：乙滑右斜面返回追上甲且甲未到 A→3k³+k²+25k−37<0；k>3：甲先滑左斜面返回追上乙且乙未到 B→k³−21k²+19k−23>0。',
    basisParts: { correctFeedback: 'v₀=√(2gh)；v甲=(1−k)v₀/(1+k)；v乙=2v₀/(1+k)；斜面上 a=g/2；分四段', answerCheck: '三段不等式与官方答案页一致；k=1 单列', toolName: '弹性正碰＋斜面往返＋分段临界讨论' },
    sentence: '看到水平面弹性正碰后又问第二次碰撞前“只有一个物块滑上倾斜轨道”，先判题型「计算题（物理）」，锁定复合考法「弹性碰撞×斜面往返×多次碰撞临界」；发现碰后速度随 k 变号，就分 0<k<1、k=1、1<k<3、k>3 四段；发现要判谁滑上斜面，就比“到斜面时间/往返时间/追上时间”，临界取等号。',
    sentenceParts: {
      recognize: '看到光滑斜面+水平轨道、甲从高 h 释放、乙在中点静止、弹性正碰后又问第二次碰撞条件，先判题型「计算题（物理）」，锁定复合考法「弹性碰撞×斜面往返×多次碰撞临界」。',
      judge: '发现碰后 v甲=(1−k)v₀/(1+k) 会随 k 变号，就按 k 分段；发现“只有一个物块滑上斜面”，就分别判乙滑右斜面返回追甲、甲滑左斜面返回追乙两类，比较时间/位移取临界等号。',
      exclude: '若只讨论 0<k<1，漏 k>1 分支，排除；若把斜面上往返时间写成 2v/g（漏 sin30°），排除；若把“只有一个”理解成两个都滑上，排除。'
    },
    logic: { signal: '弹性正碰+两端斜面+第二次碰撞前只有一个滑上斜面', candidate: '弹性碰撞×斜面往返×多次碰撞临界', tool: '弹性正碰公式+斜面往返时间+分段临界', criterion: 'v甲=(1−k)v₀/(1+k)，v乙=2v₀/(1+k)，a=g/2，分四段列不等式', check: '0<k<1：k³+3k²+35k−31>0；k=1；1<k<3：3k³+k²+25k−37<0；k>3：k³−21k²+19k−23>0' },
    steps: ['（1）甲下滑：mgh=½mv₀²→v₀=√(2gh)', '（2）弹性正碰：v甲=(1−k)v₀/(1+k)，v乙=2v₀/(1+k)；I=kmv乙=2km√(2gh)/(1+k)', '（3）分情况：①0<k<1：乙先到 B 滑右斜面返回，撞甲前甲未到 B；v甲(h/v乙+2v乙/a)<h，a=g/2→k³+3k²+35k−31>0', '②k=1：v甲=0，甲停中点，乙滑右斜面返回碰撞，符合', '③1<k<3：乙滑右斜面返回追甲，甲未到 A；临界 h/|v甲|=3h/v乙+2v乙/a→3k³+k²+25k−37<0', '④k>3：甲先滑左斜面返回追乙，乙未到 B；3h/|v甲|+2|v甲|/a<h/v乙→k³−21k²+19k−23>0'],
    answerForm: '（1）√(2gh)（2）2km√(2gh)/(1+k)（3）0<k≤1：k³+3k²+35k−31>0；1<k<3：3k³+k²+25k−37<0；k>3：k³−21k²+19k−23>0',
    answerCheck: '三段不等式与官方答案页一致；k=1 含在第一段；数值近似 0.814≤k≤1.209 或 k≥20.1。',
    pitfalls: ['只做 0<k<1', '斜面加速度用 g 而非 g sin30°', '把“只有一个滑上”理解成两个都滑上', '分界点 k=1、k=3 漏检', '时间/位移方程列反'],
    typeCardId: 'QT-WL-CALC', compositeIds: ['CP-WL-04'], reviewStatus: 'draft', sourceFile: '物理答案复核-v1/data/gk2026-hb-WL.verified.json'
  }
];


