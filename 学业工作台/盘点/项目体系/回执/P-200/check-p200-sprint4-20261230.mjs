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

const files = [
  '回执/P-200/20261230-17点58冲刺-行程记录.md',
  '回执/P-200/20261230-17点58冲刺收口回执.md',
  '回执/P-200/20261230-17点58冲刺验收实跑输出.txt',
  '回执/P-200/20261230-P209候选回件-主对话复验.json',
  '回执/P-200/proposals/20261230-P208-P201五科今日链补丁派工单.md',
  '回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/verify-p210-six-subject-landing.mjs',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/live-snapshot.json',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/LANDING-ACCEPTANCE.md',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/HANDOFF.md',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/CANDIDATE.md',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/HANDOFF.md',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/build-candidate.mjs',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/build-manifest.json',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/acceptance.json',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/回件/P209-v5.2-拆分工程.zip',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/p210-evidence-unlock-inventory.md',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/p210-evidence-unlock-inventory.json',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/check-p210-evidence-unlock-inventory.mjs',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/HANDOFF.md',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p210-review-chain-rehearsal/rehearse-p210-review-chain.mjs',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p210-review-chain-rehearsal/REPORT.md',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p210-review-chain-rehearsal/report.json',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p210-review-chain-rehearsal/HANDOFF.md',
  '回执/P-200/verify-p208-p201-five-subject-adoption.mjs',
  '回执/P-200/20261230-P208-P201五科今日链补丁-采用状态快照.json',
  '回执/P-200/20261230-18点-P209官方回件复验.json',
  '回执/P-200/proposals/20261230-P209-v5.2回件处置建议单.md',
  '回执/P-200/proposals/20261230-P209-v5.2外援补丁回传说明（方案A）.md',
  '状态/P-200.json',
  '状态/P-210.json'
];
files.forEach(must);

const pinned = {
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/verify-p210-six-subject-landing.mjs': 'f853fda463745178526a79f9e35dd2443666e6fd97b8a1b57e1f93d4f435a797',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/LANDING-ACCEPTANCE.md': '2be630466bcbf134fcf4879b2c91ceea56f3bb2580c1e40d23c5aff90f2bb08d',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/CANDIDATE.md': 'f8a3a9e7e8c9096456a7117733406ff85a18f9ee269f587d6ef829c34508eee9',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/build-manifest.json': 'b3e190c6cab405d2af07bdc7abe9dcb4e569aa5b3a7be31ac1a78a0928fe91b2',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/build-candidate.mjs': '91e310491d5a72f001dd832b8f6ee045cee09ff810fefb6aa1278ed4a4574c37',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/回件/P209-v5.2-拆分工程.zip': '81fe24eb348e57fb05b9c1e85beb8002e571224f9b1dd67ea188b28465e27bb6',
  '回执/P-200/20261230-P209候选回件-主对话复验.json': '15d0b0b7f822aecd8d806ce4bef46401041944a05c98114ce594edc7291d2d1a',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/p210-evidence-unlock-inventory.md': 'c2632df532b5c987db6d53606b871e2bdbdee2d11f0cc15ada28e319047793ce',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/p210-evidence-unlock-inventory.json': '032b44b14ed2f2d7951345b539d8f0985fe3cad68eb7c64a5f660e8695cca561',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/check-p210-evidence-unlock-inventory.mjs': '324a625ea128e7e26106a55169b003ea4bafc5115dacd45d3dedfc219799e704',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p210-review-chain-rehearsal/rehearse-p210-review-chain.mjs': '696df257f3ff440182601d245fb6b349ecd8866c721a240e3a95f2a082db2f1a',
  '回执/P-200/verify-p208-p201-five-subject-adoption.mjs': '7e3e2ee794b2633e9953241214077e597f30be7ebaf8af08fd402079e2a30031',
  '回执/P-200/20261230-18点-P209官方回件复验.json': 'dcc0991290e60684c5d87860beadd028a89053f09b2bb03ab0cef18387564a14',
  '回执/P-200/proposals/20261230-P209-v5.2回件处置建议单.md': 'ae11593bdf93368bec52ce1b164052c6305bc9f75630e84902ac3309429faced',
  '回执/P-200/proposals/20261230-P209-v5.2外援补丁回传说明（方案A）.md': 'e8d81b5fc95861920f6b5203971b436fe797bfa26d3bc5c6904893808d66e035'
};
for (const [p, expected] of Object.entries(pinned)) {
  if (fs.existsSync(rel(p)) && shaFile(p) !== expected) errors.push(`固定哈希失配 ${p}`);
}

