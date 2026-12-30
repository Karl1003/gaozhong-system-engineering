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
const validateOnly = args.includes('--validate');
const listOnly = args.includes('--list');
const planIdx = args.indexOf('--plan');
const planTarget = planIdx >= 0 ? args[planIdx + 1] || '' : '';
const argValue = (name) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : '';
};
const trigger = argValue('--trigger') || 'manual';
const target = args.find((a) => !a.startsWith('--') && a !== trigger);

const readDoc = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
let skillDoc;
let workflowDoc;
try {
  skillDoc = readDoc('config/skills.json');
  workflowDoc = readDoc('config/workflows.json');
} catch (error) {
  console.log(`FAIL 配置读取失败：${error.message}`);
  process.exit(1);
}
const skills = Array.isArray(skillDoc.skills) ? skillDoc.skills : [];
const workflows = Array.isArray(workflowDoc.workflows) ? workflowDoc.workflows : [];
const skillById = new Map(skills.map((s) => [s.id, s]));

function validateRegistry() {
  const errors = [];
  if (skillDoc.schema !== 'workbench/skill-registry/v1') errors.push(`skills.json schema 异常：${skillDoc.schema || '空'}`);
  if (workflowDoc.schema !== 'workbench/workflow-registry/v1') errors.push(`workflows.json schema 异常：${workflowDoc.schema || '空'}`);
  const skillIds = new Set();
  const kinds = new Set(['gate', 'build', 'generate', 'method']);
  for (const s of skills) {
    if (!s.id || !/^[a-z0-9][a-z0-9.-]*$/.test(s.id)) errors.push(`坏 skill id：${s.id || '空'}`);
    if (skillIds.has(s.id)) errors.push(`重复 skill id：${s.id}`);
    skillIds.add(s.id);
    if (!s.name) errors.push(`${s.id}: 缺少 name`);
    if (!kinds.has(s.kind)) errors.push(`${s.id}: kind 非法的 ${s.kind}`);
    if (!Array.isArray(s.command) || !s.command.length || s.command.some((x) => typeof x !== 'string' || !x.trim())) errors.push(`${s.id}: command 为空或含非字符串`);
    if (!s.accept) errors.push(`${s.id}: 缺少 accept 验收`);
    if (s.outputs !== undefined && (!Array.isArray(s.outputs) || s.outputs.some((x) => typeof x !== 'string'))) errors.push(`${s.id}: outputs 必须为字符串数组`);
    if (s.timeoutMs !== undefined) {
      const t = Number(s.timeoutMs);
      if (!Number.isFinite(t) || t < 1000) errors.push(`${s.id}: timeoutMs 必须为 ≥1000 的毫秒数`);
    }
  }
  const workflowIds = new Set();
  for (const w of workflows) {
    if (!w.id || !/^[a-z0-9][a-z0-9-]*$/.test(w.id)) errors.push(`坏 workflow id：${w.id || '空'}`);
    if (workflowIds.has(w.id)) errors.push(`重复 workflow id：${w.id}`);
    workflowIds.add(w.id);
    if (!w.name) errors.push(`${w.id}: 缺少 name`);
    if (!Array.isArray(w.steps) || !w.steps.length) errors.push(`${w.id}: 没有 steps`);
    else {
      const seen = new Set();
      for (const step of w.steps) {
        if (!step || !step.skill) errors.push(`${w.id}: step 缺少 skill`);
        else if (!skillIds.has(step.skill)) errors.push(`${w.id}: 引用未注册 skill ${step.skill}`);
        else if (seen.has(step.skill)) errors.push(`${w.id}: 重复步骤 ${step.skill}`);
        if (step && step.skill) seen.add(step.skill);
      }
    }
  }
  return errors;
}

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

function snapshotOutputs(skill) {
  if (!Array.isArray(skill.outputs) || !skill.outputs.length) return [];
  return skill.outputs.map((out) => {
    const p = path.resolve(root, out);
    if (!fs.existsSync(p)) return { out, exists: false, size: 0 };
    const st = fs.statSync(p);
    if (st.isDirectory()) {
      let files = 0;
      let bytes = 0;
      const stack = [p];
      while (stack.length) {
        const cur = stack.pop();
        let entries = [];
        try { entries = fs.readdirSync(cur, { withFileTypes: true }); } catch { continue; }
        for (const e of entries) {
          const q = path.join(cur, e.name);
          let qs; try { qs = fs.lstatSync(q); } catch { continue; }
          if (qs.isSymbolicLink()) continue;
          if (qs.isDirectory()) stack.push(q);
          else if (qs.isFile()) { files++; bytes += qs.size; }
        }
      }
      return { out, exists: true, dir: true, files, size: bytes };
    }
    return { out, exists: true, size: st.size };
  });
}

