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

const base = '回执/P-200';
const gate = `${base}/p210-acceptance-gate`;
const repair = `${base}/repair-workorder`;
const proposal = `${base}/question-card-proposal`;
const subP206 = `${base}/subagents/P206回填源级方案-20261230/p210-landing-gates`;
const subP209 = `${base}/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate`;

const files = [
  `${gate}/check-p210-six-subject-acceptance.mjs`,
  `${gate}/live-acceptance.json`,
  `${gate}/live-acceptance.md`,
  `${gate}/rehearse-p210-six-subject-today-chain.mjs`,
  `${gate}/rehearse-p210-six-subject-today-chain.json`,
  `${gate}/P210-ACCEPTANCE-RUNBOOK.md`,
  `${repair}/build-p210-needs-repair-workorder.mjs`,
  `${repair}/check-p210-needs-repair-workorder.mjs`,
  `${repair}/check-p210-needs-repair-repaired.mjs`,
  `${repair}/live-repaired.json`,
  `${base}/proposals/20261230-P210-needs-repair30-修复工单.json`,
  `${base}/proposals/20261230-P210-needs-repair30-修复工单.md`,
  `${proposal}/build-p210-question-card-contract-proposal.mjs`,
  `${proposal}/check-p210-question-card-contract-proposal.mjs`,
  `${proposal}/20261230-P210题卡映射表-契约提案.json`,
  `${proposal}/20261230-P210题卡映射表-契约提案.md`,
  `${base}/20261230-19点-P209官方回件复验.json`,
  `${base}/proposals/20261230-P210六科接口缺口关闭清单.md`,
  `${subP206}/land-six-subject.mjs`,
  `${subP206}/LAND-TOOL.md`,
  `${subP206}/HANDOFF.md`,
  `${subP209}/apply-p209-v52-content-patch.mjs`,
  `${subP209}/selftest-apply-p209-v52-patch.mjs`,
  `${subP209}/PATCH-APPLIER.md`,
  `${subP209}/HANDOFF.md`,
  `${subP209}/selftest-report.json`,
  `${base}/20261230-18点44冲刺收口回执.md`,
  `${base}/20261230-18点44冲刺验收实跑输出.txt`,
  `${base}/20261230-18点44冲刺-行程记录.md`
];
files.forEach(must);

