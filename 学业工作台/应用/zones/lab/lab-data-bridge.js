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
  var VERSION = '1.24.0';
  var RECORDS_KEY = 'wb-lab-3d-records-v1';
  var MODEL_SOURCES = ['model-kit', 'model-builder', 'lab-units', 'shuli-lab', 'shuli-adv'];
  var SOURCE_LABELS = { 'model-kit': '粒子积木', 'model-builder': '拼分子', 'lab-units': '单位组装', 'shuli-lab': '数理深潜', 'shuli-adv': '数理进阶', 'chem-electrochem': '电化学演示', 'chem-oxid': '乙醇催化氧化', 'phy-friction': '静摩擦力', 'phy-newton3': '作用力与反作用力', 'phy-newton-tube': '牛顿管落体', 'phy-lens': '凸透镜成像', 'phy-em': '电磁感应', 'phy-lenz': '楞次定律', 'phy-osc': '电磁振荡', 'phy-comm': '无线电发射与接收', 'phy-cyclo': '回旋加速器', 'phy-selector': '速度选择器', 'phy-sensor': '传感器', 'phy-resonance': '阻抗与谐振', 'phy-spectrum': '电磁波谱', 'phy-mass': '质谱仪', 'phy-ampere': '安培力', 'phy-ac': '交变电流', 'phy-transformer': '变压器与输电', 'full-lab-fp': '演示实验室 2.5D', 'fulllab': '全真 3D', '3d-core': '3D 内核', 'math-lab': '数学演示' };
  var SOURCE_COLORS = { 'model-kit': '#4aa8ff', 'model-builder': '#35c2a0', 'lab-units': '#f0b35a', 'shuli-lab': '#a98bff', 'shuli-adv': '#ff8a8a', 'chem-electrochem': '#e07a5f', 'chem-oxid': '#f97316', 'phy-friction': '#fb923c', 'phy-newton3': '#c084fc', 'phy-newton-tube': '#60a5fa', 'phy-lens': '#e879f9', 'phy-em': '#38bdf8', 'phy-lenz': '#f472b6', 'phy-osc': '#a78bfa', 'phy-comm': '#84cc16', 'phy-cyclo': '#f472b6', 'phy-selector': '#14b8a6', 'phy-sensor': '#facc15', 'phy-resonance': '#a78bfa', 'phy-spectrum': '#ec4899', 'phy-mass': '#60a5fa', 'phy-ampere': '#fb923c', 'phy-ac': '#22d3ee', 'phy-transformer': '#f59e0b', 'full-lab-fp': '#7fe0d0', 'fulllab': '#5fd38d', '3d-core': '#9fb6c9', 'math-lab': '#2dd4bf' };
  var SUBJECT_LABELS = { chem: '化学', phy: '物理', bio: '生物', SX: '数学', WL: '物理', HX: '化学', SW: '生物', math: '数学' };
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
  var STATION_NAMES = { mech: '力学实验区（气垫导轨）', elec: '电磁学实验区（直流电路）', optics: '光学平台（双缝/干涉/偏振）', thermal: '热学实验区（量热器）', bench: '岛式中央实验台（化学混合）', micro: '显微镜室（镜检）' };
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
  function sourceLabel(source) { return SOURCE_LABELS[source] || source || '未知来源'; }
  function subjectLabel(subject) { return SUBJECT_LABELS[subject] || subject || '未分科'; }
  function countBy(recs, field) {
    var out = {};
    (recs || []).forEach(function (r) { var k = r[field] || 'unknown'; out[k] = (out[k] || 0) + 1; });
    return out;
  }
  function subjectOrderKey(k) { var i = ['chem', 'bio', 'phy', 'SX'].indexOf(k); return i < 0 ? 99 : i; }
  function orderedSubjectKeys(obj) {
    return Object.keys(obj).sort(function (a, b) { var d = subjectOrderKey(a) - subjectOrderKey(b); return d || (a < b ? -1 : a > b ? 1 : 0); });
  }
  function recordChartHtml(recs, opts) {
    var o = opts || {}, list = recs || [];
    if (!list.length) return '<div data-ldb="record-chart" style="font-size:11.5px;color:#8fb0b8;margin:4px 0">暂无记录可统计</div>';
    var counts = countBy(list, 'source'), keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    var total = list.length;
    function sourceRow(k, n, denom, attr) {
      var pct = Math.round(n / denom * 100), col = SOURCE_COLORS[k] || '#7fb6c9';
      return '<div ' + attr + '="' + esc(k) + '" data-count="' + n + '" style="display:flex;align-items:center;gap:6px;margin:2px 0">' +
        '<span style="width:76px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(sourceLabel(k)) + '</span>' +
        '<span style="flex:1;min-width:70px;height:8px;background:rgba(120,180,200,.16);border-radius:4px;overflow:hidden"><i style="display:block;height:8px;width:' + pct + '%;background:' + col + ';border-radius:4px"></i></span>' +
        '<b style="width:24px;text-align:right">' + n + '</b></div>';
    }
    var rows = keys.map(function (k) { return sourceRow(k, counts[k], total, 'data-ldb-chart-row'); }).join('');
    var subj = ''; if (o.withSubject) {
      var groups = {};
      list.forEach(function (r) { var s = r.subject || 'unknown'; (groups[s] = groups[s] || []).push(r); });
      var sKeys = orderedSubjectKeys(groups);
      var shortSummary = '<div data-ldb-subject-summary style="margin-top:3px;color:#8fb0b8">学科分布：' + sKeys.map(function (k) { return subjectLabel(k) + ' ' + groups[k].length; }).join(' · ') + '</div>';
      var subjectColor = { chem: '#35c2a0', bio: '#7fd18b', phy: '#4aa8ff', SX: '#a98bff' };
      var grouped = sKeys.map(function (s) {
        var sl = groups[s], sc = countBy(sl, 'source');
        var sk = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a]; });
        return '<div data-ldb-chart-subject="' + esc(s) + '" data-count="' + sl.length + '" style="margin:3px 0;padding:3px 6px;border-left:2px solid ' + (subjectColor[s] || '#7fb6c9') + ';background:rgba(120,180,200,.05)">' +
          '<div style="font-weight:600;color:#b9d3dd">' + esc(subjectLabel(s)) + ' <span style="font-weight:400;color:#8fb0b8">' + sl.length + ' 条</span></div>' +
          sk.map(function (k) { return sourceRow(k, sc[k], sl.length, 'data-ldb-chart-srow'); }).join('') + '</div>';
      }).join('');
      subj = '<div data-ldb-chart-subjects="1" style="margin-top:5px"><div style="color:#8fb0b8;margin-bottom:2px">按学科分组</div>' + grouped + '</div>' + shortSummary;
    }
    return '<div data-ldb="record-chart" data-total="' + total + '" style="font-size:11.5px;margin:4px 0 6px">' +
      '<div style="color:#8fb0b8;margin-bottom:2px">' + (o.title ? esc(o.title) + ' · ' : '') + '来源分布（共 ' + total + ' 条）</div>' + rows + subj + '</div>';
  }
  function modelRecordHref(r) {
    if (!r) return '';
    if (r.source === 'model-kit') {
      var s = String(r.experiment || '');
      if (/NaCl/i.test(s)) return '模型演示.html#kit-nacl';
      if (/CsCl/i.test(s)) return '模型演示.html#kit-cscl';
      if (/H₂O|H2O|水分子/.test(s)) return '模型演示.html#kit-h2o';
      return '模型演示.html#kit';
    }
    var map = { 'model-builder': '模型演示.html#build', 'lab-units': '模型演示.html#units', 'shuli-lab': '数学演示.html#shuli', 'shuli-adv': '数学演示.html#shuli-adv' };
    return map[r.source] || '';
  }
  function filterRecords(recs, opts) {
    var o = opts || {}, src = o.source || 'all', st = o.station || 'all';
    return (recs || []).filter(function (r) {
      var okSource = src === 'all' || (src === 'model' ? MODEL_SOURCES.indexOf(r.source) >= 0 : r.source === src);
      var okStation = st === 'all' || r.stationId === st;
      return okSource && okStation;
    });
  }
  function stationDeepLink(stationId) { return STATION_NAMES[stationId] ? '全真实验室.html#station-' + stationId : '全真实验室.html'; }
  function snapshot(storage) {
    var items = summarize(storage), recs = records3D(storage), mrecs = modelRecords(storage), bySubject = {}, byStation = {}, bySource = {};
    recs.forEach(function (r) { var k = r.source || 'unknown'; bySource[k] = (bySource[k] || 0) + 1; });
    var recordsBySubject = countBy(recs, 'subject'), modelBySubject = countBy(mrecs, 'subject');
    items.forEach(function (it) {
      bySubject[it.subject] = bySubject[it.subject] || { total: 0, done: 0, passed: 0 };
      bySubject[it.subject].total++; if (it.status === 'done') { bySubject[it.subject].done++; if (it.pass === true) bySubject[it.subject].passed++; }
      byStation[it.station] = byStation[it.station] || { total: 0, done: 0, passed: 0, latest: null };
      var bs = byStation[it.station]; bs.total++; if (it.status === 'done') { bs.done++; if (it.pass === true) bs.passed++; if (!bs.latest || String(it.savedAt) > String(bs.latest.savedAt)) bs.latest = it; }
    });
    var done = items.filter(function (x) { return x.status === 'done'; });
    return { version: VERSION, key: 'wb-lab-slice-*-v1', total: items.length, done: done.length, passed: done.filter(function (x) { return x.pass === true; }).length,
      observations: done.reduce(function (a, x) { return a + x.observations; }, 0), records3D: recs.length, recordsModel: mrecs.length, bySource: bySource,
      recordsBySubject: recordsBySubject, modelBySubject: modelBySubject,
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
      ? '<div data-ldb="station-latest-record">最近 3D 记录：' + esc(sourceLabel(d.latestRecord.source)) + ' · ' + esc(String(d.latestRecord.time || '').slice(0, 19).replace('T', ' ')) + ' · ' + esc(d.latestRecord.experiment) + (d.latestRecord.summary ? '：' + esc(d.latestRecord.summary) : '') + '</div>'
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
  function recordRows(recs, limit, withStationLink) {
    if (!recs.length) return '<li class="note">还没有 3D 工位记入记录本的数据（在 3D 内核或全真面板里点「记入记录本」后这里会出现）</li>';
    return recs.slice(0, limit || 5).map(function (r) {
      var station = r.stationId ? ' · ' + esc(STATION_NAMES[r.stationId] || r.stationId) : '';
      var link = withStationLink && r.stationId && STATION_NAMES[r.stationId]
        ? ' <a href="' + esc(stationDeepLink(r.stationId)) + '" style="color:inherit;font-size:11px">回链全真工位</a>' : '';
      return '<li><span data-ldb-source="' + esc(r.source || 'unknown') + '">' + esc(sourceLabel(r.source)) + '</span> · ' + esc(String(r.time || '').slice(0, 19).replace('T', ' ')) + ' · ' + esc(r.subject) + '/' + esc(r.stationId) + station + ' · ' + esc(r.experiment) + '：' + esc(r.summary) + link + '</li>';
    }).join('');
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
  function optionsHtml(pairs, current) {
    return pairs.map(function (p) { return '<option value="' + esc(p[0]) + '"' + (String(current) === String(p[0]) ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('');
  }
  function renderFullLabBar(storage, host) {
    if (!host) return;
    var sn = snapshot(storage), order = ['mech', 'elec', 'optics', 'thermal', 'bench', 'micro'];
    var recs = records3D(storage);
    var flt = host.__ldbFilter || (host.__ldbFilter = { source: 'all', station: 'all' });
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
    var sliceHtml = sliceRows(sn.items);
    var sourceKeys = [];
    recs.forEach(function (r) { var k = r.source || 'unknown'; if (sourceKeys.indexOf(k) < 0) sourceKeys.push(k); });
    var sourcePairs = [['all', '全部来源'], ['model', '全部模型来源']].concat(sourceKeys.map(function (k) { return [k, sourceLabel(k)]; }));
    var stationPairs = [['all', '全部工位']].concat(order.map(function (id) { return [id, STATION_NAMES[id].split('（')[0]]; }));
    var shown = filterRecords(recs, flt);
    host.innerHTML = '<section class="card" data-ldb="fulllab-bar" style="padding:12px 16px;margin:12px 0">' +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong style="color:var(--accent,#0a7a72)">切片 ↔ 全真实验室 · 数据互通</strong>' +
      '<span data-ldb="fulllab-text" style="flex:1;min-width:220px">' + esc(barText(sn)) + '</span><button type="button" class="btn small" data-ldb="refresh">刷新</button><a class="btn small" href="物理演示.html" style="text-decoration:none">去物理演示·切片</a></div>' +
      '<ul style="margin:8px 0 4px;padding-left:18px;font-size:12.5px;line-height:1.8">' + rows + '</ul>' +
      '<details data-ldb="fulllab-slices" style="font-size:12px;color:#5f7f86;margin:4px 0"><summary style="cursor:pointer">全部切片清单（' + sn.done + '/' + sn.total + ' 已做，点条目直达）</summary><ul style="margin:4px 0;padding-left:18px;columns:2;column-gap:18px">' + sliceHtml + '</ul></details>' +
      '<details data-ldb="fulllab-records" style="font-size:12px;color:#5f7f86"><summary style="cursor:pointer">全真 3D 工位记录（<span data-ldb-rec-total>' + recs.length + '</span> 条）</summary>' +
      '<div data-ldb="fulllab-chart-wrap" style="margin-top:6px">' + recordChartHtml(recs, { title: '全部记录', withSubject: true }) + '</div>' +
      '<div data-ldb-rec-filters style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0">' +
      '<label>来源 <select data-ldb-filter-source>' + optionsHtml(sourcePairs, flt.source) + '</select></label>' +
      '<label>工位 <select data-ldb-filter-station>' + optionsHtml(stationPairs, flt.station) + '</select></label>' +
      '<span>显示 <b data-ldb-rec-shown>' + shown.length + '</b> 条</span></div>' +
      '<ul data-ldb-rec-list style="margin:6px 0;padding-left:18px">' + recordRows(shown, 20, false) + '</ul></details></section>';
    host.querySelector('[data-ldb="refresh"]').addEventListener('click', function () { renderFullLabBar(storage, host); });
    var selS = host.querySelector('[data-ldb-filter-source]'), selT = host.querySelector('[data-ldb-filter-station]');
    var applyFilter = function () {
      flt.source = selS ? selS.value : 'all'; flt.station = selT ? selT.value : 'all';
      var list = filterRecords(recs, flt);
      var ul = host.querySelector('[data-ldb-rec-list]'), cnt = host.querySelector('[data-ldb-rec-shown]');
      if (ul) ul.innerHTML = recordRows(list, 20, false);
      if (cnt) cnt.textContent = String(list.length);
    };
    if (selS) selS.addEventListener('change', applyFilter);
    if (selT) selT.addEventListener('change', applyFilter);
    host.onclick = function (e) {
      var b = e.target.closest && e.target.closest('[data-ldb-open3d]');
      if (b) { open3DStation(b.getAttribute('data-ldb-open3d')); }
    };
  }
  function modelBarText(sn) {
    var latest = sn.latestModelRecord ? ' · 最近模型记录：' + sn.latestModelRecord.experiment : ' · 还没有模型演示记录（在粒子积木/拼分子/单位组装/数理深潜保存后会写入）';
    return '模型演示记录 ' + sn.recordsModel + ' 条 · 切片已做 ' + sn.done + '/' + sn.total + '（通过 ' + sn.passed + '）· 全真 3D 记录 ' + sn.records3D + ' 条' + latest;
  }
  function latestModelLinkHtml(sn) {
    var r = sn.latestModelRecord;
    if (!r) return '';
    var href = modelRecordHref(r) || '模型演示.html';
    return '<div data-ldb="model-latest" style="margin-top:5px;padding:5px 8px;border:1px solid rgba(120,180,200,.22);border-radius:8px;background:rgba(120,180,200,.06)">最近模型直达：<a href="' + esc(href) + '" data-ldb="model-latest-link" style="color:var(--accent,#4aa8ff);font-weight:600">' + esc(r.experiment || '最近模型记录') + '</a> <span style="color:#8fb0b8">· ' + esc(sourceLabel(r.source)) + ' · ' + esc(subjectLabel(r.subject)) + '</span> <a href="' + esc(href) + '" class="btn small" style="text-decoration:none;font-size:11px;margin-left:4px">回到该演示</a></div>';
  }
  function modelBarHtml(storage) {
    var sn = snapshot(storage), mrecs = modelRecords(storage), recs = records3D(storage);
    var links = MODEL_LINKS.map(function (m) { return '<a href="' + esc(m.href) + '" class="btn small" style="text-decoration:none;font-size:11px">' + esc(m.label) + '</a>'; }).join(' ');
    var srcCounts = MODEL_SOURCES.filter(function (k) { return sn.bySource[k]; }).map(function (k) { return sourceLabel(k) + ' ' + sn.bySource[k]; }).join(' · ');
    var otherRecs = recs.filter(function (r) { return MODEL_SOURCES.indexOf(r.source) < 0; });
    var otherLabels = [];
    otherRecs.forEach(function (r) { var l = sourceLabel(r.source); if (otherLabels.indexOf(l) < 0) otherLabels.push(l); });
    var otherHref = otherRecs.some(function (r) { return r.source === 'chem-electrochem'; }) ? '全真实验室.html#station-bench' : '全真实验室.html';
    var otherNote = otherRecs.length ? '<div data-ldb="model-other-note" style="margin-top:4px;font-size:11.5px;color:#8fb0b8">非模型来源记录 ' + otherRecs.length + ' 条（' + esc(otherLabels.join(' / ')) + '）不计入模型统计，已列入下方「全真 3D 实验记录」；<a href="' + esc(otherHref) + '" style="color:inherit">去全真实验室按来源筛选</a></div>' : '';
    return '<div class="card" data-ldb="model-bar" style="padding:10px 14px;margin:0 0 12px;font-size:13px">' +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong style="color:var(--accent,#0a7a72)">模型演示 ↔ 全真实验室 · 数据互鉴</strong>' +
      '<span data-ldb="model-text" style="flex:1;min-width:220px">' + esc(modelBarText(sn)) + '</span>' +
      '<button type="button" class="btn small" data-ldb="refresh">刷新</button><a class="btn small" href="全真实验室.html" style="text-decoration:none">去全真实验室</a><a class="btn small" href="模型演示.html" style="text-decoration:none">打开模型演示</a></div>' +
      '<div data-ldb="model-chart-wrap" style="margin-top:6px">' + recordChartHtml(mrecs, { title: '模型记录', withSubject: true }) + '</div>' +
      latestModelLinkHtml(sn) + otherNote +
      '<div style="margin-top:4px;font-size:12px;color:#5f7f86;display:flex;gap:8px;flex-wrap:wrap">' +
      '<details data-ldb="model-records" style="flex:1;min-width:240px"><summary style="cursor:pointer">模型演示记录（' + mrecs.length + ' 条' + (srcCounts ? '：' + esc(srcCounts) : '') + '；来自粒子积木/拼分子/单位组装/数理）</summary><ul style="margin:4px 0;padding-left:18px">' + recordRows(mrecs, 8, true) + '</ul></details>' +
      '<details data-ldb="model-3d-records" style="flex:1;min-width:220px"><summary style="cursor:pointer">全真 3D 实验记录（' + recs.length + ' 条）</summary><ul style="margin:4px 0;padding-left:18px">' + recordRows(recs, 5, true) + '</ul></details></div>' +
      '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">' + links + '</div></div>';
  }
  function renderModelBar(storage, host) {
    if (!host) return;
    host.innerHTML = modelBarHtml(storage);
    host.querySelector('[data-ldb="refresh"]').addEventListener('click', function () { renderModelBar(storage, host); });
  }
  /* ---------- P1/P2 电子终端：只读快照浮层（不改 3D 结构 / 旧第一人称；不写回切片） ---------- */
  var TERMINAL_VERSION = '0.3.0';
  var TERMINAL_SUBJECTS = ['chem', 'bio', 'phy'];
  var TERMINAL_SUBJECT_LABELS = { chem: '化学', bio: '生物', phy: '物理' };
  var TERMINAL_STATIONS = { phy: ['mech', 'elec', 'optics', 'thermal'], chem: ['bench'], bio: ['micro'] };
  var TERMINAL_DEFAULT_STATION = { phy: 'mech', chem: 'bench', bio: 'micro' };
  var TERMINAL_STATION_LABELS = { mech: '力学实验区', elec: '电磁学实验区', optics: '光学平台', thermal: '热学实验区', bench: '岛式中央实验台', micro: '显微镜室' };
  var TERMINAL_SOURCE_LABELS = { fulllab: '全真实验', 'chem-electrochem': '电化学演示', 'chem-oxid': '乙醇催化氧化', 'phy-friction': '静摩擦力', 'phy-newton3': '作用力与反作用力', 'phy-newton-tube': '牛顿管落体', 'phy-lens': '凸透镜成像', 'phy-em': '电磁感应', 'phy-lenz': '楞次定律', 'phy-osc': '电磁振荡', 'phy-comm': '无线电发射与接收', 'phy-cyclo': '回旋加速器', 'phy-selector': '速度选择器', 'phy-sensor': '传感器', 'phy-resonance': '阻抗与谐振', 'phy-spectrum': '电磁波谱', 'phy-mass': '质谱仪', 'phy-ampere': '安培力', 'phy-ac': '交变电流', 'phy-transformer': '变压器与输电', 'model-kit': '粒子积木', 'model-builder': '拼分子', 'lab-units': '单位组装', 'shuli-lab': '数理深潜', 'shuli-adv': '数理进阶', 'math-lab': '数学演示' };
  var TERMINAL_DEMO_LINKS = {
    'math-lab': { href: '数学演示.html#func', label: '数学演示 #func' },
    'phy-em': { href: '物理演示.html#em', label: '物理演示 #em' },
    'phy-lenz': { href: '物理演示.html#lenz', label: '物理演示 #lenz' },
    'phy-osc': { href: '物理演示.html#osc', label: '物理演示 #osc' },
    'phy-comm': { href: '物理演示.html#comm', label: '物理演示 #comm' },
    'phy-cyclo': { href: '物理演示.html#cyclo', label: '物理演示 #cyclo' },
    'phy-mass': { href: '物理演示.html#mass', label: '物理演示 #mass' },
    'phy-selector': { href: '物理演示.html#selector', label: '物理演示 #selector' },
    'phy-sensor': { href: '物理演示.html#sensor', label: '物理演示 #sensor' },
    'phy-resonance': { href: '物理演示.html#resonance', label: '物理演示 #resonance' },
    'phy-spectrum': { href: '物理演示.html#spectrum', label: '物理演示 #spectrum' },
    'phy-ampere': { href: '物理演示.html#ampere', label: '物理演示 #ampere' },
    'phy-ac': { href: '物理演示.html#ac', label: '物理演示 #ac' },
    'phy-transformer': { href: '物理演示.html#transformer', label: '物理演示 #transformer' },
    'phy-lens': { href: '物理演示.html#lens', label: '物理演示 #lens' },
    'phy-friction': { href: '物理演示.html#friction', label: '物理演示 #friction' },
    'phy-newton3': { href: '物理演示.html#newton3', label: '物理演示 #newton3' },
    'phy-newton-tube': { href: '物理演示.html#newton-tube', label: '物理演示 #newton-tube' },
    'chem-electrochem': { href: '化学演示.html#electrochem', label: '化学演示 #electrochem' },
    'chem-oxid': { href: '化学演示.html#oxid', label: '化学演示 #oxid' }
  };
  var TERMINAL_READOUT_META = {
    mech: { device: '气垫导轨 / 光电门', kind: 'mechanics' },
    elec: { device: '直流电路：电流表 / 电压表', kind: 'elec' },
    optics: { device: '双缝干涉 / 光学平台', kind: 'optics' },
    thermal: { device: '量热器', kind: 'thermal' },
    bench: { device: '化学混合模型：pH / 温度 / 体积', kind: 'chem-mix' },
    micro: { device: '显微镜：放大倍数 / 清晰度 / 分辨率 / 视野', kind: 'micro' }
  };
  var TERMINAL_LINKS = [
    { key: 'units', title: '实验装置模型', desc: '最小单位 → 组装配方', label: '模型演示 #units', href: '模型演示.html#units' },
    { key: 'kit', title: '微观粒子模型', desc: '球棍 / 电子小球', label: '模型演示 #kit', href: '模型演示.html#kit' },
    { key: 'build', title: '拼分子工坊', desc: '自由拼装 → 记入记录', label: '模型演示 #build', href: '模型演示.html#build' },
    { key: 'family', title: '数学关系模型', desc: '函数家族与层级', label: '数学演示 #family', href: '数学演示.html#family' },
    { key: 'shuli', title: '数理深潜', desc: '函数 × 运动同屏', label: '数学演示 #shuli', href: '数学演示.html#shuli' },
    { key: 'shuli-adv', title: '数理进阶', desc: '函数变换 × 追及相遇', label: '数学演示 #shuli-adv', href: '数学演示.html#shuli-adv' }
  ];
  function termSubject(v) { return v === 'chem' || v === 'bio' || v === 'phy' ? v : ''; }
  function terminalContext(opts) {
    opts = opts || {};
    var s3 = opts.state3d || null;
    var subject = termSubject(opts.subject) || (s3 && termSubject(s3.subject)) || 'chem';
    var allowed = TERMINAL_STATIONS[subject] || [];
    var stationId = opts.stationId || '';
    if (!stationId && s3 && termSubject(s3.subject) === subject) {
      var cand = s3.stationOpen || (s3.target && s3.target.id) || '';
      if (allowed.indexOf(cand) >= 0) stationId = cand;
    }
    if (allowed.indexOf(stationId) < 0) stationId = TERMINAL_DEFAULT_STATION[subject];
    return { subject: subject, subjectLabel: TERMINAL_SUBJECT_LABELS[subject], stationId: stationId, stationLabel: TERMINAL_STATION_LABELS[stationId] || stationId, stations: allowed.slice() };
  }
  function terminalTime(iso) {
    var s = String(iso || '');
    if (!s) return '时间未记录';
    return s.slice(0, 19).replace('T', ' ');
  }
  function terminalVerdict(it) {
    if (!it || it.status !== 'done') return { text: '未做', tone: 'idle' };
    var label = it.verdict || '已做';
    if (it.pass === true) return { text: label + ' · 通过', tone: 'ok' };
    if (it.pass === false) return { text: label + ' · 未通过', tone: 'warn' };
    return { text: label, tone: 'done' };
  }
  function terminalReadouts(opts) {
    opts = opts || {};
    if (opts.readouts) return opts.readouts;
    var ctx = terminalContext(opts), meta = TERMINAL_READOUT_META[ctx.stationId] || null;
    var g = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
    var fp = g.FullLabFP3D, phy = g.FullLab3DPhysics;
    var status = 'not-connected', statusText = '', source = 'FullLab3DPhysics' + (phy && phy.version ? ' v' + phy.version : ''), items = [], warn = '';
    if (!meta) statusText = '当前工位未登记读数模型';
    else if (!fp || typeof fp.state !== 'function' || typeof fp.model !== 'function') statusText = '3D 物理模型未加载';
    else {
      var st3 = null; try { st3 = fp.state(); } catch (e) { st3 = null; }
      if (!st3 || !st3.open) statusText = '3D 漫游未打开；进入 3D 对应实验区后读取实时模型';
      else if (st3.subject !== ctx.subject) statusText = '当前 3D 在' + (TERMINAL_SUBJECT_LABELS[st3.subject] || st3.subject) + '区；切到' + ctx.subjectLabel + '实验区后读取';
      else {
        var model = null; try { model = fp.model(ctx.stationId); } catch (e) { model = null; }
        if (!model || !model.readouts || !model.readouts.length) statusText = '当前工位没有可用模型读数';
        else {
          items = model.readouts.map(function (r) { return { label: String(r.label == null ? '' : r.label), value: String(r.value == null ? '—' : r.value), unit: String(r.unit == null ? '' : r.unit) }; });
          warn = String(model.warn || '');
          source = 'FullLab3DPhysics' + (phy && phy.version ? ' v' + phy.version : '') + ' · FullLabFP3D.model(' + ctx.stationId + ')';
          var pending = items.every(function (r) { return r.value === '—' || r.value === '----' || r.value === ''; });
          status = pending ? 'standby' : 'live';
          statusText = pending ? '模型已连接 · 参数未设置，读数待测' : '实时读数 · 只读';
        }
      }
    }
    return { status: status, statusText: statusText, source: source, device: meta ? meta.device : '', kind: meta ? meta.kind : '', items: items, warn: warn, stationId: ctx.stationId };
  }
  function terminalReadoutsHtml(r) {
    r = r || { status: 'not-connected', statusText: '未接入', source: '', items: [], warn: '' };
    var tagTone = r.status === 'live' ? 'ok' : (r.status === 'standby' ? 'warn' : '');
    var rows = (r.items || []).length ? '<div class="flterm-readouts">' + r.items.map(function (it) {
      var isPending = it.value === '—' || it.value === '----' || it.value === '';
      return '<div class="flterm-readout' + (isPending ? ' pending' : '') + '" data-flterm-readout="1"><span>' + esc(it.label) + '</span><b>' + esc(it.value) + (isPending ? '<small class="flterm-readout-pending">待测</small>' : (it.unit ? '<small>' + esc(it.unit) + '</small>' : '')) + '</b></div>';
    }).join('') + '</div>' : '<p class="flterm-empty">设备读数未接入：' + esc(r.statusText || '暂无真实读数') + '</p>';
    return '<div class="flterm-sec-head"><h3>设备读数</h3><span class="flterm-tag"><span class="flterm-badge ' + tagTone + '">' + esc(r.status === 'live' ? '实时' : (r.status === 'standby' ? '待测' : '未接入')) + '</span></span></div>' +
      '<p class="flterm-readout-src"><b>' + esc(r.statusText || '') + '</b>' + (r.source ? '<span>来源：' + esc(r.source) + (r.device ? ' · ' + esc(r.device) : '') + '</span>' : '') + '</p>' +
      rows + (r.warn ? '<p class="flterm-readout-warn">' + esc(r.warn) + '</p>' : '');
  }
  function terminalData(storage, opts) {
    var sn = snapshot(storage), recs = records3D(storage), ctx = terminalContext(opts);
    var bs = sn.byStation[ctx.stationId] || { total: 0, done: 0, passed: 0, latest: null };
    var items = sn.items.filter(function (it) { return it.station === ctx.stationId; });
    var stationRecs = recs.filter(function (r) { return r.stationId === ctx.stationId; });
    var recSource = stationRecs.length ? stationRecs : recs;
    var recent = recSource.slice(0, 3).map(function (r) {
      var demo = TERMINAL_DEMO_LINKS[r.source] || null;
      return { time: r.time || '', timeLabel: terminalTime(r.time), source: r.source || '', sourceLabel: TERMINAL_SOURCE_LABELS[r.source] || r.source || '记录', stationId: r.stationId || '', stationLabel: TERMINAL_STATION_LABELS[r.stationId] || r.stationId || '', experiment: r.experiment || '未命名记录', summary: r.summary || '', href: demo ? demo.href : '', backLabel: demo ? demo.label : '' };
    });
    var groups = [], seen = {};
    items.forEach(function (it) { if (it.href && !seen[it.href]) { seen[it.href] = 1; groups.push({ href: it.href, label: it.tabLabel || it.code || '切片' }); } });
    var readouts = terminalReadouts(Object.assign({}, opts, { subject: ctx.subject, stationId: ctx.stationId }));
    return {
      version: TERMINAL_VERSION,
      snapshotVersion: sn.version,
      context: ctx,
      station: { id: ctx.stationId, label: ctx.stationLabel, total: items.length, done: bs.done, passed: bs.passed, records: stationRecs.length, latest: bs.latest || null, slices: items, sliceLinks: groups, progress: items.length ? Math.max(0, Math.min(100, Math.round(bs.done * 100 / items.length))) : 0 },
      recent: recent,
      recentScope: stationRecs.length ? 'station' : (recs.length ? 'all' : 'none'),
      recentTotal: recSource.length,
      links: TERMINAL_LINKS.map(function (l) { return { key: l.key, title: l.title, desc: l.desc, label: l.label, href: l.href }; }),
      readouts: readouts,
      totals: { slicesTotal: sn.total, slicesDone: sn.done, passed: sn.passed, observations: sn.observations, records3D: sn.records3D, recordsModel: sn.recordsModel }
    };
  }
  function terminalHtml(storage, opts) {
    var d = terminalData(storage, opts), c = d.context, st = d.station, t = d.totals;
    var subjBtns = TERMINAL_SUBJECTS.map(function (k) {
      return '<button type="button" class="flterm-pill' + (k === c.subject ? ' on' : '') + '" role="tab" aria-selected="' + (k === c.subject ? 'true' : 'false') + '" data-flterm-subject="' + k + '">' + esc(TERMINAL_SUBJECT_LABELS[k]) + '</button>';
    }).join('');
    var stBtns = c.stations.map(function (id) {
      return '<button type="button" class="flterm-pill' + (id === c.stationId ? ' on' : '') + '" role="tab" aria-selected="' + (id === c.stationId ? 'true' : 'false') + '" data-flterm-station="' + esc(id) + '" title="' + esc(STATION_NAMES[id] || id) + '">' + esc(TERMINAL_STATION_LABELS[id] || id) + '</button>';
    }).join('');
    var statCards = '<div class="flterm-stat"><span>切片已做</span><b>' + t.slicesDone + '<small>/' + t.slicesTotal + '</small></b><em>本工位 ' + st.done + '/' + st.total + '</em></div>' +
      '<div class="flterm-stat"><span>闭环通过</span><b>' + t.passed + '</b><em>本工位 ' + st.passed + '</em></div>' +
      '<div class="flterm-stat"><span>累计观测</span><b>' + t.observations + '</b><em>全部切片</em></div>' +
      '<div class="flterm-stat"><span>3D 记录</span><b>' + t.records3D + '</b><em>模型 ' + t.recordsModel + ' 条</em></div>';
    var modelCards = d.links.map(function (l) {
      return '<a class="flterm-model" data-flterm-link="' + esc(l.key) + '" href="' + esc(l.href) + '"><b>' + esc(l.title) + '</b><span>' + esc(l.desc) + '</span><em>' + esc(l.label) + ' ↗</em></a>';
    }).join('');
    var sliceLinks = st.sliceLinks.length ? st.sliceLinks.map(function (g) {
      return '<a class="flterm-slice-link" href="' + esc(g.href) + '">' + esc(g.label) + ' ↗</a>';
    }).join('') : '<span class="flterm-muted">当前工位暂无切片</span>';
    var sliceRows = st.slices.length ? st.slices.map(function (it) {
      var v = terminalVerdict(it);
      return '<li class="flterm-slice" data-flterm-slice="' + esc(it.id) + '"><a href="' + esc(it.href) + '"><b>' + esc(it.code) + '</b><span>' + esc(it.title) + '</span></a><span class="flterm-badge ' + v.tone + '">' + esc(v.text) + '</span>' + (it.status === 'done' ? '<small>观测 ' + it.observations + ' 次 · 保存 ' + esc(it.savedAt ? terminalTime(it.savedAt) : '时间未记录') + '</small>' : '') + '</li>';
    }).join('') : '<li class="flterm-empty">当前工位暂无切片数据</li>';
    var recRows = d.recent.length ? d.recent.map(function (r) {
      var back = r.href ? '<a class="flterm-rec-back" data-flterm-back="' + esc(r.source) + '" href="' + esc(r.href) + '">回演示复验 · ' + esc(r.backLabel) + ' ↗</a>' : '';
      return '<li class="flterm-rec" data-flterm-rec="1"><div class="flterm-rec-meta"><span class="flterm-rec-time">' + esc(r.timeLabel) + '</span><span class="flterm-rec-src">' + esc(r.sourceLabel) + '</span>' + (r.stationLabel ? '<span>' + esc(r.stationLabel) + '</span>' : '') + '</div><b>' + esc(r.experiment) + '</b>' + (r.summary ? '<p>' + esc(r.summary) + '</p>' : '') + back + '</li>';
    }).join('') : '<li class="flterm-empty">还没有 3D 工位记录；在 3D 内核或全真面板点「记入记录本」后会出现在这里。</li>';
    var recNote = d.recentScope === 'station' ? '当前工位 · 共 ' + st.records + ' 条' : (d.recentScope === 'all' ? '当前工位暂无 · 全库 ' + t.records3D + ' 条' : '全库 0 条');
    return '<div class="flterm-top">' +
      '<div class="flterm-id"><span class="flterm-led" aria-hidden="true"></span><div><span class="flterm-kicker">LAB TERMINAL · P2 读数原型</span><h2>电子终端</h2></div></div>' +
      '<div class="flterm-top-actions"><button type="button" class="flterm-btn" data-flterm-action="refresh" title="重新读取本机快照">刷新</button><button type="button" class="flterm-btn flterm-close" data-flterm-action="close" aria-label="关闭电子终端">关闭</button></div>' +
      '</div><div class="flterm-scroll">' +
      '<section class="flterm-sec" data-flterm="status"><div class="flterm-sec-head"><h3>当前实验现状</h3><span class="flterm-tag">只读快照 · v' + esc(d.snapshotVersion) + '</span></div>' +
      '<div class="flterm-row flterm-subjects" role="tablist" aria-label="查看学科">' + subjBtns + '</div>' +
      '<div class="flterm-row flterm-stations" role="tablist" aria-label="查看工位">' + stBtns + '</div>' +
      '<div class="flterm-now" data-flterm="current-station"><span class="flterm-now-k">当前工位</span><b>' + esc(c.stationLabel) + '</b><span class="flterm-now-sub">' + esc(c.subjectLabel) + ' · 工位 ' + esc(c.stationId) + ' · 本工位切片 ' + st.done + '/' + st.total + ' · 3D 记录 ' + st.records + ' 条</span></div>' +
      '<div class="flterm-stats">' + statCards + '</div>' +
      '<div class="flterm-meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + st.progress + '" aria-label="本工位切片完成度"><i style="width:' + st.progress + '%"></i></div></section>' +
      '<section class="flterm-sec" data-flterm="readouts"><div id="flTerminalReadouts">' + terminalReadoutsHtml(d.readouts) + '</div></section>' +
      '<section class="flterm-sec" data-flterm="models"><div class="flterm-sec-head"><h3>模拟模型软件 · 模型直达</h3><span class="flterm-tag">打开即看当前实验</span></div>' +
      '<div class="flterm-models">' + modelCards + '</div>' +
      '<div class="flterm-slice-links"><span class="flterm-slice-links-k">当前工位切片</span>' + sliceLinks + '</div></section>' +
      '<section class="flterm-sec" data-flterm="slices"><div class="flterm-sec-head"><h3>本工位切片进度</h3><span class="flterm-tag">' + st.done + '/' + st.total + ' 已做 · ' + st.passed + ' 通过</span></div>' +
      '<ul class="flterm-slice-list">' + sliceRows + '</ul></section>' +
      '<section class="flterm-sec" data-flterm="records"><div class="flterm-sec-head"><h3>最近 3 条 3D 记录</h3><span class="flterm-tag">' + esc(recNote) + '</span></div>' +
      '<ul class="flterm-records" data-flterm="record-list">' + recRows + '</ul></section>' +
      '<section class="flterm-sec flterm-foot"><p><b>数据口径</b>：只读 <code>LabDataBridge.snapshot()</code>、3D 记录池（最近 3 条）与 <code>FullLabFP3D.model()</code> 物理模型读数；不写回切片，不改 3D 器材与物理常量。</p><p><b>未接入态</b>：3D 物理模型未运行、学科不匹配或参数未设置时显示“未接入/待测”，没有真实读数不显示假数据。</p></section>' +
      '</div>';
  }
  var TERM = { open: false, subject: 'chem', station: '', storage: null, doc: null, lastFocus: null, shell: null, body: null, top: false, timer: null };
  function terminalPageContext(doc) {
    var s3 = null;
    try { if (typeof window !== 'undefined' && window.FullLabFP3D && typeof window.FullLabFP3D.state === 'function') s3 = window.FullLabFP3D.state(); } catch (e) { s3 = null; }
    if (s3 && s3.open) return { subject: s3.subject, station: s3.stationOpen || (typeof s3.target === 'string' && s3.target !== 'terminal' ? s3.target : ''), state3d: s3 };
    var sub = '';
    try { if (typeof window !== 'undefined' && window.FullLab && typeof window.FullLab.state === 'function') sub = window.FullLab.state().subject || ''; } catch (e) { sub = ''; }
    return { subject: sub || 'chem', station: '', state3d: s3 };
  }
  function renderTerminal() {
    if (!TERM.body) return;
    var d = terminalData(TERM.storage, { subject: TERM.subject, stationId: TERM.station });
    TERM.subject = d.context.subject; TERM.station = d.context.stationId;
    TERM.body.innerHTML = terminalHtml(TERM.storage, { subject: TERM.subject, stationId: TERM.station });
  }
  function updateTerminalReadouts() {
    if (!TERM.body) return;
    var host = TERM.body.querySelector('#flTerminalReadouts');
    if (!host) return;
    var r = terminalReadouts({ subject: TERM.subject, stationId: TERM.station });
    host.innerHTML = terminalReadoutsHtml(r);
  }
  function openTerminal(opts) {
    if (!TERM.shell) return;
    opts = opts || {};
    var cur = terminalPageContext(TERM.doc);
    TERM.subject = termSubject(opts.subject) || termSubject(cur.subject) || 'chem';
    TERM.station = '';
    var stationId = opts.stationId || (opts.from3d ? '' : cur.station);
    if (stationId) TERM.station = terminalContext({ subject: TERM.subject, stationId: stationId, state3d: opts.from3d ? null : cur.state3d }).stationId;
    TERM.top = !!(opts.from3d || opts.onTop || (cur.state3d && cur.state3d.open));
    TERM.shell.classList.toggle('top', TERM.top);
    renderTerminal();
    TERM.lastFocus = TERM.doc.activeElement;
    TERM.shell.classList.add('open'); TERM.shell.setAttribute('aria-hidden', 'false'); TERM.open = true;
    var closeBtn = TERM.shell.querySelector('.flterm-close');
    if (closeBtn && closeBtn.focus) { try { closeBtn.focus(); } catch (e) { /* ignore */ } }
  }
  function closeTerminal() {
    if (!TERM.shell) return;
    TERM.shell.classList.remove('open', 'top'); TERM.shell.setAttribute('aria-hidden', 'true'); TERM.open = false; TERM.top = false;
    if (TERM.lastFocus && TERM.lastFocus.focus) { try { TERM.lastFocus.focus(); } catch (e) { /* ignore */ } }
  }
  function isTerminalOpen() { return !!TERM.open; }
  function mountTerminal(doc, storage) {
    doc = doc || (typeof document !== 'undefined' ? document : null);
    if (!doc || !doc.body) return null;
    if (doc.__ldbTerminalBound) return doc.getElementById('flTerminal');
    doc.__ldbTerminalBound = true;
    TERM.doc = doc; TERM.storage = storage || defaultStorage();
    var shell = doc.createElement('div'); shell.className = 'flterm-shell'; shell.id = 'flTerminal'; shell.setAttribute('aria-hidden', 'true');
    shell.innerHTML = '<div class="flterm-mask" data-flterm-action="close"></div><aside class="flterm-panel" role="dialog" aria-modal="false" aria-label="电子终端 · 模拟模型软件"><div class="flterm-body" id="flTerminalBody"></div></aside>';
    doc.body.appendChild(shell);
    TERM.shell = shell; TERM.body = shell.querySelector('#flTerminalBody');
    var btn = doc.getElementById('flTerminalOpen');
    if (!btn) {
      btn = doc.createElement('button'); btn.type = 'button'; btn.id = 'flTerminalOpen'; btn.className = 'btn small'; btn.textContent = '电子终端'; btn.title = '电子终端（只读）：当前工位、切片进度、最近 3 条 3D 记录与模型直达';
      var anchor = doc.getElementById('flRecordTop');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(btn, anchor); else doc.body.appendChild(btn);
    }
    btn.addEventListener('click', function () { if (TERM.open) closeTerminal(); else openTerminal(); });
    shell.addEventListener('click', function (e) {
      var act = e.target && e.target.closest ? e.target.closest('[data-flterm-action]') : null;
      if (act) { var a = act.getAttribute('data-flterm-action'); if (a === 'close') closeTerminal(); else if (a === 'refresh') renderTerminal(); return; }
      var sub = e.target && e.target.closest ? e.target.closest('[data-flterm-subject]') : null;
      if (sub) { TERM.subject = termSubject(sub.getAttribute('data-flterm-subject')) || TERM.subject; TERM.station = ''; renderTerminal(); return; }
      var st = e.target && e.target.closest ? e.target.closest('[data-flterm-station]') : null;
      if (st) { TERM.station = st.getAttribute('data-flterm-station') || ''; renderTerminal(); return; }
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('ldb:changed', function () { if (TERM.open) renderTerminal(); });
      window.addEventListener('storage', function () { if (TERM.open) renderTerminal(); });
      doc.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !TERM.open) return;
        if (!TERM.top && (doc.querySelector('.f3d-overlay.open') || doc.querySelector('.fp-overlay.open'))) return;
        if (e.stopPropagation) e.stopPropagation();
        closeTerminal();
      });
      TERM.timer = setInterval(function () { if (TERM.open) updateTerminalReadouts(); }, 800);
    }
    return shell;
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
    if (/全真实验室\.html$/.test(page)) {
      var host2 = document.querySelector('[data-ldb="host-fulllab"]');
      if (host2 && host2.__ldbMounted) return host2;
      if (!host2) {
        var grid = document.querySelector('.fl-grid') || document.querySelector('.fl-main') || document.body;
        host2 = document.createElement('div'); host2.setAttribute('data-ldb', 'host-fulllab');
        if (grid === document.body) grid.appendChild(host2); else grid.parentNode.insertBefore(host2, grid);
      }
      host2.__ldbMounted = true;
      var render2 = function () { renderFullLabBar(st, host2); }; render2();
      window.addEventListener('ldb:changed', function () { try { render2(); } catch (e) { /* ignore */ } });
      setInterval(render2, 2000);
      var openFromHash = function () {
        var h = ''; try { h = String(location.hash || '').replace(/^#/, ''); } catch (e) { h = ''; }
        var m = /^station-([a-z]+)$/.exec(h);
        if (!m || !STATION_NAMES[m[1]]) return;
        var tries = 0, timer = setInterval(function () {
          tries++;
          var ok = false; try { ok = open3DStation(m[1]); } catch (e) { ok = false; }
          if (ok || tries >= 12) clearInterval(timer);
        }, 250);
      };
      setTimeout(openFromHash, 300);
      window.addEventListener('hashchange', openFromHash);
      mountTerminal(document, st);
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
  return { VERSION: VERSION, RECORDS_KEY: RECORDS_KEY, MODEL_SOURCES: MODEL_SOURCES, MODEL_LINKS: MODEL_LINKS, SOURCE_LABELS: SOURCE_LABELS, SOURCE_COLORS: SOURCE_COLORS, SUBJECT_LABELS: SUBJECT_LABELS, SLICES: SLICES, STATION_NAMES: STATION_NAMES, STATION_SUBJECT: STATION_SUBJECT, SLICE_TAB: SLICE_TAB, TAB_LABELS: TAB_LABELS, readOne: readOne, summarize: summarize, records3D: records3D, modelRecords: modelRecords, record3D: record3D, sourceLabel: sourceLabel, subjectLabel: subjectLabel, countBy: countBy, recordChartHtml: recordChartHtml, modelRecordHref: modelRecordHref, filterRecords: filterRecords, stationDeepLink: stationDeepLink, snapshot: snapshot, stationDigest: stationDigest, linkGroups: linkGroups, stationPanelHtml: stationPanelHtml, mountStationPanel: mountStationPanel, open3DStation: open3DStation, mount: mount, barText: barText, modelBarText: modelBarText, modelBarHtml: modelBarHtml, renderModelBar: renderModelBar, TERMINAL_VERSION: TERMINAL_VERSION, TERMINAL_LINKS: TERMINAL_LINKS, terminalContext: terminalContext, terminalReadouts: terminalReadouts, terminalReadoutsHtml: terminalReadoutsHtml, terminalData: terminalData, terminalHtml: terminalHtml, mountTerminal: mountTerminal, openTerminal: openTerminal, closeTerminal: closeTerminal, isTerminalOpen: isTerminalOpen, updateTerminalReadouts: updateTerminalReadouts };
});