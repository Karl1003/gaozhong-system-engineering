(function(root,factory){
  if(typeof module==='object'&&module.exports) module.exports=factory();
  else root.PhySpectrumModel=factory();
})(typeof self!=='undefined'?self:this,function(){
'use strict';
var VERSION='1.0.0';
var C=299792458,H=6.62607015e-34,EV=1.602176634e-19;
var RANGE={logFMin:4,logFMax:22,logFStep:0.01,wlMin:380,wlMax:750,wlStep:1};
var DEFAULT={mode:'overview',logf:14.7365,wl:550};
var BANDS=[
  {id:'radio',name:'无线电波',lo:1e4,hi:3e11,color:'#38bdf8',desc:'由振荡电路产生，波长从毫米到数十千米；用于广播、电视、移动通信、雷达与 Wi-Fi。',apps:'广播 / 电视 / 手机 / Wi-Fi / 雷达'},
  {id:'ir',name:'红外线',lo:3e11,hi:3.9e14,color:'#f97316',desc:'波长比红光更长，热效应显著；一切有温度的物体都在辐射红外线。',apps:'红外加热 / 遥控 / 热成像 / 遥感'},
  {id:'visible',name:'可见光',lo:3.9e14,hi:7.9e14,color:'#22c55e',desc:'人眼能看见的电磁波，只占电磁波谱很窄的一段；由红到紫波长变短、频率升高。',apps:'照明 / 视觉 / 颜色 / 摄影 / 光纤通信'},
  {id:'uv',name:'紫外线',lo:7.9e14,hi:3e16,color:'#a78bfa',desc:'波长比紫光更短，荧光效应与杀菌作用显著；适量照射促进维生素 D 合成，过量有害。',apps:'杀菌消毒 / 荧光灯 / 防伪 / 维生素 D 合成'},
  {id:'xray',name:'X 射线',lo:3e16,hi:3e19,color:'#e2e8f0',desc:'波长极短、穿透能力强，能使荧光物质发光并使胶片感光。',apps:'医学透视 / 安检 / 晶体结构分析 / 工业探伤'},
  {id:'gamma',name:'γ 射线',lo:3e19,hi:1e23,color:'#f472b6',desc:'频率最高、波长最短、光子能量最大，电离能力最强；来自原子核衰变等过程。',apps:'核医学 / 放疗 / 金属探伤（需严格防护）'}
];
var BAND_JUMPS={radio:8,ir:13.3,visible:14.7365,uv:15.3,xray:17.5,gamma:20};
var PRESETS=[
  {id:'am',label:'中波 990 kHz',mode:'overview',logf:Math.log10(990e3)},
  {id:'fm',label:'调频 100 MHz',mode:'overview',logf:8},
  {id:'wifi',label:'Wi-Fi 2.4 GHz',mode:'overview',logf:Math.log10(2.4e9)},
  {id:'green',label:'绿光 550 nm',mode:'visible',wl:550}
];
var COLOR_STOPS=[
  {lo:380,hi:430,name:'紫',label:'紫光',hex:'#8b5cf6'},
  {lo:430,hi:490,name:'蓝',label:'蓝光',hex:'#3b82f6'},
  {lo:490,hi:510,name:'青',label:'青光',hex:'#06b6d4'},
  {lo:510,hi:570,name:'绿',label:'绿光',hex:'#22c55e'},
  {lo:570,hi:590,name:'黄',label:'黄光',hex:'#eab308'},
  {lo:590,hi:620,name:'橙',label:'橙光',hex:'#f97316'},
  {lo:620,hi:750,name:'红',label:'红光',hex:'#ef4444'}
];
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function sup(n){
  var map={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
  return String(n).split('').map(function(ch){ return map[ch]||ch; }).join('');
}
function sci(v,d){
  if(v==null||!isFinite(v)) return '—';
  if(v===0) return '0';
  var d0=d==null?2:d;
  var av=Math.abs(v);
  if(av>=0.01&&av<1e4) return Number(v).toFixed(d0);
  var p=Number(v).toExponential(d0).split('e');
  return p[0]+'×10'+sup(parseInt(p[1],10));
}
function fixed(v,d){ if(v==null||!isFinite(v)) return '—'; return Number(v).toFixed(d==null?2:d); }
function lenText(m){
  m=Number(m);
  if(!isFinite(m)||m<=0) return '—';
  if(m>=1000) return fixed(m/1000,1)+' km';
  if(m>=100) return fixed(m,1)+' m';
  if(m>=1) return fixed(m,2)+' m';
  if(m>=0.01) return fixed(m*100,1)+' cm';
  if(m>=1e-3) return fixed(m*1e3,2)+' mm';
  if(m>=1e-6) return fixed(m*1e6,1)+' μm';
  if(m>=1e-9) return fixed(m*1e9,1)+' nm';
  return sci(m*1e12,2)+' pm';
}
function wlColor(wl){
  wl=Number(wl);
  if(!isFinite(wl)||wl<380||wl>750) return null;
  for(var i=0;i<COLOR_STOPS.length;i++){
    var s=COLOR_STOPS[i];
    if(wl>=s.lo&&(wl<s.hi||(i===COLOR_STOPS.length-1&&wl<=s.hi))) return {name:s.name,label:s.label,hex:s.hex};
  }
  return null;
}
function radioSub(f){
  if(f<3e5) return '长波';
  if(f<3e6) return '中波';
  if(f<3e7) return '短波';
  if(f<3e8) return '超短波';
  if(f<3e9) return '微波';
  return '微波（厘米波）';
}
function bandAt(f){
  for(var i=0;i<BANDS.length;i++){
    var b=BANDS[i];
    if(f>=b.lo&&f<b.hi) return b;
  }
  return null;
}
function scaleOf(lambda){
  if(lambda>=1e4) return '十千米级以上';
  if(lambda>=1e2) return '操场 / 建筑尺度';
  if(lambda>=1) return '人体 / 课桌尺度';
  if(lambda>=1e-2) return '厘米级（天线 / 微波器件）';
  if(lambda>=1e-4) return '毫米—亚毫米级';
  if(lambda>=1e-6) return '微米级（细胞 / 细菌）';
  if(lambda>=1e-8) return '纳米级（分子 / 病毒）';
  if(lambda>=1e-10) return '原子尺度（0.1 nm 级）';
  if(lambda>=1e-12) return '原子核尺度';
  return '亚原子核（高能 γ 光子）';
}
function build(mode,logf,wl,f,lambda,lambdaNm,band,detail,color,colorName){
  var energyJ=H*f,eV=energyJ/EV;
  return {mode:mode,logf:logf,wl:wl,f:f,lambda:lambda,lambdaNm:lambdaNm,energyJ:energyJ,energyEV:eV,bandId:band.id,bandName:band.name,bandDetail:detail,color:color,colorName:colorName,bandColor:band.color,desc:band.desc,apps:band.apps,quarter:lambda/4,scale:scaleOf(lambda)};
}
function calc(logf){
  if(typeof logf!=='number'||!isFinite(logf)||logf<RANGE.logFMin||logf>RANGE.logFMax) return null;
  var f=Math.pow(10,logf),lambda=C/f,lambdaNm=lambda*1e9,b=bandAt(f);
  if(!b) return null;
  var color=b.color,colorName='',detail=b.name;
  if(b.id==='radio') detail='无线电波 · '+radioSub(f);
  if(b.id==='visible'){
    var col=wlColor(lambdaNm);
    color=col?col.hex:b.color; colorName=col?col.name:''; detail='可见光'+(col?' · '+col.label:'');
  }
  return build('overview',logf,lambdaNm,f,lambda,lambdaNm,b,detail,color,colorName);
}
function calcVisible(wl){
  if(typeof wl!=='number'||!isFinite(wl)||wl<RANGE.wlMin||wl>RANGE.wlMax) return null;
  var lambda=wl*1e-9,f=C/lambda,col=wlColor(wl),b=BANDS[2];
  return build('visible',Math.log10(f),wl,f,lambda,wl,b,'可见光 · '+col.label,col.hex,col.name);
}
function calcState(state){
  if(!state) return null;
  return state.mode==='visible'?calcVisible(state.wl):calc(state.logf);
}
function stateText(r,playing,started){
  if(playing) return '自动扫频中';
  if(!started) return '待观察';
  return '已定位 · '+r.bandDetail;
}
function captionText(r){
  return r.bandDetail+' · f='+sci(r.f,2)+' Hz · λ='+lenText(r.lambda)+' · E='+sci(r.energyEV,2)+' eV';
}
function formulaOf(r){
  return 'c = λf = 3.00×10⁸ m/s；E = hf（h = 6.63×10⁻³⁴ J·s，1 eV = 1.60×10⁻¹⁹ J）；λ/4 天线 ≈ '+lenText(r.quarter);
}
function conclusionText(r){
  if(r.mode==='visible'){
    return '当前为可见光中的'+r.colorName+'光（λ≈'+fixed(r.wl,0)+' nm）：频率 f='+sci(r.f,2)+' Hz，光子能量 E='+sci(r.energyEV,2)+' eV，λ/4≈'+lenText(r.quarter)+'。可见光只占电磁波谱很窄的一段（约 380–750 nm）：紫光波长最短、频率最高、光子能量最大，红光相反。';
  }
  return '电磁波谱按频率由低到高（波长由长到短）分为无线电波、红外线、可见光、紫外线、X 射线和 γ 射线；当前处于「'+r.bandDetail+'」：λ='+lenText(r.lambda)+'，f='+sci(r.f,2)+' Hz，光子能量 E='+sci(r.energyEV,2)+' eV。真空中所有电磁波都以光速 c 传播，λf=c；频率越高、波长越短、光子能量越大；λ/4≈'+lenText(r.quarter)+'，可用来估量天线长度。';
}
function recordOf(r){
  var experiment='电磁波谱 · '+r.bandName+'（'+(r.mode==='visible'?'λ='+fixed(r.wl,0)+' nm':'f='+sci(r.f,2)+' Hz')+'）';
  var summary='f='+sci(r.f,3)+' Hz；λ='+lenText(r.lambda)+'；E='+sci(r.energyEV,3)+' eV；'+r.bandDetail+'；λ/4='+lenText(r.quarter);
  return {experiment:experiment,summary:summary,bridge:{source:'phy-spectrum',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}};
}
function trialOf(r,n){
  return {n:n,modeLabel:r.mode==='visible'?'可见光':'电磁波谱',f:r.f,lambda:r.lambda,energyEV:r.energyEV,bandText:r.bandDetail,quarter:r.quarter,fText:sci(r.f,2)+' Hz',lambdaText:lenText(r.lambda),energyText:sci(r.energyEV,2)+' eV',quarterText:lenText(r.quarter),conclusion:r.bandDetail+' · '+r.scale};
}
function csvOf(trials){
  var lines=['次数,模式,频率 f/Hz,波长 λ/m,光子能量 E/eV,波段,λ/4 天线/m'];
  (trials||[]).forEach(function(t){
    lines.push([t.n,t.modeLabel,t.f.toExponential(3),t.lambda.toExponential(3),t.energyEV.toExponential(3),t.bandText,t.quarter.toExponential(3)].join(','));
  });
  return lines;
}
function layoutFor(W,H){
  var narrow=W<560,pad=narrow?12:22;
  var strip={x:pad,y:narrow?44:40,w:W-pad*2,h:narrow?36:42,hitY:narrow?62:61,hitH:narrow?42:46};
  var wave={x:pad,y:narrow?96:98,w:W-pad*2,h:narrow?132:114};
  var energy={x:pad,y:narrow?246:226,w:W-pad*2,h:16};
  var cardTop=narrow?288:258,cardH=narrow?46:76,cardGap=8;
  var fullW=W-pad*2,cardW=narrow?fullW:(fullW-cardGap*2)/3,cards=[];
  for(var i=0;i<3;i++){
    cards.push(narrow?{x:pad,y:cardTop+i*(cardH+cardGap),w:cardW,h:cardH}:{x:pad+i*(cardW+cardGap),y:cardTop,w:cardW,h:cardH});
  }
  return {W:W,H:H,narrow:narrow,pad:pad,strip:strip,wave:wave,energy:energy,cards:cards};
}
function valueFromX(px,mode,W){
  var L=layoutFor(W||766,390),frac=clamp((Number(px)-L.strip.x)/Math.max(1,L.strip.w),0,1);
  if(mode==='visible') return Math.round(RANGE.wlMin+frac*(RANGE.wlMax-RANGE.wlMin));
  return Math.round((RANGE.logFMin+frac*(RANGE.logFMax-RANGE.logFMin))*100)/100;
}
function xForLogf(logf,W){ var L=layoutFor(W||766,390); return L.strip.x+((logf-RANGE.logFMin)/(RANGE.logFMax-RANGE.logFMin))*L.strip.w; }
function xForWl(wl,W){ var L=layoutFor(W||766,390); return L.strip.x+((wl-RANGE.wlMin)/(RANGE.wlMax-RANGE.wlMin))*L.strip.w; }
return {VERSION:VERSION,C:C,H:H,EV:EV,RANGE:RANGE,DEFAULT:DEFAULT,BANDS:BANDS,BAND_JUMPS:BAND_JUMPS,PRESETS:PRESETS,COLOR_STOPS:COLOR_STOPS,calc:calc,calcVisible:calcVisible,calcState:calcState,bandAt:bandAt,radioSub:radioSub,wlColor:wlColor,lenText:lenText,sci:sci,fixed:fixed,clamp:clamp,stateText:stateText,captionText:captionText,formulaOf:formulaOf,conclusionText:conclusionText,recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,layoutFor:layoutFor,valueFromX:valueFromX,xForLogf:xForLogf,xForWl:xForWl};
});
