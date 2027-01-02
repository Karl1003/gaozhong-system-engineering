import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'E:/高中系统工程';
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
  obj.suites['lab-phy-newton-tube'] = 'scripts/check-phy-newton-tube.cjs';
  const add = cur.support.filter((s) => s.id === 'phy-newton-tube' || s.id === 'phy-newton-tube-view');
  if (add.length !== 2) throw new Error('support 新增条目数 ' + add.length);
  obj.support.push(...add);
  return JSON.stringify(obj, null, 2) + '\n';
}, 'HEAD + suite/2 support；剔除并行线 legacy 棘轮改动');

clean('学业工作台/应用/zones/lab/lab-data-bridge.js', () => {
  let s = head('学业工作台/应用/zones/lab/lab-data-bridge.js');
  s = rep(s, "var VERSION = '1.23.0';", "var VERSION = '1.24.0';", 'bridge version');
  const anchorLab = "'phy-newton3': '作用力与反作用力', 'phy-lens': '凸透镜成像'";
  const nLab = s.split(anchorLab).length - 1;
  if (nLab !== 2) throw new Error('bridge labels 命中 ' + nLab);
  s = s.replaceAll(anchorLab, "'phy-newton3': '作用力与反作用力', 'phy-newton-tube': '牛顿管落体', 'phy-lens': '凸透镜成像'");
  s = rep(s, "'phy-newton3': '#c084fc', 'phy-lens': '#e879f9'", "'phy-newton3': '#c084fc', 'phy-newton-tube': '#60a5fa', 'phy-lens': '#e879f9'", 'bridge colors');
  s = rep(s, "    'phy-newton3': { href: '物理演示.html#newton3', label: '物理演示 #newton3' },\n", "    'phy-newton3': { href: '物理演示.html#newton3', label: '物理演示 #newton3' },\n    'phy-newton-tube': { href: '物理演示.html#newton-tube', label: '物理演示 #newton-tube' },\n", 'demo link');
  return s;
}, 'HEAD + 1.24/标签/配色/终端标签/回跳；剔除并行去注释');

clean('学业工作台/应用/zones/lab/lab-units.js', () => {
  let s = head('学业工作台/应用/zones/lab/lab-units.js');
  const w = work('学业工作台/应用/zones/lab/lab-units.js');
  s = rep(s, "var VERSION = '1.18.0';", "var VERSION = '1.19.0';", 'units version');
  const us = w.indexOf("    unit('phy-newton-tube'");
  const ue = w.indexOf("\n  ];\n  var PHY_RECIPES", us);
  if (us < 0 || ue < 0) throw new Error('找不到 newton-tube 单位块');
  const unitBlock = w.slice(us, ue);
  if (!unitBlock.includes('phy-vacuum-pump')) throw new Error('单位块缺抽气机');
  const unitAnchor = "    unit('phy-magnet-wheel','磁极转轮','N/S','#f472b6','ring','测速部件','4 个磁极随转轮旋转，每转输出 4 个脉冲，f=nN/60；由脉冲频率反求转速。')\n  ];";
  s = rep(s, unitAnchor, "    unit('phy-magnet-wheel','磁极转轮','N/S','#f472b6','ring','测速部件','4 个磁极随转轮旋转，每转输出 4 个脉冲，f=nN/60；由脉冲频率反求转速。'),\n" + unitBlock + "\n  ];", 'units insert');
  const rs = w.indexOf("    recipe('phy-newton-tube','phy'");
  const reEnd = w.indexOf("'newton-tube','')", rs);
  if (rs < 0 || reEnd < 0) throw new Error('找不到 newton-tube 配方块');
  const recipeBlock = w.slice(rs, reEnd + "'newton-tube','')".length);
  const anchor = "'newton3','')\n  ];\n  var PHY_COMPARES";
  s = rep(s, anchor, "'newton3',''),\n" + recipeBlock + "\n  ];\n  var PHY_COMPARES", 'recipe insert');
  return s;
}, 'HEAD + 1.19/2 单位/newton-tube 配方；剔除并行注释、缩进与安培力行改动');

clean('学业工作台/应用/zones/lab/lab-units-view.js', () => {
  let s = head('学业工作台/应用/zones/lab/lab-units-view.js');
  s = rep(s, "      if(recipe && recipe.linkTab==='newton3') return 'mech';\n", "      if(recipe && recipe.linkTab==='newton3') return 'mech';\n      if(recipe && recipe.linkTab==='newton-tube') return 'mech';\n", 'view route');
  return s;
}, 'HEAD + newton-tube→mech；剔除并行去注释');

