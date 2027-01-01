/* check-lab-data-bridge.cjs · 切片 ↔ 全真实验室数据互通桥 离线测试（node scripts/check-lab-data-bridge.cjs） */
const path = require('path');
const assert = require('assert');
const B = require(path.join(__dirname, '..', 'zones', 'lab', 'lab-data-bridge.js'));
const results = [];
let fails = 0;
function test(name, fn) { try { const info = fn(); results.push({ name, pass: true, info: info || '' }); console.log('PASS  ' + name + (info ? '  · ' + info : '')); } catch (e) { fails++; results.push({ name, pass: false, info: e.message }); console.log('FAIL  ' + name + '  · ' + e.message); } }
function mem() { const d = {}; return { getItem(k) { return d[k] == null ? null : d[k]; }, setItem(k, v) { d[k] = String(v); }, removeItem(k) { delete d[k]; }, _d: d }; }
function sess(obs, code, pass) { return JSON.stringify({ schema: 'lab/saved-session/v2', savedAt: '2026-12-30T10:00:00.000Z', session: { observations: new Array(obs).fill({}), closure: { verdict: { code: code, pass: pass } } } }); }
const S = mem();

test('注册表覆盖切片：键唯一 + code 唯一 + subject 投影守恒 + 棘轮≥25（总数随数据增长不再改断言）', () => {
  assert.strictEqual(new Set(B.SLICES.map((x) => x.key)).size, B.SLICES.length, '切片键唯一');
  assert.strictEqual(new Set(B.SLICES.map((x) => x.code)).size, B.SLICES.length, '切片 code 唯一');
  assert(B.SLICES.length >= 25, '切片总数棘轮', '当前 ' + B.SLICES.length + '，下限 25');
  const bySub = {}; B.SLICES.forEach((x) => { bySub[x.subject] = (bySub[x.subject] || 0) + 1; });
  assert(Object.values(bySub).reduce((a, b) => a + b, 0) === B.SLICES.length, 'subject 投影守恒');
  return B.SLICES.length + ' 键 / ' + Object.keys(bySub).map((k) => k + ' ' + bySub[k]).join(' ');
});
test('空存储：total=SLICES.length / done 0 / 工位数由数据派生且 latest 为 null', () => {
  const sn = B.snapshot(S); assert.strictEqual(sn.total, B.SLICES.length); assert.strictEqual(sn.done, 0); assert.strictEqual(sn.records3D, 0);
  const byStationExpect = {}; B.SLICES.forEach((x) => { byStationExpect[x.station] = (byStationExpect[x.station] || 0) + 1; });
  for (const st of ['mech', 'elec', 'optics', 'thermal']) assert.strictEqual(sn.byStation[st].total, byStationExpect[st] || 0, '工位 ' + st + ' 数');
  assert(Object.values(byStationExpect).reduce((a, b) => a + b, 0) === B.SLICES.length, '工位派生守恒');
  assert(sn.byStation.mech.total >= 13, 'mech 棘轮 ≥13');
  assert.strictEqual(sn.byStation.mech.latest, null);
  return '工位派生（mech ' + sn.byStation.mech.total + ' / elec ' + sn.byStation.elec.total + ' / optics ' + sn.byStation.optics.total + ' / thermal ' + sn.byStation.thermal.total + '）';
});
test('坏 JSON 不抛错按未做处理', () => {
  S.setItem(B.SLICES[0].key, '{bad json'); const it = B.summarize(S)[0]; assert.strictEqual(it.status, 'empty'); S.removeItem(B.SLICES[0].key); return 'empty';
});
test('种子 3 条切片：done 3 / passed 2 / observations 6 / 按学科与工位汇总正确', () => {
  S.setItem('wb-lab-slice-wl-pendulum-g-v1', sess(2, 'g-measured', true));
  S.setItem('wb-lab-slice-wl-gas-law-v1', sess(2, 'isotherm-verified', true));
  S.setItem('wb-lab-slice-wl-multimeter-v1', sess(2, 'not-zeroed', false));
  const sn = B.snapshot(S); assert.strictEqual(sn.done, 3); assert.strictEqual(sn.passed, 2); assert.strictEqual(sn.observations, 6);
  assert.strictEqual(sn.byStation.mech.done, 1); assert.strictEqual(sn.byStation.thermal.passed, 1); assert.strictEqual(sn.byStation.elec.passed, 0); assert.strictEqual(sn.byStation.elec.done, 1);
  assert.strictEqual(sn.byStation.thermal.latest.code, 'WL-24'); return 'done 3 passed 2 obs 6';
});
test('stationDigest：mech 含 WL-17 最近结论 g-measured', () => {
  const d = B.stationDigest(S, 'mech'); assert.strictEqual(d.total, 13); assert.strictEqual(d.done, 1); assert.strictEqual(d.latest.verdict, 'g-measured'); assert.strictEqual(d.slices.length, 13); return d.latest.code + ' ' + d.latest.verdict;
});
test('record3D 追加并持久化，可被 records3D 读回，超 200 条截断', () => {
  const a = B.record3D({ source: '3d-core', subject: 'phy', stationId: 'mech', experiment: '3D 力学台', summary: '斜面小车 a=0.51 m/s²' }, S);
  assert.strictEqual(a.length, 1); assert.strictEqual(B.records3D(S)[0].stationId, 'mech'); assert.strictEqual(B.snapshot(S).records3D, 1);
  for (let i = 0; i < 205; i++) B.record3D({ source: '3d-core', subject: 'phy', stationId: 'elec', experiment: 'x' + i, summary: 'y' }, S);
  assert.strictEqual(B.records3D(S).length, 200); return '1 → 200 截断';
});
test('barText 含已做/通过/观测/全真记录与最近全真记录', () => {
  const t = B.barText(B.snapshot(S)); assert(t.includes('切片已做 3/25')); assert(t.includes('闭环通过 2')); assert(t.includes('累计观测 6')); assert(t.includes('全真 3D 实验记录 200 条')); assert(t.includes('最近全真记录')); return t.slice(0, 60);
});
test('record3D 空载荷安全返回', () => { assert.deepStrictEqual(B.record3D(null, S), []); const n = B.records3D(S).length; assert.strictEqual(n, 200); return 'null 安全'; });
test('原生 envelope 与裸 session 两种形态均可读', () => {
  const bare = JSON.stringify({ schema: 'lab/session/v2', state: {}, events: [], observations: [{}, {}], closure: { verdict: { code: 'x-ok', pass: true } } });
  S.setItem('wb-lab-slice-wl-friction-v1', bare); const it = B.readOne(S, B.SLICES.find((x) => x.key === 'wb-lab-slice-wl-friction-v1')); assert.strictEqual(it.status, 'done'); assert.strictEqual(it.observations, 2); assert.strictEqual(it.verdict, 'x-ok'); return 'bare session ok';
});
test('25 条切片均带直达链接：物理按 8 个 tab、化学/生物到对应演示页', () => {
  B.SLICES.forEach((x) => { assert(x.href && /\.html(#|$)/.test(x.href)); });
  assert.strictEqual(B.SLICES.find((x) => x.id === 'wl-pendulum-g').href, '物理演示.html#wl-b5');
  assert.strictEqual(B.SLICES.find((x) => x.id === 'wl-gas-law').href, '物理演示.html#wl-b8');
  assert.strictEqual(B.SLICES.find((x) => x.id === 'chem-titration').href, '化学演示.html');
  assert.strictEqual(B.SLICES.find((x) => x.id === 'bio-plasmolysis').href, '生物演示.html');
  const g = B.linkGroups('mech', B.summarize(S).filter((x) => x.station === 'mech')); assert.deepStrictEqual(g.map((x) => x.href), ['物理演示.html#wl-kinematics', '物理演示.html#wl-b2', '物理演示.html#wl-b3', '物理演示.html#wl-b4', '物理演示.html#wl-b5']);
  return '8 tabs + chem/bio links';
});
test('stationDigest 带 latestRecord，stationPanelHtml 输出互鉴面板（工位统计/最近切片/最近 3D/对照/直达链接）', () => {
  const H = mem();
  H.setItem('wb-lab-slice-wl-pendulum-g-v1', sess(2, 'g-measured', true));
  H.setItem('wb-lab-slice-wl-spring-hooke-v1', sess(1, 'hooke-ok', true));
  H.setItem('wb-lab-slice-wl-gas-law-v1', sess(2, 'isotherm-verified', true));
  B.record3D({ source: '3d-core', subject: 'phy', stationId: 'mech', experiment: '3D 力学台', summary: '斜面小车 a=0.51 m/s²' }, H);
  const d = B.stationDigest(H, 'mech'); assert.strictEqual(d.records.length, 1); assert.strictEqual(d.latestRecord.experiment, '3D 力学台');
  const html = B.stationPanelHtml('mech', H);
  assert(html.includes('data-ldb="station-panel"')); assert(html.includes('已做 2/13')); assert(html.includes('本工位 3D 记录 1 条'));
  assert(html.includes('WL-17')); assert(html.includes('g-measured')); assert(html.includes('3D 力学台')); assert(html.includes('互鉴对照'));
  assert(html.includes('物理演示.html#wl-b5')); assert(html.includes('物理演示.html#wl-kinematics'));
  assert.strictEqual(B.stationPanelHtml('not-a-station', H), ''); return 'mech 2/13 + 1 rec + links';
});
test('stationPanelHtml 无切片/无记录时给出空态与操作提示', () => {
  const E = mem(); const html = B.stationPanelHtml('bench', E); assert(html.includes('对应切片已做 0/1')); assert(html.includes('本工位对应切片尚未做')); assert(html.includes('还没有记录')); return 'empty-safe';
});
test('open3DStation 无 3D 内核时安全返回 false；STATION_SUBJECT 六工位映射完整', () => {
  assert.strictEqual(B.open3DStation('mech'), false); assert.deepStrictEqual(B.STATION_SUBJECT, { mech: 'phy', elec: 'phy', optics: 'phy', thermal: 'phy', bench: 'chem', micro: 'bio' });
  assert.strictEqual(B.open3DStation('unknown'), false); return 'safe';
});
test('v1.2 模型记录：modelRecords 只统计模型来源，snapshot 增加 recordsModel/bySource', () => {
  const M = mem();
  B.record3D({ source: '3d-core', subject: 'phy', stationId: 'mech', experiment: '3D 力学台', summary: 'x' }, M);
  B.record3D({ source: 'model-kit', subject: 'chem', stationId: 'bench', experiment: '粒子积木 · 水 H₂O', summary: '3 个模块、2 条球棍' }, M);
  B.record3D({ source: 'model-builder', subject: 'chem', stationId: 'bench', experiment: '拼分子 · 甲烷', summary: '成功拼出 CH₄' }, M);
  B.record3D({ source: 'shuli-lab', subject: 'SX', stationId: '', experiment: '数理深潜 · 指数函数', summary: 'A=2' }, M);
  const sn = B.snapshot(M);
  assert.strictEqual(sn.version, '1.21.0'); assert.strictEqual(sn.records3D, 4); assert.strictEqual(sn.recordsModel, 3);
  assert.deepStrictEqual(sn.recordsBySubject, { phy: 1, chem: 2, SX: 1 });
  assert.deepStrictEqual(sn.modelBySubject, { chem: 2, SX: 1 });
  assert.deepStrictEqual(sn.bySource, { '3d-core': 1, 'model-kit': 1, 'model-builder': 1, 'shuli-lab': 1 });
  assert.strictEqual(B.modelRecords(M).length, 3); assert.strictEqual(sn.latestModelRecord.experiment, '数理深潜 · 指数函数');
  return '4 recs / 3 model';
});
test('v1.5 电化学记录：source=chem-electrochem 有中文来源标签/配色/筛选，且不计入模型来源', () => {
  const E = mem();
  B.record3D({ source: 'chem-electrochem', subject: 'chem', stationId: 'bench', experiment: '电化学 · 锌铜双液原电池（盐桥）', summary: 'Zn + Cu²⁺；回路状态：已接通' }, E);
  const sn = B.snapshot(E);
  assert.strictEqual(B.SOURCE_LABELS['chem-electrochem'], '电化学演示');
  assert.ok(B.SOURCE_COLORS['chem-electrochem']);
  assert.strictEqual(B.sourceLabel('chem-electrochem'), '电化学演示');
  assert.strictEqual(sn.records3D, 1); assert.strictEqual(sn.recordsModel, 0); assert.strictEqual(sn.bySource['chem-electrochem'], 1);
  assert.strictEqual(B.filterRecords(B.records3D(E), { source: 'chem-electrochem', station: 'all' }).length, 1);
  const html = B.recordChartHtml(B.records3D(E), { title: '全部记录', withSubject: true });
  assert.ok(html.includes('电化学演示'));
  return 'label/color/filter/chart ok';
});
test('v1.7 凸透镜成像记录：source=phy-lens 有中文标签/配色/光学工位，且不计入模型来源', () => {
  const E = mem();
  B.record3D({ source: 'phy-lens', subject: 'phy', stationId: 'optics', experiment: '凸透镜成像 · u=30.0 cm / f=10.0 cm', summary: 'v=15.0 cm；倒立缩小实像；照相机；像高 3.0 cm' }, E);
  const sn = B.snapshot(E);
  assert.strictEqual(B.SOURCE_LABELS['phy-lens'], '凸透镜成像');
  assert.strictEqual(B.SOURCE_COLORS['phy-lens'], '#e879f9');
  assert.strictEqual(B.sourceLabel('phy-lens'), '凸透镜成像');
  assert.strictEqual(sn.records3D, 1); assert.strictEqual(sn.recordsModel, 0); assert.strictEqual(sn.bySource['phy-lens'], 1);
  assert.strictEqual(B.filterRecords(B.records3D(E), { source: 'phy-lens', station: 'optics' }).length, 1);
  assert.strictEqual(B.filterRecords(B.records3D(E), { source: 'all', station: 'optics' }).length, 1);
  const html = B.recordChartHtml(B.records3D(E), { title: '全部记录', withSubject: true });
  assert.ok(html.includes('凸透镜成像'));
  const mh = B.modelBarHtml(E);
  assert.ok(mh.includes('非模型来源记录 1 条（凸透镜成像）'));
  assert.ok(mh.includes('全真实验室.html'), '非模型来源说明回链全真');
  return 'label/color/optics station/model-excluded ok';
});
test('v1.6 统计图按学科分组 + 最近模型直达 + 非模型来源不混入模型统计', () => {
  const M = mem();
  B.record3D({ source: 'chem-electrochem', subject: 'chem', stationId: 'bench', experiment: '电化学 · 锌铜原电池（稀硫酸）', summary: 'Zn + 2H⁺' }, M);
  B.record3D({ source: 'shuli-lab', subject: 'SX', stationId: '', experiment: '数理深潜 · 指数函数', summary: 'A=2' }, M);
  B.record3D({ source: 'model-kit', subject: 'chem', stationId: 'bench', experiment: '粒子积木 · NaCl 晶胞', summary: '27 球' }, M);
  B.record3D({ source: 'model-kit', subject: 'chem', stationId: 'bench', experiment: '粒子积木 · 水 H₂O', summary: '3 球' }, M);
  const chart = B.recordChartHtml(B.records3D(M), { title: '全部记录', withSubject: true });
  assert(chart.includes('data-ldb-chart-subjects="1"'));
  assert(chart.includes('data-ldb-chart-subject="chem"') && chart.includes('data-ldb-chart-subject="SX"'));
  assert(chart.includes('data-ldb-chart-srow="model-kit"') && chart.includes('data-ldb-chart-srow="chem-electrochem"'));
  assert(chart.indexOf('data-ldb-chart-subject="chem"') < chart.indexOf('data-ldb-chart-subject="SX"'), '按学科固定顺序分组');
  assert.strictEqual(B.modelRecordHref({ source: 'model-kit', experiment: '粒子积木 · NaCl 晶胞' }), '模型演示.html#kit-nacl');
  assert.strictEqual(B.modelRecordHref({ source: 'model-kit', experiment: '粒子积木 · CsCl 晶胞' }), '模型演示.html#kit-cscl');
  assert.strictEqual(B.modelRecordHref({ source: 'model-kit', experiment: '粒子积木 · 水 H₂O' }), '模型演示.html#kit-h2o');
  assert.strictEqual(B.modelRecordHref({ source: 'model-builder', experiment: '拼分子 · 苯' }), '模型演示.html#build');
  assert.strictEqual(B.modelRecordHref({ source: 'shuli-adv', experiment: '数理进阶' }), '数学演示.html#shuli-adv');
  assert.strictEqual(B.modelRecordHref({ source: 'chem-electrochem', experiment: '电化学' }), '');
  const mh = B.modelBarHtml(M);
  assert(mh.includes('data-ldb="model-latest"'));
  assert(mh.includes('data-ldb="model-latest-link"'));
  assert(mh.includes('模型演示.html#kit-h2o'), '最近一条模型记录是水 H₂O，应直达 #kit-h2o');
  assert(mh.includes('data-ldb="model-other-note"') && mh.includes('非模型来源记录 1 条（电化学演示）'));
  assert(mh.includes('全真实验室.html#station-bench'));
  assert.strictEqual(B.modelRecords(M).length, 3, '电化学记录不计入模型记录');
  assert.deepStrictEqual(B.snapshot(M).modelBySubject, { chem: 2, SX: 1 });
  return 'subject groups + latest link + other note';
});
test('v1.2 模型互鉴条：modelBarText/modelBarHtml 含模型记录、切片、3D 与直达链接', () => {
  const M = mem();
  M.setItem('wb-lab-slice-wl-gas-law-v1', sess(2, 'isotherm-verified', true));
  B.record3D({ source: 'model-kit', subject: 'chem', stationId: 'bench', experiment: '粒子积木 · 苯 C₆H₆', summary: '12 个模块、12 条球棍' }, M);
  const sn = B.snapshot(M);
  const text = B.modelBarText(sn);
  assert(text.includes('模型演示记录 1 条')); assert(text.includes('切片已做 1/25')); assert(text.includes('全真 3D 记录 1 条')); assert(text.includes('最近模型记录：粒子积木'));
  const html = B.modelBarHtml(M);
  assert(html.includes('data-ldb="model-bar"'));
  assert(html.includes('模型演示 ↔ 全真实验室 · 数据互鉴')); assert(html.includes('粒子积木 · 苯 C₆H₆'));
  assert(html.includes('全真实验室.html')); assert(html.includes('模型演示.html#kit')); assert(html.includes('数学演示.html#shuli-adv'));
  assert(html.includes('模型演示记录（1 条'));
  return 'bar text + html';
});
test('v1.3 筛选与来源标签：filterRecords 支持全量/模型来源/精确来源/工位/组合', () => {
  const M = mem();
  B.record3D({ source: 'full-lab-fp', subject: 'phy', stationId: 'mech', experiment: '全真第一人称', summary: 'a' }, M);
  B.record3D({ source: 'model-kit', subject: 'chem', stationId: 'bench', experiment: '粒子积木', summary: 'b' }, M);
  B.record3D({ source: 'model-builder', subject: 'chem', stationId: 'bench', experiment: '拼分子', summary: 'c' }, M);
  B.record3D({ source: 'shuli-lab', subject: 'SX', stationId: '', experiment: '数理深潜', summary: 'd' }, M);
  const recs = B.records3D(M);
  assert.strictEqual(B.sourceLabel('model-kit'), '粒子积木'); assert.strictEqual(B.sourceLabel('full-lab-fp'), '演示实验室 2.5D');
  assert.strictEqual(B.filterRecords(recs, { source: 'model' }).length, 3);
  assert.strictEqual(B.filterRecords(recs, { source: 'all', station: 'bench' }).length, 2);
  assert.strictEqual(B.filterRecords(recs, { source: 'model', station: 'bench' }).length, 2);
  assert.strictEqual(B.filterRecords(recs, { source: 'full-lab-fp' }).length, 1);
  assert.strictEqual(B.filterRecords(recs, { source: 'all', station: 'mech' }).length, 1);
  assert.strictEqual(B.stationDeepLink('bench'), '全真实验室.html#station-bench');
  return 'model 3 / bench 2 / full-lab-fp 1';
});
test('v1.3 互鉴条：模型记录带来源徽标与全真工位回链，工位面板显示来源', () => {
  const M = mem();
  B.record3D({ source: 'model-kit', subject: 'chem', stationId: 'bench', experiment: '粒子积木 · NaCl 晶胞', summary: '27 个模块' }, M);
  const mh = B.modelBarHtml(M);
  assert(mh.includes('data-ldb-source="model-kit"')); assert(mh.includes('粒子积木')); assert(mh.includes('全真实验室.html#station-bench')); assert(mh.includes('回链全真工位'));
  const sh = B.stationPanelHtml('bench', M);
  assert(sh.includes('最近 3D 记录：粒子积木')); assert(sh.includes('NaCl 晶胞'));
  return 'source badge + station link';
});
test('v1.4 来源分色统计图：recordChartHtml 输出条宽/计数/学科汇总，模型互鉴条内嵌统计图', () => {
  const M = mem();
  B.record3D({ source: 'model-kit', subject: 'chem', stationId: 'bench', experiment: '粒子积木 · NaCl 晶胞', summary: '27 球' }, M);
  B.record3D({ source: 'model-kit', subject: 'chem', stationId: 'bench', experiment: '粒子积木 · CsCl 晶胞', summary: '9 球' }, M);
  B.record3D({ source: 'model-builder', subject: 'chem', stationId: 'bench', experiment: '拼分子 · 苯', summary: '12 球' }, M);
  B.record3D({ source: 'shuli-lab', subject: 'SX', stationId: '', experiment: '数理深潜 · 指数函数', summary: 'A=2' }, M);
  B.record3D({ source: 'full-lab-fp', subject: 'phy', stationId: 'mech', experiment: '全真第一人称', summary: '斜面' }, M);
  const sn = B.snapshot(M);
  assert.deepStrictEqual(sn.modelBySubject, { chem: 3, SX: 1 });
  assert.deepStrictEqual(sn.recordsBySubject, { chem: 3, SX: 1, phy: 1 });
  const chart = B.recordChartHtml(B.records3D(M), { title: '全部记录', withSubject: true });
  assert(chart.includes('data-ldb="record-chart"')); assert(chart.includes('data-ldb-chart-row="model-kit"')); assert(chart.includes('data-count="2"'));
  assert(chart.includes('width:40%')); assert(chart.includes('学科分布：')); assert(chart.includes('化学 3')); assert(chart.includes('物理 1')); assert(chart.includes('数学 1'));
  assert(B.recordChartHtml([]).includes('暂无记录'));
  assert(B.modelBarHtml(M).includes('data-ldb="model-chart-wrap"')); assert(B.modelBarHtml(M).includes('data-ldb="record-chart"'));
  return 'modelBySubject + bars + subject summary';
});
test('v1.8 电磁感应记录：source=phy-em 有中文标签/配色/电学工位，且不计入模型来源', () => {
  const E = mem();
  B.record3D({ source: 'phy-em', subject: 'phy', stationId: 'elec', experiment: '电磁感应 · 插入', summary: 'N=200 匝；v=0.60 m/s；E峰=1.18 V；感应电流：逆时针（从磁铁侧看）' }, E);
  const sn = B.snapshot(E);
  assert.strictEqual(B.SOURCE_LABELS['phy-em'], '电磁感应');
  assert.strictEqual(B.SOURCE_COLORS['phy-em'], '#38bdf8');
  assert.strictEqual(B.sourceLabel('phy-em'), '电磁感应');
  assert.strictEqual(sn.records3D, 1); assert.strictEqual(sn.recordsModel, 0); assert.strictEqual(sn.bySource['phy-em'], 1);
  assert.strictEqual(B.filterRecords(B.records3D(E), { source: 'phy-em', station: 'elec' }).length, 1);
  assert.strictEqual(B.filterRecords(B.records3D(E), { source: 'all', station: 'elec' }).length, 1);
  assert.strictEqual(B.stationDeepLink('elec'), '全真实验室.html#station-elec');
  const html = B.recordChartHtml(B.records3D(E), { title: '全部记录', withSubject: true });
  assert.ok(html.includes('电磁感应'));
  const mh = B.modelBarHtml(E);
  assert.ok(mh.includes('非模型来源记录 1 条（电磁感应）'));
  return 'label/color/elec station/model-excluded ok';
});
test('v1.9 变压器与输电记录：source=phy-transformer 有中文标签/配色/电学工位，且不计入模型来源', () => {
  const E = mem();
  B.record3D({ source: 'phy-transformer', subject: 'phy', stationId: 'elec', experiment: '变压器与输电 · 升压 1:10', summary: 'n₁:n₂=1:10；U₂=2200.0 V；I=22.73 A；P损=5.17 kW；U用=1972.7 V；η=89.7%' }, E);
  const sn = B.snapshot(E);
  assert.strictEqual(B.SOURCE_LABELS['phy-transformer'], '变压器与输电');
  assert.strictEqual(B.SOURCE_COLORS['phy-transformer'], '#f59e0b');
  assert.strictEqual(B.sourceLabel('phy-transformer'), '变压器与输电');
  assert.strictEqual(sn.records3D, 1); assert.strictEqual(sn.recordsModel, 0); assert.strictEqual(sn.bySource['phy-transformer'], 1);
  assert.strictEqual(B.filterRecords(B.records3D(E), { source: 'phy-transformer', station: 'elec' }).length, 1);
  assert.strictEqual(B.filterRecords(B.records3D(E), { source: 'all', station: 'elec' }).length, 1);
  const html = B.recordChartHtml(B.records3D(E), { title: '全部记录', withSubject: true });
  assert.ok(html.includes('变压器与输电'));
  const mh = B.modelBarHtml(E);
  assert.ok(mh.includes('非模型来源记录 1 条（变压器与输电）'));
  return 'label/color/elec station/model-excluded ok';
});
test('v0.3 电子终端记录回跳：phy-em 与 phy-transformer 记录带物理演示复验深链', () => {
  const S = mem();
  B.record3D({ source: 'phy-em', subject: 'phy', stationId: 'elec', experiment: '电磁感应 · 插入', summary: 'N=200 匝；E峰=1.18 V' }, S);
  B.record3D({ source: 'phy-transformer', subject: 'phy', stationId: 'elec', experiment: '变压器与输电 · 升压 1:10', summary: 'U₂=2200.0 V；η=89.7%' }, S);
  const d = B.terminalData(S, { subject: 'phy', stationId: 'elec' });
  assert.strictEqual(d.recent[0].source, 'phy-transformer');
  assert.strictEqual(d.recent[0].href, '物理演示.html#transformer');
  assert.strictEqual(d.recent[0].backLabel, '物理演示 #transformer');
  assert.strictEqual(d.recent[1].source, 'phy-em');
  assert.strictEqual(d.recent[1].href, '物理演示.html#em');
  const html = B.terminalHtml(S, { subject: 'phy', stationId: 'elec' });
  assert(html.includes('data-flterm-back="phy-transformer"') && html.includes('href="物理演示.html#transformer"'));
  assert(html.includes('data-flterm-back="phy-em"') && html.includes('href="物理演示.html#em"'));
  assert(html.includes('回演示复验 · 物理演示 #transformer'));
  assert(html.includes('变压器与输电'));
  const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'zones', 'lab', 'full-lab-terminal.css'), 'utf8');
  assert(css.includes('.flterm-rec-back'));
  return 'terminal backlinks phy-transformer + phy-em';
});
test('v1.10 交变电流记录：source=phy-ac 有中文标签/配色/电学工位，且终端回跳物理演示 #ac', () => {
  const C = mem();
  B.record3D({ source: 'phy-ac', subject: 'phy', stationId: 'elec', experiment: '交变电流 · 交流发电机（f=50 Hz）', summary: 'Em=314.2 V；E=222.1 V；e=0.0 V；Φ=0.0100 Wb' }, C);
  const sn = B.snapshot(C);
  assert.strictEqual(B.SOURCE_LABELS['phy-ac'], '交变电流');
  assert.strictEqual(B.SOURCE_COLORS['phy-ac'], '#22d3ee');
  assert.strictEqual(B.sourceLabel('phy-ac'), '交变电流');
  assert.strictEqual(sn.records3D, 1); assert.strictEqual(sn.recordsModel, 0); assert.strictEqual(sn.bySource['phy-ac'], 1);
  assert.strictEqual(B.filterRecords(B.records3D(C), { source: 'phy-ac', station: 'elec' }).length, 1);
  const d = B.terminalData(C, { subject: 'phy', stationId: 'elec' });
  assert.strictEqual(d.recent[0].source, 'phy-ac');
  assert.strictEqual(d.recent[0].href, '物理演示.html#ac');
  const html = B.terminalHtml(C, { subject: 'phy', stationId: 'elec' });
  assert(html.includes('data-flterm-back="phy-ac"') && html.includes('href="物理演示.html#ac"'));
  return 'phy-ac label/color/elec station/backlink ok';
});
test('v1.11 楞次定律记录：source=phy-lenz 有中文标签/配色/电学工位，且终端回跳物理演示 #lenz', () => {
  const C = mem();
  B.record3D({ source: 'phy-lenz', subject: 'phy', stationId: 'elec', experiment: '楞次定律 · 动态磁通（N 极 · 磁通增大）', summary: 'N 极；磁通增大；N=200 匝；|E|=0.76 V；感应电流方向：逆时针' }, C);
  const sn = B.snapshot(C);
  assert.strictEqual(B.SOURCE_LABELS['phy-lenz'], '楞次定律');
  assert.strictEqual(B.SOURCE_COLORS['phy-lenz'], '#f472b6');
  assert.strictEqual(B.sourceLabel('phy-lenz'), '楞次定律');
  assert.strictEqual(sn.records3D, 1); assert.strictEqual(sn.recordsModel, 0); assert.strictEqual(sn.bySource['phy-lenz'], 1);
  assert.strictEqual(B.filterRecords(B.records3D(C), { source: 'phy-lenz', station: 'elec' }).length, 1);
  const d = B.terminalData(C, { subject: 'phy', stationId: 'elec' });
  assert.strictEqual(d.recent[0].source, 'phy-lenz');
  assert.strictEqual(d.recent[0].href, '物理演示.html#lenz');
  const html = B.terminalHtml(C, { subject: 'phy', stationId: 'elec' });
  assert(html.includes('data-flterm-back="phy-lenz"') && html.includes('href="物理演示.html#lenz"'));
  return 'phy-lenz label/color/elec station/backlink ok';
});test('v1.12 电磁振荡记录：source=phy-osc 有中文标签/配色/电学工位，且终端回跳物理演示 #osc', () => {
  const C = mem();
  B.record3D({ source: 'phy-osc', subject: 'phy', stationId: 'elec', experiment: '电磁振荡 · 电磁波（f=795.8 kHz）', summary: 'L=200 μH；C=200 pF；T=1.257 μs；f=795.8 kHz；λ=377.0 m' }, C);
  const sn = B.snapshot(C);
  assert.strictEqual(B.SOURCE_LABELS['phy-osc'], '电磁振荡');
  assert.strictEqual(B.SOURCE_COLORS['phy-osc'], '#a78bfa');
  assert.strictEqual(B.sourceLabel('phy-osc'), '电磁振荡');
  assert.strictEqual(sn.records3D, 1); assert.strictEqual(sn.recordsModel, 0); assert.strictEqual(sn.bySource['phy-osc'], 1);
  assert.strictEqual(B.filterRecords(B.records3D(C), { source: 'phy-osc', station: 'elec' }).length, 1);
  const d = B.terminalData(C, { subject: 'phy', stationId: 'elec' });
  assert.strictEqual(d.recent[0].source, 'phy-osc');
  assert.strictEqual(d.recent[0].href, '物理演示.html#osc');
  const html = B.terminalHtml(C, { subject: 'phy', stationId: 'elec' });
  assert(html.includes('data-flterm-back="phy-osc"') && html.includes('href="物理演示.html#osc"'));
  return 'phy-osc label/color/elec station/backlink ok';
});
test('v1.13 无线电发射与接收记录：source=phy-comm 有中文标签/配色/电学工位，且终端回跳物理演示 #comm', () => {
  const C = mem();
  B.record3D({ source: 'phy-comm', subject: 'phy', stationId: 'elec', experiment: '无线电波的发射与接收（调幅(AM) · 990 kHz）', summary: 'fc=990 kHz；λ=303.0 m；fm=1000 Hz；m=60%；B=2.0 kHz；谐振锁定' }, C);
  const sn = B.snapshot(C);
  assert.strictEqual(B.SOURCE_LABELS['phy-comm'], '无线电发射与接收');
  assert.strictEqual(B.SOURCE_COLORS['phy-comm'], '#84cc16');
  assert.strictEqual(B.sourceLabel('phy-comm'), '无线电发射与接收');
  assert.strictEqual(sn.records3D, 1); assert.strictEqual(sn.recordsModel, 0); assert.strictEqual(sn.bySource['phy-comm'], 1);
  assert.strictEqual(B.filterRecords(B.records3D(C), { source: 'phy-comm', station: 'elec' }).length, 1);
  const d = B.terminalData(C, { subject: 'phy', stationId: 'elec' });
  assert.strictEqual(d.recent[0].source, 'phy-comm');
  assert.strictEqual(d.recent[0].href, '物理演示.html#comm');
  const html = B.terminalHtml(C, { subject: 'phy', stationId: 'elec' });
  assert(html.includes('data-flterm-back="phy-comm"') && html.includes('href="物理演示.html#comm"'));
  return 'phy-comm label/color/elec station/backlink ok';
});
test('v1.14 回旋加速器记录：source=phy-cyclo 有中文标签/配色/电学工位，且终端回跳物理演示 #cyclo', () => {
  const C = mem();
  B.record3D({ source: 'phy-cyclo', subject: 'phy', stationId: 'elec', experiment: '回旋加速器 · 洛伦兹力与现代科技（质子 ¹H⁺ · B=1.00 T · R=0.50 m）', summary: '粒子=质子 ¹H⁺；B=1.00 T；R=0.50 m；U=100 kV；f=15.25 MHz；Ekmax=11.96 MeV' }, C);
  const sn = B.snapshot(C);
  assert.strictEqual(B.SOURCE_LABELS['phy-cyclo'], '回旋加速器');
  assert.strictEqual(B.SOURCE_COLORS['phy-cyclo'], '#f472b6');
  assert.strictEqual(B.sourceLabel('phy-cyclo'), '回旋加速器');
  assert.strictEqual(sn.records3D, 1); assert.strictEqual(sn.recordsModel, 0); assert.strictEqual(sn.bySource['phy-cyclo'], 1);
  assert.strictEqual(B.filterRecords(B.records3D(C), { source: 'phy-cyclo', station: 'elec' }).length, 1);
  const d = B.terminalData(C, { subject: 'phy', stationId: 'elec' });
  assert.strictEqual(d.recent[0].source, 'phy-cyclo');
  assert.strictEqual(d.recent[0].href, '物理演示.html#cyclo');
  const html = B.terminalHtml(C, { subject: 'phy', stationId: 'elec' });
  assert(html.includes('data-flterm-back="phy-cyclo"') && html.includes('href="物理演示.html#cyclo"'));
  return 'phy-cyclo label/color/elec station/backlink ok';
});
test('v1.15 安培力记录：source=phy-ampere 有中文标签/配色/电学工位，且终端回跳物理演示 #ampere', () => {
  const C = mem();
  B.record3D({ source: 'phy-ampere', subject: 'phy', stationId: 'elec', experiment: '安培力 · 磁场对通电导线的作用（B=0.50 T · I=5.0 A · L=0.20 m · θ=90°）', summary: 'B=0.50 T；I=5.0 A；L=0.20 m；θ=90°；F=0.50 N；方向=⊗ 垂直纸面向里' }, C);
  const sn = B.snapshot(C);
  assert.strictEqual(B.SOURCE_LABELS['phy-ampere'], '安培力');
  assert.strictEqual(B.SOURCE_COLORS['phy-ampere'], '#fb923c');
  assert.strictEqual(B.sourceLabel('phy-ampere'), '安培力');
  assert.strictEqual(sn.records3D, 1); assert.strictEqual(sn.recordsModel, 0); assert.strictEqual(sn.bySource['phy-ampere'], 1);
  assert.strictEqual(B.filterRecords(B.records3D(C), { source: 'phy-ampere', station: 'elec' }).length, 1);
  const d = B.terminalData(C, { subject: 'phy', stationId: 'elec' });
  assert.strictEqual(d.recent[0].source, 'phy-ampere');
  assert.strictEqual(d.recent[0].sourceLabel, '安培力');
  assert.strictEqual(d.recent[0].href, '物理演示.html#ampere');
  const html = B.terminalHtml(C, { subject: 'phy', stationId: 'elec' });
  assert(html.includes('data-flterm-back="phy-ampere"') && html.includes('href="物理演示.html#ampere"'));
  return 'phy-ampere label/color/elec station/backlink ok';
});
test('v1.16 质谱仪记录：source=phy-mass 有中文标签/配色/电学工位，且终端回跳物理演示 #mass', () => {
  const C = mem();
  B.record3D({ source: 'phy-mass', subject: 'phy', stationId: 'elec', experiment: '质谱仪 · 带电粒子在匀强磁场中的运动（质子 ¹H⁺ · U=2000 V · B=0.50 T）', summary: '离子=质子 ¹H⁺；U=2000 V；B=0.50 T；v=6.19×10⁵ m/s；r=1.29 cm；x=2r=2.58 cm；T=131.2 ns；t半圆=65.6 ns；m/q=1.00 u/e' }, C);
  const sn = B.snapshot(C);
  assert.strictEqual(B.SOURCE_LABELS['phy-mass'], '质谱仪');
  assert.strictEqual(B.SOURCE_COLORS['phy-mass'], '#60a5fa');
  assert.strictEqual(B.sourceLabel('phy-mass'), '质谱仪');
  assert.strictEqual(sn.records3D, 1); assert.strictEqual(sn.recordsModel, 0); assert.strictEqual(sn.bySource['phy-mass'], 1);
  assert.strictEqual(B.filterRecords(B.records3D(C), { source: 'phy-mass', station: 'elec' }).length, 1);
  const d = B.terminalData(C, { subject: 'phy', stationId: 'elec' });
  assert.strictEqual(d.recent[0].source, 'phy-mass');
  assert.strictEqual(d.recent[0].sourceLabel, '质谱仪');
  assert.strictEqual(d.recent[0].href, '物理演示.html#mass');
  const html = B.terminalHtml(C, { subject: 'phy', stationId: 'elec' });
  assert(html.includes('data-flterm-back="phy-mass"') && html.includes('href="物理演示.html#mass"'));
  return 'phy-mass label/color/elec station/backlink ok';
});
test('v1.17 阻抗与谐振记录：source=phy-resonance 有中文标签/配色/电学工位，且终端回跳物理演示 #resonance', () => {
  const C = mem();
  B.record3D({ source: 'phy-resonance', subject: 'phy', stationId: 'elec', experiment: '阻抗与谐振 · RLC 串联（f=50.3 Hz · R=20 Ω · L=0.50 H · C=20 μF）', summary: 'f=50.33 Hz；X=0.00 Ω；Z=20.0 Ω；I=0.500 A；φ=0.0°；状态=谐振' }, C);
  const sn = B.snapshot(C);
  assert.strictEqual(B.SOURCE_LABELS['phy-resonance'], '阻抗与谐振');
  assert.strictEqual(B.SOURCE_COLORS['phy-resonance'], '#a78bfa');
  assert.strictEqual(B.sourceLabel('phy-resonance'), '阻抗与谐振');
  assert.strictEqual(sn.records3D, 1); assert.strictEqual(sn.recordsModel, 0); assert.strictEqual(sn.bySource['phy-resonance'], 1);
  assert.strictEqual(B.filterRecords(B.records3D(C), { source: 'phy-resonance', station: 'elec' }).length, 1);
  const d = B.terminalData(C, { subject: 'phy', stationId: 'elec' });
  assert.strictEqual(d.recent[0].source, 'phy-resonance');
  assert.strictEqual(d.recent[0].sourceLabel, '阻抗与谐振');
  assert.strictEqual(d.recent[0].href, '物理演示.html#resonance');
  const html = B.terminalHtml(C, { subject: 'phy', stationId: 'elec' });
  assert(html.includes('data-flterm-back="phy-resonance"') && html.includes('href="物理演示.html#resonance"'));
  return 'phy-resonance label/color/elec station/backlink ok';
});
test('兜底扫描：记录载荷 source 均已登记标签/配色，桥表与契约/终端表对齐，phy 系带终端回跳', () => {
  const fs2 = require('fs');
  const dir = path.join(__dirname, '..', 'zones', 'lab');
  const sources = new Set(['model-kit', 'model-builder', 'lab-units', 'shuli-lab', 'shuli-adv', 'chem-electrochem', 'full-lab-fp', 'fulllab', '3d-core']);
  for (const f of fs2.readdirSync(dir)) {
    if (!f.endsWith('.js') || f === 'lab-data-bridge.js') continue;
    const src = fs2.readFileSync(path.join(dir, f), 'utf8');
    for (const m of src.matchAll(/source:\s*['"]([a-z][a-z0-9-]*)['"],\s*subject\s*:/g)) sources.add(m[1]);
  }
  const unknown = [...sources].filter((s) => !B.SOURCE_LABELS[s] || !B.SOURCE_COLORS[s]);
  assert.strictEqual(unknown.length, 0, '未登记标签/配色的 source：' + unknown.join(','));
  const contract = JSON.parse(fs2.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  for (const k of Object.keys(B.SOURCE_LABELS)) {
    if (k.indexOf('phy-') === 0) assert(contract.support.some((x) => x.id === k), '数据桥标签 ' + k + ' 未在契约登记');
  }
  const text = fs2.readFileSync(path.join(dir, 'lab-data-bridge.js'), 'utf8');
  const termSeg = text.match(/var TERMINAL_SOURCE_LABELS = \{([\s\S]*?)\};/);
  if (termSeg) {
    const termKeys = [...termSeg[1].matchAll(/['"]([a-z][a-z0-9-]*)['"]:/g)].map((m) => m[1]);
    const misaligned = termKeys.filter((k) => !B.SOURCE_LABELS[k]);
    assert.strictEqual(misaligned.length, 0, '终端标签与主表不对齐：' + misaligned.join(','));
  }
  const phySrc = [...sources].filter((s) => s.indexOf('phy-') === 0);
  for (const s of phySrc) {
    assert(text.indexOf("'" + s + "'") >= 0, '终端标签缺 ' + s);
    assert(text.indexOf('物理演示.html#' + s.slice(4)) >= 0, '终端回跳缺 ' + s);
  }
  return sources.size + ' 个记录 source 全登记 · phy ' + phySrc.length + ' 个带终端回跳 · 表-契约-终端三层对齐';
});
console.log('\n' + (fails ? 'FAIL ' + fails : 'ALL PASS') + ' · ' + results.length + ' 项');
process.exit(fails ? 1 : 0);