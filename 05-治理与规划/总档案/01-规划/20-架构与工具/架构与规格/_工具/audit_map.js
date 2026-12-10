#!/usr/bin/env node
'use strict';
/**
 * audit_map.js · 知识地图七壳独立机检（CHK-MAP-C01~C08）
 *
 * 用法：
 *   node audit_map.js [壳文件或目录 ...] [--json]
 *
 * 不带参数时扫描当前目录及子目录；目录中七壳按数据变量自动识别。
 * 依赖：Node.js >= 18；jsdom 26（仅测试环境依赖，不是七壳产物依赖）。
 * 输出每台 C01~C08 的 PASS/FAIL 与实测值；退出码 0=全过，2=有 FAIL，3=环境缺 jsdom，4=未找到七壳。
 *
 * 说明：
 * - 节点数不写死，运行时从壳的数据对象实算；兼容“运行时追加键”（词汇）与“运行时归并”（概念板块）。
 * - 默认视图基线来自原 MAP-01~07 任务卡的首屏口径；数据 SHA256 基线来自原壳数据字面量审计值。
 * - 脚本只在 jsdom 中读壳、点击、键盘触发；不修改壳、不写文件、不依赖外部网络。
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');

let JSDOM, VirtualConsole;
try {
  ({ JSDOM, VirtualConsole } = require('jsdom'));
} catch (e) {
  console.error('缺少 jsdom。请在测试环境安装：npm i jsdom@26');
  console.error('（jsdom 只用于机检，不是七壳的运行依赖。）');
  process.exit(3);
}

const JSON_MODE = process.argv.includes('--json');
const ARGS = process.argv.slice(2).filter(x => x !== '--json');
const SHA = {
  'MAP-01': '9129648a8a7b84c29bf1e984ab16c78d6d62cb5246449559828b15cc895bfb1e',
  'MAP-02': 'f5b785314b28d8532d197246e0b4c447d5b29a46a27adcf32884d1a65371d673',
  'MAP-03': '2a93de6f5e3b76b19ebaa5c97c86c088b8448def1cf18af997a89fcb0355df07',
  'MAP-04': '5509ca8ed89726711a90883fd9ea4b77853ecf673bc612c11388a14b901fe806',
  'MAP-05': '331da679f87c6c483c708398bf8284b3e76519a6ad40d6ee0ab76873226b71fd',
  'MAP-06': '30bdb2a1f81802d84f6f4063f40f60bce8f549b55f4afad7a2c9af743e2b7fd7',
  'MAP-07': 'ca9ec5c3ca5133647b47153477ee259655321b116084f97f5135e4529cfbcc55'
};

const PACKAGES = [
  {
    id: 'MAP-01', name: '词汇台',
    markers: ['var DATA', 'id="v-map"'],
    dataVar: 'DATA',
    lanes: 4, defaultView: 'v-overview', firstTarget: 'v-root',
    filter: true, checkTotal: false,
    source(w) {
      const keys = Object.keys(w.DATA || {});
      return { count: keys.length, total: null, detail: 'DATA keys=' + keys.length };
    }
  },
  {
    id: 'MAP-02', name: '语法台',
    markers: ['var __GDATA_INLINE', 'id="tab-map"'],
    dataVar: '__GDATA_INLINE',
    lanes: 4, defaultView: 'tab-dim', firstTarget: 'tab-dim',
    filter: true, checkTotal: false,
    source(w) {
      const g = w.__GDATA_INLINE && w.__GDATA_INLINE.data;
      if (!g) return { count: 0, total: null, detail: 'GDATA.data missing' };
      const keys = Object.keys(g);
      return { count: keys.length, total: null, detail: 'GDATA.data keys=' + keys.length };
    }
  },
  {
    id: 'MAP-03', name: '习题方法台',
    markers: ['var MDATA', 'id="tab-map"'],
    dataVar: 'MDATA',
    lanes: 6, defaultView: 'tab-chain', firstTarget: 'tab-cards',
    filter: true, checkTotal: false,
    source(w) {
      const d = w.D || {};
      const n = (d.methods || []).length;
      return { count: n, total: null, detail: 'D.methods=' + n };
    }
  },
  {
    id: 'MAP-04', name: '实验台',
    markers: ['var EDATA', 'id="tab-map"'],
    dataVar: 'EDATA',
    lanes: 2, defaultView: 'tab-ov', firstTarget: 'tab-list',
    filter: false, checkTotal: false,
    source(w) {
      const d = w.D || {};
      const groups = [
        ['chem', (d.chemExperiments || []).length],
        ['bio', (d.bioExperiments || []).length],
        ['phys', (d.physicsMust && d.physicsMust.items ? d.physicsMust.items : []).length],
        ['terms', (d.terms || []).length]
      ];
      return {
        count: groups.length,
        total: groups[3][1],
        detail: groups.map(x => x[0] + '=' + x[1]).join('/')
      };
    }
  },
  {
    id: 'MAP-05', name: '概念台',
    markers: ['var CDATA', 'id="tab-map"'],
    dataVar: 'CDATA',
    lanes: 6, defaultView: 'tab-cards', firstTarget: 'tab-boards',
    filter: true, checkTotal: true,
    source(w) {
      const d = w.D || {};
      const cards = d.cards || [];
      const bids = {};
      cards.forEach(c => { if (c && c.bid) bids[c.bid] = 1; });
      return {
        count: Object.keys(bids).length,
        total: cards.length,
        detail: 'cards=' + cards.length + ' unique bid=' + Object.keys(bids).length
      };
    }
  },
  {
    id: 'MAP-06', name: '写作台',
    markers: ['var EA_INLINE', 'id="tab-map"'],
    dataVar: 'EA_INLINE',
    lanes: 2, defaultView: 'tab-logic', firstTarget: 'tab-engacad',
    filter: false, checkTotal: true,
    source(w) {
      const d = (w.EA_INLINE && w.EA_INLINE.data) || {};
      const bg = d.byGenre || {};
      const keys = Object.keys(bg);
      return {
        count: keys.length,
        total: keys.reduce((n, k) => n + (Number(bg[k]) || 0), 0),
        detail: 'byGenre keys=' + keys.length
      };
    }
  },
  {
    id: 'MAP-07', name: '古文台',
    markers: ['var INLINE', 'id="tab-map"'],
    dataVar: 'INLINE',
    lanes: 4, defaultView: 'tab-words', firstTarget: 'tab-words',
    filter: false, checkTotal: true,
    source(w) {
      const d = w.D || {};
      const groups = w.KM_GROUPS || [];
      const vals = groups.map(g => (d[g.k] || []).length);
      return {
        count: groups.length,
        total: vals.reduce((a, b) => a + b, 0),
        detail: vals.join('/')
      };
    }
  }
];

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

function walkHtml(dir, out) {
  out = out || [];
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return out; }
  for (const ent of entries) {
    if (ent.name === 'node_modules' || ent.name === '.git') continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walkHtml(p, out);
    else if (ent.isFile() && /\.html$/i.test(ent.name)) out.push(p);
  }
  return out;
}

function classify(html) {
  return PACKAGES.find(p => p.markers.every(m => html.indexOf(m) >= 0)) || null;
}

function literalOf(html, varName) {
  const re = new RegExp('var\\s+' + varName.replace(/[$]/g, '\\$') + '\\s*=');
  const m = re.exec(html);
  if (!m) return null;
  let depth = 0;
  for (let i = m.index + m[0].length; i < html.length; i++) {
    const c = html[i];
    if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) return { text: html.slice(m.index, i + 1), chars: i - m.index + 1 };
    }
  }
  return null;
}

function activeViews(doc) {
  return Array.from(doc.querySelectorAll('section.tab.on, section.view.on'))
    .map(s => s.id)
    .join('|');
}

function mapSection(doc) {
  return doc.getElementById('tab-map') || doc.getElementById('v-map') || null;
}

function mapEntry(doc) {
  return Array.from(doc.querySelectorAll('button[data-tab="map"],button[data-v="map"],a[data-tab="map"],a[data-v="map"]'));
}

function nodeList(doc) {
  return Array.from(doc.querySelectorAll('.km-node'));
}

function compileInlineScripts(html) {
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  const errors = [];
  let count = 0;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1] || '';
    if (/\bsrc\s*=/.test(attrs)) continue;
    const type = (attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [])[1] || 'text/javascript';
    if (!/javascript|ecmascript|module/i.test(type)) continue;
    count++;
    try {
      new vm.Script(m[2], { filename: 'inline-' + count });
    } catch (e) {
      errors.push('inline-' + count + ': ' + e.message.split('\n')[0]);
    }
  }
  return { count, errors };
}

function externalDeps(doc, html) {
  let count = 0;
  const scripts = Array.from(doc.querySelectorAll('script[src]'));
  count += scripts.length;
  const links = Array.from(doc.querySelectorAll('link[href]'));
  links.forEach(l => {
    const href = String(l.getAttribute('href') || '');
    if (/^(https?:)?\/\//i.test(href)) count++;
  });
  if (/@import\s+(?:url\()?\s*["']?https?:/i.test(html)) count++;
  if (/url\(\s*["']?https?:/i.test(html)) count++;
  return count;
}

function mkCheck() {
  return { status: 'PASS', detail: '' };
}

function failCheck(check, detail) {
  check.status = 'FAIL';
  check.detail = detail;
  return check;
}

function passCheck(check, detail) {
  check.status = 'PASS';
  check.detail = detail;
  return check;
}

async function auditFile(file) {
  const html = fs.readFileSync(file, 'utf8');
  const pkg = classify(html);
  if (!pkg) return null;

  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => {
    const msg = String(e.message || e);
    if (!/Not implemented: window\.scrollTo|HTMLCanvasElement|window\.scrollTo/.test(msg)) {
      errors.push(msg.split('\n')[0]);
    }
  });

  let dom;
  try {
    dom = new JSDOM(html, {
      url: 'file:///' + path.resolve(file).replace(/\\/g, '/'),
      runScripts: 'dangerously',
      resources: 'usable',
      pretendToBeVisual: true,
      virtualConsole: vc,
      beforeParse(w) {
        w.scrollTo = function () {};
        w.HTMLElement.prototype.scrollIntoView = function () {};
      }
    });
  } catch (e) {
    return {
      id: pkg.id, name: pkg.name, file: path.basename(file), ok: false,
      checks: { C01: { status: 'FAIL', detail: 'jsdom 构造失败：' + e.message } }
    };
  }

  await sleep(1200);
  const w = dom.window;
  const d = w.document;
  const checks = {};
  const entry = mapEntry(d);
  const ms = mapSection(d);
  const entryBefore = activeViews(d);
  const mapOnBefore = !!(ms && ms.classList.contains('on'));
  const source = pkg.source(w);

  // C01 入口唯一
  checks.C01 = mkCheck();
  if (entry.length !== 1) failCheck(checks.C01, '入口按钮=' + entry.length + '（应为 1）');
  else if (!ms) failCheck(checks.C01, '未找到 #tab-map / #v-map');
  else if (ms && d.querySelectorAll('#tab-map,#v-map').length !== 1) failCheck(checks.C01, '地图 section 重复挂载');
  else passCheck(checks.C01, '入口=1；地图 section=1');

  // C05 默认首屏（进入地图前采集）
  checks.C05 = mkCheck();
  if (entryBefore !== pkg.defaultView) failCheck(checks.C05, '默认视图=' + entryBefore + '，基线=' + pkg.defaultView);
  else if (mapOnBefore) failCheck(checks.C05, '未点击入口前地图已激活');
  else passCheck(checks.C05, '默认视图=' + entryBefore + '；地图未预激活');

  if (entry.length !== 1) {
    checks.C02 = mkCheck(); failCheck(checks.C02, '入口不唯一，无法继续组件检查');
    checks.C03 = mkCheck(); failCheck(checks.C03, '入口不唯一');
    checks.C04 = mkCheck(); failCheck(checks.C04, '入口不唯一');
    checks.C06 = mkCheck(); checks.C06 = checkSha(pkg, html);
    checks.C07 = mkCheck(); const sc = compileInlineScripts(html); checks.C07 = sc.errors.length ? failCheck(checks.C07, sc.errors.join('；')) : passCheck(checks.C07, 'scripts=' + sc.count + '；syntaxErrors=0');
    checks.C08 = mkCheck(); const ext = externalDeps(d, html); checks.C08 = ext ? failCheck(checks.C08, 'external=' + ext) : passCheck(checks.C08, 'external=0');
    dom.window.close();
    return { id: pkg.id, name: pkg.name, file: path.basename(file), ok: false, checks, source, runtimeErrors: errors };
  }

  // 进入地图
  entry[0].click();
  await sleep(40);

  // C02 组件齐备
  checks.C02 = mkCheck();
  {
    const failures = [];
    const crumb = d.getElementById('kmCrumb');
    const fb = d.getElementById('kmFeedback');
    const lanes = d.querySelectorAll('.km-lane').length;
    const nodes = nodeList(d);
    if (!crumb) failures.push('缺 #kmCrumb');
    else if ((crumb.textContent || '').trim() !== '知识地图') failures.push('面包屑初始=' + JSON.stringify(crumb.textContent));
    if (!fb) failures.push('缺 #kmFeedback');
    else if (!(fb.getAttribute('aria-live') || '').trim()) failures.push('反馈条缺 aria-live');
    if (lanes !== pkg.lanes) failures.push('泳道=' + lanes + '，基线=' + pkg.lanes);
    if (!nodes.length) failures.push('节点=0');
    nodes.forEach((n, i) => {
      if (n.getAttribute('role') !== 'button') failures.push('node' + i + ' role');
      if (n.getAttribute('tabindex') !== '0') failures.push('node' + i + ' tabindex');
      if (!(n.getAttribute('aria-label') || '').trim()) failures.push('node' + i + ' aria-label');
      if (!(n.getAttribute('data-lane') || '').trim()) failures.push('node' + i + ' data-lane');
      const kd = n.getAttribute('onkeydown') || '';
      if (!/Enter/.test(kd) || !/' '/.test(kd)) failures.push('node' + i + ' keydown');
    });
    const filter = d.getElementById('kmFilter');
    if (pkg.filter) {
      if (!filter) failures.push('缺 #kmFilter');
      else {
        if (typeof w.kmFilterNodes === 'function') w.kmFilterNodes('zzz-no-match');
        else filter.value = 'zzz-no-match';
        const hidden = nodeList(d).filter(n => n.classList.contains('hide')).length;
        if (hidden !== nodes.length) failures.push('筛选后隐藏节点=' + hidden + '/' + nodes.length);
        const visibleLanes = Array.from(d.querySelectorAll('.km-lane')).filter(l => !l.classList.contains('hide')).length;
        if (visibleLanes !== 0) failures.push('筛选后可见泳道=' + visibleLanes);
        if (typeof w.kmFilterNodes === 'function') w.kmFilterNodes('');
        else filter.value = '';
        if (nodeList(d).filter(n => n.classList.contains('hide')).length !== 0) failures.push('清筛后仍有隐藏节点');
        filter.value = 'zzz-no-match';
        if (typeof w.kmFilterNodes === 'function') w.kmFilterNodes('zzz-no-match');
        d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        if (filter.value !== '') failures.push('Esc 未清空筛选');
        if (nodeList(d).filter(n => n.classList.contains('hide')).length !== 0) failures.push('Esc 后仍有隐藏节点');
      }
    } else if (filter) failures.push('无筛选台意外出现 #kmFilter');
    // 键盘 Enter / Space：首节点必须实际触发到基线目标视图（不只查 onkeydown 属性）
    let kbTargets = [];
    for (const key of ['Enter', ' ']) {
      entry[0].click();
      await sleep(10);
      const first = nodeList(d)[0];
      if (!first) { failures.push('键盘测试缺首节点'); break; }
      first.dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await sleep(10);
      const target = activeViews(d);
      kbTargets.push((key === ' ' ? 'Space' : key) + '→' + target);
      if (target !== pkg.firstTarget) failures.push('键盘 ' + key + ' 目标=' + target + '，基线=' + pkg.firstTarget);
    }
    checks.C02 = failures.length
      ? failCheck(checks.C02, failures.slice(0, 6).join('；'))
      : passCheck(checks.C02, 'crumb=1；feedback=1(aria-live)；lanes=' + lanes + '；nodes=' + nodes.length + '；a11y=ok；keyboard=' + kbTargets.join(' / ') + '；filter=' + (pkg.filter ? 'yes(no-match=全隐,Esc=清)' : 'none'));
  }

  // C03 节点数＝源条目数
  checks.C03 = mkCheck();
  {
    const nodes = nodeList(d);
    const count = d.getElementById('kmCount');
    const kmCount = count ? parseInt((count.textContent || '').replace(/[^0-9]/g, ''), 10) : NaN;
    const failures = [];
    if (!source.count) failures.push('源条目=0（未读到数据对象）');
    if (nodes.length !== source.count) failures.push('DOM节点=' + nodes.length + '，源条目=' + source.count);
    if (kmCount !== source.count) failures.push('#kmCount=' + (isNaN(kmCount) ? '—' : kmCount) + '，源条目=' + source.count);
    if (pkg.checkTotal) {
      const tt = d.getElementById('kmTotal');
      const total = tt ? parseInt((tt.textContent || '').replace(/[^0-9]/g, ''), 10) : NaN;
      if (total !== source.total) failures.push('#kmTotal=' + (isNaN(total) ? '—' : total) + '，源条数=' + source.total);
    }
    checks.C03 = failures.length
      ? failCheck(checks.C03, failures.join('；'))
      : passCheck(checks.C03, 'DOM=' + nodes.length + '；源=' + source.count + '（' + source.detail + '）' + (pkg.checkTotal ? '；总=' + source.total : ''));
  }

  // C04 逐节点下钻（click；首节点校验目标视图）
  checks.C04 = mkCheck();
  {
    const failures = [];
    const total = source.count;
    let clicked = 0;
    const firstTarget = pkg.firstTarget;
    for (let i = 0; i < total; i++) {
      entry[0].click();
      await sleep(10);
      const ns = nodeList(d);
      if (ns.length !== total) { failures.push('回图后节点=' + ns.length + '/' + total); break; }
      const n = ns[i];
      if (!n) { failures.push('第' + i + '节点缺失'); break; }
      try {
        n.click();
        clicked++;
      } catch (e) {
        failures.push('第' + i + '节点 throw: ' + e.message);
        continue;
      }
      const active = activeViews(d);
      if (i === 0 && firstTarget && active !== firstTarget) {
        failures.push('首节点目标=' + active + '，基线=' + firstTarget);
      }
      const sel = d.querySelectorAll('.km-node.sel').length;
      const fb = d.getElementById('kmFeedback');
      const crumb = d.getElementById('kmCrumb');
      if (!n.classList.contains('sel')) failures.push('第' + i + '节点未选中');
      if (sel !== 1) failures.push('第' + i + '节点选中数=' + sel);
      if (!/已下钻/.test(fb ? fb.textContent : '')) failures.push('第' + i + '节点无反馈');
      if (!/›/.test(crumb ? crumb.textContent : '')) failures.push('第' + i + '节点无面包屑');
    }
    if (errors.length) failures.push('jsdom 运行异常=' + errors.length);
    checks.C04 = failures.length
      ? failCheck(checks.C04, failures.slice(0, 6).join('；'))
      : passCheck(checks.C04, clicked + '/' + total + ' 点击可达；首目标=' + firstTarget);
  }

  // C06 数据字面量 SHA256
  checks.C06 = checkSha(pkg, html);

  // C07 语法零错
  checks.C07 = mkCheck();
  {
    const sc = compileInlineScripts(html);
    if (sc.errors.length) failCheck(checks.C07, sc.errors.slice(0, 3).join('；'));
    else passCheck(checks.C07, 'scripts=' + sc.count + '；syntaxErrors=0');
  }

  // C08 依赖为零
  checks.C08 = mkCheck();
  {
    const ext = externalDeps(d, html);
    if (ext) failCheck(checks.C08, 'external=' + ext);
    else passCheck(checks.C08, 'external=0');
  }

  const ok = Object.keys(checks).every(k => checks[k].status === 'PASS');
  const out = {
    id: pkg.id, name: pkg.name, file: path.basename(file), ok,
    defaultView: pkg.defaultView, source, checks, runtimeErrors: errors
  };
  dom.window.close();
  return out;
}

function checkSha(pkg, html) {
  const check = mkCheck();
  const lit = literalOf(html, pkg.dataVar);
  if (!lit) return failCheck(check, '未找到 var ' + pkg.dataVar + '=');
  const got = crypto.createHash('sha256').update(lit.text).digest('hex');
  const expected = SHA[pkg.id];
  if (got !== expected) return failCheck(check, 'sha256=' + got + '，基线=' + expected + '，chars=' + lit.chars);
  return passCheck(check, 'sha256=' + got + '，chars=' + lit.chars + '，与基线一致');
}

function main() {
  let files = [];
  if (ARGS.length === 0) files = walkHtml(process.cwd());
  else {
    for (const a of ARGS) {
      const p = path.resolve(a);
      if (!fs.existsSync(p)) { console.error('路径不存在：' + a); process.exit(4); }
      const st = fs.statSync(p);
      if (st.isDirectory()) files = files.concat(walkHtml(p));
      else if (st.isFile() && /\.html$/i.test(p)) files.push(p);
    }
  }
  files = Array.from(new Set(files.map(f => path.resolve(f))));
  const found = [];
  for (const f of files) {
    const html = fs.readFileSync(f, 'utf8');
    if (classify(html)) found.push(f);
  }
  found.sort((a, b) => {
    const ca = classify(fs.readFileSync(a, 'utf8'));
    const cb = classify(fs.readFileSync(b, 'utf8'));
    return (ca ? ca.id : '').localeCompare(cb ? cb.id : '');
  });

  if (!found.length) {
    console.error('未找到知识地图七壳（需要包含 var DATA/__GDATA_INLINE/MDATA/EDATA/CDATA/EA_INLINE/INLINE 之一）。');
    process.exit(4);
  }

  if (!JSON_MODE) {
    console.log('audit_map.js · 知识地图七壳机检');
    console.log('Node ' + process.version + ' / jsdom ' + require('jsdom/package.json').version);
    console.log('判据：CHK-MAP-C01~C08；节点数按运行时源数据实算');
    console.log('');
  }

  const results = [];
  (async () => {
    for (const f of found) {
      const r = await auditFile(f);
      if (!r) continue;
      results.push(r);
      if (JSON_MODE) continue;
      console.log(r.id + ' ' + r.name + '  ' + r.file);
      for (const k of ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08']) {
        const c = r.checks[k];
        console.log('  ' + k + ' ' + c.status + '  ' + c.detail);
      }
      console.log('  RESULT ' + (r.ok ? 'PASS' : 'FAIL'));
      console.log('');
    }
    const pass = results.filter(r => r.ok).length;
    const fail = results.length - pass;
    if (JSON_MODE) {
      console.log(JSON.stringify({ generatedAt: new Date().toISOString(), node: process.version, jsdom: require('jsdom/package.json').version, summary: { packages: results.length, pass, fail }, results }, null, 2));
    } else {
      console.log('SUMMARY ' + pass + '/' + results.length + ' PASS' + (fail ? '；' + fail + ' FAIL' : ''));
    }
    process.exit(fail ? 2 : 0);
  })().catch(e => {
    console.error('审计异常：' + e.stack);
    process.exit(2);
  });
}

main();