clean('学业工作台/应用/zones/lab/phy-basics.js', () => {
  let s = head('学业工作台/应用/zones/lab/phy-basics.js');
  const w = work('学业工作台/应用/zones/lab/phy-basics.js');
  s = rep(s, "        if($('#phy-newton3')) $('#phy-newton3').style.display=which==='newton3'?'':'none';\n", "        if($('#phy-newton3')) $('#phy-newton3').style.display=which==='newton3'?'':'none';\n        if($('#phy-newton-tube')) $('#phy-newton-tube').style.display=which==='newton-tube'?'':'none';\n", 'phy show');
  s = rep(s, "        if(which!=='newton3' && window.PhyNewton3 && window.PhyNewton3.onHide) window.PhyNewton3.onHide();\n", "        if(which!=='newton3' && window.PhyNewton3 && window.PhyNewton3.onHide) window.PhyNewton3.onHide();\n        if(which!=='newton-tube' && window.PhyNewtonTube && window.PhyNewtonTube.onHide) window.PhyNewtonTube.onHide();\n", 'phy hide');
  s = rep(s, "        else if(which==='newton3' && window.PhyNewton3){ window.PhyNewton3.onShow(); }\n", "        else if(which==='newton3' && window.PhyNewton3){ window.PhyNewton3.onShow(); }\n        else if(which==='newton-tube' && window.PhyNewtonTube){ window.PhyNewtonTube.onShow(); }\n", 'phy onShow');
  const a = w.indexOf('      function activatePhyHash(){');
  const b = w.indexOf("      window.addEventListener('hashchange',activatePhyHash);", a);
  if (a < 0 || b < 0) throw new Error('找不到 worktree activatePhyHash');
  const fn = w.slice(a, b).trimEnd();
  const headFn = "      function activatePhyHash(){ var k=normalizePhyHash(location.hash); var b=document.querySelector('.subtab[data-phy=\"'+k+'\"]'); if(b) b.click(); }";
  s = rep(s, headFn, fn, 'activatePhyHash');
  return s;
}, 'HEAD + newton-tube 三处挂钩 + activatePhyHash 别名；剔除并行 hash pushState 与 sensor 重排');

clean('学业工作台/应用/zones/lab/lab-app.js', () => {
  let s = head('学业工作台/应用/zones/lab/lab-app.js');
  s = rep(s, "      if(/BUTTON|A/.test(tg) && !(e.key>='1' && e.key<='5')) return;", "      if(/^(BUTTON|A)$/.test(tg) && !(e.key>='1' && e.key<='5')) return;", 'L3-030');
  return s;
}, 'HEAD + L3-030 一行键盘守卫；剔除第 129 行并行去注释');

const pure = [
  '学业工作台/应用/zones/lab/物理演示.html',
  '学业工作台/应用/zones/lab/lab-procedures-phy.js',
  '学业工作台/应用/zones/lab/lab-coach-data.js',
  '学业工作台/应用/zones/lab/plugin.json',
  '学业工作台/应用/scripts/check-lab-a11y.cjs',
  '学业工作台/应用/scripts/check-lab-data-bridge.cjs',
  '学业工作台/应用/scripts/check-lab-units.cjs',
  '学业工作台/应用/scripts/check-phy-ampere.cjs',
  '学业工作台/应用/scripts/check-phy-comm.cjs',
  '学业工作台/应用/scripts/check-phy-cyclo.cjs',
  '学业工作台/应用/scripts/check-phy-friction.cjs',
  '学业工作台/应用/scripts/check-phy-mass.cjs',
  '学业工作台/应用/scripts/check-phy-newton3.cjs',
  '学业工作台/应用/scripts/check-phy-osc.cjs',
  '学业工作台/应用/scripts/check-phy-resonance.cjs',
  '学业工作台/应用/scripts/check-phy-selector.cjs',
  '学业工作台/应用/scripts/check-phy-sensor.cjs',
  '学业工作台/应用/scripts/check-phy-spectrum.cjs'
];
for (const rel of pure) clean(rel, () => work(rel), 'worktree 即本线净改动');

const added = [
  '学业工作台/应用/zones/lab/phy-newton-tube.js',
  '学业工作台/应用/zones/lab/phy-newton-tube-view.js',
  '学业工作台/应用/zones/lab/phy-newton-tube.css',
  '学业工作台/应用/scripts/check-phy-newton-tube.cjs'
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