const pinned = {
  [`${gate}/check-p210-six-subject-acceptance.mjs`]: '378b7e7e96e87a425cbc91b4a6e26577955460d1091783aec8dd2e9e3bedd887',
  [`${gate}/rehearse-p210-six-subject-today-chain.mjs`]: '90bea4dcd9e9da15b7f09665222f8b1b1040ed65afca44b519f3d620032adec4',
  [`${gate}/live-acceptance.md`]: '692b788744cdc53963ae129b394f509abf88890d954e63ab187fb44d64603309',
  [`${gate}/P210-ACCEPTANCE-RUNBOOK.md`]: 'f0500003776fed89d21c7d9f8e69b05fbc2dce55364b0f1fa5064e70c5b3f5b9',
  [`${repair}/build-p210-needs-repair-workorder.mjs`]: '4dc32001111bfd746360bf69f4bbebdadf57372d9c14b66a41aa15965d470b12',
  [`${repair}/check-p210-needs-repair-workorder.mjs`]: '5848e5ed582768c82d4af7306e08c8b6d5b5210a65140d274b309fff677ea9af',
  [`${repair}/check-p210-needs-repair-repaired.mjs`]: '68a5605ef04dc1fb4b9266ae63c820b881b055f20d8701390c6ee1adb00e9b1f',
  [`${repair}/live-repaired.json`]: 'ce538f020d2caa80841c074e6af17026e15f0cca204869a798f2cd500134d40a',
  [`${base}/proposals/20261230-P210-needs-repair30-修复工单.json`]: '2690d0eb90c7fb23337c50506b237104664c095c092b10697ad2dc94b12320f5',
  [`${base}/proposals/20261230-P210-needs-repair30-修复工单.md`]: 'f65f5292c2ce25c6a85663c0ad08e65ee7220b91db14db2fc6e0d1b60937e27a',
  [`${proposal}/build-p210-question-card-contract-proposal.mjs`]: 'e9078572ebe903c42c9aa3514ee8dc76543b3068fd91e1f74fc8ce27e0c4be29',
  [`${proposal}/check-p210-question-card-contract-proposal.mjs`]: '4adfe83466c3dcdacbb88283c227393d0b1d072eef7e17b016e83ee16ab995ea',
  [`${proposal}/20261230-P210题卡映射表-契约提案.json`]: '7f22c6e90f0bf662e6b1e498a563c02f5e1cd27ca5637416e1f3f8ae25041d84',
  [`${proposal}/20261230-P210题卡映射表-契约提案.md`]: '788207bcb8f124972819d6b1b011d049e9fd293f0f5cf16da3b1d85870c37ea2',
  [`${base}/20261230-19点-P209官方回件复验.json`]: '921a1dd8cd8cf7733c6efa5a3b7414d26224446c29b88f6f2ae69819c2d3c0e7',
  [`${base}/proposals/20261230-P210六科接口缺口关闭清单.md`]: 'f5043e9ff47b84d55b697c4f517b44261150b99775a9e16e3fff820d8157d13a',
  [`${subP206}/land-six-subject.mjs`]: 'a4ca627cb3135564422d1b924ab3c43cd312f4e467d25b8d9ecc4e2fde5c4bd4',
  [`${subP206}/LAND-TOOL.md`]: '7038bf026f8a0ee97220ff78dcfd6f9f2f2185dc1811d9f7747d622121b79a01',
  [`${subP206}/HANDOFF.md`]: '2d3be4868cd9a9a7c079da06bacd22a523c181fa7c8d25e312e072453d07b6ca',
  [`${subP209}/apply-p209-v52-content-patch.mjs`]: 'd00a4987279b2bdf4338dc424bff61cecc8689131e64ac5f72628b39e734fee9',
  [`${subP209}/selftest-apply-p209-v52-patch.mjs`]: 'fe70a6b321ceb90480c9299ef248e0001945a5e1c0ed74b564f38c704288e316',
  [`${subP209}/PATCH-APPLIER.md`]: '431bca4d9c924b488812adf609b46cd5b8fa5ed95411787c131e930aab7e5c70',
  [`${subP209}/HANDOFF.md`]: '09fdb3cc02d1a72c7fdbf722744d732f56774e87f4685e9263f476b1e5919e04',
  [`${subP209}/selftest-report.json`]: '743a3585788111636a5d995a5ccb913e92e1a56df236f8b60d562f66aeaae6ea'
};
for (const [p, expected] of Object.entries(pinned)) {
  if (fs.existsSync(rel(p)) && shaFile(p) !== expected) errors.push(`固定哈希失配 ${p}`);
}

const gap = fs.existsSync(rel(`${base}/proposals/20261230-P210六科接口缺口关闭清单.md`)) ? fs.readFileSync(rel(`${base}/proposals/20261230-P210六科接口缺口关闭清单.md`), 'utf8') : '';
for (const marker of ['## 11. 18:44 冲刺追加', 'check-p210-six-subject-acceptance.mjs', 'land-six-subject.mjs', 'PASS 134/134', 'rehearse-p210-six-subject-today-chain.mjs', '20261230-P210-needs-repair30-修复工单', '23/30', 'check-p210-needs-repair-repaired.mjs', '20261230-P210题卡映射表-契约提案', 'P210-ACCEPTANCE-RUNBOOK.md', 'apply-p209-v52-content-patch.mjs', 'PASS 19/19', '20261230-19点-P209官方回件复验.json']) {
  if (!gap.includes(marker)) errors.push(`缺口清单缺少标记 ${marker}`);
}

