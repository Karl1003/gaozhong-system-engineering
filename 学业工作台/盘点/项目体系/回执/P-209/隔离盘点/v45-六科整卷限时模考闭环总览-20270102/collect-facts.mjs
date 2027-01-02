#!/usr/bin/env node
/**
 * collect-facts.mjs · 第79棒 B线「六科整卷限时模考闭环横向深化」事实采集器
 *
 * 定位：隔离盘点件的可复跑采集脚本。只读取
 *   回执/P-209/隔离试跑/v39—v45 各包（另含两个并行/候选窗：v44-化学2024正式化、
 *   v42-语文Q10口径对齐候选，均单列不计入六科统计）
 *   以及各包 data/exam-model-v1.json、README.md、SPEC.md；
 * 不修改任何前序包、SPEC、正式件、状态文件；不联网；无第三方依赖（Node 22 内置模块）。
 *
 * 用法：
 *   node collect-facts.mjs            # 打印 Markdown 表 + 机读 JSON 摘要
 *   node collect-facts.mjs --json    # 只打印 JSON
 *
 * 输出：stdout；同时把人类可读部分写入脚本同目录 collect-facts.output.txt（仅本草案目录）。
 * 数字口径：report JSON 字段优先；v45 无 report，数字来自 SPEC.md 正则（标注 SPEC）。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const p209Dir = path.resolve(here, '..', '..');
const trialDir = path.join(p209Dir, '隔离试跑');

const readJson = (p) => {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch { return null; }
};
const readText = (p) => {
  try { return fs.readFileSync(p, 'utf8'); }
  catch { return ''; }
};
const exists = (p) => fs.existsSync(p);
const countRe = (s, re) => (s.match(re) || []).length;

/** 六科主表包（v39/v40 为化学两个包：v39 整卷、v40 回炉复测增强；v45 英语待验收） */
const MAIN = [
  { key: 'v39', dir: 'v39-化学2024限时模考闭环', subject: '化学', paper: 'HB-016 · 2024 湖北化学', role: '整卷限时模考闭环（19 题；v40 为同卷回炉复测增强包）', status: '隔离样板已验收' },
  { key: 'v40', dir: 'v40-化学2024回炉复测闭环', subject: '化学', paper: 'HB-016 · 2024 湖北化学', role: '整卷 + R2 回炉复测闭环（状态键升级，题面/分值同 v39）', status: '隔离样板已验收' },
  { key: 'v41', dir: 'v41-生物2026限时模考闭环', subject: '生物', paper: 'HB-006 · 2026 湖北生物', role: '整卷限时模考 + 回炉复测', status: '隔离样板已验收' },
  { key: 'v42', dir: 'v42-语文2026限时模考闭环', subject: '语文', paper: 'HB-002 · 2026 湖北语文（新高考 I 卷）', role: '整卷限时模考 + 回炉复测', status: '隔离样板已验收' },
  { key: 'v43', dir: 'v43-物理2026限时模考闭环', subject: '物理', paper: 'HB-005 · 2026 湖北物理', role: '整卷限时模考 + 多选部分分 + 图 + KaTeX', status: '隔离样板已验收' },
  { key: 'v44', dir: 'v44-数学2026限时模考闭环', subject: '数学', paper: 'HB-001 · 2026 湖北数学（新高考 I 卷）', role: '整卷限时模考 + 多选比例部分分 + 填空自评 + KaTeX', status: '隔离样板已验收' },
  { key: 'v45', dir: 'v45-英语2026非听力限时模考闭环', subject: '英语', paper: 'HB-003 · 2026 新高考 I 卷英语（回忆版·非听力裁剪卷）', role: '非听力裁剪卷 47 题/120 分；SPEC 已定，产物待主对话验收', status: '本轮新建（待验收）' },
];

/** 并行/候选窗：不计入六科统计，单列 */
const PARALLEL = [
  { key: 'v44F', dir: 'v44-化学2024正式化', kind: 'formalization', note: '并行窗 D4 正式化候选（外部 meta 校验/v1 兼容），不计入六科闭环统计' },
  { key: 'v42Q10', dir: 'v42-语文Q10口径对齐候选', kind: 'candidate', note: '语文 Q10 断句 multi-exact 口径对齐候选（用户 2027-01-02 裁定口径 B；v42 原包冻结不作正式化依据），不计入六科统计' },
];

