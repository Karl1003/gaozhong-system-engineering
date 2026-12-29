// P-206 · 825 全量预演报告只读校验
// 校验：报告数字与 rehearse-825.mjs 重算一致（重跑确定性对比 + 独立硬校验）、44 源文件 sha256 未变、content 未写；exit 0
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = path.resolve(HERE, '../../../../../..');
const REPORT_PATH = path.join(HERE, 'rehearsal-report.json');
const REHEARSE_PATH = path.join(HERE, 'rehearse-825.mjs');
const PILOT_PATH = path.resolve(HERE, '../P206首棒-100卡试点/pilot-100.draft.json');

let pass = 0;
let fail = 0;
const failures = [];
function ok(cond, label) {
  if (cond) pass += 1;
  else { fail += 1; failures.push(label); }
}
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

// 1) 读取既有报告（重跑前快照）
ok(fs.existsSync(REPORT_PATH), 'rehearsal-report.json 存在');
const beforeText = fs.readFileSync(REPORT_PATH, 'utf8');
const reportBefore = JSON.parse(beforeText);

// 2) 重跑 rehearse-825.mjs（确定性重算，仅写本目录 rehearsal-report.json）
const r = spawnSync(process.execPath, [REHEARSE_PATH], { encoding: 'utf8' });
const out = String(r.stdout || '') + String(r.stderr || '');
ok(r.status === 0, 'rehearse-825.mjs 重跑 exit 0（实际 ' + r.status + '）');
ok(/gatePass=824 gateFail=1/.test(out) && /total=825/.test(out), '重跑 stdout 关键数字一致（total=825 gatePass=824 gateFail=1）');
const report = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
ok(isDeepStrictEqual(report, reportBefore), '重跑后报告与既有报告完全一致（确定性重算一致）');

// 3) 独立复盘：源数据总体 = 825，且分学科数吻合
const boardsDir = path.join(WS, 'content/knowledge/boards');
const boardFiles = fs.readdirSync(boardsDir).filter((x) => x.endsWith('.json')).sort();
const srcFiles = boardFiles.map((f) => 'content/knowledge/boards/' + f).concat('content/knowledge/unassigned.json');
ok(srcFiles.length === 44, '源文件 44 个（43 boards + unassigned）');
const live = {};
let popCount = 0;
const subjCount = {};
for (const rel of srcFiles) {
  const buf = fs.readFileSync(path.join(WS, rel));
  live[rel] = { bytes: buf.length, sha256: sha256(buf) };
  const j = JSON.parse(buf.toString('utf8'));
  const subj = rel.endsWith('unassigned.json') ? '未分科' : j.board.subject;
  for (const c of j.cards || []) {
    if (String(c.gsrc?.gaokao ?? '').length > 150) { popCount += 1; subjCount[subj] = (subjCount[subj] || 0) + 1; }
  }
}
ok(popCount === 825, '现场重算 gsrc.gaokao >150 = 825（实测 ' + popCount + '）');
ok(isDeepStrictEqual(report.totals.bySubject, subjCount), '报告 bySubject 与现场重算一致');
ok(isDeepStrictEqual(subjCount, { 化学: 15, 生物: 251, 数学: 76, 物理: 363, 语文: 46, 英语: 68, 未分科: 6 }), '学科分布为 化学15/生物251/数学76/物理363/语文46/英语68/未分科6');

// 4) 源文件哈希未变（三方一致：报告 before/after/现场）
ok(report.meta.sourceHashesUnchanged === true, '报告 sourceHashesUnchanged=true');
ok(isDeepStrictEqual(report.meta.sourceHashesBefore, report.meta.sourceHashesAfter), 'sourceHashesBefore == sourceHashesAfter');
ok(isDeepStrictEqual(report.meta.sourceHashesBefore, live), 'sourceHashesBefore 与现场 44 文件 sha256 一致');
ok(Object.keys(report.meta.sourceHashesBefore || {}).length === 44, 'sourceHashes 覆盖 44 文件');
ok(report.meta.matchesPilotSnapshot === true, 'sourceHashesBefore 与首棒 pilot-100 记录快照一致（content 未被改动）');
const pilot = JSON.parse(fs.readFileSync(PILOT_PATH, 'utf8'));
ok(isDeepStrictEqual(pilot.meta.sourceHashesBefore, live), 'pilot-100.draft.json 记录的源哈希仍与磁盘一致');

