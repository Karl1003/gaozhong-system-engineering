(function(){
  'use strict';
  if(!document.getElementById('phy-circuit') || !document.getElementById('circCanvas')) return;
  var T=window.LabTools, $=T.$, cv=$('#circCanvas'), ctx=cv.getContext('2d');
  var st={E:3,R1:10,R2:20,r:0,mode:'series',closed:false,target:'R1',rows:[],phase:0};
  var timer=null;

  function calc(){
    var R1=st.R1, R2=st.R2, E=st.E, r=st.r||0, Rext, Rtot, I=0, Uterm=0, U1=0, U2=0, I1=0, I2=0;
    if(st.mode==='series'){
      Rext=R1+R2;
    }else{
      Rext=1/(1/R1+1/R2);
    }
    Rtot=Rext+r;
    if(st.closed){
      I=E/Rtot; Uterm=E-I*r;
      if(st.mode==='series'){ U1=I*R1; U2=I*R2; I1=I; I2=I; }
      else { U1=Uterm; U2=Uterm; I1=Uterm/R1; I2=Uterm/R2; }
    }else{
      Uterm=E;
    }
    return {Rext:Rext,r:r,Rtot:Rtot,I:I,U1:U1,U2:U2,I1:I1,I2:I2,Uv:st.target==='R1'?U1:U2,Uterm:Uterm,E:E};
  }
  function fmt(v,d){ return (Math.round(v*Math.pow(10,d))/Math.pow(10,d)).toFixed(d); }
  function modeName(){ return st.mode==='series'?'串联':'并联'; }
  function flowStep(){
    if(!st.closed) return 0;
    if(st.rows.length===0) return 1;
    if(st.rows.length===1) return 2;
    if(st.rows.length===2) return 3;
    return 4;
  }
  function renderRows(){
    var body=$('#circRows');
    $('#circCount').textContent=st.rows.length+' 组';
    if(!st.rows.length){
      body.innerHTML='<tr><td colspan="10" class="note">闭合开关后点击“记录读数”，至少记录 3 组数据（建议覆盖串联与并联）。</td></tr>';
      return;
    }
    body.innerHTML=st.rows.map(function(r){
      return '<tr><td>'+r.n+'</td><td>'+r.mode+'</td><td>'+fmt(r.E,1)+'</td><td>'+fmt(r.r||0,1)+'</td><td>'+r.R1+'</td><td>'+r.R2+'</td><td>'+fmt(r.Rtot,2)+'</td><td>'+fmt(r.I,3)+'</td><td>'+fmt(r.Uv,2)+'</td><td>'+fmt(r.U1,2)+' / '+fmt(r.U2,2)+'</td></tr>';
    }).join('');
  }
  function sync(){
    var c=calc();
    T.setFlow('circFlow',flowStep(),5);
    $('#circI').textContent=fmt(c.I,2)+' A';
    $('#circV').textContent=fmt(c.Uv,2)+' V';
    $('#circR').textContent=fmt(c.Rtot,2)+' Ω';
    $('#circModeMetric').textContent=st.closed?modeName()+' · 通路':modeName()+' · 断路';
    var pill=$('#circState');
    pill.textContent=(st.closed?'通路':'断路')+' · '+modeName();
    pill.className='pill'+(st.closed?' ok':'');
    $('#circSwitch').textContent=st.closed?'断开开关':'闭合开关';
    $('#circSwitch').classList.toggle('primary',!st.closed);
    $('#circSeries').classList.toggle('primary',st.mode==='series');
    $('#circParallel').classList.toggle('primary',st.mode==='parallel');
    $('#circUVal').textContent=fmt(st.E,1)+' V';
    $('#circRIntVal').textContent=fmt(c.r,1)+' Ω';
    $('#circTermVal').textContent='U路 '+fmt(c.Uterm,2)+' V';
    $('#circR1Val').textContent=st.R1+' Ω';
    $('#circR2Val').textContent=st.R2+' Ω';
    var uKey=st.target==='R1'?'U₁（R₁ 两端）':'U₂（R₂ 两端）';
    $('#circVLabel').textContent='电压表测 '+uKey;
    var concl='';
    if(!st.closed){
      concl='开关断开：电路断路，电流表示数为 0，电压表也无示数；闭合开关后再读数。注意：连接电路时开关必须断开。';
    }else if(st.mode==='series'){
      if(c.r>0){
        concl='串联电路（含内阻 r = '+fmt(c.r,1)+' Ω）：R外 = R₁ + R₂ = '+fmt(c.Rext,2)+' Ω，R总 = R外 + r = '+fmt(c.Rtot,2)+' Ω；I = E / (R外 + r) = '+fmt(c.I,2)+' A；路端电压 U路 = E − I·r = '+fmt(c.Uterm,2)+' V；U₁ + U₂ = U路 = '+fmt(c.Uterm,2)+' V；U₁ : U₂ = R₁ : R₂ = '+fmt(c.U1,2)+' : '+fmt(c.U2,2)+'。';
      }else{
        concl='串联电路：I = I₁ = I₂ = '+fmt(c.I,2)+' A；U = U₁ + U₂ = '+fmt(st.E,1)+' V；U₁ : U₂ = R₁ : R₂ = '+fmt(c.U1,2)+' : '+fmt(c.U2,2)+'；R总 = R₁ + R₂ = '+fmt(c.Rtot,2)+' Ω。';
      }
    }else{
      if(c.r>0){
        concl='并联电路（含内阻 r = '+fmt(c.r,1)+' Ω）：R外 = '+fmt(c.Rext,2)+' Ω，R总 = R外 + r = '+fmt(c.Rtot,2)+' Ω；I = E / (R外 + r) = '+fmt(c.I,2)+' A；路端电压 U路 = E − I·r = '+fmt(c.Uterm,2)+' V；U = U₁ = U₂ = U路；I₁ : I₂ = R₂ : R₁ = '+fmt(c.I1,2)+' : '+fmt(c.I2,2)+'。';
      }else{
        concl='并联电路：U = U₁ = U₂ = '+fmt(st.E,1)+' V；I = I₁ + I₂ = '+fmt(c.I,2)+' A；I₁ : I₂ = R₂ : R₁ = '+fmt(c.I1,2)+' : '+fmt(c.I2,2)+'；1/R总 = 1/R₁ + 1/R₂ → R总 = '+fmt(c.Rtot,2)+' Ω。';
      }
    }
    $('#circConclusion').textContent=concl;
    draw();
  }
  function roundRect(c,x,y,w,h,r){ c.beginPath(); if(c.roundRect) c.roundRect(x,y,w,h,r); else c.rect(x,y,w,h); }
  function wire(pts){
    ctx.beginPath();
    pts.forEach(function(p,i){ i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]); });
    ctx.stroke();
  }
  function line(x1,y1,x2,y2){ ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); }
  function maskBox(x,y,w,h,r){ ctx.save(); ctx.fillStyle='#0b131c'; roundRect(ctx,x-w/2,y-h/2,w,h,r||4); ctx.fill(); ctx.restore(); }
  function drawDotPath(pts,frac){
    /* frac 0..1 沿折线取点 */
    var total=0, segs=[];
    for(var i=1;i<pts.length;i++){
      var dx=pts[i][0]-pts[i-1][0], dy=pts[i][1]-pts[i-1][1], len=Math.hypot(dx,dy);
      segs.push({x:pts[i-1][0],y:pts[i-1][1],dx:dx,dy:dy,len:len}); total+=len;
    }
    var d=((frac%1)+1)%1*total;
    for(var j=0;j<segs.length;j++){
      if(d<=segs[j].len){ var t=segs[j].len?d/segs[j].len:0; return [segs[j].x+segs[j].dx*t,segs[j].y+segs[j].dy*t]; }
      d-=segs[j].len;
    }
    return pts[pts.length-1];
  }
  function draw(){
    if(!$('#phy-circuit') || getComputedStyle($('#phy-circuit')).display==='none') return;
    var size=T.fitCanvas(cv), w=size.w, h=size.h;
    ctx.clearRect(0,0,w,h);
    var c=calc();
    var L=w*0.13, R=w*0.88, topY=Math.max(76,h*0.25), B=Math.min(h-42,h*0.82);
    var swL=L+(R-L)*0.13, swR=swL+44;
    var ammX=w*0.41;
    var seriesR1X=w*0.50, seriesR2X=w*0.69;
    var parA=w*0.45, parBN=w*0.79, parR1X=w*0.62, parY2=h*0.57;
    var parR1Y=topY, parR2Y=parY2;
    var battY=(topY+B)/2;

    /* 实验板背景 */
    ctx.save();
    roundRect(ctx,8,8,w-16,h-16,14);
    var bg=ctx.createLinearGradient(0,8,0,h-8); bg.addColorStop(0,'rgba(13,22,31,.94)'); bg.addColorStop(1,'rgba(8,13,19,.96)');
    ctx.fillStyle=bg; ctx.fill();
    ctx.strokeStyle='rgba(84,106,128,.5)'; ctx.lineWidth=1.2; ctx.stroke();
    ctx.strokeStyle='rgba(159,216,255,.045)'; ctx.lineWidth=1;
    for(var gx=28;gx<w-14;gx+=34){ line(gx,14,gx,h-14); }
    for(var gy=24;gy<h-14;gy+=34){ line(14,gy,w-14,gy); }
    ctx.textAlign='left'; ctx.fillStyle='rgba(159,216,255,.65)'; ctx.font='11px "Microsoft YaHei"';
    ctx.fillText('电路实验板 · '+modeName()+(st.closed?' · 开关闭合':' · 开关断开'),20,24);
    ctx.textAlign='right'; ctx.fillStyle='rgba(139,155,176,.8)'; ctx.font='10px Consolas,monospace';
    ctx.fillText(c.r>0?'I = E / (R + r)':'I = U / R',w-22,24);
    ctx.restore();

    /* 导线基础路径 */
    ctx.save();
    ctx.lineWidth=3.4; ctx.lineCap='round'; ctx.lineJoin='round';
    ctx.strokeStyle=st.closed&&c.I>0.0001?'rgba(255,213,125,.92)':'#9fb4c8';
    if(st.closed&&c.I>0.0001){ ctx.shadowColor='rgba(255,200,100,.55)'; ctx.shadowBlur=7; }
    wire([[L,topY],[R,topY],[R,B],[L,B],[L,topY]]);
    if(st.mode==='parallel') wire([[parA,topY],[parA,parY2],[parBN,parY2],[parBN,topY]]);
    ctx.restore();

    /* 电流方向移动光点（常规电流：正极→外电路→负极） */
    if(st.closed && c.I>0.0001){
      var outer=[[L,B],[L,topY],[R,topY],[R,B],[L,B]];
      var totalLen=2*((R-L)+(B-topY));
      var n=Math.max(16,Math.round(totalLen/42));
      ctx.save(); ctx.fillStyle='#ffd166'; ctx.shadowColor='#ffcf5c'; ctx.shadowBlur=5;
      for(var i=0;i<n;i++){
        var p=drawDotPath(outer,st.phase+i/n);
        ctx.beginPath(); ctx.arc(p[0],p[1],2.6,0,Math.PI*2); ctx.fill();
      }
      if(st.mode==='parallel'){
        var br=[[parA,topY],[parA,parY2],[parBN,parY2],[parBN,topY]];
        var bn=Math.max(7,Math.round((Math.abs(parY2-topY)*2+Math.abs(parBN-parA))/46));
        for(var k=0;k<bn;k++){
          var q=drawDotPath(br,st.phase*1.0+k/bn);
          ctx.beginPath(); ctx.arc(q[0],q[1],2.4,0,Math.PI*2); ctx.fill();
        }
      }
      ctx.restore();
    }

    /* 元件遮罩（让光点/导线从元件后面穿过） */
    maskBox(L,battY,52,52,8);
    maskBox((swL+swR)/2,topY,swR-swL+22,30,6);
    if(st.mode==='series'){
      maskBox(seriesR1X,topY,86,42,7); maskBox(seriesR2X,topY,86,42,7);
    }else{
      maskBox(parR1X,topY,86,42,7); maskBox(parR1X,parY2,86,42,7);
    }
    maskBox(ammX,B,58,52,10);
    var vx=st.mode==='series'?(st.target==='R1'?seriesR1X:seriesR2X):parR1X;
    var vy=st.mode==='series'?h*0.50:(st.target==='R1'?h*0.40:h*0.73);
    maskBox(vx,vy,58,52,10);

    /* 电压表接线（虚线） */
    ctx.save();
    var targetY=st.mode==='series'?topY:(st.target==='R1'?parR1Y:parR2Y);
    ctx.strokeStyle='#b48cff'; ctx.lineWidth=1.7; ctx.setLineDash([5,4]);
    line(vx-34,targetY,vx-34,vy); line(vx-34,vy,vx-22,vy);
    line(vx+34,targetY,vx+34,vy); line(vx+34,vy,vx+22,vy);
    ctx.setLineDash([]);
    ctx.fillStyle='#b48cff';
    ctx.beginPath(); ctx.arc(vx-34,targetY,3.3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(vx+34,targetY,3.3,0,Math.PI*2); ctx.fill();
    ctx.restore();

    /* 电源 */
    ctx.save();
    ctx.strokeStyle='#ffe0a3'; ctx.fillStyle='#ffe0a3';
    line(L-17,battY-9,L+17,battY-9); ctx.lineWidth=2.5;
    ctx.lineWidth=5; line(L-9,battY+9,L+9,battY+9);
    ctx.font='10px Consolas,monospace'; ctx.textAlign='left';
    ctx.fillText('+',L+21,battY-4); ctx.fillText('−',L+21,battY+16);
    ctx.fillStyle='#dbe8f4'; ctx.font='bold 12px Consolas,monospace';
    ctx.fillText('E = '+fmt(st.E,1)+' V',L+22,battY+4);
    if(c.r>0){
      ctx.fillStyle='#ffd79a'; ctx.font='10px Consolas,monospace';
      ctx.fillText('r = '+fmt(c.r,1)+' Ω',L+22,battY+20);
    }
    ctx.restore();

    /* 开关 S */
    ctx.save();
    var swMidX=(swL+swR)/2;
    ctx.fillStyle='#cfe0f2'; ctx.strokeStyle='#cfe0f2'; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.arc(swL,topY,3.7,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(swR,topY,3.7,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(swL,topY);
    if(st.closed) ctx.lineTo(swR,topY); else ctx.lineTo(swR-8,topY-24);
    ctx.stroke();
    ctx.fillStyle=st.closed?'#a9f0cd':'#ffd79a'; ctx.font='bold 11px Consolas,monospace'; ctx.textAlign='center';
    ctx.fillText('S',swMidX,topY-26);
    ctx.fillStyle='rgba(139,155,176,.85)'; ctx.font='9px "Microsoft YaHei"';
    ctx.fillText(st.closed?'闭合':'断开',swMidX,topY-14);
    ctx.restore();

    /* 电阻 */
    function drawRes(label,x,y,val,isTarget){
      ctx.save();
      var pw=val*val/ (st.mode==='series'?1:1);
      roundRect(ctx,x-34,y-12,68,24,6);
      ctx.fillStyle='#1f2e3e'; ctx.fill();
      ctx.strokeStyle=isTarget?'#ffd166':'#9fd8ff'; ctx.lineWidth=isTarget?2.4:1.8;
      if(st.closed && c.I>0.0001){ ctx.shadowColor='rgba(255,173,84,.55)'; ctx.shadowBlur=Math.min(12,1+pw*0.5); }
      ctx.stroke();
      ctx.shadowBlur=0;
      ctx.fillStyle='#dbe8f4'; ctx.font='bold 10.5px Consolas,monospace'; ctx.textAlign='center';
      ctx.fillText(label+' = '+val+' Ω',x,y+3.5);
      if(isTarget){
        ctx.fillStyle='#ffd166'; ctx.font='9px "Microsoft YaHei"';
        ctx.fillText('电压表并联对象',x,y-19);
      }
      ctx.restore();
    }
    if(st.mode==='series'){
      drawRes('R₁',seriesR1X,topY,st.R1,st.target==='R1');
      drawRes('R₂',seriesR2X,topY,st.R2,st.target==='R2');
    }else{
      drawRes('R₁',parR1X,topY,st.R1,st.target==='R1');
      drawRes('R₂',parR1X,parY2,st.R2,st.target==='R2');
      ctx.save(); ctx.fillStyle='#9fd8ff';
      ctx.beginPath(); ctx.arc(parA,topY,4.3,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(parBN,topY,4.3,0,Math.PI*2); ctx.fill();
      ctx.restore();
    }

    /* 电流表 */
    ctx.save();
    ctx.beginPath(); ctx.arc(ammX,B,21,0,Math.PI*2);
    ctx.fillStyle='#0c151e'; ctx.fill(); ctx.strokeStyle='#ffd166'; ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='#ffd166'; ctx.font='bold 17px Consolas,monospace'; ctx.textAlign='center'; ctx.fillText('A',ammX,B+4);
    ctx.fillStyle='#dbe8f4'; ctx.font='bold 10.5px Consolas,monospace';
    ctx.fillText('I = '+fmt(c.I,2)+' A',ammX,B+34);
    ctx.fillStyle='rgba(139,155,176,.8)'; ctx.font='9px "Microsoft YaHei"';
    ctx.fillText('电流表串联在干路',ammX,B-29);
    ctx.restore();

    /* 电压表 */
    ctx.save();
    ctx.beginPath(); ctx.arc(vx,vy,21,0,Math.PI*2);
    ctx.fillStyle='#0c151e'; ctx.fill(); ctx.strokeStyle='#b48cff'; ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='#c9b3ff'; ctx.font='bold 17px Consolas,monospace'; ctx.textAlign='center'; ctx.fillText('V',vx,vy+4);
    ctx.fillStyle='#dbe8f4'; ctx.font='bold 10px Consolas,monospace';
    ctx.fillText('U = '+fmt(c.Uv,2)+' V',vx,vy+34);
    ctx.fillStyle='rgba(176,150,235,.9)'; ctx.font='9px "Microsoft YaHei"';
    ctx.fillText('电压表并联',vx,vy-28);
    ctx.restore();

    /* 底部提示 */
    ctx.save();
    ctx.textAlign='center'; ctx.font='10px "Microsoft YaHei"';
    ctx.fillStyle=st.closed?'rgba(169,240,205,.85)':'rgba(255,215,154,.85)';
    ctx.fillText(st.closed?(c.r>0?'电流方向：正极 → 外电路 → 负极 · U路 = '+fmt(c.Uterm,2)+' V':'电流方向：电源正极 → 外电路 → 电源负极（光点表示常规电流方向）'):'开关断开：电路断路，电流表示数为 0',w/2,h-18);
    ctx.restore();
  }

  function startAnim(){
    if(timer) return;
    timer=setInterval(function(){
      if(!$('#phy-circuit') || getComputedStyle($('#phy-circuit')).display==='none') return;
      if(!st.closed) return;
      var c=calc(); if(c.I<=0.0001) return;
      st.phase=(st.phase+0.020+Math.min(0.05,c.I*0.05))%1;
      draw();
    },80);
  }
  function reset(){
    st={E:3,R1:10,R2:20,r:0,mode:'series',closed:false,target:'R1',rows:[],phase:0};
    $('#circUInput').value=st.E; $('#circR1Input').value=st.R1; $('#circR2Input').value=st.R2; $('#circRIntInput').value=st.r; $('#circTarget').value=st.target;
    $('#circHint').textContent='先检查电路：开关处于断开状态；默认电池内阻 r = 0（理想电源）。闭合开关后读取电流表与电压表示数。';
    renderRows(); sync();
  }
  function setValue(id,v){ var el=$(id); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); }
  function demo(){
    reset();
    setTimeout(function(){ $('#circSwitch').click(); },260);
    setTimeout(function(){ $('#circRecord').click(); },560);
    setTimeout(function(){ setValue('#circUInput',4.5); },840);
    setTimeout(function(){ $('#circRecord').click(); },1120);
    setTimeout(function(){ $('#circParallel').click(); },1400);
    setTimeout(function(){ $('#circRecord').click(); },1740);
    setTimeout(function(){ $('#circHint').textContent='自动演示完成：串联 → 改变电源电压 → 并联，共记录 3 组数据。'; },1980);
  }

  $('#circSeries').addEventListener('click',function(){ st.mode='series'; $('#circHint').textContent='已切换为串联电路：电流只有一条路径；记录读数后可与并联对比。'; sync(); });
  $('#circParallel').addEventListener('click',function(){ st.mode='parallel'; $('#circHint').textContent='已切换为并联电路：各支路两端电压相等；注意干路电流等于各支路电流之和。'; sync(); });
  $('#circSwitch').addEventListener('click',function(){
    st.closed=!st.closed;
    if(st.closed){ $('#circHint').textContent='开关闭合，电路接通：读出电流表 A 与电压表 V 的示数，并点击“记录读数”。'; startAnim(); }
    else { $('#circHint').textContent='开关已断开：电路断路，电流表示数为 0；连接或改接电路时开关必须断开。'; }
    sync();
  });
  $('#circUInput').addEventListener('input',function(e){ st.E=parseFloat(e.target.value); sync(); });
  $('#circRIntInput').addEventListener('input',function(e){
    st.r=parseFloat(e.target.value);
    sync();
    var c=calc();
    $('#circHint').textContent=st.r>0?'电池内阻 r = '+fmt(st.r,1)+' Ω：改用闭合电路欧姆定律 I = E / (R外 + r)，路端电压 U路 = E − I·r = '+fmt(c.Uterm,2)+' V。':'电池内阻 r = 0：回到理想电源，路端电压等于电源电压。';
  });
  $('#circR1Input').addEventListener('input',function(e){ st.R1=parseInt(e.target.value,10); sync(); });
  $('#circR2Input').addEventListener('input',function(e){ st.R2=parseInt(e.target.value,10); sync(); });
  $('#circTarget').addEventListener('change',function(e){ st.target=e.target.value; sync(); });
  $('#circRecord').addEventListener('click',function(){
    if(!st.closed){ $('#circHint').textContent='不能记录：开关断开时电路断路，电流为 0；请先闭合开关。'; return; }
    var c=calc();
    st.rows.push({n:st.rows.length+1,mode:modeName(),E:st.E,r:c.r,R1:st.R1,R2:st.R2,Rtot:c.Rtot,I:c.I,Uv:c.Uv,U1:c.U1,U2:c.U2,Uterm:c.Uterm,U_I:st.target});
    $('#circHint').textContent='已记录第 '+st.rows.length+' 组：'+modeName()+'，'+(c.r>0?'r='+fmt(c.r,1)+' Ω，':'')+'R总='+fmt(c.Rtot,2)+' Ω，I='+fmt(c.I,2)+' A，U_V='+fmt(c.Uv,2)+' V'+(c.r>0?'，U路='+fmt(c.Uterm,2)+' V':'')+'。';
    renderRows(); sync();
  });
  $('#circCsv').addEventListener('click',function(){
    if(!st.rows.length){ $('#circHint').textContent='暂无数据：闭合开关并记录读数后再导出。'; return; }
    var lines=['次数,接法,电源电压U/V,R1/Ω,R2/Ω,总电阻R总/Ω,干路电流I/A,电压表示数UV/V,U1/V,U2/V,电源内阻r/Ω,路端电压U路/V'];
    st.rows.forEach(function(r){
      lines.push([r.n,r.mode,fmt(r.E,1),r.R1,r.R2,fmt(r.Rtot,2),fmt(r.I,3),fmt(r.Uv,2),fmt(r.U1,2),fmt(r.U2,2),fmt(r.r||0,1),fmt(r.Uterm,2)].join(','));
    });
    T.downloadCsv('欧姆定律-电路实验数据.csv',lines);
  });
  $('#circSave').addEventListener('click',function(){
    if(!st.closed){ $('#circHint').textContent='先闭合开关并读取示数，再保存到记录本。'; return; }
    var c=calc();
    window.LabNotebook.add({lab:'物理',experiment:'探究电流与电压、电阻的关系（欧姆定律）',summary:modeName()+'；U='+fmt(st.E,1)+' V；r='+fmt(c.r,1)+' Ω；R₁='+st.R1+' Ω，R₂='+st.R2+' Ω；R总='+fmt(c.Rtot,2)+' Ω；I='+fmt(c.I,2)+' A；电压表U_V='+fmt(c.Uv,2)+' V；路端电压U路='+fmt(c.Uterm,2)+' V'});
  });
  $('#circReset').addEventListener('click',function(){ reset(); $('#circHint').textContent='已重置电路实验台：开关断开，默认 3.0 V / 10 Ω / 20 Ω 串联。'; });
  window.addEventListener('resize',function(){ draw(); });
  window.PhyCircuit={draw:draw,reset:reset,demo:demo,onShow:function(){ sync(); }};
  reset(); startAnim();
})();