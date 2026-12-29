#!/usr/bin/env node
/**
 * check-external-links.draft.mjs — P-317-E04 外链巡检脚本（草案，只读）
 *
 * 作用：解析 应用/zones/lab/experiments-data.js 的 window.LAB_EXTERNAL
 *      ＋ 演示总台.html(#external-wedulab) ＋ 实验目录.html(#extWedulab) 的 wedulab 链接
 *      ＋ plugin.json 的 externalResources
 *      输出「链接清单 → 待检状态」与计数，并核对 link-only 合规字段。
 *
 * 用法：
 *   node check-external-links.draft.mjs --dry-run   # 离线：只列清单与计数，不发任何网络请求
 *   node check-external-links.draft.mjs             # 联网：对每条唯一 URL 发 HEAD 请求（需网络授权；本机未跑）
 *
 * 只读：仅读取文件，不写任何文件；不镜像、不内嵌、不下载 WeduLab 资源。
 * 状态口径：待检（dry-run 未检）｜OK｜FAIL(状态码/异常)｜待核（无网络授权）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../..'); // 学业工作台
const APP = path.join(ROOT, '应用');
const LAB = path.join(APP, 'zones', 'lab');
const CATALOG_JS = path.join(LAB, 'experiments-data.js');
const PLUGIN_JSON = path.join(LAB, 'plugin.json');
const PORTAL_HTML = path.join(LAB, '演示总台.html');
const CATALOG_HTML = path.join(LAB, '实验目录.html');
const WB_LABS = path.join(APP, 'data', 'labs.js');

const DRY = process.argv.includes('--dry-run');
const BS = String.fromCharCode(92);
const EXT_BASE = 'https://wedulab.com/labs/';

/* ---------- 读取 window.X = {...} 赋值（截取花括号配对后 JSON.parse） ---------- */
function readWindowObject(file, name) {
  const src = fs.readFileSync(file, 'utf8');
  let i = src.indexOf('window.' + name + '=');
  if (i < 0) i = src.indexOf('window.' + name + ' =');
  if (i < 0) throw new Error('未找到 window.' + name + ' 赋值：' + file);
  const j = src.indexOf('{', i);
  let depth = 0, inStr = null, esc = false, end = -1;
  for (let k = j; k < src.length; k++) {
    const c = src[k];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (c === BS) { esc = true; continue; }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'") { inStr = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { end = k; break; } }
  }
  if (end < 0) throw new Error('花括号未闭合：' + name);
  const line = src.slice(0, i).split('\n').length;
  return { obj: JSON.parse(src.slice(j, end + 1)), line };
}

/* ---------- 抽取某区块内的 wedulab 链接 ---------- */
function wedulabLinks(file, sectionId) {
  const src = fs.readFileSync(file, 'utf8');
  const start = src.indexOf('id="' + sectionId + '"');
  if (start < 0) throw new Error('未找到区块 #' + sectionId + '：' + file);
  const seg = src.slice(start);
  const out = [];
  const re = /<a\b[^>]*href="(https:\/\/wedulab\.com\/labs\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  // 分组标记：最近的、位于该链接之前的「物理/化学/生物/数学」小标题（<b>…：</b> 或 <h3>…</h3>）
  const marks = [];
  const mre = /<(h3|b)[^>]*>([^<]*(?:物理|化学|生物|数学)[^<]*)<\/\1>/g;
  let mm;
  while ((mm = mre.exec(seg))) marks.push({ i: mm.index, g: mm[2].match(/(物理|化学|生物|数学)/)[1] });
  let m;
  while ((m = re.exec(seg))) {
    let group = '?';
    for (const mk of marks) { if (mk.i < m.index) group = mk.g; else break; }
    const attrs = m[0].slice(0, m[0].indexOf('>'));
    out.push({
      url: m[1],
      label: m[2].replace(/<[^>]+>/g, '').trim(),
      group,
      blank: /target="_blank"/.test(attrs),
      rel: /rel="noopener noreferrer"/.test(attrs),
    });
  }
  const extra = {
    blankTotal: (src.match(/target="_blank"/g) || []).length,
    relTotal: (src.match(/rel="noopener noreferrer"/g) || []).length,
    authorWY: /作者\s*WY/.test(seg) || /作者 WY/.test(src),
    licenseLink: /https:\/\/wedulab\.com\/LICENSE\.txt/.test(seg),
    iframe: /<iframe/i.test(src),
  };
  return { links: out, extra, file: path.relative(ROOT, file) };
}

