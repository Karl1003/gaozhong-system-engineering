(function(){
'use strict';
var VERSION='1.0.0';
var E_CHARGE=1.6e-19,U_MASS=1.67e-27,PASS_TOL=0.002;
var DEFAULT={ion:'h',E:40,B1:0.20,v:2.0,B2:0.10};
var RANGE={Emin:20,Emax:80,Estep:4,B1min:0.10,B1max:0.40,B1step:0.02,vmin:0.5,vmax:5.0,vstep:0.05,B2min:0.05,B2max:0.15,B2step:0.01};
var ORDER=['h','d','t','alpha'];
var IONS={
  h:{id:'h',label:'质子 ¹H⁺',short:'¹H⁺',name:'质子',m:1,q:1,color:'#22d3ee'},
  d:{id:'d',label:'氘核 ²H⁺',short:'²H⁺',name:'氘核',m:2,q:1,color:'#fbbf24'},
  t:{id:'t',label:'氚核 ³H⁺',short:'³H⁺',name:'氚核',m:3,q:1,color:'#a78bfa'},
  alpha:{id:'alpha',label:'α 粒子 ⁴He²⁺',short:'α',name:'α 粒子',m:4,q:2,color:'#f472b6'}
};
var ALIAS={h:'h','h+':'h','¹h⁺':'h',proton:'h',质子:'h',d:'d','d+':'d','²h⁺':'d',deuterium:'d',氘核:'d',t:'t','t+':'t','³h⁺':'t',tritium:'t',氚核:'t',alpha:'alpha',α:'alpha','α粒子':'alpha','⁴he²⁺':'alpha',he:'alpha','helium':'alpha'};
function normIon(ion){
  if(ion==null) return '';
  var s=String(ion).trim().toLowerCase();
  return ALIAS[s]||'';
}
function clamp(v,a,b){ v=Number(v); if(!isFinite(v)) return a; return Math.max(a,Math.min(b,v)); }
function fmt(v,d){ if(v==null||!isFinite(v)) return '—'; d=d==null?2:d; return Number(v).toFixed(d); }
function sci(x,d){
  if(x==null||!isFinite(x)) return '—';
  if(x===0) return '0';
  d=d==null?2:d;
  var e=Math.floor(Math.log10(Math.abs(x)));
  var m=x/Math.pow(10,e);
  var ms=m.toFixed(d);
  if(parseFloat(ms)>=10){ m/=10; e+=1; ms=m.toFixed(d); }
  var map={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
  var es=String(e).split('').map(function(c){ return map[c]||c; }).join('');
  return ms+'×10'+es;
}
function calc(ionId,E,B1,v5,B2){
  var id=normIon(ionId); if(!id) return null;
  var eK=Number(E),b1=Number(B1),v5n=Number(v5),b2=Number(B2);
  if(!isFinite(eK)||!isFinite(b1)||!isFinite(v5n)||!isFinite(b2)) return null;
  if(eK<=0||b1<=0||v5n<=0||b2<=0) return null;
  var P=IONS[id];
  var q=P.q*E_CHARGE;
  var mass=P.m*U_MASS;
  var Ev=eK*1000;
  var v=v5n*1e5;
  var v0=Ev/b1;
  var ratio=v/v0;
  var rel=(v-v0)/v0;
  var pass=Math.abs(rel)<=PASS_TOL;
  var code=pass?'pass':(rel>0?'high':'low');
  var dir=pass?0:(rel>0?-1:1);
  var Fe=q*Ev;
  var Fm=q*v*b1;
  var rAll=mass*v/(q*b2);
  var xAll=2*rAll;
  var tHalf=Math.PI*mass/(q*b2);
  var shortVerdict=pass?'通过':(code==='high'?'偏大↑':'偏小↓');
  var verdict=pass?'恰好通过 · 直线进入分析室':(code==='high'?'v>v₀ · 向上偏转被上极板截获':'v<v₀ · 向下偏转被下极板截获');
  var codeText=pass?'速度平衡':(code==='high'?'洛伦兹力偏大':'电场力偏大');
  return {
    ion:id,label:P.label,short:P.short,name:P.name,color:P.color,m:P.m,qn:P.q,q:q,mass:mass,mqU:P.m/P.q,
    E_kVm:eK,E:Ev,B1:b1,v5:v5n,v:v,B2:b2,v0:v0,v0_5:v0/1e5,ratio:ratio,rel:rel,
    pass:pass,blocked:!pass,code:code,codeText:codeText,verdict:verdict,shortVerdict:shortVerdict,dir:dir,
    plate:code==='high'?'upper':(code==='low'?'lower':null),Fe:Fe,Fm:Fm,netUp:Fm-Fe,
    rAll:rAll,xAll:xAll,r:pass?rAll:null,x:pass?xAll:null,rCm:pass?rAll*100:null,xCm:pass?xAll*100:null,
    tHalf:tHalf,tHalfNs:tHalf*1e9,Tns:tHalf*2e9
  };
}
function compare(E,B1,v5,B2){
  var out=[];
  for(var i=0;i<ORDER.length;i++){ var r=calc(ORDER[i],E,B1,v5,B2); if(r) out.push(r); }
  return out;
}
function spanOf(E,B1,v5,B2){
  var list=compare(E,B1,v5,B2);
  if(!list.length) return 0.05;
  var max=0;
  for(var i=0;i<list.length;i++){ if(list[i].xAll>max) max=list[i].xAll; }
  if(!isFinite(max)||max<=0) return 0.05;
  return Math.max(max*1.08,0.02);
}
function verdictOf(r){ return r?r.verdict:'—'; }
function vText(v5){ return fmt(v5,2)+'×10⁵ m/s'; }
function stateText(r,started){
  if(!r) return '参数无效：请检查 E、B₁、v 与 B₂ 是否为正数。';
  if(!started){
    return '待验证：调节 E、B₁、v 与 B₂，观察离子能否沿直线通过速度选择器；只有 v=v₀=E/B₁ 时电场力与洛伦兹力平衡。';
  }
  if(r.pass){
    return r.label+'：v='+vText(r.v5)+' 恰好等于 v₀=E/B₁='+vText(r.v0_5)+'，电场力 qE 与洛伦兹力 qvB₁ 平衡，离子沿直线通过狭缝；进入 B₂（⊙ 向外）后做半圆偏转，r=mv/(qB₂)='+fmt(r.rCm,2)+' cm，落点 x=2r='+fmt(r.xCm,2)+' cm，半圆时间 t=T/2='+fmt(r.tHalfNs,1)+' ns。'+(r.ion==='alpha'?'α 与氘核 m/q 相同，轨迹重合。':'');
  }
  if(r.code==='high'){
    return r.label+'：v='+vText(r.v5)+' > v₀=E/B₁='+vText(r.v0_5)+'，洛伦兹力 qvB₁='+sci(r.Fm,2)+' N 大于电场力 qE='+sci(r.Fe,2)+' N，合力向上，离子向上偏转并被上极板截获（未进入分析室）。';
  }
  return r.label+'：v='+vText(r.v5)+' < v₀=E/B₁='+vText(r.v0_5)+'，电场力 qE='+sci(r.Fe,2)+' N 大于洛伦兹力 qvB₁='+sci(r.Fm,2)+' N，合力向下，离子向下偏转并被下极板截获（未进入分析室）。';
}
function formulaText(r){
  if(!r) return '—';
  var base='v₀ = E/B₁ = '+fmt(r.E_kVm,0)+' kV/m ÷ '+fmt(r.B1,2)+' T = '+vText(r.v0_5);
  if(r.pass){
    return base+'；qE = qvB₁；r = mv/(qB₂) = '+fmt(r.rCm,2)+' cm；x = 2r = '+fmt(r.xCm,2)+' cm';
  }
  if(r.code==='high') return base+'；当前 v = '+vText(r.v5)+'；v > v₀ → 向上偏转（洛伦兹力偏大），被上极板截获';
  return base+'；当前 v = '+vText(r.v5)+'；v < v₀ → 向下偏转（电场力偏大），被下极板截获';
}
function captionText(r){
  if(!r) return '—';
  var s=r.label+' · E='+fmt(r.E_kVm,0)+' kV/m · B₁='+fmt(r.B1,2)+' T · v='+vText(r.v5)+' · v₀='+vText(r.v0_5)+' · '+r.shortVerdict;
  if(r.pass) s+=' · r='+fmt(r.rCm,2)+' cm · x=2r='+fmt(r.xCm,2)+' cm';
  return s;
}
function conclusionText(r){
  return '速度选择器只选速度：qE=qvB₁ → v₀=E/B₁，与离子的 m、q 无关；通过狭缝后速度均为 v₀，进入 B₂ 做半圆偏转 qvB₂=mv²/r → r=mv/(qB₂)，x=2r；同一 v₀、B₂ 下 r∝m/q，¹H⁺:²H⁺:³H⁺ 半径比 1:2:3，α 粒子与氘核 m/q 相同、轨迹与落点重合。';
}
function recordOf(r){
  if(!r) return null;
  var experiment='速度选择器与组合场 · 带电粒子在组合场中的运动（'+r.label+' · E='+fmt(r.E_kVm,0)+' kV/m · B₁='+fmt(r.B1,2)+' T · v='+vText(r.v5)+' · B₂='+fmt(r.B2,2)+' T）';
  var summary='离子='+r.label+'；E='+fmt(r.E_kVm,0)+' kV/m；B₁='+fmt(r.B1,2)+' T；v='+vText(r.v5)+'；v₀='+vText(r.v0_5)+'；判定='+r.verdict+'；r='+(r.pass?fmt(r.rCm,2)+' cm':'—')+'；x=2r='+(r.pass?fmt(r.xCm,2)+' cm':'—')+'；v/v₀='+fmt(r.ratio,3);
  return {
    lab:'物理',experiment:experiment,summary:summary,
    bridge:{source:'phy-selector',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}
  };
}
function trialOf(r,n){
  if(!r) return null;
  return {
    n:n,ionLabel:r.label,E:r.E_kVm,B1:r.B1,v5:r.v5,v0_5:r.v0_5,verdict:r.shortVerdict,ratio:r.ratio,
    rCm:r.rCm,xCm:r.xCm,
    conclusion:r.pass?'通过 · r∝m/q':(r.code==='high'?'向上偏转 · 被上极板截获':'向下偏转 · 被下极板截获')
  };
}
function csvOf(trials){
  var lines=['次数,离子,E/(kV/m),B1/T,v/(10^5m/s),v0/(10^5m/s),判定,r/cm,x=2r/cm,结论'];
  (trials||[]).forEach(function(t){
    lines.push([t.n,t.ionLabel,fmt(t.E,0),fmt(t.B1,2),fmt(t.v5,2),fmt(t.v0_5,2),t.verdict,t.rCm==null?'—':fmt(t.rCm,2),t.xCm==null?'—':fmt(t.xCm,2),t.conclusion].join(','));
  });
  return lines;
}
function layoutFor(W,H){
  var w=Number(W)||760,h=Number(H)||390;
  var narrow=w<640;
  var stage={x0:10,y0:10,x1:w-10,y1:h-10};
  var yAxis=narrow?Math.round(h*0.31):Math.round(h*0.38);
  var plateGap=narrow?30:38;
  var srcX=stage.x0+(narrow?20:34);
  var slitX=narrow?Math.round(stage.x0+(w-20)*0.47):stage.x0+300;
  var selStart=srcX+(narrow?36:46);
  var selEnd=slitX-(narrow?22:26);
  var selMid=Math.round((selStart+selEnd)/2);
  var chamber={x0:slitX,y0:yAxis-12,x1:stage.x1-8,y1:stage.y1-(narrow?48:30)};
  var bar={x0:stage.x0+14,x1:stage.x1-14,y:stage.y1-12};
  var avail=Math.max(20,chamber.y1-(yAxis+12));
  return {w:w,h:h,narrow:narrow,stage:stage,yAxis:yAxis,plateGap:plateGap,srcX:srcX,slitX:slitX,selStart:selStart,selEnd:selEnd,selMid:selMid,topY:yAxis-plateGap,botY:yAxis+plateGap,chamber:chamber,bar:bar,avail:avail};
}
var PURE={VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,ORDER:ORDER,IONS:IONS,PASS_TOL:PASS_TOL,calc:calc,compare:compare,spanOf:spanOf,verdictOf:verdictOf,stateText:stateText,formulaText:formulaText,captionText:captionText,conclusionText:conclusionText,recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,layoutFor:layoutFor,normIon:normIon,fmt:fmt,sci:sci};
if(typeof module==='object'&&module.exports) module.exports=PURE;
if(typeof window==='undefined'||typeof document==='undefined') return;
var T=window.LabTools||{},$=function(id){ return document.getElementById(id); };
var state={ion:DEFAULT.ion,E:DEFAULT.E,B1:DEFAULT.B1,v5:DEFAULT.v,B2:DEFAULT.B2,phase:0,clock:0,playing:false,started:false,visible:false,dragging:false,row:'select',msg:'',saveMsg:'',trials:[],result:null,list:[]};
var els=null;
var geom={w:0,h:0,layout:null,path:null,hit:null};
var raf=0,lastTs=0,bound=false,noteTimer=0;
function cacheEls(){
  els={
    root:$('phy-selector'),canvas:$('ssCanvas'),flow:$('ssFlow'),run:$('ssRun'),reset:$('ssReset'),save:$('ssSave'),record:$('ssRecord'),csv:$('ssCsv'),fullLink:$('ssFullLink'),
    saveMsg:$('ssSaveMsg'),state:$('ssState'),warn:$('ssWarn'),formula:$('ssFormula'),conclusion:$('ssConclusion'),caption:$('ssCaption'),count:$('ssCount'),rows:$('ssRows'),
    E:$('ssE'),B1:$('ssB1'),v:$('ssV'),B2:$('ssB2'),eVal:$('ssEVal'),b1Val:$('ssB1Val'),vVal:$('ssVVal'),b2Val:$('ssB2Val'),
    mIon:$('ssMIon'),mVerdict:$('ssMVerdict'),mV0:$('ssMV0'),mV:$('ssMV'),mR:$('ssMR'),mX:$('ssMX'),mFe:$('ssMFe'),mFm:$('ssMFm'),mRatio:$('ssMRatio'),mMQ:$('ssMMQ'),mTHalf:$('ssMTHalf'),
    prog:$('ssProg'),progVal:$('ssProgVal'),ionBtns:document.querySelectorAll('[data-ss-ion]'),progRow:$('ssProgRow')
  };
}
function resultNow(){ return calc(state.ion,state.E,state.B1,state.v5,state.B2); }
function getLayout(){ return layoutFor(geom.w||760,geom.h||390); }
function isVisible(){ return !!(els&&els.root&&state.visible&&els.root.style.display!=='none'); }
function splitPhase(){ return geom.path&&geom.path.split!=null?geom.path.split:0.42; }
function syncFromState(){
  if(!els) return;
  if(els.E){ els.E.value=String(state.E); }
  if(els.B1){ els.B1.value=String(state.B1); }
  if(els.v){ els.v.value=String(state.v5); }
  if(els.B2){ els.B2.value=String(state.B2); }
  if(els.ionBtns) els.ionBtns.forEach(function(b){
    var on=b.getAttribute('data-ss-ion')===state.ion;
    b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
  });
}
function stateLabel(r){
  if(!state.started) return '待验证';
  if(state.phase>=0.999) return r.pass?'已到达探测板':(r.code==='high'?'被上极板截获':'被下极板截获');
  if(r.pass) return state.phase<splitPhase()?'直线通过':'半圆偏转中';
  return r.code==='high'?'向上偏转中':'向下偏转中';
}
function setRunLabel(){
  if(!els||!els.run) return;
  if(state.playing) els.run.textContent='⏸ 暂停演示';
  else if(state.started&&state.phase>0&&state.phase<0.999) els.run.textContent='继续演示';
  else if(state.started&&state.phase>=0.999) els.run.textContent='▶ 重新演示';
  else els.run.textContent='▶ 开始演示';
}
function formatRatio(r){ return fmt(r.ratio,3); }
function updateUi(quick){
  if(!els&&!bound) return;
  if(!els) return;
  var r=resultNow(); if(!r) return;
  state.result=r;
  state.list=compare(state.E,state.B1,state.v5,state.B2);
  var pass=r.pass;
  if(els.state) els.state.textContent=stateLabel(r);
  if(els.warn) els.warn.textContent=state.msg||stateText(r,state.started);
  if(els.eVal) els.eVal.textContent=fmt(r.E_kVm,0)+' kV/m';
  if(els.b1Val) els.b1Val.textContent=fmt(r.B1,2)+' T';
  if(els.vVal) els.vVal.textContent=vText(r.v5);
  if(els.b2Val) els.b2Val.textContent=fmt(r.B2,2)+' T';
  if(els.mIon) els.mIon.textContent=r.label;
  if(els.mVerdict) els.mVerdict.textContent=pass?'恰好通过':(r.code==='high'?'偏大 ↑ 截获':'偏小 ↓ 截获');
  if(els.mV0) els.mV0.textContent=vText(r.v0_5);
  if(els.mV) els.mV.textContent=vText(r.v5);
  if(els.mR) els.mR.textContent=pass?fmt(r.rCm,2)+' cm':'—';
  if(els.mX) els.mX.textContent=pass?fmt(r.xCm,2)+' cm':'—';
  if(els.mFe) els.mFe.textContent=sci(r.Fe,2)+' N';
  if(els.mFm) els.mFm.textContent=sci(r.Fm,2)+' N';
  if(els.mRatio) els.mRatio.textContent=formatRatio(r);
  if(els.mMQ) els.mMQ.textContent=fmt(r.mqU,2)+' u/e';
  if(els.mTHalf) els.mTHalf.textContent=pass?fmt(r.tHalfNs,1)+' ns':'—';
  if(els.formula) els.formula.textContent=formulaText(r);
  if(els.conclusion) els.conclusion.textContent=conclusionText(r);
  if(els.caption) els.caption.textContent=captionText(r);
  if(els.saveMsg) els.saveMsg.textContent=state.saveMsg||'保存后记录同时写入实验记录本与全真数据桥（来源「速度选择器」· 电学平台工位）。';
  if(els.prog){ els.prog.value=String(Math.round(clamp(state.phase,0,1)*1000)); if(document.activeElement!==els.prog) els.prog.value=String(Math.round(clamp(state.phase,0,1)*1000)); }
  if(els.progVal) els.progVal.textContent=Math.round(clamp(state.phase,0,1)*100)+'%';
  if(els.ionBtns) els.ionBtns.forEach(function(b){
    var on=b.getAttribute('data-ss-ion')===state.ion;
    b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
  });
  if(els.root){
    els.root.querySelectorAll('[data-ss-row]').forEach(function(tr){ tr.classList.toggle('on',tr.getAttribute('data-ss-row')===state.row); });
    els.root.querySelectorAll('[data-ss-step]').forEach(function(el){ el.classList.toggle('on',el.getAttribute('data-ss-step')===state.row); });
  }
  if(els.run) setRunLabel();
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
    els.rows.innerHTML='<tr><td colspan="10" class="note">点击“开始演示”或拖动粒子查看轨迹，再点击“记录一组数据”，对比不同离子、速度 v、电场 E、选择磁场 B₁ 与分析磁场 B₂ 下的判定、半径与落点。</td></tr>';
    return;
  }
  els.rows.innerHTML=state.trials.map(function(t){
    return '<tr><td>'+t.n+'</td><td>'+t.ionLabel+'</td><td>'+fmt(t.E,0)+'</td><td>'+fmt(t.B1,2)+'</td><td>'+fmt(t.v5,2)+'</td><td>'+fmt(t.v0_5,2)+'</td><td>'+t.verdict+'</td><td>'+(t.rCm==null?'—':fmt(t.rCm,2))+'</td><td>'+(t.xCm==null?'—':fmt(t.xCm,2))+'</td><td class="note">'+t.conclusion+'</td></tr>';
  }).join('');
}
function addTrial(){
  var r=resultNow(); if(!r) return null;
  var tr=trialOf(r,state.trials.length+1);
  state.trials.push(tr); renderTrials();
  state.saveMsg='已记入测量表第 '+tr.n+' 组：'+tr.ionLabel+' / E='+fmt(r.E_kVm,0)+' kV/m / B₁='+fmt(r.B1,2)+' T / v='+vText(r.v5)+' → '+r.shortVerdict+(r.pass?'，r='+fmt(r.rCm,2)+' cm，x=2r='+fmt(r.xCm,2)+' cm。':'。');
  updateUi(false);
  return tr;
}
function exportCsv(){
  if(!state.trials.length) addTrial();
  var lines=csvOf(state.trials);
  if(T.downloadCsv) T.downloadCsv('速度选择器与组合场-测量数据.csv',lines);
  state.saveMsg='已导出「速度选择器与组合场-测量数据.csv」（'+state.trials.length+' 组）。';
  updateUi(false);
  return lines;
}
function saveRecord(){
  var r=resultNow(); if(!r) return null;
  var rec=recordOf(r);
  try{ if(window.LabNotebook&&window.LabNotebook.add) window.LabNotebook.add({lab:'物理',experiment:rec.experiment,summary:rec.summary}); }catch(e){  }
  var bridgeOk=false;
  try{ if(window.LabDataBridge&&window.LabDataBridge.record3D){ window.LabDataBridge.record3D(rec.bridge); bridgeOk=true; } }catch(e){ bridgeOk=false; }
  state.saveMsg='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「速度选择器」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
  updateUi(false);
  return {record:rec,bridgeOk:bridgeOk};
}
function ensureRaf(){
  if(raf||!window.requestAnimationFrame) return;
  raf=window.requestAnimationFrame(tick);
}
function stopClock(){
  if(raf&&window.cancelAnimationFrame){ window.cancelAnimationFrame(raf); }
  raf=0; lastTs=0;
}
function tick(ts){
  if(!state.playing){ raf=0; lastTs=0; return; }
  var dt=lastTs?Math.min(0.05,(ts-lastTs)/1000):0.016; lastTs=ts;
  state.clock+=dt;
  var r=state.result||resultNow(); if(!r){ raf=0; state.playing=false; return; }
  var dur=1.75;
  state.phase=clamp(state.phase+dt/dur,0,1);
  if(state.phase>=1){
    state.phase=1; state.playing=false; raf=0; lastTs=0;
    if(r.pass){
      state.msg='已到达探测板：'+r.label+' 落在 x=2r='+fmt(r.xCm,2)+' cm 处；r=mv/(qB₂)='+fmt(r.rCm,2)+' cm，半圆时间 t=T/2='+fmt(r.tHalfNs,1)+' ns。'+(r.ion==='alpha'?'α 与氘核 m/q 相同，轨迹重合。':'');
      state.row='analyze';
    }else{
      state.msg='已被'+(r.code==='high'?'上':'下')+'极板截获：v='+vText(r.v5)+(r.code==='high'?' > ':' < ')+'v₀='+vText(r.v0_5)+'，合力'+(r.code==='high'?'向上':'向下')+'，离子未能通过狭缝。';
      state.row='select';
    }
    updateUi(false);
    return;
  }
  if(r.pass&&state.phase>splitPhase()&&state.row==='select') state.row='analyze';
  updateUi(true);
  raf=window.requestAnimationFrame(tick);
}
function startRun(restart){
  var r=resultNow(); if(!r) return;
  if(restart||state.phase>=0.999) state.phase=0;
  state.started=true; state.playing=true; state.msg=''; state.saveMsg='';
  if(state.phase<0.001) state.row='select';
  lastTs=0; setRunLabel(); updateUi(false); ensureRaf();
}
function toggleRun(){
  if(state.playing){
    state.playing=false; stopClock();
    state.msg='已暂停在 p='+Math.round(state.phase*100)+'%：拖动粒子或进度条查看当前阶段，点击「继续演示」继续。';
    setRunLabel(); updateUi(false); return;
  }
  startRun(false);
}
function stopRun(silent){
  state.playing=false; stopClock();
  if(!silent){ setRunLabel(); updateUi(false); }
}
function onParamChange(kind){
  state.started=true; state.phase=0; state.playing=false; stopClock(); state.msg=''; state.saveMsg=''; state.row=kind||'select';
  setRunLabel(); updateUi(false);
}
function setIon(pid){
  pid=normIon(pid); if(!pid) return;
  state.ion=pid; state.started=true; state.phase=0; state.playing=false; stopClock(); state.msg=''; state.saveMsg=''; state.row='iso';
  syncFromState(); setRunLabel(); updateUi(false);
}
function resetAll(){
  state.ion=DEFAULT.ion; state.E=DEFAULT.E; state.B1=DEFAULT.B1; state.v5=DEFAULT.v; state.B2=DEFAULT.B2;
  state.phase=0; state.clock=0; state.started=false; state.playing=false; state.dragging=false; state.row='select'; state.msg='';
  stopClock(); syncFromState();
  state.saveMsg='已复位到初始工况（质子 ¹H⁺、E=40 kV/m、B₁=0.20 T、v=2.00×10⁵ m/s、B₂=0.10 T）。';
  setRunLabel(); updateUi(false);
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
function arrow(ctx,x1,y1,x2,y2,color,lw){
  var dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy); if(len<1) return;
  var ux=dx/len,uy=dy/len,hs=Math.min(6,len*0.42);
  ctx.save(); ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=lw||1.6; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2,y2); ctx.lineTo(x2-ux*hs-uy*hs*0.55,y2-uy*hs+ux*hs*0.55); ctx.lineTo(x2-ux*hs+uy*hs*0.55,y2-uy*hs-ux*hs*0.55); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function buildPath(r,L){
  var pts=[];
  var xStart=L.srcX+8;
  var xTurn=L.selStart+(L.selEnd-L.selStart)*0.28;
  var i,t;
  for(i=0;i<=14;i++) pts.push({x:xStart+(L.slitX-xStart)*i/14,y:L.yAxis});
  if(r.pass){
    var rPx=r.rAll*L.pxPerM;
    for(i=1;i<=56;i++){
      var a=-Math.PI/2+Math.PI*i/56;
      pts.push({x:L.slitX+rPx*Math.cos(a),y:L.yAxis+rPx+rPx*Math.sin(a)});
    }
  }else{
    var hitY=r.code==='high'?L.topY+4:L.botY-4;
    for(i=0;i<=30;i++){
      t=i/30;
      pts.push({x:xTurn+(L.selEnd+2-xTurn)*t,y:L.yAxis+(hitY-L.yAxis)*(t*t)});
    }
  }
  var cum=[0],total=0;
  for(i=1;i<pts.length;i++){ total+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y); cum.push(total); }
  var split=clamp(cum[14]/Math.max(total,1),0.05,0.95);
  return {pts:pts,cum:cum,total:Math.max(total,1),split:split};
}
function pointAtPath(info,p){
  if(!info) return {x:0,y:0};
  var d=clamp(p,0,1)*info.total;
  var pts=info.pts,cum=info.cum;
  if(d<=0) return pts[0];
  if(d>=info.total) return pts[pts.length-1];
  for(var i=1;i<pts.length;i++){
    if(cum[i]>=d){
      var seg=Math.max(1e-6,cum[i]-cum[i-1]);
      var t=(d-cum[i-1])/seg;
      return {x:pts[i-1].x+(pts[i].x-pts[i-1].x)*t,y:pts[i-1].y+(pts[i].y-pts[i-1].y)*t};
    }
  }
  return pts[pts.length-1];
}
function trailPoints(info,p){
  if(!info) return [];
  var d=clamp(p,0,1)*info.total,out=[info.pts[0]];
  for(var i=1;i<info.pts.length;i++){
    if(info.cum[i]<=d) out.push(info.pts[i]);
    else{
      var prev=info.pts[i-1],seg=Math.max(1e-6,info.cum[i]-info.cum[i-1]);
      var t=clamp((d-info.cum[i-1])/seg,0,1);
      out.push({x:prev.x+(info.pts[i].x-prev.x)*t,y:prev.y+(info.pts[i].y-prev.y)*t});
      break;
    }
  }
  return out;
}
function drawArc(ctx,cx,cy,rPx,color,alpha,lw,dash){
  if(rPx<=1) return;
  ctx.save(); ctx.globalAlpha=alpha==null?1:alpha; ctx.strokeStyle=color; ctx.lineWidth=lw||1.5;
  if(dash) ctx.setLineDash(dash);
  ctx.beginPath();
  for(var i=0;i<=48;i++){
    var a=-Math.PI/2+Math.PI*i/48;
    var x=cx+rPx*Math.cos(a),y=cy+rPx*Math.sin(a);
    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  ctx.stroke(); ctx.restore();
}
function badge(ctx,x,y,text,color,w){
  var pad=7,font='600 9px "Segoe UI","Microsoft YaHei",sans-serif';
  ctx.save(); ctx.font=font;
  var tw=ctx.measureText(text).width;
  var bw=w||(tw+pad*2),bh=19;
  rrect(ctx,x,y-bh+4,bw,bh,8);
  ctx.fillStyle='rgba(8,17,29,.88)'; ctx.fill();
  ctx.strokeStyle=color; ctx.lineWidth=1; ctx.stroke();
  ctx.fillStyle=color; ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillText(text,x+pad,y-bh/2+4);
  ctx.restore();
  return {w:bw,h:bh};
}
function drawStage(ctx,L,r,list){
  var S=L.stage,C=L.chamber,bar=L.bar,narrow=L.narrow;
  panelBg(ctx,S);
  ctx.textAlign='left'; ctx.textBaseline='alphabetic'; ctx.font='600 '+(narrow?9.2:10.5)+'px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#d8e6f5';
  ctx.fillText('速度选择器 · 组合场（E 向下 + B₁ ⊗ 向里 + B₂ ⊙ 向外）',S.x0+12,S.y0+18);
  if(state.playing){
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='#fbbf24';
    ctx.fillText('演示中 · 离子束前进',S.x1-12,S.y0+18);
  }else if(state.started&&!narrow){
    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='rgba(159,182,201,.82)';
    ctx.fillText('可拖动粒子或底部进度条',S.x1-12,S.y0+18);
  }
  ctx.save();
  rrect(ctx,C.x0,C.y0,C.x1-C.x0,C.y1-C.y0,10);
  ctx.fillStyle='rgba(12,32,54,.58)'; ctx.fill();
  ctx.strokeStyle='rgba(56,189,248,.36)'; ctx.lineWidth=1; ctx.stroke();
  ctx.clip();
  var dotStep=narrow?24:28;
  ctx.strokeStyle='rgba(125,211,252,.30)'; ctx.fillStyle='rgba(125,211,252,.42)'; ctx.lineWidth=1;
  for(var gx=C.x0+16;gx<C.x1-4;gx+=dotStep){
    for(var gy=C.y0+16;gy<C.y1-4;gy+=dotStep){
      ctx.beginPath(); ctx.arc(gx,gy,3.1,0,Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.arc(gx,gy,1.05,0,Math.PI*2); ctx.fill();
    }
  }
  ctx.font='8.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='rgba(125,211,252,.84)';
  ctx.fillText('B₂ ⊙ 垂直纸面向外（分析磁场）',C.x1-9,C.y0+14);
  ctx.restore();
  var srcX=L.srcX,yA=L.yAxis;
  ctx.save();
  ctx.shadowColor='#34d399'; ctx.shadowBlur=8;
  ctx.beginPath(); ctx.arc(srcX,yA,7,0,Math.PI*2); ctx.fillStyle='rgba(52,211,153,.22)'; ctx.fill(); ctx.strokeStyle='#34d399'; ctx.lineWidth=1.7; ctx.stroke();
  ctx.shadowBlur=0;
  ctx.strokeStyle='#d1fae5'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(srcX-3.2,yA); ctx.lineTo(srcX+3.2,yA); ctx.moveTo(srcX,yA-3.2); ctx.lineTo(srcX,yA+3.2); ctx.stroke();
  ctx.restore();
  ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#6ee7b7';
  ctx.fillText(narrow?'源':'离子源',srcX,yA+21);
  var ps=L.selStart,pe=L.selEnd,pyT=L.topY,pyB=L.botY;
  var plateGrad=ctx.createLinearGradient(ps,0,pe,0);
  plateGrad.addColorStop(0,'rgba(248,113,113,.92)'); plateGrad.addColorStop(1,'rgba(251,191,36,.88)');
  ctx.strokeStyle=plateGrad; ctx.lineWidth=4; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(ps,pyT); ctx.lineTo(pe,pyT); ctx.moveTo(ps,pyB); ctx.lineTo(pe,pyB); ctx.stroke();
  ctx.font='700 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center';
  ctx.fillStyle='#f87171'; ctx.fillText('+',ps-10,pyT+4);
  ctx.fillStyle='#60a5fa'; ctx.fillText('−',ps-10,pyB+4);
  ctx.fillStyle='#fca5a5'; ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left';
  ctx.fillText('上板 +',ps+2,pyT-6);
  ctx.fillStyle='#93c5fd'; ctx.fillText('下板 −',ps+2,pyB+12);
  ctx.strokeStyle='rgba(248,113,113,.65)'; ctx.lineWidth=1.1;
  for(var ax=ps+22;ax<pe-6;ax+=narrow?32:36){
    arrow(ctx,ax,pyT+6,ax,pyB-6,'rgba(248,113,113,.55)',1);
  }
  ctx.fillStyle='#fca5a5'; ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center';
  ctx.fillText('E 向下',(ps+pe)/2,pyT-6);
  ctx.fillStyle='rgba(125,211,252,.9)';
  for(var bx=ps+14;bx<pe-4;bx+=narrow?34:38){
    for(var by=pyT+10;by<pyB-4;by+=24){
      ctx.beginPath(); ctx.arc(bx,by,5.2,0,Math.PI*2); ctx.strokeStyle='rgba(125,211,252,.42)'; ctx.lineWidth=1; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx-2.8,by-2.8); ctx.lineTo(bx+2.8,by+2.8); ctx.moveTo(bx+2.8,by-2.8); ctx.lineTo(bx-2.8,by+2.8); ctx.stroke();
    }
  }
  ctx.textAlign='left'; ctx.fillStyle='rgba(125,211,252,.85)'; ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif';
  ctx.fillText('B₁ ⊗ 向里',ps+2,pyB+23);
  ctx.textAlign='right'; ctx.fillStyle='rgba(159,182,201,.8)';
  ctx.fillText('v₀ = E/B₁ 与 m、q 无关',pe-2,pyB+23);
  var slitX=L.slitX, gapH=7;
  ctx.strokeStyle='rgba(216,230,245,.85)'; ctx.lineWidth=2.6; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(slitX,C.y0+2); ctx.lineTo(slitX,yA-gapH); ctx.moveTo(slitX,yA+gapH); ctx.lineTo(slitX,C.y1); ctx.stroke();
  ctx.strokeStyle='rgba(148,163,184,.4)'; ctx.lineWidth=1;
  for(var dy=C.y0+18;dy<C.y1;dy+=18){
    if(Math.abs(dy-yA)<gapH+8) continue;
    ctx.beginPath(); ctx.moveTo(slitX-4,dy); ctx.lineTo(slitX+4,dy); ctx.stroke();
  }
  ctx.font='7.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#cbd5e1';
  ctx.fillText('狭缝 S',slitX,C.y0+13);
  ctx.save(); ctx.setLineDash([4,5]); ctx.strokeStyle='rgba(216,230,245,.35)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(srcX+7,yA); ctx.lineTo(slitX,yA); ctx.stroke(); ctx.restore();
  ctx.beginPath(); ctx.moveTo(slitX-7,yA); ctx.lineTo(slitX+1,yA-3.5); ctx.lineTo(slitX+1,yA+3.5); ctx.closePath(); ctx.fillStyle='rgba(216,230,245,.65)'; ctx.fill();
  var pxM=L.pxPerM;
  if(r.pass&&pxM>0){
    list.forEach(function(it){
      if(it.ion==='alpha') return;
      var rPx=it.rAll*pxM;
      if(rPx<=1) return;
      var sel=it.ion===r.ion;
      drawArc(ctx,slitX,yA,rPx,it.color,sel?0.68:0.26,sel?2.5:1.4);
      var landY=yA+2*rPx;
      if(landY<C.y1-2){
        ctx.beginPath(); ctx.arc(slitX,landY,sel?4:2.6,0,Math.PI*2);
        ctx.fillStyle=it.color; ctx.globalAlpha=sel?1:0.62; ctx.fill(); ctx.globalAlpha=1;
        ctx.font=(sel?'600 ':'')+'8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle=it.color;
        var lab=it.ion==='d'&&(r.ion==='d'||r.ion==='alpha')?'²H⁺/α':it.short;
        ctx.fillText(lab,slitX-7,landY+3);
      }
    });
    if(r.ion==='alpha'){
      var rpA=r.rAll*pxM;
      drawArc(ctx,slitX,yA,rpA,'#f472b6',0.95,2.4,[5,4]);
      var laY=yA+2*rpA;
      ctx.beginPath(); ctx.arc(slitX,laY,5.2,0,Math.PI*2); ctx.strokeStyle='#f472b6'; ctx.lineWidth=1.6; ctx.stroke();
      ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#f472b6';
      ctx.fillText('α 与 ²H⁺ 轨迹重合（m/q 相同）',slitX+10,Math.min(C.y1-8,laY+22));
    }else if(r.ion==='d'){
      ctx.font='8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#f472b6';
      var ldY=yA+2*r.rAll*pxM;
      ctx.fillText('α 与 ²H⁺ 重合',slitX+10,Math.min(C.y1-8,ldY+22));
    }
  }else if(!r.pass){
    ctx.font='600 10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='rgba(148,163,184,.7)';
    ctx.fillText('离子未通过狭缝 · 分析室无离子进入',(C.x0+C.x1)/2,(C.y0+C.y1)/2+14);
  }
  if(r.pass){
    var landYy=yA+2*r.rAll*pxM;
    if(landYy<C.y1+4){
      badge(ctx,slitX+9,landYy-9,'x = 2r = '+fmt(r.rCm*2,2)+' cm',r.color,108);
    }
  }
  var path=buildPath(r,L);
  geom.path=path;
  var frac=clamp(state.phase,0,1);
  var partial=trailPoints(path,frac);
  if(partial.length>1){
    ctx.save(); ctx.strokeStyle=r.color; ctx.lineWidth=r.pass?3.1:2.7; ctx.lineJoin='round'; ctx.lineCap='round';
    ctx.shadowColor=r.color; ctx.shadowBlur=10; ctx.globalAlpha=0.95;
    ctx.beginPath(); ctx.moveTo(partial[0].x,partial[0].y);
    for(var pi=1;pi<partial.length;pi++) ctx.lineTo(partial[pi].x,partial[pi].y);
    ctx.stroke(); ctx.restore();
  }
  var pt=pointAtPath(path,frac);
  if(!r.pass&&frac>=0.999){
    ctx.save();
    ctx.beginPath(); ctx.arc(pt.x,pt.y,10,0,Math.PI*2); ctx.fillStyle='rgba(248,113,113,.18)'; ctx.fill();
    ctx.strokeStyle='#f87171'; ctx.lineWidth=1.5; ctx.stroke();
    ctx.restore();
    var hitLabel=r.code==='high'?'被上极板截获':'被下极板截获';
    var bx=L.selMid-(narrow?42:46), by=r.code==='high'?L.yAxis+38:L.yAxis-18;
    badge(ctx,bx,by,hitLabel,'#f87171',narrow?90:98);
  }
  if(r.pass&&frac>=0.999){
    ctx.beginPath(); ctx.arc(pt.x,pt.y,7.5,0,Math.PI*2); ctx.fillStyle='rgba(255,255,255,.16)'; ctx.fill();
    ctx.strokeStyle=r.color; ctx.lineWidth=1.8; ctx.stroke();
  }
  if(frac>0.001||state.started){
    ctx.save(); ctx.shadowColor=r.color; ctx.shadowBlur=10;
    ctx.beginPath(); ctx.arc(pt.x,pt.y,6.2,0,Math.PI*2); ctx.fillStyle=r.color; ctx.fill();
    ctx.shadowBlur=0; ctx.strokeStyle='#f8fafc'; ctx.lineWidth=1.4; ctx.stroke();
    ctx.restore();
  }
  var pPrev=pointAtPath(path,Math.max(0,frac-0.015));
  var pNext=pointAtPath(path,Math.min(1,frac+0.015));
  var tx=pNext.x-pPrev.x,ty=pNext.y-pPrev.y,tl=Math.hypot(tx,ty)||1; tx/=tl; ty/=tl;
  if(frac>0.001&&pt.x<=C.x1){
    if(!narrow&&frac<0.98){
      arrow(ctx,pt.x+2,pt.y,pt.x+tx*21,pt.y+ty*21,'#fbbf24',1.5);
      ctx.font='7.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#fbbf24';
      ctx.fillText('v',pt.x+tx*24+2,pt.y+ty*24+3);
    }
    if(pt.x<=slitX+2){
      var lenE=16,lenM=clamp(16*r.ratio,7,30);
      arrow(ctx,pt.x,pt.y,pt.x,pt.y+lenE,'#f87171',1.5);
      arrow(ctx,pt.x,pt.y,pt.x,pt.y-lenM,'#34d399',1.5);
      if(!narrow){
        ctx.font='7.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left';
        ctx.fillStyle='#f87171'; ctx.fillText('qE',pt.x+4,pt.y+lenE+2);
        ctx.fillStyle='#34d399'; ctx.fillText('qvB₁',pt.x+4,pt.y-lenM-3);
      }
    }else if(r.pass&&pt.x>slitX-2){
      var rPx=r.rAll*pxM,cx=slitX,cy=yA+rPx;
      var fx=cx-pt.x,fy=cy-pt.y,fl=Math.hypot(fx,fy)||1;
      arrow(ctx,pt.x,pt.y,pt.x+fx/fl*17,pt.y+fy/fl*17,'#34d399',1.5);
      if(!narrow){
        ctx.font='7.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#34d399';
        ctx.fillText('F向心',pt.x+fx/fl*22+2,pt.y+fy/fl*22+3);
      }
    }
  }else if(frac<=0.001&&r.pass&&!narrow){
    var mx=L.selMid,my=L.yAxis;
    arrow(ctx,mx,my,mx+19,my,'#fbbf24',1.5);
    ctx.font='7.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#fbbf24'; ctx.fillText('v',mx+22,my+3);
    ctx.globalAlpha=0.9;
    arrow(ctx,mx,my,mx,my+16,'#f87171',1.3);
    arrow(ctx,mx,my,mx,my-16,'#34d399',1.3);
    ctx.font='7.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left';
    ctx.fillStyle='#f87171'; ctx.fillText('qE',mx+3,my+27);
    ctx.fillStyle='#34d399'; ctx.fillText('qvB₁',mx+3,my-21);
    ctx.globalAlpha=1;
  }
  ctx.strokeStyle='rgba(139,155,176,.35)'; ctx.lineWidth=4; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(bar.x0,bar.y); ctx.lineTo(bar.x1,bar.y); ctx.stroke();
  ctx.strokeStyle=r.color; ctx.lineWidth=4;
  ctx.beginPath(); ctx.moveTo(bar.x0,bar.y); ctx.lineTo(bar.x0+(bar.x1-bar.x0)*frac,bar.y); ctx.stroke();
  ctx.beginPath(); ctx.arc(bar.x0+(bar.x1-bar.x0)*frac,bar.y,5.4,0,Math.PI*2); ctx.fillStyle='#fff3c4'; ctx.fill(); ctx.strokeStyle=r.color; ctx.lineWidth=2; ctx.stroke();
  ctx.font='7.8px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#8b9bb0';
  ctx.fillText('拖动进度条或粒子查看轨迹',bar.x0,bar.y-11);
  ctx.textAlign='right'; ctx.fillStyle='rgba(159,182,201,.82)';
  ctx.fillText('p='+Math.round(frac*100)+'% · v/v₀='+formatRatio(r),bar.x1,bar.y-11);
  return {x0:srcX,yEntry:yA,chamber:C,bar:bar};
}
function draw(){
  if(!els||!els.canvas) return;
  var c=els.canvas,W=c.clientWidth||766,H=c.clientHeight||(W<640?480:390);
  var dpr=Math.min(2,window.devicePixelRatio||1);
  var pw=Math.max(1,Math.round(W*dpr)),ph=Math.max(1,Math.round(H*dpr));
  if(c.width!==pw||c.height!==ph){ c.width=pw; c.height=ph; }
  var ctx=c.getContext('2d'); if(!ctx) return;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  geom.w=W; geom.h=H;
  var r=state.result||resultNow(); if(!r) return;
  var L=getLayout();
  var span=spanOf(state.E,state.B1,state.v5,state.B2);
  L.spanM=span; L.pxPerM=L.avail/span;
  geom.layout=L;
  var list=state.list&&state.list.length?state.list:compare(state.E,state.B1,state.v5,state.B2);
  drawBg(ctx,W,H);
  var hit=drawStage(ctx,L,r,list);
  geom.hit=hit;
}
function hitBar(p){
  var L=geom.layout; if(!L) return false;
  return p.x>=L.bar.x0-14&&p.x<=L.bar.x1+14&&p.y>=L.bar.y-18&&p.y<=L.bar.y+18;
}
function inStage(p){
  var L=geom.layout; if(!L) return false;
  return p.x>=L.stage.x0&&p.x<=L.stage.x1&&p.y>=L.stage.y0+22&&p.y<=L.stage.y1;
}
function progressFromPoint(p){
  var L=geom.layout; if(!L) return state.phase;
  if(hitBar(p)) return clamp((p.x-L.bar.x0)/Math.max(1,L.bar.x1-L.bar.x0),0,1);
  var info=geom.path; if(!info) return state.phase;
  var best=Infinity,bi=0;
  for(var i=0;i<info.pts.length;i++){
    var dx=info.pts[i].x-p.x,dy=info.pts[i].y-p.y,d2=dx*dx+dy*dy;
    if(d2<best){ best=d2; bi=i; }
  }
  return clamp(info.cum[bi]/info.total,0,1);
}
function dragMessage(r,ended){
  if(!r) return '';
  if(state.phase>=0.9999){
    if(r.pass) return '已到达探测板：'+r.label+' 落在 x=2r='+fmt(r.xCm,2)+' cm 处；r=mv/(qB₂)='+fmt(r.rCm,2)+' cm。';
    return '已被'+(r.code==='high'?'上':'下')+'极板截获：v='+vText(r.v5)+(r.code==='high'?' > ':' < ')+'v₀='+vText(r.v0_5)+'，未通过狭缝。';
  }
  var seg=state.phase<splitPhase()?'速度选择器':'磁偏转分析室';
  if(r.pass) return (ended?'已拖动粒子到 p=':'正在拖动粒子：p=')+Math.round(state.phase*100)+'%（'+seg+'）：恰好通过，r='+fmt(r.rCm,2)+' cm，半圆轨迹 180°。';
  return (ended?'已拖动粒子到 p=':'正在拖动粒子：p=')+Math.round(state.phase*100)+'%（'+seg+'）：'+r.shortVerdict+'，未通过狭缝。';
}
function bind(){
  if(bound) return; bound=true;
  cacheEls();
  if(!els.canvas) return;
  if(els.E) els.E.addEventListener('input',function(){ state.E=clamp(parseFloat(els.E.value)||DEFAULT.E,RANGE.Emin,RANGE.Emax); onParamChange('select'); });
  if(els.B1) els.B1.addEventListener('input',function(){ state.B1=clamp(parseFloat(els.B1.value)||DEFAULT.B1,RANGE.B1min,RANGE.B1max); onParamChange('select'); });
  if(els.v) els.v.addEventListener('input',function(){ state.v5=clamp(parseFloat(els.v.value)||DEFAULT.v,RANGE.vmin,RANGE.vmax); onParamChange('select'); });
  if(els.B2) els.B2.addEventListener('input',function(){ state.B2=clamp(parseFloat(els.B2.value)||DEFAULT.B2,RANGE.B2min,RANGE.B2max); onParamChange('analyze'); });
  if(els.ionBtns) els.ionBtns.forEach(function(b){ b.addEventListener('click',function(){ setIon(b.getAttribute('data-ss-ion')); }); });
  if(els.run) els.run.addEventListener('click',toggleRun);
  if(els.reset) els.reset.addEventListener('click',resetAll);
  if(els.save) els.save.addEventListener('click',saveRecord);
  if(els.record) els.record.addEventListener('click',addTrial);
  if(els.csv) els.csv.addEventListener('click',exportCsv);
  if(els.prog) els.prog.addEventListener('input',function(){
    state.playing=false; stopClock();
    state.started=true; state.msg=''; state.saveMsg='';
    state.phase=clamp((parseFloat(els.prog.value)||0)/1000,0,1);
    var rr=state.result||resultNow();
    state.row=rr&&rr.pass&&state.phase>=splitPhase()?'analyze':'select';
    state.msg=dragMessage(rr,false);
    setRunLabel(); updateUi(true);
  });
  function localPos(ev){
    var rect=els.canvas.getBoundingClientRect();
    return {x:(ev.clientX-rect.left)*(geom.w/rect.width||1),y:(ev.clientY-rect.top)*(geom.h/rect.height||1)};
  }
  function onDown(ev){
    var p=localPos(ev); if(!hitBar(p)&&!inStage(p)) return;
    var r=resultNow(); if(!r) return;
    ev.preventDefault();
    if(els.canvas.setPointerCapture&&ev.pointerId!=null){ try{ els.canvas.setPointerCapture(ev.pointerId); }catch(e){  } }
    state.playing=false; stopClock();
    state.started=true; state.dragging=true; state.msg=''; state.saveMsg='';
    state.phase=progressFromPoint(p);
    state.row=r.pass&&state.phase>=splitPhase()?'analyze':'select';
    state.msg=dragMessage(r,false);
    setRunLabel(); updateUi(true);
  }
  function onMove(ev){
    if(!state.dragging) return;
    var p=localPos(ev),r=state.result||resultNow(); if(!r) return;
    ev.preventDefault();
    state.phase=progressFromPoint(p);
    state.row=r.pass&&state.phase>=splitPhase()?'analyze':'select';
    state.msg=dragMessage(r,false);
    updateUi(true);
  }
  function onUp(ev){
    if(!state.dragging) return;
    state.dragging=false;
    var r=state.result||resultNow();
    if(r){
      if(state.phase>=0.9999) state.phase=1;
      state.msg=dragMessage(r,true);
      state.row=r.pass&&state.phase>=splitPhase()?'analyze':'select';
      updateUi(false);
    }
  }
  els.canvas.addEventListener('pointerdown',onDown);
  els.canvas.addEventListener('pointermove',onMove);
  els.canvas.addEventListener('pointerup',onUp);
  els.canvas.addEventListener('pointercancel',onUp);
  window.addEventListener('resize',function(){ if(isVisible()) draw(); });
  if(window.ResizeObserver){ try{ new ResizeObserver(function(){ if(isVisible()) draw(); }).observe(els.canvas); }catch(e){  } }
}
var api={VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,IONS:IONS,ORDER:ORDER,calc:calc,compare:compare,spanOf:spanOf,verdictOf:verdictOf,stateText:stateText,formulaText:formulaText,captionText:captionText,conclusionText:conclusionText,recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,layoutFor:layoutFor,state:state};
api.onShow=function(){
  state.visible=true;
  if(!bound){ bind(); }
  cacheEls();
  state.result=resultNow();
  syncFromState();
  updateUi(false);
  ensureSize();
};
api.onHide=function(){
  state.visible=false; state.playing=false; state.dragging=false; stopClock();
};
function ensureSize(){
  if(!els||!els.canvas) return;
  var c=els.canvas;
  var W=c.clientWidth||766;
  var H=c.clientHeight||(W<640?480:390);
  if(geom.w!==W||geom.h!==H){ geom.w=W; geom.h=H; }
  draw();
}
api.draw=draw;
api.startRun=function(){ startRun(true); };
api.stopRun=function(){ stopRun(false); };
api.toggleRun=toggleRun;
api.resetAll=resetAll;
api.setIon=setIon;
api.addTrial=addTrial;
api.exportCsv=exportCsv;
api.saveRecord=saveRecord;
api.isVisible=isVisible;
api.progressFromPoint=progressFromPoint;
window.PhySelector=api;
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){ if(!bound) bind(); });
else{ bind(); }
})();
