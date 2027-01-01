#!/usr/bin/env node
/* P-209 互通 v2 · 生成适配样例（只读源；写 samples/）
 * 前置：build.mjs 已跑（data/*.json 存在）；通道 C 的 fixture 用于生成证据样例
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveRelearnTask } from './adapters/relearn-resolver.mjs';
import { resolveEvidenceEvent } from './adapters/evidence-resolver.mjs';
import { resolveP206, resolveRelation } from './adapters/exam-resolver.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(HERE, 'data');
const CH = path.join(HERE, 'channels');
const OUT = path.join(HERE, 'samples');
const jstr = (o) => JSON.stringify(o, null, 2) + '\n';
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

fs.mkdirSync(OUT, { recursive: true });
const B = readJson(path.join(CH, 'p204-relearn', 'channel.json'));
const C = readJson(path.join(CH, 'p203-evidence', 'channel.json'));

function pickAuto(samples) {
  for (const k of ['fixtureQuizAttemptAuto', 'fixtureQuizAttemptAutoCorrect', 'fixtureQuizAttemptAutoWrong', 'fixtureQuizAttempt', 'fixtureEvent']) {
    const v = samples[k]; if (!v || typeof v !== 'object') continue;
    if (Array.isArray(v.events)) return v.events[0];
    if (v.event && typeof v.event === 'object') return v.event;
    if (v.kind === 'quiz_attempt') return v;
    for (const kk of ['correct', 'wrong', 'event', 'auto']) if (v[kk] && typeof v[kk] === 'object' && (v[kk].kind === 'quiz_attempt' || v[kk].event)) return v[kk].kind === 'quiz_attempt' ? v[kk] : v[kk].event;
  }
  return null;
}
function pickSelf(samples) {
  for (const k of ['fixtureQuizAttemptSelf', 'fixtureQuizAttemptSelfEvent', 'fixtureSelf']) { const v = samples[k]; if (v && typeof v === 'object') { if (v.kind === 'quiz_attempt') return v; if (v.event) return v.event; } }
  for (const k of Object.keys(samples)) { const v = samples[k]; const cand = v && (v.event || v); if (cand && cand.kind === 'quiz_attempt' && cand.value && cand.value.self === true) return cand; }
  return null;
}

const outFiles = [];
function put(name, obj) { const t = typeof obj === 'string' ? obj : jstr(obj); fs.writeFileSync(path.join(OUT, name), t, 'utf8'); outFiles.push(name); }

// 1) P-204 回炉样例（fixture）
const fixTask = (B.samples || {}).fixtureRelearnTask || null;
if (fixTask) {
  const task = { ...fixTask, fixtureOnly: true };
  put('relearn-task.fixture.json', task);
  const res = resolveRelearnTask(task);
  put('回炉解析-样例.fixture.json', res);
  const resExp = resolveRelearnTask(task, { expand: true });
  put('回炉解析-展开样例.fixture.json', { ...resExp, expandedSummary: { learningCards: resExp.expanded ? resExp.expanded.learningCards.length : 0, recallUnits: resExp.expanded ? resExp.expanded.recallUnits.length : 0 }, expanded: undefined, fixtureOnly: true, note: '展开输出仅示例摘要，完整正文由 --expand 现场从 v1 学习吸收层读取' });
}

// 2) P-203 证据样例（fixture）
const autoEv = pickAuto(C.samples || {}) || { kind: 'quiz_attempt', refs: { questionId: 'GK2026-SX-06', evidenceMode: 'auto', secId: 'SX-4-2', typeId: 'SX-4-2-T2', unitId: 'SX-4-2', level: 'C' }, value: { self: false, correct: false, result: 'wrong', mode: 'relearn' }, ts: '2027-01-01T09:00:00+08:00', id: 'evt-fixture-auto', sessionId: 'sess-fixture', fixtureOnly: true };
const selfEv = pickSelf(C.samples || {}) || { kind: 'quiz_attempt', refs: { questionId: 'GK2026-SX-13', evidenceMode: 'self' }, value: { self: true, correct: null, result: 'self', selfVerdict: 'partial', mode: 'practice' }, ts: '2027-01-01T09:00:00+08:00', id: 'evt-fixture-self', sessionId: 'sess-fixture', fixtureOnly: true };
put('quiz_attempt.fixture.json', autoEv);
put('证据解析-样例.fixture.json', resolveEvidenceEvent(autoEv));
put('quiz_attempt-self.fixture.json', selfEv);
put('证据解析-self样例.fixture.json', resolveEvidenceEvent(selfEv));

// 3) 题级查询示例（真实索引输出）
const idx = readJson(path.join(DATA, '互通扩展索引-v2.json'));
const qid = 'GK2026-SX-06';
put('示例-题级-GK2026-SX-06.json', {
  note: '示例：一题查全（真实数据；正文请在 v1 学习吸收层按指针取）', fixtureOnly: false,
  question: idx.byQuestionId[qid],
  relation: resolveRelation(qid),
});
put('示例-题级-GK2026-SX-01-被关系阻塞.json', { note: '示例：live 无题关系、P-200 候选关系只标 candidate-not-official', question: idx.byQuestionId['GK2026-SX-01'], relation: resolveRelation('GK2026-SX-01') });
put('示例-考法-P206-EXAM-0267.json', resolveP206('P206-EXAM-0267'));

console.log('P209_INTEROP_V2_SAMPLES_OK ' + outFiles.length + ' files: ' + outFiles.join(', '));
