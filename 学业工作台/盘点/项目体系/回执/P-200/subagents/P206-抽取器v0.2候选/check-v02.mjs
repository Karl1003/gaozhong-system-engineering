// P-206 · 抽取器 v0.2 候选 只读校验（验证 825 全量门禁、超120=0、pilot 100 与 v0.1 逐字段一致、44 源文件哈希未变、产物存在）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  hashSourceFiles, listSourceFiles, extractFieldsV02, validateFields, LONG_SLICE_THRESHOLD
} from './pipeline-v0.2.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = path.resolve(HERE, '../../../../../..');
const P = (...x) => path.join(HERE, ...x);
const SIB = (name, ...x) => path.resolve(HERE, '../' + name, ...x);
const REPORT_PATH = P('v02-report.json');
const PILOT_V02_PATH = P('pilot-100.v0.2.draft.json');
const PILOT_V01_PATH = SIB('P206首棒-100卡试点', 'pilot-100.draft.json');
const PREV_REPORT_PATH = SIB('P206-825全量预演', 'rehearsal-report.json');
const SLICE_FIELDS = ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples'];
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

let pass = 0, fail = 0;
const fails = [];
function ok(cond, label) {
  if (cond) pass++; else { fail++; fails.push(label); console.log('FAIL: ' + label); }
}
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

// ---------- A. 产物存在与目录边界 ----------
const required = ['pipeline-v0.2.mjs', 'pilot-100.v0.2.draft.json', 'rehearse-v02.mjs', 'v02-report.json', 'findings.md', 'check-v02.mjs'];
for (const f of required) ok(fs.existsSync(P(f)), '产物存在: ' + f);
const dirEntries = fs.readdirSync(HERE).filter((f) => !f.startsWith('.')).sort();
ok(JSON.stringify(dirEntries) === JSON.stringify(required.slice().sort()), '本目录仅含 6 个交付文件: ' + JSON.stringify(dirEntries));

// ---------- B. 源数据只读（44 文件哈希 + mtime） ----------
const live = hashSourceFiles(WS);
ok(Object.keys(live).length === 44, '源文件数 44（实得 ' + Object.keys(live).length + '）');
ok(listSourceFiles(WS).length === 44, 'listSourceFiles=44');
const reportBefore = readJson(REPORT_PATH);
const pilotV01 = readJson(PILOT_V01_PATH);
const pilotV02 = readJson(PILOT_V02_PATH);
ok(JSON.stringify(live) === JSON.stringify(reportBefore.meta.sourceHashesBefore), 'v02-report sourceHashesBefore 与当前源哈希一致');
ok(JSON.stringify(live) === JSON.stringify(reportBefore.meta.sourceHashesAfter), 'v02-report sourceHashesAfter 与当前源哈希一致');
ok(reportBefore.meta.sourceHashesUnchanged === true, 'v02-report sourceHashesUnchanged=true');
ok(JSON.stringify(reportBefore.meta.sourceHashesBefore) === JSON.stringify(reportBefore.meta.sourceHashesAfter), 'v02-report 哈希前后逐项相等');
ok(JSON.stringify(live) === JSON.stringify(pilotV02.meta.sourceHashesBefore), 'pilot v0.2 哈希与当前源一致');
ok(JSON.stringify(live) === JSON.stringify(pilotV01.meta.sourceHashesBefore), 'pilot v0.1 哈希与当前源一致（44 源未变）');
ok(reportBefore.meta.matchesPilotSnapshot === true, 'matchesPilotSnapshot=true');
ok(reportBefore.meta.sourceFiles === 44, 'v02-report sourceFiles=44');
let mtimeBad = 0;
const cut = new Date('2026-12-29T00:00:00+08:00').getTime();
for (const rel of listSourceFiles(WS)) {
  if (fs.statSync(path.join(WS, rel)).mtimeMs >= cut) mtimeBad++;
}
ok(mtimeBad === 0, '44 源文件 mtime 均早于 2026-12-29（异常 ' + mtimeBad + '）');

// ---------- C. 独立重算 population（不经 pipeline.listPopulation） ----------
const rawBoardsDir = path.join(WS, 'content/knowledge/boards');
const indepBySubject = {};
let indepTotal = 0;
for (const f of fs.readdirSync(rawBoardsDir).filter((x) => x.endsWith('.json')).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(rawBoardsDir, f), 'utf8'));
  for (const c of j.cards || []) {
    if (String(c.gsrc?.gaokao ?? '').length > 150) { indepTotal++; indepBySubject[j.board.subject] = (indepBySubject[j.board.subject] || 0) + 1; }
  }
}
const un = JSON.parse(fs.readFileSync(path.join(WS, 'content/knowledge/unassigned.json'), 'utf8'));
for (const c of un.cards || []) {
  if (String(c.gsrc?.gaokao ?? '').length > 150) { indepTotal++; indepBySubject['未分科'] = (indepBySubject['未分科'] || 0) + 1; }
}
ok(indepTotal === 825, '独立重算 population=825（实得 ' + indepTotal + '）');
const R = reportBefore;

