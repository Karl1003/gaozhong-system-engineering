import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const workbench = path.resolve(root, '../..');
const rel = (p) => (p.startsWith('content/') ? path.join(workbench, p) : path.join(root, p));
const readJson = (p) => JSON.parse(fs.readFileSync(rel(p), 'utf8'));
const exists = (p) => fs.existsSync(rel(p));
const lines = [];
const failures = [];
let passed = 0;
const log = (s) => lines.push(s);
const check = (label, cond, detail = '') => {
  if (cond) { passed += 1; log(`PASS ${label}${detail ? ` | ${detail}` : ''}`); }
  else { failures.push(label); log(`FAIL ${label}${detail ? ` | ${detail}` : ''}`); }
};
const run = (script, args = [], timeout = 180000) => {
  const r = spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8', timeout, maxBuffer: 32 * 1024 * 1024 });
  const out = `${r.stdout || ''}${r.stderr || ''}`.trim();
  return { exit: r.status, out, textBlocks: Number(out.match(/文本块=(\d+)/)?.[1] || 0), tail: out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(-1)[0] || '' };
};

const base = '回执/P-200/topic-interop-matrix';
const jsonPath = `${base}/20261230-P200专题数据信息能力互通矩阵.json`;
const mdPath = `${base}/20261230-P200专题数据信息能力互通矩阵.md`;
chkFile(jsonPath); chkFile(mdPath);
function chkFile(p) { check(`产物存在 ${p}`, exists(p)); }
const j = readJson(jsonPath);
const md = fs.readFileSync(rel(mdPath), 'utf8');

check('schema 正确', j.schema === 'shouzhong/p200/topic-interop-matrix/v0.1');
check('所有权声明保留 P-209 移交边界', /19:40/.test(j.ownershipNotice || '') && /不做 P-209 验收/.test(j.ownershipNotice || '') && /不写 P-209/.test(j.ownershipNotice || ''), String(j.ownershipNotice || '').slice(0, 60));
check('边界声明只读', /只读/.test(j.boundary || '') && /不写 P-209/.test(j.boundary || ''), '');

const topicIds = j.topics.map((t) => t.id).sort();
check('专题集合 8 个（7 直属/统筹 + P-209 外部）', JSON.stringify(topicIds) === JSON.stringify(['P-201', 'P-203', 'P-204', 'P-205', 'P-206', 'P-208', 'P-209', 'P-210']), topicIds.join(','));
check('统计口径正确', j.summary.topicsTotal === 8 && j.summary.managedTopicsTotal === 7 && j.summary.externalTopicsTotal === 1, `${j.summary.managedTopicsTotal}+${j.summary.externalTopicsTotal}`);
for (const t of j.topics) {
  check(`专题 ${t.id} 状态文件存在`, exists(t.stateFile), t.stateFile);
  check(`专题 ${t.id} 关键产物存在`, t.canonical.length > 0 && t.canonical.every((c) => exists(c.path)), `${t.canonical.length} 项`);
  check(`专题 ${t.id} 能力/依赖/缺口非空`, t.provides.length > 0 && t.consumes.length > 0 && t.gaps.length > 0, '');
}
const p209 = j.topics.find((t) => t.id === 'P-209');
check('P-209 标为外部专题且不归本窗', /外部专题/.test(p209.ownership) && /不写不验收/.test(p209.ownership), p209.ownership);
check('P-209 接口索引 4 owner / 25 文件', j.topics.find((t) => t.id === 'P-209')?.provides.some((s) => /4 owner/.test(s)) && exists('回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json'), '');

check('总线 6 条且编号 B1—B6', j.buses.length === 6 && JSON.stringify(j.buses.map((b) => b.id)) === JSON.stringify(['B1', 'B2', 'B3', 'B4', 'B5', 'B6']), j.buses.map((b) => b.id).join(','));
check('总线证据/阻塞/下一步非空', j.buses.every((b) => b.evidence.length > 0 && b.blockers.length > 0 && b.next.length > 0), '');

check('路由 13 条且编号唯一', j.routes.length === 13 && new Set(j.routes.map((r) => r.id)).size === 13, j.routes.map((r) => r.id).join(','));
const knownNodes = new Set([...j.topics.map((t) => t.id), 'P-200', ...j.externalPartners.map((p) => p.id)]);
check('路由端点均在专题/外部协作方清单内', j.routes.every((r) => knownNodes.has(r.from) && r.to.length > 0 && r.to.every((x) => knownNodes.has(x))), '');
const liveEndReady = j.routes.filter((r) => r.endToEndReady).length;
check('端到端 Ready 0/13 如实记录', j.summary.routesTotal === 13 && j.summary.routesEndToEndReady === 0 && liveEndReady === 0, `recorded=${j.summary.routesEndToEndReady} live=${liveEndReady}`);
const stageCounts = j.routes.reduce((acc, r) => { acc[r.stage] = (acc[r.stage] || 0) + 1; return acc; }, {});
check('路由阶段计数与汇总一致', JSON.stringify(stageCounts) === JSON.stringify(j.summary.routeStages), JSON.stringify(stageCounts));
check('路由证据与阻塞非空', j.routes.every((r) => r.evidence.length > 0 && r.blockers.length > 0), '');
check('P-209 路由 handoff 不计入端到端 Ready', j.routes.find((r) => r.id === 'R12')?.stage === 'handoff-index-ready' && j.routes.find((r) => r.id === 'R12')?.endToEndReady === false, '');

