(function(){
'use strict';
var M=window.PhySpectrumModel,D=window.PhySpectrumDraw;
if(!M||!D||typeof document==='undefined') return;
var VERSION='1.1.0';
var DEFAULT={mode:M.DEFAULT.mode,logf:M.DEFAULT.logf,wl:M.DEFAULT.wl};
var DEFAULT_MSG='待保存：点「记录一组数据」后再导出或保存到记录本。';
var BAND_NAMES={radio:'无线电波',ir:'红外线',visible:'可见光',uv:'紫外线',xray:'X 射线',gamma:'γ 射线'};
var state={mode:DEFAULT.mode,logf:DEFAULT.logf,wl:DEFAULT.wl,playing:false,dragging:false,started:false,clock:0,sweepDir:1,trials:[],saveMsg:DEFAULT_MSG,visible:false,raf:0,timer:0,lastTs:0,W:0,H:0,dpr:1,layout:null,result:null};
var root=null,wrap=null,canvas=null,ctx=null,bound=false,els={};
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function setText(id,t){ var e=$(id); if(e) e.textContent=t; }
function currentResult(){ return M.calcState(state); }
function resultNow(){ var r=currentResult(); state.result=r; return r; }
function renderTrials(){
  var tb=$('spcRows'); if(!tb) return;
  if(!state.trials.length){
    tb.innerHTML='<tr><td colspan="7" class="sp-empty">记录工作点后，这里列出次数、模式、频率、波长、光子能量、波段与 λ/4 天线长度。</td></tr>';
    return;
  }
  var html='';
  for(var i=0;i<state.trials.length;i++){
    var t=state.trials[i];
    html+='<tr><td>'+esc(t.n)+'</td><td>'+esc(t.modeLabel)+'</td><td>'+esc(t.fText)+'</td><td>'+esc(t.lambdaText)+'</td><td>'+esc(t.energyText)+'</td><td>'+esc(t.bandText)+'</td><td>'+esc(t.quarterText)+'</td></tr>';
  }
  tb.innerHTML=html;
}
function syncUI(){
  if(!bound) return;
  var r=resultNow(); if(!r) return;
  state.result=r;
  var vis=state.mode==='visible';
  Array.prototype.forEach.call(document.querySelectorAll('#phy-spectrum [data-sp-mode]'),function(b){
    var on=b.getAttribute('data-sp-mode')===state.mode;
    b.classList.toggle('on',on); b.classList.toggle('active',on); b.setAttribute('aria-pressed',on?'true':'false');
  });
  if(els.logfRow) els.logfRow.style.display=vis?'none':'';
  if(els.wlRow) els.wlRow.style.display=vis?'':'none';
  if(els.logf){ els.logf.value=String(Math.round(state.logf*100)/100); }
  if(els.wl){ els.wl.value=String(Math.round(state.wl)); }
  setText('spLogFVal','f = '+M.sci(r.f,2)+' Hz');
  setText('spWlVal','λ = '+Math.round(state.wl)+' nm · '+r.colorName+'光');
  Array.prototype.forEach.call(document.querySelectorAll('#phy-spectrum [data-sp-band]'),function(b){
    b.classList.toggle('on',b.getAttribute('data-sp-band')===r.bandId);
    b.classList.toggle('active',b.getAttribute('data-sp-band')===r.bandId);
  });
  Array.prototype.forEach.call(document.querySelectorAll('#phy-spectrum [data-sp-row]'),function(row){
    row.classList.toggle('on',row.getAttribute('data-sp-row')===r.bandId);
  });
  Array.prototype.forEach.call(document.querySelectorAll('#phy-spectrum [data-sp-preset]'),function(b){
    var p=null;
    for(var i=0;i<M.PRESETS.length;i++) if(M.PRESETS[i].id===b.getAttribute('data-sp-preset')) p=M.PRESETS[i];
    if(!p) return;
    var on=p.mode===state.mode&&(p.mode==='visible'?Math.abs(state.wl-p.wl)<0.5:Math.abs(state.logf-p.logf)<0.015);
    b.classList.toggle('on',on);
  });
  setText('spState',M.stateText(r,state.playing,state.started));
  setText('spWarn',state.playing?'正在自动扫频：可随时点「暂停扫频」，再拖动波谱条精确定位。':(vis?'拖动彩虹谱条或滑杆选择波长；观察颜色、频率与光子能量的变化。':'拖动波谱条或滑杆选择频率；点击波段按钮快速跳转；按 ← → 微调。'));
  setText('spFormula',M.formulaOf(r));
  setText('spConclusion',M.conclusionText(r));
  setText('spCaption',M.captionText(r));
  setText('spSaveMsg',state.saveMsg);
  setText('spCount','已记录 '+state.trials.length+' 组');
  setText('spMFreq',M.sci(r.f,3)+' Hz');
  setText('spMLambda',M.lenText(r.lambda));
  setText('spMEnergy',M.sci(r.energyEV,3)+' eV');
  setText('spMBand',r.bandDetail);
  setText('spMAntenna',M.lenText(r.quarter));
  setText('spMScale',r.scale);
  if(els.run){ els.run.textContent=state.playing?'⏸ 暂停扫频':'▶ 自动扫频'; els.run.setAttribute('aria-pressed',state.playing?'true':'false'); }
  if(canvas){ canvas.setAttribute('aria-label','电磁波谱交互画布：当前'+r.bandDetail+'，频率 '+M.sci(r.f,2)+' Hz，波长 '+M.lenText(r.lambda)+'，可拖动谱条调节'); }
  renderTrials();
  if(els.stripFill) els.stripFill.style.background='linear-gradient(90deg,'+r.bandColor+'55,'+r.bandColor+')';
}
function resizeCanvas(){
  if(!wrap||!canvas) return;
  var w=Math.round(wrap.clientWidth||0);
  if(w<10) return;
  var h=w<560?520:390;
  var dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
  canvas.style.height=h+'px';
  state.W=w; state.H=h; state.dpr=dpr; state.layout=M.layoutFor(w,h);
}
function drawCanvas(){
  if(!ctx||!state.layout) return;
  var r=state.result||currentResult(); if(!r) return;
  ctx.setTransform(state.dpr,0,0,state.dpr,0,0);
  D.draw(ctx,state.W,state.H,{layout:state.layout,res:r,state:{bands:M.BANDS,fText:M.sci(r.f,2)+' Hz',lambdaText:M.lenText(r.lambda),energyText:M.sci(r.energyEV,2)+' eV',quarterText:M.lenText(r.quarter)},clock:state.clock,playing:state.playing,dragging:state.dragging});
}
function advance(dt){
  state.clock+=dt;
  if(state.playing&&!state.dragging){
    if(state.mode==='visible'){
      state.wl=M.clamp(state.wl+90*dt*state.sweepDir,380,750);
      if(state.wl>=750){ state.wl=750; state.sweepDir=-1; }
      if(state.wl<=380){ state.wl=380; state.sweepDir=1; }
    }else{
      state.logf=Math.round(M.clamp(state.logf+1.0*dt*state.sweepDir,4,22)*100)/100;
      if(state.logf>=22){ state.logf=22; state.sweepDir=-1; }
      if(state.logf<=4){ state.logf=4; state.sweepDir=1; }
    }
    syncUI();
  }
  drawCanvas();
}
function tick(ts){
  if(!state.visible){ state.raf=0; return; }
  var dt=state.lastTs?Math.min(0.08,Math.max(0,(ts-state.lastTs)/1000)):0;
  state.lastTs=ts;
  advance(dt);
  state.raf=requestAnimationFrame(tick);
}
function reducedMotion(){ return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
function clearTimer(){ if(state.timer){ clearInterval(state.timer); state.timer=0; } }
function ensureLoop(){
  if(!state.visible) return;
  if(reducedMotion()){
    if(state.raf){ cancelAnimationFrame(state.raf); state.raf=0; state.lastTs=0; }
    if(state.playing&&!state.timer){
      state.timer=setInterval(function(){
        if(!state.visible||!state.playing){ clearTimer(); return; }
        advance(0.25);
      },250);
    }
    return;
  }
  if(state.raf) return;
  state.lastTs=0;
  state.raf=requestAnimationFrame(tick);
}
function stopLoop(){
  if(state.raf){ cancelAnimationFrame(state.raf); state.raf=0; }
  clearTimer();
  state.lastTs=0;
}
function isVisible(){
  if(!root||!state.visible) return false;
  try{ return getComputedStyle(root).display!=='none'; }catch(e){ return state.visible; }
}
function setMode(mode){
  if(mode!=='overview'&&mode!=='visible') return;
  if(state.mode===mode) return;
  state.mode=mode;
  if(mode==='visible'&&!(state.wl>=M.RANGE.wlMin&&state.wl<=M.RANGE.wlMax)) state.wl=DEFAULT.wl;
  if(mode==='overview'&&!(state.logf>=M.RANGE.logFMin&&state.logf<=M.RANGE.logFMax)) state.logf=DEFAULT.logf;
  state.playing=false; state.started=true; state.dragging=false; state.sweepDir=1;
  state.saveMsg='已切换到「'+(mode==='visible'?'可见光':'电磁波谱全景')+'」，拖动谱条定位后记录。';
  syncUI(); drawCanvas();
}
function toggleRun(){
  if(state.playing){
    state.playing=false;
    clearTimer();
    state.saveMsg='已暂停自动扫频：拖动波谱条或滑杆精确定位后记录。';
    syncUI(); drawCanvas();
    return;
  }
  state.playing=true; state.started=true;
  state.saveMsg='自动扫频中：可随时点「暂停扫频」后记录当前工作点。';
  syncUI(); ensureLoop();
}
function resetCurrent(){
  state.playing=false; state.dragging=false; state.started=false; state.mode=DEFAULT.mode; state.logf=DEFAULT.logf; state.wl=DEFAULT.wl; state.clock=0; state.sweepDir=1;
  state.saveMsg='已复位：回到默认工作点（550 nm / 5.45×10¹⁴ Hz），测量表保留 '+state.trials.length+' 组。';
  syncUI(); drawCanvas();
}
function addTrial(){
  var r=resultNow(); if(!r) return null;
  var t=M.trialOf(r,state.trials.length+1);
  state.trials.push(t); state.started=true;
  state.saveMsg='已记入测量表第 '+t.n+' 组：'+t.bandText+' · f='+t.fText+' · λ='+t.lambdaText+' · E='+t.energyText+'。';
  syncUI(); drawCanvas();
  return t;
}
function exportCsv(){
  if(!state.trials.length) addTrial();
  var lines=M.csvOf(state.trials);
  if(window.LabTools&&window.LabTools.downloadCsv) window.LabTools.downloadCsv('电磁波谱-测量数据.csv',lines);
  state.saveMsg='已导出「电磁波谱-测量数据.csv」（'+state.trials.length+' 组）。';
  syncUI();
  return lines;
}
function saveRecord(){
  var r=resultNow(); if(!r) return null;
  var rec=M.recordOf(r);
  try{ if(window.LabNotebook&&window.LabNotebook.add) window.LabNotebook.add({lab:'物理',experiment:rec.experiment,summary:rec.summary}); }catch(e){ }
  var bridgeOk=false;
  try{ if(window.LabDataBridge&&window.LabDataBridge.record3D){ window.LabDataBridge.record3D(rec.bridge); bridgeOk=true; } }catch(e){ bridgeOk=false; }
  state.saveMsg='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「电磁波谱」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
  syncUI();
  return {record:rec,bridgeOk:bridgeOk};
}
function applyDrag(e){
  var rect=canvas.getBoundingClientRect(); if(!rect.width) return;
  var px=(e.clientX-rect.left)*(state.W/rect.width);
  if(state.mode==='visible'){
    state.wl=M.clamp(Math.round(M.valueFromX(px,'visible',state.W)),M.RANGE.wlMin,M.RANGE.wlMax);
  }else{
    state.logf=Math.round(M.clamp(M.valueFromX(px,'overview',state.W),M.RANGE.logFMin,M.RANGE.logFMax)*100)/100;
  }
  state.started=true;
}
function onDown(e){
  if(!canvas||!state.layout) return;
  var rect=canvas.getBoundingClientRect(); if(!rect.width||!rect.height) return;
  var x=(e.clientX-rect.left)*(state.W/rect.width),y=(e.clientY-rect.top)*(state.H/rect.height),R=state.layout.strip;
  if(x<R.x-14||x>R.x+R.w+14||y<R.y-18||y>R.y+R.h+18) return;
  state.dragging=true; state.playing=false; state.started=true;
  if(canvas.setPointerCapture){ try{ canvas.setPointerCapture(e.pointerId); }catch(err){ } }
  applyDrag(e); syncUI(); drawCanvas();
  if(e.preventDefault) e.preventDefault();
}
function onMove(e){
  if(!state.dragging) return;
  applyDrag(e); syncUI(); drawCanvas();
  if(e.preventDefault) e.preventDefault();
}
function onUp(e){
  if(!state.dragging) return;
  state.dragging=false;
  if(canvas&&canvas.releasePointerCapture){ try{ canvas.releasePointerCapture(e.pointerId); }catch(err){ } }
  var r=currentResult();
  state.saveMsg='已定位：'+M.captionText(r)+'。可点「记录一组数据」。';
  syncUI(); drawCanvas();
}
function onKey(e){
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight') return;
  if(e.preventDefault) e.preventDefault();
  var dir=e.key==='ArrowRight'?1:-1;
  if(state.playing){ state.playing=false; }
  if(state.mode==='visible'){
    var step=e.shiftKey?20:5;
    state.wl=M.clamp(Math.round(state.wl+dir*step),M.RANGE.wlMin,M.RANGE.wlMax);
  }else{
    var ds=e.shiftKey?0.5:0.05;
    state.logf=Math.round(M.clamp(state.logf+dir*ds,M.RANGE.logFMin,M.RANGE.logFMax)*100)/100;
  }
  state.started=true;
  state.saveMsg='已用键盘微调：'+M.captionText(currentResult())+'。';
  syncUI(); drawCanvas();
}
function onPreset(id){
  var p=null;
  for(var i=0;i<M.PRESETS.length;i++) if(M.PRESETS[i].id===id) p=M.PRESETS[i];
  if(!p) return;
  state.playing=false; state.started=true; state.sweepDir=1;
  state.mode=p.mode;
  if(p.mode==='visible') state.wl=p.wl; else state.logf=p.logf;
  state.saveMsg='已切换预置：'+p.label+'。';
  syncUI(); drawCanvas();
}
function linkTo(target){
  var r=currentResult(); if(!r) return;
  var WL=window.LabWaveLink;
  if(!WL){ location.href='物理演示.html#'+target; return; }
  var p=WL.make('spectrum',target,r.f); if(!p) return;
  WL.store(p);
  state.playing=false;
  var plan=target==='comm'?WL.planComm(r.f):WL.planOsc(r.f);
  state.saveMsg='已发送工作点 f='+WL.fmtFreq(r.f)+' → '+(target==='comm'?'发射与接收':'LC 振荡')+'：'+(plan?plan.note:'')+'。';
  syncUI();
  var b=document.querySelector('.subtab[data-phy="'+target+'"]');
  if(b) b.click(); else location.href='物理演示.html#'+target;
}
function consumeIncoming(){
  var WL=window.LabWaveLink; if(!WL) return;
  var p=WL.take('spectrum'); if(!p) return;
  var plan=WL.planSpectrum(p.f); if(!plan) return;
  state.playing=false; state.dragging=false; state.mode='overview'; state.logf=plan.logf; state.started=true; state.sweepDir=1;
  state.saveMsg='已从「'+(WL.SOURCE_LABELS[p.from]||p.from)+'」带入 f='+WL.fmtFreq(p.f)+'：'+plan.note+'。';
  syncUI(); drawCanvas();
  if(WL.pulse) WL.pulse($('spState'));
}
function bind(){
  if(bound) return;
  root=$('phy-spectrum'); if(!root) return;
  canvas=$('spCanvas'); wrap=root.querySelector('.sp-canvas-wrap');
  if(!canvas||!wrap) return;
  ctx=canvas.getContext('2d');
  els={logf:$('spLogF'),wl:$('spWl'),logfRow:$('spLogFRow'),wlRow:$('spWlRow'),run:$('spRun'),stripFill:root.querySelector('.sp-strip-fill')};
  bound=true;
  Array.prototype.forEach.call(root.querySelectorAll('[data-sp-mode]'),function(b){ b.addEventListener('click',function(){ setMode(b.getAttribute('data-sp-mode')); }); });
  Array.prototype.forEach.call(root.querySelectorAll('[data-sp-band]'),function(b){
    b.addEventListener('click',function(){
      var id=b.getAttribute('data-sp-band');
      if(id==='visible'){ state.mode='visible'; state.wl=(state.wl>=380&&state.wl<=750)?state.wl:550; }
      else{ state.mode='overview'; state.logf=M.BAND_JUMPS[id]!=null?M.BAND_JUMPS[id]:state.logf; }
      state.playing=false; state.started=true; state.sweepDir=1;
      state.saveMsg='已跳到波段：'+(BAND_NAMES[id]||id)+'。';
      syncUI(); drawCanvas();
    });
  });
  Array.prototype.forEach.call(root.querySelectorAll('[data-sp-preset]'),function(b){ b.addEventListener('click',function(){ onPreset(b.getAttribute('data-sp-preset')); }); });
  if(els.logf) els.logf.addEventListener('input',function(){
    state.playing=false; state.mode='overview'; state.started=true;
    state.logf=M.clamp(parseFloat(els.logf.value)||DEFAULT.logf,M.RANGE.logFMin,M.RANGE.logFMax);
    state.saveMsg='已定位：'+M.captionText(currentResult())+'。';
    syncUI(); drawCanvas();
  });
  if(els.wl) els.wl.addEventListener('input',function(){
    state.playing=false; state.mode='visible'; state.started=true;
    state.wl=M.clamp(parseFloat(els.wl.value)||DEFAULT.wl,M.RANGE.wlMin,M.RANGE.wlMax);
    state.saveMsg='已定位：'+M.captionText(currentResult())+'。';
    syncUI(); drawCanvas();
  });
  if(els.run) els.run.addEventListener('click',toggleRun);
  var rs=$('spReset'); if(rs) rs.addEventListener('click',resetCurrent);
  var rc=$('spcRecord'); if(rc) rc.addEventListener('click',addTrial);
  var cs=$('spcCsv'); if(cs) cs.addEventListener('click',exportCsv);
  var sv=$('spcSave'); if(sv) sv.addEventListener('click',saveRecord);
  [['spOpenComm','comm'],['spOpenOsc','osc']].forEach(function(pair){
    var el=$(pair[0]); if(!el) return;
    el.addEventListener('click',function(e){ if(e&&e.preventDefault) e.preventDefault(); linkTo(pair[1]); });
  });
  canvas.addEventListener('pointerdown',onDown);
  canvas.addEventListener('pointermove',onMove);
  canvas.addEventListener('pointerup',onUp);
  canvas.addEventListener('pointercancel',onUp);
  canvas.addEventListener('keydown',onKey);
  if(window.ResizeObserver){
    try{ new ResizeObserver(function(){ if(!isVisible()) return; resizeCanvas(); syncUI(); drawCanvas(); }).observe(wrap); }catch(e){ }
  }
  window.addEventListener('resize',function(){ if(!isVisible()) return; resizeCanvas(); syncUI(); drawCanvas(); });
}
function onShow(){
  if(!bound) bind();
  if(!bound) return;
  state.visible=true;
  resizeCanvas();
  syncUI();
  drawCanvas();
  ensureLoop();
  consumeIncoming();
}
function onHide(){
  state.visible=false; state.playing=false; state.dragging=false;
  stopLoop();
  if(bound) syncUI();
}
function draw(){ drawCanvas(); }
var api={VERSION:VERSION,DEFAULT:DEFAULT,RANGE:M.RANGE,BANDS:M.BANDS,BAND_JUMPS:M.BAND_JUMPS,PRESETS:M.PRESETS,state:state,calc:M.calc,calcVisible:M.calcVisible,calcState:M.calcState,bandAt:M.bandAt,wlColor:M.wlColor,lenText:M.lenText,sci:M.sci,stateText:M.stateText,formulaOf:M.formulaOf,captionText:M.captionText,conclusionText:M.conclusionText,recordOf:M.recordOf,trialOf:M.trialOf,csvOf:M.csvOf,layoutFor:M.layoutFor,valueFromX:M.valueFromX,xForLogf:M.xForLogf,xForWl:M.xForWl};
api.onShow=onShow; api.onHide=onHide; api.draw=draw; api.setMode=setMode; api.toggleRun=toggleRun; api.resetCurrent=resetCurrent; api.addTrial=addTrial; api.exportCsv=exportCsv; api.saveRecord=saveRecord; api.isVisible=isVisible;
window.PhySpectrum=api;
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){ if(!bound) bind(); });
else{ bind(); }
})();
