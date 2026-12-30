// phy-scene.js — 物理·斜面受力图（lab-scene/v1）
// draw(mode, params, result, scene)：只画图，不学规则、不算数
(function(root,factory){
  if(typeof module==='object'&&module.exports){ module.exports=factory(); }
  else { root.LabScenePhy=factory(); }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

var g=9.8, P=null;
function pal(){ return P||{ink:'#1f2430',muted:'#7b8494',line:'#c9d1dc',grid:'#eef1f5',accent:'#2563eb',ok:'#16a34a',warn:'#d97706',danger:'#dc2626',fill:'#dbeafe'}; }

function draw(mode,params,result,scene){
  if(!scene) return null;
  P=scene.palette||P;
  var p=params||{}, col=pal();
  var th=Number(p.theta)||30, mu=Number(p.mu)||0, m=(Number(p.m)||200)/1000;
  var rad=th*Math.PI/180, sin=Math.sin(rad), cos=Math.cos(rad);

  var A=[0.16,0.06], L=0.64, B=[A[0]+L*cos,0.06], T=[A[0]+L*cos,0.06+L*sin];
  var a=g*(sin-mu*cos);           // 与 adapter 同式（仅用于图示比例）
  var mg=m*g, N=m*g*cos, f=mu*N, ma=Math.max(a,0)*m;
  var unit=0.20/Math.max(mg,1e-6);  // mg 固定 0.20 长

  scene.fit(); scene.clear('#ffffff');
  scene.world({x:[0,1],y:[0,0.52]});
  scene.grid({x:0.1,y:0.1});

  // 地面 + 斜面
  scene.line(0,0.06,1,0.06,{color:col.muted,width:1.6});
  scene.poly([A,B,T],{fill:'#f6f8fb',color:col.ink,width:2});
  // 粗糙面纹路（μ>0 才画）
  if(mu>0){
    var n=10;
    for(var i=1;i<n;i++){
      var t=i/n, x=A[0]+t*(T[0]-A[0]), y=A[1]+t*(T[1]-A[1]);
      scene.line(x,y,x-0.018*sin,y+0.018*cos,{color:col.muted,width:1.2});
    }
  }
  // 倾角弧 + 标注
  scene.arc(A[0],A[1],0.115,0,rad,{color:col.accent,width:1.6});
  scene.text(A[0]+0.135,A[1]+0.022,th+'°',{color:col.accent,size:12,bold:true,align:'left'});

  // 物块（沿斜面中点）
  var t0=0.52, cx=A[0]+t0*(T[0]-A[0]), cy=A[1]+t0*(T[1]-A[1]);
  var half=0.028;
  scene.poly([[cx-half*cos-half*sin,cy-half*sin+half*cos],[cx+half*cos-half*sin,cy+half*sin+half*cos],
              [cx+half*cos+half*sin,cy+half*sin-half*cos],[cx-half*cos+half*sin,cy-half*sin-half*cos]],
             {fill:'#c7d7f0',color:col.ink,width:1.6});

  // 受力箭头：u=沿斜面向上单位向量，n=垂直斜面外法线
  var ux=cos, uy=sin, nx=-sin, ny=cos;
  // mg：竖直向下
  scene.arrow(cx,cy,cx,cy-mg*unit,{color:col.danger,head:7});
  scene.text(cx+0.03,cy-mg*unit-0.015,'mg',{color:col.danger,size:11,bold:true,align:'left',halo:true});
  // N：垂直斜面外法线
  var Nl=N*unit*0.8;
  scene.arrow(cx+nx*half,cy+ny*half,cx+nx*(half+Nl),cy+ny*(half+Nl),{color:col.ok,head:7});
  scene.text(cx+nx*(half+Nl)+nx*0.02,cy+ny*(half+Nl)+ny*0.03,'N',{color:col.ok,size:11,bold:true,align:'right',halo:true});
  // 物块下沿（沿斜面向上为 u，故下沿在 -u 一侧）
  var fx0=cx+ux*half*1.1, fy0=cy+uy*half*1.1;   // 从上沿起画，箭杆不穿物块
  if(f>0){
    var fl=Math.min(Math.max(f*unit*1.2,0.07),0.17);
    // f：摩擦，与下滑方向相反 → 沿斜面向上
    scene.arrow(fx0,fy0,fx0+ux*fl,fy0+uy*fl,{color:col.warn,head:7});
    scene.text(fx0+ux*(fl+0.05),fy0+uy*(fl+0.05)+0.012,'f',{color:col.warn,size:12,bold:true,align:'left',halo:true});
  }
  if(ma>0){
    var al=Math.min(Math.max(ma*unit*1.2,0.07),0.17);
    // a：沿斜面向下，沿法线外移一点，避免与 f 重叠
    var ax0=cx-ux*half*1.1+nx*0.055, ay0=cy-uy*half*1.1+ny*0.055;
    scene.arrow(ax0,ay0,ax0-ux*al,ay0-uy*al,{color:col.accent,head:7});
    scene.text(ax0-ux*(al+0.045)+nx*0.012,ay0-uy*(al+0.045)+ny*0.012,'a',{color:col.accent,size:12,bold:true,align:'right',halo:true});
  }

  // 状态条
  var st=(result&&result.status)||(a>0.01?'下滑加速':'保持静止（摩擦足够）');
  scene.text(0.02,0.485,st,{color:a>0.01?col.accent:col.warn,size:12,bold:true,align:'left'});
  scene.text(0.98,0.485,'θ='+th+'°  μ='+mu.toFixed(2)+'  m='+(m*1000)+'g',{color:col.muted,size:11,align:'right'});
  return {a:a,mg:mg,N:N,f:f,ma:ma};
}

return {id:'phy-scene', subject:'phy', draw:draw, drawName:'斜面受力图'};
});
