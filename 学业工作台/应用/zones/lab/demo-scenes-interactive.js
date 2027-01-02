(function(){
'use strict';
if(!window.DemoStage||!window.DemoInteract)return;
var I=window.DemoInteract,E=window.LabExact,RAD=Math.PI/180;
function tx(c,s,x,y,size,col,align,weight){c.save();c.fillStyle=col;c.font=(weight||500)+' '+(size||12)+'px "Microsoft YaHei","PingFang SC",sans-serif';c.textAlign=align||'left';c.textBaseline='middle';c.fillText(String(s),x,y);c.restore()}
function ln(c,x1,y1,x2,y2,col,w,dash){c.save();c.strokeStyle=col;c.lineWidth=w||1.5;if(dash)c.setLineDash(dash);c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.restore()}
function arw(c,x1,y1,x2,y2,col,w,head){var a=Math.atan2(y2-y1,x2-x1),h=head||9;ln(c,x1,y1,x2,y2,col,w||2.2);c.save();c.fillStyle=col;c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-h*Math.cos(a-0.42),y2-h*Math.sin(a-0.42));c.lineTo(x2-h*Math.cos(a+0.42),y2-h*Math.sin(a+0.42));c.closePath();c.fill();c.restore()}
function dot(c,x,y,r,fill,stroke,w){c.save();c.beginPath();c.arc(x,y,r||4,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w||2;c.stroke()}c.restore()}
function rr(c,x,y,w,h,r,fill,stroke,lw){r=Math.min(r,w/2,h/2);c.save();c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||1.5;c.stroke()}c.restore()}
function chip(c,s,x,y,fg,bg,border){c.save();c.font='500 11px "Microsoft YaHei",sans-serif';var w=c.measureText(String(s)).width+14;c.restore();rr(c,x,y-10,w,20,5,bg,fg,1);tx(c,s,x+7,y,11,fg,'left',600);return w}
function sceneName(lab){return window.DemoStage.sceneOf(lab).name}
function pal(env){return (env&&env.pal)||window.DemoStage.palette()}
function fallbackKnobs(lab,env){return (env&&env.k)||I.defaults(lab)}
function trigLabel(coef,deg,name){
  var t=E.trigExact(deg,name),c=E.format(E.int(coef));
  if(t)return E.format(E.mul(E.int(coef),t));
  return (c==='1'?'':c+' ')+name+' '+E.trimNum(deg)+'°';
}
function drawIncline(c,l,e){
  var p=pal(e),k=fallbackKnobs(l,e),th=k.theta*RAD,g=I.inclineGeom(k.theta),mg=10,iv=I.inclineVals(k);
  var a=Math.max(0,10*(Math.sin(th)-k.mu*Math.cos(th)));
  ln(c,140,410,860,410,p.line,2.5);
  c.save();c.beginPath();c.moveTo(g.x1,g.y1);c.lineTo(g.x0,g.y0);c.lineTo(g.x1,g.y0);c.closePath();c.fillStyle='rgba(80,130,160,.08)';c.fill();c.restore();
  ln(c,g.x1,g.y1,g.x0,g.y0,p.line,3);
  var u=0.22+0.56*(function(t){return t<0?0:(t>1?1:t*t*(3-2*t))})(e.p);
  var bx=g.x1+(g.x0-g.x1)*u,by=g.y1+(g.y0-g.y1)*u;
  var nx=Math.sin(th),ny=-Math.cos(th),cx=bx+nx*18,cy=by+ny*18;
  c.save();c.translate(bx,by);c.rotate(th);rr(c,-28,-36,56,26,6,p.panel2,p.acc,2);dot(c,-16,-6,5,p.panel,p.line,1.5);dot(c,16,-6,5,p.panel,p.line,1.5);c.restore();
  var sc=6.2;
  arw(c,cx,cy,cx,cy+mg*sc,p.red,2.6);tx(c,'mg = 10 N',cx+8,cy+mg*sc-4,11,p.red,'left',600);
  var downX=Math.cos(th),downY=Math.sin(th);
  arw(c,cx,cy,cx+downX*mg*Math.sin(th)*sc,cy+downY*mg*Math.sin(th)*sc,p.amber,2,7);
  tx(c,'mg sinθ = '+trigLabel(10,iv.th,'sin')+' N',cx+downX*mg*Math.sin(th)*sc+6,cy+downY*mg*Math.sin(th)*sc+10,10,p.amber);
  arw(c,cx,cy,cx-downX*mg*Math.cos(th)*sc,cy-downY*mg*Math.cos(th)*sc,p.muted,2,7);
  tx(c,'mg cosθ = '+trigLabel(10,iv.th,'cos')+' N',cx-downX*mg*Math.cos(th)*sc-6,cy-downY*mg*Math.cos(th)*sc+10,10,p.muted,'right');
  var nLen=mg*Math.cos(th)*sc;
  arw(c,cx,cy,cx+nx*nLen,cy+ny*nLen,p.green,2.8);tx(c,'N = '+iv.NStr+' N',cx+nx*nLen+6,cy+ny*nLen,11,p.green,'left',600);
  var fLen=k.mu*nLen;
  if(fLen>3){arw(c,cx+nx*8,cy+ny*8,cx+nx*8-downX*fLen,cy+ny*8-downY*fLen,p.acc2,2.4);tx(c,'f = '+iv.fStr+' N',cx+nx*8-downX*fLen-4,cy+ny*8-downY*fLen-8,10,p.acc2,'right')}
  var arcR=54;c.save();c.strokeStyle=p.amber;c.lineWidth=1.6;c.beginPath();c.arc(g.x0,g.y0,arcR,Math.PI+th,Math.PI);c.stroke();c.restore();
  tx(c,'θ = '+(iv.th)+'°',g.x0-arcR-12,g.y0-16,12,p.amber,'right',700);
  tx(c,'a = g(sinθ − μcosθ) = '+iv.aStr+iv.state+' m·s⁻²',480,88,15,p.text,'center',700);
  tx(c,'虚拟演示取 g = 10 m·s⁻²；拖动手柄可改倾角与动摩擦因数',480,112,11,p.muted,'center');
  if(a<=0)chip(c,'tanθ ≤ μ：小车静止（静摩擦平衡）',360,464,p.red,p.panel2,p.red);
  else chip(c,'沿斜面下滑 a = '+iv.aStr+' m·s⁻²',360,464,p.green,p.panel2,p.green);
}
function drawProjectile(c,l,e){
  var p=pal(e),k=fallbackKnobs(l,e),ox=140,oy=140,ground=450,H=5,sc=(ground-oy)/H,Tnum=Math.sqrt(10/k.g),t=e.p*Tnum,pv=I.projectileVals(k,e.p);
  ln(c,80,ground,880,ground,p.line,2.5);ln(c,ox,oy,ox,ground,p.muted,1.5);rr(c,ox-20,oy-26,30,26,4,p.panel2,p.acc,2);tx(c,'O',ox-5,oy-13,11,p.text,'center',700);
  c.save();c.strokeStyle=p.muted;c.lineWidth=1.4;c.setLineDash([5,6]);c.beginPath();
  for(var i=0;i<=48;i++){var tt=Tnum*i/48,x=ox+k.v0*tt*sc,y=oy+0.5*k.g*tt*tt*sc;if(i)c.lineTo(x,y);else c.moveTo(x,y)}
  c.stroke();c.restore();
  c.save();c.strokeStyle=p.acc;c.lineWidth=2.6;c.beginPath();var n=Math.max(2,Math.round(48*e.p));
  for(var j=0;j<=n;j++){var tj=t*j/n,xj=ox+k.v0*tj*sc,yj=oy+0.5*k.g*tj*tj*sc;if(j)c.lineTo(xj,yj);else c.moveTo(xj,yj)}
  c.stroke();c.restore();
  var bx=ox+pv.xNum*sc,by=oy+pv.yNum*sc;
  dot(c,bx,by,11,p.amber,p.text,2);
  arw(c,bx,by,bx+k.v0*8,by,p.acc,2.6);tx(c,'vx = '+pv.v0Str+' m·s⁻¹',bx+k.v0*8+6,by-8,11,p.acc,'left',600);
  arw(c,bx,by,bx,by+pv.vyNum*8,p.red,2.6);tx(c,'vy = '+pv.vyStr+' m·s⁻¹',bx+8,by+pv.vyNum*8,11,p.red,'left',600);
  ln(c,bx,by,bx+k.v0*8,by+pv.vyNum*8,p.muted,1,[3,4]);
  tx(c,'x = v₀t = '+pv.xStr+' m',660,196,14,p.text);
  tx(c,'y = ½gt² = '+pv.yStr+' m',660,222,14,p.text);
  tx(c,'平抛：水平匀速 + 竖直自由落体（正交分解）',480,86,15,p.text,'center',700);
  tx(c,'虚拟演示 g 可调（当前 '+pv.gStr+' m·s⁻²）；H = 5 m，T = √(2H/g)',480,110,11,p.muted,'center');
  tx(c,'轨道全长 y–x 见下方便签曲线',480,478,11,p.muted,'center');
}
function drawSpring(c,l,e){
  var p=pal(e),k=fallbackKnobs(l,e),x=k.x,by=I.springBlockY(x),sv=I.springVals(k);
  var springBot=by-30;
  ln(c,220,80,220,430,p.line,4);ln(c,220,80,430,80,p.line,4);
  c.save();c.strokeStyle=p.acc;c.lineWidth=2.8;c.beginPath();c.moveTo(325,80);
  var turns=18;
  for(var i=1;i<=turns;i++){var yy=80+(springBot-80)*i/turns;c.lineTo(325+(i%2?16:-16),yy-(springBot-80)/turns/2);c.lineTo(325,yy)}
  c.stroke();c.restore();
  rr(c,325-33,by-30,66,60,8,p.panel2,p.acc,2);tx(c,'m',325,by,16,p.text,'center',700);dot(c,325,by+16,3,p.text);
  ln(c,430,260,430,450,p.muted,1.5);
  for(var cm=0;cm<=25;cm+=1){var ry=260+cm*7.2;if(ry>450)break;var major=cm%5===0;ln(c,430,ry,430+(major?14:8),ry,p.muted,1);if(major)tx(c,String(cm),448,ry,10,p.muted)}
  tx(c,'x / cm',470,460,11,p.muted,'center');
  var extPx=by-290;
  if(extPx>2)ln(c,420,290,420,290+extPx,p.amber,2.2,[4,3]);
  tx(c,'x = '+sv.xFrac+' m',412,290+extPx/2,11,p.amber,'right',600);
  arw(c,325,by+42,325,by+42+Math.max(12,40*x*10),p.acc2,2.4);
  tx(c,'F = kx = '+sv.FStr+' N',336,by+74,12,p.acc2,'left',700);
  tx(c,'F = kx · 胡克定律',640,170,17,p.text,'center',700);
  tx(c,'弹性限度内：弹力与形变量成正比（F–x 图线过原点）',640,200,12,p.muted,'center');
  tx(c,'形变量 x = '+sv.xFrac+' m（'+sv.xcm+' cm）；拖动“m”物块可改变 x',640,230,12,p.amber,'center',600);
}
function drawForces(c,l,e){
  var p=pal(e);
  if(l.id==='WL-05'){
    var t=e.p,cx=430,bx=cx+(t-0.5)*180;
    ln(c,180,382,780,382,p.line,2);
    for(var i=0;i<13;i++)ln(c,200+i*46,378,200+i*46,388,p.muted,1);
    rr(c,bx-45,238,90,70,10,p.panel2,p.acc,2);tx(c,'m',bx,272,15,p.text,'center',700);
    arw(c,bx,262,bx,358,p.red,3);tx(c,'mg',bx+10,350,13,p.red);
    arw(c,bx,262,bx,166,p.green,3);tx(c,'N',bx+10,174,13,p.green);
    arw(c,bx,262,bx+132,262,p.acc2,3);tx(c,'F',bx+138,264,13,p.acc2);
    arw(c,bx,282,bx-110,282,p.amber,3);tx(c,'f',bx-124,284,13,p.amber);
    tx(c,'滑动摩擦力 f = μN',480,110,16,p.text,'center',700);
    tx(c,'压力 N 与接触面垂直；f 与相对运动方向相反',480,136,11,p.muted,'center');
    return;
  }
  if(l.id==='WL-08'){
    var up=e.p<0.5,bob=Math.sin(e.time*2.4)*5,cx2=470,cy2=280;
    rr(c,cx2-130,120,260,300,14,p.panel2,p.acc2,2);tx(c,'电梯',cx2-92,145,13,p.muted);
    rr(c,cx2-32,250+bob,64,90,8,p.panel,p.acc,2);dot(c,cx2,225+bob,18,p.panel,p.acc,2);
    arw(c,cx2+170,cy2+(up?60:-60),cx2+170,cy2-(up?60:-60),p.amber,4);
    tx(c,up?'加速上升 · 超重':'减速上升 · 失重',620,110,16,p.text,'center',700);
    tx(c,'示数 '+(up?'F > mg':'F < mg'),620,140,13,p.acc,'center');
    var f1=up?100:55,f2=up?70:45;
    arw(c,cx2,cy2+bob,cx2,cy2+bob+f1,p.red,3);arw(c,cx2,cy2+bob,cx2,cy2+bob-f2,p.acc,3);
    tx(c,'mg',cx2+10,cy2+bob+f1-6,12,p.red);tx(c,'F',cx2+10,cy2+bob-f2-6,12,p.acc);
    return;
  }
  var k=fallbackKnobs(l,e),ox=430,oy=300,sc=26,v=I.forceVec(k.f1,k.f2,k.ang2),qv=I.forceVals(k);
  ln(c,130,oy,820,oy,p.muted,1,[4,6]);ln(c,ox,70,ox,470,p.muted,1,[4,6]);
  var rX=ox+v.rx*sc,rY=oy+v.ry*sc;
  ln(c,ox+v.x1*sc,oy+v.y1*sc,rX,rY,p.muted,1.4,[5,4]);ln(c,ox+v.x2*sc,oy+v.y2*sc,rX,rY,p.muted,1.4,[5,4]);
  ln(c,ox,oy,rX,oy,p.acc2,1,[3,4]);ln(c,rX,oy,rX,rY,p.acc2,1,[3,4]);
  tx(c,'Rx',ox+v.rx*sc/2,oy+16,10,p.acc2,'center');
  tx(c,'Ry',rX+6,oy+v.ry*sc/2,10,p.acc2,'left');
  arw(c,ox,oy,ox+v.x1*sc,oy+v.y1*sc,p.acc,3.2);tx(c,'F₁ = '+qv.f1Str+' N',ox+v.x1*sc-4,oy+v.y1*sc-16,11,p.acc,'right',600);
  arw(c,ox,oy,ox+v.x2*sc,oy+v.y2*sc,p.green,3.2);tx(c,'F₂ = '+qv.f2Str+' N',ox+v.x2*sc+8,oy+v.y2*sc+8,11,p.green,'left',600);
  arw(c,ox,oy,rX,rY,p.amber,3.6);tx(c,'F合 = '+qv.Rstr+' N',rX+8,rY-8,12,p.amber,'left',700);
  dot(c,ox,oy,5,p.ink||p.text);
  var arc=42;c.save();c.strokeStyle=p.amber;c.lineWidth=1.4;c.beginPath();c.arc(ox,oy,arc,0,k.ang2*RAD);c.stroke();c.restore();
  tx(c,'α = '+qv.alpha+'°',ox+48,oy+20,11,p.amber);
  tx(c,'平行四边形定则 · 等效替代：两个分力 → 一个合力',480,84,15,p.text,'center',700);
  tx(c,'正交分解：Fx = '+qv.fxStr+'；Fy = '+qv.fyStr,480,108,11,p.muted,'center');
  tx(c,'F合 = '+qv.Rstr+' N',480,474,14,p.text,'center',600);
}
function drawGas(c,l,e){
  var p=pal(e),k=fallbackKnobs(l,e),v=k.v,V=Math.max(1,v),gv=I.gasVals(k),pr=E.toNumber(gv.Pex);
  var x=260,y=120,w=160,h=270,py=I.gasPistonY(v);
  rr(c,x-10,y-20,w+20,h+30,8,p.panel2,p.line,3);
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle='rgba(80,160,200,.13)';c.fillRect(x,y,w,py-y+16);c.fillStyle='rgba(80,160,200,.26)';c.fillRect(x,py+18,w,y+h-py-18);
  for(var i=0;i<28;i++){var px=x+12+((i*37)%(w-24)),span=Math.max(20,y+h-py-38),pv=y+h-16-(((e.time*0.7+i*0.13)%1))*span;dot(c,px,py+22+((pv%(span+1)+span)%(span+1)),3.1,p.acc)}
  c.restore();
  rr(c,x+4,py,w-8,18,4,p.acc2,p.acc,1.5);
  ln(c,x+w/2,py,x+w/2,py-46,p.muted,3);ln(c,x-26,py-46,x+w/2,py-46,p.line,3.5);
  tx(c,'活塞',x-58,py-30,12,p.muted);
  tx(c,'V = '+gv.VStr+' mL',x+w/2,y+h+34,12,p.text,'center',700);
  var gx=600,gy=160,gw=250,gh=200;
  ln(c,gx,gy+gh,gx+gw,gy+gh,p.line,1.5);ln(c,gx,gy,gx,gy+gh,p.line,1.5);
  c.save();c.strokeStyle=p.amber;c.lineWidth=2.4;c.beginPath();
  for(var j=0;j<=60;j++){var vv=4+(j/60)*16,pp=1200/vv,xx=gx+((vv-4)/16)*gw,yy=gy+gh-(pp/320)*gh;if(j)c.lineTo(xx,yy);else c.moveTo(xx,yy)}
  c.stroke();c.restore();
  var cx=gx+((V-4)/16)*gw,cy=gy+gh-(pr/320)*gh;
  ln(c,cx,gy,cx,gy+gh,p.muted,1,[3,4]);dot(c,cx,cy,6,p.amber,p.text,2);
  tx(c,'p–V 等温线（pV = 1200 kPa·mL）',gx+gw/2,gy-14,12,p.text,'center',600);
  tx(c,'V / mL',gx+gw,gy+gh+18,11,p.muted,'right');tx(c,'p / kPa',gx-8,gy+10,11,p.muted,'right');
  tx(c,'p = '+gv.PStr+' kPa',gx+12,gy+28,12,p.acc,'left',600);
  tx(c,'压缩气体：V 减小，p 增大（虚拟演示可拖拉活塞）',480,88,15,p.text,'center',700);
}
function drawOilfilm(c,l,e){
  var p=pal(e),k=fallbackKnobs(l,e),S=k.area,ov=I.oilVals(k),rx=I.oilRx(S),ry=rx*0.42;
  c.save();c.fillStyle='rgba(80,160,190,.16)';c.beginPath();c.ellipse(400,310,285,120,0,0,Math.PI*2);c.fill();c.strokeStyle=p.line;c.lineWidth=3;c.stroke();c.restore();
  for(var i=0;i<70;i++){dot(c,140+((i*53)%520),222+((i*29)%176),2,'rgba(70,92,112,.42)')}
  c.save();c.strokeStyle=p.muted;c.globalAlpha=.22;c.lineWidth=1;
  for(var gx=150;gx<=650;gx+=40)ln(c,gx,205,gx,415,p.muted,1);
  for(var gy=210;gy<=410;gy+=40)ln(c,130,gy,670,gy,p.muted,1);
  c.restore();
  c.save();c.fillStyle='rgba(242,201,76,.34)';c.strokeStyle=p.amber;c.lineWidth=2;c.beginPath();
  for(var a=0;a<=40;a++){var ang=a/40*Math.PI*2,rrx=rx*(1+0.04*Math.sin(ang*4)),rry=ry*(1+0.05*Math.cos(ang*3)),x=400+Math.cos(ang)*rrx,y=310+Math.sin(ang)*rry;if(a)c.lineTo(x,y);else c.moveTo(x,y)}
  c.closePath();c.fill();c.stroke();c.restore();
  dot(c,400+rx,310,5,p.amber,p.text,2);
  tx(c,'S = '+ov.SStr+' m²',420,246,12,p.text,'left',600);
  tx(c,'单分子油膜 · 数格子估面积 S',400,455,12,p.muted,'center');
  tx(c,'d = V / S',780,228,18,p.text,'center',700);
  tx(c,'V = 3/50000 mL = 6×10⁻⁵ mL',780,258,11,p.muted,'center');
  tx(c,'d = '+ov.dStr+' nm',780,286,14,p.acc,'center',700);
  tx(c,'拖动手柄改变油膜面积 S',780,318,11,p.amber,'center',600);
  for(var m=0;m<7;m++){dot(c,760+m*22,362,8,'rgba(242,201,76,.6)',p.amber,1.5);ln(c,760+m*22,370,764+m*22,386,p.amber,2)}
  tx(c,'一滴纯油酸溶液（1 : 500）',760,402,10,p.muted,'center');
}
function drawTitration(c,l,e){
  var p=pal(e),k=fallbackKnobs(l,e),v=k.v,ph=I.phAt(v);
  ln(c,300,80,300,300,p.line,3);
  for(var i=0;i<8;i++)ln(c,288,110+i*22,312,110+i*22,p.muted,1);
  var lvl=Math.max(0,Math.min(1,1-v/25));
  rr(c,281,300,38,88,4,'rgba(150,210,235,.45)',p.line,2);
  if(lvl>0.02){c.save();c.fillStyle='rgba(150,210,235,.55)';c.fillRect(282,388-lvl*86,36,lvl*86);c.restore()}
  dot(c,300,300,5,p.acc);
  if(v>0)ln(c,300,300,300,338,p.acc2,1.6,[2,3]);
  var tint=ph>8.2?0.48:0.12;
  c.save();c.fillStyle='rgba(242,155,192,'+tint+')';c.beginPath();c.moveTo(405,300);c.lineTo(455,300);c.lineTo(485,430);c.quadraticCurveTo(430,448,375,430);c.closePath();c.fill();c.strokeStyle=p.line;c.lineWidth=2;c.stroke();c.restore();
  tx(c,'待测 HCl + 酚酞',430,452,11,p.muted,'center');
  var gx=600,gy=150,gw=230,gh=200;
  ln(c,gx,gy+gh,gx+gw,gy+gh,p.line,1.5);ln(c,gx,gy,gx,gy+gh,p.line,1.5);
  c.save();c.strokeStyle=p.acc;c.lineWidth=2.5;c.beginPath();
  for(var j=0;j<=100;j++){var vv=(j/100)*25,pp=I.phAt(vv),xx=gx+(vv/25)*gw,yy=gy+gh-(pp/14)*gh;if(j)c.lineTo(xx,yy);else c.moveTo(xx,yy)}
  c.stroke();c.restore();
  var cx=I.curvePtX(v),cy=I.curvePtY(ph);
  ln(c,cx,gy,cx,gy+gh,p.muted,1,[3,4]);ln(c,gx,cy,cx,cy,p.muted,1,[3,4]);dot(c,cx,cy,6,p.amber,p.text,2);
  tx(c,'V = '+v.toFixed(2)+' mL',gx+8,gy+22,11,p.text,'left',600);
  tx(c,'pH = '+ph.toFixed(2),gx+gw-8,gy+22,11,v>19.9&&v<20.3?p.acc:p.text,'right',600);
  tx(c,'0',gx,gy+gh+14,10,p.muted,'center');tx(c,'25 mL',gx+gw,gy+gh+14,10,p.muted,'center');tx(c,'pH',gx-12,gy+8,10,p.muted,'right');
  tx(c,'中和滴定 · 酚酞变色范围 8.2～10.0',480,86,15,p.text,'center',700);
  tx(c,'c(待测) = c(标准)·V(标准) / V(待测) = 0.100 mol·L⁻¹（1/10）',480,110,11,p.muted,'center');
  tx(c,'拖动曲线上的金色手柄改变滴入体积 V',480,478,11,p.amber,'center',600);
}
function mirrorPath(f){
  var a=2*RAD*f,y0=350,dip=10*f,h=110;
  function cl(v,a0,b0){return v<a0?a0:(v>b0?b0:v)}
  function sag(x){var u=cl((x-110)/600,0,1);return dip*Math.sin(Math.PI*u)}
  function vec(v){var L=Math.hypot(v[0],v[1])||1;return [v[0]/L,v[1]/L]}
  function refl(d,n){var s=d[0]*n[0]+d[1]*n[1];return [d[0]-2*s*n[0],d[1]-2*s*n[1]]}
  var bN=[250,y0+sag(250)],bM=[540,y0+sag(540)];
  var tN=[bN[0]+Math.sin(a)*h,bN[1]-Math.cos(a)*h],tM=[bM[0]-Math.sin(a)*h,bM[1]-Math.cos(a)*h];
  var PM=[bM[0]+(tM[0]-bM[0])*0.45,bM[1]+(tM[1]-bM[1])*0.45],L=[96,330];
  var d0=vec([PM[0]-L[0],PM[1]-L[1]]),nM=[-Math.cos(-a),-Math.sin(-a)],d1=refl(d0,nM);
  var ex=tN[0]-bN[0],ey=tN[1]-bN[1],den=d1[0]*ey-d1[1]*ex,t=((bN[0]-PM[0])*ey-(bN[1]-PM[1])*ex)/den;
  var PN=[PM[0]+d1[0]*t,PM[1]+d1[1]*t],nN=[Math.cos(a),Math.sin(a)],d2=refl(d1,nN),tw=(846-PN[0])/d2[0];
  return {a:a,f:f,L:L,bN:bN,bM:bM,tN:tN,tM:tM,PM:PM,PN:PN,spot:[846,PN[1]+d2[1]*tw],sag:sag,dip:dip};
}
function drawMirror(c,l,e){
  var p=pal(e),k=fallbackKnobs(l,e),mv=I.mirrorVals(k,e),f=mv.F/I.MIRROR_FMAX,g=mirrorPath(f),g0=mirrorPath(0),y0=350;
  function beam(A,B,col,w){
    ln(c,A[0],A[1],B[0],B[1],col,w+5);ln(c,A[0],A[1],B[0],B[1],col,w);
    var mx=A[0]+(B[0]-A[0])*0.56,my=A[1]+(B[1]-A[1])*0.56,ang=Math.atan2(B[1]-A[1],B[0]-A[0]),h=8;
    c.save();c.fillStyle=col;c.beginPath();c.moveTo(mx+h*Math.cos(ang),my+h*Math.sin(ang));c.lineTo(mx-6*Math.cos(ang-0.44),my-6*Math.sin(ang-0.44));c.lineTo(mx-6*Math.cos(ang+0.44),my-6*Math.sin(ang+0.44));c.closePath();c.fill();c.restore();
  }
  ln(c,160,y0+34,160,462,p.line,5);ln(c,650,y0+34,650,462,p.line,5);ln(c,160,436,650,436,p.line,2);
  c.save();c.beginPath();for(var i=0;i<=30;i++){var x=110+i*20,y=y0+g.sag(x);if(i)c.lineTo(x,y);else c.moveTo(x,y)}
  for(var j=30;j>=0;j--){var x2=110+j*20;c.lineTo(x2,y0+g.sag(x2)+16)}
  c.closePath();c.fillStyle=p.panel2;c.fill();c.strokeStyle=p.line;c.lineWidth=2;c.stroke();c.restore();
  ln(c,52,340,52,462,p.muted,2.4);ln(c,30,462,74,462,p.muted,3);rr(c,40,318,54,22,5,p.panel2,p.line,2);
  tx(c,'激光笔（固定）',66,304,10,p.muted,'center');
  rr(c,838,96,94,344,6,p.panel2,p.line,2);
  tx(c,'墙 · 刻度尺',885,116,11,p.muted,'center',600);
  for(var r=0;r<15;r++){var ty=150+r*18;ln(c,838,ty,838+(r%2===0?14:8),ty,p.line,r%2===0?1.6:1)}
  function plate(b,t,label,side){
    c.save();c.translate(b[0],b[1]);c.rotate(Math.atan2(t[0]-b[0],b[1]-t[1]));
    rr(c,-7,-110,14,110,4,'rgba(180,205,220,.55)',p.line,2.2);
    ln(c,side==='right'?5:-5,-102,side==='right'?5:-5,-8,p.acc,3);c.restore();
    rr(c,b[0]-18,b[1]-4,36,10,3,p.line,p.line,1);
    tx(c,label,t[0]+(label==='N'?-18:18),t[1]+6,15,p.text,label==='N'?'right':'left',700);
  }
  plate(g.bN,g.tN,'N','right');plate(g.bM,g.tM,'M','left');
  ln(c,g0.L[0],g0.L[1],g0.PM[0],g0.PM[1],p.muted,1.3,[5,5]);ln(c,g0.PM[0],g0.PM[1],g0.PN[0],g0.PN[1],p.muted,1.3,[5,5]);ln(c,g0.PN[0],g0.PN[1],g0.spot[0],g0.spot[1],p.muted,1.3,[5,5]);
  beam(g.L,g.PM,p.red,2.3);beam(g.PM,g.PN,p.red,2.3);beam(g.PN,g.spot,p.red,2.3);
  ln(c,44,122,86,122,p.muted,1.5,[5,5]);tx(c,'未按压光路',94,122,10,p.muted,'left');
  ln(c,44,144,86,144,p.red,2.4);tx(c,'当前光路',94,144,10,p.text,'left');
  var mx=395,surf=y0+g.sag(mx);
  if(f>0.01){arw(c,mx,160,mx,surf-10,p.red,3.6,14);tx(c,'F = '+mv.FStr+' N',mx+14,176,12,p.red,'left',700)}
  else{tx(c,'两镜之间 · 未按压',mx,260,10,p.muted,'center')}
  tx(c,'桌面（形变示意放大）',405,402,10,p.muted,'center');
  tx(c,'δ = '+mv.deltaStr+' μm',696,336,10,p.amber,'right',600);
  var by=g0.spot[1],cy=g.spot[1];
  ln(c,826,by,914,by,p.muted,1,[4,4]);dot(c,866,by,4,null,p.muted,1.6);
  if(f>0.02){dot(c,866,cy,9,'rgba(220,80,70,.20)');arw(c,900,by,900,cy,p.red,2,8);tx(c,'Δy = '+mv.dispStr+' mm',896,(by+cy)/2,10,p.red,'right',700)}
  dot(c,866,cy,6,p.red,p.panel,2);
  var stTxt=f>0.05?(mv.user?'手动按压：光斑下移':'按压中：光斑下移'):(e.step===3&&e.p>0.02?'松手：光斑回原位':'未按压：光斑在基准位');
  chip(c,stTxt,300,128,f>0.05?p.red:p.green,p.panel2,f>0.05?p.red:p.green);
  tx(c,'光杠杆：两次平面镜反射放大桌面微小形变',480,66,15,p.text,'center',700);
  tx(c,'按压力度越大 → 两镜向中间倾斜 → 墙上光斑向下移动；松手回原位（示意图转角与形变已放大）',480,90,11,p.muted,'center');
  tx(c,'拖动手柄或播放自动演示；拖回 0 N 或点重置恢复自动',690,486,10,p.amber,'center',600);
}
window.DemoStage.override('incline',drawIncline);
window.DemoStage.override('projectile',drawProjectile);
window.DemoStage.override('spring',drawSpring);
window.DemoStage.override('forces',drawForces);
window.DemoStage.override('gas',drawGas);
window.DemoStage.override('oilfilm',drawOilfilm);
window.DemoStage.override('titration',drawTitration);
window.DemoStage.override('mirror',drawMirror);
window.DemoScenesInteractive={version:'1.2.0',scenes:['incline','projectile','spring','forces','gas','oilfilm','titration','mirror'],mirrorPath:mirrorPath};
})();