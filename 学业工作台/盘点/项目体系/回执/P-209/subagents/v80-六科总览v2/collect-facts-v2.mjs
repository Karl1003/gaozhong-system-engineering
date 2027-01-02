#!/usr/bin/env node
/**
 * collect-facts-v2.mjs · 第80棒 A线「六科总览 v2（隔离盘点件）」事实采集器
 *
 * 定位：只读采集器，零第三方依赖（Node 22 内置模块）。
 *   读取 回执/P-209/隔离试跑/ 下：
 *     - 六科主卡（每科一包；化学取 v40 回炉复测包，v39 为其前身另列）：
 *         v40 化学 / v41 生物 / v42 语文 / v43 物理 / v44 数学 / v45 英语
 *     - 化学前身 v39（不计入六卡题量，计入「七包合计」断言/截图）
 *     - 两个不计入六科统计的并行窗：v44-化学2024正式化、v42-语文Q10口径对齐候选
 *   只读 data/exam-model-v1.json、reports/build-report.json、reports/verify-report.json、
 *   reports/v2-split-parity.json、reports/*.png 文件清单、index.html 字节/sha256；
 *   不修改任何前序包、SPEC、状态、回执；不联网；不触发构建/verify。
 *
 * 用法：
 *   node collect-facts-v2.mjs            # 打印 Markdown 表 + JSON 摘要，并写 collect-facts-v2.output.txt
 *   node collect-facts-v2.mjs --json    # 只打印 JSON（不写输出文件）
 *
 * 三代 verify schema 兼容：
 *   ① v39—v41 p209/exam-runtime-report/v1：result + assertions/passed，顶层 steps/screenshots/pageErrors/consoleErrors
 *   ② v42     p209/exam-verify-report/v1 ：result + assertions/assertionsPassed，runtime.steps/screenshots/durationMs
 *   ③ v43—v44 p209/exam-verify-report/v1 ：ok + assertions/assertionsPassed，runtime.browser/pageErrors/consoleErrors
 *   ④ v45     p209/exam-verify-report/v1 ：verdict=PASS + pass/total，顶层 steps/screenshots，env.edgeVersion/viewport，errors.pageerrors
 *
 * 注意：v44 model.exam.subjectiveCount=5 只计 kind=subjective 解答题；
 *       自评总题数（含 3 道 fill-in）以 build.counts.selfScore=8 为准。
 *       v45 时长字段为 exam.durationMin（非 durationMinutes），自评 subjectiveCount=12 已含语法填空+写作。
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const p209Dir = path.resolve(here, '..', '..');
const trialDir = path.join(p209Dir, '隔离试跑');

const readJson = (p) => {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch { return null; }
};
const exists = (p) => fs.existsSync(p);
const sha256File = (p) => {
  try { return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); }
  catch { return null; }
};
const arrLen = (x) => (Array.isArray(x) ? x.length : null);
const errLen = (x) => (Array.isArray(x) ? x.length : (x == null ? null : x));

/** 六科主卡：每科一包；化学主卡＝v40（v39 为前身，另列） */
const CARDS = [
  { key: 'v40', subject: '化学', dir: 'v40-化学2024回炉复测闭环', paper: 'HB-016 · 2024 湖北化学', role: '整卷+R2 回炉复测（化学主卡；前身 v39 87/87）' },
  { key: 'v41', subject: '生物', dir: 'v41-生物2026限时模考闭环', paper: 'HB-006 · 2026 湖北生物', role: '整卷+回炉；非选 4×16 为显示假设' },
  { key: 'v42', subject: '语文', dir: 'v42-语文2026限时模考闭环', paper: 'HB-002 · 2026 湖北语文（新高考 I 卷）', role: '口径 A 冻结包（9/27；13/123）；Q10 口径 B 在候选窗' },
  { key: 'v43', subject: '物理', dir: 'v43-物理2026限时模考闭环', paper: 'HB-005 · 2026 湖北物理', role: '多选 4/2/0 + 图 + KaTeX' },
  { key: 'v44', subject: '数学', dir: 'v44-数学2026限时模考闭环', paper: 'HB-001 · 2026 湖北数学（新高考 I 卷）', role: '多选 6k/n 隔离假设 + 填空/解答自评 + KaTeX' },
  { key: 'v45', subject: '英语', dir: 'v45-英语2026非听力限时模考闭环', paper: 'HB-003 · 2026 新高考 I 卷英语（回忆版·非听力裁剪卷）', role: '47 题/120 分裁剪卷；不含听力 30 分' },
];

