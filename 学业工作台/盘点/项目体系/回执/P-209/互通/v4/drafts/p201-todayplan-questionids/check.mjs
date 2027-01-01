// P209 互通 v4 草案只读验收：p201-todayplan-questionids
// 只读 P-201/P-204 现盘文件；可只读执行 P-201 既有 check-today-plan.mjs（该脚本仅读文件、打印结果）；绝不写盘。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const DRAFT_ID = 'p201-todayplan-questionids';
const HERE = path.dirname(fileURLToPath(import.meta.url));

function findRepoRoot(start) {
  let d = start;
  for (let i = 0; i < 12; i++) {
    if (fs.existsSync(path.join(d, '学业工作台', '盘点', '项目体系', '回执'))) return d;
    const parent = path.dirname(d);
    if (parent === d) break;
    d = parent;
  }
  return null;
}
const ROOT = findRepoRoot(HERE);
const P = (rel) => path.join(ROOT, ...rel.split('/'));
const exists = (rel) => { try { return fs.existsSync(P(rel)); } catch { return false; } };
function readText(rel) { try { return fs.readFileSync(P(rel), 'utf8'); } catch { return null; } }
function readJson(rel) {
  const t = readText(rel);
  if (t === null) return { missing: true };
  try { return { value: JSON.parse(t) }; } catch (e) { return { parseError: e.message }; }
}
function lineOf(text, needle) {
  if (text == null) return null;
  const i = text.split(/\r?\n/).findIndex((l) => l.includes(needle));
  return i < 0 ? null : i + 1;
}
const clip = (s, n = 220) => {
  const t = String(s).replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};

const P201 = '学业工作台/盘点/项目体系/回执/P-201';
const V04 = P201 + '/todayPlan-contract-v0.4.md';
const V05 = P201 + '/todayPlan-contract-v0.5.md';
const EXAMPLE = P201 + '/todayPlan.example.json';
const R2_EXAMPLE = P201 + '/todayPlan.example-r2-questionids.json';
const CHECKER = P201 + '/check-today-plan.mjs';
const FIELD_TABLE = P201 + '/接口字段表.md';
const RELEARN = '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs';

let draft = null;
try { draft = JSON.parse(fs.readFileSync(path.join(HERE, 'draft.json'), 'utf8')); } catch { draft = null; }
const counts = draft ? {
  fields: (draft.fields || []).length,
  ops: (draft.ops || []).length,
  acceptance: (draft.acceptance || []).length
} : { fields: '?', ops: '?', acceptance: '?' };

const lines = [];
const out = (s) => lines.push(s);

const v04Text = readText(V04);
const v05Text = readText(V05);
const exampleR = readJson(EXAMPLE);
const r2R = readJson(R2_EXAMPLE);
const checkerText = readText(CHECKER);
const fieldTableText = readText(FIELD_TABLE);
const relearnText = readText(RELEARN);

function runChecker() {
  if (checkerText === null) return { exit: null, stdout: '', stderr: 'checker missing' };
  try {
    const stdout = execFileSync(process.execPath, [P(CHECKER)], {
      cwd: P(P201), encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'pipe']
    });
    return { exit: 0, stdout: String(stdout), stderr: '' };
  } catch (e) {
    return { exit: typeof e.status === 'number' ? e.status : 99, stdout: String(e.stdout || ''), stderr: String(e.stderr || e.message || '') };
  }
}
const checkerRun = runChecker();

function requiredItemKeys(text) {
  if (!text) return null;
  const m = /for\s*\(const k of \[([^\]]*)\]\)\s*if \(it\[k\] === undefined\)/.exec(text);
  if (!m) return null;
  return m[1].split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
}
const BASE_REQUIRED = ['unitId', 'taskId', 'title', 'reasonCode', 'minutes'];
const requiredNow = requiredItemKeys(checkerText);

// ---------- 基线 ----------
const baseline = [];
if (v04Text !== null) {
  baseline.push(`v0.4 契约存在（${Buffer.byteLength(v04Text, 'utf8')}B）；items 定义沿用 v0.3 行=L${lineOf(v04Text, '其余顶层字段')}；全文 questionIds 命中=${(v04Text.match(/questionIds/g) || []).length}`);
}
if (exampleR.value) {
  const ex = exampleR.value;
  const keys = new Set();
  for (const it of ex.items || []) Object.keys(it).forEach((k) => keys.add(k));
  baseline.push(`todayPlan.example.json schema=${ex.schema} items=${(ex.items || []).length} item键=[${[...keys].join(',')}] 含questionIds=${[...keys].includes('questionIds')}`);
}
baseline.push(`check-today-plan.mjs ${checkerText === null ? '缺失' : Buffer.byteLength(checkerText, 'utf8') + 'B'}；item必填键=[${(requiredNow || []).join(',')}]；实跑 exit=${checkerRun.exit} 首行=${clip((checkerRun.stdout || checkerRun.stderr).split(/\r?\n/)[0], 160)}`);
if (relearnText !== null) {
  const l168 = lineOf(relearnText, 'questionIds: pending.slice()');
  const l383 = lineOf(relearnText, "out.push({ unitId: it.unitId");
  const projLine = l383 ? relearnText.split(/\r?\n/)[l383 - 1] : '';
  baseline.push(`P-204 relearn-path.mjs L${l168} 任务层携带 questionIds；L${l383} toTodayPlanItems 投影=${clip(projLine, 200)}；投影含questionIds=${projLine.includes('questionIds')}`);
}
if (fieldTableText !== null) {
  baseline.push(`接口字段表.md ${Buffer.byteLength(fieldTableText, 'utf8')}B 含 questionIds=${fieldTableText.includes('questionIds')}（op replace L6 P-204 行）`);
}

