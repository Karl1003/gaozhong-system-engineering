/* 解题台题型扩容 P0（2026-12-30）：生物 5 型 + 英语 3 型
 * 以 window.MOJU_SOLVER_DATA.types 追加方式加载，必须在 moju-solver-data.js 之后。 */
(function () {
  'use strict';
  var D = window.MOJU_SOLVER_DATA;
  if (!D || !Array.isArray(D.types)) return;
  var has = {};
  D.types.forEach(function (t) { has[t.id] = 1; });
  var ADD = [
    { id: 'bioCell', subject: 'biology', label: '生物 · 细胞结构与功能', brief: '细胞器 · 膜系统 · 物质进出', triggers: ['细胞器', '细胞膜', '线粒体', '叶绿体', '核糖体', '细胞结构', '物质进出'], methods: [{ name: '定位结构', action: '先找题干给的是哪种细胞（植物/动物/原核），再定细胞器。' }, { name: '功能对应', action: '按“结构—功能”一一对应：线粒体供能、核糖体合成蛋白、高尔基体加工。' }, { name: '膜系统', action: '分泌蛋白路径：核糖体→内质网→高尔基体→细胞膜，逐段写。' }], logic: [{ title: '原核真核先分', note: '原核无核膜、无叶绿体线粒体，只有核糖体。' }, { title: '别混膜', note: '核糖体、中心体无膜；叶绿体、线粒体双层膜。' }] },
    { id: 'bioPhotosynthesis', subject: 'biology', label: '生物 · 光合作用与细胞呼吸', brief: '光反应 · 暗反应 · 有氧无氧', triggers: ['光合作用', '光反应', '暗反应', '细胞呼吸', '有氧呼吸', '无氧呼吸', 'ATP', 'NADPH'], methods: [{ name: '场所对应', action: '光反应在类囊体薄膜，暗反应在叶绿体基质，有氧呼吸在线粒体。' }, { name: '物质追踪', action: '追踪 C、H、O 去向：H₂O→O₂，CO₂→C₃→(CH₂O)。' }, { name: '速率比较', action: '净光合 = 总光合 − 呼吸，光照强度曲线先升后平。' }], logic: [{ title: '光暗不分开', note: '光反应为暗反应供 ATP、NADPH；光照骤停暗反应先降。' }, { title: '氧的来源', note: '光合放出的 O₂ 来自水，不是 CO₂。' }] },
    { id: 'bioHomeostasis', subject: 'biology', label: '生物 · 稳态与调节', brief: '神经 · 激素 · 免疫', triggers: ['神经调节', '激素', '内环境', '免疫', '反射弧', '血糖调节', '体温调节'], methods: [{ name: '画反射弧', action: '感受器→传入神经→神经中枢→传出神经→效应器。' }, { name: '找反馈', action: '激素调节多为分级调节 + 负反馈，先写轴再写负反馈。' }, { name: '分免疫', action: '体液免疫靠 B 细胞产抗体；细胞免疫靠效应 T 细胞。' }], logic: [{ title: '内环境', note: '血浆、组织液、淋巴构成内环境；细胞内液不是。' }, { title: '胰岛素', note: '胰岛素降血糖，胰高血糖素升血糖，二者拮抗。' }] },
    { id: 'bioEcology', subject: 'biology', label: '生物 · 生态与群落', brief: '种群 · 群落 · 生态系统', triggers: ['种群', '群落', '生态系统', '食物链', '能量流动', '物质循环', '生态位'], methods: [{ name: '定层次', action: '个体→种群→群落→生态系统，先看题干问哪一层。' }, { name: '数能量', action: '能量逐级递减 10%—20%，营养级越高能量越少。' }, { name: '看结构', action: '生态系统 = 组成成分 + 食物链食物网 + 信息传递。' }], logic: [{ title: '种群数量', note: '“S”形增长有环境容纳量 K；J 形无。' }, { title: '物质循环', note: '碳在群落与无机环境之间以 CO₂ 循环，在生物群落内以有机物传递。' }] },
    { id: 'bioExperiment', subject: 'biology', label: '生物 · 实验设计', brief: '对照 · 变量 · 结论', triggers: ['实验设计', '对照实验', '自变量', '因变量', '无关变量', '探究', '实验步骤'], methods: [{ name: '定变量', action: '先写自变量、因变量、无关变量各是什么。' }, { name: '设对照', action: '空白对照/自身对照/相互对照，每组都要有。' }, { name: '写结论', action: '结论必须回到自变量与因变量的关系，不扩大。' }], logic: [{ title: '等量原则', note: '无关变量要相同且适宜。' }, { title: '重复原则', note: '样本要有一定数量并重复，避免偶然性。' }] },
    { id: 'enReading', subject: 'english', label: '英语 · 阅读理解', brief: '主旨 · 细节 · 推断 · 词义', triggers: ['阅读理解', 'reading', 'main idea', 'infer', '细节题', '推理题', '词义猜测'], methods: [{ name: '先读题', action: '先读题干圈关键词，再回文定位。' }, { name: '看首尾', action: '主旨看首段末句与各段首句。' }, { name: '比对选项', action: '排除“过于绝对/无中生有/偷换概念”。' }], logic: [{ title: '推断题', note: '推断必须有文中依据，不能凭常识。' }, { title: '词义题', note: '回到上下文找同义/反义/解释线索。' }] },
    { id: 'enCloze', subject: 'english', label: '英语 · 完形填空', brief: '语境 · 逻辑 · 搭配', triggers: ['完形填空', 'cloze', '完形', '首尾呼应', '上下文'], methods: [{ name: '通读首段', action: '先通读首段与各段首句，抓住情感线。' }, { name: '瞻前顾后', action: '先填逻辑连词与情感词，再填名词动词。' }, { name: '复读校验', action: '填完通读全文，检查搭配与逻辑。' }], logic: [{ title: '情感一致', note: '同段情感基调一般一致，转折处除外。' }, { title: '复现', note: '原词复现、同义复现是强线索。' }] },
    { id: 'enSevenOutOfFive', subject: 'english', label: '英语 · 七选五', brief: '结构 · 衔接 · 指代', triggers: ['七选五', '七选五阅读', '句子还原', '段落衔接', '段落还原'], methods: [{ name: '看结构', action: '先看空格在段首（主题句）、段中（衔接）、段尾（总结）。' }, { name: '找指代', action: '划出 it/they/this/such 等指代，回找前文名词。' }, { name: '比选项', action: '剩两个选项时比较逻辑词与重复词。' }], logic: [{ title: '段首句', note: '段首多为主题句，概括本段。' }, { title: '干扰项', note: '细节对但逻辑接不上，排除。' }] }
  ];
  ADD.forEach(function (t) { if (!has[t.id]) D.types.push(t); });
  window.MOJU_SOLVER_DATA_P0 = ADD.map(function (t) { return t.id; });
})();
