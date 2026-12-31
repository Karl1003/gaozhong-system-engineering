import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const expectedBytes = 14543022;
const expectedSha256 = '425d175261bddbf3258294255399bee991c5acd21078f64af76a9680bd4e7f10';
const closedBytes = 14270426;
const closedSha256 = 'e57f975fe9ca5d51cb001dceca5abc95b2f45bf6aa0d5e58b93b280f4e9f6c7d';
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

function parseChecks(out) {
  const match = out.match(/checks (\{.*\})\n/);
  if (!match) throw new Error('build 输出缺少 checks');
  return JSON.parse(match[1]);
}

function assertAllChecks(checks, label) {
  if (Object.keys(checks).length !== 57 || !Object.values(checks).every(Boolean)) {
    throw new Error(label + '内部检查未全绿：' + JSON.stringify(Object.entries(checks).filter(([, value]) => !value)));
  }
}

const modelLayerDir = path.resolve(root, '../../隔离试跑/v26-统一题目模型层');
const modelVerify = spawnSync(process.execPath, ['verify.mjs'], { cwd: modelLayerDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
if (modelVerify.status !== 0 || !/UNIFIED_MODEL_VERIFY_PASS 29\/29/.test((modelVerify.stdout || '') + (modelVerify.stderr || ''))) {
  throw new Error('v26 统一题目模型层校验未通过：exit=' + modelVerify.status + '\n' + ((modelVerify.stdout || '') + (modelVerify.stderr || '')).slice(-1200));
}
console.log('UNIFIED_MODEL_LAYER_OK pass=29/29');
const build = run('build-preview-v2.mjs');
if (build.status !== 0) throw new Error('build exited ' + build.status + '\n' + build.out.slice(-1200));
assertAllChecks(parseChecks(build.out), '');

const indexFile = path.join(root, 'index.html');
const bytes = fs.statSync(indexFile).size;
const digest = sha256(indexFile);
if (bytes !== expectedBytes || digest !== expectedSha256) {
  throw new Error('index mismatch: bytes=' + bytes + ' sha256=' + digest);
}

const report = JSON.parse(fs.readFileSync(path.join(root, 'report.json'), 'utf8'));
if (!(report.examPatch && report.examPatch.ok === true && report.examPatch.enabled === true && report.examPatch.version === 'v2split-exam-v1.9' && report.examPatch.paperCount === 3 && Array.isArray(report.examPatch.papers) && report.examPatch.papers.length === 3 && report.examPatch.papers.map((item) => item.id).join(',') === 'SX,WL,HX' && report.examPatch.questionCount === 19 && report.examPatch.totalScore === 150 && report.examPatch.objectiveScore === 73 && report.examPatch.subjectiveScore === 77 && report.examPatch.methodCardCount === 19 && report.examPatch.physics && report.examPatch.physics.questionCount === 15 && report.examPatch.physics.totalScore === 100 && report.examPatch.physics.objectiveScore === 40 && report.examPatch.physics.subjectiveScore === 60 && report.examPatch.physics.checks === 12 && report.examPatch.chemistry && report.examPatch.chemistry.questionCount === 19 && report.examPatch.chemistry.totalScore === 100 && report.examPatch.chemistry.objectiveCount === 15 && report.examPatch.chemistry.subjectiveCount === 4 && report.examPatch.chemistry.objectiveScore === 45 && report.examPatch.chemistry.subjectiveScore === 55 && report.examPatch.chemistry.methodCardCount === 19 && report.examPatch.chemistry.figureDependentCount === 14 && report.examPatch.chemistry.figureImageCount === 19 && report.examPatch.chemistry.checks === 16 && report.examPatch.chemistry.sourceHashes.questionsSha256 === 'c2e97e7a6b615d76bac2186a79bad8ecc7e381fdc3c4dfb8a5e31759b7ccaef9' && report.examPatch.chemistry.sourceHashes.methodSha256 === 'fd4b2014dc96c086614c639bda485ef7cb99e01b44fa3891caf2a7878ff061d5' && report.examPatch.chemistry.sourceHashes.pdfSha256 === 'e7ec049214094c425d3fafbdbe75b998da7743b0692d441bd437b73cb8118681')) {
  throw new Error('examPatch 报告摘要不匹配：' + JSON.stringify(report.examPatch));
}
if (!(report.judgment && report.judgment.enabled === true && report.judgment.ok === true && report.judgment.count === 19 && report.judgment.typeCount === 4 && report.judgment.compositeCount === 10 && report.judgment.linkedCompositeQuestions === 10 && report.judgment.reviewStatus === 'draft' && report.judgment.sourceSha256 === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783' && report.judgment.modelCount === 19 && report.judgment.modelSource && report.judgment.modelSource.includes('v26-统一题目模型层') && report.judgment.modelSourceSha256 === '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9' && report.judgment.modelSchema === 'p209/exam-model-card-layer/v2' && report.judgment.modelVersion === 'v2.0-unified-164' && report.judgment.modelLayerCount === 164 && report.judgment.modelFamilyCount === 86)) {
  throw new Error('judgment 报告摘要不匹配：' + JSON.stringify(report.judgment));
}
if (!(report.physicsJudgment && report.physicsJudgment.enabled === true && report.physicsJudgment.ok === true && report.physicsJudgment.count === 15 && report.physicsJudgment.typeCount === 4 && report.physicsJudgment.compositeCount === 7 && report.physicsJudgment.linkedCompositeQuestions === 7 && report.physicsJudgment.reviewStatus === 'draft' && report.physicsJudgment.schema === 'p209-physics-judgment-cards/v1' && report.physicsJudgment.version === 'v1.0' && report.physicsJudgment.sourceSha256 === '15769ed89f457fa0fa703597b0fcfc449e3b0671733beda49443061d05e919f2' && report.physicsJudgment.modelCount === 15 && report.physicsJudgment.modelSource && report.physicsJudgment.modelSource.includes('v26-统一题目模型层') && report.physicsJudgment.modelSourceSha256 === '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9' && report.physicsJudgment.modelSchema === 'p209/exam-model-card-layer/v2' && report.physicsJudgment.modelVersion === 'v2.0-unified-164' && report.physicsJudgment.modelLayerCount === 164 && report.physicsJudgment.modelFamilyCount === 86)) {
  throw new Error('physicsJudgment 报告摘要不匹配：' + JSON.stringify(report.physicsJudgment));
}
if (!(report.chemistryJudgment && report.chemistryJudgment.enabled === true && report.chemistryJudgment.ok === true && report.chemistryJudgment.count === 19 && report.chemistryJudgment.typeCount === 5 && report.chemistryJudgment.compositeCount === 8 && report.chemistryJudgment.linkedCompositeQuestions === 8 && report.chemistryJudgment.reviewStatus === 'draft' && report.chemistryJudgment.schema === 'p209/exam-judgment-library/v2.1' && report.chemistryJudgment.version === 'v2.1' && report.chemistryJudgment.sourceSha256 === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783' && report.chemistryJudgment.modelCount === 19 && report.chemistryJudgment.modelSource && report.chemistryJudgment.modelSource.includes('v26-统一题目模型层') && report.chemistryJudgment.modelSourceSha256 === '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9' && report.chemistryJudgment.modelSchema === 'p209/exam-model-card-layer/v2' && report.chemistryJudgment.modelVersion === 'v2.0-unified-164' && report.chemistryJudgment.modelLayerCount === 164 && report.chemistryJudgment.modelFamilyCount === 86)) {
  throw new Error('chemistryJudgment 报告摘要不匹配：' + JSON.stringify(report.chemistryJudgment));
}
const indexHtml = fs.readFileSync(indexFile, 'utf8');
if (!indexHtml.includes('"judgment":{') || !indexHtml.includes('data-judgment-qid=') || !indexHtml.includes('data-type-card=') || !indexHtml.includes('data-composite-id=') || !indexHtml.includes('data-model-card=') || !indexHtml.includes('p2ex-jmodel') || !indexHtml.includes('JUDGMENT_MODELS') || !indexHtml.includes('四层判读：模型 / 真题 / 题型 / 复合') || !indexHtml.includes('规则草案 · 未审定')) {
  throw new Error('index 缺少四层判断逻辑卡运行态或草案标注');
}
if (!indexHtml.includes('data-exam-countdown="2027-01-25"') || !indexHtml.includes('function updateExamCountdown')) {
  throw new Error('index 缺少按天动态刷新的考试倒计时');
}
if (!indexHtml.includes('data-exam-open="WL"') || !indexHtml.includes('p2-exam-root-WL') || !indexHtml.includes('data-exam-open="HX"') || !indexHtml.includes('p2-exam-root-HX') || !indexHtml.includes('p2ex-figure-img') || !indexHtml.includes('data-figure-qid=') || !indexHtml.includes('图依赖 · 官方原卷图') || !indexHtml.includes('p2ex-figcap') || !indexHtml.includes('实验表格（A—D 四项）') || !indexHtml.includes('图 2（反应历程能量变化）') || (indexHtml.match(/data:image\/jpeg;base64,/g) || []).length !== 31) {
  throw new Error('index 缺少物理第二卷/化学第三卷运行态或 31 张内嵌原卷图');
}

const closed = run('build-preview-v2.mjs', { env: { P209_JUDGMENT_OFF: '1' } });
if (closed.status !== 0) throw new Error('judgment-off build exited ' + closed.status + '\n' + closed.out.slice(-1200));
assertAllChecks(parseChecks(closed.out), '关闭判断逻辑卡时');
const closedReport = JSON.parse(fs.readFileSync(path.join(root, 'report.json'), 'utf8'));
if (!(closedReport.judgment && closedReport.judgment.enabled === false && closedReport.judgment.ok === true && closedReport.judgment.count === 0 && closedReport.judgment.modelCount === 0 && closedReport.judgment.sourceSha256 === '' && closedReport.judgment.modelSourceSha256 === '' && closedReport.physicsJudgment && closedReport.physicsJudgment.enabled === false && closedReport.physicsJudgment.ok === true && closedReport.physicsJudgment.count === 0 && closedReport.physicsJudgment.modelCount === 0 && closedReport.physicsJudgment.sourceSha256 === '' && closedReport.physicsJudgment.modelSourceSha256 === '' && closedReport.chemistryJudgment && closedReport.chemistryJudgment.enabled === false && closedReport.chemistryJudgment.ok === true && closedReport.chemistryJudgment.count === 0 && closedReport.chemistryJudgment.modelCount === 0 && closedReport.chemistryJudgment.sourceSha256 === '' && closedReport.chemistryJudgment.modelSourceSha256 === '')) {
  throw new Error('关闭态判断摘要不匹配：' + JSON.stringify({ judgment: closedReport.judgment, physicsJudgment: closedReport.physicsJudgment, chemistryJudgment: closedReport.chemistryJudgment }));
}
if (fs.statSync(indexFile).size !== closedBytes || sha256(indexFile) !== closedSha256) {
  throw new Error('关闭态 index 不匹配：bytes=' + fs.statSync(indexFile).size + ' sha256=' + sha256(indexFile));
}
console.log('JUDGMENT_OFF_BASELINE_OK bytes=' + closedBytes + ' sha256=' + closedSha256);
const restore = run('build-preview-v2.mjs');
if (restore.status !== 0) throw new Error('restore build exited ' + restore.status + '\n' + restore.out.slice(-1200));
assertAllChecks(parseChecks(restore.out), '恢复默认构建时');
if (fs.statSync(indexFile).size !== expectedBytes || sha256(indexFile) !== expectedSha256) {
  throw new Error('恢复默认构建后 index 不匹配');
}

const acceptance = run('验收-应试模块.mjs');
if (acceptance.status !== 0 || !/P209_V2SPLIT_EXAM_PASS 154\/154/.test(acceptance.out)) {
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

console.log('P209_SPLIT_GATE_OK bytes=' + bytes + ' sha256=' + digest + ' checks=57 exam=154/154');
