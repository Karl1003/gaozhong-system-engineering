import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const rel = (p) => path.join(root, p);
const readJson = (p) => JSON.parse(fs.readFileSync(rel(p), 'utf8'));
const sha = (fullPath) => crypto.createHash('sha256').update(fs.readFileSync(fullPath)).digest('hex');
const lines = [];
const failures = [];
let passed = 0;
const log = (s) => lines.push(s);
const check = (label, cond, detail = '') => {
  if (cond) { passed += 1; log(`PASS ${label}${detail ? ` | ${detail}` : ''}`); }
  else { failures.push(label); log(`FAIL ${label}${detail ? ` | ${detail}` : ''}`); }
};

const base = '回执/P-200';
const matrix = `${base}/topic-interop-matrix`;
const jsonPath = `${matrix}/20261230-P200专题数据信息能力互通矩阵.json`;
const mdPath = `${matrix}/20261230-P200专题数据信息能力互通矩阵.md`;
const receipt = `${base}/20261230-20点专题互通矩阵回执.md`;

const r = spawnSync(process.execPath, [`${matrix}/check-p200-topic-interop-matrix.mjs`], { cwd: root, encoding: 'utf8', timeout: 300000, maxBuffer: 64 * 1024 * 1024 });
const out = `${r.stdout || ''}${r.stderr || ''}`.trim();
const tail = out.split(/\r?\n/).filter(Boolean).slice(-1)[0] || '';
check('矩阵 checker', r.status === 0 && /PASS 96\/96/.test(out), `exit=${r.status} ${tail}`);
if (r.status !== 0) log(out);

for (const p of [jsonPath, mdPath, `${matrix}/build-p200-topic-interop-matrix.mjs`, `${matrix}/check-p200-topic-interop-matrix.mjs`, receipt]) check(`产物存在 ${p}`, fs.existsSync(rel(p)));
const matrixDir = fs.readdirSync(rel(matrix)).sort();
check('矩阵目录仅 4 个交付文件', JSON.stringify(matrixDir) === JSON.stringify(['20261230-P200专题数据信息能力互通矩阵.json', '20261230-P200专题数据信息能力互通矩阵.md', 'build-p200-topic-interop-matrix.mjs', 'check-p200-topic-interop-matrix.mjs'].sort()), matrixDir.join(', '));

const pins = {
  '回执/P-205/unitId-targetId-map.v1.1.json': 'a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297',
  'content/knowledge/exam-structured/meta.json': '65c5cb7630c66079c9684ec2c578ce3d0931f10697b9901c35c159a5336f9f4b',
  '回执/P-203/sx44-objective-samples-20plus.json': '5b02e90f45c6dbcd9817a42ab345c6a6e29d76a2779abf7bbb1319cf8f99af16',
  '回执/P-204/check-relearn-path-result.json': '25e9734d08d1641e06db8c8a91b432c78deed614409d851c6c45d259317f2926',
  '回执/P-208/stage-pack.example.v0.1.json': '3000e3e71832e24e0acf5f7fbe39a8d12c053a992d3ab3fcb48644721b8e02cf',
  '回执/P-201/check-today-plan.mjs': '7956c583b1ec4ecb66a7767c294f1b2f86c1985bc90367b86495fd74a89ece41',
  '回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json': '738a2b530e317c1a8ba27b4524fb135522c4fadee0dc7e7f1b3d9079c65365bc',
};
for (const [p, expected] of Object.entries(pins)) {
  const full = p.startsWith('content/') ? path.resolve(root, '../../', p) : rel(p);
  check(`源哈希未变 ${p}`, fs.existsSync(full) && sha(full) === expected, expected.slice(0, 16) + '…');
}

const j = readJson(jsonPath);
check('矩阵 8 专题/6 总线/13 路由/6 科', j.summary.topicsTotal === 8 && j.summary.busesTotal === 6 && j.summary.routesTotal === 13 && j.summary.sixSubjectsTotal === 6, JSON.stringify({ t: j.summary.topicsTotal, b: j.summary.busesTotal, r: j.summary.routesTotal, s: j.summary.sixSubjectsTotal }));
check('矩阵端到端 Ready 0/13、六科 Ready 0/6', j.summary.routesEndToEndReady === 0 && j.summary.sixSubjectsReady === 0, `routes=${j.summary.routesEndToEndReady}/${j.summary.routesTotal}`);
check('矩阵 P-205/P-206/P-204 关键数', j.summary.p205Whole.total === 64 && j.summary.p205Whole.available === 24 && j.summary.p205SixSectionSubset.total === 52 && j.summary.p205SixSectionSubset.available === 21 && j.summary.p206Exam.totalRecords === 825 && j.summary.p206Exam.slices === 7896 && j.summary.p206Exam.textBlocks === 40293 && j.summary.p204Relearn.realNextDay === false, '');

const s200 = readJson('状态/P-200.json');
check('P-200 状态 20:06 已登记', s200.updatedAt === '2026-12-30T20:06:00+08:00' && String(s200.updatedBy).includes('专题互通矩阵') && s200.lastReceipt === receipt && fs.existsSync(rel(s200.lastReceipt)), s200.updatedAt);
check('P-200 nextAction 含矩阵', String(s200.nextAction).includes('【P-200 20:06 专题互通矩阵】') && String(s200.nextAction).includes('topic-interop-matrix') && String(s200.nextAction).includes('P-208/P-201 五科补丁采用'), '');
check('P-200 notes 追加第五十八接续二十四', String(s200.notes).includes('第五十八接续二十四') && String(s200.notes).includes('topic-interop-matrix'), '');
check('P-200 focus 不含 P-209', !s200.focus.includes('P-209') && s200.focus.includes('P-210'), s200.focus.join(','));

const s210 = readJson('状态/P-210.json');
const rec = s210.readonlyReconcile?.topicInteropMatrix;
check('P-210 登记 topicInteropMatrix', Boolean(rec) && rec.receipt === receipt && rec.json === jsonPath && rec.markdown === mdPath && rec.check === `${matrix}/check-p200-topic-interop-matrix.mjs`, rec?.json || 'missing');
for (const k of ['receipt', 'json', 'markdown', 'check']) if (rec?.[k]) check(`P-210 登记路径存在 ${k}`, fs.existsSync(rel(rec[k])), rec[k]);
check('P-210 notes 追加第五十八接续二十四', String(s210.notes).includes('第五十八接续二十四') && String(s210.updatedBy).includes('20:06 专题互通矩阵'), '');

log('');
log(`check-p200-interop-closeout-20261230: ${failures.length ? 'FAIL' : 'PASS'} ${passed}/${passed + failures.length}`);
if (failures.length) log(`FAILED: ${failures.join(' ; ')}`);
console.log(lines.join('\n'));
process.exit(failures.length ? 1 : 0);
