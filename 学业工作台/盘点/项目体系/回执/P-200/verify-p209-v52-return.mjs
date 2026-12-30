import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const ws = path.resolve(root, '../..');
const defaultReturn = 'E:\\高中系统工程\\项目空间\\00-总装\\外援任务\\20261230-第二批\\KimiK3.1Pro-P209-v5.2\\回件';
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const i = a.indexOf('=');
  return i > 0 ? [a.slice(2, i), a.slice(i + 1)] : [a.slice(2), true];
}));
const returnDir = args.return || defaultReturn;
const outFile = args.out || '';
const formalDir = path.join(root, '回执/P-209/prototype/v2-split');
const baselineFile = path.join(root, '回执/P-200/20261230-P209-v2-split-只读哈希基线.json');
const baseline = JSON.parse(fs.readFileSync(baselineFile, 'utf8'));

function walk(dir, base = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), rel));
    else out.push(rel);
  }
  return out.sort();
}
function hashDir(dir) {
  const files = walk(dir);
  const h = crypto.createHash('sha256');
  let bytes = 0;
  let newest = 0;
  const rows = [];
  for (const rel of files) {
    const abs = path.join(dir, rel);
    const b = fs.readFileSync(abs);
    const sha256 = crypto.createHash('sha256').update(b).digest('hex');
    bytes += b.length;
    newest = Math.max(newest, fs.statSync(abs).mtimeMs);
    rows.push({ path: rel, size: b.length, sha256 });
    h.update(`${rel}\0${sha256}\n`);
  }
  return { files: files.length, bytes, aggregate: h.digest('hex'), newest: new Date(newest).toISOString(), rows };
}
function findFiles(dir, name, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) findFiles(abs, name, out);
    else if (e.name.toLowerCase() === name.toLowerCase()) out.push(abs);
  }
  return out;
}
function runNode(cwd, script) {
  const r = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8', timeout: 300000, maxBuffer: 64 * 1024 * 1024 });
  return { script, exit: r.status, stdout: r.stdout || '', stderr: r.stderr || '', error: r.error ? String(r.error) : null };
}
function brief(r) {
  const text = `${r.stdout}${r.stderr}`.trim();
  const lines = text.split(/\r?\n/).filter(Boolean);
  let checks = null;
  const cm = text.match(/^checks\s+(\{.*\})\s*$/m);
  if (cm) { try { checks = JSON.parse(cm[1]); } catch {} }
  return { script: r.script, exit: r.exit, error: r.error, tail: lines.slice(-14), bytes: (text.match(/bytes=(\d+)/) || [])[1] || null, sha256: (text.match(/sha256=([0-9a-f]{64})/) || [])[1] || null, checks, checksFalse: checks ? Object.entries(checks).filter(([, v]) => v !== true).map(([k]) => k) : null };
}

const formalBefore = hashDir(formalDir);
const isoPkg = path.join(returnDir, '工作区', 'P209-原型与校验包');
const isoV2 = path.join(isoPkg, '工作台', '盘点', '项目体系', '回执', 'P-209', 'prototype', 'v2-split');
const zipHits = findFiles(returnDir, 'P209-v5.2-拆分工程.zip');
const deliveryHits = findFiles(returnDir, '交付说明.md');
const qrHits = findFiles(returnDir, 'quality-review-v52.json');
const report = {
  schema: 'shouzhong/p200/p209-v52-isolated-acceptance/v0.1',
  generatedAt: new Date().toISOString(),
  returnDir,
  formalBefore: { files: formalBefore.files, bytes: formalBefore.bytes, aggregate: formalBefore.aggregate, newest: formalBefore.newest, matchesBaseline: formalBefore.aggregate === baseline.aggregateSha256 },
  delivery: { zip: zipHits.length, deliveryNote: deliveryHits.length, qualityReviewV52: qrHits.length },
  returnV2: null,
  diffVsFormal: null,
  runs: {},
  verdict: 'BLOCK',
  reasons: []
};

