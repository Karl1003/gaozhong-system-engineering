
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var TUBE = C.cylinder(0.009, 0.0125, 0.045, 10, false), CONE = C.cylinder(0.004, 0.009, 0.012, 10, true);
  var LIQ = C.cylinder(0.0095, 0.0095, 0.022, 8, true), CAP = C.cylinder(0.0135, 0.0135, 0.008, 10, true), BAND = C.box(0.026, 0.008, 0.002);
  M.add('pcrTube', '微量离心管', '1.5 mL 微量离心管：装 PCR 产物或 DNA Marker。加样后盖紧管盖、瞬时离心，避免污染。', [0.055, 0.09, 0.055], function (d) {
    d = d || {}; var out = [], lc = Array.isArray(d.color) ? d.color : [184, 214, 238], cc = Array.isArray(d.capColor) ? d.capColor : [210, 82, 68];
    out.push(it(TUBE, [0, 0.034, 0], [202, 228, 236], { alpha: 0.46, double: true, spec: 0.75 }));
    out.push(it(CONE, [0, 0.008, 0], [202, 228, 236], { alpha: 0.5, double: true }));
    out.push(it(LIQ, [0, 0.017, 0], lc, { alpha: 0.82 }));
    out.push(it(CAP, [0, 0.06, 0], cc, { spec: 0.35 }));
    out.push(it(BAND, [0, 0.036, 0.0125], [244, 240, 222], {}));
    return out;
  }, [0, 0.095, 0]);
})();
