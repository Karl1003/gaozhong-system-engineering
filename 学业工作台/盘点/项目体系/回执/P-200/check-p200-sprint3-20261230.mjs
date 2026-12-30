import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const rel = (p) => path.join(root, p);
const errors = [];
const lines = [];
const log = (s) => lines.push(s);
const readJson = (p) => JSON.parse(fs.readFileSync(rel(p), 'utf8'));
const shaFile = (p) => crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex');
const must = (p) => { if (!fs.existsSync(rel(p))) errors.push(`缺文件 ${p}`); };
const run = (script, args = [], timeout = 300000) => {
  const r = spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024 });
  const out = `${r.stdout || ''}${r.stderr || ''}`.trim();
  const tail = out.split(/\r?\n/).filter(Boolean).slice(-1)[0] || '';
  return { status: r.status, out, tail };
};
const truthy = (v) => v === true || v === 'true';

const files = [
  '回执/P-200/20261230-16点52冲刺-行程记录.md',
  '回执/P-200/20261230-16点52冲刺收口回执.md',
  '回执/P-200/20261230-16点52冲刺验收实跑输出.txt',
  '回执/P-200/isolate-apply-p210-five-subject-patch.mjs',
  '回执/P-200/sync-p210-owner-request-snapshot.mjs',
  '回执/P-200/20261230-P210五科今日链补丁-隔离采用实跑.json',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/p210-today-five-subject-patch.md',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/p210-today-five-subject-patch.json',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/check-p210-today-five-subject-patch.mjs',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/HANDOFF.md',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-dryrun-20261230/DRY-RUN.md',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-dryrun-20261230/dryrun-result.json',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-dryrun-20261230/dryrun-apply-six-subject-dispatch.mjs',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-dryrun-20261230/HANDOFF.md',
  '回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-external-gap-owner-requests/p210-external-gap-owner-requests.md',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-external-gap-owner-requests/p210-external-gap-owner-requests.json',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-external-gap-owner-requests/check-p210-external-gap-owner-requests.mjs',
  '状态/P-200.json',
  '状态/P-210.json'
];
files.forEach(must);

const pinned = {
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/p210-today-five-subject-patch.json': '4b6ed1c5939a86b9f18befcf701b4cae806b0ad45834d05d781d47eaef87f0fc',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/p210-today-five-subject-patch.md': 'e4bb9bdd1d099701518bfa8669533d38467bf01e493b9fab0954aa3dd5329d5f',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/check-p210-today-five-subject-patch.mjs': 'cc80022eeff37034c34d8ec09b9390f9c6303b7b1e34a29a99666bb1b4d4b4fa'
};
for (const [p, expected] of Object.entries(pinned)) {
  if (fs.existsSync(rel(p)) && shaFile(p) !== expected) errors.push(`固定哈希失配 ${p}`);
}

const proposal = fs.existsSync(rel('回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md'))
  ? fs.readFileSync(rel('回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md'), 'utf8')
  : '';
for (const marker of ['## 8. 外部 17 格按 owner 催办单', '## 9. 16:52 冲刺追加', 'PASS 341/341', 'PASS 六科 6/6', 'owner 采用']) {
  if (!proposal.includes(marker)) errors.push(`正式缺口清单缺少标记 ${marker}`);
}

const p200 = fs.existsSync(rel('状态/P-200.json')) ? readJson('状态/P-200.json') : {};
if (p200.lastReceipt !== '回执/P-200/20261230-16点52冲刺收口回执.md') errors.push(`P-200 lastReceipt 未指向 16:52 冲刺收口回执（${p200.lastReceipt}）`);
if (!String(p200.nextAction || '').startsWith('【16:52 冲刺已收口')) errors.push('P-200 nextAction 未以 16:52 冲刺已收口开头');
if (!String(p200.updatedBy || '').includes('冲刺 16:52')) errors.push('P-200 updatedBy 未记冲刺 16:52');
if (!String(p200.notes || '').includes('第五十七接续二十')) errors.push('P-200 notes 未记第五十七接续二十');
if (!String(p200.notes || '').includes('16:52—')) errors.push('P-200 notes 未记 16:52 场次');

