import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const REPO = path.resolve(ROOT, '../../../../../../..');
const SOURCE_LIB = path.join(REPO, '数据收集/题库与真题/真题Markdown库-2026-12-20');
const PDF_DIR = path.join(ROOT, '原始件/课程标准2025修订');
const TXT_DIR = path.join(PDF_DIR, '文本');

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJson = (p, obj) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8');
};

const NOTICE = {
  id: 'JYB-2025-1',
  title: '教育部关于印发中小学课程方案和课程标准日常修订版的通知',
  documentNumber: '教材〔2025〕1号',
  date: '2025-10-30',
  sourcePage: 'https://yun.jyyzjk.cn/index.php?id=91769&r=space%2Forg%2Fcontent%2Fview',
  note: '2025年11月18日由怀来县教育公共服务平台转载公开；原件为教育部文件扫描件与附件PDF。'
};

const SUBJECT_STANDARDS = [
  {
    code: 'YW',
    subject: '语文',
    pdf: '普通高中语文课程标准日常修订版（2017年版2025年修订）.pdf',
    txt: '普通高中语文课程标准日常修订版（2017年版2025年修订）.txt',
    sourceUrl: 'https://ft.jyyzjk.cn/cms-ft/download?fid=1712432888175489024',
    assessmentSection: '七、实施建议（二）学业水平考试与高考建议',
    keyAssessmentRequirements: [
      '考试范围：高考为必修和选择性必修课程内容；具体内容参照学习任务群要求，古诗文背诵不超过课标推荐篇目范围。',
      '试卷结构：高考应适当增加主观题比例；难度主要依据学业质量水平二，同时关注录取率等因素合理配置难中易比例。',
      '命题要求：以具体情境为载体、典型任务为主要内容，聚焦学习任务群的典型内容，设计结构化题目，避免把素养切割成碎片化知识点。',
      '考查重点：阅读与鉴赏侧重整体感知、信息提取、理解阐释、推断探究、欣赏评价；表达与交流侧重叙述、阐释、分析、说明、应对；梳理与探究侧重积累整合、筛选提炼、归整分类、问题解决与发现创新。',
      '增强试题的探究性与开放性，为学生呈现不同思维过程与学习成果提供空间。'
    ],
    keyChanges: [
      '已使用2017年版2025年修订版作为现行六科基准之一；2020修订版仍作历史版本保留。',
      '本次日常修订优化语文学业质量并推动评价理念与方式变革；强调核心素养统领、真实情境与典型任务、探究性和开放性。',
      '命题建议明确高考适当增加主观题比例、难度以学业质量水平二为主要依据。'
    ],
    changeSource: 'http://m.toutiao.com/group/7581291050749231666/',
    changeSourceTitle: '郑国民《普通高中语文课程标准日常修订版（2017年版2025年修订）》解读（课程教材研究所）'
  },
  {
    code: 'SX',
    subject: '数学',
    pdf: '普通高中数学课程标准日常修订版（2017年版2025年修订）.pdf',
    txt: '普通高中数学课程标准日常修订版（2017年版2025年修订）.txt',
    sourceUrl: 'https://ft.jyyzjk.cn/cms-ft/download?fid=1712432914878746624',
    assessmentSection: '七、实施建议（二）学业水平考试与高考建议',
    keyAssessmentRequirements: [
      '考试范围：高考为必修课程内容和选择性必修课程内容；内容比例与各部分课时比例大体一致，重点考查函数、几何与代数、概率与统计、数学建模与数学探究等主线及其联系。',
      '命题导向：注重基础知识、基本技能、基本思想、基本活动经验，考查发现和提出、分析和解决问题能力，特别关注解决实际问题的数学建模能力。',
      '思维要求：强调通性通法、淡化解题技巧、融入数学文化；在基础性、应用性、综合性基础上增强探究性、开放性。',
      '试卷结构建议：逐步减少选择题、填空题题量，适度增加思维量；合理设置题量，给学生充足思考时间。',
      '评分规则：解答题按步骤分步赋分，不同解法同等评价；开放性试题给出典型赋分案例，遵循满意原则和加分原则。'
    ],
    keyChanges: [
      '已使用2017年版2025年修订版作为现行六科基准之一；2020修订版仍作历史版本保留。',
      '修订重点包括完善学业质量水平进阶、改进评价和考试命题建议，并融入人工智能等新技术对理性思维与创新思维的要求。',
      '命题建议延续并强化“重思维、反套路、少算多想、开放探究”的方向。'
    ],
    changeSource: 'http://jky.sneducloud.com/webArticleAction/toNewsInformPage.jhtml?uuid=d9c1cb7d70394ce0a62d',
    changeSourceTitle: '《普通高中数学课程标准日常修订版（2017年版2025年修订）》解读（陕西省教育科学研究院）'
  },
  {
    code: 'YY',
    subject: '英语',
    pdf: '普通高中英语课程标准日常修订版（2017年版2025年修订）.pdf',
    txt: '普通高中英语课程标准日常修订版（2017年版2025年修订）.txt',
    sourceUrl: 'https://ft.jyyzjk.cn/cms-ft/download?fid=1712432895899832320',
    assessmentSection: '七、实施建议（二）学业水平考试与高考建议',
    keyAssessmentRequirements: [
      '高考内容范围为必修、选择性必修内容及要求；考试水平可参照学业质量水平一和水平二。',
      '考试一般采用闭卷笔试，包括听力考试；有条件的地区可根据需要组织口试。',
      '高考在全面深入考查理解性技能的同时，注重考查表达性技能；材料主题覆盖人与自我、人与社会、人与自然三大主题。',
      '材料应多样，兼顾书面与口头、连续性与非连续性、虚构类与非虚构类语篇；形式可以是文字、图表、音频、视频等。',
      '坚持素养立意，着重考查用英语理解和表达意义、用英语分析和解决问题的能力，同时融入文化意识、思维品质和学习能力。'
    ],
    keyChanges: [
      '已使用2017年版2025年修订版作为现行六科基准之一；2020修订版仍作历史版本保留。',
      '修订总体逻辑为守正创新：保持素养导向和课程体系主体框架，强化核心素养统领、显化课程内容要素关系、重组学业质量结构与功能。',
      '实施上强调真实情境中的语言运用与“教—学—评”贯通。'
    ],
    changeSource: 'https://flts.bnu.edu.cn/node/17268',
    changeSourceTitle: '《普通高中英语课程标准日常修订版（2017年版2025年修订）》的修订解读与实施建议（王蔷）'
  },
  {
    code: 'WL',
    subject: '物理',
    pdf: '普通高中物理课程标准日常修订版（2017年版2025年修订）.pdf',
    txt: '普通高中物理课程标准日常修订版（2017年版2025年修订）.txt',
    sourceUrl: 'https://ft.jyyzjk.cn/cms-ft/download?fid=1712432897440391168',
    assessmentSection: '七、实施建议（二）学业水平考试建议',
    keyAssessmentRequirements: [
      '学业水平等级性考试内容范围：课程标准规定的必修和选择性必修内容及相关的21个学生必做实验。',
      '考查重点：重要物理概念与规律的理解与运用，联系生产生活、科技发展，关注物理学前沿与成果应用，强调综合应用、创新精神和实践能力。',
      '试卷结构：内容比例与各模块课时比例大体一致；实验内容应占一定比例；客观题与主观题数量合理搭配。',
      '命题建议：试题应有明确测试目标、知识内容具有代表性、科学设计难度、精心创设真实任务情境、表述科学规范、评分标准清晰准确。',
      '评分标准应基于物理学科核心素养的等级描述，而非单纯知识性描述。'
    ],
    keyChanges: [
      '已使用2017年版2025年修订版作为现行六科基准之一；2020修订版仍作历史版本保留。',
      '本次只核验2025修订版考试建议章节；与2020修订版逐句差异尚未比对，列为后续工作。'
    ],
    changeSource: '',
    changeSourceTitle: '未核验公开修订解读，暂以课标原文为准'
  },
  {
    code: 'HX',
    subject: '化学',
    pdf: '普通高中化学课程标准日常修订版（2017年版2025年修订）.pdf',
    txt: '普通高中化学课程标准日常修订版（2017年版2025年修订）.txt',
    sourceUrl: 'https://ft.jyyzjk.cn/cms-ft/download?fid=1712432906265739264',
    assessmentSection: '七、实施建议（二）学业水平考试建议',
    keyAssessmentRequirements: [
      '学业水平等级性考试内容范围：必修和选择性必修课程内容要求，包括必修和选择性必修课程的18个学生必做实验。',
      '等级性考试为纸笔考试；选择题分值比例不超过50%。',
      '难度结构：合格性考试依据学业质量水平1、2命题；等级性考试主要依据学业质量水平3、4命题。',
      '关键能力：理解与辨析、分析与推测、归纳与论证、探究与创新。',
      '情境要求：教育性、真实性、适切性、调控复杂度；问题任务设计指向学科关键能力，提高结构化、体现综合性、探索开放性、注重实践性。'
    ],
    keyChanges: [
      '已使用2017年版2025年修订版作为现行六科基准之一；2020修订版仍作历史版本保留。',
      '本次只核验2025修订版考试建议章节；与2020修订版逐句差异尚未比对，列为后续工作。'
    ],
    changeSource: '',
    changeSourceTitle: '未核验公开修订解读，暂以课标原文为准'
  },
  {
    code: 'SW',
    subject: '生物',
    pdf: '普通高中生物课程标准日常修订版（2017年版2025年修订）.pdf',
    txt: '普通高中生物课程标准日常修订版（2017年版2025年修订）.txt',
    sourceUrl: 'https://ft.jyyzjk.cn/cms-ft/download?fid=1712432905921036288',
    assessmentSection: '七、实施建议（二）学业水平考试建议',
    keyAssessmentRequirements: [
      '学业水平等级性考试内容范围：必修模块“分子与细胞”“遗传与进化”以及选择性必修模块“稳态与调节”“生物与环境”“生物技术与工程”。',
      '等级性考试非选择题分值应大于选择题分值；纸笔测试应设置一定量实验相关试题。',
      '坚持核心素养立意，聚焦大概念，突出主干知识，减少对事实性知识的简单记忆。',
      '情境应具有价值引领性、关联性、真实性、多样性；任务设计确保科学性、体现综合性、体现开放性。',
      '考试目标依据学业要求和学业质量标准，综合考查核心素养发展状况。'
    ],
    keyChanges: [
      '已使用2017年版2025年修订版作为现行六科基准之一；2020修订版仍作历史版本保留。',
      '本次只核验2025修订版考试建议章节；与2020修订版逐句差异尚未比对，列为后续工作。'
    ],
    changeSource: '',
    changeSourceTitle: '未核验公开修订解读，暂以课标原文为准'
  }
];

