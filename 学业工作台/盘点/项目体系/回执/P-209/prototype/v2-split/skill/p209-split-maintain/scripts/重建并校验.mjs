import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const expectedBytes = 16484294;
const expectedSha256 = '2243a7c75616f63881dd55b4133afa87a8bd6dda97c03f5414a637121ca52072';
const closedBytes = 15590651;
const closedSha256 = '2d99fb58cc13856eb7bb5b94d9f20110e299e38015e56c3d9b6b0415d526136e';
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
  if (Object.keys(checks).length !== 67 || !Object.values(checks).every(Boolean)) {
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
const exam = report.examPatch;
const modelsHash = '02fd548dc28515465797c2ece8810dda1bbbdcdcefbc56ba2a669be5f33e557c';
if (!(exam && exam.ok === true && exam.enabled === true && exam.version === 'v2split-exam-v1.17' && exam.paperCount === 6 && Array.isArray(exam.papers) && exam.papers.length === 6 && exam.papers.map((item) => item.id).join(',') === 'SX,WL,HX,SW,YY,YW' && exam.questionCount === 19 && exam.totalScore === 150 && exam.objectiveScore === 73 && exam.subjectiveScore === 77 && exam.methodCardCount === 19)) {
  throw new Error('examPatch 主卷摘要不匹配：' + JSON.stringify({ version: exam && exam.version, paperCount: exam && exam.paperCount, papers: exam && exam.papers && exam.papers.map((item) => item.id) }));
}
if (!(exam.physics && exam.physics.questionCount === 15 && exam.physics.totalScore === 100 && exam.physics.objectiveScore === 40 && exam.physics.subjectiveScore === 60 && exam.physics.methodCardCount === 15 && exam.physics.checks === 16)) {
  throw new Error('examPatch 物理摘要不匹配：' + JSON.stringify(exam.physics));
}
if (!(exam.chemistry && exam.chemistry.questionCount === 19 && exam.chemistry.totalScore === 100 && exam.chemistry.objectiveCount === 15 && exam.chemistry.subjectiveCount === 4 && exam.chemistry.objectiveScore === 45 && exam.chemistry.subjectiveScore === 55 && exam.chemistry.methodCardCount === 19 && exam.chemistry.figureDependentCount === 14 && exam.chemistry.figureImageCount === 19 && exam.chemistry.checks === 16 && exam.chemistry.sourceHashes.questionsSha256 === '430d28c38463a12ad37fa278333971051d774dde8dbf2de2bbdd652e1f7de53e' && exam.chemistry.sourceHashes.methodSha256 === 'fd4b2014dc96c086614c639bda485ef7cb99e01b44fa3891caf2a7878ff061d5' && exam.chemistry.sourceHashes.pdfSha256 === 'e7ec049214094c425d3fafbdbe75b998da7743b0692d441bd437b73cb8118681')) {
  throw new Error('examPatch 化学摘要不匹配：' + JSON.stringify(exam.chemistry));
}
if (!(exam.biology && exam.biology.questionCount === 22 && exam.biology.totalScore === 100 && exam.biology.objectiveCount === 18 && exam.biology.subjectiveCount === 4 && exam.biology.objectiveScore === 36 && exam.biology.subjectiveScore === 64 && exam.biology.methodCardCount === 22 && exam.biology.figureDependentCount === 9 && exam.biology.figureImageCount === 12 && exam.biology.checks === 18 && exam.biology.sourceHashes.questionsSha256 === 'b201d32d81cf244542e821cfc10b28d921687c68d2379964c1d9a36640f93b3d' && exam.biology.sourceHashes.methodSha256 === '742fcf1bf12868e355eadc3b58e0fde1061b3d029677b88b20113584a4fb4975' && exam.biology.sourceHashes.pdfSha256 === '1390a3931b05d38a37546f819f1e51b1a7c1b1212dfd7b0faf3ee97cd04d9583' && exam.biology.sourceHashes.figureManifestSha256 === '9259051a2e9de9597c8210e3a0dd36a1a5dc58d1978fbe7dd5ab50e5aed3f7b7')) {
  throw new Error('examPatch 生物摘要不匹配：' + JSON.stringify(exam.biology));
}
if (!(exam.english && exam.english.questionCount === 67 && exam.english.totalScore === 150 && exam.english.objectiveCount === 65 && exam.english.subjectiveCount === 2 && exam.english.objectiveScore === 110 && exam.english.subjectiveScore === 40 && exam.english.methodCardCount === 67 && exam.english.materialGroupCount === 27 && exam.english.checks === 19 && exam.english.sourceHashes.questionsSha256 === '6f86abe58368e395c6cfd1df5f8703778d8c54d1e154403587cde41995b488b2' && exam.english.sourceHashes.sourceHtmlSha256 === 'ce02b256602e9cbc4c3c047e9318a25b60a0793573f58211a0ece57b0a7823da' && exam.english.sourceHashes.methodSha256 === '765731c2311dcdaa2c4efdfd12c04888fa25dba368c078eed4675454bc47d4a7' && exam.english.sourceHashes.judgmentSha256 === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783' && exam.english.sourceHashes.modelsSha256 === '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9')) {
  throw new Error('examPatch 英语摘要不匹配：' + JSON.stringify(exam.english));
}
if (!(exam.chinese && exam.chinese.questionCount === 22 && exam.chinese.totalScore === 150 && exam.chinese.objectiveCount === 10 && exam.chinese.subjectiveCount === 12 && exam.chinese.objectiveScore === 30 && exam.chinese.subjectiveScore === 120 && exam.chinese.methodCardCount === 22 && exam.chinese.materialGroupCount === 5 && exam.chinese.checks === 18 && exam.chinese.sourceHashes.questionsSha256 === '4b9d1ea320756d4154dd2f0db9c14c686eb911c58ae9056ac0ae599eda46e209' && exam.chinese.sourceHashes.sourceHtmlSha256 === '0d391224013f6860a4b6354ee0b02c4eda5f83fe7f5f0bf991ecf15d5dee156f' && exam.chinese.sourceHashes.methodSha256 === '58ca1d9c966846ed68e8a84981b8fc86208c3fea00f66808ce58fda878903416' && exam.chinese.sourceHashes.judgmentSha256 === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783' && exam.chinese.sourceHashes.modelsSha256 === '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9')) {
  throw new Error('examPatch 语文摘要不匹配：' + JSON.stringify(exam.chinese));
}
if (!(report.judgment && report.judgment.enabled === true && report.judgment.ok === true && report.judgment.count === 19 && report.judgment.typeCount === 4 && report.judgment.compositeCount === 10 && report.judgment.linkedCompositeQuestions === 10 && report.judgment.reviewStatus === 'draft' && report.judgment.sourceSha256 === '8180b2c8be229eb31ed59c5c4ccf98c11baaec759e20a62fd50ef6a9b5bcdaa3' && report.judgment.modelCount === 19 && report.judgment.modelSource && report.judgment.modelSource.includes('v26-统一题目模型层') && report.judgment.modelSourceSha256 === modelsHash && report.judgment.modelSchema === 'p209/exam-model-card-layer/v2' && report.judgment.modelVersion === 'v2.0-unified-164' && report.judgment.modelLayerCount === 164 && report.judgment.modelFamilyCount === 86)) {
  throw new Error('judgment 报告摘要不匹配：' + JSON.stringify(report.judgment));
}
if (!(report.physicsJudgment && report.physicsJudgment.enabled === true && report.physicsJudgment.ok === true && report.physicsJudgment.count === 15 && report.physicsJudgment.typeCount === 4 && report.physicsJudgment.compositeCount === 7 && report.physicsJudgment.linkedCompositeQuestions === 7 && report.physicsJudgment.reviewStatus === 'draft' && report.physicsJudgment.schema === 'p209-physics-judgment-cards/v1' && report.physicsJudgment.version === 'v1.0.2' && report.physicsJudgment.sourceSha256 === '88f81e1875fb19ad0dd02f0bab40d6cd489d555de25d5b3ce501751acec5a537' && report.physicsJudgment.modelCount === 15 && report.physicsJudgment.modelSource && report.physicsJudgment.modelSource.includes('v26-统一题目模型层') && report.physicsJudgment.modelSourceSha256 === modelsHash && report.physicsJudgment.modelSchema === 'p209/exam-model-card-layer/v2' && report.physicsJudgment.modelVersion === 'v2.0-unified-164' && report.physicsJudgment.modelLayerCount === 164 && report.physicsJudgment.modelFamilyCount === 86)) {
  throw new Error('physicsJudgment 报告摘要不匹配：' + JSON.stringify(report.physicsJudgment));
}
if (!(report.chemistryJudgment && report.chemistryJudgment.enabled === true && report.chemistryJudgment.ok === true && report.chemistryJudgment.count === 19 && report.chemistryJudgment.typeCount === 5 && report.chemistryJudgment.compositeCount === 8 && report.chemistryJudgment.linkedCompositeQuestions === 8 && report.chemistryJudgment.reviewStatus === 'draft' && report.chemistryJudgment.schema === 'p209/exam-judgment-library/v2.1' && report.chemistryJudgment.version === 'v2.1.4' && report.chemistryJudgment.sourceSha256 === '8180b2c8be229eb31ed59c5c4ccf98c11baaec759e20a62fd50ef6a9b5bcdaa3' && report.chemistryJudgment.modelCount === 19 && report.chemistryJudgment.modelSource && report.chemistryJudgment.modelSource.includes('v26-统一题目模型层') && report.chemistryJudgment.modelSourceSha256 === modelsHash && report.chemistryJudgment.modelSchema === 'p209/exam-model-card-layer/v2' && report.chemistryJudgment.modelVersion === 'v2.0-unified-164' && report.chemistryJudgment.modelLayerCount === 164 && report.chemistryJudgment.modelFamilyCount === 86)) {
  throw new Error('chemistryJudgment 报告摘要不匹配：' + JSON.stringify(report.chemistryJudgment));
}
if (!(report.biologyJudgment && report.biologyJudgment.enabled === true && report.biologyJudgment.ok === true && report.biologyJudgment.count === 22 && report.biologyJudgment.typeCount === 3 && report.biologyJudgment.compositeCount === 7 && report.biologyJudgment.linkedCompositeQuestions === 7 && report.biologyJudgment.reviewStatus === 'draft' && report.biologyJudgment.schema === 'p209/exam-judgment-library/v2.1' && report.biologyJudgment.version === 'v2.1.4' && report.biologyJudgment.sourceSha256 === '8180b2c8be229eb31ed59c5c4ccf98c11baaec759e20a62fd50ef6a9b5bcdaa3' && report.biologyJudgment.modelCount === 22 && report.biologyJudgment.modelSource && report.biologyJudgment.modelSource.includes('v26-统一题目模型层') && report.biologyJudgment.modelSourceSha256 === modelsHash && report.biologyJudgment.modelSchema === 'p209/exam-model-card-layer/v2' && report.biologyJudgment.modelVersion === 'v2.0-unified-164' && report.biologyJudgment.modelLayerCount === 164 && report.biologyJudgment.modelFamilyCount === 86)) {
  throw new Error('biologyJudgment 报告摘要不匹配：' + JSON.stringify(report.biologyJudgment));
}
if (!(report.englishJudgment && report.englishJudgment.enabled === true && report.englishJudgment.ok === true && report.englishJudgment.count === 67 && report.englishJudgment.typeCount === 7 && report.englishJudgment.compositeCount === 6 && report.englishJudgment.linkedCompositeQuestions === 39 && report.englishJudgment.reviewStatus === 'draft' && report.englishJudgment.schema === 'p209/exam-judgment-library/v2.1' && report.englishJudgment.version === 'v2.1.4' && report.englishJudgment.sourceSha256 === '8180b2c8be229eb31ed59c5c4ccf98c11baaec759e20a62fd50ef6a9b5bcdaa3' && report.englishJudgment.modelCount === 67 && report.englishJudgment.modelSource && report.englishJudgment.modelSource.includes('v26-统一题目模型层') && report.englishJudgment.modelSourceSha256 === modelsHash && report.englishJudgment.modelSchema === 'p209/exam-model-card-layer/v2' && report.englishJudgment.modelVersion === 'v2.0-unified-164' && report.englishJudgment.modelLayerCount === 164 && report.englishJudgment.modelFamilyCount === 86)) {
  throw new Error('englishJudgment 报告摘要不匹配：' + JSON.stringify(report.englishJudgment));
}
if (!(report.chineseJudgment && report.chineseJudgment.enabled === true && report.chineseJudgment.ok === true && report.chineseJudgment.count === 22 && report.chineseJudgment.typeCount === 7 && report.chineseJudgment.compositeCount === 2 && report.chineseJudgment.linkedCompositeQuestions === 2 && report.chineseJudgment.reviewStatus === 'draft' && report.chineseJudgment.schema === 'p209/exam-judgment-library/v2.1' && report.chineseJudgment.version === 'v2.1.4' && report.chineseJudgment.sourceSha256 === '8180b2c8be229eb31ed59c5c4ccf98c11baaec759e20a62fd50ef6a9b5bcdaa3' && report.chineseJudgment.modelCount === 22 && report.chineseJudgment.modelSource && report.chineseJudgment.modelSource.includes('v26-统一题目模型层') && report.chineseJudgment.modelSourceSha256 === modelsHash && report.chineseJudgment.modelSchema === 'p209/exam-model-card-layer/v2' && report.chineseJudgment.modelVersion === 'v2.0-unified-164' && report.chineseJudgment.modelLayerCount === 164 && report.chineseJudgment.modelFamilyCount === 86)) {
  throw new Error('chineseJudgment 报告摘要不匹配：' + JSON.stringify(report.chineseJudgment));
}
const indexHtml = fs.readFileSync(indexFile, 'utf8');
const hb016 = exam.hb016Sample;
if (!(hb016 && hb016.enabled === true && hb016.ok === true && hb016.formalStatus === 'formal' && hb016.sampleId === 'HB-016-2024-chem' && hb016.stage === 'first-formal-sample-hb-016-only' && hb016.questionCount === 19 && hb016.objectiveCount === 15 && hb016.subjectiveCount === 4 && hb016.totalScore === 100 && hb016.objectiveScore === 45 && hb016.subjectiveScore === 55 && hb016.timeLimitSeconds === 4500 && hb016.timedMock === true && hb016.relearn && hb016.relearn.rule === 'R2_RELEARN' && hb016.relearn.dueOffsetHours === 24 && hb016.relearn.storage === 'localStorage-only' && hb016.relearn.writeP204 === false && hb016.entry === '源码/应试/schemas/hb-016-2024-chem/sample.html' && hb016.manifestSha256 === 'f5d143b5cf8d44c7bdb60b22c2552955f0cfe9e4141c63f70c97d615a66186a1' && hb016.sampleHtmlSha256 === 'f510167e291438e1ac18f7f531ff262c53fdd4e1772ebe93ead0c5253b15514b' && hb016.assetCount === 325 && indexHtml.includes('data-hb016-open="1"') && indexHtml.includes('源码/应试/schemas/hb-016-2024-chem/sample.html') && indexHtml.includes('HB-016 正式样板'))) {
  throw new Error('HB-016 正式样板摘要或页面入口不匹配：' + JSON.stringify(hb016));
}
console.log('HB016_FORMAL_SAMPLE_OK sample=HB-016-2024-chem status=formal timed=75m relearn=R2_RELEARN html=' + hb016.sampleHtmlSha256);
if (!indexHtml.includes('"judgment":{') || !indexHtml.includes('data-judgment-qid=') || !indexHtml.includes('data-type-card=') || !indexHtml.includes('data-composite-id=') || !indexHtml.includes('data-model-card=') || !indexHtml.includes('p2ex-jmodel') || !indexHtml.includes('JUDGMENT_MODELS') || !indexHtml.includes('四层判读：模型 / 真题 / 题型 / 复合') || !indexHtml.includes('规则草案 · 未审定')) {
  throw new Error('index 缺少四层判断逻辑卡运行态或草案标注');
}
if (!indexHtml.includes('data-exam-countdown="2027-01-25"') || !indexHtml.includes('function updateExamCountdown')) {
  throw new Error('index 缺少按天动态刷新的考试倒计时');
}
if (!indexHtml.includes('data-exam-open="WL"') || !indexHtml.includes('p2-exam-root-WL') || !indexHtml.includes('data-exam-open="HX"') || !indexHtml.includes('p2-exam-root-HX') || !indexHtml.includes('data-exam-open="SW"') || !indexHtml.includes('p2-exam-root-SW') || !indexHtml.includes('data-exam-open="YY"') || !indexHtml.includes('p2-exam-root-YY') || !indexHtml.includes('data-exam-open="YW"') || !indexHtml.includes('p2-exam-root-YW') || !indexHtml.includes('data-exam-paper-count="6"') || !indexHtml.includes('生物 22 题 / 100 分') || !indexHtml.includes('英语 67 题 / 150 分') || !indexHtml.includes('语文 22 题 / 150 分') || !indexHtml.includes('从 A—H 中选出三处断句位置') || !indexHtml.includes('.p2ex-passage{') || !indexHtml.includes('无音频·听后复盘') || !indexHtml.includes('p2ex-figure-img') || !indexHtml.includes('data-figure-qid=') || !indexHtml.includes('图依赖 · 官方原卷图') || !indexHtml.includes('p2ex-figcap') || !indexHtml.includes('实验表格（A—D 四项）') || !indexHtml.includes('图 2（反应历程能量变化）') || (indexHtml.match(/data:image\/jpeg;base64,/g) || []).length !== 43) {
  throw new Error('index 缺少物理/化学/生物/英语/语文整卷运行态、材料面板、断句界面或 43 张内嵌原卷图');
}

const closed = run('build-preview-v2.mjs', { env: { P209_JUDGMENT_OFF: '1' } });
if (closed.status !== 0) throw new Error('judgment-off build exited ' + closed.status + '\n' + closed.out.slice(-1200));
assertAllChecks(parseChecks(closed.out), '关闭判断逻辑卡时');
const closedReport = JSON.parse(fs.readFileSync(path.join(root, 'report.json'), 'utf8'));
const offOk = (item) => item && item.enabled === false && item.ok === true && item.count === 0 && item.modelCount === 0 && item.sourceSha256 === '' && item.modelSourceSha256 === '';
if (!(offOk(closedReport.judgment) && offOk(closedReport.physicsJudgment) && offOk(closedReport.chemistryJudgment) && offOk(closedReport.biologyJudgment) && offOk(closedReport.englishJudgment) && offOk(closedReport.chineseJudgment))) {
  throw new Error('关闭态判断摘要不匹配：' + JSON.stringify({ judgment: closedReport.judgment, physicsJudgment: closedReport.physicsJudgment, chemistryJudgment: closedReport.chemistryJudgment, biologyJudgment: closedReport.biologyJudgment, englishJudgment: closedReport.englishJudgment, chineseJudgment: closedReport.chineseJudgment }));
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
if (acceptance.status !== 0 || !/P209_V2SPLIT_EXAM_PASS 245\/245/.test(acceptance.out)) {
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

console.log('P209_SPLIT_GATE_OK bytes=' + bytes + ' sha256=' + digest + ' checks=67 exam=245/245');




