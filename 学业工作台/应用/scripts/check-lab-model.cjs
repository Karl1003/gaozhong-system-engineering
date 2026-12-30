/* check-lab-model.cjs — 产品侧实验室建模内核回归（T-052 自候选 _test.js 合入；Node，无 DOM）
 * 期望值全部按教材公式手算：物质的量三兄弟、稀释、限量试剂、pH、滴定反演、有效数字、误差方向。
 * 用法：node _test.js；末行应为 PASS n / FAIL 0。
 */
var LM = require('../zones/lab/lab-model.js');
var D = require('../zones/lab/lab-model-drop.js');
var T = require('../zones/lab/lab-model-titration.js');
var L = require('../zones/lab/lab-model-lab.js');
var A = require('../zones/lab/lab-model-atom.js');
var EQ = require('../zones/lab/lab-model-equilibrium.js');

var ok = 0, fails = [];
function eq(n, got, want) { if (String(got) === String(want)) ok++; else fails.push(n + ' → got ' + JSON.stringify(got) + ' want ' + JSON.stringify(want)); }
function close(n, got, want, eps) { if (Math.abs(got - want) <= (eps || 1e-9)) ok++; else fails.push(n + ' → got ' + got + ' want≈' + want); }
function has(n, got, part) { if (String(got).indexOf(part) >= 0) ok++; else fails.push(n + ' → got ' + JSON.stringify(got) + ' 未含 ' + JSON.stringify(part)); }
function throws(n, fn) { try { fn(); fails.push(n + ' → 期望抛错但没有'); } catch (e) { ok++; } }

/* ---------- 一、物质的量三兄弟 ---------- */
close('0.5844 g NaCl → 0.01 mol', LM.mol(0.5844, LM.M.NaCl), 0.01);
close('0.01 mol NaCl 质量', LM.mass(0.01, LM.M.NaCl), 0.5844);
close('0.01 mol 溶于 100 mL → 0.1 mol/L', LM.conc(0.01, 0.1), 0.1);
close('0.1 mol/L × 0.1 L → 0.01 mol', LM.nOf(0.1, 0.1), 0.01);
close('称 0.5844 g 配 100 mL → 0.1 mol/L', LM.concOfMass(0.5844, LM.M.NaCl, 0.1), 0.1);
close('1 mL = 0.001 L', LM.mL(1), 0.001);
throws('体积为负要抛错', function () { LM.mL(-1); });
throws('质量非数要抛错', function () { LM.mol('a', 18); });

/* ---------- 二、稀释与混合 ---------- */
close('1 mol/L 10 mL 稀释到 100 mL → 0.1', LM.dilute(1, 0.01, 0.1), 0.1);
throws('稀释后体积小于原体积要抛错', function () { LM.dilute(1, 0.1, 0.05); });
var mx = LM.mix([{ c: 0.2, V: 0.05 }, { c: 0, V: 0.05 }]);
close('20 mL 0.2 + 20 mL 水 → 0.1', mx.c, 0.1);
close('混合后总体积', mx.V, 0.1);

/* ---------- 三、限量试剂 ---------- */
var lim = LM.limiting([{ name: 'H2', n: 4, coef: 2 }, { name: 'O2', n: 1, coef: 1 }]);
eq('2H2+O2 的限量试剂是 O2', lim.limiting, 'O2');
close('反应进度 ξ = 1 mol', lim.extent, 1);
close('H2 剩余 2 mol', lim.left[0].n, 2);

/* ---------- 四、有效数字与误差 ---------- */
eq('sig(0.1,3)', LM.sig(0.1, 3), '0.100');
eq('sig(12345,3) 走科学计数', LM.sig(12345, 3), '1.23e4');
eq('sig(2.7747e-3,3)', LM.sig(0.0027747, 3), '0.00277');
eq('sig(1.6704e21,3)', LM.sig(1.6704e21, 3), '1.67e21');
close('相对误差 (0.1→0.104)', LM.relErr(0.1, 0.104), 0.04);
close('相对误差最坏合成 1%+2%', LM.combineRelErr([0.01, 0.02]), 0.03);
close('相对误差方均根', LM.combineRelErr([0.01, 0.02], 'rms'), Math.sqrt(0.0005));

