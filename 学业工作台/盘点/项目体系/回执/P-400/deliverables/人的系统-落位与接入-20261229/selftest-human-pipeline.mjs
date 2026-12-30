// 人的系统联调自测（selftest-human-pipeline.mjs）—— human-signal ↔ human-weekly ↔ human-store 两用户隔离。
// 在系统临时目录跑，不碰工程数据。用法：node selftest-human-pipeline.mjs ；末行 JSON {passed,total,failed}；exit 0/1
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { importExport, SCHEMA } from './human-store.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'human-pipeline-'));
const data = path.join(dir, 'data');
const node = (script, args) => { const r = spawnSync(process.execPath, [path.join(here, script), ...args], { encoding: 'utf8', timeout: 60000 }); return { status: r.status, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() }; };
const mk = (id, ts, type, data, userId) => ({ id, ts, type, data, src: 'self', conf: 'A', note: '', device: 'dev-t', ...(userId ? { userId } : {}) });
const ex = (userId, records) => ({ schema: SCHEMA, userId, deviceId: 'dev-t', records });

// u-main：最近 state 精力 1（+ 4 件 3 天内到期计划）→ 疲惫 M-04；u-test：精力 5、无计划 → 兜底
const main = [
  mk('m-1', '2026-12-29T08:00:00Z', 'state', { mood: 2, energy: 1, stress: 4 }),
  mk('m-2', '2026-12-30T08:00:00Z', 'state', { mood: 2, energy: 1, stress: 4 }),
  mk('m-3', '2026-12-30T09:00:00Z', 'plan', { title: 'a', due: '2026-12-31' }),
  mk('m-4', '2026-12-30T09:00:00Z', 'plan', { title: 'b', due: '2026-12-31' }),
  mk('m-5', '2026-12-30T09:00:00Z', 'plan', { title: 'c', due: '2026-12-30' }),
  mk('m-6', '2026-12-30T09:00:00Z', 'plan', { title: 'd', due: '2026-12-31' }),
];
const test = [
  mk('t-1', '2026-12-30T08:00:00Z', 'state', { mood: 5, energy: 5, stress: 1 }),
  mk('t-2', '2026-12-30T10:00:00Z', 'progress', { subject: '数学', minutes: 30, evidence: 'A' }),
];
const results = [];
const t = (name, fn) => { try { const ok = fn(); results.push({ name, ok: ok !== false }); } catch (e) { results.push({ name, ok: false, err: e.message }); } };
const J = (s) => JSON.parse(s);

t('01 落盘两用户', () => importExport(data, ex('u-main', main)).added === 6 && importExport(data, ex('u-test', test)).added === 2);
let sm, st;
t('02 signal u-main：疲惫 M-04（低精力优先）', () => { const r = node('human-signal.mjs', [data, '--userId=u-main', '--asof=2026-12-30']); sm = J(r.out); return r.status === 0 && sm.recommend.class === '疲惫' && sm.recommend.card === 'M-04' && sm.signals.consecutiveLowEnergy === 2 && sm.signals.plansDueSoon === 4; });
t('03 signal u-test：无信号 → 兜底', () => { const r = node('human-signal.mjs', [data, '--userId=u-test', '--asof=2026-12-30']); st = J(r.out); return r.status === 0 && st.recommend.fallback === true && st.total === 2; });
t('04 隔离：u-main 只见本桶 6 条（无 u-test 记录）', () => sm.total === 6 && sm.userId === 'u-main');
t('05 隔离：u-test 只见本桶 2 条', () => st.total === 2 && st.userId === 'u-test');
t('06 跨桶记录被 human-store check 拦下', () => { fs.writeFileSync(path.join(data, 'u-test/records.jsonl'), fs.readFileSync(path.join(data, 'u-test/records.jsonl'), 'utf8') + JSON.stringify(mk('t-x', '2026-12-30T11:00:00Z', 'state', { energy: 1 }, 'u-main')) + '\n'); const r = node('human-store.mjs', [data, 'check']); const o = J(r.out); return r.status === 1 && o.ok === false && o.rows.find((x) => x.userId === 'u-test').crossBucket === true; });
t('07 还原后 check ok', () => { importExport; fs.writeFileSync(path.join(data, 'u-test/records.jsonl'), test.map((r) => JSON.stringify(r)).join('\n') + '\n'); const r = node('human-store.mjs', [data, 'check']); return r.status === 0 && J(r.out).ok === true; });
let wk;
t('08 weekly u-main JSON：schema v0.2 + signal 联调（M-04）', () => { const r = node('human-weekly.mjs', [data, '--userId=u-main', '--asof=2026-12-30', '--days=2']); wk = J(r.out); return r.status === 0 && wk.schema === 'shouzhong/human-weekly/v0.2' && wk.signal.recommend.card === 'M-04' && wk.totalAll === 6; });
t('09 weekly u-main Markdown 含「信号与建议」段', () => { const out = path.join(dir, 'w-main.md'); const r = node('human-weekly.mjs', [data, '--userId=u-main', '--asof=2026-12-30', '--days=2', '--out=' + out]); const md = fs.readFileSync(out, 'utf8'); return r.status === 0 && md.includes('## 信号与建议') && md.includes('M-04') && md.includes('疲惫'); });
t('10 weekly u-test：兜底且只见 2 条', () => { const r = node('human-weekly.mjs', [data, '--userId=u-test', '--asof=2026-12-30', '--days=2']); const o = J(r.out); return r.status === 0 && o.signal.recommend.fallback === true && o.totalAll === 2; });
t('11 导出件输入：signal 与 dataRoot 结果一致', () => { const out = path.join(dir, 'exp-main.json'); node('human-store.mjs', [data, 'export', 'u-main', out]); const r = node('human-signal.mjs', [out, '--asof=2026-12-30']); const o = J(r.out); return r.status === 0 && o.total === 6 && o.recommend.card === 'M-04' && o.signals.consecutiveLowEnergy === 2; });
t('12 不存在的 userId 目录 → 空记录 + 兜底（不抛错）', () => { const r = node('human-signal.mjs', [data, '--userId=u-nobody', '--asof=2026-12-30']); const o = J(r.out); return r.status === 0 && o.total === 0 && o.recommend.fallback === true; });

fs.rmSync(dir, { recursive: true, force: true });
const passed = results.filter((r) => r.ok).length;
console.log(JSON.stringify({ passed, total: results.length, failed: results.filter((r) => !r.ok) }));
for (const r of results) if (!r.ok) console.log('FAIL', r.name, r.err || '');
process.exit(passed === results.length ? 0 : 1);
