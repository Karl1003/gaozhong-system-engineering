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
must(c.suites && c.suites['lab-chem-oxid'] === 'scripts/check-chem-oxid.cjs', 'HEAD 契约 suites 缺 lab-chem-oxid');
must(!c.suites['lab-phy-core'], 'HEAD 契约已有 lab-phy-core');
const ordered = {};
for (const [k, v] of Object.entries(c.suites)) { ordered[k] = v; if (k === 'lab-chem-oxid') ordered['lab-phy-core'] = 'scripts/check-phy-core.cjs'; }
c.suites = ordered;
const cOut = JSON.stringify(c, null, 2) + '\n';
must(cOut.includes('"lab-chem-oxid": "scripts/check-chem-oxid.cjs",\n    "lab-phy-core": "scripts/check-phy-core.cjs",'), '契约插入位置异常');

const aRel = '学业工作台/应用/zones/lab/lab-app.js';
const a = head(aRel);
const aOld = "var tg=e.target&&e.target.tagName?e.target.tagName:'';";
const aNew = "var tg=e.target&&e.target.tagName?e.target.tagName:''; if(e.ctrlKey||e.metaKey||e.altKey) return;";
must(a.split(aOld).length === 2, 'lab-app.js HEAD 锚点应恰好 1 处：' + (a.split(aOld).length - 1));
const aOut = a.replace(aOld, aNew);

const pRel = '学业工作台/应用/zones/lab/phy-basics.js';
const p = head(pRel);
const pOld = [
  '    function phyReset(){',
  '      phy.t=0; phy.x=0; phy.v=0; phy.running=false; phy.finished=false; phy.nextRecord=0; phy.rows=[]; phy.last=0;',
  '      updatePhyUI(); drawPhy();',
  '    }',
  "    $('#phyStart').addEventListener('click',phyToggle);",
  "    $('#phyReset').addEventListener('click',phyReset);"
].join('\n');
const pNew = [
  '    function phyReset(){',
  '      phy.t=0; phy.x=0; phy.v=0; phy.running=false; phy.finished=false; phy.nextRecord=0; phy.rows=[]; phy.last=0;',
  '      updatePhyUI(); drawPhy();',
  '    }',
  '    function phyResetAll(){',
  '      phy.theta=25; phy.mu=0.15; phy.mass=1;',
  "      if($('#angle')) $('#angle').value='25';",
  "      if($('#mu')) $('#mu').value='0.15';",
  "      if($('#mass')) $('#mass').value='1';",
  '      phyReset();',
  '    }',
  "    $('#phyStart').addEventListener('click',phyToggle);",
  "    $('#phyReset').addEventListener('click',phyResetAll);"
].join('\n');
must(p.split(pOld).length === 2, 'phy-basics.js HEAD 锚点应恰好 1 处：' + (p.split(pOld).length - 1));
const pOut = p.replace(pOld, pNew);

const manifest = [emit(cRel, cOut), emit(aRel, aOut), emit(pRel, pOut)];
fs.writeFileSync(path.join(OUT, 'clean-blobs-manifest.json'), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify(manifest, null, 2));
