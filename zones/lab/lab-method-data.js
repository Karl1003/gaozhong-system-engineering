(function(){
'use strict';
var METHODS={
  'force-analysis':{name:'受力分析',short:'受力',what:'先确定研究对象，再按“重力→弹力→摩擦力→其他力”顺序找全受力，画出隔离示意图。',how:'本实验用它判断滑块、小球、弹簧或带电体受到哪些力，再决定合成或分解的方向。',exam:'力学综合题第一步。选对象后先画重力，再接触面找弹力与摩擦，最后检查场的力。',trap:'漏力或凭空添力；不要把“运动方向”当成“受力方向”。'},
  'orthogonal':{name:'正交分解',short:'正交',what:'建立直角坐标系，把不在轴上的力投影到两轴，分别列平衡或牛顿第二定律方程。',how:'本实验用沿斜面/水平方向和垂直方向分解重力、支持力与摩擦力，读数与公式对应。',exam:'斜面、平抛、共点力平衡、传送带问题优先建“沿运动方向＋垂直运动方向”的轴。',trap:'坐标轴方向与三角函数对应错；分力用错 sin/cos。'},
  'equivalent-sub':{name:'等效替代法',short:'等效替代',what:'用效果相同的简单对象替代复杂对象，保证合力、分力或总电阻等效果不变。',how:'平行四边形定则把两个分力等效成一个合力；等效电路把复杂连接化为串并联。',exam:'力的合成与分解、验证平行四边形定则、等效电路、替代法测电阻。',trap:'替代前后必须“效果相同”；合力不是新的物体受力。'},
  'equivalent-gravity':{name:'等效重力',short:'等效重力',what:'把重力与恒定电场力合成为一个恒力，定义等效重力加速度 g′ = F合/m，方向沿合力方向。',how:'复合场中把重力场与匀强电场合成“等效重力场”，再按平抛、圆周或平衡模型处理。',exam:'带电小球在重力与匀强电场共同作用下的运动；方向与大小都由合成决定。',trap:'只有电场力恒定时才能等效；不要漏掉原重力的方向，g′ 不一定等于 9.8 或 10。'},
  'lami':{name:'拉密定理',short:'拉密',what:'三个共面共点力平衡且不平行时，每个力与另外两个力夹角的正弦之比相等。',how:'本实验改变 F₂、F₃ 的方向角，验证三组 F/sin(对角) 始终等于同一常数。',exam:'已知三力夹角、求力的大小或比例时可直接用；本质仍是正弦定理与矢量三角形闭合。',trap:'分母必须是“另外两个力的夹角”，不是该力自身方向角。'},
  'aux-circle':{name:'辅助圆',short:'辅助圆',what:'两分力的合力大小、方向确定且两分力互相垂直时，分力端点落在以合力为直径的圆上。',how:'本实验拖动 θ，观察 F₁=G cosθ、F₂=G sinθ 的端点始终落在以 G 为直径的半圆上。',exam:'判断动态平衡中力的大小变化、极值或取值范围；先找定弦（合力）和直角。',trap:'圆是把矢量关系几何化，不是物体运动轨迹；直径对应的是恒定合力。'},
  'clothesline':{name:'晾衣绳模型',short:'晾衣绳',what:'光滑轻环挂在固定长绳上，两端固定，环可自由滑动；两侧绳张力相等，环停在使两侧绳与水平夹角相等的位置。',how:'本实验改变两杆距离 d 与绳长 L，观察 T = GL/(2√(L²−d²)) 随 d 接近 L 急剧增大。',exam:'求绳子最小长度、最大悬挂距离、张力变化；关键判据是“光滑环可滑动 ⇒ 两侧张力相等”。',trap:'固定绳结不能套用两侧张力相等；L 必须大于两端水平距离 d，否则绳无法绷直。'},
  'vector-triangle':{name:'动态三角形',short:'动态三角形',what:'一个力恒定、一个力方向固定、第三个力方向可变时，三力首尾相接构成闭合矢量三角形。',how:'本实验拖动 θ，观察 F 先减后增；当 F 与 N 垂直时，F 取最小值 G sinα。',exam:'动态平衡求极值：找定力、定方向，再让可变力垂直于固定方向力。',trap:'F 最小不是“F=0”，极小条件要看垂直关系。'},
  'similar-triangle':{name:'相似三角形',short:'相似三角形',what:'力三角形与几何三角形对应边成比例，用几何长度比直接求未知力。',how:'本实验绳拉小球靠墙，力三角形 ∽ 几何三角形 O-W-C，T/G=(L+R)/h、N/G=R/h。',exam:'绳拉小球、靠墙靠球面、支架悬挂；找与三力方向分别平行或共线的几何三角形。',trap:'对应边不能配错；h 是球心到悬点的竖直距离，不是绳长。'},
  'graph':{name:'数形结合',short:'数形结合',what:'把物理量之间的函数关系画成图像，用点、斜率、面积、截距读取信息。',how:'本实验把当前参数与读数同步到曲线和便签上，点击图像或拖动参数可对照变化。',exam:'v-t 图斜率是加速度、面积是位移；F-x 图面积是功；p-V 图面积是功；F-x 拟合斜率是劲度系数。',trap:'先看清横纵坐标物理量与单位，再读斜率或面积，不能只看形状。'},
  'control':{name:'控制变量法',short:'控制变量',what:'研究多因素问题时，每次只改变一个量，保持其他量不变，再比较结果。',how:'本实验固定其余条件，只改变倾角、质量、浓度、温度或时间中的一个量，观察读数变化。',exam:'探究速率、加速度、欧姆定律、感应电流、酶活性、光合强度等实验的通用方法。',trap:'未控制其他变量就下结论；对照组与实验组只差一个变量。'},
  'conversion':{name:'转换法',short:'转换',what:'把不易直接测量的量转换为容易观察或测量的量。',how:'本实验把弹簧形变转换为指针位置、把摩擦力转换为测力计示数、把分子直径转换为油膜厚度。',exam:'弹簧形变、滑动摩擦力、动能、微小形变、分子直径估算等实验。',trap:'转换前后要能说明对应关系；转换量不等于待测量本身。'},
  'amplification':{name:'放大法',short:'放大',what:'用累积、光学放大或多次测量取平均，把微小量放大到可测量范围。',how:'双缝干涉测波长先测多条亮纹总宽度再除以间隔数，把微小条纹间距放大为可测总宽度。',exam:'干涉条纹间距、微小形变、单摆多次全振动计时。',trap:'数条纹要数“间隔数”而不是“亮纹条数”。'},
  'conservation':{name:'守恒法',short:'守恒',what:'选定系统与过程，判断守恒量（机械能、动量、电荷量、质量）并列初末状态方程。',how:'本实验比较初末状态的能量或动量，检验守恒条件是否满足以及误差来源。',exam:'机械能守恒、动量守恒、电荷守恒、物料守恒；先看守恒条件再列式。',trap:'条件不满足仍套守恒；漏掉系统边界或过程分段。'},
  'model':{name:'模型法',short:'模型',what:'抓住主要因素、忽略次要因素，建立理想化或结构化模型。',how:'本实验用光滑面、轻绳、点电荷、理想电源、单分子油膜等模型解释现象。',exam:'理想斜面、连接体、带电粒子、分子模型、DNA 双螺旋、种群增长模型。',trap:'模型有适用条件；题目条件变化时模型要跟着调整。'},
  'ratio':{name:'比值定义法',short:'比值定义',what:'用两个物理量的比值定义新物理量，如 v=Δx/Δt、a=Δv/Δt、R=U/I、n=sin i/sin r。',how:'本实验通过测量两个可直接测的量之比得到加速度、电阻、折射率或波长。',exam:'比值定义式≠决定式；R=U/I 只是测量式，电阻不由 U、I 决定。',trap:'把比值定义式当作决定式；单位与物理意义要一起检查。'},
  'comparison':{name:'对比法',short:'对比',what:'设置对照或并列比较不同对象、条件、现象，找出相同点与差异。',how:'本实验比较处理组与对照组、不同材料或不同结构的现象与读数。',exam:'酶的高效性/专一性、光合与呼吸、原核与真核、主动运输与被动运输。',trap:'对照应遵循单一变量；比较结论要回到条件差异。'},
  'structure':{name:'结构与功能观',short:'结构与功能',what:'结构决定功能，功能需要相应结构支撑；从形态、层次与组成解释生命活动。',how:'本实验把细胞器、膜蛋白、根系、叶片等结构与观察到的功能或运输方式对应。',exam:'细胞器分工、膜的选择透过性、根尖分区、叶绿体与光合作用。',trap:'只背结构名称不联系功能；忽略结构与功能相适应。'},
  'error-analysis':{name:'误差分析',short:'误差',what:'区分系统误差与偶然误差，判断测量值偏大还是偏小，并说明改进方法。',how:'本实验把实测值与理论值比较，分析阻力、读数、计时或操作不规范引起的偏差。',exam:'“偏大/偏小”题先写公式，再看哪个测量量变了；多次测量取平均减小偶然误差。',trap:'只写“有误差”不说明方向与原因；混淆错误操作与误差。'},
  'quant':{name:'定量分析法',short:'定量',what:'用化学计量数、浓度、体积、pH 或数量关系进行定量推算，并与实验读数核对。',how:'本实验把加入体积、浓度、pH 突变或沉淀量代入关系式，判断终点与结论。',exam:'中和滴定、配制溶液、沉淀转化、化学平衡常数、电化学计算。',trap:'忽略单位换算、有效数字或反应物过量关系。'},
  'ideal':{name:'理想实验法',short:'理想实验',what:'在可靠事实基础上进行合理外推，得到理想条件下的规律。',how:'本实验用光滑面、无阻力或无摩擦的极限情形解释规律，再回到有摩擦时修正。',exam:'伽利略理想斜面、牛顿第一定律、理想气体等温变化。',trap:'理想实验不是凭空想象，必须有事实基础与逻辑外推。'},
  'analogy':{name:'类比法',short:'类比',what:'根据两类对象在某些性质上的相似，推出它们在另一些性质上也可能相似。',how:'本实验用熟悉的力学模型类比电场、电路或微观结构中的关系。',exam:'电场线与磁感线、电势差与高度差、电流与水流的类比。',trap:'类比只提供猜想，结论仍需实验或理论验证。'}
};
var LABS={
  'WL-04':['graph','control','conversion'],
  'WL-05':['force-analysis','orthogonal','control','graph'],
  'WL-06':['equivalent-sub','force-analysis','orthogonal','graph'],
  'WL-07':['force-analysis','orthogonal','control','graph'],
  'WL-08':['force-analysis','vector-triangle','graph'],
  'WL-09':['orthogonal','graph','control'],
  'WL-10':['control','graph','ratio'],
  'WL-11':['conservation','graph','error-analysis'],
  'WL-12':['control','conversion','graph'],
  'WL-13':['control','graph','ratio'],
  'WL-14':['control','graph','ratio'],
  'WL-15':['control','graph','ratio'],
  'WL-16':['conservation','control','error-analysis'],
  'WL-17':['control','conversion','graph'],
  'WL-18':['graph','ratio','error-analysis'],
  'WL-19':['amplification','ratio','graph'],
  'WL-20':['control','conversion','model'],
  'WL-21':['control','ratio','graph'],
  'WL-22':['control','conversion','model'],
  'WL-23':['conversion','model','ratio'],
  'WL-24':['control','graph','ratio'],
  'HX-LAB-10':['control','model','graph'],
  'HX-LAB-11':['control','graph','quant','error-analysis'],
  'HX-LAB-12':['control','comparison','model'],
  'HX-LAB-14':['model','conservation','quant'],
  'HX-LAB-16':['control','conversion','quant'],
  'HX-LAB-7':['control','graph','comparison'],
  'HX-LAB-2.5':['control','comparison','conversion'],
  'SW-02':['control','comparison','structure'],
  'SW-05':['control','model','comparison','structure'],
  'SW-09':['control','graph','comparison'],
  'SW-10':['control','comparison','quant'],
  'SW-11':['control','conversion','comparison'],
  'SW-13':['model','comparison','ratio'],
  'SW-37':['control','graph','comparison'],
  'SW-38':['control','graph','comparison'],
  'SW-39':['control','graph','comparison']
};
var KEY={
  incline:['force-analysis','orthogonal','control','graph'],
  spring:['graph','control','conversion'],
  projectile:['orthogonal','graph','control'],
  circuit:['control','graph','ratio','equivalent-sub'],
  pendulum:['control','conversion','graph'],
  equilibrium:['force-analysis','orthogonal','equivalent-sub','vector-triangle','lami','similar-triangle','aux-circle','clothesline','graph'],
  problem:['force-analysis','orthogonal','vector-triangle','graph'],
  'phy-exam':['control','graph','conservation','conversion','error-analysis'],
  'chem-exam':['control','comparison','quant','graph','error-analysis'],
  'bio-exam':['control','comparison','model','graph','error-analysis'],
  prep:['quant','conversion','error-analysis'],
  titration:['control','graph','quant','error-analysis'],
  balance:['quant','conservation','model'],
  limit:['quant','control','graph'],
  microscope:['structure','model','comparison'],
  plasmolysis:['control','comparison','structure'],
  transport:['control','model','comparison','structure'],
  respiration:['control','comparison','quant'],
  blood:['comparison','model'],
  pigments:['control','conversion','comparison'],
  membrane:['control','model','comparison','structure'],
  cellfield:['structure','model','comparison'],
  cellmodel:['structure','model'],
  biomolecules:['comparison','model','structure'],
  dna_rna:['model','structure','comparison'],
  mitosis:['control','model','comparison'],
  enzyme:['control','graph','comparison'],
  genetics:['model','comparison','ratio'],
  ecology:['control','comparison','graph'],
  rate:['control','graph','comparison'],
  equilibrium_chem:['control','model','graph'],
  gas:['control','graph','ratio'],
  oilfilm:['conversion','model','ratio'],
  forces:['force-analysis','orthogonal','equivalent-sub','vector-triangle','graph'],
  freefall:['model','conservation','graph'],
  refraction:['graph','ratio','error-analysis'],
  interference:['amplification','ratio','graph'],
  capacitor:['control','conversion','graph'],
  efield:['force-analysis','orthogonal','equivalent-gravity','graph'],
  deflect:['equivalent-gravity','orthogonal','graph','control'],
  collision:['conservation','control','error-analysis']
};
function list(ids){
  var out=[],seen={};
  (ids||[]).forEach(function(id){ if(METHODS[id]&&!seen[id]){seen[id]=1;out.push(METHODS[id])} });
  return out;
}
function bySubject(subject){
  if(subject==='WL') return ['model','control','graph'];
  if(subject==='HX') return ['control','comparison','quant'];
  if(subject==='SW') return ['control','model','comparison'];
  return ['control','graph'];
}
function forLab(lab){
  if(!lab) return list(bySubject('WL'));
  var id=lab.id||'';
  if(LABS[id]) return list(LABS[id]);
  if(lab.visual&&lab.visual.key&&KEY[lab.visual.key]) return list(KEY[lab.visual.key]);
  return list(bySubject(lab.s));
}
function forScene(scene,labId){
  if(labId&&LABS[labId]) return list(LABS[labId]);
  if(KEY[scene]) return list(KEY[scene]);
  return list(['control','graph']);
}
function forKey(key){
  if(!key) return [];
  var k=String(key).replace(/^(phy|chem|bio)-/,'');
  if(KEY[k]) return list(KEY[k]);
  if(k==='bench'||k==='co2') return list(['control','comparison','quant']);
  return list(['control','graph']);
}
function forExam(subject,modeId,title){
  var t=String(title||'');
  if(/守恒/.test(t)) return list(['conservation','graph','error-analysis']);
  if(/油膜|分子/.test(t)) return list(['conversion','model','ratio']);
  if(/滴定|配制|沉淀|配合物|水解/.test(t)) return list(['quant','control','graph','error-analysis']);
  if(/感应|变压器|原电池|电解池|电镀|燃料电池/.test(t)) return list(['control','conversion','model','conservation']);
  if(/显微|装片|有丝|减数|DNA|PCR|电泳/.test(t)) return list(['structure','model','comparison']);
  if(/酶|光合|呼吸|速率|温度|pH|酵母/.test(t)) return list(['control','graph','comparison']);
  if(/平抛|斜面|向心|摩擦|平衡|受力/.test(t)) return list(['force-analysis','orthogonal','control','graph']);
  return list(KEY[subject==='WL'?'phy-exam':subject==='HX'?'chem-exam':'bio-exam']);
}
window.LabMethodData={
  version:'1.0.0',
  methods:METHODS,
  list:list,
  get:function(id){return METHODS[id]||null},
  forLab:forLab,
  forScene:forScene,
  forKey:forKey,
  forExam:forExam
};
})();