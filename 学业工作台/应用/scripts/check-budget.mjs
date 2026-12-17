// 首屏预算闸门：data.js 是同步阻塞加载，体积与解析耗时一旦涨上去，老机器首屏就变慢。
// 基线（2026-12-16 拆出题库后实测）：611 KB / 编译+解析约 10–30 ms。阈值只降不升；要涨必须先拆包再改这里。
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

/* 题库正本必须按学科分片按需装载：首屏不许再带 questions，清单与分片题数必须与首屏一致 */
const budget = JSON.parse(fs.readFileSync(path.join(APP, 'contracts', 'payload-budget.json'), 'utf8').replace(/^\uFEFF/, ''));
const CHUNK_MAX = Number(budget.quizChunkMaxBytes) || 400000;
const total = Number(data.quiz && data.quiz.count) || 0;
const inline = Array.isArray(data.quiz && data.quiz.questions) ? data.quiz.questions.length : 0;
if (inline) fails.push(`DATA.quiz.questions 又在首屏里（${inline} 题），应落 data/quiz-bank.js 按需装载`);
const BANK = path.join(APP, data.quiz && data.quiz.bank ? data.quiz.bank : 'data/quiz-bank.js');
let bankKb = '缺';
let chunkNote = '';
if (!fs.existsSync(BANK)) {
  if (total) fails.push(`题库清单不存在：${path.relative(APP, BANK)}`);
} else {
  bankKb = (fs.statSync(BANK).size / 1024).toFixed(1);
  const bctx = vm.createContext({ window: {} });
  let manifest = null;
  try {
    vm.runInContext(fs.readFileSync(BANK, 'utf8'), bctx);
    manifest = bctx.window.WB_QUIZ_BANK || {};
  } catch (e) {
    fails.push(`题库清单读不出来：${e && e.message ? e.message : e}`);
  }
  if (manifest) {
    const chunks = manifest.chunks || {};
    const keys = Object.keys(chunks);
    if (total && !keys.length) fails.push('题库清单缺少 chunks 分片映射');
    let sum = 0;
    const seen = new Set();
    for (const subj of keys) {
      const relChunk = chunks[subj];
      const full = path.join(APP, relChunk);
      if (!fs.existsSync(full)) { fails.push(`题库分片不存在：${relChunk}`); continue; }
      const bytes = fs.statSync(full).size;
      if (bytes > CHUNK_MAX) fails.push(`题库分片 ${relChunk} ${bytes} B 超单片上限 ${CHUNK_MAX} B`);
      const cctx = vm.createContext({ window: {} });
      try {
        vm.runInContext(fs.readFileSync(full, 'utf8'), cctx);
        const list = (cctx.window.WB_QUIZ_CHUNKS || {})[subj];
        if (!Array.isArray(list)) { fails.push(`题库分片 ${relChunk} 未导出 ${subj} 题目数组`); continue; }
        const declared = Number(data.quiz.bySubject && data.quiz.bySubject[subj]) || 0;
        if (list.length !== declared) fails.push(`题库分片 ${relChunk} ${list.length} 题 ≠ 首屏声明 ${subj} ${declared} 题`);
        for (const q of list) {
          if (!q || !q.no) continue;
          if (seen.has(q.no)) fails.push(`题号跨片重复：${q.no}`);
          seen.add(q.no);
        }
        sum += list.length;
      } catch (e) {
        fails.push(`题库分片 ${relChunk} 读不出来：${e && e.message ? e.message : e}`);
      }
    }
    if (total && sum !== total) fails.push(`题库分片合计 ${sum} 题 ≠ 首屏声明 ${total} 题`);
    const metaChunks = data.quiz && data.quiz.chunks ? Object.keys(data.quiz.chunks).sort().join(',') : '';
    if (metaChunks !== keys.slice().sort().join(',')) fails.push('首屏 quiz.chunks 与题库清单 chunks 不一致');
    chunkNote = `；分片 ${keys.length} 个，合计 ${sum} 题`;
  }
}

const kb = (v) => Buffer.byteLength(JSON.stringify(v ?? null), 'utf8') / 1024;
const heavy = Object.entries(data)
  .map(([k, v]) => ({ k, kb: Math.round(kb(v)) }))
  .filter((x) => x.kb >= HEAVY_KB)
  .sort((a, b) => b.kb - a.kb);

for (const f of fails) console.log('FAIL ' + f);
console.log(`data.js ${(bytes / 1024).toFixed(0)} KB，编译+解析 ${ms.toFixed(1)} ms；题库清单 ${bankKb} KB${chunkNote}（${total} 题）`);
console.log('重块：' + (heavy.map((x) => `${x.k} ${x.kb} KB`).join('、') || '无'));
console.log(`check-budget：${fails.length ? 'FAIL ' + fails.length : 'PASS'}`);
process.exit(fails.length ? 1 : 0);