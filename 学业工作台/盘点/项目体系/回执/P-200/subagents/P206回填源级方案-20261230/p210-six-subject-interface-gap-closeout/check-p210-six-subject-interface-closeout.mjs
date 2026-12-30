import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const jsonFile = path.join(here, 'p210-six-subject-interface-gap-closeout.json');
const mdFile = path.join(here, 'p210-six-subject-interface-gap-closeout.md');

function findUp(start, marker) {
  let cur = start;
  while (true) {
    if (fs.existsSync(path.join(cur, marker))) return cur;
    const up = path.dirname(cur);
    if (up === cur) return null;
    cur = up;
  }
}

const PROJ = findUp(here, '状态/P-210.json');
const WS = findUp(here, 'content/learning/question-map.json');

let passed = 0;
const failures = [];
function check(name, cond, detail = '') {
  if (cond) {
    passed += 1;
  } else {
    failures.push(detail ? `${name}: ${detail}` : name);
  }
}
function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}
function existsRel(rel) {
  return fs.existsSync(path.join(PROJ, rel)) || fs.existsSync(path.join(WS, rel));
}
function readRel(rel) {
  const a = path.join(PROJ, rel);
  const b = path.join(WS, rel);
  return readJson(fs.existsSync(a) ? a : b);
}
function countBy(arr, key) {
  const out = {};
  for (const x of arr) out[x[key]] = (out[x[key]] || 0) + 1;
  return out;
}
function runNode(rel, expectText) {
  const r = spawnSync(process.execPath, [rel], { cwd: PROJ, encoding: 'utf8', timeout: 120000 });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  check(`命令 ${rel} exit=0`, r.status === 0, `exit=${r.status} ${out.slice(0, 200)}`);
  if (expectText) check(`命令 ${rel} 输出含 ${expectText}`, out.includes(expectText), out.slice(0, 200));
  return out;
}

check('定位项目体系目录', Boolean(PROJ), '未找到 状态/P-210.json');
check('定位学业工作台目录', Boolean(WS), '未找到 content/learning/question-map.json');
if (!PROJ || !WS) {
  console.error(`FAIL\n${failures.join('\n')}`);
  process.exit(1);
}

const doc = readJson(jsonFile);
const md = fs.readFileSync(mdFile, 'utf8').replace(/^\uFEFF/, '');

check('JSON schema', doc.schema === 'shouzhong/p200/p210-six-subject-interface-gap-closeout/v1', String(doc.schema));
check('JSON date', doc.date === '2026-12-30', String(doc.date));
check('状态三值图例', ['已闭', '可闭', '外部待闭'].every(k => doc.statusLegend && typeof doc.statusLegend[k] === 'string' && doc.statusLegend[k].length > 0));
check('六科数量', Array.isArray(doc.subjects) && doc.subjects.length === 6, `len=${doc.subjects?.length}`);

const expected = [
  { projectId: 'P-211', sectionId: 'YW-1-1', subject: 'YW', firstMode: '只读样板', qm: { total: 0, active: 0, needsRepair: 0 }, links: { total: 4, 可用: 1, 待修: 0, 待接: 0, 无配套: 3 } },
  { projectId: 'P-212', sectionId: 'SX-4-4', subject: 'SX', firstMode: '运行样板', qm: { total: 38, active: 29, needsRepair: 9 }, links: { total: 5, 可用: 2, 待修: 2, 待接: 1, 无配套: 0 } },
  { projectId: 'P-213', sectionId: 'YY-0-2', subject: 'YY', firstMode: '只读样板', qm: { total: 0, active: 0, needsRepair: 0 }, links: { total: 4, 可用: 0, 待修: 0, 待接: 0, 无配套: 4 } },
  { projectId: 'P-214', sectionId: 'WL-3-4', subject: 'WL', firstMode: '运行样板', qm: { total: 7, active: 0, needsRepair: 7 }, links: { total: 10, 可用: 3, 待修: 4, 待接: 0, 无配套: 3 } },
  { projectId: 'P-215', sectionId: 'HX-1-2', subject: 'HX', firstMode: '只读样板', qm: { total: 9, active: 0, needsRepair: 9 }, links: { total: 16, 可用: 9, 待修: 6, 待接: 0, 无配套: 1 } },
  { projectId: 'P-216', sectionId: 'SW-1-2', subject: 'SW', firstMode: '只读样板', qm: { total: 5, active: 0, needsRepair: 5 }, links: { total: 13, 可用: 6, 待修: 5, 待接: 0, 无配套: 2 } }
];

