
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  var K_SPRING = 24.5, M0 = 0.05, MAXN = 4;
  function sync(S) {
    var sp = K.obj(S, 'spring'), d = sp.data;
    d.k = K_SPRING;
    d.stretch = d.load * M0 * K.g() / K_SPRING;
  }
  function addWeight(S) {
    var d = K.obj(S, 'spring').data, f = S.flags;
    if (!f.zeroed) return msg('先把未挂钩码时指针所指的刻度记为原长 x₀，再挂钩码。', 'warn');
    if (d.load >= MAXN) return msg('已经挂满 4 个 50 g 钩码，再挂就超过弹簧的弹性限度了。请核对数据并记入记录本。', 'warn');
    d.load++; sync(S);
    var g = K.g(), F = d.load * M0 * g, dx = F / K_SPRING * 100;
    return msg('挂上第 ' + d.load + ' 个 50 g 钩码：拉力 F = ' + d.load + '×' + M0 + '×' + K.gFmt(g) + ' = ' + F.toFixed(2) + ' N，指针下移 Δx = ' + dx.toFixed(2) + ' cm。', 'ok');
  }
  K.add({
    id: 'phy-mech-spring', station: 'mech', subject: 'phy', title: '探究弹簧弹力与形变量的关系',
    goal: '先记录弹簧原长，再逐个挂上 50 g 钩码，从刻度尺读出弹簧伸长量 Δx，验证 F = kΔx 并求劲度系数 k。',
    note: ['先选中弹簧悬挂架，点“记录原长 x₀”（未挂钩码时指针指在 0.00 cm）。', '把台面上的钩码拖到弹簧悬挂架上松手，每拖一次挂上 1 个 50 g 钩码（也可选中弹簧架点“加挂 50 g 钩码”），依次挂到 4 个。', '每个钩码对弹簧的拉力 F = mg（m = 50 g = 0.05 kg）；指针下移量就是伸长量 Δx。', '在弹性限度内 F 与 Δx 成正比，比值 k = F/Δx 为弹簧的劲度系数，由弹簧本身决定。'],
    safety: ['挂钩码时轻挂轻放，不要拉拽弹簧超过弹性限度；超过后弹簧不能恢复原长，胡克定律不再适用。', '铁架台要放稳，避免倾倒砸伤。'],
    setup: function (S) {
      K.mk(S, { uid: 'spring', model: 'springStand', label: '弹簧悬挂架（带刻度尺）', x: -0.16, z: -0.04, fixed: true, data: { load: 0, k: K_SPRING } });
      K.mk(S, { uid: 'weights', model: 'hookWeight', label: '钩码（50 g）', x: 0.42, z: 0.12, data: { count: 3 } });
      S.flags = { zeroed: false };
      sync(S);
    },
    steps: [
      { text: '记录弹簧原长（未挂钩码时指针位置 x₀）', hint: '选中弹簧悬挂架，点“记录原长 x₀（0.00 cm）”。', target: function (S) { return S.flags.zeroed ? null : 'spring'; }, done: function (S) { return !!S.flags.zeroed; } },
      { text: '把 50 g 钩码挂到弹簧下端', hint: '按住台面上的钩码拖到弹簧悬挂架上松手；也可选中弹簧架点“加挂 50 g 钩码”。', target: function (S) { return S.flags.zeroed && K.obj(S, 'spring').data.load < 1 ? 'weights' : null; }, done: function (S) { return K.obj(S, 'spring').data.load >= 1; } },
      { text: '逐个加挂钩码到 4 个，记录每次的拉力 F 与伸长量 Δx', hint: '每挂 1 个读一次：4 个钩码对应 4 组 F 与 Δx，看它们是否成正比。', target: function (S) { return K.obj(S, 'spring').data.load < MAXN ? 'weights' : null; }, done: function (S) { return K.obj(S, 'spring').data.load >= MAXN; } },
      { text: '计算劲度系数 k = F/Δx，记入记录本', hint: '任取一组数据求 k，再看其他组是否相同；确认后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var d = K.obj(S, 'spring').data, f = S.flags;
      if (obj.uid === 'spring') {
        var out = [];
        if (!f.zeroed) out.push({ id: 'zero', label: '记录原长 x₀（0.00 cm）', primary: true });
        out.push({ id: 'add', label: '加挂 50 g 钩码（最多 4 个）', primary: f.zeroed && d.load < MAXN, disabled: d.load >= MAXN });
        out.push({ id: 'reset', label: '取下全部钩码，重新实验', disabled: d.load === 0 });
        return out;
      }
      if (obj.uid === 'weights') return [{ id: 'hang', label: '挂到弹簧下端', primary: true, disabled: d.load >= MAXN }];
      return [];
    },
    act: function (S, obj, id) {
      var d = K.obj(S, 'spring').data, f = S.flags;
      if (id === 'zero') { f.zeroed = true; sync(S); return msg('已记录弹簧原长：未挂钩码时指针指在刻度尺 0.00 cm 处，x₀ = 0.00 cm。', 'ok'); }
      if (id === 'add' || id === 'hang') return addWeight(S);
      if (id === 'reset') { d.load = 0; sync(S); return msg('已取下全部钩码，弹簧恢复原长，可重新挂码。', ''); }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (dst.uid === 'spring' && src.model === 'hookWeight') { var r = addWeight(S); return { handled: r.tone === 'ok', msg: r.msg, tone: r.tone || '' }; }
      if (src.model === 'hookWeight' && dst.model === 'springStand') { var r2 = addWeight(S); return { handled: r2.tone === 'ok', msg: r2.msg, tone: r2.tone || '' }; }
      return null;
    },
    tag: function (S, obj) {
      var d = K.obj(S, 'spring').data, g = K.g();
      if (obj.uid === 'spring') return d.load ? ('挂 ' + d.load + ' 个 · Δx = ' + (d.load * M0 * g / K_SPRING * 100).toFixed(2) + ' cm') : (S.flags.zeroed ? '已记录原长' : '未挂钩码');
      if (obj.uid === 'weights') return '50 g × 3 备用';
      return '';
    },
    phenomenon: function (S) {
      var d = K.obj(S, 'spring').data, f = S.flags, out = [];
      if (!d.load) { if (f.zeroed) out.push({ uid: 'spring', text: '原长 x₀ = 0.00 cm', tone: '' }); return out; }
      var dx = d.load * M0 * K.g() / K_SPRING * 100;
      if (d.load >= MAXN) out.push({ uid: 'spring', text: '指针下移 Δx = ' + dx.toFixed(2) + ' cm · k = ' + K_SPRING.toFixed(1) + ' N/m', tone: 'ok' });
      else out.push({ uid: 'spring', text: '指针下移 Δx = ' + dx.toFixed(2) + ' cm', tone: 'ok' });
      return out;
    },
    readouts: function (S) {
      var d = K.obj(S, 'spring').data, f = S.flags, g = K.g();
      var F = d.load * M0 * g, dx = F / K_SPRING * 100;
      return [
        { label: '原长记录 x₀', value: f.zeroed ? '0.00 cm（已记录）' : '未记录' },
        { label: '钩码数量 / 总质量', value: d.load + ' 个 / ' + (d.load * 50) + ' g' },
        { label: '弹簧拉力 F = mg', value: d.load ? F.toFixed(2) + ' N' : '0 N' },
        { label: '指针读数与伸长量 Δx', value: d.load ? (dx / 100).toFixed(2) + ' cm / Δx = ' + dx.toFixed(2) + ' cm' : '0.00 cm' },
        { label: '劲度系数 k = F/Δx', value: d.load ? (F / (dx / 100)).toFixed(1) + ' N/m' : '—' }
      ];
    },
    result: function (S) {
      var d = K.obj(S, 'spring').data, f = S.flags, g = K.g();
      if (!(f.zeroed && d.load >= MAXN)) return null;
      var F1 = M0 * g, F4 = 4 * M0 * g, dx1 = F1 / K_SPRING * 100, dx4 = F4 / K_SPRING * 100, k = F4 / (dx4 / 100);
      return {
        ok: true,
        title: '胡克定律实验完成 · k = ' + k.toFixed(1) + ' N/m',
        lines: [
          '每个钩码质量 m₀ = 50 g = 0.050 kg，拉力 F₁ = m₀g = ' + F1.toFixed(2) + ' N（g = ' + K.gFmt(g) + ' m·s⁻²，' + K.gTag() + '）。',
          '挂 1、2、3、4 个钩码时：F 依次为 ' + [1, 2, 3, 4].map(function (n) { return (n * F1).toFixed(2); }).join(' / ') + ' N；Δx 依次为 ' + [1, 2, 3, 4].map(function (n) { return (n * M0 * g / K_SPRING * 100).toFixed(2); }).join(' / ') + ' cm。',
          'Δx 与 F 成正比，比值 k = F/Δx = ' + k.toFixed(1) + ' N/m；同一根弹簧的 k 是定值，与拉力大小无关。',
          '结论：在弹性限度内，弹簧的弹力与形变量成正比，F = kΔx（胡克定律）。'
        ],
        exp: '探究弹簧弹力与形变量的关系',
        sum: 'F = kΔx（弹性限度内）；4 个 50 g 钩码时 F = ' + F4.toFixed(2) + ' N、Δx = ' + dx4.toFixed(2) + ' cm，k = ' + k.toFixed(1) + ' N/m。'
      };
    }
  });
})();