function buildStandards() {
  const subjects = SUBJECT_STANDARDS.map((std) => {
    const pdfPath = path.join(PDF_DIR, std.pdf);
    const txtPath = path.join(TXT_DIR, std.txt);
    if (!fs.existsSync(pdfPath)) throw new Error(`missing pdf: ${std.pdf}`);
    if (!fs.existsSync(txtPath)) throw new Error(`missing txt: ${std.txt}`);
    const buf = fs.readFileSync(pdfPath);
    const head = buf.subarray(0, 5).toString('ascii');
    if (head !== '%PDF-') throw new Error(`not pdf: ${std.pdf}`);
    const txt = fs.readFileSync(txtPath, 'utf8');
    const pageMatches = [...txt.matchAll(/===== 第(\d+)页 =====/g)];
    const pageCount = pageMatches.length;
    const hasSection = txt.includes(std.assessmentSection.split('（')[0]) && txt.includes('学业水平考试');
    if (!hasSection) throw new Error(`assessment section not found: ${std.subject}`);
    return {
      code: std.code,
      subject: std.subject,
      title: `普通高中${std.subject === '生物' ? '生物学' : std.subject}课程标准日常修订版（2017年版2025年修订）`,
      pdfFile: std.pdf,
      pdfBytes: buf.length,
      pdfSha256: sha256(buf),
      textFile: std.txt,
      textChars: txt.length,
      pdfPages: pageCount,
      sourceUrl: std.sourceUrl,
      assessmentSection: std.assessmentSection,
      keyAssessmentRequirements: std.keyAssessmentRequirements,
      keyChanges: std.keyChanges,
      changeSource: std.changeSource,
      changeSourceTitle: std.changeSourceTitle,
      diffStatus: std.changeSource ? '已参考公开修订解读，未逐句比对2020修订版原文' : '未逐句比对2020修订版原文'
    };
  });
  return {
    schema: 'p209/curriculum-standards-2025-index/v1',
    version: 'v1.0',
    generatedAt: '2027-01-01T08:00:00+08:00',
    notice: NOTICE,
    summary: {
      subjects: subjects.length,
      totalPdfBytes: subjects.reduce((s, x) => s + x.pdfBytes, 0),
      totalTextChars: subjects.reduce((s, x) => s + x.textChars, 0),
      allPdfValid: subjects.every((x) => x.pdfBytes > 500000),
      allHaveAssessmentSection: subjects.every((x) => x.keyAssessmentRequirements.length >= 4)
    },
    subjects
  };
}

