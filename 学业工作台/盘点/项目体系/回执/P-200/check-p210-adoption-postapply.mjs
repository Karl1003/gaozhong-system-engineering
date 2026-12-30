import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const pack = path.join(root, '回执/P-200/subagents/复核-P210六科首棒-20261230/adoption-pack');
const patches = path.join(pack, 'patches');
const backup = path.join(root, '回执/P-200/backups/20261230_P210_adoption');
const read = (p) => fs.readFileSync(p, 'utf8');
const nl = (s) => s.replace(/\r\n/g, '\n');
const stripEnd = (s) => s.replace(/\n+$/, '');

const errors = [];
const must = (cond, msg) => { if (!cond) errors.push(msg); };

for (const f of ['check-p210-reconcile.mjs.bak', '20261229-P210-六科样板对账表.md.bak', 'P-210.json.bak']) {
  must(fs.existsSync(path.join(backup, f)), `缺回滚备份 ${f}`);
}

const checkScript = read(path.join(root, '回执/P-210/check-p210-reconcile.mjs'));
must(checkScript.includes('unitId-targetId-map.v1.1.json'), 'P-210 check 未切正式 v1.1');
must(!checkScript.includes('v1.1-draft'), 'P-210 check 仍含 v1.1-draft');
must(checkScript.includes('summary.total !== 52') && checkScript.includes('summary.available !== 21'), 'P-210 check 基线不是 52/21');

const table = read(path.join(root, '回执/P-210/20261229-P210-六科样板对账表.md'));
must(table.includes('**52：21/17/1/13**'), '对账表合计未切 52：21/17/1/13');
must(!table.includes('50：19/17/1/13'), '对账表仍含旧 50：19/17/1/13');
must(!table.includes('v1.1-draft'), '对账表仍含 v1.1-draft');
must(table.includes('| SX-4-4 | 数学 | P-212 运行样板已交 | 5：2/2/1/0 |'), '对账表 SX-4-4 行未切 5：2/2/1/0');

const state = JSON.parse(read(path.join(root, '状态/P-210.json')));
must(state.updatedAt === '2026-12-30', 'P-210 updatedAt 不是 2026-12-30');
must(state.updatedBy.includes('切正式 v1.1'), 'P-210 updatedBy 未记切 v1.1');
must(state.nextAction.includes('links=52 可用21'), 'P-210 nextAction 未含 links=52 可用21');
must(!state.nextAction.includes('links=50 可用19'), 'P-210 nextAction 仍含旧 links=50 可用19');
must(state.readonlyReconcile?.status?.includes('P-210 层已落盘'), 'P-210 readonlyReconcile 未记本窗层已落盘');

try {
  const out = execFileSync(process.execPath, [path.join(root, '回执/P-210/check-p210-reconcile.mjs')], { encoding: 'utf8' });
  must(out.includes('PASS 六节 links=52（可用21/待修17/待接1/无配套13）'), 'P-210 check 实跑非 PASS 52/21');
} catch (e) {
  errors.push(`P-210 check 实跑失败: ${String(e.message).slice(0, 160)}`);
}

const CONF = [
  { sec: 'YW-1-1', proj: 'P-211' },
  { sec: 'YY-0-2', proj: 'P-213' },
  { sec: 'SX-4-4', proj: 'P-212' },
  { sec: 'WL-3-4', proj: 'P-214' },
  { sec: 'HX-1-2', proj: 'P-215' },
  { sec: 'SW-1-2', proj: 'P-216' }
];
const blockRe = /===PATCH target=([^\s]+) mode=(replace|create)===\n([\s\S]*?)===END===/g;
const parseFile = (file) => {
  const raw = nl(read(file));
  const out = [];
  let m;
  while ((m = blockRe.exec(raw))) {
    const [, target, mode, body] = m;
    if (mode === 'create') {
      out.push({ target, mode, newS: stripEnd(body.slice(7)) });
    } else {
      const iOld = body.indexOf('---OLD\n');
      const iNew = body.indexOf('\n---NEW\n');
      out.push({ target, mode, oldS: body.slice(iOld + 7, iNew), newS: stripEnd(body.slice(iNew + 8)) });
    }
  }
  return out;
};

const rows = [];
for (const c of CONF) {
  const blocks = parseFile(path.join(patches, `${c.proj}-run-card-append.md`));
  const create = blocks.find((b) => b.mode === 'create');
  const stateBlocks = blocks.filter((b) => b.target === `状态/${c.proj}.json`);
  must(create && create.target === `回执/${c.proj}/${c.sec}-学习节运行卡.md`, `${c.proj} 缺运行卡 CREATE 块`);
  must(stateBlocks.length === 4, `${c.proj} 状态 replace 块应为 4`);
  const cardAbs = path.join(root, create.target);
  const cardExists = fs.existsSync(cardAbs);
  const stateAbs = path.join(root, `状态/${c.proj}.json`);
  const stateTxt = nl(read(stateAbs));
  const oldCounts = stateBlocks.map((b) => stateTxt.split(b.oldS).length - 1);
  const newCounts = stateBlocks.map((b) => stateTxt.split(b.newS).length - 1);
  const stateApplied = oldCounts.every((n) => n === 0) && newCounts.every((n) => n === 1);
  const statePending = oldCounts.every((n) => n === 1) && newCounts.every((n) => n === 0);
  if (!stateApplied && !statePending) errors.push(`${c.proj} 状态补丁处于半应用或冲突态（OLD=${oldCounts.join(',')} NEW=${newCounts.join(',')}）`);
  if (cardExists) must(nl(read(cardAbs)) === nl(create.newS), `${c.proj} 运行卡已存在但内容与派工补丁不一致`);
  if (stateApplied) must(cardExists, `${c.proj} 状态已应用但运行卡未落盘`);
  if (statePending) must(!cardExists, `${c.proj} 运行卡已落盘但状态尚未应用`);
  rows.push({ proj: c.proj, sec: c.sec, card: cardExists ? '已落盘' : '待落盘', state: stateApplied ? '已应用' : '待应用' });
}

const appliedCards = rows.filter((r) => r.card === '已落盘').length;
const appliedStates = rows.filter((r) => r.state === '已应用').length;

if (errors.length) {
  console.error('FAIL:', errors.join(' ; '));
  process.exit(1);
}
console.log(`check-p210-adoption-postapply: PASS P-210 层已应用（v1.1 52/21）；六科运行卡 ${appliedCards}/6 已落盘、状态 ${appliedStates}/6 已应用；其余补丁块 OLD 唯一可应用、备份齐 3/3`);
for (const r of rows) console.log(` - ${r.proj} ${r.sec}：运行卡 ${r.card} · 状态 ${r.state}`);