// P-209 v2.1.4 正式回写 v34 · 一等补丁链（非生成物手改）
// 裁定：D2 结构卡分层路由（CP-SW-09 收窄；11 张撤销跨题复合降级板块清单）
//      D3 联动卡并入（0343/0344/0465/0001/0007/0825→0367、YW-15 派生复核、0276↔0286/0307）
//      D5 P206-EXAM-0276 路线②（改名/表格信号+steps[0] 并入 0286/重定向别名/0307 主从/SX-B01→SX-B02 上游待回写）
// 运行位置：正式 v19 build.mjs 的 audit-patch 之后、6.7 反向索引之前。
// 设计纪律：
//  1) 只在内存对象上改，所有 before/after 进 changes[]，由 build.mjs 落 data/changes.json；
//  2) 降级卡整体移入 library.plateChecklists，questionIds 清空（不伪造复合指针），原题号留 sourceQuestionIds；
//  3) 无现成卡可挂的名称路由只登记 candidateGaps，不写假 targetId；
//  4) 不修改 content/ 上游；仅正式回写 v19 判断逻辑库。

export const V34_META = {
  candidate: '正式回写-v34',
  version: 'v2.1.4',
  basedOn: 'v2.1.3（audit-patch 996 edits；原生 verify 36 项）',
  rulings: [
    'D2 结构卡分层路由：CP-SW-09 保留并收窄为 SW-19(2)→(3) 真链；CP-SW-01/02/04/06/11/12/14、CP-YW-01/02/03/05 共 11 张撤销跨题复合，降级为板块考点清单/单点入口',
    'D3 联动卡并入 v34：0343/0344 合力句、0465 受迫振动名路由、0001/0007 悬空名路由、0825 WL-C-0032→0367、GK2026-YW-15.compositeIds 派生复核、0276↔0286/0307 联动',
    'D5 P206-EXAM-0276 路线②：改名「函数概念·对应关系判定」，表格判定信号与 steps[0] 并入 0286，0276 保留别名重定向；0307 为取整术语主卡；跨板 SX-B01→SX-B02、sourceRef SX-GN-049 登记上游待回写'
  ],
  createdAt: new Date().toISOString(),
  scope: 'v2.1.4 正式回写 v19 判断逻辑库（含 signalCards 独立第 5 层）；v2-split 与互通随之同步；上游 content 仅登记待回写；不部署不打包。'
};

const D2_DOWNGRADE_IDS = [
  'CP-SW-01', 'CP-SW-02', 'CP-SW-04', 'CP-SW-06', 'CP-SW-11', 'CP-SW-12', 'CP-SW-14',
  'CP-YW-01', 'CP-YW-02', 'CP-YW-03', 'CP-YW-05'
];

// 每张降级卡的板块清单口径（来自 v33 pending fixRoute；路线②降级）
const D2_CONFIG = {
  'CP-SW-01': {
    plate: '光合作用与生物固碳（板块考点清单）', plateCardId: null,
    route: 'v33 fixRoute 推荐②：撤销跨题复合，降级为「光合作用与生物固碳」考点清单；GK2026-SW-04 各选项按并列单点处理（A 项暗反应受阻→ATP/NADPH 积累→反馈抑制光反应仅为同题选项内链，不构成跨题复合）。',
    hints: [{ knowledgeId: 'P206-EXAM-0257', label: '光反应阶段（v33 建议挂接，候选未做选项级核验）' }, { knowledgeId: 'P206-EXAM-0262', label: '暗反应阶段（v33 建议挂接，候选未做选项级核验）' }],
    gapNote: '选项级单点卡/小问级 id 缺失；本次修订不补造，是否拆单点或挂 0257/0262 由内容 owner 与 P-203/P-206 定。'
  },
  'CP-SW-02': {
    plate: '免疫细胞分化与功能（板块考点清单）', plateCardId: null,
    route: 'v33 fixRoute 推荐②：降级为「免疫细胞分化与功能」考点清单；GK2026-SW-06 各选项并列（细胞分化/内环境/胞吞溶酶体/全能性/抗体）。',
    hints: [{ knowledgeId: 'P206-EXAM-0053', label: 'v33 建议' }, { knowledgeId: 'P206-EXAM-0151', label: 'v33 建议' }, { knowledgeId: 'P206-EXAM-0079', label: 'v33 建议' }, { knowledgeId: 'P206-EXAM-0040', label: 'v33 建议' }, { knowledgeId: 'P206-EXAM-0043', label: '细胞全能性（v33 建议）' }, { knowledgeId: 'P206-EXAM-0162', label: '抗体（v33 建议）' }],
    gapNote: '选项级单点卡缺失；0053/0151/0079/0040/0043/0162 仅为 v33 建议候选，未做选项级挂载核验。'
  },
  'CP-SW-04': {
    plate: '群落演替与光合特性图表（板块考点清单）', plateCardId: null,
    route: 'v33 fixRoute 推荐②：降级为「群落演替与光合特性图表」考点清单；GK2026-SW-10 读图推断各选项并列（D 项林下弱光→净光合下降→生物量减少仅为选项内推断链）。',
    hints: [{ knowledgeId: 'P206-EXAM-0213', label: '群落演替（v33 建议）' }],
    gapNote: '选项级单点卡缺失；0213 仅为 v33 建议，未做选项级核验。'
  },
  'CP-SW-06': {
    plate: '神经调节与脑机接口（板块考点清单）', plateCardId: null,
    route: 'v33 fixRoute 推荐②：降级为「神经调节与脑机接口」考点清单；GK2026-SW-16 各选项并列（电信号采集/特异性信号解析/隐私/言语区/胶质细胞）。',
    hints: [],
    gapNote: '言语区、胶质细胞等库内无同名知识卡；本次修订不补造，仅登记缺口。'
  },
  'CP-SW-11': {
    plate: '碱基编辑器与遗传病治疗（板块考点清单）', plateCardId: null,
    route: 'v33 fixRoute 推荐②：降级为「碱基编辑器与遗传病治疗」考点清单；GK2026-SW-22 各小问并列（编辑目标/效率比较/序列推导/启动子/造血干细胞/镰状突变）。',
    hints: [],
    gapNote: '启动子、造血干细胞、镰状突变等库内无同名卡；本次修订不补造。'
  },
  'CP-SW-12': {
    plate: '免疫治疗（工程菌/新抗原/免疫监视）（板块考点清单）', plateCardId: null,
    route: 'v33 fixRoute 推荐②：降级为「免疫治疗（工程菌/新抗原/免疫监视）」考点清单；GK2026-SW-12 各选项并列（工程菌免疫清除/免疫监视/抗原呈递）。',
    hints: [{ knowledgeId: 'P206-EXAM-0164', label: '抗原呈递细胞（v33 建议）' }],
    gapNote: '选项级单点卡缺失；0164 仅为 v33 建议，未做选项级核验。'
  },
  'CP-SW-14': {
    plate: '种间关系·密度制约·生态位·保护（板块考点清单）', plateCardId: null,
    route: 'v33 fixRoute 推荐②：降级为「种间关系·密度制约·生态位·保护」考点清单；GK2026-SW-20 的 (2)(3) 为共享材料的并列推断（同材料双结论，非前后作答依赖），不构成因果复合。',
    hints: [{ knowledgeId: 'P206-EXAM-0197', label: '密度制约（v33 建议）' }, { knowledgeId: 'P206-EXAM-0218', label: '生态位（v33 建议）' }],
    gapNote: '小问级 id 与单点卡缺失；0197/0218 仅为 v33 建议，未做小问级挂载核验。'
  },
  'CP-YW-01': {
    plate: 'QT-YW-INFO 信息类阅读板块考点清单', plateCardId: 'QT-YW-INFO',
    route: 'v33 fixRoute 路线②（D2 采用）：撤销跨题 C 卡，降级为 QT-YW-INFO 信息类阅读板块考点清单；GK2026-YW-01—05 按筛选整合/推断/概括/情境任务各为单点。',
    hints: [],
    gapNote: 'q1—q5 题级单点化与小问/题型卡挂载由语文 owner 与 P-203/P-206 流程定；本次修订不补造。'
  },
  'CP-YW-02': {
    plate: 'QT-YW-LIT 小说阅读板块考点清单', plateCardId: 'QT-YW-LIT',
    route: 'v33 fixRoute 路线②（D2 采用）：撤销跨题 C 卡，降级为 QT-YW-LIT 小说阅读板块考点清单；GK2026-YW-06—09 各为单点（手法识别与补写迁移仅为弱链，q9 评分口径未要求手法，不成立跨题复合）。',
    hints: [],
    gapNote: 'q6—q9 题级单点化由语文 owner 定；本次修订不补造。'
  },
  'CP-YW-03': {
    plate: 'QT-YW-CLASSICAL 文言文板块考点清单', plateCardId: 'QT-YW-CLASSICAL',
    route: 'v33 fixRoute 路线②（D2 采用）：撤销跨题 C 卡，降级为 QT-YW-CLASSICAL 文言文板块考点清单；GK2026-YW-10—14 各为单点（翻译落实与论证调用为弱链，q14 另有击鼓聚民主论据）。',
    hints: [],
    gapNote: 'q10—q14 题级单点化由语文 owner 定；本次修订不补造。'
  },
  'CP-YW-05': {
    plate: 'QT-YW-LANGUAGE 语言文字运用板块考点清单', plateCardId: 'QT-YW-LANGUAGE',
    route: 'v33 fixRoute 降级路线①（D2 明确按此处理）：撤销跨题 C 卡，改为 QT-YW-LANGUAGE 语言文字运用板块考点清单；GK2026-YW-18 错别字、19 语句衔接排序、20 病句修改、21 词语语境义释义与造句各为单点（四题仅共享语段，彼此无输入输出）。',
    hints: [],
    gapNote: 'q18—q21 题级单点化（q20 病句诊断链/q21 义项归纳链若要保留单题内部复合，需语文 owner 另开候选）；本次修订不补造。'
  }
};

