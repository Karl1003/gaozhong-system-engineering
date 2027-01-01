(function(){
  'use strict';
  if(!document.getElementById('view-phy') || !document.getElementById('projCanvas')) return;
  var T=window.LabTools, $=T.$, S=window.LabSci, V=S.viewport, O=S.okabeIto, G=9.8, MAX_TRAILS=5, TRAIL_COLORS=[O.orange,O.purple,O.sky,O.vermilion,O.yellow];
  var cv=$('#projCanvas'), ctx=cv.getContext('2d');
  var st={v0:4,h:5,t:0,tf:1.01,finished:false,running:false,raf:0,rows:[],
    runId:0,lastRun:null,trails:[],keep:true,measure:false,measurePos:null,measureLocked:false,layout:null};
  function calc(){
    st.tf=Math.sqrt(2*st.h/G);
    st.rows=[];
    for(var k=0;k*0.1<=st.tf+1e-6;k++){
      var t=Math.min(k*0.1,st.tf);
      st.rows.push({t:t,x:st.v0*t,y:0.5*G*t*t,vx:st.v0,vy:G*t});
    }
    var last=st.rows[st.rows.length-1];
    if(!last || Math.abs(last.t-st.tf)>1e-4) st.rows.push({t:st.tf,x:st.v0*st.tf,y:st.h,vx:st.v0,vy:G*st.tf});
  }
  function snapshot(){
    return {id:st.runId,v0:st.v0,h:st.h,tf:st.tf,rows:st.rows.map(function(r){return {t:r.t,x:r.x,y:r.y,vx:r.vx,vy:r.vy};})};
  }
  function signature(s){ return s.v0.toFixed(3)+'|'+s.h.toFixed(3); }
  function rememberRun(snap){
    var sig=signature(snap), last=st.trails[st.trails.length-1];
    if(last && signature(last)===sig) st.trails[st.trails.length-1]=snap;
    else { st.trails.push(snap); if(st.trails.length>MAX_TRAILS) st.trails=st.trails.slice(-MAX_TRAILS); }
    st.trails.forEach(function(t,i){ t.color=t===snap?TRAIL_COLORS[(st.trails.length-1)%TRAIL_COLORS.length]:TRAIL_COLORS[i%TRAIL_COLORS.length]; });
  }
  function previousTrails(){
    if(!st.keep || !st.trails.length) return [];
    return st.finished?st.trails.slice(0,-1):st.trails.slice();
  }
  function arrow(x1,y1,x2,y2,color,label){
    ctx.save(); ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    var a=Math.atan2(y2-y1,x2-x1);
    ctx.beginPath(); ctx.moveTo(x2,y2); ctx.lineTo(x2-9*Math.cos(a-0.42),y2-9*Math.sin(a-0.42)); ctx.lineTo(x2-9*Math.cos(a+0.42),y2-9*Math.sin(a+0.42)); ctx.closePath(); ctx.fill();
    if(label){ ctx.font='11px Consolas,monospace'; ctx.fillText(label,x2+4,y2+3); }
    ctx.restore();
  }
  function drawTrails(startX,startY,scale,Tp,R,w,groundY){
    var prev=previousTrails(); if(!prev.length) return;
    for(var idx=0;idx<prev.length;idx++){
      var s=prev[idx], col=s.color||O.blue;
      ctx.save();
      ctx.setLineDash([6,6]); ctx.strokeStyle=col; ctx.globalAlpha=.78; ctx.lineWidth=1.8;
      ctx.beginPath();
      for(var i=0;i<=40;i++){
        var tt=s.tf*i/40, px=startX+s.v0*tt*scale, py=startY+0.5*G*tt*tt*scale;
        if(i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
      }
      ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha=.78;
      for(var k=0;k<s.rows.length;k+=2){
        var r=s.rows[k];
        ctx.fillStyle=col;
        ctx.beginPath(); ctx.arc(startX+r.x*scale,startY+r.y*scale,2.6,0,Math.PI*2); ctx.fill();
      }
      var tm=s.tf*0.45, ex=startX+s.v0*tm*scale, ey=startY+0.5*G*tm*tm*scale;
      var label='v₀='+s.v0.toFixed(1)+' m·s⁻¹ · h='+s.h.toFixed(1)+' m';
      ctx.font='11px Consolas,monospace'; ctx.textAlign='left';
      var tw=ctx.measureText(label).width;
      var lx=Math.max(startX+6,Math.min(ex+8,w-R-tw-8)), ly=Math.max(Tp+14,Math.min(groundY-10,ey-8));
      ctx.fillStyle=V.bg; ctx.globalAlpha=.82; ctx.beginPath();
      if(ctx.roundRect) ctx.roundRect(lx-4,ly-11,tw+8,15,4); else ctx.rect(lx-4,ly-11,tw+8,15);
      ctx.fill(); ctx.globalAlpha=1; ctx.fillStyle=col; ctx.fillText(label,lx,ly);
      ctx.restore();
    }
  }
  function drawMeasure(startX,startY,scale){
    if(!st.measure || !st.measurePos) return;
    var p=st.measurePos;
    var mx=startX+p.x*scale, my=startY+p.y*scale;
    ctx.save();
    ctx.strokeStyle=O.orange; ctx.fillStyle=O.orange; ctx.lineWidth=1.5;
    ctx.setLineDash([3,4]);
    ctx.beginPath(); ctx.moveTo(startX,my); ctx.lineTo(mx,my); ctx.moveTo(mx,startY); ctx.lineTo(mx,my); ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(startX,startY); ctx.lineTo(mx,my); ctx.stroke();
    
    var dx=mx-startX, dy=my-startY, len=Math.hypot(dx,dy);
    if(len>20){
      var ux=dx/len, uy=dy/len, nx=-uy, ny=ux;
      for(var d=20;d<len;d+=20){
        var tx=startX+ux*d, ty=startY+uy*d, tick=d%100===0?8:4;
        ctx.beginPath(); ctx.moveTo(tx+nx*tick,ty+ny*tick); ctx.lineTo(tx-nx*tick,ty-ny*tick); ctx.stroke();
      }
    }
    ctx.beginPath(); ctx.arc(mx,my,5,0,Math.PI*2); ctx.fillStyle=V.bg; ctx.fill();
    ctx.strokeStyle=O.orange; ctx.stroke();
    ctx.font='bold 11px Consolas,monospace'; ctx.textAlign='center';
    ctx.fillStyle=V.bg;
    function tag(text,x,y){
      var tw=ctx.measureText(text).width+10;
      ctx.globalAlpha=.86; ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x-tw/2,y-12,tw,17,5); else ctx.rect(x-tw/2,y-12,tw,17); ctx.fill();
      ctx.globalAlpha=1; ctx.fillStyle=O.orange; ctx.fillText(text,x,y); ctx.fillStyle=V.bg;
    }
    tag('x = '+p.x.toFixed(2)+' m',(startX+mx)/2,my-8);
    ctx.textAlign='left'; tag('y = '+p.y.toFixed(2)+' m',mx+44,(startY+my)/2+4);
    ctx.textAlign='center'; tag('s = '+Math.hypot(p.x,p.y).toFixed(2)+' m',(startX+mx)/2+10,(startY+my)/2-8);
    ctx.restore();
  }
  function draw(){
    if(!$('#phy-projectile') || getComputedStyle($('#phy-projectile')).display==='none') return;
    var size=T.fitCanvas(cv), w=size.w, h=size.h;
    ctx.clearRect(0,0,w,h);
    var L=48, R=18, Tp=28, B=42;
    var plotW=w-L-R, plotH=h-Tp-B;
    var tf=Math.sqrt(2*st.h/G), maxX=Math.max(st.v0*tf*1.18, 2), maxY=Math.max(st.h*1.15, 2);
    var scale=Math.min(plotW/maxX, plotH/maxY);
    var groundY=h-B, startX=L+8, startY=groundY-st.h*scale;
    st.layout={startX:startX,startY:startY,scale:scale,maxX:maxX,maxY:maxY,groundY:groundY};
    
    ctx.save(); ctx.strokeStyle=V.grid; ctx.lineWidth=1;
    ctx.font='10px Consolas,monospace';
    for(var gx=1;gx*scale<=plotW+1 && gx<=Math.ceil(maxX);gx++){
      var xx=startX+gx*scale;
      if(xx>w-R) break;
      ctx.beginPath(); ctx.moveTo(xx,Tp); ctx.lineTo(xx,groundY); ctx.stroke();
      ctx.fillStyle=V.muted; ctx.textAlign='center'; ctx.fillText(gx+'',xx,groundY+14);
    }
    for(var gy=1;gy*scale<=plotH+1 && gy<=Math.ceil(maxY);gy++){
      var yy=groundY-gy*scale;
      if(yy<Tp) break;
      ctx.beginPath(); ctx.moveTo(L,yy); ctx.lineTo(w-R,yy); ctx.stroke();
      ctx.fillStyle=V.muted; ctx.textAlign='right'; ctx.fillText(gy+'',L-6,yy+3);
    }
    ctx.fillStyle=V.muted; ctx.font='10px "Microsoft YaHei",sans-serif';
    ctx.textAlign='left'; ctx.fillText('y / m',4,Tp-10);
    ctx.textAlign='right'; ctx.fillText('x / m',w-R,Tp-10);
    ctx.restore();
    
    ctx.strokeStyle=V.axis; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.moveTo(L,groundY); ctx.lineTo(w-R,groundY); ctx.stroke();
    ctx.strokeStyle=V.soft; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(startX-8,startY); ctx.lineTo(startX,startY); ctx.stroke();
    ctx.setLineDash([4,5]); ctx.strokeStyle=V.muted; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(startX,startY); ctx.lineTo(startX,groundY); ctx.stroke(); ctx.setLineDash([]);
    
    drawTrails(startX,startY,scale,Tp,R,w,groundY);
    
    var tNow=st.finished?tf:st.t;
    ctx.strokeStyle=O.green; ctx.lineWidth=2.4;
    ctx.beginPath();
    for(var i=0;i<=40;i++){
      var tt=tNow*i/40, px=startX+st.v0*tt*scale, py=startY+0.5*G*tt*tt*scale;
      if(i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.stroke();
    for(var k=0;k<st.rows.length;k++){
      var r=st.rows[k]; if(r.t>tNow+1e-6) break;
      var px2=startX+r.x*scale, py2=startY+r.y*scale;
      
      ctx.fillStyle=V.soft;
      ctx.beginPath(); ctx.arc(startX,py2,3.2,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle=V.soft; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(startX,py2); ctx.lineTo(px2,py2); ctx.stroke();
      ctx.fillStyle=O.green;
      ctx.beginPath(); ctx.arc(px2,py2,4.2,0,Math.PI*2); ctx.fill();
    }
    
    var bx=startX+st.v0*tNow*scale, by=startY+0.5*G*tNow*tNow*scale;
    var grd=ctx.createRadialGradient(bx-3,by-4,1,bx,by,9);
    grd.addColorStop(0,V.ink); grd.addColorStop(.35,O.orange); grd.addColorStop(1,O.vermilion);
    ctx.fillStyle=grd; ctx.beginPath(); ctx.arc(bx,by,8,0,Math.PI*2); ctx.fill();
    if(tNow>0.02){
      var vx=st.v0, vy=G*tNow;
      var vs=Math.min(16,(w-R-12-bx)/Math.max(vx,0.1),(h-10-by)/Math.max(vy,0.1));
      vs=Math.max(1.5,vs);
      arrow(bx,by,bx+vx*vs,by,O.blue,'vx');
      arrow(bx,by,bx,by+vy*vs,O.vermilion,'vy');
      ctx.save(); ctx.setLineDash([3,3]); ctx.strokeStyle=V.soft;
      ctx.beginPath(); ctx.moveTo(bx,by); ctx.lineTo(bx+vx*vs,by+vy*vs); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle=V.muted; ctx.font='11px "Microsoft YaHei",sans-serif';
    ctx.fillText('抛出点 O（斜槽末端水平）',startX+10,Math.max(14,startY-8));
    ctx.fillText('竖直分运动对照',startX+8,groundY-8);
    
    drawMeasure(startX,startY,scale);
  }
  function updateKv(){
    var t=st.finished?st.tf:st.t;
    var vx=st.v0, vy=G*t, v=Math.hypot(vx,vy), ang=Math.atan2(vy,vx)*180/Math.PI;
    $('#projKv').innerHTML='<span>时间 t</span><span>'+t.toFixed(2)+' s</span>'+
      '<span>水平速度 vx</span><span>'+vx.toFixed(2)+' m·s⁻¹（恒定）</span>'+
      '<span>竖直速度 vy</span><span>'+vy.toFixed(2)+' m·s⁻¹</span>'+
      '<span>合速度 v</span><span>'+v.toFixed(2)+' m·s⁻¹</span>'+
      '<span>速度方向</span><span>'+ang.toFixed(1)+'°（与水平方向夹角）</span>';
  }
  function updateTable(){
    var tNow=st.finished?st.tf:st.t, html='', n=0;
    for(var i=0;i<st.rows.length;i++){
      var r=st.rows[i]; if(r.t>tNow+1e-6) break;
      n++;
      html+='<tr><td>'+r.t.toFixed(2)+'</td><td>'+r.x.toFixed(2)+'</td><td>'+r.y.toFixed(2)+'</td><td>'+r.vx.toFixed(2)+'</td><td>'+r.vy.toFixed(2)+'</td></tr>';
    }
    $('#projRows').innerHTML=html||'<tr><td colspan="5" class="note">点击“释放钢球”采集数据</td></tr>';
    $('#projCount').textContent=n+' 个点';
  }
  function setFlowDone(){
    var active=st.finished?5:2, done=st.finished?5:3;
    T.setFlow('projFlow',active,done);
  }
  function updateHeader(){
    $('#projV0').textContent=st.v0.toFixed(1)+' m·s⁻¹';
    $('#projH').textContent=st.h.toFixed(1)+' m';
    $('#projT').textContent=Math.sqrt(2*st.h/G).toFixed(2)+' s';
    $('#projX').textContent=(st.v0*Math.sqrt(2*st.h/G)).toFixed(2)+' m';
    $('#lblProjV0').textContent=st.v0.toFixed(1)+' m·s⁻¹';
    $('#lblProjH').textContent=st.h.toFixed(1)+' m';
  }
  function setMeasureInfo(){
    var el=$('#projMeasureInfo'); if(!el) return;
    if(!st.measure){ el.textContent='测量卷尺已关闭：点击“测量卷尺”后，在图上移动鼠标可读出该点的水平位移 x、下落高度 y 和直线距离 s。'; return; }
    if(st.measurePos){
      var p=st.measurePos;
      el.textContent='卷尺读数：x = '+p.x.toFixed(2)+' m，y下落 = '+p.y.toFixed(2)+' m，直线距离 s = '+Math.hypot(p.x,p.y).toFixed(2)+' m'+(st.measureLocked?'（已锁定，再次点击解锁）':'（移动鼠标继续读数，点击锁定）');
    }else{
      el.textContent='测量卷尺已开启：在图上移动鼠标读数，点击锁定/解锁测量点。';
    }
  }
  function syncTrailsInfo(){
    var el=$('#projTrailsInfo'); if(!el) return;
    if(!st.keep){ el.textContent='轨迹对照已关闭：开启“保留上次轨迹”后最多保留 5 条不同参数轨迹（含当前）。'; return; }
    if(!st.trails.length){ el.textContent='对照轨迹：暂无（最多保留 5 条，含当前；相同 v₀、h 连续释放视为同一条）。'; return; }
    var list=st.trails.map(function(t,i){
      var cur=st.finished && i===st.trails.length-1;
      return (cur?'当前 ':'')+'v₀='+t.v0.toFixed(1)+', h='+t.h.toFixed(1);
    }).join('；');
    el.textContent='轨迹 '+st.trails.length+'/'+MAX_TRAILS+'：'+list+'。改变参数后再释放可叠加虚线对照；相同参数连续释放不重复占位。';
  }
  function syncButtons(){
    var b=$('#projMeasureBtn'), k=$('#projKeepBtn');
    if(b){ b.classList.toggle('primary',st.measure); b.textContent='📏 测量卷尺'+(st.measure?'：开':'：关'); }
    if(k){ k.classList.toggle('primary',st.keep); k.textContent='🕘 保留上次轨迹'+(st.keep?'：开':'：关'); }
    cv.style.cursor=st.measure?'crosshair':'';
    var lg=$('#projLegendPrev'), prev=previousTrails();
    if(lg){ lg.style.display=st.keep&&prev.length?'inline':'none'; lg.textContent=prev.length===1?'┄ 上次轨迹':'┄ 对照轨迹 '+prev.length+' 条'; }
    setMeasureInfo();
    syncTrailsInfo();
  }
  function reset(keepInputs){
    cancelAnimationFrame(st.raf);
    st.t=0; st.finished=false; st.running=false;
    calc(); updateHeader(); updateKv(); updateTable();
    $('#projState').textContent='待释放';
    $('#projLaunch').disabled=false;
    $('#projConclusion').textContent='点击“释放钢球”后在斜槽末端水平释放，观察水平匀速与竖直自由落体的独立性；频闪点每 0.1 s 记录一次。';
    setFlowDone(); syncButtons(); draw();
  }
  function launch(){
    cancelAnimationFrame(st.raf);
    st.runId++;
    calc(); st.t=0; st.finished=false; st.running=true;
    $('#projLaunch').disabled=true; $('#projState').textContent='运动中…';
    setFlowDone(); updateKv(); updateTable(); syncButtons(); draw();
    var t0=performance.now(), dur=1500;
    function frame(now){
      var p=Math.min(1,(now-t0)/dur);
      st.t=st.tf*p;
      updateKv(); updateTable(); draw();
      if(p<1){ st.raf=requestAnimationFrame(frame); return; }
      st.t=st.tf; st.finished=true; st.running=false;
      var snap=snapshot();
      st.lastRun=snap;
      if(st.keep) rememberRun(snap);
      var tf=st.tf, xr=st.v0*tf, prevN=previousTrails().length;
      $('#projState').textContent='已完成';
      $('#projLaunch').disabled=false;
      $('#projConclusion').textContent='水平方向：相等时间间隔内 Δx=v₀Δt 不变 → 匀速直线运动；竖直方向：相邻相等时间位移差 Δy=gT² → 自由落体运动。飞行时间 t=√(2h/g)='+tf.toFixed(2)+' s，水平射程 x=v₀t='+xr.toFixed(2)+' m；改变 v₀ 只改变射程，不改变飞行时间（同一高度）。'+(st.keep?' '+(prevN?'已叠加 '+prevN+' 条历史轨迹虚线，可改变 v₀ 或 h 继续对照（最多保留 5 条，含当前）。':'再次改变 v₀ 或 h 后释放，可保留本次轨迹作对照（最多保留 5 条）。'):'');
      T.setFlow('projFlow',-1,5); updateKv(); updateTable(); syncButtons(); draw();
    }
    st.raf=requestAnimationFrame(frame);
  }
  function pointerPos(e){
    var L=st.layout; if(!L) return null;
    var r=cv.getBoundingClientRect();
    var mx=e.clientX-r.left, my=e.clientY-r.top;
    var x=(mx-L.startX)/L.scale, y=(my-L.startY)/L.scale;
    if(x<0) x=0; if(y<0) y=0;
    x=Math.min(x, L.maxX*1.08); y=Math.min(y, L.maxY*1.08);
    return {x:x,y:y};
  }
  function resetAll(){
    st.v0=4; st.h=5;
    if($('#projV0Input')) $('#projV0Input').value='4';
    if($('#projHInput')) $('#projHInput').value='5';
    reset();
  }
  $('#projV0Input').addEventListener('input',function(){st.v0=parseFloat(this.value);reset()});
  $('#projHInput').addEventListener('input',function(){st.h=parseFloat(this.value);reset()});
  $('#projLaunch').addEventListener('click',launch);
  cv.tabIndex=0;
  cv.setAttribute('aria-label',cv.getAttribute('aria-label')+'；按左右方向键微调初速度 v₀');
  cv.addEventListener('keydown',function(e){
    if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft') return;
    var el=$('#projV0Input'); if(!el) return;
    e.preventDefault();
    var step=parseFloat(el.step)||0.5;
    var v=Math.max(parseFloat(el.min),Math.min(parseFloat(el.max),st.v0+(e.key==='ArrowRight'?step:-step)));
    el.value=String(v); el.dispatchEvent(new Event('input',{bubbles:true}));
  });
  $('#projReset').addEventListener('click',resetAll);
  if($('#projMeasureBtn')) $('#projMeasureBtn').addEventListener('click',function(){
    st.measure=!st.measure; if(!st.measure){ st.measurePos=null; st.measureLocked=false; }
    syncButtons(); draw();
  });
  if($('#projKeepBtn')) $('#projKeepBtn').addEventListener('click',function(){
    st.keep=!st.keep;
    if(!st.keep){ st.trails=[]; st.measureLocked=false; }
    else if(st.keep && st.lastRun && !st.finished) rememberRun(st.lastRun);
    syncButtons(); draw();
  });
  if($('#projClearTrails')) $('#projClearTrails').addEventListener('click',function(){
    st.trails=[]; st.lastRun=null; syncButtons(); draw();
  });
  cv.addEventListener('pointermove',function(e){
    if(!st.measure || st.measureLocked) return;
    st.measurePos=pointerPos(e); setMeasureInfo(); draw();
  });
  cv.addEventListener('pointerleave',function(){
    if(!st.measure || st.measureLocked) return;
    st.measurePos=null; setMeasureInfo(); draw();
  });
  cv.addEventListener('click',function(e){
    if(!st.measure) return;
    var p=pointerPos(e); if(!p) return;
    st.measurePos=p; st.measureLocked=!st.measureLocked; setMeasureInfo(); draw();
  });
  $('#projCsv').addEventListener('click',function(){
    if(!st.rows.length) calc();
    var lines=['t/s,x/m,y下落/m,vx/(m·s^-1),vy/(m·s^-1)'];
    st.rows.forEach(function(r){lines.push([r.t.toFixed(2),r.x.toFixed(2),r.y.toFixed(2),r.vx.toFixed(2),r.vy.toFixed(2)].join(','))});
    T.downloadCsv('平抛运动-频闪数据.csv',lines);
  });
  $('#projSave').addEventListener('click',function(){
    window.LabNotebook.add({lab:'物理',experiment:'探究平抛运动的特点',summary:'v₀='+st.v0.toFixed(1)+' m·s⁻¹，h='+st.h.toFixed(1)+' m；t='+Math.sqrt(2*st.h/G).toFixed(2)+' s，射程 x='+(st.v0*Math.sqrt(2*st.h/G)).toFixed(2)+' m；频闪点 '+st.rows.length+' 个'+(st.finished?'（已完成）':'（未完成）')});
  });
  window.addEventListener('resize',function(){draw()});
  function activateFromHash(){
    if(location.hash==='#projectile'){
      var b=document.querySelector('.subtab[data-phy="projectile"]'); if(b) b.click();
    }
  }
  window.addEventListener('hashchange',activateFromHash);
  window.PhyProjectile={draw:draw,reset:function(){reset()},
    trails:function(){return st.trails.map(function(t){return {v0:t.v0,h:t.h,tf:t.tf,color:t.color};});},
    clearTrails:function(){st.trails=[];st.lastRun=null;syncButtons();draw();}};
  reset(); syncButtons();
  activateFromHash();
})();