import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const CANDIDATE = '回执/P-209/补丁包-v2split';
const FORMAL = '回执/P-209/prototype/v2-split';
const PRIOR_REVIEW = '回执/P-200/p209-patch-review/20261230-P200-P209最小补丁包接入审查.json';
const OUT_JSON = '回执/P-200/p209-v2split-patch-isolated-review/20261231-P200-P209v2split隔离补丁包只读复核.json';
const OUT_MD = '回执/P-200/p209-v2split-patch-isolated-review/20261231-P200-P209v2split隔离补丁包只读复核.md';

const rel = (p) => path.join(root, p);
const exists = (p) => fs.existsSync(rel(p));
const readText = (p) => fs.readFileSync(rel(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const shaBuf = (b) => crypto.createHash('sha256').update(b).digest('hex');
const shaFile = (p) => shaBuf(fs.readFileSync(rel(p)));
const metaOf = (p) => exists(p) ? { path: p, bytes: fs.statSync(rel(p)).size, sha256: shaFile(p) } : { path: p, exists: false, bytes: 0, sha256: null };
const cstNow = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';
const count = (text, re) => (text.match(re) || []).length;
const allMatch = (text, patterns) => patterns.every((p) => p.test(text));
const matrix = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, typeof v === 'boolean' ? (v ? 'yes' : 'no') : v]));

function listFiles(dirAbs) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out.push(p);
    }
  };
  if (fs.existsSync(dirAbs)) walk(dirAbs);
  return out.sort();
}

