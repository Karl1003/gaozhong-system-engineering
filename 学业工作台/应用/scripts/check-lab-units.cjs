#!/usr/bin/env node
/* check-lab-units.cjs · 最小单位与组装工坊（LabUnits / LabUnitsView / embed）离线验收 */
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
const lab = path.join(root, 'zones', 'lab');
const U = require(path.join(lab, 'lab-units.js'));
let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; console.log('PASS ' + msg); }
  else { fail++; console.error('FAIL ' + msg); }
}
function nonEmpty(v) { return typeof v === 'string' && v.trim().length > 0; }
function autoCounts(r) { const c = {}; r.slots.forEach(s => { c[s.unit] = (c[s.unit] || 0) + s.count; }); return c; }

ok(U.version === '1.16.0', '版本 1.16.0');
ok(U.SUBJECT_ORDER.join(',') === 'bio,chem,phy,math', '四科顺序 bio/chem/phy/math');
ok(U.unitsOf('bio').length === 15 && U.recipesOf('bio').length === 7 && U.comparesOf('bio').length === 11, '生物：15 单位 / 7 配方 / 11 对比');
ok(U.unitsOf('chem').length === 12 && U.recipesOf('chem').length === 8 && U.comparesOf('chem').length === 4, '化学：12 单位 / 8 配方 / 4 对比');
ok(U.unitsOf('phy').length === 47 && U.recipesOf('phy').length === 19 && U.comparesOf('phy').length === 3, '物理：47 单位 / 19 配方 / 3 对比');
ok(U.unitsOf('math').length === 8 && U.recipesOf('math').length === 4 && U.comparesOf('math').length === 3, '数学：8 单位 / 4 配方 / 3 对比');

// 唯一性与字段完整性
const unitIds = new Set(), recipeIds = new Set(), cmpIds = new Set();
let dup = false, badField = false;
U.SUBJECT_ORDER.forEach(s => {
  U.unitsOf(s).forEach(u => {
    if (unitIds.has(u.id)) dup = true; unitIds.add(u.id);
    if (!nonEmpty(u.name) || !nonEmpty(u.symbol) || !nonEmpty(u.color) || !nonEmpty(u.shape) || !nonEmpty(u.role) || !nonEmpty(u.note)) badField = true;
  });
  U.recipesOf(s).forEach(r => {
    if (recipeIds.has(r.id)) dup = true; recipeIds.add(r.id);
    if (!nonEmpty(r.name) || !nonEmpty(r.product) || !nonEmpty(r.rule) || !r.steps.length || !nonEmpty(r.bondLabel)) badField = true;
  });
  U.comparesOf(s).forEach(c => {
    if (cmpIds.has(c.id)) dup = true; cmpIds.add(c.id);
    if (!nonEmpty(c.title) || c.cols.length !== 2 || c.rows.length < 4 || !nonEmpty(c.verdict)) badField = true;
    c.rows.forEach(row => { if (!nonEmpty(row.dim) || !nonEmpty(row.a) || !nonEmpty(row.b)) badField = true; });
  });
});
ok(!dup, '全部单位 / 配方 / 对比 ID 全局唯一');
ok(!badField, '单位、配方、对比字段完整且非空');

// 每个配方：单位存在、同科、自动组装通过、步骤与 token 对应
let allRecipeOk = true;
U.SUBJECT_ORDER.forEach(s => {
  U.recipesOf(s).forEach(r => {
    const c = autoCounts(r);
    const m = U.match(r.id, c);
    const tokens = U.assemble(r.id);
    const total = r.slots.reduce((a, x) => a + x.count, 0);
    if (!m.ok || tokens.length !== total) { allRecipeOk = false; console.error('  recipe bad:', r.id, m); }
    r.slots.forEach(sl => {
      const u = U.unitById(sl.unit);
      if (!u || !sl.unit.startsWith(s + '-') || sl.count < 1) { allRecipeOk = false; console.error('  slot bad:', r.id, sl.unit); }
    });
    const sum = U.composeSummary(r.id, c);
    if (!sum.includes('组装成功') && !sum.includes('已组装')) { allRecipeOk = false; console.error('  summary bad:', r.id, sum); }
  });
});
ok(allRecipeOk, '全部配方自动组装通过（单位存在、同科、token 数与槽位一致）');

