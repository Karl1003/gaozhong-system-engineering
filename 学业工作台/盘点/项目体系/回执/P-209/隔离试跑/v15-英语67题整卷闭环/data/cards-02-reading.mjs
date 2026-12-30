export const readingCards = [
  {
    n: 21, short: '应用文·表格计数', tool: '表格定位法',
    first: ['问 Which team will play the most games：回表格数场次', '定位 Stadium Events 表中各队出现的行', '只算本月、该体育场，主客队都要计入'],
    think: ['Los Angeles Rams 出现三场：8 月 9 日对 Dallas Cowboys、8 月 16 日对 Los Angeles Chargers、8 月 24 日对 Houston Texans', '其他球队出现次数少于三场', '参赛最多的是 Los Angeles Rams', '选 B'],
    form: '选择 B（Los Angeles Rams）', check: '是否逐行计数并确认是“参赛场次”而非只当主队；Rams 共三场。',
    pitfalls: ['只看到第一场 Cowboys 就选 A', '把对手当主队计数，漏算 Rams 的客场或另一行']
  },
  {
    n: 22, short: '应用文·距离定位', tool: '表格定位法',
    first: ['问 Which hotel is nearest：找距离最近', '定位 Nearby Hotels 部分的方位与距离表达', '圈 Right across the street'],
    think: ['Sonder Lüm Hotel 就在马路对面（right across the street）', '其他酒店没有“街对面”的距离表述', '最近的是 Sonder Lüm Hotel', '选 A'],
    form: '选择 A（Sonder Lüm Hotel）', check: '是否用距离词 right across the street 判断，而不是按价格或星级猜。',
    pitfalls: ['按品牌名气选 The Ritz-Carlton', '忽略 across the street，只比较名字长短']
  },
  {
    n: 23, short: '应用文·规则定位', tool: '细节比对法',
    first: ['问 want to park at the stadium need to do：停车条件', '定位 Parking 规则段', '圈 parking pass、download before arrival、colored numbered pass'],
    think: ['车辆必须停在指定区域，凭彩色数字停车券标注的大门入场', '停车券须在抵达前下载到手机', '需要提前取得 parking pass', '选 C'],
    form: '选择 C（Obtain a parking pass）', check: '是否对应“提前下载/取得停车券”，不是“预付停车费”。',
    pitfalls: ['看到 parking fee 就选 prepay', '把 call the parking staff 当成必要步骤']
  },
  {
    n: 24, short: '记叙文·细节定位', tool: '细节定位法',
    first: ['问 What does Kevin usually do to get the meaning of a word', '定位 Kevin 与母亲关于查词的对话', '圈 Can\'t you just use your phone、screen time used up'],
    think: ['Kevin 反问“你就不能用手机查吗”', '他又以屏幕使用时间用完为由拒绝查纸质词典', '平时用电子设备查词', '选 A'],
    form: '选择 A（Use electronic devices）', check: '是否区分 Kevin 与母亲各自的查词习惯，不要把母亲的纸质词典套到 Kevin 身上。',
    pitfalls: ['看到 dictionary 就选 consult a paper dictionary', '把母亲的习惯误当成 Kevin 的习惯']
  },
  {
    n: 25, short: '记叙文·情感推断', tool: '情感推断法',
    first: ['问 How did Kevin feel while looking up the word in the dictionary', '定位翻词典时的神态和语言', '圈 wide-eyed、How can there be this many words'],
    think: ['Kevin 翻词典时睁大眼睛', '感叹“怎么会有这么多词”', '情绪是惊讶', '选 D（Astonished）'],
    form: '选择 D（Astonished）', check: '情感判断是否有原文神态/感叹词支撑，而不是凭情节猜“烦恼”或“失望”。',
    pitfalls: ['把“怎么会有这么多词”误读成 annoyed', '把查词典费力误读成 disappointed']
  },
  {
    n: 26, short: '记叙文·推理判断', tool: '推理判断题',
    first: ['问 What can we learn about the author\'s first dictionary', '定位 13 岁生日得到、用铅笔做标记、上大学装进行李、大一末被偷', '逐项核对时间与事件，排除“帮她读完大学”'],
    think: ['作者 13 岁生日得到第一本词典，此后多年在查过的词条旁做标记衡量进步', '上大学时她还把词典装进行李', '词典见证了她上大学前的努力', '大一末词典被偷，不能说“帮她读完大学”，A 错', '选 C'],
    form: '选择 C（It bore witness to her efforts）', check: '是否核对“被偷”发生在大学期间，避免把“带进大学”偷换成“帮读完大学”。',
    pitfalls: ['看到 college 就选 A', '把“第一本词典”误当限量版选 D']
  },
  {
    n: 27, short: '记叙文·主旨推断', tool: '主旨概括法',
    first: ['问 What has the author come to realize about learning', '定位末段 not about…but… 的转折', '圈 wanting to know them、curiosity、appetite'],
    think: ['末段说学习的关键不在词本身或怎么学', '而在于想认识词的渴望、好奇心和胃口', '即求知欲/动机最重要', '选 B（Motivation is what really matters）'],
    form: '选择 B（Motivation is what really matters）', check: '是否抓住 not…but… 的重心在 curiosity / appetite，而非工具本身。',
    pitfalls: ['选 D（词典仍有用）只是文中局部，不是主旨', '把 curiosity 误当 role models（C）']
  },
  {
    n: 28, short: '说明文·因果细节', tool: '因果链分析法',
    first: ['问 What does the new study imply regarding oaks and sweetgums', '定位 isoprene / ozone / respiratory problems', '注意 indirectly：不是直接伤害，而是经臭氧间接危害'],
    think: ['橡树与枫香树释放大量异戊二烯', '异戊二烯与氮氧化物反应生成地面臭氧，臭氧是呼吸系统疾病主要诱因', '所以这两种树间接危害人体健康', '选 C'],
    form: '选择 C（They harm people\'s health indirectly）', check: '是否把“释放异戊二烯→臭氧→健康”的因果链说全，并保留 indirectly。',
    pitfalls: ['只看到树木吸收碳就选 B', '把间接影响误当直接影响树木生长（A）']
  },
  {
    n: 29, short: '说明文·观点推断', tool: '推理判断题',
    first: ['问 Which may Commane suggest based on their study', '定位 Commane 的引语：继续同样树种模式、isoprene 与 ozone 上升、air quality 变差', '区分砍树、停种、换新栽树种'],
    think: ['Commane 说若新栽植沿用旧树种模式，未来异戊二烯与臭氧会明显上升', '不谨慎会让空气质量更差', '可推知她建议新栽植时更换树种', '选 C'],
    form: '选择 C（Changing the species of trees in new plantings）', check: '是否抓住 new plantings 与 species，而不是“砍树”或“停止种树”。',
    pitfalls: ['过度推断选 stopping tree-planting（B）', '把 change species 误读成 remove existing trees（D）']
  },
  {
    n: 30, short: '说明文·词义猜测', tool: '词义猜测法',
    first: ['问 underlined phrase oblivious to 的含义', '回第 5 段看上下文：该部门此前研究已涉及异戊二烯，却说 didn\'t make a big deal of that', '把词义候选放回句中，看“未察觉/未重视”是否通顺'],
    think: ['oblivious to 后接问题或风险类对象', '语境在说对这一问题未注意、未当回事', '四个选项中 Unaware of 表示“未察觉”，与语境最贴', 'Honest about / Related to / Optimistic about 均不合', '选 B'],
    form: '选择 B（Unaware of）', check: '是否用“代入原句＋上下文逻辑”验证词义，而不是按形近或常识猜。',
    pitfalls: ['看到 optimistic 选 D', '把 Related to 当成 oblivious to']
  },
  {
    n: 31, short: '说明文·观点推断', tool: '推理判断题',
    first: ['问 What would Auyeung probably advocate', '定位 Auyeung 引语：plant any trees…if we just rethink our car-centric lifestyle', '把 rethink car-centric lifestyle 转述为减少汽车使用'],
    think: ['Auyeung 说只要反思以汽车为中心的生活方式，就可以想种什么树就种什么树', '前提是改变 car-centric lifestyle', '她最可能提倡减少日常汽车使用', '选 A'],
    form: '选择 A（Reducing car use in daily life）', check: '是否对应 car-centric lifestyle 的转述，而不是“多做研究”或“提供动物栖息地”。',
    pitfalls: ['选 D 更多研究，原文无依据', '只看到种树，忽略 if 条件从句']
  },
  {
    n: 32, short: '实验·步骤定位', tool: '细节比对法',
    first: ['问 What was the beauty group asked to do with the clay objects', '定位 beauty group 的实验步骤', '圈 actively consider and then rate the beauty of each object'],
    think: ['美感组被要求主动考虑并评价每件作品的美感', 'rate 对应 give each piece a rating', '选 B'],
    form: '选择 B（Give each piece a rating）', check: '是否对应 rate 的动作，而不是画轮廓、比价格或复制。',
    pitfalls: ['把 consider 误当 draw outlines（A）', '看到 clay objects 就猜 make a copy（D）']
  },
  {
    n: 33, short: '实验·数据比对', tool: '数据比对法',
    first: ['问 Which participants got the highest score on average', '找“组别×有无艺术爱好”四组数据', '圈 beauty group with artistic hobby、25% 以上'],
    think: ['美感组整体比对照组高约 14%', '有艺术爱好的美感组成员比有艺术爱好的对照组成员高 25% 以上', '最高的是“美感组＋有艺术爱好”', '选 A'],
    form: '选择 A（Beauty group, with an artistic hobby）', check: '是否同时看“组别”和“有无艺术爱好”两个维度，不能只看主效应。',
    pitfalls: ['只看整体 14%，忽略爱好交互', '把对照组和美感组方向弄反']
  },
  {
    n: 34, short: '实验·目的推断', tool: '目的推断法',
    first: ['问 Why were participants\' emotional states measured', '定位情绪测量结果：美感组转变感/自我超越高 23%，但不比对照组更快乐', '推断测量是为了排除或确认影响因素'],
    think: ['研究者测情绪，发现美感组并不更快乐', '由此排除“整体积极情绪”是抽象思维提升的原因，确认是“对美的投入”本身', '测情绪是为确定结果背后的因素', '选 D'],
    form: '选择 D（To determine factors behind the test results）', check: '是否从“测量结果用来排除干扰变量”理解实验目的。',
    pitfalls: ['把测情绪当成发现艺术态度（A）', '把 identify thinking patterns（B）当成研究问题']
  },
  {
    n: 35, short: '实验·主旨概括', tool: '主旨概括法',
    first: ['问 major finding of the study regarding appreciation of art', '综合全文数据：抽象思维分别高约 14% 与 25%', '看末段 Admiring the beauty of art may be the ideal way to initiate the abstract cognitive processes'],
    think: ['数据都指向抽象思维提升', '结论句说欣赏艺术之美能启动抽象认知过程', '主要发现是欣赏艺术促进抽象思维', '选 D'],
    form: '选择 D（It encourages abstract thinking）', check: '是否综合数据与结论句，而不是被局部情绪描述带偏。',
    pitfalls: ['被 C（positive feelings）干扰，文中说美感组并不更快乐', '选 B（critical thinking），文中未提']
  },
  {
    n: 36, short: '七选五·总分总结', tool: '总分总结法',
    first: ['空在首段末：既要总结上文，又要总起下文', '上文列举 AI 三种作用：个性化参观、保护藏品、揭示故事', '找含 In short / all respects 等总结信号的选项'],
    think: ['首段说博物馆因 AI 出现个性化导览、保护藏品、挖掘故事', '下文分别展开 visitor interaction / preserving artworks / educational value', 'C 项 In short, AI is redefining the museum in all respects 总结并总起', '选 C'],
    form: '选择 C', check: '是否用 In short 的总结功能并覆盖 all respects，且能统领下文三个分论点。',
    pitfalls: ['选 E 泛谈博物馆功能，未扣 AI', '选 F 只接下一段，不能总起全文']
  },
  {
    n: 37, short: '七选五·指代衔接', tool: '指代衔接法',
    first: ['空在两段间：上句 recommendation engines，下句 These digital assistants', '找选项含 AI-powered virtual guides，可与 These digital assistants 对应', '注意 F 项 Furthermore 的递进关系'],
    think: ['上文说智能推荐引擎分析数据、推荐展品', '下文 These digital assistants 指数字化助手', 'F 项说 AI 虚拟导览员正在替代传统导游，下文 these 正好回指', '选 F'],
    form: '选择 F', check: '是否用 These digital assistants 回指 F 项的 AI-powered virtual guides，并保持访客互动话题。',
    pitfalls: ['选 G 讲图像识别保护藏品，与访客互动无关', '选 B 隐私问题不在本段']
  },
  {
    n: 38, short: '七选五·递进承接', tool: '递进承接法',
    first: ['空在段中：上文 AI 识别细微损坏迹象，下文 Moreover 预测衰败', '找选项含 This capability，承接前句能力并引出修复', '注意与下文 Moreover 的递进顺序'],
    think: ['上文说 AI 能发现裂缝、变色等细微损坏', 'A 项“这种能力使及时修复成为可能”承接', '下文 Moreover 再进一步说预测衰败模式、采取预防措施', '选 A'],
    form: '选择 A', check: '是否 This capability 指代前句识别能力，且 timely restoration 与后文 preventive measures 构成递进。',
    pitfalls: ['选 G 重复 AI 图像识别，与下文 Moreover 不搭', '选 E 泛谈学习空间']
  },
  {
    n: 39, short: '七选五·例证承接', tool: '例证承接法',
    first: ['空在段首：本段讲 AI 提升儿童与家庭的教育价值', '下文 For instance 举例互动展品按偏好调整内容难度', '找能概括“按年龄/学习风格定制”的总述句'],
    think: ['上文主题是教育价值', 'D 项“按不同年龄段与学习风格定制学习体验”是概括', '下文 For instance 用互动展品举例具体说明', '选 D'],
    form: '选择 D', check: '是否 D 是总述句，For instance 是对它的举例，而不是另一个并列观点。',
    pitfalls: ['选 E 泛泛说博物馆是学习场所，未扣 AI', '选 C 总结全文，位置不对']
  },
  {
    n: 40, short: '七选五·前后呼应', tool: '前后呼应法',
    first: ['空在段末：前文说与伦理学家制定公平算法，后文说应制定严格政策保护访客信息', '找选项含 privacy / information，与后文 protect visitors\' information 呼应', 'B 项 visitor data collection raises privacy issues'],
    think: ['本段讲 AI 伦理挑战', 'B 项“访客数据收集引发隐私问题”承接前文', '后文 Strict policies should be established to protect visitors\' information 直接承接', '选 B'],
    form: '选择 B', check: '是否 privacy 与后文 information protection 前后呼应，逻辑为“提出问题—制定对策”。',
    pitfalls: ['选 E 学习空间，与伦理无关', '选 G 图像识别，与隐私无关']
  }
];
