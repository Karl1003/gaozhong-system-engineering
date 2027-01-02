import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const repo = 'E:/高中系统工程';
const p209 = path.join(repo, '学业工作台/盘点/项目体系/回执/P-209');
const isolated = path.join(p209, '隔离试跑');
const cand = path.join(isolated, 'v44-化学2024正式化');
const schemasDir = path.join(p209, 'prototype/v2-split/源码/应试/schemas');
const hbDir = path.join(schemasDir, 'hb-016-2024-chem');

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJson = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n', 'utf8'); };
const fileMeta = (p, root) => { const buf = fs.readFileSync(p); return { path: path.relative(root, p).split(path.sep).join('/'), bytes: buf.length, sha256: sha(buf) }; };

fs.mkdirSync(schemasDir, { recursive: true });
for (const n of fs.readdirSync(schemasDir)) fs.rmSync(path.join(schemasDir, n), { recursive: true, force: true });
fs.mkdirSync(hbDir, { recursive: true });

const upstream = {
  v36: path.join(isolated, 'v36-化学2024整卷合并/data/question-sample-v1.json'),
  v37: path.join(isolated, 'v37-化学2024整卷schema统一/data/question-sample-v2.json'),
  v38: path.join(isolated, 'v38-题卷schema评审包/schema/question-sample-v2.schema.json'),
  v39: path.join(isolated, 'v39-化学2024限时模考闭环/data/exam-model-v1.json'),
  v40: path.join(isolated, 'v40-化学2024回炉复测闭环/data/exam-model-v1.json'),
  v39Html: path.join(isolated, 'v39-化学2024限时模考闭环/index.html'),
  v40Html: path.join(isolated, 'v40-化学2024回炉复测闭环/index.html'),
  v39Assets: path.join(isolated, 'v39-化学2024限时模考闭环/assets'),
  v40Assets: path.join(isolated, 'v40-化学2024回炉复测闭环/assets')
};
const upstreamPins = Object.fromEntries(Object.entries(upstream).filter(([k]) => k !== 'v39Assets' && k !== 'v40Assets').map(([k, p]) => {
  const buf = fs.readFileSync(p);
  return [k, { path: path.relative(isolated, p).split(path.sep).join('/'), bytes: buf.length, sha256: sha(buf) }];
}));

const formalSchemaId = 'urn:p209:question-sample:v2:1';
const formalSchemaName = 'p209/question-sample/v2';
const formalVersion = 'v2-formal-1';
const formalStatus = 'formal';
const formalExamSchemaId = 'urn:p209:exam-model:v1:1';

const sampleSchema = readJson(path.join(cand, 'schema/question-sample-v2.schema.json'));
sampleSchema.$id = formalSchemaId;
sampleSchema.title = 'P-209 题卷样例数据 p209/question-sample/v2 正式契约（draft 2020-12）';
sampleSchema.description = 'P-209 题卷样例数据正式 schema（$id urn:p209:question-sample:v2:1）。用于 v2-split 正式状态提升样本；结构约束由本文件给出，计数一致性、题号序列、图库/资产/统计一致性由正式样本校验与加载器补充。来源：v38 候选 schema 去候选化评审通过版。';
sampleSchema.properties.schema.const = formalSchemaName;
sampleSchema.properties.version.const = formalVersion;
sampleSchema.properties.status.const = formalStatus;
sampleSchema.$defs.schemaSpec.properties.id.const = formalSchemaName;
sampleSchema.$defs.schemaSpec.properties.status.const = formalStatus;
writeJson(path.join(schemasDir, 'question-sample-v2.schema.json'), sampleSchema);

const examSchema = readJson(path.join(cand, 'schema/exam-model-v1.schema.json'));
examSchema.$id = formalExamSchemaId;
examSchema.title = 'P-209 限时模考/回炉复测模型 p209/exam-model/v1 正式契约（draft 2020-12）';
examSchema.description = 'P-209 限时模考/回炉复测模型正式 schema（$id urn:p209:exam-model:v1:1）。经 Ajv 8.17.1 与 Python jsonschema 4.23.0 双引擎外部 meta 校验通过后，从 v44 候选去候选化发布；覆盖 HB-016 2024 湖北化学首个正式样板（v39 限时模考 + v40 回炉复测）。';
examSchema.$defs.source.properties.schema.const = formalSchemaName;
examSchema.$defs.source.properties.version.const = formalVersion;
examSchema.$defs.source.properties.status.const = formalStatus;
writeJson(path.join(schemasDir, 'exam-model-v1.schema.json'), examSchema);

