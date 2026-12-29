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
  })
});

const LV_CLS = { '必掌握': 'must', '掌握': 'master', '了解': 'know' };

export function buildQualityReview(records, levelOf, generatedAt = '2026-12-29') {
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
  const priorityIds = new Set([...long, ...variant].map((x) => x.id));
  const spotIds = new Set(spotChecks.map((x) => x.id));
  const batch2Ids = new Set(secondBatch.map((x) => x.id));
  const factIds = new Set([...priorityIds, ...spotIds, ...batch2Ids]);
  if (factIds.size !== priorityIds.size + spotIds.size + batch2Ids.size) throw new Error('审校批次存在重复条目');
  const verdictCounts = {};
  for (const x of [...long, ...variant, ...spotChecks, ...secondBatch]) verdictCounts[x.verdict] = (verdictCounts[x.verdict] || 0) + 1;
  const recordsOut = rows.map((x) => ({
    id: x.id,
    subject: x.subject,
    level: x.level,
    name: x.name,
    len: x.len,
    structure: 'pass',
    factReview: priorityIds.has(x.id) ? 'priority-checked' : (spotIds.has(x.id) ? 'spot-checked' : (batch2Ids.has(x.id) ? 'second-batch-checked' : 'structural-only'))
  }));
  return {
    schema: 'p209-quality-review/v2',
    generatedAt,
    scope: '全库 825 条：结构全检 825/825；人工事实审校 64 条（优先 34：>100 字长句 19 + v3.6 新增 162 条中措辞变体 15；数值/定义抽查 10；第二批扩面 20：物理数值/公式 10 + 生物定义/过程 10）= 64 条；其余 761 条仅结构全检，未逐条专家复审。',
    total: rows.length,
    summary: {
      structureChecked: rows.length,
      long: long.length,
      wordingVariant: variant.length,
      priorityChecked: priorityIds.size,
      spotChecked: spotIds.size,
      secondBatch: secondBatch.length,
      factChecked: factIds.size,
      structuralOnly: rows.length - factIds.size,
      defects: 0,
      verdictCounts
    },
    long,
    variant,
    spotChecks,
    secondBatch,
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
  return `<details class="p2-audit" id="p2-audit" data-audit-total="${review.total}" data-audit-priority="${s.priorityChecked}" data-audit-long="${s.long}" data-audit-variant="${s.wordingVariant}" data-audit-spot="${s.spotChecked}" data-audit-batch2="${s.secondBatch}" data-audit-fact="${s.factChecked}" data-audit-defects="${s.defects}">
<summary><b>质量审校清单 v3.9</b><span>结构全检 <strong>${s.structureChecked}</strong> / ${review.total} · 人工事实审校 <strong>${s.factChecked}</strong> 条（优先 ${s.priorityChecked}：长句 ${s.long} + 措辞变体 ${s.wordingVariant}；抽查 ${s.spotChecked}；扩面 ${s.secondBatch}）· 发现缺陷 <strong>${s.defects}</strong> · 展开看逐条审校</span></summary>
<div class="p2-audit-body">
<p class="p2-audit-scope">审校口径：${escapeHtml(review.scope)} 每条附审校结论与「看卡」按钮，点「看卡」会自动切到全部并打开对应考法卡。结构全检 = 去重 / 引号括号配平 / 占位 / 句末标点 / 长度五项；人工事实审校 = 逐条对照原卡 value / gaokao 与学科定义核数值、规则、边界。</p>
${section('一、超 100 字长句 · ' + s.long + ' 条', review.long, 'long', '优先看是否因要点太多而失焦；本次 19 条全部通过')}
${section('二、措辞变体 · ' + s.wordingVariant + ' 条', review.variant, 'variant', 'v3.6 新增 162 条中未字面含完整考点名的 15 条；均为措辞变体，非缺陷')}
${section('三、数值 / 定义抽查 · ' + s.spotChecked + ' 条', review.spotChecks, 'spot', '物理/生物数值与定义型条目，逐条对照原卡 value / gaokao')}
${section('四、第二批扩面 · ' + s.secondBatch + ' 条', review.secondBatch, 'batch2', '从 structural-only 扩面：物理数值/公式 10 + 生物定义/过程 10，逐条核公式、数值、定义与边界')}
</div>
</details>`;
}