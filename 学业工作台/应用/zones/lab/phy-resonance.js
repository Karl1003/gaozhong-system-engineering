(function(){
'use strict';
var VERSION='1.0.0';
var PI=Math.PI;
var MODES={
  r:{id:'r',label:'纯电阻 R',short:'纯电阻',color:'#94a3b8',hasL:false,hasC:false},
  rl:{id:'rl',label:'电阻 + 电感 RL',short:'RL 串联',color:'#38bdf8',hasL:true,hasC:false},
  rc:{id:'rc',label:'电阻 + 电容 RC',short:'RC 串联',color:'#fbbf24',hasL:false,hasC:true},
  rlc:{id:'rlc',label:'RLC 串联谐振',short:'RLC 串联',color:'#a78bfa',hasL:true,hasC:true}
};
var ORDER=['r','rl','rc','rlc'];
var DEFAULT={mode:'rlc',f:50,R:20,L:0.5,C:20,U:10};
var RANGE={fMin:5,fMax:250,fStep:0.1,RMin:5,RMax:100,RStep:5,LMin:0.1,LMax:1.0,LStep:0.05,CMin:5,CMax:50,CStep:1,UMin:5,UMax:24,UStep:1};
function clamp(v,a,b){ v=Number(v); if(!isFinite(v)) return a; return Math.max(a,Math.min(b,v)); }
function fmt(v,d){ if(v==null||!isFinite(v)) return '—'; d=d==null?2:d; return Number(v).toFixed(d); }
function validMode(m){ return m==='r'||m==='rl'||m==='rc'||m==='rlc'; }
function calc(mode,f,R,L,C,U){
  if(mode&&typeof mode==='object') return calcState(mode);
  if(!validMode(mode)) return null;
  var ff=Number(f),rr=Number(R),ll=Number(L),cc=Number(C),uu=Number(U);
  if(!isFinite(ff)||!isFinite(rr)||!isFinite(ll)||!isFinite(cc)||!isFinite(uu)||ff<=0||rr<=0||ll<=0||cc<=0||uu<=0) return null;
  var M=MODES[mode];
  var omega=2*PI*ff,cfarad=cc*1e-6;
  var XL=M.hasL?omega*ll:0;
  var XC=M.hasC?1/(omega*cfarad):0;
  var X=XL-XC;
  var Z=Math.sqrt(rr*rr+X*X);
  var I=uu/Z;
  var phi=Math.atan2(X,rr)*180/PI;
  var f0=1/(2*PI*Math.sqrt(ll*cfarad));
  var Q=(1/rr)*Math.sqrt(ll/cfarad);
  var code='resistive',phaseShort='纯电阻 · 同相',verdict='';
  if(mode==='r'){
    code='resistive'; phaseShort='纯电阻 · 同相';
    verdict='纯电阻 R：X=0，Z=R='+fmt(rr,1)+' Ω，I='+fmt(I,3)+' A，u 与 i 同相';
  }else if(mode==='rl'){
    code='inductive'; phaseShort='感性 · u 超前 i';
    verdict='RL 串联：XL='+fmt(XL,1)+' Ω>0，Z='+fmt(Z,1)+' Ω，I='+fmt(I,3)+' A，u 超前 i '+fmt(Math.abs(phi),1)+'°';
  }else if(mode==='rc'){
    code='capacitive'; phaseShort='容性 · u 滞后 i';
    verdict='RC 串联：XC='+fmt(XC,1)+' Ω>0，Z='+fmt(Z,1)+' Ω，I='+fmt(I,3)+' A，u 滞后 i '+fmt(Math.abs(phi),1)+'°';
  }else if(Math.abs(X)<=0.03*rr){
    code='resonant'; phaseShort='谐振 · u 与 i 同相';
    verdict='RLC 谐振：XL≈XC='+fmt(XL,1)+' Ω，X≈0，Z≈R='+fmt(Z,1)+' Ω，I='+fmt(I,3)+' A 达最大，u 与 i 同相';
  }else if(X>0){
    code='inductive'; phaseShort='感性 · u 超前 i';
    verdict='RLC 串联呈感性：XL>XC，X='+fmt(X,1)+' Ω，Z='+fmt(Z,1)+' Ω，I='+fmt(I,3)+' A，u 超前 i '+fmt(Math.abs(phi),1)+'°';
  }else{
    code='capacitive'; phaseShort='容性 · u 滞后 i';
    verdict='RLC 串联呈容性：XC>XL，X='+fmt(X,1)+' Ω，Z='+fmt(Z,1)+' Ω，I='+fmt(I,3)+' A，u 滞后 i '+fmt(Math.abs(phi),1)+'°';
  }
  return {
    mode:mode,modeLabel:M.label,modeShort:M.short,color:M.color,hasL:M.hasL,hasC:M.hasC,
    f:ff,R:rr,L:ll,C:cc,U:uu,omega:omega,XL:XL,XC:XC,X:X,Z:Z,I:I,phi:phi,f0:f0,Q:Q,
    UR:I*rr,UL:I*XL,UC:I*XC,cosPhi:rr/Z,
    phaseCode:code,phaseShort:phaseShort,verdict:verdict,shortVerdict:phaseShort.split(' · ')[0]
  };
}
function calcState(st){
  if(!st||!validMode(st.mode)) return null;
  return calc(st.mode,st.f,st.R,st.L,st.C,st.U);
}
function stateLabel(r,playing,started){
  if(!started) return '待观察';
  if(playing) return '自动扫频中';
  if(!r) return '—';
  if(r.mode==='r') return '纯电阻 · 同相';
  if(r.phaseCode==='resonant') return '谐振 · 同相';
  if(r.phaseCode==='inductive') return '感性 · 超前';
  return '容性 · 滞后';
}
function stateText(r,started){
  if(!r) return '参数无效：请检查频率 f、电阻 R、电感 L、电容 C 与电压 U 是否在有效范围内。';
  if(!started) return '待观察：选择纯电阻 / RL / RC / RLC 串联模式，调节频率 f、R、L、C，观察感抗 XL、容抗 XC、阻抗 Z、电流 I 与相位 φ 的变化。';
  if(r.mode==='r') return '纯电阻电路：频率改变时感抗与容抗均为 0，阻抗 Z=R='+fmt(r.R,1)+' Ω 不变，电流 I=U/R='+fmt(r.I,3)+' A，u 与 i 同相（φ=0°）。';
  if(r.mode==='rl') return 'RL 串联：f='+fmt(r.f,1)+' Hz 时 XL=2πfL='+fmt(r.XL,1)+' Ω，Z=√(R²+XL²)='+fmt(r.Z,1)+' Ω，I='+fmt(r.I,3)+' A，u 超前 i '+fmt(Math.abs(r.phi),1)+'°；频率越高或自感 L 越大，感抗越大、电流越小。';
  if(r.mode==='rc') return 'RC 串联：f='+fmt(r.f,1)+' Hz 时 XC=1/(2πfC)='+fmt(r.XC,1)+' Ω，Z=√(R²+XC²)='+fmt(r.Z,1)+' Ω，I='+fmt(r.I,3)+' A，u 滞后 i '+fmt(Math.abs(r.phi),1)+'°；频率越高或电容 C 越大，容抗越小、电流越大。';
  if(r.phaseCode==='resonant') return 'RLC 串联达到谐振：XL='+fmt(r.XL,1)+' Ω ≈ XC='+fmt(r.XC,1)+' Ω，X≈0，Z≈R='+fmt(r.Z,1)+' Ω，I='+fmt(r.I,3)+' A 达到最大，u 与 i 同相；Q='+fmt(r.Q,2)+'，UL=UC=Q·U='+fmt(r.UL,1)+' V，可能高于电源电压 '+fmt(r.U,1)+' V。';
  if(r.phaseCode==='inductive') return 'RLC 串联呈感性：XL='+fmt(r.XL,1)+' Ω > XC='+fmt(r.XC,1)+' Ω，X='+fmt(r.X,1)+' Ω，Z='+fmt(r.Z,1)+' Ω，I='+fmt(r.I,3)+' A，u 超前 i '+fmt(Math.abs(r.phi),1)+'°；当前 f='+fmt(r.f,1)+' Hz 高于 f₀='+fmt(r.f0,1)+' Hz，增大 L 或 C 可使 f₀ 降低。';
  return 'RLC 串联呈容性：XC='+fmt(r.XC,1)+' Ω > XL='+fmt(r.XL,1)+' Ω，X='+fmt(r.X,1)+' Ω，Z='+fmt(r.Z,1)+' Ω，I='+fmt(r.I,3)+' A，u 滞后 i '+fmt(Math.abs(r.phi),1)+'°；当前 f='+fmt(r.f,1)+' Hz 低于 f₀='+fmt(r.f0,1)+' Hz，减小 L 或 C 可使 f₀ 升高。';
}
function formulaOf(r){
  if(!r) return '—';
  if(r.mode==='r') return 'X_L = X_C = 0；Z = R = '+fmt(r.R,1)+' Ω；I = U/Z = '+fmt(r.U,1)+'/'+fmt(r.R,1)+' = '+fmt(r.I,3)+' A；φ = 0°（u 与 i 同相）';
  if(r.mode==='rl') return 'X_L = 2πfL = 2π×'+fmt(r.f,1)+'×'+fmt(r.L,2)+' = '+fmt(r.XL,1)+' Ω；Z = √(R²+X_L²) = '+fmt(r.Z,1)+' Ω；I = U/Z = '+fmt(r.I,3)+' A；φ = arctan(X_L/R) = '+fmt(r.phi,1)+'°';
  if(r.mode==='rc') return 'X_C = 1/(2πfC) = 1/(2π×'+fmt(r.f,1)+'×'+fmt(r.C,0)+' μF) = '+fmt(r.XC,1)+' Ω；Z = √(R²+X_C²) = '+fmt(r.Z,1)+' Ω；I = U/Z = '+fmt(r.I,3)+' A；φ = −arctan(X_C/R) = '+fmt(r.phi,1)+'°';
  return 'X_L = 2πfL = '+fmt(r.XL,1)+' Ω；X_C = 1/(2πfC) = '+fmt(r.XC,1)+' Ω；X = X_L−X_C = '+fmt(r.X,1)+' Ω；Z = √(R²+X²) = '+fmt(r.Z,1)+' Ω；I = U/Z = '+fmt(r.I,3)+' A；f₀ = 1/(2π√(LC)) = '+fmt(r.f0,1)+' Hz；Q = (1/R)√(L/C) = '+fmt(r.Q,2)+(r.phaseCode==='resonant'?'；谐振：X≈0，I≈U/R':'');
}
function captionText(r){
  if(!r) return '—';
  return r.modeLabel+' · f='+fmt(r.f,1)+' Hz · X_L='+fmt(r.XL,1)+' Ω · X_C='+fmt(r.XC,1)+' Ω · Z='+fmt(r.Z,1)+' Ω · I='+fmt(r.I,3)+' A · '+r.phaseShort;
}
function conclusionText(r){
  if(!r) return '—';
  if(r.mode==='r') return '纯电阻电路中，电阻对交变电流的阻碍作用不随频率变化：X_L=X_C=0，Z=R，u 与 i 同相，电流有效值 I=U/R；改变频率时电流表读数不变。';
  if(r.mode==='rl') return '电感线圈对交变电流的阻碍作用叫感抗 X_L=2πfL：自感 L 越大、频率 f 越高，感抗越大；电感“通直流、阻交流，通低频、阻高频”。RL 串联中 Z=√(R²+X_L²)，u 超前 i，φ=arctan(X_L/R)；增大 f 或 L，电流变小、相位差变大。';
  if(r.mode==='rc') return '电容器对交变电流的阻碍作用叫容抗 X_C=1/(2πfC)：电容 C 越大、频率 f 越高，容抗越小；电容器“隔直流、通交流，通高频、阻低频”。RC 串联中 Z=√(R²+X_C²)，u 滞后 i，φ=−arctan(X_C/R)；增大 f 或 C，电流变大、相位差变小。';
  return 'RLC 串联：X_L=2πfL，X_C=1/(2πfC)，X=X_L−X_C，Z=√(R²+X²)。f<f₀ 时 X_C 占优呈容性（u 滞后 i）；f>f₀ 时 X_L 占优呈感性（u 超前 i）；f=f₀=1/(2π√(LC)) 时 X_L=X_C、X=0、Z=R 最小、I=U/R 最大且 u 与 i 同相，这就是串联谐振。品质因数 Q=(1/R)√(L/C)，谐振时 U_L=U_C=Q·U，可能高于电源电压；实际线圈有电阻时 Q 值受限。';
}
function recordOf(r){
  if(!r) return null;
  var experiment='阻抗与谐振 · '+r.modeLabel;
  var summary=r.modeLabel+'｜f='+fmt(r.f,1)+' Hz｜R='+fmt(r.R,1)+' Ω｜L='+fmt(r.L,2)+' H｜C='+fmt(r.C,0)+' μF｜X_L='+fmt(r.XL,1)+' Ω｜X_C='+fmt(r.XC,1)+' Ω｜Z='+fmt(r.Z,1)+' Ω｜I='+fmt(r.I,3)+' A｜φ='+fmt(r.phi,1)+'°｜'+r.phaseShort;
  return {lab:'物理',experiment:experiment,summary:summary,bridge:{source:'phy-resonance',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}};
}
function trialOf(r,n){
  if(!r) return null;
  return {
    n:n,mode:r.mode,modeLabel:r.modeLabel,fText:fmt(r.f,1)+' Hz',
    xlText:r.hasL?fmt(r.XL,1)+' Ω':'—',xcText:r.hasC?fmt(r.XC,1)+' Ω':'—',
    zText:fmt(r.Z,1)+' Ω',iText:fmt(r.I,3)+' A',
    phaseText:r.phaseShort+'（φ='+fmt(r.phi,1)+'°）',conclusion:r.verdict
  };
}
function csvOf(trials){
  var lines=['次数,模式,频率,感抗 XL,容抗 XC,阻抗 Z,电流 I,相位,结论'];
  (trials||[]).forEach(function(t){
    lines.push([t.n,t.modeLabel,t.fText,t.xlText,t.xcText,t.zText,t.iText,t.phaseText,t.conclusion].join(','));
  });
  return lines;
}
function niceMax(v){
  if(!(v>0)) return 1;
  var p=Math.pow(10,Math.floor(Math.log10(v)));
  var n=v/p;
  var m=n<=1?1:n<=1.2?1.2:n<=1.5?1.5:n<=2?2:n<=2.5?2.5:n<=3?3:n<=4?4:n<=5?5:n<=6?6:n<=8?8:10;
  return Math.round(m*p*1e9)/1e9;
}
function curveOf(st){
  if(!st||!validMode(st.mode)) return null;
  var base=calcState(st);
  if(!base) return null;
  var pts=[],maxI=0,i;
  for(i=0;i<=120;i++){
    var xf=RANGE.fMin+(RANGE.fMax-RANGE.fMin)*i/120;
    var rr=calc(st.mode,xf,st.R,st.L,st.C,st.U);
    var y=rr?rr.I:0;
    if(y>maxI) maxI=y;
    pts.push({x:xf,y:y});
  }
  var yMax=niceMax(maxI*1.05);
  return {xMin:RANGE.fMin,xMax:RANGE.fMax,yMin:0,yMax:yMax,yUnit:'A',points:pts,ticks:[5,50,100,150,200,250],currentX:base.f,currentY:base.I,f0:base.f0,showF0:base.mode==='rlc'&&base.f0>=RANGE.fMin&&base.f0<=RANGE.fMax,mode:base.mode,color:base.color};
}
function layoutFor(W,H){
  var w=Math.max(300,Number(W)||766),h=Math.max(360,Number(H)||390),narrow=w<560;
  if(narrow){
    var ty=h-28;
    var sw=w-20;
    return {w:w,h:h,narrow:true,stage:{x:10,y:32,w:sw,h:156},phasor:{x:10,y:196,w:sw,h:92},curve:{x:10,y:296,w:sw,h:Math.max(110,h-58-296)},track:{x:22,y:ty,w:w-44,h:8,hitY:ty,hitH:32},trackLabelY:ty-18};
  }
  var lw=Math.min(340,Math.round(w*0.45)),sx=14;
  return {w:w,h:h,narrow:false,stage:{x:sx,y:34,w:lw,h:178},phasor:{x:sx,y:220,w:lw,h:114},curve:{x:sx+lw+12,y:34,w:w-(sx+lw+12)-14,h:h-90},track:{x:30,y:h-28,w:w-60,h:8,hitY:h-28,hitH:32},trackLabelY:h-46};
}
var PURE={VERSION:VERSION,PI:PI,MODES:MODES,ORDER:ORDER,DEFAULT:DEFAULT,RANGE:RANGE,clamp:clamp,fmt:fmt,validMode:validMode,calc:calc,calcState:calcState,stateLabel:stateLabel,stateText:stateText,formulaText:formulaOf,formulaOf:formulaOf,captionText:captionText,conclusionText:conclusionText,recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,curveOf:curveOf,layoutFor:layoutFor};
if(typeof module==='object'&&module.exports) module.exports=PURE;
if(typeof window!=='undefined') window.PhyResonanceModel=PURE;
})();
