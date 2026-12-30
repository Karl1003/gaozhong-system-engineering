// P-206 抽取器 v0.3 草案（只读演练副本；由 回执/P-206/pipeline-v0.2.mjs 复制并实现 plan.json R1–R4）
// R1 splitTopV02 增加方括号配平；R2 常见易错是 dunhao 分支含分号时优先按分号切；
// R3 源锚定步骤保护表（按 cardId 断言锚串存在）；R4 源锚定 examples 修订表（断言子串/≤120）。
// 注：仅草案层，不改官方 回执/P-206/pipeline-v0.2.mjs；解冻后正式化见 apply-runbook-v03.md。
// 两条规则：① splitTop 仅对「当前串内成对配平」的括号/引号计深度（修 SX-GN-023 `(0,1]`）；
//           ② 抽取后对 >120 字切片按顶层「，；」切、仍超再按顶层「、」切；仍超才标 longSlice:true，不硬截断。
// 旁挂不改旧字段：只读 content/knowledge 源卡，original 逐字副本；导出函数可被 import；CLI 默认 dry-run，--write 才写本目录
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const EXTRACTOR_VERSION = 'v0.3-draft';
export const SCHEMA_ID = 'shouzhong/p206/exam-method/v0.1';
export const LONG_SLICE_THRESHOLD = 120;
export const BUILD_DATE = '2026-12-30';
const SLICE_FIELDS = ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples'];

// ===== R3/R4 源锚定保护表（与 plan.json pipelineRules 完全一致；仅草案层） =====
export const STEP_PROTECT_ANCHORS = {
  'WL-GN-359': ['抓住「受力→应变片形变→电阻率（或阻值）改变→电信号输出」这条链，即压阻效应的本质是应力引起电阻变化'],
  'YW-B02-09': ['按该文体的答题角度组织答案：散文抓形散神聚与情思，小说抓人物情节环境，戏剧抓冲突与台词动作']
};
export const EXAMPLE_REVISIONS = {
  'SX-GN-002': ['以给定区间与端点函数值符号的表格或数值为载体，多出现在「用二分法求方程近似解」的选择题与填空题中'],
  'SX-GN-007': ['以区间端点函数值乘积的符号、结合图象连续性的判断为载体，常设为「函数 f(x)=…的零点所在区间是」的选择题，或在解答题中作为确定初始区间的一步'],
  'HX-GN-003': [
    '以「下列物质属于（或不属于）电解质」的选项表述、导电性实验的装置图（干燥NaCl固体、熔融KNO₃、盐酸、蔗糖溶液对比灯泡亮度）以及电离方程式书写为载体',
    '实验题中要求解释「固态不导电而熔融导电」的原因'
  ],
  'SW-GN-008': ['以选择题选项表述为载体，典型问法是给出 C、Fe、Zn、Mg、Ca、B 等元素列表要求划分大量元素与微量元素，也以填空要求写出细胞中含量最多的四种元素出现'],
  'SX-GN-063': ['以「用五点法作出 y=Asin(ωx+φ) 在一个周期内的简图」的解答题、以及由图读五点的选择题为载体'],
  'SX-GN-019': ['作为函数建模与统计题的情境量出现——题干给出收入、消费、投资的时间序列数据，要求在解答题中写出函数关系式、求平均变化率或作简单预测'],
  'WL-GN-012': ['以 F–x 图像（过原点直线）、弹簧串联与并联、弹簧测力计读数、加速度计情境为载体'],
  'WL-GN-017': ['以 v-t 图像（倾斜直线）、先加速后匀速再减速的多过程、追及相遇情境为载体'],
  'WL-GN-020': ['以打点计时器或光电门测 g 的数据表、g 随高度与纬度变化、天体表面 g 的题干为载体'],
  'WL-GN-049': ['以两力（或三力）合成的作图与计算题、给出夹角求合力大小、多个力依次合成的矢量图为载体']
};

const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
export const isSub = (hay, needle) => {
  const n = norm(needle);
  return n.length > 0 && norm(hay).includes(n);
};
export const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

