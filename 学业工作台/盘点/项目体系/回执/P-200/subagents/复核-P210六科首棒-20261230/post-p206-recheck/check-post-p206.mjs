import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const reviewDir = path.resolve(here, '..');
const projectSystem = path.resolve(here, '../../../../..');
const appRoot = path.resolve(projectSystem, '../..');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const errors = [];
const must = (cond, msg) => { if (!cond) errors.push(msg); };

const EXPECT_SEC = {
  'YW-1-1': { total: 4, 可用: 1, 待修: 0, 待接: 0, 无配套: 3, nine: [9, 0] },
  'YY-0-2': { total: 4, 可用: 0, 待修: 0, 待接: 0, 无配套: 4, nine: [9, 0] },
  'SX-4-4': { total: 5, 可用: 2, 待修: 2, 待接: 1, 无配套: 0, nine: [9, 0] },
  'WL-3-4': { total: 10, 可用: 3, 待修: 4, 待接: 0, 无配套: 3, nine: [7, 2] },
  'HX-1-2': { total: 16, 可用: 9, 待修: 6, 待接: 0, 无配套: 1, nine: [9, 0] },
  'SW-1-2': { total: 13, 可用: 6, 待修: 5, 待接: 0, 无配套: 2, nine: [9, 0] }
};

let adoptionLine = '';
try {
  const out = execFileSync(process.execPath, [path.join(reviewDir, 'adoption-pack/check-adoption-pack.mjs')], { encoding: 'utf8' });
  adoptionLine = out.split(/\r?\n/)[0] || '';
  must(out.includes('check-adoption-pack: PASS'), 'adoption-pack 校验未 PASS');
  must(out.includes('PATCH 块 43'), 'adoption-pack 校验输出的 PATCH 块不是 43');
  must(out.includes('OLD 全部在目标文件当前唯一命中'), 'adoption-pack 校验未确认 OLD 唯一命中');
  must(out.includes('试跑 PASS'), 'adoption-pack 校验未确认 P-210 v1.1 草案试跑 PASS');
} catch (e) {
  errors.push(`重跑 adoption-pack 校验失败: ${String(e.message).slice(0, 200)}`);
}

let draftLine = '';
try {
  const out = execFileSync(process.execPath, [path.join(reviewDir, 'adoption-pack/patches/check-p210-reconcile.v1.1.draft.mjs'), projectSystem], { encoding: 'utf8' });
  draftLine = out.trim();
  must(/PASS/.test(out) && out.includes('links=52') && out.includes('可用21') && out.includes('待修17') && out.includes('待接1') && out.includes('无配套13'), `check-p210-reconcile.v1.1.draft 试跑输出不符: ${draftLine}`);
} catch (e) {
  errors.push(`试跑 check-p210-reconcile.v1.1.draft 失败: ${String(e.message).slice(0, 200)}`);
}

