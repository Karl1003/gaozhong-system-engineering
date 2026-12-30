import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_SYSTEM = path.resolve(HERE, '..', '..', '..');
const DISPATCH_DIR = path.join(PROJECT_SYSTEM, '回执', 'P-200', 'subagents', '复核-P210六科首棒-20261230', 'six-subject-dispatch-20261230');
const TARGETS_PATH = path.join(DISPATCH_DIR, 'target-paths.json');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const shaFile = (p) => sha256(fs.readFileSync(p));
const norm = (p) => p.replace(/\\/g, '/');
const readText = (p) => fs.readFileSync(p, 'utf8');
const readJson = (p) => JSON.parse(readText(p));

function copyFileEnsuringDir(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function copyDirRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) copyDirRecursive(s, d);
    else if (e.isFile()) fs.copyFileSync(s, d);
  }
}

function fileHashOrNull(p) {
  return fs.existsSync(p) && fs.statSync(p).isFile() ? shaFile(p) : null;
}

function stateHash(root, targets) {
  const entries = [];
  for (const t of targets) {
    const sp = path.join(root, t.statePath);
    const rp = path.join(root, '回执', t.projectId, `${t.sectionId}-学习节运行卡落卡回执.md`);
    entries.push([t.projectId + ':state', fileHashOrNull(sp)]);
    entries.push([t.projectId + ':receipt', fileHashOrNull(rp)]);
  }
  return sha256(Buffer.from(entries.map(([k, v]) => `${k}=${v || ''}`).join('\n'), 'utf8'));
}

function checkCard(t, root) {
  const src = path.join(DISPATCH_DIR, t.cardSource);
  const dst = path.join(root, t.targetPath);
  if (!fs.existsSync(src)) return { ok: false, status: 'CONFIG_MISSING_SOURCE_CARD', errors: [`源卡不存在 ${t.cardSource}`] };
  if (!fs.existsSync(dst)) return { ok: false, status: 'PENDING_CARD', errors: ['目标运行卡未落盘'] };
  const srcText = readText(src);
  const dstText = readText(dst);
  const srcSha = sha256(Buffer.from(srcText, 'utf8'));
  const dstSha = sha256(Buffer.from(dstText, 'utf8'));
  if (srcText === dstText) return { ok: true, status: 'MATCH', srcSha, dstSha, appended: false, errors: [] };
  if (dstText.startsWith(srcText)) {
    const suffix = dstText.slice(srcText.length).replace(/^\r?\n/, '');
    if (suffix.startsWith('## 本棒补记')) {
      return { ok: true, status: 'MATCH_PLUS_APPENDIX', srcSha, dstSha, appended: true, errors: [] };
    }
  }
  return { ok: false, status: 'CONFLICT_CARD', srcSha, dstSha, appended: false, errors: ['目标运行卡与派工卡不同文且非允许的文末本棒补记'] };
}

function checkState(t, root) {
  const p = path.join(root, t.statePath);
  if (!fs.existsSync(p)) return { ok: false, status: 'PENDING_STATE', errors: ['状态文件不存在'] };
  let j;
  try { j = JSON.parse(readText(p)); } catch (e) { return { ok: false, status: 'INVALID_STATE_JSON', errors: [`状态 JSON 非法: ${e.message}`] }; }
  const errors = [];
  const warnings = [];
  if (j.projectId !== t.projectId) errors.push(`projectId=${j.projectId} != ${t.projectId}`);
  if (j.updatedAt !== '2026-12-30') errors.push(`updatedAt=${j.updatedAt} != 2026-12-30`);
  const cardName = `${t.sectionId}-学习节运行卡.md`;
  if (typeof j.nextAction !== 'string' || !j.nextAction.includes(cardName)) errors.push(`nextAction 未含 ${cardName}`);
  if (typeof j.nextAction !== 'string' || !j.nextAction.includes('P-210 验收')) errors.push('nextAction 未含 P-210 验收');
  const want = new Set(t.workItems);
  const byId = new Map((j.workItems || []).map((w) => [w.id, w]));
  for (const id of want) {
    const w = byId.get(id);
    if (!w) { errors.push(`缺 workItem ${id}`); continue; }
    if (w.status !== '进行中') errors.push(`${id}.status=${w.status} != 进行中`);
  }
  for (const [id, w] of byId) {
    if (want.has(id) && w.status === '已完成') errors.push(`${id} 不得标已完成`);
  }
  const applied = errors.length === 0;
  if (!applied && errors.length === 0) warnings.push('未发现错误');
  return { ok: applied, status: applied ? 'APPLIED' : 'STATE_MISMATCH', projectId: j.projectId, updatedAt: j.updatedAt, workItems: (j.workItems || []).filter(w => want.has(w.id)).map(w => ({ id: w.id, status: w.status })), errors, warnings };
}