/** 化学前身包：计入「七包合计」断言/截图，不计入六卡题量（化学在六卡只计 v40 一次） */
const PREDECESSOR = [
  { key: 'v39', subject: '化学（前身）', dir: 'v39-化学2024限时模考闭环', paper: 'HB-016 · 2024 湖北化学', role: 'v40 的整卷前身（手动回炉清单）' },
];

/** 并行/候选窗：不计入六科统计 */
const PARALLEL = [
  { key: 'v44F', dir: 'v44-化学2024正式化', kind: 'formalization', note: 'D4 正式化并行窗（v2-split 样板；overallPass=true），不计入六科统计' },
  { key: 'v42Q10', dir: 'v42-语文Q10口径对齐候选', kind: 'candidate', note: '语文 Q10 multi-exact 口径 B 候选（用户 2027-01-02 裁定），108/108；不计入六科统计' },
];

function collectPackage(pkg) {
  const dir = path.join(trialDir, pkg.dir);
  const out = { ...pkg, dirAbs: dir, exists: exists(dir) };
  if (!out.exists) return out;

  const htmlPath = path.join(dir, 'index.html');
  out.indexHtml = exists(htmlPath) ? { bytes: fs.statSync(htmlPath).size, sha256: sha256File(htmlPath) } : null;

  const model = readJson(path.join(dir, 'data', 'exam-model-v1.json'));
  if (model?.exam) {
    const e = model.exam;
    out.model = {
      modelVersion: model.version ?? null,
      examId: e.id ?? null,
      storageKey: e.storageKey ?? null,
      durationMinutes: e.durationMinutes ?? e.durationMin ?? null,
      durationLabel: e.durationLabel ?? null,
      durationNote: e.durationNote ?? e.timeNote ?? null,
      totalScore: e.totalScore ?? null,
      objectiveScore: e.objectiveScore ?? null,
      subjectiveScore: e.subjectiveScore ?? null,
      objectiveCount: e.objectiveCount ?? null,
      subjectiveCountField: e.subjectiveCount ?? null,
      questionCountField: e.questionCount ?? null,
      reviewRule: e.review?.rule ?? null,
      scoreNote: e.scoreNote ?? null,
      cutNote: e.cutNote ?? null,
    };
  }

  const build = readJson(path.join(dir, 'reports', 'build-report.json'));
  if (build) {
    const counts = build.counts ?? null;
    out.build = {
      ok: build.ok ?? null,
      result: build.result ?? null,
      assertionArrayLength: Array.isArray(build.assertions) ? build.assertions.length : null,
      assertionCountField: typeof build.assertionCount === 'number' ? build.assertionCount : null,
      counts,
      distribution: build.distribution ?? null,
      staticCounts: build.staticCounts ?? null,
      katexRendered: counts?.katexRendered ?? build.katexRendered ?? null,
      figure: counts?.figures ?? build.figure ?? null,
      fignote: counts?.fignotes ?? build.fignote ?? null,
      outputs: build.outputs ?? null,
    };
  }

  const verify = readJson(path.join(dir, 'reports', 'verify-report.json'));
  if (verify) {
    const steps = Array.isArray(verify.steps) ? verify.steps
      : Array.isArray(verify.runtime?.steps) ? verify.runtime.steps : null;
    const shots = Array.isArray(verify.screenshots) ? verify.screenshots
      : Array.isArray(verify.runtime?.screenshots) ? verify.runtime.screenshots : null;
    const pe = verify.pageErrors ?? verify.runtime?.pageErrors ?? verify.errors?.pageerrors ?? null;
    const ce = verify.consoleErrors ?? verify.runtime?.consoleErrors ?? verify.errors?.consoleErrors ?? null;
    const pass = verify.pass ?? verify.assertionsPassed ?? verify.passed ?? null;
    const total = verify.total ?? verify.assertions ?? null;
    const verdict = verify.verdict ?? verify.result ?? (verify.ok === true ? 'PASS(ok=true)' : (verify.ok === false ? 'FAIL(ok=false)' : null));
    out.verify = {
      schema: verify.schema ?? null,
      verdict,
      ok: verify.ok ?? null,
      pass,
      total,
      steps: steps ? steps.length : null,
      screenshotsReported: shots ? shots.length : null,
      pageErrors: errLen(pe),
      consoleErrors: errLen(ce),
      browser: verify.runtime?.browser ?? verify.env?.edgeVersion ?? (typeof verify.edge === 'string' ? verify.edge : (verify.edge?.version ?? null)),
      viewport: verify.runtime?.viewport ?? verify.env?.viewport ?? null,
      durationMs: verify.runtime?.durationMs ?? verify.durationMs ?? null,
      checkedAt: verify.checkedAt ?? verify.startedAt ?? null,
      token: verify.token ?? null,
      topKeys: Object.keys(verify),
    };
  }

  const repDir = path.join(dir, 'reports');
  if (exists(repDir)) {
    const pngs = fs.readdirSync(repDir).filter((f) => /\.png$/i.test(f));
    out.pngFiles = pngs.length;
    out.edgePngFiles = pngs.filter((f) => /^edge-.*\.png$/i.test(f)).length;
    out.pngNames = pngs.sort();
  } else {
    out.pngFiles = 0;
    out.edgePngFiles = 0;
    out.pngNames = [];
  }

  // 题量/自评题数的统一口径：
  // 题量优先 model.questionCount，其次 build.counts.questions；
  // 自评题数优先 build.counts.selfScore（v44 含 3 填空=8），否则 model.subjectiveCount。
  const c = out.build?.counts ?? {};
  out.derived = {
    questions: out.model?.questionCountField ?? c.questions ?? null,
    selfCount: c.selfScore ?? out.model?.subjectiveCountField ?? null,
  };
  return out;
}