// ---------- DRIFT ----------
const driftReasons = [];
if (!ROOT) driftReasons.push('无法定位仓库根（应含 学业工作台/盘点/项目体系/回执）');
if (v04Text === null) driftReasons.push(`既有契约缺失：${V04}`);
if (exampleR.missing) driftReasons.push(`既有示例缺失：${EXAMPLE}`);
else if (exampleR.parseError) driftReasons.push(`todayPlan.example.json 不可解析：${clip(exampleR.parseError)}`);
else if (exampleR.value.schema !== 'workbench/today-plan/v0') driftReasons.push(`示例 schema=${exampleR.value.schema}，前置假设 workbench/today-plan/v0，需重出草案`);
if (checkerText === null) driftReasons.push(`既有校验脚本缺失：${CHECKER}`);
if (relearnText === null) driftReasons.push(`上游前置文件缺失：${RELEARN}`);

const adoptionSignals = [
  v05Text !== null,
  checkerText !== null && checkerText.includes('questionIds'),
  r2R.value !== undefined && !r2R.missing && !r2R.parseError,
  fieldTableText !== null && fieldTableText.includes('questionIds')
];
const adopted = adoptionSignals.some(Boolean);
if (!adopted && checkerRun.exit !== 0 && checkerText !== null) {
  driftReasons.push(`基线校验器当前非零退出（草案前置为 PASS）：${clip((checkerRun.stderr || checkerRun.stdout).split(/\r?\n/).slice(0, 3).join(' / '), 300)}`);
}

// ---------- 验收 ----------
const checks = [];
const add = (id, state, evidence) => checks.push({ id, state, evidence });

// A1 v0.5 契约
{
  if (v05Text === null) {
    add('A1', 'PENDING', `v0.5 契约尚未创建：${V05}（op add 未应用）`);
  } else {
    const miss = [];
    for (const needle of ['questionIds', 'p204ReasonCode', '可选', 'v0.5']) if (!v05Text.includes(needle)) miss.push(needle);
    if (!/向后兼容|兼容/.test(v05Text)) miss.push('兼容性声明');
    add('A1', miss.length ? 'FAIL' : 'PASS', miss.length ? `v0.5 已存在但缺条款：${miss.join('、')}` : 'v0.5 含 questionIds/p204ReasonCode 字段定义、可选与兼容声明、版本号');
  }
}

// A2 校验脚本
{
  if (checkerText === null) {
    add('A2', 'FAIL', 'check-today-plan.mjs 缺失');
  } else if (!checkerText.includes('questionIds')) {
    add('A2', 'PENDING', '校验脚本尚未加入 questionIds 校验（op replace 未应用）；现有脚本仍按 v0.4 运行');
  } else {
    const p = [];
    if (!/Array\.isArray\([^)]*questionIds/.test(checkerText)) p.push('缺 questionIds 数组形状校验');
    if (!/p204ReasonCode/.test(checkerText) || !/R2_RELEARN/.test(checkerText)) p.push('缺 p204ReasonCode 枚举/R2 一致性校验');
    if (requiredNow && requiredNow.includes('questionIds')) p.push('questionIds 被误加入 item 必填键集合');
    if (checkerRun.exit !== 0) p.push(`更新后校验器 exit=${checkerRun.exit}：${clip((checkerRun.stderr || checkerRun.stdout).split(/\r?\n/).slice(-2).join(' / '), 240)}`);
    else if (!/PASS/.test(checkerRun.stdout)) p.push('校验器输出未见 PASS');
    add('A2', p.length ? 'FAIL' : 'PASS', p.length ? p.join('；') : `数组/枚举校验就位，必填键仍为 [${(requiredNow || []).join(',')}]，实跑 PASS`);
  }
}

