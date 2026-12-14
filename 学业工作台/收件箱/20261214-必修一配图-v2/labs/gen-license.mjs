import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
const labsJs = path.join(ROOT, '..', '..', '..', '应用', 'data', 'labs.js');
const win = {};
globalThis.window = win;
eval(fs.readFileSync(labsJs, 'utf8'));
const labs = win.WB_LABS.labs.filter(l => ['WL', 'HX'].includes(l.s));
const { lucide, registry, commonsRegister = [] } = JSON.parse(fs.readFileSync(path.join(ROOT, 'registry.json'), 'utf8'));

const commonsEntries = Object.values(registry).filter(e => e.source === 'commons');

// ---- icons/来源.md ----
const lucideRows = Object.entries(lucide).map(([name, url]) =>
  `| ${name}.svg | ${url} | ISC | Lucide contributors, ISC |`
);
const commonsRows = commonsEntries.map(e =>
  `| commons/${e.commons}.svg | ${e.url} | ${e.license} | ${e.attribution} |`
);
const registerRows = commonsRegister.map(e =>
  `| commons/${e.slug}.svg（不落图） | ${e.url} | ${e.license} | ${e.attribution} |`
);
const iconsMd = `# 图标来源登记（labs/icons）

> 仅内联原始 SVG 的图元数据，不引 image 标签、不留外链 href。Commons 只收 PD / CC0 / CC BY；CC BY-SA、CC BY-NC 一律未取。

## Lucide static（ISC）

| 文件名 | URL | 许可 | 署名要求 |
| --- | --- | --- | --- |
${lucideRows.join('\n')}

## Wikimedia Commons（落图）

| 文件名 | URL | 许可 | 署名要求 |
| --- | --- | --- | --- |
${commonsRows.join('\n')}

## Wikimedia Commons（登记不落图）

| 文件名 | URL | 许可 | 署名要求 |
| --- | --- | --- | --- |
${registerRows.join('\n')}
`;
fs.writeFileSync(path.join(ROOT, 'icons', '来源.md'), iconsMd);

// ---- 槽位统计 ----
let lucideSlots = 0, commonsSlots = 0, builtinSlots = 0;
const builtinShapes = new Set();
for (const lab of labs) {
  for (const g of lab.gear) {
    const e = registry[g];
    if (!e) throw new Error(`未登记器材 ${lab.id}:${g}`);
    if (e.source === 'lucide') lucideSlots++;
    else if (e.source === 'commons') commonsSlots++;
    else { builtinSlots++; builtinShapes.add(g); }
  }
}

const rows = manifest.items.map((it) => {
  const url = (it.source_url || '—（自生成，无第三方素材）').replace(/\|/g, '\\|');
  return `| ${it.id} | ${url} | ${it.license} | ${it.attribution} | ${it.note} |`;
});

const registerRowsMd = commonsRegister.map(e =>
  `| ${e.label} | commons/${e.slug}.svg | ${e.url} | ${e.license} | ${e.attribution} | ${e.note} |`
);

const md = `# 实验装置图许可台账（labs）

> 生成日期：2026-12-14。图标源：Lucide static（ISC）+ Wikimedia Commons（PD / CC BY 4.0）+ 自绘近似件。
> Commons 未取任何 CC BY-SA / CC BY-NC 素材；无开放矢量件的器材保留自绘近似件，备注列说明。

| id | 来源 URL | 许可 | 署名要求 | 备注 |
| --- | --- | --- | --- | --- |
${rows.join('\n')}

## Commons 登记不落图

| 器材 | 文件 | URL | 许可 | 署名要求 | 备注 |
| --- | --- | --- | --- | --- | --- |
${registerRowsMd.join('\n')}

## 统计

- Lucide 图标（去重）：${Object.keys(lucide).length} 个，器材槽位 ${lucideSlots} 个
- Wikimedia Commons 落图：${commonsEntries.length} 个，器材槽位 ${commonsSlots} 个
- 近似件：器材槽位 ${builtinSlots} 个，涉及自绘造型 ${builtinShapes.size} 种
`;
fs.writeFileSync(path.join(ROOT, '许可-labs.md'), md);

let totalBytes = 0;
for (const it of manifest.items) {
  totalBytes += Buffer.byteLength(fs.readFileSync(path.join(ROOT, it.file), 'utf8'));
}
console.log(JSON.stringify({
  items: manifest.items.length,
  lucideIcons: Object.keys(lucide).length,
  commonsIcons: commonsEntries.length,
  commonsSlots,
  builtinSlots,
  builtinShapes: builtinShapes.size,
  lucideSlots,
  totalBytes,
}, null, 1));
