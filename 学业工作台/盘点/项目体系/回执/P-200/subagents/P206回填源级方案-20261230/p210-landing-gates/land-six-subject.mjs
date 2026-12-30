import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PROJECT_ROOT = path.resolve(HERE, '../../../../..');
const DISPATCH_REL = '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230';
const BACKUP_DEFAULT_REL = '回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/backups';
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const norm = (p) => p.replace(/\\/g, '/');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readText = (p) => fs.readFileSync(p, 'utf8');

class ToolError extends Error {
  constructor(code, message, details = []) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

function parseArgs(argv) {
  const out = { selfTest: false, check: false, apply: false, subject: null, root: null, backupDir: null, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--self-test=1' || a === '--self-test') out.selfTest = true;
    else if (a === '--check') out.check = true;
    else if (a === '--apply') out.apply = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else if (a.startsWith('--subject=')) out.subject = a.slice('--subject='.length);
    else if (a.startsWith('--root=')) out.root = a.slice('--root='.length);
    else if (a.startsWith('--backup-dir=')) out.backupDir = a.slice('--backup-dir='.length);
    else throw new ToolError('USAGE', `未知参数: ${a}`);
  }
  if (out.selfTest && (out.apply || out.subject || out.check)) throw new ToolError('USAGE', '--self-test=1 不能与 --check/--apply/--subject 混用');
  if (!out.selfTest) {
    if (out.apply && out.check) throw new ToolError('USAGE', '--check 与 --apply 只能二选一');
    if (!out.apply && !out.check && !out.help) out.check = true;
    if (out.apply && !out.subject) throw new ToolError('USAGE', '--apply 必须同时携带 --subject=P-211 等单个项目号');
    if (out.subject && !out.apply && !out.help) throw new ToolError('USAGE', '--subject 只能与 --apply 一起使用');
  }
  return out;
}

function parsePatchBlocks(md) {
  const blocks = [];
  const re = /===PATCH target=([^\s]+) mode=(replace|create)===\r?\n---OLD\r?\n([\s\S]*?)\r?\n---NEW\r?\n([\s\S]*?)\r?\n===END===/g;
  let m;
  while ((m = re.exec(md))) blocks.push({ target: m[1], mode: m[2], old: m[3], new: m[4] });
  return blocks;
}

function countOccurrences(hay, needle) {
  if (!needle) return 0;
  return hay.split(needle).length - 1;
}

function parseJsonText(raw) {
  return JSON.parse(raw.replace(/^\uFEFF/, ''));
}

function keyFields(j) {
  return {
    projectId: j.projectId,
    project: j.project ?? null,
    status: j.status ?? null,
    updatedAt: j.updatedAt ?? null,
    nextAction: j.nextAction ?? null,
    workItems: (j.workItems || []).map((w) => ({ id: w.id, name: w.name ?? null, status: w.status ?? null })),
  };
}

function loadPackage(root) {
  const dispatchDir = path.join(root, DISPATCH_REL);
  const targetPathsAbs = path.join(dispatchDir, 'target-paths.json');
  if (!fs.existsSync(targetPathsAbs)) throw new ToolError('ENV', `缺派工包 target-paths.json: ${targetPathsAbs}`);
  const doc = readJson(targetPathsAbs);
  const targets = doc.targets || [];
  if (targets.length !== 6) throw new ToolError('ENV', `target-paths.json 应 6 条，实得 ${targets.length}`);
  const seenProj = new Set();
  const seenSec = new Set();
  const meta = [];
  for (const t of targets) {
    const cardName = `${t.sectionId}-学习节运行卡.md`;
    const expectedTarget = `回执/${t.projectId}/${cardName}`;
    const expectedState = `状态/${t.projectId}.json`;
    if (t.targetPath !== expectedTarget) throw new ToolError('ENV', `${t.sectionId} targetPath 与 DISPATCH 约定不符: ${t.targetPath} 期望 ${expectedTarget}`);
    if (t.statePath !== expectedState) throw new ToolError('ENV', `${t.sectionId} statePath 与约定不符: ${t.statePath}`);
    if (t.cardSource !== `cards/${cardName}`) throw new ToolError('ENV', `${t.sectionId} cardSource 不符: ${t.cardSource}`);
    if (t.statePatch !== `state-patches/${t.projectId}-state-patch.md`) throw new ToolError('ENV', `${t.sectionId} statePatch 不符: ${t.statePatch}`);
    if (seenProj.has(t.projectId)) throw new ToolError('ENV', `projectId 重复: ${t.projectId}`);
    if (seenSec.has(t.sectionId)) throw new ToolError('ENV', `sectionId 重复: ${t.sectionId}`);
    seenProj.add(t.projectId); seenSec.add(t.sectionId);
    const cardAbs = path.join(dispatchDir, t.cardSource);
    const patchAbs = path.join(dispatchDir, t.statePatch);
    if (!fs.existsSync(cardAbs)) throw new ToolError('ENV', `${t.sectionId} 缺派工卡: ${t.cardSource}`);
    if (!fs.existsSync(patchAbs)) throw new ToolError('ENV', `${t.sectionId} 缺状态补丁: ${t.statePatch}`);
    const blocks = parsePatchBlocks(readText(patchAbs));
    if (blocks.length !== 4) throw new ToolError('ENV', `${t.sectionId} 状态补丁应 4 块，实得 ${blocks.length}`);
    if (!blocks.every((b) => b.target === t.statePath && b.mode === 'replace')) throw new ToolError('ENV', `${t.sectionId} 状态补丁 target/mode 不符`);
    const roles = [];
    for (const b of blocks) {
      let role = 'unknown';
      if (b.old.includes('"nextAction"')) role = 'nextAction';
      else if (b.old.includes('"updatedAt"')) role = 'updatedAt';
      else if (b.old.includes(`"id": "${t.projectId}-E01"`)) role = 'E01';
      else if (t.workItems?.[1] && b.old.includes(`"id": "${t.workItems[1]}"`)) role = 'gap';
      roles.push(role);
    }
    if (roles.filter((r) => r === 'nextAction').length !== 1 || roles.filter((r) => r === 'updatedAt').length !== 1 || roles.filter((r) => r === 'E01').length !== 1 || roles.filter((r) => r === 'gap').length !== 1) {
      throw new ToolError('ENV', `${t.sectionId} 状态补丁四类块不齐: ${JSON.stringify(roles)}`);
    }
    meta.push({ ...t, cardName, cardAbs, patchAbs, blocks, stateAbs: path.join(root, t.statePath), targetAbs: path.join(root, t.targetPath) });
  }
  return { dispatchDir, targets: meta, targetsDoc: doc };
}

function analyzeSubject(root, target) {
  const errors = [];
  const sourceBuf = fs.readFileSync(target.cardAbs);
  const sourceSha = sha256(sourceBuf);
  let cardStatus = 'missing';
  let targetSha = null;
  let targetBuf = null;
  if (fs.existsSync(target.targetAbs)) {
    targetBuf = fs.readFileSync(target.targetAbs);
    targetSha = sha256(targetBuf);
    if (targetBuf.equals(sourceBuf)) cardStatus = 'same';
    else {
      cardStatus = 'diff';
      errors.push(`目标卡已存在但内容/哈希与派工卡不同: ${target.targetPath}（目标 ${targetSha.slice(0, 12)}… ≠ 派工 ${sourceSha.slice(0, 12)}…）`);
    }
  }

  let stateStatus = 'conflict';
  let state = {
    exists: fs.existsSync(target.stateAbs),
    sha256Before: null,
    eol: null,
    bom: false,
    blockResults: [],
    appliedCount: 0,
    pendingCount: 0,
    stateFieldsOk: false,
    before: null,
    after: null,
  };
  if (!state.exists) {
    errors.push(`状态文件缺失: ${target.statePath}`);
  } else {
    const rawBuf = fs.readFileSync(target.stateAbs);
    state.sha256Before = sha256(rawBuf);
    const raw = rawBuf.toString('utf8');
    const bom = raw.startsWith('\uFEFF');
    const rawNoBom = bom ? raw.slice(1) : raw;
    const hasCRLF = rawNoBom.includes('\r\n');
    const eol = hasCRLF ? '\r\n' : '\n';
    state.bom = bom;
    state.eol = hasCRLF ? 'CRLF' : 'LF';
    let beforeJson = null;
    try {
      beforeJson = parseJsonText(raw);
      state.before = keyFields(beforeJson);
    } catch (e) {
      errors.push(`状态文件 JSON 非法: ${target.statePath}: ${e.message}`);
    }
    if (beforeJson) {
      let work = rawNoBom.replace(/\r\n/g, '\n');
      let blockConflict = false;
      for (const b of target.blocks) {
        const occOld = countOccurrences(work, b.old);
        const occNew = countOccurrences(work, b.new);
        let applied = null;
        if (occOld === 1 && occNew === 0) {
          applied = false;
          work = work.replace(b.old, () => b.new);
        } else if (occOld === 0 && occNew === 1) {
          applied = true;
        } else {
          blockConflict = true;
          applied = null;
          errors.push(`状态补丁块冲突（OLD=${occOld}, NEW=${occNew}）: ${b.old.split(/\r?\n/)[0].slice(0, 80)}`);
        }
        state.blockResults.push({ role: b.old.includes('"nextAction"') ? 'nextAction' : b.old.includes('"updatedAt"') ? 'updatedAt' : b.old.includes(`"id": "${target.projectId}-E01"`) ? 'E01' : 'gap', applied, occOld, occNew });
      }
      state.appliedCount = state.blockResults.filter((x) => x.applied === true).length;
      state.pendingCount = state.blockResults.filter((x) => x.applied === false).length;
      if (blockConflict) stateStatus = 'conflict';
      let simJson = null;
      try {
        simJson = JSON.parse(work);
        state.after = keyFields(simJson);
      } catch (e) {
        errors.push(`模拟应用后 JSON 非法: ${e.message}`);
      }
      if (simJson) {
        const e01 = (simJson.workItems || []).find((w) => w.id === `${target.projectId}-E01`);
        const gapId = target.workItems?.[1];
        const gap = (simJson.workItems || []).find((w) => w.id === gapId);
        const fieldsOk =
          simJson.updatedAt === '2026-12-30' &&
          String(simJson.nextAction || '').includes(`回执/${target.projectId}/${target.cardName}`) &&
          String(simJson.nextAction || '').includes('P-210 验收') &&
          !!e01 && e01.status === '进行中' &&
          !!gap && gap.status === '进行中';
        state.stateFieldsOk = fieldsOk;
        if (!fieldsOk) {
          errors.push('模拟应用后关键字段不齐（updatedAt=2026-12-30 / nextAction 含回执路径与 P-210 验收 / E01 与缺口项=进行中）');
          if (!blockConflict) stateStatus = 'conflict';
        }
        if (!blockConflict && fieldsOk) {
          if (state.appliedCount === 4 && state.pendingCount === 0) {
            stateStatus = 'applied';
          } else if (state.appliedCount === 0 && state.pendingCount === 4) {
            const clone = JSON.parse(JSON.stringify(beforeJson));
            clone.nextAction = simJson.nextAction;
            clone.updatedAt = simJson.updatedAt;
            clone.workItems.find((w) => w.id === `${target.projectId}-E01`).status = '进行中';
            clone.workItems.find((w) => w.id === gapId).status = '进行中';
            if (JSON.stringify(clone) !== JSON.stringify(simJson)) {
              stateStatus = 'conflict';
              errors.push('状态补丁模拟结果出现允许范围外字段变化');
            } else {
              stateStatus = 'pending';
            }
          } else {
            stateStatus = 'conflict';
            errors.push(`状态补丁部分应用（已应用 ${state.appliedCount}/4，待应用 ${state.pendingCount}/4），拒绝写入`);
          }
        }
      } else if (!blockConflict) {
        stateStatus = 'conflict';
      }
    }
    if (beforeJson === null) stateStatus = 'conflict';
  }

  let overall;
  if (errors.length > 0 || stateStatus === 'conflict' || cardStatus === 'diff') overall = 'CONFLICT';
  else if (cardStatus === 'same' && stateStatus === 'applied') overall = 'APPLIED';
  else if (cardStatus === 'missing' && stateStatus === 'pending') overall = 'PENDING';
  else overall = 'PARTIAL';

  return {
    sectionId: target.sectionId,
    subjectCode: target.subjectCode,
    subjectName: target.subjectName,
    projectId: target.projectId,
    targetPath: target.targetPath,
    statePath: target.statePath,
    status: overall,
    card: { status: cardStatus, sourceSha256: sourceSha, targetSha256: targetSha, targetExists: fs.existsSync(target.targetAbs) },
    state: { ...state, status: stateStatus },
    errors,
  };
}

function printCheck(root) {
  let pkg;
  try {
    pkg = loadPackage(root);
  } catch (e) {
    console.error(`land-six-subject: CHECK FAIL（配置/输入错误）`);
    console.error(` - ${e.message}`);
    process.exit(1);
  }
  const rows = pkg.targets.map((t) => analyzeSubject(root, t));
  const counts = { APPLIED: 0, PENDING: 0, PARTIAL: 0, CONFLICT: 0 };
  console.log(`land-six-subject: CHECK（只读，不改文件）｜root=${root}`);
  for (const r of rows) {
    counts[r.status] += 1;
    const cardText = r.card.status === 'same' ? `同文(${r.card.sourceSha256.slice(0, 12)}…)` : r.card.status === 'missing' ? '缺失' : `异文(${r.card.targetSha256.slice(0, 12)}…)`;
    const stateText = r.state.status === 'applied' ? '4/4 已应用' : r.state.status === 'pending' ? '0/4 待应用' : r.state.status === 'conflict' ? '冲突' : r.state.status;
    console.log(` - ${r.projectId} ${r.sectionId}（${r.subjectName}）：${r.status}｜卡=${cardText}｜状态补丁=${stateText}｜目标 ${r.targetPath}｜状态 ${r.statePath}`);
    if (r.errors.length) for (const e of r.errors) console.log(`    · 冲突/异常：${e}`);
  }
  const conflictCount = counts.CONFLICT;
  const exitCode = conflictCount > 0 ? 1 : 0;
  console.log(` - 汇总：6 科｜已落卡 ${counts.APPLIED}｜待落卡 ${counts.PENDING}｜部分 ${counts.PARTIAL}｜冲突 ${conflictCount}｜退出码 ${exitCode}`);
  process.exit(exitCode);
}

function subjectFromArg(pkg, subjectArg) {
  const found = pkg.targets.find((t) => t.projectId === subjectArg) || pkg.targets.find((t) => t.sectionId === subjectArg);
  if (!found) throw new ToolError('USAGE', `--subject=${subjectArg} 不在六科目标表（只支持 ${pkg.targets.map((t) => t.projectId).join('/')} 或节号）`);
  return found;
}

function walkFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(full, base, out);
    else if (e.isFile()) out.push({ abs: full, rel: norm(path.relative(base, full)) });
  }
  return out;
}

