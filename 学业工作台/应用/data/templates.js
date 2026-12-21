/* templates.js — 语文/英语必修一的背诵、写作与阅读模板（只收必修一考法）
   字段：id / s 学科 / kind 类型 / title / hook 一句话抓手 / items 要点 / sample 模板句（可空）
   口径：篇目与题型按统编必修上、人教必修一整理；篇目以课本与老师要求为准。 */
window.WB_TEMPLATES = {
  schema: 'workbench/templates/v1',
  version: '1.2.0',
  updated: '2026-12-20',
  list: [
    /* ---------- 语文 · 必背（原文 + 注释 + 译文 + 特殊句式） ----------
       字段：text 原文段落 / notes 注释词条 / trans 译文 / gram 特殊句式与翻译考点
       gloss 由前端按 notes 自动加下划线，点词跳到注释。 */
    { id: 'YW-B1', s: 'YW', kind: '背诵', title: '沁园春·长沙', hook: '独立寒秋，湘江北去', audio: 'assets/audio/recite/朗读-必背语文-01-沁园春·长沙.mp3', items: ['“层林尽染”不是“尽染层林”', '“怅寥廓”的“怅”是感慨不是惆怅', '下片“曾记否”三问要连读'] },
    { id: 'YW-B2', s: 'YW', kind: '背诵', title: '短歌行', hook: '对酒当歌，人生几何', audio: 'assets/audio/recite/朗读-必背语文-02-短歌行.mp3', items: ['“譬如朝露”的譬', '“呦呦鹿鸣，食野之苹”', '“周公吐哺，天下归心”'] },
    { id: 'YW-B3', s: 'YW', kind: '背诵', title: '归园田居（其一）', hook: '少无适俗韵，性本爱丘山', audio: 'assets/audio/recite/朗读-必背语文-03-归园田居（其一）.mp3', items: ['“羁鸟恋旧林，池鱼思故渊”', '“暧暧远人村，依依墟里烟”', '“久在樊笼里，复得返自然”'] },
    { id: 'YW-B4', s: 'YW', kind: '背诵', title: '梦游天姥吟留别', hook: '海客谈瀛洲，烟涛微茫信难求', audio: 'assets/audio/recite/朗读-必背语文-04-梦游天姥吟留别.mp3', items: ['“势拔五岳掩赤城”', '“熊咆龙吟殷岩泉”的殷读 yǐn', '“安能摧眉折腰事权贵”'] },
    { id: 'YW-B5', s: 'YW', kind: '背诵', title: '登高', hook: '风急天高猿啸哀', audio: 'assets/audio/recite/朗读-必背语文-05-登高.mp3', items: ['七律对偶的骨架：四联全对', '“萧萧”“滚滚”是叠字炼字点', '尾联“新停浊酒杯”藏身世'],
      text: [
        '风急天高猿啸哀，渚清沙白鸟飞回。',
        '无边落木萧萧下，不尽长江滚滚来。',
        '万里悲秋常作客，百年多病独登台。',
        '艰难苦恨繁霜鬓，潦倒新停浊酒杯。'
      ],
      notes: [
        { w: '渚', d: '水中的小洲。' },
        { w: '回', d: '回旋、盘旋。写鸟在急风中打转，不是“飞回巢”。' },
        { w: '落木', d: '落叶。不说“落叶”而说“落木”，更见萧瑟与力度。' },
        { w: '萧萧', d: '落叶声，也带风急之感。' },
        { w: '百年', d: '一生、暮年，不是“一百年”。' },
        { w: '苦恨', d: '极恨、深恨。苦：极、甚。' },
        { w: '繁霜鬓', d: '鬓发白如浓霜。繁：多。' },
        { w: '新停', d: '刚刚停下（因肺病戒酒）。' },
        { w: '浊酒', d: '未滤清的酒，此处代指借酒浇愁。' }
      ],
      trans: [
        '风急天高，猿声哀鸣；水清沙白，鸟儿在风中盘旋。',
        '无边落叶萧萧而下，不尽长江滚滚而来。',
        '万里漂泊常年作客，一生多病独自登台。',
        '历尽艰难，深恨鬓发已白；穷困潦倒，刚刚停了这杯浊酒。'
      ],
      gram: [
        { q: '风急天高猿啸哀，渚清沙白鸟飞回', g: '对偶（工对）', x: '上下句六字全对：风—渚、急—清、天—沙、高—白。答题先点“对偶”，再说“以景写秋气之急”。' },
        { q: '无边落木萧萧下，不尽长江滚滚来', g: '叠字 + 空间对照', x: '“萧萧”“滚滚”叠字摹声摹势；落木向下、长江向东，一收一放，把个人渺小压在天地之间。' },
        { q: '万里悲秋常作客，百年多病独登台', g: '八重悲（句内叠加）', x: '万里、悲秋、作客、常、百年、多病、独、登台——八层意思压进十四字，是高考“赏析颈联”必答点。' },
        { q: '艰难苦恨繁霜鬓', g: '因果倒装', x: '正常语序是“因艰难苦恨而繁霜鬓”。翻译要补出“因……而……”，不能直译为“艰难苦恨使鬓发多”。' }
      ] },
    { id: 'YW-B6', s: 'YW', kind: '背诵', title: '琵琶行（并序）', hook: '浔阳江头夜送客', audio: 'assets/audio/recite/朗读-必背语文-06-琵琶行（并序）.mp3', items: ['“转轴拨弦三两声，未成曲调先有情”', '“大弦嘈嘈如急雨，小弦切切如私语”', '“同是天涯沦落人，相逢何必曾相识”'] },
    { id: 'YW-B7', s: 'YW', kind: '背诵', title: '念奴娇·赤壁怀古', hook: '大江东去，浪淘尽', audio: 'assets/audio/recite/朗读-必背语文-07-念奴娇·赤壁怀古.mp3', items: ['“乱石穿空，惊涛拍岸，卷起千堆雪”', '“羽扇纶巾”的纶读 guān', '“人生如梦，一尊还酹江月”'],
      text: [
        '大江东去，浪淘尽，千古风流人物。故垒西边，人道是，三国周郎赤壁。乱石穿空，惊涛拍岸，卷起千堆雪。江山如画，一时多少豪杰。',
        '遥想公瑾当年，小乔初嫁了，雄姿英发。羽扇纶巾，谈笑间，樯橹灰飞烟灭。故国神游，多情应笑我，早生华发。人生如梦，一尊还酹江月。'
      ],
      notes: [
        { w: '淘', d: '冲洗、淘汰。浪淘尽：浪把人物都冲走了。' },
        { w: '故垒', d: '旧时的营垒。' },
        { w: '周郎', d: '周瑜，二十四岁为吴将，人称周郎。' },
        { w: '纶巾', d: '青丝带做的头巾。纶读 guān，不读 lún。' },
        { w: '樯橹', d: '桅杆和船桨，代指曹操的水军战船。' },
        { w: '故国神游', d: '神游故地。故国：旧地，指赤壁。' },
        { w: '华发', d: '花白的头发。' },
        { w: '酹', d: '把酒洒在地上祭奠，读 lèi。' }
      ],
      trans: [
        '大江滚滚东流，浪涛冲尽了千古英雄人物。旧营垒的西边，人们说那就是三国周瑜大战的赤壁。乱石穿空，惊涛拍岸，卷起千堆雪浪。江山如画，一时涌现多少豪杰。',
        '遥想周瑜当年，小乔刚嫁给他，英姿勃发。手执羽扇、头戴纶巾，谈笑之间，曹军的战船就灰飞烟灭。神游故地，多情的人该笑我吧，这么早生出白发。人生如梦，还是把这杯酒洒向江中明月。'
      ],
      gram: [
        { q: '卷起千堆雪', g: '比喻（借喻）', x: '以“雪”喻浪花，不出现本体。赏析要写“以雪写浪之白、之密、之猛”。' },
        { q: '羽扇纶巾', g: '借代 + 外貌描写', x: '以手执羽扇、头戴纶巾代指儒将风度；写周瑜不写兵器写衣饰，突出从容。' },
        { q: '多情应笑我，早生华发', g: '倒装（应笑我多情）', x: '正常语序“应笑我多情”。翻译必须调序，否则句子讲不通。' },
        { q: '一尊还酹江月', g: '“尊”通“樽”', x: '尊：酒器，通“樽”。祭月是自我开解的动作，别答成“消极颓废”。' }
      ] },
    { id: 'YW-B8', s: 'YW', kind: '背诵', title: '永遇乐·京口北固亭怀古', hook: '千古江山，英雄无觅', audio: 'assets/audio/recite/朗读-必背语文-08-永遇乐·京口北固亭怀古.mp3', items: ['“舞榭歌台，风流总被雨打风吹去”', '“金戈铁马，气吞万里如虎”', '“廉颇老矣，尚能饭否”'] },
    { id: 'YW-B9', s: 'YW', kind: '背诵', title: '声声慢', hook: '寻寻觅觅，冷冷清清', audio: 'assets/audio/recite/朗读-必背语文-09-声声慢.mp3', items: ['十四叠字要连背', '“乍暖还寒时候，最难将息”', '“梧桐更兼细雨，到黄昏、点点滴滴”'] },
    { id: 'YW-B10', s: 'YW', kind: '背诵', title: '劝学（节选）', hook: '君子曰：学不可以已', audio: 'assets/audio/recite/朗读-必背语文-10-劝学（节选）.mp3', items: ['“青，取之于蓝，而青于蓝”', '“故不积跬步，无以至千里”', '“锲而不舍，金石可镂”的锲读 qiè'],
      text: [
        '君子曰：学不可以已。',
        '青，取之于蓝，而青于蓝；冰，水为之，而寒于水。木直中绳，輮以为轮，其曲中规。虽有槁暴，不复挺者，輮使之然也。故木受绳则直，金就砺则利，君子博学而日参省乎己，则知明而行无过矣。',
        '吾尝终日而思矣，不如须臾之所学也；吾尝跂而望矣，不如登高之博见也。登高而招，臂非加长也，而见者远；顺风而呼，声非加疾也，而闻者彰。假舆马者，非利足也，而致千里；假舟楫者，非能水也，而绝江河。君子生非异也，善假于物也。',
        '积土成山，风雨兴焉；积水成渊，蛟龙生焉；积善成德，而神明自得，圣心备焉。故不积跬步，无以至千里；不积小流，无以成江海。骐骥一跃，不能十步；驽马十驾，功在不舍。锲而舍之，朽木不折；锲而不舍，金石可镂。蚓无爪牙之利，筋骨之强，上食埃土，下饮黄泉，用心一也。蟹六跪而二螯，非蛇鳝之穴无可寄托者，用心躁也。'
      ],
      notes: [
        { w: '已', d: '停止。学不可以已：学习不能停。' },
        { w: '蓝', d: '蓝草，可制靛青。不是“蓝色”。' },
        { w: '中绳', d: '合于墨线。中：符合，读 zhòng；绳：木工墨线。' },
        { w: '輮', d: '通“煣”，用火烤使木材弯曲。' },
        { w: '规', d: '圆规。其曲中规：它的弯度合于圆规。' },
        { w: '槁暴', d: '槁：枯干；暴：晒，读 pù。' },
        { w: '挺', d: '直。不复挺：不再挺直。' },
        { w: '就砺', d: '放到磨刀石上磨。砺：磨刀石。' },
        { w: '参省', d: '检验反省。参：验；省：省察，读 xǐng。' },
        { w: '知', d: '通“智”，见识、智慧。' },
        { w: '须臾', d: '片刻。' },
        { w: '跂', d: '踮起脚跟，读 qǐ。' },
        { w: '疾', d: '强、洪亮，不是“快速”。' },
        { w: '彰', d: '清楚、明显。' },
        { w: '假', d: '借助。全文的文眼。' },
        { w: '舆马', d: '车马。' },
        { w: '致', d: '到达。' },
        { w: '水', d: '名词作动词，游水。' },
        { w: '绝', d: '横渡。' },
        { w: '生', d: '通“性”，资质、禀赋。' },
        { w: '兴焉', d: '兴：兴起；焉：兼词，相当于“于此”。' },
        { w: '跬步', d: '半步。古人以跨出一脚为跬，两脚为步。' },
        { w: '无以', d: '没有用来……的（办法）。固定结构。' },
        { w: '骐骥', d: '骏马。' },
        { w: '驽马十驾', d: '劣马拉车走十天。驾：马拉车走一天的路程。' },
        { w: '锲', d: '刻，读 qiè。' },
        { w: '镂', d: '雕刻，读 lòu。' },
        { w: '六跪', d: '六条腿。跪：蟹脚。' },
        { w: '螯', d: '螃蟹的大钳，读 áo。' },
        { w: '躁', d: '浮躁、不专心。' }
      ],
      trans: [
        '君子说：学习是不可以停止的。',
        '靛青从蓝草中提取，却比蓝草更青；冰是水凝成的，却比水更寒。木材直得合于墨线，用火烤弯做成车轮，它的弯度就合于圆规。即使又晒干，也不再挺直，是用火烤使它这样的。所以木材经墨线量过就能取直，金属放到磨刀石上磨就锋利，君子广泛学习并每天检验反省自己，就见识明达、行为无过了。',
        '我曾经整天地想，不如片刻学到的；我曾经踮脚远望，不如登高看得广。登高招手，手臂没加长，可远处的人看得见；顺风呼喊，声音没加强，可听的人听得清。借助车马的人，不是脚快，却能到达千里；借助船只的人，不是会游水，却能横渡江河。君子的资质并非与人不同，只是善于借助外物罢了。',
        '堆土成山，风雨就从这里兴起；积水成渊，蛟龙就在这里生长；积累善行养成品德，精神自然获得，圣人的心境就具备了。所以不积累半步，就无法到达千里；不汇聚细流，就无法形成江海。骏马一跃，不能超过十步；劣马拉车十天，成功在于不停。刻几下就放弃，朽木也刻不断；不停地刻，金石也能雕透。蚯蚓没有锋利的爪牙、强健的筋骨，向上吃泥土，向下饮地下水，是心思专一。螃蟹有六条腿两只钳，没有蛇鳝的洞穴就无处安身，是心思浮躁。'
      ],
      gram: [
        { q: '虽有槁暴，不复挺者，輮使之然也', g: '判断句（“……者，……也”）', x: '“者”表停顿、“也”表判断。翻译要加“是……的”。' },
        { q: '青，取之于蓝，而青于蓝', g: '状语后置（于蓝取之 / 于蓝青）', x: '两个“于蓝”都在动词后。翻译调序为“从蓝草中提取”“比蓝草更青”。' },
        { q: '蚓无爪牙之利，筋骨之强', g: '定语后置（利之爪牙）', x: '“之”是定语后置的标志。译作“锋利的爪牙、强健的筋骨”，这是高考翻译高频句。' },
        { q: '非蛇鳝之穴无可寄托者，用心躁也', g: '判断句 + 省略', x: '省略主语“蟹”；“用心躁也”是判断谓语。别译成“使用心思浮躁”。' },
        { q: '假舟楫者，非能水也', g: '名词作动词（水：游水）', x: '“能水”不能译成“能水”，要译“会游水”。' },
        { q: '君子生非异也，善假于物也', g: '通假（生→性）+ 判断句', x: '“生”通“性”，资质。两个“也”都是判断语气。' },
        { q: '木直中绳，輮以为轮', g: '省略句（輮〔之〕以为轮）', x: '“輮”后省略宾语“之”，指木材。必须补出来译“用火烤（它）把它做成车轮”，不补则动作主体错成人。' },
        { q: '上食埃土，下饮黄泉', g: '名词作状语（上／下）', x: '方位名词直接修饰动词，译“向上吃泥土，向下饮地下水”。译成“上面吃泥土”就把状语当主语，是常见失分。' },
        { q: '非蛇鳝之穴无可寄托者', g: '固定结构（无可……者）＋判断', x: '“无可”＝没有可以……的地方；整句判断：这是因为它心思浮躁。固定结构不能拆字硬译。' }
      ] },
    { id: 'YW-B11', s: 'YW', kind: '背诵', title: '师说', hook: '古之学者必有师', audio: 'assets/audio/recite/朗读-必背语文-11-师说.mp3', items: ['“师者，所以传道受业解惑也”', '“是故无贵无贱，无长无少”', '“闻道有先后，术业有专攻”'],
      text: [
        '古之学者必有师。师者，所以传道受业解惑也。人非生而知之者，孰能无惑？惑而不从师，其为惑也，终不解矣。',
        '生乎吾前，其闻道也固先乎吾，吾从而师之；生乎吾后，其闻道也亦先乎吾，吾从而师之。吾师道也，夫庸知其年之先后生于吾乎？是故无贵无贱，无长无少，道之所存，师之所存也。',
        '嗟乎！师道之不传也久矣！欲人之无惑也难矣！古之圣人，其出人也远矣，犹且从师而问焉；今之众人，其下圣人也亦远矣，而耻学于师。是故圣益圣，愚益愚。',
        '圣人无常师。孔子师郯子、苌弘、师襄、老聃。郯子之徒，其贤不及孔子。孔子曰：三人行，则必有我师。是故弟子不必不如师，师不必贤于弟子，闻道有先后，术业有专攻，如是而已。'
      ],
      notes: [
        { w: '学者', d: '求学的人。不是“有学问的人”。' },
        { w: '所以', d: '用来……的（凭借）。不是表因果的“所以”。' },
        { w: '受', d: '通“授”，传授。' },
        { w: '孰', d: '谁。' },
        { w: '惑而不从师', d: '有了疑难却不跟老师学。从：跟从。' },
        { w: '闻道', d: '懂得道理。闻：听见、领会。' },
        { w: '师之', d: '以之为师，意动用法。' },
        { w: '庸知', d: '岂知、哪管。庸：表反问。' },
        { w: '无', d: '无论，不分。' },
        { w: '师道', d: '从师（求学）的风尚。' },
        { w: '出人', d: '超出一般人。' },
        { w: '众人', d: '一般人、普通人。不是“许多人”。' },
        { w: '耻学于师', d: '以向老师学习为耻。耻：意动；于师：状语后置。' },
        { w: '圣益圣', d: '圣人更加圣明。前“圣”是名词，后“圣”是形容词。' },
        { w: '常师', d: '固定的老师。' },
        { w: '之徒', d: '这类人。' },
        { w: '不必', d: '不一定。古今异义，不是“不需要”。' },
        { w: '攻', d: '学习、研究。术业有专攻：学问技艺各有专门的研究。' }
      ],
      trans: [
        '古代求学的人一定有老师。老师，是用来传授道理、讲授学业、解答疑难的人。人不是生下来就懂得道理的，谁能没有疑难？有了疑难却不跟老师学，那些疑难终究不能解决。',
        '出生在我之前的人，他懂得道理本来就早于我，我跟从他并以他为师；出生在我之后的人，他懂得道理也早于我，我也跟从他并以他为师。我学的是道理，哪里用得着管他的年龄比我大还是比我小呢？所以无论地位高低、无论年纪大小，道理在哪里，老师就在哪里。',
        '唉！从师的风尚不流传已经很久了！要想让人没有疑难就难了！古代的圣人，他们超出一般人很远，尚且跟从老师请教；如今的一般人，他们低于圣人也远，却以向老师学习为耻。所以圣人更加圣明，愚人更加愚昧。',
        '圣人没有固定的老师。孔子以郯子、苌弘、师襄、老聃为师。郯子这些人，他们的贤能比不上孔子。孔子说：三个人同行，其中就一定有我的老师。所以学生不一定不如老师，老师不一定比学生贤能，懂得道理有先有后，学问技艺各有专门的研究，如此罢了。'
      ],
      gram: [
        { q: '师者，所以传道受业解惑也', g: '判断句 + “所以”固定结构 + 通假（受→授）', x: '三个考点压在一句：判断语气、“所以”译“用来……的”、“受”通“授”。翻译缺一个点就扣分。' },
        { q: '吾从而师之', g: '意动用法（以……为师）', x: '“师”是名词的意动，译“把他当作老师”。不能译“跟从他老师他”。' },
        { q: '而耻学于师', g: '意动 + 状语后置', x: '“耻”译“以……为耻”，“于师”后置，译“向老师学习”。' },
        { q: '句读之不知，惑之不解', g: '宾语前置（“之”为标志）', x: '此句不在选段内，但同篇必考：译“不懂得断句，不能解决疑难”。' },
        { q: '其闻道也固先乎吾', g: '状语后置（先乎吾）', x: '“乎”相当于“于”。译“本来就早于我”。' },
        { q: '道之所存，师之所存也', g: '判断句 + “所”字结构', x: '两个“所”指“存在的地方”。译“道理存在的地方，就是老师存在的地方”。' },
        { q: '不拘于时，学于余', g: '被动句（“于”引施事）', x: '此句在选段之外，同篇必考。第一个“于”表被动，译“不受时俗限制”；第二个“于”是“向”。两处“于”不能都译“在”。' },
        { q: '其下圣人也亦远矣', g: '名词作动词（下：低于）', x: '“下”处在谓语位置，译“低于”。译成“下面”整句不通。' }
      ] },
    { id: 'YW-B12', s: 'YW', kind: '背诵', title: '赤壁赋', hook: '壬戌之秋，七月既望', audio: 'assets/audio/recite/朗读-必背语文-12-赤壁赋.mp3', items: ['“白露横江，水光接天”', '“寄蜉蝣于天地，渺沧海之一粟”', '“惟江上之清风，与山间之明月”'],
      text: [
        '壬戌之秋，七月既望，苏子与客泛舟游于赤壁之下。清风徐来，水波不兴。举酒属客，诵明月之诗，歌窈窕之章。少焉，月出于东山之上，徘徊于斗牛之间。白露横江，水光接天。纵一苇之所如，凌万顷之茫然。',
        '况吾与子渔樵于江渚之上，侣鱼虾而友麋鹿，驾一叶之扁舟，举匏樽以相属。寄蜉蝣于天地，渺沧海之一粟。哀吾生之须臾，羡长江之无穷。',
        '客喜而笑，洗盏更酌。肴核既尽，杯盘狼籍。相与枕藉乎舟中，不知东方之既白。'
      ],
      notes: [
        { w: '既望', d: '农历十六日。望：十五；既：已经、过了。' },
        { w: '属', d: '通“嘱”，这里指劝人饮酒，读 zhǔ。' },
        { w: '少焉', d: '一会儿。' },
        { w: '斗牛', d: '斗宿和牛宿，星宿名，不是“斗牛（比赛）”。' },
        { w: '白露', d: '白茫茫的水汽。不是“秋天的露水”。' },
        { w: '纵', d: '任凭。' },
        { w: '一苇', d: '像一片苇叶的小船，喻船小。' },
        { w: '凌', d: '越过。' },
        { w: '茫然', d: '旷远的样子，形容江面浩渺。' },
        { w: '渔樵', d: '名词作动词，打鱼砍柴。' },
        { w: '侣鱼虾而友麋鹿', d: '“侣”“友”名词的意动：以……为伴侣、以……为朋友。' },
        { w: '匏樽', d: '用葫芦做的酒器。' },
        { w: '蜉蝣', d: '朝生暮死的小虫，喻生命短暂。' },
        { w: '须臾', d: '片刻。' },
        { w: '狼籍', d: '凌乱。今作“狼藉”。' },
        { w: '枕藉', d: '交错地枕着躺着。' },
        { w: '既白', d: '已经天亮。既：已经。' }
      ],
      trans: [
        '壬戌年秋天，七月十六日，我和客人乘船在赤壁之下游玩。清风缓缓吹来，水面没有波纹。我举杯劝客人喝酒，吟诵《明月》诗，歌唱“窈窕”一章。一会儿，月亮从东山上升起，在斗宿和牛宿之间徘徊。白茫茫的水汽笼罩江面，水光与天相接。任凭这叶小舟漂流，越过那浩渺无际的江面。',
        '何况我和你在江边沙洲上打鱼砍柴，以鱼虾为伴侣、以麋鹿为朋友，驾着一叶小舟，举起葫芦做的酒杯互相劝酒。像蜉蝣一样寄身于天地之间，渺小得像大海里的一粒米。哀叹我们生命短暂，羡慕长江的无穷无尽。',
        '客人高兴地笑了，洗净酒杯重新斟酒。菜肴果品已经吃完，杯盘凌乱。大家交错着睡在船中，不知道东方已经天亮。'
      ],
      gram: [
        { q: '苏子与客泛舟游于赤壁之下', g: '状语后置（于赤壁之下）', x: '译“在赤壁之下泛舟游玩”，介词结构要提前。' },
        { q: '月出于东山之上，徘徊于斗牛之间', g: '状语后置（两处“于”）', x: '两个“于……”都后置；考试常考“于”的译法：从、在。' },
        { q: '凌万顷之茫然', g: '定语后置（茫然之万顷）', x: '“之”是标志，译“越过那浩渺无际的江面”。' },
        { q: '侣鱼虾而友麋鹿', g: '名词意动（以……为侣、为友）', x: '译“以鱼虾为伴侣，以麋鹿为朋友”，不能译“陪伴鱼虾”。' },
        { q: '寄蜉蝣于天地，渺沧海之一粟', g: '状语后置 + 比喻', x: '“于天地”后置；两句以蜉蝣、一粟写生命之短与人之小。' },
        { q: '相与枕藉乎舟中', g: '状语后置（乎舟中）', x: '“乎”相当于“于”。译“在船中互相枕着躺着”。' },
        { q: '舞幽壑之潜蛟，泣孤舟之嫠妇', g: '使动用法', x: '此句在节选段之外，同篇必考。“舞”“泣”都是使动：使深谷潜蛟起舞，使孤舟寡妇哭泣；主语是箫声，不是蛟龙寡妇。' },
        { q: '渺渺兮予怀', g: '主谓倒装', x: '谓语“渺渺”提前，译“我的情怀多么悠远”。按原序直译成“悠远啊我的情怀”，现代汉语不成立。' }
      ] },
    { id: 'YW-B13', s: 'YW', kind: '背诵', title: '静女', hook: '静女其姝，俟我于城隅', audio: 'assets/audio/recite/朗读-必背语文-13-静女.mp3', items: ['“爱而不见，搔首踟蹰”的细节', '“彤管有炜，说怿女美”的双关', '“匪女之为美，美人之贻”的递进'] },
    { id: 'YW-B14', s: 'YW', kind: '背诵', title: '涉江采芙蓉', hook: '涉江采芙蓉，兰泽多芳草', audio: 'assets/audio/recite/朗读-必背语文-14-涉江采芙蓉.mp3', items: ['“采之欲遗谁？所思在远道”', '“还顾望旧乡，长路漫浩浩”', '“同心而离居，忧伤以终老”'] },
    { id: 'YW-B15', s: 'YW', kind: '背诵', title: '虞美人', hook: '春花秋月何时了', audio: 'assets/audio/recite/朗读-必背语文-15-虞美人.mp3', items: ['“问君能有几多愁？恰似一江春水向东流”', '“故国不堪回首月明中”', '“雕栏玉砌应犹在，只是朱颜改”的对比'] },
    { id: 'YW-B16', s: 'YW', kind: '背诵', title: '鹊桥仙', hook: '纤云弄巧，飞星传恨', audio: 'assets/audio/recite/朗读-必背语文-16-鹊桥仙.mp3', items: ['“金风玉露一相逢，便胜却人间无数”', '“两情若是久长时，又岂在朝朝暮暮”', '“柔情似水，佳期如梦，忍顾鹊桥归路”'] },
    /* ---------- 语文 · 作文 ---------- */
    { id: 'YW-W1', s: 'YW', kind: '作文', title: '议论文：议论要有针对性', hook: '先立靶，再放箭', items: ['开头 3 行内出现观点句（不绕背景）', '分论点三层：是什么—为什么—怎么办，每层一个论据', '论据后必须有一句“这说明……”，不能只举不析', '结尾回扣材料关键词，不另起新观点'] },
    { id: 'YW-W2', s: 'YW', kind: '作文', title: '记叙文：写人要关注事例和细节', hook: '一个动作胜过三句评价', items: ['选一件事写透，不写生平简历', '细节三件：手、眼、一句原话', '情感转折点要有一处“停顿”', '结尾不喊口号，落到一个具体画面'] },
    { id: 'YW-W3', s: 'YW', kind: '作文', title: '文学短评', hook: '一句判断 + 两处文本证据', items: ['标题即判断，如“以乐景写哀情”', '每段一个证据：引原文 1~2 句再分析', '分析用“手法—效果—情感”三步', '不写成读后感，不整段复述情节'] },
    { id: 'YW-W4', s: 'YW', kind: '作文', title: '情景交融：写景要抓一处', hook: '景是情绪的替身', items: ['定点观察：一处景写三层（远—近—细部）', '至少一处感官转换（视→听/触）', '情绪不直说，用景的冷暖、动静暗示', '结尾让景再出现一次，形成回环'] },

    /* ---------- 语文 · 阅读 ---------- */
    { id: 'YW-R1', s: 'YW', kind: '阅读', title: '论述类文本：找论点与论据', hook: '先划观点句，再找它靠什么站住', items: ['论点常在首段末、段首、转折词后', '论据分事实与道理两类，各自标号', '论证方法：举例/引用/对比/比喻/因果', '选项排查：偷换概念、以偏概全、因果倒置、无中生有'] },
    { id: 'YW-R2', s: 'YW', kind: '阅读', title: '实用类文本：新闻与通讯', hook: '谁、做了什么、凭什么', items: ['导语抓 5W，通讯抓典型事例', '数据与引语是证据，答题要引用', '比较材料异同：先分角度再下判断'] },
    { id: 'YW-R3', s: 'YW', kind: '阅读', title: '文学类散文：线索与情感', hook: '一条线串起几处情', items: ['找线索：物、事、时空、情感', '情感变化画成折线，标转折处', '赏析题三步：手法—内容—效果（情感/主旨）', '作用题从“内容、结构、读者”三面答'] },
    { id: 'YW-R4', s: 'YW', kind: '阅读', title: '古代诗歌：意象—手法—情感', hook: '先看意象冷暖，再定情感方向', items: ['意象分类：自然、人事、器物', '手法：借景抒情、虚实、对比、用典、动静', '情感词要落到具体：不是“悲伤”，是“羁旅思乡”', '炼字题：解释字义→代入画面→说效果'] },
    { id: 'YW-R5', s: 'YW', kind: '阅读', title: '文言文：实词、句式、翻译', hook: '逐字对译，句式补全', items: ['实词先判断词性，再看活用', '特殊句式：判断、被动、宾语前置、状语后置、定语后置', '翻译三原则：留（人名地名）、删（虚词）、补（省略成分）', '得分点常在一词多义与句式上，逐点落地'] },

    /* ---------- 英语 · 应用文 ---------- */
    { id: 'YY-A1', s: 'YY', kind: '应用文', title: '建议信 / 申请信', hook: '三段：说明来意—给两三条理由—客套收尾', items: ['开头：I am writing to suggest / apply for…', '主体：First… Besides… What’s more…', '结尾：I would appreciate it if you could…', '不写中式长句，一句一个意思'] },
    { id: 'YY-A2', s: 'YY', kind: '应用文', title: '通知（Notice）', hook: '四要素：事、时、地、要求', items: ['标题 Notice 居中，正文一段或两段', '开头：To help students…, we will hold…', '要素齐全：who/when/where/what to bring', '结尾：Please sign up before… / Everyone is welcome.'] },
    { id: 'YY-A3', s: 'YY', kind: '应用文', title: '日记（Diary）', hook: '时态过去，感受一句', items: ['格式：日期 + 星期 + 天气', '主体按时间顺序写 2~3 件事', '结尾一句感受：It was a day worth remembering.', '多用一般过去时，感受句可现在时'] },
    { id: 'YY-A4', s: 'YY', kind: '应用文', title: '演讲稿（Speech）', hook: '称呼—观点—两点理由—号召', items: ['开头：Good morning, everyone. Today I’d like to talk about…', '主体：两个理由 + 一个例子', '结尾：Let’s take action from today.', '口语化，短句多，避免生僻词'] },

    /* ---------- 英语 · 读后续写 ---------- */
    { id: 'YY-C1', s: 'YY', kind: '续写', title: '读后续写五步', hook: '读结尾定情绪，再定两段各干什么', items: ['① 读原文：圈人物、冲突、最后一句', '② 定走向：第一段解决眼前问题，第二段落到变化/成长', '③ 分动作：每段 3~4 个动作链，不写心理独白', '④ 加一句环境或细节垫情绪', '⑤ 结尾一句回扣主题，不喊口号'] },
    { id: 'YY-C2', s: 'YY', kind: '续写', title: '三类万能句（动作/心理/环境）', hook: '每段各来一句，别堆', items: ['动作：He reached out, hesitated, and finally…', '心理：A wave of relief washed over him.', '环境：The sun broke through the clouds, as if…', '忌：突然、忽然连用；忌全篇 I felt…'] },

    /* ---------- 英语 · 必背（应用文模板与读后续写金句；2026-12-20 扩充） ---------- */
    { id: 'YY-B1', s: 'YY', kind: '背诵', title: '应用文开头句块', hook: '建议信 / 通知 / 演讲稿各背一句开头', audio: 'assets/audio/recite/朗读-必背英语-01-应用文开头句块.mp3', items: ['建议信/申请信：I am writing to suggest / apply for…', '通知：To help students…, we will hold…', '演讲稿：Good morning, everyone. Today I’d like to talk about…', '一句一个意思，不写中式长句'] },
    { id: 'YY-B2', s: 'YY', kind: '背诵', title: '应用文正文衔接句块', hook: 'First… Besides… What’s more…', audio: 'assets/audio/recite/朗读-必背英语-02-应用文正文衔接句块.mp3', items: ['三条理由衔接：First… Besides… What’s more…', '通知四要素：who / when / where / what to bring', '演讲稿主体：two reasons + one example', '正文每句只推进一步，别堆从句'] },
    { id: 'YY-B3', s: 'YY', kind: '背诵', title: '应用文收尾句块', hook: '礼貌结尾 + 号召 + 感受各一句', audio: 'assets/audio/recite/朗读-必背英语-03-应用文收尾句块.mp3', items: ['请求/感谢：I would appreciate it if you could…', '通知收尾：Please sign up before… / Everyone is welcome.', '演讲稿号召：Let’s take action from today.', '日记感受：It was a day worth remembering.'] },
    { id: 'YY-B4', s: 'YY', kind: '背诵', title: '读后续写三类句块', hook: '动作 / 心理 / 环境，每段各来一句', audio: 'assets/audio/recite/朗读-必背英语-04-读后续写三类句块.mp3', items: ['动作：He reached out, hesitated, and finally…', '心理：A wave of relief washed over him.', '环境：The sun broke through the clouds, as if…', '结尾回扣主题，不喊口号'] },
    { id: 'YY-B5', s: 'YY', kind: '背诵', title: '邀请信模板', hook: '发出邀请—活动细节—期待回复', audio: 'assets/audio/recite/朗读-必背英语-05-邀请信模板.mp3', items: ['开头：I am writing to invite you to take part in…', '活动：The activity will be held at/in… on…', '亮点：It will include… and…, which will help you…', '结尾：I would be grateful if you could accept my invitation.', '落款：I am looking forward to your early reply.'] },
    { id: 'YY-B6', s: 'YY', kind: '背诵', title: '建议信模板', hook: '共情引入—分层建议—客套收尾', audio: 'assets/audio/recite/朗读-必背英语-06-建议信模板.mp3', items: ['开头：Learning that you have trouble in…, I am writing to offer some practical suggestions.', '建议一：First, it is important that you should…', '建议二：Besides, it would be a good idea to…', '建议三：Most importantly, you might as well…', '结尾：I hope you will find these suggestions useful.'] },
    { id: 'YY-B7', s: 'YY', kind: '背诵', title: '感谢信模板', hook: '致谢—具体帮助—再次感谢', audio: 'assets/audio/recite/朗读-必背英语-07-感谢信模板.mp3', items: ['开头：I am writing to express my sincere gratitude for…', '细节：What impressed me most was that you…', '虚拟：Without your timely help, I could not have…', '结尾：Again, thank you for everything you have done for me.'] },
    { id: 'YY-B8', s: 'YY', kind: '背诵', title: '道歉信模板', hook: '道歉—解释—补救—请求谅解', audio: 'assets/audio/recite/朗读-必背英语-08-道歉信模板.mp3', items: ['开头：I am writing to apologize for…', '解释：The reason is that…', '补救：To make up for it, I would like to…', '结尾：I sincerely hope you can understand my situation and forgive me.'] },
    { id: 'YY-B9', s: 'YY', kind: '背诵', title: '申请信模板', hook: '申请岗位—个人优势—恳请机会', audio: 'assets/audio/recite/朗读-必背英语-09-申请信模板.mp3', items: ['开头：I am writing to apply for the position of…', '优势一：I am qualified because I have a good command of…', '优势二：Besides, I have experience in…, which makes me fit for the role.', '结尾：I would appreciate it if you could give me a chance.', '表态：I am ready to work hard to prove myself.'] },
    { id: 'YY-B10', s: 'YY', kind: '背诵', title: '通知模板', hook: '标题—目的—时间地点—要求', audio: 'assets/audio/recite/朗读-必背英语-10-通知模板.mp3', items: ['标题：NOTICE / Notice', '开头：To enrich students’ school life, an activity themed… will be held…', '细节：It will take place at… on…, during which…', '要求：Those who are interested are expected to…', '结尾：Please sign up before… / All are welcome.'] },
    { id: 'YY-B11', s: 'YY', kind: '背诵', title: '演讲稿模板', hook: '称呼—观点—理由—号召', audio: 'assets/audio/recite/朗读-必背英语-11-演讲稿模板.mp3', items: ['开头：Good morning, everyone! It is my great honor to stand here and talk about…', '观点：I strongly believe that…', '理由：There are two main reasons. First… Besides…', '例子：Take… for example.', '结尾：Let’s take action from today. Thank you for listening!'] },
    { id: 'YY-B12', s: 'YY', kind: '背诵', title: '倡议书模板', hook: '背景—倡议—三条做法—呼吁', audio: 'assets/audio/recite/朗读-必背英语-12-倡议书模板.mp3', items: ['开头：Recently, … has drawn wide attention. I am calling on all of us to…', '意义：… is of great significance, which enables us to…', '做法一：First, we should…', '做法二：Second, it is wise to…', '结尾：Every effort counts. Let’s take action right now!'] },
    { id: 'YY-B13', s: 'YY', kind: '背诵', title: '求助信模板', hook: '说明困难—具体问题—请求帮助', audio: 'assets/audio/recite/朗读-必背英语-13-求助信模板.mp3', items: ['开头：I am writing to turn to you for help because I have difficulty in…', '问题一：First, I don’t know how to…', '问题二：Besides, I wonder if you could give me some advice on…', '结尾：I would appreciate it if you could reply at your earliest convenience.'] },
    { id: 'YY-B14', s: 'YY', kind: '背诵', title: '介绍信模板', hook: '总体介绍—两个亮点—祝愿', audio: 'assets/audio/recite/朗读-必背英语-14-介绍信模板.mp3', items: ['开头：Delighted to hear that you are coming to…, I’d like to introduce…', '总体：As is known to us, … is famous for…', '亮点一：First, …', '亮点二：What’s more, …', '结尾：I believe you will enjoy your stay here.'] },
    { id: 'YY-B15', s: 'YY', kind: '背诵', title: '咨询信模板', hook: '说明来意—分点询问—期待回复', audio: 'assets/audio/recite/朗读-必背英语-15-咨询信模板.mp3', items: ['开头：I am writing to inquire about…', '问题一：First, I wonder whether…', '问题二：Besides, I would like to know…', '结尾：Your early and helpful reply will be highly appreciated.'] },
    { id: 'YY-B16', s: 'YY', kind: '背诵', title: '投诉信模板', hook: '投诉事由—具体问题—要求解决', audio: 'assets/audio/recite/朗读-必背英语-16-投诉信模板.mp3', items: ['开头：I am writing to complain about…', '问题：Much to my disappointment, …', '补充：What’s worse, …', '要求：I sincerely hope you will look into this matter and solve it as soon as possible.'] },
    { id: 'YY-B17', s: 'YY', kind: '背诵', title: '祝贺信模板', hook: '祝贺—肯定努力—祝愿', audio: 'assets/audio/recite/朗读-必背英语-17-祝贺信模板.mp3', items: ['开头：Learning that you have made great progress in…, I am writing to congratulate you.', '肯定：I know how hard you have worked, and your effort has finally paid off.', '祝愿：Please accept my sincere congratulations. Wish you all the best!'] },
    { id: 'YY-B18', s: 'YY', kind: '背诵', title: '投稿 / 征文模板', hook: '投稿来意—文章内容—请编辑指正', audio: 'assets/audio/recite/朗读-必背英语-18-投稿征文模板.mp3', items: ['开头：I am writing to submit my article titled “…” to…', '内容：The article focuses on…, aiming to…', '亮点：In the article, I mainly share… with readers.', '结尾：I would appreciate it if you could consider my article.'] },
    { id: 'YY-B19', s: 'YY', kind: '背诵', title: '续写衔接与时间过渡', hook: '接住段首句，用时间桥推进', audio: 'assets/audio/recite/朗读-必背英语-19-续写衔接与时间过渡.mp3', items: ['An unexpected thought flashed through my mind.', 'As time went by, my anxiety gradually faded away.', 'The next morning, the first light of dawn crept in.', 'Hardly had I realized what had happened when tears blurred my eyes.'] },
    { id: 'YY-B20', s: 'YY', kind: '背诵', title: '续写金句 · 紧张与恐惧', hook: '写身体反应，不直接写 I was afraid', audio: 'assets/audio/recite/朗读-必背英语-20-续写金句·紧张与恐惧.mp3', items: ['My heart pounded against my ribs.', 'My hands trembled as I reached for…', 'A cold sweat broke out on my forehead.', 'I held my breath, every muscle tense.'] },
    { id: 'YY-B21', s: 'YY', kind: '背诵', title: '续写金句 · 勇气与决心', hook: '呼吸—动作—决心，三步写出转折', audio: 'assets/audio/recite/朗读-必背英语-21-续写金句·勇气与决心.mp3', items: ['I took a deep breath and stepped forward.', 'I clenched my fists and made up my mind.', 'With renewed determination, I…', 'I squared my shoulders and looked straight ahead.'] },
    { id: 'YY-B22', s: 'YY', kind: '背诵', title: '续写金句 · 温暖与感动', hook: '不用 happy，用暖流、泪水、喉咙发紧', audio: 'assets/audio/recite/朗读-必背英语-22-续写金句·温暖与感动.mp3', items: ['A wave of warmth washed over me.', 'Tears welled up in my eyes.', 'My throat tightened with emotion.', 'I felt my heart swell with gratitude.'] },
    { id: 'YY-B23', s: 'YY', kind: '背诵', title: '续写金句 · 愧疚与失落', hook: '尴尬、愧疚、难过各备一句', audio: 'assets/audio/recite/朗读-必背英语-23-续写金句·愧疚与失落.mp3', items: ['My face burned with embarrassment.', 'A strong sense of guilt flooded into my heart.', 'My heart sank the moment I realized my mistake.', 'My vision blurred as tears spilled down my cheeks.'] },
    { id: 'YY-B24', s: 'YY', kind: '背诵', title: '续写金句 · 环境烘托', hook: '暖景写希望，冷景写压抑', audio: 'assets/audio/recite/朗读-必背英语-24-续写金句·环境烘托.mp3', items: ['The warm sunlight filtered through the leaves, casting soft spots on the ground.', 'Outside, the wind howled; inside, the fire crackled.', 'The rain kept pouring down, blurring my sight and confusing my mind.', 'A gentle breeze brushed my cheeks, sweeping away my anxiety.'] },
    { id: 'YY-B25', s: 'YY', kind: '背诵', title: '续写金句 · 对话与动作链', hook: '对话带动作，动作连成链', audio: 'assets/audio/recite/朗读-必背英语-25-续写金句·对话与动作链.mp3', items: ['Hearing his words, I stepped forward, looked into his eyes, and said…', '“…,” he whispered, his voice trembling.', 'She laughed, wiping a tear from her cheek.', 'Without hesitation, he rushed forward and offered a helping hand.'] },
    { id: 'YY-B26', s: 'YY', kind: '背诵', title: '续写金句 · 结尾升华', hook: '最后一句回扣主题，用具体感悟代替口号', audio: 'assets/audio/recite/朗读-必背英语-26-续写金句·结尾升华.mp3', items: ['It was this unique experience that made me realize that…', 'Every difficulty in life is an indispensable lesson for growth.', 'Small kindnesses, though tiny, can light up someone’s whole world.', 'Only by bravely facing challenges can we become better versions of ourselves.'] },

    /* ---------- 英语 · 阅读 ---------- */
    { id: 'YY-R1', s: 'YY', kind: '阅读', title: '主旨题', hook: '看首末段 + 每段首句', items: ['排除只覆盖一段的选项', '警惕“范围过大/过小”', '标题题选能概括全文且有吸引力的'] },
    { id: 'YY-R2', s: 'YY', kind: '阅读', title: '细节题', hook: '题干关键词回原文定位', items: ['同义替换是常见设题方式', '注意否定词与数字陷阱', '答案通常在定位句本身或下一句'] },
    { id: 'YY-R3', s: 'YY', kind: '阅读', title: '词义猜测', hook: '看它前后一句的定义、举例、对比', items: ['冒号、破折号、that is 后常是解释', '对比结构（but/unlike）给反义线索', '代入选项读一遍，看逻辑是否通'] },
    { id: 'YY-R4', s: 'YY', kind: '阅读', title: '七选五', hook: '先看位置，再看代词与连接词', items: ['段首多为概括句，段中多为衔接，段尾多为总结', 'this/these/it 指代前文名词', 'however/besides/for example 定逻辑方向'] }
  ]
};
