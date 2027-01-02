export const PACKAGE_VERSION = 'v2.1.4-candidate-v34';

export const KEYSTEP_IDS = [
  'P206-EXAM-0096', 'P206-EXAM-0097', 'P206-EXAM-0114', 'P206-EXAM-0115',
  'P206-EXAM-0134', 'P206-EXAM-0154', 'P206-EXAM-0196', 'P206-EXAM-0208',
  'P206-EXAM-0218', 'P206-EXAM-0222', 'P206-EXAM-0223', 'P206-EXAM-0244',
  'P206-EXAM-0459'
];

export const V19_REPLACEMENTS = [
  {
    id: 'P206-EXAM-0107',
    pairs: [['鸟嘌呤一定与胞嘧啶配对', '鸟嘌呤与胞嘧啶互补配对']]
  },
  {
    id: 'P206-EXAM-0141',
    pairs: [['隐性性状的个体一定是纯合子', '一对等位基因控制时，隐性性状个体为隐性纯合子']]
  },
  {
    id: 'P206-EXAM-0188',
    pairs: [['过敏原一定是能引起过敏反应的抗原物质', '过敏原是能引起过敏反应的抗原物质']]
  },
  {
    id: 'P206-EXAM-0177',
    pairs: [['绝对不变', '固定不变']]
  },
  {
    id: 'P206-EXAM-0206',
    pairs: [['绝对静止不变', '静止不变'], ['绝对静止', '静止不变']]
  },
  {
    id: 'P206-EXAM-0346',
    pairs: [['不存在绝对施力方', '施力方并非固定不变']]
  },
  {
    id: 'P206-EXAM-0441',
    pairs: [['Δp 一定时', 'Δp 不变时']]
  },
  {
    id: 'P206-EXAM-0506',
    pairs: [['质量一定', '质量不变'], ['一定质量气体', '质量不变的气体'], ['一定质量的气体', '质量不变的气体']]
  },
  {
    id: 'P206-EXAM-0508',
    pairs: [['质量一定', '质量不变'], ['一定质量气体', '质量不变的气体'], ['一定质量的气体', '质量不变的气体']]
  },
  {
    id: 'P206-EXAM-0510',
    pairs: [['质量一定', '质量不变'], ['一定质量气体', '质量不变的气体'], ['一定质量的气体', '质量不变的气体']]
  },
  {
    id: 'P206-EXAM-0519',
    pairs: [['质量一定', '质量不变'], ['一定质量气体', '质量不变的气体'], ['一定质量的气体', '质量不变的气体']]
  },
  {
    id: 'P206-EXAM-0521',
    pairs: [['质量一定', '质量不变'], ['一定质量气体', '质量不变的气体'], ['一定质量的气体', '质量不变的气体']]
  },
  {
    id: 'P206-EXAM-0522',
    pairs: [['同一定义', '同一个定义']]
  },
  {
    id: 'P206-EXAM-0555',
    pairs: [['这一定性结论', '这条定性结论']]
  },
  {
    id: 'P206-EXAM-0577',
    pairs: [['是否一定遵循', '是否遵循']]
  },
  {
    id: 'P206-EXAM-0646',
    pairs: [['偏离的绝对大小', '偏离的幅度']]
  },
  {
    id: 'P206-EXAM-0649',
    pairs: [['偏离的绝对大小', '偏离的幅度']]
  },
  {
    id: 'P206-EXAM-0786',
    pairs: [['三选一定形式', '三选一确定形式']]
  }
];

function replaceDeep(value, pairs, counter) {
  if (typeof value === 'string') {
    let s = value;
    for (const [from, to] of pairs) {
      const parts = s.split(from);
      if (parts.length > 1) {
        counter.hits += parts.length - 1;
        s = parts.join(to);
      }
    }
    return s;
  }
  if (Array.isArray(value)) return value.map((item) => replaceDeep(item, pairs, counter));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) out[key] = replaceDeep(item, pairs, counter);
    return out;
  }
  return value;
}

export function applyPriorityPatch(knowledgeCards, knowledgeMissing) {
  let knowledgeReplacements = 0;
  const replacedCards = [];
  for (const spec of V19_REPLACEMENTS) {
    const index = knowledgeCards.findIndex((card) => card.id === spec.id);
    if (index < 0) throw new Error('优先队列修订找不到考点卡：' + spec.id);
    const counter = { hits: 0 };
    const patched = replaceDeep(knowledgeCards[index], spec.pairs, counter);
    if (!counter.hits) throw new Error('优先队列修订替换未命中：' + spec.id);
    knowledgeCards[index] = patched;
    knowledgeReplacements += counter.hits;
    replacedCards.push({ id: spec.id, hits: counter.hits });
  }

  for (const id of KEYSTEP_IDS) {
    const index = knowledgeCards.findIndex((card) => card.id === id);
    if (index < 0) throw new Error('keyStep 回填找不到考点卡：' + id);
    const card = knowledgeCards[index];
    if (card.basisParts.keyStep) throw new Error('keyStep 原本非空：' + id);
    const criterion = String(card.basisParts.criterion || '').trim();
    if (!criterion) throw new Error('keyStep 回填缺少 criterion：' + id);
    const oldBasis = String(card.basis || '').trim();
    card.basisParts.keyStep = criterion;
    card.basis = '关键一步：' + criterion + (oldBasis ? '；' + oldBasis : '');
  }

  knowledgeMissing.keyStep = knowledgeCards.filter((card) => !String(card.basisParts && card.basisParts.keyStep || '').trim()).length;
  return {
    knowledgeReplacements,
    replacedCards: replacedCards.length,
    keyStepFilled: KEYSTEP_IDS.length,
    keyStepRemaining: knowledgeMissing.keyStep
  };
}
