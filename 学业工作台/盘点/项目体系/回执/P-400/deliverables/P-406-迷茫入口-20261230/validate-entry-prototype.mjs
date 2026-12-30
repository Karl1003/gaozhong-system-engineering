// 迷茫入口原型校验（validate-entry-prototype.mjs）——只读：解析 07-迷茫入口-原型.html 内嵌 DATA，与 02 / 05 / 心理卡数据比对。
// 用法：node validate-entry-prototype.mjs ；末行 JSON {ok, checks}；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, '07-迷茫入口-原型.html'), 'utf8');
const m = html.match(/const DATA = (\{.*?\});\n/s);
if (!m) { console.log(JSON.stringify({ ok: false, checks: ['FAIL 找不到内嵌 DATA'] })); process.exit(1); }
const DATA = JSON.parse(m[1]);
const m05 = JSON.parse(fs.readFileSync(path.join(here, '05-方法卡数据.json'), 'utf8'));
const mPsych = JSON.parse(fs.readFileSync(path.join(here, '../治理信息与按键审计-20261229/04-计划卡与心理卡数据.json'), 'utf8'));
const checks = [];
const ck = (name, cond) => checks.push((cond ? 'PASS ' : 'FAIL ') + name);

ck('6 类且每类 3 问（共 18 问）', DATA.classes.length === 6 && DATA.classes.every((c) => c.questions.length === 3));
ck('6 张方法卡与 05 一致（id/forClass）', Object.keys(DATA.cards).length === 6 && m05.cards.every((c) => DATA.cards[c.id] && DATA.cards[c.id].forClass === c.forClass && DATA.cards[c.id].steps.length === c.steps.length));
ck('每卡带 pitfalls(3) 与 fallback', Object.values(DATA.cards).every((c) => Array.isArray(c.pitfalls) && c.pitfalls.length === 3 && typeof c.fallback === 'string' && c.fallback));
ck('心理卡 13 张且 id 齐全', Object.keys(DATA.psychs).length === 13 && mPsych.psychCards.cards.every((p) => DATA.psychs[p.id] && DATA.psychs[p.id].name === p.name));
ck('6 类的 方法卡/心理卡 均存在', DATA.classes.every((c) => DATA.cards[c.card] && DATA.psychs[c.psych]));
ck('优先级顺序 = recommend 规则', JSON.stringify(DATA.priority) === JSON.stringify(['疲惫', '目标缺失', '信息过载', '受挫', '比较', '意义感弱']));
ck('全局 boundary 含 12356', /12356/.test(DATA.boundary));
ck('底部热线含 12356 / 12355 / 120 / 110', /12356/.test(html) && /12355/.test(html) && /120/.test(html) && /110/.test(html));
ck('无越界词（确诊/治愈/建议服药）', !/确诊|治愈|建议服药/.test(html));
ck('页面自包含：无 http(s) 外链资源', !/<(script|link|img)[^>]+(src|href)=["']https?:/i.test(html));

const ok = checks.every((c) => c.startsWith('PASS'));
console.log(JSON.stringify({ ok, checks }));
process.exit(ok ? 0 : 1);
