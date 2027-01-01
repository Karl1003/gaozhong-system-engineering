import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '../../../../../应用');
const file = path.join(app, 'zones', 'lab', 'experiments-data.js');

const channels = {
  demo: { dimension: '2D/2.5D', name: '演示实验室', desc: '二维/2.5D 演示实验：强调现象演示、参数联动与教学讲解' },
  bench3d: { dimension: '3D', name: '全真实验室', desc: '三维实体台面：强调真实器材建模、直接操作、真实读数与现象过渡' }
};

const relations = {
  exact: '目录卡与本台面实现同一核心实验',
  variant: '同一实验的不同变式或条件方向',
  partial: '全真台面覆盖目录卡的一部分',
  related: '相关或前置实验，不互相替代'
};

const links = {
  'HX-LAB-11': { recipeIds: ['chem-bench-titration'], relation: 'variant', note: '目录卡为 HCl 滴定 NaOH（酚酞红→无色）；全真 3D 台面为 0.1000 mol/L NaOH 滴定盐酸（无色→浅粉红）；两种终点方向待目录侧确认是否并存为变式' },
  'HX-LAB-12': { recipeIds: ['chem-bench-hydrolysis'], relation: 'exact', note: '目录卡四组内容（沸水制 Fe(OH)₃ 胶体、Fe₂(SO₄)₃ 加酸抑制水解、pH 试纸测 Na₂CO₃ 与 FeCl₃、热纯碱去油污）全部由本台面覆盖' },
  'HX-LAB-14': { recipeIds: ['chem-fuel-cell'], relation: 'exact', note: '目录卡全部由 chem-fuel-cell 覆盖：U 形管注入 1 mol·L⁻¹ Na₂SO₄ 溶液并滴加 1～2 滴酚酞；插入两根石墨棒（黑夹接电源负极、红夹接电源正极）；闭合 K₁ 接通直流电源（台面为 6 V，位于目录卡 3～6 V 范围）电解水，两极均产生气泡，连接电源负极的阴极附近溶液逐渐变红；打开 K₁ 断开电源，将两极经开关 K₂ 与灵敏电流计连成闭合回路，闭合 K₂ 后电流计指针明显偏转（放电时两极气泡逐渐减少）；结束断开开关、取出电极、整理台面并记入记录本。' },
  'HX-LAB-9': { recipeIds: ['chem-ethanol-acetic'], relation: 'exact', note: '目录卡全部由 chem-ethanol-acetic 覆盖：①扇闻观察乙醇后点燃燃烧皿中的少量乙醇，用干冷烧杯罩火焰检验水雾（H₂O），再滴入澄清石灰水变浑浊（CO₂），最后用玻璃片盖灭；②螺旋铜丝在酒精灯外焰灼烧至变黑，立即插入②号乙醇试管由黑变红并有刺激性气味，反复 2 次后夹出（铜丝作催化剂）；③向①号乙酸溶液滴紫色石蕊变红，再加饱和 Na₂CO₃ 溶液产生大量气泡，说明乙酸酸性强于碳酸；④铁架台上的酯化反应管依次加入乙醇→碎瓷片→缓慢沿壁加入浓硫酸并冷却→冰醋酸；⑤安装带橡胶塞的弯曲玻璃导管，导管口置于饱和 Na₂CO₃ 液面上方（浸入液面下会警告倒吸）；⑥点燃酒精灯移到反应管下方加热，液体沸腾、导管内有蒸气，接收管液面出现有果香味的油状乙酸乙酯层；⑦熄灭酒精灯、整理台面并记入记录本。说明：为完成燃烧产物检验和酯化反应，台面另备干冷烧杯、澄清石灰水与冰醋酸，目录卡器材/药品清单未逐项列出，特此标注（待目录侧复核）。' },
  'HX-LAB-13': { recipeIds: ['chem-bench-plating'], relation: 'exact', note: '' },
  'HX-LAB-15': { recipeIds: ['chem-bench-electrolysis'], relation: 'exact', note: '' },
  'HX-LAB-17': { recipeIds: ['chem-bench-complex'], relation: 'exact', note: '目录卡第4步“改变试剂用量比较颜色与稳定性”由继续滴加浓氨水至过量（深蓝色保持）与加乙醇析出深蓝色晶体覆盖' },
  'HX-LAB-18': { recipeIds: ['chem-hood-ester', 'chem-hood-ester-hydrolysis'], relation: 'variant', note: '制备由 chem-hood-ester 覆盖（圆底烧瓶+导管，加料顺序乙醇→碎瓷片→浓硫酸→乙酸；与目录卡试管装置/顺序及扇闻法、旧器材名等差异见 HY-007，待整改）；水解由 chem-hood-ester-hydrolysis 覆盖：T1 0.5 mL 酯层+5.5 mL 含酚酞 1.0 mol/L NaOH 呈粉红，80℃ 水浴 6.0 min（模拟 7.2 s）油层逐渐消失、粉红色不褪（碱过量）；T2 加 5.5 mL 蒸馏水留架作“不加碱、不加热”对照，油层仍在。水解配方以 0.5 mL 酯层为虚拟起点、不跨配方传递制备产物，装置统一为试管+水浴锅，整体记 variant，待目录侧确认。' },
  'HX-LAB-16': { recipeIds: ['chem-bench-precip'], relation: 'exact', note: '目录卡由 chem-bench-precip 覆盖：T1 1.0 mL 0.1 mol/L AgNO3 滴加 NaCl 24 滴（1.2 mL）生成白色 AgCl 沉淀，静置 3.0 s 后取 0.5 mL 上层清液入 T4 滴 1 滴 NaCl 检验（无浑浊判完全；另设只滴 10 滴的半量路径出现白色浑浊判不完全，可补加 NaCl 重新检验）；T1 依次滴加 NaBr（白→淡黄 AgBr）、KI（淡黄→黄 AgI）、Na2S（黄→黑 Ag2S），沉淀颜色在 2.0–2.4 s 内渐变、振荡浑浊；T2、T3 制 AgCl 平行样并静置，T2 滴稀硝酸白色沉淀不溶解且无气泡，T3 滴氨水白色沉淀溶解得无色 [Ag(NH3)2]+ 溶液；显示 Ksp 顺序 AgCl>AgBr>AgI>Ag2S，含银/硫废液分类收集。差异说明：目录卡器材列离心机（可选）未建模，以静置 3.0 s 沉降替代；胶头滴管由滴瓶自带滴管承担，清液取样用空滴瓶（置于表面皿）；稀硝酸按 1.0 mol/L、氨水按 2.0 mol/L 建模，以试剂标签为准。目录卡 labNote 顺序（NaCl、氨水、NaBr、KI、Na2S）与步骤不一致，台面按步骤与覆盖关系执行（T1 依次 NaCl→NaBr→KI→Na2S，氨水用于 T3 平行样），待目录侧复核。' },
  'HX-LAB-6': { recipeIds: ['chem-bench-electro'], relation: 'partial', note: '3D 台面为 Cu–Zn 原电池；目录卡还含石墨电极与电极组合对比' },
  'HX-LAB-10': { recipeIds: ['chem-bench-equilibrium'], relation: 'partial', note: '3D 台面为 Fe³⁺–SCN⁻ 浓度影响（已按 HY-008 修正稀释方向：加水稀释各离子浓度均减小，Q>K，平衡向逆反应方向移动、红色变浅）；目录卡还含 K₂Cr₂O₇、CuCl₂ 温度、NO₂/N₂O₄ 温度三组' },
  'HX-LAB-7': { recipeIds: ['chem-bench-rate', 'chem-rate-catalyst'], relation: 'exact', note: '3D 台面拆成两个连续配方：chem-bench-rate 覆盖浓度对照（0.10 与 0.05 mol/L，加酸后终浓度与“1 mL 0.10 mol/L 补 1 mL 水”相当）与温度对照（25℃ 与 60℃ 水浴）；chem-rate-catalyst 覆盖 H₂O₂ 在无催化剂、FeCl₃、MnO₂ 条件下的气泡快慢与泡沫对比，并用空白对照控制变量' },
  'HX-LAB-4': { recipeIds: ['chem-bench-salt'], relation: 'related', note: '目录卡为化学沉淀法去除杂质离子（BaCl₂/NaOH/Na₂CO₃）；3D 台面为溶解—过滤—蒸发的粗盐提纯，属前置物理除杂，不互相替代' },
  'HX-LAB-2.10': { recipeIds: ['chem-instrument-volflask'], relation: 'exact', note: '' },
  'HX-LAB-20': { recipeIds: ['chem-sugar'], relation: 'exact', note: '目录卡四步全部由 chem-sugar 覆盖：表面皿淀粉遇碘变蓝；①⑤稀硫酸 80℃ 水浴水解；①冷却后碘水不变蓝、NaOH 中和后加新制 Cu(OH)₂ 共热生成砖红色沉淀；②葡萄糖银镜反应与③葡萄糖+Cu(OH)₂ 砖红色沉淀；④蔗糖+Cu(OH)₂ 无砖红色对照、⑤蔗糖水解液中和后银镜反应。目录卡现象栏“蔗糖水解后也能发生银镜反应”由⑤号覆盖' },
  'HX-LAB-19': { recipeIds: ['chem-functional-groups'], relation: 'exact', note: '目录卡四步全部由 chem-functional-groups 覆盖：①号苯酚+溴水白色沉淀（2,4,6-三溴苯酚）、②号苯酚+FeCl₃ 显紫色；③号乙醛+银氨溶液 65℃ 水浴银镜、④号乙醛+新制 Cu(OH)₂ 80℃ 水浴砖红色 Cu₂O 沉淀；⑤号乙酸使石蕊变红并加饱和 Na₂CO₃ 放出 CO₂ 气泡；⑥号乙醇加金属钠反应放出 H₂（钠块溶解、溶液保持澄清），验证乙醇呈中性、羟基氢较活泼' },
  'HX-LAB-2.6': { recipeIds: ['chem-flame-test'], relation: 'exact', note: '目录卡全部由 chem-flame-test 覆盖：点燃焰色灯；铂丝蘸稀盐酸在外焰灼烧至无色；依次用铂丝蘸取 Na₂CO₃、K₂CO₃、CaCl₂、SrCl₂、BaCl₂、CuSO₄ 六种试样灼烧，观察 Na 黄色、K 紫色（必须把蓝色钴玻璃竖立在灯前透过钴玻璃观察）、Ca 砖红色、Sr 洋红色、Ba 黄绿色、Cu 绿色火焰；每次换样前都须重新蘸稀盐酸洗净并灼烧至无色；未加蓝色钴玻璃时 K 焰按真实情况显示为钠黄光掩盖的黄色并提示；结束熄灭焰色灯、整理台面并记入记录本。' },
  'HX-LAB-2': { recipeIds: ['chem-bench-iron', 'chem-iron-conversion'], relation: 'exact', note: '两个 3D 配方合起来覆盖目录卡：chem-bench-iron 覆盖 Fe³⁺/Fe²⁺ 检验（KSCN、NaOH、氯水）与 Fe(OH)₂ 氧化；chem-iron-conversion 覆盖第 1—5 步五组转化（铁丝/CuSO₄、铜片/FeCl₃、FeCl₃/KI–淀粉、锌粒/FeCl₂、酸性 KMnO₄/FeSO₄ 及 KSCN 检验）。差异登记：目录卡第 5 步写“滴 KSCN 不变红”，但 Fe²⁺ 被 MnO₄⁻ 氧化必生成 Fe³⁺，KSCN 实际变血红色；3D 按真实化学显示，目录卡原文未改，待目录侧复核。' },
  'WL-04': { recipeIds: ['phy-mech-spring'], relation: 'exact', note: '' },
  'WL-19': { recipeIds: ['phy-optics-double'], relation: 'exact', note: '' },
  'WL-13': { recipeIds: ['phy-elec'], relation: 'partial', note: '3D 台面为伏安法测电阻；目录卡还要求螺旋测微器测直径、测有效长度并计算电阻率' },
  'WL-02': { recipeIds: ['phy-mech'], relation: 'related', note: '3D 台面为气垫导轨测速度和加速度；目录卡为打点计时器—小车装置，属同类实验的不同器材方案' },
  'SW-08': { recipeIds: ['bio-micro-plasmolysis'], relation: 'exact', note: '' },
  'SW-09': { recipeIds: ['bio-prep-catalase'], relation: 'exact', note: '' },
  'SW-11': { recipeIds: ['bio-prep-pigment'], relation: 'exact', note: '' },
  'SW-36': { recipeIds: ['bio-prep-pcr', 'bio-prep-gel'], relation: 'partial', note: '3D 台面拆成 PCR 基因扩增与琼脂糖凝胶电泳两个连续配方，合起来对应目录卡的扩增与鉴定' },
  'SW-01': { recipeIds: ['bio-prep-slide', 'bio-micro'], relation: 'related', note: '3D 台面为洋葱表皮临时装片制作与显微镜观察；目录卡为使用高倍显微镜观察几种细胞' },
  'SW-32': { recipeIds: ['bio-culture'], relation: 'related', note: '3D 台面为口腔拭子接种的微生物培养；目录卡为酵母菌的纯培养，操作技术相关但菌种不同' }
};

