import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const reviewDir = path.resolve(here, '..');
const draftDir = path.join(reviewDir, 'run-cards-draft');
const projectSystem = path.resolve(here, '../../../../..');
const appRoot = path.resolve(projectSystem, '../..');
const patchesDir = path.join(here, 'patches');
const readText = (p) => fs.readFileSync(p, 'utf8');
const nl = (s) => s.replace(/\r\n/g, '\n');
const stripEnd = (s) => s.replace(/\n+$/, '');

const errors = [];
const notes = [];
const must = (cond, msg) => { if (!cond) errors.push(msg); };

const CONF = [
  { sec: 'YW-1-1', proj: 'P-211', e01: 'P-211-E01', gapItem: 'P-211-E04', title: '语文' },
  { sec: 'YY-0-2', proj: 'P-213', e01: 'P-213-E01', gapItem: 'P-213-E04', title: '英语' },
  { sec: 'SX-4-4', proj: 'P-212', e01: 'P-212-E01', gapItem: 'P-212-E05', title: '数学' },
  { sec: 'WL-3-4', proj: 'P-214', e01: 'P-214-E01', gapItem: 'P-214-E05', title: '物理' },
  { sec: 'HX-1-2', proj: 'P-215', e01: 'P-215-E01', gapItem: 'P-215-E05', title: '化学' },
  { sec: 'SW-1-2', proj: 'P-216', e01: 'P-216-E01', gapItem: 'P-216-E05', title: '生物' }
];

const REQUIRED = [
  'apply-runbook.md',
  'build-adoption-pack.mjs',
  'check-adoption-pack.mjs',
  'patches/p210-state-nextAction.txt',
  'patches/P-210-reconcile-alignment.draft.md',
  'patches/check-p210-reconcile.v1.1.draft.mjs',
  ...CONF.map((c) => `patches/${c.proj}-run-card-append.md`)
];
for (const f of REQUIRED) must(fs.existsSync(path.join(here, f)), `缺文件 ${f}`);

const runbook = readText(path.join(here, 'apply-runbook.md'));
for (const k of ['第 1 步', '第 2 步', '第 3 步', 'check-p210-reconcile.mjs', 'check-p210-six-subjects-review.mjs', 'check-run-cards.mjs', 'check-adoption-pack.mjs', '52：21/17/1/13', 'links=52']) {
  must(runbook.includes(k), `apply-runbook.md 缺关键内容: ${k}`);
}
for (const c of CONF) must(runbook.includes(`回执/${c.proj}/${c.sec}-学习节运行卡.md`), `apply-runbook.md 缺落卡目标 ${c.proj}/${c.sec}`);

const ALLOWED_TARGET = /^(回执\/P-210\/|回执\/P-21[1-6]\/|状态\/P-210\.json$|状态\/P-21[1-6]\.json$)/;
const stateIds = new Set(fs.readdirSync(path.join(projectSystem, '状态')).filter((f) => /^P-\d{3}\.json$/.test(f)).map((f) => f.slice(0, -5)));

const patchFiles = fs.readdirSync(patchesDir).filter((f) => /\.(md|txt)$/.test(f));
const blocks = [];
const createTargets = new Set();
const blockRe = /===PATCH target=([^\s]+) mode=(replace|create)===\n([\s\S]*?)===END===/g;
for (const pf of patchFiles) {
  const raw = nl(readText(path.join(patchesDir, pf)));
  let m;
  let countInFile = 0;
  while ((m = blockRe.exec(raw))) {
    countInFile += 1;
    const [, target, mode, body] = m;
    must(ALLOWED_TARGET.test(target), `${pf} 目标越界（不允许改）: ${target}`);
    if (mode === 'replace') {
      const iOld = body.indexOf('---OLD\n');
      const iNew = body.indexOf('\n---NEW\n');
      if (iOld !== 0 || iNew < 0) { errors.push(`${pf} PATCH ${target} 格式错误`); continue; }
      const oldS = body.slice(7, iNew);
      const newS = stripEnd(body.slice(iNew + 8));
      blocks.push({ pf, target, mode, oldS, newS });
    } else {
      if (!body.startsWith('---NEW\n')) { errors.push(`${pf} PATCH ${target} create 格式错误`); continue; }
      const newS = stripEnd(body.slice(7));
      blocks.push({ pf, target, mode, oldS: null, newS });
      createTargets.add(target);
      must(!fs.existsSync(path.join(projectSystem, target)), `${pf} create 目标已存在: ${target}`);
    }
  }
  must(countInFile > 0, `${pf} 中无 PATCH 块`);
}