// ---------- D. v02-report 总体数字 ----------
ok(R.totals.gaokaoOver150 === 825, 'report totals.gaokaoOver150=825');
ok(R.totals.gatePass === 825, 'report gatePass=825（实得 ' + R.totals.gatePass + '）');
ok(R.totals.gateFail === 0, 'report gateFail=0（实得 ' + R.totals.gateFail + '）');
ok(R.totals.extractionFailures === 0, 'extractionFailures=0');
ok(R.totals.emptyWithoutReason === 0, 'emptyWithoutReason=0');
ok(JSON.stringify(R.totals.bySubject) === JSON.stringify(indepBySubject), 'report bySubject 与独立重算一致');
ok(Object.values(R.totals.bySubject).reduce((a, b) => a + b, 0) === 825, 'bySubject 合计=825');
const st = R.totals.stats;
const expectStats = { stepsMissing: 13, stepsSingle: 98, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 192, noKeyStepPhrase: 13, noCommonPitfallPhrase: 30, noQuote: 335, longSlice: 0 };
for (const [k, v] of Object.entries(expectStats)) ok(st[k] === v, `stats.${k}=${v}（实得 ${st[k]}）`);

// ---------- E. 切片与超 120 ----------
ok(R.slices.threshold === LONG_SLICE_THRESHOLD && LONG_SLICE_THRESHOLD === 120, 'threshold=120');
ok(R.slices.over120.sliceCount === 0, 'over120.sliceCount=0（实得 ' + R.slices.over120.sliceCount + '）');
ok(R.slices.over120.cardCount === 0, 'over120.cardCount=0');
for (const k of SLICE_FIELDS) ok(R.slices.fieldStats[k].over120 === 0, `fieldStats.${k}.over120=0`);
for (const k of SLICE_FIELDS) ok(R.slices.fieldStats[k].maxLen <= 120, `fieldStats.${k}.maxLen<=120（实得 ${R.slices.fieldStats[k].maxLen}）`);
ok(R.slices.maxSlice.length <= 120, '全局 maxSlice<=120（实得 ' + R.slices.maxSlice.length + '）');
ok(R.slices.longSlice.count === 0 && R.slices.longSlice.list.length === 0, 'longSlice.count=0');
const rs = R.slices.resplit;
ok(rs.rawSlicesOver120 === 8, 'resplit.rawSlicesOver120=8（实得 ' + rs.rawSlicesOver120 + '）');
ok(rs.cardCount === 4, 'resplit.cardCount=4（实得 ' + rs.cardCount + '）');
ok(rs.afterOver120 === 0, 'resplit.afterOver120=0');
ok(rs.afterMaxLen === 102, 'resplit.afterMaxLen=102（实得 ' + rs.afterMaxLen + '）');
ok(rs.items.length === 8, 'resplit.items.length=8');
ok(rs.items.every((i) => i.beforeLen > 120 && Array.isArray(i.after) && i.after.length >= 2 && i.after.every((a) => a.len <= 120)), 'resplit 8 条均 >120→多片且每片 <=120');
ok(rs.items.every((i) => i.subject === '英语'), 'resplit 8 条均为英语');
ok(rs.items.filter((i) => i.field === 'angles').length === 4 && rs.items.filter((i) => i.field === 'motherQuestions').length === 4, 'resplit 字段分布 angles 4 + motherQuestions 4');
const prevReport = readJson(PREV_REPORT_PATH);
ok(prevReport.totals.gatePass === 824 && prevReport.totals.gateFail === 1, 'v0.1 基线 gatePass=824/gateFail=1（实际存档）');
ok(prevReport.slices.over120.sliceCount === 8 && prevReport.slices.over120.cardCount === 4, 'v0.1 基线 over120=8/4（与 resplit 对应）');
ok(prevReport.slices.maxSlice.length === 134, 'v0.1 基线 maxSlice=134');

