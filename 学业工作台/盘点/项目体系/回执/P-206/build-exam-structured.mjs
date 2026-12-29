// P-206 考法结构化 v0.2 · 全量 825 条旁挂数据生成器（正式第一棒）
// 只读 content/knowledge/boards/*.json + unassigned.json；只新增/更新 content/knowledge/exam-structured/ 目录内文件，绝不改源卡。
// 用法：node build-exam-structured.mjs --dry-run（默认，只算不写） | --write（写入 content/knowledge/exam-structured/）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as pipeline from './pipeline-v0.2.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BUILD_DATE = '2026-12-29';
export const EXPECTED_TOTAL = 825;
export const SUBJECTS = [
  { subject: '语文', code: 'YW' },
  { subject: '数学', code: 'SX' },
  { subject: '英语', code: 'YY' },
  { subject: '物理', code: 'WL' },
  { subject: '化学', code: 'HX' },
  { subject: '生物', code: 'SW' },
  { subject: '未分科', code: 'unassigned' }
];
const SUBJECT_BY_NAME = new Map(SUBJECTS.map((s) => [s.subject, s]));
const SLICE_FIELDS = ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples'];
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

export function findWorkspace(start = HERE) {
  let d = path.resolve(start);
  for (let i = 0; i < 10; i += 1) {
    if (fs.existsSync(path.join(d, 'content/knowledge/boards')) && fs.existsSync(path.join(d, '应用'))) return d;
    const up = path.dirname(d);
    if (up === d) break;
    d = up;
  }
  throw new Error('找不到学业工作台根目录：' + start);
}

function computeStats(records) {
  const stats = {
    total: records.length,
    slices: { angles: 0, steps: 0, pitfalls: 0, motherQuestions: 0, examples: 0, total: 0 },
    templateParts: 0,
    maxSlice: { length: 0, id: '', field: '' },
    maxTemplatePart: { length: 0, id: '', index: -1 },
    over120: 0,
    longSlice: 0,
    stepsMissing: 0,
    stepsSingle: 0,
    pitfallsMissing: 0,
    motherMissing: 0,
    examplesMissing: 0,
    noKeyStepPhrase: 0,
    noCommonPitfallPhrase: 0,
    noQuote: 0
  };
  for (const r of records) {
    const f = r.fields || {};
    if (!f.steps || f.steps.length === 0) stats.stepsMissing += 1;
    if (f.steps && f.steps.length === 1) stats.stepsSingle += 1;
    if (!f.pitfalls || f.pitfalls.length === 0) stats.pitfallsMissing += 1;
    if (!f.motherQuestions || f.motherQuestions.length === 0) stats.motherMissing += 1;
    if (!f.examples || f.examples.length === 0) stats.examplesMissing += 1;
    if (r.flags?.noKeyStepPhrase) stats.noKeyStepPhrase += 1;
    if (r.flags?.noCommonPitfallPhrase) stats.noCommonPitfallPhrase += 1;
    if (r.flags?.noQuote) stats.noQuote += 1;
    for (const k of SLICE_FIELDS) {
      for (const s of f[k] || []) {
        stats.slices[k] += 1;
        stats.slices.total += 1;
        const len = String(s.text ?? '').length;
        if (len > stats.maxSlice.length) stats.maxSlice = { length: len, id: r.id, field: k };
        if (len > pipeline.LONG_SLICE_THRESHOLD) stats.over120 += 1;
        if (s.longSlice) stats.longSlice += 1;
      }
    }
    if (f.template && Array.isArray(f.template.parts)) {
      stats.templateParts += f.template.parts.length;
      for (let i = 0; i < f.template.parts.length; i += 1) {
        const len = String(f.template.parts[i]).length;
        if (len > stats.maxTemplatePart.length) stats.maxTemplatePart = { length: len, id: r.id, index: i };
      }
    }
  }
  return stats;
}

export function buildPayload() {
  const ws = findWorkspace();
  const before = pipeline.hashSourceFiles(ws);
  const population = pipeline.listPopulation(ws);
  if (population.length !== EXPECTED_TOTAL) throw new Error(`population 应为 ${EXPECTED_TOTAL}，实得 ${population.length}`);
  const records = population.map((hit, i) => pipeline.buildRecord(i + 1, hit, pipeline.LONG_SLICE_THRESHOLD));
  const byCode = new Map(SUBJECTS.map((s) => [s.code, []]));
  for (let i = 0; i < records.length; i += 1) {
    const rec = records[i];
    const hit = population[i];
    const ga = String(hit.card.gsrc?.gaokao ?? '');
    if (rec.original.gaokao !== ga) throw new Error(`original.gaokao 不一致：${rec.id}`);
    const fails = pipeline.validateFields(rec.fields, ga, hit.card.gsrc, pipeline.LONG_SLICE_THRESHOLD);
    if (fails.length) throw new Error(`${rec.id} validateFields 失败：${fails.join('；')}`);
    const meta = SUBJECT_BY_NAME.get(rec.subject);
    if (!meta) throw new Error(`未知学科：${rec.subject}（${rec.id}）`);
    byCode.get(meta.code).push(rec);
  }
  const after = pipeline.hashSourceFiles(ws);
  if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error('源文件哈希前后不一致，中止');
  const stats = computeStats(records);
  if (stats.over120 !== 0 || stats.longSlice !== 0) throw new Error(`超 120 切片=${stats.over120} longSlice=${stats.longSlice}（应为 0）`);
  if (stats.stepsMissing !== 13 || stats.examplesMissing !== 192 || stats.pitfallsMissing !== 0 || stats.motherMissing !== 0) {
    throw new Error('缺失统计偏离基线：' + JSON.stringify(stats));
  }
  return { ws, records, byCode, sourceHashes: before, stats };
}

