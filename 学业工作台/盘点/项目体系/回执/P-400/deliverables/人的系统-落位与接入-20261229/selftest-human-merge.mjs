// human-merge.mjs 自测（12 用例）——在系统临时目录跑，不碰工程数据。
// 用法：node selftest-human-merge.mjs ；末行 JSON {passed,total,failed}；exit 0/1
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { importExport, SCHEMA } from './human-store.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'human-merge-'));
const cli = (args) => { const r = spawnSync(process.execPath, [path.join(here, 'human-merge.mjs'), ...args], { encoding: 'utf8', timeout: 60000 }); return { status: r.status, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() }; };
const mk = (id, ts, type, data, device = 'd1') => ({ id, ts, type, data, src: 'self', conf: 'A', note: '', device });
const ex = (userId, deviceId, records) => ({ schema: SCHEMA, userId, deviceId, records });
const write = (name, obj) => { const f = path.join(dir, name); fs.writeFileSync(f, JSON.stringify(obj)); return f; };

const A = ex('u-main', 'd1', [
  mk('s-1', '2026-12-28T08:00:00Z', 'state', { mood: 3, energy: 2 }, 'd1'),
  mk('s-2', '2026-12-29T08:00:00Z', 'state', { mood: 2, energy: 1 }, 'd1'),
  mk('p-1', '2026-12-29T09:00:00Z', 'plan', { title: '数学', due: '2026-12-31' }, 'd1'),
  mk('s-4', '2026-12-30T08:00:00Z', 'state', { mood: 2, energy: 1 }, 'd1'),
]);
const B = ex('u-main', 'd2', [
  mk('s-2', '2026-12-29T08:00:00Z', 'state', { mood: 2, energy: 1 }, 'd2'),
  mk('s-3', '2026-12-30T07:00:00Z', 'state', { mood: 3, energy: 3 }, 'd2'),
  mk('p-1', '2026-12-29T09:00:00Z', 'plan', { title: '数学错题', due: '2026-12-31' }, 'd2'),
  mk('s-4', '2026-12-30T09:00:00Z', 'state', { mood: 4, energy: 4 }, 'd2'),
]);
const C = ex('u-main', 'd3', [mk('g-1', '2026-12-30T10:00:00Z', 'progress', { subject: '数学', minutes: 30 }, 'd3')]);
const fA = write('a.json', A), fB = write('b.json', B), fC = write('c.json', C);
const fOther = write('other.json', ex('u-test', 'd1', [mk('x-1', '2026-12-30T10:00:00Z', 'state', { mood: 4 }) ]));
const out = path.join(dir, 'merged.json');

const results = [];
const t = (name, fn) => { try { const ok = fn(); results.push({ name, ok: ok !== false }); } catch (e) { results.push({ name, ok: false, err: e.message }); } };
let r1, J1, merged;
t('01 合并 A+B：去重后 5 条（总 8 条）', () => { r1 = cli([out, fA, fB]); J1 = JSON.parse(r1.out); merged = JSON.parse(fs.readFileSync(out, 'utf8')); return r1.status === 0 && J1.totalIn === 8 && J1.uniqueOut === 5; });
t('02 同 id 同内容算重复 1 条', () => J1.duplicates === 1);
t('03 同 id 不同内容算冲突 2 条', () => J1.conflicts === 2 && J1.conflictRows.length === 2);
t('04 冲突字段可指出（p-1 的 title）', () => { const c = J1.conflictRows.find((x) => x.id === 'p-1'); return c && c.fields.includes('title'); });
t('05 ts 相同 → 保留先输入（p-1 = 数学）', () => merged.records.find((r) => r.id === 'p-1').data.title === '数学');
t('06 ts 较晚者胜（s-4 = 精力 4）', () => merged.records.find((r) => r.id === 's-4').data.energy === 4 && merged.records.find((r) => r.id === 's-4').ts === '2026-12-30T09:00:00Z');
t('07 输出按 ts 升序', () => { const ts = merged.records.map((r) => r.ts); return JSON.stringify(ts) === JSON.stringify([...ts].sort()); });
t('08 分类计数 state 4 / plan 1', () => J1.perType.state === 4 && J1.perType.plan === 1);
t('09 跨 userId → exit 1 且不写输出', () => { const o2 = path.join(dir, 'bad.json'); const r = cli([o2, fA, fOther]); return r.status === 1 && /跨用户/.test(r.err) && !fs.existsSync(o2); });
t('10 合并件可被 human-store 导入（5 条全进）', () => { const data = path.join(dir, 'data'); const x = importExport(data, merged); return x.added === 5 && x.total === 5; });
t('11 --strict 有冲突 → exit 1；无冲突 → exit 0', () => { const r2 = cli([path.join(dir, 's1.json'), fA, fB, '--strict']); const r3 = cli([path.join(dir, 's2.json'), fA, fC, '--strict']); return r2.status === 1 && r3.status === 0; });
t('12 输出 deviceId=merged 且每记录保留原 device', () => merged.deviceId === 'merged' && merged.records.find((r) => r.id === 's-3').device === 'd2');

fs.rmSync(dir, { recursive: true, force: true });
const passed = results.filter((r) => r.ok).length;
console.log(JSON.stringify({ passed, total: results.length, failed: results.filter((r) => !r.ok) }));
for (const r of results) if (!r.ok) console.log('FAIL', r.name, r.err || '');
process.exit(passed === results.length ? 0 : 1);