// ---------- F. 模板 ----------
ok(R.templates.anomalies.length === 0, 'template anomalies=0');
ok(R.exceptions.templateAnomalies.length === 0, 'exceptions.templateAnomalies=0');
const histSum = Object.values(R.templates.histogram).reduce((a, b) => a + b, 0);
ok(histSum === 825, 'template histogram 合计=825（实得 ' + histSum + '）');
ok(R.templates.histogram['null'] === 13, "template histogram null=13 对应 stepsMissing");
ok(R.templates.stepsHistogram['0'] === 13 && R.templates.stepsHistogram['1'] === 98, 'stepsHistogram 0:13 / 1:98');
ok(Object.values(R.templates.stepsHistogram).reduce((a, b) => a + b, 0) === 825, 'stepsHistogram 合计=825');

// ---------- G. 异常清单空 ----------
ok(R.exceptions.extractionFailures.length === 0, 'exceptions.extractionFailures 空');
ok(R.exceptions.gateFailures.length === 0, 'exceptions.gateFailures 空');
ok(R.exceptions.emptyWithoutReason.length === 0, 'exceptions.emptyWithoutReason 空');
ok(R.exceptions.longSliceSlices.length === 0, 'exceptions.longSliceSlices 空');
ok(R.exceptions.missingFields.steps === 13 && R.exceptions.missingFields.pitfalls === 0 && R.exceptions.missingFields.motherQuestions === 0 && R.exceptions.missingFields.examples === 192, 'exceptions.missingFields 计数与 stats 一致');
ok(R.exceptions.missingFields.stepsIds.length === 13, 'missingFields.stepsIds 13 条');
ok(R.verdict.all825PassGate === true && R.verdict.canExpandToAll825 === true, 'verdict all825PassGate && canExpandToAll825 = true');
ok(R.meta.selfCheck.pilotV02ItemsDiffVsV01 === 0, 'report meta.selfCheck 显示 pilot 0 差异');

// ---------- H. SX-GN-023 定向修复验证（直接跑抽取器） ----------
const sxB02 = readJson(path.join(WS, 'content/knowledge/boards/SX-B02.json'));
const sxCard = sxB02.cards.find((c) => c.id === 'SX-GN-023');
const sxGa = String(sxCard.gsrc.gaokao);
const sxF = extractFieldsV02(sxGa);
ok(sxF.angles.length === 2, 'SX-GN-023 angles 从 v0.1 的 0 → 2');
ok(sxF.steps.length === 2, 'SX-GN-023 steps = 2（不再吞并常见易错句）');
ok(sxF.template && sxF.template.parts.length === 2 && sxF.template.text === sxF.template.parts.join(' → '), 'SX-GN-023 template parts=2');
ok(sxF.pitfalls.length === 4, 'SX-GN-023 pitfalls = 4');
ok(sxF.motherQuestions.length === 1 && sxF.motherQuestions[0].text === '求 f(x) 在 (0,1] 上的最小值', 'SX-GN-023 motherQuestions 1 条含 (0,1]');
ok(sxF.examples.length === 1, 'SX-GN-023 examples = 1');
ok(!sxF.pitfallsMissingReason && !sxF.examplesMissingReason && !sxF.stepsMissingReason, 'SX-GN-023 不再需要 MissingReason');
ok(validateFields(sxF, sxGa, sxCard.gsrc).length === 0, 'SX-GN-023 validateFields 0 fail');

// ---------- I. pilot v0.2 与 v0.1 逐字段一致 ----------
ok(pilotV02.items.length === 100 && pilotV02.meta.recordCount === 100, 'pilot v0.2 items=100');
ok(pilotV01.items.length === 100, 'pilot v0.1 items=100');
let itemDiff = 0;
for (let i = 0; i < 100; i++) {
  if (JSON.stringify(pilotV01.items[i]) !== JSON.stringify(pilotV02.items[i])) itemDiff++;
}
ok(itemDiff === 0, 'pilot v0.2 与 v0.1 逐条逐字段一致（0 差异，实得 ' + itemDiff + '）');
ok(pilotV02.meta.v01ItemsDiff === 0, 'pilot v0.2 meta.v01ItemsDiff=0');
ok(pilotV02.meta.sourceHashesUnchanged === true, 'pilot v0.2 meta.sourceHashesUnchanged=true');
ok(JSON.stringify(pilotV02.meta.stats) === JSON.stringify({ ...pilotV01.meta.stats, longSlice: 0 }), 'pilot v0.2 stats = v0.1 stats + longSlice:0');
const sample = readJson(SIB('P206首棒-100卡试点', 'sample-100.json'));
ok(pilotV02.items.every((it, i) => it.cardId === sample.items[i].cardId && it.id === 'P206-EXAM-' + String(sample.items[i].slot).padStart(4, '0')), 'pilot v0.2 100 条顺序/cardId/id 与 sample-100 一致');