function receiptDirOf(target) {
  return path.dirname(target.targetAbs);
}

function receiptDirMap(target) {
  const dir = receiptDirOf(target);
  const map = {};
  for (const f of walkFiles(dir)) {
    const buf = fs.readFileSync(f.abs);
    map[f.rel] = { size: buf.length, sha256: sha256(buf) };
  }
  return map;
}

function mapTuple(map) {
  return Object.keys(map).sort().map((k) => `${k}:${map[k].size}:${map[k].sha256}`).join('|');
}

function verifyScopeUnchangedExcept(root, pkg, targetSubject, beforeScope, afterScope, cardWritten) {
  const problems = [];
  for (const t of pkg.targets) {
    const p = t.projectId;
    const isTarget = p === targetSubject.projectId;
    if (!isTarget) {
      if (beforeScope.states[p].sha256 !== afterScope.states[p].sha256) problems.push(`其他科状态被改动: 状态/${p}.json`);
      if (mapTuple(beforeScope.receipts[p]) !== mapTuple(afterScope.receipts[p])) problems.push(`其他科回执目录被改动: 回执/${p}`);
    } else {
      const beforeR = beforeScope.receipts[p];
      const afterR = afterScope.receipts[p];
      const expected = { ...beforeR };
      if (cardWritten) {
        const rel = path.basename(targetSubject.targetPath);
        const buf = fs.readFileSync(targetSubject.targetAbs);
        expected[rel] = { size: buf.length, sha256: sha256(buf) };
      }
      if (mapTuple(expected) !== mapTuple(afterR)) problems.push(`目标回执目录出现预期外变化（本工具只应新增/保留运行卡，不写落卡回执）: 回执/${p}`);
      for (const rel of Object.keys(afterR)) {
        if (rel.endsWith('落卡回执.md')) problems.push(`检测到落卡回执被写/改: 回执/${p}/${rel}`);
      }
    }
  }
  if (problems.length) throw new Error(problems.join('；'));
}

