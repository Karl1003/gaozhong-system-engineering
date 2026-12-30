// math-scene.js — 数学·二次函数图象（lab-scene/v1）
(function(root,factory){
  if(typeof module==='object'&&module.exports){ module.exports=factory(); }
  else { root.LabSceneMath=factory(); }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

var P=null;
function pal(){ return P||{ink:'#1f2430',muted:'#7b8494',line:'#c9d1dc',grid:'#eef1f5',accent:'#2563eb',ok:'#16a34a',warn:'#d97706',danger:'#dc2626',fill:'#dbeafe'}; }

function draw(mode,params,result,scene){
  if(!scene) return null;
  P=scene.palette||P;
  var p=params||{}, col=pal();
  var a=Number(p.a), h=Number(p.h), k=Number(p.k);
  if(!isFinite(a)) a=1; if(!isFinite(h)) h=0; if(!isFinite(k)) k=0;
  var f=function(x){ return a*(x-h)*(x-h)+k; };
  var d=-4*a*k, roots=[];

  var X0=-4, X1=4, N=240, i, ys=[];
  for(i=0;i<=N;i++){ ys.push(f(X0+(X1-X0)*i/N)); }
  var lo=Math.min.apply(null,ys), hi=Math.max.apply(null,ys);
  lo=Math.min(lo,-0.5); hi=Math.max(hi,0.5);
  var pad=(hi-lo)*0.24||1;
  scene.fit(); scene.clear('#ffffff');
  scene.world({x:[X0,X1],y:[lo-pad,hi+pad]});
  scene.grid({x:1,y:Math.max(1,Math.round((hi-lo)/6))});
  scene.axes({color:col.muted});
  // 坐标刻度：x 每 2 一格、y 按高度自适应，0 只标一次
  var dy=(hi-lo)*0.075, ty=(hi-lo)>8?2:1, i2;
  for(i2=Math.ceil(X0);i2<=X1;i2++){
    if(i2===0) continue;
    if(i2%2!==0&&X1-X0>4) continue;
    scene.text(i2,-dy,String(i2),{color:col.muted,size:10,halo:true});
  }
  for(i2=Math.ceil((lo-pad)/ty)*ty;i2<=hi+pad;i2+=ty){
    if(Math.abs(i2)<1e-9) continue;
    scene.text(-0.08*Math.abs(X1-X0)/8,i2,String(i2),{color:col.muted,size:10,align:'right',halo:true});
  }
  scene.text(-0.08*Math.abs(X1-X0)/8,-dy,'0',{color:col.muted,size:10,align:'right',halo:true});

  // 抛物线
  var pts=[];
  for(i=0;i<=N;i++){ var x=X0+(X1-X0)*i/N; pts.push([x,f(x)]); }
  scene.poly(pts,{close:false,color:col.accent,width:2.4});

  // 对称轴（虚线）
  scene.line(h,lo-pad,h,hi+pad,{color:col.line,width:1.4,dash:[5,4]});

  // 顶点
  scene.circle(h,k,0.07,{fill:col.accent,stroke:col.accent});
  scene.text(h,k+(hi-lo)*0.07+0.1,'顶点 ('+h.toFixed(1)+', '+k.toFixed(1)+')',{color:col.accent,size:11,bold:true,halo:true});

  // 实根
  if(d>0){ roots=[h-Math.sqrt(d)/(2*Math.abs(a)),h+Math.sqrt(d)/(2*Math.abs(a))]; }
  else if(Math.abs(d)<1e-9){ roots=[h]; }
  for(i=0;i<roots.length;i++){
    scene.circle(roots[i],0,0.08,{fill:col.warn,stroke:col.warn});
    scene.text(roots[i],-dy*1.9,'x'+(i+1)+'='+roots[i].toFixed(2),{color:col.warn,size:11,bold:true,baseline:'top',halo:true});
  }

  // f(0) 标记
  scene.circle(0,f(0),0.055,{fill:'#fff',stroke:col.ink});
  var near=(Math.abs(f(0)-k)<(hi-lo)*0.08);
  if(near) scene.text(-0.10,f(0),'f(0)='+f(0).toFixed(2),{color:col.ink,size:11,bold:true,align:'right',halo:true});
  else scene.text(0.16,f(0)+(hi-lo)*0.02,'f(0)='+f(0).toFixed(2),{color:col.ink,size:11,bold:true,align:'left',halo:true});

  // 状态
  var st=(result&&result.status)||(d>0?'两个不等实根':(Math.abs(d)<1e-9?'两个相等实根':'无实根'));
  scene.text(X0+0.05,hi+pad*0.55,st,{color:d>=0?col.accent:col.warn,size:12,bold:true,align:'left'});
  scene.text(X1-0.05,hi+pad*0.55,'Δ='+d.toFixed(2),{color:col.muted,size:11,align:'right'});
  return {d:d,roots:roots,f0:f(0)};
}

return {id:'math-scene', subject:'math', draw:draw, drawName:'二次函数图象'};
});
