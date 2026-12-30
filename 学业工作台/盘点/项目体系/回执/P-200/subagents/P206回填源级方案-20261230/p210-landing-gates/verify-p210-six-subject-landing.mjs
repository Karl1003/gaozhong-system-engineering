import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_SYSTEM_REAL = path.resolve(HERE, '../../../../..');
const DISPATCH_DIR_REAL = path.join(PROJECT_SYSTEM_REAL, '回执', 'P-200', 'subagents', '复核-P210六科首棒-20261230', 'six-subject-dispatch-20261230');
const DRYRUN_RESULT_REAL = path.join(PROJECT_SYSTEM_REAL, '回执', 'P-200', 'subagents', '复核-P210六科首棒-20261230', 'six-subject-dispatch-dryrun-20261230', 'dryrun-result.json');
const SNAPSHOT_PATH = path.join(HERE, 'live-snapshot.json');
const IS_SELF_TEST = process.argv.includes('--self-test=1') || process.argv.includes('--self-test');

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const norm = (p) => p.replace(/\\/g, '/');
const readText = (p) => fs.readFileSync(p, 'utf8');
const readJson = (p) => JSON.parse(readText(p));

function walkFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(full, base, out);
    else if (e.isFile()) out.push({ abs: full, rel: norm(path.relative(base, full)) });
  }
  return out;
}

function fileMap(dir) {
  const map = new Map();
  for (const f of walkFiles(dir)) {
    const buf = fs.readFileSync(f.abs);
    map.set(f.rel, { size: buf.length, sha256: sha256(buf) });
  }
  return map;
}

function treeHash(map) {
  const text = [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, v]) => `${k}\0${v.size}\0${v.sha256}\n`)
    .join('');
  return sha256(Buffer.from(text, 'utf8'));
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

function copyDirIfExists(src, dest) {
  if (!fs.existsSync(src)) {
    fs.mkdirSync(dest, { recursive: true });
    return false;
  }
  copyDirRecursive(src, dest);
  return true;
}

function copyFileEnsuringDir(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, fs.readFileSync(src));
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

function snapshotReal(projectSystem, dispatchDir) {
  const targetsDoc = readJson(path.join(dispatchDir, 'target-paths.json'));
  const states = {};
  const receipts = {};
  for (const t of targetsDoc.targets) {
    const sp = path.join(projectSystem, t.statePath);
    if (!fs.existsSync(sp)) throw new Error(`状态文件缺失: ${t.statePath}`);
    const sb = fs.readFileSync(sp);
    states[t.projectId] = { path: norm(t.statePath), size: sb.length, sha256: sha256(sb) };
    const rd = path.join(projectSystem, '回执', t.projectId);
    const rm = fileMap(rd);
    receipts[t.projectId] = { path: `回执/${t.projectId}`, exists: fs.existsSync(rd), fileCount: rm.size, treeSha256: treeHash(rm) };
  }
  const stateCombined = sha256(Buffer.from(targetsDoc.targets.map((t) => `${t.projectId} ${states[t.projectId].sha256}\n`).join(''), 'utf8'));
  const receiptCombined = sha256(Buffer.from(targetsDoc.targets.map((t) => `${t.projectId} ${receipts[t.projectId].treeSha256}\n`).join(''), 'utf8'));
  const dispatchMap = fileMap(dispatchDir);
  return {
    states,
    receipts,
    stateCombinedSha256: stateCombined,
    receiptCombinedTreeSha256: receiptCombined,
    dispatchTreeSha256: treeHash(dispatchMap),
    dispatchFileCount: dispatchMap.size,
  };
}

function runPackCheck(dispatchDir) {
  const script = path.join(dispatchDir, 'check-dispatch-pack.mjs');
  try {
    const out = execFileSync(process.execPath, [script], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: 120000 });
    const firstLine = out.trim().split(/\r?\n/)[0] || '';
    const targetLine = out.split(/\r?\n/).find((l) => l.includes('目标路径表')) || '';
    const stateLine = out.split(/\r?\n/).find((l) => l.includes('状态补丁 6 科×4 块')) || '';
    const mt = targetLine.match(/尚未落盘\s*(\d+)\s*｜\s*已落盘同文\s*(\d+)\s*｜\s*冲突\s*(\d+)/);
    const ms = stateLine.match(/待应用\s*(\d+)\s*\/\s*已应用\s*(\d+)\s*\/\s*冲突\s*(\d+)/);
    return {
      exitCode: 0,
      pass6of6: /check-dispatch-pack: PASS 六科派工包 6\/6/.test(out),
      firstLine,
      targetLine,
      statePatchLine: stateLine,
      targetsPending: mt ? Number(mt[1]) : null,
      targetsLanded: mt ? Number(mt[2]) : null,
      targetsConflict: mt ? Number(mt[3]) : null,
      patchPending: ms ? Number(ms[1]) : null,
      patchApplied: ms ? Number(ms[2]) : null,
      patchConflict: ms ? Number(ms[3]) : null,
      stdout: out,
    };
  } catch (e) {
    return {
      exitCode: typeof e.status === 'number' ? e.status : -1,
      pass6of6: false,
      firstLine: '',
      targetLine: '',
      statePatchLine: '',
      targetsPending: null,
      targetsLanded: null,
      targetsConflict: null,
      patchPending: null,
      patchApplied: null,
      patchConflict: null,
      stdout: String(e.stdout || ''),
      stderr: String(e.stderr || ''),
      error: String(e.message || e),
    };
  }
}