const extensions = [
  { recipeId: 'chem-bench-mix', title: '试剂混合与反应观察', kind: 'generic', note: '通用试剂混合演示，无独立目录卡' },
  { recipeId: 'chem-hood-mix', title: '通风柜内试剂混合', kind: 'generic', note: '通风柜通用混合演示，无独立目录卡' },
  { recipeId: 'chem-bench-waterbath', title: '温度对唾液淀粉酶活性的影响（水浴）', kind: 'extension', relatedCatalogIds: ['SW-38'], note: '跨科拓展酶活性实验，目录相关卡在生物 SW-38' },
  { recipeId: 'chem-instrument-ph', title: '用 pH 计测定溶液的 pH', kind: 'instrument', note: '基础仪器操作，服务于多张化学与生物目录卡，无独立目录卡' },
  { recipeId: 'chem-instrument-balance', title: '电子天平称量（称量纸去皮法）', kind: 'instrument', note: '基础仪器操作，服务于 HX-LAB-2.10 等多张目录卡，无独立目录卡' },
  { recipeId: 'phy-optics-malus', title: '马吕斯定律（光的偏振）', kind: 'extension', note: '高中实验目录 103 卡暂无对应卡，属选择性拓展' },
  { recipeId: 'phy-optics-michelson', title: '迈克尔逊干涉仪', kind: 'extension', note: '高中实验目录 103 卡暂无对应卡，属选择性拓展' },
  { recipeId: 'phy-thermal', title: '量热器混合法测温度（热平衡）', kind: 'extension', note: '高中实验目录 103 卡暂无对应卡，属选择性拓展' },
  { recipeId: 'phy-modern', title: '光电效应测截止电压', kind: 'extension', note: '高中实验目录 103 卡暂无对应卡，属选择性拓展' },
  { recipeId: 'bio-wash-autoclave', title: '高压蒸汽灭菌（培养物处理）', kind: 'support', relatedCatalogIds: ['SW-32', 'SW-33', 'SW-36'], note: '高压蒸汽灭菌支撑操作，无独立目录卡' }
];