const byTarget = new Map();
for (const b of blocks) {
  const abs = path.join(projectSystem, b.target);
  if (b.mode === 'replace') {
    if (!fs.existsSync(abs)) { errors.push(`目标不存在: ${b.target}`); continue; }
    const txt = nl(readText(abs));
    const cnt = txt.split(b.oldS).length - 1;
    if (cnt !== 1) errors.push(`${b.pf} → ${b.target} 的 OLD 出现 ${cnt} 次（应唯一）`);
    if (b.oldS === b.newS) errors.push(`${b.pf} → ${b.target} OLD 与 NEW 相同`);
    if (!b.newS.length) errors.push(`${b.pf} → ${b.target} NEW 为空`);
  }
  if (!byTarget.has(b.target)) byTarget.set(b.target, []);
  byTarget.get(b.target).push(b);
}

const simResults = new Map();
for (const [target, list] of byTarget) {
  const abs = path.join(projectSystem, target);
  let txt = fs.existsSync(abs) ? nl(readText(abs)) : '';
  for (const b of list) {
    if (b.mode === 'create') txt = b.newS;
    else {
      const i = txt.indexOf(b.oldS);
      if (i < 0) { errors.push(`模拟应用失败：${target} 找不到 OLD（${b.pf}）`); continue; }
      txt = txt.slice(0, i) + b.newS + txt.slice(i + b.oldS.length);
    }
  }
  simResults.set(target, txt);
  if (target.endsWith('.json')) {
    try {
      const obj = JSON.parse(txt);
      if (target === '状态/P-210.json') {
        must(obj.nextAction.includes('links=52 可用21'), 'P-210 状态模拟后 nextAction 未含 links=52 可用21');
        must(obj.updatedAt === '2026-12-30', 'P-210 状态模拟后 updatedAt 不是 2026-12-30');
        must(!obj.nextAction.includes('links=50 可用19'), 'P-210 状态模拟后仍含旧 links=50 可用19');
      } else if (/^状态\/P-21[1-6]\.json$/.test(target)) {
        const c = CONF.find((x) => x.proj === path.basename(target, '.json'));
        if (c) {
          must(obj.nextAction.includes(`${c.sec}-学习节运行卡.md`), `${target} 模拟后 nextAction 未含 ${c.sec}-学习节运行卡.md`);
          must(obj.updatedAt === '2026-12-30', `${target} 模拟后 updatedAt 不是 2026-12-30`);
          const st = (id) => obj.workItems.find((w) => w.id === id)?.status;
          must(st(c.e01) === '进行中', `${target} 模拟后 ${c.e01} 不是进行中`);
          must(st(c.gapItem) === '进行中', `${target} 模拟后 ${c.gapItem} 不是进行中`);
        }
      }
    } catch (e) { errors.push(`${target} 模拟应用后不是合法 JSON: ${e.message}`); }
  }
}

const simTable = simResults.get('回执/P-210/20261229-P210-六科样板对账表.md');
if (simTable) {
  must(!simTable.includes('50：19/17/1/13'), '对账表模拟后仍含 50：19/17/1/13');
  must(simTable.includes('52：21/17/1/13'), '对账表模拟后缺 52：21/17/1/13');
  must(!simTable.includes('v1.1-draft'), '对账表模拟后仍含 v1.1-draft');
  must(simTable.includes('| SX-4-4 | 数学 | P-212 运行样板已交 | 5：2/2/1/0 |'), '对账表模拟后 SX-4-4 行未切 5：2/2/1/0');
} else errors.push('缺对账表补丁');

const simCheck = simResults.get('回执/P-210/check-p210-reconcile.mjs');
if (simCheck) {
  must(!simCheck.includes('const v1 ='), 'check 脚本模拟后仍读 v1');
  must(simCheck.includes("unitId-targetId-map.v1.1.json"), 'check 脚本模拟后未读正式 v1.1');
  must(simCheck.includes('summary.total !== 52') && simCheck.includes('summary.available !== 21'), 'check 脚本模拟后基线未改 52/21');
  must(!simCheck.includes('v1.1-draft'), 'check 脚本模拟后仍含 v1.1-draft');
} else errors.push('缺 P-210 check 脚本补丁块');

