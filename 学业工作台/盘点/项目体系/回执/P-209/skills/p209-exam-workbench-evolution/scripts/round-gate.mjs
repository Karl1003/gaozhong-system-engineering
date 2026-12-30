#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const noBuild = args.includes('--no-build');
const rootArg = args.find((a) => !a.startsWith('--'));
const root = path.resolve(rootArg || process.env.P209_ROOT || 'E:\\高中系统工程');
const base = path.join(root, '学业工作台', '盘点', '项目体系');
const p209 = path.join(base, '回执', 'P-209');

const steps = [];
if (!noBuild) steps.push({ name: 'build-preview-v2 (v5.0)', script: path.join(p209, 'prototype', 'v2', 'build-preview-v2.mjs'), args: [] });
steps.push(
  { name: 'check-preview-v2（静态 + Edge 自测）', script: path.join(p209, 'prototype', 'v2', 'check-preview-v2.mjs'), args: [] },
  { name: 'check-p209-prototype（守卫/基线）', script: path.join(p209, 'check-p209-prototype.mjs'), args: [] },
  { name: 'check-p209-first', script: path.join(p209, 'check-p209-first.mjs'), args: [] },
  { name: 'check-p209-six-subjects', script: path.join(p209, 'check-p209-six-subjects.mjs'), args: [] },
  { name: 'check-p209-v2-gate', script: path.join(p209, 'check-p209-v2-gate.mjs'), args: [] },
  { name: 'verify-handoff', script: path.join(p209, 'handoff-to-p300', 'verify-handoff.mjs'), args: [] },
  { name: 'relay-dispatch --check', script: path.join(base, 'relay-dispatch.mjs'), args: ['--check'] }
);

let failed = 0;
for (const step of steps) {
  if (!fs.existsSync(step.script)) {
    console.log(`FAIL ${step.name} → 脚本不存在：${step.script}`);
    failed++;
    continue;
  }
  console.log(`\n== ${step.name} ==`);
  const r = spawnSync(process.execPath, [step.script, ...step.args], { cwd: root, stdio: 'inherit', encoding: 'utf8' });
  if (r.status !== 0) {
    console.log(`FAIL ${step.name} → exit ${r.status}`);
    failed++;
  } else {
    console.log(`PASS ${step.name}`);
  }
}
console.log(`\nP-209 round gate: ${failed ? 'FAIL' : 'PASS'} (${steps.length - failed}/${steps.length})`);
process.exit(failed ? 1 : 0);