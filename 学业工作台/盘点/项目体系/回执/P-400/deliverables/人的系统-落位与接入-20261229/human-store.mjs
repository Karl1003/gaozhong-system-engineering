// 人的系统 · 落盘存储（human-store.mjs）v0.1 —— 按 userId 分目录的 records.jsonl，零依赖 Node 18+。
// 用法：
//   node human-store.mjs <dataDir> init
//   node human-store.mjs <dataDir> import <export.json>     # 录入器 v0.2 导出件 → <dataDir>/<userId>/records.jsonl（按 id 去重）
//   node human-store.mjs <dataDir> list <userId>
//   node human-store.mjs <dataDir> export <userId> <out.json>
//   node human-store.mjs <dataDir> check                   # 全部用户：格式、userId 合法性、跨桶
// 布局：<dataDir>/users.json；<dataDir>/<userId>/meta.json；<dataDir>/<userId>/records.jsonl
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCHEMA = 'shouzhong/human-record/v0.2';
export const TYPES = ['state', 'change', 'plan', 'method', 'progress', 'context'];
export const SRCS = ['self', 'other', 'system'];
export const CONFS = ['A', 'B', 'C'];
const UID = /^[a-z0-9][a-z0-9_-]{0,31}$/;

export function validUserId(u) { return typeof u === 'string' && UID.test(u); }
export function userDir(dataDir, userId) {
  if (!validUserId(userId)) throw new Error('非法 userId：' + userId);
  return path.join(dataDir, userId);
}
export function validateRecord(r) {
  const errs = [];
  if (!r || typeof r !== 'object') return ['记录不是对象'];
  if (!r.id || typeof r.id !== 'string') errs.push('缺 id');
  if (!r.ts || isNaN(Date.parse(r.ts))) errs.push('ts 非法');
  if (!TYPES.includes(r.type)) errs.push('type 非法：' + r.type);
  if (!SRCS.includes(r.src || 'self')) errs.push('src 非法：' + r.src);
  if (!CONFS.includes(r.conf || 'A')) errs.push('conf 非法：' + r.conf);
  if (!r.data || typeof r.data !== 'object') errs.push('缺 data');
  return errs;
}
function readUsers(dataDir) {
  const f = path.join(dataDir, 'users.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
}
function writeUsers(dataDir, users) {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'users.json'), JSON.stringify(users, null, 2));
}
function ensureUser(dataDir, userId, name = '') {
  const users = readUsers(dataDir);
  if (!users.some((u) => u.id === userId)) { users.push({ id: userId, name, created: new Date().toISOString() }); writeUsers(dataDir, users); }
  const d = userDir(dataDir, userId); fs.mkdirSync(d, { recursive: true }); return d;
}
export function loadRecords(dataDir, userId) {
  const f = path.join(userDir(dataDir, userId), 'records.jsonl');
  if (!fs.existsSync(f)) return [];
  return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
}
function saveRecords(dataDir, userId, recs) {
  const d = ensureUser(dataDir, userId);
  fs.writeFileSync(path.join(d, 'records.jsonl'), recs.map((r) => JSON.stringify(r)).join('\n') + (recs.length ? '\n' : ''));
  fs.writeFileSync(path.join(d, 'meta.json'), JSON.stringify({ schema: SCHEMA, userId, deviceId: recs[0] && recs[0].device || null, count: recs.length, updatedAt: new Date().toISOString() }, null, 2));
}
export function importExport(dataDir, exportObj) {
  if (!exportObj || exportObj.schema !== SCHEMA) throw new Error('schema 不符：' + (exportObj && exportObj.schema));
  const userId = exportObj.userId;
  if (!validUserId(userId)) throw new Error('非法 userId：' + userId);
  const recs = Array.isArray(exportObj.records) ? exportObj.records : [];
  const bad = recs.map((r, i) => ({ i, errs: validateRecord(r) })).filter((x) => x.errs.length);
  if (bad.length) throw new Error('有非法记录：' + JSON.stringify(bad.slice(0, 3)));
  const cur = loadRecords(dataDir, userId); const ids = new Set(cur.map((r) => r.id));
  let add = 0; for (const r of recs) if (!ids.has(r.id)) { cur.push(r); ids.add(r.id); add++; }
  saveRecords(dataDir, userId, cur);
  return { userId, imported: recs.length, added: add, total: cur.length };
}
export function checkAll(dataDir) {
  const out = [];
  for (const u of readUsers(dataDir)) {
    if (!validUserId(u.id)) { out.push({ userId: u.id, ok: false, err: '非法 userId' }); continue; }
    const recs = loadRecords(dataDir, u.id);
    const bad = recs.map((r, i) => ({ i, errs: validateRecord(r) })).filter((x) => x.errs.length);
    const other = recs.some((r) => r.userId && r.userId !== u.id);
    out.push({ userId: u.id, count: recs.length, bad: bad.length, crossBucket: other, ok: bad.length === 0 && !other });
  }
  return out;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [dataDir, cmd, a, b] = process.argv.slice(2);
  if (!dataDir || !cmd) { console.error('用法见文件头'); process.exit(2); }
  const r = dataDir && path.resolve(dataDir);
  try {
    if (cmd === 'init') { fs.mkdirSync(r, { recursive: true }); if (!fs.existsSync(path.join(r, 'users.json'))) writeUsers(r, []); console.log(JSON.stringify({ ok: true, dataDir: r })); }
    else if (cmd === 'import') console.log(JSON.stringify(importExport(r, JSON.parse(fs.readFileSync(a, 'utf8')))));
    else if (cmd === 'list') console.log(JSON.stringify(loadRecords(r, a)));
    else if (cmd === 'export') { const recs = loadRecords(r, a); fs.writeFileSync(b, JSON.stringify({ schema: SCHEMA, userId: a, exportedAt: new Date().toISOString(), records: recs }, null, 2)); console.log(JSON.stringify({ ok: true, out: b, count: recs.length })); }
    else if (cmd === 'check') { const rows = checkAll(r); console.log(JSON.stringify({ users: rows.length, ok: rows.every((x) => x.ok), rows })); process.exit(rows.every((x) => x.ok) ? 0 : 1); }
    else { console.error('未知命令 ' + cmd); process.exit(2); }
  } catch (e) { console.error('ERR ' + e.message); process.exit(1); }
}
