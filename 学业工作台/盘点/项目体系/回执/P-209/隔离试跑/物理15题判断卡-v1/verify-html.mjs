import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
const report = JSON.parse(fs.readFileSync(path.join(DIR, 'html-report.json'), 'utf8'));
const data = JSON.parse(fs.readFileSync(path.join(DIR, 'data/物理15题判断卡-v1.json'), 'utf8'));
let pass = 0, fail = 0;
const results = [];
const check = (name, cond, detail = '') => { if (cond) { pass++; results.push('PASS ' + name + (detail ? ' :: ' + detail : '')); } else { fail++; results.push('FAIL ' + name + (detail ? ' :: ' + detail : '')); } };
const sha = crypto.createHash('sha256').update(Buffer.from(html, 'utf8')).digest('hex');

check('HTML SHA 与报告一致', sha === report.sha256, sha.slice(0, 12));
check('HTML 体积与报告一致', Buffer.byteLength(html, 'utf8') === report.bytes, String(report.bytes));
check('无外链脚本/样式/字体', !/https?:\/\//i.test(html) && !/@import/i.test(html));
check('无 fetch/XHR', !/\bfetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html));
check('离线单文件内联 DATA', html.includes('const DATA = ') && html.includes('"questionCards"'));
check('15 张真题卡 id 全部在页内', data.questionCards.every((q) => html.includes(q.id)));
check('7 张复合卡 id 全部在页内', data.compositeCards.every((c) => html.includes(c.id)));
check('4 张题型卡 id 全部在页内', data.typeCards.every((t) => html.includes(t.id)));
check('三句话样式类存在', html.includes('s-rec') && html.includes('s-jud') && html.includes('s-exc'));
check('页内脚本语法未含未转义模板占位', !html.includes('${json}') && !html.includes('${css}'));
check('data 规模标记 15/4/7', data.stats.questionCards === 15 && data.stats.typeCards === 4 && data.stats.compositeCards === 7);

fs.writeFileSync(path.join(DIR, 'verify-html-report.json'), JSON.stringify({ date: '2026-12-31', pass, fail, htmlSha256: sha, results }, null, 2) + '\n', 'utf8');
console.log(results.join('\n'));
console.log((fail === 0 ? 'PHYSICS_CARDS_HTML_VERIFY_PASS ' : 'PHYSICS_CARDS_HTML_VERIFY_FAIL ') + pass + '/' + (pass + fail));
process.exit(fail === 0 ? 0 : 1);
