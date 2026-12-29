// P-209 第七棒 · 考法讲透层：把 P-206 原卡六字段重组为「本质一句话 → 题面怎么认 → 破题怎么走 → 哪里会丢分 → 母题怎么问」
// 原则：不增造知识点；步骤优先逐字取原卡 steps；仅 13 条原卡缺 steps，用显式标注的整理主线兜底。
export const CURATED_PATHS = Object.freeze({
  'P206-EXAM-0459': Object.freeze([
    '认模型：双星、卫星还是天体质量估算',
    '写 F=GMm/r² 并配合圆周运动方程求解',
    '核对 r 是质点间距还是球心距，检查物体能否视为质点'
  ]),
  'P206-EXAM-0096': Object.freeze([
    '先分 DNA 与 RNA 两类',
    '按五碳糖、碱基（T/U）、分布与实验试剂逐项比对',
    '用甲基绿·吡罗红染色与盐酸作用解释实验现象'
  ]),
  'P206-EXAM-0097': Object.freeze([
    '先把范围限定为细胞膜、细胞器膜和核膜',
    '按分泌蛋白的合成、加工、运输顺序排出细胞器',
    '用标记实验的膜面积变化检验判断'
  ]),
  'P206-EXAM-0114': Object.freeze([
    '先画完整信息流：DNA 复制、转录翻译，再加 RNA 复制与逆转录两条虚线',
    '按模板、酶和产物逐项配对',
    '结合病毒类型或抑制剂作用位点定位过程'
  ]),
  'P206-EXAM-0115': Object.freeze([
    '先认来源：减数分裂后期自由组合、四分体交叉互换、转化或基因工程',
    '判断题干是否产生新基因或新基因型',
    '排除受精作用中雌雄配子的随机结合'
  ]),
  'P206-EXAM-0134': Object.freeze([
    '先认实例：拟态、器官退化、抗药性上升等',
    '按“变异在前、自然选择在后、遗传积累”解释形成过程',
    '再检查适应是否具有相对性'
  ]),
  'P206-EXAM-0154': Object.freeze([
    '先读图：膜电位曲线、突触示意图还是反射弧路径',
    '区分兴奋的传导（膜电位/递质）与感觉形成（大脑皮层）',
    '用递质只能由突触前膜释放解释单向传递'
  ]),
  'P206-EXAM-0196': Object.freeze([
    '先读流程图或案例，明确要解决的环境与资源问题',
    '按自生、循环、协调、整体四项原理对照具体措施',
    '从社会—经济—自然复合系统与承载力评价方案'
  ]),
  'P206-EXAM-0208': Object.freeze([
    '先分抵抗力稳定性还是恢复力稳定性',
    '按组分多少与营养结构复杂程度比较高低',
    '检查极端环境等例外，不把两类稳定性简单当反比'
  ]),
  'P206-EXAM-0218': Object.freeze([
    '先定生态位内涵：空间位置、占用资源及与其他物种的关系',
    '读分布表或共培养曲线，判断生态位重叠或分化',
    '用重叠越强竞争越激烈、分化可共存解释结果'
  ]),
  'P206-EXAM-0222': Object.freeze([
    '先区分灭菌与消毒的达标边界',
    '按对象选法：接种环灼烧、培养基高压蒸汽、玻璃器皿干热',
    '操作者双手只消毒，酒精棉球擦桌面属消毒'
  ]),
  'P206-EXAM-0223': Object.freeze([
    '先卡消毒定义：只杀一部分微生物，不要求杀灭芽孢孢子',
    '对照器材与场景挑出消毒而非灭菌的操作',
    '说明操作目的并指出遗漏步骤'
  ]),
  'P206-EXAM-0244': Object.freeze([
    '先选胚胎时期：桑葚胚或囊胚',
    '囊胚分割时把内细胞团均等分割',
    '区分同卵多胎遗传物质相同与环境造成的表现差异'
  ])
});

export function buildEssence(r) {
  const f = r.fields || {};
  const steps = (f.steps || []).map((x) => x.text);
  const curated = CURATED_PATHS[r.id];
  const path = steps.length ? steps : (curated ? curated.slice() : []);
  const pathSource = steps.length ? 'steps' : (curated ? 'curated' : 'gap');
  const angles = (f.angles || []).map((x) => x.text);
  const traps = (f.pitfalls || []).map((x) => x.text);
  const mothers = (f.motherQuestions || []).map((x) => x.text);
  const examples = (f.examples || []).map((x) => x.text);
  const essence = !path.length
    ? `考「${r.name}」：原卡缺解题步骤与可用兜底，需要回源补讲，不能编造路径。`
    : path.length === 1
      ? `考「${r.name}」，本质就抓这一个动作：${path[0]}。`
      : `考「${r.name}」，本质就抓这条链：${path.join(' → ')}。`;
  return {
    essence,
    path,
    pathSource,
    angles,
    traps,
    mothers,
    examples,
    hasSteps: steps.length > 0,
    curatedFallback: pathSource === 'curated',
    exampleMissing: examples.length === 0
  };
}

