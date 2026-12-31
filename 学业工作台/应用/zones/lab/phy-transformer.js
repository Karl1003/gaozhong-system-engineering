/* zones/lab/phy-transformer.js — 变压器与远距离输电交互实验（PhyTransformer）
 * 结构：交流电源 + 理想升压/降压变压器（n1/n2 可调）+ 输电线（R线、P、U1 可调）+ 用户端负载。
 * 数据：写入实验记录本与全真数据桥（source=phy-transformer, subject=phy, stationId=elec）。
 */
(function(){
  'use strict';
  var T=(typeof window!=='undefined'&&window.LabTools)||{};
  var $=T.$||function(s,r){return (r||document).querySelector(s)};
  var fitCanvas=T.fitCanvas;
  var VERSION='1.0.0';
  var DEFAULT={n1:100,n2:1000,u1:220,p:50,r:10};
  var RANGE={n1Min:100,n1Max:1000,n1Step:50,n2Min:100,n2Max:2000,n2Step:50,u1Min:110,u1Max:220,u1Step:10,pMin:10,pMax:100,pStep:5,rMin:1,rMax:20,rStep:1};
  var LEVEL_LABELS={stepUp:'升压',stepDown:'降压',isolate:'等压'};

  function gcd(a,b){ a=Math.abs(Math.round(a)); b=Math.abs(Math.round(b)); while(b){ var t=a%b; a=b; b=t; } return a||1; }
  function ratioText(n1,n2){ var g=gcd(n1,n2); return Math.round(n1/g)+':'+Math.round(n2/g); }
  function levelCode(n1,n2){ if(n2>n1*1.02) return 'stepUp'; if(n2<n1*0.98) return 'stepDown'; return 'isolate'; }
  function valid(n1,n2,u1,pKw,r){
    return isFinite(n1)&&n1>0&&isFinite(n2)&&n2>0&&isFinite(u1)&&u1>0&&isFinite(pKw)&&pKw>0&&isFinite(r)&&r>=0;
  }
  function transformerCalc(n1,n2,u1){
    n1=Number(n1); n2=Number(n2); u1=Number(u1);
    if(!valid(n1,n2,u1,1,1)) return null;
    var code=levelCode(n1,n2);
    return {n1:n1,n2:n2,u1:u1,ratio:n1/n2,step:n2/n1,u2:u1*n2/n1,levelCode:code,level:LEVEL_LABELS[code],ratioText:ratioText(n1,n2)};
  }
  function calc(n1,n2,u1,pKw,r){
    n1=Number(n1); n2=Number(n2); u1=Number(u1); pKw=Number(pKw); r=Number(r);
    if(!valid(n1,n2,u1,pKw,r)) return null;
    var t=transformerCalc(n1,n2,u1);
    var pW=pKw*1000;
    var i=pW/t.u2;
    var deltaU=i*r;
    var pLossKw=i*i*r/1000;
    var uUse=t.u2-deltaU;
    var pUseKw=pKw-pLossKw;
    var efficiency=pUseKw/pKw;
    var feasible=uUse>0&&pUseKw>0;
    return {
      n1:n1,n2:n2,u1:u1,pKw:pKw,r:r,
      ratio:t.ratio,step:t.step,ratioText:t.ratioText,levelCode:t.levelCode,level:t.level,
      u2:t.u2,i:i,deltaU:deltaU,pLossKw:pLossKw,uUse:uUse,pUseKw:pUseKw,
      efficiency:efficiency,efficiencyPct:efficiency*100,
      lossRatio:pLossKw/pKw,lossPct:pLossKw/pKw*100,
      feasible:feasible
    };
  }
  function contrastOf(r){
    if(!r) return null;
    var base=calc(r.n1,r.n1,r.u1,r.pKw,r.r);
    return {low:base,current:r};
  }
  function conclusionText(r){
    if(!r) return '—';
    if(!r.feasible){
      return '当前设置下 P损 = I²R线 = '+r.pLossKw.toFixed(2)+' kW，已超过输送功率 '+r.pKw.toFixed(0)+' kW，用户端电压不足，无法正常输电；应提高升压比（提高 U₂）或减小输电线电阻。';
    }
    return '理想变压器 U₁/U₂ = n₁/n₂ = '+r.ratioText+'，副线圈电压 U₂ = '+r.u2.toFixed(1)+' V；输送电流 I = P/U₂ = '+r.i.toFixed(2)+' A；线损 P损 = I²R线 = '+r.pLossKw.toFixed(2)+' kW；用户端电压 U用 = U₂ − I·R线 = '+r.uUse.toFixed(1)+' V；输电效率 η = P用/P = '+r.efficiencyPct.toFixed(1)+'%。提高输电电压可减小输送电流，从而显著减小线损。';
  }
  function formulaText(r){
    if(!r) return 'U₁/U₂ = n₁/n₂；I = P/U₂；P损 = I²R线；η = P用/P';
    if(!r.feasible) return 'U₂ = '+r.u2.toFixed(1)+' V；I = P/U₂ = '+r.i.toFixed(2)+' A；P损 = I²R线 = '+r.pLossKw.toFixed(2)+' kW > P = '+r.pKw.toFixed(0)+' kW（供电不足）';
    return 'U₂ = U₁·n₂/n₁ = '+r.u2.toFixed(1)+' V；I = P/U₂ = '+r.i.toFixed(2)+' A；P损 = I²R线 = '+r.pLossKw.toFixed(2)+' kW；η = 1 − P损/P = '+r.efficiencyPct.toFixed(1)+'%';
  }
  function captionText(r){
    if(!r) return '—';
    return 'n₁='+r.n1+' 匝 / n₂='+r.n2+' 匝（'+r.level+' '+r.ratioText+'）· 交流输入 '+r.u1.toFixed(0)+' V · 输送功率 '+r.pKw.toFixed(0)+' kW · 线阻 '+r.r.toFixed(0)+' Ω';
  }
  function warningText(r){
    if(!r) return '请检查匝数、电压、功率与线阻均为正数。';
    if(!r.feasible) return '线损过大：P损 '+r.pLossKw.toFixed(2)+' kW 超过输送功率 '+r.pKw.toFixed(0)+' kW，用户端无法正常供电；请增大 n₂/n₁ 或减小线阻。';
    if(r.lossRatio>0.2) return '线损占比 '+r.lossPct.toFixed(1)+'%，偏高：可增大升压比（提高 U₂）或减小输电线电阻。';
    return '调节匝数比、输送功率与线阻，观察 U₂、I、P损 与 η 的变化；高压输电通过减小电流来降低线损。';
  }
  function compareLowText(low){
    if(!low) return '—';
    if(!low.feasible) return '不升压（n₂=n₁）：U₂='+low.u2.toFixed(0)+' V，I='+low.i.toFixed(1)+' A，P损='+low.pLossKw.toFixed(1)+' kW（超过 '+low.pKw.toFixed(0)+' kW，不可行）';
    return '不升压（n₂=n₁）：U₂='+low.u2.toFixed(0)+' V，I='+low.i.toFixed(1)+' A，P损='+low.pLossKw.toFixed(2)+' kW，η='+low.efficiencyPct.toFixed(1)+'%';
  }
  function compareHighText(high){
    if(!high) return '—';
    return '当前 '+high.level+' '+high.ratioText+'：U₂='+high.u2.toFixed(0)+' V，I='+high.i.toFixed(2)+' A，P损='+high.pLossKw.toFixed(2)+' kW，η='+high.efficiencyPct.toFixed(1)+'%';
  }
  function recordOf(r){
    if(!r) return null;
    var experiment='变压器与输电 · '+r.level+' '+r.ratioText;
    var summary='n₁:n₂='+r.ratioText+'；U₂='+r.u2.toFixed(1)+' V；I='+r.i.toFixed(2)+' A；P损='+r.pLossKw.toFixed(2)+' kW；U用='+r.uUse.toFixed(1)+' V；η='+r.efficiencyPct.toFixed(1)+'%';
    return {
      lab:'物理',
      experiment:experiment,
      summary:summary,
      bridge:{source:'phy-transformer',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}
    };
  }
  function trialOf(r,n){
    return {n:n,n1:r.n1,n2:r.n2,ratioText:r.ratioText,level:r.level,u1:r.u1,u2:r.u2,pKw:r.pKw,i:r.i,pLossKw:r.pLossKw,uUse:r.uUse,efficiencyPct:r.efficiencyPct,feasible:r.feasible};
  }
  function csvOf(trials){
    var lines=['次数,原线圈n1,副线圈n2,匝数比,类型,输入U1/V,输出U2/V,输送功率kW,输送电流A,线损kW,用户电压V,效率%'];
    (trials||[]).forEach(function(t){
      var useText=t.uUse>0?Number(t.uUse).toFixed(1):'不足';
      var effText=t.feasible?Number(t.efficiencyPct).toFixed(1):'不足';
      lines.push([t.n,t.n1,t.n2,t.ratioText,t.level,Number(t.u1).toFixed(0),Number(t.u2).toFixed(1),Number(t.pKw).toFixed(0),Number(t.i).toFixed(2),Number(t.pLossKw).toFixed(2),useText,effText].join(','));
    });
    return lines;
  }

  var api={
    VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,LEVEL_LABELS:LEVEL_LABELS,
    gcd:gcd,ratioText:ratioText,levelCode:levelCode,valid:valid,transformerCalc:transformerCalc,calc:calc,contrastOf:contrastOf,
    conclusionText:conclusionText,formulaText:formulaText,captionText:captionText,warningText:warningText,
    compareLowText:compareLowText,compareHighText:compareHighText,recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,
    state:{n1:DEFAULT.n1,n2:DEFAULT.n2,u1:DEFAULT.u1,p:DEFAULT.p,r:DEFAULT.r,phase:0,playing:false,visible:false,result:null,trials:[]}
  };
  if(typeof module!=='undefined'&&module.exports){ module.exports=api; }
  if(typeof window==='undefined'||typeof document==='undefined') return;

  var state=api.state;
  var els=null, geom={w:0,h:0};
  var raf=0,lastTs=0,noteTimer=0;

  function isVisible(){
    var wrap=document.getElementById('phy-transformer');
    var view=document.getElementById('view-phy');
    return !!wrap && wrap.style.display!=='none' && !!view && view.classList.contains('on');
  }
  function cacheEls(){
    els={
      canvas:$('#tfCanvas'),
      n1:$('#tfN1'),n2:$('#tfN2'),u1:$('#tfU1'),p:$('#tfP'),r:$('#tfR'),
      n1Val:$('#tfN1Val'),n2Val:$('#tfN2Val'),u1Val:$('#tfU1Val'),pVal:$('#tfPVal'),rVal:$('#tfRVal'),
      casePill:$('#tfCase'),
      mU2:$('#tfMU2'),mI:$('#tfMI'),mLoss:$('#tfMLoss'),mEff:$('#tfMEff'),
      mUse:$('#tfMUse'),mPUse:$('#tfMPUse'),mDeltaU:$('#tfMDeltaU'),
      caption:$('#tfCaption'),formula:$('#tfFormula'),conclusion:$('#tfConclusion'),warn:$('#tfWarn'),
      compareLow:$('#tfCompareLow'),compareHigh:$('#tfCompareHigh'),
      run:$('#tfRun'),reset:$('#tfReset'),save:$('#tfSave'),full:$('#tfFullLink'),
      saveMsg:$('#tfSaveMsg'),record:$('#tfRecord'),csv:$('#tfCsv'),rows:$('#tfRows'),count:$('#tfCount')
    };
  }
  function updateUi(){
    if(!els) return;
    var r=calc(state.n1,state.n2,state.u1,state.p,state.r);
    state.result=r; api.state.result=r;
    if(!r) return;
    if(els.n1Val) els.n1Val.textContent=state.n1+' 匝';
    if(els.n2Val) els.n2Val.textContent=state.n2+' 匝';
    if(els.u1Val) els.u1Val.textContent=state.u1.toFixed(0)+' V';
    if(els.pVal) els.pVal.textContent=state.p.toFixed(0)+' kW';
    if(els.rVal) els.rVal.textContent=state.r.toFixed(0)+' Ω';
    if(els.casePill) els.casePill.textContent=r.level+' '+r.ratioText;
    if(els.mU2) els.mU2.textContent=r.u2.toFixed(0)+' V';
    if(els.mI) els.mI.textContent=r.i.toFixed(2)+' A';
    if(els.mLoss) els.mLoss.textContent=r.pLossKw.toFixed(2)+' kW';
    if(els.mEff) els.mEff.textContent=r.feasible?r.efficiencyPct.toFixed(1)+'%':'供电不足';
    if(els.mUse) els.mUse.textContent=r.uUse>0?r.uUse.toFixed(0)+' V':'不足';
    if(els.mPUse) els.mPUse.textContent=r.pUseKw>0?r.pUseKw.toFixed(2)+' kW':'0 kW';
    if(els.mDeltaU) els.mDeltaU.textContent=r.deltaU.toFixed(0)+' V';
    if(els.caption) els.caption.textContent=captionText(r);
    if(els.formula) els.formula.textContent=formulaText(r);
    if(els.conclusion) els.conclusion.textContent=conclusionText(r);
    if(els.warn) els.warn.textContent=warningText(r);
    var c=contrastOf(r);
    if(els.compareLow) els.compareLow.textContent=compareLowText(c.low);
    if(els.compareHigh) els.compareHigh.textContent=compareHighText(c.current);
    draw();
    if(noteTimer) clearTimeout(noteTimer);
    noteTimer=setTimeout(function(){
      if(window.LabPageNotes&&window.LabPageNotes.sync){ try{ window.LabPageNotes.sync(); }catch(e){ /* ignore */ } }
    },220);
  }
  function syncFromState(){
    if(!els) return;
    if(els.n1) els.n1.value=String(state.n1);
    if(els.n2) els.n2.value=String(state.n2);
    if(els.u1) els.u1.value=String(state.u1);
    if(els.p) els.p.value=String(state.p);
    if(els.r) els.r.value=String(state.r);
  }
  function renderTrials(){
    if(!els||!els.rows) return;
    if(els.count) els.count.textContent=state.trials.length+' 组';
    if(!state.trials.length){
      els.rows.innerHTML='<tr><td colspan="12" class="note">调节匝数比、输送功率与线阻后点击“记录一组数据”，可对比不同电压等级下的线损与效率。</td></tr>';
      return;
    }
    els.rows.innerHTML=state.trials.map(function(t){
      return '<tr><td>'+t.n+'</td><td>'+t.n1+'</td><td>'+t.n2+'</td><td>'+t.ratioText+'</td><td>'+t.level+'</td><td>'+Number(t.u1).toFixed(0)+'</td><td>'+Number(t.u2).toFixed(1)+'</td><td>'+Number(t.pKw).toFixed(0)+'</td><td>'+Number(t.i).toFixed(2)+'</td><td>'+Number(t.pLossKw).toFixed(2)+'</td><td>'+(t.uUse>0?Number(t.uUse).toFixed(1):'不足')+'</td><td>'+(t.feasible?Number(t.efficiencyPct).toFixed(1):'不足')+'</td></tr>';
    }).join('');
  }
  function addTrial(){
    var r=calc(state.n1,state.n2,state.u1,state.p,state.r);
    if(!r) return null;
    var tr=trialOf(r,state.trials.length+1);
    state.trials.push(tr);
    renderTrials();
    if(els&&els.saveMsg) els.saveMsg.textContent='已记入测量表第 '+tr.n+' 组：'+tr.level+' '+tr.ratioText+' / P='+tr.pKw.toFixed(0)+' kW / U₂ '+tr.u2.toFixed(0)+' V / P损 '+tr.pLossKw.toFixed(2)+' kW'+(tr.feasible?' / η '+tr.efficiencyPct.toFixed(1)+'%':'（供电不足）')+'。';
    return tr;
  }
  function exportCsv(){
    if(els&&!state.trials.length) addTrial();
    var lines=csvOf(state.trials);
    if(T.downloadCsv) T.downloadCsv('变压器与输电-测量数据.csv',lines);
    if(els&&els.saveMsg) els.saveMsg.textContent='已导出「变压器与输电-测量数据.csv」（'+state.trials.length+' 组）。';
    return lines;
  }
  function saveRecord(){
    if(!els) return null;
    var r=calc(state.n1,state.n2,state.u1,state.p,state.r);
    if(!r) return null;
    var rec=recordOf(r);
    try{ if(window.LabNotebook&&window.LabNotebook.add) window.LabNotebook.add({lab:'物理',experiment:rec.experiment,summary:rec.summary}); }catch(e){ /* ignore */ }
    var bridgeOk=false;
    try{
      if(window.LabDataBridge&&window.LabDataBridge.record3D){
        window.LabDataBridge.record3D(rec.bridge);
        bridgeOk=true;
      }
    }catch(e){ bridgeOk=false; }
    if(els.saveMsg) els.saveMsg.textContent='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「变压器与输电」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
    return {record:rec,bridgeOk:bridgeOk};
  }

  function setRunLabel(txt){ if(els&&els.run) els.run.textContent=txt; }
  function stopRaf(){ if(raf){ cancelAnimationFrame(raf); raf=0; } lastTs=0; }
  function stopRun(){
    state.playing=false; api.state.playing=false;
    stopRaf();
  }
  function startRun(){
    state.playing=true; api.state.playing=true; lastTs=0; setRunLabel('⏸ 暂停演示');
    if(!raf) raf=requestAnimationFrame(tick);
  }
  function toggleRun(){
    if(state.playing){ stopRun(); setRunLabel('▶ 继续演示'); }
    else startRun();
  }
  function tick(ts){
    if(!state.playing||!isVisible()){ state.playing=false; raf=0; lastTs=0; setRunLabel('▶ 开始输电演示'); return; }
    if(!lastTs) lastTs=ts;
    var dt=Math.min(0.05,(ts-lastTs)/1000); lastTs=ts;
    state.phase=(state.phase+dt*0.42)%1; api.state.phase=state.phase;
    draw();
    if(state.playing) raf=requestAnimationFrame(tick);
  }
  function resetAll(){
    stopRun();
    state.n1=DEFAULT.n1; state.n2=DEFAULT.n2; state.u1=DEFAULT.u1; state.p=DEFAULT.p; state.r=DEFAULT.r; state.phase=0;
    syncFromState(); renderTrials(); setRunLabel('▶ 开始输电演示'); updateUi();
    if(els&&els.saveMsg) els.saveMsg.textContent='已复位：n₁=100 匝、n₂=1000 匝、U₁=220 V、P=50 kW、R线=10 Ω。';
  }

  function rrect(ctx,x,y,w,h,r){
    r=Math.min(r,w/2,h/2);
    ctx.beginPath();
    ctx.moveTo(x+r,y);
    ctx.arcTo(x+w,y,x+w,y+h,r);
    ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);
    ctx.arcTo(x,y,x+w,y,r);
    ctx.closePath();
  }
  function pill(ctx,text,cx,cy,color){
    ctx.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';
    var tw=ctx.measureText(text).width;
    var w=tw+22,h=24;
    var x=Math.max(8,Math.min(geom.w-w-8,cx-w/2));
    var y=Math.max(8,cy-h/2);
    ctx.fillStyle='rgba(8,17,28,.86)';
    rrect(ctx,x,y,w,h,12); ctx.fill();
    ctx.strokeStyle=color; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle=color; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(text,x+w/2,y+h/2+0.5);
  }
  function drawCoil(ctx,x,cy,halfH,turns,color){
    var n=Math.max(3,Math.min(10,Math.round(turns)));
    var step=(2*halfH)/(n-1);
    for(var i=0;i<n;i++){
      var y=cy-halfH+i*step;
      ctx.beginPath(); ctx.ellipse(x,y,7.5,step*0.36,0,0,Math.PI*2);
      ctx.strokeStyle=color; ctx.lineWidth=1.9; ctx.stroke();
    }
  }
  function zigzag(ctx,x0,x1,y,amp,n){
    var w=(x1-x0)/(n*2);
    ctx.beginPath(); ctx.moveTo(x0,y);
    for(var i=0;i<n;i++){
      ctx.lineTo(x0+w+(i*2)*w,y-amp);
      ctx.lineTo(x0+w+(i*2+1)*w,y+amp);
    }
    ctx.lineTo(x1,y); ctx.stroke();
  }
  function draw(){
    if(!els||!els.canvas||!fitCanvas) return;
    var cv=els.canvas;
    var size=fitCanvas(cv);
    var W=size.w,H=size.h;
    if(W<10||H<10) return;
    geom.w=W; geom.h=H;
    var ctx=cv.getContext('2d');
    var narrow=W<560;
    var r=calc(state.n1,state.n2,state.u1,state.p,state.r)||calc(DEFAULT.n1,DEFAULT.n2,DEFAULT.u1,DEFAULT.p,DEFAULT.r);
    var cy=H*(narrow?0.43:0.45);
    var srcX=W*(narrow?0.12:0.10);
    var sr=Math.max(19,Math.min(30,W*0.055));
    var coreX=W*(narrow?0.37:0.35);
    var coreW=narrow?11:15;
    var coreH=Math.min(H*0.42,narrow?116:142);
    var primaryX=coreX-coreW/2-11, secondaryX=coreX+coreW/2+11;
    var sx=secondaryX+14;
    var loadX=W*0.84;
    var wireTop=cy-28, wireBot=cy+28;
    var lineR=Math.max(12,loadX-sx-14);
    var lineX=sx+lineR*0.46;

    var bg=ctx.createLinearGradient(0,0,0,H);
    bg.addColorStop(0,'#08111d'); bg.addColorStop(1,'#0c1a2b');
    ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(140,180,220,.06)'; ctx.lineWidth=1;
    for(var gx0=30;gx0<W;gx0+=42){ ctx.beginPath(); ctx.moveTo(gx0,0); ctx.lineTo(gx0,H); ctx.stroke(); }
    for(var gy0=26;gy0<H;gy0+=42){ ctx.beginPath(); ctx.moveTo(0,gy0); ctx.lineTo(W,gy0); ctx.stroke(); }

    var eff=Math.max(0,Math.min(1,r.efficiency));
    var effColor=!r.feasible?'#ef6a6a':(eff>=0.85?'#5fd38d':(eff>=0.6?'#f2c14e':'#ff9f6b'));
    var lossColor=r.pLossKw/r.pKw>0.2?'#ef6a6a':(r.pLossKw/r.pKw>0.08?'#f2c14e':'#5fd38d');

    ctx.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textBaseline='alphabetic';

    ctx.beginPath(); ctx.arc(srcX,cy,sr,0,Math.PI*2);
    ctx.fillStyle='#0b1728'; ctx.fill(); ctx.strokeStyle='#7f97ae'; ctx.lineWidth=2; ctx.stroke();
    ctx.beginPath();
    for(var k=0;k<=30;k++){
      var a=k/30*Math.PI*2, xx=srcX+Math.sin(a)*sr*0.52, yy=cy-Math.sin(a*2)*sr*0.24;
      if(k===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy);
    }
    ctx.strokeStyle='#f2c14e'; ctx.lineWidth=2; ctx.stroke();
    ctx.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#dbe7f3'; ctx.textAlign='center';
    ctx.fillText('AC',srcX,cy+sr+18);
    ctx.fillStyle='#8fb0c8'; ctx.font='11px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText('U₁='+r.u1.toFixed(0)+' V',srcX,cy+sr+34);

    ctx.strokeStyle='#8fa3b8'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(srcX+sr,cy); ctx.lineTo(primaryX-9,cy); ctx.stroke();
    ctx.strokeStyle='rgba(242,193,78,.4)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(primaryX-9,cy-36); ctx.lineTo(primaryX-9,cy+36); ctx.stroke();

    var coilHalfH=Math.min(coreH*0.38,52);
    drawCoil(ctx,primaryX,cy,coilHalfH,3+state.n1/RANGE.n1Max*4,'#f2c14e');
    drawCoil(ctx,secondaryX,cy,coilHalfH,3+state.n2/RANGE.n2Max*6,'#5fd38d');
    ctx.fillStyle='#101c2b'; ctx.fillRect(coreX-coreW/2,cy-coreH/2,coreW,coreH);
    ctx.strokeStyle='#8fa3b8'; ctx.lineWidth=1.4; ctx.strokeRect(coreX-coreW/2,cy-coreH/2,coreW,coreH);
    ctx.strokeStyle='rgba(143,163,184,.45)'; ctx.lineWidth=1;
    for(var ly=cy-coreH/2+10;ly<cy+coreH/2;ly+=12){ ctx.beginPath(); ctx.moveTo(coreX-coreW/2,ly); ctx.lineTo(coreX+coreW/2,ly); ctx.stroke(); }

    ctx.textAlign='center'; ctx.fillStyle='#f2c14e'; ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText('n₁='+r.n1+' 匝',primaryX-(narrow?30:34),cy+coilHalfH+18);
    ctx.fillStyle='#5fd38d';
    ctx.fillText('n₂='+r.n2+' 匝',secondaryX+(narrow?34:40),cy+coilHalfH+18);
    ctx.fillStyle='#dbe7f3'; ctx.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(r.level+' '+r.ratioText,coreX,cy-coreH/2-14);

    ctx.strokeStyle='#8fa3b8'; ctx.lineWidth=2.2; ctx.lineJoin='round';
    ctx.beginPath(); ctx.moveTo(secondaryX+8,cy-coilHalfH*0.55); ctx.lineTo(sx,wireTop); ctx.lineTo(loadX-14,wireTop); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(secondaryX+8,cy+coilHalfH*0.55); ctx.lineTo(sx,wireBot); ctx.lineTo(loadX-14,wireBot); ctx.stroke();

    ctx.strokeStyle=lossColor; ctx.lineWidth=1.8;
    zigzag(ctx,lineX-22,lineX+22,wireTop,5,4);
    ctx.fillStyle=lossColor; ctx.textAlign='center'; ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText('R线='+r.r.toFixed(0)+' Ω',lineX,wireTop-14);
    ctx.fillStyle='#8fb0c8'; ctx.font='10px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText('P损='+r.pLossKw.toFixed(2)+' kW',lineX,wireTop+18);

    ctx.strokeStyle=r.feasible?'#7fe0d0':'#ef6a6a'; ctx.lineWidth=2.2;
    rrect(ctx,loadX,wireTop,Math.max(42,W-loadX-16),wireBot-wireTop,8); ctx.fillStyle=r.feasible?'rgba(18,42,58,.85)':'rgba(58,20,24,.85)'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle='#8fa3b8'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(loadX,wireTop+8); ctx.lineTo(loadX,wireTop); ctx.lineTo(loadX+26,wireTop); ctx.moveTo(loadX,wireBot-8); ctx.lineTo(loadX,wireBot); ctx.lineTo(loadX+26,wireBot); ctx.stroke();
    ctx.fillStyle=r.feasible?'#dbe7f3':'#ffb4b4'; ctx.textAlign='center'; ctx.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText('用户负载',loadX+Math.max(22,(W-loadX-16)/2),cy-2);
    ctx.font='10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle=r.feasible?'#9fe8d8':'#ff9c9c';
    ctx.fillText('U用='+(r.uUse>0?r.uUse.toFixed(0):'不足')+' V',loadX+Math.max(22,(W-loadX-16)/2),cy+14);

    var wireLen=Math.max(20,loadX-14-sx);
    var dotCount=narrow?4:6;
    for(var d=0;d<dotCount;d++){
      var tt=(state.phase+d/dotCount)%1;
      var dx=sx+tt*wireLen;
      var dy=wireTop-10;
      ctx.beginPath(); ctx.arc(dx,dy,2.8,0,Math.PI*2); ctx.fillStyle=r.feasible?'#8cc4ff':'#ef6a6a'; ctx.fill();
      var dx2=sx+tt*wireLen, dy2=wireBot+10;
      ctx.beginPath(); ctx.arc(dx2,dy2,2.8,0,Math.PI*2); ctx.fillStyle=r.feasible?'#8cc4ff':'#ef6a6a'; ctx.fill();
    }
    ctx.font='10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8fb0c8'; ctx.textAlign='center';
    ctx.fillText('I = '+r.i.toFixed(2)+' A',sx+wireLen/2,wireTop-26);

    pill(ctx,'输电效率 η = '+(r.feasible?r.efficiencyPct.toFixed(1)+'%':'供电不足'),narrow?W*0.34:W*0.30,34,effColor);
    pill(ctx,'线损 '+r.pLossKw.toFixed(2)+' kW · '+r.lossPct.toFixed(1)+'%',narrow?W*0.34:W*0.30,66,lossColor);

    ctx.font='11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#6f859c'; ctx.textAlign='center';
    ctx.fillText(narrow?'交流供电 · 理想变压器 · 高压输电减小线损':'交流电源 → 理想变压器 → 输电线（R线）→ 用户端负载；研究 U₁/U₂ = n₁/n₂ 与 P损 = I²R线',W/2,H-14);
  }

  function bind(){
    cacheEls();
    if(!els.canvas) return;
    if(els.n1) els.n1.addEventListener('input',function(){ state.n1=parseInt(els.n1.value,10)||DEFAULT.n1; updateUi(); });
    if(els.n2) els.n2.addEventListener('input',function(){ state.n2=parseInt(els.n2.value,10)||DEFAULT.n2; updateUi(); });
    if(els.u1) els.u1.addEventListener('input',function(){ state.u1=parseFloat(els.u1.value)||DEFAULT.u1; updateUi(); });
    if(els.p) els.p.addEventListener('input',function(){ state.p=parseFloat(els.p.value)||DEFAULT.p; updateUi(); });
    if(els.r) els.r.addEventListener('input',function(){ state.r=parseFloat(els.r.value)||DEFAULT.r; updateUi(); });
    if(els.run) els.run.addEventListener('click',toggleRun);
    if(els.reset) els.reset.addEventListener('click',resetAll);
    if(els.save) els.save.addEventListener('click',saveRecord);
    if(els.record) els.record.addEventListener('click',addTrial);
    if(els.csv) els.csv.addEventListener('click',exportCsv);
    window.addEventListener('resize',function(){ if(isVisible()) draw(); });
    syncFromState();
    renderTrials();
  }

  api.onShow=function(){ state.visible=true; api.state.visible=true; updateUi(); };
  api.onHide=function(){ state.visible=false; api.state.visible=false; stopRun(); setRunLabel('▶ 开始输电演示'); };
  api.draw=draw;
  api.startRun=startRun;
  api.stopRun=stopRun;
  api.resetAll=resetAll;
  api.addTrial=addTrial;
  api.exportCsv=exportCsv;
  api.saveRecord=saveRecord;
  api.isVisible=isVisible;
  window.PhyTransformer=api;
  bind();
})();
