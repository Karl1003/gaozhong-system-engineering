(function(){
'use strict';
var VERSION='1.0.0';
var MODEL=window.PhySensorModel,DRAW=window.PhySensorDraw;
if(!MODEL||!DRAW) return;
var DEFAULT=MODEL.DEFAULT,RANGE=MODEL.RANGE,MODES=MODEL.MODES;
var SWEEP={light:160,heat:42,hall:0.30};
var state={mode:DEFAULT.mode,lux:DEFAULT.lux,tempC:DEFAULT.tempC,rp:DEFAULT.rp,uth:DEFAULT.uth,hallI:DEFAULT.hallI,hallB:DEFAULT.hallB,rpm:DEFAULT.rpm,hallUth:DEFAULT.hallUth,visible:false,started:false,playing:false,dragging:false,clock:0,angle:0,sweepDir:1,trials:[],msg:'',saveMsg:'',result:null};
var els=null,geom={w:0,h:0,layout:null},bound=false,raf=0,lastTs=0,noteTimer=0;
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function $(id){ return document.getElementById(id); }
function esc(v){ return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function cacheEls(){
  els={
    root:$('phy-sensor'),canvas:$('seCanvas'),run:$('seRun'),reset:$('seReset'),save:$('seSave'),record:$('seRecord'),csv:$('seCsv'),
    state:$('seState'),warn:$('seWarn'),formula:$('seFormula'),conclusion:$('seConclusion'),caption:$('seCaption'),count:$('seCount'),rows:$('seRows'),saveMsg:$('seSaveMsg'),
    lux:$('seLux'),tempC:$('seTemp'),rp:$('seRp'),uth:$('seUth'),hallI:$('seHallI'),hallB:$('seHallB'),rpm:$('seRpm'),hallUth:$('seHallUth'),
    luxVal:$('seLuxVal'),tempVal:$('seTempVal'),rpVal:$('seRpVal'),uthVal:$('seUthVal'),hallIVal:$('seHallIVal'),hallBVal:$('seHallBVal'),rpmVal:$('seRpmVal'),hallUthVal:$('seHallUthVal'),
    HallGroup:$('seHallGroup'),modeBtns:document.querySelectorAll('[data-se-mode]'),
    mSensor:$('seMSensor'),mInput:$('seMInput'),mSensorVal:$('seMSensorVal'),mOut:$('seMOut'),mTh:$('seMTh'),mRelay:$('seMRelay'),mAct:$('seMAct'),mCrit:$('seMCrit')
  };
}
function resultNow(){ return MODEL.calcState(state); }
function isVisible(){ return !!(els&&els.root&&state.visible&&els.root.style.display!=='none'); }
function getLayout(){ return MODEL.layoutFor(geom.w||766,geom.h||390); }
function setRangeValue(el,v){ if(el&&document.activeElement!==el) el.value=String(v); }
function syncModeUi(){
  if(!els||!els.root) return;
  els.root.querySelectorAll('[data-se-show]').forEach(function(el){
    var v=el.getAttribute('data-se-show');
    var show=v==='opt'?state.mode!=='hall':(v===state.mode);
    el.style.display=show?'':'none';
  });
  if(els.HallGroup) els.HallGroup.style.display=state.mode==='hall'?'':'none';
  if(els.modeBtns) els.modeBtns.forEach(function(b){
    var on=b.getAttribute('data-se-mode')===state.mode;
    b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
  });
  els.root.querySelectorAll('[data-se-row]').forEach(function(tr){ tr.classList.toggle('on',tr.getAttribute('data-se-row')===state.mode); });
}
function syncFromState(){
  if(!els) return;
  setRangeValue(els.lux,state.lux.toFixed(0));
  setRangeValue(els.tempC,state.tempC.toFixed(0));
  setRangeValue(els.rp,state.rp.toFixed(1));
  setRangeValue(els.uth,state.uth.toFixed(1));
  setRangeValue(els.hallI,state.hallI.toFixed(1));
  setRangeValue(els.hallB,state.hallB.toFixed(2));
  setRangeValue(els.rpm,state.rpm.toFixed(0));
  setRangeValue(els.hallUth,state.hallUth.toFixed(0));
  syncModeUi();
  setRunLabel();
}
function setRunLabel(){
  if(!els||!els.run) return;
  els.run.textContent=state.playing?'⏸ 暂停扫描':'▶ 自动扫描';
}
function updateUi(quick){
  if(!els) return;
  var r=resultNow(); if(!r) return;
  state.result=r;
  if(els.state) els.state.textContent=MODEL.stateLabel(r,state.playing,state.started);
  if(els.warn) els.warn.textContent=state.msg||MODEL.stateText(r,state.started);
  if(els.luxVal) els.luxVal.textContent=state.lux.toFixed(0)+' lx';
  if(els.tempVal) els.tempVal.textContent=state.tempC.toFixed(0)+' °C';
  if(els.rpVal) els.rpVal.textContent=state.rp.toFixed(1)+' kΩ';
  if(els.uthVal) els.uthVal.textContent=state.uth.toFixed(2)+' V';
  if(els.hallIVal) els.hallIVal.textContent=state.hallI.toFixed(1)+' mA';
  if(els.hallBVal) els.hallBVal.textContent=state.hallB.toFixed(2)+' T';
  if(els.rpmVal) els.rpmVal.textContent=state.rpm.toFixed(0)+' r/min';
  if(els.hallUthVal) els.hallUthVal.textContent=state.hallUth.toFixed(1)+' mV';
  if(els.mSensor) els.mSensor.textContent=r.sensorName;
  if(els.mInput) els.mInput.textContent=r.inputText;
  if(els.mSensorVal) els.mSensorVal.textContent=r.sensorValueText;
  if(els.mOut) els.mOut.textContent=r.outText;
  if(els.mTh) els.mTh.textContent=r.thresholdText;
  if(els.mRelay) els.mRelay.textContent=r.mode==='hall'?(r.relay?'有脉冲':'无脉冲'):r.relayText;
  if(els.mAct) els.mAct.textContent=r.actionText;
  if(els.mCrit) els.mCrit.textContent=r.criticalText;
  if(els.formula) els.formula.textContent=MODEL.formulaOf(r);
  if(els.conclusion) els.conclusion.textContent=MODEL.conclusionText(r);
  if(els.caption) els.caption.textContent=MODEL.captionText(r);
  if(els.saveMsg) els.saveMsg.textContent=state.saveMsg||'保存后记录同时写入实验记录本与全真数据桥（来源「传感器」· 电学平台工位）。';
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
    els.rows.innerHTML='<tr><td colspan="9" class="note">调节输入量并观察输出越过阈值，再点击“记录数据”。可分别记录光控路灯、温控散热、霍尔测速的临界前与临界后两组数据。</td></tr>';
    return;
  }
  els.rows.innerHTML=state.trials.map(function(t){
    return '<tr><td>'+esc(t.n)+'</td><td>'+esc(t.modeLabel)+'</td><td>'+esc(t.inputText)+'</td><td>'+esc(t.sensorText)+'</td><td>'+esc(t.outText)+'</td><td>'+esc(t.compareText)+'</td><td>'+esc(t.relayText)+'</td><td>'+esc(t.actionText)+'</td><td class="note">'+esc(t.conclusion)+'</td></tr>';
  }).join('');
}
function addTrial(){
  var r=resultNow(); if(!r) return null;
  var tr=MODEL.trialOf(r,state.trials.length+1);
  state.trials.push(tr); renderTrials();
  state.saveMsg='已记入测量表第 '+tr.n+' 组：'+r.modeLabel+' · '+r.inputText+' → '+r.actionText+'（'+r.verdict+'）。';
  updateUi(false);
  return tr;
}
function exportCsv(){
  if(!state.trials.length) addTrial();
  var lines=MODEL.csvOf(state.trials);
  if(window.LabTools&&window.LabTools.downloadCsv) window.LabTools.downloadCsv('传感器-测量数据.csv',lines);
  state.saveMsg='已导出「传感器-测量数据.csv」（'+state.trials.length+' 组）。';
  updateUi(false);
  return lines;
}
function saveRecord(){
  var r=resultNow(); if(!r) return null;
  var rec=MODEL.recordOf(r);
  try{ if(window.LabNotebook&&window.LabNotebook.add) window.LabNotebook.add({lab:'物理',experiment:rec.experiment,summary:rec.summary}); }catch(e){  }
  var bridgeOk=false;
  try{ if(window.LabDataBridge&&window.LabDataBridge.record3D){ window.LabDataBridge.record3D(rec.bridge); bridgeOk=true; } }catch(e){ bridgeOk=false; }
  state.saveMsg='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「传感器」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
  updateUi(false);
  return {record:rec,bridgeOk:bridgeOk};
}
function setMode(mode){
  if(!MODES[mode]) return;
  if(state.mode===mode) return;
  state.mode=mode; state.started=true; state.playing=false; state.dragging=false; state.msg=''; state.sweepDir=1;
  state.saveMsg='已切换到「'+MODES[mode].label+'」模式：'+MODES[mode].sensor+' + '+MODES[mode].actuator+'。';
  syncFromState(); updateUi(false);
}
function resetCurrent(){
  if(state.mode==='light'){ state.lux=DEFAULT.lux; state.rp=DEFAULT.rp; state.uth=DEFAULT.uth; }
  else if(state.mode==='heat'){ state.tempC=DEFAULT.tempC; state.rp=DEFAULT.rp; state.uth=DEFAULT.uth; }
  else { state.hallI=DEFAULT.hallI; state.hallB=DEFAULT.hallB; state.rpm=DEFAULT.rpm; state.hallUth=DEFAULT.hallUth; }
  state.started=false; state.playing=false; state.dragging=false; state.msg=''; state.sweepDir=1;
  state.saveMsg='已复位「'+MODES[state.mode].label+'」到初始工况。';
  syncFromState(); updateUi(false);
}
function primaryValue(){
  if(state.mode==='light') return state.lux;
  if(state.mode==='heat') return state.tempC;
  return state.hallB;
}
function sweepBounds(){
  if(state.mode==='light') return {min:RANGE.luxMin,max:RANGE.luxMax};
  if(state.mode==='heat') return {min:RANGE.tempMin,max:RANGE.tempMax};
  return {min:RANGE.hallBMin,max:RANGE.hallBMax};
}
function applyPrimaryValue(v){
  if(state.mode==='light') state.lux=Math.round(clamp(v,RANGE.luxMin,RANGE.luxMax));
  else if(state.mode==='heat') state.tempC=Math.round(clamp(v,RANGE.tempMin,RANGE.tempMax));
  else state.hallB=Math.round(clamp(v,RANGE.hallBMin,RANGE.hallBMax)*100)/100;
}
function valueFromX(px){
  var L=geom.layout||getLayout();
  var frac=clamp((Number(px)-L.track.x)/Math.max(1,L.track.w),0,1);
  if(state.mode==='light') return RANGE.luxMin+frac*(RANGE.luxMax-RANGE.luxMin);
  if(state.mode==='heat') return RANGE.tempMin+frac*(RANGE.tempMax-RANGE.tempMin);
  return RANGE.hallBMin+frac*(RANGE.hallBMax-RANGE.hallBMin);
}
function stopLoop(){
  if(raf&&window.cancelAnimationFrame){ window.cancelAnimationFrame(raf); }
  raf=0; lastTs=0;
}
function ensureLoop(){
  if(raf||!window.requestAnimationFrame||!isVisible()) return;
  raf=window.requestAnimationFrame(tick);
}
function tick(ts){
  if(!isVisible()){ raf=0; lastTs=0; return; }
  if(!lastTs) lastTs=ts;
  var dt=Math.min(0.05,Math.max(0.001,(ts-lastTs)/1000)); lastTs=ts;
  state.clock+=dt;
  var r=resultNow();
  if(r){
    var spd=r.mode==='hall'?(r.rpm/3000*Math.PI*2*1.15):(r.mode==='heat'&&r.actuatorOn?5.5:0);
    state.angle=(state.angle+dt*spd)%(Math.PI*2);
    if(state.playing){
      var b=sweepBounds();
      var v=primaryValue()+state.sweepDir*SWEEP[r.mode]*dt;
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
    state.msg='已暂停自动扫描：'+MODEL.captionText(r)+'。可拖动底部输入轨道或滑杆继续观察。';
    setRunLabel(); updateUi(false); return;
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
  DRAW.draw(ctx,W,H,{layout:L,res:r,state:state,curve:cv,clock:state.clock,angle:state.angle,playing:state.playing,dragging:state.dragging,started:state.started,sweepDir:state.sweepDir});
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
  if(els.modeBtns) els.modeBtns.forEach(function(b){ b.addEventListener('click',function(){ setMode(b.getAttribute('data-se-mode')); }); });
  bindRange(els.lux,'lux',RANGE.luxMin,RANGE.luxMax);
  bindRange(els.tempC,'tempC',RANGE.tempMin,RANGE.tempMax);
  bindRange(els.rp,'rp',RANGE.rpMin,RANGE.rpMax);
  bindRange(els.uth,'uth',RANGE.uthMin,RANGE.uthMax);
  bindRange(els.hallI,'hallI',RANGE.hallIMin,RANGE.hallIMax);
  bindRange(els.hallB,'hallB',RANGE.hallBMin,RANGE.hallBMax);
  bindRange(els.rpm,'rpm',RANGE.rpmMin,RANGE.rpmMax);
  bindRange(els.hallUth,'hallUth',RANGE.hallUthMin,RANGE.hallUthMax);
  if(els.run) els.run.addEventListener('click',toggleRun);
  if(els.reset) els.reset.addEventListener('click',resetCurrent);
  if(els.save) els.save.addEventListener('click',saveRecord);
  if(els.record) els.record.addEventListener('click',addTrial);
  if(els.csv) els.csv.addEventListener('click',exportCsv);
  els.canvas.addEventListener('pointerdown',onDown);
  els.canvas.addEventListener('pointermove',onMove);
  els.canvas.addEventListener('pointerup',onUp);
  els.canvas.addEventListener('pointercancel',onUp);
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
var api={VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,MODES:MODES,ORDER:MODEL.ORDER,state:state,calc:MODEL.calc,calcState:MODEL.calcState,calcLight:MODEL.calcLight,calcHeat:MODEL.calcHeat,calcHall:MODEL.calcHall,stateText:MODEL.stateText,formulaOf:MODEL.formulaOf,captionText:MODEL.captionText,conclusionText:MODEL.conclusionText,recordOf:MODEL.recordOf,trialOf:MODEL.trialOf,csvOf:MODEL.csvOf,curveOf:MODEL.curveOf,layoutFor:MODEL.layoutFor,valueFromX:valueFromX};
api.onShow=onShow; api.onHide=onHide; api.draw=draw; api.setMode=setMode; api.toggleRun=toggleRun; api.resetCurrent=resetCurrent; api.addTrial=addTrial; api.exportCsv=exportCsv; api.saveRecord=saveRecord; api.isVisible=isVisible; api.toggleRunLoop=ensureLoop;
window.PhySensor=api;
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){ if(!bound) bind(); });
else{ bind(); }
})();
