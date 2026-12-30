export const listeningCards = [
  {
    n: 1, short: '听力·身份判断', tool: '身份场景推断法',
    first: ['问 Who is the man：判断人物身份，不是复述事实', '圈对话线索：办门禁卡、带参观、向大家打招呼、再谈工作职责', '注意女士语气是接待新同事，不是面试官或客户拜访'],
    think: ['男士问进楼是否需要门禁卡：不熟悉办公场所', '女士说卡下午给，先带他四处看看、和大家打招呼，再谈工作职责', '这是新员工入职接待流程，男士是新员工', '选 C'],
    form: '选择 C（A new staff member）', check: '回看女士的接待安排是否指向“入职”：办卡—参观—介绍同事—谈职责，而不是面试或商务拜访。',
    pitfalls: ['把“谈工作职责”误当求职面试，选 job applicant', '看到 business 相关词就选 client，忽略办卡和参观流程']
  },
  {
    n: 2, short: '听力·场景判断', tool: '身份场景推断法',
    first: ['问 Where does the conversation probably take place：抓场所词', '圈 roast beef、chef\'s signature dish、can\'t manage any more', '区分餐厅、办公室、杂货店各自的功能词'],
    think: ['女士请男士再吃些烤牛肉，并说这是“主厨招牌菜”', '男士说很好吃但吃不下了，属于餐后劝菜', '对话发生在餐厅', '选 B'],
    form: '选择 B（In a restaurant）', check: '场景词是否对应餐桌服务：roast beef、chef、吃不下，而不是购物货架或办公室茶水间。',
    pitfalls: ['把 chef 误当办公室茶水间闲聊', '听到 roast beef 就当超市商品，选 grocery store']
  },
  {
    n: 3, short: '听力·主旨概括', tool: '主旨概括法',
    first: ['问 What are the speakers talking about：抓共同话题', '圈 this one in the newspaper、fishermen at Lake Victoria、photographer', '判断谈论对象是照片、渔民还是国家'],
    think: ['女士指着报纸上的一张照片：坦桑尼亚维多利亚湖渔民捕鱼', '男士称赞摄影师捕捉到的独特氛围', '两人围绕的是这张照片', '选 A'],
    form: '选择 A（A picture）', check: '是否围绕“this one in the newspaper”这张照片，而不是讨论渔业或国家。',
    pitfalls: ['把 Lake Victoria / Tanzania 当主题，选 country', '把照片内容 fishermen 当主题，选 fisherman']
  },
  {
    n: 4, short: '听力·建议推断', tool: '意图建议推断法',
    first: ['问 What does the woman suggest Max do：听建议，不是听事实', '圈 almost midnight、long drive tomorrow、another 15 minutes from my travel blog', '从时间和明天行程推断女士真正想让他做什么'],
    think: ['女士说快午夜了，Max 明天还要开长途车', 'Max 说再写 15 分钟旅行博客就结束', '言下之意是别再写博客，去睡觉', '选 A'],
    form: '选择 A（Go to bed）', check: '是否从“午夜＋明天长途驾驶”推出“去睡觉”，而不是被 blog 带偏。',
    pitfalls: ['被 travel blog 吸引，选 update his blog', '把 long drive 误读成提醒小心驾驶']
  },
  {
    n: 5, short: '听力·目的判断', tool: '意图建议推断法',
    first: ['问 Why does Sarah make the phone call：判断来电目的', '圈 stuck on the highway、serious accident、can\'t arrive before noon、meet this afternoon', '把“请求改时间”与“推迟会面”对应'],
    think: ['Sarah 说高速上出事故，中午前赶不到', '她问能否下午见面，男士答两点后有空', '来电目的是推迟会议', '选 C'],
    form: '选择 C（To postpone a meeting）', check: '是否抓住 can\'t arrive before noon / meet this afternoon 的改期请求，而不是请假或投诉。',
    pitfalls: ['听到 serious accident 误选 complaint', '把 stuck on the highway 当成 sick leave']
  },
  {
    n: 6, short: '听力·比较信息', tool: '比较信息定位法',
    first: ['问 different from London：找比较点', '圈 relaxing and manageable、unlike London、don\'t feel constant pressure', '把比较结果归为生活压力，而不是城市规划或景点'],
    think: ['Lisa 说哥本哈根有大城市都有的咖啡馆、剧院、博物馆', '但它让人放松、易于应对；不像伦敦有持续压力', '差异是 less stressful life', '选 A'],
    form: '选择 A（A less stressful life）', check: '比较对象是否落在“生活压力”上，而不是城市设施数量或旅游景点。',
    pitfalls: ['看到 cafes / theaters / museums 就选 better city planning', '把 relaxing 误读成 tourist sites 更多']
  },
  {
    n: 7, short: '听力·原因定位', tool: '细节定位法',
    first: ['问 Why did Lisa originally come：最初来的原因', '圈 originally、three-month project、law firm、permanent job', '区分“最初来”与“后来留下”的原因'],
    think: ['男士问最初是否因为这种生活方式而来', 'Lisa 说 originally came for a three-month project at a law firm', '项目结束后律所提供长期工作，她才留下', '选 B'],
    form: '选择 B（To do a short-term project）', check: '是否锁定 originally 对应“短期项目”，不是后来 permanent job 留下的原因。',
    pitfalls: ['把 permanent job 当作最初来因', '听到 law firm 就猜 permanent job']
  },
  {
    n: 8, short: '听力·数字计算', tool: '数字计算法',
    first: ['问 total budget：总预算，不是单价', '圈 twenty people、30 pounds per person', '总预算＝人数×人均，需要做一步乘法'],
    think: ['预计 20 人参加', '每人预算 30 英镑', '20 × 30 ＝ 600 英镑', '选 C'],
    form: '选择 C（£600）', check: '是否真的做了乘法；£200/£300 是未乘人数或算错的干扰项。',
    pitfalls: ['只抓住 30 英镑，漏乘人数', '把 twenty 听错或直接拿选项凑数']
  },
  {
    n: 9, short: '听力·细节定位', tool: '细节定位法',
    first: ['问 What occasion：晚宴目的', '圈 honor a staff member、retiring next month', '在退休、产品发布、分部开业中选'],
    think: ['女士问是否为了特殊场合', 'Mike 说要表彰一位下个月退休的员工', '场合是员工退休', '选 A'],
    form: '选择 A（The retirement of an employee）', check: '是否对应 retiring，而不是 launch 或 opening。',
    pitfalls: ['听到 next Tuesday 误当产品发布', '忽略 retiring，选 branch office']
  },
  {
    n: 10, short: '听力·细节定位', tool: '细节定位法',
    first: ['问 What is the woman going to do：女士下一步行动', '圈 detailed menu with prices、email it to mikelee@…、I\'m on it', '区分点单、送账单、邮件发菜单'],
    think: ['女士问要不要带价格的详细菜单', '男士请把菜单发到邮箱 mikelee@gilbert.com', '女士答 No problem, I\'m on it', '女士将给男士邮件发菜单', '选 C'],
    form: '选择 C（Email him a menu）', check: '是否抓住 email it 的请求与女士 I\'m on it 的回应。',
    pitfalls: ['看到 menu 就选 take his order', '把 bill 与 email menu 混淆']
  },
  {
    n: 11, short: '听力·身份判断', tool: '身份场景推断法',
    first: ['问 What does Jenny do：判断职业', '圈 AI version of Jenny\'s singing voice、pop star、greatest hits', '从唱歌、金曲、流行歌手判断职业'],
    think: ['主持人说刚听到的歌是 AI 版 Jenny 的歌声', '对话提到这是 pop star 的新商业模式', 'Jenny 是流行歌手', '选 B'],
    form: '选择 B（She\'s a pop singer）', check: '是否从 singing voice / greatest hits / pop star 判断职业，而不是 AI 工程师或电台主持。',
    pitfalls: ['听到 AI 就选 AI engineer', '把电台主持（说话人）当成 Jenny']
  },
  {
    n: 12, short: '听力·态度判断', tool: '观点态度推断法',
    first: ['问 How does the woman feel about what Jenny has done', '圈 incredible、AI clone voice worked hard、attractive new business model', '判断态度指向商业获利，而非法律问题或公益'],
    think: ['女士感叹 Jenny 可能在家喝红酒，AI 分身替她唱歌', '她称这对 pop star 是 attractive new business model', '态度是“可获利的生意”', '选 C'],
    form: '选择 C（It could be a profitable business）', check: '是否抓住 attractive new business model 的积极商业评价。',
    pitfalls: ['看到 AI 克隆声音就选法律问题', '把 worked hard 的拟人当抱怨']
  },
  {
    n: 13, short: '听力·行动预测', tool: '行动预测法',
    first: ['问 What will the man do next：紧接的下一步动作', '圈 listeners want to hear Jenny\'s real voice、Now let\'s play…', 'next 指主持人紧接着做什么'],
    think: ['男士说一些听众来电想听 Jenny 的真声', '他说 Now let\'s play one of her greatest hits', '接下来播放歌曲', '选 A'],
    form: '选择 A（Play a song）', check: '是否锁定 Now let\'s play 的即时动作，而不是前面 listeners called 的干扰。',
    pitfalls: ['听到 listeners called 就选 contact a listener', '把 greatest hits 当作推荐节目']
  },
  {
    n: 14, short: '听力·细节定位', tool: '细节定位法',
    first: ['问 What does Evans say about ancient Babylonia', '圈 home to many things we use in cooking、vegetables or animals originated', '区分能源、语言、食物原产地'],
    think: ['Evans 说古巴比伦是今天烹饪许多食材的原产地', '约 50% 能量来自起源于此的蔬菜或动物', '古巴比伦是许多食物的发源地', '选 C'],
    form: '选择 C（It is the birthplace of many foods）', check: '是否对应 originated in this area 的食材，而不是“能源资源丰富”。',
    pitfalls: ['听到 energy 就选 rich in energy resources', '把 texts / languages 混为一谈']
  },
  {
    n: 15, short: '听力·时间对比', tool: '细节定位法',
    first: ['问 What did people initially think：最初看法', '圈 known since the 1920s、thought to be medical texts', '区分最初误解（medicine）与后来证实（food）'],
    think: ['Evans 说这些文献 1920 年代已知', '最初被认为是 medical texts', '后来 Bottéro 才证实是关于 food', '选 B'],
    form: '选择 B（Medicine）', check: '是否锁定 initially / thought to be 对应 medicine，而不是后来真相 cookery。',
    pitfalls: ['把后来证实的 food 当作 initially thought', '听到 texts 就选 education']
  },
  {
    n: 16, short: '听力·同义转述', tool: '同义转述法',
    first: ['问 What do we know about Jean Bottéro', '圈 1940s Mary Hussey suggested、people didn\'t believe、1980s Bottéro、indeed about food', '把 proved Mary Hussey right 与“证实 food”对应'],
    think: ['Mary Hussey 在 1940 年代提出文献可能关于食物，但当时没人信', '1980 年代 Bottéro 受托写文章，去 Yale 查证发现 indeed about food', 'Bottéro 证实了 Hussey 的观点', '选 A'],
    form: '选择 A（He proved Mary Hussey right）', check: '是否把“证实关于 food”转述为“证明 Hussey 正确”，而不是在 Yale 教书或首次翻译。',
    pitfalls: ['Hussey 是 American scholar，把 Yale 当成 Bottéro 教书', 'C 项 first to translate 无原文依据']
  },
  {
    n: 17, short: '听力·细节定位', tool: '细节定位法',
    first: ['问 What must the students wear：实验着装要求', '圈 safety glasses、at all times、even if you\'re only watching', '在 loose clothes、protective glasses、waterproof caps 中选'],
    think: ['规则第一条：safety glasses must be worn at all times', '即使只旁观也要戴', '对应 protective glasses', '选 B'],
    form: '选择 B（Protective glasses）', check: '是否把 safety glasses 同义对应到 protective glasses。',
    pitfalls: ['只听到 clothes 就选 loose clothes', '把 glasses 误当 caps']
  },
  {
    n: 18, short: '听力·应急规则', tool: '细节定位法',
    first: ['问 if a chemical container is knocked over：应急处理', '圈 DON\'T PANIC、Tell me immediately、I\'ll handle the cleanup', '区分报告老师、自己清理、查说明'],
    think: ['容器打翻不要慌', '立即告诉老师，由老师处理清理', '学生要做的是报告老师', '选 A'],
    form: '选择 A（Report to the teacher）', check: '是否抓住 Tell me immediately，而不是学生自己清理。',
    pitfalls: ['按常识选 clear up the mess', '忽略老师说的 I\'ll handle the cleanup']
  },
  {
    n: 19, short: '听力·目的推断', tool: '因果推断法',
    first: ['问 Why should the students switch roles：交换角色的目的', '圈 after every three trials、ensure everyone gets practice', '把 get practice 与 equal chance 对应'],
    think: ['每三次试验后交换角色', 'ensure everyone gets practice：每个人都有练习机会', '对应 equal chance to practice', '选 C'],
    form: '选择 C（To get an equal chance to practice）', check: '是否对应 get practice 的目的，而不是加速或复核结果。',
    pitfalls: ['听到 trials 就猜 double-check the final results', '把 switch roles 当成 speed up the experiment']
  },
  {
    n: 20, short: '听力·规则细节', tool: '细节定位法',
    first: ['问 What should the students do if they finish early：提前完成的安排', '圈 do not start a new experiment、clean your workspace thoroughly', '区分分析数据、清理工作台、开始新实验'],
    think: ['提前完成不要开始新实验', 'Instead 之后说 clean your workspace thoroughly', '应彻底清理工作台', '选 B'],
    form: '选择 B（Clean their workspace）', check: '是否抓住 do not…Instead… 的对比规则。',
    pitfalls: ['按实验课惯性选 analyze the data', '忽略 Instead 后面的 clean']
  }
];