// A3 R2 示例
{
  if (r2R.missing) {
    add('A3', 'PENDING', `R2 示例尚未创建：${R2_EXAMPLE}`);
  } else if (r2R.parseError) {
    add('A3', 'FAIL', `R2 示例 JSON 不可解析：${clip(r2R.parseError)}`);
  } else {
    const ex = r2R.value;
    const p = [];
    if (ex.schema !== 'workbench/today-plan/v0') p.push(`schema=${ex.schema}`);
    if (ex.fixtureOnly !== true) p.push('缺 fixtureOnly:true 标记');
    const items = Array.isArray(ex.items) ? ex.items : [];
    const r2 = items.find((it) => it && it.reasonCode === 'R2' && it.source === 'dueQueue');
    if (!r2) p.push('缺 reasonCode=R2 且 source=dueQueue 的 item');
    else {
      const q = r2.questionIds;
      if (!Array.isArray(q) || q.length === 0 || q.some((x) => typeof x !== 'string' || !x.trim())) p.push('R2 item.questionIds 必须为非空字符串数组');
      if (r2.p204ReasonCode !== undefined && !['R1_DUE_REVIEW', 'R2_RELEARN'].includes(r2.p204ReasonCode)) p.push(`p204ReasonCode 非法：${r2.p204ReasonCode}`);
    }
    add('A3', p.length ? 'FAIL' : 'PASS', p.length ? p.join('；') : `R2 示例合法（fixtureOnly，questionIds=${JSON.stringify(r2 ? r2.questionIds : null)}）`);
  }
}

// A4 旧 shape 零破坏
{
  if (!adopted) {
    add('A4', 'PENDING', '尚无采纳信号；旧示例基线已在 BASELINE（2 items/五必填键，checker exit 0），采纳后复核');
  } else {
    const p = [];
    if (checkerRun.exit !== 0) p.push(`checker 实跑非零 exit=${checkerRun.exit}`);
    if (exampleR.value) {
      const ex = exampleR.value;
      if (!Array.isArray(ex.items) || ex.items.length !== 2) p.push(`旧示例 items 数=${ex.items ? ex.items.length : '?'}（基线 2）`);
      else for (const it of ex.items) for (const k of BASE_REQUIRED) if (it[k] === undefined) p.push(`旧示例 item 缺 ${k}`);
    } else p.push('旧示例不可读');
    if (requiredNow && JSON.stringify(requiredNow) !== JSON.stringify(BASE_REQUIRED)) p.push(`必填键集合变化：[${requiredNow.join(',')}]`);
    if (v05Text === null) p.push('v0.5 契约缺失，「无新增必填」兼容性声明无出处');
    else if (!/不新增任何必填|无新增必填|均为可选|不必填/.test(v05Text)) p.push('v0.5 未声明无新增必填');
    add('A4', p.length ? 'FAIL' : 'PASS', p.length ? p.join('；') : '旧示例 2 items/五必填键不变，必填集合未增，checker 实跑 PASS，v0.5 兼容声明齐备');
  }
}

// A5 回查路径 + 上游依赖 + R3
{
  if (v05Text === null) {
    add('A5', 'PENDING', 'v0.5 契约未创建，官方回查路径与 P-204 透传依赖待文档化');
  } else {
    const p = [];
    for (const needle of ['回查', 'taskId', 'P-204']) if (!v05Text.includes(needle)) p.push(`缺「${needle}」`);
    if (!/pendingQuestionIds|toTodayPlanItems|透传/.test(v05Text)) p.push('缺 P-204 透传依赖（pendingQuestionIds/toTodayPlanItems）');
    if (!/R3|自评不计掌握/.test(v05Text)) p.push('缺 R3/自评不计掌握语义引用');
    add('A5', p.length ? 'FAIL' : 'PASS', p.length ? p.join('；') : '回查路径（taskId/unitId→P-204 dueQueue）、上游透传依赖与 R3 语义引用齐备');
  }
}

// ---------- 汇总 ----------
const passed = checks.filter((c) => c.state === 'PASS').length;
const total = checks.length;
let state;
if (driftReasons.length) state = 'DRIFT';
else if (checks.every((c) => c.state === 'PASS')) state = 'PASS';
else if (checks.some((c) => c.state === 'PASS' || c.state === 'FAIL')) state = 'PARTIAL';
else state = 'PENDING';

out(`P209_V4_DRAFT_OK ${DRAFT_ID} fields=${counts.fields} ops=${counts.ops} acceptance=${counts.acceptance} state=${state}`);
for (const b of baseline) out(`[BASELINE] ${b}`);
if (driftReasons.length) for (const r of driftReasons) out(`[DRIFT] ${r}`);
for (const c of checks) out(`[${c.id}] ${c.state} ${c.evidence}`);
out(`P209_V4_DRAFT ${DRAFT_ID} ${state} ${passed}/${total} checks`);

process.stdout.write(lines.join('\n') + '\n');
process.exit(state === 'PENDING' || state === 'PASS' ? 0 : 2);