const ifaceDefs = [
  { key: 'today', label: '今日' },
  { key: 'learningSection', label: '学习节' },
  { key: 'evidence', label: '证据' },
  { key: 'review', label: '回炉' }
];

const runOutputs = {};
runOutputs.p206 = runNode('回执/P-206/check-exam-structured.mjs', 'PASS（通过 60 / 共 60，失败 0）');
runOutputs.p201 = runNode('回执/P-201/check-today-plan.mjs', 'PASS');
runOutputs.p208 = runNode('回执/P-208/check-stage-pack-v01.mjs', 'PASS');
runOutputs.runCards = runNode('回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/check-run-cards.mjs', 'PASS');
runOutputs.iface = runNode('回执/P-200/check-p210-interface-closeout.mjs', 'PASS');

const p201Example = readRel('回执/P-201/todayPlan.example.json');
const stage = readRel('回执/P-208/stage-pack.example.v0.1.json');
const p205 = readRel('回执/P-205/unitId-targetId-map.v1.1.json');
const qm = readRel('content/learning/question-map.json');
const ifaceCloseout = readRel('回执/P-200/proposals/20261230-P210六科接口单收口.json');
const proposal = readRel('回执/P-200/proposals/20261230-P210题卡映射建议-草案.json');
const meta = readRel('content/knowledge/exam-structured/meta.json');

check('P-201 v0.4 契约存在', existsRel('回执/P-201/todayPlan-contract-v0.4.md'));
check('todayPlan 示例仅含 SX-4-4', Array.isArray(p201Example.items) && p201Example.items.length === 2 && p201Example.items.every(it => it.unitId === 'SX-4-4') && p201Example.items.reduce((n, it) => n + Number(it.minutes), 0) === 30);
check('P-208 scope 仅 SX/WL', stage.scope && Array.isArray(stage.scope.sections.SX?.core) && stage.scope.sections.SX.core.includes('SX-4-4') && stage.scope.sections.WL?.core?.includes('WL-3-4') && stage.scope.sections.HX?.core?.length === 0 && stage.scope.sections.SW?.core?.length === 0 && !('YW' in stage.scope.sections) && !('YY' in stage.scope.sections));
check('P-208 weekPlan 仅 SX-4-4', Array.isArray(stage.weekPlan) && stage.weekPlan.length === 1 && JSON.stringify(stage.weekPlan[0].units) === JSON.stringify(['SX-4-4']));
check('P-208 slice=SX-4-4', stage.slice && stage.slice.unitId === 'SX-4-4');

