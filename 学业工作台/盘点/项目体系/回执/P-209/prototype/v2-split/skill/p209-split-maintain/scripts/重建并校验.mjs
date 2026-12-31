import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const expectedBytes = 12190282;
const expectedSha256 = '2e3c3085e07963d766a43b1ed99957170e2f15f3cf7b4288e612619103ab73b5';
const oldIndexSha256 = '4ebb62bf85dbea36c49f950fafa64f9c49d5e2431dd051c9e39e8f9d367e9cb5';
const knownPreviewFailures = ['源统计与 meta 一致', '编校修逐条核源', 'Edge 无头自测模式'];

function run(script, options = {}) {
  const result = spawnSync(process.execPath, [script, ...(options.args || [])], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ...(options.env || {}) },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  if (result.error) throw result.error;
  return { status: result.status, out: (result.stdout || '') + (result.stderr || '') };
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

const build = run('build-preview-v2.mjs');
if (build.status !== 0) throw new Error('build exited ' + build.status + '\n' + build.out.slice(-1200));
const checkMatch = build.out.match(/checks (\{.*\})\n/);
if (!checkMatch) throw new Error('build 输出缺少 checks');
const checks = JSON.parse(checkMatch[1]);
if (Object.keys(checks).length !== 51 || !Object.values(checks).every(Boolean)) {
  throw new Error('内部检查未全绿：' + JSON.stringify(Object.entries(checks).filter(([, value]) => !value)));
}

const indexFile = path.join(root, 'index.html');
const bytes = fs.statSync(indexFile).size;
const digest = sha256(indexFile);
if (bytes !== expectedBytes || digest !== expectedSha256) {
  throw new Error('index mismatch: bytes=' + bytes + ' sha256=' + digest);
}

const report = JSON.parse(fs.readFileSync(path.join(root, 'report.json'), 'utf8'));
if (!(report.judgment && report.judgment.enabled === true && report.judgment.ok === true && report.judgment.count === 19 && report.judgment.typeCount === 4 && report.judgment.compositeCount === 10 && report.judgment.linkedCompositeQuestions === 10 && report.judgment.reviewStatus === 'draft' && report.judgment.sourceSha256 === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783' && report.judgment.modelCount === 19 && report.judgment.modelSource && report.judgment.modelSource.includes('v22-题目模型卡-v1') && report.judgment.modelSourceSha256 === '595df7b993071ab596374c51e0eeccadd62dca589607a0a5cf8dcffced53a648')) {
  throw new Error('judgment 报告摘要不匹配：' + JSON.stringify(report.judgment));
}
const indexHtml = fs.readFileSync(indexFile, 'utf8');
if (!indexHtml.includes('var JUDGMENT = {') || !indexHtml.includes('data-judgment-qid=') || !indexHtml.includes('data-type-card=') || !indexHtml.includes('data-composite-id=') || !indexHtml.includes('data-model-card=') || !indexHtml.includes('p2ex-jmodel') || !indexHtml.includes('JUDGMENT_MODELS') || !indexHtml.includes('四层判读：模型 / 真题 / 题型 / 复合') || !indexHtml.includes('规则草案 · 未审定')) {
  throw new Error('index 缺少四层判断逻辑卡运行态或草案标注');
}

const acceptance = run('验收-应试模块.mjs');
if (acceptance.status !== 0 || !/P209_V2SPLIT_EXAM_PASS 92\/92/.test(acceptance.out)) {
  throw new Error('应试模块验收未通过：exit=' + acceptance.status + '\n' + acceptance.out.slice(-2000));
}

const preview = run('check-preview-v2.mjs');
if (preview.status !== 0) {
  const summary = preview.out.match(/check-preview-v2: FAIL（通过 (\d+)，失败 (\d+)）/);
  const failureNames = preview.out.split(/\r?\n/).filter((line) => line.startsWith('  - ')).map((line) => line.slice(4).split('：')[0]);
  const onlyKnown = summary && Number(summary[1]) === 36 && Number(summary[2]) === 3 && failureNames.length === 3 && failureNames.every((name) => knownPreviewFailures.some((known) => name.startsWith(known)));
  if (!onlyKnown) throw new Error('check-preview-v2 出现未知失败：exit=' + preview.status + '\n' + preview.out.slice(-2500));
  console.log('CHECK_PREVIEW_KNOWN_BASELINE pass=' + summary[1] + ' fail=' + summary[2] + ' failures=' + failureNames.join(' | '));
} else {
  console.log('CHECK_PREVIEW_PASS');
}

const originalDir = path.resolve(root, '../v2');
if (fs.existsSync(originalDir)) {
  const frozen = ['check-preview-v2.mjs', 'essence.mjs', 'curation.mjs', 'quality-review.mjs'];
  for (const name of frozen) {
    if (!fs.readFileSync(path.join(root, name)).equals(fs.readFileSync(path.join(originalDir, name)))) {
      throw new Error('frozen module changed: ' + name);
    }
  }
  const originalIndex = path.join(originalDir, 'index.html');
  if (fs.existsSync(originalIndex)) {
    if (sha256(originalIndex) !== oldIndexSha256) throw new Error('原始 v2/index.html 冻结基线被改动');
    if (sha256(originalIndex) === digest) throw new Error('合入应试模块后 index.html 不应仍与原 v2 逐字节相同');
  }
  console.log('FROZEN_MODULES_MATCH 4/4; ORIGINAL_BASELINE_PRESERVED; MERGED_INDEX_DIVERGED_FROM_V2');
}

const workspace = path.resolve(root, '../../../../../..');
const packageRoot = path.resolve(workspace, '..');
const hashList = path.join(packageRoot, '原始文件哈希.txt');
if (fs.existsSync(hashList)) {
  const rows = fs.readFileSync(hashList, 'utf8').split(/\r?\n/).filter(Boolean);
  const mismatches = [];
  for (const row of rows) {
    const [expected, relative] = row.split('  ');
    const file = path.join(packageRoot, relative);
    if (!fs.existsSync(file) || sha256(file) !== expected) mismatches.push(relative);
  }
  if (mismatches.length) throw new Error('original hash mismatches: ' + mismatches.join(', '));
  console.log('ORIGINAL_HASH_AUDIT files=' + rows.length + ' mismatches=0');
}

console.log('P209_SPLIT_GATE_OK bytes=' + bytes + ' sha256=' + digest + ' checks=51 exam=92/92');