function checkReceipt(t, root, card) {
  const p = path.join(root, '回执', t.projectId, `${t.sectionId}-学习节运行卡落卡回执.md`);
  if (!fs.existsSync(p)) return { ok: false, status: 'PENDING_RECEIPT', errors: ['落卡回执未落盘'] };
  const text = readText(p);
  const errors = [];
  if (text.trim().length < 300) errors.push('回执内容过短（<300 字符）');
  if (text.includes('（模板）')) errors.push('回执仍为模板标题');
  for (const marker of ['<填>', '<粘贴输出>', '<是/否>', '<逐项抄列>', '<按运行卡 gaps/evidence 抄列>']) {
    if (text.includes(marker)) errors.push(`回执仍含占位符 ${marker}`);
  }
  if (!text.includes(t.targetPath)) errors.push(`回执未含目标运行卡路径 ${t.targetPath}`);
  if (!text.includes('check-dispatch-pack.mjs')) errors.push('回执未含 check-dispatch-pack 验收命令');
  if (!text.includes('PASS') && !text.includes('已落盘同文')) errors.push('回执未含 PASS/已落盘同文 实跑证据');
  if (!text.includes('五项原则')) errors.push('回执未含五项原则自检');
  if (card.ok && card.dstSha && !text.toLowerCase().includes(card.dstSha.toLowerCase())) errors.push('回执未含目标运行卡 sha256');
  return { ok: errors.length === 0, status: errors.length === 0 ? 'RECEIPT_OK' : 'RECEIPT_INVALID', path: norm(path.relative(PROJECT_SYSTEM, p).split(path.sep).join('/')), errors, size: text.length };
}

function evaluate(root, targets) {
  const rows = [];
  for (const t of targets) {
    const card = checkCard(t, root);
    const state = checkState(t, root);
    const receipt = checkReceipt(t, root, card);
    let verdict;
    if (!card.ok && card.status.startsWith('CONFIG')) verdict = 'FAIL';
    else if (card.status === 'CONFLICT_CARD') verdict = 'CONFLICT';
    else if (card.status === 'PENDING_CARD' || state.status === 'PENDING_STATE') verdict = 'PENDING_LANDING';
    else if (!state.ok) verdict = 'STATE_MISMATCH';
    else if (receipt.status === 'PENDING_RECEIPT') verdict = 'PENDING_RECEIPT';
    else if (!receipt.ok) verdict = 'RECEIPT_INVALID';
    else verdict = 'ACCEPTED';
    rows.push({
      projectId: t.projectId, sectionId: t.sectionId, subjectName: t.subjectName,
      verdict,
      card: { status: card.status, ok: card.ok, appended: !!card.appended, srcSha: card.srcSha || null, dstSha: card.dstSha || null },
      state: { status: state.status, ok: state.ok, updatedAt: state.updatedAt || null, workItems: state.workItems || [] },
      receipt: { status: receipt.status, ok: receipt.ok, path: receipt.path || null, size: receipt.size || 0 },
      errors: [...card.errors, ...state.errors, ...receipt.errors],
    });
  }
  const accepted = rows.filter(r => r.verdict === 'ACCEPTED').length;
  const conflicts = rows.filter(r => r.verdict === 'CONFLICT' || r.verdict === 'STATE_MISMATCH' || r.verdict === 'FAIL').length;
  return { schema: 'p200/p210-six-subject-acceptance/v1', generatedAt: new Date().toISOString(), root: norm(root), summary: { accepted, pending: 6 - accepted, conflicts, total: 6 }, verdict: accepted === 6 ? 'ACCEPTED' : (conflicts > 0 ? 'BLOCKED' : 'PENDING'), rows };
}