const p205 = readJson('回执/P-205/unitId-targetId-map.v1.1.json');
const statusKey = { 可用: 'available', 待修: 'repair', 待接: 'waiting', 无配套: 'none' };
const count = () => ({ available: 0, repair: 0, waiting: 0, none: 0, total: 0 });
const byUnit = {};
for (const l of p205.links) {
  const u = l.unitId.replace(/-(read|drill|review|lab|tool|graph)$/, '');
  if (!byUnit[u]) byUnit[u] = count();
  byUnit[u][statusKey[l.status]] += 1;
  byUnit[u].total += 1;
}
const whole = count();
for (const l of p205.links) { whole[statusKey[l.status]] += 1; whole.total += 1; }
const sections = ['SX-4-4', 'WL-3-4', 'YW-1-1', 'YY-0-2', 'HX-1-2', 'SW-1-2'];
const six = count();
for (const s of sections) if (byUnit[s]) for (const k of Object.keys(count())) six[k] += byUnit[s][k];
check('P-205 实算全量 64=24/25/1/14', whole.total === 64 && whole.available === 24 && whole.repair === 25 && whole.waiting === 1 && whole.none === 14, JSON.stringify(whole));
check('P-205 实算六节子集 52=21/17/1/13', six.total === 52 && six.available === 21 && six.repair === 17 && six.waiting === 1 && six.none === 13, JSON.stringify(six));
check('矩阵 P-205 全量计数一致', JSON.stringify(j.summary.p205Whole) === JSON.stringify(whole), '');
check('矩阵 P-205 六节子集计数一致', JSON.stringify(j.summary.p205SixSectionSubset) === JSON.stringify(six), '');

const p206Meta = readJson('content/knowledge/exam-structured/meta.json');
const p206Report = readJson('回执/P-206/demo-825-report.json');
check('P-206 manifest 825/7896/1796', p206Meta.totalRecords === 825 && p206Meta.stats?.slices?.total === 7896 && p206Meta.stats?.templateParts === 1796, `${p206Meta.totalRecords}/${p206Meta.stats?.slices?.total}/${p206Meta.stats?.templateParts}`);
check('P-206 六科 819 + unassigned 6 = 825', p206Meta.files.filter((f) => f.name !== 'unassigned.json').reduce((s, f) => s + f.count, 0) === 819 && p206Meta.files.find((f) => f.name === 'unassigned.json')?.count === 6, '');
check('矩阵 P-206 计数一致', j.summary.p206Exam.totalRecords === 825 && j.summary.p206Exam.slices === 7896 && j.summary.p206Exam.templateParts === 1796 && j.summary.p206Exam.textBlocks === 40293 && j.summary.p206Exam.missingPlaceholders === p206Report.missingPlaceholders, JSON.stringify(j.summary.p206Exam));

const p203 = readJson('回执/P-203/sx44-objective-samples-20plus.json');
check('P-203 候选 25 道一致', p203.composition?.total === 25 && p203.items?.length === 25 && p203.status === 'candidate-pending-review' && j.summary.p203Candidates === 25, `${p203.status} items=${p203.items?.length}`);
const p204 = readJson('回执/P-204/check-relearn-path-result.json');
const p204Today = readJson('回执/P-204/check-p204-todayplan-v02-result.json');
check('P-204 回炉结果 89/89 且真实次日未取到', p204.passed === 89 && p204.failed === 0 && p204.total === 89 && /未取到真实次日/.test(String(p204.realNextDay?.evidence || '')) && j.summary.p204Relearn.realNextDay === false, String(p204.realNextDay?.evidence || ''));
check('P-204 todayPlan v0.2 联调 11/11', p204Today.passed === 11 && p204Today.failed === 0 && p204Today.total === 11, '');

const p208 = readJson('回执/P-208/stage-pack.example.v0.1.json');
const scope = p208.scope?.sections || {};
const covered = Object.entries(scope).filter(([, v]) => (v.core?.length || 0) + (v.safe?.length || 0) > 0).map(([k]) => k);
check('P-208 scope 覆盖 SX/WL', JSON.stringify(covered) === JSON.stringify(['SX', 'WL']) && JSON.stringify(j.summary.p208CoveredSections) === JSON.stringify(['SX', 'WL']), covered.join(','));
check('P-208 slice/units/nextUnit 正确', p208.slice?.unitId === 'SX-4-4' && p208.units?.length === 2 && p208.nextUnit?.unitId === 'SX-4-5' && j.summary.p208StagePack.slice === 'SX-4-4' && j.summary.p208StagePack.units === 2 && j.summary.p208StagePack.nextUnit === 'SX-4-5', '');

