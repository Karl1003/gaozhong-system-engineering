/* lab-apparatus.js — 装置装配（T-054 合入）：把器材按端口拼成装置，并校验「接不接得上」。
 * 依赖：lab-gear-registry（注册表 / 端口 / 自动摆位）。不碰 DOM。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.LabApparatus = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var VW = 560, VH = 360;

  /* 四套装置：root 成员固定，其余成员由端口求解位置 */
  var APPS = [
    { id: 'heatTube', name: '加热试管', subject: 'chem',
      desc: '铁架台夹住试管上部，酒精灯在管底加热；管口不对人，液体不超过 1/3。',
      members: [
        { key: 'stand', id: 'stand', x: 0.32, y: 0.62, root: true },
        { key: 'tube', id: 'tube', m: { fill: 0.3, angle: 40 } },
        { key: 'lamp', id: 'lamp', m: { level: 0.6 } }
      ],
      links: [{ a: 'stand:clamp', b: 'tube:body' },
              { a: 'tube:bottom', b: 'lamp:flame' }] },

    { id: 'gasCollect', name: '制气并收集', subject: 'chem',
      desc: '圆底烧瓶口接弯管，导管另一端伸到集气瓶口——接头必须同径、气密。',
      members: [
        { key: 'flask', id: 'flaskRB', x: 0.28, y: 0.55, root: true, m: { level: 0.35 } },
        { key: 'tube', id: 'tubeElbow' },
        { key: 'jar', id: 'gasJar' }
      ],
      links: [{ a: 'flask:neck', b: 'tube:left' },
              { a: 'tube:right', b: 'jar:mouth' }] },

    { id: 'filter', name: '过滤', subject: 'chem',
      desc: '漏斗放在铁圈上，颈口靠烧杯内壁，滤纸三折、液面低于滤纸边缘。',
      members: [
        { key: 'stand', id: 'stand', x: 0.26, y: 0.62, root: true },
        { key: 'funnel', id: 'funnel', x: 0.50, y: 0.46, root: true },
        { key: 'beaker', id: 'beaker', x: 0.50, y: 0.86, root: true, m: { level: 0.25 } }
      ],
      links: [{ a: 'stand:ring', b: 'funnel:cup', place: false },
              { a: 'funnel:stem', b: 'beaker:mouth', place: false }] },

    { id: 'wrongLink', name: '错误示范：漏斗接酒精灯', subject: 'chem',
      desc: '故意把漏斗颈接到酒精灯焰口——端口角色不兼容，装配必须报错而不是「看着像」。',
      members: [
        { key: 'funnel', id: 'funnel', x: 0.40, y: 0.36, root: true },
        { key: 'lamp', id: 'lamp', m: { level: 0.6 } }
      ],
      links: [{ a: 'funnel:stem', b: 'lamp:flame', at: [0.50, 0.48] }] }
  ];

  function need(Gear) {
    if (!Gear) throw new Error('装置装配需要注册表 LabGearRegistry');
    return Gear;
  }

  function list() {
    return APPS.map(function (a) {
      return { id: a.id, name: a.name, subject: a.subject, desc: a.desc, members: a.members.length };
    });
  }

  function build(Gear, id) {
    var app = null;
    for (var i = 0; i < APPS.length; i++) if (APPS[i].id === id) app = APPS[i];
    if (!app) throw new Error('未知装置：' + id);
    var placed = Gear.layout(app);
    var result = Gear.assemble(app);
    return { id: app.id, name: app.name, desc: app.desc, members: placed, links: app.links, result: result };
  }

  /* 画：台面 + 成员 + 连接线（绿=接上，红=接不上） */
  function draw(ctx, w, h, Gear, built, opts) {
    need(Gear);
    var P = Gear.palette || {};
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = P.bg || '#f7f8f6'; ctx.fillRect(0, 0, w, h);
    var k = Math.min(w / VW, h / VH);
    var ox = (w - VW * k) / 2, oy = (h - VH * k) / 2;
    /* 台面 */
    ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k);
    ctx.fillStyle = 'rgba(138,109,70,0.06)'; ctx.fillRect(0, 332, VW, 28);
    ctx.strokeStyle = P.metalDark || '#5b6672'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 332); ctx.lineTo(VW, 332); ctx.stroke();
    ctx.restore();

    var ms = built.members, scale = 0.40, LIFT = 0.82;
    function pt(key, pid) {
      var m = null;
      for (var i = 0; i < ms.length; i++) if (ms[i].key === key) m = ms[i];
      if (!m) return null;
      var ports = Gear.PORTS[m.id] || [];
      var p = null;
      for (var j = 0; j < ports.length; j++) if (ports[j].id === pid) p = ports[j];
      if (!p) return null;
      var cx = ox + m.x * VW * k, cy = oy + (0.04 + m.y * LIFT) * VH * k;
      return { x: cx - 280 * scale * k + p.x * 560 * scale * k,
               y: cy - 180 * scale * k + p.y * 360 * scale * k };
    }
    /* 成员 */
    ms.forEach(function (m) {
      Gear.drawAt(ctx, m.id, m.m || {}, ox + m.x * VW * k, oy + (0.04 + m.y * LIFT) * VH * k, scale * k);
    });
    /* 连接线 */
    built.links.forEach(function (l) {
      var a = l.a.split(':'), b = l.b.split(':');
      var pa = pt(a[0], a[1]), pb = pt(b[0], b[1]);
      if (!pa || !pb) return;
      var link = null;
      built.result.links.forEach(function (x) { if (x.a === l.a && x.b === l.b) link = x; });
      var good = link && link.compat;
      ctx.save();
      ctx.strokeStyle = good ? (P.ok || '#009e73') : (P.warn || '#d55e00');
      ctx.lineWidth = 2.4; ctx.setLineDash(good ? [] : [6, 4]);
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(pa.x, pa.y, 4, 0, Math.PI * 2);
      ctx.beginPath(); ctx.arc(pb.x, pb.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = ctx.strokeStyle; ctx.fill();
      ctx.restore();
    });
    /* 状态 */
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = built.result.ok ? (P.ok || '#009e73') : (P.warn || '#d55e00');
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(built.result.ok ? '装配通过：' + built.result.links.length + ' 处接口全部兼容'
                                 : '装配失败：' + built.result.errors[0], 10, 14);
  }

  return { list: list, build: build, draw: draw, APPS: APPS };
});
