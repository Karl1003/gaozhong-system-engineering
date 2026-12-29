// P-209 讲透质量审计（只读）：独立加载 825 条 exam-structured 记录 + essence.mjs buildEssence，逐条自动质检。
// 只写本目录，不改官方文件。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildEssence, CURATED_PATHS } from '../../../P-209/prototype/v2/essence.mjs';

const AUDIT_DIR = path.dirname(fileURLToPath(import.meta.url));
const EXAM_DIR = 'E:/高中系统工程/学业工作台/content/knowledge/exam-structured';
const V2_DIR = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/prototype/v2';
const FILES = ['YW.json', 'SX.json', 'YY.json', 'WL.json', 'HX.json', 'SW.json', 'unassigned.json'];

const C = (s) => [...s].length;
const norm = (s) => String(s).replace(/[\s\u3000]/g, '').replace(/[，。、；：！？,.;:!?“”"「」『』（）()《》〈〉【】\[\]—\-–…·→]/g, '');
const PUNCT_TAIL = /[。！？；，、：,.;:!?]$/;
const PUNCT_HEAD = /^[。！？；，、：,.;:!?）)」』》】]/;

const out = { generatedAt: new Date().toISOString(), files: {}, records: [], aggregates: {}, crossChecks: {} };
let all = [];
for (const f of FILES) {
  const buf = fs.readFileSync(path.join(EXAM_DIR, f));
  const j = JSON.parse(buf.toString('utf8'));
  out.files[f] = { count: j.count, actual: j.records.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
  for (const r of j.records) all.push({ r, _file: f });
}
out.aggregates.totalRecords = all.length;
out.crossChecks.curatedIds = Object.keys(CURATED_PATHS).length;
out.crossChecks.curatedIdsFound = Object.keys(CURATED_PATHS).filter((id) => all.some((x) => x.r.id === id)).length;
out.crossChecks.curatedIdsThatHaveOwnSteps = Object.keys(CURATED_PATHS).filter((id) => {
  const rec = all.find((x) => x.r.id === id);
  return rec && (rec.r.fields.steps || []).length > 0;
});

const SUBJ_ORDER = ['语文', '数学', '英语', '物理', '化学', '生物', '未分科'];

function analyze(r) {
  const e = buildEssence(r);
  const f = r.fields || {};
  const steps = (f.steps || []).map((x) => x.text);
  const angles = (f.angles || []).map((x) => x.text);
  const traps = (f.pitfalls || []).map((x) => x.text);
  const mothers = (f.motherQuestions || []).map((x) => x.text);
  const examples = (f.examples || []).map((x) => x.text);
  const pathJoined = e.path.join(' → ');
  const expectJoin = `考「${r.name}」，本质就抓这条链：${pathJoined}。`;
  const expectOne = `考「${r.name}」，本质就抓这一个动作：${pathJoined}。`;
  const templateMechanical = e.essence === expectJoin || e.essence === expectOne;
  const nameChars = [...new Set([...String(r.name || '').replace(/[\s（）()「」“”"'’\-—·A-Za-z0-9]/g, '')])];
  const corpus = [...e.path, ...angles, ...mothers, ...traps, ...examples].join('');
  const nameHit = nameChars.filter((c) => corpus.includes(c));
  const nameOverlap = nameChars.length ? +(nameHit.length / nameChars.length).toFixed(3) : 0;
  const nameVerbatim = corpus.includes(r.name);

  const stepLens = e.path.map((s) => C(s));
  const normSteps = e.path.map(norm);
  const dupStepPairs = [];
  for (let i = 0; i < normSteps.length; i++) for (let j = i + 1; j < normSteps.length; j++) if (normSteps[i] && normSteps[i] === normSteps[j]) dupStepPairs.push([i + 1, j + 1]);

  const flags = {
    essenceEmpty: !e.essence || !e.essence.trim(),
    templateMechanical,
    over120: C(e.essence) > 120,
    stepCount1: e.path.length === 1,
    stepTooMany: e.path.length > 5,
    stepTooShort: e.path.filter((s) => C(s) < 6).length,
    stepTooLong: e.path.filter((s) => C(s) > 80).length,
    emptyStep: e.path.filter((s) => !s || !s.trim()).length,
    dupSteps: dupStepPairs.length,
    stepEndsPunct: e.path.filter((s) => PUNCT_TAIL.test(s.trim())).length,
    stepStartsPunct: e.path.filter((s) => PUNCT_HEAD.test(s.trim())).length,
    stepHasArrow: e.path.filter((s) => /→|->/.test(s)).length,
    stepFragmentHead: e.path.filter((s) => /^(并|再|然后|同时|或者|以及|从而|进而|且)/.test(s.trim())).length,
    stepDanglingTail: e.path.filter((s) => /[等的和与及或为在把将对用]$/.test(s.trim())).length,
    innerSpace: [...e.path, ...angles, ...traps, ...mothers].filter((s) => /^\s|\s$|\s{2,}/.test(s)).length,
    doublePunct: /(，，|。。|；；|、、|：：|，。|。，|；。|→\s*→)/.test(e.essence),
    unbalancedBracket: (e.essence.match(/（/g) || []).length !== (e.essence.match(/）/g) || []).length || (e.essence.match(/「/g) || []).length !== (e.essence.match(/」/g) || []).length,
    anglesThin: angles.length < 2,
    trapsThin: traps.length < 2,
    mothersEmpty: mothers.length === 0,
    examplesMissing: examples.length === 0,
    mothersNotQuestion: mothers.filter((m) => !/[？?]|什么|如何|怎样|为什么|哪|吗|是否|求|判断|分析|比较|计算|简述|说明/.test(m)).length,
    motherEqAngle: mothers.filter((m) => angles.some((a) => norm(a) === norm(m) && norm(m).length > 0)).length,
    motherEqExample: mothers.filter((m) => examples.some((a) => norm(a) === norm(m) && norm(m).length > 0)).length,
    trapEqAngle: traps.filter((m) => angles.some((a) => norm(a) === norm(m) && norm(m).length > 0)).length,
    angleDup: new Set(angles.map(norm).filter(Boolean)).size !== angles.filter((x) => norm(x).length > 0).length,
    nameTooShort: C(r.name || '') < 2,
    nameTooLong: C(r.name || '') > 18,
    nameOverlapLow: nameOverlap < 0.5,
    nameVerbatim,
    placeholderLike: /待补|待核|暂无|无内容|未知|TODO|TBD/.test(e.essence),
    essenceEqualsJoinOnly: templateMechanical
  };

  let score = 0;
  const reasons = [];
  const add = (cond, w, why) => { if (cond) { score += w; reasons.push(why); } };
  add(flags.essenceEmpty, 100, '本质句为空');
  add(flags.stepTooShort > 0, 3, `步骤过短<6字 x${flags.stepTooShort}`);
  add(flags.stepTooMany, 3, `步骤>5步(${e.path.length})`);
  add(flags.dupSteps > 0, 4, '步骤重复');
  add(flags.stepHasArrow > 0, 2, '步骤内已含→');
  add(flags.stepEndsPunct > 0, 2, '步骤末尾带标点与→拼接冲突');
  add(flags.stepFragmentHead > 0, 2, '步骤以连词起头像残句');
  add(flags.stepDanglingTail > 0, 2, '步骤尾字悬空');
  add(flags.doublePunct, 3, '标点堆叠');
  add(flags.unbalancedBracket, 4, '括号/引号不配');
  add(flags.anglesThin, 2, `识别信号仅${angles.length}条`);
  add(flags.trapsThin, 2, `易错仅${traps.length}条`);
  add(flags.mothersEmpty, 5, '无母题');
  add(flags.examplesMissing, 2, '缺示例');
  add(flags.mothersNotQuestion > 0, 1, '母题非问句');
  add(flags.motherEqAngle > 0, 2, '母题与题面重复');
  add(flags.motherEqExample > 0, 2, '母题与示例重复');
  add(flags.trapEqAngle > 0, 2, '易错与题面重复');
  add(flags.angleDup, 2, '题面重复');
  add(flags.nameTooLong, 1, '知识点名过长');
  add(flags.nameVerbatim === false && flags.nameOverlapLow, 3, `知识点名在正文几乎不出现(重合${nameOverlap})`);
  add(flags.templateMechanical && e.path.length >= 4 && C(e.essence) > 120, 2, '模板拼接+超120');
  add(flags.over120, 1, `本质句${C(e.essence)}字>120`);
  add(e.path.length === 1, 1, '单步');
  add(flags.examplesMissing && mothers.length === 1, 1, '缺示例且母题仅1条');

  return {
    id: r.id, cardId: r.cardId, name: r.name, subject: r.subject, file: r._file,
    reviewStatus: r.reviewStatus || null,
    essence: e.essence, essenceLen: C(e.essence), pathSource: e.pathSource, stepCount: e.path.length,
    stepLens, path: e.path, angles, traps, mothers, examples,
    counts: { angles: angles.length, traps: traps.length, mothers: mothers.length, examples: examples.length },
    nameOverlap, flags, weaknessScore: score, weaknessReasons: reasons
  };
}

out.records = all.map((x) => analyze(x.r));

// ---------- aggregates ----------
function quantile(arr, q) { const a = [...arr].sort((x, y) => x - y); if (!a.length) return null; const p = (a.length - 1) * q; const lo = Math.floor(p), hi = Math.ceil(p); return +(a[lo] + (a[hi] - a[lo]) * (p - lo)).toFixed(1); }
const lens = out.records.map((r) => r.essenceLen);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const flagSum = (k) => out.records.filter((r) => r.flags[k] === true || (typeof r.flags[k] === 'number' && r.flags[k] > 0)).length;
const af = {};
for (const k of Object.keys(out.records[0].flags)) af[k] = flagSum(k);
const basic = {
  total: out.records.length,
  withEssence: out.records.filter((r) => !r.flags.essenceEmpty).length,
  pathSources: out.records.reduce((m, r) => (m[r.pathSource] = (m[r.pathSource] || 0) + 1, m), {}),
  examplesMissing: out.records.filter((r) => r.flags.examplesMissing).length,
  essenceLen: { min: Math.min(...lens), median: quantile(lens, 0.5), p90: quantile(lens, 0.9), p99: quantile(lens, 0.99), max: Math.max(...lens) },
  over120: out.records.filter((r) => r.essenceLen > 120).map((r) => ({ id: r.id, subject: r.subject, name: r.name, len: r.essenceLen })),
  maxRec: (() => { const m = out.records.reduce((a, b) => (b.essenceLen > a.essenceLen ? b : a)); return { id: m.id, subject: m.subject, name: m.name, len: m.essenceLen }; })(),
  templateMechanical: out.records.filter((r) => r.flags.templateMechanical).length,
  stepCountDist: out.records.reduce((m, r) => (m[r.stepCount] = (m[r.stepCount] || 0) + 1, m), {}),
  stepLen: { min: Math.min(...out.records.flatMap((r) => r.stepLens)), max: Math.max(...out.records.flatMap((r) => r.stepLens)), avg: +(sum(out.records.flatMap((r) => r.stepLens)) / sum(out.records.map((r) => r.stepCount))).toFixed(1) },
  flagCounts: af,
  warnings: out.records.filter((r) => r.weaknessScore >= 6).length,
  scoreDist: { '0': 0, '1-2': 0, '3-5': 0, '6-9': 0, '10+': 0 }
};
for (const r of out.records) { const s = r.weaknessScore; if (s === 0) basic.scoreDist['0']++; else if (s <= 2) basic.scoreDist['1-2']++; else if (s <= 5) basic.scoreDist['3-5']++; else if (s <= 9) basic.scoreDist['6-9']++; else basic.scoreDist['10+']++; }
out.aggregates.basic = basic;
out.aggregates.bySubject = {};
for (const s of SUBJ_ORDER) {
  const rs = out.records.filter((r) => r.subject === s);
  if (!rs.length) continue;
  const l = rs.map((r) => r.essenceLen);
  out.aggregates.bySubject[s] = {
    n: rs.length,
    lenMin: Math.min(...l), lenMedian: quantile(l, 0.5), lenMax: Math.max(...l), over120: rs.filter((x) => x.essenceLen > 120).length,
    avgSteps: +(sum(rs.map((r) => r.stepCount)) / rs.length).toFixed(2),
    examplesMissing: rs.filter((r) => r.flags.examplesMissing).length,
    anglesThin: rs.filter((r) => r.flags.anglesThin).length,
    trapsThin: rs.filter((r) => r.flags.trapsThin).length,
    stepTooShort: rs.filter((r) => r.flags.stepTooShort > 0).length,
    dupSteps: rs.filter((r) => r.flags.dupSteps > 0).length,
    stepEndsPunct: rs.filter((r) => r.flags.stepEndsPunct > 0).length,
    stepHasArrow: rs.filter((r) => r.flags.stepHasArrow > 0).length,
    unbalancedBracket: rs.filter((r) => r.flags.unbalancedBracket).length,
    motherEqAngle: rs.filter((r) => r.flags.motherEqAngle > 0).length,
    nameOverlapLow: rs.filter((r) => r.flags.nameOverlapLow).length,
    curated: rs.filter((r) => r.pathSource === 'curated').length
  };
}

// ---------- cross-record duplicates ----------
const essMap = new Map();
for (const r of out.records) { const k = norm(r.essence.replace(/^考「[^」]+」[：，]/, '')); if (!essMap.has(k)) essMap.set(k, []); essMap.get(k).push(r.id); }
out.crossChecks.dupEssenceGroups = [...essMap.values()].filter((v) => v.length > 1).map((v) => ({ ids: v }));
const nameMap = new Map();
for (const r of out.records) { const k = r.name; if (!nameMap.has(k)) nameMap.set(k, []); nameMap.get(k).push(r.id); }
out.crossChecks.dupNameGroups = [...nameMap.values()].filter((v) => v.length > 1).map((v) => ({ name: out.records.find((r) => r.id === v[0]).name, ids: v }));
out.crossChecks.dupMotherNotQuestion = out.records.filter((r) => r.flags.mothersNotQuestion > 0).map((r) => ({ id: r.id, subject: r.subject, name: r.name, mothers: r.mothers }));
out.crossChecks.punctuationCases = out.records.filter((r) => r.flags.doublePunct || r.flags.unbalancedBracket || r.flags.stepEndsPunct > 0 || r.flags.stepHasArrow > 0 || r.flags.stepTooShort > 0 || r.flags.dupSteps > 0 || r.flags.stepFragmentHead > 0 || r.flags.stepDanglingTail > 0).map((r) => ({ id: r.id, subject: r.subject, name: r.name, flags: Object.entries(r.flags).filter(([, v]) => v === true || (typeof v === 'number' && v > 0)).map(([k]) => k), essence: r.essence }));

// ---------- weak 20 ----------
const ranked = [...out.records].sort((a, b) => b.weaknessScore - a.weaknessScore || b.essenceLen - a.essenceLen || a.id.localeCompare(b.id));
out.weakRanking = ranked.slice(0, 60).map((r, i) => ({ rank: i + 1, id: r.id, cardId: r.cardId, subject: r.subject, name: r.name, score: r.weaknessScore, reasons: r.weaknessReasons, essenceLen: r.essenceLen, stepCount: r.stepCount, pathSource: r.pathSource, steps: r.path, essence: r.essence }));

fs.writeFileSync(path.join(AUDIT_DIR, 'audit-raw.json'), JSON.stringify(out, null, 1), 'utf8');
const brief = { total: out.aggregates.totalRecords, basic: out.aggregates.basic, bySubject: out.aggregates.bySubject, crossChecks: { dupEssenceGroups: out.crossChecks.dupEssenceGroups, dupNameGroups: out.crossChecks.dupNameGroups, curatedIds: out.crossChecks.curatedIds, curatedIdsFound: out.crossChecks.curatedIdsFound, curatedIdsThatHaveOwnSteps: out.crossChecks.curatedIdsThatHaveOwnSteps, mothersNotQuestionCount: out.crossChecks.dupMotherNotQuestion.length, punctuationCases: out.crossChecks.punctuationCases.length } };
console.log(JSON.stringify(brief, null, 1));