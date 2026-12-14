import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const MAX_KB = 60;

const manifest = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
const items = manifest.items || [];

const svgFiles = fs.readdirSync(DIR).filter((f) => f.toLowerCase().endsWith('.svg')).sort();
const manifestFiles = items.map((it) => it.file).sort();

let fails = 0;
const failures = [];
function fail(msg) { fails++; failures.push(msg); }

const rows = [];

if (items.length !== svgFiles.length) {
  fail(`manifest 条数 ${items.length} 与 SVG 文件数 ${svgFiles.length} 不一致`);
}
const onlyOnDisk = svgFiles.filter((f) => !manifestFiles.includes(f));
const onlyInManifest = manifestFiles.filter((f) => !svgFiles.includes(f));
if (onlyOnDisk.length) fail(`磁盘多出未登记 SVG: ${onlyOnDisk.join(', ')}`);
if (onlyInManifest.length) fail(`manifest 登记了不存在的 SVG: ${onlyInManifest.join(', ')}`);

const byId = new Map(items.map((it) => [it.id, it]));

for (const file of svgFiles) {
  const full = path.join(DIR, file);
  const buf = fs.readFileSync(full);
  const text = buf.toString('utf8');
  const id = file.replace(/\.svg$/i, '');
  const item = byId.get(id);

  const kb = +(buf.length / 1024).toFixed(2);
  const titleMatch = text.match(/<title>([\s\S]*?)<\/title>/);
  const title = titleMatch ? titleMatch[1].trim() : '';
  const textCount = (text.match(/<text\b/g) || []).length;
  const hasTitle = Boolean(titleMatch);

  const NS = 'http://www.w3.org/2000/svg';
  if (!/<svg[^>]*viewBox="0 0 800 500"/.test(text)) fail(`${file}: viewBox 不是 0 0 800 500`);
  if (!text.includes(`xmlns="${NS}"`)) fail(`${file}: 根元素缺少 xmlns 命名空间`);
  if (!hasTitle) fail(`${file}: 缺少 <title>`);
  if (textCount < 2) fail(`${file}: <text> 仅 ${textCount} 条（要求 ≥2）`);
  const external = text.replace(`xmlns="${NS}"`, '');
  if (/https?:\/\//.test(external)) fail(`${file}: 含 http:// 或 https:// 外链`);
  if (/<image/.test(text)) fail(`${file}: 含 <image>`);
  if (/<script/.test(text)) fail(`${file}: 含 <script>`);
  if (/<foreignObject/.test(text)) fail(`${file}: 含 <foreignObject>`);
  if (/@import/.test(text)) fail(`${file}: 含 @import`);
  if (/\shref=/.test(text)) fail(`${file}: 含 href 引用`);
  if (buf.length > MAX_KB * 1024) fail(`${file}: 大小 ${kb}KB 超过 ${MAX_KB}KB`);
  if (item && title && item.title !== title) fail(`${file}: <title>「${title}」与 manifest.title「${item.title}」不一致`);
  if (!item) fail(`${file}: manifest 中无对应条目`);

  rows.push({ id, file, kb, textCount, hasTitle });
}

console.log('id'.padEnd(20), 'file'.padEnd(22), 'KB'.padStart(7), 'text'.padStart(5), 'title');
for (const row of rows) {
  console.log(
    row.id.padEnd(20),
    row.file.padEnd(22),
    String(row.kb).padStart(7),
    String(row.textCount).padStart(5),
    row.hasTitle ? 'Y' : 'N'
  );
}

console.log('');
console.log(`PASS ${svgFiles.length - fails}/${svgFiles.length}，FAIL ${fails}`);
if (failures.length) {
  console.log('FAIL 明细:');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log('全部通过：manifest 一一对应、viewBox/title/text/外链/体积断言均满足。');
