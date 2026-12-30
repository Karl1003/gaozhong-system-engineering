/* curriculum.js — 必修一进度表（推荐窗口的唯一数据源）
   范围：高一上（9月—次年1月），只写必修一/必修上，不写选修与高三内容。
   口径：按「月中旬」估算教学进度，月份对不上就改这里，不在代码里写死。
   版本：1.0.0 · 2026-12-11 */
window.WB_CURRICULUM = {
  schema: 'workbench/curriculum/v1',
  version: '1.0.0',
  updated: '2026-12-11',
  note: '章节按人教版A（数学）、人教版（物理/化学/生物）、统编版（语文/英语）必修一进度估算；board 只作学科内定位，不当作板块 id 使用。',
  months: {
    9: [
      { s: 'SX', chap: '集合与常用逻辑用语', board: '集合·逻辑', method: 'se.three-knives', todo: '把「充分/必要」用三道选择题各写一遍判断依据' },
      { s: 'WL', chap: '运动的描述：质点、位移、速度、加速度', board: '运动学基础', method: 'se.five-step', todo: '画 3 张 v-t 图，标出斜率与面积各代表什么' },
      { s: 'HX', chap: '物质及其变化：分类、离子反应', board: '物质分类', method: 'se.six-questions', todo: '写 5 个离子方程式，逐个查电荷与原子守恒' },
      { s: 'SW', chap: '走近细胞、组成细胞的分子', board: '细胞与分子', method: 'se.five-step', todo: '用一张纸默写细胞学说三条与水的两种存在形式' },
      { s: 'YW', chap: '必修上 第一、二单元（现代诗与散文）', board: '现代文阅读', method: 'se.seven-elements', todo: '选一篇散文，写出它的线索与情感转折点' },
      { s: 'YY', chap: '必修一 Welcome Unit—Unit 2', board: '词汇·语法', method: 'logic.eight-ring', todo: '用 Welcome Unit 的情绪词与学习策略词各写 3 句，标出基本句型' },
      { s: 'LJ', chap: '逻辑与思维：形式逻辑四律', board: '形式逻辑', method: 'logic.four-laws', todo: '找 3 句日常话，指出它违反了哪一律' }
    ],
    10: [
      { s: 'SX', chap: '一元二次函数、方程和不等式；函数概念与性质', board: '函数性质', method: 'se.five-step', todo: '用「定义域—单调性—最值」三步做 3 道函数题' },
      { s: 'WL', chap: '匀变速直线运动的研究', board: '匀变速运动', method: 'se.six-questions', todo: '3 道追及相遇题，先画过程图再列式' },
      { s: 'HX', chap: '离子反应、氧化还原反应', board: '氧化还原', method: 'se.three-knives', todo: '标 5 个反应的化合价升降，配平一遍' },
      { s: 'SW', chap: '细胞的基本结构：细胞器与膜系统', board: '细胞结构', method: 'se.five-step', todo: '画一张细胞器分工表，写清「谁供能、谁加工」' },
      { s: 'YW', chap: '必修上 第三单元（古诗词）与整本书阅读', board: '古诗文', method: 'se.seven-elements', todo: '默写 2 首，逐句译一遍再对照课下注释' },
      { s: 'YY', chap: '必修一 Unit 3—4', board: '词汇·语法', method: 'logic.eight-ring', todo: '一篇 100 词短文，用本单元句型改写 3 句' },
      { s: 'LJ', chap: '概念、判断与推理的基本形式', board: '概念与判断', method: 'logic.eight-ring', todo: '给「加速度」下一个定义，检查是否犯了循环定义' }
    ],
    11: [
      { s: 'SX', chap: '指数函数与对数函数', board: '指对函数', method: 'se.five-step', todo: '同一坐标系画 y=2^x 与 y=log₂x，标出对称关系' },
      { s: 'WL', chap: '相互作用——力：重力、弹力、摩擦力、力的合成', board: '受力分析', method: 'se.six-questions', todo: '3 道受力分析，先隔离再正交分解' },
      { s: 'HX', chap: '铁及其化合物、金属材料', board: '铁与金属', method: 'se.six-questions', todo: '画 Fe→Fe²⁺→Fe³⁺ 的转化图，每步写一个方程式' },
      { s: 'SW', chap: '物质的输入和输出、酶与 ATP', board: '跨膜运输', method: 'se.five-step', todo: '做一张运输方式对比表：方向、载体、耗能' },
      { s: 'YW', chap: '必修上 第四、五单元（论述类与实用类）', board: '论述文', method: 'se.seven-elements', todo: '找一篇时评，标出论点、论据、论证方法' },
      { s: 'YY', chap: '必修一 Unit 5（复习与拓展）', board: '阅读·写作', method: 'logic.eight-ring', todo: '写 5 句定语从句，每句说明先行词' },
      { s: 'LJ', chap: '演绎推理与归纳推理', board: '推理', method: 'logic.fallacy', todo: '找 3 个「以偏概全」的例子，说明样本问题' }
    ],
    12: [
      { s: 'SX', chap: '三角函数：任意角、弧度制、诱导公式、图象与性质', board: '三角函数', method: 'se.five-step', todo: '把 y=sinx 的五点法画一遍，再写单调区间' },
      { s: 'WL', chap: '运动和力的关系（牛顿三定律、超重失重）', board: '牛顿定律', method: 'se.six-questions', todo: '3 道连接体题：先整体求加速度，再隔离求内力' },
      { s: 'HX', chap: '物质结构 元素周期律', board: '周期律', method: 'se.three-knives', todo: '用周期表推 3 组半径/金属性比较，写出依据' },
      { s: 'SW', chap: '细胞的能量供应：呼吸作用与光合作用', board: '呼吸与光合', method: 'se.v-model', todo: '画光合与呼吸的物质去向图，标出 ATP 产生部位' },
      { s: 'YW', chap: '必修上 第六、七单元（劝学、师说、赤壁赋）', board: '文言文', method: 'se.seven-elements', todo: '逐句翻译一段，标出词类活用与句式' },
      { s: 'YY', chap: '必修一 Unit 4—5 复习与期末阅读', board: '阅读·语法', method: 'logic.eight-ring', todo: '一篇阅读限时 8 分钟，做完标出每道题在原文的依据' },
      { s: 'LJ', chap: '辩证思维与创新思维初步', board: '辩证思维', method: 'think.dialectic', todo: '拿一个争议话题，写正—反—合各三行' }
    ],
    1: [
      { s: 'SX', chap: '三角函数应用与期末综合', board: '三角函数', method: 'se.six-questions', todo: '一套期末真题的三角部分，限时 25 分钟' },
      { s: 'WL', chap: '必修一综合：运动与力', board: '综合', method: 'se.v-model', todo: '整理一张「已知—所求—公式」对照表' },
      { s: 'HX', chap: '必修一综合：反应与结构', board: '综合', method: 'se.six-questions', todo: '默写 20 个必考方程式，错一个补三个' },
      { s: 'SW', chap: '细胞增殖与必修一综合', board: '细胞增殖', method: 'se.five-step', todo: '画有丝分裂各期染色体数目变化曲线' },
      { s: 'YW', chap: '必修上 第八单元与期末复习', board: '综合', method: 'se.seven-elements', todo: '两篇现代文+一篇文言文，按考试时间做' },
      { s: 'YY', chap: '必修一 Unit 1—5 期末复习', board: '综合', method: 'logic.eight-ring', todo: '写一篇 80 词应用文，套用本册两个句型' },
      { s: 'LJ', chap: '逻辑与思维：整册串讲', board: '综合', method: 'think.system', todo: '把四律、三种推理各写一句自测题' }
    ]
  }
};