const v11Path = path.join(projectSystem, '回执/P-205/unitId-targetId-map.v1.1.json');
const v11Sha = sha256(v11Path);
must(v11Sha === 'a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297', `v1.1 映射 sha256 变化: ${v11Sha}`);
const v11 = readJson(v11Path);
const grand = { total: 0, 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
const perSecOut = [];
for (const [sec, exp] of Object.entries(EXPECT_SEC)) {
  const rows = v11.links.filter((r) => r.unitId === sec);
  const c = { total: rows.length, 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
  for (const r of rows) {
    if (c[r.status] === undefined) errors.push(`${sec} 非法 status ${r.status}`);
    else c[r.status] += 1;
  }
  for (const k of ['total', '可用', '待修', '待接', '无配套']) {
    if (c[k] !== exp[k]) errors.push(`${sec} ${k} 期望 ${exp[k]}，实得 ${c[k]}`);
    grand[k] += c[k];
  }
  perSecOut.push(`${sec}=${c.total}(${c.可用}/${c.待修}/${c.待接}/${c.无配套})`);
}
must(grand.total === 52 && grand.可用 === 21 && grand.待修 === 17 && grand.待接 === 1 && grand.无配套 === 13, `六节合计不符: ${JSON.stringify(grand)}`);

const nine = readJson(path.join(projectSystem, '回执/P-209/六科九面样板数据-v0.1.json'));
must(nine.summary?.filledFaces === 52 && nine.summary?.gapFaces === 2, `九面摘要不符: ${JSON.stringify(nine.summary)}`);
const subjects = nine.subjects || [];
let filledSum = 0;
let gapSum = 0;
for (const [sec, exp] of Object.entries(EXPECT_SEC)) {
  const rec = subjects.find((s) => s.sectionId === sec);
  if (!rec) { errors.push(`九面缺 subjects[${sec}]`); continue; }
  const faces = Array.isArray(rec.faces) ? rec.faces : Object.values(rec.faces || {});
  must(faces.length === 9, `九面 ${sec} faces 数 ${faces.length} ≠ 9`);
  const f = faces.filter((x) => x.status === 'filled').length;
  const g = faces.filter((x) => x.status === 'gap').length;
  if (f !== exp.nine[0] || g !== exp.nine[1]) errors.push(`九面 ${sec} 期望 ${exp.nine[0]}/${exp.nine[1]}，实得 ${f}/${g}`);
  filledSum += f;
  gapSum += g;
  const by = nine.summary.bySection?.[sec];
  if (!by || by.filled !== exp.nine[0] || by.gap !== exp.nine[1]) errors.push(`九面 summary.bySection.${sec} 不符`);
  if (rec.coverage?.filled !== exp.nine[0] || rec.coverage?.gap !== exp.nine[1]) errors.push(`九面 ${sec} coverage 不符`);
}
must(filledSum === 52 && gapSum === 2 && filledSum + gapSum === 54, `九面逐节合计不符: ${filledSum}/${gapSum}`);

const metaPath = path.join(appRoot, 'content/knowledge/exam-structured/meta.json');
const metaSha = sha256(metaPath);
must(metaSha === '65c5cb7630c66079c9684ec2c578ce3d0931f10697b9901c35c159a5336f9f4b', `P-206 meta.json sha256 不符: ${metaSha}`);
must(metaSha.startsWith('65c5cb76') && metaSha.endsWith('9f4b'), 'meta sha256 前缀/后缀不符 65c5cb76…9f4b');
const meta = readJson(metaPath);
must(meta.stats?.slices?.total === 7896, `meta stats.slices.total 期望 7896，实得 ${meta.stats?.slices?.total}`);
must(meta.stats?.templateParts === 1796, `meta stats.templateParts 期望 1796，实得 ${meta.stats?.templateParts}`);
must(meta.stats?.stepsSingle === 99, `meta stats.stepsSingle 期望 99，实得 ${meta.stats?.stepsSingle}`);
must(meta.totalRecords === 825, `meta totalRecords 期望 825，实得 ${meta.totalRecords}`);
must(meta.stats?.over120 === 0 && meta.stats?.longSlice === 0, 'meta over120/longSlice 非 0');

let p206CheckTail = '';
try {
  const out = execFileSync(process.execPath, [path.join(projectSystem, '回执/P-206/check-exam-structured.mjs')], { cwd: appRoot, encoding: 'utf8' });
  must(out.includes('check-exam-structured: PASS（通过 60 / 共 60，失败 0）'), 'P-206 check 未 60/60 PASS');
  must(out.includes('slices=7896') && out.includes('templateParts=1796'), 'P-206 check 输出 slices/templateParts 不符');
  must(out.includes('文本块=40293'), 'P-206 check 输出 E04 文本块不是 40293');
  must(out.includes(`meta=${metaSha}`), 'P-206 check 输出 meta 哈希不一致');
  p206CheckTail = out.trim().split(/\r?\n/).slice(-4).join(' | ');
} catch (e) {
  errors.push(`运行 P-206 check-exam-structured 失败: ${String(e.message).slice(0, 200)}`);
}

const sampleQ = {
  'YW-1-1': ['deepen-KK', 'items[57]'],
  'YY-0-2': ['QJ-YY-YD-002-01'],
  'SX-4-4': ['TEXTBOOK-SX-57'],
  'WL-3-4': ['TEXTBOOK-WL-143'],
  'HX-1-2': ['deepen-KK', 'items[28]'],
  'SW-1-2': ['deepen-KK', 'items[40]']
};
const edDir = path.join(appRoot, 'content/knowledge/exam-structured');
const edFiles = fs.readdirSync(edDir).filter((f) => f.endsWith('.json') && f !== 'schema.v0.2.json');
const corpus = edFiles.map((f) => fs.readFileSync(path.join(edDir, f), 'utf8')).join('\n');
let directHits = 0;
for (const [sec, toks] of Object.entries(sampleQ)) {
  const hit = toks.some((t) => corpus.includes(t));
  if (hit) directHits += 1;
  must(!hit, `${sec} 样板题 ID 直接出现在 exam-structured（需复核直接映射）`);
}
let qRefFields = 0;
for (const f of edFiles) {
  const j = JSON.parse(fs.readFileSync(path.join(edDir, f), 'utf8'));
  for (const r of j.records || []) if (/"questionId"|"sectionId"|"questionRef"/.test(JSON.stringify(r))) qRefFields += 1;
}
must(qRefFields === 0, `exam-structured 出现 questionId/sectionId/questionRef 字段 ${qRefFields} 条`);

if (errors.length) {
  console.error('FAIL');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log(`check-post-p206: PASS`);
console.log(` - adoption-pack 重跑：PASS（PATCH 43 块 OLD 仍唯一命中；check-p210-reconcile.v1.1.draft 试跑：${draftLine}）`);
console.log(` - 六节 links=${grand.total}（可用${grand.可用}/待修${grand.待修}/待接${grand.待接}/无配套${grand.无配套}）不变：${perSecOut.join(' · ')}；v1.1 sha256=${v11Sha.slice(0, 8)}…${v11Sha.slice(-4)}`);
console.log(` - 九面=54（有据${filledSum}/缺口${gapSum}）不变；WL-3-4=7/2，其余五节 9/0`);
console.log(` - P-206 meta：sha256=${metaSha.slice(0, 8)}…${metaSha.slice(-4)}；records=${meta.totalRecords}；slices=${meta.stats.slices.total}；templateParts=${meta.stats.templateParts}；stepsSingle=${meta.stats.stepsSingle}；over120=${meta.stats.over120}/longSlice=${meta.stats.longSlice}`);
console.log(` - P-206 check：${p206CheckTail}`);
console.log(` - 六节样板题 → exam-structured 直接命中=${directHits}/6；questionId/sectionId 字段=${qRefFields} 条（0 直接映射，详见 POST-P206-RECHECK.md）`);
process.exit(0);