// P-205 formal v1.1 map
const p205ByUnit = {};
for (const l of p205.links || []) {
  const u = l.unitId;
  if (!p205ByUnit[u]) p205ByUnit[u] = { total: 0, 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
  p205ByUnit[u].total += 1;
  if (p205ByUnit[u][l.status] !== undefined) p205ByUnit[u][l.status] += 1;
}
check('P-205 v1.1 version/links 64', p205.version === 'v1.1' && (p205.links || []).length === 64, `version=${p205.version} links=${p205.links?.length}`);

// question-map counts
const qmBySec = {};
for (const e of qm.entries || []) {
  const s = e.secId;
  if (!qmBySec[s]) qmBySec[s] = { total: 0, active: 0, needsRepair: 0 };
  qmBySec[s].total += 1;
  if (e.status === 'active') qmBySec[s].active += 1;
  if (e.status === 'needs-repair') qmBySec[s].needsRepair += 1;
}

// quarantine samples
const deepen = readRel('content/quarantine/quiz/deepen-KK.v1.json');
const yyQuiz = readRel('content/quarantine/quiz/quiz.json');

// exam structured records
const examDir = path.join(WS, 'content/knowledge/exam-structured');
const dataFiles = fs.readdirSync(examDir).filter(f => f.endsWith('.json') && !['meta.json', 'schema.v0.2.json'].includes(f));
const examRecords = [];
let linkageHitFiles = 0;
for (const f of dataFiles) {
  const raw = fs.readFileSync(path.join(examDir, f), 'utf8').replace(/^\uFEFF/, '');
  if (/questionId|sectionId|questionRef|examIds|questionCardMap/.test(raw)) linkageHitFiles += 1;
  const j = JSON.parse(raw);
  if (Array.isArray(j.records)) examRecords.push(...j.records);
}
const linkageFields = ['questionId', 'sectionId', 'questionRef', 'examIds', 'questionCardMap'];
const recordsWithLinkage = examRecords.filter(r => {
  if (linkageFields.some(k => k in r)) return true;
  if (r.fields && typeof r.fields === 'object' && linkageFields.some(k => k in r.fields)) return true;
  if (r.source && typeof r.source === 'object' && linkageFields.some(k => k in r.source)) return true;
  return false;
}).length;
const recordBySubject = countBy(examRecords, 'subject');
const recordById = new Map(examRecords.map(r => [r.id, r]));

check('P-206 meta exit 输出含关键统计', runOutputs.p206.includes('records=825') && runOutputs.p206.includes('slices=7896') && runOutputs.p206.includes('templateParts=1796') && runOutputs.p206.includes('文本块=40293'), runOutputs.p206.slice(-200));
check('P-206 meta extractorVersion=v0.3', meta.extractorVersion === 'v0.3', String(meta.extractorVersion));
check('P-206 meta totalRecords=825', meta.totalRecords === 825 && meta.stats.total === 825, `${meta.totalRecords}/${meta.stats?.total}`);
check('P-206 meta slices=7896/templateParts=1796/stepsSingle=99', meta.stats.slices.total === 7896 && meta.stats.templateParts === 1796 && meta.stats.stepsSingle === 99, JSON.stringify(meta.stats));
check('P-206 meta maxSlice=118/over120=0', meta.stats.maxSlice.length === 118 && meta.stats.over120 === 0, JSON.stringify(meta.stats.maxSlice));
check('P-206 meta hashes 与文档一致', meta.schemaSha256 === 'a0a36443f816beb58cc81e854fdd56787debc19c4a37e73d4846873de11d304a');

const metaBytes = fs.readFileSync(path.join(examDir, 'meta.json'));
const { createHash } = await import('node:crypto');
const metaSha = createHash('sha256').update(metaBytes).digest('hex');
check('P-206 meta sha256 与清单一致', metaSha === doc.examChainVerification.meta.metaSha256, `${metaSha} vs ${doc.examChainVerification.meta.metaSha256}`);

check('P-206 记录总数 825', examRecords.length === 825, `len=${examRecords.length}`);
check('P-206 分科记录数一致', recordBySubject.语文 === 46 && recordBySubject.数学 === 76 && recordBySubject.英语 === 68 && recordBySubject.物理 === 363 && recordBySubject.化学 === 15 && recordBySubject.生物 === 251 && recordBySubject.未分科 === 6, JSON.stringify(recordBySubject));
check('P-206 exam-structured 无 questionId/sectionId/questionRef/examIds/questionCardMap 字段', recordsWithLinkage === 0 && linkageHitFiles === 0, `records=${recordsWithLinkage} files=${linkageHitFiles}`);
check('P-206 无 question-card-map.json 文件', !fs.existsSync(path.join(examDir, 'question-card-map.json')));
function walk(dir) {
  let out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out = out.concat(walk(p));
    else out.push(p);
  }
  return out;
}
const mapLike = walk(path.join(WS, 'content/knowledge')).filter(p => /question.*card.*map|exam.*card.*map/i.test(path.basename(p)));
check('content/knowledge 下无题卡映射文件', mapLike.length === 0, mapLike.join(','));

const allCandidates = (proposal.sections || []).flatMap(s => (s.candidates || []).map(c => ({ ...c, sectionId: s.sectionId, subject: s.subject })));
check('题卡映射候选 12 条（6 主 6 副）', allCandidates.length === 12 && allCandidates.filter(c => c.role === 'primary').length === 6, `len=${allCandidates.length}`);
let examplesMissing = 0;
let primaryExamplesMissing = 0;
let reviewPending = 0;
let cardMatchFail = 0;
for (const c of allCandidates) {
  const r = recordById.get(c.examId);
  if (!r) { cardMatchFail += 1; continue; }
  if (r.cardId !== c.cardId || r.name !== c.name) cardMatchFail += 1;
  if (r.reviewStatus === '待核') reviewPending += 1;
  const ex = Array.isArray(r.fields?.examples) ? r.fields.examples.length : 0;
  if (ex === 0) {
    examplesMissing += 1;
    if (c.role === 'primary') primaryExamplesMissing += 1;
  }
}
check('12 候选均存在于 exam-structured 且 cardId/name 匹配', cardMatchFail === 0, `fail=${cardMatchFail}`);
check('12 候选 reviewStatus 全部待核', reviewPending === 12, `pending=${reviewPending}`);
check('候选 examples 缺失=6 / 主卡缺失=3', examplesMissing === 6 && primaryExamplesMissing === 3, `missing=${examplesMissing}/${primaryExamplesMissing}`);
check('JSON 候选统计一致', doc.examChainVerification.candidateMappings.total === 12 && doc.examChainVerification.candidateMappings.confirmed === 0 && doc.examChainVerification.candidateMappings.examplesMissing === 6 && doc.examChainVerification.candidateMappings.primaryExamplesMissing === 3);
check('examChain 直接命中 0/6', doc.examChainVerification.linkageCheck.directHitNow === '0/6' && doc.examChainVerification.linkageCheck.recordsWithAnyLinkageField === 0 && doc.examChainVerification.linkageCheck.questionCardMapFileExists === false);