/* ---------- 五、强酸强碱 pH 与滴定 ---------- */
close('0.1 mol/L HCl 的 pH', LM.pHofStrongAcid(0.1), 1);
close('0.1 mol/L NaOH 的 pH', LM.pHofStrongBase(0.1), 13);
close('滴定 0 体积时 pH=1', LM.pHAt(0.1, 20, 0.1, 0), 1);
close('等当点 pH=7', LM.pHAt(0.1, 20, 0.1, 20), 7);
close('加 40 mL 时 pH≈12.52', LM.pHAt(0.1, 20, 0.1, 40), 12.523, 0.01);
close('等当点体积 20 mL', LM.eqVolume(0.1, 20, 0.1), 20);
close('反演 0.1×20.8/20 = 0.104', LM.backCalc(0.1, 20.8, 20), 0.104);
var cv = LM.titrationCurve({ cAnalyte: 0.1, VAnalyte_mL: 20, cTitrant: 0.1 });
eq('曲线含等当点', cv.curve.some(function (p) { return p.V === 20; }), true);
eq('曲线单调不减', cv.curve.every(function (p, i) { return i === 0 || p.pH >= cv.curve[i - 1].pH - 1e-9; }), true);
var ph = LM.indicatorFor('phenolphthalein');
eq('酚酞 7 无色', ph.color(7), '无色');
eq('酚酞 9 在过渡区', ph.color(9), '过渡色');
eq('酚酞 10.5 红色', ph.color(10.5), '红色');
eq('酚酞 8.5 过渡色', ph.color(8.5), '过渡色');
eq('甲基橙下限 3.1', LM.indicatorFor('methylOrange').range[0], 3.1);
throws('未知指示剂要抛错', function () { LM.indicatorFor('litmus'); });

/* ---------- 六、一滴水 ---------- */
var dw = LM.dropWater(0.05);
close('一滴水 0.05 g', dw.mass_g, 0.05);
close('一滴水 2.77e-3 mol', dw.n_mol, 2.7747e-3, 1e-7);
close('一滴水分子数 1.67e21', dw.N, 1.6704e21, 1e18);
has('一滴水说明含分子数', D.drop().say, '含水分子约');

/* ---------- 七、配制与误差（必修一高频） ---------- */
var pr = D.prep({ c: 0.1, V_mL: 100, M: LM.M.NaCl });
close('配 100 mL 0.1 mol/L NaCl 需 0.5844 g', pr.mass_g, 0.5844, 1e-4);
eq('配制步骤 7 步', pr.steps.length, 7);
has('器材含 100 mL 容量瓶', pr.apparatus.join('|'), '容量瓶 100 mL');
has('步骤含定容', pr.steps.join('|'), '定容');
var errs = D.configErrors();
eq('误差项 6 条', errs.length, 6);
eq('未洗涤 → 偏小', errs.filter(function (e) { return e.id === 'no-wash'; })[0].result, '偏小');
eq('俯视 → 偏大', errs.filter(function (e) { return e.id === 'look-down'; })[0].result, '偏大');
eq('仰视 → 偏小', errs.filter(function (e) { return e.id === 'look-up'; })[0].result, '偏小');
eq('未冷却 → 偏小', errs.filter(function (e) { return e.id === 'hot'; })[0].result, '偏小');
var q1 = D.quantify('look-down', 1.02);
eq('俯视 2% → 浓度偏大', q1.direction, '偏大');
close('俯视 2% 的倍数', q1.ratio, 1.02, 1e-9);
throws('未知误差项要抛错', function () { D.quantify('nope', 1.02); });