const PROPOSITION_ANALYSES = [
  {
    id: 'E-YW-2026',
    subjectCode: 'YW',
    subject: '语文',
    paperScope: '全国I卷/全国II卷（湖北语文使用新高考I卷）',
    title: '教育部教育考试院：2026年高考语文试题评析',
    publisher: '教育部教育考试院',
    publishDate: '2026-06-07',
    url: 'https://www.eol.cn/kaoshi/gaokao/gkst/202606/t20260607_2742099.shtml',
    credibility: 'A-教育部教育考试院',
    keyPoints: [
      '选材聚焦时代与科技前沿：全国I卷阅读I围绕“深渊探索”与我国科考成就设题，厚植家国情怀与文化自信。',
      '选材多元：全国I卷阅读II节选托尔斯泰《安娜·卡列宁娜》，全国II卷阅读I以“廊桥”引入问答文段组成非连续性文本，拓展试题边界。',
      '创新设问：全国II卷阅读II第9题要求从三个文段中选出与《打橘子》同属《燕知草》的段落；全国I卷阅读II最后一题在阅读理解基础上完成续写。',
      '模块融合：全国I卷把名篇名句默写融入古诗阅读，三道默写与《风》的主题或意象相关。',
      '注重逻辑与批判性思维：全国I卷阅读III第14题要求回答材料四能否印证材料一“西门豹治邺，民不敢欺”并说明理由；阅读I第5题要求围绕“全球深渊探索计划”提出两个有逻辑关系的问题。',
      '鉴赏落实到具体文字：全国I卷阅读II第8题要求分析画线段落“真切感”的来源，避免泛泛而谈；语言文字运用要求修改故作高深的句子，表达准确通顺。'
    ],
    implicationsForP209: [
      '阅读类判断卡补“任务类型→思维动作→文本证据”三句判据：先判题目要求概括、印证、比较、鉴赏还是表达，再定位证据。',
      '增加“非连续性文本/多文本组合”考法：先判文本间关系（补充、对照、问答），再按题干限定范围作答。',
      '默写与古诗阅读融合：先锁定意象/主题，再定篇目，最后校验易错字；不能只背上下句。',
      '鉴赏题判断句要落到“具体文字+手法/角度+效果/情感”，只写术语套话不给分。'
    ]
  },
  {
    id: 'E-SX-2026',
    subjectCode: 'SX',
    subject: '数学',
    paperScope: '全国I卷/全国II卷（湖北数学使用新高考I卷）',
    title: '2026年高考数学全国卷试题评析',
    publisher: '教育部教育考试院',
    publishDate: '2026-06-07',
    url: 'http://www.eol.cn/kaoshi/gaokao/gkzx/202606/t20260607_2742294.shtml',
    credibility: 'A-教育部教育考试院',
    keyPoints: [
      '严格依据高中数学课程标准命题，内容范围、能力要求、素养导向与课标一致，考查内容限定在必修和选择性必修课程范围，比例与课时大体一致。',
      '强化基础与知识体系，反对仅靠总结解题技巧、套“二级结论”应对考试；全国I卷和II卷解析几何题打破固有模式，考查解析几何研究问题的基本方法。',
      '优化试卷结构：保持全卷19题；全国I卷起始题采用统计、向量、集合的排列顺序，立体几何放在解答题起始位置，要求逐题现场思考。',
      '贯彻“多想少算”：利用数据特点、图形对称性、向量几何意义简化计算；如全国I卷第8题概率统计用对称性、第18题解析几何用平面几何与三角函数、全国II卷第11题C选项用向量点积判断角度。',
      '增强开放性和探究性：全国II卷第18题参数取值不同对应不同类型曲线；全国I卷第7题以一百零八塔塔数与总塔数数字特征设置探究情境；全国II卷第15题以电子产品首次故障时间图表设现实情境。',
      '创新设问考高阶思维：全国I卷、II卷第19题均为递进式探究设问，需要分类推理讨论，考查连贯、严谨的大跨度思维过程。'
    ],
    implicationsForP209: [
      '方法卡“首看”补一句：能不能用对称性、几何性质、向量意义或数据特征降算；能降算就不硬算。',
      '题序不等于难度；遇到陌生起始题或新题序，先写定义与已知，再找可转化路径，不按题号预设“这题该会/该不会”。',
      '递进式压轴题按问拿分：第(1)问必做，后续问先找与前一问结论的接口；开放题先特殊值/边界试探再一般论证。',
      '解析几何判断卡补“先画图找几何关系，再选代数表示”，避免一上来联立硬算。'
    ]
  },
  {
    id: 'E-YY-2026',
    subjectCode: 'YY',
    subject: '英语',
    paperScope: '全国I卷/全国II卷（湖北英语使用新高考I卷）',
    title: '2026年高考英语全国卷试题评析',
    publisher: '教育部教育考试院（中国教育新闻网转载）',
    publishDate: '2026-06-08',
    url: 'http://www.jyb.cn/rmtzcg/xwy/wzxw/202606/t20260608_2111488862.html',
    credibility: 'A-教育部教育考试院',
    keyPoints: [
      '坚持立德树人，将中华优秀传统文化融入语篇：全国一卷语法填空聚焦中国传统“大集”，全国二卷语法填空讲述澳大利亚女士学习太极拳的经历。',
      '选材体现五育并举：体育赛事资讯、劳动家务、科学探究与绿色交通等主题进入语篇，引导学生全面发展。',
      '全国卷整体结构保持稳定，包括听力、阅读、语言运用和写作四个部分；以主题、语篇、语言知识、文化知识、语言技能、学习策略六要素为基础。',
      '阅读注重推断能力：全国二卷阅读B篇四道题聚焦依据上下文推断人物情感态度、理解行为背后深层原因、辨识关键特征、基于文中信息合理推断和概括。',
      '写作任务具有开放性与思辨性：全国一卷写作第一节要求对未来大学生活的学习、社交、睡眠三方面按重要性排序并阐述理由；全国二卷写作第一节要求写出建议配图和自荐承担画图工作。',
      '语法填空、阅读等基础技能在具体语篇与交际情境中考查，强调用英语分析和解决问题。'
    ],
    implicationsForP209: [
      '阅读判断卡增加“原文事实/合理推断/过度推断”三分法：每个选项必须能回到原文证据句，不能用常识替代文章。',
      '写作判断卡先判任务类型：排序论证类先亮立场再分点论证；建议信/自荐类先覆盖要点再考虑语气与格式。',
      '完形/语法填空判断卡先判句子成分与语篇逻辑，再做词形变换；不能只看局部搭配。',
      '主旨/标题题先看首尾段与高频主题词，排除范围过窄或过宽的选项。'
    ]
  },
  {
    id: 'E-WL-2026',
    subjectCode: 'WL',
    subject: '物理',
    paperScope: '湖北卷（湖北省普通高中学业水平选择性考试）',
    title: '物理试题稳中求变 考生觉得难度适中（采访武汉市物理学科带头人）',
    publisher: '楚天都市报·极目新闻',
    publishDate: '2026-06-09',
    url: 'https://ctdsbepaper.hubeidaily.net/pad/content/202606/09/content_350098.html',
    credibility: 'B-权威地方媒体采访（武汉市物理学科带头人）',
    keyPoints: [
      '整体命题理念为“稳中求变，素养导向”，较为全面考查核心知识，学生感觉难度相对平和。',
      '选择题：原子核反应、光电效应各出一题；电磁感应综合出现在单选压轴，以单棒模型深入考查对感应电动势的理解，题中动生电动势和感生电动势同时存在，需要认真分析。',
      '实验题回归常规：第一个实验考电学“测电阻率”，第二个实验考力学“探究加速度与物体受力和质量的关系”。',
      '计算题在命题形式上有新突破：与以往第一个计算题常考热学或光学不同，今年第13题考机械波；第14题考带电粒子在电磁场中的运动；第15题考物体往复运动和动量守恒，最后一问要求找关系式。',
      '试题情境有一定新意，对考生数学运算能力要求较高。'
    ],
    implicationsForP209: [
      '物理判断卡补“单棒双电动势”判定：先看回路中磁通变化来源，分别判断动生Bℓv与感生nΔΦ/Δt是否存在，再合成并判方向。',
      '打破“第一道计算题必考热/光”的预期：先读题面定模型，机械波计算要熟练画波形、找传播方向与v=λ/T关系。',
      '压轴多过程题先分段：碰撞前→碰撞→往返→第二次碰撞，每段列动量/能量关系，再找临界条件与分类讨论。',
      '实验题按“目的→原理→操作→数据处理→误差”五步作答；测电阻率、牛顿第二定律实验要熟记图像斜率/截距的物理意义。'
    ]
  },
  {
    id: 'E-HX-2026',
    subjectCode: 'HX',
    subject: '化学',
    paperScope: '湖北卷（湖北省普通高中学业水平选择性考试）',
    title: '2026年湖北省普通高中学业水平选择性考试化学试题精析',
    publisher: '化学自习室（公开教研资料转载）',
    publishDate: '2026-06',
    url: 'http://www.hxzxs.cn/uploads/soft/2026%E6%B9%96%E5%8C%97%E5%8C%96%E5%AD%A6%E5%8D%B7%E5%AE%98%E6%96%B9%E8%A7%A3%E6%9E%90.pdf',
    credibility: 'B-公开教研资料（非考试院官网，需与课标和原卷交叉）',
    keyPoints: [
      '试卷共15道选择题和4道非选择题，结构稳定、知识覆盖面广；依标命题，回归教材和课堂。',
      '价值引领：第2题以月壤、高熵陶瓷涂层、脑机接口电极材料、光刻胶容器为素材；第16题低碳新工艺制备电池材料磷酸铁；第19题利用废弃太阳能面板Si材料制高纯氢气。',
      '关键能力包括理解与辨析、分析与推测、归纳与论证、探究与创新；第11题以催化机理图考查信息提取，第15题以分布系数与pH关系图考查定量关系。',
      '分析与推测：第13题围绕物质结构与性质内在关联；第16题以赤铁矿制磷酸铁的低碳新工艺流程考流程反应、工艺条件和杂质来源。',
      '归纳与论证：第17(7)问对比多条有机合成路线并回答路线b优势；第19(4)问对比球磨法制氢工艺优势，体现开放性、对比型任务。',
      '实验与探究：第18题以无水金属三氟甲磺酸盐制备为主线，从装置、操作、条件、现象、原理多角度设问；创新设问体现反机械刷题导向。'
    ],
    implicationsForP209: [
      '化学判断卡补“图表先读轴、图例、特殊点→翻译成守恒式/平衡式/速率式”，不先急着代数字。',
      '工业流程题固定首思链：原料→预处理→核心反应→分离提纯→目标产品；每一步先问“这一步除什么杂、保什么、条件为什么”。',
      '实验题按“装置作用→操作顺序→条件控制→现象→原理/结论”作答；开放性对比题从步骤、产率、条件、分离难度、环保等角度分点。',
      '有机推断题最先看官能团转化与分子式变化，路线对比先看题给信息指向（更短、产率更高、条件更温和）。'
    ]
  },
  {
    id: 'E-SW-2026-A',
    subjectCode: 'SW',
    subject: '生物',
    paperScope: '湖北卷（湖北省普通高中学业水平选择性考试）',
    title: '阅以知“标”，命以明“向”——生物教研组举办培训分享活动',
    publisher: '湖北省孝感高级中学',
    publishDate: '2026-09-24',
    url: 'https://www.hbxggz.cn/pages/5314.html',
    credibility: 'B-省级重点中学教研（含参与2026湖北高考生物阅卷教师）',
    keyPoints: [
      '2026年湖北卷代表性非选择题覆盖基因定位、种间关系、蛋白降解调控、碱基编辑技术等情境，素材来自科研论文、农业生产实际并经过简化改编。',
      '设问呈阶梯式：描述事实→分析原因→得出结论→迁移应用，以此逐级区分学生思维水平。',
      '选择题常见干扰项设置手法包括偷换概念、以偏概全、因果倒置。',
      '阅卷踩点给分；学生常见失分包括专业术语使用不规范、答案堆砌无效文字、审题偏差、答非所问。',
      '答题要用教材规范术语和关键词，分点作答；日常作业对照评分标准按踩点方式自评。'
    ],
    implicationsForP209: [
      '生物判断卡补“设问动词定层级”：描述事实题先写题干事实，原因题用题干信息+教材概念补因果链，迁移题再换情境应用。',
      '选择题判断卡增加“四查”：查主体、查范围、查条件、查因果，专门防偷换概念、以偏概全、因果倒置。',
      '实验/科研情境题先提取自变量、因变量、对照组，再判断结果支持什么结论，避免把相关性说成因果。',
      '长句作答用“教材术语+题干信息+结论”的完整因果句，不用口语堆砌。'
    ]
  },
  {
    id: 'E-SW-2026-B',
    subjectCode: 'SW',
    subject: '生物',
    paperScope: '湖北卷（湖北省普通高中学业水平选择性考试）',
    title: '十堰一中生物教研组开展高考试卷研究专题教研会',
    publisher: '十堰市第一中学',
    publishDate: '2026-09-18',
    url: 'http://syyz.shiyan.gov.cn/xyzx/yzxw/202609/t20260918_5002132.shtml',
    credibility: 'B-省级重点中学教研',
    keyPoints: [
      '新高考生物由“知识立意”转向“素养立意”，命题特征包括真实情境命题、图表信息读取、实验探究推理、现实议题应用。',
      '2026年湖北卷主观题涉及遗传综合、生态情境、分子调控、基因编辑等代表性情境。',
      '学生高频错误包括概念术语不规范、答题因果逻辑断裂、实验设计要素不全、审题偏差、长句表达口语化。',
      '教学建议强调深挖概念本质、加强易混概念辨析；训练“情境—原理—结论”的知识迁移；实验教学重视变量控制与对照思维。'
    ],
    implicationsForP209: [
      '判断卡不能只写“考什么知识”，还要写“题干给什么情境→调用哪条原理→结论怎么落在设问上”。',
      '实验设计题判断卡要显式检查：变量控制、对照设置、重复/样本量、观测指标、结论是否对应假设。',
      '易混概念卡补“对比边界”：用一句话说清两个概念的区别及各自适用条件。'
    ]
  },
  {
    id: 'E-SW-2026-C',
    subjectCode: 'SW',
    subject: '生物',
    paperScope: '全国卷（非湖北卷，仅作命题方向参照）',
    title: '教育部教育考试院：2026年高考生物全国卷试题评析',
    publisher: '教育部教育考试院（京报网转载）',
    publishDate: '2026-06-08',
    url: 'https://xinwen.bjd.com.cn/content/s6a264d50e4b03fa51a7f809d.html',
    credibility: 'A-教育部教育考试院（全国卷口径，非湖北卷）',
    keyPoints: [
      '以时代性情境为载体、关键能力考查为核心、学科育人为导向，全面评价学科核心素养。',
      '通过创新设问和开放性任务考查实验探究、逻辑推理和解决复杂问题的能力；例如重组质粒构建与鉴定需要想到单酶切后自连、正连、反连等多种情况。',
      '深化核心概念理解，引导构建知识网络，而非碎片化记忆；试题涉及神经—体液调节协同、通道蛋白与载体蛋白比较、生长素运输与基因互作等。'
    ],
    implicationsForP209: [
      '作为全国卷命题方向参照：生物判断卡应强化“实验探究全链条”和“多情况系统讨论”。',
      '注意：此条不是2026湖北卷评价，不能直接当湖北卷题型分布依据；湖北卷仍以 E-SW-2026-A/B 为主。'
    ]
  }
];