// per-subject checks
const cellStatusCounts = { 已闭: 0, 可闭: 0, 外部待闭: 0 };
const byInterface = { today: { 已闭: 0, 可闭: 0, 外部待闭: 0 }, learningSection: { 已闭: 0, 可闭: 0, 外部待闭: 0 }, evidence: { 已闭: 0, 可闭: 0, 外部待闭: 0 }, review: { 已闭: 0, 可闭: 0, 外部待闭: 0 } };
const allIds = new Set();
const expectedExamBySection = new Map((doc.examChainVerification.perSubject || []).map(x => [x.sectionId, x]));
const closeoutBySection = new Map((ifaceCloseout.sections || []).map(s => [s.sectionId, s]));

for (let i = 0; i < expected.length; i++) {
  const exp = expected[i];
  const s = doc.subjects[i];
  check(`${exp.sectionId} 顺序`, s && s.projectId === exp.projectId && s.sectionId === exp.sectionId && s.subject === exp.subject, JSON.stringify({ p: s?.projectId, sec: s?.sectionId }));
  if (!s) continue;

  const st = readJson(path.join(PROJ, `状态/${s.projectId}.json`));
  const wi = Array.isArray(st.workItems) ? st.workItems : Object.values(st.workItems || {});
  check(`${s.sectionId} 状态文件一致`, st.status === s.state.status && st.updatedAt === s.state.updatedAt && s.state.workItemsStatus === '全部待启动' && wi.length > 0 && wi.every(x => x.status === '待启动'), `st=${st.status}/${st.updatedAt}`);
  check(`${s.sectionId} 首棒回执存在`, existsRel(s.firstRun.receipt) && existsRel(s.runCardDraft));
  check(`${s.sectionId} 首棒模式`, s.firstRun.mode === exp.firstMode, `${s.firstRun.mode} vs ${exp.firstMode}`);
  check(`${s.sectionId} 首棒检验脚本存在`, existsRel(s.firstRun.checkCommand.replace(/^node\s+/, '').split(/\s+/)[0]), s.firstRun.checkCommand);

  const cardText = fs.readFileSync(path.join(PROJ, s.runCardDraft), 'utf8');
  check(`${s.sectionId} 运行卡字段`, ['## 标识', '## evidence', '## gaps', '## 运行路径', '## 待补清单'].every(h => cardText.includes(h)) && cardText.includes(s.sectionId), '运行卡缺少关键段');

  // question-map counts
  const qc = qmBySec[s.sectionId] || { total: 0, active: 0, needsRepair: 0 };
  check(`${s.sectionId} question-map 计数`, JSON.stringify(qc) === JSON.stringify(exp.qm) && JSON.stringify(s.questionMap) === JSON.stringify(exp.qm), JSON.stringify({ qc, s: s.questionMap }));

  // sample verification
  if (s.sample.source.includes('deepen-KK')) {
    const item = deepen.items[s.sample.index];
    check(`${s.sectionId} 样例题在 deepen-KK items[${s.sample.index}] 且 title 一致`, item && deepen.items.length > s.sample.index && item.title === s.sample.title, item?.title);
    check(`${s.sectionId} 样例题命中 question-map 0 条`, (qm.entries || []).filter(e => e.id === `${s.sample.questionId}`).length === 0);
  } else if (s.sample.questionId === 'QJ-YY-YD-002-01') {
    const hit = (yyQuiz.questions || []).find(q => q.no === s.sample.questionId);
    check(`${s.sectionId} 样例题在 quarantine quiz.json`, Boolean(hit) && String(hit.q).includes('First Impressions'), hit?.q?.slice(0, 80));
    check(`${s.sectionId} 样例题不在 question-map`, !(qm.entries || []).some(e => e.id === s.sample.questionId));
  } else {
    const ent = (qm.entries || []).find(e => e.id === s.sample.questionId);
    const wantStatus = s.sectionId === 'SX-4-4' ? 'active' : 'needs-repair';
    check(`${s.sectionId} 样例题在 question-map 且状态=${wantStatus}`, Boolean(ent) && ent.status === wantStatus, ent?.status);
    if (s.sectionId === 'WL-3-4') {
      check('WL 样板题 defects=missing-answer/missing-solution', Array.isArray(ent?.statusDefects) && ent.statusDefects.includes('missing-answer') && ent.statusDefects.includes('missing-solution'), JSON.stringify(ent?.statusDefects));
    }
  }

  // links count via P-205
  const act = p205ByUnit[s.sectionId] || { total: 0, 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
  check(`${s.sectionId} links 与 P-205 v1.1 一致`, JSON.stringify(act) === JSON.stringify(exp.links) && JSON.stringify(s.links) === JSON.stringify(exp.links), JSON.stringify({ act, s: s.links }));

  // gaps from existing interface closeout
  const co = closeoutBySection.get(s.sectionId);
  const coGapIds = (co?.gaps || []).map(g => g.id).sort();
  const ourGapIds = (s.gaps || []).map(g => g.id).sort();
  check(`${s.sectionId} gaps 与既有接口单一致`, JSON.stringify(coGapIds) === JSON.stringify(ourGapIds), JSON.stringify({ coGapIds, ourGapIds }));

  // exam chain consistency
  const expExam = expectedExamBySection.get(s.sectionId);
  const subCands = (proposal.sections || []).find(x => x.sectionId === s.sectionId)?.candidates?.map(c => c.examId) || [];
  check(`${s.sectionId} examChain perSubject 与候选一致`, Boolean(expExam) && expExam.projectId === s.projectId && expExam.confirmed === false && expExam.usableAfterBackfill === false && expExam.status === '外部待闭' && JSON.stringify(expExam.candidates) === JSON.stringify(subCands), JSON.stringify(expExam));
  check(`${s.sectionId} 科目 examChain 未通`, s.examChain && s.examChain.status === '外部待闭' && s.examChain.confirmed === false && s.examChain.usableAfterBackfill === false && s.examChain.directHitNow === false && JSON.stringify(s.examChain.candidates) === JSON.stringify(subCands), JSON.stringify(s.examChain));

  // interfaces
  const ifaceKeys = Object.keys(s.interfaces || {});
  check(`${s.sectionId} 四接口齐`, ifaceKeys.length === 4 && ifaceDefs.every(d => s.interfaces[d.key]), ifaceKeys.join(','));
  for (const d of ifaceDefs) {
    const cell = s.interfaces[d.key];
    if (!cell) continue;
    check(`${s.sectionId}.${d.key} label/status 合法`, cell.label === d.label && ['已闭', '可闭', '外部待闭'].includes(cell.status), `${cell.label}/${cell.status}`);
    const ep = cell.externalPending || [];
    const expectedStatus = ep.some(x => x.gapType === 'interface') ? '外部待闭' : ((cell.closable || []).length > 0 ? '可闭' : ((cell.closed || []).length > 0 ? '已闭' : '外部待闭'));
    check(`${s.sectionId}.${d.key} status 与规则一致`, cell.status === expectedStatus, `got=${cell.status} expected=${expectedStatus}`);
    cellStatusCounts[cell.status] = (cellStatusCounts[cell.status] || 0) + 1;
    byInterface[d.key][cell.status] = (byInterface[d.key][cell.status] || 0) + 1;

    check(`${s.sectionId}.${d.key} 最小接口单非空`, Array.isArray(cell.minimalInterfaceOrders) && cell.minimalInterfaceOrders.length >= 1);
    for (const listName of ['closed', 'closable', 'externalPending', 'minimalInterfaceOrders']) {
      for (const item of cell[listName] || []) {
        check(`${s.sectionId}.${d.key}.${listName} item 有 id`, typeof item.id === 'string' && item.id.length > 0);
        if (item.id) {
          check(`ID 唯一 ${item.id}`, !allIds.has(item.id), item.id);
          allIds.add(item.id);
        }
        if (listName === 'closed' || listName === 'closable') {
          if (item.path && !item.path.startsWith('本文件')) check(`路径存在 ${item.id}`, existsRel(item.path), item.path);
        }
        if (listName === 'externalPending') check(`owner 存在 ${item.id}`, typeof item.owner === 'string' && item.owner.trim().length > 0 && typeof item.gapType === 'string');
        if (listName === 'minimalInterfaceOrders') check(`接口单字段齐 ${item.id}`, Boolean(item.owner && item.request && item.expectedArtifact && item.acceptanceCommand && item.acceptanceCriteria));
      }
    }
    check(`${s.sectionId}.${d.key} 有结论说明`, typeof cell.statusReason === 'string' && cell.statusReason.length > 10);
  }

  // MD per subject statuses table
  const mdHead = `### 3.${i + 1} ${s.projectId}`;
  const start = md.indexOf(mdHead);
  const next = md.indexOf('\n### ', start + mdHead.length);
  const seg = start >= 0 ? md.slice(start, next === -1 ? md.length : next) : '';
  check(`${s.sectionId} MD 有本科明细`, seg.includes(s.sectionId) && seg.includes(s.subjectName), mdHead);
  for (const d of ifaceDefs) {
    check(`${s.sectionId} MD ${d.label} 状态行`, seg.includes(`| ${d.label} | ${s.interfaces[d.key].status} |`), `${d.label}/${s.interfaces[d.key].status}`);
  }
}

// summary consistency
check('摘要 cell 总数 24', doc.summary.interfaceCells === 24 && doc.summary.subjects === 6);
check('摘要 cellStatusCounts 回算一致', JSON.stringify(doc.summary.cellStatusCounts) === JSON.stringify({ 已闭: cellStatusCounts.已闭, 可闭: cellStatusCounts.可闭, 外部待闭: cellStatusCounts.外部待闭 }), JSON.stringify({ actual: cellStatusCounts, doc: doc.summary.cellStatusCounts }));
for (const d of ifaceDefs) {
  check(`摘要 byInterface.${d.key} 回算一致`, JSON.stringify(doc.summary.byInterface[d.key]) === JSON.stringify(byInterface[d.key]), JSON.stringify({ actual: byInterface[d.key], doc: doc.summary.byInterface[d.key] }));
}
check('摘要 已闭1/可闭6/外部待闭17', cellStatusCounts.已闭 === 1 && cellStatusCounts.可闭 === 6 && cellStatusCounts.外部待闭 === 17, JSON.stringify(cellStatusCounts));
check('摘要 examChain 未通 0/6', doc.summary.examChainConfirmed === 0 && doc.summary.examChainTotal === 6 && doc.summary.examChainUsableAfterBackfill === 0 && doc.summary.objectivelyUsableEvidenceSubjects === 0 && doc.summary.realNextDayReadySubjects === 0);
check('无科目 examChain 写成已通/可用', doc.subjects.every(s => s.examChain.status === '外部待闭' && s.examChain.confirmed === false && s.examChain.usableAfterBackfill === false));

// MD global checks
check('MD 含标题与关键结论', md.includes('# P-210 六科') && md.includes('0/6 未通') && md.includes('不得写成已通') && md.includes('PASS（通过 60 / 共 60，失败 0）'));
check('MD 含六科项目 id/节 id', expected.every(e => md.includes(e.projectId) && md.includes(e.sectionId)));
check('MD 含三类状态词', ['已闭', '可闭', '外部待闭'].every(k => md.includes(k)));

if (failures.length > 0) {
  console.error(`check-p210-six-subject-interface-closeout: FAIL（通过 ${passed} / 共 ${passed + failures.length}，失败 ${failures.length}）`);
  for (const f of failures) console.error(`- ${f}`);
  process.exit(1);
}

console.log(`check-p210-six-subject-interface-closeout: PASS（通过 ${passed} / 共 ${passed}，失败 0）`);
console.log(`subjects=6 cells=24 status=已闭:1 可闭:6 外部待闭:17`);
console.log(`examChain: PASS 60/60 records=825 slices=7896 templateParts=1796 stepsSingle=99 textBlock=40293; linkageFields=0; questionCardMapFile=false; confirmed=0/6 (未通)`);
console.log(`P-206 回填后六科 exam chain 仍全部为外部待闭；无 questionId 映射不得写成已通`);