const slugOf = (u) => {
  const m = /wedulab\.com\/labs\/([^/?#]+)/.exec(u);
  return m ? m[1] : '';
};

/* ---------- 主流程 ---------- */
const lines = [];
const say = (s = '') => lines.push(s);

const catalogRes = readWindowObject(CATALOG_JS, 'LAB_CATALOG');
const extRes = readWindowObject(CATALOG_JS, 'LAB_EXTERNAL');
const CATALOG = catalogRes.obj;
const EXT = extRes.obj;
const labs = CATALOG.labs || [];
const idSet = new Set(labs.map((l) => l.id));
const subjectOf = new Map(labs.map((l) => [l.id, l.s]));

say('=== P-317 外链巡检（check-external-links.draft.mjs） ===');
say('模式：' + (DRY ? '--dry-run 离线（不联网，仅列清单与计数）' : '联网 HEAD（需网络授权）'));
say('根目录：' + ROOT);
say('');

/* 1. LAB_EXTERNAL */
const extKeys = Object.keys(EXT);
const extSlugs = {};
extKeys.forEach((id) => {
  const s = slugOf(EXT_BASE + EXT[id].slug);
  (extSlugs[s] = extSlugs[s] || []).push(id);
});
say('--- 1. window.LAB_EXTERNAL（experiments-data.js:' + extRes.line + '）---');
say('键数（映射卡数）：' + extKeys.length);
say('键命中 LAB_CATALOG.labs[].id：' + extKeys.filter((k) => idSet.has(k)).length + '/' + extKeys.length +
  '；悬空键：' + JSON.stringify(extKeys.filter((k) => !idSet.has(k))));
const extByS = extKeys.reduce((m, k) => { const s = subjectOf.get(k) || '?'; m[s] = (m[s] || 0) + 1; return m; }, {});
say('分科映射：' + JSON.stringify(extByS));
say('映射到的唯一 WeduLab 实验台（slug）：' + Object.keys(extSlugs).length + ' 个');
say('');

/* 2. 两页官网链接 */
const portal = wedulabLinks(PORTAL_HTML, 'external-wedulab');
const dir = wedulabLinks(CATALOG_HTML, 'extWedulab');
const summarize = (r) => {
  const byGroup = r.links.reduce((m, x) => { m[x.group] = (m[x.group] || 0) + 1; return m; }, {});
  return '链接数：' + r.links.length + '；唯一 URL：' + new Set(r.links.map((x) => x.url)).size +
    '；分组：' + JSON.stringify(byGroup) +
    '；target=_blank：' + r.links.filter((x) => x.blank).length + '/' + r.links.length +
    '；rel=noopener noreferrer：' + r.links.filter((x) => x.rel).length + '/' + r.links.length +
    '；署名 WY：' + r.extra.authorWY + '；LICENSE 链接：' + r.extra.licenseLink + '；iframe：' + r.extra.iframe;
};
say('--- 2. 演示总台.html #external-wedulab ---');
say(summarize(portal));
say('--- 3. 实验目录.html #extWedulab ---');
say(summarize(dir));
const pUrls = new Set(portal.links.map((x) => x.url));
const dUrls = new Set(dir.links.map((x) => x.url));
say('两页 URL 集合是否完全相同：' + (pUrls.size === dUrls.size && [...pUrls].every((u) => dUrls.has(u))));
say('');

/* 3. plugin.json externalResources */
const plugin = JSON.parse(fs.readFileSync(PLUGIN_JSON, 'utf8'));
const er = plugin.externalResources || {};
say('--- 4. plugin.json externalResources ---');
['id', 'name', 'url', 'author', 'licenseUrl', 'mode', 'mirrorAllowed', 'embedAllowed', 'entry', 'catalog', 'portalLinks', 'mappedExperiments']
  .forEach((k) => say('  ' + k + ' = ' + JSON.stringify(er[k])));
const checks = [
  ['mode === link-only', er.mode === 'link-only'],
  ['mirrorAllowed === false', er.mirrorAllowed === false],
  ['embedAllowed === false', er.embedAllowed === false],
  ['licenseUrl 存在', !!er.licenseUrl],
  ['entry 指向 演示总台.html#external-wedulab', er.entry === '演示总台.html#external-wedulab'],
  ['portalLinks 与实测一致 (' + er.portalLinks + ' vs ' + portal.links.length + ')', er.portalLinks === portal.links.length],
  ['mappedExperiments 与实测一致 (' + er.mappedExperiments + ' vs ' + extKeys.length + ')', er.mappedExperiments === extKeys.length],
];
checks.forEach(([n, ok]) => say('  [' + (ok ? 'PASS' : 'FAIL') + '] ' + n));
say('');

/* 4. 唯一外链清单（待检） */
const all = new Map(); // url -> {sources:Set, cards:Set, group}
const add = (url, src, card, group) => {
  if (!all.has(url)) all.set(url, { sources: new Set(), cards: new Set(), group: group || '' });
  const o = all.get(url);
  o.sources.add(src);
  if (card) o.cards.add(card);
  if (group && !o.group) o.group = group;
};
portal.links.forEach((x) => add(x.url, '演示总台', null, x.group));
dir.links.forEach((x) => add(x.url, '实验目录', null, x.group));
extKeys.forEach((id) => add(EXT_BASE + EXT[id].slug + '?lang=zh-CN', 'LAB_EXTERNAL', id, subjectOf.get(id) || ''));

say('--- 5. 唯一外链清单（待检）---');
say('待检链接 ' + all.size + ' 条（总台 ' + portal.links.length + ' ＋ 目录 ' + dir.links.length +
  ' ＋ LAB_EXTERNAL ' + extKeys.length + ' 条映射去重后）');
let n = 0;
for (const [url, o] of all) {
  n++;
  say('  ' + String(n).padStart(2, '0') + '. ' + url);
  say('      来源：' + [...o.sources].join('、') + '｜分组：' + (o.group || '-') + '｜映射卡：' + o.cards.size +
    (o.cards.size ? '（' + [...o.cards].slice(0, 6).join(',') + (o.cards.size > 6 ? '…' : '') + '）' : '') +
    '｜状态：' + (DRY ? '待检（dry-run 未检）' : '待检'));
}
const portalOnly = [...pUrls].filter((u) => !extSlugs[slugOf(u)]);
const extOnly = Object.keys(extSlugs).filter((s) => !pUrls.has(EXT_BASE + s + '?lang=zh-CN'));
say('仅官网直达（无卡映射）：' + portalOnly.length + ' 条 → ' + portalOnly.map(slugOf).join(', '));
say('仅卡映射（无官网直达链接）：' + extOnly.length + ' 条 → ' + extOnly.join(', '));
say('');

/* 5. 本地静态死链核对（离线可判） */
say('--- 6. 本地静态死链核对（只判文件存在性，锚点运行时解析标待核）---');
const dead = [];
let checked = 0;
if (fs.existsSync(WB_LABS)) {
  const wb = readWindowObject(WB_LABS, 'WB_LABS').obj;
  (wb.catalog || []).forEach((c) => {
    checked++;
    const f = String(c.href || '').split(/[?#]/)[0];
    if (!f || !fs.existsSync(path.join(APP, f))) dead.push(c.id + ' → ' + c.href);
    const pf = String(c.page || '').split(/[?#]/)[0];
    if (!pf || !fs.existsSync(path.join(APP, pf))) dead.push(c.id + ' → ' + c.page);
  });
}
say('data/labs.js catalog 条目：' + checked + '；目标文件缺失：' + dead.length + (dead.length ? ' → ' + dead.join(' ; ') : ''));
const demoMissing = labs.filter((l) => l.visual && l.visual.type === 'demo' && l.visual.href)
  .map((l) => l.id + ' → ' + l.visual.href)
  .filter((s) => { const f = s.split(' → ')[1].split(/[?#]/)[0]; return !fs.existsSync(path.join(LAB, f)); });
say('demo 型卡 href 目标文件缺失：' + demoMissing.length);
say('锚点（#exp-<id> / #phy-exam@wl01 等）是否被页面 JS 处理：静态不可判 → 待核');
say('');

/* 6. 联网 HEAD（非 dry-run） */
if (!DRY) {
  say('--- 7. 联网 HEAD 检查（需网络授权）---');
  for (const url of all.keys()) {
    try {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 8000);
      const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: ac.signal });
      clearTimeout(t);
      say('  ' + (res.ok ? 'OK  ' : 'FAIL') + ' ' + res.status + ' ' + url);
    } catch (e) {
      say('  ERR  ' + (e && e.message ? e.message : String(e)) + ' ' + url);
    }
  }
} else {
  say('（--dry-run：未发任何网络请求；联网 HEAD 检查需网络授权，本机未跑）');
}

console.log(lines.join('\n'));