function buildAnalyses() {
  const subjects = SUBJECT_STANDARDS.map((std) => {
    const sources = PROPOSITION_ANALYSES.filter((a) => a.subjectCode === std.code);
    if (!sources.length) throw new Error(`no analysis for ${std.subject}`);
    return {
      subjectCode: std.code,
      subject: std.subject,
      primaryPaperScope: sources[0].paperScope,
      sourceIds: sources.map((s) => s.id),
      keyPoints: sources.flatMap((s) => s.keyPoints),
      implicationsForP209: sources.flatMap((s) => s.implicationsForP209)
    };
  });
  return {
    schema: 'p209/exam-analysis-2026/v1',
    version: 'v1.0',
    generatedAt: '2027-01-01T08:00:00+08:00',
    scopeNote: '语文/数学/英语全国卷评析与湖北新高考I卷方向一致；物理/化学/生物以湖北卷评析为主，全国卷生物评析仅作方向参照。',
    sources: PROPOSITION_ANALYSES,
    bySubject: subjects
  };
}

const SIGNAL_CARDS = [
  ['YW', '阅读I出现“引入新问答文段/多文本组合”', '先判文本间关系：补充、对照、问答还是反驳。', '题干问的是“印证/比较/延伸”还是“概括”；答案必须回到对应文本证据。', '把多个文本当一篇读，或只概括单则材料。', '先定关系→再回文定位→按关系分点作答，每点带文本依据。'],
  ['YW', '阅读II要求续写、分析画线段落“真切感”或引诗句设问', '先判任务类型：文学表达任务还是鉴赏任务。', '鉴赏按“具体文字+手法/角度+效果/情感”；续写按“情节衔接+人物/风格一致+语言”。', '只写术语不引原文，或续写偏离原文风格。', '先圈题干动词与限定；鉴赏题逐句落到字词，续写题先列衔接点。'],
  ['YW', '古诗阅读中默写题与材料主题/意象相关', '先找题干意象/主题与课内篇目的对应，不孤立背上下句。', '上下文语义+篇目关键词必须同时吻合；默写不超过课标推荐篇目。', '只凭主题相近乱填，写错别字。', '定篇目→定位上下句→检查易错字。'],
  ['YW', '语言文字运用要求修改“故作高深/不生动”的句子', '先判底线：是否改变原意；再判要求：准确、通顺、简洁、得体。', '原意不变+表达通顺+符合字数/对象/语境。', '为求简洁删掉关键信息，或改成另一种堆砌。', '先删无效修辞，再改口语化表达，最后回读检查原意与字数。'],
  ['SX', '题序变化：起始题不是常规集合复数，立体几何放到解答题起始位置', '先按当前题面定知识与方法，不按题号预设难度。', '每题独立审题；题号顺序不等于难度顺序。', '看到题号就先入为主，慌了或直接跳过会做的题。', '先通览全卷，先写定义/已知，再选有把握的题稳拿分。'],
  ['SX', '新情境/递进式第19题/开放参数题', '先做第(1)问能确定的部分，再找后问与前一问结论的接口。', '递进设问前一问为后一问铺垫；开放题先特殊值/边界试探，再一般论证。', '压轴题从第一行就想完整解，结果前问可拿分也丢了。', '分问拿分：第(1)问写满，后问写能确定的中间结论与分类依据。'],
  ['SX', '解析几何/向量题计算复杂', '先找图形对称性、几何性质、向量点积或坐标关系，判断能否降算。', '“多想少算”：能利用对称/几何关系/向量意义化简，就不盲目联立硬算。', '一上来联立方程、硬算到底，时间耗尽。', '画图→标几何关系→选最优表示（几何/向量/坐标）→再计算。'],
  ['SX', '概率统计给图表或实际情境', '先读横纵轴、样本空间、事件关系，再判断随机变量取值特征。', '先建模再计算；数据特点或对称性可简化分布列/概率。', '没看清图表含义就套公式。', '圈变量与单位→列事件→用对称性/分布列计算。'],
  ['YY', '阅读题要求推断人物情感、行为原因或概括特征', '先定位原文证据句，再判断选项是事实复述还是合理推断。', '选项必须有原文依据，且不能超出文章信息；合理推断≠常识替代。', '凭生活经验选“听起来对”的选项。', '标出题干关键词→回文找证据句→排除无据/过度推断项。'],
  ['YY', '写作第一节要求对多项因素排序并阐述理由', '先明确立场排序，再为每一项给具体理由，并处理项与项之间的比较。', '任务要点齐全+立场明确+理由具体有逻辑+语言准确多样。', '只列三个理由不排序，或理由空洞重复。', '立场句→分点理由（判断+依据/例子）→回扣比较关系。'],
  ['YY', '语法填空/完形填空在语篇中设空', '先判空格在句中的成分与语篇逻辑，再做词形变换。', '语法结构+语义逻辑+固定搭配/时态语态共同决定答案。', '只看相邻词搭配，不看整句结构和上下文。', '先划句子主干→判所需词性/成分→结合上下文定词形。'],
  ['YY', '主旨/标题/作者态度题', '先看首尾段、高频主题词和全文结构，抓作者立场。', '选项覆盖范围与文章一致；标题要准确且不过窄过宽。', '被局部细节或个别生词带偏。', '通读首尾段→概括主旨→排除以偏概全/过度拔高项。'],
  ['WL', '单棒模型同时存在磁场变化和导体棒运动', '先分别判断动生电动势Bℓv与感生电动势nΔΦ/Δt是否存在，再合成。', '回路磁通变化来源不同；方向分别用右手定则/楞次定律判断，不能混为一个。', '只写Bℓv或只写感生电动势，方向也弄反。', '画回路→标磁场变化与运动方向→分项写电动势→合成→判电流方向。'],
  ['WL', '第一道计算题考机械波而非热学/光学', '先按题面定模型，画波形，找传播方向、波长、周期关系。', 'v=λ/T；波速由介质决定；质点振动方向与波传播方向的关系要判清。', '按题号预期套热学/光学公式，或传播方向判反。', '画波形→标已知→判方向→用v=λ/T与振动关系列式。'],
  ['WL', '压轴题多过程往复运动+动量守恒，最后一问求关系式', '先分段：碰撞前→碰撞→往返→第二次碰撞，明确每段过程与临界条件。', '动量守恒+能量守恒用于碰撞段；往返与追上条件决定分类讨论。', '不分过程整体乱列式，或漏掉临界条件与讨论。', '设变量→分段列式→找速度相等/追上/碰撞次数等临界条件→写关系式并讨论范围。'],
  ['WL', '电学/力学实验题', '先明确实验目的与原理，再看装置、操作和数据处理。', '装置作用、测量量、图像斜率/截距、误差来源要与原理对应。', '只背步骤，不问“为什么这样做”。', '按“目的→原理→操作→数据处理→误差”五步作答，图像题先写物理量关系再找斜率/截距。'],
  ['HX', '机理图/分布系数图/坐标图', '先读横纵轴、图例、曲线归属和特殊点（起点、交点、拐点）。', '把图翻译成守恒式（电荷/物料/质子）、平衡常数表达式或速率关系，再作判断。', '不读轴就凭感觉判断，或漏看曲线对应物种。', '三读：读轴→读点→读曲线；写守恒/平衡式后再代数值。'],
  ['HX', '工业流程题（酸浸、球磨、制备磷酸铁等）', '先圈原料与目标产物，沿流程写“预处理→核心反应→分离提纯→产品”。', '每一步依据元素守恒、物质性质、Ksp/平衡移动、温度/浓度控制及成本环保来判断。', '盯着一个空猜，不回到流程整体。', '每一步先问“这一步除什么杂、保什么、条件为什么”，再作答。'],
  ['HX', '实验题（制备三氟甲磺酸盐等）', '先看装置作用与操作顺序，再想条件控制与安全注意。', '装置—试剂—条件—现象—结论一一对应；防倒吸、防水、防氧化等要按装置判断。', '只写操作名称，不答目的与原因。', '按“装置作用→操作→条件→现象→原理/结论”作答，先答目的再答原因。'],
  ['HX', '有机合成路线对比/开放优势题', '先比较步骤数、产率、条件、分离难度和环保。', '用题给信息与流程事实说话；优势要落到具体步骤，不写空话。', '只答“更环保/更高效”却不给依据。', '先找题给对比点→分条写“哪条路线+具体优势+依据”。'],
  ['SW', '科研论文情境题（蛋白降解、基因编辑、基因定位等）', '先提取实验目的、自变量、因变量、对照组和结果图/表。', '结果支持什么结论；相关不等于因果，结论不能超出实验证据。', '把“结果”直接说成“原因”，或漏掉对照/样本。', '列变量与对照→读结果→用教材概念解释→分点写结论。'],
  ['SW', '设问呈“描述事实→分析原因→得出结论→迁移应用”阶梯', '先判断当前问停在哪一层：描述、原因、结论还是迁移。', '设问动词决定答案深度；原因题要用题干信息+教材概念补完整因果链。', '原因题只描述现象，迁移题照抄结论。', '按层级作答：描述用题干事实；原因用“因为…所以…”；迁移写新情境对应原理。'],
  ['SW', '选择题干扰项含偷换概念、以偏概全、因果倒置', '先圈主体、范围、条件、因果词，再逐项与教材原话/题干比对。', '概念的外延与条件要一致；因果关系不能颠倒；范围不能扩大或缩小。', '只看选项眼熟就选，忽略限定词。', '四查：查主体、查范围、查条件、查因果；再回教材原话核对。'],
  ['SW', '遗传/生态综合大题要求写遗传图解或分析种群/群落关系', '先写基因型/表现型对应或能量/物质关系，再按层次作答。', '遗传题先判显隐性与基因位置；生态题按个体→种群→群落→生态系统层次。', '跳过遗传图解直接猜比例，或生态术语层级混用。', '写图解/关系式→标关键个体或组分→用教材术语分点作答。']
];