const proposal = fs.existsSync(rel('回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md'))
  ? fs.readFileSync(rel('回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md'), 'utf8')
  : '';
for (const marker of ['## 8. 外部 17 格按 owner 催办单', '## 9. 16:52 冲刺追加', '## 10. 17:58 冲刺追加', 'PASS 341/341', 'PASS 六科 6/6', 'owner 采用', 'verify-p210-six-subject-landing.mjs', 'PENDING 0/6', 'p209-v52-prepatch-candidate', 'fbc80f6c', '984/984', 'PASS 1076/1076', 'p210-evidence-unlock-inventory', 'simulated:true', 'p210-review-chain-rehearsal', 'verify-p208-p201-five-subject-adoption', 'PENDING 0/2', '方案 A 外援照两处补丁重交=首选', '20261230-P209-v5.2外援补丁回传说明（方案A）.md']) {
  if (!proposal.includes(marker)) errors.push(`正式缺口清单缺少标记 ${marker}`);
}

const p200 = fs.existsSync(rel('状态/P-200.json')) ? readJson('状态/P-200.json') : {};
if (p200.schema !== 'shouzhong/project-state/v2' || p200.projectId !== 'P-200') errors.push('P-200 状态结构异常');
const p200at1758 = p200.lastReceipt === '回执/P-200/20261230-17点58冲刺收口回执.md' && String(p200.nextAction || '').startsWith('【17:58 冲刺已收口') && String(p200.updatedBy || '').includes('冲刺 17:58');
const p200at1844 = p200.lastReceipt === '回执/P-200/20261230-18点44冲刺收口回执.md' && String(p200.nextAction || '').startsWith('【18:44 冲刺已收口') && String(p200.updatedBy || '').includes('18:44');
if (!p200at1758 && !p200at1844) errors.push(`P-200 状态非 17:58 或 18:44 冲刺收口（lastReceipt=${p200.lastReceipt}）`);
if (!String(p200.notes || '').includes('第五十八接续二十一')) errors.push('P-200 notes 未记第五十八接续二十一');
if (!String(p200.notes || '').includes('17:58—')) errors.push('P-200 notes 未记 17:58 场次');

