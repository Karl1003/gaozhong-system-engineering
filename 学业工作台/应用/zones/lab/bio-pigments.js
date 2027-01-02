(function(){
  'use strict';
  var view=document.getElementById('bio-pigments');
  var cv=document.getElementById('pigCanvas');
  if(!view || !cv || !window.LabTools) return;
  var T=window.LabTools, $=T.$, $$=T.$$, ctx=cv.getContext('2d');
  var art=$('#pigArt');
  var W=800, H=440;
  var DUR_GRIND=1.6, DUR_FILTER=1.5, DUR_DEV=6.0;
  var BANDS=[
    {id:'carotene',name:'胡萝卜素',en:'Carotene',detail:'橙黄色 · 最快 · 最窄',color:'#f0a13a',rf:0.88,half:4.2,chl:false},
    {id:'xanthophyll',name:'叶黄素',en:'Xanthophyll',detail:'黄色 · 溶解度次之',color:'#e6cf45',rf:0.62,half:6.2,chl:false},
    {id:'chlA',name:'叶绿素 a',en:'Chlorophyll a',detail:'蓝绿色 · 最宽（最多）',color:'#2c9a77',rf:0.45,half:10.4,chl:true},
    {id:'chlB',name:'叶绿素 b',en:'Chlorophyll b',detail:'黄绿色 · 扩散最慢',color:'#9ab63e',rf:0.32,half:8.4,chl:true}
  ];
  var st={phase:'idle',reagents:{sio2:false,caco3:false,ethanol:false},quality:null,missing:{si:false,ca:false},grindT:0,filterT:0,spots:0,p:0,paused:false,t:0,log:[],raf:0,lastTs:0,lastSync:0};
  var demoTimers=[];

  function clamp(v,a,b){ return v<a?a:v>b?b:v; }
  function smooth(t){ t=clamp(t,0,1); return t*t*(3-2*t); }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function clearDemo(){ demoTimers.forEach(function(id){ clearTimeout(id); }); demoTimers=[]; }
  function setText(id,v){ var el=$(id); if(el && el.textContent!==v) el.textContent=v; }
  function setDisabled(id,v){ var el=$(id); if(el) el.disabled=!!v; }
  function setPressed(id,v){ var el=$(id); if(el) el.setAttribute('aria-pressed',v?'true':'false'); }
  function pill(id,text,tone){
    var el=$(id); if(!el) return; if(el.textContent!==text) el.textContent=text;
    el.classList.toggle('bad',tone==='bad'); el.classList.toggle('ok',tone==='ok');
  }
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
  function labelPill(c,x,y,text,bg,fg,align,size){
    c.save();
    c.font='600 '+(size||12)+'px "Segoe UI","Microsoft YaHei",sans-serif';
    var tw=c.measureText(text).width, padX=9, h=(size||12)+12, w=tw+padX*2;
    var lx=x; if(align==='right') lx=x-w; else if(align==='center') lx=x-w/2;
    c.fillStyle=bg; roundRect(c,lx,y,w,h,h/2); c.fill();
    c.fillStyle=fg; c.textBaseline='middle'; c.textAlign='left';
    c.fillText(text,lx+padX,y+h/2+0.5);
    c.restore();
    return w;
  }
  function mix(a,b,t){ return [Math.round(a[0]+(b[0]-a[0])*t),Math.round(a[1]+(b[1]-a[1])*t),Math.round(a[2]+(b[2]-a[2])*t)]; }
  function extractRGB(){
    var c=[46,126,66];
    if(st.missing.ca) c=mix(c,[178,152,64],0.58);
    if(st.missing.si) c=mix(c,[156,182,132],0.40);
    return c;
  }
  function extractColor(alpha){
    var c=extractRGB();
    return 'rgba('+c[0]+','+c[1]+','+c[2]+','+(alpha!=null?alpha:(st.missing.si?0.74:0.95))+')';
  }
  function liquidLabel(){
    if(st.quality==null) return '—';
    if(st.missing.ca && st.missing.si) return '浅黄绿色（偏淡）';
    if(st.missing.ca) return '黄绿色（叶绿素被破坏）';
    if(st.missing.si) return '浅绿色（色素较少）';
    return '鲜绿色（提取良好）';
  }
  function grinded(){ return st.phase!=='idle' && st.phase!=='grinding'; }
  function filtered(){ return st.phase==='spot' || st.phase==='develop' || st.phase==='done'; }
  function stageIdx(){
    if(st.phase==='idle' || st.phase==='grinding') return 0;
    if(st.phase==='grind-done' || st.phase==='filtering') return 1;
    if(st.phase==='spot') return 2;
    return 3;
  }

  function drawChips(c){
    var items=[{k:'sio2',t:'SiO₂'},{k:'caco3',t:'CaCO₃'},{k:'ethanol',t:'无水乙醇'}];
    items.forEach(function(it,i){
      var x=26+i*80, y=68, on=st.reagents[it.k];
      c.fillStyle=on?'rgba(74,176,156,0.22)':'rgba(20,30,42,0.72)';
      c.strokeStyle=on?'rgba(104,214,190,0.85)':'rgba(130,160,190,0.32)';
      c.lineWidth=1.2;
      roundRect(c,x,y,74,24,12); c.fill(); c.stroke();
      c.beginPath(); c.arc(x+13,y+12,3.6,0,Math.PI*2);
      c.fillStyle=on?'#7fe3c9':'rgba(130,160,190,0.42)'; c.fill();
      c.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='left'; c.textBaseline='middle';
      c.fillStyle=on?'#e6fbf5':'#8da3bb'; c.fillText(it.t,x+22,y+12.6);
    });
  }
  function drawMortar(c){
    var cx=116, cy=190, batch=grinded()?1:(st.phase==='grinding'?smooth(st.grindT):0);
    c.save();
    c.fillStyle='rgba(188,214,236,0.14)'; c.strokeStyle='rgba(176,214,244,0.62)'; c.lineWidth=2;
    c.beginPath();
    c.moveTo(cx-66,cy-16);
    c.quadraticCurveTo(cx-62,cy+50,cx-26,cy+64);
    c.quadraticCurveTo(cx,cy+72,cx+26,cy+64);
    c.quadraticCurveTo(cx+62,cy+50,cx+66,cy-16);
    c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(cx,cy-16,66,15,0,0,Math.PI*2);
    c.fillStyle='rgba(24,36,50,0.88)'; c.fill(); c.stroke();
    if(batch>0.02){
      c.beginPath(); c.ellipse(cx,cy-13,50*batch,9.5*batch,0,0,Math.PI*2);
      c.fillStyle=extractColor(0.45+0.5*batch); c.fill();
      c.strokeStyle='rgba(255,255,255,0.18)'; c.lineWidth=1; c.stroke();
    }
    var ang=-0.62;
    if(st.phase==='grinding') ang+=-0.55+Math.sin(st.t*8.5)*0.42;
    var jx=st.phase==='grinding'?Math.sin(st.t*6.8)*8:0;
    c.translate(cx+jx,cy-12); c.rotate(ang);
    var pg=c.createLinearGradient(-9,0,9,0);
    pg.addColorStop(0,'#b9c6d2'); pg.addColorStop(0.5,'#eef3f7'); pg.addColorStop(1,'#93a4b4');
    c.fillStyle=pg; c.strokeStyle='rgba(220,236,250,0.55)'; c.lineWidth=1.2;
    roundRect(c,-9,-98,18,106,9); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(0,-4,8,4,0,0,Math.PI*2); c.fillStyle='#8c9dac'; c.fill();
    c.restore();
    c.save();
    c.font='700 12.5px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='center'; c.textBaseline='middle';
    c.fillStyle=grinded()?'#9be7c4':'#b9cde2';
    var lab=st.phase==='grinding'?'① 研磨中…':(grinded()?'① 研磨完成':'① 研磨');
    c.fillText(lab,cx,272);
    c.restore();
  }
  function drawFilter(c){
    var cx=288, top=128, fill=filtered()?1:(st.phase==='filtering'?smooth(st.filterT):0), tubeTop=194, tubeBot=320;
    c.save();
    c.fillStyle='rgba(170,206,236,0.10)'; c.strokeStyle='rgba(176,214,244,0.62)'; c.lineWidth=2;
    c.beginPath();
    c.moveTo(cx-48,top); c.lineTo(cx+48,top); c.lineTo(cx+10,top+42); c.lineTo(cx-10,top+42); c.closePath();
    c.fill(); c.stroke();
    c.strokeRect(cx-5,top+42,10,28);
    c.beginPath(); c.moveTo(cx-20,tubeTop); c.lineTo(cx-20,tubeBot-10);
    c.quadraticCurveTo(cx-20,tubeBot,cx,tubeBot);
    c.quadraticCurveTo(cx+20,tubeBot,cx+20,tubeBot-10);
    c.lineTo(cx+20,tubeTop); c.closePath();
    c.fillStyle='rgba(160,200,235,0.06)'; c.fill(); c.strokeStyle='rgba(176,214,244,0.62)'; c.lineWidth=2; c.stroke();
    c.save();
    c.beginPath(); c.moveTo(cx-18,tubeTop); c.lineTo(cx-18,tubeBot-10);
    c.quadraticCurveTo(cx-18,tubeBot-2,cx,tubeBot-2);
    c.quadraticCurveTo(cx+18,tubeBot-2,cx+18,tubeBot-10);
    c.lineTo(cx+18,tubeTop); c.closePath(); c.clip();
    var liqH=58*fill;
    if(liqH>0.5){
      c.fillStyle=extractColor(0.92); c.fillRect(cx-20,tubeBot-6-liqH,40,liqH+2);
      c.fillStyle='rgba(255,255,255,0.22)'; c.fillRect(cx-20,tubeBot-6-liqH,40,2);
    }
    c.restore();
    if(fill>0.05 && fill<0.98){
      for(var i=0;i<3;i++){
        var ph=(st.t*1.5+i*0.33)%1;
        c.beginPath(); c.ellipse(cx,tubeTop+8+ph*52,2.6,4.2,0,0,Math.PI*2);
        c.fillStyle=extractColor(0.9-ph*0.4); c.fill();
      }
    }
    if(fill>0.95){
      c.beginPath(); c.ellipse(cx,tubeTop-1,15,7,0,0,Math.PI*2);
      c.fillStyle='rgba(244,240,228,0.9)'; c.fill();
      c.strokeStyle='rgba(190,180,160,0.6)'; c.lineWidth=1; c.stroke();
    }
    c.restore();
    c.save();
    c.font='700 12.5px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='center'; c.textBaseline='middle';
    c.fillStyle=filtered()?'#9be7c4':'#b9cde2';
    var lab=st.phase==='filtering'?'② 过滤中…':(filtered()?'② 过滤完成（棉塞塞紧）':'② 单层尼龙布过滤');
    c.fillText(lab,cx,338);
    c.restore();
  }
  function drawStage(c){
    var labels=['研磨','过滤','画线','层析'], idx=stageIdx();
    for(var i=0;i<4;i++){
      var x=24+i*86, y=358, w=80, h=24, on=i===idx, done=i<idx;
      c.fillStyle=on?'rgba(74,176,156,0.26)':(done?'rgba(60,120,150,0.20)':'rgba(18,28,40,0.72)');
      c.strokeStyle=on?'rgba(104,214,190,0.85)':(done?'rgba(110,170,210,0.48)':'rgba(130,160,190,0.26)');
      c.lineWidth=1.1;
      roundRect(c,x,y,w,h,12); c.fill(); c.stroke();
      c.font='600 11.5px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='center'; c.textBaseline='middle';
      c.fillStyle=on?'#e8fbf6':(done?'#bcd9ee':'#8298b0');
      c.fillText((i+1)+' '+labels[i],x+w/2,y+h/2+0.5);
    }
    c.font='500 11px "Segoe UI","Microsoft YaHei",sans-serif'; c.textAlign='left'; c.textBaseline='middle';
    c.fillStyle='#8fa6c0';
    var note=st.phase==='spot'?'滤液细线：细、直、齐，干后重复 2～3 次':(st.phase==='done'?'结果：4 条色素带；宽度反映含量，顺序反映溶解度':'研磨要充分；滤液用棉塞塞紧防止乙醇挥发');
    c.fillText(note,24,398);
  }
  function drawStrip(c){
    var cx=512, top=86, bot=390, w=56, x=cx-w/2, originY=350;
    var jar={x:402,y:56,w:250,h:352};
    c.save();
    c.fillStyle='rgba(140,190,230,0.045)'; c.strokeStyle='rgba(170,216,246,0.58)'; c.lineWidth=2.2;
    roundRect(c,jar.x,jar.y,jar.w,jar.h,22); c.fill(); c.stroke();
    c.fillStyle='rgba(120,150,185,0.38)';
    roundRect(c,450,44,152,12,5); c.fill();
    var inLiquid=st.phase==='develop' || st.phase==='done';
    if(inLiquid){
      c.save();
      roundRect(c,jar.x+3,jar.y+3,jar.w-6,jar.h-6,19); c.clip();
      var lg=c.createLinearGradient(0,366,0,404);
      lg.addColorStop(0,'rgba(140,170,215,0.27)'); lg.addColorStop(1,'rgba(110,140,190,0.38)');
      c.fillStyle=lg; c.fillRect(jar.x+3,370,jar.w-6,40);
      c.strokeStyle='rgba(190,216,248,0.55)'; c.lineWidth=1.4;
      c.beginPath(); c.moveTo(jar.x+4,370); c.lineTo(jar.x+jar.w-4,370); c.stroke();
      c.restore();
    }
    var pg=c.createLinearGradient(x,0,x+w,0);
    pg.addColorStop(0,'#e7e3d2'); pg.addColorStop(0.18,'#fbf9ef'); pg.addColorStop(0.82,'#f6f3e6'); pg.addColorStop(1,'#d9d5c4');
    c.fillStyle=pg; c.strokeStyle='rgba(150,146,128,0.65)'; c.lineWidth=1.2;
    roundRect(c,x,top,w,bot-top,3); c.fill(); c.stroke();

    var wet=false, frontY=bot+4, dist=0;
    if(inLiquid){
      var sp=smooth(st.p), fStart=362, fMax=268;
      frontY=fStart-sp*fMax;
      dist=Math.max(0,originY-frontY);
      c.save(); roundRect(c,x,top,w,bot-top,3); c.clip();
      c.fillStyle='rgba(120,150,170,0.12)'; c.fillRect(x,frontY,w,bot-frontY);
      c.restore();
      wet=true;
    }
    c.save(); roundRect(c,x,top,w,bot-top,3); c.clip();
    c.strokeStyle='rgba(96,98,106,0.62)'; c.lineWidth=1.2;
    c.beginPath(); c.moveTo(x+4,originY); c.lineTo(x+w-4,originY); c.stroke();
    if(st.spots>0){
      c.strokeStyle=extractColor(0.40+st.spots*0.16);
      c.lineWidth=2.1+st.spots*0.75; c.lineCap='round';
      c.beginPath(); c.moveTo(x+7,originY); c.lineTo(x+w-7,originY); c.stroke();
    }
    if(inLiquid && st.p>0.004){
      var qf=st.quality==null?1:st.quality/100, inten=Math.min(1,st.p*3.2);
      BANDS.forEach(function(b){
        var cy=originY-dist*b.rf;
        var alpha=inten*(0.72+0.28*qf);
        if(st.missing.si) alpha*=0.62;
        if(st.missing.ca){ if(b.chl) alpha*=0.28; else alpha*=0.92; }
        var hh=b.half*(0.72+0.28*qf)*(0.35+0.65*Math.min(1,st.p*2.2));
        c.save();
        c.globalAlpha=clamp(alpha,0,1);
        c.fillStyle=b.color;
        roundRect(c,x+3,cy-hh/2,w-6,hh,Math.min(hh/2,4)); c.fill();
        c.globalAlpha=clamp(alpha*0.45,0,1);
        roundRect(c,x+1,cy-hh*0.62,w-2,hh*1.24,Math.min(hh/2,5)); c.fill();
        c.restore();
      });
    }
    c.restore();
    if(wet){
      c.strokeStyle='rgba(130,170,205,0.85)'; c.lineWidth=1.4; c.setLineDash([4,4]);
      c.beginPath(); c.moveTo(x-8,frontY); c.lineTo(x+w+8,frontY); c.stroke();
      c.setLineDash([]);
      c.font='500 10.5px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#a9c9e8'; c.textAlign='right'; c.textBaseline='middle';
      if(frontY>top+16) c.fillText('层析液前沿',x-12,frontY);
    }
    if(st.phase==='develop' || st.phase==='done'){
      var la=smooth(clamp((st.p-0.52)/0.26,0,1));
      if(la>0.01){
        BANDS.forEach(function(b){
          var cy=originY-dist*b.rf;
          c.save(); c.globalAlpha=la;
          c.strokeStyle='rgba(150,186,220,0.55)'; c.lineWidth=1;
          c.beginPath(); c.moveTo(x+w+2,cy); c.lineTo(654,cy); c.stroke();
          c.beginPath(); c.arc(654,cy,2.6,0,Math.PI*2); c.fillStyle=b.color; c.fill();
          c.textAlign='left'; c.textBaseline='middle';
          c.font='700 12.5px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#e9f2fc';
          c.fillText(b.name,662,cy-8);
          c.font='500 10.5px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#95adc6';
          c.fillText(b.detail,662,cy+8);
          c.restore();
        });
      }
      c.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#b9d5ee'; c.textAlign='left'; c.textBaseline='middle';
      c.fillText('滤纸条',jar.x+12,jar.y+16);
    }else{
      c.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='rgba(170,196,222,0.65)'; c.textAlign='center'; c.textBaseline='middle';
      c.fillText(st.phase==='spot'?'待层析：划好滤液细线后插入层析液':'层析装置',jar.x+jar.w/2,jar.y+26);
    }
    c.font='500 10.5px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#8fa6c0'; c.textAlign='left'; c.textBaseline='middle';
    if(inLiquid) c.fillText('层析液（滤液细线不能没入）',jar.x+12,jar.y+jar.h-18);
    else c.fillText('层析液有毒易挥发，层析时加盖',jar.x+12,jar.y+jar.h-18);
    c.restore();
  }
  function draw(){
    var size=T.fitCanvas(cv), w=size.w, h=size.h;
    if(!w || !h) return;
    ctx.clearRect(0,0,w,h);
    var bg=ctx.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,'#0c1219'); bg.addColorStop(0.6,'#0b121b'); bg.addColorStop(1,'#0a0f16');
    ctx.fillStyle=bg; ctx.fillRect(0,0,w,h);
    var s=Math.min(w/W,h/H), ox=(w-W*s)/2, oy=(h-H*s)/2;
    ctx.save();
    ctx.translate(ox,oy); ctx.scale(s,s);
    ctx.beginPath(); ctx.rect(0,0,W,H); ctx.clip();
    ctx.fillStyle='rgba(120,170,220,0.025)';
    for(var gx=24;gx<W;gx+=44) ctx.fillRect(gx,0,1,H);
    for(var gy=24;gy<H;gy+=44) ctx.fillRect(0,gy,W,1);

    ctx.font='700 15.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textBaseline='middle'; ctx.textAlign='left';
    ctx.fillStyle='#9fe0c4'; ctx.fillText('绿叶中色素的提取和分离 · 纸层析连续动画',16,20);
    var stateTxt=st.phase==='idle'?'待提取色素':(st.phase==='grinding'?'研磨中':(st.phase==='grind-done'?'待过滤':(st.phase==='filtering'?'过滤中':(st.phase==='spot'?'待画滤液细线':(st.phase==='develop'?'层析分离中 '+Math.round(st.p*100)+'%':'分离完成')))));
    labelPill(ctx,W-16,8,stateTxt,'rgba(16,26,38,0.85)',st.phase==='done'?'#9be7c4':'#cfe3f7','right',12);

    ctx.fillStyle='rgba(16,26,38,0.62)'; ctx.strokeStyle='rgba(130,170,210,0.20)'; ctx.lineWidth=1;
    roundRect(ctx,12,38,370,392,14); ctx.fill(); ctx.stroke();
    ctx.font='700 13px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillStyle='#dbe9fb';
    ctx.fillText('提取与滤纸条制备',26,54);
    drawChips(ctx); drawMortar(ctx); drawFilter(ctx); drawStage(ctx); drawStrip(ctx);

    ctx.font='500 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8fa6c0'; ctx.textAlign='left'; ctx.textBaseline='middle';
    ctx.fillText(st.paused?'动画已暂停：点击“继续动画”恢复':'连续动态：研磨 → 过滤 → 画线 → 层析液前沿上移、四条色素带逐步分开',16,432);
    ctx.restore();
  }

  function statusInfo(){
    if(st.phase==='idle'){
      var miss=[]; if(!st.reagents.sio2) miss.push('SiO₂'); if(!st.reagents.caco3) miss.push('CaCO₃'); if(!st.reagents.ethanol) miss.push('无水乙醇');
      return {pill:'待提取色素',tone:'',hint:miss.length?'还需加入：'+miss.join('、')+'。SiO₂ 使研磨充分，CaCO₃ 防止叶绿素被破坏，无水乙醇溶解绿叶中的色素。':'试剂已选齐，点击“加入试剂并研磨”：迅速、充分研磨，使色素充分释放到无水乙醇中。'};
    }
    if(st.phase==='grinding') return {pill:'研磨中…',tone:'warn',hint:'研磨时加入 SiO₂ 使研磨充分、CaCO₃ 防止叶绿素被破坏、无水乙醇溶解色素；研磨要迅速充分。'};
    if(st.phase==='grind-done'){
      var h='研磨完成，滤液颜色：'+liquidLabel()+'。下一步用单层尼龙布将研磨液过滤到试管中，并用棉塞塞紧试管口（防止无水乙醇挥发）。';
      if(st.missing.ca) h='注意：未加 CaCO₃，叶绿素部分被破坏，滤液偏黄绿色，分离后叶绿素带会明显变浅——这正是考试常见异常原因。';
      else if(st.missing.si) h='注意：未加 SiO₂，研磨不充分，色素提取量少，滤液绿色偏浅、色素带较窄——这是常见异常原因。';
      return {pill:'待过滤',tone:'',hint:h};
    }
    if(st.phase==='filtering') return {pill:'过滤中…',tone:'warn',hint:'用单层尼龙布过滤，滤液收集到试管中后立即用棉塞塞紧。'};
    if(st.phase==='spot') return {pill:'待画滤液细线',tone:'',hint:'用毛细吸管沿铅笔线画一条细而直的滤液细线；干后再重复画 1～2 次（累计 '+st.spots+'/3 次），积累色素使色素带更清晰。'};
    if(st.phase==='develop') return {pill:'层析分离中',tone:'warn',hint:'滤纸条有滤液细线的一端朝下插入层析液，注意层析液不能没过滤液细线；色素随层析液向上扩散，溶解度高的扩散得快，四条色素带逐渐分开。'};
    if(st.phase==='done'){
      if(st.quality<70 || st.missing.ca || st.missing.si) return {pill:'分离完成 · 色素带偏浅',tone:'bad',hint:'色素带较浅或偏黄：'+(st.missing.ca?'未加 CaCO₃ 使叶绿素被破坏，叶绿素 a、b 带明显变浅；':'')+(st.missing.si?'未加 SiO₂ 使研磨不充分，色素提取量少；':'')+'规范操作应同时加入 SiO₂、CaCO₃ 与无水乙醇。'};
      return {pill:'分离完成 · 4 条色素带',tone:'ok',hint:'从上到下：胡萝卜素（橙黄色，扩散最快、最窄）→ 叶黄素（黄色）→ 叶绿素 a（蓝绿色，带最宽、含量最多）→ 叶绿素 b（黄绿色，扩散最慢）。'};
    }
    return {pill:'',tone:'',hint:''};
  }
  function pushLog(stage,observe,reason){
    st.log.push({n:st.log.length+1,stage:stage,observe:observe,reason:reason});
    renderLog();
  }
  function renderLog(){
    var tb=$('#pigRows'); if(!tb) return;
    if(!st.log.length) tb.innerHTML='<tr><td colspan="4" class="note">还没有记录：按“研磨 → 过滤 → 画线 → 层析”操作后会自动记入。</td></tr>';
    else tb.innerHTML=st.log.map(function(r){
      return '<tr><td>'+r.n+'</td><td>'+esc(r.stage)+'</td><td>'+esc(r.observe)+'</td><td>'+esc(r.reason)+'</td></tr>';
    }).join('');
    setText('#pigCount',st.log.length+' 条');
    setDisabled('#pigSave',!st.log.length);
    setDisabled('#pigCsv',!st.log.length);
  }

  function sync(){
    var flow=0;
    if(st.phase==='grind-done' || st.phase==='filtering') flow=1;
    else if(st.phase==='spot') flow=2;
    else if(st.phase==='develop') flow=3;
    else if(st.phase==='done') flow=4;
    if(T.setFlow) T.setFlow('pigFlow',flow,flow);
    setText('#pigQuality',st.quality==null?'—':(st.quality>=100?'100%（试剂齐全）':st.quality+'%（缺 '+(st.missing.si?'SiO₂ ':'')+(st.missing.ca?'CaCO₃':'')+'）'));
    setText('#pigLiquid',liquidLabel());
    setText('#pigSpots',st.spots+' / 3');
    setText('#pigProg',st.phase==='develop'||st.phase==='done'?Math.round(st.p*100)+'%':'0%');
    setText('#pigBands',st.phase==='done'?('4 条'+(st.quality<70?'（较浅）':'')):'—');
    setText('#pigWide',st.phase==='done'?'叶绿素 a（蓝绿色）':'—');
    var info=statusInfo();
    pill('#pigStatus',info.pill,info.tone);
    setText('#pigHint',info.hint);
    var idle=st.phase==='idle';
    ['sio2','caco3','ethanol'].forEach(function(k){
      var id='#pig'+(k==='sio2'?'Sio2':(k==='caco3'?'Caco3':'Ethanol'));
      setDisabled(id,!idle); setPressed(id,st.reagents[k]);
    });
    setDisabled('#pigGrind',!(idle && st.reagents.ethanol));
    var gb=$('#pigGrind'); if(gb) gb.textContent=st.phase==='grinding'?'研磨中…':(idle?'① 加入试剂并研磨':'① 已研磨 ✓');
    setDisabled('#pigFilter',st.phase!=='grind-done');
    var fb=$('#pigFilter'); if(fb) fb.textContent=st.phase==='filtering'?'过滤中…':(filtered()?'② 已过滤 ✓':'② 单层尼龙布过滤');
    setDisabled('#pigSpot',!(st.phase==='spot' && st.spots<3));
    var sb=$('#pigSpot'); if(sb) sb.textContent=st.spots===0?'③ 画滤液细线（细、直）':(st.spots<3?'干后重复画线（'+st.spots+'/3）':'③ 滤液细线已完成（3 次）');
    setDisabled('#pigStart',!(st.phase==='spot' && st.spots>=2));
    var stb=$('#pigStart'); if(stb) stb.textContent=st.phase==='develop'?'层析分离中…':(st.phase==='done'?'④ 层析完成 ✓':'④ 插入层析液并分离');
    setDisabled('#pigPause',!(st.phase==='grinding' || st.phase==='filtering' || st.phase==='develop'));
    setPressed('#pigPause',st.paused);
    var pb=$('#pigPause'); if(pb) pb.textContent=st.paused?'继续动画':'暂停动画';
  }

  function isShown(){ return !!(view && view.style.display!=='none' && view.offsetParent!==null); }
  function ensureLoop(){if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    if(st.raf || !isShown()) return;
    st.lastTs=0;
    st.raf=requestAnimationFrame(tick);
  }
  function tick(ts){
    st.raf=0;
    if(!isShown()) return;
    if(!st.lastTs) st.lastTs=ts;
    var dt=Math.min(0.05,Math.max(0,(ts-st.lastTs)/1000));
    st.lastTs=ts;
    var ph0=st.phase;
    update(dt);
    draw();
    if(st.phase!==ph0 || st.phase==='grinding' || st.phase==='filtering' || st.phase==='develop') sync();
    else if(!st.lastSync || ts-st.lastSync>280){ sync(); st.lastSync=ts; }
    if(isShown()) st.raf=requestAnimationFrame(tick);
  }
  function update(dt){
    if(st.paused) return;
    st.t+=dt;
    if(st.phase==='grinding'){
      st.grindT=Math.min(1,st.grindT+dt/DUR_GRIND);
      if(st.grindT>=1) finishGrind();
    }else if(st.phase==='filtering'){
      st.filterT=Math.min(1,st.filterT+dt/DUR_FILTER);
      if(st.filterT>=1){
        st.phase='spot';
        pushLog('单层尼龙布过滤','滤液收集到试管中，呈'+liquidLabel()+'；用棉塞塞紧试管口','单层尼龙布可滤去残渣、透过滤液；棉塞防止无水乙醇挥发及滤液被污染');
      }
    }else if(st.phase==='develop'){
      st.p=Math.min(1,st.p+dt/DUR_DEV);
      if(st.p>=1){
        st.p=1; st.phase='done';
        var extra='';
        if(st.missing.ca) extra='；因未加 CaCO₃，叶绿素 a、b 带明显偏浅';
        else if(st.missing.si) extra='；因未加 SiO₂，四条色素带整体较窄较浅';
        pushLog('纸层析分离色素','出现四条色素带（上→下）：胡萝卜素、叶黄素、叶绿素 a、叶绿素 b'+extra,'不同色素在层析液中的溶解度不同：溶解度高的扩散快；带宽度反映含量，叶绿素 a 最宽、胡萝卜素最窄');
      }
    }
  }

  function finishGrind(){
    st.grindT=1; st.phase='grind-done';
    var obs,reason;
    if(!st.missing.si && !st.missing.ca){ obs='研磨充分，滤液呈鲜绿色'; reason='SiO₂ 使研磨更充分，CaCO₃ 中和有机酸防止叶绿素被破坏，无水乙醇溶解色素'; }
    else if(st.missing.ca && st.missing.si){ obs='研磨不充分且叶绿素被破坏，滤液呈浅黄绿色'; reason='未加 SiO₂ 研磨不充分、色素提取少；未加 CaCO₃ 叶绿素被破坏，滤液偏黄'; }
    else if(st.missing.ca){ obs='滤液呈黄绿色（绿色偏浅）'; reason='未加 CaCO₃，研磨时有机酸破坏叶绿素，滤液偏黄绿色'; }
    else { obs='滤液绿色偏浅、量偏少'; reason='未加 SiO₂，研磨不充分，色素释放不充分'; }
    pushLog('加入试剂并研磨',obs,reason);
  }
  function reset(){
    clearDemo();
    st.phase='idle'; st.reagents={sio2:false,caco3:false,ethanol:false};
    st.quality=null; st.missing={si:false,ca:false};
    st.grindT=0; st.filterT=0; st.spots=0; st.p=0; st.paused=false; st.t=0; st.log=[];
    renderLog(); sync(); draw(); ensureLoop();
  }
  function toggleReagent(k){
    if(st.phase!=='idle' || !(k in st.reagents)) return;
    st.reagents[k]=!st.reagents[k];
    pushLog('选择提取试剂',(k==='sio2'?'SiO₂':(k==='caco3'?'CaCO₃':'无水乙醇'))+(st.reagents[k]?'：已加入':'：已取消'),k==='sio2'?'二氧化硅使研磨更充分':(k==='caco3'?'碳酸钙防止研磨中色素（叶绿素）被破坏':'无水乙醇是有机溶剂，用于溶解并提取绿叶中的色素'));
    sync();
  }
  function grind(){
    if(st.phase!=='idle' || !st.reagents.ethanol) return;
    st.missing={si:!st.reagents.sio2,ca:!st.reagents.caco3};
    st.quality=100-(st.missing.si?38:0)-(st.missing.ca?40:0);
    st.phase='grinding'; st.grindT=0; st.paused=false;
    sync(); ensureLoop();
  }
  function filter(){
    if(st.phase!=='grind-done') return;
    st.phase='filtering'; st.filterT=0; st.paused=false;
    sync(); ensureLoop();
  }
  function spot(){
    if(st.phase!=='spot' || st.spots>=3) return;
    st.spots++;
    if(st.spots===1) pushLog('画滤液细线','用毛细吸管沿铅笔线画一条细而直的滤液细线','滤液细线要细、直、齐，防止色素带重叠或弯曲；距剪去两角的一端约 1 cm');
    else pushLog('重复画滤液细线','待滤液细线干燥后重复画线（第 '+st.spots+' 次）','重复画线可积累更多色素，使层析后色素带更清晰；每次都要等上次干燥后再画');
    sync();
  }
  function startDev(){
    if(st.phase!=='spot' || st.spots<2) return;
    st.phase='develop'; st.p=0; st.paused=false;
    pushLog('层析分离色素','将滤纸条有滤液细线的一端朝下插入层析液（不能没过滤液细线），加盖培养皿','层析液不能没过滤液细线，否则色素溶解在层析液中；不同色素在层析液中溶解度不同，随层析液在滤纸上扩散速度不同而分离');
    sync(); ensureLoop();
  }
  function exportCsv(){
    if(!st.log.length) return;
    var lines=['序号,步骤,操作与现象,考点与解释'];
    st.log.forEach(function(r){
      lines.push([r.n,r.stage,r.observe,r.reason].map(function(v){ return '"'+String(v).replace(/"/g,'""')+'"'; }).join(','));
    });
    T.downloadCsv('绿叶中色素的提取和分离_操作记录.csv',lines);
  }
  function save(){
    if(!st.log.length) return;
    var summary='提取质量 '+(st.quality==null?'未研磨':st.quality+'%')+'；滤液细线 '+st.spots+' 次；'+(st.phase==='done'?'分离完成：4 条色素带（上→下：胡萝卜素、叶黄素、叶绿素 a、叶绿素 b）':'进度 '+Math.round(st.p*100)+'%')+'；日志 '+st.log.length+' 条';
    if(window.LabNotebook) window.LabNotebook.add({lab:'生物',experiment:'绿叶中色素的提取和分离',summary:summary});
    var btn=$('#pigSave');
    if(btn){ btn.textContent='已保存 ✓'; setTimeout(function(){ btn.textContent='保存到记录本'; },1600); }
  }
  function demo(){
    clearDemo(); reset();
    demoTimers.push(setTimeout(function(){ toggleReagent('sio2'); toggleReagent('caco3'); toggleReagent('ethanol'); },140));
    demoTimers.push(setTimeout(grind,360));
    demoTimers.push(setTimeout(filter,2050));
    demoTimers.push(setTimeout(spot,3700));
    demoTimers.push(setTimeout(spot,4060));
    demoTimers.push(setTimeout(spot,4380));
    demoTimers.push(setTimeout(startDev,4760));
  }
  function onShow(){ draw(); sync(); ensureLoop(); }

  $('#pigSio2').addEventListener('click',function(){ clearDemo(); toggleReagent('sio2'); });
  $('#pigCaco3').addEventListener('click',function(){ clearDemo(); toggleReagent('caco3'); });
  $('#pigEthanol').addEventListener('click',function(){ clearDemo(); toggleReagent('ethanol'); });
  $('#pigGrind').addEventListener('click',function(){ clearDemo(); grind(); });
  $('#pigFilter').addEventListener('click',function(){ clearDemo(); filter(); });
  $('#pigSpot').addEventListener('click',function(){ clearDemo(); spot(); });
  $('#pigStart').addEventListener('click',function(){ clearDemo(); startDev(); });
  $('#pigPause').addEventListener('click',function(){ st.paused=!st.paused; sync(); ensureLoop(); });
  $('#pigReset').addEventListener('click',reset);
  $('#pigSave').addEventListener('click',save);
  $('#pigCsv').addEventListener('click',exportCsv);
  window.addEventListener('resize',function(){ if(isShown()) draw(); });

  window.BioPigments={
    draw:draw,
    reset:reset,
    demo:demo,
    onShow:onShow,
    state:function(){ return {phase:st.phase,reagents:{sio2:st.reagents.sio2,caco3:st.reagents.caco3,ethanol:st.reagents.ethanol},quality:st.quality,missing:{si:st.missing.si,ca:st.missing.ca},grindT:st.grindT,filterT:st.filterT,spots:st.spots,p:st.p,paused:st.paused,log:st.log.slice()}; }
  };

  renderLog(); sync(); draw();
  if(isShown()) ensureLoop();
})();