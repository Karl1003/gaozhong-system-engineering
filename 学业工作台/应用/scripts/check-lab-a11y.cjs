const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const APP = path.resolve(__dirname, '..');
const LAB = path.join(APP, 'zones', 'lab');
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const read = (f) => fs.readFileSync(path.join(LAB, f), 'utf8');
const linesOf = (src) => src.split(/\r?\n/).length;

test('命令面板输入框焦点环：lab-shell.css 不再 outline:none', () => {
  const css = read('lab-shell.css');
  assert(css.includes('.palette-head .palette-input:focus-visible{box-shadow:none;outline:2px solid var(--teal);outline-offset:2px}'));
  assert(!css.includes('.palette-head .palette-input:focus-visible{box-shadow:none;outline:none}'));
  return 'palette-input:focus-visible → outline 2px solid var(--teal) + offset 2px';
});

test('课本选择器方向键：同组卡片移动焦点并同步 aria-selected，不触发 click', () => {
  const src = read('lab-v2.js');
  assert(src.includes("bar.addEventListener('keydown',function(e){"));
  const kd = src.slice(src.indexOf("bar.addEventListener('keydown',function(e){"), src.indexOf('if(window.MutationObserver)'));
  ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].forEach((k) => assert(kd.includes(k), '缺按键 ' + k));
  assert(kd.includes("t.classList.contains('lbp-book')"), '缺课本筛选按钮方向键');
  assert(kd.includes("t.closest('button.subtab.lbp-card')"), '缺卡片方向键');
  assert(kd.includes("c.setAttribute('aria-selected', c===nc?'true':'false')"), '方向键应同步 aria-selected');
  assert(kd.includes('nc.focus()'), '应移动焦点');
  assert(!kd.includes('.click('), '方向键不得触发 click 切换实验');
  assert(!kd.includes('setActiveBook'), '方向键不得切换当前实验');
  assert(linesOf(src) <= 800, 'lab-v2.js 超 800 行');
  return 'lbp-book + lbp-card 方向键/Home/End · 焦点移动 + aria-selected · 不触发 click';
});

test('卡片与筛选按钮按下反馈：:active 形变与底色，reduce 下 transform:none', () => {
  const css = read('lab-v2.css');
  assert(css.includes('.lab-book-picker .lbp-book:active{transform:translateY(1px) scale(.98);background:color-mix(in srgb,var(--teal) 12%,var(--panel2))}'));
  assert(css.includes('.lab-book-picker .subtab.lbp-card:active{transform:translateY(1px) scale(.99);background:color-mix(in srgb,var(--teal) 22%,var(--panel2))}'));
  const at = css.lastIndexOf('@media (prefers-reduced-motion:reduce){');
  assert(at > css.indexOf('.subtab.lbp-card:active{'), 'reduce 媒体查询应在 :active 之后');
  const reduce = css.slice(at);
  assert(reduce.includes('.lab-book-picker .lbp-book:active,'));
  assert(reduce.includes('.lab-book-picker .subtab.lbp-card:active{transform:none}'));
  return ':active 双规则 + reduce transform:none';
});