function receiptDirSnapshot(root, pkg) {
  const out = {};
  for (const t of pkg.targets) out[t.projectId] = receiptDirMap(t);
  return out;
}

function stateSnapshot(root, pkg) {
  const out = {};
  for (const t of pkg.targets) {
    const buf = fs.readFileSync(t.stateAbs);
    out[t.projectId] = { size: buf.length, sha256: sha256(buf) };
  }
  return out;
}

function buildBackupDir(root, backupBaseArg, projectId) {
  const base = backupBaseArg || path.join(root, BACKUP_DEFAULT_REL);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  let dir = path.join(base, `${stamp}-${projectId}`);
  let i = 1;
  while (fs.existsSync(dir)) {
    dir = path.join(base, `${stamp}-${projectId}-${i}`);
    i += 1;
  }
  return dir;
}

function applySubject(root, subjectArg, backupBaseArg) {
  let pkg;
  try {
    pkg = loadPackage(root);
    const target = subjectFromArg(pkg, subjectArg);
    const analysis = analyzeSubject(root, target);
    if (analysis.status === 'CONFLICT') {
      console.log(`land-six-subject: FAIL ${target.projectId}（${target.sectionId} ${target.subjectName}）冲突，未写入`);
      for (const e of analysis.errors) console.log(` - ${e}`);
      for (const b of analysis.state.blockResults || []) {
        if (b.applied === null) console.log(` - 状态补丁块冲突: ${b.role} OLD=${b.occOld} NEW=${b.occNew}`);
      }
      process.exit(1);
    }
    if (analysis.status === 'APPLIED') {
      console.log(`land-six-subject: ALREADY-APPLIED ${target.projectId}（${target.sectionId} ${target.subjectName}）幂等重跑，无改动`);
      console.log(` - 目标卡 ${target.targetPath} sha256=${analysis.card.sourceSha256}`);
      console.log(` - 状态 ${target.statePath} 4/4 已应用，未写任何文件、未新增备份`);
      process.exit(0);
    }

    const stateNeedsWrite = analysis.state.status === 'pending';
    const cardNeedsWrite = analysis.card.status === 'missing';
    if (!stateNeedsWrite && !cardNeedsWrite) throw new ToolError('INTERNAL', '无可写步骤但状态非 APPLIED/CONFLICT');

    const beforeScope = { states: stateSnapshot(root, pkg), receipts: receiptDirSnapshot(root, pkg) };
    const stateRawBefore = fs.readFileSync(target.stateAbs);
    const stateShaBefore = sha256(stateRawBefore);
    const stateJsonBefore = parseJsonText(stateRawBefore.toString('utf8'));
    const cardExisted = fs.existsSync(target.targetAbs);
    const cardRawBefore = cardExisted ? fs.readFileSync(target.targetAbs) : null;
    const cardShaBefore = cardRawBefore ? sha256(cardRawBefore) : null;
    const sourceBuf = fs.readFileSync(target.cardAbs);
    const sourceSha = sha256(sourceBuf);

    let newStateBuf = null;
    if (stateNeedsWrite) {
      const raw = stateRawBefore.toString('utf8');
      const bom = raw.startsWith('\uFEFF');
      const rawNoBom = bom ? raw.slice(1) : raw;
      const hasCRLF = rawNoBom.includes('\r\n');
      const eol = hasCRLF ? '\r\n' : '\n';
      let work = rawNoBom.replace(/\r\n/g, '\n');
      for (const b of target.blocks) {
        const occ = countOccurrences(work, b.old);
        if (occ !== 1) throw new ToolError('CONFLICT', `写入前复核补丁块 OLD 非唯一（${occ}）: ${b.old.split(/\r?\n/)[0].slice(0, 60)}`);
        work = work.replace(b.old, () => b.new);
        if (countOccurrences(work, b.old) !== 0) throw new ToolError('CONFLICT', '替换后 OLD 仍存在');
      }
      newStateBuf = Buffer.from((bom ? '\uFEFF' : '') + work.replace(/\n/g, eol), 'utf8');
      const newJson = parseJsonText(newStateBuf.toString('utf8'));
      const e01 = (newJson.workItems || []).find((w) => w.id === `${target.projectId}-E01`);
      const gap = (newJson.workItems || []).find((w) => w.id === target.workItems[1]);
      if (newJson.updatedAt !== '2026-12-30' || !String(newJson.nextAction || '').includes(`回执/${target.projectId}/${target.cardName}`) || !String(newJson.nextAction || '').includes('P-210 验收') || !e01 || e01.status !== '进行中' || !gap || gap.status !== '进行中') {
        throw new ToolError('VALIDATION', '新状态关键字段校验失败');
      }
      const clone = JSON.parse(JSON.stringify(stateJsonBefore));
      clone.nextAction = newJson.nextAction;
      clone.updatedAt = newJson.updatedAt;
      clone.workItems.find((w) => w.id === `${target.projectId}-E01`).status = '进行中';
      clone.workItems.find((w) => w.id === target.workItems[1]).status = '进行中';
      if (JSON.stringify(clone) !== JSON.stringify(newJson)) throw new ToolError('VALIDATION', '新状态出现允许范围外字段变化');
    }

    // 1) 先备份原状态与原卡（若卡存在）；冲突/预检失败已在上面返回，不会创建备份或写目标
    const backupDir = buildBackupDir(root, backupBaseArg, target.projectId);
    fs.mkdirSync(backupDir, { recursive: true });
    const stateBackupPath = path.join(backupDir, 'state.json.bak');
    fs.writeFileSync(stateBackupPath, stateRawBefore);
    if (sha256(fs.readFileSync(stateBackupPath)) !== stateShaBefore) throw new ToolError('BACKUP', '状态备份 SHA-256 校验失败');
    let cardBackupPath = null;
    if (cardExisted) {
      cardBackupPath = path.join(backupDir, 'card.md.bak');
      fs.writeFileSync(cardBackupPath, cardRawBefore);
      if (sha256(fs.readFileSync(cardBackupPath)) !== cardShaBefore) throw new ToolError('BACKUP', '卡片备份 SHA-256 校验失败');
    }
    const manifest = {
      tool: 'land-six-subject.mjs',
      timestamp: new Date().toISOString(),
      projectId: target.projectId,
      sectionId: target.sectionId,
      statePath: target.statePath,
      stateBackup: norm(path.relative(root, stateBackupPath)),
      stateSha256Before: stateShaBefore,
      stateSha256After: newStateBuf ? sha256(newStateBuf) : stateShaBefore,
      stateWritten: stateNeedsWrite,
      cardPath: target.targetPath,
      cardExisted,
      cardBackup: cardBackupPath ? norm(path.relative(root, cardBackupPath)) : null,
      cardSha256Before: cardShaBefore,
      cardSha256Source: sourceSha,
      cardWritten: cardNeedsWrite,
      note: '回执由窗口按 receipt-templates 模板另行提交；本工具不写落卡回执。',
    };
    fs.writeFileSync(path.join(backupDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

    // 2) 写入目标；任何异常回滚
    let wroteState = false;
    let wroteCard = false;
    try {
      if (stateNeedsWrite) {
        fs.writeFileSync(target.stateAbs, newStateBuf);
        wroteState = true;
        const readBack = fs.readFileSync(target.stateAbs);
        if (sha256(readBack) !== manifest.stateSha256After) throw new ToolError('VERIFY', '状态写后 SHA-256 与预期不一致');
        const rbJson = parseJsonText(readBack.toString('utf8'));
        if (rbJson.updatedAt !== '2026-12-30') throw new ToolError('VERIFY', '状态写后 updatedAt 不为 2026-12-30');
        const e01 = (rbJson.workItems || []).find((w) => w.id === `${target.projectId}-E01`);
        const gap = (rbJson.workItems || []).find((w) => w.id === target.workItems[1]);
        if (!e01 || e01.status !== '进行中' || !gap || gap.status !== '进行中') throw new ToolError('VERIFY', '状态写后 workItem 状态不符');
        if (sha256(readBack) !== manifest.stateSha256After) throw new ToolError('VERIFY', '状态写后回读不一致');
      }
      if (cardNeedsWrite) {
        fs.writeFileSync(target.targetAbs, sourceBuf);
        wroteCard = true;
        const readBack = fs.readFileSync(target.targetAbs);
        if (sha256(readBack) !== sourceSha) throw new ToolError('VERIFY', '目标卡写后 SHA-256 与派工卡不一致');
      }
      const afterScope = { states: stateSnapshot(root, pkg), receipts: receiptDirSnapshot(root, pkg) };
      verifyScopeUnchangedExcept(root, pkg, target, beforeScope, afterScope, cardNeedsWrite);
    } catch (err) {
      // 回滚
      const rollbackErrors = [];
      try {
        fs.writeFileSync(target.stateAbs, stateRawBefore);
        if (sha256(fs.readFileSync(target.stateAbs)) !== stateShaBefore) rollbackErrors.push('状态回滚后哈希不一致');
      } catch (e) { rollbackErrors.push(`状态回滚失败: ${e.message}`); }
      try {
        if (cardExisted) {
          fs.writeFileSync(target.targetAbs, cardRawBefore);
          if (sha256(fs.readFileSync(target.targetAbs)) !== cardShaBefore) rollbackErrors.push('卡回滚后哈希不一致');
        } else if (wroteCard && fs.existsSync(target.targetAbs)) {
          fs.unlinkSync(target.targetAbs);
        }
      } catch (e) { rollbackErrors.push(`卡回滚失败: ${e.message}`); }
      const rbMsg = rollbackErrors.length ? `回滚失败（请手动用备份恢复）：${rollbackErrors.join('；')}` : '已自动回滚到写入前字节';
      console.log(`land-six-subject: FAIL ${target.projectId}（${target.sectionId} ${target.subjectName}）写入失败，${rbMsg}`);
      console.log(` - 错误：${err.message}`);
      console.log(` - 备份目录：${backupDir}`);
      process.exit(1);
    }

    console.log(`land-six-subject: APPLIED ${target.projectId}（${target.sectionId} ${target.subjectName}）`);
    console.log(` - 状态补丁：4/4 块成功（${target.statePath}），行尾=${analysis.state.eol}，BOM=${analysis.state.bom}，JSON 合法，仅允许字段变化`);
    console.log(` - 运行卡：${target.targetPath} sha256=${sourceSha}（写后回读与派工卡一致）`);
    console.log(` - 备份：${backupDir}（state.json.bak${cardExisted ? ' / card.md.bak' : '；原卡不存在已记 cardExisted=false'} / manifest.json）`);
    console.log(` - 范围：只改 ${target.statePath} 与 ${target.targetPath}；未改其他五科、未写落卡回执（请窗口按 receipt-templates/P-${target.projectId.slice(2)}-${target.sectionId}-回执模板.md 另提交回执）`);
    process.exit(0);
  } catch (e) {
    if (e instanceof ToolError) {
      console.log(`land-six-subject: FAIL${subjectArg ? ' ' + subjectArg : ''}（${e.code}）`);
      console.log(` - ${e.message}`);
      process.exit(1);
    }
    throw e;
  }
}

function walkMap(dir, base = dir, map = new Map()) {
  if (!fs.existsSync(dir)) return map;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkMap(full, base, map);
    else if (e.isFile()) {
      const buf = fs.readFileSync(full);
      map.set(norm(path.relative(base, full)), { size: buf.length, sha256: sha256(buf) });
    }
  }
  return map;
}
function mapHash(map) {
  return sha256(Buffer.from([...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k}\0${v.size}\0${v.sha256}\n`).join(''), 'utf8'));
}
function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) copyDirRecursive(s, d);
    else if (e.isFile()) fs.writeFileSync(d, fs.readFileSync(s));
  }
}
function snapshotReal(realRoot, realDispatch) {
  const states = {};
  for (const p of ['P-211', 'P-212', 'P-213', 'P-214', 'P-215', 'P-216']) {
    const f = path.join(realRoot, '状态', `${p}.json`);
    const buf = fs.readFileSync(f);
    states[p] = { size: buf.length, sha256: sha256(buf) };
  }
  const receipts = {};
  for (const p of ['P-211', 'P-212', 'P-213', 'P-214', 'P-215', 'P-216']) {
    const m = walkMap(path.join(realRoot, '回执', p));
    receipts[p] = { files: m.size, treeSha256: mapHash(m) };
  }
  const dm = walkMap(realDispatch);
  return { states, receipts, dispatch: { files: dm.size, treeSha256: mapHash(dm) } };
}

function runSelfTest(argv) {
  const realRoot = DEFAULT_PROJECT_ROOT;
  const realDispatch = path.join(realRoot, DISPATCH_REL);
  const beforeReal = snapshotReal(realRoot, realDispatch);
  let tempRoot = null;
  const failures = [];
  let checks = 0;
  const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };
  try {
    tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'p200-land-six-subject-'));
    fs.mkdirSync(path.join(tempRoot, '状态'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '回执'), { recursive: true });
    for (const p of ['P-211', 'P-212', 'P-213', 'P-214', 'P-215', 'P-216']) {
      const sf = path.join(realRoot, '状态', `${p}.json`);
      fs.writeFileSync(path.join(tempRoot, '状态', `${p}.json`), fs.readFileSync(sf));
      copyDirRecursive(path.join(realRoot, '回执', p), path.join(tempRoot, '回执', p));
    }
    copyDirRecursive(realDispatch, path.join(tempRoot, DISPATCH_REL));
    const tempPkg = loadPackage(tempRoot);
    const tempTargets = tempPkg.targets;

    const runChild = (args) => {
      try {
        const out = execFileSync(process.execPath, [fileURLToPath(import.meta.url), ...args], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: 120000 });
        return { status: 0, stdout: out, stderr: '' };
      } catch (e) {
        return { status: typeof e.status === 'number' ? e.status : -1, stdout: String(e.stdout || ''), stderr: String(e.stderr || '') };
      }
    };

    // 初始状态应全为 PENDING
    const initCheck = runChild([`--root=${tempRoot}`, '--check']);
    ok(initCheck.status === 0 && /待落卡 6/.test(initCheck.stdout) && /已落卡 0/.test(initCheck.stdout), `隔离副本初始 check 应 0/6 PENDING: exit=${initCheck.status}`);

    // 六科逐一 apply；每科只改目标 state/card，其他五科不变
    for (const t of tempTargets) {
      const beforeStates = stateSnapshot(tempRoot, tempPkg);
      const beforeReceipts = receiptDirSnapshot(tempRoot, tempPkg);
      const r = runChild([`--root=${tempRoot}`, '--apply', `--subject=${t.projectId}`]);
      ok(r.status === 0, `${t.projectId} 首次 apply 应 exit 0，实得 ${r.status}: ${(r.stdout + r.stderr).slice(0, 300)}`);
      ok(r.stdout.includes(`APPLIED ${t.projectId}`), `${t.projectId} apply 输出应含 APPLIED`);
      const afterStates = stateSnapshot(tempRoot, tempPkg);
      const afterReceipts = receiptDirSnapshot(tempRoot, tempPkg);
      for (const p of Object.keys(beforeStates)) {
        if (p !== t.projectId) ok(beforeStates[p].sha256 === afterStates[p].sha256, `${t.projectId} apply 不应改其他科状态 ${p}`);
      }
      ok(beforeStates[t.projectId].sha256 !== afterStates[t.projectId].sha256, `${t.projectId} apply 应改目标状态`);
      for (const p of Object.keys(beforeReceipts)) {
        if (p !== t.projectId) ok(mapTuple(beforeReceipts[p]) === mapTuple(afterReceipts[p]), `${t.projectId} apply 不应改其他科回执目录 ${p}`);
      }
      const cardBuf = fs.readFileSync(t.targetAbs);
      const srcBuf = fs.readFileSync(t.cardAbs);
      ok(sha256(cardBuf) === sha256(srcBuf), `${t.projectId} 目标卡 SHA 应等于派工卡`);
      ok(mapTuple(beforeReceipts[t.projectId]) !== mapTuple(afterReceipts[t.projectId]), `${t.projectId} 目标回执目录应新增目标卡`);
      ok(!Object.keys(afterReceipts[t.projectId]).some((k) => k.endsWith('落卡回执.md')), `${t.projectId} 不应写落卡回执`);
      const backupRoot = path.join(tempRoot, BACKUP_DEFAULT_REL);
      const foundBackup = fs.existsSync(backupRoot) && fs.readdirSync(backupRoot, { withFileTypes: true }).some((d) => d.isDirectory() && d.name.endsWith(`-${t.projectId}`) && fs.existsSync(path.join(backupRoot, d.name, 'manifest.json')));
      ok(foundBackup, `${t.projectId} 应生成备份 manifest`);
      if (foundBackup) {
        const dir = fs.readdirSync(backupRoot, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name.endsWith(`-${t.projectId}`)).map((d) => path.join(backupRoot, d.name)).sort().at(-1);
        const mf = readJson(path.join(dir, 'manifest.json'));
        ok(mf.stateSha256Before === beforeStates[t.projectId].sha256, `${t.projectId} 备份状态哈希应匹配 apply 前状态`);
      }
    }

    // 六科 6/6 成功后 check 应 APPLIED 6
    const afterCheck = runChild([`--root=${tempRoot}`, '--check']);
    ok(afterCheck.status === 0 && /已落卡 6/.test(afterCheck.stdout) && /待落卡 0/.test(afterCheck.stdout) && /冲突 0/.test(afterCheck.stdout), `六科 apply 后 check 应已落卡 6/冲突 0: exit=${afterCheck.status}`);

    // 幂等重跑 6/6：全部 exit 0 且文件树零变化
    const tempMapBeforeIdem = walkMap(tempRoot);
    for (const t of tempTargets) {
      const r = runChild([`--root=${tempRoot}`, '--apply', `--subject=${t.projectId}`]);
      ok(r.status === 0, `${t.projectId} 幂等重跑应 exit 0，实得 ${r.status}`);
      ok(r.stdout.includes(`ALREADY-APPLIED ${t.projectId}`), `${t.projectId} 幂等输出应含 ALREADY-APPLIED`);
    }
    const tempMapAfterIdem = walkMap(tempRoot);
    ok(mapHash(tempMapBeforeIdem) === mapHash(tempMapAfterIdem), '幂等重跑后临时树哈希应不变（无新备份/无改文件）');

    // 冲突1：目标卡异文 -> 不写、exit 1
    const p211 = tempTargets.find((t) => t.projectId === 'P-211');
    const p211StateBefore = stateSnapshot(tempRoot, tempPkg);
    const p211ReceiptsBefore = receiptDirSnapshot(tempRoot, tempPkg);
    const conflictCardBuf = Buffer.from('CONFLICT-CARD-SHOULD-NOT-BE-OVERWRITTEN\n', 'utf8');
    fs.writeFileSync(p211.targetAbs, conflictCardBuf);
    const mapBeforeCardConflict = walkMap(tempRoot);
    const cardConflict = runChild([`--root=${tempRoot}`, '--apply', '--subject=P-211']);
    const mapAfterCardConflict = walkMap(tempRoot);
    ok(cardConflict.status === 1, `目标卡异文冲突应 exit 1，实得 ${cardConflict.status}`);
    ok(/冲突/.test(cardConflict.stdout + cardConflict.stderr), '目标卡异文冲突应明确报错含“冲突”');
    ok(mapHash(mapBeforeCardConflict) === mapHash(mapAfterCardConflict), '目标卡冲突时不应写任何文件（含不新增备份）');

    // 冲突2：状态补丁块命中异常 -> 不写、exit 1（选 P-213，先恢复其原状态副本后破坏 updatedAt NEW 串）
    const p213State = path.join(tempRoot, '状态', 'P-213.json');
    const p213Text = fs.readFileSync(p213State, 'utf8');
    const mutated = p213Text.replace('"updatedAt": "2026-12-30"', '"updatedAt": "2026-12-31"');
    ok(mutated !== p213Text, '冲突2 夹具应能改写 P-213 updatedAt');
    fs.writeFileSync(p213State, mutated, 'utf8');
    const mapBeforeStateConflict = walkMap(tempRoot);
    const stateConflict = runChild([`--root=${tempRoot}`, '--apply', '--subject=P-213']);
    const mapAfterStateConflict = walkMap(tempRoot);
    ok(stateConflict.status === 1, `状态补丁冲突应 exit 1，实得 ${stateConflict.status}`);
    ok(/冲突/.test(stateConflict.stdout + stateConflict.stderr), '状态补丁冲突应明确报错含“冲突”');
    ok(mapHash(mapBeforeStateConflict) === mapHash(mapAfterStateConflict), '状态补丁冲突时不应写任何文件（含不新增备份）');

    // 清理临时目录
    fs.rmSync(tempRoot, { recursive: true, force: true });
    ok(!fs.existsSync(tempRoot), '临时目录应已清理');
    tempRoot = null;

    const afterReal = snapshotReal(realRoot, realDispatch);
    ok(JSON.stringify(beforeReal.states) === JSON.stringify(afterReal.states), '真实六科状态哈希前后应不变');
    ok(JSON.stringify(beforeReal.receipts) === JSON.stringify(afterReal.receipts), '真实六科回执目录哈希前后应不变');
    ok(JSON.stringify(beforeReal.dispatch) === JSON.stringify(afterReal.dispatch), '真实派工包树哈希前后应不变');
  } catch (e) {
    failures.push(String(e && e.stack ? e.stack : e));
  } finally {
    if (tempRoot && fs.existsSync(tempRoot)) {
      try { fs.rmSync(tempRoot, { recursive: true, force: true }); } catch {}
      if (fs.existsSync(tempRoot)) failures.push('临时目录清理失败');
    }
  }

  const realAfter = snapshotReal(realRoot, realDispatch);
  const pass = failures.length === 0;
  console.log(`land-six-subject: ${pass ? 'PASS' : 'FAIL'} 隔离自测（--self-test=1）`);
  console.log(` - 断言：${checks - failures.length}/${checks} 通过${failures.length ? `，失败 ${failures.length}` : ''}`);
  console.log(` - 六科逐一 apply：6/6；幂等重跑：6/6；目标卡冲突：exit 1 且不写；状态补丁冲突：exit 1 且不写；临时目录清理=${tempRoot === null}`);
  console.log(` - 真实状态哈希前后未变=${JSON.stringify(beforeReal.states) === JSON.stringify(realAfter.states)}｜真实回执目录哈希未变=${JSON.stringify(beforeReal.receipts) === JSON.stringify(realAfter.receipts)}｜派工包树哈希未变=${JSON.stringify(beforeReal.dispatch) === JSON.stringify(realAfter.dispatch)}`);
  if (failures.length) for (const f of failures) console.log(` - FAIL: ${f}`);
  process.exit(pass ? 0 : 1);
}

const argv = process.argv.slice(2);
let args;
try {
  args = parseArgs(argv);
} catch (e) {
  console.error(`land-six-subject: USAGE FAIL`);
  console.error(` - ${e.message}`);
  process.exit(1);
}
if (args.help) {
  console.log('用法：node land-six-subject.mjs [--check] | [--apply --subject=P-211] [--root=<dir>] [--backup-dir=<dir>] | [--self-test=1]');
  process.exit(0);
}
const root = args.root ? path.resolve(args.root) : DEFAULT_PROJECT_ROOT;
if (args.selfTest) {
  runSelfTest(argv);
} else if (args.apply) {
  applySubject(root, args.subject, args.backupDir ? path.resolve(args.backupDir) : null);
} else {
  printCheck(root);
}
