// P-209 第十六棒 · 质量审校 v3.8：事实层审校清单（长句 19 + 措辞变体 15 + 数值/定义抽查 10）
// 只读 records / curation；输出纯数据 + 页面片段，由 build-preview-v2.mjs 写入 quality-review-v38.json 与 index.html。
import { authorityCore, effectiveName } from './curation.mjs';

export const REVIEW_NOTES = Object.freeze({
  long: Object.freeze({
    'P206-EXAM-0817': { verdict: 'pass', note: '词块例词、介词搭配与写作整块使用核过；learn knowledge 标为中式搭配正确，无事实性问题。' },
    'P206-EXAM-0790': { verdict: 'pass', note: '限定词、可数/不可数、-s 规则与不规则复数核过；advice/information 不可数例证正确。' },
    'P206-EXAM-0792': { verdict: 'pass', note: '冠词/介词判定顺序与固定搭配核过；元音音素用 a/an 判据正确，无漏项。' },
    'P206-EXAM-0815': { verdict: 'pass', note: '前后缀清单与 discover 反例核过；dis- 非一律否定的提醒符合词源。' },
    'P206-EXAM-0789': { verdict: 'pass', note: '时间/条件/让步/结果引导词与主将从现核过；although 不与 but、because 不与 so 连用正确。' },
    'P206-EXAM-0787': { verdict: 'pass', note: '先行词与从句成分判据、介词后 which/whom、非限制性不用 that 核过，规则正确。' },
    'P206-EXAM-0759': { verdict: 'pass', note: '辨音词对 thirty/thirteen、abroad/aboard、adapt/adopt 核过；连读失爆同化场景表述可行。' },
    'P206-EXAM-0796': { verdict: 'pass', note: '应用文对象—语气—句式核过；I would appreciate it if / it would be helpful if 句型得体。' },
    'P206-EXAM-0779': { verdict: 'pass', note: '转折/因果连接词清单与语义方向判法核过；无错误。' },
    'P206-EXAM-0788': { verdict: 'pass', note: '名词性从句成分判据与 whether/if 限制（介词后、句首）核过；表述正确。' },
    'P206-EXAM-0785': { verdict: 'pass', note: '主动/被动判据与主谓一致中心词、the/a number of 区别核过；表述正确。' },
    'P206-EXAM-0804': { verdict: 'pass', note: '心理描写具体化（动作/生理反应）与例词核过；可操作，无事实性问题。' },
    'P206-EXAM-0780': { verdict: 'pass', note: '并列/递进/解释连接词与同向/具体化判法核过；无错误。' },
    'P206-EXAM-0753': { verdict: 'pass', note: '弱读元音与 did you 同化例核过；音标为宽式示意，不影响判断。' },
    'P206-EXAM-0814': { verdict: 'pass', note: 'with 复合结构补足语四类形式核过；与独立主格/非谓语辨析正确。' },
    'P206-EXAM-0771': { verdict: 'pass', note: '语境猜词四类线索与例词核过；方法正确，无错误。' },
    'P206-EXAM-0793': { verdict: 'pass', note: '词性—前后缀—拼写核对链与 -ence/-tion/-ment/-ful/-ly 后缀核过；无错误。' },
    'P206-EXAM-0812': { verdict: 'pass', note: '非谓语主被动/先后判据与逻辑主语一致核过；悬垂分词提醒正确。' },
    'P206-EXAM-0818': { verdict: 'pass', note: '段落衔接三类手段（逻辑词/代词回指/语义递进）核过；表述正确。' }
  }),
  variant: Object.freeze({
    'P206-EXAM-0400': { verdict: 'pass', note: '原卡名「能量的耗散」，核心句以「能量耗散是…」开篇，术语一致，总能量守恒而品质下降的边界无偏差。' },
    'P206-EXAM-0470': { verdict: 'pass', note: '原卡名「各自的波长」，核心句写「各自保持原有的波长…」；波独立性与叠加原理区分正确。' },
    'P206-EXAM-0545': { verdict: 'pass', note: '原卡名「心脏除颤器的设备」，核心句用「除颤器…」；电容器先充电再瞬时放电的机制正确。' },
    'P206-EXAM-0557': { verdict: 'pass', note: '原卡名「电介质的相对介电常数」，核心句用「相对介电常数 εr」；定义与平行板电容器公式核过。' },
    'P206-EXAM-0118': { verdict: 'pass', note: '原卡名为设问短语「什么观点」，核心句答「核心观点是物种可变…」；对应达尔文进化论，无偏差。' },
    'P206-EXAM-0128': { verdict: 'pass', note: '原卡名「斑驴兽或驴斑兽」，核心句取「斑驴兽」；杂交不育与生殖隔离证据表述正确。' },
    'P206-EXAM-0133': { verdict: 'pass', note: '原卡名「生物对环境的适应」，核心句直接定义「适应是…」；自然选择结果、非环境诱发、相对性三点正确。' },
    'P206-EXAM-0140': { verdict: 'pass', note: '原卡名「采集患者的生物样本」，核心句略去「的」；精准诊断流程与“非基因治疗”边界正确。' },
    'P206-EXAM-0142': { verdict: 'pass', note: '原卡名「地球上的生境」，核心句写「地球上生境的多样化」；生境多样性归生态系统多样性而非第四层次，正确。' },
    'P206-EXAM-0194': { verdict: 'pass', note: '原卡名「应用外源促性腺激素」，核心句写「注射外源促性腺激素」；超数排卵激素类别与作用对象正确。' },
    'P206-EXAM-0206': { verdict: 'pass', note: '原卡名「生态系统一成不变」（否定式设问），核心句以「并非一成不变」回应；生态平衡动态性表述正确。' },
    'P206-EXAM-0220': { verdict: 'pass', note: '原卡名「人与人之间的关系」，核心句限定为「人与人之间的伦理关系」；生物技术伦理原则正确。' },
    'P206-EXAM-0221': { verdict: 'pass', note: '原卡名「人工重新构建的胚胎」，核心句用「重构胚是人工…构建的胚胎」；遗传物质主要来自供体核正确。' },
    'P206-EXAM-0234': { verdict: 'pass', note: '原卡名「应用细胞生物学」，核心句给出「细胞工程是…」定义；操作层次与基因工程的区别正确。' },
    'P206-EXAM-0245': { verdict: 'pass', note: '原卡名「重组DNA技术」与核心句「重组 DNA 技术」仅空格差异；工具与分子水平定位正确。' }
  }),
  spot: Object.freeze({
    'P206-EXAM-0414': { verdict: 'pass', note: '数值核对：1 AU≈1.5×10¹¹ m、1 ly≈10¹⁶ m，与原卡一致。' },
    'P206-EXAM-0429': { verdict: 'pass', note: '推导核对：v=√(GM/R)≈7.9 km/s；第一宇宙速度定义与“轨道越高环绕速度越小”一致。' },
    'P206-EXAM-0432': { verdict: 'pass', note: '数值核对：16.7 km/s；第一 7.9 / 第二 11.2 / 第三 16.7 的挣脱对象逐级对应一致。' },
    'P206-EXAM-0585': { verdict: 'pass', note: '数值与单位核对：k≈9.0×10⁹ N·m²/C²，与 G≈6.67×10⁻¹¹ N·m²/kg² 的区分正确。' },
    'P206-EXAM-0650': { verdict: 'pass', note: '数值核对：e/m≈1.76×10¹¹ C/kg；公式 qU=½mv²、r=mv/(qB) 引用一致。' },
    'P206-EXAM-0697': { verdict: 'pass', note: '能级核对：跃迁到 n=1 落紫外区、巴耳末系落可见光区；1/λ=R(1/1²−1/n²) 写法一致。' },
    'P206-EXAM-0700': { verdict: 'pass', note: '数值核对：R≈1.10×10⁷ m⁻¹ 且有单位 m⁻¹；与原卡一致。' },
    'P206-EXAM-0036': { verdict: 'pass', note: '定义核对：无丝分裂无染色体/纺锤体、蛙红细胞例与“DNA 复制但不保证均分”一致。' },
    'P206-EXAM-0120': { verdict: 'pass', note: '定义核对：半衰期由核素本身决定、每过一个半衰期剩余量减半，与原卡一致。' },
    'P206-EXAM-0258': { verdict: 'pass', note: '色素吸收核对：叶绿素吸收红光与蓝紫光、类胡萝卜素吸收蓝紫光，与原卡一致。' }
  }),
  secondBatch: Object.freeze({
    'P206-EXAM-0345': { verdict: 'pass', note: '公式 f=μF_N 与适用条件核过；F_N 为正压力、不一定等于 mg 的提醒正确。' },
    'P206-EXAM-0354': { verdict: 'pass', note: 'F=kx 与 x 为形变量（现长−原长）核过；k 由弹簧自身决定，无事实问题。' },
    'P206-EXAM-0359': { verdict: 'pass', note: '三式 v=v0+at、x=v0t+½at²、v²−v0²=2ax 及 a 恒定条件核过；公式无误。' },
    'P206-EXAM-0361': { verdict: 'pass', note: 'g 单位 m/s²、随纬度高度变化，与引力常量 G 的物理含义区分核过；无误。' },
    'P206-EXAM-0362': { verdict: 'pass', note: '基本单位/导出单位定义及 1 N=1 kg·m/s² 推导核过；无误。' },
    'P206-EXAM-0418': { verdict: 'pass', note: 'G 为普适常量、卡文迪什扭秤测出；g=GM/R² 随地点高度变化，二者区分正确。' },
    'P206-EXAM-0431': { verdict: 'pass', note: '7.9 km/s 与 11.2 km/s 的物理意义核过；“最小发射、最大环绕”正确。' },
    'P206-EXAM-0433': { verdict: 'pass', note: '11.2 km/s≈√2×7.9、第三 16.7 km/s 对应关系核过；无误。' },
    'P206-EXAM-0436': { verdict: 'pass', note: 'ω=Δθ/Δt、单位 rad/s、ω=2π/T 及周期 T 只在匀速转动中恒定核过；无误。' },
    'P206-EXAM-0452': { verdict: 'pass', note: 'v=E/B 与粒子质量/电荷无关、r=mv/qB 按比荷分离核过；公式与结论正确。' },
    'P206-EXAM-0016': { verdict: 'pass', note: '蔗糖→葡萄糖+果糖、麦芽糖→2 葡萄糖、乳糖为动物糖，水解产物判据核过；正确。' },
    'P206-EXAM-0018': { verdict: 'pass', note: '单糖不能水解、多为还原糖、蔗糖非还原糖判断核过；正确。' },
    'P206-EXAM-0025': { verdict: 'pass', note: 'A—T 两氢键、G—C 三氢键及加热可断核过；弱键表述正确。' },
    'P206-EXAM-0041': { verdict: 'pass', note: '间期+分裂期、间期占时更长、DNA 复制与相关蛋白合成核过；高度分化神经细胞无周期正确。' },
    'P206-EXAM-0046': { verdict: 'pass', note: '逆浓度、需载体、耗 ATP 三要素；与协助扩散/自由扩散对比核过；正确。' },
    'P206-EXAM-0057': { verdict: 'pass', note: '脱水缩合与水解方向相反、肽键数=氨基酸数−肽链数、脱去水分子数=肽键数核过；正确。' },
    'P206-EXAM-0062': { verdict: 'pass', note: '两次分裂、四个子细胞染色体数减半、联会/交叉互换，与有丝分裂对比核过；正确。' },
    'P206-EXAM-0064': { verdict: 'pass', note: '一对同源染色体含四条姐妹染色单体、交叉互换发生于非姐妹染色单体核过；正确。' },
    'P206-EXAM-0069': { verdict: 'pass', note: '空腹 3.9–6.1 mmol/L、胰岛素降糖/胰高血糖素升糖核过；正确。' },
    'P206-EXAM-0081': { verdict: 'pass', note: '有氧呼吸主要场所与第一阶段在细胞质基质核过；正确。' }
  }),
  thirdBatch: Object.freeze({
    'P206-EXAM-0001': { verdict: 'pass', note: '分散系按分散质粒子直径分：溶液<1 nm、胶体1–100 nm、浊液>100 nm；丁达尔效应与滤纸/半透膜验证核过；正确。' },
    'P206-EXAM-0002': { verdict: 'pass', note: '氧化还原本质电子转移、外观化合价升降；得失电子守恒配平核过；正确。' },
    'P206-EXAM-0003': { verdict: 'pass', note: '电解质定义限化合物本身在水溶液或熔融态电离；单质/混合物/CO₂/SO₂反例核过；正确。' },
    'P206-EXAM-0005': { verdict: 'pass', note: '离子方程式拆写规则（强酸强碱可溶盐拆，弱电解质/沉淀/气体/单质/氧化物不拆）与三守恒核过；正确。' },
    'P206-EXAM-0006': { verdict: 'pass', note: '标准状况 0 ℃、101 kPa；仅该条件下气态物质用约 22.4 L·mol⁻¹ 核过；正确。' },
    'P206-EXAM-0007': { verdict: 'pass', note: 'Vₘ=V/n 仅适用于气体、指定温压下为定值；同温同压 V∝n 核过；正确。' },
    'P206-EXAM-0008': { verdict: 'pass', note: 'NA=1 mol 粒子数≈6.02×10²³ mol⁻¹；计算先转物质的量并核状态/可逆/电离水解/结构核过；正确。' },
    'P206-EXAM-0010': { verdict: 'pass', note: '共价化合物只含共价键不含离子键；NaOH/Na₂O₂/NH₄Cl 属离子化合物的反例核过；正确。' },
    'P206-EXAM-0011': { verdict: 'pass', note: '共价键共用电子对、饱和性方向性；极性键与分子极性看空间对称核过；正确。' },
    'P206-EXAM-0015': { verdict: 'pass', note: '血糖单位换算：葡萄糖 180 g·mol⁻¹，1 mmol·L⁻¹=18 mg·dL⁻¹（1 dL=0.1 L）核过；正确。' },
    'P206-EXAM-0770': { verdict: 'pass', note: '长难句先抓主谓宾/补主干，再逐层剥离定语、状语、非谓语与从句；拆句次序正确。' },
    'P206-EXAM-0772': { verdict: 'pass', note: '七选五代词线索：this/that/it/they/such 回前文找单复数与语义匹配的先行对象，可跨段；规则正确。' },
    'P206-EXAM-0784': { verdict: 'pass', note: '谓语时态判定先看是否已有谓语；in recent years 用现在完成时、主谓一致；规则核过。' },
    'P206-EXAM-0786': { verdict: 'pass', note: '一句只能有一个谓语（并列除外），其余用非谓语；按主动/被动与先后选 doing/done/to do；规则正确。' },
    'P206-EXAM-0791': { verdict: 'pass', note: '形副辨析：修饰名词用形容词、修饰动词/形容词/整句用副词；than 比较级、of/in 范围最高级；规则正确。' },
    'P206-EXAM-0794': { verdict: 'pass', note: '应用文格式要素：书信称呼/结束语/署名，通知居中 Notice 与落款日期，演讲稿称呼/致谢；核对正确。' },
    'P206-EXAM-0810': { verdict: 'pass', note: '强调句 It is/was…that 框架去掉后剩余完整句；强调人可用 who，时态与原句一致；规则正确。' },
    'P206-EXAM-0811': { verdict: 'pass', note: '倒装把谓语一部分或全部提到主语前；还原正常语序再判时态/主谓一致/句意；规则正确。' },
    'P206-EXAM-0813': { verdict: 'pass', note: '状语从句有连词与完整主谓；although 不与 but 连用；从句前置加逗号、主将从现；规则核过。' },
    'P206-EXAM-0816': { verdict: 'pass', note: '一词多义按词性筛义项、逐一代入看搭配与逻辑再比对选项；方法正确。' }
  }),
  fourthBatch: Object.freeze({
    'P206-EXAM-0543': { verdict: 'pass', note: '库仑定律 F=kq₁q₂/r² 适用真空中静止点电荷，可吸可斥；与万有引力形式相似但介质影响与方向性质不同；正确。' },
    'P206-EXAM-0554': { verdict: 'pass', note: '点电荷是忽略形状大小的带电体模型、电量可多可少；元电荷是最小电荷量 e、是电荷量单位；模型与量值区分正确。' },
    'P206-EXAM-0560': { verdict: 'pass', note: '电动势 E 由电源非静电力做功本领决定、与外电路无关；路端电压 U=E−Ir，断路时近似等于 E；正确。' },
    'P206-EXAM-0561': { verdict: 'pass', note: '电势差 U_AB=φ_A−φ_B 与零势点无关；电势 φ 随零势点改变；电场力做功由电势差决定；正确。' },
    'P206-EXAM-0563': { verdict: 'pass', note: '电场强度 E 是矢量、描述力的性质；电势 φ 是标量、描述能的性质；E=0 处 φ 不一定为 0，φ=0 处 E 也不一定为 0；正确。' },
    'P206-EXAM-0565': { verdict: 'pass', note: '电容 C=Q/U 是电容器本身属性，由正对面积、板间距、电介质决定，与所带电荷量无关；相对介电常数 ε_r 无量纲；正确。' },
    'P206-EXAM-0583': { verdict: 'pass', note: '闭合电路欧姆定律 I=E/(R+r)，含电动势 E 与内阻 r；部分电路 I=U/R 只适用于一段纯电阻；正确。' },
    'P206-EXAM-0601': { verdict: 'pass', note: '安培力 F=BIL sinθ，L 为有效长度，方向左手定则；洛伦兹力 f=qvB 作用于单个运动电荷且永不做功；正确。' },
    'P206-EXAM-0611': { verdict: 'pass', note: '法拉第电磁感应定律 E=nΔΦ/Δt 给感应电动势大小；楞次定律判感应电流方向（阻碍磁通量变化）；正确。' },
    'P206-EXAM-0613': { verdict: 'pass', note: '洛伦兹力 f=qvB（v⊥B），方向左手定则（负电荷反向），始终垂直速度不做功；安培力是其宏观表现；正确。' },
    'P206-EXAM-0272': { verdict: 'pass', note: '空集 ∅ 不含任何元素、是任何集合的子集；含参子集讨论须先单列 A=∅；∅ 与 {0} 不同；正确。' },
    'P206-EXAM-0284': { verdict: 'pass', note: '偶函数定义域关于原点对称且 f(−x)=f(x)，图象关于 y 轴对称；判断先查定义域再代 −x；正确。' },
    'P206-EXAM-0287': { verdict: 'pass', note: '零点存在定理：f(x) 在 [a,b] 上连续且 f(a)f(b)<0，则 (a,b) 内至少有一个零点；只保证存在不保证唯一；正确。' },
    'P206-EXAM-0293': { verdict: 'pass', note: '奇函数定义域关于原点对称且 f(−x)=−f(x)，图象关于原点对称；仅当 0 在定义域内时 f(0)=0；正确。' },
    'P206-EXAM-0315': { verdict: 'pass', note: '换底公式 log_a b=log_c b/log_c a 只改底数、不改真数；比较不同底对数先换同底；正确。' },
    'P206-EXAM-0323': { verdict: 'pass', note: '同角三角函数基本关系 sin²α+cos²α=1 与 tanα=sinα/cosα；已知一值求另一值开方须按象限定符号；正确。' },
    'P206-EXAM-0324': { verdict: 'pass', note: '弧度制用弧长与半径之比量角，π rad=180°；l=|α|r、S=½lr 中 α 必须用弧度数；正确。' },
    'P206-EXAM-0333': { verdict: 'pass', note: '诱导公式把任意角三角函数化到锐角，口诀「奇变偶不变，符号看象限」；k 奇偶决定是否换名、α 视为锐角判符号；正确。' },
    'P206-EXAM-0335': { verdict: 'pass', note: '倍角公式 sin2α=2sinαcosα、cos2α=cos²α−sin²α，由和角公式令 β=α 推出；正确。' },
    'P206-EXAM-0341': { verdict: 'pass', note: '绝对值不等式用几何意义解：|x−a|<b 表示到 a 的距离小于 b；b≤0 时先判空集或全集，不机械套公式；正确。' }
  }),
  fifthBatch: Object.freeze({
    'P206-EXAM-0020': { verdict: 'pass', note: '壳多糖由 N-乙酰葡萄糖胺聚合，存在于甲壳类外骨骼与真菌细胞壁；与纤维素（葡萄糖聚合、植物细胞壁）边界清楚；正确。' },
    'P206-EXAM-0022': { verdict: 'pass', note: '多肽是氨基酸脱水缩合经肽键连接的链状产物，不具备蛋白质特定空间构象；蛋白质须折叠成特定构象才承担功能；正确。' },
    'P206-EXAM-0023': { verdict: 'pass', note: '大量元素与微量元素都是必需元素，按含量高低划分；微量元素含量少但不可缺（Fe 参与血红蛋白、B 影响花粉萌发）；正确。' },
    'P206-EXAM-0024': { verdict: 'pass', note: '必需氨基酸是人体自身不能合成、必须从食物中获取的氨基酸；非必需氨基酸人体能合成；与必需脂肪酸区分清楚；正确。' },
    'P206-EXAM-0026': { verdict: 'pass', note: '生物大分子强调相对分子质量大、以碳链为骨架；多聚体强调由单体连接；多糖、蛋白质、核酸都属于二者；正确。' },
    'P206-EXAM-0027': { verdict: 'pass', note: '磷脂一端为磷酸及其他衍生物取代、具亲水头与疏水尾，是生物膜的结构材料；与脂肪（储能、保温）职能不同；正确。' },
    'P206-EXAM-0028': { verdict: 'pass', note: '结合水与细胞内其他物质结合、构成细胞结构；自由水可自由流动、作溶剂与运输介质并参与代谢；二者可相互转化；正确。' },
    'P206-EXAM-0029': { verdict: 'pass', note: '结构蛋白提供形状与支撑（肌纤维、蛛丝），调节蛋白传递信号（如胰岛素）；差别在功能定位而非成分；正确。' },
    'P206-EXAM-0032': { verdict: 'pass', note: '脂肪由甘油与三个脂肪酸形成酯，主要作储能与保护；磷脂含磷酸基团且是生物膜成分；判断看是否含磷酸；正确。' },
    'P206-EXAM-0033': { verdict: 'pass', note: '自由水可自由流动并承担溶剂与运输，结合水与其他物质结合、构成细胞结构；两者比例随代谢与抗逆状态相互转化；正确。' },
    'P206-EXAM-0707': { verdict: 'pass', note: '论证方法是说理关系层面的手法识别与效果说明（举例、道理、对比、比喻、引用等），区别于语言形式的修辞；方法边界正确。' },
    'P206-EXAM-0708': { verdict: 'pass', note: '筛选整合信息按文本自身逻辑提取、合并、转述要点，与按题干情境改写的情境化转述、以删为主压缩的语段压缩边界清楚；正确。' },
    'P206-EXAM-0709': { verdict: 'pass', note: '观点与材料关系判断评估材料能否支撑观点（充分性、一致性、典型性），不只识别归属；与论证方法「怎么证」区分清楚；正确。' },
    'P206-EXAM-0710': { verdict: 'pass', note: '情境化概括与转述把文本信息搬入新情境，以改写并增补情境要素为主，区别于以删为主的语段压缩；表述正确。' },
    'P206-EXAM-0711': { verdict: 'pass', note: '修辞手法及效果锁定整句语言形式（比喻、比拟、排比、夸张、对偶、设问、反问等）并结合语境析效果；与炼字、深层含义分工清楚；正确。' },
    'P206-EXAM-0712': { verdict: 'pass', note: '炼字聚焦古诗单字词的选择与表达力，从字义、手法、画面、情感切入；与整句修辞、现代文深层含义边界清楚；正确。' },
    'P206-EXAM-0713': { verdict: 'pass', note: '情景交融辨析景与情的结合方式，意境分析概括画面与氛围，意象把握认单个物象的文化含义；三者分工正确。' },
    'P206-EXAM-0714': { verdict: 'pass', note: '语句深层含义追语义层（语境义、指代义、象征义等），区别于修辞的形式效果层；文体差异影响说话人判断；正确。' },
    'P206-EXAM-0715': { verdict: 'pass', note: '人物形象题从情节、细节、语言、环境概括性格特征并说明作用，与叙事视角「谁在看、怎么讲」区分清楚；正确。' },
    'P206-EXAM-0716': { verdict: 'pass', note: '论证类文本分析把论点、论据、论证方法与结构串成完整论证链，区别于单个论证方法的效果题；表述正确。' }
  }),
  sixthBatch: Object.freeze({
    'P206-EXAM-0344': { verdict: 'pass', note: '共点力是作用线交于同一点的几个力，描述位置关系；合力是矢量合成结果；只有共点力才可直接用平行四边形定则；正确。' },
    'P206-EXAM-0347': { verdict: 'pass', note: '弹性形变是撤去外力后能完全恢复原状的形变；与塑性形变（留残余变形）判别只看能否恢复；是胡克定律成立前提；正确。' },
    'P206-EXAM-0348': { verdict: 'pass', note: '弹性限度是弹性形变能保持的最大范围；超过则进入塑性形变、F=kx 不再适用；弹性形变是性质判断、弹性限度是边界值；正确。' },
    'P206-EXAM-0351': { verdict: 'pass', note: '正交分解是两方向互相垂直的分解，两轴向分量互不干涉，是平行四边形定则的特例；用于多力平衡与牛顿第二定律分量式；正确。' },
    'P206-EXAM-0355': { verdict: 'pass', note: '重力由地球吸引产生、大小 G=mg；万有引力指向地心，重力是其在自转物体上的一个分力，两极近似相等；正确。' },
    'P206-EXAM-0357': { verdict: 'pass', note: '匀减速直线运动是速度与加速度反向、加速度不变的直线运动；公式同一套但须先判刹车停止时间，不能盲目套位移式；正确。' },
    'P206-EXAM-0364': { verdict: 'pass', note: '完全失重是 a=g 且方向向下、N=0 的临界状态；失重泛指 N<mg（a 向下）；判据是 a 的大小与方向，与速度方向无关；正确。' },
    'P206-EXAM-0366': { verdict: 'pass', note: '惯性是一切物体保持原来运动状态不变的性质，质量是惯性大小的量度；惯性是属性、牛顿第一定律是需不受外力前提的规律；正确。' },
    'P206-EXAM-0372': { verdict: 'pass', note: '加速度 a=Δv/Δt 描述速度变化快慢（矢量，m/s²）；与速度方向可相反、大小无必然联系；是运动学通向动力学的桥梁量；正确。' },
    'P206-EXAM-0382': { verdict: 'pass', note: '平行四边形定则是矢量合成的通用法则（分矢量为邻边、对角线为合矢量）；与三角形定则等价；适用位移、速度、加速度等一切矢量；正确。' },
    'P206-EXAM-0760': { verdict: 'pass', note: '细节理解题是六类阅读题型共同入口；答案在原文有直接对应表述；与推理题（需基于原文作一步逻辑延伸）边界清楚；正确。' },
    'P206-EXAM-0761': { verdict: 'pass', note: '主旨大意题属语篇整体把握；答案须能覆盖全文各段，与细节题只需一句对应区分；前置细节理解、后继篇章结构；正确。' },
    'P206-EXAM-0762': { verdict: 'pass', note: '推理判断题基于原文作一步逻辑延伸，落点在句间逻辑与作者立场；与词义猜测题（单词语境义）区分；正确。' },
    'P206-EXAM-0763': { verdict: 'pass', note: '词义猜测题是考试题型、有四个选项可比对；与现场阅读无选项时的语境猜词四线索区分；属语境推断层级；正确。' },
    'P206-EXAM-0764': { verdict: 'pass', note: '态度观点题只判褒贬与倾向，与推理题要推出具体结论或事实区分；前置推理判断与议论文语篇特点；正确。' },
    'P206-EXAM-0765': { verdict: 'pass', note: '篇章结构题问各段怎么排、各承担什么功能，与主旨题问全文说什么区分；直接支撑七选五段位判断；正确。' },
    'P206-EXAM-0766': { verdict: 'pass', note: '应用文以栏位与条目组织、信息点并列；与说明文段落推进、信息间有因果例证区分；A 篇细节题基础得分区；正确。' },
    'P206-EXAM-0767': { verdict: 'pass', note: '说明文以呈现事实与机制为目标、少有立场；与议论文必有立场与反驳区分；C/D 篇题量最多，读法决定中段得分；正确。' },
    'P206-EXAM-0768': { verdict: 'pass', note: '议论文以说服为目标、必有立场与反驳结构；与说明文只呈现机制与事实区分；上承说明文、下接态度观点与论证线；正确。' },
    'P206-EXAM-0773': { verdict: 'pass', note: '词汇复现线索是七选五衔接手段，靠实词同义对应提供候选；与代词指代需语法匹配区分；须配逻辑验证；正确。' }
  }),
  seventhBatch: Object.freeze({
    'P206-EXAM-0267': { verdict: 'pass', note: '交集是同时属于两个集合的元素组成的集合；并集把属性合并、补集限定在全集内讨论；判定看「同时」还是「或」；正确。' },
    'P206-EXAM-0268': { verdict: 'pass', note: '列举法把有限个元素逐一写进大括号；元素多或无限时改概括共同特征用描述法；与描述法边界清楚；正确。' },
    'P206-EXAM-0270': { verdict: 'pass', note: 'p 推出 q、q 推不出 p 时 p 是 q 的充分不必要条件；小范围推出大范围、大范围推不出小范围；与必要条件的推出方向相反；正确。' },
    'P206-EXAM-0273': { verdict: 'pass', note: '等边三角形三边相等、三角均为 60°，是等腰三角形的特例；与等腰三角形（仅两边相等）的包含关系清楚；正确。' },
    'P206-EXAM-0274': { verdict: 'pass', note: '自然数集含 0 与正整数，记作 N；正整数集 N* 或 N⁺ 不含 0，整数集 Z 含负整数；符号与包含关系正确。' },
    'P206-EXAM-0275': { verdict: 'pass', note: '闭区间 [a,b] 两端都含，开区间 (a,b) 两端都不含，半开半闭区间只含一端；与不等式带等号的端点对应关系正确。' },
    'P206-EXAM-0277': { verdict: 'pass', note: '图象法用图形直观刻画出函数变化趋势；读图须核定义域与端点空心/实心，不能只看局部；与列表法、解析法边界清楚；正确。' },
    'P206-EXAM-0280': { verdict: 'pass', note: '解析法用等式表达自变量与因变量的对应关系，可刻画无限多个对应；列表法只列有限项；与图象法互补且边界正确。' },
    'P206-EXAM-0282': { verdict: 'pass', note: '二分法在零点存在且连续的前提下，每次取中点把零点所在区间缩小一半；条件是区间端点函数值异号且连续；正确。' },
    'P206-EXAM-0283': { verdict: 'pass', note: '值域是函数值 y 的全体，定义域是自变量 x 的允许取值；求值域先看定义域与单调性，不能只凭解析式外推；与定义域边界清楚；正确。' },
    'P206-EXAM-0035': { verdict: 'pass', note: '饱和脂肪酸碳链不含双键、链直、熔点高、室温多固态；不饱和脂肪酸含双键、链弯曲、熔点低、室温多液态；判据是碳碳双键；正确。' },
    'P206-EXAM-0037': { verdict: 'pass', note: '端粒是染色体末端的保护性结构，随分裂次数增加而缩短；端粒酶以自身 RNA 为模板延长端粒，是催化者不是结构；正确。' },
    'P206-EXAM-0040': { verdict: 'pass', note: '细胞凋亡是基因编程的主动死亡，膜完整、形成凋亡小体被吞噬；坏死是病理性被动死亡，膜破裂并引发炎症；与坏死边界清楚；正确。' },
    'P206-EXAM-0045': { verdict: 'pass', note: '赤道板是细胞中央的位置平面、只作参照不是真实结构；细胞板是植物细胞末期由高尔基体参与形成的真实结构；二者区分正确。' },
    'P206-EXAM-0047': { verdict: 'pass', note: '二肽由两个氨基酸脱水缩合而成，只含一个肽键；多肽含多个肽键；二肽是肽链起点、不是蛋白质；与多肽边界正确。' },
    'P206-EXAM-0051': { verdict: 'pass', note: '必需元素按含量分大量元素与微量元素，划分只看含量不看作用大小；微量元素含量少但生命活动不可缺少，Fe、B 等举例正确。' },
    'P206-EXAM-0054': { verdict: 'pass', note: '细胞器是有特定形态结构并承担专门功能的亚细胞结构；细胞质基质是胶状液体、是代谢场所但不属于细胞器；边界正确。' },
    'P206-EXAM-0056': { verdict: 'pass', note: '脱氧核苷酸与核糖核苷酸都由磷酸、五碳糖和碱基组成；区别在五碳糖（脱氧核糖/核糖）与碱基（T/U 互换）；正确。' },
    'P206-EXAM-0059': { verdict: 'pass', note: '蓝细菌属原核生物，无核膜和叶绿体，但有藻蓝素与叶绿素、能光合作用；绿藻属真核、含叶绿体；分类归属与结构正确。' },
    'P206-EXAM-0060': { verdict: 'pass', note: '转运蛋白包括通道蛋白与载体蛋白；通道蛋白形成亲水通道、不与被转运物结合，载体蛋白需结合并改变构象；协助扩散需转运蛋白但不耗能；正确。' }
  }),
  eighthBatch: Object.freeze({
    'P206-EXAM-0285': { verdict: 'pass', note: '减函数在区间 I 上对任意 x₁<x₂ 有 f(x₁)>f(x₂)；证明须用定义作差判号、不能用两个特殊点代替任意性；多个减区间不能写成并集；正确。' },
    'P206-EXAM-0286': { verdict: 'pass', note: '函数是定义域中任意 x 都有唯一 y 对应的关系；允许多对一、不允许一对多；解析式、图象、列表是表示法而非定义；正确。' },
    'P206-EXAM-0294': { verdict: 'pass', note: '定义域是自变量 x 的取值集合；按分母≠0、偶次根号内≥0、真数>0 取交集，应用题还须加现实限制；正确。' },
    'P206-EXAM-0299': { verdict: 'pass', note: '最值是整个区间上的整体比较、极值是邻域内的局部比较；端点可出最值不出极值；含参二次函数最值须讨论对称轴与区间位置；正确。' },
    'P206-EXAM-0306': { verdict: 'pass', note: '函数零点不是点，而是使 f(x)=0 的实数（图象与 x 轴交点横坐标）；讨论零点个数须在定义域内进行；正确。' },
    'P206-EXAM-0312': { verdict: 'pass', note: '幂函数 y=x^α 自变量在底数、α 为常数；按 α 的正负与分母奇偶确定定义域和单调性，第一象限图象作记忆锚点；正确。' },
    'P206-EXAM-0313': { verdict: 'pass', note: '指数函数 y=aˣ（a>0 且 a≠1）自变量在指数上、每增 1 乘 a；a>1 递增、0<a<1 递减，图象都过 (0,1)；正确。' },
    'P206-EXAM-0316': { verdict: 'pass', note: '根式是开方的记号，分数指数幂 a^(m/n) 是其运算形式；n 为偶数时底数须非负，且 ⁿ√(aⁿ)=|a| 不能漏绝对值；正确。' },
    'P206-EXAM-0336': { verdict: 'pass', note: '作差法是比较大小的通用方法：作差后配方、因式分解或通分判符号；作商法只用于两式同为正的情形；正确。' },
    'P206-EXAM-0340': { verdict: 'pass', note: '一元二次不等式解的是取值集合，与二次函数图象在 x 轴上方或下方的区间对应；先化为正系数，再比较两根大小写解集；正确。' },
    'P206-EXAM-0724': { verdict: 'pass', note: '文言断句抓名词代词定主宾、句首句尾虚词定起止、对话词与固定结构定边界；特殊句式翻译时还原语序；正确。' },
    'P206-EXAM-0725': { verdict: 'pass', note: '文言翻译按留删换调补逐词落实：人名地名官职年号留、发语词结构助词删、单音换双音/通假古今异义换、宾前定后介后调序、省略成分补出；正确。' },
    'P206-EXAM-0728': { verdict: 'pass', note: '文言多材料对照先各用一句话写立场与依据，再按同一维度（评价对象、褒贬倾向、记述详略）对照异同并说明差异来源；不把评论当事实；正确。' },
    'P206-EXAM-0732': { verdict: 'pass', note: '动静结合处理同一时空内的动与静：标出动态词与静态词，判断以动衬静、以静写动或化静为动；与跨时空的虚实结合区分清楚；正确。' },
    'P206-EXAM-0733': { verdict: 'pass', note: '虚实结合分不同时空层：眼前所见为实，回忆、想象、梦境、对方处境为虚；先划实写句与虚写句，再说明虚写如何拓展时空、深化情感；正确。' },
    'P206-EXAM-0737': { verdict: 'pass', note: '情境化默写给情境反查篇目：辨情境类型（语义解释、关系补充、手法赏析、情境应用）与限定条件，回篇定位并逐字核难写字、通假字与句末虚词；正确。' },
    'P206-EXAM-0739': { verdict: 'pass', note: '病句题先提主干查搭配与成分，再看修饰语序与关联词位置，最后用逻辑查概念与句间关系；修改只动该动的一处，改后回读保原意；正确。' },
    'P206-EXAM-0741': { verdict: 'pass', note: '语句补写先判空位功能（总起、过渡、展开、总结），再看前后复现词与句式，按字数造出同话题、同句式、同逻辑方向的句子；正确。' },
    'P206-EXAM-0744': { verdict: 'pass', note: '逻辑推断先找前提与结论，再查前提真实性、前提与结论有无必然联系、是否以偏概全/强加因果/偷换概念，并按示例句式指出问题；正确。' },
    'P206-EXAM-0749': { verdict: 'pass', note: '议论文结构让分论点之间有真正的并列、层进或对照关系：层进可按是什么—为什么—怎么办或破—立—升逐层加压，每段一个职能、段首亮分论点；正确。' }
  }),
  ninthBatch: Object.freeze({
    'P206-EXAM-0310': { verdict: 'pass', note: 'y=Asin(ωx+φ) 的最小正周期 T=2π/|ω|；相邻对称轴相距半个周期；由周期反解 ω 时须按 ω>0 取舍；正确。' },
    'P206-EXAM-0311': { verdict: 'pass', note: '常用对数以 10 为底、记作 lg；满足 lg(MN)=lgM+lgN 与 lg2+lg5=1，真数必须大于 0；与自然对数区分；正确。' },
    'P206-EXAM-0317': { verdict: 'pass', note: '自然对数以 e≈2.718 为底、记作 ln；ln e=1、ln1=0，真数必须大于 0，不与 lg 混用；正确。' },
    'P206-EXAM-0318': { verdict: 'pass', note: '五点法令整体相位 ωx+φ 依次取 0、π/2、π、3π/2、2π 后再反解 x；不是直接把 x 取这五个值；正确。' },
    'P206-EXAM-0319': { verdict: 'pass', note: 'y=cosx 为偶函数、x=0 取最大值 1；对称轴 x=kπ、递增区间 [(2k−1)π,2kπ]，与正弦错开 π/2；正确。' },
    'P206-EXAM-0322': { verdict: 'pass', note: '单位圆是半径 1、以原点为圆心的圆，角 α 终边与圆交点坐标为 (cosα,sinα)；坐标轴上的特殊角需单独记；正确。' },
    'P206-EXAM-0325': { verdict: 'pass', note: 'y=Asin(ωx+φ) 的振幅为 |A|、恒非负；有纵向平移 k 时最大值是 |A|+k，但振幅仍是 |A|；正确。' },
    'P206-EXAM-0326': { verdict: 'pass', note: 'y=tanx 定义域 x≠π/2+kπ、值域 R、周期 π；在每个 (−π/2+kπ, π/2+kπ) 内递增，不能误说成在整个定义域上递增；正确。' },
    'P206-EXAM-0328': { verdict: 'pass', note: 'y=sinx 是单位圆上点的纵坐标随角的变化；值域 [−1,1]、周期 2π、对称轴 x=π/2+kπ；性质回到单位圆看；正确。' },
    'P206-EXAM-0331': { verdict: 'pass', note: '象限角看终边落在哪个象限，终边在坐标轴上的角不属于任何象限；讨论 α/2 所在象限时须把 α 写成 2kπ+区间并分 k 奇偶讨论；正确。' },
    'P206-EXAM-0368': { verdict: 'pass', note: '超重是物体对支持物的压力大于重力的现象，条件是加速度方向向上；重力没有变大，只看加速度方向不看速度方向；正确。' },
    'P206-EXAM-0376': { verdict: 'pass', note: '瞬时速度是某一时刻的速度、等于 Δt 趋近于零时平均速度的极限；变速运动中一般不等于整段平均速度；正确。' },
    'P206-EXAM-0377': { verdict: 'pass', note: '质点保留质量、忽略大小和形状，是理想化模型；能否看成质点只看大小形状对所研究问题的影响，与物体大小无关；正确。' },
    'P206-EXAM-0380': { verdict: 'pass', note: '力是矢量，合力按平行四边形（或三角形）定则合成，不是分力代数和；合力范围 |F1−F2|≤F≤F1+F2；正确。' },
    'P206-EXAM-0383': { verdict: 'pass', note: '弹力是发生形变的物体对接触物体施加的力，方向垂直于接触面（绳沿绳收缩方向）；有弹力不一定有摩擦力，有摩擦力一定有弹力；正确。' },
    'P206-EXAM-0385': { verdict: 'pass', note: '滑动摩擦力 f=μF_N，方向与相对滑动方向相反，与相对速度大小无关；F_N 是正压力，不一定等于重力；正确。' },
    'P206-EXAM-0387': { verdict: 'pass', note: '静摩擦力发生在有相对运动趋势但尚未滑动的接触面上，大小由平衡条件或牛顿定律反求，范围 0≤f≤f_max，不能直接用 μF_N；正确。' },
    'P206-EXAM-0411': { verdict: 'pass', note: '向心力按效果命名，由重力、弹力、摩擦力等实际力沿半径指向圆心的合力提供；惯性系受力分析不能再另加离心力；正确。' },
    'P206-EXAM-0412': { verdict: 'pass', note: '向心加速度 a=v²/r=ω²r 是运动学量，方向始终指向圆心、只改变速度方向；向心力由其他力提供，两者由 F=ma 联系；正确。' },
    'P206-EXAM-0427': { verdict: 'pass', note: '机械能守恒只在只有重力或弹力做功时成立，只比较初末机械能；有摩擦等其他力做功时用动能定理或能量守恒；正确。' }
  }),
  tenthBatch: Object.freeze({
    'P206-EXAM-0722': { verdict: 'pass', note: '虚词不取实在义项而看语法功能；以、其、之、而、于、乃、则按词性与所处位置判结构义；「之」取消句子独立性作助词，「而」表转折与表修饰分清；正确。' },
    'P206-EXAM-0723': { verdict: 'pass', note: '看语法位置与所带成分判名作动、动作名、形作名、使动、意动、名作状；使动是「使之然」、意动是「认为它然」，翻译须把活用义显性译出；正确。' },
    'P206-EXAM-0729': { verdict: 'pass', note: '意象是承载特定文化含义与情感的单个物象；月雁柳菊梅松等先按思乡、抒怀、送别归类，再结合具体诗句语境微调，并据此区别于意象群构成的意境；正确。' },
    'P206-EXAM-0730': { verdict: 'pass', note: '按找意象—描画面—点氛围—析情感作答；氛围词须与景物色调及情感一致，画面忠实原诗并适度想象，不是只罗列意象；正确。' },
    'P206-EXAM-0731': { verdict: 'pass', note: '按看标题、作者、序注、诗眼、品意象定位情感，答情感须配诗句依据；注意情感变化，不拔高、不把典故中人物的情感当诗人情感；正确。' },
    'P206-EXAM-0734': { verdict: 'pass', note: '先认典故（人名、地名、化用诗句）并还原本事，再辨自比、反用还是讽今，最后落到诗人处境与情感；不能只释典故不落诗人；正确。' },
    'P206-EXAM-0738': { verdict: 'pass', note: '先读语段定语义场、适用对象与感情色彩，再比对成语侧重并代入原句验搭配；防望文生义、只看近义与褒贬误用；正确。' },
    'P206-EXAM-0740': { verdict: 'pass', note: '看空位前后话题词、句式、指代与关联词；段首总起、段中过渡各有约束，排除话题跳脱与主语不一致的选项，再用代词回指验证；正确。' },
    'P206-EXAM-0742': { verdict: 'pass', note: '先分层找主干，按「对象+事件+结果」或「属概念+种差」压缩，再按字数删修饰并核对要点；防压缩过窄、过宽或下定义漏属概念；正确。' },
    'P206-EXAM-0746': { verdict: 'pass', note: '按抓关键词→辨关系（并列、因果、条件、对立统一）→写一句可论证的判断句作中心论点；不把材料复述当立意，不丢关键词；正确。' },
    'P206-EXAM-0755': { verdict: 'pass', note: '推理题答案常需对 but、actually、委婉表达（如 I\'d love to…but）做一步语用推理；排除只复述字面或把委婉拒绝听成同意的选项；正确。' },
    'P206-EXAM-0756': { verdict: 'pass', note: '听力第一节 5 段短对话每段只播一遍，场景多为校园、餐馆、医院、车站、邮局；抓场景标志词判场所与即时行动，须先读题预判；正确。' },
    'P206-EXAM-0757': { verdict: 'pass', note: '第二节末段独白多为新闻、科普、校园通知，问主旨、身份或结论；抓首句与末句主题句并用 5W1H 补全，不能把细节当主旨；正确。' },
    'P206-EXAM-0774': { verdict: 'pass', note: '依据 however、therefore、for example、besides、instead 等判断空格与上下句的转折、因果、递进、举例或并列关系，并回读确认语义方向与主语一致；正确。' },
    'P206-EXAM-0775': { verdict: 'pass', note: '七选五常为总分或总分总，段首空多为主题句、段尾空多为结论句；先读各段首句定全文骨架，再按位置功能与句式一致选；正确。' },
    'P206-EXAM-0776': { verdict: 'pass', note: '段首找主题或过渡句，段中找逻辑衔接句，段尾找总结或承上启下句；按位置选结构、逻辑、复现三类线索，不能一套办法通吃；正确。' },
    'P206-EXAM-0781': { verdict: 'pass', note: '先按词性与搭配给四个选项分组，再找空格需要的语义方向与搭配对象，用固定搭配排除；兼顾及物与不及物、感情色彩，防近义与形近词混淆；正确。' },
    'P206-EXAM-0795': { verdict: 'pass', note: '题干要点逐条编号成提纲，每条配具体信息，成文后逐条回勾；防漏隐含要点、合并要点或写无关内容；任务点覆盖是应用文主要分档依据；正确。' },
    'P206-EXAM-0799': { verdict: 'pass', note: '演讲稿面向在场听众：有称呼问候、背景或设问引入、两到三个论点配例、呼吁或致谢收尾；不能通篇书面语、漏称呼与致谢；正确。' },
    'P206-EXAM-0803': { verdict: 'pass', note: '读原文找出人物、冲突、伏笔与情感走向，由两段首句反推各段情节任务（第一段推进冲突、第二段解决并升华），每段写三四个动作节点；防脱离原文或首段写结局；正确。' }
  }),
  eleventhBatch: Object.freeze({
    'P206-EXAM-0004': { verdict: 'pass', note: '离子反应以溶液中某些离子数目减少为判据（与氧化还原看电子转移并行）；书写先找真正参加反应的微粒，强电解质拆、弱电解质/沉淀/气体保留化学式并核对守恒；与难溶物部分溶解、浓稀硫酸拆写等易错点核过；正确。' },
    'P206-EXAM-0009': { verdict: 'pass', note: '周期是横行、由核外电子层数决定；主族由最外层电子数定族序数（本卡以短周期主族推断为主）；各周期容量 2、8、8、18、18、32 正确；用原子序数依次减周期容量定位周期与主族的方法核过；正确。' },
    'P206-EXAM-0012': { verdict: 'pass', note: '分子间作用力（含氢键）为分子间弱相互作用、数量级几到几十 kJ·mol⁻¹，只影响熔沸点等物理性质；化学键为分子内强相互作用、决定化学性质；H₂O 与 H₂S 沸点比较先看氢键核过；正确。' },
    'P206-EXAM-0013': { verdict: 'pass', note: '卤素位于第ⅦA 族、最外层 7 个电子、易得电子显氧化性；同族从上到下电子层数增多、原子半径增大，单质氧化性 F₂>Cl₂>Br₂>I₂；与碱金属最外层 1 个电子的边界核过；正确。' },
    'P206-EXAM-0014': { verdict: 'pass', note: '不同种原子成键、共用电子对偏向电负性大的一方为极性共价键；键有极性≠分子有极性，由键的极性与空间构型（对称性、孤对电子）共同决定，CO₂、CH₄、BF₃ 反例核过；正确。' },
    'P206-EXAM-0343': { verdict: 'pass', note: '作用力与反作用力性质相同、大小相等、方向相反、作用在两个不同物体、同时产生同时消失，不能求合力；与平衡力（同一物体、性质可不同）边界核过；正确。' },
    'P206-EXAM-0346': { verdict: 'pass', note: '作用力与反作用力是同一次相互作用的两侧、互为对方，称谁为作用力只取决于选谁作研究对象；与「质量大受力大、先有作用后有反作用」易错点对照核过；正确。' },
    'P206-EXAM-0349': { verdict: 'pass', note: '形变是物体形状或体积的改变、位移是位置的变化，属两个不同物理量；微小形变虽不可见仍能产生弹力；与弹力方向（垂直接触面指向恢复原状）核过；正确。' },
    'P206-EXAM-0350': { verdict: 'pass', note: '接触力须同时满足接触与挤压（形变），弹力、摩擦力归此类；重力、电场力、磁场力为场力、无需接触；与「接触即有弹力」易错点核过；正确。' },
    'P206-EXAM-0356': { verdict: 'pass', note: '重心是物体各部分所受重力的等效作用点，由质量分布与形状共同决定；质量均匀且形状规则时与几何中心重合，重心不一定在物体上；悬挂法两悬线交点核过；正确。' },
    'P206-EXAM-0358': { verdict: 'pass', note: '匀加速直线运动加速度不变且与速度同向；v-t 图倾斜、位移看面积或用 x=v0t+½at²，不能沿用匀速式 x=vt；与匀减速共用公式体系（a 取负）；核过；正确。' },
    'P206-EXAM-0360': { verdict: 'pass', note: '安全距离=反应时间内匀速位移 v·t反 + 制动距离；制动距离只是刹车后减速位移；常见漏反应段、把 a 直接当 μg 的易错点核过；正确。' },
    'P206-EXAM-0363': { verdict: 'pass', note: '基本量不依赖其他物理量定义、可独立测量（力学取长度、质量、时间）；速度、加速度属导出量；与基本单位、国际单位制七个基本量的区别核过；正确。' },
    'P206-EXAM-0365': { verdict: 'pass', note: '导出单位由基本量按定义式或定律式组合化简，1 N=1 kg·m/s²、1 J=1 kg·m²/s² 正确；与基本量分层（物理量层 vs 单位层）核过；正确。' },
    'P206-EXAM-0373': { verdict: 'pass', note: '参考系是据以观察运动的实物（地面、车厢等），坐标系是定量描述位置的数学框架；先选参考系再建坐标系，两者不能混；核过；正确。' },
    'P206-EXAM-0374': { verdict: 'pass', note: '平均速度=位移/时间、对应一段过程；瞬时速度是 Δt→0 的极限、对应某一时刻；只有匀速运动中两者相等；用路程代替位移、非匀变速取算术平均的易错点核过；正确。' },
    'P206-EXAM-0378': { verdict: 'pass', note: '速度是位移与时间的比值、矢量、方向与位移同向；速率是速度的大小、标量；速度大不代表加速度大；核过；正确。' },
    'P206-EXAM-0379': { verdict: 'pass', note: '共点力平衡的本质是合力为零（a=0），正交分解后 Fx=0、Fy=0；刚体力矩平衡还须 ΣM=0，不能由合力为零替代；与牛顿第二定律边界核过；正确。' },
    'P206-EXAM-0384': { verdict: 'pass', note: '劲度系数 k 由弹簧自身材料、匝数、粗细等决定，F=kx 中 x 为形变量；k 越大弹簧越硬，不与弹簧长度成反比；F–x 图像斜率求 k 核过；正确。' },
    'P206-EXAM-0388': { verdict: 'pass', note: '初速度是所取过程开始时刻的速度，末速度是结束时刻的速度；同一运动分段不同身份互换，由过程区间而非时间先后决定；分段问题须核方向（矢量）核过；正确。' }
  })
});

