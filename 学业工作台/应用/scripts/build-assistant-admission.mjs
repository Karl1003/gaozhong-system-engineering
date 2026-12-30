import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(APP, '..', 'content', 'learning', 'admission-status.json');
const OUT = path.join(APP, 'data', 'assistant-admission.js');
const checkOnly = process.argv.includes('--check');
const src = JSON.parse(fs.readFileSync(SRC, 'utf8').replace(/^\uFEFF/, ''));
const statuses = src.statuses && typeof src.statuses === 'object' ? src.statuses : {};
const map = {};
for (const id of Object.keys(statuses).sort()) {
  const st = statuses[id] && statuses[id].status;
  if (st !== 'active' && st !== 'needs-repair' && st !== 'quarantined') {
    throw new Error('准入状态非法：' + id + ' -> ' + st);
  }
  map[id] = st;
}
const content = '/* 守中致通 · 学业工作台 · 自动生成，勿手改\n   源：content/learning/admission-status.json → statuses\n   生成：scripts/build-assistant-admission.mjs\n*/\nwindow.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["assistant-admission"]={"schema":"workbench/assistant-admission/v1","version":"1.0.0"};\nwindow.WB_ASSIST_ADMISSION = ' + JSON.stringify(map) + ';\n';
const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
if (checkOnly) {
  if (current !== content) {
    console.error('build-assistant-admission：data/assistant-admission.js 与准入源不一致，请重建');
    process.exit(1);
  }
  console.log('build-assistant-admission：PASS ' + Object.keys(map).length + ' 题准入映射与源一致');
} else {
  fs.writeFileSync(OUT, content, 'utf8');
  console.log('build-assistant-admission：已同步 ' + Object.keys(map).length + ' 题准入映射');
}