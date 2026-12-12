#!/usr/bin/env node
/**
 * check-contrast.js · P0-2 静态 token 对比度门禁（无依赖）
 *
 * 口径：
 * - 有效 token = theme.css 的日/夜默认令牌 + bases.css 的 base/theme 令牌。
 * - --tx2 / --tx3 对 --bg 与 --panel 均需 >= 4.5:1（正文与弱文字）。
 * - --acc 对 --bg 与 --panel 均需 >= 3.0:1（非文本强调）。
 * - 每个 base × theme 输出一行，显示该组 6 项检查中最接近阈值的一项；内部仍全检。
 * - 任一不达标、token 缺失或组合数不足 20，退出码为 1。
 *
 * 用法：node scripts/check-contrast.js [--all]
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const APP = path.resolve(__dirname, '..');
const BASES_CSS = path.join(APP, 'styles', 'bases.css');
const THEME_CSS = path.join(APP, 'config', 'theme.css');

const BASE_ORDER = [
  'paper', 'claude', 'deepseek', 'gpt', 'gemini',
  'coldlight', 'soviet', 'glass', 'ledger', 'kraft',
];
const THEME_ORDER = ['day', 'night'];
const CHECKS = [
  { fg: '--tx2', bg: '--bg', min: 4.5 },
  { fg: '--tx2', bg: '--panel', min: 4.5 },
  { fg: '--tx3', bg: '--bg', min: 4.5 },
  { fg: '--tx3', bg: '--panel', min: 4.5 },
  { fg: '--acc', bg: '--bg', min: 3.0 },
  { fg: '--acc', bg: '--panel', min: 3.0 },
];

function read(file) {
  return fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
}

function declarations(block) {
  const out = {};
  const re = /(--[A-Za-z0-9-]+)\s*:\s*([^;]+);/g;
  let m;
  while ((m = re.exec(block)) !== null) out[m[1]] = m[2].trim();
  return out;
}

function firstBlock(css, re, label) {
  re.lastIndex = 0;
  const m = re.exec(css);
  if (!m) throw new Error(`缺少样式块：${label}`);
  return declarations(m[1]);
}

function parseBaseBlocks(css) {
  const out = {};
  const re = /\[data-base="([^"]+)"\]\[data-theme="(day|night)"\]\s*\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(css)) !== null) {
    out[`${m[1]}|${m[2]}`] = declarations(m[3]);
  }
  return out;
}

function parseHex(value) {
  const s = String(value || '').trim();
  const re = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
  const m = re.exec(s);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split('').map(c => c + c).join('') : m[1];
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}

function relativeLuminance(rgb) {
  const a = rgb.map(v => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

function contrastRatio(fg, bg) {
  const f = parseHex(fg);
  const b = parseHex(bg);
  if (!f || !b) return null;
  const l1 = relativeLuminance(f);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const baseCss = read(BASES_CSS);
const themeCss = read(THEME_CSS);
const baseBlocks = parseBaseBlocks(baseCss);
const themeRoot = firstBlock(themeCss, /:root\s*\{([\s\S]*?)\}/, ':root');
const themeTokens = {
  day: { ...themeRoot, ...firstBlock(themeCss, /body\[data-theme="light"\]\s*\{([\s\S]*?)\}/, 'body[data-theme="light"]') },
  night: { ...themeRoot, ...firstBlock(themeCss, /body\[data-theme="dark"\]\s*\{([\s\S]*?)\}/, 'body[data-theme="dark"]') },
};

const rows = [];
const detail = [];
const problems = [];

for (const base of BASE_ORDER) {
  for (const theme of THEME_ORDER) {
    const block = baseBlocks[`${base}|${theme}`];
    if (!block) {
      problems.push(`缺少 base 块：${base}/${theme}`);
      continue;
    }
    const tokens = { ...themeTokens[theme], ...block };
    const checked = CHECKS.map(check => {
      const fg = tokens[check.fg];
      const bg = tokens[check.bg];
      const ratio = contrastRatio(fg, bg);
      const ok = ratio !== null && ratio + 1e-9 >= check.min;
      const item = { base, theme, fgToken: check.fg, fg, bgToken: check.bg, bg, ratio, min: check.min, ok };
      detail.push(item);
      if (!ok) problems.push(`${base}/${theme} ${check.fg}=${fg} on ${check.bg}=${bg}: ${ratio === null ? 'invalid color' : ratio.toFixed(2)} < ${check.min}`);
      return item;
    });
    const worst = checked.reduce((a, b) => {
      const ra = a.ratio === null ? -1 : a.ratio / a.min;
      const rb = b.ratio === null ? -1 : b.ratio / b.min;
      return rb < ra ? b : a;
    }, checked[0]);
    rows.push({
      base,
      theme,
      fg: `${worst.fgToken} ${worst.fg || '—'}`,
      bg: `${worst.bgToken} ${worst.bg || '—'}`,
      ratio: worst.ratio === null ? '—' : worst.ratio.toFixed(2),
      target: worst.min.toFixed(1),
      result: checked.every(x => x.ok) ? 'PASS' : 'FAIL',
    });
  }
}

const pad = (s, n) => String(s).padEnd(n);
console.log(pad('base', 11) + pad('theme', 7) + pad('fg', 24) + pad('bg', 22) + pad('ratio', 8) + pad('need', 7) + 'result');
for (const r of rows) {
  console.log(pad(r.base, 11) + pad(r.theme, 7) + pad(r.fg, 24) + pad(r.bg, 22) + pad(r.ratio, 8) + pad(r.target, 7) + r.result);
}

const pass = rows.filter(r => r.result === 'PASS').length;
if (process.argv.includes('--all')) {
  console.log('\n详细检查：');
  for (const d of detail) {
    console.log(`${d.base}/${d.theme} ${d.fgToken}=${d.fg} on ${d.bgToken}=${d.bg} ratio=${d.ratio === null ? '—' : d.ratio.toFixed(3)} need=${d.min.toFixed(1)} ${d.ok ? 'PASS' : 'FAIL'}`);
  }
}

if (rows.length !== 20) {
  console.log(`\n结果：组合数=${rows.length}，应为 20`);
  process.exit(1);
}
console.log(`\n结果：${pass}/20 PASS`);
if (problems.length) {
  for (const p of problems) console.log(`FAIL ${p}`);
  process.exit(1);
}
console.log('check-contrast：20/20 PASS');
