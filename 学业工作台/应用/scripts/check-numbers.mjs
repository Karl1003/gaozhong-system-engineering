/* check-numbers.mjs — 门面数字单一源机检
   判据：板块数、卡数、题数、模型数、术语数、工具数等由 src/data.js 的 manifest 派生；
   src/ 与 config/ 的源码里不得再写这些数（含千分位写法），注释也算。
   生成物 src/data.js、config/workbench.js 与被扫描对象无关，跳过。 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const APP = process.cwd();
const SKIP_FILES = new Set([
  'src/data.js',
  'src/engineering.js',
  'config/workbench.js',
  'config/capabilities.json',
  'config/fonts-catalog.json',
  'config/layout.json',
  'config/skills.json',
  'config/state-keys.json',
  'config/style-registry.json',
  'config/workbench.json',
  'config/workflows.json'
]);
const SCAN_DIRS = ['src', 'config'];

function readData() {
  const src = fs.readFileSync(path.join(APP, 'src/data.js'), 'utf8').replace(/^\uFEFF/, '');
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(src + '\n;globalThis.__D = (typeof DATA !== "undefined" ? DATA : (window.DATA || {}));', ctx);
  return ctx.__D || {};
}

function walk(dir, out = []) {
  for (const name of fs.readdirSync(path.join(APP, dir))) {
    const rel = dir + '/' + name;
    const st = fs.statSync(path.join(APP, rel));
    if (st.isDirectory()) walk(rel, out);
    else if (/\.(js|mjs|css|html)$/.test(name)) out.push(rel);
  }
  return out;
}

const D = readData();
const products = (D.manifest && D.manifest.products) || [];
const counts = (id) => (products.find((p) => p.id === id) || {}).counts || {};
const kw = counts('knowledge');
const tb = counts('toolbox');

const source = {
  板块: kw.boards,
  卡片: kw.cards,
  题目: kw.questions,
  模型: kw.models,
  术语: kw.terms,
  区内视图: kw.views,
  工具页签: tb.tabs,
  工具单元: tb.units,
  公式: tb.formulas,
  英文词条: tb.englishWords
};

const forms = new Map();
for (const [label, v] of Object.entries(source)) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 40) continue;
  forms.set(String(v), label);
  forms.set(v.toLocaleString('en-US'), label);
}
const pattern = new RegExp(`(?<![0-9A-Za-z_.])(${[...forms.keys()].map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![0-9A-Za-z_])`, 'g');

const hits = [];
const literalMeta = /(?<![\w.-])\d[\d,]*\s*(?:个|张|条|类)?\s*模型/g;
for (const dir of SCAN_DIRS) {
  for (const rel of walk(dir)) {
    if (SKIP_FILES.has(rel)) continue;
    const lines = fs.readFileSync(path.join(APP, rel), 'utf8').split('\n');
    lines.forEach((line, i) => {
      pattern.lastIndex = 0;
      let m;
      while ((m = pattern.exec(line))) {
        hits.push({ file: rel, line: i + 1, text: m[0], label: forms.get(m[0]), snippet: line.trim().slice(0, 120) });
      }
      literalMeta.lastIndex = 0;
      while ((m = literalMeta.exec(line))) {
        hits.push({ file: rel, line: i + 1, text: m[0], label: '模型数（应由 COUNT.models 派生）', snippet: line.trim().slice(0, 120) });
      }
    });
  }
}

const railIds = ['railCountSubjects', 'railCountTools', 'railCountPanels'];
const indexHtml = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
for (const id of railIds) {
  const hit = new RegExp(`id="${id}"[^>]*>([^<]*)<`).exec(indexHtml);
  if (!hit) hits.push({ file: 'index.html', line: 0, text: id, label: '侧栏计数', snippet: '缺少 rail 计数节点' });
  else if (/\d/.test(hit[1])) hits.push({ file: 'index.html', line: 0, text: hit[1], label: '运行时 COUNT 回写', snippet: `#${id} 仍写死数字` });
}

console.log(`数字源：${Object.entries(source).filter(([, v]) => typeof v === 'number').map(([k, v]) => k + '=' + v).join(' ')}`);
if (hits.length) {
  console.log(`check-numbers：FAIL ${hits.length}`);
  for (const h of hits) console.log(` - ${h.file}:${h.line} 「${h.text}」应为 ${h.label} 派生 :: ${h.snippet}`);
  process.exit(1);
}
console.log(`check-numbers：PASS（扫描 ${SCAN_DIRS.join('+')} + index 侧栏 5 数，跳过 ${SKIP_FILES.size} 个生成物）`);