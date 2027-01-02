import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import {
  candidateRoot,
  candidateSchemaDir,
  evidenceDir,
  files,
  dirs,
  readJson,
  writeJson,
  sha256File,
  assetManifestSha256,
  ensureDirs,
} from './paths.mjs';

const require = createRequire(import.meta.url);
const ajvVersion = require('ajv/package.json').version;

const V2_SCHEMA_COPY = path.join(candidateSchemaDir, 'question-sample-v2.schema.json');
const EXAM_SCHEMA = path.join(candidateSchemaDir, 'exam-model-v1.schema.json');

const README_PINS = {
  v36Data: { bytes: 401532, sha256: '97d5d2b9f6b01efdc48ebb8cbb794909c8ebea8fc5006ebe29bfbc422c75187b' },
  v37Data: { bytes: 421958, sha256: '5187f9938690cf6408e46e72c28d27c259d9f9370d7d239970d0e356cbc8413d' },
  v38Schema: { bytes: 21751, sha256: '248286e27200f5a9c79f6e79350dd64becbfc620b7fb3ba065e32dc3da9da6e6' },
  assets: { fileCount: 325, totalBytes: 706475, manifestSha256: '44cc9a8d015ccfb03cf2d71baa6005c37c953b883d65eb4dd9990ac8431e57f0' },
  v39: {
    model: { bytes: 189730, sha256: 'edd03083d3a9e4532788b08c27002b307a3c9805e8dc25bb84cc0067eaa1ef02' },
    index: { bytes: 276763, sha256: '5def166a1577e0e832704e7b8613511147c56d9606479945c89fbd461598e8cc' },
    buildReport: { bytes: 1030, sha256: '6634a93d018cff4f4ff003c51f3e851ec01ea688066f16c8bae9cac99fa9b779' },
    verifyReport: { bytes: 16863, sha256: '68250fd532cc9518f7ac9a80fa052a0cfd9bc98a243ce91882e691056351c4f5' },
  },
  v40: {
    model: { bytes: 190043, sha256: 'ca3fff2442433c1b7e73a76d1f5d7ba7f0a5c5d292a22367434e6abfdb1436bf' },
    index: { bytes: 284510, sha256: '7392cc4cd94c13fb6a891e8f70d2490fe05b5171c39abd7f24d18a579969c9b5' },
    buildReport: { bytes: 1098, sha256: 'dce0ec1af1bbdf6a0e08a2bbb636b130d64039850fc6f51892a8ca71a18bb2ce' },
    verifyReport: { bytes: 25599, sha256: '35595e1b4897136e8c601ddd73c82114529eaaeb2eb989ac84facecc27bb21ef' },
  },
};

function ajvInstance() {
  return new Ajv2020({ allErrors: true, strict: false, verbose: true });
}

function ajvValidate(schema, data) {
  const ajv = ajvInstance();
  const validate = ajv.compile(schema);
  const valid = validate(data);
  return {
    valid,
    errorCount: validate.errors ? validate.errors.length : 0,
    errors: (validate.errors || []).slice(0, 50).map((e) => ({
      keyword: e.keyword,
      schemaPath: e.schemaPath,
      instancePath: e.instancePath,
      message: e.message,
      params: e.params,
    })),
  };
}

function shaFileRecord(filePath) {
  const buffer = fs.readFileSync(filePath);
  return { bytes: buffer.length, sha256: sha256File(filePath) };
}

function runPythonChecker() {
  const reportPath = path.join(evidenceDir, 'python-jsonschema-validation.json');
  const script = path.join(candidateRoot, 'src', 'meta_check_jsonschema.py');
  const args = [
    script, reportPath, V2_SCHEMA_COPY, files.v2Data, EXAM_SCHEMA, files.v39Model, files.v40Model,
  ];
  const candidates = [
    { cmd: 'python', args },
    { cmd: 'py', args: ['-3.12', ...args] },
  ];
  const attempts = [];
  for (const candidate of candidates) {
    const result = spawnSync(candidate.cmd, candidate.args, {
      cwd: candidateRoot,
      encoding: 'utf8',
      timeout: 120000,
    });
    attempts.push({
      cmd: [candidate.cmd, ...candidate.args].join(' '),
      status: result.status,
      error: result.error ? String(result.error.message) : null,
      stdout: (result.stdout || '').trim().slice(0, 2000),
      stderr: (result.stderr || '').trim().slice(0, 4000),
    });
    if (result.status === 0 || (result.status === 1 && fs.existsSync(reportPath))) {
      return { available: true, attempts, report: readJson(reportPath) };
    }
  }
  return { available: false, attempts, report: null };
}

