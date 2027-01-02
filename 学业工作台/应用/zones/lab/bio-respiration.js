(function(){
  'use strict';
  var view=document.getElementById('bio-respiration');
  var cv=document.getElementById('respCanvas');
  if(!view || !cv || !window.LabTools) return;
  var T=window.LabTools, $=T.$, ctx=cv.getContext('2d');
  var art=$('#respArt');
  var W=800, H=430;
  var DUR_A=5.0, DUR_N=6.2, DUR_ALC=1.6;
  var st={prepared:false,runA:false,runN:false,pA:0,pN:0,doneA:false,doneN:false,testedA:false,testedN:false,alcN:0,alcTarget:0,alcoholDoneN:false,paused:false,t:0,log:[],raf:0,lastTs:0,lastSync:0};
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
  function turbA(){ return smooth(clamp(st.pA/0.84,0,1)); }
  function turbN(){ return 0.56*smooth(clamp(st.pN,0,1)); }
  function flowA(){ return st.runA?1:0; }
  function flowN(){ return st.runN?1:0; }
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
  function bottlePath(c,x,baseY,bw,bh){
    var top=baseY-bh, neckW=bw*0.28, neckH=bh*0.33, sh=top+neckH+10;
    c.beginPath();
    c.moveTo(x-neckW/2,top);
    c.lineTo(x-neckW/2,top+neckH);
    c.lineTo(x-bw/2,sh);
    c.lineTo(x-bw/2,baseY-10);
    c.quadraticCurveTo(x-bw/2,baseY,x-bw/2+10,baseY);
    c.lineTo(x+bw/2-10,baseY);
    c.quadraticCurveTo(x+bw/2,baseY,x+bw/2,baseY-10);
    c.lineTo(x+bw/2,sh);
    c.lineTo(x+neckW/2,top+neckH);
    c.lineTo(x+neckW/2,top);
    c.closePath();
  }
  function drawFlask(c,x,baseY,bw,bh,o){
    var top=baseY-bh, liqY=baseY-bh*0.44, neckW=bw*0.28;
    bottlePath(c,x,baseY,bw,bh);
    c.fillStyle='rgba(150,196,232,0.07)'; c.fill();
    c.save();
    bottlePath(c,x,baseY,bw,bh); c.clip();
    var grad=c.createLinearGradient(x-bw/2,liqY,x+bw/2,baseY);
    grad.addColorStop(0,o.liquid0||o.liquid);
    grad.addColorStop(1,o.liquid1||o.liquid);
    c.fillStyle=grad; c.fillRect(x-bw/2,liqY,bw,baseY-liqY);
    c.fillStyle='rgba(255,255,255,0.20)'; c.fillRect(x-bw/2,liqY,bw,2);
    if(o.turb>0.01){
      var n=Math.floor(18+o.turb*78);
      for(var i=0;i<n;i++){
        var ux=((i*37+11)%97)/97, uy=((i*53+7)%89)/89;
        var px=x+(ux-0.5)*bw*0.68;
        var py=liqY+6+uy*(baseY-liqY-10)+Math.sin(st.t*0.9+i)*1.6;
        c.beginPath(); c.arc(px,py,1+(i%3)*0.75,0,Math.PI*2);
        c.fillStyle='rgba(248,251,250,'+(0.22+o.turb*(0.45+(i%5)*0.05))+')'; c.fill();
      }
    }
    if(o.bubble>0.01){
      var nb=Math.floor(4+o.bubble*7);
      for(var b=0;b<nb;b++){
        var ph=(st.t*(0.34+(b%3)*0.08)+b*0.271+o.seed*0.137)%1;
        var bx=x+(((b*29+o.seed*7)%100)/100-0.5)*bw*0.52;
        var by=baseY-7-ph*(baseY-liqY-8);
        var br=1.4+((b*13+o.seed)%4)*0.65;
        c.beginPath(); c.arc(bx,by,br,0,Math.PI*2);
        c.strokeStyle='rgba(236,248,255,'+(0.45+0.4*(1-ph)*o.bubble)+')'; c.lineWidth=1.2; c.stroke();
      }
    }
    c.restore();
    bottlePath(c,x,baseY,bw,bh);
    c.strokeStyle='rgba(166,214,246,0.62)'; c.lineWidth=2.2; c.stroke();
    c.strokeStyle='rgba(255,255,255,0.22)'; c.lineWidth=1;
    c.beginPath(); c.moveTo(x-bw*0.36,top+bh*0.5); c.lineTo(x-bw*0.36,baseY-16); c.stroke();
    if(o.sealed){
      c.fillStyle='#9a7753'; c.strokeStyle='rgba(255,228,190,0.45)'; c.lineWidth=1;
      c.beginPath();
      c.moveTo(x-neckW/2-4,top-11); c.lineTo(x+neckW/2+4,top-11);
      c.lineTo(x+neckW/2,top+3); c.lineTo(x-neckW/2,top+3);
      c.closePath(); c.fill(); c.stroke();
    }
  }
  function tubePath(c,pts){
    c.beginPath();
    c.moveTo(pts[0][0],pts[0][1]);
    for(var i=1;i<pts.length;i++) c.lineTo(pts[i][0],pts[i][1]);
  }
  function drawTube(c,pts,flow,color,phase){
    c.save();
    c.lineCap='round'; c.lineJoin='round';
    tubePath(c,pts); c.strokeStyle='rgba(150,202,238,0.42)'; c.lineWidth=7; c.stroke();
    tubePath(c,pts); c.strokeStyle='rgba(9,15,24,0.92)'; c.lineWidth=3.6; c.stroke();
    if(flow>0.01){
      var segs=[], total=0;
      for(var i=1;i<pts.length;i++){
        var dx=pts[i][0]-pts[i-1][0], dy=pts[i][1]-pts[i-1][1], len=Math.sqrt(dx*dx+dy*dy);
        segs.push({a:pts[i-1],b:pts[i],len:len}); total+=len;
      }
      var n=Math.max(6,Math.floor(total/56));
      for(var k=0;k<n;k++){
        var u=((st.t*0.30+phase+k/n)%1)*total, acc=0, sx=pts[0][0], sy=pts[0][1];
        for(var j=0;j<segs.length;j++){
          if(u<=acc+segs[j].len || j===segs.length-1){
            var f=(u-acc)/segs[j].len;
            sx=segs[j].a[0]+(segs[j].b[0]-segs[j].a[0])*f;
            sy=segs[j].a[1]+(segs[j].b[1]-segs[j].a[1])*f;
            break;
          }
          acc+=segs[j].len;
        }
        c.beginPath(); c.arc(sx,sy,2.6,0,Math.PI*2);
        c.fillStyle=color; c.globalAlpha=0.55+0.4*flow; c.fill();
      }
      c.globalAlpha=1;
    }
    c.restore();
  }
  function drawPump(c,x,y){
    c.save();
    c.fillStyle='rgba(88,140,190,0.32)'; c.strokeStyle='rgba(166,214,246,0.7)'; c.lineWidth=1.8;
    roundRect(c,x-16,y-15,32,30,7); c.fill(); c.stroke();
    c.beginPath(); c.arc(x,y,7,0,Math.PI*2); c.strokeStyle='rgba(214,236,255,0.75)'; c.lineWidth=1.6; c.stroke();
    var ang=st.runA?st.t*7:0.6;
    for(var i=0;i<3;i++){
      var a=ang+i*Math.PI*2/3;
      c.beginPath(); c.moveTo(x,y); c.lineTo(x+Math.cos(a)*6,y+Math.sin(a)*6);
      c.strokeStyle='rgba(226,244,255,0.85)'; c.lineWidth=1.8; c.stroke();
    }
    c.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#cfe4f8'; c.textAlign='center'; c.textBaseline='top';
    c.fillText('气泵',x,y+19);
    c.restore();
  }
  function drawTestTube(c,x,top,bottom,amount,label){
    var bw=34, liqY=top+34;
    c.save();
    c.beginPath();
    c.moveTo(x-bw/2,top); c.lineTo(x-bw/2,bottom-12);
    c.quadraticCurveTo(x-bw/2,bottom,x,bottom);
    c.quadraticCurveTo(x+bw/2,bottom,x+bw/2,bottom-12);
    c.lineTo(x+bw/2,top);
    c.fillStyle='rgba(150,196,232,0.06)'; c.fill();
    c.strokeStyle='rgba(166,214,246,0.6)'; c.lineWidth=2; c.stroke();
    var r1=226,g1=134,b1=42, r2=98,g2=131,b2=106;
    var col='rgb('+Math.round(r1+(r2-r1)*amount)+','+Math.round(g1+(g2-g1)*amount)+','+Math.round(b1+(b2-b1)*amount)+')';
    c.save();
    c.beginPath();
    c.moveTo(x-bw/2+2,top); c.lineTo(x-bw/2+2,bottom-12);
    c.quadraticCurveTo(x-bw/2+2,bottom-2,x,bottom-2);
    c.quadraticCurveTo(x+bw/2-2,bottom-2,x+bw/2-2,bottom-12);
    c.lineTo(x+bw/2-2,top); c.closePath(); c.clip();
    c.fillStyle=col; c.fillRect(x-bw/2,liqY,bw,bottom-liqY);
    c.fillStyle='rgba(255,255,255,0.25)'; c.fillRect(x-bw/2,liqY,bw,2);
    c.restore();
    c.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#cfe4f8'; c.textAlign='center'; c.textBaseline='top';
    c.fillText(label,x,top-19);
    c.restore();
  }
  function draw(){
    var size=T.fitCanvas(cv), w=size.w, h=size.h;
    if(!w || !h) return;
    ctx.clearRect(0,0,w,h);
    var bg=ctx.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,'#0c1119'); bg.addColorStop(0.55,'#0b121c'); bg.addColorStop(1,'#0a0f17');
    ctx.fillStyle=bg; ctx.fillRect(0,0,w,h);
    var s=Math.min(w/W,h/H), ox=(w-W*s)/2, oy=(h-H*s)/2;
    ctx.save();
    ctx.translate(ox,oy); ctx.scale(s,s);
    ctx.beginPath(); ctx.rect(0,0,W,H); ctx.clip();
    ctx.fillStyle='rgba(120,170,220,0.03)';
    for(var gx=20;gx<W;gx+=40) ctx.fillRect(gx,0,1,H);
    for(var gy=20;gy<H;gy+=40) ctx.fillRect(0,gy,W,1);

    var ta=turbA(), tn=turbN(), fa=flowA(), fn=flowN();

    ctx.font='700 15px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textBaseline='middle'; ctx.textAlign='left';
    ctx.fillStyle='#9ad6ff'; ctx.fillText('有氧组 · 持续通入空气',16,22);
    var stA=st.doneA?'CO₂ 明显变浑浊':(st.runA?'通气反应中…':(st.prepared?'待启动':'待配制培养液'));
    labelPill(ctx,W-16,10,stA,'rgba(16,26,40,0.85)',st.doneA?'#9be7c4':(st.runA?'#ffe1a6':'#c9d8e8'),'right',12);

    drawTube(ctx,[[58,88],[80,88],[80,48],[105,48],[105,104]],fa,'#8fd3ff',0.05);
    drawTube(ctx,[[121,58],[121,44],[285,44],[285,100]],fa,'#d6e6f6',0.42);
    drawTube(ctx,[[300,62],[314,50],[314,34],[480,34],[480,100]],fa,'#ffe0a8',0.78);
    drawPump(ctx,38,88);
    drawFlask(ctx,105,172,104,104,{liquid0:'rgba(112,196,232,0.36)',liquid1:'rgba(96,172,214,0.46)',turb:0,bubble:fa,seed:3});
    drawFlask(ctx,285,172,108,104,{liquid0:'rgba(226,198,124,0.58)',liquid1:'rgba(196,166,92,0.66)',turb:0.1,bubble:fa,seed:7});
    drawFlask(ctx,480,172,112,104,{liquid0:'rgba(186,220,228,'+(0.42+ta*0.22)+')',liquid1:'rgba(214,234,236,'+(0.40+ta*0.48)+')',turb:ta,bubble:fa*0.9,seed:11});

    ctx.textAlign='center';
    ctx.font='700 13px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#dbe9fb';
    ctx.fillText('NaOH 溶液',105,190);
    ctx.fillText('酵母菌培养液',285,190);
    ctx.fillText('澄清石灰水',480,190);
    ctx.font='500 11.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8fa6c0';
    ctx.fillText('吸收空气中的 CO₂',105,207);
    ctx.fillText('葡萄糖 + 酵母菌（有氧）',285,207);
    ctx.fillText(ta>0.04?'浑浊度 '+Math.round(ta*100)+'%（快而多）':'检测 CO₂（变浑浊）',480,207);

    ctx.strokeStyle='rgba(130,170,210,0.18)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(16,220); ctx.lineTo(W-16,220); ctx.stroke();

    ctx.textAlign='left'; ctx.font='700 15px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#9fe0b6';
    ctx.fillText('无氧组 · 密封放置后检测',16,240);
    var stN=st.doneN?'CO₂ 变浑浊（较少）':(st.runN?'密闭反应中…':(st.prepared?'待启动':'待配制培养液'));
    labelPill(ctx,545,229,stN,'rgba(16,28,26,0.85)',st.doneN?'#9be7c4':(st.runN?'#ffe1a6':'#c9d8e8'),'right',12);

    drawTube(ctx,[[150,262],[150,252],[390,252],[390,300]],fn,'#ffe0a8',0.22);
    drawFlask(ctx,150,378,110,104,{liquid0:'rgba(226,198,124,0.58)',liquid1:'rgba(190,160,88,0.68)',turb:0.12,bubble:fn*0.45,seed:17,sealed:true});
    drawFlask(ctx,390,378,112,104,{liquid0:'rgba(186,220,228,'+(0.42+tn*0.22)+')',liquid1:'rgba(214,234,236,'+(0.40+tn*0.48)+')',turb:tn,bubble:fn*0.45,seed:23});

    ctx.textAlign='center';
    ctx.font='700 13px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#dbe9fb';
    ctx.fillText('酵母菌培养液（密封）',150,384);
    ctx.fillText('澄清石灰水',390,384);
    ctx.font='500 11.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8fa6c0';
    ctx.fillText('先放置一段时间耗尽 O₂',150,400);
    ctx.fillText(tn>0.04?'浑浊度 '+Math.round(tn*100)+'%（慢而少）':'检测 CO₂（变浑浊）',390,400);

    ctx.fillStyle='rgba(20,30,42,0.72)'; ctx.strokeStyle='rgba(140,180,220,0.22)'; ctx.lineWidth=1;
    roundRect(ctx,552,258,234,166,12); ctx.fill(); ctx.stroke();
    ctx.textAlign='left'; ctx.font='700 13.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#f4d6a4';
    ctx.fillText('酒精检测',566,277);
    ctx.font='500 11.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8fa6c0';
    ctx.fillText('滤液 + 酸性重铬酸钾',566,293);
    drawTestTube(ctx,622,326,392,0,'有氧组');
    drawTestTube(ctx,716,326,392,st.alcN,'无氧组');
    ctx.textAlign='center'; ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillStyle='#e9a75a'; ctx.fillText(st.testedA?'橙色（无酒精）':'橙色',622,403);
    ctx.fillStyle=st.alcN>0.4?'#8fb59c':'#e9a75a';
    ctx.fillText(st.alcN>0.92?'灰绿色（有酒精）':(st.alcN>0.02?'渐变中…':'橙色'),716,403);
    ctx.fillStyle='#7d93ab'; ctx.font='500 10.5px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText('橙色 → 灰绿色 = 含酒精',684,417);

    ctx.textAlign='left'; ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle=st.paused?'#ffe1a6':'#9fb7cf';
    ctx.fillText(st.paused?'动画已暂停':'蓝色/白色光点 = 气流与 CO₂ 气泡；浑浊度随反应连续增加',16,421);
    ctx.restore();
  }

  function statusInfo(){
    if(!st.prepared) return {pill:'待配制培养液',hint:'先配制酵母菌培养液：取新鲜食用酵母与质量分数 5% 葡萄糖溶液混合，置于锥形瓶中。',tone:''};
    if(!st.runA && !st.runN && !st.doneA && !st.doneN) return {pill:'待启动对照',hint:'点击“启动有氧组”或“启动无氧组”。有氧装置先通入空气经 NaOH 溶液除去 CO₂；无氧装置密封放置一段时间耗尽 O₂。',tone:''};
    if(st.runA || st.runN) return {pill:'反应进行中',hint:'有氧组气泡持续、石灰水很快变浑浊；无氧组产气较慢、石灰水浑浊程度较轻。',tone:'warn'};
    if(st.doneA && st.doneN && !st.alcoholDoneN) return {pill:'CO₂ 检测完成',hint:'对比石灰水浑浊程度：有氧组变浑浊更快、更明显，说明产生大量 CO₂；再取两组滤液滴加酸性重铬酸钾检测酒精。',tone:'ok'};
    if(st.alcoholDoneN) return {pill:'对照完成',hint:'结论：有氧呼吸产生大量 CO₂、不产生酒精；无氧呼吸产生酒精和少量 CO₂。两组均为实验组，互为对照（对比实验）。',tone:'ok'};
    return {pill:'部分完成',hint:'继续启动另一组完成相互对照，使结论可靠。',tone:''};
  }

  function pushLog(stage,observe,reason){
    st.log.push({n:st.log.length+1,stage:stage,observe:observe,reason:reason});
    renderLog();
  }
  function renderLog(){
    var tb=$('#respRows'); if(!tb) return;
    if(!st.log.length){
      tb.innerHTML='<tr><td colspan="4" class="note">还没有记录：配制培养液并启动实验后会自动记入。</td></tr>';
    }else{
      tb.innerHTML=st.log.map(function(r){
        return '<tr><td>'+r.n+'</td><td>'+esc(r.stage)+'</td><td>'+esc(r.observe)+'</td><td>'+esc(r.reason)+'</td></tr>';
      }).join('');
    }
    setText('#respCount',st.log.length+' 条');
    setDisabled('#respSave',!st.log.length);
    setDisabled('#respCsv',!st.log.length);
  }

  function sync(){
    var ta=turbA(), tn=turbN();
    var flow=0;
    if(st.prepared) flow=1;
    if(st.prepared && (st.runA || st.doneA)) flow=2;
    if(st.doneA && (st.runN || st.doneN)) flow=3;
    if(st.doneA && st.doneN) flow=4;
    if(st.testedA || st.testedN) flow=5;
    if(st.alcoholDoneN && st.testedA) flow=6;
    if(T.setFlow) T.setFlow('respFlow',Math.min(5,flow),Math.min(5,flow));
    setText('#respCO2A',st.doneA?'明显变浑浊（快、多）':(st.runA?'产生 CO₂ 中…':'未检测'));
    setText('#respCO2N',st.doneN?'变浑浊（慢、较少）':(st.runN?'产生 CO₂ 中…':'未检测'));
    setText('#respAlcA',st.testedA?'橙色（无酒精）':'未检测');
    setText('#respAlcN',st.alcoholDoneN?'灰绿色（有酒精）':(st.testedN?'检测中…':'未检测'));
    setText('#respVar',st.prepared?'氧气有无':'—');
    setText('#respProg','有氧 '+Math.round(st.pA*100)+'% · 无氧 '+Math.round(st.pN*100)+'%');
    var info=statusInfo();
    pill('#respStatus',info.pill,info.tone);
    setText('#respHint',info.hint);
    setDisabled('#respPrep',st.prepared);
    var prep=$('#respPrep'); if(prep) prep.textContent=st.prepared?'已配制培养液 ✓':'① 配制酵母菌培养液';
    setDisabled('#respA',!st.prepared || st.runA || st.doneA);
    setDisabled('#respN',!st.prepared || st.runN || st.doneN);
    setDisabled('#respBoth',!st.prepared || (st.runA||st.doneA) && (st.runN||st.doneN));
    setDisabled('#respTestA',!st.doneA || st.testedA);
    setDisabled('#respTestN',!st.doneN || st.testedN);
    setPressed('#respPause',st.paused);
    var pb=$('#respPause'); if(pb) pb.textContent=st.paused?'继续动画':'暂停动画';
    setDisabled('#respPause',!st.runA && !st.runN && st.alcN>=st.alcTarget);
    void ta; void tn;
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
    update(dt);
    draw();
    if(st.runA || st.runN || st.alcN<st.alcTarget) sync();
    else if(!st.lastSync || ts-st.lastSync>280){ sync(); st.lastSync=ts; }
    if(isShown()) st.raf=requestAnimationFrame(tick);
  }
  function update(dt){
    if(st.paused) return;
    st.t+=dt;
    if(st.runA){
      st.pA=Math.min(1,st.pA+dt/DUR_A);
      if(st.pA>=1){
        st.runA=false; st.doneA=true;
        pushLog('有氧组 · CO₂ 检测','澄清石灰水迅速变浑浊且程度高','有氧呼吸产生大量 CO₂：C₆H₁₂O₆ + 6O₂ + 6H₂O →(酶) 6CO₂ + 12H₂O + 能量');
      }
    }
    if(st.runN){
      st.pN=Math.min(1,st.pN+dt/DUR_N);
      if(st.pN>=1){
        st.runN=false; st.doneN=true;
        pushLog('无氧组 · CO₂ 检测','澄清石灰水变浑浊较慢、程度较轻','无氧呼吸（酒精发酵）产生酒精和少量 CO₂：C₆H₁₂O₆ →(酶) 2C₂H₅OH + 2CO₂ + 少量能量');
      }
    }
    if(st.alcN<st.alcTarget){
      st.alcN=Math.min(st.alcTarget,st.alcN+dt/DUR_ALC);
      if(st.alcN>=st.alcTarget && st.testedN && !st.alcoholDoneN){
        st.alcoholDoneN=true;
        pushLog('无氧组 · 酒精检测','酸性重铬酸钾溶液由橙色变为灰绿色','无氧呼吸产生酒精；重铬酸钾在酸性条件下与酒精反应呈灰绿色');
      }
    }
  }

  function clearState(){
    st.prepared=false; st.runA=false; st.runN=false; st.pA=0; st.pN=0;
    st.doneA=false; st.doneN=false; st.testedA=false; st.testedN=false;
    st.alcN=0; st.alcTarget=0; st.alcoholDoneN=false; st.paused=false;
    st.t=0; st.log=[];
  }
  function reset(){
    clearDemo();
    clearState();
    renderLog(); sync(); draw(); ensureLoop();
  }
  function prep(){
    if(st.prepared) return;
    st.prepared=true;
    pushLog('配制培养液','锥形瓶中加入酵母菌与葡萄糖溶液','酵母菌是兼性厌氧菌，葡萄糖提供呼吸底物；有氧、无氧条件下都能进行细胞呼吸');
    sync(); ensureLoop();
  }
  function startA(){
    if(!st.prepared || st.runA || st.doneA) return;
    st.runA=true; st.paused=false;
    pushLog('启动有氧组','空气经气泵通入 NaOH 溶液，再通入酵母菌培养液','NaOH 吸收空气中的 CO₂，排除外界 CO₂ 对检测结果的干扰');
    sync(); ensureLoop();
  }
  function startN(){
    if(!st.prepared || st.runN || st.doneN) return;
    st.runN=true; st.paused=false;
    pushLog('启动无氧组','酵母菌培养液密封放置一段时间后连接澄清石灰水','密封放置先耗尽瓶内 O₂，形成无氧环境，再将产物 CO₂ 通入石灰水');
    sync(); ensureLoop();
  }
  function startBoth(){
    if(st.prepared){
      if(!st.runA && !st.doneA) startA();
      if(!st.runN && !st.doneN) startN();
    }
  }
  function testA(){
    if(!st.doneA || st.testedA) return;
    st.testedA=true;
    pushLog('有氧组 · 酒精检测','酸性重铬酸钾溶液保持橙色，不变灰绿色','有氧呼吸不产生酒精，产物为 CO₂ 和 H₂O');
    sync(); ensureLoop();
  }
  function testN(){
    if(!st.doneN || st.testedN) return;
    st.testedN=true; st.paused=false;
    st.alcTarget=1;
    pushLog('无氧组 · 取样检测','取无氧组滤液，滴加酸性重铬酸钾溶液','检测无氧呼吸是否产生酒精；酒精使酸性重铬酸钾由橙色变灰绿色');
    sync(); ensureLoop();
  }
  function exportCsv(){
    if(!st.log.length) return;
    var lines=['序号,组别/操作,观察现象,结论与本质'];
    st.log.forEach(function(r){
      lines.push([r.n,r.stage,r.observe,r.reason].map(function(v){ return '"'+String(v).replace(/"/g,'""')+'"'; }).join(','));
    });
    T.downloadCsv('酵母菌细胞呼吸_操作记录.csv',lines);
  }
  function save(){
    if(!st.log.length) return;
    var summary='有氧：'+(st.doneA?'CO₂ 明显变浑浊':'未完成')+'；无氧：'+(st.doneN?'CO₂ 变浑浊较少':'未完成')+'；有氧酒精检测：'+(st.testedA?'橙色无酒精':'未做')+'；无氧酒精检测：'+(st.alcoholDoneN?'橙色→灰绿色':'未做')+'；日志 '+st.log.length+' 条';
    if(window.LabNotebook) window.LabNotebook.add({lab:'生物',experiment:'探究酵母菌细胞呼吸的方式',summary:summary});
    var btn=$('#respSave');
    if(btn){ btn.textContent='已保存 ✓'; setTimeout(function(){ btn.textContent='保存到记录本'; },1600); }
  }
  function demo(){
    clearDemo(); reset();
    demoTimers.push(setTimeout(prep,180));
    demoTimers.push(setTimeout(startBoth,460));
    demoTimers.push(setTimeout(testA,5780));
    demoTimers.push(setTimeout(testN,6920));
  }
  function onShow(){ draw(); sync(); ensureLoop(); }

  $('#respPrep').addEventListener('click',function(){ clearDemo(); prep(); });
  $('#respA').addEventListener('click',function(){ clearDemo(); startA(); });
  $('#respN').addEventListener('click',function(){ clearDemo(); startN(); });
  $('#respBoth').addEventListener('click',function(){ clearDemo(); startBoth(); });
  $('#respPause').addEventListener('click',function(){ st.paused=!st.paused; sync(); ensureLoop(); });
  $('#respTestA').addEventListener('click',function(){ clearDemo(); testA(); });
  $('#respTestN').addEventListener('click',function(){ clearDemo(); testN(); });
  $('#respReset').addEventListener('click',reset);
  $('#respSave').addEventListener('click',save);
  $('#respCsv').addEventListener('click',exportCsv);
  window.addEventListener('resize',function(){ if(isShown()) draw(); });

  window.BioRespiration={
    draw:draw,
    reset:reset,
    demo:demo,
    onShow:onShow,
    state:function(){ return {prepared:st.prepared,runA:st.runA,runN:st.runN,pA:st.pA,pN:st.pN,co2A:turbA(),co2N:turbN(),doneA:st.doneA,doneN:st.doneN,testedA:st.testedA,testedN:st.testedN,alcoholN:st.alcN,alcoholDoneN:st.alcoholDoneN,paused:st.paused,log:st.log.slice()}; }
  };

  renderLog(); sync(); draw();
  if(isShown()) ensureLoop();
})();