const LV_CLS = { '必掌握': 'must', '掌握': 'master', '了解': 'know' };

export function buildQualityReview(records, levelOf, generatedAt = '2026-12-30') {
  const rows = records.map((r) => {
    const core = authorityCore(r);
    return { id: r.id, subject: r.subject || '未分科', level: levelOf(r), name: effectiveName(r), len: [...core].length, core };
  });
  const byId = new Map(rows.map((x) => [x.id, x]));
  const longRows = rows.filter((x) => x.len > 100).sort((a, b) => b.len - a.len || a.id.localeCompare(b.id));
  const long = longRows.map((x) => {
    const n = REVIEW_NOTES.long[x.id];
    if (!n) throw new Error('审校清单缺长句记录：' + x.id);
    return { ...x, category: 'long', verdict: n.verdict, note: n.note };
  });
  const missingLong = Object.keys(REVIEW_NOTES.long).filter((id) => !longRows.some((x) => x.id === id));
  if (missingLong.length) throw new Error('长句清单已变动：' + missingLong.join(','));
  const variant = Object.keys(REVIEW_NOTES.variant).sort().map((id) => {
    const x = byId.get(id);
    if (!x) throw new Error('措辞变体不存在：' + id);
    if (x.core.includes(x.name)) throw new Error('措辞变体已能字面包含考点名：' + id);
    const n = REVIEW_NOTES.variant[id];
    return { ...x, category: 'wording-variant', verdict: n.verdict, note: n.note };
  });
  const spotChecks = Object.keys(REVIEW_NOTES.spot).sort().map((id) => {
    const x = byId.get(id);
    if (!x) throw new Error('抽查条目不存在：' + id);
    const n = REVIEW_NOTES.spot[id];
    return { ...x, category: 'spot-check', verdict: n.verdict, note: n.note };
  });
  const secondBatch = Object.keys(REVIEW_NOTES.secondBatch).sort().map((id) => {
    const x = byId.get(id);
    if (!x) throw new Error('第二批条目不存在：' + id);
    const n = REVIEW_NOTES.secondBatch[id];
    return { ...x, category: 'second-batch', verdict: n.verdict, note: n.note };
  });
  const thirdBatch = Object.keys(REVIEW_NOTES.thirdBatch).sort().map((id) => {
    const x = byId.get(id);
    if (!x) throw new Error('第三批条目不存在：' + id);
    const n = REVIEW_NOTES.thirdBatch[id];
    return { ...x, category: 'third-batch', verdict: n.verdict, note: n.note };
  });
  const fourthBatch = Object.keys(REVIEW_NOTES.fourthBatch).sort().map((id) => {
    const x = byId.get(id);
    if (!x) throw new Error('第四批条目不存在：' + id);
    const n = REVIEW_NOTES.fourthBatch[id];
    return { ...x, category: 'fourth-batch', verdict: n.verdict, note: n.note };
  });
  const fifthBatch = Object.keys(REVIEW_NOTES.fifthBatch).sort().map((id) => {
    const x = byId.get(id);
    if (!x) throw new Error('第五批条目不存在：' + id);
    const n = REVIEW_NOTES.fifthBatch[id];
    return { ...x, category: 'fifth-batch', verdict: n.verdict, note: n.note };
  });
  const sixthBatch = Object.keys(REVIEW_NOTES.sixthBatch).sort().map((id) => {
    const x = byId.get(id);
    if (!x) throw new Error('第六批条目不存在：' + id);
    const n = REVIEW_NOTES.sixthBatch[id];
    return { ...x, category: 'sixth-batch', verdict: n.verdict, note: n.note };
  });
  const seventhBatch = Object.keys(REVIEW_NOTES.seventhBatch).sort().map((id) => {
    const x = byId.get(id);
    if (!x) throw new Error('第七批条目不存在：' + id);
    const n = REVIEW_NOTES.seventhBatch[id];
    return { ...x, category: 'seventh-batch', verdict: n.verdict, note: n.note };
  });
  const eighthBatch = Object.keys(REVIEW_NOTES.eighthBatch).sort().map((id) => {
    const x = byId.get(id);
    if (!x) throw new Error('第八批条目不存在：' + id);
    const n = REVIEW_NOTES.eighthBatch[id];
    return { ...x, category: 'eighth-batch', verdict: n.verdict, note: n.note };
  });
  const ninthBatch = Object.keys(REVIEW_NOTES.ninthBatch).sort().map((id) => {
    const x = byId.get(id);
    if (!x) throw new Error('第九批条目不存在：' + id);
    const n = REVIEW_NOTES.ninthBatch[id];
    return { ...x, category: 'ninth-batch', verdict: n.verdict, note: n.note };
  });
  const tenthBatch = Object.keys(REVIEW_NOTES.tenthBatch).sort().map((id) => {
    const x = byId.get(id);
    if (!x) throw new Error('第十批条目不存在：' + id);
    const n = REVIEW_NOTES.tenthBatch[id];
    return { ...x, category: 'tenth-batch', verdict: n.verdict, note: n.note };
  });
  const eleventhBatch = Object.keys(REVIEW_NOTES.eleventhBatch).sort().map((id) => {
    const x = byId.get(id);
    if (!x) throw new Error('第十一批条目不存在：' + id);
    const n = REVIEW_NOTES.eleventhBatch[id];
    return { ...x, category: 'eleventh-batch', verdict: n.verdict, note: n.note };
  });
  const priorityIds = new Set([...long, ...variant].map((x) => x.id));
  const spotIds = new Set(spotChecks.map((x) => x.id));
  const batch2Ids = new Set(secondBatch.map((x) => x.id));
  const batch3Ids = new Set(thirdBatch.map((x) => x.id));
  const batch4Ids = new Set(fourthBatch.map((x) => x.id));
  const batch5Ids = new Set(fifthBatch.map((x) => x.id));
  const batch6Ids = new Set(sixthBatch.map((x) => x.id));
  const batch7Ids = new Set(seventhBatch.map((x) => x.id));
  const batch8Ids = new Set(eighthBatch.map((x) => x.id));
  const batch9Ids = new Set(ninthBatch.map((x) => x.id));
  const batch10Ids = new Set(tenthBatch.map((x) => x.id));
  const batch11Ids = new Set(eleventhBatch.map((x) => x.id));
  const factIds = new Set([...priorityIds, ...spotIds, ...batch2Ids, ...batch3Ids, ...batch4Ids, ...batch5Ids, ...batch6Ids, ...batch7Ids, ...batch8Ids, ...batch9Ids, ...batch10Ids, ...batch11Ids]);
  if (factIds.size !== priorityIds.size + spotIds.size + batch2Ids.size + batch3Ids.size + batch4Ids.size + batch5Ids.size + batch6Ids.size + batch7Ids.size + batch8Ids.size + batch9Ids.size + batch10Ids.size + batch11Ids.size) throw new Error('审校批次存在重复条目');
  const verdictCounts = {};
  for (const x of [...long, ...variant, ...spotChecks, ...secondBatch, ...thirdBatch, ...fourthBatch, ...fifthBatch, ...sixthBatch, ...seventhBatch, ...eighthBatch, ...ninthBatch, ...tenthBatch, ...eleventhBatch]) verdictCounts[x.verdict] = (verdictCounts[x.verdict] || 0) + 1;
  const recordsOut = rows.map((x) => ({
    id: x.id,
    subject: x.subject,
    level: x.level,
    name: x.name,
    len: x.len,
    structure: 'pass',
    factReview: priorityIds.has(x.id) ? 'priority-checked' : (spotIds.has(x.id) ? 'spot-checked' : (batch2Ids.has(x.id) ? 'second-batch-checked' : (batch3Ids.has(x.id) ? 'third-batch-checked' : (batch4Ids.has(x.id) ? 'fourth-batch-checked' : (batch5Ids.has(x.id) ? 'fifth-batch-checked' : (batch6Ids.has(x.id) ? 'sixth-batch-checked' : (batch7Ids.has(x.id) ? 'seventh-batch-checked' : (batch8Ids.has(x.id) ? 'eighth-batch-checked' : (batch9Ids.has(x.id) ? 'ninth-batch-checked' : (batch10Ids.has(x.id) ? 'tenth-batch-checked' : (batch11Ids.has(x.id) ? 'eleventh-batch-checked' : 'structural-only')))))))))))
  }));
  return {
    schema: 'p209-quality-review/v11',
    generatedAt,
    scope: '全库 825 条：结构全检 825/825；人工事实审校 244 条（优先 34：>100 字长句 19 + v3.6 新增 162 条中措辞变体 15；数值/定义抽查 10；第二批扩面 20：物理数值/公式 10 + 生物定义/过程 10；第三批扩面 20：化学公式/定义 10 + 英语语法/方法 10；第四批扩面 20：物理电磁学公式/概念 10 + 数学公式/定理/定义 10；第五批扩面 20：生物概念/结构 10 + 语文阅读方法 10；第六批扩面 20：物理力学概念/规律 10 + 英语阅读方法/语篇 10；第七批扩面 20：数学集合/函数/区间 10 + 生物分子/细胞 10；第八批扩面 20：数学函数/不等式 10 + 语文阅读与写作 10；第九批扩面 20：数学三角函数/对数 10 + 物理力与圆周运动 10；第十批扩面 20：语文古诗文/语用/写作 10 + 英语听力/七选五/完形/写作 10；第十一批扩面 20：化学剩余 5 条全部补完 + 物理力学基础 15 条）= 244 条；其余 581 条仅结构全检，未逐条专家复审。',
    total: rows.length,
    summary: {
      structureChecked: rows.length,
      long: long.length,
      wordingVariant: variant.length,
      priorityChecked: priorityIds.size,
      spotChecked: spotIds.size,
      secondBatch: secondBatch.length,
      thirdBatch: thirdBatch.length,
      fourthBatch: fourthBatch.length,
      fifthBatch: fifthBatch.length,
      sixthBatch: sixthBatch.length,
      seventhBatch: seventhBatch.length,
      eighthBatch: eighthBatch.length,
      ninthBatch: ninthBatch.length,
      tenthBatch: tenthBatch.length,
      eleventhBatch: eleventhBatch.length,
      factChecked: factIds.size,
      structuralOnly: rows.length - factIds.size,
      defects: 0,
      verdictCounts
    },
    long,
    variant,
    spotChecks,
    secondBatch,
    thirdBatch,
    fourthBatch,
    fifthBatch,
    sixthBatch,
    seventhBatch,
    eighthBatch,
    ninthBatch,
    tenthBatch,
    eleventhBatch,
    records: recordsOut
  };
}

