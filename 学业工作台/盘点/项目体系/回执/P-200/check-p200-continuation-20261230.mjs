import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const rel = (p) => path.join(root, p);
const readJson = (p) => JSON.parse(fs.readFileSync(rel(p), 'utf8'));
const shaFile = (p) => crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex');
const lines = [];
const failures = [];
let passed = 0;
const log = (s) => lines.push(s);
const check = (label, cond, detail = '') => {
  if (cond) {
    passed += 1;
    log(`PASS ${label}${detail ? ` | ${detail}` : ''}`);
  } else {
    failures.push(label);
    log(`FAIL ${label}${detail ? ` | ${detail}` : ''}`);
  }
};
const run = (script, args = [], timeout = 180000) => {
  const r = spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024 });
  const out = `${r.stdout || ''}${r.stderr || ''}`.trim();
  return { status: r.status, out, tail: out.split(/\r?\n/).filter(Boolean).slice(-1)[0] || '' };
};

const base = '回执/P-200';
const repair = `${base}/repair-assist`;
const iface = `${base}/p200-p209-interface-index`;
const board = `${base}/p210-release-board`;
const adopt = `${base}/p208-p201-adoption-tool`;
const receipt = `${base}/20261230-19点46续冲收口回执.md`;
const state200 = '状态/P-200.json';
const state210 = '状态/P-210.json';

const files = [
  `${repair}/build-p210-repair-assist.mjs`,
  `${repair}/check-p210-repair-assist.mjs`,
  `${repair}/20261230-P210-needs-repair30-原文定位包.json`,
  `${repair}/20261230-P210-needs-repair30-原文定位包.md`,
  `${iface}/build-p200-p209-interface-index.mjs`,
  `${iface}/check-p200-p209-interface-index.mjs`,
  `${iface}/20261230-P200-P209接口协作索引.json`,
  `${iface}/20261230-P200-P209接口协作索引.md`,
  `${board}/build-p210-release-board.mjs`,
  `${board}/check-p210-release-board.mjs`,
  `${board}/20261230-P210六科首学放行板.json`,
  `${board}/20261230-P210六科首学放行板.md`,
  `${adopt}/adopt-five-subject-patch.mjs`,
  `${adopt}/ADOPT-TOOL.md`,
  receipt,
];
for (const f of files) check(`产物存在 ${f}`, fs.existsSync(rel(f)));

const pins = {
  [`${repair}/20261230-P210-needs-repair30-原文定位包.json`]: '4612152a89bdb5ca8101a4e29a901133d361f78be42439d2ea2411d2b048caf2',
  [`${board}/20261230-P210六科首学放行板.json`]: '1a2c44dad2b0069295c12a2c7f94535e90641cdcf938dce1dbf70591bc7121f2',
  [`${iface}/20261230-P200-P209接口协作索引.json`]: '738a2b530e317c1a8ba27b4524fb135522c4fadee0dc7e7f1b3d9079c65365bc',
  [`${adopt}/adopt-five-subject-patch.mjs`]: 'ce66499043c685f4d265d41d28fe7e948a2197dafee51665001ec8a49d3e16a8',
  '回执/P-208/stage-pack.example.v0.1.json': '3000e3e71832e24e0acf5f7fbe39a8d12c053a992d3ab3fcb48644721b8e02cf',
  '回执/P-201/check-today-plan.mjs': '7956c583b1ec4ecb66a7767c294f1b2f86c1985bc90367b86495fd74a89ece41',
};
for (const [f, expected] of Object.entries(pins)) {
  check(`哈希锚点 ${f}`, fs.existsSync(rel(f)) && shaFile(f) === expected, expected.slice(0, 16) + '…');
}

const adoptDir = fs.readdirSync(rel(adopt)).sort();
check('采用工具目录无临时残留', JSON.stringify(adoptDir) === JSON.stringify(['ADOPT-TOOL.md', 'adopt-five-subject-patch.mjs']), adoptDir.join(', '));

const rRepair = run(`${repair}/check-p210-repair-assist.mjs`);
check('repair-assist checker', rRepair.status === 0 && /PASS/.test(rRepair.out), `exit=${rRepair.status} ${rRepair.tail}`);
const rIface = run(`${iface}/check-p200-p209-interface-index.mjs`);
check('interface-index checker', rIface.status === 0 && /PASS/.test(rIface.out), `exit=${rIface.status} ${rIface.tail}`);
const rBoard = run(`${board}/check-p210-release-board.mjs`);
check('release-board checker', rBoard.status === 0 && /PASS/.test(rBoard.out), `exit=${rBoard.status} ${rBoard.tail}`);
const rAdoptCheck = run(`${adopt}/adopt-five-subject-patch.mjs`, ['--check']);
check('adoption --check PENDING 0/2', rAdoptCheck.status === 2 && /P-208: PENDING/.test(rAdoptCheck.out) && /P-201: PENDING/.test(rAdoptCheck.out), `exit=${rAdoptCheck.status} ${rAdoptCheck.tail}`);
const rAdoptSelf = run(`${adopt}/adopt-five-subject-patch.mjs`, ['--self-test=1']);
check('adoption --self-test PASS 13/13', rAdoptSelf.status === 0 && /PASS 13\/13/.test(rAdoptSelf.out), `exit=${rAdoptSelf.status} ${rAdoptSelf.tail}`);

