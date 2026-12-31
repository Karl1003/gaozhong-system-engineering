(function(){
  'use strict';
  var T=(typeof window!=='undefined'&&window.LabTools)||{};
  var $=T.$||function(s,r){return (r||document).querySelector(s)};
  var $$=T.$$||function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var VERSION='1.0.0';
  var DEFAULT={B:0.50,I:5.0,L:0.20,theta:90,dir:1};
  var RANGE={BMin:0.1,BMax:1.0,BStep:0.1,IMin:0,IMax:10,IStep:0.5,LMin:0.05,LMax:0.50,LStep:0.05,ThetaMin:0,ThetaMax:180,ThetaStep:1};

  function clamp(v,a,b){ v=Number(v); if(!isFinite(v)) return a; return Math.max(a,Math.min(b,v)); }
  function fmt(v,d){ v=Number(v)||0; if(Math.abs(v)<Math.pow(10,-d-1)) v=0; return v.toFixed(d); }
  function trimNum(v,d){ return String(Number(Number(v).toFixed(d))); }
  function numF(v){ v=Number(v)||0; if(v===0) return '0.00'; return v<0.01?fmt(v,4):fmt(v,2); }
  function normDir(dir){
    if(dir===1||dir==='1'||dir==='+'||dir===true||dir==='forward'||dir==='plus') return 1;
    if(dir===-1||dir==='-1'||dir==='-'||dir===false||dir==='reverse'||dir==='minus') return -1;
    return 0;
  }

  function calc(B,I,L,thetaDeg,dir){
    var b=Number(B), cur=Number(I), len=Number(L), th=Number(thetaDeg), d=normDir(dir);
    if(!isFinite(b)||!isFinite(cur)||!isFinite(len)||!isFinite(th)) return null;
    if(d===0||b<0||cur<0||len<=0) return null;
    var t=((th%360)+360)%360;
    var rad=t*Math.PI/180;
    var sinSigned=Math.sin(rad);
    if(Math.abs(sinSigned)<1e-12) sinSigned=0;
    var sinAbs=Math.abs(sinSigned);
    var bil=b*cur*len;
    var F=bil*sinAbs;
    if(F<1e-12) F=0;
    var dirCode='none';
    if(F>0) dirCode=(sinSigned>=0?(d>0?'in':'out'):(d>0?'out':'in'));
    var dirSymbol=dirCode==='in'?'⊗':(dirCode==='out'?'⊙':'—');
    var dirLabel=dirCode==='in'?'垂直纸面向里':(dirCode==='out'?'垂直纸面向外':'无安培力方向');
    var dirText=dirCode==='none'?'无安培力方向':(dirSymbol+' '+dirLabel);
    var zeroReason='';
    if(F===0){
      if(cur===0) zeroReason='无电流（I=0），安培力为零';
      else if(b===0) zeroReason='无磁场（B=0），安培力为零';
      else zeroReason='电流方向与磁场方向平行（θ='+fmt(t,0)+'°），安培力为零';
    }
    return {
      B:b,I:cur,L:len,thetaDeg:t,dir:d,sinSigned:sinSigned,sinAbs:sinAbs,sin:sinAbs,
      BIL:bil,F:F,FMax:bil,ratio:bil>1e-12?F/bil:0,
      dirCode:dirCode,dirLabel:dirLabel,dirSymbol:dirSymbol,dirText:dirText,dirSign:dirCode==='in'?-1:(dirCode==='out'?1:0),
      zeroReason:zeroReason
    };
  }

  function formulaText(r){
    if(!r) return 'F = BIL sinθ';
    var left='F = BIL sinθ = '+fmt(r.B,2)+' × '+fmt(r.I,1)+' × '+fmt(r.L,2)+' × sin'+fmt(r.thetaDeg,0)+'° = '+numF(r.F)+' N';
    if(r.F===0) return left+'（'+r.zeroReason+'）';
    return left+'（'+r.dirSymbol+' '+r.dirLabel+'）';
  }
  function captionText(r){
    if(!r) return '—';
    return '安培力 · B='+fmt(r.B,2)+' T · I='+fmt(r.I,1)+' A · L='+fmt(r.L,2)+' m · θ='+fmt(r.thetaDeg,0)+'° · F='+numF(r.F)+' N · '+r.dirText;
  }
  function conclusionText(r){
    if(!r) return '—';
    var base='在匀强磁场中，安培力大小 F = BIL sinθ，方向垂直于 B 与 I 决定的平面，由左手定则判断（磁感线穿入掌心、四指指电流方向、拇指指安培力方向；俯视图 ⊗ 向里、⊙ 向外）。';
    if(r.F===0) return base+'当前 '+r.zeroReason+'；此时导体不受安培力，也没有确定的方向，但电流与磁场仍可同时存在。';
    if(r.thetaDeg===90) return base+'当前 θ=90° 时 sinθ=1，F 达到最大值 F = BIL = '+numF(r.BIL)+' N；电流反向时 F 反向、大小不变；增大 B、I 或 L 都会使 F 成正比增大。';
    return base+'当前 θ='+fmt(r.thetaDeg,0)+'°，sinθ='+fmt(r.sinAbs,3)+'，F = BIL sinθ = '+numF(r.F)+' N（最大值为 BIL = '+numF(r.BIL)+' N 的 '+Math.round(r.ratio*100)+'%）；F 随 B、I、L 和 sinθ 成正比，θ=90° 时最大。';
  }
  function stateText(r,started){
    if(!r) return '—';
    if(started===false){
      return '待演示：拖动导体端点的圆形手柄或点击「开始扫角演示」，改变电流方向、磁感应强度 B、电流 I、有效长度 L 与夹角 θ，观察 F = BIL sinθ 与方向符号（⊗ 向里 / ⊙ 向外）的变化。';
    }
    if(r.F===0) return '安培力为零：'+r.zeroReason+'；F = BIL sinθ = 0 N，导体不受安培力，方向符号消失。';
    return '安培力 F = '+numF(r.F)+' N，方向 '+r.dirText+'；F = BIL sinθ 中 sinθ='+fmt(r.sinAbs,3)+'，θ=90° 时最大 F = BIL = '+numF(r.BIL)+' N；电流反向时 F 反向、大小不变。';
  }
  function recordOf(r){
    if(!r) return null;
    var experiment='安培力 · 磁场对通电导线的作用（B='+fmt(r.B,2)+' T · I='+fmt(r.I,1)+' A · L='+fmt(r.L,2)+' m · θ='+fmt(r.thetaDeg,0)+'°）';
    var summary='B='+fmt(r.B,2)+' T；I='+fmt(r.I,1)+' A；L='+fmt(r.L,2)+' m；θ='+fmt(r.thetaDeg,0)+'°；sinθ='+fmt(r.sinAbs,3)+'；F='+numF(r.F)+' N；方向='+r.dirText;
    return {
      lab:'物理',experiment:experiment,summary:summary,
      bridge:{source:'phy-ampere',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}
    };
  }
  function trialOf(r,n){
    if(!r) return null;
    var verdict=r.F===0?(r.I===0?'I=0 无安培力':(r.sinAbs<1e-9?'I∥B F=0':'F=0')):(r.ratio>0.9999?'F 最大 = BIL':'F = BIL sinθ');
    return {n:n,B:r.B,I:r.I,L:r.L,thetaDeg:r.thetaDeg,sinAbs:r.sinAbs,F:r.F,dir:r.dir,dirCode:r.dirCode,dirSymbol:r.dirSymbol,dirLabel:r.dirLabel,dirText:r.dirText,verdict:verdict};
  }
  function csvOf(trials){
    var lines=['次数,B/T,I/A,L/m,θ/°,sinθ,F/N,方向,结论'];
    (trials||[]).forEach(function(t){
      lines.push([t.n,fmt(t.B,2),fmt(t.I,1),fmt(t.L,2),fmt(t.thetaDeg,0),Number(t.sinAbs).toFixed(3),Number(t.F).toFixed(3),t.dirText,t.verdict].join(','));
    });
    return lines;
  }
  function layoutFor(W,H){
    W=Number(W)||700; H=Number(H)||390;
    var narrow=W<560;
    var pad=narrow?8:14;
    var topPad=narrow?58:62, bottomPad=narrow?34:30;
    var cy=Math.round(topPad+(H-topPad-bottomPad)*0.5);
    var cx=Math.round(W*0.5);
    var rodR=Math.floor(Math.min(W*(narrow?0.27:0.29),narrow?88:112,(H-topPad-bottomPad)*0.36));
    var poleW=narrow?28:42;
    var poleH=Math.min(144,Math.round((H-topPad-bottomPad)*0.54));
    return {narrow:narrow,cx:cx,cy:cy,rodR:rodR,poleW:poleW,poleH:poleH,pad:pad,topPad:topPad,bottomPad:bottomPad};
  }

  var api={
    VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,clamp:clamp,fmt:fmt,calc:calc,formulaText:formulaText,captionText:captionText,conclusionText:conclusionText,
    stateText:stateText,recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,layoutFor:layoutFor,
    state:{B:DEFAULT.B,I:DEFAULT.I,L:DEFAULT.L,theta:DEFAULT.theta,dir:DEFAULT.dir,playing:false,started:false,visible:false,clock:0,sweepPhase:0,result:null,trials:[],dragging:false,msg:''}
  };
  if(typeof module!=='undefined'&&module.exports){ module.exports=api; }
  if(typeof window==='undefined'||typeof document==='undefined') return;

  var state=api.state;
  var els=null, geom={w:0,h:0,layout:null}, raf=0, lastTs=0, noteTimer=0, bound=false, clockTimer=0;
  function root(){ return document.getElementById('phy-ampere'); }
  function isVisible(){
    var wrap=root(), view=document.getElementById('view-phy');
    return !!wrap && wrap.style.display!=='none' && !!view && view.classList.contains('on');
  }
  function cacheEls(){
    els={
      canvas:$('#amCanvas'),run:$('#amRun'),dirToggle:$('#amDirToggle'),reset:$('#amReset'),save:$('#amSave'),record:$('#amRecord'),csv:$('#amCsv'),
      saveMsg:$('#amSaveMsg'),statePill:$('#amState'),warn:$('#amWarn'),formula:$('#amFormula'),conclusion:$('#amConclusion'),caption:$('#amCaption'),
      count:$('#amCount'),rows:$('#amRows'),qrows:$$('#phy-ampere [data-am-row]'),
      B:$('#amB'),I:$('#amI'),L:$('#amL'),theta:$('#amTheta'),BVal:$('#amBVal'),IVal:$('#amIVal'),LVal:$('#amLVal'),thetaVal:$('#amThetaVal'),
      mF:$('#amMF'),mDir:$('#amMDir'),mBIL:$('#amMBIL'),mSin:$('#amMSin'),mTheta:$('#amMTheta'),
      mI:$('#amMI'),mL:$('#amML'),mB:$('#amMB'),mRatio:$('#amMRatio'),mDir2:$('#amMDir2')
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
    if(paused) setRunLabel('▶ 继续扫角演示');
    else setRunLabel('▶ 开始扫角演示');
  }
  function resultNow(){ return calc(state.B,state.I,state.L,state.theta,state.dir); }
  function syncFromState(){
    if(!els) return;
    if(els.B) els.B.value=String(state.B);
    if(els.I) els.I.value=String(state.I);
    if(els.L) els.L.value=String(state.L);
    if(els.theta) els.theta.value=String(Math.round(state.theta));
    if(els.dirToggle){
      var rev=state.dir<0;
      els.dirToggle.classList.toggle('on',rev);
      els.dirToggle.setAttribute('aria-pressed',rev?'true':'false');
      els.dirToggle.textContent=rev?'电流方向：反向 ←':'电流方向：正向 →';
    }
  }
  function updateUi(quick){
    if(!els) return;
    var r=calc(state.B,state.I,state.L,state.theta,state.dir);
    if(!r) return;
    state.result=r; api.state.result=r;
    if(els.BVal) els.BVal.textContent=fmt(r.B,2)+' T';
    if(els.IVal) els.IVal.textContent=fmt(r.I,1)+' A';
    if(els.LVal) els.LVal.textContent=fmt(r.L,2)+' m';
    if(els.thetaVal) els.thetaVal.textContent=fmt(r.thetaDeg,0)+'°';
    if(els.mF) els.mF.textContent=numF(r.F)+' N';
    if(els.mDir) els.mDir.textContent=r.dirText;
    if(els.mDir2) els.mDir2.textContent=state.dir>0?'正向 →':'反向 ←';
    var activeRow=r.F===0?'zero':(state.dir<0?'reverse':(r.thetaDeg===90?'formula':'dir'));
    if(els.qrows) els.qrows.forEach(function(tr){ tr.classList.toggle('on',tr.getAttribute('data-am-row')===activeRow); });
    if(els.mBIL) els.mBIL.textContent=numF(r.BIL)+' N';
    if(els.mSin) els.mSin.textContent=fmt(r.sinAbs,3);
    if(els.mTheta) els.mTheta.textContent=fmt(r.thetaDeg,0)+'°';
    if(els.mI) els.mI.textContent=fmt(r.I,1)+' A';
    if(els.mL) els.mL.textContent=fmt(r.L,2)+' m';
    if(els.mB) els.mB.textContent=fmt(r.B,2)+' T';
    if(els.mRatio) els.mRatio.textContent=Math.round(r.ratio*100)+' %';
    if(els.statePill) els.statePill.textContent=!state.started?'待演示':(state.playing?'扫角中':(r.F>0?'已受力':'F=0'));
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
      els.rows.innerHTML='<tr><td colspan="9" class="note">点击「开始扫角演示」观察 θ 变化时 F 与方向符号的变化，或拖动导体端点后点击「记录一组数据」，对比不同 B、I、L、θ 与电流方向下的安培力。</td></tr>';
      return;
    }
    els.rows.innerHTML=state.trials.map(function(t){
      return '<tr><td>'+t.n+'</td><td>'+fmt(t.B,2)+'</td><td>'+fmt(t.I,1)+'</td><td>'+fmt(t.L,2)+'</td><td>'+fmt(t.thetaDeg,0)+'</td><td>'+Number(t.sinAbs).toFixed(3)+'</td><td>'+Number(t.F).toFixed(3)+'</td><td>'+t.dirText+'</td><td>'+t.verdict+'</td></tr>';
    }).join('');
  }
  function addTrial(){
    var r=resultNow(); if(!r) return null;
    var tr=trialOf(r,state.trials.length+1);
    state.trials.push(tr); renderTrials();
    if(els&&els.saveMsg) els.saveMsg.textContent='已记入测量表第 '+tr.n+' 组：B='+fmt(tr.B,2)+' T / I='+fmt(tr.I,1)+' A / L='+fmt(tr.L,2)+' m / θ='+fmt(tr.thetaDeg,0)+'° → F='+numF(tr.F)+' N，'+tr.dirText+'。';
    return tr;
  }
  function exportCsv(){
    if(els&&!state.trials.length) addTrial();
    var lines=csvOf(state.trials);
    if(T.downloadCsv) T.downloadCsv('安培力-测量数据.csv',lines);
    if(els&&els.saveMsg) els.saveMsg.textContent='已导出「安培力-测量数据.csv」（'+state.trials.length+' 组）。';
    return lines;
  }
  function saveRecord(){
    if(!els) return null;
    var r=resultNow(); if(!r) return null;
    var rec=recordOf(r);
    try{ if(window.LabNotebook&&window.LabNotebook.add) window.LabNotebook.add({lab:'物理',experiment:rec.experiment,summary:rec.summary}); }catch(e){  }
    var bridgeOk=false;
    try{ if(window.LabDataBridge&&window.LabDataBridge.record3D){ window.LabDataBridge.record3D(rec.bridge); bridgeOk=true; } }catch(e){ bridgeOk=false; }
    if(els.saveMsg) els.saveMsg.textContent='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「安培力」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
    return {record:rec,bridgeOk:bridgeOk};
  }
  function resetAll(){
    stopRun(false);
    state.B=DEFAULT.B; state.I=DEFAULT.I; state.L=DEFAULT.L; state.theta=DEFAULT.theta; state.dir=DEFAULT.dir;
    state.clock=0; state.sweepPhase=0; state.started=false; state.dragging=false; state.msg='';
    syncFromState();
    if(els&&els.saveMsg) els.saveMsg.textContent='已复位到初始工况（B=0.50 T、I=5.0 A、L=0.20 m、θ=90°、电流正向）。';
    updateUi();
  }
  function onParamChange(){
    if(state.playing||state.started){ stopRun(false); }
    state.started=true;
    state.msg='';
    syncFromState(); updateUi();
  }
  function toggleDir(){
    state.dir=state.dir>0?-1:1;
    state.msg='已切换为'+(state.dir>0?'正向电流':'反向电流')+'：保持 B、I、L、θ 不变，观察 ⊗/⊙ 方向符号翻转，F 大小不变。';
    if(state.playing){ state.started=true; syncFromState(); updateUi(true); return; }
    state.started=true; syncFromState(); updateUi();
  }
  function startRun(){
    var r=resultNow(); if(!r) return;
    state.sweepPhase=Math.asin(clamp((state.theta-90)/78,-1,1));
    state.started=true; state.msg=''; state.playing=true; lastTs=0;
    setRunLabel('⏸ 暂停扫角演示');
    updateUi(true);
    if(!raf) raf=requestAnimationFrame(tick);
  }
  function toggleRun(){ if(state.playing) stopRun(true); else startRun(); }
  function tick(ts){
    if(!state.playing) return;
    var dt=lastTs?Math.min(0.05,(ts-lastTs)/1000):0.016; lastTs=ts;
    state.clock+=dt;
    state.sweepPhase+=dt*1.05;
    state.theta=90+78*Math.sin(state.sweepPhase);
    if(els&&els.theta) els.theta.value=String(Math.round(state.theta));
    updateUi(true);
    raf=requestAnimationFrame(tick);
  }

  function rrect(ctx,x,y,w,h,r){
    r=Math.min(r,w/2,h/2);
    ctx.beginPath();
    ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
  }
  function drawBg(ctx,W,H){
    var bg=ctx.createLinearGradient(0,0,0,H); bg.addColorStop(0,'#07101c'); bg.addColorStop(1,'#0d1c2e');
    ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(120,160,200,.055)'; ctx.lineWidth=1;
    for(var gx=28;gx<W;gx+=40){ ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,H); ctx.stroke(); }
    for(var gy=24;gy<H;gy+=40){ ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(W,gy); ctx.stroke(); }
    var vg=ctx.createRadialGradient(W*0.5,H*0.48,Math.min(W,H)*0.16,W*0.5,H*0.48,Math.max(W,H)*0.75);
    vg.addColorStop(0,'rgba(34,211,238,.06)'); vg.addColorStop(1,'rgba(0,0,0,.18)');
    ctx.fillStyle=vg; ctx.fillRect(0,0,W,H);
  }
  function drawPoles(ctx,W,H,G){
    var pad=G.pad,pw=G.poleW,ph=G.poleH,top=G.cy-ph/2;
    var g1=ctx.createLinearGradient(pad,top,pad+pw,top+ph);
    g1.addColorStop(0,'#1d4ed8'); g1.addColorStop(1,'#3b82f6');
    ctx.fillStyle=g1; rrect(ctx,pad,top,pw,ph,7); ctx.fill();
    ctx.strokeStyle='rgba(147,197,253,.55)'; ctx.lineWidth=1.2; ctx.stroke();
    var g2=ctx.createLinearGradient(W-pad-pw,top,W-pad,top+ph);
    g2.addColorStop(0,'#ef4444'); g2.addColorStop(1,'#991b1b');
    ctx.fillStyle=g2; rrect(ctx,W-pad-pw,top,pw,ph,7); ctx.fill();
    ctx.strokeStyle='rgba(252,165,165,.55)'; ctx.lineWidth=1.2; ctx.stroke();
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle='#eff6ff'; ctx.font='bold '+(G.narrow?18:22)+'px "Microsoft YaHei"';
    ctx.fillText('N',pad+pw/2,G.cy);
    ctx.fillStyle='#fff1f2'; ctx.fillText('S',W-pad-pw/2,G.cy);
    ctx.textAlign='left'; ctx.textBaseline='alphabetic';
  }
  function drawField(ctx,W,H,G,r){
    var x1=G.pad+G.poleW+4, x2=W-G.pad-G.poleW-4, cx=G.cx;
    if(x2-x1<40) return;
    var half=G.poleH*0.42;
    var offs=[-half,-half/2,0,half/2,half];
    var gap=G.pad+G.poleW;
    for(var i=0;i<offs.length;i++){
      var y=G.cy+offs[i];
      if(y<G.topPad-4||y>H-G.bottomPad+4) continue;
      ctx.strokeStyle='rgba(250,204,21,.24)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(x1,y); ctx.lineTo(x2,y); ctx.stroke();
      var step=G.narrow?38:46;
      var shift=(state.clock*20)%step;
      for(var x=x1+shift; x<x2-4; x+=step){
        if(x<x1+4) continue;
        var a=0.26+0.26*Math.sin((x+state.clock*16)*0.07);
        ctx.strokeStyle='rgba(250,204,21,'+a.toFixed(3)+')'; ctx.lineWidth=1.6;
        ctx.beginPath(); ctx.moveTo(x-4,y-4); ctx.lineTo(x+2,y); ctx.lineTo(x-4,y+4); ctx.stroke();
      }
      ctx.fillStyle='rgba(250,204,21,.72)';
      ctx.beginPath(); ctx.moveTo(x2,y); ctx.lineTo(x2-8,y-4.5); ctx.lineTo(x2-8,y+4.5); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle='rgba(253,224,71,.92)'; ctx.font='bold '+(G.narrow?11:12)+'px Consolas,monospace';
    ctx.textAlign='right';
    ctx.fillText('B →',W-G.pad-(G.narrow?6:10),G.narrow?34:36);
    ctx.textAlign='left';
    if(!G.narrow){
      ctx.fillStyle='rgba(148,163,184,.8)'; ctx.font='11px "Microsoft YaHei"';
      ctx.fillText('匀强磁场 · N→S',x1+6,G.cy-G.poleH*0.42-8);
    }
  }
  function drawAngle(ctx,G,r,W){
    var cx=G.cx,cy=G.cy,rodR=G.rodR,t=r.thetaDeg;
    ctx.save();
    ctx.strokeStyle='rgba(148,163,184,.16)'; ctx.lineWidth=1; ctx.setLineDash([4,5]);
    ctx.beginPath(); ctx.arc(cx,cy,rodR,Math.PI,Math.PI*2); ctx.stroke();
    ctx.setLineDash([]);
    var tickR=G.narrow?5:6;
    [0,90,180].forEach(function(deg){
      var a=deg*Math.PI/180, x1=cx+Math.cos(a)*(rodR-tickR), y1=cy-Math.sin(a)*(rodR-tickR), x2=cx+Math.cos(a)*(rodR+4), y2=cy-Math.sin(a)*(rodR+4);
      ctx.strokeStyle='rgba(148,163,184,.35)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
      if(!G.narrow){
        ctx.fillStyle='rgba(148,163,184,.55)'; ctx.font='10px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText(deg+'°',cx+Math.cos(a)*(rodR+16),cy-Math.sin(a)*(rodR+16));
        ctx.textAlign='left'; ctx.textBaseline='alphabetic';
      }
    });
    var th=t*Math.PI/180;
    if(t>0.5){
      var arcR=G.narrow?30:38;
      ctx.fillStyle='rgba(251,146,60,.12)';
      ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,arcR,0,-th,true); ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(251,146,60,.8)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(cx,cy,arcR,0,-th,true); ctx.stroke();
    }
    var mid=th/2, lr=(G.narrow?30:38)+(G.narrow?17:20);
    var lx=clamp(cx+Math.cos(mid)*lr,24,W-24), ly=cy-Math.sin(mid)*lr;
    var label='θ='+fmt(t,0)+'°';
    ctx.font='bold '+(G.narrow?11:12)+'px Consolas,monospace';
    var tw=ctx.measureText(label).width;
    ctx.fillStyle='rgba(8,17,29,.86)'; rrect(ctx,lx-tw/2-5,ly-9,tw+10,18,9); ctx.fill();
    ctx.strokeStyle='rgba(251,146,60,.4)'; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle='#fdba74'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(label,lx,ly+0.5); ctx.textAlign='left'; ctx.textBaseline='alphabetic';
    ctx.restore();
  }
  function drawRod(ctx,G,r){
    var cx=G.cx,cy=G.cy,rodR=G.rodR,th=r.thetaDeg*Math.PI/180;
    var ux=Math.cos(th), uy=-Math.sin(th), dir=state.dir;
    var x0=cx-ux*rodR, y0=cy-uy*rodR, x1=cx+ux*rodR, y1=cy+uy*rodR;
    var fx=cx+dir*ux*rodR, fy=cy+dir*uy*rodR;
    ctx.save();
    ctx.lineCap='round';
    ctx.strokeStyle='rgba(0,0,0,.38)'; ctx.lineWidth=10;
    ctx.beginPath(); ctx.moveTo(x0+2,y0+3); ctx.lineTo(x1+2,y1+3); ctx.stroke();
    ctx.strokeStyle='rgba(34,211,238,.18)'; ctx.lineWidth=12;
    ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke();
    var rg=ctx.createLinearGradient(x0,y0,x1,y1);
    rg.addColorStop(0,'#0891b2'); rg.addColorStop(0.5,'#67e8f9'); rg.addColorStop(1,'#22d3ee');
    ctx.strokeStyle=rg; ctx.lineWidth=5.5;
    ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke();
    [[x0,y0],[x1,y1]].forEach(function(p){
      ctx.fillStyle='#0b1a2b'; ctx.beginPath(); ctx.arc(p[0],p[1],4.4,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='#22d3ee'; ctx.lineWidth=1.4; ctx.stroke();
    });
    if(r.I>0){
      var speed=0.14+r.I*0.026;
      ctx.save();
      ctx.shadowColor='#fde047'; ctx.shadowBlur=8;
      for(var i=0;i<5;i++){
        var frac=((state.clock*speed+i/5)%1+1)%1;
        var pos=dir>0?frac:1-frac;
        var px=x0+(x1-x0)*pos, py=y0+(y1-y0)*pos;
        var tw=0.65+0.35*Math.sin(state.clock*7+i*1.7);
        ctx.fillStyle='rgba(253,224,71,'+tw.toFixed(3)+')';
        ctx.beginPath(); ctx.arc(px,py,2.7,0,Math.PI*2); ctx.fill();
      }
      ctx.restore();
      var ax=cx+dir*ux*rodR*0.80, ay=cy+dir*uy*rodR*0.80;
      var vx=dir*ux, vy=dir*uy;
      var px2=-vy, py2=vx;
      ctx.fillStyle='#fde047';
      ctx.beginPath();
      ctx.moveTo(ax+vx*9,ay+vy*9); ctx.lineTo(ax-vx*5+px2*6,ay-vy*5+py2*6); ctx.lineTo(ax-vx*5-px2*6,ay-vy*5-py2*6); ctx.closePath(); ctx.fill();
    }else{
      ctx.strokeStyle='rgba(148,163,184,.3)'; ctx.lineWidth=1; ctx.setLineDash([3,4]);
      ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.shadowColor='rgba(34,211,238,.75)'; ctx.shadowBlur=12;
    ctx.fillStyle='#0b1a2b'; ctx.beginPath(); ctx.arc(fx,fy,G.narrow?10:9.5,0,Math.PI*2); ctx.fill();
    ctx.shadowBlur=0;
    ctx.strokeStyle='#67e8f9'; ctx.lineWidth=2.2; ctx.beginPath(); ctx.arc(fx,fy,G.narrow?10:9.5,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle='#f8fafc'; ctx.beginPath(); ctx.arc(fx,fy,3,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='rgba(103,232,249,.75)'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.arc(fx,fy,13,-0.7,0.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(fx,fy,13,Math.PI-0.7,Math.PI+0.7); ctx.stroke();
    ctx.fillStyle='#fde047'; ctx.font='bold '+(G.narrow?11:12)+'px "Microsoft YaHei"';
    var lx=cx+Math.cos(th)*rodR*0.42-(ux*0), ly=cy-Math.sin(th)*rodR*0.42;
    ctx.fillText('I',lx-(G.narrow?2:1),ly+4);
    ctx.restore();
  }
  function drawForce(ctx,G,r){
    var cx=G.cx,cy=G.cy,ratio=r.ratio;
    var fr=(G.narrow?15:16)+Math.round(9*ratio);
    ctx.save();
    if(r.F>0){
      var pulse=1.2*Math.sin(state.clock*3.2);
      ctx.strokeStyle='rgba(251,146,60,'+(0.25+0.1*Math.sin(state.clock*3.2)).toFixed(3)+')';
      ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(cx,cy,fr+7+pulse,0,Math.PI*2); ctx.stroke();
    }
    ctx.shadowColor='rgba(251,146,60,'+(r.F>0?(0.45+0.35*ratio):0.15).toFixed(3)+')'; ctx.shadowBlur=r.F>0?(8+14*ratio):4;
    ctx.fillStyle='rgba(8,17,29,.94)'; ctx.beginPath(); ctx.arc(cx,cy,fr,0,Math.PI*2); ctx.fill();
    ctx.shadowBlur=0;
    ctx.strokeStyle=r.F>0?'#fb923c':'rgba(148,163,184,.55)'; ctx.lineWidth=r.F>0?2.4:1.4;
    if(r.F===0) ctx.setLineDash([3,3]);
    ctx.beginPath(); ctx.arc(cx,cy,fr,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
    if(r.dirCode==='in'){
      var d=fr*0.52;
      ctx.strokeStyle='#fdba74'; ctx.lineWidth=2.2;
      ctx.beginPath(); ctx.moveTo(cx-d,cy-d); ctx.lineTo(cx+d,cy+d); ctx.moveTo(cx+d,cy-d); ctx.lineTo(cx-d,cy+d); ctx.stroke();
    }else if(r.dirCode==='out'){
      ctx.fillStyle='#fdba74'; ctx.beginPath(); ctx.arc(cx,cy,Math.max(3.5,fr*0.26),0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='rgba(253,186,116,.5)'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.arc(cx,cy,fr*0.5,0,Math.PI*2); ctx.stroke();
    }else{
      ctx.fillStyle='rgba(148,163,184,.85)'; ctx.font='bold '+(G.narrow?9:10)+'px Consolas,monospace';
      ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('F=0',cx,cy+0.5); ctx.textAlign='left'; ctx.textBaseline='alphabetic';
    }
    ctx.restore();
  }
  function drawBadge(ctx,W,H,G,r){
    var x=G.pad, y=G.narrow?10:12, w=G.narrow?128:178, h=G.narrow?58:66;
    ctx.save();
    ctx.fillStyle='rgba(7,15,27,.88)'; rrect(ctx,x,y,w,h,10); ctx.fill();
    ctx.strokeStyle='rgba(251,146,60,.36)'; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle='#f8fafc'; ctx.font='bold '+(G.narrow?16:18)+'px Consolas,monospace';
    ctx.fillText('F = '+numF(r.F)+' N',x+10,y+(G.narrow?19:22));
    ctx.fillStyle=r.F>0?'#fdba74':'#94a3b8'; ctx.font='bold '+(G.narrow?11:12)+'px "Microsoft YaHei"';
    ctx.fillText(r.dirCode==='none'?'无安培力方向':(r.dirSymbol+' '+r.dirLabel),x+10,y+(G.narrow?35:42));
    ctx.fillStyle='rgba(148,163,184,.88)'; ctx.font=(G.narrow?9:10)+'px Consolas,monospace';
    ctx.fillText('θ='+fmt(r.thetaDeg,0)+'° · sinθ='+fmt(r.sinAbs,3)+' · '+(state.dir>0?'正向':'反向'),x+10,y+(G.narrow?50:58));
    ctx.restore();
  }
  function drawBottom(ctx,W,H,G){
    ctx.save();
    ctx.textAlign='center'; ctx.fillStyle='rgba(148,163,184,.78)';
    if(G.narrow){
      ctx.font='10px "Microsoft YaHei"';
      ctx.fillText('俯视图：B 向右（N→S）',W/2,H-22);
      ctx.fillText('F 垂直纸面（⊗ 向里 / ⊙ 向外）· 拖端点改 θ',W/2,H-9);
    }else{
      ctx.font='11px "Microsoft YaHei"';
      ctx.fillText('俯视图 · 磁场 B 水平向右（N→S）· 安培力 F 垂直 B 与 I 决定的平面（⊗ 向里 / ⊙ 向外）· 拖动端点手柄改变 θ',W/2,H-11);
    }
    ctx.restore();
  }
  function draw(){
    if(!els||!els.canvas) return;
    var size=T.fitCanvas?T.fitCanvas(els.canvas):(function(){var r=els.canvas.getBoundingClientRect();return {w:r.width,h:r.height};})();
    var W=size.w,H=size.h;
    if(!W||!H) return;
    var ctx=els.canvas.getContext('2d');
    var G=layoutFor(W,H); geom.w=W; geom.h=H; geom.layout=G;
    var r=calc(state.B,state.I,state.L,state.theta,state.dir); if(!r) return;
    ctx.clearRect(0,0,W,H);
    drawBg(ctx,W,H);
    drawPoles(ctx,W,H,G);
    drawField(ctx,W,H,G,r);
    drawAngle(ctx,G,r,W);
    drawRod(ctx,G,r);
    drawForce(ctx,G,r);
    drawBadge(ctx,W,H,G,r);
    drawBottom(ctx,W,H,G);
  }
  function handleOf(){
    var L=geom.layout||layoutFor(geom.w||700,geom.h||390);
    var th=state.theta*Math.PI/180, d=state.dir>0?1:-1;
    return {x:L.cx+d*Math.cos(th)*L.rodR,y:L.cy-d*Math.sin(th)*L.rodR,cx:L.cx,cy:L.cy,r:L.rodR};
  }
  function pointSegDist(px,py,x1,y1,x2,y2){
    var dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy;
    if(l2<1e-6) return Math.hypot(px-x1,py-y1);
    var t=clamp(((px-x1)*dx+(py-y1)*dy)/l2,0,1);
    return Math.hypot(px-(x1+t*dx),py-(y1+t*dy));
  }
  function hitDrag(p){
    var L=geom.layout||layoutFor(geom.w||700,geom.h||390);
    var h=handleOf();
    if(Math.hypot(p.x-h.x,p.y-h.y)<= (L.narrow?28:24)) return true;
    var th=state.theta*Math.PI/180;
    var x0=L.cx-Math.cos(th)*L.rodR,y0=L.cy+Math.sin(th)*L.rodR,x1=L.cx+Math.cos(th)*L.rodR,y1=L.cy-Math.sin(th)*L.rodR;
    return pointSegDist(p.x,p.y,x0,y0,x1,y1)<=16;
  }
  function thetaFromPoint(p){
    var L=geom.layout||layoutFor(geom.w||700,geom.h||390);
    var dx=p.x-L.cx, dy=L.cy-p.y;
    var vx=dx*state.dir, vy=dy*state.dir;
    if(vy<0) return vx>=0?0:180;
    return clamp(Math.round(Math.atan2(vy,vx)*180/Math.PI),0,180);
  }
  function bind(){
    if(bound) return; bound=true;
    cacheEls();
    if(!els.canvas) return;
    if(els.B) els.B.addEventListener('input',function(){ state.B=clamp(parseFloat(els.B.value)||DEFAULT.B,RANGE.BMin,RANGE.BMax); onParamChange(); });
    if(els.I) els.I.addEventListener('input',function(){ state.I=clamp(parseFloat(els.I.value)||0,RANGE.IMin,RANGE.IMax); onParamChange(); });
    if(els.L) els.L.addEventListener('input',function(){ state.L=clamp(parseFloat(els.L.value)||DEFAULT.L,RANGE.LMin,RANGE.LMax); onParamChange(); });
    if(els.theta) els.theta.addEventListener('input',function(){ state.theta=clamp(parseFloat(els.theta.value)||0,RANGE.ThetaMin,RANGE.ThetaMax); onParamChange(); });
    if(els.dirToggle) els.dirToggle.addEventListener('click',toggleDir);
    if(els.run) els.run.addEventListener('click',toggleRun);
    if(els.reset) els.reset.addEventListener('click',resetAll);
    if(els.save) els.save.addEventListener('click',saveRecord);
    if(els.record) els.record.addEventListener('click',addTrial);
    if(els.csv) els.csv.addEventListener('click',exportCsv);
    function localPos(ev){
      var rect=els.canvas.getBoundingClientRect();
      var W=geom.w||rect.width, H=geom.h||rect.height;
      return {x:(ev.clientX-rect.left)*(W/(rect.width||W)),y:(ev.clientY-rect.top)*(H/(rect.height||H))};
    }
    function onDown(ev){
      var p=localPos(ev);
      if(!hitDrag(p)) return;
      state.dragging=true; state.msg='';
      if(state.playing) stopRun(true);
      state.started=true;
      state.theta=thetaFromPoint(p);
      syncFromState(); updateUi(true);
      try{ els.canvas.setPointerCapture(ev.pointerId); }catch(e){  }
      ev.preventDefault();
    }
    function onMove(ev){
      if(!state.dragging) return;
      var p=localPos(ev);
      state.theta=thetaFromPoint(p);
      syncFromState(); updateUi(true);
      ev.preventDefault();
    }
    function onUp(ev){
      if(!state.dragging) return;
      state.dragging=false;
      var r=resultNow();
      if(r) state.msg='已拖动导体：θ='+fmt(r.thetaDeg,0)+'°，F='+numF(r.F)+' N，'+r.dirText+'。';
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
  api.draw=draw; api.startRun=startRun; api.stopRun=stopRun; api.toggleRun=toggleRun; api.resetAll=resetAll; api.toggleDir=toggleDir;
  api.addTrial=addTrial; api.exportCsv=exportCsv; api.saveRecord=saveRecord; api.isVisible=isVisible; api.handleOf=handleOf; api.thetaFromPoint=thetaFromPoint;
  window.PhyAmpere=api;
  bind();
})();