function validateReceipt(receiptPath, target, cardName, cardSha) {
  const templatePath = `receipt-templates/${target.projectId}-${target.sectionId}-回执模板.md`;
  const receiptRel = `回执/${target.projectId}/${target.sectionId}-学习节运行卡落卡回执.md`;
  if (!fs.existsSync(receiptPath)) {
    return {
      path: receiptRel,
      templatePath,
      exists: false,
      ok: false,
      missing: [`落卡回执缺失: ${receiptRel}`],
      sha256: null,
    };
  }
  const buf = fs.readFileSync(receiptPath);
  const text = buf.toString('utf8');
  const missing = [];
  const required = [
    `- 项目：${target.projectId}`,
    `- 节：${target.sectionId}`,
    '学习节运行卡落卡回执',
    target.targetPath,
    target.statePath,
    '## 一、落卡与状态改动',
    '## 二、验后回读',
    '## 三、待补与缺口',
    '## 四、边界声明',
    '## 五、五项原则自检',
    'check-dispatch-pack',
    '状态补丁',
    'P-210',
    cardSha,
  ];
  for (const r of required) if (!text.includes(r)) missing.push(`缺必需内容「${r}」`);
  if (!text.includes('4 块') && !text.includes('4块')) missing.push('缺「4 块」状态补丁说明');
  const placeholderRe = /<(?:填|粘贴输出|逐项抄列|按运行卡[^>]*|是\/否|请[^>]*|待[^>]*)>/;
  if (placeholderRe.test(text)) missing.push('仍含未填模板占位符');
  if (!/共\s*4\s*块成功|4\s*块成功|4\s*块替换/.test(text)) missing.push('缺「4 块成功」表述');
  return {
    path: receiptRel,
    templatePath,
    exists: true,
    ok: missing.length === 0,
    missing,
    sha256: sha256(buf),
    size: buf.length,
  };
}

