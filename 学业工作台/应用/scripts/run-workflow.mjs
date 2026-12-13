import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workbench = path.resolve(root, '..');
const logDir = path.join(workbench, '工作台账');
const logFile = path.join(logDir, '工作流运行.jsonl');
const feedbackFile = path.join(root, 'docs', '工作流反馈.md');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const reportOnly = args.includes('--report');
const allowManual = args.includes('--allow-manual');
const target = args.find((a) => !a.startsWith('--'));

const readJson = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const skills = readJson('config/skills.json').skills;
const workflows = readJson('config/workflows.json').workflows;
const skillById = new Map(skills.map((s) => [s.id, s]));

function gitHead() {
  const r = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: path.resolve(root, '..'), encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : '';
}

function resolveCommand(cmd) {
  const [bin, ...rest] = cmd;
  if (bin === 'node') return [process.execPath, ...rest];
  if (bin === 'python') return [process.env.WB_PYTHON || 'python', ...rest];
  return cmd;
}

function runStep(step) {
  const skill = skillById.get(step.skill);
  if (!skill) return { skill: step.skill, status: 'missing', ms: 0, detail: 'skill 未注册' };
  if (skill.manual && !allowManual) return { skill: skill.id, status: 'skipped', ms: 0, detail: '手动步骤，加 --allow-manual 才执行' };
  const started = Date.now();
  const cmd = resolveCommand(skill.command);
  const r = spawnSync(cmd[0], cmd.slice(1), { cwd: root, encoding: 'utf8', timeout: 240000 });
  const ms = Date.now() - started;
  const tail = ((r.stdout || '') + (r.stderr || '')).trim().split(/\r?\n/).slice(-3).join(' | ');
  return { skill: skill.id, status: r.status === 0 ? 'pass' : 'fail', ms, detail: tail };
}

function writeReport() {
  if (!fs.existsSync(logFile)) {
    console.log('没有运行记录，先生成一次。');
    return;
  }
  const rows = fs.readFileSync(logFile, 'utf8').trim().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
  const byWorkflow = new Map();
  const bySkill = new Map();
  for (const row of rows) {
    const w = byWorkflow.get(row.workflow) || { runs: 0, pass: 0, ms: 0 };
    w.runs++;
    w.pass += row.ok ? 1 : 0;
    w.ms += row.ms;
    byWorkflow.set(row.workflow, w);
    for (const s of row.steps || []) {
      const k = bySkill.get(s.skill) || { runs: 0, pass: 0, fail: 0, ms: 0, last: '' };
      k.runs++;
      k.pass += s.status === 'pass' ? 1 : 0;
      k.fail += s.status === 'fail' ? 1 : 0;
      k.ms += s.ms;
      k.last = s.status;
      bySkill.set(s.skill, k);
    }
  }
  const lines = ['# 工作流反馈（由 run-workflow.mjs --report 生成，勿手改）', '', `记录条数 ${rows.length} · 生成 ${new Date().toISOString().slice(0, 10)}`, ''];
  lines.push('## 工作流', '', '| 工作流 | 运行 | 通过 | 平均耗时 |', '| --- | --- | --- | --- |');
  for (const [id, v] of byWorkflow) lines.push(`| ${id} | ${v.runs} | ${v.pass} | ${Math.round(v.ms / v.runs)} ms |`);
  lines.push('', '## 步骤', '', '| 步骤 | 运行 | 通过 | 失败 | 平均耗时 |', '| --- | --- | --- | --- | --- |');
  const slow = [...bySkill.entries()].sort((a, b) => b[1].ms / b[1].runs - a[1].ms / a[1].runs);
  for (const [id, v] of slow) lines.push(`| ${id} | ${v.runs} | ${v.pass} | ${v.fail} | ${Math.round(v.ms / v.runs)} ms |`);
  lines.push('', '## 自进化建议（按记录计算，不由模型臆测）', '');
  let advice = 0;
  for (const [id, v] of slow) {
    if (v.last === 'fail') { lines.push(`- \`${id}\` 最近一次仍失败（历史失败 ${v.fail} 次）：先修这条，再谈加新步骤。`); advice++; }
    else if (v.fail > 0) { lines.push(`- \`${id}\` 历史失败 ${v.fail} 次，最近一次已通过；保持现在的检查，不加豁免。`); advice++; }
  }
  const slowest = slow[0];
  if (slowest && slowest[1].ms / slowest[1].runs > 8000) { lines.push(`- \`${slowest[0]}\` 平均 ${Math.round(slowest[1].ms / slowest[1].runs)} ms，最慢；能缓存就先缓存。`); advice++; }
  if (!advice) lines.push('- 现有步骤无失败、无超慢项；可以加新 skill，但一次只加一条并留运行记录。');
  lines.push('', '## 规则', '', '- 新 skill 先写进 `config/skills.json`，给命令、产出与验收；工作流只引用 id。', '- 每次自动运行都落一行 JSONL；没有记录的“自动化”不算数。', '- 失败一次就停，不自动重试掩盖问题；重试由人决定。');
  fs.writeFileSync(feedbackFile, lines.join('\n') + '\n', 'utf8');
  console.log(`报告已写 ${path.relative(root, feedbackFile)}；记录 ${rows.length} 条`);
}

if (reportOnly) {
  writeReport();
  process.exit(0);
}

const wf = workflows.find((w) => w.id === target);
if (!wf) {
  console.log('用法：node scripts/run-workflow.mjs <workflow-id> [--dry-run] [--allow-manual]');
  console.log('工作流：' + workflows.map((w) => w.id).join(', '));
  console.log('报告：node scripts/run-workflow.mjs --report');
  process.exit(1);
}

console.log(`工作流 ${wf.id} · ${wf.name}${dryRun ? ' · 预演' : ''}`);
const results = [];
const started = Date.now();
for (const step of wf.steps) {
  const skill = skillById.get(step.skill);
  if (dryRun) {
    console.log(`  [dry] ${step.skill}${skill ? ' · ' + skill.name : ' · 未注册'}`);
    results.push({ skill: step.skill, status: skill ? 'dry' : 'missing', ms: 0, detail: '' });
    continue;
  }
  const r = runStep(step);
  if (r.status === 'fail' && step.optional) r.status = 'warn';
  console.log(`  ${r.status === 'pass' ? 'PASS' : r.status.toUpperCase()} ${r.skill} ${r.ms}ms${r.detail ? ' · ' + r.detail : ''}`);
  results.push(r);
  if (r.status === 'fail' && wf.failFast !== false) break;
}
const ms = Date.now() - started;
const ok = results.every((r) => ['pass', 'dry', 'skipped', 'warn'].includes(r.status));

if (!dryRun) {
  fs.mkdirSync(logDir, { recursive: true });
  fs.appendFileSync(logFile, JSON.stringify({ ts: new Date().toISOString(), workflow: wf.id, ok, ms, head: gitHead(), steps: results }) + '\n', 'utf8');
  writeReport();
}
console.log(`结果 ${ok ? 'PASS' : 'FAIL'} · ${ms}ms · 步骤 ${results.length}/${wf.steps.length}`);
process.exit(dryRun || ok ? 0 : 1);