function buildSimulatedState(realState, t) {
  const j = structuredClone(realState);
  j.updatedAt = '2026-12-30';
  const cardName = `${t.sectionId}-学习节运行卡.md`;
  j.nextAction = `模拟：首棒只读样板＋§4 运行卡已落（回执/${t.projectId}/${cardName}，v1.0），待 P-210 验收；其余不动。`;
  for (const w of j.workItems || []) {
    if (t.workItems.includes(w.id)) w.status = '进行中';
  }
  return j;
}

function makeReceipt(t, card, statePath) {
  return `# ${t.projectId} ${t.sectionId} 学习节运行卡落卡回执

- 项目：${t.projectId}（模拟自测）
- 节：${t.sectionId}（${t.subjectName}）
- 运行卡落盘：\`${t.targetPath}\`
- 状态文件：\`${t.statePath}\`
- 依据：P-210 派工包 six-subject-dispatch-20261230 与 回执/P-210/边界与接口冻结.md §4

## 一、落卡与状态改动

- 运行卡：从派工包逐字复制到目标路径，UTF-8 无 BOM，字段未增删。
- 同文比对：源卡与目标卡 sha256 相同（目标 sha256：${card.dstSha}）。
- 状态补丁：nextAction / updatedAt→2026-12-30 / ${t.workItems.join(' 与 ')} 均已应用，未标已完成。

## 二、验后回读

- 命令：\`node 回执\\P-200\\subagents\\复核-P210六科首棒-20261230\\six-subject-dispatch-20261230\\check-dispatch-pack.mjs --only=${t.sectionId}\`
- 实跑输出：PASS；目标「已落盘同文」；状态「已应用」。

## 三、待补与缺口

- 本模拟回执仅用于验收闸门自测，不代表真实科目窗口已落卡或已回执。

## 四、边界声明

- 只写 ${statePath} 与 回执/${t.projectId}/；未越界。

## 五、五项原则自检

| 原则 | 检查 | 结论 |
| --- | --- | --- |
| 实用性 | 运行卡可执行 | 是 |
| 体系化 | 符合冻结 §4 | 是 |
| 模块化 | 只影响本科 | 是 |
| 集成（一体化） | 落卡后交 P-210 验收 | 是 |
| 统一性 | 版本/口径一致 | 是 |
`;
}