function pathTokens(p) {
  const tokens = [];
  for (const seg of p.split('.')) {
    const m = seg.match(/^([^[\]]*)((?:\[\d+\])*)$/);
    if (m[1]) tokens.push(m[1]);
    for (const idx of m[2].matchAll(/\[(\d+)\]/g)) tokens.push(Number(idx[1]));
  }
  return tokens;
}
function getPath(obj, p) {
  return pathTokens(p).reduce((o, k) => (o == null ? o : o[k]), obj);
}
function setPath(obj, p, v) {
  const ks = pathTokens(p);
  const last = ks.pop();
  const parent = ks.reduce((o, k) => o[k], obj);
  parent[last] = v;
}

function makeApi(changes, cardId, ruling) {
  function leaf(card, path, next, note = '', op = 'set') {
    const before = getPath(card, path);
    setPath(card, path, next);
    changes.push({ cardId, ruling, op, path, before: before === undefined ? null : before, after: next, note });
  }
  function replace(card, path, from, to, note = '') {
    const before = getPath(card, path);
    if (typeof before !== 'string' || !before.includes(from)) {
      throw new Error(`v34 文本替换未命中 ${cardId} ${path}：${String(from).slice(0, 60)}`);
    }
    leaf(card, path, before.split(from).join(to), note);
  }
  function pushArr(card, path, item, note = '') {
    const arr = getPath(card, path);
    const before = arr.slice();
    arr.push(item);
    changes.push({ cardId, ruling, op: 'push', path, index: arr.length - 1, before, after: arr.slice(), note });
  }
  function insertArr(card, path, index, item, note = '') {
    const arr = getPath(card, path);
    const before = arr.slice();
    arr.splice(index, 0, item);
    changes.push({ cardId, ruling, op: 'insert', path, index, before, after: arr.slice(), note });
  }
  function addField(card, path, value, note = '') {
    const before = getPath(card, path);
    setPath(card, path, value);
    changes.push({ cardId, ruling, op: 'addField', path, before: before === undefined ? null : before, after: value, note });
  }
  return { leaf, replace, pushArr, insertArr, addField };
}

