import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '../../../../../应用');
const file = path.join(app, 'zones', 'lab', 'experiments-data.js');
const recipesDir = path.join(app, 'zones', 'lab', 'bench', 'recipes');

const recipeDefs = {};
const noop = function () {};
const recipeK = new Proxy({
  add: function (def) { if (def && def.id) recipeDefs[def.id] = def; }
}, { get: function (target, prop) { return prop in target ? target[prop] : noop; } });
const recipeSandbox = { window: { LabBenchRecipes: recipeK }, console: { log: noop, warn: noop, error: noop } };
for (const f of fs.readdirSync(recipesDir).filter(function (x) { return x.endsWith('.js') && x !== 'recipe-kit.js'; }).sort()) {
  vm.runInNewContext(fs.readFileSync(path.join(recipesDir, f), 'utf8'), recipeSandbox, { filename: f });
}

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
  'HX-LAB-15': { recipeIds: ['chem-bench-electrolysis'], relation: 'exact', note: '目录卡四步全部由 chem-bench-electrolysis 覆盖：倒入约 50 mL 0.5 mol/L CuCl₂ 溶液，插入红夹阳极与黑夹阴极两根石墨电极并串联电流表；接通 6 V 直流电源，串联电流表示数 0.32 A，阴极析出红色铜、阳极产生气泡、溶液蓝色逐渐变浅；通电状态下用湿润淀粉碘化钾试纸放在阳极上方（不接触溶液）检验，试纸变蓝证明产生 Cl₂；断开电源后电流表回零 0.00 A，阳极气泡停止，阴极红色铜层保留可观察；试纸伸入烧杯或断电后检验均被拦截，通电时禁止插取电极。safety 由 chem-bench-electrolysis 回填（重金属废液、Cl₂ 通风与 NaOH 吸收、先断电再改装、试纸不接触溶液）。' },
  'HX-LAB-17': { recipeIds: ['chem-bench-complex'], relation: 'exact', note: '目录卡第4步“改变试剂用量比较颜色与稳定性”由继续滴加浓氨水至过量（深蓝色保持）与加乙醇析出深蓝色晶体覆盖' },
  'HX-LAB-18': { recipeIds: ['chem-hood-ester', 'chem-hood-ester-hydrolysis'], relation: 'variant', note: '制备由 chem-hood-ester 覆盖（圆底烧瓶+导管，加料顺序乙醇→碎瓷片→浓硫酸→乙酸；与目录卡试管装置/顺序及扇闻法、旧器材名等差异见 HY-007，待整改）；水解由 chem-hood-ester-hydrolysis 覆盖：T1 0.5 mL 酯层+5.5 mL 含酚酞 1.0 mol/L NaOH 呈粉红，80℃ 水浴 6.0 min（模拟 7.2 s）油层逐渐消失、粉红色不褪（碱过量）；T2 加 5.5 mL 蒸馏水留架作“不加碱、不加热”对照，油层仍在。水解配方以 0.5 mL 酯层为虚拟起点、不跨配方传递制备产物，装置统一为试管+水浴锅，整体记 variant，待目录侧确认。' },
  'HX-LAB-16': { recipeIds: ['chem-bench-precip'], relation: 'exact', note: '目录卡由 chem-bench-precip 覆盖：T1 1.0 mL 0.1 mol/L AgNO3 滴加 NaCl 24 滴（1.2 mL）生成白色 AgCl 沉淀，静置 3.0 s 后取 0.5 mL 上层清液入 T4 滴 1 滴 NaCl 检验（无浑浊判完全；另设只滴 10 滴的半量路径出现白色浑浊判不完全，可补加 NaCl 重新检验）；T1 依次滴加 NaBr（白→淡黄 AgBr）、KI（淡黄→黄 AgI）、Na2S（黄→黑 Ag2S），沉淀颜色在 2.0–2.4 s 内渐变、振荡浑浊；T2、T3 制 AgCl 平行样并静置，T2 滴稀硝酸白色沉淀不溶解且无气泡，T3 滴氨水白色沉淀溶解得无色 [Ag(NH3)2]+ 溶液；显示 Ksp 顺序 AgCl>AgBr>AgI>Ag2S，含银/硫废液分类收集。差异说明：目录卡器材列离心机（可选）未建模，以静置 3.0 s 沉降替代；胶头滴管由滴瓶自带滴管承担，清液取样用空滴瓶（置于表面皿）；稀硝酸按 1.0 mol/L、氨水按 2.0 mol/L 建模，以试剂标签为准。目录卡 labNote 顺序（NaCl、氨水、NaBr、KI、Na2S）与步骤不一致，台面按步骤与覆盖关系执行（T1 依次 NaCl→NaBr→KI→Na2S，氨水用于 T3 平行样），待目录侧复核。' },
  'HX-LAB-6': { recipeIds: ['chem-bench-electro', 'chem-bench-electro-pairs'], relation: 'exact', note: 'Cu–Zn 原电池由 chem-bench-electro 覆盖；chem-bench-electro-pairs 补石墨棒（electrodeStrip 新增 kind=graphite 圆柱电极）、Zn–石墨、Cu–石墨、Fe–Cu 四组连续对照（同杯 1.0 mol/L 稀硫酸、依次记录 4 组矩阵；指针偏转 36°/32°/20°，Cu–C 为负结果 0° 不偏转、无气泡），并用结果卡写出电子流向（Zn→Cu、Zn→石墨、Fe→Cu）与构成原电池的条件；Fe 为卡面外拓展组。差异：卡面器材列导线，未单独建导线模型，导线由电极/电流计自带引线表示；同杯连续换电极、不每组换液，只比较偏转/不偏转与表面现象，不做定量电流。' },
  'HX-LAB-4.1': { recipeIds: ['chem-halogen-displacement'], relation: 'exact', note: '目录卡三步全部由 chem-halogen-displacement 覆盖：①号 KBr 溶液滴氯水，水层无色变橙黄（Cl₂ + 2Br⁻ = 2Cl⁻ + Br₂）；②号 KI 溶液滴氯水，水层无色变棕黄（Cl₂ + 2I⁻ = 2Cl⁻ + I₂）；③号 KI 溶液滴溴水，水层无色变棕黄（Br₂ + 2I⁻ = 2Br⁻ + I₂）；并按目录卡材料清单所列 CCl₄，在每组显色后加 CCl₄ 振荡、静置，观察下层（CCl₄ 层密度比水大）颜色：Br₂/CCl₄ 橙红色、I₂/CCl₄ 紫红色，同时水层颜色变浅，验证生成的 Br₂、I₂；结论氧化性 Cl₂＞Br₂＞I₂。差异：目录卡步骤未单列 CCl₄ 萃取动作，本台面按材料清单补为每组显色后的萃取验证步（共 6 步操作 + 1 步记录）；KBr、KI 溶液初始已分装于三支试管（各 2 mL），氯水与溴水用滴瓶滴加、CCl₄ 用试剂瓶加入，未单列废液杯；配方落通风柜工位（氯水、溴水与 CCl₄ 均需在通风柜内少量操作）。' },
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

