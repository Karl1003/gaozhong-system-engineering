// 首屏性能观察：体积与解析耗时只作观察，超线报 WARN 不阻断；题库结构仍为硬闸门。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contract = JSON.parse(fs.readFileSync(path.join(APP, 'contracts', 'performance-observation.json'), 'utf8').replace(/^\uFEFF/, ''));
const observe = contract.firstScreen || {};
const FILE = path.join(APP, 'src', 'data.js');
const OBSERVE_BYTES = observe.dataBytes || 0;
const OBSERVE_PARSE_MS = observe.parseMs || 0;
const HEAVY_KB = observe.heavyKb || 200;
const EXAM_SHARD_OBSERVE = observe.examShardBytes || 0;

const src = fs.readFileSync(FILE, 'utf8');
const bytes = Buffer.byteLength(src, 'utf8');
const ctx = vm.createContext({});
const t0 = performance.now();
vm.runInContext(src + '\n;globalThis.__D = DATA;', ctx);
const ms = performance.now() - t0;
const data = ctx.__D;

const fails = [];
const warns = [];
if (OBSERVE_BYTES && bytes > OBSERVE_BYTES) warns.push(`体积 ${(bytes / 1024).toFixed(0)} KB 超观察线 ${OBSERVE_BYTES / 1024} KB`);
if (OBSERVE_PARSE_MS && ms > OBSERVE_PARSE_MS) warns.push(`编译+解析 ${ms.toFixed(1)} ms 超观察线 ${OBSERVE_PARSE_MS} ms`);

const quiz = data.quiz || {};
const total = Number(quiz.count) || 0;
const inline = Array.isArray(quiz.questions) ? quiz.questions.length : 0;
if (!(total > 0)) fails.push(`真实题库必须有题，当前 DATA.quiz.count=${total}`);
if (inline) fails.push(`DATA.quiz.questions 不得载入首屏（${inline} 题）`);
if (quiz.kind !== 'quiz-authentic') fails.push(`DATA.quiz.kind 应为 quiz-authentic，当前=${quiz.kind || '空'}`);
if (quiz.bank !== 'data/quiz-index.js') fails.push(`DATA.quiz.bank 应为 data/quiz-index.js，当前=${quiz.bank || '空'}`);
const chunks = Object.values(quiz.chunks || {});
if (!chunks.length) fails.push('DATA.quiz.chunks 为空：没有按需分片清单');
for (const [key, c] of Object.entries(quiz.chunks || {})) {
  if (!c || !c.file || !fs.existsSync(path.join(APP, c.file))) fails.push(`题库存分片缺失：${key} → ${c && c.file}`);
  if (c && !(c.count > 0)) fails.push(`题库存分片题数非法：${key}`);
}
if (!fs.existsSync(path.join(APP, 'data', 'quiz-index.js'))) fails.push('缺少 data/quiz-index.js');
const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
if (/data\/quiz\/[^"']+\.js/.test(html)) fails.push('index.html 不得同步加载题库分片');
const examShards = fs.readdirSync(path.join(APP, 'data', 'subview')).filter((n) => /^exam-[A-Z]{2}\.js$/.test(n)).sort();
const examSubjects = ['SX', 'WL', 'HX', 'SW', 'YW', 'YY'];
for (const s of examSubjects) if (!examShards.includes(`exam-${s}.js`)) fails.push(`缺少考试分片 data/subview/exam-${s}.js`);
for (const f of examShards) {
  const b = fs.statSync(path.join(APP, 'data', 'subview', f)).size;
  if (EXAM_SHARD_OBSERVE && b > EXAM_SHARD_OBSERVE) warns.push(`${f} ${b} B 超观察线 ${EXAM_SHARD_OBSERVE} B`);
}

const staleBank = path.join(APP, 'data', 'quiz-bank.js');
const staleDir = path.join(APP, 'data', 'quiz-bank');
if (fs.existsSync(staleBank)) fails.push('残留过期生成物 data/quiz-bank.js，应删除');
if (fs.existsSync(staleDir)) fails.push('残留过期生成物 data/quiz-bank/，应删除');

const kb = (v) => Buffer.byteLength(JSON.stringify(v ?? null), 'utf8') / 1024;
const heavy = Object.entries(data)
  .map(([k, v]) => ({ k, kb: Math.round(kb(v)) }))
  .filter((x) => x.kb >= HEAVY_KB)
  .sort((a, b) => b.kb - a.kb);

/* 载荷观察（原 check-payload 第 17 步）并入首屏预算：只 WARN，不阻断。 */
const payloadObs = contract.payload || {};
const payloadRows = [];
let payloadTotal = 0;
const syncTags = [...html.matchAll(/<script\b([^>]*)>/gi)]
  .map((m) => m[1])
  .filter((a) => /src=/.test(a) && !/\b(defer|async)\b/.test(a));
for (const attrs of syncTags) {
  const m = attrs.match(/src="([^"]+)"/);
  if (!m) continue;
  const rel = m[1].split('?')[0];
  const full = path.join(APP, rel);
  if (!fs.existsSync(full)) continue;
  const bytes = fs.statSync(full).size;
  payloadRows.push({ rel, bytes });
  payloadTotal += bytes;
}
for (const [rel, limit] of Object.entries(payloadObs.fileBytes || {})) {
  if (!limit) continue;
  const full = path.join(APP, rel);
  if (!fs.existsSync(full)) continue;
  const bytes = fs.statSync(full).size;
  if (bytes > limit) warns.push(`[载荷] ${rel} ${bytes} B 超观察线 ${limit} B`);
}
if (payloadObs.totalBytes && payloadTotal > payloadObs.totalBytes) warns.push(`[载荷] 入口同步脚本 ${payloadTotal} B 超观察线 ${payloadObs.totalBytes} B`);
if (payloadObs.targetBytes && payloadTotal > payloadObs.targetBytes) warns.push(`[载荷] 入口同步脚本未达 ${(payloadObs.targetBytes / 1024).toFixed(0)} KiB 拆包参考线：超出 ${payloadTotal - payloadObs.targetBytes} B`);
const payloadTop = [...payloadRows].sort((a, b) => b.bytes - a.bytes).slice(0, 5);
if (payloadRows.length) console.log(`载荷观察（原 check-payload 并入）：${payloadRows.length} 个入口同步脚本，合计 ${(payloadTotal / 1024).toFixed(1)} KiB；重块：${payloadTop.map((r) => `${r.rel} ${(r.bytes / 1024).toFixed(1)} KiB`).join('、')}`);

for (const w of warns) console.log('WARN ' + w);
for (const f of fails) console.log('FAIL ' + f);
console.log(`data.js ${(bytes / 1024).toFixed(0)} KB，编译+解析 ${ms.toFixed(1)} ms；真实题库 ${total} 题，${chunks.length} 个按需分片（体积与耗时仅观察，不阻断）`);
console.log(`考试分片 ${examShards.length} 个，参考线 ${EXAM_SHARD_OBSERVE} B：` + examShards.map((n) => `${n.replace(/^exam-|\.js$/g, '')} ${(fs.statSync(path.join(APP, 'data', 'subview', n)).size / 1024).toFixed(0)} KB`).join('、'));
console.log('重块：' + (heavy.map((x) => `${x.k} ${x.kb} KB`).join('、') || '无'));
console.log(`check-budget：${fails.length ? 'FAIL ' + fails.length : 'PASS'}`);
process.exit(fails.length ? 1 : 0);