const p200 = fs.existsSync(rel('状态/P-200.json')) ? readJson('状态/P-200.json') : {};
if (p200.schema !== 'shouzhong/project-state/v2' || p200.projectId !== 'P-200') errors.push('P-200 状态结构异常');
if (p200.lastReceipt !== `${base}/20261230-18点44冲刺收口回执.md`) errors.push(`P-200 lastReceipt 未指向 18:44 冲刺收口回执（${p200.lastReceipt}）`);
if (!String(p200.nextAction || '').startsWith('【18:44 冲刺已收口')) errors.push('P-200 nextAction 未以 18:44 冲刺已收口开头');
if (!String(p200.updatedBy || '').includes('18:44') || !String(p200.updatedBy || '').includes('收口回执已落盘')) errors.push('P-200 updatedBy 未记 18:44 收口');
if (!String(p200.notes || '').includes('第五十八接续二十二')) errors.push('P-200 notes 未记第五十八接续二十二');
if (!String(p200.notes || '').includes('18:44—')) errors.push('P-200 notes 未记 18:44 场次');

const p210 = fs.existsSync(rel('状态/P-210.json')) ? readJson('状态/P-210.json') : {};
const rr = p210.readonlyReconcile || {};
if (!String(p210.updatedBy || '').includes('18:44 冲刺')) errors.push('P-210 updatedBy 未记 18:44 冲刺');
if (!String(p210.notes || '').includes('18:44—')) errors.push('P-210 notes 未记 18:44 冲刺');
if (!String(p210.nextAction || '').includes('land-six-subject.mjs')) errors.push('P-210 nextAction 未指向 land-six-subject.mjs');
for (const k of ['sixSubjectAcceptanceGate', 'sixSubjectAcceptanceRunbook', 'sixSubjectLandingTool', 'sixSubjectTodayChainRehearsal', 'needsRepairWorkorder', 'needsRepairProgressCheck', 'questionCardContractProposal', 'p209PatchApplier', 'p209OfficialRecheck1900']) {
  if (!rr[k]) errors.push(`P-210 readonlyReconcile 缺 ${k}`);
}
for (const k of ['sixSubjectAcceptanceGate', 'sixSubjectAcceptanceRunbook', 'sixSubjectLandingTool', 'sixSubjectTodayChainRehearsal', 'needsRepairWorkorder', 'needsRepairProgressCheck', 'questionCardContractProposal', 'p209PatchApplier', 'p209OfficialRecheck1900']) {
  const relPath = String(rr[k] || '').split('（')[0];
  if (relPath && !fs.existsSync(rel(relPath))) errors.push(`P-210 readonlyReconcile.${k} 路径不存在 ${relPath}`);
}
if (!String(rr.summary || '').includes('18:44 冲刺')) errors.push('P-210 summary 未记 18:44 冲刺');

const st = fs.existsSync(rel(`${subP209}/selftest-report.json`)) ? readJson(`${subP209}/selftest-report.json`) : {};
if (st.verdict !== 'PASS' || st.exitCode !== 0 || !Array.isArray(st.checks) || st.checks.length !== 19 || st.checks.some(c => c.ok !== true)) errors.push('P-209 应用器自测报告非 PASS 19/19');
for (const k of ['officialFirst', 'officialSecond', 'candidateInput']) {
  const r = st.runs?.[k] || {};
  if (r.exitCode !== 0 || r.verdict !== 'PASS' || r.verify?.verdict !== 'PASS' || r.verify?.exitCode !== 0) errors.push(`P-209 自测 ${k} 非 PASS`);
  if (r.output?.hash?.aggregate !== '83f005676432d056848678de5a8274160ef1770cd1c15c20fbca261a2256f668') errors.push(`P-209 自测 ${k} 输出聚合偏离 83f00567…`);
  if (r.zip?.sha256 !== '81fe24eb348e57fb05b9c1e85beb8002e571224f9b1dd67ea188b28465e27bb6') errors.push(`P-209 自测 ${k} zip 偏离 81fe24eb…`);
}
if (st.runs?.officialFirst?.patch?.action !== 'applied' || st.runs?.officialSecond?.patch?.action !== 'skipped-already-patched' || st.runs?.candidateInput?.patch?.action !== 'skipped-already-patched') errors.push('P-209 自测 patch 动作序列不符');
if (st.tempCleanup?.workDirCleaned !== true || st.tempCleanup?.after?.verify !== 0 || st.tempCleanup?.after?.apply !== 0) errors.push('P-209 自测临时清理不符');

