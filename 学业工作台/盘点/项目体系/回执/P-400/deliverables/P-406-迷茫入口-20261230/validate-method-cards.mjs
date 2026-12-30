// 方法卡校验（validate-method-cards.mjs）——只读，零依赖。
// 用法：node validate-method-cards.mjs [05-方法卡数据.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] || path.join(here, '05-方法卡数据.json');
const d = JSON.parse(fs.readFileSync(file, 'utf8'));
const issues = [], checks = [];
const ok = (cond, name, msg) => { checks.push(`${cond ? 'PASS' : 'FAIL'} ${name}`); if (!cond) issues.push(`${name}: ${msg || ''}`); };
const CLASSES = ['目标缺失', '意义感弱', '受挫', '疲惫', '比较', '信息过载'];
const RISK_WORDS = ['确诊', '治愈', '建议服药', '你患有'];
const cards = Array.isArray(d.cards) ? d.cards : [];

ok(d.schema === 'shouzhong/method-card/v0.1', 'schema', d.schema);
ok(Array.isArray(d.classes) && CLASSES.every((c) => d.classes.includes(c)), 'classes 含 6 类', (d.classes || []).join(','));
ok(cards.length >= 6, '方法卡 ≥6 张', `实际 ${cards.length}`);
const ids = cards.map((c) => c.id);
ok(new Set(ids).size === ids.length && ids.every((id) => /^M-\d{2}$/.test(id)), 'id 唯一且 M-NN', ids.join(','));
const bad = [];
for (const c of cards) {
  for (const k of ['name', 'source', 'mechanism', 'when', 'dose', 'notFor', 'evidence', 'boundary']) if (!c[k]) bad.push(`${c.id}.${k}`);
  if (!Array.isArray(c.steps) || c.steps.length < 2) bad.push(`${c.id}.steps<2`);
  if (!CLASSES.includes(c.forClass)) bad.push(`${c.id}.forClass=${c.forClass}`);
}
ok(bad.length === 0, '字段齐（name/source/mechanism/when/steps≥2/dose/notFor/evidence/boundary）', bad.join(', '));
const RTYPES = ['state', 'change', 'plan', 'method', 'progress', 'context'];
const badHint = cards.filter((c) => !c.recordHint || !RTYPES.includes(c.recordHint.type) || !Array.isArray(c.recordHint.fields) || !c.recordHint.fields.length).map((c) => c.id);
ok(badHint.length === 0, '每卡有 recordHint（type∈6 类记录、fields 非空）', badHint.join(','));
const badPf = cards.filter((c) => !Array.isArray(c.pitfalls) || !c.pitfalls.length || !c.fallback).map((c) => c.id);
ok(badPf.length === 0, '每卡有 pitfalls（常见坑/反例）与 fallback（失败回退）', badPf.join(','));
const cov = CLASSES.filter((cl) => !cards.some((c) => c.forClass === cl));
ok(cov.length === 0, '6 类全覆盖', cov.join(','));
ok(/12356/.test(String(d.boundary || '')), '全局 boundary 含 12356', String(d.boundary || '').slice(0, 40));
ok(cards.every((c) => /12356/.test(c.boundary || '')), '每张卡 boundary 含 12356', '');
ok(/非心理治疗|不诊断/.test(String(d.boundary || '')), '全局声明非治疗/不诊断', '');
const hit = RISK_WORDS.filter((w) => JSON.stringify(d).includes(w));
ok(hit.length === 0, '无越界词（确诊/治愈/建议服药/你患有）', hit.join(','));

const out = { ok: issues.length === 0, cards: cards.length, classes: CLASSES.length, checks, issues };
console.log(JSON.stringify(out));
process.exit(out.ok ? 0 : 1);