export function listSourceFiles(ws) {
  const dir = path.join(ws, 'content/knowledge/boards');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => 'content/knowledge/boards/' + f);
  files.push('content/knowledge/unassigned.json');
  return files;
}
export function hashSourceFiles(ws) {
  const out = {};
  for (const rel of listSourceFiles(ws)) {
    const buf = fs.readFileSync(path.join(ws, rel));
    out[rel] = { bytes: buf.length, sha256: sha256(buf) };
  }
  return out;
}
export function loadSourceCards(ws) {
  const map = new Map();
  const dir = path.join(ws, 'content/knowledge/boards');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const c of j.cards || []) map.set(c.id, { file: 'content/knowledge/boards/' + f, subject: j.board.subject, boardId: j.board.id, card: c });
  }
  const un = JSON.parse(fs.readFileSync(path.join(ws, 'content/knowledge/unassigned.json'), 'utf8'));
  for (const c of un.cards || []) map.set(c.id, { file: 'content/knowledge/unassigned.json', subject: '未分科', boardId: 'unassigned', card: c });
  return map;
}
export function listPopulation(ws) {
  const out = [];
  const dir = path.join(ws, 'content/knowledge/boards');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const c of j.cards || []) {
      const ga = String(c.gsrc?.gaokao ?? '');
      if (ga.length > 150) out.push({ file: 'content/knowledge/boards/' + f, subject: j.board.subject, boardId: j.board.id, card: c });
    }
  }
  const un = JSON.parse(fs.readFileSync(path.join(ws, 'content/knowledge/unassigned.json'), 'utf8'));
  for (const c of un.cards || []) {
    const ga = String(c.gsrc?.gaokao ?? '');
    if (ga.length > 150) out.push({ file: 'content/knowledge/unassigned.json', subject: '未分科', boardId: 'unassigned', card: c });
  }
  return out;
}

