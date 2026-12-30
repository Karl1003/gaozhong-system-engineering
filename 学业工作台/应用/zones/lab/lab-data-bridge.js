/* zones/lab/lab-data-bridge.js — 切片实验数据 ↔ 全真实验室（含 3D 内核）数据互通桥
 * 职责：① 只读聚合 localStorage 中全部 wb-lab-slice-*-v1 会话（已做/观测数/闭环结论/保存时间）；
 *       ② 记录全真实验室 3D 工位记入记录本的数据（wb-lab-3d-records-v1）；③ 提供按工位/学科汇总与页面状态条。
 * 边界：只读切片会话、只写自己的 records3D 键；不改切片、不改 3D 内核、不回填物理参数。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LabDataBridge = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var VERSION = '1.2.0';
  var RECORDS_KEY = 'wb-lab-3d-records-v1';
  var MODEL_SOURCES = ['model-kit', 'model-builder', 'lab-units', 'shuli-lab', 'shuli-adv'];
  var MODEL_LINKS = [
    { id: 'model-kit', label: '粒子积木 · 3D 球棍', href: '模型演示.html#kit' },
    { id: 'model-builder', label: '拼分子', href: '模型演示.html#build' },
    { id: 'lab-units', label: '最小单位组装', href: '模型演示.html' },
    { id: 'shuli-lab', label: '数理深潜 · 函数×运动', href: '数学演示.html#shuli' },
    { id: 'shuli-adv', label: '数理进阶 · 变换×追及', href: '数学演示.html#shuli-adv' }
  ];
  var SLICES = [
    { key: 'wb-lab-slice-wl-tape-speed-v1', id: 'wl-tape-speed', code: 'WL-01', title: '测量纸带的平均速度和瞬时速度', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-cart-acceleration-v1', id: 'wl-cart-acceleration', code: 'WL-02', title: '探究小车速度随时间变化', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-free-fall-v1', id: 'wl-free-fall', code: 'WL-03', title: '测自由落体加速度', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-spring-hooke-v1', id: 'wl-spring-hooke', code: 'WL-04', title: '弹簧弹力与形变量·胡克定律', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-friction-v1', id: 'wl-friction', code: 'WL-05', title: '滑动摩擦力', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-force-composition-v1', id: 'wl-force-composition', code: 'WL-06', title: '两个互成角度的力的合成', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-newton-second-v1', id: 'wl-newton-second', code: 'WL-07', title: '探究加速度与力、质量的关系', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-overweight-v1', id: 'wl-overweight', code: 'WL-08', title: '超重与失重', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-projectile-v1', id: 'wl-projectile', code: 'WL-09', title: '探究平抛运动的特点', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-centripetal-v1', id: 'wl-centripetal', code: 'WL-10', title: '探究向心力大小的表达式', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-mechanical-energy-v1', id: 'wl-mechanical-energy', code: 'WL-11', title: '验证机械能守恒定律', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-momentum-conservation-v1', id: 'wl-momentum-conservation', code: 'WL-16', title: '验证动量守恒定律', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-pendulum-g-v1', id: 'wl-pendulum-g', code: 'WL-17', title: '用单摆测量重力加速度', subject: 'WL', station: 'mech' },
    { key: 'wb-lab-slice-wl-capacitor-v1', id: 'wl-capacitor', code: 'WL-12', title: '电容器的电容', subject: 'WL', station: 'elec' },
    { key: 'wb-lab-slice-wl-resistivity-v1', id: 'wl-resistivity', code: 'WL-13', title: '导体电阻率的测量', subject: 'WL', station: 'elec' },
    { key: 'wb-lab-slice-wl-multimeter-v1', id: 'wl-multimeter', code: 'WL-14', title: '多用电表·欧姆挡测电阻', subject: 'WL', station: 'elec' },
    { key: 'wb-lab-slice-wl-emf-internal-v1', id: 'wl-emf-internal', code: 'WL-15', title: '电池电动势与内阻', subject: 'WL', station: 'elec' },
    { key: 'wb-lab-slice-wl-optics-refraction-v1', id: 'wl-optics-refraction', code: 'WL-18', title: '测量玻璃的折射率', subject: 'WL', station: 'optics' },
    { key: 'wb-lab-slice-wl-optics-doubleslit-v1', id: 'wl-optics-doubleslit', code: 'WL-19', title: '用双缝干涉测量光的波长', subject: 'WL', station: 'optics' },
    { key: 'wb-lab-slice-wl-electromag-induction-v1', id: 'wl-electromag-induction', code: 'WL-20', title: '电磁感应产生条件与感应电流方向', subject: 'WL', station: 'elec' },
    { key: 'wb-lab-slice-wl-electromag-transformer-v1', id: 'wl-electromag-transformer', code: 'WL-21', title: '变压器电压比与能量守恒', subject: 'WL', station: 'elec' },
    { key: 'wb-lab-slice-wl-sensor-control-v1', id: 'wl-sensor-control', code: 'WL-22', title: '传感器与自动控制', subject: 'WL', station: 'elec' },
    { key: 'wb-lab-slice-wl-gas-law-v1', id: 'wl-gas-law', code: 'WL-24', title: '气体定律与 p–V 图', subject: 'WL', station: 'thermal' },
    { key: 'wb-lab-slice-chem-titration-v1', id: 'chem-titration', code: 'HX', title: '酸碱滴定', subject: 'HX', station: 'bench' },
    { key: 'wb-lab-slice-bio-plasmolysis-v1', id: 'bio-plasmolysis', code: 'SW', title: '植物细胞质壁分离', subject: 'SW', station: 'micro' }
  ];
  var STATION_NAMES = { mech: '力学台（3D 工位 mech）', elec: '电学台（3D 工位 elec）', optics: '光学台（3D 工位 optics）', thermal: '热学台（3D 工位 thermal）', bench: '化学台（3D 工位 bench）', micro: '生物台（3D 工位 micro）' };
  var STATION_SUBJECT = { mech: 'phy', elec: 'phy', optics: 'phy', thermal: 'phy', bench: 'chem', micro: 'bio' };
  var SLICE_TAB = {
    'wl-tape-speed': 'wl-kinematics', 'wl-cart-acceleration': 'wl-kinematics', 'wl-free-fall': 'wl-kinematics',
    'wl-spring-hooke': 'wl-b2', 'wl-friction': 'wl-b2',
    'wl-force-composition': 'wl-b3', 'wl-newton-second': 'wl-b3', 'wl-overweight': 'wl-b3',
    'wl-projectile': 'wl-b4', 'wl-centripetal': 'wl-b4', 'wl-mechanical-energy': 'wl-b4',
    'wl-momentum-conservation': 'wl-b5', 'wl-pendulum-g': 'wl-b5',
    'wl-capacitor': 'wl-b6', 'wl-resistivity': 'wl-b6', 'wl-multimeter': 'wl-b6', 'wl-emf-internal': 'wl-b6',
    'wl-optics-refraction': 'wl-b7', 'wl-optics-doubleslit': 'wl-b7', 'wl-electromag-induction': 'wl-b7', 'wl-electromag-transformer': 'wl-b7',
    'wl-sensor-control': 'wl-b8', 'wl-gas-law': 'wl-b8'
  };
  var TAB_LABELS = { 'wl-kinematics': '纸带·匀变速', 'wl-b2': '弹簧·摩擦力', 'wl-b3': '力的合成·牛二·超失重', 'wl-b4': '平抛·向心力·机械能', 'wl-b5': '动量·单摆', 'wl-b6': '电容·电阻率·电表·电动势', 'wl-b7': '折射·双缝·电磁感应·变压器', 'wl-b8': '传感器·气体定律' };
  SLICES.forEach(function (e) {
    if (SLICE_TAB[e.id]) { e.href = '物理演示.html#' + SLICE_TAB[e.id]; e.tab = SLICE_TAB[e.id]; e.tabLabel = TAB_LABELS[e.tab] || e.tab; }
    else if (e.subject === 'HX') { e.href = '化学演示.html'; e.tab = 'chem'; e.tabLabel = '化学演示·滴定'; }
    else { e.href = '生物演示.html'; e.tab = 'bio'; e.tabLabel = '生物演示·质壁分离'; }
  });

  function defaultStorage() { return typeof localStorage !== 'undefined' ? localStorage : null; }
  function parse(raw) {
    if (raw == null) return null;
    try {
      var v = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (v && v.session) return { session: v.session, savedAt: v.savedAt || '' };
      if (v && v.state) return { session: v, savedAt: '' };
      return null;
    } catch (e) { return null; }
  }
  function readOne(storage, entry) {
    var st = storage || defaultStorage();
    var raw = null;
    try { raw = st ? st.getItem(entry.key) : null; } catch (e) { raw = null; }
    var p = parse(raw);
    if (!p) return { key: entry.key, id: entry.id, code: entry.code, title: entry.title, subject: entry.subject, station: entry.station, href: entry.href, tab: entry.tab, tabLabel: entry.tabLabel, status: 'empty', observations: 0, verdict: '', pass: null, savedAt: '' };
    var s = p.session, obs = Array.isArray(s.observations) ? s.observations.length : 0;
    var vd = s.closure && s.closure.verdict ? s.closure.verdict : null;
    return { key: entry.key, id: entry.id, code: entry.code, title: entry.title, subject: entry.subject, station: entry.station, href: entry.href, tab: entry.tab, tabLabel: entry.tabLabel, status: 'done', observations: obs,
      verdict: vd ? String(vd.code || '') : '', pass: vd ? !!vd.pass : null, savedAt: p.savedAt || '' };
  }
  function summarize(storage) {
    return SLICES.map(function (e) { return readOne(storage, e); });
  }
  function records3D(storage) {
    var st = storage || defaultStorage();
    var raw = null;
    try { raw = st ? st.getItem(RECORDS_KEY) : null; } catch (e) { raw = null; }
    if (!raw) return [];
    try { var a = JSON.parse(raw); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function record3D(payload, storage) {
    if (!payload) return [];
    var st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!st) return [];
    var a = records3D(st);
    a.unshift({ time: new Date().toISOString(), source: payload.source || 'fulllab', subject: payload.subject || '', stationId: payload.stationId || '', experiment: payload.experiment || '', summary: payload.summary || '' });
    if (a.length > 200) a.length = 200;
    try { st.setItem(RECORDS_KEY, JSON.stringify(a)); if (typeof window !== 'undefined' && typeof CustomEvent === 'function') { try { window.dispatchEvent(new CustomEvent('ldb:changed')); } catch (e) { /* ignore */ } } } catch (e) { /* ignore quota */ }
    return a;
  }
  function modelRecords(storage) {
    return records3D(storage).filter(function (r) { return MODEL_SOURCES.indexOf(r.source) >= 0; });
  }
  function snapshot(storage) {
    var items = summarize(storage), recs = records3D(storage), mrecs = modelRecords(storage), bySubject = {}, byStation = {}, bySource = {};
    recs.forEach(function (r) { var k = r.source || 'unknown'; bySource[k] = (bySource[k] || 0) + 1; });
    items.forEach(function (it) {
      bySubject[it.subject] = bySubject[it.subject] || { total: 0, done: 0, passed: 0 };
      bySubject[it.subject].total++; if (it.status === 'done') { bySubject[it.subject].done++; if (it.pass === true) bySubject[it.subject].passed++; }
      byStation[it.station] = byStation[it.station] || { total: 0, done: 0, passed: 0, latest: null };
      var bs = byStation[it.station]; bs.total++; if (it.status === 'done') { bs.done++; if (it.pass === true) bs.passed++; if (!bs.latest || String(it.savedAt) > String(bs.latest.savedAt)) bs.latest = it; }
    });
    var done = items.filter(function (x) { return x.status === 'done'; });
    return { version: VERSION, key: 'wb-lab-slice-*-v1', total: items.length, done: done.length, passed: done.filter(function (x) { return x.pass === true; }).length,
      observations: done.reduce(function (a, x) { return a + x.observations; }, 0), records3D: recs.length, recordsModel: mrecs.length, bySource: bySource,
      bySubject: bySubject, byStation: byStation, items: items, latestRecord3D: recs[0] || null, latestModelRecord: mrecs[0] || null };
  }
  function stationDigest(storage, stationId) {
    var sn = snapshot(storage), bs = sn.byStation[stationId] || { total: 0, done: 0, passed: 0, latest: null };
    var recs = records3D(storage).filter(function (r) { return r.stationId === stationId; });
    return { station: stationId, name: STATION_NAMES[stationId] || stationId, total: bs.total, done: bs.done, passed: bs.passed, latest: bs.latest,
      slices: sn.items.filter(function (x) { return x.station === stationId; }), records: recs, latestRecord: recs[0] || null };
  }
  function linkGroups(stationId, slices) {
    var seen = {}, out = [];
    slices.forEach(function (s) { if (!seen[s.href]) { seen[s.href] = 1; out.push({ href: s.href, label: s.tabLabel || s.code }); } });
    return out;
  }
  function verdictBadge(it) {
    if (!it || it.status !== 'done') return '未做';
    return (it.verdict || '已做') + (it.pass === true ? ' ✅' : it.pass === false ? ' ⚠️' : '');
  }
  function stationPanelHtml(stationId, storage) {
    if (!STATION_NAMES[stationId]) return '';
    var d = stationDigest(storage, stationId), sn = snapshot(storage);
    if (!d.total) return '';
    var groups = linkGroups(stationId, d.slices);
    var links = groups.map(function (g) { return '<a href="' + esc(g.href) + '" class="btn small" style="text-decoration:none;font-size:11px">切片：' + esc(g.label) + '</a>'; }).join(' ');
    var rows = d.slices.map(function (it) {
      return '<li style="margin:1px 0"><a href="' + esc(it.href) + '" style="color:inherit">' + esc(it.code + ' ' + it.title) + '</a> — ' + esc(verdictBadge(it)) + (it.status === 'done' ? ' · 观测 ' + it.observations : '') + '</li>';
    }).join('');
    var latestSlice = d.latest
      ? '<div data-ldb="station-latest-slice">最近切片：<b>' + esc(d.latest.code + ' ' + d.latest.title) + '</b> · ' + esc(verdictBadge(d.latest)) + '（观测 ' + d.latest.observations + '）</div>'
      : '<div data-ldb="station-latest-slice">最近切片：本工位对应切片尚未做</div>';
    var latestRec = d.latestRecord
      ? '<div data-ldb="station-latest-record">最近 3D 记录：' + esc(String(d.latestRecord.time || '').slice(0, 19).replace('T', ' ')) + ' · ' + esc(d.latestRecord.experiment) + (d.latestRecord.summary ? '：' + esc(d.latestRecord.summary) : '') + '</div>'
      : '<div data-ldb="station-latest-record">最近 3D 记录：本工位在 3D 里还没有记录（在面板点「记入记录本」后会出现在这里，并同步到物理演示页）</div>';
    var compare = (d.latest && d.latestRecord)
      ? '<div data-ldb="station-compare" style="margin-top:4px;padding:4px 8px;border-left:2px solid #f0b35a;background:rgba(240,179,90,.08)">互鉴对照：3D 测得「' + esc(String(d.latestRecord.summary || d.latestRecord.experiment).slice(0, 90)) + '」｜切片闭环「' + esc(verdictBadge(d.latest)) + '」——两边各自保留原始数据，只读互照，不互相覆盖。</div>'
      : '';
    return '<div data-ldb="station-panel" style="margin-top:12px;padding:10px 12px;border:1px solid rgba(120,200,220,.28);border-radius:8px;background:rgba(10,30,40,.55);font-size:12px;line-height:1.7;color:#d7edf2">' +
      '<div style="margin-bottom:2px"><strong style="color:#7fe0d0">切片 ↔ 全真实验室 · 数据互鉴</strong></div>' +
      '<div data-ldb="station-summary" style="color:#b6d5dc">对应切片已做 ' + d.done + '/' + d.total + '（通过 ' + d.passed + '）· 本工位 3D 记录 ' + d.records.length + ' 条</div>' +
      latestSlice + latestRec + compare +
      '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">' + links + '</div>' +
      '<details style="margin-top:4px"><summary style="cursor:pointer">本工位切片清单（' + d.total + ' 张，点条目直达）</summary><ul style="margin:4px 0;padding-left:18px">' + rows + '</ul></details>' +
      '<div style="margin-top:4px;font-size:11px;color:#8fb0b8">全库切片进度 ' + sn.done + '/' + sn.total + ' · 全库 3D 记录 ' + sn.records3D + ' 条</div></div>';
  }
  function mountStationPanel(host, stationId, storage) {
    if (!host) return null;
    var render = function () {
      var html = stationPanelHtml(stationId, storage);
      host.innerHTML = html;
      host.style.display = html ? '' : 'none';
    };
    host.__ldbRender = render;
    if (typeof window !== 'undefined' && !host.__ldbBound) {
      host.__ldbBound = true;
      window.addEventListener('ldb:changed', function () { if (host.isConnected && host.__ldbRender) { try { host.__ldbRender(); } catch (e) { /* ignore */ } } });
    }
    render();
    return host;
  }
  function open3DStation(stationId) {
    var subject = STATION_SUBJECT[stationId];
    var api = typeof window !== 'undefined' ? window.FullLabFP3D : null;
    if (!subject || !api || typeof api.open !== 'function') return false;
    try {
      var st = typeof api.state === 'function' ? api.state() : null;
      if (!st || !st.open || st.subject !== subject) api.open(subject);
      return api.openStation(stationId) !== false;
    } catch (e) { return false; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function barText(sn) {
    var latest = '';
    if (sn.latestRecord3D) latest = ' · 最近全真记录：' + sn.latestRecord3D.experiment;
    else { var d = sn.items.filter(function (x) { return x.status === 'done'; }); if (d.length) latest = ' · 最近切片：' + d[d.length - 1].code + ' ' + d[d.length - 1].title + (d[d.length - 1].verdict ? '（' + d[d.length - 1].verdict + '）' : ''); }
    return '数据互通：切片已做 ' + sn.done + '/' + sn.total + '（闭环通过 ' + sn.passed + '）· 累计观测 ' + sn.observations + ' · 全真 3D 实验记录 ' + sn.records3D + ' 条' + latest;
  }
  function recordRows(recs, limit) {
    if (!recs.length) return '<li class="note">还没有 3D 工位记入记录本的数据（在 3D 内核或全真面板里点「记入记录本」后这里会出现）</li>';
    return recs.slice(0, limit || 5).map(function (r) { return '<li>' + esc(String(r.time || '').slice(0, 19).replace('T', ' ')) + ' · ' + esc(r.subject) + '/' + esc(r.stationId) + ' · ' + esc(r.experiment) + '：' + esc(r.summary) + '</li>'; }).join('');
  }
  function sliceRows(items) {
    return items.map(function (it) {
      return '<li data-ldb-slice="' + esc(it.id) + '" style="margin:1px 0"><a href="' + esc(it.href) + '" style="color:inherit">' + esc(it.code + ' ' + it.title) + '</a> — ' + esc(verdictBadge(it)) + (it.status === 'done' ? ' · 观测 ' + it.observations : '') + '</li>';
    }).join('');
  }
  function renderPhysicsBar(storage, host) {
    if (!host) return;
    var sn = snapshot(storage), recs = records3D(storage);
    var html = '<div class="card" data-ldb="phy-bar" style="padding:10px 14px;margin:0 0 12px;font-size:13px">' +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
      '<strong style="color:var(--accent,#0a7a72)">切片 ↔ 全真实验室</strong><span data-ldb="phy-text" style="flex:1;min-width:240px">' + esc(barText(sn)) + '</span>' +
      '<button type="button" class="btn small" data-ldb="refresh">刷新</button><a class="btn small" href="全真实验室.html" style="text-decoration:none">去全真实验室</a></div>' +
      '<div style="margin-top:4px;font-size:12px;color:#5f7f86;display:flex;gap:8px;flex-wrap:wrap">' +
      '<details data-ldb="phy-slices" style="flex:1;min-width:240px"><summary style="cursor:pointer">切片清单（' + sn.done + '/' + sn.total + ' 已做，点条目直达对应 tab）</summary><ul style="margin:4px 0;padding-left:18px;columns:2;column-gap:18px">' + sliceRows(sn.items) + '</ul></details>' +
      '<details data-ldb="phy-records" style="flex:1;min-width:220px"><summary style="cursor:pointer">全真 3D 实验记录（' + recs.length + ' 条）</summary><ul style="margin:4px 0;padding-left:18px">' + recordRows(recs, 8) + '</ul></details></div></div>';
    host.innerHTML = html;
    host.querySelector('[data-ldb="refresh"]').addEventListener('click', function () { renderPhysicsBar(storage, host); });
  }
  function renderFullLabBar(storage, host) {
    if (!host) return;
    var sn = snapshot(storage), order = ['mech', 'elec', 'optics', 'thermal', 'bench', 'micro'];
    var recs = records3D(storage);
    var rows = order.map(function (id) {
      var bs = sn.byStation[id] || { total: 0, done: 0, passed: 0, latest: null };
      var recN = recs.filter(function (r) { return r.stationId === id; }).length;
      var items = sn.items.filter(function (x) { return x.station === id; });
      var goHref = bs.latest && bs.latest.href ? bs.latest.href : (items[0] ? items[0].href : '');
      var tail = bs.latest ? ' · 最近 ' + bs.latest.code + ' ' + bs.latest.verdict + (bs.latest.pass === true ? ' ✅' : bs.latest.pass === false ? ' ⚠️' : '') : ' · 未做';
      var btns = '<button type="button" class="btn small" data-ldb-open3d="' + id + '" style="font-size:11px;padding:1px 7px;margin-left:6px">进 3D 工位</button>' +
        (goHref ? '<a class="btn small" href="' + esc(goHref) + '" style="font-size:11px;padding:1px 7px;margin-left:4px;text-decoration:none">对应切片</a>' : '');
      return '<li data-ldb-station="' + id + '" style="margin:2px 0"><b>' + esc(STATION_NAMES[id]) + '</b>：对应切片已做 ' + bs.done + '/' + bs.total + '（通过 ' + bs.passed + '）' + esc(tail) + ' · 3D 实验记录 ' + recN + ' 条' + btns + '</li>';
    }).join('');
    var recHtml = recordRows(recs, 5);
    var sliceHtml = sliceRows(sn.items);
    host.innerHTML = '<section class="card" data-ldb="fulllab-bar" style="padding:12px 16px;margin:12px 0">' +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong style="color:var(--accent,#0a7a72)">切片 ↔ 全真实验室 · 数据互通</strong>' +
      '<span data-ldb="fulllab-text" style="flex:1;min-width:220px">' + esc(barText(sn)) + '</span><button type="button" class="btn small" data-ldb="refresh">刷新</button><a class="btn small" href="物理演示.html" style="text-decoration:none">去物理演示·切片</a></div>' +
      '<ul style="margin:8px 0 4px;padding-left:18px;font-size:12.5px;line-height:1.8">' + rows + '</ul>' +
      '<details data-ldb="fulllab-slices" style="font-size:12px;color:#5f7f86;margin:4px 0"><summary style="cursor:pointer">全部切片清单（' + sn.done + '/' + sn.total + ' 已做，点条目直达）</summary><ul style="margin:4px 0;padding-left:18px;columns:2;column-gap:18px">' + sliceHtml + '</ul></details>' +
      '<details data-ldb="fulllab-records" style="font-size:12px;color:#5f7f86"><summary style="cursor:pointer">全真 3D 工位记录（' + recs.length + ' 条）</summary><ul style="margin:6px 0;padding-left:18px">' + recHtml + '</ul></details></section>';
    host.querySelector('[data-ldb="refresh"]').addEventListener('click', function () { renderFullLabBar(storage, host); });
    host.onclick = function (e) {
      var b = e.target.closest && e.target.closest('[data-ldb-open3d]');
      if (b) { open3DStation(b.getAttribute('data-ldb-open3d')); }
    };
  }
  function modelBarText(sn) {
    var latest = sn.latestModelRecord ? ' · 最近模型记录：' + sn.latestModelRecord.experiment : ' · 还没有模型演示记录（在粒子积木/拼分子/单位组装/数理深潜保存后会写入）';
    return '模型演示记录 ' + sn.recordsModel + ' 条 · 切片已做 ' + sn.done + '/' + sn.total + '（通过 ' + sn.passed + '）· 全真 3D 记录 ' + sn.records3D + ' 条' + latest;
  }
  function modelBarHtml(storage) {
    var sn = snapshot(storage), mrecs = modelRecords(storage), recs = records3D(storage);
    var links = MODEL_LINKS.map(function (m) { return '<a href="' + esc(m.href) + '" class="btn small" style="text-decoration:none;font-size:11px">' + esc(m.label) + '</a>'; }).join(' ');
    return '<div class="card" data-ldb="model-bar" style="padding:10px 14px;margin:0 0 12px;font-size:13px">' +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong style="color:var(--accent,#0a7a72)">模型演示 ↔ 全真实验室 · 数据互鉴</strong>' +
      '<span data-ldb="model-text" style="flex:1;min-width:220px">' + esc(modelBarText(sn)) + '</span>' +
      '<button type="button" class="btn small" data-ldb="refresh">刷新</button><a class="btn small" href="全真实验室.html" style="text-decoration:none">去全真实验室</a><a class="btn small" href="模型演示.html" style="text-decoration:none">打开模型演示</a></div>' +
      '<div style="margin-top:4px;font-size:12px;color:#5f7f86;display:flex;gap:8px;flex-wrap:wrap">' +
      '<details data-ldb="model-records" style="flex:1;min-width:240px"><summary style="cursor:pointer">模型演示记录（' + mrecs.length + ' 条，来自粒子积木/拼分子/单位组装/数理）</summary><ul style="margin:4px 0;padding-left:18px">' + recordRows(mrecs, 8) + '</ul></details>' +
      '<details data-ldb="model-3d-records" style="flex:1;min-width:220px"><summary style="cursor:pointer">全真 3D 实验记录（' + recs.length + ' 条）</summary><ul style="margin:4px 0;padding-left:18px">' + recordRows(recs, 5) + '</ul></details></div>' +
      '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">' + links + '</div></div>';
  }
  function renderModelBar(storage, host) {
    if (!host) return;
    host.innerHTML = modelBarHtml(storage);
    host.querySelector('[data-ldb="refresh"]').addEventListener('click', function () { renderModelBar(storage, host); });
  }
  function mount(storage) {
    if (typeof document === 'undefined') return null;
    var st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    var page = ''; try { page = decodeURIComponent(String(location.pathname || '')); } catch (e) { page = String(location.pathname || ''); }
    if (/物理演示\.html$/.test(page) && !document.querySelector('[data-ldb="host-phy"]')) {
      var head = document.querySelector('.page-head') || document.querySelector('main') || document.body;
      var host = document.createElement('div'); host.setAttribute('data-ldb', 'host-phy');
      if (head.parentNode) head.parentNode.insertBefore(host, head.nextSibling); else document.body.appendChild(host);
      var render = function () { renderPhysicsBar(st, host); }; render();
      window.addEventListener('ldb:changed', function () { try { render(); } catch (e) { /* ignore */ } });
      setInterval(render, 2000);
      return host;
    }
    if (/全真实验室\.html$/.test(page) && !document.querySelector('[data-ldb="host-fulllab"]')) {
      var grid = document.querySelector('.fl-grid') || document.querySelector('.fl-main') || document.body;
      var host2 = document.createElement('div'); host2.setAttribute('data-ldb', 'host-fulllab');
      grid.parentNode.insertBefore(host2, grid);
      var render2 = function () { renderFullLabBar(st, host2); }; render2();
      window.addEventListener('ldb:changed', function () { try { render2(); } catch (e) { /* ignore */ } });
      setInterval(render2, 2000);
      return host2;
    }
    if (/(模型演示|数学演示|化学演示|生物演示)\.html$/.test(page) && !document.querySelector('[data-ldb="host-model"]')) {
      var head3 = document.querySelector('.page-head') || document.querySelector('main') || document.body;
      var host3 = document.createElement('div'); host3.setAttribute('data-ldb', 'host-model');
      if (head3.parentNode) head3.parentNode.insertBefore(host3, head3.nextSibling); else document.body.appendChild(host3);
      var render3 = function () { renderModelBar(st, host3); }; render3();
      window.addEventListener('ldb:changed', function () { try { render3(); } catch (e) { /* ignore */ } });
      setInterval(render3, 2000);
      return host3;
    }
    return null;
  }
  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { mount(); });
    else setTimeout(function () { mount(); }, 0);
    window.addEventListener('storage', function () { mount(); });
  }
  return { VERSION: VERSION, RECORDS_KEY: RECORDS_KEY, MODEL_SOURCES: MODEL_SOURCES, MODEL_LINKS: MODEL_LINKS, SLICES: SLICES, STATION_NAMES: STATION_NAMES, STATION_SUBJECT: STATION_SUBJECT, SLICE_TAB: SLICE_TAB, TAB_LABELS: TAB_LABELS, readOne: readOne, summarize: summarize, records3D: records3D, modelRecords: modelRecords, record3D: record3D, snapshot: snapshot, stationDigest: stationDigest, linkGroups: linkGroups, stationPanelHtml: stationPanelHtml, mountStationPanel: mountStationPanel, open3DStation: open3DStation, mount: mount, barText: barText, modelBarText: modelBarText, modelBarHtml: modelBarHtml, renderModelBar: renderModelBar };
});