const p210 = fs.existsSync(rel('状态/P-210.json')) ? readJson('状态/P-210.json') : {};
const rr = p210.readonlyReconcile || {};
if (!String(p210.updatedBy || '').includes('切正式 v1.1')) errors.push('P-210 updatedBy 丢失「切正式 v1.1」');
if (!(String(p210.updatedBy || '').includes('17:58 冲刺') || String(p210.updatedBy || '').includes('18:44 冲刺'))) errors.push('P-210 updatedBy 未记 17:58 或 18:44 冲刺');
if (!(String(p210.nextAction || '').includes('verify-p210-six-subject-landing.mjs') || String(p210.nextAction || '').includes('land-six-subject.mjs'))) errors.push('P-210 nextAction 未指向落卡验收闸门或落卡安全工具');
if (!(String(p210.nextAction || '').includes('20261230-P208-P201五科今日链补丁派工单.md') || String(p210.nextAction || '').includes('land-six-subject.mjs'))) errors.push('P-210 nextAction 未指向 P-208/P-201 正式派工单或后续落卡安全工具');
if (!String(rr.summary || '').includes('17:58 冲刺')) errors.push('P-210 summary 未记 17:58 冲刺');
if (!String(p210.notes || '').includes('17:58 冲刺')) errors.push('P-210 notes 未记 17:58 冲刺');
if (!String(rr.p208P201Dispatch || '').includes('20261230-P208-P201五科今日链补丁派工单.md')) errors.push('P-210 p208P201Dispatch 缺');
if (!String(rr.sixSubjectLandingGate || '').includes('PENDING 0/6') || !String(rr.sixSubjectLandingGate || '').includes('PASS 6/6')) errors.push('P-210 sixSubjectLandingGate 缺 live/self-test 标记');
if (!String(rr.sixSubjectLandingGateGuide || '').includes('LANDING-ACCEPTANCE.md')) errors.push('P-210 sixSubjectLandingGateGuide 缺');
if (!String(rr.p209PrepatchCandidate || '').includes('p209-v52-prepatch-candidate/CANDIDATE.md')) errors.push('P-210 p209PrepatchCandidate 缺');
if (!String(rr.evidenceUnlockInventory || '').includes('p210-evidence-unlock-inventory.md')) errors.push('P-210 evidenceUnlockInventory 缺');
if (!String(rr.evidenceUnlockInventoryCheck || '').includes('1076/1076')) errors.push('P-210 evidenceUnlockInventoryCheck 未记 1076/1076');
if (!String(rr.reviewChainRehearsal || '').includes('simulated:true') || !String(rr.reviewChainRehearsal || '').includes('6/6 外部待闭')) errors.push('P-210 reviewChainRehearsal 未记 simulated:true/6/6 待闭');
for (const [k, v] of Object.entries({ p208P201Dispatch: rr.p208P201Dispatch, sixSubjectLandingGateGuide: rr.sixSubjectLandingGateGuide, p209PrepatchCandidate: rr.p209PrepatchCandidate, evidenceUnlockInventory: rr.evidenceUnlockInventory, reviewChainRehearsal: rr.reviewChainRehearsal })) {
  const relPath = String(v || '').split('（')[0];
  if (relPath && !fs.existsSync(rel(relPath))) errors.push(`P-210 readonlyReconcile.${k} 路径不存在 ${relPath}`);
}

const manifest = fs.existsSync(rel('回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/build-manifest.json')) ? readJson('回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/build-manifest.json') : {};
if (manifest.candidateZip?.zipMatch !== true || manifest.candidateZip?.entriesAllMatchCandidateV2 !== true || manifest.candidateZip?.entryCount !== 46) errors.push('候选 zip 清单未确认 46 条与候选 v2-split 全匹配');
if (manifest.candidateV2?.aggregate !== '1f4d6ffca062c7f71fc1cc1cca41893b57338e39a2362b0d13fc912f19f70962' || manifest.candidateV2?.files !== 46) errors.push('候选 v2-split 聚合/文件数不符');
if (manifest.officialReturnHash?.aggregate !== 'fbc80f6c60e97c3f9d86337f30888da595bbf63ec956ad0005282e4013d6bc2c') errors.push('官方回件生成时哈希偏离');
if (manifest.diffCandidateV2VsOfficial?.changed?.length !== 1 || manifest.diffCandidateV2VsOfficial.changed[0] !== 'check-preview-v2.mjs') errors.push('候选相对官方回件变更文件非唯一 check-preview-v2.mjs');