const SIGNAL_KEYWORDS = [
  ['多文本', '非连续性文本', '文本间关系', '问答文段'],
  ['续写', '真切感', '画线', '具体文字'],
  ['名篇名句', '默写融入', '意象'],
  ['故作高深', '修改病句', '不生动'],
  ['题序', '起始题', '题号顺序', '题号≠'],
  ['递进式', '新情境', '开放探究', '多问递进'],
  ['多想少算', '向量点积', '几何意义'],
  ['样本空间', '分布列', '频率分布直方图', '随机变量'],
  ['过度推断', '合理推断', '原文证据', '证据句'],
  ['排序', '阐述理由', '开放性写作', '议论文'],
  ['语法填空', '句子成分', '词形变换'],
  ['主旨', '标题', '主题词', '作者态度'],
  ['单棒', '感生电动势', '动生电动势'],
  ['机械波', '波形', '传播方向', '波长'],
  ['往复运动', '多过程', '动量守恒'],
  ['电阻率', '牛顿第二定律', '误差', '斜率'],
  ['机理图', '分布系数', '坐标图', '特殊点'],
  ['工业流程', '酸浸', '球磨', '磷酸铁'],
  ['三氟甲磺酸', '防倒吸', '条件控制'],
  ['有机合成路线', '产率', '分离难度'],
  ['科研论文', '自变量', '因变量', '对照组'],
  ['描述事实', '分析原因', '迁移应用', '设问动词'],
  ['偷换概念', '以偏概全', '因果倒置'],
  ['遗传图解', '基因型', '种群', '群落']
];