// 匹配正反例
const h2o = U.recipeById('chem-h2o');
ok(!!h2o && U.match('chem-h2o', { 'chem-O': 1, 'chem-H': 2 }).ok, 'H₂O 标准配方匹配通过');
const miss = U.match('chem-h2o', { 'chem-O': 1, 'chem-H': 1 });
ok(!miss.ok && miss.missing.length === 1 && miss.missing[0].unit === 'chem-H' && miss.missing[0].short === 1, 'H₂O 少 1 个 H 时报告缺 H×1');
const extra = U.match('chem-h2o', { 'chem-O': 1, 'chem-H': 2, 'chem-C': 1 });
ok(!extra.ok && extra.extra.length === 1 && extra.extra[0] === 'chem-C', 'H₂O 多出 C 时报告额外单位');
ok(!U.match('chem-h2o', {}).ok, '空组装台不通过');
ok(!U.match('no-such-recipe', { 'chem-H': 1 }).ok, '未知配方匹配失败');

// 自由组合
const freeBio = U.freeRecipe('bio');
ok(freeBio && freeBio.free === true && freeBio.id === 'bio-free', '生物自由组合虚拟配方存在');
ok(U.freeRecipe('math').free === true && U.allRecipes('math').length === 5, '数学 allRecipes 含 1 个自由配方');
ok(U.match('bio-free', {}).ok === false && U.match('bio-free', { 'bio-amino': 2 }).ok === true, '自由组合：空为未完成，有单位即成立');
ok(U.assemble('bio-free').length === 0, '自由组合不预设 token 顺序');
ok(U.composeSummary('bio-free', { 'bio-amino': 2, 'bio-glucose': 1 }).includes('氨基酸×2'), '自由组合摘要按点击列出单位');
ok(U.match('bio-protein', { 'bio-amino': 4 }).ok && U.match('bio-protein', { 'bio-amino': 3 }).missing[0].short === 1, '蛋白质脱水缩合配方：4 氨基酸通过、3 个差 1 个');