function runStep(step) {
  const skill = skillById.get(step.skill);
  if (!skill) return { skill: step.skill, status: 'missing', ms: 0, detail: 'skill 未注册', command: '' };
  if (skill.manual && !allowManual) return { skill: skill.id, status: 'skipped', ms: 0, detail: '手动步骤，加 --allow-manual 才执行', command: skill.command.join(' ') };
  const started = Date.now();
  const cmd = resolveCommand(skill.command);
  const timeoutMs = Number.isFinite(Number(skill.timeoutMs)) && Number(skill.timeoutMs) >= 1000 ? Number(skill.timeoutMs) : 300000;
  const r = spawnSync(cmd[0], cmd.slice(1), { cwd: root, encoding: 'utf8', timeout: timeoutMs });
  const ms = Date.now() - started;
  const output = ((r.stdout || '') + (r.stderr || '') + (r.error ? '\n' + (r.error.code === 'ETIMEDOUT' ? `命令超时（${Math.round(timeoutMs / 1000)}s）` : r.error.message) : '')).trim();
  const tail = output.split(/\r?\n/).filter((line) => line.trim()).slice(-3).join(' | ');
  return { skill: skill.id, status: !r.error && r.status === 0 ? 'pass' : 'fail', ms, exitCode: r.status, detail: tail, command: skill.command.join(' '), outputs: snapshotOutputs(skill) };
}

function writeReport() {
  if (!fs.existsSync(logFile)) {
    console.log('没有运行记录，先生成一次。');
    return;
  }
  const rows = fs.readFileSync(logFile, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean).map((l) => {
    try { return JSON.parse(l); } catch (error) { return null; }
  }).filter(Boolean);
  const byWorkflow = new Map();
  const bySkill = new Map();
  for (const row of rows) {
    const w = byWorkflow.get(row.workflow) || { runs: 0, ok: 0, ms: 0, last: '' };
    w.runs++;
    w.ok += row.ok ? 1 : 0;
    w.ms += Number(row.ms) || 0;
    w.last = row.ts || '';
    byWorkflow.set(row.workflow, w);
    for (const s of row.steps || []) {
      const k = bySkill.get(s.skill) || { runs: 0, pass: 0, fail: 0, warn: 0, skipped: 0, ms: 0, last: '', lastTs: '' };
      const executed = s.status === 'pass' || s.status === 'fail' || s.status === 'warn';
      if (executed) {
        k.runs++;
        k.ms += Number(s.ms) || 0;
      }
      if (s.status === 'pass') k.pass++;
      else if (s.status === 'fail') k.fail++;
      else if (s.status === 'warn') k.warn++;
      else if (s.status === 'skipped') k.skipped++;
      k.last = s.status;
      k.lastTs = row.ts || '';
      bySkill.set(s.skill, k);
    }
  }
  const lines = ['# 工作流反馈（由 run-workflow.mjs --report 生成，勿手改）', '', `记录条数 ${rows.length} · 生成 ${new Date().toISOString().slice(0, 10)}`, ''];
  lines.push('## 工作流', '', '| 工作流 | 运行 | 通过 | 成功率和耗时 |', '| --- | --- | --- | --- |');
  for (const [id, v] of byWorkflow) lines.push(`| ${id} | ${v.runs} | ${v.ok} | ${v.runs ? Math.round(v.ok / v.runs * 100) : 0}% · 平均 ${Math.round(v.ms / v.runs)} ms |`);
  lines.push('', '## 步骤', '', '| 步骤 | 运行 | 通过 | 失败 | 警告 | 跳过 | 平均耗时 | 最近状态 |', '| --- | --- | --- | --- | --- | --- | --- | --- |');
  const slow = [...bySkill.entries()].sort((a, b) => (b[1].ms / Math.max(1, b[1].runs)) - (a[1].ms / Math.max(1, a[1].runs)));
  for (const [id, v] of slow) lines.push(`| ${id} | ${v.runs} | ${v.pass} | ${v.fail} | ${v.warn} | ${v.skipped} | ${v.runs ? Math.round(v.ms / v.runs) : 0} ms | ${v.last || '—'} |`);
  lines.push('', '## 反馈驱动建议（按记录计算，不由模型臆测）', '');
  const advice = [];
  for (const [id, v] of slow) {
    if (v.last === 'fail') advice.push(`\`${id}\` 最近一次仍失败（历史失败 ${v.fail} 次）：先修这条，再谈加新步骤。`);
    else if (v.fail > 0) advice.push(`\`${id}\` 历史失败 ${v.fail} 次，最近一次已通过；保留现有检查，不加豁免。`);
    if (v.fail >= 2 && v.last === 'fail') advice.push(`\`${id}\` 连续/累计失败 ≥2：同类故障第二次出现，按 workbench-evolve 升级对应 Skill 或脚本。`);
  }
  const slowest = slow.find(([, v]) => v.runs > 0);
  if (slowest && slowest[1].ms / slowest[1].runs > 8000) advice.push(`\`${slowest[0]}\` 平均 ${Math.round(slowest[1].ms / slowest[1].runs)} ms，最慢；能缓存就先缓存。`);
  if (!advice.length) advice.push('现有步骤无失败、无超慢项；可以加新能力，但一次只加一条并留运行记录。');
  advice.forEach((line) => lines.push('- ' + line));
  lines.push('', '## 规则', '', '- 新能力先登记 `config/skills.json`，给命令、产出与验收；工作流只引用 id。', '- 每次运行都落一行 JSONL；没有记录的“自动化”不算数。', '- 失败一次就停，不自动重试掩盖问题；重试由人决定。', '- 提案生成与受控应用见 `workbench-evolve`；不自动改规则，不自动部署。');
  fs.writeFileSync(feedbackFile, lines.join('\n') + '\n', 'utf8');
  console.log(`报告已写 ${path.relative(root, feedbackFile)}；记录 ${rows.length} 条`);
  const transparencyScript = path.join(root, 'scripts', 'build-transparency.mjs');
  if (fs.existsSync(transparencyScript)) {
    const t = spawnSync(process.execPath, [transparencyScript], { cwd: root, encoding: 'utf8' });
    if (t.status === 0) console.log('透明度看板已刷新：盘点/工作流透明度.html');
    else console.log('WARN 透明度看板刷新失败：' + ((t.stderr || t.stdout || '').trim().split(/\r?\n/).slice(-1)[0] || ''));
  }
}

