(function(){
  'use strict';
  var T=(typeof window!=='undefined'&&window.LabTools)||{};
  var $=T.$||function(s,r){return (r||document).querySelector(s)};
  var VERSION='1.0.0';
  var C_LIGHT=3e8;
  var VIS_CYCLES=12;
  var FM_MAX_DEV_KHZ=20;
  var TUNE_MIN=500,TUNE_MAX=1600,LOCK_EXACT=2,LOCK_NEAR=15;
  var DEFAULT={mode:'am',fc:990,fm:1000,depth:60,ft:990};
  var RANGE={fcMin:500,fcMax:1600,fcStep:10,fmMin:200,fmMax:4000,fmStep:100,depthMin:10,depthMax:100,depthStep:5,ftMin:500,ftMax:1600,ftStep:5};
  var MODE_LABELS={am:'调幅(AM)',fm:'调频(FM)'};
  var MODE_NAMES={am:'调幅',fm:'调频'};
  var TUNE_LABELS={exact:'谐振锁定',near:'轻微失谐',far:'失谐'};
  var TUNE_COLORS={exact:'#34d399',near:'#fbbf24',far:'#f87171'};

  function clamp(v,a,b){ v=Number(v); if(!isFinite(v)) return a; return Math.max(a,Math.min(b,v)); }
  function fmt(v,d){ v=Number(v)||0; if(Math.abs(v)<Math.pow(10,-d-1)) v=0; return v.toFixed(d); }
  function normPhase(v){ v=Number(v); if(!isFinite(v)) return 0; return ((v%1)+1)%1; }
  function bandOf(fcKHz){
    fcKHz=Number(fcKHz)||0;
    if(fcKHz>=526.5&&fcKHz<=1606.5) return '中波广播';
    if(fcKHz<526.5) return '长波';
    return '短波';
  }
  function modValue(mode,m,phase,cycles){
    phase=normPhase(phase); cycles=cycles||VIS_CYCLES;
    var ang=2*Math.PI*cycles*phase;
    var a=Math.sin(2*Math.PI*phase);
    if(mode==='am') return (1+m*a)*Math.cos(ang);
    var drawBeta=m*4;
    return Math.cos(ang-drawBeta*Math.cos(2*Math.PI*phase));
  }
  function demodValue(m,lockFactor,phase){
    phase=normPhase(phase);
    var clean=Math.sin(2*Math.PI*phase);
    var noise=Math.sin(2*Math.PI*7*phase);
    return clamp(lockFactor*clean+(1-lockFactor)*0.18*noise,-1,1);
  }
  function lockFactorOf(tuneErrKHz){ return 1/(1+Math.pow(tuneErrKHz/6,2)); }
  function tuneStateOf(tuneErrKHz){
    var e=Math.abs(tuneErrKHz);
    return e<=LOCK_EXACT?'exact':(e<=LOCK_NEAR?'near':'far');
  }
  function calc(mode,fcKHz,fmHz,depthPct,ftKHz,phase){
    mode=String(mode||'am').toLowerCase();
    if(mode!=='am'&&mode!=='fm') return null;
    var fc=Number(fcKHz), fm=Number(fmHz), depth=Number(depthPct), ft=Number(ftKHz);
    if(!isFinite(fc)||!isFinite(fm)||!isFinite(depth)||!isFinite(ft)) return null;
    if(fc<=0||fm<=0||depth<=0||depth>100||ft<=0) return null;
    var ph=normPhase(phase);
    var m=depth/100;
    var lambda=C_LIGHT/(fc*1000);
    var TcUs=1000/fc;
    var TaMs=1000/fm;
    var deltaFkHz=mode==='fm'?m*FM_MAX_DEV_KHZ:0;
    var deltaFHz=deltaFkHz*1000;
    var beta=deltaFHz/fm;
    var fmKHz=fm/1000;
    var bandwidthKHz=mode==='am'?2*fmKHz:2*(deltaFkHz+fmKHz);
    var tuneErrKHz=ft-fc;
    var absTuneErr=Math.abs(tuneErrKHz);
    var lockFactor=lockFactorOf(tuneErrKHz);
    var tuneCode=tuneStateOf(tuneErrKHz);
    var audioNorm=Math.sin(2*Math.PI*ph);
    var envNorm=mode==='am'?1+m*audioNorm:1;
    var modNorm=modValue(mode,m,ph,VIS_CYCLES);
    var demodNorm=demodValue(m,lockFactor,ph);
    return {
      mode:mode,modeLabel:MODE_LABELS[mode],modeName:MODE_NAMES[mode],
      fcKHz:fc,fcHz:fc*1000,fmHz:fm,fmKHz:fmKHz,depthPct:depth,depth:depth,m:m,
      lambda:lambda,TcUs:TcUs,TaMs:TaMs,band:bandOf(fc),
      deltaFkHz:deltaFkHz,deltaFHz:deltaFHz,beta:beta,bandwidthKHz:bandwidthKHz,
      ftKHz:ft,tuneErrKHz:tuneErrKHz,absTuneErr:absTuneErr,lockFactor:lockFactor,qualityPct:Math.round(lockFactor*100),
      tuneCode:tuneCode,tuneLabel:TUNE_LABELS[tuneCode],tuneColor:TUNE_COLORS[tuneCode],
      phase:ph,audioNorm:audioNorm,envNorm:envNorm,modNorm:modNorm,demodNorm:demodNorm,
      carrierCycles:VIS_CYCLES
    };
  }
  function stateText(r,started){
    if(!r) return '—';
    if(started===false) return '尚未发射：选择调制方式（AM 调幅 / FM 调频），点击「开始发射演示」——话筒把声音转成音频信号，调制器再把它加载到高频载波上。';
    if(r.tuneCode==='exact') return '接收端调谐频率 ft='+fmt(r.ftKHz,0)+' kHz 与载波频率 fc='+fmt(r.fcKHz,0)+' kHz 一致：调谐回路发生电谐振，'+(r.mode==='am'?'解调器取出调幅波的包络':'解调器跟踪瞬时频率变化')+'，扬声器还原 '+fmt(r.fmHz,0)+' Hz 音频。';
    if(r.tuneCode==='near') return '轻微失谐：ft 与 fc 相差 '+fmt(r.absTuneErr,1)+' kHz，调谐回路只接收到一部分'+(r.mode==='am'?'调幅波':'调频波')+'，解调输出减弱、声音变小；继续把游标拖到 '+fmt(r.fcKHz,0)+' kHz 刻度可锁定。';
    return '失谐：ft 与 fc 相差 '+fmt(r.absTuneErr,1)+' kHz，未发生电谐振，接收天线感应信号很弱，解调输出接近噪声；把调谐游标拖到 '+fmt(r.fcKHz,0)+' kHz 刻度或点击「自动调谐」。';
  }
  function formulaText(r){
    if(!r) return 'λ = c/f_c，f_t≈f_c 时电谐振解调输出音频';
    if(r.mode==='am'){
      return 'λ = c/f_c = '+fmt(r.lambda,1)+' m；T_载 = 1/f_c = '+fmt(r.TcUs,3)+' μs；AM：s(t) = A[1 + m·sin(2πf_m t)]·cos(2πf_c t)，m = '+fmt(r.m,2)+'，频带宽度 B = 2f_m = '+fmt(r.bandwidthKHz,1)+' kHz';
    }
    return 'λ = c/f_c = '+fmt(r.lambda,1)+' m；T_载 = 1/f_c = '+fmt(r.TcUs,3)+' μs；FM：f(t) = f_c + Δf·sin(2πf_m t)，Δf = '+fmt(r.deltaFkHz,1)+' kHz，β = Δf/f_m = '+fmt(r.beta,1)+'，近似带宽 B ≈ 2(Δf + f_m) = '+fmt(r.bandwidthKHz,1)+' kHz';
  }
  function captionText(r){
    if(!r) return '—';
    var mod=r.mode==='am'?('调幅深度 m='+fmt(r.depthPct,0)+'%'):('频偏 Δf='+fmt(r.deltaFkHz,1)+' kHz');
    return '调制方式='+r.modeLabel+' · 载波 fc='+fmt(r.fcKHz,0)+' kHz（λ='+fmt(r.lambda,0)+' m，'+r.band+'）· 音频 fm='+fmt(r.fmHz,0)+' Hz · '+mod+' · 调谐 ft='+fmt(r.ftKHz,0)+' kHz（'+r.tuneLabel+'）';
  }
  function conclusionText(r){
    if(!r) return '—';
    var how=r.mode==='am'?'使高频载波的振幅随音频信号变化（调幅 AM）':'使高频载波的频率随音频信号变化（调频 FM）';
    return '发射端：话筒把声音转成音频信号，调制器'+how+'，再通过开放电路（天线）向外辐射电磁波；接收端：接收天线与 LC 调谐回路在 f_t≈f_c 时发生电谐振完成选台，解调器从高频已调波中取出音频信号，扬声器发声。电磁波在真空中的速度 c=3×10⁸ m/s，λ=c/f_c；本工况 fc='+fmt(r.fcKHz,0)+' kHz → λ='+fmt(r.lambda,1)+' m（'+r.band+'），fm='+fmt(r.fmHz,0)+' Hz，'+r.tuneLabel+'（偏差 '+fmt(r.tuneErrKHz,1)+' kHz）。';
  }
  function recordOf(r){
    if(!r) return null;
    var experiment='无线电波的发射与接收（'+r.modeLabel+' · '+fmt(r.fcKHz,0)+' kHz）';
    var mod=r.mode==='am'?('m='+fmt(r.depthPct,0)+'%；B='+fmt(r.bandwidthKHz,1)+' kHz'):('Δf='+fmt(r.deltaFkHz,1)+' kHz；B≈'+fmt(r.bandwidthKHz,1)+' kHz');
    var summary='调制方式='+r.modeLabel+'；fc='+fmt(r.fcKHz,0)+' kHz；λ='+fmt(r.lambda,1)+' m；fm='+fmt(r.fmHz,0)+' Hz；'+mod+'；ft='+fmt(r.ftKHz,0)+' kHz；'+r.tuneLabel+'（偏差 '+fmt(r.tuneErrKHz,1)+' kHz）';
    return {
      lab:'物理',
      experiment:experiment,
      summary:summary,
      bridge:{source:'phy-comm',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}
    };
  }
  function trialOf(r,n){
    return {n:n,mode:r.mode,modeLabel:r.modeLabel,fcKHz:r.fcKHz,lambda:r.lambda,fmHz:r.fmHz,depthPct:r.depthPct,deltaFkHz:r.deltaFkHz,bandwidthKHz:r.bandwidthKHz,ftKHz:r.ftKHz,tuneErrKHz:r.tuneErrKHz,tuneCode:r.tuneCode,tuneLabel:r.tuneLabel};
  }
  function csvOf(trials){
    var lines=['次数,调制方式,载波频率fc/kHz,真空波长λ/m,音频频率fm/Hz,调制深度/%,频偏Δf/kHz,占用带宽/kHz,调谐频率ft/kHz,调谐偏差/kHz,接收状态'];
    (trials||[]).forEach(function(t){
      lines.push([t.n,t.modeLabel,Number(t.fcKHz).toFixed(0),Number(t.lambda).toFixed(0),Number(t.fmHz).toFixed(0),Number(t.depthPct).toFixed(0),t.mode==='fm'?Number(t.deltaFkHz).toFixed(1):'0',Number(t.bandwidthKHz).toFixed(1),Number(t.ftKHz).toFixed(0),Number(t.tuneErrKHz).toFixed(0),t.tuneLabel].join(','));
    });
    return lines;
  }
  function tuneFreqFromRatio(ratio){
    ratio=clamp(ratio,0,1);
    return Math.round((TUNE_MIN+ratio*(TUNE_MAX-TUNE_MIN))/RANGE.ftStep)*RANGE.ftStep;
  }

  var api={
    VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,C_LIGHT:C_LIGHT,VIS_CYCLES:VIS_CYCLES,FM_MAX_DEV_KHZ:FM_MAX_DEV_KHZ,TUNE_MIN:TUNE_MIN,TUNE_MAX:TUNE_MAX,LOCK_EXACT:LOCK_EXACT,LOCK_NEAR:LOCK_NEAR,
    MODE_LABELS:MODE_LABELS,TUNE_LABELS:TUNE_LABELS,clamp:clamp,bandOf:bandOf,modValue:modValue,demodValue:demodValue,lockFactorOf:lockFactorOf,tuneStateOf:tuneStateOf,
    calc:calc,stateText:stateText,formulaText:formulaText,captionText:captionText,conclusionText:conclusionText,recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,tuneFreqFromRatio:tuneFreqFromRatio,
    state:{mode:DEFAULT.mode,fc:DEFAULT.fc,fm:DEFAULT.fm,depth:DEFAULT.depth,ft:DEFAULT.ft,playing:false,started:false,visible:false,phase:0,result:null,trials:[],dragging:false,msg:''}
  };
  if(typeof module!=='undefined'&&module.exports){ module.exports=api; }
  if(typeof window==='undefined'||typeof document==='undefined') return;

  var state=api.state;
  var els=null, geom={w:0,h:0,layout:null};
  var raf=0,lastTs=0,noteTimer=0,bound=false;

  function isVisible(){
    var wrap=document.getElementById('phy-comm');
    var view=document.getElementById('view-phy');
    return !!wrap && wrap.style.display!=='none' && !!view && view.classList.contains('on');
  }
  function cacheEls(){
    els={
      canvas:$('#cmCanvas'),fc:$('#cmFc'),fm:$('#cmFm'),depth:$('#cmDepth'),ft:$('#cmFt'),
      fcVal:$('#cmFcVal'),fmVal:$('#cmFmVal'),depthVal:$('#cmDepthVal'),ftVal:$('#cmFtVal'),
      modeAm:$('#cmAm'),modeFm:$('#cmFmMode'),statePill:$('#cmState'),
      mFc:$('#cmMFc'),mLambda:$('#cmMLambda'),mFm:$('#cmMFm'),mDepth:$('#cmMDepth'),
      mTc:$('#cmMTc'),mDeltaF:$('#cmMDeltaF'),mBw:$('#cmMBw'),mTune:$('#cmMTune'),mQuality:$('#cmMQuality'),
      caption:$('#cmCaption'),formula:$('#cmFormula'),conclusion:$('#cmConclusion'),warn:$('#cmWarn'),
      run:$('#cmRun'),reset:$('#cmReset'),auto:$('#cmTuneAuto'),save:$('#cmSave'),full:$('#cmFullLink'),toSpectrum:$('#cmToSpectrum'),
      saveMsg:$('#cmSaveMsg'),record:$('#cmRecord'),csv:$('#cmCsv'),rows:$('#cmRows'),count:$('#cmCount'),
      ruleRows:Array.prototype.slice.call(document.querySelectorAll('#phy-comm [data-cm-row]'))
    };
  }
  function setRunLabel(txt){ if(els&&els.run) els.run.textContent=txt; }
  function stopRaf(){ if(raf){ cancelAnimationFrame(raf); raf=0; } lastTs=0; }
  function stopRun(paused){
    state.playing=false; stopRaf();
    setRunLabel(paused?'▶ 继续发射演示':'▶ 开始发射演示');
  }
  function syncFromState(){
    if(!els) return;
    if(els.fc) els.fc.value=String(state.fc);
    if(els.fm) els.fm.value=String(state.fm);
    if(els.depth) els.depth.value=String(state.depth);
    if(els.ft) els.ft.value=String(state.ft);
    if(els.modeAm&&els.modeFm){
      els.modeAm.classList.toggle('on',state.mode==='am'); els.modeFm.classList.toggle('on',state.mode==='fm');
      els.modeAm.setAttribute('aria-pressed',state.mode==='am'?'true':'false'); els.modeFm.setAttribute('aria-pressed',state.mode==='fm'?'true':'false');
    }
  }
  function updateUi(quick){
    if(!els) return;
    var r=calc(state.mode,state.fc,state.fm,state.depth,state.ft,state.phase);
    state.result=r; api.state.result=r;
    if(!r) return;
    if(els.fcVal) els.fcVal.textContent=fmt(r.fcKHz,0)+' kHz';
    if(els.fmVal) els.fmVal.textContent=fmt(r.fmHz,0)+' Hz';
    if(els.depthVal) els.depthVal.textContent=r.mode==='am'?fmt(r.depthPct,0)+'%（m='+fmt(r.m,2)+'）':'Δf='+fmt(r.deltaFkHz,1)+' kHz';
    if(els.ftVal) els.ftVal.textContent=fmt(r.ftKHz,0)+' kHz';
    if(els.statePill) els.statePill.textContent=!state.started?'待发射':r.tuneLabel;
    if(els.mFc) els.mFc.textContent=fmt(r.fcKHz,0)+' kHz';
    if(els.mLambda) els.mLambda.textContent=fmt(r.lambda,0)+' m';
    if(els.mFm) els.mFm.textContent=fmt(r.fmKHz,2)+' kHz';
    if(els.mDepth) els.mDepth.textContent=r.mode==='am'?('m='+fmt(r.m*100,0)+'%'):('Δf='+fmt(r.deltaFkHz,1)+' kHz');
    if(els.mTc) els.mTc.textContent=fmt(r.TcUs,3)+' μs';
    if(els.mDeltaF) els.mDeltaF.textContent=fmt(r.deltaFkHz,1)+' kHz';
    if(els.mBw) els.mBw.textContent=fmt(r.bandwidthKHz,1)+' kHz';
    if(els.mTune) els.mTune.textContent=(r.tuneErrKHz>0?'+':'')+fmt(r.tuneErrKHz,1)+' kHz';
    if(els.mQuality) els.mQuality.textContent=r.qualityPct+'%';
    if(els.caption) els.caption.textContent=captionText(r);
    if(els.formula) els.formula.textContent=formulaText(r);
    if(els.conclusion) els.conclusion.textContent=conclusionText(r);
    if(els.warn) els.warn.textContent=state.msg||stateText(r,state.started);
    if(els.ruleRows) els.ruleRows.forEach(function(row){
      var on=row.getAttribute('data-cm-row')===r.tuneCode;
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
  function blockText(r){
    if(r.mode==='am') return '调制器：调幅 AM · 调幅深度 m='+fmt(r.m,2)+' · 已调波包络随音频信号变化';
    return '调制器：调频 FM · 频偏 Δf='+fmt(r.deltaFkHz,1)+' kHz · 载波频率随音频信号变化，振幅不变';
  }
  function renderTrials(){
    if(!els||!els.rows) return;
    if(els.count) els.count.textContent=state.trials.length+' 组';
    if(!state.trials.length){
      els.rows.innerHTML='<tr><td colspan="11" class="note">点击“开始发射演示”，再拖动接收端调谐游标（或调谐滑杆）使 ft≈fc，然后点击“记录一组数据”，可对比 AM/FM、不同载波频率、音频频率与失谐程度下的波长、带宽和接收状态。</td></tr>';
      return;
    }
    els.rows.innerHTML=state.trials.map(function(t){
      return '<tr><td>'+t.n+'</td><td>'+t.modeLabel+'</td><td>'+Number(t.fcKHz).toFixed(0)+'</td><td>'+Number(t.lambda).toFixed(0)+'</td><td>'+Number(t.fmHz).toFixed(0)+'</td><td>'+Number(t.depthPct).toFixed(0)+'</td><td>'+(t.mode==='fm'?Number(t.deltaFkHz).toFixed(1):'0')+'</td><td>'+Number(t.bandwidthKHz).toFixed(1)+'</td><td>'+Number(t.ftKHz).toFixed(0)+'</td><td>'+Number(t.tuneErrKHz).toFixed(0)+'</td><td>'+t.tuneLabel+'</td></tr>';
    }).join('');
  }
  function addTrial(){
    var r=calc(state.mode,state.fc,state.fm,state.depth,state.ft,state.phase);
    if(!r) return null;
    var tr=trialOf(r,state.trials.length+1);
    state.trials.push(tr); renderTrials();
    if(els&&els.saveMsg) els.saveMsg.textContent='已记入测量表第 '+tr.n+' 组：'+tr.modeLabel+' / fc='+fmt(tr.fcKHz,0)+' kHz / λ='+fmt(tr.lambda,0)+' m / ft='+fmt(tr.ftKHz,0)+' kHz（'+tr.tuneLabel+'）。';
    return tr;
  }
  function exportCsv(){
    if(els&&!state.trials.length) addTrial();
    var lines=csvOf(state.trials);
    if(T.downloadCsv) T.downloadCsv('无线电发射与接收-测量数据.csv',lines);
    if(els&&els.saveMsg) els.saveMsg.textContent='已导出「无线电发射与接收-测量数据.csv」（'+state.trials.length+' 组）。';
    return lines;
  }
  function saveRecord(){
    if(!els) return null;
    var r=calc(state.mode,state.fc,state.fm,state.depth,state.ft,state.phase);
    if(!r) return null;
    var rec=recordOf(r);
    try{ if(window.LabNotebook&&window.LabNotebook.add) window.LabNotebook.add({lab:'物理',experiment:rec.experiment,summary:rec.summary}); }catch(e){  }
    var bridgeOk=false;
    try{ if(window.LabDataBridge&&window.LabDataBridge.record3D){ window.LabDataBridge.record3D(rec.bridge); bridgeOk=true; } }catch(e){ bridgeOk=false; }
    if(els.saveMsg) els.saveMsg.textContent='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「无线电发射与接收」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
    return {record:rec,bridgeOk:bridgeOk};
  }
  function resetAll(){
    stopRun(false);
    state.mode=DEFAULT.mode; state.fc=DEFAULT.fc; state.fm=DEFAULT.fm; state.depth=DEFAULT.depth; state.ft=DEFAULT.ft;
    state.phase=0; state.started=false; state.dragging=false; state.msg='';
    syncFromState();
    if(els&&els.saveMsg) els.saveMsg.textContent='已复位到初始工况（调幅 AM、fc=990 kHz、fm=1000 Hz、调制深度 60%、ft=990 kHz 谐振锁定）。';
    updateUi();
  }
  function setMode(mode){
    if(mode!=='am'&&mode!=='fm') return;
    if(state.mode===mode) return;
    state.mode=mode; state.msg=''; syncFromState(); updateUi();
  }
  function autoTune(){
    state.ft=state.fc; state.msg='已自动调谐：接收回路 ft=fc='+fmt(state.fc,0)+' kHz，发生电谐振。';
    syncFromState(); updateUi();
  }
  function consumeIncoming(){
    var WL=window.LabWaveLink; if(!WL) return;
    var p=WL.take('comm'); if(!p) return;
    var plan=WL.planComm(p.f); if(!plan) return;
    state.fc=plan.fc; state.ft=plan.fc; state.playing=false; state.started=true; state.dragging=false;
    state.msg='已从「'+(WL.SOURCE_LABELS[p.from]||p.from)+'」带入 f='+WL.fmtFreq(p.f)+'：'+plan.note+'。';
    syncFromState(); updateUi();
    if(WL.pulse) WL.pulse(els.statePill);
  }
  function sendToSpectrum(){
    var WL=window.LabWaveLink, f=state.fc*1000;
    if(!WL){ location.href='物理演示.html#spectrum'; return; }
    var p=WL.make('comm','spectrum',f); if(!p) return;
    WL.store(p);
    state.msg='已发送载波 fc='+fmt(state.fc,0)+' kHz → 电磁波谱。';
    updateUi();
    var b=document.querySelector('.subtab[data-phy="spectrum"]');
    if(b) b.click(); else location.href='物理演示.html#spectrum';
  }
  function startRun(){
    state.started=true; state.msg=''; state.playing=true; lastTs=0;
    setRunLabel('⏸ 暂停发射演示');
    updateUi(true);
    if(!raf) raf=requestAnimationFrame(tick);
  }
  function tick(ts){
    if(!state.playing) return;
    var dt=lastTs?Math.min(0.05,(ts-lastTs)/1000):0.016; lastTs=ts;
    state.phase=(state.phase+dt*0.28)%1;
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
  function linkArrow(ctx,x1,y1,x2,y2,color){
    ctx.save(); ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=1.4; ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    arrowHead(ctx,x2,y2,Math.atan2(y2-y1,x2-x1),4.5,color); ctx.restore();
  }
  function pill(ctx,text,x,y,color,align){
    ctx.font='600 10px "Segoe UI","Microsoft YaHei",sans-serif';
    var tw=ctx.measureText(text).width, w=tw+16, h=20;
    var xx=align==='center'?x-w/2:(align==='left'?x:x-w);
    var yy=y-h/2;
    ctx.fillStyle='rgba(8,17,28,.9)'; rrect(ctx,xx,yy,w,h,10); ctx.fill();
    ctx.strokeStyle=color; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle=color; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(text,xx+w/2,yy+h/2+0.5);
    ctx.textBaseline='alphabetic';
  }
  function panelBg(ctx,R){
    rrect(ctx,R.x0,R.y0,R.x1-R.x0,R.y1-R.y0,14);
    ctx.fillStyle='rgba(10,22,38,.72)'; ctx.fill();
    ctx.strokeStyle='rgba(120,160,200,.32)'; ctx.lineWidth=1; ctx.stroke();
  }
  function layoutFor(W,H){
    var narrow=W<640;
    if(narrow){
      return {narrow:true,tx:{x0:10,y0:10,x1:W-10,y1:190},rx:{x0:10,y0:198,x1:W-10,y1:388},scope:{x0:10,y0:396,x1:W-10,y1:H-8}};
    }
    var topY=Math.round(H*0.58), mid=Math.round(W*0.50);
    return {narrow:false,tx:{x0:14,y0:14,x1:mid-5,y1:topY},rx:{x0:mid+5,y0:14,x1:W-14,y1:topY},scope:{x0:14,y0:topY+10,x1:W-14,y1:H-22}};
  }

  function drawTx(ctx,R,r,narrow){
    panelBg(ctx,R);
    ctx.font='600 '+(narrow?10:11)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#d8e6f5';
    ctx.fillText(narrow?'发射端 · 调制与天线':'发射端 · 话筒 → 调制器 → 天线',R.x0+12,R.y0+17);
    var modeColor=r.mode==='am'?'#fbbf24':'#fb7185';
    pill(ctx,r.modeLabel,R.x1-10,R.y0+13,modeColor,'right');
    var top=R.y0+(narrow?28:34), bot=R.y1-(narrow?8:10), midY=(top+bot)/2;
    var W=R.x1-R.x0;
    var micX=R.x0+(narrow?32:40), modX0=R.x0+Math.round(W*(narrow?0.21:0.25)), modX1=R.x0+Math.round(W*(narrow?0.68:0.67)), antX=R.x1-(narrow?34:42);
    var amp=clamp(Math.abs(r.audioNorm),0.12,1), live=state.started?1:0.35;
    ctx.save();
    rrect(ctx,micX-6,midY-24,12,20,6); ctx.fillStyle='rgba(52,211,153,.2)'; ctx.fill();
    ctx.strokeStyle='rgba(52,211,153,.88)'; ctx.lineWidth=1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(micX,midY-14,narrow?10:11,0.15*Math.PI,0.85*Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(micX,midY-4); ctx.lineTo(micX,midY+10); ctx.moveTo(micX-7,midY+10); ctx.lineTo(micX+7,midY+10); ctx.stroke();
    ctx.restore();
    for(var s=-1;s<=1;s+=2){
      for(var k=0;k<3;k++){
        ctx.beginPath(); ctx.arc(micX,midY-14,(narrow?13:15)+k*4+((state.phase*5)%4),s>0?-0.5:Math.PI-0.5,s>0?0.5:Math.PI+0.5);
        ctx.strokeStyle='rgba(52,211,153,'+((0.16+0.34*amp)*live).toFixed(2)+')'; ctx.lineWidth=1.1; ctx.stroke();
      }
    }
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#9fb6c9';
    ctx.fillText('话筒',micX,midY+24);
    ctx.fillText(fmt(r.fmHz,0)+' Hz',micX,midY+35);
    linkArrow(ctx,micX+16,midY-10,modX0-4,midY-10,'rgba(52,211,153,.7)');
    rrect(ctx,modX0,top,modX1-modX0,bot-top,10);
    ctx.fillStyle='rgba(15,32,51,.9)'; ctx.fill(); ctx.strokeStyle='rgba(251,191,36,.45)'; ctx.stroke();
    ctx.textAlign='left'; ctx.fillStyle='#fbbf24'; ctx.font='600 '+(narrow?9.5:10.5)+'px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(r.mode==='am'?'调制器 · 调幅 AM':'调制器 · 调频 FM',modX0+9,top+16);
    ctx.fillStyle='#9fb6c9'; ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(r.mode==='am'?('m = '+fmt(r.m,2)+' · 包络随音频变'):('Δf = '+fmt(r.deltaFkHz,1)+' kHz · 频率随音频变'),modX0+9,top+29);
    var wx0=modX0+10, wx1=modX1-10, wy0=top+(narrow?44:46), wy1=bot-8, wmid=(wy0+wy1)/2, wamp=Math.max(5,(wy1-wy0)/2-4);
    ctx.strokeStyle='rgba(139,155,176,.22)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(wx0,wmid); ctx.lineTo(wx1,wmid); ctx.stroke();
    ctx.beginPath();
    for(var i=0;i<=90;i++){
      var u=i/90, pv=r.mode==='am'?((1+r.m*Math.sin(2*Math.PI*(u-state.phase)))*Math.cos(2*Math.PI*6*(u-state.phase))):Math.cos(2*Math.PI*6*(u-state.phase)-r.m*1.8*Math.cos(2*Math.PI*(u-state.phase)));
      var px=wx0+(wx1-wx0)*u, py=wmid-wamp*pv;
      if(i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.strokeStyle=modeColor; ctx.lineWidth=1.35; ctx.lineJoin='round'; ctx.stroke();
    ctx.font='8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='#9fb6c9';
    ctx.fillText('已调波',wx1,top+16);
    linkArrow(ctx,modX1+3,midY-8,antX-5,midY-8,'rgba(251,191,36,.7)');
    ctx.save();
    if(state.started) { ctx.shadowColor='#fbbf24'; ctx.shadowBlur=5+10*amp; }
    ctx.strokeStyle='rgba(220,235,250,.9)'; ctx.lineWidth=2.3; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(antX,top+2); ctx.lineTo(antX,bot-4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(antX-(narrow?8:10),bot-4); ctx.lineTo(antX+(narrow?8:10),bot-4); ctx.stroke();
    ctx.beginPath(); ctx.arc(antX,top+1,narrow?3:3.6,0,Math.PI*2); ctx.fillStyle=state.started?'#fbbf24':'#94a3b8'; ctx.fill();
    ctx.restore();
    if(state.started){
      for(var a=0;a<3;a++){
        var rr=13+a*9+((state.phase*30)%9);
        ctx.beginPath(); ctx.arc(antX,top+2,rr,-0.7,0.7);
        ctx.strokeStyle='rgba(251,191,36,'+(0.52-a*0.14).toFixed(2)+')'; ctx.lineWidth=1.5; ctx.stroke();
      }
    }
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#9fb6c9';
    ctx.fillText('发射天线',antX,midY+24);
    ctx.fillStyle='#fbbf24'; ctx.fillText(fmt(r.fcKHz,0)+' kHz',antX,bot-2);
    pill(ctx,'λ='+fmt(r.lambda,0)+' m · '+r.band,R.x1-10,R.y1-13,'#c4b5fd','right');
  }

  function drawDial(ctx,cx,cy,rad,r,rulerX0,rulerX1){
    ctx.save();
    ctx.beginPath(); ctx.arc(cx,cy,rad,0,Math.PI*2); ctx.fillStyle='rgba(12,28,44,.95)'; ctx.fill();
    ctx.strokeStyle='rgba(125,211,252,.5)'; ctx.lineWidth=1.5; ctx.stroke();
    for(var i=0;i<=8;i++){
      var ang=(-135+i*270/8)*Math.PI/180;
      ctx.beginPath(); ctx.moveTo(cx+Math.cos(ang)*(rad-7),cy+Math.sin(ang)*(rad-7)); ctx.lineTo(cx+Math.cos(ang)*(rad-3),cy+Math.sin(ang)*(rad-3));
      ctx.strokeStyle='rgba(159,182,201,.55)'; ctx.lineWidth=1; ctx.stroke();
    }
    var ratio=clamp((r.ftKHz-TUNE_MIN)/(TUNE_MAX-TUNE_MIN),0,1);
    var pAng=(-135+ratio*270)*Math.PI/180;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+Math.cos(pAng)*(rad-9),cy+Math.sin(pAng)*(rad-9)); ctx.strokeStyle='#22d3ee'; ctx.lineWidth=2.2; ctx.lineCap='round'; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx,cy,3,0,Math.PI*2); ctx.fillStyle='#22d3ee'; ctx.fill();
    ctx.restore();
  }
  function drawRx(ctx,R,r,narrow){
    panelBg(ctx,R);
    ctx.font='600 '+(narrow?10:11)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#d8e6f5';
    ctx.fillText(narrow?'接收端 · 调谐与解调':'接收端 · 调谐回路 → 解调器 → 扬声器',R.x0+12,R.y0+17);
    pill(ctx,r.tuneLabel,R.x1-10,R.y0+13,r.tuneColor,'right');
    var W=R.x1-R.x0;
    var rulerX0=R.x0+18, rulerX1=R.x1-18, rulerY=R.y1-(narrow?26:28);
    R.ruler={x0:rulerX0,x1:rulerX1,y:rulerY,rTop:R.y0+30};
    var midY=(R.y0+30+Math.min(rulerY-26,R.y1-20))/2+(narrow?2:4);
    var antX=R.x0+(narrow?25:32), dialX=R.x0+Math.round(W*(narrow?0.36:0.38)), dialY=midY-4, dialR=narrow?23:27;
    var spkX=R.x1-(narrow?30:36), spkY=midY-2;
    var lock=r.lockFactor;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(antX,midY-18); ctx.lineTo(antX,midY+14); ctx.strokeStyle='rgba(220,235,250,.85)'; ctx.lineWidth=2; ctx.lineCap='round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(antX-8,midY+14); ctx.lineTo(antX+8,midY+14); ctx.stroke();
    ctx.restore();
    if(state.started){
      for(var a=0;a<3;a++){
        var rr=11+a*8+((state.phase*24)%8);
        ctx.beginPath(); ctx.arc(antX,midY-18,rr,Math.PI-0.55,Math.PI+0.55);
        ctx.strokeStyle='rgba(34,211,238,'+((0.2+0.5*lock)*(0.75-a*0.15)).toFixed(2)+')'; ctx.lineWidth=1.4; ctx.stroke();
      }
    }
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#9fb6c9';
    ctx.fillText('接收天线',antX,midY+25);
    linkArrow(ctx,antX+13,midY-6,dialX-dialR-5,midY-6,'rgba(34,211,238,.6)');
    ctx.save();
    if(r.tuneCode==='exact'){ ctx.shadowColor='#34d399'; ctx.shadowBlur=6+8*lock; }
    drawDial(ctx,dialX,dialY,dialR,r);
    ctx.restore();
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#9fb6c9';
    ctx.fillText('调谐回路',dialX,dialY-dialR-7);
    ctx.font='600 9.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#22d3ee';
    ctx.fillText('f_t='+fmt(r.ftKHz,0)+' kHz',dialX,midY+28);
    linkArrow(ctx,dialX+dialR+5,midY-6,spkX-(narrow?24:28),midY-6,'rgba(251,191,36,.65)');
    ctx.font='600 9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#fbbf24';
    ctx.fillText('解调',(dialX+dialR+spkX-26)/2,midY-13);
    ctx.fillStyle='#9fb6c9'; ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillText('检波/解调',(dialX+dialR+spkX-26)/2,midY+25);
    var spkOn=state.started&&r.tuneCode!=='far';
    ctx.save();
    ctx.fillStyle=spkOn?'rgba(52,211,153,.85)':'rgba(120,140,160,.5)';
    rrect(ctx,spkX-11,spkY-10,8,20,2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(spkX-3,spkY-10); ctx.lineTo(spkX+9,spkY-21); ctx.lineTo(spkX+9,spkY+21); ctx.lineTo(spkX-3,spkY+10); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#9fb6c9';
    ctx.fillText('扬声器',spkX,midY+29);
    if(spkOn){
      for(var si=0;si<3;si++){
        ctx.beginPath(); ctx.arc(spkX+11,spkY,8+si*6+((state.phase*14)%6),-0.62,0.62);
        ctx.strokeStyle='rgba(52,211,153,'+((0.25+0.55*lock)*(0.8-si*0.18)).toFixed(2)+')'; ctx.lineWidth=1.4; ctx.stroke();
      }
    }
    ctx.save(); ctx.strokeStyle='rgba(159,182,201,.6)'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(rulerX0,rulerY); ctx.lineTo(rulerX1,rulerY); ctx.stroke();
    for(var ti=0;ti<=4;ti++){
      var tx=rulerX0+(rulerX1-rulerX0)*ti/4;
      ctx.beginPath(); ctx.moveTo(tx,rulerY-4); ctx.lineTo(tx,rulerY+4); ctx.strokeStyle='rgba(159,182,201,.45)'; ctx.lineWidth=1; ctx.stroke();
    }
    ctx.restore();
    ctx.font='8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#8b9bb0';
    ctx.fillText('调谐标尺 / kHz（拖动游标选台）',rulerX0,rulerY-10);
    ctx.textAlign='right'; ctx.fillText('500',rulerX0+18,rulerY-10);
    ctx.fillText('1600',rulerX1,rulerY-10);
    var fcX=rulerX0+(rulerX1-rulerX0)*clamp((r.fcKHz-TUNE_MIN)/(TUNE_MAX-TUNE_MIN),0,1);
    ctx.beginPath(); ctx.moveTo(fcX,rulerY-8); ctx.lineTo(fcX-4,rulerY-14); ctx.lineTo(fcX+4,rulerY-14); ctx.closePath(); ctx.fillStyle='#fbbf24'; ctx.fill();
    var ftX=rulerX0+(rulerX1-rulerX0)*clamp((r.ftKHz-TUNE_MIN)/(TUNE_MAX-TUNE_MIN),0,1);
    ctx.save(); if(lock>0.5){ ctx.shadowColor=r.tuneColor; ctx.shadowBlur=7; }
    ctx.strokeStyle=r.tuneColor; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(ftX,rulerY-8); ctx.lineTo(ftX,rulerY+10); ctx.stroke();
    ctx.beginPath(); ctx.arc(ftX,rulerY+11,3.5,0,Math.PI*2); ctx.fillStyle=r.tuneColor; ctx.fill(); ctx.restore();
    ctx.font='8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#fbbf24';
    ctx.fillText('fc',fcX,rulerY+18);
  }

  function drawScope(ctx,R,r,narrow){
    panelBg(ctx,R);
    ctx.font='600 '+(narrow?9:10.5)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#d8e6f5';
    ctx.fillText(narrow?'示波器 · 音频 / 已调波 / 解调':'示波器 · 音频信号 / 已调波 / 解调输出（同一时间轴 · 时基示意）',R.x0+12,R.y0+15);
    if(!narrow&&!state.started){
      ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='rgba(159,182,201,.78)';
      ctx.fillText('点击「开始发射演示」观察调制与传播',R.x1-12,R.y0+15);
    }
    var left=R.x0+(narrow?66:84), right=R.x1-10, top=R.y0+(narrow?20:22), bottom=R.y1-(narrow?8:10);
    R.plot={x0:left,x1:right,y0:top,y1:bottom};
    var laneH=(bottom-top)/3, laneGap=Math.max(4,laneH*0.12);
    var colors=['#34d399',r.mode==='am'?'#fbbf24':'#fb7185','#22d3ee'];
    var labels=['音频 a(t)','已调波 s(t)','解调输出'];
    var subs=['fm='+fmt(r.fmKHz,2)+' kHz',r.mode==='am'?('AM · m='+fmt(r.m,2)):('FM · Δf='+fmt(r.deltaFkHz,1)+' kHz'),r.tuneLabel];
    var xCur=left+(right-left)*state.phase;
    for(var li=0;li<3;li++){
      var y0=top+li*laneH, mid=y0+laneH/2, amp=Math.max(4,laneH/2-laneGap);
      ctx.fillStyle=li%2?'rgba(13,29,48,.45)':'rgba(9,21,36,.45)'; rrect(ctx,left,y0+1,right-left,laneH-2,6); ctx.fill();
      ctx.strokeStyle='rgba(139,155,176,.3)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(left,mid); ctx.lineTo(right,mid); ctx.stroke();
      ctx.font='600 '+(narrow?8.5:9.5)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle=colors[li];
      ctx.fillText(labels[li],left-6,mid-5);
      ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8b9bb0';
      ctx.fillText(subs[li],left-6,mid+11);
      ctx.beginPath();
      for(var i=0;i<=120;i++){
        var u=i/120, x=left+(right-left)*u, val;
        if(li===0) val=Math.sin(2*Math.PI*u);
        else if(li===1) val=modValue(r.mode,r.m,u,VIS_CYCLES);
        else val=demodValue(r.m,r.lockFactor,u);
        var y=mid-amp*val;
        if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.strokeStyle=colors[li]; ctx.lineWidth=1.45; ctx.lineJoin='round'; ctx.stroke();
      var vc=li===0?Math.sin(2*Math.PI*r.phase):(li===1?modValue(r.mode,r.m,r.phase,VIS_CYCLES):demodValue(r.m,r.lockFactor,r.phase));
      ctx.save(); ctx.shadowColor=colors[li]; ctx.shadowBlur=7; ctx.beginPath(); ctx.arc(xCur,mid-amp*vc,3,0,Math.PI*2); ctx.fillStyle=colors[li]; ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.setLineDash([4,3]); ctx.strokeStyle='rgba(255,255,255,.55)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(xCur,top); ctx.lineTo(xCur,bottom); ctx.stroke(); ctx.restore();
    ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#7f93aa';
    ctx.fillText('0',left,bottom+8);
    ctx.textAlign='right'; ctx.fillText('T_音 = '+fmt(r.TaMs,2)+' ms',right,bottom+8);
  }
  function drawFoot(ctx,W,H){
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#6f859c'; ctx.textAlign='center';
    ctx.fillText('模型：AM 调幅改变振幅 · FM 调频改变频率；λ=c/f_c；f_t≈f_c 时 LC 调谐回路电谐振并解调输出音频（载波与调频波形为示意压缩显示）',W/2,H-8);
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
    var c=els.canvas, W=c.clientWidth||766, H=c.clientHeight||(W<640?560:390);
    var dpr=Math.min(2,window.devicePixelRatio||1);
    var pw=Math.max(1,Math.round(W*dpr)), ph=Math.max(1,Math.round(H*dpr));
    if(c.width!==pw||c.height!==ph){ c.width=pw; c.height=ph; }
    var ctx=c.getContext('2d'); if(!ctx) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    geom.w=W; geom.h=H;
    var L=layoutFor(W,H); geom.layout=L;
    var r=state.result||calc(state.mode,state.fc,state.fm,state.depth,state.ft,state.phase);
    if(!r) return;
    drawBg(ctx,W,H);
    drawTx(ctx,L.tx,r,L.narrow);
    drawRx(ctx,L.rx,r,L.narrow);
    drawScope(ctx,L.scope,r,L.narrow);
    if(!L.narrow) drawFoot(ctx,W,H);
  }
  function tuneFromPx(px){
    var L=geom.layout;
    var range=L&&L.rx&&L.rx.ruler?L.rx.ruler:(L&&L.rx?L.rx:{x0:0,x1:100});
    return tuneFreqFromRatio((px-range.x0)/Math.max(1,range.x1-range.x0));
  }
  function dialFromPoint(px,py){
    var L=geom.layout; if(!L||!L.rx) return state.ft;
    var R=L.rx, W=R.x1-R.x0, antX=0, narrow=geom.w<640;
    var rulerY=R.y1-(narrow?26:28);
    var midY=(R.y0+30+Math.min(rulerY-26,R.y1-20))/2+(narrow?2:4);
    var dialX=R.x0+Math.round(W*(narrow?0.36:0.38)), dialY=midY-4;
    var ang=Math.atan2(py-dialY,px-dialX)*180/Math.PI+90;
    while(ang>180) ang-=360; while(ang<-180) ang+=360;
    ang=clamp(ang,-135,135);
    return tuneFreqFromRatio((ang+135)/270);
  }
  function hitDial(px,py){
    var L=geom.layout; if(!L||!L.rx) return false;
    var R=L.rx, W=R.x1-R.x0, narrow=geom.w<640;
    var rulerY=R.y1-(narrow?26:28);
    var midY=(R.y0+30+Math.min(rulerY-26,R.y1-20))/2+(narrow?2:4);
    var dialX=R.x0+Math.round(W*(narrow?0.36:0.38)), dialY=midY-4, rad=(narrow?23:27)+8;
    var dx=px-dialX, dy=py-dialY;
    return dx*dx+dy*dy<=rad*rad;
  }

  function bind(){
    if(bound) return; bound=true;
    cacheEls();
    if(!els.canvas) return;
    if(els.fc) els.fc.addEventListener('input',function(){ state.fc=clamp(parseFloat(els.fc.value)||DEFAULT.fc,RANGE.fcMin,RANGE.fcMax); state.msg=''; updateUi(); });
    if(els.fm) els.fm.addEventListener('input',function(){ state.fm=clamp(parseFloat(els.fm.value)||DEFAULT.fm,RANGE.fmMin,RANGE.fmMax); state.msg=''; updateUi(); });
    if(els.depth) els.depth.addEventListener('input',function(){ state.depth=clamp(parseFloat(els.depth.value)||DEFAULT.depth,RANGE.depthMin,RANGE.depthMax); state.msg=''; updateUi(); });
    if(els.ft) els.ft.addEventListener('input',function(){ state.ft=clamp(parseFloat(els.ft.value)||DEFAULT.ft,RANGE.ftMin,RANGE.ftMax); state.msg=''; updateUi(); });
    if(els.modeAm) els.modeAm.addEventListener('click',function(){ setMode('am'); });
    if(els.modeFm) els.modeFm.addEventListener('click',function(){ setMode('fm'); });
    if(els.run) els.run.addEventListener('click',toggleRun);
    if(els.reset) els.reset.addEventListener('click',resetAll);
    if(els.auto) els.auto.addEventListener('click',autoTune);
    if(els.save) els.save.addEventListener('click',saveRecord);
    if(els.toSpectrum) els.toSpectrum.addEventListener('click',function(e){ if(e&&e.preventDefault) e.preventDefault(); sendToSpectrum(); });
    if(els.record) els.record.addEventListener('click',addTrial);
    if(els.csv) els.csv.addEventListener('click',exportCsv);
    var drag=null;
    function localPos(ev){
      var rect=els.canvas.getBoundingClientRect();
      return {x:(ev.clientX-rect.left)*(geom.w/rect.width||1),y:(ev.clientY-rect.top)*(geom.h/rect.height||1)};
    }
    function inRuler(p){
      var L=geom.layout; if(!L||!L.rx||!L.rx.ruler) return false;
      var rg=L.rx.ruler;
      return p.x>=rg.x0-12 && p.x<=rg.x1+12 && p.y>=rg.y-24 && p.y<=rg.y+26;
    }
    function onDown(ev){
      var L=geom.layout; if(!L||!L.rx) return;
      var p=localPos(ev), isRuler=inRuler(p), isDial=hitDial(p.x,p.y);
      if(!isRuler&&!isDial) return;
      state.dragging=true; state.msg=''; drag={id:ev.pointerId,kind:isDial?'dial':'ruler'};
      state.ft=isDial?dialFromPoint(p.x,p.y):tuneFromPx(p.x);
      syncFromState(); updateUi(true);
      try{ els.canvas.setPointerCapture(ev.pointerId); }catch(e){  }
      ev.preventDefault();
    }
    function onMove(ev){
      if(!state.dragging||!drag) return;
      var p=localPos(ev);
      state.ft=drag.kind==='dial'?dialFromPoint(p.x,p.y):tuneFromPx(p.x);
      syncFromState(); updateUi(true);
      ev.preventDefault();
    }
    function onUp(ev){
      if(!state.dragging) return;
      state.dragging=false; drag=null; updateUi();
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
  api.draw=draw; api.startRun=startRun; api.stopRun=stopRun; api.toggleRun=toggleRun; api.resetAll=resetAll; api.setMode=setMode; api.autoTune=autoTune;
  api.addTrial=addTrial; api.exportCsv=exportCsv; api.saveRecord=saveRecord; api.isVisible=isVisible; api.tuneFromPx=tuneFromPx; api.dialFromPoint=dialFromPoint;
  window.PhyComm=api;
  bind();
})();
