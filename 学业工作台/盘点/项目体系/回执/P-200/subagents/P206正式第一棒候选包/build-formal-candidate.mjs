// P-206 正式第一棒候选包 · 官方候选抽取脚本（以 回执/P-200/subagents/P206-抽取器v0.2候选/pipeline-v0.2.mjs 为准）
// 规则① splitTop 括号/引号配平感知；规则② ≤120 切分且 ≤120 切片原样保留原 evidence；仍超才标 longSlice:true。
// 用法：
//   node build-formal-candidate.mjs            # 默认：生成并写入本目录 pilot-100.v0.2.draft.json（只写本目录，不写 content）
//   node build-formal-candidate.mjs --dry-run  # 只构建、不落盘
// 可 import：buildCandidatePack() / resolvePaths() / findWorkspace()
// 只读 content/knowledge/boards/*.json + content/knowledge/unassigned.json；不改任何源卡与其它目录。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BUILD_DATE = '2026-12-29';
export const OUT_NAME = 'pilot-100.v0.2.draft.json';

export function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

// 向上找到 学业工作台 根（同时含 content/knowledge/boards 与 应用）
export function findWorkspace(start = HERE) {
  let d = path.resolve(start);
  for (let i = 0; i < 12; i++) {
    if (fs.existsSync(path.join(d, 'content/knowledge/boards')) && fs.existsSync(path.join(d, '应用'))) return d;
    const up = path.dirname(d);
    if (up === d) break;
    d = up;
  }
  throw new Error('找不到学业工作台根目录（需同时含 content/knowledge/boards 与 应用）：从 ' + start);
}

function firstExisting(label, list) {
  for (const p of list) if (p && fs.existsSync(p)) return path.resolve(p);
  throw new Error(`找不到 ${label}；尝试过：\n - ` + list.filter(Boolean).join('\n - '));
}

export function resolvePaths({ ws = findWorkspace(HERE) } = {}) {
  const sub = (name) => path.join(ws, '盘点', '项目体系', '回执', 'P-200', 'subagents', name);
  const pipeline = firstExisting('pipeline-v0.2.mjs（抽取器 v0.2）', [
    process.env.P206_PIPELINE_FILE,
    path.join(HERE, 'pipeline-v0.2.mjs'),
    path.resolve(HERE, '../P206-抽取器v0.2候选/pipeline-v0.2.mjs'),
    path.join(sub('P206-抽取器v0.2候选'), 'pipeline-v0.2.mjs')
  ]);
  const schema = firstExisting('schema.v0.2（.json 或 .draft.json）', [
    process.env.P206_SCHEMA_FILE,
    path.join(HERE, 'schema.v0.2.json'),
    path.join(HERE, 'schema.v0.2.draft.json'),
    path.join(sub('P206正式第一棒候选包'), 'schema.v0.2.draft.json')
  ]);
  const sample = firstExisting('sample-100.json', [
    process.env.P206_SAMPLE_FILE,
    path.join(HERE, 'sample-100.json'),
    path.resolve(HERE, '../P206首棒-100卡试点/sample-100.json'),
    path.join(sub('P206首棒-100卡试点'), 'sample-100.json')
  ]);
  const v01Pilot = firstExisting('pilot-100 v0.1 基线（pilot-100.v0.1.json 或 pilot-100.draft.json）', [
    process.env.P206_V01_PILOT_FILE,
    path.join(HERE, 'pilot-100.v0.1.json'),
    path.resolve(HERE, '../P206首棒-100卡试点/pilot-100.draft.json'),
    path.join(sub('P206首棒-100卡试点'), 'pilot-100.draft.json')
  ]);
  const v02Snapshot = (() => {
    const cands = [
      process.env.P206_V02_SNAPSHOT_FILE,
      path.join(HERE, 'pilot-100.v0.2.snapshot.json'),
      path.resolve(HERE, '../P206-抽取器v0.2候选/pilot-100.v0.2.draft.json'),
      path.join(sub('P206-抽取器v0.2候选'), 'pilot-100.v0.2.draft.json')
    ];
    for (const p of cands) if (p && fs.existsSync(p)) return path.resolve(p);
    return null;
  })();
  return { ws, pipeline, schema, sample, v01Pilot, v02Snapshot, out: path.join(HERE, OUT_NAME), here: HERE };
}

export async function loadPipeline(pipelinePath) {
  return import(pathToFileURL(pipelinePath).href);
}

function countItemDiffs(a, b) {
  if (!a || !b) return null;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return -1;
  let d = 0;
  for (let i = 0; i < a.length; i++) if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) d += 1;
  return d;
}