const CN_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];

function trimTail(s) {
  return String(s || '').trim().replace(/[。；;，,、\s]+$/u, '');
}

function joinClauses(arr, sep = '；') {
  const list = (arr || []).map(trimTail).filter(Boolean);
  return list.length ? list.join(sep) + '。' : '';
}

export function buildLectureScript(r) {
  const e = buildEssence(r);
  const name = r.name || '';
  if (!e.path.length) {
    const only = `这一条考法叫「${name}」。原卡缺解题步骤与可用判断主线，需要回源补讲，不能编造路径。`;
    return { paragraphs: [{ label: '缺口', text: only }], text: `【缺口】${only}`, chars: [...only].length, pathSource: 'gap', exampleMissing: e.exampleMissing };
  }
  const essenceBody = e.essence.replace(/^考「[^」]+」，?/u, '');
  const stepsText = e.path.map((s, i) => `第${CN_NUM[i + 1] || i + 1}步，${trimTail(s)}`).join('；') + '。';
  const curatedTail = e.pathSource === 'curated' ? '（说明：原卡缺解题步骤，这条主线是据原卡考察方向与易错点整理的，不冒充原文。）' : '';
  const trapLead = e.traps.length > 1 ? `主要有${CN_NUM[e.traps.length] || e.traps.length}个坑` : '最要防的是';
  const examplesText = e.examples.length
    ? `原卡给的示例片段：${joinClauses(e.examples)}`
    : '原卡没给示例，我不补写假例；你拿上面的母题题干，照着破题主线默走一遍。';
  const paragraphs = [
    { label: '本质', text: `这一条考法叫「${name}」。先说本质：${essenceBody}` },
    { label: '题面怎么认', text: `题面怎么认？${joinClauses(e.angles)}看到这些信号，就往「${name}」上想。` },
    { label: '破题怎么走', text: `破题怎么走？${e.path.length === 1 ? '只有一个动作' : `按顺序走这${CN_NUM[e.path.length] || e.path.length}步`}：${stepsText}${curatedTail}` },
    { label: '哪里会丢分', text: `哪里会丢分？${trapLead}：${joinClauses(e.traps)}做完回头对照一遍，别在这些地方丢分。` },
    { label: '母题怎么问', text: `母题怎么问？${joinClauses(e.mothers)}${examplesText}` },
    { label: '收束', text: `最后收束成一句：${e.essence}` },
  ];
  const text = paragraphs.map((p) => `【${p.label}】${p.text}`).join('\n');
  return {
    paragraphs,
    text,
    chars: [...text].length,
    pathSource: e.pathSource,
    exampleMissing: e.exampleMissing,
  };
}

export function summarizeLectures(records) {
  const lengths = [];
  const stats = { total: records.length, withScript: 0, gap: 0, curatedNote: 0, exampleMissing: 0, minChars: null, maxChars: 0, maxCharsId: null, medianChars: 0, paragraphs6: 0 };
  for (const r of records) {
    const l = buildLectureScript(r);
    if (l.chars > 0) stats.withScript++;
    if (l.pathSource === 'gap') stats.gap++;
    if (l.pathSource === 'curated') stats.curatedNote++;
    if (l.exampleMissing) stats.exampleMissing++;
    if (l.paragraphs.length === 6) stats.paragraphs6++;
    lengths.push(l.chars);
    if (stats.minChars === null || l.chars < stats.minChars) stats.minChars = l.chars;
    if (l.chars > stats.maxChars) { stats.maxChars = l.chars; stats.maxCharsId = r.id; }
  }
  lengths.sort((a, b) => a - b);
  stats.medianChars = lengths.length ? lengths[Math.floor(lengths.length / 2)] : 0;
  return stats;
}

export function summarizeEssence(records) {
  const stats = {
    total: records.length,
    withEssence: 0,
    withPath: 0,
    fromSteps: 0,
    curatedFallback: 0,
    gap: 0,
    withAngles: 0,
    withTraps: 0,
    withMothers: 0,
    examplesMissing: 0,
    maxEssenceLength: 0,
    maxEssenceId: null
  };
  for (const r of records) {
    const e = buildEssence(r);
    if (e.essence && e.essence.trim()) stats.withEssence++;
    if (e.path.length) stats.withPath++;
    if (e.pathSource === 'steps') stats.fromSteps++;
    else if (e.pathSource === 'curated') stats.curatedFallback++;
    else stats.gap++;
    if (e.angles.length) stats.withAngles++;
    if (e.traps.length) stats.withTraps++;
    if (e.mothers.length) stats.withMothers++;
    if (e.exampleMissing) stats.examplesMissing++;
    const len = [...e.essence].length;
    if (len > stats.maxEssenceLength) { stats.maxEssenceLength = len; stats.maxEssenceId = r.id; }
  }
  return stats;
}