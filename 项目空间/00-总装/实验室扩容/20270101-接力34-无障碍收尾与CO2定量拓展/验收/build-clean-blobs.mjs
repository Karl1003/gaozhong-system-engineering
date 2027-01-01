import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.argv[2] || 'E:/高中系统工程');
const OUT = path.resolve(process.argv[3] || HERE);
const PATCH = path.join(HERE, 'clean-vs-head.patch');
const BLOB_DIR = path.join(OUT, 'clean-blobs');
const IDX = path.join(os.tmpdir(), 'r34-clean-idx-' + Date.now());
const env = { ...process.env, GIT_INDEX_FILE: IDX };
const git = (args, extra = {}) => execSync('git ' + args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8, env: extra.env || process.env });
const must = (cond, msg) => { if (!cond) throw new Error('build-clean-blobs: ' + msg); };
if (!fs.existsSync(PATCH)) throw new Error('missing patch: ' + PATCH);
git('read-tree HEAD', { env });
git('apply --cached ' + JSON.stringify(PATCH.replace(/\\/g, '/')), { env });
const files = git('-c core.quotepath=false diff --cached --name-only HEAD', { env }).trim().split('\n').filter(Boolean);
must(files.length === 7, 'expected 7 clean files, got ' + files.length);
fs.mkdirSync(BLOB_DIR, { recursive: true });
const manifest = [];
for (const rel of files) {
  const meta = git('ls-files -s -- ' + JSON.stringify(rel), { env }).trim().split(/\s+/);
  const hash = meta[1];
  const content = git('cat-file -p ' + hash, { env });
  must(!content.includes('\r'), rel + ' 含 CR');
  const dst = path.join(BLOB_DIR, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, content, 'utf8');
  manifest.push({ rel, hash, lines: content.split('\n').length - 1 });
}
fs.rmSync(IDX, { force: true });
fs.writeFileSync(path.join(OUT, 'clean-blobs-manifest.json'), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify(manifest, null, 2));