test('预测选项：揭晓后 aria-disabled 与正确/错误 aria-label，禁用态灰显与 not-allowed', () => {
  const css = read('lab-scene.css');
  assert(css.includes('.pred-opt:disabled{cursor:not-allowed;opacity:.55}'));
  const src = read('lab-coach.js');
  const line = src.split(/\r?\n/).find((l) => l.includes('data-pred-opt='));
  assert(line, '缺预测选项渲染行');
  const want = `revealed?' disabled aria-disabled="true" aria-label="'+(i===P.answer?'正确选项：':'错误选项：')+esc(opt)+'"':''`;
  assert(line.includes(want), '缺 aria-disabled/aria-label 三元表达式');
  assert(line.includes('String.fromCharCode(65+i)') && line.includes('esc(opt)'));
  const contract = JSON.parse(fs.readFileSync(path.join(APP, 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const cap = contract.limits.legacy['lab-coach.js'];
  assert(linesOf(src) <= cap, 'lab-coach.js ' + linesOf(src) + ' 超 legacy 棘轮 ' + cap);
  return 'aria-disabled="true" + 正确选项：/错误选项： aria-label · opacity .55 / not-allowed';
});

test('化学#planar 控件可访问：2 画布 aria-label，9 滑杆唯一 id + aria-label', () => {
  const src = read('planar-csv-panel.js');
  assert(src.includes('cvp-canvas" aria-label="\'+esc(m.title)+\' 图像（点击图上可设读数点）'), '缺画布 aria-label');
  const pLine = src.split(/\r?\n/).find((l) => l.includes('data-pk="'));
  const rLine = src.split(/\r?\n/).find((l) => l.includes('data-rk="'));
  assert(pLine && pLine.includes('id="cvp-\' + modelKey + \'-p-\' + sp.key + \'"'), '参数滑杆缺唯一 id');
  assert(pLine && pLine.includes('aria-label="\' + esc(sp.label) + \'"'), '参数滑杆缺 aria-label');
  assert(rLine && rLine.includes('id="cvp-\' + modelKey + \'-r-\' + k + \'"'), '区间滑杆缺唯一 id');
  assert(rLine && rLine.includes('aria-label="\' + esc(sp.label) + \'"'), '区间滑杆缺 aria-label');
  const cr = (read('planar-models.js').match(/key:\s*'cr'/g) || []).length;
  assert.strictEqual(cr, 1);
  const models = require(path.join(LAB, 'planar-models.js')).MODELS;
  const ids = [];
  ['cr', 'cc'].forEach((mk) => {
    const m = models[mk];
    assert(m, '缺模型 ' + mk);
    m.params.forEach((p) => ids.push('cvp-' + mk + '-p-' + p.key));
    Object.keys(m.ranges).forEach((k) => ids.push('cvp-' + mk + '-r-' + k));
  });
  assert.strictEqual(ids.length, 9, '化学 planar 滑杆应恰 9 个');
  assert.strictEqual(new Set(ids).size, 9, '滑杆 id 必须唯一');
  assert(linesOf(src) <= 800, 'planar-csv-panel.js 超 800 行');
  assert(!src.includes('/*') && !src.includes('*/'), 'planar-csv-panel.js 含块注释');
  assert(!src.includes('!important'));
  return '画布 aria-label + 9 滑杆 id（' + ids[0] + ' … ' + ids[8] + '）唯一';
});

test('模型#Kit 晶格叠加层 canvas 具备 aria-label', () => {
  const src = read('model-kit-lattice-overlay.js');
  assert(src.includes("overlay.setAttribute('aria-label', '晶格叠加示意层：晶胞连线与晶轴标注');"));
  assert(!src.includes("overlay.setAttribute('aria-hidden'"));
  assert(linesOf(src) <= 800);
  assert(!src.includes('/*') && !src.includes('*/'), 'model-kit-lattice-overlay.js 含块注释');
  return 'mkLatticeOverlay aria-label 就位、去掉 aria-hidden';
});

test('化学#planar 流程便签：chem:planar 5 步 + LABS 宿主 + 计数 15', () => {
  const src = read('lab-procedures.js');
  const ctx = { window: {} };
  vm.runInNewContext(src, ctx);
  const P = ctx.window.LabProcedures;
  const mainKeys = Object.keys(P).filter((k) => k.indexOf('chem:') === 0 || k.indexOf('bio:') === 0);
  assert.strictEqual(mainKeys.length, 15, '化学/生物流程数应为 15');
  const pr = P['chem:planar'];
  assert(pr && pr.steps && pr.steps.length === 5, 'chem:planar 应有 5 步');
  assert(pr.source.includes('速率'), 'source 应说明来源');
  pr.steps.forEach((s, i) => {
    assert(s.t && s.do && s.why && s.trap, '第 ' + (i + 1) + ' 步字段不全');
  });
  assert(pr.steps[0].do.includes('v–t') && pr.steps[0].do.includes('c–t'));
  assert(pr.steps[3].why.includes('动态平衡'));
  const coach = read('lab-coach-data.js');
  assert(coach.includes("'chem:planar':{name:'速率与浓度曲线 · 化学反应速率与平衡',host:'#chem-planar .cvp-grid'}"));
  ['check-phy-ampere.cjs', 'check-phy-mass.cjs', 'check-phy-selector.cjs'].forEach((f) => {
    const s = fs.readFileSync(path.join(APP, 'scripts', f), 'utf8');
    assert(s.includes('assert.strictEqual(mainKeys.length, 15);'), f + ' 计数未同步 15');
  });
  assert(linesOf(src) <= 800, 'lab-procedures.js 超 800 行');
  assert(linesOf(coach) <= 800, 'lab-coach-data.js 超 800 行');
  return 'chem:planar 5 步 + LABS 宿主 #chem-planar .cvp-grid + 三处计数 14→15';
});

test('质谱仪文本对比度：phy-mass.css 硬编码浅色改基底变量', () => {
  const css = read('phy-mass.css');
  ['#9fb6c9', '#b6c5d6', '#f1f5f9', '#effcff'].forEach((c) => assert(!css.includes(c), '仍含硬编码 ' + c));
  const muted = (css.match(/color:var\(--muted\)/g) || []).length;
  const text = (css.match(/color:var\(--text\)/g) || []).length;
  const ink = (css.match(/color:var\(--sci-viewport-ink\)/g) || []).length;
  assert.strictEqual(muted, 2, 'color:var(--muted) 应 2 处，实际 ' + muted);
  assert.strictEqual(ink, 1, 'color:var(--sci-viewport-ink) 应 1 处，实际 ' + ink);
  assert.strictEqual(text, 2, 'color:var(--text) 应 2 处，实际 ' + text);
  assert(linesOf(css) <= 120, 'phy-mass.css 超 CSS 120 行上限');
  assert(!css.includes('!important'));
  return 'ms-legend（深色舞台）→ var(--sci-viewport-ink)；ms-controls label / ms-rule-table th → var(--muted)；label b / tr.on td → var(--text)';
});

test('契约登记 lab-a11y 与本套件纪律', () => {
  const contract = JSON.parse(fs.readFileSync(path.join(APP, 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  assert.strictEqual(contract.suites['lab-a11y'], 'scripts/check-lab-a11y.cjs');
  const self = fs.readFileSync(__filename, 'utf8');
  assert(linesOf(self) <= 800);
  return 'suites.lab-a11y → scripts/check-lab-a11y.cjs · 套件 ≤800 行无块注释';
});

test('L3-009 便签拖动头键盘可达：两处 head tabindex=0 + 方向键移动 + focus-visible 焦点环', () => {
  const coach = read('lab-coach.js');
  assert(coach.includes('id="lsHead" tabindex="0" role="group"'), 'lab-coach lsHead 缺 tabindex');
  assert(coach.includes("q('#lsHead').addEventListener('keydown'"), 'lab-coach 缺 lsHead keydown');
  const live = read('lab-live-notes.js');
  assert(live.includes("head.setAttribute('tabindex','0')"), '实时便签 head 缺 tabindex');
  assert(live.includes("head.addEventListener('keydown'"), '实时便签 head 缺 keydown');
  const cSeg = coach.slice(coach.indexOf("q('#lsHead').addEventListener('keydown'"));
  const lSeg = live.slice(live.indexOf("head.addEventListener('keydown'"));
  for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
    assert(cSeg.includes(k), 'lab-coach 缺 ' + k);
    assert(lSeg.includes(k), '实时便签缺 ' + k);
  }
  assert(cSeg.includes('stickySavePos();'), 'lab-coach 键盘移动后应保存位置');
  assert(lSeg.includes('savePos();'), '实时便签键盘移动后应保存位置');
  assert(read('lab-scene.css').includes('.ls-head:focus-visible{outline:2px solid var(--teal);outline-offset:2px}'), '缺 .ls-head 焦点环');
  assert(read('lab-live-notes.css').includes('.lnote-head:focus-visible{outline:2px solid var(--note-teal);outline-offset:-2px}'), '缺 .lnote-head 焦点环');
  return 'lsHead / lnote-head 可 Tab 聚焦 · 方向键 ±16px（Shift 48px）· 位置落 localStorage';
});

test('L3-010 物理#mass 减少动效下光标与拖动一致：phy-mass.css 不再单独改 cursor', () => {
  const css = read('phy-mass.css');
  assert(!css.includes('cursor:default'), 'reduce 下不应单独把光标改回 default');
  assert(!css.includes('prefers-reduced-motion'), 'phy-mass.css 不应保留 cursor 的 reduce 覆写');
  const js = read('phy-mass.js');
  assert(js.includes('pointerdown'), 'phy-mass.js 缺拖动监听');
  return 'reduce / normal 光标一致，拖动与 #msWarn 反馈一致';
});

test('L3-011 周期表 roving tabindex：单格 tabindex=0，方向键/Home/End 遍历并选中，复位回初始', () => {
  const src = read('periodic.js');
  assert(src.includes('function syncRoving(){'), '缺 syncRoving');
  assert(src.includes("b.setAttribute('tabindex', Number(b.dataset.z)===rz?'0':'-1')"), '缺 roving tabindex 写入');
  assert(src.includes('function stepZ(z,key){'), '缺 stepZ 几何导航');
  ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].forEach((k) => {
    assert(src.includes("'" + k + "'"), '缺按键 ' + k);
  });
  assert(src.includes("gridEl.addEventListener('keydown'"), '缺 grid keydown');
  assert(src.includes('function resetAll(){') && src.includes('reset:resetAll'), '缺复位 API');
  const html = read('模型演示.html');
  assert(html.includes('id="ptReset"'), '模型页缺 #ptReset 复位按钮');
  assert(linesOf(src) <= 800, 'periodic.js 超 800 行');
  return 'tabindex 0/-1 + 方向键几何步进 + Home/End + reset()';
});

test('L3-016 数学演示接 LabDataBridge：source=math-lab 标签/配色/学科，func 保存写 3D 记录', () => {
  const bridge = read('lab-data-bridge.js');
  assert(bridge.includes("var VERSION = '1.21.0'"), '数据桥版本应 1.21.0');
  assert(bridge.includes("'math-lab': '数学演示'"), '缺 math-lab 中文来源标签');
  assert(bridge.includes("'math-lab': '#2dd4bf'"), '缺 math-lab 配色');
  assert(bridge.includes("math: '数学'"), 'SUBJECT_LABELS 缺 math');
  assert(bridge.includes("'math-lab': { href: '数学演示.html#func', label: '数学演示 #func' }"), '缺数学演示终端链接');
  const math = read('math-lab.js');
  const save = math.slice(math.indexOf('function saveCurrent(){'), math.indexOf('function bindRange('));
  assert(save.includes("source:'math-lab'") && save.includes('LabDataBridge') && save.includes('record3D'), 'saveCurrent 未写 LabDataBridge');
  assert(save.includes("subject:'math'"), 'subject 应为 math');
  assert(save.includes('a = ') && save.includes('，h = ') && save.includes('，k = '), '摘要缺 a/h/k');
  assert(save.includes("replace('Δ = ','判别式 Δ = ')"), '摘要缺判别式字样');
  return 'math-lab → SOURCE_LABELS/COLORS/SUBJECT/TERMINAL 链接 + saveCurrent 写 record3D';
});

test('L3-015 八实验复位与 #co2 定量读数：化学#co2 4 读数 + 公式 + 表格 + CSV，8 实验均有复位', () => {
  const chem = read('化学演示.html');
  ['co2N1', 'co2N2', 'co2Lim', 'co2V', 'co2Rows', 'co2Rec', 'co2Csv', 'co2LimTag', 'co2Count'].forEach((id) => assert(chem.includes('id="' + id + '"'), '化学页缺 #' + id));
  assert(chem.includes('class="formula" style="margin:0 0 6px">CaCO₃ + 2HCl'), '化学页缺定量公式');
  assert(chem.includes('id="chemReset">复位实验<'), 'chemReset 文本应含复位');
  assert(chem.includes('id="benchReset">复位实验（清洗烧杯）<'), 'benchReset 文本应含复位');
  assert(chem.includes('id="titReset">复位滴定<'), 'titReset 文本应含复位');
  assert(chem.includes('id="planarReset"'), '化学页缺 #planarReset');
  const basics = read('chem-basics.js');
  assert(basics.includes('function co2Calc(){') && basics.includes("downloadCsv('实验室制取CO2-定量测算.csv'"), '缺 co2Calc 或 CSV 导出');
  assert(basics.includes("$('#co2Rec')"), '缺记录一组绑定');
  assert(basics.includes("pick:'hcl',vol:10,total:0"), 'benchReset 应真正回初始值');
  assert(basics.includes('co2={mass:10,conc:2,vol:100,rows:[]}'), 'chemReset 应复位定量参数');
  const model = read('模型演示.html');
  ['ptReset', 'buildReset', 'unitsReset', 'compareReset'].forEach((id) => assert(model.includes('id="' + id + '"'), '模型页缺 #' + id));
  const host = read('lab-planar-host.js');
  assert(host.includes('function reset(kind)') && host.includes('reset: reset'), 'planar host 缺 reset');
  return '#co2 4 读数 + 公式 + 8 列表格 + CSV + 八实验复位按钮齐备';
});

test('L3-027/026/003 390 单列流式、氧化总反应式对比度、高频 canvas 键盘可达', () => {
  const limit = read('chem-limit.css');
  assert(limit.includes('#chem-co2 .grid{grid-template-columns:minmax(0,1fr)}') && limit.includes('#chem-co2 .grid>.card{min-width:0;max-width:100%}'), '缺化学#co2 单列流式');
  assert(limit.includes('#co2Quant table{table-layout:fixed;font-size:11px}'), '缺 #co2Quant 窄屏表格收敛');
  const cvp = read('planar-csv-panel.css');
  assert(cvp.includes('@media(max-width:720px){.cvp-grid{grid-template-columns:minmax(0,1fr)}.cvp-card{min-width:0;max-width:100%'), '缺 cvp 窄屏单列流式');
  const ox = read('chem-oxid.css');
  assert(ox.includes('#oxEqTotal{font-size:12.5px;line-height:1.7;color:var(--text);font-weight:600'), '#oxEqTotal 应用 --text 保对比度');
  assert(ox.includes('.ox-total span{font-family:Consolas,monospace;color:var(--text);font-weight:700'), '.ox-total span 应用 --text');
  assert(!/#oxEqTotal\{[^}]*color:var\(--acc\)/.test(ox), '#oxEqTotal 不应再用 --acc');
  const kb = [
    ['chem-oxid.js', 'oxc.tabIndex = 0'],
    ['chem-electrochem.js', 'ecc.tabIndex = 0'],
    ['bio-microscope.js', 'cv.tabIndex=0'],
    ['phy-projectile.js', 'cv.tabIndex=0'],
    ['phy-mass.js', 'els.canvas.tabIndex=0'],
    ['planar-csv-panel.js', 'canvas.tabIndex = 0'],
    ['phy-basics.js', "['phyCanvas','phyTape','phyGraph']"],
    ['math-lab.js', 'cvs.tabIndex=0']
  ];
  kb.forEach(([f, s]) => assert(read(f).includes(s), f + ' 缺 canvas 键盘可达：' + s));
  assert(read('chem-oxid.js').includes("e.key === 'ArrowLeft'"), 'chem-oxid 缺方向键');
  return '化学#co2/#planar 单列流式 · #oxEqTotal/总反应式 --text · 8 实验 canvas tabIndex=0 + 方向键';
});

test('L3-029/028/003/022 晶格 rAF 门控、氧化复位文案、模型画布键盘、反应 hash 选中', () => {
  const overlay = read('model-kit-lattice-overlay.js');
  assert(overlay.includes("prefers-reduced-motion: reduce"), 'overlay 缺 reduce 检测');
  assert(overlay.includes('cancelAnimationFrame') && overlay.includes('MutationObserver'), 'overlay 缺取消 rAF 或可见性监听');
  assert(!/function tick\(\) \{\s*raf = root\.requestAnimationFrame\(tick\);/.test(overlay), 'overlay tick 不得无条件续帧');
  const kit = read('model-kit.js');
  assert(kit.includes('function wakeKit()') && kit.includes("prefers-reduced-motion: reduce"), 'model-kit 缺 reduce 门控');
  assert(kit.includes('cancelAnimationFrame(state.raf)'), 'model-kit 隐藏时应取消 rAF');
  const chem = read('化学演示.html');
  assert(chem.includes('id="oxReset" title="读数与运动状态回到初态，铜丝质量保留当前值">复位运动态（保留铜丝质量）</button>'), '#oxReset 文案未说明保留铜丝质量');
  const modelHtml = read('模型演示.html');
  assert(modelHtml.includes('<canvas id="modelCanvas" tabindex="0"'), '#modelCanvas 缺 tabindex=0');
  assert(modelHtml.includes('聚焦画布后方向键旋转/平移'), '#modelCanvasHint 缺方向键说明');
  assert(read('lab-shell.css').includes('#modelCanvas:focus-visible{outline:2px solid var(--acc);outline-offset:-3px}'), '#modelCanvas 缺焦点环');
  const rx = read('model-reaction.js');
  assert(rx.includes('function consumeRxHash()') && rx.includes('^#reaction-(.+)$') && rx.includes("addEventListener('hashchange'"), 'model-reaction 缺 hash 消费');
  assert(rx.includes('fromHash:consumeRxHash'), 'ModelReaction 缺 fromHash API');
  return 'overlay/kit reduce 门控 + 取消 rAF · #oxReset 文案 · #modelCanvas tabindex/提示/焦点环 · #reaction-<key> 选中';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