const safetyBackfill = {};
for (const [cid, link] of Object.entries(links)) {
  const seen = new Set(), parts = [];
  for (const rid of link.recipeIds || []) {
    const def = recipeDefs[rid];
    if (!def || !Array.isArray(def.safety)) continue;
    for (const raw of def.safety) {
      const clause = String(raw || '').trim().replace(/[。；;]+$/, '');
      if (!clause || seen.has(clause)) continue;
      seen.add(clause); parts.push(clause);
    }
  }
  if (parts.length) safetyBackfill[cid] = parts.join('；') + '。';
}

const manualSafety = {
  'HX-LAB-2.1': '金属钠遇水剧烈反应放热并可能燃烧爆炸：必须用镊子从煤油中取用，不能用手直接接触；在玻璃片上用小刀切割，用滤纸吸干表面煤油，切取绿豆大小即可；剩余钠放回煤油瓶，不得丢入水槽或垃圾桶；远离明火和水，戴护目镜与手套；若沾到皮肤立即用大量水冲洗并报告老师。',
  'HX-LAB-2.2': '钠在空气中受热熔化并剧烈燃烧，高温熔融物可能溅出：坩埚必须干燥，取绿豆大小钠并用滤纸吸干煤油；用坩埚钳夹持，不要俯视坩埚口，远离可燃物；酒精灯用灯帽盖灭；反应后坩埚冷却再处理，残渣按危险废物收集。',
  'HX-LAB-2.3': 'Na₂O₂ 具有强氧化性和腐蚀性，不能用手直接接触，取用戴护目镜和手套；与水反应放热并产生 O₂，试管口不要对着人，带火星木条检验时保持安全距离；反应后溶液呈强碱性，废液倒入碱性废液桶；若沾到皮肤或眼睛立即用大量水冲洗并就医。',
  'HX-LAB-2.7': 'Cl₂ 有毒、有刺激性气味且具强氧化性：必须在通风柜中少量进行，尾气用 NaOH 溶液吸收；H₂ 点燃前必须验纯，防止爆炸；导管口与集气瓶保持安全距离，火焰下方不能正对人；戴护目镜，远离可燃物，含氯废液倒入含氯/含氰废液桶。',
  'HX-LAB-2.8': 'Cl₂ 有毒且有刺激性：集气瓶取放轻拿轻放、及时盖好玻璃片，实验在通风柜中进行，尾气用 NaOH 溶液吸收；氯水有腐蚀性和漂白性，避免接触皮肤和衣物；有色纸条用镊子取放；余氯和含氯废液倒入含氯/含氰废液桶。',
  'HX-LAB-3.5b': '加热湿棉花产生水蒸气并加热铁粉：装置先检查气密性，试管口略向下倾斜防止冷凝水回流炸裂；先加热湿棉花排尽空气再集中加热铁粉；导管口气体先排空，点燃前必须检验氢气纯度，防止爆炸；酒精灯规范使用，试管冷却后再拆卸，戴护目镜并远离可燃物。',
  'HX-LAB-5': '浓硫酸具强腐蚀性和脱水性，只能沿管壁缓慢加入并冷却，戴护目镜和手套；铜与浓硫酸加热产生有毒刺激性 SO₂，必须在通风柜中进行，尾气用 NaOH 溶液吸收；Na₂S 遇酸可产生有毒 H₂S，须少量并在通风柜操作；铁粉与硫粉混合加热剧烈放热，少量操作并远离易燃物；含硫、含重金属废液分类收集。',
  'HX-LAB-2.5': '加热试管时用试管夹夹持，试管口略向下倾斜防止冷凝水倒流炸裂，管口不要对着人；实验结束先撤导管再撤酒精灯，防止倒吸；澄清石灰水有腐蚀性，避免接触皮肤和眼睛；加热后的试管冷却再处理，废液倒入碱性废液桶。',
  'HX-LAB-3.2': 'FeCl₃、FeCl₂ 溶液有刺激性，避免接触皮肤和眼睛；KSCN 有毒，取用戴手套并在通风处操作；胶头滴管不要交叉污染；含铁盐和 KSCN 的废液倒入重金属废液桶（含 SCN⁻ 按有毒废液管理），不能直接排入下水道；实验结束洗手。',
  'HX-LAB-3.5': 'NaOH 溶液有腐蚀性，戴护目镜和手套；铝片与 NaOH 溶液反应放出 H₂，用燃着木条检验时保持距离，收集氢气点燃前需验纯；未打磨铝片表面氧化膜先与碱反应，操作时不要用手直接接触 NaOH；反应放热，试管口不要对着人；废液倒入碱性废液桶。',
  'HX-LAB-1.1': '沸水与加热装置有烫伤风险：烧杯放在陶土网上加热，戴护目镜，移动热烧杯用隔热夹；饱和 FeCl₃ 溶液有腐蚀性和刺激性，避免接触皮肤与眼睛，逐滴加入防止暴沸飞溅；激光笔不得直射眼睛；含铁废液倒入重金属废液桶。',
  'HX-LAB-1.2': '电解质溶液导电实验涉及用电安全：连接与改接电路前先断开电源，导线和电极保持干燥，不用湿手触碰开关与电源；盐酸、柠檬酸等酸性溶液有腐蚀性，戴护目镜和手套；酸性废液倒入酸性废液桶，含重金属废液分类收集。',
  'HX-LAB-1.3': 'BaCl₂ 属于可溶性钡盐，有毒，取用戴护目镜和手套，严禁入口，避免接触皮肤和伤口；Na₂SO₄ 溶液无强腐蚀性但避免溅入眼睛；含钡废液与 BaSO₄ 沉淀按含钡有毒废液单独收集，不直接倒入下水道；实验结束洗手。',
  'HX-LAB-2.4': '碳酸钠、碳酸氢钠粉末取用避免扬尘，戴护目镜；加热固体试管口略向下倾斜、管口不对人，防止冷凝水回流炸裂，加热后的试管冷却再处理；盐酸有腐蚀性和挥发性，少量取用并在通风处操作；碱性废液与酸性废液分类收集，不直接排放。',
  'HX-LAB-2.9': 'AgNO₃ 有腐蚀性与氧化性，避免接触皮肤和衣物；稀硝酸有腐蚀性且产生刺激性气体，少量取用并在通风处操作；AgCl 见光易分解，含银废液与沉淀按含银重金属废液单独收集，不直接倒入下水道；戴护目镜，实验结束洗手。',
  'HX-LAB-1': '浓酸或浓碱稀释时沿器壁缓慢加入并冷却，戴护目镜和手套；容量瓶不能加热，也不能作反应容器；定容时胶头滴管不要伸入瓶颈内，摇匀时压紧瓶塞防止漏液；玻璃仪器轻拿轻放；强酸强碱废液分类倒入对应废液桶。',
  'HX-LAB-3.1': 'NaOH 溶液有强腐蚀性，戴护目镜和手套，避免接触皮肤和眼睛；FeSO₄ 溶液有刺激性；制备 Fe(OH)₂ 用煮沸除氧的蒸馏水并在液面加煤油隔绝空气，胶头滴管伸入液面下加碱时防止污染；含铁废液与碱性废液分类收集，实验结束洗手。',
  'HX-LAB-3.3': '氯水有腐蚀性、刺激性且有毒，少量取用并在通风处操作，避免吸入；KSCN 有毒，FeCl₃ 溶液有腐蚀性和刺激性，H₂O₂ 有腐蚀性与氧化性，取用均戴护目镜和手套；滴管专管专用防止交叉污染；含铁、SCN⁻ 废液按重金属有毒废液收集。',
  'HX-LAB-3.4': '铝与盐酸反应放热并产生 H₂，试管口不要对着人，少量操作；点燃或检验氢气前必须验纯，防止爆炸；盐酸有腐蚀性和挥发性，戴护目镜并在通风处取用；反应后的热试管冷却再处理；酸性含铝废液倒入对应废液桶，不直接排放。',
  'HX-LAB-3': '同周期、同主族元素性质递变涉及钠、钾等活泼金属及氯、溴、碘等卤素：活泼金属遇水剧烈反应，必须用镊子取用、少量操作并远离明火；氯气、溴蒸气有毒且腐蚀，须在通风柜中微量进行，尾气用 NaOH 溶液吸收；戴护目镜和手套，含卤素与重金属废液分类收集，剩余活泼金属放回煤油瓶。',
  'HX-LAB-8': '球棍模型零件细小，不得放入口鼻，防止误吞；塑料杆或木棍端部较尖，拼接时不要对着人，避免刺伤；按说明书轻拆轻装，不得抛掷或故意损坏；使用完毕后分类清点并放回收纳盒，保持台面整洁。'
};