// 生物：最小单位与对比
ok(['bio-amino', 'bio-nucleotide', 'bio-glucose', 'bio-glycerol', 'bio-fattyacid', 'bio-membrane', 'bio-ribosome', 'bio-mitochondrion', 'bio-chloroplast', 'bio-nucleus', 'bio-dna', 'bio-rna'].every(id => !!U.unitById(id)), '生物关键最小单位齐全（单体、细胞器、大分子、细胞结构）');
ok(U.unitById('bio-amino').role.includes('分子单体') && U.unitById('bio-nucleotide').role.includes('分子单体'), '氨基酸与核苷酸角色为分子单体');
const bioCmps = U.comparesOf('bio');
ok(bioCmps.some(c => c.title.includes('真核细胞 vs 原核细胞')) && bioCmps.some(c => c.title.includes('植物细胞 vs 动物细胞')), '生物对比含真核/原核、植物/动物');
ok(bioCmps.some(c => c.title === 'DNA vs RNA') && bioCmps.some(c => c.title === '蛋白质 vs 核酸') && bioCmps.some(c => c.title.includes('单体 vs 聚合物')), '生物对比含 DNA/RNA、蛋白质/核酸、单体/聚合物');
const bioCmpUnitsOk = bioCmps.every(c => c.units.every(id => !!U.unitById(id)));
ok(bioCmpUnitsOk, '生物对比中引用的最小单位全部存在');
const euk = bioCmps[0];
const nucleusRow = euk.rows.find(r => r.dim === '细胞核');
ok(!!nucleusRow && nucleusRow.a.includes('核膜') && nucleusRow.b.includes('拟核'), '真核/原核对比首条抓住核膜与拟核');
const dnaRna = bioCmps.find(c => c.title === 'DNA vs RNA');
ok(dnaRna && dnaRna.rows.some(r => r.a.includes('脱氧核糖') && r.b === '核糖') && dnaRna.rows.some(r => r.a.includes('T') && r.b.includes('U')), 'DNA/RNA 对比含五碳糖与碱基差异');
ok(bioCmps.some(c => c.rows.some(r => r.a === '氨基酸' && r.b === '核苷酸')), '蛋白质/核酸对比含基本单位差异');
const byId = id => bioCmps.find(c => c.id === id);
const resp = byId('bio-cmp-respiration'), photoResp = byId('bio-cmp-photo-resp'), mitosisMeiosis = byId('bio-cmp-mitosis-meiosis');
const plantAnimalMit = byId('bio-cmp-plant-animal-mitosis'), transformPhage = byId('bio-cmp-transform-phage'), dnaTrans = byId('bio-cmp-dna-transcription');
ok(!!resp && resp.rows.some(r => r.dim === '主要场所' && r.a.includes('线粒体') && r.b.includes('细胞质基质')) && resp.rows.some(r => r.a.includes('少量 ATP') && r.b.includes('少量 ATP')), '新增：有氧/无氧呼吸对比抓住场所与第一阶段共同点');
ok(!!photoResp && photoResp.rows.some(r => r.a.includes('类囊体薄膜') && r.b.includes('线粒体')) && photoResp.rows.some(r => r.a.includes('稳定的化学能') && r.b.includes('ATP')), '新增：光合/细胞呼吸对比抓住场所与能量流向');
ok(!!mitosisMeiosis && mitosisMeiosis.rows.some(r => r.a.includes('不联会') && r.b.includes('联会')) && mitosisMeiosis.rows.some(r => r.b.includes('减半')), '新增：有丝/减数分裂对比抓住同源染色体行为与数目减半');
ok(!!plantAnimalMit && plantAnimalMit.rows.some(r => r.a.includes('细胞板') && r.b.includes('缢裂')) && plantAnimalMit.rows.some(r => r.a.includes('中心体') && r.b.includes('中心体')), '新增：植物/动物有丝分裂对比抓住细胞板与缢裂、中心体差异');
ok(!!transformPhage && transformPhage.rows.some(r => r.b.includes('³⁵S') && r.b.includes('³²P')) && transformPhage.rows.some(r => r.a.includes('DNA') && r.b.includes('DNA 是遗传物质')), '新增：转化实验/噬菌体侵染对比抓住同位素标记与 DNA 结论');
ok(!!dnaTrans && dnaTrans.rows.some(r => r.a.includes('脱氧核苷酸') && r.b.includes('核糖核苷酸')) && dnaTrans.rows.some(r => r.a.includes('A—T') && r.b.includes('A—U')), '新增：DNA 复制/转录对比抓住原料与碱基配对差异');
ok(bioCmps.filter(c => c.units.length > 0).length === 11, '生物 11 组对比均关联最小单位');

// 化学：电子为小球，元素半径/价键衔接 ModelKit
const e = U.unitById('chem-electron');
ok(!!e && e.role.includes('亚原子') && e.radius < U.unitById('chem-C').radius, '化学最小单位含电子小球（半径小于碳）');
ok(U.unitById('chem-C').radius === 0.62 && U.unitById('chem-H').radius === 0.32, '化学单位半径与 ModelKit 尺度一致');
ok(U.recipeById('chem-h2o').kitKey === 'h2o' && U.recipeById('chem-c6h6').kitKey === 'c6h6' && U.recipeById('chem-nacl').kitKey === 'nacl', '化学配方带 3D 粒子积木跳转键');
ok(U.match('chem-nacl', { 'chem-Na': 1, 'chem-Cl': 1 }).ok && U.recipeById('chem-nacl').bondLabel.includes('离子键'), 'NaCl 离子键配方成立');
ok(U.match('chem-c6h6', { 'chem-C': 6, 'chem-H': 6 }).ok, '苯配方 6C+6H 成立');
ok(U.recipeById('chem-h2so4').slots.length === 3 && U.match('chem-h2so4', { 'chem-S': 1, 'chem-O': 4, 'chem-H': 2 }).ok, '硫酸配方 H2+S1+O4 成立');

