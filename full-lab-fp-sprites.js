(function(){
  'use strict';
  var A=window.FullLabFPArt, cache={};
  function base(ctx,W,H,accent,accent2,top){
    var ty=H*top;
    A.cabinet(ctx,W*0.06,ty+8,W*0.88,H*0.93-ty, [42,58,68], accent, 2);
    ctx.fillStyle=A.fillGrad(ctx,0,ty,0,ty+12,[[0,'#d4e0e4'],[0.35,'#94a8b2'],[1,'#455a66']]);
    A.rr(ctx,W*0.03,ty,W*0.94,11,4); ctx.fill(); ctx.strokeStyle='rgba(240,250,252,0.35)'; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle=A.css(accent,0.7); ctx.fillRect(W*0.06,ty+13,W*0.24,3);
    return ty;
  }
  function gauge(ctx,x,y,r,val,accent){
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle='#dfe8ea'; ctx.fill(); ctx.strokeStyle='#344b56'; ctx.lineWidth=Math.max(2,r*0.14); ctx.stroke();
    ctx.strokeStyle=A.css(accent,0.9); ctx.lineWidth=Math.max(1.5,r*0.09); ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+Math.cos(val)*r*0.7,y+Math.sin(val)*r*0.7); ctx.stroke();
    ctx.fillStyle='#22343e'; ctx.beginPath(); ctx.arc(x,y,r*0.13,0,Math.PI*2); ctx.fill();
  }
  function drawPpe(ctx,W,H,c){
    var acc=c.accent, x=W*0.18, y=H*0.05, w=W*0.64, h=H*0.88;
    A.rr(ctx,x,y,w,h,10); ctx.fillStyle=A.fillGrad(ctx,x,y,x+w,y+h,[[0,'#2c4450'],[1,'#182b34']]); ctx.fill(); ctx.strokeStyle=A.css(acc,0.8); ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle=A.css(acc,0.85); ctx.fillRect(x+8,y+8,w-16,4);
    ctx.fillStyle='#e9f2f4'; A.rr(ctx,x+w*0.18,y+h*0.18,w*0.64,h*0.46,8); ctx.fill();
    ctx.fillStyle='#c7d6db'; ctx.beginPath(); ctx.moveTo(x+w*0.35,y+h*0.18); ctx.lineTo(x+w*0.5,y+h*0.28); ctx.lineTo(x+w*0.65,y+h*0.18); ctx.lineTo(x+w*0.65,y+h*0.24); ctx.lineTo(x+w*0.5,y+h*0.34); ctx.lineTo(x+w*0.35,y+h*0.24); ctx.fill();
    ctx.strokeStyle='#a8bdc4'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(x+w*0.5,y+h*0.32); ctx.lineTo(x+w*0.5,y+h*0.62); ctx.stroke();
    ctx.fillStyle='#79d6e6'; A.rr(ctx,x+w*0.22,y+h*0.10,w*0.56,h*0.075,7); ctx.fill(); ctx.fillStyle='#1a313c'; A.rr(ctx,x+w*0.30,y+h*0.115,w*0.18,h*0.045,4); ctx.fill(); A.rr(ctx,x+w*0.52,y+h*0.115,w*0.18,h*0.045,4); ctx.fill();
    ctx.fillStyle='#e3b24c'; A.rr(ctx,x+w*0.25,y+h*0.68,w*0.20,h*0.11,5); ctx.fill(); A.rr(ctx,x+w*0.55,y+h*0.68,w*0.20,h*0.11,5); ctx.fill();
    ctx.fillStyle='#42b87a'; ctx.beginPath(); ctx.arc(x+w*0.82,y+h*0.12,10,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#fff'; ctx.fillRect(x+w*0.82-2,y+h*0.12-6,4,12); ctx.fillRect(x+w*0.82-6,y+h*0.12-2,12,4);
    A.text(ctx,'PPE',x+w*0.5,y+h*0.90,Math.max(12,W*0.085),A.css(acc,0.95));
  }
  function drawBench(ctx,W,H,c,s){
    var ty=base(ctx,W,H,c.accent,c.accent2,0.56);
    var shelf=ty-8;
    ctx.fillStyle=A.fillGrad(ctx,0,8,0,shelf,[[0,'rgba(160,190,200,0.10)'],[1,'rgba(12,28,36,0.12)']]); ctx.fillRect(W*0.06,8,W*0.88,shelf-8);
    ctx.strokeStyle='rgba(200,228,235,0.24)'; ctx.lineWidth=2; ctx.strokeRect(W*0.08,26,W*0.84,shelf-30);
    A.bottle(ctx,W*0.15,shelf-64,W*0.055,60,[198,92,86]); A.bottle(ctx,W*0.23,shelf-74,W*0.06,70,[80,168,190]); A.bottle(ctx,W*0.32,shelf-58,W*0.05,54,[230,176,82]);
    var bx=W*0.43, by=shelf-78;
    ctx.fillStyle='rgba(190,230,238,0.28)'; ctx.beginPath(); ctx.moveTo(bx,by+22); ctx.lineTo(bx+12,by); ctx.lineTo(bx+36,by); ctx.lineTo(bx+48,by+22); ctx.lineTo(bx+48,by+70); ctx.quadraticCurveTo(bx+48,by+78,bx+38,by+78); ctx.lineTo(bx+10,by+78); ctx.quadraticCurveTo(bx,by+78,bx,by+68); ctx.closePath(); ctx.fill(); ctx.strokeStyle='rgba(226,244,248,0.7)'; ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='rgba(64,196,190,0.55)'; ctx.beginPath(); ctx.moveTo(bx+3,by+34); ctx.quadraticCurveTo(bx+24,by+29,bx+45,by+34); ctx.lineTo(bx+45,by+66); ctx.quadraticCurveTo(bx+24,by+73,bx+3,by+66); ctx.closePath(); ctx.fill();
    var rx=W*0.58; ctx.fillStyle='rgba(200,234,240,0.24)'; A.rr(ctx,rx,shelf-52,W*0.15,52,7); ctx.fill(); ctx.strokeStyle='rgba(226,244,248,0.65)'; ctx.lineWidth=2; ctx.stroke();
    for(var i=0;i<3;i++){ A.bottle(ctx,rx+8+i*W*0.042,shelf-45,W*0.032,40,[[86,182,182],[224,152,82],[178,110,190]][i]); }
    ctx.fillStyle='#e8f0f2'; A.rr(ctx,rx+W*0.165,shelf-42,W*0.022,42,2); ctx.fill(); ctx.fillStyle='#86d6e6'; ctx.fillRect(rx+W*0.17,shelf-24,W*0.012,18);
    var dx=W*0.80; ctx.fillStyle='#314954'; ctx.beginPath(); ctx.ellipse(dx,shelf-3,W*0.07,6,0,0,Math.PI*2); ctx.fill(); ctx.strokeStyle=A.css(c.accent,0.6); ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(dx-W*0.045,shelf-3); ctx.lineTo(dx+W*0.045,shelf-3); ctx.stroke();
    ctx.fillStyle=A.css(c.accent,0.75); A.text(ctx,'CENTRAL BENCH',W*0.5,H*0.93,Math.max(10,W*0.04),'rgba(220,238,242,0.78)','center',700);
  }
  function drawHood(ctx,W,H,c){
    var acc=c.accent, acc2=c.accent2;
    ctx.fillStyle=A.fillGrad(ctx,W*0.1,0,W*0.9,H,[[0,'#3a5360'],[1,'#1b2f39']]); A.rr(ctx,W*0.10,H*0.04,W*0.80,H*0.86,8); ctx.fill(); ctx.strokeStyle=A.css(acc2,0.65); ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='#1a2c35'; A.rr(ctx,W*0.38,0,W*0.24,H*0.10,4); ctx.fill(); ctx.fillStyle=A.css(acc,0.55); ctx.fillRect(W*0.40,H*0.035,W*0.20,4);
    ctx.fillStyle='#223842'; ctx.fillRect(W*0.14,H*0.12,W*0.72,H*0.10);
    A.text(ctx,'通风橱 · RUNNING',W*0.5,H*0.17,Math.max(10,W*0.055),A.css(acc,0.95));
    A.glass(ctx,W*0.15,H*0.23,W*0.70,H*0.33,acc,0.24);
    ctx.fillStyle='rgba(18,36,44,0.55)'; ctx.fillRect(W*0.18,H*0.45,W*0.64,4);
    A.bottle(ctx,W*0.23,H*0.37,W*0.065,H*0.085,[90,178,190]); A.bottle(ctx,W*0.34,H*0.36,W*0.065,H*0.095,[212,136,78]);
    var fx=W*0.60, fy=H*0.37; ctx.strokeStyle='rgba(220,242,248,0.7)'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(fx,fy+18,20,0,Math.PI); ctx.stroke(); ctx.fillStyle='rgba(70,190,190,0.45)'; ctx.beginPath(); ctx.arc(fx,fy+18,17,0,Math.PI); ctx.fill();
    ctx.fillStyle='rgba(200,245,250,0.25)'; for(var i=0;i<3;i++){ ctx.beginPath(); ctx.ellipse(W*(0.3+i*0.17),H*0.32,8,12,0,0,Math.PI*2); ctx.fill(); }
    ctx.fillStyle='#d6e2e5'; ctx.fillRect(W*0.15,H*0.56,W*0.70,5); ctx.fillStyle='#e6b84c'; ctx.beginPath(); ctx.moveTo(W*0.50,H*0.56); ctx.lineTo(W*0.54,H*0.62); ctx.lineTo(W*0.50,H*0.68); ctx.lineTo(W*0.46,H*0.62); ctx.fill();
    ctx.fillStyle='#1a2c35'; A.rr(ctx,W*0.18,H*0.62,W*0.64,H*0.25,5); ctx.fill(); ctx.strokeStyle='rgba(220,240,244,0.28)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(W*0.5,H*0.62); ctx.lineTo(W*0.5,H*0.87); ctx.moveTo(W*0.26,H*0.74); ctx.lineTo(W*0.74,H*0.74); ctx.stroke();
    ctx.fillStyle='#55c0a0'; ctx.beginPath(); ctx.arc(W*0.77,H*0.15,5,0,Math.PI*2); ctx.fill();
    A.text(ctx,'FUME HOOD',W*0.5,H*0.925,Math.max(10,W*0.05),'rgba(220,238,242,0.75)');
  }
  function drawInstrument(ctx,W,H,c){
    var ty=base(ctx,W,H,c.accent,c.accent2,0.56), acc=c.accent;
    var bx=W*0.12, by=ty-90;
    ctx.fillStyle='#d5e0e3'; A.rr(ctx,bx,by,W*0.31,H*0.30,8); ctx.fill(); ctx.strokeStyle='#405660'; ctx.lineWidth=2; ctx.stroke();
    A.glass(ctx,bx+10,by+16,W*0.31-20,H*0.16,c.accent,0.22);
    ctx.fillStyle='#eef5f6'; ctx.beginPath(); ctx.ellipse(bx+W*0.155,by+16,W*0.10,6,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#10252e'; A.rr(ctx,bx+8,by+H*0.21,W*0.31-16,H*0.07,3); ctx.fill(); A.text(ctx,'0.00 g',bx+W*0.155,by+H*0.245,10,'#8df0d8');
    ctx.fillStyle='#334b56'; A.rr(ctx,W*0.50,ty-H*0.34,W*0.36,H*0.34,8); ctx.fill(); ctx.strokeStyle=A.css(acc,0.5); ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='#0f2a30'; A.rr(ctx,W*0.53,ty-H*0.30,W*0.30,H*0.12,4); ctx.fill(); A.text(ctx,'pH 7.00',W*0.68,ty-H*0.24,Math.max(12,W*0.045),'#7be8d8');
    ctx.fillStyle='#d7e3e6'; A.rr(ctx,W*0.54,ty-H*0.12,W*0.28,H*0.06,4); ctx.fill();
    var px=W*0.78, py=ty-H*0.26; ctx.strokeStyle='#d7e6ea'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px+6,ty-34); ctx.stroke(); ctx.fillStyle='rgba(190,230,238,0.3)'; A.rr(ctx,W*0.73,ty-42,W*0.12,40,5); ctx.fill(); ctx.fillStyle='#57c7ba'; ctx.fillRect(W*0.745,ty-30,W*0.09,22);
    A.bottle(ctx,W*0.89,ty-34,W*0.06,34,[220,168,84]); A.bottle(ctx,W*0.92,ty-44,W*0.055,44,[96,176,206]);
    ctx.fillStyle=A.css(acc,0.8); A.text(ctx,'ANALYTICAL',W*0.5,H*0.93,Math.max(10,W*0.04),'rgba(220,238,242,0.75)');
  }
  function drawStore(ctx,W,H,c){
    var acc=c.accent, x=W*0.08, w=W*0.84;
    A.cabinet(ctx,x,H*0.05,w,H*0.66,[46,62,72],acc,0);
    for(var r=0;r<4;r++){
      var sy=H*(0.10+r*0.145); ctx.fillStyle='rgba(10,22,28,0.66)'; ctx.fillRect(x+6,sy+34,w-12,4);
      var cols=[[92,172,190],[220,156,80],[196,106,102],[140,166,214],[168,190,140],[222,206,134],[176,128,202]];
      for(var i=0;i<5;i++){ A.bottle(ctx,x+10+i*(w-20)/5,sy,Math.max(9,w*0.10),30,cols[(r+i*2)%cols.length],'#1f3038'); }
    }
    var bins=[['acid',[190,92,82]],['base',[86,144,204]],['heavy',[122,146,88]],['organic',[206,158,72]]];
    for(var b=0;b<4;b++){ var bx=x+4+b*(w-8)/4, by=H*0.74, bw=(w-8)/4-4; A.rr(ctx,bx,by,bw,H*0.18,4); ctx.fillStyle=bins[b][1]; ctx.fill(); ctx.strokeStyle='rgba(10,24,30,0.65)'; ctx.lineWidth=1.5; ctx.stroke(); ctx.fillStyle='#e8b943'; ctx.beginPath(); ctx.moveTo(bx+bw/2,by+7); ctx.lineTo(bx+bw/2+8,by+22); ctx.lineTo(bx+bw/2-8,by+22); ctx.fill(); ctx.fillStyle='#16262e'; ctx.fillRect(bx+bw/2-1.5,by+11,3,6); }
    ctx.fillStyle='#e6c14b'; A.text(ctx,'WASTE',W*0.5,H*0.955,Math.max(10,W*0.075),A.css(acc,0.9));
  }
  function drawSafety(ctx,W,H,c){
    var acc=c.accent;
    ctx.fillStyle='#1d323c'; A.rr(ctx,W*0.08,H*0.05,W*0.84,H*0.88,8); ctx.fill(); ctx.strokeStyle='rgba(206,232,238,0.25)'; ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='#7b98a5'; ctx.fillRect(W*0.42,H*0.06,W*0.035,H*0.46); ctx.fillStyle='#b8ccd3'; ctx.beginPath(); ctx.ellipse(W*0.44,H*0.12,W*0.16,8,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#c9dbe0'; ctx.lineWidth=2; for(var i=0;i<5;i++){ ctx.beginPath(); ctx.moveTo(W*0.44-4+i*2,H*0.135); ctx.lineTo(W*0.44-12+i*6,H*0.18); ctx.stroke(); }
    ctx.fillStyle='#cfdde1'; A.rr(ctx,W*0.30,H*0.38,W*0.28,H*0.05,3); ctx.fill(); ctx.fillStyle='#4fb7c9'; A.rr(ctx,W*0.15,H*0.52,W*0.34,H*0.10,8); ctx.fill(); ctx.fillStyle='#9bd6e2'; ctx.beginPath(); ctx.ellipse(W*0.32,H*0.56,W*0.12,6,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#d6e2e5'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(W*0.26,H*0.38); ctx.lineTo(W*0.26,H*0.52); ctx.stroke();
    ctx.fillStyle='#c7443e'; A.rr(ctx,W*0.68,H*0.50,W*0.20,H*0.36,8); ctx.fill(); ctx.fillStyle='#e8eef0'; A.rr(ctx,W*0.74,H*0.43,W*0.08,H*0.08,4); ctx.fill(); ctx.fillStyle='#2c3136'; ctx.fillRect(W*0.78,H*0.40,W*0.02,12); ctx.strokeStyle='#2b3035'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(W*0.78,H*0.46,8,Math.PI*1.1,Math.PI*1.9); ctx.stroke();
    ctx.fillStyle='#3aa96e'; A.rr(ctx,W*0.56,H*0.06,W*0.28,H*0.20,5); ctx.fill(); ctx.fillStyle='#fff'; ctx.fillRect(W*0.695,H*0.09,W*0.03,H*0.14); ctx.fillRect(W*0.64,H*0.15,W*0.14,H*0.03);
    ctx.fillStyle=A.css(acc,0.88); A.text(ctx,'SAFETY',W*0.5,H*0.925,Math.max(10,W*0.08));
  }
  function drawPrep(ctx,W,H,c){
    var ty=base(ctx,W,H,c.accent,c.accent2,0.58), acc=c.accent;
    ctx.fillStyle='#c9b48e'; A.rr(ctx,W*0.10,ty-38,W*0.24,H*0.14,6); ctx.fill();
    ctx.fillStyle='#9a6fa8'; ctx.beginPath(); ctx.ellipse(W*0.19,ty-38,W*0.075,18,0,Math.PI,0); ctx.fill(); ctx.strokeStyle='#e2d2ea'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(W*0.19,ty-38,W*0.045,Math.PI,0); ctx.stroke();
    ctx.fillStyle='#5da864'; ctx.beginPath(); ctx.moveTo(W*0.26,ty-36); ctx.quadraticCurveTo(W*0.32,ty-62,W*0.37,ty-36); ctx.fill();
    A.glass(ctx,W*0.40,ty-54,W*0.17,H*0.18,acc,0.2); ctx.fillStyle='rgba(190,220,192,0.7)'; ctx.fillRect(W*0.42,ty-40,W*0.13,16);
    ctx.fillStyle='#d5e0e4'; A.rr(ctx,W*0.61,ty-52,W*0.26,H*0.17,5); ctx.fill(); ctx.strokeStyle='#455b65'; ctx.lineWidth=2; ctx.stroke(); ctx.fillStyle='#9ed3dd'; ctx.fillRect(W*0.65,ty-44,W*0.18,3);
    A.bottle(ctx,W*0.90,ty-50,W*0.055,50,[196,160,84]); A.bottle(ctx,W*0.95,ty-44,W*0.05,44,[90,166,200]);
    ctx.fillStyle=A.css(acc,0.8); A.text(ctx,'SLIDE PREP',W*0.5,H*0.93,Math.max(10,W*0.045),'rgba(220,238,242,0.78)');
  }
  function drawMicro(ctx,W,H,c){
    var ty=base(ctx,W,H,c.accent,c.accent2,0.64), acc=c.accent;
    var cx=W*0.52, by=ty-4;
    ctx.fillStyle='#233a44'; A.rr(ctx,cx-W*0.20,by-24,W*0.40,24,8); ctx.fill(); ctx.strokeStyle=A.css(acc,0.55); ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='#e4eef0'; A.rr(ctx,cx-W*0.22,by-20,W*0.13,8,3); ctx.fill();
    ctx.fillStyle='#d4e0e3'; ctx.beginPath(); ctx.moveTo(cx-W*0.06,by-24); ctx.quadraticCurveTo(cx-W*0.15,by-100,cx-W*0.04,by-H*0.42); ctx.lineTo(cx+W*0.06,by-H*0.42); ctx.quadraticCurveTo(cx+W*0.13,by-90,cx+W*0.04,by-24); ctx.fill(); ctx.strokeStyle='#405660'; ctx.lineWidth=2.5; ctx.stroke();
    ctx.fillStyle='#203740'; A.rr(ctx,cx-W*0.08,by-H*0.36,W*0.20,H*0.09,5); ctx.fill();
    ctx.save(); ctx.translate(cx-W*0.08,by-H*0.43); ctx.rotate(-0.45); ctx.fillStyle='#dde8ea'; A.rr(ctx,-W*0.05,-W*0.05,W*0.13,W*0.05,4); ctx.fill(); ctx.strokeStyle='#405660'; ctx.lineWidth=2; ctx.stroke(); ctx.restore();
    ctx.fillStyle='#243c46'; ctx.fillRect(cx-W*0.16,by-H*0.25,W*0.30,7);
    ctx.fillStyle='#b6e3ee'; ctx.fillRect(cx-W*0.12,by-H*0.245,W*0.16,4);
    ctx.fillStyle='#c7d6db'; for(var i=-1;i<=1;i++){ A.rr(ctx,cx+i*10-3,by-H*0.34,6,H*0.10,2); ctx.fill(); ctx.fillStyle=A.css(acc,0.8); }
    ctx.fillStyle='#8bd5de'; ctx.beginPath(); ctx.arc(cx,by-20,8,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=A.css(acc,0.78); A.text(ctx,'MICROSCOPE',W*0.5,H*0.93,Math.max(10,W*0.05),'rgba(220,238,242,0.75)');
  }
  function drawCulture(ctx,W,H,c){
    var acc=c.accent, acc2=c.accent2;
    A.cabinet(ctx,W*0.08,H*0.05,W*0.84,H*0.88,[28,46,56],acc,0);
    ctx.fillStyle='#314c58'; ctx.fillRect(W*0.12,H*0.10,W*0.76,H*0.07); A.text(ctx,'生物安全柜 · FLOW OK',W*0.5,H*0.135,Math.max(9,W*0.055),A.css(acc,0.95));
    A.glass(ctx,W*0.14,H*0.20,W*0.72,H*0.36,acc,0.26);
    ctx.fillStyle='rgba(180,220,228,0.22)'; ctx.fillRect(W*0.17,H*0.46,W*0.66,4);
    var cols=[[238,226,182],[224,196,148],[236,232,200]];
    for(var i=0;i<3;i++){ ctx.fillStyle=cols[i]; ctx.beginPath(); ctx.ellipse(W*(0.27+i*0.18),H*0.46,Math.min(26,W*0.115),9,0,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='rgba(240,248,250,0.6)'; ctx.lineWidth=2; ctx.stroke(); }
    ctx.fillStyle='rgba(124,194,226,0.45)'; ctx.beginPath(); ctx.moveTo(W*0.20,H*0.30); ctx.lineTo(W*0.26,H*0.62); ctx.strokeStyle=A.css(acc2,0.55); ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(W*0.74,H*0.26); ctx.lineTo(W*0.78,H*0.58); ctx.stroke();
    ctx.fillStyle='#142932'; ctx.fillRect(W*0.12,H*0.62,W*0.76,H*0.055); ctx.fillStyle=A.css(acc2,0.55); for(var g=0;g<14;g++) ctx.fillRect(W*0.14+g*W*0.052,H*0.63,W*0.026,H*0.035);
    ctx.fillStyle='#8b73c7'; A.rr(ctx,W*0.17,H*0.74,W*0.27,H*0.09,4); ctx.fill(); ctx.fillStyle='#eef6f8'; A.text(ctx,'UV',W*0.305,H*0.785,Math.max(10,W*0.055),'#eef6f8');
    ctx.fillStyle='#e2edf0'; A.rr(ctx,W*0.54,H*0.73,W*0.28,H*0.12,4); ctx.fill(); ctx.fillStyle='#16323a'; A.text(ctx,'37℃',W*0.68,H*0.79,Math.max(11,W*0.06),'#7de0c8');
    A.text(ctx,'BIOSAFETY CABINET',W*0.5,H*0.955,Math.max(9,W*0.048),'rgba(220,238,242,0.75)');
  }
  function drawWash(ctx,W,H,c){
    var ty=base(ctx,W,H,c.accent,c.accent2,0.62), acc=c.accent;
    var ax=W*0.10, aw=W*0.50, ay=ty-H*0.36;
    ctx.fillStyle=A.fillGrad(ctx,ax,ay,ax+aw,ty,[[0,'#9fb2ba'],[0.45,'#6e858f'],[1,'#4a606b']]); A.rr(ctx,ax,ay,aw,H*0.36,10); ctx.fill(); ctx.strokeStyle='#cfe0e4'; ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='#2b414c'; ctx.beginPath(); ctx.arc(ax+aw*0.46,ay+H*0.20,Math.min(aw,H)*0.24,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='#a9c0c7'; ctx.lineWidth=4; ctx.stroke();
    ctx.strokeStyle='#d8e6e9'; ctx.lineWidth=3; for(var i=0;i<4;i++){ var an=i*Math.PI/2+0.4; ctx.beginPath(); ctx.moveTo(ax+aw*0.46,ay+H*0.20); ctx.lineTo(ax+aw*0.46+Math.cos(an)*Math.min(aw,H)*0.17,ay+H*0.20+Math.sin(an)*Math.min(aw,H)*0.17); ctx.stroke(); }
    gauge(ctx,ax+aw*0.84,ay+16,13,0.8,acc);
    ctx.fillStyle='#10262f'; A.rr(ctx,ax+aw*0.62,ay+34,aw*0.28,H*0.08,4); ctx.fill(); A.text(ctx,'121℃',ax+aw*0.76,ay+34+H*0.04,10,'#7de0c8');
    ctx.fillStyle='#d4e2e5'; A.rr(ctx,W*0.66,ty-H*0.12,W*0.26,H*0.10,5); ctx.fill(); ctx.fillStyle='#3e5863'; ctx.beginPath(); ctx.ellipse(W*0.79,ty-H*0.11,W*0.09,5,0,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='#c8dce0'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(W*0.80,ty-H*0.12); ctx.lineTo(W*0.80,ty-H*0.24); ctx.quadraticCurveTo(W*0.80,ty-H*0.28,W*0.72,ty-H*0.26); ctx.stroke();
    ctx.fillStyle='rgba(220,242,246,0.18)'; for(var s=0;s<3;s++){ ctx.beginPath(); ctx.ellipse(W*(0.70+s*0.06),ty-H*(0.20+s*0.10),8,12,0,0,Math.PI*2); ctx.fill(); }
    A.text(ctx,'AUTOCLAVE',W*0.5,H*0.955,Math.max(10,W*0.06),A.css(acc,0.82));
  }
  function drawMech(ctx,W,H,c){
    var ty=base(ctx,W,H,c.accent,c.accent2,0.58), acc=c.accent;
    ctx.fillStyle='#233b46'; A.rr(ctx,W*0.06,ty-34,W*0.88,H*0.10,5); ctx.fill(); ctx.fillStyle='#a7bdc5'; ctx.fillRect(W*0.08,ty-30,W*0.84,3);
    var dots=20; for(var i=0;i<dots;i++){ ctx.fillStyle='rgba(14,28,34,0.55)'; ctx.beginPath(); ctx.arc(W*(0.10+i*0.80/(dots-1)),ty-23,2.2,0,Math.PI*2); ctx.fill(); }
    ctx.fillStyle='#d5e2e6'; A.rr(ctx,W*0.40,ty-66,W*0.18,H*0.14,6); ctx.fill(); ctx.strokeStyle='#405660'; ctx.lineWidth=2; ctx.stroke(); ctx.fillStyle=A.css(acc,0.85); A.rr(ctx,W*0.43,ty-60,W*0.12,8,3); ctx.fill();
    ctx.fillStyle='#516a75'; A.rr(ctx,W*0.26,ty-58,W*0.055,H*0.16,4); ctx.fill(); A.rr(ctx,W*0.66,ty-58,W*0.055,H*0.16,4); ctx.fill();
    ctx.fillStyle='#7fe3d4'; ctx.fillRect(W*0.27,ty-52,W*0.03,8); ctx.fillRect(W*0.67,ty-52,W*0.03,8);
    ctx.fillStyle='#223842'; A.rr(ctx,W*0.74,ty-88,W*0.18,H*0.24,5); ctx.fill(); ctx.strokeStyle=A.css(acc,0.5); ctx.lineWidth=2; ctx.stroke(); ctx.fillStyle='#0e262e'; A.rr(ctx,W*0.765,ty-80,W*0.13,H*0.10,3); ctx.fill(); A.text(ctx,'0.082 s',W*0.83,ty-66,10,'#7fe3d4');
    ctx.fillStyle='rgba(200,235,240,0.25)'; ctx.fillRect(W*0.21,ty-72,W*0.04,34); ctx.fillRect(W*0.70,ty-72,W*0.04,34);
  }
  function drawElec(ctx,W,H,c){
    var ty=base(ctx,W,H,c.accent,c.accent2,0.58), acc=c.accent;
    ctx.fillStyle='#243d48'; A.rr(ctx,W*0.08,ty-H*0.38,W*0.34,H*0.38,8); ctx.fill(); ctx.strokeStyle=A.css(acc,0.55); ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='#0d2830'; A.rr(ctx,W*0.11,ty-H*0.34,W*0.28,H*0.22,4); ctx.fill();
    ctx.strokeStyle='#67e2d0'; ctx.lineWidth=2.5; ctx.beginPath(); for(var x=0;x<=100;x++){ var xx=W*0.12+x*(W*0.26)/100; var yy=ty-H*0.23+Math.sin(x/100*Math.PI*4)*H*0.065; if(x===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy); } ctx.stroke();
    ctx.fillStyle='#d6e3e6'; for(var k=0;k<3;k++){ ctx.beginPath(); ctx.arc(W*(0.15+k*0.08),ty-H*0.075,7,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#405660'; ctx.beginPath(); ctx.arc(W*(0.15+k*0.08),ty-H*0.075,2,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#d6e3e6'; }
    ctx.fillStyle='#2e4854'; A.rr(ctx,W*0.47,ty-H*0.32,W*0.24,H*0.32,6); ctx.fill(); ctx.strokeStyle='rgba(210,235,240,0.28)'; ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='#0e2a33'; A.rr(ctx,W*0.50,ty-H*0.28,W*0.18,H*0.11,3); ctx.fill(); A.text(ctx,'3.00 V',W*0.59,ty-H*0.225,10,'#7fe3d4');
    ctx.fillStyle='#5bd1cb'; ctx.beginPath(); ctx.arc(W*0.53,ty-H*0.10,8,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#e3b453'; ctx.beginPath(); ctx.arc(W*0.64,ty-H*0.10,8,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#233b45'; A.rr(ctx,W*0.75,ty-H*0.34,W*0.19,H*0.34,7); ctx.fill(); ctx.strokeStyle=A.css(acc,0.5); ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='#0d2830'; A.rr(ctx,W*0.775,ty-H*0.30,W*0.14,H*0.11,3); ctx.fill(); A.text(ctx,'0.30 A',W*0.845,ty-H*0.245,10,'#7fe3d4');
    ctx.strokeStyle='#d15c54'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(W*0.53,ty-H*0.02); ctx.lineTo(W*0.53,ty+10); ctx.stroke(); ctx.strokeStyle='#4b8ed8'; ctx.beginPath(); ctx.moveTo(W*0.64,ty-H*0.02); ctx.lineTo(W*0.64,ty+10); ctx.stroke();
  }
  function drawOptics(ctx,W,H,c){
    var ty=base(ctx,W,H,c.accent,c.accent2,0.62), acc=c.accent;
    ctx.fillStyle='#1d343e'; A.rr(ctx,W*0.02,ty-22,W*0.96,H*0.09,4); ctx.fill();
    for(var gx=0;gx<22;gx++){ ctx.fillStyle='rgba(170,205,214,0.26)'; ctx.beginPath(); ctx.arc(W*(0.05+gx*0.043),ty-12,1.6,0,Math.PI*2); ctx.fill(); }
    ctx.fillStyle='#d64d48'; A.rr(ctx,W*0.09,ty-H*0.22,W*0.12,H*0.16,4); ctx.fill(); ctx.fillStyle='#ffb0a6'; ctx.beginPath(); ctx.arc(W*0.152,ty-H*0.14,5,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='rgba(255,82,72,0.85)'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.moveTo(W*0.16,ty-H*0.14); ctx.lineTo(W*0.86,ty-H*0.14); ctx.stroke();
    ctx.fillStyle='rgba(255,84,72,0.16)'; ctx.fillRect(W*0.16,ty-H*0.19,W*0.70,H*0.10);
    for(var i=0;i<3;i++){ var lx=W*(0.30+i*0.16); ctx.fillStyle='#cbdbe0'; A.rr(ctx,lx,ty-H*0.27,W*0.045,H*0.23,3); ctx.fill(); ctx.fillStyle='rgba(130,222,230,0.45)'; ctx.beginPath(); ctx.ellipse(lx+W*0.0225,ty-H*0.14,6,16,0,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='#455d68'; ctx.lineWidth=2; ctx.stroke(); }
    ctx.fillStyle='#203640'; A.rr(ctx,W*0.78,ty-H*0.34,W*0.15,H*0.32,4); ctx.fill(); ctx.fillStyle='#0f2a30'; ctx.fillRect(W*0.80,ty-H*0.31,W*0.11,H*0.20);
    ctx.fillStyle='rgba(244,110,120,0.85)'; for(var f=0;f<4;f++) ctx.fillRect(W*(0.81+f*0.024),ty-H*0.30,W*0.009,H*0.18);
    ctx.fillStyle='#e7be42'; ctx.beginPath(); ctx.moveTo(W*0.06,ty-H*0.37); ctx.lineTo(W*0.14,ty-H*0.37); ctx.lineTo(W*0.10,ty-H*0.29); ctx.fill(); ctx.fillStyle='#1a251f'; A.text(ctx,'!',W*0.10,ty-H*0.345,10,'#1a251f');
  }
  function drawThermal(ctx,W,H,c){
    var ty=base(ctx,W,H,c.accent,c.accent2,0.60), acc=c.accent;
    ctx.fillStyle='#b87948'; A.rr(ctx,W*0.24,ty-H*0.30,W*0.26,H*0.30,8); ctx.fill(); ctx.fillStyle='#d69a62'; ctx.beginPath(); ctx.ellipse(W*0.37,ty-H*0.30,W*0.13,8,0,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='#f0c792'; ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='#4a5e68'; A.rr(ctx,W*0.31,ty-H*0.44,W*0.12,H*0.15,4); ctx.fill(); ctx.strokeStyle='#dfe9ec'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.moveTo(W*0.42,ty-H*0.42); ctx.lineTo(W*0.38,ty-H*0.20); ctx.stroke(); ctx.fillStyle='#e25e50'; ctx.beginPath(); ctx.arc(W*0.38,ty-H*0.18,5,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='rgba(190,230,240,0.28)'; A.rr(ctx,W*0.58,ty-H*0.26,W*0.18,H*0.26,5); ctx.fill(); ctx.strokeStyle='rgba(225,244,248,0.7)'; ctx.lineWidth=2; ctx.stroke(); ctx.fillStyle='rgba(96,190,205,0.6)'; ctx.fillRect(W*0.60,ty-H*0.18,W*0.14,H*0.16);
    ctx.strokeStyle='rgba(220,240,245,0.26)'; ctx.lineWidth=2; for(var s=0;s<3;s++){ ctx.beginPath(); ctx.moveTo(W*(0.64+s*0.04),ty-H*0.30); ctx.quadraticCurveTo(W*(0.66+s*0.04),ty-H*0.38,W*(0.63+s*0.04),ty-H*0.43); ctx.stroke(); }
    ctx.fillStyle='#223942'; A.rr(ctx,W*0.79,ty-H*0.34,W*0.15,H*0.22,5); ctx.fill(); ctx.fillStyle='#0f2830'; A.rr(ctx,W*0.81,ty-H*0.31,W*0.11,H*0.10,3); ctx.fill(); A.text(ctx,'51.8℃',W*0.865,ty-H*0.26,10,'#ffb89a');
  }
  function drawModern(ctx,W,H,c){
    var ty=base(ctx,W,H,c.accent,c.accent2,0.60), acc=c.accent;
    ctx.fillStyle='#233d47'; A.rr(ctx,W*0.05,ty-42,W*0.90,H*0.12,5); ctx.fill(); ctx.fillStyle='#a7bdc5'; ctx.fillRect(W*0.07,ty-38,W*0.86,3);
    ctx.fillStyle='#3d5662'; A.rr(ctx,W*0.10,ty-H*0.32,W*0.20,H*0.28,6); ctx.fill(); ctx.fillStyle='rgba(124,194,240,0.65)'; A.rr(ctx,W*0.15,ty-H*0.24,W*0.10,H*0.13,4); ctx.fill();
    ctx.strokeStyle='rgba(124,194,240,0.65)'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(W*0.20,ty-H*0.18); ctx.lineTo(W*0.54,ty-H*0.18); ctx.stroke();
    ctx.fillStyle='#d3e0e4'; A.rr(ctx,W*0.40,ty-H*0.29,W*0.22,H*0.18,5); ctx.fill(); ctx.strokeStyle='#415762'; ctx.lineWidth=2; ctx.stroke(); ctx.fillStyle='rgba(112,202,222,0.42)'; ctx.beginPath(); ctx.ellipse(W*0.51,ty-H*0.20,W*0.075,11,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#29434e'; A.rr(ctx,W*0.68,ty-H*0.32,W*0.26,H*0.28,5); ctx.fill(); ctx.fillStyle='#0f2830'; A.rr(ctx,W*0.71,ty-H*0.28,W*0.20,H*0.11,3); ctx.fill(); A.text(ctx,'Uc 0.90 V',W*0.81,ty-H*0.225,10,'#7fe3d4');
    ctx.fillStyle='#d7e3e6'; ctx.beginPath(); ctx.arc(W*0.74,ty-H*0.10,8,0,Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(W*0.88,ty-H*0.10,8,0,Math.PI*2); ctx.fill();
  }
  function sprite(subject,st){
    var key=subject+'-'+st.id; if(cache[key]) return cache[key];
    var sub=window.FullLabData.subjects[subject], c=window.FullLabFPData.colors[subject];
    var H=300, W=Math.max(190,Math.min(680,Math.round(H*st.w/st.h)));
    var cv=A.make(W,H), ctx=cv.getContext('2d');
    A.drawShadow(ctx,W,H);
    var map={ppe:drawPpe,bench:drawBench,hood:drawHood,instrument:drawInstrument,store:drawStore,safety:drawSafety,prep:drawPrep,micro:drawMicro,culture:drawCulture,wash:drawWash,mech:drawMech,elec:drawElec,optics:drawOptics,thermal:drawThermal,modern:drawModern};
    var fn=map[st.kind]||drawBench;
    (function(){ fn(ctx,W,H,c,sub); })();
    ctx.fillStyle='rgba(8,18,24,0.55)'; ctx.fillRect(0,H-3,W,3);
    cache[key]=cv; return cv;
  }
  window.FullLabFPSprites={sprite:sprite};
})();