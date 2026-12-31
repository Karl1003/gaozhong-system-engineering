



(function(){
  'use strict';
  var T=(typeof window!=='undefined'&&window.LabTools)||{};
  var $=T.$||function(s,r){return (r||document).querySelector(s)};
  var fitCanvas=T.fitCanvas;
  var VERSION='1.0.0';
  var PHI0=0.02, WID=20, EREF=3.5;
  var DEFAULT={pole:'N',mode:'approach',turns:200,speed:12,x:-30,closed:true};
  var RANGE={xMin:-42,xMax:-7,turnsMin:50,turnsMax:300,turnsStep:25,speedMin:6,speedMax:18,speedStep:2};
  var DIR_LABELS={ccw:'逆时针',cw:'顺时针',none:'无电流'};
  var POLE_LABELS={N:'N 极',S:'S 极'};
  var MODE_LABELS={approach:'靠近线圈',recede:'远离线圈',osc:'往复运动',rest:'静止'};
  var TREND_LABELS={up:'磁通量增大',down:'磁通量减小',flat:'磁通量不变'};

  function clamp(v,a,b){ v=Number(v); if(!isFinite(v)) return a; return Math.max(a,Math.min(b,v)); }
  function fluxMagnitude(x){ x=Number(x); if(!isFinite(x)) return 0; return PHI0*Math.exp(-(x*x)/(WID*WID)); }
  function dMagnitudeDx(x){ return fluxMagnitude(x)*(-2*x/(WID*WID)); }
  function calc(pole,x,turns,vCmS,closed){
    pole=pole==='S'?'S':'N';
    x=Number(x); turns=Number(turns); vCmS=Number(vCmS);
    if(!isFinite(x)||!isFinite(turns)||turns<=0) return null;
    if(!isFinite(vCmS)) vCmS=0;
    closed=closed!==false;
    var phiMag=fluxMagnitude(x), sign=pole==='N'?1:-1;
    var phi=sign*phiMag;
    var dPhiDx=sign*dMagnitudeDx(x);
    var dMagDt=dMagnitudeDx(x)*vCmS;
    var dPhiDt=sign*dMagDt;
    var trend=Math.abs(dMagDt)<1e-9?'flat':(dMagDt>0?'up':'down');
    var emfSigned=-turns*dPhiDt, emfAbs=Math.abs(emfSigned);
    var indCode='none';
    if(closed && emfAbs>1e-9 && trend!=='flat'){
      if(trend==='up') indCode=pole==='N'?'ccw':'cw';
      else indCode=pole==='N'?'cw':'ccw';
    }
    var pointer=closed && indCode!=='none' ? (indCode==='cw'?1:-1)*Math.min(1,emfAbs/EREF) : 0;
    var ruleCode=!closed?'open':(trend==='flat'||emfAbs<1e-9?'rest':pole+'-'+(trend==='up'?'in':'out'));
    return {
      pole:pole,x:x,turns:turns,vCmS:vCmS,closed:closed,
      phiMag:phiMag,phi:phi,phiSign:sign,dPhiDx:dPhiDx,dPhiDt:dPhiDt,dMagDt:dMagDt,
      emfSigned:emfSigned,emfAbs:emfAbs,E:emfAbs,
      trend:trend,trendLabel:TREND_LABELS[trend],
      indCode:indCode,indLabel:DIR_LABELS[indCode],
      pointer:pointer,ruleCode:ruleCode,
      xLabel:x.toFixed(0)+' cm',vLabel:Math.abs(vCmS).toFixed(0)+' cm/s'
    };
  }
  function directionText(r){
    if(!r) return '—';
    if(!r.closed){
      if(r.emfAbs<0.005) return '回路断开且磁通量不变：没有感应电动势，也没有感应电流，灵敏电流计指针不偏转；让磁铁运动（磁通量变化）时会在线圈两端产生感应电动势。';
      return '回路断开：穿过线圈的磁通量仍在变化，有感应电动势 |E| = '+r.emfAbs.toFixed(2)+' V，但回路中没有感应电流，灵敏电流计指针不偏转；闭合开关后才出现感应电流。';
    }
    if(r.ruleCode==='rest'){
      return '磁通量不变：穿过线圈的磁通量不随位置或时间变化，感应电动势为零，没有感应电流，指针不偏转（磁铁静止时再强也不产生感应电流）。';
    }
    var act=(r.pole==='N'?'N 极':'S 极')+(r.trend==='up'?'靠近线圈（磁通量增大）':'远离线圈（磁通量减小）');
    var oppose=r.trend==='up'?'感应电流的磁场方向与原磁场相反（增反）':'感应电流的磁场方向与原磁场相同（减同）';
    var force=r.trend==='up'?'线圈靠近磁铁的一侧呈同名磁极，排斥磁铁（来拒）':'线圈靠近磁铁的一侧呈异名磁极，吸引磁铁（去留）';
    return act+'：'+oppose+'；从磁铁侧看线圈，感应电流为'+DIR_LABELS[r.indCode]+'；'+force+'。';
  }
  function formulaText(r){
    if(!r) return 'E = N·|ΔΦ/Δt|，楞次定律：感应电流的磁场总要阻碍原磁通量的变化';
    return 'E = N·|ΔΦ/Δt| = '+r.turns+' × '+Math.abs(r.dPhiDt).toFixed(5)+' = '+r.emfAbs.toFixed(2)+' V；楞次定律：增反减同、来拒去留';
  }
  function captionText(r){
    if(!r) return '—';
    return r.pole+' 极 · x='+r.x.toFixed(0)+' cm · 匝数 N='+r.turns+' · 设定速度 v='+r.vCmS.toFixed(0)+' cm/s · Φ='+r.phi.toFixed(4)+' Wb · ΔΦ/Δt='+r.dPhiDt.toFixed(5)+' Wb/s · '+(r.closed?'闭合回路':'回路断开');
  }
  function conclusionText(r){
    if(!r) return '—';
    if(!r.closed){
      if(r.emfAbs<0.005) return '回路断开且磁通量不变：Φ='+r.phi.toFixed(4)+' Wb，ΔΦ/Δt=0，E=0；此时既无感应电动势，也无感应电流。';
      return '回路断开时没有感应电流，但仍有感应电动势：E = N·|ΔΦ/Δt| = '+r.emfAbs.toFixed(2)+' V；磁通量变化是产生感应电动势的原因，闭合回路才是产生感应电流的条件。';
    }
    if(r.ruleCode==='rest') return '磁铁静止（或磁通量不变）：Φ='+r.phi.toFixed(4)+' Wb，ΔΦ/Δt=0，E=0，指针不偏转。';
    return 'N='+r.turns+' 匝、v='+r.vCmS.toFixed(0)+' cm/s 时，穿过线圈的磁通量'+TREND_LABELS[r.trend]+'，|ΔΦ/Δt|='+Math.abs(r.dPhiDt).toFixed(5)+' Wb/s，感应电动势 |E|='+r.emfAbs.toFixed(2)+' V；从磁铁侧看感应电流为'+r.indLabel+'，指针'+(r.pointer<0?'左偏':(r.pointer>0?'右偏':'不偏'))+'。';
  }
  function recordOf(r){
    if(!r) return null;
    var move=r.trend==='up'?'磁通增大':(r.trend==='down'?'磁通减小':'磁通不变');
    var experiment='楞次定律 · 动态磁通（'+r.pole+' 极 · '+move+'）';
    var summary=r.pole+' 极；'+move+'；N='+r.turns+' 匝；v='+r.vCmS.toFixed(0)+' cm/s；Φ='+r.phi.toFixed(4)+' Wb；ΔΦ/Δt='+r.dPhiDt.toFixed(5)+' Wb/s；|E|='+r.emfAbs.toFixed(2)+' V；'+(r.closed?'闭合回路':'回路断开')+'；感应电流方向：'+r.indLabel;
    return {
      lab:'物理',
      experiment:experiment,
      summary:summary,
      bridge:{source:'phy-lenz',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}
    };
  }
  function trialOf(r,n){
    return {n:n,pole:r.pole,trendLabel:r.trendLabel,x:r.x,turns:r.turns,vCmS:r.vCmS,phi:r.phi,dPhiDt:r.dPhiDt,emfAbs:r.emfAbs,indLabel:r.closed?r.indLabel:'无电流（断开）',closed:r.closed};
  }
  function csvOf(trials){
    var lines=['次数,磁极,磁通变化,匝数N,位置x/cm,速度v/(cm/s),磁通Φ/Wb,ΔΦ/Δt/(Wb/s),感应电动势|E|/V,电流方向,回路'];
    (trials||[]).forEach(function(t){
      lines.push([t.n,t.pole,t.trendLabel,t.turns,Number(t.x).toFixed(0),Number(t.vCmS).toFixed(0),Number(t.phi).toFixed(4),Number(t.dPhiDt).toFixed(5),Number(t.emfAbs).toFixed(2),t.indLabel,t.closed?'闭合':'断开'].join(','));
    });
    return lines;
  }

  var api={
    VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,PHI0:PHI0,WID:WID,
    DIR_LABELS:DIR_LABELS,POLE_LABELS:POLE_LABELS,MODE_LABELS:MODE_LABELS,TREND_LABELS:TREND_LABELS,
    clamp:clamp,fluxMagnitude:fluxMagnitude,dMagnitudeDx:dMagnitudeDx,calc:calc,
    directionText:directionText,formulaText:formulaText,captionText:captionText,conclusionText:conclusionText,
    recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,
    state:{pole:DEFAULT.pole,mode:DEFAULT.mode,turns:DEFAULT.turns,speed:DEFAULT.speed,x:DEFAULT.x,closed:DEFAULT.closed,vCmS:0,dir:1,playing:false,visible:false,result:null,trials:[],history:[],clock:0,phase:0,dragging:false,dragV:0,msg:''}
  };
  if(typeof module!=='undefined'&&module.exports){ module.exports=api; }
  if(typeof window==='undefined'||typeof document==='undefined') return;

  var state=api.state;
  var els=null, geom={w:0,h:0,narrow:false,layout:null};
  var raf=0,lastTs=0,noteTimer=0,lastHist=0;

  function isVisible(){
    var wrap=document.getElementById('phy-lenz');
    var view=document.getElementById('view-phy');
    return !!wrap && wrap.style.display!=='none' && !!view && view.classList.contains('on');
  }
  function cacheEls(){
    els={
      canvas:$('#lzCanvas'),pole:$('#lzPole'),mode:$('#lzMode'),turns:$('#lzTurns'),speed:$('#lzSpeed'),closed:$('#lzClosed'),
      turnsVal:$('#lzTurnsVal'),speedVal:$('#lzSpeedVal'),statePill:$('#lzState'),
      mEmf:$('#lzMEmf'),mPhi:$('#lzMPhi'),mDPhi:$('#lzMDPhi'),mDir:$('#lzMDir'),
      mTrend:$('#lzMTrend'),mCircuit:$('#lzMCircuit'),mPointer:$('#lzMPointer'),
      caption:$('#lzCaption'),formula:$('#lzFormula'),conclusion:$('#lzConclusion'),warn:$('#lzWarn'),
      run:$('#lzRun'),reset:$('#lzReset'),save:$('#lzSave'),full:$('#lzFullLink'),
      saveMsg:$('#lzSaveMsg'),record:$('#lzRecord'),csv:$('#lzCsv'),rows:$('#lzRows'),count:$('#lzCount'),
      ruleRows:Array.prototype.slice.call(document.querySelectorAll('#phy-lenz [data-lenz-row]'))
    };
  }
  function currentV(){
    if(state.dragging) return clamp(state.dragV,-24,24);
    if(state.playing && state.mode!=='rest') return state.dir*state.speed;
    return 0;
  }
  function pushHistory(phi){
    state.history.push(Number(phi)||0);
    if(state.history.length>160) state.history.shift();
  }
  function setRunLabel(txt){ if(els&&els.run) els.run.textContent=txt; }
  function stopRaf(){ if(raf){ cancelAnimationFrame(raf); raf=0; } lastTs=0; }
  function stopRun(paused){
    state.playing=false; state.vCmS=0; stopRaf();
    setRunLabel(paused?'▶ 继续演示':'▶ 开始演示');
  }
  function updateUi(quick){
    if(!els) return;
    var v=currentV();
    var r=calc(state.pole,state.x,state.turns,v,state.closed);
    state.result=r; api.state.result=r;
    if(!r) return;
    if(!state.history.length) pushHistory(r.phi);
    if(els.turnsVal) els.turnsVal.textContent=r.turns+' 匝';
    if(els.speedVal) els.speedVal.textContent=state.speed.toFixed(0)+' cm/s';
    if(els.statePill) els.statePill.textContent=r.pole+' 极 · '+MODE_LABELS[state.mode];
    if(els.mEmf) els.mEmf.textContent=r.emfAbs.toFixed(2)+' V';
    if(els.mPhi) els.mPhi.textContent=r.phi.toFixed(4)+' Wb';
    if(els.mDPhi) els.mDPhi.textContent=r.dPhiDt.toFixed(5)+' Wb/s';
    if(els.mDir) els.mDir.textContent=DIR_LABELS[r.indCode];
    if(els.mTrend) els.mTrend.textContent=TREND_LABELS[r.trend];
    if(els.mCircuit) els.mCircuit.textContent=r.closed?'闭合':'断开';
    if(els.mPointer) els.mPointer.textContent=!r.closed?'不偏转（断开）':(r.pointer<0?'左偏':(r.pointer>0?'右偏':'不偏转'));
    if(els.caption) els.caption.textContent=captionText(r);
    if(els.formula) els.formula.textContent=formulaText(r);
    if(els.conclusion) els.conclusion.textContent=conclusionText(r);
    if(els.warn) els.warn.textContent=state.msg||directionText(r);
    if(els.ruleRows) els.ruleRows.forEach(function(row){
      var on=row.getAttribute('data-lenz-row')===r.ruleCode;
      row.classList.toggle('on',on);
      if(on) row.setAttribute('aria-current','true'); else row.removeAttribute('aria-current');
    });
    draw();
    if(quick) return;
    if(noteTimer) clearTimeout(noteTimer);
    noteTimer=setTimeout(function(){
      if(window.LabPageNotes&&window.LabPageNotes.sync){ try{ window.LabPageNotes.sync(); }catch(e){  } }
    },220);
  }
  function syncFromState(){
    if(!els) return;
    if(els.pole) els.pole.value=state.pole;
    if(els.mode) els.mode.value=state.mode;
    if(els.turns) els.turns.value=String(state.turns);
    if(els.speed) els.speed.value=String(state.speed);
    if(els.closed) els.closed.checked=!!state.closed;
  }
  function renderTrials(){
    if(!els||!els.rows) return;
    if(els.count) els.count.textContent=state.trials.length+' 组';
    if(!state.trials.length){
      els.rows.innerHTML='<tr><td colspan="11" class="note">点击“开始演示”或直接在图上拖动条形磁铁，再点击“记录一组数据”，可对比磁极、运动方向、匝数、速度与开关通断对感应电流方向的影响。</td></tr>';
      return;
    }
    els.rows.innerHTML=state.trials.map(function(t){
      return '<tr><td>'+t.n+'</td><td>'+t.pole+'</td><td>'+t.trendLabel+'</td><td>'+t.turns+'</td><td>'+Number(t.x).toFixed(0)+'</td><td>'+Number(t.vCmS).toFixed(0)+'</td><td>'+Number(t.phi).toFixed(4)+'</td><td>'+Number(t.dPhiDt).toFixed(5)+'</td><td>'+Number(t.emfAbs).toFixed(2)+'</td><td>'+t.indLabel+'</td><td>'+(t.closed?'闭合':'断开')+'</td></tr>';
    }).join('');
  }
  function addTrial(){
    var r=calc(state.pole,state.x,state.turns,currentV(),state.closed);
    if(!r) return null;
    var tr=trialOf(r,state.trials.length+1);
    state.trials.push(tr); renderTrials();
    if(els&&els.saveMsg) els.saveMsg.textContent='已记入测量表第 '+tr.n+' 组：'+tr.pole+' 极 / '+tr.trendLabel+' / |E|='+tr.emfAbs.toFixed(2)+' V / '+tr.indLabel+'。';
    return tr;
  }
  function exportCsv(){
    if(els&&!state.trials.length) addTrial();
    var lines=csvOf(state.trials);
    if(T.downloadCsv) T.downloadCsv('楞次定律-测量数据.csv',lines);
    if(els&&els.saveMsg) els.saveMsg.textContent='已导出「楞次定律-测量数据.csv」（'+state.trials.length+' 组）。';
    return lines;
  }
  function saveRecord(){
    if(!els) return null;
    var r=calc(state.pole,state.x,state.turns,currentV(),state.closed);
    if(!r) return null;
    var rec=recordOf(r);
    try{ if(window.LabNotebook&&window.LabNotebook.add) window.LabNotebook.add({lab:'物理',experiment:rec.experiment,summary:rec.summary}); }catch(e){  }
    var bridgeOk=false;
    try{ if(window.LabDataBridge&&window.LabDataBridge.record3D){ window.LabDataBridge.record3D(rec.bridge); bridgeOk=true; } }catch(e){ bridgeOk=false; }
    if(els.saveMsg) els.saveMsg.textContent='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「楞次定律」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
    return {record:rec,bridgeOk:bridgeOk};
  }
  function resetAll(){
    stopRun(false);
    state.pole=DEFAULT.pole; state.mode=DEFAULT.mode; state.turns=DEFAULT.turns; state.speed=DEFAULT.speed;
    state.x=DEFAULT.x; state.closed=DEFAULT.closed; state.dir=1; state.vCmS=0; state.dragging=false; state.dragV=0;
    state.history=[]; state.phase=0; state.clock=0; state.msg=''; lastHist=0;
    syncFromState();
    if(els&&els.saveMsg) els.saveMsg.textContent='已复位到初始工况（N 极靠近、N=200 匝、v=12 cm/s、x=−30 cm、闭合回路）。';
    pushHistory(calc(state.pole,state.x,state.turns,0,state.closed).phi);
    updateUi();
  }
  function startRun(){
    if(state.mode==='rest'){
      state.msg='当前为静止模式：磁铁静止时磁通量不变，不产生感应电流；请切换为靠近、远离或往复运动。';
      updateUi(); return;
    }
    state.msg=''; state.playing=true; state.vCmS=state.dir*state.speed; lastTs=0;
    if(state.mode==='approach'){
      state.dir=1;
      if(state.x>=RANGE.xMax-0.05) state.x=RANGE.xMin;
    }else if(state.mode==='recede'){
      state.dir=-1;
      if(state.x<=RANGE.xMin+0.05) state.x=RANGE.xMax;
    }else if(state.mode==='osc'){
      if(!state.dir) state.dir=1;
    }
    setRunLabel('⏸ 暂停演示');
    updateUi(true);
    if(!raf) raf=requestAnimationFrame(tick);
  }
  function tick(ts){
    if(!state.playing) return;
    var dt=lastTs?Math.min(0.05,(ts-lastTs)/1000):0.016; lastTs=ts;
    state.clock+=dt; state.phase+=dt;
    if(state.mode==='osc'){
      if(state.x>=RANGE.xMax && state.dir>0) state.dir=-1;
      if(state.x<=RANGE.xMin && state.dir<0) state.dir=1;
    }
    var v=state.dir*state.speed;
    var nx=state.x+v*dt;
    if(state.mode==='approach' && nx>=RANGE.xMax){
      state.x=RANGE.xMax; state.vCmS=0; stopRun(false); state.msg='磁铁已到达线圈附近（x=−7 cm）；可切换为「远离线圈」或「往复运动」继续观察，或点复位重新开始。';
      pushHistory(calc(state.pole,state.x,state.turns,0,state.closed).phi);
      updateUi(true); return;
    }
    if(state.mode==='recede' && nx<=RANGE.xMin){
      state.x=RANGE.xMin; state.vCmS=0; stopRun(false); state.msg='磁铁已远离到最远处（x=−42 cm）；可切换为「靠近线圈」或「往复运动」继续观察，或点复位重新开始。';
      pushHistory(calc(state.pole,state.x,state.turns,0,state.closed).phi);
      updateUi(true); return;
    }
    state.x=nx; state.vCmS=v;
    if(state.clock-lastHist>=0.04){
      lastHist=state.clock;
      pushHistory(calc(state.pole,state.x,state.turns,v,state.closed).phi);
    }
    updateUi(true);
    raf=requestAnimationFrame(tick);
  }
  function toggleRun(){
    if(state.playing){ stopRun(true); state.msg=''; updateUi(); }
    else startRun();
  }

  function rrect(ctx,x,y,w,h,r){
    w=Math.max(0,w); h=Math.max(0,h); r=Math.min(r,w/2,h/2);
    ctx.beginPath(); ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h-r); ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h); ctx.lineTo(x+r,y+h);
    ctx.quadraticCurveTo(x,y+h,x,y+h-r); ctx.lineTo(x,y+r); ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath();
  }
  function arrowHead(ctx,x,y,ang,size,color){
    ctx.save(); ctx.translate(x,y); ctx.rotate(ang); ctx.beginPath();
    ctx.moveTo(0,0); ctx.lineTo(-size,-size*0.55); ctx.lineTo(-size,size*0.55); ctx.closePath(); ctx.fillStyle=color; ctx.fill(); ctx.restore();
  }
  function pill(ctx,text,cx,cy,color){
    ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif';
    var tw=ctx.measureText(text).width, w=tw+18, h=22;
    var x=Math.max(6,Math.min(geom.w-w-6,cx-w/2)), y=Math.max(6,cy-h/2);
    ctx.fillStyle='rgba(8,17,28,.9)'; rrect(ctx,x,y,w,h,11); ctx.fill();
    ctx.strokeStyle=color; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle=color; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(text,x+w/2,y+h/2+0.5);
    ctx.textBaseline='alphabetic';
  }
  function layoutFor(W,H){
    var narrow=W<560;
    if(narrow){
      var ay1=Math.round(H*0.57);
      var coilX=Math.round(W*0.67), coilH=40, coilW=16, magnetW=84, magnetH=26;
      var nearTip=coilX-coilW-10, farTip=12+16+magnetW;
      return {narrow:true,app:{x0:12,y0:10,x1:W-12,y1:ay1},cy:Math.round(ay1*0.55),coilX:coilX,coilH:coilH,coilW:coilW,magnetW:magnetW,magnetH:magnetH,nearTip:nearTip,farTip:farTip,meter:{x:W-48,y:Math.min(ay1-32,Math.round(ay1*0.55)+coilH+24),r:18},inset:null,chart:{x0:12,y0:ay1+4,x1:W-12,y1:H-8},dragRight:W-12,dragBottom:ay1};
    }
    var appY1=H-30, cy=Math.round(H*0.49);
    var cX=Math.round(W*0.55)-88, cH=56, cW=20, mW=112, mH=34;
    return {narrow:false,app:{x0:14,y0:14,x1:Math.round(W*0.55),y1:appY1},cy:cy,coilX:cX,coilH:cH,coilW:cW,magnetW:mW,magnetH:mH,nearTip:cX-36,farTip:14+28+mW,meter:{x:cX-58,y:cy+92,r:28},inset:{x:Math.round(W*0.55)-42,y:14+58,r:30},chart:{x0:Math.round(W*0.585),y0:22,x1:W-18,y1:H-54},dragRight:Math.round(W*0.55),dragBottom:H-12};
  }
  function xFromPx(px,L){
    var ratio=clamp((px-L.farTip)/(L.nearTip-L.farTip),0,1);
    return RANGE.xMax+ratio*(RANGE.xMin-RANGE.xMax);
  }
  function drawApparatus(ctx,L,r){
    var A=L.app, cy=L.cy, narrow=L.narrow;
    rrect(ctx,A.x0,A.y0,A.x1-A.x0,A.y1-A.y0,14);
    ctx.fillStyle='rgba(10,22,38,.72)'; ctx.fill();
    ctx.strokeStyle='rgba(120,160,200,.32)'; ctx.lineWidth=1; ctx.stroke();
    var ratio=clamp(r.phiMag/PHI0,0,1);
    var tipX=L.nearTip+(r.x-RANGE.xMax)/(RANGE.xMin-RANGE.xMax)*(L.farTip-L.nearTip);
    var magnetX=tipX-L.magnetW, magnetY=cy-L.magnetH/2;
    var flowDir=r.pole==='N'?1:-1;
    var fieldColor=r.pole==='N'?'140,196,255':'255,150,150';

    for(var fi=-1;fi<=1;fi++){
      var y0=cy+fi*(narrow?13:22), y2=cy+fi*(narrow?9:16);
      ctx.save();
      ctx.setLineDash([5,6]); ctx.lineDashOffset=-state.phase*46*flowDir;
      ctx.strokeStyle='rgba('+fieldColor+','+(0.10+0.44*ratio).toFixed(2)+')'; ctx.lineWidth=1.3;
      ctx.beginPath(); ctx.moveTo(tipX+4,y0); ctx.quadraticCurveTo((tipX+L.coilX)/2,y2, L.coilX-6, cy+fi*(narrow?5:8)); ctx.stroke();
      ctx.restore();
      arrowHead(ctx,(tipX+L.coilX)/2+flowDir*6,y2,flowDir>0?0:Math.PI,narrow?4:5,'rgba('+fieldColor+','+(0.28+0.5*ratio).toFixed(2)+')');
    }

    var facingN=r.pole==='N';
    var colN=null, colS=null;
    var gN=ctx.createLinearGradient(magnetX,0,magnetX+L.magnetW,0); gN.addColorStop(0,'#c8474c'); gN.addColorStop(1,'#7d2228');
    var gS=ctx.createLinearGradient(magnetX,0,magnetX+L.magnetW,0); gS.addColorStop(0,'#376bb5'); gS.addColorStop(1,'#1e3d6b');
    ctx.save();
    if(state.playing||state.dragging){ ctx.shadowColor=facingN?'#ff8a8a':'#8cc4ff'; ctx.shadowBlur=12; }
    rrect(ctx,magnetX,magnetY,L.magnetW,L.magnetH,7); ctx.fillStyle=facingN?'#376bb5':'#c8474c'; ctx.fill();
    ctx.clip();
    ctx.fillStyle=facingN?gN:gS; ctx.fillRect(facingN?magnetX+L.magnetW/2:magnetX,magnetY,L.magnetW/2,L.magnetH);
    ctx.restore();
    ctx.strokeStyle='rgba(255,255,255,.35)'; ctx.lineWidth=1; rrect(ctx,magnetX,magnetY,L.magnetW,L.magnetH,7); ctx.stroke();
    ctx.font='700 '+(narrow?12:15)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle='#ffe7e7'; ctx.fillText(facingN?'S':'N',magnetX+L.magnetW*0.25,cy);
    ctx.fillStyle='#e2efff'; ctx.fillText(facingN?'N':'S',magnetX+L.magnetW*0.75,cy);
    ctx.textBaseline='alphabetic';

    var vNow=currentV();
    if(Math.abs(vNow)>0.01){
      var dir=vNow>0?1:-1, ax=dir>0?tipX+10:magnetX-10;
      for(var mi=0;mi<3;mi++){
        var off=(dir>0?1:-1)*mi*(narrow?9:12)+Math.sin(state.phase*7)*2;
        var al=0.35+0.4*((mi+1)/3);
        ctx.strokeStyle='rgba(127,224,208,'+al.toFixed(2)+')'; ctx.lineWidth=2;
        ctx.beginPath();
        ctx.moveTo(ax+off-4*dir,cy-(narrow?5:6)); ctx.lineTo(ax+off+4*dir,cy); ctx.lineTo(ax+off-4*dir,cy+(narrow?5:6)); ctx.stroke();
      }
    }

    ctx.save();
    var glow=state.closed?clamp(r.emfAbs/EREF,0,1):0;
    ctx.shadowColor='#f2c14e'; ctx.shadowBlur=5+13*glow;
    var loops=narrow?4:5, step=narrow?7:10, span=(loops-1)*step;
    for(var li=0;li<loops;li++){
      var lx=L.coilX-span/2+li*step;
      ctx.beginPath(); ctx.ellipse(lx,cy,narrow?5:7,L.coilH,0,0,Math.PI*2);
      ctx.strokeStyle=glow>0.15?'rgba(255,220,140,'+(0.75+0.25*glow).toFixed(2)+')':'rgba(242,193,78,.82)';
      ctx.lineWidth=narrow?1.6:2; ctx.stroke();
    }
    ctx.restore();
    ctx.font='600 '+(narrow?9:10)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#f2c14e'; ctx.textAlign='center';
    ctx.fillText('螺线管 N='+r.turns+' 匝',L.coilX,Math.max(A.y0+14,cy-L.coilH-(narrow?8:14)));

    var meter=L.meter;
    ctx.strokeStyle='rgba(143,163,184,.75)'; ctx.lineWidth=1.6;
    var wireY=Math.min(A.y1-8,cy+L.coilH+18);
    ctx.beginPath(); ctx.moveTo(L.coilX,cy+L.coilH); ctx.lineTo(L.coilX,wireY); ctx.lineTo(meter.x+meter.r,wireY); ctx.lineTo(meter.x+meter.r,meter.y-meter.r); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L.coilX-L.coilW,cy+L.coilH); ctx.lineTo(L.coilX-L.coilW,wireY+8); ctx.lineTo(meter.x-meter.r,wireY+8); ctx.lineTo(meter.x-meter.r,meter.y+meter.r); ctx.stroke();
    if(state.closed && r.indCode!=='none'){
      var flowSign=r.indCode==='cw'?1:-1;
      ctx.save(); ctx.setLineDash([4,6]); ctx.lineDashOffset=-state.phase*36*flowSign;
      ctx.strokeStyle='#22d3ee'; ctx.lineWidth=2.2; ctx.beginPath(); ctx.moveTo(L.coilX,cy+L.coilH); ctx.lineTo(L.coilX,wireY); ctx.lineTo(meter.x+meter.r,wireY); ctx.stroke(); ctx.restore();
    }
    var swX=(L.coilX+meter.x)/2+10, swY=wireY;
    ctx.fillStyle='#0b1728'; ctx.fillRect(swX-12,swY-5,24,10);
    ctx.strokeStyle=state.closed?'#7fe0d0':'#ff8a8a'; ctx.lineWidth=1.8;
    ctx.beginPath(); ctx.moveTo(swX-10,swY); ctx.lineTo(state.closed?swX+10:swX+8,state.closed?swY:swY-7); ctx.stroke();
    if(!state.closed){ ctx.beginPath(); ctx.arc(swX+9,swY,1.8,0,Math.PI*2); ctx.fillStyle='#ff8a8a'; ctx.fill(); }

    ctx.beginPath(); ctx.arc(meter.x,meter.y,meter.r,0,Math.PI*2);
    ctx.fillStyle='rgba(7,17,30,.95)'; ctx.fill(); ctx.strokeStyle='rgba(127,224,208,.65)'; ctx.lineWidth=1.6; ctx.stroke();
    ctx.strokeStyle='rgba(143,163,184,.6)'; ctx.lineWidth=1;
    for(var ti=-3;ti<=3;ti++){
      var ta=-Math.PI/2+ti*0.28, r1=meter.r*0.68, r2=meter.r*0.8;
      ctx.beginPath(); ctx.moveTo(meter.x+Math.cos(ta)*r1,meter.y+Math.sin(ta)*r1); ctx.lineTo(meter.x+Math.cos(ta)*r2,meter.y+Math.sin(ta)*r2); ctx.stroke();
    }
    var na=-Math.PI/2+r.pointer*0.95;
    ctx.strokeStyle=r.pointer<0?'#8cc4ff':(r.pointer>0?'#ffb86b':'#8fb0c8'); ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.moveTo(meter.x,meter.y); ctx.lineTo(meter.x+Math.cos(na)*meter.r*0.72,meter.y+Math.sin(na)*meter.r*0.72); ctx.stroke();
    ctx.beginPath(); ctx.arc(meter.x,meter.y,3,0,Math.PI*2); ctx.fillStyle='#dbe7f3'; ctx.fill();
    ctx.font='700 '+(narrow?9:10)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#7fe0d0'; ctx.textAlign='center';
    ctx.fillText('G',meter.x,meter.y+meter.r*0.62);
    ctx.fillStyle='#9fb6c9'; ctx.font='600 '+(narrow?9:10)+'px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(!r.closed?'断开':(r.pointer<0?'左偏':(r.pointer>0?'右偏':'不偏')),meter.x,meter.y+meter.r+(narrow?11:14));

    if(L.inset){
      var ins=L.inset;
      ctx.beginPath(); ctx.arc(ins.x,ins.y,ins.r,0,Math.PI*2);
      ctx.fillStyle='rgba(8,17,28,.85)'; ctx.fill(); ctx.strokeStyle='rgba(140,196,255,.35)'; ctx.lineWidth=1; ctx.stroke();
      ctx.font='600 9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8fb0c8'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
      ctx.fillText('从磁铁侧看线圈',ins.x,ins.y-ins.r-6);
      if(r.indCode!=='none'){
        var ccw=r.indCode==='ccw';
        var a0=-Math.PI*0.25, a1=a0-(ccw?Math.PI*1.5:Math.PI*1.5);
        ctx.save(); ctx.setLineDash([5,4]); ctx.lineDashOffset=(ccw?-1:1)*state.phase*30;
        ctx.strokeStyle=r.indCode==='cw'?'#ffb86b':'#8cc4ff'; ctx.lineWidth=2.2;
        ctx.beginPath(); ctx.arc(ins.x,ins.y,ins.r*0.52,a0,a1,ccw); ctx.stroke(); ctx.restore();
        var tx=ins.x+Math.cos(a1)*ins.r*0.52, ty=ins.y+Math.sin(a1)*ins.r*0.52;
        var tang=a1+(ccw?-Math.PI/2:Math.PI/2);
        arrowHead(ctx,tx,ty,tang,6,r.indCode==='cw'?'#ffb86b':'#8cc4ff');
        ctx.font='700 10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle=r.indCode==='cw'?'#ffb86b':'#8cc4ff'; ctx.textAlign='center';
        ctx.fillText(DIR_LABELS[r.indCode],ins.x,ins.y+ins.r+13);
      }else{
        ctx.beginPath(); ctx.arc(ins.x,ins.y,ins.r*0.52,0,Math.PI*2); ctx.setLineDash([4,4]); ctx.strokeStyle='rgba(143,163,184,.55)'; ctx.lineWidth=1.6; ctx.stroke(); ctx.setLineDash([]);
        ctx.font='600 10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8fb0c8'; ctx.textAlign='center';
        ctx.fillText(!r.closed?'回路断开':'无电流',ins.x,ins.y+ins.r+13);
      }
    }

    ctx.font='600 '+(narrow?9:10)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#9fb6c9';
    var topLabel=(r.pole+' 极 · '+(r.pole==='N'&&r.trend==='up'?'N 极朝向线圈':'磁极朝向线圈'))+' · x='+r.x.toFixed(0)+' cm · '+(Math.abs(vNow)>0.01?('v='+Math.abs(vNow).toFixed(0)+' cm/s '+(vNow>0?'→':'←')):'静止');
    ctx.fillText(topLabel,A.x0+10,A.y0+16);
    if(!narrow){
      ctx.fillStyle='#6f859c'; ctx.textAlign='left';
      ctx.fillText('直接拖动条形磁铁可手动演示；开关断开可对比“有电动势、无电流”',A.x0+10,A.y1-10);
    }
  }
  function drawChart(ctx,C,r){
    rrect(ctx,C.x0,C.y0,C.x1-C.x0,C.y1-C.y0,12);
    ctx.fillStyle='rgba(7,17,30,.72)'; ctx.fill(); ctx.strokeStyle='rgba(120,160,200,.22)'; ctx.lineWidth=1; ctx.stroke();
    var narrow=C.x1-C.x0<420;
    var xa=C.x0+36, xb=C.x1-12, yt=C.y0+30, yb=C.y1-(narrow?18:24), ym=(yt+yb)/2, amp=Math.max(10,(yb-yt)/2-2);
    ctx.font='600 10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#8cc4ff';
    ctx.fillText('Φ–t 图像 · 磁通量随时间变化',C.x0+10,C.y0+16);
    ctx.textAlign='right'; ctx.fillStyle=r.trend==='up'?'#ffb86b':(r.trend==='down'?'#8cc4ff':'#8fb0c8');
    ctx.fillText((r.trend==='up'?'↑ ':r.trend==='down'?'↓ ':'— ')+TREND_LABELS[r.trend]+' · Φ='+r.phi.toFixed(4)+' Wb',C.x1-10,C.y0+16);
    ctx.strokeStyle='rgba(139,155,176,.35)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(xa,yt); ctx.lineTo(xa,yb); ctx.lineTo(xb,yb); ctx.stroke();
    ctx.save(); ctx.setLineDash([3,4]); ctx.strokeStyle='rgba(139,155,176,.28)';
    ctx.beginPath(); ctx.moveTo(xa,ym); ctx.lineTo(xb,ym); ctx.stroke(); ctx.restore();
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='#8fb0c8';
    ctx.fillText('+'+PHI0.toFixed(2),xa-4,yt+3); ctx.fillText('0',xa-4,ym+3); ctx.fillText('−'+PHI0.toFixed(2),xa-4,yb+3);
    ctx.textAlign='center'; ctx.fillText('时间 t →',xb-24,yb+(narrow?12:16));
    var h=state.history;
    if(h.length<2){
      ctx.font='10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#6f859c'; ctx.textAlign='center';
      ctx.fillText('点击“开始演示”或拖动磁铁，记录磁通量变化曲线',(xa+xb)/2,ym+3);
      return;
    }
    var maxN=160, start=Math.max(0,h.length-maxN), count=h.length-start;
    function px(i){ return xa+((i-start)/(maxN-1))*(xb-xa); }
    function py(v){ return ym-(clamp(v,-PHI0,PHI0)/PHI0)*amp; }
    ctx.beginPath();
    for(var i=start;i<h.length;i++){ var xx=px(i), yy=py(h[i]); if(i===start) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy); }
    ctx.strokeStyle='#8cc4ff'; ctx.lineWidth=2; ctx.lineJoin='round'; ctx.stroke();
    var lastX=px(h.length-1), lastY=py(h[h.length-1]);
    ctx.beginPath(); ctx.arc(lastX,lastY,8,0,Math.PI*2); ctx.fillStyle='rgba(140,196,255,.2)'; ctx.fill();
    ctx.beginPath(); ctx.arc(lastX,lastY,4.2,0,Math.PI*2); ctx.fillStyle=r.phiSign>0?'#ff8a8a':'#8cc4ff'; ctx.fill();
  }
  function draw(){
    if(!els||!els.canvas||!fitCanvas) return;
    var cv=els.canvas, size=fitCanvas(cv), W=size.w, H=size.h;
    if(W<10||H<10) return;
    geom.w=W; geom.h=H; geom.narrow=W<560;
    var L=layoutFor(W,H); geom.layout=L;
    var ctx=cv.getContext('2d');
    var r=calc(state.pole,state.x,state.turns,currentV(),state.closed)||calc(DEFAULT.pole,DEFAULT.x,DEFAULT.turns,DEFAULT.speed,DEFAULT.closed);
    var bg=ctx.createLinearGradient(0,0,0,H); bg.addColorStop(0,'#08111d'); bg.addColorStop(1,'#0c1a2b');
    ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(140,180,220,.06)'; ctx.lineWidth=1;
    for(var gx=30;gx<W;gx+=42){ ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,H); ctx.stroke(); }
    for(var gy=26;gy<H;gy+=42){ ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(W,gy); ctx.stroke(); }
    drawApparatus(ctx,L,r);
    drawChart(ctx,L.chart,r);
    if(W>=560){
      ctx.font='10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#6f859c'; ctx.textAlign='center';
      ctx.fillText('模型：Φ(x)=Φ₀·e^(−x²/W²)，Φ₀='+PHI0.toFixed(2)+' Wb，W='+WID+' cm；E = N·|ΔΦ/Δt|（符号由楞次定律判定）',W/2,H-10);
    }
  }

  function bind(){
    cacheEls();
    if(!els.canvas) return;
    if(els.pole) els.pole.addEventListener('change',function(){ state.pole=els.pole.value==='S'?'S':'N'; state.msg=''; updateUi(); });
    if(els.mode) els.mode.addEventListener('change',function(){
      state.mode=els.mode.value;
      if(state.mode==='rest'){ stopRun(false); state.msg='当前为静止模式：磁通量不变，不产生感应电流；请切换为靠近、远离或往复运动。'; }
      else{
        state.msg='';
        if(state.mode==='approach'){ state.dir=1; if(state.x>=RANGE.xMax-0.05) state.x=RANGE.xMin; }
        else if(state.mode==='recede'){ state.dir=-1; if(state.x<=RANGE.xMin+0.05) state.x=RANGE.xMax; }
        else if(!state.dir) state.dir=1;
        if(state.playing) setRunLabel('⏸ 暂停演示');
      }
      updateUi();
    });
    if(els.turns) els.turns.addEventListener('input',function(){ state.turns=parseInt(els.turns.value,10)||DEFAULT.turns; state.msg=''; updateUi(); });
    if(els.speed) els.speed.addEventListener('input',function(){ state.speed=parseFloat(els.speed.value)||DEFAULT.speed; state.msg=''; updateUi(true); });
    if(els.closed) els.closed.addEventListener('change',function(){ state.closed=!!els.closed.checked; state.msg=''; updateUi(); });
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
    function onDown(ev){
      var L=geom.layout; if(!L) return;
      var p=localPos(ev);
      if(p.x>L.dragRight||p.y>L.dragBottom) return;
      if(state.playing) stopRun(false);
      state.msg=''; state.dragging=true; state.dragV=0; state.phase+=0.1;
      drag={lastPx:p.x,lastT:Date.now(),moved:false};
      state.x=xFromPx(p.x,L); pushHistory(calc(state.pole,state.x,state.turns,0,state.closed).phi); updateUi(true);
      try{ els.canvas.setPointerCapture(ev.pointerId); }catch(e){}
      ev.preventDefault();
    }
    function onMove(ev){
      if(!state.dragging||!drag) return;
      var L=geom.layout; if(!L) return;
      var p=localPos(ev); var now=Date.now(); var dt=Math.max(0.016,(now-drag.lastT)/1000);
      var dxPx=p.x-drag.lastPx;
      if(Math.abs(dxPx)>0.4) drag.moved=true;
      var span=Math.max(1,L.nearTip-L.farTip);
      var dv=(dxPx/span)*(RANGE.xMax-RANGE.xMin)/dt;
      state.dragV=clamp(dv,-24,24);
      state.x=xFromPx(p.x,L);
      state.clock+=dt; state.phase+=0.08;
      pushHistory(calc(state.pole,state.x,state.turns,state.dragV,state.closed).phi);
      drag.lastPx=p.x; drag.lastT=now;
      updateUi(true);
      ev.preventDefault();
    }
    function onUp(ev){
      if(!state.dragging) return;
      state.dragging=false; state.dragV=0; drag=null;
      pushHistory(calc(state.pole,state.x,state.turns,0,state.closed).phi);
      updateUi();
      try{ if(els.canvas.hasPointerCapture&&els.canvas.hasPointerCapture(ev.pointerId)) els.canvas.releasePointerCapture(ev.pointerId); }catch(e){}
    }
    els.canvas.addEventListener('pointerdown',onDown);
    els.canvas.addEventListener('pointermove',onMove);
    els.canvas.addEventListener('pointerup',onUp);
    els.canvas.addEventListener('pointercancel',onUp);
    window.addEventListener('resize',function(){ if(isVisible()) draw(); });
    if(window.ResizeObserver){ try{ new ResizeObserver(function(){ if(isVisible()) draw(); }).observe(els.canvas); }catch(e){  } }
    syncFromState(); renderTrials();
    pushHistory(calc(state.pole,state.x,state.turns,0,state.closed).phi);
    updateUi(true);
  }

  api.onShow=function(){ state.visible=true; api.state.visible=true; updateUi(); };
  api.onHide=function(){ state.visible=false; api.state.visible=false; stopRun(false); state.msg=''; updateUi(); };
  api.draw=draw; api.startRun=startRun; api.stopRun=stopRun; api.toggleRun=toggleRun; api.resetAll=resetAll;
  api.addTrial=addTrial; api.exportCsv=exportCsv; api.saveRecord=saveRecord; api.isVisible=isVisible; api.xFromPx=xFromPx;
  window.PhyLenz=api;
  bind();
})();
