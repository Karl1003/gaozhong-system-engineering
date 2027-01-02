import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'E:/高中系统工程';
const APP = ROOT + '/学业工作台/应用';
const OUT = path.join(HERE, 'clean-blobs');
fs.mkdirSync(OUT, { recursive: true });
const head = (rel) => execFileSync('git', ['show', 'HEAD:' + rel], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }).toString('utf8').replace(/\r\n/g, '\n');
const work = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const rep = (src, a, b, tag) => { const n = src.split(a).length - 1; if (n !== 1) throw new Error(tag + ' 锚点命中 ' + n + ' 次：' + a.slice(0, 80)); return src.replace(a, b); };

const build = {};
const clean = (rel, fn, note) => { build[rel] = { content: fn(), note }; };

clean('学业工作台/应用/contracts/lab-modules.json', () => {
  const obj = JSON.parse(head('学业工作台/应用/contracts/lab-modules.json'));
  const cur = JSON.parse(work('学业工作台/应用/contracts/lab-modules.json'));
  obj.updated = '2027-01-02';
  obj.suites['lab-phy-friction'] = 'scripts/check-phy-friction.cjs';
  obj.support.push(...cur.support.filter((s) => s.id === 'phy-friction' || s.id === 'phy-friction-view'));
  return JSON.stringify(obj, null, 2) + '\n';
}, 'HEAD + updated/suite/2 support；剔除并行线 legacy 棘轮改动');

clean('学业工作台/应用/zones/lab/lab-data-bridge.js', () => {
  let s = head('学业工作台/应用/zones/lab/lab-data-bridge.js');
  s = rep(s, "var VERSION = '1.21.0';", "var VERSION = '1.22.0';", 'bridge version');
  let nLab = s.split("'chem-oxid': '乙醇催化氧化', 'phy-lens': '凸透镜成像'").length - 1;
  if (nLab !== 2) throw new Error('bridge labels 命中 ' + nLab);
  s = s.replaceAll("'chem-oxid': '乙醇催化氧化', 'phy-lens': '凸透镜成像'", "'chem-oxid': '乙醇催化氧化', 'phy-friction': '静摩擦力', 'phy-lens': '凸透镜成像'");
  s = rep(s, "'chem-oxid': '#f97316', 'phy-lens': '#e879f9'", "'chem-oxid': '#f97316', 'phy-friction': '#fb923c', 'phy-lens': '#e879f9'", 'bridge colors');
  s = rep(s, "    'phy-lens': { href: '物理演示.html#lens', label: '物理演示 #lens' },\n", "    'phy-lens': { href: '物理演示.html#lens', label: '物理演示 #lens' },\n    'phy-friction': { href: '物理演示.html#friction', label: '物理演示 #friction' },\n", 'demo link');
  return s;
}, 'HEAD + 1.22/标签/配色/终端标签/回跳；剔除并行去注释');

clean('学业工作台/应用/zones/lab/lab-units.js', () => {
  let s = head('学业工作台/应用/zones/lab/lab-units.js');
  const w = work('学业工作台/应用/zones/lab/lab-units.js');
  s = rep(s, "var VERSION = '1.16.0';", "var VERSION = '1.17.0';", 'units version');
  const unitLines = ['phy-block', 'phy-spring-scale', 'phy-board'].map((id) => {
    const line = w.split('\n').find((l) => l.includes("unit('" + id + "'"));
    if (!line) throw new Error('缺单位行 ' + id);
    return line.trim();
  });
  s = rep(s, "    unit('phy-relay','电磁继电器','J','#34d399','square','控制元件','由比较电路驱动，吸合或释放带动常闭、常开触点，实现弱电控制强电的自动控制。'),\n", "    unit('phy-relay','电磁继电器','J','#34d399','square','控制元件','由比较电路驱动，吸合或释放带动常闭、常开触点，实现弱电控制强电的自动控制。'),\n" + unitLines.map((l) => '    ' + l).join('\n') + '\n', 'units insert');
  const rs = w.indexOf("    recipe('phy-friction','phy'");
  const reEnd = w.indexOf("'friction','')", rs);
  if (rs < 0 || reEnd < 0) throw new Error('找不到 friction 配方块');
  const recipeBlock = w.slice(rs, reEnd + "'friction','')".length);
  const anchor = "'spectrum','')\n  ];\n  var PHY_COMPARES";
  s = rep(s, anchor, "'spectrum',''),\n" + recipeBlock + "\n  ];\n  var PHY_COMPARES", 'recipe insert');
  return s;
}, 'HEAD + 1.17/3 单位/friction 配方；剔除并行注释与缩进改动');

