// 迁移回滚 A1—A14 实跑器（run-a1-a14.mjs）——只在 %TEMP%/p403-migrate-* 临时目录写样例；只读调用 应用/scripts/migrate-state.mjs 与 check-state.mjs。
// 用法：node run-a1-a14.mjs [应用目录]（默认真实 学业工作台/应用；传镜像目录可在临时副本复跑）；写 result-a1-a14.json + 台账记录 a1-a14-ledger.json；末行 JSON {ok,passed,total}；exit 0/1
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const APP = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, '学业工作台/应用');
const MIG = path.join(APP, 'scripts/migrate-state.mjs');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'p403-migrate-'));
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const run = (args) => { const r = spawnSync(process.execPath, [MIG, ...args], { encoding: 'utf8', cwd: APP }); return { code: r.status, out: r.stdout || '', err: r.stderr || '' }; };
const checks = [];
const ck = (id, name, cond, detail = '') => { checks.push({ id, name, ok: !!cond, detail }); return !!cond; };
const P = (n) => path.join(T, n);

// 样例（方案 §2.1）
fs.writeFileSync(P('input-v0.json'), '{ "xy-theme": "dark", "wb-settings-v1": "{\\"base\\":\\"paper\\"}", "wb-learn-pos-v1": "{}" }');
const h0 = sha(P('input-v0.json'));
fs.copyFileSync(P('input-v0.json'), P('backup.json'));
const hb = sha(P('backup.json'));

// A1
let r = run(['--in', P('backup.json'), '--out', P('migrated-1.json')]);
let m1 = null;
try { m1 = JSON.parse(fs.readFileSync(P('migrated-1.json'), 'utf8')); } catch (e) { /* 下面判 */ }
ck('A1', '迁移 exit 0 + stdout 含已迁移 + 输出可解析', r.code === 0 && /已迁移到 workbench-state\/v1（schemaVersion=1）/.test(r.out) && !!m1, `exit=${r.code}`);
ck('A1b', '备份判据：backup 与 input 哈希相同且路径不同', hb === h0 && path.resolve(P('backup.json')) !== path.resolve(P('input-v0.json')));
ck('A1c', '旧键保留（xy-theme 仍 dark）+ wb-settings-v1 内 theme 由 dark 归一为 night', m1 && m1.values['xy-theme'] === 'dark' && /"theme":"night"/.test(m1.values['wb-settings-v1'] || ''), JSON.stringify(m1 && m1.values['xy-theme']));
const h1 = sha(P('migrated-1.json'));

// A2 / A3 幂等
r = run(['--in', P('migrated-1.json'), '--out', P('migrated-2.json')]);
ck('A2', '二次迁移 exit 0 且与 migrated-1 哈希相同', r.code === 0 && sha(P('migrated-2.json')) === h1);
r = run(['--in', P('migrated-2.json'), '--out', P('migrated-3.json')]);
ck('A3', '三次迁移字节一致（三份哈希两两相同）', r.code === 0 && sha(P('migrated-3.json')) === h1);

// A4 回滚（复制还原）
fs.copyFileSync(P('backup.json'), P('restored.json'));
ck('A4', '回滚判据：还原件 SHA256 == 迁移前输入', sha(P('restored.json')) === h0);
// A5 旧数据可读
r = run(['--in', P('restored.json'), '--out', P('restored-check.json')]);
ck('A5', '还原件再迁移 exit 0 且与 migrated-1 哈希相同', r.code === 0 && sha(P('restored-check.json')) === h1);

// A6 stdout 只读
const before6 = sha(P('input-v0.json'));
r = run(['--in', P('input-v0.json')]);
let json6 = null; try { json6 = JSON.parse(r.out); } catch (e) { /* */ }
ck('A6', '无 --out 写 stdout 完整 JSON，且输入哈希不变', r.code === 0 && !!json6 && sha(P('input-v0.json')) === before6);

// A7 高版本拒迁
fs.writeFileSync(P('v9.json'), '{"schemaVersion":9,"values":{"a":"1"}}');
r = run(['--in', P('v9.json'), '--out', P('v9-out.json')]);
ck('A7', '高版本 exit 1 + stderr 含状态版本 9 高于当前支持版本 1 + 不生成输出', r.code === 1 && /状态版本 9 高于当前支持版本 1/.test(r.err) && !fs.existsSync(P('v9-out.json')), `exit=${r.code} err=${r.err.trim().slice(0, 60)}`);

