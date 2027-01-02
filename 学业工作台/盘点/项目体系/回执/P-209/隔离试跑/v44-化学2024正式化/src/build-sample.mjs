import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  candidateRoot,
  evidenceDir,
  reportsDir,
  sampleDir,
  sampleArtifactsDir,
  sampleCompatDir,
  dirs,
  files,
  repoRoot,
  readJson,
  writeJson,
  sha256File,
  fileMeta,
  assetManifestSha256,
  ensureDirs,
} from './paths.mjs';
import { readQuestionSample, dualReadCheck } from './v1-compat.mjs';
import { runExternalValidation } from './external-validate.mjs';
import { runSelftest } from './v1-compat-selftest.mjs';

const BASE_DATE = '2027-01-02';

function repoRelative(filePath) {
  return path.relative(repoRoot, filePath).split(path.sep).join('/');
}

function copyPinned(src, dest, expectedSha256) {
  fs.copyFileSync(src, dest);
  const actual = sha256File(dest);
  if (expectedSha256 && actual !== expectedSha256) {
    throw new Error(`复制后哈希不一致: ${dest}`);
  }
  return { bytes: fs.statSync(dest).size, sha256: actual, copiedTo: path.relative(sampleDir, dest).split(path.sep).join('/') };
}

function compactQuestion(view, questionNo) {
  const q = view.questions.find((item) => item.question === questionNo);
  const firstText = (blocks) => {
    const text = (blocks || []).find((b) => b.type === 'text');
    return text ? text.text.slice(0, 120) : null;
  };
  return {
    question: q.question,
    type: q.type,
    score: q.score,
    answer: q.answer,
    selectedChoice: q.selectedChoice,
    answerKind: q.answerKind,
    optionsKind: q.options ? q.options.kind : null,
    stemBlockCount: q.stemBlocks.length,
    answerBlockCount: q.answerBlocks.length,
    analysisBlockCount: q.analysisBlocks.length,
    firstStemText: firstText(q.stemBlocks),
    subQuestions: q.subQuestions.map((s) => ({
      no: s.no,
      label: s.label,
      attachMode: s.adapter.attachMode,
      stemBlockCount: s.stemBlocks.length,
      answerBlockCount: s.answerBlocks.length,
      analysisBlockCount: s.analysisBlocks.length,
      note: s.adapter.note,
    })),
    adapter: q.adapter,
  };
}