/* ---------- 八、滴定反演（选必一拓展） ---------- */
var run = T.run({ cAnalyte: 0.1, VAnalyte_mL: 20, cTitrant: 0.1 });
close('终点体积 ≈ 20.001 mL', run.endPointV, 20.001, 0.002);
close('反演浓度 ≈ 0.1', run.cBack, 0.1, 1e-4);
eq('强酸强碱 + 酚酞 相对误差 < 0.1%', T.verdict(run.relErr, 0.001).pass, true);
var run2 = T.run({ cAnalyte: 0.104, VAnalyte_mL: 20, cTitrant: 0.1 });
close('未知 0.104 → 反演回 0.104', run2.cBack, 0.104, 1e-4);
eq('反演结果不依赖「写死的真实值」', typeof run2.cBack, 'number');
var runV = T.run({ cAnalyte: 0.12, VAnalyte_mL: 20, cTitrant: 0.1, VEnd_mL: 20.8 });
close('给定终点体积 20.80 → 反演 0.104', runV.cBack, 0.104, 1e-9);
close('给定终点体积带符号误差 -13.333%', runV.signedRelErr, -0.133333, 1e-4);
var runV2 = T.run({ cAnalyte: 0.12, VAnalyte_mL: 20, cTitrant: 0.1, VEnd_mL: 24 });
close('真值 0.1200 终点 24.00 → 反演 0.1200', runV2.cBack, 0.12, 1e-9);
close('真值 0.1200 终点 24.00 → 误差 0', runV2.signedRelErr, 0, 1e-6);
close('甲基橙终点早于等当点 0.016 mL（pH 4.4）', T.endVAt(0.1, 20, 0.1, 4.4), 19.9841, 0.001);

/* ---------- 九、全真实验室操作层 ---------- */
eq('区域两个', Object.keys(L.ZONES).length, 2);
var s1 = L.session([
  { kind: 'dilute', reagent: '浓硫酸', order: 'acid-into-water', zone: 'bench' },
  { kind: 'gas', zone: 'hood', waste: 'toxic', note: '制氯气' }
]);
eq('合规操作全过', s1.ok, true);
eq('危废分 1 类', s1.wasteBins.length, 1);
eq('危废是含毒废液', s1.wasteBins[0].label, '含毒废液');
var s2 = L.session([{ kind: 'gas', zone: 'bench' }, { kind: 'dilute', reagent: '浓硫酸', order: 'acid-into-water' }]);
eq('通风橱外制气被拦截', s2.ok, false);
eq('拦截在第 1 步', s2.blockedAt, 1);
eq('后续步骤标记跳过', s2.steps[1].skipped, true);
has('拦截说明含通风橱', s2.summary, '通风橱');
eq('水倒入浓硫酸被拦截', L.plan([{ kind: 'dilute', reagent: '浓硫酸', order: 'water-into-acid' }]).pass, false);
eq('试管口对人被拦截', L.plan([{ kind: 'heat', mouthAway: false }]).issues[0].rule, 'heat-mouth');
eq('合规预检通过', L.plan([{ kind: 'heat', mouthAway: true }]).pass, true);
eq('危废词表 11 类（对齐 full-lab-data）', LM.wasteKeys().length, 11);
eq('危废标签', LM.wasteOf('acid').label, '酸性废液');
throws('未知危废要抛错', function () { LM.wasteOf('plasma'); });
throws('未知区域要抛错', function () { L.zoneOf('roof'); });

