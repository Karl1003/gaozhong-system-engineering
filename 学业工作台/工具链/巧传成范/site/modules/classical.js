/* 巧传成范 · 文言文字典 + 词句镜
 * 查字：单字/固定结构给读音、核心义、义项谱系与逻辑关系；读句：给断句、解词、辨句式、串意提示。
 * 词义取高中文言高频义项；不内置例句、不代写整句译文。
 */
(function () {
  'use strict';

  var ENTRIES = [
    { w: '之', p: '代词 / 助词 / 动词', tags: ['虚词'],
      senses: ['代词：他（她、它）、这、那', '结构助词：的', '主谓之间取消句子独立性，不译', '宾语前置标志，不译', '动词：往、到……去'],
      tip: '先看“之”前后是什么：名词+之+名词多译“的”；主语+之+谓语多不译；动词+之多为代词。' },
    { w: '其', p: '代词 / 副词 / 语气词', tags: ['虚词'],
      senses: ['代词：他（她、它）的、那', '副词：大概、难道、还是', '语气词：表揣测、反问或祈使'],
      tip: '“其”作代词先找它指谁；作副词看句意是推测、反问还是祈使。' },
    { w: '而', p: '连词 / 代词', tags: ['虚词'],
      senses: ['表并列：又、并且', '表承接：就、接着', '表转折：却、但是', '表修饰：地、着', '表因果：因而'],
      tip: '先判断“而”前后是并列、先后、相反还是修饰关系，再定译法；不要一律译“而且”。' },
    { w: '以', p: '介词 / 连词 / 动词', tags: ['虚词'],
      senses: ['介词：用、拿、凭借、因为', '连词：来、以致', '动词：认为、任用', '名词：原因'],
      tip: '后面接名词多为介词“用/拿/凭”；接句子多为连词“来/因为”。' },
    { w: '于', p: '介词', tags: ['虚词'],
      senses: ['在、到、从', '向、对', '比（用于比较）', '被（引出施事）'],
      tip: '“于”后是地点多为“在/到”；形容词后多为“比”；动词后引出施事可能是被动。' },
    { w: '为', p: '介词 / 动词 / 助词', tags: ['虚词'],
      senses: ['介词：替、给、因为、被', '动词：做、成为、认为', '助词：与“何”呼应，表反问'],
      tip: '“为”读 wèi 多为“替/因为”；读 wéi 多为“做/成为/被”。先看搭配。' },
    { w: '乃', p: '副词 / 代词', tags: ['虚词'],
      senses: ['于是、就', '竟然、却', '才', '是、就是', '你的'],
      tip: '“乃”在句首多表承接“于是”；在谓语前表“竟然/才/就是”，按语气定。' },
    { w: '则', p: '连词 / 副词', tags: ['虚词'],
      senses: ['就、那么', '却', '是、就是', '如果'],
      tip: '“则”连接条件与结果多为“就”；对比句多为“却”；判断句多为“就是”。' },
    { w: '且', p: '连词 / 副词', tags: ['虚词'],
      senses: ['而且、并且', '尚且', '将要、将近', '暂且'],
      tip: '“且”在动词前多为“将要/暂且”；在分句间多为“而且/尚且”。' },
    { w: '若', p: '代词 / 连词 / 动词', tags: ['虚词'],
      senses: ['你、你们', '像、好像', '如果、假如', '及、比得上'],
      tip: '“若”后接人多为“你”；接假设分句多为“如果”；“若……然”多为“像……”。' },
    { w: '所', p: '助词 / 名词', tags: ['虚词'],
      senses: ['所字结构：所……的（人/事/物）', '地方、处所', '表被动：为……所……', '大约（表数目）'],
      tip: '“所”后接动词构成名词性短语；与“为”呼应多为被动。' },
    { w: '者', p: '助词 / 代词', tags: ['虚词'],
      senses: ['……的人（事、物）', '表判断：……者，……也', '表停顿，引出下文', '表原因'],
      tip: '“者”在主语后多为停顿/判断；在动词后多为“……的人”。' },
    { w: '也', p: '语气词', tags: ['虚词'],
      senses: ['表判断、肯定', '表陈述、解释', '表疑问、感叹', '句中表停顿'],
      tip: '句末“也”不都译“也”，多数只表判断/肯定，现代汉语可不译。' },
    { w: '乎', p: '语气词 / 介词', tags: ['虚词'],
      senses: ['表疑问：吗、呢', '表反问：难道……吗', '表感叹：啊', '介词：于、在'],
      tip: '句末“乎”看句意是疑问、反问还是感叹；在动词后作介词时多为“于”。' },
    { w: '焉', p: '兼词 / 代词 / 语气词', tags: ['虚词'],
      senses: ['兼词：于此、于之', '代词：哪里、怎么', '语气词：了、呢', '疑问代词：什么'],
      tip: '“焉”在句末常兼“于之”；在动词前多为疑问代词“哪里/怎么”。' },
    { w: '何', p: '疑问代词 / 副词', tags: ['虚词'],
      senses: ['什么、哪里', '为什么、怎么', '多么', '与“之”呼应，宾语前置'],
      tip: '“何”作宾语常前置；“何……之有”是固定反问。' },
    { w: '与', p: '连词 / 介词 / 动词', tags: ['虚词'],
      senses: ['和、同', '给、替', '参与', '赞许', '语气词：吗'],
      tip: '“与”连接两个名词多为“和”；后接动词多为“参与”；句末多为语气词。' },
    { w: '因', p: '介词 / 连词 / 动词', tags: ['虚词'],
      senses: ['顺着、凭借', '于是、就', '因为', '沿袭'],
      tip: '“因”后接名词多为“顺着/凭借”；接分句多为“于是”。' },
    { w: '遂', p: '副词', tags: ['虚词'],
      senses: ['于是、就', '终于、竟然', '成功、实现'],
      tip: '“遂”在句首多表承接“于是”；“遂迷”一类多为“竟然/终于”。' },
    { w: '既', p: '副词 / 连词', tags: ['虚词'],
      senses: ['已经、……以后', '既然', '不久'],
      tip: '“既”在动词前多为“已经”；“既……又……”表并列。' },

    { w: '爱', p: '动词', tags: ['实词'],
      senses: ['喜爱、爱护', '吝惜、舍不得', '爱惜'],
      tip: '“爱”后接财物多“吝惜”；后接人多“爱护/喜爱”。' },
    { w: '安', p: '形容词 / 代词 / 动词', tags: ['实词'],
      senses: ['安稳、安定', '怎么、哪里', '使……安定', '安置'],
      tip: '“安”在动词前多为疑问代词“怎么/哪里”；带宾语多为使动“使……安定”。' },
    { w: '被', p: '动词 / 介词', tags: ['实词', '通假'],
      senses: ['覆盖、披在身上', '遭受、蒙受', '表被动', '通“披”，穿'],
      tip: '“被”后接衣物多为“穿/披”；后接动词多为被动；注意通假。' },
    { w: '倍', p: '动词 / 数词', tags: ['实词', '通假'],
      senses: ['加倍、倍数', '通“背”，背叛', '更加'],
      tip: '“倍”后接数目多为“加倍”；“倍约/倍盟”多为通“背”。' },
    { w: '本', p: '名词 / 副词 / 动词', tags: ['实词'],
      senses: ['草木的根', '本来、原来', '推究、考察', '版本'],
      tip: '“本”在句首作状语多为“本来”；“本其成败”多为“推究”。' },
    { w: '兵', p: '名词', tags: ['实词'],
      senses: ['兵器', '军队、士兵', '战争、军事', '战略'],
      tip: '“兵”在“持/执”后多为兵器；在“起/用”后多为军队/战争。' },
    { w: '病', p: '名词 / 动词', tags: ['实词'],
      senses: ['疾病', '困苦、疲惫', '担心、忧虑', '责备、不满'],
      tip: '“病”后接宾语多为“担心/责备”；“病……矣”多为困苦。' },
    { w: '察', p: '动词', tags: ['实词'],
      senses: ['观察、看', '考察、明察', '选拔、举荐', '理解'],
      tip: '“察”后接人多为“考察/选拔”；“察其言”多为“观察”。' },
    { w: '朝', p: '名词 / 动词', tags: ['实词'],
      senses: ['早晨', '朝见、拜见', '朝廷', '朝代'],
      tip: '“朝”读 zhāo 多为早晨；读 cháo 多为朝见/朝廷。' },
    { w: '曾', p: '副词 / 形容词', tags: ['实词', '通假'],
      senses: ['曾经', '竟然、连……都', '通“层”，重叠'],
      tip: '“曾”在动词前多为“曾经/竟然”；“曾云”一类可通“层”。' },
    { w: '乘', p: '动词 / 量词', tags: ['实词'],
      senses: ['乘坐、驾', '趁着、凭借', '四马一车为一乘', '登上'],
      tip: '“乘”后接交通工具多为“乘坐”；“乘势/乘虚”多为“趁着”。' },
    { w: '诚', p: '形容词 / 副词 / 连词', tags: ['实词'],
      senses: ['诚实、真诚', '确实、的确', '如果、果真'],
      tip: '“诚”在句首多为“如果/果真”；在谓语前多为“确实”。' },
    { w: '除', p: '名词 / 动词', tags: ['实词'],
      senses: ['台阶', '清除、去掉', '授官、任命', '修治'],
      tip: '“除”后接官职多为“授官”；“除……之弊”多为“清除”。' },
    { w: '辞', p: '名词 / 动词', tags: ['实词'],
      senses: ['言辞、文辞', '推辞、不接受', '告别', '借口'],
      tip: '“辞”后接官职/赏赐多为“推辞”；“辞……去”多为“告别”。' },
    { w: '从', p: '动词 / 介词', tags: ['实词'],
      senses: ['跟随、跟从', '顺从、听从', '参与', '由、自'],
      tip: '“从”后接人多为“跟随”；“从……来”多为介词“由”。' },
    { w: '殆', p: '形容词 / 副词', tags: ['实词'],
      senses: ['危险', '大概、恐怕', '几乎、近于', '疲乏'],
      tip: '“殆”在句末多为“危险”；在谓语前多为“大概/几乎”。' },
    { w: '当', p: '动词 / 副词', tags: ['实词'],
      senses: ['面对、对着', '应当、应该', '抵挡', '判罪', '掌管'],
      tip: '“当”后接“其/之”多为“面对”；“当……罪”多为判罪。' },
    { w: '道', p: '名词 / 动词', tags: ['实词'],
      senses: ['道路', '道理、规律', '说、讲', '取道', '主张'],
      tip: '“道”后接“之/而”多为“说”；“道……上”多为道路。' },
    { w: '得', p: '动词 / 形容词', tags: ['实词', '通假'],
      senses: ['得到、获得', '能够、可以', '合宜、得当', '通“德”，感恩'],
      tip: '“得”后接动词多为“能够”；“得……心”多为“得人心”；注意通“德”。' },
    { w: '度', p: '名词 / 动词', tags: ['实词'],
      senses: ['计量、量长短', '推测、估计', '限度、法度', '渡过、越过'],
      tip: '“度”后接“其”多为“估计”；“度日/度河”多为“渡过”。' },
    { w: '非', p: '动词 / 形容词 / 副词', tags: ['实词'],
      senses: ['不是', '错误、不对', '责怪、非难', '除非'],
      tip: '“非”在判断句多为“不是”；“非……之”多为责怪。' },
    { w: '复', p: '动词 / 副词', tags: ['实词'],
      senses: ['返回', '再、又', '恢复', '回答'],
      tip: '“复”在动词前多为“再/又”；“复……国”多为“恢复”。' },
    { w: '负', p: '动词', tags: ['实词'],
      senses: ['背负、背着', '依仗、凭借', '辜负、对不起', '失败'],
      tip: '“负”后接“之/物”多为“背”；“负……势”多为“依仗”。' },
    { w: '盖', p: '名词 / 副词 / 连词', tags: ['实词'],
      senses: ['遮盖、覆盖', '大概、大约', '伞盖', '因为、由于'],
      tip: '“盖”在句首多为“大概/因为”；“盖……上”多为覆盖。' },
    { w: '故', p: '名词 / 形容词 / 连词', tags: ['实词'],
      senses: ['缘故、原因', '旧的、原来的', '故意', '所以、因此'],
      tip: '“故”在句首多为“所以”；“故……人”多为旧人/老朋友。' },
    { w: '固', p: '形容词 / 副词', tags: ['实词'],
      senses: ['坚固、稳固', '本来、原来', '固执、顽固', '一定'],
      tip: '“固”在谓语前多为“本来/一定”；“固……垒”多为坚固。' },

    { w: '所以', p: '固定结构', tags: ['古今异义'],
      senses: ['用来……的（办法/工具）', '……的原因'],
      tip: '现代“所以”表结果；文言多表“用来……”或“……的原因”，按修饰对象定。' },
    { w: '孰与', p: '固定结构', tags: ['古今异义'],
      senses: ['与……相比，哪一个更……'],
      tip: '“孰与”不是“谁给”，而是比较句式，后面常跟形容词。' },
    { w: '无乃', p: '固定结构', tags: ['古今异义'],
      senses: ['恐怕……吧（委婉推测）'],
      tip: '常与“乎”呼应，等于“恐怕……吧”。' },
    { w: '得无', p: '固定结构', tags: ['古今异义'],
      senses: ['恐怕……吧 / 莫非……吗'],
      tip: '常与“乎/耶”呼应，表推测或反问。' },
    { w: '有以', p: '固定结构', tags: ['古今异义'],
      senses: ['有用来……的（办法）'],
      tip: '“有以”后接动词，等于“有用来……的”。' },
    { w: '无以', p: '固定结构', tags: ['古今异义'],
      senses: ['没有用来……的（办法）'],
      tip: '“无以”后接动词，等于“没有用来……的”。' },
    { w: '以为', p: '固定结构', tags: ['古今异义'],
      senses: ['把……当作', '认为'],
      tip: '文言“以为”常是“以（之）为”的省略，先看是否省略宾语。' },
    { w: '然后', p: '固定结构', tags: ['古今异义'],
      senses: ['这样以后'],
      tip: '现代“然后”是顺承连词；文言多为“这样以后”。' },
    { w: '虽然', p: '固定结构', tags: ['古今异义'],
      senses: ['虽然如此（“虽”+“然”两个词）'],
      tip: '文言“虽然”常是两个词，不是现代让步连词。' },
    { w: '于是', p: '固定结构', tags: ['古今异义'],
      senses: ['在这时 / 对此'],
      tip: '文言“于是”多指“在这时/在这种情况下”，不完全是现代顺承连词。' },
    { w: '可以', p: '固定结构', tags: ['古今异义'],
      senses: ['可以凭借 / 可以用来'],
      tip: '文言“可以”常是“可+以”，后面省略宾语。' },
    { w: '至于', p: '固定结构', tags: ['古今异义'],
      senses: ['到了……', '达到……'],
      tip: '文言“至于”多保留动词性，不完全是现代话题转换词。' },
    { w: '其实', p: '固定结构', tags: ['古今异义'],
      senses: ['它的果实', '那实际情况'],
      tip: '文言“其实”常是“其+实”，不是现代副词“其实”。' },
    { w: '妻子', p: '固定结构', tags: ['古今异义'],
      senses: ['妻子和儿女'],
      tip: '文言“妻子”多指“妻+子”，不是现代单指配偶。' },
    { w: '非常', p: '固定结构', tags: ['古今异义'],
      senses: ['不同寻常', '意外的变故'],
      tip: '文言“非常”多作形容词/名词，不是现代程度副词。' },
    { w: '无论', p: '固定结构', tags: ['古今异义'],
      senses: ['不要说，更不必说'],
      tip: '文言“无论”常是“不要说/更不必说”，不是现代条件连词。' },
    { w: '从而', p: '固定结构', tags: ['古今异义'],
      senses: ['跟随而且', '从……而……'],
      tip: '文言“从而”常拆开理解，不完全是现代因果连词。' },
    { w: '因而', p: '固定结构', tags: ['古今异义'],
      senses: ['趁机', '于是'],
      tip: '文言“因而”多表“趁此/于是”，不完全是现代因果连词。' }
  ];

  var DICT_META = {
    '之': { py: 'zhī', core: '往、到……去', logic: '本义是“往”，由“由此及彼”引申出代词（指代前文对象）和结构助词（连接前后成分）；“主谓之间”“宾语前置”是句法标志，不是新词义。' },
    '其': { py: 'qí', core: '那、他的', logic: '核心是指示与领属，指向前文对象；由指代进一步分化出揣测、反问、祈使等语气副词。' },
    '而': { py: 'ér', core: '连接', logic: '核心功能是连接前后成分；关系不同，译法随之变：并列、承接、转折、修饰、因果，先看前后语义关系再定。' },
    '以': { py: 'yǐ', core: '用、拿', logic: '本义与“用、拿”有关；由工具义引申为凭借、因为，再虚化为连词“来/以致”，动词“认为”是另一条搭配路径。' },
    '于': { py: 'yú', core: '在、到', logic: '核心是引进处所、对象、比较或施事；介词宾语的性质决定译法：地点→在/到，比较→比，施事→被。' },
    '为': { py: 'wéi / wèi', core: '做、替', logic: '读 wéi 时核心是“做/成为”，读 wèi 时核心是“替/因为”；“被”义由“为……所”被动格式固定下来。' },
    '乃': { py: 'nǎi', core: '就、才', logic: '核心是承接与限定；由“于是、就”引申出“才、竟然、就是”，语气由上下文决定；“你的”是代词路径。' },
    '则': { py: 'zé', core: '就、那么', logic: '核心是条件—结果连接；条件句→就/那么，对比句→却，判断句→就是。' },
    '且': { py: 'qiě', core: '而且、将要', logic: '核心是追加与将然；分句间→而且/尚且，动词前→将要/暂且。' },
    '若': { py: 'ruò', core: '像', logic: '本义是“像”，由相似义引申出“如果”（假设关系），再由“你”作代词；三义靠后接成分区分。' },
    '所': { py: 'suǒ', core: '处所', logic: '本义是处所；由“地方”引申为“所……的人/事/物”的所字结构，再在“为……所”中语法化为被动标志。' },
    '者': { py: 'zhě', core: '……的人/物', logic: '核心是名词化与提顿；动词后→……的人/物，主语后→提顿，判断句“者……也”是格式标志。' },
    '也': { py: 'yě', core: '判断/肯定', logic: '核心是句末肯定、判断语气；疑问、感叹是语境赋予的语气，句中“也”只表停顿。' },
    '乎': { py: 'hū', core: '疑问/于', logic: '核心是语气；句末→疑问/反问/感叹，动词后作介词→于/在。' },
    '焉': { py: 'yān', core: '于此', logic: '核心是“于此”的兼词；句末兼“于之”，动词前作疑问代词“哪里/怎么”，也可虚化为语气词。' },
    '何': { py: 'hé', core: '什么', logic: '核心是疑问；作宾语常前置（何……之有），作状语→为什么/怎么，作定语→什么/哪。' },
    '与': { py: 'yǔ / yù', core: '和、参与', logic: '核心是“共同/参与”；连接名词→和，后接动词→参与，句末→语气词“吗”。' },
    '因': { py: 'yīn', core: '凭借、顺着', logic: '核心是“依凭”；后接名词→顺着/凭借，后接分句→于是/因为，另一路径是“沿袭”。' },
    '遂': { py: 'suì', core: '于是、终于', logic: '核心是承接与结果；句首→于是/就，结果不如预期→竟然/终于。' },
    '既': { py: 'jì', core: '已经', logic: '核心是“已经/完成”；动词前→已经，分句间→既然，“既……又……”表并列。' },
    '爱': { py: 'ài', core: '喜爱', logic: '核心是“喜爱”；由情感义引申出“爱惜”，再由“舍不得”引申出“吝惜”。' },
    '安': { py: 'ān', core: '安定', logic: '核心是“安定”；由安定引申出使动“使……安定/安置”，疑问代词“怎么/哪里”是同形另一路。' },
    '被': { py: 'bèi / pī', core: '覆盖', logic: '本义是覆盖；由覆盖身体引申为“穿/披”（通“披”），再由“遭受”引申出被动标志。' },
    '倍': { py: 'bèi', core: '加倍', logic: '核心是“加倍/倍数”；通“背”表背叛，是音同假借，不是词义引申。' },
    '本': { py: 'běn', core: '根', logic: '本义是草木的根；由“根”引申为“本来/原来”，再由“推究根源”引申为动词“考察”。' },
    '兵': { py: 'bīng', core: '兵器', logic: '核心是兵器；由兵器引申为持兵器的人（士兵/军队），再引申为战争/军事。' },
    '病': { py: 'bìng', core: '疾病', logic: '核心是疾病；由身体疾病引申为“困苦/疲惫”，再由“担忧”引申为“担心/责备”。' },
    '察': { py: 'chá', core: '观察', logic: '核心是观察；由观察引申为“考察/明察”，再由考察选拔引申为“举荐”，由看清引申为“理解”。' },
    '朝': { py: 'zhāo / cháo', core: '早晨', logic: '本义是早晨；由“早晨”引申为“朝见”（早晨见君），再引申为朝廷/朝代，读音随义分化。' },
    '曾': { py: 'céng / zēng', core: '曾经', logic: '核心是时间上的“曾经”；由“曾经”引申出“竟然/连……都”的语气，通“层”是音近假借。' },
    '乘': { py: 'chéng / shèng', core: '乘坐', logic: '核心是“乘坐/驾驭”；由乘车引申为“趁着/凭借”，量词“一乘”是车马单位。' },
    '诚': { py: 'chéng', core: '真诚', logic: '核心是真诚；由“真实不虚”引申为“确实/的确”，再由“果真”引申为假设连词“如果”。' },
    '除': { py: 'chú', core: '台阶', logic: '本义是台阶；由“拾级而上/更替”引申为“清除、去掉”，再引申为“授官、任命”。' },
    '辞': { py: 'cí', core: '言辞', logic: '核心是言辞；由言辞引申为“借口”，由“推辞”引申为“不接受”，由“告别”引申为“辞别”。' },
    '从': { py: 'cóng', core: '跟随', logic: '核心是跟随；由跟随引申为“顺从/听从”，由“从某处出发”虚化为介词“由/自”。' },
    '殆': { py: 'dài', core: '危险', logic: '核心是危险；由“危险”引申为“疲乏/几乎”，再由“近乎”引申为副词“大概/恐怕”。' },
    '当': { py: 'dāng / dàng', core: '面对', logic: '核心是“面对/相当”；由面对引申为“抵挡”，由“应当”引申为“应该”，由“判罪”是法律搭配。' },
    '道': { py: 'dào', core: '道路', logic: '本义是道路；由道路引申为“道理/规律”，由“取道”引申为动词“取道”，由“说道”引申为“说/讲”。' },
    '得': { py: 'dé', core: '得到', logic: '核心是得到；由“得到”引申为“能够/可以”，由“得当”引申为“合宜”，通“德”是音同假借。' },
    '度': { py: 'dù / duó', core: '计量', logic: '核心是计量；由量长短引申为“限度/法度”，由“推测”引申为“估计”，由“渡过”是同形另一路。' },
    '非': { py: 'fēi', core: '不是', logic: '核心是否定判断“不是”；由“不对”引申为“错误”，由“责怪”引申为“非难”，由“除非”是条件用法。' },
    '复': { py: 'fù', core: '返回', logic: '核心是返回；由返回引申为“恢复”，由“再一次”引申为副词“再/又”，由“回答”是另一路径。' },
    '负': { py: 'fù', core: '背负', logic: '核心是背负；由背负引申为“依仗/凭借”，由“担负”引申为“辜负”，由“败”是结果义。' },
    '盖': { py: 'gài', core: '覆盖', logic: '本义是覆盖；由覆盖物引申为“伞盖”，由“大概”引申为副词，由“因为”引申为连词。' },
    '故': { py: 'gù', core: '缘故', logic: '核心是缘故、旧有；由“原因”引申为“所以”，由“旧的”引申为“原来的/老朋友”，由“故意”是副词路径。' },
    '固': { py: 'gù', core: '坚固', logic: '核心是坚固；由坚固引申为“本来/原来”（根底牢固），由“固执”引申为“顽固”，由“一定”是语气强化。' },
    '所以': { py: 'suǒ yǐ', core: '用来……的', logic: '“所”+“以”凝固：以工具/凭借为中介，形成“用来……的（办法）”或“……的原因”；不是现代因果连词。' },
    '孰与': { py: 'shú yǔ', core: '与……相比', logic: '“孰”+“与”比较结构，逻辑上先给出比较对象，再问“哪一个更……”。' },
    '无乃': { py: 'wú nǎi', core: '恐怕……吧', logic: '“无乃”是委婉推测的固定框架，常与“乎”配合，逻辑上把判断降为推测。' },
    '得无': { py: 'dé wú', core: '恐怕/莫非', logic: '“得无”是推测/反问框架，常与“乎/耶”配合，逻辑上要求对方确认。' },
    '有以': { py: 'yǒu yǐ', core: '有用来……的', logic: '“有”+“以”凝固，“以”后省略宾语，表示“有可以用来……的办法”。' },
    '无以': { py: 'wú yǐ', core: '没有用来……的', logic: '“无”+“以”凝固，与“有以”相对，表示“没有用来……的办法”。' },
    '以为': { py: 'yǐ wéi', core: '把……当作', logic: '“以（之）为”常省略宾语，逻辑上是“把 A 看作 B”；也可引申为“认为”。' },
    '然后': { py: 'rán hòu', core: '这样以后', logic: '“然”指代前事，“后”表时间顺序，逻辑上是“前事完成之后”，不是现代顺承连词。' },
    '虽然': { py: 'suī rán', core: '虽然如此', logic: '“虽”+“然”两个词：先让步，再用“然”指代前文，逻辑上是“即使如此”。' },
    '于是': { py: 'yú shì', core: '在这时/对此', logic: '“于”+“是”指代，逻辑上回指前文时间或事件，不是现代顺承连词。' },
    '可以': { py: 'kě yǐ', core: '可以凭借', logic: '“可”+“以”两个词，“以”后省略宾语，逻辑上是“可以凭借（它）……”。' },
    '至于': { py: 'zhì yú', core: '到了……', logic: '“至”+“于”保留动词性，逻辑上表示到达某处/某阶段，不是现代话题转换词。' },
    '其实': { py: 'qí shí', core: '它的果实/那实际情况', logic: '“其”+“实”两个词，逻辑上指代“它的果实”或“那实际情况”，不是现代副词。' },
    '妻子': { py: 'qī zǐ', core: '妻子和儿女', logic: '“妻”+“子”并列，逻辑上是两个名词的联合，不是现代单指配偶。' },
    '非常': { py: 'fēi cháng', core: '不同寻常', logic: '“非”+“常”两个词，逻辑上是否定“常”，形成“不同寻常/意外变故”。' },
    '无论': { py: 'wú lùn', core: '不要说', logic: '“无”+“论”凝固，逻辑上是“不要说，更不必说”，不是现代条件连词。' },
    '从而': { py: 'cóng ér', core: '跟随而且', logic: '“从”+“而”两个词，逻辑上是“跟随（他）并且……”，不是现代因果连词。' },
    '因而': { py: 'yīn ér', core: '趁机/于是', logic: '“因”+“而”两个词，逻辑上是“趁此/于是”，不是现代因果连词。' }
  };

  var DIFFS = [
    { title: '音节差', text: '古汉语多单音节，现代汉语多双音节。单音节实词多数要扩成双音节对应词。', tip: '先判断这个字能否独立成词；不能，再补语素。不要一律扩成同义叠加。' },
    { title: '词义差', text: '一词多义、古今异义、通假、词类活用四类。活用的是句法功能改变，不是修辞。', tip: '义项由句法位置和搭配决定；活用按功能改译，不按原词性直搬。' },
    { title: '语序差', text: '宾语前置、定语后置、状语后置、主谓倒装四类。', tip: '先复原常序，再翻译；不要按原语序硬串。' },
    { title: '省略差', text: '主语承前省、宾语承前省、谓语省（多为“曰”）、介词省、介宾省。', tip: '省略处必补，补出的成分要能回指；不能回指就改用注释。' },
    { title: '标点差', text: '文言原文无标点，译前须先“明句读”。这是文言翻译独有的前置工序。', tip: '断句错则全句义错，且错在源头；断句未定，不进入解词。' },
    { title: '句式差', text: '判断句、被动句，与省略句、倒装句合称四类特殊句式。意念被动最易漏。', tip: '判断句多补“是”；被动句先辨标志；无标志的意念被动按语义判。' },
    { title: '修辞差', text: '用典、互文、变文。用典补典源，互文合译，变文识别为同指。', tip: '互文不能分译；变文不能译成两件事；用典不补典源，读者无法重建语义。' }
  ];

  var STEPS = [
    { n: '01', title: '明句读', action: '断句、定句界。', fail: '全句义错，须从头。' },
    { n: '02', title: '解词', action: '定实词义项、辨活用、识通假、明虚词用法。', fail: '局部义错，可回溯。' },
    { n: '03', title: '辨句式', action: '判判断/被动/省略/倒装，复原常序。', fail: '结构错位，可回溯。' },
    { n: '04', title: '串意顺句', action: '按现代汉语语序成句，校验信达。', fail: '语感不通，可回溯。' }
  ];

  var CHECKS = [
    '断句是否已定，且能给出每句的句界理由？未定不得进入解词。',
    '每个单音节实词是否已选定义项，且该义项在该句的句法位置上成立？',
    '活用处是否按句法功能改译，而非按原词性直搬？',
    '四类倒装是否已复原常序后再译？',
    '五类省略是否已补出，且补出成分可回指？',
    '判断句是否补出系词，被动句是否辨明类型（含意念被动）？',
    '互文是否合译，用典是否补足典源所指？',
    '直译后是否每个字都能指认对应现代语素？能则不必意译。',
    '译文通读一遍，是否无需回头即可理解？'
  ];

  var els = {};
  var ready = false;

  function $(selector) { return document.querySelector(selector); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function clean(value) { return String(value == null ? '' : value).replace(/\r/g, '').trim(); }
  function toast(message) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { el.classList.remove('is-show'); }, 2200);
  }
  function storeGet(key, fallback) {
    return window.MOJ_APP && window.MOJ_APP.store ? window.MOJ_APP.store.get(key, fallback) : fallback;
  }
  function storeSet(key, value) {
    if (window.MOJ_APP && window.MOJ_APP.store) window.MOJ_APP.store.set(key, value);
  }
  function countChars(text) {
    return (String(text).match(/[\u4e00-\u9fa5]/g) || []).length;
  }
  function splitClauses(text) {
    var sentences = String(text).match(/[^。！？；]+[。！？；]?/g) || [];
    var clauses = [];
    sentences.forEach(function (sentence) {
      var body = sentence.trim();
      if (!body) return;
      var parts = body.match(/[^，、：]+[，、：]?/g) || [body];
      parts.forEach(function (part) {
        var value = part.trim();
        if (value) clauses.push(value);
      });
    });
    return clauses;
  }
  function splitSentences(text) {
    return (String(text).match(/[^。！？]+[。！？]?/g) || []).map(function (item) { return item.trim(); }).filter(Boolean);
  }
  function entryPositions(text, entry) {
    var positions = [];
    var start = 0;
    while (start < text.length) {
      var index = text.indexOf(entry.w, start);
      if (index < 0) break;
      positions.push(index);
      start = index + entry.w.length;
    }
    return positions;
  }
  function matchEntries(text) {
    var raw = [];
    ENTRIES.forEach(function (entry) {
      entryPositions(text, entry).forEach(function (start) {
        raw.push({ entry: entry, start: start, end: start + entry.w.length });
      });
    });
    raw.sort(function (a, b) {
      return (b.end - b.start) - (a.end - a.start) || a.start - b.start;
    });
    var taken = {};
    var accepted = [];
    raw.forEach(function (item) {
      var blocked = false;
      for (var i = item.start; i < item.end; i += 1) {
        if (taken[i]) { blocked = true; break; }
      }
      if (blocked) return;
      for (var j = item.start; j < item.end; j += 1) taken[j] = true;
      accepted.push(item);
    });
    var groups = [];
    accepted.forEach(function (item) {
      var found = groups.filter(function (group) { return group.entry.w === item.entry.w; })[0];
      if (!found) {
        found = { entry: item.entry, count: 0, positions: [] };
        groups.push(found);
      }
      found.count += 1;
      found.positions.push(item.start);
    });
    groups.sort(function (a, b) { return a.positions[0] - b.positions[0]; });
    return groups;
  }
  function addPattern(list, title, tone, tip, hit) {
    if (!hit) return;
    var value = String(hit).trim();
    if (!value) return;
    if (list.some(function (item) { return item.title === title && item.hit === value; })) return;
    list.push({ title: title, tone: tone, tip: tip, hit: value });
  }
  function detectPatterns(text) {
    var result = [];
    var clauses = splitClauses(text);
    function scan(regex, title, tone, tip, filter) {
      var match;
      var guard = 0;
      regex.lastIndex = 0;
      while ((match = regex.exec(text)) && guard < 8) {
        var hit = match[0];
        if (!filter || filter(hit)) addPattern(result, title, tone, tip, hit);
        guard += 1;
      }
    }
    scan(/[^。！？；]{1,26}者[，,][^。！？；]{1,26}也/g, '判断句 · 者……也', 'judge', '“者……也”是判断标志，现代汉语补“是”。');
    scan(/[^。！？；]{1,22}也[。！？；]/g, '判断/肯定 · 句末也', 'judge', '句末“也”多表判断或肯定，不一定译“也”。', function (hit) {
      return !/者[，,][^。！？；]{0,26}也/.test(hit);
    });
    scan(/非[^。！？；]{1,20}/g, '否定判断 · 非', 'judge', '“非”表否定判断，译“不是”。');
    scan(/为[^。！？；]{1,12}所[^。！？；]{0,10}/g, '被动句 · 为……所……', 'passive', '“为……所……”是典型被动标志。');
    scan(/见[^。！？；]{0,10}于[^。！？；]{1,10}/g, '被动句 · 见……于……', 'passive', '“见……于……”表被动，注意“于”引出施事。');
    scan(/被[^。！？；]{1,12}/g, '被动句 · 被', 'passive', '“被”后接动词多为被动；先确认不是“覆盖/披”。');
    scan(/[^。！？；，]{1,10}之[不未无莫][^。！？；，]{1,10}/g, '宾语前置 · 之字标志', 'front', '“宾语+之+动词”多为宾语前置，复原为“动词+宾语”。');
    scan(/何[^。！？；，]{0,8}之有/g, '宾语前置 · 何……之有', 'front', '“何……之有”即“有何……”，反问句式。');
    scan(/唯[^。！？；，]{1,12}是[^。！？；，]{1,8}/g, '宾语前置 · 唯……是……', 'front', '“唯……是……”把宾语提前，强调唯一。');
    scan(/[^。！？；，]{1,12}之[^。！？；，]{1,12}者/g, '定语后置 · ……之……者', 'post', '“中心词+之+定语+者”，翻译时把定语移回中心词前。');
    scan(/[^。！？；，]{1,8}(于|乎)[^。！？；，]{1,10}/g, '状语后置候选 · 于/乎', 'post', '介词结构在动词后多为状语后置，翻译时前移；先确认它修饰谁。', function (hit) {
      return !/之于/.test(hit);
    });
    scan(/曰[^。！？；]{0,18}/g, '省略候选 · 曰字句', 'omit', '“曰”前的主语常承前省；补出时要能回指。');
    scan(/无乃[^。！？；]{1,12}乎/g, '固定句式 · 无乃……乎', 'fixed', '“无乃……乎”=恐怕……吧。');
    scan(/得无[^。！？；]{1,12}(乎|耶|邪)/g, '固定句式 · 得无……乎', 'fixed', '“得无……乎”=恐怕……吧/莫非……吗。');
    scan(/孰与[^。！？；]{1,14}/g, '固定句式 · 孰与', 'fixed', '“孰与”=与……相比，哪一个更……。');
    scan(/所以[^。！？；]{1,14}/g, '固定结构 · 所以', 'fixed', '“所以”多表“用来……”或“……的原因”。');
    scan(/何以[^。！？；]{1,12}/g, '固定句式 · 何以', 'fixed', '“何以”=凭什么/用什么。');
    scan(/不亦[^。！？；]{1,10}乎/g, '固定句式 · 不亦……乎', 'fixed', '“不亦……乎”=不也……吗。');
    scan(/岂[^。！？；]{1,12}(哉|耶|乎)/g, '固定句式 · 岂……哉', 'fixed', '“岂……哉”=难道……吗。');
    if (!result.length && clauses.length) {
      addPattern(result, '特殊句式 · 待人工判', 'omit', '未命中标志词时，逐句检查判断、被动、省略、倒装；不要因为“没标志”就跳过。', clauses[0]);
    }
    return result.slice(0, 10);
  }
  function renderWordCards(groups) {
    if (!groups.length) {
      return '<div class="classical-empty-inline">没有命中本地词条。先把句子按句读切开，再逐字查字典；本地词条不覆盖全部实词。</div>';
    }
    return '<div class="classical-word-grid">' + groups.slice(0, 18).map(function (group) {
      var entry = group.entry;
      var tags = (entry.tags || []).map(function (tag) {
        return '<span class="classical-tag' + (tag === '通假' ? ' is-warn' : tag === '古今异义' ? ' is-gold' : '') + '">' + esc(tag) + '</span>';
      }).join('');
      var senses = (entry.senses || []).map(function (sense) { return '<li>' + esc(sense) + '</li>'; }).join('');
      return '<article class="classical-word-card">' +
        '<div class="classical-word-head"><b>' + esc(entry.w) + '</b><span class="classical-word-count">×' + group.count + '</span>' +
        '<span class="classical-word-p">' + esc(entry.p) + '</span></div>' +
        '<div class="classical-word-tags">' + tags + '</div>' +
        '<ul class="classical-word-senses">' + senses + '</ul>' +
        '<p class="classical-word-tip"><b>本句判断</b>' + esc(entry.tip) + '</p>' +
        '</article>';
    }).join('') + '</div>';
  }

  function renderPatterns(patterns) {
    if (!patterns.length) return '<div class="classical-empty-inline">暂无自动命中；按“判断 / 被动 / 省略 / 倒装”四类逐句人工过一遍。</div>';
    return '<div class="classical-pattern-grid">' + patterns.map(function (item) {
      return '<article class="classical-pattern is-' + esc(item.tone) + '">' +
        '<div class="classical-pattern-head"><b>' + esc(item.title) + '</b><span class="classical-pattern-hit">' + esc(item.hit) + '</span></div>' +
        '<p>' + esc(item.tip) + '</p></article>';
    }).join('') + '</div>';
  }

  function renderStep(n, title, note, body) {
    return '<section class="classical-step">' +
      '<div class="classical-step-head"><span class="classical-step-num">' + esc(n) + '</span>' +
      '<div><h3>' + esc(title) + '</h3><p>' + esc(note) + '</p></div></div>' +
      '<div class="classical-step-body">' + body + '</div></section>';
  }

  function renderTranslation(clauses) {
    return '<div class="classical-translation is-guidance">' +
      '<div class="classical-translation-head"><b>不代写整句译文</b><span>按四道工序自己串</span></div>' +
      '<p>文言译文取决于断句、义项选择和省略补足，规则引擎无法保证等值。这里只给可核对的词义与句式：先按词卡确定每个字的义项，再把倒装复原、省略补出，最后按现代汉语语序串成句。</p>' +
      '<p class="classical-literal"><b>直译基线：</b>直译后每个字都能指认对应现代语素，就不必意译；不能指认的地方，才是意译的适用处。</p>' +
      '<div class="classical-clause-lite">' + clauses.map(function (clause, index) {
        return '<span><b>' + String(index + 1).padStart(2, '0') + '</b>' + esc(clause) + '</span>';
      }).join('') + '</div></div>';
  }

  function renderReference() {
    var body = els.referenceBody;
    if (!body) return;
    body.innerHTML =
      '<div class="classical-ref-grid">' +
        '<section class="classical-ref-card"><h3>七项形式差</h3><div class="classical-ref-list">' +
          DIFFS.map(function (item, index) {
            return '<div class="classical-ref-row"><b>' + String(index + 1).padStart(2, '0') + ' · ' + esc(item.title) + '</b>' +
              '<p>' + esc(item.text) + '</p><span>' + esc(item.tip) + '</span></div>';
          }).join('') + '</div></section>' +
        '<section class="classical-ref-card"><h3>四道工序</h3><div class="classical-ref-list">' +
          STEPS.map(function (step) {
            return '<div class="classical-ref-row"><b>' + esc(step.n) + ' · ' + esc(step.title) + '</b>' +
              '<p>' + esc(step.action) + '</p><span>失败后果：' + esc(step.fail) + '</span></div>';
          }).join('') + '</div></section>' +
        '<section class="classical-ref-card classical-ref-wide"><h3>九项自查</h3>' +
          '<div class="classical-check-list">' + CHECKS.map(function (item, index) {
            return '<label><input type="checkbox" /><span><b>' + String(index + 1).padStart(2, '0') + '</b>' + esc(item) + '</span></label>';
          }).join('') + '</div></section>' +
      '</div>';
  }

  function renderResult(text) {
    var clauses = splitClauses(text);
    var groups = matchEntries(text);
    var patterns = detectPatterns(text);
    var summary = '<span class="pill is-primary">文言文</span>' +
      '<span class="pill">' + clauses.length + ' 个句读单位</span>' +
      '<span class="pill">命中 ' + groups.length + ' 个词条</span>' +
      '<span class="pill' + (patterns.length ? ' is-warn' : '') + '">' + patterns.length + ' 处句式候选</span>';
    els.summary.innerHTML = summary;

    var clauseHtml = clauses.length
      ? '<div class="classical-clause-list">' + clauses.map(function (clause, index) {
        return '<span class="classical-clause"><b>' + String(index + 1).padStart(2, '0') + '</b>' + esc(clause) + '</span>';
      }).join('') + '</div>'
      : '<div class="classical-empty-inline">没有读到句子；先输入文言原文。</div>';

    var body = renderStep('01', '明句读', '断句决定其余三步的作用范围；断句未定，不进入解词。', clauseHtml) +
      renderStep('02', '解词', '定实词义项、辨活用、识通假、明虚词用法；义项由句法位置和搭配决定。', renderWordCards(groups)) +
      renderStep('03', '辨句式', '判断、被动、省略、倒装四类；先复原常序，再翻译。', renderPatterns(patterns)) +
      renderStep('04', '串意顺句', '按现代汉语语序成句，校验信达；直译为基线，意译为补救。', renderTranslation(clauses));

    body += '<details class="fold-native classical-nine-check" open><summary><span class="goal-summary-main">九项自查</span><span class="goal-summary-note">译完逐条打勾</span></summary>' +
      '<div class="classical-check-list">' + CHECKS.map(function (item, index) {
        return '<label><input type="checkbox" /><span><b>' + String(index + 1).padStart(2, '0') + '</b>' + esc(item) + '</span></label>';
      }).join('') + '</div></details>';

    els.body.innerHTML = body;
    els.empty.hidden = true;
    els.result.hidden = false;
    els.result.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function normalizeQuery(value) {
    return clean(value).replace(/[\s，。；：！？、“”‘’（）()《》〈〉·]/g, '');
  }
  function uniqueLabels(list) {
    return list.filter(function (label, index) { return list.indexOf(label) === index; });
  }
  function relationLabels(entry) {
    var tags = entry.tags || [];
    var labels = [];
    if (tags.indexOf('古今异义') >= 0) { labels.push('凝固结构'); labels.push('古今异义'); }
    else if (tags.indexOf('实词') >= 0) labels.push('引申');
    if (tags.indexOf('通假') >= 0) labels.push('通假');
    if (tags.indexOf('虚词') >= 0) labels.push('功能分化');
    if (String(entry.p || '').indexOf('代词') >= 0) labels.push('指代');
    return uniqueLabels(labels).slice(0, 4);
  }
  function senseParts(sense) {
    var raw = String(sense || '');
    var split = raw.indexOf('：');
    if (split > 0 && split <= 8) return { tag: raw.slice(0, split), text: raw.slice(split + 1) };
    if (/^(主谓之间|宾语前置|定语后置|状语后置|判断句|被动句|省略)/.test(raw)) return { tag: '句法标志', text: raw };
    if (/^表/.test(raw)) return { tag: '关系/语气', text: raw };
    if (/^通“/.test(raw)) return { tag: '通假', text: raw };
    if (/^(用来|没有用来|有用来|与……相比|恐怕|莫非|这样以后|虽然如此|在这时|可以凭借|到了|它的果实|妻子和|不要说|跟随而且|趁机)/.test(raw)) return { tag: '固定义', text: raw };
    return { tag: '义项', text: raw };
  }
  function tagHtml(entry) {
    return (entry.tags || []).map(function (tag) {
      return '<span class="classical-tag' + (tag === '通假' ? ' is-warn' : tag === '古今异义' ? ' is-gold' : '') + '">' + esc(tag) + '</span>';
    }).join('');
  }
  function renderDictEntry(entry, skipScroll) {
    var meta = DICT_META[entry.w] || { py: '—', core: (entry.senses || [])[0] || '—', logic: entry.tip };
    var senses = (entry.senses || []).map(function (sense, index) {
      var part = senseParts(sense);
      return '<li><span class="classical-sense-no">' + String(index + 1).padStart(2, '0') + '</span>' +
        '<div><b>' + esc(part.tag) + '</b><p>' + esc(part.text) + '</p></div></li>';
    }).join('');
    var relations = relationLabels(entry).map(function (label) {
      return '<span class="classical-relation-chip">' + esc(label) + '</span>';
    }).join('');
    els.dictSummary.innerHTML = '<span class="pill is-primary">文言字典</span>' +
      '<span class="pill">' + (entry.senses || []).length + ' 个义项</span>' +
      (entry.tags || []).map(function (tag) { return '<span class="pill">' + esc(tag) + '</span>'; }).join('');
    els.dictBody.innerHTML = '<article class="classical-dict-card">' +
      '<div class="classical-dict-hero">' +
        '<div class="classical-dict-glyph' + (entry.w.length > 1 ? ' is-phrase' : '') + '">' + esc(entry.w) + '</div>' +
        '<div class="classical-dict-meta"><h3>' + esc(entry.w) + '</h3><p>' + esc(meta.py) + ' · ' + esc(entry.p) + '</p>' +
          '<div class="classical-word-tags">' + tagHtml(entry) + '</div></div>' +
      '</div>' +
      '<section class="classical-dict-section classical-dict-core"><span>核心义</span><b>' + esc(meta.core) + '</b></section>' +
      '<section class="classical-dict-section"><div class="classical-dict-section-head"><h4>义项谱系</h4><span>' + (entry.senses || []).length + ' 项 · 按语境选择</span></div>' +
        '<ol class="classical-sense-list">' + senses + '</ol></section>' +
      '<section class="classical-dict-section classical-dict-logic"><div class="classical-dict-section-head"><h4>逻辑关系</h4><div class="classical-relation-chips">' + relations + '</div></div>' +
        '<p>' + esc(meta.logic) + '</p></section>' +
      '<section class="classical-dict-section"><div class="classical-dict-section-head"><h4>语境判断</h4></div>' +
        '<p>' + esc(entry.tip) + '</p></section>' +
    '</article>';
    els.dictEmpty.hidden = true;
    els.dictResult.hidden = false;
    if (!skipScroll) els.dictResult.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function renderDictCandidates(query, candidates) {
    els.dictSummary.innerHTML = '<span class="pill is-primary">文言字典</span><span class="pill">' + candidates.length + ' 个候选</span>';
    els.dictBody.innerHTML = '<div class="classical-dict-candidates">' +
      '<p>“' + esc(query) + '”没有精确匹配，先点一个字头查看完整义项；也可以换用单字或固定结构。</p>' +
      '<div class="classical-dict-candidate-grid">' + candidates.map(function (entry) {
        return '<button class="classical-dict-candidate" type="button" data-classical-word="' + esc(entry.w) + '">' +
          '<b>' + esc(entry.w) + '</b><span>' + esc((DICT_META[entry.w] || {}).core || entry.p || '') + '</span></button>';
      }).join('') + '</div></div>';
    els.dictEmpty.hidden = true;
    els.dictResult.hidden = false;
  }
  function renderDictNotFound(query) {
    els.dictSummary.innerHTML = '<span class="pill is-primary">文言字典</span><span class="pill is-warn">未收录</span>';
    els.dictBody.innerHTML = '<div class="classical-dict-candidates"><p>本地字典尚未收录“' + esc(query) + '”。可查字库索引里的 64 个高频字，或输入一个固定结构（如“所以”“孰与”）。</p></div>';
    els.dictEmpty.hidden = true;
    els.dictResult.hidden = false;
  }
  function renderDictIndex() {
    var body = els.dictIndexBody;
    if (!body) return;
    var groups = [
      { title: '虚词', items: ENTRIES.filter(function (entry) { return (entry.tags || []).indexOf('虚词') >= 0; }) },
      { title: '高频实词', items: ENTRIES.filter(function (entry) { return (entry.tags || []).indexOf('实词') >= 0; }) },
      { title: '古今异义 / 固定结构', items: ENTRIES.filter(function (entry) { return (entry.tags || []).indexOf('古今异义') >= 0; }) }
    ];
    body.innerHTML = groups.map(function (group) {
      return '<section class="classical-dict-index-group"><div class="classical-dict-index-head"><b>' + esc(group.title) + '</b><span>' + group.items.length + ' 条</span></div>' +
        '<div class="classical-dict-index-chips">' + group.items.map(function (entry) {
          return '<button class="classical-dict-index-chip" type="button" data-classical-word="' + esc(entry.w) + '">' + esc(entry.w) + '</button>';
        }).join('') + '</div></section>';
    }).join('');
    if (els.dictIndexNote) els.dictIndexNote.textContent = ENTRIES.length + ' 条 · 按类收起';
  }
  function lookupDict() {
    var raw = clean(els.dictInput.value);
    var query = normalizeQuery(raw);
    if (!query) {
      toast('先输入一个字或固定结构');
      els.dictInput.focus();
      return;
    }
    var exact = ENTRIES.filter(function (entry) { return entry.w === query; })[0];
    if (exact) {
      renderDictEntry(exact);
    } else {
      var candidates = ENTRIES.filter(function (entry) {
        return entry.w.indexOf(query) >= 0 || query.indexOf(entry.w) >= 0;
      });
      if (candidates.length === 1) renderDictEntry(candidates[0]);
      else if (candidates.length) renderDictCandidates(query, candidates);
      else renderDictNotFound(query);
    }
    storeSet('ut.classicalQuery', raw);
  }
  function clearDict() {
    els.dictInput.value = '';
    updateDictCount();
    els.dictResult.hidden = true;
    els.dictEmpty.hidden = false;
    els.dictSummary.innerHTML = '';
    els.dictBody.innerHTML = '';
    storeSet('ut.classicalQuery', '');
    els.dictInput.focus();
  }
  function updateDictCount() {
    if (els.dictCount) els.dictCount.textContent = countChars(els.dictInput.value || '') + ' 字';
  }
  function analyze() {
    var text = clean(els.input.value);
    if (!text) {
      toast('先输入文言句子');
      els.input.focus();
      return;
    }
    renderResult(text);
    storeSet('ut.classicalDraft', text);
  }
  function clearAll() {
    stopClassicalSpeaking();
    els.input.value = '';
    updateCount();
    els.result.hidden = true;
    els.empty.hidden = false;
    els.summary.innerHTML = '';
    els.body.innerHTML = '';
    if (els.preview) {
      els.preview.hidden = true;
      els.preview.innerHTML = '';
      revokeClassicalPreview();
    }
    if (els.fileInput) els.fileInput.value = '';
    if (els.fileNote) els.fileNote.textContent = '文本与 docx 直接抽文字；图片与 PDF 保留本地预览。所有文件不上传，识别结果以文本为准；抽取后仍由你按四道工序核对。';
    storeSet('ut.classicalDraft', '');
    els.input.focus();
  }
  function updateCount() {
    if (els.count) els.count.textContent = countChars(els.input.value || '') + ' 字';
  }

  var classicalFileTimer = null;
  var classicalPreviewUrl = '';

  function revokeClassicalPreview() {
    if (!classicalPreviewUrl) return;
    try { URL.revokeObjectURL(classicalPreviewUrl); } catch (error) { /* ignore */ }
    classicalPreviewUrl = '';
  }

  function showClassicalFile(name, kind, url) {
    if (!els.preview) return;
    revokeClassicalPreview();
    classicalPreviewUrl = url || '';
    els.preview.hidden = false;
    if (kind === 'image') {
      els.preview.innerHTML = '<img src="' + esc(url) + '" alt="文言文文件预览" />';
    } else if (kind === 'pdf') {
      els.preview.innerHTML = '<iframe src="' + esc(url) + '" title="PDF 预览"></iframe>';
    } else {
      els.preview.innerHTML = '<div class="solve-file-chip"><b>' + esc(name) + '</b><span>' + esc(kind === 'text' ? '文本' : '已载入') + '</span></div>';
    }
  }

  function scheduleClassicalAnalyze() {
    if (classicalFileTimer) clearTimeout(classicalFileTimer);
    classicalFileTimer = setTimeout(function () {
      if (els.input && clean(els.input.value || '')) analyze();
    }, 700);
  }

  function appendClassicalText(text, name, kind) {
    var content = String(text || '').replace(/\r\n?/g, '\n').trim();
    if (!content) return false;
    var existing = String(els.input.value || '').replace(/\s+/g, ' ').trim();
    els.input.value = existing ? existing + '\n\n' + content : content;
    updateCount();
    showClassicalFile(name, kind || 'text', '');
    if (els.fileNote) els.fileNote.textContent = '已从 ' + name + ' 读入文字；请按四道工序核对断句、词义与句式。';
    scheduleClassicalAnalyze();
    return true;
  }

  function readClassicalText(file) {
    if (window.MOJ_WORDS && typeof window.MOJ_WORDS.readTextFile === 'function') {
      return window.MOJ_WORDS.readTextFile(file);
    }
    if (window.MOJU_LAZY && typeof window.MOJU_LAZY.ensure === 'function') {
      return window.MOJU_LAZY.ensure('words').then(function () {
        if (window.MOJ_WORDS && typeof window.MOJ_WORDS.readTextFile === 'function') return window.MOJ_WORDS.readTextFile(file);
        throw new Error('文档抽取层尚未加载');
      });
    }
    return Promise.reject(new Error('文档抽取层尚未加载'));
  }

  function handleClassicalFile(file) {
    if (!file) return;
    if (/^image\//i.test(file.type)) {
      showClassicalFile(file.name, 'image', URL.createObjectURL(file));
      if (els.fileNote) els.fileNote.textContent = '图片已载入本地预览；文言文字识别仍需人工录入或换 docx / txt。';
      return;
    }
    if (/\.pdf$/i.test(file.name)) {
      showClassicalFile(file.name, 'pdf', URL.createObjectURL(file));
      if (els.fileNote) els.fileNote.textContent = 'PDF 已载入本地预览；浏览器没有内置 PDF 文字抽取，请换 docx / txt。';
      return;
    }
    if (/\.docx$/i.test(file.name) || /\.(txt|md|markdown|csv|tsv|json|log|tex|html|htm|xml)$/i.test(file.name) || /^text\//i.test(file.type)) {
      showClassicalFile(file.name, /\.docx$/i.test(file.name) ? 'office' : 'text', '');
      readClassicalText(file).then(function (text) {
        appendClassicalText(text, file.name, 'text');
      }).catch(function (error) {
        if (els.fileNote) els.fileNote.textContent = (error && error.message ? error.message : '文件读取失败') + '；请换 txt / docx 或直接粘贴。';
      });
      return;
    }
    if (els.fileNote) els.fileNote.textContent = '这个格式暂不能直接抽取；请上传 txt / md / docx，图片与 PDF 仅保留预览。';
  }

  function handleClassicalFiles(files) {
    var list = files ? Array.prototype.slice.call(files) : [];
    list.forEach(handleClassicalFile);
  }

  function stopClassicalSpeaking() {
    if (!window.speechSynthesis) return;
    try { window.speechSynthesis.cancel(); } catch (error) { /* ignore */ }
  }

  function speakClassicalInput() {
    var text = String(els.input && els.input.value || '').replace(/\s+/g, ' ').trim();
    if (!text) {
      toast('先输入要朗读的文言文');
      return;
    }
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      toast('当前浏览器不支持本地朗读');
      return;
    }
    stopClassicalSpeaking();
    var utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.9;
    var voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    var chinese = voices.filter(function (voice) { return /^zh/i.test(voice.lang || ''); })[0];
    if (chinese) utterance.voice = chinese;
    try {
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      toast('朗读启动失败，请检查浏览器语音设置');
    }
  }
  function switchMode(mode) {
    var isDict = mode === 'dict';
    if (els.dictView) els.dictView.hidden = !isDict;
    if (els.sentenceView) els.sentenceView.hidden = isDict;
    document.querySelectorAll('#classicalModeSwitch [data-classical-mode]').forEach(function (button) {
      var active = button.getAttribute('data-classical-mode') === (isDict ? 'dict' : 'sentence');
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    storeSet('ut.classicalMode', isDict ? 'dict' : 'sentence');
    if (isDict) { if (els.dictInput) els.dictInput.focus(); }
    else if (els.input) els.input.focus();
  }
  function switchLang(lang) {
    var isZh = lang === 'zh';
    var en = document.getElementById('wordsEnglishView');
    var zh = document.getElementById('wordsClassicalView');
    if (en) en.hidden = isZh;
    if (zh) zh.hidden = !isZh;
    var badge = document.getElementById('wordsDataBadge');
    if (badge) {
      if (!switchLang.badgeDefault) switchLang.badgeDefault = badge.textContent;
      badge.textContent = isZh ? '文言文 · 64 条' : switchLang.badgeDefault;
    }
    document.querySelectorAll('#wordsLangSwitch [data-words-lang]').forEach(function (button) {
      var active = button.getAttribute('data-words-lang') === lang;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (isZh) switchMode(storeGet('ut.classicalMode', 'sentence'));
  }
  function compareDictEntry(word) {
    var entry = ENTRIES.filter(function (item) { return item.w === word; })[0];
    if (!entry) return;
    els.dictInput.value = entry.w;
    updateDictCount();
    if (els.dictIndex) els.dictIndex.open = false;
    renderDictEntry(entry);
    storeSet('ut.classicalQuery', entry.w);
  }
  function bind() {
    document.querySelectorAll('#wordsLangSwitch [data-words-lang]').forEach(function (button) {
      button.addEventListener('click', function () {
        switchLang(button.getAttribute('data-words-lang'));
      });
    });
    document.querySelectorAll('#classicalModeSwitch [data-classical-mode]').forEach(function (button) {
      button.addEventListener('click', function () {
        switchMode(button.getAttribute('data-classical-mode'));
      });
    });
    if (els.dictLookup) els.dictLookup.addEventListener('click', lookupDict);
    if (els.dictClear) els.dictClear.addEventListener('click', clearDict);
    if (els.dictInput) {
      els.dictInput.addEventListener('input', updateDictCount);
      els.dictInput.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
          event.preventDefault();
          lookupDict();
        }
      });
    }
    if (els.dictBody) {
      els.dictBody.addEventListener('click', function (event) {
        var button = event.target.closest('[data-classical-word]');
        if (button) compareDictEntry(button.getAttribute('data-classical-word'));
      });
    }
    if (els.dictIndexBody) {
      els.dictIndexBody.addEventListener('click', function (event) {
        var button = event.target.closest('[data-classical-word]');
        if (button) compareDictEntry(button.getAttribute('data-classical-word'));
      });
    }
    if (els.analyze) els.analyze.addEventListener('click', analyze);
    if (els.clear) els.clear.addEventListener('click', clearAll);
    if (els.speakInput) els.speakInput.addEventListener('click', speakClassicalInput);
    if (els.speakStop) els.speakStop.addEventListener('click', stopClassicalSpeaking);
    if (els.fileInput) {
      els.fileInput.addEventListener('change', function () {
        handleClassicalFiles(els.fileInput.files);
      });
    }
    if (els.drop) {
      ['dragenter', 'dragover'].forEach(function (eventName) {
        els.drop.addEventListener(eventName, function (event) {
          event.preventDefault();
          event.stopPropagation();
          els.drop.classList.add('is-dragover');
        });
      });
      ['dragleave', 'drop'].forEach(function (eventName) {
        els.drop.addEventListener(eventName, function (event) {
          event.preventDefault();
          event.stopPropagation();
          els.drop.classList.remove('is-dragover');
        });
      });
      els.drop.addEventListener('drop', function (event) {
        var files = event.dataTransfer && event.dataTransfer.files;
        if (files && files.length) handleClassicalFiles(files);
      });
    }
    if (els.micInput && window.MOJ_VOICE) {
      window.MOJ_VOICE.attach({
        button: els.micInput,
        input: els.input,
        lang: 'zh-CN',
        idleText: '语音输入',
        busyText: '停止听写',
        onText: function () {
          if (els.fileNote) els.fileNote.textContent = '语音已写入输入框；识别结果可能有误，先校对再分析。';
        },
        onStatus: function (state, message) {
          if (state === 'starting') toast('请允许浏览器使用麦克风');
          else if (state === 'error' && message) toast(message);
          else if (state === 'listening') toast('开始听写；再次点击“停止听写”结束');
        }
      });
    }
    if (els.input) {
      els.input.addEventListener('input', updateCount);
      els.input.addEventListener('keydown', function (event) {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
          event.preventDefault();
          analyze();
        }
      });
    }
  }
  function init() {
    if (ready) return;
    var panel = document.getElementById('panel-words');
    if (!panel) return;
    els.input = document.getElementById('classicalInput', panel);
    els.analyze = document.getElementById('classicalAnalyze', panel);
    els.clear = document.getElementById('classicalClear', panel);
    els.count = document.getElementById('classicalCharCount', panel);
    els.empty = document.getElementById('classicalEmpty', panel);
    els.result = document.getElementById('classicalResult', panel);
    els.summary = document.getElementById('classicalSummary', panel);
    els.body = document.getElementById('classicalBody', panel);
    els.referenceBody = document.getElementById('classicalReferenceBody', panel);
    els.drop = document.getElementById('classicalDrop', panel);
    els.fileInput = document.getElementById('classicalFile', panel);
    els.preview = document.getElementById('classicalPreview', panel);
    els.fileNote = document.getElementById('classicalFileNote', panel);
    els.micInput = document.getElementById('classicalMicInput', panel);
    els.speakInput = document.getElementById('classicalSpeakInput', panel);
    els.speakStop = document.getElementById('classicalSpeakStop', panel);
    els.dictView = document.getElementById('classicalDictView', panel);
    els.sentenceView = document.getElementById('classicalSentenceView', panel);
    els.dictInput = document.getElementById('classicalDictInput', panel);
    els.dictLookup = document.getElementById('classicalDictLookup', panel);
    els.dictClear = document.getElementById('classicalDictClear', panel);
    els.dictCount = document.getElementById('classicalDictCount', panel);
    els.dictEmpty = document.getElementById('classicalDictEmpty', panel);
    els.dictResult = document.getElementById('classicalDictResult', panel);
    els.dictSummary = document.getElementById('classicalDictSummary', panel);
    els.dictBody = document.getElementById('classicalDictBody', panel);
    els.dictIndex = document.getElementById('classicalDictIndex', panel);
    els.dictIndexBody = document.getElementById('classicalDictIndexBody', panel);
    els.dictIndexNote = document.getElementById('classicalDictIndexNote', panel);
    if (!els.input || !els.analyze || !els.dictInput || !els.dictLookup) return;
    renderReference();
    renderDictIndex();
    bind();
    var draft = storeGet('ut.classicalDraft', '');
    if (draft) {
      els.input.value = draft;
      updateCount();
    }
    var query = storeGet('ut.classicalQuery', '');
    if (query) {
      els.dictInput.value = query;
      updateDictCount();
      var savedEntry = ENTRIES.filter(function (entry) { return entry.w === normalizeQuery(query); })[0];
      if (savedEntry) renderDictEntry(savedEntry, true);
    }
    switchMode(storeGet('ut.classicalMode', 'sentence'));
    ready = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.MOJ_CLASSICAL = {
    analyze: analyze,
    lookup: lookupDict,
    switchMode: switchMode,
    focusInput: function () { if (els.dictView && !els.dictView.hidden && els.dictInput) els.dictInput.focus(); else if (els.input) els.input.focus(); },
    entries: ENTRIES,
    dictMeta: DICT_META
  };
}());



