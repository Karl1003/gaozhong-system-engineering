/* selfcheck.mjs — 配图 v2 全批自检（无依赖）
   断言：
   1. 每批 manifest 的每张 svg 存在；
   2. 根元素带 xmlns 与 viewBox="0 0 800 500"，根元素不写 width/height；
   3. 不含 <image>/<script>/<foreignObject>/@import，不含外链 href；
   4. 每张 ≥2 处中文，含 <title> 与 <desc>；
   5. 单张 ≤80KB；
   6. manifest 的 license/attribution/source 非空，license 在允许清单内；
   7. 没有灰色圆角块占位（灰底 + 大圆角 + 大面积，且无文字）；
   8. 视觉稿与产品并库一致：应用/data/figures.js 覆盖全部条目，且文件已复制到 assets/figures。
   用法：node selfcheck.mjs            （本目录）
        node selfcheck.mjs --no-product（只查收件箱，不查并库） */
import fs from 'node:fs';
import path from 'node:path';

const HERE = import.meta.dirname;
const PRODUCT = path.resolve(HERE, '..', '..');
const APP = path.join(PRODUCT, '应用');
const NO_PRODUCT = process.argv.includes('--no-product');
const BATCHES = ['math', 'chem', 'labs', 'bio'];
const ALLOW = /^(ISC|MIT|Apache-2\.0|BSD(-3-Clause)?|CC0(-1\.0)?|PD|Public Domain|CC BY 4\.0|自生成)/i;
const GRAY = ['#808080', '#999999', '#aaaaaa', '#bbbbbb', '#cccccc', '#dddddd', '#eeeeee', '#e5e5e5', '#f0f0f0'];

const fails = [];
const perBatch = {};
for (const b of BATCHES) {
  const dir = path.join(HERE, b);
  if (!fs.existsSync(dir)) { fails.push(`${b}：目录不存在`); continue; }
  const manPath = path.join(dir, 'manifest.json');
  if (!fs.existsSync(manPath)) { fails.push(`${b}：缺 manifest.json`); continue; }
  const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
  const items = man.items || [];
  if (!items.length) { fails.push(`${b}：manifest 0 条`); continue; }
  perBatch[b] = items.length;
  for (const it of items) {
    const id = it.id || '?';
    for (const f of ['file', 'title', 'subject', 'license', 'attribution', 'source']) {
      if (!it[f] || !String(it[f]).trim()) fails.push(`${id} 缺字段 ${f}`);
    }
    if (it.license && !ALLOW.test(String(it.license))) fails.push(`${id} 许可不在允许清单：${it.license}`);
    const file = path.join(dir, it.file || '');
    if (!it.file || !fs.existsSync(file)) { fails.push(`${id} 文件不存在：${it.file}`); continue; }
    const svg = fs.readFileSync(file, 'utf8');
    if (Buffer.byteLength(svg) > 80 * 1024) fails.push(`${id} 超过 80KB`);
    const root = (svg.match(/<svg[^>]*>/) || [''])[0];
    if (!/xmlns=/.test(root)) fails.push(`${id} 根元素缺 xmlns`);
    if (!/viewBox="0 0 800 500"/.test(root)) fails.push(`${id} viewBox 不是 0 0 800 500`);
    if (/\swidth=|\sheight=/.test(root)) fails.push(`${id} 根元素写了 width/height`);
    if (/<image\b|<script\b|<foreignObject\b|@import/.test(svg)) fails.push(`${id} 含禁用标签`);
    if (/href="(?!#)/.test(svg)) fails.push(`${id} 含外链 href`);
    if (!/<title[\s>]/.test(svg) || !/<desc[\s>]/.test(svg)) fails.push(`${id} 缺 title/desc`);
    const cn = (svg.match(/[\u4e00-\u9fa5]/g) || []).length;
    if (cn < 2) fails.push(`${id} 中文标注 ${cn} 处，应 ≥2`);
    const blocks = [...svg.matchAll(/<rect[^>]*>/g)].map((m) => m[0]);
    for (const r of blocks) {
      const fill = (r.match(/fill="([^"]+)"/) || [])[1] || '';
      const rx = parseFloat((r.match(/rx="([\d.]+)"/) || [])[1] || '0');
      const w = parseFloat((r.match(/width="([\d.]+)"/) || [])[1] || '0');
      const h = parseFloat((r.match(/height="([\d.]+)"/) || [])[1] || '0');
      if (GRAY.includes(fill.toLowerCase()) && rx >= 8 && w >= 200 && h >= 80) fails.push(`${id} 疑似灰块占位：${fill} ${w}×${h} rx${rx}`);
    }
  }
}

if (!NO_PRODUCT) {
  const figsJs = path.join(APP, 'data', 'figures.js');
  if (!fs.existsSync(figsJs)) fails.push('产品缺 data/figures.js（先跑 scripts/build-figures.mjs）');
  else {
    const map = JSON.parse(fs.readFileSync(figsJs, 'utf8').replace(/^[\s\S]*?window\.WB_FIGURES = /, '').replace(/;\s*$/, ''));
    for (const b of Object.keys(perBatch)) {
      const man = JSON.parse(fs.readFileSync(path.join(HERE, b, 'manifest.json'), 'utf8'));
      for (const it of man.items) {
        if (!map[it.id]) { fails.push(`${it.id} 未进产品清单 data/figures.js`); continue; }
        if (!fs.existsSync(path.join(APP, 'assets', 'figures', map[it.id].file))) fails.push(`${it.id} 未复制到 assets/figures/${map[it.id].file}`);
      }
    }
    const total = Object.keys(map).length;
    console.log(`产品清单 ${total} 张；分布 ${Object.values(map).reduce((a, x) => ((a[x.subject] = (a[x.subject] || 0) + 1), a), {}) && JSON.stringify(Object.values(map).reduce((a, x) => ((a[x.subject] = (a[x.subject] || 0) + 1), a), {}))}`);
  }
}

const sum = Object.entries(perBatch).map(([k, v]) => `${k} ${v}`).join(' / ');
console.log(`批次：${sum || '无'}`);
if (fails.length) {
  console.log(`selfcheck：FAIL ${fails.length}`);
  fails.slice(0, 40).forEach((f) => console.log(' - ' + f));
  if (fails.length > 40) console.log(` - …余 ${fails.length - 40} 条`);
  process.exit(1);
}
console.log('selfcheck：PASS');