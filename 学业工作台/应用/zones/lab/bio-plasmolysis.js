(function(){
  'use strict';
  var view=document.getElementById('bio-plasmolysis');
  var cv=document.getElementById('plasCanvas');
  if(!view || !cv || !window.LabTools) return;
  var T=window.LabTools, $=T.$, $$=T.$$, ctx=cv.getContext('2d');
  var art=$('#plasArt');
  var st={p:0,fromP:0,toP:0,trans:0,dur:0,animating:false,paused:false,dir:0,medium:'water',conc:0.3,dead:false,waterTried:false,recovered:false,t:0,log:[],raf:0,lastTs:0,lastSync:0};
  var demoTimers=[];
  var cells=[];
  var DUR_SUCROSE={0.3:5.0,0.5:3.4};
  var DUR_WATER={0.3:4.6,0.5:3.2};

  function clamp(v,a,b){ return v<a?a:v>b?b:v; }
  function smooth(t){ t=clamp(t,0,1); return t*t*(3-2*t); }
  function clearDemo(){ demoTimers.forEach(function(id){ clearTimeout(id); }); demoTimers=[]; }
  function setText(id,v){ var el=$(id); if(el && el.textContent!==v) el.textContent=v; }
  function setDisabled(id,v){ var el=$(id); if(el) el.disabled=!!v; }
  function setPressed(id,v){ var el=$(id); if(el) el.setAttribute('aria-pressed',v?'true':'false'); }
  function pill(id,text,bad){ var el=$(id); if(!el) return; if(el.textContent!==text) el.textContent=text; el.classList.toggle('bad',!!bad); el.classList.toggle('ok',!bad && (text.indexOf('复原')>=0 || text.indexOf('完成')>=0)); }

  function roundRect(c,x,y,w,h,r){
    r=Math.max(0,Math.min(r,w/2,h/2));
    c.beginPath();
    c.moveTo(x+r,y);
    c.arcTo(x+w,y,x+w,y+h,r);
    c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r);
    c.arcTo(x,y,x+w,y,r);
    c.closePath();
  }

  function cellP(cell){
    if(st.dead) return 1;
    var lag=cell.lag;
    return clamp((st.p-lag)/(1-lag),0,1);
  }

  function fieldGeometry(w,h){
    var cx=w/2, cy=h*0.5, R=Math.min(w*0.455,h*0.435);
    return {cx:cx,cy:cy,R:R};
  }

  function buildCells(w,h){
    var g=fieldGeometry(w,h), cx=g.cx, cy=g.cy, R=g.R;
    var gw=R*0.385, gh=R*0.29, out=[], seedN=0;
    for(var row=-2;row<=2;row++){
      for(var col=-2;col<=2;col++){
        var ox=(Math.abs(row)%2)?gw*0.5:0;
        var x=cx+col*gw+ox, y=cy+row*gh+gh*0.08;
        var dx=x-cx, dy=y-cy;
        if(Math.sqrt(dx*dx+dy*dy)>R*0.93) continue;
        var seed=(Math.abs(row*7+col*13+seedN*5)+11)%97;
        out.push({
          x:x+(seed%5-2)*R*0.004,
          y:y+(seed%7-3)*R*0.004,
          w:gw*1.012, h:gh*1.006,
          seed:seed,
          lag:(seed%23)/23*0.10
        });
        seedN++;
      }
    }
    return out;
  }

  function vacColor(p,dl,a){
    var sat=Math.round(46+20*p), lig=clamp(Math.round(66-27*p+dl),20,82);
    return 'hsla(279,'+sat+'%,'+lig+'%,'+a+')';
  }

  function drawArrow(c,x1,y1,x2,y2,color,lw){
    var ang=Math.atan2(y2-y1,x2-x1), head=Math.max(4,lw*2.6);
    c.save();
    c.strokeStyle=color; c.fillStyle=color; c.lineWidth=lw; c.lineCap='round';
    c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke();
    c.beginPath();
    c.moveTo(x2,y2);
    c.lineTo(x2-Math.cos(ang-0.48)*head,y2-Math.sin(ang-0.48)*head);
    c.lineTo(x2-Math.cos(ang+0.48)*head,y2-Math.sin(ang+0.48)*head);
    c.closePath(); c.fill();
    c.restore();
  }

  function labelPill(c,x,y,text,bg,fg,align){
    c.save();
    c.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';
    var tw=c.measureText(text).width, padX=9, h=24, w=tw+padX*2;
    var lx=x;
    if(align==='right') lx=x-w;
    else if(align==='center') lx=x-w/2;
    c.fillStyle=bg;
    roundRect(c,lx,y,w,h,8);
    c.fill();
    c.fillStyle=fg; c.textBaseline='middle'; c.textAlign='left';
    c.fillText(text,lx+padX,y+h/2+0.5);
    c.restore();
    return w;
  }

  function drawCellWall(c,cell){
    var x=cell.x-cell.w/2, y=cell.y-cell.h/2;
    c.save();
    roundRect(c,x,y,cell.w,cell.h,cell.w*0.045);
    c.fillStyle='rgba(244,239,226,0.96)';
    c.fill();
    c.lineWidth=1.8; c.strokeStyle='rgba(132,119,94,0.62)';
    c.stroke();
    roundRect(c,x+2,y+2,cell.w-4,cell.h-4,Math.max(2,cell.w*0.045-2));
    c.lineWidth=1; c.strokeStyle='rgba(255,255,255,0.72)';
    c.stroke();
    c.restore();
  }

  function drawCellContents(c,cell){
    var p=cellP(cell);
    var wallX=cell.x-cell.w/2+2.4, wallY=cell.y-cell.h/2+2.4;
    var innerW=cell.w-4.8, innerH=cell.h-4.8;
    var pw=innerW*(1-0.24*p), ph=innerH*(1-0.30*p);
    var px=cell.x-pw/2, py=cell.y-ph/2;
    var pr=Math.min(pw,ph)*(0.11+0.40*p);
    c.save();
    roundRect(c,wallX,wallY,innerW,innerH,Math.max(2,innerW*0.055));
    c.fillStyle=st.medium==='sucrose' ? 'rgba(242,224,186,'+(0.26+0.34*p)+')' : 'rgba(220,240,250,'+(0.18+0.22*p)+')';
    c.fill();
    if(st.medium==='sucrose' && p>0.14){
      var dots=[[-0.42,-0.36],[0.41,-0.34],[-0.41,0.34],[0.39,0.37]];
      c.fillStyle='rgba(188,140,68,'+(0.32+0.35*p)+')';
      dots.forEach(function(d){
        c.beginPath();
        c.arc(cell.x+d[0]*cell.w,cell.y+d[1]*cell.h,Math.max(1.2,cell.w*0.018),0,Math.PI*2);
        c.fill();
      });
    }
    c.restore();

    c.save();
    roundRect(c,px,py,pw,ph,pr);
    c.fillStyle=st.dead?'rgba(222,216,227,0.96)':'rgba(237,228,248,0.97)';
    c.fill();
    c.clip();

    var vw=pw*0.78*(1-0.42*p), vh=ph*0.68*(1-0.46*p);
    var vx=cell.x-vw/2, vy=cell.y-vh/2, vr=Math.min(vw,vh)*(0.34+0.16*p);
    var grad=c.createLinearGradient(vx,vy,vx+vw,vy+vh);
    grad.addColorStop(0,vacColor(p,8,0.86));
    grad.addColorStop(0.55,vacColor(p,0,0.9));
    grad.addColorStop(1,vacColor(p,-10,0.92));
    c.save();
    roundRect(c,vx,vy,vw,vh,vr);
    c.fillStyle=st.dead?'rgba(166,156,172,0.72)':grad;
    c.fill();
    c.lineWidth=1.4;
    c.strokeStyle=st.dead?'rgba(110,102,118,0.65)':'rgba(88,56,146,0.72)';
    c.stroke();
    if(vw>16 && vh>10){
      c.beginPath();
      c.ellipse(vx+vw*0.34,vy+vh*0.28,vw*0.22,vh*0.16,-0.35,0,Math.PI*2);
      c.fillStyle=st.dead?'rgba(255,255,255,0.18)':'rgba(255,255,255,0.24)';
      c.fill();
    }
    c.restore();

    var nr=Math.max(2.2,Math.min(pw,ph)*0.105);
    var nx=cell.x-pw*0.39, ny=cell.y+ph*0.14;
    c.beginPath();
    c.ellipse(nx,ny,nr*1.15,nr,0.35,0,Math.PI*2);
    c.fillStyle=st.dead?'rgba(100,92,108,0.7)':'rgba(84,57,128,0.82)';
    c.fill();
    c.beginPath();
    c.arc(nx+nr*0.22,ny-nr*0.12,Math.max(0.8,nr*0.34),0,Math.PI*2);
    c.fillStyle='rgba(219,200,246,0.8)';
    c.fill();

    var dotsN=3;
    c.fillStyle='rgba(116,94,160,0.28)';
    for(var i=0;i<dotsN;i++){
      var a=cell.seed*0.4+i*2.1;
      c.beginPath();
      c.arc(cell.x+Math.cos(a)*pw*0.36,cell.y+Math.sin(a)*ph*0.35,Math.max(0.9,pw*0.016),0,Math.PI*2);
      c.fill();
    }
    c.restore();

    c.save();
    roundRect(c,px,py,pw,ph,pr);
    c.lineWidth=Math.max(1.6,cell.w*0.03);
    c.strokeStyle=st.dead?'rgba(112,104,122,0.85)':'rgba(93,68,146,0.9)';
    c.stroke();
    c.restore();

    if(st.dir!==0 && !st.paused){
      var angles=[-0.72,2.42,4.02];
      for(var k=0;k<3;k++){
        var u=(st.t*0.55+cell.seed*0.017+k*0.34)%1;
        var uu=st.dir>0?u:1-u;
        var ang=angles[k]+(cell.seed%13)*0.045;
        var dist=cell.w*(0.16+uu*0.44);
        var wx=cell.x+Math.cos(ang)*dist;
        var wy=cell.y+Math.sin(ang)*dist*0.8;
        var alpha=Math.sin(Math.PI*u)*0.95;
        if(alpha<0.04) continue;
        c.beginPath();
        c.arc(wx,wy,2.5,0,Math.PI*2);
        c.fillStyle='rgba(95,190,255,'+alpha+')';
        c.fill();
        c.beginPath();
        c.arc(wx-0.7,wy-0.7,1.05,0,Math.PI*2);
        c.fillStyle='rgba(255,255,255,'+(alpha*0.9)+')';
        c.fill();
      }
      var pulse=0.62+0.28*Math.sin(st.t*3.2+cell.seed*0.2);
      var vx0=Math.cos(-0.78)*cell.w*0.30, vy0=Math.sin(-0.78)*cell.h*0.30;
      var vx1=Math.cos(-0.78)*cell.w*0.48, vy1=Math.sin(-0.78)*cell.h*0.48;
      if(st.dir>0) drawArrow(c,cell.x+vx0,cell.y+vy0,cell.x+vx1,cell.y+vy1,'rgba(72,170,240,'+pulse+')',1.8);
      else drawArrow(c,cell.x+vx1,cell.y+vy1,cell.x+vx0,cell.y+vy0,'rgba(72,170,240,'+pulse+')',1.8);
    }
  }

  function stateTitle(short){
    var pct=Math.round(st.p*100);
    if(st.dead) return short?'0.5 g·mL⁻¹ · 死亡':'0.5 g·mL⁻¹ 蔗糖 · 过度失水死亡';
    if(st.animating && st.dir>0) return short?'失水中 '+pct+'%':st.conc.toFixed(1)+' g·mL⁻¹ 蔗糖 · 失水中 '+pct+'%';
    if(st.animating && st.dir<0) return short?'复原中 '+Math.round((1-st.p)*100)+'%':'清水 · 复原中 '+Math.round((1-st.p)*100)+'%';
    if(st.medium==='sucrose') return short?st.conc.toFixed(1)+' g·mL⁻¹ 蔗糖':st.conc.toFixed(1)+' g·mL⁻¹ 蔗糖 · 质壁分离';
    if(st.recovered) return short?'已复原':'清水 · 已复原';
    return short?'清水 · 初始':'清水 · 初始状态';
  }

  function measurePill(c,text){
    c.save();
    c.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';
    var w=c.measureText(text).width+18;
    c.restore();
    return w;
  }

  function draw(){
    var size=T.fitCanvas(cv), w=size.w, h=size.h;
    if(!w || !h) return;
    ctx.clearRect(0,0,w,h);
    ctx.save();
    ctx.fillStyle='rgba(10,14,20,0.96)';
    ctx.fillRect(0,0,w,h);
    var g=fieldGeometry(w,h), cx=g.cx, cy=g.cy, R=g.R;
    var bg=ctx.createRadialGradient(cx-R*0.25,cy-R*0.3,R*0.1,cx,cy,R*1.08);
    bg.addColorStop(0,'#fbf7ff');
    bg.addColorStop(0.62,'#ebe2f3');
    bg.addColorStop(1,'#c9bfd6');
    ctx.beginPath();
    ctx.arc(cx,cy,R,0,Math.PI*2);
    ctx.fillStyle=bg;
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx,cy,R-1,0,Math.PI*2);
    ctx.clip();
    cells=buildCells(w,h);
    cells.forEach(function(cell){ drawCellWall(ctx,cell); });
    cells.forEach(function(cell){ drawCellContents(ctx,cell); });
    ctx.restore();
    ctx.lineWidth=Math.max(6,R*0.055);
    ctx.strokeStyle='rgba(14,18,26,0.94)';
    ctx.beginPath(); ctx.arc(cx,cy,R,0,Math.PI*2); ctx.stroke();
    ctx.lineWidth=1.5;
    ctx.strokeStyle='rgba(198,224,255,0.28)';
    ctx.beginPath(); ctx.arc(cx,cy,R-Math.max(3.2,R*0.03),0,Math.PI*2); ctx.stroke();
    ctx.restore();

    var compact=w<560;
    var topText=compact?'光镜 400× · 洋葱外表皮':'光镜明场 · 400× · 紫色洋葱鳞片叶外表皮（多细胞组织）';
    var stTitle=stateTitle(compact);
    var topW=labelPill(ctx,12,10,topText,'rgba(12,18,28,0.78)','#dbe9fb','left');
    var stW=measurePill(ctx,stTitle);
    var flowY=42;
    if(12+topW+8+stW+12<=w){
      labelPill(ctx,w-12,10,stTitle,'rgba(12,18,28,0.8)','#f4f7fc','right');
    }else{
      labelPill(ctx,12,40,stTitle,'rgba(12,18,28,0.8)','#f4f7fc','left');
      flowY=72;
    }

    var flowText=st.paused?'动画已暂停':(st.dead?'细胞已死亡 · 不能复原':(st.dir>0?'水分子净流出细胞 →':(st.dir<0?'← 水分子净流入细胞':(st.medium==='sucrose'?'失水停止 · 维持分离':(st.recovered?'水分进出动态平衡':'水分进出动态平衡')))));
    var flowColor=st.dir>0?'#ffd69a':(st.dir<0?'#9bdcff':(st.dead?'#f3b0b0':'#cfe3f7'));
    labelPill(ctx,12,flowY,flowText,'rgba(12,18,28,0.72)',flowColor,'left');

    var scaleW=R*0.34;
    ctx.save();
    ctx.strokeStyle='rgba(12,18,28,0.86)';
    ctx.lineWidth=2.2;
    ctx.beginPath();
    ctx.moveTo(w-18-scaleW,h-22);
    ctx.lineTo(w-18,h-22);
    ctx.moveTo(w-18-scaleW,h-26);
    ctx.lineTo(w-18-scaleW,h-18);
    ctx.moveTo(w-18,h-26);
    ctx.lineTo(w-18,h-18);
    ctx.stroke();
    ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillStyle='rgba(215,230,248,0.9)';
    ctx.textAlign='right';
    ctx.textBaseline='bottom';
    ctx.fillText('50 μm（比例示意）',w-18,h-30);
    ctx.restore();
  }

  function hintText(){
    if(st.dead) return '浓度过高：细胞失水过多死亡，原生质层失去选择透过性；再滴清水也无法复原。记住标准实验用 0.3 g·mL⁻¹ 蔗糖，且观察时间不宜过长。';
    if(st.animating && st.dir>0) return '引流加入 '+st.conc.toFixed(1)+' g·mL⁻¹ 蔗糖：外界溶液浓度高于细胞液，水分子净流出细胞；液泡连续变小、紫色加深，原生质层逐渐与细胞壁分离。';
    if(st.animating && st.dir<0) return '引流加入清水：外界溶液浓度低于细胞液，水分子净流入细胞；液泡连续变大、紫色变浅，原生质层重新贴回细胞壁。';
    if(st.medium==='sucrose') return '质壁分离完成：原生质层与细胞壁之间充满蔗糖溶液（细胞壁全透性）。现在滴加清水，观察多细胞是否同步复原。';
    if(st.recovered) return '质壁分离复原完成：原生质层重新紧贴细胞壁。说明原生质层相当于半透膜且具有选择透过性，细胞保持活性。';
    return '视野中是成片排列的紫色洋葱鳞片叶外表皮细胞。中央大液泡呈紫色，原生质层紧贴细胞壁；清水中水分子进出处于动态平衡。';
  }

  function statusInfo(){
    var vac=Math.round((1-0.42*st.p)*(1-0.46*st.p)*100);
    if(st.dead) return {pill:'细胞死亡',bad:true,vac:vac};
    if(st.animating && st.dir>0) return {pill:'失水中 '+Math.round(st.p*100)+'%',bad:false,vac:vac};
    if(st.animating && st.dir<0) return {pill:'复原中 '+Math.round((1-st.p)*100)+'%',bad:false,vac:vac};
    if(st.medium==='sucrose') return {pill:'质壁分离完成',bad:false,vac:vac};
    if(st.recovered) return {pill:'已复原',bad:false,vac:vac};
    return {pill:'初始状态',bad:false,vac:vac};
  }

  function sync(){
    var vac=Math.round((1-0.42*st.p)*(1-0.46*st.p)*100);
    var concRel=Math.round(100/((1-0.42*st.p)*(1-0.46*st.p)));
    var med=st.medium==='sucrose'?(st.conc>=0.5?'0.5 g·mL⁻¹ 蔗糖（过高）':'0.3 g·mL⁻¹ 蔗糖'):'清水';
    setText('#plasMedium',med);
    setText('#plasFlowDir',st.dead?'无（细胞死亡）':(st.dir>0?'流出细胞（失水）':(st.dir<0?'流入细胞（吸水）':(st.medium==='sucrose'?'失水停止（维持分离）':(st.recovered?'动态平衡（已复原）':'动态平衡')))));
    setText('#plasVacuole',vac+'%');
    setText('#plasColor',st.p<0.08?'浅紫':(st.p<0.6?'逐渐加深':'深紫'));
    setText('#plasConcVal','相对 '+concRel+'%');
    var proto=st.p<0.02?'紧贴细胞壁':(st.dead?'与细胞壁分离（已死亡）':(st.animating&&st.dir>0?'正在分离':(st.animating&&st.dir<0?'正在复原':(st.p>0.85?'与细胞壁分离':'分离中'))));
    setText('#plasProto',proto);
    setText('#plasAlive',st.dead?'死亡（失水过度）':'正常（具活性）');
    var si=statusInfo();
    pill('#plasStatus',si.pill,si.bad);
    setText('#plasHint',hintText());

    var active=1, done=1;
    if(st.dead){ active=3; done=3; }
    else if(st.recovered){ active=-1; done=6; }
    else if(st.animating && st.dir<0){ active=5; done=5; }
    else if(st.medium==='sucrose'){ active=3; done=3; }
    T.setFlow('plasFlow',active,done);

    var suc=$('#plasSucrose'), wat=$('#plasWater');
    if(suc){
      suc.textContent='滴加 '+st.conc.toFixed(1)+' g·mL⁻¹ 蔗糖（引流）';
      suc.disabled=st.animating || st.medium==='sucrose' || st.dead;
    }
    if(wat) wat.disabled=st.animating || st.medium!=='sucrose' || (st.dead && st.waterTried);
    setDisabled('#plasConcStd',st.animating || st.medium==='sucrose' || st.dead);
    setDisabled('#plasConcHigh',st.animating || st.medium==='sucrose' || st.dead);
    setPressed('#plasConcStd',st.conc<0.5);
    setPressed('#plasConcHigh',st.conc>=0.5);
    var pb=$('#plasPause');
    if(pb){ pb.textContent=st.paused?'继续动画':'暂停动画'; pb.setAttribute('aria-pressed',st.paused?'true':'false'); }
    setDisabled('#plasSave',st.log.length===0);
    setDisabled('#plasCsv',st.log.length===0);
  }

  function renderLog(){
    var tb=$('#plasRows'); if(!tb) return;
    if(!st.log.length){
      tb.innerHTML='<tr><td colspan="4" class="note">还没有记录：完成一次引流操作后会自动记入。</td></tr>';
    }else{
      tb.innerHTML=st.log.map(function(r){
        return '<tr><td>'+r.n+'</td><td>'+esc(r.stage)+'</td><td>'+esc(r.observe)+'</td><td>'+esc(r.reason)+'</td></tr>';
      }).join('');
    }
    setText('#plasCount',st.log.length+' 条');
  }

  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  function pushLog(stage,observe,reason){
    st.log.push({n:st.log.length+1,stage:stage,observe:observe,reason:reason});
    renderLog();
  }

  function pulsePour(){
    if(!art) return;
    art.classList.remove('pouring');
    void art.offsetWidth;
    art.classList.add('pouring');
    setTimeout(function(){ art.classList.remove('pouring'); },920);
  }

  function ensureLoop(){if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    if(st.raf || !isShown()) return;
    st.lastTs=0;
    st.raf=requestAnimationFrame(tick);
  }

  function isShown(){
    return !!(view && view.style.display!=='none' && view.offsetParent!==null);
  }

  function update(dt){
    if(st.paused) return;
    st.t+=dt;
    if(!st.animating) return;
    st.trans+=dt/st.dur;
    if(st.trans>=1){
      st.trans=1;
      st.p=st.toP;
      st.animating=false;
      finishTransition();
    }else{
      st.p=st.fromP+(st.toP-st.fromP)*smooth(st.trans);
    }
  }

  function tick(ts){
    st.raf=0;
    if(!isShown()) return;
    if(!st.lastTs) st.lastTs=ts;
    var dt=Math.min(0.05,Math.max(0,(ts-st.lastTs)/1000));
    st.lastTs=ts;
    update(dt);
    draw();
    if(st.animating) sync();
    else if(!st.lastSync || ts-st.lastSync>280){ sync(); st.lastSync=ts; }
    if(isShown()) st.raf=requestAnimationFrame(tick);
  }

  function finishTransition(){
    if(st.dir>0){
      if(st.conc>=0.5){
        st.dead=true;
        st.medium='sucrose';
        pushLog('观察质壁分离','细胞过度失水：液泡急剧缩小、颜色深紫，原生质层与细胞壁分离','0.5 g·mL⁻¹ 蔗糖浓度过高，细胞失水过多死亡，原生质层失去选择透过性');
      }else{
        pushLog('观察质壁分离','液泡变小、紫色加深，原生质层与细胞壁分离','外界溶液浓度大于细胞液浓度，细胞渗透失水；原生质层相当于半透膜');
      }
    }else if(st.dir<0){
      st.recovered=true;
      pushLog('观察质壁分离复原','液泡变大、紫色变浅，原生质层重新紧贴细胞壁','清水浓度小于细胞液浓度，细胞渗透吸水；原生质层具有选择透过性');
    }
    st.dir=0;
    sync();
  }

  function addSucrose(){
    if(st.animating || st.medium==='sucrose' || st.dead) return;
    st.recovered=false;
    st.medium='sucrose';
    st.fromP=st.p;
    st.toP=1;
    st.trans=0;
    st.dir=1;
    st.animating=true;
    st.paused=false;
    st.dur=DUR_SUCROSE[st.conc]||5.0;
    pulsePour();
    pushLog('引流加蔗糖','滴加 '+st.conc.toFixed(1)+' g·mL⁻¹ 蔗糖溶液，吸水纸从另一侧吸引','引流法更换盖玻片下的液体；外界浓度高于细胞液，水分子净流出');
    sync();
    ensureLoop();
  }

  function addWater(){
    if(st.animating || st.medium!=='sucrose') return;
    if(st.dead){
      st.waterTried=true;
      st.medium='water';
      pushLog('引流加清水','不能发生质壁分离复原：原生质层仍与细胞壁分离，细胞已死亡','细胞死亡后原生质层失去选择透过性，不能通过渗透吸水恢复');
      sync();
      return;
    }
    if(st.p<0.99) return;
    st.medium='water';
    st.recovered=false;
    st.fromP=st.p;
    st.toP=0;
    st.trans=0;
    st.dir=-1;
    st.animating=true;
    st.paused=false;
    st.dur=DUR_WATER[st.conc]||4.6;
    pulsePour();
    pushLog('引流加清水','滴加清水并用吸水纸引流，重复 2～3 次','外界浓度低于细胞液，水分子净流入；原生质层具选择透过性');
    sync();
    ensureLoop();
  }

  function setConc(v){
    if(st.animating || st.medium==='sucrose' || st.dead) return;
    st.conc=v>=0.5?0.5:0.3;
    if(st.p===0){ st.recovered=false; st.dir=0; st.trans=0; }
    sync();
  }

  function reset(){
    clearDemo();
    st.p=0; st.fromP=0; st.toP=0; st.trans=0; st.dur=0;
    st.animating=false; st.paused=false; st.dir=0;
    st.medium='water'; st.conc=0.3; st.dead=false; st.waterTried=false; st.recovered=false;
    st.t=0; st.log=[];
    renderLog();
    sync();
    draw();
    ensureLoop();
  }

  function exportCsv(){
    if(!st.log.length) return;
    var lines=['序号,阶段,观察现象,本质解释'];
    st.log.forEach(function(r){
      lines.push([r.n,r.stage,r.observe,r.reason].map(function(v){ return '"'+String(v).replace(/"/g,'""')+'"'; }).join(','));
    });
    T.downloadCsv('质壁分离与复原_操作记录.csv',lines);
  }

  function save(){
    if(!st.log.length) return;
    var vac=Math.round((1-0.42*st.p)*(1-0.46*st.p)*100);
    var tail=st.dead?'细胞死亡，不能复原':(st.recovered?'质壁分离后已复原':'末态：'+statusInfo().pill);
    var summary=st.conc.toFixed(1)+' g·mL⁻¹ 蔗糖引流；'+tail+'；液泡相对体积 '+vac+'%；日志 '+st.log.length+' 条';
    if(window.LabNotebook) window.LabNotebook.add({lab:'生物',experiment:'探究植物细胞的吸水和失水（质壁分离与复原）',summary:summary});
    var btn=$('#plasSave');
    if(btn){ btn.textContent='已保存 ✓'; setTimeout(function(){ btn.textContent='保存到记录本'; },1600); }
  }

  function demo(){
    clearDemo();
    reset();
    demoTimers.push(setTimeout(addSucrose,240));
    demoTimers.push(setTimeout(addWater,240+5550));
  }

  function onShow(){
    draw();
    sync();
    ensureLoop();
  }

  $('#plasSucrose').addEventListener('click',function(){ clearDemo(); addSucrose(); });
  $('#plasWater').addEventListener('click',function(){ clearDemo(); addWater(); });
  $('#plasReset').addEventListener('click',function(){ reset(); });
  $('#plasConcStd').addEventListener('click',function(){ setConc(0.3); });
  $('#plasConcHigh').addEventListener('click',function(){ setConc(0.5); });
  $('#plasPause').addEventListener('click',function(){ st.paused=!st.paused; sync(); ensureLoop(); });
  $('#plasSave').addEventListener('click',save);
  $('#plasCsv').addEventListener('click',exportCsv);
  window.addEventListener('resize',function(){ if(isShown()) draw(); });

  window.BioPlasmolysis={
    draw:draw,
    reset:reset,
    demo:demo,
    onShow:onShow,
    state:function(){ return {p:st.p,medium:st.medium,conc:st.conc,dead:st.dead,animating:st.animating,paused:st.paused,recovered:st.recovered,dir:st.dir,log:st.log.slice()}; },
    /* 供统一内核切片写回已稳定的演示状态（只加钩子，不改既有交互） */
    applyState:function(next){
      if(!next) return;
      clearDemo();
      st.p=+next.p||0; st.medium=next.medium==='sucrose'?'sucrose':'water'; st.conc=+next.conc||0.3; st.dead=!!next.dead; st.recovered=!!next.recovered;
      st.fromP=st.p; st.toP=st.p; st.trans=1; st.dir=0; st.animating=false; st.paused=false;
      sync(); draw();
    }
  };

  renderLog();
  sync();
  draw();
  if(isShown()) ensureLoop();
})();