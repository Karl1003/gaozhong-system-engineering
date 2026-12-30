import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const rel = (p) => path.join(root, p);
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const i = a.indexOf('=');
  return i > 0 ? [a.slice(2, i), a.slice(i + 1)] : [a.slice(2), true];
}));

const sections = [
  { sec: 'YW', id: 'YW-1-1', name: '语文' },
  { sec: 'YY', id: 'YY-0-2', name: '英语' },
  { sec: 'SX', id: 'SX-4-4', name: '数学' },
  { sec: 'WL', id: 'WL-3-4', name: '物理' },
  { sec: 'HX', id: 'HX-1-2', name: '化学' },
  { sec: 'SW', id: 'SW-1-2', name: '生物' }
];

const report = {
  schema: 'shouzhong/p200/p208-p201-five-subject-adoption-status/v0.1',
  generatedAt: new Date().toISOString(),
  patchDraft: '回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/p210-today-five-subject-patch.json',
  patchDraftSha256: sha(rel('回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/p210-today-five-subject-patch.json')),
  p208: { adopted: false, checkExit: null, missing: [], state: {} },
  p201: { adopted: false, checkExit: null, found: {}, missing: [], scannedFiles: 0 },
  verdict: 'PENDING',
  reasons: []
};

const run = (script) => {
  const r = spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8', timeout: 180000, maxBuffer: 16 * 1024 * 1024 });
  return { exit: r.status, out: `${r.stdout || ''}${r.stderr || ''}`.trim() };
};

const walkJson = (dir, out) => {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkJson(p, out);
    else if (e.isFile() && e.name.toLowerCase().endsWith('.json')) out.push(p);
  }
};

const isPlanFor = (o, sec) => {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
  if (o.date !== '2026-12-30' || o.capacityMin !== 30 || !Array.isArray(o.items) || o.items.length !== 2) return false;
  const ids = o.items.map((x) => x && x.taskId);
  if (!ids.includes(`${sec.id}-read`) || !ids.includes(`${sec.id}-drill`)) return false;
  if (!Array.isArray(o.deferred) || o.deferred.length !== 0 || o.emptyState) return false;
  if (o.source?.id !== 'g1-final-2027' || o.source?.version !== '2026-12-29.0') return false;
  return o.items.every((x) => x.reasonCode === 'R3' && x.source === 'slice' && (x.minutes === 10 || x.minutes === 20) && x.unitId === sec.id);
};

const collectPlans = (value, sec, hits, file) => {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) { for (const v of value) collectPlans(v, sec, hits, file); return; }
  if (isPlanFor(value, sec)) hits.push(file);
  for (const v of Object.values(value)) collectPlans(v, sec, hits, file);
};

const stagePath = rel('回执/P-208/stage-pack.example.v0.1.json');
let stage = null;
try { stage = JSON.parse(fs.readFileSync(stagePath, 'utf8')); } catch (e) { report.p208.missing.push(`无法读取 P-208 阶段包: ${e.message}`); }
if (stage) {
  const check = run(rel('回执/P-208/check-stage-pack-v01.mjs'));
  report.p208.checkExit = check.exit;
  if (check.exit !== 0) report.p208.missing.push(`P-208 官方 check exit=${check.exit}`);
  const sectionsObj = stage.scope?.sections || {};
  for (const s of sections) {
    const core = Array.isArray(sectionsObj[s.sec]?.core) ? sectionsObj[s.sec].core : [];
    if (!core.includes(s.id)) report.p208.missing.push(`scope.sections.${s.sec}.core 未含 ${s.id}`);
  }
  const week = Array.isArray(stage.weekPlan) && stage.weekPlan[0] && Array.isArray(stage.weekPlan[0].units) ? stage.weekPlan[0].units : [];
  for (const s of sections) if (!week.includes(s.id)) report.p208.missing.push(`weekPlan[0].units 未含 ${s.id}`);
  if (stage.slice?.unitId !== 'SX-4-4') report.p208.missing.push(`顶层 slice.unitId 偏离 SX-4-4（${stage.slice?.unitId}）`);
  if (stage.nextUnit?.unitId !== 'SX-4-5') report.p208.missing.push(`顶层 nextUnit.unitId 偏离 SX-4-5（${stage.nextUnit?.unitId}）`);
  report.p208.state = {
    scopeSections: Object.fromEntries(Object.entries(sectionsObj).map(([k, v]) => [k, { core: v?.core || [], safe: v?.safe || [] }])),
    weekPlan0Units: week,
    slice: stage.slice?.unitId || null,
    nextUnit: stage.nextUnit?.unitId || null
  };
  report.p208.adopted = report.p208.missing.length === 0;
}

const check201 = run(rel('回执/P-201/check-today-plan.mjs'));
report.p201.checkExit = check201.exit;
if (check201.exit !== 0) report.p201.missing.push(`P-201 官方 check exit=${check201.exit}`);
const files = [];
walkJson(rel('回执/P-201'), files);
report.p201.scannedFiles = files.length;
for (const s of sections) {
  const hits = [];
  for (const f of files) {
    let data;
    try { data = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; }
    collectPlans(data, s, hits, path.relative(root, f).split(path.sep).join('/'));
  }
  if (hits.length) report.p201.found[s.id] = [...new Set(hits)];
  else report.p201.missing.push(`P-201 未找到 ${s.id} 的 adoptedPlan 样例（date=2026-12-30/capacityMin=30/2 items/R3/slice/source=g1-final-2027@2026-12-29.0）`);
}
report.p201.adopted = report.p201.missing.length === 0;

const adoptedCount = (report.p208.adopted ? 1 : 0) + (report.p201.adopted ? 1 : 0);
report.verdict = adoptedCount === 2 ? 'ADOPTED' : adoptedCount === 1 ? 'PARTIAL' : 'PENDING';
for (const m of report.p208.missing) report.reasons.push(`P-208: ${m}`);
for (const m of report.p201.missing) report.reasons.push(`P-201: ${m}`);
report.totals = { adoptedOwners: adoptedCount, totalOwners: 2, closedTODAYCells: adoptedCount === 2 ? 5 : 0, allTODAYCellsClosed: adoptedCount === 2 };

if (args.out) {
  const out = path.resolve(process.cwd(), String(args.out));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
}
console.log(`verify-p208-p201-five-subject-adoption: ${report.verdict} ${adoptedCount}/2（P-208 ${report.p208.adopted ? 'ADOPTED' : 'PENDING'} / P-201 ${report.p201.adopted ? 'ADOPTED' : 'PENDING'}）`);
console.log(` - P-208 官方 check exit=${report.p208.checkExit}；缺项=${report.p208.missing.length}；scope 六节/周计划六节/top slice=SX-4-4 nextUnit=SX-4-5 校验${report.p208.adopted ? '通过' : '未通过'}`);
console.log(` - P-201 官方 check exit=${report.p201.checkExit}；扫描 ${report.p201.scannedFiles} 个 JSON；找到样例 ${Object.keys(report.p201.found).length}/5；缺项=${report.p201.missing.length}`);
console.log(` - TODAY 5 格状态：${adoptedCount === 2 ? '可关闭（仅检测到两份正式变更+官方check exit0，仍需 owner 正式回执由 P-210 签发）' : '仍外部待闭（P-208 与 P-201 未同时采用补丁）'}`);
for (const r of report.reasons.slice(0, 8)) console.log(`   · ${r}`);
process.exit(adoptedCount === 2 ? 0 : 2);