const v2 = readJson(upstream.v37);
v2.schema = formalSchemaName;
v2.version = formalVersion;
v2.status = formalStatus;
v2.schemaSpec.id = formalSchemaName;
v2.schemaSpec.status = formalStatus;
v2.paper.durationNote = '湖北省教育考试院 2024 年普通高考考试时间表核定化学 75 分钟；v39 限时模考 / v40 回炉复测正式样板按 75 分钟闭环。';
v2.migrationNotes.push({
  id: 'V2-MN-FORMAL-01',
  kind: 'formal-status-promotion',
  text: '正式化：本文件是 v37 冻结候选 question-sample-v2.json 的状态提升副本，题面、选项、小问、答案、解析、图引用与缺陷登记均未改写；仅把 schema/version/status 与 schemaSpec 提升为正式身份，并按 v39/v40 闭环更新 paper.durationNote。'
});
writeJson(path.join(hbDir, 'question-sample-v2.json'), v2);
const v2Buf = fs.readFileSync(path.join(hbDir, 'question-sample-v2.json'));
const v2Meta = { bytes: v2Buf.length, sha256: sha(v2Buf) };

const formalizeExam = (srcPath, destName) => {
  const model = readJson(srcPath);
  model.source.dataPath = '盘点/项目体系/回执/P-209/prototype/v2-split/源码/应试/schemas/hb-016-2024-chem/question-sample-v2.json';
  model.source.dataBytes = v2Meta.bytes;
  model.source.dataSha256 = v2Meta.sha256;
  model.source.schema = formalSchemaName;
  model.source.version = formalVersion;
  model.source.status = formalStatus;
  model.paper.durationNote = '75 分钟限时模考；单选自动判分，简答对照参考答案自评，错题/未答单选进本地回炉复测。';
  writeJson(path.join(hbDir, destName), model);
  return fileMeta(path.join(hbDir, destName), hbDir);
};
const v39Meta = formalizeExam(upstream.v39, 'v39-exam-model-v1.json');
const v40Meta = formalizeExam(upstream.v40, 'v40-exam-model-v1.json');

