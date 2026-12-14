import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
const labsJs = path.join(ROOT, '..', '..', '..', '应用', 'data', 'labs.js');
const win = {};
globalThis.window = win;
eval(fs.readFileSync(labsJs, 'utf8'));
const data = win.WB_LABS.labs.filter(l => ['WL', 'HX'].includes(l.s));

let failures = 0;
const fail = (msg) => { failures++; console.log('FAIL ' + msg); };

// 1. 数量与清单对齐
if (manifest.kind !== 'labs') fail('manifest.kind 不是 labs');
if (manifest.items.length !== 31) fail(`manifest 条目数 ${manifest.items.length} ≠ 31`);
if (data.length !== 31) fail(`labs-data 条目数 ${data.length} ≠ 31`);

// 源数据 id → 文件名（重复的 HX-LAB-3.5 第二条用 b）
const expectedFile = {};
const seen = {};
for (const lab of data) {
  let fid = lab.id;
  if (seen[lab.id]) fid = `${lab.id}b`;
  seen[lab.id] = true;
  expectedFile[lab.id] = expectedFile[lab.id] || [];
  expectedFile[lab.id].push(fid);
}

const byFile = new Map(manifest.items.map(i => [i.file, i]));

for (const lab of data) {
  const fids = expectedFile[lab.id];
  for (const fid of fids) {
    const file = `${fid}.svg`;
    if (!byFile.has(file)) { fail(`缺文件 ${file}`); continue; }
    const p = path.join(ROOT, file);
    if (!fs.existsSync(p)) { fail(`磁盘缺 ${file}`); continue; }
    const svg = fs.readFileSync(p, 'utf8');
    const item = byFile.get(file);

    // 2. xmlns / viewBox
    if (!/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(svg)) fail(`${file} 缺 xmlns`);
    if (!/viewBox="0 0 800 500"/.test(svg)) fail(`${file} viewBox 不对`);

    // 3. 禁外链与禁标签
    for (const bad of ['<image', '<script', '<foreignObject', 'xlink:href', '@import']) {
      if (svg.includes(bad)) fail(`${file} 含禁用件 ${bad}`);
    }
    if (/\bhref\s*=/.test(svg)) fail(`${file} 含外链 href`);

    // 4. 中文 ≥2 处
    const zh = (svg.match(/[\u4e00-\u9fff]/g) || []).length;
    if (zh < 2) fail(`${file} 中文标注仅 ${zh} 处`);

    // 5. 器材条图标数 = gear 数
    const icons = (svg.match(/class="gear-icon"/g) || []).length;
    if (icons !== item.tags.length) fail(`${file} 器材图标 ${icons} ≠ gear ${item.tags.length}`);

    // 6. 每个器材中文名落图
    for (const tag of item.tags) {
      if (!svg.includes(tag)) fail(`${file} 器材名「${tag}」未出现`);
    }

    // 7. 灰色圆角块不得堆叠（连续 3 个以上 #cfdbe6 圆角 rect）
    const gray = (svg.match(/<rect[^>]*fill="#cfdbe6"[^>]*rx=/g) || []).length;
    if (gray >= 3) fail(`${file} 灰色圆角块堆叠 ${gray} 个`);

    // 8. 体积 ≤80 KB
    const bytes = Buffer.byteLength(svg, 'utf8');
    if (bytes > 80 * 1024) fail(`${file} 体积 ${bytes} > 80KB`);

    // 9. manifest 许可/署名不得空
    if (!item.license) fail(`${file} license 为空`);
    if (!item.attribution) fail(`${file} attribution 为空`);
  }
}

// 10. 磁盘上不得有清单外 SVG
const disks = fs.readdirSync(ROOT).filter(f => f.endsWith('.svg'));
for (const d of disks) {
  if (!byFile.has(d)) fail(`清单外 SVG ${d}`);
}

console.log(`\n检查条目: ${manifest.items.length}`);
console.log(`FAIL 数: ${failures}`);
if (failures) process.exit(1);
console.log('SELFCHECK PASS');
