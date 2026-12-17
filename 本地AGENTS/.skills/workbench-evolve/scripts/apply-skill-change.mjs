#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../..');
const skillsRoot = path.join(root, '本地AGENTS', '.skills');
const workbench = path.join(root, '学业工作台');
const ledgerDir = path.join(workbench, '工作台账');
const scanFile = path.join(ledgerDir, '进化扫描.json');
const logFile = path.join(ledgerDir, 'Skill变更.jsonl');
const archiveRoot = path.resolve(root, '..', '高中系统工程-归档');

const args = process.argv.slice(2);
const valueOf = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : '';
};
const sha = (text) => crypto.createHash('sha256').update(text, 'utf8').digest('hex');
const stamp = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
};
const date = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const readLog = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => {
  try { return JSON.parse(l); } catch (error) { return null; }
}).filter(Boolean) : []);

function resolveSkillTarget(ctx, target, fileRel) {
  if (!target || !/^[a-z0-9][a-z0-9-]*$/.test(target)) throw new Error(`非法 target：${target || '空'}`);
  const base = path.resolve(ctx.skillsRoot, target);
  const file = path.resolve(base, fileRel || 'SKILL.md');
  if (!file.startsWith(base + path.sep)) throw new Error('不允许越出技能目录');
  if (!fs.existsSync(file)) throw new Error(`文件不存在：${path.relative(ctx.skillsRoot, file)}`);
  return { base, file, rel: fileRel || 'SKILL.md', label: `${target}/${fileRel || 'SKILL.md'}` };
}

function applyPatch(ctx, patchFile, dryRun) {
  const patch = JSON.parse(fs.readFileSync(patchFile, 'utf8'));
  for (const key of ['target', 'oldText', 'newText', 'reason', 'signal']) {
    if (typeof patch[key] !== 'string' || !patch[key].trim()) throw new Error(`patch 缺少 ${key}`);
  }
  if (patch.oldText === patch.newText) throw new Error('oldText 与 newText 相同');
  const tgt = resolveSkillTarget(ctx, patch.target, patch.file || 'SKILL.md');
  if (patch.proposalId && ctx.scanFile && fs.existsSync(ctx.scanFile)) {
    const snapshot = JSON.parse(fs.readFileSync(ctx.scanFile, 'utf8'));
    const found = (snapshot.proposals || []).find((p) => p.id === patch.proposalId);
    if (!found) throw new Error(`提案 ${patch.proposalId} 不在当前扫描快照；先跑 evolve-scan`);
    if (found.status === 'applied') throw new Error(`提案 ${patch.proposalId} 已应用`);
  }
  const before = fs.readFileSync(tgt.file, 'utf8');
  const hits = before.split(patch.oldText).length - 1;
  if (hits !== 1) throw new Error(`oldText 命中 ${hits} 次（必须恰好 1 次）`);
  const after = before.replace(patch.oldText, patch.newText);
  const beforeHash = sha(before);
  const afterHash = sha(after);
  const changeId = `SC-${stamp()}-${Math.random().toString(36).slice(2, 6)}`;
  if (dryRun) {
    console.log(`DRY ${changeId} · ${tgt.label} · 单替换可应用 · ${beforeHash.slice(0, 8)} → ${afterHash.slice(0, 8)}`);
    return { dryRun: true };
  }
  const backupDir = path.join(ctx.archiveRoot, `${date()}-skill-evolve`);
  fs.mkdirSync(backupDir, { recursive: true });
  const backup = path.join(backupDir, `${changeId}__${tgt.label.replace(/[\\/]/g, '__')}`);
  fs.copyFileSync(tgt.file, backup);
  fs.writeFileSync(tgt.file, after, 'utf8');
  if (sha(fs.readFileSync(tgt.file, 'utf8')) !== afterHash) throw new Error('写入后哈希不一致');
  fs.mkdirSync(path.dirname(ctx.logFile), { recursive: true });
  const row = {
    id: changeId,
    ts: new Date().toISOString(),
    action: 'apply',
    proposalId: patch.proposalId || '',
    target: patch.target,
    file: tgt.rel,
    reason: patch.reason,
    signal: patch.signal,
    backup,
    beforeHash,
    afterHash,
    status: 'applied'
  };
  fs.appendFileSync(ctx.logFile, JSON.stringify(row) + '\n', 'utf8');
  console.log(`APPLIED ${changeId} · ${tgt.label} · ${beforeHash.slice(0, 8)} → ${afterHash.slice(0, 8)}`);
  return row;
}

