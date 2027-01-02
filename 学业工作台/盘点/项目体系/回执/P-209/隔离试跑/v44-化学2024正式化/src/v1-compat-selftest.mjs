import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import {
  candidateRoot,
  reportsDir,
  files,
  readJson,
  writeJson,
  sha256File,
} from './paths.mjs';
import {
  V1CompatError,
  detectFormat,
  adaptV1ToReadView,
  readQuestionSample,
  dualReadCheck,
  buildV2ShapeDraft,
  V1_SCHEMA_ID,
  V2_SCHEMA_ID,
} from './v1-compat.mjs';

const cases = [];
function check(id, fn) {
  try {
    const detail = fn() ?? {};
    cases.push({ id, ok: true, detail });
  } catch (error) {
    cases.push({ id, ok: false, error: error.message, code: error.code ?? null });
  }
}
function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function expectThrow(code, fn) {
  try {
    fn();
  } catch (error) {
    assert(error instanceof V1CompatError, `期望 V1CompatError，实际 ${error.constructor.name}: ${error.message}`);
    assert(error.code === code, `期望错误码 ${code}，实际 ${error.code}`);
    return;
  }
  throw new Error(`期望抛出 ${code}，但未抛出`);
}

export function runSelftest() {
  const v1 = readJson(files.v1Data);
  const v2 = readJson(files.v2Data);

  check('detect-v1-v2-and-reject-unknown', () => {
    assert(detectFormat(v1) === 'v1', 'v1 识别失败');
    assert(detectFormat(v2) === 'v2', 'v2 识别失败');
    expectThrow('V1_COMPAT_UNSUPPORTED_SCHEMA', () => detectFormat({ schema: 'p209/unknown/v9' }));
    expectThrow('V1_COMPAT_SHAPE_INVALID', () => detectFormat(null));
    return { v1: V1_SCHEMA_ID, v2: V2_SCHEMA_ID };
  });

  check('read-v1-adapter-normalizes-heterogeneous-subquestions', () => {
    const result = readQuestionSample(files.v1Data);
    assert(result.format === 'v1', 'format 应为 v1');
    const view = result.readView;
    assert(view.questions.length === 19, '应为 19 题');
    const q1 = view.questions[0];
    assert(q1.answerKind === 'single-choice' && q1.selectedChoice === 'C', 'Q1 派生 answerKind/selectedChoice 错');
    assert(q1.subQuestions.length === 0, 'Q1 小问应为空数组');
    const q16 = view.questions.find((q) => q.question === 16);
    assert(q16.subQuestions.length === 6, 'Q16 应有 6 个标签小问');
    assert(q16.subQuestions[0].adapter.attachMode === 'label-only', 'Q16 应为 label-only');
    assert(q16.subQuestions[0].label === '（1）' && q16.subQuestions[0].no === 1, 'Q16 标签解析错');
    assert(q16.answerBlocks.length === 10 && q16.analysisBlocks.length === 26, 'Q16 题级块必须原样保留');
    const q19 = view.questions.find((q) => q.question === 19);
    assert(q19.subQuestions.length === 6, 'Q19 应有 6 个小问');
    assert(q19.subQuestions[0].adapter.attachMode === 'stem-blocks-only', 'Q19 应为 stem-blocks-only');
    assert(q19.subQuestions[0].stemBlocks.length === 1, 'Q19 小问题面块应映射');
    assert(q19.answerBlocks.length === 8 && q19.analysisBlocks.length === 7, 'Q19 题级答案/解析块必须保留');
    assert(view.compatibility.labelOnlyQuestions.join(',') === '16,17,18', 'label-only 题号集合错');
    assert(view.compatibility.stemOnlyQuestions.join(',') === '19', 'stem-only 题号集合错');
    return {
      questions: view.questions.length,
      labelOnly: view.compatibility.labelOnlyQuestions,
      stemOnly: view.compatibility.stemOnlyQuestions,
    };
  });

  check('adapter-is-lossless-against-raw-document', () => {
    const frozen = structuredClone(v1);
    const result = readQuestionSample(files.v1Data);
    assert(JSON.stringify(result.doc) === JSON.stringify(frozen), 'readQuestionSample 不得改写原始文档对象');
    const view = result.readView;
    for (let i = 0; i < 19; i += 1) {
      const raw = v1.questions[i];
      const adapted = view.questions[i];
      for (const key of ['question', 'type', 'score', 'stemBlocks', 'options', 'answer', 'answerBlocks', 'analysisBlocks', 'sourceRefs', 'sourceDefects', 'needsHumanReview']) {
        assert(JSON.stringify(adapted[key]) === JSON.stringify(raw[key] ?? null), `Q${raw.question} 字段 ${key} 丢失或被改`);
      }
    }
    return { rawQuestions: 19, comparedFields: 11 };
  });

  check('fail-closed-on-unknown-subquestion-shape', () => {
    const bad = structuredClone(v1);
    bad.questions[15].subquestions = [{ weird: true }];
    expectThrow('V1_COMPAT_SUBQUESTION_SHAPE_UNKNOWN', () => adaptV1ToReadView(bad));
    const bad2 = structuredClone(v1);
    delete bad2.questions[0].subQuestions;
    bad2.questions[0].subquestions = [{ no: 1, bogus: [] }];
    expectThrow('V1_COMPAT_SUBQUESTION_SHAPE_UNKNOWN', () => adaptV1ToReadView(bad2));
  });

  check('reject-malformed-document', () => {
    expectThrow('V1_COMPAT_SHAPE_INVALID', () => adaptV1ToReadView({ schema: V1_SCHEMA_ID }));
    expectThrow('V1_COMPAT_SHAPE_INVALID', () => adaptV1ToReadView(null));
    expectThrow('V1_COMPAT_SHAPE_INVALID', () => adaptV1ToReadView({ schema: V1_SCHEMA_ID, questions: [] }));
  });

  check('dual-read-check-on-real-v1-v2-passes', () => {
    const result = dualReadCheck(v1, v2);
    assert(result.ok, `双读校验应通过：${JSON.stringify(result.checks.filter((c) => !c.ok))}`);
    assert(result.summary.choiceSharedSurfaceEqual === 15, '单选共享面应为 15/15');
    assert(result.summary.images.v1 === 325 && result.summary.images.v2 === 325, '图片总数应为 325');
    return result.summary;
  });

  check('negative-tampered-v1-answer-is-detected', () => {
    const tampered = structuredClone(v1);
    tampered.questions[0].answer = 'D';
    tampered.questions[0].selectedChoice = 'D';
    const result = dualReadCheck(tampered, v2);
    assert(!result.ok, '篡改 Q1 答案后双读必须失败');
    const choiceCheck = result.checks.find((c) => c.id === 'choice-q1-q15-shared-surface-deep-equal');
    assert(!choiceCheck.ok && choiceCheck.detail.mismatches.some((m) => m.question === 1), '应定位到 Q1 字段差异');
    return { detected: true, mismatches: choiceCheck.detail.mismatches.length };
  });

  check('negative-tampered-v2-image-is-detected', () => {
    const tampered = structuredClone(v2);
    const q1 = tampered.questions[0];
    const imgBlock = q1.stemBlocks.find((b) => b.type === 'image') || q1.answerBlocks.find((b) => b.type === 'image');
    if (imgBlock) imgBlock.file = '999.jpg';
    else q1.answerBlocks.push({ type: 'image', file: '999.jpg', width: 1, height: 1, alt: 'x', role: 'stem-x', srcLine: 1 });
    const result = dualReadCheck(v1, tampered);
    assert(!result.ok, '篡改 v2 图片后双读必须失败');
    const imgCheck = result.checks.find((c) => c.id === 'per-question-image-multiset-conserved');
    assert(!imgCheck.ok, '图片多重集检查必须 FAIL');
    return { detected: true };
  });

  check('v2-native-read-bypasses-adapter', () => {
    const result = readQuestionSample(files.v2Data);
    assert(result.format === 'v2' && result.readView === result.doc, 'v2 应原样返回，不做转换');
    assert(result.compatibility.mode === 'native-v2', '模式应为 native-v2');
    return { mode: result.compatibility.mode };
  });

  check('v2-shape-draft-is-gap-annotated-and-honestly-non-conformant', () => {
    const sourceMeta = {
      sampleDir: 'v36-化学2024整卷合并',
      dataFile: 'data/question-sample-v1.json',
      bytes: 401532,
      sha256: '97d5d2b9f6b01efdc48ebb8cbb794909c8ebea8fc5006ebe29bfbc422c75187b',
    };
    const draft = buildV2ShapeDraft(v1, sourceMeta);
    assert(draft.conformant === false, '草稿不得声称符合 v2 schema');
    const ids = draft.migrationGaps.map((g) => g.id);
    for (const required of ['GAP-FREE-SUB-BLOCKS', 'GAP-CHOICE-COUNTS', 'GAP-SCHEMA-SPEC', 'GAP-V2-STATS', 'GAP-BASED-ON']) {
      assert(ids.includes(required), `缺少缺口登记 ${required}`);
    }
    assert(draft.v2Shape.schema === V2_SCHEMA_ID && draft.v2Shape.questions.length === 19, '草稿顶层身份/题数错');

    const schema = readJson(path.join(candidateRoot, 'schema', 'question-sample-v2.schema.json'));
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    const validate = ajv.compile(schema);
    const valid = validate(draft.v2Shape);
    assert(valid === false, '缺口草稿按 v2 schema 必须校验失败（反证未伪造迁移）');
    const paths = (validate.errors || []).map((e) => e.instancePath + ' ' + e.message);
    assert(paths.some((p) => p.includes('/schemaSpec')), '应报告 schemaSpec 为 null');
    assert(paths.some((p) => p.includes('counts')), '应报告 counts 缺失/类型错误');
    assert(paths.some((p) => p.includes('stats')), '应报告 stats 派生字段缺失');
    return {
      gapCount: draft.migrationGaps.length,
      ajvErrorCount: validate.errors.length,
      sampleErrors: paths.slice(0, 4),
    };
  });

  check('converter-is-deterministic', () => {
    const a = buildV2ShapeDraft(v1, { bytes: 401532, sha256: 'x' });
    const b = buildV2ShapeDraft(v1, { bytes: 401532, sha256: 'x' });
    assert(JSON.stringify(a) === JSON.stringify(b), '相同输入必须得到相同输出');
    return { deterministic: true };
  });

  const passed = cases.filter((c) => c.ok).length;
  const failed = cases.length - passed;
  const report = {
    baseDate: '2027-01-02',
    suite: 'P209_V44_V1_COMPAT_SELFTEST',
    total: cases.length,
    passed,
    failed,
    cases,
    sourcePins: {
      v1Sha256: sha256File(files.v1Data),
      v2Sha256: sha256File(files.v2Data),
    },
  };
  writeJson(path.join(reportsDir, 'v1-compat-selftest.json'), report);
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = runSelftest();
  console.log(`P209_V44_V1_COMPAT_SELFTEST ${report.failed === 0 ? 'PASS' : 'FAIL'} cases=${report.passed}/${report.total}`);
  for (const c of report.cases) {
    console.log(`  [${c.ok ? 'PASS' : 'FAIL'}] ${c.id}${c.ok ? '' : ' :: ' + c.error}`);
  }
  process.exit(report.failed === 0 ? 0 : 1);
}
