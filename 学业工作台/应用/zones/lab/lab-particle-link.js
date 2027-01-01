(function(){
'use strict';
var VERSION='1.0.0';
var E_CHARGE=1.6e-19, U_MASS=1.67e-27, MEV=1.602176634e-13;
var SOURCE_LABELS={selector:'速度选择器',mass:'质谱仪',cyclo:'回旋加速器'};
var IONS={
  h:{id:'h',label:'质子 ¹H⁺',short:'¹H⁺',name:'质子',m:1,q:1,cyclo:'proton'},
  d:{id:'d',label:'氘核 ²H⁺',short:'²H⁺',name:'氘核',m:2,q:1,cyclo:'deuteron'},
  t:{id:'t',label:'氚核 ³H⁺',short:'³H⁺',name:'氚核',m:3,q:1,cyclo:'triton'},
  alpha:{id:'alpha',label:'α 粒子 ⁴He²⁺',short:'α',name:'α 粒子',m:4,q:2,cyclo:'alpha'}
};
var ALIAS={h:'h','h+':'h','¹h⁺':'h',proton:'h',质子:'h',d:'d','d+':'d','²h⁺':'d',deuteron:'d',氘核:'d',t:'t','t+':'t','³h⁺':'t',triton:'t',氚核:'t',alpha:'alpha',α:'alpha','α粒子':'alpha','⁴he²⁺':'alpha',he:'alpha','helium':'alpha'};
var RANGE={massUMin:500,massUMax:2500,massUStep:100,massBMin:0.2,massBMax:1.0,cycloBMin:0.4,cycloBMax:2.0,cycloBStep:0.1,cycloRMin:0.2,cycloRMax:1.0,cycloRStep:0.05,cycloUMin:20,cycloUMax:200,cycloUStep:10};
var SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};
function clamp(v,a,b){ v=Number(v); if(!isFinite(v)) return a; return Math.max(a,Math.min(b,v)); }
function normIon(ion){
  if(ion==null) return '';
  var s=String(ion).trim().toLowerCase();
  return ALIAS[s]||'';
}
function fmt(v,d){ if(v==null||!isFinite(v)) return '—'; d=d==null?2:d; return Number(v).toFixed(d); }
function sci(v,d){
  v=Number(v)||0; if(v===0) return '0';
  d=d==null?2:d;
  var e=Math.floor(Math.log10(Math.abs(v))), m=v/Math.pow(10,e);
  var ms=m.toFixed(d);
  if(parseFloat(ms)>=10){ m/=10; e+=1; ms=m.toFixed(d); }
  var es=String(e).split('').map(function(c){ return SUP[c]||c; }).join('');
  return ms+'×10'+es;
}
function fmtV(v){ if(!(Number(v)>0)||!isFinite(v)) return '—'; return fmt(Number(v)/1e5,2)+'×10⁵ m/s'; }
function quantize(value,min,max,step){
  var v=Number(value);
  if(!isFinite(v)) return {value:min,clamped:true};
  var n=Math.round((v-min)/step);
  var top=Math.round((max-min)/step);
  n=Math.max(0,Math.min(top,n));
  var q=Number((min+n*step).toFixed(6));
  return {value:q,clamped:v<min-1e-9||v>max+1e-9};
}
function planMass(input){
  var ion=normIon(input&&input.ion); if(!ion) return null;
  var v=Number(input.v); if(!(v>0)||!isFinite(v)) return null;
  var P=IONS[ion], m=P.m*U_MASS, q=P.q*E_CHARGE;
  var Ureq=m*v*v/(2*q);
  var qu=quantize(Ureq,RANGE.massUMin,RANGE.massUMax,RANGE.massUStep);
  var U=qu.value, clampedU=qu.clamped;
  var vApplied=Math.sqrt(2*q*U/m);
  var diffPct=Math.abs(vApplied-v)/v*100;
  var Braw=Number(input.B);
  if(!(Braw>0)||!isFinite(Braw)) Braw=0.5;
  var B=clamp(Braw,RANGE.massBMin,RANGE.massBMax);
  var r=Math.sqrt(2*m*U/q)/B;
  var tHalfNs=Math.PI*m/(q*B)*1e9;
  var rCm=r*100;
  var note='选择器出口 '+P.label+'：v₀='+fmtV(v)+' → 质谱仪对应加速电压 U≈'+fmt(Ureq,0)+' V';
  if(clampedU) note+='，超出质谱仪 500–2500 V 量程，已钳制到 U='+fmt(U,0)+' V（实际 v='+fmtV(vApplied)+'，偏差 '+fmt(diffPct,1)+'%）';
  else note+=' → 取 100 V 步进最近格点 U='+fmt(U,0)+' V（实际 v='+fmtV(vApplied)+'，偏差 '+fmt(diffPct,2)+'%）';
  note+='；质谱仪磁场保持 B='+fmt(B,2)+' T → 半圆半径 r='+fmt(rCm,2)+' cm，t半圆='+fmt(tHalfNs,1)+' ns。';
  var preview='需 U≈'+fmt(Ureq,0)+' V → 取 U='+fmt(U,0)+' V'+(clampedU?'（量程钳制）':'');
  var summary=P.label+'：v='+fmtV(v)+' → U='+fmt(U,0)+' V · B='+fmt(B,2)+' T → v实际='+fmtV(vApplied)+' · r='+fmt(rCm,2)+' cm';
  return {from:'selector',target:'mass',ion:ion,label:P.label,v:v,Ureq:Ureq,U:U,clampedU:clampedU,vApplied:vApplied,diffPct:diffPct,B:B,r:r,rCm:rCm,tHalfNs:tHalfNs,note:note,preview:preview,summary:summary};
}
function planCyclo(input){
  var ion=normIon(input&&input.ion); if(!ion) return null;
  var rawB=Number(input.B); if(!(rawB>0)||!isFinite(rawB)) return null;
  var qb=quantize(rawB,RANGE.cycloBMin,RANGE.cycloBMax,RANGE.cycloBStep);
  var B=qb.value;
  var R=quantize(Number(input.R)||0.5,RANGE.cycloRMin,RANGE.cycloRMax,RANGE.cycloRStep).value;
  var U=quantize(Number(input.U)||100,RANGE.cycloUMin,RANGE.cycloUMax,RANGE.cycloUStep).value;
  var P=IONS[ion], q=P.q*E_CHARGE, m=P.m*U_MASS, Uv=U*1000;
  var f=q*B/(2*Math.PI*m), T=1/f;
  var vmax=q*B*R/m;
  var ekMax=0.5*m*vmax*vmax, ekMaxMeV=ekMax/MEV;
  var nCrossRaw=ekMax/(q*Uv);
  var note='质谱仪分析磁场 B='+fmt(rawB,2)+' T → 回旋加速器同磁场 B='+fmt(B,2)+' T';
  if(qb.clamped) note+='（回旋加速器量程 0.40–2.00 T，已钳制）';
  note+='；带入同种粒子 '+P.label+'，R='+fmt(R,2)+' m、U='+fmt(U,0)+' kV → 回旋频率 f='+fmt(f/1e6,2)+' MHz、vmax='+sci(vmax,2)+' m/s、Ekmax='+fmt(ekMaxMeV,2)+' MeV（约加速 '+Math.round(nCrossRaw)+' 次）。';
  var summary=P.label+'：B='+fmt(rawB,2)+' → '+fmt(B,2)+' T · R='+fmt(R,2)+' m · U='+fmt(U,0)+' kV → f='+fmt(f/1e6,2)+' MHz · Ekmax='+fmt(ekMaxMeV,2)+' MeV';
  return {from:'mass',target:'cyclo',ion:ion,cycloId:P.cyclo,label:P.label,B:B,requestedB:rawB,clampedB:qb.clamped,R:R,U:U,f:f,fMHz:f/1e6,T:T,Tns:T*1e9,vmax:vmax,ekMax:ekMax,ekMaxMeV:ekMaxMeV,nCrossRaw:nCrossRaw,nCross:Math.max(1,Math.floor(nCrossRaw+1e-9)),note:note,summary:summary};
}
function planFor(from,to,input){
  if(from==='selector'&&to==='mass') return planMass(input);
  if(from==='mass'&&to==='cyclo') return planCyclo(input);
  return null;
}
function pulse(el){
  if(!el||!el.classList) return;
  el.classList.remove('pl-flash');
  if(typeof el.offsetWidth==='number') void el.offsetWidth;
  el.classList.add('pl-flash');
  if(typeof setTimeout==='function') setTimeout(function(){ el.classList.remove('pl-flash'); },1000);
}
var PURE={VERSION:VERSION,E_CHARGE:E_CHARGE,U_MASS:U_MASS,MEV:MEV,SOURCE_LABELS:SOURCE_LABELS,IONS:IONS,RANGE:RANGE,
  clamp:clamp,normIon:normIon,fmt:fmt,sci:sci,fmtV:fmtV,quantize:quantize,planMass:planMass,planCyclo:planCyclo,planFor:planFor,pulse:pulse};
if(typeof module==='object'&&module.exports) module.exports=PURE;
if(typeof window==='undefined'||typeof document==='undefined') return;
var bound=false, applying=false;
var els={}, incoming={selector:null,mass:null,cyclo:null}, timers={};
var BAR_HTML={
  selector:function(){
    return '<div class="pl-top"><span class="pl-kicker">组合场链路</span><span class="pl-chain" aria-hidden="true"><b class="pl-node on" aria-current="step">速度选择器</b><i class="pl-arrow">→</i><span class="pl-node">质谱仪</span><i class="pl-arrow">→</i><span class="pl-node">回旋加速器</span></span></div>'+
      '<p class="pl-summary" data-pl-summary></p>'+
      '<div class="pl-actions"><button type="button" class="btn small pl-btn" id="ssSendMass" data-pl-send="mass">送入质谱仪 →</button></div>'+
      '<p class="pl-note" data-pl-note role="status"></p>';
  },
  mass:function(){
    return '<div class="pl-top"><span class="pl-kicker">组合场链路</span><span class="pl-chain" aria-hidden="true"><span class="pl-node done">速度选择器</span><i class="pl-arrow">→</i><b class="pl-node on" aria-current="step">质谱仪</b><i class="pl-arrow">→</i><span class="pl-node">回旋加速器</span></span></div>'+
      '<p class="pl-summary" data-pl-summary></p>'+
      '<div class="pl-actions"><button type="button" class="btn small pl-btn" id="msSendCyclo" data-pl-send="cyclo">送入回旋加速器 →</button><button type="button" class="btn small pl-btn ghost" id="msBackSelector" data-pl-goto="selector">← 回看速度选择器</button></div>'+
      '<p class="pl-note" data-pl-note role="status"></p>';
  },
  cyclo:function(){
    return '<div class="pl-top"><span class="pl-kicker">组合场链路</span><span class="pl-chain" aria-hidden="true"><span class="pl-node done">速度选择器</span><i class="pl-arrow">→</i><span class="pl-node done">质谱仪</span><i class="pl-arrow">→</i><b class="pl-node on" aria-current="step">回旋加速器</b></span></div>'+
      '<p class="pl-summary" data-pl-summary></p>'+
      '<div class="pl-actions"><button type="button" class="btn small pl-btn" id="cyBackMass" data-pl-goto="mass">← 回看质谱仪</button><button type="button" class="btn small pl-btn ghost" id="cyBackSelector" data-pl-goto="selector">← 回看速度选择器</button></div>'+
      '<p class="pl-note" data-pl-note role="status"></p>';
  }
};
function ensureBar(id){
  var panel=document.getElementById('phy-'+id);
  if(!panel) return null;
  var old=panel.querySelector('.pl-bar');
  if(old){ old.parentNode.removeChild(old); }
  var bar=document.createElement('div');
  bar.className='pl-bar';
  bar.setAttribute('data-pl-bar',id);
  bar.setAttribute('role','region');
  bar.setAttribute('aria-label','组合场链路：速度选择器 → 质谱仪 → 回旋加速器');
  bar.innerHTML=BAR_HTML[id]();
  panel.insertBefore(bar,panel.firstChild);
  var refs={root:bar,summary:bar.querySelector('[data-pl-summary]'),note:bar.querySelector('[data-pl-note]')};
  var buttons=bar.querySelectorAll('button');
  for(var i=0;i<buttons.length;i++){
    var b=buttons[i]; refs[b.id]=b;
    b.addEventListener('click',function(ev){
      ev.stopPropagation();
      var send=this.getAttribute('data-pl-send'), goto=this.getAttribute('data-pl-goto');
      if(send==='mass'&&id==='selector') sendMass();
      else if(send==='cyclo'&&id==='mass') sendCyclo();
      else if(goto) openTab(goto);
    });
  }
  els[id]=refs;
  return refs;
}
function openTab(id){
  var tab=document.querySelector('.subtab[data-phy="'+id+'"]');
  if(!tab) return false;
  tab.click();
  return true;
}
function massState(){ return (window.PhyMass&&window.PhyMass.state)||null; }
function selectorResult(){
  var S=window.PhySelector; if(!S||!S.state) return null;
  var st=S.state;
  return st.result||S.calc(st.ion,st.E,st.B1,st.v5,st.B2);
}
function cycloState(){ return (window.PhyCyclo&&window.PhyCyclo.state)||null; }
function pulseBar(id,statusEl){
  var ref=els[id]; if(!ref||!ref.root) return;
  var bar=ref.root;
  bar.classList.remove('pl-incoming');
  if(typeof bar.offsetWidth==='number') void bar.offsetWidth;
  bar.classList.add('pl-incoming');
  if(timers[id]) clearTimeout(timers[id]);
  timers[id]=setTimeout(function(){ bar.classList.remove('pl-incoming'); },1050);
  if(statusEl&&statusEl.classList){ pulse(statusEl); }
}
function sendMass(){
  var S=window.PhySelector, st=S&&S.state; if(!st) return false;
  var r=selectorResult(); if(!r||!r.pass) return false;
  var ms=massState();
  var plan=planFor('selector','mass',{ion:st.ion,v:r.v,B:ms?ms.B:0.5});
  if(!plan) return false;
  applying=true;
  try{
    openTab('mass');
    if(window.PhyMass&&window.PhyMass.setIon) window.PhyMass.setIon(plan.ion);
    var u=document.getElementById('msU');
    if(u){ u.value=String(plan.U); u.dispatchEvent(new Event('input',{bubbles:true})); }
  }finally{ applying=false; }
  incoming.mass={from:'selector',plan:plan,ts:Date.now()};
  pulseBar('mass',document.getElementById('msState'));
  refresh();
  return true;
}
function sendCyclo(){
  var ms=massState(), cy=cycloState(); if(!ms) return false;
  var plan=planFor('mass','cyclo',{ion:ms.ion,B:ms.B,R:cy?cy.R:0.5,U:cy?cy.U:100});
  if(!plan) return false;
  applying=true;
  try{
    openTab('cyclo');
    if(window.PhyCyclo&&window.PhyCyclo.setParticle) window.PhyCyclo.setParticle(plan.cycloId);
    var b=document.getElementById('cyB');
    if(b){ b.value=String(plan.B); b.dispatchEvent(new Event('input',{bubbles:true})); }
  }finally{ applying=false; }
  incoming.cyclo={from:'mass',plan:plan,ts:Date.now()};
  pulseBar('cyclo',document.getElementById('cyState'));
  refresh();
  return true;
}
function refresh(){
  if(!bound) return;
  var S=window.PhySelector, MS=window.PhyMass, CY=window.PhyCyclo;
  if(els.selector&&S&&S.state){
    var r=selectorResult(), ref=els.selector, smBtn=ref.ssSendMass;
    if(r&&smBtn){
      smBtn.disabled=!r.pass;
      smBtn.setAttribute('aria-disabled',r.pass?'false':'true');
      ref.summary.textContent='当前 '+r.label+' · v₀=E/B₁='+fmtV(r.v0_5*1e5)+' · 判定 '+r.shortVerdict+' · 分析室 r='+(r.pass?fmt(r.rCm,2)+' cm':'—')+'。';
      if(!r.pass) ref.note.textContent='当前 v'+(r.code==='high'?' > ':' < ')+'v₀，离子被极板截获；只有 v=v₀ 沿直线通过狭缝后才能送入质谱仪。';
      else{
        var mp=planFor('selector','mass',{ion:S.state.ion,v:r.v,B:MS&&MS.state?MS.state.B:0.5});
        ref.note.textContent='可送入质谱仪：带入 '+r.label+' 与平衡速度，'+mp.preview+'；质谱仪磁场保持 B='+fmt(mp.B,2)+' T。';
      }
    }
  }
  if(els.mass&&MS&&MS.state){
    var mr=MS.calc(MS.state.ion,MS.state.U,MS.state.B), mref=els.mass;
    if(mr){
      mref.summary.textContent='当前 '+mr.label+' · U='+fmt(mr.U,0)+' V · B='+fmt(mr.B,2)+' T → v='+sci(mr.v,2)+' m/s · r='+fmt(mr.rCm,2)+' cm · t半圆='+fmt(mr.tHalfNs,1)+' ns。';
      mref.note.textContent=incoming.mass?('已带入（来自'+SOURCE_LABELS[incoming.mass.from]+'）：'+incoming.mass.plan.note):'下一步送入回旋加速器：带入同种粒子与当前磁场 B；B 低于 0.40 T 时按量程钳制到 0.40 T，保持同粒子同场对照。';
    }
  }
  if(els.cyclo&&CY&&CY.state){
    var cr=CY.calc(CY.state.particle,CY.state.B,CY.state.R,CY.state.U), cref=els.cyclo;
    if(cr){
      cref.summary.textContent='当前 '+cr.particleLabel+' · B='+fmt(cr.B,2)+' T · R='+fmt(cr.R,2)+' m · U='+fmt(cr.U,0)+' kV → f='+fmt(cr.fMHz,2)+' MHz · Ekmax='+fmt(cr.ekMaxMeV,2)+' MeV。';
      cref.note.textContent=incoming.cyclo?('已带入（来自'+SOURCE_LABELS[incoming.cyclo.from]+'）：'+incoming.cyclo.plan.note):'从质谱仪带入同种粒子与同一磁场 B：比较质谱仪的低能半圆分析与回旋加速器的高能回旋加速。';
    }
  }
}
var refreshTimer=0;
function scheduleRefresh(){
  if(refreshTimer) clearTimeout(refreshTimer);
  refreshTimer=setTimeout(function(){ refreshTimer=0; refresh(); },0);
}
function bindPanel(id){
  var panel=document.getElementById('phy-'+id); if(!panel) return;
  panel.addEventListener('input',function(ev){
    if(applying) return;
    if(ev.target&&ev.target.closest&&ev.target.closest('.pl-bar')) return;
    if(incoming[id]) incoming[id]=null;
    scheduleRefresh();
  });
  panel.addEventListener('click',function(ev){
    if(applying) return;
    if(ev.target&&ev.target.closest&&ev.target.closest('.pl-bar')) return;
    if(incoming[id]) incoming[id]=null;
    scheduleRefresh();
  });
}
function init(){
  if(bound) return;
  if(!document.getElementById('phy-selector')||!document.getElementById('phy-mass')||!document.getElementById('phy-cyclo')) return;
  ensureBar('selector'); ensureBar('mass'); ensureBar('cyclo');
  bindPanel('selector'); bindPanel('mass'); bindPanel('cyclo');
  bound=true;
  refresh();
}
PURE.sendMass=sendMass;
PURE.sendCyclo=sendCyclo;
PURE.refresh=refresh;
PURE.isBound=function(){ return bound; };
if(typeof window!=='undefined') window.LabParticleLink=PURE;
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init);
else init();
})();
