import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_SYSTEM = 'E:\\高中系统工程\\学业工作台\\盘点\\项目体系';
const REVIEW_DIR = path.join(PROJECT_SYSTEM, '回执', 'P-200', 'subagents', '复核-P210六科首棒-20261230');
const DISPATCH_DIR = path.join(REVIEW_DIR, 'six-subject-dispatch-20261230');
const RESULT_PATH = path.join(HERE, 'dryrun-result.json');
const KEEP_TEMP = process.argv.includes('--keep-temp');

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const norm = (p) => p.replace(/\\/g, '/');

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
  const text = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k}\0${v.size}\0${v.sha256}\n`).join('');
  return sha256(Buffer.from(text, 'utf8'));
}
function snapshotReal(targets) {
  const states = {};
  const receipts = {};
  for (const t of targets) {
    const sp = path.join(PROJECT_SYSTEM, t.statePath);
    const sb = fs.readFileSync(sp);
    states[t.projectId] = { path: norm(t.statePath), size: sb.length, sha256: sha256(sb) };
    const rd = path.join(PROJECT_SYSTEM, '回执', t.projectId);
    const rm = fileMap(rd);
    receipts[t.projectId] = { path: `回执/${t.projectId}`, exists: fs.existsSync(rd), fileCount: rm.size, treeSha256: treeHash(rm) };
  }
  const stateCombined = sha256(Buffer.from(targets.map((t) => `${t.projectId} ${states[t.projectId].sha256}\n`).join(''), 'utf8'));
  const receiptCombined = sha256(Buffer.from(targets.map((t) => `${t.projectId} ${receipts[t.projectId].treeSha256}\n`).join(''), 'utf8'));
  const dispatchMap = fileMap(DISPATCH_DIR);
  return {
    states,
    receipts,
    stateCombinedSha256: stateCombined,
    receiptCombinedTreeSha256: receiptCombined,
    dispatchTreeSha256: treeHash(dispatchMap),
    dispatchFileCount: dispatchMap.size,
  };
}

function runPackCheck() {
  try {
    const out = execFileSync(process.execPath, [path.join(DISPATCH_DIR, 'check-dispatch-pack.mjs')], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    const lines = out.trim().split(/\r?\n/);
    return {
      exitCode: 0,
      pass6of6: /check-dispatch-pack: PASS 六科派工包 6\/6/.test(out),
      targetLine: lines.find((l) => l.includes('目标路径表')) || '',
      notLanded6: /尚未落盘 6/.test(out),
      statePatchLine: lines.find((l) => l.includes('状态补丁 6 科×4 块')) || '',
      firstLine: lines[0] || '',
      stdout: out,
    };
  } catch (e) {
    return { exitCode: typeof e.status === 'number' ? e.status : -1, pass6of6: false, notLanded6: false, stdout: String(e.stdout || ''), stderr: String(e.stderr || ''), error: String(e.message || e) };
  }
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
  if (!fs.existsSync(src)) return false;
  copyDirRecursive(src, dest);
  return true;
}

const result = {
  generatedAt: new Date().toISOString(),
  mode: 'isolated-temp-dryrun',
  inputs: {
    projectSystem: PROJECT_SYSTEM,
    dispatchDir: DISPATCH_DIR,
    dispatchFileCount: null,
    dispatchTreeSha256Before: null,
    inputFiles: {
      dispatch: 'DISPATCH.md',
      cards: 'cards/*.md ×6',
      statePatches: 'state-patches/P-21x-state-patch.md ×6',
      targetPaths: 'target-paths.json',
    },
  },
  boundary: '只写本子目录；不写真实 状态/P-211—P-216、回执/P-211—P-216、P-210、content、应用；干跑在 %TEMP% 隔离副本进行并清理。',
  prePackCheck: null,
  postPackCheck: null,
  realBefore: null,
  realAfter: null,
  tempWorkspace: null,
  tempFileDiff: null,
  subjects: [],
  errors: [],
  checks: [],
  verdict: 'FAIL',
};

let tempRoot = null;
try {
  const targetsDoc = JSON.parse(fs.readFileSync(path.join(DISPATCH_DIR, 'target-paths.json'), 'utf8'));
  const targets = targetsDoc.targets;
  assert.equal(targets.length, 6, 'target-paths.json 应 6 条');

  const realBefore = snapshotReal(targets);
  result.realBefore = realBefore;
  result.inputs.dispatchFileCount = realBefore.dispatchFileCount;
  result.inputs.dispatchTreeSha256Before = realBefore.dispatchTreeSha256;

  result.prePackCheck = runPackCheck();
  assert.equal(result.prePackCheck.exitCode, 0, '干跑前 check-dispatch-pack 应 exit 0');
  assert.equal(result.prePackCheck.pass6of6, true, '干跑前 check-dispatch-pack 应 PASS 6/6');
  assert.equal(result.prePackCheck.notLanded6, true, '干跑前正式落盘应为 0/6（尚未落盘 6）');

  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'p200-six-subject-dryrun-'));
  const tempWorkspace = path.join(tempRoot, '项目体系');
  fs.mkdirSync(path.join(tempWorkspace, '状态'), { recursive: true });
  fs.mkdirSync(path.join(tempWorkspace, '回执'), { recursive: true });

  // 复制真实 state 与目标回执目录到 %TEMP% 隔离副本
  for (const t of targets) {
    const srcState = path.join(PROJECT_SYSTEM, t.statePath);
    const dstState = path.join(tempWorkspace, t.statePath);
    fs.mkdirSync(path.dirname(dstState), { recursive: true });
    fs.copyFileSync(srcState, dstState);
    copyDirIfExists(path.join(PROJECT_SYSTEM, '回执', t.projectId), path.join(tempWorkspace, '回执', t.projectId));
  }
  const tempBeforeMap = fileMap(tempWorkspace);

  for (const t of targets) {
    const sec = t.sectionId;
    const proj = t.projectId;
    const cardName = `${sec}-学习节运行卡.md`;
    assert.equal(t.targetPath, `回执/${proj}/${cardName}`);
    assert.equal(t.statePath, `状态/${proj}.json`);
    const [e01Id, gapId] = t.workItems;
    assert.equal(e01Id, `${proj}-E01`);
    assert.ok(/^(P-21[1-6])-E0[45]$/.test(gapId), '缺口项 id 形态');
    const patchFile = path.join(DISPATCH_DIR, t.statePatch);
    const blocks = parsePatchBlocks(fs.readFileSync(patchFile, 'utf8'));
    assert.equal(blocks.length, 4, `${sec} 状态补丁应 4 块`);
    assert.ok(blocks.every((b) => b.target === `状态/${proj}.json` && b.mode === 'replace'), `${sec} 补丁 target/mode 不符`);

    const tempStatePath = path.join(tempWorkspace, t.statePath);
    const rawText = fs.readFileSync(tempStatePath, 'utf8');
    const bom = rawText.startsWith('\uFEFF');
    const rawNoBom = bom ? rawText.slice(1) : rawText;
    const hasCRLF = rawNoBom.includes('\r\n');
    const eol = hasCRLF ? '\r\n' : '\n';
    const beforeJson = JSON.parse(rawNoBom);
    let work = rawNoBom.replace(/\r\n/g, '\n');
    const patchLog = [];
    for (const b of blocks) {
      const oldCount = countOccurrences(work, b.old);
      assert.equal(oldCount, 1, `${sec} OLD 应唯一命中，实得 ${oldCount}: ${b.old.split('\n')[0].slice(0, 70)}`);
      work = work.replace(b.old, () => b.new);
      const newCount = countOccurrences(work, b.new);
      const oldAfter = countOccurrences(work, b.old);
      assert.ok(newCount >= 1, `${sec} 应用后 NEW 未命中`);
      assert.equal(oldAfter, 0, `${sec} 应用后 OLD 仍存在`);
      let role = 'unknown';
      if (b.old.includes('"nextAction"')) role = 'nextAction';
      else if (b.old.includes('"updatedAt"')) role = 'updatedAt';
      else if (b.old.includes(`"id": "${e01Id}"`)) role = 'E01';
      else if (b.old.includes(`"id": "${gapId}"`)) role = 'gap';
      assert.notEqual(role, 'unknown', `${sec} 未知补丁块`);
      patchLog.push({ role, target: b.target, mode: b.mode, oldMatchedOnce: oldCount === 1, applied: true, newPresentAfter: newCount >= 1, oldGoneAfter: oldAfter === 0 });
    }
    assert.equal(new Set(patchLog.map((p) => p.role)).size, 4, `${sec} 四类块应各 1`);
    const outText = (bom ? '\uFEFF' : '') + work.replace(/\n/g, eol);
    fs.writeFileSync(tempStatePath, outText, 'utf8');
    const afterRaw = fs.readFileSync(tempStatePath, 'utf8');
    const afterNoBom = afterRaw.startsWith('\uFEFF') ? afterRaw.slice(1) : afterRaw;
    const afterJson = JSON.parse(afterNoBom);
    assert.equal(afterJson.updatedAt, '2026-12-30', `${sec} updatedAt 应为 2026-12-30`);
    const wiE01 = (afterJson.workItems || []).find((w) => w.id === e01Id);
    const wiGap = (afterJson.workItems || []).find((w) => w.id === gapId);
    assert.equal(wiE01?.status, '进行中', `${sec} ${e01Id} 应进行中`);
    assert.equal(wiGap?.status, '进行中', `${sec} ${gapId} 应进行中`);
    assert.ok(String(afterJson.nextAction || '').includes(`回执/${proj}/${cardName}`), `${sec} nextAction 应指向回执/${proj}/${cardName}`);
    assert.ok(String(afterJson.nextAction || '').includes('P-210 验收'), `${sec} nextAction 应含 P-210 验收`);

    // 只允许 nextAction / updatedAt / E01 / 缺口项状态 四处改动
    const clone = JSON.parse(JSON.stringify(beforeJson));
    clone.nextAction = afterJson.nextAction;
    clone.updatedAt = afterJson.updatedAt;
    clone.workItems.find((w) => w.id === e01Id).status = afterJson.workItems.find((w) => w.id === e01Id).status;
    clone.workItems.find((w) => w.id === gapId).status = afterJson.workItems.find((w) => w.id === gapId).status;
    assert.equal(JSON.stringify(clone), JSON.stringify(afterJson), `${sec} 出现允许范围外的状态字段变化`);

    // 落卡到隔离副本的目标路径，并核对 SHA-256 与派工卡一致
    const cardSrc = path.join(DISPATCH_DIR, 'cards', cardName);
    const cardSrcBuf = fs.readFileSync(cardSrc);
    const cardSrcSha = sha256(cardSrcBuf);
    const tempTargetAbs = path.join(tempWorkspace, t.targetPath);
    assert.equal(norm(path.relative(tempWorkspace, tempTargetAbs)), norm(t.targetPath));
    assert.equal(fs.existsSync(tempTargetAbs), false, `${sec} 临时目标应尚未存在`);
    fs.mkdirSync(path.dirname(tempTargetAbs), { recursive: true });
    fs.writeFileSync(tempTargetAbs, cardSrcBuf);
    const cardTempSha = sha256(fs.readFileSync(tempTargetAbs));
    assert.equal(cardTempSha, cardSrcSha, `${sec} 临时落卡与派工卡 SHA-256 不一致`);

    result.subjects.push({
      sectionId: sec,
      subjectCode: t.subjectCode,
      subjectName: t.subjectName,
      projectId: proj,
      status: 'PASS',
      sourceState: t.statePath,
      before: keyFields(beforeJson),
      after: keyFields(afterJson),
      patches: patchLog,
      appliedCount: patchLog.filter((p) => p.applied).length,
      card: {
        source: `cards/${cardName}`,
        tempTarget: `回执/${proj}/${cardName}`,
        size: cardSrcBuf.length,
        sha256: cardTempSha,
        shaMatchesDispatchCard: cardTempSha === cardSrcSha,
      },
      tempTargetExistedBefore: false,
      stateLineEndingPreserved: { detected: hasCRLF ? 'CRLF' : 'LF', output: eol === '\r\n' ? 'CRLF' : 'LF' },
      onlyAllowedStateChanges: true,
      realUnchanged: null,
    });
  }

  // 隔离副本中除 6 个 state 改变 + 6 张新卡外，不允许其他文件变化
  const tempAfterMap = fileMap(tempWorkspace);
  const added = [...tempAfterMap.keys()].filter((k) => !tempBeforeMap.has(k)).sort();
  const removed = [...tempBeforeMap.keys()].filter((k) => !tempAfterMap.has(k)).sort();
  const changed = [...tempBeforeMap.keys()].filter((k) => tempAfterMap.has(k) && tempAfterMap.get(k).sha256 !== tempBeforeMap.get(k).sha256).sort();
  const expectedAdded = targets.map((t) => norm(t.targetPath)).sort();
  const expectedChanged = targets.map((t) => norm(t.statePath)).sort();
  result.tempWorkspace = {
    rootCreated: true,
    fileCountBefore: tempBeforeMap.size,
    fileCountAfter: tempAfterMap.size,
    added,
    removed,
    changed,
    expectedAdded,
    expectedChanged,
    onlyExpectedChanges: JSON.stringify(added) === JSON.stringify(expectedAdded) && removed.length === 0 && JSON.stringify(changed) === JSON.stringify(expectedChanged),
  };
  assert.equal(result.tempWorkspace.onlyExpectedChanges, true, '隔离副本出现额外文件变化');

  result.checks.push({ id: 'six_subjects_passed', expected: 6, actual: result.subjects.filter((s) => s.status === 'PASS').length, ok: result.subjects.length === 6 && result.subjects.every((s) => s.status === 'PASS') });
  result.checks.push({ id: 'all_24_patch_blocks_applied', expected: 24, actual: result.subjects.reduce((s, x) => s + x.appliedCount, 0), ok: result.subjects.length === 6 && result.subjects.every((s) => s.appliedCount === 4) });
  result.checks.push({ id: 'temp_only_expected_changes', expected: true, actual: result.tempWorkspace.onlyExpectedChanges, ok: result.tempWorkspace.onlyExpectedChanges === true });
} catch (e) {
  result.errors.push(String(e && e.stack ? e.stack : e));
} finally {
  if (tempRoot) {
    if (!KEEP_TEMP) fs.rmSync(tempRoot, { recursive: true, force: true });
    result.tempRoot = tempRoot;
    result.tempCleaned = !fs.existsSync(tempRoot);
  } else {
    result.tempCleaned = true;
  }
}

// 干跑后再次执行现有派工包检查并比较真实文件快照（即使中途失败也执行）
try {
  const targetsDoc = JSON.parse(fs.readFileSync(path.join(DISPATCH_DIR, 'target-paths.json'), 'utf8'));
  const targets = targetsDoc.targets;
  result.postPackCheck = runPackCheck();
  result.checks.push({ id: 'post_pack_check_exit0', expected: 0, actual: result.postPackCheck.exitCode, ok: result.postPackCheck.exitCode === 0 });
  result.checks.push({ id: 'post_pack_check_pass6of6', expected: true, actual: result.postPackCheck.pass6of6, ok: result.postPackCheck.pass6of6 === true });
  result.checks.push({ id: 'post_pack_check_still_not_landed_6', expected: true, actual: result.postPackCheck.notLanded6, ok: result.postPackCheck.notLanded6 === true });
  const realAfter = snapshotReal(targets);
  result.realAfter = realAfter;
  const realStatesUnchanged = JSON.stringify(result.realBefore?.states) === JSON.stringify(realAfter.states);
  const realReceiptsUnchanged = JSON.stringify(result.realBefore?.receipts) === JSON.stringify(realAfter.receipts);
  const dispatchUnchanged = result.realBefore?.dispatchTreeSha256 === realAfter.dispatchTreeSha256;
  result.realFilesUnchanged = {
    states: realStatesUnchanged,
    receiptDirs: realReceiptsUnchanged,
    dispatchInputDir: dispatchUnchanged,
    stateCombinedBefore: result.realBefore?.stateCombinedSha256,
    stateCombinedAfter: realAfter.stateCombinedSha256,
    receiptCombinedBefore: result.realBefore?.receiptCombinedTreeSha256,
    receiptCombinedAfter: realAfter.receiptCombinedTreeSha256,
    dispatchTreeBefore: result.realBefore?.dispatchTreeSha256,
    dispatchTreeAfter: realAfter.dispatchTreeSha256,
    allUnchanged: realStatesUnchanged && realReceiptsUnchanged && dispatchUnchanged,
  };
  result.checks.push({ id: 'real_states_unchanged', expected: true, actual: realStatesUnchanged, ok: realStatesUnchanged });
  result.checks.push({ id: 'real_receipt_dirs_unchanged', expected: true, actual: realReceiptsUnchanged, ok: realReceiptsUnchanged });
  result.checks.push({ id: 'dispatch_input_dir_unchanged', expected: true, actual: dispatchUnchanged, ok: dispatchUnchanged });
  for (const s of result.subjects) {
    const t = targets.find((x) => x.projectId === s.projectId);
    s.realUnchanged = !!(realStatesUnchanged && realReceiptsUnchanged && result.realBefore?.states?.[t.projectId]?.sha256 === realAfter.states?.[t.projectId]?.sha256 && result.realBefore?.receipts?.[t.projectId]?.treeSha256 === realAfter.receipts?.[t.projectId]?.treeSha256);
    result.checks.push({ id: `real_unchanged_${s.projectId}`, expected: true, actual: s.realUnchanged, ok: s.realUnchanged === true });
  }
  result.checks.push({ id: 'temp_cleaned', expected: true, actual: result.tempCleaned === true, ok: result.tempCleaned === true });
} catch (e) {
  result.errors.push('后置校验失败: ' + String(e && e.stack ? e.stack : e));
}

const failedChecks = result.checks.filter((c) => !c.ok);
result.verdict = result.errors.length === 0 && failedChecks.length === 0 ? 'PASS' : 'FAIL';
result.summary = {
  verdict: result.verdict,
  subjectsPassed: result.subjects.filter((s) => s.status === 'PASS').length,
  subjectsTotal: 6,
  patchBlocksApplied: result.subjects.reduce((n, s) => n + s.appliedCount, 0),
  prePackCheck: result.prePackCheck ? { exitCode: result.prePackCheck.exitCode, pass6of6: result.prePackCheck.pass6of6, notLanded6: result.prePackCheck.notLanded6, firstLine: result.prePackCheck.firstLine } : null,
  postPackCheck: result.postPackCheck ? { exitCode: result.postPackCheck.exitCode, pass6of6: result.postPackCheck.pass6of6, notLanded6: result.postPackCheck.notLanded6, firstLine: result.postPackCheck.firstLine } : null,
  realFilesUnchanged: result.realFilesUnchanged?.allUnchanged === true,
  tempCleaned: result.tempCleaned === true,
  errors: result.errors.length,
  failedChecks: failedChecks.map((c) => c.id),
};
fs.writeFileSync(RESULT_PATH, JSON.stringify(result, null, 2) + '\n', 'utf8');

console.log(`dryrun-apply-six-subject-dispatch: ${result.verdict} 六科 ${result.summary.subjectsPassed}/6`);
console.log(` - 状态补丁 4 块/科 ×6 = ${result.summary.patchBlocksApplied}/24 全部 applied=true；JSON 合法；updatedAt=2026-12-30；E01/缺口项=进行中；仅允许字段变化`);
console.log(` - 临时落卡 6/6 SHA-256 与派工卡一致；隔离副本仅 6 state 改 + 6 卡增，无额外变化；临时目录已清理=${result.tempCleaned}`);
console.log(` - 干跑前 check-dispatch-pack: exit=${result.summary.prePackCheck?.exitCode} PASS6/6=${result.summary.prePackCheck?.pass6of6} 尚未落盘6=${result.summary.prePackCheck?.notLanded6}`);
console.log(` - 干跑后 check-dispatch-pack: exit=${result.summary.postPackCheck?.exitCode} PASS6/6=${result.summary.postPackCheck?.pass6of6} 尚未落盘6=${result.summary.postPackCheck?.notLanded6}`);
console.log(` - 真实文件零变化 states=${result.realFilesUnchanged?.states} receipts=${result.realFilesUnchanged?.receiptDirs} dispatch=${result.realFilesUnchanged?.dispatchInputDir} = ${result.summary.realFilesUnchanged}`);
for (const s of result.subjects) console.log(` - ${s.sectionId} → ${s.projectId}（${s.subjectName}）: ${s.status}｜补丁 ${s.appliedCount}/4｜卡 sha256 ${s.card.sha256.slice(0, 12)}…｜realUnchanged=${s.realUnchanged}`);
if (result.errors.length) for (const e of result.errors) console.log(' - ERROR ' + e);
if (failedChecks.length) for (const c of failedChecks) console.log(' - FAILED CHECK ' + c.id + ' expected=' + JSON.stringify(c.expected) + ' actual=' + JSON.stringify(c.actual));
process.exit(result.verdict === 'PASS' ? 0 : 1);