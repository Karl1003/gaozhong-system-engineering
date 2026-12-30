'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.resolve(__dirname, '..');
const lab = path.join(root, 'zones', 'lab');
const mk = require(path.join(lab, 'model-kit.js'));
const ov = require(path.join(lab, 'model-kit-lattice-overlay.js'));
let total = 0, fail = 0;
function t(name, fn) { total++; try { fn(); console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' :: ' + e.message); } }

t('模块版本为 1.0.0', () => assert.strictEqual(ov.version, '1.0.0'));
t('提供 NaCl 与 CsCl 两种晶胞图例', () => {
  const list = ov.list();
  assert.strictEqual(list.length, 2);
  assert.deepStrictEqual(list.map(x => x.key).sort(), ['cscl-cell', 'nacl-cell']);
});
t('NaCl：面心立方 / 配位数 6:6 / 均摊 4 个 NaCl / 单胞半边长 1.32', () => {
  const a = ov.info('nacl-cell');
  assert.strictEqual(a.formula, 'NaCl');
  assert.ok(a.structure.includes('面心立方'));
  assert.strictEqual(a.coordination, '6 : 6');
  assert.ok(a.units.includes('4 个 NaCl'));
  assert.strictEqual(a.half, 1.32);
  assert.strictEqual(ov.cellHalf('nacl-cell'), 1.32);
});
t('CsCl：体心立方 / 配位数 8:8 / 均摊 1 个 CsCl / 单胞半边长 1.12', () => {
  const a = ov.info('cscl-cell');
  assert.strictEqual(a.formula, 'CsCl');
  assert.ok(a.structure.includes('体心立方'));
  assert.strictEqual(a.coordination, '8 : 8');
  assert.ok(a.units.includes('1 个 CsCl'));
  assert.strictEqual(a.half, 1.12);
});
t('图例球半径与 ModelKit 元素库一致，且明确标注“示意”而非真实离子半径', () => {
  ['nacl-cell', 'cscl-cell'].forEach(key => {
    ov.info(key).ions.forEach(ion => {
      assert.strictEqual(ion.modelRadius, mk.ELEMENTS[ion.el].radius, key + ' ' + ion.el);
    });
  });
  const html = ov.legendHtml('nacl-cell', false, true);
  assert.ok(html.includes('示意'));
  assert.ok(html.includes('离子半径参考 1.02'));
  assert.ok(html.includes('离子半径参考 1.81'));
  assert.ok(html.includes('口径不同'));
});
t('NaCl 图例含 6:6、均摊、Na⁺/Cl⁻ 与单胞提示', () => {
  const html = ov.legendHtml('nacl-cell', false, true);
  ['NaCl 晶胞', '6 : 6', 'Na⁺', 'Cl⁻', '4 个 NaCl', '单胞边界', '隐藏单胞框'].forEach(s => assert.ok(html.includes(s), '缺少 ' + s));
});
t('NaCl 超胞图例含 125 离子 / 300 根球棍 / 中央单胞框', () => {
  const html = ov.legendHtml('nacl-cell', true, true);
  ['125 离子', '300 根', '8 个 NaCl', '中央 1 个晶胞', '隐藏单胞框'].forEach(s => assert.ok(html.includes(s), '缺少 ' + s));
});
t('CsCl 超胞图例含 35 离子 / 64 根球棍 / 8 个 CsCl', () => {
  const html = ov.legendHtml('cscl-cell', true, false);
  ['CsCl 晶胞', '8 : 8', '35 离子', '64 根', '8 个 CsCl', '显示单胞框'].forEach(s => assert.ok(html.includes(s), '缺少 ' + s));
});
t('未知模板返回空图例', () => assert.strictEqual(ov.legendHtml('h2o', false, true), ''));
t('立方体 8 顶点 12 条边且边不重复', () => {
  const corners = ov.cubeCorners(1.32);
  assert.strictEqual(corners.length, 8);
  const edges = ov.cubeEdges();
  assert.strictEqual(edges.length, 12);
  const keys = new Set(edges.map(e => e.slice().sort((a, b) => a - b).join('-')));
  assert.strictEqual(keys.size, 12);
  edges.forEach(([a, b]) => {
    const diff = (a ^ b);
    assert.ok(diff === 1 || diff === 2 || diff === 4, '非立方体棱');
  });
});
t('投影 8 个顶点落在画布内，超胞缩放 0.46 稳定', () => {
  ['nacl-cell', 'cscl-cell'].forEach(key => {
    const single = mk.loadTemplate(key);
    const sup = mk.expandSupercell(single);
    [['single', single, 1], ['super', sup, 0.46]].forEach(([label, model, zoom]) => {
      const pts = ov.projectCubeCorners(key, { model, yaw: 0.55, pitch: -0.28, zoom }, { w: 600, h: 375 }, mk);
      assert.strictEqual(pts.length, 8, label);
      pts.forEach(p => {
        assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z), '坐标非有限');
        assert.ok(p.x >= 0 && p.x <= 600 && p.y >= 0 && p.y <= 375, key + ' ' + label + ' 出界: ' + p.x + ',' + p.y);
      });
      const zs = new Set(pts.map(p => p.z.toFixed(4)));
      assert.ok(zs.size >= 6, '深度层应随旋转变化');
    });
  });
});
t('投影与 ModelKit 原子投影一致：单胞顶点与模板顶点重合', () => {
  const model = mk.loadTemplate('nacl-cell');
  const state = { model, yaw: 0.55, pitch: -0.28, zoom: 1 };
  const vm = ov.viewMetrics(600, 375);
  const corners = ov.projectCubeCorners('nacl-cell', state, { w: 600, h: 375 }, mk);
  const corner = { x: 1.32, y: 1.32, z: 1.32 };
  const q = mk.project(corner, state.yaw, state.pitch);
  const k = vm.ui * state.zoom;
  const expect = { x: vm.cx + q.x * 0.95 * k, y: vm.cy + q.y * 0.95 * k };
  const hit = corners.find(p => Math.abs(p.x - expect.x) < 1e-6 && Math.abs(p.y - expect.y) < 1e-6);
  assert.ok(hit, '未找到匹配顶点');
});
t('模型演示 HTML 已接入样式与脚本，且脚本位于 model-kit.js 之后', () => {
  const html = fs.readFileSync(path.join(lab, '模型演示.html'), 'utf8');
  assert.ok(html.includes('<link rel="stylesheet" href="model-kit-lattice.css">'));
  assert.ok(html.includes('<script src="model-kit-lattice-overlay.js"></script>'));
  assert.ok(html.indexOf('model-kit.js') < html.indexOf('model-kit-lattice-overlay.js'));
});
t('样式含绝对定位叠加层、图例、响应式与隐藏按钮规则', () => {
  const css = fs.readFileSync(path.join(lab, 'model-kit-lattice.css'), 'utf8');
  ['mk-lattice-overlay', 'position:absolute', 'pointer-events:none', '#mkLatticeLegend', 'mkl-ion', 'mkl-btn', '@media (max-width:520px)', 'hidden'].forEach(s => assert.ok(css.includes(s), '缺少 ' + s));
});
t('叠加层脚本的 DOM ID 均有挂载或创建路径', () => {
  const js = fs.readFileSync(path.join(lab, 'model-kit-lattice-overlay.js'), 'utf8');
  ['modelKit', 'mkCanvas', 'mkLatticeOverlay', 'mkLatticeLegend', 'mkLatticeBoxBtn'].forEach(id => assert.ok(js.includes(id), '缺少 ' + id));
  assert.ok(js.includes("insertAdjacentElement('afterend', legend)"), '图例应插在画布容器之后');
});
t('契约已登记 model-kit-lattice 模块与 lab-model-kit-lattice 套件', () => {
  const c = JSON.parse(fs.readFileSync(path.join(root, 'contracts', 'lab-modules.json'), 'utf8'));
  assert.strictEqual(c.suites['lab-model-kit-lattice'], 'scripts/check-model-kit-lattice.cjs');
  const mod = (c.modules || []).concat(c.support || []).find(m => m.id === 'model-kit-lattice');
  assert.ok(mod, '缺少 model-kit-lattice 条目');
  assert.strictEqual(mod.source, 'model-kit-lattice-overlay.js');
  assert.strictEqual(mod.style, 'model-kit-lattice.css');
  assert.strictEqual(mod.api, 'ModelKitLatticeOverlay');
  assert.ok(mod.pages.includes('模型演示.html'));
});

console.log('\nmodel-kit-lattice: ' + (total - fail) + '/' + total + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
