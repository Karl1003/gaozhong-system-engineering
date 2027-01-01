import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'E:\\高中系统工程';
const OUT = path.resolve(process.argv[2]);
const BLOB_DIR = path.join(OUT, 'clean-blobs');
fs.mkdirSync(BLOB_DIR, { recursive: true });

const git = (args, opts = {}) => execFileSync('git', ['-C', ROOT, ...args], { maxBuffer: 128 * 1024 * 1024, ...opts });
const head = (p) => git(['show', 'HEAD:' + p]).toString('utf8');
const once = (src, from, to, label) => {
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error(label + ' 命中 ' + n + ' 次（应为 1）');
  return src.replace(from, to);
};

const contractPath = '学业工作台/应用/contracts/lab-modules.json';
const j = JSON.parse(head(contractPath));
const suites = {};
for (const k of Object.keys(j.suites)) { suites[k] = j.suites[k]; if (k === 'lab-chem-electrochem') suites['lab-chem-oxid'] = 'scripts/check-chem-oxid.cjs'; }
if (!suites['lab-chem-oxid']) throw new Error('suites 未插入');
j.suites = suites;
const idx = j.modules.findIndex((m) => m.id === 'chem-electrochem');
if (idx < 0) throw new Error('modules 缺 chem-electrochem');
j.modules.splice(idx + 1, 0, {
  id: 'chem-oxid', title: '乙醇的催化氧化', api: 'ChemOxid', kind: 'experiment', subject: 'HX', page: '化学演示.html', hash: '#oxid', compose: true, source: 'chem-oxid.js', style: 'chem-oxid.css', data: 'experiments-data.js'
});
const contractClean = JSON.stringify(j, null, 2) + '\n';

const basicsPath = '学业工作台/应用/zones/lab/chem-basics.js';
let basics = head(basicsPath);
basics = once(basics, `        if($('#chem-electrochem')) $('#chem-electrochem').style.display=which==='electrochem'?'':'none';`,
  `        if($('#chem-electrochem')) $('#chem-electrochem').style.display=which==='electrochem'?'':'none';\n        if($('#chem-oxid')) $('#chem-oxid').style.display=which==='oxid'?'':'none';`, 'chem-basics 显隐');
basics = once(basics, `        if(which==='electrochem' && window.ChemElectrochem) window.ChemElectrochem.onShow();`,
  `        if(which==='electrochem' && window.ChemElectrochem) window.ChemElectrochem.onShow();\n        if(which!=='oxid' && window.ChemOxid && window.ChemOxid.onHide) window.ChemOxid.onHide();\n        if(which!=='electrochem' && window.ChemElectrochem && window.ChemElectrochem.onHide) window.ChemElectrochem.onHide();\n        if(which==='oxid' && window.ChemOxid) window.ChemOxid.onShow();`, 'chem-basics onShow');

const bridgePath = '学业工作台/应用/zones/lab/lab-data-bridge.js';
let bridge = head(bridgePath);
const labelFrom = `'chem-electrochem': '电化学演示', 'phy-lens'`;
const labelTo = `'chem-electrochem': '电化学演示', 'chem-oxid': '乙醇催化氧化', 'phy-lens'`;
if (bridge.split(labelFrom).length - 1 !== 2) throw new Error('bridge 标签命中数不为 2');
bridge = bridge.split(labelFrom).join(labelTo);
bridge = once(bridge, `'chem-electrochem': '#e07a5f', 'phy-lens'`, `'chem-electrochem': '#e07a5f', 'chem-oxid': '#f97316', 'phy-lens'`, 'bridge 配色');
bridge = once(bridge, `'chem-electrochem': { href: '化学演示.html#electrochem', label: '化学演示 #electrochem' }\n  };`,
  `'chem-electrochem': { href: '化学演示.html#electrochem', label: '化学演示 #electrochem' },\n    'chem-oxid': { href: '化学演示.html#oxid', label: '化学演示 #oxid' }\n  };`, 'bridge 回跳');

const files = [
  { repoPath: contractPath, name: 'lab-modules.json', content: contractClean },
  { repoPath: basicsPath, name: 'chem-basics.js', content: basics },
  { repoPath: bridgePath, name: 'lab-data-bridge.js', content: bridge }
];
const report = {};
for (const f of files) {
  const fp = path.join(BLOB_DIR, f.name);
  fs.writeFileSync(fp, f.content, 'utf8');
  const hash = git(['hash-object', '-w', '--path=' + f.repoPath, fp]).toString('utf8').trim();
  report[f.repoPath] = { hash, bytes: Buffer.byteLength(f.content), blob: fp };
}
fs.writeFileSync(path.join(BLOB_DIR, 'blobs.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
