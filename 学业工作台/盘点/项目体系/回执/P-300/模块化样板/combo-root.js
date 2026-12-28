/* 组合根：按契约注册模块，按场景清单挂载；模块只走事件/记录，不互改内部状态；缺件显示失败态 */
(function (root) {
  'use strict';
  var registry = {}, events = [];

  function register(m) { registry[m.id] = m; }
  function unregister(id) { delete registry[id]; }
  function list() { return Object.keys(registry); }

  function mount(scene) {
    var removed = {};
    var host = { scene: scene, records: [], removed: removed, events: events };
    (scene.modules || []).forEach(function (ref) {
      var m = registry[ref.id];
      if (m && !m.state) m.state = m.core ? m.core.createState(ref.state || {}) : {};
    });
    host.render = function () {
      var parts = [];
      (scene.modules || []).forEach(function (ref) {
        var m = registry[ref.id];
        if (removed[ref.id] || !m) {
          parts.push('<section class="mod-fail" data-mod="' + ref.id + '"><p>本器材未装载（缺件）</p><a href="' + (ref.fallback || '#/lab') + '">返回实验室</a></section>');
          return;
        }
        if (!m.state) m.state = m.core ? m.core.createState(ref.state || {}) : {};
        parts.push('<section class="mod" data-mod="' + ref.id + '">' + m.view.render(m.state, { sectionId: scene.sectionId, sceneId: scene.id, records: host.records }) + '</section>');
      });
      return '<div class="combo" data-scene="' + scene.id + '" data-section="' + (scene.sectionId || '') + '">' + parts.join('') + '</div>';
    };
    host.act = function (modId, act) {
      var m = registry[modId];
      if (!m || removed[modId]) return { ok: false, reason: 'missing' };
      var s = m.state;
      if (act === 'start' && m.core) {
        m.core.start(s);
        var guard = 0;
        while (s.running && guard++ < 200000) m.core.step(s, 1 / 60);
        events.push({ type: 'run-finished', data: { mod: modId, row: s.lastRun } });
      } else if (act === 'reset' && m.core) {
        m.core.reset(s);
      } else if (act === 'save') {
        var rec = { sectionId: scene.sectionId || null, sceneId: scene.id, targetId: (m.entry && m.entry.deepLink) || null,
          kind: 'record', row: (s && s.lastRun) || null };
        host.records.push(rec);
        events.push({ type: 'record', data: rec });
        return { ok: true, record: rec };
      }
      return { ok: true };
    };
    host.unmount = function (id) { removed[id] = true; events.push({ type: 'module-unmounted', data: { id: id } }); };
    host.remount = function (id) { delete removed[id]; };
    return host;
  }

  var api = { register: register, unregister: unregister, list: list, mount: mount };
  root.ComboRoot = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