// 逐条字段门禁 + 原文逐字 equal + 源卡原文一致
const srcMap = new Map();
for (const f of fs.readdirSync(rawBoardsDir).filter((x) => x.endsWith('.json')).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(rawBoardsDir, f), 'utf8'));
  for (const c of j.cards || []) srcMap.set(c.id, c.gsrc || {});
}
for (const c of un.cards || []) srcMap.set(c.id, c.gsrc || {});
let pilotFieldFail = 0, pilotOrigFail = 0, pilotSliceSubFail = 0;
for (const it of pilotV02.items) {
  const g = srcMap.get(it.cardId);
  const ga = String(g?.gaokao ?? '');
  if (it.original.gaokao !== ga) pilotOrigFail++;
  const failsIt = validateFields(it.fields, ga, g);
  if (failsIt.length) pilotFieldFail++;
  for (const k of SLICE_FIELDS) for (const s of it.fields[k]) {
    if (!it.original.gaokao.includes(s.text) || !it.original.gaokao.includes(s.evidence)) pilotSliceSubFail++;
  }
  if (it.fields.template && it.fields.template.parts.some((p) => !it.original.gaokao.includes(p))) pilotSliceSubFail++;
}
ok(pilotOrigFail === 0, 'pilot v0.2 100 条 original.gaokao 与源卡逐字 equal（不一致 ' + pilotOrigFail + '）');
ok(pilotFieldFail === 0, 'pilot v0.2 100 条 validateFields 全过（失败 ' + pilotFieldFail + '）');
ok(pilotSliceSubFail === 0, 'pilot v0.2 100 条切片/模板 parts 均为 original.gaokao 逐字子串（失败 ' + pilotSliceSubFail + '）');

// ---------- J. 重跑确定性 + dry-run 默认不写 ----------
const beforeText = fs.readFileSync(REPORT_PATH, 'utf8');
const r1 = spawnSync(process.execPath, [P('rehearse-v02.mjs')], { encoding: 'utf8', cwd: HERE });
ok(r1.status === 0, '重跑 rehearse-v02.mjs exit 0（stderr: ' + String(r1.stderr || '').slice(0, 200) + '）');
const afterText = fs.readFileSync(REPORT_PATH, 'utf8');
ok(beforeText === afterText, 'rehearse-v02 重跑输出与快照逐字节一致（确定性）');
const pilotBytesBefore = fs.readFileSync(PILOT_V02_PATH);
const dry = spawnSync(process.execPath, [P('pipeline-v0.2.mjs')], { encoding: 'utf8', cwd: HERE });
ok(dry.status === 0 && /DRY-RUN/.test(dry.stdout), 'pipeline-v0.2.mjs 默认 dry-run');
const pilotBytesAfterDry = fs.readFileSync(PILOT_V02_PATH);
ok(sha256(pilotBytesBefore) === sha256(pilotBytesAfterDry), 'dry-run 未改 pilot-100.v0.2.draft.json');
const wr = spawnSync(process.execPath, [P('pipeline-v0.2.mjs'), '--write'], { encoding: 'utf8', cwd: HERE });
ok(wr.status === 0 && /WROTE/.test(wr.stdout) && /v01ItemsDiff=0/.test(wr.stdout), 'pipeline-v0.2.mjs --write exit 0 且 v01ItemsDiff=0');
const pilotBytesAfterWrite = fs.readFileSync(PILOT_V02_PATH);
ok(sha256(pilotBytesBefore) === sha256(pilotBytesAfterWrite), '--write 重跑 pilot v0.2 逐字节一致（确定性）');

// ---------- K. 其他只读边界：content 目录今天未被写入（检查 knowledge 下最新 mtime） ----------
const kn = path.join(WS, 'content/knowledge');
let newest = 0;
for (const f of fs.readdirSync(path.join(kn, 'boards')).filter((x) => x.endsWith('.json'))) newest = Math.max(newest, fs.statSync(path.join(kn, 'boards', f)).mtimeMs);
newest = Math.max(newest, fs.statSync(path.join(kn, 'unassigned.json')).mtimeMs);
ok(newest < cut, 'content/knowledge 最新 mtime 早于 2026-12-29');

console.log('—');
console.log(`check-v02: ${fail === 0 ? 'PASS' : 'FAIL'}（通过 ${pass} / 共 ${pass + fail}）`);
if (fail) { console.log('失败项：\n' + fails.map((x) => ' - ' + x).join('\n')); process.exit(1); }
process.exit(0);