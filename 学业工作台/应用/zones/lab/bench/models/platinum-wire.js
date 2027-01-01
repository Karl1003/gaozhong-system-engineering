
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var HANDLE = C.box(0.085, 0.007, 0.014), FERRULE = C.box(0.008, 0.011, 0.018);
  var END_CAP = C.box(0.007, 0.011, 0.018), BAND = C.box(0.005, 0.010, 0.017);
  var NECK = C.box(0.032, 0.003, 0.006), WIRE = C.box(0.058, 0.0018, 0.0018);
  var LOOP = G.torus(0.0058, 0.0011, 12, 4), BEAD = C.sphere(0.0052, 8, 5), DROP = C.sphere(0.0032, 6, 4);
  M.add('platinumWire', '焰色铂丝', '焰色试验用铂丝：玻璃手柄前端嵌一段铂丝，末端弯成小环，用于蘸取固体试样或稀盐酸。铂丝化学性质稳定、灼烧时不产生明显焰色；每次换试样前必须蘸稀盐酸并在外焰上灼烧至无色，防止残留试样互相干扰。不能用玻璃棒代替铂丝——玻璃中含钠，灼烧会呈黄色火焰。', [0.19, 0.04, 0.06], function (d, t) {
    d = d || {};
    var out = [], dy = d.inFlame ? 0.138 : 0, y = 0.012 + dy, dec = d.inFlame ? 3.16 : 0;
    var o = function (extra) { var q = { spec: 0.62 }; if (dec) q.decal = dec; if (extra) for (var k in extra) q[k] = extra[k]; return q; };
    out.push(it(HANDLE, [-0.052, y, 0], [78, 58, 42], o({ spec: 0.32 })));
    out.push(it(END_CAP, [-0.0945, y, 0], [154, 122, 68], o({ spec: 0.7 })));
    out.push(it(BAND, [-0.075, y, 0], [176, 142, 78], o({ spec: 0.76 })));
    out.push(it(FERRULE, [-0.011, y, 0], [176, 142, 78], o({ spec: 0.76 })));
    out.push(it(NECK, [0.0055, y, 0], [188, 194, 198], o({ spec: 0.82 })));
    out.push(it(WIRE, [0.0505, y, 0], [208, 214, 218], o({ spec: 0.86 })));
    out.push(it(LOOP, [0.080, y, 0], [212, 218, 222], o({ rot: [Math.PI / 2, 0, 0], spec: 0.86 })));
    var sp = M.ease(M.prog(d, t, 'sample', 0.6));
    if (d.sample && sp > 0.02) {
      var sc = Array.isArray(d.sampleColor) ? d.sampleColor : [238, 236, 226];
      out.push(it(BEAD, [0.080, y, 0], sc, o({ scale: 0.55 + 0.45 * sp, alpha: Math.min(1, 0.3 + sp * 0.7), spec: 0.42 })));
    }
    if (d.wet) out.push(it(DROP, [0.080, y - 0.0075, 0.002], [210, 234, 244], o({ alpha: 0.78, spec: 0.9 })));
    return out;
  }, [0, 0.055, 0]);
})();