if (validateOnly) {
  const errors = validateRegistry();
  if (errors.length) {
    errors.forEach((e) => console.log('FAIL ' + e));
    console.log(`工作流校验：skills ${skills.length} / workflows ${workflows.length} / FAIL ${errors.length}`);
    process.exit(1);
  }
  console.log(`工作流校验：skills ${skills.length} / workflows ${workflows.length} / FAIL 0`);
  process.exit(0);
}

if (listOnly) {
  console.log('能力：' + skills.map((s) => s.id).join(', '));
  console.log('工作流：');
  workflows.forEach((w) => console.log(`- ${w.id} · ${w.name} · ${w.steps.map((s) => s.skill).join(' → ')}`));
  process.exit(0);
}

if (planTarget) {
  const wf = workflows.find((w) => w.id === planTarget);
  if (!wf) {
    console.log('未找到工作流：' + planTarget);
    process.exit(1);
  }
  console.log(`工作流 ${wf.id} · ${wf.name}`);
  if (wf.description) console.log('目标：' + wf.description);
  wf.steps.forEach((step, i) => {
    const sk = skillById.get(step.skill);
    console.log(`${i + 1}. ${step.skill}${step.optional ? '（可选）' : ''} · ${sk?.name || '未注册'}`);
    if (sk) {
      console.log(`   命令：${sk.command.join(' ')}`);
      console.log(`   验收：${sk.accept}`);
      if (sk.outputs?.length) console.log(`   产出：${sk.outputs.join(', ')}`);
    }
  });
  process.exit(0);
}

if (reportOnly) {
  writeReport();
  process.exit(0);
}

if (!target) {
  console.log('用法：node scripts/run-workflow.mjs <workflow-id> [--dry-run] [--allow-manual] [--trigger manual|auto]');
  console.log('校验：node scripts/run-workflow.mjs --validate');
  console.log('列表：node scripts/run-workflow.mjs --list');
  console.log('工作流：' + workflows.map((w) => w.id).join(', '));
  console.log('报告：node scripts/run-workflow.mjs --report');
  process.exit(1);
}

const wf = workflows.find((w) => w.id === target);
if (!wf) {
  console.log('未找到工作流：' + target);
  console.log('可用：' + workflows.map((w) => w.id).join(', '));
  process.exit(1);
}
const errors = validateRegistry();
if (errors.length) {
  errors.forEach((e) => console.log('FAIL ' + e));
  process.exit(1);
}

console.log(`工作流 ${wf.id} · ${wf.name}${dryRun ? ' · 预演' : ''}${trigger !== 'manual' ? ' · 触发 ' + trigger : ''}`);
const results = [];
const started = Date.now();
for (const step of wf.steps) {
  const skill = skillById.get(step.skill);
  if (dryRun) {
    const flags = [skill && skill.manual ? 'manual' : '', step.optional ? 'optional' : ''].filter(Boolean).join(',');
    console.log(`  [dry] ${step.skill}${skill ? ' · ' + skill.name : ' · 未注册'}${flags ? ' (' + flags + ')' : ''}`);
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
  fs.appendFileSync(logFile, JSON.stringify({ ts: new Date().toISOString(), workflow: wf.id, trigger, ok, ms, head: gitHead(), steps: results }) + '\n', 'utf8');
  const bridgeScript = path.join(root, 'scripts', 'build-tri-bridge.mjs');
  if (fs.existsSync(bridgeScript)) {
    const sync = spawnSync(process.execPath, [bridgeScript], { cwd: root, encoding: 'utf8' });
    if (sync.status !== 0) console.log('WARN 同步 data/tri-bridge.js 失败：' + ((sync.stderr || sync.stdout || '').trim().split(/\r?\n/).slice(-1)[0] || ''));
  }
  writeReport();
}
console.log(`结果 ${ok ? 'PASS' : 'FAIL'} · ${ms}ms · 步骤 ${results.length}/${wf.steps.length}`);
process.exit(dryRun || ok ? 0 : 1);