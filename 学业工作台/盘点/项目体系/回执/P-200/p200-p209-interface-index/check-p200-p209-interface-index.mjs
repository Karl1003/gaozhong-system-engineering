import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../..');
const JSON_PATH = path.join(__dirname, '20261230-P200-P209接口协作索引.json');
const MD_PATH = path.join(__dirname, '20261230-P200-P209接口协作索引.md');
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

let total = 0;
let pass = 0;
const failures = [];
const check = (ok, name) => {
  total += 1;
  if (ok) pass += 1;
  else failures.push(name);
};

const j = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
const md = fs.readFileSync(MD_PATH, 'utf8');
check(j.schema === 'shouzhong/p200-p209-interface-index/v1', 'schema');
check(j.generatedAt === '2026-12-30T19:56:00+08:00', 'generatedAt');
check(j.ownershipNotice.includes('19:40') && j.ownershipNotice.includes('不做 P-209 验收'), 'ownership notice');
check(Array.isArray(j.entries) && j.entries.length === 4, 'entries=4');
check(JSON.stringify(j.entries.map((e) => e.owner)) === JSON.stringify(['P-201', 'P-204', 'P-206', 'P-208']), 'owners order');
check(j.summary.filesTotal === 25, 'filesTotal=25');
check(j.summary.filesMissing.length === 0, 'filesMissing=0');
check(md.includes('只读索引'), 'md readonly');
check(md.includes('19:40'), 'md ownership notice');

for (const e of j.entries) {
  check(!!e.role && !!e.consumerTip, `${e.owner} summary fields`);
  check(Array.isArray(e.interfaceObjects) && e.interfaceObjects.length >= 1, `${e.owner} interfaceObjects`);
  check(Array.isArray(e.notYet) && e.notYet.length >= 1, `${e.owner} notYet`);
  check(typeof e.verification?.command === 'string' && typeof e.verification?.observed === 'string', `${e.owner} verification fields`);
  check(!!e.stateSnapshot?.status, `${e.owner} stateSnapshot`);
  check(md.includes(`## ${e.owner} ·`), `${e.owner} md section`);
  for (const f of e.files) {
    const abs = path.join(ROOT, f.path);
    check(f.exists === true && fs.existsSync(abs), `${f.path} exists`);
    check(f.exists && f.bytes === fs.statSync(abs).size, `${f.path} bytes`);
    check(f.exists && f.sha256 === sha256(abs), `${f.path} sha`);
    check(md.includes(f.path), `${f.path} in md`);
  }
}
console.log(`check-p200-p209-interface-index: ${failures.length ? 'FAIL' : 'PASS'} ${pass}/${total}`);
if (failures.length) {
  console.log(failures.slice(0, 20).join('\n'));
  process.exit(1);
}
