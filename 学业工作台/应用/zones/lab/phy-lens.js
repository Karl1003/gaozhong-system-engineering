(function(){
  'use strict';
  var T=(typeof window!=='undefined'&&window.LabTools)||{};
  var $=T.$||function(s,r){return (r||document).querySelector(s)};
  var $$=T.$$||function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var fitCanvas=T.fitCanvas;
  var VERSION='1.1.0';
  var DEFAULT={u:30,f:10,h:6,screen:15};
  var RANGE={uMin:2,uMax:50,fMin:5,fMax:15,hMin:3,hMax:10,screenMin:5,screenMax:60,half:60};
  var ROW_APPS={'u>2f':'照相机（u > 2f）','u=2f':'等大实像 · 测焦距（u = 2f）','f<u<2f':'投影仪 / 幻灯机（f < u < 2f）','u=f':'不成像（u = f）','u<f':'放大镜（u < f）'};
  var ROW_SHORT={'u>2f':'照相机','u=2f':'测焦距','f<u<2f':'投影仪','u=f':'探照灯','u<f':'放大镜'};

  function classify(u,f){
    if(Math.abs(u-f)<=1e-6) return 'u=f';
    if(Math.abs(u-2*f)<=1e-6) return 'u=2f';
    if(u>2*f) return 'u>2f';
    if(u>f) return 'f<u<2f';
    return 'u<f';
  }
  function calc(u,f,h){
    u=Number(u); f=Number(f); h=Number(h);
    if(!(u>0&&f>0&&h>0)) return null;
    var row=classify(u,f);
    if(row==='u=f'){
      return {u:u,f:f,h:h,row:row,noImage:true,v:Infinity,absV:Infinity,mag:Infinity,hi:Infinity,real:false,inverted:false,size:'',nature:'不成像',app:ROW_APPS[row]};
    }
    var v=u*f/(u-f);
    var mag=Math.abs(v/u);
    var hi=mag*h;
    var real=v>0;
    var size=mag>1+1e-9?'放大':(mag<1-1e-9?'缩小':'等大');
    var nature=(real?'倒立':'正立')+size+(real?'实像':'虚像');
    return {u:u,f:f,h:h,row:row,noImage:false,v:v,absV:Math.abs(v),mag:mag,hi:hi,real:real,inverted:real,size:size,nature:nature,app:ROW_APPS[row]};
  }
  function conclusionText(r){
    if(!r) return '—';
    var u=r.u.toFixed(1), f=r.f.toFixed(1), h=r.h.toFixed(1);
    if(r.noImage) return 'u = f = '+f+' cm：从焦点发出的光经凸透镜折射后平行射出，不能会聚成像（不成像，像距无穷远）。';
    var v=r.v.toFixed(1), hi=r.hi.toFixed(1);
    if(r.row==='u>2f') return 'u = '+u+' cm > 2f = '+(2*r.f).toFixed(1)+' cm：成倒立、缩小的实像，像距 v = '+v+' cm 落在 f 与 2f 之间，像高 '+hi+' cm；应用：照相机。';
    if(r.row==='u=2f') return 'u = 2f = '+u+' cm：成倒立、等大的实像，v = 2f = '+v+' cm，像高 '+hi+' cm；可用来测焦距。';
    if(r.row==='f<u<2f') return 'f = '+f+' cm < u = '+u+' cm < 2f = '+(2*r.f).toFixed(1)+' cm：成倒立、放大的实像，像距 v = '+v+' cm > 2f，像高 '+hi+' cm；应用：投影仪 / 幻灯机。';
    return 'u = '+u+' cm < f = '+f+' cm：成正立、放大的虚像，虚像与物同侧（v = '+v+' cm，虚像距 '+r.absV.toFixed(1)+' cm），像高 '+hi+' cm，放大率 '+r.mag.toFixed(2)+' 倍；应用：放大镜，光屏上接不到虚像。';
  }
  function captionText(r){
    if(!r) return '—';
    if(r.noImage) return 'u = f：平行于主光轴的光折射后过焦点 F，过光心的光方向不变；两条折射光线平行射出，不相交，不成像。';
    if(r.real) return 'u = '+r.u.toFixed(1)+' cm，f = '+r.f.toFixed(1)+' cm：平行主光轴的光折射后过焦点 F，过光心的光方向不变，两线交于透镜另一侧，交点即倒立实像的像点（v = '+r.v.toFixed(1)+' cm）。';
    return 'u = '+r.u.toFixed(1)+' cm < f = '+r.f.toFixed(1)+' cm：折射光线向右发散，两条折射光线的反向延长线（虚线）交于物体同侧，形成正立放大的虚像（|v| = '+r.absV.toFixed(1)+' cm）。';
  }
  function formulaText(r){
    if(!r) return '1/f = 1/u + 1/v → v = uf/(u − f)';
    if(r.noImage) return 'u = f → 1/v = 0，v → ∞（不成像）';
    return '1/f = 1/u + 1/v　（f = '+r.f.toFixed(1)+' cm，u = '+r.u.toFixed(1)+' cm → v = '+r.v.toFixed(1)+' cm）';
  }
  function screenStatus(r,pos){
    pos=Number(pos);
    if(!r) return {status:'none',ok:false,diff:Infinity,label:'—'};
    if(r.noImage) return {status:'none',ok:false,diff:Infinity,label:'u = f，折射光平行射出，光屏接不到像'};
    if(!r.real) return {status:'none',ok:false,diff:Infinity,label:'虚像与物同侧，光屏接不到虚像（需从透镜另一侧观察）'};
    if(r.absV>RANGE.half) return {status:'blur',ok:false,diff:r.absV-pos,label:'像距 '+r.v.toFixed(1)+' cm 超出 60 cm 光具座，光屏无法承接'};
    var diff=Math.abs(pos-r.v);
    if(diff<=0.6) return {status:'clear',ok:true,diff:diff,label:'光屏在 v = '+r.v.toFixed(1)+' cm 处，像清晰'};
    return {status:'blur',ok:false,diff:diff,label:'光屏上是模糊光斑，'+(pos<r.v?'向右':'向左')+'移动光屏 '+diff.toFixed(1)+' cm 到 v = '+r.v.toFixed(1)+' cm 处'};
  }
  function recordOf(r){
    var experiment='凸透镜成像 · u='+r.u.toFixed(1)+' cm / f='+r.f.toFixed(1)+' cm';
    var summary=r.noImage
      ? 'u=f='+r.f.toFixed(1)+' cm；折射光平行射出，不成像'
      : 'v='+r.v.toFixed(1)+' cm；'+r.nature+'；'+ROW_SHORT[r.row]+'；像高 '+r.hi.toFixed(1)+' cm';
    return {
      lab:'物理',
      experiment:experiment,
      summary:summary,
      bridge:{source:'phy-lens',subject:'phy',stationId:'optics',experiment:experiment,summary:summary}
    };
  }

  var api={VERSION:VERSION,DEFAULT:DEFAULT,RANGE:RANGE,classify:classify,calc:calc,screenStatus:screenStatus,conclusionText:conclusionText,captionText:captionText,formulaText:formulaText,recordOf:recordOf,state:{u:DEFAULT.u,f:DEFAULT.f,h:DEFAULT.h,screen:DEFAULT.screen,demo:false,visible:false,result:null,screenState:null,trials:[]}};
  if(typeof module!=='undefined'&&module.exports){ module.exports=api; }
  if(typeof window==='undefined'||typeof document==='undefined') return;

  var state=api.state;
  var els=null, geom={lensX:0,axisY:0,scale:1,w:0,h:0};
  var dragging=false, dragMode='';
  var demoU=0,demoLast=0,demoRaf=0,noteTimer=0;

  function isVisible(){
    var wrap=document.getElementById('phy-lens');
    var view=document.getElementById('view-phy');
    return !!wrap && wrap.style.display!=='none' && !!view && view.classList.contains('on');
  }
  function cacheEls(){
    els={
      canvas:$('#lensCanvas'),
      u:$('#lensU'), f:$('#lensF'), h:$('#lensH'),
      uVal:$('#lensUVal'), fVal:$('#lensFVal'), hVal:$('#lensHVal'),
      mu:$('#lensMu'), mv:$('#lensMv'), mhi:$('#lensMhi'), mnature:$('#lensMnature'),
      app:$('#lensApp'), row:$('#lensRow'), conclusion:$('#lensConclusion'),
      formula:$('#lensFormula'), caption:$('#lensCaption'), warn:$('#lensWarn'),
      saveMsg:$('#lensSaveMsg'), demo:$('#lensDemo'), reset:$('#lensReset'), save:$('#lensSave'), full:$('#lensFullLink'),
      screen:$('#lensScreen'), screenVal:$('#lensScreenVal'), screenStatus:$('#lensScreenStatus'), focusScreen:$('#lensFocusScreen'),
      record:$('#lensRecord'), csv:$('#lensCsv'), rows:$('#lensRows'), count:$('#lensCount')
    };
  }
  function updateUi(){
    if(!els) return;
    var r=calc(state.u,state.f,state.h);
    state.result=r;
    els.uVal.textContent=state.u.toFixed(1)+' cm';
    els.fVal.textContent=state.f.toFixed(1)+' cm';
    els.hVal.textContent=state.h.toFixed(1)+' cm';
    if(els.screenVal) els.screenVal.textContent=state.screen.toFixed(1)+' cm';
    var ss=screenStatus(r,state.screen);
    state.screenState=ss; api.state.screenState=ss;
    if(els.screenStatus) els.screenStatus.textContent=ss.label;
    els.mu.textContent=state.u.toFixed(1)+' cm';
    if(r.noImage){
      els.mv.textContent='∞（不成像）';
      els.mhi.textContent='—';
      els.mnature.textContent='不成像';
    } else {
      els.mv.textContent=(r.v>0?'':'−')+r.absV.toFixed(1)+' cm'+(r.v<0?'（虚像）':'');
      els.mhi.textContent=r.hi.toFixed(1)+' cm';
      els.mnature.textContent=r.nature;
    }
    els.app.textContent=r.app;
    els.conclusion.textContent=conclusionText(r);
    els.formula.textContent=formulaText(r);
    els.caption.textContent=captionText(r);
    var rows=$$('#phy-lens [data-lens-row]');
    rows.forEach(function(tr){ tr.classList.toggle('on',tr.getAttribute('data-lens-row')===r.row); });
    if(els.warn) els.warn.textContent='可以直接在光路图上左右拖动左侧绿色物体改变物距、拖动右侧光屏找清晰像；三条特殊光线相交于像点。'+(r.real&&r.absV>RANGE.half?' 当前像距超出 60 cm 视野，图中在右边缘标出像的位置。':(r.noImage?' 当前 u = f，折射光平行射出，不成像。':''));
    if(window.LabPageNotes&&window.LabPageNotes.sync){ clearTimeout(noteTimer); noteTimer=setTimeout(window.LabPageNotes.sync,90); }
    draw();
  }
  function syncFromState(){
    if(!els) return;
    els.u.value=String(state.u);
    els.f.value=String(state.f);
    els.h.value=String(state.h);
    if(els.screen) els.screen.value=String(state.screen);
    updateUi();
  }
  function renderTrials(){
    if(!els||!els.rows) return;
    if(els.count) els.count.textContent=state.trials.length+' 组';
    if(!state.trials.length){
      els.rows.innerHTML='<tr><td colspan="6" class="note">调好物距与光屏后点击“记录一组数据”</td></tr>';
      return;
    }
    els.rows.innerHTML=state.trials.map(function(t,i){
      return '<tr><td>'+(i+1)+'</td><td>'+t.u.toFixed(1)+'</td><td>'+t.f.toFixed(1)+'</td><td>'+(t.v==null?'∞':t.v.toFixed(1))+'</td><td>'+(t.hi==null?'—':t.hi.toFixed(1))+'</td><td>'+t.nature+'</td></tr>';
    }).join('');
  }
  function addTrial(){
    var r=calc(state.u,state.f,state.h);
    if(!r||!els) return null;
    var ss=screenStatus(r,state.screen);
    var row={u:Math.round(r.u*10)/10,f:Math.round(r.f*10)/10,v:r.noImage?null:Math.round(r.v*10)/10,hi:r.noImage?null:Math.round(r.hi*10)/10,nature:r.nature,screen:ss.status};
    state.trials.push(row); api.state.trials=state.trials;
    renderTrials();
    if(els.saveMsg) els.saveMsg.textContent='已记录第 '+state.trials.length+' 组：u='+row.u.toFixed(1)+' cm，f='+row.f.toFixed(1)+' cm，'+(row.v==null?'不成像':'v='+row.v.toFixed(1)+' cm')+'，'+row.nature+'。';
    return row;
  }
  function exportCsv(){
    if(!els) return '';
    if(!state.trials.length){ if(els.saveMsg) els.saveMsg.textContent='暂无测量数据：先点击“记录一组数据”。'; return ''; }
    var lines=['次数,u/cm,f/cm,v/cm,像高/cm,像的性质,光屏'];
    state.trials.forEach(function(t,i){
      lines.push([i+1,t.u.toFixed(1),t.f.toFixed(1),t.v==null?'Infinity':t.v.toFixed(1),t.hi==null?'':t.hi.toFixed(1),t.nature,t.screen].join(','));
    });
    if(T&&T.downloadCsv) T.downloadCsv('凸透镜成像-测量数据.csv',lines);
    if(els.saveMsg) els.saveMsg.textContent='已导出 '+state.trials.length+' 组测量数据（凸透镜成像-测量数据.csv）。';
    return lines.join('\n');
  }
  function focusScreen(){
    if(!els) return false;
    var r=calc(state.u,state.f,state.h);
    if(!r||r.noImage||!r.real||r.absV>RANGE.half-0.5){
      if(els.saveMsg) els.saveMsg.textContent=r&&r.noImage?'u = f 时折射光平行射出，光屏接不到像。':(!r||!r.real?'虚像与物同侧，光屏接不到虚像。':'像距超出 60 cm 光具座，光屏无法承接。');
      return false;
    }
    var target=Math.max(RANGE.screenMin,Math.min(RANGE.screenMax,Math.round(r.v*2)/2));
    state.screen=target;
    if(els.screen) els.screen.value=String(target);
    updateUi();
    if(els.saveMsg) els.saveMsg.textContent='已把光屏移到 '+target.toFixed(1)+' cm 处，像清晰。';
    return true;
  }
  function arrowHead(ctx,x,y,fx,fy,size,color){
    var ang=Math.atan2(y-fy,x-fx);
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(x-size*Math.cos(ang-0.45),y-size*Math.sin(ang-0.45));
    ctx.lineTo(x-size*Math.cos(ang+0.45),y-size*Math.sin(ang+0.45));
    ctx.closePath();
    ctx.fill();
  }
  function draw(){
    if(!els||!els.canvas||!isVisible()) return;
    var cv=els.canvas;
    var size=fitCanvas(cv);
    if(!size.w||!size.h) return;
    var W=size.w,H=size.h,ctx=cv.getContext('2d');
    ctx.clearRect(0,0,W,H);
    var margin=W<420?12:20;
    var half=RANGE.half;
    var lensX=W/2, axisY=H*0.56;
    var scale=(W/2-margin)/half;
    geom={lensX:lensX,axisY:axisY,scale:scale,w:W,h:H};
    var narrow=W<480, yScale=narrow?scale*1.5:scale;
    function X(cm){ return lensX+cm*scale; }
    function Y(cm){ return axisY-cm*yScale; }
    var r=state.result||calc(state.u,state.f,state.h);
    if(!r) return;

    ctx.strokeStyle='rgba(139,155,176,.06)'; ctx.lineWidth=1;
    for(var gx=0;gx<W;gx+=40){ ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,H); ctx.stroke(); }
    for(var gy=0;gy<H;gy+=40){ ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(W,gy); ctx.stroke(); }

    ctx.strokeStyle='#3a4d64'; ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.moveTo(margin,axisY); ctx.lineTo(W-margin-8,axisY); ctx.stroke();
    arrowHead(ctx,W-margin,axisY,W-margin-14,axisY,7,'#3a4d64');
    ctx.fillStyle='#8b9bb0'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='left';
    ctx.fillText('主光轴',W-margin-42,axisY-8);

    var lensTop=axisY-0.30*H, lensBot=axisY+0.30*H;
    ctx.strokeStyle='#8cc4ff'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(lensX,lensTop); ctx.lineTo(lensX,lensBot); ctx.stroke();
    arrowHead(ctx,lensX,lensTop-6,lensX,lensTop+6,8,'#8cc4ff');
    arrowHead(ctx,lensX,lensBot+6,lensX,lensBot-6,8,'#8cc4ff');
    ctx.fillStyle='#9fd8ff'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='center';
    ctx.fillText('凸透镜',lensX,lensTop-12);
    ctx.fillText('O',lensX-10,axisY+15);

    var marks=[-2*state.f,-state.f,state.f,2*state.f];
    marks.forEach(function(cm){
      var x=X(cm);
      if(x<margin+2||x>W-margin-2) return;
      ctx.strokeStyle='#e0a84f'; ctx.lineWidth=1.4;
      ctx.beginPath(); ctx.moveTo(x,axisY-6); ctx.lineTo(x,axisY+6); ctx.stroke();
      ctx.fillStyle='#e0a84f'; ctx.beginPath(); ctx.arc(x,axisY,2.4,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#e0a84f'; ctx.font='11px Consolas,monospace'; ctx.textAlign='center';
      ctx.fillText(Math.abs(cm)===state.f?'F':'2F',x,axisY+20);
    });

    var objX=X(-state.u), objTop=Y(state.h);
    if(objX>=margin-2){
      ctx.strokeStyle='#4ecb8f'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(objX,axisY); ctx.lineTo(objX,objTop); ctx.stroke();
      arrowHead(ctx,objX,objTop,objX,axisY,9,'#4ecb8f');
      ctx.fillStyle='#4ecb8f'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText(narrow?('物体 h='+state.h.toFixed(1)):('物体 h='+state.h.toFixed(1)+' cm'),objX,Math.max(14,objTop-10));
      ctx.fillStyle='rgba(78,203,143,.55)'; ctx.beginPath(); ctx.arc(objX,objTop,6,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#0b1118'; ctx.font='9px "Microsoft YaHei"'; ctx.fillText('↔',objX,objTop+3);
    }

    function seg(x1,y1,x2,y2,color,width,dash){
      ctx.strokeStyle=color; ctx.lineWidth=width||1.8; ctx.setLineDash(dash||[]);
      ctx.beginPath(); ctx.moveTo(X(x1),Y(y1)); ctx.lineTo(X(x2),Y(y2)); ctx.stroke();
      ctx.setLineDash([]);
    }
    var u=state.u, f=state.f, h=state.h, tipY=h;
    var ray1='#f2c14e', ray2='#4f9cf9', ray3='#ff8a8a', edge=half-1;
    seg(-u,tipY,0,tipY,ray1,1.8);
    seg(0,tipY,edge,tipY*(1-edge/f),ray1,1.8);
    seg(-u,tipY,0,0,ray2,1.8);
    seg(0,0,edge,-tipY*edge/u,ray2,1.8);
    if(Math.abs(u-f)>1e-6&&u>f){
      var y3=-h*f/(u-f);
      seg(-u,tipY,0,y3,ray3,1.8);
      seg(0,y3,edge,y3,ray3,1.8);
    }

    var scPos=state.screen, sx=X(scPos), ss=screenStatus(r,scPos);
    var screenTop=axisY-0.28*H, screenBot=axisY+0.28*H;
    ctx.fillStyle=ss.status==='clear'?'rgba(78,203,143,.18)':'rgba(159,216,255,.10)';
    ctx.fillRect(sx-3,screenTop,6,screenBot-screenTop);
    ctx.strokeStyle=ss.status==='clear'?'#4ecb8f':(ss.status==='blur'?'#e0a84f':'#7d8ea3'); ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.moveTo(sx,screenTop); ctx.lineTo(sx,screenBot); ctx.stroke();
    ctx.fillStyle='#9fd8ff'; ctx.font='10px "Microsoft YaHei"'; ctx.textAlign='center';
    ctx.fillText(narrow?('光屏 '+scPos.toFixed(1)):('光屏 '+scPos.toFixed(1)+' cm'),Math.max(margin+24,Math.min(W-margin-24,sx)),screenTop-4);
    ctx.fillStyle=ss.ok?'#4ecb8f':(ss.status==='blur'?'#e0a84f':'#8b9bb0'); ctx.font='bold 11px "Microsoft YaHei"';
    ctx.fillText(ss.ok?'✓ 清晰':(ss.status==='blur'?'✗ 模糊':'✗ 接不到像'),Math.max(margin+24,Math.min(W-margin-24,sx)),screenTop+14);
    if(ss.status==='blur'&&ss.diff<120){
      ctx.strokeStyle='rgba(224,168,79,.65)'; ctx.lineWidth=1.2; ctx.setLineDash([3,3]);
      ctx.beginPath(); ctx.ellipse(sx,axisY,Math.min(18,Math.max(4,ss.diff*scale*0.25)),Math.min(14,Math.max(3,ss.diff*scale*0.12)),0,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
    }

    if(r.noImage){
      ctx.fillStyle='#e0a84f'; ctx.font='bold 13px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText('折射光线平行射出 · 不成像（像距 ∞）',W*0.72,axisY-48);
    } else {
      var v=r.v, hi=r.hi;
      if(r.real){
        var xv=X(v);
        if(v<=half-0.5){
          ctx.strokeStyle='#ffb86b'; ctx.lineWidth=3;
          ctx.beginPath(); ctx.moveTo(xv,axisY); ctx.lineTo(xv,Y(-hi)); ctx.stroke();
          arrowHead(ctx,xv,Y(-hi),xv,axisY,9,'#ffb86b');
          ctx.fillStyle='#ffb86b'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='center';
          ctx.fillText(narrow?('实像 h′='+hi.toFixed(1)):('倒立实像 h′='+hi.toFixed(1)+' cm'),xv,Math.min(H-8,Y(-hi)+16));
        } else {
          var xr=X(half-1.5), clampReal=Math.min(hi,26);
          ctx.strokeStyle='#ffb86b'; ctx.lineWidth=2; ctx.setLineDash([5,4]);
          ctx.beginPath(); ctx.moveTo(xr,axisY); ctx.lineTo(xr,Y(-clampReal)); ctx.stroke(); ctx.setLineDash([]);
          arrowHead(ctx,xr,Y(-clampReal),xr,axisY,8,'#ffb86b');
          ctx.fillStyle='#ffb86b'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='right';
          ctx.fillText('像在视野外：v='+v.toFixed(1)+' cm，像高 '+hi.toFixed(1)+' cm',W-margin,26);
        }
      } else {
        var vx=X(v), avail=(-v)<=half-0.5;
        if(avail){
          ctx.strokeStyle='#c084fc'; ctx.lineWidth=2.4; ctx.setLineDash([6,4]);
          ctx.beginPath(); ctx.moveTo(vx,axisY); ctx.lineTo(vx,Y(hi)); ctx.stroke(); ctx.setLineDash([]);
          arrowHead(ctx,vx,Y(hi),vx,axisY,9,'#c084fc');
          ctx.fillStyle='#c084fc'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='center';
          ctx.fillText(narrow?('虚像 h′='+hi.toFixed(1)):('正立虚像 h′='+hi.toFixed(1)+' cm'),vx,Math.max(14,Y(hi)-10));
          seg(0,tipY,v,hi,ray1,1.5,[5,4]);
          seg(0,0,v,hi,ray2,1.5,[5,4]);
        } else {
          ctx.fillStyle='#c084fc'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='left';
          ctx.fillText('虚像在视野外：|v|='+r.absV.toFixed(1)+' cm，像高 '+hi.toFixed(1)+' cm',margin,26);
        }
        ctx.fillStyle='#c084fc'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='center';
        ctx.fillText('虚像与物同侧 · 光屏接不到',W*0.30,axisY+0.43*H);
      }
    }

    var yDim=axisY+0.39*H;
    function dim(x1,x2,y,label,color){
      if(x2<x1){ var tmp=x1; x1=x2; x2=tmp; }
      if(x2-x1<8) return;
      ctx.strokeStyle=color; ctx.lineWidth=1; ctx.setLineDash([3,3]);
      ctx.beginPath(); ctx.moveTo(X(x1),y); ctx.lineTo(X(x2),y); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(X(x1),y-4); ctx.lineTo(X(x1),y+4); ctx.moveTo(X(x2),y-4); ctx.lineTo(X(x2),y+4); ctx.stroke();
      ctx.fillStyle=color; ctx.font='11px Consolas,monospace'; ctx.textAlign='center';
      ctx.fillText(label,(X(x1)+X(x2))/2,y-6);
    }
    dim(-u,0,yDim,narrow?('u='+u.toFixed(1)):('u = '+u.toFixed(1)+' cm'),'#4ecb8f');
    if(!r.noImage){
      if(r.real && r.v<=half-0.5) dim(0,r.v,yDim,narrow?('v='+r.v.toFixed(1)):('v = '+r.v.toFixed(1)+' cm'),'#ffb86b');
      else if(!r.real && r.absV<=half-0.5) dim(r.v,0,yDim,narrow?('|v|='+r.absV.toFixed(1)):('|v| = '+r.absV.toFixed(1)+' cm'),'#c084fc');
    }

    ctx.fillStyle='#8b9bb0'; ctx.font='11px Consolas,monospace'; ctx.textAlign='left';
    ctx.fillText('f = '+f.toFixed(1)+' cm　u = '+u.toFixed(1)+' cm　h = '+h.toFixed(1)+' cm',margin,18);
    ctx.textAlign='left';
  }

  function stopDemo(){
    state.demo=false; api.state.demo=false;
    if(demoRaf){ cancelAnimationFrame(demoRaf); demoRaf=0; }
    if(els&&els.demo) els.demo.textContent='▶ 自动演示';
  }
  function followScreenOnDemo(){
    var r=calc(state.u,state.f,state.h);
    if(r&&r.real&&!r.noImage&&r.absV<=RANGE.half-0.5){
      state.screen=Math.max(RANGE.screenMin,Math.min(RANGE.screenMax,Math.round(r.v*2)/2));
      if(els.screen) els.screen.value=String(state.screen);
    }
  }
  function demoStep(ts){
    if(!state.demo) return;
    if(!demoLast) demoLast=ts;
    var dt=Math.min(0.05,(ts-demoLast)/1000); demoLast=ts;
    demoU-=dt*9;
    var stopU=Math.max(RANGE.uMin,state.f*0.4);
    if(demoU<=stopU){
      state.u=Math.round(stopU*2)/2;
      els.u.value=String(state.u);
      followScreenOnDemo();
      updateUi();
      stopDemo();
      return;
    }
    state.u=Math.max(RANGE.uMin,Math.min(RANGE.uMax,demoU));
    els.u.value=String(Math.round(state.u*2)/2);
    followScreenOnDemo();
    updateUi();
    demoRaf=requestAnimationFrame(demoStep);
  }
  function startDemo(){
    if(!els) return;
    if(state.demo){ stopDemo(); return; }
    state.demo=true; api.state.demo=true;
    els.demo.textContent='⏸ 暂停演示';
    demoLast=0;
    demoU=Math.min(RANGE.uMax,state.f*5);
    state.u=demoU;
    els.u.value=String(Math.round(state.u*2)/2);
    followScreenOnDemo();
    updateUi();
    demoRaf=requestAnimationFrame(demoStep);
  }
  function resetAll(){
    stopDemo();
    state.u=DEFAULT.u; state.f=DEFAULT.f; state.h=DEFAULT.h; state.screen=DEFAULT.screen;
    syncFromState();
    if(els&&els.saveMsg) els.saveMsg.textContent='已复位到 f = 10.0 cm、u = 30.0 cm、h = 6.0 cm、光屏 15.0 cm。';
  }
  function saveRecord(){
    if(!els) return null;
    var r=calc(state.u,state.f,state.h);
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
    if(els.saveMsg) els.saveMsg.textContent='已保存：'+rec.summary+'。'+(bridgeOk?'已写入实验记录本与全真数据桥（来源「凸透镜成像」· 学科物理 · 光学平台工位）。':'已写入实验记录本。');
    return {record:rec,bridgeOk:bridgeOk};
  }
  function setScreenFromClient(clientX){
    if(!els||!els.canvas||!geom.scale) return;
    var rect=els.canvas.getBoundingClientRect();
    if(!rect.width) return;
    var px=(clientX-rect.left)/rect.width*geom.w;
    var cm=(px-geom.lensX)/geom.scale;
    cm=Math.max(RANGE.screenMin,Math.min(RANGE.screenMax,Math.round(cm*2)/2));
    if(cm!==state.screen){
      state.screen=cm; if(els.screen) els.screen.value=String(cm); updateUi();
    }
  }
  function setUFromClient(clientX){
    if(!els||!els.canvas||!geom.scale) return;
    var rect=els.canvas.getBoundingClientRect();
    if(!rect.width) return;
    var px=(clientX-rect.left)/rect.width*geom.w;
    var cm=(geom.lensX-px)/geom.scale;
    cm=Math.max(RANGE.uMin,Math.min(RANGE.uMax,Math.round(cm*2)/2));
    if(cm!==state.u){
      state.u=cm; els.u.value=String(cm); updateUi();
    }
  }
  function bind(){
    cacheEls();
    if(!els.canvas) return;
    els.u.addEventListener('input',function(){ stopDemo(); state.u=parseFloat(els.u.value); updateUi(); });
    els.f.addEventListener('input',function(){ stopDemo(); state.f=parseFloat(els.f.value); updateUi(); });
    els.h.addEventListener('input',function(){ stopDemo(); state.h=parseFloat(els.h.value); updateUi(); });
    if(els.screen) els.screen.addEventListener('input',function(){ stopDemo(); state.screen=parseFloat(els.screen.value); updateUi(); });
    if(els.focusScreen) els.focusScreen.addEventListener('click',focusScreen);
    if(els.record) els.record.addEventListener('click',addTrial);
    if(els.csv) els.csv.addEventListener('click',exportCsv);
    els.demo.addEventListener('click',startDemo);
    els.reset.addEventListener('click',resetAll);
    els.save.addEventListener('click',saveRecord);
    els.canvas.addEventListener('pointerdown',function(e){
      if(e.button!==undefined&&e.button!==0) return;
      dragging=true; stopDemo();
      try{ els.canvas.setPointerCapture(e.pointerId); }catch(err){ /* ignore */ }
      var rect=els.canvas.getBoundingClientRect();
      var px=rect.width?(e.clientX-rect.left)/rect.width*geom.w:0;
      dragMode=geom.lensX&&px>geom.lensX+14?'screen':'object';
      if(dragMode==='screen') setScreenFromClient(e.clientX); else setUFromClient(e.clientX);
      e.preventDefault();
    });
    els.canvas.addEventListener('pointermove',function(e){
      if(!dragging) return;
      if(dragMode==='screen') setScreenFromClient(e.clientX); else setUFromClient(e.clientX);
    });
    ['pointerup','pointercancel'].forEach(function(evt){
      els.canvas.addEventListener(evt,function(){ dragging=false; dragMode=''; });
    });
    window.addEventListener('resize',function(){ if(isVisible()) draw(); });
    syncFromState();
    renderTrials();
  }

  api.onShow=function(){ state.visible=true; api.state.visible=true; updateUi(); };
  api.onHide=function(){ state.visible=false; api.state.visible=false; stopDemo(); };
  api.draw=draw;
  api.saveRecord=saveRecord;
  api.startDemo=startDemo;
  api.stopDemo=stopDemo;
  api.resetAll=resetAll;
  api.addTrial=addTrial;
  api.focusScreen=focusScreen;
  api.exportCsv=exportCsv;
  api.isVisible=isVisible;
  window.PhyLens=api;
  bind();
})();
