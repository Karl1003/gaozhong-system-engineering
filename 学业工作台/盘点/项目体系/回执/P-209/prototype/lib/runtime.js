/*
 * P-209 应试板块第三棒 · 静态原型运行时（只读、无网络、纯字符串渲染）
 * 约定：
 *  - 每个模块文件独立注册到 ExamProto（一文件一 id），不互相 require；
 *  - 父模块只通过 ctx.renderChild(id, payload) 调子模块，不直接调子模块函数；
 *  - 任一模块缺失或渲染抛错 → 由运行时输出 data-fallback 占位，其余块照常显示（拿掉不塌）；
 *  - 本文件可同时在浏览器与 Node vm 中运行，供 check-p209-prototype.mjs 做静态与拿掉检验。
 */
(function (root) {
  'use strict';

  var registry = {};
  var order = [];

  function meta() {
    return (root.__EXAM_META__ && root.__EXAM_META__.modules) || [];
  }

  function metaOf(id) {
    var list = meta();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function register(mod) {
    if (!mod || !mod.id || typeof mod.render !== 'function') {
      throw new Error('ExamProto.register: 缺少 id 或 render');
    }
    if (registry[mod.id]) {
      throw new Error('ExamProto.register: 重复注册 ' + mod.id);
    }
    registry[mod.id] = mod;
    order.push(mod.id);
  }

  function get(id) {
    return registry[id] || null;
  }

  function has(id) {
    return !!registry[id];
  }

  function list() {
    return order.slice();
  }

  function fallbackHtml(id, reason, errText) {
    var m = metaOf(id) || {};
    var why = errText ? '渲染失败：' + errText : '模块未加载或不可用';
    return '' +
      '<div class="exam-fallback" data-fallback="' + esc(id) + '" role="status" data-reason="' + esc(reason) + '">' +
      '<div class="fb-title">模块占位 · ' + esc(id) + (m.name ? '（' + esc(m.name) + '）' : '') + '</div>' +
      '<div class="fb-body">' + esc(why) + '；已替换为占位，其余模块照常显示。</div>' +
      '<div class="fb-state">失败态：' + esc(m.failState || '未登记 failState') + '</div>' +
      '</div>';
  }

  var currentState = null;

  function defaultState() {
    var now = new Date();
    var today = now.getFullYear() + '-' +
      String(now.getMonth() + 1).padStart(2, '0') + '-' +
      String(now.getDate()).padStart(2, '0');
    return {
      today: today,
      cardSection: 'SX-4-4',
      cardFirstSample: false,
      nextIndex: 0,
      nextDismissed: false,
      diagSubject: 'all'
    };
  }

  function withDefaults(state) {
    var base = defaultState();
    var out = {};
    var k;
    for (k in base) out[k] = base[k];
    for (k in (state || {})) {
      if (state[k] !== undefined && state[k] !== null) out[k] = state[k];
    }
    return out;
  }

  function renderModule(id, payload, state) {
    var mod = registry[id];
    if (!mod) {
      return fallbackHtml(id, 'not-loaded');
    }
    var ctx = {
      state: state,
      data: payload,
      esc: esc,
      renderChild: function (childId, childPayload) {
        return renderModule(childId, childPayload === undefined ? payload : childPayload, state);
      },
      meta: metaOf
    };
    try {
      return mod.render(payload, ctx);
    } catch (err) {
      return fallbackHtml(id, 'render-error', String(err && err.message || err));
    }
  }

  function renderPage(data, state) {
    var st = withDefaults(state);
    currentState = st;
    if (!registry['exam.shell']) {
      return '' +
        '<div class="exam-missing" id="missing" data-fallback="exam.shell" role="alert">' +
        '<h1>应试页不可用（exam.shell 未加载）</h1>' +
        '<p>按契约：整页回退 #missing；现役返回入口：学情 › 状态 › 备考模式面板（#progress）/ 解行相应（#knowledge）；拟挂 #exam 未注册，归 P-300。</p>' +
        '<div class="fb-state">失败态：子块加载失败显示空态与返回入口，不白屏 → #missing。</div>' +
        '</div>';
    }
    return renderModule('exam.shell', data, st);
  }

  function daysBetween(fromYMD, toYMD) {
    var a = Date.parse(String(fromYMD) + 'T00:00:00Z');
    var b = Date.parse(String(toYMD) + 'T00:00:00Z');
    if (isNaN(a) || isNaN(b)) return null;
    return Math.round((b - a) / 86400000);
  }

  root.ExamProto = {
    register: register,
    get: get,
    has: has,
    list: list,
    esc: esc,
    renderModule: renderModule,
    renderPage: renderPage,
    fallbackHtml: fallbackHtml,
    daysBetween: daysBetween,
    withDefaults: withDefaults,
    currentState: function () { return currentState; }
  };
})(typeof window !== 'undefined' ? window : globalThis);