const candAbs = rel(CANDIDATE);
const candFiles = listFiles(candAbs);
const readme = readText(CANDIDATE + '/README.md');
const dataMjs = readText(CANDIDATE + '/源码/应试/数据.mjs');
const gradeMjs = readText(CANDIDATE + '/源码/应试/判分.mjs');
const storeMjs = readText(CANDIDATE + '/源码/应试/存储.mjs');
const uiMjs = readText(CANDIDATE + '/源码/应试/界面.mjs');
const examMjs = [dataMjs, gradeMjs, storeMjs, uiMjs].join('\n');
const opsMjs = readText(CANDIDATE + '/沙箱/源码/编排.mjs');
const workbenchMjs = readText(CANDIDATE + '/沙箱/源码/模板/作战台.mjs');
const reportMjs = readText(CANDIDATE + '/沙箱/源码/报告/报告.mjs');
const checksMjs = readText(CANDIDATE + '/沙箱/源码/报告/内部检查.mjs');
const acceptMjs = readText(CANDIDATE + '/验收-补丁包.mjs');
const ev = readJson(CANDIDATE + '/证据/runtime-evidence.json');
const cmp = readJson(CANDIDATE + '/证据/check-preview对比.json');
const prior = readJson(PRIOR_REVIEW);
const evItems = ev.assertions && Array.isArray(ev.assertions.items) ? ev.assertions.items : [];
const buildChecks = ev.build && ev.build.checks ? ev.build.checks : {};
const buildKeys = Object.keys(buildChecks);
const buildAllTrue = buildKeys.length > 0 && buildKeys.every((k) => buildChecks[k] === true);
const shots = ev.runtime && Array.isArray(ev.runtime.screenshots) ? ev.runtime.screenshots : [];
const shotsChecked = shots.map((s) => ({ file: s.file, bytes: s.bytes, exists: fs.existsSync(rel(CANDIDATE + '/' + s.file)), actualBytes: fs.existsSync(rel(CANDIDATE + '/' + s.file)) ? fs.statSync(rel(CANDIDATE + '/' + s.file)).size : 0 }));
const shotsOk = shots.length === 6 && shotsChecked.every((s) => s.exists && s.bytes === s.actualBytes);
const sandboxIndexMeta = metaOf(CANDIDATE + '/沙箱/index.html');
const sandboxHashMatches = sandboxIndexMeta.sha256 === (ev.sandbox && ev.sandbox.indexSha256) && sandboxIndexMeta.bytes === (ev.sandbox && ev.sandbox.bytes);
const knockout = Array.isArray(ev.knockouts) ? ev.knockouts : [];
const knockoutsOk = knockout.length === 4 && knockout.every((k) => k.buildExit === 0 && k.reportOk === false && k.structureIntact === true && k.placeholderOk === true);
const assertionTotal = ev.assertions ? ev.assertions.total : 0;
const assertionPassed = ev.assertions ? ev.assertions.passed : 0;
const assertionFailed = ev.assertions ? ev.assertions.failed : -1;
const assertionsAllOk = evItems.length === assertionTotal && assertionTotal > 0 && evItems.every((x) => x.ok === true) && assertionPassed === assertionTotal && assertionFailed === 0;
const runtimePageErrors = ev.runtime && Array.isArray(ev.runtime.pageErrors) ? ev.runtime.pageErrors : null;
const runtimeConsoleErrors = ev.runtime && Array.isArray(ev.runtime.consoleErrors) ? ev.runtime.consoleErrors : null;
const runtimeClean = !!runtimePageErrors && runtimePageErrors.length === 0 && !!runtimeConsoleErrors && runtimeConsoleErrors.length === 0 && Array.isArray(ev.runtime.steps) && ev.runtime.steps.length === 10;
const cmpOk = cmp.verdict === 'NO_NEW_FAILURE_VS_BASELINE' && Array.isArray(cmp.newFailures) && cmp.newFailures.length === 0 && cmp.baselineUntouched === true;
const baseInsertions = (prior.insertionFiles || []).map((f) => {
  const relPath = String(f.file || '').slice(String(f.file || '').indexOf('源码/'));
  const live = FORMAL + '/' + relPath;
  const liveHash = exists(live) ? shaFile(live) : null;
  return { file: relPath, priorSha256: f.sha256, liveSha256: liveHash, match: liveHash === f.sha256 };
});
const insertionHashesMatch = baseInsertions.length === 4 && baseInsertions.every((x) => x.match);
const formalFiles = listFiles(rel(FORMAL)).length;
const formalNoExamDir = !fs.existsSync(rel(FORMAL + '/源码/应试')) && !fs.existsSync(rel(FORMAL + '/验收-补丁包.mjs'));
const reportChecks = ev.sandbox && ev.sandbox.reportExamPatch ? ev.sandbox.reportExamPatch : {};
const reportOk = reportChecks.ok === true && reportChecks.questionCount === 19 && reportChecks.objectiveCount === 14 && reportChecks.subjectiveCount === 5 && reportChecks.objectiveScore === 73 && reportChecks.subjectiveScore === 77 && reportChecks.totalScore === 150;