// 物理：装置配方与对比
ok(['phy-power', 'phy-wire', 'phy-switch', 'phy-resistor', 'phy-bulb', 'phy-ammeter', 'phy-voltmeter', 'phy-rheostat', 'phy-incline', 'phy-cart', 'phy-spring', 'phy-weight', 'phy-lens', 'phy-screen', 'phy-magnet', 'phy-coil', 'phy-galvanometer', 'phy-transformer', 'phy-transmission-line', 'phy-ac-generator', 'phy-slip-ring'].every(id => !!U.unitById(id)), '物理电学/力学/光学/电磁感应、变压器输电与交流发电机关键元件齐全');
ok(U.match('phy-series', { 'phy-power': 1, 'phy-switch': 1, 'phy-bulb': 2, 'phy-wire': 4 }).ok, '串联电路配方成立');
ok(U.match('phy-ohm-law', { 'phy-power': 1, 'phy-switch': 1, 'phy-resistor': 1, 'phy-ammeter': 1, 'phy-voltmeter': 1, 'phy-rheostat': 1, 'phy-wire': 5 }).ok, '伏安法测电阻装置配方成立');
ok(U.recipeById('phy-series').linkTab === 'circuit' && U.recipeById('phy-incline').linkTab === 'incline' && U.recipeById('phy-spring').linkTab === 'spring', '物理配方带物理演示标签跳转');
ok(U.recipeById('phy-lens').linkTab === 'lens' && U.recipeById('phy-lens').formula.includes('u>2f'), '凸透镜成像配方跳转物理演示 #lens 并写明成像规律');
ok(U.recipeById('phy-induction').linkTab === 'em' && U.recipeById('phy-induction').formula.includes('N·|ΔΦ/Δt|') && U.match('phy-induction', { 'phy-magnet': 1, 'phy-coil': 1, 'phy-galvanometer': 1, 'phy-wire': 2 }).ok, '电磁感应配方跳转物理演示 #em，磁铁+螺线管+灵敏电流计+导线组装成立');
ok(U.recipeById('phy-lenz').linkTab === 'lenz' && U.recipeById('phy-lenz').formula.includes('N·|ΔΦ/Δt|') && U.match('phy-lenz', { 'phy-magnet': 1, 'phy-coil': 1, 'phy-galvanometer': 1, 'phy-switch': 1, 'phy-wire': 3 }).ok, '楞次定律配方跳转物理演示 #lenz，磁铁+螺线管+灵敏电流计+开关+导线组装成立');
ok(U.recipeById('phy-ac').linkTab === 'ac' && U.recipeById('phy-ac').formula.includes('Em = NBSω') && U.match('phy-ac', { 'phy-ac-generator': 1, 'phy-slip-ring': 1, 'phy-bulb': 1, 'phy-wire': 2 }).ok, '交变电流配方跳转物理演示 #ac，交流发电机+滑环与电刷+小灯泡+导线组装成立');
ok(U.recipeById('phy-transmission').linkTab === 'transformer' && U.recipeById('phy-transmission').formula.includes('P损=I²R线') && U.match('phy-transmission', { 'phy-power': 1, 'phy-transformer': 1, 'phy-transmission-line': 1, 'phy-bulb': 1 }).ok, '变压器与远距离输电配方跳转物理演示 #transformer，电源+变压器+输电线+用户负载组装成立');
ok(U.recipeById('phy-osc').linkTab === 'osc' && U.recipeById('phy-osc').formula.includes('T = 2π√(LC)') && U.match('phy-osc', { 'phy-capacitor': 1, 'phy-inductor': 1, 'phy-switch': 1, 'phy-wire': 2 }).ok, '电磁振荡配方跳转物理演示 #osc，电容器+电感线圈+开关+导线组装成立');
ok(U.recipeById('phy-comm').linkTab === 'comm' && U.recipeById('phy-comm').formula.includes('λ = c/f_c') && U.match('phy-comm', { 'phy-microphone': 1, 'phy-modulator': 1, 'phy-antenna': 2, 'phy-tuner': 1, 'phy-speaker': 1 }).ok, '无线电波的发射与接收配方跳转物理演示 #comm，话筒+调制器+2 天线+调谐回路+扬声器组装成立');
ok(U.unitById('phy-conductor').name === '通电导体棒' && U.recipeById('phy-ampere').linkTab === 'ampere' && U.recipeById('phy-ampere').formula.includes('F = BIL sinθ') && U.match('phy-ampere', { 'phy-power': 1, 'phy-switch': 1, 'phy-rheostat': 1, 'phy-ammeter': 1, 'phy-conductor': 1, 'phy-magnet': 1 }).ok, '安培力配方跳转物理演示 #ampere，电源+开关+滑动变阻器+电流表+通电导体棒+匀强磁场组装成立');
ok(U.unitById('phy-accelerator-plate').name === '加速电极板' && U.unitById('phy-detector').name === '探测板' && U.recipeById('phy-mass').linkTab === 'mass' && U.recipeById('phy-mass').formula.includes('x = 2r') && U.match('phy-mass', { 'phy-ion-source': 1, 'phy-accelerator-plate': 1, 'phy-detector': 1, 'phy-magnet': 1 }).ok, '质谱仪配方跳转物理演示 #mass，离子源+加速电极板+探测板+匀强磁场组装成立');
ok(U.comparesOf('phy').some(c => c.title.includes('串联 vs 并联')) && U.comparesOf('phy').some(c => c.title.includes('电流表 vs 电压表')), '物理对比含串并联、电表接法');

