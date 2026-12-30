(function(){
  'use strict';
  if(!document.getElementById('view-chem') || !document.getElementById('titArt')) return;
  var T=window.LabTools, $=T.$;
  var C_HCL=0.1000, V_NAOH=20.00;
  function readSession(){
    var raw=null;
    try{ raw=JSON.parse(sessionStorage.getItem('lab-titration-session')||'null'); }catch(e){}
    var src=(window.LabTitrationSession && Number(window.LabTitrationSession.cNaOH)>0)?window.LabTitrationSession:raw;
    var cTrue=src && Number(src.cNaOH)>0?Number(src.cNaOH):0.1040;
    return {cNaOH:cTrue};
  }
  var SESSION=readSession();
  var LMT=window.LabModelTitration;
  if(!LMT) return;
  var BASE=LMT.run({cAnalyte:SESSION.cNaOH,VAnalyte_mL:V_NAOH,cTitrant:C_HCL,indicator:'phenolphthalein'});
  var V_EQ=BASE.eqV;
  var st={V:0,started:false,finished:false,records:[],step:0};
  function invertAt(V){
    return LMT.run({cAnalyte:SESSION.cNaOH,VAnalyte_mL:V_NAOH,cTitrant:C_HCL,indicator:'phenolphthalein',VEnd_mL:V});
  }
  function pHat(V){
    var nOH=SESSION.cNaOH*V_NAOH/1000, nH=C_HCL*V/1000, Vt=(V_NAOH+V)/1000;
    if(Math.abs(nOH-nH)<1e-10) return 7.00;
    if(nOH>nH){ var oh=(nOH-nH)/Vt; return 14+Math.log10(oh); }
    var h=(nH-nOH)/Vt; return -Math.log10(h);
  }
  function fmtPh(p){return p.toFixed(2)}
  function colorAt(V){return pHat(V)<8.2?'无色':'红色'}
  function verdict(){
    if(!st.finished) return null;
    if(Math.abs(st.V-V_EQ)<=0.03) return {short:'终点准确',cls:'终点准确',msg:'终点已判定：红色恰好褪去且 30 s 内不恢复；记录末读数并按 c(HCl)V(HCl)=c(NaOH)V(NaOH) 计算。'};
    if(st.V<V_EQ-0.03) return {short:'未到终点 · 滴加不足',cls:'滴加不足（终点提前）',msg:'本次操作已提前结束：溶液仍显红色，尚未到滴定终点；按 c(HCl)V(HCl)=c(NaOH)V(NaOH) 计算会使结果偏低。'};
    return {short:'滴定过量',cls:'滴加过量',msg:'本次操作已过量：滴定管读数 '+st.V.toFixed(2)+' mL，已超过滴定终点；按当前读数计算会使结果偏高，需重新滴定并控制半滴加入。'};
  }
  function stepInfo(){
    var vd=verdict();
    if(vd) return {idx:'步骤 5 / 5',msg:vd.msg};
    if(!st.started) return {idx:'步骤 1 / 5',msg:'酸式滴定管用 0.1000 mol·L⁻¹ HCl 润洗 2～3 次，装液、赶气泡、调液面至 0 刻度以上；锥形瓶只用水洗净，不能用待测液润洗。'};
    if(st.V< V_EQ-0.15) return {idx:'步骤 3 / 5',msg:'左手控制活塞，右手摇动锥形瓶，眼睛注视锥形瓶内颜色变化；接近终点时改为滴加半滴。当前 '+st.V.toFixed(2)+' mL，溶液呈'+colorAt(st.V)+'。'};
    return {idx:'步骤 3 / 5',msg:'已接近滴定终点，改用半滴加入并摇匀，直到红色恰好褪去且半分钟内不恢复。'};
  }
  function renderArt(){
    var V=st.V, drop=Math.min(100,Math.max(0,V*1.8)); 
    var col=colorAt(V), liquid=col==='无色'?'#dff6ff':'#f06b8a';
    var lvl=74-drop*0.42; 
    var html='<svg viewBox="0 0 440 300" role="img" aria-label="酸式滴定管滴定锥形瓶装置">'+
      '<line x1="40" y1="280" x2="410" y2="280" stroke="#33475c" stroke-width="3"/>'+
      
      '<rect x="62" y="24" width="10" height="256" fill="#2a3644" stroke="#5b6f86"/>'+
      '<rect x="54" y="266" width="120" height="10" rx="3" fill="#2a3644" stroke="#5b6f86"/>'+
      '<path d="M72 66 L168 66" stroke="#5b6f86" stroke-width="5"/>'+
      '<rect x="156" y="58" width="26" height="16" rx="3" fill="#2a3644" stroke="#6c829a"/>'+
      
      '<rect x="176" y="18" width="18" height="176" rx="3" fill="rgba(159,216,255,.08)" stroke="#9fd8ff" stroke-opacity=".8" stroke-width="1.8"/>'+
      '<rect x="178" y="'+(lvl)+'" width="14" height="'+(190-lvl)+'" fill="rgba(120,190,245,.5)"/>'+
      '<path d="M185 194 L185 208" stroke="#9fd8ff" stroke-width="3"/>'+
      '<path d="M185 208 L185 222" stroke="#c9d8e8" stroke-width="2"/>'+
      '<circle cx="185" cy="205" r="5" fill="#e0a84f" stroke="#8a6427"/>'+
      '<path d="M196 197 L214 204" stroke="#e0a84f" stroke-width="4" stroke-linecap="round"/>'+
      
      '<g stroke="#9fd8ff" stroke-opacity=".5" stroke-width="1">'+
      '<line x1="176" y1="36" x2="186" y2="36"/><line x1="176" y1="56" x2="184" y2="56"/><line x1="176" y1="76" x2="186" y2="76"/><line x1="176" y1="96" x2="184" y2="96"/><line x1="176" y1="116" x2="186" y2="116"/><line x1="176" y1="136" x2="184" y2="136"/></g>'+
      '<text x="200" y="38" fill="#8b9bb0" font-size="10">0</text><text x="200" y="138" fill="#8b9bb0" font-size="10">25 mL</text>'+
      
      '<path d="M168 224 L182 224 L202 268 Q206 278 192 278 L158 278 Q144 278 148 268 Z" fill="rgba(159,216,255,.08)" stroke="#9fd8ff" stroke-opacity=".8" stroke-width="2"/>'+
      '<path d="M156 252 L196 252 L202 268 Q206 278 192 278 L158 278 Q144 278 148 268 Z" fill="'+liquid+'" fill-opacity="'+(col==='无色'?'.45':'.55')+'"/>'+
      '<text x="226" y="252" fill="#8b9bb0" font-size="11">锥形瓶（待测 NaOH 20.00 mL + 酚酞 2 滴）</text>'+
      '<text x="226" y="270" fill="'+(col==='无色'?'#9fd8ff':'#ffb3c4')+'" font-size="12">溶液颜色：'+col+'</text>'+
      '<text x="286" y="44" fill="#e6edf3" font-size="13">酸式滴定管（0.1000 mol·L⁻¹ HCl）</text>'+
      '<text x="286" y="64" fill="#8b9bb0" font-size="11">已放出：'+V.toFixed(2)+' mL</text>'+
      '<text x="286" y="82" fill="#8b9bb0" font-size="11">读数：'+V.toFixed(2)+' mL</text>'+
      
      (st.started && !st.finished && colorAt(V)!=='无色'?'<path d="M185 224 q4 6 0 10 q-4 -4 0 -10" fill="#9fd8ff" opacity=".8"/>':'')+
      '</svg>';
    $('#titArt').innerHTML=html;
  }
  function renderCurve(){
    var cv=$('#titCurve'); if(!cv || getComputedStyle($('#chem-titration')).display==='none') return;
    var size=T.fitCanvas(cv), w=size.w, h=size.h, c=cv.getContext('2d');
    var V=window.LabSci.viewport, O=window.LabSci.okabeIto;
    c.clearRect(0,0,w,h);
    var L=40,R=14,Tp=16,B=36, pw=w-L-R, ph=h-Tp-B, bot=h-B;
    var vmax=Math.max(25,Math.ceil(Math.max(st.V+1,V_EQ+2)));
    function X(v){return L+v/vmax*pw}
    function Y(p){return Tp+(14-p)/14*ph}
    c.font='10px Consolas,monospace';
    c.lineWidth=1;
    for(var p=0;p<=14;p+=2){
      var yy=Y(p);
      c.strokeStyle=V.grid; c.beginPath(); c.moveTo(L,yy); c.lineTo(w-R,yy); c.stroke();
      c.fillStyle=V.muted; c.textAlign='right'; c.fillText(String(p),L-6,yy+3);
    }
    for(var v=0;v<=vmax;v+=5){
      var xx=X(v);
      c.strokeStyle=V.grid; c.beginPath(); c.moveTo(xx,Tp); c.lineTo(xx,bot); c.stroke();
      c.fillStyle=V.muted; c.textAlign='center'; c.fillText(v+'',xx,bot+14);
    }
    c.strokeStyle=V.axis; c.lineWidth=1.2;
    c.beginPath(); c.moveTo(L,Tp); c.lineTo(L,bot); c.lineTo(w-R,bot); c.stroke();
    if(st.finished){
      c.save();
      c.strokeStyle=O.blue; c.lineWidth=1.6; c.setLineDash([5,4]); c.beginPath();
      for(var i=0;i<=250;i++){var vv=i/250*vmax, pp=pHat(vv); if(i===0)c.moveTo(X(vv),Y(pp)); else c.lineTo(X(vv),Y(pp));}
      c.stroke(); c.restore();
      c.save();
      c.strokeStyle=V.muted; c.lineWidth=1; c.setLineDash([3,4]);
      c.beginPath(); c.moveTo(X(V_EQ),Tp); c.lineTo(X(V_EQ),bot); c.stroke();
      c.restore();
    }
    if(st.V>0){
      c.strokeStyle=O.vermilion; c.lineWidth=2.4; c.beginPath();
      var n=Math.max(2,Math.ceil(st.V/vmax*400));
      for(var j=0;j<=n;j++){var v2=st.V*j/n, p2=pHat(v2); if(j===0)c.moveTo(X(v2),Y(p2)); else c.lineTo(X(v2),Y(p2));}
      c.stroke();
    }
    if(st.finished){
      var eqx=X(V_EQ), eqy=Y(7);
      c.fillStyle=O.green; c.beginPath(); c.arc(eqx,eqy,4,0,Math.PI*2); c.fill();
      c.strokeStyle=V.bg; c.lineWidth=1.5; c.stroke();
      c.fillStyle=V.ink; c.font='10px "Microsoft YaHei",sans-serif'; c.textAlign='right';
      c.fillText('化学计量点 '+V_EQ.toFixed(2)+' mL',eqx-6,Tp+11);
    }
    var cxp=X(st.V), cyp=Y(pHat(st.V));
    c.fillStyle=O.orange; c.beginPath(); c.arc(cxp,cyp,4,0,Math.PI*2); c.fill();
    c.strokeStyle=V.bg; c.lineWidth=1.5; c.stroke();
    c.fillStyle=V.muted; c.font='10px "Microsoft YaHei",sans-serif';
    c.textAlign='left'; c.fillText('pH',6,Tp-4);
    c.textAlign='right'; c.fillText('V(HCl) / mL',w-R,h-4);
  }
  function render(){
    var p=pHat(st.V), col=colorAt(st.V), si=stepInfo(), vd=verdict();
    $('#titV').textContent=st.V.toFixed(2)+' mL';
    $('#titPh').textContent=fmtPh(p);
    $('#titColor').textContent=col;
    $('#titState').textContent=vd?vd.short:(!st.started?'未开始':(col==='无色'?(st.V>V_EQ+0.03?'滴定过量':'终点已到'):'滴定中'));
    $('#titStep').textContent=si.idx;
    $('#titMsg').textContent=si.msg;
    $('#titKv').innerHTML='<span>初读数</span><span>0.00 mL</span><span>当前读数</span><span>'+st.V.toFixed(2)+' mL</span><span>消耗 HCl</span><span>'+st.V.toFixed(2)+' mL</span><span>待测 NaOH</span><span>20.00 mL</span><span>c(HCl)</span><span>0.1000 mol·L⁻¹</span><span>当前颜色 / pH</span><span>'+col+' / '+fmtPh(p)+'</span>';
    var started=st.started;
    $('#titStart').disabled=started;
    ['titDrop5','titDrop1','titDropHalf'].forEach(function(id){$('#'+id).disabled=!started||st.finished});
    $('#titFinish').disabled=!started||st.finished||st.V<=0;
    if(st.finished){T.setFlow('titFlow',-1,5);} else if(started){T.setFlow('titFlow',2,2);} else {T.setFlow('titFlow',0,0);}
    renderArt(); renderCurve();
  }
  function ensureStart(){
    if(!st.started){st.started=true;st.V=0;st.records=[];}
  }
  function addVol(dv){
    if(!st.started||st.finished) return;
    ensureStart();
    st.V=Math.min(30,+(st.V+dv).toFixed(2));
    var p=pHat(st.V), col=colorAt(st.V);
    st.records.push({V:st.V,pH:p,color:col});
    render();
  }
  function finish(){
    if(!st.started||st.finished) return;
    st.finished=true;
    var r=invertAt(st.V), c=r.cBack, errPct=r.signedRelErr*100, vd=verdict();
    var cls=vd?vd.cls:(Math.abs(st.V-V_EQ)<=0.03?'终点准确':(st.V<V_EQ-0.03?'滴加不足（终点提前）':'滴加过量'));
    $('#titFormula').textContent='c(NaOH) = c(HCl)·V(HCl) / V(NaOH) = 0.1000 × '+st.V.toFixed(2)+' / 20.00 = '+c.toFixed(4)+' mol·L⁻¹';
    $('#titResultNote').textContent='判定：'+cls+'；反演浓度 '+c.toFixed(4)+' mol·L⁻¹（相对误差 '+(errPct>=0?'+':'')+errPct.toFixed(2)+'%）。'+(Math.abs(st.V-V_EQ)>0.03?'注意：滴过量或未滴到终点都会产生系统误差。':'');
    $('#titResult').style.display='';
    render();
  }
  function reset(){
    st={V:0,started:false,finished:false,records:[],step:0};
    $('#titResult').style.display='none';
    render();
  }
  $('#titStart').addEventListener('click',function(){st.started=true;st.V=0;st.records=[];render()});
  $('#titDrop5').addEventListener('click',function(){addVol(5.00)});
  $('#titDrop1').addEventListener('click',function(){addVol(1.00)});
  $('#titDropHalf').addEventListener('click',function(){addVol(0.02)});
  $('#titReset').addEventListener('click',reset);
  $('#titFinish').addEventListener('click',finish);
  $('#titCsv').addEventListener('click',function(){
    var lines=['序号,V(HCl)/mL,pH,颜色'];
    st.records.forEach(function(r,i){lines.push([i+1,r.V.toFixed(2),r.pH.toFixed(2),r.color].join(','))});
    T.downloadCsv('中和滴定-操作记录.csv',lines);
  });
  $('#titSave').addEventListener('click',function(){
    var c=st.V>0?invertAt(st.V).cBack:0, vd=st.finished?verdict():null;
    window.LabNotebook.add({lab:'化学',experiment:'强酸与强碱的中和滴定',summary:'0.1000 mol·L⁻¹ HCl 滴定 20.00 mL NaOH；消耗 '+st.V.toFixed(2)+' mL；pH='+fmtPh(pHat(st.V))+'；'+(vd?(vd.short+'；c(NaOH)='+c.toFixed(4)+' mol·L⁻¹'):'未判定终点')});
  });
  window.addEventListener('resize',renderCurve);
  function activateFromHash(){
    if(location.hash==='#titration'){
      var b=document.querySelector('.subtab[data-chem="titration"]'); if(b) b.click();
    }
  }
  window.addEventListener('hashchange',activateFromHash);
  window.ChemTitration={draw:function(){renderArt();renderCurve();},eqV:function(){return V_EQ;},volume:function(){return st.V;},
    /* 供统一内核切片读写演示状态（只加钩子，不改既有交互） */
    state:function(){return {V:st.V,started:st.started,finished:st.finished};},
    applyState:function(next){
      if(!next) return;
      st.V=+next.V||0; st.started=!!next.started; st.finished=false;
      if(next.finished){ if(st.started&&st.V>0) finish(); else st.finished=true; }
      else { $('#titResult').style.display='none'; }
      render();
    }};
  render();
  activateFromHash();
})();