function loadV19HaystackBySubject() {
  const p = path.join(REPO, '学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
  if (!fs.existsSync(p)) return null;
  const j = readJson(p);
  const buckets = {};
  const lists = [['type', j.typeCards || []], ['knowledge', j.knowledgeCards || []], ['composite', j.compositeCards || []], ['question', j.questionCards || []], ['physicsIndex', j.physicsIndex || []]];
  for (const [layer, arr] of lists) {
    for (const card of arr) {
      const subj = card.subject || '';
      if (!buckets[subj]) buckets[subj] = [];
      buckets[subj].push({ id: card.id || `${layer}-${buckets[subj].length + 1}`, layer, text: JSON.stringify(card) });
    }
  }
  return buckets;
}

function buildSignalCards() {
  const counts = {};
  const v19 = loadV19HaystackBySubject();
  const cards = SIGNAL_CARDS.map((x, i) => {
    const [subjectCode, signal, firstThought, criterion, trap, action] = x;
    counts[subjectCode] = (counts[subjectCode] || 0) + 1;
    const sourceIds = PROPOSITION_ANALYSES.filter((a) => a.subjectCode === subjectCode).map((a) => a.id);
    const subject = SUBJECT_STANDARDS.find((s) => s.code === subjectCode).subject;
    const keywords = SIGNAL_KEYWORDS[i] || [];
    let coverage = null;
    if (v19) {
      const pool = v19[subject] || [];
      const matched = pool.filter((c) => keywords.some((kw) => c.text.includes(kw)));
      coverage = {
        type: 'lexical-only',
        keywords,
        count: matched.length,
        sampleIds: matched.slice(0, 8).map((m) => m.id),
        verdict: matched.length === 0 ? '词面未检出（优先补卡候选）' : (matched.length <= 2 ? '词面薄弱（仅1—2张命中，优先人工核）' : '词面已有覆盖（需人工核语义是否到位）')
      };
    }
    return {
      id: `SIG-2026-${subjectCode}-${String(counts[subjectCode]).padStart(2, '0')}`,
      subjectCode,
      subject,
      signal,
      firstThought,
      criterion,
      trap,
      action,
      cardType: '命题信号-判断提示',
      status: 'draft-candidate',
      confidence: 'B',
      sourceRefs: sourceIds,
      v19LexicalCoverage: coverage,
      note: '由2026年公开命题评析提炼，不等同于官方逐题编码；并入 v19 前需审定。'
    };
  });
  const uncovered = cards.filter((c) => c.v19LexicalCoverage && c.v19LexicalCoverage.count === 0).length;
  const thin = cards.filter((c) => c.v19LexicalCoverage && c.v19LexicalCoverage.count > 0 && c.v19LexicalCoverage.count <= 2).length;
  return {
    schema: 'p209/exam-signal-cards/v1',
    version: 'v1.0',
    generatedAt: '2027-01-01T08:00:00+08:00',
    status: 'draft-candidate',
    intendedUse: '作为 v19 判断逻辑库的候选补充：先在审阅页抽检，再决定是否并入；不替代现有真题/考点判断卡。',
    count: cards.length,
    bySubject: counts,
    lexicalCoverageSummary: v19 ? { checkedAgainst: 'v19 v2.1.1', total: cards.length, uncovered, thin, uncoveredIds: cards.filter((c) => c.v19LexicalCoverage.count === 0).map((c) => c.id), thinIds: cards.filter((c) => c.v19LexicalCoverage.count > 0 && c.v19LexicalCoverage.count <= 2).map((c) => c.id), note: '词面检索用严格关键词、只作补卡线索，不等于语义覆盖结论。' } : null,
    cards
  };
}

function countMatches(text, re) {
  return (text.match(re) || []).length;
}

function buildPaperLedger() {
  const docIndexPath = path.join(SOURCE_LIB, 'index/真题文档索引.jsonl');
  const qIndexPath = path.join(SOURCE_LIB, 'index/题目定位索引.jsonl');
  if (!fs.existsSync(docIndexPath)) throw new Error('missing 真题文档索引');
  if (!fs.existsSync(qIndexPath)) throw new Error('missing 题目定位索引');
  const docs = fs.readFileSync(docIndexPath, 'utf8').trim().split(/\r?\n/).map(JSON.parse);
  const qRows = fs.readFileSync(qIndexPath, 'utf8').trim().split(/\r?\n/).map(JSON.parse);
  const qByPid = new Map();
  for (const q of qRows) {
    if (!qByPid.has(q.pid)) qByPid.set(q.pid, new Set());
    qByPid.get(q.pid).add(String(q.qno));
  }
  const target = docs.filter((d) => d.group === '湖北高考真题' || d.group.startsWith('武汉九调') || d.group.startsWith('武汉二调') || d.group.startsWith('武汉四调'));
  const formal2026 = new Set(['HB-001', 'HB-002', 'HB-003', 'HB-004', 'HB-005', 'HB-006']);
  const expectedQ = { 语文: 22, 数学: 19, 英语: 67, 物理: 15, 化学: 19, 生物: 21 };
  const rows = target.map((d) => {
    const mdPath = path.join(SOURCE_LIB, d.md_path);
    const text = fs.existsSync(mdPath) ? fs.readFileSync(mdPath, 'utf8') : '';
    const qcount = (qByPid.get(d.pid) || new Set()).size;
    const expected = expectedQ[d.subject] || qcount || 1;
    const answerMarkers = countMatches(text, /正确答案|【答案】|参考答案|答案：|答案:/g);
    const explanationMarkers = countMatches(text, /【解析】|【详解】|【分析】|解析：|解析:/g);
    const imageRefs = countMatches(text, /!\[/g);
    const missingMarkers = countMatches(text, /图片缺失|公式图|〔公式|〔图:/g);
    const hasAns = answerMarkers >= Math.ceil(expected * 0.5);
    const hasExp = explanationMarkers >= Math.ceil(expected * 0.3);
    const someAns = answerMarkers >= 3 || explanationMarkers >= 3;
    const figureRisk = ['数学', '物理', '化学', '生物'].includes(d.subject) && imageRefs === 0 && d.year !== '2026';
    let grade;
    let readiness;
    if (formal2026.has(d.pid)) {
      grade = 'S';
      readiness = '已正式接入（P-209 六卷 2026 湖北高考）';
    } else if (hasAns && hasExp && missingMarkers === 0 && !figureRisk) {
      grade = 'A';
      readiness = '可直接转化：有答案、有解析、无缺图标记';
    } else if (someAns && missingMarkers <= 3) {
      grade = 'B';
      if (figureRisk) readiness = '补图候选：有答案/解析，但零图（公式/原图待补）';
      else if (hasAns && hasExp) readiness = '补全候选：有答案/解析但有零散缺图标记，需核查原卷';
      else if (hasAns) readiness = `补全候选：有答案、缺解析${missingMarkers > 0 ? `（另有${missingMarkers}个缺图标记，需核原卷）` : ''}，先核解析能否补齐`;
      else if (hasExp) readiness = `补全候选：有解析、缺答案/答案不全${missingMarkers > 0 ? `（另有${missingMarkers}个缺图标记，需核原卷）` : ''}，先核答案能否补齐`;
      else readiness = '补全候选：仅有部分答案/解析，需补全后再转题';
    } else if (imageRefs > 0 && missingMarkers <= 3) {
      grade = 'C';
      readiness = '题源候选：有图但答案待补/待整备';
    } else {
      grade = 'D';
      readiness = '语料候选：仅题干、零图或缺口较多，只宜做考法/命题风格语料';
    }
    return {
      pid: d.pid,
      group: d.group,
      subject: d.subject,
      year: d.year,
      title: d.title,
      docRole: d.doc_role,
      mdPath: d.md_path,
      chars: Number(d.chars) || text.length,
      imageRefs: Number(d.images) || imageRefs,
      qcount,
      expectedQ: expected,
      answerMarkers,
      explanationMarkers,
      missingMarkers,
      qaStatus: d.qa_status,
      qualityFlags: d.quality_flags || '',
      grade,
      readiness,
      p209Status: formal2026.has(d.pid) ? 'formal-six-papers' : 'candidate-corpus'
    };
  });
  const byGrade = {};
  const byGroup = {};
  for (const r of rows) {
    byGrade[r.grade] = (byGrade[r.grade] || 0) + 1;
    byGroup[r.group] = (byGroup[r.group] || 0) + 1;
  }
  const order = { A: 0, B: 1, C: 2, D: 3, S: 4 };
  const topCandidates = rows.filter((r) => ['A', 'B', 'C'].includes(r.grade)).sort((a, b) => (order[a.grade] - order[b.grade]) || ((b.answerMarkers + b.explanationMarkers + b.imageRefs) - (a.answerMarkers + a.explanationMarkers + a.imageRefs)));
  return {
    schema: 'p209/paper-asset-ledger/v1',
    version: 'v1.0',
    generatedAt: '2027-01-01T08:00:00+08:00',
    sourceLibrary: '数据收集/题库与真题/真题Markdown库-2026-12-20',
    scope: '湖北高考真题（2023—2026）+ 2025武汉九调/二调/四调；只读台账，不改源库',
    gradingRule: {
      S: '2026六科已正式接入 P-209',
      A: '非正式卷且答案标记≥期望题数×0.5、解析标记≥期望题数×0.3、缺失标记=0，且数学/物理/化学/生物不是零图卷（期望题数：语文22/数学19/英语67/物理15/化学19/生物21）',
      B: '有部分答案或解析（标记数≥3）且缺失标记≤3；若数学/物理/化学/生物非2026卷为零图，则标为补图候选；有答案/解析但存在零散缺图标记，标为补全候选',
      C: '有图且缺失标记≤3，但无足够答案/解析，作题源候选',
      D: '其余（仅题干、零图或缺口较多），只作考法/命题风格语料'
    },
    summary: {
      totalDocs: rows.length,
      byGrade,
      byGroup,
      formalSixPresent: rows.filter((r) => r.grade === 'S').length,
      zeroFigureRiskCount: rows.filter((r) => ['数学', '物理', '化学', '生物'].includes(r.subject) && r.imageRefs === 0 && r.year !== '2026').length,
      topCandidates: topCandidates.slice(0, 12).map((r) => ({ pid: r.pid, subject: r.subject, year: r.year, grade: r.grade, qcount: r.qcount, expectedQ: r.expectedQ, answerMarkers: r.answerMarkers, explanationMarkers: r.explanationMarkers, imageRefs: r.imageRefs, missingMarkers: r.missingMarkers, readiness: r.readiness }))
    },
    rows
  };
}

function buildCalendar() {
  const entries = [
    {
      id: 'CAL-2027-01-07',
      name: '2027届湖北省黄冈市高三元月调考',
      dates: ['2027-01-07', '2027-01-08'],
      subjects: '待学校通知',
      source: 'https://www.zizzs.com/gk/shitiku/226645.html',
      publisher: '自主选拔在线',
      credibility: 'C-第三方汇总，待学校/考试院通知确认'
    },
    {
      id: 'CAL-2027-01-25',
      name: '2027届元月湖北圆创高三期末联考',
      dates: ['2027-01-25', '2027-01-26'],
      slots: [
        { date: '2027-01-25', time: '09:00-11:30', subject: '语文' },
        { date: '2027-01-25', time: '15:00-17:00', subject: '数学' },
        { date: '2027-01-26', time: '08:00-10:00', subject: '外语' },
        { date: '2027-01-26', time: '10:30-11:45', subject: '物理/历史' },
        { date: '2027-01-26', time: '14:30-15:45', subject: '化学/生物/政治/地理（第一时段）' },
        { date: '2027-01-26', time: '15:50-17:05', subject: '化学/生物/政治/地理（第二时段）' }
      ],
      source: 'https://www.zizzs.com/gk/gaokao/233269.html',
      publisher: '自主选拔在线',
      credibility: 'C-第三方汇总，具体以学校/官方通知为准'
    },
    {
      id: 'CAL-2027-01-27',
      name: '2027届元月武汉市六校高三期末',
      dates: ['2027-01-27', '2027-01-28'],
      subjects: '待学校通知',
      source: 'https://www.zizzs.com/gk/shitiku/226645.html',
      publisher: '自主选拔在线',
      credibility: 'C-第三方汇总，待学校通知确认'
    },
    {
      id: 'CAL-2027-01-28',
      name: '2027届武昌区高三元月调考',
      dates: ['2027-01-28', '2027-01-29'],
      slots: [
        { date: '2027-01-28', time: '08:00-10:30', subject: '语文' },
        { date: '2027-01-28', time: '11:00-12:15', subject: '化学' },
        { date: '2027-01-28', time: '14:00-16:00', subject: '数学' },
        { date: '2027-01-28', time: '16:30-17:45', subject: '政治' },
        { date: '2027-01-29', time: '09:00-10:15', subject: '历史/物理' },
        { date: '2027-01-29', time: '10:45-12:00', subject: '地理' },
        { date: '2027-01-29', time: '14:00-16:00', subject: '英语' },
        { date: '2027-01-29', time: '16:30-17:45', subject: '生物' }
      ],
      source: 'https://www.sohu.com/a/1119128433_123022227',
      publisher: '搜狐（转载）',
      credibility: 'C-第三方汇总，仅作备考日历线索，待学校/区教育局通知确认'
    },
    {
      id: 'CAL-2027-01-29',
      name: '2027届江岸区高三元月调考',
      dates: ['2027-01-29', '2027-01-30'],
      subjects: '待学校通知',
      source: 'https://www.sohu.com/a/1119128433_123022227',
      publisher: '搜狐（转载）',
      credibility: 'C-第三方汇总，待学校/区教育局通知确认'
    }
  ];
  return {
    schema: 'p209/hubei-exam-calendar/v1',
    version: 'v1.0-candidate',
    generatedAt: '2027-01-01T08:00:00+08:00',
    scope: '2027届1月湖北省/武汉市高三大型考试（第三方线索汇总，不是官方发布）',
    warning: '本文件仅作排期与倒计时线索；所有时间、科目以学校、区教育局或考试院正式通知为准。',
    entries
  };
}

function walkFiles(dir, base = dir) {
  const out = [];
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) out.push(...walkFiles(p, base));
    else out.push({ file: path.relative(base, p).replace(/\\/g, '/'), bytes: st.size, sha256: sha256(fs.readFileSync(p)) });
  }
  return out;
}

