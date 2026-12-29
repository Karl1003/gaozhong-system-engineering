// 计划卡 / 心理卡校验（validate-plan-psych.mjs）——只读，零依赖。
// 用法：node validate-plan-psych.mjs [数据.json]   （默认 ../../治理信息与按键审计-20261229/04-计划卡与心理卡数据.json）
// 输出末行 JSON {ok, checks, issues}；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] || path.join(here, '../治理信息与按键审计-20261229/04-计划卡与心理卡数据.json');
const d = JSON.parse(fs.readFileSync(file, 'utf8'));
const issues = [], checks = [];
const ok = (cond, name, msg) => { checks.push(`${cond ? 'PASS' : 'FAIL'} ${name}`); if (!cond) issues.push(`${name}: ${msg || ''}`); };
const LEVELS = ['stage', 'week', 'day', 'project']; // 工程级取 project（现行数据用 stage/project）
const STATUS = ['todo', 'doing', 'done', 'paused'];
const RISK_WORDS = ['确诊', '治愈', '建议服药', '你患有'];

const pc = d.planCards || {}, yc = d.psychCards || {};
const plans = Array.isArray(pc.cards) ? pc.cards : [], psychs = Array.isArray(yc.cards) ? yc.cards : [];
ok(pc.schema === 'shouzhong/plan-card/v0.1', 'planCards.schema', pc.schema);
ok(yc.schema === 'shouzhong/psych-card/v0.1', 'psychCards.schema', yc.schema);
ok(plans.length >= 3, '计划卡 ≥3 张', `实际 ${plans.length}`);
ok(psychs.length >= 6, '心理卡 ≥6 张', `实际 ${psychs.length}`);

const pIds = plans.map((c) => c.id), yIds = psychs.map((c) => c.id);
ok(new Set(pIds).size === pIds.length && pIds.every((id) => /^PLAN-\d{8}-\d{2}$/.test(id)), '计划卡 id 唯一且 PLAN-YYYYMMDD-NN', pIds.join(','));
ok(new Set(yIds).size === yIds.length && yIds.every((id) => /^PSY-\d{2}$/.test(id)), '心理卡 id 唯一且 PSY-NN', yIds.join(','));

const pBad = [];
for (const c of plans) {
  for (const k of ['title', 'owner', 'goal', 'start', 'due', 'status', 'rollback']) if (!c[k]) pBad.push(`${c.id}.${k}`);
  if (!LEVELS.includes(c.level)) pBad.push(`${c.id}.level=${c.level}`);
  if (!STATUS.includes(c.status)) pBad.push(`${c.id}.status=${c.status}`);
  if (!(c.start && c.due && c.start <= c.due)) pBad.push(`${c.id}.日期 start>due`);
  if (!Array.isArray(c.scope) || !c.scope.length) pBad.push(`${c.id}.scope`);
  if (!Array.isArray(c.acceptance) || !c.acceptance.length) pBad.push(`${c.id}.acceptance`);
  if (!Array.isArray(c.steps) || !c.steps.length || c.steps.some((s) => !(s.id && s.what && s.who && s.due && s.status))) pBad.push(`${c.id}.steps`);
}
ok(pBad.length === 0, '计划卡字段齐（title/level/owner/start≤due/goal/scope/acceptance/steps/status/rollback）', pBad.join(', '));

const yBad = [];
for (const c of psychs) {
  for (const k of ['name', 'source', 'mechanism', 'when', 'notFor', 'evidence', 'boundary']) if (!c[k]) yBad.push(`${c.id}.${k}`);
  if (!Array.isArray(c.action) || !c.action.length) yBad.push(`${c.id}.action`);
}
ok(yBad.length === 0, '心理卡字段齐（name/source/mechanism/when/action/notFor/evidence/boundary）', yBad.join(', '));
ok(/12356/.test(String(yc.boundary || '')), '全局边界含 12356', String(yc.boundary || '').slice(0, 60));
ok(psychs.every((c) => /12356/.test(c.boundary || '')), '每张心理卡 boundary 含 12356', '');
ok(/非心理治疗|不诊断/.test(String(yc.boundary || '')), '全局边界声明非治疗/不诊断', String(yc.boundary || '').slice(0, 60));
const allText = JSON.stringify(d);
const hit = RISK_WORDS.filter((w) => allText.includes(w));
ok(hit.length === 0, '无越界词（确诊/治愈/建议服药/你患有）', hit.join(','));

const out = { ok: issues.length === 0, file: path.relative(here, file).replace(/\\/g, '/'), planCards: plans.length, psychCards: psychs.length, checks, issues };
console.log(JSON.stringify(out));
process.exit(out.ok ? 0 : 1);
