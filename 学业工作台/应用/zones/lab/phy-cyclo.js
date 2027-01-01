(function(){
  'use strict';
  var T=(typeof window!=='undefined'&&window.LabTools)||{};
  var $=T.$||function(s,r){return (r||document).querySelector(s)};
  var $$=T.$$||function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var VERSION='1.1.0';
  var E_CHARGE=1.6e-19, PROTON_MASS=1.67e-27, MEV=1.602176634e-13, C_LIGHT=3e8;
  var PARTICLES={
    proton:{id:'proton',label:'质子 ¹H⁺',short:'质子',q:1,m:1},
    deuteron:{id:'deuteron',label:'氘核 ²H⁺',short:'氘核',q:1,m:2},
    triton:{id:'triton',label:'氚核 ³H⁺',short:'氚核',q:1,m:3},
    alpha:{id:'alpha',label:'α 粒子 ⁴He²⁺',short:'α 粒子',q:2,m:4}
  };
  var DEFAULT={particle:'proton',B:1.0,R:0.5,U:100};
  var RANGE={BMin:0.4,BMax:2.0,BStep:0.1,RMin:0.2,RMax:1.0,RStep:0.05,UMin:20,UMax:200,UStep:10};
  var MAX_ARCS=180;
  var SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};

  function clamp(v,a,b){ v=Number(v); if(!isFinite(v)) return a; return Math.max(a,Math.min(b,v)); }
  function fmt(v,d){ v=Number(v)||0; if(Math.abs(v)<Math.pow(10,-d-1)) v=0; return v.toFixed(d); }
  function sci(v,d){
    v=Number(v)||0; if(v===0) return '0';
    var e=Math.floor(Math.log10(Math.abs(v))), m=v/Math.pow(10,e);
    var es=String(e).split('').map(function(ch){ return SUP[ch]||ch; }).join('');
    return m.toFixed(d)+'×10'+es;
  }
  function normParticle(p){ p=String(p||'').toLowerCase(); return PARTICLES[p]?p:''; }
  function particleOf(p){ var id=normParticle(p); return id?PARTICLES[id]:null; }

  function calc(particle,B,R,U){
    var pid=normParticle(particle); if(!pid) return null;
    var b=Number(B), r=Number(R), u=Number(U);
    if(!isFinite(b)||!isFinite(r)||!isFinite(u)||b<=0||r<=0||u<=0) return null;
    var P=PARTICLES[pid], q=P.q*E_CHARGE, m=P.m*PROTON_MASS, Uv=u*1000;
    var f=q*b/(2*Math.PI*m), T=1/f;
    var vmax=q*b*r/m;
    var ekMax=0.5*m*vmax*vmax;
    var ekMaxMeV=ekMax/MEV;
    var nCrossRaw=ekMax/(q*Uv);
    var nCross=Math.max(1,Math.floor(nCrossRaw+1e-9));
    var rFinal=Math.sqrt(2*m*nCross*q*Uv)/(q*b);
    var ekFinalMeV=nCross*q*Uv/MEV;
    return {
      particle:pid,particleLabel:P.label,particleShort:P.short,q:q,m:m,
      B:b,R:r,U:u,Uv:Uv,
      f:f,fMHz:f/1e6,T:T,Tns:T*1e9,omega:2*Math.PI*f,
      vmax:vmax,vmaxFrac:vmax/C_LIGHT,ekMax:ekMax,ekMaxMeV:ekMaxMeV,
      nCrossRaw:nCrossRaw,nCross:nCross,nTurns:nCross/2,turnsRaw:nCrossRaw/2,
      rFinal:rFinal,ekFinalMeV:ekFinalMeV
    };
  }
  function radiusAt(r,k){ k=clamp(k,0,r.nCross); return Math.sqrt(2*r.m*k*r.q*r.Uv)/(r.q*r.B); }
  function speedAt(r,k){ k=clamp(k,0,r.nCross); return Math.sqrt(2*k*r.q*r.Uv/r.m); }
  function energyAtMeV(r,k){ k=clamp(k,0,r.nCross); return k*r.q*r.Uv/MEV; }
  function buildPath(r,maxArcs){
    if(!r) return null;
    var cap=Math.max(12,Math.min(MAX_ARCS,Number(maxArcs)||MAX_ARCS));
    var M=Math.min(r.nCross,cap), arcs=[], y=0, yMin=0, yMax=0;
    for(var j=0;j<M;j++){
      var k=r.nCross<=cap?j+1:Math.max(1,Math.round((j+1)*r.nCross/M));
      var rk=radiusAt(r,k), side=j%2===0?1:-1;
      var cy=side>0?y+rk:y-rk, y1=side>0?y+2*rk:y-2*rk;
      arcs.push({k:k,r:rk,side:side,y0:y,y1:y1,cy:cy,start:side>0?-Math.PI/2:Math.PI/2,end:side>0?Math.PI/2:Math.PI*1.5});
      yMin=Math.min(yMin,y,y1); yMax=Math.max(yMax,y,y1); y=y1;
    }
    var ys=-(yMin+yMax)/2;
    for(var i2=0;i2<arcs.length;i2++){ arcs[i2].y0+=ys; arcs[i2].y1+=ys; arcs[i2].cy+=ys; }
    return {arcs:arcs,nArcs:M,sampled:M<r.nCross,yEnd:y+ys,yShift:ys,cap:cap};
  }
  function pointOnArc(arc,frac){
    var th=arc.start+(arc.end-arc.start)*clamp(frac,0,1);
    return {x:arc.r*Math.cos(th),y:arc.cy+arc.r*Math.sin(th)};
  }
  function progressAt(r,path,p){
    p=clamp(p,0,1);
    var pathInfo=path||buildPath(r);
    var q=p*pathInfo.nArcs, idx=Math.min(pathInfo.nArcs-1,Math.floor(q));
    var frac=(p>=1||q>=pathInfo.nArcs)?1:q-idx;
    if(p<=0){ idx=0; frac=0; }
    var arc=pathInfo.arcs[idx], pt=pointOnArc(arc,frac);
    var actualK=p*r.nCross;
    return {
      p:p,idx:idx,frac:frac,arc:arc,pt:pt,actualK:actualK,
      v:speedAt(r,actualK),rCur:radiusAt(r,actualK),ekMeV:energyAtMeV(r,actualK),
      nearCross:Math.abs(q-Math.round(q)),q:q
    };
  }
  function stateText(r,started){
    if(!r) return '—';
    if(started===false){
      return '尚未启动：调节磁感应强度 B、D 形盒半径 R、加速电压 U 与粒子种类，点击「开始回旋加速」——粒子在窄缝被电场加速，进入 D 形盒后在匀强磁场中做半圆偏转，每半周再回到窄缝被加速一次。';
    }
    return '回旋加速中：' + r.particleLabel + ' 的回旋频率 f=qB/(2πm)=' + fmt(r.fMHz,2) + ' MHz，交变电源频率必须与它相同；每穿过窄缝一次获得 qU=' + fmt(r.U,0) + ' keV 动能，半径 r=mv/(qB) 随速度增大，直到达到 D 形盒半径 R=' + fmt(r.R,2) + ' m；最大动能 Ekmax=' + fmt(r.ekMaxMeV,2) + ' MeV，由 R、B 决定，与 U 无关。';
  }
  function formulaText(r){
    if(!r) return 'f = qB/(2πm)；Ekmax = q²B²R²/(2m)';
    return 'f = qB/(2πm) = ' + fmt(r.fMHz,2) + ' MHz；T = 2πm/(qB) = ' + fmt(r.Tns,1) + ' ns；vmax = qBR/m = ' + sci(r.vmax,2) + ' m/s；Ekmax = q²B²R²/(2m) = ' + fmt(r.ekMaxMeV,2) + ' MeV';
  }
  function captionText(r){
    if(!r) return '—';
    return r.particleLabel + ' · B=' + fmt(r.B,2) + ' T · R=' + fmt(r.R,2) + ' m · U=' + fmt(r.U,0) + ' kV · f=' + fmt(r.fMHz,2) + ' MHz · Ekmax=' + fmt(r.ekMaxMeV,2) + ' MeV';
  }
  function conclusionText(r){
    if(!r) return '—';
    return '回旋加速器靠窄缝交变电场加速、靠 D 形盒内匀强磁场偏转：粒子每穿过窄缝一次获得 qU 动能，每半周穿过一次；回旋周期 T=2πm/(qB) 与速度、半径无关，所以交变电源频率需等于回旋频率 f=' + fmt(r.fMHz,2) + ' MHz。' + r.particleLabel + ' 在 B=' + fmt(r.B,2) + ' T、R=' + fmt(r.R,2) + ' m 时 vmax=' + sci(r.vmax,2) + ' m/s，Ekmax=' + fmt(r.ekMaxMeV,2) + ' MeV；增大 U 到 ' + fmt(r.U,0) + ' kV 不改变 Ekmax（最大动能与加速电压 U 无关），只减少加速次数（本工况约穿过窄缝 ' + Math.round(r.nCrossRaw) + ' 次、回旋约 ' + fmt(r.turnsRaw,1) + ' 圈）。';
  }
  function recordOf(r){
    if(!r) return null;
    var experiment='回旋加速器 · 洛伦兹力与现代科技（'+r.particleLabel+' · B='+fmt(r.B,2)+' T · R='+fmt(r.R,2)+' m）';
    var summary='粒子='+r.particleLabel+'；B='+fmt(r.B,2)+' T；R='+fmt(r.R,2)+' m；U='+fmt(r.U,0)+' kV；f='+fmt(r.fMHz,2)+' MHz；T='+fmt(r.Tns,1)+' ns；vmax='+sci(r.vmax,2)+' m/s；Ekmax='+fmt(r.ekMaxMeV,2)+' MeV；加速次数约 '+Math.round(r.nCrossRaw)+' 次';
    return {
      lab:'物理', experiment:experiment, summary:summary,
      bridge:{source:'phy-cyclo',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}
    };
  }
  function trialOf(r,n){
    return {n:n,particleLabel:r.particleLabel,B:r.B,R:r.R,U:r.U,fMHz:r.fMHz,Tns:r.Tns,vmax:r.vmax,ekMaxMeV:r.ekMaxMeV,nCross:r.nCross,nTurns:r.nTurns,verdict:'Ekmax 由 R、B 决定'};
  }
  function csvOf(trials){
    var lines=['次数,粒子,B/T,R/m,U/kV,f/MHz,T/ns,Ekmax/MeV,加速次数,回旋圈数,结论'];
    (trials||[]).forEach(function(t){
      lines.push([t.n,t.particleLabel,Number(t.B).toFixed(2),Number(t.R).toFixed(2),Number(t.U).toFixed(0),Number(t.fMHz).toFixed(2),Number(t.Tns).toFixed(1),Number(t.ekMaxMeV).toFixed(2),t.nCross,Number(t.nTurns).toFixed(1),t.verdict].join(','));
    });
    return lines;
  }

  var api={
    VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,PARTICLES:PARTICLES,E_CHARGE:E_CHARGE,PROTON_MASS:PROTON_MASS,MEV:MEV,C_LIGHT:C_LIGHT,MAX_ARCS:MAX_ARCS,
    clamp:clamp,calc:calc,radiusAt:radiusAt,speedAt:speedAt,energyAtMeV:energyAtMeV,buildPath:buildPath,pointOnArc:pointOnArc,progressAt:progressAt,
    stateText:stateText,formulaText:formulaText,captionText:captionText,conclusionText:conclusionText,recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,
    state:{particle:DEFAULT.particle,B:DEFAULT.B,R:DEFAULT.R,U:DEFAULT.U,playing:false,started:false,visible:false,phase:0,clock:0,result:null,trials:[],dragging:false,msg:''}
  };
  if(typeof module!=='undefined'&&module.exports){ module.exports=api; }
  if(typeof window==='undefined'||typeof document==='undefined') return;

  var state=api.state;
  var els=null, geom={w:0,h:0,layout:null}, raf=0, lastTs=0, noteTimer=0, bound=false, pathCache=null, clockTimer=0;
  function root(){ return document.getElementById('phy-cyclo'); }
  function isVisible(){
    var wrap=root(), view=document.getElementById('view-phy');
    return !!wrap && wrap.style.display!=='none' && !!view && view.classList.contains('on');
  }
  function cacheEls(){
    els={
      canvas:$('#cyCanvas'),run:$('#cyRun'),reset:$('#cyReset'),save:$('#cySave'),record:$('#cyRecord'),csv:$('#cyCsv'),full:$('#cyFullLink'),
      saveMsg:$('#cySaveMsg'),statePill:$('#cyState'),warn:$('#cyWarn'),formula:$('#cyFormula'),conclusion:$('#cyConclusion'),caption:$('#cyCaption'),
      count:$('#cyCount'),rows:$('#cyRows'),
      B:$('#cyB'),R:$('#cyR'),U:$('#cyU'),BVal:$('#cyBVal'),RVal:$('#cyRVal'),UVal:$('#cyUVal'),
      mParticle:$('#cyMParticle'),mF:$('#cyMF'),mT:$('#cyMT'),mVmax:$('#cyMVmax'),mEk:$('#cyMEk'),mN:$('#cyMN'),
      mParticle2:$('#cyMParticle2'),mK:$('#cyMK'),mEkNow:$('#cyMEkNow'),mR:$('#cyMR'),mV:$('#cyMV'),mSync:$('#cyMSync'),
      parts:$$('#phy-cyclo [data-cy-part]')
    };
  }
  function setRunLabel(txt){ if(els&&els.run) els.run.textContent=txt; }
  function stopRaf(){ if(raf){ cancelAnimationFrame(raf); raf=0; } lastTs=0; }
  function startClock(){
    if(clockTimer) return;
    clockTimer=setInterval(function(){ if(!state.playing&&isVisible()){ state.clock+=0.04; draw(); } },40);
  }
  function stopClock(){ if(clockTimer){ clearInterval(clockTimer); clockTimer=0; } }
  function stopRun(paused){
    state.playing=false; stopRaf();
    var done=state.started&&state.phase>=0.9999;
    if(paused) setRunLabel('▶ 继续回旋演示');
    else if(done) setRunLabel('▶ 重新演示');
    else setRunLabel('▶ 开始回旋加速');
  }
  function resultNow(){ return calc(state.particle,state.B,state.R,state.U); }
  function pathOf(r){
    var key=[r.particle,r.B,r.R,r.U].join('|');
    if(!pathCache||pathCache.key!==key){ var p=buildPath(r,MAX_ARCS); p.key=key; pathCache=p; }
    return pathCache;
  }
  function syncFromState(){
    if(!els) return;
    if(els.B) els.B.value=String(state.B);
    if(els.R) els.R.value=String(state.R);
    if(els.U) els.U.value=String(state.U);
    if(els.parts) els.parts.forEach(function(b){
      var on=b.getAttribute('data-cy-part')===state.particle;
      b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
    });
  }
  function updateUi(quick){
    if(!els) return;
    var r=calc(state.particle,state.B,state.R,state.U);
    if(!r) return;
    state.result=r; api.state.result=r;
    var path=pathOf(r), at=progressAt(r,path,state.phase);
    if(els.BVal) els.BVal.textContent=fmt(r.B,2)+' T';
    if(els.RVal) els.RVal.textContent=fmt(r.R,2)+' m';
    if(els.UVal) els.UVal.textContent=fmt(r.U,0)+' kV';
    if(els.mParticle) els.mParticle.textContent=r.particleLabel;
    if(els.mF) els.mF.textContent=fmt(r.fMHz,2)+' MHz';
    if(els.mT) els.mT.textContent=fmt(r.Tns,1)+' ns';
    if(els.mVmax) els.mVmax.textContent=sci(r.vmax,2)+' m/s';
    if(els.mEk) els.mEk.textContent=fmt(r.ekMaxMeV,2)+' MeV';
    if(els.mN) els.mN.textContent='约 '+Math.round(r.nCrossRaw)+' 次';
    if(els.mParticle2) els.mParticle2.textContent=r.particleLabel;
    if(els.mK) els.mK.textContent=Math.round(at.actualK)+' 次 / '+Math.round(r.nCrossRaw)+' 次';
    if(els.mEkNow) els.mEkNow.textContent=fmt(at.ekMeV,2)+' MeV';
    if(els.mR) els.mR.textContent=fmt(at.rCur,3)+' m';
    if(els.mV) els.mV.textContent=sci(at.v,2)+' m/s';
    if(els.mSync) els.mSync.textContent='f_电 = f_回旋 = '+fmt(r.fMHz,2)+' MHz';
    if(els.statePill) els.statePill.textContent=!state.started?'待启动':(state.phase>=0.9999?'已引出':'回旋中');
    if(els.caption) els.caption.textContent=captionText(r);
    if(els.formula) els.formula.textContent=formulaText(r);
    if(els.conclusion) els.conclusion.textContent=conclusionText(r);
    if(els.warn) els.warn.textContent=state.msg||stateText(r,state.started);
    draw();
    if(quick) return;
    if(noteTimer) clearTimeout(noteTimer);
    noteTimer=setTimeout(function(){
      if(window.LabPageNotes&&window.LabPageNotes.sync){ try{ window.LabPageNotes.sync(); }catch(e){  } }
    },220);
  }
  function renderTrials(){
    if(!els||!els.rows) return;
    if(els.count) els.count.textContent=state.trials.length+' 组';
    if(!state.trials.length){
      els.rows.innerHTML='<tr><td colspan="12" class="note">点击“开始回旋加速”观察粒子在 D 形盒中的螺旋轨迹，再点击“记录一组数据”，对比不同粒子、磁感应强度 B、D 形盒半径 R 与加速电压 U 下的回旋频率、最大速度、最大动能与加速次数。</td></tr>';
      return;
    }
    els.rows.innerHTML=state.trials.map(function(t){
      return '<tr><td>'+t.n+'</td><td>'+t.particleLabel+'</td><td>'+Number(t.B).toFixed(2)+'</td><td>'+Number(t.R).toFixed(2)+'</td><td>'+Number(t.U).toFixed(0)+'</td><td>'+Number(t.fMHz).toFixed(2)+'</td><td>'+Number(t.Tns).toFixed(1)+'</td><td>'+Number(t.ekMaxMeV).toFixed(2)+'</td><td>'+t.nCross+'</td><td>'+Number(t.nTurns).toFixed(1)+'</td><td>'+t.verdict+'</td></tr>';
    }).join('');
  }
  function addTrial(){
    var r=resultNow(); if(!r) return null;
    var tr=trialOf(r,state.trials.length+1);
    state.trials.push(tr); renderTrials();
    if(els&&els.saveMsg) els.saveMsg.textContent='已记入测量表第 '+tr.n+' 组：'+tr.particleLabel+' / B='+fmt(tr.B,2)+' T / R='+fmt(tr.R,2)+' m / U='+fmt(tr.U,0)+' kV → f='+fmt(tr.fMHz,2)+' MHz，Ekmax='+fmt(tr.ekMaxMeV,2)+' MeV，加速 '+tr.nCross+' 次。';
    return tr;
  }
  function exportCsv(){
    if(els&&!state.trials.length) addTrial();
    var lines=csvOf(state.trials);
    if(T.downloadCsv) T.downloadCsv('回旋加速器-测量数据.csv',lines);
    if(els&&els.saveMsg) els.saveMsg.textContent='已导出「回旋加速器-测量数据.csv」（'+state.trials.length+' 组）。';
    return lines;
  }
  function saveRecord(){
    if(!els) return null;
    var r=resultNow(); if(!r) return null;
    var rec=recordOf(r);
    try{ if(window.LabNotebook&&window.LabNotebook.add) window.LabNotebook.add({lab:'物理',experiment:rec.experiment,summary:rec.summary}); }catch(e){  }
    var bridgeOk=false;
    try{ if(window.LabDataBridge&&window.LabDataBridge.record3D){ window.LabDataBridge.record3D(rec.bridge); bridgeOk=true; } }catch(e){ bridgeOk=false; }
    if(els.saveMsg) els.saveMsg.textContent='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「回旋加速器」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
    return {record:rec,bridgeOk:bridgeOk};
  }
  function resetAll(){
    stopRun(false);
    state.particle=DEFAULT.particle; state.B=DEFAULT.B; state.R=DEFAULT.R; state.U=DEFAULT.U;
    state.phase=0; state.clock=0; state.started=false; state.dragging=false; state.msg='';
    syncFromState();
    if(els&&els.saveMsg) els.saveMsg.textContent='已复位到初始工况（质子 ¹H⁺、B=1.00 T、R=0.50 m、U=100 kV）。';
    updateUi();
  }
  function setParticle(pid){
    pid=normParticle(pid); if(!pid||state.particle===pid) return;
    state.particle=pid; state.phase=0; state.started=false; state.msg='';
    stopRun(false); syncFromState(); updateUi();
  }
  function onParamChange(){
    if(state.playing||state.started){ stopRun(false); state.phase=0; state.started=false; }
    state.msg='';
    syncFromState(); updateUi();
  }
  function startRun(){
    var r=resultNow(); if(!r) return;
    if(state.phase>=0.9999) state.phase=0;
    state.started=true; state.msg=''; state.playing=true; lastTs=0;
    setRunLabel('⏸ 暂停回旋演示');
    updateUi(true);
    if(!raf) raf=requestAnimationFrame(tick);
  }
  function toggleRun(){ if(state.playing) stopRun(true); else startRun(); }
  function tick(ts){
    if(!state.playing) return;
    var dt=lastTs?Math.min(0.05,(ts-lastTs)/1000):0.016; lastTs=ts;
    state.clock+=dt;
    var r=state.result||resultNow(); if(!r) return;
    var path=pathOf(r), dur=Math.max(0.8,path.nArcs*0.11);
    state.phase=clamp(state.phase+dt/dur,0,1);
    if(state.phase>=1){
      state.phase=1; state.msg='粒子已到达 D 形盒边缘：vmax='+sci(r.vmax,2)+' m/s，Ekmax='+fmt(r.ekMaxMeV,2)+' MeV；增大 B 或 R 可提高最大动能，增大 U 只减少加速次数。';
      stopRun(false); setRunLabel('▶ 重新演示'); updateUi(); return;
    }
    updateUi(true);
    raf=requestAnimationFrame(tick);
  }

  function rrect(ctx,x,y,w,h,r){
    r=Math.min(r,w/2,h/2);
    ctx.beginPath();
    ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
  }
  function panelBg(ctx,R){
    rrect(ctx,R.x0,R.y0,R.x1-R.x0,R.y1-R.y0,12);
    ctx.fillStyle='rgba(10,24,40,.84)'; ctx.fill();
    ctx.strokeStyle='rgba(120,160,200,.22)'; ctx.lineWidth=1; ctx.stroke();
  }
  function drawBg(ctx,W,H){
    var bg=ctx.createLinearGradient(0,0,0,H); bg.addColorStop(0,'#08111d'); bg.addColorStop(1,'#0c1a2b');
    ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(140,180,220,.06)'; ctx.lineWidth=1;
    for(var gx=30;gx<W;gx+=42){ ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,H); ctx.stroke(); }
    for(var gy=26;gy<H;gy+=42){ ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(W,gy); ctx.stroke(); }
  }
  function layoutFor(W,H){
    var narrow=W<640, pad=10;
    if(narrow){
      var sh=Math.round(H-122);
      return {narrow:true,stage:{x0:pad,y0:pad,x1:W-pad,y1:pad+sh},info:{x0:pad,y0:pad+sh+8,x1:W-pad,y1:H-pad},bar:null};
    }
    var sw=Math.min(Math.round(W*0.66),W-248);
    return {narrow:false,stage:{x0:pad,y0:pad,x1:pad+sw,y1:H-pad},info:{x0:pad+sw+10,y0:pad,x1:W-pad,y1:H-pad},bar:null};
  }
  function drawStage(ctx,S,r,path,at,narrow){
    panelBg(ctx,S);
    ctx.font='600 '+(narrow?9.5:10.5)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#d8e6f5';
    ctx.fillText('D 形盒 · 匀强磁场 B 垂直纸面向里（×）',S.x0+12,S.y0+18);
    if(!state.started && !narrow){
      ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='rgba(159,182,201,.82)';
      ctx.fillText('点击「开始回旋加速」观察螺旋轨迹',S.x1-12,S.y0+18);
    }else if(state.playing){
      ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='#fbbf24';
      ctx.fillText('回旋中 · 每半周穿过窄缝加速一次',S.x1-12,S.y0+18);
    }
    var sw=S.x1-S.x0, sh=S.y1-S.y0;
    var cx=(S.x0+S.x1)/2, cy=S.y0+sh*0.49;
    var radPx=Math.max(40,Math.min((sw-74)/2,(sh-64)/2,narrow?128:148));
    var gapPx=Math.max(6,radPx*0.035), pxPerM=radPx/r.R;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx+gapPx/2,cy,radPx,-Math.PI/2,Math.PI/2); ctx.closePath();
    ctx.fillStyle='rgba(56,189,248,.075)'; ctx.fill(); ctx.strokeStyle='rgba(56,189,248,.55)'; ctx.lineWidth=1.8; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx-gapPx/2,cy,radPx,Math.PI/2,Math.PI*1.5); ctx.closePath();
    ctx.fillStyle='rgba(167,139,250,.07)'; ctx.fill(); ctx.strokeStyle='rgba(167,139,250,.55)'; ctx.lineWidth=1.8; ctx.stroke();
    var step=Math.max(20,radPx/5.6), xs=Math.sin(2.6)/2.6;
    ctx.strokeStyle='rgba(34,211,238,.46)'; ctx.lineWidth=1;
    for(var gx=-radPx+14;gx<=radPx-12;gx+=step){
      for(var gy=-radPx+14;gy<=radPx-12;gy+=step){
        var side=gx<-gapPx? -1 : (gx>gapPx?1:0); if(!side) continue;
        var dcx=side* -gapPx/2; var dx=gx-dcx; if(dx*dx+gy*gy>(radPx-8)*(radPx-8)) continue;
        var mx=cx+gx, my=cy-gy, s=3.2;
        ctx.beginPath(); ctx.moveTo(mx-s,my-s); ctx.lineTo(mx+s,my+s); ctx.moveTo(mx+s,my-s); ctx.lineTo(mx-s,my+s); ctx.stroke();
      }
    }
    ctx.font='600 '+(narrow?8.5:9.5)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center';
    ctx.fillStyle='rgba(196,181,253,.85)'; ctx.fillText('D 形盒 1',cx-gapPx/2-radPx*0.55,cy-radPx*0.66);
    ctx.fillStyle='rgba(125,211,252,.9)'; ctx.fillText('D 形盒 2',cx+gapPx/2+radPx*0.55,cy-radPx*0.66);
    ctx.save(); ctx.setLineDash([4,4]); ctx.strokeStyle='rgba(255,255,255,.28)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+radPx,cy); ctx.stroke(); ctx.restore();
    ctx.font='8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='rgba(216,230,245,.78)';
    ctx.fillText('R = '+fmt(r.R,2)+' m',cx+radPx*0.62,cy+13);
    ctx.save(); ctx.strokeStyle='rgba(251,191,36,.55)'; ctx.lineWidth=1;
    ctx.setLineDash([3,4]); ctx.beginPath(); ctx.moveTo(cx,S.y0+26); ctx.lineTo(cx,S.y1-26); ctx.stroke(); ctx.restore();
    var dir=at.arc?at.arc.side:(path.arcs[0]?path.arcs[0].side:1);
    ctx.save(); ctx.strokeStyle='rgba(251,191,36,.9)'; ctx.lineWidth=1.6;
    for(var ai=0;ai<3;ai++){
      var ay=cy-radPx*0.62+ai*radPx*0.62, ax0=cx-dir*gapPx*2.6, ax1=cx+dir*gapPx*2.6;
      ctx.beginPath(); ctx.moveTo(ax0,ay); ctx.lineTo(ax1,ay); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ax1,ay); ctx.lineTo(ax1-dir*6,ay-4); ctx.lineTo(ax1-dir*6,ay+4); ctx.closePath(); ctx.fillStyle='rgba(251,191,36,.9)'; ctx.fill();
    }
    ctx.restore();
    ctx.font='8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#fbbf24';
    ctx.fillText('窄缝交变电场 E',cx+gapPx+8,S.y0+38);
    ctx.restore();
    var toX=function(x){ return cx+x*pxPerM; }, toY=function(y){ return cy-y*pxPerM; };
    ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round';
    for(var i=0;i<at.idx;i++){
      var A=path.arcs[i]; ctx.beginPath();
      for(var j=0;j<=8;j++){ var p0=pointOnArc(A,j/8); var px0=toX(p0.x), py0=toY(p0.y); if(j===0) ctx.moveTo(px0,py0); else ctx.lineTo(px0,py0); }
      ctx.strokeStyle='rgba(34,211,238,.78)'; ctx.lineWidth=1.45; ctx.stroke();
    }
    var cur=path.arcs[at.idx]; if(cur){
      ctx.beginPath();
      var steps=10;
      for(var k2=0;k2<=steps;k2++){
        var fk=(at.frac)*k2/steps, p1=pointOnArc(cur,fk), px1=toX(p1.x), py1=toY(p1.y);
        if(k2===0) ctx.moveTo(px1,py1); else ctx.lineTo(px1,py1);
      }
      ctx.strokeStyle='#fbbf24'; ctx.lineWidth=2.2; ctx.shadowColor='#fbbf24'; ctx.shadowBlur=6; ctx.stroke(); ctx.shadowBlur=0;
    }
    ctx.restore();
    var mx2=toX(at.pt.x), my2=toY(at.pt.y);
    if(state.started&&state.playing&&at.actualK>0.2&&at.nearCross<0.09){
      var fl=1-at.nearCross/0.09, fr=6+14*fl;
      var g=ctx.createRadialGradient(mx2,my2,1,mx2,my2,fr); g.addColorStop(0,'rgba(255,240,170,'+(0.85*fl+0.15).toFixed(2)+')'); g.addColorStop(1,'rgba(251,191,36,0)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(mx2,my2,fr,0,Math.PI*2); ctx.fill();
    }
    ctx.save(); ctx.shadowColor='#fbbf24'; ctx.shadowBlur=12;
    ctx.beginPath(); ctx.arc(mx2,my2,5.2,0,Math.PI*2); ctx.fillStyle='#fbbf24'; ctx.fill();
    ctx.beginPath(); ctx.arc(mx2,my2,2.4,0,Math.PI*2); ctx.fillStyle='#fffbe8'; ctx.fill(); ctx.restore();
    ctx.font='8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='rgba(216,230,245,.86)';
    ctx.fillText('粒子 · '+r.particleShort+' · '+sci(at.v,2)+' m/s',cx,cy+radPx+15);
    var bx0=S.x0+14, bx1=S.x1-14, by=S.y1-12;
    ctx.strokeStyle='rgba(139,155,176,.35)'; ctx.lineWidth=4; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(bx0,by); ctx.lineTo(bx1,by); ctx.stroke();
    ctx.strokeStyle='#fbbf24'; ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(bx0,by); ctx.lineTo(bx0+(bx1-bx0)*state.phase,by); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx0+(bx1-bx0)*state.phase,by,6,0,Math.PI*2); ctx.fillStyle='#fff3c4'; ctx.fill(); ctx.strokeStyle='#fbbf24'; ctx.lineWidth=2; ctx.stroke();
    ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#8b9bb0';
    ctx.fillText('拖动进度条查看轨迹 · 每半周穿过窄缝加速一次',bx0,by-11);
    ctx.textAlign='right'; ctx.fillStyle='rgba(159,182,201,.8)';
    ctx.fillText(path.sampled?'轨迹抽稀显示':'已穿过窄缝 '+Math.round(at.actualK)+' / '+r.nCross+' 次',bx1,by-11);
    return {cx:cx,cy:cy,radPx:radPx,pxPerM:pxPerM,bar:{x0:bx0,x1:bx1,y:by}};
  }
  function drawSyncBox(ctx,x,y,w,h,r,at){
    rrect(ctx,x,y,w,h,8); ctx.fillStyle='rgba(8,20,34,.8)'; ctx.fill(); ctx.strokeStyle='rgba(139,155,176,.24)'; ctx.lineWidth=1; ctx.stroke();
    var t=state.clock;
    var rows=[['#fbbf24','u(t) 交变电压',0],['#22d3ee','粒子回旋',1]];
    var amp=Math.min(8,(h-28)/3);
    for(var li=0;li<2;li++){
      var midY=li===0?y+20:y+h-18, col=rows[li][0];
      ctx.font='7.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle=col;
      ctx.fillText(rows[li][1],x+6,midY+3);
      ctx.beginPath();
      for(var i=0;i<=60;i++){
        var u=i/60, wx=x+74+(w-82)*u;
        var ph=(u*2+t*0.25)%1;
        var val=Math.sin(2*Math.PI*ph);
        var wy=midY+amp*val;
        if(i===0) ctx.moveTo(wx,wy); else ctx.lineTo(wx,wy);
      }
      ctx.strokeStyle=col; ctx.lineWidth=1.35; ctx.stroke();
    }
  }
  function drawInfo(ctx,I,r,path,at,narrow){
    panelBg(ctx,I);
    var x=I.x0+12, w=I.x1-I.x0-24, y=I.y0+12;
    if(narrow){
      ctx.font='600 9.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#d8e6f5';
      ctx.fillText('回旋同步 · f_电 = f_回旋 = '+fmt(r.fMHz,2)+' MHz',x,y+9);
      ctx.textAlign='right'; ctx.fillStyle='#34d399';
      ctx.fillText('✔ 同步锁定',x+w,y+9);
      var barY=y+24;
      ctx.fillStyle='rgba(139,155,176,.35)'; rrect(ctx,x,barY,w,8,4); ctx.fill();
      ctx.fillStyle='#fbbf24'; rrect(ctx,x,barY,Math.max(3,w*state.phase),8,4); ctx.fill();
      ctx.font='8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#d8e6f5';
      ctx.fillText('Ek '+fmt(at.ekMeV,2)+' / '+fmt(r.ekMaxMeV,2)+' MeV · 加速 '+Math.round(at.actualK)+' / '+Math.round(r.nCrossRaw)+' 次',x,y+48);
      ctx.fillStyle='#8b9bb0';
      ctx.fillText('T='+fmt(r.Tns,1)+' ns · vmax='+sci(r.vmax,2)+' m/s · '+r.particleLabel,x,y+64);
      ctx.fillStyle='#fbbf24';
      ctx.fillText('Ekmax 由 R、B 决定，与 U 无关',x,y+80);
      return;
    }
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#8b9bb0';
    ctx.fillText('同步条件',x,y+8);
    ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#d8e6f5';
    ctx.fillText('f_电 = f_回旋 = qB/(2πm)',x,y+26);
    ctx.font='700 20px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#22d3ee';
    ctx.fillText(fmt(r.fMHz,2)+' MHz',x,y+52);
    var badge='✔ 同步锁定';
    ctx.font='600 9px "Segoe UI","Microsoft YaHei",sans-serif';
    var bw=ctx.measureText(badge).width+14;
    rrect(ctx,x+w-bw,y+35,bw,19,9); ctx.fillStyle='rgba(52,211,153,.16)'; ctx.fill(); ctx.strokeStyle='rgba(52,211,153,.6)'; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle='#34d399'; ctx.textAlign='center'; ctx.fillText(badge,x+w-bw/2,y+48);
    ctx.textAlign='left'; ctx.font='8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8b9bb0';
    ctx.fillText('T = '+fmt(r.Tns,1)+' ns · 与速度、半径无关',x,y+70);
    drawSyncBox(ctx,x,y+82,w,66,r,at);
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8b9bb0';
    ctx.fillText('动能进度',x,y+176);
    ctx.font='700 13px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='#fbbf24';
    ctx.fillText(fmt(at.ekMeV,2)+' / '+fmt(r.ekMaxMeV,2)+' MeV',x+w,y+176); ctx.textAlign='left';
    ctx.fillStyle='rgba(139,155,176,.35)'; rrect(ctx,x,y+185,w,9,4.5); ctx.fill();
    ctx.fillStyle='#fbbf24'; rrect(ctx,x,y+185,Math.max(3,w*state.phase),9,4.5); ctx.fill();
    ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8b9bb0';
    ctx.fillText('Ekmax = q²B²R²/(2m) = '+fmt(r.ekMaxMeV,2)+' MeV',x,y+210);
    var lines=[
      ['最大速度 vmax',sci(r.vmax,2)+' m/s'],
      ['加速次数 N',Math.round(at.actualK)+' / 约 '+Math.round(r.nCrossRaw)+' 次'],
      ['回旋圈数',fmt(at.actualK/2,1)+' / 约 '+fmt(r.turnsRaw,1)+' 圈'],
      ['当前半径 r',fmt(at.rCur,3)+' / '+fmt(r.R,2)+' m'],
      ['当前动能',fmt(at.ekMeV,2)+' MeV']
    ];
    var ly=y+232;
    for(var i=0;i<lines.length;i++){
      ctx.font='8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#8b9bb0';
      ctx.fillText(lines[i][0],x,ly+i*18);
      ctx.textAlign='right'; ctx.fillStyle='#d8e6f5'; ctx.font='600 9px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.fillText(lines[i][1],x+w,ly+i*18);
    }
    ctx.textAlign='left'; ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#fbbf24';
    ctx.fillText('U 只影响加速次数，不改变 Ekmax',x,I.y1-12);
  }
  function draw(){
    if(!els||!els.canvas) return;
    var c=els.canvas, W=c.clientWidth||766, H=c.clientHeight||(W<640?560:390);
    var dpr=Math.min(2,window.devicePixelRatio||1);
    var pw=Math.max(1,Math.round(W*dpr)), ph=Math.max(1,Math.round(H*dpr));
    if(c.width!==pw||c.height!==ph){ c.width=pw; c.height=ph; }
    var ctx=c.getContext('2d'); if(!ctx) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    geom.w=W; geom.h=H;
    var L=layoutFor(W,H); geom.layout=L;
    var r=state.result||resultNow(); if(!r) return;
    var path=pathOf(r), at=progressAt(r,path,state.phase);
    drawBg(ctx,W,H);
    var st=drawStage(ctx,L.stage,r,path,at,L.narrow);
    L.bar=st.bar;
    drawInfo(ctx,L.info,r,path,at,L.narrow);
  }
  function progressFromPx(px){
    var L=geom.layout;
    if(!L||!L.bar) return state.phase;
    return clamp((px-L.bar.x0)/Math.max(1,L.bar.x1-L.bar.x0),0,1);
  }
  function bind(){
    if(bound) return; bound=true;
    cacheEls();
    if(!els.canvas) return;
    if(els.B) els.B.addEventListener('input',function(){ state.B=clamp(parseFloat(els.B.value)||DEFAULT.B,RANGE.BMin,RANGE.BMax); onParamChange(); });
    if(els.R) els.R.addEventListener('input',function(){ state.R=clamp(parseFloat(els.R.value)||DEFAULT.R,RANGE.RMin,RANGE.RMax); onParamChange(); });
    if(els.U) els.U.addEventListener('input',function(){ state.U=clamp(parseFloat(els.U.value)||DEFAULT.U,RANGE.UMin,RANGE.UMax); onParamChange(); });
    if(els.parts) els.parts.forEach(function(b){ b.addEventListener('click',function(){ setParticle(b.getAttribute('data-cy-part')); }); });
    if(els.run) els.run.addEventListener('click',toggleRun);
    if(els.reset) els.reset.addEventListener('click',resetAll);
    if(els.save) els.save.addEventListener('click',saveRecord);
    if(els.record) els.record.addEventListener('click',addTrial);
    if(els.csv) els.csv.addEventListener('click',exportCsv);
    var drag=null;
    function localPos(ev){
      var rect=els.canvas.getBoundingClientRect();
      return {x:(ev.clientX-rect.left)*(geom.w/rect.width||1),y:(ev.clientY-rect.top)*(geom.h/rect.height||1)};
    }
    function hitBar(p){
      var L=geom.layout; if(!L||!L.bar) return false;
      return p.x>=L.bar.x0-14&&p.x<=L.bar.x1+14&&p.y>=L.bar.y-18&&p.y<=L.bar.y+18;
    }
    function onDown(ev){
      var p=localPos(ev); if(!hitBar(p)) return;
      state.dragging=true; state.msg='';
      if(state.playing) stopRun(true);
      state.started=true;
      state.phase=progressFromPx(p.x); drag={id:ev.pointerId};
      updateUi(true);
      try{ els.canvas.setPointerCapture(ev.pointerId); }catch(e){  }
      ev.preventDefault();
    }
    function onMove(ev){
      if(!state.dragging) return;
      var p=localPos(ev); state.phase=progressFromPx(p.x); updateUi(true); ev.preventDefault();
    }
    function onUp(ev){
      if(!state.dragging) return;
      state.dragging=false; drag=null;
      if(state.phase>=0.9999){ state.msg='已拖动到 D 形盒边缘：Ekmax='+fmt(state.result.ekMaxMeV,2)+' MeV。'; }
      updateUi();
      try{ if(els.canvas.hasPointerCapture&&els.canvas.hasPointerCapture(ev.pointerId)) els.canvas.releasePointerCapture(ev.pointerId); }catch(e){  }
    }
    els.canvas.addEventListener('pointerdown',onDown);
    els.canvas.addEventListener('pointermove',onMove);
    els.canvas.addEventListener('pointerup',onUp);
    els.canvas.addEventListener('pointercancel',onUp);
    window.addEventListener('resize',function(){ if(isVisible()) draw(); });
    if(window.ResizeObserver){ try{ new ResizeObserver(function(){ if(isVisible()) draw(); }).observe(els.canvas); }catch(e){  } }
    syncFromState(); renderTrials(); updateUi(true);
  }

  api.onShow=function(){ state.visible=true; api.state.visible=true; startClock(); updateUi(); };
  api.onHide=function(){ state.visible=false; api.state.visible=false; stopClock(); if(state.playing) stopRun(true); state.dragging=false; updateUi(); };
  api.draw=draw; api.startRun=startRun; api.stopRun=stopRun; api.toggleRun=toggleRun; api.resetAll=resetAll; api.setParticle=setParticle;
  api.addTrial=addTrial; api.exportCsv=exportCsv; api.saveRecord=saveRecord; api.isVisible=isVisible; api.progressFromPx=progressFromPx;
  window.PhyCyclo=api;
  bind();
})();
