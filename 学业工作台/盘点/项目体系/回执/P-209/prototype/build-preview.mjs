#!/usr/bin/env node
/*
 * P-209 第三棒 · 静态原型构建脚本（离线自包含 index.html）
 * 用法：
 *   node build-preview.mjs                                  → 组装 prototype/index.html（12 模块齐全）
 *   node build-preview.mjs --drop=exam.card.nine --out=drop-sim/index-drop-exam.card.nine.html
 * 只读 回执/P-208、回执/P-201、回执/P-209 既有 JSON；只写 --out 指定文件（默认 prototype/index.html）。
 * 数据不手写：全部从源 JSON 读入并原样内联到 window.__EXAM_DATA__，从结构上杜绝编造数据。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WB = path.resolve(__dirname, '../../../../..');
const PROTO = __dirname;

const argv = process.argv.slice(2);
let outArg = path.join(PROTO, 'index.html');
const drops = [];
for (const a of argv) {
  if (a.startsWith('--drop=')) {
    for (const id of a.slice('--drop='.length).split(',').map((s) => s.trim()).filter(Boolean)) drops.push(id);
  } else if (a.startsWith('--out=')) {
    outArg = path.resolve(PROTO, a.slice('--out='.length));
    const relCheck = path.relative(PROTO, outArg);
    if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
      console.error('--out 必须落在 prototype/ 目录内：' + a);
      process.exit(2);
    }
  } else {
    console.error('未知参数：' + a);
    process.exit(2);
  }
}

const sha16 = (rel) => {
  const abs = path.join(WB, rel);
  const buf = fs.readFileSync(abs);
  return {
    sha1_16: crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16),
    bytes: buf.length,
    mtime: fs.statSync(abs).mtime.toISOString()
  };
};

const contractPath = path.join(WB, '盘点/项目体系/回执/P-209/exam-modules-contract.draft.json');
const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'));
if (!Array.isArray(contract.modules) || contract.modules.length !== 12) {
  console.error('契约模块数不是 12：' + (contract.modules || []).length);
  process.exit(2);
}
for (const d of drops) {
  if (!contract.modules.some((m) => m.id === d)) {
    console.error('未知 --drop 模块：' + d);
    process.exit(2);
  }
}

const readJSON = (rel) => {
  const abs = path.join(WB, rel);
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
};
const sixPath = '盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json';
const stagePath = '盘点/项目体系/回执/P-208/stage-pack.example.v0.json';
const todayPath = '盘点/项目体系/回执/P-201/todayPlan.example.json';
const firstPath = '盘点/项目体系/回执/P-209/qj-sx-fx-031-37-nine-faces.v0.json';

const data = {
  six: readJSON(sixPath),
  stagePack: readJSON(stagePath),
  todayPlan: readJSON(todayPath),
  firstSample: readJSON(firstPath),
  sources: [
    { id: 'six', path: sixPath, note: '六科九面样板数据（第二棒修订版）', ...sha16(sixPath) },
    { id: 'stagePack', path: stagePath, note: 'P-208 阶段包示例（考试日唯一源）', ...sha16(stagePath) },
    { id: 'todayPlan', path: todayPath, note: 'P-201 今日计划示例', ...sha16(todayPath) },
    { id: 'firstSample', path: firstPath, note: '首棒九面样板（无 status/evidenceLevel）', ...sha16(firstPath) }
  ]
};

const dropped = [...new Set(drops)];
const modules = contract.modules.map((m) => ({
  ...m,
  contractSource: m.source,
  protoFile: 'modules/' + m.id + '.js'
}));

const meta = {
  schema: 'p209-exam-prototype-meta/v0',
  builtAt: new Date().toISOString(),
  builder: '回执/P-209/prototype/build-preview.mjs',
  contract: contract.schema,
  contractPath: '盘点/项目体系/回执/P-209/exam-modules-contract.draft.json',
  entry: contract.entry,
  navRule: contract.navRule,
  dropped,
  modules
};

const jsLiteral = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const runtime = fs.readFileSync(path.join(PROTO, 'lib/runtime.js'), 'utf8');
const css = fs.readFileSync(path.join(PROTO, 'styles/exam.css'), 'utf8');
const boot = fs.readFileSync(path.join(PROTO, 'boot.js'), 'utf8');

const chunks = [];
const problems = [];
for (const m of contract.modules) {
  const file = path.join(PROTO, 'modules', m.id + '.js');
  if (!fs.existsSync(file)) {
    if (dropped.includes(m.id)) continue;
    problems.push('缺少模块文件：modules/' + m.id + '.js');
    continue;
  }
  const src = fs.readFileSync(file, 'utf8');
  if (!src.includes(`id: '${m.id}'`)) problems.push('模块文件 id 不符：' + m.id);
  if (!src.includes('EXAM.register(')) problems.push('模块未调用 EXAM.register：' + m.id);
  if (dropped.includes(m.id)) continue;
  chunks.push('/* ===== module ' + m.id + ' ===== */\n' + src);
}
if (problems.length) {
  console.error('构建失败：\n - ' + problems.join('\n - '));
  process.exit(1);
}

const banner = dropped.length
  ? '<div class="drop-banner" id="drop-sim-banner" data-dropped="' + dropped.join(',') + '" style="margin:0 0 10px;padding:8px 14px;border:1px dashed #ffb454;border-radius:8px;color:#ffb454;background:rgba(255,180,84,.08);font:13px/1.6 sans-serif">拿掉检验（模拟）：本次构建不加载 [' + dropped.join(', ') + ']，由运行时替换为 data-fallback 占位；页面其余块应照常显示。</div>'
  : '';

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>P-209 应试板块 · 应用层竖切静态原型（离线预览）</title>
<meta name="p209-prototype" content="p209-exam-prototype/v0">
<meta name="p209-contract" content="${contract.schema}">
<meta name="p209-dropped" content="${dropped.join(',') || 'none'}">
<style>
${css}
</style>
</head>
<body>
${banner}<div id="exam-root" class="exam-root"><noscript>本原型需启用 JavaScript 才能在离线页内渲染；全部数据与模块已内联，无网络请求。</noscript></div>
<script>
window.__EXAM_META__ = ${jsLiteral(meta)};
window.__EXAM_DATA__ = ${jsLiteral(data)};
</script>
<script>
/* ===== runtime ===== */
${runtime}
</script>
<script>
${chunks.join('\n')}
</script>
<script>
/* ===== boot ===== */
${boot}
</script>
</body>
</html>
`;

fs.mkdirSync(path.dirname(outArg), { recursive: true });
fs.writeFileSync(outArg, html, 'utf8');
const rel = path.relative(WB, outArg).replace(/\\/g, '/');
console.log('WROTE ' + rel + ' (' + Buffer.byteLength(html, 'utf8') + ' bytes)');
console.log('modules=' + (contract.modules.length - dropped.length) + '/' + contract.modules.length + ' dropped=' + (dropped.join(',') || '无'));