function collectPackage(pkg) {
  const dir = path.join(trialDir, pkg.dir);
  const out = { ...pkg, dirAbs: dir, exists: exists(dir) };
  if (!out.exists) return out;

  // ---- 文件级 ----
  const htmlPath = path.join(dir, 'index.html');
  out.indexHtml = exists(htmlPath) ? {
    bytes: fs.statSync(htmlPath).size,
    katexHits: countRe(readText(htmlPath), /katex/gi),
    imgTags: countRe(readText(htmlPath), /<img\b/gi),
    localStorageHits: countRe(readText(htmlPath), /localStorage/g),
    externalHttpRefs: countRe(readText(htmlPath), /(?:src|href)\s*=\s*"https?:\/\//gi),
    fetchXhr: countRe(readText(htmlPath), /fetch\(|XMLHttpRequest/g),
  } : null;

  out.assetsFiles = exists(path.join(dir, 'assets'))
    ? fs.readdirSync(path.join(dir, 'assets'), { withFileTypes: true }).filter((e) => e.isFile()).length
    : 0;

  out.readme = exists(path.join(dir, 'README.md'));
  out.spec = exists(path.join(dir, 'SPEC.md'));

  // ---- data model ----
  const model = readJson(path.join(dir, 'data', 'exam-model-v1.json'));
  if (model?.exam) {
    const e = model.exam;
    out.model = {
      version: model.version || null,
      storageKey: e.storageKey || null,
      questionCount: e.questionCount ?? null,
      totalScore: e.totalScore ?? null,
      durationMinutes: e.durationMinutes ?? null,
      objectiveCount: e.objectiveCount ?? null,
      objectiveScore: e.objectiveScore ?? null,
      subjectiveCount: e.subjectiveCount ?? null,
      subjectiveScore: e.subjectiveScore ?? null,
      answerKind: e.answerKind || null,
      durationNote: e.durationNote || model.paper?.durationNote || null,
      scoreNote: e.scoreNote || null,
      reviewRule: e.review?.rule || null,
    };
  }

  // ---- build report ----
  const build = readJson(path.join(dir, 'reports', 'build-report.json'));
  if (build) {
    const ac = build.assertionCount ?? build.assertions ?? null;
    out.build = {
      ok: build.ok ?? build.verdict ?? null,
      verdict: build.verdict || null,
      assertionCount: Array.isArray(ac) ? ac.length : ac,
      counts: build.counts || null,
    };
  }

  // ---- verify report（schema 跨版本不一致，全部做兼容）----
  const verify = readJson(path.join(dir, 'reports', 'verify-report.json'));
  if (verify) {
    const steps = Array.isArray(verify.steps) ? verify.steps
      : Array.isArray(verify.runtime?.steps) ? verify.runtime.steps : null;
    const shots = Array.isArray(verify.screenshots) ? verify.screenshots
      : Array.isArray(verify.runtime?.screenshots) ? verify.runtime.screenshots : null;
    const pe = verify.pageErrors ?? verify.runtime?.pageErrors ?? null;
    const ce = verify.consoleErrors ?? verify.runtime?.consoleErrors ?? null;
    out.verify = {
      ok: verify.ok ?? verify.overallPass ?? null,
      verdict: verify.verdict || null,
      assertions: verify.assertions ?? verify.total ?? null,
      assertionsPassed: verify.assertionsPassed ?? verify.passed ?? verify.pass ?? null,
      passed: verify.passed ?? null,
      failed: Array.isArray(verify.failed) ? verify.failed.length : (verify.failed ?? null),
      steps: steps ? steps.length : (verify.runtimeSteps ?? null),
      screenshots: shots ? shots.length : null,
      pageErrors: Array.isArray(pe) ? pe.length : (pe ?? null),
      consoleErrors: Array.isArray(ce) ? ce.length : (ce ?? null),
      browser: verify.runtime?.browser || null,
      checkedAt: verify.checkedAt || verify.runtime?.checkedAt || null,
    };
  }

  // ---- 截图文件兜底计数（reports/edge-*.png）----
  const repDir = path.join(dir, 'reports');
  if (exists(repDir)) {
    out.edgePngFiles = fs.readdirSync(repDir).filter((f) => /^edge-.*\.png$/i.test(f)).length;
  }

  // ---- v45：无 report，从 SPEC.md 抽契约数字 ----
  if (pkg.key === 'v45') {
    const spec = readText(path.join(dir, 'SPEC.md'));
    const grab = (re) => (spec.match(re) || [])[1] || null;
    out.specFacts = {
      questions: grab(/(\d+)\s*题\s*\/\s*\d+\s*分\s*\/\s*\d+\s*分钟/),
      totalScore: grab(/\d+\s*题\s*\/\s*(\d+)\s*分\s*\/\s*\d+\s*分钟/),
      durationMinutes: grab(/\d+\s*题\s*\/\s*\d+\s*分\s*\/\s*(\d+)\s*分钟/),
      autoQuestions: grab(/自动\s*(\d+)\s*题\s*(\d+(?:\.\d+)?)\s*分/),
      autoScore: grab(/自动\s*\d+\s*题\s*(\d+(?:\.\d+)?)\s*分/),
      selfQuestions: grab(/自评\s*(\d+)\s*题\s*(\d+(?:\.\d+)?)\s*分/),
      selfScore: grab(/自评\s*\d+\s*题\s*(\d+(?:\.\d+)?)\s*分/),
      stepsPlanned: grab(/(\d+)\s*步\s*\+\s*\d+\s*截图/),
      shotsPlanned: grab(/\d+\s*步\s*\+\s*(\d+)\s*截图/),
      katex: /katexRendered\s*[=:]\s*0/.test(spec) ? 0 : null,
      figures: /figure\s*[=:]\s*0/.test(spec) ? 0 : null,
      materials: grab(/(\d+)\s*个材料块/),
      listeningCutScore: grab(/听力\s*(\d+)\s*分/),
    };
  }
  return out;
}

function collectParallel(pkg) {
  const dir = path.join(trialDir, pkg.dir);
  const v = readJson(path.join(dir, 'reports', 'verify-report.json'));
  const htmlPath = path.join(dir, 'index.html');
  const steps = Array.isArray(v?.steps) ? v.steps
    : Array.isArray(v?.runtime?.steps) ? v.runtime.steps : null;
  const shots = Array.isArray(v?.screenshots) ? v.screenshots
    : Array.isArray(v?.runtime?.screenshots) ? v.runtime.screenshots : null;
  const repDir = path.join(dir, 'reports');
  const edgePng = exists(repDir)
    ? fs.readdirSync(repDir).filter((f) => /^edge-.*\.png$/i.test(f)).length : 0;
  return {
    ...pkg,
    exists: exists(dir),
    overallPass: v?.overallPass ?? null,
    result: v?.result ?? null,
    version: v?.version ?? null,
    assertions: v?.assertions ?? null,
    assertionsPassed: v?.assertionsPassed ?? v?.passed ?? null,
    steps: steps ? steps.length : (v?.runtimeSteps ?? null),
    screenshots: shots ? shots.length : edgePng,
    htmlBytes: exists(htmlPath) ? fs.statSync(htmlPath).size : null,
    parity: readJson(path.join(dir, 'reports', 'v2-split-parity.json'))?.result ?? null,
    gates: v?.gates ?? null,
    v1Compat: v?.v1CompatSelftest ? `${v.v1CompatSelftest.passed}/${v.v1CompatSelftest.total}` : null,
    externalCounts: v?.external?.counts ?? null,
  };
}

const rows = MAIN.map(collectPackage);
const parallelRows = PARALLEL.map(collectParallel);

// ---------------- 输出 ----------------
const pad = (s, n) => String(s ?? '').padEnd(n, ' ');
function mdTable() {
  const lines = [];
  lines.push('## 采集器输出（collect-facts.mjs 实跑，数字以 JSON 字段/SPEC 正则为准）');
  lines.push('');
  lines.push('### 表 A · 主表数字（脚本抓取）');
  lines.push('');
  lines.push('| 包 | 学科 | 卷别 | 题量 | 总分 | 自动(题/分) | 自评(题/分) | 时长(分) | 验收 pass/total | 步骤 | 截图 | page/console err | index.html B | KaTeX命中 | img | localStorage |');
  lines.push('| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: |');
  for (const r of rows) {
    const m = r.model || {};
    const v = r.verify || {};
    const f = r.specFacts || {};
    const c = r.build?.counts || {};
    const q = m.questionCount ?? c.questions ?? f.questions ?? '—';
    const total = m.totalScore ?? f.totalScore ?? '—';
    const auto = (m.objectiveCount != null && m.objectiveScore != null)
      ? `${m.objectiveCount}/${m.objectiveScore}`
      : (f.autoQuestions ? `${f.autoQuestions}/${f.autoScore}` : '—');
    // v44 的 model.subjectiveCount=5 只计 kind=subjective；填空 3 题另计，
    // 自评总题数以 build.counts.selfScore=8 为准（5 解答 + 3 填空）。
    const selfQ = c.selfScore ?? m.subjectiveCount;
    const self = (selfQ != null && m.subjectiveScore != null)
      ? `${selfQ}/${m.subjectiveScore}`
      : (f.selfQuestions ? `${f.selfQuestions}/${f.selfScore}` : '—');
    const dur = m.durationMinutes ?? f.durationMinutes ?? '—';
    let pass = '待验收（无 report）';
    if (v.assertions != null) {
      const p = v.assertionsPassed ?? v.passed ?? '?';
      pass = `${p}/${v.assertions}`;
    }
    const steps = v.steps ?? (f.stepsPlanned ? `计划${f.stepsPlanned}` : '—');
    const shots = v.screenshots ?? r.edgePngFiles ?? (f.shotsPlanned ? `计划${f.shotsPlanned}` : '—');
    const err = (v.pageErrors != null || v.consoleErrors != null)
      ? `${v.pageErrors ?? 'n/a'}/${v.consoleErrors ?? 'n/a'}` : '报告无独立字段';
    const html = r.indexHtml ? r.indexHtml.bytes : '—';
    const katex = r.indexHtml ? r.indexHtml.katexHits : (f.katex ?? '—');
    const img = r.indexHtml ? r.indexHtml.imgTags : '—';
    const ls = r.indexHtml ? r.indexHtml.localStorageHits : '—';
    lines.push(`| ${r.key} | ${r.subject} | ${r.paper} | ${q} | ${total} | ${auto} | ${self} | ${dur} | ${pass} | ${steps} | ${shots} | ${err} | ${html} | ${katex} | ${img} | ${ls} |`);
  }
  lines.push('');
  lines.push('> 注：KaTeX命中＝index.html 内 `katex` 字符串出现次数（含内联 CSS 类名/字体名），不等于公式段数；公式段数以 build-report.counts.katexRendered 为准（v43=387、v44=1298）。v42/v43 verify-report 无顶层 pageErrors/consoleErrors 数组，错误数以运行态断言与回执为准（均记 0）。');
  lines.push('');
  lines.push('### 表 B · 并行/候选窗（不计入六科统计）');
  lines.push('');
  lines.push('| 包 | 说明 | verify 结果 | 断言 | 步/截图 | index.html B | parity/v1 | gates/外部校验 |');
  lines.push('| --- | --- | --- | ---: | ---: | ---: | --- | --- |');
  for (const r of parallelRows) {
    const verdict = r.overallPass != null ? `overallPass=${r.overallPass}` : (r.result ?? '—');
    const asserts = (r.assertions != null) ? `${r.assertionsPassed ?? '?'}/${r.assertions}` : '—';
    const st = (r.steps != null || r.screenshots != null) ? `${r.steps ?? '?'}/${r.screenshots ?? '?'}` : '—';
    const compat = [r.parity ? `parity=${r.parity}` : null, r.v1Compat ? `v1Compat=${r.v1Compat}` : null].filter(Boolean).join('；') || '—';
    const gates = r.gates ? Object.entries(r.gates).map(([k, v]) => `${k}=${v}`).join('；') : '';
    const ext = r.externalCounts ? JSON.stringify(r.externalCounts) : '';
    lines.push(`| ${r.key} ${r.dir} | ${r.note} | ${verdict} | ${asserts} | ${st} | ${r.htmlBytes ?? '—'} | ${compat} | ${[gates, ext].filter(Boolean).join('；') || '—'} |`);
  }
  lines.push('');
  lines.push('### 表 C · build-report counts 原样摘录');
  lines.push('');
  lines.push('```json');
  for (const r of rows) {
    if (r.build?.counts) lines.push(`// ${r.key} ${r.dir}\n${JSON.stringify(r.build.counts)}`);
    if (r.specFacts) lines.push(`// ${r.key} SPEC 契约数字（无 build-report）\n${JSON.stringify(r.specFacts)}`);
  }
  lines.push('```');
  lines.push('');
  lines.push('### 表 D · 各包 data/exam-model-v1.json.exam 关键字段');
  lines.push('');
  lines.push('| 包 | version | storageKey | review.rule | durationNote | scoreNote（截断 120 字） |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const r of rows) {
    const m = r.model;
    if (!m) { lines.push(`| ${r.key} | （无 data model） | | | | |`); continue; }
    const cut = (s) => (s ? String(s).replace(/\s+/g, ' ').slice(0, 120) + (String(s).length > 120 ? '…' : '') : '');
    lines.push(`| ${r.key} | ${m.version} | ${m.storageKey} | ${m.reviewRule} | ${cut(m.durationNote)} | ${cut(m.scoreNote)} |`);
  }
  lines.push('');
  return lines.join('\n');
}

function jsonDump() {
  return JSON.stringify({
    generatedAt: new Date().toISOString(),
    trialDir,
    main: rows.map((r) => ({
      key: r.key, dir: r.dir, subject: r.subject, paper: r.paper, role: r.role, status: r.status,
      exists: r.exists,
      indexHtml: r.indexHtml, assetsFiles: r.assetsFiles, readme: r.readme, spec: r.spec,
      model: r.model, build: r.build, verify: r.verify, edgePngFiles: r.edgePngFiles, specFacts: r.specFacts,
    })),
    parallel: parallelRows,
  }, null, 2);
}

const asJson = process.argv.includes('--json');
const out = asJson ? jsonDump() : mdTable() + '\n\n```json\n' + jsonDump() + '\n```\n';
process.stdout.write(out + '\n');
if (!asJson) {
  fs.writeFileSync(path.join(here, 'collect-facts.output.txt'), out, 'utf8');
}