const block = `\n(function (C) {\n  if (!C || !Array.isArray(C.labs)) return;\n  var links = ${JSON.stringify(links)};\n  var safetyBackfill = ${JSON.stringify(safetyBackfill)};\n  var manualSafety = ${JSON.stringify(manualSafety)};\n  C.updated = '2027-01-02';\n  C.channels = ${JSON.stringify(channels)};\n  C.bench3d = {\n    schema: 'workbench/lab-bench3d/v1',\n    updated: '2027-01-02',\n    owner: 'P-316',\n    note: '同一张目录卡对应演示（2D/2.5D）与全真（3D）两种呈现；演示侧读 visual，全真侧读 bench3d。只读引用，双向修改只走本账。safety 目录卡为派生层：已映射卡由配方 safety 幂等覆盖更新（SW-10/SW-11 保留原有人工原文），未映射化学卡（高风险优先，覆盖 HX 40/40）由本账 manualSafety 幂等写入；修改请改配方或本账，禁止直接改目录卡 safety。',\n    relations: ${JSON.stringify(relations)},\n    mappedCards: 0,\n    mappedRecipes: 0,\n    extensions: ${JSON.stringify(extensions)}\n  };\n  var seen = {};\n  var byId = {};\n  C.labs.forEach(function (x) {\n    byId[x.id] = x;\n    if (links[x.id]) {\n      x.bench3d = links[x.id];\n      C.bench3d.mappedCards += 1;\n      (links[x.id].recipeIds || []).forEach(function (id) { seen[id] = true; });\n    }\n  });\n  var preservedManual = { 'SW-10': 1, 'SW-11': 1 };\n  Object.keys(safetyBackfill).forEach(function (id) {\n    var lab = byId[id];\n    if (lab && !preservedManual[id]) lab.safety = safetyBackfill[id];\n  });\n  Object.keys(manualSafety).forEach(function (id) {\n    var lab = byId[id];\n    if (lab && !safetyBackfill[id]) lab.safety = manualSafety[id];\n  });\n  C.bench3d.mappedRecipes = Object.keys(seen).length;\n})(window.LAB_CATALOG);\n`;

let text = fs.readFileSync(file, 'utf8');
const extAt = text.indexOf('window.LAB_EXTERNAL=');
let at = extAt >= 0 ? text.indexOf('(function (C) {', extAt) : -1;
if (at < 0) at = text.indexOf('(function (C) {');
if (at >= 0) text = text.slice(0, at).replace(/\s*$/, '\n');
text = text.replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, text, 'utf8');
console.log(JSON.stringify({ file, appended: true, links: Object.keys(links).length, extensions: extensions.length, safetyBackfill: Object.keys(safetyBackfill).length, manualSafety: Object.keys(manualSafety).length, recipes: Object.keys(recipeDefs).length }));
