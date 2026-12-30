(function(){
  'use strict';
  if(!document.getElementById('view-phy') || !document.getElementById('pendCanvas')) return;
  var T=window.LabTools, $=T.$, S=window.LabSci, V=S.viewport, O=S.okabeIto;
  var cv=$('#pendCanvas'), ctx=cv.getContext('2d');
  var SPEED=8;
  var st={L:1,angle:4,mass:50,g:9.8,n:30,simT:0,Tsmall:0,Ttrue:0,total:0,tMeas:0,Tmeas:0,gMeas:0,error:0,smallErr:0,running:false,raf:0,last:0,rows:[],runId:0,lastRun:null};
  function calc(){
    var rad=st.angle*Math.PI/180;
    var factor=1 + rad*rad/16 + 11*Math.pow(rad,4)/3072 + 173*Math.pow(rad,6)/737280;
    st.Tsmall=2*Math.PI*Math.sqrt(st.L/st.g);
    st.Ttrue=st.Tsmall*factor;
    st.total=st.n*st.Ttrue;
    st.tMeas=Math.round(st.total*10)/10;
    st.Tmeas=st.tMeas/st.n;
    st.gMeas=4*Math.PI*Math.PI*st.L/(st.Tmeas*st.Tmeas);
    st.error=(st.gMeas-st.g)/st.g*100;
    st.smallErr=(factor-1)*100;
  }
  function thetaNow(){
    if(!st.running && st.simT===0) return 0;
    return st.angle*Math.sin(2*Math.PI*st.simT/st.Ttrue)*Math.PI/180;
  }
  function draw(){
    if(!$('#phy-pendulum') || getComputedStyle($('#phy-pendulum')).display==='none') return;
    var size=T.fitCanvas(cv), w=size.w, h=size.h;
    if(!w || !h) return;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle=V.bg; ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=V.grid; ctx.lineWidth=1;
    for(var gx=40;gx<w;gx+=40){ ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,h); ctx.stroke(); }
    for(var gy=40;gy<h;gy+=40){ ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(w,gy); ctx.stroke(); }
    var maxPx=Math.min(h-112,268);
    var scale=maxPx/1.5;
    var px=w*0.5, py=50;
    var len=st.L*scale;
    var th=thetaNow();
    var bx=px+len*Math.sin(th), by=py+len*Math.cos(th);
    var th0=st.angle*Math.PI/180;
    ctx.strokeStyle=V.muted; ctx.lineWidth=5; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(px-62,py-12); ctx.lineTo(px+62,py-12); ctx.stroke();
    ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(px-68,py-12); ctx.lineTo(px-62,py-18); ctx.moveTo(px+62,py-18); ctx.lineTo(px+68,py-12); ctx.stroke();
    ctx.strokeStyle=V.soft; ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(px-58,py-12); ctx.lineTo(px-58,h-18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px-82,h-18); ctx.lineTo(px-34,h-18); ctx.stroke();
    ctx.fillStyle=V.metal||V.ink; ctx.beginPath(); ctx.arc(px,py,5,0,Math.PI*2); ctx.fill();
    ctx.save();
    ctx.strokeStyle=V.muted; ctx.lineWidth=1.2; ctx.setLineDash([5,5]);
    ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px,py+maxPx+26); ctx.stroke();
    ctx.strokeStyle=O.sky; ctx.globalAlpha=0.55;
    ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px-maxPx*Math.sin(th0),py+maxPx*Math.cos(th0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px+maxPx*Math.sin(th0),py+maxPx*Math.cos(th0)); ctx.stroke();
    ctx.globalAlpha=1;
    ctx.setLineDash([]);
    ctx.strokeStyle=V.axis||V.muted; ctx.lineWidth=1;
    for(var k=0;k<=15;k++){
      var yy=py+k*scale*0.1;
      var lenTick=k%5===0?11:5;
      ctx.beginPath(); ctx.moveTo(px-28-lenTick,yy); ctx.lineTo(px-28,yy); ctx.stroke();
      if(k%5===0 && k>0){ ctx.fillStyle=V.muted; ctx.font='10px Consolas,monospace'; ctx.textAlign='right'; ctx.fillText((k*0.1).toFixed(1),px-44,yy+3); }
    }
    ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
    ctx.fillText('米尺 / m',px-80,py+maxPx+42);
    ctx.fillStyle=O.sky; ctx.fillText('L = '+st.L.toFixed(2)+' m',px-80,py+maxPx+58);
    if(Math.abs(th)>0.002){
      ctx.strokeStyle=O.orange; ctx.lineWidth=1.6;
      ctx.beginPath();
      ctx.arc(px,py,52,Math.PI/2,Math.PI/2-th,th>0);
      ctx.stroke();
      ctx.fillStyle=O.orange; ctx.font='11px Consolas,monospace'; ctx.textAlign='center';
      ctx.fillText('θ '+Math.abs(th*180/Math.PI).toFixed(1)+'°',px+(th>0?38:-42),py+74);
    }
    ctx.strokeStyle=V.glassLine||V.ink; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(bx,by); ctx.stroke();
    var rad=Math.max(10,Math.min(15,11+st.mass/80));
    var grd=ctx.createRadialGradient(bx-4,by-4,2,bx,by,rad+2);
    grd.addColorStop(0,'#f6d58b'); grd.addColorStop(1,O.orange);
    ctx.fillStyle=grd; ctx.beginPath(); ctx.arc(bx,by,rad,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=V.bg; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(bx,by,rad,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle=V.ink; ctx.font='11px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
    ctx.fillText('摆球 m = '+st.mass.toFixed(0)+' g',bx+rad+8,by+4);
    var bx0=w-178, by0=22, bw=156, bh=76;
    ctx.fillStyle=V.panel; ctx.strokeStyle=V.line; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(bx0+10,by0); ctx.lineTo(bx0+bw-10,by0); ctx.quadraticCurveTo(bx0+bw,by0,bx0+bw,by0+10); ctx.lineTo(bx0+bw,by0+bh-10); ctx.quadraticCurveTo(bx0+bw,by0+bh,bx0+bw-10,by0+bh); ctx.lineTo(bx0+10,by0+bh); ctx.quadraticCurveTo(bx0,by0+bh,bx0,by0+bh-10); ctx.lineTo(bx0,by0+10); ctx.quadraticCurveTo(bx0,by0,bx0+10,by0); ctx.closePath(); ctx.fill(); ctx.stroke();
    var shownT=st.running?Math.min(st.simT,st.total):(st.simT>=st.total-1e-9&&st.simT>0?st.tMeas:0);
    ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
    ctx.fillText('秒表 t总 / s',bx0+12,by0+18);
    ctx.fillStyle=V.ink; ctx.font='700 24px Consolas,monospace';
    ctx.fillText(shownT.toFixed(1),bx0+12,by0+44);
    ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif';
    var doneN=st.Ttrue>0?Math.min(st.n,st.simT/st.Ttrue):0;
    ctx.fillText('全振动 '+doneN.toFixed(1)+' / '+st.n+' 次',bx0+12,by0+62);
    var prog=st.total>0?Math.max(0,Math.min(1,st.simT/st.total)):0;
    ctx.fillStyle=V.line; ctx.fillRect(bx0+12,by0+68,bw-24,4);
    ctx.fillStyle=prog>=1?O.green:O.sky; ctx.fillRect(bx0+12,by0+68,(bw-24)*prog,4);
    ctx.fillStyle=V.ink; ctx.font='11px "Microsoft YaHei",sans-serif'; ctx.textAlign='left';
    ctx.fillText('θmax = '+st.angle.toFixed(0)+'° · n = '+st.n+' 次',16,24);
    ctx.fillStyle=st.angle<=5?O.green:O.vermilion;
    ctx.fillText(st.angle<=5?'小角度条件满足 θ ≤ 5°':'摆角偏大：'+st.angle.toFixed(0)+'° > 5°',16,42);
    if(st.simT>=st.total-1e-9 && st.simT>0 && !st.running){
      ctx.fillStyle=V.ink; ctx.font='12px "Microsoft YaHei",sans-serif';
      ctx.fillText('t总 = '+st.tMeas.toFixed(1)+' s，T = '+st.Tmeas.toFixed(3)+' s，g测 = '+st.gMeas.toFixed(2)+' m·s⁻²',16,60);
    }
    ctx.restore();
  }
  function setState(text){ var el=$('#pendState'); if(el) el.textContent=text; }
  function syncLabels(){
    $('#pendLVal').textContent=st.L.toFixed(2)+' m';
    $('#pendAngleVal').textContent=st.angle.toFixed(0)+'°';
    $('#pendMassVal').textContent=st.mass.toFixed(0)+' g';
    $('#pendGVal').textContent=st.g.toFixed(2)+' m·s⁻²';
    $('#pendNVal').textContent=st.n+' 次';
    var b=$('#pendStart'); if(b) b.textContent='开始计时（'+st.n+' 次全振动）';
  }
  function updateMetrics(){
    calc();
    $('#pendT').textContent=st.Tmeas.toFixed(3)+' s';
    $('#pendGMeas').textContent=st.gMeas.toFixed(2)+' m·s⁻²';
    var ge=$('#pendGErr'); ge.textContent=(st.error>=0?'+':'')+st.error.toFixed(2)+'%';
    ge.className=Math.abs(st.error)<=0.5?'good':'warn';
    var se=$('#pendSmallErr'); se.textContent=st.smallErr.toFixed(2)+'%';
    se.className=st.smallErr<=0.5?'good':'warn';
    var warn=$('#pendWarn');
    if(st.angle<=5){
      warn.className='note'; warn.textContent='小角度条件满足（θ ≤ 5°）：小角近似偏差约 '+st.smallErr.toFixed(2)+'%，T ≈ 2π√(L/g) 适用。';
    }else if(st.angle<=10){
      warn.className='note hot'; warn.textContent='摆角偏大（'+st.angle+'°）：实际周期比小角公式长约 '+st.smallErr.toFixed(2)+'%，测得 g 会偏低；建议把摆角调到 5° 以内。';
    }else{
      warn.className='note over'; warn.textContent='摆角过大（'+st.angle+'°）：小角近似偏差已达 '+st.smallErr.toFixed(2)+'%，产生明显系统误差；应减小摆角到 5° 以内重测。';
    }
  }
  function renderRows(){
    var tb=$('#pendRows'); if(!tb) return;
    if(!st.rows.length){ tb.innerHTML='<tr><td colspan="8" class="note">点击“开始计时”采集一组数据</td></tr>'; }
    else{
      tb.innerHTML=st.rows.map(function(r,i){
        return '<tr'+(i===st.rows.length-1?' class="cur"':'')+'><td>'+(i+1)+'</td><td>'+r.L.toFixed(2)+'</td><td>'+r.angle.toFixed(0)+'</td><td>'+r.n+'</td><td>'+r.tMeas.toFixed(1)+'</td><td>'+r.T.toFixed(3)+'</td><td>'+r.gMeas.toFixed(2)+'</td><td>'+(r.err>=0?'+':'')+r.err.toFixed(2)+'%</td></tr>';
      }).join('');
    }
    $('#pendCount').textContent=st.rows.length+' 组';
  }
  function fitSeries(){
    var rows=st.rows||[];
    var ls=rows.map(function(r){ return r.L; });
    var unique=ls.filter(function(v,i,a){ return a.findIndex(function(x){ return Math.abs(x-v)<0.006; })===i; });
    if(unique.length<2) return null;
    var n=rows.length, sx=0, sy=0;
    rows.forEach(function(r){ sx+=r.L; sy+=r.T*r.T; });
    var mx=sx/n, my=sy/n, num=0, den=0;
    rows.forEach(function(r){ var y=r.T*r.T; num+=(r.L-mx)*(y-my); den+=(r.L-mx)*(r.L-mx); });
    if(den<1e-9) return null;
    var k=num/den, b=my-k*mx;
    var ssr=0, sst=0;
    rows.forEach(function(r){ var y=r.T*r.T, pred=k*r.L+b; ssr+=(y-pred)*(y-pred); sst+=(y-my)*(y-my); });
    var r2=sst>1e-12?1-ssr/sst:1;
    var gFit=4*Math.PI*Math.PI/k;
    return {k:k,b:b,g:gFit,r2:r2,count:rows.length,unique:unique.length,err:(gFit-st.g)/st.g*100};
  }
  function renderFit(){
    var el=$('#pendFit'); if(!el) return;
    var f=fitSeries();
    if(!f){
      el.textContent='T²–L 图像拟合：已测 '+st.rows.length+' 组，至少需要 2 个不同摆长（当前 '+ (st.rows.length?st.rows.length:0) +' 组）；改变摆长 L 后重复计时即可自动拟合。';
      return;
    }
    el.innerHTML='T²–L 线性拟合：斜率 k = '+f.k.toFixed(3)+' s²·m⁻¹，截距 '+f.b.toFixed(4)+' s²，R² = '+f.r2.toFixed(4)+'；g拟合 = 4π²/k = <b>'+f.g.toFixed(2)+' m·s⁻²</b>（相对设定值 '+(f.err>=0?'+':'')+f.err.toFixed(2)+'%）。理论 g = 4π² × 斜率⁻¹。';
  }
  function renderConclusion(){
    var el=$('#pendConclusion'); if(!el) return;
    if(!st.lastRun){
      el.textContent='开始计时后显示：单次 g测 = 4π²L/T²；若各组摆角都偏大，测得的 g 会系统偏小。';
    }else{
      var r=st.lastRun;
      var text='最近一组：L = '+r.L.toFixed(2)+' m，θ = '+r.angle.toFixed(0)+'°，n = '+r.n+' 次，t总 = '+r.tMeas.toFixed(1)+' s，T = '+r.T.toFixed(3)+' s，g测 = '+r.gMeas.toFixed(2)+' m·s⁻²，相对设定值误差 '+(r.err>=0?'+':'')+r.err.toFixed(2)+'%。';
      if(r.smallErr>0.5) text+=' 本组摆角偏大，非线性使周期偏长、g测偏小，属于系统误差；把摆角调到 5° 以内重测可显著减小偏差。';
      else text+=' 本组摆角在 5° 以内，小角近似可靠；多次改变摆长作 T²–L 图可进一步减小偶然误差。';
      el.textContent=text;
    }
    var kv=$('#pendKv'); if(kv){
      kv.innerHTML='<div class="kv-row"><span>当前摆长 L</span><b>'+st.L.toFixed(2)+' m</b></div><div class="kv-row"><span>小角周期 T₀ = 2π√(L/g)</span><b>'+st.Tsmall.toFixed(3)+' s</b></div><div class="kv-row"><span>非线性周期 T</span><b>'+st.Ttrue.toFixed(3)+' s</b></div><div class="kv-row"><span>质量影响</span><b>周期与质量无关</b></div>';
    }
  }
  function stopRun(){
    if(st.raf) cancelAnimationFrame(st.raf);
    st.raf=0; st.running=false;
  }
  function finishRun(){
    calc();
    st.runId++;
    var row={id:st.runId,L:st.L,angle:st.angle,mass:st.mass,g:st.g,n:st.n,tMeas:st.tMeas,T:st.Tmeas,gMeas:st.gMeas,err:st.error,smallErr:st.smallErr};
    st.rows.push(row); st.lastRun=row;
    renderRows(); renderFit(); renderConclusion(); updateMetrics();
    setState('已完成 · 第 '+st.runId+' 组');
  }
  function tick(ts){
    if(!st.running) return;
    if(!st.last) st.last=ts;
    var dt=Math.min(0.06,(ts-st.last)/1000);
    st.last=ts;
    st.simT+=dt*SPEED;
    if(st.simT>=st.total){
      st.simT=st.total; st.running=false; st.raf=0; finishRun(); draw(); return;
    }
    draw();
    st.raf=requestAnimationFrame(tick);
  }
  function start(){
    if(st.running) return;
    calc();
    stopRun();
    st.simT=0; st.last=0; st.running=true;
    setState('计时中 · '+st.n+' 次全振动');
    var b=$('#pendStart'); if(b){ b.disabled=true; setTimeout(function(){ b.disabled=false; },300); }
    st.raf=requestAnimationFrame(tick);
  }
  function reset(){
    stopRun(); st.simT=0; st.rows=[]; st.lastRun=null; st.runId=0;
    setState('待开始'); renderRows(); renderFit(); renderConclusion(); updateMetrics(); draw();
  }
  function applyInputs(){
    st.L=Number($('#pendLInput').value);
    st.angle=Number($('#pendAngleInput').value);
    st.mass=Number($('#pendMassInput').value);
    st.g=Number($('#pendGInput').value);
    st.n=Number($('#pendNInput').value);
    stopRun(); st.simT=0; st.last=0;
    syncLabels(); updateMetrics(); renderConclusion(); setState('待开始'); draw();
  }
  function onShow(){ syncLabels(); updateMetrics(); renderRows(); renderFit(); renderConclusion(); draw(); }
  ['pendLInput','pendAngleInput','pendMassInput','pendGInput','pendNInput'].forEach(function(id){
    var el=$('#'+id); if(el) el.addEventListener('input',applyInputs);
  });
  $('#pendStart').addEventListener('click',start);
  $('#pendReset').addEventListener('click',reset);
  $('#pendCsv').addEventListener('click',function(){
    var lines=['次数,摆长L/m,最大摆角θ/°,全振动次数n,总时间t/s,周期T/s,测得g/(m·s^-2),相对设定值误差/%'];
    st.rows.forEach(function(r,i){ lines.push([i+1,r.L.toFixed(2),r.angle.toFixed(0),r.n,r.tMeas.toFixed(1),r.T.toFixed(3),r.gMeas.toFixed(2),r.err.toFixed(2)].join(',')); });
    if(lines.length===1){ calc(); lines.push(['1',st.L.toFixed(2),st.angle.toFixed(0),st.n,st.tMeas.toFixed(1),st.Tmeas.toFixed(3),st.gMeas.toFixed(2),st.error.toFixed(2)].join(',')); }
    T.downloadCsv('单摆测重力加速度-数据.csv',lines);
  });
  $('#pendSave').addEventListener('click',function(){
    var r=st.lastRun; if(!r){ calc(); }
    var f=fitSeries();
    var summary=r?('L='+r.L.toFixed(2)+' m，θ='+r.angle.toFixed(0)+'°，n='+r.n+'，t总='+r.tMeas.toFixed(1)+' s，T='+r.T.toFixed(3)+' s，g测='+r.gMeas.toFixed(2)+' m·s⁻²，误差 '+(r.err>=0?'+':'')+r.err.toFixed(2)+'%'):('L='+st.L.toFixed(2)+' m，θ='+st.angle.toFixed(0)+'°，g测='+st.gMeas.toFixed(2)+' m·s⁻²（尚未计时）');
    if(f) summary+='；拟合 g='+f.g.toFixed(2)+' m·s⁻²';
    window.LabNotebook.add({lab:'物理',experiment:'用单摆测量重力加速度',summary:summary});
  });
  window.addEventListener('resize',function(){ draw(); });
  function activateFromHash(){
    if((location.hash||'').replace(/^#/,'').split('@')[0]==='pendulum'){
      var b=document.querySelector('.subtab[data-phy="pendulum"]'); if(b) b.click();
    }
  }
  window.addEventListener('hashchange',activateFromHash);
  window.PhyPendulum={
    version:'1.0.0',
    draw:draw,
    onShow:onShow,
    start:start,
    reset:reset,
    demo:function(){ reset(); start(); },
    rows:function(){ return st.rows.slice(); },
    result:function(){ return {L:st.L,angle:st.angle,mass:st.mass,g:st.g,n:st.n,T:st.Tmeas,Tsmall:st.Tsmall,Ttrue:st.Ttrue,tMeas:st.tMeas,gMeas:st.gMeas,error:st.error,smallErr:st.smallErr}; },
    fit:fitSeries
  };
  onShow();
  activateFromHash();
})();