function collectParallel(pkg) {
  const dir = path.join(trialDir, pkg.dir);
  const v = readJson(path.join(dir, 'reports', 'verify-report.json'));
  const parity = readJson(path.join(dir, 'reports', 'v2-split-parity.json'));
  const htmlPath = path.join(dir, 'index.html');
  const repDir = path.join(dir, 'reports');
  const pngs = exists(repDir) ? fs.readdirSync(repDir).filter((f) => /\.png$/i.test(f)) : [];
  const steps = Array.isArray(v?.steps) ? v.steps
    : Array.isArray(v?.runtime?.steps) ? v.runtime.steps : null;
  const shots = Array.isArray(v?.screenshots) ? v.screenshots
    : Array.isArray(v?.runtime?.screenshots) ? v.runtime.screenshots : null;
  return {
    ...pkg,
    exists: exists(dir),
    overallPass: v?.overallPass ?? null,
    gates: v?.gates ?? null,
    result: v?.result ?? v?.verdict ?? null,
    schema: v?.schema ?? null,
    assertions: v?.assertions ?? null,
    assertionsPassed: v?.assertionsPassed ?? v?.passed ?? v?.pass ?? null,
    steps: steps ? steps.length : null,
    screenshotsReported: shots ? shots.length : null,
    pngFiles: pngs.length,
    pngNames: pngs.sort(),
    durationMs: v?.runtime?.durationMs ?? v?.durationMs ?? null,
    version: v?.version ?? null,
    storageKey: v?.storageKey ?? null,
    v1Compat: v?.v1CompatSelftest ? { passed: v.v1CompatSelftest.passed, total: v.v1CompatSelftest.total } : null,
    externalCounts: v?.external?.counts ?? null,
    parity: parity ? {
      result: parity.result ?? null,
      casesOk: parity.casesOk ?? null,
      casesTotal: Array.isArray(parity.cases) ? parity.cases.length : null,
      totals: parity.totals ?? null,
      model: parity.model ?? null,
      formalGrader: parity.formalGrader ?? null,
      formalGraderSha256: parity.formalGraderSha256 ?? null,
    } : null,
    htmlBytes: exists(htmlPath) ? fs.statSync(htmlPath).size : null,
  };
}

const cards = CARDS.map(collectPackage);
const predecessors = PREDECESSOR.map(collectPackage);
const parallel = PARALLEL.map(collectParallel);

// ---------------- 合计（实算） ----------------
const sum = (arr, fn) => arr.reduce((a, x) => a + (Number(fn(x)) || 0), 0);
const totals = {
  sixCards: {
    packages: cards.length,
    questions: sum(cards, (x) => x.derived.questions),
    assertions: sum(cards, (x) => x.verify?.total),
    assertionsPassed: sum(cards, (x) => x.verify?.pass),
    pngFiles: sum(cards, (x) => x.pngFiles),
  },
  sevenPackagesInclV39: {
    packages: cards.length + predecessors.length,
    assertions: sum(cards, (x) => x.verify?.total) + sum(predecessors, (x) => x.verify?.total),
    assertionsPassed: sum(cards, (x) => x.verify?.pass) + sum(predecessors, (x) => x.verify?.pass),
    pngFiles: sum(cards, (x) => x.pngFiles) + sum(predecessors, (x) => x.pngFiles),
  },
  predecessorV39: {
    assertions: predecessors[0]?.verify?.total ?? null,
    pngFiles: predecessors[0]?.pngFiles ?? null,
  },
  parallelExcluded: {
    v44F_overallPass: parallel[0]?.overallPass ?? null,
    v42Q10_assertions: `${parallel[1]?.assertionsPassed}/${parallel[1]?.assertions}`,
    v42Q10_png: parallel[1]?.pngFiles ?? null,
  },
};

