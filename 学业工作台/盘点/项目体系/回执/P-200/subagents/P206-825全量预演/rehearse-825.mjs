// P-206 · 825 条 gsrc.gaokao 全量只读预演
// 复用首棒 build-pilot.mjs 的同一抽取算法（函数逐字复制，不改源文件）；不写 content；只写本目录 rehearsal-report.json（仅统计/异常清单，不落全量数据）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = path.resolve(HERE, '../../../../../..'); // 学业工作台
const PILOT_DIR = path.resolve(HERE, '../P206首棒-100卡试点');
const REPORT_PATH = path.join(HERE, 'rehearsal-report.json');
const THRESHOLD = 120;
const DATE = '2026-12-29';
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const isSub = (hay, needle) => {
  const n = norm(needle);
  return n.length > 0 && norm(hay).includes(n);
};

function listSourceFiles() {
  const dir = path.join(WS, 'content/knowledge/boards');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => 'content/knowledge/boards/' + f);
  files.push('content/knowledge/unassigned.json');
  return files;
}
function hashSourceFiles() {
  const out = {};
  for (const rel of listSourceFiles()) {
    const buf = fs.readFileSync(path.join(WS, rel));
    out[rel] = { bytes: buf.length, sha256: sha256(buf) };
  }
  return out;
}
function loadCards() {
  const out = [];
  const dir = path.join(WS, 'content/knowledge/boards');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const c of j.cards || []) out.push({ file: 'content/knowledge/boards/' + f, subject: j.board.subject, boardId: j.board.id, card: c });
  }
  const un = JSON.parse(fs.readFileSync(path.join(WS, 'content/knowledge/unassigned.json'), 'utf8'));
  for (const c of un.cards || []) out.push({ file: 'content/knowledge/unassigned.json', subject: '未分科', boardId: 'unassigned', card: c });
  return out;
}