function selfTest(targets) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'p200-p210-acceptance-'));
  const results = { schema: 'p200/p210-acceptance-self-test/v1', tempCleaned: false, cases: [], failures: [] };
  try {
    const base = path.join(temp, 'base');
    for (const t of targets) {
      const sp = path.join(PROJECT_SYSTEM, t.statePath);
      copyFileEnsuringDir(sp, path.join(base, t.statePath));
    }
    const baseRes = evaluate(base, targets);
    results.cases.push({ name: 'baseline-pending', verdict: baseRes.verdict, accepted: baseRes.summary.accepted });
    if (baseRes.verdict !== 'PENDING' || baseRes.summary.accepted !== 0) results.failures.push('baseline 应为 PENDING 0/6');

    const full = path.join(temp, 'full');
    for (const t of targets) {
      const realState = readJson(path.join(PROJECT_SYSTEM, t.statePath));
      const sim = buildSimulatedState(realState, t);
      fs.mkdirSync(path.dirname(path.join(full, t.statePath)), { recursive: true });
      fs.writeFileSync(path.join(full, t.statePath), JSON.stringify(sim, null, 2) + '\n');
      const srcCard = path.join(DISPATCH_DIR, t.cardSource);
      const dstCard = path.join(full, t.targetPath);
      copyFileEnsuringDir(srcCard, dstCard);
      const card = checkCard(t, full);
      const rp = path.join(full, '回执', t.projectId, `${t.sectionId}-学习节运行卡落卡回执.md`);
      fs.mkdirSync(path.dirname(rp), { recursive: true });
      fs.writeFileSync(rp, makeReceipt(t, card, t.statePath));
    }
    const fullRes = evaluate(full, targets);
    results.cases.push({ name: 'sim-full-6', verdict: fullRes.verdict, accepted: fullRes.summary.accepted, rows: fullRes.rows.map(r => ({ projectId: r.projectId, verdict: r.verdict })) });
    if (fullRes.verdict !== 'ACCEPTED' || fullRes.summary.accepted !== 6) results.failures.push('全量模拟应为 ACCEPTED 6/6: ' + JSON.stringify(fullRes.rows.filter(r => r.verdict !== 'ACCEPTED')));

    const missingReceipt = path.join(temp, 'missing-receipt');
    copyDirRecursive(full, missingReceipt);
    fs.rmSync(path.join(missingReceipt, '回执', targets[0].projectId, `${targets[0].sectionId}-学习节运行卡落卡回执.md`));
    const mrRes = evaluate(missingReceipt, targets);
    results.cases.push({ name: 'missing-one-receipt', verdict: mrRes.verdict, accepted: mrRes.summary.accepted, first: mrRes.rows[0].verdict });
    if (mrRes.verdict !== 'PENDING' || mrRes.summary.accepted !== 5 || mrRes.rows[0].verdict !== 'PENDING_RECEIPT') results.failures.push('缺一份回执应为 PENDING 5/6 且首科 PENDING_RECEIPT');

    const badCard = path.join(temp, 'bad-card');
    copyDirRecursive(full, badCard);
    fs.appendFileSync(path.join(badCard, targets[0].targetPath), '\n改动了原卡字段\n');
    const bcRes = evaluate(badCard, targets);
    results.cases.push({ name: 'card-conflict', verdict: bcRes.verdict, conflicts: bcRes.summary.conflicts, first: bcRes.rows[0].verdict });
    if (bcRes.verdict !== 'BLOCKED' || bcRes.rows[0].verdict !== 'CONFLICT') results.failures.push('改卡应为 BLOCKED/CONFLICT');

    const badState = path.join(temp, 'bad-state');
    copyDirRecursive(full, badState);
    const sp0 = path.join(badState, targets[0].statePath);
    const sj = readJson(sp0);
    sj.updatedAt = '2026-12-29';
    fs.writeFileSync(sp0, JSON.stringify(sj, null, 2) + '\n');
    const bsRes = evaluate(badState, targets);
    results.cases.push({ name: 'state-mismatch', verdict: bsRes.verdict, conflicts: bsRes.summary.conflicts, first: bsRes.rows[0].verdict });
    if (bsRes.verdict !== 'BLOCKED' || bsRes.rows[0].verdict !== 'STATE_MISMATCH') results.failures.push('错误状态应为 BLOCKED/STATE_MISMATCH');

    const placeholder = path.join(temp, 'placeholder');
    copyDirRecursive(full, placeholder);
    const rp0 = path.join(placeholder, '回执', targets[0].projectId, `${targets[0].sectionId}-学习节运行卡落卡回执.md`);
    fs.writeFileSync(rp0, readText(rp0).replace('已落盘同文', '<粘贴输出>'));
    const plRes = evaluate(placeholder, targets);
    results.cases.push({ name: 'receipt-placeholder', verdict: plRes.verdict, accepted: plRes.summary.accepted, first: plRes.rows[0].verdict });
    if (plRes.verdict !== 'PENDING' || plRes.rows[0].verdict !== 'RECEIPT_INVALID') results.failures.push('占位符回执应为 PENDING/RECEIPT_INVALID');

    results.pass = results.failures.length === 0;
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
    results.tempCleaned = !fs.existsSync(temp);
  }
  results.pass = results.pass && results.tempCleaned;
  return results;
}

