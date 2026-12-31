import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LEDGER = path.join(HERE, '审定台账.json');
const INDEX = path.join(HERE, '批次/索引.json');
const REPORT = path.join(HERE, '审定报告.md');
const VERDICT_DIR = path.join(HERE, '结论');
const PIN = {
  v19: '049e13db4079bec53df1acec1a84038bc5e86fec4b2e88f768364fccc9c66ca9',
  wl: 'ec88d65e6a158fa06f3a6816228491509074225c6d464f67cb3ae2efe130b245',
  v26: '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9',
};
const V1_BASE = { v19: '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783', wl: '15769ed89f457fa0fa703597b0fcfc449e3b0671733beda49443061d05e919f2' };
const EXPECT_MACHINE_ERRORS = 0;
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); };

const ledger = read(LEDGER);
const index = read(INDEX);

ok(ledger.schema === 'p209/audit-ledger/v1', '台账 schema');
ok(ledger.rows.length === 1234, `台账行数 ${ledger.rows.length} ≠ 1234`);
ok(new Set(ledger.rows.map((r) => `${r.layer}:${r.cardId}`)).size === 1234, '台账有重复键');
ok(ledger.superseded.length === 11, `superseded=${ledger.superseded.length}`);
for (const [layer, n] of [['K', 825], ['T', 30], ['C', 51], ['Q', 164], ['M', 164]]) ok(ledger.summary.byLayer[layer] === n, `${layer} 行数 ${ledger.summary.byLayer[layer]} ≠ ${n}`);
ok(ledger.sources.v19.sha256 === PIN.v19, 'v19 源哈希漂移');
ok(ledger.sources.wl.sha256 === PIN.wl, '物理判断卡源哈希漂移');
ok(ledger.sources.v26.sha256 === PIN.v26, 'v26 源哈希漂移');
ok(ledger.summary.machineErrors === EXPECT_MACHINE_ERRORS, `机器预检 errors=${ledger.summary.machineErrors}（预期 ${EXPECT_MACHINE_ERRORS}）`);

const batchCards = new Map();
let sum = 0;
for (const b of index.batches) {
  const p = path.join(HERE, '批次', b.file);
  ok(fs.existsSync(p), `批次文件缺失 ${b.file}`);
  const d = read(p);
  ok(d.batchId === b.batchId && d.count === d.cards.length && d.count === b.count, `批次 ${b.batchId} 计数不一致`);
  sum += d.cards.length;
  for (const c of d.cards) batchCards.set(c.cardId, b.batchId);
}
ok(sum === 1234, `批次卡数合计 ${sum} ≠ 1234`);
ok(new Set(batchCards.keys()).size === 1234, '批次 cardId 有重复/漏');
for (const r of ledger.rows) ok(batchCards.has(r.cardId), `台账卡未入批次 ${r.cardId}`);

let reviewed = 0; const seen = new Set(); const dist = {};
if (fs.existsSync(VERDICT_DIR)) {
  for (const f of fs.readdirSync(VERDICT_DIR).filter((x) => x.endsWith('.json'))) {
    const v = read(path.join(VERDICT_DIR, f));
    const bid = f.replace(/\.json$/, '');
    ok(v.schema === 'p209/audit-verdict/v1', `${f} schema`);
    ok(v.batchId === bid, `${f} batchId 不一致`);
    ok(Array.isArray(v.items), `${f} items 非数组`);
    const b = index.batches.find((x) => x.batchId === bid);
    ok(!!b, `${f} 无对应批次`);
    const need = new Set(b ? b.cardIds : []);
    for (const it of v.items) {
      ok(need.has(it.cardId), `${f} 多出 ${it.cardId}`);
      ok(!seen.has(it.cardId), `${it.cardId} 重复审定`);
      seen.add(it.cardId);
      ok(['通过', '需修改', '退回'].includes(it.verdict), `${it.cardId} verdict=${it.verdict}`);
      if (it.verdict !== '通过') { ok(Array.isArray(it.issues) && it.issues.length > 0, `${it.cardId} 缺 issues`); ok(!!it.note && !!it.fix, `${it.cardId} 缺 note/fix`); }
      ok(typeof it.note === 'string' && it.note.trim().length > 0, `${it.cardId} note 为空`);
      dist[it.verdict] = (dist[it.verdict] || 0) + 1;
      reviewed += 1;
    }
    for (const id of need) ok(seen.has(id), `${bid} 漏审 ${id}`);
  }
}
ok(ledger.summary.aiReviewed === reviewed, `台账已审 ${ledger.summary.aiReviewed} ≠ 结论文件 ${reviewed}`);
ok(ledger.rows.filter((r) => r.ai).length === reviewed, '台账 ai 行数与结论不一致');

const before = sha(LEDGER);
execFileSync(process.execPath, [path.join(HERE, '审定.mjs'), 'audit'], { cwd: HERE, stdio: 'pipe' });
const after = sha(LEDGER);
ok(before === after, '重复 audit 台账哈希漂移（非确定性）');
ok(fs.existsSync(REPORT), '审定报告缺失');
ok(fs.readFileSync(REPORT, 'utf8').includes(`已审 ${reviewed} / 1234`), '报告已审数与台账不一致');

if (fails.length) { console.log('AUDIT_VERIFY_FAIL ' + fails.length); for (const f of fails.slice(0, 30)) console.log('  × ' + f); process.exit(1); }
console.log(`AUDIT_VERIFY_PASS rows=1234 batches=${index.batches.length} reviewed=${reviewed} verdicts=${JSON.stringify(dist)} machineErrors=${EXPECT_MACHINE_ERRORS}${Object.keys(V1_BASE).filter((k) => V1_BASE[k] !== PIN[k]).length ? ' sourceDrift=v19:75b7389d→049e13db,wl:15769ed8→ec88d65e(v2.1.1/v1.0.1 并行升级)' : ''}`);
