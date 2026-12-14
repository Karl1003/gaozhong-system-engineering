import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const IDS = Array.from({ length: 12 }, (_, i) => `SW-${String(i + 1).padStart(2, '0')}`);
const ALLOWED_LICENSE = new Set(['MIT', 'ISC', 'CC0', 'PD', 'CC-BY-4.0', '自生成(无第三方素材)']);
const FORBIDDEN = ['<image', '<script', '<foreignObject', '@import', 'xlink:href', 'href="http', "href='http"];

let fail = 0;
const ok = (cond, msg) => { if (cond) console.log(`PASS  ${msg}`); else { fail++; console.log(`FAIL  ${msg}`); } };

const files = {};
for (const id of IDS) {
  const p = path.join(ROOT, `${id}.svg`);
  ok(fs.existsSync(p), `${id}.svg 存在`);
  if (fs.existsSync(p)) files[id] = fs.readFileSync(p, 'utf8');
}

for (const [id, svg] of Object.entries(files)) {
  ok(/<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(svg), `${id} 含 xmlns`);
  ok(/viewBox="0 0 800 500"/.test(svg), `${id} viewBox 800×500`);
  ok(/<title>/.test(svg) && /<desc>/.test(svg), `${id} 含 title/desc`);
  for (const f of FORBIDDEN) ok(!svg.includes(f), `${id} 无禁标签/外链（${f}）`);
  const cjk = (svg.match(/<text[^>]*>([^<]*[一-鿿][^<]*)<\/text>/g) || []).length;
  ok(cjk >= 2, `${id} 中文标注 ${cjk} 处（≥2）`);
  ok(Buffer.byteLength(svg, 'utf8') <= 80 * 1024, `${id} 体积 ≤80KB（${Buffer.byteLength(svg, 'utf8')} B）`);
}

for (const [id, svg] of Object.entries(files)) {
  let inBounds = true;
  let detail = '';
  for (const tag of svg.matchAll(/<(circle|rect|ellipse|line|polygon|text)\b[^>]*>/g)) {
    const el = tag[0];
    const num = (name) => {
      const mm = el.match(new RegExp(`${name}="(-?\\d+(?:\\.\\d+)?)"`));
      return mm ? +mm[1] : null;
    };
    let l = 0, r = 800, t = 0, b = 500;
    if (tag[1] === 'circle') {
      const cx = num('cx'), cy = num('cy'), rr = num('r');
      l = cx - rr; r = cx + rr; t = cy - rr; b = cy + rr;
    } else if (tag[1] === 'rect') {
      const x = num('x'), y = num('y'), w = num('width'), h = num('height');
      l = x; r = x + w; t = y; b = y + h;
    } else if (tag[1] === 'ellipse') {
      const cx = num('cx'), cy = num('cy'), rx = num('rx'), ry = num('ry');
      l = cx - rx; r = cx + rx; t = cy - ry; b = cy + ry;
    } else if (tag[1] === 'line') {
      const x1 = num('x1'), y1 = num('y1'), x2 = num('x2'), y2 = num('y2');
      l = Math.min(x1, x2); r = Math.max(x1, x2); t = Math.min(y1, y2); b = Math.max(y1, y2);
    } else if (tag[1] === 'text') {
      const x = num('x'), y = num('y');
      l = x; r = x; t = y; b = y;
    }
    if (l < 0 || r > 800 || t < 0 || b > 500) { inBounds = false; detail = `${tag[1]} l=${l} r=${r} t=${t} b=${b}`; }
  }
  ok(inBounds, `${id} 图元坐标在 viewBox 内${detail ? `（${detail}）` : ''}`);
}

const manifestPath = path.join(ROOT, 'manifest.json');
ok(fs.existsSync(manifestPath), 'manifest.json 存在');
if (fs.existsSync(manifestPath)) {
  const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  ok(m.kind === 'bio', 'manifest kind=bio');
  ok(m.items.length === 12, `manifest 12 条（实际 ${m.items.length}）`);
  for (const item of m.items) {
    ok(!!item.license && ALLOWED_LICENSE.has(item.license), `${item.id} license 合法（${item.license}）`);
    ok(!!item.attribution && item.attribution.trim().length > 0, `${item.id} attribution 非空`);
    ok(!!item.source_url && item.source_url.trim().length > 0, `${item.id} source_url 非空`);
    ok(fs.existsSync(path.join(ROOT, item.file)), `${item.id} 对应文件 ${item.file} 存在`);
  }
}

console.log(fail === 0 ? '\nSELFCHECK PASS 0 FAIL' : `\nSELFCHECK FAIL ${fail}`);
process.exit(fail === 0 ? 0 : 1);