function deepEqualExamToV2(examDoc, v2Doc) {
  const questionSurfaceKeys = [
    'question', 'type', 'score', 'stemBlocks', 'options',
    'answer', 'answerKind', 'answerBlocks', 'analysisBlocks',
    'missingAnalysisItems', 'analysisGapNote', 'counts',
  ];
  const subSurfaceKeys = [
    'no', 'label', 'stemBlocks', 'answerBlocks', 'analysisBlocks',
    'answerMissing', 'analysisMissing',
  ];
  const byNo = new Map(v2Doc.questions.map((q) => [q.question, q]));
  const perQuestion = [];
  let blockSurfaceEqual = true;
  let subQuestionsCompared = 0;
  const omittedSubCounts = [];
  for (const eq of examDoc.questions) {
    const v2q = byNo.get(eq.question);
    const mismatchedKeys = [];
    if (!v2q) {
      mismatchedKeys.push('__missing-in-v2__');
    } else {
      for (const key of questionSurfaceKeys) {
        if (JSON.stringify(eq[key]) !== JSON.stringify(v2q[key])) mismatchedKeys.push(key);
      }
      if (eq.subQuestions.length !== v2q.subQuestions.length) {
        mismatchedKeys.push('subQuestions.length');
      } else {
        eq.subQuestions.forEach((es, i) => {
          const vs = v2q.subQuestions[i];
          subQuestionsCompared += 1;
          for (const key of subSurfaceKeys) {
            if (JSON.stringify(es[key]) !== JSON.stringify(vs[key])) {
              mismatchedKeys.push(`subQuestions[${i}].${key}`);
            }
          }
          if (!('counts' in es) && 'counts' in vs) {
            omittedSubCounts.push({ question: eq.question, no: es.no });
          }
        });
      }
    }
    if (mismatchedKeys.length) blockSurfaceEqual = false;
    perQuestion.push({ question: eq.question, blockSurfaceEqual: mismatchedKeys.length === 0, mismatchedKeys });
  }
  const choiceAnswersV2 = v2Doc.questions.filter((q) => q.type === '单选题').map((q) => q.answer).join(',');
  const answerKeyMatch = examDoc.exam.answerKey === choiceAnswersV2;
  if (!answerKeyMatch) blockSurfaceEqual = false;
  return {
    allEqual: blockSurfaceEqual,
    equalityScope: '题面/选项/小问/答案/解析块与派生计数（题目级 counts、缺口清单、answerKind）逐键深等；小问级 counts 为 exam-model 有意省略的投影字段，单独登记不计差异',
    questionCount: examDoc.questions.length,
    subQuestionsCompared,
    comparedQuestionKeys: questionSurfaceKeys,
    comparedSubQuestionKeys: subSurfaceKeys,
    perQuestion,
    omittedSubQuestionCounts: omittedSubCounts,
    omittedSubQuestionCountsNote: 'v39/v40 exam-model/v1 小问为 7 键（无 counts），v2 小问为 8 键（含 counts）；属构建期投影裁剪，块内容本身 19/19 深等。',
    answerKey: {
      exam: examDoc.exam.answerKey,
      v2ChoiceAnswers: choiceAnswersV2,
      match: answerKeyMatch,
    },
  };
}