function rollback(ctx, id, dryRun) {
  const log = readLog(ctx.logFile);
  const applied = log.filter((r) => r.action === 'apply' && r.id === id);
  if (!applied.length) throw new Error(`找不到变更记录 ${id}`);
  if (log.some((r) => r.action === 'rollback' && r.rollbackOf === id)) throw new Error(`变更 ${id} 已回滚`);
  const row = applied[0];
  const tgt = resolveSkillTarget(ctx, row.target, row.file);
  const current = fs.readFileSync(tgt.file, 'utf8');
  if (sha(current) !== row.afterHash) throw new Error('当前文件哈希与变更后不一致，拒绝覆盖；先人工核对');
  if (!fs.existsSync(row.backup)) throw new Error(`备份文件缺失：${row.backup}`);
  const backupText = fs.readFileSync(row.backup, 'utf8');
  if (sha(backupText) !== row.beforeHash) throw new Error('备份哈希与变更前不一致，拒绝回滚');
  const newId = `SC-${stamp()}-${Math.random().toString(36).slice(2, 6)}`;
  if (dryRun) {
    console.log(`DRY 回滚 ${id} → ${tgt.label} · ${row.afterHash.slice(0, 8)} → ${row.beforeHash.slice(0, 8)}`);
    return { dryRun: true };
  }
  fs.writeFileSync(tgt.file, backupText, 'utf8');
  if (sha(fs.readFileSync(tgt.file, 'utf8')) !== row.beforeHash) throw new Error('回滚后哈希不一致');
  fs.appendFileSync(ctx.logFile, JSON.stringify({
    id: newId,
    ts: new Date().toISOString(),
    action: 'rollback',
    rollbackOf: id,
    target: row.target,
    file: row.file,
    reason: 'rollback',
    signal: 'manual',
    beforeHash: row.afterHash,
    afterHash: row.beforeHash,
    status: 'rolled-back'
  }) + '\n', 'utf8');
  console.log(`ROLLED-BACK ${newId} · 回滚 ${id} · ${tgt.label}`);
  return { id: newId };
}

function list() {
  if (!fs.existsSync(scanFile)) {
    console.log('尚无进化扫描快照；先运行 evolve-scan.mjs。');
  } else {
    const snapshot = JSON.parse(fs.readFileSync(scanFile, 'utf8'));
    console.log(`扫描 ${snapshot.generatedAt} · 提案 ${snapshot.proposals.length} 条`);
    for (const p of snapshot.proposals) {
      console.log(`- [${p.status}] ${p.id} · ${p.type} · ${p.target} · ${p.severity} · ${p.action}`);
    }
  }
  const changes = readLog(logFile).slice(-5);
  if (changes.length) {
    console.log('最近变更：');
    changes.forEach((r) => console.log(`- ${r.id} ${r.action} ${r.target}/${r.file || ''} ${r.status || ''}`));
  } else {
    console.log('尚无 Skill 变更记录。');
  }
}

function selfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-evolve-selftest-'));
  try {
    const sroot = path.join(tmp, 'skills');
    fs.mkdirSync(path.join(sroot, 'demo'), { recursive: true });
    const original = '---\nname: demo\ndescription: demo skill for self test\n---\n\nrule old\n';
    fs.writeFileSync(path.join(sroot, 'demo', 'SKILL.md'), original, 'utf8');
    const ctx = { skillsRoot: sroot, archiveRoot: path.join(tmp, 'archive'), logFile: path.join(tmp, 'skill-change.jsonl'), scanFile: '' };
    const patchFile = path.join(tmp, 'patch.json');
    fs.writeFileSync(patchFile, JSON.stringify({
      target: 'demo',
      oldText: 'rule old',
      newText: 'rule new',
      reason: 'self test',
      signal: 'self test'
    }), 'utf8');
    const row = applyPatch(ctx, patchFile, false);
    const changed = fs.readFileSync(path.join(sroot, 'demo', 'SKILL.md'), 'utf8');
    if (!changed.includes('rule new')) throw new Error('应用未生效');
    rollback(ctx, row.id, false);
    const restored = fs.readFileSync(path.join(sroot, 'demo', 'SKILL.md'), 'utf8');
    if (restored !== original) throw new Error('回滚未恢复原文');
    console.log('受控变更自检：PASS 2 / FAIL 0');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const ctx = { skillsRoot, archiveRoot, logFile, scanFile };
try {
  if (args.includes('--self-test')) {
    selfTest();
  } else if (args.includes('--list') || args.length === 0) {
    list();
  } else if (args.includes('--apply')) {
    const patchFile = valueOf('--apply');
    if (!patchFile) throw new Error('用法：--apply <patch.json> [--dry-run]');
    applyPatch(ctx, path.resolve(patchFile), args.includes('--dry-run'));
  } else if (args.includes('--rollback')) {
    const id = valueOf('--rollback');
    if (!id) throw new Error('用法：--rollback <变更id> [--dry-run]');
    rollback(ctx, id, args.includes('--dry-run'));
  } else {
    console.log('用法：--list | --apply <patch.json> [--dry-run] | --rollback <变更id> [--dry-run] | --self-test');
    process.exit(1);
  }
} catch (error) {
  console.log('FAIL ' + error.message);
  process.exit(1);
}