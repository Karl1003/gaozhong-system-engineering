/* lab-gear-registry.js — 器材注册表与装配（L3 装置层，T-054 合入）
 * 责任：每件器材一条登记（元数据＋绘制＋端口），实验按 id 取用、按端口装配；
 *       不碰 DOM，不算读数（读数在 lab-gear-geom）。
 * 端口（port）：器材身上的接口点，用归一化坐标（相对 560×360 画布，x/y ∈ 0..1）。
 *   role 决定「能不能接」：neck↔neck / neck↔tube-end / mouth↔funnel-stem /
 *   stem↔clamp / clamp↔rod / base↔bench / lead↔lead。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.LabGearRegistry = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var META = {}, FNS = {}, PORTS = {}, ORDER = [];
  var P = null;

  /* 端口角色兼容表：a 能接 b（双向） */
  var COMPAT = [
    ['neck', 'neck'], ['neck', 'tube-end'], ['neck', 'stopper'], ['neck', 'funnel-stem'],
    ['mouth', 'funnel-stem'], ['mouth', 'tube-end'], ['mouth', 'pour'],
    ['stem', 'clamp'], ['clamp', 'rod'], ['rod', 'base'],
    ['base', 'bench'], ['lead', 'lead'], ['tip', 'sample'], ['grip', 'tool'],
    ['clamp', 'clamp'], ['clamp', 'funnel-stem'], ['clamp', 'mouth'], ['clamp', 'neck'], ['heat', 'body'],
    ['body', 'clamp'], ['mouth', 'dropper']
  ];

  function ok(a, b) {
    for (var i = 0; i < COMPAT.length; i++) {
      var p = COMPAT[i];
      if ((p[0] === a && p[1] === b) || (p[0] === b && p[1] === a)) return true;
    }
    return false;
  }

  function register(id, meta, fn, ports) {
    if (!id || typeof id !== 'string') throw new Error('器材 id 必须是字符串');
    if (typeof fn !== 'function') throw new Error(id + ' 缺绘制函数');
    if (!META[id]) ORDER.push(id);
    META[id] = meta;
    FNS[id] = fn;
    PORTS[id] = ports || [];
  }

  /* 已有 12 件的端口：让它们也能被装配 */
  var LEGACY_PORTS = {
    balance:  [{ id: 'base', role: 'bench', x: 0.5, y: 0.86 }, { id: 'pan', role: 'bench', x: 0.28, y: 0.36 }],
    cylinder: [{ id: 'mouth', role: 'mouth', x: 0.5, y: 0.12 }, { id: 'base', role: 'bench', x: 0.5, y: 0.82 }],
    burette:  [{ id: 'tip', role: 'tube-end', x: 0.5, y: 0.86 }, { id: 'top', role: 'clamp', x: 0.5, y: 0.10 }],
    flask:    [{ id: 'neck', role: 'neck', x: 0.5, y: 0.18 }, { id: 'base', role: 'bench', x: 0.5, y: 0.84 }],
    lamp:     [{ id: 'flame', role: 'heat', x: 0.5, y: 0.41 }, { id: 'base', role: 'bench', x: 0.5, y: 0.86 }],
    tube:     [{ id: 'body', role: 'body', x: 0.5, y: 0.55 }, { id: 'mouth', role: 'mouth', x: 0.5, y: 0.26 },
               { id: 'bottom', role: 'body', x: 0.5, y: 0.83 }],
    dropper:  [{ id: 'tip', role: 'dropper', x: 0.52, y: 0.72 }, { id: 'bulb', role: 'grip', x: 0.52, y: 0.16 }],
    ticker:   [{ id: 'tape', role: 'clamp', x: 0.62, y: 0.44 }, { id: 'base', role: 'bench', x: 0.3, y: 0.72 }],
    incline:  [{ id: 'top', role: 'clamp', x: 0.86, y: 0.30 }, { id: 'base', role: 'bench', x: 0.2, y: 0.84 }],
    spring:   [{ id: 'hook', role: 'clamp', x: 0.5, y: 0.80 }],
    thermo:   [{ id: 'bulb', role: 'dropper', x: 0.5, y: 0.80 }],
    micro:    [{ id: 'stage', role: 'bench', x: 0.42, y: 0.62 }]
  };

  /* 接管已有 12 件（lab-gear-geom 的 META + lab-gear-draw 的 FNS） */
  function adopt(geom, draw) {
    if (!geom || !draw) return;
    P = draw.P;
    Object.keys(draw.FNS).forEach(function (id) {
      var m = geom.META[id] || { name: id, subject: '', refs: 0, spec: '' };
      register(id, m, draw.FNS[id], PORTS[id] || LEGACY_PORTS[id] || []);
    });
  }

  function list() {
    return ORDER.map(function (id) {
      var m = META[id];
      return { id: id, name: m.name, subject: m.subject, refs: m.refs || 0,
               spec: m.spec || '', cat: m.cat || 'gear', ports: PORTS[id].length };
    });
  }

  function get(id) { return META[id]; }

  function draw(ctx, id, model, w, h) {
    var fn = FNS[id];
    if (!fn) throw new Error('未注册器材：' + id);
    var VW = 560, VH = 360, sc = Math.min(w / VW, h / VH);
    ctx.save();
    ctx.translate((w - VW * sc) / 2, (h - VH * sc) / 2);
    ctx.scale(sc, sc);
    fn(ctx, VW, VH, model || {}, P);
    ctx.restore();
  }

  /* 把一件器材画在装配图的指定位置（中心 cx,cy，缩放 scale） */
  function drawAt(ctx, id, model, cx, cy, scale) {
    var fn = FNS[id];
    if (!fn) throw new Error('未注册器材：' + id);
    ctx.save();
    ctx.translate(cx - 280 * scale, cy - 180 * scale);
    ctx.scale(scale, scale);
    fn(ctx, 560, 360, model || {}, P);
    ctx.restore();
  }

  /* 自动摆位：根成员固定在给定位置，其余成员按「端口重合」推出坐标 */
  function layout(app) {
    var members = (app.members || []).map(function (m) {
      return { key: m.key || m.id, id: m.id, x: m.x == null ? 0.5 : m.x, y: m.y == null ? 0.5 : m.y,
               fixed: !!m.root, m: m.m || {} };
    });
    var byKey = {};
    members.forEach(function (m) { byKey[m.key] = m; });
    function port(m, pid) {
      var ps = PORTS[m.id] || [];
      for (var i = 0; i < ps.length; i++) if (ps[i].id === pid) return ps[i];
      return null;
    }
    for (var pass = 0; pass < 8; pass++) {
      var changed = false;
      (app.links || []).forEach(function (l) {
        if (l.place === false) return;                 /* 只校验不摆位（如「颈口对准烧杯口」） */
        var a = l.a.split(':'), b = l.b.split(':');
        var A = byKey[a[0]], B = byKey[b[0]];
        if (!A || !B) return;
        var pa = port(A, a[1]), pb = port(B, b[1]);
        if (!pa || !pb) return;
        if (!A.fixed && !B.fixed) return;               /* 两个都自由：等另一条边带动 */
        var at = l.at;                       /* 该接口的目标位置（归一化）；给了就按它摆 */
        if (at && A.fixed && !B.fixed) {
          B.x = at[0] - (pb.x - 0.5); B.y = at[1] - (pb.y - 0.5); B.fixed = true; changed = true;
        } else if (at && B.fixed && !A.fixed) {
          A.x = at[0] - (pa.x - 0.5); A.y = at[1] - (pa.y - 0.5); A.fixed = true; changed = true;
        } else if (at && !A.fixed && !B.fixed) {
          A.x = at[0] - (pa.x - 0.5); A.y = at[1] - (pa.y - 0.5); A.fixed = true;
          B.x = at[0] - (pb.x - 0.5); B.y = at[1] - (pb.y - 0.5); B.fixed = true; changed = true;
        } else if (A.fixed && !B.fixed) {
          B.x = A.x + pa.x - pb.x; B.y = A.y + pa.y - pb.y; B.fixed = true; changed = true;
        } else if (B.fixed && !A.fixed) {
          A.x = B.x + pb.x - pa.x; A.y = B.y + pb.y - pa.y; A.fixed = true; changed = true;
        }
      });
      if (!changed) break;
    }
    return members;
  }

  /* 装配：members 是 [{id, x, y, root}]（归一化），links 是 [{a:'flask:neck', b:'tube:left'}] */
  function assemble(app) {
    var res = { ok: true, links: [], errors: [], warn: [] };
    var placed = layout(app);
    var byId = {};
    placed.forEach(function (m) {
      byId[m.key || m.id] = m;
      if (!FNS[m.id]) res.errors.push('未注册器材：' + m.id);
    });
    (app.links || []).forEach(function (l) {
      var pa = l.a.split(':'), pb = l.b.split(':');
      var A = byId[pa[0]], B = byId[pb[0]];
      if (!A || !B) { res.errors.push('连接引用了不存在的器材：' + l.a + ' / ' + l.b); return; }
      var portA = (PORTS[A.id] || []).filter(function (p) { return p.id === pa[1]; })[0];
      var portB = (PORTS[B.id] || []).filter(function (p) { return p.id === pb[1]; })[0];
      if (!portA) { res.errors.push(A.id + ' 没有端口 ' + pa[1]); return; }
      if (!portB) { res.errors.push(B.id + ' 没有端口 ' + pb[1]); return; }
      var dx = (portA.x - portB.x) + (A.x - B.x), dy = (portA.y - portB.y) + (A.y - B.y);
      var dist = Math.sqrt(dx * dx + dy * dy);
      var compat = ok(portA.role, portB.role);
      res.links.push({ a: l.a, b: l.b, roleA: portA.role, roleB: portB.role,
                       compat: compat, gap: +dist.toFixed(3) });
      if (!compat) res.errors.push(portA.role + ' 接不上 ' + portB.role + '（' + l.a + ' ↔ ' + l.b + '）');
      else if (dist > 0.25) res.warn.push(l.a + ' 与 ' + l.b + ' 相距 ' + dist.toFixed(2) + '（对准度偏低，可微调位置）');
    });
    res.ok = res.errors.length === 0;
    return res;
  }

  return { register: register, adopt: adopt, list: list, get: get, draw: draw,
           layout: layout, drawAt: drawAt, assemble: assemble, PORTS: PORTS, COMPAT: COMPAT, roleOk: ok,
           get palette() { return P; } };
});
