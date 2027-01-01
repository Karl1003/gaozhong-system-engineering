(function(){
  'use strict';
  if(!document.getElementById('view-model')) return;
  var T=window.LabTools, $=T.$, $$=T.$, cv=$('#buildCanvas'), ctx=cv?cv.getContext('2d'):null;
  if(!cv) return;
  var CPK=(window.LabSci&&window.LabSci.cpk)||{}, SCI=window.LabSci, VP=SCI.viewport, OI=SCI.okabeIto;function ac(el,fc,tc,n){var a=CPK[el]||{};return {c:a.fill||fc,t:a.ink||tc,n:n}}var COLORS={H:ac('H','#f2f5f8','#0d1117','氢'),C:ac('C','#6b7380','#ffffff','碳'),O:ac('O','#ef5b5b','#ffffff','氧'),N:ac('N','#5b8ef0','#ffffff','氮'),S:ac('S','#e0b84f','#1a1408','硫'),F:ac('F','#7ee787','#08160d','氟'),B:ac('B','#f08a6c','#160b07','硼'),Na:ac('Na','#a78bfa','#120c22','钠'),Cl:ac('Cl','#4ecb8f','#06170f','氯')};
  var ORDER=['Na','B','C','N','H','S','O','F','Cl'];
  var SUBS={'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉'};
  function fmtNum(n){ return n===1?'':String(n).replace(/\d/g,function(d){return SUBS[d]}); }
  var VALENCE={H:1,C:4,N:3,O:2,F:1,Cl:1,B:3,S:4,Na:'ion'};
  var TARGETS=[
    {key:'h2o',name:'水',formula:'H₂O',atoms:{H:2,O:1},hint:'O 与 2 个 H 形成 V 形结构，键角约 104.5°。',bond:'O 与 2 个 H 各形成 1 条 O—H 单键；O 上还剩 2 对孤对电子。'},
    {key:'co2',name:'二氧化碳',formula:'CO₂',atoms:{C:1,O:2},hint:'直线形，C 与两个 O 形成双键，键角 180°。',bond:'C 与 2 个 O 各形成 1 条 C=O 双键（共 4 对成键电子）；每个 O 上另有 2 对孤对电子。'},
    {key:'ch4',name:'甲烷',formula:'CH₄',atoms:{C:1,H:4},hint:'正四面体形，键角 109.5°。',bond:'C 与 4 个 H 各形成 1 条 C—H 单键，C 的 4 个价键全部用满。'},
    {key:'nh3',name:'氨',formula:'NH₃',atoms:{N:1,H:3},hint:'三角锥形，N 上有一对孤对电子，键角约 107°。',bond:'N 与 3 个 H 各形成 1 条 N—H 单键，N 上剩余 1 对孤对电子。'},
    {key:'c2h4',name:'乙烯',formula:'C₂H₄',atoms:{C:2,H:4},hint:'平面形，C=C 双键，键角约 120°。',bond:'2 个 C 之间形成 1 条 C=C 双键，每个 C 再与 2 个 H 形成 2 条 C—H 单键。'},
    {key:'c2h2',name:'乙炔',formula:'C₂H₂',atoms:{C:2,H:2},hint:'直线形，C≡C 三键，键角 180°。',bond:'2 个 C 之间形成 1 条 C≡C 三键，每个 C 再与 1 个 H 形成 1 条 C—H 单键。'},
    {key:'c6h6',name:'苯',formula:'C₆H₆',atoms:{C:6,H:6},hint:'平面正六边形，键角 120°；碳碳键完全相同。',bond:'每个 C 形成 2 条 C—C σ 键和 1 条 C—H σ 键，另各有 1 个电子参与离域大 π 键；碳碳键完全相同。'},
    {key:'so2',name:'二氧化硫',formula:'SO₂',atoms:{S:1,O:2},hint:'V 形，S 上有 1 对孤对电子，键角约 119°。',bond:'S 与 2 个 O 形成极性共价键（可写作 2 条 S=O 双键的等价格式），S 上剩 1 对孤对电子。'},
    {key:'bf3',name:'三氟化硼',formula:'BF₃',atoms:{B:1,F:3},hint:'平面三角形，B 为中心原子，键角 120°。',bond:'B 与 3 个 F 各形成 1 条 B—F 单键；B 最外层只有 6 个电子，是缺电子分子（无孤对电子）。'},
    {key:'nacl',name:'氯化钠（离子晶体）',formula:'NaCl',atoms:{Na:1,Cl:1},hint:'由 Na⁺ 与 Cl⁻ 按 1:1 通过离子键结合。',bond:'Na⁺ 与 Cl⁻ 按 1:1 通过离子键结合（静电作用，无方向性）；不存在共价键价键数。'}
  ];
  var st={target:0,counts:{},tokens:[],matched:false,picked:null,rejectMsg:''};

  function currentTarget(){ return TARGETS[st.target]; }
  function totalAtoms(){ return st.tokens.length; }
  function formulaOf(counts){
    var s='';
    ORDER.forEach(function(el){ var n=counts[el]||0; if(n>0) s+=el+fmtNum(n); });
    return s||'—';
  }
  function renderTargets(){
    $('#buildTargets').innerHTML=TARGETS.map(function(t,i){
      return '<button class="model-chip '+(i===st.target?'on':'')+'" data-t="'+i+'">'+t.name+'</button>';
    }).join('');
  }
  function valenceLabel(el,t){
    if(t.key==='nacl') return el==='Na'?'离子 +1':(el==='Cl'?'离子 −1':'—');
    var v=VALENCE[el];
    return typeof v==='number'?(v+' 键'):'—';
  }
  function renderPalette(){
    var t=currentTarget();
    $('#atomPalette').innerHTML=ORDER.map(function(el){
      var c=COLORS[el], need=t.atoms[el]||0, have=st.counts[el]||0;
      var full=need>0 && have>=need, off=need===0;
      var extra=off?' · 未用':(' · '+have+'/'+need);
      return '<button class="atom-btn '+(st.picked===el?'picked':'')+(full?' full':'')+(off?' not-target':'')+'" data-el="'+el+'" aria-label="加入'+c.n+'原子 '+el+'，'+valenceLabel(el,t)+extra+'"><i style="background:'+c.c+';color:'+c.t+'">'+el+'</i><b>'+c.n+' '+el+'</b><small>'+valenceLabel(el,t)+extra+'</small></button>';
    }).join('');
  }
  function evaluate(){
    var t=currentTarget(), ok=true;
    Object.keys(t.atoms).forEach(function(k){ if((st.counts[k]||0)!==t.atoms[k]) ok=false; });
    Object.keys(st.counts).forEach(function(k){ if((st.counts[k]||0)>0 && !(k in t.atoms)) ok=false; });
    return ok;
  }
  function valenceCheckText(t,total){
    if(t.key==='nacl'){
      var na=st.counts.Na||0, cl=st.counts.Cl||0;
      if(!na && !cl) return '待拼装：Na⁺ 与 Cl⁻ 按 1:1 通过离子键结合（离子键无方向性，不按共价键价键数计算）。';
      if(na===1 && cl===1) return '✓ 价键自检通过：Na⁺ : Cl⁻ = 1 : 1（离子键）。';
      return '离子键自检：Na⁺ '+na+' 个、Cl⁻ '+cl+' 个 → 需按 1:1 配比；当前还差 '+Math.abs(na-cl)+' 个 '+(na>cl?'Cl⁻':'Na⁺')+'。';
    }
    var sum=0;
    Object.keys(st.counts).forEach(function(el){ var v=VALENCE[el]; if(typeof v==='number') sum+=v*st.counts[el]; });
    if(!total) return '待拼装：H 1 键 · O 2 键 · N 3 键 · C 4 键 · B 3 键 · F/Cl 1 键；总价键需求应为偶数，才能两两配对成键。';
    if(total===1) return '价键自检：单个原子还没有成键对象；原子需与别的原子共用电子对才能形成分子。';
    if(sum%2===1) return '价键自检：总价键需求 '+sum+' 为奇数 → 还有未成对的价电子，原子数尚未配平；检查是否还缺 1 个 1 键原子（H、F 或 Cl）。';
    var pairs=sum/2;
    if(pairs<total-1) return '价键自检：总价键需求 '+sum+' → '+pairs+' 对成键电子，不足以把 '+total+' 个原子连成一个分子（至少需要 '+(total-1)+' 条键）。';
    return '价键自检：总价键需求 '+sum+' → '+pairs+' 对成键电子，价键可闭合；继续按目标 '+t.formula+' 调整元素种类与个数。';
  }
  function setStatus(){
    var t=currentTarget(), pill=$('#buildStatus');
    st.matched=evaluate() && totalAtoms()>0;
    var valEl=$('#buildValence');
    if(st.matched){
      pill.textContent=st.rejectMsg?'匹配成功 · 已拒绝额外原子':('匹配成功 · '+t.formula);
      pill.className='pill'+(st.rejectMsg?' bad':' ok');
      $('#buildHint').textContent=st.rejectMsg?'拼装已成功；额外加入被拒绝：'+st.rejectMsg:'拼装成功！当前组成正好是'+t.name+'（'+t.formula+'），共 '+totalAtoms()+' 个原子。点击“查看三维模型”观察它的空间构型。';
      if(valEl){
        if(st.rejectMsg){ valEl.textContent='⛔ '+st.rejectMsg+' 当前组成仍匹配 '+t.formula+'，可直接查看三维模型。'; valEl.className='note bad'; }
        else{ valEl.textContent='✓ 价键自检通过：'+t.bond; valEl.className='note ok'; }
      }
      $('#buildView3D').disabled=false;
      $('#buildSave').disabled=false;
      T.setFlow('buildFlow',3,3);
    }else{
      pill.textContent=st.rejectMsg?'已拒绝':'拼装中'; pill.className='pill'+(st.rejectMsg?' bad':'');
      var tip=st.rejectMsg?'加入被拒绝：看下方“价键自检”里的原因与改法。':(totalAtoms()===0?'从右侧托盘点击原子加入：目标 '+t.name+'（'+t.formula+'）。':'当前组成 '+formulaOf(st.counts)+'，继续按目标 '+t.formula+' 调整原子种类和个数。');
      $('#buildHint').textContent=tip;
      if(valEl){
        if(st.rejectMsg){ valEl.textContent='⛔ '+st.rejectMsg; valEl.className='note bad'; }
        else{ valEl.textContent=valenceCheckText(t,totalAtoms()); valEl.className='note'; }
      }
      $('#buildView3D').disabled=true;
      $('#buildSave').disabled=!st.matched;
      T.setFlow('buildFlow',1,totalAtoms()>0?1:0);
    }
    $('#buildFormula').textContent=formulaOf(st.counts);
    $('#buildTotal').textContent=String(totalAtoms());
    if($('#buildTargetShort')) $('#buildTargetShort').textContent=t.name+' '+t.formula;
    $('#buildTarget').innerHTML='目标：<strong>'+t.name+'</strong>（'+t.formula+'）<br><span class="note">'+t.hint+'</span>';
  }
  function draw(ts){
    if(!$('#modelBuild') || getComputedStyle($('#modelBuild')).display==='none') return;
    var size=T.fitCanvas(cv), w=size.w, h=size.h;
    ctx.clearRect(0,0,w,h);
    
    ctx.save();
    ctx.strokeStyle='rgba(120,150,180,.28)'; ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(w/2-26,h*0.12); ctx.lineTo(w/2-26,h*0.3);
    ctx.bezierCurveTo(w/2-110,h*0.42,w/2-105,h*0.84,w/2,h*0.88);
    ctx.bezierCurveTo(w/2+105,h*0.84,w/2+110,h*0.42,w/2+26,h*0.3);
    ctx.lineTo(w/2+26,h*0.12); ctx.stroke();
    ctx.fillStyle='rgba(63,182,168,.04)'; ctx.fill();
    ctx.restore();
    
    var t=currentTarget();
    ctx.textAlign='center';
    ctx.font='12px "Microsoft YaHei"'; ctx.fillStyle='rgba(139,155,176,.9)';
    ctx.fillText('目标：'+t.name+' · '+t.formula,w/2,24);
    if(st.matched){
      var pulse=0.5+0.5*Math.sin((ts||0)/350);
      ctx.strokeStyle='rgba(78,203,143,'+(0.35+0.45*pulse)+')'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(w/2,h*0.55,Math.min(w,h)*0.36,0,Math.PI*2); ctx.stroke();
      ctx.fillStyle='#bff3df'; ctx.font='bold 15px "Microsoft YaHei"';
      ctx.fillText('✓ 匹配成功 · 点击右侧“查看三维模型”',w/2,h-16);
    }else if(!st.tokens.length){
      ctx.fillStyle='rgba(139,155,176,.75)'; ctx.font='13px "Microsoft YaHei"';
      ctx.fillText('点击右侧原子，把原子放进拼装瓶',w/2,h*0.54);
    }
    
    var tokens=st.tokens, n=tokens.length;
    if(n){
      var cols=Math.min(6,Math.max(1,Math.ceil(Math.sqrt(n*1.8))));
      var rows=Math.ceil(n/cols);
      var rad=n>9?16:21, gap=rad*2.55;
      var startX=w/2-(cols-1)*gap/2, startY=h*0.55-(rows-1)*gap/2;
      tokens.forEach(function(el,i){
        var r=Math.floor(i/cols), c=i%cols;
        var countInRow=Math.min(cols,n-r*cols);
        var rowStartX=w/2-(countInRow-1)*gap/2;
        var x=rowStartX+c*gap, y=startY+r*gap;
        var col=COLORS[el];
        var g=ctx.createRadialGradient(x-rad*.35,y-rad*.4,rad*.1,x,y,rad);
        g.addColorStop(0,'#ffffff'); g.addColorStop(.3,col.c); g.addColorStop(1,shade(col.c,-40));
        ctx.beginPath(); ctx.arc(x,y,rad,0,Math.PI*2); ctx.fillStyle=g; ctx.fill();
        ctx.strokeStyle='rgba(0,0,0,.35)'; ctx.lineWidth=1; ctx.stroke();
        ctx.fillStyle=col.t; ctx.font='bold '+(rad>18?12:10)+'px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText(el,x,y+0.5);
        ctx.textAlign='left'; ctx.textBaseline='alphabetic';
      });
    }
    ctx.textAlign='left';
  }
  function shade(hex,p){
    var n=parseInt(hex.slice(1),16), r=(n>>16)+p, g=((n>>8)&255)+p, b=(n&255)+p;
    r=Math.max(0,Math.min(255,r)); g=Math.max(0,Math.min(255,g)); b=Math.max(0,Math.min(255,b));
    return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
  }
  function loop(ts){ draw(ts); if($('#modelBuild').style.display!=='none' && st.matched) requestAnimationFrame(loop); }
  function refresh(){
    renderPalette(); renderTargets(); setStatus(); draw(performance.now());
    if(st.matched) requestAnimationFrame(loop);
  }
  function addAtom(el){
    var t=currentTarget(), need=t.atoms[el]||0, have=st.counts[el]||0;
    if(need===0 || have>=need){
      var v=VALENCE[el], vTxt=typeof v==='number'?('通常形成 '+v+' 条共价键'):(el==='Na'?'以 Na⁺ 形式存在（离子键）':(el==='Cl'&&t.key==='nacl'?'以 Cl⁻ 形式存在（离子键）':'—'));
      var why=need===0?'目标 '+t.name+'（'+t.formula+'）不含 '+el+'，加入后没有成键位，会破坏目标组成。':t.name+' 中 '+el+' 已达 '+need+' 个，目标组成已满。';
      var rule=t.key==='nacl'?'NaCl 由 Na⁺ 与 Cl⁻ 按 1:1 通过离子键结合，不按共价键价键数计算。':(el+' '+vTxt+'，不能超过目标分子的成键容量。');
      st.rejectMsg='不能加入 '+el+'：'+why+rule+' 改法：点“撤销上一个”移除多余原子，或“清空托盘”后按 '+t.formula+' 重新拼装。';
      st.picked=el;
      refresh();
      return;
    }
    st.rejectMsg='';
    st.tokens.push(el); st.counts[el]=(st.counts[el]||0)+1; st.picked=el;
    refresh();
    if(st.matched && $('#buildStatus')) $('#buildStatus').classList.add('ok');
  }
  function clearTray(){
    st.tokens=[]; st.counts={}; st.matched=false; st.rejectMsg='';
    refresh();
  }
  function selectTarget(i){
    st.target=i; st.tokens=[]; st.counts={}; st.matched=false; st.rejectMsg='';
    refresh();
  }
  var MODES=[
    {id:'view',tab:'modelTabView',panel:'modelView',onShow:function(){ var on=$('#modelChips .model-chip.on'); if(on) setTimeout(function(){ on.click(); },0); }},
    {id:'build',tab:'modelTabBuild',panel:'modelBuild',onShow:function(){ refresh(); }},
    {id:'reaction',tab:'modelTabReaction',panel:'modelReaction',onShow:function(){ if(window.ModelReaction) window.ModelReaction.onShow(); }},
    {id:'periodic',tab:'modelTabPeriodic',panel:'modelPeriodic',onShow:function(){ if(window.ModelPeriodic) window.ModelPeriodic.onShow(); }},
    {id:'compare',tab:'modelTabCompare',panel:'modelCompare',onShow:function(){ if(window.ModelCompare) window.ModelCompare.onShow(); }}
  ];
  function findMode(id){ for(var i=0;i<MODES.length;i++) if(MODES[i].id===id) return MODES[i]; return null; }
  function registerMode(def){
    if(!def || !def.id || !def.tab || !def.panel) return;
    var old=findMode(def.id);
    if(old){ MODES[MODES.indexOf(old)]=def; }
    else MODES.push(def);
    var tab=document.getElementById(def.tab);
    if(tab && !tab.dataset.modeBound){
      tab.dataset.modeBound='1';
      tab.addEventListener('click',function(){ setMode(def.id); });
    }
  }
  MODES.slice().forEach(registerMode);
  function setMode(mode){
    var active=findMode(mode)||findMode('view');
    MODES.forEach(function(d){
      var panel=document.getElementById(d.panel), tab=document.getElementById(d.tab), on=d===active;
      if(panel) panel.style.display=on?'':'none';
      if(tab){ tab.classList.toggle('on',on); tab.setAttribute('aria-selected',on?'true':'false'); }
    });
    if($('#modelHeadActions')) $('#modelHeadActions').style.display=active.id==='view'?'':'none';
    if(active.onShow) active.onShow();
  }
  window.ModelLab={
    setMode:setMode,
    registerMode:registerMode,
    modes:function(){ return MODES.map(function(m){ return m.id; }); },
    openModel:function(k){
      if(!document.querySelector('#modelChips .model-chip[data-key="'+k+'"]') && !(window.ModelCatalog && window.ModelCatalog.some(function(m){ return m.key===k; }))) return;
      if(window.ModelSelect) window.ModelSelect(k);
      setMode('view');
      window.scrollTo({top:0,behavior:'smooth'});
    },
    openReaction:function(k){
      setMode('reaction');
      setTimeout(function(){
        if(window.ModelReaction && window.ModelReaction.open(k)) return;
        var chip=document.querySelector('#rxChips .model-chip[data-key="'+k+'"]');
        if(chip) chip.click();
        window.scrollTo({top:0,behavior:'smooth'});
      },20);
    },
    openCompare:function(k){
      setMode('compare');
      setTimeout(function(){ if(window.ModelCompare) window.ModelCompare.setTopic(k); },0);
      window.scrollTo({top:0,behavior:'smooth'});
    }
  };
  $('#atomPalette').addEventListener('click',function(e){
    var b=e.target.closest('.atom-btn'); if(b) addAtom(b.dataset.el);
  });
  $('#buildTargets').addEventListener('click',function(e){
    var b=e.target.closest('.model-chip'); if(b) selectTarget(Number(b.dataset.t));
  });
  $('#buildUndo').addEventListener('click',function(){
    st.rejectMsg='';
    var el=st.tokens.pop(); if(el){ st.counts[el]--; if(st.counts[el]<=0) delete st.counts[el]; }
    refresh();
  });
  $('#buildClear').addEventListener('click',clearTray);
  $('#buildReset').addEventListener('click',function(){
    st.target=0; st.tokens=[]; st.counts={}; st.matched=false; st.picked=null; st.rejectMsg='';
    refresh();
  });
  $('#buildView3D').addEventListener('click',function(){
    var t=currentTarget();
    T.setFlow('buildFlow',-1,4);
    setMode('view');
    var chip=document.querySelector('#modelChips .model-chip[data-key="'+t.key+'"]');
    if(chip) chip.click();
    window.scrollTo({top:0,behavior:'smooth'});
  });
  $('#buildSave').addEventListener('click',function(){
    var t=currentTarget();
    var sum='成功拼出 '+t.formula+'（'+totalAtoms()+' 个原子）；'+t.hint;
    window.LabNotebook.add({lab:'模型',experiment:'拼分子 · '+t.name,summary:sum});
    if(window.LabDataBridge&&typeof window.LabDataBridge.record3D==='function'){
      try{ window.LabDataBridge.record3D({source:'model-builder',subject:'chem',stationId:'bench',experiment:'拼分子 · '+t.name,summary:sum}); }catch(e){}
    }
  });
  window.addEventListener('resize',function(){ if($('#modelBuild').style.display!=='none') draw(performance.now()); });
  function fromHash(){
    var h=(location.hash||'').replace(/^#/,'');
    if(h==='periodic' || h.indexOf('periodic-')===0){
      setMode('periodic');
      if(h.indexOf('periodic-')===0 && window.ModelPeriodic){
        window.ModelPeriodic.open(decodeURIComponent(h.slice(9)),{noHash:true});
      }
      window.scrollTo(0,0);
    }else if(h==='build' || h.indexOf('build-')===0){
      setMode('build');
      var key=h.indexOf('build-')===0?h.slice(6):'';
      for(var i=0;i<TARGETS.length;i++) if(TARGETS[i].key===key){ selectTarget(i); break; }
      window.scrollTo(0,0);
    }else if(h==='reaction' || h.indexOf('reaction-')===0){
      setMode('reaction');
      var rk=h.indexOf('reaction-')===0?decodeURIComponent(h.slice(9)):'';
      if(rk) setTimeout(function(){ if(window.ModelReaction && window.ModelReaction.open) window.ModelReaction.open(rk); },30);
      window.scrollTo(0,0);
    }else if(h==='compare' || h.indexOf('compare-')===0){
      setMode('compare');
      var ck=h.indexOf('compare-')===0?decodeURIComponent(h.slice(8)):'';
      if(ck && window.ModelCompare) window.ModelCompare.setTopic(ck,{noHash:true});
      window.scrollTo(0,0);
    }else if(h && !document.querySelector('#modelChips .model-chip[data-key="'+h+'"]')){
      
    }else if(h){ setMode('view'); }
  }
  window.addEventListener('hashchange',fromHash);
  refresh();
  fromHash();
  window.ModelBuilder={addAtom:addAtom, clear:clearTray, setMode:setMode};
})();