/* ---------- 十、尺度桥：一个电子 ↔ 一滴水 ---------- */
eq('氧的原子序数', A.atom('O').Z, 8);
eq('氧的相对原子质量', A.atom('O').A, 16);
eq('Na⁺ 电子数 10', A.ion('Na', 1).electrons, 10);
eq('Cl⁻ 电子数 18', A.ion('Cl', -1).electrons, 18);
eq('Na 的电子层 2/8/1', A.shells(11).join('/'), '2/8/1');
eq('O 的电子层 2/6', A.shells(8).join('/'), '2/6');
close('1 mol 粒子数 = 6.02e23', A.particles(1), 6.02e23, 1e17);
close('1 mol 氧原子含 8 mol 电子', A.electronMoles('O', 1), 8);
close('1 mol 氧原子电子数', A.electronCount('O', 1), 4.816e24, 1e21);
close('1 mol 电子电量 96485 C', A.faraday(1), 96485);
eq('一个电子的电荷量', A.oneElectron().charge_C, 1.602176634e-19);
eq('MnO₄⁻→Mn²⁺ 要 5 个电子', A.redox('MnO4-/Mn2+').electrons, 5);
eq('Cl₂→Cl⁻ 要 2 个电子', A.redox('Cl2/Cl-').electrons, 2);
var br = A.dropBridge(0.05);
close('一滴水 ≈ 1.67e21 个分子', br.molecules, 1.6704e21, 1e18);
close('一滴水 ≈ 5.01e21 个原子', br.atoms, 5.0112e21, 1e18);
close('一滴水 ≈ 1.67e22 个电子', br.electrons, 1.6704e22, 1e19);
has('桥接说明写到电子', br.text, '个电子');
close('一滴水的电子总电荷 ≈ 2677 C', br.charge_C, 1.6704e22 * 1.602176634e-19, 1);
throws('未知元素要抛错', function () { A.atom('Xx'); });
throws('未收录半反应要抛错', function () { A.redox('Zn2+/Zn'); });

/* ---------- 十一、平衡层：弱酸 / 缓冲 / 弱酸滴定 / 沉淀 ---------- */
close('0.1 mol/L 醋酸 pH≈2.87（教材 2.9）', EQ.pHweakAcid(EQ.KA.CH3COOH, 0.1), 2.8747, 0.01);
close('醋酸电离度 ≈1.33%', EQ.alpha(EQ.KA.CH3COOH, 0.1) * 100, 1.3327, 0.01);
close('0.1 mol/L 氨水 pH≈11.13', EQ.pHweakBase(EQ.KA.NH3, 0.1), 11.1253, 0.01);
close('缓冲 1:1 → pH = pKa', EQ.buffer(EQ.KA.CH3COOH, 1), 4.7447, 0.001);
close('缓冲 盐:酸 = 10 → pH = pKa+1', EQ.buffer(EQ.KA.CH3COOH, 10), 5.7447, 0.001);
close('bufferOf 0.1/0.1', EQ.bufferOf(EQ.KA.CH3COOH, 0.1, 0.1), 4.7447, 0.001);
close('半等当点体积 10 mL', EQ.halfEqVolume(0.1, 20, 0.1), 10);
var cw = EQ.curveWeak({ Ka: EQ.KA.CH3COOH, cAnalyte: 0.1, VAnalyte_mL: 20, cTitrant: 0.1 });
close('半等当点 pH = pKa', cw.pHatHalf, 4.7447, 0.001);
close('半等当点处逐点值也等于 pKa', EQ.pHWeakAt({ Ka: EQ.KA.CH3COOH, cAnalyte: 0.1, VAnalyte_mL: 20, cTitrant: 0.1, V_mL: 10 }), 4.7447, 0.01);
close('未加碱时是纯弱酸 pH', EQ.pHWeakAt({ Ka: EQ.KA.CH3COOH, cAnalyte: 0.1, VAnalyte_mL: 20, cTitrant: 0.1, V_mL: 0 }), 2.8747, 0.01);
close('等当点 pH>7（弱酸强碱）', EQ.pHWeakAt({ Ka: EQ.KA.CH3COOH, cAnalyte: 0.1, VAnalyte_mL: 20, cTitrant: 0.1, V_mL: 20 }), 8.7218, 0.05);
close('过量碱后按剩余 OH⁻ 算', EQ.pHWeakAt({ Ka: EQ.KA.CH3COOH, cAnalyte: 0.1, VAnalyte_mL: 20, cTitrant: 0.1, V_mL: 40 }), 12.5229, 0.01);
eq('弱酸曲线含等当点', cw.curve.some(function (p) { return Math.abs(p.V - 20) < 0.5; }), true);
close('AgCl 溶解度 √Ksp', EQ.solubility(EQ.KSP.AgCl), 1.3416e-5, 1e-9);
close('Mg(OH)₂ 溶解度 (Ksp/4)^⅓', EQ.solubility(EQ.KSP.MgOH2, 'AB2'), 1.1187e-4, 1e-7);
close('同离子效应：0.01 mol/L Cl⁻ 中溶解度', EQ.solubilityWithCommonIon(EQ.KSP.AgCl, 0.01), 1.8e-8, 1e-12);
close('AgCl 溶解度 g/L', EQ.gPerL(EQ.solubility(EQ.KSP.AgCl), 143.32), 1.9228e-3, 1e-7);
eq('Q<Ksp 不沉淀', EQ.kspTrial(EQ.KSP.AgCl, 1e-12).verdict, '不饱和，无沉淀');
eq('Q>Ksp 析出', EQ.kspTrial(EQ.KSP.AgCl, 2e-10).verdict, 'Q > Ksp，析出沉淀');
throws('未知晶型要抛错', function () { EQ.solubility(1e-10, 'A2B3'); });
throws('Ka 为负要抛错', function () { EQ.pHweakAcid(-1, 0.1); });

