import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const candidateRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const isolatedRoot = path.resolve(candidateRoot, '..');
export const p209Root = path.resolve(isolatedRoot, '..');
export const repoRoot = path.resolve(p209Root, '../../../../../');

export const dirs = {
  v36: path.join(isolatedRoot, 'v36-化学2024整卷合并'),
  v37: path.join(isolatedRoot, 'v37-化学2024整卷schema统一'),
  v38: path.join(isolatedRoot, 'v38-题卷schema评审包'),
  v39: path.join(isolatedRoot, 'v39-化学2024限时模考闭环'),
  v40: path.join(isolatedRoot, 'v40-化学2024回炉复测闭环'),
};

export const files = {
  v1Data: path.join(dirs.v36, 'data', 'question-sample-v1.json'),
  v2Data: path.join(dirs.v37, 'data', 'question-sample-v2.json'),
  v38Schema: path.join(dirs.v38, 'schema', 'question-sample-v2.schema.json'),
  v39Model: path.join(dirs.v39, 'data', 'exam-model-v1.json'),
  v40Model: path.join(dirs.v40, 'data', 'exam-model-v1.json'),
  v39Index: path.join(dirs.v39, 'index.html'),
  v40Index: path.join(dirs.v40, 'index.html'),
  v39BuildReport: path.join(dirs.v39, 'reports', 'build-report.json'),
  v40BuildReport: path.join(dirs.v40, 'reports', 'build-report.json'),
  v39VerifyReport: path.join(dirs.v39, 'reports', 'verify-report.json'),
  v40VerifyReport: path.join(dirs.v40, 'reports', 'verify-report.json'),
};

export const candidateSchemaDir = path.join(candidateRoot, 'schema');
export const evidenceDir = path.join(candidateRoot, 'evidence');
export const reportsDir = path.join(candidateRoot, 'reports');
export const sampleDir = path.join(candidateRoot, 'samples', 'hb-016-2024-chem');
export const sampleArtifactsDir = path.join(sampleDir, 'artifacts');
export const sampleCompatDir = path.join(sampleDir, 'compat');

export function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + '\n', 'utf8');
}

export function sha256Buffer(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function sha256File(filePath) {
  return sha256Buffer(fs.readFileSync(filePath));
}

export function fileMeta(filePath) {
  const buffer = fs.readFileSync(filePath);
  return {
    path: path.relative(candidateRoot, filePath).split(path.sep).join('/'),
    absolutePath: filePath,
    bytes: buffer.length,
    sha256: sha256Buffer(buffer),
  };
}

export function assetManifestSha256(assetsDir) {
  const names = fs.readdirSync(assetsDir).filter((name) => {
    return fs.statSync(path.join(assetsDir, name)).isFile();
  }).sort();
  const lines = names.map((name) => {
    const buffer = fs.readFileSync(path.join(assetsDir, name));
    return `${name}:${buffer.length}:${sha256Buffer(buffer)}`;
  });
  return {
    fileCount: names.length,
    totalBytes: lines.reduce((sum, line) => sum + Number(line.split(':')[1]), 0),
    manifestSha256: sha256Buffer(Buffer.from(lines.join('\n'), 'utf8')),
  };
}

export function ensureDirs() {
  for (const dir of [candidateSchemaDir, evidenceDir, reportsDir, sampleDir, sampleArtifactsDir, sampleCompatDir]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}