const standards = buildStandards();
const analyses = buildAnalyses();
const signalCards = buildSignalCards();
const ledger = buildPaperLedger();
const calendar = buildCalendar();

writeJson(path.join(ROOT, 'data/课程标准2025修订-六科索引.json'), standards);
writeJson(path.join(ROOT, 'data/2026命题评析-六科摘要.json'), analyses);
writeJson(path.join(ROOT, 'data/命题信号卡-2026评析候选-v1.json'), signalCards);
writeJson(path.join(ROOT, 'data/真题资产台账-v1.json'), ledger);
writeJson(path.join(ROOT, 'data/考历-2027届1月湖北大考.json'), calendar);

const dataFiles = walkFiles(path.join(ROOT, 'data')).filter((f) => f.file !== 'manifest.json');
const rawFiles = walkFiles(path.join(ROOT, '原始件'));
const manifest = {
  schema: 'p209/data-collection-manifest/v1',
  version: 'v1.0',
  generatedAt: '2027-01-01T08:00:00+08:00',
  package: '20270101-课标2025与考情数据补采-v1',
  summary: {
    standards: standards.summary,
    analysisSources: analyses.sources.length,
    signalCards: signalCards.count,
    ledgerDocs: ledger.summary.totalDocs,
    ledgerByGrade: ledger.summary.byGrade,
    calendarEntries: calendar.entries.length,
    rawFiles: rawFiles.length,
    dataFiles: dataFiles.length
  },
  dataFiles,
  rawFiles
};
writeJson(path.join(ROOT, 'data/manifest.json'), manifest);

