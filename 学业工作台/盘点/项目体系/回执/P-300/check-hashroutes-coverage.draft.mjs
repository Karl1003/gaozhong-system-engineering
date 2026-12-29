#!/usr/bin/env node
// P-300 草案：统计「实验卡 / 模式 → hashRoutes 登记覆盖率」，产出候选补丁数据。
// 只读 应用/zones/lab/experiments-data.js 与 plugin.json；输出 JSON 到 stdout。
// 用法：node check-hashroutes-coverage.draft.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const lab = path.resolve(here, '../../../../应用/zones/lab');
const src = fs.readFileSync(path.join(lab, 'experiments-data.js'), 'utf8');

function grab(name) {
  const key = 'window.' + name + '=';
  const i = src.indexOf(key);
  const s = src.slice(i + key.length);
  let d = 0, st = -1, inStr = false, esc = false;
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') { inStr = true; continue; }
    if (c === '{') { if (st < 0) st = k; d++; }
    else if (c === '}') { d--; if (d === 0) return JSON.parse(s.slice(st, k + 1)); }
  }
  throw new Error('未解析到 ' + name);
}
const cat = grab('LAB_CATALOG');
const pj = JSON.parse(fs.readFileSync(path.join(lab, 'plugin.json'), 'utf8'));
const hr = pj.hashRoutes || {};

// 1) 实验卡 href 里的 hash（按科）
const byS = { WL: [], HX: [], SW: [] };
for (const l of cat.labs) byS[l.s].push(l);
const out = { schema: 'shouzhong/hashroutes-coverage/v1', date: '2026-12-29', demo: {}, catalog: {}, modes: {} };
for (const s of ['WL', 'HX', 'SW']) {
  const hashes = [];
  const types = {};
  for (const l of byS[s]) {
    const v = l.visual || {};
    types[v.type || 'none'] = (types[v.type || 'none'] || 0) + 1;
    const href = v.href || '';
    const h = href.includes('#') ? href.slice(href.indexOf('#')) : null;
    if (h && !hashes.includes(h)) hashes.push(h);
  }
  const registered = new Set(hr['分步演示.html'] || []);
  const missing = hashes.filter((h) => !registered.has(h));
  out.demo[s] = { cards: byS[s].length, hrefHashes: hashes.length, registered: hashes.filter((h) => registered.has(h)).length, missing: missing.length, sampleMissing: missing.slice(0, 5), types };
}

// 2) 实验目录 #exp-<id> 覆盖
const catIds = cat.labs.map((l) => '#exp-' + l.id);
const catReg = new Set(hr['实验目录.html'] || []);
out.catalog = { cards: catIds.length, registered: catIds.filter((h) => catReg.has(h)).length, missing: catIds.filter((h) => !catReg.has(h)).length, currentKeys: [...catReg] };

// 3) 化学 / 生物 模式 @ 键覆盖：从 chem-exam.js / bio-exam.js 的 MODES 取 id 与 code
function modeIds(file) {
  const t = fs.readFileSync(path.join(lab, file), 'utf8');
  const ids = [...t.matchAll(/\bid\s*:\s*'([^']+)'/g)].map((m) => m[1]);
  const codes = [...t.matchAll(/\bcode\s*:\s*'([^']+)'/g)].map((m) => m[1]);
  return { ids, codes };
}
for (const [label, file, page] of [['chem', 'chem-exam.js', '化学演示.html'], ['bio', 'bio-exam.js', '生物演示.html']]) {
  const { ids, codes } = modeIds(file);
  const reg = hr[page] || [];
  const atKeys = reg.filter((k) => k.includes('@'));
  // 模式深链键：页面登记为 #<页面基础键>@<mode>（如 #chem-exam@wl01 → 化学页 #chem-exam@hx01）
  const base = page === '化学演示.html' ? '#chem-exam@' : '#bio-exam@';
  const missing = ids.filter((id) => !reg.includes(base + id));
  out.modes[label] = { page, ids: ids.length, codes: codes.length, atKeys: atKeys.length, missing: missing.length, missingIds: missing, sampleRegistered: atKeys.slice(0, 3) };
}
console.log(JSON.stringify(out, null, 2));

if (process.argv.includes('--patch')) {
  const addDemo = [];
  for (const s of ['WL', 'HX', 'SW']) {
    const reg = new Set(hr['分步演示.html'] || []);
    for (const l of byS[s]) {
      const href = (l.visual || {}).href || '';
      const h = href.includes('#') ? href.slice(href.indexOf('#')) : null;
      if (h && !reg.has(h) && !addDemo.includes(h)) addDemo.push(h);
    }
  }
  const patch = {
    schema: 'shouzhong/candidate-patch/v1',
    project: 'P-300（汇总 P-313 / P-314 / P-317 首棒发现）',
    target: '应用/zones/lab/plugin.json#hashRoutes',
    date: '2026-12-29',
    owner: 'P-300 → 总装 → 主线',
    why: 'hashRoutes 是契约登记层（check-lab-contract.mjs:129-131 校验 contract 路由 ⊆ hashRoutes）；页面运行态自行解析 hash（demo-player.js:361/505、chem-exam.js:353、bio-exam.js:378、catalog.js:218-223），登记层与页面能力不一致',
    changes: [
      { page: '分步演示.html', before: (hr['分步演示.html'] || []).length, add: addDemo, after: (hr['分步演示.html'] || []).length + addDemo.length, note: '实验卡 visual.href 的 hash（WL 6 / HX 1 / SW 1）' },
      { page: '化学演示.html', before: (hr['化学演示.html'] || []).length, add: out.modes.chem.missingIds.map((i) => '#chem-exam@' + i), after: (hr['化学演示.html'] || []).length + out.modes.chem.missingIds.length, note: '26 模式中 4 个未登记；chem-exam.js:353 已能解析任意 mode id' },
      { page: '生物演示.html', before: (hr['生物演示.html'] || []).length, add: out.modes.bio.missingIds.map((i) => '#bio-exam@' + i), after: (hr['生物演示.html'] || []).length + out.modes.bio.missingIds.length, note: '28 模式中 4 个未登记；bio-exam.js:378 已能解析任意 mode id' },
      { page: '实验目录.html', before: (hr['实验目录.html'] || []).length, add: catIds.filter((h) => !catReg.has(h)), after: catIds.length, note: '可选：catalog.js:218-223 按 #exp- 前缀解析已覆盖 103 id；登记全量仅为契约完整（101 条机械补全）' }
    ]
  };
  const p = path.join(here, 'candidate-patch-hashroutes-coverage.json');
  fs.writeFileSync(p, JSON.stringify(patch, null, 2) + '\n');
  console.log('patch written: ' + p + ' (changes ' + patch.changes.length + ', add total ' + patch.changes.reduce((a, c) => a + c.add.length, 0) + ')');
}
