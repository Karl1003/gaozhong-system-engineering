// P-209 · 考法讲透层：v3.1 直击本质——知识坐标（原卡体系定位/边界）+ 名师本质句 + 原卡步骤主线
import { applyCuration, effectiveName, authorityCore } from './curation.mjs';

export const LEVEL_ORDER = Object.freeze(['必掌握', '掌握', '了解']);
export const LEVEL_CLASS = Object.freeze({ '必掌握': 'must', '掌握': 'master', '了解': 'know' });
export const LEVEL_HINT = Object.freeze({
  '必掌握': '必掌握层：必考核心，必须会判断、会写步骤，丢分即伤总分。',
  '掌握': '掌握层：常考题型，要能独立讲清并做对常规题。',
  '了解': '了解层：知道是什么、认得出、会和相邻概念辨析即可，不要求展开证明。'
});
export const LEVEL_CLOSING = Object.freeze({
  '必掌握': '这一条在必掌握层：必考核心，必须会判断、会写步骤，按破题主线一步一步落到纸上。',
  '掌握': '这一条在掌握层：常考题型，能独立讲清并做对常规题，先吃透主线再练变式。',
  '了解': '这一条在了解层：知道是什么、认得出、会和相邻概念辨析即可，不要求展开证明，记牢边界句。'
});
export const LEVEL_QUIZ = Object.freeze({
  '必掌握': Object.freeze({
    line: '必掌握层达标：本质说清 + 步骤写全 + 易错点说准，三条都过才算讲出。',
    prompts: Object.freeze(['本质抓什么？用一句话说清。', '题面出现什么信号，要想到它？', '破题分几步？每一步的关键和易错点是什么？']),
    rubric: Object.freeze(['本质说清：一句话点明「是什么、为什么」', '步骤写全：能按破题主线说出全部步骤', '易错说准：能指出至少一个易错点或母题信号'])
  }),
  '掌握': Object.freeze({
    line: '掌握层达标：讲清本质 + 认出信号 + 做对常规题，三条都过才算讲出。',
    prompts: Object.freeze(['本质抓什么？用一句话说清。', '题面出现什么信号，要想到它？', '常规题按什么步骤做？哪一步最容易错？']),
    rubric: Object.freeze(['本质说清：一句话点明「是什么、为什么」', '信号认出：说到题面关键词就能想到它', '常规题做对：能说出完整常规步骤'])
  }),
  '了解': Object.freeze({
    line: '了解层达标：知道是什么 + 认得出 + 会和相邻概念辨析即可，不要求展开证明。',
    prompts: Object.freeze(['它是什么？用一句话说清。', '题面出现什么词时，要能认出它？', '它和最容易混的相邻概念怎么区分？']),
    rubric: Object.freeze(['是什么：一句话说出定义或核心特征', '认得出：看到题面关键词能认出它', '会辨析：能说出与相邻概念的一条边界'])
  })
});

export function levelOf(r) {
  const v = String(r.original?.value || '');
  const explicit = v.match(/(?:掌握)?层级\s*[:：=＝]\s*(必掌握|次掌握|选掌握|掌握|了解|理解|熟悉|应用|拓展)/);
  if (explicit) return explicit[1];
  const re = /(?:^|[。；;])\s*(必掌握|次掌握|选掌握|掌握|了解|理解|熟悉|应用|拓展)(?:层)?\s*(?:——|—)/g;
  let lv = '';
  for (const m of v.matchAll(re)) lv = m[1];
  if (lv) return lv;
  const tail = v.match(/(必掌握|次掌握|选掌握|掌握|了解|理解|熟悉|应用|拓展)(?:层)?\s*[。.]?\s*$/);
  return tail ? tail[1] : '未标';
}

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

