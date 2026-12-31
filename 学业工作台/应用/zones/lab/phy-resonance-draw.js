(function(){
'use strict';
var VERSION='1.0.0';
var FONT='"Segoe UI","Microsoft YaHei",sans-serif';
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function fmt(v,d){ if(v==null||!isFinite(v)) return '—'; d=d==null?2:d; return Number(v).toFixed(d); }
function rrect(ctx,x,y,w,h,r){
  r=Math.max(0,Math.min(r,w/2,h/2));
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}
function hexA(hex,a){
  var s=String(hex||'#a78bfa').replace('#','');
  if(s.length===3) s=s[0]+s[0]+s[1]+s[1]+s[2]+s[2];
  var n=parseInt(s,16);
  if(!isFinite(n)) return 'rgba(167,139,250,'+a+')';
  return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';
}
function txt(ctx,s,x,y,font,color,align,base){
  ctx.save();
  ctx.font=font||('10px '+FONT);
  ctx.textAlign=align||'left';
  ctx.textBaseline=base||'middle';
  ctx.fillStyle=color||'#dbeafe';
  ctx.fillText(s,x,y);
  ctx.restore();
}
function arrow(ctx,x1,y1,x2,y2,color,lw){
  var dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
  if(len<1) return;
  var ux=dx/len,uy=dy/len,hs=Math.min(6,len*0.45);
  ctx.save();
  ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=lw||1.4; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2,y2);
  ctx.lineTo(x2-ux*hs-uy*hs*0.55,y2-uy*hs+ux*hs*0.55);
  ctx.lineTo(x2-ux*hs+uy*hs*0.55,y2-uy*hs-ux*hs*0.55);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
function panelBg(ctx,R){
  rrect(ctx,R.x,R.y,R.w,R.h,12);
  ctx.fillStyle='rgba(10,24,40,.82)';
  ctx.fill();
  ctx.strokeStyle='rgba(120,160,200,.22)';
  ctx.lineWidth=1;
  ctx.stroke();
}
function drawBg(ctx,W,H){
  var bg=ctx.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,'#08111d'); bg.addColorStop(1,'#0c1a2b');
  ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='rgba(140,180,220,.055)'; ctx.lineWidth=1;
  for(var gx=28;gx<W;gx+=42){ ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,H); ctx.stroke(); }
  for(var gy=24;gy<H;gy+=42){ ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(W,gy); ctx.stroke(); }
}
function drawHeader(ctx,L,snap){
  var res=snap.res,col=res.color;
  ctx.save();
  ctx.font='700 10px '+FONT;
  var tw=ctx.measureText(res.modeShort).width;
  var pw=tw+31;
  rrect(ctx,14,7,pw,22,11);
  ctx.fillStyle=hexA(col,.14); ctx.fill();
  ctx.strokeStyle=hexA(col,.6); ctx.lineWidth=1; ctx.stroke();
  ctx.beginPath(); ctx.arc(24,18,3.2,0,Math.PI*2); ctx.fillStyle=col; ctx.fill();
  ctx.fillStyle=col; ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillText(res.modeShort,31,18.5);
  ctx.restore();
  var title=L.narrow?('阻抗与谐振 · '+res.modeShort):'阻抗与谐振 · 电感、电容对交变电流的作用';
  txt(ctx,title,14+pw+10,18.5,'600 10px '+FONT,'#cfe3f5');
  if(!L.narrow&&snap.playing){
    var pa=0.55+0.45*Math.sin((snap.clock||0)*5);
    ctx.save();
    ctx.beginPath(); ctx.arc(L.w-58,18,3.4,0,Math.PI*2);
    ctx.fillStyle='rgba(248,113,113,'+pa.toFixed(3)+')'; ctx.fill();
    ctx.restore();
    txt(ctx,'自动扫频',L.w-51,18.5,'600 9.5px '+FONT,'#fca5a5');
  }
}
function perimPoint(x0,y0,x1,y1,t){
  var w=x1-x0,h=y1-y0,total=2*(w+h);
  var d=((t%1)+1)%1*total;
  if(d<w) return {x:x0+d,y:y0};
  d-=w;
  if(d<h) return {x:x1,y:y0+d};
  d-=h;
  if(d<w) return {x:x1-d,y:y1};
  d-=w;
  return {x:x0,y:y1-d};
}
function drawCircuit(ctx,R,res,state,clock,started){
  panelBg(ctx,R);
  txt(ctx,'串联电路 · 交流电源 u(t)=U_m sin ωt',R.x+12,R.y+13,'600 9.5px '+FONT,'#9fb6c9');
  var x0=R.x+34,x1=R.x+R.w-30,y0=R.y+44,y1=R.y+R.h-24;
  var midY=(y0+y1)/2,col=res.color;
  var wire='rgba(148,184,216,.72)',lw=1.6;
  ctx.save();
  ctx.strokeStyle=wire; ctx.lineWidth=lw; ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(x0+18,midY); ctx.lineTo(x0,y0); ctx.lineTo(x1,y0); ctx.lineTo(x1,y1); ctx.lineTo(x0,y1); ctx.lineTo(x0,midY+18);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.arc(x0,midY,18,0,Math.PI*2);
  ctx.fillStyle='rgba(15,32,51,.95)'; ctx.fill();
  ctx.strokeStyle=hexA(col,.8); ctx.lineWidth=1.6; ctx.stroke();
  ctx.beginPath();
  for(var k=0;k<=24;k++){
    var sx=x0-10+20*k/24, sy=midY-5.5*Math.sin(k/24*Math.PI*2);
    if(k===0) ctx.moveTo(sx,sy); else ctx.lineTo(sx,sy);
  }
  ctx.strokeStyle=col; ctx.lineWidth=1.5; ctx.stroke();
  ctx.restore();
  txt(ctx,'u',x0-6,midY+27,'600 10px '+FONT,'#cfe3f5');
  var xR=x0+(x1-x0)*0.42;
  var half=17,amp=7,seg=6;
  ctx.save();
  ctx.strokeStyle='#7fe0d0'; ctx.lineWidth=2.2; ctx.lineJoin='miter';
  ctx.beginPath();
  ctx.moveTo(xR-half,y0);
  for(var i=0;i<seg;i++){
    var px=xR-half+(i+0.5)*(half*2/seg);
    var py=y0+(i%2===0?-amp:amp);
    ctx.lineTo(px,py);
  }
  ctx.lineTo(xR+half,y0);
  ctx.stroke();
  ctx.restore();
  txt(ctx,'R '+fmt(res.R,0)+' Ω',xR,y0-12,'600 9px '+FONT,'#9ff0e4','center');
  var xL=x0+(x1-x0)*0.72;
  if(res.hasL){
    ctx.save();
    ctx.strokeStyle='#7dd3fc'; ctx.lineWidth=2;
    ctx.beginPath();
    var loopW=10,startL=xL-18;
    for(var j=0;j<4;j++) ctx.arc(startL+j*loopW+5,y0,5,Math.PI,0,false);
    ctx.stroke();
    ctx.restore();
    txt(ctx,'L '+fmt(res.L,2)+' H',xL+2,y0-12,'600 9px '+FONT,'#bae6fd','center');
  }else{
    ctx.save(); ctx.setLineDash([4,4]); ctx.strokeStyle='rgba(148,163,184,.45)'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(xL-18,y0); ctx.lineTo(xL+18,y0); ctx.stroke(); ctx.restore();
    txt(ctx,'L 不接入',xL+2,y0-12,'9px '+FONT,'#64748b','center');
  }
  var yC=(y0+y1)/2+10;
  if(res.hasC){
    ctx.save();
    ctx.strokeStyle='#fbbf24'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(x1,y0); ctx.lineTo(x1,yC-5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1,yC+5); ctx.lineTo(x1,y1); ctx.stroke();
    ctx.lineWidth=2.6;
    ctx.beginPath(); ctx.moveTo(x1-11,yC-5); ctx.lineTo(x1+11,yC-5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1-11,yC+5); ctx.lineTo(x1+11,yC+5); ctx.stroke();
    ctx.restore();
    txt(ctx,'C '+fmt(res.C,0)+' μF',x1-13,yC+23,'600 9px '+FONT,'#fde68a','right');
  }else{
    ctx.save(); ctx.setLineDash([4,4]); ctx.strokeStyle='rgba(148,163,184,.45)'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(x1,y0); ctx.lineTo(x1,y1); ctx.stroke(); ctx.restore();
    txt(ctx,'C 不接入',x1-12,yC,'9px '+FONT,'#64748b','right');
  }
  var ratio=res.Z>0?res.R/res.Z:0;
  var speed=0.35+1.5*ratio;
  var dir=Math.sin((clock||0)*1.7)>=0?1:-1;
  var bright=0.28+0.72*ratio;
  for(var n=0;n<7;n++){
    var t=((n/7+(clock||0)*0.11*speed*dir)%1+1)%1;
    var pt=perimPoint(x0,y0,x1,y1,t);
    var onLeft=pt.x<x0+20&&Math.abs(pt.y-midY)<24;
    if(onLeft) continue;
    ctx.save();
    ctx.beginPath(); ctx.arc(pt.x,pt.y,2.4,0,Math.PI*2);
    ctx.fillStyle=hexA(col,bright); ctx.fill();
    ctx.beginPath(); ctx.arc(pt.x,pt.y,5.4,0,Math.PI*2);
    ctx.fillStyle=hexA(col,bright*0.16); ctx.fill();
    ctx.restore();
  }
  var bx0=x0+(x1-x0)*0.30,bx1=x0+(x1-x0)*0.44;
  var iy=y1-8;
  arrow(ctx,dir>0?bx0:bx1,iy,dir>0?bx1:bx0,iy,hexA(col,.85),1.6);
  txt(ctx,'I = '+fmt(res.I,3)+' A',(x0+x1)/2,iy-12,'600 9.5px '+FONT,col,'center');
  txt(ctx,'U = '+fmt(res.U,1)+' V  ·  f = '+fmt(res.f,1)+' Hz',R.x+12,R.y+R.h-10,'9px '+FONT,'#8fa9c4','left');
}
function drawPhasor(ctx,R,res,state,clock){
  panelBg(ctx,R);
  txt(ctx,'阻抗三角形 · 相位关系',R.x+12,R.y+13,'600 9.5px '+FONT,'#9fb6c9');
  var col=res.color;
  var ox=R.x+42,oy=R.y+R.h*0.58;
  var maxW=Math.max(80,R.w-150);
  var availY=res.X>=0?oy-(R.y+28):(R.y+R.h-14)-oy;
  var scale=Math.min(maxW/Math.max(res.Z,1e-9),Math.abs(res.X)>1e-9?Math.max(20,availY)/Math.abs(res.X):Infinity);
  if(!isFinite(scale)||scale<=0) scale=maxW/Math.max(res.Z,1e-9);
  var ex=ox+res.R*scale,ey=oy-res.X*scale;
  ctx.save();
  ctx.strokeStyle='rgba(120,160,200,.18)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(R.x+28,oy); ctx.lineTo(R.x+R.w-84,oy); ctx.stroke();
  ctx.restore();
  arrow(ctx,ox,oy,ex,oy,'#7fe0d0',2);
  if(Math.abs(res.X)>1e-9) arrow(ctx,ex,oy,ex,ey,'#fb923c',2);
  arrow(ctx,ox,oy,ex,ey,col,2.3);
  ctx.save();
  ctx.beginPath(); ctx.arc(ox,oy,4,0,Math.PI*2); ctx.fillStyle='#dbeafe'; ctx.fill();
  ctx.restore();
  txt(ctx,'R',(ox+ex)/2,oy+11,'600 9px '+FONT,'#9ff0e4','center');
  if(Math.abs(res.X)>1e-9){
    txt(ctx,'X '+fmt(res.X,1)+' Ω',ex+(res.R<res.Z*0.5?8:0), (oy+ey)/2+(res.X>0?-8:10),'600 9px '+FONT,'#fdba74',res.R<res.Z*0.5?'left':'center');
    var ang=Math.atan2(-res.X,res.R);
    ctx.save();
    ctx.beginPath(); ctx.arc(ox,oy,19,0,ang,ang<0);
    ctx.strokeStyle=hexA(col,.9); ctx.lineWidth=1.4; ctx.stroke();
    ctx.restore();
    txt(ctx,fmt(res.phi,1)+'°',ox+30*Math.cos(ang/2),oy+30*Math.sin(ang/2),'600 9px '+FONT,col,'center');
  }
  var tx=R.x+R.w-12,ty=R.y+35;
  txt(ctx,fmt(res.Z,1)+' Ω',tx,ty,'700 13px '+FONT,col,'right');
  txt(ctx,'Z = √(R²+X²)',tx,ty+16,'9px '+FONT,'#8fa9c4','right');
  txt(ctx,res.mode==='r'?'u 与 i 同相':(res.X>0?'u 超前 i '+fmt(Math.abs(res.phi),1)+'°':'u 滞后 i '+fmt(Math.abs(res.phi),1)+'°'),tx,R.y+R.h-24,'9.5px '+FONT,'#cfe3f5','right');
  txt(ctx,'I = '+fmt(res.I,3)+' A',tx,R.y+R.h-10,'600 9.5px '+FONT,'#dbeafe','right');
}
function drawCurve(ctx,R,res,curve,state,clock,playing){
  panelBg(ctx,R);
  txt(ctx,'电流有效值 I–f 曲线',R.x+12,R.y+13,'600 9.5px '+FONT,'#9fb6c9');
  if(curve.showF0) txt(ctx,'f₀ = '+fmt(curve.f0,1)+' Hz',R.x+R.w-12,R.y+13,'600 9px '+FONT,'#fde68a','right');
  else if(curve.mode==='r') txt(ctx,'纯电阻：I 不随 f 变化',R.x+R.w-12,R.y+13,'9px '+FONT,'#94a3b8','right');
  else txt(ctx,curve.mode==='rl'?'电感：f↑ → I↓':'电容：f↑ → I↑',R.x+R.w-12,R.y+13,'9px '+FONT,'#94a3b8','right');
  var gx=R.x+45,gy=R.y+34,gw=R.w-61,gh=R.h-70;
  var xMin=curve.xMin,xMax=curve.xMax,yMax=curve.yMax;
  function X(f){ return gx+(clamp(f,xMin,xMax)-xMin)/(xMax-xMin)*gw; }
  function Y(i){ return gy+gh-clamp(i,0,yMax)/yMax*gh; }
  ctx.save();
  ctx.strokeStyle='rgba(100,140,180,.16)'; ctx.lineWidth=1;
  for(var k=0;k<=4;k++){
    var yy=gy+gh*k/4;
    ctx.beginPath(); ctx.moveTo(gx,yy); ctx.lineTo(gx+gw,yy); ctx.stroke();
  }
  var vt=[5,50,100,150,200,250];
  ctx.strokeStyle='rgba(100,140,180,.12)';
  vt.forEach(function(v){ var xx=X(v); ctx.beginPath(); ctx.moveTo(xx,gy); ctx.lineTo(xx,gy+gh); ctx.stroke(); });
  ctx.restore();
  ctx.save();
  ctx.strokeStyle='rgba(160,190,220,.45)'; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.moveTo(gx,gy); ctx.lineTo(gx,gy+gh); ctx.lineTo(gx+gw,gy+gh); ctx.stroke();
  ctx.restore();
  txt(ctx,fmt(yMax,2),gx-6,gy,'9px '+FONT,'#8fa9c4','right');
  txt(ctx,fmt(yMax/2,2),gx-6,gy+gh/2,'9px '+FONT,'#8fa9c4','right');
  txt(ctx,'0',gx-6,gy+gh,'9px '+FONT,'#8fa9c4','right');
  txt(ctx,'I / A',gx-4,gy-16,'9px '+FONT,'#8fa9c4','left');
  vt.forEach(function(v){ txt(ctx,String(v),X(v),gy+gh+13,'9px '+FONT,'#8fa9c4','center'); });
  txt(ctx,'f / Hz',gx+gw/2,R.y+R.h-10,'9px '+FONT,'#8fa9c4','center');
  if(curve.showF0){
    var xf0=X(curve.f0);
    ctx.save();
    ctx.setLineDash([4,4]); ctx.strokeStyle='rgba(253,230,138,.55)'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(xf0,gy); ctx.lineTo(xf0,gy+gh); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(xf0,gy+1,3,0,Math.PI*2); ctx.fillStyle='#fde68a'; ctx.fill(); ctx.restore();
  }
  ctx.save();
  ctx.beginPath();
  curve.points.forEach(function(p,idx){ var xx=X(p.x),yy=Y(p.y); if(idx===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy); });
  var grad=ctx.createLinearGradient(0,gy,0,gy+gh);
  grad.addColorStop(0,hexA(curve.color,.28)); grad.addColorStop(1,hexA(curve.color,0));
  ctx.lineTo(X(xMax),Y(0)); ctx.lineTo(X(xMin),Y(0)); ctx.closePath();
  ctx.fillStyle=grad; ctx.fill();
  ctx.beginPath();
  curve.points.forEach(function(p,idx){ var xx=X(p.x),yy=Y(p.y); if(idx===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy); });
  ctx.strokeStyle=curve.color; ctx.lineWidth=2.2; ctx.lineJoin='round'; ctx.stroke();
  ctx.restore();
  var cx=X(curve.currentX),cy=Y(curve.currentY);
  ctx.save();
  ctx.strokeStyle=hexA(res.color,.35); ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(cx,Y(0)); ctx.lineTo(cx,cy); ctx.stroke();
  var pulse=playing?1+0.16*Math.sin((clock||0)*6):1;
  ctx.beginPath(); ctx.arc(cx,cy,8.5*pulse,0,Math.PI*2); ctx.fillStyle=hexA(res.color,.18); ctx.fill();
  ctx.beginPath(); ctx.arc(cx,cy,3.8,0,Math.PI*2); ctx.fillStyle=res.color; ctx.fill();
  ctx.strokeStyle='#f8fafc'; ctx.lineWidth=1.2; ctx.stroke();
  ctx.restore();
  var lbl='f='+fmt(curve.currentX,1)+' Hz · I='+fmt(curve.currentY,3)+' A';
  var lw=ctx.measureText?ctx.measureText(lbl).width:120;
  ctx.save(); ctx.font='600 9px '+FONT; lw=ctx.measureText(lbl).width; ctx.restore();
  var lx=clamp(cx-lw/2-8,gx+4,gx+gw-lw-18),ly=clamp(cy-24,gy+4,gy+gh-18);
  ctx.save();
  rrect(ctx,lx,ly,lw+16,18,9);
  ctx.fillStyle='rgba(8,17,29,.86)'; ctx.fill();
  ctx.strokeStyle=hexA(res.color,.45); ctx.lineWidth=1; ctx.stroke();
  ctx.restore();
  txt(ctx,lbl,lx+8,ly+9.5,'600 9px '+FONT,'#dbeafe','left');
}
function drawTrack(ctx,L,state,res,playing,dragging){
  var t=L.track,col=res.color;
  txt(ctx,'拖动调频：f = '+fmt(state.f,1)+' Hz',t.x,L.trackLabelY,'600 10px '+FONT,col,'left');
  if(!L.narrow) txt(ctx,playing?'自动扫频中（再次点击暂停）':(dragging?'正在拖动…':'单次点击/拖动 · ← → 微调 1 Hz'),t.x+t.w,L.trackLabelY,'9px '+FONT,'#8fa9c4','right');
  rrect(ctx,t.x,t.y,t.w,t.h,t.h/2);
  ctx.fillStyle='rgba(30,48,72,.95)'; ctx.fill();
  ctx.strokeStyle='rgba(120,160,200,.28)'; ctx.lineWidth=1; ctx.stroke();
  var frac=(clamp(state.f,5,250)-5)/(250-5);
  var kx=t.x+frac*t.w;
  var grad=ctx.createLinearGradient(t.x,0,t.x+t.w,0);
  grad.addColorStop(0,hexA(col,.35)); grad.addColorStop(1,col);
  rrect(ctx,t.x+2,t.y+2,Math.max(6,kx-t.x-2),t.h-4,(t.h-4)/2);
  ctx.fillStyle=grad; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(kx,t.y+t.h/2,dragging?7.5:6.2,0,Math.PI*2);
  ctx.fillStyle='#f8fafc'; ctx.fill();
  ctx.strokeStyle=col; ctx.lineWidth=2.2; ctx.stroke();
  ctx.restore();
  txt(ctx,'5 Hz',t.x,t.y+t.h+11,'9px '+FONT,'#6f8aa6','left');
  txt(ctx,'250 Hz',t.x+t.w,t.y+t.h+11,'9px '+FONT,'#6f8aa6','right');
  if(res.mode==='rlc'&&res.f0>=5&&res.f0<=250){
    var x0=t.x+(res.f0-5)/(250-5)*t.w;
    ctx.save();
    ctx.strokeStyle='rgba(253,230,138,.8)'; ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.moveTo(x0,t.y-4); ctx.lineTo(x0,t.y+t.h+4); ctx.stroke();
    ctx.restore();
    txt(ctx,'f₀',x0,t.y-10,'600 9px '+FONT,'#fde68a','center');
  }
}
function draw(ctx,W,H,snap){
  if(!ctx||!snap||!snap.layout||!snap.res) return;
  var L=snap.layout,res=snap.res;
  drawBg(ctx,W,H);
  drawHeader(ctx,L,snap);
  drawCircuit(ctx,L.stage,res,snap.state,snap.clock,snap.started);
  drawPhasor(ctx,L.phasor,res,snap.state,snap.clock);
  drawCurve(ctx,L.curve,res,snap.curve,snap.state,snap.clock,snap.playing);
  drawTrack(ctx,L,snap.state,res,snap.playing,snap.dragging);
}
window.PhyResonanceDraw={VERSION:VERSION,draw:draw,perimPoint:perimPoint};
})();
