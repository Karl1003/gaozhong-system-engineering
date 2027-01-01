(function(){
  'use strict';
  var T=(typeof window!=='undefined'&&window.LabTools)||{};
  var $=T.$||function(s,r){return (r||document).querySelector(s)};
  var $$=T.$$||function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var VERSION='1.0.0';
  var E_CHARGE=1.6e-19, U_MASS=1.67e-27, C_LIGHT=3e8;
  var IONS={
    h:{id:'h',label:'质子 ¹H⁺',short:'H⁺',name:'质子',m:1,q:1,color:'#22d3ee'},
    d:{id:'d',label:'氘核 ²H⁺',short:'D⁺',name:'氘核',m:2,q:1,color:'#fbbf24'},
    t:{id:'t',label:'氚核 ³H⁺',short:'T⁺',name:'氚核',m:3,q:1,color:'#a78bfa'},
    alpha:{id:'alpha',label:'α 粒子 ⁴He²⁺',short:'α²⁺',name:'α 粒子',m:4,q:2,color:'#f472b6'}
  };
  var ORDER=['h','d','t','alpha'];
  var DEFAULT={ion:'h',U:2000,B:0.50};
  var RANGE={UMin:500,UMax:2500,UStep:100,BMin:0.2,BMax:1.0,BStep:0.05};
  var SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};

  function clamp(v,a,b){ v=Number(v); if(!isFinite(v)) return a; return Math.max(a,Math.min(b,v)); }
  function fmt(v,d){ v=Number(v)||0; if(Math.abs(v)<Math.pow(10,-d-1)) v=0; return v.toFixed(d); }
  function sci(v,d){
    v=Number(v)||0; if(v===0) return '0';
    var e=Math.floor(Math.log10(Math.abs(v))), m=v/Math.pow(10,e);
    var es=String(e).split('').map(function(ch){ return SUP[ch]||ch; }).join('');
    return m.toFixed(d)+'×10'+es;
  }
  function normIon(id){ id=String(id||'').toLowerCase(); return IONS[id]?id:''; }
  function ionOf(id){ return IONS[id]||null; }

  function calc(ionId,U,B){
    var pid=normIon(ionId); if(!pid) return null;
    var u=Number(U), b=Number(B);
    if(!isFinite(u)||!isFinite(b)||u<=0||b<=0) return null;
    var P=IONS[pid], q=P.q*E_CHARGE, m=P.m*U_MASS, Uv=u;
    var v=Math.sqrt(2*q*Uv/m);
    var r=Math.sqrt(2*m*Uv/q)/b;
    var x=2*r;
    var T=2*Math.PI*m/(q*b);
    var f=1/T, tHalf=T/2;
    var energyJ=q*Uv;
    return {
      ion:pid,label:P.label,short:P.short,name:P.name,color:P.color,massNumber:P.m,chargeNumber:P.q,q:q,m:m,U:u,B:b,Uv:Uv,Bv:b,
      v:v,r:r,x:x,rCm:r*100,xCm:x*100,
      T:T,Tns:T*1e9,f:f,fMHz:f/1e6,tHalf:tHalf,tHalfNs:tHalf*1e9,omega:2*Math.PI*f,
      EkJ:energyJ,EkEv:P.q*u,EkKeV:P.q*u/1000,
      mqU:P.m/P.q,massOverCharge:m/q,xRatio:Math.sqrt(P.m/P.q),
      overlapD:pid==='alpha'
    };
  }
  function compare(B,U){
    return ORDER.map(function(id){ return calc(id,U,B); }).filter(function(r){ return !!r; });
  }
  function spanOf(B,U){
    var max=0.025;
    ORDER.forEach(function(id){ var r=calc(id,U,B); if(r&&r.x>max) max=r.x; });
    return max*1.08;
  }
  function pointOnArc(r,p){
    if(!r) return null;
    p=clamp(p,0,1);
    return {x:r.r*Math.sin(Math.PI*p),y:r.r*(1-Math.cos(Math.PI*p))};
  }
  function verdictOf(r){
    if(!r) return '—';
    if(r.ion==='alpha') return 'm/q 同氘核·轨迹重合';
    return 'r/r(¹H⁺)='+fmt(r.xRatio,3);
  }
  function stateText(r,started){
    if(!r) return '—';
    if(started===false){
      return '尚未启动：离子从离子源经电压 U 加速后垂直进入匀强磁场 B，洛伦兹力提供向心力做半圆偏转，打在探测板上；调节 U、B 或切换离子后点击「开始偏转演示」，也可直接拖动粒子查看半圆轨迹。';
    }
    return '偏转中：'+r.label+' 经 U='+fmt(r.U,0)+' V 加速，v=√(2qU/m)='+sci(r.v,2)+' m/s；进入 B='+fmt(r.B,2)+' T（⊙ 向外）的匀强磁场后做半径 r=mv/(qB)='+fmt(r.rCm,2)+' cm 的半圆运动，半圆时间 t=T/2='+fmt(r.tHalfNs,1)+' ns，落在探测板 x=2r='+fmt(r.xCm,2)+' cm 处。'+(r.ion==='alpha'?' α 与氘核 m/q 相同，轨迹重合。':'');
  }
  function formulaText(r){
    if(!r) return 'v = √(2qU/m)；r = √(2mU/q)/B；T = 2πm/(qB)';
    return 'v = √(2qU/m) = '+sci(r.v,2)+' m/s；r = mv/(qB) = √(2mU/q)/B = '+fmt(r.rCm,2)+' cm；x = 2r = '+fmt(r.xCm,2)+' cm；T = 2πm/(qB) = '+fmt(r.Tns,1)+' ns；m/q = B²x²/(8U) = '+fmt(r.mqU,2)+' u/e';
  }
  function captionText(r){
    if(!r) return '—';
    return r.label+' · U='+fmt(r.U,0)+' V · B='+fmt(r.B,2)+' T · v='+sci(r.v,2)+' m/s · r='+fmt(r.rCm,2)+' cm · x=2r='+fmt(r.xCm,2)+' cm';
  }
  function conclusionText(r){
    if(!r) return '—';
    return '质谱仪先用电场加速、再用匀强磁场偏转：qU=½mv² 得 v=√(2qU/m)，qvB=mv²/r 得 r=√(2mU/q)/B；'+r.label+' 在 U='+fmt(r.U,0)+' V、B='+fmt(r.B,2)+' T 时 r='+fmt(r.rCm,2)+' cm、x=2r='+fmt(r.xCm,2)+' cm、半圆时间 t=T/2='+fmt(r.tHalfNs,1)+' ns。U、B 相同时 r∝√(m/q)，¹H⁺:²H⁺:³H⁺ 半径比 1:√2:√3；α 粒子与氘核 m/q 相同，轨迹与探测位置重合。';
  }
  function recordOf(r){
    if(!r) return null;
    var experiment='质谱仪 · 带电粒子在匀强磁场中的运动（'+r.label+' · U='+fmt(r.U,0)+' V · B='+fmt(r.B,2)+' T）';
    var summary='离子='+r.label+'；U='+fmt(r.U,0)+' V；B='+fmt(r.B,2)+' T；v='+sci(r.v,2)+' m/s；r='+fmt(r.rCm,2)+' cm；x=2r='+fmt(r.xCm,2)+' cm；T='+fmt(r.Tns,1)+' ns；t半圆='+fmt(r.tHalfNs,1)+' ns；m/q='+fmt(r.mqU,2)+' u/e';
    return {
      lab:'物理',experiment:experiment,summary:summary,
      bridge:{source:'phy-mass',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}
    };
  }
  function trialOf(r,n){
    if(!r) return null;
    return {n:n,ionLabel:r.label,mqU:r.mqU,U:r.U,B:r.B,v:r.v,rCm:r.rCm,xCm:r.xCm,Tns:r.Tns,tHalfNs:r.tHalfNs,verdict:verdictOf(r)};
  }
  function csvOf(trials){
    var lines=['次数,离子,m/q(u/e),U/V,B/T,v/(m/s),r/cm,x/cm,t半圆/ns,结论'];
    (trials||[]).forEach(function(t){
      lines.push([t.n,t.ionLabel,Number(t.mqU).toFixed(2),Number(t.U).toFixed(0),Number(t.B).toFixed(2),sci(t.v,2),Number(t.rCm).toFixed(2),Number(t.xCm).toFixed(2),Number(t.tHalfNs).toFixed(1),t.verdict].join(','));
    });
    return lines;
  }
  function layoutFor(W,H,spanM){
    var Wv=Number(W)||760, Hv=Number(H)||390, narrow=Wv<640, pad=10, stage, info;
    if(narrow){
      var sh=Math.round(Hv-118);
      stage={x0:pad,y0:pad,x1:Wv-pad,y1:pad+sh};
      info={x0:pad,y0:pad+sh+8,x1:Wv-pad,y1:Hv-pad};
    }else{
      var sw=Math.min(Math.round(Wv*0.66),Wv-248);
      stage={x0:pad,y0:pad,x1:pad+sw,y1:Hv-pad};
      info={x0:pad+sw+10,y0:pad,x1:Wv-pad,y1:Hv-pad};
    }
    var x0=stage.x0+(narrow?64:90);
    var yEntry=stage.y0+(narrow?72:78);
    var bar={x0:stage.x0+14,x1:stage.x1-14,y:stage.y1-12};
    var chamber={x0:x0,y0:yEntry-12,x1:stage.x1-10,y1:stage.y1-30};
    var avail=Math.max(40,chamber.y1-yEntry);
    var span=Math.max(0.025,Number(spanM)||0.05);
    var pxPerM=avail/span;
    return {w:Wv,h:Hv,narrow:narrow,stage:stage,info:info,bar:bar,chamber:chamber,x0:x0,yEntry:yEntry,pxPerM:pxPerM,spanM:span};
  }

  var api={
    VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,IONS:IONS,ORDER:ORDER,E_CHARGE:E_CHARGE,U_MASS:U_MASS,C_LIGHT:C_LIGHT,
    clamp:clamp,calc:calc,compare:compare,spanOf:spanOf,pointOnArc:pointOnArc,layoutFor:layoutFor,verdictOf:verdictOf,
    stateText:stateText,formulaText:formulaText,captionText:captionText,conclusionText:conclusionText,recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,
    state:{ion:DEFAULT.ion,U:DEFAULT.U,B:DEFAULT.B,phase:0,clock:0,scanClock:0,playing:false,scanning:false,started:false,visible:false,dragging:false,row:'force',msg:'',trials:[],result:null,list:[]}
  };
  if(typeof module!=='undefined'&&module.exports){ module.exports=api; }
  if(typeof window==='undefined'||typeof document==='undefined') return;

  var state=api.state;
  var els=null, geom={w:0,h:0,layout:null}, raf=0, lastTs=0, noteTimer=0, clockTimer=0, bound=false;
  function root(){ return document.getElementById('phy-mass'); }
  function isVisible(){
    var wrap=root(), view=document.getElementById('view-phy');
    return !!wrap && wrap.style.display!=='none' && !!view && view.classList.contains('on');
  }
  function cacheEls(){
    els={
      canvas:$('#msCanvas'),run:$('#msRun'),scan:$('#msScan'),reset:$('#msReset'),save:$('#msSave'),record:$('#msRecord'),csv:$('#msCsv'),full:$('#msFullLink'),
      saveMsg:$('#msSaveMsg'),statePill:$('#msState'),warn:$('#msWarn'),formula:$('#msFormula'),conclusion:$('#msConclusion'),caption:$('#msCaption'),
      count:$('#msCount'),rows:$('#msRows'),
      U:$('#msU'),B:$('#msB'),UVal:$('#msUVal'),BVal:$('#msBVal'),
      mIon:$('#msMIon'),mV:$('#msMV'),mR:$('#msMR'),mX:$('#msMX'),mT:$('#msMT'),mP:$('#msMP'),mEk:$('#msMEk'),mMQ:$('#msMMQ'),mField:$('#msMField'),mRatio:$('#msMRatio'),
      ionBtns:$$('#phy-mass [data-ms-ion]')
    };
  }
  function setRunLabel(txt){ if(els&&els.run) els.run.textContent=txt; }
  function stopRaf(){ if(raf){ cancelAnimationFrame(raf); raf=0; } lastTs=0; }
  function startClock(){
    if(clockTimer) return;
    clockTimer=setInterval(function(){ if(!state.playing&&!state.scanning&&isVisible()){ state.clock+=0.04; draw(); } },40);
  }
  function stopClock(){ if(clockTimer){ clearInterval(clockTimer); clockTimer=0; } }
  function stopRun(paused){
    state.playing=false; stopRaf();
    var done=state.started&&state.phase>=0.9999;
    if(paused) setRunLabel('▶ 继续偏转演示');
    else if(done) setRunLabel('▶ 重新演示');
    else setRunLabel('▶ 开始偏转演示');
  }
  function stopScan(){
    if(!state.scanning) return;
    state.scanning=false;
    if(els&&els.scan) els.scan.textContent='▶ 扫描 B';
    stopRaf();
  }
  function resultNow(){ return calc(state.ion,state.U,state.B); }
  function syncFromState(){
    if(!els) return;
    if(els.U) els.U.value=String(state.U);
    if(els.B) els.B.value=String(state.B);
    if(els.ionBtns) els.ionBtns.forEach(function(b){
      var on=b.getAttribute('data-ms-ion')===state.ion;
      b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
    });
  }
  function stateLabel(){
    if(state.scanning) return '扫描 B 中';
    if(!state.started) return '待演示';
    if(state.playing) return '偏转中';
    if(state.phase>=0.9999) return '已到达探测板';
    return '轨迹就绪';
  }
  function renderQuick(){
    $$('#phy-mass [data-ms-row]').forEach(function(tr){ tr.classList.toggle('on',tr.getAttribute('data-ms-row')===state.row); });
  }
  function updateUi(quick){
    if(!els) return;
    syncFromState();
    var r=resultNow(); if(!r) return;
    state.result=r; api.state.result=r;
    var list=compare(state.B,state.U); state.list=list; api.state.list=list;
    if(els.UVal) els.UVal.textContent=fmt(r.U,0)+' V';
    if(els.BVal) els.BVal.textContent=fmt(r.B,2)+' T';
    if(els.mIon) els.mIon.textContent=r.label;
    if(els.mV) els.mV.textContent=sci(r.v,2)+' m/s';
    if(els.mR) els.mR.textContent=fmt(r.rCm,2)+' cm';
    if(els.mX) els.mX.textContent=fmt(r.xCm,2)+' cm';
    if(els.mT) els.mT.textContent=fmt(r.tHalfNs,1)+' ns';
    if(els.mP) els.mP.textContent=fmt(r.Tns,1)+' ns';
    if(els.mEk) els.mEk.textContent=fmt(r.EkKeV,2)+' keV';
    if(els.mMQ) els.mMQ.textContent=fmt(r.mqU,2)+' u/e';
    if(els.mField) els.mField.textContent='⊙ 向外';
    if(els.mRatio) els.mRatio.textContent=fmt(r.xRatio,3);
    if(els.statePill) els.statePill.textContent=stateLabel();
    if(els.caption) els.caption.textContent=captionText(r);
    if(els.formula) els.formula.textContent=formulaText(r);
    if(els.conclusion) els.conclusion.textContent=conclusionText(r);
    if(els.warn) els.warn.textContent=state.msg||stateText(r,state.started);
    renderQuick();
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
      els.rows.innerHTML='<tr><td colspan="10" class="note">点击“开始偏转演示”或拖动粒子查看半圆轨迹，再点击“记录一组数据”，对比不同离子、加速电压 U 与磁感应强度 B 下的半径、探测位置与半圆时间。</td></tr>';
      return;
    }
    els.rows.innerHTML=state.trials.map(function(t){
      return '<tr><td>'+t.n+'</td><td>'+t.ionLabel+'</td><td>'+Number(t.mqU).toFixed(2)+'</td><td>'+Number(t.U).toFixed(0)+'</td><td>'+Number(t.B).toFixed(2)+'</td><td>'+sci(t.v,2)+'</td><td>'+Number(t.rCm).toFixed(2)+'</td><td>'+Number(t.xCm).toFixed(2)+'</td><td>'+Number(t.tHalfNs).toFixed(1)+'</td><td>'+t.verdict+'</td></tr>';
    }).join('');
  }
  function addTrial(){
    var r=resultNow(); if(!r) return null;
    var tr=trialOf(r,state.trials.length+1);
    state.trials.push(tr); renderTrials();
    if(els&&els.saveMsg) els.saveMsg.textContent='已记入测量表第 '+tr.n+' 组：'+tr.ionLabel+' / U='+fmt(tr.U,0)+' V / B='+fmt(tr.B,2)+' T → r='+fmt(tr.rCm,2)+' cm，x=2r='+fmt(tr.xCm,2)+' cm，t半圆='+fmt(tr.tHalfNs,1)+' ns。';
    return tr;
  }
  function exportCsv(){
    if(els&&!state.trials.length) addTrial();
    var lines=csvOf(state.trials);
    if(T.downloadCsv) T.downloadCsv('质谱仪-测量数据.csv',lines);
    if(els&&els.saveMsg) els.saveMsg.textContent='已导出「质谱仪-测量数据.csv」（'+state.trials.length+' 组）。';
    return lines;
  }
  function saveRecord(){
    if(!els) return null;
    var r=resultNow(); if(!r) return null;
    var rec=recordOf(r);
    try{ if(window.LabNotebook&&window.LabNotebook.add) window.LabNotebook.add({lab:'物理',experiment:rec.experiment,summary:rec.summary}); }catch(e){  }
    var bridgeOk=false;
    try{ if(window.LabDataBridge&&window.LabDataBridge.record3D){ window.LabDataBridge.record3D(rec.bridge); bridgeOk=true; } }catch(e){ bridgeOk=false; }
    if(els.saveMsg) els.saveMsg.textContent='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「质谱仪」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
    return {record:rec,bridgeOk:bridgeOk};
  }
  function resetAll(){
    stopScan(); stopRun(false);
    state.ion=DEFAULT.ion; state.U=DEFAULT.U; state.B=DEFAULT.B;
    state.phase=0; state.clock=0; state.scanClock=0; state.started=false; state.dragging=false; state.row='force'; state.msg='';
    syncFromState();
    if(els&&els.saveMsg) els.saveMsg.textContent='已复位到初始工况（质子 ¹H⁺、U=2000 V、B=0.50 T）。';
    updateUi();
  }
  function setIon(pid){
    pid=normIon(pid); if(!pid) return;
    stopScan(); if(state.playing) stopRun(false);
    state.ion=pid; state.phase=0; state.started=true; state.msg=''; state.row='iso';
    if(els&&els.saveMsg) els.saveMsg.textContent='';
    syncFromState(); updateUi();
  }
  function onParamChange(kind){
    stopScan(); if(state.playing) stopRun(false);
    state.phase=0; state.started=true; state.msg=''; state.row=kind==='U'?'accel':'detect';
    if(els&&els.saveMsg) els.saveMsg.textContent='';
    syncFromState(); updateUi();
  }
  function ensureRaf(){ if(!raf){ lastTs=0; raf=requestAnimationFrame(tick); } }
  function startRun(){
    var r=resultNow(); if(!r) return;
    stopScan();
    if(state.phase>=0.9999) state.phase=0;
    state.started=true; state.playing=true; state.msg=''; state.row='force';
    if(els&&els.saveMsg) els.saveMsg.textContent='';
    setRunLabel('⏸ 暂停偏转演示');
    updateUi(true);
    ensureRaf();
  }
  function toggleRun(){ if(state.playing) stopRun(true); else startRun(); }
  function toggleScan(){
    if(state.scanning){ stopScan(); updateUi(); return; }
    if(state.playing) stopRun(false);
    state.scanning=true; state.playing=false; state.started=true; state.phase=0; state.msg=''; state.row='detect';
    if(els&&els.saveMsg) els.saveMsg.textContent='';
    var norm=clamp((state.B-RANGE.BMin)/(RANGE.BMax-RANGE.BMin),0,1);
    state.scanClock=Math.acos(clamp(1-2*norm,-1,1))/1.25;
    if(els&&els.scan) els.scan.textContent='⏹ 停止扫描 B';
    setRunLabel('▶ 开始偏转演示');
    updateUi(true);
    ensureRaf();
  }
  function tick(ts){
    if(!state.scanning&&!state.playing){ raf=0; lastTs=0; return; }
    var dt=lastTs?Math.min(0.05,(ts-lastTs)/1000):0.016; lastTs=ts;
    state.clock+=dt;
    if(state.scanning){
      state.scanClock+=dt;
      var u=0.5-0.5*Math.cos(state.scanClock*1.25);
      state.B=Math.round((RANGE.BMin+(RANGE.BMax-RANGE.BMin)*u)/0.05)*0.05;
      state.B=Math.round(state.B*100)/100;
      state.phase=(state.phase+dt/1.2)%1;
      updateUi(true);
      raf=requestAnimationFrame(tick);
      return;
    }
    if(!state.playing){ raf=0; lastTs=0; return; }
    var r=state.result||resultNow(); if(!r){ raf=0; return; }
    var dur=0.8*r.mqU;
    state.phase=clamp(state.phase+dt/dur,0,1);
    if(state.phase>=1){
      state.phase=1;
      state.msg='已到达探测板：'+r.label+' 落在 x=2r='+fmt(r.xCm,2)+' cm 处；r=mv/(qB)='+fmt(r.rCm,2)+' cm，半圆时间 t=T/2='+fmt(r.tHalfNs,1)+' ns。'+(r.ion==='alpha'?'α 与氘核 m/q 相同，轨迹重合。':'');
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
  function arcScreen(L,r,p){
    var rPx=r.r*L.pxPerM, q=clamp(p,0,1);
    return {x:L.x0+rPx*Math.sin(Math.PI*q),y:L.yEntry+rPx*(1-Math.cos(Math.PI*q)),rPx:rPx};
  }
  function drawStage(ctx,L,r,list,narrow){
    var S=L.stage, x0=L.x0, yE=L.yEntry, C=L.chamber, bar=L.bar, spanM=L.spanM, pxM=L.pxPerM;
    panelBg(ctx,S);
    ctx.textAlign='left'; ctx.font='600 '+(narrow?9.2:10.5)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#d8e6f5';
    ctx.fillText('质谱仪 · 加速电场 U + 匀强磁场 B（⊙ 向外）',S.x0+12,S.y0+18);
    if(state.scanning){
      ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='#fbbf24';
      ctx.fillText('扫描 B 中 · '+fmt(r.B,2)+' T',S.x1-12,S.y0+18);
    }else if(state.playing){
      ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='#fbbf24';
      ctx.fillText('偏转中 · 洛伦兹力提供向心力',S.x1-12,S.y0+18);
    }else if(state.started && !narrow){
      ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='rgba(159,182,201,.82)';
      ctx.fillText('可拖动粒子或底部进度条',S.x1-12,S.y0+18);
    }
    ctx.save();
    rrect(ctx,C.x0,C.y0,C.x1-C.x0,C.y1-C.y0,10);
    ctx.fillStyle='rgba(12,32,54,.62)'; ctx.fill();
    ctx.strokeStyle='rgba(56,189,248,.38)'; ctx.lineWidth=1; ctx.stroke();
    ctx.clip();
    var dotStep=narrow?24:28;
    ctx.strokeStyle='rgba(125,211,252,.32)'; ctx.fillStyle='rgba(125,211,252,.42)'; ctx.lineWidth=1;
    for(var gx=C.x0+16;gx<C.x1-4;gx+=dotStep){
      for(var gy=C.y0+16;gy<C.y1-4;gy+=dotStep){
        ctx.beginPath(); ctx.arc(gx,gy,3.1,0,Math.PI*2); ctx.stroke();
        ctx.beginPath(); ctx.arc(gx,gy,1.05,0,Math.PI*2); ctx.fill();
      }
    }
    ctx.font='8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='rgba(125,211,252,.82)';
    ctx.fillText('B ⊙ 垂直纸面向外',C.x1-9,C.y0+14);
    ctx.restore();

    var sx=S.x0+16;
    ctx.save();
    ctx.shadowColor='#34d399'; ctx.shadowBlur=8;
    ctx.beginPath(); ctx.arc(sx,yE,6.5,0,Math.PI*2); ctx.fillStyle='rgba(52,211,153,.22)'; ctx.fill(); ctx.strokeStyle='#34d399'; ctx.lineWidth=1.7; ctx.stroke();
    ctx.shadowBlur=0;
    ctx.strokeStyle='#d1fae5'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(sx-3,yE); ctx.lineTo(sx+3,yE); ctx.moveTo(sx,yE-3); ctx.lineTo(sx,yE+3); ctx.stroke();
    ctx.restore();
    var xL=sx+20, xR=x0-11, yTop=yE-(narrow?18:20), yBot=yE+(narrow?18:20), gap=narrow?4:5;
    ctx.strokeStyle='rgba(248,113,113,.85)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(xL,yTop); ctx.lineTo(xL,yE-gap); ctx.moveTo(xL,yE+gap); ctx.lineTo(xL,yBot); ctx.stroke();
    ctx.strokeStyle='rgba(96,165,250,.85)';
    ctx.beginPath(); ctx.moveTo(xR,yTop); ctx.lineTo(xR,yE-gap); ctx.moveTo(xR,yE+gap); ctx.lineTo(xR,yBot); ctx.stroke();
    ctx.font='600 9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#f87171'; ctx.fillText('+',xL,yTop-5);
    ctx.fillStyle='#60a5fa'; ctx.fillText('−',xR,yTop-5);
    ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#fbbf24';
    ctx.fillText(narrow?'U':'加速电场 U',(xL+xR)/2,yTop-16);
    ctx.strokeStyle='rgba(251,191,36,.72)'; ctx.lineWidth=1.1;
    [yE-10,yE+10].forEach(function(ay){
      ctx.beginPath(); ctx.moveTo(xL+3,ay); ctx.lineTo(xR-4,ay); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xR-4,ay); ctx.lineTo(xR-8,ay-2.6); ctx.lineTo(xR-8,ay+2.6); ctx.closePath(); ctx.fillStyle='rgba(251,191,36,.8)'; ctx.fill();
    });
    ctx.save(); ctx.setLineDash([3,4]); ctx.strokeStyle='rgba(216,230,245,.55)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(sx+7,yE); ctx.lineTo(x0,yE); ctx.lineTo(x0+8,yE); ctx.stroke(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(x0,yE); ctx.lineTo(x0+8,yE-3); ctx.lineTo(x0+8,yE+3); ctx.closePath(); ctx.fillStyle='rgba(216,230,245,.8)'; ctx.fill();
    ctx.font='7.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#6ee7b7';
    ctx.fillText('离子源',S.x0+6,yE+31);

    ctx.strokeStyle='rgba(251,191,36,.72)'; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.moveTo(x0,yE); ctx.lineTo(x0,C.y1); ctx.stroke();
    var stepCm=spanM<=0.035?0.5:(spanM<=0.075?1:2);
    var maxCm=spanM*100;
    ctx.font='7.5px "Segoe UI","Microsoft YaHei",sans-serif';
    for(var cm=0;cm<=maxCm+1e-6;cm+=stepCm){
      var ty=yE+cm/100*pxM; if(ty>C.y1+1) break;
      ctx.strokeStyle='rgba(251,191,36,.62)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(x0-5,ty); ctx.lineTo(x0,ty); ctx.stroke();
      ctx.textAlign='right'; ctx.fillStyle='rgba(216,230,245,.66)';
      ctx.fillText((cm===0?'0':fmt(cm,cm%1?1:0))+' cm',x0-8,ty+2.6);
    }

    var selected=r.ion;
    var drawn={};
    list.forEach(function(it){
      if(it.ion==='alpha'&&selected!=='alpha') return;
      drawn[it.ion]=true;
      var rPx=it.r*pxM, isSel=it.ion===selected;
      ctx.beginPath(); ctx.arc(x0,yE+rPx,rPx,-Math.PI/2,Math.PI/2,false);
      if(isSel){ ctx.strokeStyle=it.color; ctx.lineWidth=2.4; ctx.shadowColor=it.color; ctx.shadowBlur=7; ctx.stroke(); ctx.shadowBlur=0; }
      else { ctx.strokeStyle=it.color; ctx.globalAlpha=0.42; ctx.lineWidth=1.4; if(it.ion==='alpha') ctx.setLineDash([5,4]); ctx.stroke(); ctx.globalAlpha=1; ctx.setLineDash([]); }
    });
    var active=arcScreen(L,r,state.phase);
    if(state.phase>0.002){
      ctx.beginPath(); ctx.arc(x0,yE+active.rPx,active.rPx,-Math.PI/2,-Math.PI/2+Math.PI*state.phase,false);
      ctx.strokeStyle='#fff3c4'; ctx.lineWidth=2.9; ctx.shadowColor=r.color; ctx.shadowBlur=9; ctx.stroke(); ctx.shadowBlur=0;
    }
    list.forEach(function(it,idx){
      if(it.ion==='alpha'&&selected!=='alpha') return;
      var isSel=it.ion===selected;
      var p=isSel?state.phase:((state.clock*0.16+idx*0.23)%1);
      var pt=arcScreen(L,it,p);
      ctx.save();
      if(isSel){ ctx.shadowColor=it.color; ctx.shadowBlur=13; }
      ctx.beginPath(); ctx.arc(pt.x,pt.y,isSel?5.2:2.7,0,Math.PI*2);
      ctx.fillStyle=it.color; ctx.fill();
      if(isSel){ ctx.beginPath(); ctx.arc(pt.x,pt.y,2.2,0,Math.PI*2); ctx.fillStyle='#fffbe8'; ctx.fill(); }
      ctx.restore();
      if(isSel){
        var rPx=active.rPx, ang=-Math.PI/2+Math.PI*state.phase;
        var cx=x0, cy=yE+rPx;
        var tx=Math.cos(ang)*1, ty=Math.sin(ang)*1;
        var vx=tx, vy=ty;
        if(state.phase>=0.9999){ vx=-1; vy=0; }
        else if(state.phase<=0.0001){ vx=1; vy=0; }
        else { vx=Math.cos(ang); vy=Math.sin(ang); }
        var vlen=narrow?20:24, fx=cx-pt.x, fy=cy-pt.y, fl=Math.sqrt(fx*fx+fy*fy)||1;
        ctx.lineCap='round';
        ctx.strokeStyle='#fbbf24'; ctx.lineWidth=1.8;
        ctx.beginPath(); ctx.moveTo(pt.x,pt.y); ctx.lineTo(pt.x+vx*vlen,pt.y+vy*vlen); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pt.x+vx*vlen,pt.y+vy*vlen); ctx.lineTo(pt.x+vx*(vlen-5)-vy*3.2,pt.y+vy*(vlen-5)+vx*3.2); ctx.lineTo(pt.x+vx*(vlen-5)+vy*3.2,pt.y+vy*(vlen-5)-vx*3.2); ctx.closePath(); ctx.fillStyle='#fbbf24'; ctx.fill();
        var flen=narrow?17:21;
        ctx.strokeStyle='#f87171'; ctx.lineWidth=1.7;
        ctx.beginPath(); ctx.moveTo(pt.x,pt.y); ctx.lineTo(pt.x+fx/fl*flen,pt.y+fy/fl*flen); ctx.stroke();
        var fxx=pt.x+fx/fl*flen, fyy=pt.y+fy/fl*flen;
        ctx.beginPath(); ctx.moveTo(fxx,fyy); ctx.lineTo(fxx-fx/fl*4.5+(fy/fl)*3, fyy-fy/fl*4.5-(fx/fl)*3); ctx.lineTo(fxx-fx/fl*4.5-(fy/fl)*3, fyy-fy/fl*4.5+(fx/fl)*3); ctx.closePath(); ctx.fillStyle='#f87171'; ctx.fill();
        if(!narrow){
          ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#fbbf24';
          ctx.fillText('v',pt.x+vx*vlen+4,pt.y+vy*vlen-3);
          ctx.fillStyle='#f87171'; ctx.fillText('F',pt.x+fx/fl*flen+4,pt.y+fy/fl*flen-3);
        }
      }
    });
    list.forEach(function(it){
      if(it.ion==='alpha'&&selected!=='alpha') return;
      var rPx=it.r*pxM, hy=yE+2*rPx;
      if(hy>C.y1) return;
      var isSel=it.ion===selected;
      ctx.beginPath(); ctx.arc(x0,hy,isSel?4.6:3,0,Math.PI*2);
      ctx.fillStyle=it.color; ctx.fill();
      if(isSel){
        ctx.strokeStyle='#fffbe8'; ctx.lineWidth=1.2; ctx.stroke();
        var label='x='+fmt(it.xCm,2)+' cm';
        ctx.font='600 8px "Segoe UI","Microsoft YaHei",sans-serif';
        var tw=ctx.measureText(label).width+10, lx=Math.min(x0+10,C.x1-tw-4), ly=Math.max(C.y0+4,Math.min(C.y1-16,hy-9));
        rrect(ctx,lx,ly,tw,15,7); ctx.fillStyle='rgba(8,17,29,.82)'; ctx.fill(); ctx.strokeStyle=it.color; ctx.lineWidth=1; ctx.stroke();
        ctx.textAlign='left'; ctx.fillStyle=it.color; ctx.fillText(label,lx+5,ly+10.6);
      }
    });
    if(r.ion==='alpha'&&selected==='alpha'){
      ctx.font='7.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#f472b6';
      ctx.fillText('α 与 ²H⁺ 轨迹重合（m/q 相同）',x0+10,C.y1-8);
    }
    ctx.strokeStyle='rgba(139,155,176,.35)'; ctx.lineWidth=4; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(bar.x0,bar.y); ctx.lineTo(bar.x1,bar.y); ctx.stroke();
    ctx.strokeStyle=r.color; ctx.lineWidth=4;
    var frac=clamp(state.phase,0,1);
    ctx.beginPath(); ctx.moveTo(bar.x0,bar.y); ctx.lineTo(bar.x0+(bar.x1-bar.x0)*frac,bar.y); ctx.stroke();
    ctx.beginPath(); ctx.arc(bar.x0+(bar.x1-bar.x0)*frac,bar.y,5.6,0,Math.PI*2); ctx.fillStyle='#fff3c4'; ctx.fill(); ctx.strokeStyle=r.color; ctx.lineWidth=2; ctx.stroke();
    ctx.font='7.8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#8b9bb0';
    ctx.fillText('拖动进度条或粒子查看半圆轨迹',bar.x0,bar.y-11);
    ctx.textAlign='right'; ctx.fillStyle='rgba(159,182,201,.82)';
    ctx.fillText('p='+Math.round(frac*100)+'% · 半圆 180°',bar.x1,bar.y-11);
    return {x0:x0,yEntry:yE,rPx:active.rPx,chamber:C,bar:bar};
  }
  function drawInfo(ctx,I,r,list,narrow){
    panelBg(ctx,I);
    var x=I.x0+12, w=I.x1-I.x0-24, y=I.y0+11;
    if(narrow){
      ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#8b9bb0';
      ctx.fillText('质谱仪读数 · r = mv/(qB) = √(2mU/q)/B',x,y+6);
      ctx.font='700 14px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#d8e6f5';
      ctx.fillText('r = '+fmt(r.rCm,2)+' cm · x = '+fmt(r.xCm,2)+' cm',x,y+26);
      var badge=r.short+' '+fmt(r.mqU,2)+' u/e';
      ctx.font='600 8.5px "Segoe UI","Microsoft YaHei",sans-serif';
      var bw=ctx.measureText(badge).width+12;
      rrect(ctx,x+w-bw,y+13,bw,17,8); ctx.fillStyle='rgba(8,17,29,.8)'; ctx.fill(); ctx.strokeStyle=r.color; ctx.lineWidth=1; ctx.stroke();
      ctx.textAlign='center'; ctx.fillStyle=r.color; ctx.fillText(badge,x+w-bw/2,y+24.5);
      ctx.textAlign='left'; ctx.font='8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#cbd5e1';
      ctx.fillText('v='+sci(r.v,2)+' m/s · t半圆='+fmt(r.tHalfNs,1)+' ns · T='+fmt(r.Tns,1)+' ns',x,y+46);
      ctx.fillStyle='rgba(139,155,176,.35)'; rrect(ctx,x,y+55,w,7,3.5); ctx.fill();
      ctx.fillStyle=r.color; rrect(ctx,x,y+55,Math.max(3,w*clamp(state.phase,0,1)),7,3.5); ctx.fill();
      ctx.font='7.6px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle=r.ion==='alpha'?'#f472b6':'#fbbf24';
      ctx.fillText(r.ion==='alpha'?'α 与氘核 m/q 相同 · 轨迹重合':'同 U、B：r∝√(m/q) · H⁺:D⁺:T⁺=1:√2:√3',x,y+75);
      return;
    }
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#8b9bb0';
    ctx.fillText('偏转半径（洛伦兹力提供向心力）',x,y+8);
    ctx.font='700 20px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#e6f4ff';
    ctx.fillText('r = '+fmt(r.rCm,2)+' cm',x,y+34);
    var badge2=r.short;
    ctx.font='600 8.5px "Segoe UI","Microsoft YaHei",sans-serif';
    var bw2=ctx.measureText(badge2).width+14;
    rrect(ctx,x+w-bw2,y+16,bw2,18,9); ctx.fillStyle='rgba(8,17,29,.78)'; ctx.fill(); ctx.strokeStyle=r.color; ctx.lineWidth=1; ctx.stroke();
    ctx.textAlign='center'; ctx.fillStyle=r.color; ctx.fillText(badge2,x+w-bw2/2,y+28.5);
    ctx.textAlign='left'; ctx.font='700 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#fbbf24';
    ctx.fillText('x = 2r = '+fmt(r.xCm,2)+' cm',x,y+55);
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#b6c7da';
    ctx.fillText('v = '+sci(r.v,2)+' m/s · T = '+fmt(r.Tns,1)+' ns',x,y+72);
    ctx.fillText('半圆时间 t = T/2 = '+fmt(r.tHalfNs,1)+' ns',x,y+87);
    var py=y+98;
    ctx.fillStyle='rgba(139,155,176,.35)'; rrect(ctx,x,py,w,7,3.5); ctx.fill();
    ctx.fillStyle=r.color; rrect(ctx,x,py,Math.max(3,w*clamp(state.phase,0,1)),7,3.5); ctx.fill();
    ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8b9bb0';
    ctx.fillText('半圆轨迹进度',x,py-5); ctx.textAlign='right'; ctx.fillStyle=r.color; ctx.fillText(Math.round(clamp(state.phase,0,1)*100)+'%',x+w,py-5);
    var cy=y+132;
    ctx.textAlign='left'; ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8b9bb0';
    ctx.fillText('同 U、B 下探测位置 x=2r',x,cy);
    ctx.textAlign='right'; ctx.fillStyle='#fbbf24'; ctx.fillText('r∝√(m/q)',x+w,cy);
    var maxX=spanMFor(list);
    var rows=list.filter(function(it){ return it.ion!=='alpha'; });
    for(var i=0;i<rows.length;i++){
      var it=rows[i], ry=cy+16+i*21, sel=it.ion===r.ion;
      ctx.textAlign='left'; ctx.font=(sel?'600 ':'')+'8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle=it.color;
      ctx.fillText(it.short,x,ry+8);
      var tx0=x+30, tw=w-30-48;
      ctx.fillStyle='rgba(139,155,176,.22)'; rrect(ctx,tx0,ry+1,tw,8,4); ctx.fill();
      ctx.fillStyle=it.color; ctx.globalAlpha=sel?1:0.72; rrect(ctx,tx0,ry+1,Math.max(3,tw*clamp(it.x/maxX,0,1)),8,4); ctx.fill(); ctx.globalAlpha=1;
      ctx.textAlign='right'; ctx.font=(sel?'600 ':'')+'8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle=sel?'#e6f4ff':'#9fb6c9';
      ctx.fillText(fmt(it.xCm,2)+' cm',x+w,ry+9);
    }
    var bx=x, by=cy+86, bh=48;
    rrect(ctx,bx,by,w,bh,8); ctx.fillStyle='rgba(8,20,34,.8)'; ctx.fill(); ctx.strokeStyle='rgba(139,155,176,.24)'; ctx.lineWidth=1; ctx.stroke();
    ctx.textAlign='left'; ctx.font='600 9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#d8e6f5';
    ctx.fillText('r = √(2mU/q) / B',bx+8,by+16);
    ctx.fillStyle='#fbbf24'; ctx.fillText('m/q = B²x²/(8U)',bx+8,by+31);
    ctx.font='7.8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle=r.ion==='alpha'?'#f472b6':'#8b9bb0';
    ctx.fillText(r.ion==='alpha'?'α 粒子与氘核轨迹重合':'α 粒子与氘核 m/q 相同',bx+8,by+43);
    ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#6ee7b7';
    ctx.fillText('Ek = qU = '+fmt(r.EkKeV,2)+' keV · m/q = '+fmt(r.mqU,2)+' u/e',x,I.y1-12);
  }
  function spanMFor(list){
    var max=0.025;
    (list||[]).forEach(function(it){ if(it.ion!=='alpha'&&it.x>max) max=it.x; });
    return max*1.08;
  }
  function draw(){
    if(!els||!els.canvas) return;
    var c=els.canvas, W=c.clientWidth||766, H=c.clientHeight||(W<640?480:390);
    var dpr=Math.min(2,window.devicePixelRatio||1);
    var pw=Math.max(1,Math.round(W*dpr)), ph=Math.max(1,Math.round(H*dpr));
    if(c.width!==pw||c.height!==ph){ c.width=pw; c.height=ph; }
    var ctx=c.getContext('2d'); if(!ctx) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    geom.w=W; geom.h=H;
    var r=state.result||resultNow(); if(!r) return;
    var span=spanOf(state.B,state.U);
    var L=layoutFor(W,H,span); geom.layout=L;
    var list=compare(state.B,state.U);
    drawBg(ctx,W,H);
    var st=drawStage(ctx,L,r,list,L.narrow);
    L.rPx=st.rPx; geom.hit=st;
    drawInfo(ctx,L.info,r,list,L.narrow);
  }
  function progressFromPoint(p){
    var L=geom.layout; if(!L) return state.phase;
    if(p.y>=L.bar.y-18&&p.y<=L.bar.y+18&&p.x>=L.bar.x0-14&&p.x<=L.bar.x1+14){
      return clamp((p.x-L.bar.x0)/Math.max(1,L.bar.x1-L.bar.x0),0,1);
    }
    var r=state.result||resultNow(); if(!r) return state.phase;
    var rPx=r.r*L.pxPerM, cx=L.x0, cy=L.yEntry+rPx;
    var ang=Math.atan2(p.y-cy,p.x-cx);
    return clamp((ang+Math.PI/2)/Math.PI,0,1);
  }
  function bind(){
    if(bound) return; bound=true;
    cacheEls();
    if(!els.canvas) return;
    if(els.U) els.U.addEventListener('input',function(){ state.U=clamp(parseFloat(els.U.value)||DEFAULT.U,RANGE.UMin,RANGE.UMax); onParamChange('U'); });
    if(els.B) els.B.addEventListener('input',function(){ state.B=clamp(parseFloat(els.B.value)||DEFAULT.B,RANGE.BMin,RANGE.BMax); onParamChange('B'); });
    if(els.ionBtns) els.ionBtns.forEach(function(b){ b.addEventListener('click',function(){ setIon(b.getAttribute('data-ms-ion')); }); });
    if(els.run) els.run.addEventListener('click',toggleRun);
    if(els.scan) els.scan.addEventListener('click',toggleScan);
    if(els.reset) els.reset.addEventListener('click',resetAll);
    if(els.save) els.save.addEventListener('click',saveRecord);
    if(els.record) els.record.addEventListener('click',addTrial);
    if(els.csv) els.csv.addEventListener('click',exportCsv);
    els.canvas.tabIndex=0;
    els.canvas.setAttribute('aria-label',(els.canvas.getAttribute('aria-label')||'质谱仪')+'；按左右方向键微调磁感应强度 B');
    els.canvas.addEventListener('keydown',function(ev){
      if(ev.key!=='ArrowRight'&&ev.key!=='ArrowLeft') return;
      if(!els.B) return;
      ev.preventDefault();
      var v=clamp(state.B+(ev.key==='ArrowRight'?RANGE.BStep:-RANGE.BStep),RANGE.BMin,RANGE.BMax);
      els.B.value=String(v); state.B=v; onParamChange('B');
    });
    function localPos(ev){
      var rect=els.canvas.getBoundingClientRect();
      return {x:(ev.clientX-rect.left)*(geom.w/rect.width||1),y:(ev.clientY-rect.top)*(geom.h/rect.height||1)};
    }
    function inChamber(p){
      var L=geom.layout; if(!L) return false;
      return p.x>=L.x0-8&&p.x<=L.chamber.x1+6&&p.y>=L.chamber.y0-8&&p.y<=L.chamber.y1+8;
    }
    function hitBar(p){
      var L=geom.layout; if(!L) return false;
      return p.x>=L.bar.x0-14&&p.x<=L.bar.x1+14&&p.y>=L.bar.y-18&&p.y<=L.bar.y+18;
    }
    function dragMessage(r,ended){
      if(!r) return '';
      if(state.phase>=0.9999) return '已到达探测板：'+r.label+' 落在 x=2r='+fmt(r.xCm,2)+' cm 处；r=mv/(qB)='+fmt(r.rCm,2)+' cm。';
      return (ended?'已拖动粒子到 p=':'正在拖动粒子：p=')+Math.round(state.phase*100)+'%：'+r.label+' 的半径 r='+fmt(r.rCm,2)+' cm，半圆路程始终为 180°。';
    }
    function onDown(ev){
      var p=localPos(ev); if(!hitBar(p)&&!inChamber(p)) return;
      stopScan(); if(state.playing) stopRun(false);
      state.dragging=true; state.started=true; state.row='force';
      state.phase=progressFromPoint(p);
      state.msg=dragMessage(resultNow(),false); updateUi(true);
      try{ els.canvas.setPointerCapture(ev.pointerId); }catch(e){  }
      ev.preventDefault();
    }
    function onMove(ev){
      if(!state.dragging) return;
      var p=localPos(ev); state.phase=progressFromPoint(p);
      state.msg=dragMessage(resultNow(),false); updateUi(true); ev.preventDefault();
    }
    function onUp(ev){
      if(!state.dragging) return;
      state.dragging=false;
      var r=state.result||resultNow();
      state.msg=dragMessage(r,true);
      if(state.phase>=0.9999) setRunLabel('▶ 重新演示');
      else if(state.phase>0.001) setRunLabel('▶ 继续偏转演示');
      else setRunLabel('▶ 开始偏转演示');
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
  api.onHide=function(){ state.visible=false; api.state.visible=false; stopClock(); stopScan(); if(state.playing) stopRun(true); state.dragging=false; updateUi(); };
  api.draw=draw; api.startRun=startRun; api.stopRun=stopRun; api.toggleRun=toggleRun; api.toggleScan=toggleScan; api.resetAll=resetAll; api.setIon=setIon;
  api.addTrial=addTrial; api.exportCsv=exportCsv; api.saveRecord=saveRecord; api.isVisible=isVisible; api.progressFromPoint=progressFromPoint;
  api.handleOf=function(){
    var L=geom.layout; if(!L||!state.result) return null;
    var r=state.result, rPx=r.r*L.pxPerM, p=clamp(state.phase,0,1);
    return {x:L.x0+rPx*Math.sin(Math.PI*p),y:L.yEntry+rPx*(1-Math.cos(Math.PI*p)),x0:L.x0,yEntry:L.yEntry,rPx:rPx,bar:L.bar,chamber:L.chamber,stage:L.stage};
  };
  window.PhyMass=api;
  bind();
})();
