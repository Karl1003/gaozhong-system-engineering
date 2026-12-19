(function(){
  'use strict';
  var Tools=window.LabTools, $=Tools.$, $$=Tools.$$;
  if(!$('#limitCanvas')) return;
  var cv=$('#limitCanvas'), ctx=cv.getContext('2d');
  var STEP=0.05, VSTP=22.4, DUR=1100;
  function r4(x){ return Math.round(x*1e4)/1e4; }
  function fmt(x,d){ return Number(x).toFixed(d==null?2:d); }
  function trim(x){ return String(r4(x)); }

  var RX={
    'fe-cuso4':{
      id:'fe-cuso4', name:'铁与硫酸铜溶液', short:'铁 + 硫酸铜', scene:'fe',
      eq:'Fe + CuSO₄ → FeSO₄ + Cu', ratio:'n(Fe) : n(CuSO₄) = 1 : 1',
      A:{sym:'Fe', label:'铁', coef:1, M:56, color:'#a8b6c8', def:0.25},
      B:{sym:'CuSO₄', label:'硫酸铜', coef:1, M:160, color:'#3b82f6', def:0.15},
      P:{sym:'Cu', label:'铜', coef:1, M:64, color:'#e07b39', kind:'mass'},
      extra:[{sym:'FeSO₄', coef:1, M:152}],
      presets:{exact:[0.20,0.20], aExcess:[0.30,0.15], bExcess:[0.15,0.30]},
      tips:[
        '<b>湿法炼铜</b>：Fe + CuSO₄ = FeSO₄ + Cu，属于置换反应，溶液由蓝色变为浅绿色。',
        '<b>易错</b>：铁有剩余时，溶液中 CuSO₄ 已完全反应，固体中只有 Cu 和剩余的 Fe；滤液中只有 FeSO₄。',
        '<b>定量</b>：56 g Fe 恰好与 160 g CuSO₄ 反应生成 152 g FeSO₄ 和 64 g Cu，质量守恒。'
      ]
    },
    'na2co3-hcl':{
      id:'na2co3-hcl', name:'碳酸钠与盐酸', short:'碳酸钠 + 盐酸', scene:'carbonate',
      eq:'Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂↑', ratio:'n(Na₂CO₃) : n(HCl) = 1 : 2',
      A:{sym:'Na₂CO₃', label:'碳酸钠', coef:1, M:106, color:'#cbd5e1', def:0.20},
      B:{sym:'HCl', label:'盐酸', coef:2, M:36.5, color:'#fde68a', def:0.30},
      P:{sym:'CO₂', label:'二氧化碳', coef:1, M:44, color:'#7dd3fc', kind:'gas'},
      extra:[{sym:'NaCl', coef:2, M:58.5}, {sym:'H₂O', coef:1, M:18}],
      presets:{exact:[0.15,0.30], aExcess:[0.20,0.30], bExcess:[0.10,0.40]},
      tips:[
        '<b>系数比是 1 : 2</b>：不能拿 n(Na₂CO₃) 与 n(HCl) 直接比大小，要先除以各自化学计量数。</b>',
        '<b>气体体积</b>：标准状况下 V(CO₂) = n(CO₂) × 22.4 L/mol（仅适用于气体，且状态为标准状况）。',
        '<b>守恒校验</b>：Na⁺、Cl⁻、C、H、O 原子个数反应前后均相等；若 Na₂CO₃ 过量，反应后溶液仍呈碱性。'
      ]
    },
    'h2-o2':{
      id:'h2-o2', name:'氢气在氧气中燃烧', short:'氢气 + 氧气', scene:'spark',
      eq:'2H₂ + O₂ → 2H₂O', ratio:'n(H₂) : n(O₂) = 2 : 1',
      A:{sym:'H₂', label:'氢气', coef:2, M:2, color:'#7dd3fc', def:0.30},
      B:{sym:'O₂', label:'氧气', coef:1, M:32, color:'#f9a8d4', def:0.10},
      P:{sym:'H₂O', label:'水', coef:2, M:18, color:'#60a5fa', kind:'mass'},
      extra:[],
      presets:{exact:[0.20,0.10], aExcess:[0.30,0.05], bExcess:[0.10,0.15]},
      tips:[
        '<b>分子个数比</b>：2 个 H₂ 分子与 1 个 O₂ 分子恰好生成 2 个 H₂O 分子，即系数比 = 物质的量之比 = 分子个数比。',
        '<b>点燃前验纯</b>：氢气与空气混合遇明火可能爆炸，点燃前必须检验纯度。',
        '<b>过量判断</b>：若 H₂ 与 O₂ 按 2 : 1 恰好完全反应无剩余；否则比值 n(H₂)/2 与 n(O₂)/1 中较小者先耗尽。'
      ]
    },
    'al-hcl':{
      id:'al-hcl', name:'铝与稀盐酸', short:'铝 + 盐酸', scene:'al',
      eq:'2Al + 6HCl → 2AlCl₃ + 3H₂↑', ratio:'n(Al) : n(HCl) = 1 : 3',
      A:{sym:'Al', label:'铝', coef:2, M:27, color:'#cbd5e1', def:0.10},
      B:{sym:'HCl', label:'盐酸', coef:6, M:36.5, color:'#fde68a', def:0.45},
      P:{sym:'H₂', label:'氢气', coef:3, M:2, color:'#7dd3fc', kind:'gas'},
      extra:[{sym:'AlCl₃', coef:2, M:133.5}],
      presets:{exact:[0.10,0.30], aExcess:[0.15,0.30], bExcess:[0.05,0.45]},
      tips:[
        '<b>系数化简</b>：2Al + 6HCl = 2AlCl₃ + 3H₂↑ 可看作 n(Al) : n(HCl) = 1 : 3，n(Al) : n(H₂) = 2 : 3。',
        '<b>铝的价态</b>：铝与盐酸反应生成 Al³⁺，1 mol Al 失去 3 mol 电子；对应生成 1.5 mol H₂。',
        '<b>易错</b>：铝与盐酸反应后若铝过量，剩余固体只有 Al；溶液中只含 AlCl₃，不含 HCl。'
      ]
    }
  };
  var st={ rx:'fe-cuso4', a:RX['fe-cuso4'].A.def, b:RX['fe-cuso4'].B.def, phase:0, start:0, progress:0, recorded:false, t:0, rows:[] };
  var raf=0;

  function rx(){ return RX[st.rx]; }
  function getAmounts(){
    var r=rx();
    return { a:r4(st.a), b:r4(st.b) };
  }
  function compute(){
    var r=rx(), am=getAmounts(), a=am.a, b=am.b;
    var qa=a/r.A.coef, qb=b/r.B.coef;
    var exact=Math.abs(qa-qb)<1e-9;
    var lim=exact?null:(qa<qb?'A':'B');
    var extent=Math.min(qa,qb);
    var prod=r4(extent*r.P.coef);
    var leftA=r4(Math.max(0,a-extent*r.A.coef));
    var leftB=r4(Math.max(0,b-extent*r.B.coef));
    var massA=r4(a*r.A.M), massB=r4(b*r.B.M), total=r4(massA+massB);
    var prodMass=r4(prod*r.P.M), prodVol=r.P.kind==='gas'?r4(prod*VSTP):null;
    return {r:r,a:a,b:b,qa:r4(qa),qb:r4(qb),exact:exact,lim:lim,extent:r4(extent),prod:prod,leftA:leftA,leftB:leftB,massA:massA,massB:massB,total:total,prodMass:prodMass,prodVol:prodVol};
  }
  function leftoverText(c){
    if(c.exact) return '恰好完全反应，无剩余';
    var parts=[];
    if(c.leftA>0) parts.push(c.r.A.sym+' '+fmt(c.leftA)+' mol');
    if(c.leftB>0) parts.push(c.r.B.sym+' '+fmt(c.leftB)+' mol');
    return parts.join('、');
  }
  function productText(c){
    var p=c.r.P;
    return p.sym+' '+fmt(c.prod)+' mol';
  }
  function massText(c){
    return c.r.P.kind==='gas' ? fmt(c.prodVol)+' L（标准状况）' : fmt(c.prodMass)+' g';
  }
  function phenomenon(c){
    var s='';
    if(c.r.scene==='fe'){
      s='铁表面析出红色固体，蓝色溶液变为浅绿色';
      if(c.leftB>0) s='铁表面析出红色固体，溶液蓝色变浅（CuSO₄ 有剩余）';
      if(c.leftA>0 && c.leftB===0) s+='；铁未完全溶解，有剩余';
    }else if(c.r.scene==='carbonate'){
      s='溶液中产生大量无色气泡（CO₂）';
      if(c.leftA>0 && c.leftB===0) s+='；反应后仍有 Na₂CO₃ 剩余，溶液呈碱性';
      if(c.leftB>0 && c.leftA===0) s+='；反应后盐酸有剩余，溶液呈酸性';
    }else if(c.r.scene==='spark'){
      s='电火花引燃后发生剧烈反应，瓶壁出现水雾和水珠';
      if(c.leftA>0) s+='；瓶中剩余 '+c.r.A.sym+'，点燃时可能听到爆鸣声';
      if(c.leftB>0) s+='；瓶中剩余 '+c.r.B.sym;
    }else if(c.r.scene==='al'){
      s='铝片表面产生大量气泡，铝片逐渐溶解';
      if(c.leftA>0 && c.leftB===0) s+='；铝有剩余，反应后溶液呈中性（只有 AlCl₃）';
      if(c.leftB>0 && c.leftA===0) s+='；盐酸有剩余，反应后溶液仍呈酸性';
    }
    return s;
  }

  function updateChips(){
    $$('#limitRxChips .btn').forEach(function(b){ b.classList.toggle('on', b.dataset.rx===st.rx); });
  }
  function updateSliders(){
    var r=rx(), am=getAmounts();
    $('#limitALabel').textContent='n('+r.A.sym+')';
    $('#limitBLabel').textContent='n('+r.B.sym+')';
    $('#limitAVal').textContent=fmt(am.a)+' mol';
    $('#limitBVal').textContent=fmt(am.b)+' mol';
    $('#limitASub').textContent=r.A.label+'：M = '+r.A.M+' g/mol，m = n·M = '+fmt(am.a*r.A.M)+' g';
    $('#limitBSub').textContent=r.B.label+'：M = '+r.B.M+' g/mol，m = n·M = '+fmt(am.b*r.B.M)+' g';
    $('#limitA').value=am.a; $('#limitB').value=am.b;
  }
  function updateEquation(){
    var r=rx();
    $('#limitEq').textContent=r.eq;
    $('#limitRatio').textContent=r.ratio+'（方程式中化学计量数之比）';
    $('#limitTips').innerHTML=r.tips.map(function(t){ return '<li>'+t+'</li>'; }).join('');
  }
  function renderParticles(){
    var r=rx(), am=getAmounts(), beforeA='', beforeB='';
    $$('#limitBefore .limit-pgroup').forEach(function(el){ el.remove(); });
    $$('#limitAfter .limit-pgroup').forEach(function(el){ el.remove(); });
    function makeGroup(sym, mol, color, cls, note){
      var n=Math.max(0,Math.round(mol/STEP));
      if(n>14) n=14;
      var dots='';
      for(var i=0;i<n;i++) dots+='<i class="lp-dot '+(cls||'')+'" style="--c:'+color+'" title="'+sym+' · '+fmt(STEP)+' mol"></i>';
      var noteTxt = note!=null?note:(fmt(mol)+' mol');
      return '<span class="limit-pgroup"><b>'+sym+'</b><span class="limit-pdots">'+dots+'</span><em>'+noteTxt+'</em></span>';
    }
    var before=$('#limitBefore');
    before.innerHTML=makeGroup(r.A.sym,am.a,r.A.color,'',fmt(am.a)+' mol')+makeGroup(r.B.sym,am.b,r.B.color,'',fmt(am.b)+' mol');
    var after=$('#limitAfter');
    if(st.phase!==2){
      after.innerHTML='<span class="note" style="padding:8px 0">'+(st.phase===1?'反应进行中……':'点击“开始反应”后，这里显示剩余反应物与生成物粒子。')+'</span>';
      return;
    }
    var c=compute(), html='';
    if(c.leftA>0) html+=makeGroup(r.A.sym,c.leftA,r.A.color,'leftover','剩余 '+fmt(c.leftA)+' mol');
    if(c.leftB>0) html+=makeGroup(r.B.sym,c.leftB,r.B.color,'leftover','剩余 '+fmt(c.leftB)+' mol');
    if(c.exact) html+='<span class="limit-pgroup"><em style="color:#9fe3c1">无剩余反应物</em></span>';
    html+=makeGroup(r.P.sym,c.prod,r.P.color,'generated','生成 '+fmt(c.prod)+' mol');
    after.innerHTML=html;
  }
  function syncMetrics(){
    var c=compute();
    var phaseTag=$('#limitState');
    if(st.phase===0){
      phaseTag.textContent='待反应';
      $('#limitLim').textContent='待反应';
      $('#limitProdLabel').textContent='生成物（目标）';
      $('#limitProd').textContent='—';
      $('#limitMass').textContent='—';
      $('#limitLeft').textContent='—';
      $('#limitConclusion').innerHTML='调整投料后点击“<b>开始反应</b>”，系统按化学计量数之比判断<b>限量反应物</b>、生成物与剩余量；先自己算一遍，再点开验证。';
    }else if(st.phase===1){
      phaseTag.textContent='反应中…';
      $('#limitLim').textContent='判断中…';
      $('#limitProdLabel').textContent='生成物（目标）';
      $('#limitProd').textContent='—';
      $('#limitMass').textContent='—';
      $('#limitLeft').textContent='—';
      $('#limitConclusion').innerHTML='反应进行中：原子正在重新组合，按系数比先耗尽的一方决定反应进度。';
    }else{
      phaseTag.textContent='已反应';
      $('#limitLim').textContent=c.exact?'恰好完全':(c.lim==='A'?c.r.A.sym+'（限量）':c.r.B.sym+'（限量）');
      $('#limitProdLabel').textContent='生成物 · '+c.r.P.sym;
      $('#limitProd').textContent=fmt(c.prod)+' mol';
      $('#limitMass').textContent=c.r.P.kind==='gas'?('V = '+fmt(c.prodVol)+' L'):('m = '+fmt(c.prodMass)+' g');
      $('#limitLeft').textContent=c.exact?'无剩余':leftoverText(c);
      var cmp;
      if(c.exact) cmp='n('+c.r.A.sym+')/'+c.r.A.coef+' = '+fmt(c.qa)+'，n('+c.r.B.sym+')/'+c.r.B.coef+' = '+fmt(c.qb)+'，两者相等 → 恰好完全反应。';
      else if(c.lim==='A') cmp='n('+c.r.A.sym+')/'+c.r.A.coef+' = '+fmt(c.qa)+' < n('+c.r.B.sym+')/'+c.r.B.coef+' = '+fmt(c.qb)+' → <b>'+c.r.A.sym+'</b> 先耗尽，是限量反应物。';
      else cmp='n('+c.r.A.sym+')/'+c.r.A.coef+' = '+fmt(c.qa)+' > n('+c.r.B.sym+')/'+c.r.B.coef+' = '+fmt(c.qb)+' → <b>'+c.r.B.sym+'</b> 先耗尽，是限量反应物。';
      var prodExtra='生成 n('+c.r.P.sym+') = '+fmt(c.prod)+' mol（'+(c.r.P.kind==='gas'?fmt(c.prodVol)+' L，标准状况':fmt(c.prodMass)+' g')+'）';
      var extras=(c.r.extra||[]).map(function(e){ return '<br>同时生成 '+e.sym+' '+fmt(r4(c.extent*e.coef))+' mol'+(e.M?('（'+fmt(r4(c.extent*e.coef*e.M),2)+' g）'):''); }).join('');
      var leftTxt=c.exact?'无剩余':leftoverText(c);
      $('#limitConclusion').innerHTML='<b>'+c.r.name+'</b>：'+cmp+'<br>'+prodExtra+extras+'<br>剩余：'+leftTxt+'。<br><span style="color:#9fe3c1">质量守恒校验：投料总质量 '+fmt(c.total)+' g = 生成物与剩余物质量之和（按化学计量数计算）。</span>';
    }
  }
  function renderRows(){
    var tb=$('#limitRows'), rows=st.rows;
    if(!rows.length){ tb.innerHTML='<tr><td colspan="8" class="note">还没有记录；完成反应后点击“记录数据”</td></tr>'; }
    else{
      tb.innerHTML=rows.map(function(r){
        return '<tr><td>'+r.n+'</td><td>'+r.name+'</td><td>'+fmt(r.a)+' / '+fmt(r.b)+'</td><td>'+r.lim+'</td><td>'+r.prod+'</td><td>'+r.mass+'</td><td>'+r.left+'</td><td>'+r.phen+'</td></tr>';
      }).join('');
    }
    $('#limitCount').textContent=rows.length+' 条';
  }
  function flowStep(){
    if(st.phase===0) return 0;
    if(st.phase===1) return 2;
    return st.recorded?4:3;
  }
  function sync(){
    syncMetrics();
    Tools.setFlow('limitFlow',flowStep(),flowStep());
    renderParticles();
    draw();
  }

  /* ================= Canvas 实验场景 ================= */
  function roundRect(x,y,w,h,r){
    ctx.beginPath();
    ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h-r); ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    ctx.lineTo(x+r,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-r);
    ctx.lineTo(x,y+r); ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath();
  }
  function mix(c1,c2,t){
    var a=c1.match(/\w\w/g).map(function(h){return parseInt(h,16)});
    var b=c2.match(/\w\w/g).map(function(h){return parseInt(h,16)});
    return 'rgb('+a.map(function(v,i){return Math.round(v+(b[i]-v)*t)}).join(',')+')';
  }
  function drawBalance(w,h,c){
    var bw=w*0.19, bh=h*0.25, bx=w*0.055, by=h*0.55;
    ctx.save();
    roundRect(bx,by,bw,bh,10); ctx.fillStyle='#16212d'; ctx.fill(); ctx.strokeStyle='#33465a'; ctx.lineWidth=1.2; ctx.stroke();
    ctx.fillStyle='#0b121a'; roundRect(bx+8,by+9,bw-16,28,5); ctx.fill(); ctx.strokeStyle='rgba(78,203,143,.35)'; ctx.stroke();
    ctx.fillStyle='#7cf0bd'; ctx.font='700 12px Consolas,monospace'; ctx.textAlign='center';
    ctx.fillText(fmt(c.total)+' g', bx+bw/2, by+28);
    ctx.fillStyle='#6f8295'; ctx.font='10px system-ui,sans-serif'; ctx.fillText('投料总质量', bx+bw/2, by+50);
    ctx.fillStyle='#26384a'; roundRect(bx+10,by+bh-22,bw-20,10,4); ctx.fill();
    ctx.strokeStyle='#4b6075'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(bx+8,by); ctx.lineTo(bx+bw-8,by); ctx.stroke();
    ctx.fillStyle='#9fb3c8'; ctx.beginPath(); ctx.ellipse(bx+bw/2,by-4,26,6,0,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
  function drawBottles(w,h,r){
    var xs=[w*0.75,w*0.875], baseY=h*0.79, bw=w*0.065, bh=h*0.20;
    [r.A,r.B].forEach(function(item,i){
      var x=xs[i], y=baseY-bh;
      ctx.save();
      ctx.fillStyle='rgba(190,220,235,.08)'; ctx.strokeStyle='rgba(160,200,220,.5)'; ctx.lineWidth=1.4;
      roundRect(x-bw/2,y+bh*0.28,bw,bh*0.72,7); ctx.fill(); ctx.stroke();
      ctx.fillStyle=item.color; ctx.globalAlpha=.55;
      roundRect(x-bw/2+4,y+bh*0.46,bw-8,bh*0.50,5); ctx.fill(); ctx.globalAlpha=1;
      ctx.fillStyle='rgba(160,200,220,.55)'; ctx.fillRect(x-7,y+bh*0.10,14,bh*0.20);
      ctx.fillStyle='#2c4154'; roundRect(x-9,y+bh*0.02,18,10,3); ctx.fill();
      ctx.fillStyle='#0f1722'; roundRect(x-bw*0.34,y+bh*0.58,bw*0.68,bh*0.22,4); ctx.fill();
      ctx.fillStyle='#e8f5f2'; ctx.font='700 12px Consolas,monospace'; ctx.textAlign='center';
      ctx.fillText(item.sym, x, y+bh*0.74);
      ctx.fillStyle='#9fb3c8'; ctx.font='10px system-ui,sans-serif'; ctx.fillText(item.label, x, baseY+13);
      ctx.restore();
    });
  }
  function drawBeakerBase(cx,topY,botY,wTop,wBot){
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx-wTop/2,topY); ctx.lineTo(cx-wBot/2,botY-10);
    ctx.quadraticCurveTo(cx-wBot/2,botY,cx-wBot/2+12,botY);
    ctx.lineTo(cx+wBot/2-12,botY); ctx.quadraticCurveTo(cx+wBot/2,botY,cx+wBot/2,botY-10);
    ctx.lineTo(cx+wTop/2,topY);
    ctx.strokeStyle='rgba(190,220,235,.65)'; ctx.lineWidth=2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx,topY,wTop/2,5,0,0,Math.PI*2); ctx.strokeStyle='rgba(190,220,235,.5)'; ctx.lineWidth=1.4; ctx.stroke();
    for(var i=1;i<=4;i++){
      var ty=topY+(botY-topY)*i/5, half=wTop/2+(wBot-wTop)/2*i/5;
      ctx.beginPath(); ctx.moveTo(cx+half-18,ty); ctx.lineTo(cx+half-4,ty); ctx.strokeStyle='rgba(190,220,235,.35)'; ctx.lineWidth=1; ctx.stroke();
    }
    ctx.restore();
  }
  function drawBubbles(cx,liqTop,botY,half,count){
    if(st.phase!==1) return;
    ctx.save();
    for(var i=0;i<count;i++){
      var ph=(st.t*0.9+i*0.173)%1;
      var bx=cx+Math.sin(i*2.1+st.t*2)*half*0.62;
      var by=botY-8-ph*(botY-liqTop-12);
      ctx.globalAlpha=0.75*(1-ph*0.5);
      ctx.beginPath(); ctx.arc(bx,by,2+(i%3),0,Math.PI*2);
      ctx.fillStyle='rgba(186,230,253,.6)'; ctx.fill();
      ctx.strokeStyle='rgba(224,242,254,.8)'; ctx.lineWidth=0.8; ctx.stroke();
    }
    ctx.restore();
  }
  function drawBeakerScene(c,r,w,h){
    var cx=w*0.44, topY=h*0.20, botY=h*0.79, wTop=w*0.27, wBot=w*0.23;
    var liqTop=topY+(botY-topY)*0.30, half=wBot/2-8;
    var p=st.progress;
    drawBeakerBase(cx,topY,botY,wTop,wBot);
    // liquid
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx-(wTop/2-4),liqTop); ctx.lineTo(cx-(wBot/2-2),botY-10);
    ctx.quadraticCurveTo(cx-wBot/2+2,botY-3,cx-wBot/2+11,botY-3);
    ctx.lineTo(cx+wBot/2-11,botY-3); ctx.quadraticCurveTo(cx+wBot/2-2,botY-3,cx+wBot/2-2,botY-10);
    ctx.lineTo(cx+(wTop/2-4),liqTop); ctx.closePath();
    if(r.scene==='fe'){
      var startCol='#3b82f6', endCol='#7dd3a8';
      var finalRemain=c.leftB>0?c.leftB/Math.max(0.0001,c.b):0;
      var liveFrac=st.phase===0?1:(st.phase===1?(1-p*(1-finalRemain)):finalRemain);
      ctx.fillStyle=mix(endCol,startCol,liveFrac); ctx.globalAlpha=0.42; ctx.fill();
    }else if(r.scene==='carbonate'){
      ctx.fillStyle='#7dd3fc'; ctx.globalAlpha=0.26; ctx.fill();
      if(st.phase===2 && c.leftA>0 && c.leftB===0){
        ctx.globalAlpha=0.65; ctx.fillStyle='#e2e8f0';
        ctx.beginPath(); ctx.ellipse(cx,botY-11,wBot*0.32,7,0,0,Math.PI*2); ctx.fill();
      }
    }else{
      ctx.fillStyle='#fde68a'; ctx.globalAlpha=0.30; ctx.fill();
    }
    ctx.restore();
    // surface line
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx,liqTop,wBot/2-8,4,0,0,Math.PI*2);
    ctx.strokeStyle='rgba(224,242,254,.45)'; ctx.lineWidth=1.2; ctx.stroke(); ctx.restore();
    if(r.scene==='fe'){
      // iron nail + copper deposit
      ctx.save(); ctx.translate(cx,0); ctx.rotate(0.16);
      var nailTop=topY-18, nailBot=liqTop+12;
      ctx.strokeStyle='#9aa8b8'; ctx.lineWidth=7; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(0,nailTop); ctx.lineTo(0,nailBot); ctx.stroke();
      ctx.fillStyle='#c2cedb'; ctx.beginPath(); ctx.ellipse(0,nailTop,10,5,0,0,Math.PI*2); ctx.fill();
      var deposit=st.phase===0?0:(st.phase===1?p:1);
      var spots=Math.round(deposit*10);
      for(var i=0;i<spots;i++){
        var yy=nailTop+12+i*(nailBot-nailTop-10)/10;
        ctx.fillStyle= i%2?'#c2703d':'#e08a4b';
        ctx.beginPath(); ctx.arc((i%3-1)*2.5,yy,3.2,0,Math.PI*2); ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle='#93b4d8'; ctx.font='11px system-ui,sans-serif'; ctx.textAlign='left';
      ctx.fillText('CuSO₄ 溶液', cx-wTop/2, topY-10);
    }else if(r.scene==='al'){
      ctx.save(); ctx.translate(cx,0); ctx.rotate(-0.06);
      ctx.fillStyle='#cbd5e1'; roundRect(-5,topY-10,10,liqTop-topY+58,3); ctx.fill();
      ctx.fillStyle='#94a3b8'; ctx.fillRect(-5,topY+24,10,2);
      ctx.restore();
      ctx.fillStyle='#9fb3c8'; ctx.font='11px system-ui,sans-serif'; ctx.textAlign='left';
      ctx.fillText('稀盐酸 + 铝片', cx-wTop/2, topY-10);
    }else if(r.scene==='carbonate'){
      ctx.fillStyle='#9fb3c8'; ctx.font='11px system-ui,sans-serif'; ctx.textAlign='left';
      ctx.fillText('Na₂CO₃ + 盐酸', cx-wTop/2, topY-10);
      if(st.phase===1) drawBubbles(cx,liqTop,botY-10,half,16);
      if(st.phase===2){
        ctx.fillStyle='#bae6fd'; ctx.font='13px system-ui,sans-serif'; ctx.textAlign='left';
        ctx.fillText('CO₂ ↑', cx+wTop/2+12, liqTop+10);
      }
    }
    if(r.scene==='al'){
      if(st.phase===1) drawBubbles(cx,liqTop,botY-10,half,18);
      if(st.phase===2){
        ctx.fillStyle='#bae6fd'; ctx.font='13px system-ui,sans-serif'; ctx.textAlign='left';
        ctx.fillText('H₂ ↑', cx+wTop/2+12, liqTop+10);
      }
    }
    // labels after
    if(st.phase===2){
      ctx.textAlign='center'; ctx.font='11.5px system-ui,sans-serif';
      if(c.r.scene==='fe'){
        ctx.fillStyle='#9fe3c1';
        ctx.fillText(c.leftB>0?'溶液仍含 CuSO₄':'溶液变为浅绿色（FeSO₄）', cx, botY+18);
      }else if(c.r.scene==='carbonate'){
        ctx.fillStyle='#9fe3c1'; ctx.fillText('生成气体 CO₂ '+fmt(c.prodVol)+' L（标况）', cx, botY+18);
      }else if(c.r.scene==='al'){
        ctx.fillStyle='#9fe3c1'; ctx.fillText('生成气体 H₂ '+fmt(c.prodVol)+' L（标况）', cx, botY+18);
      }
    }
  }
  function drawSparkScene(c,r,w,h){
    var cx=w*0.44, topY=h*0.18, botY=h*0.78, ww=w*0.24, hh=botY-topY;
    ctx.save();
    ctx.fillStyle='rgba(190,220,235,.06)'; ctx.strokeStyle='rgba(190,220,235,.6)'; ctx.lineWidth=2;
    roundRect(cx-ww/2,topY,ww,hh,22); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#2c4154'; roundRect(cx-14,topY-12,28,14,4); ctx.fill();
    var gasTop=topY+hh*0.30;
    var p=st.progress;
    ctx.beginPath(); ctx.rect(cx-ww/2+4,gasTop,ww-8,botY-4-gasTop);
    var gasCol='#94a3b8';
    if(st.phase===0) gasCol='#a5b4fc';
    else if(st.phase===1) gasCol=mix('#a5b4fc','#f9a8d4',p*0.6);
    else if(c.leftA>0) gasCol='#7dd3fc';
    else if(c.leftB>0) gasCol='#f9a8d4';
    else gasCol='#cbd5e1';
    ctx.fillStyle=gasCol; ctx.globalAlpha=st.phase===2 && c.leftA===0 && c.leftB===0?0.16:0.30; ctx.fill();
    ctx.globalAlpha=1;
    // gas molecules dots
    if(st.phase!==2 || c.leftA>0 || c.leftB>0){
      for(var i=0;i<14;i++){
        var dx=cx-ww/2+18+((i*37)%(ww-36));
        var dy=gasTop+14+((i*53)%(botY-gasTop-24));
        ctx.beginPath(); ctx.arc(dx,dy,2.4,0,Math.PI*2);
        ctx.fillStyle=i%2?'rgba(125,211,252,.75)':'rgba(249,168,212,.75)'; ctx.fill();
      }
    }
    if(st.phase===1 && p<0.45){
      var flash=(1-p/0.45);
      var g=ctx.createRadialGradient(cx,gasTop+hh*0.22,2,cx,gasTop+hh*0.22,38);
      g.addColorStop(0,'rgba(255,250,190,'+(0.95*flash)+')');
      g.addColorStop(0.5,'rgba(253,224,71,'+(0.55*flash)+')');
      g.addColorStop(1,'rgba(253,224,71,0)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,gasTop+hh*0.22,38,0,Math.PI*2); ctx.fill();
    }
    if(st.phase===2){
      // water droplets on wall
      for(var k=0;k<10;k++){
        var wx=cx-ww/2+12+((k*31)%(ww-24));
        var wy=topY+18+((k*47)%(hh-60));
        ctx.beginPath(); ctx.ellipse(wx,wy,2.2,3.6,0,0,Math.PI*2);
        ctx.fillStyle='rgba(147,197,253,.65)'; ctx.fill();
      }
      ctx.fillStyle='rgba(96,165,250,.5)';
      roundRect(cx-ww/2+8,botY-16,ww-16,10,5); ctx.fill();
    }
    ctx.restore();
    ctx.textAlign='center'; ctx.font='11.5px system-ui,sans-serif'; ctx.fillStyle='#9fb3c8';
    ctx.fillText(st.phase===2?'H₂O 液滴':'H₂ + O₂ 混合气体', cx, topY-22);
    if(st.phase===2){
      ctx.fillStyle='#9fe3c1';
      ctx.fillText('剩余：'+(c.leftA>0?c.r.A.sym+' '+fmt(c.leftA)+' mol  ':'')+(c.leftB>0?c.r.B.sym+' '+fmt(c.leftB)+' mol':'')+(c.leftA===0&&c.leftB===0?'无（恰好完全）':''), cx, botY+20);
    }
  }
  function draw(){
    var size=Tools.fitCanvas(cv), w=size.w, h=size.h;
    if(w<20 || h<20) return;
    var c=compute(), r=c.r;
    ctx.clearRect(0,0,w,h);
    // background bench
    ctx.fillStyle='#0d141d'; ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='rgba(80,120,150,.08)'; ctx.lineWidth=1;
    for(var gx=20;gx<w;gx+=28){ ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,h); ctx.stroke(); }
    for(var gy=20;gy<h;gy+=28){ ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(w,gy); ctx.stroke(); }
    ctx.fillStyle='#1b2a38'; ctx.fillRect(0,h*0.79,w,h*0.21);
    ctx.fillStyle='#24384a'; ctx.fillRect(0,h*0.79,w,3);
    // title & state
    ctx.textAlign='left'; ctx.fillStyle='#8fd9c8'; ctx.font='700 12px system-ui,sans-serif';
    ctx.fillText('化学实验台 · '+r.name, 16, 22);
    ctx.textAlign='right'; ctx.fillStyle=st.phase===2?'#9fe3c1':(st.phase===1?'#fde68a':'#93a8bb');
    ctx.font='600 11.5px system-ui,sans-serif';
    ctx.fillText(st.phase===0?'待反应':(st.phase===1?'反应中…':'已反应'), w-14, 22);
    drawBalance(w,h,c);
    drawBottles(w,h,r);
    if(r.scene==='spark') drawSparkScene(c,r,w,h); else drawBeakerScene(c,r,w,h);
    ctx.textAlign='center'; ctx.fillStyle='#5f768b'; ctx.font='10.5px system-ui,sans-serif';
    ctx.fillText('提示：先看投料比，再点“开始反应”；记录后可用粒子示意图核对剩余与生成', w*0.5, h-8);
  }

  /* ================= 交互 ================= */
  function startReaction(){
    if(st.phase===1) return;
    st.phase=1; st.start=performance.now(); st.progress=0; st.recorded=false;
    $('#limitHint').textContent='反应进行中：按 n(A)/系数 与 n(B)/系数 比较，比值小的一方先耗尽。';
    sync();
    cancelAnimationFrame(raf);
    function loop(now){
      var p=(now-st.start)/DUR; if(p>1) p=1;
      st.progress=p; st.t=now/1000;
      draw();
      if(p<1){ raf=requestAnimationFrame(loop); }
      else{
        st.phase=2; st.progress=1; st.recorded=false;
        var c=compute();
        $('#limitHint').textContent='反应完成：'+(c.exact?'恰好完全反应，无剩余。':('限量反应物 '+ (c.lim==='A'?c.r.A.sym:c.r.B.sym) +' 已完全反应；剩余 '+leftoverText(c)+'。'))+' 点击“记录数据”保存本组。';
        sync();
      }
    }
    raf=requestAnimationFrame(loop);
  }
  function stopRaf(){ cancelAnimationFrame(raf); raf=0; }
  function markChanged(){
    stopRaf();
    st.phase=0; st.progress=0; st.recorded=false;
    $('#limitHint').textContent='投料已改变：先判断谁过量，再点击“开始反应”验证。';
    sync();
  }
  function loadReaction(id){
    if(!RX[id]) return;
    stopRaf();
    st.rx=id;
    st.a=RX[id].A.def; st.b=RX[id].B.def; st.phase=0; st.progress=0; st.recorded=false;
    updateChips(); updateSliders(); updateEquation();
    $('#limitHint').textContent='已切换反应：读取方程式系数比，调整投料后点击“开始反应”。';
    sync();
  }
  function setAmounts(a,b){
    var r=rx();
    a=Math.max(STEP,Math.min(0.60,Math.round(a/STEP)*STEP));
    b=Math.max(STEP,Math.min(0.60,Math.round(b/STEP)*STEP));
    st.a=r4(a); st.b=r4(b);
    updateSliders(); markChanged();
  }
  function reset(){
    stopRaf();
    var id=st.rx;
    st.a=RX[id].A.def; st.b=RX[id].B.def; st.phase=0; st.progress=0; st.recorded=false; st.rows=[];
    renderRows(); updateSliders(); updateEquation();
    $('#limitHint').textContent='已重置实验台：恢复默认投料，清空记录；先按化学计量数之比判断限量反应物与过量反应物，再点击“开始反应”。';
    sync();
  }
  function demo(){
    reset();
    var id=st.rx, r=RX[id];
    setTimeout(function(){ startReaction(); },200);
    setTimeout(function(){ $('#limitRecord').click(); },1550);
    setTimeout(function(){ setAmounts(r.presets.aExcess[0],r.presets.aExcess[1]); },1750);
    setTimeout(function(){ startReaction(); },1950);
    setTimeout(function(){ $('#limitRecord').click(); },3250);
    setTimeout(function(){ $('#limitHint').textContent='自动演示完成：完成“恰好 / 过量”对比，并记录 2 组数据；可切换反应或导出 CSV。'; },3420);
  }

  // bind reaction chips
  function initChips(){
    var box=$('#limitRxChips'), html='';
    Object.keys(RX).forEach(function(k){ html+='<button class="btn small'+(k===st.rx?' on':'')+'" data-rx="'+k+'">'+RX[k].short+'</button>'; });
    box.innerHTML=html;
    $$('#limitRxChips .btn').forEach(function(b){ b.addEventListener('click',function(){ loadReaction(b.dataset.rx); }); });
  }
  $('#limitA').addEventListener('input',function(e){ st.a=r4(parseFloat(e.target.value)); updateSliders(); markChanged(); });
  $('#limitB').addEventListener('input',function(e){ st.b=r4(parseFloat(e.target.value)); updateSliders(); markChanged(); });
  $$('.limit-presets .btn').forEach(function(b){ b.addEventListener('click',function(){
    var r=rx(), key=b.dataset.preset, pr=r.presets[key];
    if(pr) setAmounts(pr[0],pr[1]);
    $('#limitHint').textContent='已套用投料组合：'+b.textContent+'；点击“开始反应”验证判断。';
  }); });
  $('#limitStart').addEventListener('click',startReaction);
  $('#limitRecord').addEventListener('click',function(){
    if(st.phase!==2){ $('#limitHint').textContent='还不能记录：请先点击“开始反应”，等反应完成并判断限量反应物后再记录。'; return; }
    if(st.recorded){ $('#limitHint').textContent='本组投料已记录；改变投料或切换反应后可记录新的一组。'; return; }
    var c=compute();
    var limTxt=c.exact?'恰好完全（无剩余）':((c.lim==='A'?c.r.A.sym:c.r.B.sym)+'（限量）');
    var row={ n:st.rows.length+1, name:c.r.name, a:c.a, b:c.b, lim:limTxt, prod:productText(c), mass:massText(c), left:c.exact?'无剩余':leftoverText(c), phen:phenomenon(c) };
    st.rows.push(row); st.recorded=true;
    $('#limitHint').textContent='已记录第 '+st.rows.length+' 组：'+c.r.name+'，'+limTxt+'；'+productText(c)+'，'+massText(c)+'。';
    renderRows(); sync();
  });
  $('#limitCsv').addEventListener('click',function(){
    if(!st.rows.length){ $('#limitHint').textContent='暂无数据：完成反应并记录后再导出 CSV。'; return; }
    var lines=['次数,反应,A物质,投料n(A)/mol,B物质,投料n(B)/mol,限量反应物,生成物,生成物n/mol,生成物质量或体积,剩余反应物,现象'];
    st.rows.forEach(function(r){
      var rxObj=null; Object.keys(RX).forEach(function(k){ if(RX[k].name===r.name) rxObj=RX[k]; });
      var aSym=rxObj?rxObj.A.sym:'A', bSym=rxObj?rxObj.B.sym:'B';
      var pSym=r.prod.split(' ')[0], pMol=(r.prod.match(/([\d.]+) mol/)||[])[1]||'';
      lines.push([r.n,r.name,aSym,fmt(r.a),bSym,fmt(r.b),r.lim,pSym,pMol,r.mass,r.left,r.phen].map(function(v){ return '"'+String(v).replace(/"/g,'""')+'"'; }).join(','));
    });
    Tools.downloadCsv('限量反应台-实验数据.csv',lines);
  });
  $('#limitSave').addEventListener('click',function(){
    if(st.phase!==2){ $('#limitHint').textContent='先完成反应并记录数据，再保存到记录本。'; return; }
    var c=compute();
    window.LabNotebook.add({ lab:'化学', experiment:'探究限量反应物与过量计算（'+c.r.name+'）', summary:c.r.name+'：投料 n('+c.r.A.sym+')='+fmt(c.a)+' mol，n('+c.r.B.sym+')='+fmt(c.b)+' mol；'+(c.exact?'恰好完全反应':('限量物 '+(c.lim==='A'?c.r.A.sym:c.r.B.sym)))+'；生成 '+c.r.P.sym+' '+fmt(c.prod)+' mol（'+(c.r.P.kind==='gas'?fmt(c.prodVol)+' L 标况':fmt(c.prodMass)+' g')+'）；剩余 '+(c.exact?'无':leftoverText(c)) });
    $('#limitHint').textContent='已保存到实验记录本。';
  });
  $('#limitReset').addEventListener('click',reset);
  window.addEventListener('resize',function(){ draw(); });

  initChips(); updateChips(); updateSliders(); updateEquation(); renderRows();
  window.ChemLimit={ draw:draw, reset:reset, demo:demo, onShow:function(){ sync(); } };
  reset();
})();