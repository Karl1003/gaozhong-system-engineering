(function(){
  'use strict';
  var O=(window.LabSci&&window.LabSci.okabeIto)||{blue:'#0072B2',sky:'#56B4E9',green:'#009E73',orange:'#E69F00',vermilion:'#D55E00',purple:'#CC79A7',yellow:'#F0E442'};
  var DATA=window.ModelCompareData||{topics:{},relationTypes:{}};
  var TOPICS=DATA.topics||{};
  var REL_TYPES=DATA.relationTypes||{};
  var REL_ORDER=['class','part','parallel','flow','condition','contrast','bridge'];
  var root=null, topicsEl=null, leadEl=null, titleEl=null, countEl=null, tableEl=null, visualEl=null, visualTitleEl=null, visualKindEl=null, legendEl=null, checkEl=null, diffBtn=null, blindBtn=null, saveBtn=null, relEl=null, termsEl=null, linksEl=null;
  var state={topic:'cell',dim:'nucleus',diffOnly:false,blind:false,revealed:{}};

  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function $(sel){ return document.querySelector(sel); }
  function topic(){ return TOPICS[state.topic]||{cols:[],dims:[],graph:{nodes:{},edges:[]}}; }
  function dimOf(t,id){ var d=t.dims||[]; for(var i=0;i<d.length;i++) if(d[i].id===id) return d[i]; return null; }
  function isDiff(d){ var v=d.values||[], first=v[0]; for(var i=1;i<v.length;i++) if(v[i]!==first) return true; return false; }
  function hot(dims,inner){ return '<g class="mc-hot" data-dims="'+esc(dims)+'" tabindex="0" role="button">'+inner+'</g>'; }
  function txt(x,y,s,size,anchor,cls){ return '<text x="'+x+'" y="'+y+'" font-size="'+(size||11)+'" text-anchor="'+(anchor||'start')+'" class="'+(cls||'mc-svg-t')+'">'+esc(s)+'</text>'; }

  function svgCell(){
    var b=O.blue,s=O.sky,g=O.green,o=O.orange,v=O.vermilion,p=O.purple;
    var out='<svg viewBox="0 0 660 314" role="img" aria-label="真核细胞与原核细胞结构对比示意">';
    out+='<rect x="8" y="2" width="644" height="30" rx="9" class="mc-card-bg"/>';
    out+=txt(330,22,'根本区别：有无以核膜为界限的细胞核',15,'middle','mc-svg-h');
    out+='<rect x="8" y="40" width="310" height="252" rx="14" class="mc-card-bg"/><rect x="342" y="40" width="310" height="252" rx="14" class="mc-card-bg"/>';
    out+=txt(163,64,'真核细胞（动物细胞示意）',15,'middle','mc-svg-h');
    out+=txt(497,64,'原核细胞（细菌示意）',15,'middle','mc-svg-h');
    out+=hot('membrane',
      '<path d="M80 154 C78 118,110 94,163 94 C216 94,248 118,246 156 C244 192,211 214,163 214 C115 214,82 194,80 154 Z" fill="'+s+'" fill-opacity=".08" stroke="'+b+'" stroke-width="2.6"/>'
      +'<path d="M52 131 L68 134 L84 146" fill="none" stroke="'+b+'" stroke-opacity=".65" stroke-width="1.3"/><circle cx="84" cy="146" r="2.4" fill="'+b+'"/>'
      +txt(14,135,'细胞膜',12)
    );
    out+=hot('organelle',
      '<path d="M94 120 C108 108,122 130,140 114 M90 136 C106 124,122 146,140 130" fill="none" stroke="'+b+'" stroke-opacity=".75" stroke-width="2.1"/>'
      +'<ellipse cx="102" cy="178" rx="17" ry="10" fill="'+o+'" fill-opacity=".38" stroke="'+o+'" stroke-width="2"/><path d="M89 178 C95 171,106 185,115 178" fill="none" stroke="'+o+'" stroke-width="1.6"/>'
      +'<path d="M52 184 L74 183 L88 180" fill="none" stroke="'+o+'" stroke-opacity=".55" stroke-width="1.2"/><circle cx="88" cy="180" r="2.2" fill="'+o+'"/>'
      +txt(14,188,'线粒体',12)
      +'<path d="M194 169 Q206 160 218 169 M192 177 Q206 168 220 177 M196 185 Q206 179 216 185" fill="none" stroke="'+g+'" stroke-width="3.2" stroke-linecap="round"/>'
      +'<path d="M258 186 L238 184 L222 178" fill="none" stroke="'+g+'" stroke-opacity=".55" stroke-width="1.2"/><circle cx="222" cy="178" r="2.2" fill="'+g+'"/>'
      +txt(310,190,'高尔基体',12,'end')
      +'<circle cx="128" cy="160" r="2.4" fill="'+v+'"/><circle cx="142" cy="198" r="2.4" fill="'+v+'"/><circle cx="188" cy="196" r="2.4" fill="'+v+'"/><circle cx="212" cy="136" r="2.4" fill="'+v+'"/><circle cx="190" cy="112" r="2.4" fill="'+v+'"/><circle cx="120" cy="148" r="2.4" fill="'+v+'"/>'
    );
    out+=hot('nucleus dna',
      '<circle cx="160" cy="148" r="30" fill="'+p+'" fill-opacity=".22" stroke="'+p+'" stroke-width="2.6"/><circle cx="151" cy="138" r="8" fill="'+p+'" fill-opacity=".62"/><path d="M136 162 C150 150,164 170,182 154" fill="none" stroke="'+p+'" stroke-width="2.2"/>'
      +'<path d="M187 137 L204 124" fill="none" stroke="'+p+'" stroke-opacity=".6" stroke-width="1.3"/><circle cx="187" cy="137" r="2.2" fill="'+p+'"/>'
      +'<rect x="204" y="96" width="106" height="36" rx="7" class="mc-card-bg"/>'
      +txt(304,112,'细胞核',13,'end','mc-svg-h')
      +txt(304,128,'核膜·核仁·染色质',10.5,'end')
    );
    out+=txt(163,244,'有以核膜为界限的细胞核',12.5,'middle','mc-svg-g');
    out+=txt(163,262,'还有线粒体、内质网、高尔基体等细胞器',11.2,'middle');
    out+=txt(163,279,'植物细胞另有细胞壁、叶绿体和大液泡',11.2,'middle');
    out+=hot('wall',
      '<rect x="378" y="88" width="242" height="110" rx="55" fill="'+g+'" fill-opacity=".07" stroke="'+g+'" stroke-width="2.6"/>'
      +'<rect x="389" y="98" width="220" height="90" rx="45" fill="none" stroke="'+o+'" stroke-width="5.2"/>'
    );
    out+=hot('membrane',
      '<rect x="399" y="107" width="200" height="72" rx="36" fill="'+s+'" fill-opacity=".10" stroke="'+b+'" stroke-width="2.4"/>'
      +'<path d="M620 166 C634 156,638 184,650 170" fill="none" stroke="'+b+'" stroke-width="2.4" stroke-linecap="round"/>'
    );
    out+=hot('organelle',
      '<circle cx="414" cy="152" r="2.8" fill="'+v+'"/><circle cx="450" cy="160" r="2.8" fill="'+v+'"/><circle cx="482" cy="116" r="2.8" fill="'+v+'"/><circle cx="518" cy="162" r="2.8" fill="'+v+'"/><circle cx="546" cy="130" r="2.8" fill="'+v+'"/><circle cx="426" cy="124" r="2.8" fill="'+v+'"/>'
      +'<path d="M380 152 L404 152" fill="none" stroke="'+v+'" stroke-opacity=".55" stroke-width="1.2"/><circle cx="404" cy="152" r="2.2" fill="'+v+'"/>'
      +txt(344,156,'核糖体',11.5)
    );
    out+=hot('dna',
      '<path d="M422 146 C440 118,462 168,488 136 S530 120,558 152 M452 156 C476 170,504 118,532 134" fill="none" stroke="'+p+'" stroke-width="4.2" stroke-linecap="round"/>'
      +'<circle cx="568" cy="124" r="8" fill="none" stroke="'+o+'" stroke-width="2.2"/><path d="M562 124 L574 124" stroke="'+o+'" stroke-width="1.4"/>'
      +'<path d="M612 118 L584 122 L576 124" fill="none" stroke="'+o+'" stroke-opacity=".65" stroke-width="1.2"/><circle cx="576" cy="124" r="2.2" fill="'+o+'"/>'
      +txt(638,116,'质粒',11.5,'end')
      +'<path d="M496 164 L500 204" fill="none" stroke="'+p+'" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="3 3"/><circle cx="496" cy="164" r="2.2" fill="'+p+'"/>'
      +txt(497,219,'拟核（无核膜、无核仁）',12.5,'middle','mc-svg-g')
    );
    out+='<rect x="397" y="229" width="14" height="7" rx="3" fill="'+g+'" fill-opacity=".15" stroke="'+g+'" stroke-width="1.5"/>'+txt(418,237,'荚膜（部分有）',11);
    out+='<rect x="502" y="229" width="14" height="7" rx="2" fill="none" stroke="'+o+'" stroke-width="2.5"/>'+txt(523,237,'细胞壁',11);
    out+='<rect x="571" y="229" width="14" height="7" rx="3" fill="none" stroke="'+b+'" stroke-width="2"/>'+txt(592,237,'细胞膜',11);
    out+=txt(497,260,'没有以核膜为界限的细胞核，只有核糖体一种细胞器',11.5,'middle','mc-svg-g');
    out+=txt(497,279,'蓝细菌含光合片层；支原体无细胞壁',11.2,'middle');
    out+=txt(330,305,'示意图不按比例；真核细胞以动物细胞为例，原核细胞以细菌为例',10.8,'middle');
    out+='</svg>';
    return out;
  }
  function svgPlantAnimal(){
    var b=O.blue,s=O.sky,g=O.green,o=O.orange,v=O.vermilion,p=O.purple,y=O.yellow;
    var out='<svg viewBox="0 0 660 270" role="img" aria-label="植物细胞与动物细胞结构对比示意">';
    out+='<rect x="8" y="8" width="300" height="254" rx="14" class="mc-card-bg"/><rect x="352" y="8" width="300" height="254" rx="14" class="mc-card-bg"/>';
    out+=txt(158,28,'植物细胞',14,'middle','mc-svg-h'); out+=txt(502,28,'动物细胞',14,'middle','mc-svg-h');
    out+=hot('wall','<rect x="48" y="58" width="220" height="164" rx="22" fill="'+g+'" fill-opacity=".10" stroke="'+g+'" stroke-width="6"/><rect x="58" y="68" width="200" height="144" rx="16" fill="none" stroke="'+b+'" stroke-width="2.2"/>');
    out+=hot('vacuole','<ellipse cx="158" cy="142" rx="74" ry="54" fill="'+s+'" fill-opacity=".22" stroke="'+s+'" stroke-width="2"/>');
    out+=hot('chloroplast','<ellipse cx="92" cy="188" rx="16" ry="8" fill="'+g+'" fill-opacity=".55" stroke="'+g+'" stroke-width="1.5"/><ellipse cx="222" cy="86" rx="15" ry="8" fill="'+g+'" fill-opacity=".55" stroke="'+g+'" stroke-width="1.5"/>');
    out+=hot('nucleus','<circle cx="104" cy="104" r="22" fill="'+p+'" fill-opacity=".25" stroke="'+p+'" stroke-width="2"/>');
    out+=txt(158,236,'细胞壁 · 大液泡 · 叶绿体',10,'middle');
    out+=hot('membrane','<circle cx="502" cy="145" r="94" fill="'+s+'" fill-opacity=".07" stroke="'+b+'" stroke-width="2.4"/>');
    out+=hot('nucleus','<circle cx="488" cy="126" r="36" fill="'+p+'" fill-opacity=".25" stroke="'+p+'" stroke-width="2"/><circle cx="478" cy="116" r="7" fill="'+p+'" fill-opacity=".65"/>');
    out+=hot('centrosome','<circle cx="540" cy="180" r="13" fill="none" stroke="'+o+'" stroke-width="2"/><path d="M532 180 L548 180 M540 172 L540 188" stroke="'+o+'" stroke-width="2"/>');
    out+=hot('lysosome','<circle cx="438" cy="184" r="9" fill="'+v+'" fill-opacity=".4" stroke="'+v+'" stroke-width="1.8"/><circle cx="564" cy="130" r="7" fill="'+v+'" fill-opacity=".4" stroke="'+v+'" stroke-width="1.8"/>');
    out+=hot('organelle','<ellipse cx="422" cy="116" rx="14" ry="8" fill="'+g+'" fill-opacity=".3" stroke="'+g+'" stroke-width="1.5"/><ellipse cx="566" cy="168" rx="12" ry="7" fill="'+g+'" fill-opacity=".3" stroke="'+g+'" stroke-width="1.5"/>');
    out+=txt(502,236,'无细胞壁 · 有中心体 · 有溶酶体',10,'middle');
    out+='</svg>';
    return out;
  }
  function svgTransport(){
    var b=O.blue,s=O.sky,g=O.green,o=O.orange,v=O.vermilion,p=O.purple;
    var out='<svg viewBox="0 0 660 286" role="img" aria-label="自由扩散、协助扩散与主动运输跨膜示意">';
    out+=txt(223,14,'被动运输 · 顺浓度梯度 · 不耗能',10.5,'middle','mc-svg-g'); out+=txt(544,14,'主动运输 · 逆浓度梯度 · 耗能',10.5,'middle','mc-svg-g');
    out+='<path d="M22 24 H424 M22 19 V29 M424 19 V29" fill="none" stroke="'+b+'" stroke-opacity=".65" stroke-width="1.4"/><path d="M448 24 H646 M448 19 V29 M646 19 V29" fill="none" stroke="'+v+'" stroke-opacity=".65" stroke-width="1.4"/>';
    out+=txt(116,44,'自由扩散',13,'middle','mc-svg-h'); out+=txt(330,44,'协助扩散',13,'middle','mc-svg-h'); out+=txt(544,44,'主动运输',13,'middle','mc-svg-h');
    out+='<rect x="20" y="118" width="620" height="46" rx="18" class="mc-membrane-band"/>';
    for(var i=0;i<27;i++){
      var x=34+i*22;
      out+='<circle cx="'+x+'" cy="124" r="6" fill="'+s+'" fill-opacity=".65"/><path d="M'+(x-2)+' 130 L'+(x-2)+' 148 M'+(x+2)+' 130 L'+(x+2)+' 148" stroke="'+s+'" stroke-opacity=".5" stroke-width="1.4"/><circle cx="'+x+'" cy="158" r="6" fill="'+s+'" fill-opacity=".65"/>';
    }
    out+=hot('direction','<path d="M116 70 L116 110 M104 98 L116 112 L128 98" fill="none" stroke="'+b+'" stroke-width="2.4"/><path d="M330 70 L330 110 M318 98 L330 112 L342 98" fill="none" stroke="'+b+'" stroke-width="2.4"/><path d="M544 108 L544 68 M532 80 L544 66 L556 80" fill="none" stroke="'+v+'" stroke-width="2.4"/>');
    out+=hot('protein','<path d="M310 104 Q322 94 330 102 Q338 94 350 104 V126 Q338 136 330 128 Q322 136 310 126 Z" fill="'+p+'" fill-opacity=".42" stroke="'+p+'" stroke-width="2"/><path d="M310 155 Q322 145 330 153 Q338 145 350 155 V180 Q338 190 330 182 Q322 190 310 180 Z" fill="'+p+'" fill-opacity=".42" stroke="'+p+'" stroke-width="2"/><path d="M518 104 H574 V120 H548 V134 H540 V120 H518 Z" fill="'+o+'" fill-opacity=".45" stroke="'+o+'" stroke-width="2"/><path d="M518 155 H574 V171 H548 V185 H540 V171 H518 Z" fill="'+o+'" fill-opacity=".45" stroke="'+o+'" stroke-width="2"/>');
    out+=hot('energy','<circle cx="604" cy="196" r="22" fill="'+o+'" fill-opacity=".18" stroke="'+o+'" stroke-width="2"/><text x="604" y="201" text-anchor="middle" font-size="11" fill="'+o+'" font-weight="700">ATP</text><path d="M582 196 L544 196" stroke="'+o+'" stroke-width="1.6" stroke-dasharray="3 3"/>');
    out+=hot('examples','<circle cx="104" cy="66" r="5" fill="'+g+'"/><circle cx="128" cy="56" r="4" fill="'+g+'"/><circle cx="322" cy="60" r="6" fill="'+g+'"/><circle cx="540" cy="60" r="5" fill="'+v+'"/><circle cx="556" cy="86" r="4" fill="'+v+'"/><circle cx="528" cy="88" r="4" fill="'+v+'"/>');
    out+=hot('rate saturation','<circle cx="88" cy="198" r="4" fill="'+b+'" opacity=".7"/><circle cx="110" cy="212" r="4" fill="'+b+'" opacity=".55"/><circle cx="140" cy="200" r="4" fill="'+b+'" opacity=".4"/><circle cx="312" cy="206" r="4" fill="'+g+'" opacity=".55"/><circle cx="350" cy="222" r="4" fill="'+g+'" opacity=".35"/><circle cx="528" cy="222" r="4" fill="'+v+'" opacity=".55"/><circle cx="558" cy="230" r="4" fill="'+v+'" opacity=".35"/>');
    out+=txt(116,250,'高 → 低 · 无需转运蛋白 · 不耗能',10,'middle'); out+=txt(330,250,'高 → 低 · 需转运蛋白（通道 / 载体）· 不耗能',10,'middle'); out+=txt(544,250,'低 → 高 · 需载体蛋白 · 耗 ATP',10,'middle');
    out+=txt(330,272,'上：膜外高浓度侧　下：膜内低浓度侧（示意图，不按比例）',9.5,'middle');
    out+='</svg>';
    return out;
  }
  function svgBiomacro(){
    var b=O.blue,s=O.sky,g=O.green,o=O.orange,v=O.vermilion,p=O.purple,y=O.yellow;
    var cols=[['蛋白质','氨基酸 → 肽链',b],['核酸','核苷酸 → 核苷酸链',g],['多糖','葡萄糖 → 多糖链',o],['脂质','甘油 + 脂肪酸',p]];
    var out='<svg viewBox="0 0 660 260" role="img" aria-label="蛋白质、核酸、多糖、脂质基本单位示意">';
    for(var i=0;i<4;i++){
      var x=14+i*160, c=cols[i][2];
      out+='<rect x="'+x+'" y="12" width="150" height="236" rx="14" class="mc-card-bg"/>';
      out+=txt(x+75,34,cols[i][0],13,'middle','mc-svg-h');
      out+=txt(x+75,52,cols[i][1],9.5,'middle');
      if(i===0){
        for(var j=0;j<5;j++) out+='<circle cx="'+(x+34+j*20)+'" cy="108" r="9" fill="'+b+'" fill-opacity=".45" stroke="'+b+'" stroke-width="1.5"/>';
        out+='<path d="M'+(x+43)+' 108 L'+(x+115)+' 108" stroke="'+b+'" stroke-width="1.2" stroke-dasharray="3 3"/>';
        out+=txt(x+75,150,'肽键 —CO—NH—',10,'middle');
        out+=txt(x+75,176,'空间结构决定功能',10,'middle');
      }else if(i===1){
        out+='<path d="M'+(x+28)+' 138 C'+(x+50)+' 70,'+(x+78)+' 174,'+(x+100)+' 100 S'+(x+122)+' 132,'+(x+122)+' 132" fill="none" stroke="'+g+'" stroke-width="2.2"/><path d="M'+(x+28)+' 150 C'+(x+50)+' 86,'+(x+78)+' 190,'+(x+100)+' 116 S'+(x+122)+' 148,'+(x+122)+' 148" fill="none" stroke="'+s+'" stroke-width="2.2"/>';
        for(var k=0;k<5;k++) out+='<path d="M'+(x+40+k*16)+' '+(112+k*6)+' L'+(x+46+k*16)+' '+(126+k*6)+'" stroke="'+p+'" stroke-width="1.4"/>';
        out+=txt(x+75,178,'磷酸二酯键 · 氢键',10,'middle');
      }else if(i===2){
        for(var m=0;m<7;m++) out+='<circle cx="'+(x+38+m*14)+'" cy="'+(104+(m%2?12:0))+'" r="8" fill="'+o+'" fill-opacity=".45" stroke="'+o+'" stroke-width="1.5"/>';
        out+='<path d="M'+(x+30)+' 104 Q'+(x+75)+' 128,'+(x+120)+' 104" fill="none" stroke="'+o+'" stroke-width="1.8"/>';
        out+=txt(x+75,156,'糖苷键',10,'middle'); out+=txt(x+75,178,'淀粉 / 糖原 / 纤维素',9.5,'middle');
      }else{
        out+='<circle cx="'+(x+56)+'" cy="128" r="14" fill="'+p+'" fill-opacity=".4" stroke="'+p+'" stroke-width="1.8"/><path d="M'+(x+68)+' 118 L'+(x+116)+' 82 M'+(x+70)+' 128 L'+(x+120)+' 128 M'+(x+68)+' 138 L'+(x+116)+' 174" stroke="'+o+'" stroke-width="3" stroke-linecap="round"/>';
        out+=txt(x+75,202,'脂肪 / 磷脂',10,'middle'); out+=txt(x+75,222,'脂肪不是生物大分子',9.5,'middle');
      }
    }
    out+='</svg>';
    return out;
  }
  function svgDnaRna(){
    var b=O.blue,s=O.sky,g=O.green,o=O.orange,v=O.vermilion,p=O.purple;
    var out='<svg viewBox="0 0 660 270" role="img" aria-label="DNA 双螺旋与 RNA 单链示意">';
    out+='<rect x="8" y="8" width="300" height="254" rx="14" class="mc-card-bg"/><rect x="352" y="8" width="300" height="254" rx="14" class="mc-card-bg"/>';
    out+=txt(158,28,'DNA 双螺旋',14,'middle','mc-svg-h'); out+=txt(502,28,'RNA 单链',14,'middle','mc-svg-h');
    out+='<path d="M62 90 C112 52,192 128,250 90" fill="none" stroke="'+b+'" stroke-width="4"/><path d="M62 188 C112 226,192 150,250 188" fill="none" stroke="'+b+'" stroke-width="4"/>';
    out+='<path d="M62 90 C112 52,192 128,250 90" fill="none" stroke="'+s+'" stroke-width="2" stroke-dasharray="5 6" transform="translate(0,38)"/><path d="M62 188 C112 226,192 150,250 188" fill="none" stroke="'+s+'" stroke-width="2" stroke-dasharray="5 6" transform="translate(0,-38)"/>';
    for(var i=0;i<7;i++){
      var x=78+i*24, y1=108+Math.sin(i*1.1)*26, y2=170-Math.sin(i*1.1)*26;
      out+='<path d="M'+x+' '+y1+' L'+x+' '+y2+'" stroke="'+o+'" stroke-width="1.6" data-dims="base"/>';
    }
    out+=hot('sugar strands','<path d="M62 90 C112 52,192 128,250 90" fill="none" stroke="'+p+'" stroke-width="2" stroke-opacity=".6"/><path d="M62 188 C112 226,192 150,250 188" fill="none" stroke="'+p+'" stroke-width="2" stroke-opacity=".6"/>');
    out+=txt(155,226,'A—T（2 氢键） · G—C（3 氢键）',9.5,'middle');
    out+=txt(155,246,'反向平行双链 · 脱氧核糖',10,'middle');
    out+=hot('strands base','<path d="M384 92 C428 52,512 132,566 96 S590 140,610 126" fill="none" stroke="'+g+'" stroke-width="3.5"/><path d="M384 188 C428 228,512 148,566 184 S590 140,610 154" fill="none" stroke="'+o+'" stroke-width="2.2" stroke-dasharray="4 5"/>');
    out+=hot('base','<circle cx="430" cy="118" r="6" fill="'+v+'"/><circle cx="482" cy="132" r="6" fill="'+p+'"/><circle cx="532" cy="126" r="6" fill="'+g+'"/><circle cx="576" cy="142" r="6" fill="'+o+'"/>');
    out+=txt(500,226,'单链 · 核糖 · 特有碱基 U',9.5,'middle');
    out+=txt(500,246,'mRNA / tRNA / rRNA',10,'middle');
    out+='</svg>';
    return out;
  }
  function svgPhotosynthesis(){
    var b=O.blue,s=O.sky,g=O.green,o=O.orange,v=O.vermilion,p=O.purple,y=O.yellow;
    var out='<svg viewBox="0 0 660 270" role="img" aria-label="光合作用与细胞呼吸的场所、物质和能量联系示意">';
    out+='<rect x="8" y="8" width="310" height="254" rx="14" class="mc-card-bg"/><rect x="342" y="8" width="310" height="254" rx="14" class="mc-card-bg"/>';
    out+=txt(163,28,'光合作用 · 叶绿体',13.5,'middle','mc-svg-h');
    out+=txt(497,28,'细胞呼吸 · 线粒体',13.5,'middle','mc-svg-h');
    out+=hot('condition energy','<circle cx="278" cy="62" r="12" fill="'+y+'" fill-opacity=".55" stroke="'+o+'" stroke-width="2"/><path d="M278 44 V35 M293 49 L299 43 M296 62 H305 M261 50 L255 44" stroke="'+o+'" stroke-width="1.5"/><path d="M266 72 L196 98 M256 68 L214 90" stroke="'+o+'" stroke-width="1.4" fill="none"/>');
    out+=txt(244,116,'光',10,'middle','mc-svg-g');
    out+=hot('site stages matter','<ellipse cx="164" cy="158" rx="124" ry="74" fill="'+g+'" fill-opacity=".10" stroke="'+g+'" stroke-width="2.2"/><rect x="82" y="124" width="164" height="68" rx="14" fill="'+b+'" fill-opacity=".07" stroke="'+b+'" stroke-width="1.2" stroke-dasharray="4 4"/><ellipse cx="132" cy="144" rx="38" ry="20" fill="'+g+'" fill-opacity=".32" stroke="'+g+'" stroke-width="1.5"/><path d="M108 144 L156 144 M114 136 L150 136 M114 152 L150 152" stroke="'+g+'" stroke-width="1.2"/>');
    out+=txt(132,140,'光反应',10,'middle','mc-svg-h'); out+=txt(132,160,'类囊体薄膜',9,'middle');
    out+=txt(214,140,'暗反应',10,'middle','mc-svg-h'); out+=txt(214,160,'叶绿体基质',9,'middle');
    out+=hot('matter','<path d="M30 104 H86 M74 98 L88 104 L74 110" fill="none" stroke="'+b+'" stroke-width="1.8"/><path d="M236 204 H296 M282 198 L298 204 L282 210" fill="none" stroke="'+o+'" stroke-width="1.8"/>');
    out+=txt(34,96,'H₂O',10); out+=txt(268,196,'O₂',10);
    out+=txt(34,232,'CO₂',10); out+=txt(252,232,'有机物（糖类）',10,'middle');
    out+=hot('matter energy','<circle cx="72" cy="220" r="12" fill="'+s+'" fill-opacity=".3" stroke="'+s+'" stroke-width="1.6"/><circle cx="112" cy="220" r="12" fill="'+p+'" fill-opacity=".3" stroke="'+p+'" stroke-width="1.6"/><text x="72" y="224" text-anchor="middle" font-size="8.5">ATP</text><text x="112" y="224" text-anchor="middle" font-size="8.5">NADPH</text>');
    out+=hot('site energy matter','<ellipse cx="492" cy="158" rx="128" ry="70" fill="'+o+'" fill-opacity=".10" stroke="'+o+'" stroke-width="2.2"/><path d="M392 158 C424 122,452 192,482 150 S532 138,564 170 S592 154,600 150" fill="none" stroke="'+o+'" stroke-width="2.4"/><path d="M410 178 C440 150,462 196,494 168 S540 172,566 184" fill="none" stroke="'+p+'" stroke-width="1.8" stroke-dasharray="4 4"/>');
    out+=txt(492,132,'有氧呼吸（主要）',10.5,'middle','mc-svg-h');
    out+=txt(492,146,'细胞质基质 → 线粒体基质 → 线粒体内膜',8.8,'middle');
    out+=hot('matter product','<path d="M366 80 H432 M418 74 L434 80 L418 86" fill="none" stroke="'+v+'" stroke-width="1.8"/><path d="M580 78 H626 M614 72 L628 78 L614 84" fill="none" stroke="'+b+'" stroke-width="1.8"/>');
    out+=txt(366,70,'葡萄糖 + O₂',9.5); out+=txt(588,70,'CO₂ + H₂O',9.5);
    out+=hot('energy','<circle cx="592" cy="218" r="24" fill="'+o+'" fill-opacity=".2" stroke="'+o+'" stroke-width="2"/><text x="592" y="223" text-anchor="middle" font-size="10.5" font-weight="700">ATP</text><text x="512" y="236" text-anchor="middle" font-size="9.5">大量能量（有氧） / 少量能量（无氧）</text>');
    out+=txt(492,250,'无氧呼吸在细胞质基质：乳酸或酒精 + CO₂',9.3,'middle');
    out+=txt(330,268,'物质循环：光合作用为呼吸提供有机物和 O₂；呼吸为光合提供 CO₂ 和 H₂O（示意图，不按比例）',9,'middle');
    out+='</svg>';
    return out;
  }
  function svgRespiration(){
    var b=O.blue,s=O.sky,g=O.green,o=O.orange,v=O.vermilion,p=O.purple;
    var out='<svg viewBox="0 0 660 280" role="img" aria-label="有氧呼吸与无氧呼吸的阶段、场所和产物对照示意">';
    out+='<rect x="8" y="8" width="310" height="264" rx="14" class="mc-card-bg"/><rect x="342" y="8" width="310" height="264" rx="14" class="mc-card-bg"/>';
    out+=txt(163,28,'有氧呼吸 · 三阶段',13.5,'middle','mc-svg-h');
    out+=txt(497,28,'无氧呼吸 · 两阶段',13.5,'middle','mc-svg-h');
    out+=hot('site stages','<rect x="24" y="44" width="278" height="46" rx="10" fill="'+s+'" fill-opacity=".12" stroke="'+s+'" stroke-width="1.5"/><text x="36" y="62" font-size="9.8" font-weight="700">第一阶段 · 细胞质基质</text><text x="36" y="78" font-size="9.2">葡萄糖 → 丙酮酸 + [H] + 少量能量</text>');
    out+='<path d="M163 90 V104 M157 98 L163 106 L169 98" fill="none" stroke="'+o+'" stroke-width="1.8"/>';
    out+=hot('site stages matter','<rect x="24" y="108" width="278" height="46" rx="10" fill="'+o+'" fill-opacity=".12" stroke="'+o+'" stroke-width="1.5"/><text x="36" y="126" font-size="9.8" font-weight="700">第二阶段 · 线粒体基质</text><text x="36" y="142" font-size="9.2">丙酮酸 + H₂O → CO₂ + [H] + 少量能量</text>');
    out+='<path d="M163 154 V168 M157 162 L163 170 L169 162" fill="none" stroke="'+v+'" stroke-width="1.8"/>';
    out+=hot('site stages matter energy','<rect x="24" y="172" width="278" height="46" rx="10" fill="'+g+'" fill-opacity=".12" stroke="'+g+'" stroke-width="1.5"/><text x="36" y="190" font-size="9.8" font-weight="700">第三阶段 · 线粒体内膜</text><text x="36" y="206" font-size="9.2">[H] + O₂ → H₂O + 大量能量（合成大量 ATP）</text>');
    out+='<line x1="24" y1="224" x2="302" y2="224" stroke="var(--line-soft)" stroke-width="1"/>';
    out+=txt(163,238,'总反应：C₆H₁₂O₆ + 6O₂ + 6H₂O → 6CO₂ + 12H₂O + 能量',8.4,'middle');
    out+=txt(163,252,'O₂ 只在第三阶段参与；CO₂ 产生于第二阶段',8.4,'middle');
    out+=txt(163,266,'H₂O：第二阶段消耗，第三阶段生成；第三阶段释能最多',8.4,'middle');
    out+=hot('site stages','<rect x="358" y="44" width="278" height="50" rx="10" fill="'+s+'" fill-opacity=".12" stroke="'+s+'" stroke-width="1.5"/><text x="370" y="63" font-size="9.8" font-weight="700">第一阶段 · 细胞质基质</text><text x="370" y="80" font-size="9.2">葡萄糖 → 丙酮酸 + [H] + 少量能量（合成少量 ATP）</text>');
    out+='<path d="M497 94 V108 M491 102 L497 110 L503 102" fill="none" stroke="'+o+'" stroke-width="1.8"/>';
    out+=hot('product','<rect x="358" y="114" width="132" height="58" rx="10" fill="'+p+'" fill-opacity=".14" stroke="'+p+'" stroke-width="1.5"/><text x="424" y="134" text-anchor="middle" font-size="10" font-weight="700">乳酸发酵</text><text x="424" y="151" text-anchor="middle" font-size="8.8">丙酮酸 + [H] → 乳酸</text><text x="424" y="164" text-anchor="middle" font-size="8.6">不产生 CO₂</text>');
    out+=hot('product matter','<rect x="504" y="114" width="132" height="58" rx="10" fill="'+o+'" fill-opacity=".14" stroke="'+o+'" stroke-width="1.5"/><text x="570" y="134" text-anchor="middle" font-size="10" font-weight="700">酒精发酵</text><text x="570" y="151" text-anchor="middle" font-size="8.8">丙酮酸 + [H] → 酒精 + CO₂</text><text x="570" y="164" text-anchor="middle" font-size="8.6">第二阶段不释放能量</text>');
    out+='<line x1="358" y1="182" x2="636" y2="182" stroke="var(--line-soft)" stroke-width="1"/>';
    out+=hot('energy condition matter','<text x="497" y="198" text-anchor="middle" font-size="9" font-weight="600">不需要 O₂ · 全过程在细胞质基质 · 只在第一阶段释放少量能量</text><text x="497" y="216" text-anchor="middle" font-size="8.7">乳酸发酵：乳酸菌、人和动物骨骼肌细胞、马铃薯块茎、玉米胚</text><text x="497" y="232" text-anchor="middle" font-size="8.7">酒精发酵：酵母菌、多数植物细胞（如水淹的根）</text><text x="497" y="248" text-anchor="middle" font-size="8.7">产物类型由酶决定；人体肌细胞无氧呼吸只产乳酸、不产 CO₂</text>');
    out+=txt(330,278,'O₂ 只参与有氧呼吸第三阶段；无氧呼吸第二阶段不生成 ATP（示意图，不按比例）',8.6,'middle');
    out+='</svg>';
    return out;
  }
  function visualHtml(t){
    var fn={cell:svgCell,plantanimal:svgPlantAnimal,transport:svgTransport,biomacro:svgBiomacro,dnarna:svgDnaRna,photosynthesis:svgPhotosynthesis,respiration:svgRespiration}[t.diagram];
    return fn?fn():'';
  }
  function renderTopics(){
    var keys=Object.keys(TOPICS);
    topicsEl.innerHTML=keys.map(function(k){
      return '<button type="button" class="model-chip mc-topic'+(state.topic===k?' on':'')+'" data-topic="'+k+'" role="tab" aria-selected="'+(state.topic===k?'true':'false')+'">'+esc(TOPICS[k].title)+'</button>';
    }).join('');
  }
  function renderVisual(t){
    visualTitleEl.textContent=t.title;
    visualKindEl.textContent=t.kind;
    visualEl.innerHTML=visualHtml(t);
    visualEl.querySelectorAll('[data-dims]').forEach(function(g){
      g.addEventListener('click',function(){
        var ids=(g.getAttribute('data-dims')||'').split(/\s+/), id=ids[0];
        if(id && dimOf(t,id)) selectDim(id);
      });
      g.addEventListener('keydown',function(ev){ if(ev.key==='Enter'||ev.key===' '){ ev.preventDefault(); g.dispatchEvent(new Event('click')); } });
    });
    var names=t.cols.map(function(c){ return c.name+'（'+c.sub+'）'; }).join(' · ');
    legendEl.textContent='列：'+names+'；点图内高亮结构或表格行切换当前维度；关系节点可定位维度或跨主题跳转。';
  }
  function syncHot(t){
    if(!visualEl) return;
    visualEl.querySelectorAll('[data-dims]').forEach(function(g){
      var ids=(g.getAttribute('data-dims')||'').split(/\s+/);
      g.classList.toggle('on',ids.indexOf(state.dim)>=0);
    });
  }
  function renderTable(t){
    var dims=t.dims||[];
    var vis=dims.filter(function(d){ return !state.diffOnly || isDiff(d); });
    var hidden=dims.length-vis.length;
    var revealTotal=vis.length*t.cols.length, revealN=0;
    vis.forEach(function(d){ t.cols.forEach(function(c){ if(state.revealed[d.id+'|'+c.key]) revealN++; }); });
    function colHead(c){ return '<th scope="col"><b>'+esc(c.name)+'</b>'+(c.en?'<span class="mc-en">'+esc(c.en)+'</span>':'')+'<small>'+esc(c.sub||'')+'</small></th>'; }
    var head='';
    if(t.groups && t.groups.length){
      var colMap={}; t.cols.forEach(function(c){ colMap[c.key]=c; });
      var groupCells=t.groups.map(function(g){
        var span=(g.keys||[]).filter(function(k){ return colMap[k]; }).length;
        return '<th scope="colgroup" colspan="'+span+'" class="mc-group"><b>'+esc(g.label)+'</b>'+(g.hint?'<small>'+esc(g.hint)+'</small>':'')+'</th>';
      }).join('');
      head='<thead><tr><th scope="col" rowspan="2" class="mc-dim-head">对比维度</th>'+groupCells+'</tr><tr>'+t.cols.map(colHead).join('')+'</tr></thead>';
    }else{
      head='<thead><tr><th scope="col" class="mc-dim-head">对比维度</th>'+t.cols.map(colHead).join('')+'</tr></thead>';
    }
    function dimRow(d){
      var diff=isDiff(d), cells=d.values.map(function(val,idx){
        var c=t.cols[idx]||{key:'c'+idx}, rk=d.id+'|'+c.key, rev=state.blind && !state.revealed[rk];
        return '<td class="mc-val'+(rev?' is-hidden':'')+'" data-dim="'+esc(d.id)+'" data-col="'+esc(c.key)+'" data-reveal="'+esc(rk)+'" tabindex="'+(state.blind?'0':'-1')+'"><span class="mc-val-txt">'+esc(val)+'</span>'+(rev?'<span class="mc-mask">点击揭晓</span>':'')+'</td>';
      }).join('');
      return '<tr class="mc-row'+(state.dim===d.id?' sel':'')+'" data-dim="'+esc(d.id)+'"><th scope="row"><button type="button" class="mc-dim-btn" data-dim="'+esc(d.id)+'">'+esc(d.label)+'</button>'+(d.exam?'<span class="mc-exam">高频</span>':'')+(diff?'<span class="mc-diff">差异</span>':'<span class="mc-same">相同</span>')+'</th>'+cells+'</tr>';
    }
    var rows=[];
    var secs=t.sections && t.sections.length ? t.sections : [{id:'',label:''}];
    secs.forEach(function(sec){
      var list=vis.filter(function(d){ return !sec.id || d.sec===sec.id; });
      if(!list.length) return;
      if(sec.label) rows.push('<tr class="mc-sec"><th colspan="'+(t.cols.length+1)+'" scope="rowgroup"><b>'+esc(sec.label)+'</b></th></tr>');
      list.forEach(function(d){ rows.push(dimRow(d)); });
    });
    tableEl.innerHTML=head+'<tbody>'+rows.join('')+'</tbody>';
    var info='显示 '+vis.length+' / '+dims.length+' 个维度';
    if(state.diffOnly) info+='（已隐藏 '+hidden+' 个相同维度）';
    if(state.blind) info+=' · 已揭晓 '+revealN+' / '+revealTotal;
    countEl.textContent=info;
  }
  function renderCheck(t){
    var d=dimOf(t,state.dim)||t.dims[0];
    var use=(t.examUse||[]).map(function(s){ return '<li>'+esc(s)+'</li>'; }).join('');
    checkEl.innerHTML='<div class="mc-check-head"><b>当前维度 · '+esc(d.label)+'</b>'+(d.exam?'<span class="mc-exam">考试高频</span>':'')+'</div>'
      +'<p class="note" style="margin:4px 0">'+esc(d.note||'')+'</p>'
      +'<p class="mc-tip"><b>易错 / 辨析：</b>'+esc(d.tip||'')+'</p>'
      +(use?'<div class="mc-exam-use"><b>考场判定模板</b><ol>'+use+'</ol></div>':'')
      +'<p class="mc-check-q"><b>遮答自查：</b>'+esc(t.check||'')+'</p>';
  }
  function nodeHtml(t,id){
    var n=(t.graph.nodes||{})[id]||{label:id};
    var cls='mc-node', attrs=' data-node="'+esc(id)+'"';
    if(n.topic){ cls+=' is-cross'; attrs+=' data-topic-link="'+esc(n.topic)+'"'; }
    if(n.dim) attrs+=' data-dim-link="'+esc(n.dim)+'"';
    var out='<button type="button" class="'+cls+'"'+attrs+'>'+esc(n.label)+'</button>';
    if(n.model) out+='<button type="button" class="mc-node-jump" data-model-link="'+esc(n.model)+'" aria-label="打开'+esc(n.label)+'模型">模型</button>';
    if(n.note) out+='<small class="mc-node-note">'+esc(n.note)+'</small>';
    return out;
  }
  function relationTreeHtml(t){
    var g=t.graph||{}, nodes=g.nodes||{}, edges=g.edges||[];
    var kids={}, childSet={};
    edges.forEach(function(e){
      if(e.type!=='class') return;
      var tos=Array.isArray(e.to)?e.to:[e.to];
      if(!kids[e.from]) kids[e.from]=[];
      tos.forEach(function(to){
        if(nodes[to] && kids[e.from].indexOf(to)<0){ kids[e.from].push(to); childSet[to]=true; }
      });
    });
    var roots=Object.keys(nodes).filter(function(id){ return kids[id] && !childSet[id]; });
    var seen={};
    function branch(id){
      if(seen[id]) return '';
      seen[id]=true;
      var ch=kids[id]||[];
      var out='<li><span class="mc-tree-node">'+nodeHtml(t,id)+'</span>';
      if(ch.length) out+='<ul>'+ch.map(branch).join('')+'</ul>';
      out+='</li>';
      return out;
    }
    var html=roots.map(branch).join('');
    Object.keys(kids).forEach(function(id){ if(!seen[id]) html+=branch(id); });
    return html?'<ul class="mc-tree">'+html+'</ul>':'';
  }
  function nodeLabel(t,id){
    var n=(t.graph.nodes||{})[id];
    return n && n.label ? n.label : id;
  }
  function edgePhrase(t,e){
    var from=nodeLabel(t,e.from), to=(Array.isArray(e.to)?e.to:[e.to]).map(function(id){ return nodeLabel(t,id); }).join(' + ');
    if(e.type==='class') return from+' ⊃ '+to;
    if(e.type==='part') return from+' = '+to;
    if(e.type==='parallel') return from+' ↔ '+to;
    if(e.type==='flow') return from+' →'+(e.verb?'（'+e.verb+'）':'')+to;
    if(e.type==='condition') return from+' —'+(e.verb||'需要')+'→ '+to;
    if(e.type==='contrast') return from+' ≠ '+to;
    if(e.type==='bridge') return from+' ⇢ '+to;
    return from+' → '+to;
  }
  function edgeHtml(t,e){
    var nodes=t.graph.nodes||{};
    var tos=Array.isArray(e.to)?e.to:[e.to];
    var dim=e.dim||'', crossTopic='';
    for(var i=0;i<tos.length;i++){
      var n=nodes[tos[i]];
      if(n && n.topic){ crossTopic=n.topic; if(!dim && n.dim) dim=n.dim; break; }
    }
    var cls='mc-rel', attrs=' data-rel="'+esc(e.type)+'"';
    if(crossTopic){
      cls+=' mc-rel-btn is-cross';
      attrs+=' data-topic-link="'+esc(crossTopic)+'"';
      if(dim) attrs+=' data-dim-link="'+esc(dim)+'"';
    }else if(dim && dimOf(t,dim)){
      cls+=' mc-rel-btn';
      attrs+=' data-dim-link="'+esc(dim)+'"';
    }
    var text=esc(edgePhrase(t,e)+(e.note?'：'+e.note:''));
    var chip=cls.indexOf('mc-rel-btn')>=0?'<button type="button" class="'+cls+'"'+attrs+'>'+text+'</button>':'<span class="'+cls+'"'+attrs+'>'+text+'</span>';
    var modelKeys=[];
    [e.from].concat(tos).forEach(function(id){
      var n=nodes[id];
      if(n && n.model && modelKeys.indexOf(n.model)<0) modelKeys.push(n.model);
    });
    if(!modelKeys.length) return chip;
    return '<span class="mc-rel-item">'+chip+modelKeys.map(function(k){
      var label=nodeLabel(t,Object.keys(nodes).filter(function(id){ return nodes[id].model===k; })[0]||k);
      return '<button type="button" class="mc-node-jump" data-model-link="'+esc(k)+'" aria-label="打开'+esc(label)+'模型">模型</button>';
    }).join('')+'</span>';
  }
  function renderRelations(t){
    if(!relEl) return;
    var g=t.graph||{}, nodes=g.nodes||{}, edges=g.edges||[];
    if(!edges.length){ relEl.hidden=true; relEl.innerHTML=''; return; }
    relEl.hidden=false;
    var tree=relationTreeHtml(t);
    var order=REL_ORDER.filter(function(type){ return edges.some(function(e){ return e.type===type; }); });
    var groups=order.map(function(type){
      var def=REL_TYPES[type]||{label:type,hint:''};
      var chips=edges.filter(function(e){ return e.type===type; }).map(function(e){ return edgeHtml(t,e); }).join('');
      return '<div class="mc-rel-group" data-rel-group="'+esc(type)+'"><div class="mc-rel-type"><b>'+esc(def.label)+'</b><small>'+esc(def.hint)+'</small></div><div class="mc-rel-list">'+chips+'</div></div>';
    }).join('');
    relEl.innerHTML='<div class="mc-rel-head"><span class="mc-rel-k">概念关系</span><span class="mc-rel-legend">上下位看“是不是” · 组成看“由什么构成” · 并列看同层差异 · 流程看转化 · 条件看需要与提供 · 易混看“不等同” · 跨主题可跳转</span></div>'
      +'<div class="mc-graph">'
      +(tree?'<div class="mc-tree-wrap"><div class="mc-graph-title">从属层级 <small>上位 → 下位；点节点定位维度</small></div>'+tree+'</div>':'')
      +'<div class="mc-edge-groups">'+groups+'</div>'
      +'</div>';
  }
  function renderTerms(t){
    if(!termsEl) return;
    var list=t.terms||[];
    if(!list.length){ termsEl.hidden=true; termsEl.innerHTML=''; return; }
    termsEl.hidden=false;
    termsEl.innerHTML='<div class="mc-sec-title"><h2>术语与缩写</h2><span class="note">统一写法：中文名（英文全称 / 缩写）；先核对归属，再记区别</span></div>'
      +'<div class="mc-terms-wrap"><table class="mc-terms-table"><thead><tr><th scope="col">术语 / 缩写</th><th scope="col">规范全称 / 形式</th><th scope="col">用法与边界</th></tr></thead><tbody>'
      +list.map(function(x){
        var head='<b>'+esc(x.term)+'</b>'+(x.abbr&&x.abbr!==x.term?'<small>'+esc(x.abbr)+'</small>':'');
        return '<tr><th scope="row">'+head+'</th><td>'+esc(x.full||'')+'</td><td>'+esc(x.note||'')+'</td></tr>';
      }).join('')
      +'</tbody></table></div>';
  }
  function renderLinks(t){
    if(!linksEl) return;
    var list=t.links||[];
    linksEl.innerHTML=list.length?'<span class="mc-links-k">联动</span>'+list.map(function(l){
      if(l.act==='model') return '<button type="button" class="btn small mc-link" data-model-link="'+esc(l.key)+'">'+esc(l.label)+'</button>';
      return '<a class="btn small mc-link" href="'+esc(l.href)+'">'+esc(l.label)+'</a>';
    }).join(''):'';
  }
  function syncButtons(){
    if(diffBtn){ diffBtn.classList.toggle('on',state.diffOnly); diffBtn.classList.toggle('primary',state.diffOnly); diffBtn.setAttribute('aria-pressed',state.diffOnly?'true':'false'); diffBtn.textContent=state.diffOnly?'只看差异 ✓':'只看差异'; }
    if(blindBtn){ blindBtn.classList.toggle('on',state.blind); blindBtn.classList.toggle('primary',state.blind); blindBtn.setAttribute('aria-pressed',state.blind?'true':'false'); blindBtn.textContent=state.blind?'遮答自测中 ✓':'遮住答案·自测'; }
  }
  function renderAll(){
    var t=topic();
    renderTopics();
    leadEl.textContent=t.lead;
    titleEl.textContent=t.title;
    root.classList.toggle('mc-four-col', t.cols.length>=4);
    renderRelations(t);
    renderVisual(t);
    syncHot(t);
    renderTable(t);
    renderCheck(t);
    renderTerms(t);
    renderLinks(t);
    syncButtons();
  }
  function setTopic(key,opts){
    if(!TOPICS[key]) return;
    state.topic=key;
    state.dim=(TOPICS[key].dims[0]||{}).id||'';
    state.diffOnly=false;
    state.blind=false;
    state.revealed={};
    if(root && root.style.display!=='none') renderAll();
    if(!opts || !opts.noHash){ try{ history.replaceState(null,'','#compare-'+key); }catch(e){} }
  }
  function selectDim(id){
    var t=topic();
    if(!dimOf(t,id)) return;
    state.dim=id;
    renderTable(t); renderCheck(t); syncHot(t);
  }
  function toggleDiff(){
    state.diffOnly=!state.diffOnly;
    var t=topic();
    if(state.diffOnly && !dimOf(t,state.dim)){ var first=(t.dims||[]).filter(isDiff)[0]; if(first) state.dim=first.id; }
    renderAll();
  }
  function toggleBlind(){
    state.blind=!state.blind;
    state.revealed={};
    renderTable(topic());
    syncButtons();
  }
  function handleRelClick(ev){
    var modelBtn=ev.target.closest('[data-model-link]');
    if(modelBtn){ if(window.ModelLab && window.ModelLab.openModel) window.ModelLab.openModel(modelBtn.getAttribute('data-model-link')); return; }
    var topicBtn=ev.target.closest('[data-topic-link]');
    if(topicBtn){
      var key=topicBtn.getAttribute('data-topic-link'), dim=topicBtn.getAttribute('data-dim-link');
      if(TOPICS[key]){ setTopic(key); if(dim) selectDim(dim); }
      return;
    }
    var dimBtn=ev.target.closest('[data-dim-link]');
    if(dimBtn){
      var id=dimBtn.getAttribute('data-dim-link');
      if(dimOf(topic(),id)){
        selectDim(id);
        var row=tableEl?tableEl.querySelector('tr.mc-row[data-dim="'+id+'"]'):null;
        if(row && row.scrollIntoView) row.scrollIntoView({block:'nearest'});
      }
    }
  }
  function init(){
    if(root) return;
    root=$('#modelCompare');
    if(!root) return;
    topicsEl=$('#mcTopics'); leadEl=$('#mcLead'); titleEl=$('#mcTitle'); countEl=$('#mcCount');
    tableEl=$('#mcTable'); visualEl=$('#mcModel'); visualTitleEl=$('#mcModelTitle'); visualKindEl=$('#mcModelKind');
    legendEl=$('#mcLegend'); checkEl=$('#mcCheck'); diffBtn=$('#mcDiff'); blindBtn=$('#mcBlind'); saveBtn=$('#mcSave');
    relEl=$('#mcRelations'); termsEl=$('#mcTerms'); linksEl=$('#mcLinks');
    if(!topicsEl || !tableEl) return;
    if(!TOPICS[state.topic]) state.topic=Object.keys(TOPICS)[0]||'cell';
    state.dim=(topic().dims[0]||{}).id||'';
    renderAll();
    if(relEl) relEl.addEventListener('click',handleRelClick);
    if(linksEl) linksEl.addEventListener('click',function(ev){
      var b=ev.target.closest('[data-model-link]');
      if(b && window.ModelLab && window.ModelLab.openModel) window.ModelLab.openModel(b.getAttribute('data-model-link'));
    });
    topicsEl.addEventListener('click',function(ev){ var b=ev.target.closest('[data-topic]'); if(b) setTopic(b.dataset.topic); });
    tableEl.addEventListener('click',function(ev){
      var val=ev.target.closest('.mc-val');
      if(val && state.blind){
        var rk=val.dataset.reveal;
        if(!state.revealed[rk]){ state.revealed[rk]=true; renderTable(topic()); }
        return;
      }
      var rowBtn=ev.target.closest('[data-dim]');
      if(rowBtn){ selectDim(rowBtn.dataset.dim); }
    });
    tableEl.addEventListener('keydown',function(ev){
      if(ev.key!=='Enter' && ev.key!==' ') return;
      var val=ev.target.closest('.mc-val');
      if(val && state.blind){ ev.preventDefault(); var rk=val.dataset.reveal; if(!state.revealed[rk]){ state.revealed[rk]=true; renderTable(topic()); } return; }
      var rowBtn=ev.target.closest('[data-dim]'); if(rowBtn){ ev.preventDefault(); selectDim(rowBtn.dataset.dim); }
    });
    if(diffBtn) diffBtn.addEventListener('click',toggleDiff);
    if(blindBtn) blindBtn.addEventListener('click',toggleBlind);
    if(saveBtn) saveBtn.addEventListener('click',function(){
      var t=topic(), d=dimOf(t,state.dim)||t.dims[0];
      if(window.LabNotebook) window.LabNotebook.add({lab:'模型 · 多维对比',experiment:t.title,summary:'当前维度：'+d.label+'；'+t.cols.map(function(c,i){ return c.name+'：'+(d.values[i]||''); }).join('；')});
      saveBtn.textContent='已保存 ✓'; saveBtn.disabled=true; setTimeout(function(){ if(saveBtn.isConnected){ saveBtn.textContent='保存到记录本'; saveBtn.disabled=false; } },1600);
    });
    var resetBtn=$('#compareReset');
    if(resetBtn) resetBtn.addEventListener('click',resetAll);
    var h=(location.hash||'').replace(/^#/,'');
    if(h.indexOf('compare-')===0 && TOPICS[h.slice(8)]) setTopic(h.slice(8),{noHash:true});
  }
  function resetAll(){
    var key=Object.keys(TOPICS)[0]||state.topic;
    state.topic=key; state.dim=(TOPICS[key].dims[0]||{}).id||''; state.diffOnly=false; state.blind=false; state.revealed={};
    if(root) renderAll();
    try{ history.replaceState(null,'','#compare-'+key); }catch(e){}
  }
  window.ModelCompare={
    version:'1.2.1',
    dataVersion:(DATA&&DATA.version)||'',
    keys:Object.keys(TOPICS),
    relationTypes:REL_TYPES,
    state:state,
    onShow:function(){ init(); if(root) renderAll(); },
    open:function(key,opts){
      init();
      if(window.ModelLab && window.ModelLab.setMode) window.ModelLab.setMode('compare');
      if(key && TOPICS[key]) setTopic(key,opts);
      else if(root) renderAll();
    },
    setTopic:function(key,opts){ init(); setTopic(key,opts); },
    selectDim:function(id){ init(); selectDim(id); },
    toggleDiff:function(){ init(); toggleDiff(); },
    toggleBlind:function(){ init(); toggleBlind(); },
    reset:function(){ init(); resetAll(); },
    topic:function(k){ return TOPICS[k]||null; }
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();