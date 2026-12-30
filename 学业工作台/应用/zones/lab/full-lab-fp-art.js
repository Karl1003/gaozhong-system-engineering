(function(){
  'use strict';
  var cache={};
  function mix(a,b,t){ return [Math.round(a[0]+(b[0]-a[0])*t),Math.round(a[1]+(b[1]-a[1])*t),Math.round(a[2]+(b[2]-a[2])*t)]; }
  function css(c,a){ return 'rgba('+c[0]+','+c[1]+','+c[2]+','+(a==null?1:a)+')'; }
  function make(w,h){ var c=document.createElement('canvas'); c.width=w; c.height=h; return c; }
  function rr(ctx,x,y,w,h,r){ var v=Math.min(r,w/2,h/2); ctx.beginPath(); ctx.moveTo(x+v,y); ctx.lineTo(x+w-v,y); ctx.quadraticCurveTo(x+w,y,x+w,y+v); ctx.lineTo(x+w,y+h-v); ctx.quadraticCurveTo(x+w,y+h,x+w-v,y+h); ctx.lineTo(x+v,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-v); ctx.lineTo(x,y+v); ctx.quadraticCurveTo(x,y,x+v,y); ctx.closePath(); }
  function fillGrad(ctx,x0,y0,x1,y1,stops){ var g=ctx.createLinearGradient(x0,y0,x1,y1); stops.forEach(function(s){ g.addColorStop(s[0],s[1]); }); return g; }
  function radial(ctx,cx,cy,r0,r1,stops){ var g=ctx.createRadialGradient(cx,cy,r0,cx,cy,r1); stops.forEach(function(s){ g.addColorStop(s[0],s[1]); }); return g; }
  function glass(ctx,x,y,w,h,accent,alpha){ rr(ctx,x,y,w,h,Math.min(7,w/5)); ctx.fillStyle=fillGrad(ctx,x,y,x+w,y+h,[[0,css([220,242,248],alpha||0.30)],[0.5,css([accent[0],accent[1],accent[2]],0.12)],[1,css([10,26,34],0.36)]]); ctx.fill(); ctx.strokeStyle=css([218,240,246],0.45); ctx.lineWidth=1.2; ctx.stroke(); }
  function text(ctx,t,x,y,size,color,align,weight){ ctx.font=(weight||700)+' '+size+'px ui-monospace,SFMono-Regular,Menlo,monospace'; ctx.fillStyle=color; ctx.textAlign=align||'center'; ctx.textBaseline='middle'; ctx.fillText(t,x,y); }
  function drawShadow(ctx,W,H){ ctx.save(); ctx.fillStyle=radial(ctx,W/2,H*0.965,2,W*0.42,[[0,'rgba(0,0,0,0.48)'],[1,'rgba(0,0,0,0)']]); ctx.beginPath(); ctx.ellipse(W/2,H*0.955,W*0.42,H*0.045,0,0,Math.PI*2); ctx.fill(); ctx.restore(); }
  function cabinet(ctx,x,y,w,h,base,accent,drawers){ rr(ctx,x,y,w,h,Math.min(8,w/8)); ctx.fillStyle=fillGrad(ctx,x,y,x,y+h,[[0,css(mix(base,[255,255,255],0.10))],[1,css(mix(base,[0,0,0],0.35))]]); ctx.fill(); ctx.strokeStyle=css(mix(base,[255,255,255],0.25),0.7); ctx.lineWidth=1.4; ctx.stroke(); if(drawers){ for(var i=1;i<drawers;i++){ var yy=y+h*i/drawers; ctx.strokeStyle='rgba(8,16,22,0.55)'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(x+4,yy); ctx.lineTo(x+w-4,yy); ctx.stroke(); ctx.fillStyle=css(mix(base,[255,255,255],0.42),0.7); rr(ctx,x+w*0.38,yy-h*0.22,w*0.24,Math.max(2,h*0.035),2); ctx.fill(); } } ctx.fillStyle=css(accent,0.82); rr(ctx,x+3,y+2,Math.max(3,w*0.10),3,1.5); ctx.fill(); }
  function bottle(ctx,x,y,w,h,color,cap){ rr(ctx,x,y+h*0.16,w,h*0.84,Math.min(3,w/3)); ctx.fillStyle=fillGrad(ctx,x,y,x+w,y+h,[[0,css(mix(color,[255,255,255],0.38))],[1,css(mix(color,[0,0,0],0.3))]]); ctx.fill(); ctx.strokeStyle='rgba(8,20,26,0.55)'; ctx.lineWidth=1; ctx.stroke(); ctx.fillStyle=css([215,228,232],0.8); rr(ctx,x+w*0.20,y+h*0.45,w*0.60,h*0.28,1); ctx.fill(); ctx.fillStyle=cap||'#2a3a42'; rr(ctx,x+w*0.32,y,w*0.36,h*0.22,1.5); ctx.fill(); }
  function textureWall(accent,accent2,type){
    var c=make(64,64), x=c.getContext('2d');
    if(type===1){
      x.fillStyle=fillGrad(x,0,0,0,64,[[0,'#9eb2bd'],[0.55,'#7c929e'],[1,'#5b707c']]); x.fillRect(0,0,64,64);
      x.fillStyle=css(accent,0.72); x.fillRect(0,3,64,3);
      x.strokeStyle='rgba(16,30,38,0.28)'; x.lineWidth=1; x.beginPath(); x.moveTo(31.5,0); x.lineTo(31.5,56); x.moveTo(0,14.5); x.lineTo(64,14.5); x.stroke();
      x.fillStyle='rgba(20,34,42,0.58)'; x.fillRect(0,56,64,8);
      x.fillStyle='rgba(255,255,255,0.14)'; x.fillRect(0,0,64,10);
    } else if(type===2){
      x.fillStyle='#26363f'; x.fillRect(0,0,64,64);
      x.fillStyle=css(accent,0.65); x.fillRect(0,0,64,4);
      for(var r=0;r<3;r++){
        var yy=14+r*16; x.fillStyle='rgba(12,24,30,0.55)'; x.fillRect(0,yy+8,64,4); x.fillStyle='rgba(180,208,218,0.18)'; x.fillRect(0,yy+8,64,1);
        var cols=[[92,172,180],[220,156,80],[188,108,104],[126,150,206],[170,190,144],[214,200,128]];
        for(var i=0;i<5;i++){ var col=cols[(r*3+i)%cols.length]; bottle(x,3+i*12.4,yy,8,12,col); }
      }
    } else if(type===3){
      x.fillStyle=fillGrad(x,0,0,0,64,[[0,'#0a1f2c'],[0.55,'#123a49'],[1,'#1d5360']]); x.fillRect(0,0,64,64);
      x.fillStyle='rgba(255,226,168,0.55)'; for(var i=0;i<14;i++){ x.fillRect((i*17)%62+1,28+(i*11)%24,2,1); }
      x.fillStyle='rgba(124,214,226,0.18)'; x.beginPath(); x.moveTo(0,58); x.lineTo(64,18); x.lineTo(64,34); x.lineTo(0,64); x.fill();
      x.strokeStyle='#243b46'; x.lineWidth=5; x.strokeRect(0,0,64,64); x.lineWidth=2; x.beginPath(); x.moveTo(32,0); x.lineTo(32,64); x.moveTo(0,32); x.lineTo(64,32); x.stroke();
    } else if(type===4){
      x.fillStyle=fillGrad(x,0,0,0,64,[[0,'#91a6b0'],[1,'#5f737e']]); x.fillRect(0,0,64,64);
      x.fillStyle='#d9ad39'; x.fillRect(0,25,64,12);
      x.fillStyle='#1a252c'; for(var j=0;j<9;j++){ x.beginPath(); x.moveTo(j*9-4,37); x.lineTo(j*9+2,25); x.lineTo(j*9+6,25); x.lineTo(j*9,37); x.fill(); }
      x.fillStyle=css([196,70,64],0.95); rr(x,42,7,16,16,3); x.fill(); x.fillStyle='#fff'; x.fillRect(48.5,10,3,10); x.fillRect(45,13.5,10,3);
      x.fillStyle='rgba(20,34,42,0.58)'; x.fillRect(0,56,64,8);
    } else if(type===5){
      x.fillStyle=fillGrad(x,0,0,64,64,[[0,'rgba(42,102,114,0.85)'],[0.5,'rgba(28,72,86,0.85)'],[1,'rgba(14,42,54,0.9)']]); x.fillRect(0,0,64,64);
      x.strokeStyle=css(accent2,0.36); x.lineWidth=1; for(var g=0;g<=64;g+=16){ x.beginPath(); x.moveTo(g,0); x.lineTo(g,64); x.moveTo(0,g); x.lineTo(64,g); x.stroke(); }
      x.strokeStyle='rgba(196,236,242,0.24)'; x.lineWidth=4; x.beginPath(); x.moveTo(-6,50); x.lineTo(46,-6); x.moveTo(14,70); x.lineTo(70,12); x.stroke();
      x.strokeStyle='#1c313b'; x.lineWidth=4; x.strokeRect(0,0,64,64);
    } else if(type===6){
      x.fillStyle='#233640'; x.fillRect(0,0,64,64); x.fillStyle='#3f5964'; x.fillRect(7,7,50,57);
      x.fillStyle='#1d3038'; x.fillRect(14,12,36,20); x.fillStyle='rgba(120,206,214,0.42)'; x.fillRect(16,14,32,16);
      x.fillStyle=css(accent,0.8); x.fillRect(0,0,64,5);
      x.fillStyle='#1a2b33'; rr(x,14,44,36,5,2); x.fill();
      x.fillStyle='#7fe0a2'; x.fillRect(22,2,20,9); text(x,'EXIT',32,6.5,6,'#08221a','center',800);
      x.fillStyle='rgba(0,0,0,0.28)'; x.fillRect(7,60,50,4);
    } else {
      x.fillStyle='#112832'; x.fillRect(0,0,64,64);
      x.fillStyle=css(accent,0.8); x.fillRect(4,4,56,56); x.fillStyle='#0e232c'; x.fillRect(6,6,52,52);
      x.fillStyle=css(accent,0.72); x.fillRect(10,11,42,3);
      for(var b=0;b<8;b++){ var hh=8+((b*7)%17); x.fillStyle=css(b%2?accent2:accent,0.55); x.fillRect(11+b*6,48-hh,4,hh); }
      x.fillStyle='rgba(230,242,246,0.5)'; x.fillRect(10,52,34,2); x.fillRect(10,56,22,2);
    }
    var img=x.getImageData(0,0,64,64);
    return {w:64,h:64,data:img.data};
  }
  function textures(subject){
    var key='tex-'+subject;
    if(cache[key]) return cache[key];
    var sub=window.FullLabData.subjects[subject], col=window.FullLabFPData.colors[subject];
    var out=[];
    for(var i=1;i<=7;i++) out[i]=textureWall(col.accent,col.accent2,i);
    cache[key]=out; return out;
  }
  window.FullLabFPArt={mix:mix,css:css,make:make,rr:rr,fillGrad:fillGrad,radial:radial,glass:glass,text:text,drawShadow:drawShadow,cabinet:cabinet,bottle:bottle,textures:textures};
})();