const candAcc = fs.existsSync(rel('回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/acceptance.json')) ? readJson('回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/acceptance.json') : {};
if (candAcc.verdict !== 'PASS' || (candAcc.reasons || []).length) errors.push('候选包 acceptance.json 非 PASS 或有 reasons');
if (candAcc.returnV2?.aggregate !== '1f4d6ffca062c7f71fc1cc1cca41893b57338e39a2362b0d13fc912f19f70962' || candAcc.returnV2?.files !== 46) errors.push('候选包 acceptance returnV2 不符');
if (candAcc.runs?.bundled?.build?.exit !== 0 || candAcc.runs?.bundled?.check?.exit !== 0) errors.push('候选包 bundled build/check 非 exit 0');
if (candAcc.runs?.currentContent?.build?.exit !== 0 || candAcc.runs?.currentContent?.check?.exit !== 0) errors.push('候选包 currentContent build/check 非 exit 0');
if (candAcc.formalBefore?.matchesBaseline !== true || candAcc.formalAfter?.aggregate !== 'b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31') errors.push('候选包验收正式 v2-split 偏离基线');

const mainAcc = fs.existsSync(rel('回执/P-200/20261230-P209候选回件-主对话复验.json')) ? readJson('回执/P-200/20261230-P209候选回件-主对话复验.json') : {};
if (mainAcc.verdict !== 'PASS' || (mainAcc.reasons || []).length) errors.push('主对话候选复验 JSON 非 PASS 或有 reasons');
if (mainAcc.runs?.bundled?.build?.exit !== 0 || mainAcc.runs?.bundled?.check?.exit !== 0 || mainAcc.runs?.currentContent?.build?.exit !== 0 || mainAcc.runs?.currentContent?.check?.exit !== 0) errors.push('主对话候选复验两套 build/check 非全 exit 0');
if (mainAcc.formalBefore?.aggregate !== 'b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31' || mainAcc.formalAfter?.aggregate !== mainAcc.formalBefore?.aggregate) errors.push('主对话候选复验正式 v2-split 前后未保持基线');
if (!mainAcc.featureEvidence || Object.values(mainAcc.featureEvidence).some((v) => v !== true)) errors.push('主对话候选复验 A/B/C/D 非全 true');
if (mainAcc.generatedQrV52 !== true || mainAcc.qualityReviewV52?.schema !== 'p209-quality-review/v12' || mainAcc.qualityReviewV52?.summary?.factChecked !== 264 || mainAcc.qualityReviewV52?.summary?.structuralOnly !== 561 || mainAcc.qualityReviewV52?.summary?.defects !== 0 || mainAcc.qualityReviewV52?.twelfthBatch !== 20) errors.push('主对话候选复验 qrV52 口径不符');
if (mainAcc.skillSync?.fileCount !== 4 || mainAcc.skillSync?.mentionV52Count !== 4) errors.push('主对话候选复验 skillSync 非 4/4');

const rev = fs.existsSync(rel('回执/P-200/subagents/复核-P210六科首棒-20261230/p210-review-chain-rehearsal/report.json')) ? readJson('回执/P-200/subagents/复核-P210六科首棒-20261230/p210-review-chain-rehearsal/report.json') : {};
if (rev.simulated !== true || rev.verdict !== 'PASS') errors.push('回炉演练报告非 simulated:true/PASS');
if (!Array.isArray(rev.checks) || rev.checks.length !== 25 || rev.checks.some((c) => c.ok !== true)) errors.push('回炉演练 25 项检查未全通过');
if (rev.sixSubjectRev?.stillExternalPending !== '6/6' || rev.sixSubjectRev?.statusLabel !== '外部待闭') errors.push('回炉演练六科 REV 未记 6/6 外部待闭');
if (rev.realStateBeforeAfter?.unchanged !== true || rev.temp?.cleaned !== true) errors.push('回炉演练未确认真实文件不变/临时清理');
if (rev.chain?.simulated !== true || (rev.chain?.step4_p201Validate?.errors || []).length !== 0) errors.push('回炉演练链路模拟标记或 P-201 validate 有误');