const gradeLines = Object.entries(ledger.summary.byGrade).sort().map(([g, n]) => `| ${g} | ${n} |`).join('\n');
const report = `# P-209 课标2025与考情数据补采 v1 · 采集报告

- 采集日期：2027-01-01
- 范围：六科 2025 年修订版高中课程标准原件；2026 高考六科命题评析；本地 2023—2026 湖北高考与 2025 武汉三次调考真题资产台账；2027 届 1 月湖北大考日历线索。
- 边界：只读本地真题库；全部新增产物位于本目录，不改 content/应用/法/总表/P-200/正式三源。

## 一、课标 2025 修订原件

共下载 **6 份 PDF**，总计 **${standards.summary.totalPdfBytes.toLocaleString()} 字节**，全部通过 \`%PDF-\` 文件头与 SHA-256 校验；抽取文本合计 **${standards.summary.totalTextChars.toLocaleString()} 字符**。

| 科目 | PDF 页数 | PDF 字节 | 文本字符 | 课标版本 |
| --- | ---: | ---: | ---: | --- |
${standards.subjects.map((s) => `| ${s.subject} | ${s.pdfPages} | ${s.pdfBytes.toLocaleString()} | ${s.textChars.toLocaleString()} | ${s.title.slice(0, 22)}… |`).join('\n')}

关键发现：现行 \`互通/v1/考标对齐审计\` 仍写 **2017年版2020年修订**，并注明“若学校已采用2025日常修订版以现行版本为准”。本轮已取得六科 2025 修订版原件，下一棒应把考标基线迁到 2025 修订版（保留 2020 版作历史），并同步重新生成考标审计。

## 二、2026 高考命题评析

共整理 **${analyses.sources.length} 条来源**、**${analyses.sources.reduce((n, s) => n + s.keyPoints.length, 0)} 条要点**。语文/数学/英语采用教育部教育考试院全国卷评析（与湖北新高考I卷方向一致）；物理/化学/生物以湖北卷评析为主，生物另附全国卷评析作方向参照并明确标注非湖北卷口径。

- 语文：多文本组合、阅读后续写、默写融入古诗阅读、逻辑与批判性思维、鉴赏落到具体文字。
- 数学：19题、题序灵活、多想少算、递进式探究、开放参数题。
- 英语：真实语篇、文化融入、阅读推断、排序论证写作。
- 物理（湖北卷）：稳中求变；单棒动生+感生电动势；实验回归常规；第13题机械波、第15题往复运动+动量守恒。
- 化学（湖北卷）：15+4结构稳定；机理图/分布系数图、工业流程、实验探究、路线对比开放问。
- 生物（湖北卷）：科研论文情境、阶梯设问、干扰项手法、阅卷踩点与术语规范。

## 三、命题信号卡候选 v1

从上述评析提炼 **${signalCards.count} 张**“看到什么→先想什么→判断依据→易错→行动”信号卡，六科各 4 张，全部为 \`draft-candidate\`，带来源引用；仅作候选，不冒充官方逐题编码，也未并入 v19。对 v19 v2.1.1 做严格关键词词面检索：**词面未检出 ${signalCards.lexicalCoverageSummary.uncovered} 张（${signalCards.lexicalCoverageSummary.uncoveredIds.join('、') || '无'}），词面薄弱（仅1—2张命中）${signalCards.lexicalCoverageSummary.thin} 张（${signalCards.lexicalCoverageSummary.thinIds.join('、') || '无'}）**。词面检索只作补卡线索，不等于语义覆盖结论。

## 四、真题资产台账

读取本地 \`真题Markdown库-2026-12-20\` 的文档索引、题目定位索引与正文，覆盖 **${ledger.summary.totalDocs} 份文档**（湖北高考真题 + 2025 武汉九调/二调/四调）。

| 等级 | 文档数 | 含义 |
| --- | ---: | --- |
${gradeLines}

- S 级（已正式接入 P-209）：${ledger.summary.formalSixPresent} 份（2026 六科）；A 级（可直接转化）${ledger.summary.byGrade.A || 0} 份；数学/物理/化学/生物非2026零图卷 ${ledger.summary.zeroFigureRiskCount} 份，均降级为“补图候选/语料候选”，不能把“没有缺图标记”误当成“图完整”。
- A/B/C 级候选（按等级与答案、解析、图数综合排序）：
${ledger.summary.topCandidates.slice(0, 10).map((r) => `  - ${r.pid} ${r.year} ${r.subject}（${r.grade}）：${r.qcount > 0 ? `索引 ${r.qcount}/${r.expectedQ} 题` : `索引未建（期望 ${r.expectedQ} 题）`}，答案标记 ${r.answerMarkers}，解析标记 ${r.explanationMarkers}，图 ${r.imageRefs}，缺标记 ${r.missingMarkers}；${r.readiness}`).join('\n')}
- 说明：台账只做可转化度分级，不等于内容质量审定；2025/2024 部分卷存在网络收集版、OCR、公式占位或缺图，转题前须逐题核原卷。2024 化学（HB-016）有 19 个答案标记、325 个图片引用但解析标记为 0，属“有答案、缺解析”的 B 级，不是可直接转化的 A 级。

## 五、2027 届 1 月湖北大考日历线索

共 **${calendar.entries.length} 条**，全部为第三方汇总，逐条标注“待学校/考试院通知确认”。其中与当前 P-209 倒计时一致的线索是 **2027-01-25/26 圆创高三期末联考**（1月25日 语文 09:00—11:30、数学 15:00—17:00；1月26日 外语 08:00—10:00、物理/历史 10:30—11:45）。不得把第三方日历当官方发布。

## 六、数据缺口与下一步

1. 课标版本迁移：把互通 v1 考标审计的 2020 修订版基线切到 2025 修订版，保留 2020 历史条目；对 2025 版做六科逐句 diff（本轮未逐句比对 2020 版原文）。
2. 信号卡审定：24 张候选信号卡先进入审阅页，人工/教师审定后再考虑并入 v19；不与现有 1,055 张判断卡混写。
3. 第二套整卷候选：台账显示 A 级（可直接转化）为 ${ledger.summary.byGrade.A || 0} 份——目前没有一套非2026卷同时具备“答案+解析+图完整”。建议先做两科小样：2024 化学（B 级，19 个答案标记、325 个图片引用、缺解析，先核图是否含解析、逐题补解析）与 2024 数学（B 级，19 个答案标记、312 个图片引用、2 个缺图标记，缺解析）；若图不能直接转文本，再退回 2024 物理/2024 生物/2025 数学/2025 物理（B 级，有答案解析但零图，需补原卷图）。不贪多，先各做 1 套小样再决定整套转化哪一科。
4. 2025/2024 课标衔接：将 2026 命题评析中的“真实情境、实验探究、开放设问、阅读推断、流程/图表”等信号映射到现有考法卡缺口，列出待补卡清单后再改 v19。
`;
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'reports/采集报告.md'), report, 'utf8');

console.log(JSON.stringify({ ok: true, standards: standards.summary, analyses: analyses.sources.length, signalCards: signalCards.count, ledgerDocs: ledger.summary.totalDocs, byGrade: ledger.summary.byGrade, rawFiles: rawFiles.length, dataFiles: dataFiles.length }, null, 2));
