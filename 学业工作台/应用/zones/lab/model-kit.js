/* model-kit.js · 模块化粒子 / 球棍 3D 积木工坊（ModelKit）
   同一套球体 + 球棍模块：换元素只换颜色与半径；电子用小球；可载入模板后自由拼接。
   纯数据 / 几何 / 校验 API 可在 Node 中 require（UMD 守卫），浏览器中挂 window.ModelKit 并自注册标签页。 */
(function(root){
  'use strict';

  var VERSION = '1.4.0';
  var SUB = {'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉'};

  /* 元素与亚原子粒子模块库：radius 为相对半径（Å 量级），渲染时按同一比例缩放；
     color 为 CPK 惯例色，换元素 = 复用同一球体模块，只改颜色、半径、价键数。 */
  var ELEMENTS = {
    H:{symbol:'H',name:'氢',radius:0.32,color:'#e8eef6',ink:'#101820',valence:1,kind:'atom'},
    C:{symbol:'C',name:'碳',radius:0.62,color:'#5d6775',ink:'#ffffff',valence:4,kind:'atom'},
    N:{symbol:'N',name:'氮',radius:0.58,color:'#4f7fe8',ink:'#ffffff',valence:3,maxValence:4,kind:'atom'},
    O:{symbol:'O',name:'氧',radius:0.55,color:'#ef5350',ink:'#ffffff',valence:2,kind:'atom'},
    F:{symbol:'F',name:'氟',radius:0.50,color:'#5fd38d',ink:'#082016',valence:1,kind:'atom'},
    Cl:{symbol:'Cl',name:'氯',radius:0.80,color:'#34b37a',ink:'#04170e',valence:1,maxValence:7,kind:'atom'},
    Br:{symbol:'Br',name:'溴',radius:0.92,color:'#a14b3f',ink:'#ffffff',valence:1,maxValence:7,kind:'atom'},
    I:{symbol:'I',name:'碘',radius:1.08,color:'#7d4bb8',ink:'#ffffff',valence:1,maxValence:7,kind:'atom'},
    S:{symbol:'S',name:'硫',radius:0.88,color:'#e2b93b',ink:'#241b04',valence:2,maxValence:6,kind:'atom'},
    P:{symbol:'P',name:'磷',radius:0.82,color:'#f08a3c',ink:'#221005',valence:3,maxValence:5,kind:'atom'},
    B:{symbol:'B',name:'硼',radius:0.68,color:'#f08a6c',ink:'#1b0b06',valence:3,kind:'atom'},
    Na:{symbol:'Na',name:'钠',radius:1.15,color:'#a78bfa',ink:'#120c22',valence:1,kind:'ion',charge:1},
    K:{symbol:'K',name:'钾',radius:1.32,color:'#8b6df0',ink:'#ffffff',valence:1,kind:'ion',charge:1},
    Ca:{symbol:'Ca',name:'钙',radius:1.05,color:'#c7a252',ink:'#241a05',valence:2,kind:'ion',charge:2},
    Mg:{symbol:'Mg',name:'镁',radius:0.95,color:'#7bd88f',ink:'#08200e',valence:2,kind:'ion',charge:2},
    Fe:{symbol:'Fe',name:'铁',radius:0.78,color:'#d97742',ink:'#ffffff',valence:3,kind:'ion',charge:3},
    Cu:{symbol:'Cu',name:'铜',radius:0.76,color:'#c47a4d',ink:'#ffffff',valence:2,kind:'ion',charge:2},
    Si:{symbol:'Si',name:'硅',radius:0.75,color:'#c0a06a',ink:'#1b1408',valence:4,kind:'atom'},
    He:{symbol:'He',name:'氦',radius:0.28,color:'#b9c7d9',ink:'#0d1117',valence:0,kind:'atom'},
    Ne:{symbol:'Ne',name:'氖',radius:0.38,color:'#5cc8ff',ink:'#06131c',valence:0,kind:'atom'},
    Ar:{symbol:'Ar',name:'氩',radius:0.50,color:'#8f7dff',ink:'#ffffff',valence:0,kind:'atom'},
    Zn:{symbol:'Zn',name:'锌',radius:0.84,color:'#8fa3b8',ink:'#0b1118',valence:2,kind:'ion',charge:2},
    Ag:{symbol:'Ag',name:'银',radius:0.88,color:'#cfd6de',ink:'#101820',valence:1,kind:'ion',charge:1},
    Ba:{symbol:'Ba',name:'钡',radius:1.08,color:'#8fd18f',ink:'#08200e',valence:2,kind:'ion',charge:2},
    Cs:{symbol:'Cs',name:'铯',radius:1.45,color:'#9f7aea',ink:'#120c22',valence:1,kind:'ion',charge:1},
    electron:{symbol:'e⁻',name:'电子',radius:0.18,color:'#ffe066',ink:'#3a2a00',valence:0,kind:'lepton',charge:-1,short:'e'},
    proton:{symbol:'p⁺',name:'质子',radius:0.34,color:'#ff7a66',ink:'#ffffff',valence:0,kind:'nucleon',charge:1,short:'p'},
    neutron:{symbol:'n',name:'中子',radius:0.34,color:'#9aa7b8',ink:'#101820',valence:0,kind:'nucleon',charge:0,short:'n'}
  };
  var ATOM_ORDER = ['H','C','N','O','F','Cl','S','P','B','Br','I','Si','Na','K','Ca','Mg','Fe','Cu','Zn','Ag','Ba','Cs','He','Ne','Ar'];
  var PARTICLE_ORDER = ['electron','proton','neutron'];
  var METALS = {Na:1,K:1,Ca:1,Mg:1,Fe:1,Cu:1,Zn:1,Ag:1,Ba:1,Cs:1};
  var NONMETAL_FORMULA_ORDER = ['C','H','N','O','F','S','Cl','Br','I','P','B'];
  var colorOverrides = {};

  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
  function elem(sym){ return ELEMENTS[sym]||ELEMENTS.H; }
  function colorOf(sym){
    if(colorOverrides[sym]) return colorOverrides[sym];
    return elem(sym).color;
  }
  function setColor(sym,color){
    if(!ELEMENTS[sym]||!/^#[0-9a-fA-F]{6}$/.test(String(color||''))) return false;
    colorOverrides[sym]=color;
    return true;
  }
  function resetColors(){ colorOverrides={}; }

  function shade(hex,delta){
    var n=parseInt(hex.slice(1),16);
    var r=clamp((n>>16)+delta,0,255), g=clamp(((n>>8)&255)+delta,0,255), b=clamp((n&255)+delta,0,255);
    return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
  }

  /* ---------- 模板：全部由 {el,x,y,z} 原子节点 + {a,b,order} 球棍连接件组成 ---------- */
  var TEMPLATES = {};
  function regTemplate(key,name,formula,note,nodes,bonds,extra){
    var t={key:key,name:name,formula:formula,note:note,
      nodes:nodes.map(function(n,i){ return {el:n[0],x:n[1],y:n[2],z:n[3]||0,id:'a'+(i+1)}; }),
      bonds:(bonds||[]).map(function(b,i){ return {a:'a'+(b[0]+1),b:'a'+(b[1]+1),order:b[2]||1,id:'b'+(i+1)}; })};
    if(extra) Object.keys(extra).forEach(function(k){ t[k]=extra[k]; });
    TEMPLATES[key]=t;
  }
  regTemplate('h2','氢气 H₂','H₂','两个 H 各出 1 个电子形成 1 条 H—H 单键。',
    [['H',-0.52,0,0],['H',0.52,0,0]],[[0,1,1]]);
  regTemplate('o2','氧气 O₂','O₂','两个 O 之间共用 2 对电子，形成 O=O 双键。',
    [['O',-0.62,0,0],['O',0.62,0,0]],[[0,1,2]]);
  regTemplate('n2','氮气 N₂','N₂','两个 N 之间共用 3 对电子，形成 N≡N 三键。',
    [['N',-0.58,0,0],['N',0.58,0,0]],[[0,1,3]]);
  regTemplate('h2o','水 H₂O','H₂O','O 与 2 个 H 形成 V 形，键角约 104.5°，O 上 2 对孤对电子。',
    [['O',0,0,0],['H',-0.78,0.62,0],['H',0.78,0.62,0]],[[0,1,1],[0,2,1]]);
  regTemplate('co2','二氧化碳 CO₂','CO₂','直线形，C 与两个 O 各成 C=O 双键，键角 180°。',
    [['C',0,0,0],['O',-1.05,0,0],['O',1.05,0,0]],[[0,1,2],[0,2,2]]);
  regTemplate('ch4','甲烷 CH₄','CH₄','正四面体形，4 条 C—H 单键，键角 109.5°。',
    [['C',0,0,0],['H',0.68,0.68,0.68],['H',0.68,-0.68,-0.68],['H',-0.68,0.68,-0.68],['H',-0.68,-0.68,0.68]],
    [[0,1,1],[0,2,1],[0,3,1],[0,4,1]]);
  regTemplate('nh3','氨 NH₃','NH₃','三角锥形，N 上 1 对孤对电子，键角约 107°。',
    [['N',0,0.15,0],['H',0.80,-0.30,0],['H',-0.40,-0.30,0.69],['H',-0.40,-0.30,-0.69]],
    [[0,1,1],[0,2,1],[0,3,1]]);
  regTemplate('hcl','氯化氢 HCl','HCl','直线形极性共价分子，H 与 Cl 共用 1 对电子，Cl 上剩 3 对孤对电子。',
    [['H',-0.52,0,0],['Cl',0.55,0,0]],[[0,1,1]]);
  regTemplate('h2o2','过氧化氢 H₂O₂','H₂O₂','H—O—O—H 书页形结构；O 为 −1 价，O—O 键是过氧化氢易分解的关键。',
    [['H',-0.92,0.56,0],['O',-0.36,0,0],['O',0.36,0,0],['H',0.92,0.56,0]],
    [[0,1,1],[1,2,1],[2,3,1]]);
  regTemplate('c2h6o','乙醇 C₂H₅OH','C₂H₆O','C—C—O—H 骨架，羟基 O—H 是醇类的特征官能团。',
    [['C',-0.80,0,0],['C',0.20,0,0],['O',0.95,0.55,0],['H',1.65,0.25,0],
      ['H',-1.45,0.62,0],['H',-1.45,-0.55,0.55],['H',-1.45,-0.55,-0.55],
      ['H',0.45,1.25,0],['H',0.45,-0.55,0.65]],
    [[0,1,1],[1,2,1],[2,3,1],[0,4,1],[0,5,1],[0,6,1],[1,7,1],[1,8,1]]);
  regTemplate('c2h4o2','乙酸 CH₃COOH','C₂H₄O₂','甲基 C 连羧基 C；羧基含 1 条 C=O 双键和 1 个 O—H，是羧酸的共同结构。',
    [['C',-0.85,0,0],['C',0.20,0,0],['O',0.85,0.75,0],['O',0.85,-0.72,0],['H',1.62,-0.42,0],
      ['H',-1.42,0.78,0],['H',-1.42,-0.75,0.55],['H',-1.42,-0.75,-0.55]],
    [[0,1,1],[1,2,2],[1,3,1],[3,4,1],[0,5,1],[0,6,1],[0,7,1]]);
  regTemplate('c2h4','乙烯 C₂H₄','C₂H₄','平面形，C=C 双键，键角约 120°。',
    [['C',-0.65,0,0],['C',0.65,0,0],['H',-1.25,0.62,0],['H',-1.25,-0.62,0],['H',1.25,0.62,0],['H',1.25,-0.62,0]],
    [[0,1,2],[0,2,1],[0,3,1],[1,4,1],[1,5,1]]);
  regTemplate('c2h2','乙炔 C₂H₂','C₂H₂','直线形，C≡C 三键，键角 180°。',
    [['C',-0.60,0,0],['C',0.60,0,0],['H',-1.34,0,0],['H',1.34,0,0]],
    [[0,1,3],[0,2,1],[1,3,1]]);
  (function(){
    var nodes=[], bonds=[], i, ang, R=1.28, RH=2.02;
    for(i=0;i<6;i++){ ang=Math.PI/3*i; nodes.push(['C',Math.cos(ang)*R,Math.sin(ang)*R,0]); }
    for(i=0;i<6;i++){ ang=Math.PI/3*i; nodes.push(['H',Math.cos(ang)*RH,Math.sin(ang)*RH,0]); }
    for(i=0;i<6;i++) bonds.push([i,(i+1)%6,i%2===0?1:2]);
    for(i=0;i<6;i++) bonds.push([i,i+6,1]);
    regTemplate('c6h6','苯 C₆H₆','C₆H₆','平面正六边形（凯库勒式画法；实际碳碳键完全相同，是大 π 键）。',nodes,bonds);
  })();
  regTemplate('nacl','氯化钠 NaCl','NaCl','Na⁺ 与 Cl⁻ 按 1:1 通过离子键结合（静电作用，无方向性）。',
    [['Na',-0.92,0,0],['Cl',0.92,0,0]],[[0,1,1]]);
  regTemplate('he','氦原子 He','He','稀有气体单原子模块：只放 1 个氦球，价键数为 0。',
    [['He',0,0,0]],[]);
  regTemplate('ne','氖原子 Ne','Ne','稀有气体单原子模块：只放 1 个氖球，价键数为 0。',
    [['Ne',0,0,0]],[]);
  regTemplate('ar','氩原子 Ar','Ar','稀有气体单原子模块：只放 1 个氩球，价键数为 0。',
    [['Ar',0,0,0]],[]);
  regTemplate('na-ion','钠离子 Na⁺','Na⁺','钠原子失去 1 个电子形成 Na⁺；单球模块，可与 Cl⁻ 等阴离子组装离子化合物。',
    [['Na',0,0,0]],[]);
  regTemplate('cl-ion','氯离子 Cl⁻','Cl⁻','氯原子得到 1 个电子形成 Cl⁻；单球模块，半径大于 Na⁺。',
    [['Cl',0,0,0]],[]);
  regTemplate('cscl','氯化铯 CsCl','CsCl','Cs⁺ 与 Cl⁻ 按 1:1 静电结合（球棍仅示意连接，离子键无方向性）。',
    [['Cs',-0.95,0,0],['Cl',0.95,0,0]],[[0,1,1]]);
  regTemplate('cacl2','氯化钙 CaCl₂','CaCl₂','1 个 Ca²⁺ 与 2 个 Cl⁻ 按电荷比 1:2 结合（球棍仅示意连接）。',
    [['Ca',-0.95,0,0],['Cl',0.75,0.72,0],['Cl',0.75,-0.72,0]],[[0,1,1],[0,2,1]]);
  regTemplate('nh4','铵根 NH₄⁺','NH₄⁺','N 与 4 个 H 形成正四面体，整体带 1 个单位正电荷；N 在此用满 4 条共价键。',
    [['N',0,0.10,0],['H',0.74,-0.36,0],['H',-0.37,-0.36,0.64],['H',-0.37,-0.36,-0.64],['H',0,0.94,0]],
    [[0,1,1],[0,2,1],[0,3,1],[0,4,1]]);
  regTemplate('oh','氢氧根 OH⁻','OH⁻','O 与 H 形成 1 条 O—H 单键，整体带 1 个单位负电荷（示意球棍，未画孤对电子）。',
    [['O',0,0,0],['H',0.64,0,0]],[[0,1,1]]);
  regTemplate('co3','碳酸根 CO₃²⁻','CO₃²⁻','平面三角形：1 条 C=O 双键与 2 条 C—O 单键，整体带 2 个单位负电荷（共振等价格式）。',
    [['C',0,0,0],['O',0,0.92,0],['O',0.80,-0.52,0],['O',-0.80,-0.52,0]],
    [[0,1,2],[0,2,1],[0,3,1]]);
  regTemplate('so2','二氧化硫 SO₂','SO₂','V 形：S 与 2 个 O 各成 1 条 S=O 双键，S 上还有 1 对孤对电子，键角约 119°。',
    [['S',0,0,0],['O',-0.85,0.55,0],['O',0.85,0.55,0]],[[0,1,2],[0,2,2]]);
  regTemplate('so4','硫酸根 SO₄²⁻','SO₄²⁻','正四面体：S 与 4 个 O 成键（2 条 S=O 双键 + 2 条 S—O 单键的共振等价格式），整体带 2 个单位负电荷。',
    [['S',0,0,0],['O',0,0.95,0],['O',0.82,-0.35,0],['O',-0.82,-0.35,0],['O',0,0,-0.95]],
    [[0,1,2],[0,2,2],[0,3,1],[0,4,1]]);
  (function(){
    var nodes=[], bonds=[], map={}, i, j, k, idx=0, step=1.32;
    for(i=0;i<3;i++) for(j=0;j<3;j++) for(k=0;k<3;k++){
      var even=((i+j+k)%2===0);
      nodes.push([even?'Cl':'Na',(i-1)*step,(j-1)*step,(k-1)*step]);
      map[i+','+j+','+k]=idx++;
    }
    for(i=0;i<3;i++) for(j=0;j<3;j++) for(k=0;k<3;k++){
      var a=map[i+','+j+','+k];
      if(i<2) bonds.push([a,map[(i+1)+','+j+','+k],1]);
      if(j<2) bonds.push([a,map[i+','+(j+1)+','+k],1]);
      if(k<2) bonds.push([a,map[i+','+j+','+(k+1)],1]);
    }
    regTemplate('nacl-cell','氯化钠晶胞 NaCl','NaCl','NaCl 面心立方晶胞：Cl⁻ 占顶点（8）与面心（6），Na⁺ 占棱心（12）与体心（1）；均摊计数 Cl⁻ 8×1/8+6×1/2=4、Na⁺ 12×1/4+1=4 → NaCl。中心 Na⁺ 周围 6 个 Cl⁻，配位数 6。',
      nodes,bonds,{lattice:true,latticeInfo:'面心立方 · 配位数 6 · 每个晶胞 4 个 NaCl'});
  })();
  (function(){
    var nodes=[['Cl',0,0,0]], bonds=[], i, j, k, d=1.12;
    for(i=-1;i<=1;i+=2) for(j=-1;j<=1;j+=2) for(k=-1;k<=1;k+=2){
      nodes.push(['Cs',i*d,j*d,k*d]);
      bonds.push([0,nodes.length-1,1]);
    }
    regTemplate('cscl-cell','氯化铯晶胞 CsCl','CsCl','CsCl 体心立方晶胞：Cl⁻ 占体心（1），Cs⁺ 占 8 个顶点（均摊 8×1/8=1）→ CsCl。体心 Cl⁻ 周围 8 个 Cs⁺，配位数 8。',
      nodes,bonds,{lattice:true,latticeInfo:'体心立方 · 配位数 8 · 每个晶胞 1 个 CsCl'});
  })();
  regTemplate('electron','电子 e⁻','e⁻','电子是微小圆球模块；单独放置表示自由电子，可进入成键/转移演示。',
    [['electron',0,0,0]],[] );
  regTemplate('h-atom','氢原子（p⁺ + e⁻）','H','原子核用质子球（可替换成中子球），核外电子用小圆球；虚线为示意轨道。',
    [['proton',0,0,0],['electron',1.55,0,0]],[],
    {guides:[{type:'orbit',center:0,radius:1.55}],note:'轻子 / 核子为独立模块，不参与共价价键计数。'});

  var TPL_GROUPS = {
    he:'atom',ne:'atom',ar:'atom',electron:'atom','h-atom':'atom',
    'na-ion':'ion','cl-ion':'ion','nh4':'ion','oh':'ion','co3':'ion','so4':'ion',
    nacl:'ion',cscl:'ion',cacl2:'ion',
    'nacl-cell':'lattice','cscl-cell':'lattice'
  };
  function templateList(){ return Object.keys(TEMPLATES).map(function(k){ var t=TEMPLATES[k]; return {key:t.key,name:t.name,formula:t.formula,note:t.note,group:TPL_GROUPS[k]||'molecule',lattice:!!t.lattice}; }); }
  function expandSupercell(model){
    if(!model||!model.lattice) return null;
    var key=model.key, atoms=[], bonds=[], i, j, k, grid={};
    function add(el,x,y,z){ atoms.push({id:'a'+(atoms.length+1),el:el,x:x,y:y,z:z,color:colorOf(el)}); return atoms.length; }
    function link(ai,bi){ bonds.push({id:'b'+(bonds.length+1),a:'a'+ai,b:'a'+bi,order:1}); }
    function make(note,info){ return {key:key,supercell:true,name:model.name+' · 2×2×2 超胞',formula:model.formula,note:note,lattice:true,latticeInfo:info,atoms:atoms,bonds:bonds,guides:[]}; }
    if(key==='nacl-cell'){
      for(i=0;i<5;i++) for(j=0;j<5;j++) for(k=0;k<5;k++) map((i-2)*1.32,(j-2)*1.32,(k-2)*1.32,i+','+j+','+k,(i+j+k)%2===0?'Cl':'Na');
      for(i=0;i<5;i++) for(j=0;j<5;j++) for(k=0;k<5;k++){
        var a=idx(i+','+j+','+k); if(i<4) link(a,idx((i+1)+','+j+','+k)); if(j<4) link(a,idx(i+','+(j+1)+','+k)); if(k<4) link(a,idx(i+','+j+','+(k+1)));
      }
      return make('把 NaCl 晶胞在三维方向各重复 2 次得到 2×2×2 超胞（5×5×5 格点）：Cl⁻ 63 个、Na⁺ 62 个、Na—Cl 最近邻球棍 300 根，均摊对应 8 个 NaCl；可点击「返回晶胞」回到单胞。','2×2×2 超胞 · 5×5×5 格点 · 125 离子 · 300 根最近邻球棍 · 均摊 8 个 NaCl');
    }
    if(key==='cscl-cell'){
      var d=1.12, a=2*d;
      for(i=0;i<3;i++) for(j=0;j<3;j++) for(k=0;k<3;k++) map((i-1)*a,(j-1)*a,(k-1)*a,i+','+j+','+k,'Cs');
      for(i=0;i<2;i++) for(j=0;j<2;j++) for(k=0;k<2;k++){
        var ci=add('Cl',(i-0.5)*a,(j-0.5)*a,(k-0.5)*a);
        for(var di=0;di<2;di++) for(var dj=0;dj<2;dj++) for(var dk=0;dk<2;dk++) link(ci,idx((i+di)+','+(j+dj)+','+(k+dk)));
      }
      return make('把 CsCl 晶胞在三维方向各重复 2 次得到 2×2×2 超胞：Cs⁺ 27 个（3×3×3 顶点）、Cl⁻ 8 个体心、Cs—Cl 配位球棍 64 根，均摊对应 8 个 CsCl；可点击「返回晶胞」回到单胞。','2×2×2 超胞 · 3×3×3 Cs⁺ 顶点 + 8 个体心 Cl⁻ · 35 离子 · 64 根球棍 · 均摊 8 个 CsCl');
    }
    return null;
    function map(x,y,z,key,el){ grid[key]=add(el,x,y,z); }
    function idx(key){ return grid[key]; }
  }
  function loadTemplate(key){
    var t=TEMPLATES[key]||TEMPLATES.h2o, m={key:t.key,name:t.name,formula:t.formula,note:t.note,lattice:!!t.lattice,latticeInfo:t.latticeInfo||'',atoms:[],bonds:[],guides:clone(t.guides||[])};
    t.nodes.forEach(function(n){ m.atoms.push({id:n.id,el:n.el,x:n.x,y:n.y,z:n.z||0,color:colorOf(n.el)}); }); t.bonds.forEach(function(b){ m.bonds.push({id:b.id,a:b.a,b:b.b,order:b.order}); }); return m;
  }

  /* ---------- 几何 / 校验 / 公式 ---------- */
  function rotatePoint(p,yaw,pitch){
    var cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
    var x1=p.x*cy+p.z*sy;
    var z1=-p.x*sy+p.z*cy;
    var y1=p.y*cp-z1*sp;
    var z2=p.y*sp+z1*cp;
    return {x:x1,y:y1,z:z2};
  }
  function inverseRotate(p,yaw,pitch){
    var cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
    var y1=p.y*cp+p.z*sp;
    var z1=-p.y*sp+p.z*cp;
    var x2=p.x*cy-z1*sy;
    var z2=p.x*sy+z1*cy;
    return {x:x2,y:y1,z:z2};
  }
  function project(p,yaw,pitch,opt){
    var o=opt||{}, r=rotatePoint(p,yaw,pitch);
    var camDist=o.camDist||7.2, focal=o.focal||560;
    var denom=Math.max(0.6,camDist-r.z);
    var persp=focal/denom;
    return {x:r.x*persp,y:-r.y*persp,z:r.z,scale:persp};
  }
  function dist3(a,b){
    var dx=a.x-b.x, dy=a.y-b.y, dz=(a.z||0)-(b.z||0);
    return Math.sqrt(dx*dx+dy*dy+dz*dz);
  }
  function bondOrderSum(model,atomId){
    var sum=0;
    (model.bonds||[]).forEach(function(b){ if(b.a===atomId||b.b===atomId) sum+=Number(b.order)||1; });
    return sum;
  }
  function valenceReport(model){
    if(model.lattice) return {ok:true,issues:[],rows:[],lattice:true};
    var issues=[], rows=[];
    (model.atoms||[]).forEach(function(a){
      var e=elem(a.el), used=bondOrderSum(model,a.id), max=e.maxValence||e.valence||0;
      var ok=true;
      if(used>max){ ok=false; issues.push(a.el+'（'+e.name+'）价键数 '+used+' 超过常见价键数 '+max); }
      if(used>0 && (e.kind==='lepton'||e.kind==='nucleon')){ ok=false; issues.push(e.name+'是独立粒子模块，不参与共价球棍成键'); }
      rows.push({id:a.id,el:a.el,used:used,max:max,ok:ok});
    });
    return {ok:issues.length===0,issues:issues,rows:rows};
  }
  function formulaOf(model){
    if(model.lattice) return model.formula||'';
    var counts={}, order=[], seen={};
    (model.atoms||[]).forEach(function(a){
      var e=elem(a.el);
      if(e.kind!=='atom' && e.kind!=='ion') return;
      counts[a.el]=(counts[a.el]||0)+1;
    });
    Object.keys(METALS).forEach(function(k){ if(counts[k]) order.push(k); });
    function push(el){ if(counts[el] && order.indexOf(el)<0) order.push(el); }
    if(counts.C){
      ['C','H','N','O','F','S','Cl','Br','I','P','B'].forEach(push);
    }else if(counts.N || counts.P){
      ['N','P','H','O','F','S','Cl','Br','I','B'].forEach(push);
    }else{
      ['H','S','P','B','C','N','O','F','Cl','Br','I'].forEach(push);
    }
    Object.keys(counts).forEach(push);
    if(!order.length) return '—';
    var s='';
    order.forEach(function(el){ if(seen[el]) return; seen[el]=1; var n=counts[el]; s+=el+(n>1?String(n).replace(/\d/g,function(d){return SUB[d];}):''); });
    return s;
  }
  function addAtom(model,el,x,y,z){
    if(!ELEMENTS[el]) return null;
    var id='a'+((model._seq||model.atoms.length)+1);
    while(model.atoms.some(function(a){return a.id===id;})){ model._seq=(model._seq||0)+1; id='a'+(model._seq+1); }
    model._seq=(model._seq||model.atoms.length)+1;
    var a={id:id,el:el,x:x||0,y:y||0,z:z||0,color:colorOf(el)};
    model.atoms.push(a);
    return a;
  }
  function removeAtom(model,id){
    model.atoms=model.atoms.filter(function(a){ return a.id!==id; });
    model.bonds=model.bonds.filter(function(b){ return b.a!==id && b.b!==id; });
  }
  function findBond(model,a,b){
    for(var i=0;i<model.bonds.length;i++){
      var x=model.bonds[i];
      if((x.a===a&&x.b===b)||(x.a===b&&x.b===a)) return x;
    }
    return null;
  }
  function connect(model,a,b,order){
    if(!a||!b||a===b) return {ok:false,reason:'同一原子不能与自己成键'};
    var exists=findBond(model,a,b);
    if(exists){ exists.order=clamp(order||1,1,3); return {ok:true,updated:true,bond:exists}; }
    var id='b'+(model.bonds.length+1);
    while(model.bonds.some(function(x){return x.id===id;})) id='b'+Math.floor(Math.random()*1e6);
    var bond={id:id,a:a,b:b,order:clamp(order||1,1,3)};
    model.bonds.push(bond);
    return {ok:true,bond:bond};
  }

  var API = {
    version:VERSION,
    ELEMENTS:ELEMENTS,
    ATOM_ORDER:ATOM_ORDER,
    PARTICLE_ORDER:PARTICLE_ORDER,
    TEMPLATES:TEMPLATES,
    colorOf:colorOf,
    setColor:setColor,
    resetColors:resetColors,
    elem:elem,
    templateList:templateList,
    loadTemplate:loadTemplate,
    expandSupercell:expandSupercell,
    rotatePoint:rotatePoint,
    inverseRotate:inverseRotate,
    project:project,
    dist3:dist3,
    bondOrderSum:bondOrderSum,
    valenceReport:valenceReport,
    formulaOf:formulaOf,
    addAtom:addAtom,
    removeAtom:removeAtom,
    connect:connect,
    findBond:findBond,
    shade:shade
  };

  if(typeof module!=='undefined' && module.exports) module.exports=API;
  if(typeof window!=='undefined') window.ModelKit=API;
  if(typeof document==='undefined') return;

  /* ---------- 浏览器 UI ---------- */
  if(!document.getElementById('view-model')) return;
  var $=function(id){ return document.getElementById(id); };
  var cv=$('mkCanvas');
  if(!cv) return;
  var ctx=cv.getContext('2d');
  var panel=$('modelKit');
  var state={
    model:loadTemplate('h2o'),
    selected:null, bondMode:false, bondOrder:1, tplFilter:'all', supercell:false,
    yaw:0.55, pitch:-0.28, zoom:1, autoRotate:true, showLabels:true,
    drag:null, hover:null, modeBound:false, loopStarted:false, raf:0
  };

  function resize(){
    var rect=cv.getBoundingClientRect();
    if(!rect.width || !rect.height) return {w:0,h:0,dpr:1};
    var dpr=Math.min(2,window.devicePixelRatio||1);
    var w=Math.round(rect.width*dpr), h=Math.round(rect.height*dpr);
    if(cv.width!==w) cv.width=w;
    if(cv.height!==h) cv.height=h;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    return {w:rect.width,h:rect.height,dpr:dpr};
  }

  function viewMetrics(size){
    var w=size.w, h=size.h;
    var ui=Math.min(w/660,h/420);
    ui=clamp(ui,0.58,1.45);
    return {w:w,h:h,cx:w/2,cy:h/2+8,ui:ui};
  }
  function projectAtom(a,size,vm){
    var p=project(a,state.yaw,state.pitch);
    var k=vm.ui*state.zoom;
    return {x:vm.cx+p.x*0.95*k,y:vm.cy+p.y*0.95*k,z:p.z,scale:p.scale,
      r:elem(a.el).radius*p.scale*0.45*k};
  }
  function hitTest(px,py,size,vm){
    var best=null,bestD=1e9;
    state.model.atoms.forEach(function(a){
      var q=projectAtom(a,size,vm);
      var d=Math.hypot(px-q.x,py-q.y);
      if(d<=Math.max(q.r+4,12) && d<bestD){ best=a; bestD=d; }
    });
    return best;
  }

  function renderPalette(){
    var host=$('mkPalette'); if(!host) return;
    host.innerHTML=ATOM_ORDER.map(function(sym){
      var e=ELEMENTS[sym], col=colorOf(sym);
      var r=clamp(8+Math.sqrt(e.radius)*7,10,20);
      var tag=e.kind==='ion'?(e.charge>0?'离子 +'+e.charge:'离子 '+e.charge):(e.valence===0?'单原子 · 0 键':(e.maxValence&&e.maxValence>e.valence?'常见 '+e.valence+' · 最高 '+e.maxValence+' 键':'共价 '+e.valence+' 键'));
      return '<button type="button" class="mk-mod-btn'+(state.selected&&state.model.atoms.some(function(a){return a.id===state.selected&&a.el===sym;})?' on':'')+'" data-el="'+sym+'" title="'+e.name+' '+sym+' · 相对半径 '+e.radius+' · '+tag+'">'+
        '<i class="mk-ball" style="width:'+r+'px;height:'+r+'px;--c:'+col+';color:'+e.ink+'">'+sym+'</i>'+
        '<b>'+e.name+' <small>'+sym+'</small></b><em>r '+e.radius.toFixed(2)+' · '+tag+'</em></button>';
    }).join('');
    var ph=$('mkParticles'); if(ph){
      ph.innerHTML=PARTICLE_ORDER.map(function(key){
        var e=ELEMENTS[key], col=colorOf(key);
        var r=key==='electron'?11:15;
        var role=key==='electron'?'轻子 · 电荷 −1':(key==='proton'?'核子 · 电荷 +1':'核子 · 电中性');
        return '<button type="button" class="mk-mod-btn mk-particle" data-el="'+key+'" title="'+e.name+' · 相对半径 '+e.radius+'">'+
          '<i class="mk-ball" style="width:'+r+'px;height:'+r+'px;--c:'+col+';color:'+e.ink+'">'+(e.short||e.symbol)+'</i>'+
          '<b>'+e.name+' <small>'+e.symbol+'</small></b><em>r '+e.radius.toFixed(2)+' · '+role+'</em></button>';
      }).join('');
    }
    var th=$('mkTemplates'); if(th){
      var filters=[['all','全部'],['molecule','分子'],['ion','离子与离子化合物'],['atom','单原子与粒子'],['lattice','晶胞']];
      var all=templateList();
      var shown=state.tplFilter==='all'?all:all.filter(function(t){ return t.group===state.tplFilter; });
      var bar='<div class="mk-tpl-filter" role="group" aria-label="模板分类">'+filters.map(function(f){
        return '<button type="button" class="mk-filter-btn'+(state.tplFilter===f[0]?' on':'')+'" data-tplfilter="'+f[0]+'" aria-pressed="'+(state.tplFilter===f[0]?'true':'false')+'">'+f[1]+' <small>'+ (f[0]==='all'?all.length:all.filter(function(t){return t.group===f[0];}).length) +'</small></button>';
      }).join('')+'</div>';
      th.innerHTML=bar+shown.map(function(t){
        var sub=t.name.indexOf(t.formula)===-1?' <small>'+t.formula+'</small>':'';
        return '<button type="button" class="mk-tpl-btn'+(state.model.key===t.key?' on':'')+'" data-tpl="'+t.key+'">'+t.name+sub+'</button>';
      }).join('');
    }
  }
  function renderReadout(){
    var m=state.model;
    var atoms=m.atoms.length, bonds=m.bonds.length;
    if($('mkFormula')) $('mkFormula').textContent=m.formula||formulaOf(m);
    if($('mkAtoms')) $('mkAtoms').textContent=String(atoms);
    if($('mkBonds')) $('mkBonds').textContent=String(bonds);
    var sel=state.selected?m.atoms.filter(function(a){return a.id===state.selected;})[0]:null;
    if($('mkSelected')){
      if(sel){
        var se=elem(sel.el);
        if(m.lattice){ $('mkSelected').textContent=se.name+' '+sel.el+' · 晶胞离子'; }
        else{
          var usedSel=bondOrderSum(m,sel.id), maxSel=se.maxValence||se.valence||0;
          $('mkSelected').textContent=se.name+' '+sel.el+' · 已连 '+usedSel+' / '+(se.maxValence&&se.maxValence>se.valence?'最高 '+maxSel:'常见 '+maxSel);
        }
      }else $('mkSelected').textContent='未选中';
    }
    var rep=valenceReport(m);
    var el=$('mkValence');
    if(el){
      if(m.lattice){
        el.textContent='✓ 晶胞模型：'+(m.latticeInfo||'按电荷比与配位数核对')+'。球棍示意最近邻离子键（无方向性），不按共价价键数计数。'+(m.note?(' '+m.note):'');
        el.className='note ok';
      }else if(rep.ok){
        el.textContent='✓ 价键自检通过：'+atoms+' 个模块、'+bonds+' 条连接，所有原子的成键数都在常见价键数内。'+(m.note?(' '+m.note):'');
        el.className='note ok';
      }else{
        el.textContent='⚠ '+rep.issues.join('；')+'。可降低键级、删除连接或点“清空”重新拼装。';
        el.className='note bad';
      }
    }
    if($('mkStatus')) $('mkStatus').textContent=rep.ok?(m.lattice?((m.supercell?'超胞':'晶胞')+' · '+(m.formula||'自定义')):'模块 · '+(m.name||m.formula||'自定义')):'价键超限';
    if($('mkModeBond')){ $('mkModeBond').setAttribute('aria-pressed',state.bondMode?'true':'false'); $('mkModeBond').classList.toggle('on',state.bondMode); }
    var orders=document.querySelectorAll('#mkBondOrders [data-order]');
    Array.prototype.forEach.call(orders,function(b){ var on=Number(b.dataset.order)===state.bondOrder; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false'); });
    if($('mkHint')){
      $('mkHint').textContent=state.bondMode
        ? '成键模式：依次点两个原子，按球棍键级 '+state.bondOrder+' 连接（再次连接会改写键级）。'
        : '拖动空白旋转 · 滚轮缩放 · 拖动原子移动 · 选中原子后点模块库可替换元素（只改颜色与半径）。';
    }
  }
  function syncSuperBtn(){ var b=$('mkSuper'); if(!b) return; var can=!!(state.model&&state.model.lattice); b.style.display=can?'':'none'; b.textContent=state.supercell?'返回晶胞':'超胞 2×2×2'; b.setAttribute('aria-pressed',state.supercell?'true':'false'); b.classList.toggle('on',state.supercell); }
  function toggleSupercell(){ if(!state.model||!state.model.lattice) return false; if(state.supercell){ state.model=loadTemplate(state.model.key); state.supercell=false; state.zoom=1; } else { var m=expandSupercell(state.model); if(!m) return false; state.model=m; state.supercell=true; state.zoom=0.46; } state.selected=null; state.bondMode=false; refresh(); return state.supercell; }
  function refresh(){ syncSuperBtn(); renderPalette(); renderReadout(); draw(); }

  function drawBond(a1,a2,order,persp){
    var dx=a2.x-a1.x, dy=a2.y-a1.y, len=Math.hypot(dx,dy)||1;
    var nx=-dy/len, ny=dx/len;
    var base=clamp(7.2*(persp/80)*state.zoom,3.5,13);
    var offs=order===1?[0]:(order===2?[-base*0.36,base*0.36]:[-base*0.66,0,base*0.66]);
    offs.forEach(function(off){
      var x1=a1.x+nx*off, y1=a1.y+ny*off, x2=a2.x+nx*off, y2=a2.y+ny*off;
      ctx.lineCap='round';
      ctx.strokeStyle='rgba(3,8,14,.65)'; ctx.lineWidth=base+3;
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
      ctx.strokeStyle='#7d90a6'; ctx.lineWidth=base;
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
      ctx.strokeStyle='rgba(235,245,255,.72)'; ctx.lineWidth=Math.max(1,base*0.3);
      ctx.beginPath(); ctx.moveTo(x1-base*0.16,y1-base*0.16); ctx.lineTo(x2-base*0.16,y2-base*0.16); ctx.stroke();
    });
  }
  function drawAtom(a,q,selected,hover){
    var e=elem(a.el), r=Math.max(q.r,3.2);
    var col=colorOf(a.el);
    if(e.kind==='lepton'||state.showLabels && e.kind!=='lepton'){
      // sphere gradient
    }
    var g=ctx.createRadialGradient(q.x-r*0.36,q.y-r*0.4,r*0.08,q.x,q.y,r*1.06);
    g.addColorStop(0,'#ffffff');
    g.addColorStop(0.22,shade(col,72));
    g.addColorStop(0.68,col);
    g.addColorStop(1,shade(col,-78));
    if(e.kind==='lepton'){
      ctx.shadowColor='rgba(255,224,102,.85)'; ctx.shadowBlur=18;
    }
    ctx.beginPath(); ctx.arc(q.x,q.y,r,0,Math.PI*2); ctx.fillStyle=g; ctx.fill();
    ctx.shadowBlur=0; ctx.shadowColor='transparent';
    ctx.strokeStyle='rgba(2,8,14,.55)'; ctx.lineWidth=Math.max(1,r*0.09); ctx.stroke();
    // rim light
    ctx.beginPath(); ctx.arc(q.x,q.y,r*0.92,Math.PI*1.08,Math.PI*1.72); ctx.strokeStyle='rgba(255,255,255,.55)'; ctx.lineWidth=Math.max(1,r*0.09); ctx.stroke();
    // highlight
    ctx.beginPath(); ctx.ellipse(q.x-r*0.34,q.y-r*0.38,r*0.24,r*0.15,-0.6,0,Math.PI*2); ctx.fillStyle='rgba(255,255,255,.72)'; ctx.fill();
    if(e.kind==='lepton'){
      ctx.strokeStyle='#4a3600'; ctx.lineWidth=Math.max(1.2,r*0.2);
      ctx.beginPath(); ctx.moveTo(q.x-r*0.42,q.y); ctx.lineTo(q.x+r*0.42,q.y); ctx.stroke();
    }else if(state.showLabels && r>=5){
      var label=e.short||a.el;
      ctx.font='bold '+Math.max(9,Math.min(r*0.8,18))+'px "Microsoft YaHei",Consolas,sans-serif';
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle='rgba(0,0,0,.35)'; ctx.fillText(label,q.x+0.7,q.y+0.9);
      ctx.fillStyle=e.ink; ctx.fillText(label,q.x,q.y);
      ctx.textAlign='left'; ctx.textBaseline='alphabetic';
    }
    if(selected||hover){
      ctx.beginPath(); ctx.arc(q.x,q.y,r+5,0,Math.PI*2);
      ctx.strokeStyle=selected?'rgba(255,214,102,.95)':'rgba(120,200,255,.6)';
      ctx.lineWidth=selected?2.4:1.4; ctx.setLineDash(selected?[]:[4,4]); ctx.stroke(); ctx.setLineDash([]);
    }
  }

  function draw(){
    var size=resize(); if(!size.w||!size.h) return;
    var vm=viewMetrics(size);
    ctx.clearRect(0,0,size.w,size.h);
    var m=state.model;
    if(!m.atoms.length){
      ctx.fillStyle='rgba(160,190,215,.75)'; ctx.font='14px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText('从右侧模块库点击球体加入，或载入模板',size.w/2,size.h/2);
      ctx.textAlign='left'; return;
    }
    // 中央原子坐标（平移使模型居中）
    var cx=0,cy=0,cz=0;
    m.atoms.forEach(function(a){cx+=a.x;cy+=a.y;cz+=a.z||0;});
    cx/=m.atoms.length; cy/=m.atoms.length; cz/=m.atoms.length;
    var byId={}, projected={};
    m.atoms.forEach(function(a){
      byId[a.id]=a;
      projected[a.id]=projectAtom({x:a.x-cx,y:a.y-cy,z:(a.z||0)-cz},size,vm);
    });
    // 轨道引导（氢原子）
    (m.guides||[]).forEach(function(g){
      if(g.type!=='orbit') return;
      var center=m.atoms[g.center]; if(!center) return;
      ctx.save(); ctx.strokeStyle='rgba(255,224,102,.35)'; ctx.lineWidth=1.3; ctx.setLineDash([5,5]);
      ctx.beginPath();
      for(var i=0;i<=64;i++){
        var ang=i/64*Math.PI*2;
        var q=projectAtom({x:center.x-cx+Math.cos(ang)*g.radius,y:center.y-cy,z:(center.z||0)-cz+Math.sin(ang)*g.radius},size,vm);
        if(i===0) ctx.moveTo(q.x,q.y); else ctx.lineTo(q.x,q.y);
      }
      ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    });
    // 统一深度排序：先画远、后画近
    var items=[];
    m.bonds.forEach(function(b){
      var A=projected[b.a], B=projected[b.b]; if(!A||!B) return;
      items.push({kind:'bond',z:(A.z+B.z)/2-0.05,bond:b,A:A,B:B});
    });
    m.atoms.forEach(function(a){ items.push({kind:'atom',z:projected[a.id].z,atom:a,q:projected[a.id]}); });
    items.sort(function(p,q){ return p.z-q.z; });
    items.forEach(function(it){
      if(it.kind==='bond') drawBond(it.A,it.B,it.bond.order,(it.A.scale+it.B.scale)/2);
      else drawAtom(it.atom,it.q,it.atom.id===state.selected,it.atom.id===state.hover);
    });
    // 成键模式：从选中原子到指针的虚线
    if(state.bondMode && state.selected && state.pointer){
      var s=projected[state.selected];
      if(s){
        ctx.save(); ctx.strokeStyle='rgba(255,214,102,.65)'; ctx.lineWidth=1.6; ctx.setLineDash([6,5]);
        ctx.beginPath(); ctx.moveTo(s.x,s.y); ctx.lineTo(state.pointer.x,state.pointer.y); ctx.stroke(); ctx.restore();
      }
    }
    // 画布内角标
    ctx.fillStyle='rgba(170,198,220,.72)'; ctx.font='12px "Microsoft YaHei"';
    var tip=(m.name||m.formula||'自定义')+' · 球体半径按元素半径比例缩放 · '+(m.bonds.length)+' 条球棍';
    ctx.fillText(tip,14,size.h-14);
  }

  function reduced(){ return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function kitActive(){ return !!(panel && !panel.hidden && panel.style.display!=='none' && (!panel.getClientRects || panel.getClientRects().length)); }
  function loop(){ state.raf=0; if(!kitActive()) return; if(state.autoRotate && !state.drag && !reduced()) state.yaw+=0.0045; draw(); if(!reduced()) state.raf=requestAnimationFrame(loop); }
  function wakeKit(){ if(!kitActive()){ if(state.raf){ cancelAnimationFrame(state.raf); state.raf=0; } return; } if(reduced()){ draw(); return; } if(!state.raf) state.raf=requestAnimationFrame(loop); }

  function posFromEvent(ev){
    var rect=cv.getBoundingClientRect();
    return {x:ev.clientX-rect.left,y:ev.clientY-rect.top};
  }
  function onDown(ev){
    if(panel.style.display==='none') return;
    var size=resize(), vm=viewMetrics(size), pos=posFromEvent(ev);
    var hit=hitTest(pos.x,pos.y,size,vm);
    cv.setPointerCapture && cv.setPointerCapture(ev.pointerId);
    if(hit){
      if(state.bondMode){
        if(!state.selected){ state.selected=hit.id; }
        else if(state.selected===hit.id){ state.selected=null; }
        else{
          var res=connect(state.model,state.selected,hit.id,state.bondOrder);
          if(res.ok){
            state.selected=res.updated?null:hit.id;
            refresh();
          }
        }
        draw(); return;
      }
      state.selected=hit.id;
      state.drag={type:'atom',id:hit.id,last:pos};
    }else{
      state.selected=null;
      state.drag={type:'rotate',last:pos};
    }
    refresh();
  }
  function onMove(ev){
    var size=resize(), vm=viewMetrics(size), pos=posFromEvent(ev);
    state.pointer=pos;
    if(!state.drag){
      var h=hitTest(pos.x,pos.y,size,vm);
      state.hover=h?h.id:null;
      cv.style.cursor=h?'pointer':'grab';
      return;
    }
    var dx=pos.x-state.drag.last.x, dy=pos.y-state.drag.last.y;
    state.drag.last=pos;
    if(state.drag.type==='rotate'){
      state.yaw+=dx*0.008;
      state.pitch=clamp(state.pitch+dy*0.006,-1.35,1.35);
    }else if(state.drag.type==='atom'){
      var a=state.model.atoms.filter(function(x){return x.id===state.drag.id;})[0];
      if(a){
        var k=state.zoom*vm.ui*0.8, persp=project(a,state.yaw,state.pitch).scale||80;
        var scale=Math.max(20,persp*k);
        var rv=inverseRotate({x:dx/scale,y:-dy/scale,z:0},state.yaw,state.pitch);
        a.x+=rv.x; a.y+=rv.y; a.z+=rv.z;
        renderReadout();
      }
    }
    draw();
  }
  function onUp(ev){
    state.drag=null;
    try{ cv.releasePointerCapture && cv.releasePointerCapture(ev.pointerId); }catch(e){}
  }
  function onWheel(ev){
    ev.preventDefault();
    state.zoom=clamp(state.zoom*(ev.deltaY>0?0.92:1.08),0.5,2.6);
    draw();
  }
  function selectModule(el){
    if(!ELEMENTS[el]) return;
    if(state.selected){
      var a=state.model.atoms.filter(function(x){return x.id===state.selected;})[0];
      if(a){
        a.el=el; a.color=colorOf(el);
        state.model.formula=formulaOf(state.model);
        state.model.name='自定义模块组合';
        refresh(); return;
      }
    }
    var off=(state.model.atoms.length%7)*0.25;
    addAtom(state.model,el,0.8+off,-0.4+((state.model.atoms.length*0.37)%1),0);
    state.model.formula=formulaOf(state.model);
    state.model.name='自定义模块组合';
    refresh();
  }
  function useTemplate(key){ state.model=loadTemplate(key); state.selected=null; state.supercell=false; state.bondMode=false; state.yaw=0.55; state.pitch=-0.28; state.zoom=1; refresh(); }
  function removeSelected(){ if(!state.selected) return; removeAtom(state.model,state.selected); state.selected=null; state.model.formula=formulaOf(state.model); state.model.name='自定义模块组合'; refresh(); }
  function clearAll(){ state.model={key:'',name:'自定义模块组合',formula:'—',note:'',atoms:[],bonds:[],guides:[],_seq:0}; state.supercell=false; state.selected=null; refresh(); }

  function initUI(){
    renderPalette(); renderReadout();
    var pal=$('mkPalette');
    if(pal) pal.addEventListener('click',function(ev){ var b=ev.target.closest('[data-el]'); if(b) selectModule(b.dataset.el); });
    var par=$('mkParticles');
    if(par) par.addEventListener('click',function(ev){ var b=ev.target.closest('[data-el]'); if(b) selectModule(b.dataset.el); });
    var tpl=$('mkTemplates');
    if(tpl) tpl.addEventListener('click',function(ev){
      var f=ev.target.closest('[data-tplfilter]');
      if(f){ state.tplFilter=f.dataset.tplfilter||'all'; renderPalette(); return; }
      var b=ev.target.closest('[data-tpl]'); if(b){ useTemplate(b.dataset.tpl); if(window.LabNotebook){} }
    });
    var mb=$('mkModeBond');
    if(mb) mb.addEventListener('click',function(){
      state.bondMode=!state.bondMode; state.selected=null; renderReadout(); draw();
    });
    var bo=$('mkBondOrders');
    if(bo) bo.addEventListener('click',function(ev){
      var b=ev.target.closest('[data-order]'); if(!b) return;
      state.bondOrder=Number(b.dataset.order)||1;
      renderReadout();
    });
    var dsl=$('mkDelete');
    if(dsl) dsl.addEventListener('click',removeSelected);
    var clr=$('mkClear');
    if(clr) clr.addEventListener('click',clearAll);
    var auto=$('mkAutoRotate');
    if(auto){
      auto.setAttribute('aria-pressed','true');
      auto.addEventListener('click',function(){
        state.autoRotate=!state.autoRotate;
        auto.setAttribute('aria-pressed',state.autoRotate?'true':'false');
        auto.classList.toggle('on',state.autoRotate);
      });
    }
    var lab=$('mkLabels');
    if(lab){
      lab.setAttribute('aria-pressed','true');
      lab.addEventListener('click',function(){
        state.showLabels=!state.showLabels;
        lab.setAttribute('aria-pressed',state.showLabels?'true':'false');
        lab.classList.toggle('on',state.showLabels);
        draw();
      });
    }
    var sup=$('mkSuper');
    if(sup) sup.addEventListener('click',toggleSupercell);
    var save=$('mkSave');
    if(save) save.addEventListener('click',function(){
      var rep=valenceReport(state.model);
      var txt=(state.model.name||'自定义模块组合')+'（'+(state.model.formula||formulaOf(state.model))+'）：'+state.model.atoms.length+' 个模块、'+state.model.bonds.length+' 条球棍；价键自检'+(rep.ok?'通过':'有 '+rep.issues.length+' 项提示');
      if(window.LabNotebook&&window.LabNotebook.add){
        window.LabNotebook.add({lab:'模型',experiment:'粒子积木 · '+(state.model.name||'自定义'),summary:txt});
      }
      var bridged=false;
      if(window.LabDataBridge&&typeof window.LabDataBridge.record3D==='function'){
        try{
          window.LabDataBridge.record3D({source:'model-kit',subject:'chem',stationId:'bench',experiment:'粒子积木 · '+(state.model.name||'自定义'),summary:txt});
          bridged=true;
        }catch(e){ bridged=false; }
      }
      if($('mkStatus')) $('mkStatus').textContent=bridged?'已保存并记入全真实验室':(window.LabNotebook&&window.LabNotebook.add?'已保存到记录本':'记录本未加载');
    });
    var reset=$('mkResetView');
    if(reset) reset.addEventListener('click',function(){ state.yaw=0.55; state.pitch=-0.28; state.zoom=state.supercell?0.46:1; draw(); });
    cv.addEventListener('pointerdown',onDown);
    cv.addEventListener('pointermove',onMove);
    cv.addEventListener('pointerup',onUp);
    cv.addEventListener('pointercancel',onUp);
    cv.addEventListener('pointerleave',function(){ if(!state.drag){ state.hover=null; state.pointer=null; draw(); } });
    cv.addEventListener('wheel',onWheel,{passive:false});
    window.addEventListener('resize',draw);
  }

  function activate(tplKey){
    if(tplKey && TEMPLATES[tplKey]) useTemplate(tplKey);
    if(!state.loopStarted){ state.loopStarted=true; }
    wakeKit();
    setTimeout(function(){ resize(); refresh(); },0);
  }
  function fromHash(){
    var h=(location.hash||'').replace(/^#/,'');
    if(h==='kit' || h.indexOf('kit-')===0){
      var k=h.indexOf('kit-')===0?h.slice(4):'';
      if(window.ModelLab && window.ModelLab.setMode) window.ModelLab.setMode('kit');
      activate(k);
    }
  }

  initUI();
  if(window.ModelLab && window.ModelLab.registerMode){
    window.ModelLab.registerMode({
      id:'kit', tab:'modelTabKit', panel:'modelKit',
      onShow:function(){ activate(); }
    });
  }
  window.addEventListener('hashchange',function(){
    var h=(location.hash||'').replace(/^#/,'');
    if(h==='kit'||h.indexOf('kit-')===0) fromHash();
  });
  setTimeout(fromHash,0);

  API.view={
    state:state,
    useTemplate:useTemplate,
    toggleSupercell:toggleSupercell,
    selectModule:selectModule,
    removeSelected:removeSelected,
    clearAll:clearAll,
    activate:activate,
    draw:draw
  };
  window.ModelKit=API;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:this));
