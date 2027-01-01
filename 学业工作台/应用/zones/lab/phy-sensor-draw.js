(function(){
'use strict';
var VERSION='1.1.0';
var FONT='"Segoe UI","Microsoft YaHei",sans-serif';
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
  var s=String(hex||'#22d3ee').replace('#','');
  if(s.length===3) s=s[0]+s[0]+s[1]+s[1]+s[2]+s[2];
  var n=parseInt(s,16);
  if(!isFinite(n)) return 'rgba(34,211,238,'+a+')';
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
function hTitle(res,L){
  if(res.mode==='light') return L.narrow?'光敏电阻 · 继电器控制':'光控路灯 · 光敏电阻分压 + 电磁继电器';
  if(res.mode==='heat') return L.narrow?'NTC 热敏电阻 · 继电器控制':'温控散热 · NTC 热敏电阻分压 + 电磁继电器';
  return L.narrow?'霍尔元件 · 磁极转轮测速':'霍尔测速 · 霍尔元件 U_H=kIB + 磁极转轮';
}
function drawHeader(ctx,L,snap){
  var res=snap.res,col=res.color;
  ctx.save();
  ctx.font='700 10px '+FONT;
  var tw=ctx.measureText(res.modeLabel).width;
  var pw=tw+31;
  rrect(ctx,14,8,pw,21,10.5);
  ctx.fillStyle=hexA(col,.14); ctx.fill();
  ctx.strokeStyle=hexA(col,.6); ctx.lineWidth=1; ctx.stroke();
  ctx.beginPath(); ctx.arc(24,18.5,3.2,0,Math.PI*2); ctx.fillStyle=col; ctx.fill();
  ctx.fillStyle=col; ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillText(res.modeLabel,31,19);
  ctx.restore();
  txt(ctx,hTitle(res,L),14+pw+10,19,'600 10px '+FONT,'#cfe3f5');
  if(!L.narrow&&snap.playing){
    var pa=0.55+0.45*Math.sin((snap.clock||0)*5);
    ctx.save();
    ctx.beginPath(); ctx.arc(L.w-56,18.5,3.4,0,Math.PI*2);
    ctx.fillStyle='rgba(248,113,113,'+pa.toFixed(3)+')'; ctx.fill();
    ctx.restore();
    txt(ctx,'自动扫描',L.w-49,19,'600 9.5px '+FONT,'#fca5a5');
  }
}
function drawInputScene(ctx,res,cx,iconY,sensorTop,sy,clock){
  var col=res.color;
  if(res.mode==='light'){
    var inten=Math.max(0.15,Math.min(1,res.input/500));
    var sr=5.5+3.5*inten;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx,iconY,sr,0,Math.PI*2);
    ctx.fillStyle=hexA('#fbbf24',0.72+0.25*inten); ctx.fill();
    ctx.strokeStyle=hexA('#fde68a',0.9); ctx.lineWidth=1; ctx.stroke();
    for(var i=0;i<8;i++){
      var a=i*Math.PI/4+0.15*Math.sin(clock*0.7+i);
      var r1=sr+4,r2=sr+8+2*inten*Math.abs(Math.sin(clock*2.2+i));
      ctx.beginPath();
      ctx.moveTo(cx+Math.cos(a)*r1,iconY+Math.sin(a)*r1);
      ctx.lineTo(cx+Math.cos(a)*r2,iconY+Math.sin(a)*r2);
      ctx.strokeStyle=hexA('#fde68a',0.35+0.55*inten); ctx.lineWidth=1.6; ctx.lineCap='round'; ctx.stroke();
    }
    for(var k=-1;k<=1;k++){
      var ax=cx+k*17;
      arrow(ctx,ax,iconY+sr+5,ax,sensorTop-6,hexA('#fbbf24',0.22+0.5*inten),1.2);
    }
    ctx.restore();
    txt(ctx,'光照 '+res.inputText,cx+sr+12,iconY,'600 9.5px '+FONT,'#fde68a');
  }else{
    var warm=Math.max(0.1,Math.min(1,res.input/100));
    var tx=cx,ty=iconY;
    ctx.save();
    rrect(ctx,tx-4,ty-13,8,24,4);
    ctx.fillStyle='rgba(15,33,54,.9)'; ctx.fill();
    ctx.strokeStyle='rgba(248,113,113,.6)'; ctx.lineWidth=1; ctx.stroke();
    rrect(ctx,tx-2,ty-11+22*(1-warm),4,22*warm,2);
    ctx.fillStyle='#fb7185'; ctx.fill();
    ctx.beginPath(); ctx.arc(tx,ty+11,5.4,0,Math.PI*2);
    ctx.fillStyle='#fb7185'; ctx.fill();
    ctx.strokeStyle='rgba(254,205,211,.7)'; ctx.lineWidth=1; ctx.stroke();
    for(var w=0;w<3;w++){
      var wx=cx-22+w*22;
      ctx.beginPath();
      for(var j=0;j<=12;j++){
        var yy=sensorTop-6-(sensorTop-6-(iconY+8))*j/12;
        var xx=wx+Math.sin(j*0.9+clock*2.6+w*1.3)*3.2;
        if(j===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy);
      }
      ctx.strokeStyle=hexA('#fb7185',0.22+0.4*warm); ctx.lineWidth=1.4; ctx.stroke();
    }
    ctx.restore();
    txt(ctx,'温度 '+res.inputText,cx+14,iconY,'600 9.5px '+FONT,'#fecdd3');
  }
}
function drawRelayBox(ctx,x,y,w,h,res,compact,flash){
  var on=res.relay,fl=flash||0;
  var rc=on?'#34d399':'#94a3b8';
  ctx.save();
  if(on){ ctx.shadowColor=hexA('#34d399',0.45); ctx.shadowBlur=12+20*fl; }
  rrect(ctx,x,y,w,h,9);
  ctx.fillStyle='rgba(11,26,43,.94)'; ctx.fill();
  ctx.shadowBlur=0;
  ctx.strokeStyle=hexA(rc,on?0.85:0.45); ctx.lineWidth=on?(1.6+0.8*fl):1.1; ctx.stroke();
  ctx.restore();
  if(fl>0.02&&!compact){
    var pcx=x+w-32,pcy=y+23,pr=8+15*(1-fl);
    ctx.save();
    ctx.beginPath(); ctx.arc(pcx,pcy,pr,0,Math.PI*2);
    ctx.strokeStyle=hexA(rc,Math.min(1,fl*0.85)); ctx.lineWidth=1.6; ctx.stroke();
    ctx.restore();
  }
  txt(ctx,'电磁继电器',x+9,y+14,'600 8.8px '+FONT,'#93b4cf');
  txt(ctx,res.relayText.split(' · ')[0],x+9,y+33,'700 13px '+FONT,rc);
  var sub=res.mode==='light'?(on?'常闭触点 断开':'常闭触点 闭合'):(on?'常开触点 闭合':'常开触点 断开');
  txt(ctx,sub,x+9,y+h-12,'9px '+FONT,on?hexA(rc,.95):'#8aa0b6');
  if(!compact){
    var ix=x+w-32;
    ctx.save();
    ctx.strokeStyle=hexA(rc,.75); ctx.lineWidth=1.4; ctx.lineCap='round';
    ctx.beginPath();
    for(var i=0;i<=4;i++){
      var yy=y+15+i*4;
      if(i===0) ctx.moveTo(ix,yy); else ctx.lineTo(ix+(i%2?4:-4),yy);
    }
    ctx.stroke();
    ctx.fillStyle=hexA(rc,.85);
    ctx.beginPath(); ctx.arc(x+w-48,y+h-20,2.2,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x+w-22,y+h-20,2.2,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=hexA(rc,.9); ctx.lineWidth=1.8;
    ctx.beginPath(); ctx.moveTo(x+w-46,y+h-21);
    if(on) ctx.lineTo(x+w-24,y+h-21); else ctx.lineTo(x+w-24,y+h-32);
    ctx.stroke();
    ctx.restore();
  }
}
function drawLamp(ctx,icx,icy,r,on,col,clock){
  ctx.save();
  if(on){
    var g=ctx.createRadialGradient(icx,icy-1,1,icx,icy-1,r*2.6);
    g.addColorStop(0,hexA('#fde68a',0.55));
    g.addColorStop(0.45,hexA(col,0.22));
    g.addColorStop(1,hexA(col,0));
    ctx.fillStyle=g;
    ctx.beginPath(); ctx.arc(icx,icy-1,r*2.6,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=hexA('#fde68a',0.85); ctx.lineWidth=1.6; ctx.lineCap='round';
    for(var i=0;i<8;i++){
      var a=i*Math.PI/4+0.1*Math.sin(clock*2+i);
      ctx.beginPath();
      ctx.moveTo(icx+Math.cos(a)*r*1.25,icy-1+Math.sin(a)*r*1.25);
      ctx.lineTo(icx+Math.cos(a)*r*(1.65+0.08*Math.sin(clock*3+i)),icy-1+Math.sin(a)*r*(1.65+0.08*Math.sin(clock*3+i)));
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.arc(icx,icy-1,r,0,Math.PI*2);
  ctx.fillStyle=on?'#fde68a':'rgba(71,85,105,.75)';
  ctx.fill();
  ctx.strokeStyle=on?'#fbbf24':'#94a3b8'; ctx.lineWidth=1.8; ctx.stroke();
  rrect(ctx,icx-r*0.42,icy+r*0.62,r*0.84,r*0.42,2);
  ctx.fillStyle=on?'#d97706':'#64748b'; ctx.fill();
  ctx.restore();
}
function drawFan(ctx,icx,icy,r,on,col,angle){
  ctx.save();
  ctx.beginPath(); ctx.arc(icx,icy,r*1.35,0,Math.PI*2);
  ctx.fillStyle='rgba(15,33,54,.75)'; ctx.fill();
  ctx.strokeStyle=on?hexA(col,.5):'rgba(148,163,184,.35)'; ctx.lineWidth=1.2; ctx.stroke();
  ctx.translate(icx,icy);
  ctx.rotate(angle);
  for(var k=0;k<4;k++){
    ctx.save();
    ctx.rotate(k*Math.PI/2);
    ctx.beginPath();
    ctx.ellipse(0,-r*0.62,r*0.30,r*0.62,0.55,0,Math.PI*2);
    ctx.fillStyle=on?hexA(col,.92):'rgba(148,163,184,.65)';
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0,0,r*0.24,0,Math.PI*2);
  ctx.fillStyle=on?'#fecdd3':'#94a3b8'; ctx.fill();
  ctx.restore();
}
function drawActuator(ctx,x,y,w,h,res,compact,clock,angle){
  var on=res.actuatorOn,col=on?res.color:'#64748b';
  ctx.save();
  if(on){ ctx.shadowColor=hexA(res.color,0.35); ctx.shadowBlur=10; }
  rrect(ctx,x,y,w,h,9);
  ctx.fillStyle='rgba(11,26,43,.92)'; ctx.fill();
  ctx.shadowBlur=0;
  ctx.strokeStyle=hexA(col,on?0.8:0.4); ctx.lineWidth=on?1.5:1; ctx.stroke();
  ctx.restore();
  var r=Math.min(compact?11:15,h*0.30);
  var icx=x+(compact?24:36), icy=y+h*0.47;
  if(res.actuatorCode==='lamp') drawLamp(ctx,icx,icy,r,on,res.color,clock);
  else drawFan(ctx,icx,icy,r,on,res.color,angle);
  var tx=x+(compact?42:62);
  txt(ctx,res.actionText,tx,y+h*0.40,'700 '+(compact?'10.5':'12')+'px '+FONT,on?res.color:'#94a3b8');
  txt(ctx,'执行器',tx,y+h*0.68,'8.8px '+FONT,'#8aa0b6');
}
function drawStageLightHeat(ctx,S,snap){
  var res=snap.res,st=snap.state,clock=snap.clock||0;
  var sx=S.x,sy=S.y,sw=S.w,sh=S.h,compact=sw<340;
  var topY=sy+sh*0.26,botY=sy+sh*0.66,midY=(topY+botY)/2;
  var leftX=sx+sw*0.08,rightX=sx+sw*0.54;
  var scx=(leftX+rightX)/2,swBox=Math.min(104,sw*0.30),shBox=32;
  var relayX=rightX+(compact?16:26),relayW=sx+sw-10-relayX,relayH=compact?62:70;
  var relayY=midY-relayH/2,relayInX=relayX+relayW*0.25;
  var actX=relayX,actY=botY+12,actW=relayW,actH=Math.max(46,sy+sh-8-actY);
  var rpW=compact?32:38,rpH=compact?50:58,rpTop=midY-rpH/2,rpBot=midY+rpH/2;
  var wireCol='rgba(148,180,210,.55)';
  ctx.save();
  ctx.strokeStyle=wireCol; ctx.lineWidth=2; ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(leftX,topY); ctx.lineTo(relayInX,topY); ctx.lineTo(relayInX,relayY);
  ctx.moveTo(leftX,botY); ctx.lineTo(relayInX,botY); ctx.lineTo(relayInX,relayY+relayH);
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(leftX,topY); ctx.lineTo(rightX,topY); ctx.moveTo(rightX,topY); ctx.lineTo(rightX,rpTop);
  ctx.moveTo(rightX,rpBot); ctx.lineTo(rightX,botY); ctx.moveTo(leftX,botY); ctx.lineTo(rightX,botY);
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(leftX,topY); ctx.lineTo(leftX,midY-11); ctx.moveTo(leftX,midY+11); ctx.lineTo(leftX,botY); ctx.stroke();
  ctx.strokeStyle='rgba(125,211,252,.42)'; ctx.lineWidth=1.4; ctx.setLineDash([3,9]); ctx.lineDashOffset=-(clock*26)%12;
  ctx.beginPath(); ctx.moveTo(leftX,topY); ctx.lineTo(relayInX,topY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rightX,rpBot); ctx.lineTo(rightX,botY); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle='#bae6fd'; ctx.lineWidth=2.2;
  ctx.beginPath(); ctx.moveTo(leftX-10,midY-6); ctx.lineTo(leftX+10,midY-6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(leftX-6,midY+6); ctx.lineTo(leftX+6,midY+6); ctx.stroke();
  ctx.strokeStyle=wireCol; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.moveTo(leftX,midY-6); ctx.lineTo(leftX,midY-11); ctx.moveTo(leftX,midY+6); ctx.lineTo(leftX,midY+11); ctx.stroke();
  txt(ctx,'U₀ = 12 V',leftX+13,midY+1,'9px '+FONT,'#93c5fd');
  ctx.restore();
  rrect(ctx,scx-swBox/2,topY-shBox/2,swBox,shBox,7);
  ctx.fillStyle='rgba(15,33,54,.96)'; ctx.fill();
  ctx.strokeStyle=hexA(res.color,.75); ctx.lineWidth=1.5; ctx.stroke();
  txt(ctx,res.mode==='light'?'光敏电阻':'NTC 热敏电阻',scx,topY-6,'600 9px '+FONT,'#cfe3f5','center');
  txt(ctx,'R = '+res.rK.toFixed(2)+' kΩ',scx,topY+8,'700 10px '+FONT,res.color,'center');
  var iconY=sy+Math.max(21,(topY-sy)*0.43);
  drawInputScene(ctx,res,scx,iconY,topY-shBox/2,sy,clock);
  ctx.save();
  ctx.fillStyle='#bae6fd';
  ctx.beginPath(); ctx.arc(rightX,topY,3,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(rightX,botY,3,0,Math.PI*2); ctx.fill();
  ctx.restore();
  txt(ctx,res.mode==='light'?'U_o = '+res.outText:'U_o = '+res.outText,rightX+7,topY-10,'700 9.5px '+FONT,hexA(res.color,.95));
  rrect(ctx,rightX-rpW/2,midY-rpH/2,rpW,rpH,6);
  ctx.fillStyle='rgba(15,33,54,.96)'; ctx.fill();
  ctx.strokeStyle='rgba(251,146,60,.85)'; ctx.lineWidth=1.5; ctx.stroke();
  txt(ctx,'R_p',rightX,midY-8,'700 10px '+FONT,'#fdba74','center');
  txt(ctx,st.rp.toFixed(1)+' kΩ',rightX,midY+8,'9px '+FONT,'#fed7aa','center');
  drawRelayBox(ctx,relayX,relayY,relayW,relayH,res,compact,snap.flash||0);
  drawActuator(ctx,actX,actY,actW,actH,res,compact,clock,snap.angle||0);
  txt(ctx,'U_th = '+res.thresholdText,relayX+relayW-2,relayY-9,'8.8px '+FONT,'#fca5a5','right');
}
function drawPulseStrip(ctx,S,res,clock,narrow){
  var sx=S.x,sy=S.y,sw=S.w,sh=S.sh;
  var x=sx+14,w=sw-28;
  var y=sy+sh-(narrow?22:50),h=narrow?14:30;
  var active=res.relay&&res.rpm>0;
  txt(ctx,'脉冲输出',x,y-4,'8.8px '+FONT,'#93b4cf');
  if(narrow) txt(ctx,active?res.freqHz.toFixed(1)+' Hz':'无脉冲',x+w,y-4,'700 8.5px '+FONT,active?'#34d399':'#94a3b8','right');
  else txt(ctx,active?('f = '+res.freqHz.toFixed(1)+' Hz · T = '+res.periodMs.toFixed(1)+' ms'):'无脉冲（0 Hz）',x+w,y-4,'700 9px '+FONT,active?'#34d399':'#94a3b8','right');
  ctx.save();
  rrect(ctx,x,y,w,h,5);
  ctx.fillStyle='rgba(8,19,33,.8)'; ctx.fill();
  ctx.strokeStyle='rgba(120,160,200,.18)'; ctx.lineWidth=1; ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle=active?'#34d399':'#64748b';
  ctx.lineWidth=1.7; ctx.lineJoin='miter'; ctx.lineCap='butt';
  if(active){ ctx.shadowColor=hexA('#34d399',.45); ctx.shadowBlur=6; }
  var base=y+h-3,amp=h-8,cycles=4,off=((clock*(1.1+res.freqHz*0.015))%1+1)%1;
  for(var i=0;i<=160;i++){
    var t=i/160,ph=(t*cycles+off)%1,hi=ph<0.42;
    var px=x+2+t*(w-4),py=hi?base-amp:base;
    if(i===0) ctx.moveTo(px,py);
    else{
      var prev=((i-1)/160*cycles+off)%1,prevHi=prev<0.42;
      if(prevHi!==hi) ctx.lineTo(px,hi?base-amp:base);
      ctx.lineTo(px,py);
    }
  }
  ctx.stroke(); ctx.restore();
}
function drawStageHall(ctx,S,snap){
  var res=snap.res,narrow=S.w<340,clock=snap.clock||0;
  var cx=S.x+S.w*0.32,cy=S.y+S.h*(S.h<240?0.46:0.48);
  var R=Math.min(S.w*0.23,S.h*(S.h<240?0.31:0.32));
  var angle=snap.angle||0;
  ctx.save();
  for(var i=0;i<24;i++){
    var a=i*Math.PI/12,rr=R+7;
    ctx.beginPath(); ctx.moveTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);
    ctx.lineTo(cx+Math.cos(a)*(rr+(i%6===0?5:2.5)),cy+Math.sin(a)*(rr+(i%6===0?5:2.5)));
    ctx.strokeStyle=i%6===0?'rgba(125,211,252,.45)':'rgba(125,211,252,.18)'; ctx.lineWidth=1; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(cx,cy,R,0,Math.PI*2);
  ctx.fillStyle='rgba(13,31,52,.92)'; ctx.fill();
  ctx.strokeStyle='rgba(56,189,248,.42)'; ctx.lineWidth=6; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx,cy,R-4,0,Math.PI*2);
  ctx.strokeStyle=hexA(res.color,.55); ctx.lineWidth=1.3; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx,cy,R*0.72,0,Math.PI*2);
  ctx.fillStyle='rgba(10,24,42,.88)'; ctx.fill();
  ctx.strokeStyle='rgba(125,211,252,.22)'; ctx.lineWidth=1; ctx.stroke();
  ctx.strokeStyle='rgba(125,211,252,.28)'; ctx.lineWidth=2;
  for(i=0;i<4;i++){
    var sa=angle+i*Math.PI/2;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+Math.cos(sa)*(R-2),cy+Math.sin(sa)*(R-2)); ctx.stroke();
  }
  var mw=R*0.34,mh=R*0.21;
  for(i=0;i<4;i++){
    ctx.save();
    ctx.translate(cx,cy); ctx.rotate(angle+i*Math.PI/2);
    rrect(ctx,R-mw/2,-mh/2,mw,mh,4);
    ctx.fillStyle=i%2===0?'#ef4444':'#3b82f6'; ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.4)'; ctx.lineWidth=1; ctx.stroke();
    txt(ctx,i%2===0?'N':'S',R,0,'700 '+(narrow?'8':'9.5')+'px '+FONT,'#fff','center');
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(cx,cy,R*0.17,0,Math.PI*2);
  ctx.fillStyle='#1e3a5f'; ctx.fill();
  ctx.strokeStyle=hexA(res.color,.8); ctx.lineWidth=1.6; ctx.stroke();
  var half=Math.PI/2,mod=((angle%half)+half)%half,dist=Math.min(mod,half-mod);
  var near=dist<0.30,closeness=Math.max(0,1-dist/0.30);
  var k=Math.round(-angle/half),na=angle+k*half;
  var mx=cx+Math.cos(na)*R,my=cy+Math.sin(na)*R;
  var chipX=cx+R+(narrow?16:22),chipW=narrow?34:40,chipH=narrow?46:56;
  var outCol=res.relay?'#34d399':'#94a3b8';
  if(near){
    ctx.save();
    ctx.strokeStyle=hexA('#38bdf8',0.2+0.55*closeness); ctx.lineWidth=1.4;
    for(i=-1;i<=1;i++){
      ctx.beginPath();
      ctx.moveTo(mx+4,my+i*7);
      ctx.quadraticCurveTo((mx+chipX)/2,my+i*14,chipX-2,cy+i*9);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save();
  if(near&&res.relay){ ctx.shadowColor=hexA('#34d399',.7); ctx.shadowBlur=14; }
  rrect(ctx,chipX,cy-chipH/2,chipW,chipH,6);
  ctx.fillStyle='rgba(15,33,54,.96)'; ctx.fill();
  ctx.shadowBlur=0;
  ctx.strokeStyle=hexA(outCol,res.relay?0.9:0.5); ctx.lineWidth=1.6; ctx.stroke();
  ctx.restore();
  var fl=snap.flash||0;
  if(fl>0.02){
    ctx.save();
    ctx.beginPath(); ctx.arc(chipX+chipW/2,cy,10+18*(1-fl),0,Math.PI*2);
    ctx.strokeStyle=hexA(res.relay?'#34d399':'#94a3b8',Math.min(1,fl*0.8)); ctx.lineWidth=1.5; ctx.stroke();
    ctx.restore();
  }
  txt(ctx,'霍尔',chipX+chipW/2,cy-7,'600 '+(narrow?'8':'9')+'px '+FONT,'#cfe3f5','center');
  txt(ctx,'元件',chipX+chipW/2,cy+6,'600 '+(narrow?'8':'9')+'px '+FONT,'#cfe3f5','center');
  arrow(ctx,chipX+chipW/2,cy+16,chipX+chipW/2,cy+chipH/2+4,hexA('#fbbf24',.75),1.1);
  txt(ctx,'I',chipX+chipW/2+6,cy+chipH/2-2,'700 7.5px '+FONT,'#fbbf24');
  var lx=chipX+chipW+6;
  txt(ctx,narrow?('U_H '+res.outMv.toFixed(1)+'mV'):('U_H = '+res.outMv.toFixed(1)+' mV'),lx,cy-7,'700 '+(narrow?'9':'10')+'px '+FONT,outCol);
  txt(ctx,narrow?('阈 '+res.threshold.toFixed(0)+'mV'):('阈值 '+res.threshold.toFixed(1)+' mV'),lx,cy+8,'8.5px '+FONT,'#94a3b8');
  if(res.relay&&near){
    var pa=0.5+0.5*Math.sin(clock*9);
    ctx.beginPath(); ctx.arc(chipX+chipW+2,cy-chipH/2-2,3+1.2*pa,0,Math.PI*2);
    ctx.fillStyle=hexA('#34d399',0.55+0.4*pa); ctx.fill();
  }
  ctx.restore();
  drawPulseStrip(ctx,S,res,clock,narrow);
}
function graphBox(G){
  var narrow=G.w<300,padL=narrow?34:38,padR=narrow?10:12,padT=28,padB=24;
  return {narrow:narrow,x0:G.x+padL,x1:G.x+G.w-padR,y0:G.y+padT,y1:G.y+G.h-padB};
}
function drawCurvePanel(ctx,G,snap){
  var res=snap.res,st=snap.state,cv=snap.curve,clock=snap.clock||0;
  var B=graphBox(G),narrow=B.narrow,x0=B.x0,x1=B.x1,y0=B.y0,y1=B.y1;
  var plotW=Math.max(40,x1-x0),plotH=Math.max(40,y1-y0);
  var logX=cv.xScale==='log';
  function mx(v){
    if(logX){
      var a=Math.log(cv.xMin),b=Math.log(cv.xMax);
      return x0+(Math.log(Math.max(cv.xMin,Math.min(cv.xMax,v)))-a)/Math.max(1e-9,b-a)*plotW;
    }
    return x0+(v-cv.xMin)/Math.max(1e-9,cv.xMax-cv.xMin)*plotW;
  }
  function my(v){ return y1-(v-cv.yMin)/Math.max(1e-9,cv.yMax-cv.yMin)*plotH; }
  var title=cv.kind==='r'
    ?(res.mode==='light'?(narrow?'光敏 R–光照':'光敏电阻特性 R–光照'):(narrow?'NTC R–温度':'NTC 热敏特性 R–温度'))
    :(res.mode==='light'?(narrow?'U_o–光照':'输出特性 U_o–光照'):res.mode==='heat'?(narrow?'U_o–温度':'输出特性 U_o–温度'):(narrow?'U_H–B':'霍尔电压 U_H–B'));
  txt(ctx,title,G.x+11,G.y+16,'600 10px '+FONT,'#d7e8f7');
  txt(ctx,(narrow?cv.currentText:'当前 '+cv.currentText),G.x+G.w-10,G.y+16,'700 9.5px '+FONT,res.color,'right');
  ctx.save();
  for(var i=0;i<=4;i++){
    var gy=y0+plotH*i/4;
    ctx.beginPath(); ctx.moveTo(x0,gy); ctx.lineTo(x1,gy);
    ctx.strokeStyle='rgba(140,180,220,.12)'; ctx.lineWidth=1; ctx.stroke();
  }
  for(i=0;i<cv.ticks.length;i++){
    var tx=mx(cv.ticks[i]);
    ctx.beginPath(); ctx.moveTo(tx,y0); ctx.lineTo(tx,y1);
    ctx.strokeStyle='rgba(140,180,220,.09)'; ctx.lineWidth=1; ctx.stroke();
  }
  ctx.strokeStyle='rgba(148,180,210,.45)'; ctx.lineWidth=1.1;
  ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x0,y1); ctx.lineTo(x1,y1); ctx.stroke();
  ctx.restore();
  var yTicks=[cv.yMin,cv.yMin+(cv.yMax-cv.yMin)/2,cv.yMax];
  for(i=0;i<yTicks.length;i++){
    var lab=(i===0?'0':(cv.yMax>=20?yTicks[i].toFixed(0):yTicks[i].toFixed(cv.yMax<=15?1:0)))+(i===yTicks.length-1?' '+cv.yUnit:'');
    txt(ctx,lab,x0-4,my(yTicks[i]),'8.5px '+FONT,'#8ba6bf','right');
  }
  for(i=0;i<cv.ticks.length;i++){
    var v=cv.ticks[i],txp=mx(v);
    var labx=String(v);
    if(!logX&&cv.xMax<=1) labx=v.toFixed(2);
    if(i===cv.ticks.length-1) labx+=(res.mode==='hall'?' T':'')+(res.mode==='light'?' lx':(res.mode==='heat'?' °C':''));
    var al=i===0?'left':(i===cv.ticks.length-1?'right':'center');
    txt(ctx,labx,txp,y1+12,'8.5px '+FONT,'#8ba6bf',al);
  }
  var hasTh=cv.threshold!=null&&isFinite(cv.threshold)&&cv.threshold>=cv.yMin&&cv.threshold<=cv.yMax;
  var yTh=hasTh?my(cv.threshold):0;
  var dragTh=snap.dragKind==='uth';
  if(hasTh){
    ctx.save();
    ctx.fillStyle='rgba(52,211,153,.06)';
    if(cv.kind==='r') ctx.fillRect(x0,yTh,plotW,Math.max(0,y1-yTh));
    else ctx.fillRect(x0,y0,plotW,Math.max(0,yTh-y0));
    ctx.setLineDash(dragTh?[7,3]:[4,4]);
    ctx.strokeStyle=dragTh?'#fca5a5':'rgba(248,113,113,.8)'; ctx.lineWidth=dragTh?1.9:1.2;
    ctx.beginPath(); ctx.moveTo(x0,yTh); ctx.lineTo(x1,yTh); ctx.stroke();
    ctx.restore();
    txt(ctx,cv.thresholdText||'',x1-3,Math.max(y0+8,yTh-7),'8.5px '+FONT,'#fca5a5','right');
  }
  ctx.save();
  ctx.beginPath();
  for(i=0;i<cv.points.length;i++){
    var px=mx(cv.points[i].x),py=my(cv.points[i].y);
    if(i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
  }
  ctx.strokeStyle=cv.color; ctx.lineWidth=2.2; ctx.lineJoin='round'; ctx.lineCap='round';
  ctx.shadowColor=hexA(cv.color,.45); ctx.shadowBlur=7; ctx.stroke();
  ctx.restore();
  if(hasTh&&cv.criticalX!=null&&isFinite(cv.criticalX)&&cv.criticalX>=cv.xMin&&cv.criticalX<=cv.xMax){
    var cxp=mx(cv.criticalX),cyp=yTh;
    ctx.save();
    ctx.setLineDash([2,3]);
    ctx.strokeStyle='rgba(248,113,113,.35)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(cxp,cyp); ctx.lineTo(cxp,y1); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(cxp,cyp,4.2,0,Math.PI*2);
    ctx.fillStyle='#0b1a2c'; ctx.fill();
    ctx.strokeStyle='#f87171'; ctx.lineWidth=1.6; ctx.stroke();
    ctx.restore();
    var lx=cxp+7,lal='left';
    if(lx>x1-46){ lx=cxp-7; lal='right'; }
    txt(ctx,'临界',lx,Math.max(y0+10,cyp-9),'8.5px '+FONT,'#fca5a5',lal);
  }
  var cxv=res.mode==='hall'?res.hallB:res.input;
  var cyv=cv.currentY!=null?cv.currentY:(res.mode==='hall'?res.outMv:res.outV);
  var pxv=mx(cxv),pyv=my(cyv);
  ctx.save();
  var halo=5.5+1.3*Math.sin(clock*4);
  ctx.beginPath(); ctx.arc(pxv,pyv,halo,0,Math.PI*2);
  ctx.fillStyle=hexA(res.color,.16); ctx.fill();
  ctx.beginPath(); ctx.arc(pxv,pyv,4.6,0,Math.PI*2);
  ctx.fillStyle='#f8fafc'; ctx.fill();
  ctx.strokeStyle=res.color; ctx.lineWidth=2.2; ctx.stroke();
  ctx.restore();
  if(hasTh){
    var gx=mx(st.mode==='hall'?res.hallB:res.input);
    ctx.save();
    ctx.setLineDash([2,4]);
    ctx.strokeStyle=hexA(res.color,.45); ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(gx,pyv+6); ctx.lineTo(gx,y1); ctx.stroke();
    ctx.restore();
  }
}
function drawTrack(ctx,L,snap){
  var T=L.track,res=snap.res,st=snap.state;
  var frac=0,val='';
  if(res.mode==='light'){ frac=(st.lux-1)/499; val='光照 '+st.lux.toFixed(0)+' lx'; }
  else if(res.mode==='heat'){ frac=st.tempC/100; val='温度 '+st.tempC.toFixed(0)+' °C'; }
  else { frac=(st.hallB-0.10)/0.70; val='磁场 B '+st.hallB.toFixed(2)+' T'; }
  frac=Math.max(0,Math.min(1,frac));
  var col=res.color,cy=T.y+T.h/2,kx=T.x+T.w*frac;
  ctx.save();
  ctx.lineCap='round';
  ctx.strokeStyle='rgba(148,180,210,.28)'; ctx.lineWidth=6;
  ctx.beginPath(); ctx.moveTo(T.x,cy); ctx.lineTo(T.x+T.w,cy); ctx.stroke();
  ctx.strokeStyle=hexA(col,.88); ctx.lineWidth=6;
  ctx.beginPath(); ctx.moveTo(T.x,cy); ctx.lineTo(Math.max(T.x+1,kx),cy); ctx.stroke();
  var pul=snap.dragging?2.2:1;
  ctx.beginPath(); ctx.arc(kx,cy,7.5+pul,0,Math.PI*2);
  ctx.fillStyle=hexA(col,.18); ctx.fill();
  ctx.beginPath(); ctx.arc(kx,cy,6.4,0,Math.PI*2);
  ctx.fillStyle='#f8fafc'; ctx.fill();
  ctx.strokeStyle=col; ctx.lineWidth=2.6; ctx.stroke();
  ctx.restore();
  txt(ctx,'拖动输入轨道',T.x,L.trackLabelY,'9.5px '+FONT,'#8fb0c8');
  txt(ctx,val,T.x+T.w,L.trackLabelY,'700 10px '+FONT,col,'right');
}
function draw(ctx,W,H,snap){
  if(!ctx||!snap||!snap.res||!snap.layout) return;
  var L=snap.layout;
  drawBg(ctx,W,H);
  drawHeader(ctx,L,snap);
  panelBg(ctx,L.stage);
  panelBg(ctx,L.graph);
  if(snap.res.mode==='hall') drawStageHall(ctx,L.stage,snap);
  else drawStageLightHeat(ctx,L.stage,snap);
  drawCurvePanel(ctx,L.graph,snap);
  drawTrack(ctx,L,snap);
}
var DRAW={VERSION:VERSION,draw:draw};
if(typeof module==='object'&&module.exports) module.exports=DRAW;
if(typeof window!=='undefined') window.PhySensorDraw=DRAW;
})();