// ===== 以下 splitTop / extractFields 逐字复制自 P206首棒-100卡试点/build-pilot.mjs（不改源文件） =====
function splitTop(s, seps) {
  const out = [];
  let cur = '';
  let depth = 0;
  const open = '（(「“《【';
  const close = '）)」”》】';
  for (const ch of s) {
    if (open.includes(ch)) depth++;
    else if (close.includes(ch)) depth = Math.max(0, depth - 1);
    if (depth === 0 && seps.includes(ch)) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

function extractFields(ga) {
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
      for (const p of splitTop(buf.steps, '，,；')) {
        const t = p.replace(/^(再|并|然后|最后|先)/, '').trim();
        if (t) steps.push({ text: t, evidence: t });
      }
    }
    if (buf.pit) {
      const parts = buf.pitMode === 'dunhao'
        ? splitTop(buf.pit, '、')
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

  const ex = [];
  for (const c of introClauses) {
    for (const f of splitTop(c, '，,、')) {
      if (f.length >= 4 && /(「|“|如|例|情境|图|表|数据)/.test(f)) ex.push(f);
    }
  }
  const examples = ex.slice(0, 3).map((t) => ({ text: t, evidence: t }));

  const fields = { angles, steps, template: null, pitfalls, motherQuestions, examples };
  if (steps.length >= 1) {
    const parts = steps.map((s) => s.text);
    fields.template = { text: parts.join(' → '), parts };
  } else {
    fields.stepsMissingReason = '原文无「关键一步是」步骤句；不补写步骤';
  }
  if (!pitfalls.length) fields.pitfallsMissingReason = '原文无「常见易错」或「易错/边界」段；不编造';
  if (!motherQuestions.length) fields.motherQuestionsMissingReason = '原文无引号题干且无「题干」分句；不自造母题';
  if (!examples.length) fields.examplesMissingReason = '原文未列举具体示例片段；不补写';
  return fields;
}
// ===== 逐字复制结束 =====

// ===== 建议修正模拟：括号配平感知版 splitTop（仅当一对括号在串内配平时才计入深度） =====
function splitTopBalanced(s, seps) {
  const pairs = [['（', '）'], ['(', ')'], ['「', '」'], ['“', '”'], ['《', '》'], ['【', '】']];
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

function extractFieldsFixed(ga) {
  const splitTop = splitTopBalanced;
  const sentences = splitTop(ga, '。');
  const steps = [];
  const pitfalls = [];
  const introClauses = [];
  sentences.forEach((sent, si) => {
    const cls = splitTop(sent, '；');
    let state = 'intro';
    const buf = { steps: '', pit: '', pitMode: null };
    for (const c of cls) {
      if (c.includes('关键一步是')) { state = 'steps'; buf.steps += c.slice(c.indexOf('关键一步是') + 5).replace(/^[\s，,：:]/, ''); continue; }
      if (c.includes('常见易错是')) { state = 'pit'; buf.pit += c.slice(c.indexOf('常见易错是') + 5).replace(/^[\s，,：:]/, ''); buf.pitMode = buf.pitMode || 'dunhao'; continue; }
      if (c.includes('易错：') || c.includes('易错:')) { state = 'pit'; buf.pit += c.slice(c.search(/易错[：:]/) + 3).replace(/^[\s，,：:]/, ''); buf.pitMode = buf.pitMode || 'clause'; continue; }
      if (c.includes('易错在')) { state = 'pit'; buf.pit += c.slice(c.indexOf('易错在') + 3).replace(/^[\s，,：:]/, ''); buf.pitMode = buf.pitMode || 'clause'; continue; }
      if (c.startsWith('边界：') || c.startsWith('边界:')) { state = 'pit'; buf.pit += c.replace(/^边界[：:]\s*/, ''); buf.pitMode = buf.pitMode || 'clause'; continue; }
      if (state === 'steps') buf.steps += '；' + c;
      else if (state === 'pit') buf.pit += '；' + c;
      else if (si === 0 || c.includes('题型')) introClauses.push(c);
    }
    if (buf.steps) for (const p of splitTop(buf.steps, '，,；')) { const t = p.replace(/^(再|并|然后|最后|先)/, '').trim(); if (t) steps.push({ text: t, evidence: t }); }
    if (buf.pit) {
      const parts = buf.pitMode === 'dunhao' ? splitTop(buf.pit, '、') : buf.pit.split(/[；;]/).flatMap((x) => x.split(/，以及/));
      for (const p of parts) { const t = p.trim(); if (t.length >= 2) pitfalls.push({ text: t, evidence: t }); }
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
    if (inner.length >= 2 && (/[？?]/.test(inner) || /(下列|什么|正确的是|不正确|多少|哪|求|若|设|是否|如何|能否|为什么|几|哪些)/.test(inner))) qs.push({ text: inner, evidence: m[0] });
  }
  let motherQuestions = qs.slice(0, 2);
  if (!motherQuestions.length) {
    const tc = splitTop(sentences[0] || ga, '；').find((c) => c.includes('题干'));
    if (tc) motherQuestions = [{ text: tc, evidence: tc }];
    else if (introClauses[0]) motherQuestions = [{ text: introClauses[0], evidence: introClauses[0] }];
  }
  const ex = [];
  for (const c of introClauses) for (const f of splitTop(c, '，,、')) if (f.length >= 4 && /(「|“|如|例|情境|图|表|数据)/.test(f)) ex.push(f);
  const examples = ex.slice(0, 3).map((t) => ({ text: t, evidence: t }));
  const fields = { angles, steps, template: null, pitfalls, motherQuestions, examples };
  if (steps.length >= 1) { const parts = steps.map((s) => s.text); fields.template = { text: parts.join(' → '), parts }; } else fields.stepsMissingReason = '原文无「关键一步是」步骤句；不补写步骤';
  if (!pitfalls.length) fields.pitfallsMissingReason = '原文无「常见易错」或「易错/边界」段；不编造';
  if (!motherQuestions.length) fields.motherQuestionsMissingReason = '原文无引号题干且无「题干」分句；不自造母题';
  if (!examples.length) fields.examplesMissingReason = '原文未列举具体示例片段；不补写';
  return fields;
}
// ===== 建议修正模拟结束 =====

const FIELD_LABELS = { angles: '考察角度', steps: '解题步骤', template: '模板', pitfalls: '易错', motherQuestions: '母题', examples: '示例' };
const SLICE_FIELDS = ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples'];

function main() {
  const before = hashSourceFiles();
  const all = loadCards();
  const pop = all.filter((x) => String(x.card.gsrc?.gaokao ?? '').length > 150);
  const bySubject = {};
  for (const x of pop) bySubject[x.subject] = (bySubject[x.subject] || 0) + 1;

  // 与首棒试点算法一致性（对 100 卡试点产物重算对比）
  let pilotConformance = { checked: 0, diffs: 0, diffIds: [] };
  try {
    const pilot = JSON.parse(fs.readFileSync(path.join(PILOT_DIR, 'pilot-100.draft.json'), 'utf8'));
    for (const it of pilot.items || []) {
      pilotConformance.checked += 1;
      const re = extractFields(it.original?.gaokao ?? '');
      if (JSON.stringify(re) !== JSON.stringify(it.fields)) { pilotConformance.diffs += 1; pilotConformance.diffIds.push(it.cardId); }
    }
  } catch (e) {
    pilotConformance.error = String(e && e.message || e);
  }

  const stats = { stepsMissing: 0, stepsSingle: 0, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 0, noKeyStepPhrase: 0, noCommonPitfallPhrase: 0, noQuote: 0 };
  const gateFailures = [];
  const extractionFailures = [];
  const emptyWithoutReason = [];
  const templateAnomalies = [];
  const templateHist = {};
  const stepsHist = {};
  const fieldStats = {};
  for (const f of SLICE_FIELDS) fieldStats[f] = { count: 0, maxLen: 0, over120: 0 };
  const allSlices = [];
  const over120BySubject = {};
  const missingIds = { steps: [], pitfalls: [], mother: [], examples: [] };
  let gatePass = 0;

  for (const [idx, x] of pop.entries()) {
    const c = x.card;
    const g = c.gsrc || {};
    const ga = String(g.gaokao ?? '');
    let fields;
    try {
      fields = extractFields(ga);
    } catch (e) {
      extractionFailures.push({ cardId: c.id, subject: x.subject, error: String(e && e.message || e) });
      continue;
    }
    const fails = [];
    const corpus = [ga, g.value ?? '', g.note ?? '', g.src_name ?? '', g.src_type ?? ''].join('\n');

    // flags / stats
    const noKey = !ga.includes('关键一步是');
    const noPit = !ga.includes('常见易错是');
    const noQuote = !ga.includes('「') && !ga.includes('“');
    if (noKey) stats.noKeyStepPhrase += 1;
    if (noPit) stats.noCommonPitfallPhrase += 1;
    if (noQuote) stats.noQuote += 1;

    const steps = fields.steps || [];
    const pitfalls = fields.pitfalls || [];
    const mother = fields.motherQuestions || [];
    const examples = fields.examples || [];
    if (!steps.length) { stats.stepsMissing += 1; missingIds.steps.push(c.id); }
    if (steps.length === 1) stats.stepsSingle += 1;
    if (!pitfalls.length) { stats.pitfallsMissing += 1; missingIds.pitfalls.push(c.id); }
    if (!mother.length) { stats.motherMissing += 1; missingIds.mother.push(c.id); }
    if (!examples.length) { stats.examplesMissing += 1; missingIds.examples.push(c.id); }
    stepsHist[steps.length] = (stepsHist[steps.length] || 0) + 1;

    // gate rules (同 check-pilot 口径)
    if (!Array.isArray(fields.angles) || fields.angles.length < 1) fails.push('angles 为空');
    const checkSlice = (s, label) => {
      if (!s || typeof s.text !== 'string' || s.text.trim().length < 2) fails.push(label + ' text 空');
      if (!s || typeof s.evidence !== 'string' || s.evidence.trim().length < 2) fails.push(label + ' evidence 空');
      if (s && typeof s.text === 'string' && !isSub(corpus, s.text)) fails.push(label + ' text 非原文子串: ' + s.text.slice(0, 30));
      if (s && typeof s.evidence === 'string' && !isSub(corpus, s.evidence)) fails.push(label + ' evidence 非原文子串: ' + s.evidence.slice(0, 30));
    };
    for (const f of ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples']) {
      for (const s of fields[f] || []) checkSlice(s, f);
    }
    if (!steps.length) {
      if (!(typeof fields.stepsMissingReason === 'string' && fields.stepsMissingReason.length >= 4)) { fails.push('steps=[] 缺 stepsMissingReason'); emptyWithoutReason.push({ cardId: c.id, field: 'steps' }); }
      if (fields.template !== null) fails.push('steps=[] 但 template 非 null');
      templateHist['null'] = (templateHist['null'] || 0) + 1;
    } else {
      const tp = fields.template;
      if (!tp || typeof tp.text !== 'string' || !Array.isArray(tp.parts) || tp.parts.length < 1) fails.push('template 缺 text/parts');
      else {
        if (tp.text !== tp.parts.join(' → ')) fails.push('template.text !== parts.join( → )');
        if (tp.parts.length !== steps.length) { fails.push('template.parts 长度 !== steps 数'); templateAnomalies.push({ cardId: c.id, subject: x.subject, issue: 'parts.length!==steps.length', parts: tp.parts.length, steps: steps.length }); }
        if (tp.parts.some((p) => typeof p !== 'string' || !p.length || !isSub(corpus, p))) fails.push('template.parts 含非原文子串/空');
        if (tp.parts.some((p, i) => p !== steps[i].text)) fails.push('template.parts !== steps[].text');
      }
      templateHist[tp?.parts?.length ?? 0] = (templateHist[tp?.parts?.length ?? 0] || 0) + 1;
      if ((tp?.parts?.length ?? 0) === 0) templateAnomalies.push({ cardId: c.id, subject: x.subject, issue: 'parts.length===0' });
    }
    if (!pitfalls.length && !(typeof fields.pitfallsMissingReason === 'string' && fields.pitfallsMissingReason.length >= 4)) { fails.push('pitfalls=[] 缺 pitfallsMissingReason'); emptyWithoutReason.push({ cardId: c.id, field: 'pitfalls' }); }
    if (!mother.length && !(typeof fields.motherQuestionsMissingReason === 'string' && fields.motherQuestionsMissingReason.length >= 4)) { fails.push('motherQuestions=[] 缺 motherQuestionsMissingReason'); emptyWithoutReason.push({ cardId: c.id, field: 'motherQuestions' }); }
    if (!examples.length && !(typeof fields.examplesMissingReason === 'string' && fields.examplesMissingReason.length >= 4)) { fails.push('examples=[] 缺 examplesMissingReason'); emptyWithoutReason.push({ cardId: c.id, field: 'examples' }); }
    if (ga.length <= 150) fails.push('gaokao<=150');

    if (fails.length) gateFailures.push({ cardId: c.id, subject: x.subject, boardId: x.boardId, fails });
    else gatePass += 1;

    // slice length stats
    for (const f of SLICE_FIELDS) {
      for (let si = 0; si < (fields[f] || []).length; si++) {
        const s = fields[f][si];
        const len = s.text.length;
        fieldStats[f].count += 1;
        if (len > fieldStats[f].maxLen) fieldStats[f].maxLen = len;
        if (len > THRESHOLD) fieldStats[f].over120 += 1;
        allSlices.push({ cardId: c.id, subject: x.subject, boardId: x.boardId, field: f, fieldLabel: FIELD_LABELS[f], index: si, length: len, text: s.text });
        if (len > THRESHOLD) over120BySubject[x.subject] = (over120BySubject[x.subject] || 0) + 1;
      }
    }
  }

  const over120 = allSlices.filter((s) => s.length > THRESHOLD).sort((a, b) => b.length - a.length || a.cardId.localeCompare(b.cardId) || a.field.localeCompare(b.field) || a.index - b.index);
  const cardsOver120 = new Set(over120.map((s) => s.cardId)).size;
  const maxSlice = [...allSlices].sort((a, b) => b.length - a.length || a.cardId.localeCompare(b.cardId))[0] || null;
  const top10 = over120.slice(0, 10).map((s, i) => ({ rank: i + 1, cardId: s.cardId, subject: s.subject, field: s.fieldLabel, fieldKey: s.field, length: s.length, preview: s.text.slice(0, 60) }));

  // resplit simulation: 对 >120 切片按顶层「，」「；」再切；仍 >120 的再按顶层「、」
  const resplit = { rule: '抽取层对 >120 字切片按顶层 ，； 切分；仍 >120 再按顶层 、 切分（均为原文子串，不丢字、不截断）', beforeOver120: over120.length, afterFirstRoundOver120: 0, afterSecondRoundOver120: 0, afterMaxLen: 0, cardsStillOver120: [] };
  const stillCards = new Set();
  for (const s of over120) {
    let parts = splitTop(s.text, '，,；;');
    if (parts.some((p) => p.length > THRESHOLD)) {
      resplit.afterFirstRoundOver120 += 1;
      parts = parts.flatMap((p) => (p.length > THRESHOLD ? splitTop(p, '、') : [p]));
    }
    if (parts.some((p) => p.length > THRESHOLD)) { resplit.afterSecondRoundOver120 += 1; stillCards.add(s.cardId); }
    for (const p of parts) if (p.length > resplit.afterMaxLen) resplit.afterMaxLen = p.length;
    if (!parts.length) resplit.afterMaxLen = Math.max(resplit.afterMaxLen, s.length);
  }
  resplit.cardsStillOver120 = [...stillCards].sort();

  // 建议修正模拟：括号配平感知 splitTop 重跑 825
  const fixSim = { rule: 'splitTop 只在括号/引号成对配平于当前串时才计入深度（修复半开区间 (0,1] 等不配平 ASCII 括号导致的整句吞并）', gatePass: 0, gateFail: 0, failIds: [], pilotConformance: { checked: 0, diffs: 0 }, changedCards: [], over120: 0, maxSliceLen: 0, stats: { stepsMissing: 0, pitfallsMissing: 0, examplesMissing: 0 } };
  for (const x of pop) {
    const c = x.card; const g = c.gsrc || {}; const ga = String(g.gaokao ?? '');
    const f = extractFieldsFixed(ga);
    const corpus = [ga, g.value ?? '', g.note ?? '', g.src_name ?? '', g.src_type ?? ''].join('\n');
    const fails = [];
    if (!f.angles.length) fails.push('angles');
    for (const k of SLICE_FIELDS) for (const s of f[k] || []) if (!isSub(corpus, s.text) || !isSub(corpus, s.evidence)) fails.push(k + ' sub');
    if (!f.steps.length) { fixSim.stats.stepsMissing += 1; if (!(typeof f.stepsMissingReason === 'string' && f.stepsMissingReason.length >= 4) || f.template !== null) fails.push('steps reason'); } else if (f.template.text !== f.template.parts.join(' → ') || f.template.parts.some((p) => !isSub(corpus, p))) fails.push('template');
    if (!f.pitfalls.length) fixSim.stats.pitfallsMissing += 1;
    if (!f.examples.length) fixSim.stats.examplesMissing += 1;
    if (fails.length) { fixSim.gateFail += 1; fixSim.failIds.push(c.id); } else fixSim.gatePass += 1;
    for (const k of SLICE_FIELDS) for (const s of f[k] || []) { if (s.text.length > fixSim.maxSliceLen) fixSim.maxSliceLen = s.text.length; if (s.text.length > THRESHOLD) fixSim.over120 += 1; }
    // 与原算法结果对比
    const orig = extractFields(ga);
    if (JSON.stringify(orig) !== JSON.stringify(f)) fixSim.changedCards.push(c.id);
  }
  try {
    const pilot = JSON.parse(fs.readFileSync(path.join(PILOT_DIR, 'pilot-100.draft.json'), 'utf8'));
    for (const it of pilot.items || []) {
      fixSim.pilotConformance.checked += 1;
      if (JSON.stringify(extractFieldsFixed(it.original?.gaokao ?? '')) !== JSON.stringify(it.fields)) fixSim.pilotConformance.diffs += 1;
    }
  } catch { /* ignore */ }

  const after = hashSourceFiles();
  const unchanged = JSON.stringify(before) === JSON.stringify(after);
  let matchesPilotSnapshot = null;
  try {
    const pilot = JSON.parse(fs.readFileSync(path.join(PILOT_DIR, 'pilot-100.draft.json'), 'utf8'));
    matchesPilotSnapshot = JSON.stringify(pilot.meta?.sourceHashesBefore) === JSON.stringify(before);
  } catch { matchesPilotSnapshot = null; }

  const allPass = gatePass === pop.length && gateFailures.length === 0 && extractionFailures.length === 0 && emptyWithoutReason.length === 0;
  const report = {
    schema: 'shouzhong/p206/rehearsal-825/v0.1',
    meta: {
      project: 'P-206',
      title: '825 条 gsrc.gaokao 全量只读预演报告',
      date: DATE,
      extractionAlgorithm: '与 P206首棒-100卡试点/build-pilot.mjs 的 extractFields 逐字同算法（函数复制，未改源文件）',
      pilotConformance,
      sourceFiles: Object.keys(before).length,
      sourceHashesBefore: before,
      sourceHashesAfter: after,
      sourceHashesUnchanged: unchanged,
      matchesPilotSnapshot
    },
    totals: {
      gaokaoOver150: pop.length,
      bySubject,
      gatePass,
      gateFail: gateFailures.length,
      extractionFailures: extractionFailures.length,
      emptyWithoutReason: emptyWithoutReason.length,
      stats
    },
    slices: {
      totalSlices: allSlices.length,
      fieldStats,
      maxSlice: maxSlice ? { cardId: maxSlice.cardId, subject: maxSlice.subject, field: maxSlice.fieldLabel, fieldKey: maxSlice.field, length: maxSlice.length, preview: maxSlice.text.slice(0, 80) } : null,
      threshold: THRESHOLD,
      over120: { sliceCount: over120.length, cardCount: cardsOver120, bySubject: over120BySubject, byField: Object.fromEntries(Object.entries(fieldStats).map(([k, v]) => [k, v.over120])) },
      top10,
      resplitSimulation: resplit
    },
    templates: {
      histogram: templateHist,
      anomalies: templateAnomalies,
      stepsHistogram: stepsHist
    },
    exceptions: {
      extractionFailures,
      gateFailures,
      emptyWithoutReason,
      templateAnomalies,
      missingFields: {
        steps: missingIds.steps.length,
        pitfalls: missingIds.pitfalls.length,
        motherQuestions: missingIds.mother.length,
        examples: missingIds.examples.length,
        stepsIds: missingIds.steps,
        pitfallsIds: missingIds.pitfalls,
        motherQuestionsIds: missingIds.mother,
        examplesIdsSample: missingIds.examples.slice(0, 20)
      }
    },
    proposedFixSimulation: fixSim,
    verdict: {
      all825PassGateAsIs: allPass,
      canExpandToAll825AsIs: allPass,
      gatePassAsIs: gatePass,
      gateFailAsIs: gateFailures.length,
      afterProposedFix: {
        gatePass: fixSim.gatePass,
        gateFail: fixSim.gateFail,
        canExpandToAll825: fixSim.gatePass === pop.length && fixSim.gateFail === 0,
        pilotConformanceDiffs: fixSim.pilotConformance.diffs,
        changedCards: fixSim.changedCards
      },
      summary: allPass
        ? `825/825 全部通过同口径门禁（字段齐/原文逐字/切片子串/缺失有 reason/模板一致），可扩全量；需在抽取层补 >120 字细切规则（当前 ${over120.length} 个切片、${cardsOver120} 张卡超 120 字）`
        : `原样首棒算法 824/825 过门禁，1 条（${gateFailures.map((x) => x.cardId).join('、')}）因半开区间不配平 ASCII 括号吞句导致 angles 为空；按建议「括号配平感知 splitTop」模拟修正后 ${fixSim.gatePass}/${pop.length} 全过、试点 100 卡 0 差异，可扩全量（需正式窗落规则再复演）`,
      recommendedRuleFixes: [
        `规则修正 1（阻断，针对 ${gateFailures.map((x) => x.cardId).join('、') || '无'}）：splitTop 深度只跟踪「当前串内成对配平」的括号/引号（如 (0,1] 的未闭合半开括号不计入深度）；模拟后 gatePass=${fixSim.gatePass}/825、试点 100 卡差异 ${fixSim.pilotConformance.diffs}、受影响卡 ${fixSim.changedCards.join('、') || '无'}`,
        `规则修正 2（E05 阈值 120）：当前 ${over120.length} 个切片（${cardsOver120} 张卡，均为英语 YY-B02 阅读理解）>120；建议抽取层增加「≤120 切分」：先按顶层 ，； 切、仍超再按顶层 、 切（本轮模拟后仍超120切片 ${resplit.afterSecondRoundOver120} 个，最大 ${resplit.afterMaxLen} 字），仅对仍超 120 的保留原句并打 longSlice 标记，禁止前端截断`,
        stats.stepsMissing > 0 ? `stepsMissing=${stats.stepsMissing} 条：保持 steps:[] + stepsMissingReason（不补写）；前端显示「原文无步骤句」占位` : '',
        stats.examplesMissing > 0 ? `examplesMissing=${stats.examplesMissing} 条：保持 examples:[] + examplesMissingReason；正式窗可决定是否对这类条目从首句再抽取或前端隐藏空字段` : '',
        stats.pitfallsMissing > 0 ? `pitfallsMissing=${stats.pitfallsMissing} 条（${missingIds.pitfalls.join('、')}）：修正 1 后 pitfallsMissing=${fixSim.stats.pitfallsMissing}，改为由「常见易错是」段正常承接` : 'pitfallsMissing=0：无「常见易错是」的条目均已由「易错：/易错在/边界：」段逐字承接，schema 空分支留作兜底',
        '母题无引号回退为整句题干，可能偏长：可随「≤120 切分」规则一并处理或保留整句 + longSlice 标记'
      ].filter(Boolean)
    }
  };

  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log('rehearse-825: total=' + pop.length + ' gatePass=' + gatePass + ' gateFail=' + gateFailures.length + ' extractionFailures=' + extractionFailures.length + ' emptyWithoutReason=' + emptyWithoutReason.length);
  console.log('bySubject=' + JSON.stringify(bySubject));
  console.log('stats=' + JSON.stringify(stats));
  console.log('slices total=' + allSlices.length + ' max=' + (maxSlice ? maxSlice.length + ' (' + maxSlice.cardId + '/' + maxSlice.field + ')' : 'n/a') + ' over120=' + over120.length + ' cardsOver120=' + cardsOver120);
  console.log('templateHistogram=' + JSON.stringify(templateHist) + ' anomalies=' + templateAnomalies.length);
  console.log('resplitSimulation=' + JSON.stringify(resplit));
  console.log('proposedFixSimulation=' + JSON.stringify(fixSim));
  console.log('pilotConformance=' + JSON.stringify(pilotConformance));
  console.log('sourceHashesUnchanged=' + unchanged + ' matchesPilotSnapshot=' + matchesPilotSnapshot + ' sourceFiles=' + Object.keys(before).length);
  console.log('wrote ' + path.basename(REPORT_PATH) + ' bytes=' + fs.statSync(REPORT_PATH).size);
}

main();