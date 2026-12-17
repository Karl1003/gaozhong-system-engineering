// 首屏预算闸门：data.js 是同步阻塞加载，体积与解析耗时一旦涨上去，老机器首屏就变慢。
// 自产题库已隔离：活动区必须是 0 题，且不得残留 quiz-bank 清单或分片。阈值只降不升。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(APP, 'src', 'data.js');
const MAX_BYTES = 800_000;
const MAX_PARSE_MS = 60;
const HEAVY_KB = 200;

const src = fs.readFileSync(FILE, 'utf8');
const bytes = Buffer.byteLength(src, 'utf8');
const ctx = vm.createContext({});
const t0 = performance.now();
vm.runInContext(src + '\n;globalThis.__D = DATA;', ctx);
const ms = performance.now() - t0;
const data = ctx.__D;

const fails = [];
if (bytes > MAX_BYTES) fails.push(`体积 ${(bytes / 1024).toFixed(0)} KB 超上限 ${MAX_BYTES / 1024} KB`);
if (ms > MAX_PARSE_MS) fails.push(`编译+解析 ${ms.toFixed(1)} ms 超上限 ${MAX_PARSE_MS} ms`);

const quiz = data.quiz || {};
const total = Number(quiz.count) || 0;
const inline = Array.isArray(quiz.questions) ? quiz.questions.length : 0;
if (total !== 0) fails.push(`活动题库必须为 0 题，当前 DATA.quiz.count=${total}`);
if (inline) fails.push(`DATA.quiz.questions 不得载入首屏（${inline} 题）`);
if (quiz.kind !== 'quiz-quarantined') fails.push(`DATA.quiz.kind 应为 quiz-quarantined，当前=${quiz.kind || '空'}`);
if (quiz.byType && ((Number(quiz.byType.objective) || 0) + (Number(quiz.byType.subjective) || 0)) > 0) fails.push('DATA.quiz.byType 不应再有活动题');
const staleBank = path.join(APP, 'data', 'quiz-bank.js');
const staleDir = path.join(APP, 'data', 'quiz-bank');
if (fs.existsSync(staleBank)) fails.push('残留过期生成物 data/quiz-bank.js，应删除');
if (fs.existsSync(staleDir)) fails.push('残留过期生成物 data/quiz-bank/，应删除');

const kb = (v) => Buffer.byteLength(JSON.stringify(v ?? null), 'utf8') / 1024;
const heavy = Object.entries(data)
  .map(([k, v]) => ({ k, kb: Math.round(kb(v)) }))
  .filter((x) => x.kb >= HEAVY_KB)
  .sort((a, b) => b.kb - a.kb);

for (const f of fails) console.log('FAIL ' + f);
console.log(`data.js ${(bytes / 1024).toFixed(0)} KB，编译+解析 ${ms.toFixed(1)} ms；活动题库 0 题（自产题库已隔离，无分片）`);
console.log('重块：' + (heavy.map((x) => `${x.k} ${x.kb} KB`).join('、') || '无'));
console.log(`check-budget：${fails.length ? 'FAIL ' + fails.length : 'PASS'}`);
process.exit(fails.length ? 1 : 0);