const p210 = fs.existsSync(rel('状态/P-210.json')) ? readJson('状态/P-210.json') : {};
const rr = p210.readonlyReconcile || {};
if (!String(rr.todayChainPatchDraft || '').includes('p210-today-five-subject-patch.md')) errors.push('P-210 todayChainPatchDraft 缺');
if (!String(rr.todayChainPatchCheck || '').includes('341/341')) errors.push('P-210 todayChainPatchCheck 未记 341/341');
if (!String(rr.todayChainPatchIsolatedAdoption || '').includes('PASS')) errors.push('P-210 todayChainPatchIsolatedAdoption 未记 PASS');
if (!String(rr.sixSubjectDispatchDryrun || '').includes('PASS 六科 6/6')) errors.push('P-210 sixSubjectDispatchDryrun 未记 PASS 6/6');
if (!String(rr.summary || '').includes('16:52 冲刺')) errors.push('P-210 summary 未记 16:52 冲刺');
if (!String(p210.notes || '').includes('16:52 冲刺')) errors.push('P-210 notes 未记 16:52 冲刺');
if (!String(p210.notes || '').includes('17 格按 owner 催办单')) errors.push('P-210 notes 丢失 owner 催办单留痕');

let sixStatesOk = true;
for (const id of ['211', '212', '213', '214', '215', '216']) {
  const sp = `状态/P-${id}.json`;
  if (!fs.existsSync(rel(sp))) { errors.push(`缺 ${sp}`); sixStatesOk = false; continue; }
  const st = readJson(sp);
  if (st.status !== '进行中' || String(st.updatedAt) !== '2026-12-29') { errors.push(`P-${id} 状态/更新时间偏离基线（${st.status}/${st.updatedAt}）`); sixStatesOk = false; }
  const dir = rel(`回执/P-${id}`);
  const latest = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => fs.statSync(path.join(dir, f)).isFile()).map(f => ({ f, t: fs.statSync(path.join(dir, f)).mtimeMs })).sort((a, b) => b.t - a.t)[0] : null;
  if (!latest || !latest.f.startsWith('20261229')) { errors.push(`P-${id} 回执目录出现非 12-29 首棒新文件（${latest ? latest.f : '无'}）`); sixStatesOk = false; }
}
if (sixStatesOk) log(' - 六科 P-211—P-216 状态/回执仍为 12-29 基线，未落正式卡（0/6）');

const runs = [
  ['五科今日链补丁只读校验', '回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/check-p210-today-five-subject-patch.mjs', [], 180000],
  ['五科补丁隔离采用（官方校验）', '回执/P-200/isolate-apply-p210-five-subject-patch.mjs', [], 180000],
  ['六科落卡派工包隔离干跑', '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-dryrun-20261230/dryrun-apply-six-subject-dispatch.mjs', [], 180000],
  ['六科派工包官方检查', '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/check-dispatch-pack.mjs', [], 120000],
  ['P-210 外部17格 owner 催办单（快照模式）', '回执/P-200/subagents/P206回填源级方案-20261230/p210-external-gap-owner-requests/check-p210-external-gap-owner-requests.mjs', ['--offline'], 180000],
  ['P-209 v2-split 只读哈希基线', '回执/P-200/check-v2split-readonly-hash.mjs', [], 120000],
  ['16:04 场历史追加闸门', '回执/P-200/check-p200-sprint2-20261230.mjs', [], 300000]
];
for (const [name, script, args, timeout] of runs) {
  if (!fs.existsSync(rel(script))) { errors.push(`缺检查脚本 ${script}`); continue; }
  const r = run(script, args, timeout);
  log(` - [exit ${r.status}] ${name}: ${r.tail.slice(0, 240)}`);
  if (r.status !== 0) errors.push(`${name} FAIL exit=${r.status} (${r.tail.slice(0, 200)})`);
  if (name === '六科派工包官方检查' && !r.out.includes('尚未落盘 6')) errors.push('六科派工包官方检查未显示尚未落盘 6');
  if (name === 'P-209 v2-split 只读哈希基线' && !r.out.includes('PASS files=45 aggregate=b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31')) errors.push('P-209 v2-split 哈希输出偏离固定基线');
}

