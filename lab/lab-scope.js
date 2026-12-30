(function(){
  function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
  function rr(ctx,x,y,w,h,r){ r=Math.min(r,w/2,h/2); ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
  function rng(seed){ var s=seed>>>0; return function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }
  function fmtNum(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' '); }
  function fmtMag(base,zoom){ if(!base) return ''; var step=base>=1000?500:10; return fmtNum(Math.max(step,Math.round(base*zoom/step)*step)); }
  var GRAIN=(function(){ var r=rng(20261220), a=[]; for(var i=0;i<170;i++) a.push([r(),r(),.35+r()*1.15,.018+r()*.045]); return a; })();
  var RODS=(function(){ var r=rng(4107), a=[]; for(var i=0;i<54;i++) a.push({x:r(),y:r(),ang:(r()-.5)*3.14,len:11+r()*12,w:4.6+r()*1.8,ph:r()*6.28,dv:r()*.5+.2,div:i%9===0}); return a; })();
  var DATA={
    cell:{
      schema:{tag:'结构示意',sub:'颜色区隔各部分；可拖动观察、滚轮缩放',shortSub:'颜色仅用于区分结构',visible:'细胞壁、细胞膜、细胞质、细胞核、液泡、叶绿体、线粒体、内质网、高尔基体、核糖体',hidden:'示意色不代表真实显微颜色；真实显微视野见“光镜”与“电镜”',mag:0,barLabel:'',barPx:0},
      light:{tag:'光镜 · 明场',sub:'黑藻叶肉细胞临时装片 · 未染色（叶绿体天然绿色）',shortSub:'黑藻叶肉细胞 · 叶绿体天然绿色',visible:'细胞壁、细胞核（染色后更清晰）、液泡、叶绿体、细胞质',hidden:'细胞膜、线粒体、内质网、高尔基体、核糖体等属亚显微结构，光镜下不可分辨',mag:400,barLabel:'50 μm',barPx:58},
      tem:{tag:'透射电镜 TEM · 亚显微结构',sub:'超薄切片 · 重金属染色（教学模式图）',shortSub:'超薄切片 · 重金属染色',visible:'细胞壁、细胞膜、液泡与液泡膜、细胞核（核膜/核孔/核仁）、叶绿体（基粒/类囊体）、线粒体（嵴）、内质网、核糖体、高尔基体、囊泡',hidden:'电镜观察的是死细胞；标本经固定、脱水、包埋、超薄切片与染色',mag:8000,barLabel:'0.5 μm',barPx:56}
    },
    animalcell:{
      schema:{tag:'结构示意',sub:'颜色区隔各部分；可拖动观察、滚轮缩放',shortSub:'颜色仅用于区分结构',visible:'细胞膜、细胞质、细胞核、线粒体、内质网、高尔基体、溶酶体、中心体、核糖体',hidden:'示意色不代表真实显微颜色；真实显微视野见“光镜”与“电镜”',mag:0,barLabel:'',barPx:0},
      light:{tag:'光镜 · 明场',sub:'口腔上皮细胞临时装片 · 亚甲基蓝染色',shortSub:'口腔上皮细胞 · 亚甲基蓝染色',visible:'细胞轮廓、细胞核、核仁、细胞质',hidden:'细胞膜本身在光镜下不可分辨；线粒体、内质网、高尔基体、溶酶体、中心体、核糖体属亚显微结构',mag:400,barLabel:'20 μm',barPx:62},
      tem:{tag:'透射电镜 TEM · 亚显微结构',sub:'超薄切片 · 重金属染色（教学模式图）',shortSub:'超薄切片 · 重金属染色',visible:'细胞膜与微绒毛、细胞核（核膜/核孔/核仁）、线粒体（嵴）、粗面/滑面内质网、高尔基体、溶酶体、中心体（两个中心粒）、核糖体、囊泡',hidden:'动物细胞无细胞壁、无叶绿体、无大液泡；电镜标本为死细胞',mag:8000,barLabel:'0.5 μm',barPx:56}
    },
    prokcell:{
      schema:{tag:'结构示意',sub:'颜色区隔各部分；可拖动观察、滚轮缩放',shortSub:'颜色仅用于区分结构',visible:'荚膜、细胞壁、细胞膜、细胞质、拟核、质粒、核糖体、鞭毛、菌毛',hidden:'示意色不代表真实显微颜色；真实显微视野见“光镜”与“电镜”',mag:0,barLabel:'',barPx:0},
      light:{tag:'光镜 · 油镜 1000×',sub:'细菌涂片 · 革兰染色（阳性紫色）',shortSub:'细菌涂片 · 革兰染色',visible:'菌体形态（杆状/球状）、大小与排列方式',hidden:'拟核、质粒、核糖体、细胞膜、荚膜、鞭毛、菌毛均属亚显微或特殊结构，普通光镜下不可分辨',mag:1000,barLabel:'5 μm',barPx:58},
      tem:{tag:'透射电镜 TEM · 亚显微结构',sub:'细菌超薄切片 · 重金属染色（模式化）',shortSub:'超薄切片 · 重金属染色',visible:'荚膜、肽聚糖细胞壁、细胞膜、核糖体（唯一的细胞器）、拟核（环状 DNA）、质粒、鞭毛与基体、菌毛',hidden:'原核细胞没有核膜包被的细胞核，也没有线粒体、叶绿体、内质网、高尔基体等膜结合细胞器',mag:20000,barLabel:'200 nm',barPx:58}
    }
  };
  var PROK_VARIANTS={
    bacteria:{
      name:'原核细胞（细菌）结构',en:'Prokaryotic cell (bacterium)',
      geometry:'荚膜 · 细胞壁 · 细胞膜 · 细胞质 · 拟核 · 质粒 · 鞭毛',bondType:'肽聚糖细胞壁 · 磷脂双分子层',
      note:'原核细胞没有被核膜包被的细胞核，遗传物质 DNA 集中在拟核区域；只有核糖体一种细胞器，没有内质网、高尔基体、线粒体、叶绿体等。细菌细胞外还有细胞壁，部分细菌具有荚膜和鞭毛。',
      watch:'拟核是环状 DNA 分子集中分布的区域，无核膜、无核仁；质粒是小型环状 DNA，常与抗生素抗性有关；蓝细菌无叶绿体但含光合色素，能进行光合作用。',
      scopes:{schema:{sub:'颜色区隔各部分；可拖动观察、滚轮缩放；可切换蓝细菌与支原体',shortSub:'可切换蓝细菌 / 支原体',visible:'荚膜、细胞壁、细胞膜、细胞质、拟核、质粒、核糖体、鞭毛、菌毛',hidden:'示意色不代表真实显微颜色；真实显微视野见“光镜”与“电镜”'}}
    },
    cyano:{
      name:'蓝细菌（原核 · 光合）',en:'Cyanobacterium',
      geometry:'细胞壁 · 细胞膜 · 细胞质 · 拟核 · 质粒 · 光合片层 · 核糖体',bondType:'肽聚糖细胞壁 · 磷脂双分子层 · 光合色素',
      note:'蓝细菌是原核生物，没有核膜包被的细胞核，遗传物质集中在拟核；细胞质中没有叶绿体，但含有光合片层及叶绿素、藻蓝素，能进行光合作用。',
      watch:'常见蓝细菌：颤蓝细菌、念珠蓝细菌、色球蓝细菌、发菜；富营养化水体中蓝细菌大量繁殖可形成水华。',
      scopes:{
        schema:{tag:'结构示意 · 蓝细菌',sub:'无叶绿体，含光合片层与藻蓝素 / 叶绿素；可拖动观察、滚轮缩放',shortSub:'无叶绿体，含光合色素',visible:'细胞壁、细胞膜、细胞质、拟核、质粒、核糖体、光合片层、藻蓝素 / 叶绿素',hidden:'蓝细菌是原核生物，没有叶绿体；光合色素分布在光合片层上；示意色不代表真实显微颜色'},
        light:{tag:'光镜 · 油镜 1000×',sub:'颤蓝细菌 / 念珠蓝细菌 · 水浸片（未染色）',shortSub:'蓝细菌 · 水浸片',visible:'蓝绿色丝状或单细胞菌体，部分种类可见异形胞',hidden:'光合片层、藻蓝素、叶绿素、拟核、核糖体属亚显微结构，普通光镜下不可细辨',mag:1000,barLabel:'10 μm',barPx:56},
        tem:{tag:'透射电镜 TEM · 亚显微结构',sub:'蓝细菌超薄切片 · 重金属染色（模式化）',shortSub:'蓝细菌超薄切片',visible:'细胞壁、细胞膜、光合片层（类囊体）、藻蓝素 / 叶绿素、拟核（环状 DNA）、核糖体',hidden:'蓝细菌没有叶绿体，光合片层不是叶绿体；原核细胞没有核膜包被的细胞核；电镜标本为死细胞',mag:20000,barLabel:'200 nm',barPx:58}
      }
    },
    myco:{
      name:'支原体（原核 · 无细胞壁）',en:'Mycoplasma',
      geometry:'细胞膜 · 细胞质 · 拟核 · 质粒 · 核糖体（无细胞壁）',bondType:'磷脂双分子层 · 无细胞壁',
      note:'支原体是一类没有细胞壁的原核生物，形态可变；最外层是细胞膜，只有核糖体一种细胞器，遗传物质集中在拟核。',
      watch:'支原体无细胞壁，因此青霉素、头孢类等抑制细胞壁合成的抗生素不能用来治疗支原体感染；这是支原体与细菌的重要区别。',
      scopes:{
        schema:{tag:'结构示意 · 支原体',sub:'无细胞壁，最外层为细胞膜；可拖动观察、滚轮缩放',shortSub:'无细胞壁，最外层为细胞膜',visible:'细胞膜、细胞质、拟核、质粒、核糖体',hidden:'支原体无细胞壁，形态不固定；没有叶绿体、线粒体等膜结合细胞器；示意色不代表真实显微颜色'},
        light:{tag:'光镜 · 油镜 1000×',sub:'支原体涂片 · 吉姆萨染色（模式化）',shortSub:'支原体涂片',visible:'个体极小、形态多变（球形、丝状等），无固定细胞壁外形',hidden:'支原体无细胞壁；拟核、核糖体、细胞膜等属亚显微结构，普通光镜下难以分辨',mag:1000,barLabel:'1 μm',barPx:58},
        tem:{tag:'透射电镜 TEM · 亚显微结构',sub:'支原体超薄切片 · 重金属染色（模式化）',shortSub:'支原体超薄切片',visible:'细胞膜（三层单位膜）、细胞质、拟核、核糖体',hidden:'支原体无细胞壁，最外层是细胞膜；没有核膜包被的细胞核，也没有线粒体、叶绿体、内质网、高尔基体等膜结合细胞器',mag:30000,barLabel:'100 nm',barPx:58}
      }
    }
  };
  var prokVariant='bacteria';
  function prokCur(){ return PROK_VARIANTS[prokVariant]||PROK_VARIANTS.bacteria; }
  var lastRegions=[];
  function addReg(regions,id,x,y,r,label,en,note){ regions.push({id:id,x:x,y:y,r:r,label:label,en:en,note:note}); }

  function plate(ctx,w,h,key,scope,small){
    ctx.save(); rr(ctx,0,0,w,h,12); ctx.clip();
    var g=ctx.createLinearGradient(0,0,w,h), top, mid, bot;
    if(scope==='light'){
      if(key==='cell'){ top='#f1f3e2'; mid='#e1e8cd'; bot='#cfd8b9'; }
      else if(key==='animalcell'){ top='#eef2f7'; mid='#dde5ef'; bot='#c8d4e3'; }
      else { top='#f4eff8'; mid='#e5dbef'; bot='#d1c3e1'; }
    }else{
      if(key==='cell'){ top='#d7d5cc'; mid='#bdbbb2'; bot='#a5a39b'; }
      else if(key==='animalcell'){ top='#d2d0c9'; mid='#b8b6ae'; bot='#9c9a93'; }
      else { top='#d9d8d2'; mid='#bfbeb7'; bot='#a2a19b'; }
    }
    g.addColorStop(0,top); g.addColorStop(.55,mid); g.addColorStop(1,bot);
    ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
    var rg=ctx.createRadialGradient(w*.38,h*.34,Math.min(w,h)*.08,w*.5,h*.5,Math.max(w,h)*.72);
    rg.addColorStop(0,'rgba(255,255,255,.24)'); rg.addColorStop(.62,'rgba(255,255,255,0)'); rg.addColorStop(1,scope==='light'?'rgba(28,38,30,.28)':'rgba(10,12,14,.30)');
    ctx.fillStyle=rg; ctx.fillRect(0,0,w,h);
    for(var i=0;i<GRAIN.length;i++){ var p=GRAIN[i]; ctx.fillStyle=scope==='light'?'rgba(35,42,34,'+p[3]+')':'rgba(25,27,28,'+(p[3]*1.1)+')'; ctx.beginPath(); ctx.arc(p[0]*w,p[1]*h,p[2],0,Math.PI*2); ctx.fill(); }
    ctx.restore();
  }

  function overlayTop(ctx,w,h,info,opt){
    var small=opt.small, pad=10;
    ctx.save(); ctx.textBaseline='alphabetic'; ctx.textAlign='left';
    var tag=info.tag, sub=small?info.shortSub:info.sub;
    ctx.font='600 '+(small?11:13)+'px "Microsoft YaHei"'; var tw=ctx.measureText(tag).width;
    ctx.font='400 '+(small?9.5:10.5)+'px "Microsoft YaHei"'; tw=Math.max(tw,ctx.measureText(sub).width);
    var pw=Math.min(w-2*pad-(small?0:126),tw+16), ph=small?34:40;
    ctx.fillStyle='rgba(8,13,18,.64)'; rr(ctx,pad,8,pw,ph,8); ctx.fill();
    ctx.fillStyle='#f4f8ff'; ctx.font='600 '+(small?11:13)+'px "Microsoft YaHei"'; ctx.fillText(tag,pad+8,8+(small?14:17));
    ctx.fillStyle='rgba(217,231,245,.88)'; ctx.font='400 '+(small?9.5:10.5)+'px "Microsoft YaHei"'; ctx.fillText(sub,pad+8,8+(small?27:33));
    var zt=(opt.mag?'约 '+opt.mag+'× · ':'')+'视野 '+opt.zoom.toFixed(2)+'×';
    ctx.font='600 '+(small?9.5:10.5)+'px "Microsoft YaHei"'; var zw=ctx.measureText(zt).width+14;
    ctx.fillStyle='rgba(8,13,18,.56)'; rr(ctx,w-pad-zw,8,zw,small?20:22,7); ctx.fill();
    ctx.fillStyle='#e6f1ff'; ctx.textAlign='right'; ctx.fillText(zt,w-pad-7,8+(small?14:15)); ctx.textAlign='left';
    ctx.restore();
  }

  function scaleBar(ctx,w,h,label,px,zoom,dark){
    if(!label||!px) return;
    var bw=Math.max(26,px*zoom);
    if(window.LabSci&&window.LabSci.scaleBar) window.LabSci.scaleBar(ctx,{cx:w-14-bw/2,y:h-15,px:bw,label:label,dark:!!dark,w:w});
  }

  function drawPick(ctx,w,h,regions,pick,zoom,t,panX,panY){
    if(!pick) return;
    var r=null; for(var i=0;i<regions.length;i++) if(regions[i].id===pick){ r=regions[i]; break; }
    if(!r) return;
    var x=w/2+(r.x-w/2)*zoom+(panX||0), y=h/2+(r.y-h/2)*zoom+(panY||0), rad=r.r*zoom;
    var pulse=.5+.5*Math.sin(t*3.2);
    ctx.save();
    ctx.strokeStyle='rgba(255,209,102,'+(.55+.35*pulse)+')'; ctx.lineWidth=2.4; ctx.setLineDash([6,4]);
    ctx.beginPath(); ctx.arc(x,y,rad+6+pulse*2,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
    var text=r.label+(r.en?' · '+r.en:''); ctx.font='600 11px "Microsoft YaHei"'; var tw=ctx.measureText(text).width+16;
    var bx=clamp(x-tw/2,8,w-tw-8), by=y-rad-32; if(by<46) by=clamp(y+rad+12,46,h-38);
    ctx.fillStyle='rgba(8,13,18,.88)'; rr(ctx,bx,by,tw,24,7); ctx.fill(); ctx.strokeStyle='rgba(255,209,102,.75)'; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle='#ffe9b8'; ctx.textAlign='left'; ctx.fillText(text,bx+8,by+16);
    ctx.strokeStyle='rgba(255,209,102,.65)'; ctx.beginPath(); ctx.moveTo(clamp(x,bx+8,bx+tw-8),by+(by<y?24:0)); ctx.lineTo(x,y-rad-4); ctx.stroke();
    ctx.restore();
  }

  function poly(ctx,pts){ ctx.beginPath(); ctx.moveTo(pts[0][0],pts[0][1]); for(var i=1;i<pts.length;i++) ctx.lineTo(pts[i][0],pts[i][1]); ctx.closePath(); }
  function oct(x0,y0,x1,y1,c){ return [[x0+c,y0],[x1-c,y0],[x1,y0+c],[x1,y1-c],[x1-c,y1],[x0+c,y1],[x0,y1-c],[x0,y0+c]]; }
  function insideEllipse(x,y,cx,cy,rx,ry){ var dx=(x-cx)/rx, dy=(y-cy)/ry; return dx*dx+dy*dy<1; }

  function cellPoly(bx,by,cw,ch,seed){
    var m=3.5, j=Math.sin(seed*1.9)*2, k=Math.sin(seed*.7+1)*1.6;
    return [[bx+m+j,by+m],[bx+cw*.34,by+m+1],[bx+cw*.67,by+m-k],[bx+cw-m,by+m+j],[bx+cw-m-k,by+ch*.5],[bx+cw-m,by+ch-m-j],[bx+cw*.66,by+ch-m+1],[bx+cw*.33,by+ch-m+k],[bx+m+j*.6,by+ch-m],[bx+m,by+ch*.5]];
  }

  function drawPlantLight(ctx,w,h,t,small,regions){
    var top=small?46:54, bottom=h-42, left=8, right=w-8;
    var cols=small?2:3, rows=2, gw=right-left, gh=bottom-top, cw=gw/cols, ch=gh/rows;
    for(var r=0;r<rows;r++) for(var c=0;c<cols;c++){
      var bx=left+c*cw, by=top+r*ch, seed=r*7+c*3+1;
      var p=cellPoly(bx,by,cw,ch,seed);
      ctx.save();
      poly(ctx,p); ctx.fillStyle='rgba(232,240,214,.72)'; ctx.fill();
      ctx.strokeStyle='rgba(214,228,190,.9)'; ctx.lineWidth=7; ctx.lineJoin='round'; poly(ctx,p); ctx.stroke();
      ctx.strokeStyle='rgba(105,135,82,.92)'; ctx.lineWidth=2.2; poly(ctx,p); ctx.stroke();
      var vw=cw*.58, vh=ch*.54, vx=bx+cw*.5, vy=by+ch*.52;
      rr(ctx,vx-vw/2,vy-vh/2,vw,vh,Math.min(vw,vh)*.22);
      var vg=ctx.createLinearGradient(vx-vw/2,vy-vh/2,vx+vw/2,vy+vh/2); vg.addColorStop(0,'rgba(236,244,222,.75)'); vg.addColorStop(1,'rgba(208,224,190,.45)');
      ctx.fillStyle=vg; ctx.fill(); ctx.strokeStyle='rgba(126,156,108,.35)'; ctx.lineWidth=1.2; ctx.stroke();
      var n=small?8:13, s=clamp(cw/170,.68,1.05);
      for(var k=0;k<n;k++){
        var ang=t*(.22+(k%3)*.035)+k*(Math.PI*2/n)+seed*.6;
        var px=vx+Math.cos(ang)*cw*.385*(.92+.08*Math.sin(k*2.1)), py=vy+Math.sin(ang)*ch*.36*(.9+.1*Math.cos(k*1.7));
        ctx.save(); ctx.translate(px,py); ctx.rotate(ang+Math.PI/2);
        ctx.fillStyle='rgba(42,112,54,.92)'; ctx.beginPath(); ctx.ellipse(0,0,9.5*s,4.8*s,0,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='rgba(105,190,98,.85)'; ctx.beginPath(); ctx.ellipse(-1.5*s,-1*s,5.8*s,2.2*s,-.2,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle='rgba(28,86,42,.75)'; ctx.lineWidth=1; ctx.beginPath(); ctx.ellipse(0,0,9.5*s,4.8*s,0,0,Math.PI*2); ctx.stroke();
        ctx.restore();
        if(k<3) addReg(regions,'chloroplast',px,py,10*s,'叶绿体','Chloroplast','光合作用的场所；光镜下呈绿色椭球形，是显微结构；类囊体堆叠成的基粒需电镜才能分辨');
      }
      for(var g=0;g<8;g++){
        var ga=t*.2+g*2.4+seed, gx=vx+Math.cos(ga)*cw*.36, gy=vy+Math.sin(ga)*ch*.33;
        ctx.fillStyle='rgba(55,110,62,.38)'; ctx.beginPath(); ctx.arc(gx,gy,1.1,0,Math.PI*2); ctx.fill();
      }
      var nr=Math.min(cw,ch)*(small?.13:.135)+2, nx=bx+cw*.19, ny=by+ch*.34;
      var ng=ctx.createRadialGradient(nx-nr*.3,ny-nr*.3,1,nx,ny,nr); ng.addColorStop(0,'#8a63b4'); ng.addColorStop(1,'#4d2d70');
      ctx.fillStyle=ng; ctx.beginPath(); ctx.arc(nx,ny,nr,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='rgba(62,34,92,.9)'; ctx.lineWidth=1.8; ctx.beginPath(); ctx.arc(nx,ny,nr,0,Math.PI*2); ctx.stroke();
      ctx.strokeStyle='rgba(222,205,244,.45)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(nx,ny,nr*.72,0,Math.PI*2); ctx.stroke();
      ctx.fillStyle='#2f1848'; ctx.beginPath(); ctx.arc(nx+nr*.18,ny-nr*.08,nr*.34,0,Math.PI*2); ctx.fill();
      for(var q=0;q<5;q++){ var qa=q*1.35+.4; ctx.fillStyle='rgba(47,24,72,.55)'; ctx.beginPath(); ctx.arc(nx+Math.cos(qa)*nr*.55,ny+Math.sin(qa)*nr*.55,nr*.075,0,Math.PI*2); ctx.fill(); }
      addReg(regions,'nucleus',nx,ny,nr+5,'细胞核','Nucleus','染色后呈深紫色球形，核仁明显；核膜、核孔和染色质纤维属亚显微结构');
      addReg(regions,'vacuole',vx,vy,Math.min(vw,vh)*.34,'液泡','Vacuole','成熟植物细胞的中央大液泡，贮存细胞液，充盈时维持细胞形态；液泡膜属亚显微结构');
      addReg(regions,'wall',bx+cw*.5,by+2,17,'细胞壁','Cell wall','全透性；主要成分是纤维素和果胶，起支持和保护作用；光镜下清晰可见');
      ctx.restore();
    }
  }

  function temGrain(ctx,w,h,t){
    var r=rng(991); for(var i=0;i<90;i++){ var x=r()*w, y=r()*h, a=.02+r()*.045; ctx.fillStyle='rgba(12,14,15,'+a+')'; ctx.fillRect(x,y,1+r()*1.4,1+r()*1.4); }
  }

  function grayscaleMito(ctx,x,y,rx,ry,rot,t,ph){
    ctx.save(); ctx.translate(x+Math.sin(t*.5+ph)*1.2,y+Math.cos(t*.4+ph)*.8); ctx.rotate(rot);
    ctx.fillStyle='#8a8881'; ctx.beginPath(); ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#1d1f20'; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle='rgba(30,32,33,.9)'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.ellipse(0,0,rx*.88,ry*.82,0,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle='rgba(26,28,29,.88)'; ctx.lineWidth=1.3;
    for(var i=-2;i<=2;i++){
      var cx=i*rx*.3, hh=Math.sqrt(Math.max(0,1-(cx/(rx*.86))*(cx/(rx*.86))))*ry*.72;
      ctx.beginPath(); ctx.moveTo(cx-hh*.35,-hh); ctx.quadraticCurveTo(cx+hh*.38,0,cx-hh*.35,hh); ctx.stroke();
    }
    ctx.fillStyle='rgba(40,42,43,.55)'; for(var k=0;k<4;k++){ ctx.beginPath(); ctx.arc((-0.3+k*.2)*rx,(-.25+k*.17)*ry,1.1,0,Math.PI*2); ctx.fill(); }
    ctx.restore();
  }

  function grayscaleGolgi(ctx,x,y,sc,rot,t){
    ctx.save(); ctx.translate(x,y); ctx.rotate(rot);
    for(var i=0;i<5;i++){
      var rad=(26-i*2.4)*sc, yy=i*5.2*sc-10*sc;
      ctx.strokeStyle='rgba(24,26,27,.92)'; ctx.lineWidth=(2.2-i*.15)*Math.max(.8,sc);
      ctx.beginPath(); ctx.arc(0,yy,rad,Math.PI*1.08,Math.PI*1.92); ctx.stroke();
      ctx.strokeStyle='rgba(225,223,215,.55)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.arc(0,yy+1.2,rad,Math.PI*1.12,Math.PI*1.88); ctx.stroke();
    }
    for(var v=0;v<6;v++){
      var a=-.3+v*.55+Math.sin(t*.5+v)*.06, rr2=(v%2?32:22)*sc;
      ctx.fillStyle='rgba(205,203,195,.95)'; ctx.strokeStyle='#1f2122'; ctx.lineWidth=1.4;
      ctx.beginPath(); ctx.arc(Math.cos(a)*rr2,Math.sin(a)*rr2*sc*1.1+6*sc,2.6*sc+.6,0,Math.PI*2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function grayscaleEr(ctx,x0,y0,len,rows,rot,sc){
    ctx.save(); ctx.translate(x0,y0); ctx.rotate(rot);
    for(var r=0;r<rows;r++){
      var yy=r*9*sc, pts=[];
      for(var x=0;x<=len;x+=6){ pts.push([x,yy+Math.sin(x*.11+r*.8)*2.2*sc]); }
      ctx.beginPath(); ctx.moveTo(pts[0][0],pts[0][1]); for(var i=1;i<pts.length;i++) ctx.lineTo(pts[i][0],pts[i][1]);
      ctx.strokeStyle='rgba(26,28,29,.9)'; ctx.lineWidth=2*Math.max(.8,sc); ctx.stroke();
      ctx.strokeStyle='rgba(218,216,208,.72)'; ctx.lineWidth=1.1; ctx.beginPath(); ctx.moveTo(pts[0][0],pts[0][1]+2.2*sc); for(var j=1;j<pts.length;j++) ctx.lineTo(pts[j][0],pts[j][1]+2.2*sc); ctx.stroke();
      for(var d=2;d<pts.length-1;d+=1){ var px=pts[d][0], py=pts[d][1]-3.4*sc; ctx.fillStyle='rgba(28,30,31,.85)'; ctx.beginPath(); ctx.arc(px,py,.95*sc+.25,0,Math.PI*2); ctx.fill(); }
    }
    ctx.restore();
  }

  function grayscaleChloro(ctx,x,y,rx,ry,rot,t){
    ctx.save(); ctx.translate(x,y); ctx.rotate(rot);
    ctx.fillStyle='#78776f'; ctx.beginPath(); ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#1c1e1f'; ctx.lineWidth=2.2; ctx.beginPath(); ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle='rgba(30,32,33,.85)'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.ellipse(0,0,rx*.88,ry*.84,0,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle='rgba(44,46,46,.55)'; ctx.lineWidth=1; ctx.beginPath(); ctx.ellipse(0,0,rx*.97,ry*.96,0,0,Math.PI*2); ctx.stroke();
    var stacks=[-.55,-.18,.2,.55];
    for(var s=0;s<stacks.length;s++){
      var sx=stacks[s]*rx, sy=Math.sin(s*1.7)*ry*.18;
      var lines=4+(s%2);
      for(var l=0;l<lines;l++){
        var ly=sy+(l-(lines-1)/2)*Math.min(4,ry*.2);
        ctx.strokeStyle='rgba(26,28,29,.92)'; ctx.lineWidth=Math.max(1.4,ry*.075);
        ctx.beginPath(); ctx.moveTo(sx-rx*.115,ly); ctx.lineTo(sx+rx*.115,ly); ctx.stroke();
      }
    }
    ctx.strokeStyle='rgba(32,34,35,.65)'; ctx.lineWidth=1.1;
    ctx.beginPath(); ctx.moveTo(-rx*.5,0); ctx.bezierCurveTo(-rx*.2,-ry*.25,rx*.1,ry*.25,rx*.5,0); ctx.stroke();
    ctx.fillStyle='rgba(230,228,220,.8)'; ctx.beginPath(); ctx.ellipse(-rx*.36,ry*.38,Math.min(rx*.16,5),Math.min(ry*.2,3),-.3,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='rgba(38,40,41,.8)'; for(var p=0;p<4;p++){ ctx.beginPath(); ctx.arc((p%2?-.1:.15)*rx+(p-1.5)*rx*.3, (p%2?1:-1)*ry*.42, Math.max(1.2,ry*.06),0,Math.PI*2); ctx.fill(); }
    ctx.restore();
  }

  function drawRibosomes(ctx,w,h,t,small,area,skip){
    var n=small?90:260, r=rng(733);
    for(var i=0;i<n;i++){
      var x=area.x+r()*area.w, y=area.y+r()*area.h;
      if(skip && skip(x,y)){ r(); continue; }
      var jx=Math.sin(t*2.2+i)*.8, jy=Math.cos(t*1.9+i*1.3)*.8;
      ctx.fillStyle='rgba(24,26,27,'+(.55+r()*.3)+')'; ctx.beginPath(); ctx.arc(x+jx,y+jy,small?.8:1.05,0,Math.PI*2); ctx.fill();
    }
  }

  function drawPlantTem(ctx,w,h,t,small,regions){
    var x0=16, y0=small?62:68, x1=w-16, y1=h-16;
    var outer=oct(x0,y0,x1,y1,small?18:26), wt=small?9:12;
    var inner=oct(x0+wt,y0+wt,x1-wt,y1-wt,small?14:20);
    poly(ctx,outer); ctx.fillStyle='#94928a'; ctx.fill(); ctx.strokeStyle='#242627'; ctx.lineWidth=2.2; ctx.stroke();
    ctx.save(); poly(ctx,outer); ctx.clip();
    for(var hseg=0;hseg<3;hseg++){ var ins=(wt/4)*(hseg+1); poly(ctx,oct(x0+ins,y0+ins,x1-ins,y1-ins,small?15:22)); ctx.strokeStyle=hseg===1?'rgba(55,57,56,.35)':'rgba(65,67,65,.28)'; ctx.lineWidth=1; ctx.setLineDash(hseg===1?[4,4]:[2,3]); ctx.stroke(); }
    ctx.setLineDash([]); ctx.restore();
    poly(ctx,inner); ctx.fillStyle='#b7b5ad'; ctx.fill(); ctx.strokeStyle='#1b1d1e'; ctx.lineWidth=2.4; ctx.stroke();
    ctx.strokeStyle='rgba(240,238,230,.42)'; ctx.lineWidth=1.2; poly(ctx,oct(x0+wt+2,y0+wt+2,x1-wt-2,y1-wt-2,small?13:18)); ctx.stroke();
    var cx=(x0+x1)/2, cy=(y0+y1)/2;
    var vx=w*.56, vy=cy+4, vrx=Math.min(w*.235,small?62:178), vry=Math.min((y1-y0)*.27,small?52:108);
    var vg=ctx.createRadialGradient(vx-vrx*.3,vy-vry*.3,4,vx,vy,vrx); vg.addColorStop(0,'#ecebe3'); vg.addColorStop(1,'#d5d3c9');
    ctx.fillStyle=vg; ctx.beginPath(); ctx.ellipse(vx,vy,vrx,vry,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#2b2d2e'; ctx.lineWidth=1.9; ctx.beginPath(); ctx.ellipse(vx,vy,vrx,vry,0,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle='rgba(120,118,110,.28)'; ctx.lineWidth=1.2;
    for(var f=0;f<4;f++){ var fx=vx+(f-1.5)*vrx*.34, fy=vy+Math.sin(f*2+t*.3)*vry*.2; ctx.beginPath(); ctx.ellipse(fx,fy,vrx*.12,vry*.06,f*.5,0,Math.PI*2); ctx.stroke(); }
    addReg(regions,'vacuole',vx,vy,Math.min(vrx,vry)*.55,'液泡 / 液泡膜','Vacuole / tonoplast','单层膜包被的中央大液泡，贮存细胞液，维持渗透压与细胞形态；电镜下可见液泡膜');

    grayscaleEr(ctx,x0+wt+8,y0+wt+14,small?62:96,small?3:4,.03,small?.62:.9);
    addReg(regions,'er',x0+wt+40,y0+wt+26,small?24:32,'内质网','ER（粗面）','单层膜构成的网状腔隙；粗面内质网上附着核糖体，参与蛋白质的加工和运输');

    grayscaleGolgi(ctx,w*.80,y1-(small?58:74),small?.62:.95,-.12,t);
    addReg(regions,'golgi',w*.80,y1-(small?48:60),small?24:34,'高尔基体','Golgi apparatus','单层膜囊泡堆叠，参与蛋白质的加工、分类、包装与分泌；植物细胞中还与细胞壁形成有关');

    var ml=[
      {x:x0+(x1-x0)*.52,y:y0+(y1-y0)*.13,rx:small?15:25,ry:small?8:12,a:-.35},
      {x:x0+(x1-x0)*.90,y:(y0+y1)*.50,rx:small?13:22,ry:small?7:11,a:.25},
      {x:x0+(x1-x0)*.48,y:y1-(y1-y0)*.13,rx:small?14:22,ry:small?7:10,a:.4}
    ];
    ml.forEach(function(m,i){ if(small&&i===2) return; grayscaleMito(ctx,m.x,m.y,m.rx,m.ry,m.a,t,i); addReg(regions,'mitochondria',m.x,m.y,m.rx+4,'线粒体','Mitochondrion','双层膜细胞器；内膜向内折叠形成嵴，扩大有氧呼吸相关酶的附着面积，是有氧呼吸的主要场所'); });

    var nx=x0+wt+(small?28:58), ny=(y0+y1)/2-4, nrx=Math.min(w*.10,small?30:62), nry=Math.min((y1-y0)*.22,small?38:74);
    ctx.save(); ctx.translate(nx,ny); ctx.rotate(Math.sin(t*.32)*.035);
    var ng=ctx.createRadialGradient(-nrx*.25,-nry*.25,3,0,0,nrx); ng.addColorStop(0,'#a19f97'); ng.addColorStop(1,'#898780');
    ctx.fillStyle=ng; ctx.beginPath(); ctx.ellipse(0,0,nrx,nry,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#1c1e1f'; ctx.lineWidth=2.2; ctx.beginPath(); ctx.ellipse(0,0,nrx,nry,0,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle='rgba(32,34,35,.85)'; ctx.lineWidth=1.3; ctx.beginPath(); ctx.ellipse(0,0,nrx*.88,nry*.88,0,0,Math.PI*2); ctx.stroke();
    for(var p=0;p<10;p++){
      var pa=p*Math.PI/5+.2, px=Math.cos(pa)*nrx*.94, py=Math.sin(pa)*nry*.94;
      ctx.fillStyle='#c8c6be'; ctx.beginPath(); ctx.arc(px,py,2.3,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#262829'; ctx.beginPath(); ctx.arc(px,py,1.1,0,Math.PI*2); ctx.fill();
    }
    var r=rng(55);
    for(var c=0;c<9;c++){ var ca=c*Math.PI*2/9+.4; ctx.fillStyle='rgba(45,47,46,'+(.34+r()*.25)+')'; ctx.beginPath(); ctx.ellipse(Math.cos(ca)*nrx*.66,Math.sin(ca)*nry*.66,nrx*(.12+r()*.13),nry*(.08+r()*.09),ca,0,Math.PI*2); ctx.fill(); }
    var nox=nrx*.14, noy=-nry*.06, nor=Math.min(nrx,nry)*.33;
    var nog=ctx.createRadialGradient(nox-nor*.2,noy-nor*.2,1,nox,noy,nor); nog.addColorStop(0,'#55575a'); nog.addColorStop(1,'#26282a');
    ctx.fillStyle=nog; ctx.beginPath(); ctx.arc(nox,noy,nor,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='rgba(200,198,190,.18)'; ctx.beginPath(); ctx.arc(nox+nor*.25,noy-nor*.2,nor*.34,0,Math.PI*2); ctx.fill();
    ctx.restore();
    addReg(regions,'nucleus',nx,ny,Math.max(nrx,nry)*.8,'细胞核','Nucleus','双层核膜包被，核膜上有核孔；核仁与 rRNA 合成及核糖体形成有关；染色质由 DNA 和蛋白质组成');
    addReg(regions,'nucleolus',nx+nox,ny+noy,nor+3,'核仁','Nucleolus','核内致密结构，与某种 RNA（rRNA）的合成以及核糖体的形成有关');

    grayscaleChloro(ctx,x0+(x1-x0)*.72,y0+(y1-y0)*.18,small?24:44,small?12:22,-.35,t);
    addReg(regions,'chloroplast',x0+(x1-x0)*.72,y0+(y1-y0)*.18,small?26:44,'叶绿体','Chloroplast','双层膜细胞器；类囊体堆叠成基粒，是光反应的场所；基质含酶，进行暗反应');
    grayscaleChloro(ctx,x0+(x1-x0)*.25,y1-(y1-y0)*.14,small?21:38,small?11:19,.28,t);
    addReg(regions,'chloroplast',x0+(x1-x0)*.25,y1-(y1-y0)*.14,small?24:38,'叶绿体','Chloroplast','双层膜细胞器；基粒由类囊体堆叠而成，是光反应的场所');

    drawRibosomes(ctx,w,h,t,small,{x:x0+wt+10,y:y0+wt+12,w:x1-x0-wt*2-20,h:y1-y0-wt*2-24},function(x,y){ return insideEllipse(x,y,vx,vy,vrx+4,vry+4)||insideEllipse(x,y,nx,ny,nrx+5,nry+5); });
    addReg(regions,'ribosome',x0+wt+30,y1-wt-32,small?18:24,'核糖体','Ribosome','无膜细胞器，蛋白质合成的场所；电镜下呈致密小颗粒，游离或附着在内质网上');

    ctx.fillStyle='rgba(24,26,27,.75)';
    for(var v=0;v<5;v++){ var u=(t*.06+v*.2)%1, vxp=w*.30+u*w*.34, vyp=y1-(y1-y0)*.28+Math.sin(v*2+u*6)*14; ctx.beginPath(); ctx.arc(vxp,vyp,small?2.4:3.4,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='rgba(210,208,200,.8)'; ctx.lineWidth=1; ctx.stroke(); }

    addReg(regions,'wall',x0+wt/2,(y0+y1)/2,20,'细胞壁','Cell wall','主要成分是纤维素和果胶；电镜下可见细胞壁的层次与纤维素微纤丝，全透性');
    addReg(regions,'membrane',w*.5,y1-wt,20,'细胞膜','Plasma membrane','选择透过性；电镜下呈“暗—亮—暗”的单位膜结构，控制物质进出细胞');
    temGrain(ctx,w,h,t);
  }

  function drawAnimalLight(ctx,w,h,t,small,regions){
    var cells=[
      {x:.50,y:.54,rx:.23,ry:.25,ph:.2,seed:3},
      {x:.20,y:.33,rx:.16,ry:.19,ph:1.7,seed:7},
      {x:.80,y:.35,rx:.15,ry:.18,ph:3.1,seed:11},
      {x:.26,y:.78,rx:.15,ry:.17,ph:4.2,seed:15},
      {x:.74,y:.78,rx:.16,ry:.18,ph:5.4,seed:19}
    ];
    if(small) cells=[cells[0],cells[2],cells[3]];
    cells.forEach(function(c,i){
      var cxp=c.x*w, cyp=(small?46:52)+(h-(small?46:52)-20)*((c.y-.5)*.86+.5), rx=c.rx*w, ry=c.ry*h*.9;
      var pts=[]; for(var a=0;a<48;a++){ var ang=a*Math.PI*2/48, wob=1+Math.sin(ang*3+t*.5+c.ph)*.025+Math.sin(ang*5-t*.35+c.seed)*.018; pts.push([cxp+Math.cos(ang)*rx*wob+Math.sin(t*.3+c.ph)*1.2, cyp+Math.sin(ang)*ry*wob]); }
      ctx.save(); ctx.beginPath(); ctx.moveTo(pts[0][0],pts[0][1]); for(var k=1;k<pts.length;k++) ctx.lineTo(pts[k][0],pts[k][1]); ctx.closePath();
      var cg=ctx.createRadialGradient(cxp-rx*.25,cyp-ry*.25,2,cxp,cyp,Math.max(rx,ry)); cg.addColorStop(0,'rgba(196,212,235,.92)'); cg.addColorStop(1,'rgba(158,180,212,.82)');
      ctx.fillStyle=cg; ctx.fill();
      ctx.strokeStyle='rgba(108,136,176,.55)'; ctx.lineWidth=5; ctx.stroke();
      ctx.strokeStyle='rgba(62,88,130,.85)'; ctx.lineWidth=1.6; ctx.stroke();
      ctx.clip();
      for(var g=0;g<18;g++){ var gx=cxp+(Math.sin(c.seed+g*1.7)+.2)*rx*.72, gy=cyp+(Math.cos(c.seed*1.3+g*2.1)) *ry*.7; ctx.fillStyle='rgba(80,112,156,.16)'; ctx.beginPath(); ctx.arc(gx,gy,.9+((g%3)*.4),0,Math.PI*2); ctx.fill(); }
      var nx=cxp+(i===0?.06:-.12)*rx, ny=cyp+(i===0?-.05:.08)*ry, nr=Math.min(rx,ry)*(small?.27:.25)+1;
      var ng=ctx.createRadialGradient(nx-nr*.3,ny-nr*.3,1,nx,ny,nr*1.1); ng.addColorStop(0,'#7b56aa'); ng.addColorStop(1,'#3d2560');
      ctx.fillStyle=ng; ctx.beginPath(); ctx.arc(nx,ny,nr,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='rgba(42,23,70,.9)'; ctx.lineWidth=1.8; ctx.stroke();
      ctx.fillStyle='rgba(32,15,54,.78)'; ctx.beginPath(); ctx.arc(nx+nr*.22,ny-nr*.12,nr*.32,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='rgba(218,204,245,.34)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(nx,ny,nr*.68,0,Math.PI*2); ctx.stroke();
      ctx.restore();
      if(i===0){
        addReg(regions,'nucleus',nx,ny,nr+6,'细胞核','Nucleus','口腔上皮细胞染色后可见细胞核与核仁；核膜、核孔和染色质需电镜观察');
        addReg(regions,'cytoplasm',cxp+rx*.35,cyp+ry*.34,Math.max(18,Math.min(rx,ry)*.3),'细胞质','Cytoplasm','细胞质基质与其中微粒；线粒体、内质网、高尔基体等细胞器在光镜下不可分辨');
        addReg(regions,'membrane',cxp,cyp-ry*.98,16,'细胞轮廓（细胞膜）','Cell boundary','光镜下只能看到细胞边界，细胞膜本身（厚约 8 nm）不可分辨；细胞膜属亚显微结构');
      }
    });
  }

  function drawAnimalTem(ctx,w,h,t,small,regions){
    var x0=16, y0=small?62:68, x1=w-16, y1=h-16;
    var out=[[x0+26,y0+6],[x1*.24,y0+1],[x1*.34,y0-5],[x1*.38,y0+6],[x1*.42,y0-6],[x1*.47,y0+5],[x1*.51,y0-4],[x1*.56,y0+6],[x1*.61,y0-3],[x1*.66,y0+5],[x1*.72,y0+1],[x1-30,y0+7],[x1-6,y0+38],[x1-1,y1*.42],[x1-8,y1*.62],[x1-2,y1-46],[x1-34,y1-6],[x1*.7,y1-1],[x1*.5,y1-7],[x1*.32,y1-1],[x0+40,y1-4],[x0+10,y1-40],[x0+4,y1*.62],[x0+12,y1*.4],[x0+2,y0+40]];
    poly(ctx,out); ctx.fillStyle='#b9b7af'; ctx.fill(); ctx.strokeStyle='#1c1e1f'; ctx.lineWidth=2.6; ctx.stroke();
    ctx.strokeStyle='rgba(238,236,228,.55)'; ctx.lineWidth=1.3;
    ctx.beginPath(); for(var i=0;i<out.length;i++){ var p=out[i]; if(i===0) ctx.moveTo(p[0]+3,p[1]+3); else ctx.lineTo(p[0]+3,p[1]+3); } ctx.stroke();
    var mvStart=x0+(x1-x0)*(small?.5:.55), mvEnd=x0+(x1-x0)*.9, mvN=small?11:18, mvStep=(mvEnd-mvStart)/(mvN-1);
    for(var mv=0;mv<mvN;mv++){
      var mx=mvStart+mv*mvStep, sway=Math.sin(t*1.3+mv*.5)*1.1, mr=small?2.6:3.6, mh=small?11:16;
      ctx.beginPath(); ctx.moveTo(mx-mr,y0+6); ctx.lineTo(mx-mr+sway*.3,y0-mh+mr); ctx.arc(mx+sway*.3,y0-mh+mr,mr,Math.PI,0); ctx.lineTo(mx+mr,y0+6); ctx.closePath();
      ctx.fillStyle='#b2b0a8'; ctx.fill(); ctx.strokeStyle='#1c1e1f'; ctx.lineWidth=small?1.4:1.7; ctx.stroke();
      ctx.strokeStyle='rgba(235,233,225,.45)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(mx-mr+1.2,y0+4); ctx.lineTo(mx-mr+1.2+sway*.3,y0-mh+mr+1); ctx.stroke();
    }
    addReg(regions,'microvilli',(mvStart+mvEnd)/2,y0-9,small?26:36,'微绒毛','Microvilli','细胞膜向外的指状突起，扩大细胞表面积，有利于物质吸收与交换；小肠上皮细胞等表面发达');

    var cx=w*.5, cy=(y0+y1)/2+2;
    var nx=w*.40, ny=cy-2, nrx=Math.min(w*.155,small?38:74), nry=Math.min((y1-y0)*.25,small?42:80);
    ctx.save(); ctx.translate(nx,ny); ctx.rotate(Math.sin(t*.3)*.03);
    var ng=ctx.createRadialGradient(-nrx*.25,-nry*.25,4,0,0,nrx); ng.addColorStop(0,'#a3a199'); ng.addColorStop(1,'#88867f');
    ctx.fillStyle=ng; ctx.beginPath(); ctx.ellipse(0,0,nrx,nry,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#1b1d1e'; ctx.lineWidth=2.3; ctx.beginPath(); ctx.ellipse(0,0,nrx,nry,0,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle='rgba(30,32,33,.85)'; ctx.lineWidth=1.3; ctx.beginPath(); ctx.ellipse(0,0,nrx*.88,nry*.88,0,0,Math.PI*2); ctx.stroke();
    for(var p=0;p<12;p++){ var pa=p*Math.PI/6, px=Math.cos(pa)*nrx*.94, py=Math.sin(pa)*nry*.94; ctx.fillStyle='#c9c7bf'; ctx.beginPath(); ctx.arc(px,py,2.4,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#242627'; ctx.beginPath(); ctx.arc(px,py,1.1,0,Math.PI*2); ctx.fill(); }
    var r=rng(77); for(var c=0;c<10;c++){ var ca=c*Math.PI*2/10+.2; ctx.fillStyle='rgba(44,46,45,'+(.3+r()*.26)+')'; ctx.beginPath(); ctx.ellipse(Math.cos(ca)*nrx*.68,Math.sin(ca)*nry*.68,nrx*(.11+r()*.12),nry*(.07+r()*.08),ca,0,Math.PI*2); ctx.fill(); }
    var nox=nrx*.12, noy=-nry*.08, nor=Math.min(nrx,nry)*.31;
    var nog=ctx.createRadialGradient(nox-nor*.2,noy-nor*.2,1,nox,noy,nor); nog.addColorStop(0,'#55575a'); nog.addColorStop(1,'#252729'); ctx.fillStyle=nog; ctx.beginPath(); ctx.arc(nox,noy,nor,0,Math.PI*2); ctx.fill();
    ctx.restore();
    addReg(regions,'nucleus',nx,ny,Math.max(nrx,nry)*.8,'细胞核','Nucleus','双层核膜包被，核膜上有核孔；核仁与 rRNA 合成及核糖体形成有关');
    addReg(regions,'nucleolus',nx+nox,ny+noy,nor+3,'核仁','Nucleolus','核内致密结构，与 rRNA 合成及核糖体形成有关');

    grayscaleEr(ctx,nx+nrx*.95,ny-nry*.85,small?70:118,small?3:4,-.28,small?.6:.88);
    addReg(regions,'er',nx+nrx*.95+30,ny-nry*.85-4,small?22:32,'粗面内质网','Rough ER','单层膜构成的扁平囊状结构，表面附着核糖体，是蛋白质加工和运输的通道');

    var gx=small?w*.42:w*.73, gy=small?y1-(y1-y0)*.18:cy+4;
    grayscaleGolgi(ctx,gx,gy,small?.6:.9,-.1,t);
    addReg(regions,'golgi',gx,gy-6,small?24:34,'高尔基体','Golgi apparatus','单层膜囊泡堆叠，对来自内质网的蛋白质进行加工、分类、包装与分泌');

    var mls=[
      {x:w*.56,y:y0+(y1-y0)*.15,rx:small?15:24,ry:small?8:12,a:-.35},
      {x:w*.83,y:y0+(y1-y0)*.19,rx:small?12:20,ry:small?7:10,a:.35},
      {x:small?w*.68:w*.79,y:small?y1-(y1-y0)*.15:y1-(y1-y0)*.22,rx:small?14:22,ry:small?7:10,a:-.2},
      {x:w*.19,y:y1-(y1-y0)*.19,rx:small?13:20,ry:small?7:10,a:.45},
      {x:w*.88,y:cy+4,rx:small?0:19,ry:small?0:10,a:-.5}
    ];
    mls.forEach(function(m,i){ if(m.rx<4) return; grayscaleMito(ctx,m.x,m.y,m.rx,m.ry,m.a,t,i+2); addReg(regions,'mitochondria',m.x,m.y,m.rx+4,'线粒体','Mitochondrion','双层膜细胞器；内膜向内折叠形成嵴，是有氧呼吸的主要场所'); });

    var lys=[
      {x:w*.63,y:y1-(y1-y0)*.33,r:small?9:14},
      {x:w*.80,y:y1-(y1-y0)*.31,r:small?7:11},
      {x:w*.13,y:cy+8,r:small?0:10}
    ];
    lys.forEach(function(l){
      if(l.r<4) return;
      var lg=ctx.createRadialGradient(l.x-l.r*.3,l.y-l.r*.3,1,l.x,l.y,l.r); lg.addColorStop(0,'#4e5052'); lg.addColorStop(1,'#232527');
      ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(l.x,l.y,l.r,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='#161819'; ctx.lineWidth=1.8; ctx.stroke();
      var lr=rng(Math.round(l.x));
      for(var q=0;q<5;q++){ ctx.fillStyle='rgba(15,16,17,.55)'; ctx.beginPath(); ctx.arc(l.x+(lr()-.5)*l.r*1.1,l.y+(lr()-.5)*l.r*1.1,l.r*.16,0,Math.PI*2); ctx.fill(); }
    });
    addReg(regions,'lysosome',w*.63,y1-(y1-y0)*.33,small?22:28,'溶酶体','Lysosome','“消化车间”：内含多种水解酶，能分解衰老、损伤的细胞器，吞噬并杀死侵入细胞的病毒或细菌');

    var csx=small?w*.86:w*.62, csy=small?cy-10:y0+(y1-y0)*.30;
    ctx.save(); ctx.translate(csx,csy);
    ctx.fillStyle='#a5a39b'; ctx.beginPath(); ctx.arc(-6,0,small?7:10,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='#1c1e1f'; ctx.lineWidth=2; ctx.stroke();
    for(var q=0;q<9;q++){ var qa=q*Math.PI*2/9; ctx.fillStyle='#2a2c2d'; ctx.beginPath(); ctx.arc(-6+Math.cos(qa)*(small?4.5:6.5),Math.sin(qa)*(small?4.5:6.5),1.2,0,Math.PI*2); ctx.fill(); }
    ctx.fillStyle='#a5a39b'; rr(ctx,small?4:7,small?-5:-7,small?13:18,small?9:12,3); ctx.fill(); ctx.strokeStyle='#1c1e1f'; ctx.lineWidth=1.8; ctx.stroke();
    ctx.strokeStyle='rgba(35,37,38,.7)'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(small?9:12,small?-4:-5); ctx.lineTo(small?15:22,small?-4:-5); ctx.moveTo(small?9:12,small?4:5); ctx.lineTo(small?15:22,small?4:5); ctx.stroke();
    ctx.restore();
    addReg(regions,'centrosome',csx+2,csy,small?24:32,'中心体','Centrosome','无膜细胞器，由两个互相垂直的中心粒及周围物质组成；见于动物细胞和某些低等植物细胞，与有丝分裂有关');

    drawRibosomes(ctx,w,h,t,small,{x:x0+10,y:y0+10,w:x1-x0-20,h:y1-y0-20},function(x,y){ return insideEllipse(x,y,nx,ny,nrx+5,nry+5); });
    addReg(regions,'ribosome',x0+34,y1-34,small?18:22,'核糖体','Ribosome','无膜细胞器，蛋白质合成的场所；电镜下呈致密小颗粒');

    ctx.strokeStyle='rgba(28,30,31,.7)'; ctx.lineWidth=1.3;
    for(var v=0;v<5;v++){ var u=(t*.07+v*.2)%1, vx=w*.50+u*w*.22, vy=cy+Math.sin(v*2+u*6)*22; ctx.fillStyle='rgba(210,208,200,.8)'; ctx.beginPath(); ctx.arc(vx,vy,small?2.4:3.2,0,Math.PI*2); ctx.fill(); ctx.stroke(); }

    addReg(regions,'membrane',x0+5,(y1*.62+y0*.38),20,'细胞膜','Plasma membrane','选择透过性；电镜下呈“暗—亮—暗”的单位膜结构；动物细胞无细胞壁，最外层是细胞膜');
    temGrain(ctx,w,h,t);
  }

  function drawCapsule(ctx,x,y,len,wd,c1,c2){
    var r=wd/2; rr(ctx,x-len/2,y-r,len,wd,r);
    var g=ctx.createLinearGradient(x,y-r,x,y+r); g.addColorStop(0,c2); g.addColorStop(.55,c1); g.addColorStop(1,c1);
    ctx.fillStyle=g; ctx.fill(); ctx.strokeStyle='rgba(45,20,74,.82)'; ctx.lineWidth=1.1; ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.2)'; rr(ctx,x-len*.3,y-r*.55,len*.55,wd*.25,wd*.1); ctx.fill();
  }

  function prokPill(ctx,x,y,len,wd,ang,c1,c2,stroke){
    var r=wd/2;
    ctx.save(); ctx.translate(x,y); ctx.rotate(ang); rr(ctx,-len/2,-r,len,wd,r);
    var g=ctx.createLinearGradient(0,-r,0,r); g.addColorStop(0,c2); g.addColorStop(.55,c1); g.addColorStop(1,c1);
    ctx.fillStyle=g; ctx.fill(); ctx.strokeStyle=stroke||'rgba(25,50,45,.8)'; ctx.lineWidth=1.1; ctx.stroke();
    ctx.restore();
  }

  function drawCyanoLight(ctx,w,h,t,small,regions){
    var top=small?52:60, bottom=h-26, left=18, right=w-18, gw=right-left, gh=bottom-top, y=top+gh*.5, n=small?3:5;
    ctx.save();
    ctx.strokeStyle='rgba(72,132,112,.35)'; ctx.lineWidth=small?5:8; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(left+gw*.08,y+Math.sin(t*.4)*4); ctx.bezierCurveTo(left+gw*.32,y-18,left+gw*.62,y+18,left+gw*.92,y+Math.sin(t*.4+1)*4); ctx.stroke();
    ctx.restore();
    for(var i=0;i<n;i++){
      var u=(i+.5)/n, x=left+gw*(.1+.8*u), yy=y+Math.sin(u*Math.PI*2+t*.4)*(small?7:10);
      var ang=Math.cos(u*Math.PI*2+t*.4)*.22, len=(small?48:78)*(.86+.18*Math.sin(i*1.7)), wd=small?17:23;
      prokPill(ctx,x,yy,len,wd,ang,'#2f7f6d','#59b294','rgba(24,60,52,.85)');
      ctx.save(); ctx.translate(x,yy); ctx.rotate(ang);
      ctx.strokeStyle='rgba(20,54,47,.45)'; ctx.lineWidth=1;
      for(var k=-1;k<=1;k++){ ctx.beginPath(); ctx.ellipse(0,0,len*.28,wd*.18,0,0,Math.PI*2); ctx.stroke(); }
      ctx.restore();
      addReg(regions,'cell',x,yy,Math.max(len*.55,14),'蓝细菌（菌体）','Cyanobacterium','蓝细菌是原核生物，没有叶绿体；含光合片层及叶绿素、藻蓝素，能进行光合作用；光镜下可见蓝绿色丝状或单细胞菌体');
    }
  }

  function drawMycoLight(ctx,w,h,t,small,regions){
    var top=small?52:58, bottom=h-24, left=14, right=w-14, gw=right-left, gh=bottom-top;
    var pts=small?[[.26,.38],[.68,.34],[.48,.62],[.8,.68],[.2,.72]]:[[.16,.34],[.38,.24],[.62,.32],[.82,.26],[.28,.58],[.52,.54],[.76,.58],[.42,.78],[.68,.78]];
    for(var i=0;i<pts.length;i++){
      var x=left+gw*pts[i][0]+Math.sin(t*.8+i)*2, y=top+gh*pts[i][1]+Math.cos(t*.7+i*1.3)*2, r=(small?5:8)*(.75+.35*Math.sin(i*2.1+1));
      ctx.save(); ctx.translate(x,y); ctx.rotate(i*.7+t*.1);
      ctx.beginPath(); ctx.ellipse(0,0,r*1.55,r,0,0,Math.PI*2);
      ctx.fillStyle='rgba(132,96,170,.78)'; ctx.fill();
      ctx.strokeStyle='rgba(62,34,92,.9)'; ctx.lineWidth=1.2; ctx.stroke();
      ctx.restore();
      if(i<2) addReg(regions,'cell',x,y,r+8,'支原体','Mycoplasma','一类无细胞壁的原核生物，形态多变、个体极小；最外层是细胞膜，光镜油镜下仅见微小多形体');
    }
  }

  function drawProkLight(ctx,w,h,t,small,regions){
    if(prokVariant==='cyano'){ drawCyanoLight(ctx,w,h,t,small,regions); return; }
    if(prokVariant==='myco'){ drawMycoLight(ctx,w,h,t,small,regions); return; }
    var top=small?48:56, bottom=h-18, left=10, right=w-10, gw=right-left, gh=bottom-top;
    if(!small){
      for(var j=0;j<RODS.length;j+=3){
        var br=RODS[j], bx=left+((br.x+.33)%1)*gw, by=top+((br.y+.37)%1)*gh;
        ctx.save(); ctx.translate(bx,by); ctx.rotate(br.ang); ctx.globalAlpha=.22; drawCapsule(ctx,0,0,br.len*1.15,br.w*1.1,'#6f43a6','#8f60bf'); ctx.restore();
      }
    }
    for(var i=0;i<RODS.length;i++){
      var rd=RODS[i]; if(small && i%2) continue;
      var x=left+rd.x*gw+Math.sin(t*rd.dv+rd.ph)*2.2, y=top+rd.y*gh+Math.cos(t*rd.dv*.8+rd.ph)*1.8;
      var ang=rd.ang+Math.sin(t*.25+rd.ph)*.1, len=rd.len*(small?.72:1), wd=rd.w*(small?.8:1);
      ctx.save(); ctx.translate(x,y); ctx.rotate(ang);
      if(rd.div){
        drawCapsule(ctx,-len*.28,0,len*.5,wd*1.05,'#6f43a6','#a274d0'); drawCapsule(ctx,len*.28,0,len*.5,wd*1.05,'#6f43a6','#a274d0');
        ctx.strokeStyle='rgba(40,18,68,.6)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(0,-wd*.5); ctx.lineTo(0,wd*.5); ctx.stroke();
      }else drawCapsule(ctx,0,0,len,wd,'#6f43a6','#a274d0');
      ctx.restore();
      addReg(regions,'cell',x,y,Math.max(len*.55,12),'细菌（菌体）','Bacterial cell (rod)','革兰阳性菌呈紫色；光镜油镜下仅见菌体形态、大小与排列，拟核、质粒、核糖体、荚膜与鞭毛属亚显微或特殊结构');
    }
  }

  function insidePill(x,y,cxp,cy,halfW,halfH,inset){
    var edge=Math.max(0,halfW-halfH), r=halfH-inset, dx=Math.max(Math.abs(x-cxp)-edge,0), dy=y-cy;
    return dx*dx+dy*dy<r*r;
  }

  function drawProkTem(ctx,w,h,t,small,regions){
    if(prokVariant==='cyano'){ drawCyanoTem(ctx,w,h,t,small,regions); return; }
    if(prokVariant==='myco'){ drawMycoTem(ctx,w,h,t,small,regions); return; }
    var top=small?62:64, bottom=h-16, cy=(top+bottom)/2;
    var cxp=small?w*.35:w*.39, capW=small?w*.52:w*.52, capH=Math.min((bottom-top)*.62,small?92:190);
    var left=cxp-capW/2, right=cxp+capW/2, topY=cy-capH/2, botY=cy+capH/2, halfH=capH/2;
    ctx.save();
    rr(ctx,left-8,topY-8,capW+16,capH+16,halfH+8); ctx.fillStyle='rgba(230,228,220,.46)'; ctx.fill(); ctx.strokeStyle='rgba(80,82,82,.45)'; ctx.lineWidth=1.3; ctx.setLineDash([5,4]); ctx.stroke(); ctx.setLineDash([]);
    var fr=rng(321);
    ctx.strokeStyle='rgba(60,62,62,.42)'; ctx.lineWidth=1;
    for(var i=0;i<64;i++){
      var side=i%4, u=fr(), px, py;
      if(side===0){ px=left+capH*.25+u*(capW-capH*.5); py=topY-8; }
      else if(side===1){ px=left+capH*.25+u*(capW-capH*.5); py=botY+8; }
      else if(side===2){ px=left-8; py=topY+u*capH; }
      else { px=right+8; py=topY+u*capH; }
      var dx=(px-cxp)/(capW/2+8), dy=(py-cy)/(capH/2+8), dl=Math.hypot(dx,dy)||1;
      ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px+dx/dl*5,py+dy/dl*5); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle='rgba(42,44,44,.5)'; ctx.lineWidth=1;
    for(var pi=0;pi<16;pi++){
      var side2=pi%2, uu=(Math.floor(pi/2)+.5)/8, px2=left+capH*.35+uu*(capW-capH*.7), py2=side2?botY+8:topY-8;
      ctx.beginPath(); ctx.moveTo(px2,py2); ctx.lineTo(px2+(uu-.5)*4,py2+(side2?9:-9)); ctx.stroke();
    }
    addReg(regions,'pili',cxp,topY-14,small?22:26,'菌毛','Pili','比鞭毛短而直，与吸附和致病性有关；普通光镜下不可见');

    var inset=small?6:9;
    rr(ctx,left,topY,capW,capH,halfH);
    var wg=ctx.createLinearGradient(0,topY,0,botY); wg.addColorStop(0,'#9d9b93'); wg.addColorStop(1,'#807e77'); ctx.fillStyle=wg; ctx.fill();
    ctx.strokeStyle='#1b1d1e'; ctx.lineWidth=2.2; ctx.stroke();
    ctx.strokeStyle='rgba(45,47,48,.42)'; ctx.lineWidth=1;
    for(var l=0;l<3;l++){ var li=inset*(l+1)*.3; rr(ctx,left+li,topY+li,capW-li*2,capH-li*2,halfH-li); ctx.stroke(); }
    rr(ctx,left+inset,topY+inset,capW-inset*2,capH-inset*2,halfH-inset);
    ctx.fillStyle='#b9b7af'; ctx.fill(); ctx.strokeStyle='#151718'; ctx.lineWidth=2.3; ctx.stroke();
    ctx.strokeStyle='rgba(235,233,225,.5)'; ctx.lineWidth=1;
    rr(ctx,left+inset+2,topY+inset+2,capW-inset*2-4,capH-inset*2-4,halfH-inset-2); ctx.stroke();

    var nrx=capW*.27, nry=capH*.25, ncx=cxp, ncy=cy;
    ctx.save(); ctx.translate(ncx,ncy);
    var ng=ctx.createRadialGradient(0,0,4,0,0,nrx); ng.addColorStop(0,'rgba(232,230,222,.86)'); ng.addColorStop(1,'rgba(205,203,195,.34)');
    ctx.fillStyle=ng; ctx.beginPath(); ctx.ellipse(0,0,nrx,nry,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='rgba(26,28,29,.85)'; ctx.lineWidth=small?1.3:1.7;
    for(var d=0;d<5;d++){
      ctx.beginPath();
      for(var s=0;s<=30;s++){
        var a=s/30*Math.PI*2+d*.8+t*.05, fx=Math.cos(a*3+d)*nrx*.52*(.88+.12*Math.sin(s*1.7+d)), fy=Math.sin(a*4+d*.7)*nry*.54*(.88+.12*Math.cos(s*1.3+d));
        if(s===0) ctx.moveTo(fx,fy); else ctx.lineTo(fx,fy);
      }
      ctx.stroke();
    }
    ctx.restore();
    addReg(regions,'nucleoid',ncx,ncy,Math.min(nrx,nry)*.92,'拟核','Nucleoid','无核膜包被，是环状 DNA 分子集中分布的区域；原核细胞没有成形的细胞核，遗传物质 DNA 裸露');

    var pls=[{x:cxp+capW*.25,y:cy-capH*.25,r:small?5:8},{x:cxp-capW*.24,y:cy+capH*.28,r:small?4:7}];
    pls.forEach(function(pl){
      ctx.save(); ctx.translate(pl.x,pl.y); ctx.rotate(Math.sin(t*.4+pl.x)*.15);
      ctx.fillStyle='rgba(225,223,215,.55)'; ctx.beginPath(); ctx.arc(0,0,pl.r,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='#191b1c'; ctx.lineWidth=1.9; ctx.beginPath(); ctx.arc(0,0,pl.r,0,Math.PI*2); ctx.stroke();
      ctx.strokeStyle='rgba(40,42,43,.7)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(0,0,pl.r*.55,0,Math.PI*2); ctx.stroke();
      ctx.restore();
      addReg(regions,'plasmid',pl.x,pl.y,pl.r+5,'质粒','Plasmid','小型环状 DNA 分子，可独立于拟核 DNA 复制，常与抗生素抗性有关；不是细胞器');
    });

    var ribR=rng(553), count=small?70:190;
    for(var ri=0;ri<count;ri++){
      var rx=left+inset+4+ribR()*(capW-inset*2-8), ry=topY+inset+4+ribR()*(capH-inset*2-8);
      if(!insidePill(rx,ry,cxp,cy,capW/2,capH/2,inset+3)){ ribR(); continue; }
      if(insideEllipse(rx,ry,ncx,ncy,nrx+4,nry+4)){ ribR(); continue; }
      var jx=Math.sin(t*2.1+ri)*.8, jy=Math.cos(t*1.8+ri*1.3)*.8;
      ctx.fillStyle='rgba(24,26,27,'+(.55+ribR()*.3)+')'; ctx.beginPath(); ctx.arc(rx+jx,ry+jy,small?.8:1.05,0,Math.PI*2); ctx.fill();
    }
    addReg(regions,'ribosome',cxp+capW*.28,cy+capH*.12,small?18:22,'核糖体','Ribosome','原核细胞唯一的细胞器，无膜，是蛋白质合成的场所；电镜下呈致密小颗粒');

    var flen=Math.max(40,w-right-22), fx0=right+5;
    ctx.strokeStyle='#1b1d1e'; ctx.lineWidth=small?2.2:2.8;
    ctx.beginPath();
    for(var fi=0;fi<=44;fi++){ var fu=fi/44, px3=fx0+fu*flen, py3=cy-2+Math.sin(fu*Math.PI*3.6-t*4.2)*(small?6.5:9.5)*fu; if(fi===0) ctx.moveTo(px3,py3); else ctx.lineTo(px3,py3); }
    ctx.stroke();
    ctx.strokeStyle='rgba(235,233,225,.45)'; ctx.lineWidth=1;
    ctx.beginPath();
    for(var fj=0;fj<=44;fj++){ var fv=fj/44, px4=fx0+fv*flen, py4=cy-4+Math.sin(fv*Math.PI*3.6-t*4.2)*(small?6.5:9.5)*fv; if(fj===0) ctx.moveTo(px4,py4); else ctx.lineTo(px4,py4); }
    ctx.stroke();
    ctx.fillStyle='#282a2b'; ctx.strokeStyle='#151718'; ctx.lineWidth=1.6;
    for(var bb=0;bb<3;bb++){
      ctx.beginPath(); ctx.ellipse(right-7-bb*6,cy-2,3.2-bb*.5,small?5:7,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    }
    addReg(regions,'flagellum',fx0+flen*.48,cy,Math.max(15,flen*.32),'鞭毛','Flagellum','与运动有关，由鞭毛蛋白构成并经基体锚定；普通光镜下不可见，需特殊染色或电镜观察');
    addReg(regions,'wall',cxp,topY,small?26:34,'细胞壁','Cell wall','主要成分是肽聚糖；革兰阳性菌细胞壁较厚，电镜下呈多层致密结构');
    addReg(regions,'membrane',cxp,botY-inset,small?24:30,'细胞膜','Plasma membrane','选择透过性；电镜下呈“暗—亮—暗”的单位膜结构，控制物质进出');

    temGrain(ctx,w,h,t);
  }

  function drawCyanoTem(ctx,w,h,t,small,regions){
    var top=small?64:66, bottom=h-18, cy=(top+bottom)/2, cxp=small?w*.38:w*.42, capW=small?w*.58:w*.54, capH=Math.min((bottom-top)*.6,small?96:190);
    var left=cxp-capW/2, right=cxp+capW/2, topY=cy-capH/2, botY=cy+capH/2, halfH=capH/2, inset=small?6:10;
    rr(ctx,left,topY,capW,capH,halfH); var wg=ctx.createLinearGradient(0,topY,0,botY); wg.addColorStop(0,'#9d9b93'); wg.addColorStop(1,'#7e7c75'); ctx.fillStyle=wg; ctx.fill(); ctx.strokeStyle='#1b1d1e'; ctx.lineWidth=2.3; ctx.stroke();
    ctx.strokeStyle='rgba(45,47,48,.42)'; ctx.lineWidth=1;
    for(var l=0;l<3;l++){ var li=inset*(l+1)*.3; rr(ctx,left+li,topY+li,capW-li*2,capH-li*2,halfH-li); ctx.stroke(); }
    rr(ctx,left+inset,topY+inset,capW-inset*2,capH-inset*2,halfH-inset); ctx.fillStyle='rgba(206,218,204,.72)'; ctx.fill(); ctx.strokeStyle='#151718'; ctx.lineWidth=2.2; ctx.stroke();
    var nrx=capW*.22, nry=capH*.18, ncx=cxp-capW*.05, ncy=cy;
    ctx.save(); ctx.translate(ncx,ncy); ctx.fillStyle='rgba(232,230,222,.72)'; ctx.beginPath(); ctx.ellipse(0,0,nrx,nry,0,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='rgba(26,28,29,.85)'; ctx.lineWidth=1.5;
    for(var d=0;d<4;d++){ ctx.beginPath(); for(var s=0;s<=24;s++){ var a=s/24*Math.PI*2+d*.9, fx=Math.cos(a*3+d)*nrx*.5, fy=Math.sin(a*4+d)*nry*.5; if(s===0)ctx.moveTo(fx,fy); else ctx.lineTo(fx,fy);} ctx.stroke(); }
    ctx.restore();
    addReg(regions,'nucleoid',ncx,ncy,Math.min(nrx,nry)*.95,'拟核','Nucleoid','环状 DNA 集中区域，无核膜包被；蓝细菌是原核生物，没有成形的细胞核');
    var lamY0=topY+inset+capH*.2, lamY1=botY-inset-capH*.2;
    ctx.save(); ctx.lineCap='round';
    for(var li2=0;li2<4;li2++){
      var ly=lamY0+(lamY1-lamY0)*(li2/3), x0=left+capW*.2, x1=right-capW*.14;
      ctx.strokeStyle=li2%2?'rgba(43,123,104,.72)':'rgba(42,102,132,.68)'; ctx.lineWidth=small?2:3;
      ctx.beginPath(); for(var k=0;k<=28;k++){ var u=k/28, px=x0+(x1-x0)*u, py=ly+Math.sin(u*Math.PI*4+t*.6+li2*.8)*(small?3:5); if(k===0)ctx.moveTo(px,py); else ctx.lineTo(px,py); } ctx.stroke();
    }
    ctx.restore();
    addReg(regions,'thylakoid',cxp+capW*.14,cy-capH*.1,small?22:28,'光合片层','Thylakoid lamellae','蓝细菌没有叶绿体；光合片层（类囊体）上分布叶绿素和藻蓝素，是光合作用的场所');
    var ribR=rng(812), count=small?55:140;
    for(var ri=0;ri<count;ri++){ var rx=left+inset+4+ribR()*(capW-inset*2-8), ry=topY+inset+4+ribR()*(capH-inset*2-8); if(!insidePill(rx,ry,cxp,cy,capW/2,capH/2,inset+3)||insideEllipse(rx,ry,ncx,ncy,nrx+4,nry+4)){ ribR(); continue; } ctx.fillStyle='rgba(24,26,27,.55)'; ctx.beginPath(); ctx.arc(rx,ry,small?.9:1.2,0,Math.PI*2); ctx.fill(); }
    addReg(regions,'ribosome',cxp+capW*.25,cy+capH*.18,small?18:22,'核糖体','Ribosome','原核细胞唯一的细胞器，无膜，是蛋白质合成的场所');
    addReg(regions,'wall',cxp,topY,small?26:34,'细胞壁','Cell wall','主要成分是肽聚糖；蓝细菌具有细胞壁，但没有叶绿体，光合色素分布在光合片层上');
    addReg(regions,'membrane',cxp,botY-inset,small?24:30,'细胞膜','Plasma membrane','选择透过性；蓝细菌没有叶绿体，光合作用在光合片层上进行');
  }

  function drawMycoTem(ctx,w,h,t,small,regions){
    var cy=h*.54, cx=w*.42, rx=Math.min(w*.22,small?88:150), ry=Math.min(h*.26,small?72:118);
    ctx.save(); ctx.translate(cx,cy);
    ctx.beginPath();
    for(var i=0;i<=64;i++){ var a=i/64*Math.PI*2, wob=1+.08*Math.sin(a*3+t*.4)+.05*Math.cos(a*5-t*.3), x=Math.cos(a)*rx*wob, y=Math.sin(a)*ry*wob; if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y); }
    ctx.closePath(); ctx.fillStyle='rgba(214,212,204,.8)'; ctx.fill();
    ctx.strokeStyle='#151718'; ctx.lineWidth=small?3:4; ctx.stroke();
    ctx.strokeStyle='rgba(244,242,234,.75)'; ctx.lineWidth=small?1.5:2; ctx.stroke();
    ctx.strokeStyle='#151718'; ctx.lineWidth=small?1.5:2.2; ctx.stroke();
    ctx.restore();
    addReg(regions,'membrane',cx,cy+ry*.98,small?24:32,'细胞膜（无细胞壁）','Plasma membrane','支原体没有细胞壁，最外层是细胞膜；因此青霉素等抑制细胞壁合成的抗生素对支原体无效');
    var nx=cx-rx*.1, ny=cy-ry*.05;
    ctx.save(); ctx.translate(nx,ny); ctx.fillStyle='rgba(232,230,222,.7)'; ctx.beginPath(); ctx.ellipse(0,0,rx*.38,ry*.3,0,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='rgba(26,28,29,.85)'; ctx.lineWidth=1.6;
    for(var d=0;d<4;d++){ ctx.beginPath(); for(var s=0;s<=26;s++){ var ang=s/26*Math.PI*2+d*.8, fx=Math.cos(ang*3+d)*rx*.19, fy=Math.sin(ang*4+d)*ry*.15; if(s===0)ctx.moveTo(fx,fy); else ctx.lineTo(fx,fy);} ctx.stroke(); }
    ctx.restore();
    addReg(regions,'nucleoid',nx,ny,Math.min(rx,ry)*.42,'拟核','Nucleoid','环状 DNA 集中区域，无核膜包被；支原体是原核生物，没有成形的细胞核');
    var ribR=rng(909), count=small?42:110;
    for(var ri=0;ri<count;ri++){ var ang=ribR()*Math.PI*2, rr2=Math.sqrt(ribR())*.78, x=cx+Math.cos(ang)*rx*rr2*.9, y=cy+Math.sin(ang)*ry*rr2*.86; ctx.fillStyle='rgba(24,26,27,.55)'; ctx.beginPath(); ctx.arc(x,y,small?.9:1.2,0,Math.PI*2); ctx.fill(); }
    addReg(regions,'ribosome',cx+rx*.36,cy+ry*.1,small?18:22,'核糖体','Ribosome','原核细胞唯一的细胞器，无膜，是蛋白质合成的场所');
    if(!small){ ctx.save(); ctx.textAlign='left'; ctx.fillStyle='rgba(20,24,28,.72)'; ctx.font='11px "Microsoft YaHei"'; ctx.fillText('无细胞壁 · 最外层为细胞膜',Math.max(12,cx-rx),cy+ry+30); ctx.restore(); }
  }

  function drawProkSchema(ctx,w,h,variant,t,small){
    var cy=h*(small?.47:.49), cellW=Math.min(w*.66,680), cellH=Math.min(h*(small?.34:.38),170);
    if(variant==='cyano'){
      var cx=w/2, bx=cx-cellW/2-Math.min(w*.04,28), by=cy-cellH/2, rad=cellH*.42;
      ctx.save();
      ctx.fillStyle='rgba(78,203,143,.08)'; ctx.strokeStyle='#4ecb8f'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.roundRect(bx,by,cellW,cellH,rad); ctx.fill(); ctx.stroke();
      ctx.strokeStyle='rgba(127,211,255,.9)'; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.roundRect(bx+7,by+7,cellW-14,cellH-14,Math.max(0,rad-6)); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.roundRect(bx+11,by+11,cellW-22,cellH-22,Math.max(0,rad-10)); ctx.clip();
      for(var l=0;l<4;l++){
        var ly=by+cellH*(.27+l*.15), x0=bx+cellW*.14, x1=bx+cellW*.88;
        ctx.strokeStyle=l%2?'rgba(88,190,150,.75)':'rgba(96,168,220,.72)'; ctx.lineWidth=small?2:3;
        ctx.beginPath(); for(var k=0;k<=30;k++){ var u=k/30, px=x0+(x1-x0)*u, py=ly+Math.sin(u*Math.PI*4+t*.6+l*.8)*(small?3:5); if(k===0)ctx.moveTo(px,py); else ctx.lineTo(px,py); } ctx.stroke();
      }
      ctx.restore();
      var nx=bx+cellW*.30, ny=cy;
      ctx.fillStyle='rgba(139,111,192,.14)'; ctx.strokeStyle='rgba(166,139,224,.9)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.ellipse(nx,ny,cellW*.13,cellH*.23,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
      for(var k2=0;k2<3;k2++){ ctx.beginPath(); for(var j=0;j<=50;j++){ var u2=j/50*Math.PI*2, rr2=.55+.35*Math.sin(u2*3+k2*2+t*.6); var qx=nx+Math.cos(u2+k2*2.1+t*.16)*cellW*.10*rr2, qy=ny+Math.sin(u2+k2*2.1+t*.16)*cellH*.18*rr2; if(j===0)ctx.moveTo(qx,qy); else ctx.lineTo(qx,qy); } ctx.stroke(); }
      var pxs=[{x:.58,y:-.16,ph:.3},{x:.64,y:.17,ph:2.1}];
      pxs.forEach(function(pl){ var px=bx+cellW*pl.x, py=cy+cellH*pl.y+Math.sin(t*.8+pl.ph)*1.5, pr=Math.min(9,cellH*.065); ctx.fillStyle='rgba(239,139,181,.2)'; ctx.strokeStyle='#ef8bb5'; ctx.lineWidth=1.6; ctx.beginPath(); ctx.ellipse(px,py,pr+2,pr,0,0,Math.PI*2); ctx.fill(); ctx.stroke(); });
      for(var r=0;r<34;r++){ var rxp=bx+cellW*(.08+((r*37)%84)/100), ryp=by+cellH*(.14+((r*53)%72)/100); if(Math.abs(rxp-nx)<cellW*.14&&Math.abs(ryp-ny)<cellH*.24) continue; if(rxp>bx+cellW*.5&&rxp<bx+cellW*.74&&Math.abs(ryp-cy)<cellH*.27) continue; ctx.fillStyle='rgba(127,211,255,.8)'; ctx.beginPath(); ctx.arc(rxp,ryp,1.4+((r%3)*.4),0,Math.PI*2); ctx.fill(); }
      ctx.fillStyle='#e8e1ff'; ctx.font='bold 10px "Microsoft YaHei"'; ctx.textAlign='center'; ctx.fillText('拟核 nucleoid',nx,ny+cellH*.30+12);
      if(!small){
        ctx.textAlign='left'; ctx.fillStyle='#dbe8fa'; ctx.font='11px "Microsoft YaHei"'; ctx.fillText('细胞壁（肽聚糖）· 细胞膜',14,26);
        ctx.fillStyle='rgba(126,225,190,.95)'; ctx.fillText('光合片层（叶绿素 + 藻蓝素，无叶绿体）',14,46);
        ctx.textAlign='right'; ctx.fillStyle='rgba(159,176,196,.86)'; ctx.font='10.5px "Microsoft YaHei"'; ctx.fillText('蓝细菌（原核 · 光合）· Cyanobacterium',w-12,26);
        ctx.fillText('蓝绿色菌体 · 可单细胞或丝状',w-12,44);
      }else{ ctx.textAlign='left'; ctx.fillStyle='#dbe8fa'; ctx.font='10px "Microsoft YaHei"'; ctx.fillText('细胞壁 · 细胞膜 · 光合片层（无叶绿体）',12,22); ctx.textAlign='right'; ctx.fillStyle='rgba(159,176,196,.86)'; ctx.fillText('蓝细菌（原核 · 光合）',w-10,22); }
      ctx.restore(); return;
    }
    var cx2=w/2, rx=Math.min(cellW*.32,small?120:210), ry=Math.min(cellH*.78,small?68:118);
    ctx.save();
    ctx.beginPath();
    for(var i=0;i<=64;i++){ var a=i/64*Math.PI*2, wob=1+.08*Math.sin(a*3+t*.4)+.05*Math.cos(a*5-t*.3); var x=cx2+Math.cos(a)*rx*wob, y=cy+Math.sin(a)*ry*wob; if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y); }
    ctx.closePath(); ctx.fillStyle='rgba(239,139,181,.10)'; ctx.fill();
    ctx.strokeStyle='#ef8bb5'; ctx.lineWidth=small?4:5; ctx.stroke();
    ctx.strokeStyle='rgba(127,211,255,.9)'; ctx.lineWidth=small?1.5:2; ctx.stroke();
    ctx.fillStyle='rgba(139,111,192,.14)'; ctx.strokeStyle='rgba(166,139,224,.9)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.ellipse(cx2,cy,rx*.38,ry*.3,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    for(var d=0;d<3;d++){ ctx.beginPath(); for(var s=0;s<=48;s++){ var u3=s/48*Math.PI*2, rr3=.55+.35*Math.sin(u3*3+d*2+t*.6); var qx2=cx2+Math.cos(u3+d*2.1+t*.16)*rx*.30*rr3, qy2=cy+Math.sin(u3+d*2.1+t*.16)*ry*.22*rr3; if(s===0)ctx.moveTo(qx2,qy2); else ctx.lineTo(qx2,qy2); } ctx.stroke(); }
    var prx=[{x:.55,y:-.45},{x:-.50,y:.46}];
    prx.forEach(function(p){ var px=cx2+rx*p.x, py=cy+ry*p.y, pr=Math.min(8,ry*.12); ctx.fillStyle='rgba(239,139,181,.2)'; ctx.strokeStyle='#ef8bb5'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.ellipse(px,py,pr+2,pr,0,0,Math.PI*2); ctx.fill(); ctx.stroke(); });
    for(var r2=0;r2<30;r2++){ var rxp2=cx2+Math.cos(r2*2.4+t*.1)*rx*(.25+.55*((r2*17)%10)/10), ryp2=cy+Math.sin(r2*1.9+t*.12)*ry*(.25+.55*((r2*13)%10)/10); ctx.fillStyle='rgba(127,211,255,.8)'; ctx.beginPath(); ctx.arc(rxp2,ryp2,1.4+((r2%3)*.4),0,Math.PI*2); ctx.fill(); }
    if(!small){
      ctx.textAlign='left'; ctx.fillStyle='#dbe8fa'; ctx.font='11px "Microsoft YaHei"'; ctx.fillText('细胞膜（无细胞壁，最外层）',14,26);
      ctx.fillStyle='rgba(255,190,212,.95)'; ctx.fillText('形态多变 · 只有核糖体一种细胞器',14,46);
      ctx.textAlign='right'; ctx.fillStyle='rgba(159,176,196,.86)'; ctx.font='10.5px "Microsoft YaHei"'; ctx.fillText('支原体（原核 · 无细胞壁）· Mycoplasma',w-12,26);
      ctx.fillText('青霉素等抑制细胞壁合成的抗生素对它无效',w-12,44);
    }else{ ctx.textAlign='left'; ctx.fillStyle='#dbe8fa'; ctx.font='10px "Microsoft YaHei"'; ctx.fillText('细胞膜 · 无细胞壁',12,22); ctx.textAlign='right'; ctx.fillStyle='rgba(159,176,196,.86)'; ctx.fillText('支原体（原核 · 无细胞壁）',w-10,22); }
    ctx.restore();
  }

  function infoOf(key,scope){
    var d=DATA[key]; if(!d) return null;
    scope=scope||'schema';
    if(key==='prokcell'){
      var v=prokCur(), o=v.scopes[scope]||v.scopes.schema, base=d[scope]||d.schema;
      return Object.assign({},base,o,{title:v.name,en:v.en,note:v.note,watch:v.watch,geometry:v.geometry,bondType:v.bondType});
    }
    return d[scope]||d.schema;
  }

  window.LabScope=(function(){
    return {
      keys:['cell','animalcell','prokcell'],
      modes:['schema','light','tem'],
      has:function(key){ return !!DATA[key]; },
      info:infoOf,
      drawProkSchema:drawProkSchema,
      setProkType:function(v){ if(PROK_VARIANTS[v]) prokVariant=v; },
      prokType:function(){ return prokVariant; },
      prokVariants:function(){ return Object.keys(PROK_VARIANTS); },
      hit:function(mode,x,y,w,h,zoom,panX,panY){
        if(mode!=='light'&&mode!=='tem') return null;
        zoom=clamp(zoom||1,.8,1.8); panX=panX||0; panY=panY||0;
        var sx=w/2+(x-w/2-panX)/zoom, sy=h/2+(y-h/2-panY)/zoom, best=null, bestR=Infinity;
        for(var i=0;i<lastRegions.length;i++){ var r=lastRegions[i], dd=Math.hypot(sx-r.x,sy-r.y); if(dd<=r.r && r.r<bestR){ best=r; bestR=r.r; } }
        if(!best) return null;
        return {id:best.id,label:best.label,en:best.en,note:best.note};
      },
      draw:function(ctx,w,h,key,scope,t,opt){
        if(!DATA[key]||(scope!=='light'&&scope!=='tem')) return;
        opt=opt||{}; var small=!!opt.small, zoom=clamp(opt.zoom||1,.8,1.8), panX=opt.panX||0, panY=opt.panY||0;
        lastRegions=[];
        ctx.save(); plate(ctx,w,h,key,scope,small);
        ctx.save(); ctx.translate(w/2+panX,h/2+panY); ctx.scale(zoom,zoom); ctx.translate(-w/2,-h/2);
        var regions=lastRegions;
        if(key==='cell'){ if(scope==='light') drawPlantLight(ctx,w,h,t||0,small,regions); else drawPlantTem(ctx,w,h,t||0,small,regions); }
        if(key==='animalcell'){ if(scope==='light') drawAnimalLight(ctx,w,h,t||0,small,regions); else drawAnimalTem(ctx,w,h,t||0,small,regions); }
        if(key==='prokcell'){ if(scope==='light') drawProkLight(ctx,w,h,t||0,small,regions); else drawProkTem(ctx,w,h,t||0,small,regions); }
        ctx.restore();
        var info=infoOf(key,scope);
        overlayTop(ctx,w,h,info,{small:small,zoom:zoom,mag:fmtMag(info.mag,zoom)});
        scaleBar(ctx,w,h,info.barLabel,info.barPx,zoom,scope==='light');
        drawPick(ctx,w,h,regions,opt.pick,zoom,t||0,panX,panY);
        ctx.restore();
      }
    };
  })();

  var pv=document.getElementById('modelProkVariant');
  if(pv) pv.addEventListener('click',function(e){
    var b=e.target.closest('[data-prok]'); if(!b||!PROK_VARIANTS[b.dataset.prok]) return;
    prokVariant=b.dataset.prok;
    pv.querySelectorAll('[data-prok]').forEach(function(x){ var on=x===b; x.classList.toggle('on',on); x.classList.toggle('primary',on); x.setAttribute('aria-pressed',on?'true':'false'); });
    window.dispatchEvent(new CustomEvent('lab:prokchange'));
  });
})();