clean('学业工作台/应用/zones/lab/lab-units-view.js', () => {
  let s = head('学业工作台/应用/zones/lab/lab-units-view.js');
  s = rep(s, "      if(recipe && recipe.linkTab==='spring') return 'mech';\n", "      if(recipe && recipe.linkTab==='spring') return 'mech';\n      if(recipe && recipe.linkTab==='friction') return 'mech';\n", 'view route');
  return s;
}, 'HEAD + friction→mech；剔除并行去注释');

clean('学业工作台/应用/zones/lab/phy-basics.js', () => {
  let s = head('学业工作台/应用/zones/lab/phy-basics.js');
  s = rep(s, "        $('#phy-spring').style.display=which==='spring'?'':'none';\n", "        $('#phy-spring').style.display=which==='spring'?'':'none';\n        if($('#phy-friction')) $('#phy-friction').style.display=which==='friction'?'':'none';\n", 'phy show');
  s = rep(s, "        if(which!=='problem' && window.PhyProblem && window.PhyProblem.onHide) window.PhyProblem.onHide();\n", "        if(which!=='problem' && window.PhyProblem && window.PhyProblem.onHide) window.PhyProblem.onHide();\n        if(which!=='friction' && window.PhyFriction && window.PhyFriction.onHide) window.PhyFriction.onHide();\n", 'phy hide');
  s = rep(s, "        else if(which==='spring'){ drawSpring(); drawSpringGraph(); }\n", "        else if(which==='spring'){ drawSpring(); drawSpringGraph(); }\n        else if(which==='friction' && window.PhyFriction){ window.PhyFriction.onShow(); }\n", 'phy onShow');
  return s;
}, 'HEAD + friction 三处挂钩；剔除并行 hash pushState 与 sensor 重排');

const pure = [
  '学业工作台/应用/zones/lab/lab-coach-data.js',
  '学业工作台/应用/zones/lab/lab-procedures-phy.js',
  '学业工作台/应用/zones/lab/plugin.json',
  '学业工作台/应用/zones/lab/物理演示.html',
  '学业工作台/应用/scripts/check-lab-a11y.cjs',
  '学业工作台/应用/scripts/check-lab-data-bridge.cjs',
  '学业工作台/应用/scripts/check-lab-units.cjs',
  '学业工作台/应用/scripts/check-phy-ampere.cjs',
  '学业工作台/应用/scripts/check-phy-comm.cjs',
  '学业工作台/应用/scripts/check-phy-cyclo.cjs',
  '学业工作台/应用/scripts/check-phy-mass.cjs',
  '学业工作台/应用/scripts/check-phy-osc.cjs',
  '学业工作台/应用/scripts/check-phy-resonance.cjs',
  '学业工作台/应用/scripts/check-phy-selector.cjs',
  '学业工作台/应用/scripts/check-phy-sensor.cjs',
  '学业工作台/应用/scripts/check-phy-spectrum.cjs'
];
for (const rel of pure) clean(rel, () => work(rel), 'worktree 即本线净改动');

const added = [
  '学业工作台/应用/zones/lab/phy-friction.js',
  '学业工作台/应用/zones/lab/phy-friction-view.js',
  '学业工作台/应用/zones/lab/phy-friction.css',
  '学业工作台/应用/scripts/check-phy-friction.cjs'
];

const manifest = [];
for (const [rel, info] of Object.entries(build)) {
  const digest = crypto.createHash('sha1').update('blob ' + Buffer.byteLength(info.content) + '\0' + info.content).digest('hex');
  const fp = path.join(OUT, path.basename(rel));
  fs.writeFileSync(fp, info.content, 'utf8');
  manifest.push({ rel, hash: digest, lines: info.content.split('\n').length - 1, blob: 'clean-blobs/' + path.basename(rel), sameAsWorktree: info.content === work(rel), note: info.note });
}
for (const rel of added) {
  const content = work(rel);
  const digest = crypto.createHash('sha1').update('blob ' + Buffer.byteLength(content) + '\0' + content).digest('hex');
  manifest.push({ rel, hash: digest, lines: content.split('\n').length - 1, blob: 'worktree', sameAsWorktree: true, note: '新增文件' });
}
fs.writeFileSync(path.join(HERE, 'clean-blobs-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(manifest.map((m) => [m.rel.split('/').slice(-1)[0], m.lines, m.hash.slice(0, 8), m.sameAsWorktree ? 'same' : 'clean', m.note].join(' | ')).join('\n'));