function evaluateSubject(projectSystem, dispatchDir, target, dryrunSubject) {
  const sec = target.sectionId;
  const proj = target.projectId;
  const cardName = `${sec}-学习节运行卡.md`;
  const conflicts = [];
  const pending = [];
  const cardSource = path.join(dispatchDir, 'cards', cardName);
  const sourceExists = fs.existsSync(cardSource);
  const sourceBuf = sourceExists ? fs.readFileSync(cardSource) : null;
  const sourceSha = sourceBuf ? sha256(sourceBuf) : null;
  if (!sourceExists) conflicts.push(`派工卡缺失: cards/${cardName}`);

  const targetAbs = path.join(projectSystem, target.targetPath);
  let card = {
    source: `cards/${cardName}`,
    sourceSha256: sourceSha,
    targetPath: target.targetPath,
    exists: fs.existsSync(targetAbs),
    sha256: null,
    sameAsSource: false,
    ok: false,
  };
  if (card.exists) {
    const buf = fs.readFileSync(targetAbs);
    card.sha256 = sha256(buf);
    card.size = buf.length;
    card.sameAsSource = sourceBuf ? buf.equals(sourceBuf) : false;
    if (!card.sameAsSource) conflicts.push(`目标运行卡与派工卡不一致: ${target.targetPath}`);
    card.ok = card.sameAsSource;
  } else {
    pending.push(`目标运行卡缺失: ${target.targetPath}`);
  }

  const stateAbs = path.join(projectSystem, target.statePath);
  const patchRel = target.statePatch;
  const patchAbs = path.join(dispatchDir, patchRel);
  const state = {
    path: target.statePath,
    exists: fs.existsSync(stateAbs),
    sha256: null,
    blocks: [],
    appliedCount: 0,
    pendingCount: 0,
    conflictCount: 0,
    stateFieldsOk: false,
    current: null,
    matchesDryrunAfter: false,
  };
  let stateText = null;
  let stateJson = null;
  if (!state.exists) {
    conflicts.push(`状态文件缺失: ${target.statePath}`);
  } else {
    const sb = fs.readFileSync(stateAbs);
    state.sha256 = sha256(sb);
    try {
      stateJson = JSON.parse(sb.toString('utf8').replace(/^\uFEFF/, ''));
      state.current = keyFields(stateJson);
    } catch (e) {
      conflicts.push(`状态文件 JSON 非法: ${target.statePath}: ${e.message}`);
    }
    stateText = sb.toString('utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  }

  if (!fs.existsSync(patchAbs)) {
    conflicts.push(`状态补丁缺失: ${patchRel}`);
  } else if (stateText !== null) {
    const blocks = parsePatchBlocks(readText(patchAbs));
    if (blocks.length !== 4) conflicts.push(`状态补丁应 4 块，实得 ${blocks.length}: ${patchRel}`);
    if (!blocks.every((b) => b.target === target.statePath && b.mode === 'replace')) conflicts.push(`状态补丁 target/mode 不符: ${patchRel}`);
    let simText = stateText;
    for (const b of blocks) {
      const occOld = countOccurrences(simText, b.old);
      const occNew = countOccurrences(simText, b.new);
      let applied = false;
      if (occOld === 1 && occNew === 0) {
        simText = simText.replace(b.old, () => b.new);
        applied = false;
      } else if (occOld === 0 && occNew === 1) {
        applied = true;
      } else {
        state.conflictCount += 1;
        conflicts.push(`状态补丁块 OLD/NEW 命中异常（old=${occOld}, new=${occNew}）: ${b.old.split(/\r?\n/)[0].slice(0, 60)}`);
        state.blocks.push({ role: 'unknown', applied: null, occOld, occNew });
        continue;
      }
      let role = 'unknown';
      if (b.old.includes('"nextAction"')) role = 'nextAction';
      else if (b.old.includes('"updatedAt"')) role = 'updatedAt';
      else if (b.old.includes(`"id": "${proj}-E01"`)) role = 'E01';
      else if (target.workItems[1] && b.old.includes(`"id": "${target.workItems[1]}"`)) role = 'gap';
      state.blocks.push({ role, applied, occOld, occNew });
      if (applied) state.appliedCount += 1;
      else state.pendingCount += 1;
    }
    state.pendingCount = state.blocks.filter((b) => b.applied === false).length;
    state.appliedCount = state.blocks.filter((b) => b.applied === true).length;
    let simJson = null;
    try {
      simJson = JSON.parse(simText);
    } catch (e) {
      conflicts.push(`模拟应用状态补丁后 JSON 非法: ${e.message}`);
    }
    if (simJson) {
      const e01 = (simJson.workItems || []).find((w) => w.id === `${proj}-E01`);
      const gap = (simJson.workItems || []).find((w) => w.id === target.workItems[1]);
      const fieldsOk =
        simJson.updatedAt === '2026-12-30' &&
        String(simJson.nextAction || '').includes(`回执/${proj}/${cardName}`) &&
        String(simJson.nextAction || '').includes('P-210 验收') &&
        e01 && e01.status === '进行中' &&
        gap && gap.status === '进行中';
      state.stateFieldsOk = !!fieldsOk;
      if (!fieldsOk) conflicts.push('模拟应用后关键字段不齐（updatedAt=2026-12-30 / nextAction 含回执路径与 P-210 验收 / E01 与缺口项=进行中）');
    }
    if (state.pendingCount === 4 && state.appliedCount === 0) {
      pending.push(`状态补丁待应用 4 块（0/4）: ${target.statePath}`);
    } else if (!(state.appliedCount === 4 && state.pendingCount === 0)) {
      conflicts.push(`状态补丁部分应用（已应用 ${state.appliedCount}/4）: ${target.statePath}`);
    } else if (state.appliedCount === 4 && stateJson) {
      state.current = keyFields(stateJson);
      if (dryrunSubject?.after) {
        state.matchesDryrunAfter = JSON.stringify(keyFields(stateJson)) === JSON.stringify(dryrunSubject.after);
      }
    }
  }

  const receiptAbs = path.join(projectSystem, '回执', proj, `${sec}-学习节运行卡落卡回执.md`);
  const receipt = validateReceipt(receiptAbs, target, cardName, sourceSha || '');
  if (!receipt.exists) {
    pending.push(`落卡回执缺失: ${receipt.path}`);
  } else if (!receipt.ok) {
    conflicts.push(`落卡回执内容不完整: ${receipt.path}: ${receipt.missing.join('；')}`);
  }

  let status = 'PENDING';
  if (conflicts.length > 0) status = 'CONFLICT';
  else if (card.ok && state.appliedCount === 4 && state.pendingCount === 0 && state.stateFieldsOk && receipt.ok) status = 'PASS';
  else if (pending.length === 0) pending.push('验收项未就绪');
  return {
    sectionId: sec,
    subjectCode: target.subjectCode,
    subjectName: target.subjectName,
    projectId: proj,
    targetPath: target.targetPath,
    statePath: target.statePath,
    receiptPath: receipt.path,
    status,
    card,
    state,
    receipt,
    pending,
    conflicts,
    evidenceGaps: [...pending, ...conflicts],
  };
}

function runAcceptance({ projectSystem, dispatchDir, dryrunResultPath, mode }) {
  const targetsDoc = readJson(path.join(dispatchDir, 'target-paths.json'));
  const targets = targetsDoc.targets || [];
  const globalConflicts = [];
  if (targets.length !== 6) globalConflicts.push(`target-paths.json 应 6 条，实得 ${targets.length}`);

  let dryrun = null;
  try {
    if (dryrunResultPath && fs.existsSync(dryrunResultPath)) dryrun = readJson(dryrunResultPath);
  } catch (e) {
    globalConflicts.push(`读取干跑基线失败: ${e.message}`);
  }
  const dryrunBySec = {};
  for (const s of dryrun?.subjects || []) dryrunBySec[s.sectionId] = s;

  const subjects = targets.map((t) => evaluateSubject(projectSystem, dispatchDir, t, dryrunBySec[t.sectionId]));
  const packCheck = runPackCheck(dispatchDir);

  if (packCheck.exitCode !== 0 || !packCheck.pass6of6) globalConflicts.push(`派工包 check-dispatch-pack 未 PASS 6/6（exit=${packCheck.exitCode}）`);
  if (packCheck.targetsConflict !== 0) globalConflicts.push(`派工包目标冲突计数=${packCheck.targetsConflict}`);
  if (packCheck.patchConflict !== 0) globalConflicts.push(`派工包状态补丁冲突计数=${packCheck.patchConflict}`);
  if (packCheck.targetsConflict === null || packCheck.targetsLanded === null || packCheck.targetsPending === null) globalConflicts.push('派工包目标路径行无法解析');
  if (packCheck.patchConflict === null || packCheck.patchApplied === null || packCheck.patchPending === null) globalConflicts.push('派工包状态补丁行无法解析');

  const cardOkCount = subjects.filter((s) => s.card.ok).length;
  const appliedCount = subjects.reduce((n, s) => n + s.state.appliedCount, 0);
  if (packCheck.targetsLanded !== null && cardOkCount !== packCheck.targetsLanded) globalConflicts.push(`逐科落卡同文计数 ${cardOkCount} 与派工包已落盘同文 ${packCheck.targetsLanded} 不一致`);
  if (packCheck.patchApplied !== null && appliedCount !== packCheck.patchApplied) globalConflicts.push(`逐科已应用补丁块 ${appliedCount} 与派工包已应用 ${packCheck.patchApplied} 不一致`);

  const passed = subjects.filter((s) => s.status === 'PASS').length;
  const pendingCount = subjects.filter((s) => s.status === 'PENDING').length;
  const conflictSubjects = subjects.filter((s) => s.status === 'CONFLICT').length;
  const allPass =
    subjects.length === 6 &&
    passed === 6 &&
    pendingCount === 0 &&
    conflictSubjects === 0 &&
    globalConflicts.length === 0 &&
    packCheck.exitCode === 0 &&
    packCheck.pass6of6 &&
    packCheck.targetsLanded === 6 &&
    packCheck.targetsPending === 0 &&
    packCheck.targetsConflict === 0 &&
    packCheck.patchPending === 0 &&
    packCheck.patchApplied === 24 &&
    packCheck.patchConflict === 0;

  let verdict;
  let exitCode;
  if (conflictSubjects > 0 || globalConflicts.length > 0) {
    verdict = 'FAIL';
    exitCode = 1;
  } else if (allPass) {
    verdict = 'PASS';
    exitCode = 0;
  } else {
    verdict = 'PENDING';
    exitCode = 2;
  }

  return {
    generatedAt: new Date().toISOString(),
    mode,
    projectSystem,
    dispatchDir,
    boundary: '只读真实状态/回执/派工包；只写本子目录（live-snapshot.json）或在 %TEMP% 隔离副本自测并清理；不改任何官方状态/回执/content/应用/冻结快照。',
    summary: {
      verdict,
      exitCode,
      passed,
      pending: pendingCount,
      conflictSubjects,
      total: subjects.length,
      globalConflicts: globalConflicts.length,
      failedChecks: globalConflicts,
    },
    packCheck: {
      exitCode: packCheck.exitCode,
      pass6of6: packCheck.pass6of6,
      firstLine: packCheck.firstLine,
      targetLine: packCheck.targetLine,
      statePatchLine: packCheck.statePatchLine,
      targetsPending: packCheck.targetsPending,
      targetsLanded: packCheck.targetsLanded,
      targetsConflict: packCheck.targetsConflict,
      patchPending: packCheck.patchPending,
      patchApplied: packCheck.patchApplied,
      patchConflict: packCheck.patchConflict,
      error: packCheck.error || null,
    },
    globalConflicts,
    subjects,
  };
}

function summaryLines(res) {
  const lines = [];
  const verdictLine =
    res.mode === 'live'
      ? `verify-p210-six-subject-landing: ${res.summary.verdict} ${res.summary.passed}/6`
      : `verify-p210-six-subject-landing: ${res.summary.verdict} ${res.summary.passed}/6（--self-test=1 隔离副本）`;
  lines.push(verdictLine);
  lines.push(` - 模式：${res.mode}｜派工包 check-dispatch-pack：exit=${res.packCheck.exitCode} PASS6/6=${res.packCheck.pass6of6}｜目标：尚未落盘 ${res.packCheck.targetsPending}｜已落盘同文 ${res.packCheck.targetsLanded}｜冲突 ${res.packCheck.targetsConflict}｜状态补丁：待应用 ${res.packCheck.patchPending} / 已应用 ${res.packCheck.patchApplied} / 冲突 ${res.packCheck.patchConflict}`);
  for (const s of res.subjects) {
    const bits = [];
    bits.push(s.card.ok ? '卡同文OK' : s.card.exists ? '卡异文' : '卡缺失');
    bits.push(`状态补丁 ${s.state.appliedCount}/4`);
    bits.push(s.receipt.exists ? (s.receipt.ok ? '回执OK' : '回执不完整') : '回执缺失');
    lines.push(` - ${s.sectionId} → ${s.projectId}（${s.subjectName}）：${s.status}｜${bits.join('｜')}${s.evidenceGaps.length ? `｜缺项：${s.evidenceGaps.join('；')}` : ''}`);
  }
  for (const e of res.globalConflicts) lines.push(` - GLOBAL CONFLICT: ${e}`);
  lines.push(` - 汇总：PASS ${res.summary.passed}｜PENDING ${res.summary.pending}｜CONFLICT ${res.summary.conflictSubjects}｜全局冲突 ${res.summary.globalConflicts}｜退出码 ${res.summary.exitCode}`);
  return lines;
}

function treesUnchanged(before, after) {
  return JSON.stringify(before.states) === JSON.stringify(after.states) &&
    JSON.stringify(before.receipts) === JSON.stringify(after.receipts) &&
    before.dispatchTreeSha256 === after.dispatchTreeSha256 &&
    before.dispatchFileCount === after.dispatchFileCount;
}

function runLive() {
  const before = snapshotReal(PROJECT_SYSTEM_REAL, DISPATCH_DIR_REAL);
  const res = runAcceptance({
    projectSystem: PROJECT_SYSTEM_REAL,
    dispatchDir: DISPATCH_DIR_REAL,
    dryrunResultPath: DRYRUN_RESULT_REAL,
    mode: 'live',
  });
  const after = snapshotReal(PROJECT_SYSTEM_REAL, DISPATCH_DIR_REAL);
  const unchanged = treesUnchanged(before, after);
  res.realFilesUnchanged = unchanged;
  res.realHashesBefore = before;
  res.realHashesAfter = after;
  res.liveSnapshotBoundary = '本快照仅记录当前真实只读事实；0/6 落卡时不得写成已落卡。';
  fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(res, null, 2) + '\n', 'utf8');
  for (const l of summaryLines(res)) console.log(l);
  console.log(` - 真实文件哈希：states/receipts/dispatch 前后未变=${unchanged}（live-snapshot.json 已刷新至本子目录，不写真实状态/回执/派工包）`);
  process.exit(res.summary.exitCode);
}

function prepareTempMirror(tempRoot) {
  const tempAppRoot = path.join(tempRoot, '学业工作台');
  const tempProj = path.join(tempAppRoot, '盘点', '项目体系');
  const tempDispatch = path.join(tempProj, '回执', 'P-200', 'subagents', '复核-P210六科首棒-20261230', 'six-subject-dispatch-20261230');
  const tempRunCards = path.join(tempProj, '回执', 'P-200', 'subagents', '复核-P210六科首棒-20261230', 'run-cards-draft');

  copyDirRecursive(path.join(PROJECT_SYSTEM_REAL, '状态'), path.join(tempProj, '状态'));
  copyDirRecursive(path.join(PROJECT_SYSTEM_REAL, '回执', 'P-200', 'subagents', '复核-P210六科首棒-20261230', 'six-subject-dispatch-20261230'), tempDispatch);
  copyDirRecursive(path.join(PROJECT_SYSTEM_REAL, '回执', 'P-200', 'subagents', '复核-P210六科首棒-20261230', 'run-cards-draft'), tempRunCards);
  copyDirRecursive(path.join(PROJECT_SYSTEM_REAL, '回执', 'P-210'), path.join(tempProj, '回执', 'P-210'));
  copyFileEnsuringDir(
    path.join(PROJECT_SYSTEM_REAL, '回执', 'P-205', 'unitId-targetId-map.v1.1.json'),
    path.join(tempProj, '回执', 'P-205', 'unitId-targetId-map.v1.1.json')
  );
  copyFileEnsuringDir(
    path.join(PROJECT_SYSTEM_REAL, '回执', 'P-209', '六科九面样板数据-v0.1.json'),
    path.join(tempProj, '回执', 'P-209', '六科九面样板数据-v0.1.json')
  );
  for (const p of ['P-211', 'P-212', 'P-213', 'P-214', 'P-215', 'P-216']) {
    copyDirIfExists(path.join(PROJECT_SYSTEM_REAL, '回执', p), path.join(tempProj, '回执', p));
  }
  const appFiles = ['data/map.js', 'data/resources.js', 'data/labs.js'];
  for (const rel of appFiles) {
    copyFileEnsuringDir(path.join(PROJECT_SYSTEM_REAL, '..', '..', '应用', rel), path.join(tempAppRoot, '应用', rel));
  }
  const contentFiles = [
    'learning/question-map.json',
    'learning/section-labs.json',
    'learning/node-card.json',
    'indexes/tool-index.json',
  ];
  for (const rel of contentFiles) {
    copyFileEnsuringDir(path.join(PROJECT_SYSTEM_REAL, '..', '..', 'content', rel), path.join(tempAppRoot, 'content', rel));
  }
  return { tempAppRoot, tempProj, tempDispatch, tempRunCards };
}

function applyPatchBlocks(statePath, target, dispatchDir, sec) {
  const patchAbs = path.join(dispatchDir, target.statePatch);
  const blocks = parsePatchBlocks(readText(patchAbs));
  assert.equal(blocks.length, 4, `${sec} 状态补丁应 4 块`);
  assert.ok(blocks.every((b) => b.target === target.statePath && b.mode === 'replace'), `${sec} 补丁 target/mode 不符`);
  const raw = fs.readFileSync(statePath, 'utf8');
  const bom = raw.startsWith('\uFEFF');
  const rawNoBom = bom ? raw.slice(1) : raw;
  const hasCRLF = rawNoBom.includes('\r\n');
  const eol = hasCRLF ? '\r\n' : '\n';
  let work = rawNoBom.replace(/\r\n/g, '\n');
  const beforeJson = JSON.parse(rawNoBom);
  const appliedRoles = [];
  for (const b of blocks) {
    const occOld = countOccurrences(work, b.old);
    assert.equal(occOld, 1, `${sec} OLD 应唯一命中，实得 ${occOld}`);
    work = work.replace(b.old, () => b.new);
    assert.equal(countOccurrences(work, b.old), 0, `${sec} 应用后 OLD 仍存在`);
    assert.ok(countOccurrences(work, b.new) >= 1, `${sec} 应用后 NEW 未命中`);
    let role = 'unknown';
    if (b.old.includes('"nextAction"')) role = 'nextAction';
    else if (b.old.includes('"updatedAt"')) role = 'updatedAt';
    else if (b.old.includes(`"id": "${target.projectId}-E01"`)) role = 'E01';
    else if (b.old.includes(`"id": "${target.workItems[1]}"`)) role = 'gap';
    assert.notEqual(role, 'unknown', `${sec} 未知补丁块`);
    appliedRoles.push(role);
  }
  assert.equal(new Set(appliedRoles).size, 4, `${sec} 四类块应各 1`);
  const outText = (bom ? '\uFEFF' : '') + work.replace(/\n/g, eol);
  fs.writeFileSync(statePath, outText, 'utf8');
  const afterJson = JSON.parse(fs.readFileSync(statePath, 'utf8').replace(/^\uFEFF/, ''));
  assert.equal(afterJson.updatedAt, '2026-12-30', `${sec} updatedAt 应 2026-12-30`);
  assert.equal(afterJson.workItems.find((w) => w.id === `${target.projectId}-E01`)?.status, '进行中', `${sec} E01 应进行中`);
  assert.equal(afterJson.workItems.find((w) => w.id === target.workItems[1])?.status, '进行中', `${sec} 缺口项应进行中`);
  const clone = JSON.parse(JSON.stringify(beforeJson));
  clone.nextAction = afterJson.nextAction;
  clone.updatedAt = afterJson.updatedAt;
  clone.workItems.find((w) => w.id === `${target.projectId}-E01`).status = '进行中';
  clone.workItems.find((w) => w.id === target.workItems[1]).status = '进行中';
  assert.equal(JSON.stringify(clone), JSON.stringify(afterJson), `${sec} 出现允许范围外状态字段变化`);
  return { before: keyFields(beforeJson), after: keyFields(afterJson) };
}

function buildFilledReceipt(template, target, cardSha, subjectOutputLine, checkStdout) {
  let txt = template;
  txt = txt.replace(/（源 sha256：<填>；目标 sha256：<填>）/g, `（源 sha256：${cardSha}；目标 sha256：${cardSha}）`);
  const snippet = [
    'check-dispatch-pack: PASS 六科派工包 6/6',
    subjectOutputLine,
  ].join('\n');
  txt = txt.replace(/<粘贴输出>/g, () => snippet);
  txt = txt.replace(/<逐项抄列>/g, '按运行卡「待补清单」原样保留');
  txt = txt.replace(/<按运行卡 gaps\/evidence 抄列>/g, '按运行卡 gaps/evidence 原样保留');
  txt = txt.replace(/需其他 owner 动作（如需）：<填>/g, '需其他 owner 动作（如需）：按运行卡待补清单与 owner 分工执行');
  txt = txt.replace(/<是\/否>/g, '是');
  return txt;
}

function runSelfTest() {
  const realBefore = snapshotReal(PROJECT_SYSTEM_REAL, DISPATCH_DIR_REAL);
  let tempRoot = null;
  const report = {
    generatedAt: new Date().toISOString(),
    mode: 'self-test',
    boundary: '只在 %TEMP% 隔离副本应用派工包卡/状态补丁/回执模板并运行同一验收逻辑；结束清理；真实状态/回执/派工包零写入。',
    steps: [],
    temp: null,
    realBefore,
    realAfter: null,
    initialPackCheck: null,
    tempPackCheckBeforeReceipts: null,
    tempAcceptance: null,
    tempCleaned: false,
    realFilesUnchanged: false,
    verdict: 'FAIL',
    errors: [],
  };
  try {
    tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'p200-landing-selftest-'));
    const mirror = prepareTempMirror(tempRoot);
    report.steps.push('已用自定义递归 copyDir 建立隔离镜像（状态/回执 P-210..216/P-205/P-209/派工包/run-cards-draft/应用与content依赖）');
    const targetsDoc = readJson(path.join(mirror.tempDispatch, 'target-paths.json'));
    const targets = targetsDoc.targets;
    assert.equal(targets.length, 6, 'target-paths.json 应 6 条');
    report.temp = { root: tempRoot, projectSystem: mirror.tempProj, dispatchDir: mirror.tempDispatch };

    // 隔离副本内应用 6 张派工卡 + 6 组状态补丁
    for (const t of targets) {
      const cardName = `${t.sectionId}-学习节运行卡.md`;
      const src = path.join(mirror.tempDispatch, 'cards', cardName);
      const dst = path.join(mirror.tempProj, t.targetPath);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.writeFileSync(dst, fs.readFileSync(src));
      assert.equal(sha256(fs.readFileSync(dst)), sha256(fs.readFileSync(src)), `${t.sectionId} 隔离落卡 SHA 不一致`);
      applyPatchBlocks(path.join(mirror.tempProj, t.statePath), t, mirror.tempDispatch, t.sectionId);
    }
    report.steps.push('隔离副本已落 6 卡、应用 24 块状态补丁');

    // 先跑隔离副本的派工包检查（回执模板尚未写），拿到落卡后 6/6 同文/24 已应用的输出
    const tempPack = runPackCheck(mirror.tempDispatch);
    report.tempPackCheckBeforeReceipts = {
      exitCode: tempPack.exitCode,
      pass6of6: tempPack.pass6of6,
      firstLine: tempPack.firstLine,
      targetLine: tempPack.targetLine,
      statePatchLine: tempPack.statePatchLine,
      targetsPending: tempPack.targetsPending,
      targetsLanded: tempPack.targetsLanded,
      targetsConflict: tempPack.targetsConflict,
      patchPending: tempPack.patchPending,
      patchApplied: tempPack.patchApplied,
      patchConflict: tempPack.patchConflict,
    };
    assert.equal(tempPack.exitCode, 0, `隔离副本 check-dispatch-pack 应 exit 0，实际 ${tempPack.exitCode}`);
    assert.equal(tempPack.pass6of6, true, '隔离副本 check-dispatch-pack 应 PASS 6/6');
    assert.equal(tempPack.targetsLanded, 6, `隔离副本已落盘同文应 6，实际 ${tempPack.targetsLanded}`);
    assert.equal(tempPack.targetsPending, 0, `隔离副本尚未落盘应 0，实际 ${tempPack.targetsPending}`);
    assert.equal(tempPack.targetsConflict, 0, `隔离副本目标冲突应 0，实际 ${tempPack.targetsConflict}`);
    assert.equal(tempPack.patchPending, 0, `隔离副本状态补丁待应用应 0，实际 ${tempPack.patchPending}`);
    assert.equal(tempPack.patchApplied, 24, `隔离副本状态补丁已应用应 24，实际 ${tempPack.patchApplied}`);
    assert.equal(tempPack.patchConflict, 0, `隔离副本状态补丁冲突应 0，实际 ${tempPack.patchConflict}`);

    // 用回执模板填实到隔离副本目标回执路径（不改派工包原卡）
    const packLines = tempPack.stdout.split(/\r?\n/);
    for (const t of targets) {
      const cardName = `${t.sectionId}-学习节运行卡.md`;
      const cardSha = sha256(fs.readFileSync(path.join(mirror.tempDispatch, 'cards', cardName)));
      const templatePath = path.join(mirror.tempDispatch, 'receipt-templates', `${t.projectId}-${t.sectionId}-回执模板.md`);
      assert.ok(fs.existsSync(templatePath), `${t.sectionId} 缺回执模板`);
      const subjectLine = packLines.find((l) => l.includes(` - ${t.sectionId} → ${t.projectId}`)) || ` - ${t.sectionId} → ${t.projectId}：目标 已落盘同文｜状态补丁 已应用`;
      const filled = buildFilledReceipt(readText(templatePath), t, cardSha, subjectLine, tempPack.stdout);
      const receiptDst = path.join(mirror.tempProj, '回执', t.projectId, `${t.sectionId}-学习节运行卡落卡回执.md`);
      fs.mkdirSync(path.dirname(receiptDst), { recursive: true });
      fs.writeFileSync(receiptDst, filled, 'utf8');
      assert.ok(!/<(?:填|粘贴输出|逐项抄列|按运行卡[^>]*|是\/否)>/.test(filled), `${t.sectionId} 回执模板占位符未填尽`);
    }
    report.steps.push('隔离副本已按回执模板填实 6 份落卡回执（不写真实回执目录）');

    // 在隔离副本运行同一套验收逻辑
    const acc = runAcceptance({
      projectSystem: mirror.tempProj,
      dispatchDir: mirror.tempDispatch,
      dryrunResultPath: DRYRUN_RESULT_REAL,
      mode: 'self-test',
    });
    report.tempAcceptance = acc;
    assert.equal(acc.summary.verdict, 'PASS', `隔离副本验收应 PASS，实际 ${acc.summary.verdict}: ${acc.summary.failedChecks.concat(acc.subjects.flatMap((s) => s.conflicts)).join('; ')}`);
    assert.equal(acc.summary.exitCode, 0, '隔离副本验收 exitCode 应 0');
    assert.equal(acc.summary.passed, 6, '隔离副本验收应 PASS 6/6');
    assert.equal(acc.summary.pending, 0, '隔离副本验收应 PENDING 0');
    assert.equal(acc.summary.conflictSubjects, 0, '隔离副本验收应冲突 0');
    assert.equal(acc.packCheck.targetsLanded, 6, '隔离副本验收派工包应已落盘同文 6');
    assert.equal(acc.packCheck.targetsPending, 0, '隔离副本验收派工包应待落盘 0');
    assert.equal(acc.packCheck.targetsConflict, 0, '隔离副本验收派工包应冲突 0');
    assert.equal(acc.packCheck.patchPending, 0, '隔离副本验收派工包应待应用 0');
    assert.equal(acc.packCheck.patchApplied, 24, '隔离副本验收派工包应已应用 24');
    assert.equal(acc.packCheck.patchConflict, 0, '隔离副本验收派工包应冲突 0');
    assert.ok(acc.subjects.every((s) => s.state.matchesDryrunAfter), '隔离副本状态应与干跑后目标状态一致');
    report.steps.push('隔离副本验收 PASS 6/6，且 6 科状态与干跑后目标状态一致');

    // 清理临时目录
    fs.rmSync(tempRoot, { recursive: true, force: true });
    report.tempCleaned = !fs.existsSync(tempRoot);
    assert.equal(report.tempCleaned, true, '临时目录应已清理');
    tempRoot = null;
  } catch (e) {
    report.errors.push(String(e && e.stack ? e.stack : e));
  } finally {
    if (tempRoot && fs.existsSync(tempRoot)) {
      try {
        fs.rmSync(tempRoot, { recursive: true, force: true });
      } catch {}
      report.tempCleaned = !fs.existsSync(tempRoot);
    }
  }

  const realAfter = snapshotReal(PROJECT_SYSTEM_REAL, DISPATCH_DIR_REAL);
  report.realAfter = realAfter;
  report.realFilesUnchanged = treesUnchanged(realBefore, realAfter);
  report.realComparisons = {
    statesUnchanged: JSON.stringify(realBefore.states) === JSON.stringify(realAfter.states),
    receiptDirsUnchanged: JSON.stringify(realBefore.receipts) === JSON.stringify(realAfter.receipts),
    dispatchUnchanged: realBefore.dispatchTreeSha256 === realAfter.dispatchTreeSha256 && realBefore.dispatchFileCount === realAfter.dispatchFileCount,
    stateCombinedBefore: realBefore.stateCombinedSha256,
    stateCombinedAfter: realAfter.stateCombinedSha256,
    receiptCombinedBefore: realBefore.receiptCombinedTreeSha256,
    receiptCombinedAfter: realAfter.receiptCombinedTreeSha256,
    dispatchTreeBefore: realBefore.dispatchTreeSha256,
    dispatchTreeAfter: realAfter.dispatchTreeSha256,
  };

  if (report.errors.length === 0 && report.tempAcceptance?.summary.verdict === 'PASS' && report.tempCleaned && report.realFilesUnchanged) {
    report.verdict = 'PASS';
  } else {
    if (!report.realFilesUnchanged) report.errors.push('真实状态/回执/派工包树哈希发生变化');
    if (!report.tempCleaned) report.errors.push('临时目录未清理');
    report.verdict = 'FAIL';
  }

  const lines = [];
  lines.push(`verify-p210-six-subject-landing: ${report.verdict === 'PASS' ? 'PASS 6/6' : 'FAIL'}（--self-test=1 隔离副本）`);
  if (report.tempPackCheckBeforeReceipts) {
    const p = report.tempPackCheckBeforeReceipts;
    lines.push(` - 隔离副本落卡后 check-dispatch-pack：exit=${p.exitCode} PASS6/6=${p.pass6of6}｜目标：尚未落盘 ${p.targetsPending}｜已落盘同文 ${p.targetsLanded}｜冲突 ${p.targetsConflict}｜状态补丁：待应用 ${p.patchPending} / 已应用 ${p.patchApplied} / 冲突 ${p.patchConflict}`);
  }
  if (report.tempAcceptance) {
    const a = report.tempAcceptance;
    lines.push(` - 同一套验收逻辑（隔离副本）：${a.summary.verdict} ${a.summary.passed}/6｜PENDING ${a.summary.pending}｜CONFLICT ${a.summary.conflictSubjects}｜全局冲突 ${a.summary.globalConflicts}`);
    for (const s of a.subjects) {
      lines.push(`   · ${s.sectionId} → ${s.projectId}（${s.subjectName}）：${s.status}｜卡同文=${s.card.sameAsSource}｜补丁 ${s.state.appliedCount}/4｜回执OK=${s.receipt.ok}｜与干跑后一致=${s.state.matchesDryrunAfter}`);
    }
    for (const l of summaryLines(a)) lines.push(`   [temp] ${l}`);
  }
  lines.push(` - 临时目录清理=${report.tempCleaned}｜真实状态/回执/派工包前后哈希未变=${report.realFilesUnchanged}（states=${report.realComparisons.statesUnchanged} receipts=${report.realComparisons.receiptDirsUnchanged} dispatch=${report.realComparisons.dispatchUnchanged}）`);
  if (report.errors.length) for (const e of report.errors) lines.push(` - ERROR: ${e}`);
  lines.push(` - 汇总：退出码 ${report.verdict === 'PASS' ? 0 : 1}`);
  for (const l of lines) console.log(l);
  process.exit(report.verdict === 'PASS' ? 0 : 1);
}

if (IS_SELF_TEST) {
  runSelfTest();
} else {
  runLive();
}
