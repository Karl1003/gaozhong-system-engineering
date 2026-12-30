/* check-bases.mjs — 六基底语义机检
   判据：config/bases.js 六条；每条有 id/name/semantic/doctrine/spec/recipe 与五项差异字段；
   recipe ≥2 条、share 为整数且合计 100、style/role 非空；冷光配方含四条血脉；
   doctrine/spec/recipe 零否定词；冷光样式块不含紫粉渐变。 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const APP = process.cwd();
const read = (p) => fs.readFileSync(path.join(APP, p), 'utf8');
const basesSrc = read('config/bases.js');
const css = read('styles/bases.css');

const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(basesSrc, sandbox);
const bases = sandbox.window.WB_BASES || [];

const fails = [];
const NEG = ['不', '禁', '勿'];
const DIFF_FIELDS = ['font', 'radius', 'borderW', 'shadow', 'motif'];
const COLD_STYLES = ['极光', '战术 HUD', '工程蓝图', '维度层叠'];

if (bases.length !== 6) fails.push(`基底条数 ${bases.length}，应为 6`);

const names = bases.map((b) => b.name);

for (const b of bases) {
  const id = b.id || '?';
  for (const f of ['id', 'name', 'semantic', 'doctrine', 'spec']) {
    if (b[f] === undefined || b[f] === '') fails.push(`${id} 缺字段 ${f}`);
  }
  for (const f of DIFF_FIELDS) if (b[f] === undefined || b[f] === '') fails.push(`${id} 缺差异字段 ${f}`);

  const spec = Array.isArray(b.spec) ? b.spec : [];
  if (spec.length < 3 || spec.length > 5) fails.push(`${id} spec ${spec.length} 条，应为 3–5`);

  const recipe = Array.isArray(b.recipe) ? b.recipe : [];
  if (recipe.length < 2) fails.push(`${id} recipe ${recipe.length} 条，应 ≥2`);
  let shareSum = 0;
  for (const r of recipe) {
    if (!r.style || !String(r.style).trim()) fails.push(`${id} recipe 有空 style`);
    if (!r.role || !String(r.role).trim()) fails.push(`${id} recipe 有空 role`);
    if (!Number.isInteger(r.share)) fails.push(`${id} recipe「${r.style}」share 非整数：${r.share}`);
    else shareSum += r.share;
  }
  if (recipe.length && shareSum !== 100) fails.push(`${id} recipe share 合计 ${shareSum}，应为 100`);

  const text = [b.doctrine || '', ...spec, ...recipe.flatMap((r) => [r.style || '', r.role || ''])].join(' ');
  for (const n of NEG) {
    const c = text.split(n).length - 1;
    if (c) fails.push(`${id} 的 doctrine/spec/recipe 含否定词「${n}」${c} 处`);
  }
}

const cold = bases.find((b) => b.id === 'coldlight');
if (cold) {
  const styles = (cold.recipe || []).map((r) => r.style);
  for (const s of COLD_STYLES) if (!styles.includes(s)) fails.push(`冷光配方缺「${s}」`);
}
if (!names.includes('自然')) fails.push('玻璃未改名「自然」');
if (names.includes('玻璃')) fails.push('仍在用旧名「玻璃」');

/* 用户 2026-12-26 保留基线：轨道控制（科幻未来感）与苏维埃波（宏大英雄感）是两套核心基底，可完善、不可删换。 */
for (const [id, wantName] of [['coldlight', '轨道控制'], ['soviet', '苏维埃波']]) {
  const b = bases.find((x) => x.id === id);
  if (!b) fails.push(`缺少保留核心基底 ${id}`);
  else {
    if (b.name !== wantName) fails.push(`核心基底 ${id} 名称「${b.name}」应为「${wantName}」`);
    if (b.tier !== 'core') fails.push(`核心基底 ${id} 的 tier 为「${b.tier}」，应保留 core`);
  }
}

/* 冷光样式块：不许紫粉渐变（品红/紫罗兰花色或带 purple/pink 关键词的渐变） */
const coldCss = (css.match(/\[data-base="coldlight"\][\s\S]*?(?=\[data-base="(?!coldlight)|$)/) || [''])[0];
const hexes = coldCss.match(/#[0-9a-fA-F]{6}/g) || [];
const magenta = hexes.filter((h) => {
  const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
  return r > 120 && b > 120 && g < r - 40 && g < b - 40;
});
if (magenta.length) fails.push(`冷光样式含紫粉系颜色 ${magenta.length} 处：${magenta.slice(0, 3).join(' ')}`);
const purpleGrad = (coldCss.match(/gradient[^;]*?(purple|pink|#(?:[89a-f][0-9a-f]{2})[0-9a-f]{2}(?:[89a-f][0-9a-f]{2}))/gi) || []).length;
if (purpleGrad) fails.push(`冷光样式含紫粉渐变 ${purpleGrad} 处`);

const recipeCount = bases.reduce((n, b) => n + (Array.isArray(b.recipe) ? b.recipe.length : 0), 0);

/* 令牌优先级（docs\风格契约.md 八）：--r/--bw/--font-body 只在基底块里定义；
   模块与页面 css 里出现这些变量的定义就是越权，把基底默认值顶掉。 */
const TOKEN_OWNERS = new Set(['bases.css', 'archive.css']);
const tokenFiles = fs.readdirSync(path.join(APP, 'styles')).filter((f) => f.endsWith('.css') && !TOKEN_OWNERS.has(f));
for (const f of tokenFiles) {
  const lines = fs.readFileSync(path.join(APP, 'styles', f), 'utf8').split('\n');
  const bad = new Set();
  for (const line of lines) {
    const hits = line.match(/(?:^|[;{\s])(--r|--bw|--font-body)\s*:/g) || [];
    if (!hits.length) continue;
    /* 骨架层（[data-skel]）管结构，允许它定描边宽度；其余越权 */
    if (/\[data-skel=/.test(line) && hits.every((h) => /--bw/.test(h))) continue;
    hits.forEach((h) => bad.add(h.trim().replace(/:$/, '')));
  }
  if (bad.size) fails.push(`styles/${f} 里定义了基底令牌 ${[...bad].join(' ')}，越权（令牌只在 [data-base] 块）`);
}

console.log(`基底：${bases.length} 条（${names.join(' / ')}）；配方条目 ${recipeCount} 条；冷光紫粉 ${magenta.length} 处；改名「自然」${names.includes('自然') ? 'OK' : 'FAIL'}；令牌越权扫描 ${tokenFiles.length} 份 css`);
if (fails.length) {
  console.log(`check-bases：FAIL ${fails.length}\n - ${fails.join('\n - ')}`);
  process.exit(1);
}
console.log('check-bases：PASS');
