(function(){
  'use strict';
  if(!document.getElementById('view-bio') || !document.getElementById('microCanvas')) return;
  var T=window.LabTools, $=T.$, $$=T.$$, cv=$('#microCanvas'), ctx=cv.getContext('2d');
  var st={lit:false,slid:false,obj:'low',eyepiece:10,focus:0.12,bright:false,imageX:-0.55,imageY:-0.35,badHigh:false,log:[]};

  function mag(){ return st.eyepiece*(st.obj==='high'?40:10); }
  function centered(){ return Math.abs(st.imageX)<=0.18 && Math.abs(st.imageY)<=0.18; }
  function focused(){ return st.obj==='high'? (Math.abs(st.focus-0.5)<=0.035) : (Math.abs(st.focus-0.5)<=0.04); }
  function fmtFocus(v){ return Math.round(v*100)/100; }

  function pushLog(action,result,tip){
    st.log.unshift({n:st.log.length+1,action:action,result:result,tip:tip||''});
    if(st.log.length>12) st.log.length=12;
    renderRows();
  }
  function renderRows(){
    var body=$('#microRows');
    if(!st.log.length){ body.innerHTML='<tr><td colspan="4" class="note">还没有操作记录：按上方流程完成“对光 → 放片 → 调焦 → 移像 → 高倍 → 细调”。</td></tr>'; $('#microCount').textContent='0 条'; return; }
    body.innerHTML=st.log.slice(0,8).map(function(r){
      return '<tr><td>'+r.n+'</td><td>'+r.action+'</td><td>'+r.result+'</td><td>'+r.tip+'</td></tr>';
    }).join('');
    $('#microCount').textContent=st.log.length+' 条';
  }
  function posText(){
    var x=st.imageX, y=st.imageY;
    if(centered()) return '目标细胞已在视野中央';
    var hx=Math.abs(x)<0.12?'':(x<0?'左':'右');
    var hy=Math.abs(y)<0.12?'':(y<0?'上':'下');
    return '目标细胞偏'+hx+hy+' → 装片应向'+hx+hy+'移动（偏哪移哪）';
  }
  function currentStep(){
    if(!st.lit) return 0;
    if(!st.slid) return 1;
    if(st.obj==='low' && !focused()) return 2;
    if(st.obj==='low' && !centered()) return 3;
    if(st.obj==='low') return 4;
    if(st.obj==='high' && st.badHigh) return 4;
    if(st.obj==='high' && !focused()) return 5;
    return 6;
  }
  function sync(){
    var step=currentStep();
    var done = st.obj==='high' && !st.badHigh && focused();
    T.setFlow('microFlow', done?-1:step, done?6:step);
    $('#microMag').textContent=st.eyepiece+'× × '+(st.obj==='high'?'40×':'10×')+' = '+mag()+'×';
    $('#microObj').textContent=st.obj==='high'?'40× 高倍镜':'10× 低倍镜';
    if($('#microEyepiece')) $('#microEyepiece').value=String(st.eyepiece);
    if($('#microLensNote')) $('#microLensNote').textContent='目镜 '+st.eyepiece+'×（'+(st.eyepiece===5?'镜筒较长':st.eyepiece===15?'镜筒较短':'标准长度')+'，无螺纹）· 物镜 '+(st.obj==='high'?'40×（镜筒长、离载玻片近）':'10×（镜筒短、离载玻片远）')+'，有螺纹 → 总放大 '+st.eyepiece+'× × '+(st.obj==='high'?'40×':'10×')+' = '+mag()+'×';
    var field=!st.lit?'未对光':(!st.slid?'空白（未放装片）':(st.obj==='high'&&st.badHigh?'找不到物像':(st.focus<0.36||st.focus>0.64?'模糊':(st.obj==='high'?(st.bright?'已调亮 · 细胞大':'较暗 · 细胞大'):'明亮 · 细胞小'))));
    $('#microField').textContent=field;
    $('#microState').textContent=done?'已完成观察':(st.lit?'已对光':'待对光');
    var pill=$('#microStatus');
    if(done){ pill.textContent='观察完成 · '+mag()+'×'; pill.className='pill ok'; }
    else if(st.lit&&st.slid&&st.obj==='low'&&focused()){ pill.textContent='低倍镜清晰'+(centered()?'':' · 待移像'); pill.className='pill ok'; }
    else if(st.obj==='high'&&st.badHigh){ pill.textContent='高倍镜未见物像'; pill.className='pill bad'; }
    else { pill.textContent='步骤 '+(step+1)+' / 7'; pill.className='pill'; }
    $('#microFocusText').textContent='焦距 '+fmtFocus(st.focus)+(focused()?'（清晰）':(st.focus<0.5?'（偏近）':'（偏远）'));
    $('#microFocusFill').style.width=Math.max(0,Math.min(100,st.focus*100))+'%';
    $('#microFocusFill').style.background=focused()?'#4ecb8f':'#e0a84f';
    $('#microPosHint').textContent=posText();
    $('#microBrightBtn').textContent='光圈/反光镜：'+(st.bright?'增强（凹面镜+大光圈）':'标准（平面镜+小光圈）');
    $('#microBrightBtn').classList.toggle('primary',st.bright);
    $('#microHigh').disabled=!(st.lit&&st.slid&&st.obj==='low');
    $('#microLow').disabled=!(st.obj==='high');
    $('#microSlide').disabled=!st.lit||st.slid;
    $('#microOn').disabled=st.lit;
    $('#microSave').disabled=!done;
    $('#microCsv').disabled=!st.log.length;
    draw();
    calcCells();
  }
  function shade(hex,p){
    var n=parseInt(hex.slice(1),16), r=(n>>16)+p, g=((n>>8)&255)+p, b=(n&255)+p;
    r=Math.max(0,Math.min(255,r)); g=Math.max(0,Math.min(255,g)); b=Math.max(0,Math.min(255,b));
    return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
  }
  function roundRect(c,x,y,w,h,r){ c.beginPath(); if(c.roundRect) c.roundRect(x,y,w,h,r); else c.rect(x,y,w,h); }
  function drawMicroscope(w,h,mx){
    var baseY=h*0.87, topY=h*0.11;
    ctx.save();
    
    var bg=ctx.createLinearGradient(mx-88,baseY-22,mx+92,baseY);
    bg.addColorStop(0,'#2a3a4c'); bg.addColorStop(.5,'#516880'); bg.addColorStop(1,'#22303f');
    ctx.fillStyle=bg; roundRect(ctx,mx-88,baseY-20,180,20,9); ctx.fill();
    ctx.strokeStyle='rgba(180,205,225,.45)'; ctx.lineWidth=1.4; ctx.stroke();
    
    ctx.strokeStyle='#41566b'; ctx.lineWidth=20; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(mx+44,baseY-20); ctx.bezierCurveTo(mx+88,baseY-76,mx+66,h*0.42,mx+32,h*0.23); ctx.stroke();
    ctx.strokeStyle='rgba(207,226,242,.35)'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(mx+47,baseY-24); ctx.bezierCurveTo(mx+84,baseY-78,mx+62,h*0.42,mx+29,h*0.25); ctx.stroke();
    
    var stageY=h*0.64;
    ctx.fillStyle='#263646'; ctx.strokeStyle='#6d869f'; ctx.lineWidth=1.5;
    roundRect(ctx,mx-78,stageY,146,12,4); ctx.fill(); ctx.stroke();
    
    if(st.slid){
      var sx=mx-60 - st.imageX*10, sy=stageY-10;
      ctx.fillStyle='rgba(176,222,205,.42)'; ctx.strokeStyle='rgba(159,216,255,.75)'; ctx.lineWidth=1.2;
      roundRect(ctx,sx,sy,88,12,3); ctx.fill(); ctx.stroke();
      ctx.fillStyle='rgba(187,155,240,.65)'; roundRect(ctx,sx+18,sy+2,40,8,2); ctx.fill();
      ctx.fillStyle='rgba(230,245,255,.75)'; ctx.font='9px "Microsoft YaHei"'; ctx.fillText('洋葱表皮装片',sx+2,sy-5);
    }else{
      ctx.strokeStyle='rgba(108,130,154,.5)'; ctx.setLineDash([4,4]); ctx.lineWidth=1;
      roundRect(ctx,mx-60,stageY-10,88,12,3); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle='rgba(139,155,176,.7)'; ctx.font='9px "Microsoft YaHei"'; ctx.fillText('载物台（待放装片）',mx-62,stageY-15);
    }
    
    var mirY=h*0.77;
    ctx.beginPath(); ctx.ellipse(mx-4,mirY,24,9,0,0,Math.PI*2);
    ctx.fillStyle=st.lit?'rgba(255,224,150,.35)':'rgba(78,98,120,.45)'; ctx.fill();
    ctx.strokeStyle=st.lit?'#ffd98a':'#5d7690'; ctx.lineWidth=2; ctx.stroke();
    if(st.lit){
      var beam=ctx.createLinearGradient(mx-4,h*0.54,mx-4,mirY);
      beam.addColorStop(0,'rgba(255,225,150,0)'); beam.addColorStop(1,'rgba(255,225,150,'+(st.bright?.34:.2)+')');
      ctx.fillStyle=beam; ctx.beginPath(); ctx.moveTo(mx-34,h*0.54); ctx.lineTo(mx+26,h*0.54); ctx.lineTo(mx+18,mirY); ctx.lineTo(mx-26,mirY); ctx.closePath(); ctx.fill();
    }
    
    var tubeBot=h*0.42;
    var tg=ctx.createLinearGradient(mx-18,0,mx+14,0);
    tg.addColorStop(0,'#243343'); tg.addColorStop(.45,'#6c849c'); tg.addColorStop(1,'#2a3b4d');
    ctx.fillStyle=tg; roundRect(ctx,mx-18,topY+20,34,tubeBot-topY-20,8); ctx.fill();
    ctx.strokeStyle='rgba(190,214,236,.35)'; ctx.lineWidth=1; ctx.stroke();
    
    ctx.save(); ctx.translate(mx-2,topY+20); ctx.rotate(-0.32);
    ctx.fillStyle='#31465a'; ctx.strokeStyle='#89a4bd'; ctx.lineWidth=1.4;
    roundRect(ctx,-15,-24,30,26,6); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#dce9f5'; ctx.font='bold 9px Consolas,monospace'; ctx.textAlign='center'; ctx.fillText(st.eyepiece+'×',0,-8);
    ctx.restore();
    
    var nosY=tubeBot+2;
    ctx.fillStyle='#2b3c4f'; ctx.strokeStyle='#7f99b3'; ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.ellipse(mx,nosY,34,10,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    var hi=st.obj==='high';
    function objLens(x,ang,len,on,label){
      ctx.save(); ctx.translate(mx,nosY); ctx.rotate(ang);
      ctx.fillStyle=on?'#7f99b3':'#33485c'; ctx.strokeStyle=on?'#d7e7f5':'#5a738b'; ctx.lineWidth=1.2;
      roundRect(ctx,x-8,4,16,len,4); ctx.fill(); ctx.stroke();
      ctx.fillStyle=on?'#0f1720':'#9fb4c8'; ctx.beginPath(); ctx.arc(x,4+len,6.5,0,Math.PI*2); ctx.fill();
      ctx.fillStyle=on?'#e8f4ff':'#8da4b9'; ctx.font='bold 9px Consolas,monospace'; ctx.textAlign='center';
      ctx.fillText(label,0,4+len+20);
      ctx.restore();
    }
    if(hi){
      objLens(0,0,50,true,'40×');
      objLens(-24,-0.45-0.4,34,false,'10×');
    }else{
      objLens(0,0,34,true,'10×');
      objLens(24,0.45+0.35,50,false,'40×');
    }
    
    var ky=h*0.66;
    [['粗',mx+55,13],['细',mx+38,9]].forEach(function(k){
      ctx.beginPath(); ctx.arc(k[1],ky,k[2],0,Math.PI*2);
      ctx.fillStyle='#3b5166'; ctx.fill(); ctx.strokeStyle='#9eb8ce'; ctx.lineWidth=1.3; ctx.stroke();
      var ang=st.focus*Math.PI*2;
      ctx.beginPath(); ctx.moveTo(k[1],ky); ctx.lineTo(k[1]+Math.cos(ang)*k[2]*0.72,ky+Math.sin(ang)*k[2]*0.72); ctx.strokeStyle='#e8f4ff'; ctx.lineWidth=1.5; ctx.stroke();
      ctx.fillStyle='#8fa8bf'; ctx.font='8px "Microsoft YaHei"'; ctx.textAlign='center'; ctx.fillText(k[0],k[1],ky+k[2]+11);
    });
    
    ctx.textAlign='center'; ctx.fillStyle='rgba(139,155,176,.8)'; ctx.font='10px "Microsoft YaHei"';
    ctx.fillText('光学显微镜（示意）',mx,baseY+14);
    ctx.restore();
  }
  function drawField(w,h,fx,fy,fr){
    ctx.save();
    
    var rg=ctx.createRadialGradient(fx-fr*.3,fy-fr*.3,fr*.2,fx,fy,fr*1.07);
    rg.addColorStop(0,'#3d5368'); rg.addColorStop(.82,'#1c2836'); rg.addColorStop(1,'#0d141c');
    ctx.beginPath(); ctx.arc(fx,fy,fr+8,0,Math.PI*2); ctx.fillStyle=rg; ctx.fill();
    ctx.strokeStyle='rgba(180,205,225,.45)'; ctx.lineWidth=1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(fx,fy,fr,0,Math.PI*2); ctx.clip();
    ctx.fillStyle=st.lit?'#101b18':'#070b0e'; ctx.fillRect(fx-fr,fy-fr,fr*2,fr*2);
    if(!st.lit){
      ctx.fillStyle='rgba(139,155,176,.75)'; ctx.font='13px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText('未对光：视野一片漆黑',fx,fy+4);
      ctx.restore(); return;
    }
    if(!st.slid){
      ctx.fillStyle='rgba(159,216,255,.4)'; ctx.font='12px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText('视野空白：请放置装片',fx,fy+4);
      ctx.restore(); return;
    }
    var hi=st.obj==='high';
    if(hi && st.badHigh){
      ctx.fillStyle='rgba(239,107,107,.12)'; ctx.fillRect(fx-fr,fy-fr,fr*2,fr*2);
      ctx.fillStyle='#ffc2c2'; ctx.font='13px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText('高倍镜视野中找不到物像',fx,fy-4);
      ctx.font='11px "Microsoft YaHei"'; ctx.fillStyle='rgba(255,214,214,.8)';
      ctx.fillText('先换回低倍镜，把目标移到中央',fx,fy+16);
      ctx.restore(); return;
    }
    
    var cellW=(hi?fr*1.05:fr*0.48)*(st.eyepiece/10);
    var cw=cellW, ch=cellW*0.78;
    var ox=fx+st.imageX*cellW, oy=fy+st.imageY*cellW;
    var blur=Math.min(11,Math.abs(st.focus-0.5)*42);
    ctx.save();
    if(blur>0.4) ctx.filter='blur('+blur.toFixed(1)+'px)';
    var cols=hi?3:5, rows=hi?3:5;
    for(var r=-rows;r<=rows;r++){
      for(var c=-cols;c<=cols;c++){
        var x=ox+c*cw-cw*0.42, y=oy+r*ch-ch*0.42;
        if(x+cw<fx-fr-4 || x>fx+fr+4 || y+ch<fy-fr-4 || y>fy+fr+4) continue;
        var isTarget=(r===0&&c===0);
        ctx.fillStyle=isTarget?'rgba(210,235,222,.95)':'rgba(181,214,200,.82)';
        roundRect(ctx,x,y,cw*0.92,ch*0.86,Math.max(4,cw*0.08)); ctx.fill();
        ctx.strokeStyle=isTarget?'#ffd166':'rgba(104,160,138,.95)'; ctx.lineWidth=isTarget?2.2:1.4; ctx.stroke();
        
        ctx.fillStyle='rgba(126,183,160,.35)'; roundRect(ctx,x+cw*0.14,y+ch*0.22,cw*0.64,ch*0.44,5); ctx.fill();
        
        var nx=x+cw*0.56, ny=y+ch*0.3, nr=Math.max(3,cw*0.1);
        ctx.fillStyle=isTarget?'#9b6cf2':'#7f62c9';
        ctx.beginPath(); ctx.arc(nx,ny,nr,0,Math.PI*2); ctx.fill();
        if(isTarget){
          ctx.fillStyle='#ffd166'; ctx.font='bold '+(hi?14:10)+'px "Microsoft YaHei"'; ctx.textAlign='center';
          var lx=Math.max(fx-fr+44,Math.min(fx+fr-44,x+cw*0.46)), ly=Math.max(fy-fr+24,Math.min(fy+fr-12,y+ch*0.72));
          ctx.fillText('目标细胞',lx,ly);
        }
      }
    }
    ctx.restore();
    
    if(hi && !st.bright && !st.badHigh){
      ctx.fillStyle='rgba(0,0,0,.22)'; ctx.fillRect(fx-fr,fy-fr,fr*2,fr*2);
    }
    
    if(!hi || centered()){
      ctx.strokeStyle='rgba(255,209,102,.5)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(fx-10,fy); ctx.lineTo(fx+10,fy); ctx.moveTo(fx,fy-10); ctx.lineTo(fx,fy+10); ctx.stroke();
    }
    ctx.restore();
    
    ctx.textAlign='center'; ctx.fillStyle='rgba(230,237,243,.82)'; ctx.font='10px "Microsoft YaHei"';
    ctx.fillText((hi?'高倍镜 ':'低倍镜 ')+mag()+'× · '+(hi?'细胞大、数目少、视野暗':'细胞小、数目多、视野亮'),fx,fy+fr+22);
    if(hi && !st.bright && !st.badHigh){
      ctx.fillStyle='#ffd79a'; ctx.fillText('视野偏暗：可换凹面镜 / 大光圈',fx,fy-fr-16);
    }
  }
  function draw(){
    if(!$('#view-bio') || getComputedStyle($('#view-bio')).display==='none') return;
    var size=T.fitCanvas(cv), w=size.w, h=size.h;
    ctx.clearRect(0,0,w,h);
    var lw=Math.min(310,w*0.43);
    drawMicroscope(w,h,lw*0.52);
    var fx=lw+(w-lw)*0.5, fy=h*0.45, fr=Math.min((w-lw)*0.34,h*0.33);
    drawField(w,h,fx,fy,fr);
  }
  function calcCells(){
    var mode=$('#calcMode')?$('#calcMode').value:'row';
    var n=parseInt($('#calcN')?$('#calcN').value:'16',10);
    if(isNaN(n)||n<0) n=0;
    var eye=st.eyepiece, low=eye*10, high=eye*40, mult=4, res= mode==='row'? n/mult : n/(mult*mult);
    if($('#calcTitle')) $('#calcTitle').textContent='细胞数目换算（'+low+'× → '+high+'×）';
    $('#calcResult').textContent=(Math.round(res*100)/100)+' 个';
    $('#calcFormula').textContent= mode==='row'
      ? '单行细胞：' + n + ' ÷ 4 = ' + (Math.round(res*100)/100) + ' 个（目镜 '+eye+'×：'+low+'× → '+high+'×，放大倍数增大 4 倍，长度方向除以 4）'
      : '充满视野：' + n + ' ÷ 4² = ' + (Math.round(res*100)/100) + ' 个（目镜 '+eye+'×：'+low+'× → '+high+'×，面积方向除以 16）';
  }
  function reset(){
    st={lit:false,slid:false,obj:'low',eyepiece:10,focus:0.12,bright:false,imageX:-0.55,imageY:-0.35,badHigh:false,log:[]};
    renderRows(); sync(); calcCells();
  }
  function addFocus(delta,kind){
    if(!st.lit || !st.slid){ pushLog(kind==='coarse'?'转粗准焦螺旋':'转细准焦螺旋','无效：尚未对光/放装片','先完成对光与放装片'); sync(); return; }
    if(st.obj==='high' && kind==='coarse'){
      pushLog('转粗准焦螺旋','已阻止：高倍镜下禁用粗准焦螺旋','高倍镜只能用细准焦螺旋，防止压碎装片/碰坏镜头');
      sync(); return;
    }
    var old=st.focus;
    st.focus=Math.max(0,Math.min(1,st.focus+delta));
    var now=focused();
    var act=kind==='coarse'?'转粗准焦螺旋':'转细准焦螺旋';
    if(now && !focusedAt(old)) pushLog(act,'物像清晰（'+mag()+'×）','焦点到位；低倍粗调+细调，高倍只用细准焦');
    else pushLog(act,'焦距 '+fmtFocus(old)+' → '+fmtFocus(st.focus)+(now?'（清晰）':'（模糊）'),now?'':'继续调整至清晰');
    sync();
  }
  function focusedAt(v){ return st.obj==='high'? Math.abs(v-0.5)<=0.035 : Math.abs(v-0.5)<=0.04; }
  function moveSlide(dir){
    if(!st.slid){ pushLog('移动装片','无效：尚未放装片','先放装片再观察'); sync(); return; }
    if(st.obj==='high'){
      pushLog('移动装片','已阻止：高倍镜下不要移动装片','换高倍镜前必须先在低倍镜下把目标移到中央');
      sync(); return;
    }
    
    var dx=0,dy=0;
    if(dir==='left') dx=0.25;
    else if(dir==='right') dx=-0.25;
    else if(dir==='up') dy=0.25;
    else if(dir==='down') dy=-0.25;
    st.imageX=Math.max(-1,Math.min(1,Math.round((st.imageX+dx)*100)/100));
    st.imageY=Math.max(-1,Math.min(1,Math.round((st.imageY+dy)*100)/100));
    var was=centered();
    var z=centered();
    var dName={left:'向左',right:'向右',up:'向上',down:'向下'}[dir];
    if(z && !was) pushLog('装片'+dName+'移','目标细胞已到视野中央','移像口诀：物像偏哪，装片向哪移');
    else if(z) pushLog('装片'+dName+'移','仍在中央附近','别移过头；换高倍镜前确认目标在中央');
    else pushLog('装片'+dName+'移','当前：'+posText(),'物像偏哪，装片向哪移（显微镜成倒像）');
    sync();
  }
  function toHigh(){
    if(!(st.lit&&st.slid&&st.obj==='low')) return;
    if(!focused()){ pushLog('转换器 → 高倍镜','已阻止：低倍镜尚未调清晰','先低倍镜调焦清晰，再移像中央，最后换高倍镜'); sync(); return; }
    st.obj='high'; st.badHigh=!centered();
    if(st.badHigh){
      pushLog('转换器 → 高倍镜','高倍镜视野中找不到物像','未先在低倍镜把目标移到中央；换回低倍镜重做');
    }else{
      st.focus=Math.max(0.3,st.focus-0.08);
      pushLog('转换器 → 高倍镜','进入 40× 高倍镜，视野变暗、细胞变大','换高倍镜后只用细准焦螺旋调焦；可换凹面镜/大光圈');
    }
    sync();
  }
  function toLow(){
    if(st.obj!=='high') return;
    st.obj='low'; st.badHigh=false;
    if(st.focus<0.38) st.focus=0.4;
    pushLog('转换器 → 低倍镜','回到 10× 低倍镜','低倍镜视野大、亮，便于寻找目标');
    sync();
  }
  function demo(){
    reset();
    function clickIt(sel){ var el=$(sel); if(el && !el.disabled) el.click(); }
    setTimeout(function(){ clickIt('#microOn'); },150);
    setTimeout(function(){ clickIt('#microSlide'); },420);
    setTimeout(function(){ clickIt('#microCoarseUp'); },700);
    setTimeout(function(){ clickIt('#microCoarseUp'); },880);
    setTimeout(function(){ clickIt('#microCoarseUp'); },1060);
    setTimeout(function(){ clickIt('.mv-btn[data-mv="left"]'); },1340);
    setTimeout(function(){ clickIt('.mv-btn[data-mv="left"]'); },1500);
    setTimeout(function(){ clickIt('.mv-btn[data-mv="up"]'); },1660);
    setTimeout(function(){ clickIt('#microHigh'); },1960);
    setTimeout(function(){ clickIt('#microBrightBtn'); },2140);
    setTimeout(function(){ clickIt('#microFineUp'); },2300);
    setTimeout(function(){ clickIt('#microFineUp'); },2460);
    setTimeout(function(){ clickIt('#microFineUp'); },2620);
  }
  $('#microEyepiece').addEventListener('change',function(){
    var v=parseInt(this.value,10)||10, old=st.eyepiece;
    if(v===old) return;
    st.eyepiece=v;
    pushLog('更换目镜 '+old+'× → '+v+'×','总放大倍数 '+old*10+'× / '+old*40+'× → '+v*10+'× / '+v*40+'×','目镜无螺纹、镜头越长放大倍数越小；物镜有螺纹、镜头越长放大倍数越大');
    sync(); calcCells();
  });
  $('#microOn').addEventListener('click',function(){
    st.lit=true; pushLog('对光','光圈/反光镜对准通光孔，视野变亮','对光三转：转换器对准通光孔、遮光器选大光圈、反光镜对光（光线暗用凹面镜）'); sync();
  });
  $('#microSlide').addEventListener('click',function(){
    if(!st.lit) return;
    st.slid=true; pushLog('放置装片','洋葱鳞片叶表皮装片放到载物台上，目标正对通光孔中心','先低倍镜观察；装片用压片夹固定'); sync();
  });
  $('#microCoarseUp').addEventListener('click',function(){ addFocus(0.12,'coarse'); });
  $('#microCoarseDown').addEventListener('click',function(){ addFocus(-0.12,'coarse'); });
  $('#microFineUp').addEventListener('click',function(){ addFocus(0.03,'fine'); });
  $('#microFineDown').addEventListener('click',function(){ addFocus(-0.03,'fine'); });
  $$('.mv-btn').forEach(function(b){ b.addEventListener('click',function(){ moveSlide(b.dataset.mv); }); });
  $('#microHigh').addEventListener('click',toHigh);
  $('#microLow').addEventListener('click',toLow);
  $('#microBrightBtn').addEventListener('click',function(){
    if(!st.lit) return;
    st.bright=!st.bright;
    pushLog('调节光圈/反光镜',st.bright?'改为大光圈 + 凹面镜（视野变亮）':'改为小光圈 + 平面镜（视野变暗）','高倍镜视野较暗，需用大光圈/凹面镜；低倍镜用小光圈也可');
    sync();
  });
  $('#microReset').addEventListener('click',function(){ reset(); });
  $('#microSave').addEventListener('click',function(){
    var step=currentStep()+1;
    window.LabNotebook.add({lab:'生物',experiment:'用高倍显微镜观察多种细胞',summary:'完成 '+step+'/7 步；当前 '+mag()+'×；物镜 '+st.obj+(st.bright?'；增强光圈':'')+'；目标细胞'+(centered()?'已居中':'未居中')+'；焦距 '+fmtFocus(st.focus)});
  });
  $('#microCsv').addEventListener('click',function(){
    if(!st.log.length){ $('#microPosHint').textContent='暂无操作记录，先完成几步操作。'; return; }
    var lines=['序号,操作,结果,考点提示'];
    st.log.slice().reverse().forEach(function(r){
      lines.push([r.n,r.action,r.result,r.tip].map(function(v){return '"'+String(v).replace(/"/g,'""')+'"'}).join(','));
    });
    T.downloadCsv('显微镜观察-操作记录.csv',lines);
  });
  if($('#calcMode')) $('#calcMode').addEventListener('change',calcCells);
  if($('#calcN')) $('#calcN').addEventListener('input',calcCells);
  cv.tabIndex=0;
  cv.setAttribute('aria-label',(cv.getAttribute('aria-label')||'显微镜圆形视野')+'；按右方向键依次对光、放装片、上调细准焦螺旋，左方向键回调');
  cv.addEventListener('keydown',function(e){
    if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft') return;
    e.preventDefault();
    if(e.key==='ArrowLeft'){ addFocus(-0.03,'fine'); return; }
    if(!st.lit){ $('#microOn').click(); return; }
    if(!st.slid){ $('#microSlide').click(); return; }
    addFocus(0.03,'fine');
  });
  window.addEventListener('resize',function(){ draw(); });
  window.BioMicroscope={draw:draw,reset:reset,demo:demo,onShow:function(){ sync(); }};
  renderRows(); sync(); calcCells();
})();