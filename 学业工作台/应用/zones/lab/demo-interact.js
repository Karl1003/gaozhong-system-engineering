(function(){
'use strict';
var RAD=Math.PI/180,E=window.LabExact;
function clamp(v,a,b){return v<a?a:(v>b?b:v)}
function snap(v,s){return Math.round(v/s)*s}
function isScene(lab,name){return !!(window.DemoStage&&window.DemoStage.sceneOf&&window.DemoStage.sceneOf(lab).name===name)}
function sceneOf(lab){return window.DemoStage&&window.DemoStage.sceneOf?window.DemoStage.sceneOf(lab).name:''}
function copy(o){var r={};for(var k in o)r[k]=o[k];return r}
function val(v){return E.value(v,200)||E.parseDec(v)}
function fv(v,step){return E.format(val(v,200))}
function mulTrig(coef,deg,name){
  var t=E.trigExact(deg,name);
  if(t)return E.format(E.mul(coef,t));
  var c=E.format(coef);
  return (E.isZero(coef)?'0':((c==='1'?'':c)+' '+name+' '+E.trimNum(deg)+'°'));
}
function trigTerm(coef,deg,name){
  return mulTrig(coef,deg,name);
}
function supports(lab){
  var s=sceneOf(lab);
  if(s==='incline'||s==='projectile'||s==='spring'||s==='gas'||s==='oilfilm'||s==='titration'||s==='mirror')return true;
  if(s==='forces'&&lab&&lab.id==='WL-06')return true;
  return false;
}
function defaults(lab){
  var s=sceneOf(lab);
  if(s==='incline')return {theta:25,mu:0.15};
  if(s==='projectile')return {v0:6,g:10};
  if(s==='spring')return {x:0.10};
  if(s==='forces')return {f1:5,f2:6,ang2:55};
  if(s==='gas')return {v:10};
  if(s==='oilfilm')return {area:0.04};
  if(s==='titration')return {v:12.5};
  if(s==='mirror')return {force:0,user:false};
  return {};
}
function init(lab){return supports(lab)?defaults(lab):{}}
function phAt(v){
  if(v<=0)return 1;
  if(v<19.98){var h=0.1*(20-v)/(20+v);return -Math.log(h)/Math.LN10}
  if(v>20.02){var oh=0.1*(v-20)/(20+v);return 14+Math.log(oh)/Math.LN10}
  return 7;
}
function inclineGeom(th){var L=440,x1=840-Math.cos(th*RAD)*L,y1=410-Math.sin(th*RAD)*L;return {x0:840,y0:410,x1:x1,y1:y1,L:L}}
function springBlockY(x){return 290+(x/0.30)*150}
function forceVec(f1,f2,ang2){
  var a1=-20*RAD,a2=ang2*RAD;
  var x1=f1*Math.cos(a1),y1=f1*Math.sin(a1),x2=f2*Math.cos(a2),y2=f2*Math.sin(a2);
  return {x1:x1,y1:y1,x2:x2,y2:y2,rx:x1+x2,ry:y1+y2};
}
function gasPistonY(v){return 160+(1-(v-4)/16)*190}
function oilRx(area){return 120+(area/0.08)*180}
var MIRROR_FMAX=20;
function ease01(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function mirrorForce(k,env){
  k=k||{};
  if(k.user)return clamp(Number(k.force)||0,0,MIRROR_FMAX);
  var e=env||{},p=ease01(typeof e.p==='number'?e.p:0);
  if(e.step===2)return MIRROR_FMAX*p;
  if(e.step===3)return MIRROR_FMAX*(1-p);
  return 0;
}
function mirrorVals(k,env){
  var F=mirrorForce(k,env),Fq=Math.round(F*10)/10,Fex=E.fromNumber(Fq,20)||E.rat(0,1);
  var deltaEx=E.mul(E.rat(3,5),Fex),dispEx=E.mul(E.rat(6,125),Fex);
  var alphaDeg=Fq*0.000229183;
  return {F:F,Fq:Fq,FStr:Fq.toFixed(1),deltaEx:deltaEx,deltaStr:E.toNumber(deltaEx).toFixed(1),alphaMilliDeg:alphaDeg*1000,alphaDegStr:alphaDeg.toFixed(4),dispEx:dispEx,dispStr:E.toNumber(dispEx).toFixed(2),dispNum:Fq*0.048,user:!!k.user};
}
function curvePtX(v){return 600+230*(v/25)}
function curvePtY(ph){return 150+200*(1-clamp(ph/14,0,1))}
function inclineVals(k){
  var th=Math.round(k.theta),mu=val(k.mu),G=E.int(10),sin=E.trigExact(th,'sin'),cos=E.trigExact(th,'cos');
  var N=cos?E.mul(G,cos):null,f=null,a=null,aStr='',state='',zero=false;
  if(N)f=E.mul(mu,N);
  if(sin&&cos){
    var raw=E.mul(G,E.sub(sin,E.mul(mu,cos)));
    if(E.toNumber(raw)<=1e-9){a=E.int(0);aStr='0';zero=true;state='（保持静止）'}
    else{a=raw;aStr=E.format(raw)}
  }else{
    var anum=Math.max(0,10*(Math.sin(th*RAD)-k.mu*Math.cos(th*RAD)));
    if(anum<=1e-9){aStr='0';zero=true;state='（保持静止）'}
    else if(E.isZero(mu)){aStr='10 sin '+E.trimNum(th)+'°'}
    else{
      var muStr=E.format(mu);
      aStr='10(sin '+E.trimNum(th)+'° − '+(muStr==='1'?'':muStr+' ')+'cos '+E.trimNum(th)+'°)';
    }
  }
  var NStr=N?E.format(N):'10 cos '+E.trimNum(th)+'°';
  var fStr='';
  if(f)fStr=E.format(f);
  else if(E.isZero(mu))fStr='0';
  else{
    var c=val(E.toNumber(mu)*10);
    var cStr=E.format(c);
    fStr=(cStr==='1'?'':cStr+' ')+'cos '+E.trimNum(th)+'°';
  }
  return {th:th,mu:mu,G:G,sin:sin,cos:cos,N:N,f:f,a:a,aStr:aStr,state:state,zero:zero,NStr:NStr,fStr:fStr};
}
function handles(lab,k,env){
  var s=sceneOf(lab),out=[];
  if(s==='incline'){
    var g=inclineGeom(k.theta);
    out.push({key:'theta',x:g.x1,y:g.y1,r:13,label:'倾角 θ',value:E.trimNum(k.theta)+'°'});
    out.push({key:'mu',x:160+(k.mu/0.8)*130,y:462,r:11,label:'动摩擦因数 μ',value:E.format(val(k.mu))});
  }else if(s==='projectile'){
    out.push({key:'v0',x:140+k.v0*9,y:140,r:13,label:'初速度 v₀',value:E.format(val(k.v0))+' m·s⁻¹'});
    out.push({key:'g',x:640+((k.g-6)/6)*200,y:482,r:11,label:'重力加速度 g',value:E.format(val(k.g))+' m·s⁻²'});
  }else if(s==='spring'){
    out.push({key:'x',x:325,y:springBlockY(k.x),r:24,label:'形变量 x',value:E.format(val(k.x))+' m'});
  }else if(s==='forces'&&lab&&lab.id==='WL-06'){
    var ox=430,oy=300,v=forceVec(k.f1,k.f2,k.ang2),sc=26;
    out.push({key:'f1',x:ox+v.x1*sc,y:oy+v.y1*sc,r:14,label:'F₁',value:E.trimNum(k.f1)+' N'});
    out.push({key:'f2',x:ox+v.x2*sc,y:oy+v.y2*sc,r:14,label:'F₂',value:E.trimNum(k.f2)+' N'});
  }else if(s==='gas'){
    out.push({key:'v',x:340,y:gasPistonY(k.v),r:14,label:'体积 V',value:E.format(val(k.v))+' mL'});
  }else if(s==='oilfilm'){
    out.push({key:'area',x:400+oilRx(k.area),y:310,r:14,label:'油膜面积 S',value:E.format(val(k.area))+' m²'});
  }else if(s==='titration'){
    var ph=phAt(k.v);
    out.push({key:'v',x:curvePtX(k.v),y:curvePtY(ph),r:15,label:'滴入体积 V',value:k.v.toFixed(2)+' mL'});
  }else if(s==='mirror'){
    var mf=mirrorForce(k,env);
    out.push({key:'force',x:170+(mf/MIRROR_FMAX)*250,y:486,r:14,label:'按压力度 F',value:mf.toFixed(1)+' N'});
  }
  return out;
}
function hit(lab,k,x,y,env){
  var hs=handles(lab,k||{},env);
  for(var i=0;i<hs.length;i++){
    var h=hs[i],dx=x-h.x,dy=y-h.y;
    if(dx*dx+dy*dy<=(h.r+8)*(h.r+8))return h.key;
  }
  return null;
}
function apply(lab,kOf,key,x,y){
  var s=sceneOf(lab),k=kOf||{};
  if(s==='incline'){
    if(key==='theta'){var g=inclineGeom(k.theta);k.theta=snap(clamp(Math.atan2(g.y0-y,g.x0-x)/RAD,5,55),1)}
    if(key==='mu')k.mu=snap(clamp(((x-160)/130)*0.8,0,0.8),0.01);
  }else if(s==='projectile'){
    if(key==='v0')k.v0=snap(clamp((x-140)/9,2,10),0.5);
    if(key==='g')k.g=snap(clamp(((x-640)/200)*6+6,6,12),0.5);
  }else if(s==='spring'){
    if(key==='x')k.x=snap(clamp((y-290)/150*0.30,0,0.30),0.05);
  }else if(s==='forces'&&lab&&lab.id==='WL-06'){
    var ox=430,oy=300,sc=26;
    if(key==='f1')k.f1=snap(clamp(Math.hypot(x-ox,y-oy)/sc,2,9),1);
    if(key==='f2'){k.f2=snap(clamp(Math.hypot(x-ox,y-oy)/sc,2,9),1);k.ang2=snap(clamp(Math.atan2(y-oy,x-ox)/RAD,15,95),1)}
  }else if(s==='gas'){
    if(key==='v')k.v=snap(clamp(4+(1-(y-160)/190)*16,4,20),0.5);
  }else if(s==='oilfilm'){
    if(key==='area')k.area=snap(clamp(((x-400-120)/180)*0.08,0.01,0.08),0.005);
  }else if(s==='titration'){
    if(key==='v')k.v=Math.round(clamp(((x-600)/230)*25,0,25)*10)/10;
  }else if(s==='mirror'){
    if(key==='force'){k.force=snap(clamp(((x-170)/250)*MIRROR_FMAX,0,MIRROR_FMAX),0.5);k.user=true}
  }
  return k;
}
function projectileVals(k,p){
  var v0=val(k.v0),g=val(k.g),T2=E.div(E.int(10),g),T=E.sqrt(T2),Tnum=Math.sqrt(10/k.g);
  var pr=E.fromNumber(p,20)||E.rat(0,1),prStr=E.format(pr);
  var tEx=T?E.mul(pr,T):null,xEx=tEx?E.mul(v0,tEx):null,yEx=E.mul(E.int(5),E.mul(pr,pr));
  var vy2=E.mul(E.int(10),g),vyEx=E.sqrt(vy2);
  var tStr=tEx?E.format(tEx):((prStr==='1'?'':prStr+' ')+'√(10/'+E.format(g)+')');
  var xStr=xEx?E.format(xEx):((E.format(v0)==='1'?'':E.format(v0)+' ')+tStr);
  var yStr=E.format(yEx);
  var vyStr=vyEx?E.format(E.mul(pr,vyEx)):((prStr==='1'?'':prStr+' ')+E.sqrtWrap(vy2));
  return {v0:v0,g:g,v0Str:E.format(v0),gStr:E.format(g),tStr:tStr,xStr:xStr,yStr:yStr,vyStr:vyStr,Tnum:Tnum,tNum:p*Tnum,xNum:k.v0*p*Tnum,yNum:5*p*p,vyNum:p*Math.sqrt(10*k.g),pr:pr};
}
function forceVals(k){
  var f1=E.int(Math.round(k.f1)),f2=E.int(Math.round(k.f2)),alpha=Math.round(k.ang2)+20;
  var r2base=E.add(E.mul(f1,f1),E.mul(f2,f2)),cross=E.mul(E.int(2),E.mul(f1,f2)),cosA=E.trigExact(alpha,'cos');
  var Rstr;
  if(cosA)Rstr=E.sqrtWrap(E.add(r2base,E.mul(cross,cosA)));
  else{
    var coeff=E.format(cross);
    Rstr='√('+E.format(r2base)+' + '+(coeff==='1'?'':coeff+' ')+'cos '+alpha+'°)';
  }
  var d2=Math.round(k.ang2);
  return {f1:f1,f2:f2,f1Str:E.format(f1),f2Str:E.format(f2),alpha:alpha,Rstr:Rstr,fxStr:'F₁ cos 20° + F₂ cos '+d2+'°',fyStr:'F₂ sin '+d2+'° − F₁ sin 20°',d2:d2};
}
function gasVals(k){
  var Vex=val(k.v),Pex=E.div(E.int(1200),Vex);
  return {Vex:Vex,Pex:Pex,VStr:E.format(Vex),PStr:E.format(Pex)};
}
function oilVals(k){
  var Sex=val(k.area),dEx=E.div(E.rat(3,50),Sex),dNum=((0.03/500)*1e-6/k.area)*1e9;
  return {Sex:Sex,dEx:dEx,SStr:E.format(Sex),dStr:E.format(dEx),dNum:dNum};
}
function springVals(k){
  var xex=val(k.x),Fex=E.mul(E.int(40),xex),xFrac=E.format(xex),xcm=E.format(E.mul(xex,E.int(100)));
  return {xex:xex,Fex:Fex,xFrac:xFrac,xcm:xcm,FStr:E.format(Fex)};
}
function live(lab,k,env){
  if(!supports(lab))return null;
  var s=sceneOf(lab),e=env||{},p=clamp(typeof e.p==='number'?e.p:0,0,1);
  k=k||defaults(lab);
  if(s==='incline'){
    var iv=inclineVals(k),th=iv.th;
    return {
      rows:[
        {k:'倾角 θ',v:th+'°'},
        {k:'动摩擦因数 μ',v:E.format(iv.mu)},
        {k:'加速度 a',v:iv.aStr+iv.state+' m·s⁻²',tone:iv.zero?'warn':'ok'},
        {k:'支持力 N = mg cosθ',v:iv.NStr+' N'},
        {k:'摩擦力 f = μN',v:iv.fStr+' N'}
      ],
      curve:{fn:function(u){var t=(5+u*50)*RAD;return Math.max(0,10*(Math.sin(t)-k.mu*Math.cos(t)))},u:(th-5)/50,label:'a–θ 曲线',unit:' m·s⁻²',fmt:function(){return iv.aStr+iv.state}}
    };
  }
  if(s==='projectile'){
    var pv=projectileVals(k,p);
    return {
      rows:[
        {k:'初速度 v₀',v:pv.v0Str+' m·s⁻¹'},
        {k:'重力加速度 g',v:pv.gStr+' m·s⁻²（虚拟演示可调）'},
        {k:'飞行时间 t = pT，T = √(2H/g)',v:pv.tStr+' s'},
        {k:'水平位移 x = v₀t',v:pv.xStr+' m'},
        {k:'竖直位移 y = ½gt²',v:pv.yStr+' m'},
        {k:'竖直速度 v_y = gt',v:pv.vyStr+' m·s⁻¹'}
      ],
      curve:{fn:function(u){var tt=u*pv.Tnum;return 0.5*k.g*tt*tt},u:p,label:'轨迹 y',unit:' m',fmt:function(){return pv.yStr}}
    };
  }
  if(s==='spring'){
    var sv=springVals(k);
    return {
      rows:[
        {k:'形变量 x',v:sv.xFrac+' m（'+sv.xcm+' cm）'},
        {k:'弹力 F = kx',v:sv.FStr+' N'},
        {k:'劲度系数 k',v:'40 N/m'},
        {k:'比例关系',v:'F ∝ x（弹性限度内）'}
      ],
      curve:{fn:function(u){return 40*(u*0.30)},u:E.toNumber(sv.xex)/0.30,label:'F–x 图线',unit:' N',fmt:function(){return sv.FStr}}
    };
  }
  if(s==='forces'&&lab&&lab.id==='WL-06'){
    var qv=forceVals(k);
    return {
      rows:[
        {k:'分力 F₁',v:qv.f1Str+' N'},
        {k:'分力 F₂',v:qv.f2Str+' N'},
        {k:'两分力夹角 α',v:qv.alpha+'°'},
        {k:'合力 F合 = √(F₁²+F₂²+2F₁F₂cosα)',v:qv.Rstr+' N',tone:'ok'},
        {k:'正交分量',v:'F_x = '+qv.fxStr+'；F_y = '+qv.fyStr},
        {k:'合力方向 β',v:'tan β = F_y / F_x'}
      ],
      curve:{fn:function(u){var a=(15+u*80+20)*RAD;return Math.sqrt(k.f1*k.f1+k.f2*k.f2+2*k.f1*k.f2*Math.cos(a))},u:(k.ang2-15)/80,label:'F合–夹角 α',unit:' N',fmt:function(){return qv.Rstr}}
    };
  }
  if(s==='gas'){
    var gv=gasVals(k);
    return {
      rows:[
        {k:'体积 V',v:gv.VStr+' mL'},
        {k:'压强 p',v:gv.PStr+' kPa'},
        {k:'pV 乘积',v:'1200 kPa·mL',tone:'ok'},
        {k:'条件',v:'恒温（虚拟演示）'}
      ],
      curve:{fn:function(u){return 1200/(4+u*16)},u:(k.v-4)/16,label:'等温线 p–V',unit:' kPa',fmt:function(){return 'p = '+gv.PStr}}
    };
  }
  if(s==='oilfilm'){
    var ov=oilVals(k);
    return {
      rows:[
        {k:'油膜面积 S',v:ov.SStr+' m²'},
        {k:'纯油酸体积 V',v:'6×10⁻⁵ mL = 3/50000 mL'},
        {k:'分子直径 d = V/S',v:ov.dStr+' nm',tone:'ok'},
        {k:'数量级',v:'10⁻⁹ m（d = 3/(50S) nm）',tone:ov.dNum>=0.5&&ov.dNum<=10?'ok':'warn'}
      ],
      curve:{fn:function(u){var a=0.01+u*0.07;return ((0.03/500)*1e-6/a)*1e9},u:(k.area-0.01)/0.07,label:'d–S 曲线',unit:' nm',fmt:function(){return 'd = '+ov.dStr}}
    };
  }
  if(s==='titration'){
    var vol=k.v,ph=phAt(vol),state=vol<19.9?'突跃前，pH 缓变':(vol<20.05?'接近终点，酚酞将变色':(vol<=20.15?'滴定突跃范围':'碱过量，pH 趋于 12～13'));
    return {
      rows:[
        {k:'滴入 NaOH 体积',v:vol.toFixed(2)+' mL'},
        {k:'pH',v:ph.toFixed(2),tone:Math.abs(vol-20)<0.2?'ok':''},
        {k:'状态',v:state},
        {k:'待测盐酸浓度',v:'0.100 mol·L⁻¹（1/10 mol·L⁻¹）'}
      ],
      curve:{fn:function(u){return phAt(u*25)},u:vol/25,label:'pH–V 滴定曲线',unit:''}
    };
  }
  if(s==='mirror'){
    var mv=mirrorVals(k,env),moving=mv.F>0.05;
    return {
      rows:[
        {k:'按压力度 F',v:mv.FStr+' N'},
        {k:'桌面形变 δ',v:mv.deltaStr+' μm（示意放大）'},
        {k:'镜面转角 α',v:mv.alphaDegStr+'°（示意放大）'},
        {k:'墙上光斑位移 Δy',v:mv.dispStr+' mm',tone:moving?'warn':'ok'},
        {k:'光斑状态',v:moving?'向下移动':'在基准位（松手回原位）',tone:moving?'warn':'ok'},
        {k:'控制方式',v:mv.user?'手动：拖回 0 N 或点重置恢复自动':'自动演示：第 2 步按压、第 3 步松手'}
      ],
      curve:{fn:function(u){return 0.048*(u*20)},u:mv.F/20,label:'光斑位移 Δ–F',unit:'',fmt:function(){return 'Δ = '+mv.dispStr+' mm'}}
    };
  }
  return null;
}
function drawHandles(ctx,lab,k,env){
  if(!supports(lab))return;
  var p=(env&&env.pal)||{amber:'#e69f00',bg:'#ffffff',text:'#15212b',acc:'#0072b2'};
  var hs=handles(lab,k||{},env);
  ctx.save();
  if(sceneOf(lab)==='incline'){
    ctx.strokeStyle=p.text;ctx.globalAlpha=.35;ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(160,462);ctx.lineTo(290,462);ctx.stroke();ctx.globalAlpha=1;
    ctx.font='11px "Microsoft YaHei",sans-serif';ctx.fillStyle=p.text;
    ctx.fillText('μ 0',160,481);ctx.fillText('0.8',276,481);
  }
  if(sceneOf(lab)==='projectile'){
    ctx.strokeStyle=p.text;ctx.globalAlpha=.35;ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(640,482);ctx.lineTo(840,482);ctx.stroke();ctx.globalAlpha=1;
    ctx.font='11px "Microsoft YaHei",sans-serif';ctx.fillStyle=p.text;
    ctx.fillText('g 6',614,501);ctx.fillText('12 m·s⁻²',810,501);
  }
  if(sceneOf(lab)==='mirror'){
    ctx.strokeStyle=p.text;ctx.globalAlpha=.35;ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(170,486);ctx.lineTo(420,486);ctx.stroke();ctx.globalAlpha=1;
    ctx.font='11px "Microsoft YaHei",sans-serif';ctx.fillStyle=p.text;
    ctx.fillText('0 N',154,510);ctx.fillText('20 N',404,510);
  }
  for(var i=0;i<hs.length;i++){
    var h=hs[i];
    ctx.beginPath();ctx.arc(h.x,h.y,h.r+5,0,Math.PI*2);ctx.strokeStyle=p.amber;ctx.globalAlpha=.35;ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
    ctx.beginPath();ctx.arc(h.x,h.y,8,0,Math.PI*2);ctx.fillStyle=p.amber;ctx.fill();ctx.strokeStyle=p.bg;ctx.lineWidth=2.5;ctx.stroke();
    ctx.beginPath();ctx.arc(h.x,h.y,2.6,0,Math.PI*2);ctx.fillStyle=p.bg;ctx.fill();
    var txt=h.label+' '+h.value;
    ctx.font='600 11px "Microsoft YaHei",sans-serif';
    var tw=ctx.measureText(txt).width+12;
    var bx=clamp(h.x+16,8,952-tw),by=clamp(h.y-26,48,500);
    ctx.fillStyle=p.bg;ctx.globalAlpha=.9;ctx.beginPath();ctx.rect(bx,by,tw,20);ctx.fill();ctx.globalAlpha=1;
    ctx.strokeStyle=p.amber;ctx.lineWidth=1;ctx.strokeRect(bx+.5,by+.5,tw-1,19);
    ctx.fillStyle=p.text;ctx.fillText(txt,bx+6,by+14);
  }
  ctx.restore();
}
window.DemoInteract={
  version:'1.2.0',
  supports:supports,
  defaults:defaults,
  init:init,
  handles:handles,
  hit:hit,
  apply:apply,
  live:live,
  draw:drawHandles,
  inclineVals:inclineVals,
  projectileVals:projectileVals,
  springVals:springVals,
  forceVals:forceVals,
  gasVals:gasVals,
  oilVals:oilVals,
  MIRROR_FMAX:MIRROR_FMAX,
  mirrorForce:mirrorForce,
  mirrorVals:mirrorVals,
  sceneOf:sceneOf,
  clamp:clamp,
  snap:snap,
  forceVec:forceVec,
  inclineGeom:inclineGeom,
  springBlockY:springBlockY,
  gasPistonY:gasPistonY,
  oilRx:oilRx,
  phAt:phAt,
  curvePtX:curvePtX,
  curvePtY:curvePtY
};
})();