export function applyV34Candidate(ctx) {
  const { knowledgeCards, compositeCards, questionCards } = ctx;
  const changes = [];
  const relations = [];
  const gaps = [];
  const dispositions = [];
  const kMap = new Map(knowledgeCards.map((c) => [c.id, c]));
  const qMap = new Map(questionCards.map((q) => [q.id, q]));

  const rel = (r) => {
    if (r.targetId && !kMap.has(r.targetId) && !compositeCards.some((c) => c.id === r.targetId) && !qMap.has(r.targetId) && r.status === 'resolved') {
      throw new Error('v34 resolved 路由目标不存在：' + r.from + ' -> ' + r.targetId);
    }
    relations.push(r);
  };
  const gap = (g) => { gaps.push(g); };

  // ============ D2-A：11 张撤销跨题复合 → 板块考点清单 ============
  const plateChecklists = [];
  for (const id of D2_DOWNGRADE_IDS) {
    const idx = compositeCards.findIndex((c) => c.id === id);
    if (idx < 0) throw new Error('D2 降级找不到复合卡：' + id);
    const card = compositeCards[idx];
    const beforeClone = structuredClone(card);
    const sourceQuestionIds = card.questionIds.slice();
    const cfg = D2_CONFIG[id];
    const parallelPoints = sourceQuestionIds.map((qid) => {
      const q = qMap.get(qid);
      return {
        questionId: qid,
        n: q ? q.n : null,
        short: q ? q.short : null,
        role: '整题级考点入口（D2 撤销跨题复合后保留为板块清单条目；无选项/小问级 id，不伪造小问挂接）',
        linkedKnowledgeId: null,
        status: 'whole-question-entry'
      };
    });
    const knowledgeHints = (cfg.hints || []).map((h) => ({ ...h, exists: kMap.has(h.knowledgeId) }));

    card.disposition = 'downgraded-plate-checklist';
    card.d2Ruling = {
      ruling: 'D2',
      date: '2027-01-02',
      action: 'revoke-cross-question-composite-downgrade-to-plate-checklist',
      route: cfg.route,
      source: '用户裁定 D2（v2.1.4 正式回写）'
    };
    card.plateChecklist = {
      plateName: cfg.plate,
      plateCardId: cfg.plateCardId || null,
      sourceQuestionIds,
      entries: (card.components || []).slice(),
      parallelPoints,
      knowledgeHints,
      gaps: [{ gapId: 'GAP-D2-' + id, kind: 'single-point-card-or-subquestion-id', note: cfg.gapNote }]
    };
    card.sourceQuestionIds = sourceQuestionIds;
    // 关键：清单不是复合卡，清空复合题号指针；原题号仅保存在 sourceQuestionIds / plateChecklist
    card.questionIds = [];
    card.physicsRefs = [];

    changes.push({
      cardId: id, ruling: 'D2', op: 'move',
      from: 'compositeCards', to: 'plateChecklists',
      before: beforeClone, after: structuredClone(card),
      note: cfg.route
    });
    plateChecklists.push(card);
    compositeCards.splice(idx, 1);
    dispositions.push({
      cardId: id, subject: card.subject, name: beforeClone.name,
      action: 'downgrade-to-plate-checklist', plate: cfg.plate,
      sourceQuestionIds,
      existingKnowledgeHints: knowledgeHints.filter((h) => h.exists).map((h) => h.knowledgeId),
      missingKnowledgeHints: knowledgeHints.filter((h) => !h.exists).map((h) => h.knowledgeId)
    });
    gap({
      gapId: 'GAP-D2-' + id, ruling: 'D2', cardId: id,
      kind: 'downgraded-plate-single-points', questionIds: sourceQuestionIds,
      status: 'open-mainline', note: cfg.gapNote
    });
  }

  // ============ D2-B：CP-SW-09 收窄为 SW-19(2)→(3) 真链（保留复合卡） ============
  {
    const id = 'CP-SW-09';
    const card = compositeCards.find((c) => c.id === id);
    if (!card) throw new Error('D2 收窄找不到 ' + id);
    const beforeClone = structuredClone(card);
    const a = makeApi(changes, id, 'D2');
    const NEW_NAME = '体细胞杂交交集法基因定位';
    const NEW_COMPONENTS = [
      '体细胞杂交：人—鼠细胞融合获得含人染色体的融合细胞（实验一）',
      '电泳条带与融合细胞人染色体表：阳性克隆 A/C/F 共有、阴性克隆 B/D/E 共有缺',
      '交集法定位：A/C/F 均含人 2 号染色体、B/D/E 均不含 → L 基因定位于人 2 号染色体（SW-19(2)→(3)）'
    ];
    const NEW_HOW = '仅 SW-19(2)→(3) 构成真实答案传递：(2) 由电泳条带确定含 L 基因的阳性融合细胞为 A、C、F；(3) 结合图 2 融合细胞人染色体表，取「阳性组共有、阴性组共有缺」的交集，推出 L 基因位于人 2 号染色体。其余小问不消费该定位结论：(1) PEG 诱导剂为并列单点；(4) 实验二荧光原位杂交双信号（姐妹染色单体）为独立图 3 情境；(5) 甲基化表观遗传为并列单点（可挂 P206-EXAM-0111），均不进入本复合接口。';
    const NEW_IF = 'SW-19(2) 阳性细胞集合 {A,C,F}（电泳 L 基因条带）→ SW-19(3) 与融合细胞人染色体表取交集 → 人 2 号染色体（L 基因定位结论）。仅 (2)→(3) 有输入输出传递；(1)(4)(5) 为同题并列单点，不接在本链上。';
    const NEW_BOUND = '仅当题目同时要求「由电泳确定阳性细胞」并「结合染色体表用交集法定位基因」、且后一问消费前一问的阳性细胞集合时，才是本复合（SW-19(2)→(3)）。若只考 (1) 融合诱导剂、(4) 荧光信号/姐妹染色单体、(5) 表观遗传，或不要求交集定位，就不是本复合，按同题并列单点处理（无现成单点卡时只登记缺口，不补造卡、不伪造指针）。';
    a.leaf(card, 'name', NEW_NAME, 'D2 更名聚焦真链');
    a.leaf(card, 'components', NEW_COMPONENTS, '仅保留 (2)(3) 真链组件；(1)(4)(5) 移出为并列单点');
    a.leaf(card, 'howCombine', NEW_HOW, '整卡同步：仅 (2)(3) 构成复合，其余小问并列');
    a.leaf(card, 'interface', NEW_IF, '接口收窄为 (2)→(3) 答案传递');
    a.leaf(card, 'boundary', NEW_BOUND, '边界同步');
    a.leaf(card, 'think', '先做 SW-19(2)：由电泳条带确定含 L 基因的阳性融合细胞 A、C、F；再做 (3)：与图 2 人染色体表取交集，A/C/F 均含 2 号、B/D/E 均不含，定位 L 基因在人 2 号染色体。注意 (1) PEG 诱导剂、(4) 双信号=姐妹染色单体、(5) 甲基化表观遗传是并列单点，不构成 (2)→(3) 链。');
    a.leaf(card, 'see', [
      '看到「阳性细胞共有、阴性细胞共有缺」，先做交集定位（SW-19(2)→(3)）',
      '看到电泳 L 基因条带：先圈出 A、C、F 等阳性细胞，再与染色体表逐行核对',
      '看到 (1) 诱导剂、(4) 荧光双信号、(5) 甲基化，按并列单点处理，不并入交集链'
    ]);
    a.leaf(card, 'basis', [
      '交集法：阳性细胞共有的人染色体 = 目的基因所在染色体；本题为 A/C/F 共有 2 号、B/D/E 均无 2 号',
      'SW-19(2) 输出阳性细胞集合 {A,C,F}，是 (3) 交集定位的输入',
      '并列单点 (1)：PEG 是化学诱导剂，灭活病毒不是化学试剂（库内暂无同名卡，缺口 GAP-D2-CP-SW-09-1）',
      '并列单点 (4)：有丝分裂中期染色体形态数目最清晰；复制后每条染色体含两条姐妹染色单体，各结合探针（库内无 FISH/姐妹染色单体同名卡，缺口 GAP-D2-CP-SW-09-4；P206-EXAM-0115《基因重组》仅顺带提及，不挂为对应卡）',
      '并列单点 (5)：甲基化修饰增加、表达降低而 DNA 序列未变→表观遗传，挂 P206-EXAM-0111《表观遗传》'
    ]);
    a.leaf(card, 'order', [
      '(2) 由电泳条带确定阳性融合细胞 A、C、F',
      '(3) 与图 2 染色体表取交集：A/C/F 均含 2 号、B/D/E 均不含 → L 基因定位 2 号染色体',
      '（并列单点，不属本链）(1) 写 PEG；(4) 解释中期双信号；(5) 判表观遗传'
    ]);
    a.leaf(card, 'traps', [
      '交集只看阳性组、未与阴性组逐一排除（须同时满足阳性共有、阴性共有缺）',
      '把 (4) 荧光双信号解释成两条同源染色体或基因扩增（实为复制后的两条姐妹染色单体）——该点为并列单点，不在本复合内',
      '把 (5) 表观遗传写成基因突变/染色体变异——并列单点，见 P206-EXAM-0111'
    ]);
    a.leaf(card, 'sentenceParts.recognize', '看到「阳性细胞共有、阴性细胞共有缺」的电泳+染色体表情境，先想「体细胞杂交交集法基因定位」这一复合考法（SW-19(2)→(3)）。');
    a.leaf(card, 'sentenceParts.judge', '发现 (2) 已确定阳性细胞 A、C、F，且 (3) 要求结合染色体表取交集，A/C/F 均含人 2 号染色体、B/D/E 均不含，就判为「体细胞杂交交集法基因定位」；接口是阳性细胞集合→染色体表交集→定位结论。');
    a.leaf(card, 'sentenceParts.exclude', NEW_BOUND);
    a.leaf(card, 'logic.signal', '阳性细胞共有、阴性细胞共有缺；电泳条带 + 融合细胞人染色体表（SW-19(2)→(3)）');
    a.leaf(card, 'logic.candidate', NEW_NAME);
    a.leaf(card, 'logic.components', NEW_COMPONENTS);
    a.leaf(card, 'logic.criterion', NEW_HOW);
    a.leaf(card, 'logic.interface', NEW_IF);
    a.leaf(card, 'logic.boundary', NEW_BOUND);
    a.leaf(card, 'logic.check', '交集取错染色体：未逐行核对阳性 A/C/F 与阴性 B/D/E 的 2 号染色体有无');
    a.addField(card, 'scopeNote', {
      compositeSubQuestions: ['GK2026-SW-19(2)', 'GK2026-SW-19(3)'],
      questionIdGranularity: '仅有整题级 questionId=GK2026-SW-19，无小问级 id；复合挂接仍到整题，小问范围在本字段与 howCombine/interface 显式标注。',
      parallelSinglePoints: [
        { subQuestion: 'GK2026-SW-19(1)', topic: '化学诱导剂 PEG（灭活病毒不是化学试剂）', linkedKnowledgeId: null, status: 'gap-no-card', gapId: 'GAP-D2-CP-SW-09-1' },
        { subQuestion: 'GK2026-SW-19(4)', topic: '有丝分裂中期观察时期；同一染色体双信号=复制后两条姐妹染色单体（FISH，独立图 3）', linkedKnowledgeId: null, status: 'gap-no-dedicated-card', gapId: 'GAP-D2-CP-SW-09-4', note: 'P206-EXAM-0115《基因重组》仅顺带提及姐妹染色单体，不构成对应卡，不挂载。' },
        { subQuestion: 'GK2026-SW-19(5)', topic: '甲基化修饰增加、表达降低而 DNA 序列未变→表观遗传', linkedKnowledgeId: 'P206-EXAM-0111', status: 'existing-card-mounted', note: '既有《表观遗传》卡，作为同题并列单点挂载，不进入 (2)→(3) 复合接口。' }
      ]
    }, 'D2：其他小问列并列单点/缺口，不补造缺失单点卡');
    a.addField(card, 'linkedRoutes', [
      { targetId: 'P206-EXAM-0111', relation: 'parallel-single-point', status: 'resolved', note: 'SW-19(5) 表观遗传并列单点（非复合接口）' },
      { targetName: 'PEG 细胞融合化学诱导剂', relation: 'parallel-single-point', status: 'gap', gapId: 'GAP-D2-CP-SW-09-1' },
      { targetName: 'FISH 荧光原位杂交/姐妹染色单体', relation: 'parallel-single-point', status: 'gap', gapId: 'GAP-D2-CP-SW-09-4' }
    ], 'D2 并列单点路由：有卡挂卡，无卡只登记缺口');
    rel({ from: id, to: 'P206-EXAM-0111', relation: 'parallel-single-point', status: 'resolved', source: 'D2', note: 'SW-19(5)' });
    gap({ gapId: 'GAP-D2-CP-SW-09-1', ruling: 'D2', cardId: id, kind: 'parallel-single-point-card', subQuestion: 'GK2026-SW-19(1)', status: 'open-mainline', note: 'PEG/细胞融合化学诱导剂无同名知识卡，本次修订不补造。' });
    gap({ gapId: 'GAP-D2-CP-SW-09-4', ruling: 'D2', cardId: id, kind: 'parallel-single-point-card', subQuestion: 'GK2026-SW-19(4)', status: 'open-mainline', note: 'FISH/姐妹染色单体/有丝分裂中期无专用卡；0115 仅顺带提及，不挂载。' });
    dispositions.push({
      cardId: id, subject: '生物', name: beforeClone.name,
      action: 'narrow-retain-composite', newName: NEW_NAME,
      questionIds: ['GK2026-SW-19'],
      compositeSubQuestions: ['GK2026-SW-19(2)', 'GK2026-SW-19(3)'],
      parallelMounted: ['P206-EXAM-0111'], parallelGaps: ['GAP-D2-CP-SW-09-1', 'GAP-D2-CP-SW-09-4']
    });
  }

  // ============ D3：联动卡名称路由（只挂真实存在的卡，无卡登记缺口） ============
  function knowledge(id) {
    const c = kMap.get(id);
    if (!c) throw new Error('D3 目标卡不存在：' + id);
    return c;
  }
  function setRoutes(card, routes, ruling) {
    const a = makeApi(changes, card.id, ruling);
    a.addField(card, 'linkedRoutes', routes, '结构化联动路由（有卡挂 id，无卡 status=gap）');
    for (const r of routes) rel({ from: card.id, ...r, source: ruling });
  }

  // 0343 作用力：悬空「平衡力」改道 → 本卡对比 + 0379 平衡列式；无独立平衡力卡
  {
    const id = 'P206-EXAM-0343';
    const c = knowledge(id);
    const a = makeApi(changes, id, 'D3');
    a.replace(c, 'think', '；题面若更像「平衡力」先改道。', '；平衡力与作用力/反作用力的区分见本卡对比，共点力平衡列式走 P206-EXAM-0379《共点力平衡的条件》（结构化路由见 linkedRoutes），不做互斥改道。');
    a.replace(c, 'sentenceParts.judge', '，则为平衡力，改走平衡力。', '，则为平衡力（区分见本卡对比，平衡列式走 P206-EXAM-0379）。');
    a.replace(c, 'sentenceParts.exclude', '若两力作用在同一物体上、可相互抵消、合力为零，则为平衡力，改走「平衡力」卡；作用力与反作用力作用在两个物体上，不能相互抵消。', '若两力作用在同一物体上、可相互抵消、合力为零，则为平衡力，不是作用力与反作用力；平衡力区分见本卡对比，共点力平衡列式走 P206-EXAM-0379《共点力平衡的条件》（库内无独立「平衡力」卡，缺口 GAP-D3-PINGHENG-LI，不伪造跳转）；作用力与反作用力作用在两个物体上，不能相互抵消。');
    a.leaf(c, 'sentence', c.sentenceParts.recognize + c.sentenceParts.judge + c.sentenceParts.exclude, 'sentence 随三句判据重建（整卡一致）');
    setRoutes(c, [
      { targetId: 'P206-EXAM-0379', relation: 'balance-equation', status: 'resolved', note: '共点力平衡列式/正交分解' },
      { targetName: '平衡力', relation: 'contrast-only-no-card', status: 'gap', gapId: 'GAP-D3-PINGHENG-LI', note: '库内无独立「平衡力」知识卡；保留 basisParts 对比，不伪造指针' }
    ], 'D3');
    gap({ gapId: 'GAP-D3-PINGHENG-LI', ruling: 'D3', cardId: id, kind: 'missing-name-route-card', term: '平衡力', status: 'open-mainline', note: '0343 旧文三处「改走平衡力/平衡力卡」为悬空路由；本次修订改为本卡对比 + 0379 列式路由，独立卡缺口登记。' });
  }

  // 0344 共点力：「合力」互斥句 → 非互斥分流 0395/0442；无独立合力合成卡
  {
    const id = 'P206-EXAM-0344';
    const c = knowledge(id);
    const a = makeApi(changes, id, 'D3');
    a.replace(c, 'think', '；题面若更像「合力」先改道。', '；「合力」是矢量合成结果而非互斥考法：动力学中由合力求加速度走 P206-EXAM-0395《物体所受的合力》，合力冲量语境见 P206-EXAM-0442《合力的冲量》；库内无独立「合力」合成卡（GAP-D3-HELI），不做互斥改道。');
    const oldJudge = '，就判为「共点力」（不是「合力」）。';
    const newJudge = '，就判为「共点力」；「合力」是矢量合成的结果，与共点力不是互斥考法。';
    a.replace(c, 'sentenceParts.judge', oldJudge, newJudge);
    const oldExclude = '若题干更像「合力」（共点力描述的是几个力作用线的位置关系，合力是这些力矢量合成的结果，平行四边形定则是矢量合成的通则；共点力合成时合力作用线过公共点，才能直接用于共点力平衡，非共点力（如杠杆）须另计力矩或力偶），就不是「共点力」，改走「合力」。';
    const newExclude = '若设问聚焦合力本身的计算或动力学应用，按语境走 P206-EXAM-0395《物体所受的合力》（由合力求加速度）或 P206-EXAM-0442《合力的冲量》（冲量语境）；库内无独立「合力」合成卡（GAP-D3-HELI），不得把概念对比当成互斥改道。';
    a.replace(c, 'sentenceParts.exclude', oldExclude, newExclude);
    a.leaf(c, 'sentence', c.sentenceParts.recognize + c.sentenceParts.judge + c.sentenceParts.exclude, 'sentence 随三句判据重建（整卡一致）');
    setRoutes(c, [
      { targetId: 'P206-EXAM-0395', relation: 'context-route-dynamics', status: 'resolved', note: '动力学语境：矢量合成得合力后 a=F合/m' },
      { targetId: 'P206-EXAM-0442', relation: 'context-route-impulse', status: 'resolved', note: '冲量语境：合力的冲量' },
      { targetName: '合力（矢量合成通则/独立合成考法）', relation: 'concept-contrast-only-no-card', status: 'gap', gapId: 'GAP-D3-HELI', note: '库内无独立「合力」合成卡；0395/0442 为特定语境卡，不冒充合成通则卡；basisParts 对比保留' }
    ], 'D3');
    gap({ gapId: 'GAP-D3-HELI', ruling: 'D3', cardId: id, kind: 'missing-name-route-card', term: '合力（独立合成考法）', status: 'open-mainline', note: '0344 旧文把「合力」当互斥改道目标；本次修订改为语境分流 0395/0442 + 概念对比保留，独立合成卡缺口登记。' });
  }

  // 0465 共振：一般受迫振动名路由悬空（无受迫振动卡）
  {
    const id = 'P206-EXAM-0465';
    const c = knowledge(id);
    const a = makeApi(changes, id, 'D3');
    a.replace(c, 'sentenceParts.judge', '不匹配的一般受迫振动走受迫振动卡。', '不满足共振条件的一般受迫振动，其频率由驱动力决定；库内暂无独立「受迫振动」卡（GAP-D3-SHOUPUO），仅保留本卡概念对比，不伪造跳转。');
    a.leaf(c, 'sentence', c.sentenceParts.recognize + c.sentenceParts.judge + c.sentenceParts.exclude, 'sentence 随三句判据重建（整卡一致）');
    setRoutes(c, [
      { targetName: '受迫振动（一般规律）', relation: 'concept-contrast-only-no-card', status: 'gap', gapId: 'GAP-D3-SHOUPUO', note: '0465 basisParts 已含受迫振动概念对比；无独立卡，不伪造跳转' }
    ], 'D3');
    gap({ gapId: 'GAP-D3-SHOUPUO', ruling: 'D3', cardId: id, kind: 'missing-name-route-card', term: '受迫振动', status: 'open-mainline', note: '0465 判定句旧文「走受迫振动卡」为悬空路由；0446《调谐质量阻尼器》/0473《固有振动》仅提及，非同名主卡，不挂载。' });
  }

  // 0001 分散系：「溶液」子卡悬空
  {
    const id = 'P206-EXAM-0001';
    const c = knowledge(id);
    const a = makeApi(changes, id, 'D3');
    a.replace(c, 'think', '若专考溶液的定义、判据或性质，可转「溶液」子卡，但溶液是分散系的子集，二者不互斥。', '若专考溶液的定义、判据或性质，先用本卡直径区间与丁达尔判据；库内暂无独立「溶液」卡（GAP-D3-RONGYE），不伪造子卡指针；溶液是分散系的子集，二者不互斥。');
    a.replace(c, 'sentenceParts.judge', '若设问专考溶液定义，可转「溶液」子卡，但溶液是分散系的子集，二者不互斥。', '若设问专考溶液定义，先用本卡直径区间与丁达尔判据；库内暂无独立「溶液」卡（GAP-D3-RONGYE），不伪造子卡跳转；溶液是分散系的子集，二者不互斥。');
    a.replace(c, 'sentenceParts.exclude', '若题干专问溶液的判据或性质，可转「溶液」卡；本卡直径区间与丁达尔判据对溶液题同样适用，不能说溶液不是分散系。', '若题干专问溶液的判据或性质，本卡直径区间与丁达尔判据同样适用；库内暂无独立「溶液」卡（GAP-D3-RONGYE），不得伪称已转卡；不能说溶液不是分散系。');
    a.leaf(c, 'sentence', c.sentenceParts.recognize + c.sentenceParts.judge + c.sentenceParts.exclude, 'sentence 随三句判据重建（整卡一致）');
    setRoutes(c, [
      { targetName: '溶液（子卡）', relation: 'subset-name-route-no-card', status: 'gap', gapId: 'GAP-D3-RONGYE', note: '溶液是分散系子集；本卡边界/对比已承载定义，独立子卡缺失' }
    ], 'D3');
    gap({ gapId: 'GAP-D3-RONGYE', ruling: 'D3', cardId: id, kind: 'missing-name-route-card', term: '溶液', status: 'open-mainline', note: '0001 四处「转溶液子卡/溶液卡」为悬空路由；本次修订改为本卡判据兜底 + 缺口登记。' });
  }

  // 0007 气体摩尔体积：「摩尔体积」卡悬空（只有本卡 0007）
  {
    const id = 'P206-EXAM-0007';
    const c = knowledge(id);
    const a = makeApi(changes, id, 'D3');
    a.replace(c, 'think', '气体摩尔体积是摩尔体积在气体条件下的特例，若考固体或液体的摩尔体积、一般定义，可转「摩尔体积」卡，二者不互斥。', '气体摩尔体积是摩尔体积在气体条件下的特例；摩尔体积一般定义 Vₘ=V/n 见本卡边界，库内暂无独立「摩尔体积」卡（GAP-D3-MOER-TIJI），不伪造跳转，二者不互斥。');
    a.replace(c, 'sentenceParts.judge', '它是摩尔体积在气体条件下的特例，若考固液气一般摩尔体积概念，可转「摩尔体积」卡。', '它是摩尔体积在气体条件下的特例，一般定义 Vₘ=V/n 见本卡边界；库内暂无独立「摩尔体积」卡（GAP-D3-MOER-TIJI），不伪造跳转。');
    a.replace(c, 'sentenceParts.exclude', '若题干考固体/液体的摩尔体积或一般定义，转「摩尔体积」卡；不能说气体摩尔体积不是摩尔体积。', '若题干考固体/液体的摩尔体积或一般定义，用本卡 Vₘ=V/n 通用定义核对；库内暂无独立「摩尔体积」卡（GAP-D3-MOER-TIJI），不得伪称转卡；不能说气体摩尔体积不是摩尔体积。');
    a.leaf(c, 'sentence', c.sentenceParts.recognize + c.sentenceParts.judge + c.sentenceParts.exclude, 'sentence 随三句判据重建（整卡一致）');
    setRoutes(c, [
      { targetName: '摩尔体积（一般定义卡）', relation: 'general-concept-name-route-no-card', status: 'gap', gapId: 'GAP-D3-MOER-TIJI', note: 'Vₘ=V/n 通用定义已在本卡 boundary；独立一般摩尔体积卡缺失' }
    ], 'D3');
    gap({ gapId: 'GAP-D3-MOER-TIJI', ruling: 'D3', cardId: id, kind: 'missing-name-route-card', term: '摩尔体积', status: 'open-mainline', note: '0007 三处「转摩尔体积卡」为悬空路由；本次修订改为本卡通用定义兜底 + 缺口登记。' });
  }

  // 0825 惯性系：WL-C-0032 全称定位已核 = 0367 惯性参考系
  {
    const id = 'P206-EXAM-0825';
    const c = knowledge(id);
    const a = makeApi(changes, id, 'D3');
    a.replace(c, 'think', '若系统另有全称定位卡（WL-C-0032），仅按术语检索定位。', '全称定位卡已核为 P206-EXAM-0367《惯性参考系》（外部术语号 WL-C-0032，见 linkedRoutes），简称/全称同一概念，不做互斥改道。');
    const oldTail = '若系统另有全称定位卡（WL-C-0032），仅按术语检索定位到该卡；全称与简称是同一对象，不得当作不同考法或互斥关系。';
    const newTail = '全称定位卡为 P206-EXAM-0367《惯性参考系》（外部术语号 WL-C-0032，见 linkedRoutes），可按该卡定位；全称与简称是同一对象，不得当作不同考法或互斥关系。';
    a.replace(c, 'sentenceParts.exclude', oldTail, newTail);
    a.leaf(c, 'sentence', c.sentenceParts.recognize + c.sentenceParts.judge + c.sentenceParts.exclude, 'sentence 随三句判据重建（整卡一致）');
    a.addField(c, 'termAliases', ['WL-C-0032'], '外部内容术语号 → 正式卡 0367（D3 核验映射）');
    setRoutes(c, [
      { targetId: 'P206-EXAM-0367', relation: 'same-concept-full-name', externalRef: 'WL-C-0032', status: 'resolved', note: '惯性系（简称）↔ 惯性参考系（全称）；WL-C-0032 映射经 D3 核验' }
    ], 'D3');
  }
  // 0367 反向登记 + 既有 0397 非惯性系路由结构化（目标真实存在）
  {
    const id = 'P206-EXAM-0367';
    const c = knowledge(id);
    setRoutes(c, [
      { targetId: 'P206-EXAM-0825', relation: 'same-concept-short-name', status: 'resolved', note: '简称「惯性系」，外部术语 WL-C-0032 全称定位即本卡（D3 双向登记）' },
      { targetId: 'P206-EXAM-0397', relation: 'contrast-route', status: 'resolved', note: '非惯性系对照卡；现网排除句「改走非惯性系」目标存在' }
    ], 'D3');
  }

  // GK2026-YW-15.compositeIds：D1 收窄 CP-YW-04 后由 build 6.7 反向索引派生清空；候选复核，不做手写编辑
  {
    const q = qMap.get('GK2026-YW-15');
    if (!q) throw new Error('D3 复核找不到 GK2026-YW-15');
    changes.push({
      cardId: 'GK2026-YW-15', ruling: 'D3', op: 'derived-noop', path: 'compositeIds',
      before: q.compositeIds.slice(), after: q.compositeIds.slice(),
      note: 'D1 CP-YW-04 收窄为仅挂 GK2026-YW-16 后，compositeIds 由 build.mjs 6.7 反向索引派生；v34 候选在 6.7 后复核应为 []，不手写该派生字段。'
    });
    rel({ from: 'GK2026-YW-15', to: 'CP-YW-04', relation: 'derived-reverse-index-cleared', status: 'resolved', source: 'D3', note: '原误挂 CP-YW-04，D1 收窄后派生清空' });
  }

  // ============ D5：0276 路线②（并入 0286 + 别名重定向 + 0307 主从 + 跨板登记） ============
  {
    const src = knowledge('P206-EXAM-0276');
    const dst = knowledge('P206-EXAM-0286');
    const master = knowledge('P206-EXAM-0307');
    const a286 = makeApi(changes, 'P206-EXAM-0286', 'D5');

    const TABLE_SIGNAL = '表格对应关系判定信号（D5 路线②由 P206-EXAM-0276 并入）：题干给出 x 与 y 的对应表（含分数、无理数与负数），要求先填表再判断。';
    const TABLE_STEP = '表格题逐行验证：对表中每个 x 检查是否都有唯一确定的 y 与之对应；多对一允许、一对多不允许，不能只看表中列出的几个数就下结论（并入自 P206-EXAM-0276 steps[0] 表格判定口径）。';
    const TABLE_PITFALL = '只看表格中列出的几个数就下结论（表格对应判定，D5 并入自 P206-EXAM-0276）';
    const TABLE_MOTHER = '判断下列对应关系是否为函数（表格对应表，D5 并入自 P206-EXAM-0276）';
    const BASIS_ADD = 'D5 路线②并入（2027-01-02 用户裁定）：原 P206-EXAM-0276 旧名「取整函数」名实不符（其题境是函数对应关系判定表格），表格判定信号（含分数、无理数、负数的 x-y 对应表，先填表再判断）与 steps[0] 逐行唯一对应验证并入本卡；其 [x]≤x<[x]+1 区间步属高斯取整函数 P206-EXAM-0307，且 0307 已有等价步骤，不重复并入。';
    const KEY_ADD = '；表格题逐行核对表中每个 x 是否有唯一确定的 y（多对一允许、一对多不允许，不能只看列出的几个数）';
    const SENT_ADD = '表格对应题则逐行验证表中每个 x 都有唯一确定的 y（多对一允许、一对多不允许，不能只看列出的几个数）；该表格判定信号与逐行验证步骤由 P206-EXAM-0276 按 D5 路线②并入。';

    a286.leaf(dst, 'howTested', dst.howTested + ' ' + TABLE_SIGNAL, 'D5 并入表格判定信号');
    a286.leaf(dst, 'angles[0]', dst.angles[0] + ' ' + TABLE_SIGNAL, 'howTested 与 angles[0] 同源同步');
    a286.leaf(dst, 'see[0]', dst.see[0] + '；' + TABLE_SIGNAL.replace(/（D5.*?）/, '').replace('表格对应关系判定信号：', '表格对应判定信号：'), 'see 信号同步');
    a286.insertArr(dst, 'steps', 1, TABLE_STEP, 'D5 并入 0276 steps[0]（改写为表格逐行验证步，插在通用核对步之后）');
    a286.pushArr(dst, 'pitfalls', TABLE_PITFALL, 'D5 并入表格特有易错（多对一坑 0286 已有，不重复）');
    a286.pushArr(dst, 'motherQuestions', TABLE_MOTHER, 'D5 并入母题');
    a286.leaf(dst, 'basis', dst.basis + '；' + BASIS_ADD, '判断依据追加并入说明');
    a286.leaf(dst, 'basisParts.keyStep', dst.basisParts.keyStep + KEY_ADD, '关键一步同步');
    a286.leaf(dst, 'basisParts.criterion', dst.basisParts.criterion + KEY_ADD, '判据同步');
    a286.leaf(dst, 'sentence', dst.sentence + SENT_ADD, '判定句连读同步追加');
    a286.leaf(dst, 'sentenceParts.judge', dst.sentenceParts.judge + SENT_ADD, '判定句同步');
    a286.leaf(dst, 'logic.criterion', dst.logic.criterion + KEY_ADD, '判定链 criterion 同步');
    a286.addField(dst, 'mergedFrom', [{
      cardId: 'P206-EXAM-0276',
      ruling: 'D5 路线②',
      date: '2027-01-02',
      leaves: ['howTested', 'angles[0]', 'see[0]', 'steps[0]（改写为表格逐行验证步并插入 steps[1]）', 'pitfalls（表格列数坑）', 'motherQuestions[0]', 'basis', 'basisParts.keyStep', 'basisParts.criterion', 'sentence', 'sentenceParts.judge', 'logic.criterion'],
      notMerged: [{ leaf: 'steps[1] [x]≤x<[x]+1 区间步', reason: '属取整函数方法，P206-EXAM-0307 已有等价步骤（steps[1]），不重复并入 0286' }]
    }], 'D5 合并溯源');
    a286.addField(dst, 'linkedRoutes', [
      { targetId: 'P206-EXAM-0276', relation: 'merged-from-alias-card', status: 'resolved', note: '0276 已重定向到本卡，旧名取整函数名实不符' },
      { targetId: 'P206-EXAM-0307', relation: 'floor-function-master', status: 'resolved', note: '[x] 取整概念与区间不等式的规范主卡' }
    ], 'D5 联动');
    rel({ from: 'P206-EXAM-0286', to: 'P206-EXAM-0276', relation: 'merged-from', status: 'resolved', source: 'D5' });
    rel({ from: 'P206-EXAM-0286', to: 'P206-EXAM-0307', relation: 'floor-function-master', status: 'resolved', source: 'D5' });

    // 0276 → 别名/重定向卡（全字段保留，旧值整体快照 archivedCardBeforeV34）
    const before0276 = structuredClone(src);
    const a276 = makeApi(changes, 'P206-EXAM-0276', 'D5');
    a276.addField(src, 'archivedCardBeforeV34', before0276, 'D5 改写前整卡快照（逐叶原文可追溯）');
    a276.leaf(src, 'name', '函数概念·对应关系判定', 'D5 改名（用户裁定）');
    a276.leaf(src, 'reviewStatus', 'merged-redirect-v34-待教师审定', '正式状态：已合并重定向，待教师审定');
    a276.leaf(src, 'howTested', '【D5 路线②·别名/重定向卡】本卡原承载「判断下列对应关系是否为函数」的表格题信号（x-y 对应表含分数、无理数与负数，先填表再判断），该信号与逐行验证步骤已并入 P206-EXAM-0286《函数》；本卡保留别名与溯源，不再作为独立考法。旧名「取整函数」名实不符，取整/高斯取整的规范主卡为 P206-EXAM-0307《高斯取整函数》。');
    a276.leaf(src, 'angles', [src.howTested], 'angles 与 howTested 同步为重定向说明（原 angles 已整卡快照）');
    a276.leaf(src, 'steps', [
      '改走 P206-EXAM-0286《函数》：表格题逐行验证每个 x 有唯一确定的 y（D5 路线②已并入）。',
      '取整函数 [x] 的定义域/值域/区间不等式等内容归 P206-EXAM-0307《高斯取整函数》（原 steps[1] [x]≤x<[x]+1 已由该卡等价步骤承载）。'
    ]);
    a276.leaf(src, 'pitfalls', [
      '【已并入 0286】表格对应判定不能只看列出的几个数；多对一允许、一对多不允许。',
      '【归 0307】取整值域写成实数集、负数取整方向判错等坑见 P206-EXAM-0307。'
    ]);
    a276.leaf(src, 'motherQuestions', ['判断下列对应关系是否为函数（表格对应表；已并入 P206-EXAM-0286）']);
    a276.leaf(src, 'see', ['题干信号：x 与 y 的对应表（含分数、无理数与负数），要求先填表再判断——该考法已并入 P206-EXAM-0286《函数》。']);
    a276.leaf(src, 'think', '本卡为 D5 路线②重定向别名卡：函数概念·对应关系判定（表格信号与 steps[0]）已并入 P206-EXAM-0286《函数》，请改走 0286；旧名「取整函数」的规范主卡是 P206-EXAM-0307《高斯取整函数》，不要把本卡当取整考法。');
    a276.leaf(src, 'basis', 'D5 路线②（2027-01-02 用户裁定）：0276 旧名「取整函数」与题境不符——原题是函数对应关系判定表格题；表格判定信号与 steps[0] 逐行唯一对应验证并入 P206-EXAM-0286；[x] 区间步与取整概念归 P206-EXAM-0307。本卡保留为别名/重定向，完整旧字段见 archivedCardBeforeV34。');
    a276.leaf(src, 'basisParts.note', 'D5 路线②重定向卡：内容并入 P206-EXAM-0286，取整主卡 P206-EXAM-0307');
    a276.leaf(src, 'basisParts.keyStep', '改走 P206-EXAM-0286：逐行验证表中每个 x 有唯一确定的 y；取整问题改走 P206-EXAM-0307。');
    a276.leaf(src, 'basisParts.criterion', '改走 P206-EXAM-0286：逐行验证表中每个 x 有唯一确定的 y；取整问题改走 P206-EXAM-0307。');
    a276.leaf(src, 'basisParts.contrastName', 'P206-EXAM-0286 函数（合并目标）');
    a276.leaf(src, 'basisParts.contrasts[0].name', 'P206-EXAM-0286 函数（合并目标）');
    a276.leaf(src, 'basisParts.contrasts[0].text', '表格对应关系判定信号与逐行验证步骤已并入 0286；本卡仅保留别名与重定向。');
    a276.leaf(src, 'basisParts.contrasts[1].name', 'P206-EXAM-0307 高斯取整函数（术语主卡）');
    a276.leaf(src, 'basisParts.contrasts[1].text', '旧名「取整函数」指称的 [x] 取整概念与方法由 0307 规范承载；本卡不再以取整为考法。');
    a276.leaf(src, 'basisParts.boundary', '本卡不是独立考法：函数对应关系判定走 P206-EXAM-0286；取整函数概念与 [x] 运算走 P206-EXAM-0307。');
    a276.leaf(src, 'boundary', '本卡不是独立考法：函数对应关系判定走 P206-EXAM-0286；取整函数概念与 [x] 运算走 P206-EXAM-0307。若 0286/0307 未覆盖表格判定，由主线按缺口流程补，不得把本别名卡重新当正文卡。');
    a276.leaf(src, 'sentenceParts.recognize', '看到「判断下列对应关系是否为函数」的表格题（含分数、无理数、负数），先改走 P206-EXAM-0286《函数》。');
    a276.leaf(src, 'sentenceParts.judge', '表格逐行唯一对应验证已并入 0286；本卡（函数概念·对应关系判定，旧名取整函数）为 D5 重定向别名卡，不再独立判定。');
    a276.leaf(src, 'sentenceParts.exclude', '若题干是 [x] 取整函数的定义域、值域或不等式，改走 P206-EXAM-0307《高斯取整函数》；不要把旧名「取整函数」误当本卡考法。');
    a276.leaf(src, 'sentence', src.sentenceParts.recognize + src.sentenceParts.judge + src.sentenceParts.exclude, '三句连读随 sentenceParts 重建');
    a276.leaf(src, 'logic.signal', '判断下列对应关系是否为函数（表格对应表）→ 路由 P206-EXAM-0286');
    a276.leaf(src, 'logic.candidate', '函数概念·对应关系判定（已并入 P206-EXAM-0286；别名重定向卡）');
    a276.leaf(src, 'logic.criterion', '改走 0286 逐行验证唯一对应；取整问题走 0307');
    a276.leaf(src, 'logic.boundary', '函数对应判定归 0286；取整概念与 [x] 运算归 0307；本卡仅别名重定向。');
    a276.leaf(src, 'logic.contrast', 'P206-EXAM-0307 高斯取整函数（术语主卡）');
    a276.leaf(src, 'logic.check', '不要把别名卡当独立考法；不要把表格对应判定误路由到取整函数');
    a276.leaf(src, 'boardId', 'SX-B02', 'D5 跨板：内容并入 SX-B02 函数与分析；上游 SX-GN-049 归属待主线回写');
    a276.leaf(src, 'boardName', '函数与分析（D5 合并后归属；原 SX-B01 集合、逻辑与数系）');
    a276.addField(src, 'disposition', 'merged-redirect-alias', 'D5 路线②：废弃为别名重定向卡（保留卡片与全部旧字段快照）');
    a276.addField(src, 'redirectTo', 'P206-EXAM-0286', '主重定向目标：函数概念·对应关系判定内容');
    a276.addField(src, 'aliasOf', 'P206-EXAM-0286', '别名归属（内容）');
    a276.addField(src, 'termMaster', 'P206-EXAM-0307', '旧术语「取整函数/高斯取整函数」规范主卡');
    a276.addField(src, 'aliases', ['取整函数（旧卡名·名实不符，术语主卡 P206-EXAM-0307）', '高斯取整函数（旧对比名，术语主卡 P206-EXAM-0307）', '函数概念·对应关系判定（D5 新名）']);
    a276.addField(src, 'boardMigration', {
      fromBoardId: 'SX-B01', fromBoardName: '集合、逻辑与数系',
      toBoardId: 'SX-B02', toBoardName: '函数与分析',
      upstreamCardId: 'SX-GN-049',
      upstreamFile: 'content/knowledge/exam-structured/SX.json',
      upstreamSourceFile: 'content/knowledge/boards/SX-B01.json',
      action: '判断库 v2.1.4 已改；上游 SX.json/SX-B01.json 的 SX-GN-049 板块归属与名称/合并处置须由 P-402/P-206 owner 回写，本库不改 content/',
      status: 'pending-mainline-writeback'
    });
    a276.addField(src, 'linkedRoutes', [
      { targetId: 'P206-EXAM-0286', relation: 'merged-into', status: 'resolved', note: '函数概念·对应关系判定正文与表格信号并入' },
      { targetId: 'P206-EXAM-0307', relation: 'term-master', status: 'resolved', note: '取整函数术语规范主卡' },
      { targetId: 'SX-GN-049', relation: 'upstream-source-ref', status: 'pending-mainline', note: '上游内容卡 id；SX-B01→SX-B02 与合并处置待主线回写 content/' }
    ], 'D5 联动');
    rel({ from: 'P206-EXAM-0276', to: 'P206-EXAM-0286', relation: 'merged-into-redirect', status: 'resolved', source: 'D5' });
    rel({ from: 'P206-EXAM-0276', to: 'P206-EXAM-0307', relation: 'term-master', status: 'resolved', source: 'D5' });
    gap({ gapId: 'GAP-D5-SX-GN-049-BOARD', ruling: 'D5', cardId: 'P206-EXAM-0276', kind: 'upstream-writeback', status: 'pending-mainline', note: '上游 exam-structured/SX.json 记录 SX-GN-049 仍为 SX-B01、旧名「取整函数」；需主线在 content/ 源回写：板块 SX-B01→SX-B02、名称/合并/别名与 0307 主从关系。候选严格只读 content/。' });
    dispositions.push({
      cardId: 'P206-EXAM-0276', action: 'renamed-merged-redirect-alias', newName: '函数概念·对应关系判定',
      redirectTo: 'P206-EXAM-0286', termMaster: 'P206-EXAM-0307',
      boardMigration: 'SX-B01→SX-B02（上游 SX-GN-049 待回写）',
      mergedLeaves: ['howTested', 'angles[0]', 'see[0]', 'steps[0]', 'pitfalls[3]', 'motherQuestions[0]', 'basis', 'basisParts.keyStep/criterion', 'sentence', 'sentenceParts.judge', 'logic.criterion']
    });

    // 0307 主从
    {
      const a307 = makeApi(changes, 'P206-EXAM-0307', 'D5');
      a307.leaf(master, 'basis', master.basis + ' D5 主从裁定（2027-01-02）：P206-EXAM-0276 旧名「取整函数」名实不符，其函数对应关系判定内容已并入 P206-EXAM-0286；「取整函数」作为 [x] 概念的别名仍归本卡（高斯取整函数），本卡为该术语唯一规范主卡。');
      a307.addField(master, 'masterSlave', {
        term: '取整函数 / 高斯取整函数',
        masterCardId: 'P206-EXAM-0307',
        deprecatedAliasCardId: 'P206-EXAM-0276',
        mergedTargetCardId: 'P206-EXAM-0286',
        note: '0276 旧名「取整函数」但题境为函数对应关系判定，已按 D5 路线②并入 0286；取整术语别名保留在 0307，0276 仅作重定向别名卡。'
      });
      a307.addField(master, 'linkedRoutes', [
        { targetId: 'P206-EXAM-0276', relation: 'deprecated-misnamed-alias-card', status: 'merged-to-0286', note: '旧名取整函数的 0276 已重定向至 0286；本卡为术语主卡' },
        { targetId: 'P206-EXAM-0286', relation: 'function-concept-sibling', status: 'resolved', note: '函数概念/对应关系判定主卡，表格信号并入处' }
      ], 'D5 主从联动');
      rel({ from: 'P206-EXAM-0307', to: 'P206-EXAM-0276', relation: 'deprecated-misnamed-alias', status: 'resolved', source: 'D5' });
      rel({ from: 'P206-EXAM-0307', to: 'P206-EXAM-0286', relation: 'function-concept-sibling', status: 'resolved', source: 'D5' });
    }
  }

  return {
    meta: V34_META,
    changes,
    plateChecklists,
    relations,
    gaps,
    dispositions,
    counts: {
      downgraded: D2_DOWNGRADE_IDS.length,
      narrowed: 1,
      d3KnowledgeCards: 7,
      d5Cards: 3,
      gaps: gaps.length,
      relations: relations.length
    }
  };
}