export function buildCoordinate(r) {
  const raw = String(r.original?.value || '').trim();
  const parts = [];
  for (let piece of raw.split(/[。；]/)) {
    piece = piece.trim();
    if (!piece) continue;
    const m = piece.match(/^(前置.*?)[，,]\s*(后继.*)$/);
    if (m) parts.push(m[1], m[2]);
    else parts.push(piece);
  }
  const out = { loc: '', prior: '', next: '', boundary: '', level: '', extra: '' };
  for (const p of parts) {
    if (/^前置/.test(p)) { out.prior = out.prior ? out.prior + '；' + p : p; continue; }
    if (/^后继/.test(p)) { out.next = out.next ? out.next + '；' + p : p; continue; }
    if (/^与.*边界[=＝]/.test(p)) { out.boundary = out.boundary ? out.boundary + '；' + p : p; continue; }
    if (/^(必掌握|掌握|了解|选掌握|次掌握|理解|熟悉|应用|拓展)/.test(p) && out.loc) { out.level = out.level ? out.level + '；' + p : p; continue; }
    if (!out.loc) { out.loc = p; continue; }
    out.extra = out.extra ? out.extra + '；' + p : p;
  }
  if (out.extra) {
    if (out.boundary) out.boundary += '；' + out.extra;
    else if (/^(必掌握|掌握|了解|理解|熟悉|应用|拓展)/.test(out.extra)) out.level = out.level ? out.level + '；' + out.extra : out.extra;
    else out.boundary = out.extra;
  }
  return { loc: out.loc, prior: out.prior, next: out.next, boundary: out.boundary, level: out.level, raw };
}

function parseBoundaryClause(raw) {
  const text = String(raw || '').trim();
  const starts = text.match(/(?:与|和)[^。；;]{0,40}?(?:边界|差异|区别)\s*[=＝]/);
  if (!starts || starts.index < 0) return null;
  const rest = text.slice(starts.index);
  const end = rest.indexOf('。');
  const sentence = (end >= 0 ? rest.slice(0, end) : rest).trim();
  const eq = sentence.search(/[=＝]/);
  if (eq < 0) return null;
  const left = sentence.slice(0, eq).trim();
  const right = sentence.slice(eq + 1).trim();
  if (right.length < 6) return null;
  return { raw: sentence, left, right };
}

export function buildSourceMeaning(r) {
  const raw = String(r.original?.value || '').trim();
  const b = parseBoundaryClause(raw);
  if (b) return { raw: b.raw, text: b.raw, left: b.left, right: b.right, source: 'boundary' };
  const lead = raw.split(/[。；]/)[0]?.trim() || '';
  return { raw: lead, text: lead, left: '', right: lead, source: lead ? 'lead' : 'gap' };
}

function spoken(s) {
  return String(s || '').trim().replace(/\s*[=＝]\s*/g, '：');
}