// ---------------- 输出 ----------------
const cell = (v) => (v === null || v === undefined || v === '' ? '—' : String(v));

function mdTable() {
  const L = [];
  L.push('# collect-facts-v2.mjs 实跑输出（第80棒 A线；数字以 JSON 字段/磁盘文件为准）');
  L.push('');
  L.push(`- 采集时间（脚本运行时）：${new Date().toISOString()}`);
  L.push(`- 采集根：\`${trialDir}\``);
  L.push('- 口径：六科主卡＝v40/v41/v42/v43/v44/v45（化学取 v40）；v39 为化学前身，仅入七包合计；两个并行窗不计入。');
  L.push('');
  L.push('## 表 A · 六科主卡（每科一行）');
  L.push('');
  L.push('| 卡 | 学科 | 卷别 | 题量 | 总分 | 时长(分) | 自动(题/分) | 自评(题/分) | verify pass/total | schema | 步 | 截图(报告/磁盘) | page/console | 浏览器 | index.html B |');
  L.push('| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | --- | --- | ---: |');
  for (const r of cards) {
    const m = r.model || {};
    const v = r.verify || {};
    const auto = (m.objectiveCount != null && m.objectiveScore != null) ? `${m.objectiveCount}/${m.objectiveScore}` : '—';
    const self = (r.derived.selfCount != null && m.subjectiveScore != null) ? `${r.derived.selfCount}/${m.subjectiveScore}` : '—';
    const pass = v.total != null ? `${v.pass}/${v.total}` : '—';
    const err = (v.pageErrors != null || v.consoleErrors != null) ? `${cell(v.pageErrors)}/${cell(v.consoleErrors)}` : '报告无独立错误字段';
    L.push(`| ${r.key} | ${r.subject} | ${r.paper} | ${cell(r.derived.questions)} | ${cell(m.totalScore)} | ${cell(m.durationMinutes)} | ${auto} | ${self} | ${pass} | ${cell(v.schema)} | ${cell(v.steps)} | ${cell(v.screenshotsReported)}/${cell(r.pngFiles)} | ${err} | ${cell(v.browser)} | ${r.indexHtml ? r.indexHtml.bytes : '—'} |`);
  }
  L.push('');
  L.push('## 表 B · 化学前身 v39（不计入六卡题量；计入七包断言/截图合计）');
  L.push('');
  L.push('| 包 | 题量 | 总分 | 时长 | 自动 | 自评 | verify | 步 | 截图磁盘 | page/console | 浏览器 |');
  L.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |');
  for (const r of predecessors) {
    const m = r.model || {};
    const v = r.verify || {};
    L.push(`| ${r.key} | ${cell(r.derived.questions)} | ${cell(m.totalScore)} | ${cell(m.durationMinutes)} | ${m.objectiveCount}/${m.objectiveScore} | ${r.derived.selfCount}/${m.subjectiveScore} | ${v.pass}/${v.total} | ${cell(v.steps)} | ${r.pngFiles} | ${cell(v.pageErrors)}/${cell(v.consoleErrors)} | ${cell(v.browser)} |`);
  }
  L.push('');
  L.push('## 表 C · 合计（脚本实算）');
  L.push('');
  L.push('| 口径 | 包数 | 题量 | 断言 total | 断言 passed | 截图 png（磁盘） |');
  L.push('| --- | ---: | ---: | ---: | ---: | ---: |');
  L.push(`| **六科主卡** v40+v41+v42+v43+v44+v45 | ${totals.sixCards.packages} | **${totals.sixCards.questions}** | **${totals.sixCards.assertions}** | ${totals.sixCards.assertionsPassed} | **${totals.sixCards.pngFiles}** |`);
  L.push(`| 七包合计（加化学前身 v39） | ${totals.sevenPackagesInclV39.packages} | 不合计（v39 与 v40 为同一套 HB-016 卷的两个包，题量相加会重复计 19 题） | **${totals.sevenPackagesInclV39.assertions}** | ${totals.sevenPackagesInclV39.assertionsPassed} | **${totals.sevenPackagesInclV39.pngFiles}** |`);
  L.push('');
  L.push('> 题量合计 144 只对六张主卡求和；v39 与 v40 是同一套 HB-016 卷的两个包（v40 为回炉增强），若把 v39 的 19 题再加会重复计数，故七包口径只合计断言与截图，不合计题量。');
  L.push('');
  L.push('## 表 D · 并行/候选窗（不计入六科统计）');
  L.push('');
  L.push('| 包 | 说明 | 结果 | 断言 | 步 | 截图磁盘 | 关键附加 |');
  L.push('| --- | --- | --- | ---: | ---: | ---: | --- |');
  for (const r of parallel) {
    const extra = [];
    if (r.gates) extra.push(`gates=${Object.entries(r.gates).map(([k, v]) => `${k}=${v}`).join('，')}`);
    if (r.v1Compat) extra.push(`v1Compat=${r.v1Compat.passed}/${r.v1Compat.total}`);
    if (r.externalCounts) extra.push(`external=${JSON.stringify(r.externalCounts)}`);
    if (r.parity) extra.push(`parity=${r.parity.result}（${r.parity.casesTotal} 用例，totals=${JSON.stringify(r.parity.totals)}）`);
    L.push(`| ${r.key} \`${r.dir}\` | ${r.note} | ${cell(r.overallPass ?? r.result)} | ${r.assertionsPassed != null ? `${r.assertionsPassed}/${r.assertions}` : '—'} | ${cell(r.steps)} | ${r.pngFiles} | ${extra.join('；') || '—'} |`);
  }
  L.push('');
  L.push('## 表 E · build-report 关键计数');
  L.push('');
  L.push('```json');
  for (const r of [...cards, ...predecessors]) {
    const b = r.build;
    if (!b) { L.push(`// ${r.key}: 无 build-report`); continue; }
    L.push(`// ${r.key} ${r.dir}`);
    if (b.counts) L.push(JSON.stringify(b.counts));
    if (b.distribution) L.push('distribution=' + JSON.stringify(b.distribution));
    if (b.staticCounts) L.push('staticCounts=' + JSON.stringify(b.staticCounts));
    L.push(`// assertionArrayLength=${b.assertionArrayLength} assertionCountField=${b.assertionCountField} katex=${b.katexRendered} figure=${b.figure} fignote=${b.fignote} ok=${b.ok} result=${b.result}`);
  }
  L.push('```');
  L.push('');
  L.push('## 表 F · model.exam 关键字段（durationNote/scoreNote 截断 220 字）');
  L.push('');
  L.push('| 包 | version | exam.id | storageKey | 时长 | 总分 | 自动 | 自评(题/分) | review | 备注（截断） |');
  L.push('| --- | --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- |');
  const cut = (s) => (s ? String(s).replace(/\s+/g, ' ').slice(0, 220) + (String(s).length > 220 ? '…' : '') : '');
  for (const r of [...cards, ...predecessors]) {
    const m = r.model;
    if (!m) { L.push(`| ${r.key} | 无 model | | | | | | | | |`); continue; }
    const note = cut(m.durationNote || m.scoreNote);
    L.push(`| ${r.key} | ${cell(m.modelVersion)} | ${cell(m.examId)} | ${cell(m.storageKey)} | ${cell(m.durationMinutes)} | ${cell(m.totalScore)} | ${m.objectiveCount}/${m.objectiveScore} | ${r.derived.selfCount}/${m.subjectiveScore} | ${cell(m.reviewRule)} | ${note} |`);
  }
  L.push('');
  L.push('## 表 G · 截图文件清单（reports/*.png，磁盘实测）');
  L.push('');
  for (const r of [...cards, ...predecessors, ...parallel]) {
    L.push(`- **${r.key}**（${r.pngFiles}）：${r.pngNames.map((n) => `\`${n}\``).join('、') || '（无）'}`);
  }
  L.push('');
  return L.join('\n');
}

function jsonDump() {
  return JSON.stringify({
    generatedAt: new Date().toISOString(),
    trialDir,
    totals,
    cards,
    predecessors,
    parallel,
  }, null, 2);
}

const asJson = process.argv.includes('--json');
const out = asJson ? jsonDump() : mdTable() + '\n\n```json\n' + jsonDump() + '\n```\n';
process.stdout.write(out + '\n');
if (!asJson) {
  fs.writeFileSync(path.join(here, 'collect-facts-v2.output.txt'), out, 'utf8');
}
