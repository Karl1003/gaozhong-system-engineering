/* build-card-brief.mjs — content/knowledge/card-brief.json → 应用/data/card-brief.js
   同时把 料/外部资源/资源地图.json 生成 应用/data/resources.js（只带渲染要用的字段）。
   用法：node scripts/build-card-brief.mjs [--check] */
import fs from 'node:fs';
import path from 'node:path';

const APP = path.resolve(import.meta.dirname, '..');
const PRODUCT = path.resolve(APP, '..');
const CHECK = process.argv.includes('--check');

const brief = JSON.parse(fs.readFileSync(path.join(PRODUCT, 'content', 'knowledge', 'card-brief.json'), 'utf8'));
const res = JSON.parse(fs.readFileSync(path.join(PRODUCT, '料', '外部资源', '资源地图.json'), 'utf8'));

const fails = [];
const figs = JSON.parse(fs.readFileSync(path.join(PRODUCT, 'content', 'knowledge', 'figures.json'), 'utf8')).items || [];
const figIds = new Set(figs.map((x) => x.id));
const resNos = new Set((res.items || []).map((x) => x.no));

const briefOut = {};
for (const it of brief.items || []) {
  if (!it.id) fails.push('card-brief 有空 id');
  if (!it.judge) fails.push(`${it.id} 缺判据`);
  const lines = it.lines || [];
  if (lines.length !== 3) fails.push(`${it.id} 三行话 ${lines.length} 行，应 3 行`);
  const figIdsX = Array.isArray(it.figure) ? it.figure : (it.figure ? [it.figure] : []);
  if (!figIdsX.length) fails.push(`${it.id} 没有图`);
  for (const f of figIdsX) if (!figIds.has(f)) fails.push(`${it.id} 图 ${f} 不在配图清单`);
  for (const r of it.resources || []) if (!resNos.has(r)) fails.push(`${it.id} 资源 ${r} 不在资源地图`);
  const body = lines.join('') + (it.judge || '');
  if (body.replace(/[\s\p{P}]/gu, '').length > 120) fails.push(`${it.id} 四段正文超 120 字（${body.length}）`);
  briefOut[it.id] = { figure: it.figure, lines, judge: it.judge, resources: it.resources || [] };
}

const resOut = {};
for (const it of res.items || []) {
  if (!it.url || !it.verified) fails.push(`资源 ${it.no} 缺 url 或核验日期`);
  resOut[it.no] = {
    title: it.title,
    platform: it.platform,
    url: it.url,
    duration: it.duration || '',
    startEnd: it.startEnd || '',
    usage: it.usage || '',
    license: it.license || '',
    note: it.note || ''
  };
}

if (CHECK) {
  console.log(`build-card-brief --check：卡 ${Object.keys(briefOut).length} 条，资源 ${Object.keys(resOut).length} 条，问题 ${fails.length}`);
  fails.forEach((f) => console.log(' - ' + f));
  process.exit(fails.length ? 1 : 0);
}

fs.writeFileSync(path.join(APP, 'data', 'card-brief.js'),
  `/* 生成物，勿手改；源 content/knowledge/card-brief.json；生成 scripts/build-card-brief.mjs */\nwindow.WB_CARD_BRIEF = ${JSON.stringify(briefOut)};\n`, 'utf8');
fs.writeFileSync(path.join(APP, 'data', 'resources.js'),
  `/* 生成物，勿手改；源 料/外部资源/资源地图.json；生成 scripts/build-card-brief.mjs */\nwindow.WB_RESOURCES = ${JSON.stringify(resOut)};\n`, 'utf8');
console.log(`卡 ${Object.keys(briefOut).length} 条 → data/card-brief.js；资源 ${Object.keys(resOut).length} 条 → data/resources.js`);
if (fails.length) { fails.forEach((f) => console.log(' - ' + f)); process.exit(1); }