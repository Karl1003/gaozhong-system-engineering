(function(){
  'use strict';
  if(!document.getElementById('view-phy') || !document.getElementById('eqCanvas')) return;
  var T=window.LabTools, $=T.$, S=window.LabSci, V=S.viewport, O=S.okabeIto;
  var cv=$('#eqCanvas'), ctx=cv.getContext('2d');
  var RAD=Math.PI/180, E=window.LabExact;
  var MODES=['triangle','lami','similar','circle','clothesline'];
  var NAMES={triangle:'动态三角形',lami:'拉密定理',similar:'相似三角形',circle:'辅助圆',clothesline:'晾衣绳'};
  var CAPS={
    triangle:'一力（G）恒定、一力（N）方向固定，第三力（F）方向可变：观察 F、N 的大小变化与 F 的极小值，矢量三角形中 F⊥N 时 F 最短。',
    lami:'三力平衡且三力不平行：每力与另外两力夹角的正弦之比为定值；改变方向角，验证三个比值始终相等、矢量首尾相接闭合。',
    similar:'球靠在竖直墙上、用绳悬于墙上一点：力三角形与几何三角形 O-W-C 相似，绳张力与支持力可按长度比直接求出。',
    circle:'两分力互相垂直、合力与重力等大反向：两分力末端落在以 G 为直径的辅助圆上，F₁=G cosθ、F₂=G sinθ。',
    clothesline:'光滑环挂在两端固定的绳上：两边张力相等、环位于中点，T=G·L/(2√(L²−d²))，杆距 d 越接近绳长 L 张力越大。'
  };
  var DEF={
    triangle:{p1:10,p2:35,p3:20},
    lami:{p1:10,p2:210,p3:330},
    similar:{p1:10,p2:1.0,p3:0.25},
    circle:{p1:10,p2:45},
    clothesline:{p1:20,p2:1.2,p3:2.0}
  };
  var PARAMS={
    triangle:[
      {key:'p1',label:'重力 G',unit:'N',min:4,max:24,step:1,fix:0},
      {key:'p2',label:'固定力与竖直夹角 α',unit:'°',min:20,max:65,step:1,fix:0},
      {key:'p3',label:'可变力方向角 θ',unit:'°',min:0,max:105,step:1,fix:0}
    ],
    lami:[
      {key:'p1',label:'已知力 F₁',unit:'N',min:4,max:24,step:1,fix:0},
      {key:'p2',label:'F₂ 方向角（从 +x 逆时针）',unit:'°',min:150,max:250,step:1,fix:0},
      {key:'p3',label:'F₃ 方向角（从 +x 逆时针）',unit:'°',min:290,max:359,step:1,fix:0}
    ],
    similar:[
      {key:'p1',label:'重力 G',unit:'N',min:4,max:24,step:1,fix:0},
      {key:'p2',label:'细绳长 L',unit:'m',min:0.4,max:2.0,step:0.05,fix:2},
      {key:'p3',label:'小球半径 R',unit:'m',min:0.1,max:0.5,step:0.02,fix:2}
    ],
    circle:[
      {key:'p1',label:'重力 G',unit:'N',min:4,max:24,step:1,fix:0},
      {key:'p2',label:'F₁ 与竖直夹角 θ',unit:'°',min:10,max:80,step:1,fix:0}
    ],
    clothesline:[
      {key:'p1',label:'重物重力 G',unit:'N',min:5,max:40,step:1,fix:0},
      {key:'p2',label:'两杆水平距离 d',unit:'m',min:0.6,max:1.8,step:0.05,fix:2},
      {key:'p3',label:'绳总长 L（需 > d）',unit:'m',min:1.0,max:3.0,step:0.05,fix:2}
    ]
  };
  var st={mode:'triangle',p:{p1:10,p2:35,p3:20},auto:null,raf:0,last:0,size:null};
  var hits=[],drag=null;
  function val(v){ return E?E.fracOf(v):String(v); }
  function frac(v){ return E.value(v,200)||E.parseDec(v); }
  function trigAmt(G,deg,name){
    var t=E.trigExact(deg,name),gE=(typeof G==='object'&&G&&G.terms)?G:E.int(G);
    return t?E.mul(gE,t):null;
  }
  function prodTrig(G,deg,name){
    var v=trigAmt(G,deg,name);
    return v?E.format(v):E.format(G)+' '+name+' '+deg+'°';
  }
  function pwrap(s){ return (/[\/\s+−]/.test(s))?'('+s+')':s; }
  function ratioExact(G,numDeg,denDeg){
    var gE=(typeof G==='object'&&G&&G.terms)?G:E.int(G);
    var ne=trigAmt(gE,numDeg,'sin'),dt=E.trigExact(denDeg,'sin');
    if(ne&&dt){ var q=E.div(ne,dt); if(q)return E.format(q); }
    var ns=ne?E.format(ne):E.format(gE)+' sin '+numDeg+'°';
    return pwrap(ns)+' / '+(dt?pwrap(E.format(dt)):'sin '+denDeg+'°');
  }
  function kExact(G,denDeg){
    var dt=E.trigExact(denDeg,'sin'),gE=(typeof G==='object'&&G&&G.terms)?G:E.int(G);
    if(dt){ var q=E.div(gE,dt); if(q)return E.format(q); }
    return E.format(gE)+' / sin '+denDeg+'°';
  }
  function angleOfSin(sx){
    if(!sx)return null;
    var ds=[0,30,37,45,53,60,90];
    for(var i=0;i<ds.length;i++){ var t=E.trigExact(ds[i],'sin'); if(t&&E.isZero(E.sub(t,sx)))return ds[i]; }
    return null;
  }
  function toggleAutoBtn(){
    var b=$('#eqDemo'); if(!b)return;
    b.textContent=st.auto?'⏸ 停止演示':'▶ 自动演示';
    b.setAttribute('aria-pressed',st.auto?'true':'false');
  }
  function solve(){
    var p=st.p, m=st.mode;
    if(m==='triangle'){
      var a=p.p2*RAD, th=p.p3*RAD, den=Math.sin(a+th);
      var ok=den>1e-4;
      var F=ok?p.p1*Math.sin(a)/den:NaN;
      var N=ok?p.p1*Math.sin(th)/den:NaN;
      return {ok:ok,mode:m,G:p.p1,alpha:p.p2,theta:p.p3,F:F,N:N,Fmin:p.p1*Math.sin(a),opt:90-p.p2,
        x:{F:ratioExact(p.p1,p.p2,p.p2+p.p3),N:ratioExact(p.p1,p.p3,p.p2+p.p3),Fmin:prodTrig(p.p1,p.p2,'sin'),opt:String(90-p.p2)}};
    }
    if(m==='lami'){
      var d1=90,d2=p.p2,d3=p.p3;
      var t12=(d2-d1)*RAD,t23=(d3-d2)*RAD,t31=(450-d3)*RAD;
      var s12=Math.sin(t12),s23=Math.sin(t23),s31=Math.sin(t31);
      var okL=s23>1e-4&&s12>1e-4&&s31>1e-4;
      var k=okL?p.p1/s23:NaN;
      var F2=okL?k*s31:NaN,F3=okL?k*s12:NaN;
      var vx=p.p1*Math.cos(d1*RAD)+F2*Math.cos(d2*RAD)+F3*Math.cos(d3*RAD);
      var vy=p.p1*Math.sin(d1*RAD)+F2*Math.sin(d2*RAD)+F3*Math.sin(d3*RAD);
      return {ok:okL,mode:m,d1:d1,d2:d2,d3:d3,F1:p.p1,F2:F2,F3:F3,k:k,t12:d2-d1,t23:d3-d2,t31:450-d3,res:Math.sqrt(vx*vx+vy*vy),
        x:{F2:ratioExact(p.p1,450-p.p3,p.p3-p.p2),F3:ratioExact(p.p1,p.p2-d1,p.p3-p.p2),k:kExact(p.p1,p.p3-p.p2),res:'0'}};
    }
    if(m==='similar'){
      var R=p.p3,L=p.p2,oc=L+R;
      var h=Math.sqrt(Math.max(1e-6,oc*oc-R*R));
      var T=p.p1*oc/h,N=p.p1*R/h;
      var Lex=frac(L),Rex=frac(R),Gex=E.int(p.p1),ocEx=E.add(Lex,Rex),hEx=E.sqrt(E.sub(E.mul(ocEx,ocEx),E.mul(Rex,Rex)));
      var Tex=hEx?E.div(E.mul(Gex,ocEx),hEx):null,Nex=hEx?E.div(E.mul(Gex,Rex),hEx):null,ratioEx=hEx?E.div(ocEx,hEx):null,nRatioEx=hEx?E.div(Rex,hEx):null;
      return {ok:true,mode:m,G:p.p1,L:L,R:R,h:h,oc:oc,T:T,N:N,ratio:oc/h,
        x:{L:E.format(Lex),R:E.format(Rex),oc:E.format(ocEx),h:hEx?E.format(hEx):'—',T:Tex?E.format(Tex):'—',N:Nex?E.format(Nex):'—',ratio:ratioEx?E.format(ratioEx):'—',nRatio:nRatioEx?E.format(nRatioEx):'—'}};
    }
    if(m==='circle'){
      var th2=p.p2*RAD;
      var F1=p.p1*Math.cos(th2),F2=p.p1*Math.sin(th2);
      return {ok:true,mode:m,G:p.p1,theta:p.p2,F1:F1,F2:F2,sum:Math.sqrt(F1*F1+F2*F2),rad:p.p1/2,
        x:{F1:prodTrig(p.p1,p.p2,'cos'),F2:prodTrig(p.p1,p.p2,'sin'),sum:E.format(E.int(p.p1)),rad:E.format(E.rat(p.p1,2))}};
    }
    var d=p.p2, Lc=p.p3;
    var okC=Lc>d+1e-3;
    var hyp=okC?Math.sqrt(Lc*Lc-d*d):NaN;
    var hc=okC?hyp/2:NaN;
    var Tc=okC?p.p1*Lc/(2*hyp):NaN;
    var ang=okC?Math.asin(hyp/Lc)/RAD:NaN;
    var dex=frac(d),Lex=frac(Lc),Gex=E.int(p.p1),h2=E.sub(E.mul(Lex,Lex),E.mul(dex,dex)),hypEx=okC?E.sqrt(h2):null;
    var Tex=hypEx?E.div(E.mul(Gex,Lex),E.mul(E.int(2),hypEx)):null,hEx=hypEx?E.mul(hypEx,E.rat(1,2)):null,sinEx=hypEx?E.div(hypEx,Lex):null,angEx=angleOfSin(sinEx);
    return {ok:okC,mode:m,G:p.p1,d:d,L:Lc,T:Tc,h:hc,angle:ang,minL:d+0.05,
      x:{d:E.format(dex),L:E.format(Lex),T:Tex?E.format(Tex):'—',h:hEx?E.format(hEx):'—',sinTheta:sinEx?E.format(sinEx):'—',angle:angEx!=null?String(angEx):null,check:E.format(Gex)}};
  }
  function arrow(x1,y1,x2,y2,color,label,off){
    var dx=x2-x1,dy=y2-y1,len=Math.sqrt(dx*dx+dy*dy);
    if(len<1)return;
    ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=2.4; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    var a=Math.atan2(dy,dx), hd=9;
    ctx.beginPath(); ctx.moveTo(x2,y2); ctx.lineTo(x2-hd*Math.cos(a-0.42),y2-hd*Math.sin(a-0.42)); ctx.lineTo(x2-hd*Math.cos(a+0.42),y2-hd*Math.sin(a+0.42)); ctx.closePath(); ctx.fill();
    if(label){
      ctx.font='11px "Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      var ox=off&&off[0]||0, oy=off&&off[1]||0;
      ctx.fillText(label,(x1+x2)/2+ox,(y1+y2)/2+oy);
    }
  }
  function dash(x1,y1,x2,y2,color,pat){
    ctx.save(); ctx.strokeStyle=color; ctx.lineWidth=1.2; ctx.setLineDash(pat||[5,5]);
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); ctx.restore();
  }
  function dot(x,y,r,color){
    ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,r||4,0,Math.PI*2); ctx.fill();
  }
  function graph(x0,y0,gw,gh,xmin,xmax,curX,series,ylab){
    ctx.strokeStyle=V.axis||V.line; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x0,y0+gh); ctx.lineTo(x0+gw,y0+gh); ctx.stroke();
    var maxY=0;
    series.forEach(function(se){ for(var i=0;i<=60;i++){ var v=se.fn(xmin+(xmax-xmin)*i/60); if(isFinite(v)&&v>maxY)maxY=v; } });
    maxY=maxY>1e-6?maxY*1.12:1;
    ctx.fillStyle=V.muted; ctx.font='10px Consolas,monospace'; ctx.textAlign='left';
    ctx.fillText(ylab||'F / N',x0,y0-22);
    if(isFinite(curX)&&curX>=xmin&&curX<=xmax){
      var cx=x0+(curX-xmin)/(xmax-xmin)*gw;
      ctx.strokeStyle=V.grid; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(cx,y0); ctx.lineTo(cx,y0+gh); ctx.stroke();
      series.forEach(function(se){
        var v=se.fn(curX); if(!isFinite(v))return;
        var cy=y0+gh-Math.max(0,Math.min(1,v/maxY))*gh;
        dot(cx,cy,4,se.color);
      });
    }
    series.forEach(function(se){
      ctx.strokeStyle=se.color; ctx.lineWidth=2; ctx.beginPath();
      var on=false;
      for(var i=0;i<=80;i++){
        var xv=xmin+(xmax-xmin)*i/80, v=se.fn(xv);
        if(!isFinite(v)){on=false;continue}
        var px=x0+(i/80)*gw, py=y0+gh-Math.max(0,Math.min(1,v/maxY))*gh;
        if(!on){ctx.moveTo(px,py);on=true}else ctx.lineTo(px,py);
      }
      ctx.stroke();
    });
    ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
    ctx.fillText(String(series[0].xminLabel||xmin),x0,y0+gh+14);
    ctx.textAlign='right'; ctx.fillText(String(series[0].xmaxLabel||xmax),x0+gw,y0+gh+14);
    ctx.textAlign='right'; ctx.fillText(maxY.toFixed(0),x0-4,y0+8);
    series.forEach(function(se,idx){
      ctx.fillStyle=se.color; ctx.textAlign='left'; ctx.font='10px "Microsoft YaHei",sans-serif';
      ctx.fillText((se.name||'')+(series.length>1?(idx===0?'（上）':'（下）'):''),x0+6+idx*78,y0-8);
    });
  }
  function grid(w,h){
    ctx.fillStyle=V.bg; ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=V.grid; ctx.lineWidth=1;
    for(var gx=40;gx<w;gx+=40){ ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,h); ctx.stroke(); }
    for(var gy=40;gy<h;gy+=40){ ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(w,gy); ctx.stroke(); }
  }
  function drawTriangle(w,h,s){
    var ox=w*0.22, oy=h*0.56;
    var maxMag=Math.max(s.G,isFinite(s.F)?s.F:0,isFinite(s.N)?s.N:0);
    var sc=Math.min(120/s.G,(h*0.40)/maxMag);
    dash(ox,oy-70,ox,oy+70,V.muted,[4,4]);
    var a=s.alpha*RAD, th=s.theta*RAD;
    var fLen=isFinite(s.F)?s.F*sc:0, nLen=isFinite(s.N)?s.N*sc:0;
    arrow(ox,oy,ox,oy+s.G*sc,O.orange,'G');
    if(nLen>0){arrow(ox,oy,ox-nLen*Math.sin(a),oy-nLen*Math.cos(a),O.green,'N');hits.push({key:'p2',x:ox-nLen*Math.sin(a),y:oy-nLen*Math.cos(a),ox:ox,oy:oy});}
    if(fLen>0){arrow(ox,oy,ox+fLen*Math.sin(th),oy-fLen*Math.cos(th),O.sky,'F');hits.push({key:'p3',x:ox+fLen*Math.sin(th),y:oy-fLen*Math.cos(th),ox:ox,oy:oy});}
    dot(ox,oy,5,V.ink);
    ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='center';
    ctx.fillText('α='+s.alpha.toFixed(0)+'°  θ='+s.theta.toFixed(0)+'°',ox,oy+105);
    if(isFinite(s.F)){
      var near=Math.abs(s.theta-s.opt)<=1.2;
      ctx.fillStyle=near?O.green:V.ink; ctx.font='11px "Microsoft YaHei",sans-serif';
      ctx.fillText(near?'F ⊥ N：F 达到最小值':'θ 继续变：F 先减后增',ox,oy+122);
    }
    var gx=w*0.46,gy=46,gw=w*0.49,gh=h*0.34;
    graph(gx,gy,gw,gh,0,105,s.theta,[{fn:function(t){return s.G*Math.sin(s.alpha*RAD)/Math.sin((s.alpha+t)*RAD)},color:O.sky,name:'F–θ 曲线',xminLabel:'0°',xmaxLabel:'105°'}],'F / N');
    var xo=gx+(s.opt/105)*gw;
    if(s.opt>=0&&s.opt<=105&&isFinite(s.F))dash(xo,gy,xo,gy+gh,O.orange,[3,3]);
    var tx=w*0.50, ty=h*0.55;
    var max2=Math.max(s.G,isFinite(s.F)?s.F:0,isFinite(s.N)?s.N:0);
    var s2=Math.min(w*0.09,(h*0.27)/max2);
    if(isFinite(s.F)&&isFinite(s.N)){
      var A=[tx,ty], B=[tx,ty+s.G*s2], C=[B[0]-s.N*Math.sin(a)*s2,B[1]-s.N*Math.cos(a)*s2];
      arrow(A[0],A[1],B[0],B[1],O.orange,'G',[14,0]);
      arrow(B[0],B[1],C[0],C[1],O.green,'N',[0,-10]);
      arrow(C[0],C[1],A[0],A[1],O.sky,'F',[12,0]);
      ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
      ctx.fillText('矢量三角形：G + N + F = 0',gx,gy+gh+34);
    }
  }
  function drawLami(w,h,s){
    var ox=w*0.23, oy=h*0.50;
    var maxF=Math.max(s.F1,isFinite(s.F2)?s.F2:0,isFinite(s.F3)?s.F3:0);
    var sc=Math.min(w*0.10,h*0.33)/maxF;
    var d=[s.d1,s.d2,s.d3], F=[s.F1,s.F2,s.F3], cols=[O.orange,O.sky,O.green], names=['F₁','F₂','F₃'];
    dash(ox-95,oy,ox+95,oy,V.grid,[4,4]); dash(ox,oy-90,ox,oy+90,V.grid,[4,4]);
    for(var i=0;i<3;i++){
      if(!isFinite(F[i]))continue;
      var a=d[i]*RAD;
      arrow(ox,oy,ox+Math.cos(a)*F[i]*sc,oy-Math.sin(a)*F[i]*sc,cols[i],names[i]);
      if(i>0)hits.push({key:'p'+(i+1),x:ox+Math.cos(a)*F[i]*sc,y:oy-Math.sin(a)*F[i]*sc,ox:ox,oy:oy});
    }
    dot(ox,oy,5,V.ink);
    ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='center';
    ctx.fillText('方向角：F₁=90°  F₂='+s.d2.toFixed(0)+'°  F₃='+s.d3.toFixed(0)+'°',ox,h-18);
    var tx=w*0.50, ty=h*0.26;
    var sc2=Math.min(w*0.085,h*0.27)/maxF;
    if(isFinite(s.F2)&&isFinite(s.F3)){
      var p0=[tx,ty];
      var p1=[p0[0]+Math.cos(s.d1*RAD)*s.F1*sc2,p0[1]-Math.sin(s.d1*RAD)*s.F1*sc2];
      var p2=[p1[0]+Math.cos(s.d2*RAD)*s.F2*sc2,p1[1]-Math.sin(s.d2*RAD)*s.F2*sc2];
      var p3=[p2[0]+Math.cos(s.d3*RAD)*s.F3*sc2,p2[1]-Math.sin(s.d3*RAD)*s.F3*sc2];
      arrow(p0[0],p0[1],p1[0],p1[1],O.orange,'F₁',[10,0]);
      arrow(p1[0],p1[1],p2[0],p2[1],O.sky,'F₂',[10,0]);
      arrow(p2[0],p2[1],p3[0],p3[1],O.green,'F₃',[10,0]);
      ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
      ctx.fillText('首尾相接闭合三角形（F₁+F₂+F₃=0）',w*0.46,h-18);
      ctx.fillStyle=O.green; ctx.font='11px "Microsoft YaHei",sans-serif';
      ctx.fillText('F₁/sinθ₂₃ = F₂/sinθ₃₁ = F₃/sinθ₁₂ = '+s.x.k+' N',w*0.46,h*0.56);
      ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif';
      ctx.fillText('θ₂₃='+s.t23.toFixed(0)+'°（F₂、F₃ 夹角）  θ₃₁='+s.t31.toFixed(0)+'°  θ₁₂='+s.t12.toFixed(0)+'°',w*0.46,h*0.56+20);
      ctx.fillText('矢量校验 |F₁+F₂+F₃| = '+s.x.res+' N（首尾相接闭合）',w*0.46,h*0.56+38);
    }
  }
  function drawSimilar(w,h,s){
    var sc=Math.min(130,(h-130)/Math.max(s.h,0.3));
    var x0=w*0.11, y0=46;
    var cx=x0+s.R*sc, cy=y0+s.h*sc;
    ctx.strokeStyle=V.muted; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(x0,y0-24); ctx.lineTo(x0,h-24); ctx.stroke();
    for(var yy=40;yy<h-26;yy+=14){
      ctx.strokeStyle=V.grid; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(x0-10,yy+8); ctx.lineTo(x0,yy); ctx.stroke();
    }
    arrow(x0,y0,cx,cy,O.sky,'O–C',[18,0]);
    dash(cx,cy,x0,cy,O.green,[4,4]);
    dash(x0,y0,x0,cy,V.muted,[4,4]);
    ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
    ctx.fillText('O',x0-18,y0+3); ctx.fillText('W',x0+4,cy+14);
    ctx.textAlign='center'; ctx.fillText('h',x0+12,(y0+cy)/2);
    ctx.fillText('R',(x0+cx)/2,cy-8);
    ctx.fillText('L+R',(x0+cx)/2+28,(y0+cy)/2-8);
    dot(x0,y0,4,V.ink);
    ctx.strokeStyle=O.orange; ctx.lineWidth=1.6; ctx.beginPath(); ctx.arc(cx,cy,s.R*sc,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle=O.orange; ctx.globalAlpha=.14; ctx.beginPath(); ctx.arc(cx,cy,s.R*sc,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1;
    dot(cx,cy,4,V.ink);
    ctx.fillStyle=V.muted; ctx.textAlign='left';
    ctx.fillText('几何三角形 O-W-C',x0,h-20);
    var tx=w*0.56, ty=h*0.33;
    var sf=Math.min(w*0.075,h*0.20)/Math.max(s.T,s.N,s.G);
    var A=[tx,ty], B=[tx,ty+s.G*sf], C=[B[0]+s.N*sf,B[1]];
    arrow(A[0],A[1],B[0],B[1],O.orange,'G',[14,0]);
    arrow(B[0],B[1],C[0],C[1],O.green,'N',[0,12]);
    arrow(C[0],C[1],A[0],A[1],O.sky,'T',[14,-6]);
    ctx.strokeStyle=V.muted; ctx.lineWidth=1; ctx.strokeRect(B[0]-9,B[1]-9,9,9);
    ctx.fillStyle=O.green; ctx.font='11px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
    ctx.fillText('力三角形 ∽ 几何三角形',tx-66,ty-30);
    ctx.fillStyle=V.ink; ctx.font='10px "Microsoft YaHei",sans-serif';
    ctx.fillText('T/G = (L+R)/h = '+s.x.ratio+'；N/G = R/h = '+s.x.nRatio,w*0.46,h-18);
  }
  function drawCircle(w,h,s){
    var ox=w*0.20, oy=h*0.80, gsc=Math.min(h*0.56,w*0.24);
    var ux=ox, uy=oy-gsc, ccx=ox, ccy=oy-gsc/2, rad=gsc/2;
    var th=s.theta*RAD;
    var px=ox+gsc*Math.cos(th)*Math.sin(th), py=oy-gsc*Math.cos(th)*Math.cos(th);
    ctx.strokeStyle=O.sky; ctx.lineWidth=1.4; ctx.globalAlpha=.55; ctx.beginPath(); ctx.arc(ccx,ccy,rad,0,Math.PI*2); ctx.stroke(); ctx.globalAlpha=1;
    arrow(ox,oy,ox,oy+gsc,O.orange,'G');
    dash(ox,oy,ux,uy,V.muted,[4,4]);
    ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='center';
    ctx.fillText('辅助圆：直径 = G',ccx,oy+16);
    dot(ux,uy,3,V.ink);
    arrow(ox,oy,px,py,O.sky,'F₁',[10,0]);
    arrow(px,py,ux,uy,O.green,'F₂',[10,0]);
    dot(px,py,4,O.orange);
    hits.push({key:'p2',x:px,y:py,ox:ox,oy:oy});
    dot(ox,oy,5,V.ink);
    var u1x=(ox-px),u1y=(oy-py),u1=Math.sqrt(u1x*u1x+u1y*u1y)||1;
    var u2x=(ux-px),u2y=(uy-py),u2=Math.sqrt(u2x*u2x+u2y*u2y)||1;
    var qx=px+u1x/u1*10, qy=py+u1y/u1*10;
    ctx.strokeStyle=V.muted; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(qx,qy); ctx.lineTo(qx+u2x/u2*10,qy+u2y/u2*10); ctx.lineTo(px+u2x/u2*10,py+u2y/u2*10); ctx.stroke();
    ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
    ctx.fillText('θ='+s.theta.toFixed(0)+'°',ox+10,uy+22);
    var gx=w*0.46,gy=48,gw=w*0.49,gh=h*0.56;
    graph(gx,gy,gw,gh,10,80,s.theta,[
      {fn:function(t){return s.G*Math.cos(t*RAD)},color:O.sky,name:'F₁=G cosθ',xminLabel:'10°',xmaxLabel:'80°'},
      {fn:function(t){return s.G*Math.sin(t*RAD)},color:O.green,name:'F₂=G sinθ'}
    ],'F / N');
    ctx.fillStyle=V.ink; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
    ctx.fillText('F₁² + F₂² = G²；F₁、F₂ 末端落在辅助圆上',w*0.46,h-18);
  }
  function drawClothes(w,h,s){
    var topY=64, cx=w*0.23;
    if(!s.ok){
      ctx.fillStyle=O.vermilion; ctx.font='14px "Microsoft YaHei",sans-serif'; ctx.textAlign='center';
      ctx.fillText('绳长 L 必须大于两杆距离 d，否则绳无法绷直',w/2,h/2);
      return;
    }
    var sc=Math.min((w*0.30)/Math.max(s.d,0.5),(h-150)/Math.max(s.h,0.25));
    var half=s.d*sc/2, drop=s.h*sc, rx=cx, ry=topY+drop;
    var lx=cx-half, rxx=cx+half;
    ctx.strokeStyle=V.muted; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(lx,topY-14); ctx.lineTo(lx,h-38); ctx.moveTo(rxx,topY-14); ctx.lineTo(rxx,h-38); ctx.stroke();
    ctx.strokeStyle=V.line; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(lx,h-38); ctx.lineTo(rxx,h-38); ctx.stroke();
    ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='center';
    ctx.fillText('d = '+s.x.d+' m',cx,h-24);
    ctx.strokeStyle=V.ink; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.moveTo(lx,topY); ctx.lineTo(rx,ry); ctx.lineTo(rxx,topY); ctx.stroke();
    hits.push({key:'p2',x:rxx,y:topY,sc:sc,cx:cx});
    var ux=lx-rx, uy=topY-ry, ul=Math.sqrt(ux*ux+uy*uy)||1;
    arrow(rx,ry,rx+ux/ul*54,ry+uy/ul*54,O.sky,'T',[12,0]);
    arrow(rx,ry,rx-ux/ul*54,ry+uy/ul*54,O.sky,'T',[-12,0]);
    arrow(rx,ry,rx,ry+54,O.orange,'G',[12,0]);
    dot(rx,ry,6,V.ink);
    dash(rx,topY,rx,ry,V.muted,[4,4]);
    ctx.fillStyle=V.muted; ctx.fillText('h = '+s.x.h+' m',rx+22,topY+drop/2);
    ctx.textAlign='left'; ctx.fillText(s.x.angle!=null?('θ = '+s.x.angle+'°（sinθ = '+s.x.sinTheta+'）'):('sinθ = '+s.x.sinTheta),rx+8,ry-12);
    var gx=w*0.48,gy=52,gw=w*0.47,gh=h*0.52;
    var maxD=s.L*0.90;
    graph(gx,gy,gw,gh,0.2,maxD,s.d,[{fn:function(d){ if(d>=s.L-0.02)return NaN; return s.G*s.L/(2*Math.sqrt(s.L*s.L-d*d)); },color:O.sky,name:'T–d 曲线',xminLabel:'d',xmaxLabel:s.x.L+' m'}],'T / N');
    ctx.fillStyle=V.ink; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
    ctx.fillText('T = G·L / (2√(L²−d²))；d 越接近 L，T 增大越陡',w*0.48,h-18);
  }
  function draw(){
    if(getComputedStyle($('#phy-equilibrium')).display==='none')return;
    var size=T.fitCanvas(cv), w=size.w, h=size.h;
    if(!w||!h)return;
    st.size={w:w,h:h};
    hits=[];
    ctx.clearRect(0,0,w,h);
    grid(w,h);
    var s=solve();
    ctx.fillStyle=V.ink; ctx.font='700 13px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
    ctx.fillText('共点力动态平衡 · '+NAMES[st.mode],14,24);
    if(s.ok){
      if(st.mode==='triangle')drawTriangle(w,h,s);
      else if(st.mode==='lami')drawLami(w,h,s);
      else if(st.mode==='similar')drawSimilar(w,h,s);
      else if(st.mode==='circle')drawCircle(w,h,s);
      else drawClothes(w,h,s);
    }else if(st.mode==='clothesline'){
        ctx.fillStyle=O.vermilion; ctx.font='13px "Microsoft YaHei",sans-serif'; ctx.textAlign='center';
        ctx.fillText('绳长 L 必须大于两杆距离 d，请调大 L 或调小 d',w/2,h/2);
      }
    for(var hi=0;hi<hits.length;hi++){
      var hh=hits[hi];
      ctx.save(); ctx.beginPath(); ctx.arc(hh.x,hh.y,12,0,Math.PI*2); ctx.strokeStyle=O.orange; ctx.lineWidth=2; ctx.setLineDash([4,3]); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(hh.x,hh.y,5,0,Math.PI*2); ctx.fillStyle=O.orange; ctx.fill(); ctx.restore();
    }
  }
  function eqPos(ev){
    var r=cv.getBoundingClientRect(); if(!r.width)return {x:0,y:0};
    var w=st.size?st.size.w:r.width, h=st.size?st.size.h:r.height;
    return {x:(ev.clientX-r.left)/r.width*w,y:(ev.clientY-r.top)/r.height*h};
  }
  function eqHit(pos){
    if(!st.size)return null;
    var best=null,bd=18;
    for(var i=0;i<hits.length;i++){
      var hh=hits[i],d=Math.sqrt((pos.x-hh.x)*(pos.x-hh.x)+(pos.y-hh.y)*(pos.y-hh.y));
      if(d<bd){bd=d;best=hh}
    }
    return best;
  }
  function applyEqDrag(pos){
    if(!drag)return;
    var h=drag.h, key=h.key;
    if(st.mode==='triangle'){
      if(key==='p3'){var th=Math.atan2(pos.x-h.ox,-(pos.y-h.oy))/RAD;st.p.p3=Math.max(0,Math.min(105,Math.round(th)))}
      else{var al=Math.atan2(-(pos.x-h.ox),-(pos.y-h.oy))/RAD;st.p.p2=Math.max(20,Math.min(65,Math.round(al)))}
    }else if(st.mode==='lami'){
      var ang=Math.atan2(-(pos.y-h.oy),pos.x-h.ox)/RAD; if(ang<0)ang+=360;
      if(key==='p2')st.p.p2=Math.max(150,Math.min(250,Math.round(ang)));
      else st.p.p3=Math.max(290,Math.min(359,Math.round(ang)));
    }else if(st.mode==='circle'){
      var th2=Math.atan2(pos.x-h.ox,h.oy-pos.y)/RAD;st.p.p2=Math.max(10,Math.min(80,Math.round(th2)));
    }else if(st.mode==='clothesline'){
      var dd=drag.startD+2*(pos.x-drag.startX)/h.sc;
      dd=Math.max(0.6,Math.min(Math.min(1.8,st.p.p3-0.06),dd));
      st.p.p2=Math.round(dd*100)/100;
    }
    syncInputsFromState(); renderPanel(); draw();
  }
  cv.addEventListener('pointerdown',function(ev){
    var pos=eqPos(ev),h=eqHit(pos); if(!h)return;
    stopAuto(); drag={h:h,startX:pos.x,startD:st.p.p2};
    try{cv.setPointerCapture(ev.pointerId)}catch(e){}
    cv.style.cursor='grabbing'; applyEqDrag(pos); ev.preventDefault();
  });
  cv.addEventListener('pointermove',function(ev){
    var pos=eqPos(ev);
    if(drag){applyEqDrag(pos);ev.preventDefault();return}
    cv.style.cursor=eqHit(pos)?'grab':'default';
  });
  function endEqDrag(ev){if(!drag)return;drag=null;cv.style.cursor='';if(ev){try{cv.releasePointerCapture(ev.pointerId)}catch(e){}}}
  cv.addEventListener('pointerup',endEqDrag);
  cv.addEventListener('pointercancel',endEqDrag);
  cv.addEventListener('pointerleave',function(){if(!drag)cv.style.cursor=''});
  function setMetric(i,k,v){
    var ke=$('#eqK'+i), ve=$('#eqM'+i);
    if(ke)ke.textContent=k; if(ve)ve.textContent=v;
  }
  function renderPanel(){
    var s=solve(), x=s.x, txt='', form='', warn='', cls='note';
    if(st.mode==='triangle'){
      form='F = G·sinα / sin(α+θ)，N = G·sinθ / sin(α+θ)；当 θ = 90°−α（F⊥N）时 F 最小 = G·sinα。';
      if(s.ok){
        setMetric(1,'可变力 F',x.F+' N');
        setMetric(2,'固定方向力 N',x.N+' N');
        setMetric(3,'F 最小值',x.Fmin+' N');
        setMetric(4,'极小条件 θ',x.opt+'°');
        var near=Math.abs(s.theta-s.opt)<=1.2;
        txt='当前 G='+s.G+' N，α='+s.alpha+'°：θ 从 0° 增大到 105°，F 先减小后增大；θ=90°−α='+x.opt+'° 时 F⊥N，F 最小='+x.Fmin+' N。当前 θ='+s.theta+'°，F='+x.F+' N，N='+x.N+' N。';
        warn=near?'当前 F 与 N 垂直：达到 F 的极小值；继续增大 θ，F 将重新增大。':'自查：拖动 θ 跨过 '+x.opt+'°，观察 F 的读数是否先减后增，N 是否一直增大。';
      }else{warn='α+θ 超出平衡可行范围，三力不能闭合。';cls='note over';}
    }else if(st.mode==='lami'){
      form='拉密定理：三力平衡且不平行时，每力与另外两力夹角的正弦之比相等，即 F₁/sinθ₂₃ = F₂/sinθ₃₁ = F₃/sinθ₁₂；θ₂₃、θ₃₁、θ₁₂ 分别是另外两力的夹角。';
      if(s.ok){
        setMetric(1,'F₂',x.F2+' N');
        setMetric(2,'F₃',x.F3+' N');
        setMetric(3,'公共比值',x.k+' N');
        setMetric(4,'矢量校验和',x.res+' N');
        txt='三个方向角分别为 90°、'+s.d2+'°、'+s.d3+'°；夹角 θ₂₃='+s.t23+'°、θ₃₁='+s.t31+'°、θ₁₂='+s.t12+'°。由拉密定理算得 F₂='+x.F2+' N、F₃='+x.F3+' N，三者与对角正弦之比均为 '+x.k+' N。';
        warn='自查：改变 F₂ 或 F₃ 的方向角，三个 F/sin(对角) 是否仍相等？首尾相接的三个力是否始终闭合？';
      }else{warn='当前角度下有夹角正弦接近 0，拉密定理分母失效；调整方向角。';cls='note over';}
    }else if(st.mode==='similar'){
      form='T/G = (L+R)/h，N/G = R/h，h = √((L+R)²−R²)；力三角形与几何三角形 O-W-C 相似。';
      setMetric(1,'绳张力 T',x.T+' N');
      setMetric(2,'墙支持力 N',x.N+' N');
      setMetric(3,'竖直落差 h',x.h+' m');
      setMetric(4,'相似比 (L+R)/h',x.ratio);
      txt='L='+x.L+' m、R='+x.R+' m：O 到球心距离 L+R='+x.oc+' m，竖直落差 h='+x.h+' m。T='+x.T+' N，N='+x.N+' N；T/G='+x.ratio+'，恰好等于 (L+R)/h='+x.ratio+'。';
      warn='自查：改变绳长 L 或半径 R，T/G 是否始终等于 (L+R)/h？N/G 是否始终等于 R/h？';
    }else if(st.mode==='circle'){
      form='两力 F₁⊥F₂ 且与 G 三力平衡：F₁=G·cosθ，F₂=G·sinθ；两力末端落在以 G 为直径的辅助圆上。';
      setMetric(1,'F₁ = G cosθ',x.F1+' N');
      setMetric(2,'F₂ = G sinθ',x.F2+' N');
      setMetric(3,'F₁²+F₂² 开方',x.sum+' N');
      setMetric(4,'辅助圆半径',x.rad+' N');
      txt='G='+s.G+' N、θ='+s.theta+'°：F₁='+x.F1+' N，F₂='+x.F2+' N，√(F₁²+F₂²)='+x.sum+' N=G。把 F₁、F₂ 首尾相接，中间点 P 始终落在以 G 为直径的辅助圆上。';
      warn='自查：拖动 θ，F₁、F₂ 如何此消彼长？F₁²+F₂² 是否恒等于 G²？P 点是否始终在圆上？';
    }else{
      form='T = G·L / (2√(L²−d²))，h = √(L²−d²)/2；d 越大、L 越接近 d，绳张力越大。';
      if(s.ok){
        setMetric(1,'绳张力 T',x.T+' N');
        setMetric(2,'竖直落差 h',x.h+' m');
        setMetric(3,'绳与水平夹角 θ',x.angle!=null?('θ = '+x.angle+'°（sinθ = '+x.sinTheta+'）'):('sinθ = '+x.sinTheta));
        setMetric(4,'2T·sinθ 校验','G = '+x.check+' N');
        txt='G='+s.G+' N、d='+x.d+' m、L='+x.L+' m：环两边绳长各 L/2，'+(x.angle!=null?'绳与水平成 θ='+x.angle+'°（sinθ='+x.sinTheta+'）':'sinθ='+x.sinTheta)+'，T='+x.T+' N，h='+x.h+' m；2T·sinθ=G='+x.check+' N。';
        warn='自查：调大 d（L 不变），T 是否增大？把 L 调近 d，T 是否急剧增大？';
      }else{warn='当前 L ≤ d：绳无法绷直，不能悬挂重物；请把 L 调到大于 d。';cls='note over';}
    }
    var fm=$('#eqFormula'); if(fm)fm.textContent=form;
    var wn=$('#eqWarn'); if(wn){wn.textContent=warn;wn.className=cls;}
    var co=$('#eqConclusion'); if(co)co.textContent=txt||'调整参数后显示当前状态与结论。';
  }
  function syncControls(){
    var ps=PARAMS[st.mode];
    for(var i=0;i<3;i++){
      var wrap=$('#eqCtl'+(i+1)), inp=$('#eqP'+(i+1)), lb=$('#eqL'+(i+1)), vl=$('#eqV'+(i+1));
      if(!wrap)continue;
      if(!ps[i]){wrap.hidden=true;continue;}
      wrap.hidden=false;
      var d=ps[i];
      lb.textContent=d.label;
      inp.min=d.min; inp.max=d.max; inp.step=d.step; inp.value=st.p[d.key];
      vl.textContent=val(Number(st.p[d.key]),d.fix)+' '+d.unit;
    }
  }
  function readInputs(){
    var ps=PARAMS[st.mode];
    for(var i=0;i<ps.length;i++){
      var d=ps[i], inp=$('#eqP'+(i+1));
      if(inp)st.p[d.key]=Number(inp.value);
      var vl=$('#eqV'+(i+1)); if(vl)vl.textContent=val(Number(st.p[d.key]),d.fix)+' '+d.unit;
    }
  }
  function update(){ readInputs(); renderPanel(); draw(); }
  function stopAuto(){
    if(st.raf)cancelAnimationFrame(st.raf);
    st.raf=0; st.auto=null; toggleAutoBtn();
  }
  function syncInputsFromState(){
    var ps=PARAMS[st.mode];
    for(var i=0;i<ps.length;i++){
      var d=ps[i], inp=$('#eqP'+(i+1)), vl=$('#eqV'+(i+1));
      if(inp)inp.value=st.p[d.key];
      if(vl)vl.textContent=val(Number(st.p[d.key]),d.fix)+' '+d.unit;
    }
  }
  function tick(ts){
    if(!st.auto)return;
    if(!st.last)st.last=ts;
    var dt=Math.min(0.05,(ts-st.last)/1000); st.last=ts;
    var a=st.auto; a.t+=dt/a.dur;
    if(a.t>=1){ st.p[a.key]=a.to; st.auto=null; st.raf=0; st.last=0; syncInputsFromState(); update(); toggleAutoBtn(); return; }
    var ease=a.t<0.5?2*a.t*a.t:1-Math.pow(-2*a.t+2,2)/2;
    var raw=a.from+(a.to-a.from)*ease;
    if(a.key==='p2'&&st.mode==='lami')raw=Math.round(raw);
    if(a.key==='p2'&&st.mode==='clothesline')raw=Math.round(raw*20)/20;
    st.p[a.key]=raw;
    syncInputsFromState(); renderPanel(); draw();
    st.raf=requestAnimationFrame(tick);
  }
  function autoSpec(){
    var p=st.p,m=st.mode;
    if(m==='triangle')return {key:'p3',from:0,to:100,dur:2.8};
    if(m==='lami')return {key:'p3',from:290,to:359,dur:2.8};
    if(m==='similar')return {key:'p2',from:0.5,to:1.9,dur:2.8};
    if(m==='circle')return {key:'p2',from:10,to:80,dur:2.8};
    return {key:'p2',from:0.6,to:Math.min(1.8,Math.max(0.65,p.p3-0.08)),dur:2.8};
  }
  function demo(){
    if(st.auto){ stopAuto(); return; }
    var sp=autoSpec(); sp.t=0; st.p[sp.key]=sp.from;
    syncInputsFromState(); renderPanel(); draw();
    st.auto=sp; st.last=0; toggleAutoBtn();
    st.raf=requestAnimationFrame(tick);
  }
  function setMode(mode){
    if(MODES.indexOf(mode)<0)mode='triangle';
    stopAuto();
    st.mode=mode;
    st.p={p1:DEF[mode].p1,p2:DEF[mode].p2,p3:DEF[mode].p3};
    document.querySelectorAll('.eq-mode').forEach(function(b){ var on=b.dataset.eqMode===mode; b.classList.toggle('on',on); b.setAttribute('aria-selected',on?'true':'false'); });
    var pill=$('#eqPill'); if(pill)pill.textContent=NAMES[mode];
    var cap=$('#eqCaption'); if(cap)cap.textContent=CAPS[mode];
    syncControls(); renderPanel(); draw();
  }
  function reset(){ stopAuto(); setMode(st.mode); }
  function syncModeButtons(){
    document.querySelectorAll('.eq-mode').forEach(function(b){ b.addEventListener('click',function(){ setMode(b.dataset.eqMode); }); });
  }
  function onShow(){ syncControls(); renderPanel(); draw(); }
  syncModeButtons();
  ['eqP1','eqP2','eqP3'].forEach(function(id){ var el=$('#'+id); if(el)el.addEventListener('input',update); });
  $('#eqDemo').addEventListener('click',demo);
  $('#eqReset').addEventListener('click',reset);
  $('#eqSave').addEventListener('click',function(){
    var s=solve(),x=s.x,sum='';
    if(st.mode==='triangle')sum='G='+s.G+' N，α='+s.alpha+'°，θ='+s.theta+'°：F='+x.F+' N，N='+x.N+' N，Fmin='+x.Fmin+' N（θ='+x.opt+'°）';
    else if(st.mode==='lami')sum='F₁='+s.F1+' N，F₂='+x.F2+' N，F₃='+x.F3+' N；公共比值 '+x.k+' N；矢量校验和 '+x.res+' N';
    else if(st.mode==='similar')sum='G='+s.G+' N，L='+x.L+' m，R='+x.R+' m：T='+x.T+' N，N='+x.N+' N，h='+x.h+' m';
    else if(st.mode==='circle')sum='G='+s.G+' N，θ='+s.theta+'°：F₁='+x.F1+' N，F₂='+x.F2+' N，√(F₁²+F₂²)='+x.sum+' N';
    else sum=s.ok?('G='+s.G+' N，d='+x.d+' m，L='+x.L+' m：T='+x.T+' N，h='+x.h+' m，'+(x.angle!=null?'θ='+x.angle+'°（sinθ='+x.sinTheta+'）':'sinθ='+x.sinTheta)):'当前 L≤d，绳无法绷直';
    window.LabNotebook.add({lab:'物理',experiment:'共点力动态平衡 · '+NAMES[st.mode],summary:sum});
  });
  window.addEventListener('resize',function(){ draw(); });
  window.PhyEquilibrium={
    version:'1.1.0',
    draw:draw,
    onShow:onShow,
    setMode:setMode,
    modes:function(){ return MODES.slice(); },
    mode:function(){ return st.mode; },
    reset:reset,
    demo:demo,
    result:function(){ return solve(); },
    set:function(key,value){ if(key in st.p){ st.p[key]=Number(value); syncInputsFromState(); renderPanel(); draw(); } },
    auto:function(){ return !!st.auto; }
  };
  setMode('triangle');
})();