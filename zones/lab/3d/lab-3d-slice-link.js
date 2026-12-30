/* zones/lab/3d/lab-3d-slice-link.js — 3D 器材视窗 ↔ 切片会话（只读投影，P-316）
 * 职责：按器材 id 找到对应切片在 localStorage 的会话（wb-lab-slice-*-v1），只读展示「已做/未做 + 观测数 + 闭环结论码」。
 * 边界：只读不写；不改切片、不改 Session；3D 参数仍由视窗自己驱动，不把切片状态回写进 3D。
 * UMD：浏览器 window.Lab3DSliceLink / Node require()。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Lab3DSliceLink = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var LINKS = {
    incline: { slice: 'wl-cart-acceleration', key: 'wb-lab-slice-wl-cart-acceleration-v1', title: 'WL-02 小车速度随时间变化的规律' },
    tape: { slice: 'wl-tape-speed', key: 'wb-lab-slice-wl-tape-speed-v1', title: 'WL-01 测量纸带的平均速度和瞬时速度' },
    spring: { slice: 'wl-spring-hooke', key: 'wb-lab-slice-wl-spring-hooke-v1', title: 'WL-04 探究弹簧弹力与形变量的关系' },
    pendulum: { slice: 'wl-pendulum-g', key: 'wb-lab-slice-wl-pendulum-g-v1', title: 'WL-17 用单摆测量重力加速度' },
    freefall: { slice: 'wl-free-fall', key: 'wb-lab-slice-wl-free-fall-v1', title: 'WL-03 用打点计时器测量自由落体加速度' },
    friction: { slice: 'wl-friction', key: 'wb-lab-slice-wl-friction-v1', title: 'WL-05 探究滑动摩擦力的大小' },
    projectile: { slice: 'wl-projectile', key: 'wb-lab-slice-wl-projectile-v1', title: 'WL-09 探究平抛运动的特点' },
    centripetal: { slice: 'wl-centripetal', key: 'wb-lab-slice-wl-centripetal-v1', title: 'WL-10 探究向心力大小的表达式' },
    energy: { slice: 'wl-mechanical-energy', key: 'wb-lab-slice-wl-mechanical-energy-v1', title: 'WL-11 验证机械能守恒定律' }
  };
  function parseSession(raw) {
    if (raw == null) return null;
    try {
      var v = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (v && v.session) return v.session;
      if (v && v.state) return v;
      return null;
    } catch (e) { return null; }
  }
  function read(storage, deviceId) {
    var link = LINKS[deviceId];
    if (!link) return { linked: false, device: deviceId, status: 'none', text: '未登记对应切片' };
    if (!link.key) return { linked: true, device: deviceId, title: link.title, slice: '', status: 'pending', observations: 0, text: link.title };
    var raw = null;
    try { raw = storage ? storage.getItem(link.key) : null; } catch (e) { raw = null; }
    var s = parseSession(raw);
    if (!s) return { linked: true, device: deviceId, title: link.title, slice: link.slice, key: link.key, status: 'empty', observations: 0, text: link.title + '：未做' };
    var obs = Array.isArray(s.observations) ? s.observations.length : 0;
    var vd = s.closure && s.closure.verdict ? s.closure.verdict : null;
    var code = vd ? String(vd.code || '') : '';
    var pass = vd ? !!vd.pass : null;
    var tail = code ? ' · 结论 ' + code + (pass === true ? '（通过）' : pass === false ? '（未通过）' : '') : ' · 未闭环';
    return { linked: true, device: deviceId, title: link.title, slice: link.slice, key: link.key, status: 'done', observations: obs, verdict: code, pass: pass,
      text: link.title + '：已做 · 观测 ' + obs + tail };
  }
  function summarize(storage, deviceIds) {
    var ids = deviceIds || Object.keys(LINKS);
    return ids.map(function (id) { return read(storage, id); });
  }
  return { LINKS: LINKS, parseSession: parseSession, read: read, summarize: summarize };
});