export function renderQualityReview(review, escapeHtml) {
  const s = review.summary;
  const item = (x, kind) => `<li class="p2-audit-item" data-audit-item="1" data-audit-kind="${kind}" data-audit-id="${escapeHtml(x.id)}">
<div class="p2-audit-row"><code>${escapeHtml(x.id)}</code><b>${escapeHtml(x.name)}</b><span class="p2-lvbadge p2-lvbadge--${LV_CLS[x.level] || 'other'}">${escapeHtml(x.level)}</span><span class="p2-audit-len">${x.len} 字</span><span class="p2-audit-pass">✓ ${x.verdict === 'pass' ? '通过' : escapeHtml(x.verdict)}</span><button type="button" class="p2-audit-open" data-audit-open="${escapeHtml(x.id)}">看卡</button></div>
<p class="p2-audit-core">${escapeHtml(x.core)}</p>
<p class="p2-audit-note">审校：${escapeHtml(x.note)}</p>
</li>`;
  const section = (title, list, kind, hint) => `<section class="p2-audit-sec"><h4>${title}<small>${hint}</small></h4><ol class="p2-audit-list">${list.map((x) => item(x, kind)).join('')}</ol></section>`;
  return `<details class="p2-audit" id="p2-audit" data-audit-total="${review.total}" data-audit-priority="${s.priorityChecked}" data-audit-long="${s.long}" data-audit-variant="${s.wordingVariant}" data-audit-spot="${s.spotChecked}" data-audit-batch2="${s.secondBatch}" data-audit-batch3="${s.thirdBatch}" data-audit-batch4="${s.fourthBatch}" data-audit-batch5="${s.fifthBatch}" data-audit-batch6="${s.sixthBatch}" data-audit-batch7="${s.seventhBatch}" data-audit-batch8="${s.eighthBatch}" data-audit-batch9="${s.ninthBatch}" data-audit-batch10="${s.tenthBatch}" data-audit-batch11="${s.eleventhBatch}" data-audit-fact="${s.factChecked}" data-audit-defects="${s.defects}">
<summary><b>质量审校清单 v4.8</b><span>结构全检 <strong>${s.structureChecked}</strong> / ${review.total} · 人工事实审校 <strong>${s.factChecked}</strong> 条（优先 ${s.priorityChecked}：长句 ${s.long} + 措辞变体 ${s.wordingVariant}；抽查 ${s.spotChecked}；扩面 ${s.secondBatch}；第三批 ${s.thirdBatch}；第四批 ${s.fourthBatch}；第五批 ${s.fifthBatch}；第六批 ${s.sixthBatch}；第七批 ${s.seventhBatch}；第八批 ${s.eighthBatch}；第九批 ${s.ninthBatch}；第十批 ${s.tenthBatch}；第十一批 ${s.eleventhBatch}）· 发现缺陷 <strong>${s.defects}</strong> · 展开看逐条审校</span></summary>
<div class="p2-audit-body">
<p class="p2-audit-scope">审校口径：${escapeHtml(review.scope)} 每条附审校结论与「看卡」按钮，点「看卡」会自动切到全部并打开对应考法卡。结构全检 = 去重 / 引号括号配平 / 占位 / 句末标点 / 长度五项；人工事实审校 = 逐条对照原卡 value / gaokao 与学科定义核数值、规则、边界。</p>
${section('一、超 100 字长句 · ' + s.long + ' 条', review.long, 'long', '优先看是否因要点太多而失焦；本次 19 条全部通过')}
${section('二、措辞变体 · ' + s.wordingVariant + ' 条', review.variant, 'variant', 'v3.6 新增 162 条中未字面含完整考点名的 15 条；均为措辞变体，非缺陷')}
${section('三、数值 / 定义抽查 · ' + s.spotChecked + ' 条', review.spotChecks, 'spot', '物理/生物数值与定义型条目，逐条对照原卡 value / gaokao')}
${section('四、第二批扩面 · ' + s.secondBatch + ' 条', review.secondBatch, 'batch2', '从 structural-only 扩面：物理数值/公式 10 + 生物定义/过程 10，逐条核公式、数值、定义与边界')}
${section('五、第三批扩面 · ' + s.thirdBatch + ' 条', review.thirdBatch, 'batch3', '从 structural-only 扩面：化学公式/定义 10 + 英语语法/方法 10，逐条核公式、规则、定义与边界')}
${section('六、第四批扩面 · ' + s.fourthBatch + ' 条', review.fourthBatch, 'batch4', '从 structural-only 扩面：物理电磁学公式/概念 10 + 数学公式/定理/定义 10，逐条核公式、条件与适用边界')}
${section('七、第五批扩面 · ' + s.fifthBatch + ' 条', review.fifthBatch, 'batch5', '从 structural-only 扩面：生物概念/结构 10 + 语文阅读方法 10，逐条核概念、结构、方法边界与适用条件')}
${section('八、第六批扩面 · ' + s.sixthBatch + ' 条', review.sixthBatch, 'batch6', '从 structural-only 扩面：物理力学概念/规律 10 + 英语阅读方法/语篇 10，逐条核定义、条件、边界与题型适用')}
${section('九、第七批扩面 · ' + s.seventhBatch + ' 条', review.seventhBatch, 'batch7', '从 structural-only 扩面：数学集合/函数/区间 10 + 生物分子/细胞 10，逐条核定义、符号、条件与边界')}
${section('十、第八批扩面 · ' + s.eighthBatch + ' 条', review.eighthBatch, 'batch8', '从 structural-only 扩面：数学函数/不等式 10 + 语文阅读与写作 10，逐条核定义、条件、规则与适用边界')}
${section('十一、第九批扩面 · ' + s.ninthBatch + ' 条', review.ninthBatch, 'batch9', '从 structural-only 扩面：数学三角函数/对数 10 + 物理力与圆周运动 10，逐条核公式、符号、条件与适用边界')}
${section('十二、第十批扩面 · ' + s.tenthBatch + ' 条', review.tenthBatch, 'batch10', '从 structural-only 扩面：语文古诗文/语用/写作 10 + 英语听力/七选五/完形/写作 10，逐条核概念、规则、文体与适用边界')}
${section('十三、第十一批扩面 · ' + s.eleventhBatch + ' 条', review.eleventhBatch, 'batch11', '从 structural-only 扩面：化学剩余 5 条全部补完（0004/0009/0012/0013/0014）+ 物理力学基础 15 条（力与运动/单位制/参考系），逐条核定义、公式、条件与适用边界')}
</div>
</details>`;
}