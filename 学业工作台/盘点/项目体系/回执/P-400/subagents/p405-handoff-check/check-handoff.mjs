// P-405 G1—G6 移交单 21 项现状核对（p405-handoff-check）——只读。
// 用法：node check-handoff.mjs（cwd 任意；路径自推）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../'); // 学业工作台
const repo = path.resolve(root, '..');
const rd = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null);
const out = { date: '2026-12-29', items: [] };

const decision = rd(path.join(repo, '本地AGENTS/决策台账.md')) || '';
const cases = rd(path.join(root, '法/下位法/法条空转案例台账.md')) || '';
const rulings = rd(path.join(root, '法/下位法/裁定台账.md')) || '';
const patches = rd(path.join(root, '法/下位法/补丁登记.md')) || '';
const reg = rd(path.join(root, '法/下位法/工程法登记表.md')) || '';
const state = JSON.parse(rd(path.join(root, '盘点/项目体系/状态/P-405.json')) || '{}');
const dispatch = rd(path.join(root, '盘点/项目体系/调度/P-405.md')) || '';
const checkScript = rd(path.join(root, '法/执行器/留痕检查.mjs'));
const selfcheck = rd(path.join(root, '法/执行器/合宪自检.mjs')) || '';
const audit = rd(path.join(root, '法/执行器/首复审-20261208/首复审审计.py')) || '';
const receiptDir = fs.existsSync(path.join(root, '盘点/项目体系/回执/P-405'));
const caseTitles = [...cases.matchAll(/^### 案例 (\d+)｜/gm)].map((m) => +m[1]);
const caseMax = caseTitles.length ? Math.max(...caseTitles) : 0;

const add = (id, title, landed, evidence) => out.items.push({ id, title, landed, evidence });

add('H-01', '决策台账字段模板', /- 字段模板/.test(decision), `决策台账含「字段模板」=${/- 字段模板/.test(decision)}`);
add('H-02', '模板生效日', /生效日：\d{4}-\d{2}-\d{2}/.test(decision), `含生效日=${/生效日：\d{4}-\d{2}-\d{2}/.test(decision)}`);
add('H-03', '旧条目不回改 vs T-02 裁定', /旧条目/.test(decision) && /裁定/.test(decision), '未见 owner 裁定句');
add('H-04', '案例 24—29 补登', caseMax >= 24, `案例最大编号=${caseMax}`);
add('H-05', '状态块例数同步', !/5 组 23 例/.test(cases), `状态块仍「5 组 23 例」=${/5 组 23 例/.test(cases)}`);
add('H-06', '登记表补记（案例数）', /补记十一/.test(reg), `登记表补记止于十=${/补记十/.test(reg) && !/补记十一/.test(reg)}`);
add('H-07', '决策台账回填案例编号', /案例编号/.test(decision), `决策台账含「案例编号」=${/案例编号/.test(decision)}`);
add('H-08', '裁定台账方案 A/B', /H1/.test(rulings.split('\n').slice(0, 12).join('\n')), '裁定台账头部未见 H1 注记');
const rulingRows = [...rulings.matchAll(/^\| (R-\d{8}-\d{3}) \|/gm)].map((m) => m[1]);
add('H-09', 'H1 裁定单/台账行', rulingRows.length > 2, `裁定台账行数=${rulingRows.length}（${rulingRows.join(',')}）`);
add('H-10', '登记表补记（裁定单）', /补记十一/.test(reg), '未见新补记');
add('H-11', '补丁登记加「谁清理」列', /\|.*谁清理.*\|/.test(patches), `表头含「谁清理」=${/\|.*谁清理.*\|/.test(patches)}`);
add('H-12', '补丁/待修瑕疵类别口径', /类别/.test(patches), `补丁登记含「类别」=${/类别/.test(patches)}`);
add('H-13', '补丁候选行/重复条件', /P-02/.test(patches), `补丁登记含 P-02=${/P-02/.test(patches)}`);
add('H-14', '首复审审计 _need 4→5', /"谁清理"/.test(audit), `_need 含「谁清理」=${/"谁清理"/.test(audit)}`);
add('H-15', '状态/P-405.json status/updatedBy', state.status !== '待命' && state.updatedBy !== 'init', `status=${state.status} updatedBy=${state.updatedBy}`);
add('H-16', 'workItems E01—E04 回写', (state.workItems || []).every((w) => w.status !== '待启动'), `workItems=${(state.workItems || []).map((w) => w.status).join('/')}`);
add('H-17', 'lastReceipt', !!state.lastReceipt, `lastReceipt=${state.lastReceipt}`);
add('H-18', '回执/P-405/ 目录', receiptDir, `存在=${receiptDir}`);
add('H-19', '留痕检查.mjs', !!checkScript, `存在=${!!checkScript}`);
add('H-20', '退出码统一口径', /退出码/.test(audit) || /退出码/.test(selfcheck), '未见统一口径注释');
add('H-21', '总装闸门登记提案', false, '未见总装提案落痕（本轮只读未查提案目录全量）');

const landed = out.items.filter((i) => i.landed).length;
out.summary = {
  total: out.items.length, landed, notLanded: out.items.length - landed,
  caseMax, caseTitles: caseTitles.length,
  patchesLines: patches.split('\n').length,
  stateStatus: state.status, stateUpdatedBy: state.updatedBy, stateLastReceipt: state.lastReceipt,
  hasLianhenScript: !!checkScript,
  selfcheckDuplicateBranch: (selfcheck.match(/不设固定禁词表/g) || []).length >= 2,
  auditNeed: (audit.match(/_need = \[(.*?)\]/) || [])[1] || null,
  dispatchHasOverride: /待命/.test(dispatch),
};
console.log(JSON.stringify(out, null, 2));
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify(out, null, 2));
