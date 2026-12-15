import fs from 'node:fs';
import path from 'node:path';

const APP = path.resolve(import.meta.dirname, '..');
const PRODUCT = path.resolve(APP, '..');
const CHECK = process.argv.includes('--check');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(PRODUCT, rel), 'utf8'));
const stripLen = (s) => String(s || '').replace(/[\s\p{P}]/gu, '').length;

const LEGACY_NO_SECID = {
  why: 'U-51 存量样板在节次口径之前写成；补上 secId 后逐条从本名单删除',
  ids: ['SX-GN-315', 'SX-GN-006', 'SX-GN-003', 'SX-GN-005', 'SX-GN-004', 'SX-GN-116', 'SX-GN-118', 'SX-C-1225', 'SX-GN-028', 'SX-C-1255', 'SX-C-1256', 'HX-C-0754', 'HX-C-0755', 'HX-C-0757', 'HX-C-0758', 'HX-C-0760', 'HX-C-0761', 'HX-C-0762', 'HX-C-0765', 'HX-C-0767', 'HX-GN-197', 'WL-GN-040', 'WL-GN-017', 'WL-GN-059', 'WL-GN-060', 'WL-GN-054', 'WL-GN-056', 'WL-GN-065', 'WL-C-1145', 'WL-C-1125']
};
const LEGACY_LONG_TITLE = {
  why: 'U-53 换图批次待改短；只放已引用且超 12 字的图',
  ids: ['WL-02', 'WL-07']
};

const brief = readJson('content/knowledge/card-brief.json');
const res = readJson('料/外部资源/资源地图.json');
const figs = (readJson('content/knowledge/figures.json').items || []);
const cardIds = new Set((readJson('content/knowledge/card-index.json').cards || []).map((c) => c.id));
const secIds = new Set();
for (const s of (readJson('content/knowledge/map.json').subjects || [])) {
  for (const c of s.chapters || []) {
    for (const sec of c.sections || []) secIds.add(sec.id);
  }
}
const figMap = new Map(figs.map((x) => [x.id, x]));
const resNos = new Set((res.items || []).map((x) => x.no));

const fails = [];
const warns = [];
const noSec = [];
const briefOut = {};
const seen = new Set();

for (const it of brief.items || []) {
  if (!it.id) { fails.push('card-brief 有空 id'); continue; }
  if (seen.has(it.id)) fails.push(`${it.id} 重复出现`);
  seen.add(it.id);
  if (!cardIds.has(it.id)) fails.push(`${it.id} 不在 card-index`);

  const hasSec = Boolean(it.secId);
  if (hasSec && !secIds.has(it.secId)) fails.push(`${it.id} secId ${it.secId} 不在 map 节`);
  if (!hasSec && !LEGACY_NO_SECID.ids.includes(it.id)) fails.push(`${it.id} 缺 secId（新卡必须写节 id）`);
  if (!hasSec) noSec.push(it.id);

  if (!it.judge) fails.push(`${it.id} 缺判据`);
  const lines = it.lines || [];
  if (lines.length !== 3) fails.push(`${it.id} 三行话 ${lines.length} 行，应 3 行`);
  if (lines.some((x) => !String(x || '').trim())) fails.push(`${it.id} 三行话有空行`);

  const figIds = Array.isArray(it.figure) ? it.figure : (it.figure ? [it.figure] : []);
  if (!figIds.length) fails.push(`${it.id} 没有图`);
  for (const f of figIds) {
    const fig = figMap.get(f);
    if (!fig) { fails.push(`${it.id} 图 ${f} 不在配图清单`); continue; }
    if (!fig.title) fails.push(`${it.id} 图 ${f} 缺图注`);
    else if (stripLen(fig.title) > 12 && !LEGACY_LONG_TITLE.ids.includes(f)) {
      fails.push(`${it.id} 图 ${f} 图注 ${stripLen(fig.title)} 字（上限 12）：${fig.title}`);
    }
  }
  for (const r of it.resources || []) {
    if (!resNos.has(r)) fails.push(`${it.id} 资源 ${r} 不在资源地图`);
  }

  const body = lines.join('') + (it.judge || '');
  const n = stripLen(body);
  if (n > 120) fails.push(`${it.id} 正文 ${n} 字（上限 120）`);

  const item = { figure: it.figure, lines, judge: it.judge, resources: it.resources || [] };
  if (hasSec) item.secId = it.secId;
  briefOut[it.id] = item;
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

const longTitles = figs.filter((f) => stripLen(f.title) > 12 && !LEGACY_LONG_TITLE.ids.includes(f.id)).length;
if (noSec.length) warns.push(`${noSec.length} 条无 secId，图视图不显示（U-51）：${noSec.join(' ')}`);
if (longTitles) warns.push(`配图清单另有 ${longTitles} 张图注超 12 字（未引用，资源线待改）`);

const briefJs = `/* 生成物，勿手改；源 content/knowledge/card-brief.json；生成 scripts/build-card-brief.mjs */\nwindow.WB_CARD_BRIEF = ${JSON.stringify(briefOut)};\n`;
const resJs = `/* 生成物，勿手改；源 料/外部资源/资源地图.json；生成 scripts/build-card-brief.mjs */\nwindow.WB_RESOURCES = ${JSON.stringify(resOut)};\n`;
const outBrief = path.join(APP, 'data', 'card-brief.js');
const outRes = path.join(APP, 'data', 'resources.js');

if (CHECK) {
  for (const [file, want] of [[outBrief, briefJs], [outRes, resJs]]) {
    if (!fs.existsSync(file)) fails.push(`${path.basename(file)} 未生成：跑 node scripts/build-card-brief.mjs`);
    else if (fs.readFileSync(file, 'utf8') !== want) fails.push(`${path.basename(file)} 与源不一致：跑 node scripts/build-card-brief.mjs`);
  }
  console.log(`build-card-brief --check：卡 ${Object.keys(briefOut).length} 条，资源 ${Object.keys(resOut).length} 条，问题 ${fails.length}，提醒 ${warns.length}`);
  fails.forEach((f) => console.log(' FAIL ' + f));
  warns.forEach((w) => console.log(' WARN ' + w));
  process.exit(fails.length ? 1 : 0);
}

fs.writeFileSync(outBrief, briefJs, 'utf8');
fs.writeFileSync(outRes, resJs, 'utf8');
console.log(`卡 ${Object.keys(briefOut).length} 条 → data/card-brief.js；资源 ${Object.keys(resOut).length} 条 → data/resources.js；问题 ${fails.length}，提醒 ${warns.length}`);
fails.forEach((f) => console.log(' FAIL ' + f));
warns.forEach((w) => console.log(' WARN ' + w));
if (fails.length) process.exit(1);