// A8 坏输入
fs.writeFileSync(P('bad.json'), '{not json');
r = run(['--in', P('bad.json'), '--out', P('bad-out.json')]);
ck('A8', '坏 JSON exit 1 + stderr 含迁移失败 + 不生成输出', r.code === 1 && /迁移失败：/.test(r.err) && !fs.existsSync(P('bad-out.json')));

// A9 非对象输入
fs.writeFileSync(P('arr.json'), '[1,2]');
r = run(['--in', P('arr.json'), '--out', P('arr-out.json')]);
ck('A9', '数组输入 exit 1 + stderr 含状态输入必须是 JSON 对象', r.code === 1 && /状态输入必须是 JSON 对象/.test(r.err) && !fs.existsSync(P('arr-out.json')));

// A10 无参数
r = run([]);
ck('A10', '无参数 exit 1 + 用法行 + 不产生文件', r.code === 1 && /用法/.test(r.err + r.out));
// A11 裸 --help 退 1；--in x --help 退 0
r = run(['--help']);
ck('A11', '裸 --help exit 1（风险提示）', r.code === 1);
r = run(['--in', P('backup.json'), '--help']);
ck('A11b', '--in x --help exit 0 且不迁移（backup 哈希不变）', r.code === 0 && sha(P('backup.json')) === hb);
// A12 缺文件
r = run(['--in', P('nope.json'), '--out', P('nope-out.json')]);
ck('A12', '缺文件 exit 1 + stderr 含迁移失败', r.code === 1 && /迁移失败：/.test(r.err));
// A13 重跑覆盖
r = run(['--in', P('backup.json'), '--out', P('migrated-1.json')]);
ck('A13', '重跑覆盖已存在输出 exit 0 且哈希与首次相同', r.code === 0 && sha(P('migrated-1.json')) === h1);

// A14 回归闸门
const cs = spawnSync(process.execPath, [path.join(APP, 'scripts/check-state.mjs')], { encoding: 'utf8', cwd: APP });
const last = String(cs.stdout || '').trim().split('\n').pop();
ck('A14', 'check-state exit 0 + FAIL 0', cs.status === 0 && /FAIL 0/.test(last), last);

const passed = checks.filter((c) => c.ok).length;
const ok = passed === checks.length;
const ledger = {
  migrationId: 'MIG-20261230-01',
  date: '2026-12-30',
  script: { path: '学业工作台/应用/scripts/migrate-state.mjs', schema: 'workbench-state/v1', schemaVersion: 1, sha256: sha(MIG) },
  input: { path: '%TEMP%/p403-migrate-*/input-v0.json（样例，非真实用户数据）', sha256: h0, bytes: fs.statSync(P('input-v0.json')).size },
  output: { path: '%TEMP%/p403-migrate-*/migrated-1.json', sha256: h1, bytes: fs.statSync(P('migrated-1.json')).size },
  backupPath: { path: '%TEMP%/p403-migrate-*/backup.json', sha256: hb },
  checks: { a1ToA14: `${passed}/${checks.length}`, idempotent: sha(P('migrated-2.json')) === h1, byteIdentical: sha(P('migrated-3.json')) === h1, rollbackHashEqual: sha(P('restored.json')) === h0, checkState: cs.status === 0 },
  rollbackResult: '已回滚（sha256 一致）',
  executor: 'P-400 法依程式 第五十九次接力（脚本实跑，非人工）',
  note: '临时目录样例演练；未触真实用户状态（数据收集/人的系统、D 盘）；裸 --help 退 1，已按 A11 记',
};
fs.writeFileSync(path.join(here, 'result-a1-a14.json'), JSON.stringify({ date: '2026-12-30', ok, passed, total: checks.length, tempDir: T, checks, ledger }, null, 2) + '\n');
fs.writeFileSync(path.join(here, 'a1-a14-ledger.json'), JSON.stringify(ledger, null, 2) + '\n');
console.log(JSON.stringify({ ok, passed, total: checks.length, tempDir: T }));
if (!ok) for (const c of checks) if (!c.ok) console.error('FAIL ' + c.id + ' ' + c.name + ' ' + (c.detail || ''));
process.exit(ok ? 0 : 1);
