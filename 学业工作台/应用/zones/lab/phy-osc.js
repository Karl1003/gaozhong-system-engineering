(function(){
  'use strict';
  var T=(typeof window!=='undefined'&&window.LabTools)||{};
  var $=T.$||function(s,r){return (r||document).querySelector(s)};
  var VERSION='1.0.0';
  var C_LIGHT=3e8;
  var DEFAULT={L:200,C:200,U0:6,damp:false};
  var RANGE={LMin:10,LMax:500,LStep:10,CMin:20,CMax:1000,CStep:20,U0Min:1,U0Max:10,U0Step:1};
  var PHASE_LABELS={qmax:'q 最大 · i=0',imax:'i 最大 · q=0',exchange:'能量互换'};
  var PHASE_NAMES={qmax:'电荷最大',imax:'电流最大',exchange:'能量互换'};

  function clamp(v,a,b){ v=Number(v); if(!isFinite(v)) return a; return Math.max(a,Math.min(b,v)); }
  function fmt(v,d){ v=Number(v)||0; if(Math.abs(v)<Math.pow(10,-d-1)) v=0; return v.toFixed(d); }
  function bandOf(f){
    f=Number(f)||0;
    if(f>=526500&&f<=1606500) return '无线电波 · 中波';
    if(f>=2300000&&f<=26100000) return '无线电波 · 短波';
    if(f>=30000&&f<526500) return '无线电波 · 长波';
    return '无线电波';
  }
  function calc(LuH,CpF,U0,damp,phaseCycles){
    var L=Number(LuH), Cc=Number(CpF), U=Number(U0);
    if(!isFinite(L)||!isFinite(Cc)||!isFinite(U)||L<=0||Cc<=0||U<=0) return null;
    var cycles=Number(phaseCycles); if(!isFinite(cycles)) cycles=0; cycles=Math.max(0,cycles);
    var dampOn=!!damp;
    var Lh=L*1e-6, Cf=Cc*1e-12;
    var omega=1/Math.sqrt(Lh*Cf);
    var Tsec=2*Math.PI/omega, f=1/Tsec;
    var lambda=C_LIGHT/f;
    var Q0=Cf*U, Imax=Q0*omega;
    var E0=0.5*Cf*U*U;
    var Zc=Math.sqrt(Lh/Cf);
    var alpha=dampOn?0.16:0;
    var env=Math.exp(-alpha*cycles);
    var ang=2*Math.PI*cycles;
    var cosA=Math.cos(ang), sinA=Math.sin(ang);
    var q=Q0*env*cosA;
    var i=-(Q0/Tsec)*env*(2*Math.PI*sinA);
    if(Math.abs(i)<1e-18) i=0;
    var EC=0.5*q*q/Cf, EL=0.5*Lh*i*i;
    var ac=Math.abs(cosA), as=Math.abs(sinA);
    var phaseCode=ac>=0.965?'qmax':(as>=0.965?'imax':'exchange');
    var ECnJ=EC*1e9, ELnJ=EL*1e9, EtnJ=(EC+EL)*1e9;
    return {
      L:L,C:Cc,U0:U,damp:dampOn,Lh:Lh,Cf:Cf,omega:omega,T:Tsec,Tus:Tsec*1e6,f:f,fKHz:f/1000,lambda:lambda,
      Q0:Q0,Q0nC:Q0*1e9,Imax:Imax,ImaxmA:Imax*1e3,Zc:Zc,E0:E0,E0nJ:E0*1e9,
      cycles:cycles,phaseMod:cycles-Math.floor(cycles),alpha:alpha,env:env,q:q,qNc:q*1e9,i:i,iMa:i*1e3,
      EC:EC,EL:EL,ECnJ:ECnJ,ELnJ:ELnJ,EtnJ:EtnJ,Etot:EC+EL,
      phaseCode:phaseCode,phaseLabel:PHASE_LABELS[phaseCode],phaseName:PHASE_NAMES[phaseCode],band:bandOf(f)
    };
  }
  function stateText(r,started){
    if(!r) return '—';
    if(started===false&&r.cycles===0) return '开关断开：电容器已充电 q='+fmt(r.qNc,2)+' nC，电路中没有电流；点击「开始振荡」闭合开关，电场能开始转化为磁场能。';
    if(r.phaseCode==='qmax') return '此时电容器电荷量最大、电流为零：电场能最大、磁场能最小（为零），随后电容开始放电'+(r.damp?'；有阻尼时总能量已比初始值小。':'。');
    if(r.phaseCode==='imax') return '此时电容器电荷量为零、电流最大：磁场能最大、电场能最小，随后电感线圈给电容器反向充电。';
    return '电荷量 q 与电流 i 同时变化：电场能与磁场能正在相互转化，q 与 i 的相位相差 T/4。';
  }
  function formulaText(r){
    if(!r) return 'T = 2π√(LC)，f = 1/T，λ = c/f';
    return 'T = 2π√(LC) = '+fmt(r.Tus,3)+' μs；f = 1/T = '+fmt(r.fKHz,1)+' kHz；λ = c/f = '+fmt(r.lambda,1)+' m；Q₀ = C·U₀ = '+fmt(r.Q0nC,2)+' nC；Imax = Q₀ω = '+fmt(r.ImaxmA,1)+' mA';
  }
  function captionText(r){
    if(!r) return '—';
    return 'L='+r.L+' μH · C='+r.C+' pF · U₀='+fmt(r.U0,0)+' V · '+(r.damp?'有阻尼':'无阻尼（理想 LC）')+' · f='+fmt(r.fKHz,1)+' kHz（'+r.band+'）· T='+fmt(r.Tus,3)+' μs';
  }
  function conclusionText(r){
    if(!r) return '—';
    var energy=r.damp
      ?'有阻尼时振幅逐渐衰减、总能量减小：初始 E₀ = ½CU₀² = '+fmt(r.E0nJ,2)+' nJ，当前 E总 = '+fmt(r.EtnJ,2)+' nJ；'
      :'理想无阻尼时总能量 E₀ = ½CU₀² = '+fmt(r.E0nJ,2)+' nJ 保持不变；';
    return 'LC 回路中，电容器放电时电场能转化为磁场能，充电时磁场能转化为电场能；q 与 i 相位相差 T/4，电场能与磁场能都以 T/2 为周期变化。'+energy+'改变 L 或 C 可改变周期 T=2π√(LC)：本工况 f='+fmt(r.fKHz,1)+' kHz，真空波长 λ=c/f='+fmt(r.lambda,1)+' m（'+r.band+'）；要发射波长更短的电磁波，应减小 L 或 C 以提高频率。';
  }
  function recordOf(r){
    if(!r) return null;
    var experiment='电磁振荡 · 电磁波（f='+fmt(r.fKHz,1)+' kHz）';
    var summary='LC 振荡：L='+r.L+' μH；C='+r.C+' pF；U₀='+fmt(r.U0,0)+' V；'+(r.damp?'有阻尼':'无阻尼')+'；T='+fmt(r.Tus,3)+' μs；f='+fmt(r.fKHz,1)+' kHz；λ='+fmt(r.lambda,1)+' m；Imax='+fmt(r.ImaxmA,1)+' mA；E₀='+fmt(r.E0nJ,2)+' nJ；电场能与磁场能周期互换';
    return {
      lab:'物理',
      experiment:experiment,
      summary:summary,
      bridge:{source:'phy-osc',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}
    };
  }
  function trialOf(r,n){
    return {n:n,L:r.L,C:r.C,U0:r.U0,damp:r.damp,dampLabel:r.damp?'有阻尼':'无阻尼',Tus:r.Tus,fKHz:r.fKHz,lambda:r.lambda,ImaxmA:r.ImaxmA,E0nJ:r.E0nJ,phaseName:r.phaseName,phaseCode:r.phaseCode};
  }
  function csvOf(trials){
    var lines=['次数,电感L/μH,电容C/pF,初始电压U₀/V,阻尼,周期T/μs,频率f/kHz,真空波长λ/m,最大电流Imax/mA,初始能量E₀/nJ,相位状态'];
    (trials||[]).forEach(function(t){
      lines.push([t.n,t.L,t.C,Number(t.U0).toFixed(0),t.dampLabel,Number(t.Tus).toFixed(3),Number(t.fKHz).toFixed(1),Number(t.lambda).toFixed(0),Number(t.ImaxmA).toFixed(1),Number(t.E0nJ).toFixed(2),t.phaseName].join(','));
    });
    return lines;
  }

  var api={
    VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,C_LIGHT:C_LIGHT,PHASE_LABELS:PHASE_LABELS,PHASE_NAMES:PHASE_NAMES,
    clamp:clamp,bandOf:bandOf,calc:calc,stateText:stateText,formulaText:formulaText,captionText:captionText,
    conclusionText:conclusionText,recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,
    state:{L:DEFAULT.L,C:DEFAULT.C,U0:DEFAULT.U0,damp:DEFAULT.damp,playing:false,started:false,visible:false,cycles:0,phase:0,result:null,trials:[],dragging:false,msg:''}
  };
  if(typeof module!=='undefined'&&module.exports){ module.exports=api; }
  if(typeof window==='undefined'||typeof document==='undefined') return;

  var state=api.state;
  var els=null, geom={w:0,h:0,layout:null};
  var raf=0,lastTs=0,noteTimer=0,bound=false;

  function isVisible(){
    var wrap=document.getElementById('phy-osc');
    var view=document.getElementById('view-phy');
    return !!wrap && wrap.style.display!=='none' && !!view && view.classList.contains('on');
  }
  function cacheEls(){
    els={
      canvas:$('#ocCanvas'),L:$('#ocL'),C:$('#ocC'),U0:$('#ocU0'),damp:$('#ocDamp'),
      LVal:$('#ocLVal'),CVal:$('#ocCVal'),U0Val:$('#ocU0Val'),statePill:$('#ocState'),
      mT:$('#ocMT'),mF:$('#ocMF'),mLambda:$('#ocMLambda'),mImax:$('#ocMImax'),
      mQ:$('#ocMQ'),mI:$('#ocMI'),mEC:$('#ocMEC'),mEL:$('#ocMEL'),mET:$('#ocMET'),
      caption:$('#ocCaption'),formula:$('#ocFormula'),conclusion:$('#ocConclusion'),warn:$('#ocWarn'),
      run:$('#ocRun'),reset:$('#ocReset'),save:$('#ocSave'),full:$('#ocFullLink'),toSpectrum:$('#ocToSpectrum'),
      saveMsg:$('#ocSaveMsg'),record:$('#ocRecord'),csv:$('#ocCsv'),rows:$('#ocRows'),count:$('#ocCount'),
      ruleRows:Array.prototype.slice.call(document.querySelectorAll('#phy-osc [data-osc-row]'))
    };
  }
  function setRunLabel(txt){ if(els&&els.run) els.run.textContent=txt; }
  function stopRaf(){ if(raf){ cancelAnimationFrame(raf); raf=0; } lastTs=0; }
  function stopRun(paused){
    state.playing=false; stopRaf();
    setRunLabel(paused?'▶ 继续振荡':'▶ 开始振荡');
  }
  function syncFromState(){
    if(!els) return;
    if(els.L) els.L.value=String(state.L);
    if(els.C) els.C.value=String(state.C);
    if(els.U0) els.U0.value=String(state.U0);
    if(els.damp) els.damp.checked=!!state.damp;
  }
  function updateUi(quick){
    if(!els) return;
    var r=calc(state.L,state.C,state.U0,state.damp,state.cycles);
    state.result=r; api.state.result=r;
    if(!r) return;
    if(els.LVal) els.LVal.textContent=r.L+' μH';
    if(els.CVal) els.CVal.textContent=r.C+' pF';
    if(els.U0Val) els.U0Val.textContent=fmt(r.U0,0)+' V';
    if(els.statePill) els.statePill.textContent=(!state.started&&state.cycles<=0.0001)?'待起振':r.phaseLabel;
    if(els.mT) els.mT.textContent=fmt(r.Tus,3)+' μs';
    if(els.mF) els.mF.textContent=fmt(r.fKHz,1)+' kHz';
    if(els.mLambda) els.mLambda.textContent=fmt(r.lambda,0)+' m';
    if(els.mImax) els.mImax.textContent=fmt(r.ImaxmA,1)+' mA';
    if(els.mQ) els.mQ.textContent=fmt(r.qNc,2)+' nC';
    if(els.mI) els.mI.textContent=fmt(r.iMa,2)+' mA';
    if(els.mEC) els.mEC.textContent=fmt(r.ECnJ,2)+' nJ';
    if(els.mEL) els.mEL.textContent=fmt(r.ELnJ,2)+' nJ';
    if(els.mET) els.mET.textContent=fmt(r.EtnJ,2)+' nJ';
    if(els.caption) els.caption.textContent=captionText(r);
    if(els.formula) els.formula.textContent=formulaText(r);
    if(els.conclusion) els.conclusion.textContent=conclusionText(r);
    if(els.warn) els.warn.textContent=state.msg||stateText(r,state.started);
    if(els.ruleRows) els.ruleRows.forEach(function(row){
      var on=row.getAttribute('data-osc-row')===r.phaseCode;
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
  function renderTrials(){
    if(!els||!els.rows) return;
    if(els.count) els.count.textContent=state.trials.length+' 组';
    if(!state.trials.length){
      els.rows.innerHTML='<tr><td colspan="11" class="note">点击“开始振荡”或在下方 q–t / i–t 图上拖动相位，再点击“记录一组数据”，可对比不同 L、C、U₀ 与阻尼下的周期、频率、波长和能量转换。</td></tr>';
      return;
    }
    els.rows.innerHTML=state.trials.map(function(t){
      return '<tr><td>'+t.n+'</td><td>'+t.L+'</td><td>'+t.C+'</td><td>'+Number(t.U0).toFixed(0)+'</td><td>'+t.dampLabel+'</td><td>'+Number(t.Tus).toFixed(3)+'</td><td>'+Number(t.fKHz).toFixed(1)+'</td><td>'+Number(t.lambda).toFixed(0)+'</td><td>'+Number(t.ImaxmA).toFixed(1)+'</td><td>'+Number(t.E0nJ).toFixed(2)+'</td><td>'+t.phaseName+'</td></tr>';
    }).join('');
  }
  function addTrial(){
    var r=calc(state.L,state.C,state.U0,state.damp,state.cycles);
    if(!r) return null;
    var tr=trialOf(r,state.trials.length+1);
    state.trials.push(tr); renderTrials();
    if(els&&els.saveMsg) els.saveMsg.textContent='已记入测量表第 '+tr.n+' 组：t='+fmt(tr.Tus,3)+' μs / f='+fmt(tr.fKHz,1)+' kHz / λ='+fmt(tr.lambda,0)+' m / '+tr.phaseName+'。';
    return tr;
  }
  function exportCsv(){
    if(els&&!state.trials.length) addTrial();
    var lines=csvOf(state.trials);
    if(T.downloadCsv) T.downloadCsv('电磁振荡-测量数据.csv',lines);
    if(els&&els.saveMsg) els.saveMsg.textContent='已导出「电磁振荡-测量数据.csv」（'+state.trials.length+' 组）。';
    return lines;
  }
  function saveRecord(){
    if(!els) return null;
    var r=calc(state.L,state.C,state.U0,state.damp,state.cycles);
    if(!r) return null;
    var rec=recordOf(r);
    try{ if(window.LabNotebook&&window.LabNotebook.add) window.LabNotebook.add({lab:'物理',experiment:rec.experiment,summary:rec.summary}); }catch(e){  }
    var bridgeOk=false;
    try{ if(window.LabDataBridge&&window.LabDataBridge.record3D){ window.LabDataBridge.record3D(rec.bridge); bridgeOk=true; } }catch(e){ bridgeOk=false; }
    if(els.saveMsg) els.saveMsg.textContent='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「电磁振荡」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
    return {record:rec,bridgeOk:bridgeOk};
  }
  function consumeIncoming(){
    var WL=window.LabWaveLink; if(!WL) return;
    var p=WL.take('osc'); if(!p) return;
    var plan=WL.planOsc(p.f); if(!plan) return;
    state.L=plan.L; state.C=plan.C; state.playing=false; state.started=true; state.dragging=false;
    state.cycles=0; state.phase=0;
    state.msg='已从「'+(WL.SOURCE_LABELS[p.from]||p.from)+'」带入 f='+WL.fmtFreq(p.f)+'：'+plan.note+'。';
    syncFromState(); updateUi();
    if(WL.pulse) WL.pulse(els.statePill);
  }
  function sendToSpectrum(){
    var r=calc(state.L,state.C,state.U0,state.damp,state.cycles); if(!r) return;
    var WL=window.LabWaveLink, f=r.fKHz*1000;
    if(!WL){ location.href='物理演示.html#spectrum'; return; }
    var p=WL.make('osc','spectrum',f); if(!p) return;
    WL.store(p);
    state.msg='已发送振荡频率 f='+fmt(r.fKHz,1)+' kHz → 电磁波谱。';
    updateUi();
    var b=document.querySelector('.subtab[data-phy="spectrum"]');
    if(b) b.click(); else location.href='物理演示.html#spectrum';
  }
  function resetAll(){
    stopRun(false);
    state.L=DEFAULT.L; state.C=DEFAULT.C; state.U0=DEFAULT.U0; state.damp=DEFAULT.damp;
    state.cycles=0; state.phase=0; state.started=false; state.dragging=false; state.msg='';
    syncFromState();
    if(els&&els.saveMsg) els.saveMsg.textContent='已复位到初始工况（L=200 μH、C=200 pF、U₀=6 V、无阻尼、开关断开待起振）。';
    updateUi();
  }
  function animPeriod(r){
    var Tref=1.256637e-3;
    return clamp(2.4*Math.pow(r.T/Tref,0.38),1.0,4.5);
  }
  function startRun(){
    state.started=true; state.msg=''; state.playing=true; lastTs=0;
    setRunLabel('⏸ 暂停振荡');
    updateUi(true);
    if(!raf) raf=requestAnimationFrame(tick);
  }
  function tick(ts){
    if(!state.playing) return;
    var dt=lastTs?Math.min(0.05,(ts-lastTs)/1000):0.016; lastTs=ts;
    var r=state.result||calc(state.L,state.C,state.U0,state.damp,state.cycles);
    if(!r) return;
    state.cycles+=dt/animPeriod(r);
    state.phase=state.cycles-Math.floor(state.cycles);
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
  function pillRight(ctx,text,xRight,y,color){
    ctx.font='600 10px "Segoe UI","Microsoft YaHei",sans-serif';
    var tw=ctx.measureText(text).width, w=tw+16, h=20;
    var x=Math.max(4,xRight-w), yy=y-h/2;
    ctx.fillStyle='rgba(8,17,28,.9)'; rrect(ctx,x,yy,w,h,10); ctx.fill();
    ctx.strokeStyle=color; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle=color; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(text,x+w/2,yy+h/2+0.5);
    ctx.textBaseline='alphabetic';
  }
  function layoutFor(W,H){
    var narrow=W<640;
    if(narrow){
      var ch=Math.round(H*0.40), wh=Math.round(H*0.25);
      return {narrow:true,circuit:{x0:10,y0:10,x1:W-10,y1:10+ch},wave:{x0:10,y0:18+ch,x1:W-10,y1:18+ch+wh},graph:{x0:10,y0:26+ch+wh,x1:W-10,y1:H-8}};
    }
    var split=Math.round(H*0.67);
    return {narrow:false,circuit:{x0:14,y0:14,x1:Math.round(W*0.53),y1:split},wave:{x0:Math.round(W*0.55),y0:14,x1:W-14,y1:split},graph:{x0:14,y0:split+12,x1:W-14,y1:H-24}};
  }
  function loopPoint(pts,frac){
    var total=0, segs=[], i;
    for(i=0;i<pts.length-1;i++){
      var dx=pts[i+1][0]-pts[i][0], dy=pts[i+1][1]-pts[i][1], len=Math.sqrt(dx*dx+dy*dy);
      segs.push(len); total+=len;
    }
    var d=((frac%1)+1)%1*total;
    for(i=0;i<segs.length;i++){
      if(d<=segs[i]||i===segs.length-1){
        var t=segs[i]?clamp(d/segs[i],0,1):0;
        return [pts[i][0]+(pts[i+1][0]-pts[i][0])*t,pts[i][1]+(pts[i+1][1]-pts[i][1])*t];
      }
      d-=segs[i];
    }
    return pts[0];
  }
  function panelBg(ctx,R){
    rrect(ctx,R.x0,R.y0,R.x1-R.x0,R.y1-R.y0,14);
    ctx.fillStyle='rgba(10,22,38,.72)'; ctx.fill();
    ctx.strokeStyle='rgba(120,160,200,.32)'; ctx.lineWidth=1; ctx.stroke();
  }
  function drawBar(ctx,label,val,ratio,color,x0,x1,y,w,narrow){
    ctx.font='600 '+(narrow?9:10)+'px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.textAlign='left'; ctx.fillStyle='#cfe4ff'; ctx.fillText(label,x0,y+12);
    ctx.textAlign='right'; ctx.fillStyle=color; ctx.fillText(val,x1,y+12);
    var bx0=x0+(narrow?58:72), bx1=x1-(narrow?48:52), bw=Math.max(10,bx1-bx0);
    rrect(ctx,bx0,y+4,bw,8,4); ctx.fillStyle='rgba(120,150,185,.18)'; ctx.fill();
    var fw=bw*clamp(ratio,0,1);
    if(fw>0.5){ rrect(ctx,bx0,y+4,fw,8,Math.min(4,fw/2)); ctx.fillStyle=color; ctx.fill(); }
  }
  function drawCircuit(ctx,R,r,narrow){
    panelBg(ctx,R);
    var w=R.x1-R.x0;
    ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#d8e6f5';
    ctx.fillText('LC 振荡电路',R.x0+12,R.y0+17);
    ctx.font='10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='#9fb6c9';
    ctx.fillText('E总 = '+fmt(r.EtnJ,2)+' nJ',R.x1-12,R.y0+17);

    var barsH=narrow?42:48, barsTop=R.y1-barsH-2;
    var topY=R.y0+(narrow?30:38), botY=barsTop-(narrow?6:10), yC=(topY+botY)/2;
    var xL=R.x0+(narrow?48:68), xR=R.x0+w-(narrow?54:96);
    var engaged=state.started;

    ctx.strokeStyle='rgba(148,174,204,.82)'; ctx.lineWidth=1.7; ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(xL,topY); ctx.lineTo(xR,topY);
    ctx.moveTo(xL,botY); ctx.lineTo(xR,botY);
    ctx.moveTo(xL,topY); ctx.lineTo(xL,yC-6);
    ctx.moveTo(xL,yC+6); ctx.lineTo(xL,botY);
    ctx.moveTo(xR,topY); ctx.lineTo(xR,yC-18);
    ctx.moveTo(xR,yC+18); ctx.lineTo(xR,botY);
    ctx.stroke();

    var xSw=(xL+xR)/2, gap=10;
    ctx.strokeStyle='#8fa3b8'; ctx.lineWidth=1.7;
    ctx.beginPath(); ctx.moveTo(xSw-gap-1,topY); ctx.lineTo(xSw+gap+1,topY); ctx.stroke();
    if(engaged){
      ctx.strokeStyle='#a78bfa'; ctx.lineWidth=2.4;
      ctx.beginPath(); ctx.moveTo(xSw-gap,topY); ctx.lineTo(xSw+gap,topY); ctx.stroke();
    }else{
      ctx.strokeStyle='#cfd9e6'; ctx.lineWidth=2.2;
      ctx.beginPath(); ctx.moveTo(xSw-gap,topY); ctx.lineTo(xSw+gap-2,topY-(narrow?11:13)); ctx.stroke();
    }
    ctx.fillStyle='#0c1a2b'; ctx.strokeStyle='#b6c2d2'; ctx.lineWidth=1.4;
    [xSw-gap,xSw+gap].forEach(function(cx){ ctx.beginPath(); ctx.arc(cx,topY,2.8,0,Math.PI*2); ctx.fill(); ctx.stroke(); });

    var qRatio=clamp(Math.abs(r.qNc)/Math.max(r.Q0nC,1e-9),0,1);
    var topSign=r.q>=0?1:-1;
    var plateHW=narrow?13:17;
    var warm='255,157,107', cool='110,203,255';
    var topCol=topSign>0?warm:cool, botCol=topSign>0?cool:warm;
    var pa=(0.35+0.65*qRatio).toFixed(2);
    ctx.save(); ctx.shadowColor=topSign>0?'#ff9d6b':'#6ecbff'; ctx.shadowBlur=4+10*qRatio;
    ctx.lineWidth=3.2; ctx.lineCap='round';
    ctx.strokeStyle='rgba('+topCol+','+pa+')';
    ctx.beginPath(); ctx.moveTo(xL-plateHW,yC-6); ctx.lineTo(xL+plateHW,yC-6); ctx.stroke();
    ctx.strokeStyle='rgba('+botCol+','+pa+')';
    ctx.beginPath(); ctx.moveTo(xL-plateHW,yC+6); ctx.lineTo(xL+plateHW,yC+6); ctx.stroke();
    ctx.restore();
    if(qRatio>0.08){
      ctx.font='700 '+(narrow?11:12)+'px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.textAlign='right'; ctx.textBaseline='middle';
      ctx.fillStyle='rgba('+topCol+',1)'; ctx.fillText(topSign>0?'+':'−',xL-plateHW-5,yC-5);
      ctx.fillStyle='rgba('+botCol+',1)'; ctx.fillText(topSign>0?'−':'+',xL-plateHW-5,yC+7);
      ctx.textBaseline='alphabetic';
    }
    var fieldAlpha=(0.12+0.68*qRatio).toFixed(2);
    ctx.save(); ctx.setLineDash([2,2]); ctx.strokeStyle='rgba(255,214,140,'+fieldAlpha+')'; ctx.lineWidth=1.2;
    for(var fi=-1;fi<=1;fi++){
      ctx.beginPath(); ctx.moveTo(xL+fi*8,yC-3.5); ctx.lineTo(xL+fi*8,yC+3.5); ctx.stroke();
    }
    ctx.restore();
    if(qRatio>0.05) arrowHead(ctx,xL,yC+topSign*1.5,topSign>0?Math.PI/2:-Math.PI/2,3.4,'rgba(255,214,140,'+Math.min(1,0.3+0.65*qRatio).toFixed(2)+')');
    ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#fbbf24';
    ctx.fillText('C',xL+plateHW+8,yC-(narrow?10:12));

    var iRatio=clamp(Math.abs(r.iMa)/Math.max(r.ImaxmA,1e-9),0,1);
    var span=Math.min(narrow?56:72,(botY-topY)-14);
    var seg=span/4;
    ctx.save();
    if(iRatio>0.05){ ctx.shadowColor='#22d3ee'; ctx.shadowBlur=5+12*iRatio; }
    for(var k=0;k<4;k++){
      var cyk=yC-span/2+(k+0.5)*seg;
      ctx.beginPath(); ctx.arc(xR,cyk,seg*0.5,-Math.PI/2,Math.PI/2);
      ctx.strokeStyle=iRatio>0.1?'rgba(251,191,36,'+(0.68+0.32*iRatio).toFixed(2)+')':'rgba(251,191,36,.72)';
      ctx.lineWidth=narrow?1.8:2; ctx.stroke();
    }
    ctx.restore();
    ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#fbbf24';
    ctx.fillText('L',xR+seg*0.5+8,yC+3);

    var pts=[[xL,topY],[xR,topY],[xR,botY],[xL,botY],[xL,topY]];
    if(engaged&&iRatio>0.04){
      var nd=9, dir=r.i>=0?1:-1;
      for(var di=0;di<nd;di++){
        var frac=((di/nd+dir*state.cycles*4.5)%1+1)%1;
        var dp=loopPoint(pts,frac);
        ctx.beginPath(); ctx.arc(dp[0],dp[1],narrow?2.1:2.5,0,Math.PI*2);
        ctx.fillStyle='rgba(34,211,238,'+(0.22+0.78*iRatio).toFixed(2)+')'; ctx.fill();
      }
    }

    var E0=Math.max(r.E0nJ,1e-9);
    drawBar(ctx,'电场能 E_C',fmt(r.ECnJ,2)+' nJ',r.ECnJ/E0,'#fbbf24',R.x0+10,R.x1-10,barsTop,R.x1-R.x0-20,narrow);
    drawBar(ctx,'磁场能 E_L',fmt(r.ELnJ,2)+' nJ',r.ELnJ/E0,'#22d3ee',R.x0+10,R.x1-10,barsTop+(narrow?20:22),R.x1-R.x0-20,narrow);
  }

  function drawWave(ctx,R,r,narrow){
    panelBg(ctx,R);
    ctx.font='600 '+(narrow?10:11)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#d8e6f5';
    ctx.fillText(narrow?'电磁波 E⊥B⊥v':'电磁波 · E ⊥ B ⊥ v',R.x0+12,R.y0+17);
    ctx.font='10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='#9fb6c9';
    ctx.fillText('f='+fmt(r.fKHz,1)+' kHz',R.x1-12,R.y0+17);

    var xA=R.x0+(narrow?24:30), yTop=R.y0+(narrow?40:48), yBot=R.y1-(narrow?30:36), yMid=(yTop+yBot)/2;
    var radOn=state.started;
    var env=radOn?(r.damp?r.env:1):0;
    var qRatio=clamp(Math.abs(r.qNc)/Math.max(r.Q0nC,1e-9),0,1);
    var topSign=r.q>=0?1:-1;
    ctx.save();
    if(radOn){ ctx.shadowColor='#a78bfa'; ctx.shadowBlur=4+10*iRatioSafe(r); }
    ctx.strokeStyle='rgba(186,205,224,.86)'; ctx.lineWidth=2.4; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(xA,yTop); ctx.lineTo(xA,yMid); ctx.moveTo(xA,yMid); ctx.lineTo(xA,yBot); ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(xA,yMid,3.2,0,Math.PI*2); ctx.fillStyle='#cbd5e1'; ctx.fill();
    var tipR=narrow?5:6;
    if(radOn&&qRatio>0.08){
      ctx.save();
      ctx.fillStyle=topSign>0?'rgba(255,157,107,'+(0.35+0.65*qRatio).toFixed(2)+')':'rgba(110,203,255,'+(0.35+0.65*qRatio).toFixed(2)+')';
      ctx.shadowColor=topSign>0?'#ff9d6b':'#6ecbff'; ctx.shadowBlur=8+8*qRatio;
      ctx.beginPath(); ctx.arc(xA,yTop,tipR,0,Math.PI*2); ctx.fill();
      ctx.fillStyle=topSign>0?'rgba(110,203,255,'+(0.35+0.65*qRatio).toFixed(2)+')':'rgba(255,157,107,'+(0.35+0.65*qRatio).toFixed(2)+')';
      ctx.beginPath(); ctx.arc(xA,yBot,tipR,0,Math.PI*2); ctx.fill();
      ctx.restore();
      ctx.font='700 10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#ffe7d6';
      ctx.fillText(topSign>0?'+':'−',xA,yTop+1);
      ctx.fillStyle='#d6f0ff'; ctx.fillText(topSign>0?'−':'+',xA,yBot-3);
    }
    if(radOn){
      for(var ai=0;ai<3;ai++){
        var rr=16+ai*11+((state.cycles*14)%11);
        ctx.beginPath(); ctx.arc(xA,yMid,rr,-0.58,0.58);
        ctx.strokeStyle='rgba(167,139,250,'+((0.5-ai*0.13)*Math.max(0.15,env)).toFixed(2)+')'; ctx.lineWidth=1.6; ctx.stroke();
      }
    }

    var waveStart=xA+(narrow?36:44), waveEnd=R.x1-14, baseY=yMid+(narrow?3:5);
    var ampE=Math.min(narrow?27:37,(R.y1-R.y0)*0.20), ampB=ampE*0.52;
    ctx.strokeStyle='rgba(159,182,201,.45)'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(waveStart,baseY); ctx.lineTo(waveEnd+8,baseY); ctx.stroke();
    arrowHead(ctx,waveEnd+8,baseY,0,5,'rgba(159,182,201,.7)');
    ctx.save(); ctx.setLineDash([3,3]);
    ctx.strokeStyle='rgba(251,191,36,.42)'; ctx.beginPath(); ctx.moveTo(waveStart,baseY-ampE-5); ctx.lineTo(waveStart,baseY+ampE+5); ctx.stroke();
    ctx.strokeStyle='rgba(34,211,238,.42)'; ctx.beginPath(); ctx.moveTo(waveStart,baseY); ctx.lineTo(waveStart+ampB*0.62,baseY+ampB*0.42); ctx.stroke();
    ctx.restore();
    ctx.font='600 10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right';
    ctx.fillStyle='#fbbf24'; ctx.fillText('E',waveStart-5,baseY-ampE-3);
    ctx.textAlign='left'; ctx.fillStyle='#22d3ee'; ctx.fillText('B',waveStart+ampB*0.62+4,baseY+ampB*0.42+3);

    if(!radOn){
      ctx.font='10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='rgba(159,182,201,.78)';
      ctx.fillText('起振后天线辐射电磁波',(waveStart+waveEnd)/2,yMid+(narrow?2:4));
    }
    if(radOn){
      var nWaves=clamp(2.3*Math.pow(150/Math.max(r.lambda,1),0.42),1.6,4.6);
      var k=2*Math.PI*nWaves/Math.max(1,waveEnd-waveStart);
      var samples=40, bxPath=[], exPath=[], i;
      for(i=0;i<samples;i++){
        var px=waveStart+(waveEnd-waveStart)*i/(samples-1);
        var s=Math.sin(k*(px-waveStart)-2*Math.PI*state.cycles)*env;
        var ex=px, ey=baseY-ampE*s;
        var bx=px+ampB*0.62*s, by=baseY+ampB*0.42*s;
        exPath.push([ex,ey]); bxPath.push([bx,by]);
        var alphaE=0.18+0.62*Math.abs(s), alphaB=0.16+0.5*Math.abs(s);
        ctx.strokeStyle='rgba(251,191,36,'+alphaE.toFixed(2)+')'; ctx.lineWidth=1.1;
        ctx.beginPath(); ctx.moveTo(px,baseY); ctx.lineTo(ex,ey); ctx.stroke();
        ctx.strokeStyle='rgba(34,211,238,'+alphaB.toFixed(2)+')'; ctx.lineWidth=1.1;
        ctx.beginPath(); ctx.moveTo(px,baseY); ctx.lineTo(bx,by); ctx.stroke();
      }
      function strokePath(path,color){
        ctx.save(); ctx.shadowColor=color; ctx.shadowBlur=10; ctx.strokeStyle=color; ctx.lineWidth=2.2; ctx.lineJoin='round';
        ctx.beginPath(); path.forEach(function(p,idx){ if(idx===0) ctx.moveTo(p[0],p[1]); else ctx.lineTo(p[0],p[1]); }); ctx.stroke(); ctx.restore();
      }
      strokePath(bxPath,'rgba(34,211,238,.92)');
      strokePath(exPath,'rgba(251,191,36,.95)');
    }
    ctx.font='600 9.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='#b6c2d2';
    ctx.fillText('v = c',waveEnd,baseY+(narrow?14:16));
    pillRight(ctx,'λ='+fmt(r.lambda,0)+' m · '+r.band,R.x1-10,R.y1-14,'#c4b5fd');
  }
  function iRatioSafe(r){ return clamp(Math.abs(r.iMa)/Math.max(r.ImaxmA,1e-9),0,1); }

  function drawGraph(ctx,R,r,narrow){
    panelBg(ctx,R);
    ctx.font='600 '+(narrow?9:10.5)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#d8e6f5';
    ctx.fillText(narrow?'q–t / i–t（拖动可拨动相位）':'q–t 与 i–t（归一化 · 拖动可手动拨动相位）',R.x0+12,R.y0+15);
    ctx.font='10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right';
    ctx.fillStyle='#fbbf24'; ctx.fillText('q/Q₀',R.x1-58,R.y0+15);
    ctx.fillStyle='#22d3ee'; ctx.fillText('i/Imax',R.x1-10,R.y0+15);

    var left=R.x0+(narrow?28:34), right=R.x1-10, top=R.y0+(narrow?21:23), bottom=R.y1-(narrow?13:15);
    R.plot={x0:left,x1:right,y0:top,y1:bottom};
    var midY=(top+bottom)/2, amp=Math.max(8,(bottom-top)/2-4);
    ctx.strokeStyle='rgba(139,155,176,.25)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(left,midY); ctx.lineTo(right,midY); ctx.stroke();
    ctx.save(); ctx.setLineDash([3,3]);
    ctx.strokeStyle='rgba(139,155,176,.18)';
    [0.5,1,1.5].forEach(function(u){ var x=left+(u/2)*(right-left); ctx.beginPath(); ctx.moveTo(x,top); ctx.lineTo(x,bottom); ctx.stroke(); });
    ctx.restore();
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8b9bb0'; ctx.textAlign='center';
    [0,1,2].forEach(function(u){ var x=left+(u/2)*(right-left); ctx.fillText(u===0?'0':(u===1?'T':'2T'),x,bottom+11); });
    function curvePath(fn,color){
      ctx.beginPath();
      for(var i=0;i<=96;i++){
        var u=2*i/96, x=left+(right-left)*i/96, y=midY-amp*fn(2*Math.PI*u);
        if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.strokeStyle=color; ctx.lineWidth=1.8; ctx.lineJoin='round'; ctx.stroke();
    }
    curvePath(function(a){ return Math.cos(a); },'rgba(251,191,36,.92)');
    curvePath(function(a){ return -Math.sin(a); },'rgba(34,211,238,.92)');
    var uCur=clamp(state.cycles,0,2), xCur=left+(uCur/2)*(right-left);
    ctx.save(); ctx.setLineDash([4,3]);
    ctx.strokeStyle=state.dragging?'rgba(255,255,255,.9)':'rgba(255,255,255,.6)'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(xCur,top-2); ctx.lineTo(xCur,bottom+2); ctx.stroke(); ctx.restore();
    var yq=midY-amp*Math.cos(2*Math.PI*uCur), yi=midY+amp*Math.sin(2*Math.PI*uCur);
    [[xCur,yq,'#fbbf24'],[xCur,yi,'#22d3ee']].forEach(function(p){
      ctx.save(); ctx.shadowColor=p[2]; ctx.shadowBlur=8; ctx.beginPath(); ctx.arc(p[0],p[1],3.6,0,Math.PI*2);
      ctx.fillStyle=p[2]; ctx.fill(); ctx.restore();
    });
  }
  function drawFoot(ctx,W,H){
    ctx.font='9.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#6f859c'; ctx.textAlign='center';
    ctx.fillText('模型：q = Q₀·e^(−αN)·cos(2πN)，i = −Imax·e^(−αN)·sin(2πN)，无阻尼 α=0；T = 2π√(LC)，λ = c/f（c = 3×10⁸ m/s，真空）',W/2,H-8);
  }
  function drawBg(ctx,W,H){
    var bg=ctx.createLinearGradient(0,0,0,H); bg.addColorStop(0,'#08111d'); bg.addColorStop(1,'#0c1a2b');
    ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(140,180,220,.06)'; ctx.lineWidth=1;
    for(var gx=30;gx<W;gx+=42){ ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,H); ctx.stroke(); }
    for(var gy=26;gy<H;gy+=42){ ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(W,gy); ctx.stroke(); }
  }
  function draw(){
    if(!els||!els.canvas) return;
    var c=els.canvas, W=c.clientWidth||760, H=c.clientHeight||(W<640?500:390);
    var dpr=Math.min(2,window.devicePixelRatio||1);
    var pw=Math.max(1,Math.round(W*dpr)), ph=Math.max(1,Math.round(H*dpr));
    if(c.width!==pw||c.height!==ph){ c.width=pw; c.height=ph; }
    var ctx=c.getContext('2d'); if(!ctx) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    geom.w=W; geom.h=H;
    var L=layoutFor(W,H); geom.layout=L;
    var r=state.result||calc(state.L,state.C,state.U0,state.damp,state.cycles);
    if(!r) return;
    drawBg(ctx,W,H);
    drawCircuit(ctx,L.circuit,r,L.narrow);
    drawWave(ctx,L.wave,r,L.narrow);
    drawGraph(ctx,L.graph,r,L.narrow);
    if(!L.narrow) drawFoot(ctx,W,H);
  }
  function uFromPx(px){
    var L=geom.layout; if(!L||!L.graph||!L.graph.plot) return 0;
    var p=L.graph.plot;
    return clamp((px-p.x0)/Math.max(1,p.x1-p.x0)*2,0,2);
  }

  function bind(){
    if(bound) return; bound=true;
    cacheEls();
    if(!els.canvas) return;
    if(els.L) els.L.addEventListener('input',function(){ state.L=clamp(parseFloat(els.L.value)||DEFAULT.L,RANGE.LMin,RANGE.LMax); state.msg=''; updateUi(); });
    if(els.C) els.C.addEventListener('input',function(){ state.C=clamp(parseFloat(els.C.value)||DEFAULT.C,RANGE.CMin,RANGE.CMax); state.msg=''; updateUi(); });
    if(els.U0) els.U0.addEventListener('input',function(){ state.U0=clamp(parseFloat(els.U0.value)||DEFAULT.U0,RANGE.U0Min,RANGE.U0Max); state.msg=''; updateUi(); });
    if(els.damp) els.damp.addEventListener('change',function(){ state.damp=!!els.damp.checked; state.msg=''; updateUi(); });
    if(els.run) els.run.addEventListener('click',toggleRun);
    if(els.reset) els.reset.addEventListener('click',resetAll);
    if(els.save) els.save.addEventListener('click',saveRecord);
    if(els.toSpectrum) els.toSpectrum.addEventListener('click',function(e){ if(e&&e.preventDefault) e.preventDefault(); sendToSpectrum(); });
    if(els.record) els.record.addEventListener('click',addTrial);
    if(els.csv) els.csv.addEventListener('click',exportCsv);

    var drag=null;
    function localPos(ev){
      var rect=els.canvas.getBoundingClientRect();
      return {x:(ev.clientX-rect.left)*(geom.w/rect.width||1),y:(ev.clientY-rect.top)*(geom.h/rect.height||1)};
    }
    function onDown(ev){
      var L=geom.layout; if(!L||!L.graph||!L.graph.plot) return;
      var p=localPos(ev), g=L.graph;
      if(p.x<g.x0||p.x>g.x1||p.y<g.y0||p.y>g.y1) return;
      if(state.playing) stopRun(true);
      state.started=true; state.dragging=true; state.msg=''; drag={id:ev.pointerId};
      state.cycles=uFromPx(p.x); state.phase=state.cycles-Math.floor(state.cycles);
      if(!state.playing) setRunLabel('▶ 继续振荡');
      updateUi(true);
      try{ els.canvas.setPointerCapture(ev.pointerId); }catch(e){  }
      ev.preventDefault();
    }
    function onMove(ev){
      if(!state.dragging||!drag) return;
      var p=localPos(ev);
      state.cycles=uFromPx(p.x); state.phase=state.cycles-Math.floor(state.cycles);
      updateUi(true);
      ev.preventDefault();
    }
    function onUp(ev){
      if(!state.dragging) return;
      state.dragging=false; drag=null;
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

  api.onShow=function(){ state.visible=true; api.state.visible=true; updateUi(); consumeIncoming(); };
  api.onHide=function(){ state.visible=false; api.state.visible=false; if(state.playing) stopRun(true); state.msg=''; updateUi(); };
  api.consumeIncoming=consumeIncoming; api.sendToSpectrum=sendToSpectrum;
  api.draw=draw; api.startRun=startRun; api.stopRun=stopRun; api.toggleRun=toggleRun; api.resetAll=resetAll;
  api.addTrial=addTrial; api.exportCsv=exportCsv; api.saveRecord=saveRecord; api.isVisible=isVisible; api.uFromPx=uFromPx;
  window.PhyOsc=api;
  bind();
})();
