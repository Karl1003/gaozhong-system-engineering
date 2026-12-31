/* zones/lab/phy-ac.js — 交变电流 · 交流发电机交互实验（PhyAC）
 * 结构：匀强磁场中匀速转动的矩形线圈（N、B、S、f 可调）+ 滑环电刷 + e–t / Φ–t 图像。
 * 数据：写入实验记录本与全真数据桥（source=phy-ac, subject=phy, stationId=elec）。
 */
(function(){
  'use strict';
  var T=(typeof window!=='undefined'&&window.LabTools)||{};
  var $=T.$||function(s,r){return (r||document).querySelector(s)};
  var fitCanvas=T.fitCanvas;
  var VERSION='1.0.0';
  var DEFAULT={N:100,B:0.5,S:200,f:50,angle:0};
  var RANGE={NMin:50,NMax:200,NStep:10,BMin:0.1,BMax:1,BStep:0.1,SMin:50,SMax:400,SStep:50,fMin:10,fMax:60,fStep:5,angleMin:0,angleMax:360,angleStep:5};
  var SLOW=0.012;

  function normDeg(a){ a=Number(a); if(!isFinite(a)) return 0; a=a%360; if(a<0) a+=360; if(Math.abs(a-360)<1e-9) a=0; return a; }
  function valid(N,B,S,f){
    return isFinite(N)&&N>0&&isFinite(B)&&B>0&&isFinite(S)&&S>0&&isFinite(f)&&f>0;
  }
  function positionCode(sinTheta){
    if(Math.abs(sinTheta)<1e-9) return 'neutral';
    if(Math.abs(Math.abs(sinTheta)-1)<1e-9) return 'peak';
    return 'general';
  }
  var POS_LABELS={neutral:'中性面',peak:'峰值位置',general:'一般位置'};
  function calc(N,B,S,f,angleDeg){
    N=Number(N); B=Number(B); S=Number(S); f=Number(f);
    if(!valid(N,B,S,f)) return null;
    angleDeg=normDeg(angleDeg===undefined?0:angleDeg);
    var S_m2=S/10000, omega=2*Math.PI*f, Em=N*B*S_m2*omega, Erms=Em/Math.SQRT2, period=1/f, PhiMax=B*S_m2;
    var rad=angleDeg*Math.PI/180, sinT=Math.sin(rad), cosT=Math.cos(rad);
    var code=positionCode(sinT);
    return {
      N:N,B:B,S:S,S_m2:S_m2,f:f,omega:omega,period:period,
      Em:Em,Erms:Erms,PhiMax:PhiMax,
      angleDeg:angleDeg,angleRad:rad,sinTheta:sinT,cosTheta:cosT,
      e:Em*sinT,phi:PhiMax*cosT,
      posCode:code,posLabel:POS_LABELS[code]
    };
  }
  function instantAt(r,angleDeg){
    if(!r) return null;
    var a=normDeg(angleDeg), rad=a*Math.PI/180, s=Math.sin(rad);
    return {angleDeg:a,e:r.Em*s,phi:r.PhiMax*Math.cos(rad),posCode:positionCode(s)};
  }
  function series(N,B,S,f,count){
    var r=calc(N,B,S,f,0); if(!r) return [];
    var n=Math.max(2,Math.round(count||37)), out=[];
    for(var i=0;i<n;i++){
      var deg=i*360/(n-1), rad=deg*Math.PI/180;
      out.push({deg:deg,e:r.Em*Math.sin(rad),phi:r.PhiMax*Math.cos(rad)});
    }
    return out;
  }
  function positionText(r){
    if(!r) return '—';
    if(r.posCode==='neutral') return '中性面：线圈平面与磁场垂直，Φ 最大 = '+r.PhiMax.toFixed(4)+' Wb，e = 0；线圈每经过一次中性面，电流方向改变一次。';
    if(r.posCode==='peak') return '峰值位置：线圈平面与磁场平行，Φ = 0，e 达到峰值 '+(r.e>=0?'':'−')+'Em = '+Math.abs(r.e).toFixed(1)+' V。';
    return '一般位置：转角 θ = '+r.angleDeg.toFixed(0)+'°，e = Em·sin θ = '+r.e.toFixed(1)+' V，Φ = Φm·cos θ = '+r.phi.toFixed(4)+' Wb。';
  }
  function formulaText(r){
    if(!r) return 'e = Em·sin(ωt)，Em = NBSω，E = Em/√2，T = 1/f';
    return 'Em = NBSω = '+r.Em.toFixed(1)+' V；E = Em/√2 = '+r.Erms.toFixed(1)+' V；T = 1/f = '+r.period.toFixed(3)+' s；θ = '+r.angleDeg.toFixed(0)+'° 时 e = Em·sin θ = '+r.e.toFixed(1)+' V';
  }
  function captionText(r){
    if(!r) return '—';
    return 'N='+r.N+' 匝 · B='+r.B.toFixed(1)+' T · S='+r.S.toFixed(0)+' cm² · f='+r.f.toFixed(0)+' Hz（ω='+r.omega.toFixed(1)+' rad/s）· 转角 θ='+r.angleDeg.toFixed(0)+'°（'+r.posLabel+'）';
  }
  function conclusionText(r){
    if(!r) return '—';
    return '线圈在匀强磁场中匀速转动产生正弦式交变电动势：峰值 Em = NBSω = '+r.Em.toFixed(1)+' V，有效值 E = Em/√2 = '+r.Erms.toFixed(1)+' V，周期 T = '+r.period.toFixed(3)+' s；'+positionText(r);
  }
  function comparePeakText(r){
    if(!r) return '—';
    return 'Em = NBSω = '+r.Em.toFixed(1)+' V（与 N、B、S、f 成正比；f 加倍则 Em 加倍）';
  }
  function compareRmsText(r){
    if(!r) return '—';
    return 'E = Em/√2 = '+r.Erms.toFixed(1)+' V ≈ 0.707 × '+r.Em.toFixed(1)+' V（电表读数与铭牌一般指有效值）';
  }
  function recordOf(r){
    if(!r) return null;
    var experiment='交变电流 · 交流发电机（f='+r.f.toFixed(0)+' Hz）';
    var summary='N='+r.N+' 匝；B='+r.B.toFixed(1)+' T；S='+r.S.toFixed(0)+' cm²；f='+r.f.toFixed(0)+' Hz；Em='+r.Em.toFixed(1)+' V；E='+r.Erms.toFixed(1)+' V；θ='+r.angleDeg.toFixed(0)+'° 时 e='+r.e.toFixed(1)+' V、Φ='+r.phi.toFixed(4)+' Wb';
    return {
      lab:'物理',
      experiment:experiment,
      summary:summary,
      bridge:{source:'phy-ac',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}
    };
  }
  function trialOf(r,n){
    return {n:n,N:r.N,B:r.B,S:r.S,f:r.f,angleDeg:r.angleDeg,Em:r.Em,Erms:r.Erms,e:r.e,phi:r.phi,posLabel:r.posLabel};
  }
  function csvOf(trials){
    var lines=['次数,匝数N,磁感应强度B/T,面积S/cm²,频率f/Hz,转角θ/°,峰值Em/V,有效值E/V,瞬时电动势e/V,磁通Φ/Wb'];
    (trials||[]).forEach(function(t){
      lines.push([t.n,t.N,Number(t.B).toFixed(1),Number(t.S).toFixed(0),Number(t.f).toFixed(0),Number(t.angleDeg).toFixed(0),Number(t.Em).toFixed(1),Number(t.Erms).toFixed(1),Number(t.e).toFixed(1),Number(t.phi).toFixed(4)].join(','));
    });
    return lines;
  }

  var api={
    VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,POS_LABELS:POS_LABELS,
    normDeg:normDeg,valid:valid,positionCode:positionCode,calc:calc,instantAt:instantAt,series:series,
    positionText:positionText,formulaText:formulaText,captionText:captionText,conclusionText:conclusionText,
    comparePeakText:comparePeakText,compareRmsText:compareRmsText,recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,
    state:{N:DEFAULT.N,B:DEFAULT.B,S:DEFAULT.S,f:DEFAULT.f,angle:DEFAULT.angle,playing:false,visible:false,result:null,trials:[]}
  };
  if(typeof module!=='undefined'&&module.exports){ module.exports=api; }
  if(typeof window==='undefined'||typeof document==='undefined') return;

  var state=api.state;
  var els=null, geom={w:0,h:0};
  var raf=0,lastTs=0,noteTimer=0;

  function isVisible(){
    var wrap=document.getElementById('phy-ac');
    var view=document.getElementById('view-phy');
    return !!wrap && wrap.style.display!=='none' && !!view && view.classList.contains('on');
  }
  function cacheEls(){
    els={
      canvas:$('#acCanvas'),
      N:$('#acN'),B:$('#acB'),S:$('#acS'),f:$('#acF'),angle:$('#acAngle'),
      NVal:$('#acNVal'),BVal:$('#acBVal'),SVal:$('#acSVal'),fVal:$('#acFVal'),angleVal:$('#acAngleVal'),
      pos:$('#acPos'),
      mEm:$('#acMEm'),mErms:$('#acMErms'),mE:$('#acME'),mPhi:$('#acMPhi'),
      mT:$('#acMT'),mF:$('#acMF'),mPhiMax:$('#acMPhiMax'),
      caption:$('#acCaption'),formula:$('#acFormula'),conclusion:$('#acConclusion'),warn:$('#acWarn'),
      cmpPeak:$('#acCmpPeak'),cmpRms:$('#acCmpRms'),
      run:$('#acRun'),reset:$('#acReset'),save:$('#acSave'),full:$('#acFullLink'),
      saveMsg:$('#acSaveMsg'),record:$('#acRecord'),csv:$('#acCsv'),rows:$('#acRows'),count:$('#acCount')
    };
  }
  function updateUi(quick){
    if(!els) return;
    var r=calc(state.N,state.B,state.S,state.f,state.angle);
    state.result=r; api.state.result=r;
    if(!r) return;
    if(els.NVal) els.NVal.textContent=r.N+' 匝';
    if(els.BVal) els.BVal.textContent=r.B.toFixed(1)+' T';
    if(els.SVal) els.SVal.textContent=r.S.toFixed(0)+' cm²';
    if(els.fVal) els.fVal.textContent=r.f.toFixed(0)+' Hz';
    if(els.angleVal) els.angleVal.textContent=r.angleDeg.toFixed(0)+'°';
    if(els.pos) els.pos.textContent=r.posLabel;
    if(els.mEm) els.mEm.textContent=r.Em.toFixed(1)+' V';
    if(els.mErms) els.mErms.textContent=r.Erms.toFixed(1)+' V';
    if(els.mE) els.mE.textContent=r.e.toFixed(1)+' V';
    if(els.mPhi) els.mPhi.textContent=r.phi.toFixed(4)+' Wb';
    if(els.mT) els.mT.textContent=r.period.toFixed(3)+' s';
    if(els.mF) els.mF.textContent=r.f.toFixed(0)+' Hz';
    if(els.mPhiMax) els.mPhiMax.textContent=r.PhiMax.toFixed(4)+' Wb';
    if(els.caption) els.caption.textContent=captionText(r);
    if(els.formula) els.formula.textContent=formulaText(r);
    if(els.conclusion) els.conclusion.textContent=conclusionText(r);
    if(els.warn) els.warn.textContent=positionText(r);
    if(els.cmpPeak) els.cmpPeak.textContent=comparePeakText(r);
    if(els.cmpRms) els.cmpRms.textContent=compareRmsText(r);
    if(state.playing && els.angle) els.angle.value=String(Math.round(state.angle)%360);
    draw();
    if(quick) return;
    if(noteTimer) clearTimeout(noteTimer);
    noteTimer=setTimeout(function(){
      if(window.LabPageNotes&&window.LabPageNotes.sync){ try{ window.LabPageNotes.sync(); }catch(e){ /* ignore */ } }
    },220);
  }
  function syncFromState(){
    if(!els) return;
    if(els.N) els.N.value=String(state.N);
    if(els.B) els.B.value=String(state.B);
    if(els.S) els.S.value=String(state.S);
    if(els.f) els.f.value=String(state.f);
    if(els.angle) els.angle.value=String(Math.round(state.angle));
  }
  function renderTrials(){
    if(!els||!els.rows) return;
    if(els.count) els.count.textContent=state.trials.length+' 组';
    if(!state.trials.length){
      els.rows.innerHTML='<tr><td colspan="10" class="note">转动线圈或拖动“转角 θ”，点击“记录一组数据”，可对比不同 N、B、S、f 下的峰值电动势与瞬时值。</td></tr>';
      return;
    }
    els.rows.innerHTML=state.trials.map(function(t){
      return '<tr><td>'+t.n+'</td><td>'+t.N+'</td><td>'+Number(t.B).toFixed(1)+'</td><td>'+Number(t.S).toFixed(0)+'</td><td>'+Number(t.f).toFixed(0)+'</td><td>'+Number(t.angleDeg).toFixed(0)+'</td><td>'+Number(t.Em).toFixed(1)+'</td><td>'+Number(t.Erms).toFixed(1)+'</td><td>'+Number(t.e).toFixed(1)+'</td><td>'+Number(t.phi).toFixed(4)+'</td></tr>';
    }).join('');
  }
  function addTrial(){
    var r=calc(state.N,state.B,state.S,state.f,state.angle);
    if(!r) return null;
    var tr=trialOf(r,state.trials.length+1);
    state.trials.push(tr);
    renderTrials();
    if(els&&els.saveMsg) els.saveMsg.textContent='已记入测量表第 '+tr.n+' 组：θ='+tr.angleDeg.toFixed(0)+'°（'+tr.posLabel+'）/ Em='+tr.Em.toFixed(1)+' V / e='+tr.e.toFixed(1)+' V / Φ='+tr.phi.toFixed(4)+' Wb。';
    return tr;
  }
  function exportCsv(){
    if(els&&!state.trials.length) addTrial();
    var lines=csvOf(state.trials);
    if(T.downloadCsv) T.downloadCsv('交变电流-测量数据.csv',lines);
    if(els&&els.saveMsg) els.saveMsg.textContent='已导出「交变电流-测量数据.csv」（'+state.trials.length+' 组）。';
    return lines;
  }
  function saveRecord(){
    if(!els) return null;
    var r=calc(state.N,state.B,state.S,state.f,state.angle);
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
    if(els.saveMsg) els.saveMsg.textContent='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「交变电流」· 学科物理 · 电学平台工位）。':'已写入实验记录本。');
    return {record:rec,bridgeOk:bridgeOk};
  }

  function setRunLabel(txt){ if(els&&els.run) els.run.textContent=txt; }
  function stopRaf(){ if(raf){ cancelAnimationFrame(raf); raf=0; } lastTs=0; }
  function stopRun(){
    state.playing=false; api.state.playing=false;
    stopRaf();
  }
  function startRun(){
    if(!isVisible()) return;
    state.playing=true; api.state.playing=true; lastTs=0; setRunLabel('⏸ 暂停转动演示');
    if(!raf) raf=requestAnimationFrame(tick);
  }
  function toggleRun(){
    if(state.playing){ stopRun(); setRunLabel('▶ 继续转动演示'); }
    else startRun();
  }
  function tick(ts){
    if(!state.playing||!isVisible()){ state.playing=false; raf=0; lastTs=0; setRunLabel('▶ 开始转动演示'); return; }
    if(!lastTs) lastTs=ts;
    var dt=Math.min(0.05,(ts-lastTs)/1000); lastTs=ts;
    var degPerSec=2*Math.PI*state.f*SLOW*180/Math.PI;
    state.angle=(state.angle+dt*degPerSec)%360; api.state.angle=state.angle;
    updateUi(true);
    if(state.playing) raf=requestAnimationFrame(tick);
  }
  function resetAll(){
    stopRun();
    state.N=DEFAULT.N; state.B=DEFAULT.B; state.S=DEFAULT.S; state.f=DEFAULT.f; state.angle=DEFAULT.angle;
    syncFromState(); renderTrials(); setRunLabel('▶ 开始转动演示'); updateUi();
    if(els&&els.saveMsg) els.saveMsg.textContent='已复位：N=100 匝、B=0.5 T、S=200 cm²、f=50 Hz、转角 θ=0°（中性面）。';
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
    ctx.fillStyle='rgba(8,17,28,.9)';
    rrect(ctx,x,y,w,h,12); ctx.fill();
    ctx.strokeStyle=color; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle=color; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(text,x+w/2,y+h/2+0.5);
    ctx.textBaseline='alphabetic';
  }
  function arrowHead(ctx,x,y,ang,size,color){
    ctx.save(); ctx.translate(x,y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(-size,-size*0.55); ctx.lineTo(-size,size*0.55); ctx.closePath();
    ctx.fillStyle=color; ctx.fill(); ctx.restore();
  }
  function drawGenerator(ctx,x0,x1,cy,radPx,r,narrow){
    var pw=narrow?22:26;
    var top=cy-(radPx+22), bot=cy+(radPx+22);
    var cx=(x0+x1)/2;
    rrect(ctx,x0,top,x1-x0,bot-top,14);
    ctx.fillStyle='rgba(10,22,38,.72)'; ctx.fill();
    ctx.strokeStyle='rgba(120,160,200,.35)'; ctx.lineWidth=1; ctx.stroke();

    var pt=top+10, pb=bot-10, ph=pb-pt;
    var gN=ctx.createLinearGradient(x0+6,0,x0+6+pw,0); gN.addColorStop(0,'#9c2b33'); gN.addColorStop(1,'#5e181d');
    rrect(ctx,x0+6,pt,pw,ph,6); ctx.fillStyle=gN; ctx.fill(); ctx.strokeStyle='rgba(255,150,150,.55)'; ctx.stroke();
    var gS=ctx.createLinearGradient(x1-6-pw,0,x1-6,0); gS.addColorStop(0,'#173764'); gS.addColorStop(1,'#2e63ae');
    rrect(ctx,x1-6-pw,pt,pw,ph,6); ctx.fillStyle=gS; ctx.fill(); ctx.strokeStyle='rgba(150,200,255,.55)'; ctx.stroke();
    ctx.font='700 16px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle='#ffe1e1'; ctx.fillText('N',x0+6+pw/2,cy);
    ctx.fillStyle='#dcecff'; ctx.fillText('S',x1-6-pw/2,cy);

    var fx0=x0+6+pw+4, fx1=x1-6-pw-4;
    var rows=narrow?3:4;
    for(var i=0;i<rows;i++){
      var yy=top+24+(ph-34)*i/(rows-1);
      ctx.strokeStyle='rgba(140,196,255,.42)'; ctx.lineWidth=1.2;
      ctx.beginPath(); ctx.moveTo(fx0,yy); ctx.lineTo(fx1,yy); ctx.stroke();
      arrowHead(ctx,fx0+(fx1-fx0)*0.34,yy,0,5,'rgba(140,196,255,.62)');
      arrowHead(ctx,fx0+(fx1-fx0)*0.74,yy,0,5,'rgba(140,196,255,.62)');
    }
    ctx.font='600 10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    ctx.fillStyle='#8cc4ff'; ctx.fillText('匀强磁场 B',cx,top+16);
    ctx.fillStyle='#8fb0c8'; ctx.textAlign='right'; ctx.fillText('↻ 匀速转动',x1-10,bot-8);

    var a=r.angleRad, nx=Math.cos(a), ny=Math.sin(a), dx=-Math.sin(a), dy=Math.cos(a);
    var half=radPx*0.92, th=4.2;
    var pts=[
      {x:cx-dx*half-nx*th,y:cy-dy*half-ny*th},
      {x:cx+dx*half-nx*th,y:cy+dy*half-ny*th},
      {x:cx+dx*half+nx*th,y:cy+dy*half+ny*th},
      {x:cx-dx*half+nx*th,y:cy-dy*half+ny*th}
    ];
    ctx.save(); ctx.shadowColor='#f2c14e'; ctx.shadowBlur=10;
    ctx.beginPath(); ctx.moveTo(pts[0].x,pts[0].y);
    for(var k=1;k<4;k++) ctx.lineTo(pts[k].x,pts[k].y);
    ctx.closePath(); ctx.fillStyle='rgba(242,193,78,.24)'; ctx.fill();
    ctx.strokeStyle='#f2c14e'; ctx.lineWidth=2.6; ctx.lineJoin='round'; ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx-dx*half,cy-dy*half,3.4,0,Math.PI*2); ctx.fillStyle='#ffe6a6'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx+dx*half,cy+dy*half,3.4,0,Math.PI*2); ctx.fill();

    var nxTip=cx+nx*radPx*0.68, nyTip=cy+ny*radPx*0.68;
    ctx.save(); ctx.setLineDash([5,4]); ctx.strokeStyle='#7fe0d0'; ctx.lineWidth=1.8;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(nxTip,nyTip); ctx.stroke(); ctx.restore();
    arrowHead(ctx,nxTip,nyTip,a,7,'#7fe0d0');
    ctx.font='700 12px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#7fe0d0'; ctx.textAlign='left'; ctx.textBaseline='alphabetic';
    ctx.fillText('n',nxTip+6+ (nx<0?-16:0),nyTip+ (ny<0?-4:12));

    var arcR=Math.min(30,radPx*0.38);
    if(a>0.02){
      ctx.beginPath(); ctx.arc(cx,cy,arcR,0,a,false);
      ctx.strokeStyle='rgba(255,255,255,.55)'; ctx.lineWidth=1.4; ctx.stroke();
      var mid=a/2;
      ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#e6edf3'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText('θ='+r.angleDeg.toFixed(0)+'°',cx+Math.cos(mid)*(arcR+22),cy+Math.sin(mid)*(arcR+22));
      ctx.textBaseline='alphabetic';
    }
    ctx.beginPath(); ctx.arc(cx,cy,4,0,Math.PI*2); ctx.fillStyle='#0b1728'; ctx.fill();
    ctx.strokeStyle='#dbe7f3'; ctx.lineWidth=1.5; ctx.stroke();
    if(!narrow){
      var st=r.posCode==='neutral'?'中性面 · Φ 最大 · e = 0':(r.posCode==='peak'?'峰值位置 · Φ = 0 · |e| = Em':'一般位置 · e = Em·sin θ');
      pill(ctx,st,cx,Math.min(geom.h-44,bot+24),r.posCode==='peak'?'#f2c14e':'#7fe0d0');
    }
  }
  function drawWave(ctx,x0,x1,y0,y1,cfg){
    var compact=!!cfg.compact;
    var xa=x0+42, xb=x1-8, yt=y0+20, yb=y1-16, ym=(yt+yb)/2, amp=(yb-yt)/2;
    rrect(ctx,x0,y0,x1-x0,y1-y0,10);
    ctx.fillStyle='rgba(7,17,30,.72)'; ctx.fill();
    ctx.strokeStyle='rgba(120,160,200,.22)'; ctx.lineWidth=1; ctx.stroke();

    ctx.font='600 10px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textBaseline='alphabetic';
    ctx.textAlign='left'; ctx.fillStyle=cfg.color; ctx.fillText(cfg.title,x0+10,y0+13);
    ctx.textAlign='right'; ctx.fillStyle=cfg.color;
    ctx.fillText(cfg.valueText,x1-10,y0+13);

    ctx.strokeStyle='rgba(139,155,176,.35)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(xa,yt); ctx.lineTo(xa,yb); ctx.lineTo(xb,yb); ctx.stroke();
    ctx.save(); ctx.setLineDash([3,4]); ctx.strokeStyle='rgba(139,155,176,.25)';
    ctx.beginPath(); ctx.moveTo(xa,ym); ctx.lineTo(xb,ym); ctx.stroke(); ctx.restore();

    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='right'; ctx.fillStyle='#8fb0c8';
    ctx.fillText(cfg.peakLabel,xa-4,yt+3);
    ctx.fillText('0',xa-4,ym+3);
    ctx.fillText(cfg.negLabel,xa-4,yb+3);

    ctx.beginPath();
    for(var deg=0;deg<=360;deg++){
      var v=cfg.fn(deg);
      var px=xa+(deg/360)*(xb-xa), py=ym-(v/cfg.vpeak)*amp;
      if(deg===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.strokeStyle=cfg.color; ctx.lineWidth=2; ctx.lineJoin='round'; ctx.stroke();

    var mdeg=cfg.markerDeg, mv=cfg.fn(mdeg);
    var mx=xa+(mdeg/360)*(xb-xa), my=ym-(mv/cfg.vpeak)*amp;
    ctx.save(); ctx.setLineDash([3,3]); ctx.strokeStyle='rgba(255,255,255,.35)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(mx,yt); ctx.lineTo(mx,yb); ctx.stroke(); ctx.restore();
    ctx.beginPath(); ctx.arc(mx,my,5.5,0,Math.PI*2); ctx.fillStyle='rgba(255,255,255,.14)'; ctx.fill();
    ctx.beginPath(); ctx.arc(mx,my,3.2,0,Math.PI*2); ctx.fillStyle=cfg.color; ctx.fill();

    ctx.font='9px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8fb0c8'; ctx.textAlign='center';
    ctx.fillText('0',xa,yb+12);
    ctx.fillText('T/2',xa+(xb-xa)/2,yb+12);
    ctx.fillText('T',xb,yb+12);
    if(!compact){
      ctx.strokeStyle='rgba(139,155,176,.35)'; ctx.lineWidth=1;
      [0.25,0.75].forEach(function(f){ var tx=xa+f*(xb-xa); ctx.beginPath(); ctx.moveTo(tx,ym-4); ctx.lineTo(tx,ym+4); ctx.stroke(); });
    }
  }
  function draw(){
    if(!els||!els.canvas||!fitCanvas) return;
    var cv=els.canvas;
    var size=fitCanvas(cv);
    var W=size.w,H=size.h;
    if(W<10||H<10) return;
    geom.w=W; geom.h=H;
    var ctx=cv.getContext('2d');
    var narrow=W<560;
    var r=calc(state.N,state.B,state.S,state.f,state.angle)||calc(DEFAULT.N,DEFAULT.B,DEFAULT.S,DEFAULT.f,DEFAULT.angle);

    var bg=ctx.createLinearGradient(0,0,0,H);
    bg.addColorStop(0,'#08111d'); bg.addColorStop(1,'#0c1a2b');
    ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(140,180,220,.06)'; ctx.lineWidth=1;
    for(var gx0=30;gx0<W;gx0+=42){ ctx.beginPath(); ctx.moveTo(gx0,0); ctx.lineTo(gx0,H); ctx.stroke(); }
    for(var gy0=26;gy0<H;gy0+=42){ ctx.beginPath(); ctx.moveTo(0,gy0); ctx.lineTo(W,gy0); ctx.stroke(); }

    if(narrow){
      var bx0=14, bx1=W-14, cy=88;
      var radN=Math.min(58,(bx1-bx0-24-44)/2);
      drawGenerator(ctx,bx0,bx1,cy,radN,r,true);
      ctx.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#dbe7f3'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
      ctx.fillText('θ='+r.angleDeg.toFixed(0)+'° · e='+r.e.toFixed(1)+' V · Φ='+r.phi.toFixed(4)+' Wb',W/2,182);
      drawWave(ctx,14,W-14,190,H-14,{
        compact:true,title:'e–t 图像 · e / V',valueText:'e = '+r.e.toFixed(1)+' V',color:'#7fe0d0',
        fn:function(deg){ return r.Em*Math.sin(deg*Math.PI/180); },vpeak:r.Em,
        peakLabel:'+'+r.Em.toFixed(0),negLabel:'-'+r.Em.toFixed(0),markerDeg:r.angleDeg
      });
    }else{
      var x0=14, x1=W*0.47, cy2=H*0.49;
      var radD=Math.min(86,(x1-x0-24-52)/2);
      drawGenerator(ctx,x0,x1,cy2,radD,r,false);
      var gx0=W*0.52, gx1=W-24;
      drawWave(ctx,gx0,gx1,58,170,{
        compact:false,title:'e–t 图像 · e / V',valueText:'e = '+r.e.toFixed(1)+' V',color:'#7fe0d0',
        fn:function(deg){ return r.Em*Math.sin(deg*Math.PI/180); },vpeak:r.Em,
        peakLabel:'+'+r.Em.toFixed(0)+' V',negLabel:'-'+r.Em.toFixed(0)+' V',markerDeg:r.angleDeg
      });
      drawWave(ctx,gx0,gx1,206,310,{
        compact:false,title:'Φ–t 图像 · Φ / Wb',valueText:'Φ = '+r.phi.toFixed(4)+' Wb',color:'#8cc4ff',
        fn:function(deg){ return r.PhiMax*Math.cos(deg*Math.PI/180); },vpeak:r.PhiMax,
        peakLabel:'+'+r.PhiMax.toFixed(3),negLabel:'-'+r.PhiMax.toFixed(3),markerDeg:r.angleDeg
      });
      ctx.font='11px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#6f859c'; ctx.textAlign='center';
      ctx.fillText('矩形线圈在匀强磁场中匀速转动 → 滑环与电刷输出正弦式交变电流；e 与 Φ 相位相差 90°',W/2,H-12);
    }
  }

  function bind(){
    cacheEls();
    if(!els.canvas) return;
    if(els.N) els.N.addEventListener('input',function(){ state.N=parseInt(els.N.value,10)||DEFAULT.N; updateUi(); });
    if(els.B) els.B.addEventListener('input',function(){ state.B=parseFloat(els.B.value)||DEFAULT.B; updateUi(); });
    if(els.S) els.S.addEventListener('input',function(){ state.S=parseFloat(els.S.value)||DEFAULT.S; updateUi(); });
    if(els.f) els.f.addEventListener('input',function(){ state.f=parseFloat(els.f.value)||DEFAULT.f; updateUi(); });
    if(els.angle) els.angle.addEventListener('input',function(){
      stopRun(); setRunLabel('▶ 开始转动演示');
      state.angle=parseFloat(els.angle.value); if(!isFinite(state.angle)) state.angle=0;
      updateUi();
    });
    if(els.run) els.run.addEventListener('click',toggleRun);
    if(els.reset) els.reset.addEventListener('click',resetAll);
    if(els.save) els.save.addEventListener('click',saveRecord);
    if(els.record) els.record.addEventListener('click',addTrial);
    if(els.csv) els.csv.addEventListener('click',exportCsv);
    window.addEventListener('resize',function(){ if(isVisible()) draw(); });
    syncFromState();
    renderTrials();
  }

  api.onShow=function(){ state.visible=true; api.state.visible=true; updateUi(); };
  api.onHide=function(){ state.visible=false; api.state.visible=false; stopRun(); setRunLabel('▶ 开始转动演示'); };
  api.draw=draw;
  api.startRun=startRun;
  api.stopRun=stopRun;
  api.resetAll=resetAll;
  api.addTrial=addTrial;
  api.exportCsv=exportCsv;
  api.saveRecord=saveRecord;
  api.isVisible=isVisible;
  window.PhyAC=api;
  bind();
})();
