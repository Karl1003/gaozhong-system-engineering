/* check-lab-terminal.cjs · P-316 电子终端 P1 只读浮层离线验收
 * 用法：node check-lab-terminal.cjs [工程根]
 * 覆盖：工位解析 / 空数据未接入态 / 切片进度 / 最近 3 条 3D 记录 / 模型直达 / 转义 / 静态接入。
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert');

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '../../../../../../'));
const APP = path.join(ROOT, '学业工作台', '应用');
const LAB = path.join(APP, 'zones', 'lab');
const BRIDGE = path.join(LAB, 'lab-data-bridge.js');
const HTML = path.join(LAB, '全真实验室.html');
const CSS = path.join(LAB, 'full-lab-terminal.css');
const B = require(BRIDGE);

const results = [];
let fails = 0;
function test(name, fn) {
  try {
    const info = fn();
    results.push({ name, pass: true, info: info || '' });
    console.log('PASS  ' + name + (info ? '  · ' + info : ''));
  } catch (e) {
    fails++;
    results.push({ name, pass: false, info: e.message });
    console.log('FAIL  ' + name + '  · ' + e.message);
  }
}
function mem() {
  const d = {};
  return { getItem(k) { return d[k] == null ? null : d[k]; }, setItem(k, v) { d[k] = String(v); }, removeItem(k) { delete d[k]; }, _d: d };
}
function sess(obs, code, pass) {
  return JSON.stringify({ schema: 'lab/saved-session/v2', savedAt: '2026-12-30T10:00:00.000Z', session: { observations: new Array(obs).fill({}), closure: { verdict: { code, pass } } } });
}

test('终端 API 与版本在场，6 个模型直达链接齐全', () => {
  assert.strictEqual(B.TERMINAL_VERSION, '0.2.0');
  ['terminalContext', 'terminalReadouts', 'terminalReadoutsHtml', 'terminalData', 'terminalHtml', 'mountTerminal', 'openTerminal', 'closeTerminal', 'isTerminalOpen', 'updateTerminalReadouts'].forEach((k) => assert.strictEqual(typeof B[k], 'function', k));
  const hrefs = B.TERMINAL_LINKS.map((x) => x.href);
  ['模型演示.html#units', '模型演示.html#kit', '模型演示.html#build', '数学演示.html#family', '数学演示.html#shuli', '数学演示.html#shuli-adv'].forEach((h) => assert(hrefs.includes(h), h));
  assert.strictEqual(new Set(hrefs).size, 6);
  return '6 links';
});

test('工位解析：三科默认工位、合法切换、非法回退、3D 打开时读当前工位', () => {
  assert.strictEqual(B.terminalContext({ subject: 'chem' }).stationId, 'bench');
  assert.strictEqual(B.terminalContext({ subject: 'bio' }).stationId, 'micro');
  assert.strictEqual(B.terminalContext({ subject: 'phy' }).stationId, 'mech');
  assert.strictEqual(B.terminalContext({ subject: 'phy', stationId: 'thermal' }).stationId, 'thermal');
  assert.strictEqual(B.terminalContext({ subject: 'chem', stationId: 'mech' }).stationId, 'bench');
  assert.strictEqual(B.terminalContext({ state3d: { open: true, subject: 'phy', stationOpen: 'elec' } }).stationId, 'elec');
  assert.strictEqual(B.terminalContext({ state3d: { open: true, subject: 'phy', target: { id: 'optics' } } }).stationId, 'optics');
  assert.strictEqual(B.terminalContext({ subject: 'bio' }).stationLabel, '显微镜室');
  assert.strictEqual(B.terminalContext({ subject: 'chem' }).stationLabel, '岛式中央实验台');
  Object.values({ mech: '力学实验区', elec: '电磁学实验区', optics: '光学平台', thermal: '热学实验区', bench: '岛式中央实验台', micro: '显微镜室' }).forEach((v) => assert(!/3D 工位|化学分析区|生物显微区|光学实验区/.test(v), v));
  return 'chem/bench bio/micro phy/mech + 3D override';
});

test('空存储：显示当前工位、未做切片、无 3D 记录、P2 未接入（不造数）', () => {
  const S = mem();
  const d = B.terminalData(S, { subject: 'chem' });
  assert.strictEqual(d.totals.slicesTotal, 25);
  assert.strictEqual(d.totals.slicesDone, 0);
  assert.strictEqual(d.station.id, 'bench');
  assert.strictEqual(d.station.total, 1);
  assert.strictEqual(d.station.done, 0);
  assert.strictEqual(d.recent.length, 0);
  assert.strictEqual(d.recentScope, 'none');
  assert.strictEqual(d.station.progress, 0);
  const html = B.terminalHtml(S, { subject: 'chem' });
  assert(html.includes('data-flterm="current-station"') && html.includes('岛式中央实验台'));
  assert(html.includes('未做') && html.includes('当前工位暂无切片') === false);
  assert(html.includes('还没有 3D 工位记录'));
  assert.strictEqual(d.readouts.status, 'not-connected');
  assert.strictEqual(d.readouts.items.length, 0);
  assert(html.includes('data-flterm="readouts"') && html.includes('设备读数未接入') && html.includes('不显示假数据'));
  assert(html.includes('LabDataBridge.snapshot()'));
  assert(html.includes('模型演示.html#units') && html.includes('模型演示.html#kit'));
  assert(html.includes('数学演示.html#family') && html.includes('数学演示.html#shuli'));
  assert(html.includes('化学演示.html'));
  return '25 slices / bench 1 / 0 rec / P2 未接入';
});

test('P2 读数卡：无 3D/学科不匹配→未接入；模型有值→实时；参数未设→待测；值与警告全部转义', () => {
  const g = globalThis, oldFp = g.FullLabFP3D, oldPhy = g.FullLab3DPhysics;
  try {
    g.FullLab3DPhysics = { version: '1.0.0' };
    g.FullLabFP3D = { state: () => ({ open: false, subject: 'phy' }), model: () => ({ readouts: [], warn: '' }) };
    let r = B.terminalReadouts({ subject: 'phy', stationId: 'elec' });
    assert.strictEqual(r.status, 'not-connected');
    assert(/3D 漫游未打开/.test(r.statusText));
    g.FullLabFP3D = { state: () => ({ open: true, subject: 'chem' }), model: () => ({ readouts: [], warn: '' }) };
    r = B.terminalReadouts({ subject: 'phy', stationId: 'elec' });
    assert.strictEqual(r.status, 'not-connected');
    assert(/化学区/.test(r.statusText));
    g.FullLabFP3D = { state: () => ({ open: true, subject: 'phy' }), model: (id) => ({ readouts: [{ label: '电流 I', value: '0.300', unit: 'A' }, { label: '<img src=x>', value: '3.00', unit: 'V' }], warn: '开关 <断>' }) };
    r = B.terminalReadouts({ subject: 'phy', stationId: 'elec' });
    assert.strictEqual(r.status, 'live');
    assert.strictEqual(r.items.length, 2);
    assert(r.source.includes('FullLab3DPhysics v1.0.0') && r.source.includes('FullLabFP3D.model(elec)'));
    const html = B.terminalReadoutsHtml(r);
    assert(html.includes('0.300') && html.includes('电流 I') && html.includes('实时') && html.includes('V'));
    assert(!html.includes('<img src=x>') && html.includes('&lt;img src=x&gt;') && html.includes('开关 &lt;断&gt;'));
    g.FullLabFP3D = { state: () => ({ open: true, subject: 'phy' }), model: () => ({ readouts: [{ label: '混合温度 T', value: '—', unit: '℃' }], warn: '尚未倒入热水' }) };
    r = B.terminalReadouts({ subject: 'phy', stationId: 'thermal' });
    assert.strictEqual(r.status, 'standby');
    assert(/参数未设置/.test(r.statusText));
    const html2 = B.terminalReadoutsHtml(r);
    assert(html2.includes('待测') && html2.includes('flterm-readout-pending') && html2.includes('尚未倒入热水'));
    return 'closed→未接入 / mismatch→未接入 / live→实时 / pending→待测 / escaped';
  } finally {
    if (oldFp === undefined) delete g.FullLabFP3D; else g.FullLabFP3D = oldFp;
    if (oldPhy === undefined) delete g.FullLab3DPhysics; else g.FullLab3DPhysics = oldPhy;
  }
});

test('P2 读数卡接入 terminalHtml：注入读数（电流/电压/功率）显示来源/单位/实时徽标', () => {
  const S = mem();
  const r = { status: 'live', statusText: '实时读数 · 只读', source: 'FullLab3DPhysics v1.0.0 · FullLabFP3D.model(elec)', device: '直流电路：电流表 / 电压表', items: [{ label: '电流 I', value: '0.300', unit: 'A' }, { label: '电压 U', value: '3.00', unit: 'V' }, { label: '电功率 P', value: '0.900', unit: 'W' }], warn: '' };
  const d = B.terminalData(S, { subject: 'phy', stationId: 'elec', readouts: r });
  assert.strictEqual(d.readouts.status, 'live');
  assert.strictEqual(d.readouts.items.length, 3);
  const html = B.terminalHtml(S, { subject: 'phy', stationId: 'elec', readouts: r });
  assert(html.includes('data-flterm="readouts"') && html.includes('id="flTerminalReadouts"') && html.includes('实时'));
  assert.strictEqual((html.match(/data-flterm-readout="1"/g) || []).length, 3);
  assert(html.includes('电流 I') && html.includes('0.300') && html.includes('电功率 P') && html.includes('FullLabFP3D.model(elec)'));
  return '3 readouts · source/unit/live badge';
});

test('切片进度：化学 bench 1/1 通过并显示观测次数与 100% 进度', () => {
  const S = mem();
  S.setItem('wb-lab-slice-chem-titration-v1', sess(3, 'titration-ok', true));
  const d = B.terminalData(S, { subject: 'chem' });
  assert.strictEqual(d.station.done, 1);
  assert.strictEqual(d.station.passed, 1);
  assert.strictEqual(d.station.progress, 100);
  assert.strictEqual(d.station.sliceLinks.length, 1);
  assert.strictEqual(d.station.sliceLinks[0].href, '化学演示.html');
  const html = B.terminalHtml(S, { subject: 'chem' });
  assert(html.includes('titration-ok · 通过'));
  assert(html.includes('观测 3 次'));
  assert(html.includes('aria-valuenow="100"'));
  assert((html.match(/data-flterm-slice=/g) || []).length === 1);
  return 'bench 1/1 pass progress 100';
});

test('物理四工位：切到 elec 显示 7 张切片与对应 tab 链接，切回 mech 显示 13 张', () => {
  const S = mem();
  const elec = B.terminalData(S, { subject: 'phy', stationId: 'elec' });
  assert.strictEqual(elec.station.total, 7);
  assert(elec.station.sliceLinks.some((x) => x.href === '物理演示.html#wl-b6'));
  const mech = B.terminalData(S, { subject: 'phy', stationId: 'mech' });
  assert.strictEqual(mech.station.total, 13);
  assert.strictEqual(mech.station.sliceLinks.length, 5);
  const html = B.terminalHtml(S, { subject: 'phy', stationId: 'thermal' });
  assert(html.includes('热学实验区') && html.includes('WL-24') && html.includes('物理演示.html#wl-b8'));
  assert((html.match(/data-flterm-station="/g) || []).length === 4);
  return 'elec 7 / mech 13 / thermal link wl-b8';
});

test('最近 3 条 3D 记录：当前工位 4 条仅显示最新 3 条（倒序），不混入其他工位', () => {
  const S = mem();
  B.record3D({ source: 'fulllab', subject: 'HX', stationId: 'bench', experiment: '滴定记录 1', summary: '第一版' }, S);
  B.record3D({ source: 'model-kit', subject: 'HX', stationId: 'bench', experiment: '滴定记录 2', summary: '第二版' }, S);
  B.record3D({ source: 'lab-units', subject: 'HX', stationId: 'bench', experiment: '滴定记录 3', summary: '第三版' }, S);
  B.record3D({ source: 'model-builder', subject: 'HX', stationId: 'bench', experiment: '滴定记录 4', summary: '第四版' }, S);
  B.record3D({ source: 'fulllab', subject: 'WL', stationId: 'mech', experiment: '力学记录 A', summary: '不应进化学工位' }, S);
  const d = B.terminalData(S, { subject: 'chem' });
  assert.strictEqual(d.station.records, 4);
  assert.strictEqual(d.recentScope, 'station');
  assert.strictEqual(d.recent.length, 3);
  assert.deepStrictEqual(d.recent.map((r) => r.experiment), ['滴定记录 4', '滴定记录 3', '滴定记录 2']);
  assert(!d.recent.some((r) => /力学记录/.test(r.experiment)));
  assert.strictEqual(d.recent[0].sourceLabel, '拼分子');
  const html = B.terminalHtml(S, { subject: 'chem' });
  assert((html.match(/data-flterm-rec="1"/g) || []).length === 3);
  assert(html.includes('滴定记录 4') && !html.includes('滴定记录 1') && !html.includes('力学记录 A'));
  assert(html.includes('当前工位 · 共 4 条'));
  return '4→3 reversed, no cross-station leak';
});

test('当前工位无记录时回退全库最近 3 条并明示；全库也无记录则空态', () => {
  const S = mem();
  B.record3D({ source: 'shuli-adv', subject: 'SX', stationId: '', experiment: '追及相遇', summary: '两次相遇' }, S);
  B.record3D({ source: 'shuli-lab', subject: 'SX', stationId: '', experiment: '函数×运动', summary: '匀速' }, S);
  B.record3D({ source: 'model-kit', subject: 'HX', stationId: 'bench', experiment: '水分子', summary: '2H+O' }, S);
  B.record3D({ source: 'fulllab', subject: 'WL', stationId: 'mech', experiment: '单摆', summary: 'g=9.8' }, S);
  const d = B.terminalData(S, { subject: 'bio' });
  assert.strictEqual(d.station.id, 'micro');
  assert.strictEqual(d.station.records, 0);
  assert.strictEqual(d.recentScope, 'all');
  assert.strictEqual(d.recent.length, 3);
  assert(d.recent.some((r) => r.experiment === '单摆' && r.stationLabel === '力学实验区'));
  const html = B.terminalHtml(S, { subject: 'bio' });
  assert(html.includes('当前工位暂无 · 全库 4 条'));
  assert(html.includes('生物演示.html'));
  return 'fallback all-scope 3';
});

test('转义：记录与切片文本中的 HTML 不原样注入', () => {
  const S = mem();
  B.record3D({ source: 'fulllab', subject: 'HX', stationId: 'bench', experiment: '<img src=x onerror=alert(1)>', summary: '<script>alert(2)</script>' }, S);
  const html = B.terminalHtml(S, { subject: 'chem' });
  assert(!html.includes('<img src=x'));
  assert(!html.includes('<script>alert(2)'));
  assert(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert(html.includes('&lt;script&gt;alert(2)&lt;/script&gt;'));
  return 'escaped';
});

test('只读边界：终端模块不调用 record3D / localStorage.setItem / 不改 3D 内核', () => {
  const src = fs.readFileSync(BRIDGE, 'utf8');
  const start = src.indexOf('/* ---------- P1/P2 电子终端');
  const end = src.indexOf('  function mount(storage)', start);
  assert(start > 0 && end > start);
  const block = src.slice(start, end);
  assert(!/record3D\s*\(/.test(block), '终端不得写记录');
  assert(!/setItem\s*\(/.test(block), '终端不得写 localStorage');
  assert(block.includes('snapshot(storage)') && block.includes('records3D(storage)') && block.includes('FullLabFP3D.model'));
  return 'read-only block';
});

test('静态接入：HTML 有入口按钮、CSS 有浮层/窄屏/减弱动效、bridge 自动挂载', () => {
  const html = fs.readFileSync(HTML, 'utf8');
  const css = fs.readFileSync(CSS, 'utf8');
  const bridge = fs.readFileSync(BRIDGE, 'utf8');
  assert(html.includes('id="flTerminalOpen"') && html.includes('电子终端'));
  assert(html.indexOf('id="fl3dOpen"') < html.indexOf('id="flTerminalOpen"'));
  assert(html.includes('full-lab-terminal.css') && !html.includes('full-lab.css') && !html.includes('2.5D'));
  const demoHtml = fs.readFileSync(path.join(LAB, '演示实验室.html'), 'utf8');
  assert(demoHtml.includes('full-lab-terminal.css') && demoHtml.includes('演示实验室 · 2.5D'));
  assert(bridge.includes('mountTerminal(document, st)'));
  ['.flterm-shell', '.flterm-shell.open', '.flterm-shell.top', '.flterm-panel', '.flterm-models', '.flterm-readouts', '.flterm-readout-warn', '@media (max-width:560px)', 'prefers-reduced-motion:reduce'].forEach((s) => assert(css.includes(s), s));
  assert(!/--r\s*:|--bw\s*:|--font-body\s*:/.test(css));
  const world = fs.readFileSync(path.join(LAB, '3d', 'fulllab-3d-world.js'), 'utf8');
  const fp = fs.readFileSync(path.join(LAB, '3d', 'fulllab-3d-fp.js'), 'utf8');
  assert(world.includes("pick: 'terminal'") && world.includes('buildTerminal(w)') && world.includes('TERMINAL = {'));
  assert(fp.includes("hit.pick === 'terminal'") && fp.includes('openTerminalFrom3D') && fp.includes('isTerminalOpen'));
  return 'button + css + auto mount + 3D terminal';
});

console.log('\n' + (fails ? 'FAIL ' + fails : 'ALL PASS') + ' · ' + results.length + ' 项');
process.exit(fails ? 1 : 0);
