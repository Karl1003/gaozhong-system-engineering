(function(root){
'use strict';
var VERSION='1.0.0';
var FONT='"Segoe UI","Microsoft YaHei",sans-serif';
var C=299792458;
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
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
  var s=String(hex||'#38bdf8').replace('#','');
  if(s.length===3) s=s[0]+s[0]+s[1]+s[1]+s[2]+s[2];
  var n=parseInt(s,16);
  if(!isFinite(n)) return 'rgba(56,189,248,'+a+')';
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
function fitText(ctx,s,maxW){
  s=String(s==null?'':s);
  if(ctx.measureText(s).width<=maxW) return s;
  var t=s;
  while(t.length>1&&ctx.measureText(t+'…').width>maxW) t=t.slice(0,-1);
  return t+'…';
}
function wrapLines(ctx,s,maxW,maxLines){
  var words=String(s==null?'':s).split('');
  var lines=[],cur='';
  for(var i=0;i<words.length;i++){
    var next=cur+words[i];
    if(ctx.measureText(next).width>maxW&&cur){ lines.push(cur); cur=words[i]; if(lines.length===maxLines) break; }
    else cur=next;
  }
  if(lines.length<maxLines&&cur) lines.push(cur);
  if(lines.length===maxLines&&cur&&lines[maxLines-1]!==cur){
    var last=lines[maxLines-1];
    while(last.length>1&&ctx.measureText(last+'…').width>maxW) last=last.slice(0,-1);
    lines[maxLines-1]=last+'…';
  }
  return lines;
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
function drawHeader(ctx,L,res,playing,clock){
  var col=res.color||res.bandColor;
  ctx.save();
  ctx.font='700 10px '+FONT;
  var label=res.bandName+(res.mode==='visible'&&res.colorName?' · '+res.colorName:'');
  var tw=ctx.measureText(label).width;
  var pw=Math.min(L.W-28,tw+31);
  rrect(ctx,12,7,pw,22,11);
  ctx.fillStyle=hexA(col,.16); ctx.fill();
  ctx.strokeStyle=hexA(col,.62); ctx.lineWidth=1; ctx.stroke();
  ctx.beginPath(); ctx.arc(22,18,3.2,0,Math.PI*2); ctx.fillStyle=col; ctx.fill();
  ctx.fillStyle=col; ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillText(fitText(ctx,label,pw-30),29,18.5);
  ctx.restore();
  var title=L.narrow?'电磁波谱 · 波谱与光子能量':'电磁波谱 · 频率、波长与光子能量';
  var tx=Math.min(12+pw+10,L.W-(L.narrow?150:230));
  if(tx>12+pw+4) txt(ctx,title,tx,18.5,'600 10px '+FONT,'#cfe3f5');
  if(playing){
    var pa=0.55+0.45*Math.sin((clock||0)*5);
    ctx.save(); ctx.beginPath(); ctx.arc(L.W-(L.narrow?63:66),18,3.2,0,Math.PI*2);
    ctx.fillStyle='rgba(248,113,113,'+pa.toFixed(3)+')'; ctx.fill(); ctx.restore();
    txt(ctx,'自动扫频',L.W-(L.narrow?56:59),18.5,'600 9px '+FONT,'#fca5a5');
  }
}
function drawStrip(ctx,L,res,state){
  var R=L.strip;
  ctx.save();
  rrect(ctx,R.x,R.y,R.w,R.h,9);
  ctx.clip();
  if(res.mode==='visible'){
    var g=ctx.createLinearGradient(R.x,0,R.x+R.w,0);
    g.addColorStop(0,'#7c3aed'); g.addColorStop(.14,'#4f46e5'); g.addColorStop(.28,'#2563eb'); g.addColorStop(.42,'#06b6d4'); g.addColorStop(.58,'#22c55e'); g.addColorStop(.70,'#eab308'); g.addColorStop(.83,'#f97316'); g.addColorStop(1,'#ef4444');
    ctx.fillStyle=g; ctx.fillRect(R.x,R.y,R.w,R.h);
    for(var n=380;n<=750;n+=50){
      var tx=R.x+((n-380)/370)*R.w;
      ctx.strokeStyle='rgba(255,255,255,.28)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(tx,R.y+R.h-8); ctx.lineTo(tx,R.y+R.h); ctx.stroke();
    }
  }else{
    ctx.fillStyle='rgba(8,20,34,.9)'; ctx.fillRect(R.x,R.y,R.w,R.h);
    for(var i=0;i<state.bands.length;i++){
      var b=state.bands[i];
      var x1=R.x+(Math.max(4,Math.log(b.lo)/Math.LN10)-4)/18*R.w;
      var x2=R.x+(Math.min(22,Math.log(b.hi)/Math.LN10)-4)/18*R.w;
      var seg=ctx.createLinearGradient(x1,R.y,x2,R.y);
      seg.addColorStop(0,hexA(b.color,.78)); seg.addColorStop(1,hexA(b.color,.94));
      ctx.fillStyle=seg; ctx.fillRect(x1,R.y,x2-x1,R.h);
      if(x2-x1>=34){
        ctx.save();
        ctx.font='700 8.5px '+FONT; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillStyle='rgba(6,18,31,.86)';
        ctx.fillText(fitText(ctx,b.name,x2-x1-6),(x1+x2)/2,R.y+R.h/2+0.5);
        ctx.restore();
      }
      if(i>0){ ctx.strokeStyle='rgba(6,18,31,.55)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(x1,R.y); ctx.lineTo(x1,R.y+R.h); ctx.stroke(); }
    }
    var vx=R.x+((14.591-4)/18)*R.w;
    ctx.strokeStyle='rgba(255,255,255,.55)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(vx,R.y-3); ctx.lineTo(vx,R.y); ctx.stroke();
    txt(ctx,'可见光 380–750 nm',clamp(vx,32,R.x+R.w-44),R.y-8,'600 8px '+FONT,'#f8fafc','center');
  }
  ctx.restore();
  rrect(ctx,R.x,R.y,R.w,R.h,9);
  ctx.strokeStyle='rgba(180,205,230,.35)'; ctx.lineWidth=1; ctx.stroke();
  var px=res.mode==='visible'?R.x+((res.wl-380)/370)*R.w:R.x+((res.logf-4)/18)*R.w;
  px=clamp(px,R.x,R.x+R.w);
  ctx.save();
  ctx.strokeStyle='rgba(255,255,255,.9)'; ctx.lineWidth=2; ctx.shadowColor=res.color||'#fff'; ctx.shadowBlur=10;
  ctx.beginPath(); ctx.moveTo(px,R.y-4); ctx.lineTo(px,R.y+R.h+4); ctx.stroke();
  ctx.shadowBlur=0;
  ctx.beginPath(); ctx.moveTo(px,R.y-5); ctx.lineTo(px-6,R.y-13); ctx.lineTo(px+6,R.y-13); ctx.closePath();
  ctx.fillStyle='#ffffff'; ctx.fill();
  ctx.restore();
  if(res.mode==='visible'){
    txt(ctx,'380 nm',R.x,R.y+R.h+12,'8.5px '+FONT,'#9fb6c9','left');
    txt(ctx,'750 nm',R.x+R.w,R.y+R.h+12,'8.5px '+FONT,'#9fb6c9','right');
  }else{
    txt(ctx,'频率升高 →',R.x+R.w,R.y+R.h+12,'8.5px '+FONT,'#9fb6c9','right');
    txt(ctx,'← 波长变长',R.x,R.y+R.h+12,'8.5px '+FONT,'#9fb6c9','left');
  }
}
function drawWave(ctx,L,res,state,clock){
  var R=L.wave,col=res.color||res.bandColor||'#38bdf8';
  panelBg(ctx,R);
  ctx.save();
  rrect(ctx,R.x+1,R.y+1,R.w-2,R.h-2,11); ctx.clip();
  var tint=ctx.createLinearGradient(R.x,0,R.x+R.w,0);
  tint.addColorStop(0,'rgba(8,17,29,0)'); tint.addColorStop(.55,hexA(col,.08)); tint.addColorStop(1,hexA(col,.14));
  ctx.fillStyle=tint; ctx.fillRect(R.x,R.y,R.w,R.h);
  ctx.restore();
  txt(ctx,'电磁波 · 电场与磁场交替振荡',R.x+11,R.y+14,'600 9.5px '+FONT,'#9fb6c9');
  txt(ctx,'λ = '+state.lambdaText,R.x+R.w-11,R.y+14,'700 10px '+FONT,col,'right');
  var x0=R.x+16,x1=R.x+R.w-16,midY=R.y+R.h/2+5,amp=Math.max(18,Math.min((R.h-50)/2,L.narrow?34:38));
  ctx.save();
  ctx.setLineDash([4,4]); ctx.strokeStyle='rgba(148,184,216,.3)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(x0,midY); ctx.lineTo(x1,midY); ctx.stroke();
  ctx.restore();
  var cycles=6,phase=(clock||0)*(res.mode==='visible'?3.4:2.1);
  function yAt(x,scale,shift){
    var t=(x-x0)/Math.max(1,x1-x0);
    return midY-amp*(scale||1)*Math.sin(phase+t*cycles*Math.PI*2+(shift||0));
  }
  ctx.save();
  ctx.strokeStyle=hexA(col,.34); ctx.lineWidth=1.2; ctx.setLineDash([3,4]);
  ctx.beginPath();
  for(var x=x0;x<=x1;x+=3){ var yy=midY-amp*.58*Math.cos(phase+((x-x0)/Math.max(1,x1-x0))*cycles*Math.PI*2); if(x===x0) ctx.moveTo(x,yy); else ctx.lineTo(x,yy); }
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle=col; ctx.lineWidth=2.1; ctx.lineJoin='round'; ctx.lineCap='round';
  ctx.shadowColor=col; ctx.shadowBlur=10;
  ctx.beginPath();
  for(var px=x0;px<=x1;px+=2){ var y=yAt(px); if(px===x0) ctx.moveTo(px,y); else ctx.lineTo(px,y); }
  ctx.stroke();
  ctx.restore();
  for(var k=0;k<3;k++){
    var t=((clock||0)*0.2+k/3)%1, px2=x0+t*(x1-x0), py2=yAt(px2);
    ctx.save(); ctx.beginPath(); ctx.arc(px2,py2,3.3,0,Math.PI*2);
    ctx.fillStyle='#ffffff'; ctx.shadowColor=col; ctx.shadowBlur=10; ctx.fill(); ctx.restore();
  }
  var footY=R.y+R.h-11;
  txt(ctx,'c →',R.x+11,footY,'600 9px '+FONT,hexA(col,.95));
  if(!L.narrow) txt(ctx,'波形示意，不按比例',R.x+R.w-11,footY,'8.5px '+FONT,'#7f97b0','right');
}
function drawEnergy(ctx,L,res,state){
  var R=L.energy;
  var lo=-11,hi=8,frac=clamp((Math.log(res.energyEV)/Math.LN10-lo)/(hi-lo),0,1);
  var g=ctx.createLinearGradient(R.x,0,R.x+R.w,0);
  g.addColorStop(0,'#38bdf8'); g.addColorStop(.5,'#a78bfa'); g.addColorStop(1,'#f472b6');
  ctx.save();
  ctx.strokeStyle=g; ctx.lineWidth=4; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(R.x,R.y+6); ctx.lineTo(R.x+R.w,R.y+6); ctx.stroke();
  ctx.restore();
  var ticks=[-9,0,3,6];
  ticks.forEach(function(e){
    var tx=R.x+((e-lo)/(hi-lo))*R.w;
    ctx.strokeStyle='rgba(180,205,230,.45)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(tx,R.y); ctx.lineTo(tx,R.y+12); ctx.stroke();
    txt(ctx,'10'+String(e).split('').map(function(ch){ return {'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'}[ch]||ch; }).join('')+' eV',tx,R.y-7,'8px '+FONT,'#8fa6bd','center');
  });
  txt(ctx,L.narrow?'E = hf · 对数刻度':'光子能量 E = hf（频率越高，单个光子能量越大）',R.x,R.y-19,'600 9px '+FONT,'#9fb6c9');
  var mx=R.x+frac*R.w;
  ctx.save(); ctx.beginPath(); ctx.arc(mx,R.y+6,5,0,Math.PI*2); ctx.fillStyle='#fff'; ctx.strokeStyle=res.color||'#38bdf8'; ctx.lineWidth=2; ctx.fill(); ctx.stroke(); ctx.restore();
  txt(ctx,'E = '+state.energyText,mx+8,R.y+19,'700 9.5px '+FONT,res.color||'#e6f0fb',mx>R.x+R.w-72?'right':'left');
}
function drawCards(ctx,L,res,state){
  var col=res.color||res.bandColor||'#38bdf8';
  var data=[
    {k:'波长 × 频率',v:'λ·f = c',sub:'λ = '+state.lambdaText+' · f = '+state.fText},
    {k:'光子能量 E = hf',v:'E = '+state.energyText,sub:res.mode==='visible'?'紫光能量最大，红光能量最小':'频率越高，单个光子能量越大'},
    {k:'λ/4 天线长度',v:'≈ '+state.quarterText,sub:'应用：'+res.apps}
  ];
  for(var i=0;i<data.length;i++){
    var R=L.cards[i],d=data[i];
    rrect(ctx,R.x,R.y,R.w,R.h,10);
    ctx.fillStyle='rgba(13,29,47,.88)'; ctx.fill();
    ctx.strokeStyle=i===1?hexA(col,.42):'rgba(120,160,200,.2)'; ctx.lineWidth=1; ctx.stroke();
    if(L.narrow){
      txt(ctx,d.k,R.x+10,R.y+13,'600 9px '+FONT,'#8fa6bd');
      txt(ctx,d.v,R.x+R.w-10,R.y+13,'700 12px '+FONT,i===1?col:'#e6f0fb','right');
      ctx.save(); ctx.font='8.5px '+FONT;
      txt(ctx,fitText(ctx,d.sub,R.w-20),R.x+10,R.y+31,'8.5px '+FONT,'#8fa6bd');
      ctx.restore();
    }else{
      txt(ctx,d.k,R.x+12,R.y+16,'600 9.5px '+FONT,'#8fa6bd');
      txt(ctx,d.v,R.x+12,R.y+36,'700 15px '+FONT,i===1?col:'#e6f0fb');
      ctx.save(); ctx.font='9px '+FONT;
      var lines=wrapLines(ctx,d.sub,R.w-24,2);
      lines.forEach(function(ln,idx){ txt(ctx,ln,R.x+12,R.y+54+idx*12,'9px '+FONT,'#8fa6bd'); });
      ctx.restore();
    }
  }
}
function drawHint(ctx,L){
  var s='拖动波谱条或按 ← → 调节 · 点击波段按钮跳转 · 自动扫频连续展示';
  txt(ctx,L.narrow?'拖动波谱条 · ← → 微调 · 自动扫频':s,L.W/2,L.H-12,'8.5px '+FONT,'#7f97b0','center');
}
function draw(ctx,W,H,snap){
  if(!ctx||!snap||!snap.res) return;
  var L=snap.layout||{W:W,H:H};
  var res=snap.res,state=snap.state||{};
  drawBg(ctx,W,H);
  drawHeader(ctx,L,res,!!snap.playing,snap.clock||0);
  drawStrip(ctx,L,res,{bands:state.bands||[]});
  drawWave(ctx,L,res,state,snap.clock||0);
  drawEnergy(ctx,L,res,state);
  drawCards(ctx,L,res,state);
  drawHint(ctx,L);
}
root.PhySpectrumDraw={VERSION:VERSION,draw:draw};
})(typeof window!=='undefined'?window:this);