/* ---------- 十一之二、弱酸终点：电荷平衡含 α，终点不再等于强酸 ---------- */
var weakOpt = { cAnalyte: 0.1, VAnalyte_mL: 20, cTitrant: 0.1, Ka: EQ.KA.CH3COOH };
var eVweak = EQ.endVAt(8.2, weakOpt);
close('弱酸终点 19.9936 mL', eVweak, 19.9936, 0.002);
close('T.endVAt 与 EQ.endVAt 同源同解', T.endVAt(0.1, 20, 0.1, 8.2, EQ.KA.CH3COOH), eVweak, 1e-12);
eq('弱酸终点早于等当点', eVweak < 20, true);
close('强酸终点仍是 20.001 mL', T.endVAt(0.1, 20, 0.1, 8.2), 20.001, 0.001);
var backW = LM.backCalc(0.1, eVweak, 20);
close('弱酸反演浓度 0.09997 mol/L', backW, 0.099968, 1e-5);
eq('弱酸系统误差仍判合格', T.verdict(Math.abs(backW - 0.1) / 0.1).pass, true);
eq('终点越晚体积越大', EQ.endVAt(9.0, weakOpt) > eVweak, true);
throws('滴定剂太稀导致 pH 不可达要抛错', function () { EQ.endVAt(13, { cAnalyte: 0.1, VAnalyte_mL: 20, cTitrant: 1e-4 }); });

/* ---------- 十二、模块边界：内核不依赖 DOM ---------- */
eq('内核无 document', /document/.test(String(LM.dropWater)), false);
eq('模块数 5（原子/平衡/一滴/滴定/全真）', [A, EQ, D, T, L].filter(Boolean).length, 5);

/* ---------- 十三、浏览器 UMD 全局分支（T-052 产品回归新增） ---------- */
var vm = require('vm'), fs = require('fs'), path = require('path');
var ctx = { window: {} }; vm.createContext(ctx);
['lab-model.js','lab-model-atom.js','lab-model-equilibrium.js','lab-model-drop.js','lab-model-titration.js','lab-model-lab.js'].forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'zones', 'lab', f), 'utf8'), ctx, { filename: f });
});
var W = ctx.window;
eq('UMD LabModel 全局', !!W.LabModel, true);
eq('UMD LabModelAtom 全局', !!W.LabModelAtom, true);
eq('UMD LabModelEq 全局', !!W.LabModelEq, true);
eq('UMD LabModelDrop 全局', !!W.LabModelDrop, true);
eq('UMD LabModelTitration 全局', !!W.LabModelTitration, true);
eq('UMD LabModelLab 全局', !!W.LabModelLab, true);
close('UMD 尺度桥一滴水分子数', W.LabModelAtom.dropBridge(0.05).molecules / 1e21, 1.67, 0.02);
console.log('PASS ' + ok + ' / FAIL ' + fails.length);
fails.forEach(function (f) { console.log('FAIL: ' + f); });
process.exit(fails.length ? 1 : 0);