export function buildSample() {
  ensureDirs();
  const externalSummary = readJson(path.join(evidenceDir, 'external-validation-summary.json'));
  const selftestReport = readJson(path.join(reportsDir, 'v1-compat-selftest.json'));
  const ajvV37 = readJson(path.join(evidenceDir, 'ajv-v37-instance.json'));
  const ajvV39 = readJson(path.join(evidenceDir, 'ajv-v39-instance.json'));
  const ajvV40 = readJson(path.join(evidenceDir, 'ajv-v40-instance.json'));
  const pythonReport = readJson(path.join(evidenceDir, 'python-jsonschema-validation.json'));
  const deepequal = readJson(path.join(evidenceDir, 'exam-deepequal-v37.json'));
  const pins = readJson(path.join(evidenceDir, 'artifact-pins.json'));

  const v1Result = readQuestionSample(files.v1Data);
  const v2Doc = readJson(files.v2Data);
  const dualRead = dualReadCheck(v1Result.doc, v2Doc);

  const v39ModelMeta = fileMeta(files.v39Model);
  const v40ModelMeta = fileMeta(files.v40Model);
  const v39IndexMeta = fileMeta(files.v39Index);
  const v40IndexMeta = fileMeta(files.v40Index);
  const v39Assets = assetManifestSha256(path.join(dirs.v39, 'assets'));
  const v40Assets = assetManifestSha256(path.join(dirs.v40, 'assets'));

  const artifactEntries = [];
  const copyPlan = [
    { key: 'v39-exam-model-v1', src: files.v39Model, dest: path.join(sampleArtifactsDir, 'v39-exam-model-v1.json'), sha: 'edd03083d3a9e4532788b08c27002b307a3c9805e8dc25bb84cc0067eaa1ef02' },
    { key: 'v40-exam-model-v1', src: files.v40Model, dest: path.join(sampleArtifactsDir, 'v40-exam-model-v1.json'), sha: 'ca3fff2442433c1b7e73a76d1f5d7ba7f0a5c5d292a22367434e6abfdb1436bf' },
    { key: 'v39-verify-report', src: files.v39VerifyReport, dest: path.join(sampleArtifactsDir, 'v39-verify-report.json'), sha: '68250fd532cc9518f7ac9a80fa052a0cfd9bc98a243ce91882e691056351c4f5' },
    { key: 'v40-verify-report', src: files.v40VerifyReport, dest: path.join(sampleArtifactsDir, 'v40-verify-report.json'), sha: '35595e1b4897136e8c601ddd73c82114529eaaeb2eb989ac84facecc27bb21ef' },
    { key: 'v39-build-report', src: files.v39BuildReport, dest: path.join(sampleArtifactsDir, 'v39-build-report.json'), sha: '6634a93d018cff4f4ff003c51f3e851ec01ea688066f16c8bae9cac99fa9b779' },
    { key: 'v40-build-report', src: files.v40BuildReport, dest: path.join(sampleArtifactsDir, 'v40-build-report.json'), sha: 'dce0ec1af1bbdf6a0e08a2bbb636b130d64039850fc6f51892a8ca71a18bb2ce' },
  ];
  for (const item of copyPlan) {
    const copied = copyPinned(item.src, item.dest, item.sha);
    artifactEntries.push({
      key: item.key,
      source: repoRelative(item.src),
      sourceBytes: fs.statSync(item.src).size,
      sourceSha256: item.sha,
      ...copied,
    });
  }

  const v1ReadSample = {
    sampleId: 'HB-016-2024-chem',
    generatedAt: BASE_DATE,
    purpose: 'v1 兼容读取层样例（摘录）：演示 v36 异构 v1 文档经 readQuestionSample 归一后的读取接口；完整 19 题与 325 图仍以只读源 v36/v37 为准。',
    sourceV1: {
      path: repoRelative(files.v1Data),
      bytes: 401532,
      sha256: '97d5d2b9f6b01efdc48ebb8cbb794909c8ebea8fc5006ebe29bfbc422c75187b',
      schema: 'p209/question-sample/v1',
      version: 'v1-fullpaper',
    },
    sourceV2: {
      path: repoRelative(files.v2Data),
      bytes: 421958,
      sha256: '5187f9938690cf6408e46e72c28d27c259d9f9370d7d239970d0e356cbc8413d',
      schema: 'p209/question-sample/v2-candidate',
      version: 'v2-candidate-1',
    },
    readInterface: {
      entry: 'src/v1-compat.mjs#readQuestionSample(path)',
      returns: '{ format, schemaId, version, doc, readView, compatibility }',
      downstreamSurface: 'readView.questions[] 与 question.subQuestions[]，块字段 stemBlocks/answerBlocks/analysisBlocks 与 v2 同名；v1 异构小问以 adapter.attachMode 标注保真级别。',
    },
    examples: {
      choiceQ1: compactQuestion(v1Result.readView, 1),
      freeQ16LabelOnly: compactQuestion(v1Result.readView, 16),
      freeQ19StemOnly: compactQuestion(v1Result.readView, 19),
    },
    dualRead: {
      ok: dualRead.ok,
      summary: dualRead.summary,
      scope: dualRead.scope,
    },
  };
  writeJson(path.join(sampleCompatDir, 'v1-read-sample.json'), v1ReadSample);

  const validationRecord = {
    generatedAt: BASE_DATE,
    externalValidationSummary: externalSummary,
    ajv: {
      v37Instance: ajvV37,
      v39Instance: ajvV39,
      v40Instance: ajvV40,
    },
    pythonJsonschema: pythonReport.available ? pythonReport.report : { available: false },
    examDeepEqualV37: deepequal,
    artifactPins: pins,
    selftest: {
      suite: selftestReport.suite,
      passed: selftestReport.passed,
      total: selftestReport.total,
      failed: selftestReport.failed,
    },
  };
  writeJson(path.join(sampleDir, 'v2-validation-record.json'), validationRecord);
  writeJson(path.join(sampleDir, 'dual-read-record.json'), {
    generatedAt: BASE_DATE,
    ...dualRead,
  });

  const manifest = {
    manifestVersion: '1.0.0-candidate',
    sampleId: 'HB-016-2024-chem',
    title: '2024 湖北高考化学（HB-016）首个正式样板候选：限时模考 v39 + 回炉复测 v40',
    stage: 'candidate-first-formal-sample',
    formalStatus: 'candidate-not-formal-pending-mainline-acceptance',
    generatedAt: BASE_DATE,
    scope: {
      included: ['化学 HB-016（2024 湖北卷）', 'v39 限时模考闭环', 'v40 回炉复测闭环', 'v37 v2 整卷数据（只读引用）', 'v36 v1 兼容读取（只读引用）'],
      excluded: ['其他学科', '其他试卷', 'v19/v26/v2-split 正式源修改', '互通 v1—v4 数据层修改', 'content/ 与应用/ 修改', '部署/打包/git 操作'],
      rolloutRule: '仅 HB-016 一个样板；后续每科过同一门禁（外部 meta+instance、v1 兼容、深等/pin、verify 全绿）后再扩。',
    },
    schema: {
      questionSampleV2: {
        id: 'p209/question-sample/v2-candidate',
        version: 'v2-candidate-1',
        status: 'candidate-not-formal',
        publishedCopy: 'schema/question-sample-v2.schema.json',
        source: repoRelative(files.v38Schema),
        bytes: 21751,
        sha256: '248286e27200f5a9c79f6e79350dd64becbfc620b7fb3ba065e32dc3da9da6e6',
      },
      examModelV1Candidate: {
        id: 'p209/exam-model/v1',
        candidateSchema: 'schema/exam-model-v1.schema.json',
        note: '由 v39/v40 实例与 README 反向归纳的候选契约，非已发布正式 schema。',
      },
    },
    sourceData: {
      v36QuestionSampleV1: { path: repoRelative(files.v1Data), bytes: 401532, sha256: '97d5d2b9f6b01efdc48ebb8cbb794909c8ebea8fc5006ebe29bfbc422c75187b' },
      v37QuestionSampleV2: { path: repoRelative(files.v2Data), bytes: 421958, sha256: '5187f9938690cf6408e46e72c28d27c259d9f9370d7d239970d0e356cbc8413d' },
      assets: { fileCount: 325, totalBytes: 706475, manifestSha256: '44cc9a8d015ccfb03cf2d71baa6005c37c953b883d65eb4dd9990ac8431e57f0' },
    },
    closedLoops: {
      v39TimedExam: {
        sourceDir: repoRelative(dirs.v39),
        model: { ...v39ModelMeta, path: repoRelative(files.v39Model) },
        indexHtml: { ...v39IndexMeta, path: repoRelative(files.v39Index) },
        assets: v39Assets,
        storageKey: 'p209-v39-chem2024-exam-v1',
        durationMinutes: 75,
        verifyReport: 'artifacts/v39-verify-report.json',
        buildReport: 'artifacts/v39-build-report.json',
      },
      v40RelearnRetest: {
        sourceDir: repoRelative(dirs.v40),
        model: { ...v40ModelMeta, path: repoRelative(files.v40Model) },
        indexHtml: { ...v40IndexMeta, path: repoRelative(files.v40Index) },
        assets: v40Assets,
        storageKey: 'p209-v40-chem2024-exam-v1',
        reviewRule: 'R2_RELEARN',
        dueOffsetHours: 24,
        storage: 'localStorage-only（未写 P-204/互通）',
        verifyReport: 'artifacts/v40-verify-report.json',
        buildReport: 'artifacts/v40-build-report.json',
      },
    },
    artifacts: artifactEntries,
    gates: {
      externalValidation: externalSummary.gates,
      externalOverallPass: externalSummary.overallPass,
      v1CompatSelftest: { passed: selftestReport.passed, total: selftestReport.total, failed: selftestReport.failed },
      dualRead: { ok: dualRead.ok, summary: dualRead.summary },
      sampleIntegrity: 'verified-by-verify.mjs',
    },
    v1CompatReadSample: 'compat/v1-read-sample.json',
    validationRecord: 'v2-validation-record.json',
    dualReadRecord: 'dual-read-record.json',
    formalIntegrationTodos: [
      '主线确认正式 schema 发布位：P-209 自有 v2-split 源码契约目录（建议 回执/P-209/prototype/v2-split/源码/应试/schemas/）或经 P-401/P-402/content 线授权进入 学业工作台/content/schemas/；发布时 schema id 去掉 candidate、status 改 formal 并补 schemaSpec。',
      'v2-split 数据层 源码/应试/数据.mjs 新增 HB-016 v2 加载器（v37 题卷 + v39/v40 闭环模型），保留 v25 chemistry-exam-pack 双读，不删旧包。',
      '走 skill/p209-split-maintain/scripts/重建并校验.mjs 与 check-preview-v2.mjs，过 P209_SPLIT_GATE_OK（当前 v1.16 基线 245/245、67 检查）。',
      '若题级数据进入互通统一索引，按 回执/P-209/互通/v4 流程改 build.mjs 并重钉 148 个 pins，复跑 verify（当前 97/97）；P-204 回炉事件化需 P-204 授权，v39/v40 仅 localStorage。',
      '正式接入前不得把本候选 manifest 当作已发布数据；门禁任一失败则保持候选并在 P-209 回执登记。',
    ],
  };
  writeJson(path.join(sampleDir, 'manifest.json'), manifest);

  const integrity = [];
  for (const entry of artifactEntries) {
    const dest = path.join(sampleDir, entry.copiedTo);
    const actual = sha256File(dest);
    integrity.push({ key: entry.key, pass: actual === entry.sourceSha256 && actual === entry.sha256, sha256: actual });
  }
  const manifestPath = path.join(sampleDir, 'manifest.json');
  const manifestSha = sha256File(manifestPath);
  return {
    sampleDir: path.relative(candidateRoot, sampleDir).split(path.sep).join('/'),
    manifestSha256: manifestSha,
    artifactIntegrity: integrity,
    allArtifactsIntact: integrity.every((i) => i.pass),
    gateSummary: manifest.gates,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const external = runExternalValidation();
  const selftest = runSelftest();
  if (!external.overallPass || selftest.failed !== 0) {
    console.error('前置门禁未通过，拒绝构建样板包');
    process.exit(1);
  }
  const result = buildSample();
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.allArtifactsIntact ? 0 : 1);
}