export function serialize(ws, records, byCode, sourceHashes, stats) {
  const schemaBuf = fs.readFileSync(path.join(HERE, 'schema.v0.2.json'));
  const schemaSha256 = sha256(schemaBuf);
  const files = [];
  for (const { subject, code } of SUBJECTS) {
    const recs = byCode.get(code) || [];
    const doc = {
      schema: 'shouzhong/p206/exam-structured/v0.2',
      fileKind: 'exam-structured-subject',
      project: 'P-206',
      subject,
      subjectCode: code,
      recordSchema: pipeline.SCHEMA_ID,
      schemaRef: 'content/knowledge/exam-structured/schema.v0.2.json',
      schemaSha256,
      extractorVersion: pipeline.EXTRACTOR_VERSION,
      generatedAt: BUILD_DATE,
      count: recs.length,
      records: recs
    };
    const buf = Buffer.from(JSON.stringify(doc, null, 2) + '\n', 'utf8');
    files.push({ name: code + '.json', subject, subjectCode: code, count: recs.length, bytes: buf.length, sha256: sha256(buf), buf });
  }
  const meta = {
    schema: 'shouzhong/p206/exam-structured-manifest/v0.2',
    project: 'P-206',
    title: '知识卡考法结构化（v0.2 全量 825 条，旁挂只读派生）',
    version: '0.2.0',
    status: '待核（全量 reviewStatus=待核；源卡 gsrc 未改；删本目录即回滚）',
    generatedAt: BUILD_DATE,
    generatedBy: '回执/P-206/build-exam-structured.mjs（+ pipeline-v0.2.mjs）',
    recordSchema: pipeline.SCHEMA_ID,
    schemaFile: 'schema.v0.2.json',
    schemaSha256,
    extractorVersion: pipeline.EXTRACTOR_VERSION,
    threshold: pipeline.LONG_SLICE_THRESHOLD,
    totalRecords: records.length,
    subjectOrder: SUBJECTS.map((s) => s.subjectCode),
    files: files.map(({ buf, ...rest }) => rest),
    sourceFileCount: Object.keys(sourceHashes).length,
    sourceHashes,
    sourceHashesUnchanged: true,
    stats,
    note: '旁挂派生数据：不改 content/knowledge/boards/*.json 与 unassigned.json；原卡 gsrc.gaokao 逐字保留在每条 record.original.gaokao；reviewStatus 全为待核；schema 与数据版本变更须另开棒；回滚=删本目录。'
  };
  return { schemaBuf, meta, files, metaBuf: Buffer.from(JSON.stringify(meta, null, 2) + '\n', 'utf8') };
}

async function runCli() {
  const args = new Set(process.argv.slice(2));
  const WRITE = args.has('--write');
  const built = buildPayload();
  const out = serialize(built.ws, built.records, built.byCode, built.sourceHashes, built.stats);
  const targetDir = path.join(built.ws, 'content/knowledge/exam-structured');
  if (WRITE) {
    if (path.resolve(targetDir) !== path.resolve(built.ws, 'content/knowledge/exam-structured')) throw new Error('输出路径越界');
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, 'schema.v0.2.json'), out.schemaBuf);
    for (const f of out.files) fs.writeFileSync(path.join(targetDir, f.name), f.buf);
    fs.writeFileSync(path.join(targetDir, 'meta.json'), out.metaBuf);
    console.log(`build-exam-structured: WROTE ${targetDir} files=${out.files.length + 2}`);
  } else {
    console.log('build-exam-structured: DRY-RUN（未写文件；--write 才落 content/knowledge/exam-structured/）');
  }
  console.log(`records=${built.records.length} subjects=${out.files.map((f) => f.name + ':' + f.count).join(', ')}`);
  console.log(`stats=${JSON.stringify(built.stats)}`);
  console.log(`meta_bytes=${out.metaBuf.length} meta_sha256=${sha256(out.metaBuf)} schema_sha256=${out.meta.schemaSha256}`);
}

const IS_CLI = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (IS_CLI) runCli();