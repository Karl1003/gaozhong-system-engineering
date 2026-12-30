import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJ = path.resolve(__dirname, '../../../../..');
const WS = path.resolve(PROJ, '../..');
const SELF_JSON = path.join(__dirname, 'p210-external-gap-owner-requests.json');
const SELF_MD = path.join(__dirname, 'p210-external-gap-owner-requests.md');

const closeoutRel = '回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/p210-six-subject-interface-gap-closeout.json';
const closeoutMdRel = '回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/p210-six-subject-interface-gap-closeout.md';
const proposalRel = '回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md';

let pass = 0;
let fail = 0;
const failures = [];

function check(cond, label, detail = '') {
  if (cond) {
    pass += 1;
    console.log(`PASS ${label}${detail ? ' :: ' + detail : ''}`);
  } else {
    fail += 1;
    const msg = `${label}${detail ? ' :: ' + detail : ''}`;
    failures.push(msg);
    console.log(`FAIL ${msg}`);
  }
}

function resolvePath(p) {
  if (p.startsWith('content/')) return path.join(WS, p);
  return path.join(PROJ, p);
}

function exists(p) {
  return fs.existsSync(resolvePath(p));
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function norm(s) {
  return String(s || '').replace(/\s+/g, '');
}

function tokens(s) {
  return [...new Set(String(s || '').match(/P-\d{3}/g) || [])];
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const doc = readJson(SELF_JSON);
const closeout = readJson(resolvePath(closeoutRel));
const md = fs.readFileSync(SELF_MD, 'utf8');
const projectTotal = readJson(resolvePath('项目总表.json'));

console.log(`INFO PROJ=${PROJ}`);
console.log(`INFO WS=${WS}`);
console.log(`INFO selfJsonSha256=${sha256(SELF_JSON)}`);
console.log(`INFO selfMdSha256=${sha256(SELF_MD)}`);
console.log(`INFO closeoutJsonSha256=${sha256(resolvePath(closeoutRel))}`);

check(doc.schema === 'shouzhong/p200/p210-external-gap-owner-requests/v1', 'JSON schema exact');
check(doc.date === '2026-12-30', 'JSON date 2026-12-30');
check(typeof doc.window === 'string' && doc.window.includes('17'), 'JSON window mentions 17 cells');
check(doc.status.includes('只读') && doc.status.includes('不改'), 'JSON status declares read-only draft');

check(closeout.schema === 'shouzhong/p200/p210-six-subject-interface-gap-closeout/v1', 'closeout schema exact');
check(closeout.date === '2026-12-30', 'closeout date matches');
check(closeout.summary.cellStatusCounts['外部待闭'] === 17, 'closeout summary externalPending=17');
check(closeout.summary.byInterface.today['外部待闭'] === 5, 'closeout today externalPending=5');
check(closeout.summary.byInterface.evidence['外部待闭'] === 6, 'closeout evidence externalPending=6');
check(closeout.summary.byInterface.review['外部待闭'] === 6, 'closeout review externalPending=6');
check(closeout.summary.examChainConfirmed === 0 && closeout.summary.examChainTotal === 6, 'closeout examChainConfirmed 0/6');
check(closeout.summary.examChainUsableAfterBackfill === 0, 'closeout examChainUsableAfterBackfill=0');

check(exists(closeoutRel), 'source closeout JSON exists');
check(exists(closeoutMdRel), 'source closeout MD exists');
check(exists(proposalRel), 'formal proposal exists');
check(fs.statSync(resolvePath(proposalRel)).size > 0, 'formal proposal non-empty');
check(doc.source.closeoutJson === closeoutRel, 'doc.source.closeoutJson exact');
check(doc.source.closeoutMd === closeoutMdRel, 'doc.source.closeoutMd exact');
check(doc.source.formalProposal === proposalRel, 'doc.source.formalProposal exact');
check(doc.source.projectTotal === '项目总表.json', 'doc.source.projectTotal exact');
check(projectTotal.schema === doc.source.projectTotalSchema, 'project total schema matches');
check(projectTotal.version === doc.source.projectTotalVersion, 'project total version matches');
check(projectTotal.date === doc.source.projectTotalDate, 'project total date matches');

check(Array.isArray(doc.ownerGroups) && doc.ownerGroups.length === 4, '4 owner groups');
const cells = doc.ownerGroups.flatMap(g => g.cells.map(c => ({ ...c, _group: g.ownerGroupId })));
check(cells.length === 17, '17 owner-request cells');
const ifIds = cells.map(c => c.ifId);
check(new Set(ifIds).size === 17, '17 unique IF ids');
const gapFacts = cells.flatMap(c => c.gapFacts.map(f => ({ ...f, _if: c.ifId })));
const gapIds = gapFacts.map(f => f.id);
check(gapFacts.length === 57, '57 external gapFacts total', `got=${gapFacts.length}`);
check(new Set(gapIds).size === gapFacts.length, 'gapFact ids globally unique');

const closeoutExternal = new Map();
for (const s of closeout.subjects) {
  for (const [dim, cell] of Object.entries(s.interfaces)) {
    if (cell.status === '外部待闭') {
      const order = cell.minimalInterfaceOrders[0];
      closeoutExternal.set(order.id, {
        sectionId: s.sectionId,
        projectId: s.projectId,
        subjectName: s.subjectName,
        dimension: dim,
        status: cell.status,
        orderOwner: order.owner,
        externalPending: cell.externalPending,
        request: order.request,
        expectedArtifact: order.expectedArtifact,
        acceptanceCommand: order.acceptanceCommand,
        acceptanceCriteria: order.acceptanceCriteria,
      });
    }
  }
}

check(closeoutExternal.size === 17, 'closeout external cells discovered=17', `got=${closeoutExternal.size}`);
check(ifIds.every(id => closeoutExternal.has(id)), 'no extra IF ids beyond closeout external');
check([...closeoutExternal.keys()].every(id => ifIds.includes(id)), 'no omitted closeout external IF');

for (const c of cells) {
  const co = closeoutExternal.get(c.ifId);
  if (!co) continue;
  check(c.closeoutStatus === co.status && c.closeoutStatus === '外部待闭', `${c.ifId} status matches closeout=外部待闭`);
  check(c.dimension === co.dimension, `${c.ifId} dimension matches closeout`, `${c.dimension}/${co.dimension}`);
  check(c.sectionId === co.sectionId, `${c.ifId} sectionId matches closeout`, `${c.sectionId}/${co.sectionId}`);
  check(c.projectId === co.projectId, `${c.ifId} projectId matches closeout`, `${c.projectId}/${co.projectId}`);
  const orderTokens = tokens(co.orderOwner);
  const primaryNorm = norm(c.primaryOwner);
  const primaryTokens = tokens(c.primaryOwner);
  check(primaryTokens.length > 0 && primaryTokens.every(t => orderTokens.includes(t)) && norm(co.orderOwner).startsWith(primaryNorm), `${c.ifId} primaryOwner aligns with order owner`, `${c.primaryOwner} <= ${co.orderOwner}`);
  const coTokens = new Set(tokens(c.coOwners.join(' ')));
  const primaryTokenSet = new Set(primaryTokens);
  const missingOrderOwners = orderTokens.filter(t => !primaryTokenSet.has(t) && !coTokens.has(t));
  check(missingOrderOwners.length === 0, `${c.ifId} coOwners cover order owner tokens`, missingOrderOwners.length ? missingOrderOwners.join(',') : 'ok');
  const expectedGapIds = co.externalPending.map(e => e.id).sort();
  const actualGapIds = c.gapFacts.map(f => f.id).sort();
  check(JSON.stringify(expectedGapIds) === JSON.stringify(actualGapIds), `${c.ifId} gapFact ids equal closeout externalPending ids`, `${actualGapIds.length}/${expectedGapIds.length}`);
  for (const ep of co.externalPending) {
    const gf = c.gapFacts.find(f => f.id === ep.id);
    if (!gf) continue;
    check(gf.owner === ep.owner, `${ep.id} owner matches closeout`, `${gf.owner}/${ep.owner}`);
    check(gf.gapType === ep.gapType, `${ep.id} gapType matches closeout`, `${gf.gapType}/${ep.gapType}`);
    check(typeof gf.fact === 'string' && gf.fact.length > 0, `${ep.id} gap fact non-empty`);
  }
  check(typeof c.minimalRequest === 'string' && c.minimalRequest.length > 0, `${c.ifId} minimalRequest non-empty`);
  check(Array.isArray(c.acceptanceCriteria) && c.acceptanceCriteria.length > 0, `${c.ifId} acceptanceCriteria non-empty`);
  check(typeof c.acceptanceCommand === 'string' && c.acceptanceCommand.length > 0, `${c.ifId} acceptanceCommand non-empty`);
  check(c.pendingVerification === true, `${c.ifId} pendingVerification=true`);
  check(c.pendingVerificationLabel === '待核', `${c.ifId} pendingVerificationLabel=待核`);
  check(typeof c.pendingVerificationReason === 'string' && c.pendingVerificationReason.includes('待'), `${c.ifId} pendingVerificationReason explicit`);
  check(Array.isArray(c.acceptanceCommandPaths) && c.acceptanceCommandPaths.length > 0, `${c.ifId} acceptanceCommandPaths non-empty`);
}

const groupCounts = {};
for (const g of doc.ownerGroups) {
  groupCounts[g.primaryOwner] = (groupCounts[g.primaryOwner] || 0) + g.cells.length;
  check(g.primaryOwner === g.ownerGroupId, `group ${g.ownerGroupId} primaryOwner matches group id`);
  check(g.cells.every(c => c.primaryOwner === g.primaryOwner), `group ${g.ownerGroupId} cells primaryOwner consistent`);
  check(Array.isArray(g.ownerStateIds) && g.ownerStateIds.length > 0, `group ${g.ownerGroupId} ownerStateIds non-empty`);
  check(g.ownerStateIds.every(id => doc.ownerStates[id]), `group ${g.ownerGroupId} ownerStateIds resolvable`);
  for (const id of tokens([g.primaryOwner, ...g.coOwners].join(' '))) {
    check(Boolean(doc.ownerStates[id]), `group ${g.ownerGroupId} owner ${id} in ownerStates`);
  }
}
check(groupCounts['P-208'] === 5, 'group P-208 cell count=5');
check(groupCounts['P-400'] === 4, 'group P-400 cell count=4');
check(groupCounts['P-402'] === 1, 'group P-402 cell count=1');
check(groupCounts['P-401 / 主线'] === 7, 'group P-401 / 主线 cell count=7');

const dimCounts = {};
const sectionCounts = {};
for (const c of cells) {
  dimCounts[c.dimension] = (dimCounts[c.dimension] || 0) + 1;
  sectionCounts[c.sectionId] = (sectionCounts[c.sectionId] || 0) + 1;
  for (const id of tokens([c.primaryOwner, ...c.coOwners].join(' '))) {
    check(Boolean(doc.ownerStates[id]), `${c.ifId} owner ${id} in ownerStates`);
  }
}
check(dimCounts.today === 5 && dimCounts.evidence === 6 && dimCounts.review === 6, 'dimension counts 5/6/6', JSON.stringify(dimCounts));
check(sectionCounts['YW-1-1'] === 3 && sectionCounts['YY-0-2'] === 3 && sectionCounts['WL-3-4'] === 3 && sectionCounts['HX-1-2'] === 3 && sectionCounts['SW-1-2'] === 3 && sectionCounts['SX-4-4'] === 2, 'section counts 3/3/3/3/3/2', JSON.stringify(sectionCounts));
function canonicalObject(obj) {
  return JSON.stringify(Object.keys(obj).sort().map(k => [k, obj[k]]));
}

check(canonicalObject(doc.summary.byOwnerGroup) === canonicalObject(groupCounts), 'summary.byOwnerGroup matches computed');
check(canonicalObject(doc.summary.byDimension) === canonicalObject(dimCounts), 'summary.byDimension matches computed');
check(canonicalObject(doc.summary.bySection) === canonicalObject(sectionCounts), 'summary.bySection matches computed');
check(doc.summary.externalPendingCells === 17 && doc.summary.uniqueIfIds === 17 && doc.summary.pendingVerificationCells === 17, 'summary totals 17/17/17');
check(doc.pendingVerificationSummary.count === 17, 'pendingVerificationSummary count=17');
check(doc.pendingVerificationSummary.label === '待核', 'pendingVerificationSummary label=待核');
check(doc.pendingVerificationSummary.note.includes('待核'), 'pendingVerificationSummary note mentions 待核');
const docText = JSON.stringify(doc);
check(docText.includes('exam chain 0/6 未通'), 'doc explicitly records exam chain 0/6 not through');
check(docText.includes('无 questionId 映射'), 'doc explicitly records no questionId mapping');

const offlineSnapshot = process.argv.includes('--offline');
for (const [id, st] of Object.entries(doc.ownerStates)) {
  const statusPath = resolvePath(st.statusPath);
  check(fs.existsSync(statusPath), `ownerStates ${id} statusPath exists`, st.statusPath);
  if (!fs.existsSync(statusPath)) continue;
  const actual = readJson(statusPath);
  if (!offlineSnapshot) {
    check(st.status === actual.status, `ownerStates ${id} status matches`, `${st.status}/${actual.status}`);
    check(st.updatedAt === actual.updatedAt, `ownerStates ${id} updatedAt matches`, `${st.updatedAt}/${actual.updatedAt}`);
  }
  if (st.lastReceiptPath) {
    if (!offlineSnapshot) check(actual.lastReceipt === st.lastReceiptPath, `ownerStates ${id} lastReceipt matches`, st.lastReceiptPath);
    check(exists(st.lastReceiptPath), `ownerStates ${id} lastReceiptPath exists`, st.lastReceiptPath);
    check(st.lastReceiptStatus === '存在', `ownerStates ${id} lastReceiptStatus=存在`);
  } else {
    if (!offlineSnapshot) check(!actual.lastReceipt, `ownerStates ${id} actual lastReceipt empty`);
    check(st.lastReceiptStatus.includes('待核'), `ownerStates ${id} missing receipt explicitly 待核`);
    check(!fs.existsSync(path.join(PROJ, '回执', id)), `ownerStates ${id} receipt dir absent as marked 待核`);
  }
}

for (const gf of gapFacts) {
  const paths = [gf.evidencePath, ...(gf.supportingPaths || [])].filter(Boolean);
  check(paths.length > 0, `${gf.id} has evidencePath`);
  for (const p of paths) {
    check(exists(p), `${gf.id} evidence path exists`, p);
  }
}

for (const c of cells) {
  const cmdPaths = [...new Set([...c.acceptanceCommand.matchAll(/node\s+([^\s；;]+)/g)].map(m => m[1]))];
  check(cmdPaths.length > 0, `${c.ifId} acceptanceCommand has node command`);
  for (const p of cmdPaths) {
    check(exists(p), `${c.ifId} command path exists`, p);
    check(c.acceptanceCommandPaths.includes(p), `${c.ifId} command path listed in acceptanceCommandPaths`, p);
  }
  for (const p of c.acceptanceCommandPaths) {
    check(exists(p), `${c.ifId} listed acceptanceCommandPath exists`, p);
  }
}

check(md.length > 0, 'MD non-empty');
check(md.includes('17/17 格全部标“待核”'), 'MD states 17/17 待核');
check(md.includes('exam chain 0/6 未通'), 'MD records exam chain 0/6 not through');
check(md.includes('无 questionId 映射'), 'MD records no questionId mapping');
for (const id of ifIds) {
  check(md.includes(id), `MD includes ${id}`);
}
for (const g of doc.ownerGroups) {
  check(md.includes(g.ownerGroupId) && md.includes(g.groupTitle), `MD includes group ${g.ownerGroupId} title`);
}
const mdIfCounts = {};
for (const id of ifIds) {
  mdIfCounts[id] = (md.match(new RegExp(id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
  check(mdIfCounts[id] >= 2, `MD IF ${id} appears >=2 (index + detail)`, `count=${mdIfCounts[id]}`);
}

const mdPathRefs = [...new Set([...md.matchAll(/`((?:回执|状态|content)\/[^`\s]+|项目总表\.json)`/g)].map(m => m[1]))];
let mdPathMissingUnmarked = 0;
for (const ref of mdPathRefs) {
  if (ref.includes('*')) {
    const dir = resolvePath(path.dirname(ref));
    const base = path.basename(ref);
    const re = new RegExp('^' + base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\*/g, '.*') + '$');
    const ok = fs.existsSync(dir) && fs.readdirSync(dir).some(f => re.test(f));
    check(ok, `MD wildcard path reference resolves`, ref);
    continue;
  }
  if (exists(ref)) {
    pass += 1;
    continue;
  }
  const lines = md.split(/\r?\n/).filter(l => l.includes('`' + ref + '`'));
  const marked = lines.length > 0 && lines.every(l => /待核|不存在|无回执/.test(l));
  if (marked) {
    pass += 1;
    console.log(`PASS MD missing path explicitly marked 待核 :: ${ref}`);
  } else {
    mdPathMissingUnmarked += 1;
    check(false, `MD missing path unmarked`, ref);
  }
}
check(mdPathRefs.length > 0, 'MD path references discovered', `count=${mdPathRefs.length}`);

console.log(`SUMMARY pass=${pass} fail=${fail} cells=${cells.length} gapFacts=${gapFacts.length} mdPathRefs=${mdPathRefs.length} mdPathMissingUnmarked=${mdPathMissingUnmarked}`);
if (fail > 0) {
  console.log('RESULT FAIL');
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log('RESULT PASS');