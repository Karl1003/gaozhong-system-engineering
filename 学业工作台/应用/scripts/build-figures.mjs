/* build-figures.mjs — 配图并库：content/knowledge/figures.json（唯一源）→ 应用/assets/figures + data/figures.js
   用法：node scripts/build-figures.mjs [--check]
   --check 只校验：清单里的每张图源文件在收件箱、许可字段齐全、目标文件已同步。 */
import fs from 'node:fs';
import path from 'node:path';

const APP = path.resolve(import.meta.dirname, '..');
const PRODUCT = path.resolve(APP, '..');
const CHECK = process.argv.includes('--check');
const REG = path.join(PRODUCT, 'content', 'knowledge', 'figures.json');
const OUTDIR = path.join(APP, 'assets', 'figures');
const OUTJS = path.join(APP, 'data', 'figures.js');

const reg = JSON.parse(fs.readFileSync(REG, 'utf8'));
const items = reg.items || [];
const fails = [];
const seen = new Set();
let copied = 0;

const INTERNAL_ONLY_RX = /unknown|待核|不详|非商用|\bNC\b|\bND\b|仅内部|内部使用/i;
const EXTERNAL_SOURCE_RX = /wikimedia|commons|lucide|rdkit|matplotlib|sympy|openclipart|phet|nist|pubchem/i;
const seenTitles = new Map();
for (const it of items) {
  for (const f of ['id', 'file', 'title', 'subject', 'kind', 'license', 'attribution', 'source']) {
    if (!it[f] || !String(it[f]).trim()) fails.push(`${it.id || '?'} 缺字段 ${f}`);
  }
  if (EXTERNAL_SOURCE_RX.test(String(it.source || '')) && !String(it.source_url || '').trim()) {
    fails.push(`${it.id || '?'} 外部来源缺 source_url`);
  }
  if (it.internalOnly === true || INTERNAL_ONLY_RX.test(String(it.license || ''))) it.internalOnly = true;
  if (seen.has(it.id)) fails.push(`id 重复：${it.id}`);
  seen.add(it.id);
  const titleKey = `${it.subject || ''}|${String(it.title || '').replace(/\s+/g, '').toLowerCase()}`;
  if (seenTitles.has(titleKey)) fails.push(`同科同题重复：${it.id} 与 ${seenTitles.get(titleKey)}（${it.title}）`);
  else seenTitles.set(titleKey, it.id);
  const src = path.join(PRODUCT, it.src?.replace(/^[\\/]+/, '') || '', it.file);
  if (!fs.existsSync(src)) { fails.push(`${it.id} 源文件不存在：${path.relative(PRODUCT, src)}`); continue; }
  const dst = path.join(OUTDIR, it.subject.toLowerCase(), it.file);
  if (CHECK) {
    if (!fs.existsSync(dst)) fails.push(`${it.id} 未并库：assets/figures/${it.subject.toLowerCase()}/${it.file}`);
    continue;
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  copied++;
}

if (CHECK) {
  console.log(`build-figures --check：清单 ${items.length} 张，问题 ${fails.length}`);
  if (fails.length) { fails.forEach((f) => console.log(' - ' + f)); process.exit(1); }
  console.log('build-figures --check：PASS');
  process.exit(0);
}

const brief = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(PRODUCT, 'content', 'knowledge', 'card-brief.json'), 'utf8')); }
  catch (e) { return { items: [] }; }
})();
const figSec = {};
for (const b of brief.items || []) {
  if (!b.secId) continue;
  const list = Array.isArray(b.figure) ? b.figure : (b.figure ? [b.figure] : []);
  for (const id of list) if (!figSec[id]) figSec[id] = b.secId;
}

const map = {};
for (const it of items) {
  map[it.id] = {
    file: `${it.subject.toLowerCase()}/${it.file}`,
    title: it.title,
    subject: it.subject,
    kind: it.kind,
    shows: it.shows || '',
    tags: it.tags || [],
    secId: it.secId || figSec[it.id] || '',
    license: it.license,
    attribution: it.attribution,
    source: it.source || '',
    source_url: /^https?:\/\//i.test(String(it.source_url || '').trim()) ? String(it.source_url).trim() : '',
    internalOnly: it.internalOnly === true
  };
}
const js = `/* 生成物，勿手改；源 content/knowledge/figures.json；生成 scripts/build-figures.mjs */
window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["figures"]={"schema":"workbench/figures/v1","version":"1.0.0"};\nwindow.WB_FIGURES = ${JSON.stringify(map, null, 0)};
`;
fs.writeFileSync(OUTJS, js, 'utf8');
console.log(`并入 ${items.length} 张配图（复制 ${copied} 份）→ assets/figures；清单 → data/figures.js`);
if (fails.length) { fails.forEach((f) => console.log(' - ' + f)); process.exit(1); }