const off = fs.existsSync(rel('回执/P-200/20261230-18点-P209官方回件复验.json')) ? readJson('回执/P-200/20261230-18点-P209官方回件复验.json') : {};
if (off.verdict !== 'BLOCK' || !Array.isArray(off.reasons) || off.reasons.length !== 2) errors.push('18点官方P-209快照非 BLOCK/2 reasons');
if (off.formalBefore?.aggregate !== 'b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31' || off.formalAfter?.aggregate !== 'b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31') errors.push('18点官方P-209快照正式v2-split前后聚合不等于基线');
if (off.delivery?.zip !== 1 || off.delivery?.deliveryNote !== 1 || off.delivery?.qualityReviewV52 !== 1) errors.push('18点官方P-209快照 delivery 计数异常');

const adopt = fs.existsSync(rel('回执/P-200/20261230-P208-P201五科今日链补丁-采用状态快照.json')) ? readJson('回执/P-200/20261230-P208-P201五科今日链补丁-采用状态快照.json') : {};
if (adopt.verdict !== 'PENDING' || adopt.p208?.adopted !== false || adopt.p201?.adopted !== false) errors.push('P-208/P-201 采用状态快照非 PENDING 0/2');
if (adopt.totals?.adoptedOwners !== 0 || adopt.totals?.closedTODAYCells !== 0) errors.push('P-208/P-201 采用状态快照 totals 异常');

const runs = [
  ['16:52 场历史闸门', '回执/P-200/check-p200-sprint3-20261230.mjs', [], 300000, 0, 'PASS'],
  ['五科今日链补丁只读校验', '回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/check-p210-today-five-subject-patch.mjs', [], 180000, 0, 'RESULT PASS'],
  ['六科派工包官方检查（当前 0/6）', '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/check-dispatch-pack.mjs', [], 180000, 0, 'PASS 六科派工包 6/6'],
  ['P-210 采纳包应用后守卫', '回执/P-200/check-p210-adoption-postapply.mjs', [], 180000, 0, 'PASS'],
  ['P-200 组合只读巡检', '回执/P-200/check-p200-portfolio.mjs', [], 180000, 0, 'PASS'],
  ['六科落卡验收闸门 live（待落卡）', '回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/verify-p210-six-subject-landing.mjs', [], 180000, 2, 'PENDING 0/6'],
  ['六科落卡验收闸门隔离自测', '回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/verify-p210-six-subject-landing.mjs', ['--self-test=1'], 180000, 0, 'PASS 6/6'],
  ['P-209 v2-split 只读哈希基线', '回执/P-200/check-v2split-readonly-hash.mjs', [], 120000, 0, 'PASS files=45 aggregate=b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31'],
  ['P-210 外部17格 owner 催办单 live', '回执/P-200/subagents/P206回填源级方案-20261230/p210-external-gap-owner-requests/check-p210-external-gap-owner-requests.mjs', ['--offline'], 180000, 0, 'RESULT PASS'],
  ['六科证据链解锁清单校验', '回执/P-200/subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/check-p210-evidence-unlock-inventory.mjs', ['--allow-appended-closeout'], 180000, 0, 'PASS 1076/1076'],
  ['回炉链路隔离演练', '回执/P-200/subagents/复核-P210六科首棒-20261230/p210-review-chain-rehearsal/rehearse-p210-review-chain.mjs', [], 180000, 0, 'PASS 6/6 REV 外部待闭']
];
for (const [name, script, args, timeout, wantExit, wantText] of runs) {
  if (!fs.existsSync(rel(script))) { errors.push(`缺检查脚本 ${script}`); continue; }
  const r = run(script, args, timeout);
  log(` - [exit ${r.status}] ${name}: ${r.tail.slice(0, 240)}`);
  if (r.status !== wantExit) errors.push(`${name} exit=${r.status}（期望 ${wantExit}）`);
  if (!r.out.includes(wantText)) errors.push(`${name} 输出未含「${wantText}」`);
}

log('check-p200-sprint4-20261230: ' + (errors.length ? `FAIL (${errors.length})` : 'PASS 17:58 冲刺交付齐全、两套新闸门实跑符合预期、只读校验全过、基线未变'));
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
