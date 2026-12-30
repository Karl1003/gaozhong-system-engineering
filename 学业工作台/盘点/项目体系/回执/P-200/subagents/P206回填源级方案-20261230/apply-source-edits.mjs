// 解冻后用：把 source-edits.patch.json 应用到板源。
// 默认 dry-run（只校验并算 post hash，不写盘）；加 --write 才写文件。
// 用法：node apply-source-edits.mjs [--dry-run|--write] [--root=E:/高中系统工程/学业工作台]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = new Set(process.argv.slice(2));
const WRITE = args.has('--write');
const rootArg = [...args].find((a) => a.startsWith('--root='));
const patch = JSON.parse(fs.readFileSync(path.join(HERE, 'source-edits.patch.json'), 'utf8'));
const WS = rootArg ? rootArg.slice('--root='.length) : patch.workspaceRoot;
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

let okFiles = 0;
let okEdits = 0;
for (const f of patch.files) {
  const abs = path.join(WS, f.file);
  const raw = fs.readFileSync(abs);
  if (sha256(raw) !== f.preSha256) throw new Error('preSha256 不一致，拒绝继续: ' + f.file);
  const doc = JSON.parse(raw.toString('utf8'));
  if (!f.formattingMatchesCanonical) throw new Error('非标准格式，需人工按 pointer 修改: ' + f.file);
  for (const e of f.edits) {
    const ptr = e.pointer.split('/').slice(1);
    let obj = doc;
    for (let i = 0; i < ptr.length - 1; i += 1) obj = obj[ptr[i] === '' ? '' : (Array.isArray(obj) ? Number(ptr[i]) : ptr[i])];
    const key = ptr[ptr.length - 1];
    const cur = Array.isArray(obj) ? obj[Number(key)] : obj[key];
    const first = typeof cur === 'string' ? cur.indexOf(e.old) : -1;
    if (first < 0 || cur.indexOf(e.old, first + 1) !== -1) throw new Error('old 非单次命中: ' + e.id + ' @ ' + e.pointer);
    const next = cur.slice(0, first) + e.new + cur.slice(first + e.old.length);
    if (Array.isArray(obj)) obj[Number(key)] = next; else obj[key] = next;
    okEdits += 1;
  }
  const outBuf = Buffer.from(JSON.stringify(doc, null, 2) + '\n', 'utf8');
  const outSha = sha256(outBuf);
  if (f.postSha256IfCanonical && outSha !== f.postSha256IfCanonical) throw new Error('postSha256 不一致: ' + f.file);
  if (WRITE) {
    const tmp = abs + '.tmp-p206-v03';
    fs.writeFileSync(tmp, outBuf);
    fs.renameSync(tmp, abs);
  }
  okFiles += 1;
  console.log((WRITE ? 'WROTE ' : 'DRY-RUN ') + f.file + ' edits=' + f.edits.length + ' post=' + outSha.slice(0, 12));
}
console.log((WRITE ? 'apply-source-edits: WROTE ' : 'apply-source-edits: DRY-RUN PASS ') + `files=${okFiles} edits=${okEdits}`); 
if (!WRITE) console.log('（未写文件；解冻授权后加 --write）');