const isoSrc = path.join(isoPkg, '工作台', '盘点', '项目体系', '回执', 'P-209', 'prototype', 'v2-split');
if (fs.existsSync(isoSrc)) {
  report.returnV2 = hashDir(isoSrc);
  const base = new Map(baseline.rows.map((r) => [r.path, r.sha256]));
  const cur = new Map(report.returnV2.rows.map((r) => [r.path, r.sha256]));
  const changed = [];
  for (const [p, h] of cur) if (base.has(p) && base.get(p) !== h) changed.push(p);
  const added = [...cur.keys()].filter((p) => !base.has(p));
  const removed = [...base.keys()].filter((p) => !cur.has(p));
  report.diffVsFormal = { changed, added, removed };
} else {
  report.reasons.push(`缺回件 v2-split 目录: ${isoSrc}`);
}

if (!report.formalBefore.matchesBaseline) report.reasons.push('正式 v2-split 哈希偏离基线，验收前即失败');
if (!zipHits.length) report.reasons.push('缺 P209-v5.2-拆分工程.zip');
if (!deliveryHits.length) report.reasons.push('缺 交付说明.md');
if (!qrHits.length) report.reasons.push('缺 quality-review-v52.json（回件内）');

if (fs.existsSync(isoSrc)) {
  const iso = path.join(os.tmpdir(), `p209-v52-accept-${crypto.randomUUID()}`);
  const dstPkg = path.join(iso, 'pkg');
  let kept = false;
  try {
    fs.mkdirSync(iso, { recursive: true });
    const cp = spawnSync('robocopy', [isoPkg, dstPkg, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP'], { encoding: 'utf8', timeout: 120000 });
    if (cp.status === null || cp.status > 7) throw new Error(`robocopy 隔离复制失败 exit=${cp.status} ${cp.stdout || ''} ${cp.stderr || ''}`.slice(0, 300));
    const runDir = path.join(dstPkg, '工作台', '盘点', '项目体系', '回执', 'P-209', 'prototype', 'v2-split');
    const b1 = runNode(runDir, 'build-preview-v2.mjs');
    const reportPath = path.join(runDir, 'report.json');
    let rep = null;
    try { rep = JSON.parse(fs.readFileSync(reportPath, 'utf8')); } catch {}
    const c1 = runNode(runDir, 'check-preview-v2.mjs');
    report.runs.bundled = {
      build: brief(b1),
      report: rep ? { version: rep.version, schema: rep.schema, review: rep.review || null, boardPanoramaKeys: Object.keys(rep.boardPanorama || {}), filterMemoryKeys: Object.keys(rep.filterMemory || {}), qualityReview: rep.qualityReview?.summary || rep.qualitySummary || null } : null,
      check: brief(c1)
    };

    const dstKnowledge = path.join(dstPkg, '工作台', 'content', 'knowledge');
    for (const sub of ['boards', 'exam-structured']) {
      const to = path.join(dstKnowledge, sub);
      const from = path.join(ws, 'content', 'knowledge', sub);
      if (fs.existsSync(to)) fs.rmSync(to, { recursive: true, force: true });
      fs.mkdirSync(dstKnowledge, { recursive: true });
      const cp2 = spawnSync('robocopy', [from, to, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP'], { encoding: 'utf8', timeout: 120000 });
      if (cp2.status === null || cp2.status > 7) throw new Error(`robocopy content 叠加失败 exit=${cp2.status} ${cp2.stdout || ''} ${cp2.stderr || ''}`.slice(0, 300));
    }
    const b2 = runNode(runDir, 'build-preview-v2.mjs');
    let rep2 = null;
    try { rep2 = JSON.parse(fs.readFileSync(reportPath, 'utf8')); } catch {}
    const c2 = runNode(runDir, 'check-preview-v2.mjs');
    const qrPath = path.join(runDir, 'quality-review-v52.json');
    let qr = null;
    try { qr = JSON.parse(fs.readFileSync(qrPath, 'utf8')); } catch {}
    const skillDir = path.join(runDir, 'skill', 'p209-split-maintain');
    let skillFiles = [];
    if (fs.existsSync(skillDir)) {
      for (const rel of walk(skillDir)) {
        const body = fs.readFileSync(path.join(skillDir, rel), 'utf8');
        skillFiles.push({ path: rel, mentionsV52: /v5\.2|5\.2/.test(body) });
      }
    }
    report.runs.currentContent = {
      build: brief(b2),
      report: rep2 ? { version: rep2.version, schema: rep2.schema, review: rep2.review || null, boardPanoramaKeys: Object.keys(rep2.boardPanorama || {}), filterMemoryKeys: Object.keys(rep2.filterMemory || {}), qualityReview: rep2.qualityReview?.summary || rep2.qualitySummary || null } : null,
      check: brief(c2)
    };
    report.generatedQrV52 = fs.existsSync(qrPath);
    report.qualityReviewV52 = qr ? { schema: qr.schema, summary: qr.summary || null, twelfthBatch: Array.isArray(qr.twelfthBatch) ? qr.twelfthBatch.length : null, scopeStillSays244: /244/.test(String(qr.scope || '')), v48StillExists: fs.existsSync(path.join(runDir, 'quality-review-v48.json')) } : null;
    report.skillSync = { fileCount: skillFiles.length, mentionV52Count: skillFiles.filter((f) => f.mentionsV52).length, files: skillFiles };
    report.featureEvidence = rep2 ? {
      A_futureClickable: rep2.review?.futureClickable === true,
      A_futureModeRule: typeof rep2.review?.futureModeRule === 'string' && rep2.review.futureModeRule.length > 0,
      B_keyboard: Boolean(rep2.boardPanorama?.keyboard),
      B_focusReturn: Boolean(rep2.boardPanorama?.focusReturn),
      C_includeViewOption: rep2.filterMemory?.backup && typeof rep2.filterMemory.backup === 'object' ? rep2.filterMemory.backup.includeViewOption === true : false,
      C_noViewBehavior: rep2.filterMemory?.backup && typeof rep2.filterMemory.backup === 'object' ? typeof rep2.filterMemory.backup.noViewBehavior === 'string' && rep2.filterMemory.backup.noViewBehavior.length > 0 : false,
      D_factChecked264: qr?.summary?.factChecked === 264,
      D_structuralOnly561: qr?.summary?.structuralOnly === 561,
      D_defects0: qr?.summary?.defects === 0,
      D_twelfthBatch20: Array.isArray(qr?.twelfthBatch) && qr.twelfthBatch.length === 20,
      D_summaryTwelfth20: qr?.summary?.twelfthBatch === 20,
      D_schemaV12: /\/v12$/.test(String(qr?.schema || ''))
    } : null;

    if (b1.exit !== 0) report.reasons.push('隔离回件自带快照 build 失败');
    if (c1.exit !== 0) report.reasons.push('隔离回件自带快照 check 失败');
    if (b2.exit !== 0) report.reasons.push('叠加当前正式 content 后 build 失败');
    if (c2.exit !== 0) report.reasons.push('叠加当前正式 content 后 check 失败');
    if (!rep2 || rep2.version !== 'v5.2') report.reasons.push(`版本不是 v5.2（实得 ${rep2?.version ?? 'null'}）`);
    if (!rep2 || !/v5\.2/.test(String(rep2.schema || ''))) report.reasons.push(`report.schema 未标 v5.2（实得 ${rep2?.schema ?? 'null'}）`);
    for (const [k, br] of [['bundled', report.runs.bundled.build], ['currentContent', report.runs.currentContent.build]]) {
      if (!br.checks) { report.reasons.push(`${k} build 输出缺 checks 对象`); continue; }
      if (br.checksFalse.length) report.reasons.push(`${k} build checks 未全 true：${br.checksFalse.join(',')}`);
    }
    if (!report.generatedQrV52) report.reasons.push('隔离 build 后仍未生成 quality-review-v52.json');
    const fe = report.featureEvidence || {};
    for (const k of ['A_futureClickable', 'A_futureModeRule', 'B_keyboard', 'B_focusReturn', 'C_includeViewOption', 'C_noViewBehavior', 'D_factChecked264', 'D_structuralOnly561', 'D_defects0', 'D_twelfthBatch20', 'D_summaryTwelfth20', 'D_schemaV12']) {
      if (rep2 && fe[k] !== true) report.reasons.push(`A/B/C/D 证据未达：${k}=false`);
    }
    if (report.qualityReviewV52 && !report.qualityReviewV52.v48StillExists) report.reasons.push('quality-review-v48.json 未保留');
    if (!report.skillSync.fileCount) report.reasons.push('缺 skill/p209-split-maintain（回件内）');
    else if (!report.skillSync.mentionV52Count) report.reasons.push('skill/p209-split-maintain 未见 v5.2 同步痕迹');
    for (const [k, r] of [['bundled', c1], ['currentContent', c2]]) {
      const out = `${r.stdout}${r.stderr}`;
      if (/SKIP/.test(out)) report.reasons.push(`${k} check 输出出现 SKIP（要求全 PASS 无 SKIP）`);
      const failLines = out.split(/\r?\n/).filter((l) => /^\s*(?:-\s|FAIL\b|✗|×)/i.test(l) || /check-preview-v2:\s*FAIL/i.test(l));
      if (failLines.length) report.reasons.push(`${k} check 输出出现 FAIL 示例`);
    }
    if (c1.exit === 0 && !/v52|5\.2/i.test(`${c1.stdout}${c1.stderr}`)) report.reasons.push('check 输出未见 v5.2 新增检查迹象');
  } catch (e) {
    report.reasons.push(`隔离复跑异常: ${e.message}`);
    kept = fs.existsSync(iso);
  } finally {
    if (!kept) fs.rmSync(iso, { recursive: true, force: true });
  }
}

const formalAfter = hashDir(formalDir);
report.formalAfter = { files: formalAfter.files, bytes: formalAfter.bytes, aggregate: formalAfter.aggregate };
if (formalAfter.aggregate !== formalBefore.aggregate) report.reasons.push('验收后正式 v2-split 哈希变化（本窗不得发生）');
if (!report.reasons.length) report.verdict = 'PASS';

if (outFile) fs.writeFileSync(outFile, JSON.stringify(report, null, 2) + '\n');
console.log(`p209-v52-isolated-acceptance: ${report.verdict}`);
for (const r of report.reasons) console.log(` - ${r}`);
console.log(`formal v2-split=${formalAfter.aggregate} (${formalAfter.files} files, baseline=${report.formalBefore.matchesBaseline})`);
if (report.returnV2) console.log(`return v2-split=${report.returnV2.aggregate} files=${report.returnV2.files} bytes=${report.returnV2.bytes} newest=${report.returnV2.newest}`);
if (report.diffVsFormal) console.log(`diff: changed=${report.diffVsFormal.changed.length} added=${report.diffVsFormal.added.length} removed=${report.diffVsFormal.removed.length}`);
console.log(`delivery: zip=${report.delivery.zip} note=${report.delivery.deliveryNote} qrV52=${report.delivery.qualityReviewV52}`);
if (report.runs.bundled) {
  console.log(`bundled: build=${report.runs.bundled.build.exit} check=${report.runs.bundled.check.exit} version=${report.runs.bundled.report?.version ?? 'null'} bytes=${report.runs.bundled.build.bytes ?? 'null'}`);
  console.log('bundled check tail: ' + report.runs.bundled.check.tail.slice(-3).join(' | ').slice(0, 600));
}
if (report.runs.currentContent) {
  console.log(`currentContent: build=${report.runs.currentContent.build.exit} check=${report.runs.currentContent.check.exit} version=${report.runs.currentContent.report?.version ?? 'null'} bytes=${report.runs.currentContent.build.bytes ?? 'null'}`);
  console.log('current check tail: ' + report.runs.currentContent.check.tail.slice(-5).join(' | ').slice(0, 800));
}
if (report.featureEvidence) console.log('features: ' + Object.entries(report.featureEvidence).map(([k, v]) => `${k}=${v}`).join(' '));
if (report.qualityReviewV52) console.log(`qrV52: schema=${report.qualityReviewV52.schema} factChecked=${report.qualityReviewV52.summary?.factChecked} structuralOnly=${report.qualityReviewV52.summary?.structuralOnly} defects=${report.qualityReviewV52.summary?.defects} twelfthBatch=${report.qualityReviewV52.twelfthBatch} v48=${report.qualityReviewV52.v48StillExists}`);
console.log(`skillSync: files=${report.skillSync?.fileCount ?? 0} mentionV52=${report.skillSync?.mentionV52Count ?? 0}`);
process.exit(report.verdict === 'PASS' ? 0 : 1);