const board = readJson('回执/P-200/p210-release-board/20261230-P210六科首学放行板.json');
check('六科放行板 6 行', board.rows.length === 6 && j.sixSubjects.length === 6 && j.summary.sixSubjectsTotal === 6, '');
check('六科实算 READY 0/6', board.rows.filter((r) => r.releaseVerdict === 'READY').length === 0 && j.summary.sixSubjectsReady === 0 && j.sixSubjects.every((r) => r.releaseVerdict === 'NOT_READY'), '');
for (const row of j.sixSubjects) {
  const src = board.rows.find((r) => r.projectId === row.projectId);
  check(`六科 ${row.projectId} 行存在`, Boolean(src), row.projectId);
  if (!src) continue;
  const code = src.sectionId.split('-')[0];
  const sc = scope[code] || { core: [], safe: [] };
  const lk = byUnit[src.sectionId] || count();
  check(`六科 ${row.projectId} 节/科对应`, row.sectionId === src.sectionId && row.subjectName === src.subjectName && row.subjectCode === code, `${row.subjectName} ${row.sectionId}`);
  check(`六科 ${row.projectId} P-205 计数一致`, JSON.stringify(row.p205Links) === JSON.stringify({ total: lk.total, available: lk.available, repair: lk.repair, waiting: lk.waiting, none: lk.none }), JSON.stringify(row.p205Links));
  check(`六科 ${row.projectId} P-208 scope 一致`, JSON.stringify(row.p208StagePackScope.core) === JSON.stringify(sc.core || []) && JSON.stringify(row.p208StagePackScope.safe) === JSON.stringify(sc.safe || []), '');
  check(`六科 ${row.projectId} 今日链/证据/题卡一致`, JSON.stringify(row.p201TodayChain) === JSON.stringify(src.todayChain) && row.p203Evidence.activeObjective === src.activeObjective && row.p203Evidence.activeNonObjective === src.activeNonObjective && JSON.stringify(row.p206QuestionCardProposal) === JSON.stringify(src.questionCardProposal), '');
}
check('六科年级映射 P-211—P-216 无缺', new Set(j.sixSubjects.map((r) => r.projectId)).size === 6 && j.sixSubjects.every((r) => /^P-21[1-6]$/.test(r.projectId)), j.sixSubjects.map((r) => r.projectId).join(','));

const p209Index = readJson('回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json');
check('P-209 索引 4 owner / 25 文件 / 0 缺失', p209Index.summary?.owners?.length === 4 && p209Index.summary?.filesTotal === 25 && p209Index.summary?.filesMissing?.length === 0, `${p209Index.summary?.filesTotal}`);

const liveProbes = [
  ['P-201-check', '回执/P-201/check-today-plan.mjs'],
  ['P-205-check', '回执/P-205/check-merged-v1.1.mjs'],
  ['P-206-check', '回执/P-206/check-exam-structured.mjs'],
  ['P-208-check', '回执/P-208/check-stage-pack-v01.mjs'],
  ['P-200-P209-interface-check', '回执/P-200/p200-p209-interface-index/check-p200-p209-interface-index.mjs'],
];
for (const [id, script] of liveProbes) {
  const r = run(script);
  const rec = (j.probes || []).find((p) => p.id === id);
  check(`探针 ${id} live exit 0 且已登记`, r.exit === 0 && rec?.result?.exit === 0, `live=${r.exit} recorded=${rec?.result?.exit}`);
  if (id === 'P-206-check') check('探针 P-206 文本块=40293', r.textBlocks === 40293 && rec?.result?.textBlocks === 40293, `live=${r.textBlocks}`);
}
check('矩阵 probes 全部 exit 0', j.probes.length === 5 && j.probes.every((p) => p.result.exit === 0), j.probes.map((p) => `${p.id}:${p.result.exit}`).join(','));

check('优先级动作 I-01—I-08', j.priorities.length === 8 && JSON.stringify(j.priorities.map((p) => p.id)) === JSON.stringify(['I-01', 'I-02', 'I-03', 'I-04', 'I-05', 'I-06', 'I-07', 'I-08']), '');
check('Markdown 含关键章节与口径', md.includes('## 0. 结论摘要') && md.includes('## 4. 六科首学互通矩阵') && md.includes('## 5. 优先互通动作') && md.includes('端到端 Ready 0/13') && md.includes('P-209') && md.includes('NOT_READY'), '');

log('');
log(`check-p200-topic-interop-matrix: ${failures.length ? 'FAIL' : 'PASS'} ${passed}/${passed + failures.length}`);
if (failures.length) log(`FAILED: ${failures.join(' ; ')}`);
console.log(lines.join('\n'));
process.exit(failures.length ? 1 : 0);
