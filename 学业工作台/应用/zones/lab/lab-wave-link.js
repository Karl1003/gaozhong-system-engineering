(function(){
'use strict';
var VERSION='1.0.0';
var STORAGE_KEY='labWaveLink_v1';
var C_LIGHT=299792458;
var COMM_MIN=500,COMM_MAX=1600,COMM_STEP=10;
var OSC_L_MIN=10,OSC_L_MAX=500,OSC_L_STEP=10;
var OSC_C_MIN=20,OSC_C_MAX=1000,OSC_C_STEP=20;
var LOGF_MIN=4,LOGF_MAX=22;
var SOURCE_LABELS={spectrum:'电磁波谱',comm:'无线电发射与接收',osc:'LC 电磁振荡'};
var memoryRaw=null;
function clamp(v,a,b){ v=Number(v); if(!isFinite(v)) return a; return Math.max(a,Math.min(b,v)); }
function trimNum(v){ return String(Number(Number(v).toFixed(4))); }
function fmtFreq(f){
  f=Number(f);
  if(!(f>0)||!isFinite(f)) return '—';
  if(f>=1e12) return trimNum(f/1e12)+' THz';
  if(f>=1e9) return trimNum(f/1e9)+' GHz';
  if(f>=1e6) return trimNum(f/1e6)+' MHz';
  if(f>=1e3) return trimNum(f/1e3)+' kHz';
  return trimNum(f)+' Hz';
}
function logfOf(f){ f=Number(f); if(!(f>0)||!isFinite(f)) return null; return Math.log(f)/Math.LN10; }
function freqOfLogf(logf){ logf=Number(logf); if(!isFinite(logf)) return null; return Math.pow(10,logf); }
function oscFreq(L,C){ L=Number(L); C=Number(C); if(!(L>0)||!(C>0)) return null; return 1/(2*Math.PI*Math.sqrt(L*1e-6*C*1e-12)); }
function oscRange(){
  return {min:oscFreq(OSC_L_MAX,OSC_C_MAX),max:oscFreq(OSC_L_MIN,OSC_C_MIN)};
}
function planSpectrum(f){
  f=Number(f); var lf=logfOf(f); if(lf==null) return null;
  var logf=clamp(lf,LOGF_MIN,LOGF_MAX), applied=freqOfLogf(logf), clamped=Math.abs(logf-lf)>1e-9;
  return {
    target:'spectrum',sourceHz:f,logf:logf,f:applied,requestedHz:f,clamped:clamped,
    diffPct:Math.abs(applied-f)/f*100,
    note:clamped?'目标 f='+fmtFreq(f)+' 超出电磁波谱范围 10 kHz–10 ZHz，已钳制到 '+fmtFreq(applied):'已在电磁波谱中定位 f='+fmtFreq(f)
  };
}
function planComm(f){
  f=Number(f); if(!(f>0)||!isFinite(f)) return null;
  var rawKHz=f/1000, limited=clamp(rawKHz,COMM_MIN,COMM_MAX);
  var fc=clamp(Math.round(limited/COMM_STEP)*COMM_STEP,COMM_MIN,COMM_MAX);
  var applied=fc*1000, clamped=rawKHz<COMM_MIN||rawKHz>COMM_MAX;
  return {
    target:'comm',sourceHz:f,fc:fc,f:applied,requestedKHz:rawKHz,requestedHz:f,clamped:clamped,
    diffPct:Math.abs(applied-f)/f*100,
    note:clamped?'目标 f='+fmtFreq(f)+' 超出中波接收范围 500–1600 kHz，已钳制到 fc='+fc+' kHz':'已带入载波 fc='+fc+' kHz，接收调谐 ft 同步锁定到 '+fc+' kHz'
  };
}
function planOsc(f){
  f=Number(f); if(!(f>0)||!isFinite(f)) return null;
  var rg=oscRange(), target=clamp(f,rg.min,rg.max), clamped=f<rg.min||f>rg.max, best=null;
  for(var L=OSC_L_MIN;L<=OSC_L_MAX;L+=OSC_L_STEP){
    for(var C=OSC_C_MIN;C<=OSC_C_MAX;C+=OSC_C_STEP){
      var ff=oscFreq(L,C), err=Math.abs(ff-target)/target, pref=Math.abs(C-200)/OSC_C_STEP+Math.abs(L-200)/OSC_L_STEP*0.5;
      if(!best||err<best.err-1e-12||(Math.abs(err-best.err)<=1e-12&&pref<best.pref)) best={L:L,C:C,f:ff,err:err,pref:pref};
    }
  }
  var diffPct=Math.abs(best.f-f)/f*100;
  var note=clamped
    ?'目标 f='+fmtFreq(f)+' 超出 LC 振荡范围 225 kHz–11.25 MHz，已钳制到 L='+best.L+' μH、C='+best.C+' pF（f≈'+fmtFreq(best.f)+'）'
    :'已带入 LC 参数 L='+best.L+' μH、C='+best.C+' pF → f≈'+fmtFreq(best.f)+'（与目标相差 '+diffPct.toFixed(2)+'%）';
  return {target:'osc',sourceHz:f,L:best.L,C:best.C,f:best.f,requestedHz:f,clamped:clamped,diffPct:diffPct,note:note};
}
function make(from,to,f){
  f=Number(f);
  if(!SOURCE_LABELS[from]||!SOURCE_LABELS[to]||from===to||!(f>0)||!isFinite(f)) return null;
  return {v:1,from:from,to:to,f:f,ts:Date.now()};
}
function readRaw(){
  try{ if(typeof sessionStorage!=='undefined'&&sessionStorage) return sessionStorage.getItem(STORAGE_KEY); }catch(e){ }
  return memoryRaw;
}
function writeRaw(text){
  memoryRaw=text;
  try{ if(typeof sessionStorage!=='undefined'&&sessionStorage) sessionStorage.setItem(STORAGE_KEY,text); }catch(e){ }
}
function clearRaw(){
  memoryRaw=null;
  try{ if(typeof sessionStorage!=='undefined'&&sessionStorage) sessionStorage.removeItem(STORAGE_KEY); }catch(e){ }
}
function store(link){
  if(!link||typeof link!=='object') return false;
  try{ writeRaw(JSON.stringify(link)); return true; }catch(e){ return false; }
}
function peek(to){
  var raw=readRaw(); if(!raw) return null;
  try{
    var p=JSON.parse(raw);
    if(!p||p.to!==to||!(Number(p.f)>0)||!SOURCE_LABELS[p.from]) return null;
    return p;
  }catch(e){ return null; }
}
function take(to){
  var p=peek(to); if(p) clearRaw();
  return p;
}
function clear(){ clearRaw(); }
function pulse(el){
  if(!el||!el.classList) return;
  el.classList.remove('wl-flash');
  if(typeof el.offsetWidth==='number'){ void el.offsetWidth; }
  el.classList.add('wl-flash');
  if(typeof setTimeout==='function') setTimeout(function(){ el.classList.remove('wl-flash'); },950);
}
var PURE={VERSION:VERSION,STORAGE_KEY:STORAGE_KEY,C_LIGHT:C_LIGHT,COMM_MIN:COMM_MIN,COMM_MAX:COMM_MAX,OSC_L_MIN:OSC_L_MIN,OSC_L_MAX:OSC_L_MAX,OSC_C_MIN:OSC_C_MIN,OSC_C_MAX:OSC_C_MAX,SOURCE_LABELS:SOURCE_LABELS,
  clamp:clamp,fmtFreq:fmtFreq,logfOf:logfOf,freqOfLogf:freqOfLogf,oscFreq:oscFreq,oscRange:oscRange,
  planSpectrum:planSpectrum,planComm:planComm,planOsc:planOsc,make:make,store:store,peek:peek,take:take,clear:clear,pulse:pulse};
if(typeof module==='object'&&module.exports) module.exports=PURE;
if(typeof window!=='undefined') window.LabWaveLink=PURE;
})();