const off = fs.existsSync(rel(`${base}/20261230-19点-P209官方回件复验.json`)) ? readJson(`${base}/20261230-19点-P209官方回件复验.json`) : {};
if (off.verdict !== 'BLOCK' || !Array.isArray(off.reasons) || off.reasons.length !== 2) errors.push('19点官方P-209快照非 BLOCK/2 reasons');
if (off.formalBefore?.aggregate !== 'b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31' || off.formalAfter?.aggregate !== off.formalBefore?.aggregate) errors.push('19点官方P-209快照正式 v2-split 偏离/变化');
if (off.returnV2?.aggregate !== '910d85d8c82e12a57fad796aac2fc546685bcdf52aba38e184b21143c8b0c251' || off.returnV2?.files !== 46) errors.push('19点官方回件 v2-split 偏离');

const runs = [
  ['16:52 场历史闸门', `${base}/check-p200-sprint3-20261230.mjs`, [], 300000, 0, 'PASS'],
  ['17:58 场历史闸门（含 17:58 总闸门）', `${base}/check-p200-sprint4-20261230.mjs`, [], 300000, 0, 'PASS'],
  ['P-200 组合只读巡检', `${base}/check-p200-portfolio.mjs`, [], 180000, 0, 'PASS'],
  ['P-209 v2-split 只读哈希基线', `${base}/check-v2split-readonly-hash.mjs`, [], 120000, 0, 'PASS files=45 aggregate=b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31'],
  ['六科落卡总验收闸门 live（待落卡）', `${gate}/check-p210-six-subject-acceptance.mjs`, [], 180000, 2, 'PENDING 0/6'],
  ['六科落卡总验收闸门隔离自测', `${gate}/check-p210-six-subject-acceptance.mjs`, ['--self-test=1'], 240000, 0, 'PASS'],
  ['六科今日链全量隔离演练', `${gate}/rehearse-p210-six-subject-today-chain.mjs`, [], 240000, 0, 'PASS'],
  ['30 条修复工单内容自检', `${repair}/check-p210-needs-repair-workorder.mjs`, [], 120000, 0, 'PASS entries=30'],
  ['30 条修复进度检测 live', `${repair}/check-p210-needs-repair-repaired.mjs`, [], 120000, 2, 'PENDING 0/30'],
  ['六节题卡映射契约提案校验', `${proposal}/check-p210-question-card-contract-proposal.mjs`, [], 120000, 0, 'PASS 6 节 / 12 examId'],
  ['六科落卡安全工具 live --check', `${subP206}/land-six-subject.mjs`, ['--check'], 120000, 0, '已落卡 0｜待落卡 6'],
  ['六科落卡安全工具隔离自测', `${subP206}/land-six-subject.mjs`, ['--self-test=1'], 240000, 0, '134/134 通过'],
  ['五科今日链采用状态检测（仍 PENDING）', `${base}/verify-p208-p201-five-subject-adoption.mjs`, [], 180000, 2, 'PENDING 0/2'],
  ['六科落卡验收闸门 live（仍 PENDING）', `${subP206}/verify-p210-six-subject-landing.mjs`, [], 180000, 2, 'PENDING 0/6']
];
for (const [name, script, args, timeout, wantExit, wantText] of runs) {
  if (!fs.existsSync(rel(script))) { errors.push(`缺检查脚本 ${script}`); continue; }
  const r = run(script, args, timeout);
  log(` - [exit ${r.status}] ${name}: ${r.tail.slice(0, 240)}`);
  if (r.status !== wantExit) errors.push(`${name} exit=${r.status}（期望 ${wantExit}）`);
  if (!r.out.includes(wantText)) errors.push(`${name} 输出未含「${wantText}」`);
}

log('check-p200-sprint5-20261230: ' + (errors.length ? `FAIL (${errors.length})` : 'PASS 18:44 冲刺交付齐全、两套新闸门实跑符合预期、只读校验全过、基线未变'));
if (errors.length) for (const e of errors) log(' - FAIL ' + e);
const outArg = process.argv.find(a => a.startsWith('--out='));
const text = lines.join('\n') + '\n';
if (outArg) {
  const outPath = path.resolve(process.cwd(), outArg.slice('--out='.length));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, text);
}
process.stdout.write(text);
process.exit(errors.length ? 1 : 0);
