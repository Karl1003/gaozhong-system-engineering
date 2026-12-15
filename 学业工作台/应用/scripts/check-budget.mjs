// 首屏预算闸门：data.js 是同步阻塞加载，体积与解析耗时一旦涨上去，老机器首屏就变慢。
// 基线（2026-12-15 实测）：1,495 KB / 编译+解析 43 ms。阈值只降不升；要涨必须先拆包再改这里。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(APP, 'src', 'data.js');
const MAX_BYTES = 1_600_000;
const MAX_PARSE_MS = 90;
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

const kb = (v) => Buffer.byteLength(JSON.stringify(v ?? null), 'utf8') / 1024;
const heavy = Object.entries(data)
  .map(([k, v]) => ({ k, kb: Math.round(kb(v)) }))
  .filter((x) => x.kb >= HEAVY_KB)
  .sort((a, b) => b.kb - a.kb);

for (const f of fails) console.log('FAIL ' + f);
console.log(`data.js ${(bytes / 1024).toFixed(0)} KB，编译+解析 ${ms.toFixed(1)} ms`);
console.log('重块：' + heavy.map((x) => `${x.k} ${x.kb} KB`).join('、'));
console.log(`check-budget：${fails.length ? 'FAIL ' + fails.length : 'PASS'}`);
process.exit(fails.length ? 1 : 0);