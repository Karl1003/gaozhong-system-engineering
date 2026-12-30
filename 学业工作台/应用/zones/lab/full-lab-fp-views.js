(function(){
  'use strict';
  var A=window.FullLabFPArt;
  function rng(seed){ var s=seed>>>0; return function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }
  function wavelength(lam){
    var r=0,g=0,b=0;
    if(lam<440){ r=-(lam-440)/60; b=1; } else if(lam<490){ g=(lam-440)/50; b=1; } else if(lam<510){ g=1; b=-(lam-510)/20; } else if(lam<580){ r=(lam-510)/70; g=1; } else if(lam<645){ r=1; g=-(lam-645)/65; } else { r=1; }
    return [Math.round(255*Math.max(0,Math.min(1,r))),Math.round(255*Math.max(0,Math.min(1,g))),Math.round(255*Math.max(0,Math.min(1,b)))];
  }
  function prep(cv,w,h){ cv.width=w||360; cv.height=h||210; var x=cv.getContext('2d'); x.clearRect(0,0,cv.width,cv.height); return x; }
  function micro(cv,sample,stain,focus,light,objective){
    var W=360,H=210,x=prep(cv,W,H);
    x.fillStyle='#06151b'; x.fillRect(0,0,W,H);
    var tmp=A.make(W,H), t=tmp.getContext('2d');
    var cx=W/2, cy=H/2, R=90, r=rng(sample.length*97+objective*13+5);
    t.fillStyle=A.css([230,240,228],0.06+light/180); t.fillRect(0,0,W,H);
    t.save(); t.beginPath(); t.arc(cx,cy,R,0,Math.PI*2); t.clip();
    if(sample==='onion'){
      t.fillStyle='#b45a9e'; t.fillRect(cx-R,cy-R,R*2,R*2);
      for(var i=0;i<5;i++){ for(var j=0;j<3;j++){ var ox=cx-R+16+i*40-(j%2)*18, oy=cy-R+18+j*66; A.rr(t,ox,oy,36,58,7); t.fillStyle='rgba(122,40,112,0.55)'; t.fill(); t.strokeStyle='rgba(244,196,232,0.9)'; t.lineWidth=3; t.stroke(); t.fillStyle='rgba(68,20,70,0.85)'; t.beginPath(); t.ellipse(ox+18+(r()-0.5)*10,oy+29+(r()-0.5)*18,5,4,0,0,Math.PI*2); t.fill(); } }
    } else if(sample==='mouth'){
      t.fillStyle='#6aa8c6'; t.fillRect(cx-R,cy-R,R*2,R*2);
      for(var m=0;m<14;m++){ var mx=cx-R+r()*R*2, my=cy-R+r()*R*2; var rad2=22+r()*18; t.beginPath(); for(var k=0;k<6;k++){ var an=k/6*Math.PI*2; var rr=rad2*(0.75+r()*0.35); var px=mx+Math.cos(an)*rr, py=my+Math.sin(an)*rr; if(k===0) t.moveTo(px,py); else t.lineTo(px,py); } t.closePath(); t.fillStyle='rgba(204,232,242,0.72)'; t.fill(); t.strokeStyle='rgba(120,186,214,0.95)'; t.lineWidth=2; t.stroke(); t.fillStyle='rgba(38,82,138,0.92)'; t.beginPath(); t.arc(mx,my,6+r()*3,0,Math.PI*2); t.fill(); }
    } else if(sample==='yeast'){
      t.fillStyle='#345a48'; t.fillRect(cx-R,cy-R,R*2,R*2);
      for(var y=0;y<32;y++){ var yx=cx-R+r()*R*2, yy=cy-R+r()*R*2, ang=r()*Math.PI; t.save(); t.translate(yx,yy); t.rotate(ang); t.fillStyle='rgba(236,220,154,0.85)'; t.beginPath(); t.ellipse(0,0,10+r()*6,6+r()*4,0,0,Math.PI*2); t.fill(); t.strokeStyle='rgba(252,244,196,0.95)'; t.lineWidth=1.6; t.stroke(); if(r()>0.55){ t.beginPath(); t.ellipse(13,4,5,4,0,0,Math.PI*2); t.fill(); t.stroke(); } t.fillStyle='rgba(120,86,52,0.65)'; t.beginPath(); t.arc(-2,0,3,0,Math.PI*2); t.fill(); t.restore(); }
    } else {
      t.fillStyle='#3c7452'; t.fillRect(cx-R,cy-R,R*2,R*2);
      for(var a=0;a<5;a++){ for(var b=0;b<4;b++){ var lx=cx-R+10+a*42, ly=cy-R+10+b*48; t.beginPath(); for(var p=0;p<6;p++){ var an2=p/6*Math.PI*2; var px2=lx+20+Math.cos(an2)*19, py2=ly+22+Math.sin(an2)*20; if(p===0) t.moveTo(px2,py2); else t.lineTo(px2,py2); } t.closePath(); t.fillStyle='rgba(86,154,96,0.62)'; t.fill(); t.strokeStyle='rgba(176,230,168,0.92)'; t.lineWidth=3; t.stroke(); for(var q=0;q<5;q++){ t.fillStyle='rgba(60,128,74,0.95)'; t.beginPath(); t.arc(lx+8+r()*24,ly+8+r()*26,3,0,Math.PI*2); t.fill(); } } }
    }
    t.restore();
    var blur=Math.max(0,Math.min(7,Math.abs(focus-72)/4.5));
    if(blur>0.25 && 'filter' in x) x.filter='blur('+blur.toFixed(1)+'px)';
    x.globalAlpha=0.45+light/160; x.drawImage(tmp,0,0); x.filter='none'; x.globalAlpha=1;
    x.save(); x.beginPath(); x.arc(cx,cy,R+8,0,Math.PI*2); x.clip(); x.fillStyle='rgba(4,14,18,'+(0.6-light/240)+')'; x.fillRect(0,0,W,H); x.restore();
    x.strokeStyle='#20363f'; x.lineWidth=14; x.beginPath(); x.arc(cx,cy,R+13,0,Math.PI*2); x.stroke();
    x.strokeStyle='rgba(206,232,238,0.55)'; x.lineWidth=3; x.beginPath(); x.arc(cx,cy,R+7,0,Math.PI*2); x.stroke();
    x.strokeStyle='rgba(200,236,242,0.28)'; x.lineWidth=1; x.beginPath(); x.moveTo(cx-18,cy); x.lineTo(cx+18,cy); x.moveTo(cx,cy-18); x.lineTo(cx,cy+18); x.stroke();
    A.text(x,objective+'× · '+(stain||'清水'),W-8,H-12,11,'rgba(196,230,236,0.85)','right');
  }
  function plate(cv,sample,medium,count,color){
    var W=360,H=210,x=prep(cv,W,H);
    x.fillStyle='#071921'; x.fillRect(0,0,W,H);
    var cx=W/2, cy=H/2-2, R=78, r=rng(sample.length*53+medium.length*31+count);
    x.fillStyle='rgba(42,70,82,0.55)'; x.beginPath(); x.arc(cx,cy,R+18,0,Math.PI*2); x.fill();
    x.fillStyle=medium==='emb'?'#8c5e88':(medium==='pda'?'#b99c58':'#c9a24c'); x.beginPath(); x.arc(cx,cy,R,0,Math.PI*2); x.fill();
    x.strokeStyle='rgba(226,244,248,0.72)'; x.lineWidth=4; x.stroke();
    x.strokeStyle='rgba(236,252,255,0.28)'; x.lineWidth=2; x.beginPath(); x.arc(cx,cy,R-7,0,Math.PI*2); x.stroke();
    for(var i=0;i<count;i++){ var ang=r()*Math.PI*2, rad=Math.sqrt(r())*(R-12), px=cx+Math.cos(ang)*rad, py=cy+Math.sin(ang)*rad, rr=2.5+r()*5; x.fillStyle=A.css([color[0]*(0.82+r()*0.2),color[1]*(0.82+r()*0.2),color[2]*(0.82+r()*0.2)],0.92); x.beginPath(); x.arc(px,py,rr,0,Math.PI*2); x.fill(); x.strokeStyle='rgba(40,50,40,0.35)'; x.lineWidth=1; x.stroke(); }
    x.fillStyle='rgba(236,246,248,0.16)'; x.beginPath(); x.ellipse(cx-30,cy-38,32,14,-0.5,0,Math.PI*2); x.fill();
    A.text(x,'37 ℃ · 24 h · 菌落 '+count+' 个',W-10,H-12,11,'rgba(196,230,236,0.82)','right');
  }
  function track(cv,tilt,dist,a,v,dt){
    var W=360,H=210,x=prep(cv,W,H);
    x.fillStyle='#07171f'; x.fillRect(0,0,W,H);
    x.strokeStyle='rgba(120,190,200,0.12)'; x.lineWidth=1; for(var gx=0;gx<W;gx+=30){ x.beginPath(); x.moveTo(gx,0); x.lineTo(gx,H); x.stroke(); } for(var gy=0;gy<H;gy+=30){ x.beginPath(); x.moveTo(0,gy); x.lineTo(W,gy); x.stroke(); }
    var y0=H-48, rad=tilt*Math.PI/180, len=260;
    x.strokeStyle='#9ab4be'; x.lineWidth=7; x.beginPath(); x.moveTo(36,y0+10); x.lineTo(36+len,y0+10-len*Math.tan(rad)); x.stroke();
    x.strokeStyle='rgba(230,246,250,0.55)'; x.lineWidth=2; x.beginPath(); x.moveTo(36,y0+6); x.lineTo(36+len,y0+6-len*Math.tan(rad)); x.stroke();
    var ex=36+len, ey=y0+10-len*Math.tan(rad);
    x.fillStyle='#e7b24c'; A.rr(x,ex-46,ey-24,36,18,4); x.fill(); x.fillStyle='#2c4652'; x.fillRect(ex-44,ey-26,20,4);
    x.strokeStyle='rgba(255,212,120,0.75)'; x.lineWidth=2; x.beginPath(); x.moveTo(ex-10,ey-16); x.lineTo(ex+16,ey-16); x.stroke();
    x.strokeStyle='#66d8cc'; x.lineWidth=3; x.beginPath(); x.moveTo(ex+4,ey-28); x.lineTo(ex+4,ey+4); x.stroke();
    x.fillStyle='rgba(102,216,204,0.18)'; x.fillRect(ex+1,ey-28,6,30);
    x.fillStyle='#233e49'; A.rr(x,254,24,92,54,8); x.fill(); x.strokeStyle='rgba(102,216,204,0.45)'; x.lineWidth=2; x.stroke();
    x.fillStyle='#09242c'; A.rr(x,262,32,76,24,4); x.fill(); A.text(x,(dt*1000).toFixed(1)+' ms',300,44,15,'#73eadc');
    A.text(x,'θ = '+tilt.toFixed(1)+'°  s = '+dist.toFixed(2)+' m',W/2,H-10,11,'rgba(196,230,236,0.85)');
    x.fillStyle='#e7b24c'; x.beginPath(); x.moveTo(54,26); x.lineTo(110,26); x.lineTo(110,18); x.lineTo(124,29); x.lineTo(110,40); x.lineTo(110,32); x.lineTo(54,32); x.fill();
    A.text(x,'a = '+a.toFixed(2)+' m·s⁻²  v = '+v.toFixed(2)+' m·s⁻¹',118,54,11,'rgba(255,220,156,0.9)','left');
  }
  function circuit(cv,u,r,closed){
    var W=360,H=210,x=prep(cv,W,H);
    x.fillStyle='#07181f'; x.fillRect(0,0,W,H);
    x.strokeStyle='rgba(110,180,190,0.10)'; for(var g=0;g<W;g+=20){ x.beginPath(); x.moveTo(g,0); x.lineTo(g,H); x.stroke(); } for(var h=0;h<H;h+=20){ x.beginPath(); x.moveTo(0,h); x.lineTo(W,h); x.stroke(); }
    var l=48, t=48, rr=W-48, b=H-42;
    x.strokeStyle=closed?'#6ee1d1':'#6d8994'; x.lineWidth=3; x.lineJoin='round';
    x.beginPath(); x.moveTo(l,t); x.lineTo(l,b); x.lineTo(W/2,b); x.stroke();
    x.beginPath(); x.moveTo(W/2,b); x.lineTo(rr,b); x.lineTo(rr,t); x.lineTo(250,t); x.stroke();
    x.beginPath(); x.moveTo(l,t); x.lineTo(58,t); x.moveTo(108,t); x.lineTo(156,t); x.stroke();
    x.beginPath(); x.moveTo(226,t); x.lineTo(250,t); x.stroke();
    x.strokeStyle='#e7b24c'; x.lineWidth=2.5; for(var i=0;i<4;i++){ var bx=168+i*13; x.beginPath(); x.moveTo(bx,t-6); x.lineTo(bx+8,t+6); x.lineTo(bx+16,t-6); x.lineTo(bx+24,t+6); x.stroke(); }
    x.strokeStyle='#e7b24c'; x.lineWidth=2.5; x.beginPath(); x.moveTo(250,t); x.lineTo(250,t-22); x.stroke(); x.strokeStyle='#d2564f'; x.lineWidth=3; x.beginPath(); x.moveTo(238,t-22); x.lineTo(262,t-22); x.moveTo(230,t-22); x.lineTo(238,t-22); x.moveTo(262,t-22); x.lineTo(270,t-22); x.stroke();
    x.fillStyle=closed?'#6ee1d1':'#3b5863'; x.beginPath(); x.arc(l,t+45,17,0,Math.PI*2); x.fill(); A.text(x,'A',l,t+45,14,'#062026');
    x.fillStyle='#6ee1d1'; x.beginPath(); x.arc(rr-2,t+45,17,0,Math.PI*2); x.fill(); A.text(x,'V',rr-2,t+45,14,'#062026');
    x.fillStyle='#e8f4f6'; x.beginPath(); x.arc(l,t+100,15,0,Math.PI*2); x.fill(); x.strokeStyle='#86a4ae'; x.lineWidth=2; x.stroke(); A.text(x,'E',l,t+100,13,'#17303a');
    x.strokeStyle='#8fb0bb'; x.lineWidth=2; x.beginPath(); x.moveTo(l-10,t+100); x.lineTo(l+10,t+100); x.moveTo(l-6,t+95); x.lineTo(l-6,t+105); x.moveTo(l+6,t+95); x.lineTo(l+6,t+105); x.stroke();
    x.strokeStyle='#e7b24c'; x.lineWidth=2.5; x.beginPath(); x.moveTo(58,t); x.lineTo(64,t+4); x.lineTo(64,t-4); x.lineTo(70,t+4); x.lineTo(70,t-4); x.lineTo(76,t+4); x.lineTo(76,t-4); x.lineTo(82,t+4); x.lineTo(82,t-4); x.lineTo(88,t+4); x.lineTo(88,t-4); x.lineTo(94,t+4); x.lineTo(100,t-4); x.lineTo(108,t); x.stroke();
    x.fillStyle='#203a45'; A.rr(x,254,t+52,86,42,6); x.fill(); x.strokeStyle='rgba(110,225,209,0.4)'; x.lineWidth=2; x.stroke();
    A.text(x,'U = '+u.toFixed(1)+' V',297,t+66,12,'#79e6d8'); A.text(x,'R = '+r+' Ω',297,t+82,12,'#e9c77a');
    A.text(x,'I = '+(closed?(u/r).toFixed(2):'0.00')+' A · 开关'+(closed?'闭合':'断开'),W/2,H-12,11,'rgba(196,230,236,0.85)');
  }
  function optics(cv,mode,st){
    var W=360,H=210,x=prep(cv,W,H);
    x.fillStyle='#06161d'; x.fillRect(0,0,W,H);
    if(mode==='double'){
      var lam=st.lambda, col=wavelength(lam), d=st.d*1e-3, L=st.L, sp=lam*1e-9*L/d*1000;
      for(var px=0;px<W;px++){ var xx=(px-W/2)/W*18; var I=Math.pow(Math.cos(Math.PI*xx/ (sp*8)),2); x.fillStyle=A.css(col,0.10+0.85*I); x.fillRect(px,26,1,H-62); }
      A.text(x,'双缝干涉 · λ='+lam.toFixed(1)+' nm · d='+st.d.toFixed(3)+' mm · L='+st.L.toFixed(2)+' m',W/2,14,11,'rgba(214,238,242,0.86)');
      A.text(x,'条纹间距 Δy = λL/d = '+sp.toFixed(3)+' mm',W/2,H-12,12,'#ffd98a');
    } else if(mode==='michelson'){
      var lam2=st.lambda, c2=wavelength(lam2), N=2*st.dd*1000/lam2, cx=W/2, cy=H/2+2, R=86;
      x.save(); x.beginPath(); x.arc(cx,cy,R,0,Math.PI*2); x.clip();
      x.fillStyle='#0a1f27'; x.fillRect(cx-R,cy-R,R*2,R*2);
      for(var m=18;m>=1;m--){ var rad=Math.sqrt(m/18)*(R-8)*(0.55+0.45*Math.min(1,st.dd/15)); var a=0.16+0.5*Math.abs(Math.cos(m*0.9)); x.strokeStyle=A.css(c2,a); x.lineWidth=3.4; x.beginPath(); x.arc(cx,cy,rad,0,Math.PI*2); x.stroke(); }
      x.restore(); x.strokeStyle='#aac6ce'; x.lineWidth=4; x.beginPath(); x.arc(cx,cy,R,0,Math.PI*2); x.stroke();
      A.text(x,'迈克尔逊干涉 · He-Ne λ='+lam2.toFixed(1)+' nm',W/2,14,11,'rgba(214,238,242,0.86)');
      A.text(x,'Δd = '+st.dd.toFixed(1)+' μm · N = 2Δd/λ ≈ '+N.toFixed(0)+' 条',W/2,H-12,12,'#ffb3a8');
    } else {
      var th=st.angle*Math.PI/180, rel=Math.cos(th)*Math.cos(th), cx2=W/2, cy2=H/2;
      x.fillStyle='rgba(110,200,230,'+(0.08+rel*0.25)+')'; x.fillRect(0,0,W,H);
      x.strokeStyle='#cfe4ea'; x.lineWidth=2; x.beginPath(); x.moveTo(34,cy2); x.lineTo(140,cy2); x.stroke(); x.moveTo(220,cy2); x.lineTo(326,cy2); x.stroke();
      [140,220].forEach(function(dx){ x.fillStyle='rgba(90,170,196,0.28)'; x.beginPath(); x.ellipse(dx,cy2,18,62,0,0,Math.PI*2); x.fill(); x.strokeStyle='rgba(208,236,242,0.75)'; x.lineWidth=3; x.stroke(); x.strokeStyle='rgba(255,220,140,0.7)'; x.lineWidth=2; x.beginPath(); x.moveTo(dx,cy2-52); x.lineTo(dx,cy2+52); x.stroke(); });
      x.strokeStyle='#f0c86c'; x.lineWidth=4; x.beginPath(); x.moveTo(220,cy2); x.lineTo(220+Math.sin(th)*52,cy2-Math.cos(th)*52); x.stroke();
      x.fillStyle=A.css([130,220,236],0.15+rel*0.8); x.beginPath(); x.arc(286,cy2,28*(0.45+0.55*rel),0,Math.PI*2); x.fill();
      A.text(x,'马吕斯定律 · θ = '+st.angle.toFixed(0)+'°',W/2,14,11,'rgba(214,238,242,0.86)');
      A.text(x,'I / I₀ = cos²θ = '+rel.toFixed(3),W/2,H-12,12,'#9be9f2');
    }
  }
  function thermal(cv,m1,t1,m2,t2,mixed,T){
    var W=360,H=210,x=prep(cv,W,H);
    x.fillStyle='#07171e'; x.fillRect(0,0,W,H);
    var cx=W/2;
    x.fillStyle='#2a414c'; A.rr(x,cx-62,72,124,108,10); x.fill(); x.strokeStyle='rgba(210,235,240,0.32)'; x.lineWidth=2; x.stroke();
    x.fillStyle='#b47a48'; A.rr(x,cx-48,88,96,88,8); x.fill(); x.fillStyle=mixed?'rgba(224,148,112,0.75)':'rgba(96,168,186,0.65)'; A.rr(x,cx-43,108,86,63,6); x.fill();
    x.strokeStyle='#eef6f8'; x.lineWidth=3; x.beginPath(); x.moveTo(cx+28,80); x.lineTo(cx+28,162); x.stroke(); x.fillStyle='#d95148'; x.beginPath(); x.arc(cx+28,162,5,0,Math.PI*2); x.fill();
    var curT=mixed?T:(t1+t2)/2; var th=28+Math.max(0,Math.min(1,curT/100))*50;
    x.fillStyle='rgba(230,246,250,0.24)'; A.rr(x,cx+21,78,14,88,7); x.fill(); x.fillStyle='#e55d50'; A.rr(x,cx+23,156-th,10,th,5); x.fill();
    x.fillStyle='#6db4c4'; A.rr(x,26,112,64,58,7); x.fill(); x.fillStyle='#d98964'; A.rr(x,270,112,64,58,7); x.fill();
    A.text(x,t1.toFixed(0)+'℃',58,140,12,'#ffe0bc'); A.text(x,t2.toFixed(0)+'℃',302,140,12,'#cfeaf4');
    A.text(x,mixed?('混合后 T = '+T.toFixed(1)+' ℃'):'热水与冷水待混合',W/2,H-14,12,mixed?'#ffd98a':'rgba(200,230,236,0.8)');
    A.text(x,m1.toFixed(0)+' g',58,78,11,'rgba(255,200,160,0.8)'); A.text(x,m2.toFixed(0)+' g',302,78,11,'rgba(180,226,240,0.8)');
  }
  function modern(cv,lam,w,on,Uc,intensity){
    var W=360,H=210,x=prep(cv,W,H);
    x.fillStyle='#06151d'; x.fillRect(0,0,W,H);
    var col=wavelength(lam);
    x.fillStyle='#263f4a'; A.rr(x,20,H-78,58,42,6); x.fill(); x.fillStyle=A.css(col,on?0.9:0.18); x.beginPath(); x.arc(78,H-56,12,0,Math.PI*2); x.fill();
    if(on){ x.strokeStyle=A.css(col,0.75); x.lineWidth=2; for(var b=0;b<4;b++){ x.beginPath(); x.moveTo(84,H-66+b*7); x.lineTo(132,H-66+b*7); x.stroke(); } }
    x.fillStyle='#21404b'; A.rr(x,132,H-84,76,58,7); x.fill(); x.strokeStyle='rgba(200,232,238,0.45)'; x.stroke(); x.fillStyle=A.css(col,on?0.35:0.12); x.beginPath(); x.arc(170,H-55,18,0,Math.PI*2); x.fill(); x.fillStyle='#8fe1e9'; x.beginPath(); x.arc(170,H-55,5,0,Math.PI*2); x.fill();
    var gx0=236, gy0=30, gw=104, gh=112, gx1=gx0+gw, gy1=gy0+gh, zero=gy0+gh*0.65;
    x.fillStyle='rgba(12,34,42,0.9)'; A.rr(x,gx0-6,gy0-8,gw+20,gh+28,6); x.fill(); x.strokeStyle='rgba(120,190,200,0.25)'; x.lineWidth=1; x.beginPath(); x.moveTo(gx0,zero); x.lineTo(gx1,zero); x.moveTo(gx0+gw*0.52,gy0); x.lineTo(gx0+gw*0.52,gy1); x.stroke();
    A.text(x,'U',gx1+8,zero,10,'rgba(196,230,236,0.75)'); A.text(x,'I',gx0+gw*0.52,gy0-2,10,'rgba(196,230,236,0.75)');
    if(on && Uc>0){
      x.strokeStyle='#7be3d6'; x.lineWidth=2.5; x.beginPath();
      var maxI=gh*0.55*intensity/100; for(var i=0;i<=100;i++){ var U=-1.6+3.2*i/100; var cur=U<=-Uc?0:Math.min(1,(U+Uc)/(0.4+Uc)); var px=gx0+gw*(U+1.6)/3.2; var py=zero-cur*maxI; if(i===0) x.moveTo(px,py); else x.lineTo(px,py); }
      x.stroke();
      x.strokeStyle='#f0b75c'; x.setLineDash([4,4]); var sx=gx0+gw*(-Uc+1.6)/3.2; x.beginPath(); x.moveTo(sx,gy0); x.lineTo(sx,gy1); x.stroke(); x.setLineDash([]);
    }
    x.fillStyle='#15303a'; A.rr(x,232,H-48,142,36,6); x.fill(); A.text(x,on?('λ '+lam.toFixed(0)+' nm · Uc '+Uc.toFixed(2)+' V'):'光源关闭',303,H-30,12,on?'#8aeadf':'rgba(190,220,226,0.6)');
  }
  window.FullLabFPViews={micro:micro,plate:plate,track:track,circuit:circuit,optics:optics,thermal:thermal,modern:modern,wavelength:wavelength};
})();