const v40Model = readJson(path.join(hbDir, 'v40-exam-model-v1.json'));
let html = fs.readFileSync(upstream.v40Html, 'utf8');
const embeddedRe = /(<script id="exam-data" type="application\/json">)([\s\S]*?)(<\/script>)/;
const m = embeddedRe.exec(html);
if (!m) throw new Error('exam-data script block not found');
const embedded = JSON.parse(m[2]);
embedded.source = JSON.parse(JSON.stringify(v40Model.source));
embedded.paper = JSON.parse(JSON.stringify(v40Model.paper));
const embeddedJson = JSON.stringify(embedded);
if (embeddedJson.includes('</script>')) throw new Error('unsafe embedded json');
html = html.replace(embeddedRe, (_, a, b, c) => a + embeddedJson + c);
const textReplacements = [
  ['2024 湖北化学 · 限时模考与回炉复测闭环（v40 隔离样板）', '2024 湖北化学 · 限时模考与回炉复测闭环（v2-split 正式样板）'],
  ['P-209 · v40 隔离试跑 · 2024 湖北化学 HB-016 · 限时模考与回炉复测闭环', 'P-209 · v2-split 正式样板 · 2024 湖北化学 HB-016 · 限时模考与回炉复测闭环'],
  ['题目数据来自 v37 冻结候选（只读）', '题目数据来自 HB-016 正式状态提升副本（只读）'],
  ['本页为隔离样板：', '本页为首个正式样板：'],
  ['隔离演练随时可做', '演练随时可做'],
  ['待回炉清单（本地隔离）', '待回炉清单（本地记录）'],
  ['（本地隔离记录，不写 P-204', '（本地记录，不写 P-204'],
  ['隔离演练可随时重做', '演练可随时重做'],
  ['本隔离小样不做限时、不判分。', 'v39 限时模考 / v40 回炉复测正式样板按 75 分钟闭环。'],
  ['数据只读自 v37 冻结候选（schema p209/question-sample/v2-candidate · v2-candidate-1）· 325 张原图原样拷贝 · 页面离线自包含、不加载外部资源 · 第74棒', '数据来自 HB-016 正式状态提升副本（p209/question-sample/v2 · v2-formal-1）· 325 张原图随包 · 页面离线自包含、不加载外部资源'],
  ['数据只读自 v37 冻结候选', '数据来自 HB-016 正式状态提升副本'],
  ['schema p209/question-sample/v2-candidate', 'schema p209/question-sample/v2'],
  ['v2-candidate-1；本页由 scripts/build.mjs 从 v37 只读构建，输出确定性可复跑。', 'v2-formal-1；本页由 v2-split 正式样板承接 v40 离线闭环，输出确定性可复跑。'],
  ['5. 数据：p209/question-sample/v2-candidate · v2-candidate-1 · candidate-not-formal；本页由 scripts/build.mjs 从 v37 只读构建，输出确定性可复跑。', '5. 数据：p209/question-sample/v2 · v2-formal-1 · formal；本页为 v2-split 首个正式样板（HB-016 正式状态提升副本），输出确定性可复跑。'],
  ['P-209 · v40 隔离试跑 · 数据来自 HB-016 正式状态提升副本（schema p209/question-sample/v2-candidate · v2-candidate-1）· 325 张原图原样拷贝 · 页面离线自包含、不加载外部资源 · 第74棒', 'P-209 · v2-split 正式样板 · 数据来自 HB-016 正式状态提升副本（p209/question-sample/v2 · v2-formal-1）· 325 张原图随包 · 页面离线自包含、不加载外部资源']
];
for (const [from, to] of textReplacements) html = html.split(from).join(to);
html = html.split('v40 隔离试跑').join('v2-split 正式样板');
html = html.split(' · v2-candidate-1）').join(' · v2-formal-1）');
if (html.includes('隔离') || html.includes('candidate')) {
  const leftovers = [];
  let idx = -1;
  for (const w of ['隔离', 'candidate']) { idx = -1; while ((idx = html.indexOf(w, idx + 1)) >= 0) leftovers.push(w + ': ' + html.slice(Math.max(0, idx - 30), idx + 50).replace(/\n/g, ' ')); }
  throw new Error('residual candidate/isolation text: ' + leftovers.join(' | '));
}
fs.writeFileSync(path.join(hbDir, 'sample.html'), html, 'utf8');
const sampleHtmlMeta = fileMeta(path.join(hbDir, 'sample.html'), hbDir);

fs.mkdirSync(path.join(hbDir, 'assets'), { recursive: true });
for (const n of fs.readdirSync(upstream.v40Assets)) {
  const src = path.join(upstream.v40Assets, n);
  if (fs.statSync(src).isFile()) fs.copyFileSync(src, path.join(hbDir, 'assets', n));
}
const assetNames = fs.readdirSync(path.join(hbDir, 'assets')).filter((n) => fs.statSync(path.join(hbDir, 'assets', n)).isFile()).sort();
const assetLines = assetNames.map((n) => { const b = fs.readFileSync(path.join(hbDir, 'assets', n)); return n + ':' + b.length + ':' + sha(b); });
const assetManifestSha = sha(Buffer.from(assetLines.join('\n'), 'utf8'));
const assets = { fileCount: assetNames.length, totalBytes: assetLines.reduce((s, l) => s + Number(l.split(':')[1]), 0), manifestSha256: assetManifestSha };

let compat = fs.readFileSync(path.join(cand, 'src/v1-compat.mjs'), 'utf8');
compat = compat.replace("V2_SCHEMA_ID = 'p209/question-sample/v2-candidate'", "V2_SCHEMA_ID = 'p209/question-sample/v2'")
  .replace("V2_VERSION = 'v2-candidate-1'", "V2_VERSION = 'v2-formal-1'")
  .replace("V2_STATUS = 'candidate-not-formal'", "V2_STATUS = 'formal'")
  .replace('完整迁移以 v37 冻结候选及其生成器为准。', '完整迁移以 HB-016 正式状态提升副本及其冻结源为准。');
