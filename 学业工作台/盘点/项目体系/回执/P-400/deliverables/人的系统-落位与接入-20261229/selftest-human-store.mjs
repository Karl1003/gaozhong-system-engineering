// human-store.mjs 自测（12 用例）——在系统临时目录跑，不碰工程数据。
// 用法：node selftest-human-store.mjs ；末行 JSON {passed,total,failed}；exit 0/1
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importExport, loadRecords, checkAll, validateRecord, validUserId, userDir, SCHEMA } from './human-store.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'human-store-selftest-'));
const results = [];
const t = (name, fn) => { try { const ok = fn(); results.push({ name, ok: ok !== false }); } catch (e) { results.push({ name, ok: false, err: e.message }); } };
const throws = (fn) => { try { fn(); return false; } catch { return true; } };
const ex = (userId, records) => ({ schema: SCHEMA, userId, deviceId: 'dev-x', records });
const rec = (id, type, data, userId) => ({ id, ts: '2026-12-29T10:00:00Z', type, data, src: 'self', conf: 'A', note: '', device: 'dev-x', ...(userId ? { userId } : {}) });

t('01 空库 users.json 为空', () => { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(path.join(dataDir, 'users.json'), '[]'); return JSON.parse(fs.readFileSync(path.join(dataDir, 'users.json'), 'utf8')).length === 0; });
t('02 import u-main 1 条 state', () => { const r = importExport(dataDir, ex('u-main', [rec('h-1', 'state', { mood: 4 })])); return r.added === 1 && r.total === 1; });
t('03 import u-test 1 条 progress', () => { const r = importExport(dataDir, ex('u-test', [rec('h-2', 'progress', { subject: '数学', minutes: 40, evidence: 'A' })])); return r.added === 1 && r.total === 1; });
t('04 重复 import u-main 去重', () => { const r = importExport(dataDir, ex('u-main', [rec('h-1', 'state', { mood: 4 })])); return r.added === 0 && r.total === 1; });
t('05 check 两桶 ok', () => { const c = checkAll(dataDir); return c.length === 2 && c.every((x) => x.ok && x.bad === 0 && x.crossBucket === false); });
t('06 list u-main 只见本桶', () => { const a = loadRecords(dataDir, 'u-main'); return a.length === 1 && a[0].id === 'h-1' && a[0].type === 'state'; });
t('07 隔离：u-main 无 u-test 记录', () => { const a = loadRecords(dataDir, 'u-main'); return !a.some((r) => r.id === 'h-2' || r.type === 'progress'); });
t('08 拒非法 userId ../evil', () => throws(() => importExport(dataDir, ex('../evil', []))) && !validUserId('../evil') && throws(() => userDir(dataDir, '../evil')));
t('09 拒非法记录（ts/type/src/conf）', () => { const e = validateRecord({ id: 'x', ts: 'bad', type: 'zzz', data: {}, src: 'me', conf: 'Z' }); return e.length >= 4 && throws(() => importExport(dataDir, ex('u-bad', [{ id: 'x', ts: 'bad', type: 'zzz', data: {}, src: 'me', conf: 'Z' }]))); });
t('10 export 件可读且 schema 对', () => { const out = path.join(dataDir, 'out.json'); fs.writeFileSync(out, JSON.stringify(ex('u-test', loadRecords(dataDir, 'u-test')))); const o = JSON.parse(fs.readFileSync(out, 'utf8')); return o.schema === SCHEMA && o.userId === 'u-test' && o.records.length === 1; });
t('11 文件布局（users.json + 每用户 records.jsonl/meta.json）', () => ['users.json', 'u-main/records.jsonl', 'u-main/meta.json', 'u-test/records.jsonl', 'u-test/meta.json'].every((f) => fs.existsSync(path.join(dataDir, f))));
t('12 跨桶记录被 check 标出', () => { fs.writeFileSync(path.join(dataDir, 'u-main/records.jsonl'), loadRecords(dataDir, 'u-main').concat([rec('h-x', 'state', { mood: 1 }, 'u-test')]).map((r) => JSON.stringify(r)).join('\n') + '\n'); const c = checkAll(dataDir).find((x) => x.userId === 'u-main'); return c && c.crossBucket === true && c.ok === false; });

fs.rmSync(dataDir, { recursive: true, force: true });
const passed = results.filter((r) => r.ok).length;
console.log(JSON.stringify({ passed, total: results.length, failed: results.filter((r) => !r.ok) }));
for (const r of results) if (!r.ok) console.log('FAIL', r.name, r.err || '');
process.exit(passed === results.length ? 0 : 1);