function checkPins() {
  const checks = [];
  const add = (id, actual, expected) => {
    const pass = actual.bytes === expected.bytes && actual.sha256 === expected.sha256;
    checks.push({ id, pass, actual, expected });
    return pass;
  };
  add('v36-data', shaFileRecord(files.v1Data), README_PINS.v36Data);
  add('v37-data', shaFileRecord(files.v2Data), README_PINS.v37Data);
  add('v38-schema-copy', shaFileRecord(V2_SCHEMA_COPY), README_PINS.v38Schema);
  const v37Assets = assetManifestSha256(path.join(dirs.v37, 'assets'));
  checks.push({ id: 'v37-assets-manifest', pass: v37Assets.fileCount === README_PINS.assets.fileCount
    && v37Assets.totalBytes === README_PINS.assets.totalBytes
    && v37Assets.manifestSha256 === README_PINS.assets.manifestSha256, actual: v37Assets, expected: README_PINS.assets });
  for (const version of ['v39', 'v40']) {
    const base = dirs[version];
    add(`${version}-model`, shaFileRecord(path.join(base, 'data', 'exam-model-v1.json')), README_PINS[version].model);
    add(`${version}-index`, shaFileRecord(path.join(base, 'index.html')), README_PINS[version].index);
    add(`${version}-build-report`, shaFileRecord(path.join(base, 'reports', 'build-report.json')), README_PINS[version].buildReport);
    add(`${version}-verify-report`, shaFileRecord(path.join(base, 'reports', 'verify-report.json')), README_PINS[version].verifyReport);
    const assets = assetManifestSha256(path.join(base, 'assets'));
    checks.push({ id: `${version}-assets-manifest`, pass: assets.fileCount === README_PINS.assets.fileCount
      && assets.totalBytes === README_PINS.assets.totalBytes
      && assets.manifestSha256 === README_PINS.assets.manifestSha256, actual: assets, expected: README_PINS.assets });
  }
  return { allPass: checks.every((c) => c.pass), checks };
}

