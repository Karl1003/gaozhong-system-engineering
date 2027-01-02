(function(){
'use strict';
var VERSION='1.0.0';
var MODEL=window.PhyResonanceModel,DRAW=window.PhyResonanceDraw;
if(!MODEL||!DRAW) return;
var DEFAULT=MODEL.DEFAULT,RANGE=MODEL.RANGE,MODES=MODEL.MODES;
var SWEEP=28;
var state={mode:DEFAULT.mode,f:DEFAULT.f,R:DEFAULT.R,L:DEFAULT.L,C:DEFAULT.C,U:DEFAULT.U,visible:false,started:false,playing:false,dragging:false,clock:0,sweepDir:1,trials:[],msg:'',saveMsg:'',result:null};
var els=null,geom={w:0,h:0,layout:null},bound=false,raf=0,lastTs=0,noteTimer=0;
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function round1(v){ return Math.round(v*10)/10; }
function $(id){ return document.getElementById(id); }
function esc(v){ return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function cacheEls(){
  els={
    root:$('phy-resonance'),canvas:$('rsCanvas'),run:$('rsRun'),tune:$('rsTune'),reset:$('rsReset'),save:$('rsSave'),record:$('rsRecord'),csv:$('rsCsv'),
    state:$('rsState'),warn:$('rsWarn'),formula:$('rsFormula'),conclusion:$('rsConclusion'),caption:$('rsCaption'),count:$('rsCount'),rows:$('rsRows'),saveMsg:$('rsSaveMsg'),
    f:$('rsF'),R:$('rsR'),L:$('rsL'),C:$('rsC'),U:$('rsU'),
    fVal:$('rsFVal'),RVal:$('rsRVal'),LVal:$('rsLVal'),CVal:$('rsCVal'),UVal:$('rsUVal'),
    LRow:$('rsLRow'),CRow:$('rsCRow'),
    mPhase:$('rsMPhase'),mReact:$('rsMReact'),mZ:$('rsMZ'),mI:$('rsMI'),mPhi:$('rsMPhi'),mU:$('rsMU'),mF0:$('rsMF0'),mQ:$('rsMQ'),
    modeBtns:document.querySelectorAll('[data-rs-mode]'),rowEls:document.querySelectorAll('#phy-resonance [data-rs-row]')
  };
}
function resultNow(){ return MODEL.calcState(state); }
function isVisible(){ return !!(els&&els.root&&state.visible&&els.root.style.display!=='none'); }
function getLayout(){ return MODEL.layoutFor(geom.w||766,geom.h||390); }
function setRangeValue(el,v){ if(el&&document.activeElement!==el) el.value=String(v); }
function syncModeUi(){
  if(!els||!els.root) return;
  if(els.modeBtns) els.modeBtns.forEach(function(b){
    var on=b.getAttribute('data-rs-mode')===state.mode;
    b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
  });
  if(els.rowEls) els.rowEls.forEach(function(tr){ tr.classList.toggle('on',tr.getAttribute('data-rs-row')===state.mode); });
  var hasL=MODES[state.mode].hasL,hasC=MODES[state.mode].hasC;
  if(els.L){ els.L.disabled=!hasL; if(els.LRow) els.LRow.classList.toggle('rs-disabled',!hasL); }
  if(els.C){ els.C.disabled=!hasC; if(els.CRow) els.CRow.classList.toggle('rs-disabled',!hasC); }
  if(els.tune){ var onTune=state.mode==='rlc'; els.tune.disabled=!onTune; els.tune.setAttribute('aria-disabled',onTune?'false':'true'); }
}
function setRunLabel(){ if(els&&els.run) els.run.textContent=state.playing?'⏸ 暂停扫频':'▶ 自动扫频'; }
function syncFromState(){
  if(!els) return;
  setRangeValue(els.f,round1(state.f).toFixed(1));
  setRangeValue(els.R,state.R.toFixed(0));
  setRangeValue(els.L,state.L.toFixed(2));
  setRangeValue(els.C,state.C.toFixed(0));
  setRangeValue(els.U,state.U.toFixed(0));
  syncModeUi();
  setRunLabel();
}
function updateUi(quick){
  if(!els) return;
  var r=resultNow(); if(!r) return;
  state.result=r;
  if(els.state) els.state.textContent=MODEL.stateLabel(r,state.playing,state.started);
  if(els.warn) els.warn.textContent=state.msg||MODEL.stateText(r,state.started);
  if(els.fVal) els.fVal.textContent=MODEL.fmt(state.f,1)+' Hz';
  if(els.RVal) els.RVal.textContent=MODEL.fmt(state.R,1)+' Ω';
  if(els.LVal) els.LVal.textContent=MODEL.fmt(state.L,2)+' H';
  if(els.CVal) els.CVal.textContent=MODEL.fmt(state.C,0)+' μF';
  if(els.UVal) els.UVal.textContent=MODEL.fmt(state.U,1)+' V';
  if(els.mPhase) els.mPhase.textContent=r.phaseShort;
  if(els.mReact) els.mReact.textContent='XL '+(r.hasL?MODEL.fmt(r.XL,1)+' Ω':'—')+' · XC '+(r.hasC?MODEL.fmt(r.XC,1)+' Ω':'—');
  if(els.mZ) els.mZ.textContent=MODEL.fmt(r.Z,1)+' Ω';
  if(els.mI) els.mI.textContent=MODEL.fmt(r.I,3)+' A';
  if(els.mPhi) els.mPhi.textContent=MODEL.fmt(r.phi,1)+'°';
  if(els.mU) els.mU.textContent='UR '+MODEL.fmt(r.UR,1)+' · UL '+MODEL.fmt(r.UL,1)+' · UC '+MODEL.fmt(r.UC,1)+' V';
  if(els.mF0) els.mF0.textContent=MODEL.fmt(r.f0,1)+' Hz';
  if(els.mQ) els.mQ.textContent=MODEL.fmt(r.Q,2);
  if(els.formula) els.formula.textContent=MODEL.formulaOf(r);
  if(els.conclusion) els.conclusion.textContent=MODEL.conclusionText(r);
  if(els.caption) els.caption.textContent=MODEL.captionText(r);
  if(els.saveMsg) els.saveMsg.textContent=state.saveMsg||'保存后记录同时写入实验记录本与全真数据桥（来源「阻抗与谐振」· 电学平台工位）。';
  if(isVisible()) draw();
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
    els.rows.innerHTML='<tr><td colspan="9" class="note">调节频率与元件参数，再点击“记录一组数据”。可对比纯电阻、RL、RC 与 RLC 串联的感抗、容抗、阻抗、电流与相位；RLC 模式可点“调谐到 f₀”观察谐振。</td></tr>';
    return;
  }
  els.rows.innerHTML=state.trials.map(function(t){
    return '<tr><td>'+esc(t.n)+'</td><td>'+esc(t.modeLabel)+'</td><td>'+esc(t.fText)+'</td><td>'+esc(t.xlText)+'</td><td>'+esc(t.xcText)+'</td><td>'+esc(t.zText)+'</td><td>'+esc(t.iText)+'</td><td>'+esc(t.phaseText)+'</td><td class="note">'+esc(t.conclusion)+'</td></tr>';
  }).join('');
}
function addTrial(){
  var r=resultNow(); if(!r) return null;
  var tr=MODEL.trialOf(r,state.trials.length+1);
  state.trials.push(tr); renderTrials();
  state.saveMsg='已记入测量表第 '+tr.n+' 组：'+r.modeLabel+' · f='+MODEL.fmt(r.f,1)+' Hz · Z='+MODEL.fmt(r.Z,1)+' Ω · I='+MODEL.fmt(r.I,3)+' A · '+r.phaseShort+'。';
  updateUi(false);
  return tr;
}
function exportCsv(){
  if(!state.trials.length) addTrial();
  var lines=MODEL.csvOf(state.trials);
  if(window.LabTools&&window.LabTools.downloadCsv) window.LabTools.downloadCsv('阻抗与谐振-测量数据.csv',lines);
  state.saveMsg='已导出「阻抗与谐振-测量数据.csv」（'+state.trials.length+' 组）。';
  updateUi(false);
  return lines;
}
function saveRecord(){
  var r=resultNow(); if(!r) return null;
  var rec=MODEL.recordOf(r);
  try{ if(window.LabNotebook&&window.LabNotebook.add) window.LabNotebook.add({lab:'物理',experiment:rec.experiment,summary:rec.summary}); }catch(e){  }
  var bridgeOk=false;
  try{ if(window.LabDataBridge&&window.LabDataBridge.record3D){ window.LabDataBridge.record3D(rec.bridge); bridgeOk=true; } }catch(e){ bridgeOk=false; }
  state.saveMsg='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「阻抗与谐振」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
  updateUi(false);
  return {record:rec,bridgeOk:bridgeOk};
}
function setMode(mode){
  if(!MODES[mode]) return;
  if(state.mode===mode) return;
  state.mode=mode; state.started=true; state.playing=false; state.dragging=false; state.msg=''; state.sweepDir=1;
  state.saveMsg='已切换到「'+MODES[mode].label+'」模式：'+(mode==='r'?'纯电阻电路，XL=XC=0':mode==='rl'?'接入电感，观察感抗随频率增大':mode==='rc'?'接入电容，观察容抗随频率减小':'接入 L 与 C，观察串联谐振与相位反转')+'。';
  syncFromState(); updateUi(false);
}
function resetCurrent(){
  state.f=DEFAULT.f; state.R=DEFAULT.R; state.L=DEFAULT.L; state.C=DEFAULT.C; state.U=DEFAULT.U;
  state.started=false; state.playing=false; state.dragging=false; state.msg=''; state.sweepDir=1;
  state.saveMsg='已复位「'+MODES[state.mode].label+'」到初始工况。';
  syncFromState(); updateUi(false);
}
function tuneF0(){
  var r=resultNow(); if(!r||state.mode!=='rlc') return null;
  if(r.f0<RANGE.fMin||r.f0>RANGE.fMax){
    state.msg='当前 L、C 对应的谐振频率 '+MODEL.fmt(r.f0,1)+' Hz 超出扫频范围 5–250 Hz，请调整 L 或 C。';
    updateUi(false); return null;
  }
  state.f=round1(clamp(r.f0,RANGE.fMin,RANGE.fMax));
  state.started=true; state.playing=false; state.dragging=false; state.msg='';
  state.saveMsg='已调谐到 f₀≈'+MODEL.fmt(state.f,1)+' Hz：XL≈XC，X≈0，Z≈R，电流达到最大。';
  syncFromState(); updateUi(false);
  return state.f;
}
function primaryValue(){ return state.f; }
function sweepBounds(){ return {min:RANGE.fMin,max:RANGE.fMax}; }
function applyPrimaryValue(v){ state.f=round1(clamp(v,RANGE.fMin,RANGE.fMax)); }
function valueFromX(px){
  var L=geom.layout||getLayout();
  var frac=clamp((Number(px)-L.track.x)/Math.max(1,L.track.w),0,1);
  return RANGE.fMin+frac*(RANGE.fMax-RANGE.fMin);
}
function stopLoop(){ if(raf&&window.cancelAnimationFrame) window.cancelAnimationFrame(raf); raf=0; lastTs=0; }
function ensureLoop(){ if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(raf||!window.requestAnimationFrame||!isVisible()) return; raf=window.requestAnimationFrame(tick); }
function tick(ts){
  if(!isVisible()){ raf=0; lastTs=0; return; }
  if(!lastTs) lastTs=ts;
  var dt=Math.min(0.05,Math.max(0.001,(ts-lastTs)/1000)); lastTs=ts;
  state.clock+=dt;
  var r=resultNow();
  if(r){
    if(state.playing){
      var b=sweepBounds();
      var v=primaryValue()+state.sweepDir*SWEEP*dt;
      if(v>=b.max){ v=b.max; state.sweepDir=-1; }
      else if(v<=b.min){ v=b.min; state.sweepDir=1; }
      applyPrimaryValue(v);
      state.started=true;
      updateUi(true);
    }else{
      draw();
    }
  }
  raf=window.requestAnimationFrame(tick);
}
function toggleRun(){
  var r=resultNow(); if(!r) return;
  if(state.playing){
    state.playing=false;
    state.msg='已暂停自动扫频：'+MODEL.captionText(r)+'。可拖动底部频率轨道、按 ← → 微调或继续调滑杆。';
    setRunLabel(); syncModeUi(); updateUi(false); return;
  }
  state.playing=true; state.started=true; state.dragging=false; state.msg=''; state.saveMsg='';
  var b=sweepBounds(),v=primaryValue();
  if(v>=b.max-1e-9) state.sweepDir=-1;
  else if(v<=b.min+1e-9) state.sweepDir=1;
  setRunLabel(); updateUi(false); ensureLoop();
}
function onParamInput(){
  state.started=true; state.playing=false; state.dragging=false; state.msg=''; state.saveMsg='';
  setRunLabel(); updateUi(false);
}
function draw(){
  if(!els||!els.canvas) return;
  var c=els.canvas,W=c.clientWidth||766,H=c.clientHeight||(W<560?520:390);
  if(!W||!H) return;
  var dpr=Math.min(2,window.devicePixelRatio||1);
  var pw=Math.max(1,Math.round(W*dpr)),ph=Math.max(1,Math.round(H*dpr));
  if(c.width!==pw||c.height!==ph){ c.width=pw; c.height=ph; }
  var ctx=c.getContext('2d'); if(!ctx) return;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  geom.w=W; geom.h=H;
  var L=MODEL.layoutFor(W,H); geom.layout=L;
  var r=state.result||resultNow(); if(!r) return;
  var cv=MODEL.curveOf(state);
  DRAW.draw(ctx,W,H,{layout:L,res:r,state:state,curve:cv,clock:state.clock,playing:state.playing,dragging:state.dragging,started:state.started});
}
function localPos(ev){
  var rect=els.canvas.getBoundingClientRect();
  return {x:(ev.clientX-rect.left)*(geom.w/(rect.width||1)),y:(ev.clientY-rect.top)*(geom.h/(rect.height||1))};
}
function nearTrack(p){
  var L=geom.layout||getLayout(),t=L.track;
  return p.x>=t.x-14&&p.x<=t.x+t.w+14&&Math.abs(p.y-t.hitY)<=t.hitH/2+4;
}
function onDown(ev){
  var p=localPos(ev); if(!nearTrack(p)) return;
  ev.preventDefault();
  try{ els.canvas.focus({preventScroll:true}); }catch(e){  }
  if(els.canvas.setPointerCapture&&ev.pointerId!=null){ try{ els.canvas.setPointerCapture(ev.pointerId); }catch(e){  } }
  state.playing=false; state.dragging=true; state.started=true; state.msg=''; state.saveMsg='';
  applyPrimaryValue(valueFromX(p.x));
  state.msg='正在拖动：'+MODEL.captionText(resultNow())+'。';
  setRunLabel(); updateUi(true);
}
function onMove(ev){
  if(!state.dragging) return;
  ev.preventDefault();
  var p=localPos(ev);
  applyPrimaryValue(valueFromX(p.x));
  state.msg='正在拖动：'+MODEL.captionText(resultNow())+'。';
  updateUi(true);
}
function onUp(){
  if(!state.dragging) return;
  state.dragging=false; state.msg=''; state.saveMsg='';
  updateUi(false);
}
function onKey(ev){
  var k=ev.key,step=ev.shiftKey?10:1,f=state.f;
  if(k==='ArrowLeft'||k==='ArrowDown') f-=step;
  else if(k==='ArrowRight'||k==='ArrowUp') f+=step;
  else if(k==='Home') f=RANGE.fMin;
  else if(k==='End') f=RANGE.fMax;
  else return;
  ev.preventDefault();
  state.playing=false; state.started=true; state.dragging=false; state.msg=''; state.saveMsg='';
  applyPrimaryValue(f);
  state.msg='已用键盘微调：'+MODEL.captionText(resultNow())+'。';
  setRunLabel(); syncFromState(); updateUi(false);
}
function bindRange(el,key,min,max){
  if(!el) return;
  el.addEventListener('input',function(){
    var v=parseFloat(el.value);
    if(!isFinite(v)) return;
    state[key]=clamp(v,min,max);
    onParamInput();
  });
}
function bind(){
  if(bound) return;
  bound=true; cacheEls();
  if(!els.canvas) return;
  if(els.modeBtns) els.modeBtns.forEach(function(b){ b.addEventListener('click',function(){ setMode(b.getAttribute('data-rs-mode')); }); });
  bindRange(els.f,'f',RANGE.fMin,RANGE.fMax);
  bindRange(els.R,'R',RANGE.RMin,RANGE.RMax);
  bindRange(els.L,'L',RANGE.LMin,RANGE.LMax);
  bindRange(els.C,'C',RANGE.CMin,RANGE.CMax);
  bindRange(els.U,'U',RANGE.UMin,RANGE.UMax);
  if(els.run) els.run.addEventListener('click',toggleRun);
  if(els.tune) els.tune.addEventListener('click',tuneF0);
  if(els.reset) els.reset.addEventListener('click',resetCurrent);
  if(els.save) els.save.addEventListener('click',saveRecord);
  if(els.record) els.record.addEventListener('click',addTrial);
  if(els.csv) els.csv.addEventListener('click',exportCsv);
  els.canvas.addEventListener('pointerdown',onDown);
  els.canvas.addEventListener('pointermove',onMove);
  els.canvas.addEventListener('pointerup',onUp);
  els.canvas.addEventListener('pointercancel',onUp);
  els.canvas.addEventListener('keydown',onKey);
  window.addEventListener('resize',function(){ if(isVisible()) draw(); });
  if(window.ResizeObserver){ try{ new ResizeObserver(function(){ if(isVisible()) draw(); }).observe(els.canvas); }catch(e){  } }
  syncFromState();
  renderTrials();
}
function ensureSize(){
  if(!els||!els.canvas) return;
  var c=els.canvas,W=c.clientWidth||766,H=c.clientHeight||(W<560?520:390);
  geom.w=W; geom.h=H;
  draw();
}
function onShow(){
  state.visible=true;
  if(!bound) bind();
  cacheEls();
  state.result=resultNow();
  syncFromState();
  updateUi(false);
  ensureSize();
  ensureLoop();
}
function onHide(){
  state.visible=false; state.playing=false; state.dragging=false; state.msg='';
  stopLoop();
  setRunLabel();
}
var api={VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,MODES:MODES,ORDER:MODEL.ORDER,state:state,calc:MODEL.calc,calcState:MODEL.calcState,stateLabel:MODEL.stateLabel,stateText:MODEL.stateText,formulaOf:MODEL.formulaOf,captionText:MODEL.captionText,conclusionText:MODEL.conclusionText,recordOf:MODEL.recordOf,trialOf:MODEL.trialOf,csvOf:MODEL.csvOf,curveOf:MODEL.curveOf,layoutFor:MODEL.layoutFor,valueFromX:valueFromX};
api.onShow=onShow; api.onHide=onHide; api.draw=draw; api.setMode=setMode; api.toggleRun=toggleRun; api.tuneF0=tuneF0; api.resetCurrent=resetCurrent; api.addTrial=addTrial; api.exportCsv=exportCsv; api.saveRecord=saveRecord; api.isVisible=isVisible;
window.PhyResonance=api;
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){ if(!bound) bind(); });
else{ bind(); }
})();