// 数学：函数家族与单位圆
ok(U.unitsOf('math').some(u => u.id === 'math-linear') && U.unitsOf('math').some(u => u.id === 'math-circle'), '数学单位含一次函数与单位圆');
ok(U.recipeById('math-exp-log').rule.includes('反函数') && U.recipeById('math-exp-log').linkTab === 'family', '指数↔对数配方写明反函数并跳转函数家族');
ok(U.recipeById('math-trig-circle').formula.includes('sin') && U.match('math-trig-circle', { 'math-circle': 1, 'math-trigonometric': 1 }).ok, '单位圆→三角函数配方成立');
ok(U.comparesOf('math').some(c => c.title.includes('幂函数 vs 指数函数')), '数学对比含幂函数 vs 指数函数');
ok(U.comparesOf('math').some(c => c.rows.some(r => r.a === 'R' && r.b === '(0,+∞)')), '指数/对数对比含定义域互换');

// 对比卡演示深链：全部指向真实存在的页签 / 实验 ID / 模型模板 / 对比主题
const rawHtml = {
  bio: fs.readFileSync(path.join(lab, '生物演示.html'), 'utf8'),
  chem: fs.readFileSync(path.join(lab, '化学演示.html'), 'utf8'),
  phy: fs.readFileSync(path.join(lab, '物理演示.html'), 'utf8')
};
const tabSets = {};
Object.keys(rawHtml).forEach(k => {
  tabSets[k] = new Set(Array.from(rawHtml[k].matchAll(/data-(?:bio|chem|phy)="([^"]+)"/g)).map(m => m[1]));
});
const examIds = {
  bio: new Set(Array.from(fs.readFileSync(path.join(lab, 'bio-exam.js'), 'utf8').matchAll(/id:'([a-z0-9]+)',\s*code:/g)).map(m => m[1])),
  chem: new Set(Array.from(fs.readFileSync(path.join(lab, 'chem-exam.js'), 'utf8').matchAll(/id:'([a-z0-9]+)',\s*code:/g)).map(m => m[1])),
  phy: new Set(Array.from(fs.readFileSync(path.join(lab, 'phy-exam.js'), 'utf8').matchAll(/id:'([a-z0-9]+)',\s*code:/g)).map(m => m[1]))
};
const compareTopics = new Set(Array.from(fs.readFileSync(path.join(lab, 'model-compare-data.js'), 'utf8').matchAll(/^    ([a-z0-9-]+):\{/gm)).map(m => m[1]));
const MK = require(path.join(lab, 'model-kit.js'));
const linkErrors = [], linkHrefs = [];
let linkDupInCompare = false;
U.SUBJECT_ORDER.forEach(s => {
  U.comparesOf(s).forEach(c => {
    if (!Array.isArray(c.links) || !c.links.length) { linkErrors.push(c.id + ': 缺 links'); return; }
    if (new Set(c.links.map(l => l.href)).size !== c.links.length) linkDupInCompare = true;
    c.links.forEach(l => {
      if (!nonEmpty(l.label) || !nonEmpty(l.href)) { linkErrors.push(c.id + ': 空 label/href'); return; }
      const parts = l.href.split('#');
      const page = parts[0], hash = parts[1] || '';
      const at = hash.split('@');
      const base = at[0], sub = at[1] || '';
      if (page === '生物演示.html') {
        if (!tabSets.bio.has(base)) linkErrors.push(c.id + ': 生物页签不存在 ' + base);
        if (sub && !examIds.bio.has(sub)) linkErrors.push(c.id + ': 生物实验 ID 不存在 ' + sub);
      } else if (page === '化学演示.html') {
        if (!tabSets.chem.has(base)) linkErrors.push(c.id + ': 化学页签不存在 ' + base);
        if (sub && !examIds.chem.has(sub)) linkErrors.push(c.id + ': 化学实验 ID 不存在 ' + sub);
      } else if (page === '物理演示.html') {
        if (!tabSets.phy.has(base)) linkErrors.push(c.id + ': 物理页签不存在 ' + base);
        if (sub && !examIds.phy.has(sub)) linkErrors.push(c.id + ': 物理实验 ID 不存在 ' + sub);
      } else if (page === '模型演示.html') {
        if (hash.indexOf('kit-') === 0) { if (!MK.TEMPLATES[hash.slice(4)]) linkErrors.push(c.id + ': 模型模板不存在 ' + hash); }
        else if (hash.indexOf('compare-') === 0) { if (!compareTopics.has(hash.slice(8))) linkErrors.push(c.id + ': 模型对比主题不存在 ' + hash); }
        else if (['kit', 'compare', 'build', 'periodic', 'reaction'].indexOf(hash) < 0) linkErrors.push(c.id + ': 模型锚点不存在 ' + hash);
      } else if (page === '数学演示.html') {
        if (hash !== 'family') linkErrors.push(c.id + ': 数学锚点不存在 ' + hash);
      } else {
        linkErrors.push(c.id + ': 未登记的演示页 ' + page);
      }
      linkHrefs.push(l.href);
    });
  });
});
if (linkErrors.length) console.error('  link errors:', linkErrors.join(' | '));
ok(linkErrors.length === 0, '对比演示深链全部指向真实页面与锚点（页签/实验 ID/模型模板/对比主题）');
ok(!linkDupInCompare, '同一对比内演示深链不重复');
ok(U.SUBJECT_ORDER.every(s => U.comparesOf(s).every(c => c.links.length >= 1)), '四科全部 21 组对比均配演示深链');
ok(linkHrefs.length === 43, '对比演示深链共 43 条（生物 24 / 化学 9 / 物理 7 / 数学 3）');
const respLinks = U.compareById('bio-cmp-respiration').links.map(l => l.href);
ok(respLinks.indexOf('模型演示.html#compare-respiration') >= 0 && respLinks.indexOf('生物演示.html#respiration') >= 0, '呼吸对比可直达模型对比与酵母菌呼吸实验');
const crystalLinks = U.compareById('chem-cmp-crystal').links.map(l => l.href);
ok(crystalLinks.indexOf('模型演示.html#kit-nacl') >= 0 && crystalLinks.indexOf('化学演示.html#electrochem') >= 0, '晶体对比可直达 NaCl 晶胞模型与原电池/电解池');
const seriesLinks = U.compareById('phy-cmp-series-parallel').links.map(l => l.href);
ok(seriesLinks.indexOf('物理演示.html#circuit') >= 0 && seriesLinks.every(h => h.indexOf('#phy-circuit') < 0), '串并联对比使用物理页真实锚点 #circuit（不再生成失效 #phy-circuit）');
const imageLinks = U.compareById('phy-cmp-image').links.map(l => l.href);
ok(imageLinks.indexOf('物理演示.html#lens') >= 0 && imageLinks.indexOf('物理演示.html#wl-b7') >= 0, '实像 vs 虚像对比可直达凸透镜成像交互实验');

// 视图与页面接线
const view = fs.readFileSync(path.join(lab, 'lab-units-view.js'), 'utf8');
const embed = fs.readFileSync(path.join(lab, 'lab-units-embed.js'), 'utf8');
const css = fs.readFileSync(path.join(lab, 'lab-units.css'), 'utf8');
const modelHtml = fs.readFileSync(path.join(lab, '模型演示.html'), 'utf8');
const bioHtml = fs.readFileSync(path.join(lab, '生物演示.html'), 'utf8');
const chemHtml = fs.readFileSync(path.join(lab, '化学演示.html'), 'utf8');
const phyHtml = fs.readFileSync(path.join(lab, '物理演示.html'), 'utf8');
const bioTabs = fs.readFileSync(path.join(lab, 'bio-tabs.js'), 'utf8');
ok(view.includes('LabUnitsView') && view.includes('mountLocked') && view.includes('wb-lab-units-v1:'), '视图导出 LabUnitsView、支持锁定学科与本地记忆');
ok(view.includes('lu-bio-cards') && view.includes('生物对比 · 高度互鉴') && css.includes('.lu-bio-cards'), '生物对比使用独立卡片布局');
ok(view.includes("VERSION = '1.15.0'") && view.includes("recipe.linkTab==='transformer'") && view.includes("recipe.linkTab==='em'") && view.includes("recipe.linkTab==='lenz'") && view.includes("recipe.linkTab==='ac'") && view.includes("recipe.linkTab==='osc'") && view.includes("recipe.linkTab==='comm'") && view.includes("recipe.linkTab==='ampere'") && view.includes("recipe.linkTab==='mass'") && view.includes("recipe.linkTab==='cyclo'") && view.includes("recipe.linkTab==='sensor'") && view.includes("recipe.linkTab==='resonance'") && view.includes('data-lu-action="quiz"') && view.includes('lu-quiz-on') && css.includes('.lu-quiz-on .lu-b-side'), '对比卡支持遮住答案自测（右列与结论模糊，一键显示），电磁感应、楞次定律、交变电流、变压器、电磁振荡、安培力、质谱仪、回旋加速器、传感器与谐振配方归电学工位');
ok(view.includes('lu-cmp-links') && view.includes('去演示验证') && css.includes('.lu-cmp-links a'), '对比卡渲染演示深链区并带独立样式（自测时不模糊）');
ok(view.includes('物理演示.html#') && view.indexOf("'phy-circuit'") < 0, '物理配方外链改用真实页签锚点');
const phyScript = fs.readFileSync(path.join(lab, 'phy-basics.js'), 'utf8');
ok(phyScript.includes('normalizePhyHash') && phyScript.includes("'phy-circuit':'circuit'") && phyScript.includes("'wl-incline':'incline'"), '物理页兼容旧锚点 #phy-circuit / #wl-incline / #wl-spring（归一化到真实页签）');
ok(view.includes('LabDataBridge.record3D') && view.includes("act==='record3d'") && view.includes('与全真实验室数据互通'), '视图接入全真数据互通桥（一键记入全真记录）');
ok(['模型演示.html', '生物演示.html', '化学演示.html', '物理演示.html'].every(f => {
  const h = fs.readFileSync(path.join(lab, f), 'utf8');
  return h.indexOf('lab-data-bridge.js') >= 0 && h.indexOf('lab-data-bridge.js') < h.indexOf('lab-units-view.js');
}), '四科演示页均在单位视图前加载数据互通桥');
ok(embed.includes("subject='chem'") && embed.includes("subject='phy'") && embed.includes("'-units-host'"), '嵌入脚本覆盖化学与物理页');
ok(modelHtml.includes('lab-units.css') && modelHtml.includes('id="modelTabUnits"') && modelHtml.includes('id="modelUnits"') && modelHtml.includes('lab-units-view.js'), '模型页已接入「单位组装」标签、面板与脚本');
ok(bioHtml.includes('lab-units.css') && bioHtml.includes('data-bio="units"') && bioHtml.includes('id="bio-units-host"') && bioHtml.includes('lab-units-view.js'), '生物页已接入「单位组装与对比」标签、面板与脚本');
ok(bioTabs.includes("['units','BioUnits']"), 'bio-tabs.js TABS 已登记 units/BioUnits');
ok(chemHtml.includes('lab-units-embed.js') && chemHtml.includes('lab-units.css'), '化学页已接入内嵌脚本与样式');
ok(phyHtml.includes('lab-units-embed.js') && phyHtml.includes('lab-units.css'), '物理页已接入内嵌脚本与样式');
ok(modelHtml.indexOf('model-kit.js') < modelHtml.indexOf('lab-units.js') && modelHtml.indexOf('lab-units.js') < modelHtml.indexOf('lab-units-view.js'), '模型页脚本顺序：粒子积木 → 单位数据 → 视图');
ok(bioHtml.indexOf('bio-tabs.js') < bioHtml.indexOf('lab-units-view.js'), '生物页脚本顺序：控制器在前、单位视图在后');
ok(fs.existsSync(path.join(lab, 'lab-units.css')) && css.includes('.lu-workspace') && css.includes('.lu-cmp-table'), '单位样式表包含组装台与对比表样式');

console.log('\ncheck-lab-units: pass ' + pass + ' / fail ' + fail);
process.exit(fail ? 1 : 0);
