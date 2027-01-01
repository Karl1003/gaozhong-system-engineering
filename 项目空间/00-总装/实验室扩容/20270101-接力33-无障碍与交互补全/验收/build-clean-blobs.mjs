import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.argv[2] || 'E:/高中系统工程');
const OUT = path.resolve(process.argv[3] || HERE);
const BLOB_DIR = path.join(OUT, 'clean-blobs');
fs.mkdirSync(BLOB_DIR, { recursive: true });
const git = (args, opts = {}) => execSync('git ' + args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8, ...opts });
const head = (rel) => git('show HEAD:' + rel);
const must = (cond, msg) => { if (!cond) throw new Error('build-clean-blobs: ' + msg); };
const emit = (rel, content) => {
  must(content.includes('\r') === false, rel + ' 含 CR');
  const fp = path.join(BLOB_DIR, rel);
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.writeFileSync(fp, content, 'utf8');
  const hash = git('hash-object -w --path=' + rel + ' "' + fp.replace(/\\/g, '/') + '"').trim();
  return { rel, hash, lines: content.split('\n').length - 1, file: fp };
};

const cRel = '学业工作台/应用/contracts/lab-modules.json';
const c = JSON.parse(head(cRel));
must(c.suites && c.suites['lab-phy-core'] === 'scripts/check-phy-core.cjs', 'HEAD 契约 suites 缺 lab-phy-core');
must(!c.suites['lab-a11y'], 'HEAD 契约已有 lab-a11y');
const ordered = {};
for (const [k, v] of Object.entries(c.suites)) { ordered[k] = v; if (k === 'lab-phy-core') ordered['lab-a11y'] = 'scripts/check-lab-a11y.cjs'; }
c.suites = ordered;
const cOut = JSON.stringify(c, null, 2) + '\n';
must(cOut.includes('"lab-phy-core": "scripts/check-phy-core.cjs",\n    "lab-a11y": "scripts/check-lab-a11y.cjs",'), '契约插入位置异常');

const kRel = '学业工作台/应用/zones/lab/lab-coach.js';
const k = head(kRel);
const kOld = `      html+='<button type="button" class="'+cls+'" data-pred-opt="'+i+'"'+(revealed?' disabled':'')+'><i>'+String.fromCharCode(65+i)+'</i><span>'+esc(opt)+'</span></button>';`;
const kNew = `      html+='<button type="button" class="'+cls+'" data-pred-opt="'+i+'"'+(revealed?' disabled aria-disabled="true" aria-label="'+(i===P.answer?'正确选项：':'错误选项：')+esc(opt)+'"':'')+'><i>'+String.fromCharCode(65+i)+'</i><span>'+esc(opt)+'</span></button>';`;
must(k.split(kOld).length === 2, 'lab-coach.js HEAD 锚点应恰好 1 处：' + (k.split(kOld).length - 1));
const kOut = k.replace(kOld, kNew);
must(kOut.split('\n').length === k.split('\n').length, 'lab-coach.js clean blob 不得加行');

const manifest = [emit(cRel, cOut), emit(kRel, kOut)];
fs.writeFileSync(path.join(OUT, 'clean-blobs-manifest.json'), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify(manifest, null, 2));