export function runExternalValidation() {
  ensureDirs();
  const v2Schema = readJson(V2_SCHEMA_COPY);
  const examSchema = readJson(EXAM_SCHEMA);
  const v37 = readJson(files.v2Data);
  const v39 = readJson(files.v39Model);
  const v40 = readJson(files.v40Model);

  const pythonRuntime = spawnSync('python', ['--version'], { encoding: 'utf8' });
  const npmRuntime = spawnSync('npm', ['--version'], { encoding: 'utf8' });
  const toolVersions = {
    baseDate: '2027-01-02',
    node: process.version,
    npm: (npmRuntime.stdout || '').trim(),
    platform: process.platform,
    arch: process.arch,
    ajv: ajvVersion,
    ajvDraft: '2020-12',
    python: null,
    pythonRuntime: (pythonRuntime.stdout || pythonRuntime.stderr || '').trim(),
    pythonJsonschema: null,
  };

  const ajvMetaViaValidateSchema = (() => {
    const ajv = ajvInstance();
    const valid = ajv.validateSchema(v2Schema);
    return {
      method: 'Ajv2020.validateSchema(schema)（按 schema.$schema 选择 meta-schema）',
      valid,
      errorCount: ajv.errors ? ajv.errors.length : 0,
      errors: (ajv.errors || []).slice(0, 50).map((e) => ({ keyword: e.keyword, schemaPath: e.schemaPath, message: e.message })),
    };
  })();

  const bundledMetaPath = require.resolve('ajv/dist/refs/json-schema-2020-12/schema.json');
  const bundledMeta = readJson(bundledMetaPath);
  const bundledMetaRecord = {
    metaPath: path.relative(candidateRoot, bundledMetaPath).split(path.sep).join('/'),
    metaId: bundledMeta.$id,
    metaSchema: bundledMeta.$schema,
    sha256: sha256File(bundledMetaPath),
  };
  const ajvExamMeta = (() => {
    const ajv = ajvInstance();
    const valid = ajv.validateSchema(examSchema);
    return {
      method: 'Ajv2020.validateSchema(examSchema)',
      valid,
      errorCount: ajv.errors ? ajv.errors.length : 0,
      errors: (ajv.errors || []).slice(0, 50).map((e) => ({ keyword: e.keyword, schemaPath: e.schemaPath, message: e.message })),
    };
  })();

  const ajvV37 = ajvValidate(v2Schema, v37);
  const ajvV39 = ajvValidate(examSchema, v39);
  const ajvV40 = ajvValidate(examSchema, v40);

  const python = runPythonChecker();
  if (python.available && python.report) {
    toolVersions.python = python.attempts[0]?.cmd?.startsWith('python') ? 'python' : 'py -3.12';
    toolVersions.pythonJsonschema = python.report.jsonschemaVersion;
  }

  const deepequal39 = deepEqualExamToV2(v39, v37);
  const deepequal40 = deepEqualExamToV2(v40, v37);
  const pins = checkPins();

  const write = (name, value) => writeJson(path.join(evidenceDir, name), value);
  write('tool-versions.json', toolVersions);
  write('ajv-meta-validation.json', {
    schemaFile: 'schema/question-sample-v2.schema.json',
    schemaSha256: sha256File(V2_SCHEMA_COPY),
    bundledMeta: bundledMetaRecord,
    validateSchema: ajvMetaViaValidateSchema,
    examSchemaMeta: { schemaFile: 'schema/exam-model-v1.schema.json', ...ajvExamMeta },
  });
  write('ajv-v37-instance.json', {
    instance: 'v37/data/question-sample-v2.json',
    instanceSha256: sha256File(files.v2Data),
    schemaSha256: sha256File(V2_SCHEMA_COPY),
    ...ajvV37,
  });
  write('ajv-v39-instance.json', {
    instance: 'v39/data/exam-model-v1.json',
    instanceSha256: sha256File(files.v39Model),
    schema: 'schema/exam-model-v1.schema.json',
    ...ajvV39,
  });
  write('ajv-v40-instance.json', {
    instance: 'v40/data/exam-model-v1.json',
    instanceSha256: sha256File(files.v40Model),
    schema: 'schema/exam-model-v1.schema.json',
    ...ajvV40,
  });
  write('python-jsonschema-validation.json', python.available
    ? { available: true, attempts: python.attempts, report: python.report }
    : { available: false, attempts: python.attempts });
  write('exam-deepequal-v37.json', { v39: deepequal39, v40: deepequal40 });
  write('artifact-pins.json', pins);

  const gates = {
    ajvMetaSchema: ajvMetaViaValidateSchema.valid && ajvExamMeta.valid,
    ajvV37Instance: ajvV37.valid,
    ajvV39Instance: ajvV39.valid,
    ajvV40Instance: ajvV40.valid,
    pythonMetaAndInstances: python.available ? python.report.overallPass : false,
    examDeepEqualV37: deepequal39.allEqual && deepequal40.allEqual,
    artifactPins: pins.allPass,
  };
  const overallPass = Object.values(gates).every(Boolean);
  const summary = {
    baseDate: '2027-01-02',
    overallPass,
    gates,
    toolVersions,
    counts: {
      ajvV37Errors: ajvV37.errorCount,
      ajvV39Errors: ajvV39.errorCount,
      ajvV40Errors: ajvV40.errorCount,
      pythonErrors: python.available
        ? Object.values(python.report.checks).reduce((n, c) => n + c.errorCount, 0)
        : null,
      pinFailures: pins.checks.filter((c) => !c.pass).length,
      deepequalMismatchesV39: deepequal39.perQuestion.filter((q) => !q.blockSurfaceEqual).length,
      deepequalMismatchesV40: deepequal40.perQuestion.filter((q) => !q.blockSurfaceEqual).length,
      omittedSubQuestionCountsV39: deepequal39.omittedSubQuestionCounts.length,
      omittedSubQuestionCountsV40: deepequal40.omittedSubQuestionCounts.length,
    },
    evidence: [
      'tool-versions.json',
      'ajv-meta-validation.json',
      'ajv-v37-instance.json',
      'ajv-v39-instance.json',
      'ajv-v40-instance.json',
      'python-jsonschema-validation.json',
      'exam-deepequal-v37.json',
      'artifact-pins.json',
    ],
  };
  write('external-validation-summary.json', summary);
  return summary;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const summary = runExternalValidation();
  console.log(JSON.stringify(summary, null, 2));
  process.exit(summary.overallPass ? 0 : 1);
}