// ===== v0.3 规则①（含 R1）：括号/引号配平感知的顶层切分（增加方括号 [ ]） =====
export function splitTopV02(s, seps) {
  const pairs = [['（', '）'], ['(', ')'], ['「', '」'], ['“', '”'], ['《', '》'], ['【', '】'], ['[', ']']];
  const tracked = new Set();
  const closes = new Set();
  for (const [o, c] of pairs) {
    const co = s.split(o).length - 1;
    const cc = s.split(c).length - 1;
    if (co > 0 && co === cc) { tracked.add(o); closes.add(c); }
  }
  const out = [];
  let cur = '';
  let depth = 0;
  for (const ch of s) {
    if (tracked.has(ch)) depth++;
    else if (closes.has(ch)) depth = Math.max(0, depth - 1);
    if (depth === 0 && seps.includes(ch)) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

// ===== v0.2 规则②：≤120 字切分（保持原文逐字子串；仍超才标 longSlice） =====
export function splitLongText(text, threshold = LONG_SLICE_THRESHOLD) {
  if (text.length <= threshold) return [{ text }];
  let parts = splitTopV02(text, '，,；;');
  parts = parts.flatMap((p) => (p.length > threshold ? splitTopV02(p, '、') : [p]));
  return parts.map((p) => (p.length > threshold ? { text: p, longSlice: true } : { text: p }));
}

function expandSlices(slices, threshold = LONG_SLICE_THRESHOLD) {
  const out = [];
  for (const s of slices || []) {
    if (s.text.length <= threshold) { out.push(s); continue; }
    for (const piece of splitLongText(s.text, threshold)) {
      const item = { text: piece.text, evidence: piece.text };
      if (piece.longSlice) item.longSlice = true;
      out.push(item);
    }
  }
  return out;
}

// ===== R3 辅助：顶层切分 + 源锚定保护区间（区间内不切） =====
export function splitTopV03Protected(s, seps, protectAnchors = []) {
  const pairs = [['（', '）'], ['(', ')'], ['「', '」'], ['“', '”'], ['《', '》'], ['【', '】'], ['[', ']']];
  const tracked = new Set();
  const closes = new Set();
  for (const [o, c] of pairs) {
    const co = s.split(o).length - 1;
    const cc = s.split(c).length - 1;
    if (co > 0 && co === cc) { tracked.add(o); closes.add(c); }
  }
  const spans = [];
  for (const anchor of protectAnchors) {
    const start = s.indexOf(anchor);
    if (start < 0) throw new Error('R3 anchor not in steps: ' + anchor.slice(0, 24));
    spans.push([start, start + anchor.length]);
  }
  const isProtected = (i) => spans.some(([a, b]) => i >= a && i < b);
  const out = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (tracked.has(ch)) depth++;
    else if (closes.has(ch)) depth = Math.max(0, depth - 1);
    if (depth === 0 && seps.includes(ch) && !isProtected(i)) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

// ===== v0.3 抽取算法（v0.2 基础上实现 R2/R3/R4；返回重切前原始切片） =====
export function extractRawV03(ga, opts = {}) {
  const cardId = opts.cardId || null;
  const stepAnchors = (cardId && STEP_PROTECT_ANCHORS[cardId]) ? STEP_PROTECT_ANCHORS[cardId] : [];
  for (const anchor of stepAnchors) {
    if (!ga.includes(anchor)) throw new Error('R3 anchor missing in ga: ' + cardId + ' :: ' + anchor.slice(0, 24));
  }
  const splitTop = splitTopV02;
  const sentences = splitTop(ga, '。');
  const steps = [];
  const pitfalls = [];
  const introClauses = [];
  sentences.forEach((sent, si) => {
    const cls = splitTop(sent, '；');
    let state = 'intro';
    const buf = { steps: '', pit: '', pitMode: null };
    for (const c of cls) {
      if (c.includes('关键一步是')) {
        state = 'steps';
        buf.steps += c.slice(c.indexOf('关键一步是') + 5).replace(/^[\s，,：:]/, '');
        continue;
      }
      if (c.includes('常见易错是')) {
        state = 'pit';
        buf.pit += c.slice(c.indexOf('常见易错是') + 5).replace(/^[\s，,：:]/, '');
        buf.pitMode = buf.pitMode || 'dunhao';
        continue;
      }
      if (c.includes('易错：') || c.includes('易错:')) {
        state = 'pit';
        buf.pit += c.slice(c.search(/易错[：:]/) + 3).replace(/^[\s，,：:]/, '');
        buf.pitMode = buf.pitMode || 'clause';
        continue;
      }
      if (c.includes('易错在')) {
        state = 'pit';
        buf.pit += c.slice(c.indexOf('易错在') + 3).replace(/^[\s，,：:]/, '');
        buf.pitMode = buf.pitMode || 'clause';
        continue;
      }
      if (c.startsWith('边界：') || c.startsWith('边界:')) {
        state = 'pit';
        buf.pit += c.replace(/^边界[：:]\s*/, '');
        buf.pitMode = buf.pitMode || 'clause';
        continue;
      }
      if (state === 'steps') buf.steps += '；' + c;
      else if (state === 'pit') buf.pit += '；' + c;
      else if (si === 0 || c.includes('题型')) introClauses.push(c);
    }
    if (buf.steps) {
      for (const p of (stepAnchors.length ? splitTopV03Protected(buf.steps, '，,；', stepAnchors) : splitTop(buf.steps, '，,；'))) {
        const t = p.replace(/^(再|并|然后|最后|先)/, '').trim();
        if (t) steps.push({ text: t, evidence: t });
      }
    }
    if (buf.pit) {
      const parts = buf.pitMode === 'dunhao'
        ? (buf.pit.includes('；') ? splitTop(buf.pit, '；') : splitTop(buf.pit, '、'))
        : buf.pit.split(/[；;]/).flatMap((x) => x.split(/，以及/));
      for (const p of parts) {
        const t = p.trim();
        if (t.length >= 2) pitfalls.push({ text: t, evidence: t });
      }
    }
  });

  const typeClause = introClauses.find((c) => c.includes('题型'));
  const carrier = introClauses.filter((c) => c !== typeClause).slice(0, 2);
  const ang = [...carrier, typeClause].filter(Boolean).filter((x) => x.length >= 4);
  const angles = (ang.length ? ang : introClauses.slice(0, 1)).map((t) => ({ text: t, evidence: t }));

  const qs = [];
  const qre = /「[^「」]{2,80}」|“[^“”]{2,80}”/g;
  let m;
  while ((m = qre.exec(ga))) {
    const inner = m[0].slice(1, -1).trim();
    if (inner.length >= 2 && (/[？?]/.test(inner) || /(下列|什么|正确的是|不正确|多少|哪|求|若|设|是否|如何|能否|为什么|几|哪些)/.test(inner))) {
      qs.push({ text: inner, evidence: m[0] });
    }
  }
  let motherQuestions = qs.slice(0, 2);
  if (!motherQuestions.length) {
    const tc = splitTop(sentences[0] || ga, '；').find((c) => c.includes('题干'));
    if (tc) motherQuestions = [{ text: tc, evidence: tc }];
    else if (introClauses[0]) motherQuestions = [{ text: introClauses[0], evidence: introClauses[0] }];
  }

  let examples = null;
  if (cardId && EXAMPLE_REVISIONS[cardId]) {
    const targets = EXAMPLE_REVISIONS[cardId];
    for (const t of targets) {
      if (!ga.includes(t)) throw new Error('R4 anchor missing in ga: ' + cardId + ' :: ' + t.slice(0, 24));
      if (t.length > LONG_SLICE_THRESHOLD) throw new Error('R4 target >120: ' + cardId);
    }
    examples = targets.map((t) => ({ text: t, evidence: t }));
  } else {
    const ex = [];
    for (const c of introClauses) {
      for (const f of splitTop(c, '，,、')) {
        if (f.length >= 4 && /(「|“|如|例|情境|图|表|数据)/.test(f)) ex.push(f);
      }
    }
    examples = ex.slice(0, 3).map((t) => ({ text: t, evidence: t }));
  }
  return { angles, steps, pitfalls, motherQuestions, examples };
}

// ===== v0.3 抽取入口（兼容 build-exam-structured 的 buildRecord 调用） =====
export function extractFieldsV03(ga, opts = {}, threshold = LONG_SLICE_THRESHOLD) {
  if (typeof opts === 'number') { threshold = opts; opts = {}; }
  const raw = extractRawV03(ga, opts);
  const angles = raw.angles;
  const steps = raw.steps;
  const pitfalls = raw.pitfalls;
  const motherQuestions = raw.motherQuestions;
  const examples = raw.examples;
  // v0.2 规则②：对超 120 字切片重切
  const fields = {
    angles: expandSlices(angles, threshold),
    steps: expandSlices(steps, threshold),
    template: null,
    pitfalls: expandSlices(pitfalls, threshold),
    motherQuestions: expandSlices(motherQuestions, threshold),
    examples: expandSlices(examples, threshold)
  };
  if (fields.steps.length >= 1) {
    const parts = fields.steps.map((s) => s.text);
    fields.template = { text: parts.join(' → '), parts };
  } else {
    fields.stepsMissingReason = '原文无「关键一步是」步骤句；不补写步骤';
  }
  if (!fields.pitfalls.length) fields.pitfallsMissingReason = '原文无「常见易错」或「易错/边界」段；不编造';
  if (!fields.motherQuestions.length) fields.motherQuestionsMissingReason = '原文无引号题干且无「题干」分句；不自造母题';
  if (!fields.examples.length) fields.examplesMissingReason = '原文未列举具体示例片段；不补写';
  return fields;
}

export const extractFieldsV02 = extractFieldsV03;
export const extractRawV02 = extractRawV03;

// ===== 同 check-pilot 口径的字段门禁 =====
export function validateFields(fields, ga, g, threshold = LONG_SLICE_THRESHOLD) {
  const fails = [];
  const corpus = [ga, g?.value ?? '', g?.note ?? '', g?.src_name ?? '', g?.src_type ?? ''].join('\n');
  if (!Array.isArray(fields.angles) || fields.angles.length < 1) fails.push('angles 为空');
  for (const k of SLICE_FIELDS) {
    for (const s of fields[k] || []) {
      if (!s || typeof s.text !== 'string' || s.text.trim().length < 2) fails.push(k + ' text 空');
      if (!s || typeof s.evidence !== 'string' || s.evidence.trim().length < 2) fails.push(k + ' evidence 空');
      if (s && typeof s.text === 'string' && !isSub(corpus, s.text)) fails.push(k + ' text 非原文子串');
      if (s && typeof s.evidence === 'string' && !isSub(corpus, s.evidence)) fails.push(k + ' evidence 非原文子串');
      if (s && typeof s.text === 'string' && s.text.length > threshold && s.longSlice !== true) fails.push(k + ' 超120未标longSlice');
    }
  }
  const steps = fields.steps || [];
  if (!steps.length) {
    if (!(typeof fields.stepsMissingReason === 'string' && fields.stepsMissingReason.length >= 4)) fails.push('steps=[] 缺 stepsMissingReason');
    if (fields.template !== null) fails.push('steps=[] 但 template 非 null');
  } else {
    const tp = fields.template;
    if (!tp || typeof tp.text !== 'string' || !Array.isArray(tp.parts) || tp.parts.length < 1) fails.push('template 缺 text/parts');
    else {
      if (tp.text !== tp.parts.join(' → ')) fails.push('template.text !== parts.join( → )');
      if (tp.parts.length !== steps.length) fails.push('template.parts 长度 !== steps 数');
      if (tp.parts.some((p) => typeof p !== 'string' || !p.length || !isSub(corpus, p))) fails.push('template.parts 含非原文子串/空');
      if (tp.parts.some((p, i) => p !== steps[i].text)) fails.push('template.parts !== steps[].text');
    }
  }
  if (!(fields.pitfalls || []).length && !(typeof fields.pitfallsMissingReason === 'string' && fields.pitfallsMissingReason.length >= 4)) fails.push('pitfalls=[] 缺 pitfallsMissingReason');
  if (!(fields.motherQuestions || []).length && !(typeof fields.motherQuestionsMissingReason === 'string' && fields.motherQuestionsMissingReason.length >= 4)) fails.push('motherQuestions=[] 缺 motherQuestionsMissingReason');
  if (!(fields.examples || []).length && !(typeof fields.examplesMissingReason === 'string' && fields.examplesMissingReason.length >= 4)) fails.push('examples=[] 缺 examplesMissingReason');
  if (ga.length <= 150) fails.push('gaokao<=150');
  return fails;
}

// ===== 记录构造（与 v0.1 pilot 记录结构一致） =====
export function buildRecord(slot, hit, threshold = LONG_SLICE_THRESHOLD) {
  const c = hit.card;
  const g = c.gsrc || {};
  const ga = String(g.gaokao ?? '');
  return {
    schema: SCHEMA_ID,
    id: 'P206-EXAM-' + String(slot).padStart(4, '0'),
    cardId: c.id,
    name: c.disp_name,
    subject: hit.subject,
    boardId: hit.boardId,
    source: {
      file: hit.file,
      cardId: c.id,
      field: 'gsrc.gaokao',
      anchor: c.anchor ?? '',
      disp: c.disp ?? '',
      src_type: g.src_type ?? '',
      src_name: g.src_name ?? '',
      note: g.note ?? ''
    },
    original: {
      gaokao: ga,
      value: g.value ?? '',
      note: g.note ?? '',
      src_type: g.src_type ?? '',
      src_name: g.src_name ?? ''
    },
    flags: {
      noKeyStepPhrase: !ga.includes('关键一步是'),
      noCommonPitfallPhrase: !ga.includes('常见易错是'),
      noQuote: !ga.includes('「') && !ga.includes('“')
    },
    fields: extractFieldsV03(ga, { cardId: c.id }, threshold),
    reviewStatus: '待核'
  };
}

export function buildPilotFromSample(ws, sample) {
  const before = hashSourceFiles(ws);
  const cards = loadSourceCards(ws);
  const items = [];
  for (const s of sample.items) {
    const hit = cards.get(s.cardId);
    if (!hit) throw new Error('源卡缺失: ' + s.cardId);
    const ga = String(hit.card.gsrc?.gaokao ?? '');
    if (ga.length !== s.gaokaoLen) throw new Error('长度不一致: ' + s.cardId);
    items.push(buildRecord(s.slot, hit));
  }
  const after = hashSourceFiles(ws);
  const unchanged = JSON.stringify(before) === JSON.stringify(after);
  if (!unchanged) throw new Error('源文件发生变化，中止');
  const stats = { stepsMissing: 0, stepsSingle: 0, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 0, noKeyStepPhrase: 0, noCommonPitfallPhrase: 0, noQuote: 0, longSlice: 0 };
  for (const it of items) {
    if (!it.fields.steps.length) stats.stepsMissing += 1;
    if (it.fields.steps.length === 1) stats.stepsSingle += 1;
    if (!it.fields.pitfalls.length) stats.pitfallsMissing += 1;
    if (!it.fields.motherQuestions.length) stats.motherMissing += 1;
    if (!it.fields.examples.length) stats.examplesMissing += 1;
    if (it.flags.noKeyStepPhrase) stats.noKeyStepPhrase += 1;
    if (it.flags.noCommonPitfallPhrase) stats.noCommonPitfallPhrase += 1;
    if (it.flags.noQuote) stats.noQuote += 1;
    for (const k of SLICE_FIELDS) for (const s of it.fields[k]) if (s.longSlice) stats.longSlice += 1;
  }
  return { before, after, unchanged, items, stats };
}

// ===== CLI：默认 dry-run，--write 才写本目录 pilot-100.v0.2.draft.json =====
function runCli() {
  const HERE = path.dirname(fileURLToPath(import.meta.url));
  const WS = path.resolve(HERE, '../../../../../..');
  const ARGS = new Set(process.argv.slice(2));
  const WRITE = ARGS.has('--write');
  const SAMPLE_PATH = path.resolve(HERE, '../P206首棒-100卡试点/sample-100.json');
  const OUT_PATH = path.join(HERE, 'pilot-100.v0.2.draft.json');
  if (path.dirname(OUT_PATH) !== HERE) throw new Error('输出路径越界');
  const sample = JSON.parse(fs.readFileSync(SAMPLE_PATH, 'utf8'));
  const built = buildPilotFromSample(WS, sample);
  // 与 v0.1 pilot 对比
  let v01 = null;
  let diffs = null;
  try {
    v01 = JSON.parse(fs.readFileSync(path.resolve(HERE, '../P206首棒-100卡试点/pilot-100.draft.json'), 'utf8'));
    diffs = 0;
    for (let i = 0; i < Math.min(v01.items.length, built.items.length); i++) {
      if (JSON.stringify(v01.items[i]) !== JSON.stringify(built.items[i])) diffs += 1;
    }
    if (v01.items.length !== built.items.length) diffs = -1;
  } catch { /* ignore */ }
  const pilot = {
    schema: SCHEMA_ID,
    meta: {
      project: 'P-206',
      title: '100 卡考法结构化试点草案（抽取器 v0.2 候选产物）',
      version: '0.2.0-candidate',
      extractorVersion: EXTRACTOR_VERSION,
      buildDate: BUILD_DATE,
      mode: WRITE ? 'write' : 'dry-run',
      sampleFile: 'sample-100.json',
      recordCount: built.items.length,
      sourceHashesBefore: built.before,
      sourceHashesAfter: built.after,
      sourceHashesUnchanged: built.unchanged,
      v01ItemsDiff: diffs,
      extractionRule: 'v0.1 + 规则①括号配平感知 splitTop + 规则②>120 字切片按顶层 ，；→、 重切（不截断，仍超标 longSlice）',
      stats: built.stats
    },
    items: built.items
  };
  if (!WRITE) {
    console.log('pipeline-v0.2: DRY-RUN（未写文件；加 --write 才写 pilot-100.v0.2.draft.json）');
    console.log('records=' + built.items.length + ' sourceFiles=' + Object.keys(built.before).length + ' sourceHashesUnchanged=' + built.unchanged + ' v01ItemsDiff=' + diffs);
    console.log('stats=' + JSON.stringify(built.stats));
    return;
  }
  fs.writeFileSync(OUT_PATH, JSON.stringify(pilot, null, 2) + '\n', 'utf8');
  console.log('pipeline-v0.2: WROTE ' + path.basename(OUT_PATH) + ' bytes=' + fs.statSync(OUT_PATH).size);
  console.log('records=' + built.items.length + ' sourceFiles=' + Object.keys(built.before).length + ' sourceHashesUnchanged=' + built.unchanged + ' v01ItemsDiff=' + diffs);
  console.log('stats=' + JSON.stringify(built.stats));
}

const IS_CLI = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (IS_CLI) runCli();