/* stage-pack.js — 阶段包最小切片（WP-0 + WP-2；schema workbench/stage-pack/v1）
   口径：只存一份、只算一次。当前放：考试日估算、数学 4.4 这一节的范围、过关线、三支核心进度基线。
   源：盘点/守中致通-学习系统总体设计与改革方案-v2-20261227.md §4.2 + final-exam.js 估算日 + 00 §0 进度口径。
   版本：2026-12-27.5（BA-1 收口：补 weeks/tripwires/contentRefs/frozen；window.examDateNote→note、
   去 examDateLabel（视图派生）；scope 四科＋必修上 16 篇必背（政策 60 篇）＋语文/英语题型＋198 词；weeks 按 00 §3 回填 5 周；
   slice/branches 标 x-deprecated（D5，WP-6 退场）。budget 25/5 为 D1 试点校准中值。
   诚实边界：branches.baseline.learned=47 为 00 §0 手动基线快照，D5 过渡期保留，WP-6 由定位引擎派生后退场（lite 仍报 E-LEARNED-IN-PACK）。 */
window.WB_STAGE_PACK = {
  schema: 'workbench/stage-pack/v1',
  id: 'g1-final-2027',
  name: '高一上期末',
  version: '2026-12-27.5',
  updated: '2026-12-27',
  window: {
    start: '2026-12-27',
    examDate: '2027-01-25',
    examDateStatus: 'estimate',
    expectedRange: ['2027-01-19', '2027-01-29'],
    milestoneKind: 'exam',
    note: '估算 · 待学校通知（官方只公布 01-30 放寒假）'
  },
  scope: {
    sections: {
      SX: {
        core: ['4.4 对数函数', '4.5 函数应用', '5.1 任意角与弧度制', '5.2 三角函数概念', '5.3 诱导公式', '5.4 三角函数的图象与性质', '5.5 三角恒等变换', '5.6 y=Asin(ωx+φ)', '5.7 三角函数的应用'],
        safe: ['第 6 章 数学建模（只了解，不单独花时间）']
      },
      WL: {
        core: ['4.3 牛顿第二定律', '4.4 力学单位制', '4.5 牛顿运动定律的应用', '4.6 超重和失重', '实验 4.2 与第 3 章实验回炉'],
        safe: ['必修二 5.1 曲线运动', '5.2 运动的合成与分解', '5.3 实验：探究平抛运动的特点', '5.4 抛体运动的规律', '6.1 圆周运动', '6.2 向心力', '6.3 向心加速度', '6.4 生活中的圆周运动']
      },
      HX: {
        core: ['物质的量（含溶液配制）', '第 3 章 铁 金属材料', '第 4 章 物质结构 元素周期律（含 4.3 化学键）'],
        safe: ['必修二 5.1 硫及其化合物']
      },
      SW: {
        core: ['5.1 酶', '5.2 ATP', '5.3 细胞呼吸', '5.4 光合作用', '6.1 细胞周期和有丝分裂'],
        safe: ['6.2 细胞的分化', '6.3 细胞的衰老和死亡']
      }
    },
    recitation: {
      policyRef: 'contracts/curriculum-policy.json',
      core: ['劝学', '师说', '赤壁赋', '登泰山记', '静女', '涉江采芙蓉', '短歌行', '归园田居（其一）', '梦游天姥吟留别', '登高', '琵琶行（并序）', '虞美人', '念奴娇·赤壁怀古', '鹊桥仙', '声声慢', '永遇乐·京口北固亭怀古']
    },
    questionTypes: {
      YW: ['信息类文本阅读', '文学类文本阅读', '文言文阅读', '古代诗歌鉴赏', '名篇名句默写', '语言文字运用', '作文'],
      YY: ['听力', '阅读理解', '七选五', '完形填空', '语法填空', '应用文写作', '读后续写']
    },
    wordlist: { total: 198 }
  },
  slice: {
    'x-deprecated': 'WP-6 定位引擎统一时退场（D5）；任务内容归内容库 Unit.items，href 归视图路由',
    unitId: 'SX-4-4',
    subjectCode: 'SX',
    subjectName: '数学',
    title: '4.4 对数函数',
    range: '人教 A 版必修一 4.4 对数函数（概念、图象与性质）',
    href: '#lesson/SX-4-4',
    items: [
      { id: 'SX-4-4-read', title: '读课本 4.4 + 例题，说出定义域与图象要点', shortTitle: '读课本 + 例题', kind: 'learn', minutes: 10 },
      { id: 'SX-4-4-drill', title: '遮答案重做例题 + 基础题 5—8 道', shortTitle: '重做例题 + 基础题', kind: 'practice', minutes: 15 }
    ],
    minLoop: { id: 'SX-4-4-min', title: '最小闭环：看 1 道例题，合书说出 1 条规则', shortTitle: '5 分钟最小闭环', kind: 'min-loop', minutes: 5 },
    review: { id: 'SX-4-4-review', title: '复测：2 道基础题 + 默写对数运算法则', shortTitle: '到期复测', kind: 'review', minutes: 5 }
  },
  passLine: {
    section: {
      text: '20 道基础题 ≥16（正确率 ≥80%）且错题回炉通过；自评不计',
      minAttempts: 20, minRatio: 0.8, requireRelearnPass: true, relearnWindowHours: 48, objectiveOnly: true
    },
    questionType: { requireRetell: true, requireTemplateRecite: true, objectiveOnly: true, text: '能复述思考角度 + 模板默出；自评不计' },
    recitation: { maxWrongChars: 0, objectiveOnly: true, text: '默写零错字' },
    wordlist: { modes: ['listen', 'read', 'write'], allCorrect: true, objectiveOnly: true, text: '听 / 读 / 写全对' }
  },
  branches: {
    'x-deprecated': 'WP-6 退场（D5）；计数应由 scope＋定位派生。baseline.learned 为掌握事实，过渡期手动基线快照，WP-6 改由定位引擎派生',
    baseline: { asOf: '2026-12-25', total: 112, learned: 47, note: '00 §0 核心进度基线；逐项打勾后更新（D5 过渡期手动快照，WP-6 退场）' },
    sections: {
      label: '四科逐节', total: 82,
      subjects: [
        { code: 'SX', name: '数学', total: 24 },
        { code: 'WL', name: '物理', total: 27 },
        { code: 'HX', name: '化学', total: 12 },
        { code: 'SW', name: '生物', total: 19 }
      ]
    },
    yuwen: { label: '语文题型', total: 22, detail: '7 类题型 + 16 篇必背', note: '不按节打勾' },
    yingyu: { label: '英语题型', total: 8, detail: '7 类题型 + 198 词', note: '应用文 18 组 + 读后续写' }
  },
  budget: { defaultMin: 25, minViableMin: 5, levels: [5, 15, 25, 45, 90] },
  weeks: [
    {
      n: 1, start: '2026-12-27', end: '2027-01-01',
      focus: ['数学 4.4 对数函数 + 4.5 函数应用', '物理 4.3 牛顿第二定律 + 4.4 力学单位制 + 4.5 应用 + 实验 4.2 回炉', '化学 物质的量 + 溶液配制实验', '生物 5.1 酶 + 5.2 ATP', '语文 文言文 4 篇默写 + 信息类/文学类模板 + 1 篇作文提纲', '英语 198 词第 1 轮 + 高频 8 组应用文'],
      outputs: ['数学周末 20 题 ≥16', '物理每天 5 个受力图', '化学每天 5 条旧章节方程式滚动 + 5 道 n 计算', '生物默写 5 条黑体字 + 5—8 题', '语文 1 篇作文提纲', '英语每周 1 篇应用文']
    },
    {
      n: 2, start: '2027-01-02', end: '2027-01-08',
      focus: ['数学 5.1 任意角与弧度制 + 5.2 三角函数概念 + 5.3 诱导公式', '物理 4.6 超重失重 + 必修二 5.1 曲线运动 + 5.2 运动的合成与分解', '化学 第 3 章 铁 金属材料', '生物 5.3 细胞呼吸', '语文 诗词曲 12 首默写 + 文言/诗歌模板 + 1 篇完整作文', '英语 198 词第 2 轮 + 次高频 8 组 + 必修二 U1—2 词汇（每天 10 分钟）+ 读后续写五步'],
      outputs: ['数学周末 15 题 ≥12', '物理基础题 5 道 + 1 道大题', '化学 Fe→Fe²⁺→Fe³⁺ 转化图 1 张', '生物细胞呼吸过程图 1 张', '语文 1 篇完整作文', '英语 1 段读后续写']
    },
    {
      n: 3, start: '2027-01-09', end: '2027-01-15',
      focus: ['数学 5.4 三角函数的图象与性质 + 5.5 三角恒等变换（前半）', '物理 5.3 实验：探究平抛运动的特点 + 5.4 抛体运动的规律 + 6.1 圆周运动 + 第 1—3 章回炉', '化学 第 4 章 原子结构 + 周期表 + 周期律 + 4.3 化学键', '生物 5.4 光合作用', '语文 16 篇滚动默写 + 语用模板 + 1 篇整篇 + 2 个主体段', '英语 高频/次高频滚动 + 必修二 U1—2 课文熟悉 + 2 套阅读/七选五 + 1 篇续写'],
      outputs: ['数学周末 15 题', '物理平抛基础模型 5 题', '化学电子式/化合物类型 10 题', '生物光合作用过程图 1 张', '语文 1 篇整篇 + 2 个主体段', '英语 1 篇续写']
    },
    {
      n: 4, start: '2027-01-16', end: '2027-01-24',
      focus: ['数学 5.5 完成 + 5.6 y=Asin(ωx+φ) + 5.7 应用', '物理 6.2 向心力 + 6.3 向心加速度 + 6.4 生活中的圆周运动（基础模型）+ 2 套 75 分钟基础卷 + 错题重做', '化学 硫（SO₂、浓硫酸）+ 2 套基础卷 + 50 条方程式循环默写', '生物 第 6 章 有丝分裂 + 分化/衰老 + 2 套基础卷', '语文 2 套 150 分钟卷 + 默写零错字', '英语 2 套 120 分钟卷 + 模板默写 + 必修二 U1—2 词过一遍'],
      outputs: ['数学 2 套基础卷（只做选填 + 前 3 道解答）', '物理 2 套 75 分钟基础卷', '化学 50 条方程式循环默写', '生物 2 套基础卷', '语文 2 套 150 分钟卷', '英语 2 套 120 分钟卷']
    },
    {
      n: 5, start: '2027-01-25', end: '2027-01-29',
      focus: ['六科保温：公式表 + 错题回炉', '物理 受力图 + 平抛/圆周公式 + 实验要点', '化学 方程式 + n 公式 + 实验误差', '生物 黑体字 + 过程图', '语文 默写 + 模板 + 3 个素材', '英语 高频 8 组 + 续写句 + 错词'],
      outputs: ['不学新内容，按各科过关线保温']
    }
  ],
  tripwires: [
    { id: 'TW-01', signal: 'activeStockUnderCore', op: '<', value: 30, forDays: 3, action: 'REFILL_WEEK' },
    { id: 'TW-02', signal: 'dailyCapacityMin', op: '<', value: 15, forDays: 3, action: 'MIN_LOOP_ONLY' },
    { id: 'TW-03', signal: 'passedRatioDelta', op: '==', value: 0, forDays: 28, action: 'REVIEW_LOOP' },
    { id: 'TW-04', signal: 'repairQueueNet', op: '>', value: 0, forDays: 14, action: 'STOP_NEW_REPAIR' }
  ],
  contentRefs: {
    questionBank: 'content/',
    templates: 'data/templates.js',
    recitation: 'data/recitation-policy.js',
    curriculum: 'contracts/curriculum-policy.json'
  },
  frozen: false
};