fs.writeFileSync(path.join(schemasDir, 'v1-compat.mjs'), compat, 'utf8');
const compatMeta = fileMeta(path.join(schemasDir, 'v1-compat.mjs'), schemasDir);

const manifest = {
  manifestVersion: '2.0.0-formal',
  schema: 'p209/hb-016-formal-sample/v1',
  sampleId: 'HB-016-2024-chem',
  title: '2024 湖北化学 HB-016 首个正式样板（限时模考 + 回炉复测）',
  formalStatus: 'formal',
  stage: 'first-formal-sample-hb-016-only',
  scope: '仅化学 HB-016（2024 湖北卷）；不铺开到其他科或其他卷；v25 2026 化学整卷继续双读，不删除。',
  baseDate: '2027-01-02',
  schemas: {
    questionSample: { id: formalSchemaId, name: formalSchemaName, version: formalVersion, status: formalStatus, path: 'question-sample-v2.schema.json', ...fileMeta(path.join(schemasDir, 'question-sample-v2.schema.json'), schemasDir) },
    examModel: { id: formalExamSchemaId, name: 'p209/exam-model/v1', path: 'exam-model-v1.schema.json', ...fileMeta(path.join(schemasDir, 'exam-model-v1.schema.json'), schemasDir) }
  },
  compatLayer: { path: 'v1-compat.mjs', ...compatMeta, api: ['detectFormat', 'readQuestionSample', 'dualReadCheck', 'buildV2ShapeDraft'] },
  artifacts: {
    questionSample: { path: 'hb-016-2024-chem/question-sample-v2.json', ...v2Meta, questions: 19, objectiveCount: 15, subjectiveCount: 4, totalScore: 100, objectiveScore: 45, subjectiveScore: 55, durationMinutes: 75, sourceAudit: 'v37 冻结候选状态提升副本；题目内容不改写' },
    v39ExamModel: { ...v39Meta, path: 'hb-016-2024-chem/v39-exam-model-v1.json', role: '限时模考（75 分钟 / 交卷即停）' },
    v40ExamModel: { ...v40Meta, path: 'hb-016-2024-chem/v40-exam-model-v1.json', role: '限时模考 + 回炉复测（R2_RELEARN）' },
    sampleHtml: { ...sampleHtmlMeta, path: 'hb-016-2024-chem/sample.html', role: '正式样板离线闭环页（限时模考 + 回炉复测）', storage: 'localStorage-only' },
    assets
  },
  closure: {
    durationMinutes: 75,
    durationSeconds: 4500,
    totalScore: 100,
    objectiveScore: 45,
    subjectiveScore: 55,
    objectiveCount: 15,
    subjectiveCount: 4,
    answerKey: 'C,D,B,B,A,B,A,B,D,C,C,D,C,B,B',
    timedMock: true,
    relearn: { rule: 'R2_RELEARN', label: '本地回炉复测', dueOffsetHours: 24, storage: 'localStorage-only', writeP204: false, note: '只写浏览器 localStorage；不写 P-204，不等于官方掌握。' }
  },
  provenance: {
    candidateRoot: '隔离试跑/v44-化学2024正式化（候选验收通过，保持原样只读）',
    upstream: upstreamPins,
    promotion: 'v38 候选 schema 去候选化发布；v37 冻结候选做状态提升副本（不改原件）；v39/v40 实例只提升 source/durationNote 元数据，题块与答案深等不变；v40 离线闭环页替换身份文案并嵌入正式 source 元数据。',
    writeBoundary: '仅写 prototype/v2-split/源码/应试/schemas/、数据.mjs/编排.mjs/界面.mjs 入口与校验；不改 v36–v40 原件与 v44 候选，不写 P-204，不写 content/'
  }
};
writeJson(path.join(hbDir, 'manifest.json'), manifest);
const manifestBuf = fs.readFileSync(path.join(hbDir, 'manifest.json'));
console.log(JSON.stringify({
  schemasDir,
  formalSchemaId,
  v2: v2Meta,
  v39: v39Meta,
  v40: v40Meta,
  sampleHtml: sampleHtmlMeta,
  manifest: { bytes: manifestBuf.length, sha256: sha(manifestBuf) },
  assets,
  compat: compatMeta
}, null, 2));