// 5) 报告内部数字硬校验
const T = report.totals;
const S = T.stats;
ok(T.gaokaoOver150 === 825 && T.gatePass === 824 && T.gateFail === 1 && T.extractionFailures === 0 && T.emptyWithoutReason === 0, 'totals：825 / gatePass 824 / gateFail 1 / 无抽取失败 / 无空字段无reason');
ok(S.stepsMissing === 13 && S.stepsSingle === 98 && S.pitfallsMissing === 1 && S.motherMissing === 0 && S.examplesMissing === 193 && S.noKeyStepPhrase === 13 && S.noCommonPitfallPhrase === 30 && S.noQuote === 335, 'stats 八项与逐条重算基线一致');
ok(report.exceptions.gateFailures.length === 1 && report.exceptions.gateFailures[0].cardId === 'SX-GN-023', '唯一 gateFailure 为 SX-GN-023');
ok(report.exceptions.extractionFailures.length === 0 && report.exceptions.emptyWithoutReason.length === 0 && report.exceptions.templateAnomalies.length === 0, '无抽取失败/空无reason/模板异常');
ok(report.exceptions.missingFields.steps === S.stepsMissing && report.exceptions.missingFields.pitfalls === S.pitfallsMissing && report.exceptions.missingFields.motherQuestions === S.motherMissing && report.exceptions.missingFields.examples === S.examplesMissing, 'missingFields 与 stats 一致');
const hist = report.templates.histogram;
ok(Object.values(hist).reduce((a, b) => a + b, 0) === 825, 'template parts 直方图合计 825');
ok(report.templates.anomalies.length === 0, '模板 parts 数异常 0');
const SL = report.slices;
ok(SL.totalSlices === 7912, '切片总数 7912（实测 ' + SL.totalSlices + '）');
ok(SL.threshold === 120, 'E05 阈值记录为 120');
ok(SL.maxSlice && SL.maxSlice.length === 134 && SL.maxSlice.cardId === 'YY-B02-07', '最大切片 134 字（YY-B02-07 考察角度）');
ok(SL.over120.sliceCount === 8 && SL.over120.cardCount === 4 && SL.over120.byField.angles === 4 && SL.over120.byField.motherQuestions === 4, '超 120 切片 = 8 个 / 4 张卡（角度 4 + 母题 4）');
ok(Array.isArray(SL.top10) && SL.top10.length === Math.min(10, SL.over120.sliceCount) && SL.top10.every((x) => x.length > 120 && x.cardId && x.subject && x.field && x.length), 'Top10 超 120 条目结构完整（' + SL.top10.length + ' 条）');
ok(SL.top10.every((x, i, a) => i === 0 || a[i - 1].length >= x.length), 'Top10 按字数降序');
ok(SL.resplitSimulation.beforeOver120 === 8 && SL.resplitSimulation.afterSecondRoundOver120 === 0, '抽取层 ≤120 切分模拟：仍超 120 = 0');
ok(report.meta.pilotConformance.checked === 100 && report.meta.pilotConformance.diffs === 0, '与首棒 extractFields 同算法一致（100/100）');

// 6) 建议修正模拟
const F = report.proposedFixSimulation;
ok(F.gatePass === 825 && F.gateFail === 0 && F.pilotConformance.diffs === 0 && isDeepStrictEqual(F.changedCards, ['SX-GN-023']), '修正模拟（括号配平感知）825/825 过门禁、试点 0 差异、仅改 SX-GN-023');
ok(report.verdict.afterProposedFix.gatePass === 825 && report.verdict.afterProposedFix.canExpandToAll825 === true && report.verdict.gatePassAsIs === 824 && report.verdict.gateFailAsIs === 1, 'verdict 记录原样 824/825、修正后 825 全过');

// 7) 「未写 content」：除哈希一致外，检查 content/knowledge 最新 mtime 早于今日
const newest = fs.statSync(path.join(boardsDir, boardFiles[boardFiles.length - 1])).mtimeMs;
let latestMs = 0;
for (const rel of srcFiles) { const m = fs.statSync(path.join(WS, rel)).mtimeMs; if (m > latestMs) latestMs = m; }
ok(latestMs < new Date('2026-12-29T00:00:00+08:00').getTime(), 'content/knowledge 源文件 mtime 均早于 2026-12-29（本次未写）');

// 8) 本目录仅应有 4 个交付文件（findings.md 允许已存在）
const allowed = new Set(['rehearse-825.mjs', 'rehearsal-report.json', 'check-rehearsal.mjs', 'findings.md']);
const extras = fs.readdirSync(HERE).filter((f) => !allowed.has(f));
ok(extras.length === 0, '本目录无额外文件（多余：' + (extras.join(',') || '无') + '）');

if (fail > 0) {
  for (const f of failures) console.error('FAIL ' + f);
  console.error('check-rehearsal: FAIL（通过 ' + pass + ' / 错误 ' + fail + '）');
  process.exit(1);
}
console.log('报告复核：825 条；gatePass=824 gateFail=1；超120切片=8（4卡，最大134）；修正模拟后 825/825；源文件 44 个哈希一致');
console.log('check-rehearsal: PASS（通过 ' + pass + ' / 共 ' + pass + '）');
process.exit(0);