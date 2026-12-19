/* 模型页 · 反应组合微观数据（含化合价变化、电荷偏移与电子转移） */
window.REACTION_DATA = [
  {
    key: 'h2o',
    title: '氢气燃烧生成水',
    en: 'Formation of water by hydrogen combustion',
    type: '化合反应 · 氧化还原',
    typeEn: 'Combination reaction · Redox reaction',
    equation: '2H₂ + O₂ → 2H₂O',
    essence: '旧的 H—H、O=O 键断裂，H 与 O 重新形成 O—H 键；反应前后原子种类、数目和质量守恒。H 失去电子被氧化，O 得到电子被还原。',
    graph: '放热反应（exothermic reaction）：生成物总能量低于反应物；燃烧需先达到着火点，放出的热量维持反应继续进行。',
    redox: {
      oxidant: 'O₂（O 0→−2，得 e⁻，被还原）',
      reductant: 'H₂（H 0→+1，失 e⁻，被氧化）',
      oxProduct: 'H₂O（H 为 +1）',
      redProduct: 'H₂O（O 为 −2）',
      transfer: '4e⁻（每 2H₂ + O₂：4 个 H 各失 1e⁻，2 个 O 共得 4e⁻）'
    },
    chargeNote: '反应前 H₂、O₂ 都是非极性共价键，共用电子对不偏移；生成 H₂O 后 O 的电负性（3.44）大于 H（2.20），共用电子对偏向 O：O δ−、H δ+。',
    terms: [
      { zh: '化合反应', en: 'combination reaction', note: '由两种或两种以上物质生成一种新物质的反应。' },
      { zh: '氧化还原反应', en: 'redox reaction', note: '有电子转移（化合价升降）的反应，表现为氧化剂被还原、还原剂被氧化。' },
      { zh: '化学计量数', en: 'stoichiometric coefficient', note: '方程式中各物质化学式前的整数，表示粒子个数比。' }
    ],
    nodes: [
      { e: 'H', r: [-.78, -.35], p: [-.62, -.18], ox: '0', ox2: '+1', ch2: 'δ+' },
      { e: 'H', r: [-.58, -.18], p: [-.28, -.18], ox: '0', ox2: '+1', ch2: 'δ+' },
      { e: 'H', r: [.58, -.18], p: [.28, -.18], ox: '0', ox2: '+1', ch2: 'δ+' },
      { e: 'H', r: [.78, -.35], p: [.62, -.18], ox: '0', ox2: '+1', ch2: 'δ+' },
      { e: 'O', r: [-.18, .25], p: [-.42, .18], ox: '0', ox2: '−2', ch2: 'δ−' },
      { e: 'O', r: [.18, .25], p: [.42, .18], ox: '0', ox2: '−2', ch2: 'δ−' }
    ],
    oldBonds: [[0, 1], [2, 3], [4, 5]],
    newBonds: [[4, 0], [4, 1], [5, 2], [5, 3]],
    etransfer: [{ from: 0, to: 4, label: 'e⁻' }, { from: 1, to: 4, label: 'e⁻' }, { from: 2, to: 5, label: 'e⁻' }, { from: 3, to: 5, label: 'e⁻' }]
  },
  {
    key: 'electro',
    title: '电解水',
    en: 'Electrolysis of water',
    type: '分解反应 · 氧化还原',
    typeEn: 'Decomposition reaction · Redox reaction',
    equation: '2H₂O —通电→ 2H₂↑ + O₂↑',
    essence: '通电使水分子中的 H—O 键断裂，氢原子重新结合成 H₂、氧原子重新结合成 O₂；阴极生成 H₂、阳极生成 O₂，体积比约 2∶1。',
    graph: '分解反应（decomposition）：水分解需要吸收能量（电能）；可用燃着的木条检验——H₂ 燃烧产生淡蓝色火焰，O₂ 使木条燃烧更旺。',
    redox: {
      oxidant: 'H₂O（H +1→0，得 e⁻，被还原 → 阴极 H₂）',
      reductant: 'H₂O（O −2→0，失 e⁻，被氧化 → 阳极 O₂）',
      oxProduct: 'O₂（阳极）',
      redProduct: 'H₂（阴极）',
      transfer: '4e⁻（每 2H₂O：4 个 H 共得 4e⁻，2 个 O 共失 4e⁻）'
    },
    chargeNote: 'H₂O 中 O δ−、H δ+（共用电子对偏向 O）；电解时 O—H 键断裂，H 端带部分正电荷移向阴极得电子成 H₂，O 端在阳极失电子成 O₂。',
    terms: [
      { zh: '电解', en: 'electrolysis', note: '在直流电作用下使物质发生分解的反应。' },
      { zh: '分解反应', en: 'decomposition reaction', note: '由一种物质生成两种或两种以上其他物质的反应。' },
      { zh: '氧化还原反应', en: 'redox reaction', note: '水中的氢、氧元素化合价发生变化的反应，H 由 +1 降为 0，O 由 −2 升为 0。' }
    ],
    nodes: [
      { e: 'H', r: [-.78, -.15], p: [-.7, .15], ox: '+1', ox2: '0', ch: 'δ+', ch2: '' },
      { e: 'O', r: [-.45, .1], p: [-.1, -.15], ox: '−2', ox2: '0', ch: 'δ−', ch2: '' },
      { e: 'H', r: [-.12, -.15], p: [-.5, .15], ox: '+1', ox2: '0', ch: 'δ+', ch2: '' },
      { e: 'H', r: [.12, -.15], p: [.44, .2], ox: '+1', ox2: '0', ch: 'δ+', ch2: '' },
      { e: 'O', r: [.45, .1], p: [.16, -.15], ox: '−2', ox2: '0', ch: 'δ−', ch2: '' },
      { e: 'H', r: [.78, -.15], p: [.64, .2], ox: '+1', ox2: '0', ch: 'δ+', ch2: '' }
    ],
    oldBonds: [[0, 1], [1, 2], [3, 4], [4, 5]],
    newBonds: [[0, 2], [1, 4], [3, 5]],
    etransfer: [{ from: 1, to: 0, label: 'e⁻' }, { from: 1, to: 2, label: 'e⁻' }, { from: 4, to: 3, label: 'e⁻' }, { from: 4, to: 5, label: 'e⁻' }]
  },
  {
    key: 'h2o2',
    title: '过氧化氢分解制氧气',
    en: 'Decomposition of hydrogen peroxide to oxygen',
    type: '分解反应 · 氧化还原（歧化）',
    typeEn: 'Decomposition reaction · Redox (disproportionation)',
    equation: '2H₂O₂ —MnO₂→ 2H₂O + O₂↑',
    essence: 'H₂O₂ 中的 O—O 键断裂，一部分氧原子与氢结合成 H₂O，另一部分氧原子结合成 O₂；MnO₂ 作催化剂，反应前后质量和化学性质不变。',
    graph: '分解反应（decomposition）：一种物质生成两种或两种以上物质；催化剂只改变反应速率，不改变生成物的量。可用带火星木条检验 O₂（复燃）。',
    redox: {
      oxidant: 'H₂O₂（O −1→−2，得 e⁻，被还原）',
      reductant: 'H₂O₂（O −1→0，失 e⁻，被氧化）',
      oxProduct: 'O₂（O 为 0）',
      redProduct: 'H₂O（O 为 −2）',
      transfer: '2e⁻（每 2H₂O₂：2 个 O 由 −1 升为 0 共失 2e⁻，另 2 个 O 由 −1 降为 −2 共得 2e⁻）'
    },
    chargeNote: 'H₂O₂ 中 O—H 键极性使 O δ−、H δ+，O—O 键为非极性键；分解时一部分 O 把电子对偏向另一部分 O——同一个 −1 价氧既被氧化又被还原（歧化反应）。',
    terms: [
      { zh: '分解反应', en: 'decomposition reaction', note: '由一种物质生成两种或两种以上其他物质的反应。' },
      { zh: '催化剂', en: 'catalyst', note: '改变化学反应速率而反应前后质量和化学性质都不变的物质。' },
      { zh: '歧化反应', en: 'disproportionation reaction', note: '同一种元素在反应中同时升高和降低化合价的氧化还原反应。' }
    ],
    nodes: [
      { e: 'H', r: [-.9, -.3], p: [-.85, .3], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' },
      { e: 'O', r: [-.75, 0], p: [-.65, 0], ox: '−1', ox2: '−2', ch: 'δ−', ch2: 'δ−' },
      { e: 'O', r: [-.55, 0], p: [.65, 0], ox: '−1', ox2: '0', ch: 'δ−', ch2: '' },
      { e: 'H', r: [-.4, -.3], p: [-.45, .3], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' },
      { e: 'H', r: [.4, -.3], p: [-.25, .3], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' },
      { e: 'O', r: [.55, 0], p: [-.05, 0], ox: '−1', ox2: '−2', ch: 'δ−', ch2: 'δ−' },
      { e: 'O', r: [.75, 0], p: [.85, 0], ox: '−1', ox2: '0', ch: 'δ−', ch2: '' },
      { e: 'H', r: [.9, -.3], p: [.15, .3], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' }
    ],
    oldBonds: [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7]],
    newBonds: [[1, 0], [1, 3], [5, 4], [5, 7], [2, 6]],
    etransfer: [{ from: 2, to: 1, label: 'e⁻' }, { from: 6, to: 5, label: 'e⁻' }]
  },
  {
    key: 'fecu',
    title: '铁与硫酸铜溶液的置换反应',
    en: 'Displacement of copper by iron in copper sulfate solution',
    type: '置换反应 · 氧化还原',
    typeEn: 'Single-displacement reaction · Redox reaction',
    equation: 'Fe + CuSO₄ → FeSO₄ + Cu',
    ionic: 'Fe + Cu²⁺ = Fe²⁺ + Cu',
    essence: 'Fe 原子失去电子变成 Fe²⁺ 进入溶液，Cu²⁺ 得到电子被还原为 Cu 析出；金属活动性 Fe > Cu，所以铁能置换出铜。',
    graph: '置换反应（displacement）：单质 + 化合物 → 新单质 + 新化合物；溶液颜色由蓝色变浅绿色，铁表面覆盖红色铜。',
    redox: {
      oxidant: 'CuSO₄（Cu²⁺ +2→0，得 2e⁻，被还原）',
      reductant: 'Fe（Fe 0→+2，失 2e⁻，被氧化）',
      oxProduct: 'FeSO₄（Fe²⁺）',
      redProduct: 'Cu',
      transfer: '2e⁻（Fe 失 2e⁻，Cu²⁺ 得 2e⁻）'
    },
    chargeNote: '溶液中 Cu²⁺ 带正电、SO₄²⁻ 带负电；反应中 Fe 原子把 2 个电子交给 Cu²⁺，Cu²⁺ 变为中性 Cu 原子，Fe 变为带 +2 电荷的 Fe²⁺ 进入溶液。',
    terms: [
      { zh: '置换反应', en: 'displacement reaction', note: '一种单质与一种化合物反应，生成另一种单质和另一种化合物的反应。' },
      { zh: '金属活动性顺序', en: 'metal activity series', note: '按金属活动性强弱排列的顺序，活动性强的金属能把活动性弱的金属从其盐溶液中置换出来。' },
      { zh: '氧化还原反应', en: 'redox reaction', note: '有电子转移（化合价升降）的反应，Fe 被氧化、Cu²⁺ 被还原。' }
    ],
    nodes: [
      { e: 'Fe', r: [-.8, -.1], p: [-.3, .08], ox: '0', ox2: '+2', ch: '', ch2: '+2' },
      { e: 'Cu', r: [.12, .1], p: [.8, -.3], ox: '+2', ox2: '0', ch: '+2', ch2: '' },
      { e: 'S', r: [.45, .1], p: [.15, .12], ox: '+6', ox2: '+6', ch: '', ch2: '' },
      { e: 'O', r: [.3, -.2], p: [.05, -.2], ox: '−2', ox2: '−2', ch: '', ch2: '' },
      { e: 'O', r: [.6, -.2], p: [.25, -.2], ox: '−2', ox2: '−2', ch: '', ch2: '' },
      { e: 'O', r: [.4, .35], p: [.1, .4], ox: '−2', ox2: '−2', ch: '', ch2: '' },
      { e: 'O', r: [.75, .35], p: [.35, .4], ox: '−2', ox2: '−2', ch: '', ch2: '' }
    ],
    oldBonds: [[1, 2], [2, 3], [2, 4], [2, 5], [2, 6]],
    newBonds: [[0, 2, 'i'], [2, 3], [2, 4], [2, 5], [2, 6]],
    etransfer: [{ from: 0, to: 1, label: '2e⁻' }]
  },
  {
    key: 'nacl',
    title: '钠在氯气中燃烧生成氯化钠',
    en: 'Sodium burning in chlorine to form sodium chloride',
    type: '化合反应 · 氧化还原',
    typeEn: 'Combination reaction · Redox reaction',
    equation: '2Na + Cl₂ —点燃→ 2NaCl',
    essence: 'Na 原子失去 1 个电子变成 Na⁺，Cl 原子得到 1 个电子变成 Cl⁻，Na⁺ 与 Cl⁻ 通过离子键结合成 NaCl；电子完全转移，没有共用电子对。',
    graph: '离子化合物（ionic compound）：NaCl 由 Na⁺、Cl⁻ 构成，熔融或溶于水时能导电；钠的焰色试验显黄色。',
    redox: {
      oxidant: 'Cl₂（Cl 0→−1，得 2e⁻，被还原）',
      reductant: 'Na（Na 0→+1，2 个 Na 共失 2e⁻，被氧化）',
      oxProduct: 'NaCl（Na⁺）',
      redProduct: 'NaCl（Cl⁻）',
      transfer: '2e⁻（每 2Na + Cl₂：2 个 Na 各失 1e⁻，1 个 Cl₂ 得 2e⁻）'
    },
    chargeNote: '电子完全转移：Na 失去 1e⁻ 成为 Na⁺，Cl 得到 1e⁻ 成为 Cl⁻；产物靠离子键结合，是整数电荷（+、−），不是 δ+/δ− 的共用电子对偏移。',
    terms: [
      { zh: '离子键', en: 'ionic bond', note: '阴、阳离子之间通过静电作用形成的化学键，没有方向性和饱和性。' },
      { zh: '电子转移', en: 'electron transfer', note: '氧化还原反应中还原剂失电子、氧化剂得电子的过程。' },
      { zh: '氧化还原反应', en: 'redox reaction', note: '有电子转移（化合价升降）的反应；Na 被氧化、Cl₂ 被还原。' }
    ],
    nodes: [
      { e: 'Na', r: [-.78, .08], p: [-.55, .08], ox: '0', ox2: '+1', ch: '', ch2: '+' },
      { e: 'Na', r: [-.38, .08], p: [-.15, .08], ox: '0', ox2: '+1', ch: '', ch2: '+' },
      { e: 'Cl', r: [.28, .05], p: [.1, .06], ox: '0', ox2: '−1', ch: '', ch2: '−' },
      { e: 'Cl', r: [.62, .05], p: [.45, .06], ox: '0', ox2: '−1', ch: '', ch2: '−' }
    ],
    oldBonds: [[2, 3]],
    newBonds: [[0, 2, 'i'], [1, 3, 'i']],
    etransfer: [{ from: 0, to: 2, label: 'e⁻' }, { from: 1, to: 3, label: 'e⁻' }]
  },
  {
    key: 'znhcl',
    title: '锌与稀盐酸反应',
    en: 'Reaction of zinc with dilute hydrochloric acid',
    type: '置换反应 · 氧化还原',
    typeEn: 'Single-displacement reaction · Redox reaction',
    equation: 'Zn + 2HCl → ZnCl₂ + H₂↑',
    ionic: 'Zn + 2H⁺ = Zn²⁺ + H₂↑',
    essence: 'Zn 原子失去 2 个电子变成 Zn²⁺，HCl 中的 H⁺ 得到电子变成 H 原子并两两结合成 H₂；Cl⁻ 留在溶液中与 Zn²⁺ 结合。',
    graph: '置换反应：金属活动性 Zn > H，锌表面产生大量气泡（H₂）；属于放热反应，可用燃着的木条检验 H₂。',
    redox: {
      oxidant: 'HCl（H⁺ +1→0，得 e⁻，被还原）',
      reductant: 'Zn（Zn 0→+2，失 2e⁻，被氧化）',
      oxProduct: 'ZnCl₂（Zn²⁺）',
      redProduct: 'H₂',
      transfer: '2e⁻（Zn 失 2e⁻，2 个 H⁺ 各得 1e⁻）'
    },
    chargeNote: 'HCl 中共用电子对偏向 Cl：H δ+、Cl δ−（水溶液中电离为 H⁺ 与 Cl⁻）；Zn 失去电子成为 Zn²⁺，H⁺ 得电子成为中性 H 并形成非极性 H—H 键；Cl⁻ 与 Zn²⁺ 以离子键结合。',
    terms: [
      { zh: '置换反应', en: 'displacement reaction', note: '一种单质与一种化合物反应生成另一种单质和另一种化合物的反应。' },
      { zh: '金属活动性顺序', en: 'metal activity series', note: '排在前面的金属能把排在后面的金属从其盐溶液中置换出来，Zn 排在 H 前面。' },
      { zh: '离子方程式', en: 'ionic equation', note: '用实际参加反应的离子符号表示反应的式子：Zn + 2H⁺ = Zn²⁺ + H₂↑。' }
    ],
    nodes: [
      { e: 'Zn', r: [-.8, -.05], p: [-.55, -.05], ox: '0', ox2: '+2', ch: '', ch2: '+2' },
      { e: 'H', r: [-.35, .15], p: [-.75, .15], ox: '+1', ox2: '0', ch: 'δ+', ch2: '' },
      { e: 'Cl', r: [-.15, -.2], p: [.55, .15], ox: '−1', ox2: '−1', ch: 'δ−', ch2: '−' },
      { e: 'H', r: [.35, .15], p: [.15, .15], ox: '+1', ox2: '0', ch: 'δ+', ch2: '' },
      { e: 'Cl', r: [.15, -.2], p: [.8, -.15], ox: '−1', ox2: '−1', ch: 'δ−', ch2: '−' }
    ],
    oldBonds: [[1, 2], [3, 4]],
    newBonds: [[0, 2, 'i'], [0, 4, 'i'], [1, 3]],
    etransfer: [{ from: 0, to: 1, label: 'e⁻' }, { from: 0, to: 3, label: 'e⁻' }]
  },
  {
    key: 'cuoh2',
    title: '氢气还原氧化铜',
    en: 'Reduction of copper(II) oxide by hydrogen',
    type: '置换反应 · 氧化还原',
    typeEn: 'Single-displacement reaction · Redox reaction',
    equation: 'H₂ + CuO —△→ Cu + H₂O',
    essence: 'H₂ 中的 H—H 键断裂，H 原子失去电子；CuO 中 Cu²⁺ 得到电子被还原为 Cu 单质；O 与 H 结合成 H₂O。',
    graph: '置换反应（displacement）：H₂ 夺取 CuO 中的氧，黑色粉末变红色，试管口有小水珠；先通 H₂ 排尽空气再加热，防止爆炸。',
    redox: {
      oxidant: 'CuO（Cu²⁺ +2→0，得 2e⁻，被还原）',
      reductant: 'H₂（H 0→+1，失 2e⁻，被氧化）',
      oxProduct: 'H₂O',
      redProduct: 'Cu',
      transfer: '2e⁻（H₂ 失 2e⁻，Cu²⁺ 得 2e⁻）'
    },
    chargeNote: 'H₂ 是非极性共价键，电子对不偏移；CuO 中 Cu²⁺ 与 O²⁻ 以离子键结合；生成的 H₂O 中 O 吸引共用电子对 → O δ−、H δ+。',
    terms: [
      { zh: '置换反应', en: 'displacement reaction', note: '一种单质与一种化合物反应生成另一种单质和另一种化合物的反应。' },
      { zh: '还原反应', en: 'reduction reaction', note: '物质得到电子（化合价降低）的反应，CuO 失去氧被还原为 Cu。' },
      { zh: '氧化还原反应', en: 'redox reaction', note: '有电子转移（化合价升降）的反应，H₂ 是还原剂、CuO 是氧化剂。' }
    ],
    nodes: [
      { e: 'H', r: [-.78, -.1], p: [-.88, -.08], ox: '0', ox2: '+1', ch: '', ch2: 'δ+' },
      { e: 'H', r: [-.45, -.1], p: [-.42, -.08], ox: '0', ox2: '+1', ch: '', ch2: 'δ+' },
      { e: 'Cu', r: [.25, .12], p: [.45, .2], ox: '+2', ox2: '0', ch: '+2', ch2: '' },
      { e: 'O', r: [.62, -.05], p: [-.65, .22], ox: '−2', ox2: '−2', ch: '−2', ch2: 'δ−' }
    ],
    oldBonds: [[0, 1], [2, 3, 'i']],
    newBonds: [[3, 0], [3, 1]],
    etransfer: [{ from: 0, to: 2, label: 'e⁻' }, { from: 1, to: 2, label: 'e⁻' }]
  },
  {
    key: 'nah2o',
    title: '钠与水反应',
    en: 'Reaction of sodium with water',
    type: '置换反应 · 氧化还原',
    typeEn: 'Single-displacement reaction · Redox reaction',
    equation: '2Na + 2H₂O → 2NaOH + H₂↑',
    ionic: '2Na + 2H₂O = 2Na⁺ + 2OH⁻ + H₂↑',
    essence: 'Na 原子失去 1 个电子变成 Na⁺，H₂O 中部分 H 得到电子变成 H 原子并结合成 H₂；OH⁻ 与 Na⁺ 形成 NaOH。本质是 Na 置换水中的氢。',
    graph: '置换反应、放热反应：钠浮在水面、熔成小球、四处游动并发出嘶嘶声；滴入酚酞溶液变红（生成 OH⁻）。反应剧烈，须少量、规范操作。',
    redox: {
      oxidant: 'H₂O（H +1→0，得 e⁻，被还原）',
      reductant: 'Na（Na 0→+1，失 e⁻，被氧化）',
      oxProduct: 'NaOH（Na⁺）',
      redProduct: 'H₂',
      transfer: '2e⁻（每 2Na + 2H₂O：2 个 Na 各失 1e⁻，2 个 H⁺ 各得 1e⁻）'
    },
    chargeNote: 'H₂O 中 O δ−、H δ+；Na 失电子成为 Na⁺，水分子中部分 H⁺ 得电子成为中性 H 并结合成非极性 H—H 键；OH⁻ 与 Na⁺ 以离子键结合，O—H 仍为极性共价键（O δ−、H δ+）。',
    terms: [
      { zh: '置换反应', en: 'displacement reaction', note: '一种单质与一种化合物反应生成另一种单质和另一种化合物的反应。' },
      { zh: '氧化还原反应', en: 'redox reaction', note: '有电子转移（化合价升降）的反应；Na 被氧化、H₂O 中 H 被还原。' },
      { zh: '离子方程式', en: 'ionic equation', note: '用实际参加反应的离子符号表示反应的式子：2Na + 2H₂O = 2Na⁺ + 2OH⁻ + H₂↑。' }
    ],
    nodes: [
      { e: 'Na', r: [-.9, .18], p: [-.75, .15], ox: '0', ox2: '+1', ch: '', ch2: '+' },
      { e: 'Na', r: [-.9, -.15], p: [-.75, -.15], ox: '0', ox2: '+1', ch: '', ch2: '+' },
      { e: 'O', r: [-.3, .12], p: [-.45, .18], ox: '−2', ox2: '−2', ch: 'δ−', ch2: 'δ−' },
      { e: 'H', r: [-.5, -.08], p: [-.28, .3], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' },
      { e: 'H', r: [-.08, -.08], p: [.45, .15], ox: '+1', ox2: '0', ch: 'δ+', ch2: '' },
      { e: 'O', r: [.35, .12], p: [-.45, -.18], ox: '−2', ox2: '−2', ch: 'δ−', ch2: 'δ−' },
      { e: 'H', r: [.15, -.08], p: [-.28, -.3], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' },
      { e: 'H', r: [.57, -.08], p: [.65, .15], ox: '+1', ox2: '0', ch: 'δ+', ch2: '' }
    ],
    oldBonds: [[2, 3], [2, 4], [5, 6], [5, 7]],
    newBonds: [[0, 2, 'i'], [1, 5, 'i'], [2, 3], [5, 6], [4, 7]],
    etransfer: [{ from: 0, to: 4, label: 'e⁻' }, { from: 1, to: 7, label: 'e⁻' }]
  },
  {
    key: 'so2o2',
    title: '二氧化硫催化氧化',
    en: 'Catalytic oxidation of sulfur dioxide',
    type: '化合反应 · 氧化还原（可逆）',
    typeEn: 'Combination reaction · Reversible redox',
    equation: '2SO₂ + O₂ ⇌ 2SO₃',
    essence: 'SO₂ 中 S 原子失去电子被氧化，O₂ 中 O 原子得到电子被还原，生成 SO₃；反应可逆，是工业接触法制硫酸的关键一步。',
    graph: '可逆反应（reversible reaction）、放热：催化剂 V₂O₅ 加快反应速率但不改变平衡转化率；工业条件约 400–500 ℃、常压、V₂O₅ 催化。',
    redox: {
      oxidant: 'O₂（O 0→−2，得 4e⁻，被还原）',
      reductant: 'SO₂（S +4→+6，2 个 S 共失 4e⁻，被氧化）',
      oxProduct: 'SO₃（S 为 +6）',
      redProduct: 'SO₃（O 为 −2）',
      transfer: '4e⁻（每 2SO₂ + O₂：2 个 S 各失 2e⁻，2 个 O 各得 2e⁻）'
    },
    chargeNote: 'SO₂、SO₃ 中 S—O 键共用电子对偏向电负性更大的 O：O δ−、S δ+；O₂ 为非极性键（电子对不偏移）。',
    terms: [
      { zh: '可逆反应', en: 'reversible reaction', note: '同一条件下能向正、逆两个方向同时进行的反应，用 ⇌ 表示。' },
      { zh: '催化氧化', en: 'catalytic oxidation', note: '在催化剂作用下被氧气氧化的反应，如 SO₂ 在 V₂O₅ 催化下氧化为 SO₃。' },
      { zh: '氧化还原反应', en: 'redox reaction', note: '有电子转移（化合价升降）的反应；SO₂ 被氧化、O₂ 被还原。' }
    ],
    nodes: [
      { e: 'S', r: [-.8, .15], p: [-.68, .18], ox: '+4', ox2: '+6', ch: 'δ+', ch2: 'δ+' },
      { e: 'S', r: [.0, .15], p: [.12, .18], ox: '+4', ox2: '+6', ch: 'δ+', ch2: 'δ+' },
      { e: 'O', r: [-1.02, 0], p: [-.9, 0], ox: '−2', ox2: '−2', ch: 'δ−', ch2: 'δ−' },
      { e: 'O', r: [-.56, 0], p: [-.44, 0], ox: '−2', ox2: '−2', ch: 'δ−', ch2: 'δ−' },
      { e: 'O', r: [-.26, 0], p: [-.12, 0], ox: '−2', ox2: '−2', ch: 'δ−', ch2: 'δ−' },
      { e: 'O', r: [.2, 0], p: [.34, 0], ox: '−2', ox2: '−2', ch: 'δ−', ch2: 'δ−' },
      { e: 'O', r: [.55, .15], p: [-.64, -.2], ox: '0', ox2: '−2', ch: '', ch2: 'δ−' },
      { e: 'O', r: [.82, .15], p: [.1, -.2], ox: '0', ox2: '−2', ch: '', ch2: 'δ−' }
    ],
    oldBonds: [[0, 2], [0, 3], [1, 4], [1, 5], [6, 7]],
    newBonds: [[0, 2], [0, 3], [0, 6], [1, 4], [1, 5], [1, 7]],
    etransfer: [{ from: 0, to: 6, label: '2e⁻' }, { from: 1, to: 7, label: '2e⁻' }]
  },
  {
    key: 'cl2naoh',
    title: '氯气与氢氧化钠溶液反应',
    en: 'Reaction of chlorine with sodium hydroxide solution',
    type: '歧化反应 · 氧化还原',
    typeEn: 'Disproportionation reaction · Redox reaction',
    equation: 'Cl₂ + 2NaOH → NaCl + NaClO + H₂O',
    ionic: 'Cl₂ + 2OH⁻ = Cl⁻ + ClO⁻ + H₂O',
    essence: 'Cl₂ 中一个 Cl 原子失去电子被氧化为 +1（ClO⁻），另一个 Cl 原子得到电子被还原为 −1（Cl⁻）；这是 Cl₂ 的歧化反应，也是漂白液有效成分 NaClO 的来源。',
    graph: '歧化反应（disproportionation）：冷、稀 NaOH 溶液吸收 Cl₂ 制漂白液（NaClO 为有效成分）；Cl₂ 与石灰乳反应制漂白粉。',
    redox: {
      oxidant: 'Cl₂（Cl 0→−1，得 e⁻，被还原）',
      reductant: 'Cl₂（Cl 0→+1，失 e⁻，被氧化）',
      oxProduct: 'NaClO（Cl 为 +1）',
      redProduct: 'NaCl（Cl 为 −1）',
      transfer: 'e⁻（每 1 个 Cl₂ 与 2NaOH：1 个 Cl 失 1e⁻ 升为 +1，1 个 Cl 得 1e⁻ 降为 −1）'
    },
    chargeNote: 'Cl₂ 为非极性键；NaOH 中 Na⁺ 与 OH⁻ 以离子键结合（O δ−、H δ+）。反应后 NaCl 为 Na⁺ 与 Cl⁻（整数电荷，橙色虚线离子键）；NaClO 中 Cl—O 键共用电子对偏向 O → O δ−、Cl δ+；H₂O 中 O δ−、H δ+。',
    terms: [
      { zh: '歧化反应', en: 'disproportionation reaction', note: '同一种元素在反应中同时升高和降低化合价的氧化还原反应。' },
      { zh: '次氯酸钠', en: 'sodium hypochlorite', note: 'NaClO，漂白液的有效成分，具有强氧化性，可漂白、消毒。' },
      { zh: '离子方程式', en: 'ionic equation', note: 'Cl₂ + 2OH⁻ = Cl⁻ + ClO⁻ + H₂O。' }
    ],
    nodes: [
      { e: 'Cl', r: [-.88, .12], p: [-.5, .15], ox: '0', ox2: '−1', ch: '', ch2: '−' },
      { e: 'Cl', r: [-.6, .12], p: [.28, .15], ox: '0', ox2: '+1', ch: '', ch2: 'δ+' },
      { e: 'Na', r: [-.25, -.05], p: [-.75, .15], ox: '+1', ox2: '+1', ch: '+', ch2: '+' },
      { e: 'O', r: [.0, .12], p: [.8, .02], ox: '−2', ox2: '−2', ch: 'δ−', ch2: 'δ−' },
      { e: 'H', r: [.15, -.12], p: [.72, .22], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' },
      { e: 'Na', r: [.35, -.1], p: [.0, .15], ox: '+1', ox2: '+1', ch: '+', ch2: '+' },
      { e: 'O', r: [.58, .12], p: [.52, .15], ox: '−2', ox2: '−2', ch: 'δ−', ch2: 'δ−' },
      { e: 'H', r: [.72, -.12], p: [.88, .22], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' }
    ],
    oldBonds: [[0, 1], [2, 3, 'i'], [3, 4], [5, 6, 'i'], [6, 7]],
    newBonds: [[2, 0, 'i'], [5, 1, 'i'], [1, 6], [3, 4], [3, 7]],
    etransfer: [{ from: 1, to: 0, label: 'e⁻' }]
  },
  {
    key: 'h2cl2',
    title: '氢气在氯气中燃烧',
    en: 'Combustion of hydrogen in chlorine',
    type: '化合反应 · 氧化还原',
    typeEn: 'Combination reaction · Redox reaction',
    equation: 'H₂ + Cl₂ —点燃→ 2HCl',
    essence: 'H—H 键与 Cl—Cl 键断裂，H 与 Cl 形成极性共价键 H—Cl；H 失电子被氧化、Cl 得电子被还原，燃烧不一定需要氧气参与。',
    graph: '苍白色火焰，瓶口出现白雾（HCl 遇空气中水蒸气形成盐酸小液滴）；H₂ 必须先验纯，Cl₂ 有毒需在通风处进行。',
    redox: {
      oxidant: 'Cl₂（Cl 0→−1，得 2e⁻，被还原）',
      reductant: 'H₂（H 0→+1，失 2e⁻，被氧化）',
      oxProduct: 'HCl（H 为 +1）',
      redProduct: 'HCl（Cl 为 −1）',
      transfer: '2e⁻（H₂ 失 2e⁻，Cl₂ 得 2e⁻）'
    },
    chargeNote: 'H₂、Cl₂ 均为非极性共价键（电子对不偏移）；生成 HCl 后 Cl 电负性大于 H，共用电子对偏向 Cl：Cl δ−、H δ+，H—Cl 为极性共价键，HCl 为极性分子。',
    terms: [
      { zh: '化合反应', en: 'combination reaction', note: '由两种或两种以上物质生成一种新物质的反应。' },
      { zh: '极性共价键', en: 'polar covalent bond', note: '不同种非金属原子间共用电子对偏向电负性较大原子的共价键。' },
      { zh: '氧化还原反应', en: 'redox reaction', note: '有电子转移（化合价升降）的反应；H₂ 被氧化、Cl₂ 被还原。' }
    ],
    nodes: [
      { e: 'H', r: [-.72, -.12], p: [-.62, .12], ox: '0', ox2: '+1', ch: '', ch2: 'δ+' },
      { e: 'H', r: [-.72, .12], p: [.38, -.12], ox: '0', ox2: '+1', ch: '', ch2: 'δ+' },
      { e: 'Cl', r: [.25, -.12], p: [-.32, .12], ox: '0', ox2: '−1', ch: '', ch2: 'δ−' },
      { e: 'Cl', r: [.25, .12], p: [.66, -.12], ox: '0', ox2: '−1', ch: '', ch2: 'δ−' }
    ],
    oldBonds: [[0, 1], [2, 3]],
    newBonds: [[0, 2], [1, 3]],
    etransfer: [{ from: 0, to: 2, label: 'e⁻' }, { from: 1, to: 3, label: 'e⁻' }]
  },
  {
    key: 'carbon',
    title: '碳在氧气中充分燃烧',
    en: 'Complete combustion of carbon in oxygen',
    type: '化合反应 · 氧化还原',
    typeEn: 'Combination reaction · Redox reaction',
    equation: 'C + O₂ —点燃→ CO₂',
    essence: 'C 原子失去 4 个电子、O 原子各得到 2 个电子，形成两条 C=O 极性共价键，生成直线形 CO₂ 分子。',
    graph: '化合反应、放热反应：C 充分燃烧生成 CO₂，氧气不足时生成 CO（2C + O₂ —点燃→ 2CO）；CO₂ 能使澄清石灰水变浑浊。',
    redox: {
      oxidant: 'O₂（O 0→−2，得 4e⁻，被还原）',
      reductant: 'C（C 0→+4，失 4e⁻，被氧化）',
      oxProduct: 'CO₂（C 为 +4）',
      redProduct: 'CO₂（O 为 −2）',
      transfer: '4e⁻（C 失 4e⁻，2 个 O 各得 2e⁻）'
    },
    chargeNote: '反应前 C、O₂ 均为非极性共价键，电子对不偏移；生成 CO₂ 后 O 电负性大于 C，两条 C=O 键的共用电子对都偏向 O：O δ−、C δ+；分子对称，整体为非极性分子。',
    terms: [
      { zh: '化合反应', en: 'combination reaction', note: '由两种或两种以上物质生成一种新物质的反应。' },
      { zh: '完全燃烧', en: 'complete combustion', note: '可燃物中的碳元素完全转化为 CO₂ 的燃烧；氧气不足时生成 CO。' },
      { zh: '氧化还原反应', en: 'redox reaction', note: '有电子转移（化合价升降）的反应；C 被氧化、O₂ 被还原。' }
    ],
    nodes: [
      { e: 'C', r: [-.55, .05], p: [0, .14], ox: '0', ox2: '+4', ch: '', ch2: 'δ+' },
      { e: 'O', r: [.25, .15], p: [-.64, -.1], ox: '0', ox2: '−2', ch: '', ch2: 'δ−' },
      { e: 'O', r: [.62, .15], p: [.64, -.1], ox: '0', ox2: '−2', ch: '', ch2: 'δ−' }
    ],
    oldBonds: [[1, 2]],
    newBonds: [[0, 1], [0, 2]],
    etransfer: [{ from: 0, to: 1, label: '2e⁻' }, { from: 0, to: 2, label: '2e⁻' }]
  },
  {
    key: 'altherm',
    title: '铝热反应（铝与氧化铁）',
    en: 'Thermite reaction of aluminium with iron(III) oxide',
    type: '置换反应 · 氧化还原（铝热反应）',
    typeEn: 'Single-displacement reaction · Redox (thermite)',
    equation: '2Al + Fe₂O₃ —高温→ Al₂O₃ + 2Fe',
    essence: 'Al 失电子被氧化成 Al₂O₃，Fe³⁺ 得电子被还原为 Fe 单质；铝的还原性强于铁，反应放出大量热，可用于焊接钢轨。',
    graph: '铝热反应（thermite reaction）：放热反应，引燃剂为镁条与 KClO₃；产物为熔融的铁，可用于焊接铁轨。',
    redox: {
      oxidant: 'Fe₂O₃（Fe +3→0，2 个 Fe 共得 6e⁻，被还原）',
      reductant: 'Al（Al 0→+3，2 个 Al 共失 6e⁻，被氧化）',
      oxProduct: 'Al₂O₃（Al 为 +3）',
      redProduct: 'Fe（0 价）',
      transfer: '6e⁻（每 2Al + Fe₂O₃：2 个 Al 各失 3e⁻，2 个 Fe 各得 3e⁻）'
    },
    chargeNote: 'Fe₂O₃、Al₂O₃ 均为离子化合物：金属阳离子与 O²⁻ 以离子键结合（整数电荷，橙色虚线）；单质 Al、Fe 为金属键，无 δ 偏移；反应中电子由 Al 完全转移给 Fe³⁺。',
    terms: [
      { zh: '铝热反应', en: 'thermite reaction', note: '铝粉与金属氧化物（如 Fe₂O₃）在高温下反应，生成 Al₂O₃ 和金属单质并放出大量热。' },
      { zh: '置换反应', en: 'displacement reaction', note: '一种单质与一种化合物反应生成另一种单质和另一种化合物的反应。' },
      { zh: '氧化还原反应', en: 'redox reaction', note: '有电子转移（化合价升降）的反应；Al 被氧化、Fe³⁺ 被还原。' }
    ],
    nodes: [
      { e: 'Al', r: [-.88, .12], p: [-.66, .2], ox: '0', ox2: '+3', ch: '', ch2: '' },
      { e: 'Al', r: [-.68, -.15], p: [-.66, -.2], ox: '0', ox2: '+3', ch: '', ch2: '' },
      { e: 'Fe', r: [-.2, .18], p: [.35, .18], ox: '+3', ox2: '0', ch: '', ch2: '' },
      { e: 'Fe', r: [.12, .18], p: [.7, .15], ox: '+3', ox2: '0', ch: '', ch2: '' },
      { e: 'O', r: [-.42, -.05], p: [-.4, .26], ox: '−2', ox2: '−2', ch: '', ch2: '' },
      { e: 'O', r: [-.05, -.08], p: [-.4, -.26], ox: '−2', ox2: '−2', ch: '', ch2: '' },
      { e: 'O', r: [.3, -.05], p: [-.36, 0], ox: '−2', ox2: '−2', ch: '', ch2: '' }
    ],
    oldBonds: [[2, 4, 'i'], [2, 5, 'i'], [3, 5, 'i'], [3, 6, 'i']],
    newBonds: [[0, 4, 'i'], [0, 6, 'i'], [1, 6, 'i'], [1, 5, 'i']],
    etransfer: [{ from: 0, to: 2, label: '3e⁻' }, { from: 1, to: 3, label: '3e⁻' }]
  },
  {
    key: 'neutral',
    title: '盐酸与氢氧化钠中和反应',
    en: 'Neutralization of hydrochloric acid with sodium hydroxide',
    type: '中和反应 · 复分解反应',
    typeEn: 'Neutralization · Double-displacement reaction',
    equation: 'HCl + NaOH → NaCl + H₂O',
    ionic: 'H⁺ + OH⁻ = H₂O',
    essence: 'H⁺ 与 OH⁻ 结合生成 H₂O，Na⁺ 与 Cl⁻ 留在溶液中；反应前后原子种类、数目不变，各元素化合价均不变。',
    graph: '放热反应，pH 由酸性/碱性趋近 7。属于酸与碱的复分解反应，离子本质为 H⁺ + OH⁻ → H₂O。',
    nonRedox: '非氧化还原反应：H、Cl、Na、O 的化合价在反应前后均未变化，没有电子得失，只发生离子重新组合（H⁺ + OH⁻ → H₂O）。',
    chargeNote: 'HCl 中共用电子对偏向 Cl → H δ+、Cl δ−；NaOH 中 Na⁺ 与 OH⁻ 以离子键结合（O δ−、H δ+）；反应后 NaCl 为 Na⁺ 与 Cl⁻（整数电荷，电子完全转移），H₂O 中 O δ−、H δ+（极性共价键）。',
    terms: [
      { zh: '中和反应', en: 'neutralization reaction', note: '酸与碱反应生成盐和水的反应。' },
      { zh: '复分解反应', en: 'double-displacement reaction', note: '两种化合物互相交换成分，生成另外两种化合物的反应。' },
      { zh: '离子方程式', en: 'ionic equation', note: '用实际参加反应的离子符号表示反应的式子。' }
    ],
    nodes: [
      { e: 'H', r: [-.82, -.2], p: [-.5, -.2], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' },
      { e: 'Cl', r: [-.55, .12], p: [.82, .12], ox: '−1', ox2: '−1', ch: 'δ−', ch2: '−' },
      { e: 'Na', r: [.55, .12], p: [.55, .12], ox: '+1', ox2: '+1', ch: '+', ch2: '+' },
      { e: 'O', r: [.82, -.2], p: [-.18, .12], ox: '−2', ox2: '−2', ch: 'δ−', ch2: 'δ−' },
      { e: 'H', r: [.98, .18], p: [.18, -.2], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' }
    ],
    oldBonds: [[0, 1], [2, 3]],
    newBonds: [[3, 0], [3, 4], [2, 1, 'i']],
    etransfer: []
  },
  {
    key: 'ch4cl2',
    title: '甲烷与氯气取代反应',
    en: 'Substitution of methane with chlorine',
    type: '取代反应 · 氧化还原',
    typeEn: 'Substitution reaction · Redox reaction',
    equation: 'CH₄ + Cl₂ —光照→ CH₃Cl + HCl',
    essence: 'C—H 键与 Cl—Cl 键断裂，形成 C—Cl 键和 H—Cl 键；甲烷中的一个 H 被 Cl 取代。形式上 C −4→−2（失 2e⁻，被氧化），2 个 Cl 0→−1（各得 1e⁻，被还原）。',
    graph: '有机取代（substitution）：光照提供反应条件，反应可继续生成 CH₂Cl₂、CHCl₃、CCl₄ 与 HCl；产物为混合物。',
    redox: {
      oxidant: 'Cl₂（Cl 0→−1，得 2e⁻，被还原）',
      reductant: 'CH₄（C −4→−2，失 2e⁻，被氧化）',
      oxProduct: 'CH₃Cl（C 为 −2）',
      redProduct: 'CH₃Cl 与 HCl 中的 Cl（−1）',
      transfer: '2e⁻（每 1 个 CH₄ 与 1 个 Cl₂：C 失 2e⁻，2 个 Cl 各得 1e⁻）'
    },
    chargeNote: 'CH₄ 中 C 电负性略大于 H → C δ−、H δ+；Cl₂ 为非极性键。取代后 C—Cl 键共用电子对强烈偏向 Cl → C δ+、Cl δ−；HCl 中 H δ+、Cl δ−。',
    terms: [
      { zh: '取代反应', en: 'substitution reaction', note: '有机物中的原子或原子团被其他原子或原子团替代的反应。' },
      { zh: '结构式', en: 'structural formula', note: '用短线表示共价键、写出原子连接方式的式子。' },
      { zh: '氧化还原反应', en: 'redox reaction', note: '有电子转移（化合价升降）的反应；本反应中 C 被氧化、Cl₂ 被还原。' }
    ],
    nodes: [
      { e: 'C', r: [-.55, .1], p: [-.4, .1], ox: '−4', ox2: '−2', ch: 'δ−', ch2: 'δ+' },
      { e: 'H', r: [-.8, -.2], p: [-.65, -.15], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' },
      { e: 'H', r: [-.5, -.35], p: [-.35, -.3], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' },
      { e: 'H', r: [-.3, .05], p: [-.15, .15], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' },
      { e: 'H', r: [-.65, .35], p: [-.65, .45], ox: '+1', ox2: '+1', ch: 'δ+', ch2: 'δ+' },
      { e: 'Cl', r: [.15, .1], p: [.05, .1], ox: '0', ox2: '−1', ch: '', ch2: 'δ−' },
      { e: 'Cl', r: [.4, .1], p: [.6, .2], ox: '0', ox2: '−1', ch: '', ch2: 'δ−' }
    ],
    oldBonds: [[0, 1], [0, 2], [0, 3], [0, 4], [5, 6]],
    newBonds: [[0, 1], [0, 2], [0, 3], [0, 5], [4, 6]],
    etransfer: [{ from: 0, to: 5, label: 'e⁻' }, { from: 0, to: 6, label: 'e⁻' }]
  },
  {
    key: 'enzyme',
    title: '酶催化分解底物',
    en: 'Enzyme-catalyzed breakdown of substrate',
    type: '酶促反应',
    typeEn: 'Enzyme-catalyzed reaction',
    equation: '底物 —酶→ 产物',
    essence: '酶通过活性中心结合底物，降低活化能；反应前后酶的结构和质量不变，底物转化为产物。',
    graph: '活化能（activation energy）曲线：有酶时反应能垒更低；酶不改变化学平衡，只缩短达到平衡的时间。',
    generic: true,
    nonRedox: '非氧化还原反应（示意）：不涉及电子转移与化合价变化，重点是酶—底物特异性结合与活化能降低。',
    chargeNote: '活性中心与底物之间依靠氢键、静电作用等非共价相互作用（局部电荷互补）结合，不形成共用电子对的偏移。',
    terms: [
      { zh: '酶促反应', en: 'enzyme-catalyzed reaction', note: '由酶催化完成的化学反应。' },
      { zh: '活化能', en: 'activation energy', note: '反应物分子变为活跃状态所需的最低能量。' },
      { zh: '专一性', en: 'specificity', note: '一种酶通常只催化一种或一类底物。' }
    ]
  }
];