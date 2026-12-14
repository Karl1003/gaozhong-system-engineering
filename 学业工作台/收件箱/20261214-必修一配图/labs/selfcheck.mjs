/* selfcheck.mjs — 实验卡配图自检（零依赖）。只读本目录，断言规格并打印表格与 PASS/FAIL。 */
import fs from 'node:fs';
import path from 'node:path';

const dir = decodeURIComponent(path.dirname(new URL(import.meta.url).pathname).replace(/^\//, ''));
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const items = manifest.items;
const svgs = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));

const issues = [];
if (items.length !== svgs.length) issues.push(`manifest 条数 ${items.length} ≠ svg 文件数 ${svgs.length}`);
const manifestFiles = new Set(items.map(i => i.file));
const svgSet = new Set(svgs);
for (const f of manifestFiles) if (!svgSet.has(f)) issues.push(`manifest 列出但缺 svg：${f}`);
for (const f of svgSet) if (!manifestFiles.has(f)) issues.push(`目录多出 svg：${f}`);

let fail = 0;
const rows = [];
for (const it of items) {
  const fp = path.join(dir, it.file);
  const raw = fs.readFileSync(fp, 'utf8');
  const size = fs.statSync(fp).size;
  const sizeKB = size / 1024;
  const hasTitle = /<title>[^<]/.test(raw);
  const textCount = (raw.match(/<text/g) || []).length;
  const checks = {
    viewBox: /<svg viewBox="0 0 800 500"/.test(raw),
    xmlns: /<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(raw),
    title: hasTitle,
    text2: textCount >= 2,
    noHttp: !/https?:\/\//.test(raw.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '')),
    noImage: !/<image/i.test(raw),
    noScript: !/<script/i.test(raw),
    glyph: !/[₀-₉⁰-⁹⁺⁻①-⑩]/.test(raw),
    size: size <= 60 * 1024
  };
  // 图例器材名必须在图上出现（shows 中前 N 项为器材中文名）
  const gearLabels = it.shows.slice(0, it.shows.length - 1);
  const gearShown = gearLabels.every(g => raw.includes(g));
  checks.gear = gearShown;
  const ok = Object.values(checks).every(Boolean);
  if (!ok) fail++;
  rows.push({ id: it.id, file: it.file, kb: sizeKB, text: textCount, title: hasTitle, ok, checks });
}

const bad = rows.filter(r => !r.ok);
console.log('id'.padEnd(16), 'file'.padEnd(22), 'KB'.padStart(6), 'text'.padStart(5), 'title', '  result');
for (const r of rows) {
  console.log(
    r.id.padEnd(16), r.file.padEnd(22), r.kb.toFixed(1).padStart(6),
    String(r.text).padStart(5), r.title ? 'Y' : 'N', '  ', r.ok ? 'PASS' : 'FAIL'
  );
  if (!r.ok) console.log('   未过项：', Object.entries(r.checks).filter(([, v]) => !v).map(([k]) => k).join(', '));
}
for (const is of issues) console.log('FAIL:', is);

const total = rows.length;
const pass = rows.filter(r => r.ok).length;
console.log(`\n合计 ${total}/${total} PASS，${bad.length} FAIL；manifest=${items.length} svg=${svgs.length}`);
if (issues.length || fail) {
  console.log(`结果：FAIL（${fail} 行未过，${issues.length} 条清单问题）`);
  process.exit(1);
}
console.log('结果：PASS');