const block = `\n(function (C) {\n  if (!C || !Array.isArray(C.labs)) return;\n  var links = ${JSON.stringify(links)};\n  C.updated = '2027-01-01';\n  C.channels = ${JSON.stringify(channels)};\n  C.bench3d = {\n    schema: 'workbench/lab-bench3d/v1',\n    updated: '2027-01-01',\n    owner: 'P-316',\n    note: '同一张目录卡对应演示（2D/2.5D）与全真（3D）两种呈现；演示侧读 visual，全真侧读 bench3d。只读引用，双向修改只走本账。',\n    relations: ${JSON.stringify(relations)},\n    mappedCards: 0,\n    mappedRecipes: 0,\n    extensions: ${JSON.stringify(extensions)}\n  };\n  var seen = {};\n  C.labs.forEach(function (x) {\n    if (links[x.id]) {\n      x.bench3d = links[x.id];\n      C.bench3d.mappedCards += 1;\n      (links[x.id].recipeIds || []).forEach(function (id) { seen[id] = true; });\n    }\n  });\n  C.bench3d.mappedRecipes = Object.keys(seen).length;\n})(window.LAB_CATALOG);\n`;

let text = fs.readFileSync(file, 'utf8');
const extAt = text.indexOf('window.LAB_EXTERNAL=');
let at = extAt >= 0 ? text.indexOf('(function (C) {', extAt) : -1;
if (at < 0) at = text.indexOf('(function (C) {');
if (at >= 0) text = text.slice(0, at).replace(/\s*$/, '\n');
text = text.replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, text, 'utf8');
console.log(JSON.stringify({ file, appended: true, links: Object.keys(links).length, extensions: extensions.length }));