const jRepair = readJson(`${repair}/20261230-P210-needs-repair30-原文定位包.json`);
check('repair-assist 数据 30/30', jRepair.summary?.total === 30 && jRepair.summary?.matched === 30 && jRepair.summary?.unmatched === 0 && jRepair.summary?.previouslyLocated === 28 && jRepair.summary?.newlyLocatedByNormalizedSearch === 2, JSON.stringify(jRepair.summary?.derivedFieldCounts || {}));
check('repair-assist 23 条缺定位候选计数', jRepair.summary?.entriesWithMissingLocator === 23 && jRepair.summary?.derivedFieldCounts?.edition === 2 && jRepair.summary?.derivedFieldCounts?.volume === 23 && jRepair.summary?.derivedFieldCounts?.qNo === 23, `missingLocator=${jRepair.summary?.entriesWithMissingLocator}`);
const jIface = readJson(`${iface}/20261230-P200-P209接口协作索引.json`);
check('interface-index 4 owner / 25 文件', jIface.summary?.owners?.length === 4 && JSON.stringify(jIface.summary?.owners) === JSON.stringify(['P-201', 'P-204', 'P-206', 'P-208']) && jIface.summary?.filesTotal === 25 && jIface.summary?.filesMissing?.length === 0, `entries=${jIface.entries?.length}`);
check('interface-index 所有权提示', /19:40|P-209/.test(String(jIface.ownershipNotice || '')) && /不做 P-209 验收|不写 P-209/.test(String(jIface.ownershipNotice || '')), String(jIface.ownershipNotice || '').slice(0, 80));
const jBoard = readJson(`${board}/20261230-P210六科首学放行板.json`);
const g = jBoard.global || {};
check('release-board 全局 0/6 未放行', g.subjects === 6 && g.landingAccepted === 0 && g.releaseReady === 0 && g.needsRepairTotal === 30 && g.activeObjectiveTotal === 0 && g.activeNonObjectiveTotal === 29, JSON.stringify(g));
check('release-board 修复定位/题卡/今日链', g.repairAssistLocatedTotal === 30 && g.repairAssistMissingLocatorTotal === 23 && g.questionCardProposedRecords === 6 && g.questionCardExamIds === 12 && g.todayChainRehearsal === 'PASS' && g.fiveSubjectAdoption === 'PENDING', `rows=${jBoard.rows?.length}`);

const s200 = readJson(state200);
check('P-200 状态 19:57 续冲', s200.updatedAt === '2026-12-30T19:57:00+08:00' && String(s200.updatedBy).includes('19:46 续冲') && String(s200.nextAction).includes('19:46 续冲'), s200.updatedAt);
check('P-200 focus 已移除 P-209', Array.isArray(s200.focus) && !s200.focus.includes('P-209') && s200.focus.includes('P-210') && s200.focus.includes('P-201') && s200.focus.includes('P-208'), (s200.focus || []).join(','));
check('P-200 lastReceipt 指向本回执', s200.lastReceipt === receipt && fs.existsSync(rel(s200.lastReceipt)), s200.lastReceipt);
check('P-200 notes 追加第五十八接续二十三', String(s200.notes).includes('第五十八接续二十三') && String(s200.notes).includes('原文定位包'), '');
const s210 = readJson(state210);
const rec = s210.readonlyReconcile?.continuation1957;
check('P-210 状态登记 continuation1957', Boolean(rec) && rec.receipt === receipt && rec.repairAssist === `${repair}/20261230-P210-needs-repair30-原文定位包.json` && rec.releaseBoard === `${board}/20261230-P210六科首学放行板.json` && rec.interfaceIndex === `${iface}/20261230-P200-P209接口协作索引.json` && rec.adoptionTool === `${adopt}/adopt-five-subject-patch.mjs`, rec?.receipt || 'missing');
for (const key of ['receipt', 'repairAssist', 'releaseBoard', 'interfaceIndex', 'adoptionTool']) {
  if (rec?.[key]) check(`P-210 登记路径存在 ${key}`, fs.existsSync(rel(rec[key])), rec[key]);
}
check('P-210 notes 追加第五十八接续二十三', String(s210.notes).includes('第五十八接续二十三') && String(s210.updatedBy).includes('19:46 续冲'), '');

log('');
log(`check-p200-continuation-20261230: ${failures.length ? 'FAIL' : 'PASS'} ${passed}/${passed + failures.length}`);
if (failures.length) log(`FAILED: ${failures.join(' ; ')}`);
console.log(lines.join('\n'));
process.exit(failures.length ? 1 : 0);
