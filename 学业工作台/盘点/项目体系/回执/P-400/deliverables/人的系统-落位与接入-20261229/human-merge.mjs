// 人的系统 · 多设备合并（human-merge.mjs）v0.1 —— 同一 userId、不同设备的导出件合并成一份导出件。
// 用法：node human-merge.mjs <out.json> <in1.json> <in2.json> [...] [--userId=u-main] [--strict]
// 规则：只允许同一 userId（不同 userId → 报错 exit 1，防串桶）；按 id 去重；同 id 同内容算重复；同 id 不同内容算冲突（保留 ts 较晚者，并列保留先出现者）；
//       输出按 ts 升序；不写数据根（只写 <out.json>）。--strict 时有冲突 → exit 1。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCHEMA = 'shouzhong/human-record/v0.2';

/** 纯函数：合并多份导出件，返回 {merged, report}。 */
export function mergeExports(inputs) {
  const list = inputs.map((o, i) => ({ i, userId: o && o.userId, records: Array.isArray(o && o.records) ? o.records : [], deviceId: o && o.deviceId }));
  if (!list.length) throw new Error('没有输入');
  const uid = list[0].userId;
  const bad = list.find((x) => x.userId !== uid);
  if (bad) throw new Error(`跨用户：输入 ${bad.i} 的 userId=${bad.userId} ≠ ${uid}（禁止跨 userId 合并）`);
  if (!uid) throw new Error('缺 userId');
  const byId = new Map(); // id -> {rec, srcIdx}
  const conflicts = [];
  let dup = 0;
  for (const x of list) for (const r of x.records) {
    if (!r || !r.id) throw new Error(`输入 ${x.i} 有记录缺 id`);
    const cur = byId.get(r.id);
    if (!cur) { byId.set(r.id, { rec: r, srcIdx: x.i }); continue; }
    const norm = (x) => JSON.stringify({ ...x, device: undefined }); // device 不参与比较：同一条记录在两台设备上 device 字段不同
    const same = norm(cur.rec) === norm(r);
    if (same) { dup++; continue; }
    const keepNew = String(r.ts || '') > String(cur.rec.ts || '');
    const kept = keepNew ? r : cur.rec, dropped = keepNew ? cur.rec : r;
    conflicts.push({ id: r.id, keptTs: kept.ts, droppedTs: dropped.ts, keptFrom: keepNew ? x.i : cur.srcIdx, droppedFrom: keepNew ? cur.srcIdx : x.i, fields: Object.keys(r.data || {}).filter((k) => JSON.stringify((r.data || {})[k]) !== JSON.stringify((cur.rec.data || {})[k])) });
    if (keepNew) byId.set(r.id, { rec: r, srcIdx: x.i });
  }
  const merged = [...byId.values()].map((v) => v.rec).sort((a, b) => String(a.ts).localeCompare(String(b.ts)));
  const perType = {};
  merged.forEach((r) => (perType[r.type] = (perType[r.type] || 0) + 1));
  const report = {
    schema: 'shouzhong/human-merge/v0.1', userId: uid, inputs: list.map((x) => ({ index: x.i, count: x.records.length, deviceId: x.deviceId || null })),
    totalIn: list.reduce((n, x) => n + x.records.length, 0), uniqueOut: merged.length, duplicates: dup, conflicts: conflicts.length, conflictRows: conflicts, perType,
  };
  return { merged: { schema: SCHEMA, userId: uid, deviceId: 'merged', exportedAt: new Date().toISOString().slice(0, 10), records: merged }, report };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const strict = args.includes('--strict');
  const rest = args.filter((a) => !a.startsWith('--'));
  const [out, ...ins] = rest;
  if (!out || ins.length < 2) { console.error('用法：node human-merge.mjs <out.json> <in1.json> <in2.json> [...] [--strict]'); process.exit(2); }
  try {
    const inputs = ins.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
    const { merged, report } = mergeExports(inputs);
    fs.writeFileSync(out, JSON.stringify(merged, null, 2));
    console.log(JSON.stringify({ ok: true, out, ...report }));
    process.exit(strict && report.conflicts > 0 ? 1 : 0);
  } catch (e) { console.error('ERR ' + e.message); process.exit(1); }
}
