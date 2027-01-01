(function(){
'use strict';
var S=window.LabSci||{};
var T=window.LabTools||{};
var N=S.notation||{fmt:function(v,d){return Number(v).toFixed(d==null?2:d);},deg:function(v,d){return Number(v).toFixed(d==null?1:d)+'°';},rad:function(v,d){return Number(v).toFixed(d==null?3:d)+' rad';},coord:function(x,y,d){return '('+Number(x).toFixed(d==null?2:d)+', '+Number(y).toFixed(d==null?2:d)+')';}};
var C=S.math||{};
function csvEsc(s){ s=String(s==null?'':s); return /[",\r\n]/.test(s) ? '"'+s.replace(/"/g,'""')+'"' : s; }
function kvLine(k,v){ return csvEsc(k)+','+csvEsc(v); }
var KEYS=['func','trig','vector','ellipse','seq','deriv','prob','solid','stats','hyper','parabola','normal','regression','indep','triangle','binomial','perm','hypergeo','condprob','bayes','explog','complex','zero','ineq'];
var META={
  func:{title:'函数图像与变换',en:'Quadratic function and transformations',route:'#func'},
  trig:{title:'单位圆与三角函数',en:'Unit circle and trigonometric functions',route:'#trig'},
  vector:{title:'平面向量与数量积',en:'Plane vectors and dot product',route:'#vector'},
  ellipse:{title:'椭圆定义与离心率',en:'Ellipse definition and eccentricity',route:'#ellipse'},
  seq:{title:'数列与求和',en:'Arithmetic and geometric sequences',route:'#seq'},
  deriv:{title:'导数与单调性',en:'Derivative, tangent and monotonicity',route:'#deriv'},
  prob:{title:'二项分布与概率',en:'Binomial distribution and probability',route:'#prob'},
  solid:{title:'立体几何与 2.5D 投影',en:'Solid geometry and 2.5D projection',route:'#solid'},
  stats:{title:'频率分布直方图与数字特征',en:'Frequency histogram and summary statistics',route:'#stats'},
  hyper:{title:'双曲线与渐近线',en:'Hyperbola, foci and asymptotes',route:'#hyper'},
  parabola:{title:'抛物线与焦点准线',en:'Parabola, focus and directrix',route:'#parabola'},
  normal:{title:'正态分布与 3σ 原则',en:'Normal distribution and three-sigma rule',route:'#normal'},
  regression:{title:'线性回归与最小二乘',en:'Linear regression and least squares',route:'#regression'},
  indep:{title:'独立性检验与 2×2 列联表',en:'Independence test and chi-square contingency table',route:'#indep'},
  triangle:{title:'解三角形与正余弦定理',en:'Solving triangles with sine and cosine laws',route:'#triangle'},
  binomial:{title:'计数原理与二项式定理',en:'Counting principles and binomial theorem',route:'#binomial'},
  perm:{title:'排列与组合',en:'Permutations and combinations',route:'#perm'},
  hypergeo:{title:'超几何分布与不放回抽样',en:'Hypergeometric distribution and sampling without replacement',route:'#hypergeo'},
  condprob:{title:'条件概率与事件独立性',en:'Conditional probability and independent events',route:'#condprob'},
  bayes:{title:'全概率公式与贝叶斯公式',en:'Law of total probability and Bayes theorem',route:'#bayes'},
  explog:{title:'指数函数与对数函数',en:'Exponential and logarithmic functions',route:'#explog'},
  complex:{title:'复数与复平面',en:'Complex numbers and the complex plane',route:'#complex'},
  zero:{title:'函数零点与二分法',en:'Function zeros and the bisection method',route:'#zero'},
  ineq:{title:'基本不等式与均值链',en:'AM-GM inequality and the mean chain',route:'#ineq'}
};
var DEFAULTS={
  func:{a:1,h:0,k:0},
  trig:{theta:30},
  vector:{ax:3,ay:1,bx:1,by:3},
  ellipse:{a:5,c:3,phi:60},
  seq:{mode:'arith',a1:2,d:1,q:1.5,n:10},
  deriv:{a:1,b:0,c:-3,x0:1},
  prob:{n:10,p:0.5,k:5},
  solid:{a:4,theta:35,phi:20},
  stats:{binWidth:10,q:75,sel:2},
  hyper:{a:4,b:3,t:0.9},
  parabola:{p:2,t:1.2},
  normal:{mu:0,sigma:1,k:1},
  regression:{slope:1.2,intercept:0.5,noise:1,pull:0},
  indep:{a:28,b:22,c:16,d:34},
  triangle:{a:6,b:5,C:60},
  binomial:{n:6,k:2},
  perm:{n:6,m:2,mode:'comb'},
  hypergeo:{N:10,M:4,n:4,k:1},
  condprob:{pA:0.5,pB:0.4,pAB:0.2,dir:'BA'},
  bayes:{prior:0.2,sens:0.9,fpr:0.1,focus:'tp'},
  explog:{a:2.0,x0:1.2},
  complex:{a:3,b:2,c:1,d:1,mode:'mul'},
  zero:{c:1,lo:1,hi:2,k:3},
  ineq:{a:1,b:4}
};
var P=JSON.parse(JSON.stringify(DEFAULTS));
var STATS_SCORES=[56,60,63,65,66,68,69,70,71,72,73,74,75,75,76,76,77,77,78,78,79,79,80,80,81,81,82,83,84,85,86,87,88,89,90,91,92,94,96,99];
var REG_X=[-4,-3,-2,-1,0,1,2,3,4,5];
var REG_PATTERN=[0.8,-0.6,0.4,-0.9,0.5,-0.3,0.7,-0.8,0.6,-0.4];
var state={key:'func',anim:null,trigGeom:null,vecGeom:null,ellGeom:null,seqGeom:null,derivGeom:null,probGeom:null,solidGeom:null,statsGeom:null,hyperGeom:null,parabolaGeom:null,normalGeom:null,regGeom:null,indepGeom:null,triangleGeom:null,binomialGeom:null,permGeom:null,hypergeoGeom:null,condGeom:null,bayesGeom:null,explogGeom:null,complexGeom:null,zeroGeom:null};
function $(id){ return document.getElementById(id); }
function $$(sel,root){ return Array.prototype.slice.call((root||document).querySelectorAll(sel)); }
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function fit(cv){
  if(T.fitCanvas) return T.fitCanvas(cv);
  var r=cv.getBoundingClientRect(), dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.max(1,Math.round(r.width*dpr)); cv.height=Math.max(1,Math.round(r.height*dpr));
  var ctx=cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0);
  return {w:r.width,h:r.height};
}
function clearPaper(ctx,w,h){ ctx.clearRect(0,0,w,h); ctx.fillStyle=C.paper; ctx.fillRect(0,0,w,h); }
function mapEqual(w,h,xmin,xmax,ymin,ymax,pad){
  var sx=(w-2*pad)/(xmax-xmin), sy=(h-2*pad)/(ymax-ymin), s=Math.min(sx,sy);
  var cx=(xmin+xmax)/2, cy=(ymin+ymax)/2;
  var xr=[cx-(w/2-pad)/s,cx+(w/2-pad)/s], yr=[cy-(h/2-pad)/s,cy+(h/2-pad)/s];
  return {x:function(x){return w/2+(x-cx)*s;},y:function(y){return h/2-(y-cy)*s;},s:s,xr:xr,yr:yr,pad:pad};
}
function mapRect(w,h,xmin,xmax,ymin,ymax,pad){
  var sx=(w-2*pad)/(xmax-xmin), sy=(h-2*pad)/(ymax-ymin), cx=(xmin+xmax)/2, cy=(ymin+ymax)/2;
  var xr=[cx-(w/2-pad)/sx,cx+(w/2-pad)/sx], yr=[cy-(h/2-pad)/sy,cy+(h/2-pad)/sy];
  return {x:function(x){return w/2+(x-cx)*sx;},y:function(y){return h/2-(y-cy)*sy;},sx:sx,sy:sy,xr:xr,yr:yr,pad:pad};
}
function tickText(v,step){
  if(Math.abs(step-Math.round(step))<1e-9) return N.trim(v,0);
  return N.fmt(v,step<0.25?2:1);
}
function drawAxes(ctx,w,h,map,opt){
  opt=opt||{};
  var step=opt.step||1, ystep=opt.yStep||step, pad=map.pad, xr=map.xr, yr=map.yr;
  clearPaper(ctx,w,h);
  ctx.save();
  ctx.lineWidth=1;
  ctx.strokeStyle=C.grid;
  var x0=Math.ceil(xr[0]/step)*step, y0=Math.ceil(yr[0]/ystep)*ystep;
  for(var x=x0;x<=xr[1]+1e-6;x+=step){
    var px=Math.round(map.x(x))+0.5;
    ctx.beginPath(); ctx.moveTo(px,pad); ctx.lineTo(px,h-pad); ctx.stroke();
  }
  for(var y=y0;y<=yr[1]+1e-6;y+=ystep){
    var py=Math.round(map.y(y))+0.5;
    ctx.beginPath(); ctx.moveTo(pad,py); ctx.lineTo(w-pad,py); ctx.stroke();
  }
  var hasX=yr[0]<=0&&yr[1]>=0, hasY=xr[0]<=0&&xr[1]>=0;
  var axisY=hasX?map.y(0):h-pad, axisX=hasY?map.x(0):pad;
  ctx.strokeStyle=C.axis; ctx.fillStyle=C.axis; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.moveTo(pad,axisY); ctx.lineTo(w-pad,axisY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w-pad,axisY); ctx.lineTo(w-pad-9,axisY-4.5); ctx.lineTo(w-pad-9,axisY+4.5); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(axisX,h-pad); ctx.lineTo(axisX,pad); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(axisX,pad); ctx.lineTo(axisX-4.5,pad+9); ctx.lineTo(axisX+4.5,pad+9); ctx.closePath(); ctx.fill();
  ctx.font='10.5px Consolas,"Microsoft YaHei",monospace';
  ctx.fillStyle=C.muted;
  ctx.textAlign='center'; ctx.textBaseline='top';
  var xTickStep=opt.xTickStep||step, yTickStep=opt.yTickStep||ystep;
  var tx0=Math.ceil(xr[0]/xTickStep)*xTickStep, ty0=Math.ceil(yr[0]/yTickStep)*yTickStep;
  for(var tx=tx0;tx<=xr[1]+1e-6;tx+=xTickStep){
    if(Math.abs(tx)<xTickStep*0.01&&hasY) continue;
    var tpx=map.x(tx);
    if(tpx<pad+2||tpx>w-pad-2) continue;
    ctx.strokeStyle=C.axis; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(tpx,axisY-3); ctx.lineTo(tpx,axisY+3); ctx.stroke();
    if(opt.xTicks!==false) ctx.fillText(tickText(tx,xTickStep),tpx,axisY+7);
  }
  ctx.textAlign='right'; ctx.textBaseline='middle';
  for(var ty=ty0;ty<=yr[1]+1e-6;ty+=yTickStep){
    if(Math.abs(ty)<yTickStep*0.01) continue;
    var tpy=map.y(ty);
    if(tpy<pad+2||tpy>h-pad-2) continue;
    ctx.strokeStyle=C.axis; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(axisX-3,tpy); ctx.lineTo(axisX+3,tpy); ctx.stroke();
    if(opt.yTicks!==false) ctx.fillText(tickText(ty,yTickStep),axisX-7,tpy);
  }
  if(hasX&&hasY){
    ctx.font='600 11px Consolas,"Microsoft YaHei",monospace';
    ctx.fillStyle=C.ink; ctx.textAlign='right'; ctx.textBaseline='top';
    ctx.fillText(opt.origin||'O',map.x(0)-6,map.y(0)+5);
  }
  ctx.font='600 12.5px "Microsoft YaHei",sans-serif';
  ctx.fillStyle=C.ink;
  if(opt.xLabelEnd){
    ctx.textAlign='right'; ctx.textBaseline='bottom';
    ctx.fillText(opt.xLabel||'x',w-pad,h-6);
  }else{
    ctx.textAlign='right'; ctx.textBaseline='bottom';
    ctx.fillText(opt.xLabel||'x',w-pad-14,axisY-7);
  }
  ctx.textAlign='left'; ctx.textBaseline='top';
  ctx.fillText(opt.yLabel||'y',axisX+8,pad+1);
  ctx.restore();
}
function clipPlot(ctx,w,h,pad,fn){
  ctx.save();
  ctx.beginPath(); ctx.rect(pad-1,pad-1,w-2*pad+2,h-2*pad+2); ctx.clip();
  fn();
  ctx.restore();
}
function arrow(ctx,x1,y1,x2,y2,color,width,dash){
  var dx=x2-x1, dy=y2-y1, len=Math.sqrt(dx*dx+dy*dy);
  if(len<1) return;
  var ang=Math.atan2(dy,dx);
  ctx.save();
  ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=width||2.2; ctx.lineCap='round';
  if(dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  ctx.setLineDash([]);
  var head=clamp(len*0.22,6,11);
  ctx.beginPath(); ctx.moveTo(x2,y2);
  ctx.lineTo(x2-head*Math.cos(ang-0.4),y2-head*Math.sin(ang-0.4));
  ctx.lineTo(x2-head*Math.cos(ang+0.4),y2-head*Math.sin(ang+0.4));
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
function softLabel(ctx,text,x,y,color,align){
  ctx.save();
  ctx.font='600 11.5px "Microsoft YaHei",sans-serif';
  ctx.textAlign=align||'left'; ctx.textBaseline='middle';
  var tw=ctx.measureText(text).width;
  var bx=align==='center'?x-tw/2-4:align==='right'?x-tw-8:x-4;
  ctx.fillStyle=C.paper; ctx.globalAlpha=0.86; ctx.fillRect(bx,y-9,tw+8,18); ctx.globalAlpha=1;
  ctx.fillStyle=color; ctx.fillText(text,x,y);
  ctx.restore();
}
function shiftTerm(h){
  if(Math.abs(h)<1e-9) return 'x²';
  return h>0?'(x − '+N.fmt(h,1)+')²':'(x + '+N.fmt(-h,1)+')²';
}
function signedTerm(v,unit,d){
  if(Math.abs(v)<1e-9) return '';
  return (v>0?' + ':' − ')+N.fmt(Math.abs(v),d)+(unit||'');
}
function quadRoots(a,h,k){
  var disc=-4*a*k;
  if(disc<0) return {disc:disc,roots:null,text:'无实数根（Δ < 0）'};
  if(Math.abs(disc)<1e-9) return {disc:0,roots:[h],text:'x₁ = x₂ = '+N.fmt(h,2)};
  var r=Math.sqrt(disc/(4*a*a));
  var xs=[h-r,h+r].sort(function(x,y){return x-y;});
  return {disc:disc,roots:xs,text:'x₁ = '+N.fmt(xs[0],2)+'，x₂ = '+N.fmt(xs[1],2)};
}
function drawFunc(){
  var cv=$('mathFuncCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var p=P.func, map=mapRect(w,h,-8,8,-5,5,34);
  drawAxes(ctx,w,h,map,{step:1,xLabel:'x',yLabel:'y'});
  clipPlot(ctx,w,h,34,function(){
    var px, xw, yw, py, started;
    ctx.save();
    ctx.setLineDash([5,4]); ctx.strokeStyle=C.fnRef; ctx.lineWidth=1.8;
    ctx.beginPath(); started=false;
    for(px=34;px<=w-34;px+=2){
      xw=map.xr[0]+(px-34)/(w-68)*(map.xr[1]-map.xr[0]);
      yw=xw*xw;
      py=map.y(yw);
      if(!started){ ctx.moveTo(px,py); started=true; } else ctx.lineTo(px,py);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle=C.fn; ctx.lineWidth=2.6;
    ctx.beginPath(); started=false;
    for(px=34;px<=w-34;px+=2){
      xw=map.xr[0]+(px-34)/(w-68)*(map.xr[1]-map.xr[0]);
      yw=p.a*(xw-p.h)*(xw-p.h)+p.k;
      py=map.y(yw);
      if(!started){ ctx.moveTo(px,py); started=true; } else ctx.lineTo(px,py);
    }
    ctx.stroke();
    ctx.setLineDash([6,5]); ctx.strokeStyle=C.feature2; ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.moveTo(map.x(p.h),map.y(map.yr[0])); ctx.lineTo(map.x(p.h),map.y(map.yr[1])); ctx.stroke();
    ctx.setLineDash([]);
    var q=quadRoots(p.a,p.h,p.k);
    if(q.roots){
      ctx.fillStyle=C.feature;
      q.roots.forEach(function(rx){ ctx.beginPath(); ctx.arc(map.x(rx),map.y(0),4,0,Math.PI*2); ctx.fill(); });
    }
    var vx=map.x(p.h), vy=map.y(p.k);
    ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(vx,vy,7.5,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=C.feature; ctx.beginPath(); ctx.arc(vx,vy,4.8,0,Math.PI*2); ctx.fill();
    softLabel(ctx,'V'+N.coord(p.h,p.k,2),vx+10,vy-12,C.feature,'left');
    ctx.restore();
  });
  syncFuncUI();
}
function syncFuncUI(){
  var p=P.func, q=quadRoots(p.a,p.h,p.k), b=-2*p.a*p.h, c=p.a*p.h*p.h+p.k;
  if($('funcA')) $('funcA').value=p.a;
  if($('funcH')) $('funcH').value=p.h;
  if($('funcK')) $('funcK').value=p.k;
  if($('funcALbl')) $('funcALbl').textContent=N.fmt(p.a,1);
  if($('funcHLbl')) $('funcHLbl').textContent=N.fmt(p.h,1);
  if($('funcKLbl')) $('funcKLbl').textContent=N.fmt(p.k,1);
  var vf='y = '+(p.a<0?'−':'')+N.fmt(Math.abs(p.a),1)+shiftTerm(p.h)+signedTerm(p.k,'',1);
  if($('funcEqVertex')) $('funcEqVertex').textContent=vf;
  if($('funcEqStd')) $('funcEqStd').textContent='y = '+N.fmt(p.a,2)+'x²'+signedTerm(b,'x',2)+signedTerm(c,'',2);
  if($('funcVertexMetric')) $('funcVertexMetric').textContent=N.coord(p.h,p.k,2);
  if($('funcAxisMetric')) $('funcAxisMetric').textContent='x = '+N.fmt(p.h,2);
  if($('funcDiscMetric')) $('funcDiscMetric').textContent=N.fmt(q.disc,2);
  if($('funcRangeMetric')) $('funcRangeMetric').textContent=p.a>0?'['+N.fmt(p.k,2)+', +∞)':'(−∞, '+N.fmt(p.k,2)+']';
  if($('funcRoots')) $('funcRoots').textContent=q.text;
  if($('funcMono')) $('funcMono').textContent=p.a>0?('在 (−∞, '+N.fmt(p.h,2)+'] 上单调递减，在 ['+N.fmt(p.h,2)+', +∞) 上单调递增；最小值 '+N.fmt(p.k,2)):('在 (−∞, '+N.fmt(p.h,2)+'] 上单调递增，在 ['+N.fmt(p.h,2)+', +∞) 上单调递减；最大值 '+N.fmt(p.k,2));
  if($('funcSummary')) $('funcSummary').textContent='顶点式 '+vf+'；对称轴 x = '+N.fmt(p.h,2)+'；Δ = '+N.fmt(q.disc,2)+'；'+q.text;
}
function cleanUnit(v){
  if(Math.abs(v)<1e-10) return 0;
  if(Math.abs(v-1)<1e-10) return 1;
  if(Math.abs(v+1)<1e-10) return -1;
  return v;
}
function trigInfo(theta){
  var rad=theta*Math.PI/180, s=cleanUnit(Math.sin(rad)), c=cleanUnit(Math.cos(rad));
  var tan=Math.abs(c)<1e-9?null:cleanUnit(s/c);
  var m=((theta%360)+360)%360;
  var quad=m===0?'x 轴正半轴':m===90?'y 轴正半轴':m===180?'x 轴负半轴':m===270?'y 轴负半轴':m<90?'第一象限':m<180?'第二象限':m<270?'第三象限':'第四象限';
  var signs=m===0||m===90||m===180||m===270?'轴上角（不属于任何象限）':((s>0?'sin + / ':'sin − / ')+(c>0?'cos + / ':'cos − / ')+(s/c>0?'tan +':'tan −'));
  return {rad:rad,sin:s,cos:c,tan:tan,quad:quad,signs:signs};
}
function drawTrig(){
  var cv=$('mathTrigCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var theta=P.trig.theta, info=trigInfo(theta), rad=info.rad;
  clearPaper(ctx,w,h);
  var leftW=w<560?w*0.48:w*0.42, cx=leftW/2, cy=h/2, R=Math.min(leftW*0.31,h*0.33);
  state.trigGeom={cx:cx,cy:cy,R:R,leftW:leftW};
  ctx.save();
  ctx.strokeStyle=C.axis; ctx.fillStyle=C.axis; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.moveTo(cx-R-28,cy); ctx.lineTo(cx+R+28,cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx+R+28,cy); ctx.lineTo(cx+R+20,cy-4); ctx.lineTo(cx+R+20,cy+4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx,cy+R+28); ctx.lineTo(cx,cy-R-28); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx,cy-R-28); ctx.lineTo(cx-4,cy-R-20); ctx.lineTo(cx+4,cy-R-20); ctx.closePath(); ctx.fill();
  ctx.strokeStyle=C.grid; ctx.lineWidth=1;
  for(var gx=-2;gx<=2;gx++){
    if(gx===0) continue;
    ctx.beginPath(); ctx.moveTo(cx+gx*R,cy-R-8); ctx.lineTo(cx+gx*R,cy+R+8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx-R-8,cy+gx*R); ctx.lineTo(cx+R+8,cy+gx*R); ctx.stroke();
  }
  ctx.strokeStyle=C.fn; ctx.lineWidth=1.8; ctx.beginPath(); ctx.arc(cx,cy,R,0,Math.PI*2); ctx.stroke();
  var m=((theta%360)+360)%360, swept=(-m)*Math.PI/180;
  ctx.strokeStyle=C.angle; ctx.lineWidth=3.2; ctx.beginPath(); ctx.arc(cx,cy,R*0.27,0,swept,true); ctx.stroke();
  var px=cx+info.cos*R, py=cy-info.sin*R;
  ctx.setLineDash([4,4]); ctx.strokeStyle=C.muted; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px,cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(cx,py); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle=C.fn; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(px,py); ctx.stroke();
  ctx.strokeStyle=C.feature; ctx.lineWidth=3.2;
  ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(px,cy); ctx.stroke();
  ctx.strokeStyle=C.locus; ctx.lineWidth=3.2;
  ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx,py); ctx.stroke();
  ctx.strokeStyle=C.feature2; ctx.lineWidth=1.4; ctx.setLineDash([5,4]);
  ctx.beginPath(); ctx.moveTo(cx+R,cy-R*1.25); ctx.lineTo(cx+R,cy+R*1.25); ctx.stroke();
  ctx.setLineDash([]);
  if(info.tan!==null&&Math.abs(info.tan)<1.28){
    var ty=cy-info.tan*R;
    ctx.strokeStyle=C.feature2; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(cx+R,cy); ctx.lineTo(cx+R,ty); ctx.stroke();
    ctx.fillStyle=C.feature2; ctx.beginPath(); ctx.arc(cx+R,ty,4,0,Math.PI*2); ctx.fill();
    softLabel(ctx,'tan θ',cx+R+6,clamp(ty,cy-R*1.2,cy+R*1.2),C.feature2,'left');
  }
  ctx.fillStyle=C.feature; ctx.beginPath(); ctx.arc(px,py,5.2,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=C.ink; ctx.font='600 12px "Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.textBaseline='bottom';
  ctx.fillText('P(cos θ, sin θ)',clamp(px+8,4,leftW-100),clamp(py-8,16,h-4));
  ctx.fillStyle=C.muted; ctx.font='10.5px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='center'; ctx.textBaseline='top';
  ctx.fillText('1',cx+R,cy+5); ctx.fillText('−1',cx-R,cy+5); ctx.fillText('1',cx+4,cy-R); ctx.fillText('−1',cx+4,cy+R);
  ctx.restore();
  var wx0=leftW+18, wx1=w-20, wy0=36, wy1=h-34, mid=(wy0+wy1)/2, amp=(wy1-wy0)*0.34;
  ctx.save();
  ctx.strokeStyle=C.grid; ctx.lineWidth=1;
  for(var tick=0;tick<=720;tick+=90){
    var gxx=wx0+(wx1-wx0)*tick/720;
    ctx.beginPath(); ctx.moveTo(gxx,wy0-8); ctx.lineTo(gxx,wy1+8); ctx.stroke();
  }
  ctx.strokeStyle=C.axis; ctx.lineWidth=1.3;
  ctx.beginPath(); ctx.moveTo(wx0-4,mid); ctx.lineTo(wx1+4,mid); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx0,wy0-10); ctx.lineTo(wx0,wy1+10); ctx.stroke();
  ctx.font='10px Consolas,"Microsoft YaHei",monospace'; ctx.fillStyle=C.muted; ctx.textAlign='center'; ctx.textBaseline='top';
  [0,180,360,540,720].forEach(function(a){ ctx.fillText(a+'°',wx0+(wx1-wx0)*a/720,wy1+12); });
  ctx.textAlign='right'; ctx.textBaseline='middle';
  ctx.fillText('1',wx0-5,mid-amp); ctx.fillText('0',wx0-5,mid); ctx.fillText('−1',wx0-5,mid+amp);
  function wave(fn,color){
    ctx.strokeStyle=color; ctx.lineWidth=2.1; ctx.beginPath();
    var started=false;
    for(var a=0;a<=720;a+=2){
      var xx=wx0+(wx1-wx0)*a/720, yy=mid-fn(a*Math.PI/180)*amp;
      if(!started){ ctx.moveTo(xx,yy); started=true; } else ctx.lineTo(xx,yy);
    }
    ctx.stroke();
  }
  wave(Math.sin,C.fn); wave(Math.cos,C.feature);
  var curX=wx0+(wx1-wx0)*theta/720;
  ctx.setLineDash([4,4]); ctx.strokeStyle=C.muted; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.moveTo(curX,wy0-8); ctx.lineTo(curX,wy1+8); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle=C.fn; ctx.beginPath(); ctx.arc(curX,mid-info.sin*amp,4.2,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=C.feature; ctx.beginPath(); ctx.arc(curX,mid-info.cos*amp,4.2,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=C.ink; ctx.font='600 11.5px "Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.textBaseline='top';
  ctx.fillText('θ = '+N.fmt(theta,0)+'°',clamp(curX+6,wx0,wx1-70),wy0-24);
  ctx.restore();
  ctx.strokeStyle=C.grid; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(leftW+4,12); ctx.lineTo(leftW+4,h-12); ctx.stroke();
  syncTrigUI();
}
function syncTrigUI(){
  var theta=P.trig.theta, info=trigInfo(theta);
  if($('trigTheta')) $('trigTheta').value=theta;
  if($('trigThetaLbl')) $('trigThetaLbl').textContent=N.fmt(theta,0)+'° / '+N.fmt(info.rad,3)+' rad';
  if($('trigSin')) $('trigSin').textContent=N.fmt(info.sin,3);
  if($('trigCos')) $('trigCos').textContent=N.fmt(info.cos,3);
  if($('trigTan')) $('trigTan').textContent=info.tan===null?'不存在':N.fmt(info.tan,3);
  if($('trigRadMetric')) $('trigRadMetric').textContent=N.fmt(info.rad,3)+' rad';
  if($('trigQuadMetric')) $('trigQuadMetric').textContent=info.quad;
  if($('trigSigns')) $('trigSigns').textContent=info.signs;
  if($('trigIdentity')) $('trigIdentity').textContent='sin²θ + cos²θ = '+N.fmt(info.sin*info.sin+info.cos*info.cos,3)+' = 1.000';
  if($('trigTanFormula')) $('trigTanFormula').textContent=info.tan===null?'tan θ = sin θ / cos θ（cos θ = 0，tan θ 无意义）':'tan θ = sin θ / cos θ = '+N.fmt(info.tan,3);
  $$('.math-special').forEach(function(b){ b.classList.toggle('on',Number(b.dataset.angle)===((theta%360)+360)%360&&theta<=360); });
  if($('trigSummary')) $('trigSummary').textContent='θ = '+N.fmt(theta,0)+'° = '+N.fmt(info.rad,3)+' rad；sin θ = '+N.fmt(info.sin,3)+'，cos θ = '+N.fmt(info.cos,3)+'，tan θ = '+(info.tan===null?'不存在':N.fmt(info.tan,3))+'；'+info.quad;
}
function vectorInfo(p){
  var dot=p.ax*p.bx+p.ay*p.by, cross=p.ax*p.by-p.ay*p.bx;
  var ma=Math.sqrt(p.ax*p.ax+p.ay*p.ay), mb=Math.sqrt(p.bx*p.bx+p.by*p.by);
  var den=ma*mb, cosv=den>1e-12?clamp(dot/den,-1,1):null;
  var angle=cosv===null?null:Math.acos(cosv)*180/Math.PI;
  var proj=mb>1e-12?dot/mb:null;
  var rel=ma<1e-12||mb<1e-12?'含零向量，夹角未定义':Math.abs(dot)<1e-9?'垂直（a ⊥ b）':Math.abs(cross)<1e-9?'共线（a ∥ b）':'一般夹角';
  return {dot:dot,cross:cross,ma:ma,mb:mb,cos:cosv,angle:angle,proj:proj,rel:rel};
}
function drawVector(){
  var cv=$('mathVecCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var p=P.vector, map=mapEqual(w,h,-7.5,7.5,-4.7,4.7,28), info=vectorInfo(p);
  state.vecGeom={map:map};
  drawAxes(ctx,w,h,map,{step:1,xLabel:'x',yLabel:'y'});
  var ox=map.x(0), oy=map.y(0), ax=map.x(p.ax), ay=map.y(p.ay), bx=map.x(p.bx), by=map.y(p.by);
  var sx=map.x(p.ax+p.bx), sy=map.y(p.ay+p.by);
  ctx.save();
  ctx.globalAlpha=.13; ctx.fillStyle=C.fill;
  ctx.beginPath(); ctx.moveTo(ox,oy); ctx.lineTo(ax,ay); ctx.lineTo(sx,sy); ctx.lineTo(bx,by); ctx.closePath(); ctx.fill();
  ctx.globalAlpha=1;
  ctx.setLineDash([5,4]); ctx.strokeStyle=C.muted; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(sx,sy); ctx.lineTo(bx,by); ctx.stroke(); ctx.setLineDash([]);
  if(info.ma>1e-9&&info.mb>1e-9){
    arrow(ctx,bx,by,ax,ay,C.diff,1.8,[6,5]);
    arrow(ctx,ox,oy,sx,sy,C.sum,2.5);
  }
  arrow(ctx,ox,oy,ax,ay,C.vectorA,2.8);
  arrow(ctx,ox,oy,bx,by,C.vectorB,2.8);
  ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(ax,ay,7,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=C.vectorA; ctx.beginPath(); ctx.arc(ax,ay,4.6,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(bx,by,7,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=C.vectorB; ctx.beginPath(); ctx.arc(bx,by,4.6,0,Math.PI*2); ctx.fill();
  softLabel(ctx,'a',ax+10,ay-12,C.vectorA,'left');
  softLabel(ctx,'b',bx+10,by-12,C.vectorB,'left');
  if(info.ma>1e-9&&info.mb>1e-9) softLabel(ctx,'a+b',sx+8,sy+12,C.sum,'left');
  if(info.ma>1e-9&&info.mb<1e-9) softLabel(ctx,'a',ax+10,ay-12,C.vectorA,'left');
  ctx.restore();
  syncVectorUI();
}
function syncVectorUI(){
  var p=P.vector, info=vectorInfo(p);
  var ids={ax:'vecAx',ay:'vecAy',bx:'vecBx',by:'vecBy'};
  Object.keys(ids).forEach(function(k){
    if($(ids[k])) $(ids[k]).value=p[k];
    if($(ids[k]+'Lbl')) $(ids[k]+'Lbl').textContent=N.fmt(p[k],1);
  });
  if($('vecDot')) $('vecDot').textContent=N.fmt(info.dot,2);
  if($('vecMagA')) $('vecMagA').textContent=N.fmt(info.ma,2);
  if($('vecMagB')) $('vecMagB').textContent=N.fmt(info.mb,2);
  if($('vecAngle')) $('vecAngle').textContent=info.angle===null?'—':N.deg(info.angle,1);
  if($('vecCos')) $('vecCos').textContent=info.cos===null?'—':N.fmt(info.cos,3);
  if($('vecProj')) $('vecProj').textContent=info.proj===null?'—':N.fmt(info.proj,2);
  if($('vecRelation')) $('vecRelation').textContent=info.rel;
  if($('vecFormula')) $('vecFormula').textContent='a = ('+N.fmt(p.ax,1)+', '+N.fmt(p.ay,1)+')，b = ('+N.fmt(p.bx,1)+', '+N.fmt(p.by,1)+')；a·b = ax·bx + ay·by = '+N.fmt(info.dot,2);
  if($('vecSummary')) $('vecSummary').textContent='a·b = '+N.fmt(info.dot,2)+'，|a| = '+N.fmt(info.ma,2)+'，|b| = '+N.fmt(info.mb,2)+'，cos θ = '+(info.cos===null?'—':N.fmt(info.cos,3))+'，θ = '+(info.angle===null?'—':N.deg(info.angle,1))+'，'+info.rel;
}
function ellipseInfo(p){
  var a=p.a, c=p.c, b=Math.sqrt(Math.max(0,a*a-c*c)), phi=p.phi*Math.PI/180;
  var px=a*Math.cos(phi), py=b*Math.sin(phi);
  var r1=Math.sqrt((px+c)*(px+c)+py*py), r2=Math.sqrt((px-c)*(px-c)+py*py);
  return {a:a,b:b,c:c,e:c/a,phi:p.phi,px:px,py:py,r1:r1,r2:r2,sum:r1+r2};
}
function drawEllipse(){
  var cv=$('mathEllipseCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var p=P.ellipse, info=ellipseInfo(p), E=p.a+0.9, map=mapEqual(w,h,-E,E,-E,E,26);
  state.ellGeom={map:map,b:info.b};
  drawAxes(ctx,w,h,map,{step:1,xLabel:'x',yLabel:'y'});
  var cx=map.x(0), cy=map.y(0), rx=info.a*map.s, ry=info.b*map.s;
  var px=map.x(info.px), py=map.y(info.py), f1x=map.x(-info.c), f2x=map.x(info.c);
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);
  ctx.fillStyle=C.ellipse; ctx.globalAlpha=.1; ctx.fill(); ctx.globalAlpha=1;
  ctx.strokeStyle=C.ellipse; ctx.lineWidth=2.6; ctx.stroke();
  ctx.strokeStyle=C.feature2; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(f1x,cy); ctx.stroke();
  ctx.strokeStyle=C.locus; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(f2x,cy); ctx.stroke();
  ctx.fillStyle=C.feature; ctx.beginPath(); ctx.arc(f1x,cy,4.8,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(f2x,cy,4.8,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(px,py,7,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=C.locus; ctx.beginPath(); ctx.arc(px,py,4.8,0,Math.PI*2); ctx.fill();
  softLabel(ctx,'F₁',f1x-8,cy+16,C.feature,'right');
  softLabel(ctx,'F₂',f2x+8,cy+16,C.feature,'left');
  softLabel(ctx,'P',px+9,py-10,C.locus,'left');
  softLabel(ctx,'r₁='+N.fmt(info.r1,2),(px+f1x)/2-6,(py+cy)/2-10,C.feature2,'center');
  softLabel(ctx,'r₂='+N.fmt(info.r2,2),(px+f2x)/2+6,(py+cy)/2-10,C.locus,'center');
  ctx.restore();
  syncEllipseUI();
}
function syncEllipseUI(){
  var p=P.ellipse, info=ellipseInfo(p);
  if($('ellA')) $('ellA').value=p.a;
  if($('ellC')) $('ellC').value=p.c;
  if($('ellPhi')) $('ellPhi').value=p.phi;
  if($('ellALbl')) $('ellALbl').textContent=N.fmt(p.a,1);
  if($('ellCLbl')) $('ellCLbl').textContent=N.fmt(p.c,1);
  if($('ellPhiLbl')) $('ellPhiLbl').textContent=N.fmt(p.phi,0)+'°';
  if($('ellB')) $('ellB').textContent=N.fmt(info.b,2);
  if($('ellE')) $('ellE').textContent=N.fmt(info.e,3);
  if($('ellSum')) $('ellSum').textContent=N.fmt(info.sum,2);
  if($('ellP')) $('ellP').textContent=N.coord(info.px,info.py,2);
  if($('ellEq')) $('ellEq').textContent='x²/'+N.fmt(info.a*info.a,2)+' + y²/'+N.fmt(info.b*info.b,2)+' = 1';
  if($('ellRel')) $('ellRel').textContent='a² = b² + c²：'+N.fmt(info.a*info.a,2)+' = '+N.fmt(info.b*info.b,2)+' + '+N.fmt(info.c*info.c,2);
  if($('ellPFs')) $('ellPFs').textContent='|PF₁| = '+N.fmt(info.r1,2)+'，|PF₂| = '+N.fmt(info.r2,2)+'，和 = '+N.fmt(info.sum,2)+' = 2a';
  if($('ellSummary')) $('ellSummary').textContent='x²/'+N.fmt(info.a*info.a,2)+' + y²/'+N.fmt(info.b*info.b,2)+' = 1；a = '+N.fmt(info.a,2)+'，b = '+N.fmt(info.b,2)+'，c = '+N.fmt(info.c,2)+'，e = '+N.fmt(info.e,3)+'；|PF₁| + |PF₂| = '+N.fmt(info.sum,2)+' = 2a';
}
function niceStep(span){
  if(!isFinite(span)||span<=0) return 1;
  var raw=span/6, mag=Math.pow(10,Math.floor(Math.log(raw)/Math.LN10)), norm=raw/mag;
  var cands=[1,2,2.5,5,10], best=cands[0], bd=Infinity;
  for(var i=0;i<cands.length;i++){ var d=Math.abs(cands[i]-norm); if(d<bd){ bd=d; best=cands[i]; } }
  return best*mag;
}
function sequenceInfo(p){
  var isA=p.mode!=='geom';
  var n=clamp(Math.round(p.n),1,12), a1=p.a1, term, sum, trend;
  if(isA){
    term=a1+(n-1)*p.d;
    sum=n*(2*a1+(n-1)*p.d)/2;
    trend=Math.abs(p.d)<1e-9?'常数列':p.d>0?'单调递增':'单调递减';
  }else{
    var q=p.q;
    term=a1*Math.pow(q,n-1);
    sum=Math.abs(q-1)<1e-9?n*a1:a1*(1-Math.pow(q,n))/(1-q);
    trend=Math.abs(a1)<1e-9?'常数列 0':Math.abs(q-1)<1e-9?'常数列':q>1?(a1>0?'单调递增':'单调递减'):(a1>0?'单调递减（趋于 0）':'单调递增（趋于 0）');
  }
  var terms=[];
  for(var k=1;k<=n;k++) terms.push(isA?a1+(k-1)*p.d:a1*Math.pow(p.q,k-1));
  return {isA:isA,n:n,a1:a1,d:p.d,q:p.q,term:term,sum:sum,trend:trend,terms:terms};
}
function drawSeq(){
  var cv=$('mathSeqCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=sequenceInfo(P.seq), vals=info.terms;
  var mn=Math.min.apply(null,vals), mx=Math.max.apply(null,vals), span=mx-mn;
  if(span<1e-9){ mn-=2; mx+=2; } else { var padY=Math.max(1,span*0.22); mn-=padY; mx+=padY; }
  var yStep=niceStep(mx-mn), map=mapRect(w,h,-0.9,12.9,mn,mx,32);
  state.seqGeom={map:map,pad:32};
  drawAxes(ctx,w,h,map,{step:1,yStep:yStep,xLabel:'n',yLabel:'aₙ'});
  clipPlot(ctx,w,h,32,function(){
    ctx.save();
    var i, px, py, x0, y0, last;
    ctx.setLineDash([4,4]); ctx.strokeStyle=C.feature2; ctx.lineWidth=1.5; ctx.beginPath();
    for(i=0;i<vals.length;i++){ px=map.x(i+1); py=map.y(vals[i]); if(i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py); }
    ctx.stroke(); ctx.setLineDash([]);
    var zeroY=map.yr[0]<=0&&map.yr[1]>=0?map.y(0):(map.yr[0]>0?h-32:32);
    for(i=0;i<vals.length;i++){
      x0=map.x(i+1); y0=map.y(vals[i]); last=i===vals.length-1;
      ctx.strokeStyle=last?C.feature:C.sequence; ctx.lineWidth=last?2.4:1.6; ctx.globalAlpha=last?0.95:0.55;
      ctx.beginPath(); ctx.moveTo(x0,zeroY); ctx.lineTo(x0,y0); ctx.stroke(); ctx.globalAlpha=1;
      ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(x0,y0,last?6.2:4.6,0,Math.PI*2); ctx.fill();
      ctx.fillStyle=last?C.feature:C.sequence; ctx.beginPath(); ctx.arc(x0,y0,last?4.4:3.2,0,Math.PI*2); ctx.fill();
    }
    var nx=map.x(info.n), ny=clamp(map.y(info.term)-12,22,h-22);
    var txt='aₙ = '+N.fmt(info.term,2);
    if(nx>w-150) softLabel(ctx,txt,nx-10,ny,C.feature,'right');
    else softLabel(ctx,txt,nx+10,ny,C.feature,'left');
    ctx.restore();
  });
  syncSeqUI();
}
function syncSeqUI(){
  var p=P.seq, info=sequenceInfo(p);
  $$('.math-seq-mode').forEach(function(btn){
    var on=btn.dataset.mode===p.mode;
    btn.classList.toggle('on',on);
    btn.setAttribute('aria-pressed',on?'true':'false');
  });
  if($('seqDRow')) $('seqDRow').classList.toggle('math-ctrl-hidden',p.mode==='geom');
  if($('seqQRow')) $('seqQRow').classList.toggle('math-ctrl-hidden',p.mode!=='geom');
  if($('seqA1')) $('seqA1').value=p.a1;
  if($('seqD')) $('seqD').value=p.d;
  if($('seqQ')) $('seqQ').value=p.q;
  if($('seqN')) $('seqN').value=info.n;
  if($('seqA1Lbl')) $('seqA1Lbl').textContent=N.fmt(p.a1,1);
  if($('seqDLbl')) $('seqDLbl').textContent=N.fmt(p.d,1);
  if($('seqQLbl')) $('seqQLbl').textContent=N.fmt(p.q,1);
  if($('seqNLbl')) $('seqNLbl').textContent='n = '+info.n;
  if($('seqModePill')) $('seqModePill').textContent=info.isA?'aₙ = a₁ + (n − 1)d':'aₙ = a₁ · q^(n − 1)';
  if($('seqNth')) $('seqNth').textContent=N.fmt(info.term,2);
  if($('seqSum')) $('seqSum').textContent=N.fmt(info.sum,2);
  if($('seqParam')) $('seqParam').textContent=info.isA?'d = '+N.fmt(p.d,1):'q = '+N.fmt(p.q,1);
  if($('seqTrend')) $('seqTrend').textContent=info.trend;
  var termTxt, sumTxt, recurTxt;
  if(info.isA){
    termTxt='aₙ = a₁ + (n − 1)d = '+N.fmt(p.a1,1)+' + '+N.fmt(info.n-1,0)+' × '+N.fmt(p.d,1)+' = '+N.fmt(info.term,2);
    sumTxt='Sₙ = n(a₁ + aₙ) / 2 = '+N.fmt(info.n,0)+' × ('+N.fmt(p.a1,1)+' + '+N.fmt(info.term,2)+') / 2 = '+N.fmt(info.sum,2);
    recurTxt='递推关系：aₙ₊₁ − aₙ = d = '+N.fmt(p.d,1)+'（常数）';
  }else{
    var q=p.q;
    termTxt='aₙ = a₁ · q^(n − 1) = '+N.fmt(p.a1,1)+' × '+N.fmt(Math.pow(q,info.n-1),3)+' = '+N.fmt(info.term,2);
    sumTxt=Math.abs(q-1)<1e-9?'Sₙ = n · a₁ = '+N.fmt(info.n,0)+' × '+N.fmt(p.a1,1)+' = '+N.fmt(info.sum,2):'Sₙ = a₁(1 − qⁿ) / (1 − q) = '+N.fmt(p.a1,1)+' × (1 − '+N.fmt(Math.pow(q,info.n),3)+') / ('+N.fmt(1-q,2)+') = '+N.fmt(info.sum,2);
    recurTxt='递推关系：aₙ₊₁ / aₙ = q = '+N.fmt(q,1)+'（常数）';
  }
  if($('seqTermFormula')) $('seqTermFormula').textContent=termTxt;
  if($('seqSumFormula')) $('seqSumFormula').textContent=sumTxt;
  if($('seqRecur')) $('seqRecur').textContent=recurTxt;
}
function cubicText(p){
  var s=(p.a<0?'−':'')+N.fmt(Math.abs(p.a),1)+'x³';
  if(Math.abs(p.b)>1e-9) s+=(p.b>0?' + ':' − ')+N.fmt(Math.abs(p.b),1)+'x²';
  if(Math.abs(p.c)>1e-9) s+=(p.c>0?' + ':' − ')+N.fmt(Math.abs(p.c),1)+'x';
  return 'f(x) = '+s;
}
function derivPolyText(p){
  var a=3*p.a, b=2*p.b, c=p.c;
  var s=(a<0?'−':'')+N.fmt(Math.abs(a),2)+'x²';
  if(Math.abs(b)>1e-9) s+=(b>0?' + ':' − ')+N.fmt(Math.abs(b),2)+'x';
  if(Math.abs(c)>1e-9) s+=(c>0?' + ':' − ')+N.fmt(Math.abs(c),2);
  return 'f′(x) = '+s;
}
function derivInfo(p){
  var f=function(x){ return p.a*x*x*x+p.b*x*x+p.c*x; };
  var df=function(x){ return 3*p.a*x*x+2*p.b*x+p.c; };
  var disc=4*p.b*p.b-12*p.a*p.c, roots=[];
  if(disc>1e-9){
    var s=Math.sqrt(disc), den=6*p.a;
    roots=[(-2*p.b-s)/den,(-2*p.b+s)/den].sort(function(u,v){ return u-v; });
  }else if(Math.abs(disc)<=1e-9){
    roots=[-p.b/(3*p.a)];
  }
  var inc=[], dec=[], ext=[];
  if(roots.length===2){
    if(p.a>0){
      inc=[[-Infinity,roots[0]],[roots[1],Infinity]];
      dec=[[roots[0],roots[1]]];
      ext=[{x:roots[0],y:f(roots[0]),kind:'极大值'},{x:roots[1],y:f(roots[1]),kind:'极小值'}];
    }else{
      inc=[[roots[0],roots[1]]];
      dec=[[-Infinity,roots[0]],[roots[1],Infinity]];
      ext=[{x:roots[0],y:f(roots[0]),kind:'极小值'},{x:roots[1],y:f(roots[1]),kind:'极大值'}];
    }
  }else if(p.a>0){
    inc=[[-Infinity,Infinity]];
  }else{
    dec=[[-Infinity,Infinity]];
  }
  var x0=p.x0, fx=f(x0), k=df(x0);
  return {a:p.a,b:p.b,c:p.c,x0:x0,f:f,df:df,disc:disc,roots:roots,inc:inc,dec:dec,ext:ext,fx:fx,k:k,intercept:fx-k*x0};
}
function intervalText(iv){
  if(iv[0]===-Infinity&&iv[1]===Infinity) return 'R';
  if(iv[0]===-Infinity) return '(−∞, '+N.fmt(iv[1],2)+']';
  if(iv[1]===Infinity) return '['+N.fmt(iv[0],2)+', +∞)';
  return '['+N.fmt(iv[0],2)+', '+N.fmt(iv[1],2)+']';
}
function intervalsText(list){ return list.map(intervalText).join(' 和 '); }
function monoText(d){
  if(d.inc.length&&d.dec.length) return '单调递增区间：'+intervalsText(d.inc)+'；单调递减区间：'+intervalsText(d.dec);
  if(d.inc.length) return '在 R 上单调递增（f′(x) ≥ 0）';
  return '在 R 上单调递减（f′(x) ≤ 0）';
}
function extremaText(d){
  if(!d.ext.length) return '无极值点（f′ 不变号）';
  return d.ext.map(function(e){ return e.kind+' f('+N.fmt(e.x,2)+') = '+N.fmt(e.y,2); }).join('；');
}
function tangentText(d){
  var s='在 x₀ = '+N.fmt(d.x0,2)+' 处：y = ', k=d.k, b=d.intercept;
  if(Math.abs(k)<1e-9){ s+=N.fmt(b,2); }
  else{
    s+=(k<0?'−':'')+N.fmt(Math.abs(k),2)+'x';
    if(Math.abs(b)>1e-9) s+=(b>0?' + ':' − ')+N.fmt(Math.abs(b),2);
  }
  return s;
}
function drawDeriv(){
  var cv=$('mathDerivCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var p=P.deriv, d=derivInfo(p), map=mapRect(w,h,-4.5,4.5,-8,8,30);
  state.derivGeom={map:map,pad:30};
  drawAxes(ctx,w,h,map,{step:1,xLabel:'x',yLabel:'y'});
  clipPlot(ctx,w,h,30,function(){
    ctx.save();
    var px, xw, py, started;
    ctx.setLineDash([5,4]); ctx.strokeStyle=C.derivative; ctx.lineWidth=1.8; ctx.beginPath(); started=false;
    for(px=30;px<=w-30;px+=2){
      xw=map.xr[0]+(px-30)/(w-60)*(map.xr[1]-map.xr[0]); py=map.y(d.df(xw));
      if(!started){ ctx.moveTo(px,py); started=true; } else ctx.lineTo(px,py);
    }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle=C.fn; ctx.lineWidth=2.7; ctx.beginPath(); started=false;
    for(px=30;px<=w-30;px+=2){
      xw=map.xr[0]+(px-30)/(w-60)*(map.xr[1]-map.xr[0]); py=map.y(d.f(xw));
      if(!started){ ctx.moveTo(px,py); started=true; } else ctx.lineTo(px,py);
    }
    ctx.stroke();
    d.roots.forEach(function(rx){
      if(rx<map.xr[0]||rx>map.xr[1]) return;
      var rxp=map.x(rx), ryp=map.y(d.f(rx));
      ctx.setLineDash([4,4]); ctx.strokeStyle=C.critical; ctx.lineWidth=1.3;
      ctx.beginPath(); ctx.moveTo(rxp,30); ctx.lineTo(rxp,h-30); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(rxp,ryp,6.2,0,Math.PI*2); ctx.fill();
      ctx.fillStyle=C.critical; ctx.beginPath(); ctx.arc(rxp,ryp,4.2,0,Math.PI*2); ctx.fill();
    });
    var xa=map.xr[0], xb=map.xr[1];
    ctx.strokeStyle=C.tangent; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.moveTo(map.x(xa),map.y(d.k*xa+d.intercept)); ctx.lineTo(map.x(xb),map.y(d.k*xb+d.intercept)); ctx.stroke();
    var x0p=map.x(d.x0), y0p=map.y(d.fx);
    ctx.setLineDash([4,4]); ctx.strokeStyle=C.muted; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(x0p,y0p); ctx.lineTo(x0p,map.y(0)); ctx.stroke(); ctx.setLineDash([]);
    var nearRoot=d.roots.some(function(rx){ return Math.abs(rx-d.x0)<1e-6; });
    ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(x0p,y0p,7,0,Math.PI*2); ctx.fill();
    if(nearRoot){ ctx.strokeStyle=C.critical; ctx.lineWidth=2.4; ctx.beginPath(); ctx.arc(x0p,y0p,8.6,0,Math.PI*2); ctx.stroke(); }
    ctx.fillStyle=C.tangent; ctx.beginPath(); ctx.arc(x0p,y0p,4.8,0,Math.PI*2); ctx.fill();
    var ly=clamp(y0p-12,22,h-22), label='P '+N.coord(d.x0,d.fx,2);
    if(x0p>w-160) softLabel(ctx,label,x0p-10,ly,C.tangent,'right');
    else softLabel(ctx,label,x0p+10,ly,C.tangent,'left');
    softLabel(ctx,'k = f′(x₀) = '+N.fmt(d.k,2),38,44,C.tangent,'left');
    ctx.restore();
  });
  syncDerivUI();
}
function syncDerivUI(){
  var p=P.deriv, d=derivInfo(p);
  if($('derivA')) $('derivA').value=p.a;
  if($('derivB')) $('derivB').value=p.b;
  if($('derivC')) $('derivC').value=p.c;
  if($('derivX')) $('derivX').value=p.x0;
  if($('derivALbl')) $('derivALbl').textContent=N.fmt(p.a,1);
  if($('derivBLbl')) $('derivBLbl').textContent=N.fmt(p.b,1);
  if($('derivCLbl')) $('derivCLbl').textContent=N.fmt(p.c,1);
  if($('derivXLbl')) $('derivXLbl').textContent=N.fmt(p.x0,1);
  if($('derivFX')) $('derivFX').textContent=N.fmt(d.fx,2);
  if($('derivSlope')) $('derivSlope').textContent=N.fmt(d.k,2);
  if($('derivCrit')) $('derivCrit').textContent=d.roots.length===0?'无':d.roots.length===1?'x = '+N.fmt(d.roots[0],2):'x₁ = '+N.fmt(d.roots[0],2)+'，x₂ = '+N.fmt(d.roots[1],2);
  if($('derivTrend')) $('derivTrend').textContent=d.inc.length&&d.dec.length?(p.a>0?'先增后减再增':'先减后增再减'):d.inc.length?'R 上单调递增':'R 上单调递减';
  if($('derivF')) $('derivF').textContent=cubicText(p);
  if($('derivDF')) $('derivDF').textContent=derivPolyText(p);
  if($('derivTan')) $('derivTan').textContent=tangentText(d);
  if($('derivExtText')) $('derivExtText').textContent=extremaText(d);
  if($('derivMonoText')) $('derivMonoText').textContent=monoText(d);
}
function comb(n,k){
  if(k<0||k>n) return 0;
  k=Math.min(k,n-k);
  var r=1;
  for(var i=1;i<=k;i++) r=r*(n-k+i)/i;
  return Math.round(r);
}
function probInfo(p){
  var n=clamp(Math.round(p.n),1,20), pr=clamp(Math.round(p.p*20)/20,0.05,0.95), k=clamp(Math.round(p.k),0,n);
  var pmfs=[], maxP=0, i, v;
  for(i=0;i<=n;i++){
    v=comb(n,i)*Math.pow(pr,i)*Math.pow(1-pr,n-i);
    pmfs.push(v);
    if(v>maxP) maxP=v;
  }
  var modes=[];
  for(i=0;i<=n;i++){ if(maxP-pmfs[i]<1e-12) modes.push(i); }
  var modeText=modes.length===1?'k = '+modes[0]:modes.map(function(m){ return 'k = '+m; }).join(' 与 ');
  var mean=n*pr, variance=n*pr*(1-pr);
  return {n:n,p:pr,k:k,pmfs:pmfs,pk:pmfs[k],mean:mean,variance:variance,sigma:Math.sqrt(variance),c:comb(n,k),modes:modes,modeText:modeText,maxP:maxP};
}
function drawProb(){
  var cv=$('mathProbCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=probInfo(P.prob), top=Math.max(info.maxP*1.2,0.06);
  var map=mapRect(w,h,-0.45,info.n+0.45,0,top,44);
  var step=info.n>16?2:1;
  state.probGeom={map:map,pad:44,n:info.n};
  drawAxes(ctx,w,h,map,{step:step,yStep:niceStep(top),xLabel:'k',yLabel:'P(X = k)',origin:'0'});
  clipPlot(ctx,w,h,44,function(){
    ctx.save();
    var base=map.y(0), bw=Math.min(map.sx*0.62,40), i, cx, y;
    for(i=0;i<=info.n;i++){
      cx=map.x(i); y=map.y(info.pmfs[i]);
      ctx.fillStyle=i===info.k?C.probabilityHi:C.probability;
      ctx.globalAlpha=i===info.k?1:0.78;
      ctx.fillRect(cx-bw/2,y,bw,Math.max(1,base-y));
    }
    ctx.globalAlpha=1;
    var mx=map.x(info.mean);
    ctx.setLineDash([5,4]); ctx.strokeStyle=C.critical; ctx.lineWidth=1.7;
    ctx.beginPath(); ctx.moveTo(mx,44); ctx.lineTo(mx,h-44); ctx.stroke(); ctx.setLineDash([]);
    var selX=map.x(info.k), selY=clamp(map.y(info.pmfs[info.k])-15,72,h-58);
    var txtAlign=selX>w-128?'right':selX<76?'left':'center';
    softLabel(ctx,'P(X = '+info.k+') = '+N.fmt(info.pk,4),clamp(selX,60,w-60),selY,C.probabilityHi,txtAlign);
    ctx.restore();
  });
  softLabel(ctx,'E(X) = np = '+N.fmt(info.mean,2),clamp(map.x(info.mean),72,w-72),20,C.critical,'center');
  syncProbUI();
}
function syncProbUI(){
  var p=P.prob, info=probInfo(p);
  if($('probN')) $('probN').value=info.n;
  if($('probP')) $('probP').value=info.p;
  if($('probK')){ $('probK').max=info.n; $('probK').value=info.k; }
  if($('probNLbl')) $('probNLbl').textContent='n = '+info.n;
  if($('probPLbl')) $('probPLbl').textContent='p = '+N.fmt(info.p,2);
  if($('probKLbl')) $('probKLbl').textContent='k = '+info.k;
  if($('probPill')) $('probPill').textContent='X ~ B('+info.n+', '+N.fmt(info.p,2)+')';
  if($('probPkMetric')) $('probPkMetric').textContent=N.fmt(info.pk,4);
  if($('probEMetric')) $('probEMetric').textContent=N.fmt(info.mean,2);
  if($('probDMetric')) $('probDMetric').textContent=N.fmt(info.variance,2);
  if($('probSigmaMetric')) $('probSigmaMetric').textContent=N.fmt(info.sigma,3);
  var powProd=Math.pow(info.p,info.k)*Math.pow(1-info.p,info.n-info.k);
  if($('probFormula')) $('probFormula').textContent='P(X = '+info.k+') = C('+info.n+', '+info.k+') × '+N.fmt(info.p,2)+'^'+info.k+' × '+N.fmt(1-info.p,2)+'^'+(info.n-info.k)+' = '+N.fmt(info.c,0)+' × '+N.fmt(powProd,6)+' = '+N.fmt(info.pk,4);
  if($('probModeLine')) $('probModeLine').textContent='最可能取值：'+info.modeText+'（使 P(X = k) 最大的 k）';
  if($('probMeanLine')) $('probMeanLine').textContent='E(X) = np = '+N.fmt(info.mean,2)+'；D(X) = np(1 − p) = '+N.fmt(info.variance,2)+'；σ = √D(X) = '+N.fmt(info.sigma,3);
  if($('probNoteLine')) $('probNoteLine').textContent='判定：n 次独立重复试验中，每次成功概率均为 p，X 为成功次数，则 X ~ B(n, p)。';
}
function probCsvLines(){
  var info=probInfo(P.prob), lines=['项目,数值'];
  lines.push('试验次数 n,'+info.n); lines.push('单次成功概率 p,'+N.fmt(info.p,2)); lines.push('选中 k,'+info.k); lines.push('P(X = k),'+N.fmt(info.pk,4)); lines.push('数学期望 E(X),'+N.fmt(info.mean,2)); lines.push('方差 D(X),'+N.fmt(info.variance,2)); lines.push('标准差 σ,'+N.fmt(info.sigma,3)); lines.push('最可能取值,'+info.modeText); lines.push('分布列,'+info.pmfs.map(function(v,i){ return i+': '+N.fmt(v,4); }).join('；'));
  return lines;
}
function solidInfo(p){
  var a=clamp(p.a,1,6), th=((p.theta%360)+360)%360, ph=clamp(p.phi,5,70);
  var rad=Math.PI/180, cth=Math.cos(th*rad), sth=Math.sin(th*rad), cph=Math.cos(ph*rad), sph=Math.sin(ph*rad);
  var raw={A:[0,0,0],B:[a,0,0],C:[a,a,0],D:[0,a,0],A1:[0,0,a],B1:[a,0,a],C1:[a,a,a],D1:[0,a,a]};
  var world={}, names=Object.keys(raw), minX=Infinity, maxX=-Infinity, minY=Infinity, maxY=-Infinity;
  names.forEach(function(n){
    var v=raw[n], x=v[0], y=v[1], z=v[2];
    var xr=x*cth-y*sth, yr=x*sth+y*cth;
    var px=xr, py=-(z*cph+yr*sph), depth=yr*cph-z*sph;
    world[n]={x:px,y:py,depth:depth};
    if(px<minX) minX=px; if(px>maxX) maxX=px; if(py<minY) minY=py; if(py>maxY) maxY=py;
  });
  var ac=Math.sqrt(2)*a, diag=Math.sqrt(3)*a;
  return {a:a,theta:th,phi:ph,cth:cth,sth:sth,cph:cph,sph:sph,raw:raw,world:world,names:names,minX:minX,maxX:maxX,minY:minY,maxY:maxY,spanX:Math.max(0.001,maxX-minX),spanY:Math.max(0.001,maxY-minY),ac:ac,diag:diag,angleDeg:Math.atan2(a,ac)*180/Math.PI,vol:a*a*a,surf:6*a*a};
}
var SOLID_EDGES=[['A','B'],['B','C'],['C','D'],['D','A'],['A1','B1'],['B1','C1'],['C1','D1'],['D1','A1'],['A','A1'],['B','B1'],['C','C1'],['D','D1']];
var SOLID_FACES=[['A','B','C','D'],['A1','B1','C1','D1'],['A','B','B1','A1'],['B','C','C1','B1'],['C','D','D1','C1'],['D','A','A1','D1']];
var SOLID_LABELS={A:'A',B:'B',C:'C',D:'D',A1:'A₁',B1:'B₁',C1:'C₁',D1:'D₁'};
function drawSolid(){
  var cv=$('mathSolidCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=solidInfo(P.solid);
  clearPaper(ctx,w,h);
  ctx.save();
  ctx.strokeStyle=C.grid; ctx.lineWidth=1; ctx.globalAlpha=0.55;
  for(var gx=24;gx<w;gx+=28){ ctx.beginPath(); ctx.moveTo(gx+0.5,0); ctx.lineTo(gx+0.5,h); ctx.stroke(); }
  for(var gy=24;gy<h;gy+=28){ ctx.beginPath(); ctx.moveTo(0,gy+0.5); ctx.lineTo(w,gy+0.5); ctx.stroke(); }
  ctx.globalAlpha=1;
  ctx.restore();
  var padX=50, padTop=50, padBot=32;
  var scale=Math.min((w-2*padX)/info.spanX,(h-padTop-padBot)/info.spanY);
  var cx=(info.minX+info.maxX)/2, cy=(info.minY+info.maxY)/2;
  var midY=padTop+(h-padTop-padBot)/2;
  function P2(v){ return {x:w/2+(v.x-cx)*scale,y:midY+(v.y-cy)*scale}; }
  function proj3(x,y,z){
    var xr=x*info.cth-y*info.sth, yr=x*info.sth+y*info.cth;
    return P2({x:xr,y:-(z*info.cph+yr*info.sph)});
  }
  var pts={}, hid='A', maxDepth=-Infinity;
  info.names.forEach(function(n){
    pts[n]=P2(info.world[n]);
    if(info.world[n].depth>maxDepth){ maxDepth=info.world[n].depth; hid=n; }
  });
  var center=proj3(info.a/2,info.a/2,info.a/2);
  var faces=SOLID_FACES.map(function(f){
    var d=0; f.forEach(function(n){ d+=info.world[n].depth; });
    return {v:f,depth:d/f.length};
  }).sort(function(u,v){ return v.depth-u.depth; });
  ctx.save();
  faces.forEach(function(f,idx){
    ctx.beginPath();
    f.v.forEach(function(n,i){ if(i===0) ctx.moveTo(pts[n].x,pts[n].y); else ctx.lineTo(pts[n].x,pts[n].y); });
    ctx.closePath();
    ctx.fillStyle=C.solid; ctx.globalAlpha=0.035+idx*0.017; ctx.fill();
  });
  ctx.globalAlpha=1;
  ctx.beginPath();
  ['A','B','C','D'].forEach(function(n,i){ if(i===0) ctx.moveTo(pts[n].x,pts[n].y); else ctx.lineTo(pts[n].x,pts[n].y); });
  ctx.closePath(); ctx.fillStyle=C.solidPlane; ctx.globalAlpha=0.14; ctx.fill(); ctx.globalAlpha=1;
  SOLID_EDGES.forEach(function(e){
    var hidden=e[0]===hid||e[1]===hid;
    ctx.beginPath(); ctx.moveTo(pts[e[0]].x,pts[e[0]].y); ctx.lineTo(pts[e[1]].x,pts[e[1]].y);
    if(hidden){ ctx.setLineDash([5,4]); ctx.strokeStyle=C.solidBack; ctx.lineWidth=1.5; ctx.globalAlpha=0.9; }
    else{ ctx.setLineDash([]); ctx.strokeStyle=C.solid; ctx.lineWidth=1.8; ctx.globalAlpha=1; }
    ctx.stroke();
  });
  ctx.setLineDash([]); ctx.globalAlpha=1;
  ctx.strokeStyle=C.tangent; ctx.lineWidth=2.2; ctx.setLineDash([6,4]);
  ctx.beginPath(); ctx.moveTo(pts.A.x,pts.A.y); ctx.lineTo(pts.C.x,pts.C.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle=C.solidAngle; ctx.lineWidth=2.2;
  ctx.beginPath(); ctx.moveTo(pts.C.x,pts.C.y); ctx.lineTo(pts.C1.x,pts.C1.y); ctx.stroke();
  arrow(ctx,pts.A.x,pts.A.y,pts.C1.x,pts.C1.y,C.feature,2.9);
  var ux=1/Math.sqrt(2), uy=1/Math.sqrt(2), uz=0;
  var wx=1/Math.sqrt(3), wy=1/Math.sqrt(3), wz=1/Math.sqrt(3);
  var dot=ux*wx+uy*wy+uz*wz;
  var vx=wx-dot*ux, vy=wy-dot*uy, vz=wz-dot*uz;
  var vl=Math.sqrt(vx*vx+vy*vy+vz*vz);
  vx/=vl; vy/=vl; vz/=vl;
  var alpha=info.angleDeg*Math.PI/180, arcR=0.46*info.a, arc=[];
  for(var t=0;t<=alpha+1e-6;t+=alpha/16){
    var ct=Math.cos(t), st=Math.sin(t);
    arc.push(proj3(arcR*(ct*ux+st*vx),arcR*(ct*uy+st*vy),arcR*(ct*uz+st*vz)));
  }
  ctx.strokeStyle=C.solidAngle; ctx.lineWidth=2.1; ctx.beginPath();
  arc.forEach(function(pt,i){ if(i===0) ctx.moveTo(pt.x,pt.y); else ctx.lineTo(pt.x,pt.y); });
  ctx.stroke();
  var am=arc[Math.floor(arc.length/2)];
  softLabel(ctx,'θ = '+N.fmt(info.angleDeg,2)+'°',am.x+14,am.y-9,C.solidAngle,'left');
  info.names.forEach(function(n){
    var dx=pts[n].x-center.x, dy=pts[n].y-center.y, len=Math.sqrt(dx*dx+dy*dy)||1;
    ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(pts[n].x,pts[n].y,3.6,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=C.axis; ctx.beginPath(); ctx.arc(pts[n].x,pts[n].y,2.4,0,Math.PI*2); ctx.fill();
    var lx=pts[n].x+dx/len*16, ly=pts[n].y+dy/len*16;
    softLabel(ctx,SOLID_LABELS[n],lx,ly,C.ink,dx>0.18?'left':dx<-0.18?'right':'center');
  });
  softLabel(ctx,'AC₁',(pts.A.x+pts.C1.x)/2+12,(pts.A.y+pts.C1.y)/2-8,C.feature,'left');
  softLabel(ctx,'AC',(pts.A.x+pts.C.x)/2-10,(pts.A.y+pts.C.y)/2+14,C.tangent,'right');
  softLabel(ctx,'2.5D 正交投影  θ = '+N.fmt(info.theta,0)+'°  φ = '+N.fmt(info.phi,0)+'°',40,20,C.muted,'left');
  ctx.restore();
  syncSolidUI();
}
function syncSolidUI(){
  var p=P.solid, info=solidInfo(p);
  if($('solidA')) $('solidA').value=p.a;
  if($('solidTheta')) $('solidTheta').value=info.theta;
  if($('solidPhi')) $('solidPhi').value=info.phi;
  if($('solidALbl')) $('solidALbl').textContent=N.fmt(p.a,1);
  if($('solidThetaLbl')) $('solidThetaLbl').textContent=N.fmt(info.theta,0)+'°';
  if($('solidPhiLbl')) $('solidPhiLbl').textContent=N.fmt(info.phi,0)+'°';
  if($('solidPill')) $('solidPill').textContent='AC₁ 与底面 ABCD 所成角';
  if($('solidEdgeMetric')) $('solidEdgeMetric').textContent=N.fmt(info.a,2);
  if($('solidDiagMetric')) $('solidDiagMetric').textContent=N.fmt(info.diag,2);
  if($('solidAngleMetric')) $('solidAngleMetric').textContent=N.fmt(info.angleDeg,2)+'°';
  if($('solidVolMetric')) $('solidVolMetric').textContent=N.fmt(info.vol,2);
  if($('solidDiagFormula')) $('solidDiagFormula').textContent='AC₁ = √(a² + a² + a²) = √3 a = '+N.fmt(info.diag,2);
  if($('solidAngleFormula')) $('solidAngleFormula').textContent='sin θ = CC₁ / AC₁ = a / (√3 a) = 1/√3 ⇒ θ ≈ '+N.fmt(info.angleDeg,2)+'°';
  if($('solidBodyFormula')) $('solidBodyFormula').textContent='AC = √2 a = '+N.fmt(info.ac,2)+'；V = a³ = '+N.fmt(info.vol,2)+'；S = 6a² = '+N.fmt(info.surf,2);
}
function solidCsvLines(){
  var p=P.solid, info=solidInfo(p), lines=['项目,数值'];
  lines.push('棱长 a,'+N.fmt(p.a,1)); lines.push('旋转角 θ,'+N.fmt(info.theta,0)+'°'); lines.push('俯仰角 φ,'+N.fmt(info.phi,0)+'°'); lines.push('底面对角线 AC,'+N.fmt(info.ac,2)); lines.push('体对角线 AC₁,'+N.fmt(info.diag,2)); lines.push('线面角 θ,'+N.fmt(info.angleDeg,2)+'°'); lines.push('体积 V,'+N.fmt(info.vol,2)); lines.push('表面积 S,'+N.fmt(info.surf,2));
  return lines;
}
function subDigits(v){
  var map='₀₁₂₃₄₅₆₇₈₉', out='';
  String(v).split('').forEach(function(ch){ out+=map.charAt(Number(ch)); });
  return out;
}
function statsPercentile(sorted,q){
  var n=sorted.length, pos=n*q/100, isInt=Math.abs(pos-Math.round(pos))<1e-9, k, a, b, value;
  if(isInt){ k=Math.round(pos); a=sorted[k-1]; b=sorted[k]; value=(a+b)/2; }
  else{ k=Math.ceil(pos); a=sorted[k-1]; b=null; value=a; }
  return {q:q,pos:pos,isInt:isInt,k:k,a:a,b:b,value:value};
}
function statsInfo(p){
  var binWidth=p.binWidth>=7.5?10:5, binCount=Math.round(50/binWidth), q=clamp(Math.round(p.q),25,95);
  var n=STATS_SCORES.length, sorted=STATS_SCORES.slice().sort(function(a,b){ return a-b; });
  var sum=sorted.reduce(function(s,v){ return s+v; },0), mean=sum/n;
  var sq=sorted.reduce(function(s,v){ return s+(v-mean)*(v-mean); },0), variance=sq/n, std=Math.sqrt(variance);
  var bins=[], i;
  for(i=0;i<binCount;i++) bins.push({lo:50+i*binWidth,hi:50+(i+1)*binWidth,count:0});
  sorted.forEach(function(x){ var idx=clamp(Math.floor((x-50)/binWidth),0,binCount-1); bins[idx].count++; });
  var maxCount=-1, modeBin=0, maxDensity=0, totalDensity=0, groupMean=0;
  bins.forEach(function(b,idx){
    b.freq=b.count/n; b.density=b.freq/binWidth; b.mid=(b.lo+b.hi)/2; b.suffix=idx===binCount-1?']':')';
    if(b.count>maxCount){ maxCount=b.count; modeBin=idx; }
    if(b.density>maxDensity) maxDensity=b.density;
    totalDensity+=b.freq; groupMean+=b.mid*b.freq;
  });
  var sel=clamp(Math.round(p.sel),0,binCount-1), cur=bins[sel];
  var med=statsPercentile(sorted,50), pct=statsPercentile(sorted,q), pctText;
  if(pct.isInt) pctText='n × '+q+'% = '+N.fmt(pct.pos,0)+' 为整数 ⇒ P'+subDigits(q)+' = (x₍'+subDigits(pct.k)+'₎ + x₍'+subDigits(pct.k+1)+'₎)/2 = ('+N.fmt(pct.a,0)+' + '+N.fmt(pct.b,0)+')/2 = '+N.fmt(pct.value,2);
  else pctText='n × '+q+'% = '+N.fmt(pct.pos,1)+' 非整数 ⇒ 取第 '+pct.k+' 项，P'+subDigits(q)+' = x₍'+subDigits(pct.k)+'₎ = '+N.fmt(pct.a,0);
  return {n:n,sorted:sorted,binWidth:binWidth,binCount:binCount,q:q,sel:sel,cur:cur,bins:bins,maxDensity:maxDensity,totalDensity:totalDensity,sum:sum,mean:mean,variance:variance,std:std,median:med.value,pct:pct.value,pctInfo:pct,pctText:pctText,modeBin:modeBin,modeMid:(bins[modeBin].lo+bins[modeBin].hi)/2,groupMean:groupMean};
}
function drawStats(){
  var cv=$('mathStatsCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=statsInfo(P.stats), top=Math.max(info.maxDensity*1.22,0.05);
  var map=mapRect(w,h,50,100,0,top,42);
  state.statsGeom={map:map,pad:42,binWidth:info.binWidth,binCount:info.binCount};
  drawAxes(ctx,w,h,map,{step:info.binWidth,yStep:niceStep(top),xLabel:'成绩 / 分',yLabel:'频率 / 组距',xLabelEnd:true});
  clipPlot(ctx,w,h,42,function(){
    ctx.save();
    var base=map.y(0), barW=map.sx*info.binWidth*0.84, i, b, cx, x0, y;
    for(i=0;i<info.bins.length;i++){
      b=info.bins[i]; cx=map.x(b.mid); y=map.y(b.density);
      ctx.fillStyle=i===info.sel?C.histHi:C.hist;
      ctx.globalAlpha=i===info.sel?1:0.78;
      ctx.fillRect(cx-barW/2,y,barW,Math.max(1,base-y));
    }
    ctx.globalAlpha=1;
    function vline(x,color,dash){
      ctx.save(); ctx.setLineDash(dash); ctx.strokeStyle=color; ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.moveTo(map.x(x),42); ctx.lineTo(map.x(x),h-42); ctx.stroke(); ctx.restore();
    }
    vline(info.mean,C.statMean,[6,4]);
    vline(info.median,C.statMedian,[2,3]);
    vline(info.pct,C.statPct,[7,4]);
    var selX=map.x(info.cur.mid), selY=clamp(map.y(info.cur.density)-15,74,h-52);
    var txt='['+N.fmt(info.cur.lo,0)+', '+N.fmt(info.cur.hi,0)+info.cur.suffix+'  频数 '+info.cur.count+' · 频率 '+N.fmt(info.cur.freq,3);
    if(selX>w*0.68) softLabel(ctx,txt,w-48,selY,C.histHi,'right');
    else if(selX<w*0.32) softLabel(ctx,txt,48,selY,C.histHi,'left');
    else softLabel(ctx,txt,selX,selY,C.histHi,'center');
    ctx.restore();
  });
  softLabel(ctx,'x̄ = '+N.fmt(info.mean,2),clamp(map.x(info.mean),52,w-52),18,C.statMean,'center');
  softLabel(ctx,'中位数 = '+N.fmt(info.median,2),clamp(map.x(info.median),52,w-52),36,C.statMedian,'center');
  softLabel(ctx,'P'+subDigits(info.q)+' = '+N.fmt(info.pct,2),clamp(map.x(info.pct),52,w-52),54,C.statPct,'center');
  syncStatsUI();
}
function syncStatsUI(){
  var p=P.stats, info=statsInfo(p);
  $$('.math-stats-bin').forEach(function(btn){
    var on=Number(btn.dataset.width)===info.binWidth;
    btn.classList.toggle('on',on);
    btn.setAttribute('aria-pressed',on?'true':'false');
  });
  if($('statsQ')) $('statsQ').value=info.q;
  if($('statsQLbl')) $('statsQLbl').textContent='q = '+info.q;
  if($('statsPill')) $('statsPill').textContent='n = '+info.n+' · 组距 '+info.binWidth;
  if($('statsMeanMetric')) $('statsMeanMetric').textContent=N.fmt(info.mean,2);
  if($('statsMedianMetric')) $('statsMedianMetric').textContent=N.fmt(info.median,2);
  if($('statsStdMetric')) $('statsStdMetric').textContent=N.fmt(info.std,3);
  if($('statsPctMetricLabel')) $('statsPctMetricLabel').textContent='P'+subDigits(info.q)+' 百分位数';
  if($('statsPctMetric')) $('statsPctMetric').textContent=N.fmt(info.pct,2);
  if($('statsMeanFormula')) $('statsMeanFormula').textContent='x̄ = (Σxᵢ)/n = '+N.fmt(info.sum,0)+'/'+info.n+' = '+N.fmt(info.mean,2);
  if($('statsStdFormula')) $('statsStdFormula').textContent='s² = (1/n)Σ(xᵢ − x̄)² = '+N.fmt(info.variance,2)+'，s = '+N.fmt(info.std,3);
  if($('statsPctFormula')) $('statsPctFormula').textContent=info.pctText;
  if($('statsBinLine')) $('statsBinLine').textContent='当前组 ['+N.fmt(info.cur.lo,0)+', '+N.fmt(info.cur.hi,0)+info.cur.suffix+'：频数 '+info.cur.count+'，频率 '+N.fmt(info.cur.freq,3)+'，频率/组距 = '+N.fmt(info.cur.density,4)+'；直方图估计众数 '+N.fmt(info.modeMid,2)+'，估计均值 '+N.fmt(info.groupMean,2)+'。';
  if($('statsNoteLine')) $('statsNoteLine').textContent='小矩形面积 = 频率 = 频数/n，所有小矩形面积之和 = '+N.fmt(info.totalDensity,3)+' = 1。';
}
function statsCsvLines(){
  var info=statsInfo(P.stats), lines=['项目,数值'];
  lines.push('样本容量 n,'+info.n); lines.push('组距,'+info.binWidth); lines.push('样本均值 x̄,'+N.fmt(info.mean,2)); lines.push('中位数,'+N.fmt(info.median,2)); lines.push('方差 s²,'+N.fmt(info.variance,2)); lines.push('标准差 s,'+N.fmt(info.std,3));
  lines.push('百分位数 P'+info.q+','+N.fmt(info.pct,2)); lines.push('百分位数计算,'+info.pctText);
  lines.push(kvLine('当前组', '['+info.cur.lo+', '+info.cur.hi+info.cur.suffix)); lines.push('当前组频数,'+info.cur.count); lines.push('当前组频率,'+N.fmt(info.cur.freq,3)); lines.push('当前组频率/组距,'+N.fmt(info.cur.density,4));
  lines.push('直方图估计众数,'+N.fmt(info.modeMid,2)); lines.push('直方图估计均值,'+N.fmt(info.groupMean,2));
  lines.push(kvLine('频率分布', info.bins.map(function(b){ return '['+b.lo+', '+b.hi+b.suffix+': '+N.fmt(b.freq,3); }).join('；')));
  return lines;
}
function hyperInfo(p){
  var a=clamp(p.a,2,6), b=clamp(p.b,1,6), t=clamp(p.t,-1.2,1.2);
  var c=Math.sqrt(a*a+b*b), e=c/a, px=a*Math.cosh(t), py=b*Math.sinh(t);
  var f1x=-c, f2x=c, r1=Math.sqrt((px-f1x)*(px-f1x)+py*py), r2=Math.sqrt((px-f2x)*(px-f2x)+py*py);
  var R=Math.max(c*1.35,a*2.2,b*2,6.5);
  return {a:a,b:b,c:c,e:e,t:t,px:px,py:py,f1x:f1x,f2x:f2x,r1:r1,r2:r2,diff:r1-r2,slope:b/a,R:R};
}
function drawHyper(){
  var cv=$('mathHyperCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=hyperInfo(P.hyper), R=info.R, step=niceStep(2*R), tickStep=w<520&&step<5?step*2:step;
  var map=mapEqual(w,h,-R,R,-R,R,36);
  state.hyperGeom={map:map,w:w,h:h};
  drawAxes(ctx,w,h,map,{step:step,yStep:step,xTickStep:tickStep,yTickStep:tickStep,xLabel:'x',yLabel:'y'});
  clipPlot(ctx,w,h,36,function(){
    ctx.save();
    ctx.strokeStyle=C.solidBack; ctx.lineWidth=1.4; ctx.setLineDash([4,4]); ctx.globalAlpha=0.75;
    ctx.strokeRect(map.x(-info.a),map.y(info.b),map.x(info.a)-map.x(-info.a),map.y(-info.b)-map.y(info.b));
    ctx.strokeStyle=C.asymptote; ctx.lineWidth=1.9; ctx.setLineDash([7,5]); ctx.globalAlpha=0.95;
    var xL=map.xr[0], xR=map.xr[1];
    [info.slope,-info.slope].forEach(function(m){
      ctx.beginPath(); ctx.moveTo(map.x(xL),map.y(m*xL)); ctx.lineTo(map.x(xR),map.y(m*xR)); ctx.stroke();
    });
    ctx.setLineDash([]); ctx.globalAlpha=1;
    function branch(sign,color){
      ctx.beginPath(); ctx.strokeStyle=color; ctx.lineWidth=2.4; ctx.lineJoin='round';
      for(var q=-1.2;q<=1.2001;q+=0.04){
        var px=map.x(sign*info.a*Math.cosh(q)), py=map.y(info.b*Math.sinh(q));
        if(q===-1.2) ctx.moveTo(px,py); else ctx.lineTo(px,py);
      }
      ctx.stroke();
    }
    branch(1,C.hyperbola);
    branch(-1,C.hyperbolaRef);
    var ppx=map.x(info.px), ppy=map.y(info.py), f1px=map.x(info.f1x), f2px=map.x(info.f2x), oy=map.y(0);
    ctx.lineWidth=1.8; ctx.strokeStyle=C.tangent;
    ctx.beginPath(); ctx.moveTo(ppx,ppy); ctx.lineTo(f1px,oy); ctx.stroke();
    ctx.strokeStyle=C.projection;
    ctx.beginPath(); ctx.moveTo(ppx,ppy); ctx.lineTo(f2px,oy); ctx.stroke();
    function dot(x,y,r,color){
      ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(x,y,r+2.2,0,Math.PI*2); ctx.fill();
      ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    }
    dot(f1px,oy,4.2,C.foci); dot(f2px,oy,4.2,C.foci);
    dot(map.x(-info.a),oy,3.2,C.hyperbolaRef); dot(map.x(info.a),oy,3.2,C.hyperbola);
    dot(ppx,ppy,5.2,C.feature);
    softLabel(ctx,'F₁',f1px,oy+18,C.foci,'center');
    softLabel(ctx,'F₂',f2px,oy+18,C.foci,'center');
    softLabel(ctx,'A₁',map.x(-info.a),oy-16,C.hyperbolaRef,'center');
    softLabel(ctx,'A₂',map.x(info.a),oy-16,C.hyperbola,'center');
    softLabel(ctx,'P',ppx+14,ppy-10,C.feature,'left');
    softLabel(ctx,'|PF₁| = '+N.fmt(info.r1,2),(ppx+f1px)/2,(ppy+oy)/2-10,C.tangent,'center');
    softLabel(ctx,'|PF₂| = '+N.fmt(info.r2,2),(ppx+f2px)/2+8,(ppy+oy)/2+12,C.projection,'left');
    softLabel(ctx,'|PF₁| − |PF₂| = 2a = '+N.fmt(info.diff,2),44,20,C.feature,'left');
    softLabel(ctx,'2a = '+N.fmt(2*info.a,2)+' < 2c = '+N.fmt(2*info.c,2),w-44,20,C.muted,'right');
    ctx.restore();
  });
  syncHyperUI();
}
function syncHyperUI(){
  var p=P.hyper, info=hyperInfo(p);
  if($('hyperA')) $('hyperA').value=info.a;
  if($('hyperB')) $('hyperB').value=info.b;
  if($('hyperT')) $('hyperT').value=info.t;
  if($('hyperALbl')) $('hyperALbl').textContent=N.fmt(info.a,1);
  if($('hyperBLbl')) $('hyperBLbl').textContent=N.fmt(info.b,1);
  if($('hyperTLbl')) $('hyperTLbl').textContent=N.fmt(info.t,2);
  if($('hyperPill')) $('hyperPill').textContent='标准方程 x²/a² − y²/b² = 1';
  if($('hyperAMetric')) $('hyperAMetric').textContent=N.fmt(info.a,2);
  if($('hyperCMetric')) $('hyperCMetric').textContent=N.fmt(info.c,2);
  if($('hyperEMetric')) $('hyperEMetric').textContent=N.fmt(info.e,3);
  if($('hyperDiffMetric')) $('hyperDiffMetric').textContent=N.fmt(info.diff,2);
  if($('hyperEq')) $('hyperEq').textContent='x²/'+N.fmt(info.a*info.a,2)+' − y²/'+N.fmt(info.b*info.b,2)+' = 1';
  if($('hyperCF')) $('hyperCF').textContent='c = √(a² + b²) = √('+N.fmt(info.a*info.a,2)+' + '+N.fmt(info.b*info.b,2)+') = '+N.fmt(info.c,2);
  if($('hyperEF')) $('hyperEF').textContent='e = c/a = '+N.fmt(info.c,2)+'/'+N.fmt(info.a,2)+' = '+N.fmt(info.e,3)+' > 1';
  if($('hyperAsym')) $('hyperAsym').textContent='渐近线：y = ±(b/a)x = ±'+N.fmt(info.slope,3)+'x';
  if($('hyperDef')) $('hyperDef').textContent='||PF₁| − |PF₂|| = 2a = '+N.fmt(2*info.a,2)+'；当前 |PF₁| = '+N.fmt(info.r1,2)+'，|PF₂| = '+N.fmt(info.r2,2)+'，差 = '+N.fmt(info.diff,2);
}
function hyperCsvLines(){
  var p=P.hyper, info=hyperInfo(p), lines=['项目,数值'];
  lines.push('实半轴 a,'+N.fmt(info.a,2)); lines.push('虚半轴 b,'+N.fmt(info.b,2)); lines.push('半焦距 c,'+N.fmt(info.c,2)); lines.push('离心率 e,'+N.fmt(info.e,3)); lines.push('渐近线斜率 ±b/a,'+N.fmt(info.slope,3));
  lines.push('点 P 参数 t,'+N.fmt(info.t,2)); lines.push('点 P,('+N.fmt(info.px,2)+'，'+N.fmt(info.py,2)+')'); lines.push('|PF₁|,'+N.fmt(info.r1,2)); lines.push('|PF₂|,'+N.fmt(info.r2,2)); lines.push('|PF₁| − |PF₂|,'+N.fmt(info.diff,2)); lines.push('2a,'+N.fmt(2*info.a,2));
  return lines;
}
function parabolaInfo(p){
  var pp=clamp(p.p,1,6), t=clamp(p.t,-1.8,1.8);
  var px=pp*t*t/2, py=pp*t, fx=pp/2, hx=-pp/2;
  var R=Math.max(4.4,pp/2+3.2,Math.abs(py)*1.25+0.6,px*1.3+0.8,pp*1.5);
  var r=pp*(t*t+1)/2;
  return {p:pp,t:t,px:px,py:py,fx:fx,hx:hx,r:r,lr:2*pp,R:R};
}
function drawParabola(){
  var cv=$('mathParabolaCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=parabolaInfo(P.parabola), pad=36, R=info.R, narrow=w<520;
  var map=mapEqual(w,h,-R,R,-R,R,pad);
  state.parabolaGeom={map:map,w:w,h:h,R:R};
  var step=niceStep(2*R), tstep=narrow&&step>2?step*2:step;
  drawAxes(ctx,w,h,map,{step:step,xTickStep:tstep,yTickStep:tstep,xLabel:'x',yLabel:'y',origin:'O'});
  var hx=info.hx, fx=info.fx, px=info.px, py=info.py;
  clipPlot(ctx,w,h,pad,function(){
    var dx=map.x(hx);
    ctx.setLineDash([7,5]); ctx.strokeStyle=C.directrix; ctx.lineWidth=1.9;
    ctx.beginPath(); ctx.moveTo(dx,map.y(R)); ctx.lineTo(dx,map.y(-R)); ctx.stroke(); ctx.setLineDash([]);
    softLabel(ctx,'准线 x = '+N.fmt(hx,2),narrow?dx-8:dx+8,narrow?h-pad-18:pad+18,C.directrix,narrow?'right':'left');
    var ppx=map.x(px), ppy=map.y(py), fpx=map.x(fx), fpy=map.y(0), hxpx=map.x(hx), hpy=map.y(py);
    ctx.strokeStyle=C.locus; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(fpx,fpy); ctx.lineTo(ppx,ppy); ctx.stroke();
    ctx.strokeStyle=C.projection; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(ppx,ppy); ctx.lineTo(hxpx,hpy); ctx.stroke();
    var tmax=Math.sqrt(2*R/info.p), first=true, i;
    ctx.strokeStyle=C.parabola; ctx.lineWidth=2.4; ctx.beginPath();
    for(i=0;i<=220;i++){
      var tt=-tmax+2*tmax*i/220, qx=info.p*tt*tt/2;
      if(qx>R+0.04) continue;
      var qy=info.p*tt, X=map.x(qx), Y=map.y(qy);
      if(first){ ctx.moveTo(X,Y); first=false; } else ctx.lineTo(X,Y);
    }
    ctx.stroke();
    function dot(x,y,r,color){
      ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(x,y,r+2.2,0,Math.PI*2); ctx.fill();
      ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    }
    dot(fpx,fpy,4.2,C.foci); dot(hxpx,hpy,3.6,C.projection); dot(ppx,ppy,5.2,C.feature);
    softLabel(ctx,'F',fpx,fpy+17,C.foci,'center');
    if(ppx>w-98) softLabel(ctx,'P',ppx-14,ppy-10,C.feature,'right');
    else softLabel(ctx,'P',ppx+14,ppy-10,C.feature,'left');
    var pfmx=(fpx+ppx)/2, pfmy=(fpy+ppy)/2+10;
    if(pfmx+100>w-pad) softLabel(ctx,'|PF| = '+N.fmt(info.r,2),pfmx-10,pfmy,C.locus,'right');
    else softLabel(ctx,'|PF| = '+N.fmt(info.r,2),pfmx+10,pfmy,C.locus,'left');
    if(narrow){
      softLabel(ctx,'H',hxpx-10,Math.max(hpy-13,pad+14),C.projection,'right');
      softLabel(ctx,'|PH| = '+N.fmt(info.r,2),(hxpx+ppx)/2,Math.min(hpy+15,h-pad-14),C.projection,'center');
    }else{
      softLabel(ctx,'H',hxpx-10,hpy+14,C.projection,'right');
      var phmy=hpy-14<pad+12?hpy+15:hpy-14;
      softLabel(ctx,'|PH| = '+N.fmt(info.r,2),(hxpx+ppx)/2,phmy,C.projection,'center');
    }
  });
  softLabel(ctx,narrow?'y² = '+N.fmt(2*info.p,2)+'x':'y² = 2px = '+N.fmt(2*info.p,2)+'x',pad+2,18,C.parabola,'left');
  softLabel(ctx,narrow?'PF = PH = '+N.fmt(info.r,2):'|PF| = |PH| = '+N.fmt(info.r,2),w-pad-2,18,C.feature,'right');
  syncParabolaUI();
}
function syncParabolaUI(){
  var p=P.parabola, info=parabolaInfo(p);
  if($('parabolaP')) $('parabolaP').value=info.p;
  if($('parabolaT')) $('parabolaT').value=info.t;
  if($('parabolaPLbl')) $('parabolaPLbl').textContent='p = '+N.fmt(info.p,1);
  if($('parabolaTLbl')) $('parabolaTLbl').textContent='t = '+N.fmt(info.t,2);
  if($('parabolaPill')) $('parabolaPill').textContent='标准方程 y² = 2px（p > 0）';
  if($('parabolaParamMetric')) $('parabolaParamMetric').textContent=N.fmt(info.p,2);
  if($('parabolaFocusMetric')) $('parabolaFocusMetric').textContent=N.coord(info.fx,0,2);
  if($('parabolaPointMetric')) $('parabolaPointMetric').textContent=N.coord(info.px,info.py,2);
  if($('parabolaDistMetric')) $('parabolaDistMetric').textContent=N.fmt(info.r,2);
  if($('parabolaEq')) $('parabolaEq').textContent='y² = 2px = '+N.fmt(2*info.p,2)+'x';
  if($('parabolaFocusEq')) $('parabolaFocusEq').textContent='F('+N.fmt(info.fx,2)+', 0)，准线 x = '+N.fmt(info.hx,2);
  if($('parabolaDefEq')) $('parabolaDefEq').textContent='|PF| = x₀ + p/2 = '+N.fmt(info.px,2)+' + '+N.fmt(info.fx,2)+' = '+N.fmt(info.r,2)+' = |PH|';
  if($('parabolaLatusEq')) $('parabolaLatusEq').textContent='通径长 2p = '+N.fmt(info.lr,2)+'（过焦点且垂直于对称轴的弦，焦点弦最短）';
}
function parabolaCsvLines(){
  var info=parabolaInfo(P.parabola), lines=['项目,数值'];
  lines.push('方程,y² = '+N.fmt(2*info.p,2)+'x'); lines.push('参数 p,'+N.fmt(info.p,2)); lines.push('参数 t,'+N.fmt(info.t,2));
  lines.push(kvLine('焦点', N.coord(info.fx,0,2))); lines.push('准线,x = '+N.fmt(info.hx,2)); lines.push(kvLine('点 P', N.coord(info.px,info.py,2)));
  lines.push('|PF|,'+N.fmt(info.r,2)); lines.push('|PH|,'+N.fmt(info.r,2)); lines.push('通径 2p,'+N.fmt(info.lr,2));
  return lines;
}
function normalPdf(x,mu,sigma){
  var z=(x-mu)/sigma;
  return Math.exp(-z*z/2)/(sigma*Math.sqrt(2*Math.PI));
}
function normalCdf(z){
  var x=Math.abs(z)/Math.SQRT2, t=1/(1+0.3275911*x);
  var poly=(((((1.061405429*t-1.453152027)*t+1.421413741)*t-0.284496736)*t+0.254829592)*t);
  var y=1-poly*Math.exp(-x*x);
  return 0.5*(1+(z<0?-y:y));
}
function normalInfo(p){
  var mu=clamp(p.mu,-3,3), sigma=clamp(p.sigma,0.5,2), k=clamp(p.k,0.5,3);
  var peak=1/(sigma*Math.sqrt(2*Math.PI)), lo=mu-k*sigma, hi=mu+k*sigma;
  var prob=normalCdf(k)-normalCdf(-k);
  return {mu:mu,sigma:sigma,k:k,peak:peak,lo:lo,hi:hi,prob:prob,p1:2*normalCdf(1)-1,p2:2*normalCdf(2)-1,p3:2*normalCdf(3)-1};
}
function drawNormal(){
  var cv=$('mathNormalCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=normalInfo(P.normal), padL=40, padR=22, padT=28, padB=44;
  var xmin=info.mu-4*info.sigma, xmax=info.mu+4*info.sigma, yMax=info.peak*1.24, base=h-padB;
  clearPaper(ctx,w,h);
  function X(x){ return padL+(x-xmin)/(xmax-xmin)*(w-padL-padR); }
  function Y(y){ return base-(y/yMax)*(base-padT); }
  state.normalGeom={xmin:xmin,xmax:xmax,padL:padL,padR:padR,w:w,h:h};
  var n;
  ctx.save();
  ctx.strokeStyle=C.grid; ctx.lineWidth=1;
  for(n=-4;n<=4;n++){ var gx=Math.round(X(info.mu+n*info.sigma))+0.5; ctx.beginPath(); ctx.moveTo(gx,padT); ctx.lineTo(gx,base); ctx.stroke(); }
  for(n=1;n<=3;n++){ var gy=Math.round(Y(yMax*n/4))+0.5; ctx.beginPath(); ctx.moveTo(padL,gy); ctx.lineTo(w-padR,gy); ctx.stroke(); }
  ctx.restore();
  arrow(ctx,padL,base,w-padR,base,C.axis,1.4);
  arrow(ctx,padL,base,padL,padT-4,C.axis,1.4);
  ctx.save();
  ctx.font='10.5px Consolas,"Microsoft YaHei",monospace';
  for(n=-3;n<=3;n++){
    var tx=X(info.mu+n*info.sigma);
    ctx.strokeStyle=C.axis; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(tx,base-3); ctx.lineTo(tx,base+3); ctx.stroke();
    var tag=n===0?'μ':(w<520?(n>0?'':'−')+Math.abs(n)+'σ':'μ'+(n>0?'+':'−')+Math.abs(n)+'σ');
    ctx.textAlign='center'; ctx.textBaseline='top'; ctx.fillStyle=n===0?C.ink:C.muted;
    ctx.fillText(tag,tx,base+7);
  }
  ctx.textAlign='right'; ctx.textBaseline='middle'; ctx.fillStyle=C.muted;
  for(n=1;n<=3;n++) ctx.fillText(N.fmt(yMax*n/4,2),padL-6,Y(yMax*n/4));
  ctx.restore();
  var lo=info.lo, hi=info.hi, loX=X(lo), hiX=X(hi);
  ctx.save();
  ctx.beginPath(); ctx.moveTo(loX,base);
  for(n=0;n<=160;n++){ var fx=lo+(hi-lo)*n/160; ctx.lineTo(X(fx),Y(normalPdf(fx,info.mu,info.sigma))); }
  ctx.lineTo(hiX,base); ctx.closePath();
  ctx.fillStyle=C.normalFill; ctx.globalAlpha=0.32; ctx.fill(); ctx.globalAlpha=1;
  ctx.beginPath();
  for(n=0;n<=240;n++){ var cx=xmin+(xmax-xmin)*n/240, px=X(cx), py=Y(normalPdf(cx,info.mu,info.sigma)); if(n===0) ctx.moveTo(px,py); else ctx.lineTo(px,py); }
  ctx.strokeStyle=C.normalCurve; ctx.lineWidth=2.4; ctx.lineJoin='round'; ctx.stroke();
  ctx.strokeStyle=C.normalBound; ctx.lineWidth=2;
  [lo,hi].forEach(function(v){ var bx=X(v); ctx.beginPath(); ctx.moveTo(bx,base); ctx.lineTo(bx,Y(normalPdf(v,info.mu,info.sigma))); ctx.stroke(); });
  var mx=X(info.mu);
  ctx.setLineDash([6,4]); ctx.strokeStyle=C.normalMean; ctx.lineWidth=1.7;
  ctx.beginPath(); ctx.moveTo(mx,base); ctx.lineTo(mx,Y(info.peak)); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle=C.normalMean; ctx.beginPath(); ctx.arc(mx,Y(info.peak),4.2,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=C.normalBound;
  [lo,hi].forEach(function(v){ ctx.beginPath(); ctx.arc(X(v),Y(normalPdf(v,info.mu,info.sigma)),3.6,0,Math.PI*2); ctx.fill(); });
  ctx.restore();
  var narrow=w<520;
  softLabel(ctx,narrow?'X ~ N('+N.fmt(info.mu,2)+', '+N.fmt(info.sigma,2)+'²)':'μ = '+N.fmt(info.mu,2)+'，σ = '+N.fmt(info.sigma,2)+'，峰值 = '+N.fmt(info.peak,3),padL+2,16,C.ink,'left');
  softLabel(ctx,'P = '+N.fmt(info.prob*100,2)+'%',w-padR-2,16,C.normalBound,'right');
  softLabel(ctx,'f(x)',padL+6,padT+18,C.muted,'left');
  softLabel(ctx,'阴影面积 = '+N.fmt(info.prob,4),clamp(mx,88,w-88),36,C.normalBound,'center');
  syncNormalUI();
}
function syncNormalUI(){
  var p=P.normal, info=normalInfo(p);
  if($('normalMu')) $('normalMu').value=info.mu;
  if($('normalSigma')) $('normalSigma').value=info.sigma;
  if($('normalK')) $('normalK').value=info.k;
  if($('normalMuLbl')) $('normalMuLbl').textContent='μ = '+N.fmt(info.mu,2);
  if($('normalSigmaLbl')) $('normalSigmaLbl').textContent='σ = '+N.fmt(info.sigma,2);
  if($('normalKLbl')) $('normalKLbl').textContent='k = '+N.fmt(info.k,2)+'σ';
  if($('normalPill')) $('normalPill').textContent='X ~ N(μ, σ²)';
  if($('normalMuMetric')) $('normalMuMetric').textContent=N.fmt(info.mu,2);
  if($('normalSigmaMetric')) $('normalSigmaMetric').textContent=N.fmt(info.sigma,2);
  if($('normalIntervalMetric')) $('normalIntervalMetric').textContent='['+N.fmt(info.lo,2)+', '+N.fmt(info.hi,2)+']';
  if($('normalProbMetric')) $('normalProbMetric').textContent=N.fmt(info.prob*100,2)+'%';
  if($('normalEq')) $('normalEq').textContent='X ~ N('+N.fmt(info.mu,2)+', '+N.fmt(info.sigma,2)+'²)';
  if($('normalDensity')) $('normalDensity').textContent='f(x) = 1/(σ√(2π)) · e^{−(x−μ)²/(2σ²)}，峰值 1/(σ√(2π)) = '+N.fmt(info.peak,3);
  if($('normalProb')) $('normalProb').textContent='P(|X − μ| < '+N.fmt(info.k,2)+'σ) = 2Φ('+N.fmt(info.k,2)+') − 1 = '+N.fmt(info.prob,4)+' = '+N.fmt(info.prob*100,2)+'%';
  if($('normalRule')) $('normalRule').textContent='3σ 原则：P(μ−σ<X<μ+σ) ≈ '+N.fmt(info.p1,4)+'；P(μ−2σ<X<μ+2σ) ≈ '+N.fmt(info.p2,4)+'；P(μ−3σ<X<μ+3σ) ≈ '+N.fmt(info.p3,4);
}
function normalCsvLines(){
  var info=normalInfo(P.normal), lines=['项目,数值'];
  lines.push('均值 μ,'+N.fmt(info.mu,2)); lines.push('标准差 σ,'+N.fmt(info.sigma,2)); lines.push('方差 σ²,'+N.fmt(info.sigma*info.sigma,2)); lines.push('倍数 k,'+N.fmt(info.k,2));
  lines.push(kvLine('区间', '['+N.fmt(info.lo,2)+', '+N.fmt(info.hi,2)+']')); lines.push('区间概率,'+N.fmt(info.prob,4)); lines.push('百分比,'+N.fmt(info.prob*100,2)+'%'); lines.push('峰值 1/(σ√(2π)),'+N.fmt(info.peak,3));
  lines.push('3σ 原则,'+N.fmt(info.p1*100,2)+'% / '+N.fmt(info.p2*100,2)+'% / '+N.fmt(info.p3*100,2)+'%');
  return lines;
}
function regInfo(p){
  var slope=clamp(p.slope,-2,2), intercept=clamp(p.intercept,-3,3), noise=clamp(p.noise,0,2), pull=clamp(p.pull,-6,6);
  var pts=REG_X.map(function(x,i){ return {x:x,y:intercept+slope*x+noise*REG_PATTERN[i]+(i===REG_X.length-1?pull:0)}; });
  var n=pts.length, sx=0, sy=0;
  pts.forEach(function(q){ sx+=q.x; sy+=q.y; });
  var xbar=sx/n, ybar=sy/n, sxx=0, sxy=0, syy=0;
  pts.forEach(function(q){ var dx=q.x-xbar, dy=q.y-ybar; sxx+=dx*dx; sxy+=dx*dy; syy+=dy*dy; });
  var b=sxx>1e-12?sxy/sxx:0, a=ybar-b*xbar;
  var r=sxy/Math.sqrt(sxx*syy);
  if(!isFinite(r)) r=0;
  var r2=r*r, q=0, preds=[];
  pts.forEach(function(pt){ var yh=a+b*pt.x, e=pt.y-yh; preds.push(yh); q+=e*e; });
  return {pts:pts,n:n,xbar:xbar,ybar:ybar,sxx:sxx,sxy:sxy,syy:syy,b:b,a:a,r:r,r2:r2,q:q,preds:preds,slope:slope,intercept:intercept,noise:noise,pull:pull};
}
function drawRegression(){
  var cv=$('mathRegressionCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=regInfo(P.regression), narrow=w<520, pad=34;
  var ylo=Infinity, yhi=-Infinity;
  info.pts.forEach(function(pt){ if(pt.y<ylo) ylo=pt.y; if(pt.y>yhi) yhi=pt.y; });
  var yl1=info.a+info.b*(-6), yl2=info.a+info.b*7;
  ylo=Math.min(ylo,yl1,yl2)-1; yhi=Math.max(yhi,yl1,yl2)+1;
  var ystep=niceStep(yhi-ylo);
  var ymin=Math.floor(ylo/ystep)*ystep, ymax=Math.ceil(yhi/ystep)*ystep;
  if(ymax-ymin<ystep*4){ ymax=ymin+ystep*4; }
  var map=mapRect(w,h,-6,7,ymin,ymax,pad);
  state.regGeom={map:map,w:w,h:h,pad:pad,yr:map.yr};
  drawAxes(ctx,w,h,map,{step:1,yStep:ystep,xTickStep:narrow?2:1,yTickStep:ystep,xLabel:'x',yLabel:'y',origin:'O'});
  clipPlot(ctx,w,h,pad,function(){
    ctx.save();
    ctx.strokeStyle=C.residual; ctx.lineWidth=2.8; ctx.lineCap='butt';
    info.pts.forEach(function(pt,i){
      ctx.beginPath(); ctx.moveTo(map.x(pt.x),map.y(pt.y)); ctx.lineTo(map.x(pt.x),map.y(info.preds[i])); ctx.stroke();
    });
    ctx.strokeStyle=C.regLine; ctx.lineWidth=2.6; ctx.lineJoin='round';
    ctx.beginPath(); ctx.moveTo(map.x(-6),map.y(yl1)); ctx.lineTo(map.x(7),map.y(yl2)); ctx.stroke();
    var mx=map.x(info.xbar), my=map.y(info.ybar);
    ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(mx,my,7.8,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=C.meanPoint; ctx.beginPath(); ctx.arc(mx,my,4.8,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=C.meanPoint; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(mx-9,my); ctx.lineTo(mx+9,my); ctx.moveTo(mx,my-9); ctx.lineTo(mx,my+9); ctx.stroke();
    info.pts.forEach(function(pt,i){
      var X=map.x(pt.x), Y=map.y(pt.y), last=i===info.n-1;
      ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(X,Y,last?7.4:6.2,0,Math.PI*2); ctx.fill();
      ctx.fillStyle=last?C.regLine:C.scatter; ctx.beginPath(); ctx.arc(X,Y,last?5.2:4.2,0,Math.PI*2); ctx.fill();
      if(last){ ctx.strokeStyle=C.regLine; ctx.lineWidth=1.6; ctx.beginPath(); ctx.arc(X,Y,9.4,0,Math.PI*2); ctx.stroke(); }
    });
    var lastPt=info.pts[info.n-1], lx=map.x(lastPt.x), ly=map.y(lastPt.y);
    if(lx>w-pad-64) softLabel(ctx,'P₁₀',lx-16,ly-13,C.regLine,'right');
    else softLabel(ctx,'P₁₀',lx+14,ly-13,C.regLine,'left');
    if(!narrow) softLabel(ctx,'(x̄, ȳ)',mx+10,my+16,C.meanPoint,'left');
    ctx.restore();
  });
  var eqText='ŷ = '+N.fmt(info.b,3)+'x'+(info.a>=0?' + ':' − ')+N.fmt(Math.abs(info.a),3);
  softLabel(ctx,eqText,pad+8,14,C.regLine,'left');
  softLabel(ctx,narrow?'R² = '+N.fmt(info.r2,3):'r = '+N.fmt(info.r,4)+'，R² = '+N.fmt(info.r2,4),w-pad-8,14,C.ink,'right');
  syncRegressionUI();
}
function syncRegressionUI(){
  var p=P.regression, info=regInfo(p);
  if($('regSlope')) $('regSlope').value=info.slope;
  if($('regIntercept')) $('regIntercept').value=info.intercept;
  if($('regNoise')) $('regNoise').value=info.noise;
  if($('regPull')) $('regPull').value=info.pull;
  if($('regSlopeLbl')) $('regSlopeLbl').textContent='原始斜率 '+N.fmt(info.slope,1);
  if($('regInterceptLbl')) $('regInterceptLbl').textContent='截距 '+N.fmt(info.intercept,1);
  if($('regNoiseLbl')) $('regNoiseLbl').textContent='波动 '+N.fmt(info.noise,1);
  if($('regPullLbl')) $('regPullLbl').textContent='P₁₀ 偏移 '+N.fmt(info.pull,1);
  if($('regPill')) $('regPill').textContent='最小二乘回归 ŷ = bx + a';
  if($('regEqMetric')) $('regEqMetric').textContent=N.fmt(info.b,3)+'x'+(info.a>=0?' + ':' − ')+N.fmt(Math.abs(info.a),3);
  if($('regRMetric')) $('regRMetric').textContent=N.fmt(info.r,4);
  if($('regR2Metric')) $('regR2Metric').textContent=N.fmt(info.r2,4);
  if($('regQMetric')) $('regQMetric').textContent=N.fmt(info.q,3);
  var eq='ŷ = '+N.fmt(info.b,3)+'x'+(info.a>=0?' + ':' − ')+N.fmt(Math.abs(info.a),3);
  if($('regEq')) $('regEq').textContent=eq;
  if($('regSlopeFormula')) $('regSlopeFormula').textContent='b = Σ(xᵢ − x̄)(yᵢ − ȳ) / Σ(xᵢ − x̄)² = '+N.fmt(info.sxy,3)+' / '+N.fmt(info.sxx,3)+' = '+N.fmt(info.b,4);
  if($('regInterceptFormula')) $('regInterceptFormula').textContent='a = ȳ − b x̄ = '+N.fmt(info.ybar,3)+' − '+N.fmt(info.b,4)+' × '+N.fmt(info.xbar,2)+' = '+N.fmt(info.a,4);
  if($('regCorrFormula')) $('regCorrFormula').textContent='r = Σ(xᵢ − x̄)(yᵢ − ȳ) / √[Σ(xᵢ − x̄)² · Σ(yᵢ − ȳ)²] = '+N.fmt(info.r,4);
  if($('regFitFormula')) $('regFitFormula').textContent='R² = r² = '+N.fmt(info.r2,4)+'；残差平方和 Q = Σ(yᵢ − ŷᵢ)² = '+N.fmt(info.q,4);
  if($('regCenterNote')) $('regCenterNote').textContent='样本中心 (x̄, ȳ) = ('+N.fmt(info.xbar,2)+', '+N.fmt(info.ybar,2)+')；回归直线必过样本中心。';
}
function regressionCsvLines(){
  var info=regInfo(P.regression), lines=['项目,数值'];
  lines.push('原始斜率,'+N.fmt(info.slope,1)); lines.push('原始截距,'+N.fmt(info.intercept,1)); lines.push('波动幅度,'+N.fmt(info.noise,1)); lines.push('P₁₀ 偏移,'+N.fmt(info.pull,1));
  lines.push('回归方程,ŷ = '+N.fmt(info.b,4)+'x'+(info.a>=0?' + ':' − ')+N.fmt(Math.abs(info.a),4)); lines.push('样本中心,('+N.fmt(info.xbar,2)+'，'+N.fmt(info.ybar,2)+')');
  lines.push('相关系数 r,'+N.fmt(info.r,4)); lines.push('决定系数 R²,'+N.fmt(info.r2,4)); lines.push('残差平方和 Q,'+N.fmt(info.q,4));
  return lines;
}
function indepInfo(p){
  var a=clamp(Math.round(p.a),1,60), b=clamp(Math.round(p.b),1,60), c=clamp(Math.round(p.c),1,60), d=clamp(Math.round(p.d),1,60);
  var n=a+b+c+d, r1=a+b, r2=c+d, c1=a+c, c2=b+d;
  var denom=r1*r2*c1*c2;
  var chi=denom>0?n*Math.pow(a*d-b*c,2)/denom:0;
  var pv=clamp(2*(1-normalCdf(Math.sqrt(Math.max(0,chi)))),0,1);
  var level=chi>10.828?3:chi>6.635?2:chi>3.841?1:0;
  var short=level===3?'α = 0.001 有关联':level===2?'α = 0.01 有关联':level===1?'α = 0.05 有关联':'证据不足';
  var text=level===3?'在 α = 0.001 水平认为有关联':level===2?'在 α = 0.01 水平认为有关联（α = 0.001 水平证据不足）':level===1?'在 α = 0.05 水平认为有关联（α = 0.01 水平证据不足）':'没有充分证据认为有关联（χ² ≤ 3.841）';
  return {a:a,b:b,c:c,d:d,n:n,r1:r1,r2:r2,c1:c1,c2:c2,e11:r1*c1/n,e12:r1*c2/n,e21:r2*c1/n,e22:r2*c2/n,chi:chi,pv:pv,level:level,short:short,text:text};
}
function drawIndep(){
  var cv=$('mathIndepCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=indepInfo(P.indep), narrow=w<520, pad=16;
  clearPaper(ctx,w,h);
  var labelW=narrow?30:42, gap=narrow?10:20;
  var availW=w-2*pad-labelW-gap;
  var tableW=Math.min(availW*0.52,narrow?180:280), cellW=tableW/2;
  var barsX=pad+labelW+tableW+gap, barsW=Math.max(48,w-pad-barsX);
  var scaleTop=h-84, zoneTop=30, zoneBot=scaleTop-18, headH=18, tableLeft=pad+labelW;
  var rowH=clamp((zoneBot-zoneTop-headH)/2,38,narrow?58:118);
  var topY=zoneTop+Math.max(0,Math.floor((zoneBot-zoneTop-headH-2*rowH)/2));
  var tableTop=topY+headH;
  var cells=[{k:'a',v:info.a,e:info.e11,r:0,c:0},{k:'b',v:info.b,e:info.e12,r:0,c:1},{k:'c',v:info.c,e:info.e21,r:1,c:0},{k:'d',v:info.d,e:info.e22,r:1,c:1}];
  state.indepGeom={w:w,h:h,cells:cells.map(function(cell){ return {k:cell.k,x:tableLeft+cell.c*cellW,y:tableTop+cell.r*rowH,w:cellW,h:rowH}; })};
  ctx.save();
  ctx.font=(narrow?'10px':'11px')+' "Microsoft YaHei",sans-serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle=C.tableA; ctx.fillText('类别 1',tableLeft+cellW/2,topY+8);
  ctx.fillStyle=C.tableB; ctx.fillText('类别 2',tableLeft+cellW*1.5,topY+8);
  ctx.fillStyle=C.muted; ctx.textAlign='right';
  ctx.fillText('组 A',tableLeft-7,tableTop+rowH/2);
  ctx.fillText('组 B',tableLeft-7,tableTop+rowH*1.5);
  cells.forEach(function(cell){
    var X=tableLeft+cell.c*cellW, Y=tableTop+cell.r*rowH;
    ctx.fillStyle=cell.c===0?C.tableA:C.tableB; ctx.globalAlpha=0.11; ctx.fillRect(X,Y,cellW,rowH); ctx.globalAlpha=1;
    ctx.strokeStyle=C.axis; ctx.lineWidth=1.1; ctx.strokeRect(X+0.5,Y+0.5,cellW-1,rowH-1);
    ctx.fillStyle=C.muted; ctx.font='9px Consolas,monospace'; ctx.textAlign='left'; ctx.textBaseline='top';
    ctx.fillText(cell.k,X+5,Y+4);
    ctx.fillStyle=C.ink; ctx.font='700 '+(narrow?'13px':'16px')+' Consolas,"Microsoft YaHei",monospace';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(String(cell.v),X+cellW/2,Y+rowH*0.38);
    ctx.fillStyle=C.muted; ctx.font=(narrow?'9.5px':'10.5px')+' Consolas,"Microsoft YaHei",monospace';
    ctx.fillText('E = '+N.fmt(cell.e,1),X+cellW/2,Y+rowH*0.72);
  });
  ctx.font=(narrow?'9.5px':'10.5px')+' "Microsoft YaHei",sans-serif';
  ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillStyle=C.tableA; ctx.fillRect(barsX,topY+4,8,8); ctx.fillStyle=C.muted; ctx.fillText('类别 1',barsX+12,topY+8);
  var lx2=barsX+Math.min(62,barsW*0.45);
  ctx.fillStyle=C.tableB; ctx.fillRect(lx2,topY+4,8,8); ctx.fillStyle=C.muted; ctx.fillText('类别 2',lx2+12,topY+8);
  var bh=clamp(rowH*0.42,14,22);
  function drawBar(rowY,v1,v2){
    var total=v1+v2, w1=barsW*v1/total, y=rowY-bh/2;
    ctx.fillStyle=C.tableA; ctx.fillRect(barsX,y,w1,bh);
    ctx.fillStyle=C.tableB; ctx.fillRect(barsX+w1,y,barsW-w1,bh);
    ctx.strokeStyle=C.axis; ctx.lineWidth=1; ctx.strokeRect(barsX+0.5,y+0.5,barsW-1,bh-1);
    ctx.font='600 '+(narrow?'9.5px':'10.5px')+' Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
    if(w1>=36){ ctx.fillStyle=C.paper; ctx.fillText(N.fmt(v1/total*100,1)+'%',barsX+w1/2,rowY+0.5); }
    if(barsW-w1>=36){ ctx.fillStyle=C.ink; ctx.fillText(N.fmt(v2/total*100,1)+'%',barsX+w1+(barsW-w1)/2,rowY+0.5); }
  }
  drawBar(tableTop+rowH/2,info.a,info.b);
  drawBar(tableTop+rowH*1.5,info.c,info.d);
  var trackTop=scaleTop+18, trackH=15, trackBot=trackTop+trackH;
  var sx0=pad+4, sx1=w-pad-4, maxV=Math.max(12,Math.ceil(info.chi+1));
  function SX(v){ return sx0+clamp(v/maxV,0,1)*(sx1-sx0); }
  ctx.fillStyle=C.muted; ctx.font=(narrow?'10px':'11px')+' "Microsoft YaHei",sans-serif';
  ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillText('χ² 统计量（df = 1）',sx0,scaleTop+6);
  ctx.fillStyle=C.chiHit; ctx.font='700 '+(narrow?'10.5px':'11.5px')+' Consolas,"Microsoft YaHei",monospace';
  ctx.textAlign='right'; ctx.fillText('χ² = '+N.fmt(info.chi,3)+'，P ≈ '+N.fmt(info.pv,4),sx1,scaleTop+6);
  ctx.fillStyle=C.grid; ctx.fillRect(sx0,trackTop,sx1-sx0,trackH);
  ctx.fillStyle=C.tableA; ctx.globalAlpha=0.2; ctx.fillRect(SX(0),trackTop,SX(3.841)-SX(0),trackH); ctx.globalAlpha=1;
  ctx.fillStyle=C.tableB; ctx.globalAlpha=0.26; ctx.fillRect(SX(3.841),trackTop,SX(6.635)-SX(3.841),trackH); ctx.globalAlpha=1;
  ctx.fillStyle=C.chiHit; ctx.globalAlpha=0.24; ctx.fillRect(SX(6.635),trackTop,SX(maxV)-SX(6.635),trackH); ctx.globalAlpha=1;
  ctx.strokeStyle=C.axis; ctx.lineWidth=1; ctx.strokeRect(sx0+0.5,trackTop+0.5,sx1-sx0-1,trackH-1);
  [3.841,6.635,10.828].forEach(function(v){
    var X=SX(v);
    ctx.strokeStyle=C.chiCrit; ctx.lineWidth=1.7; ctx.beginPath(); ctx.moveTo(X,trackTop-4); ctx.lineTo(X,trackBot+3); ctx.stroke();
    ctx.fillStyle=C.ink; ctx.font=(narrow?'9px':'10px')+' Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='top';
    ctx.fillText(N.fmt(v,3),X,trackBot+7);
  });
  var hx=SX(info.chi);
  ctx.strokeStyle=C.chiHit; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(hx,trackTop-5); ctx.lineTo(hx,trackBot+3); ctx.stroke();
  ctx.fillStyle=C.chiHit; ctx.beginPath(); ctx.moveTo(hx,trackTop-12); ctx.lineTo(hx-5,trackTop-4); ctx.lineTo(hx+5,trackTop-4); ctx.closePath(); ctx.fill();
  ctx.restore();
  syncIndepUI();
}
function syncIndepUI(){
  var p=P.indep, info=indepInfo(p);
  ['a','b','c','d'].forEach(function(k){
    var el=$('indep'+k.toUpperCase()); if(el) el.value=info[k];
    var lb=$('indep'+k.toUpperCase()+'Lbl'); if(lb) lb.textContent=k+' = '+info[k];
  });
  if($('indepPill')) $('indepPill').textContent='2×2 列联表 χ² 检验';
  if($('indepChiMetric')) $('indepChiMetric').textContent=N.fmt(info.chi,3);
  if($('indepDfMetric')) $('indepDfMetric').textContent='1';
  if($('indepCritMetric')) $('indepCritMetric').textContent='3.841 / 6.635';
  if($('indepConclusionMetric')) $('indepConclusionMetric').textContent=info.short;
  if($('indepFormula')) $('indepFormula').textContent='χ² = n(ad − bc)² / [(a+b)(c+d)(a+c)(b+d)]';
  if($('indepFormulaNum')) $('indepFormulaNum').textContent='χ² = '+info.n+' × ('+info.a+'×'+info.d+' − '+info.b+'×'+info.c+')² / [('+info.a+'+'+info.b+')('+info.c+'+'+info.d+')('+info.a+'+'+info.c+')('+info.b+'+'+info.d+')] = '+N.fmt(info.chi,3);
  if($('indepExpectFormula')) $('indepExpectFormula').textContent='期望频数 E₁₁ = (a+b)(a+c)/n = '+info.r1+'×'+info.c1+'/'+info.n+' = '+N.fmt(info.e11,1)+'；E₁₂ = '+N.fmt(info.e12,1)+'；E₂₁ = '+N.fmt(info.e21,1)+'；E₂₂ = '+N.fmt(info.e22,1);
  if($('indepChiRule')) $('indepChiRule').textContent='自由度 df = (2−1)(2−1) = 1；临界值：χ²₀.₀₅ = 3.841，χ²₀.₀₁ = 6.635，χ²₀.₀₀₁ = 10.828；P ≈ '+N.fmt(info.pv,4);
  if($('indepConclusion')) $('indepConclusion').textContent='χ² = '+N.fmt(info.chi,3)+'，'+info.text+'。';
}
function indepCsvLines(){
  var info=indepInfo(P.indep), lines=['项目,数值'];
  lines.push('a（组A·类别1）,'+info.a); lines.push('b（组A·类别2）,'+info.b); lines.push('c（组B·类别1）,'+info.c); lines.push('d（组B·类别2）,'+info.d);
  lines.push('合计 n,'+info.n); lines.push('χ² 统计量,'+N.fmt(info.chi,3)); lines.push('自由度 df,1'); lines.push('P 值,'+N.fmt(info.pv,4)); lines.push('结论,'+info.text);
  return lines;
}
function triangleInfo(p){
  var a=clamp(Math.round(p.a*2)/2,2,10), b=clamp(Math.round(p.b*2)/2,2,10), C=clamp(Math.round(p.C),20,160);
  var rad=C*Math.PI/180;
  var cSq=a*a+b*b-2*a*b*Math.cos(rad);
  var c=Math.sqrt(Math.max(1e-6,cSq));
  var A=Math.atan2(a*Math.sin(rad),b-a*Math.cos(rad))*180/Math.PI;
  A=clamp(A,0.01,179.99);
  var B=clamp(180-A-C,0.01,179.99);
  var area=0.5*a*b*Math.sin(rad);
  var R=c/(2*Math.sin(rad));
  var maxAng=Math.max(A,B,C);
  var kind=maxAng>90.6?'钝角三角形':maxAng>=89.4?'直角三角形':'锐角三角形';
  var iso=Math.abs(a-b)<0.26||Math.abs(a-c)<0.26||Math.abs(b-c)<0.26;
  return {a:a,b:b,c:c,C:C,A:A,B:B,area:area,R:R,kind:kind,iso:iso,rad:rad,cSq:cSq};
}
function drawVertexAngle(ctx,vx,vy,p1x,p1y,p2x,p2y,r,color,fill){
  var a1=Math.atan2(p1y-vy,p1x-vx), a2=Math.atan2(p2y-vy,p2x-vx);
  var d=a2-a1;
  while(d>Math.PI) d-=2*Math.PI;
  while(d<-Math.PI) d+=2*Math.PI;
  if(fill){ ctx.save(); ctx.globalAlpha=0.18; ctx.fillStyle=color; ctx.beginPath(); ctx.moveTo(vx,vy); ctx.arc(vx,vy,r,a1,a1+d,d<0); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.strokeStyle=color; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(vx,vy,r,a1,a1+d,d<0); ctx.stroke();
}
function drawTag(ctx,text,x,y,color,font,align,weight){
  ctx.save();
  ctx.font=(weight||'600')+' '+font+' "Microsoft YaHei",sans-serif';
  ctx.textAlign=align||'center'; ctx.textBaseline='middle';
  var tw=ctx.measureText(text).width, bx=align==='left'?x:(align==='right'?x-tw:x-tw/2), by=y-8;
  ctx.globalAlpha=0.84; ctx.fillStyle=C.paper; ctx.fillRect(bx-3,by,tw+6,16); ctx.globalAlpha=1;
  ctx.fillStyle=color; ctx.fillText(text,x,y+0.5);
  ctx.restore();
}
function drawTriangle(){
  var cv=$('mathTriangleCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=triangleInfo(P.triangle), narrow=w<520, padL=narrow?24:40, padR=narrow?24:40;
  clearPaper(ctx,w,h);
  var ax=info.b*Math.cos(info.rad), ay=info.b*Math.sin(info.rad);
  var minX=Math.min(0,ax), maxX=Math.max(info.a,ax), spanX=Math.max(0.1,maxX-minX), spanY=Math.max(0.1,ay);
  var areaL=padL, areaR=w-padR, areaT=narrow?34:38, areaB=h-(narrow?30:32);
  var s=Math.min((areaR-areaL)/(spanX+1.7),(areaB-areaT)/(spanY+1.5));
  var usedW=spanX*s, usedH=spanY*s, flat=usedH<70;
  var ox=areaL+((areaR-areaL)-usedW)/2-minX*s;
  var oy=areaT+((areaB-areaT)+usedH)/2;
  var cx=ox, cy=oy, bx=ox+info.a*s, by=oy, Axx=ox+ax*s, Ayy=oy-ay*s;
  state.triangleGeom={w:w,h:h,ox:ox,oy:oy,s:s,ax:Axx,ay:Ayy,bx:bx,by:by,cx:cx,cy:cy};
  var gx=(cx+bx+Axx)/3, gy=(cy+by+Ayy)/3;
  ctx.save();
  ctx.fillStyle=C.triangleArea; ctx.globalAlpha=0.13;
  ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(bx,by); ctx.lineTo(Axx,Ayy); ctx.closePath(); ctx.fill(); ctx.globalAlpha=1;
  var fsHead=narrow?11:13, fsBody=narrow?9.5:10.5;
  ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.fillStyle=C.ink;
  ctx.font='700 '+fsHead+'px "Microsoft YaHei",sans-serif';
  ctx.fillText('解三角形 · 正弦定理与余弦定理',narrow?12:20,16);
  ctx.textAlign='right'; ctx.fillStyle=C.muted; ctx.font=fsBody+'px Consolas,"Microsoft YaHei",monospace';
  ctx.fillText('c ≈ '+N.fmt(info.c,3)+(narrow?'':'，S ≈ '+N.fmt(info.area,2)),w-(narrow?12:20),16);
  ctx.lineWidth=narrow?2.2:2.7; ctx.lineCap='round';
  ctx.strokeStyle=C.triangleSide; ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(bx,by); ctx.stroke();
  ctx.strokeStyle=C.triangleSideAlt; ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(Axx,Ayy); ctx.stroke();
  ctx.strokeStyle=C.feature; ctx.beginPath(); ctx.moveTo(Axx,Ayy); ctx.lineTo(bx,by); ctx.stroke();
  var aR=narrow?19:24, bR=narrow?18:23;
  drawVertexAngle(ctx,cx,cy,bx,by,Axx,Ayy,aR,C.triangleAngle,true);
  [ [Axx,Ayy,bx,by,cx,cy,bR,C.pascalDim,false], [bx,by,cx,cy,Axx,Ayy,bR,C.triangleSide,false] ].forEach(function(arg){
    drawVertexAngle(ctx,arg[0],arg[1],arg[2],arg[3],arg[4],arg[5],arg[6],arg[7],arg[8]);
  });
  function flatSideLabel(p1x,p1y,p2x,p2y,qx,qy,text,color,font){
    var mx=(p1x+p2x)/2, my=(p1y+p2y)/2, dx=p2x-p1x, dy=p2y-p1y, len=Math.sqrt(dx*dx+dy*dy)||1;
    var nx=-dy/len, ny=dx/len;
    if(nx*(mx-qx)+ny*(my-qy)<0){ nx=-nx; ny=-ny; }
    var lx=clamp(mx+nx*15,24,w-24), ly=clamp(my+ny*15,28,h-34);
    drawTag(ctx,text,lx,ly,color,font,'center','700');
  }
  var sideFont=narrow?'10.5px':'12px';
  if(flat){
    flatSideLabel(cx,cy,bx,by,Axx,Ayy,'a = '+N.fmt(info.a,1),C.triangleSide,sideFont);
    flatSideLabel(cx,cy,Axx,Ayy,bx,by,'b = '+N.fmt(info.b,1),C.triangleSideAlt,sideFont);
    flatSideLabel(Axx,Ayy,bx,by,cx,cy,'c = '+N.fmt(info.c,2),C.feature,sideFont);
  }else{
    function outwardLabel(mx,my,text,color,font){
      var dx=mx-gx, dy=my-gy, len=Math.sqrt(dx*dx+dy*dy)||1, off=narrow?13:18;
      var lx=clamp(mx+dx/len*off,26,w-26), ly=clamp(my+dy/len*off,28,h-34);
      drawTag(ctx,text,lx,ly,color,font,'center','700');
    }
    outwardLabel((cx+bx)/2,(cy+by)/2,'a = '+N.fmt(info.a,1),C.triangleSide,sideFont);
    outwardLabel((cx+Axx)/2,(cy+Ayy)/2,'b = '+N.fmt(info.b,1),C.triangleSideAlt,sideFont);
    outwardLabel((Axx+bx)/2,(Ayy+by)/2,'c = '+N.fmt(info.c,2),C.feature,sideFont);
  }
  function vertexTag(vx,vy,text,color){
    var dx=vx-gx, dy=vy-gy, len=Math.sqrt(dx*dx+dy*dy)||1, off=narrow?13:16;
    drawTag(ctx,text,clamp(vx+dx/len*off,18,w-18),clamp(vy+dy/len*off,30,h-34),color,narrow?'11px':'13px','center','700');
  }
  if(flat){
    var vFont=narrow?'11px':'13px';
    drawTag(ctx,'A',clamp(Axx+2,18,w-18),clamp(Ayy-14,30,h-34),C.ink,vFont,'center','700');
    drawTag(ctx,'B',clamp(bx+10,18,w-18),clamp(by+13,30,h-34),C.ink,vFont,'center','700');
    drawTag(ctx,'C',clamp(cx+8,18,w-18),clamp(cy+13,30,h-34),C.ink,vFont,'center','700');
  }else{
    vertexTag(Axx,Ayy,'A',C.ink); vertexTag(bx,by,'B',C.ink); vertexTag(cx,cy,'C',C.ink);
  }
  function angleTag(vx,vy,text,color,r){
    var dx=gx-vx, dy=gy-vy, len=Math.sqrt(dx*dx+dy*dy)||1;
    drawTag(ctx,text,clamp(vx+dx/len*(r+(narrow?11:15)),26,w-26),clamp(vy+dy/len*(r+(narrow?11:15)),30,h-34),color,narrow?'9.5px':'11px','center','600');
  }
  if(!flat){
    angleTag(cx,cy,'C = '+N.fmt(info.C,0)+'°',C.triangleAngle,aR);
    angleTag(Axx,Ayy,'A ≈ '+N.fmt(info.A,1)+'°',C.ink,bR);
    angleTag(bx,by,'B ≈ '+N.fmt(info.B,1)+'°',C.ink,bR);
  }
  [ [cx,cy,C.triangleSide], [bx,by,C.triangleSide], [Axx,Ayy,C.feature] ].forEach(function(pt){
    ctx.fillStyle=C.paper; ctx.strokeStyle=pt[2]; ctx.lineWidth=1.8; ctx.beginPath(); ctx.arc(pt[0],pt[1],narrow?3.2:4.2,0,Math.PI*2); ctx.fill(); ctx.stroke();
  });
  ctx.font=fsBody+'px Consolas,"Microsoft YaHei",monospace'; ctx.fillStyle=C.muted; ctx.textAlign='left';
  if(narrow){
    ctx.fillText('余弦定理 c² = a² + b² − 2ab cos C',12,h-19);
    ctx.fillText('正弦定理 a/sin A = b/sin B = c/sin C = 2R',12,h-6);
  }else{
    ctx.fillText('余弦定理 c² = a² + b² − 2ab cos C',20,h-12);
    ctx.textAlign='right'; ctx.fillText('a/sin A = b/sin B = c/sin C = 2R ≈ '+N.fmt(2*info.R,3),w-20,h-12);
  }
  ctx.restore();
  syncTriangleUI();
}
function syncTriangleUI(){
  var info=triangleInfo(P.triangle);
  if($('triangleA')) $('triangleA').value=info.a;
  if($('triangleB')) $('triangleB').value=info.b;
  if($('triangleC')) $('triangleC').value=info.C;
  if($('triangleALbl')) $('triangleALbl').textContent='a = '+N.fmt(info.a,1);
  if($('triangleBLbl')) $('triangleBLbl').textContent='b = '+N.fmt(info.b,1);
  if($('triangleCLbl')) $('triangleCLbl').textContent='C = '+N.fmt(info.C,0)+'°';
  if($('trianglePill')) $('trianglePill').textContent=(info.iso?'等腰 · ':'')+info.kind;
  if($('triCMetric')) $('triCMetric').textContent='c = '+N.fmt(info.c,3);
  if($('triAMetric')) $('triAMetric').textContent=N.deg(info.A,2);
  if($('triBMetric')) $('triBMetric').textContent=N.deg(info.B,2);
  if($('triAreaMetric')) $('triAreaMetric').textContent='S = '+N.fmt(info.area,2);
  if($('triLawCos')) $('triLawCos').textContent='c² = a² + b² − 2ab cos C = '+N.fmt(info.a*info.a,2)+' + '+N.fmt(info.b*info.b,2)+' − 2×'+N.fmt(info.a,1)+'×'+N.fmt(info.b,1)+'×cos '+N.fmt(info.C,0)+'° = '+N.fmt(info.cSq,2)+' → c = '+N.fmt(info.c,4);
  if($('triLawSin')) $('triLawSin').textContent='a / sin A = b / sin B = c / sin C = 2R = '+N.fmt(2*info.R,4)+'；sin A = '+N.fmt(Math.sin(info.A*Math.PI/180),4)+'，sin B = '+N.fmt(Math.sin(info.B*Math.PI/180),4);
  if($('triAngleFormula')) $('triAngleFormula').textContent='A = '+N.deg(info.A,2)+'，B = '+N.deg(info.B,2)+'，C = '+N.deg(info.C,0)+'（A + B + C = 180°）';
  if($('triAreaFormula')) $('triAreaFormula').textContent='S = ½ab sin C = ½ × '+N.fmt(info.a,1)+' × '+N.fmt(info.b,1)+' × sin '+N.fmt(info.C,0)+'° = '+N.fmt(info.area,4)+'；R = c / (2 sin C) = '+N.fmt(info.R,4);
  if($('triKindNote')) $('triKindNote').textContent='三角形类型：'+info.kind+'（最大角 '+N.fmt(Math.max(info.A,info.B,info.C),1)+'°）；'+(info.cSq<info.a*info.a+info.b*info.b?'c² < a² + b²，角 C 为锐角':'c² ≥ a² + b²，角 C 为直角或钝角')+(info.iso?'；存在两条边相等，为等腰三角形。':'。');
}
function triangleCsvLines(){
  var info=triangleInfo(P.triangle), lines=['项目,数值'];
  lines.push('边 a（BC）,'+N.fmt(info.a,2)); lines.push('边 b（CA）,'+N.fmt(info.b,2)); lines.push('夹角 C,'+N.fmt(info.C,0)+'°'); lines.push('边 c（AB，余弦定理）,'+N.fmt(info.c,4));
  lines.push('角 A（正弦定理）,'+N.fmt(info.A,3)+'°'); lines.push('角 B,'+N.fmt(info.B,3)+'°'); lines.push('面积 S,'+N.fmt(info.area,4)); lines.push('外接圆半径 R,'+N.fmt(info.R,4)); lines.push('三角形类型,'+(info.iso?'等腰':'' )+info.kind);
  return lines;
}
function comb(n,r){
  if(r<0||r>n) return 0;
  r=Math.min(r,n-r);
  var v=1;
  for(var i=1;i<=r;i++) v=v*(n-r+i)/i;
  return Math.round(v);
}
function fact(n){ var v=1; for(var i=2;i<=n;i++) v*=i; return v; }
function supText(v){
  var map='⁰¹²³⁴⁵⁶⁷⁸⁹', s='', n=Math.abs(Math.round(v));
  if(n===0) return '⁰';
  while(n>0){ s=map.charAt(n%10)+s; n=Math.floor(n/10); }
  return s;
}
function subText(v){
  var map='₀₁₂₃₄₅₆₇₈₉', s='', n=Math.abs(Math.round(v));
  if(n===0) return '₀';
  while(n>0){ s=map.charAt(n%10)+s; n=Math.floor(n/10); }
  return s;
}
function binomialPower(base,exp){
  if(exp<=0) return '';
  return exp===1?base:base+supText(exp);
}
function binomialTermText(n,k,row){
  var coef=row[k], parts=[], sa=binomialPower('a',n-k), sb=binomialPower('b',k);
  if(coef!==1||(n-k===0&&k===0)) parts.push(String(coef));
  if(sa) parts.push(sa);
  if(sb) parts.push(sb);
  return parts.join(' ')||'1';
}
function binomialExpansionText(n){
  var row=[];
  for(var j=0;j<=n;j++) row.push(comb(n,j));
  var parts=[];
  for(var j=0;j<=n;j++) parts.push(binomialTermText(n,j,row));
  return parts.join(' + ');
}
function binomialInfo(p){
  var n=clamp(Math.round(p.n),1,10), k=clamp(Math.round(p.k),0,n);
  var row=[];
  for(var j=0;j<=n;j++) row.push(comb(n,j));
  var maxV=Math.max.apply(null,row), maxKs=[];
  row.forEach(function(v,j){ if(v===maxV) maxKs.push(j); });
  var maxLabel=maxKs.length===2?'C('+n+', '+maxKs[0]+') = C('+n+', '+maxKs[1]+') = '+maxV:'C('+n+', '+maxKs[0]+') = '+maxV;
  var term=binomialTermText(n,k,row), symTerm=binomialTermText(n,n-k,row);
  var maxIndexText=maxKs.length===2?'k = '+maxKs[0]+' 与 k = '+maxKs[1]+' 同时取得':'k = '+maxKs[0];
  return {n:n,k:k,row:row,coef:row[k],sym:row[n-k],sum:Math.pow(2,n),maxV:maxV,maxKs:maxKs,maxLabel:maxLabel,maxIndexText:maxIndexText,term:term,symTerm:symTerm,expansion:binomialExpansionText(n),ratio:row[k]/Math.pow(2,n)};
}
function drawBinomial(){
  var cv=$('mathBinomialCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=binomialInfo(P.binomial), narrow=w<560, pad=narrow?12:20;
  clearPaper(ctx,w,h);
  ctx.save();
  ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.fillStyle=C.ink;
  ctx.font='700 '+(narrow?'11.5px':'13.5px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('二项式定理 · 杨辉三角（n = '+info.n+'）',pad,16);
  ctx.textAlign='right'; ctx.fillStyle=C.chooseHi;
  ctx.font='700 '+(narrow?'10.5px':'12.5px')+' Consolas,"Microsoft YaHei",monospace';
  ctx.fillText('T'+subText(info.k+1)+' = '+info.term,w-pad,16);
  var leftX=pad, leftW=narrow?w-2*pad:Math.round((w-2*pad)*0.52), leftY=32;
  var pascalBottom, barsX, barsRight, barsTop, barsBottom;
  if(narrow){
    pascalBottom=Math.round(h*0.60);
    barsX=pad; barsRight=w-pad; barsTop=pascalBottom+10; barsBottom=h-12;
  }else{
    pascalBottom=h-16;
    barsX=pad+leftW+18; barsRight=w-pad; barsTop=36; barsBottom=h-16;
  }
  var rows=info.n+1, availW=leftW, availH=pascalBottom-leftY;
  var rowH=Math.min(availH/rows,narrow?20:27);
  var cellGap=Math.min(availW/(rows+0.4),narrow?31:42);
  var triCenter=leftX+leftW/2, triTop=leftY+(availH-rowH*rows)/2;
  var cells=[];
  for(var r=0;r<=info.n;r++){
    var cy=triTop+rowH*(r+0.5);
    if(r===info.n){
      ctx.fillStyle=C.pascalHi; ctx.globalAlpha=0.15;
      ctx.fillRect(triCenter-((r+1)*cellGap)/2,cy-rowH/2+1,(r+1)*cellGap,rowH-2); ctx.globalAlpha=1;
    }
    var fs=clamp(rowH*0.54,6.8,12.5);
    for(var c=0;c<=r;c++){
      var px=triCenter+(c-r/2)*cellGap;
      var active=r===info.n&&c===info.k;
      var cellFont=(r===info.n||active?'700 ':'500 ')+fs+'px Consolas,"Microsoft YaHei",monospace';
      ctx.font=cellFont;
      if(active){
        var selW=Math.max(cellGap*0.66,ctx.measureText(String(comb(r,c))).width+6), selH=Math.max(8,rowH-2);
        ctx.fillStyle=C.chooseHi; ctx.fillRect(px-selW/2,cy-selH/2,selW,selH);
      }
      ctx.fillStyle=active?C.paper:(r===info.n?C.ink:(r%2===0?C.muted:C.pascalDim));
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(String(comb(r,c)),px,cy+0.5);
      cells.push({r:r,c:c,x:px,y:cy,hw:cellGap*0.5,hh:rowH*0.5});
    }
  }
  var plotTop=barsTop+14, baseY=barsBottom-18, plotH=Math.max(24,baseY-plotTop);
  ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillStyle=C.muted;
  ctx.font=(narrow?'9.5px':'10.5px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('第 '+info.n+' 行二项式系数 C('+info.n+', k)',barsX,barsTop+3);
  ctx.textAlign='right';
  ctx.fillText('k = '+info.k+' 选中 C('+info.n+', '+info.k+') = '+info.coef,barsRight,barsTop+3);
  var barsW=barsRight-barsX, slotW=barsW/(info.n+1);
  var bars=[], fsBar=clamp(slotW*0.34,7.4,10.5);
  for(var j=0;j<=info.n;j++){
    var v=info.row[j], bh=Math.max(1,v/info.maxV*plotH);
    var bw=Math.max(3,slotW*0.56), bx=barsX+slotW*j+(slotW-bw)/2, by=baseY-bh;
    ctx.fillStyle=j===info.k?C.chooseHi:C.chooseCoef;
    ctx.globalAlpha=j===info.k?1:0.82; ctx.fillRect(bx,by,bw,bh); ctx.globalAlpha=1;
    ctx.fillStyle=j===info.k?C.chooseHi:C.ink;
    ctx.font=(j===info.k?'700 ':'500 ')+fsBar+'px Consolas,"Microsoft YaHei",monospace';
    ctx.textAlign='center'; ctx.textBaseline='bottom';
    if(slotW>=16) ctx.fillText(String(v),bx+bw/2,by-2);
    ctx.fillStyle=j===info.k?C.chooseHi:C.muted; ctx.textBaseline='top';
    ctx.fillText(String(j),bx+bw/2,baseY+4);
    bars.push({k:j,x:bx,y:by,w:bw,h:bh});
  }
  ctx.strokeStyle=C.axis; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(barsX,baseY+0.5); ctx.lineTo(barsRight,baseY+0.5); ctx.stroke();
  state.binomialGeom={w:w,h:h,cells:cells,bars:bars,barsRegion:{x0:barsX,x1:barsRight,y0:plotTop-8,y1:barsBottom,slotW:slotW,baseY:baseY}};
  ctx.restore();
  syncBinomialUI();
}
function syncBinomialUI(){
  var info=binomialInfo(P.binomial);
  if($('binN')) $('binN').value=info.n;
  if($('binK')) $('binK').value=info.k;
  if($('binNLbl')) $('binNLbl').textContent='n = '+info.n;
  if($('binKLbl')) $('binKLbl').textContent='k = '+info.k;
  if($('binPill')) $('binPill').textContent='(a + b)'+supText(info.n)+' 二项展开';
  if($('binCoefMetric')) $('binCoefMetric').textContent='C('+info.n+', '+info.k+') = '+info.coef;
  if($('binTermMetric')) $('binTermMetric').textContent='T'+subText(info.k+1)+' = '+info.term;
  if($('binSumMetric')) $('binSumMetric').textContent='2'+supText(info.n)+' = '+info.sum;
  if($('binSymMetric')) $('binSymMetric').textContent='C('+info.n+', '+(info.n-info.k)+') = '+info.sym;
  var termPrefix='C('+info.n+', '+info.k+')'+(info.n-info.k>0?' · a'+binomialPower('',info.n-info.k):'')+(info.k>0?' · b'+binomialPower('',info.k):'');
  if($('binTermFormula')) $('binTermFormula').textContent='T'+subText(info.k+1)+' = '+termPrefix+' = '+info.term;
  if($('binCoefFormula')) $('binCoefFormula').textContent='C('+info.n+', '+info.k+') = '+info.n+'! / ('+info.k+'! · '+(info.n-info.k)+'!) = '+fact(info.n)+' / ('+fact(info.k)+' × '+fact(info.n-info.k)+') = '+info.coef;
  if($('binSymFormula')) $('binSymFormula').textContent='C(n, k) = C(n, n − k)：C('+info.n+', '+info.k+') = C('+info.n+', '+(info.n-info.k)+') = '+info.coef+'；对称项 T'+subText(info.n-info.k+1)+' = '+info.symTerm;
  if($('binSumFormula')) $('binSumFormula').textContent='Σ C('+info.n+', k) = 2'+supText(info.n)+' = '+info.sum+'；最大二项式系数 '+info.maxLabel+'（'+info.maxIndexText+'）';
  if($('binRowNote')) $('binRowNote').textContent='选中项系数占系数和的 '+N.fmt(info.ratio*100,2)+'%；第 '+info.n+' 行展开式：('+info.expansion+')';
  if($('binExpandNote')) $('binExpandNote').textContent='展开式通项 T'+subText(info.k+1)+' = '+termPrefix+' = '+info.term+'；'+info.maxLabel+'。';
}
function binomialCsvLines(){
  var info=binomialInfo(P.binomial), lines=['项目,数值'];
  lines.push('幂次 n,'+info.n); lines.push('项指标 k,'+info.k); lines.push(kvLine('二项式系数 C(n, k)', info.coef)); lines.push('展开项 T(k+1),'+info.term);
  lines.push(kvLine('对称系数 C(n, n-k)', info.sym)); lines.push(kvLine('系数和 ΣC(n, k)', info.sum)); lines.push('最大二项式系数,'+info.maxV); lines.push('系数占比,'+N.fmt(info.ratio*100,2)+'%');
  lines.push('展开式,'+info.expansion);
  return lines;
}
function permInfo(p){
  var n=clamp(Math.round(p.n),2,10), m=clamp(Math.round(p.m),1,n), mode=p.mode==='perm'?'perm':'comb';
  var a=1, factors=[];
  for(var i=0;i<m;i++){ a*=n-i; factors.push(n-i); }
  var c=comb(n,m), mf=fact(m), den=fact(n-m), picked=[];
  for(var j=0;j<m;j++) picked.push(j+1);
  return {n:n,m:m,mode:mode,A:a,C:c,mf:mf,comp:comb(n,n-m),picked:picked,factors:factors,nFact:fact(n),mFact:mf,restFact:den,label:mode==='perm'?'排列':'组合',sym:mode==='perm'?'A':'C',value:mode==='perm'?a:c};
}
function drawPerm(){
  var cv=$('mathPermCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=permInfo(P.perm), narrow=w<560, pad=narrow?12:20;
  clearPaper(ctx,w,h);
  ctx.save();
  ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.fillStyle=C.ink;
  ctx.font='700 '+(narrow?'11.5px':'13.5px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('排列与组合 · n = '+info.n+'，m = '+info.m,pad,16);
  ctx.textAlign='right'; ctx.fillStyle=C.permPick;
  ctx.font='700 '+(narrow?'10.5px':'12.5px')+' Consolas,"Microsoft YaHei",monospace';
  ctx.fillText(info.sym+'('+info.n+', '+info.m+') = '+info.value,w-pad,16);
  var midY=Math.round(h*(narrow?0.5:0.54)), cols=narrow?Math.min(info.n,5):info.n, rows=Math.ceil(info.n/cols);
  var areaX=pad+4, areaW=w-2*pad-8, areaTop=36, areaBottom=midY-24;
  var slotW=areaW/cols, slotH=Math.max(16,(areaBottom-areaTop)/rows), r=clamp(Math.min(slotW*0.26,slotH*0.24),8,15);
  var cells=[];
  for(var i=0;i<info.n;i++){
    var rr=Math.floor(i/cols), cc=i%cols, px=areaX+slotW*(cc+0.5), py=areaTop+slotH*(rr+0.5);
    var picked=i<info.m;
    ctx.beginPath(); ctx.arc(px,py,r,0,Math.PI*2);
    if(picked){ ctx.fillStyle=C.permSlot; ctx.fill(); }
    else{ ctx.fillStyle=C.paper; ctx.fill(); ctx.strokeStyle=C.permRest; ctx.lineWidth=1.8; ctx.stroke(); }
    ctx.fillStyle=picked?C.paper:C.ink; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.font=(picked?'700 ':'500 ')+(narrow?'9px':'10.5px')+' Consolas,"Microsoft YaHei",monospace';
    ctx.fillText(String(i+1),px,py+0.5);
    if(picked&&info.mode==='perm'){
      var bx=px+r*0.82, by=py-r*0.82, br=Math.max(6.2,r*0.48);
      ctx.beginPath(); ctx.arc(bx,by,br,0,Math.PI*2); ctx.fillStyle=C.permOrder; ctx.fill();
      ctx.fillStyle=C.paper; ctx.font='700 '+(narrow?'7.5px':'8.5px')+' Consolas,"Microsoft YaHei",monospace';
      ctx.fillText(String(i+1),bx,by+0.5);
    }
    cells.push({i:i,picked:picked,x:px,y:py,r:r});
  }
  ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillStyle=C.muted;
  ctx.font=(narrow?'9.2px':'10.5px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('已选 '+info.m+' 个：{'+info.picked.join(', ')+'}',pad,midY-11);
  ctx.textAlign='right'; ctx.fillStyle=info.mode==='perm'?C.permOrder:C.permSlot;
  ctx.fillText(info.mode==='perm'?'计顺序：顺序不同算不同排列':'不计顺序：同一组只算 1 种',w-pad,midY-11);
  var regionTop=midY+4, baseY=h-24, plotTop=regionTop+20, plotH=Math.max(18,baseY-plotTop);
  ctx.textAlign='left'; ctx.fillStyle=C.ink; ctx.font='600 '+(narrow?'9.5px':'11px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('排列数 A 与组合数 C 对比',pad,regionTop+7);
  ctx.textAlign='right'; ctx.fillStyle=C.muted;
  ctx.font=(narrow?'9px':'10.5px')+' Consolas,"Microsoft YaHei",monospace';
  ctx.fillText('A = C × m! = '+info.C+' × '+info.mf+' = '+info.A,w-pad,regionTop+7);
  var maxV=Math.max(1,info.A), bw=clamp(w*0.085,34,58), gap=clamp(w*0.09,44,90), center=w/2, bars=[];
  var defs=[{mode:'perm',v:info.A,x:center-gap/2-bw,short:'A',name:'排列 A'},{mode:'comb',v:info.C,x:center+gap/2,short:'C',name:'组合 C'}];
  defs.forEach(function(d){
    var bh=Math.max(3,d.v/maxV*plotH), by=baseY-bh, active=info.mode===d.mode;
    ctx.fillStyle=active?C.permPick:C.muted; ctx.globalAlpha=active?1:0.38; ctx.fillRect(d.x,by,bw,bh); ctx.globalAlpha=1;
    ctx.fillStyle=active?C.permPick:C.ink; ctx.font=(active?'700 ':'500 ')+(narrow?'9.5px':'11px')+' Consolas,"Microsoft YaHei",monospace';
    ctx.textAlign='center'; ctx.textBaseline='bottom'; ctx.fillText(d.short+' = '+d.v,d.x+bw/2,by-3);
    ctx.fillStyle=active?C.permPick:C.muted; ctx.font=(narrow?'8.8px':'10px')+' "Microsoft YaHei",sans-serif';
    ctx.textBaseline='top'; ctx.fillText(d.name,d.x+bw/2,baseY+5);
    bars.push({mode:d.mode,x:d.x-14,y:regionTop,w:bw+28,h:h-regionTop});
  });
  ctx.strokeStyle=C.axis; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(pad,baseY+0.5); ctx.lineTo(w-pad,baseY+0.5); ctx.stroke();
  state.permGeom={w:w,h:h,cells:cells,bars:bars};
  ctx.restore();
  syncPermUI();
}
function syncPermUI(){
  var info=permInfo(P.perm), n=info.n, m=info.m;
  if($('permN')){ $('permN').value=n; }
  if($('permM')){ $('permM').max=n; $('permM').value=m; }
  if($('permNLbl')) $('permNLbl').textContent='n = '+n;
  if($('permMLbl')) $('permMLbl').textContent='m = '+m;
  $$('.math-perm-mode').forEach(function(btn){
    var on=btn.dataset.mode===info.mode;
    btn.classList.toggle('on',on);
    btn.setAttribute('aria-pressed',on?'true':'false');
  });
  if($('permPill')) $('permPill').textContent=info.label+' · '+info.sym+'('+n+', '+m+')';
  if($('permResultMetric')) $('permResultMetric').textContent=info.sym+'('+n+', '+m+') = '+info.value;
  if($('permAMetric')) $('permAMetric').textContent='A('+n+', '+m+') = '+info.A;
  if($('permCMetric')) $('permCMetric').textContent='C('+n+', '+m+') = '+info.C;
  if($('permRelMetric')) $('permRelMetric').textContent=info.A+' = '+info.C+' × '+info.mf;
  if($('permFormulaA')) $('permFormulaA').textContent='A('+n+', '+m+') = '+info.factors.join(' × ')+' = '+info.A+'；A('+n+', '+n+') = '+n+'! = '+info.nFact;
  if($('permFormulaC')) $('permFormulaC').textContent='C('+n+', '+m+') = '+n+'! / ('+m+'! · '+(n-m)+'!) = '+info.nFact+' / ('+info.mFact+' × '+info.restFact+') = '+info.C+'；('+info.factors.join('×')+')/('+factRange(m)+') = '+info.A+' / '+info.mf+' = '+info.C;
  if($('permFormulaRel')) $('permFormulaRel').textContent='A('+n+', '+m+') = C('+n+', '+m+') × '+m+'! = '+info.C+' × '+info.mf+' = '+info.A;
  if($('permFormulaSym')) $('permFormulaSym').textContent='C(n, m) = C(n, n − m)：C('+n+', '+m+') = C('+n+', '+(n-m)+') = '+info.C+'；m = 1 时 A(n, 1) = C(n, 1) = n。';
  if($('permNote')) $('permNote').textContent=(info.mode==='perm'?'排列：从 '+n+' 个不同元素中取出 '+m+' 个并按一定顺序排成一列，结果 A('+n+', '+m+') = '+info.A+'；顺序不同算不同排列。':'组合：从 '+n+' 个不同元素中取出 '+m+' 个并成一组，不计顺序，结果 C('+n+', '+m+') = '+info.C+'；同一组元素只算 1 种。');
}
function factRange(m){
  var arr=[];
  for(var i=m;i>=1;i--) arr.push(i);
  return arr.join('×');
}
function permCsvLines(){
  var info=permInfo(P.perm), lines=['项目,数值'];
  lines.push('计数模式,'+info.label); lines.push('元素总数 n,'+info.n); lines.push('选取个数 m,'+info.m); lines.push(kvLine('排列数 A(n, m)', info.A)); lines.push(kvLine('组合数 C(n, m)', info.C));
  lines.push('m 的阶乘 m!,'+info.mf); lines.push('关系 A = C × m!,'+info.A+' = '+info.C+' × '+info.mf); lines.push(kvLine('互补组合数 C(n, n − m)', info.comp)); lines.push(kvLine('当前结果', info.sym+'('+info.n+', '+info.m+') = '+info.value));
  return lines;
}
function hypergeoInfo(p){
  var tot=clamp(Math.round(p.N),5,20), M=clamp(Math.round(p.M),0,tot), n=clamp(Math.round(p.n),1,Math.min(tot,8));
  var lo=Math.max(0,n-(tot-M)), hi=Math.min(n,M), k=clamp(Math.round(p.k),lo,hi), den=comb(tot,n), dist=[], sum=0;
  for(var j=lo;j<=hi;j++){
    var ways=comb(M,j)*comb(tot-M,n-j), pr=ways/den;
    sum+=pr; dist.push({k:j,ways:ways,p:pr});
  }
  var pk=comb(M,k)*comb(tot-M,n-k)/den, p=M/tot, mean=n*p, variance=n*p*(1-p)*(tot-n)/(tot-1), sigma=Math.sqrt(variance);
  var maxP=0;
  dist.forEach(function(d){ if(d.p>maxP) maxP=d.p; });
  var modeKs=[];
  dist.forEach(function(d){ if(Math.abs(d.p-maxP)<1e-12) modeKs.push(d.k); });
  var modeText=modeKs.length>1?'k = '+modeKs.join(' 或 k = ')+'（P ≈ '+N.fmt(maxP,4)+'）':'k = '+modeKs[0]+'（P ≈ '+N.fmt(maxP,4)+'）';
  return {N:tot,M:M,n:n,k:k,lo:lo,hi:hi,den:den,dist:dist,sum:sum,pk:pk,ways:comb(M,k)*comb(tot-M,n-k),p:p,mean:mean,variance:variance,sigma:sigma,maxP:maxP,modeKs:modeKs,modeText:modeText};
}
function drawHypergeo(){
  var cv=$('mathHypergeoCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=hypergeoInfo(P.hypergeo), narrow=w<560, pad=narrow?12:20;
  clearPaper(ctx,w,h);
  ctx.save();
  ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.fillStyle=C.ink;
  ctx.font='700 '+(narrow?'11.5px':'13.5px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('超几何分布 · 不放回抽样',pad,16);
  ctx.textAlign='right'; ctx.fillStyle=C.hyperHit;
  ctx.font='700 '+(narrow?'10.5px':'12.5px')+' Consolas,"Microsoft YaHei",monospace';
  ctx.fillText('P(X = '+info.k+') = '+N.fmt(info.pk,4),w-pad,16);
  var popW=narrow?w-2*pad:Math.round((w-2*pad)*0.42), popBottom=narrow?Math.round(h*0.45):h-14, popX=pad;
  var gridTop=narrow?46:48, gridBottom=popBottom-(narrow?22:24);
  ctx.textAlign='left'; ctx.fillStyle=C.muted; ctx.font=(narrow?'9.5px':'10.5px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('总体 N = '+info.N+'：目标 M = '+info.M+'，其余 '+(info.N-info.M),popX,gridTop-11);
  var cols=narrow?Math.min(info.N,10):5, rows=Math.ceil(info.N/cols), slotW=popW/cols, slotH=Math.max(14,(gridBottom-gridTop)/rows);
  var r=clamp(Math.min(slotW*0.3,slotH*0.3),6.5,narrow?8.5:12.5), cells=[];
  for(var i=0;i<info.N;i++){
    var rr=Math.floor(i/cols), cc=i%cols, px=popX+slotW*(cc+0.5), py=gridTop+slotH*(rr+0.5);
    var target=i<info.M, sampled=(target&&i<info.k)||(!target&&i>=info.M&&i<info.M+(info.n-info.k));
    ctx.beginPath(); ctx.arc(px,py,r,0,Math.PI*2); ctx.fillStyle=target?C.hyperGood:C.hyperBad; ctx.fill();
    if(sampled){ ctx.strokeStyle=C.hyperHit; ctx.lineWidth=narrow?2:2.4; ctx.beginPath(); ctx.arc(px,py,r+2.6,0,Math.PI*2); ctx.stroke(); }
    if(!narrow){ ctx.fillStyle=C.paper; ctx.font='600 8px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(String(i+1),px,py+0.5); }
    cells.push({i:i,target:target,sampled:sampled,x:px,y:py,r:r});
  }
  ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillStyle=C.ink; ctx.font=(narrow?'9.2px':'10.5px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('样本 n = '+info.n+'：目标 k = '+info.k+'，其余 '+(info.n-info.k),popX,popBottom-8);
  var barsX, barsRight, barsTop;
  if(narrow){ barsX=pad; barsRight=w-pad; barsTop=popBottom+30; }
  else{ barsX=popX+popW+16; barsRight=w-pad; barsTop=58; }
  var baseY=h-(narrow?28:30), plotH=Math.max(22,baseY-barsTop);
  ctx.textAlign='left'; ctx.fillStyle=C.ink; ctx.font='600 '+(narrow?'9.5px':'11px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('X 的分布列 P(X = k)',barsX,narrow?popBottom+8:36);
  var count=info.hi-info.lo+1, barsW=barsRight-barsX, slotW2=barsW/count, bw=Math.min(slotW2*0.56,narrow?26:40), bars=[];
  var maxP=Math.max(1e-9,info.maxP);
  ctx.strokeStyle=C.grid; ctx.lineWidth=1;
  for(var g=1;g<=2;g++){ var gy=baseY-plotH*g/2; ctx.beginPath(); ctx.moveTo(barsX,Math.round(gy)+0.5); ctx.lineTo(barsRight,Math.round(gy)+0.5); ctx.stroke(); }
  for(var q=0;q<info.dist.length;q++){
    var d=info.dist[q], bh=Math.max(2.5,d.p/maxP*plotH*0.82), bx=barsX+slotW2*(d.k-info.lo)+(slotW2-bw)/2, by=baseY-bh, act=d.k===info.k;
    ctx.fillStyle=act?C.hyperHit:C.chooseCoef; ctx.globalAlpha=act?1:0.82; ctx.fillRect(bx,by,bw,bh); ctx.globalAlpha=1;
    ctx.fillStyle=act?C.hyperHit:C.ink; ctx.font=(act?'700 ':'500 ')+(narrow?'8.4px':'10px')+' Consolas,"Microsoft YaHei",monospace';
    ctx.textAlign='center'; ctx.textBaseline='bottom'; ctx.fillText(N.fmt(d.p,3),bx+bw/2,by-2);
    ctx.fillStyle=act?C.hyperHit:C.muted; ctx.textBaseline='top'; ctx.fillText(String(d.k),bx+bw/2,baseY+4);
    bars.push({k:d.k,x:bx,y:by,w:bw,h:bh});
  }
  ctx.strokeStyle=C.axis; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(barsX,baseY+0.5); ctx.lineTo(barsRight,baseY+0.5); ctx.stroke();
  var meanX=clamp(barsX+slotW2*(info.mean-info.lo+0.5),barsX+4,barsRight-4);
  ctx.save(); ctx.strokeStyle=C.hyperMean; ctx.lineWidth=1.6; ctx.setLineDash([5,4]); ctx.beginPath(); ctx.moveTo(meanX,barsTop-2); ctx.lineTo(meanX,baseY); ctx.stroke(); ctx.restore();
  ctx.fillStyle=C.hyperMean; ctx.font='700 '+(narrow?'8.6px':'10px')+' Consolas,"Microsoft YaHei",monospace';
  var meanLabel='E(X) = '+N.fmt(info.mean,2);
  if(meanX>barsX+barsW*0.58){ ctx.textAlign='right'; ctx.fillText(meanLabel,meanX-4,barsTop-6); }
  else{ ctx.textAlign='left'; ctx.fillText(meanLabel,meanX+4,barsTop-6); }
  state.hypergeoGeom={w:w,h:h,barsX:barsX,barsRight:barsRight,slotW:slotW2,lo:info.lo,hi:info.hi,barsTop:barsTop,baseY:baseY,bars:bars};
  ctx.restore();
  syncHypergeoUI();
}
function syncHypergeoUI(){
  var info=hypergeoInfo(P.hypergeo), tot=info.N, M=info.M, n=info.n, k=info.k, rest=tot-M;
  if($('geoN')) $('geoN').value=tot;
  if($('geoM')){ $('geoM').max=tot; $('geoM').value=M; }
  if($('geoS')){ $('geoS').max=Math.min(tot,8); $('geoS').value=n; }
  if($('geoK')){ $('geoK').min=info.lo; $('geoK').max=info.hi; $('geoK').value=k; }
  if($('geoNLbl')) $('geoNLbl').textContent='N = '+tot;
  if($('geoMLbl')) $('geoMLbl').textContent='M = '+M;
  if($('geoSLbl')) $('geoSLbl').textContent='n = '+n;
  if($('geoKLbl')) $('geoKLbl').textContent='k = '+k;
  if($('geoPill')) $('geoPill').textContent='X ~ H('+tot+', '+M+', '+n+')';
  if($('geoPMetric')) $('geoPMetric').textContent='P(X = '+k+') = '+N.fmt(info.pk,4);
  if($('geoEMetric')) $('geoEMetric').textContent='E(X) = '+N.fmt(info.mean,4);
  if($('geoVarMetric')) $('geoVarMetric').textContent='D(X) = '+N.fmt(info.variance,4);
  if($('geoModeMetric')) $('geoModeMetric').textContent=(info.modeKs.length>1?'k = '+info.modeKs.join(' / '):'k = '+info.modeKs[0])+'（'+N.fmt(info.maxP,4)+'）';
  if($('geoProbFormula')) $('geoProbFormula').textContent='P(X = '+k+') = C('+M+', '+k+') · C('+rest+', '+(n-k)+') / C('+tot+', '+n+') = '+comb(M,k)+' × '+comb(rest,n-k)+' / '+info.den+' = '+info.ways+' / '+info.den+' ≈ '+N.fmt(info.pk,4);
  if($('geoExpFormula')) $('geoExpFormula').textContent='E(X) = n · M / N = '+n+' × '+M+' / '+tot+' = '+N.fmt(info.mean,4);
  if($('geoVarFormula')) $('geoVarFormula').textContent='D(X) = n · (M/N) · (1 − M/N) · (N − n)/(N − 1) = '+n+' × '+N.fmt(info.p,2)+' × '+N.fmt(1-info.p,2)+' × '+(tot-n)+'/'+(tot-1)+' = '+N.fmt(info.variance,4)+'，σ ≈ '+N.fmt(info.sigma,4);
  if($('geoSupportFormula')) $('geoSupportFormula').textContent='X 的取值：k = '+info.dist.map(function(d){ return d.k; }).join(', ')+'；Σ P(X = k) = '+N.fmt(info.sum,4)+'；最可能值 '+info.modeText;
  if($('geoNote')) $('geoNote').textContent='超几何分布刻画不放回抽样：总体 N = '+tot+' 个元素中有 M = '+M+' 个目标元素，不放回抽取 n = '+n+' 个，X 为抽到的目标元素个数；若改为有放回抽样，则 X ~ B('+n+', '+N.fmt(info.p,2)+')。';
}
function hypergeoCsvLines(){
  var info=hypergeoInfo(P.hypergeo), lines=['项目,数值'];
  lines.push('总体容量 N,'+info.N); lines.push('目标元素数 M,'+info.M); lines.push('抽取个数 n,'+info.n); lines.push('选中结果 k,'+info.k); lines.push('概率 P(X = k),'+N.fmt(info.pk,4));
  lines.push('期望 E(X),'+N.fmt(info.mean,4)); lines.push('方差 D(X),'+N.fmt(info.variance,4)); lines.push('最可能值,'+(info.modeKs.length>1?'k = '+info.modeKs.join(' 或 k = '):'k = '+info.modeKs[0]));
  lines.push('分布列,'+info.dist.map(function(d){ return 'P(X='+d.k+')='+N.fmt(d.p,4); }).join('；'));
  return lines;
}
function lensArea(r1,r2,d){
  if(d>=r1+r2) return 0;
  if(d<=Math.abs(r1-r2)){ var rr=Math.min(r1,r2); return Math.PI*rr*rr; }
  var a1=Math.acos(clamp((d*d+r1*r1-r2*r2)/(2*d*r1),-1,1));
  var a2=Math.acos(clamp((d*d+r2*r2-r1*r1)/(2*d*r2),-1,1));
  var tri=0.5*Math.sqrt(Math.max(0,(-d+r1+r2)*(d+r1-r2)*(d-r1+r2)*(d+r1+r2)));
  return r1*r1*a1+r2*r2*a2-tri;
}
function fitLensDistance(r1,r2,target){
  var minD=Math.abs(r1-r2), maxD=r1+r2, maxA=Math.PI*Math.min(r1,r2)*Math.min(r1,r2);
  if(target<=1e-9) return maxD;
  if(target>=maxA-1e-9) return minD;
  var lo=minD, hi=maxD, i=0;
  for(i=0;i<44;i++){
    var mid=(lo+hi)/2;
    if(lensArea(r1,r2,mid)>target) lo=mid; else hi=mid;
  }
  return (lo+hi)/2;
}
function condprobInfo(p){
  var pA=clamp(Number(p.pA),0.05,0.95), pB=clamp(Number(p.pB),0.05,0.95);
  var lo=Math.max(0,pA+pB-1), hi=Math.min(pA,pB), pAB=clamp(Number(p.pAB),lo,hi);
  var onlyA=pA-pAB, onlyB=pB-pAB, union=pA+pB-pAB, outside=1-union;
  var prod=pA*pB, diff=pAB-prod, indep=Math.abs(diff)<=0.005;
  var condBA=pAB/pA, condAB=pAB/pB;
  var rel=indep?'相互独立':(diff>0?'不独立 · 正相关':'不独立 · 负相关');
  var dir=p.dir==='AB'?'AB':'BA';
  return {pA:pA,pB:pB,pAB:pAB,lo:lo,hi:hi,onlyA:onlyA,onlyB:onlyB,union:union,outside:outside,prod:prod,diff:diff,indep:indep,condBA:condBA,condAB:condAB,rel:rel,dir:dir,activeCond:dir==='BA'?condBA:condAB,activeLabel:dir==='BA'?'P(B|A)':'P(A|B)'};
}
function drawCondprob(){
  var cv=$('mathCondprobCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=condprobInfo(P.condprob), narrow=w<560, pad=narrow?12:20;
  clearPaper(ctx,w,h); ctx.save();
  ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.fillStyle=C.ink;
  ctx.font='700 '+(narrow?'11.5px':'13.5px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('条件概率 · 事件 A 与 B 的关系',pad,16);
  ctx.textAlign='right'; ctx.fillStyle=C.condAB;
  ctx.font='700 '+(narrow?'10.5px':'12.5px')+' Consolas,"Microsoft YaHei",monospace';
  ctx.fillText(info.activeLabel+' = '+N.fmt(info.activeCond,4),w-pad,16);
  var topY=narrow?34:44, botY=narrow?h-16:h-24;
  var innerW=w-2*pad, vw=Math.round(innerW*0.44), vh=botY-topY;
  var vx=pad, vy=topY;
  ctx.fillStyle=C.paper; ctx.fillRect(vx,vy,vw,vh);
  ctx.strokeStyle=C.axis; ctx.lineWidth=1; ctx.strokeRect(vx+0.5,vy+0.5,vw-1,vh-1);
  ctx.fillStyle=C.muted; ctx.font='600 '+(narrow?'8.5px':'10px')+' Consolas,"Microsoft YaHei",monospace';
  ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillText('Ω',vx+6,vy+4);
  var rA=Math.sqrt(info.pA/Math.PI), rB=Math.sqrt(info.pB/Math.PI);
  var dRel=fitLensDistance(rA,rB,info.pAB), bboxW=dRel+rA+rB, bboxH=2*Math.max(rA,rB);
  var inset=narrow?10:18;
  var sc=Math.min((vw-2*inset)/bboxW,(vh-2*inset)/bboxH);
  var pxA=rA*sc, pxB=rB*sc, pxD=dRel*sc;
  var boxCx=vx+vw/2, boxCy=vy+vh/2;
  var midX=boxCx-(pxB-pxA)/2, cxA=midX-pxD/2, cxB=midX+pxD/2, cy=boxCy;
  ctx.beginPath(); ctx.arc(cxA,cy,pxA,0,Math.PI*2); ctx.fillStyle=C.condOnly; ctx.fill();
  ctx.beginPath(); ctx.arc(cxB,cy,pxB,0,Math.PI*2); ctx.fillStyle=C.condB; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(cxA,cy,pxA,0,Math.PI*2); ctx.clip();
  ctx.beginPath(); ctx.arc(cxB,cy,pxB,0,Math.PI*2); ctx.fillStyle=C.condAB; ctx.fill(); ctx.restore();
  ctx.lineWidth=info.dir==='BA'?(narrow?2.6:3.2):(narrow?1.5:1.8); ctx.strokeStyle=info.dir==='BA'?C.condHit:C.condA;
  ctx.beginPath(); ctx.arc(cxA,cy,pxA,0,Math.PI*2); ctx.stroke();
  ctx.lineWidth=info.dir==='AB'?(narrow?2.6:3.2):(narrow?1.5:1.8); ctx.strokeStyle=info.dir==='AB'?C.condHit:C.condB;
  ctx.beginPath(); ctx.arc(cxB,cy,pxB,0,Math.PI*2); ctx.stroke();
  function chip(cx,cyy,text,color){
    ctx.font='700 '+(narrow?'9px':'11px')+' Consolas,"Microsoft YaHei",monospace';
    var tw=ctx.measureText(text).width, cw=tw+10, ch=narrow?15:19;
    var x=cx-cw/2, y=cyy-ch/2;
    ctx.fillStyle=C.paper; ctx.fillRect(x,y,cw,ch);
    ctx.strokeStyle=color; ctx.lineWidth=1.2; ctx.strokeRect(x+0.5,y+0.5,cw-1,ch-1);
    ctx.fillStyle=C.ink; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(text,cx,cyy+0.5);
  }
  chip(cxA-Math.min(pxA*0.5,narrow?22:38),cy-Math.min(pxA*0.5,narrow?28:46),'A',C.condA);
  chip(cxB+Math.min(pxB*0.5,narrow?22:38),cy-Math.min(pxB*0.5,narrow?28:46),'B',C.condB);
  var rx=vx+vw+(narrow?10:18), rw=w-pad-rx;
  var y0=topY+(narrow?4:6), rowH=narrow?48:64, bh=narrow?13:18;
  function ratioRow(y,label,ratio,restColor,active){
    ctx.save();
    if(!active) ctx.globalAlpha=0.55;
    ctx.textBaseline='middle';
    ctx.textAlign='left'; ctx.fillStyle=active?C.ink:C.muted;
    ctx.font=(active?'700 ':'600 ')+(narrow?'9px':'11.5px')+' Consolas,"Microsoft YaHei",monospace';
    ctx.fillText(label,rx,y+6);
    ctx.textAlign='right'; ctx.fillStyle=C.condAB;
    ctx.font='700 '+(narrow?'8.8px':'11px')+' Consolas,"Microsoft YaHei",monospace';
    ctx.fillText(N.fmt(ratio,4)+'（'+N.fmt(ratio*100,2)+'%）',rx+rw,y+6);
    var by=y+(narrow?16:22);
    ctx.fillStyle=restColor; ctx.fillRect(rx,by,rw,bh);
    ctx.fillStyle=C.condAB; ctx.fillRect(rx,by,Math.max(0,Math.min(rw,rw*ratio)),bh);
    ctx.strokeStyle=C.grid; ctx.lineWidth=1; ctx.strokeRect(rx+0.5,by+0.5,rw-1,bh-1);
    if(active){ ctx.strokeStyle=C.condHit; ctx.lineWidth=narrow?2:2.4; ctx.strokeRect(rx+0.5,by+0.5,rw-1,bh-1); }
    ctx.restore();
  }
  ratioRow(y0,'P(B|A)',info.condBA,C.condOnly,info.dir==='BA');
  ratioRow(y0+rowH,'P(A|B)',info.condAB,C.condB,info.dir==='AB');
  var boxY=y0+rowH*2+(narrow?2:8), boxH=narrow?42:52;
  ctx.fillStyle=C.paper; ctx.fillRect(rx,boxY,rw,boxH);
  ctx.strokeStyle=info.indep?C.condHit:C.condB; ctx.lineWidth=1.4; ctx.strokeRect(rx+0.5,boxY+0.5,rw-1,boxH-1);
  ctx.fillStyle=info.indep?C.condHit:C.condB; ctx.fillRect(rx,boxY,narrow?3:4,boxH);
  ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillStyle=C.ink;
  ctx.font='600 '+(narrow?'8.2px':'10.5px')+' Consolas,"Microsoft YaHei",monospace';
  ctx.fillText('P(AB) = '+N.fmt(info.pAB,2)+'；P(A)P(B) = '+N.fmt(info.prod,4),rx+(narrow?7:10),boxY+(narrow?14:18));
  ctx.font='700 '+(narrow?'8.8px':'11.5px')+' "Microsoft YaHei",sans-serif';
  ctx.fillStyle=info.indep?C.condHit:C.condB;
  ctx.fillText(info.rel,rx+(narrow?7:10),boxY+(narrow?29:36));
  var uy=boxY+boxH+(narrow?12:20);
  ctx.textAlign='left'; ctx.fillStyle=C.muted;
  ctx.font='600 '+(narrow?'8.6px':'10.5px')+' Consolas,"Microsoft YaHei",monospace';
  ctx.fillText('P(A∪B) = '+N.fmt(info.union,4),rx,uy);
  state.condGeom={w:w,h:h,venn:{x:vx,y:vy,w:vw,h:vh},splitX:midX};
  ctx.restore();
  syncCondprobUI();
}
function syncCondprobUI(){
  var info=condprobInfo(P.condprob);
  if($('condPA')) $('condPA').value=info.pA;
  if($('condPB')) $('condPB').value=info.pB;
  if($('condPAB')){ $('condPAB').min=info.lo; $('condPAB').max=info.hi; $('condPAB').value=info.pAB; }
  if($('condPALbl')) $('condPALbl').textContent='P(A) = '+N.fmt(info.pA,2);
  if($('condPBLbl')) $('condPBLbl').textContent='P(B) = '+N.fmt(info.pB,2);
  if($('condPABLbl')) $('condPABLbl').textContent='P(A∩B) = '+N.fmt(info.pAB,2);
  if($('condPill')) $('condPill').textContent=info.activeLabel+' = '+N.fmt(info.activeCond,4);
  if($('condBAMetric')) $('condBAMetric').textContent='P(B|A) = '+N.fmt(info.condBA,4);
  if($('condABMetric')) $('condABMetric').textContent='P(A|B) = '+N.fmt(info.condAB,4);
  if($('condUnionMetric')) $('condUnionMetric').textContent='P(A∪B) = '+N.fmt(info.union,4);
  if($('condIndepMetric')) $('condIndepMetric').textContent=info.rel;
  if($('condDefFormula')) $('condDefFormula').textContent='P(B|A) = P(A∩B) / P(A) = '+N.fmt(info.pAB,2)+' / '+N.fmt(info.pA,2)+' = '+N.fmt(info.condBA,4)+'；P(A|B) = P(A∩B) / P(B) = '+N.fmt(info.pAB,2)+' / '+N.fmt(info.pB,2)+' = '+N.fmt(info.condAB,4);
  if($('condMulFormula')) $('condMulFormula').textContent='P(A∩B) = P(A) · P(B|A) = '+N.fmt(info.pA,2)+' × '+N.fmt(info.condBA,4)+' = '+N.fmt(info.pA*info.condBA,4)+'；P(A∩B) = P(B) · P(A|B) = '+N.fmt(info.pB,2)+' × '+N.fmt(info.condAB,4)+' = '+N.fmt(info.pB*info.condAB,4);
  if($('condIndepFormula')) $('condIndepFormula').textContent='P(A)P(B) = '+N.fmt(info.pA,2)+' × '+N.fmt(info.pB,2)+' = '+N.fmt(info.prod,4)+'，P(A∩B) = '+N.fmt(info.pAB,2)+'；P(A∩B) = P(A)P(B) ⇔ A 与 B 相互独立，此时 P(B|A) = P(B)';
  if($('condUnionFormula')) $('condUnionFormula').textContent='P(A∪B) = P(A) + P(B) − P(A∩B) = '+N.fmt(info.pA,2)+' + '+N.fmt(info.pB,2)+' − '+N.fmt(info.pAB,2)+' = '+N.fmt(info.union,4)+'；A∪B 外部概率 = '+N.fmt(info.outside,4);
  if($('condNote')) $('condNote').textContent='P(A) = '+N.fmt(info.pA,2)+'，P(B) = '+N.fmt(info.pB,2)+'，P(A∩B) = '+N.fmt(info.pAB,2)+'：在 A 已发生的条件下 B 发生的概率 P(B|A) = '+N.fmt(info.condBA,4)+'，在 B 已发生的条件下 A 发生的概率 P(A|B) = '+N.fmt(info.condAB,4)+'；当前'+info.rel+'。互斥（P(AB)=0）与独立是不同概念，点击画布左侧 A 区域或右侧 B 区域可切换条件概率视角。';
  $$('.math-cond-dir').forEach(function(b){
    var on=b.getAttribute('data-dir')===info.dir;
    b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
  });
}
function condprobCsvLines(){
  var info=condprobInfo(P.condprob);
  return [
    ['项目','数值'],
    ['模块','条件概率与事件独立性'],
    ['视角',info.activeLabel],
    ['P(A)',N.fmt(info.pA,4)],
    ['P(B)',N.fmt(info.pB,4)],
    ['P(A∩B)',N.fmt(info.pAB,4)],
    ['仅 A',N.fmt(info.onlyA,4)],
    ['仅 B',N.fmt(info.onlyB,4)],
    ['P(B|A)',N.fmt(info.condBA,4)],
    ['P(A|B)',N.fmt(info.condAB,4)],
    ['P(A)P(B)',N.fmt(info.prod,4)],
    ['P(A∪B)',N.fmt(info.union,4)],
    ['关系',info.rel]
  ];
}
function bayesInfo(p){
  var prior=clamp(Number(p.prior),0.01,0.6), sens=clamp(Number(p.sens),0.5,0.99), fpr=clamp(Number(p.fpr),0.01,0.5);
  var noA=1-prior, tp=sens*prior, fn=(1-sens)*prior, fp=fpr*noA, tn=(1-fpr)*noA;
  var pB=tp+fp, post=pB>0?tp/pB:0, postNeg=pB>0?fp/pB:0, lr=sens/fpr;
  var tpN=Math.round(tp*100), fnN=Math.round(fn*100), fpN=Math.round(fp*100), tnN=100-tpN-fnN-fpN;
  if(tnN<0){ if(tpN>=fpN&&tpN>=fnN) tpN+=tnN; else if(fpN>=fnN) fpN+=tnN; else fnN+=tnN; tnN=0; }
  var focus=p.focus==='fp'?'fp':'tp';
  return {prior:prior,sens:sens,fpr:fpr,noA:noA,tp:tp,fn:fn,fp:fp,tn:tn,pB:pB,post:post,postNeg:postNeg,lr:lr,tpN:tpN,fnN:fnN,fpN:fpN,tnN:tnN,focus:focus};
}
function drawBayes(){
  var cv=$('mathBayesCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=bayesInfo(P.bayes), narrow=w<560, pad=narrow?12:20;
  clearPaper(ctx,w,h); ctx.save();
  var isTp=info.focus==='tp';
  ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.fillStyle=C.ink;
  ctx.font='700 '+(narrow?'11.5px':'13.5px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('全概率公式与贝叶斯公式 · 筛查',pad,16);
  ctx.textAlign='right'; ctx.fillStyle=isTp?C.bayesPost:C.bayesFalse;
  ctx.font='700 '+(narrow?'10.5px':'12.5px')+' Consolas,"Microsoft YaHei",monospace';
  ctx.fillText((isTp?'P(A|B) = ':'P(Aᶜ|B) = ')+N.fmt((isTp?info.post:info.postNeg)*100,2)+'%',w-pad,16);
  var topY=narrow?32:44, botY=narrow?h-22:h-24;
  var innerW=w-2*pad, gap=narrow?2:3;
  var areaW=Math.round(innerW*(narrow?0.42:0.4));
  var gridMaxH=narrow?Math.max(60,(botY-topY)*0.56):Math.max(120,botY-topY-58);
  var cell=Math.max(6,Math.min(Math.floor((areaW-9*gap)/10),Math.floor(gridMaxH/10),narrow?14:22));
  var gridW=10*cell+9*gap, gridH=gridW, gridX=pad, gridY=topY;
  var seq=[], i=0;
  for(i=0;i<info.tpN;i++) seq.push('tp');
  for(i=0;i<info.fnN;i++) seq.push('fn');
  for(i=0;i<info.fpN;i++) seq.push('fp');
  for(i=0;i<info.tnN;i++) seq.push('tn');
  while(seq.length<100) seq.push('tn');
  var idx=0, rr=0, cc=0;
  for(rr=0;rr<10;rr++){
    for(cc=0;cc<10;cc++){
      var st=seq[idx]||'tn'; idx++;
      var x=gridX+cc*(cell+gap), y=gridY+rr*(cell+gap);
      ctx.fillStyle=st==='tp'?C.bayesPost:(st==='fp'?C.bayesFalse:(st==='fn'?C.bayesNeg:C.paper));
      ctx.fillRect(x,y,cell,cell);
      if(st==='tn'){ ctx.strokeStyle=C.grid; ctx.lineWidth=1; ctx.strokeRect(x+0.5,y+0.5,cell-1,cell-1); }
    }
  }
  var rx=narrow?gridX+gridW+10:gridX+gridW+Math.max(18,Math.round(innerW*0.04));
  var rw=w-pad-rx;
  var rowGap=narrow?34:58, barH=narrow?12:18, barOff=narrow?10:15;
  var y1=topY+2, y2=y1+rowGap, y3=y2+rowGap;
  function rowLabel(y,left,right,color){
    ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillStyle=C.ink;
    ctx.font='600 '+(narrow?'8.8px':'11px')+' "Microsoft YaHei",sans-serif';
    ctx.fillText(left,rx,y);
    ctx.textAlign='right'; ctx.fillStyle=color;
    ctx.font='700 '+(narrow?'9px':'11.5px')+' Consolas,"Microsoft YaHei",monospace';
    ctx.fillText(right,rx+rw,y);
  }
  function drawBar(y,segs,highlight){
    var acc=0, k=0;
    ctx.fillStyle=C.paper; ctx.fillRect(rx,y,rw,barH);
    for(k=0;k<segs.length;k++){
      var s=segs[k], sw=Math.max(0,Math.min(1,s.v))*rw, sx=rx+acc;
      if(sw>0){ ctx.fillStyle=s.c; ctx.fillRect(sx,y,sw,barH); }
      acc+=sw;
    }
    ctx.strokeStyle=C.grid; ctx.lineWidth=1; ctx.strokeRect(rx+0.5,y+0.5,rw-1,barH-1);
    if(highlight && highlight.v>0){
      var hx=rx+rw*highlight.from, hw=Math.max(2,rw*highlight.v);
      ctx.strokeStyle=C.condHit; ctx.lineWidth=narrow?1.8:2.2;
      ctx.strokeRect(hx+0.5,y+0.5,Math.max(1,Math.min(rw-(hx-rx),hw)-1),barH-1);
    }
  }
  rowLabel(y1,'先验 P(A)',N.fmt(info.prior*100,2)+'%',C.bayesPrior);
  drawBar(y1+barOff,[{v:info.prior,c:C.bayesPrior},{v:info.noA,c:C.condOnly}],null);
  rowLabel(y2,'全概率 P(B)',N.fmt(info.pB*100,2)+'%',C.bayesFalse);
  drawBar(y2+barOff,[{v:info.tp,c:C.bayesPost},{v:info.fp,c:C.bayesFalse},{v:Math.max(0,1-info.pB),c:C.grid}],null);
  rowLabel(y3,isTp?'后验 P(A|B)':'后验 P(Aᶜ|B)',N.fmt((isTp?info.post:info.postNeg)*100,2)+'%',isTp?C.bayesPost:C.bayesFalse);
  var bar3Y=y3+barOff;
  drawBar(bar3Y,[{v:info.post,c:C.bayesPost},{v:info.postNeg,c:C.bayesFalse}],isTp?{from:0,v:info.post}:{from:info.post,v:info.postNeg});
  var legX=pad, legY=gridY+gridH+(narrow?12:14), legW=narrow?innerW:gridW;
  var colW=legW/2, legRowH=narrow?17:21, focusRects=[];
  var items=[
    {key:'tp',label:'真阳性 '+info.tpN,color:C.bayesPost},
    {key:'fp',label:'假阳性 '+info.fpN,color:C.bayesFalse},
    {key:'fn',label:'假阴性 '+info.fnN,color:C.bayesNeg},
    {key:'tn',label:'真阴性 '+info.tnN,color:C.paper,border:true}
  ];
  var li=0;
  for(li=0;li<items.length;li++){
    var it=items[li], lx=legX+(li%2)*colW, ly=legY+Math.floor(li/2)*legRowH, sw=narrow?8:10;
    ctx.fillStyle=it.color; ctx.fillRect(lx,ly,sw,sw);
    if(it.border){ ctx.strokeStyle=C.grid; ctx.lineWidth=1; ctx.strokeRect(lx+0.5,ly+0.5,sw-1,sw-1); }
    ctx.fillStyle=C.ink; ctx.textAlign='left'; ctx.textBaseline='middle';
    ctx.font='600 '+(narrow?'8.6px':'10.5px')+' "Microsoft YaHei",sans-serif';
    ctx.fillText(it.label,lx+sw+5,ly+sw/2+0.5);
    if(it.key==='tp'||it.key==='fp'){
      focusRects.push({key:it.key,x:lx-4,y:ly-4,w:colW-6,h:legRowH-1});
      if(info.focus===it.key){ ctx.strokeStyle=C.condHit; ctx.lineWidth=1.6; ctx.strokeRect(lx-2.5,ly-2.5,colW-10,sw+5); }
    }
  }
  ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillStyle=C.muted;
  ctx.font='600 '+(narrow?'8.4px':'10px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('每格 ≈ 1 人 · 点击真阳性 / 假阳性图例切换后验视角',pad,h-10);
  state.bayesGeom={w:w,h:h,focusRects:focusRects,bar3:{x:rx,y:bar3Y,w:rw,h:barH,split:rx+rw*info.post}};
  ctx.restore();
  syncBayesUI();
}
function syncBayesUI(){
  var info=bayesInfo(P.bayes), isTp=info.focus==='tp';
  if($('bayesPrior')) $('bayesPrior').value=info.prior;
  if($('bayesSens')) $('bayesSens').value=info.sens;
  if($('bayesFpr')) $('bayesFpr').value=info.fpr;
  if($('bayesPriorLbl')) $('bayesPriorLbl').textContent='P(A) = '+N.fmt(info.prior,2);
  if($('bayesSensLbl')) $('bayesSensLbl').textContent='P(B|A) = '+N.fmt(info.sens,2);
  if($('bayesFprLbl')) $('bayesFprLbl').textContent='P(B|Aᶜ) = '+N.fmt(info.fpr,2);
  if($('bayesPill')) $('bayesPill').textContent=(isTp?'P(A|B) = ':'P(Aᶜ|B) = ')+N.fmt((isTp?info.post:info.postNeg)*100,2)+'%';
  if($('bayesPriorMetric')) $('bayesPriorMetric').textContent='P(A) = '+N.fmt(info.prior*100,2)+'%';
  if($('bayesTotalMetric')) $('bayesTotalMetric').textContent='P(B) = '+N.fmt(info.pB*100,2)+'%';
  if($('bayesPostMetric')) $('bayesPostMetric').textContent='P(A|B) = '+N.fmt(info.post*100,2)+'%';
  if($('bayesFalseMetric')) $('bayesFalseMetric').textContent='P(Aᶜ|B) = '+N.fmt(info.postNeg*100,2)+'%';
  if($('bayesTotalFormula')) $('bayesTotalFormula').textContent='P(B) = P(B|A)P(A) + P(B|Aᶜ)P(Aᶜ) = '+N.fmt(info.sens,2)+' × '+N.fmt(info.prior,2)+' + '+N.fmt(info.fpr,2)+' × '+N.fmt(info.noA,2)+' = '+N.fmt(info.tp,4)+' + '+N.fmt(info.fp,4)+' = '+N.fmt(info.pB,4);
  if($('bayesPostFormula')) $('bayesPostFormula').textContent='P(A|B) = P(B|A)P(A) / P(B) = '+N.fmt(info.tp,4)+' / '+N.fmt(info.pB,4)+' ≈ '+N.fmt(info.post,4)+'（'+N.fmt(info.post*100,2)+'%）';
  if($('bayesFalseFormula')) $('bayesFalseFormula').textContent='P(Aᶜ|B) = P(B|Aᶜ)P(Aᶜ) / P(B) = '+N.fmt(info.fp,4)+' / '+N.fmt(info.pB,4)+' ≈ '+N.fmt(info.postNeg,4)+'（'+N.fmt(info.postNeg*100,2)+'%）';
  if($('bayesLrFormula')) $('bayesLrFormula').textContent='LR⁺ = P(B|A) / P(B|Aᶜ) = '+N.fmt(info.sens,2)+' / '+N.fmt(info.fpr,2)+' = '+N.fmt(info.lr,2)+'；先验优势 = '+N.fmt(info.prior,2)+' / '+N.fmt(info.noA,2)+' = '+N.fmt(info.prior/info.noA,4)+'，后验优势 = '+N.fmt(info.post/info.postNeg,4);
  if($('bayesNote')) $('bayesNote').textContent='先验 P(A) = '+N.fmt(info.prior*100,2)+'%：每 100 人约 '+info.tpN+' 人真阳性、'+info.fnN+' 人假阴性、'+info.fpN+' 人假阳性、'+info.tnN+' 人真阴性；全概率 P(B) = '+N.fmt(info.pB*100,2)+'%，阳性者中真阳性占 '+N.fmt(info.post*100,2)+'%、假阳性占 '+N.fmt(info.postNeg*100,2)+'%，所以 P(A|B) = '+N.fmt(info.post*100,2)+'%。阳性似然比 LR⁺ = '+N.fmt(info.lr,2)+'，先验概率越低，假阳性对后验的稀释越明显。';
  $$('.math-bayes-focus').forEach(function(b){
    var on=b.getAttribute('data-focus')===info.focus;
    b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
  });
}
function bayesCsvLines(){
  var info=bayesInfo(P.bayes);
  return [
    ['项目','数值'],
    ['模块','全概率公式与贝叶斯公式'],
    ['视角',info.focus==='tp'?'P(A|B)':'P(Aᶜ|B)'],
    ['先验 P(A)',N.fmt(info.prior,4)],
    ['灵敏度 P(B|A)',N.fmt(info.sens,4)],
    ['假阳性率 P(B|Aᶜ)',N.fmt(info.fpr,4)],
    ['全概率 P(B)',N.fmt(info.pB,4)],
    ['真阳性 P(A∩B)',N.fmt(info.tp,4)],
    ['假阴性 P(Aᶜ∩Bᶜ)',N.fmt(info.fn,4)],
    ['假阳性 P(Aᶜ∩B)',N.fmt(info.fp,4)],
    ['真阴性 P(Aᶜ∩Bᶜ)',N.fmt(info.tn,4)],
    ['后验 P(A|B)',N.fmt(info.post,4)],
    ['后验 P(Aᶜ|B)',N.fmt(info.postNeg,4)],
    ['阳性似然比 LR+',N.fmt(info.lr,4)],
    ['每 100 人约',info.tpN+' 真阳性 / '+info.fpN+' 假阳性 / '+info.fnN+' 假阴性 / '+info.tnN+' 真阴性']
  ];
}
function expLogInfo(p){
  var a=clamp(Number(p.a),0.2,3), x0=clamp(Number(p.x0),-1.5,1.5);
  var degenerate=Math.abs(a-1)<1e-9, mode=degenerate?'const':(a>1?'inc':'dec');
  var y0=degenerate?1:Math.pow(a,x0);
  var lx=(!degenerate&&x0>0)?Math.log(x0)/Math.log(a):null;
  var R=clamp(Math.ceil(Math.max(3,y0*1.12,Math.abs(x0)*1.12)*2)/2,3,13);
  return {a:a,x0:x0,degenerate:degenerate,mode:mode,y0:y0,lx:lx,R:R};
}
function dotPoint(ctx,x,y,color,r){
  ctx.fillStyle=C.paper; ctx.beginPath(); ctx.arc(x,y,r+2.2,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
}
function drawExplog(){
  var cv=$('mathExplogCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=expLogInfo(P.explog), R=info.R, a=info.a, x0=info.x0, y0=info.y0;
  var map=mapEqual(w,h,-R,R,-R,R,36);
  var step=R<=4?1:(R<=8?2:(R<=11?3:4));
  drawAxes(ctx,w,h,map,{step:step,xLabel:'x',yLabel:'y'});
  clipPlot(ctx,w,h,36,function(){
    var px, py, xw, yw, started, i;
    ctx.save();
    ctx.setLineDash([6,5]); ctx.strokeStyle=C.explogMirror; ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.moveTo(map.x(-R),map.y(-R)); ctx.lineTo(map.x(R),map.y(R)); ctx.stroke();
    ctx.setLineDash([]);
    if(info.degenerate){
      ctx.strokeStyle=C.explogExp; ctx.lineWidth=2.6;
      ctx.beginPath(); ctx.moveTo(36,map.y(1)); ctx.lineTo(w-36,map.y(1)); ctx.stroke();
    }else{
      ctx.strokeStyle=C.explogExp; ctx.lineWidth=2.6;
      ctx.beginPath(); started=false;
      for(px=36;px<=w-36;px+=2){
        xw=(px-w/2)/map.s; yw=Math.pow(a,xw); py=map.y(yw);
        if(py<20||py>h-20){ started=false; continue; }
        if(!started){ ctx.moveTo(px,py); started=true; } else ctx.lineTo(px,py);
      }
      ctx.stroke();
      ctx.strokeStyle=C.explogLog; ctx.lineWidth=2.6;
      ctx.beginPath(); started=false;
      for(i=0;i<=480;i++){
        yw=-R+i/480*2*R; xw=Math.pow(a,yw); px=map.x(xw);
        if(px<20||px>w-20){ started=false; continue; }
        py=map.y(yw);
        if(!started){ ctx.moveTo(px,py); started=true; } else ctx.lineTo(px,py);
      }
      ctx.stroke();
    }
    var fx0=map.x(0), fy1=map.y(1);
    dotPoint(ctx,fx0,fy1,C.explogExp,3.8); softLabel(ctx,'(0, 1)',fx0+8,fy1-12,C.explogExp,'left');
    if(!info.degenerate){
      var fx1=map.x(1), fy0=map.y(0);
      dotPoint(ctx,fx1,fy0,C.explogLog,3.8); softLabel(ctx,'(1, 0)',fx1+8,fy0+14,C.explogLog,'left');
      var px0=map.x(x0), py0=map.y(y0), pmx=map.x(y0), pmy=map.y(x0);
      ctx.setLineDash([4,4]); ctx.strokeStyle=C.feature2; ctx.lineWidth=1.4;
      ctx.beginPath(); ctx.moveTo(px0,py0); ctx.lineTo(pmx,pmy); ctx.stroke();
      ctx.setLineDash([]);
      dotPoint(ctx,(px0+pmx)/2,(py0+pmy)/2,C.explogMirror,3.2);
      dotPoint(ctx,px0,py0,C.explogPoint,4.6);
      softLabel(ctx,'P'+N.coord(x0,y0,2),px0+(x0>=0?10:-10),py0-14,C.explogPoint,x0>=0?'left':'right');
      dotPoint(ctx,pmx,pmy,C.explogMirror,4.6);
      softLabel(ctx,'P′'+N.coord(y0,x0,2),pmx+10,pmy+16,C.explogMirror,'left');
    }
    softLabel(ctx,'y = x',map.x(-R*0.62),map.y(-R*0.62)-12,C.explogMirror,'left');
    ctx.restore();
  });
  ctx.save();
  ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillStyle=C.ink;
  ctx.font='700 '+(w<560?'12px':'13.5px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('指数函数与对数函数 · 关于 y = x 对称',16,16);
  ctx.textAlign='right';
  ctx.fillStyle=info.degenerate?C.muted:(info.mode==='inc'?C.explogExp:C.explogLog);
  ctx.font='700 '+(w<560?'10.5px':'12.5px')+' Consolas,"Microsoft YaHei",monospace';
  ctx.fillText(info.degenerate?'a = 1.0 · log_a x 无定义':('a = '+N.fmt(a,1)+' · '+(info.mode==='inc'?'增函数':'减函数')),w-16,16);
  ctx.textAlign='left'; ctx.fillStyle=C.muted;
  ctx.font='600 '+(w<560?'9.5px':'11px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('点击 / 拖动画布选择 x₀（−1.5 ~ 1.5）· y = aˣ 蓝，y = log_a x 朱红',16,h-11);
  ctx.restore();
  state.explogGeom={w:w,h:h,s:map.s};
  syncExplogUI();
}
function syncExplogUI(){
  var info=expLogInfo(P.explog), a=info.a, x0=info.x0;
  if($('explogA')) $('explogA').value=a;
  if($('explogX')) $('explogX').value=x0;
  if($('explogALbl')) $('explogALbl').textContent='a = '+N.fmt(a,1);
  if($('explogXLbl')) $('explogXLbl').textContent='x₀ = '+N.fmt(x0,1);
  var trend=info.degenerate?'a = 1：y = 1ˣ = 1 为常函数，log_a x 无定义':(info.mode==='inc'?'a > 1：y = aˣ 与 y = log_a x 在各自定义域上均单调递增':'0 < a < 1：y = aˣ 与 y = log_a x 在各自定义域上均单调递减');
  if($('explogPill')) $('explogPill').textContent=info.degenerate?'a = 1（退化）':(info.mode==='inc'?'a > 1 · 增函数':'0 < a < 1 · 减函数');
  if($('explogBaseMetric')) $('explogBaseMetric').textContent='a = '+N.fmt(a,1)+'（'+(info.degenerate?'常函数':info.mode==='inc'?'增函数':'减函数')+'）';
  if($('explogYMetric')) $('explogYMetric').textContent='a^x₀ = '+N.fmt(info.y0,4);
  if($('explogLogMetric')) $('explogLogMetric').textContent=info.degenerate?'log_a x₀ 无定义':(info.lx===null?'x₀ ≤ 0，无定义':'log_a x₀ = '+N.fmt(info.lx,4));
  if($('explogMirrorMetric')) $('explogMirrorMetric').textContent=info.degenerate?'—':'P′'+N.coord(info.y0,x0,2);
  if($('explogEqFormula')) $('explogEqFormula').textContent='y = aˣ（a = '+N.fmt(a,1)+'）与 y = log_a x（a = '+N.fmt(a,1)+'，x > 0）：底数 a > 0 且 a ≠ 1，两函数互为反函数，图像关于直线 y = x 对称。';
  if($('explogPointFormula')) $('explogPointFormula').textContent=info.degenerate?'a = 1 时 y = 1ˣ = 1，图像为水平直线 y = 1，不满足指数函数底数 a > 0 且 a ≠ 1 的标准形态。':'指数函数过定点 (0, 1)：a⁰ = 1；对数函数过定点 (1, 0)：log_a 1 = 0。x₀ = '+N.fmt(x0,2)+' 时 P'+N.coord(x0,info.y0,4)+'，关于 y = x 的对称点 P′'+N.coord(info.y0,x0,4)+' 落在 y = log_a x 上。';
  if($('explogLogFormula')) $('explogLogFormula').textContent=info.degenerate?'a = 1 不满足对数函数底数条件 a > 0 且 a ≠ 1，因此 log_a x 无定义。':(info.lx===null?'x₀ = '+N.fmt(x0,1)+' ≤ 0：log_a x₀ 无定义（对数函数定义域为 (0, +∞)）；但 log_a(a^x₀) = x₀ = '+N.fmt(x0,2)+' 仍成立。':'log_a x₀ = ln x₀ / ln a = ln '+N.fmt(x0,2)+' / ln '+N.fmt(a,1)+' ≈ '+N.fmt(info.lx,4)+'；且 log_a(a^x₀) = x₀ = '+N.fmt(x0,2)+'。');
  if($('explogInvFormula')) $('explogInvFormula').textContent='反函数关系：log_a(aˣ) = x（x ∈ ℝ），a^(log_a x) = x（x > 0）；图像上点 (x, aˣ) 与 (aˣ, x) 关于直线 y = x 对称。';
  if($('explogNote')) $('explogNote').textContent=trend+'。x₀ = '+N.fmt(x0,2)+'：a^x₀ = '+N.fmt(info.y0,4)+'，对称点 P′'+N.coord(info.y0,x0,2)+'；'+(info.degenerate?'对数函数无定义。':(info.lx===null?'log_a x₀ 无定义（x₀ ≤ 0）。':'log_a x₀ = '+N.fmt(info.lx,4)+'。'))+'当前视窗范围 [−'+N.fmt(info.R,1)+', '+N.fmt(info.R,1)+']（等比例坐标）。';
}
function explogCsvLines(){
  var info=expLogInfo(P.explog);
  return [
    ['项目','数值'],
    ['模块','指数函数与对数函数'],
    ['底数 a',N.fmt(info.a,2)],
    ['类型',info.degenerate?'a = 1 退化（对数无定义）':(info.mode==='inc'?'a > 1 增函数':'0 < a < 1 减函数')],
    ['单调性',info.degenerate?'常函数':(info.mode==='inc'?'在定义域上单调递增':'在定义域上单调递减')],
    ['自变量 x₀',N.fmt(info.x0,2)],
    ['a^x₀',N.fmt(info.y0,4)],
    ['log_a x₀',info.degenerate?'无定义':(info.lx===null?'无定义（x₀ ≤ 0）':N.fmt(info.lx,4))],
    ['对称点 P′',info.degenerate?'—':'('+N.fmt(info.y0,4)+', '+N.fmt(info.x0,2)+')'],
    ['指数函数定点','(0, 1)'],
    ['对数函数定点','(1, 0)'],
    ['对称关系','图像关于直线 y = x 对称'],
    ['反函数关系','log_a(a^x) = x（x ∈ R），a^(log_a x) = x（x > 0）'],
    ['视窗半径 R',N.fmt(info.R,1)]
  ];
}
function fmtZ(re,im,d){
  d=d==null?2:d;
  var eps=Math.pow(10,-(d+1));
  if(Math.abs(re)<eps) re=0; if(Math.abs(im)<eps) im=0;
  if(im===0) return N.trim(re,d);
  var av=N.trim(Math.abs(im),d), suf=(Math.abs(Math.abs(im)-1)<eps?'':av)+'i';
  if(re===0) return (im<0?'−':'')+suf;
  return N.trim(re,d)+(im<0?' − ':' + ')+suf;
}
function complexInfo(p){
  var a=clamp(Number(p.a),-4,4), b=clamp(Number(p.b),-4,4), c=clamp(Number(p.c),-4,4), d=clamp(Number(p.d),-4,4);
  var mode=p.mode==='div'?'div':'mul';
  var mz=Math.sqrt(a*a+b*b), mw=Math.sqrt(c*c+d*d), wZero=mw<1e-9;
  var az=mz>1e-9?(Math.atan2(b,a)*180/Math.PI+360)%360:null;
  var aw=mw>1e-9?(Math.atan2(d,c)*180/Math.PI+360)%360:null;
  var res=null;
  if(mode==='mul') res={re:a*c-b*d,im:a*d+b*c};
  else if(!wZero) res={re:(a*c+b*d)/(mw*mw),im:(b*c-a*d)/(mw*mw)};
  var mr=res?Math.sqrt(res.re*res.re+res.im*res.im):null;
  var ar=(res&&mr>1e-9)?(Math.atan2(res.im,res.re)*180/Math.PI+360)%360:null;
  var R=clamp(Math.ceil(Math.max(4.5,mz,mw,mr||0)*1.12),5,16);
  var step=R<=6?1:(R<=10?2:4);
  var angleSum=(az!==null&&aw!==null)?(az+aw)%360:null;
  var angleDiff=(az!==null&&aw!==null)?((az-aw)%360+360)%360:null;
  return {a:a,b:b,c:c,d:d,mode:mode,mz:mz,mw:mw,wZero:wZero,az:az,aw:aw,res:res,mr:mr,ar:ar,conjRe:a,conjIm:-b,conjProd:a*a+b*b,R:R,step:step,angleSum:angleSum,angleDiff:angleDiff};
}
function complexResName(info){ return info.mode==='mul'?'z·w':'z÷w'; }
function drawComplex(){
  var cv=$('mathComplexCanvas'); if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv), ctx=cv.getContext('2d'), w=size.w, h=size.h;
  var info=complexInfo(P.complex), R=info.R, a=info.a, b=info.b, c=info.c, d=info.d;
  var map=mapEqual(w,h,-R,R,-R,R,38), ox=map.x(0), oy=map.y(0);
  var zx=map.x(a), zy=map.y(b), wx=map.x(c), wy=map.y(d);
  var xSpan=map.xr[1]-map.xr[0], tickStep=xSpan>24?Math.ceil(xSpan/10):(xSpan>11?2:1);
  drawAxes(ctx,w,h,map,{step:tickStep,xLabel:'Re',yLabel:'Im'});
  clipPlot(ctx,w,h,38,function(){
    ctx.save();
    ctx.setLineDash([5,4]); ctx.strokeStyle=C.complexUnit; ctx.lineWidth=1.3;
    ctx.beginPath(); ctx.arc(ox,oy,map.s,0,Math.PI*2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle=C.complexUnit; ctx.textAlign='right'; ctx.textBaseline='middle';
    ctx.font='600 10.5px "Microsoft YaHei",sans-serif';
    ctx.fillText('单位圆 |z| = 1',ox-map.s*0.72-6,oy-map.s*0.72-8);
    if(a!==0&&b!==0){
      ctx.setLineDash([3,3]); ctx.strokeStyle=C.muted; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(zx,map.y(0)); ctx.lineTo(zx,zy); ctx.lineTo(map.x(0),zy); ctx.stroke();
      ctx.setLineDash([]);
    }
    if(b!==0) arrow(ctx,ox,oy,map.x(info.conjRe),map.y(info.conjIm),C.complexConj,1.8,[5,4]);
    else dotPoint(ctx,map.x(info.conjRe),map.y(info.conjIm),C.complexConj,4);
    if(info.mw>1e-9) arrow(ctx,ox,oy,wx,wy,C.complexW,2.4); else dotPoint(ctx,ox,oy,C.complexW,4);
    if(info.res&&info.mr>1e-9) arrow(ctx,ox,oy,map.x(info.res.re),map.y(info.res.im),C.complexRes,2.8);
    else if(info.res) dotPoint(ctx,ox,oy,C.complexRes,4);
    if(info.mz>1e-9) arrow(ctx,ox,oy,zx,zy,C.complexZ,3);
    if(info.az!==null&&info.az>0.01){
      var rArc=Math.min(info.mz*map.s*0.5,Math.max(34,map.s*1.1));
      ctx.strokeStyle=C.complexArg; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(ox,oy,rArc,0,-info.az*Math.PI/180,true); ctx.stroke();
      var mid=info.az*Math.PI/360, lx=ox+Math.cos(mid)*(rArc+20), ly=oy-Math.sin(mid)*(rArc+20);
      softLabel(ctx,'arg z = '+N.fmt(info.az,1)+'°',lx,ly,C.complexArg,'center');
    }
    ctx.strokeStyle=C.complexZ; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.arc(zx,zy,9,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle=C.complexW; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.arc(wx,wy,9,0,Math.PI*2); ctx.stroke();
    dotPoint(ctx,zx,zy,C.complexZ,4.8);
    dotPoint(ctx,wx,wy,C.complexW,4.4);
    dotPoint(ctx,map.x(info.conjRe),map.y(info.conjIm),C.complexConj,3.8);
    if(info.res&&info.mr>1e-9) dotPoint(ctx,map.x(info.res.re),map.y(info.res.im),C.complexRes,4.8);
    softLabel(ctx,'z = '+fmtZ(a,b,2),zx+(a>=0?12:-12),zy-14,C.complexZ,a>=0?'left':'right');
    var wNear=Math.sqrt((zx-wx)*(zx-wx)+(zy-wy)*(zy-wy))<30;
    softLabel(ctx,'w = '+fmtZ(c,d,2),wx+(c>=0?12:-12),wy+(wNear?16:-14),C.complexW,c>=0?'left':'right');
    var cxs=map.x(info.conjRe), cys=map.y(info.conjIm);
    softLabel(ctx,'z̄ = '+fmtZ(info.conjRe,info.conjIm,2),cxs+12,cys+16,C.complexConj,'left');
    if(info.res){
      var rx=map.x(info.res.re), ry=map.y(info.res.im);
      if(info.mr>1e-9){
        var ux=info.res.re/info.mr, uy=info.res.im/info.mr;
        softLabel(ctx,complexResName(info)+' = '+fmtZ(info.res.re,info.res.im,2),rx+ux*16,ry-uy*16-10,C.complexRes,ux>=0?'left':'right');
      }else softLabel(ctx,complexResName(info)+' = 0',ox+12,oy+16,C.complexRes,'left');
    }else softLabel(ctx,'w = 0，z÷w 无定义',ox+14,oy+34,C.muted,'left');
    ctx.restore();
  });
  ctx.save();
  ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillStyle=C.ink;
  ctx.font='700 '+(w<560?'12px':'13.5px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('复数与复平面 · 代数形式与几何意义',16,16);
  ctx.textAlign='right';
  ctx.fillStyle=info.res?C.complexRes:C.muted;
  ctx.font='700 '+(w<560?'10.5px':'12.5px')+' Consolas,"Microsoft YaHei",monospace';
  ctx.fillText(info.res?(complexResName(info)+' = '+fmtZ(info.res.re,info.res.im,2)):'z÷w 无定义（w = 0）',w-16,16);
  ctx.textAlign='left'; ctx.fillStyle=C.muted;
  ctx.font='600 '+(w<560?'9.5px':'11px')+' "Microsoft YaHei",sans-serif';
  ctx.fillText('拖动 z / w 端点（步长 0.5）· 单位圆 |z| = 1 · 蓝 z，琥珀 w，朱红运算结果，绿 z̄',16,h-11);
  ctx.restore();
  state.complexGeom={w:w,h:h,map:map,z:{x:zx,y:zy},wpt:{x:wx,y:wy}};
  syncComplexUI();
}
function syncComplexUI(){
  var info=complexInfo(P.complex), a=info.a, b=info.b, c=info.c, d=info.d;
  if($('complexA')) $('complexA').value=a;
  if($('complexB')) $('complexB').value=b;
  if($('complexC')) $('complexC').value=c;
  if($('complexD')) $('complexD').value=d;
  if($('complexALbl')) $('complexALbl').textContent='a = '+N.fmt(a,1);
  if($('complexBLbl')) $('complexBLbl').textContent='b = '+N.fmt(b,1);
  if($('complexCLbl')) $('complexCLbl').textContent='c = '+N.fmt(c,1);
  if($('complexDLbl')) $('complexDLbl').textContent='d = '+N.fmt(d,1);
  var resSym=complexResName(info), resText=info.res?fmtZ(info.res.re,info.res.im,2):'无定义';
  if($('complexPill')) $('complexPill').textContent=info.res?(resSym+' = '+resText):'z÷w 无定义（w = 0）';
  if($('complexZMetric')) $('complexZMetric').textContent='z = '+fmtZ(a,b,2);
  if($('complexModMetric')) $('complexModMetric').textContent='|z| = '+N.fmt(info.mz,2)+'，arg z '+(info.az===null?'无定义':'= '+N.fmt(info.az,2)+'°');
  if($('complexWMetric')) $('complexWMetric').textContent='w = '+fmtZ(c,d,2);
  if($('complexResMetric')) $('complexResMetric').textContent=info.res?resSym+' = '+resText:resSym+' 无定义（w = 0）';
  var ac=a*c, bd=b*d, ad=a*d, bc=b*c, w2=c*c+d*d;
  if($('complexAlgFormula')) $('complexAlgFormula').textContent='z = a + bi = '+fmtZ(a,b,2)+'；|z| = √(a² + b²) = √('+(a<0?'('+N.fmt(a,2)+')':N.fmt(a,2))+'² + '+(b<0?'('+N.fmt(b,2)+')':N.fmt(b,2))+'²) = '+N.fmt(info.mz,4)+'；'+(info.az===null?'z = 0 时 arg z 无定义。':'arg z ≈ '+N.fmt(info.az,2)+'°（0° ≤ arg z < 360°）。');
  if($('complexConjFormula')) $('complexConjFormula').textContent='z̄ = a − bi = '+fmtZ(info.conjRe,info.conjIm,2)+'；z·z̄ = a² + b² = |z|² = '+N.fmt(info.conjProd,4)+'；|z̄| = |z| = '+N.fmt(info.mz,4)+'。'+(info.az===null?'':'arg z̄ = 360° − arg z = '+N.fmt((360-info.az)%360,2)+'°。');
  var resFormula='';
  if(info.mode==='mul'){
    resFormula='z·w = (ac − bd) + (ad + bc)i = ('+N.fmt(ac,2)+' − '+N.fmt(bd,2)+') + ('+N.fmt(ad,2)+' + '+N.fmt(bc,2)+')i = '+fmtZ(info.res.re,info.res.im,2)+'。';
  }else if(info.wZero){
    resFormula='w = 0 + 0i，c² + d² = 0，分母为零，z÷w 无定义。';
  }else{
    resFormula='z÷w = [(ac + bd) + (bc − ad)i] / (c² + d²) = [('+N.fmt(ac,2)+' + '+N.fmt(bd,2)+') + ('+N.fmt(bc,2)+' − '+N.fmt(ad,2)+')i] / '+N.fmt(w2,2)+' = '+fmtZ(info.res.re,info.res.im,2)+'。';
  }
  if($('complexResFormula')) $('complexResFormula').textContent=resFormula;
  var geoFormula='';
  if(info.mode==='mul'){
    if(info.res&&info.mz>1e-9&&info.mw>1e-9) geoFormula='|z·w| = |z|·|w| = '+N.fmt(info.mz,2)+' × '+N.fmt(info.mw,2)+' = '+N.fmt(info.mr,2)+'；arg(z·w) = arg z + arg w = '+N.fmt(info.az,2)+'° + '+N.fmt(info.aw,2)+'° = '+N.fmt(info.az+info.aw,2)+'° ≡ '+N.fmt(info.angleSum,2)+'°（mod 360°）。几何意义：把 z 对应向量绕原点旋转 arg w，再伸缩 |w| 倍。';
    else if(info.res&&info.mz<1e-9) geoFormula='z = 0：arg z 无定义；z·w = 0，|z·w| = |z|·|w| = 0。';
    else geoFormula='w = 0：arg w 无定义；z·w = 0，|z·w| = |z|·|w| = 0。';
  }else if(info.wZero){
    geoFormula='w = 0 时 |w| = 0、arg w 无定义，z÷w 无意义；除法几何意义“旋转 −arg w 并伸缩 1/|w| 倍”不成立。';
  }else if(info.mz<1e-9){
    geoFormula='z = 0 且 w ≠ 0：z÷w = 0，|z÷w| = |z| / |w| = 0；arg(z÷w) 无定义。';
  }else{
    geoFormula='|z÷w| = |z| / |w| = '+N.fmt(info.mz,2)+' / '+N.fmt(info.mw,2)+' = '+N.fmt(info.mr,2)+'；arg(z÷w) = arg z − arg w = '+N.fmt(info.az,2)+'° − '+N.fmt(info.aw,2)+'° = '+N.fmt(info.az-info.aw,2)+'° ≡ '+N.fmt(info.angleDiff,2)+'°（mod 360°）。几何意义：把 z 对应向量绕原点旋转 −arg w，再伸缩 1/|w| 倍。';
  }
  if($('complexGeoFormula')) $('complexGeoFormula').textContent=geoFormula;
  var note='复平面中 z = '+fmtZ(a,b,2)+' 对应点 ('+N.fmt(a,2)+', '+N.fmt(b,2)+')，模 |z| = '+N.fmt(info.mz,2)+(info.az===null?'，辐角无定义':'，辐角 arg z = '+N.fmt(info.az,2)+'°')+'；w = '+fmtZ(c,d,2)+'，模 |w| = '+N.fmt(info.mw,2)+(info.aw===null?'，辐角无定义':'，辐角 arg w = '+N.fmt(info.aw,2)+'°')+'。';
  if(!info.res) note+='因为 w = 0，z÷w 无定义。';
  else if(info.mode==='mul') note+=(info.mz<1e-9||info.mw<1e-9)?'z·w = 0：'+(info.mz<1e-9?'z = 0':'w = 0')+'，乘积为零向量，模 |z·w| = 0，辐角无定义。':'z·w = '+fmtZ(info.res.re,info.res.im,2)+'：模 |z·w| = '+N.fmt(info.mr,2)+' = |z|·|w|，辐角 '+(info.ar===null?'无定义':'arg(z·w) = '+N.fmt(info.ar,2)+'° = arg z + arg w（mod 360°）')+'，即复数乘法把 z 绕原点旋转 arg w 并伸缩 |w| 倍。';
  else note+='z÷w = '+fmtZ(info.res.re,info.res.im,2)+'：模 |z÷w| = '+N.fmt(info.mr,2)+' = |z|/|w|，辐角 '+(info.ar===null?'无定义':'arg(z÷w) = '+N.fmt(info.ar,2)+'° = arg z − arg w（mod 360°）')+'，即复数除法把 z 绕原点旋转 −arg w 并伸缩 1/|w| 倍。';
  if($('complexNote')) $('complexNote').textContent=note;
  $$('.math-complex-mode').forEach(function(btn){
    var on=btn.getAttribute('data-mode')===info.mode;
    btn.classList.toggle('on',on); btn.setAttribute('aria-pressed',on?'true':'false');
  });
}
function complexCsvLines(){
  var info=complexInfo(P.complex), resSym=complexResName(info);
  var lines=[
    ['项目','数值'],
    ['模块','复数与复平面'],
    ['运算',info.mode==='mul'?'乘法 z·w':'除法 z÷w'],
    ['z',fmtZ(info.a,info.b,4)],
    ['Re z',N.fmt(info.a,2)],
    ['Im z',N.fmt(info.b,2)],
    ['|z|',N.fmt(info.mz,4)],
    ['arg z',info.az===null?'无定义':N.fmt(info.az,2)+'°'],
    ['w',fmtZ(info.c,info.d,4)],
    ['|w|',N.fmt(info.mw,4)],
    ['arg w',info.aw===null?'无定义':N.fmt(info.aw,2)+'°'],
    ['共轭 z̄',fmtZ(info.conjRe,info.conjIm,4)],
    ['z·z̄',N.fmt(info.conjProd,4)],
    [resSym,info.res?fmtZ(info.res.re,info.res.im,4):'无定义'],
    ['|结果|',info.res?N.fmt(info.mr,4):'—'],
    ['arg(结果)',info.ar===null?'—':N.fmt(info.ar,2)+'°'],
    ['几何关系',info.mode==='mul'?'|z·w| = |z|·|w|，arg(z·w) = arg z + arg w（mod 360°）':'|z÷w| = |z|/|w|，arg(z÷w) = arg z − arg w（mod 360°）']
  ];
  return lines;
}
function zeroPoly(c){
  if(Math.abs(c)<1e-9) return 'x³ − x';
  return 'x³ − x '+(c>0?'− ':'+ ')+N.fmt(Math.abs(c),1);
}
function zeroF(x,c){return x*x*x-x-c;}
function zeroStep(a,b,c){
  var fa=zeroF(a,c),m=(a+b)/2,fm=zeroF(m,c);
  if(fa*fm<=0) return [a,m];
  return [m,b];
}
function zeroInfo(p){
  var c=clamp(Number(p.c),-2,2),lo=clamp(Number(p.lo),-2.5,2.3),hi=clamp(Number(p.hi),-2.3,2.5);
  if(hi<lo+0.2){hi=clamp(lo+0.2,-2.3,2.5);if(hi<lo+0.2) lo=hi-0.2;}
  var k=clamp(Number(p.k),0,6),kInt=Math.floor(k+1e-9),frac=k-kInt;
  var fa=zeroF(lo,c),fb=zeroF(hi,c);
  var endpoint=Math.abs(fa)<1e-9||Math.abs(fb)<1e-9,valid=endpoint||fa*fb<0;
  var L=lo,R=hi;
  for(var i=0;i<kInt;i++){
    if(!valid) break;
    var st=zeroStep(L,R,c);L=st[0];R=st[1];
  }
  if(valid&&frac>1e-9&&kInt<6){
    var nx=zeroStep(L,R,c);
    L=L+(nx[0]-L)*frac;R=R+(nx[1]-R)*frac;
  }
  var mid=(L+R)/2,fm=zeroF(mid,c),root=null;
  if(valid){
    if(endpoint){root=Math.abs(fa)<1e-9?lo:hi;}
    else{
      var ra=lo,rb=hi,rfa=fa;
      for(var j=0;j<60;j++){
        var rm=(ra+rb)/2,rfm=zeroF(rm,c);
        if(rfa*rfm<=0) rb=rm;else{ra=rm;rfa=rfm;}
      }
      root=(ra+rb)/2;
    }
  }
  var nextL=null,nextR=null;
  if(valid&&kInt<6){var nb=zeroStep(L,R,c);nextL=nb[0];nextR=nb[1];}
  return {c:c,lo:lo,hi:hi,k:k,kInt:kInt,frac:frac,valid:valid,endpoint:endpoint,fa:fa,fb:fb,prod:fa*fb,L:L,R:R,mid:mid,fm:fm,len:R-L,root:root,err:root===null?null:Math.abs(mid-root),nextL:nextL,nextR:nextR};
}
function drawZero(){
  var cv=$('mathZeroCanvas');if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv),ctx=cv.getContext('2d'),w=size.w,h=size.h,info=zeroInfo(P.zero);
  var map=mapRect(w,h,-2.5,2.5,-6,6,36),xr=map.xr,yr=map.yr;
  drawAxes(ctx,w,h,map,{step:1,xLabel:'x',yLabel:'y'});
  var ptop=map.y(yr[1]),pbot=map.y(yr[0]);
  ctx.save();
  ctx.fillStyle=C.zeroBracket;ctx.globalAlpha=.10;
  ctx.fillRect(map.x(info.lo),ptop,Math.max(1,map.x(info.hi)-map.x(info.lo)),pbot-ptop);
  ctx.globalAlpha=info.valid?.18:.22;ctx.fillStyle=info.valid?C.zeroIter:C.zeroMid;
  ctx.fillRect(map.x(info.L),ptop,Math.max(1,map.x(info.R)-map.x(info.L)),pbot-ptop);
  ctx.restore();
  ctx.save();ctx.setLineDash([4,4]);ctx.lineWidth=1.2;
  ctx.strokeStyle=C.zeroBracket;ctx.globalAlpha=.65;
  [info.lo,info.hi].forEach(function(v){var x=map.x(v);ctx.beginPath();ctx.moveTo(x,ptop);ctx.lineTo(x,pbot);ctx.stroke();});
  ctx.strokeStyle=C.zeroIter;ctx.globalAlpha=.9;ctx.lineWidth=1.4;
  [info.L,info.R].forEach(function(v){var x=map.x(v);ctx.beginPath();ctx.moveTo(x,ptop);ctx.lineTo(x,pbot);ctx.stroke();});
  ctx.restore();
  clipPlot(ctx,w,h,36,function(){
    ctx.strokeStyle=C.zeroCurve;ctx.lineWidth=2.2;ctx.beginPath();
    for(var i=0;i<=240;i++){
      var x=xr[0]+(xr[1]-xr[0])*i/240,y=zeroF(x,info.c),px=map.x(x),py=map.y(y);
      if(i===0) ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.stroke();
    if(info.valid){
      var yl=zeroF(info.L,info.c),yrv=zeroF(info.R,info.c);
      if(map.x(info.R)-map.x(info.L)>24){
        dotPoint(ctx,map.x(info.L),map.y(yl),C.zeroIter,3.6);
        dotPoint(ctx,map.x(info.R),map.y(yrv),C.zeroIter,3.6);
      }
      var mx=map.x(info.mid),my=map.y(info.fm);
      ctx.save();ctx.setLineDash([3,3]);ctx.strokeStyle=C.zeroMid;ctx.lineWidth=1.2;ctx.globalAlpha=.8;
      ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(mx,map.y(0));ctx.stroke();ctx.restore();
      dotPoint(ctx,mx,my,C.zeroMid,4.8);
      if(info.root!==null){
        var rx=map.x(info.root);
        ctx.save();ctx.setLineDash([5,4]);ctx.strokeStyle=C.zeroRoot;ctx.lineWidth=1.4;ctx.globalAlpha=.85;
        ctx.beginPath();ctx.moveTo(rx,ptop);ctx.lineTo(rx,pbot);ctx.stroke();ctx.restore();
        dotPoint(ctx,rx,map.y(0),C.zeroRoot,4.6);
        softLabel(ctx,'x* ≈ '+N.fmt(info.root,4),rx+8,ptop+16,C.zeroRoot,'left');
      }
      softLabel(ctx,'m = '+N.fmt(info.mid,4),mx+(info.mid>=0?9:-9),my+(info.fm>=0?-12:16),C.zeroMid,info.mid>=0?'left':'right');
    }else{
      var mx0=map.x(info.mid),my0=map.y(info.fm);
      dotPoint(ctx,mx0,my0,C.zeroMid,4.6);
      softLabel(ctx,'m = '+N.fmt(info.mid,4),mx0+(info.mid>=0?9:-9),my0+(info.fm>=0?-12:16),C.zeroMid,info.mid>=0?'left':'right');
      softLabel(ctx,'两端同号：二分法不能保证零点存在',w/2,ptop+24,C.zeroMid,'center');
    }
  });
  softLabel(ctx,'函数零点与二分法 · '+zeroPoly(info.c),20,24,C.ink,'left');
  var pill=info.valid?(info.endpoint?'端点为零点 · 精确解':(info.kInt>=6&&info.frac<1e-6?'f(a)·f(b) < 0 · 达到演示次数':'f(a)·f(b) < 0 · 可二分')):'f(a)·f(b) > 0 · 不可二分';
  softLabel(ctx,pill,w-20,24,info.valid?C.zeroRoot:C.zeroMid,'right');
  softLabel(ctx,'拖动底轴上的 a / b 端点调整初始区间 · k 控制二分次数 · 蓝曲线 / 橙初始区间 / 天空蓝当前区间 / 朱红中点 / 绿参考零点',w/2,h-12,C.ink,'center');
  state.zeroGeom={w:w,h:h,map:map,loX:map.x(info.lo),hiX:map.x(info.hi)};
}
function syncZeroUI(){
  var info=zeroInfo(P.zero);
  if($('zeroC')) $('zeroC').value=info.c;
  if($('zeroLo')) $('zeroLo').value=info.lo;
  if($('zeroHi')) $('zeroHi').value=info.hi;
  if($('zeroK')) $('zeroK').value=info.k;
  if($('zeroCLbl')) $('zeroCLbl').textContent='c = '+N.fmt(info.c,1);
  if($('zeroLoLbl')) $('zeroLoLbl').textContent='a = '+N.fmt(info.lo,1);
  if($('zeroHiLbl')) $('zeroHiLbl').textContent='b = '+N.fmt(info.hi,1);
  if($('zeroKLbl')){
    var kt=Math.abs(info.k-Math.round(info.k))<1e-3?String(Math.round(info.k)):N.fmt(info.k,1);
    $('zeroKLbl').textContent='k = '+kt;
  }
  if($('zeroPill')) $('zeroPill').textContent=info.valid?(info.endpoint?'端点为零点 · 精确解':'f(a)·f(b) < 0 · 可二分'):'f(a)·f(b) > 0 · 不可二分';
  if($('zeroIntervalMetric')) $('zeroIntervalMetric').textContent='['+N.fmt(info.L,4)+', '+N.fmt(info.R,4)+']';
  if($('zeroMidMetric')) $('zeroMidMetric').textContent='x ≈ '+N.fmt(info.mid,4);
  if($('zeroFMetric')) $('zeroFMetric').textContent='f(m) = '+N.fmt(info.fm,4);
  if($('zeroLenMetric')) $('zeroLenMetric').textContent='b − a = '+N.fmt(info.len,4);
  if($('zeroFuncFormula')) $('zeroFuncFormula').textContent='研究函数 f(x) = '+zeroPoly(info.c)+'（参数 c = '+N.fmt(info.c,1)+'）的零点：方程 '+zeroPoly(info.c)+' = 0 的实数根，即曲线 y = f(x) 与 x 轴交点的横坐标。';
  if($('zeroCondFormula')){
    var ct;
    if(info.valid){
      if(info.endpoint){
        ct='初始区间 ['+N.fmt(info.lo,1)+', '+N.fmt(info.hi,1)+'] 的端点处函数值为 0，端点即为精确零点；该情形无需二分即可得到零点。';
      }else{
        ct='在初始区间 ['+N.fmt(info.lo,1)+', '+N.fmt(info.hi,1)+'] 上 f(x) 连续，f(a) = '+N.fmt(info.fa,4)+'，f(b) = '+N.fmt(info.fb,4)+'，f(a)·f(b) = '+N.fmt(info.prod,4)+' < 0，由零点存在性定理，区间 (a, b) 内至少存在一个零点。';
      }
    }else{
      ct='在初始区间 ['+N.fmt(info.lo,1)+', '+N.fmt(info.hi,1)+'] 上 f(a) = '+N.fmt(info.fa,4)+'，f(b) = '+N.fmt(info.fb,4)+'，f(a)·f(b) = '+N.fmt(info.prod,4)+' > 0，两端同号，零点存在性定理的条件不满足，不能据此判定区间内有零点。';
    }
    $('zeroCondFormula').textContent=ct;
  }
  if($('zeroStepFormula')){
    var st=info.valid?('二分法：第 '+info.kInt+' 次二分后区间为 ['+N.fmt(info.L,4)+', '+N.fmt(info.R,4)+']，取中点 m = (L + R)/2 = '+N.fmt(info.mid,4)+'，f(m) = '+N.fmt(info.fm,4)+'；计算中点函数值并把区间缩小一半，当前区间长度为 '+N.fmt(info.len,4)+'。'):('二分法：初始区间两端同号，算法不能保证逼近零点；当前仅显示中点 m = '+N.fmt(info.mid,4)+' 与 f(m) = '+N.fmt(info.fm,4)+'，区间不收缩。');
    $('zeroStepFormula').textContent=st;
  }
  if($('zeroNextFormula')){
    var nt;
    if(!info.valid) nt='由于初始区间两端同号，二分法无法保证收敛到零点；请调整 c 或初始区间 [a, b]，使 f(a)·f(b) < 0。';
    else if(info.kInt>=6) nt='已达到本演示的最大二分次数 6；理论上可继续二分使区间任意缩小，精确度由区间长度（或 |m − x*|）控制。';
    else nt='继续二分：由 f(L)·f(m) 与 f(m)·f(R) 的符号确定保留左半区间 [L, m] 或右半区间 [m, R]；下一次二分后的区间为 ['+N.fmt(info.nextL,4)+', '+N.fmt(info.nextR,4)+']，区间长度变为 '+N.fmt(info.nextR-info.nextL,4)+'。';
    $('zeroNextFormula').textContent=nt;
  }
  if($('zeroNote')){
    var note;
    if(info.valid){
      note=zeroPoly(info.c)+' = 0 的零点近似值为 m = '+N.fmt(info.mid,4)+'（已二分 '+info.kInt+' 次），当前区间 ['+N.fmt(info.L,4)+', '+N.fmt(info.R,4)+']，区间长度 '+N.fmt(info.len,4)+'；f(m) = '+N.fmt(info.fm,4)+'；参考零点 x* ≈ '+N.fmt(info.root,4)+'，误差 |m − x*| = '+N.fmt(info.err,4)+'。';
    }else{
      note='当前初始区间 ['+N.fmt(info.lo,1)+', '+N.fmt(info.hi,1)+'] 两端函数值同号，二分法不适用；请调整 c 或 [a, b]，使 f(a)·f(b) < 0。';
    }
    $('zeroNote').textContent=note;
  }
}
function zeroCsvLines(){
  var info=zeroInfo(P.zero);
  return [['项目','数值'],['模块','函数零点与二分法'],['函数','f(x) = '+zeroPoly(info.c)],['参数 c',N.fmt(info.c,2)],['初始区间','['+N.fmt(info.lo,2)+', '+N.fmt(info.hi,2)+']'],['f(a)',N.fmt(info.fa,4)],['f(b)',N.fmt(info.fb,4)],['是否可二分',info.valid?'是':'否'],['二分次数 k',String(info.kInt)],['当前区间','['+N.fmt(info.L,4)+', '+N.fmt(info.R,4)+']'],['区间长度',N.fmt(info.len,4)],['中点近似值 m',N.fmt(info.mid,4)],['f(m)',N.fmt(info.fm,4)],['参考零点 x*',info.root===null?'—':N.fmt(info.root,4)],['误差 |m − x*|',info.err===null?'—':N.fmt(info.err,4)],['二分公式','m = (a + b) / 2，区间长度每次二分减半']];
}
function ineqInfo(p){
  var a=clamp(Math.round(Number(p.a)*5)/5,0.4,4),b=clamp(Math.round(Number(p.b)*5)/5,0.4,4);
  var H=2*a*b/(a+b),G=Math.sqrt(a*b),A=(a+b)/2,Q=Math.sqrt((a*a+b*b)/2);
  var equal=Math.abs(a-b)<1e-9;
  return {a:a,b:b,H:H,G:G,A:A,Q:Q,equal:equal,strict:!equal,sum:a+b,prod:a*b,ratio:a/b+b/a,ag:A-G,gh:G-H,qa:Q-A};
}
function drawIneq(){
  var cv=$('mathIneqCanvas');if(!cv||!cv.getClientRects().length) return;
  var size=fit(cv),ctx=cv.getContext('2d'),w=size.w,h=size.h,info=ineqInfo(P.ineq);
  clearPaper(ctx,w,h);
  var pad=26,top=54,bottom=h-46,leftW=w*0.57;
  var scale=Math.min((leftW-pad*2-14)/(info.a+info.G+0.32),(bottom-top-24)/Math.max(info.b,info.G,1));
  var rectW=info.a*scale,rectH=info.b*scale,sq=info.G*scale,gap=14,totalW=rectW+gap+sq;
  var sx=Math.max(pad,(leftW-totalW)/2),base=bottom-2,ry=base-rectH,qx=sx+rectW+gap,qy=base-sq;
  ctx.save();
  ctx.fillStyle=C.ineqRect;ctx.globalAlpha=.14;ctx.fillRect(sx,ry,rectW,rectH);
  ctx.globalAlpha=.16;ctx.fillStyle=C.ineqSquare;ctx.fillRect(qx,qy,sq,sq);
  ctx.restore();
  ctx.strokeStyle=C.ineqRect;ctx.lineWidth=2.1;ctx.strokeRect(sx+.5,ry+.5,Math.max(1,rectW-1),Math.max(1,rectH-1));
  ctx.strokeStyle=C.ineqSquare;ctx.lineWidth=2.1;ctx.strokeRect(qx+.5,qy+.5,Math.max(1,sq-1),Math.max(1,sq-1));
  softLabel(ctx,'ab = '+N.fmt(info.prod,2),sx+rectW/2,ry-9,C.ineqRect,'center');
  softLabel(ctx,'G² = '+N.fmt(info.prod,2),qx+sq/2,qy-9,C.ineqSquare,'center');
  softLabel(ctx,'a = '+N.fmt(info.a,1),sx+rectW/2,base+15,C.ineqRect,'center');
  softLabel(ctx,'√(ab) = '+N.fmt(info.G,2),qx+sq/2,base+15,C.ineqSquare,'center');
  ctx.save();ctx.translate(sx-9,ry+rectH/2);ctx.rotate(-Math.PI/2);
  softLabel(ctx,'b = '+N.fmt(info.b,1),0,0,C.ineqRect,'center');ctx.restore();
  var rx0=leftW+10,rx1=w-20,rowTop=top+22,bx0=rx0+20,bx1=rx1-42,barW=Math.max(24,bx1-bx0),rowH=(bottom-rowTop)/4;
  softLabel(ctx,'均值链比较',rx0,top+8,C.ink,'left');
  var rows=[['H',info.H,C.ineqHarm],['G',info.G,C.ineqGeom],['A',info.A,C.ineqArith],['Q',info.Q,C.ineqQuad]];
  rows.forEach(function(r,i){
    var cy=rowTop+rowH*(i+.5);
    softLabel(ctx,r[0],rx0,cy+1,C.ink,'left');
    ctx.fillStyle=C.grid;ctx.fillRect(bx0,cy-2,barW,4);
    var bw=Math.max(2,(r[1]/info.Q)*barW);
    ctx.fillStyle=r[2];ctx.fillRect(bx0,cy-4,bw,8);
    softLabel(ctx,N.fmt(r[1],2),rx1,cy+1,C.ink,'right');
  });
  softLabel(ctx,'基本不等式与均值链 · a, b > 0',20,24,C.ink,'left');
  softLabel(ctx,info.equal?'a = b · 取等号':'a ≠ b · 严格不等',w-20,24,info.equal?C.ineqSquare:C.ineqArith,'right');
  softLabel(ctx,'蓝矩形 a×b 与绿正方形 (√ab)² 面积相等 · 右侧均值条满足 H ≤ G ≤ A ≤ Q',w/2,h-12,C.ink,'center');
  state.ineqGeom={w:w,h:h};
}
function syncIneqUI(){
  var info=ineqInfo(P.ineq);
  if($('ineqA')) $('ineqA').value=info.a;
  if($('ineqB')) $('ineqB').value=info.b;
  if($('ineqALbl')) $('ineqALbl').textContent='a = '+N.fmt(info.a,1);
  if($('ineqBLbl')) $('ineqBLbl').textContent='b = '+N.fmt(info.b,1);
  if($('ineqPill')) $('ineqPill').textContent=info.equal?'a = b · 取等号':'a ≠ b · 严格不等';
  if($('ineqHMetric')) $('ineqHMetric').textContent='H = '+N.fmt(info.H,4);
  if($('ineqGMetric')) $('ineqGMetric').textContent='G = '+N.fmt(info.G,4);
  if($('ineqAMetric')) $('ineqAMetric').textContent='A = '+N.fmt(info.A,4);
  if($('ineqQMetric')) $('ineqQMetric').textContent='Q = '+N.fmt(info.Q,4);
  if($('ineqCoreFormula')){
    var eqTail=info.equal?('a = b = '+N.fmt(info.a,1)+'，取等号，A − G = 0.0000。'):('a ≠ b，严格不等，A − G = '+N.fmt(info.ag,4)+'。');
    $('ineqCoreFormula').textContent='基本不等式：对 a, b > 0，有 (a + b)/2 ≥ √(ab)，当且仅当 a = b 时取等号。当前 a = '+N.fmt(info.a,1)+'，b = '+N.fmt(info.b,1)+'：(a + b)/2 = '+N.fmt(info.A,4)+'，√(ab) = '+N.fmt(info.G,4)+'；'+eqTail;
  }
  if($('ineqChainFormula')) $('ineqChainFormula').textContent='均值链：H ≤ G ≤ A ≤ Q。H = 2ab/(a+b) = '+N.fmt(info.H,4)+'，G = √(ab) = '+N.fmt(info.G,4)+'，A = (a+b)/2 = '+N.fmt(info.A,4)+'，Q = √((a²+b²)/2) = '+N.fmt(info.Q,4)+'；当且仅当 a = b 时四者相等。';
  if($('ineqSumProdFormula')) $('ineqSumProdFormula').textContent='最值应用（以当前值为定值）：a + b = '+N.fmt(info.sum,2)+'，ab = '+N.fmt(info.prod,2)+'。若和 S = '+N.fmt(info.sum,2)+' 固定，则 ab ≤ (S/2)² = '+N.fmt(info.sum*info.sum/4,2)+'，当 a = b = '+N.fmt(info.sum/2,2)+' 时取等；若积 P = '+N.fmt(info.prod,2)+' 固定，则 a + b ≥ 2√P = '+N.fmt(2*Math.sqrt(info.prod),2)+'，当 a = b = '+N.fmt(info.G,2)+' 时取等。';
  if($('ineqProofFormula')) $('ineqProofFormula').textContent='证明链：A − G = (√a − √b)² / 2 ≥ 0；G − H = √(ab)(√a − √b)² / (a + b) ≥ 0；Q² − A² = (a − b)² / 4 ≥ 0，故 H ≤ G ≤ A ≤ Q；另有 a/b + b/a ≥ 2（当且仅当 a = b 时取等号）。';
  if($('ineqNote')) $('ineqNote').textContent='a = '+N.fmt(info.a,1)+'，b = '+N.fmt(info.b,1)+'：A = '+N.fmt(info.A,4)+'，G = '+N.fmt(info.G,4)+'，H = '+N.fmt(info.H,4)+'，Q = '+N.fmt(info.Q,4)+'，满足 H ≤ G ≤ A ≤ Q；'+(info.equal?'因 a = b，四者相等（取等号）。':'因 a ≠ b，各不等式均为严格不等。');
}
function ineqCsvLines(){
  var info=ineqInfo(P.ineq);
  return [['项目','数值'],['模块','基本不等式与均值链'],['a',N.fmt(info.a,2)],['b',N.fmt(info.b,2)],['a + b',N.fmt(info.sum,2)],['ab',N.fmt(info.prod,2)],['调和平均 H',N.fmt(info.H,4)],['几何平均 G',N.fmt(info.G,4)],['算术平均 A',N.fmt(info.A,4)],['平方平均 Q',N.fmt(info.Q,4)],['基本不等式差 A − G',N.fmt(info.ag,4)],['取等条件',info.equal?'a = b（取等）':'a ≠ b（严格不等）'],['a/b + b/a',N.fmt(info.ratio,4)],['和定积最大 (a+b)²/4',N.fmt(info.sum*info.sum/4,4)],['积定和最小 2√(ab)',N.fmt(2*Math.sqrt(info.prod),4)]];
}
function drawModule(key){
  if(key!==state.key) return;
  if(key==='func') drawFunc();
  else if(key==='trig') drawTrig();
  else if(key==='vector') drawVector();
  else if(key==='ellipse') drawEllipse();
  else if(key==='seq') drawSeq();
  else if(key==='deriv') drawDeriv();
  else if(key==='prob') drawProb();
  else if(key==='solid') drawSolid();
  else if(key==='stats') drawStats();
  else if(key==='hyper') drawHyper();
  else if(key==='parabola') drawParabola();
  else if(key==='normal') drawNormal();
  else if(key==='regression') drawRegression();
  else if(key==='indep') drawIndep();
  else if(key==='triangle') drawTriangle();
  else if(key==='binomial') drawBinomial();
  else if(key==='perm') drawPerm();
  else if(key==='hypergeo') drawHypergeo();
  else if(key==='condprob') drawCondprob();
  else if(key==='bayes') drawBayes();
  else if(key==='explog') drawExplog();
  else if(key==='complex') drawComplex();
  else if(key==='zero') drawZero();
  else if(key==='ineq') drawIneq();
}
function syncUI(key){
  if(key==='func'||!key) syncFuncUI();
  if(key==='trig'||!key) syncTrigUI();
  if(key==='vector'||!key) syncVectorUI();
  if(key==='ellipse'||!key) syncEllipseUI();
  if(key==='seq'||!key) syncSeqUI();
  if(key==='deriv'||!key) syncDerivUI();
  if(key==='prob'||!key) syncProbUI();
  if(key==='solid'||!key) syncSolidUI();
  if(key==='stats'||!key) syncStatsUI();
  if(key==='hyper'||!key) syncHyperUI();
  if(key==='parabola'||!key) syncParabolaUI();
  if(key==='normal'||!key) syncNormalUI();
  if(key==='regression'||!key) syncRegressionUI();
  if(key==='indep'||!key) syncIndepUI();
  if(key==='triangle'||!key) syncTriangleUI();
  if(key==='binomial'||!key) syncBinomialUI();
  if(key==='perm'||!key) syncPermUI();
  if(key==='hypergeo'||!key) syncHypergeoUI();
  if(key==='condprob'||!key) syncCondprobUI();
  if(key==='bayes'||!key) syncBayesUI();
  if(key==='explog'||!key) syncExplogUI();
  if(key==='complex'||!key) syncComplexUI();
  if(key==='zero'||!key) syncZeroUI();
  if(key==='ineq'||!key) syncIneqUI();
}
function setModule(key,opts){
  if(KEYS.indexOf(key)<0) key='func';
  stopAnim();
  state.key=key;
  $$('.subtab[data-math]').forEach(function(btn){
    var on=btn.dataset.math===key;
    btn.classList.toggle('on',on);
    btn.setAttribute('aria-selected',on?'true':'false');
  });
  $$('.math-module').forEach(function(sec){ sec.classList.toggle('on',sec.id==='math-'+key); });
  if(!opts||!opts.silentHash){ try{ history.replaceState(null,'','#'+key); }catch(e){} }
  drawModule(key);
  return key;
}
function round2(v){ return Math.round(v*100)/100; }
function setParams(key,patch){
  if(KEYS.indexOf(key)<0) return null;
  var p=P[key], src=patch||{};
  if(key==='seq'&&(src.mode==='arith'||src.mode==='geom')) p.mode=src.mode;
  if(key==='perm'&&(src.mode==='perm'||src.mode==='comb')) p.mode=src.mode;
  if(key==='condprob'&&(src.dir==='BA'||src.dir==='AB')) p.dir=src.dir;
  if(key==='bayes'&&(src.focus==='tp'||src.focus==='fp')) p.focus=src.focus;
  if(key==='complex'&&(src.mode==='mul'||src.mode==='div')) p.mode=src.mode;
  Object.keys(src).forEach(function(k){
    if(k==='mode'||k==='dir'||k==='focus'||!(k in p)) return;
    var v=Number(src[k]); if(!isFinite(v)) return;
    if(key==='func'){
      if(k==='a'){ if(Math.abs(v)<0.2) v=v<0?-0.2:0.2; p.a=clamp(Math.round(v*10)/10,-2,2); }
      if(k==='h') p.h=clamp(Math.round(v*10)/10,-3,3);
      if(k==='k') p.k=clamp(Math.round(v*10)/10,-2,2);
    }else if(key==='trig'){
      p.theta=clamp(Math.round(v),0,720);
    }else if(key==='vector'){
      p[k]=clamp(Math.round(v*2)/2,-5,5);
    }else if(key==='ellipse'){
      if(k==='a') p.a=clamp(Math.round(v*2)/2,3,6);
      if(k==='phi') p.phi=((Math.round(v)%360)+360)%360;
      if(k==='c'){ p.c=clamp(Math.round(v*10)/10,0,5.5); if(p.c>p.a-0.3) p.c=Math.round((p.a-0.3)*10)/10; }
    }else if(key==='seq'){
      if(k==='a1') p.a1=clamp(Math.round(v*2)/2,-10,10);
      if(k==='d') p.d=clamp(Math.round(v*2)/2,-5,5);
      if(k==='q') p.q=clamp(Math.round(v*10)/10,0.5,2);
      if(k==='n') p.n=clamp(Math.round(v),1,12);
    }else if(key==='deriv'){
      if(k==='a'){ if(Math.abs(v)<0.2) v=v<0?-0.2:0.2; p.a=clamp(Math.round(v*10)/10,-2,2); }
      if(k==='b') p.b=clamp(Math.round(v*10)/10,-3,3);
      if(k==='c') p.c=clamp(Math.round(v*10)/10,-4,4);
      if(k==='x0') p.x0=clamp(Math.round(v*10)/10,-3,3);
    }else if(key==='prob'){
      if(k==='n') p.n=clamp(Math.round(v),1,20);
      if(k==='p') p.p=clamp(Math.round(v*20)/20,0.05,0.95);
      if(k==='k') p.k=clamp(Math.round(v),0,20);
    }else if(key==='solid'){
      if(k==='a') p.a=clamp(Math.round(v*2)/2,1,6);
      if(k==='theta') p.theta=((Math.round(v)%360)+360)%360;
      if(k==='phi') p.phi=clamp(Math.round(v),5,70);
    }else if(key==='stats'){
      if(k==='binWidth') p.binWidth=v>=7.5?10:5;
      if(k==='q') p.q=clamp(Math.round(v),25,95);
      if(k==='sel') p.sel=clamp(Math.round(v),0,Math.round(50/p.binWidth)-1);
    }else if(key==='hyper'){
      if(k==='a') p.a=clamp(Math.round(v*2)/2,2,6);
      if(k==='b') p.b=clamp(Math.round(v*2)/2,1,6);
      if(k==='t') p.t=clamp(Math.round(v*20)/20,-1.2,1.2);
    }else if(key==='parabola'){
      if(k==='p') p.p=clamp(Math.round(v*2)/2,1,6);
      if(k==='t') p.t=clamp(Math.round(v*20)/20,-1.8,1.8);
    }else if(key==='normal'){
      if(k==='mu') p.mu=clamp(Math.round(v*2)/2,-3,3);
      if(k==='sigma') p.sigma=clamp(Math.round(v*10)/10,0.5,2);
      if(k==='k') p.k=clamp(Math.round(v*4)/4,0.5,3);
    }else if(key==='regression'){
      if(k==='slope') p.slope=clamp(Math.round(v*10)/10,-2,2);
      if(k==='intercept') p.intercept=clamp(Math.round(v*10)/10,-3,3);
      if(k==='noise') p.noise=clamp(Math.round(v*10)/10,0,2);
      if(k==='pull') p.pull=clamp(Math.round(v*10)/10,-6,6);
    }else if(key==='indep'){
      if(k==='a'||k==='b'||k==='c'||k==='d') p[k]=clamp(Math.round(v),1,60);
    }else if(key==='triangle'){
      if(k==='a'||k==='b') p[k]=clamp(Math.round(v*2)/2,2,10);
      if(k==='C') p.C=clamp(Math.round(v),20,160);
    }else if(key==='binomial'){
      if(k==='n') p.n=clamp(Math.round(v),1,10);
      if(k==='k') p.k=clamp(Math.round(v),0,10);
    }else if(key==='perm'){
      if(k==='n') p.n=clamp(Math.round(v),2,10);
      if(k==='m') p.m=clamp(Math.round(v),1,10);
    }else if(key==='hypergeo'){
      if(k==='N') p.N=clamp(Math.round(v),5,20);
      if(k==='M') p.M=clamp(Math.round(v),0,20);
      if(k==='n') p.n=clamp(Math.round(v),1,8);
      if(k==='k') p.k=clamp(Math.round(v),0,20);
    }else if(key==='condprob'){
      if(k==='pA'||k==='pB') p[k]=clamp(Math.round(v*20)/20,0.05,0.95);
      if(k==='pAB') p.pAB=clamp(Math.round(v*20)/20,0,1);
    }else if(key==='bayes'){
      if(k==='prior') p.prior=clamp(Math.round(v*100)/100,0.01,0.6);
      if(k==='sens') p.sens=clamp(Math.round(v*100)/100,0.5,0.99);
      if(k==='fpr') p.fpr=clamp(Math.round(v*100)/100,0.01,0.5);
    }else if(key==='explog'){
      if(k==='a') p.a=clamp(Math.round(v*10)/10,0.2,3);
      if(k==='x0') p.x0=clamp(Math.round(v*10)/10,-1.5,1.5);
    }else if(key==='complex'){
      if(k==='a'||k==='b'||k==='c'||k==='d') p[k]=clamp(Math.round(v*2)/2,-4,4);
    }else if(key==='zero'){
      if(k==='c') p.c=clamp(Math.round(v*10)/10,-2,2);
      if(k==='lo'||k==='hi') p[k]=v;
      if(k==='k') p.k=clamp(Math.round(v),0,6);
    }else if(key==='ineq'){
      if(k==='a'||k==='b') p[k]=v;
    }
  });
  if(key==='ellipse'&&p.c>p.a-0.3) p.c=Math.round((p.a-0.3)*10)/10;
  if(key==='deriv'&&Math.abs(p.a)<0.2) p.a=p.a<0?-0.2:0.2;
  if(key==='prob') p.k=clamp(Math.round(p.k),0,p.n);
  if(key==='solid'){ p.theta=((Math.round(p.theta)%360)+360)%360; p.phi=clamp(Math.round(p.phi),5,70); p.a=clamp(Math.round(p.a*2)/2,1,6); }
  if(key==='stats'){
    p.binWidth=p.binWidth>=7.5?10:5; p.q=clamp(Math.round(p.q),25,95);
    p.sel=clamp(Math.round(p.sel),0,Math.round(50/p.binWidth)-1);
    if(('binWidth' in src)&&!('sel' in src)) p.sel=statsInfo(p).modeBin;
  }
  if(key==='hyper'){ p.a=clamp(Math.round(p.a*2)/2,2,6); p.b=clamp(Math.round(p.b*2)/2,1,6); p.t=clamp(Math.round(p.t*20)/20,-1.2,1.2); }
  if(key==='parabola'){ p.p=clamp(Math.round(p.p*2)/2,1,6); p.t=clamp(Math.round(p.t*20)/20,-1.8,1.8); }
  if(key==='normal'){ p.mu=clamp(Math.round(p.mu*2)/2,-3,3); p.sigma=clamp(Math.round(p.sigma*10)/10,0.5,2); p.k=clamp(Math.round(p.k*4)/4,0.5,3); }
  if(key==='regression'){ p.slope=clamp(Math.round(p.slope*10)/10,-2,2); p.intercept=clamp(Math.round(p.intercept*10)/10,-3,3); p.noise=clamp(Math.round(p.noise*10)/10,0,2); p.pull=clamp(Math.round(p.pull*10)/10,-6,6); }
  if(key==='indep'){ ['a','b','c','d'].forEach(function(k){ p[k]=clamp(Math.round(p[k]),1,60); }); }
  if(key==='triangle'){ p.a=clamp(Math.round(p.a*2)/2,2,10); p.b=clamp(Math.round(p.b*2)/2,2,10); p.C=clamp(Math.round(p.C),20,160); }
  if(key==='binomial'){ p.n=clamp(Math.round(p.n),1,10); p.k=clamp(Math.round(p.k),0,p.n); }
  if(key==='perm'){ p.n=clamp(Math.round(p.n),2,10); p.m=clamp(Math.round(p.m),1,p.n); if(p.mode!=='perm'&&p.mode!=='comb') p.mode='comb'; }
  if(key==='hypergeo'){
    p.N=clamp(Math.round(p.N),5,20); p.M=clamp(Math.round(p.M),0,p.N); p.n=clamp(Math.round(p.n),1,Math.min(p.N,8));
    var hlo=Math.max(0,p.n-(p.N-p.M)), hhi=Math.min(p.n,p.M);
    p.k=clamp(Math.round(p.k),hlo,hhi);
  }
  if(key==='condprob'){
    p.pA=clamp(Math.round(p.pA*20)/20,0.05,0.95); p.pB=clamp(Math.round(p.pB*20)/20,0.05,0.95);
    var clo=Math.max(0,p.pA+p.pB-1), chi=Math.min(p.pA,p.pB);
    p.pAB=clamp(Math.round(p.pAB*20)/20,clo,chi);
    if(p.dir!=='BA'&&p.dir!=='AB') p.dir='BA';
  }
  if(key==='bayes'){
    p.prior=clamp(Math.round(p.prior*100)/100,0.01,0.6); p.sens=clamp(Math.round(p.sens*100)/100,0.5,0.99); p.fpr=clamp(Math.round(p.fpr*100)/100,0.01,0.5);
    if(p.focus!=='tp'&&p.focus!=='fp') p.focus='tp';
  }
  if(key==='explog'){
    p.a=clamp(Math.round(p.a*10)/10,0.2,3); p.x0=clamp(Math.round(p.x0*10)/10,-1.5,1.5);
  }
  if(key==='complex'){
    ['a','b','c','d'].forEach(function(k){ p[k]=clamp(Math.round(p[k]*2)/2,-4,4); });
    if(p.mode!=='mul'&&p.mode!=='div') p.mode='mul';
  }
  if(key==='zero'){
    p.c=clamp(Math.round(p.c*10)/10,-2,2);
    p.k=clamp(Math.round(p.k),0,6);
    p.lo=clamp(Math.round(p.lo*10)/10,-2.5,2.3);
    p.hi=clamp(Math.round(p.hi*10)/10,-2.3,2.5);
    if(p.hi<p.lo+0.2){
      if(('lo' in src)&&!('hi' in src)) p.lo=Math.round((p.hi-0.2)*10)/10;
      else p.hi=Math.round((p.lo+0.2)*10)/10;
    }
    p.lo=clamp(p.lo,-2.5,2.3); p.hi=clamp(p.hi,-2.3,2.5);
  }
  if(key==='ineq'){
    p.a=clamp(Math.round(p.a*5)/5,0.4,4); p.b=clamp(Math.round(p.b*5)/5,0.4,4);
  }
  syncUI(key);
  drawModule(key);
  return JSON.parse(JSON.stringify(p));
}
function getParams(key){ return JSON.parse(JSON.stringify(P[key])); }
function stopAnim(){
  var prev=state.anim;
  if(prev&&prev.raf){ cancelAnimationFrame(prev.raf); }
  state.anim=null;
  if(prev&&prev.key==='stats'){
    P.stats.q=clamp(Math.round(P.stats.q),25,95);
    syncStatsUI(); drawStats();
  }
  if(prev&&prev.key==='hyper'){
    P.hyper.t=clamp(Math.round(P.hyper.t*20)/20,-1.2,1.2);
    syncHyperUI(); drawHyper();
  }
  if(prev&&prev.key==='parabola'){
    P.parabola.t=clamp(Math.round(P.parabola.t*20)/20,-1.8,1.8);
    syncParabolaUI(); drawParabola();
  }
  if(prev&&prev.key==='normal'){
    P.normal.k=clamp(Math.round(P.normal.k*4)/4,0.5,3);
    syncNormalUI(); drawNormal();
  }
  if(prev&&prev.key==='regression'){
    P.regression.slope=clamp(Math.round(P.regression.slope*10)/10,-2,2);
    P.regression.intercept=clamp(Math.round(P.regression.intercept*10)/10,-3,3);
    P.regression.noise=clamp(Math.round(P.regression.noise*10)/10,0,2);
    P.regression.pull=clamp(Math.round(P.regression.pull*10)/10,-6,6);
    syncRegressionUI(); drawRegression();
  }
  if(prev&&prev.key==='indep'){
    ['a','b','c','d'].forEach(function(k){ P.indep[k]=clamp(Math.round(P.indep[k]),1,60); });
    syncIndepUI(); drawIndep();
  }
  if(prev&&prev.key==='triangle'){
    P.triangle.a=clamp(Math.round(P.triangle.a*2)/2,2,10);
    P.triangle.b=clamp(Math.round(P.triangle.b*2)/2,2,10);
    P.triangle.C=clamp(Math.round(P.triangle.C),20,160);
    syncTriangleUI(); drawTriangle();
  }
  if(prev&&prev.key==='binomial'){
    P.binomial.n=clamp(Math.round(P.binomial.n),1,10);
    P.binomial.k=clamp(Math.round(P.binomial.k),0,P.binomial.n);
    syncBinomialUI(); drawBinomial();
  }
  if(prev&&prev.key==='perm'){
    P.perm.n=clamp(Math.round(P.perm.n),2,10); P.perm.m=clamp(Math.round(P.perm.m),1,P.perm.n);
    syncPermUI(); drawPerm();
  }
  if(prev&&prev.key==='hypergeo'){
    P.hypergeo.N=clamp(Math.round(P.hypergeo.N),5,20); P.hypergeo.M=clamp(Math.round(P.hypergeo.M),0,P.hypergeo.N); P.hypergeo.n=clamp(Math.round(P.hypergeo.n),1,Math.min(P.hypergeo.N,8));
    var plo=Math.max(0,P.hypergeo.n-(P.hypergeo.N-P.hypergeo.M)), phi=Math.min(P.hypergeo.n,P.hypergeo.M);
    P.hypergeo.k=clamp(Math.round(P.hypergeo.k),plo,phi);
    syncHypergeoUI(); drawHypergeo();
  }
  if(prev&&prev.key==='condprob'){
    var clo=Math.max(0,P.condprob.pA+P.condprob.pB-1), chi=Math.min(P.condprob.pA,P.condprob.pB);
    P.condprob.pAB=clamp(Math.round(P.condprob.pAB*20)/20,clo,chi);
    syncCondprobUI(); drawCondprob();
  }
  if(prev&&prev.key==='bayes'){
    P.bayes.prior=clamp(Math.round(P.bayes.prior*100)/100,0.01,0.6);
    syncBayesUI(); drawBayes();
  }
  if(prev&&prev.key==='explog'){
    P.explog.a=clamp(Math.round(P.explog.a*10)/10,0.2,3);
    P.explog.x0=clamp(Math.round(P.explog.x0*10)/10,-1.5,1.5);
    syncExplogUI(); drawExplog();
  }
  if(prev&&prev.key==='complex'){
    ['a','b','c','d'].forEach(function(k){ P.complex[k]=clamp(Math.round(P.complex[k]*2)/2,-4,4); });
    syncComplexUI(); drawComplex();
  }
  if(prev&&prev.key==='zero'){
    P.zero.k=clamp(Math.round(P.zero.k),0,6);
    syncZeroUI(); drawZero();
  }
  if(prev&&prev.key==='ineq'){
    P.ineq.a=clamp(Math.round(P.ineq.a*5)/5,0.4,4); P.ineq.b=clamp(Math.round(P.ineq.b*5)/5,0.4,4);
    syncIneqUI(); drawIneq();
  }
  $$('.math-demo-btn').forEach(function(b){ b.classList.remove('on'); b.setAttribute('aria-pressed','false'); b.textContent='自动演示'; });
}
function startAnim(key,target,dur){
  if(KEYS.indexOf(key)<0) key=state.key;
  stopAnim();
  var from=JSON.parse(JSON.stringify(P[key])), to={};
  Object.keys(target).forEach(function(k){ to[k]=Number(target[k]); });
  state.anim={key:key,from:from,to:to,start:0,dur:dur||2800,raf:0};
  var btn=$('math'+key.charAt(0).toUpperCase()+key.slice(1)+'Demo');
  if(btn){ btn.classList.add('on'); btn.setAttribute('aria-pressed','true'); btn.textContent='演示中…'; }
  function frame(ts){
    var a=state.anim; if(!a||a.key!==key) return;
    if(!a.start) a.start=ts;
    var t=clamp((ts-a.start)/a.dur,0,1), e=t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
    Object.keys(a.to).forEach(function(k){ P[key][k]=a.from[k]+(a.to[k]-a.from[k])*e; });
    syncUI(key); drawModule(key);
    if(t<1){ a.raf=requestAnimationFrame(frame); }
    else{
      if(key==='trig') P.trig.theta=clamp(Math.round(P.trig.theta),0,720);
      if(key==='ellipse') P.ellipse.phi=((Math.round(P.ellipse.phi)%360)+360)%360;
      if(key==='func'){ ['a','h','k'].forEach(function(k){ P.func[k]=Math.round(P.func[k]*10)/10; }); if(Math.abs(P.func.a)<0.2) P.func.a=P.func.a<0?-0.2:0.2; }
      if(key==='vector'){ ['ax','ay','bx','by'].forEach(function(k){ P.vector[k]=Math.round(P.vector[k]*2)/2; }); }
      if(key==='seq'){ P.seq.n=clamp(Math.round(P.seq.n),1,12); P.seq.a1=Math.round(P.seq.a1*2)/2; P.seq.d=Math.round(P.seq.d*2)/2; P.seq.q=clamp(Math.round(P.seq.q*10)/10,0.5,2); }
      if(key==='deriv'){ ['a','b','c','x0'].forEach(function(k){ P.deriv[k]=Math.round(P.deriv[k]*10)/10; }); if(Math.abs(P.deriv.a)<0.2) P.deriv.a=P.deriv.a<0?-0.2:0.2; P.deriv.x0=clamp(P.deriv.x0,-3,3); }
      if(key==='prob'){ P.prob.p=clamp(Math.round(P.prob.p*20)/20,0.05,0.95); P.prob.k=clamp(Math.round(P.prob.k),0,P.prob.n); }
      if(key==='solid'){ P.solid.theta=((Math.round(P.solid.theta)%360)+360)%360; P.solid.phi=clamp(Math.round(P.solid.phi),5,70); }
      if(key==='stats'){ P.stats.q=clamp(Math.round(P.stats.q),25,95); }
      if(key==='hyper'){ P.hyper.a=Math.round(P.hyper.a*2)/2; P.hyper.b=Math.round(P.hyper.b*2)/2; P.hyper.t=clamp(Math.round(P.hyper.t*20)/20,-1.2,1.2); }
      if(key==='parabola'){ P.parabola.p=clamp(Math.round(P.parabola.p*2)/2,1,6); P.parabola.t=clamp(Math.round(P.parabola.t*20)/20,-1.8,1.8); }
      if(key==='normal'){ P.normal.mu=clamp(Math.round(P.normal.mu*2)/2,-3,3); P.normal.sigma=clamp(Math.round(P.normal.sigma*10)/10,0.5,2); P.normal.k=clamp(Math.round(P.normal.k*4)/4,0.5,3); }
      if(key==='regression'){ P.regression.slope=clamp(Math.round(P.regression.slope*10)/10,-2,2); P.regression.intercept=clamp(Math.round(P.regression.intercept*10)/10,-3,3); P.regression.noise=clamp(Math.round(P.regression.noise*10)/10,0,2); P.regression.pull=clamp(Math.round(P.regression.pull*10)/10,-6,6); }
      if(key==='indep'){ ['a','b','c','d'].forEach(function(k){ P.indep[k]=clamp(Math.round(P.indep[k]),1,60); }); }
      if(key==='triangle'){ P.triangle.a=clamp(Math.round(P.triangle.a*2)/2,2,10); P.triangle.b=clamp(Math.round(P.triangle.b*2)/2,2,10); P.triangle.C=clamp(Math.round(P.triangle.C),20,160); }
      if(key==='binomial'){ P.binomial.n=clamp(Math.round(P.binomial.n),1,10); P.binomial.k=clamp(Math.round(P.binomial.k),0,P.binomial.n); }
      if(key==='perm'){ P.perm.n=clamp(Math.round(P.perm.n),2,10); P.perm.m=clamp(Math.round(P.perm.m),1,P.perm.n); }
      if(key==='hypergeo'){
        P.hypergeo.N=clamp(Math.round(P.hypergeo.N),5,20); P.hypergeo.M=clamp(Math.round(P.hypergeo.M),0,P.hypergeo.N); P.hypergeo.n=clamp(Math.round(P.hypergeo.n),1,Math.min(P.hypergeo.N,8));
        var alo=Math.max(0,P.hypergeo.n-(P.hypergeo.N-P.hypergeo.M)), ahi=Math.min(P.hypergeo.n,P.hypergeo.M);
        P.hypergeo.k=clamp(Math.round(P.hypergeo.k),alo,ahi);
      }
      if(key==='condprob'){
        var bclo=Math.max(0,P.condprob.pA+P.condprob.pB-1), bchi=Math.min(P.condprob.pA,P.condprob.pB);
        P.condprob.pAB=clamp(Math.round(P.condprob.pAB*20)/20,bclo,bchi);
      }
      if(key==='bayes'){ P.bayes.prior=clamp(Math.round(P.bayes.prior*100)/100,0.01,0.6); }
      if(key==='explog'){ P.explog.a=clamp(Math.round(P.explog.a*10)/10,0.2,3); P.explog.x0=clamp(Math.round(P.explog.x0*10)/10,-1.5,1.5); }
      if(key==='complex'){ ['a','b','c','d'].forEach(function(k){ P.complex[k]=clamp(Math.round(P.complex[k]*2)/2,-4,4); }); }
      if(key==='zero'){ P.zero.k=clamp(Math.round(P.zero.k),0,6); }
      if(key==='ineq'){ P.ineq.a=clamp(Math.round(P.ineq.a*5)/5,0.4,4); P.ineq.b=clamp(Math.round(P.ineq.b*5)/5,0.4,4); }
      syncUI(key); drawModule(key);
      stopAnim();
    }
  }
  state.anim.raf=requestAnimationFrame(frame);
}
function demo(key){
  key=key||state.key;
  if(state.anim&&state.anim.key===key){ stopAnim(); return false; }
  if(key==='func'){
    var cur=P.func, target=(Math.abs(cur.a-1)<0.05&&Math.abs(cur.h)<0.05&&Math.abs(cur.k)<0.05)?{a:-1.2,h:-2,k:1}:{a:1,h:0,k:0};
    startAnim('func',target,3000);
  }else if(key==='trig'){
    var t=P.trig.theta, to=t>=360?0:t+360;
    if(to===t) to=0;
    startAnim('trig',{theta:to},4600);
  }else if(key==='vector'){
    var b=Math.sqrt(P.vector.bx*P.vector.bx+P.vector.by*P.vector.by)||3;
    var a0=Math.atan2(P.vector.by,P.vector.bx);
    startAnimVector(b,a0);
  }else if(key==='ellipse'){
    startAnim('ellipse',{phi:P.ellipse.phi+360},4200);
  }else if(key==='seq'){
    if(P.seq.mode==='geom') startAnim('seq',{q:P.seq.q<=1.2?0.6:1.5},3200);
    else startAnim('seq',{d:P.seq.d>=0?-1:1},2800);
  }else if(key==='deriv'){
    startAnim('deriv',{x0:P.deriv.x0<1.5?3:-3},3600);
  }else if(key==='prob'){
    startAnim('prob',{p:P.prob.p<=0.5?0.85:0.15},3200);
  }else if(key==='solid'){
    startAnim('solid',{theta:P.solid.theta+360},5200);
  }else if(key==='stats'){
    startAnim('stats',{q:Math.abs(P.stats.q-62)<1?88:62},3200);
  }else if(key==='hyper'){
    startAnim('hyper',{t:P.hyper.t>=0?-1:1},3600);
  }else if(key==='parabola'){
    startAnim('parabola',{t:P.parabola.t>0?-1.6:1.6},3600);
  }else if(key==='normal'){
    startAnim('normal',{k:Math.abs(P.normal.k-3)<0.01?1:3},3200);
  }else if(key==='regression'){
    startAnim('regression',{pull:Math.abs(P.regression.pull)<0.5?5:0},3600);
  }else if(key==='indep'){
    startAnim('indep',{a:P.indep.a>=35?28:40},3200);
  }else if(key==='triangle'){
    startAnim('triangle',{C:P.triangle.C<90?120:45},3200);
  }else if(key==='binomial'){
    startAnim('binomial',{k:P.binomial.k<P.binomial.n?P.binomial.n:0},3600);
  }else if(key==='perm'){
    startAnim('perm',{m:P.perm.m<P.perm.n?P.perm.n:1},3200);
  }else if(key==='hypergeo'){
    var glo=Math.max(0,P.hypergeo.n-(P.hypergeo.N-P.hypergeo.M)), ghi=Math.min(P.hypergeo.n,P.hypergeo.M);
    var targetK=P.hypergeo.k<ghi?ghi:(P.hypergeo.k>glo?glo:ghi);
    startAnim('hypergeo',{k:targetK},3200);
  }else if(key==='condprob'){
    var lo=Math.max(0,P.condprob.pA+P.condprob.pB-1), hi=Math.min(P.condprob.pA,P.condprob.pB);
    var targetAB=Math.abs(P.condprob.pAB-hi)<0.026?lo:hi;
    startAnim('condprob',{pAB:targetAB},3200);
  }else if(key==='bayes'){
    startAnim('bayes',{prior:P.bayes.prior<=0.25?0.5:0.1},3400);
  }else if(key==='explog'){
    startAnim('explog',{a:P.explog.a>=1?0.5:2.0},3600);
  }else if(key==='complex'){
    startAnimComplex();
  }else if(key==='zero'){
    startAnim('zero',{k:P.zero.k<6?6:0},4200);
  }else if(key==='ineq'){
    if(Math.abs(P.ineq.a-P.ineq.b)<0.05) startAnim('ineq',{a:0.6,b:3.6},3200);
    else startAnim('ineq',{a:P.ineq.b},3200);
  }
  return true;
}
function startAnimComplex(){
  stopAnim();
  var cur=P.complex, radius=Math.sqrt(cur.a*cur.a+cur.b*cur.b)||3, a0=(cur.a===0&&cur.b===0)?0:Math.atan2(cur.b,cur.a);
  state.anim={key:'complex',from:JSON.parse(JSON.stringify(cur)),to:{},start:0,dur:4200,raf:0,radius:radius,a0:a0};
  var btn=$('mathComplexDemo');
  if(btn){ btn.classList.add('on'); btn.setAttribute('aria-pressed','true'); btn.textContent='演示中…'; }
  function frame(ts){
    var a=state.anim; if(!a||a.key!=='complex') return;
    if(!a.start) a.start=ts;
    var t=clamp((ts-a.start)/a.dur,0,1), e=t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
    var ang=a.a0+e*Math.PI*2;
    P.complex.a=a.radius*Math.cos(ang); P.complex.b=a.radius*Math.sin(ang);
    syncUI('complex'); drawModule('complex');
    if(t<1){ a.raf=requestAnimationFrame(frame); }
    else{
      P.complex.a=clamp(Math.round(P.complex.a*2)/2,-4,4); P.complex.b=clamp(Math.round(P.complex.b*2)/2,-4,4);
      syncUI('complex'); drawModule('complex'); stopAnim();
    }
  }
  state.anim.raf=requestAnimationFrame(frame);
}
function startAnimVector(radius,a0){
  stopAnim();
  var dur=4200, fromA=JSON.parse(JSON.stringify(P.vector));
  state.anim={key:'vector',from:fromA,to:{},start:0,dur:dur,raf:0,radius:radius,a0:a0};
  var btn=$('mathVectorDemo');
  if(btn){ btn.classList.add('on'); btn.setAttribute('aria-pressed','true'); btn.textContent='演示中…'; }
  function frame(ts){
    var a=state.anim; if(!a||a.key!=='vector') return;
    if(!a.start) a.start=ts;
    var t=clamp((ts-a.start)/a.dur,0,1), e=t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
    var ang=a.a0+e*Math.PI*2;
    P.vector.bx=a.radius*Math.cos(ang); P.vector.by=a.radius*Math.sin(ang);
    syncUI('vector'); drawModule('vector');
    if(t<1){ a.raf=requestAnimationFrame(frame); }
    else{
      P.vector.bx=Math.round(P.vector.bx*2)/2; P.vector.by=Math.round(P.vector.by*2)/2;
      syncUI('vector'); drawModule('vector'); stopAnim();
    }
  }
  state.anim.raf=requestAnimationFrame(frame);
}
function resetCurrent(){
  var k=state.key;
  P[k]=JSON.parse(JSON.stringify(DEFAULTS[k]));
  syncUI(k); drawModule(k); stopAnim();
  setMsg('已重置：'+META[k].title);
}
function setMsg(text){ if($('mathActionMsg')) $('mathActionMsg').textContent=text||''; }
function csvCurrent(){
  var k=state.key, lines=[], name='';
  if(k==='func'){
    var p=P.func, q=quadRoots(p.a,p.h,p.k);
    name='数学演示-函数图像与变换.csv';
    lines=['项目,数值'];
    lines.push('a,'+N.fmt(p.a,1)); lines.push('h,'+N.fmt(p.h,1)); lines.push('k,'+N.fmt(p.k,1));
    lines.push(kvLine('顶点', N.coord(p.h,p.k,2))); lines.push('对称轴,x = '+N.fmt(p.h,2)); lines.push('判别式 Δ,'+N.fmt(q.disc,2)); lines.push('实数根,'+q.text); lines.push('值域,'+$('funcRangeMetric').textContent);
  }else if(k==='trig'){
    var i=trigInfo(P.trig.theta);
    name='数学演示-单位圆与三角函数.csv';
    lines=['项目,数值']; lines.push('θ,'+N.fmt(P.trig.theta,0)+'°'); lines.push('弧度,'+N.fmt(i.rad,3)+' rad'); lines.push('sin θ,'+N.fmt(i.sin,3)); lines.push('cos θ,'+N.fmt(i.cos,3)); lines.push('tan θ,'+(i.tan===null?'不存在':N.fmt(i.tan,3))); lines.push('象限,'+i.quad);
  }else if(k==='vector'){
    var v=vectorInfo(P.vector);
    name='数学演示-平面向量与数量积.csv';
    lines=['项目,数值']; lines.push('a,('+N.fmt(P.vector.ax,1)+'，'+N.fmt(P.vector.ay,1)+')'); lines.push('b,('+N.fmt(P.vector.bx,1)+'，'+N.fmt(P.vector.by,1)+')'); lines.push('a·b,'+N.fmt(v.dot,2)); lines.push('|a|,'+N.fmt(v.ma,2)); lines.push('|b|,'+N.fmt(v.mb,2)); lines.push('cos θ,'+(v.cos===null?'—':N.fmt(v.cos,3))); lines.push('θ,'+(v.angle===null?'—':N.deg(v.angle,1))); lines.push('投影,'+(v.proj===null?'—':N.fmt(v.proj,2))); lines.push('关系,'+v.rel);
  }else if(k==='ellipse'){
    var el=ellipseInfo(P.ellipse);
    name='数学演示-椭圆定义与离心率.csv';
    lines=['项目,数值']; lines.push('a,'+N.fmt(el.a,2)); lines.push('b,'+N.fmt(el.b,2)); lines.push('c,'+N.fmt(el.c,2)); lines.push('离心率 e,'+N.fmt(el.e,3)); lines.push('参数角 φ,'+N.fmt(el.phi,0)+'°'); lines.push(kvLine('P', N.coord(el.px,el.py,2))); lines.push('|PF₁|,'+N.fmt(el.r1,2)); lines.push('|PF₂|,'+N.fmt(el.r2,2)); lines.push('和,'+N.fmt(el.sum,2));
  }else if(k==='seq'){
    var sq=sequenceInfo(P.seq);
    name='数学演示-数列与求和.csv';
    lines=['项目,数值']; lines.push('类型,'+(sq.isA?'等差数列':'等比数列')); lines.push('首项 a₁,'+N.fmt(sq.a1,1)); lines.push(sq.isA?'公差 d,'+N.fmt(sq.d,1):'公比 q,'+N.fmt(sq.q,1)); lines.push('项数 n,'+sq.n); lines.push('第 n 项 aₙ,'+N.fmt(sq.term,2)); lines.push('前 n 项和 Sₙ,'+N.fmt(sq.sum,2)); lines.push('趋势,'+sq.trend); lines.push('各项,'+sq.terms.map(function(v){ return N.fmt(v,2); }).join('，'));
  }else if(k==='deriv'){
    var dv=derivInfo(P.deriv);
    name='数学演示-导数与单调性.csv';
    lines=['项目,数值']; lines.push('函数,'+cubicText(P.deriv)); lines.push('导函数,'+derivPolyText(P.deriv)); lines.push('切点 x₀,'+N.fmt(dv.x0,2)); lines.push('f(x₀),'+N.fmt(dv.fx,2)); lines.push('f′(x₀) 切线斜率,'+N.fmt(dv.k,2)); lines.push('切线方程,'+tangentText(dv).split('：')[1]); lines.push('极值点,'+extremaText(dv)); lines.push(kvLine('单调性', monoText(dv)));
  }else if(k==='prob'){
    name='数学演示-二项分布与概率.csv';
    lines=probCsvLines();
  }else if(k==='solid'){
    name='数学演示-立体几何与2.5D投影.csv';
    lines=solidCsvLines();
  }else if(k==='stats'){
    name='数学演示-频率分布直方图与数字特征.csv';
    lines=statsCsvLines();
  }else if(k==='hyper'){
    name='数学演示-双曲线与渐近线.csv';
    lines=hyperCsvLines();
  }else if(k==='parabola'){
    name='数学演示-抛物线与焦点准线.csv';
    lines=parabolaCsvLines();
  }else if(k==='normal'){
    name='数学演示-正态分布与3σ原则.csv';
    lines=normalCsvLines();
  }else if(k==='regression'){
    name='数学演示-线性回归与最小二乘.csv';
    lines=regressionCsvLines();
  }else if(k==='indep'){
    name='数学演示-独立性检验与列联表.csv';
    lines=indepCsvLines();
  }else if(k==='triangle'){
    name='数学演示-解三角形与正余弦定理.csv';
    lines=triangleCsvLines();
  }else if(k==='binomial'){
    name='数学演示-计数原理与二项式定理.csv';
    lines=binomialCsvLines();
  }else if(k==='perm'){
    name='数学演示-排列与组合.csv';
    lines=permCsvLines();
  }else if(k==='hypergeo'){
    name='数学演示-超几何分布.csv';
    lines=hypergeoCsvLines();
  }else if(k==='condprob'){
    name='数学演示-条件概率与事件独立性.csv';
    lines=condprobCsvLines();
  }else if(k==='explog'){
    name='数学演示-指数函数与对数函数.csv';
    lines=explogCsvLines();
  }else if(k==='complex'){
    name='数学演示-复数与复平面.csv';
    lines=complexCsvLines();
  }else if(k==='zero'){
    name='数学演示-函数零点与二分法.csv';
    lines=zeroCsvLines();
  }else if(k==='ineq'){
    name='数学演示-基本不等式与均值链.csv';
    lines=ineqCsvLines();
  }else{
    name='数学演示-全概率公式与贝叶斯公式.csv';
    lines=bayesCsvLines();
  }
  lines=lines.map(function(l){ return Array.isArray(l) ? l.map(csvEsc).join(',') : l; });
  if(T.downloadCsv) T.downloadCsv(name,lines);
  setMsg('已导出 CSV：'+name);
  return lines;
}
function summaryCurrent(){
  var k=state.key;
  if(k==='func'){
    var p=P.func, q=quadRoots(p.a,p.h,p.k);
    return '顶点 V'+N.coord(p.h,p.k,2)+'；对称轴 x = '+N.fmt(p.h,2)+'；Δ = '+N.fmt(q.disc,2)+'；'+q.text+'；值域 '+$('funcRangeMetric').textContent;
  }
  if(k==='trig'){
    var i=trigInfo(P.trig.theta);
    return 'θ = '+N.fmt(P.trig.theta,0)+'° = '+N.fmt(i.rad,3)+' rad；sin θ = '+N.fmt(i.sin,3)+'，cos θ = '+N.fmt(i.cos,3)+'，tan θ = '+(i.tan===null?'不存在':N.fmt(i.tan,3))+'；'+i.quad;
  }
  if(k==='vector'){
    var v=vectorInfo(P.vector);
    return 'a = ('+N.fmt(P.vector.ax,1)+', '+N.fmt(P.vector.ay,1)+')，b = ('+N.fmt(P.vector.bx,1)+', '+N.fmt(P.vector.by,1)+')；a·b = '+N.fmt(v.dot,2)+'，|a| = '+N.fmt(v.ma,2)+'，|b| = '+N.fmt(v.mb,2)+'，θ = '+(v.angle===null?'—':N.deg(v.angle,1))+'；'+v.rel;
  }
  if(k==='ellipse'){
    var el=ellipseInfo(P.ellipse);
    return 'x²/'+N.fmt(el.a*el.a,2)+' + y²/'+N.fmt(el.b*el.b,2)+' = 1；a = '+N.fmt(el.a,2)+'，b = '+N.fmt(el.b,2)+'，c = '+N.fmt(el.c,2)+'，e = '+N.fmt(el.e,3)+'；|PF₁| + |PF₂| = '+N.fmt(el.sum,2)+' = 2a';
  }
  if(k==='seq'){
    var s=sequenceInfo(P.seq);
    return (s.isA?'等差数列':'等比数列')+'：a₁ = '+N.fmt(s.a1,1)+'，'+(s.isA?'d = '+N.fmt(s.d,1):'q = '+N.fmt(s.q,1))+'，n = '+s.n+'；aₙ = '+N.fmt(s.term,2)+'，Sₙ = '+N.fmt(s.sum,2)+'；'+s.trend;
  }
  if(k==='deriv'){
    var d=derivInfo(P.deriv);
    return cubicText(P.deriv)+'；'+derivPolyText(P.deriv)+'；f(x₀) = '+N.fmt(d.fx,2)+'，f′(x₀) = '+N.fmt(d.k,2)+'；'+tangentText(d)+'；'+extremaText(d)+'；'+monoText(d);
  }
  if(k==='prob'){
    var pb=probInfo(P.prob);
    return 'X ~ B('+pb.n+', '+N.fmt(pb.p,2)+')；P(X = '+pb.k+') = '+N.fmt(pb.pk,4)+'；E(X) = '+N.fmt(pb.mean,2)+'，D(X) = '+N.fmt(pb.variance,2)+'，σ = '+N.fmt(pb.sigma,3)+'；最可能取值：'+pb.modeText;
  }
  if(k==='solid'){
    var sd=solidInfo(P.solid);
    return '棱长 a = '+N.fmt(sd.a,1)+'；底面对角线 AC = '+N.fmt(sd.ac,2)+'，体对角线 AC₁ = '+N.fmt(sd.diag,2)+'；AC₁ 与底面 ABCD 所成角 θ ≈ '+N.fmt(sd.angleDeg,2)+'°；V = '+N.fmt(sd.vol,2)+'，S = '+N.fmt(sd.surf,2)+'；投影 θ = '+N.fmt(sd.theta,0)+'°，φ = '+N.fmt(sd.phi,0)+'°';
  }
  if(k==='stats'){
    var st=statsInfo(P.stats);
    return 'n = '+st.n+'，组距 = '+st.binWidth+'；x̄ = '+N.fmt(st.mean,2)+'，中位数 = '+N.fmt(st.median,2)+'，s = '+N.fmt(st.std,3)+'；P'+st.q+' = '+N.fmt(st.pct,2)+'；当前组 ['+st.cur.lo+', '+st.cur.hi+st.cur.suffix+'：频数 '+st.cur.count+'，频率 '+N.fmt(st.cur.freq,3)+'，频率/组距 = '+N.fmt(st.cur.density,4);
  }
  if(k==='parabola'){
    var pa=parabolaInfo(P.parabola);
    return 'y² = 2px = '+N.fmt(2*pa.p,2)+'x；p = '+N.fmt(pa.p,2)+'，焦点 F'+N.coord(pa.fx,0,2)+'，准线 x = '+N.fmt(pa.hx,2)+'；点 P'+N.coord(pa.px,pa.py,2)+'；|PF| = |PH| = '+N.fmt(pa.r,2)+'；通径 2p = '+N.fmt(pa.lr,2);
  }
  if(k==='normal'){
    var no=normalInfo(P.normal);
    return 'X ~ N('+N.fmt(no.mu,2)+', '+N.fmt(no.sigma,2)+'²)；μ = '+N.fmt(no.mu,2)+'，σ = '+N.fmt(no.sigma,2)+'；P(|X − μ| < '+N.fmt(no.k,2)+'σ) = '+N.fmt(no.prob,4)+'（'+N.fmt(no.prob*100,2)+'%）；区间 ['+N.fmt(no.lo,2)+', '+N.fmt(no.hi,2)+']；3σ 原则：'+N.fmt(no.p1*100,2)+'% / '+N.fmt(no.p2*100,2)+'% / '+N.fmt(no.p3*100,2)+'%';
  }
  if(k==='regression'){
    var rg=regInfo(P.regression);
    return 'ŷ = '+N.fmt(rg.b,4)+'x'+(rg.a>=0?' + ':' − ')+N.fmt(Math.abs(rg.a),4)+'；样本中心 ('+N.fmt(rg.xbar,2)+', '+N.fmt(rg.ybar,2)+')；r = '+N.fmt(rg.r,4)+'，R² = '+N.fmt(rg.r2,4)+'；残差平方和 Q = '+N.fmt(rg.q,4);
  }
  if(k==='indep'){
    var ig=indepInfo(P.indep);
    return 'a = '+ig.a+'，b = '+ig.b+'，c = '+ig.c+'，d = '+ig.d+'，n = '+ig.n+'；χ² = '+N.fmt(ig.chi,3)+'，df = 1，P ≈ '+N.fmt(ig.pv,4)+'；'+ig.text;
  }
  if(k==='triangle'){
    var ti=triangleInfo(P.triangle);
    return 'a = '+N.fmt(ti.a,1)+'，b = '+N.fmt(ti.b,1)+'，C = '+N.fmt(ti.C,0)+'°；c = '+N.fmt(ti.c,4)+'；A ≈ '+N.fmt(ti.A,2)+'°，B ≈ '+N.fmt(ti.B,2)+'°；S = '+N.fmt(ti.area,4)+'；R = '+N.fmt(ti.R,4)+'；'+((ti.iso?'等腰':'')+ti.kind);
  }
  if(k==='binomial'){
    var bi=binomialInfo(P.binomial);
    return '(a + b)'+supText(bi.n)+' 展开式中 k = '+bi.k+'；C('+bi.n+', '+bi.k+') = '+bi.coef+'，T'+subText(bi.k+1)+' = '+bi.term+'；对称系数 C('+bi.n+', '+(bi.n-bi.k)+') = '+bi.sym+'；系数和 ΣC('+bi.n+', k) = 2'+supText(bi.n)+' = '+bi.sum+'；最大系数 '+bi.maxLabel;
  }
  if(k==='perm'){
    var pm=permInfo(P.perm);
    return 'n = '+pm.n+'，m = '+pm.m+'，'+pm.label+'：'+pm.sym+'('+pm.n+', '+pm.m+') = '+pm.value+'；排列数 A('+pm.n+', '+pm.m+') = '+pm.A+'；A = C × '+pm.m+'! = '+pm.C+' × '+pm.mf+' = '+pm.A+'；互补组合数 C('+pm.n+', '+(pm.n-pm.m)+') = '+pm.comp;
  }
  if(k==='hypergeo'){
    var hg=hypergeoInfo(P.hypergeo);
    return 'N = '+hg.N+'，M = '+hg.M+'，n = '+hg.n+'，k = '+hg.k+'；P(X = '+hg.k+') = '+N.fmt(hg.pk,4)+'；E(X) = '+N.fmt(hg.mean,4)+'，D(X) = '+N.fmt(hg.variance,4)+'，σ ≈ '+N.fmt(hg.sigma,4)+'；最可能值 '+hg.modeText;
  }
  if(k==='condprob'){
    var cp=condprobInfo(P.condprob);
    return 'P(A) = '+N.fmt(cp.pA,2)+'，P(B) = '+N.fmt(cp.pB,2)+'，P(A∩B) = '+N.fmt(cp.pAB,2)+'；P(B|A) = '+N.fmt(cp.condBA,4)+'，P(A|B) = '+N.fmt(cp.condAB,4)+'；P(A)P(B) = '+N.fmt(cp.prod,4)+'，P(A∪B) = '+N.fmt(cp.union,4)+'；当前视角 P(B|A) / P(A|B) 对应 '+cp.activeLabel+' = '+N.fmt(cp.activeCond,4)+'；'+cp.rel;
  }
  if(k==='bayes'){
    var by=bayesInfo(P.bayes);
    return '先验 P(A) = '+N.fmt(by.prior*100,2)+'%，P(B|A) = '+N.fmt(by.sens,2)+'，P(B|Aᶜ) = '+N.fmt(by.fpr,2)+'；全概率 P(B) = '+N.fmt(by.pB*100,2)+'%；后验 P(A|B) = '+N.fmt(by.post*100,2)+'%，P(Aᶜ|B) = '+N.fmt(by.postNeg*100,2)+'%；LR⁺ = '+N.fmt(by.lr,2)+'；每 100 人约 '+by.tpN+' 真阳性、'+by.fpN+' 假阳性、'+by.fnN+' 假阴性、'+by.tnN+' 真阴性';
  }
  if(k==='explog'){
    var el=expLogInfo(P.explog);
    if(el.degenerate) return 'a = 1：y = 1ˣ = 1 为常函数，log_a x 无定义；反函数关系要求底数 a > 0 且 a ≠ 1；x₀ = '+N.fmt(el.x0,2);
    return 'y = aˣ 与 y = log_a x（a = '+N.fmt(el.a,1)+'，'+(el.mode==='inc'?'a > 1 增函数':'0 < a < 1 减函数')+'）；过定点 (0, 1) 与 (1, 0)，图像关于 y = x 对称；x₀ = '+N.fmt(el.x0,2)+'：a^x₀ = '+N.fmt(el.y0,4)+'，'+(el.lx===null?'log_a x₀ 无定义（x₀ ≤ 0）':'log_a x₀ = '+N.fmt(el.lx,4))+'，对称点 P′('+N.fmt(el.y0,4)+', '+N.fmt(el.x0,2)+')；log_a(a^x₀) = x₀';
  }
  if(k==='complex'){
    var cx=complexInfo(P.complex), rs=complexResName(cx);
    var head='z = '+fmtZ(cx.a,cx.b,2)+'，w = '+fmtZ(cx.c,cx.d,2)+'；|z| = '+N.fmt(cx.mz,4)+'，'+(cx.az===null?'arg z 无定义':'arg z = '+N.fmt(cx.az,2)+'°')+'；|w| = '+N.fmt(cx.mw,4)+'，'+(cx.aw===null?'arg w 无定义':'arg w = '+N.fmt(cx.aw,2)+'°')+'；z̄ = '+fmtZ(cx.conjRe,cx.conjIm,2)+'，z·z̄ = '+N.fmt(cx.conjProd,4)+'；';
    if(!cx.res) return head+'w = 0，z÷w 无定义。';
    var rel=cx.mode==='mul'?'|z·w| = |z|·|w|，arg(z·w) = arg z + arg w（mod 360°）':'|z÷w| = |z|/|w|，arg(z÷w) = arg z − arg w（mod 360°）';
    return head+rs+' = '+fmtZ(cx.res.re,cx.res.im,2)+'；|'+rs+'| = '+N.fmt(cx.mr,4)+'，'+(cx.ar===null?'辐角无定义':'arg('+rs+') = '+N.fmt(cx.ar,2)+'°')+'；'+rel;
  }
  if(k==='zero'){
    var zr=zeroInfo(P.zero);
    if(!zr.valid) return '区间 ['+N.fmt(zr.lo,1)+', '+N.fmt(zr.hi,1)+'] 两端函数值同号，二分法不适用；f(a) = '+N.fmt(zr.fa,4)+'，f(b) = '+N.fmt(zr.fb,4)+'；中点 m = '+N.fmt(zr.mid,4)+'，f(m) = '+N.fmt(zr.fm,4);
    return zeroPoly(zr.c)+' = 0 的零点近似值为 m = '+N.fmt(zr.mid,4)+'（二分 '+zr.kInt+' 次）；当前区间 ['+N.fmt(zr.L,4)+', '+N.fmt(zr.R,4)+']，区间长度 '+N.fmt(zr.len,4)+'；f(a) = '+N.fmt(zr.fa,4)+'，f(b) = '+N.fmt(zr.fb,4)+'，f(m) = '+N.fmt(zr.fm,4)+'；参考零点 x* ≈ '+N.fmt(zr.root,4)+'，误差 |m − x*| = '+N.fmt(zr.err,4);
  }
  if(k==='ineq'){
    var iq=ineqInfo(P.ineq);
    return 'a = '+N.fmt(iq.a,1)+'，b = '+N.fmt(iq.b,1)+'（'+(iq.equal?'a = b，取等号':'a ≠ b，严格不等')+'）；H = '+N.fmt(iq.H,4)+' ≤ G = '+N.fmt(iq.G,4)+' ≤ A = '+N.fmt(iq.A,4)+' ≤ Q = '+N.fmt(iq.Q,4)+'；a + b = '+N.fmt(iq.sum,2)+'，ab = '+N.fmt(iq.prod,2)+'；a/b + b/a = '+N.fmt(iq.ratio,2)+'；和定积最大 (a+b)²/4 = '+N.fmt(iq.sum*iq.sum/4,2)+'，积定和最小 2√(ab) = '+N.fmt(2*Math.sqrt(iq.prod),2)+'；当且仅当 a = b 时取等号。';
  }
  var hp=hyperInfo(P.hyper);
  return 'x²/'+N.fmt(hp.a*hp.a,2)+' − y²/'+N.fmt(hp.b*hp.b,2)+' = 1；a = '+N.fmt(hp.a,2)+'，b = '+N.fmt(hp.b,2)+'，c = '+N.fmt(hp.c,2)+'，e = '+N.fmt(hp.e,3)+'；渐近线 y = ±'+N.fmt(hp.slope,3)+'x；|PF₁| = '+N.fmt(hp.r1,2)+'，|PF₂| = '+N.fmt(hp.r2,2)+'，差 = '+N.fmt(hp.diff,2)+' = 2a';
}
function saveCurrent(){
  var k=state.key;
  if(window.LabNotebook&&window.LabNotebook.add){
    var sum=summaryCurrent(), note='';
    if(k==='func'){
      var pf=P.func;
      note='a = '+N.fmt(pf.a,1)+'，h = '+N.fmt(pf.h,1)+'，k = '+N.fmt(pf.k,1)+'；';
      sum=sum.replace('Δ = ','判别式 Δ = ');
    }
    window.LabNotebook.add({lab:'数学演示',experiment:META[k].title,summary:sum});
    if(window.LabDataBridge&&typeof window.LabDataBridge.record3D==='function'){
      window.LabDataBridge.record3D({source:'math-lab',subject:'math',stationId:'',experiment:'数学演示 · '+META[k].title,summary:note+sum});
    }
    setMsg('已保存到记录本：'+META[k].title);
  }else{
    setMsg('记录本未加载');
  }
}
function bindRange(id,handler){
  var el=$(id); if(!el) return;
  el.addEventListener('input',function(){ handler(Number(el.value)); });
}
function bindModuleEvents(){
  $$('.subtab[data-math]').forEach(function(btn){ btn.addEventListener('click',function(){ stopTour(); setModule(btn.dataset.math); setMsg(''); syncNav(); }); });
  KEYS.forEach(function(k){
    var cap=k.charAt(0).toUpperCase()+k.slice(1);
    var demoBtn=$('math'+cap+'Demo'); if(demoBtn) demoBtn.addEventListener('click',function(){ demo(k); setMsg(state.anim?'自动演示中…':'已暂停自动演示'); });
    var resetBtn=$('math'+cap+'Reset'); if(resetBtn) resetBtn.addEventListener('click',function(){ if(state.key!==k) setModule(k,{silentHash:true}); resetCurrent(); });
    var saveBtn=$('math'+cap+'Save'); if(saveBtn) saveBtn.addEventListener('click',function(){ if(state.key!==k) setModule(k); saveCurrent(); });
    var csvBtn=$('math'+cap+'Csv'); if(csvBtn) csvBtn.addEventListener('click',function(){ if(state.key!==k) setModule(k); csvCurrent(); });
  });
  bindRange('funcA',function(v){ setParams('func',{a:v}); setMsg(''); });
  bindRange('funcH',function(v){ setParams('func',{h:v}); setMsg(''); });
  bindRange('funcK',function(v){ setParams('func',{k:v}); setMsg(''); });
  (function(){
    var cvs=$('mathFuncCanvas'); if(!cvs) return;
    cvs.tabIndex=0;
    cvs.setAttribute('aria-label',(cvs.getAttribute('aria-label')||'二次函数图像')+'；按左右方向键微调二次项系数 a');
    cvs.addEventListener('keydown',function(e){
      if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft') return;
      var inp=$('funcA'); if(!inp) return;
      e.preventDefault();
      var step=parseFloat(inp.step)||0.1;
      var v=Math.max(parseFloat(inp.min),Math.min(parseFloat(inp.max),parseFloat(inp.value)+(e.key==='ArrowRight'?step:-step)));
      inp.value=String(v); inp.dispatchEvent(new Event('input',{bubbles:true}));
    });
  })();
  bindRange('trigTheta',function(v){ setParams('trig',{theta:v}); setMsg(''); });
  bindRange('vecAx',function(v){ setParams('vector',{ax:v}); setMsg(''); });
  bindRange('vecAy',function(v){ setParams('vector',{ay:v}); setMsg(''); });
  bindRange('vecBx',function(v){ setParams('vector',{bx:v}); setMsg(''); });
  bindRange('vecBy',function(v){ setParams('vector',{by:v}); setMsg(''); });
  bindRange('ellA',function(v){ setParams('ellipse',{a:v}); setMsg(''); });
  bindRange('ellC',function(v){ setParams('ellipse',{c:v}); setMsg(''); });
  bindRange('ellPhi',function(v){ setParams('ellipse',{phi:v}); setMsg(''); });
  bindRange('seqA1',function(v){ setParams('seq',{a1:v}); setMsg(''); });
  bindRange('seqD',function(v){ setParams('seq',{d:v}); setMsg(''); });
  bindRange('seqQ',function(v){ setParams('seq',{q:v}); setMsg(''); });
  bindRange('seqN',function(v){ setParams('seq',{n:v}); setMsg(''); });
  bindRange('derivA',function(v){ setParams('deriv',{a:v}); setMsg(''); });
  bindRange('derivB',function(v){ setParams('deriv',{b:v}); setMsg(''); });
  bindRange('derivC',function(v){ setParams('deriv',{c:v}); setMsg(''); });
  bindRange('derivX',function(v){ setParams('deriv',{x0:v}); setMsg(''); });
  bindRange('probN',function(v){ setParams('prob',{n:v}); setMsg(''); });
  bindRange('probP',function(v){ setParams('prob',{p:v}); setMsg(''); });
  bindRange('probK',function(v){ setParams('prob',{k:v}); setMsg(''); });
  bindRange('solidA',function(v){ setParams('solid',{a:v}); setMsg(''); });
  bindRange('solidTheta',function(v){ setParams('solid',{theta:v}); setMsg(''); });
  bindRange('solidPhi',function(v){ setParams('solid',{phi:v}); setMsg(''); });
  bindRange('statsQ',function(v){ setParams('stats',{q:v}); setMsg(''); });
  bindRange('hyperA',function(v){ setParams('hyper',{a:v}); setMsg(''); });
  bindRange('hyperB',function(v){ setParams('hyper',{b:v}); setMsg(''); });
  bindRange('hyperT',function(v){ setParams('hyper',{t:v}); setMsg(''); });
  bindRange('parabolaP',function(v){ setParams('parabola',{p:v}); setMsg(''); });
  bindRange('parabolaT',function(v){ setParams('parabola',{t:v}); setMsg(''); });
  bindRange('normalMu',function(v){ setParams('normal',{mu:v}); setMsg(''); });
  bindRange('normalSigma',function(v){ setParams('normal',{sigma:v}); setMsg(''); });
  bindRange('normalK',function(v){ setParams('normal',{k:v}); setMsg(''); });
  bindRange('regSlope',function(v){ setParams('regression',{slope:v}); setMsg(''); });
  bindRange('regIntercept',function(v){ setParams('regression',{intercept:v}); setMsg(''); });
  bindRange('regNoise',function(v){ setParams('regression',{noise:v}); setMsg(''); });
  bindRange('regPull',function(v){ setParams('regression',{pull:v}); setMsg(''); });
  bindRange('indepA',function(v){ setParams('indep',{a:v}); setMsg(''); });
  bindRange('indepB',function(v){ setParams('indep',{b:v}); setMsg(''); });
  bindRange('indepC',function(v){ setParams('indep',{c:v}); setMsg(''); });
  bindRange('indepD',function(v){ setParams('indep',{d:v}); setMsg(''); });
  bindRange('triangleA',function(v){ setParams('triangle',{a:v}); setMsg(''); });
  bindRange('triangleB',function(v){ setParams('triangle',{b:v}); setMsg(''); });
  bindRange('triangleC',function(v){ setParams('triangle',{C:v}); setMsg(''); });
  bindRange('binN',function(v){ setParams('binomial',{n:v}); setMsg(''); });
  bindRange('binK',function(v){ setParams('binomial',{k:v}); setMsg(''); });
  bindRange('permN',function(v){ setParams('perm',{n:v}); setMsg(''); });
  bindRange('permM',function(v){ setParams('perm',{m:v}); setMsg(''); });
  bindRange('geoN',function(v){ setParams('hypergeo',{N:v}); setMsg(''); });
  bindRange('geoM',function(v){ setParams('hypergeo',{M:v}); setMsg(''); });
  bindRange('geoS',function(v){ setParams('hypergeo',{n:v}); setMsg(''); });
  bindRange('geoK',function(v){ setParams('hypergeo',{k:v}); setMsg(''); });
  bindRange('condPA',function(v){ setParams('condprob',{pA:v}); setMsg(''); });
  bindRange('condPB',function(v){ setParams('condprob',{pB:v}); setMsg(''); });
  bindRange('condPAB',function(v){ setParams('condprob',{pAB:v}); setMsg(''); });
  bindRange('bayesPrior',function(v){ setParams('bayes',{prior:v}); setMsg(''); });
  bindRange('bayesSens',function(v){ setParams('bayes',{sens:v}); setMsg(''); });
  bindRange('bayesFpr',function(v){ setParams('bayes',{fpr:v}); setMsg(''); });
  bindRange('explogA',function(v){ setParams('explog',{a:v}); setMsg(''); });
  bindRange('explogX',function(v){ setParams('explog',{x0:v}); setMsg(''); });
  bindRange('complexA',function(v){ setParams('complex',{a:v}); setMsg(''); });
  bindRange('complexB',function(v){ setParams('complex',{b:v}); setMsg(''); });
  bindRange('complexC',function(v){ setParams('complex',{c:v}); setMsg(''); });
  bindRange('complexD',function(v){ setParams('complex',{d:v}); setMsg(''); });
  bindRange('zeroC',function(v){ setParams('zero',{c:v}); setMsg(''); });
  bindRange('zeroLo',function(v){ setParams('zero',{lo:v}); setMsg(''); });
  bindRange('zeroHi',function(v){ setParams('zero',{hi:v}); setMsg(''); });
  bindRange('zeroK',function(v){ setParams('zero',{k:v}); setMsg(''); });
  bindRange('ineqA',function(v){ setParams('ineq',{a:v}); setMsg(''); });
  bindRange('ineqB',function(v){ setParams('ineq',{b:v}); setMsg(''); });
  $$('.math-special').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('trig',{theta:Number(btn.dataset.angle)}); setMsg(''); }); });
  $$('.math-seq-mode').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('seq',{mode:btn.dataset.mode}); setMsg(''); }); });
  $$('.math-preset-func').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('func',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-vec').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('vector',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-ellipse').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('ellipse',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-seq').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('seq',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-deriv').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('deriv',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-prob').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('prob',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-solid').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('solid',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-stats').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('stats',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-hyper').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('hyper',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-parabola').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('parabola',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-normal').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('normal',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-regression').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('regression',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-indep').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('indep',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-triangle').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('triangle',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-binomial').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('binomial',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-perm').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('perm',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-hypergeo').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('hypergeo',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-condprob').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('condprob',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-bayes').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('bayes',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-explog').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('explog',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-complex').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('complex',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-zero').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('zero',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-preset-ineq').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('ineq',JSON.parse(btn.dataset.preset)); setMsg(''); }); });
  $$('.math-complex-mode').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('complex',{mode:btn.dataset.mode}); setMsg(''); }); });
  $$('.math-cond-dir').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('condprob',{dir:btn.dataset.dir}); setMsg(''); }); });
  $$('.math-bayes-focus').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('bayes',{focus:btn.dataset.focus}); setMsg(''); }); });
  $$('.math-perm-mode').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('perm',{mode:btn.dataset.mode}); setMsg(''); }); });
  $$('.math-stats-bin').forEach(function(btn){ btn.addEventListener('click',function(){ setParams('stats',{binWidth:Number(btn.dataset.width)}); setMsg(''); }); });
  var tcv=$('mathTrigCanvas');
  if(tcv){
    var dragging=false;
    function setFromPointer(ev){
      var g=state.trigGeom, r=tcv.getBoundingClientRect();
      if(!g) return;
      var x=ev.clientX-r.left, y=ev.clientY-r.top;
      if(x>g.leftW) return;
      var ang=Math.atan2(-(y-g.cy),x-g.cx)*180/Math.PI;
      setParams('trig',{theta:Math.round(((ang%360)+360)%360)});
    }
    tcv.addEventListener('pointerdown',function(ev){ dragging=true; try{tcv.setPointerCapture(ev.pointerId);}catch(e){} setFromPointer(ev); });
    tcv.addEventListener('pointermove',function(ev){ if(dragging) setFromPointer(ev); });
    tcv.addEventListener('pointerup',function(){ dragging=false; });
    tcv.addEventListener('pointercancel',function(){ dragging=false; });
  }
  var vcv=$('mathVecCanvas');
  if(vcv){
    var vdrag='';
    function hitVec(ev){
      var g=state.vecGeom; if(!g) return '';
      var r=vcv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
      var ax=g.map.x(P.vector.ax), ay=g.map.y(P.vector.ay), bx=g.map.x(P.vector.bx), by=g.map.y(P.vector.by);
      var da=Math.sqrt((x-ax)*(x-ax)+(y-ay)*(y-ay)), db=Math.sqrt((x-bx)*(x-bx)+(y-by)*(y-by));
      if(da<20&&da<=db) return 'a'; if(db<20) return 'b'; return '';
    }
    function moveVec(ev){
      var g=state.vecGeom; if(!g||!vdrag) return;
      var r=vcv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
      var wx=(x-(vcv.clientWidth/2))/g.map.s, wy=(vcv.clientHeight/2-y)/g.map.s;
      if(vdrag==='a') setParams('vector',{ax:wx,ay:wy}); else setParams('vector',{bx:wx,by:wy});
    }
    vcv.addEventListener('pointerdown',function(ev){ vdrag=hitVec(ev); if(vdrag){ try{vcv.setPointerCapture(ev.pointerId);}catch(e){} moveVec(ev); } });
    vcv.addEventListener('pointermove',function(ev){ if(vdrag) moveVec(ev); });
    vcv.addEventListener('pointerup',function(){ vdrag=''; });
    vcv.addEventListener('pointercancel',function(){ vdrag=''; });
  }
  var ecv=$('mathEllipseCanvas');
  if(ecv){
    var edrag=false;
    function setEllipsePointer(ev){
      var g=state.ellGeom; if(!g) return;
      var r=ecv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
      var cx=ecv.clientWidth/2, cy=ecv.clientHeight/2;
      var wx=(x-cx)/g.map.s, wy=(cy-y)/g.map.s;
      var ang=Math.atan2(wy/g.b,wx/P.ellipse.a)*180/Math.PI;
      setParams('ellipse',{phi:Math.round(ang)});
    }
    ecv.addEventListener('pointerdown',function(ev){ edrag=true; try{ecv.setPointerCapture(ev.pointerId);}catch(e){} setEllipsePointer(ev); });
    ecv.addEventListener('pointermove',function(ev){ if(edrag) setEllipsePointer(ev); });
    ecv.addEventListener('pointerup',function(){ edrag=false; });
    ecv.addEventListener('pointercancel',function(){ edrag=false; });
  }
  var scv=$('mathSeqCanvas');
  if(scv){
    scv.addEventListener('pointerdown',function(ev){
      var g=state.seqGeom; if(!g) return;
      var r=scv.getBoundingClientRect(), x=ev.clientX-r.left;
      var wx=g.map.xr[0]+(x-g.pad)/(r.width-2*g.pad)*(g.map.xr[1]-g.map.xr[0]);
      setParams('seq',{n:clamp(Math.round(wx),1,12)});
      setMsg('');
    });
  }
  var dcv=$('mathDerivCanvas');
  if(dcv){
    var ddrag=false;
    function setDerivPointer(ev){
      var g=state.derivGeom; if(!g) return;
      var r=dcv.getBoundingClientRect(), x=ev.clientX-r.left;
      var wx=g.map.xr[0]+(x-g.pad)/(r.width-2*g.pad)*(g.map.xr[1]-g.map.xr[0]);
      setParams('deriv',{x0:clamp(wx,-3,3)});
    }
    dcv.addEventListener('pointerdown',function(ev){ ddrag=true; try{dcv.setPointerCapture(ev.pointerId);}catch(e){} setDerivPointer(ev); });
    dcv.addEventListener('pointermove',function(ev){ if(ddrag) setDerivPointer(ev); });
    dcv.addEventListener('pointerup',function(){ ddrag=false; });
    dcv.addEventListener('pointercancel',function(){ ddrag=false; });
  }
  var pcv=$('mathProbCanvas');
  if(pcv){
    pcv.addEventListener('pointerdown',function(ev){
      var g=state.probGeom; if(!g) return;
      var r=pcv.getBoundingClientRect(), x=ev.clientX-r.left;
      var wx=g.map.xr[0]+(x-g.pad)/(r.width-2*g.pad)*(g.map.xr[1]-g.map.xr[0]);
      setParams('prob',{k:clamp(Math.round(wx),0,g.n)});
      setMsg('');
    });
  }
  var solcv=$('mathSolidCanvas');
  if(solcv){
    var sdrag=null;
    solcv.addEventListener('pointerdown',function(ev){
      sdrag={x:ev.clientX,y:ev.clientY,theta:P.solid.theta,phi:P.solid.phi};
      try{ solcv.setPointerCapture(ev.pointerId); }catch(e){}
    });
    solcv.addEventListener('pointermove',function(ev){
      if(!sdrag) return;
      var dx=ev.clientX-sdrag.x, dy=ev.clientY-sdrag.y;
      setParams('solid',{theta:sdrag.theta+dx*0.8,phi:sdrag.phi-dy*0.4});
      setMsg('');
    });
    solcv.addEventListener('pointerup',function(){ sdrag=null; });
    solcv.addEventListener('pointercancel',function(){ sdrag=null; });
  }
  var stcv=$('mathStatsCanvas');
  if(stcv){
    stcv.addEventListener('pointerdown',function(ev){
      var g=state.statsGeom; if(!g) return;
      var r=stcv.getBoundingClientRect(), x=ev.clientX-r.left;
      var wx=g.map.xr[0]+(x-g.pad)/(r.width-2*g.pad)*(g.map.xr[1]-g.map.xr[0]);
      setParams('stats',{sel:clamp(Math.floor((wx-50)/g.binWidth),0,g.binCount-1)});
      setMsg('');
    });
  }
  var hcv=$('mathHyperCanvas');
  if(hcv){
    var hdrag=false;
    function setHyperPointer(ev){
      var g=state.hyperGeom; if(!g) return;
      var r=hcv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
      var wx=(x-g.w/2)/g.map.s, wy=(g.h/2-y)/g.map.s, info=hyperInfo(P.hyper);
      var tx=clamp(Math.abs(wx)/info.a,1,Math.cosh(1.2));
      var tt=Math.acosh(tx)*(wy<0?-1:1);
      setParams('hyper',{t:tt}); setMsg('');
    }
    hcv.addEventListener('pointerdown',function(ev){
      var r=hcv.getBoundingClientRect(), x=ev.clientX-r.left;
      if(x<r.width*0.5) return;
      hdrag=true; try{hcv.setPointerCapture(ev.pointerId);}catch(e){}
      setHyperPointer(ev);
    });
    hcv.addEventListener('pointermove',function(ev){ if(hdrag) setHyperPointer(ev); });
    hcv.addEventListener('pointerup',function(){ hdrag=false; });
    hcv.addEventListener('pointercancel',function(){ hdrag=false; });
  }
  var parcv=$('mathParabolaCanvas');
  if(parcv){
    var pardrag=false;
    function setParabolaPointer(ev){
      var g=state.parabolaGeom; if(!g) return;
      var r=parcv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
      var wx=(x-g.w/2)/g.map.s, wy=(g.h/2-y)/g.map.s;
      if(wx<0) wx=0;
      var tt=Math.sqrt(2*wx/P.parabola.p)*(wy<0?-1:1);
      setParams('parabola',{t:tt}); setMsg('');
    }
    parcv.addEventListener('pointerdown',function(ev){ pardrag=true; try{parcv.setPointerCapture(ev.pointerId);}catch(e){} setParabolaPointer(ev); });
    parcv.addEventListener('pointermove',function(ev){ if(pardrag) setParabolaPointer(ev); });
    parcv.addEventListener('pointerup',function(){ pardrag=false; });
    parcv.addEventListener('pointercancel',function(){ pardrag=false; });
  }
  var ncv=$('mathNormalCanvas');
  if(ncv){
    var ndrag=false;
    function setNormalPointer(ev){
      var g=state.normalGeom; if(!g) return;
      var r=ncv.getBoundingClientRect(), x=ev.clientX-r.left;
      var wx=g.xmin+(x-g.padL)/(g.w-g.padL-g.padR)*(g.xmax-g.xmin);
      var kk=Math.abs(wx-P.normal.mu)/P.normal.sigma;
      setParams('normal',{k:kk}); setMsg('');
    }
    ncv.addEventListener('pointerdown',function(ev){ ndrag=true; try{ncv.setPointerCapture(ev.pointerId);}catch(e){} setNormalPointer(ev); });
    ncv.addEventListener('pointermove',function(ev){ if(ndrag) setNormalPointer(ev); });
    ncv.addEventListener('pointerup',function(){ ndrag=false; });
    ncv.addEventListener('pointercancel',function(){ ndrag=false; });
  }
  var rgcv=$('mathRegressionCanvas');
  if(rgcv){
    var rgdrag=null;
    function moveRegPointer(ev){
      var g=state.regGeom; if(!g||!rgdrag) return;
      var r=rgcv.getBoundingClientRect(), y=ev.clientY-r.top;
      var worldDelta=-(y-rgdrag.y)/(g.h-2*g.pad)*(g.yr[1]-g.yr[0]);
      setParams('regression',{pull:rgdrag.pull+worldDelta}); setMsg('');
    }
    rgcv.addEventListener('pointerdown',function(ev){
      var r=rgcv.getBoundingClientRect(), y=ev.clientY-r.top;
      rgdrag={y:y,pull:P.regression.pull}; try{rgcv.setPointerCapture(ev.pointerId);}catch(e){}
      moveRegPointer(ev);
    });
    rgcv.addEventListener('pointermove',function(ev){ if(rgdrag) moveRegPointer(ev); });
    rgcv.addEventListener('pointerup',function(){ rgdrag=null; });
    rgcv.addEventListener('pointercancel',function(){ rgdrag=null; });
  }
  var igcv=$('mathIndepCanvas');
  if(igcv){
    var igdrag=null;
    function cellHit(ev){
      var g=state.indepGeom; if(!g) return '';
      var r=igcv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
      for(var i=0;i<g.cells.length;i++){
        var c=g.cells[i];
        if(x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h) return c.k;
      }
      return '';
    }
    igcv.addEventListener('pointerdown',function(ev){
      var k=cellHit(ev); if(!k) return;
      igdrag={k:k,x:ev.clientX,val:P.indep[k]}; try{igcv.setPointerCapture(ev.pointerId);}catch(e){}
    });
    igcv.addEventListener('pointermove',function(ev){
      if(!igdrag) return;
      var delta=Math.round((ev.clientX-igdrag.x)/5), patch={};
      patch[igdrag.k]=igdrag.val+delta; setParams('indep',patch); setMsg('');
    });
    igcv.addEventListener('pointerup',function(){ igdrag=null; });
    igcv.addEventListener('pointercancel',function(){ igdrag=null; });
  }
  var trcv=$('mathTriangleCanvas');
  if(trcv){
    var trdrag='', trbase=null;
    function triPoint(ev){
      var g=trbase||state.triangleGeom; if(!g) return null;
      var r=trcv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
      return {g:g,x:x,y:y,wx:(x-g.ox)/g.s,wy:(g.oy-y)/g.s};
    }
    function triMove(ev){
      var p=triPoint(ev); if(!p||!trdrag) return;
      var wx=p.wx, wy=p.wy;
      if(trdrag==='B'){ setParams('triangle',{a:clamp(wx,2,10)}); return; }
      var bNew=Math.sqrt(wx*wx+wy*wy), ang=Math.atan2(wy,wx)*180/Math.PI;
      if(trdrag==='A'){ setParams('triangle',{b:clamp(bNew,2,10),C:clamp(ang,20,160)}); return; }
      setParams('triangle',{C:clamp(ang,20,160)});
    }
    trcv.addEventListener('pointerdown',function(ev){
      var p=triPoint(ev); if(!p) return;
      var g=p.g, dA=Math.sqrt((p.x-g.ax)*(p.x-g.ax)+(p.y-g.ay)*(p.y-g.ay)), dB=Math.sqrt((p.x-g.bx)*(p.x-g.bx)+(p.y-g.by)*(p.y-g.by));
      trdrag=(dA<26&&dA<=dB)?'A':(dB<26?'B':'C'); trbase=g;
      try{trcv.setPointerCapture(ev.pointerId);}catch(e){}
      triMove(ev);
    });
    trcv.addEventListener('pointermove',function(ev){ if(trdrag) triMove(ev); });
    trcv.addEventListener('pointerup',function(){ trdrag=''; trbase=null; });
    trcv.addEventListener('pointercancel',function(){ trdrag=''; trbase=null; });
  }
  var bncv=$('mathBinomialCanvas');
  if(bncv){
    var bindrag=null;
    function binPointer(ev){
      var g=state.binomialGeom; if(!g) return null;
      var r=bncv.getBoundingClientRect();
      return {g:g,x:ev.clientX-r.left,y:ev.clientY-r.top};
    }
    function binFromBars(p){
      var g=p.g, reg=g.barsRegion, idx=clamp(Math.floor((p.x-reg.x0)/reg.slotW),0,P.binomial.n);
      setParams('binomial',{k:idx}); setMsg('');
    }
    bncv.addEventListener('pointerdown',function(ev){
      var p=binPointer(ev); if(!p) return;
      var g=p.g;
      for(var i=0;i<g.cells.length;i++){
        var c=g.cells[i];
        if(Math.abs(p.x-c.x)<=c.hw&&Math.abs(p.y-c.y)<=c.hh){
          if(c.r>=1) setParams('binomial',{n:c.r,k:c.c}); setMsg('');
          return;
        }
      }
      var reg=g.barsRegion;
      if(p.x>=reg.x0&&p.x<=reg.x1&&p.y>=reg.y0&&p.y<=reg.y1){
        bindrag=true; try{bncv.setPointerCapture(ev.pointerId);}catch(e){}
        binFromBars(p);
      }
    });
    bncv.addEventListener('pointermove',function(ev){
      if(!bindrag) return;
      var p=binPointer(ev); if(p) binFromBars(p);
    });
    bncv.addEventListener('pointerup',function(){ bindrag=null; });
    bncv.addEventListener('pointercancel',function(){ bindrag=null; });
  }
  var pmcv=$('mathPermCanvas');
  if(pmcv){
    pmcv.addEventListener('pointerdown',function(ev){
      var g=state.permGeom; if(!g) return;
      var r=pmcv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
      for(var i=0;i<g.bars.length;i++){
        var b=g.bars[i];
        if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){ setParams('perm',{mode:b.mode}); setMsg(''); return; }
      }
    });
  }
  var hgcv=$('mathHypergeoCanvas');
  if(hgcv){
    var hgdrag=false;
    function geoFromPointer(ev){
      var g=state.hypergeoGeom; if(!g) return;
      var r=hgcv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
      if(x<g.barsX-6||x>g.barsRight+6||y<g.barsTop-18||y>g.baseY+22) return;
      var idx=clamp(Math.floor((x-g.barsX)/g.slotW),0,g.hi-g.lo);
      setParams('hypergeo',{k:g.lo+idx}); setMsg('');
    }
    hgcv.addEventListener('pointerdown',function(ev){ hgdrag=true; try{hgcv.setPointerCapture(ev.pointerId);}catch(e){} geoFromPointer(ev); });
    hgcv.addEventListener('pointermove',function(ev){ if(hgdrag) geoFromPointer(ev); });
    hgcv.addEventListener('pointerup',function(){ hgdrag=false; });
    hgcv.addEventListener('pointercancel',function(){ hgdrag=false; });
  }
  var cpcv=$('mathCondprobCanvas');
  if(cpcv){
    cpcv.addEventListener('pointerdown',function(ev){
      var g=state.condGeom; if(!g) return;
      var r=cpcv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
      if(x<g.venn.x||x>g.venn.x+g.venn.w||y<g.venn.y||y>g.venn.y+g.venn.h) return;
      setParams('condprob',{dir:x<g.splitX?'BA':'AB'}); setMsg('');
    });
  }
  var bycv=$('mathBayesCanvas');
  if(bycv){
    bycv.addEventListener('pointerdown',function(ev){
      var g=state.bayesGeom; if(!g) return;
      var r=bycv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
      for(var i=0;i<g.focusRects.length;i++){
        var f=g.focusRects[i];
        if(x>=f.x&&x<=f.x+f.w&&y>=f.y&&y<=f.y+f.h){ setParams('bayes',{focus:f.key}); setMsg(''); return; }
      }
      var b=g.bar3;
      if(b&&x>=b.x&&x<=b.x+b.w&&y>=b.y-4&&y<=b.y+b.h+4){ setParams('bayes',{focus:x<b.split?'tp':'fp'}); setMsg(''); }
    });
  }
  var elcv=$('mathExplogCanvas');
  if(elcv){
    var eldrag=false;
    function setExplogPointer(ev){
      var g=state.explogGeom; if(!g) return;
      var r=elcv.getBoundingClientRect(), x=ev.clientX-r.left;
      var wx=(x-g.w/2)/g.s;
      setParams('explog',{x0:clamp(wx,-1.5,1.5)}); setMsg('');
    }
    elcv.addEventListener('pointerdown',function(ev){ eldrag=true; try{elcv.setPointerCapture(ev.pointerId);}catch(e){} setExplogPointer(ev); });
    elcv.addEventListener('pointermove',function(ev){ if(eldrag) setExplogPointer(ev); });
    elcv.addEventListener('pointerup',function(){ eldrag=false; });
    elcv.addEventListener('pointercancel',function(){ eldrag=false; });
  }
  var cpcv2=$('mathComplexCanvas');
  if(cpcv2){
    var cxdrag='';
    function complexPointer(ev){
      var g=state.complexGeom; if(!g) return null;
      var r=cpcv2.getBoundingClientRect();
      return {x:ev.clientX-r.left,y:ev.clientY-r.top,g:g};
    }
    function moveComplex(ev){
      var p=complexPointer(ev); if(!p||!cxdrag) return;
      var wx=(p.x-p.g.w/2)/p.g.map.s, wy=(p.g.h/2-p.y)/p.g.map.s;
      if(cxdrag==='z') setParams('complex',{a:clamp(wx,-4,4),b:clamp(wy,-4,4)});
      else setParams('complex',{c:clamp(wx,-4,4),d:clamp(wy,-4,4)});
      setMsg('');
    }
    cpcv2.addEventListener('pointerdown',function(ev){
      var p=complexPointer(ev); if(!p) return;
      var dz=Math.sqrt((p.x-p.g.z.x)*(p.x-p.g.z.x)+(p.y-p.g.z.y)*(p.y-p.g.z.y));
      var dw=Math.sqrt((p.x-p.g.wpt.x)*(p.x-p.g.wpt.x)+(p.y-p.g.wpt.y)*(p.y-p.g.wpt.y));
      if(dz>=22&&dw>=22) return;
      cxdrag=(dz<=dw)?'z':'w';
      try{cpcv2.setPointerCapture(ev.pointerId);}catch(e){}
      moveComplex(ev);
    });
    cpcv2.addEventListener('pointermove',function(ev){ if(cxdrag) moveComplex(ev); });
    cpcv2.addEventListener('pointerup',function(){ cxdrag=''; });
    cpcv2.addEventListener('pointercancel',function(){ cxdrag=''; });
  }
  var zcv=$('mathZeroCanvas');
  if(zcv){
    var zdrag='';
    function zeroPointerX(ev){
      var g=state.zeroGeom; if(!g) return null;
      var r=zcv.getBoundingClientRect();
      return {x:ev.clientX-r.left,g:g};
    }
    function moveZero(ev){
      var p=zeroPointerX(ev); if(!p||!zdrag) return;
      var g=p.g,wx=g.map.xr[0]+(p.x-g.map.pad)/(g.w-2*g.map.pad)*(g.map.xr[1]-g.map.xr[0]);
      if(zdrag==='lo') setParams('zero',{lo:wx}); else setParams('zero',{hi:wx});
      setMsg('');
    }
    zcv.addEventListener('pointerdown',function(ev){
      var p=zeroPointerX(ev); if(!p) return;
      var dl=Math.abs(p.x-p.g.loX), dh=Math.abs(p.x-p.g.hiX);
      if(dl>28&&dh>28) return;
      zdrag=dl<=dh?'lo':'hi';
      try{zcv.setPointerCapture(ev.pointerId);}catch(e){}
      moveZero(ev);
    });
    zcv.addEventListener('pointermove',function(ev){ if(zdrag) moveZero(ev); });
    zcv.addEventListener('pointerup',function(){ zdrag=''; });
    zcv.addEventListener('pointercancel',function(){ zdrag=''; });
  }
}
var tour=0,tourTimer=null;
function syncNav(){
  var i=KEYS.indexOf(state.key),el=document.getElementById('mathPos');
  if(el)el.textContent=(i+1)+' / '+KEYS.length+' · '+META[state.key].title;
  var pf=document.getElementById('mathProgFill');
  if(pf)pf.style.width=((i+1)/KEYS.length*100).toFixed(1)+'%';
}
function stopTour(){
  if(tourTimer){clearInterval(tourTimer);tourTimer=null;}
  tour=0;
  var b=document.getElementById('mathTour');
  if(b){b.textContent='轮播';b.classList.remove('on');b.setAttribute('aria-pressed','false');}
}
function startTour(){
  tour=1;
  var b=document.getElementById('mathTour');
  if(b){b.textContent='停止轮播';b.classList.add('on');b.setAttribute('aria-pressed','true');}
  tourTimer=setInterval(function(){
    if(document.hidden)return;
    var i=KEYS.indexOf(state.key);
    setModule(KEYS[(i+1)%KEYS.length],{silentHash:false});
    setMsg('');
    syncNav();
  },3200);
}
function stepModule(d){
  stopTour();
  var i=KEYS.indexOf(state.key);
  setModule(KEYS[(i+d+KEYS.length)%KEYS.length]);
  setMsg('');
  syncNav();
}
function init(){
  bindModuleEvents();
  syncUI();
  var initial=(location.hash||'').replace('#','');
  setModule(KEYS.indexOf(initial)>=0?initial:'func',{silentHash:true});
  syncNav();
  var prevB=document.getElementById('mathPrev'),nextB=document.getElementById('mathNext'),tourB=document.getElementById('mathTour');
  if(prevB)prevB.addEventListener('click',function(){ stepModule(-1); });
  if(nextB)nextB.addEventListener('click',function(){ stepModule(1); });
  if(tourB)tourB.addEventListener('click',function(){ if(tour)stopTour(); else startTour(); });
  window.addEventListener('hashchange',function(){
    var k=(location.hash||'').replace('#','');
    if(KEYS.indexOf(k)>=0&&k!==state.key){ setModule(k,{silentHash:true}); syncNav(); }
  });
  window.addEventListener('resize',function(){ drawModule(state.key); });
  window.addEventListener('lab-base-change',function(){ drawModule(state.key); });
}
window.MathLab={version:'3.1.0',modules:META,keys:KEYS,setModule:setModule,draw:function(k){ drawModule(k||state.key); },setParams:setParams,getParams:getParams,demo:demo,reset:resetCurrent,exportCsv:csvCurrent,save:saveCurrent,tour:{start:startTour,stop:stopTour,step:stepModule,active:function(){return !!tour;}},state:function(k){ return {current:state.key,animating:!!state.anim,params:getParams(k||state.key)}; }};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init);
else setTimeout(init,0);
})();