/* zones/lab/phy-em.js — 电磁感应交互实验（PhyEM）
 * 结构：条形磁铁（N/S）+ 螺线管（N 匝）+ 灵敏电流计，磁通量 Φ 随位置变化，
 *       感应电动势 E = N·|ΔΦ/Δt|，方向用楞次定律（增反减同）；支持插入/拔出/往复/静止。
 * 数据：写入实验记录本与全真数据桥（source=phy-em, station=elec），与全真实验室电学平台互通。
 */
(function(){
  'use strict';
  var T=(typeof window!=='undefined'&&window.LabTools)||{};
  var $=T.$||function(s,r){return (r||document).querySelector(s)};
  var fitCanvas=T.fitCanvas;
  var VERSION='1.0.0';
  var DEFAULT={mode:'in',pole:'N',turns:200,speed:0.6};
  var RANGE={turnsMin:50,turnsMax:400,turnsStep:50,speedMin:0.2,speedMax:1.5,speedStep:0.1};
  var MODE_LABELS={in:'插入（靠近线圈）',out:'拔出（远离线圈）',osc:'往复摆动（交流）',rest:'静止（磁通量不变）'};
  var MODE_SHORT={in:'插入',out:'拔出',osc:'往复',rest:'静止'};
  var POLE_LABELS={N:'N 极朝向线圈',S:'S 极朝向线圈'};
  var PHI0=0.0008, WIDTH=0.07;
  var X_START=-0.14, X_END=-0.035, X_MID=(X_START+X_END)/2, X_AMP=(X_END-X_START)/2;

  function fluxAt(x){ return PHI0*Math.exp(-(x*x)/(WIDTH*WIDTH)); }
  function dfluxAt(x){ return fluxAt(x)*(-2*x/(WIDTH*WIDTH)); }
  var MAX_SLOPE=(function(){
    var m=0;
    for(var i=0;i<=400;i++){
      var x=X_START+(X_END-X_START)*i/400;
      var d=Math.abs(dfluxAt(x));
      if(d>m) m=d;
    }
    return m;
  })();
  function peakEmf(turns,speed){ return Number(turns)*Number(speed)*MAX_SLOPE; }
  function valid(mode,pole,turns,speed){
    return !!MODE_LABELS[mode] && !!POLE_LABELS[pole] && isFinite(turns) && turns>0 && isFinite(speed) && speed>0;
  }
  function instantAt(mode,pole,turns,speed,t){
    t=Math.max(0,Math.min(1,Number(t)||0));
    var x=X_END, v=0;
    if(mode==='in'){ x=X_START+(X_END-X_START)*t; v=speed; }
    else if(mode==='out'){ x=X_END+(X_START-X_END)*t; v=-speed; }
    else if(mode==='osc'){ var ph=2*Math.PI*t; x=X_MID+X_AMP*Math.sin(ph); v=speed*Math.cos(ph); }
    else if(mode==='rest'){ x=X_END; v=0; }
    var p=(pole==='S'?-1:1);
    var signed=Number(turns)*p*dfluxAt(x)*v;
    var dirSign=signed>0.002?1:(signed<-0.002?-1:0);
    var dir=dirSign>0?'逆时针（从磁铁侧看）':(dirSign<0?'顺时针（从磁铁侧看）':'无感应电流');
    return {x:x,v:v,flux:fluxAt(x),dflux:dfluxAt(x),emf:signed,absEmf:Math.abs(signed),dirSign:dirSign,dir:dir,peak:peakEmf(turns,speed)};
  }
  function calc(mode,pole,turns,speed){
    turns=Number(turns); speed=Number(speed);
    if(!valid(mode,pole,turns,speed)) return null;
    var peak=peakEmf(turns,speed);
    var f0=fluxAt(X_START), f1=fluxAt(X_END);
    var direction;
    if(mode==='rest') direction='无感应电流';
    else if(mode==='osc') direction='周期性反向（交流）';
    else if((pole==='N'&&mode==='in')||(pole==='S'&&mode==='out')) direction='逆时针（从磁铁侧看）';
    else direction='顺时针（从磁铁侧看）';
    return {
      mode:mode, pole:pole, turns:turns, speed:speed,
      peakEmf:Math.round(peak*100)/100, peak:peak,
      fluxStart:f0, fluxEnd:f1, deltaFlux:f1-f0,
      direction:direction
    };
  }
  function conclusionText(r){
    if(!r) return '—';
    if(r.mode==='rest') return '磁铁静止在线圈旁时，穿过线圈的磁通量 Φ 不变，E = 0，灵敏电流计指针不偏转；只有磁通量发生变化才产生感应电动势。';
    if(r.mode==='osc') return '磁铁往复摆动，穿过线圈的磁通量周期性增大、减小，感应电动势和感应电流方向周期性反向，形成交流电；E峰 = N·|ΔΦ/Δt| = '+r.peakEmf.toFixed(2)+' V；匝数越多、速度越大，峰值越大。';
    var chg=r.mode==='in'?'增大':'减小';
    var lawPos=r.mode==='in'?'增反':'减同';
    return '磁铁'+MODE_SHORT[r.mode]+'时，穿过线圈的磁通量'+chg+'；由楞次定律“'+lawPos+'”可知感应电流磁场阻碍原磁通量变化，感应电流为'+r.direction+'；E峰 = N·|ΔΦ/Δt| = '+r.peakEmf.toFixed(2)+' V；匝数越多、速度越大，峰值越大。';
  }
  function captionText(r){
    if(!r) return '—';
    if(r.mode==='rest') return 'N = '+r.turns+' 匝螺线管与灵敏电流计闭合；'+POLE_LABELS[r.pole]+'，磁铁静止：Φ 不变，指针不偏转。';
    return 'N = '+r.turns+' 匝螺线管与灵敏电流计闭合；'+POLE_LABELS[r.pole]+'，'+MODE_LABELS[r.mode]+'：磁通量变化率决定感应电动势大小，楞次定律决定电流方向（从磁铁侧看线圈）。';
  }
  function formulaText(r){
    if(!r) return 'E = N·|ΔΦ/Δt|　（磁通量变化产生感应电动势）';
    if(r.mode==='rest') return 'E = N·|ΔΦ/Δt| = 0（磁铁静止 → Φ 不变 → 无感应电动势）';
    if(r.mode==='osc') return 'e = N·|dΦ/dt| 周期反向　E峰 = N·|dΦ/dx|max·v = '+r.turns+' × '+MAX_SLOPE.toFixed(4)+' × '+r.speed.toFixed(2)+' = '+r.peakEmf.toFixed(2)+' V';
    return 'E峰 = N·|ΔΦ/Δt| ≈ N·|dΦ/dx|max·v = '+r.turns+' × '+MAX_SLOPE.toFixed(4)+' × '+r.speed.toFixed(2)+' = '+r.peakEmf.toFixed(2)+' V';
  }
  function recordOf(r){
    if(!r) return null;
    var experiment='电磁感应 · '+MODE_SHORT[r.mode];
    var summary=r.mode==='rest'
      ? 'N='+r.turns+' 匝；v=0；磁铁静止，Φ 不变，E=0，无感应电流'
      : 'N='+r.turns+' 匝；v='+r.speed.toFixed(2)+' m/s；E峰='+r.peakEmf.toFixed(2)+' V；感应电流：'+r.direction;
    return {
      lab:'物理',
      experiment:experiment,
      summary:summary,
      bridge:{source:'phy-em',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}
    };
  }
  function trialOf(r,n){
    return {n:n,pole:r.pole,mode:r.mode,turns:r.turns,speed:r.speed,peak:r.peakEmf,direction:r.direction};
  }
  function csvOf(trials){
    var lines=['次数,磁极,运动,匝数N,速度m/s,峰值电动势V,感应电流方向'];
    (trials||[]).forEach(function(t){
      lines.push([t.n,t.pole+'极',MODE_SHORT[t.mode]||t.mode,t.turns,t.speed.toFixed(2),Number(t.peak).toFixed(2),t.direction].join(','));
    });
    return lines;
  }

  var api={
    VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,MODE_LABELS:MODE_LABELS,MODE_SHORT:MODE_SHORT,
    PHI0:PHI0,W:WIDTH,X_START:X_START,X_END:X_END,MAX_SLOPE:MAX_SLOPE,
    fluxAt:fluxAt,dfluxAt:dfluxAt,peakEmf:peakEmf,instantAt:instantAt,calc:calc,
    conclusionText:conclusionText,captionText:captionText,formulaText:formulaText,
    recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,
    state:{mode:DEFAULT.mode,pole:DEFAULT.pole,turns:DEFAULT.turns,speed:DEFAULT.speed,t:0,playing:false,visible:false,result:null,trials:[]}
  };
  if(typeof module!=='undefined'&&module.exports){ module.exports=api; }
  if(typeof window==='undefined'||typeof document==='undefined') return;

  var state=api.state;
  var els=null, geom={w:0,h:0,x0:0,x1:0,coilX:0,axisY:0,scale:0};
  var raf=0,lastTs=0,dragging=false,noteTimer=0;

  function isVisible(){
    var wrap=document.getElementById('phy-em');
    var view=document.getElementById('view-phy');
    return !!wrap && wrap.style.display!=='none' && !!view && view.classList.contains('on');
  }
  function cacheEls(){
    els={
      canvas:$('#emCanvas'),
      mode:$('#emMode'),pole:$('#emPole'),turns:$('#emTurns'),speed:$('#emSpeed'),
      turnsVal:$('#emTurnsVal'),speedVal:$('#emSpeedVal'),casePill:$('#emCase'),
      mEmf:$('#emMEmf'),mFlux:$('#emMFlux'),mSpeed:$('#emMSpeed'),mDir:$('#emMDir'),
      caption:$('#emCaption'),formula:$('#emFormula'),conclusion:$('#emConclusion'),warn:$('#emWarn'),
      run:$('#emRun'),reset:$('#emReset'),save:$('#emSave'),full:$('#emFullLink'),
      saveMsg:$('#emSaveMsg'),record:$('#emRecord'),csv:$('#emCsv'),rows:$('#emRows'),count:$('#emCount')
    };
    els.ruleRows=Array.prototype.slice.call(document.querySelectorAll('#phy-em .em-rule-table tr[data-em-row]'));
  }
  function updateUi(){
    if(!els) return;
    var r=calc(state.mode,state.pole,state.turns,state.speed);
    state.result=r; api.state.result=r;
    if(!r) return;
    if(els.turnsVal) els.turnsVal.textContent=state.turns+' 匝';
    if(els.speedVal) els.speedVal.textContent=state.speed.toFixed(2)+' m/s';
    if(els.casePill) els.casePill.textContent=MODE_SHORT[state.mode];
    var cur=instantAt(state.mode,state.pole,state.turns,state.speed,state.t);
    if(els.mEmf) els.mEmf.textContent=r.peakEmf.toFixed(2)+' V';
    if(els.mFlux) els.mFlux.textContent=(cur.flux*1000).toFixed(2)+' mWb';
    if(els.mSpeed) els.mSpeed.textContent=(state.mode==='rest'?'0.00':state.speed.toFixed(2))+' m/s';
    if(els.mDir) els.mDir.textContent=r.direction;
    if(els.ruleRows){
      var rowKey=state.mode==='rest'?'rest':(state.mode==='osc'?'osc':state.pole+'-'+state.mode);
      els.ruleRows.forEach(function(tr){ tr.classList.toggle('on',tr.getAttribute('data-em-row')===rowKey); });
    }
    if(els.caption) els.caption.textContent=captionText(r);
    if(els.formula) els.formula.textContent=formulaText(r);
    if(els.conclusion) els.conclusion.textContent=conclusionText(r);
    if(els.warn){
      if(state.mode==='rest'){
        els.warn.textContent='静止模式：磁铁不动，穿过线圈的磁通量 Φ 不变，E = 0，指针不偏转；请切换为插入、拔出或往复摆动。';
      } else {
        els.warn.textContent='直接在装置图上左右拖动磁铁可手动观察指针偏转；灵敏电流计指针偏转方向表示感应电流方向，偏转幅度反映电动势大小。';
      }
    }
    draw();
    if(noteTimer) clearTimeout(noteTimer);
    noteTimer=setTimeout(function(){
      if(window.LabPageNotes&&window.LabPageNotes.sync){ try{ window.LabPageNotes.sync(); }catch(e){ /* ignore */ } }
    },220);
  }
  function syncFromState(){
    if(!els) return;
    if(els.mode) els.mode.value=state.mode;
    if(els.pole) els.pole.value=state.pole;
    if(els.turns) els.turns.value=String(state.turns);
    if(els.speed) els.speed.value=String(state.speed);
  }
  function renderTrials(){
    if(!els||!els.rows) return;
    if(els.count) els.count.textContent=state.trials.length+' 组';
    if(!state.trials.length){
      els.rows.innerHTML='<tr><td colspan="7" class="note">选好磁极与运动方式后点击“记录一组数据”，可对比不同匝数、速度下的峰值电动势。</td></tr>';
      return;
    }
    els.rows.innerHTML=state.trials.map(function(t){
      return '<tr><td>'+t.n+'</td><td>'+t.pole+' 极</td><td>'+MODE_SHORT[t.mode]+'</td><td>'+t.turns+'</td><td>'+t.speed.toFixed(2)+'</td><td>'+t.peak.toFixed(2)+'</td><td>'+t.direction+'</td></tr>';
    }).join('');
  }
  function addTrial(){
    var r=calc(state.mode,state.pole,state.turns,state.speed);
    if(!r) return null;
    var tr=trialOf(r,state.trials.length+1);
    state.trials.push(tr);
    renderTrials();
    if(els&&els.saveMsg) els.saveMsg.textContent='已记入测量表第 '+tr.n+' 组：'+tr.pole+' 极 / '+MODE_SHORT[tr.mode]+' / '+tr.turns+' 匝 / '+tr.speed.toFixed(2)+' m/s → E峰 '+tr.peak.toFixed(2)+' V（'+tr.direction+'）。';
    return tr;
  }
  function exportCsv(){
    if(els&&!state.trials.length) addTrial();
    var lines=csvOf(state.trials);
    if(T.downloadCsv) T.downloadCsv('电磁感应-测量数据.csv',lines);
    if(els&&els.saveMsg) els.saveMsg.textContent='已导出「电磁感应-测量数据.csv」（'+state.trials.length+' 组）。';
    return lines;
  }
  function saveRecord(){
    if(!els) return null;
    var r=calc(state.mode,state.pole,state.turns,state.speed);
    if(!r) return null;
    var rec=recordOf(r);
    try{ if(window.LabNotebook&&window.LabNotebook.add) window.LabNotebook.add({lab:'物理',experiment:rec.experiment,summary:rec.summary}); }catch(e){ /* ignore */ }
    var bridgeOk=false;
    try{
      if(window.LabDataBridge&&window.LabDataBridge.record3D){
        window.LabDataBridge.record3D(rec.bridge);
        bridgeOk=true;
      }
    }catch(e){ bridgeOk=false; }
    if(els.saveMsg) els.saveMsg.textContent='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「电磁感应」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
    return {record:rec,bridgeOk:bridgeOk};
  }

  function periodFor(){
    return state.mode==='osc'?2.6:Math.max(1.5,2.4/Math.sqrt(Math.max(0.2,state.speed)/0.6));
  }
  function setRunLabel(txt){ if(els&&els.run) els.run.textContent=txt; }
  function stopRaf(){ if(raf){ cancelAnimationFrame(raf); raf=0; } lastTs=0; }
  function stopRun(){
    state.playing=false;
    stopRaf();
  }
  function startRun(){
    if(state.mode==='rest'){
      state.playing=false; state.t=0; updateUi();
      if(els&&els.saveMsg) els.saveMsg.textContent='静止模式：磁铁不动，Φ 不变，E = 0，指针不偏转；请切换为插入、拔出或往复摆动。';
      return;
    }
    if((state.mode==='in'||state.mode==='out')&&state.t>=1) state.t=0;
    state.playing=true; lastTs=0; setRunLabel('⏸ 暂停');
    if(!raf) raf=requestAnimationFrame(tick);
  }
  function toggleRun(){
    if(state.playing){
      stopRun();
      setRunLabel('▶ 继续运动');
    } else startRun();
  }
  function tick(ts){
    if(!state.playing||!isVisible()){ state.playing=false; raf=0; lastTs=0; if(els) setRunLabel('▶ 开始运动'); return; }
    if(!lastTs) lastTs=ts;
    var dt=Math.min(0.05,(ts-lastTs)/1000); lastTs=ts;
    var period=periodFor();
    if(state.mode==='in'||state.mode==='out'){
      state.t+=dt/period;
      if(state.t>=1){
        state.t=1; state.playing=false; stopRaf();
        setRunLabel('▶ 再演示一次');
        updateUi();
        return;
      }
    } else if(state.mode==='osc'){
      state.t+=dt/period;
      if(state.t>1) state.t-=1;
    }
    updateUi();
    if(state.playing) raf=requestAnimationFrame(tick);
  }
  function resetAll(){
    stopRun();
    state.mode=DEFAULT.mode; state.pole=DEFAULT.pole; state.turns=DEFAULT.turns; state.speed=DEFAULT.speed; state.t=0;
    syncFromState();
    renderTrials();
    setRunLabel('▶ 开始运动');
    updateUi();
    if(els&&els.saveMsg) els.saveMsg.textContent='已复位：N 极、插入、200 匝、0.60 m/s。';
  }
  function setTFromClient(clientX){
    if(!els||!els.canvas||!geom.scale) return;
    var rect=els.canvas.getBoundingClientRect();
    if(!rect.width) return;
    var px=(clientX-rect.left)/rect.width*geom.w;
    var u=(px-geom.x0)/geom.scale;
    u=Math.max(0,Math.min(1,u));
    if(state.mode==='rest') return;
    if(state.mode==='osc'){
      var s=Math.max(-1,Math.min(1,2*u-1));
      var t=Math.asin(s)/(2*Math.PI);
      if(t<0) t+=1;
      state.t=t;
    } else {
      state.t=u;
    }
    updateUi();
  }

  function rrect(ctx,x,y,w,h,r){
    r=Math.min(r,w/2,h/2);
    ctx.beginPath();
    ctx.moveTo(x+r,y);
    ctx.arcTo(x+w,y,x+w,y+h,r);
    ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);
    ctx.arcTo(x,y,x+w,y,r);
    ctx.closePath();
  }
  function pill(ctx,text,cx,cy,color){
    ctx.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';
    var tw=ctx.measureText(text).width;
    var w=tw+22,h=24;
    var x=Math.max(8,Math.min(geom.w-w-8,cx-w/2));
    var y=Math.max(8,cy-h/2);
    ctx.fillStyle='rgba(8,17,28,.86)';
    rrect(ctx,x,y,w,h,12); ctx.fill();
    ctx.strokeStyle=color; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle=color; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(text,x+w/2,y+h/2+0.5);
  }
  function draw(){
    if(!els||!els.canvas) return;
    var cv=els.canvas;
    if(!fitCanvas) return;
    var size=fitCanvas(cv);
    var W=size.w,H=size.h;
    if(W<10||H<10) return;
    geom.w=W; geom.h=H;
    var ctx=cv.getContext('2d');
    var narrow=W<560;
    var margin=18;
    var magnetW=Math.max(56,Math.min(92,W*0.15));
    var magnetH=Math.max(28,Math.min(40,H*0.12));
    var coilX=W*(narrow?0.60:0.62);
    var axisY=H*(narrow?0.41:0.42);
    var halfX=Math.max(24,Math.min(48,W*0.065));
    var halfY=narrow?26:34;
    var x0=margin+magnetW/2+4;
    var x1=coilX-halfX-magnetW/2-8;
    if(x1<=x0+12) x1=x0+12;
    geom.x0=x0; geom.x1=x1; geom.coilX=coilX; geom.axisY=axisY; geom.scale=x1-x0;

    var r=calc(state.mode,state.pole,state.turns,state.speed)||calc(DEFAULT.mode,DEFAULT.pole,DEFAULT.turns,DEFAULT.speed);
    var cur=instantAt(state.mode,state.pole,state.turns,state.speed,state.t);
    var gx=coilX, gy=Math.min(H-88,axisY+Math.max(86,H*0.27));
    var gr=Math.max(22,Math.min(32,W*0.07));

    var bg=ctx.createLinearGradient(0,0,0,H);
    bg.addColorStop(0,'#08111d'); bg.addColorStop(1,'#0c1a2b');
    ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(140,180,220,.06)'; ctx.lineWidth=1;
    for(var gx0=30;gx0<W;gx0+=42){ ctx.beginPath(); ctx.moveTo(gx0,0); ctx.lineTo(gx0,H); ctx.stroke(); }
    for(var gy0=26;gy0<H;gy0+=42){ ctx.beginPath(); ctx.moveTo(0,gy0); ctx.lineTo(W,gy0); ctx.stroke(); }

    var u=(cur.x-X_START)/(X_END-X_START);
    u=Math.max(0,Math.min(1,u));
    var mx=x0+u*(x1-x0);
    var coilLeft=coilX-halfX, coilRight=coilX+halfX;
    var poleColor=state.pole==='N'?'#ef6a6a':'#4f9cf9';

    ctx.save();
    ctx.strokeStyle=poleColor; ctx.globalAlpha=.32; ctx.lineWidth=1.4;
    for(var k=-1;k<=1;k++){
      ctx.beginPath();
      var fy=axisY+k*magnetH*0.26;
      ctx.moveTo(mx+magnetW/2+2,fy*0.98+axisY*0.02);
      ctx.bezierCurveTo(mx+magnetW/2+(coilLeft-mx-magnetW/2)*0.45,axisY+k*magnetH*0.55,coilLeft-14,axisY+k*halfY*0.85,coilLeft+6,axisY+k*halfY*0.55);
      ctx.stroke();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(Math.max(8,mx-magnetW/2-32),axisY); ctx.lineTo(coilLeft-6,axisY);
    ctx.setLineDash([4,5]); ctx.strokeStyle='rgba(140,180,220,.22)'; ctx.lineWidth=1; ctx.stroke(); ctx.setLineDash([]);

    ctx.save();
    ctx.strokeStyle='#f2c14e'; ctx.lineWidth=2;
    for(var i=0;i<6;i++){
      var cx=coilLeft+i*(2*halfX/5);
      ctx.beginPath(); ctx.ellipse(cx,axisY,7.5,halfY,0,0,Math.PI*2); ctx.stroke();
    }
    ctx.globalAlpha=.25; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(coilLeft-8,axisY); ctx.lineTo(coilRight+8,axisY); ctx.stroke();
    ctx.restore();

    ctx.font='600 13px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillStyle='#f2c14e'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    ctx.fillText('螺线管（N = '+state.turns+' 匝）',coilX,axisY-halfY-14);

    var curLabel=cur.dirSign>0?'逆时针（磁铁侧看）':(cur.dirSign<0?'顺时针（磁铁侧看）':'无感应电流');
    if(state.mode==='osc'&&cur.dirSign===0) curLabel='无感应电流（换向瞬间）';
    pill(ctx,'感应电流：'+curLabel,coilX,Math.max(26,axisY-halfY-42),cur.dirSign!==0?'#8cc4ff':'#9fb6c9');

    ctx.strokeStyle='#8fa3b8'; ctx.lineWidth=2.2; ctx.lineJoin='round';
    ctx.beginPath();
    ctx.moveTo(coilX-halfX*0.9,axisY+halfY*0.6);
    ctx.lineTo(coilX-halfX*0.62,gy-gr*0.82);
    ctx.lineTo(gx-gr*0.72,gy-gr*0.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(coilX+halfX*0.9,axisY+halfY*0.6);
    ctx.lineTo(coilX+halfX*0.62,gy-gr*0.82);
    ctx.lineTo(gx+gr*0.72,gy-gr*0.55);
    ctx.stroke();

    ctx.beginPath(); ctx.arc(gx,gy,gr,0,Math.PI*2);
    ctx.fillStyle='#0b1728'; ctx.fill();
    ctx.strokeStyle='#4b6078'; ctx.lineWidth=2; ctx.stroke();
    ctx.strokeStyle='rgba(159,182,201,.55)'; ctx.lineWidth=1;
    for(var tI=-3;tI<=3;tI++){
      var a=tI*0.32;
      ctx.beginPath();
      ctx.moveTo(gx+Math.sin(a)*gr*0.74,gy-Math.cos(a)*gr*0.74);
      ctx.lineTo(gx+Math.sin(a)*gr*0.9,gy-Math.cos(a)*gr*0.9);
      ctx.stroke();
    }
    var ratio=r.peak>0?Math.max(-1,Math.min(1,cur.emf/r.peak)):0;
    var ang=-ratio*0.72;
    ctx.beginPath();
    ctx.moveTo(gx,gy+gr*0.12);
    ctx.lineTo(gx+Math.sin(ang)*gr*0.76,gy-Math.cos(ang)*gr*0.7);
    ctx.strokeStyle='#e879f9'; ctx.lineWidth=2.4; ctx.lineCap='round'; ctx.stroke(); ctx.lineCap='butt';
    ctx.beginPath(); ctx.arc(gx,gy,3,0,Math.PI*2); ctx.fillStyle='#f2c14e'; ctx.fill();
    ctx.font='600 10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#7f97ae'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    ctx.fillText('G',gx,gy+gr*0.56);
    var defl=cur.absEmf<=0.002?'不偏转':(cur.dirSign>0?'左偏 · 逆时针':'右偏 · 顺时针');
    ctx.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillStyle=cur.absEmf<=0.002?'#9fb6c9':(cur.dirSign>0?'#8cc4ff':'#ffb86b');
    ctx.fillText('灵敏电流计 · '+defl,gx,gy+gr+17);

    var mLeft=mx-magnetW/2, mTop=axisY-magnetH/2;
    ctx.save();
    rrect(ctx,mLeft,mTop,magnetW,magnetH,7); ctx.clip();
    if(state.pole==='N'){
      ctx.fillStyle='#4f9cf9'; ctx.fillRect(mLeft,mTop,magnetW/2,magnetH);
      ctx.fillStyle='#ef6a6a'; ctx.fillRect(mLeft+magnetW/2,mTop,magnetW/2,magnetH);
    } else {
      ctx.fillStyle='#ef6a6a'; ctx.fillRect(mLeft,mTop,magnetW/2,magnetH);
      ctx.fillStyle='#4f9cf9'; ctx.fillRect(mLeft+magnetW/2,mTop,magnetW/2,magnetH);
    }
    ctx.restore();
    rrect(ctx,mLeft,mTop,magnetW,magnetH,7);
    ctx.strokeStyle='rgba(255,255,255,.35)'; ctx.lineWidth=1.3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx,mTop+3); ctx.lineTo(mx,mTop+magnetH-3);
    ctx.strokeStyle='rgba(255,255,255,.32)'; ctx.lineWidth=1; ctx.stroke();
    ctx.font='bold '+Math.round(magnetH*0.42)+'px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillStyle='#fff'; ctx.textAlign='center'; ctx.textBaseline='middle';
    var leftLetter=state.pole==='N'?'S':'N', rightLetter=state.pole;
    ctx.fillText(leftLetter,mLeft+magnetW*0.25,mTop+magnetH*0.52);
    ctx.fillText(rightLetter,mLeft+magnetW*0.75,mTop+magnetH*0.52);

    var vNow=cur.v;
    if(Math.abs(vNow)>1e-6){
      var dirX=vNow>0?1:-1;
      var ay=mTop-17;
      ctx.beginPath(); ctx.moveTo(mx,ay); ctx.lineTo(mx+dirX*Math.min(42,geom.scale*0.35),ay);
      ctx.strokeStyle='#4ecb8f'; ctx.lineWidth=2.2; ctx.stroke();
      var ax=mx+dirX*Math.min(42,geom.scale*0.35);
      ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(ax-dirX*8,ay-5); ctx.lineTo(ax-dirX*8,ay+5); ctx.closePath(); ctx.fillStyle='#4ecb8f'; ctx.fill();
      ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#4ecb8f'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
      ctx.fillText('v = '+state.speed.toFixed(2)+' m/s',mx,ay-9);
    } else {
      ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#7f97ae'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
      ctx.fillText(state.mode==='rest'?'静止':'暂停 / 点击开始运动',mx,mTop-12);
    }
    ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#9fb6c9'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    ctx.fillText('条形磁铁',mx,axisY+magnetH/2+17);

    if(!narrow){
      var ax0=W-196, ay0=14, aw=178, ah=98;
      ctx.fillStyle='rgba(8,17,28,.72)'; rrect(ctx,ax0,ay0,aw,ah,10); ctx.fill();
      ctx.strokeStyle='rgba(75,96,120,.8)'; ctx.lineWidth=1; ctx.stroke();
      ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#9fb6c9'; ctx.textAlign='left'; ctx.textBaseline='alphabetic';
      ctx.fillText('e–t 图像（V）',ax0+10,ay0+18);
      var px0=ax0+12, px1=ax0+aw-12, py0=ay0+28, py1=ay0+ah-14;
      var cy=(py0+py1)/2;
      ctx.strokeStyle='rgba(159,182,201,.35)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(px0,cy); ctx.lineTo(px1,cy); ctx.stroke();
      var scaleP=Math.max(r.peak,0.2);
      ctx.beginPath();
      for(var s=0;s<=60;s++){
        var tau=s/60;
        var val=instantAt(state.mode,state.pole,state.turns,state.speed,tau).emf;
        var yy=cy-(val/scaleP)*((py1-py0)/2-4);
        var xx=px0+(px1-px0)*tau;
        if(s===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy);
      }
      ctx.strokeStyle=state.mode==='rest'?'#9fb6c9':'#8cc4ff'; ctx.lineWidth=1.8; ctx.stroke();
      var cxNow=px0+(px1-px0)*state.t;
      var cyNow=cy-(cur.emf/scaleP)*((py1-py0)/2-4);
      ctx.beginPath(); ctx.moveTo(cxNow,py0); ctx.lineTo(cxNow,py1); ctx.strokeStyle='rgba(242,193,78,.55)'; ctx.lineWidth=1; ctx.stroke();
      ctx.beginPath(); ctx.arc(cxNow,cyNow,3.2,0,Math.PI*2); ctx.fillStyle='#f2c14e'; ctx.fill();
    }

    ctx.font='11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#6f859c'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    ctx.fillText(narrow?'可拖动磁铁观察指针 · 磁通量变化才产生感应电动势':'拖动磁铁可手动观察指针 · 磁通量变化才有感应电动势（楞次定律判方向）',W/2,H-14);
  }

  function bind(){
    cacheEls();
    if(!els.canvas) return;
    if(els.mode) els.mode.addEventListener('change',function(){
      stopRun(); state.mode=els.mode.value; state.t=0;
      syncFromState(); setRunLabel('▶ 开始运动'); updateUi();
      if(state.mode!=='rest') startRun();
      else if(els.saveMsg) els.saveMsg.textContent='静止模式：磁铁不动，Φ 不变，E = 0，指针不偏转。';
    });
    if(els.pole) els.pole.addEventListener('change',function(){ state.pole=els.pole.value; updateUi(); });
    if(els.turns) els.turns.addEventListener('input',function(){ state.turns=parseInt(els.turns.value,10)||DEFAULT.turns; updateUi(); });
    if(els.speed) els.speed.addEventListener('input',function(){ state.speed=parseFloat(els.speed.value)||DEFAULT.speed; updateUi(); });
    if(els.run) els.run.addEventListener('click',toggleRun);
    if(els.reset) els.reset.addEventListener('click',resetAll);
    if(els.save) els.save.addEventListener('click',saveRecord);
    if(els.record) els.record.addEventListener('click',addTrial);
    if(els.csv) els.csv.addEventListener('click',exportCsv);
    els.canvas.addEventListener('pointerdown',function(e){
      if(e.button!==undefined&&e.button!==0) return;
      if(state.mode==='rest') return;
      dragging=true; stopRun(); setRunLabel('▶ 继续运动');
      try{ els.canvas.setPointerCapture(e.pointerId); }catch(err){ /* ignore */ }
      setTFromClient(e.clientX);
      e.preventDefault();
    });
    els.canvas.addEventListener('pointermove',function(e){ if(dragging) setTFromClient(e.clientX); });
    ['pointerup','pointercancel'].forEach(function(evt){
      els.canvas.addEventListener(evt,function(){ dragging=false; });
    });
    window.addEventListener('resize',function(){ if(isVisible()) draw(); });
    syncFromState();
    renderTrials();
  }

  api.onShow=function(){ state.visible=true; api.state.visible=true; updateUi(); };
  api.onHide=function(){ state.visible=false; api.state.visible=false; stopRun(); setRunLabel('▶ 开始运动'); };
  api.draw=draw;
  api.startRun=startRun;
  api.stopRun=stopRun;
  api.resetAll=resetAll;
  api.addTrial=addTrial;
  api.exportCsv=exportCsv;
  api.saveRecord=saveRecord;
  api.isVisible=isVisible;
  window.PhyEM=api;
  bind();
})();
