(function(){
  'use strict';
  var view=document.getElementById('bio-transport');
  var cv=document.getElementById('transCanvas');
  if(!view || !cv || !window.LabTools) return;
  var T=window.LabTools, $=T.$, ctx=cv.getContext('2d');
  var MODES={
    free:{name:'自由扩散',particle:'O₂ / CO₂ / 甘油',color:'#6fb7ff',needsCarrier:false,needsAtp:false,tag:'顺浓度梯度 · 不需转运蛋白 · 不耗能'},
    facilitated:{name:'协助扩散',particle:'葡萄糖 / K⁺（转运蛋白）',color:'#4ecb8f',needsCarrier:true,needsAtp:false,tag:'顺浓度梯度 · 需转运蛋白 · 不耗能'},
    active:{name:'主动运输',particle:'K⁺ / 氨基酸',color:'#f5a65b',needsCarrier:true,needsAtp:true,tag:'逆浓度梯度 · 需载体蛋白 · 消耗 ATP'}
  };
  var PRESETS={
    free:{out:8,in:2,carriers:0,atp:false},
    facilitated:{out:8,in:2,carriers:6,atp:false},
    active:{out:2,in:8,carriers:6,atp:true}
  };
  var st={mode:'free',out:8,in:2,carriers:0,atp:false,t:0,paused:false,log:[],raf:0,lastTs:0,lastSync:0};
  var demoTimers=[];
  var TONES={ok:'ok',warn:'warn',bad:'bad',info:''};

  function clamp(v,a,b){ return v<a?a:v>b?b:v; }
  function round2(v){ return Math.round(v*100)/100; }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function byId(id){ return document.getElementById(id); }
  function setText(id,v){ var el=byId(id); if(el && el.textContent!==v) el.textContent=v; }
  function pill(id,text,tone){
    var el=byId(id); if(!el) return; if(el.textContent!==text) el.textContent=text;
    el.classList.toggle('ok',tone==='ok'); el.classList.toggle('bad',tone==='bad'); el.classList.toggle('warn',tone==='warn');
  }
  function clearDemo(){ demoTimers.forEach(function(id){ clearTimeout(id); }); demoTimers=[]; }
  function isShown(){ return !!(view && view.style.display!=='none' && view.offsetParent!==null); }

  function directionOf(){
    if(st.mode==='active') return (st.atp && st.carriers>0) ? 'in' : 'none';
    if(st.out>st.in) return 'in';
    if(st.out<st.in) return 'out';
    return 'none';
  }
  function result(){
    var delta=Math.abs(st.out-st.in);
    var dir=directionOf();
    var rate=0, vmax=null, saturated=false, energy=false, carrierUsed=0, limit='', level='', hint='';
    if(st.mode==='free'){
      rate=round2(delta*0.85);
      limit=delta===0?'浓度差为 0':'浓度差';
      saturated=false;
      if(delta===0){ level='info'; hint='膜两侧浓度相等：净运输为 0，处于动态平衡；改变任一浓度即可观察净移动方向。'; }
      else { level='ok'; hint='自由扩散：物质从高浓度一侧向低浓度一侧净移动，直接穿过磷脂双分子层，不需要转运蛋白，不消耗 ATP；速率随浓度差增大而增大，无饱和点。'; }
    }else if(st.mode==='facilitated'){
      carrierUsed=st.carriers;
      if(st.carriers<=0){
        rate=0; limit='无转运蛋白'; saturated=false; level='bad';
        hint='错误操作：转运蛋白数量为 0 → 过程性后果：协助扩散停止，物质无法顺浓度梯度跨膜 → 纠正：补充转运蛋白（载体蛋白或通道蛋白）。';
      }else if(delta===0){
        rate=0; vmax=round2(st.carriers*1.15); limit='浓度差为 0'; level='info';
        hint='膜两侧浓度相等：净运输为 0；即使有转运蛋白，没有浓度差也不会发生净扩散。';
      }else{
        vmax=round2(st.carriers*1.15);
        var factor=delta/(1+delta);
        rate=round2(vmax*factor);
        saturated=rate>=vmax*0.85;
        limit=saturated?'转运蛋白接近饱和':'浓度差与转运蛋白';
        level='ok';
        hint=saturated?'协助扩散：顺浓度梯度、需转运蛋白、不耗能；继续增大浓度差，速率几乎不再增大——受转运蛋白数量限制。':'协助扩散：顺浓度梯度、需转运蛋白、不耗能；速率随浓度差增大而增大，但受转运蛋白数量限制，会出现饱和。';
      }
    }else{
      energy=st.atp;
      carrierUsed=st.carriers;
      if(!st.atp){
        rate=0; limit='无 ATP 供能'; level='bad';
        hint='错误操作：切断 ATP 供能 → 过程性后果：主动运输停止，不能逆浓度梯度运输，膜内外浓度差无法维持 → 纠正：恢复 ATP 供能。';
      }else if(st.carriers<=0){
        rate=0; limit='无转运蛋白'; level='bad';
        hint='错误操作：转运蛋白（载体蛋白）数量为 0 → 过程性后果：即使 ATP 充足，物质也无法逆浓度梯度跨膜 → 纠正：补充载体蛋白。';
      }else if(st.out>=st.in){
        rate=round2(st.carriers*0.75); saturated=true; limit='载体蛋白与 ATP';
        level='warn';
        hint='当前膜外浓度不低于膜内，未体现逆浓度梯度；把膜外浓度调低、膜内浓度调高，才能观察主动运输“逆浓度梯度、耗 ATP”的典型情境。';
      }else{
        rate=round2(st.carriers*0.75); saturated=true; limit='载体蛋白与 ATP';
        level='ok';
        hint='主动运输：逆浓度梯度，需要载体蛋白，消耗 ATP；速率受载体蛋白数量与能量供应限制。';
      }
    }
    return {mode:st.mode,out:st.out,in:st.in,delta:round2(delta),carriers:st.carriers,atp:st.atp,dir:dir,rate:rate,vmax:vmax,saturated:saturated,energy:energy,carrierUsed:carrierUsed,limit:limit,level:level,hint:hint};
  }
  function dirText(dir){
    if(dir==='in') return '膜外 → 膜内';
    if(dir==='out') return '膜内 → 膜外';
    return '无净运输';
  }
  function modeName(k){ return (MODES[k]||MODES.free).name; }

  function renderLog(){
    var tb=byId('transRows'); if(!tb) return;
    if(!st.log.length){
      tb.innerHTML='<tr><td colspan="5" class="note">还没有读数记录：调整参数后点击“记录当前读数”，或点“自动演示”。</td></tr>';
      setText('transCount','0 条');
      byId('transSave').disabled=true; byId('transCsv').disabled=true;
      return;
    }
    tb.innerHTML=st.log.map(function(r,i){
      return '<tr><td>'+(i+1)+'</td><td>'+esc(r.cond)+'</td><td>'+esc(r.dir)+'</td><td>'+esc(r.rate)+'</td><td>'+esc(r.note)+'</td></tr>';
    }).join('');
    setText('transCount',st.log.length+' 条');
    byId('transSave').disabled=false; byId('transCsv').disabled=false;
  }
  function snapshot(tag){
    var r=result();
    return {
      tag:tag||'手动记录',
      cond:r.mode==='free'?('自由扩散 · 外 '+r.out.toFixed(1)+' / 内 '+r.in.toFixed(1)):(modeName(r.mode)+' · 外 '+r.out.toFixed(1)+' / 内 '+r.in.toFixed(1)+' · 转运蛋白 '+r.carriers+(r.mode==='active'?(' · ATP '+(r.atp?'开':'关')):'')),
      dir:dirText(r.dir),
      rate:r.rate.toFixed(2)+' a.u.',
      note:r.hint
    };
  }
  function record(tag){
    var row=snapshot(tag);
    st.log.push(row);
    if(st.log.length>24) st.log.shift();
    renderLog();
    toast('已记录当前读数');
    return row;
  }
  function toast(msg){
    var el=byId('transToast'); if(!el) return;
    el.textContent=msg; el.classList.add('show');
    clearTimeout(toast._t);
    toast._t=setTimeout(function(){ el.classList.remove('show'); },1600);
  }
  function save(){
    if(!st.log.length){ toast('先记录至少一条读数'); return; }
    var last=st.log[st.log.length-1];
    if(window.LabNotebook) window.LabNotebook.add({lab:'生物',experiment:'跨膜运输实验台',summary:st.log.length+' 条读数；末条 '+last.cond+'；'+last.dir+'；速率 '+last.rate});
    toast('已保存到记录本');
  }
  function exportCsv(){
    if(!st.log.length){ toast('先记录至少一条读数'); return; }
    var lines=['序号,记录方式,条件,净运输方向,相对速率(a.u.),结论与依据'];
    st.log.forEach(function(r,i){ lines.push([i+1,r.tag,r.cond,r.dir,r.rate,r.note].map(function(x){ return '"'+String(x).replace(/"/g,'""')+'"'; }).join(',')); });
    T.downloadCsv('跨膜运输实验台-读数记录.csv',lines);
    toast('已导出 CSV');
  }

  function syncControls(){
    var out=byId('transOut'), inn=byId('transIn'), car=byId('transCarriers'), atp=byId('transAtp');
    if(out) out.value=String(st.out);
    if(inn) inn.value=String(st.in);
    if(car){ car.value=String(st.carriers); car.disabled=st.mode==='free'; }
    if(atp){
      atp.disabled=st.mode!=='active';
      atp.setAttribute('aria-pressed',st.atp?'true':'false');
      atp.textContent=st.atp?'ATP 供能：开':'ATP 供能：关';
      atp.classList.toggle('on',st.atp&&st.mode==='active');
    }
    setText('transOutVal',st.out.toFixed(1));
    setText('transInVal',st.in.toFixed(1));
    setText('transCarriersVal',st.mode==='free'?'不需要':String(st.carriers));
    setText('transOutTag',st.out>st.in?'高浓度侧':'');
    setText('transInTag',st.out<st.in?'高浓度侧':'');
    Array.prototype.forEach.call(document.querySelectorAll('[data-trans-mode]'),function(btn){
      var on=btn.getAttribute('data-trans-mode')===st.mode;
      btn.classList.toggle('on',on); btn.setAttribute('aria-pressed',on?'true':'false');
    });
    setText('transModeLine',(MODES[st.mode]||MODES.free).name+'：'+(MODES[st.mode]||MODES.free).tag);
    setText('transModel',(MODES[st.mode]||MODES.free).particle);
  }
  function sync(){
    var r=result();
    setText('transMode',modeName(r.mode));
    setText('transDir',dirText(r.dir));
    setText('transRate',r.rate.toFixed(2)+' a.u.');
    setText('transSat',r.mode==='free'?'否（不饱和）':(r.saturated?'是 · 受转运蛋白限制':'否'));
    setText('transEnergy',r.mode==='active'?(r.atp?'消耗 ATP（开）':'无 ATP（关）'):'不消耗 ATP');
    setText('transDelta','ΔC = '+r.delta.toFixed(1)+'（外 '+r.out.toFixed(1)+' / 内 '+r.in.toFixed(1)+'）');
    setText('transLimit',r.limit);
    pill('transStatus',r.level==='bad'?'操作后果 · 运输停止':(r.level==='warn'?'注意 · 情境不典型':(r.level==='ok'?'运输进行中':'平衡状态')),Ton(r.level));
    setText('transHint',r.hint);
    setText('transConsequence',r.hint);
    var cons=byId('transConsequence');
    if(cons){ cons.classList.toggle('bad',r.level==='bad'); cons.classList.toggle('warn',r.level==='warn'); cons.classList.toggle('ok',r.level==='ok'); }
  }
  function Ton(level){ return level==='bad'?'bad':(level==='warn'?'warn':(level==='ok'?'ok':'')); }

  function applyPreset(mode){
    var m=PRESETS[mode]||PRESETS.free;
    st.mode=mode; st.out=m.out; st.in=m.in; st.carriers=m.carriers; st.atp=m.atp;
    syncControls(); sync();
  }
  function setMode(mode){
    if(!MODES[mode]) return;
    clearDemo();
    applyPreset(mode);
    draw();
  }
  function setParam(name,val){
    clearDemo();
    if(name==='out') st.out=clamp(Number(val)||0,0,10);
    else if(name==='in') st.in=clamp(Number(val)||0,0,10);
    else if(name==='carriers') st.carriers=clamp(Math.round(Number(val)||0),0,12);
    else if(name==='atp') st.atp=!!val;
    syncControls(); sync(); draw();
  }
  function reset(){
    clearDemo();
    st.out=PRESETS.free.out; st.in=PRESETS.free.in; st.carriers=PRESETS.free.carriers; st.atp=PRESETS.free.atp;
    st.mode='free'; st.t=0; st.paused=false; st.log=[];
    var p=byId('transPause'); if(p){ p.setAttribute('aria-pressed','false'); p.textContent='暂停动画'; }
    syncControls(); renderLog(); sync(); draw();
  }
  function demo(){
    clearDemo(); reset();
    demoTimers.push(setTimeout(function(){ applyPreset('free'); record('自动演示'); toast('自由扩散：顺浓度梯度，速率随浓度差增大'); },220));
    demoTimers.push(setTimeout(function(){ applyPreset('facilitated'); record('自动演示'); toast('协助扩散：需转运蛋白，不耗能，可饱和'); },2400));
    demoTimers.push(setTimeout(function(){ applyPreset('active'); record('自动演示'); toast('主动运输：逆浓度梯度，需载体蛋白和 ATP'); },4600));
    demoTimers.push(setTimeout(function(){ st.atp=false; syncControls(); sync(); record('错误对照'); toast('切断 ATP：主动运输停止'); },6800));
    demoTimers.push(setTimeout(function(){ st.atp=true; syncControls(); sync(); record('纠正'); toast('恢复 ATP 供能：主动运输恢复'); },8600));
  }
  function onShow(){ draw(); sync(); ensureLoop(); }

  function rr(c,x,y,w,h,r){
    r=Math.min(r,w/2,h/2);
    c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
  }
  function labelPill(c,x,y,text,bg,fg,align,size){
    c.save(); c.font='700 '+(size||12)+'px "Segoe UI","Microsoft YaHei",sans-serif';
    var tw=c.measureText(text).width, padX=9, h=(size||12)+12, w=tw+padX*2, lx=x;
    if(align==='center') lx=x-w/2; else if(align==='right') lx=x-w;
    c.fillStyle=bg; rr(c,lx,y,w,h,h/2); c.fill();
    c.fillStyle=fg; c.textAlign='left'; c.textBaseline='middle'; c.fillText(text,lx+padX,y+h/2+0.5); c.restore();
    return w;
  }
  function hash(i){ var x=Math.sin(i*127.1+311.7)*43758.5453; return x-Math.floor(x); }
  function drawParticle(c,x,y,r,color,alpha,glyph){
    c.save(); c.globalAlpha=alpha==null?1:alpha;
    var g=c.createRadialGradient(x-r*0.3,y-r*0.3,r*0.2,x,y,r);
    g.addColorStop(0,'#f8fbff'); g.addColorStop(0.35,color); g.addColorStop(1,color);
    c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
    c.strokeStyle='rgba(8,14,22,0.45)'; c.lineWidth=1; c.stroke();
    if(glyph){ c.fillStyle='#08101a'; c.font='800 '+Math.round(r*0.95)+'px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(glyph,x,y+0.5); }
    c.restore();
  }
  function drawCarrier(c,x,y,w,h,mode,active){
    c.save();
    var col=mode==='active'?'rgba(245,166,91,':'rgba(78,203,143,';
    c.fillStyle=col+(active?'0.92)':'0.42)');
    rr(c,x-w/2,y-h/2,w,h,Math.min(12,w*0.32)); c.fill();
    c.strokeStyle=col+'0.95)'; c.lineWidth=1.4; c.stroke();
    c.fillStyle='rgba(8,14,22,0.7)';
    rr(c,x-w*0.2,y-h*0.28,w*0.4,h*0.56,w*0.16); c.fill();
    if(mode==='active'){
      c.fillStyle=active?'#ffe1a6':'#7d93ab';
      c.font='800 '+(w<34?8:9)+'px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='center'; c.textBaseline='middle';
      c.fillText('ATP',x,y+h/2-9);
    }
    c.restore();
  }
  function drawMembrane(c,x0,x1,my,mt,mode,carriers,atp){
    var w=x1-x0, n=Math.max(10,Math.floor(w/34));
    c.save();
    var g=c.createLinearGradient(0,my-mt/2,0,my+mt/2);
    g.addColorStop(0,'rgba(34,52,74,0.96)'); g.addColorStop(0.5,'rgba(15,25,39,0.96)'); g.addColorStop(1,'rgba(34,52,74,0.96)');
    c.fillStyle=g; c.fillRect(x0,my-mt/2,w,mt);
    c.strokeStyle='rgba(126,170,214,0.35)'; c.lineWidth=1; c.beginPath(); c.moveTo(x0,my-mt/2); c.lineTo(x1,my-mt/2); c.moveTo(x0,my+mt/2); c.lineTo(x1,my+mt/2); c.stroke();
    for(var i=0;i<n;i++){
      var x=x0+(i+0.5)*w/n;
      c.fillStyle=mode==='free'?'rgba(111,183,255,0.75)':'rgba(160,190,220,0.5)';
      c.beginPath(); c.arc(x,my-mt/2+9,4.1,0,Math.PI*2); c.fill();
      c.beginPath(); c.arc(x,my+mt/2-9,4.1,0,Math.PI*2); c.fill();
      c.strokeStyle='rgba(150,185,220,0.38)'; c.lineWidth=1.2; c.beginPath();
      c.moveTo(x,my-mt/2+14); c.lineTo(x,my-4); c.moveTo(x,my+mt/2-14); c.lineTo(x,my+4); c.stroke();
    }
    if(mode!=='free' && carriers>0){
      var show=Math.min(carriers,8);
      for(var k=0;k<show;k++){
        var cx=x0+w*(k+0.5)/show;
        drawCarrier(c,cx,my,26,mt+14,mode,mode!=='active'||atp);
      }
      if(carriers>8){ c.fillStyle='#c9d8e8'; c.font='600 10.5px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='left'; c.fillText('+'+(carriers-8),x1-18,my-mt/2-8); }
    }
    c.restore();
  }
  function drawChart(c,x,y,w,h,r){
    if(w<160||h<120) return;
    c.save();
    c.fillStyle='rgba(9,15,23,0.78)'; rr(c,x,y,w,h,14); c.fill();
    c.strokeStyle='rgba(140,180,220,0.22)'; c.lineWidth=1; c.stroke();
    c.fillStyle='#c9d8e8'; c.font='700 12px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='left'; c.textBaseline='middle';
    c.fillText('相对速率 – 浓度差 ΔC',x+12,y+17);
    var px=x+34, py=y+32, pw=w-48, ph=h-58, yMax=10;
    c.strokeStyle='rgba(160,190,220,0.32)'; c.lineWidth=1.1;
    c.beginPath(); c.moveTo(px,py); c.lineTo(px,py+ph); c.lineTo(px+pw,py+ph); c.stroke();
    c.fillStyle='#7d93ab'; c.font='500 10px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='center';
    c.fillText('0',px,py+ph+12); c.fillText('5',px+pw/2,py+ph+12); c.fillText('10',px+pw,py+ph+12);
    c.save(); c.translate(x+12,py+ph/2); c.rotate(-Math.PI/2); c.textAlign='center'; c.fillText('v / a.u.',0,0); c.restore();
    var modeCol=(MODES[r.mode]||MODES.free).color;
    c.strokeStyle='rgba(160,190,220,0.5)'; c.setLineDash([4,4]); c.beginPath();
    for(var i=0;i<=40;i++){ var d=i/4; var vr=Math.min(10,d*0.85); var X=px+pw*d/10, Y=py+ph-vr/10*ph; if(i===0) c.moveTo(X,Y); else c.lineTo(X,Y); }
    c.stroke(); c.setLineDash([]);
    if(r.mode!=='free' && r.carriers>0){
      var vmax=r.mode==='active'?r.carriers*0.75:r.carriers*1.15;
      vmax=Math.min(10,vmax);
      c.strokeStyle=modeCol; c.lineWidth=2.4; c.beginPath();
      for(var j=0;j<=60;j++){ var dj=j/6; var vj=r.mode==='active'?vmax:(vmax*dj/(1+dj)); var XX=px+pw*dj/10, YY=py+ph-Math.min(vmax,vj)/10*ph; if(j===0) c.moveTo(XX,YY); else c.lineTo(XX,YY); }
      c.stroke();
    }
    var curX=px+pw*r.delta/10, curY=py+ph-Math.min(10,r.rate)/10*ph;
    c.fillStyle=modeCol; c.beginPath(); c.arc(curX,curY,4.6,0,Math.PI*2); c.fill();
    c.strokeStyle='rgba(8,14,22,0.9)'; c.lineWidth=1.4; c.stroke();
    c.fillStyle='#8fa6c0'; c.font='500 10px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='left';
    c.fillText(r.mode==='free'?'虚线：自由扩散（线性）':'实线：'+modeName(r.mode)+'（饱和）',x+12,y+h-10);
    c.restore();
  }

  function draw(){
    var dims=T.fitCanvas(cv); var w=dims.w, h=dims.h;
    if(w<10||h<10) return;
    var r=result();
    var c=ctx;
    c.clearRect(0,0,w,h);
    var bg=c.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,'#0b1420'); bg.addColorStop(0.5,'#0e1928'); bg.addColorStop(1,'#0a121d');
    c.fillStyle=bg; c.fillRect(0,0,w,h);
    var small=w<680;
    var my=h*0.5, mt=small?56:68;
    var x0=22, x1=small?w-22:w-252;
    var outsideTop=42, outsideBot=my-mt/2-16, insideTop=my+mt/2+16, insideBot=h-38;

    c.save();
    c.fillStyle='rgba(20,48,78,0.35)'; rr(c,x0,28,x1-x0,my-mt/2-38,14); c.fill();
    c.fillStyle='rgba(28,54,46,0.32)'; rr(c,x0,my+mt/2+12,x1-x0,h-(my+mt/2)-30,14); c.fill();
    c.strokeStyle='rgba(111,183,255,0.22)'; c.lineWidth=1; rr(c,x0,28,x1-x0,my-mt/2-38,14); c.stroke();
    c.strokeStyle='rgba(78,203,143,0.22)'; rr(c,x0,my+mt/2+12,x1-x0,h-(my+mt/2)-30,14); c.stroke();

    c.fillStyle='#9ad6ff'; c.font='700 13px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='left'; c.textBaseline='middle';
    c.fillText('膜外（细胞外液）',x0+12,30);
    c.fillStyle='#9be7c4'; c.fillText('膜内（细胞质基质）',x0+12,my+mt/2+26);
    labelPill(c,x1-10,24,'浓度 '+st.out.toFixed(1),'rgba(12,24,40,0.86)','#cfe8ff','right',11);
    labelPill(c,x1-10,my+mt/2+17,'浓度 '+st.in.toFixed(1),'rgba(12,32,27,0.86)','#c9f5df','right',11);

    var col=(MODES[st.mode]||MODES.free).color;
    var countOut=Math.min(18,Math.round(st.out*1.7)+2);
    var countIn=Math.min(18,Math.round(st.in*1.7)+2);
    var i2;
    for(i2=0;i2<countOut;i2++){
      var ox=x0+14+hash(i2+1)*(x1-x0-28);
      var oy=outsideTop+8+hash(i2+31)*Math.max(10,(outsideBot-outsideTop-14));
      ox+=Math.sin(st.t*0.7+i2*1.7)*5; oy+=Math.cos(st.t*0.5+i2)*3.5;
      drawParticle(c,clamp(ox,x0+10,x1-10),clamp(oy,outsideTop,outsideBot),small?5.4:6.4,st.mode==='active'?'#f5a65b':col,0.92,st.mode==='free'?'':null);
    }
    for(i2=0;i2<countIn;i2++){
      var ix=x0+14+hash(i2+90)*(x1-x0-28);
      var iy=insideTop+8+hash(i2+120)*Math.max(10,(insideBot-insideTop-14));
      ix+=Math.sin(st.t*0.66+i2*1.4)*5; iy+=Math.cos(st.t*0.48+i2)*3.5;
      drawParticle(c,clamp(ix,x0+10,x1-10),clamp(iy,insideTop,insideBot),small?5.4:6.4,st.mode==='active'?'#f5a65b':col,0.92,null);
    }

    drawMembrane(c,x0,x1,my,mt,st.mode,st.carriers,st.atp);

    if(r.dir!=='none' && r.rate>0){
      var speed=0.24+r.rate*0.055;
      var ph=(st.t*speed)%1;
      for(var k=0;k<2;k++){
        var p=(ph+k*0.5)%1;
        var startY=r.dir==='in'?outsideTop+14:insideBot-14;
        var endY=r.dir==='in'?insideBot-14:outsideTop+14;
        var yy=startY+(endY-startY)*p;
        var px=x0+(x1-x0)*(0.5+(k?0.12:-0.12));
        if(st.mode==='free') px=x0+(x1-x0)*(0.34+0.32*p);
        if(st.mode!=='free' && st.carriers>0){
          var carriersShown=Math.min(st.carriers,8);
          var ci=Math.floor((k+0.5)*carriersShown/2)%carriersShown;
          px=x0+(x1-x0)*(ci+0.5)/carriersShown;
        }
        drawParticle(c,px,yy,7.4,st.mode==='active'?'#ffd08a':col,0.98,null);
        c.save(); c.strokeStyle=st.mode==='active'?'rgba(255,208,138,0.5)':'rgba(160,220,255,0.4)'; c.lineWidth=2; c.lineCap='round';
        c.beginPath(); c.moveTo(px,yy-11); c.lineTo(px,yy+11); c.stroke(); c.restore();
      }
    }

    if(st.mode==='active'){
      for(var a=0;a<3;a++){
        var ax=x1-30-a*30, ay=my+mt/2+24+Math.sin(st.t*2+a)*2;
        c.save(); c.globalAlpha=st.atp?0.95:0.32;
        c.fillStyle=st.atp?'#f5a65b':'#6f7f93'; c.beginPath();
        c.arc(ax,ay,11,0,Math.PI*2); c.fill();
        c.fillStyle='#08101a'; c.font='800 8px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('ATP',ax,ay+0.5);
        if(!st.atp){ c.strokeStyle='#ffb3b3'; c.lineWidth=2; c.beginPath(); c.moveTo(ax-8,ay-8); c.lineTo(ax+8,ay+8); c.stroke(); }
        c.restore();
      }
      c.fillStyle=st.atp?'#ffe1a6':'#ffb3b3'; c.font='700 12px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='right'; c.textBaseline='middle';
      c.fillText(st.atp?'ATP 供能：开':'ATP 供能：关',x1-12,my+mt/2+52);
    }else{
      c.fillStyle='#8fa6c0'; c.font='600 11.5px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='right'; c.textBaseline='middle';
      c.fillText(st.mode==='free'?'不经过转运蛋白':'需要转运蛋白',x1-12,my+mt/2+53);
    }

    var statusText='', statusBg='rgba(16,26,40,0.88)', statusFg='#c9d8e8';
    if(r.level==='bad'){ statusText=modeName(st.mode)+' · 运输停止'; statusBg='rgba(40,16,20,0.92)'; statusFg='#ffb3b3'; }
    else if(r.level==='warn'){ statusText=modeName(st.mode)+' · 情境待调整'; statusBg='rgba(42,32,14,0.92)'; statusFg='#ffe1a6'; }
    else if(r.level==='ok'){ statusText=modeName(st.mode)+' · '+dirText(r.dir)+' · '+r.rate.toFixed(2)+' a.u.'; statusBg='rgba(14,32,27,0.92)'; statusFg='#9be7c4'; }
    else { statusText=modeName(st.mode)+' · 动态平衡'; }
    labelPill(c,x0+12,my-mt/2-36,statusText,statusBg,statusFg,'left',small?10.5:11.5);

    if(r.dir!=='none' && r.rate>0){
      var arrowX=x0+(x1-x0)*0.5, arrowY=r.dir==='in'?my+mt/2+18:my-mt/2-18;
      c.save(); c.strokeStyle=st.mode==='active'?'#f5a65b':'#6fb7ff'; c.fillStyle=st.mode==='active'?'#f5a65b':'#6fb7ff'; c.lineWidth=3; c.lineCap='round';
      c.beginPath(); c.moveTo(arrowX-24,arrowY); c.lineTo(arrowX+24,arrowY); c.stroke();
      c.beginPath(); if(r.dir==='in'){ c.moveTo(arrowX+24,arrowY); c.lineTo(arrowX+13,arrowY-7); c.lineTo(arrowX+13,arrowY+7); } else { c.moveTo(arrowX-24,arrowY); c.lineTo(arrowX-13,arrowY-7); c.lineTo(arrowX-13,arrowY+7); } c.closePath(); c.fill(); c.restore();
    }

    if(!small) drawChart(c,w-236,64,214,220,r);
    else if(w>=420){
      c.save(); c.fillStyle='rgba(9,15,23,0.72)'; rr(c,x0,h-28,x1-x0,20,8); c.fill();
      c.fillStyle='#9fb7cf'; c.font='600 10.5px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='center'; c.textBaseline='middle';
      c.fillText('速率 '+r.rate.toFixed(2)+' a.u. · '+r.limit+' · '+(r.saturated?'饱和/受限':'不饱和'),(x0+x1)/2,h-17.5); c.restore();
    }

    c.save(); c.textAlign='center'; c.textBaseline='middle'; c.font='500 10.5px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#7d93ab';
    c.fillText('相对速率 a.u. 为高中教学示意，不代表真实通量；粒子数按浓度大致示意，跨膜方向以净运输为准',w/2,h-9);
    c.restore();
    c.restore();
  }

  function ensureLoop(){if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    if(st.raf || !isShown()) return;
    st.lastTs=0; st.raf=requestAnimationFrame(tick);
  }
  function tick(ts){
    st.raf=0;
    if(!isShown()) return;
    if(!st.lastTs) st.lastTs=ts;
    var dt=Math.min(0.05,Math.max(0,(ts-st.lastTs)/1000));
    st.lastTs=ts;
    if(!st.paused) st.t+=dt;
    draw();
    if(!st.lastSync || ts-st.lastSync>300){ sync(); st.lastSync=ts; }
    if(isShown()) st.raf=requestAnimationFrame(tick);
  }
  window.addEventListener('resize',function(){ if(isShown()) draw(); });

  document.querySelectorAll('[data-trans-mode]').forEach(function(btn){
    btn.addEventListener('click',function(){ setMode(btn.getAttribute('data-trans-mode')); });
  });
  var outEl=byId('transOut'), inEl=byId('transIn'), carEl=byId('transCarriers'), atpEl=byId('transAtp');
  if(outEl) outEl.addEventListener('input',function(){ st.out=clamp(Number(outEl.value)||0,0,10); syncControls(); sync(); draw(); });
  if(inEl) inEl.addEventListener('input',function(){ st.in=clamp(Number(inEl.value)||0,0,10); syncControls(); sync(); draw(); });
  if(carEl) carEl.addEventListener('input',function(){ st.carriers=clamp(Math.round(Number(carEl.value)||0),0,12); syncControls(); sync(); draw(); });
  if(atpEl) atpEl.addEventListener('click',function(){ if(st.mode!=='active') return; st.atp=!st.atp; syncControls(); sync(); draw(); });
  byId('transRecord').addEventListener('click',function(){ record('手动记录'); });
  byId('transDemo').addEventListener('click',function(){ demo(); });
  byId('transSave').addEventListener('click',save);
  byId('transCsv').addEventListener('click',exportCsv);
  byId('transReset').addEventListener('click',function(){ reset(); toast('已重置实验'); });
  var pauseEl=byId('transPause');
  if(pauseEl) pauseEl.addEventListener('click',function(){
    st.paused=!st.paused;
    pauseEl.setAttribute('aria-pressed',st.paused?'true':'false');
    pauseEl.textContent=st.paused?'继续动画':'暂停动画';
  });

  window.BioTransport={
    draw:draw,
    reset:reset,
    demo:demo,
    onShow:onShow,
    record:record,
    save:save,
    exportCsv:exportCsv,
    setMode:setMode,
    setParam:setParam,
    modes:function(){ return Object.keys(MODES); },
    mode:function(){ return st.mode; },
    result:result,
    state:function(){ return {mode:st.mode,out:st.out,in:st.in,carriers:st.carriers,atp:st.atp,paused:st.paused,t:st.t,log:st.log.slice(),result:result()}; }
  };

  syncControls(); renderLog(); sync(); draw();
  if(isShown()) ensureLoop();
})();