for (const c of CONF) {
  const target = `回执/${c.proj}/${c.sec}-学习节运行卡.md`;
  const draftRel = path.join(draftDir, `${c.sec}-学习节运行卡.md`);
  const draft = stripEnd(nl(readText(draftRel)));
  const r1old = '# 学习节运行卡（草案 v0.1）·';
  const r1new = '# 学习节运行卡 v1.0 ·';
  const r2old = `- 草案性质：P-200 冻结期补齐草案（2026-12-30），按 \`盘点/项目体系/回执/P-210/边界与接口冻结.md\` §4「学习节运行卡 v1」起草；**不是正式交付**，待 ${c.proj} 下一棒确认后落回 \`回执/${c.proj}/\` 并过 P-210 验收。`;
  const r2new = `- 交付性质：${c.proj} 首棒补卡 v1.0（2026-12-30 落盘，依据 P-200 补齐草案 \`回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/${c.sec}-学习节运行卡.md\` 经 ${c.proj} 确认）；按 \`盘点/项目体系/回执/P-210/边界与接口冻结.md\` §4「学习节运行卡 v1」交付，待 P-210 验收。`;
  const r3old = `| cardStatus | 草案 v0.1（待 ${c.proj} 下一棒确认并落回 \`回执/${c.proj}/\`） |`;
  const r3new = `| cardStatus | v1.0（已落回 回执/${c.proj}/，待 P-210 验收） |`;
  const expected = draft.split(r1old).join(r1new).split(r2old).join(r2new).split(r3old).join(r3new);
  const sim = simResults.get(target);
  if (!sim) { errors.push(`缺 CREATE 补丁: ${target}`); continue; }
  if (sim !== expected) errors.push(`${target} CREATE 体与 run-cards-draft 草案（三处替换后）不一致`);
  must(sim.includes('schema | shouzhong/learning-run-card/v1') || sim.includes('schema\n| shouzhong/learning-run-card/v1'), `${target} 缺 schema v1 值`);
  must(sim.includes(`| sectionId | ${c.sec} |`), `${target} sectionId 不符`);
  must(sim.includes('## 待补清单'), `${target} 缺待补清单`);

  const pf = `patches/${c.proj}-run-card-append.md`;
  const pTxt = readText(path.join(patchesDir, `${c.proj}-run-card-append.md`));
  for (const anchor of [r1old, r3old, `${c.proj} 运行卡落盘＋状态补丁草案`]) must(pTxt.includes(anchor), `${pf} 缺说明锚点: ${anchor.slice(0, 20)}`);
  const stateBlocks = blocks.filter((b) => b.pf === `${c.proj}-run-card-append.md` && b.target === `状态/${c.proj}.json`);
  must(stateBlocks.length === 4, `${pf} 状态 replace 块应为 4，实得 ${stateBlocks.length}`);
}

let replaceCount = 0;
let createCount = 0;
for (const b of blocks) { if (b.mode === 'replace') replaceCount += 1; else createCount += 1; }
must(replaceCount === 37, `replace 块期望 37，实得 ${replaceCount}`);
must(createCount === 6, `create 块期望 6，实得 ${createCount}`);

const pidSet = new Set();
for (const pf of [...patchFiles.map((f) => path.join(patchesDir, f)), path.join(here, 'apply-runbook.md')]) {
  const t = readText(pf);
  for (const tok of t.match(/P-\d{3}/g) || []) pidSet.add(tok);
}
for (const t of pidSet) must(stateIds.has(t), `出现不存在的项目号 ${t}`);

const pathRefRe = /`((?:回执|状态|应用|content|盘点)\/[^`\s]+)`/g;
const badPaths = new Set();
for (const pf of patchFiles) {
  const t = readText(path.join(patchesDir, pf));
  let m;
  while ((m = pathRefRe.exec(t))) {
    const ref = m[1].replace(/[#?].*$/, '');
    if (createTargets.has(ref)) continue;
    const base = /^(盘点|应用|content)\//.test(ref) ? appRoot : projectSystem;
    const abs = path.join(base, ref);
    if (!fs.existsSync(abs)) badPaths.add(`${pf}:${ref}`);
  }
}
for (const b of badPaths) errors.push(`补丁提到了不存在的路径: ${b}`);

try {
  const out = execFileSync(process.execPath, [path.join(patchesDir, 'check-p210-reconcile.v1.1.draft.mjs'), projectSystem], { encoding: 'utf8' });
  must(out.includes('check-p210-reconcile: PASS'), 'P-210 v1.1 校验草案未输出 PASS');
  must(out.includes('links=52') && out.includes('可用21'), 'P-210 v1.1 校验草案输出不是 52/21');
} catch (e) {
  errors.push(`P-210 v1.1 校验草案试跑失败: ${String(e.message).slice(0, 160)}`);
}

if (errors.length) {
  console.error('FAIL');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log(`check-adoption-pack: PASS 文件齐(${REQUIRED.length}/${REQUIRED.length})｜PATCH 块 ${blocks.length}（replace ${replaceCount} / create ${createCount}），OLD 全部在目标文件当前唯一命中｜六张运行卡 CREATE 体＝run-cards-draft 草案＋三处正式化替换（6/6 一致）｜模拟应用后状态 JSON 合法且基线 52/21｜无编造项目号/路径｜P-210 v1.1 校验草案试跑 PASS`);
for (const c of CONF) console.log(` - ${c.proj} ${c.sec}：create 回执/${c.proj}/${c.sec}-学习节运行卡.md + replace 状态/${c.proj}.json ×4（nextAction/updatedAt/${c.e01}/${c.gapItem}）`);
console.log(' - P-210：replace 回执/P-210/check-p210-reconcile.mjs ×3 + 回执/P-210/20261229-P210-六科样板对账表.md ×7 + 状态/P-210.json ×3');
if (notes.length) for (const n of notes) console.log(' 注: ' + n);
process.exit(0);