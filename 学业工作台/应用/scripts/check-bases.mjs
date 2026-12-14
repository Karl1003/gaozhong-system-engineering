/* check-bases.mjs — 六基底语义机检
   判据：config/bases.js 六条；每条有 id/name/semantic/doctrine/spec 与恰好 3 条禁令；
   冷光核禁令覆盖「赛博朋克 / 紫粉 / 发光」；玻璃已改名「自然」；
   doctrine 与 spec 零否定词；五条差异字段齐全；冷光核样式块不含紫粉渐变。 */
import fs from 'node:fs';
import path from 'node:path';

const APP = process.cwd();
const read = (p) => fs.readFileSync(path.join(APP, p), 'utf8');
const basesSrc = read('config/bases.js');
const css = read('styles/bases.css');

const fails = [];
const NEG = ['不', '禁', '勿'];
const DIFF_FIELDS = ['font', 'radius', 'borderW', 'shadow', 'motif'];

const parsed = (basesSrc.match(/id:\s*'([a-z]+)'/g) || []).map((m) => m.replace(/id:\s*'|'/g, ''));
const names = (basesSrc.match(/name:\s*'([^']+)'/g) || []).map((m) => m.replace(/name:\s*'|'/g, ''));
const bans = [...basesSrc.matchAll(/bans:\s*\[([^\]]*)\]/g)].map((m) => (m[1].match(/'[^']+'/g) || []).length);

if (parsed.length !== 6) fails.push(`基底条数 ${parsed.length}，应为 6`);
if (names.length !== 6) fails.push(`name 字段 ${names.length}，应为 6`);
if ((basesSrc.match(/semantic:/g) || []).length !== 6) fails.push('semantic 缺项');
if ((basesSrc.match(/doctrine:/g) || []).length !== 6) fails.push('doctrine 缺项');
for (let i = 0; i < bans.length; i++) if (bans[i] !== 3) fails.push(`第 ${i + 1} 条基底禁令 ${bans[i]} 条，应为 3`);

const blocks = [...basesSrc.matchAll(/\{\s*id:\s*'([a-z]+)'([\s\S]*?)\}/g)].map((m) => ({ id: m[1], body: m[2] }));
for (const { id, body } of blocks) {
  const doc = (body.match(/doctrine:\s*'([^']*)'/) || [])[1] || '';
  const specBlock = (body.match(/spec:\s*\[([^\]]*)\]/) || [])[1] || '';
  const specItems = (specBlock.match(/'[^']*'/g) || []).map((s) => s.slice(1, -1));
  if (specItems.length < 3 || specItems.length > 5) fails.push(`${id} spec ${specItems.length} 条，应为 3–5`);
  for (const f of DIFF_FIELDS) if (!body.includes(`${f}:`)) fails.push(`${id} 缺差异字段 ${f}`);
  const text = `${doc} ${specItems.join(' ')}`;
  for (const n of NEG) {
    const c = text.split(n).length - 1;
    if (c) fails.push(`${id} 的 doctrine/spec 含否定词「${n}」${c} 处`);
  }
}

const cold = (basesSrc.match(/id:\s*'coldlight'[\s\S]*?\},/) || [''])[0];
['赛博朋克', '紫粉', '发光'].forEach((kw) => { if (!cold.includes(kw)) fails.push(`冷光核禁令缺「${kw}」`); });
if (!names.includes('自然')) fails.push('玻璃未改名「自然」');
if (names.includes('玻璃')) fails.push('仍在用旧名「玻璃」');

/* 冷光核样式块：不许紫粉渐变（品红/紫罗兰花色或带 purple/pink 关键词的渐变） */
const coldCss = (css.match(/\[data-base="coldlight"\][\s\S]*?(?=\[data-base="(?!coldlight)|$)/) || [''])[0];
const hexes = coldCss.match(/#[0-9a-fA-F]{6}/g) || [];
const magenta = hexes.filter((h) => {
  const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
  return r > 120 && b > 120 && g < r - 40 && g < b - 40;
});
if (magenta.length) fails.push(`冷光核样式含紫粉系颜色 ${magenta.length} 处：${magenta.slice(0, 3).join(' ')}`);
const purpleGrad = (coldCss.match(/gradient[^;]*?(purple|pink|#(?:[89a-f][0-9a-f]{2})[0-9a-f]{2}(?:[89a-f][0-9a-f]{2}))/gi) || []).length;
if (purpleGrad) fails.push(`冷光核样式含紫粉渐变 ${purpleGrad} 处`);

console.log(`基底：${parsed.length} 条（${names.join(' / ')}）；禁令各 3 条 ${bans.filter((n) => n === 3).length}/6；冷光核紫粉 ${magenta.length} 处；改名「自然」${names.includes('自然') ? 'OK' : 'FAIL'}`);
if (fails.length) {
  console.log(`check-bases：FAIL ${fails.length}\n - ${fails.join('\n - ')}`);
  process.exit(1);
}
console.log('check-bases：PASS');