function renderMd(res) {
  const lines = [];
  lines.push('# P-210 六科学习节运行卡落卡验收快照');
  lines.push('');
  lines.push(`- 生成时间：${res.generatedAt}`);
  lines.push(`- 验收结论：**${res.verdict}**（${res.summary.accepted}/6 accepted，${res.summary.pending} pending，${res.summary.conflicts} conflicts）`);
  lines.push('- 口径：每科必须同时满足 目标运行卡同文（或仅文末「本棒补记」）、状态 4 块已应用、本科落卡回执已填实且含目标卡 sha256 与验收证据；缺一不算 accepted。');
  lines.push('');
  lines.push('| 项目 | 节 | 学科 | 结论 | 卡 | 状态 | 回执 | 缺口/错误 |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const r of res.rows) {
    const errs = r.errors.length ? r.errors.join('；').replace(/\|/g, '\\|') : '—';
    lines.push(`| ${r.projectId} | ${r.sectionId} | ${r.subjectName} | **${r.verdict}** | ${r.card.status} | ${r.state.status} | ${r.receipt.status} | ${errs} |`);
  }
  lines.push('');
  lines.push('- 边界：只读快照，不修改 P-211—P-216 状态/回执；accepted 前不宣布六科首棒闭环。');
  return lines.join('\n') + '\n';
}

const args = process.argv.slice(2);
const selfTestMode = args.includes('--self-test=1') || args.includes('--self-test');
const rootArg = args.find(a => a.startsWith('--root='));
const outArg = args.find(a => a.startsWith('--out='));
const mdArg = args.find(a => a.startsWith('--md='));
const targets = readJson(TARGETS_PATH).targets;

if (selfTestMode) {
  const res = selfTest(targets);
  console.log(`check-p210-six-subject-acceptance self-test: ${res.pass ? 'PASS' : 'FAIL'}`);
  for (const c of res.cases) console.log(` - ${c.name}: ${JSON.stringify(c)}`);
  if (res.failures.length) for (const f of res.failures) console.log('FAIL ' + f);
  if (!res.pass) process.exit(1);
  process.exit(0);
}

const root = rootArg ? path.resolve(rootArg.slice('--root='.length)) : PROJECT_SYSTEM;
const beforeHash = stateHash(root, targets);
const res = evaluate(root, targets);
const afterHash = stateHash(root, targets);
res.stateTreeUnchanged = beforeHash === afterHash;
res.dispatchDir = norm(path.relative(root, DISPATCH_DIR).split(path.sep).join('/')) || '.';
const outPath = outArg ? path.resolve(outArg.slice('--out='.length)) : (root === PROJECT_SYSTEM ? path.join(HERE, 'live-acceptance.json') : null);
if (outPath) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(res, null, 2) + '\n');
}
if (mdArg) {
  const mdPath = path.resolve(mdArg.slice('--md='.length));
  fs.mkdirSync(path.dirname(mdPath), { recursive: true });
  fs.writeFileSync(mdPath, renderMd(res));
}
console.log(`check-p210-six-subject-acceptance: ${res.verdict} ${res.summary.accepted}/6`);
for (const r of res.rows) {
  console.log(` - ${r.projectId} ${r.sectionId} (${r.subjectName}): ${r.verdict} | card=${r.card.status} | state=${r.state.status} | receipt=${r.receipt.status}${r.errors.length ? ' | ' + r.errors.join('; ') : ''}`);
}
console.log(` - 只读哈希前后未变=${res.stateTreeUnchanged}`);
process.exit(res.verdict === 'ACCEPTED' ? 0 : 2);