export async function buildCandidatePack(opts = {}) {
  const paths = resolvePaths(opts);
  const pipeline = await loadPipeline(paths.pipeline);
  const schema = JSON.parse(fs.readFileSync(paths.schema, 'utf8'));
  const sample = JSON.parse(fs.readFileSync(paths.sample, 'utf8'));
  const v01 = JSON.parse(fs.readFileSync(paths.v01Pilot, 'utf8'));
  if (schema.schema !== 'shouzhong/p206/exam-method/v0.2') {
    throw new Error('schema.v0.2 文件 schema 标识不符：' + schema.schema);
  }
  if (schema.record?.props?.schema?.const !== 'shouzhong/p206/exam-method/v0.1') {
    throw new Error('schema.v0.2 record.props.schema.const 应沿用 v0.1：' + schema.record?.props?.schema?.const);
  }
  const built = await pipeline.buildPilotFromSample(paths.ws, sample);
  if (!built.unchanged) throw new Error('源文件哈希前后不一致，中止（不写盘）');
  const v01ItemsDiff = countItemDiffs(v01.items, built.items);
  if (v01ItemsDiff !== 0) throw new Error(`试点 100 条与 v0.1 不一致（差异 ${v01ItemsDiff} 条），中止`);
  let v02SnapshotItemsDiff = null;
  if (paths.v02Snapshot) {
    const snap = JSON.parse(fs.readFileSync(paths.v02Snapshot, 'utf8'));
    v02SnapshotItemsDiff = countItemDiffs(snap.items, built.items);
    if (v02SnapshotItemsDiff !== 0) throw new Error(`试点 100 条与 v0.2 快照不一致（差异 ${v02SnapshotItemsDiff} 条），中止`);
  }
  const pilot = {
    schema: v01.schema,
    meta: {
      project: 'P-206',
      title: '100 卡考法结构化试点（正式第一棒候选包 · 抽取器 v0.2）',
      version: '0.2.0',
      schemaVersion: schema.meta.version,
      schemaId: schema.schema,
      recordSchema: schema.record.props.schema.const,
      extractorVersion: 'v0.2',
      pipelineModuleVersion: pipeline.EXTRACTOR_VERSION,
      threshold: pipeline.LONG_SLICE_THRESHOLD,
      buildDate: BUILD_DATE,
      mode: opts.write ? 'write' : 'dry-run',
      sampleFile: path.basename(paths.sample),
      recordCount: built.items.length,
      sourceHashesBefore: built.before,
      sourceHashesAfter: built.after,
      sourceHashesUnchanged: built.unchanged,
      v01ItemsDiff,
      v02SnapshotItemsDiff,
      extractionRule: 'v0.1 + 规则①括号配平感知 splitTop + 规则②>120 字切片按顶层 ，；→、 重切（不截断，仍超标 longSlice）；≤120 切片原样保留原 evidence',
      stats: built.stats
    },
    items: built.items
  };
  return { pilot, built, paths, schema, v01ItemsDiff, v02SnapshotItemsDiff };
}

async function runCli() {
  const args = new Set(process.argv.slice(2));
  const DRY = args.has('--dry-run');
  const WRITE = !DRY;
  const res = await buildCandidatePack({ write: WRITE });
  const { pilot, paths } = res;
  const json = JSON.stringify(pilot, null, 2) + '\n';
  if (WRITE) {
    if (path.dirname(paths.out) !== path.resolve(HERE)) throw new Error('输出路径越界（只允许写本目录）：' + paths.out);
    fs.writeFileSync(paths.out, json, 'utf8');
    console.log(`build-formal-candidate: WROTE ${OUT_NAME} bytes=${fs.statSync(paths.out).size} sha256=${sha256File(paths.out)}`);
  } else {
    console.log(`build-formal-candidate: DRY-RUN（未写文件；默认运行才写本目录 ${OUT_NAME}）`);
  }
  console.log(`records=${pilot.items.length} sourceFiles=${Object.keys(pilot.meta.sourceHashesBefore).length} sourceHashesUnchanged=${pilot.meta.sourceHashesUnchanged} v01ItemsDiff=${res.v01ItemsDiff} v02SnapshotItemsDiff=${res.v02SnapshotItemsDiff}`);
  console.log('stats=' + JSON.stringify(pilot.meta.stats));
  console.log(`paths: pipeline=${paths.pipeline} schema=${paths.schema} sample=${paths.sample} v01Pilot=${paths.v01Pilot}`);
}

const IS_CLI = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (IS_CLI) runCli();