if (fs.existsSync(rel('回执/P-200/20261230-P210五科今日链补丁-隔离采用实跑.json'))) {
  const iso = readJson('回执/P-200/20261230-P210五科今日链补丁-隔离采用实跑.json');
  if (iso.verdict !== 'PASS' || (iso.failures || []).length) errors.push('隔离采用 JSON 非 PASS');
  if (iso.appliedOps?.length !== 5) errors.push('隔离采用 ops 非 5');
  if (iso.tempChecks?.p208?.exit !== 0 || !String(iso.tempChecks?.p208?.stdout || '').startsWith('PASS')) errors.push('隔离采用 P-208 官方 check 非 PASS');
  if (iso.tempChecks?.p201?.exit !== 0 || !String(iso.tempChecks?.p201?.stdout || '').includes('PASS todayPlan')) errors.push('隔离采用 P-201 官方 check 非 PASS');
  if (!String(iso.tempChecks?.p201?.stdout || '').includes('P201_NEW_SAMPLES_VALIDATED=5')) errors.push('隔离采用 P-201 官方 validate() 未验证 5 份新样例');
  if (iso.hashes?.unchanged !== true) errors.push('隔离采用未确认正式 P-208/P-201 哈希不变');
  log(` - 隔离采用 JSON：verdict=${iso.verdict} ops=${iso.appliedOps?.length}/5 P-208官方exit=${iso.tempChecks?.p208?.exit} P-201官方exit=${iso.tempChecks?.p201?.exit} 官方validate新样例=5 unchanged=${iso.hashes?.unchanged}`);
}

if (fs.existsSync(rel('回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-dryrun-20261230/dryrun-result.json'))) {
  const dry = readJson('回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-dryrun-20261230/dryrun-result.json');
  if (dry.verdict !== 'PASS' || dry.summary?.verdict !== 'PASS') errors.push('干跑 JSON 非 PASS');
  if (dry.summary?.subjectsPassed !== 6 || dry.summary?.subjectsTotal !== 6) errors.push('干跑通过学科数非 6/6');
  if (dry.summary?.patchBlocksApplied !== 24) errors.push('干跑补丁应用数非 24');
  if (dry.summary?.realFilesUnchanged !== true || dry.summary?.tempCleaned !== true) errors.push('干跑未确认真实文件不变/临时清理');
  if ((dry.subjects || []).some(s => s.appliedCount !== 4 || s.realUnchanged !== true)) errors.push('干跑逐科存在 appliedCount≠4 或 realUnchanged=false');
  log(` - 干跑 JSON：verdict=${dry.verdict} 学科=${dry.summary?.subjectsPassed}/${dry.summary?.subjectsTotal} 补丁=${dry.summary?.patchBlocksApplied}/24 真实未变=${dry.summary?.realFilesUnchanged} tempCleaned=${dry.summary?.tempCleaned}`);
}

const basePath = '回执/P-200/20261230-P209-v2-split-只读哈希基线.json';
let baseAgg = '';
if (fs.existsSync(rel(basePath))) {
  const base = readJson(basePath);
  baseAgg = base.aggregateSha256;
  if (baseAgg !== 'b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31') errors.push('P-209 基线聚合哈希文件值偏离');
}
const accPath = '回执/P-200/20261230-P209-v5.2隔离验收实跑.json';
if (fs.existsSync(rel(accPath))) {
  const acc = readJson(accPath);
  if (acc.verdict !== 'BLOCK') errors.push('P-209 官方验收快照 verdict 非 BLOCK');
  if ((acc.reasons || []).length !== 2) errors.push('P-209 官方验收快照 reasons 非 2');
  if (acc.returnV2?.aggregate !== '910d85d8c82e12a57fad796aac2fc546685bcdf52aba38e184b21143c8b0c251' || acc.returnV2?.files !== 46) errors.push('P-209 回件哈希/文件数偏离 15:58 快照');
  if (acc.formalBefore?.matchesBaseline !== true || acc.formalAfter?.aggregate !== baseAgg) errors.push('P-209 官方验收快照正式 v2-split 偏离基线');
  if (!/^2026-12-30T0[89]:/.test(String(acc.generatedAt || ''))) errors.push(`P-209 官方验收快照时间异常 ${acc.generatedAt}`);
  log(` - P-209 官方验收快照：verdict=${acc.verdict} reasons=${(acc.reasons || []).length} generatedAt=${acc.generatedAt} return=${acc.returnV2?.aggregate?.slice(0, 12)}…(${acc.returnV2?.files} files) formal=${acc.formalAfter?.aggregate?.slice(0, 12)}…`);
}

log('check-p200-sprint3-20261230: ' + (errors.length ? `FAIL (${errors.length})` : 'PASS 16:52 冲刺交付齐全、只读校验全 exit 0、状态与基线一致'));
if (errors.length) {
  for (const e of errors) log(' - FAIL ' + e);
}
const outArg = process.argv.find(a => a.startsWith('--out='));
const text = lines.join('\n') + '\n';
if (outArg) {
  const outPath = path.resolve(process.cwd(), outArg.slice('--out='.length));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, text);
}
process.stdout.write(text);
process.exit(errors.length ? 1 : 0);