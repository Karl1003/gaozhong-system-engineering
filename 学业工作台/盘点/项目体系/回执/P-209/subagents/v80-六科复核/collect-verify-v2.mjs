#!/usr/bin/env node
// collect-verify-v2.mjs
// 第80棒 C 线（前半）只读复核采集器：六科隔离卡 v40-v45 + 前身 v39 + Q10 候选 + 化学正式样板。
// 只读：不运行各包 verify.mjs / build.mjs，不写任何被复核目录；仅读取 JSON/MD/文件元数据并打印。
// 用法：
//   node collect-verify-v2.mjs
//   node collect-verify-v2.mjs --base="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑"
// 退出码：0 = 采集完成（即使发现不一致也为 0，不一致以 [DIFF]/[MISS] 标出）；2 = 根目录不可读。

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const args = process.argv.slice(2);
const baseArg = args.find(a => a.startsWith('--base='));
const BASE = baseArg
  ? baseArg.slice('--base='.length)
  : 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑';
const P209 = path.dirname(BASE); // .../回执/P-209

const SIX = [
  { dir: 'v40-化学2024回炉复测闭环', subj: '化学', expect: { id: 'HB-016-2024-chem', q: 19, total: 100, dur: 75, obj: 45, objN: 15, sub: 55, subN: 4, selfN: 4, verify: [109, 109], png: 7 } },
  { dir: 'v41-生物2026限时模考闭环', subj: '生物', expect: { id: 'HB-006-2026-bio', q: 22, total: 100, dur: 75, obj: 36, objN: 18, sub: 64, subN: 4, selfN: 4, verify: [102, 102], png: 9 } },
  { dir: 'v42-语文2026限时模考闭环', subj: '语文', expect: { id: 'HB-002-2026-yuwen', q: 22, total: 150, dur: 150, obj: 27, objN: 9, sub: 123, subN: 13, selfN: 13, verify: [103, 103], png: 5 } },
  { dir: 'v43-物理2026限时模考闭环', subj: '物理', expect: { id: 'HB-005-2026-wuli', q: 15, total: 100, dur: 75, obj: 40, objN: 10, sub: 60, subN: 5, selfN: 5, verify: [220, 220], png: 5 } },
  { dir: 'v44-数学2026限时模考闭环', subj: '数学', expect: { id: 'HB-001-2026-shuxue', q: 19, total: 150, dur: 120, obj: 58, objN: 11, sub: 92, subN: 5, selfN: 8, verify: [218, 218], png: 6, note: 'subjectiveCount=5（解答题）；自评题数 selfScoreCount=8（3 填空+5 解答），任务口径 92(8)' } },
  { dir: 'v45-英语2026非听力限时模考闭环', subj: '英语', expect: { id: 'HB-003-2026-yingyu', q: 47, total: 120, dur: 100, obj: 65, objN: 35, sub: 55, subN: 12, selfN: 12, verify: [93, 93], png: 6, durField: 'durationMin' } },
];
const EXTRA = [
  { dir: 'v39-化学2024限时模考闭环', tag: '前身（不计入六卡，计入七包 932/43）' },
  { dir: 'v42-语文Q10口径对齐候选', tag: 'Q10 口径 B 候选（108/108，单列不计入）' },
];

const KEY_FILES = [
  'index.html',
  'data/exam-model-v1.json',
  'scripts/build.mjs',
  'scripts/verify.mjs',
  'reports/build-report.json',
  'reports/verify-report.json',
  'README.md',
  'SPEC.md',
];

const line = (s = '') => console.log(s);
const pad = (s, n) => String(s ?? '').padEnd(n);