export function buildEssence(r) {
  const rr = applyCuration(r);
  const f = rr.fields || {};
  const name = effectiveName(rr);
  const steps = (f.steps || []).map((x) => x.text);
  const curated = CURATED_PATHS[r.id];
  const path = steps.length ? steps : (curated ? curated.slice() : []);
  const pathSource = steps.length ? 'steps' : (curated ? 'curated' : 'gap');
  const angles = (f.angles || []).map((x) => x.text);
  const traps = (f.pitfalls || []).map((x) => x.text);
  const mothers = (f.motherQuestions || []).map((x) => x.text);
  const examples = (f.examples || []).map((x) => x.text);
  const core = authorityCore(r);
  const source = buildSourceMeaning(r);
  const essence = !path.length
    ? `考「${name}」：原卡缺解题步骤与可用兜底，需要回源补讲，不能编造路径。`
    : path.length === 1
      ? `考「${name}」，本质就抓这一个动作：${path[0]}。`
      : `考「${name}」，本质就抓这条链：${path.join(' → ')}。`;
  const oneLine = core || source.text || essence;
  return {
    essence,
    oneLine,
    core,
    name,
    coord: buildCoordinate(r),
    sourceMeaning: source.text,
    sourceMeaningRaw: source.raw,
    sourceMeaningSource: source.source,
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
  const name = e.name || '';
  const lv = levelOf(r);
  const closing = LEVEL_CLOSING[lv] || '';
  if (!e.path.length) {
    const only = `这一条考法叫「${name}」。原卡缺解题步骤与可用判断主线，需要回源补讲，不能编造路径。`;
    return { paragraphs: [{ label: '缺口', text: only }], text: `【缺口】${only}`, chars: [...only].length, pathSource: 'gap', exampleMissing: e.exampleMissing, level: lv, levelClosing: false };
  }
  const essenceBody = e.essence.replace(/^考「[^」]+」，?/u, '');
  const srcSpoken = spoken(e.sourceMeaning);
  const stepsText = e.path.map((s, i) => `第${CN_NUM[i + 1] || i + 1}步，${trimTail(s)}`).join('；') + '。';
  const curatedTail = e.pathSource === 'curated' ? '（说明：原卡缺解题步骤，这条主线是据原卡考察方向与易错点整理的，不冒充原文。）' : '';
  const trapLead = e.traps.length > 1 ? `主要有${CN_NUM[e.traps.length] || e.traps.length}个坑` : '最要防的是';
  const examplesText = e.examples.length
    ? `原卡给的示例片段：${joinClauses(e.examples)}`
    : '原卡没给示例，我不补写假例；你拿上面的母题题干，照着破题主线默走一遍。';
  const essenceText = e.core
    ? `这一条考法叫「${name}」。直击本质：${e.core}${srcSpoken ? `原卡怎么划边界：${srcSpoken}` : ''}原卡的破题主线是：${essenceBody}`
    : `这一条考法叫「${name}」。先说本质：${srcSpoken ? `原卡用一句话划清它的边界——${srcSpoken}。落到做题上，` : ''}原卡的破题主线是：${essenceBody}`;
  const paragraphs = [
    { label: '本质', text: essenceText },
    { label: '题面怎么认', text: `题面怎么认？${joinClauses(e.angles)}看到这些信号，就往「${name}」上想。` },
    { label: '破题怎么走', text: `破题怎么走？${e.path.length === 1 ? '只有一个动作' : `按顺序走这${CN_NUM[e.path.length] || e.path.length}步`}：${stepsText}${curatedTail}` },
    { label: '哪里会丢分', text: `哪里会丢分？${trapLead}：${joinClauses(e.traps)}做完回头对照一遍，别在这些地方丢分。` },
    { label: '母题怎么问', text: `母题怎么问？${joinClauses(e.mothers)}${examplesText}` },
    { label: '收束', text: (e.core ? `最后收束成一句：${e.core}` : (srcSpoken ? `最后收束成一句：${srcSpoken}` : `最后收束成一句：${e.essence}`)) + (closing ? ` ${closing}` : '') },
  ];
  const text = paragraphs.map((p) => `【${p.label}】${p.text}`).join('\n');
  const coord = e.coord;
  return {
    paragraphs,
    text,
    chars: [...text].length,
    pathSource: e.pathSource,
    exampleMissing: e.exampleMissing,
    authored: Boolean(e.core),
    sourceMeaning: Boolean(e.sourceMeaning),
    level: lv,
    levelClosing: Boolean(closing),
    coord: { loc: coord.loc, prior: coord.prior, next: coord.next, boundary: coord.boundary, level: coord.level },
  };
}

export function summarizeLectures(records) {
  const lengths = [];
  const stats = { total: records.length, withScript: 0, gap: 0, curatedNote: 0, exampleMissing: 0, authored: 0, withSourceMeaning: 0, withCoord: 0, coordBoundary: 0, minChars: null, maxChars: 0, maxCharsId: null, medianChars: 0, paragraphs6: 0, withLevelClosing: 0, closingByLevel: {} };
  for (const r of records) {
    const l = buildLectureScript(r);
    if (l.chars > 0) stats.withScript++;
    if (l.levelClosing) { stats.withLevelClosing++; stats.closingByLevel[l.level] = (stats.closingByLevel[l.level] || 0) + 1; }
    if (l.pathSource === 'gap') stats.gap++;
    if (l.pathSource === 'curated') stats.curatedNote++;
    if (l.exampleMissing) stats.exampleMissing++;
    if (l.authored) stats.authored++;
    if (l.sourceMeaning) stats.withSourceMeaning++;
    if (l.coord && l.coord.loc && l.coord.prior && l.coord.boundary) stats.withCoord++;
    if (l.coord && l.coord.boundary) stats.coordBoundary++;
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
    authored: 0,
    withSourceMeaning: 0,
    withCoord: 0,
    coordBoundary: 0,
    maxEssenceLength: 0,
    maxEssenceId: null
  };
  for (const r of records) {
    const e = buildEssence(r);
    if (e.essence && e.essence.trim()) stats.withEssence++;
    if (e.core) stats.authored++;
    if (e.sourceMeaning) stats.withSourceMeaning++;
    if (e.coord.loc && e.coord.prior && e.coord.next) stats.withCoord++;
    if (e.coord.boundary) stats.coordBoundary++;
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