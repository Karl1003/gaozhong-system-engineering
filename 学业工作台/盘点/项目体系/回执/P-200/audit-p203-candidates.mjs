import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../..');
const p = path.join(root, '回执/P-203/sx44-objective-samples-20plus.json');
const data = JSON.parse(fs.readFileSync(p, 'utf8'));
const items = data.items || [];
const errors = [];
const warnings = [];
const req = ['id', 'slot', 'kind', 'typeId', 'stem', 'answer', 'answerRule', 'solution', 'recheck', 'reviewStatus', 'evidenceMode', 'source'];
for (const it of items) {
  for (const k of req) if (it[k] === undefined || it[k] === null || it[k] === '') errors.push(`${it.id} 缺 ${k}`);
  if (it.secId !== 'SX-4-4') errors.push(`${it.id} secId=${it.secId}`);
  if (it.reviewStatus !== '待核') errors.push(`${it.id} reviewStatus=${it.reviewStatus}`);
  if (it.evidenceMode !== 'auto') errors.push(`${it.id} evidenceMode=${it.evidenceMode}`);
  if (!it.source || !it.source.sourceRef || !it.source.originId) errors.push(`${it.id} source 缺 sourceRef/originId`);
  if (it.kind === 'choice') {
    if (!Array.isArray(it.options) || it.options.length !== 4) errors.push(`${it.id} options 非 4 项`);
    if (!it.answerRule?.correct || !it.options?.some(o => o.key === it.answerRule.correct)) errors.push(`${it.id} answerRule.correct 不在 options`);
  } else if (it.kind === 'fill') {
    if (it.answerRule?.type !== 'fill' || !Array.isArray(it.answerRule.accept) || !it.answerRule.accept.length) errors.push(`${it.id} fill answerRule 不完整`);
  } else errors.push(`${it.id} 未知 kind=${it.kind}`);
}
if (items.length !== 25) errors.push(`items=${items.length}（期望 25）`);
const ids = items.map(x => x.id);
const expected = Array.from({ length: 25 }, (_, i) => `candidate-SX44-${String(i + 1).padStart(3, '0')}`);
if (new Set(ids).size !== 25) errors.push('id 不唯一');
for (let i = 0; i < 25; i++) if (ids[i] !== expected[i]) errors.push(`编号不连续: 第${i + 1}项=${ids[i]}`);
const kinds = items.reduce((m, x) => (m[x.kind] = (m[x.kind] || 0) + 1, m), {});
if (kinds.choice !== 17 || kinds.fill !== 8) errors.push(`kind 分布异常: ${JSON.stringify(kinds)}`);
const tc = items.reduce((m, x) => (m[x.typeId] = (m[x.typeId] || 0) + 1, m), {});
const wantTc = { 'SX-4-4-T1': 3, 'SX-4-4-T2': 9, 'SX-4-4-T3': 5, 'SX-4-4-T4': 4, 'SX-4-4-T5': 4 };
for (const [k, v] of Object.entries(wantTc)) if (tc[k] !== v) errors.push(`typeId ${k} 期望 ${v} 实得 ${tc[k] || 0}`);
const dupRef = Object.entries(items.reduce((m, x) => { const r = x.source?.sourceRef || ''; (m[r] = m[r] || []).push(x.id); return m; }, {})).filter(([, v]) => v.length > 1);
const dupOrigin = Object.entries(items.reduce((m, x) => { const r = x.source?.originId || ''; (m[r] = m[r] || []).push(x.id); return m; }, {})).filter(([, v]) => v.length > 1);
if (dupRef.length) warnings.push(`同 sourceRef 复用 ${dupRef.length} 组：` + dupRef.map(([k, v]) => `${v.join('/')}`).join('；'));
if (dupOrigin.length) warnings.push(`同 originId 复用 ${dupOrigin.length} 组（唯一来源题 ${25 - dupOrigin.reduce((n, [, v]) => n + v.length - 1, 0)} 道）`);

if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log(`PASS 25 道格式/编号/字段完整：choice=${kinds.choice} fill=${kinds.fill}；typeCounts=${JSON.stringify(tc)}`);
for (const w of warnings) console.log('WARN ' + w);