function sha256File(fp) {
  return crypto.createHash('sha256').update(fs.readFileSync(fp)).digest('hex');
}
function tryJson(fp) {
  try { return JSON.parse(fs.readFileSync(fp, 'utf8')); }
  catch (e) { return { __parseError: e.message }; }
}
function walkFiles(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(fp, out);
    else out.push(fp);
  }
  return out;
}
function countPng(reportsDir) {
  if (!fs.existsSync(reportsDir)) return { count: 0, files: [] };
  const files = walkFiles(reportsDir).filter(f => f.toLowerCase().endsWith('.png'));
  return { count: files.length, files: files.map(f => path.basename(f)) };
}
function readmeLead(root) {
  const fp = path.join(root, 'README.md');
  if (!fs.existsSync(fp)) return '(无 README.md)';
  const lines = fs.readFileSync(fp, 'utf8').split(/\r?\n/);
  const quote = lines.filter(l => l.trim().startsWith('>')).map(l => l.trim().replace(/^>\s*/, ''));
  const oneLiner = quote.find(l => /一句话|口径|题.*分|分钟/.test(l)) || quote[0] || '';
  const h1 = lines.find(l => l.startsWith('# ')) || '';
  return { h1: h1.replace(/^#\s*/, ''), lead: oneLiner.slice(0, 300) };
}

// 兼容三代 verify schema
function extractVerify(vr) {
  const out = { schema: vr.schema || '(无 schema)', token: vr.token || '', verdict: '', pass: null, total: null, steps: null, screenshots: null, errors: '', time: '', storageKey: vr.storageKey || '' };
  if (vr.verdict) out.verdict = vr.verdict;
  else if (typeof vr.ok === 'boolean') out.verdict = vr.ok ? 'OK(true)' : 'FAIL(false)';
  else if (vr.result) out.verdict = vr.result;

  if (typeof vr.pass === 'number' && typeof vr.total === 'number') { out.pass = vr.pass; out.total = vr.total; }
  else if (typeof vr.assertions === 'number') {
    out.total = vr.assertions;
    out.pass = vr.assertionsPassed ?? vr.passed ?? null;
  } else if (typeof vr.assertionsPassed === 'number') {
    out.total = vr.assertions ?? null; out.pass = vr.assertionsPassed;
  }

  const steps = Array.isArray(vr.steps) ? vr.steps : (vr.runtime && Array.isArray(vr.runtime.steps) ? vr.runtime.steps : null);
  out.steps = steps ? steps.length : null;
  const shots = Array.isArray(vr.screenshots) ? vr.screenshots : (vr.runtime && Array.isArray(vr.runtime.screenshots) ? vr.runtime.screenshots : null);
  out.screenshots = shots ? shots.length : null;

  const errBags = [vr.errors, vr.runtime, vr].filter(Boolean);
  const pe = errBags.map(b => b.pageerrors ?? b.pageErrors).find(Array.isArray);
  const ce = errBags.map(b => b.consoleErrors).find(Array.isArray);
  if (pe || ce) out.errors = `page=${pe ? pe.length : '字段缺'} console=${ce ? ce.length : '字段缺'}`;
  else out.errors = '字段缺失（报告未记录 error 数组，不能视同 0）';

  out.time = vr.checkedAt || vr.runDate || vr.startedAt || '';
  if (vr.finishedAt) out.time += ` → ${vr.finishedAt}`;
  return out;
}

function extractExam(model) {
  const e = model.exam || {};
  // 题量优先取 questions 数组长度；否则 客观 + 填空(fillCount，数学) + 主观（数学 subjectiveCount 仅解答题）
  const q = Array.isArray(model.questions)
    ? model.questions.length
    : (e.questionCount ?? ((e.objectiveCount || 0) + (e.fillCount || 0) + (e.subjectiveCount || 0)));
  return {
    id: e.id || '',
    duration: e.durationMinutes ?? e.durationMin ?? null,
    durationField: e.durationMinutes !== undefined ? 'durationMinutes' : (e.durationMin !== undefined ? 'durationMin' : '(无时长字段)'),
    total: e.totalScore ?? null,
    obj: e.objectiveScore ?? null, objN: e.objectiveCount ?? null,
    sub: e.subjectiveScore ?? null, subN: e.subjectiveCount ?? null,
    selfN: e.selfScoreCount ?? null,
    q,
    storageKey: e.storageKey || '',
  };
}

function extractBuild(br) {
  if (!br || br.__parseError) return `(build-report 解析失败: ${br?.__parseError || '缺失'})`;
  const ac = typeof br.assertionCount === 'number' ? br.assertionCount
    : Array.isArray(br.assertions) ? br.assertions.length
      : (typeof br.assertions === 'number' ? br.assertions : null);
  const result = br.result ?? (br.ok === true ? 'ok=true' : br.ok === false ? 'ok=false' : '(无 result/ok)');
  const counts = br.counts ? JSON.stringify(br.counts) : '';
  return `result=${result} builtAt=${br.builtAt || ''} assertions=${ac ?? '?'} counts=${counts}`;
}

function hashPinCheck(root, docsText, rel, sha) {
  if (!fs.existsSync(path.join(root, rel))) return '文件缺失';
  const bytes = fs.statSync(path.join(root, rel)).size;
  const hasSha = docsText.includes(sha);
  const hasBytes = docsText.includes(bytes.toLocaleString('en-US')) || docsText.includes(String(bytes));
  return `文档pin: sha${hasSha ? '✓' : '—'} 字节${hasBytes ? '✓' : '—'}`;
}

function processPackage(dir, expect, tag) {
  const root = path.join(BASE, dir);
  line('');
  line('='.repeat(104));
  line(`■ ${dir}${tag ? `  【${tag}】` : ''}`);
  if (!fs.existsSync(root)) { line('  [MISS] 目录不存在'); return null; }

  // 1) 关键文件
  line('  -- 关键文件（字节 / sha256 前 16）--');
  const docsText = ['README.md', 'SPEC.md'].map(f => {
    const fp = path.join(root, f);
    return fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8') : '';
  }).join('\n');
  for (const rel of KEY_FILES) {
    const fp = path.join(root, rel);
    if (!fs.existsSync(fp)) { line(`   [MISS] ${rel}`); continue; }
    const st = fs.statSync(fp);
    const sha = sha256File(fp);
    const pin = ['index.html', 'data/exam-model-v1.json', 'reports/verify-report.json', 'reports/build-report.json'].includes(rel)
      ? `  ${hashPinCheck(root, docsText, rel, sha)}` : '';
    line(`   ${pad(rel, 34)} ${pad(st.size, 9)} B  ${sha.slice(0, 16)}  ${pin}`);
  }

  // 2) verify
  const vrFp = path.join(root, 'reports/verify-report.json');
  let vr = null, v = null;
  if (fs.existsSync(vrFp)) {
    vr = tryJson(vrFp);
    if (vr.__parseError) line(`  [MISS] verify-report.json 解析失败: ${vr.__parseError}`);
    else {
      v = extractVerify(vr);
      line('  -- verify-report --');
      line(`   schema=${v.schema}`);
      line(`   token=${v.token || '(无 token 字段)'}  verdict=${v.verdict}  pass/total=${v.pass}/${v.total}`);
      line(`   steps=${v.steps ?? '(无)'}  报告内 screenshots=${v.screenshots ?? '(无)'}  errors: ${v.errors}`);
      line(`   time=${v.time || '(无 checkedAt/runDate/startedAt)'}`);
      line(`   storageKey=${v.storageKey || '(无)'}`);
    }
  } else line('  [MISS] reports/verify-report.json');

  // 3) 磁盘 png
  const png = countPng(path.join(root, 'reports'));
  line(`  -- reports/ 实测 PNG：${png.count} 张 ${png.count ? '(' + png.files.join(', ') + ')' : ''}`);

  // 4) exam model
  const modelFp = path.join(root, 'data/exam-model-v1.json');
  let ex = null;
  if (fs.existsSync(modelFp)) {
    const model = tryJson(modelFp);
    if (!model.__parseError) {
      ex = extractExam(model);
      line('  -- exam-model.exam --');
      line(`   id=${ex.id}  题量=${ex.q}  总分=${ex.total}  时长=${ex.duration}(${ex.durationField})`);
      line(`   客观=${ex.obj}分/${ex.objN}题  主观=${ex.sub}分/${ex.subN}题  自评题数selfScoreCount=${ex.selfN ?? '(无)'}  storageKey=${ex.storageKey}`);
    }
  } else line('  [MISS] data/exam-model-v1.json');

  // 5) build report
  const brFp = path.join(root, 'reports/build-report.json');
  if (fs.existsSync(brFp)) {
    const br = tryJson(brFp);
    line(`  -- build-report --  ${extractBuild(br)}`);
  } else line('  [MISS] reports/build-report.json');

  // 6) README 口径
  const rm = readmeLead(root);
  line('  -- README 口径（首条引用块）--');
  line(`   H1: ${rm.h1}`);
  line(`   口径: ${rm.lead}`);

  // 7) 期望对比（仅六卡）
  if (expect && ex && v) {
    const diffs = [];
    const eq = (name, actual, wanted) => {
      if (actual !== wanted) diffs.push(`${name} 实测=${actual} 期望=${wanted}`);
    };
    eq('exam.id', ex.id, expect.id);
    eq('题量', ex.q, expect.q);
    eq('总分', ex.total, expect.total);
    eq('时长', ex.duration, expect.dur);
    eq('客观分', ex.obj, expect.obj);
    eq('客观题数', ex.objN, expect.objN);
    eq('主观分', ex.sub, expect.sub);
    eq('subjectiveCount', ex.subN, expect.subN);
    if (expect.selfN !== undefined) eq('自评题数', ex.selfN ?? ex.subN, expect.selfN);
    eq('verify.pass', v.pass, expect.verify[0]);
    eq('verify.total', v.total, expect.verify[1]);
    eq('磁盘png', png.count, expect.png);
    if (diffs.length) {
      line('  [DIFF] 与任务期望不一致：');
      for (const d of diffs) line(`     - ${d}`);
    } else {
      line('  [OK] 题量/分值/时长/verify/截图 与任务期望全部一致');
    }
    if (expect.note) line(`  [NOTE] ${expect.note}`);
  }
  return { dir, v, ex, png: png.count };
}

function formalSample() {
  const dir = 'v44-化学2024正式化';
  const root = path.join(BASE, dir);
  line('');
  line('='.repeat(104));
  line(`■ ${dir}  【正式样板 D4：不计入隔离六卡/七包合计】`);
  const fp = path.join(root, 'reports/verify-report.json');
  const j = tryJson(fp);
  if (j.__parseError) { line('  [MISS/解析失败] ' + j.__parseError); return; }
  line(`  suite=${j.suite}  overallPass=${j.overallPass}`);
  line(`  gates=${JSON.stringify(j.gates)}`);
  line(`  external.overallPass=${j.external?.overallPass}  gates=${JSON.stringify(j.external?.gates)}`);
  line(`  external.counts=${JSON.stringify(j.external?.counts)}`);
  line(`  v1CompatSelftest=${j.v1CompatSelftest?.passed}/${j.v1CompatSelftest?.total} failed=${j.v1CompatSelftest?.failed}`);
  line(`  hb016Sample=${JSON.stringify(j.hb016Sample)}`);
  line(`  scope=${j.scope}`);
  const png = countPng(path.join(root, 'reports'));
  line(`  reports/ PNG=${png.count}（正式样板无截图要求；node_modules/vendor 不计入）`);
  for (const rel of ['README.md', 'package.json', 'schema/exam-model-v1.schema.json', 'schema/question-sample-v2.schema.json', 'reports/v1-compat-selftest.json', 'samples/hb-016-2024-chem/manifest.json']) {
    const fp = path.join(root, rel);
    line(`  ${fs.existsSync(fp) ? '[存在]' : '[缺] '} ${rel}${fs.existsSync(fp) ? ' (' + fs.statSync(fp).size + ' B)' : ''}`);
  }
}

function keyPaths() {
  line('');
  line('='.repeat(104));
  line('■ 关键路径状态（只读）');
  const v46 = path.join(BASE, 'v46-六科统一入口');
  if (fs.existsSync(v46)) {
    const files = walkFiles(v46).map(f => path.relative(v46, f).replace(/\\/g, '/') + ' (' + fs.statSync(f).size + ' B)');
    line(`  v46 目录存在；文件 ${files.length} 个：`);
    files.forEach(f => line('    - ' + f));
  } else line('  [MISS] v46-六科统一入口 目录不存在');

  const pd = path.join(P209, '隔离盘点');
  if (fs.existsSync(pd)) {
    line('  隔离盘点/ 顶层：');
    fs.readdirSync(pd, { withFileTypes: true }).forEach(e => line(`    - ${e.isDirectory() ? '[D]' : '[F]'} ${e.name}`));
  }
  const stateFp = path.join(P209, '..', '..', '状态', 'P-209.json');
  if (fs.existsSync(stateFp)) {
    const s = tryJson(stateFp);
    line(`  状态/P-209.json: updatedAt=${s.updatedAt}`);
    line(`    updatedBy=${String(s.updatedBy).slice(0, 120)}`);
    line(`    lastReceipt=${s.lastReceipt}`);
    line(`    nextAction=${String(s.nextAction).slice(0, 220)}...`);
  } else line('  [MISS] 状态/P-209.json: ' + stateFp);

  const relay = path.join(P209, '..', '..', '接力入口', '应试专项.md');
  if (fs.existsSync(relay)) {
    const txt = fs.readFileSync(relay, 'utf8');
    const m = txt.match(/^- 本次下一棒：(.+)$/m);
    line('  接力入口「本次下一棒」: ' + (m ? m[1].slice(0, 260) + '...' : '(未匹配到行)'));
  }
  const gap = path.join(P209, '20261230-六科应试覆盖与缺口账.md');
  if (fs.existsSync(gap)) {
    const txt = fs.readFileSync(gap, 'utf8');
    const heads = [...txt.matchAll(/^## .*?第([一二三四五六七八九十百零0-9]+)轮[^\n]*/gm)].map(m => m[0]);
    line(`  缺口账「第X轮」标题匹配 ${heads.length} 个；末段：${heads[heads.length - 1] || '(无)'}`);
  }
}

function main() {
  line('collect-verify-v2.mjs · P-209 第80棒 C 线只读复核');
  line('BASE = ' + BASE);
  line('生成时间(本机) = ' + new Date().toISOString() + '（仅采集器运行时间，不写入任何被复核包）');
  if (!fs.existsSync(BASE)) { console.error('根目录不可读: ' + BASE); process.exit(2); }

  const sixResults = [];
  for (const p of SIX) sixResults.push(processPackage(p.dir, p.expect));
  for (const p of EXTRA) processPackage(p.dir, null, p.tag);
  formalSample();

  // 合计
  line('');
  line('='.repeat(104));
  line('■ 合计核对');
  const sumQ = sixResults.reduce((a, r) => a + (r?.ex?.q || 0), 0);
  const sumA = sixResults.reduce((a, r) => a + (r?.v?.total || 0), 0);
  const sumPng = sixResults.reduce((a, r) => a + (r?.png || 0), 0);
  line(`  六科隔离卡（v40-v45）：题量 ${sumQ}（期望 144）；断言 ${sumA}（期望 845）；reports PNG ${sumPng}（期望 38 = 7+9+5+5+6+6）`);
  // 七包 = 六卡 + v39
  const v39Fp = path.join(BASE, 'v39-化学2024限时模考闭环', 'reports/verify-report.json');
  let a39 = 0, png39 = 0;
  if (fs.existsSync(v39Fp)) {
    const v = extractVerify(tryJson(v39Fp));
    a39 = v.total || 0;
    png39 = countPng(path.join(BASE, 'v39-化学2024限时模考闭环', 'reports')).count;
  }
  line(`  七包（+v39 前身）：断言 ${sumA + a39}（期望 932 = 845+${a39}）；截图 ${sumPng + png39}（期望 43 = 38+${png39}）`);
  line('  对照：旧 v45 总览「六主包 v39-v44」= 断言 839、截图 37（5+7+9+5+5+6），加英语 v45 后为 932/43；「六主包」是七包口径的旧命名，不等于六科卡 845/38。');
  line('  注：Q10 候选 108/108 与正式样板均不计入上述合计；Q10 候选自带 5 张 PNG。');

  keyPaths();
  line('');
  line('采集结束（只读，未复跑 verify/build，未修改任何文件）。');
}

main();