const failCount = (o) => { const m = /失败\s*(\d+)/.exec(o && o.summary ? o.summary : ''); return m ? Number(m[1]) : null; };
const comparedFacts = {
  baselineFailures: failCount(cmp.baseline),
  sandboxFailures: failCount(cmp.sandbox),
  baselineDetailStrings: cmp.baseline && Array.isArray(cmp.baseline.failures) ? cmp.baseline.failures.length : 0,
  sandboxDetailStrings: cmp.sandbox && Array.isArray(cmp.sandbox.failures) ? cmp.sandbox.failures.length : 0,
  fixed: Array.isArray(cmp.fixed) ? cmp.fixed : []
};
const facts = {
  readmeBytes: fs.statSync(rel(CANDIDATE + '/README.md')).size,
  readmeSha256: shaFile(CANDIDATE + '/README.md'),
  readmeDeclaresScope: /仍?不生成\s*P-203\s*自动事件[、，,]\s*不伪造题关系/.test(readme) && /F-EVENT-06\s*\/\s*F-DUE-07[^\n]*边界处理/.test(readme),
  readmeDeclaresPass: new RegExp(`P209_V2SPLIT_PATCH_PASS\\s+${assertionPassed}/${assertionTotal}`).test(readme),
  readmeDeclaresNoMerge: /未合入正式基线/.test(readme) && /正式\s*v2-split\s*仍\s*0\s*题接入/.test(readme),
  readmeDeclaresNewFailures: /newFailures:\s*\[\]/.test(readme) && /NO_NEW_FAILURE_VS_BASELINE/.test(readme),
  readmeMatchesAssertionCount: readme.includes(`${assertionPassed}/${assertionTotal}`),
  readmeMatchesSandboxHash: typeof ev.sandbox?.indexSha256 === 'string' && readme.includes(ev.sandbox.indexSha256),
  readmeMatchesSandboxBytes: typeof ev.sandbox?.bytes === 'number' && readme.includes(ev.sandbox.bytes.toLocaleString('en-US')),
  readmeStaleAgainstEvidence: !(readme.includes(`${assertionPassed}/${assertionTotal}`) && typeof ev.sandbox?.indexSha256 === 'string' && readme.includes(ev.sandbox.indexSha256)),
  evidencePatchVersion: ev.patchVersion || null,
  evidenceGeneratedAt: ev.generatedAt || null,
  dataPath: dataMjs.includes('盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json'),
  dataHashGate: dataMjs.includes('EXPECTED_SOURCE_HTML_SHA256') && dataMjs.includes('sourceHtmlSha256') && dataMjs.includes('ok: false'),
  selfEvalAutoFalse: /if \(mode === 'self-eval'\)\s*\{\s*base\.auto = false;\s*base\.verdict = 'self-eval'/.test(gradeMjs) && /if \(r\.auto\)\s*\{[\s\S]{0,800}objectiveCount\+\+[\s\S]{0,600}subjectiveMax \+= r\.max/.test(gradeMjs) && /else \{\s*subjectiveMax \+= r\.max/.test(gradeMjs),
  renderWorkbenchDefault: /examCardHtml = ''/.test(workbenchMjs),
  slotOverviewCount: count(workbenchMjs, /p2-ov-exam-slot/g),
  slotTodayCount: count(workbenchMjs, /p2-today-exam-slot/g),
  examCardHtmlOccurrences: count(workbenchMjs, /examCardHtml/g),
  rootCreatedDynamic: /createElement\('div'\)[\s\S]{0,160}el\.id = 'p2-exam-root'[\s\S]{0,120}el\.hidden = true/.test(uiMjs),
  reportHasExamPatch: /examPatch\s*:/.test(reportMjs),
  internalChecks48: buildKeys.length === 48 && buildAllTrue,
  examPatchCheckKeys: ['examPatchCardTwice', 'examPatchData19', 'examPatchRoot', 'examPatchReport', 'examPatchRuntime'].filter((k) => k in buildChecks),
  modes: ['single-exact', 'multi-partial-v1', 'fill-normalized', 'self-eval'].filter((m) => examMjs.includes(m) || JSON.stringify(ev).includes(m)),
  hasFetchInExam: /fetch\s*\(/.test(examMjs),
  hasXhrInExam: /XMLHttpRequest/.test(examMjs),
  hasP203InExam: /P-203|p203|quiz_attempt|adaptAttempt/.test(examMjs),
  hasP204InExam: /P-204|p204|relearn/.test(examMjs),
  hasP201InExam: /P-201|p201|dueQueue/.test(examMjs),
  hasRelationsInExam: /questionRelations|E_QUESTION_RELATION/.test(examMjs),
  hasEventEnvelopeInExam: /evidenceMode|sessionId/.test(examMjs),
  hasDueFieldsInExam: /context\.today|source:\s*'relearn'|reasonCode|dueQueue/.test(examMjs),
  storeKey: /p209-v2split-exam-v1/.test(storeMjs),
  acceptsHashes: acceptMjs.includes('P209_V2SPLIT_PATCH_PASS') && acceptMjs.includes('runBuild({ P209_PATCH_ALLOW_DEGRADED'),
  evidenceSchema: ev.schema,
  evidencePassed: ev.passed === true,
  assertionTotal,
  assertionPassed,
  assertionFailed,
  assertionsAllOk,
  runtimeClean,
  buildChecks48: buildKeys.length === 48 && buildAllTrue,
  knockoutLength: knockout.length,
  knockoutsOk,
  shotsOk,
  shotsCount: shots.length,
  sandboxHashMatches,
  sandboxIndex: sandboxIndexMeta,
  reportOk,
  cmpOk,
  cmpVerdict: cmp.verdict,
  newFailures: cmp.newFailures,
  baselineFailures: comparedFacts.baselineFailures,
  sandboxFailures: comparedFacts.sandboxFailures,
  baselineDetailStrings: comparedFacts.baselineDetailStrings,
  sandboxDetailStrings: comparedFacts.sandboxDetailStrings,
  fixedItems: comparedFacts.fixed,
  runtimePageErrors: runtimePageErrors ? runtimePageErrors.length : null,
  runtimeConsoleErrors: runtimeConsoleErrors ? runtimeConsoleErrors.length : null,
  formalFiles,
  formalNoExamDir,
  insertionHashesMatch
};

const checks = [
  { id: 'F-PATH-01', originalSeverity: 'required-fix-before-patch', outcome: facts.dataPath && facts.dataHashGate ? 'fixed' : 'open', title: 'M1 v8 路径含盘点/项目体系前缀并校验 sourceHtmlSha256，缺文件/闸门不过返回 ok:false', evidence: matrix({ dataPath: facts.dataPath, dataHashGate: facts.dataHashGate }) },
  { id: 'F-V8-02', originalSeverity: 'required-fix-before-patch', outcome: facts.selfEvalAutoFalse ? 'fixed' : 'open', title: 'v8 5 道主观 self-eval 永远 auto:false，不计入客观分/错题/回炉', evidence: matrix({ selfEvalAutoFalse: facts.selfEvalAutoFalse, modes: facts.modes.join('/') }) },
  { id: 'F-ADAPTER-02', originalSeverity: 'required-fix-before-patch', outcome: facts.hasRelationsInExam ? 'fixed' : (facts.readmeDeclaresScope && !facts.hasP203InExam ? 'boundary-deferred' : 'open'), title: 'v1 不生成 P-203 自动事件、不伪造题关系（边界推迟）；下一轮发事件前必须接 P-200 adapter 与 E_QUESTION_RELATION', evidence: matrix({ hasRelationsInExam: facts.hasRelationsInExam, hasP203InExam: facts.hasP203InExam, readmeDeclaresScope: facts.readmeDeclaresScope }) },
  { id: 'F-ACCEPT-01', originalSeverity: 'required-fix-before-patch', outcome: facts.acceptsHashes && facts.evidencePassed ? 'fixed' : 'open', title: '补丁包内含可复跑 验收-补丁包.mjs 并输出 P209_V2SPLIT_PATCH_PASS', evidence: matrix({ acceptsHashes: facts.acceptsHashes, evidencePassed: facts.evidencePassed, assertionPassed: facts.assertionPassed }) },
  { id: 'F-RENDER-02', originalSeverity: 'required-fix-before-patch', outcome: facts.renderWorkbenchDefault && facts.slotOverviewCount === 1 && facts.slotTodayCount === 1 ? 'fixed' : 'open', title: 'renderWorkbench 解构 examCardHtml 默认空串，总览/今日各插一次', evidence: matrix({ renderWorkbenchDefault: facts.renderWorkbenchDefault, slotOverviewCount: facts.slotOverviewCount, slotTodayCount: facts.slotTodayCount, examCardHtmlOccurrences: facts.examCardHtmlOccurrences }) },
  { id: 'F-ROOT-03', originalSeverity: 'required-fix-before-patch', outcome: facts.rootCreatedDynamic ? 'fixed' : 'open', title: 'M4 动态创建 #p2-exam-root 且初始 hidden，拿掉 M4 不塌', evidence: matrix({ rootCreatedDynamic: facts.rootCreatedDynamic, knockoutsOk: facts.knockoutsOk }) },
  { id: 'F-EVENT-06', originalSeverity: 'required-fix-before-patch', outcome: !facts.hasEventEnvelopeInExam && !facts.hasP203InExam && facts.readmeDeclaresScope ? 'boundary-deferred' : 'open', title: 'v1 未产生事件信封/sessionId/evidenceMode，边界推迟；下一轮发 P-203 事件前必须补本地 id/sessionId/带时区 ts 与 refs.evidenceMode=auto', evidence: matrix({ hasEventEnvelopeInExam: facts.hasEventEnvelopeInExam, hasP203InExam: facts.hasP203InExam, readmeDeclaresScope: facts.readmeDeclaresScope }) },
  { id: 'F-DUE-07', originalSeverity: 'required-fix-before-patch', outcome: !facts.hasDueFieldsInExam && !facts.hasP204InExam && !facts.hasP201InExam && facts.storeKey && facts.readmeDeclaresScope ? 'boundary-deferred' : 'open', title: 'v1 回炉/due 只存本机 localStorage localOnly，不写 P-204/P-201；下一轮投影必须 due=context.today、source=relearn、R2/dueQueue', evidence: matrix({ hasDueFieldsInExam: facts.hasDueFieldsInExam, hasP204InExam: facts.hasP204InExam, hasP201InExam: facts.hasP201InExam, storeKey: facts.storeKey, readmeDeclaresScope: facts.readmeDeclaresScope }) },
  { id: 'F-REPORT-04', originalSeverity: 'subagent-advisory', outcome: facts.reportHasExamPatch && facts.internalChecks48 && facts.examPatchCheckKeys.length === 5 ? 'advisory-fixed' : 'open', title: '报告链新增 examPatch，内部检查保留原 43 键并增补 5 项 = 48 项', evidence: matrix({ reportHasExamPatch: facts.reportHasExamPatch, internalChecks48: facts.internalChecks48, examPatchCheckKeys: facts.examPatchCheckKeys.join(',') }) },
  { id: 'F-V8FIELDS-05', originalSeverity: 'subagent-advisory', outcome: facts.dataHashGate && facts.reportOk ? 'advisory-fixed' : 'open', title: 'M1 用 v8 顶层字段与每题 sourceHtmlSha256 校验组装元数据，不假设 meta 已存在', evidence: matrix({ dataHashGate: facts.dataHashGate, reportOk: facts.reportOk }) },
  { id: 'F-QTYPE-08', originalSeverity: 'subagent-advisory', outcome: facts.modes.length === 4 && facts.buildChecks48 ? 'advisory-fixed' : 'open', title: '按真实题型分流 single-exact(8)/multi-partial-v1(3)/fill-normalized(3)/self-eval(5)', evidence: matrix({ modes: facts.modes.join('/'), buildChecks48: facts.buildChecks48 }) }
];

const required = checks.filter((x) => x.originalSeverity === 'required-fix-before-patch');
const advisories = checks.filter((x) => x.originalSeverity !== 'required-fix-before-patch');
const directFixed = required.filter((x) => x.outcome === 'fixed').length;
const boundaryDeferred = required.filter((x) => x.outcome === 'boundary-deferred').length;
const openRequired = required.filter((x) => x.outcome === 'open').length;
const advisoryFixed = advisories.filter((x) => x.outcome === 'advisory-fixed').length;
const extraFindings = facts.readmeStaleAgainstEvidence ? [{ id: 'DOC-README-STALE-01', severity: 'advisory', outcome: 'open-advisory', title: '包内 README 仍写 58/58 与旧沙箱 11,709,848 B/35c07f5c…；当前 runtime-evidence 为 ' + `${assertionPassed}/${assertionTotal}、沙箱 ${ev.sandbox.bytes} B/${ev.sandbox.indexSha256}` + '；README.md 未随 v1.3 重跑更新，需 P-209 owner 同步', evidence: matrix({ readmeMatchesAssertionCount: facts.readmeMatchesAssertionCount, readmeMatchesSandboxHash: facts.readmeMatchesSandboxHash, readmeMatchesSandboxBytes: facts.readmeMatchesSandboxBytes }) }] : [];
const evidenceConsistent = facts.evidencePassed && facts.assertionsAllOk && facts.runtimeClean && facts.buildChecks48 && facts.knockoutsOk && facts.shotsOk && facts.sandboxHashMatches && facts.reportOk && facts.cmpOk;
const baselineOk = facts.formalFiles === 45 && facts.formalNoExamDir && facts.insertionHashesMatch;
const verdict = openRequired === 0 && evidenceConsistent && baselineOk ? 'PATCH_V1_SCOPE_CLOSED_5_DIRECT_3_BOUNDARY_DEFERRED' : 'NEEDS_REVIEW';

const report = {
  schema: 'shouzhong/p200/p209-v2split-isolated-patch-review/v0.1',
  generatedAt: cstNow(),
  title: '2026-12-31 P-200 对 P-209 v2-split 隔离补丁包 v1 的只读复核（非验收；按运行态证据 v1.3 快照）',
  boundary: '只读复核：只读候选包、证据与正式 v2-split 哈希；不运行候选脚本、不写候选/P-209/正式 v2-split/应用/content；P-200 不做 P-209 验收，不是合入许可',
  candidate: { relative: CANDIDATE, path: candAbs, files: candFiles.length, readme: metaOf(CANDIDATE + '/README.md'), readmeDeclaresPass: facts.readmeDeclaresPass, readmeDeclaresNoMerge: facts.readmeDeclaresNoMerge, readmeDeclaresNewFailures: facts.readmeDeclaresNewFailures, readmeDeclaresScope: facts.readmeDeclaresScope, readmeStaleAgainstEvidence: facts.readmeStaleAgainstEvidence, readmeMatchesAssertionCount: facts.readmeMatchesAssertionCount, readmeMatchesSandboxHash: facts.readmeMatchesSandboxHash, readmeMatchesSandboxBytes: facts.readmeMatchesSandboxBytes, evidencePatchVersion: facts.evidencePatchVersion, evidenceGeneratedAt: facts.evidenceGeneratedAt },
  summary: { requiredTotal: required.length, directFixed, boundaryDeferred, openRequired, advisoryTotal: advisories.length, advisoryFixed, extraFindingsTotal: extraFindings.length, extraFindingsOpen: extraFindings.filter((x) => x.outcome === 'open-advisory').length, readmeStaleAgainstEvidence: facts.readmeStaleAgainstEvidence, evidenceConsistent, baselineOk, verdict },
  checks,
  extraFindings,
  evidence: {
    assertionTotal: facts.assertionTotal, assertionPassed: facts.assertionPassed, assertionFailed: facts.assertionFailed, assertionsAllOk: facts.assertionsAllOk, runtimeClean: facts.runtimeClean, runtimeSteps: ev.runtime ? ev.runtime.steps.length : 0, runtimeScreenshots: shots.length, shotsOk: facts.shotsOk, shotsChecked, buildChecks48: facts.buildChecks48, knockoutLength: knockout.length, knockoutsOk: facts.knockoutsOk, sandboxHashMatches: facts.sandboxHashMatches, sandboxIndex: facts.sandboxIndex, reportOk: facts.reportOk, compare: { verdict: cmp.verdict, newFailures: cmp.newFailures, baselineFailures: facts.baselineFailures, sandboxFailures: facts.sandboxFailures, baselineDetailStrings: facts.baselineDetailStrings, sandboxDetailStrings: facts.sandboxDetailStrings, fixedItems: facts.fixedItems, baselineSummary: cmp.baseline ? cmp.baseline.summary : null, sandboxSummary: cmp.sandbox ? cmp.sandbox.summary : null, baselineUntouched: cmp.baselineUntouched }, files: { runtimeEvidence: metaOf(CANDIDATE + '/证据/runtime-evidence.json'), checkPreviewCompare: metaOf(CANDIDATE + '/证据/check-preview对比.json'), acceptanceScript: metaOf(CANDIDATE + '/验收-补丁包.mjs') }
  },
  formalBaseline: { relative: FORMAL, files: facts.formalFiles, noExamDirOrAcceptScript: facts.formalNoExamDir, insertionHashesMatch: facts.insertionHashesMatch, insertions: baseInsertions, priorReview: metaOf(PRIOR_REVIEW) },
  boundaryFacts: { hasFetchInExam: facts.hasFetchInExam, hasXhrInExam: facts.hasXhrInExam, hasP203InExam: facts.hasP203InExam, hasP204InExam: facts.hasP204InExam, hasP201InExam: facts.hasP201InExam, hasRelationsInExam: facts.hasRelationsInExam, hasEventEnvelopeInExam: facts.hasEventEnvelopeInExam, hasDueFieldsInExam: facts.hasDueFieldsInExam },
  nextRoundRequirements: ['P-209 若进入 P-203/P-204/P-201 投影轮：只走 P-200 p209-interface-adapter 契约，不按 knowledge 猜关系', '缺 P-401 正式关系时对象级原子拒绝 E_QUESTION_RELATION（可复用 v15/v16 安全投影与候选合并包结论）', '事件必须六键信封 + 本地 id/sessionId + 带时区 ts；refs.evidenceMode=auto；value.self=false；主观 self-eval 不送 P-203', '回炉投影 due=context.today、source=relearn、reasonCode=R2、source=dueQueue；本地 due/nextDue/status 仅 localOnly', '正式合入与否由总装/用户口令决定；P-200 不验收不代批']
};

fs.writeFileSync(rel(OUT_JSON), JSON.stringify(report, null, 2) + '\n', 'utf8');
const L = [];
L.push('# 2026-12-31 P-200 对 P-209 v2-split 隔离补丁包 v1 的只读复核');
L.push('');
L.push(`- 生成：${report.generatedAt}（Asia/Shanghai）`);
L.push(`- 候选：\`${CANDIDATE}\`（${candFiles.length} 文件；运行态证据 ${facts.evidencePatchVersion}，生成于 ${facts.evidenceGeneratedAt}；README ${facts.readmeBytes} B，sha256 \`${facts.readmeSha256}\`）；沙箱 index ${facts.sandboxIndex.bytes} B，sha256 \`${facts.sandboxIndex.sha256}\``);
L.push(`- 结论：**${verdict}**（required 5 直接关闭 + 3 边界推迟 + 0 open；advisory 3/3；附加发现 ${extraFindings.length} 条；README 与 v1.3 证据一致=${!facts.readmeStaleAgainstEvidence}；证据自洽=${evidenceConsistent}；正式基线未改=${baselineOk}）`);
L.push(`- 边界：${report.boundary}`);
L.push('');
L.push('## 一、11 项原审查清单复核');
L.push('');
L.push('| 编号 | 原级别 | 本轮判定 | 复核项 |');
L.push('| --- | --- | --- | --- |');
for (const x of checks) L.push(`| ${x.id} | ${x.originalSeverity} | ${x.outcome} | ${x.title} |`);
L.push('');
L.push('说明：`fixed` = 代码/产物已修；`boundary-deferred` = v1 明确不做该行为（不发事件/不写 P-203/P-204/P-201），因此未触发不安全写入，但下一轮接入前必须补齐；`advisory-fixed` = 子复核建议已处理；`open` = 仍未处理。');
if (extraFindings.length) {
  L.push('');
  L.push('## 一·附、附加发现（不改原 11 项判定）');
  L.push('');
  for (const x of extraFindings) L.push(`- \`${x.id}\`（${x.severity}，${x.outcome}）：${x.title}。`);
}
L.push('');
L.push('## 二、独立核对到的包内证据');
L.push('');
L.push(`- runtime-evidence：schema=\`${facts.evidenceSchema}\`，passed=${facts.evidencePassed}，断言 ${facts.assertionPassed}/${facts.assertionTotal}（failed ${facts.assertionFailed}），items 全 ok=${facts.assertionsAllOk}，10 步闭环、0 页面异常、0 console error=${facts.runtimeClean}；6 张截图存在且字节一致=${facts.shotsOk}。`);
L.push(`- 构建：build.checks ${buildKeys.length} 项全 true=${facts.buildChecks48}；四模块拿掉检验 4/4 build exit 0 + report.ok=false + structureIntact=true=${facts.knockoutsOk}。`);
L.push(`- 沙箱 index：${facts.sandboxIndex.bytes} B，sha256 \`${facts.sandboxIndex.sha256}\`，与 evidence.sandbox 一致=${facts.sandboxHashMatches}；report.examPatch 19 题/14 客观/5 主观/73+77=150=${facts.reportOk}。`);
L.push(`- check-preview 对比：verdict=\`${facts.cmpVerdict}\`，newFailures=${JSON.stringify(facts.newFailures)}，基线摘要「${cmp.baseline ? cmp.baseline.summary : ''}」、沙箱摘要「${cmp.sandbox ? cmp.sandbox.summary : ''}」（失败 ${facts.baselineFailures} → ${facts.sandboxFailures}；明细数组列出 ${facts.baselineDetailStrings} → ${facts.sandboxDetailStrings} 条，修复 ${facts.fixedItems.length} 项），baselineUntouched=${cmp.baselineUntouched}（本窗只读其证据，未重跑）。`);
L.push(`- 正式 v2-split：${facts.formalFiles} 文件，无 \`源码/应试\` 与 \`验收-补丁包.mjs\`=${facts.formalNoExamDir}；4 个接入文件 sha256 与 P-200 2026-12-30 审查快照逐一一致=${facts.insertionHashesMatch}。`);
L.push('');
L.push('## 三、边界实查');
L.push('');
L.push(`- 四个应试模块全文不含 fetch/XHR=${!facts.hasFetchInExam && !facts.hasXhrInExam}、不含 P-203=${!facts.hasP203InExam}、不含 P-204=${!facts.hasP204InExam}、不含 P-201=${!facts.hasP201InExam}、不含 questionRelations/E_QUESTION_RELATION=${!facts.hasRelationsInExam}、不含 evidenceMode/sessionId=${!facts.hasEventEnvelopeInExam}、不含 context.today/relearn/reasonCode/dueQueue=${!facts.hasDueFieldsInExam}。`);
L.push(`- 回炉/due 状态使用本机键 \`p209-v2split-exam-v1\`=${facts.storeKey}，属本机 localOnly，不是 P-204/P-201 正式任务。`);
L.push('');
L.push('## 四、给下一轮接入的硬要求（P-200 只读建议）');
L.push('');
for (const x of report.nextRoundRequirements) L.push(`- ${x}`);
L.push('');
L.push('## 五、边界与复核范围');
L.push('');
L.push('- 本复核只做静态源码核对、证据文件核对与正式基线哈希比对；未运行 `验收-补丁包.mjs`（它会写候选沙箱/证据），不替代 P-209 的验收，也不是正式合入许可。');
L.push('- 旧的 `precheck-p200-p209-v2split-patch.mjs`（v0.1）按旧包“源码树在候选根”布局匹配；新包把应试模块放 `源码/应试`、接入文件放 `沙箱/源码`，旧预检会把 4 项报 OPEN，故本复核单独按新布局核对，不改旧预检基线。');
L.push('- 合入正式 v2-split 与否由总装/用户口令决定；P-200 未写 P-209/正式 v2-split/content/应用。');
fs.writeFileSync(rel(OUT_MD), L.join('\n') + '\n', 'utf8');

console.log(`REVIEW ${verdict} requiredFixed=${directFixed}/5 boundaryDeferred=${boundaryDeferred}/3 open=${openRequired} advisory=${advisoryFixed}/3 evidenceConsistent=${evidenceConsistent} baselineOk=${baselineOk} candidateFiles=${candFiles.length}`);
console.log(`WROTE ${OUT_JSON} / ${OUT_MD}`);
process.exit(verdict === 'PATCH_V1_SCOPE_CLOSED_5_DIRECT_3_BOUNDARY_DEFERRED' ? 0 : 1);
