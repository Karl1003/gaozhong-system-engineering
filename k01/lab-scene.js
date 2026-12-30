// lab-scene.js — 共用图形层（lab-scene/v1）
// 一块 canvas + 世界坐标图元，四科共用；学科只写 draw(mode, params, result, scene)
(function(root, factory){
  if(typeof module==='object'&&module.exports){ module.exports=factory(); }
  else { root.LabScene=factory(); }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

var VERSION='1.0.0';
var CONTRACT={version:'lab-scene/v1',entry:'draw(mode,params,result,scene)',required:['xRange','yRange']};

var PALETTE={
  ink:'#1f2430', muted:'#7b8494', line:'#c9d1dc', grid:'#eef1f5',
  accent:'#2563eb', ok:'#16a34a', warn:'#d97706', danger:'#dc2626', fill:'#dbeafe'
};

function num(v,d){ v=Number(v); return isFinite(v)?v:d; }

function create(canvas,opts){
  opts=opts||{};
  var scene={
    version:VERSION, canvas:canvas||null, ctx:canvas&&canvas.getContext?canvas.getContext('2d'):null,
    w:0, h:0, dpr:1, box:{x:[0,1],y:[0,1]}, pad:num(opts.pad,14), calls:0
  };

  function fit(){
    if(!scene.ctx) return scene;
    var dpr=(typeof window!=='undefined'&&window.devicePixelRatio)||1;
    var cw=canvas.clientWidth||canvas.width||num(opts.width,480);
    var ch=canvas.clientHeight||canvas.height||num(opts.height,320);
    scene.dpr=dpr; scene.w=cw; scene.h=ch;
    if(canvas.width!==Math.round(cw*dpr)||canvas.height!==Math.round(ch*dpr)){
      canvas.width=Math.round(cw*dpr); canvas.height=Math.round(ch*dpr);
    }
    scene.ctx.setTransform(dpr,0,0,dpr,0,0);
    return scene;
  }

  function world(box){
    if(box&&box.x&&box.y){
      var x0=Math.min(box.x[0],box.x[1]), x1=Math.max(box.x[0],box.x[1]);
      var y0=Math.min(box.y[0],box.y[1]), y1=Math.max(box.y[0],box.y[1]);
      if(x1-x0<1e-9) x1=x0+1;
      if(y1-y0<1e-9) y1=y0+1;
      scene.box={x:[x0,x1],y:[y0,y1]};
    }
    return scene;
  }

  function px(x,y){
    var b=scene.box, p=scene.pad;
    var iw=Math.max(1,scene.w-2*p), ih=Math.max(1,scene.h-2*p);
    return { x:p+(x-b.x[0])/(b.x[1]-b.x[0])*iw, y:scene.h-p-(y-b.y[0])/(b.y[1]-b.y[0])*ih };
  }

  function clear(fill){
    if(!scene.ctx) return scene;
    scene.ctx.clearRect(0,0,scene.w,scene.h);
    if(fill){ scene.ctx.fillStyle=fill; scene.ctx.fillRect(0,0,scene.w,scene.h); }
    return scene;
  }

  function line(x1,y1,x2,y2,o){
    o=o||{}; var c=scene.ctx; if(!c) return scene;
    var a=px(x1,y1), b=px(x2,y2);
    c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(b.x,b.y);
    c.strokeStyle=o.color||PALETTE.ink; c.lineWidth=num(o.width,2);
    if(o.dash) c.setLineDash(o.dash); else c.setLineDash([]);
    c.stroke(); c.setLineDash([]); scene.calls++;
    return scene;
  }

  function poly(points,o){
    o=o||{}; var c=scene.ctx; if(!c||!points||!points.length) return scene;
    c.beginPath();
    for(var i=0;i<points.length;i++){
      var p=px(points[i][0],points[i][1]);
      if(i===0) c.moveTo(p.x,p.y); else c.lineTo(p.x,p.y);
    }
    if(o.close!==false) c.closePath();
    if(o.fill){ c.fillStyle=o.fill; c.fill(); }
    if(o.stroke!==false){ c.strokeStyle=o.color||PALETTE.ink; c.lineWidth=num(o.width,2); if(o.dash) c.setLineDash(o.dash); c.stroke(); c.setLineDash([]); }
    scene.calls++;
    return scene;
  }

  function rect(x,y,w,h,o){
    o=o||{}; var c=scene.ctx; if(!c) return scene;
    var a=px(x,y), b=px(x+w,y+h);
    if(o.fill){ c.fillStyle=o.fill; c.fillRect(a.x,b.y,b.x-a.x,a.y-b.y); }
    if(o.stroke){ c.strokeStyle=o.stroke; c.lineWidth=num(o.width,2); c.strokeRect(a.x,b.y,b.x-a.x,a.y-b.y); }
    scene.calls++;
    return scene;
  }

  function circle(x,y,r,o){
    o=o||{}; var c=scene.ctx; if(!c) return scene;
    var a=px(x,y), rr=Math.abs(px(x+r,y).x-a.x);
    c.beginPath(); c.arc(a.x,a.y,Math.max(0.5,rr),0,Math.PI*2);
    if(o.fill){ c.fillStyle=o.fill; c.fill(); }
    if(o.stroke!==false){ c.strokeStyle=o.stroke||o.color||PALETTE.ink; c.lineWidth=num(o.width,2); c.stroke(); }
    scene.calls++;
    return scene;
  }

  // 箭头：世界坐标，长度由 magnitude 决定（head 为像素）
  function arrow(x1,y1,x2,y2,o){
    o=o||{}; var c=scene.ctx; if(!c) return scene;
    var a=px(x1,y1), b=px(x2,y2);
    var dx=b.x-a.x, dy=b.y-a.y, len=Math.sqrt(dx*dx+dy*dy);
    if(len<0.6) return scene;
    var head=num(o.head,8), color=o.color||PALETTE.ink;
    c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(b.x,b.y);
    c.strokeStyle=color; c.lineWidth=num(o.width,2.2); c.setLineDash(o.dash||[]); c.stroke(); c.setLineDash([]);
    var ux=dx/len, uy=dy/len;
    c.beginPath();
    c.moveTo(b.x,b.y);
    c.lineTo(b.x-ux*head-uy*head*0.45, b.y-uy*head+ux*head*0.45);
    c.lineTo(b.x-ux*head+uy*head*0.45, b.y-uy*head-ux*head*0.45);
    c.closePath(); c.fillStyle=color; c.fill();
    scene.calls++;
    return scene;
  }

  function text(x,y,str,o){
    o=o||{}; var c=scene.ctx; if(!c) return scene;
    var p=px(x,y);
    c.font=(o.bold?'600 ':'')+num(o.size,12)+'px system-ui,-apple-system,"Microsoft YaHei",sans-serif';
    c.textAlign=o.align||'center'; c.textBaseline=o.baseline||'middle';
    if(o.halo){ c.lineWidth=3; c.strokeStyle='#ffffff'; c.strokeText(String(str),p.x,p.y); }
    c.fillStyle=o.color||PALETTE.ink;
    c.fillText(String(str),p.x,p.y); scene.calls++;
    return scene;
  }

  function arc(x,y,r,a0,a1,o){
    o=o||{}; var c=scene.ctx; if(!c) return scene;
    var a=px(x,y), rr=Math.abs(px(x+r,y).x-a.x);
    // 世界 y 向上、屏幕 y 向下：角度取反并交换端点
    c.beginPath(); c.arc(a.x,a.y,Math.max(0.5,rr),-a1,-a0); c.strokeStyle=o.color||PALETTE.ink;
    c.lineWidth=num(o.width,1.6); c.stroke(); scene.calls++;
    return scene;
  }

  function grid(o){
    o=o||{}; var b=scene.box, sx=num(o.x,0.2), sy=num(o.y,0.2), i;
    for(i=b.x[0]; i<=b.x[1]+1e-9; i+=sx) line(i,b.y[0],i,b.y[1],{color:o.color||PALETTE.grid,width:1});
    for(i=b.y[0]; i<=b.y[1]+1e-9; i+=sy) line(b.x[0],i,b.x[1],i,{color:o.color||PALETTE.grid,width:1});
    return scene;
  }

  function axes(o){
    o=o||{}; var b=scene.box;
    line(b.x[0],0,b.x[1],0,{color:o.color||PALETTE.muted,width:1.4});
    line(0,b.y[0],0,b.y[1],{color:o.color||PALETTE.muted,width:1.4});
    return scene;
  }

  // 每帧回调（演示用；基座不强制）
  function each(n,fn){
    if(typeof requestAnimationFrame!=='function'){ fn(0); return scene; }
    var i=0;
    function tick(){ fn(n>0?i/n:1); i++; if(n<0||i<=n) requestAnimationFrame(tick); }
    requestAnimationFrame(tick); return scene;
  }

  scene.fit=fit; scene.world=world; scene.px=px; scene.clear=clear;
  scene.line=line; scene.poly=poly; scene.rect=rect; scene.circle=circle;
  scene.arrow=arrow; scene.text=text; scene.arc=arc; scene.grid=grid; scene.axes=axes;
  scene.each=each; scene.palette=PALETTE;
  return scene;
}

return {version:VERSION, contract:function(){ return CONTRACT; }, create:create, palette:PALETTE};
});
