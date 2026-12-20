(function(){
  'use strict';
  if(!document.getElementById('view-model')) return;
  var T=window.LabTools, $=T.$, $$=T.$, cv=$('#buildCanvas'), ctx=cv?cv.getContext('2d'):null;
  if(!cv) return;
  var COLORS={H:{c:'#f2f5f8',t:'#0d1117',n:'氢'},C:{c:'#6b7380',t:'#ffffff',n:'碳'},O:{c:'#ef5b5b',t:'#ffffff',n:'氧'},N:{c:'#5b8ef0',t:'#ffffff',n:'氮'},S:{c:'#e0b84f',t:'#1a1408',n:'硫'},F:{c:'#7ee787',t:'#08160d',n:'氟'},B:{c:'#f08a6c',t:'#160b07',n:'硼'},Na:{c:'#a78bfa',t:'#120c22',n:'钠'},Cl:{c:'#4ecb8f',t:'#06170f',n:'氯'}};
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
    /* 拼装台背景：圆底烧瓶轮廓 */
    ctx.save();
    ctx.strokeStyle='rgba(120,150,180,.28)'; ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(w/2-26,h*0.12); ctx.lineTo(w/2-26,h*0.3);
    ctx.bezierCurveTo(w/2-110,h*0.42,w/2-105,h*0.84,w/2,h*0.88);
    ctx.bezierCurveTo(w/2+105,h*0.84,w/2+110,h*0.42,w/2+26,h*0.3);
    ctx.lineTo(w/2+26,h*0.12); ctx.stroke();
    ctx.fillStyle='rgba(63,182,168,.04)'; ctx.fill();
    ctx.restore();
    /* 目标与成功状态 */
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
    /* 原子绘制：网格排布 */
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
  function setMode(mode){
    var build=mode==='build', reaction=mode==='reaction', periodic=mode==='periodic';
    $('#modelBuild').style.display=build?'':'none';
    $('#modelView').style.display=(!build && !reaction && !periodic)?'':'none';
    $('#modelReaction').style.display=reaction?'':'none';
    if($('#modelPeriodic')) $('#modelPeriodic').style.display=periodic?'':'none';
    $('#modelTabBuild').classList.toggle('on',build);
    $('#modelTabView').classList.toggle('on',!build && !reaction && !periodic);
    $('#modelTabReaction').classList.toggle('on',reaction);
    if($('#modelTabPeriodic')) $('#modelTabPeriodic').classList.toggle('on',periodic);
    $('#modelTabBuild').setAttribute('aria-selected',build?'true':'false');
    $('#modelTabView').setAttribute('aria-selected',(!build&&!reaction&&!periodic)?'true':'false');
    $('#modelTabReaction').setAttribute('aria-selected',reaction?'true':'false');
    if($('#modelTabPeriodic')) $('#modelTabPeriodic').setAttribute('aria-selected',periodic?'true':'false');
    if($('#modelHeadActions')) $('#modelHeadActions').style.display=(build||reaction||periodic)?'none':'';
    if(build){ refresh(); }
    else if(reaction){ if(window.ModelReaction) window.ModelReaction.onShow(); }
    else if(periodic){ if(window.ModelPeriodic) window.ModelPeriodic.onShow(); }
    else{ var on=$('#modelChips .model-chip.on'); if(on) setTimeout(function(){ on.click(); },0); }
  }
  $('#modelTabView').addEventListener('click',function(){ setMode('view'); });
  $('#modelTabBuild').addEventListener('click',function(){ setMode('build'); });
  $('#modelTabReaction').addEventListener('click',function(){ setMode('reaction'); });
  if($('#modelTabPeriodic')) $('#modelTabPeriodic').addEventListener('click',function(){ setMode('periodic'); });
  window.ModelLab={
    setMode:setMode,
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
    window.LabNotebook.add({lab:'模型',experiment:'拼分子 · '+t.name,summary:'成功拼出 '+t.formula+'（'+totalAtoms()+' 个原子）；'+t.hint});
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
    }else if(h && !document.querySelector('#modelChips .model-chip[data-key="'+h+'"]')){
      /* 保留默认模型 */
    }else if(h){ setMode('view'); }
  }
  window.addEventListener('hashchange',fromHash);
  refresh();
  fromHash();
  var RX=window.REACTION_DATA || [
    {key:'h2o',title:'氢气燃烧生成水',en:'Formation of water by hydrogen combustion',type:'化合反应 · 氧化还原',typeEn:'Combination reaction · Redox reaction',equation:'2H₂ + O₂ → 2H₂O',essence:'旧的 H—H、O=O 键断裂，H 与 O 重新形成 O—H 键；反应前后原子种类、数目和质量守恒。',graph:'放热反应（exothermic reaction）：生成物总能量低于反应物；燃烧需先达到着火点，放出的热量维持反应继续进行。',terms:[{zh:'化合反应',en:'combination reaction',note:'由两种或两种以上物质生成一种新物质的反应。'},{zh:'氧化还原反应',en:'redox reaction',note:'有电子转移（化合价升降）的反应，表现为氧化剂被还原、还原剂被氧化。'},{zh:'化学计量数',en:'stoichiometric coefficient',note:'方程式中各物质化学式前的整数，表示粒子个数比。'}],nodes:[
      {e:'H',r:[-.78,-.35],p:[-.62,-.18]},{e:'H',r:[-.58,-.18],p:[-.28,-.18]},
      {e:'H',r:[.58,-.18],p:[.28,-.18]},{e:'H',r:[.78,-.35],p:[.62,-.18]},
      {e:'O',r:[-.18,.25],p:[-.42,.18]},{e:'O',r:[.18,.25],p:[.42,.18]}
    ],oldBonds:[[0,1],[2,3],[4,5]],newBonds:[[4,0],[4,1],[5,2],[5,3]]},
    {key:'electro',title:'电解水',en:'Electrolysis of water',type:'分解反应 · 氧化还原',typeEn:'Decomposition reaction · Redox reaction',equation:'2H₂O —通电→ 2H₂↑ + O₂↑',essence:'通电使水分子中的 H—O 键断裂，氢原子重新结合成 H₂、氧原子重新结合成 O₂；阴极生成 H₂、阳极生成 O₂，体积比约 2∶1。',graph:'分解反应（decomposition）：水分解需要吸收能量（电能）；可用燃着的木条检验——H₂ 燃烧产生淡蓝色火焰，O₂ 使木条燃烧更旺。',terms:[{zh:'电解',en:'electrolysis',note:'在直流电作用下使物质发生分解的反应。'},{zh:'分解反应',en:'decomposition reaction',note:'由一种物质生成两种或两种以上其他物质的反应。'},{zh:'氧化还原反应',en:'redox reaction',note:'水中的氢、氧元素化合价发生变化的反应，H 由 +1 降为 0，O 由 −2 升为 0。'}],nodes:[
      {e:'H',r:[-.78,-.15],p:[-.7,.15]},{e:'O',r:[-.45,.1],p:[-.1,-.15]},
      {e:'H',r:[-.12,-.15],p:[-.5,.15]},{e:'H',r:[.12,-.15],p:[.44,.2]},
      {e:'O',r:[.45,.1],p:[.16,-.15]},{e:'H',r:[.78,-.15],p:[.64,.2]}
    ],oldBonds:[[0,1],[1,2],[3,4],[4,5]],newBonds:[[0,2],[1,4],[3,5]]},
    {key:'h2o2',title:'过氧化氢分解制氧气',en:'Decomposition of hydrogen peroxide to oxygen',type:'分解反应 · 氧化还原',typeEn:'Decomposition reaction · Redox reaction',equation:'2H₂O₂ —MnO₂→ 2H₂O + O₂↑',essence:'H₂O₂ 中的 O—O 键断裂，一部分氧原子与氢结合成 H₂O，另一部分氧原子结合成 O₂；MnO₂ 作催化剂，反应前后质量和化学性质不变。',graph:'分解反应（decomposition）：一种物质生成两种或两种以上物质；催化剂只改变反应速率，不改变生成物的量。可用带火星木条检验 O₂（复燃）。',terms:[{zh:'分解反应',en:'decomposition reaction',note:'由一种物质生成两种或两种以上其他物质的反应。'},{zh:'催化剂',en:'catalyst',note:'改变化学反应速率而反应前后质量和化学性质都不变的物质。'},{zh:'质量守恒定律',en:'law of conservation of mass',note:'参加反应的各物质质量总和等于反应后生成的各物质质量总和。'}],nodes:[
      {e:'H',r:[-.9,-.3],p:[-.85,.3]},{e:'O',r:[-.75,0],p:[-.65,0]},
      {e:'O',r:[-.55,0],p:[.65,0]},{e:'H',r:[-.4,-.3],p:[-.45,.3]},
      {e:'H',r:[.4,-.3],p:[-.25,.3]},{e:'O',r:[.55,0],p:[-.05,0]},
      {e:'O',r:[.75,0],p:[.85,0]},{e:'H',r:[.9,-.3],p:[.15,.3]}
    ],oldBonds:[[0,1],[1,2],[2,3],[4,5],[5,6],[6,7]],newBonds:[[1,0],[1,3],[5,4],[5,7],[2,6]]},
    {key:'fecu',title:'铁与硫酸铜溶液的置换反应',en:'Displacement of copper by iron in copper sulfate solution',type:'置换反应 · 氧化还原',typeEn:'Single-displacement reaction · Redox reaction',equation:'Fe + CuSO₄ → FeSO₄ + Cu',essence:'Fe 原子失去电子变成 Fe²⁺ 进入溶液，Cu²⁺ 得到电子被还原为 Cu 析出；金属活动性 Fe > Cu，所以铁能置换出铜。',graph:'置换反应（displacement）：单质 + 化合物 → 新单质 + 新化合物；溶液颜色由蓝色变浅绿色，铁表面覆盖红色铜。',terms:[{zh:'置换反应',en:'displacement reaction',note:'一种单质与一种化合物反应，生成另一种单质和另一种化合物的反应。'},{zh:'金属活动性顺序',en:'metal activity series',note:'按金属活动性强弱排列的顺序，活动性强的金属能把活动性弱的金属从其盐溶液中置换出来。'},{zh:'氧化还原反应',en:'redox reaction',note:'有电子转移（化合价升降）的反应，Fe 被氧化、Cu²⁺ 被还原。'}],nodes:[
      {e:'Fe',r:[-.8,-.1],p:[-.3,.08]},{e:'Cu',r:[.12,.1],p:[.8,-.3]},
      {e:'S',r:[.45,.1],p:[.15,.12]},{e:'O',r:[.3,-.2],p:[.05,-.2]},
      {e:'O',r:[.6,-.2],p:[.25,-.2]},{e:'O',r:[.4,.35],p:[.1,.4]},
      {e:'O',r:[.75,.35],p:[.35,.4]}
    ],oldBonds:[[1,2],[2,3],[2,4],[2,5],[2,6]],newBonds:[[0,2],[2,3],[2,4],[2,5],[2,6]]},
      {key:'neutral',title:'盐酸与氢氧化钠中和反应',en:'Neutralization of hydrochloric acid with sodium hydroxide',type:'中和反应 · 复分解反应',typeEn:'Neutralization · Double-displacement reaction',equation:'HCl + NaOH → NaCl + H₂O',essence:'H⁺ 与 OH⁻ 结合生成 H₂O，Na⁺ 与 Cl⁻ 留在溶液中；反应前后原子种类、数目不变。',graph:'放热反应，pH 由酸性/碱性趋近 7。属于酸与碱的复分解反应，离子本质为 H⁺ + OH⁻ → H₂O。',terms:[{zh:'中和反应',en:'neutralization reaction',note:'酸与碱反应生成盐和水的反应。'},{zh:'复分解反应',en:'double-displacement reaction',note:'两种化合物互相交换成分，生成另外两种化合物的反应。'},{zh:'离子方程式',en:'ionic equation',note:'用实际参加反应的离子符号表示反应的式子。'}],nodes:[
      {e:'H',r:[-.82,-.2],p:[-.5,-.2]},{e:'Cl',r:[-.55,.12],p:[.82,.12]},
      {e:'Na',r:[.55,.12],p:[.55,.12]},{e:'O',r:[.82,-.2],p:[-.18,.12]},{e:'H',r:[.98,.18],p:[.18,-.2]}
    ],oldBonds:[[0,1],[2,3]],newBonds:[[3,0],[3,4],[2,1]]},
    {key:'ch4cl2',title:'甲烷与氯气取代反应',en:'Substitution of methane with chlorine',type:'取代反应',typeEn:'Substitution reaction',equation:'CH₄ + Cl₂ → CH₃Cl + HCl',essence:'C—H 键与 Cl—Cl 键断裂，形成 C—Cl 键和 H—Cl 键；甲烷中的一个 H 被 Cl 取代。',graph:'属于有机取代（substitution）；光照提供反应条件，反应可继续生成 CH₂Cl₂、CHCl₃、CCl₄ 与 HCl。',terms:[{zh:'取代反应',en:'substitution reaction',note:'有机物中的原子或原子团被其他原子或原子团替代的反应。'},{zh:'结构式',en:'structural formula',note:'用短线表示共价键、写出原子连接方式的式子。'}],nodes:[
      {e:'C',r:[-.55,.1],p:[-.4,.1]},{e:'H',r:[-.8,-.2],p:[-.65,-.15]},{e:'H',r:[-.5,-.35],p:[-.35,-.3]},
      {e:'H',r:[-.3,.05],p:[-.15,.15]},{e:'H',r:[-.65,.35],p:[-.65,.45]},{e:'Cl',r:[.15,.1],p:[.05,.1]},{e:'Cl',r:[.4,.1],p:[.6,.2]}
    ],oldBonds:[[0,1],[0,2],[0,3],[0,4],[5,6]],newBonds:[[0,1],[0,2],[0,3],[0,5],[4,6]]},
    {key:'enzyme',title:'酶催化分解底物',en:'Enzyme-catalyzed breakdown of substrate',type:'酶促反应',typeEn:'Enzyme-catalyzed reaction',equation:'底物 —酶→ 产物',essence:'酶通过活性中心结合底物，降低活化能；反应前后酶的结构和质量不变，底物转化为产物。',graph:'活化能（activation energy）曲线：有酶时反应能垒更低；酶不改变化学平衡，只缩短达到平衡的时间。',generic:true,terms:[{zh:'酶促反应',en:'enzyme-catalyzed reaction',note:'由酶催化完成的化学反应。'},{zh:'活化能',en:'activation energy',note:'反应物分子变为活跃状态所需的最低能量。'},{zh:'专一性',en:'specificity',note:'一种酶通常只催化一种或一类底物。'}]}
  ];
  var rxState={rx:0,step:0,t:0,playing:false,quiz:false,chartHover:null,speed:1,lastTs:0,raf:0,duration:2300};
  var RX_CHARTS={
    h2o:{kind:'energy',exo:true,ea:.34,tag:'放热 · 能量曲线'},
    electro:{kind:'energy',exo:false,ea:.30,need:'通电',tag:'吸热 · 能量曲线'},
    h2o2:{kind:'energy',exo:true,ea:.34,cat:.15,catLabel:'MnO₂ 催化',tag:'放热 · 催化剂降低活化能'},
    fecu:{kind:'energy',exo:true,ea:.24,tag:'放热 · 置换反应'},
    nacl:{kind:'energy',exo:true,ea:.28,tag:'放热 · 化合反应'},
    znhcl:{kind:'energy',exo:true,ea:.30,tag:'放热 · 置换反应'},
    cuoh2:{kind:'energy',exo:false,ea:.40,need:'加热',tag:'吸热 · 还原反应'},
    nah2o:{kind:'energy',exo:true,ea:.20,tag:'剧烈放热 · 能量曲线'},
    so2o2:{kind:'energy',exo:true,ea:.36,cat:.02,catLabel:'催化剂',tag:'放热 · 可逆反应'},
    cl2naoh:{kind:'energy',exo:true,ea:.24,tag:'放热 · 歧化反应'},
    h2cl2:{kind:'energy',exo:true,ea:.30,tag:'放热 · 化合反应'},
    carbon:{kind:'energy',exo:true,ea:.34,need:'点燃',tag:'放热 · 燃烧反应'},
    altherm:{kind:'energy',exo:true,ea:.16,tag:'强烈放热 · 铝热反应'},
    neutral:{kind:'ph',tag:'酸碱中和 · pH 曲线'},
    ch4cl2:{kind:'energy',exo:true,ea:.36,need:'光照',tag:'放热 · 取代反应'},
    enzyme:{kind:'energy',exo:true,ea:.40,cat:.14,catLabel:'有酶催化',tag:'酶催化 · 活化能降低'}
  };
  var rxCv=$('#rxCanvas'), rxCtx=rxCv?rxCv.getContext('2d'):null;
  var chartCv=$('#rxChart');
  function clamp01(v){ return Math.max(0,Math.min(1,v)); }
  function rxSmooth(u){ u=clamp01(u); return u*u*(3-2*u); }
  function rxLerp(a,b,u){ return a+(b-a)*u; }
  function rxPhase(t){ return t<0.22?0:(t<0.5?1:(t<0.78?2:3)); }
  function rxNodePos(n,t){
    var u=rxSmooth((t-.24)/.52);
    var bx=rxLerp(n.r[0],n.p[0],u), by=rxLerp(n.r[1],n.p[1],u);
    var burst=Math.sin(Math.PI*clamp01((t-.18)/.62));
    if(burst<=0.001) return [bx,by];
    var sx=bx>=0?1:(bx<0?-1:(n.r[0]>=0?1:-1));
    var sy=by>=0?1:(by<0?-1:(n.r[1]>=0?1:-1));
    return [bx+sx*burst*.14, by+sy*burst*.045];
  }
  function rxAtomColor(e){ return e==='O'?'#ef5b5b':e==='C'?'#6b7380':e==='Cl'?'#4ecb8f':e==='N'?'#5b8ef0':e==='Na'?'#a78bfa':e==='S'?'#e0b84f':e==='Fe'?'#d95f3b':e==='Cu'?'#b87333':e==='Zn'?'#8fa3b8':'#f2f5f8'; }
  function rxChColor(s){ return (s.indexOf('−')>=0 || s.indexOf('-')>=0) ? '#7fd3ff' : '#ffb86b'; }
  function parseOx(s){ return parseFloat(String(s||'0').replace('−','-')); }
  function rxPill(ctx,x,y,txt,color,font,alpha){
    if(alpha===undefined) alpha=.82;
    if(alpha<=.015) return;
    ctx.save(); ctx.globalAlpha=clamp01(alpha);
    ctx.font=font; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    var tw=ctx.measureText(txt).width+9;
    ctx.fillStyle='rgba(10,14,20,.82)'; ctx.beginPath(); ctx.roundRect(x-tw/2,y-10,tw,14.5,4); ctx.fill();
    ctx.fillStyle=color; ctx.fillText(txt,x,y+1);
    ctx.restore();
  }
  function drawRxEnzyme(ctx,w,h,t){
    var cx=w*0.43, cy=h*0.55, R=Math.min(w,h)*0.28;
    ctx.save();
    var breathe=1+0.015*Math.sin(t*Math.PI*2);
    ctx.fillStyle='rgba(139,111,192,.22)'; ctx.strokeStyle='#8b6fc0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.ellipse(cx,cy,R*1.12*breathe,R*0.94*breathe,-.12,0,Math.PI*2); ctx.fill(); ctx.stroke();
    var px=cx+R*0.78, py=cy;
    ctx.fillStyle='rgba(10,14,20,.94)'; ctx.beginPath(); ctx.ellipse(px,py,R*0.32,R*0.38,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='rgba(139,111,192,.85)'; ctx.lineWidth=1.5; ctx.setLineDash([4,5]); ctx.stroke(); ctx.setLineDash([]);
    var approach=rxSmooth(clamp01(t/0.26)), bind=rxSmooth(clamp01((t-0.26)/0.18));
    var cat=rxSmooth(clamp01((t-0.44)/0.24)), rel=rxSmooth(clamp01((t-0.68)/0.24));
    var boundX=px-R*0.06;
    var sx=w*0.18;
    if(t<0.26) sx=rxLerp(w*0.18,boundX,approach);
    else if(t<0.68) sx=boundX;
    else sx=rxLerp(boundX,w*0.82,rel);
    var sep=0;
    if(t>=0.44) sep = t<0.68 ? cat*R*0.16 : R*0.16 + rel*R*0.18;
    var ax=sx, ay=cy-sep, bx=sx, by=cy+sep;
    if(t<0.52 && sep<R*0.05){
      ctx.strokeStyle='rgba(224,184,79,.9)'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(ax,ay-12); ctx.lineTo(bx,by+12); ctx.stroke();
    }
    var sr=Math.max(11,Math.min(15,R*0.17));
    ctx.fillStyle='#e0b84f'; ctx.beginPath(); ctx.arc(ax,ay,sr,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#ef6b6b'; ctx.beginPath(); ctx.arc(bx,by,sr,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#101418'; ctx.font='bold 10px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(t<0.52?'底':'产',ax,ay+0.5); ctx.fillText(t<0.52?'物':'物',bx,by+0.5);
    ctx.textBaseline='alphabetic';
    var phase=t<0.26?'底物接近酶分子':(t<0.44?'诱导契合 · 形成酶—底物复合物':(t<0.68?'催化：降低活化能 · 底物转化为产物':'产物释放 · 酶结构恢复'));
    ctx.fillStyle='#e8e1ff'; ctx.font='12px "Microsoft YaHei"'; ctx.textAlign='center';
    ctx.fillText(phase,w/2,22);
    ctx.fillStyle='#9fb0c4'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='left';
    ctx.fillText('酶蛋白（反应前后本身不变）',w*0.08,h*0.12);
    ctx.fillText('活性中心：与底物特异性结合',w*0.08,h*0.88);
    ctx.textAlign='right'; ctx.fillText('底物 → 产物',w*0.92,h*0.88);
    ctx.fillText(t<0.68?'局部电荷互补（氢键 / 静电作用）':'酶—底物复合物 → 酶 + 产物',w*0.92,h*0.12);
    var barW=Math.min(w-28,320), bx0=(w-barW)/2, by0=h-12;
    ctx.fillStyle='rgba(120,150,180,.22)'; ctx.fillRect(bx0,by0,barW,3);
    ctx.fillStyle=rxState.quiz?'rgba(255,207,122,.85)':'#48d6b0'; ctx.fillRect(bx0,by0,barW*clamp01(t),3);
    ctx.restore();
  }
  function drawRx(){
    if(!rxCv || $('#modelReaction').style.display==='none') return;
    var size=T.fitCanvas(rxCv), w=size.w, h=size.h, ctx=rxCtx;
    ctx.clearRect(0,0,w,h);
    var rx=RX[rxState.rx], t=clamp01(rxState.t);
    if(rx.generic){ drawRxEnzyme(ctx,w,h,t); return; }
    var pts=rx.nodes.map(function(n){ var p=rxNodePos(n,t); return [w/2+p[0]*w*0.36,h/2-p[1]*h*0.32]; });
    var pulse=Math.sin(Math.PI*clamp01((t-.2)/.58));
    function bond(list,colorRGB,alpha,width,dashed,dashOffset){
      if(!list || alpha<=.015) return;
      list.forEach(function(b){
        var a=pts[b[0]],c=pts[b[1]];
        ctx.save(); ctx.globalAlpha=clamp01(alpha);
        if(b[2]==='i'){
          ctx.setLineDash([4,4]); ctx.lineDashOffset=dashOffset||0; ctx.strokeStyle='rgba(224,168,79,.95)'; ctx.lineWidth=Math.max(1.8,width*.75);
          ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(c[0],c[1]); ctx.stroke();
        }else{
          ctx.strokeStyle='rgb('+colorRGB+')'; ctx.lineWidth=width;
          if(dashed){ ctx.setLineDash([6,5]); ctx.lineDashOffset=dashOffset||0; }
          ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(c[0],c[1]); ctx.stroke();
        }
        ctx.restore();
      });
    }
    function polarArrows(list,key,alpha){
      if(!list || alpha<=.015) return;
      list.forEach(function(b){
        var na=rx.nodes[b[0]], nc=rx.nodes[b[1]];
        var ca=na[key]||'', cc=nc[key]||'';
        if(ca.indexOf('δ')!==0 || cc.indexOf('δ')!==0 || ca===cc) return;
        var pa=pts[b[0]], pc=pts[b[1]];
        var dx=pc[0]-pa[0], dy=pc[1]-pa[1], len=Math.hypot(dx,dy)||1;
        var mx=(pa[0]+pc[0])/2, my=(pa[1]+pc[1])/2;
        var nx=-dy/len, ny=dx/len;
        var offX=nx*11, offY=ny*11;
        var negAtP=ca.indexOf('−')>=0;
        var sign=negAtP?-1:1;
        var L=Math.min(19,len*0.3);
        var cx0=mx+offX, cy0=my+offY;
        var ux=dx/len*sign, uy=dy/len*sign;
        var x1=cx0-ux*L, y1=cy0-uy*L, x2=cx0+ux*L, y2=cy0+uy*L;
        ctx.save(); ctx.globalAlpha=clamp01(alpha);
        ctx.strokeStyle='rgba(255,207,122,.9)'; ctx.fillStyle='rgba(255,207,122,.92)'; ctx.lineWidth=1.7;
        ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x2,y2); ctx.lineTo(x2-ux*6.5-uy*3.4,y2-uy*6.5+ux*3.4); ctx.lineTo(x2-ux*6.5+uy*3.4,y2-uy*6.5-ux*3.4); ctx.closePath(); ctx.fill();
        ctx.restore();
      });
    }
    var bondSwap=rxSmooth((t-.38)/.34);
    var oldAlpha=1-bondSwap, newAlpha=bondSwap;
    function bkey(b){ return b[0]+'-'+b[1]+'-'+(b[2]||''); }
    var oldKey={},newKey={},oldOnlyBonds=[],newOnlyBonds=[],keepBonds=[];
    (rx.oldBonds||[]).forEach(function(b){ oldKey[bkey(b)]=1; });
    (rx.newBonds||[]).forEach(function(b){ newKey[bkey(b)]=1; });
    (rx.oldBonds||[]).forEach(function(b){ if(newKey[bkey(b)]) keepBonds.push(b); else oldOnlyBonds.push(b); });
    (rx.newBonds||[]).forEach(function(b){ if(!oldKey[bkey(b)]) newOnlyBonds.push(b); });
    var kr=Math.round(190+(126-190)*bondSwap), kg=Math.round(205+(231-205)*bondSwap), kb=Math.round(220+(135-220)*bondSwap);
    bond(keepBonds,kr+','+kg+','+kb,1,2.8,false,0);
    bond(oldOnlyBonds,'190,205,220',oldAlpha,1.2+3*oldAlpha,oldAlpha<.96,-t*70);
    bond(newOnlyBonds,'126,231,135',newAlpha,1.2+3*newAlpha,newAlpha<.96,t*70);
    if(!rxState.quiz){
      var polSwap=rxSmooth((t-.36)/.32);
      polarArrows(rx.oldBonds,'ch',1-polSwap);
      polarArrows(rx.newBonds,'ch2',polSwap);
    }
    var involved={};
    (rx.oldBonds||[]).concat(rx.newBonds||[]).forEach(function(b){ involved[b[0]]=1; involved[b[1]]=1; });
    (rx.etransfer||[]).forEach(function(tr){ involved[tr.from]=1; involved[tr.to]=1; });
    rx.nodes.forEach(function(n,i){
      var p=pts[i], r=15+1.6*pulse, end=n.e==='H'?'#c9d1d9':'#334155', g=ctx.createRadialGradient(p[0]-5,p[1]-6,2,p[0],p[1],r);
      if(involved[i] && pulse>0.02){
        ctx.save(); ctx.strokeStyle='rgba(255,207,122,'+(0.5*pulse)+')'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.arc(p[0],p[1],r+4.5,0,Math.PI*2); ctx.stroke(); ctx.restore();
      }
      g.addColorStop(0,'#fff'); g.addColorStop(.3,rxAtomColor(n.e)); g.addColorStop(1,end);
      ctx.beginPath(); ctx.arc(p[0],p[1],r,0,Math.PI*2); ctx.fillStyle=g; ctx.fill();
      ctx.strokeStyle='rgba(0,0,0,.35)'; ctx.lineWidth=1; ctx.stroke();
      var dark=n.e==='H'||n.e==='S'||n.e==='Na'||n.e==='Zn';
      ctx.fillStyle=dark?'#0d1117':'#fff'; ctx.font='bold '+(n.e.length>1?10:11)+'px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(n.e,p[0],p[1]); ctx.textBaseline='alphabetic';
    });
    if(!rxState.quiz){
      var oldChA=1-rxSmooth((t-.32)/.14), newChA=rxSmooth((t-.42)/.16);
      var oldOxA=1-rxSmooth((t-.32)/.14), newOxA=rxSmooth((t-.42)/.16);
      rx.nodes.forEach(function(n,i){
        var p=pts[i];
        if(n.ch && n.ch2 && n.ch===n.ch2){
          rxPill(ctx,p[0],p[1]-24,n.ch,rxChColor(n.ch),'bold 11.5px Consolas,"Microsoft YaHei"',.9);
        }else{
          if(n.ch && oldChA>.02) rxPill(ctx,p[0],p[1]-24,n.ch,rxChColor(n.ch),'bold 11.5px Consolas,"Microsoft YaHei"',oldChA*.9);
          if(n.ch2 && newChA>.02) rxPill(ctx,p[0],p[1]-24,n.ch2,rxChColor(n.ch2),'bold 11.5px Consolas,"Microsoft YaHei"',newChA*.9);
        }
        if(n.ox!==undefined && n.ox2!==undefined && n.ox===n.ox2){
          rxPill(ctx,p[0],p[1]+28,n.ox,'#9fb0c4','bold 10.5px Consolas,"Microsoft YaHei"',.85);
        }else{
          if(n.ox && oldOxA>.02) rxPill(ctx,p[0],p[1]+28,n.ox,'#9fb0c4','bold 10.5px Consolas,"Microsoft YaHei"',oldOxA*.85);
          if(n.ox2 && newOxA>.02){
            var dir='';
            if(n.ox!==undefined && n.ox!==n.ox2) dir=parseOx(n.ox2)>parseOx(n.ox)?'↑':'↓';
            var txt=n.ox2+(dir?' '+dir:'');
            var col=dir==='↑'?'#ffb86b':(dir==='↓'?'#7fd3ff':'#9fb0c4');
            rxPill(ctx,p[0],p[1]+28,txt,col,'bold 10.5px Consolas,"Microsoft YaHei"',newOxA*.85);
          }
        }
      });
    }
    if(!rxState.quiz && rx.etransfer && rx.etransfer.length && t>.16 && t<.90){
      var ep=clamp01((t-.16)/.64);
      var eaIn=rxSmooth(ep/.12), eaOut=1-rxSmooth((ep-.86)/.14), eAlpha=eaIn*eaOut;
      rx.etransfer.forEach(function(tr,idx){
        var a=pts[tr.from], b=pts[tr.to];
        var dx=b[0]-a[0], dy=b[1]-a[1], len=Math.hypot(dx,dy)||1;
        if(len<2) return;
        var sx=a[0]+dx/len*21, sy=a[1]+dy/len*21;
        var ex=b[0]-dx/len*22, ey=b[1]-dy/len*22;
        if(Math.hypot(ex-sx,ey-sy)<8) return;
        var arc=42+Math.abs(dx)*0.12+(idx%3)*11;
        var cx=(sx+ex)/2, cy=Math.min(sy,ey)-arc;
        function qpt(s){ var u=1-s; return [u*u*sx+2*u*s*cx+s*s*ex, u*u*sy+2*u*s*cy+s*s*ey]; }
        ctx.save(); ctx.globalAlpha=eAlpha*.32; ctx.strokeStyle='#ffb86b'; ctx.lineWidth=1.5; ctx.setLineDash([5,5]);
        ctx.beginPath(); ctx.moveTo(sx,sy); ctx.quadraticCurveTo(cx,cy,ex,ey); ctx.stroke(); ctx.restore();
        if(eAlpha>.015){
          var tail=Math.max(0,ep-.24), seg=[];
          for(var k=0;k<=12;k++) seg.push(qpt(rxLerp(tail,ep,k/12)));
          ctx.save(); ctx.globalAlpha=eAlpha; ctx.strokeStyle='#ffb86b'; ctx.lineWidth=2.6; ctx.lineJoin='round'; ctx.lineCap='round';
          ctx.beginPath(); seg.forEach(function(q,i){ if(i===0) ctx.moveTo(q[0],q[1]); else ctx.lineTo(q[0],q[1]); }); ctx.stroke();
          var hp=qpt(ep), hp2=qpt(Math.min(1,ep+.02)), hp0=qpt(Math.max(0,ep-.02));
          var tx=hp2[0]-hp0[0], ty=hp2[1]-hp0[1], tl=Math.hypot(tx,ty)||1; tx/=tl; ty/=tl;
          ctx.fillStyle='#7fd3ff';
          ctx.beginPath(); ctx.moveTo(hp[0]+tx*8,hp[1]+ty*8); ctx.lineTo(hp[0]-tx*5-ty*4.2,hp[1]-ty*5+tx*4.2); ctx.lineTo(hp[0]-tx*5+ty*4.2,hp[1]-ty*5-tx*4.2); ctx.closePath(); ctx.fill();
          ctx.fillStyle='#ffb86b'; ctx.beginPath(); ctx.arc(hp[0],hp[1],8,0,Math.PI*2); ctx.fill();
          ctx.strokeStyle='rgba(255,255,255,.85)'; ctx.lineWidth=1.2; ctx.stroke();
          ctx.fillStyle='#1a1206'; ctx.font='bold 8.5px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
          ctx.fillText('e⁻',hp[0],hp[1]+0.5); ctx.restore();
        }
        if(tr.label){
          var lp=qpt(.5), la=rxSmooth((ep-.32)/.22)*eaOut;
          rxPill(ctx,lp[0],lp[1],tr.label,'#ffe2b8','bold 11.5px Consolas,"Microsoft YaHei"',la*.95);
        }
      });
    }
    var phase=rxPhase(t);
    var labels=['反应物 Reactants','旧键断裂 · 电子转移 Bond breaking & e⁻ transfer','新键形成 · 原子重排 Bond forming','生成物 Products'];
    ctx.fillStyle='#9fb0c4'; ctx.font='12px "Microsoft YaHei"'; ctx.textAlign='center';
    ctx.fillText(labels[phase],w/2,22);
    if(rxState.quiz){
      ctx.fillStyle='rgba(255,207,122,.92)'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='left';
      ctx.fillText('自测模式：先判断化合价升降、电子转移方向与 δ+/δ− 电荷偏移，再点「显示标注」核对',14,40);
    }else if(rx.redox || rx.chargeNote){
      ctx.fillStyle='rgba(159,176,196,.72)'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='left';
      ctx.fillText('δ+/δ− 电荷偏移（箭头指向 δ−）· 化合价 ↑升 ↓降 · 橙弧线 e⁻ 电子转移',14,40);
    }
    var barW=Math.min(w-28,320), bx=(w-barW)/2, by=h-12;
    ctx.fillStyle='rgba(120,150,180,.22)'; ctx.fillRect(bx,by,barW,3);
    ctx.fillStyle=rxState.quiz?'rgba(255,207,122,.85)':'#48d6b0'; ctx.fillRect(bx,by,barW*t,3);
  }
  function drawRxChart(){
    if(!chartCv || $('#modelReaction').style.display==='none') return;
    var size=T.fitCanvas(chartCv), w=size.w, h=size.h; if(!w || !h) return;
    var ctx=chartCv.getContext('2d'); ctx.clearRect(0,0,w,h);
    var rx=RX[rxState.rx], spec=RX_CHARTS[rx.key]||RX_CHARTS.h2o;
    var tag=$('#rxChartTag'); if(tag) tag.textContent=spec.tag||'图像模型';
    var read=$('#rxChartRead');
    var pl=44,pr=16,pt=26,pb=28, gw=w-pl-pr, gh=h-pt-pb;
    function grid(){
      ctx.strokeStyle='rgba(120,150,180,.16)'; ctx.lineWidth=1; ctx.setLineDash([]);
      for(var i=0;i<=4;i++){ var y=pt+gh*i/4; ctx.beginPath(); ctx.moveTo(pl,y); ctx.lineTo(pl+gw,y); ctx.stroke(); }
      for(var j=0;j<=4;j++){ var x=pl+gw*j/4; ctx.beginPath(); ctx.moveTo(x,pt); ctx.lineTo(x,pt+gh); ctx.stroke(); }
    }
    if(spec.kind==='ph'){
      function phAt(v){ return 1 + 12/(1+Math.exp(-(v-20)*1.7)); }
      function X(v){ return pl+gw*(v/40); }
      function Y(p){ return pt+gh*(1-p/14); }
      grid();
      ctx.strokeStyle='rgba(159,216,255,.5)'; ctx.lineWidth=1.4; ctx.setLineDash([4,4]);
      ctx.beginPath(); ctx.moveTo(pl,Y(7)); ctx.lineTo(pl+gw,Y(7)); ctx.stroke();
      ctx.setLineDash([5,4]); ctx.strokeStyle='rgba(224,168,79,.7)';
      ctx.beginPath(); ctx.moveTo(X(20),pt); ctx.lineTo(X(20),pt+gh); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle='#7fd3ff'; ctx.lineWidth=2.6; ctx.beginPath();
      for(var v=0;v<=40;v+=0.25){ var px=X(v), py=Y(phAt(v)); if(v===0) ctx.moveTo(px,py); else ctx.lineTo(px,py); }
      ctx.stroke();
      ctx.fillStyle='#9fb0c4'; ctx.font='10.5px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText('0',pl,pt+gh+15); ctx.fillText('20',X(20),pt+gh+15); ctx.fillText('40',pl+gw,pt+gh+15);
      ctx.fillText('V(HCl) / mL →',pl+gw/2,pt+gh+27);
      ctx.textAlign='left'; ctx.fillText('pH',4,pt-9);
      ctx.textAlign='right'; ctx.fillText('14',pl-6,pt+9); ctx.fillText('7',pl-6,Y(7)+3); ctx.fillText('0',pl-6,pt+gh+3);
      ctx.fillStyle='rgba(224,168,79,.95)'; ctx.textAlign='center';
      ctx.fillText('化学计量点 20.00 mL · pH=7',pl+gw/2,pt-9);
      if(rxState.chartHover!=null){
        var vv=rxState.chartHover*40, ph=phAt(vv), mx=X(vv), my=Y(ph);
        ctx.strokeStyle='rgba(255,207,122,.75)'; ctx.lineWidth=1.2; ctx.setLineDash([3,3]);
        ctx.beginPath(); ctx.moveTo(mx,pt); ctx.lineTo(mx,pt+gh); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle='#ffcf7a'; ctx.beginPath(); ctx.arc(mx,my,4.5,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(mx,my,2,0,Math.PI*2); ctx.fill();
        if(read) read.textContent='V(HCl) = '+vv.toFixed(1)+' mL · pH ≈ '+ph.toFixed(1)+(Math.abs(vv-20)<0.9?' · 滴定突跃区（酚酞红色恰好褪去）':'');
      }else if(read){ read.textContent='强酸滴定强碱：V(HCl)=20.00 mL 时恰好完全反应 pH=7；±0.1% 附近出现滴定突跃，酚酞由红色恰好褪去。移动指针读数 →'; }
      return;
    }
    var r=spec.exo?0.70:0.62, p=spec.exo?0.30:0.82, maxV=1.2;
    function Y(v){ return pt+gh*(1-v/maxV); }
    function X(x){ return pl+gw*x; }
    function smooth(x){ return x*x*(3-2*x); }
    function energyAt(x, cat){
      var base=r+(p-r)*smooth(x);
      var bar=(spec.cat!==undefined && cat)?spec.cat:spec.ea;
      return base+bar*Math.sin(Math.PI*Math.pow(x,.85));
    }
    grid();
    ctx.strokeStyle='rgba(159,176,196,.55)'; ctx.lineWidth=1.1; ctx.setLineDash([4,4]);
    ctx.beginPath(); ctx.moveTo(pl,Y(r)); ctx.lineTo(pl+gw,Y(r)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pl,Y(p)); ctx.lineTo(pl+gw,Y(p)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle='#9fb0c4'; ctx.font='10.5px "Microsoft YaHei"'; ctx.textAlign='left';
    ctx.fillText('反应物',pl+4,Y(r)-4); ctx.fillText('生成物',pl+4,Y(p)+(p>r?-5:13));
    if(spec.cat!==undefined){
      ctx.strokeStyle='#7ee787'; ctx.lineWidth=2.2; ctx.beginPath();
      for(var cx=0;cx<=1.001;cx+=0.02){ var cy=energyAt(cx,true); if(cx===0) ctx.moveTo(X(cx),Y(cy)); else ctx.lineTo(X(cx),Y(cy)); }
      ctx.stroke();
    }
    ctx.strokeStyle='#ffb86b'; ctx.lineWidth=2.6; ctx.beginPath(); var peakX=.45, peakV=0;
    for(var x=0;x<=1.001;x+=0.02){ var val=energyAt(x,false); if(val>peakV){peakV=val;peakX=x;} if(x===0) ctx.moveTo(X(x),Y(val)); else ctx.lineTo(X(x),Y(val)); }
    ctx.stroke();
    ctx.fillStyle='#ffe2b8'; ctx.font='10.5px "Microsoft YaHei"'; ctx.textAlign='center';
    ctx.fillText('活化能峰',Math.min(pl+gw-30,Math.max(pl+36,X(peakX))),Math.max(pt+14,Y(peakV)-8));
    ctx.fillStyle='#9fb0c4'; ctx.textAlign='left'; ctx.fillText(spec.exo?'放热 ΔH<0':'吸热 ΔH>0',pl+4,pt-9);
    ctx.fillStyle='#9fb0c4'; ctx.fillText('能量',4,pt-9);
    ctx.fillStyle='rgba(159,216,255,.95)'; ctx.textAlign='right';
    ctx.fillText(spec.need?'条件：'+spec.need:(spec.catLabel||'能量曲线'),pl+gw,pt-9);
    ctx.fillStyle='rgba(224,168,79,.95)'; ctx.textAlign='left'; ctx.fillText(spec.exo?'生成物能量更低':'生成物能量更高',pl+4,pt+gh+18);
    ctx.fillStyle='#9fb0c4'; ctx.textAlign='right'; ctx.fillText('反应进程 →',pl+gw,pt+gh+27);
    if(rxState.chartHover!=null){
      var hx=rxState.chartHover, hv=energyAt(hx,false), mx2=X(hx), my2=Y(hv);
      ctx.strokeStyle='rgba(255,207,122,.75)'; ctx.lineWidth=1.2; ctx.setLineDash([3,3]);
      ctx.beginPath(); ctx.moveTo(mx2,pt); ctx.lineTo(mx2,pt+gh); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle='#ffcf7a'; ctx.beginPath(); ctx.arc(mx2,my2,4.5,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(mx2,my2,2,0,Math.PI*2); ctx.fill();
      if(read){
        var extra=spec.cat!==undefined?' · 有催化剂 '+energyAt(hx,true).toFixed(2):'';
        read.textContent='反应进程 '+Math.round(hx*100)+'% · 相对能量 '+hv.toFixed(2)+extra+(spec.cat!==undefined?'（催化剂降低活化能，不改变 ΔH）':'');
      }
    }else if(read){
      read.textContent='反应物相对能量 '+r.toFixed(2)+'，生成物 '+p.toFixed(2)+'，'+(spec.exo?'放热反应 ΔH<0':'吸热反应 ΔH>0')+'；峰顶与反应物能量差为正反应活化能'+(spec.need?'；反应条件：'+spec.need:'')+(spec.cat!==undefined?'；'+(spec.catLabel||'催化剂')+'只降低活化能，不改变 ΔH':'')+'。移动指针读数 →';
    }
  }
  function renderRxChips(){
    $('#rxChips').innerHTML=RX.map(function(r,i){
      return '<button class="model-chip '+(i===rxState.rx?'on':'')+'" data-rx="'+i+'" data-key="'+r.key+'">'+r.title+'</button>';
    }).join('');
  }
  function syncRx(){
    var rx=RX[rxState.rx];
    $('#rxTitle').textContent=rx.title;
    $('#rxType').textContent=rx.type;
    $('#rxEssence').textContent=rx.essence;
    $('#rxGraph').textContent=rx.graph;
    $('#rxInfo').innerHTML='<span>方程式</span><span>'+rx.equation+'</span>'
      +(rx.ionic?'<span>离子方程式</span><span>'+rx.ionic+'</span>':'')
      +'<span>英文 / English</span><span>'+rx.en+'</span><span>反应类型</span><span>'+rx.type+'（'+rx.typeEn+'）</span>';
    var rz=$('#rxRedox');
    if(rz){
      if(rx.redox){
        var r=rx.redox;
        rz.innerHTML='<div class="rx-redox">'
          +'<div><b>氧化剂 · Oxidant</b><span>'+r.oxidant+'</span></div>'
          +'<div><b>还原剂 · Reductant</b><span>'+r.reductant+'</span></div>'
          +'<div><b>氧化产物 · Oxidized</b><span>'+r.oxProduct+'</span></div>'
          +'<div><b>还原产物 · Reduced</b><span>'+r.redProduct+'</span></div>'
          +'<div><b>电子转移 · e⁻</b><span>'+r.transfer+'</span></div>'
          +'</div><p class="rx-rule">口诀：升失氧（化合价升高、失电子、被氧化 → 该物质是还原剂）；降得还（化合价降低、得电子、被还原 → 该物质是氧化剂）。</p>';
      }else{
        rz.innerHTML='<p class="note" style="margin:0">'+(rx.nonRedox||'非氧化还原反应：反应前后元素化合价没有变化，没有电子转移。')+'</p>';
      }
    }
    if($('#rxCharge')) $('#rxCharge').textContent=rx.chargeNote||'—';
    drawRxChart();
    $('#rxTerms').innerHTML=rx.terms.map(function(t){
      return '<div class="term-item"><b>'+t.zh+'</b><span class="en">'+t.en+'</span><p>'+t.note+'</p></div>';
    }).join('');
    $('#rxLegend').innerHTML='<span><i class="dot" style="background:#becddc"></i>旧键 / 反应物</span><span><i class="dot" style="background:#7ee787"></i>新键 / 生成物</span>'
      +((rx.oldBonds||[]).concat(rx.newBonds||[]).some(function(b){return b[2]==='i';})?'<span><i class="dot" style="background:#e0a84f"></i>橙色虚线：离子键</span>':'')
      +(rx.redox?'<span><i class="dot" style="background:#ffcf7a"></i>δ+/δ− 电荷偏移</span><span><i class="dot" style="background:#ffb86b"></i>橙弧线：电子转移 e⁻</span><span><i class="dot" style="background:#7fd3ff"></i>下方数字：化合价</span>':'')
      +(rx.nodes?rx.nodes.filter(function(n,i,arr){return arr.findIndex(function(x){return x.e===n.e})===i}).map(function(n){return '<span><i class="dot" style="background:'+rxAtomColor(n.e)+'"></i>'+n.e+'</span>';}).join(''):'');
  }
  function stopRxAnim(){
    if(rxState.raf){ cancelAnimationFrame(rxState.raf); rxState.raf=0; }
    rxState.playing=false; rxState.lastTs=0;
  }
  function syncRxControls(){
    var pct=Math.round(rxState.t*100), phase=rxPhase(rxState.t);
    if($('#rxProgress')) $('#rxProgress').value=String(pct);
    if($('#rxProgressOut')) $('#rxProgressOut').textContent=pct+'%';
    if($('#rxStep')) $('#rxStep').value=String(Math.round(rxState.t*3));
    if($('#rxState')) $('#rxState').textContent=rxState.t>=0.995?'已播放完成 · 100%':'反应进程 '+pct+'% · 第 '+(phase+1)+' 阶段';
    T.setFlow('reactionFlow',phase,rxState.t>=0.995?4:phase);
    var db=$('#rxDemo');
    if(db){
      db.textContent=rxState.playing?'⏸ 暂停演示':(rxState.t>=0.995?'↻ 重新演示':'▶ 播放反应过程');
      db.setAttribute('aria-pressed',rxState.playing?'true':'false');
    }
  }
  function setRxStep(step){
    stopRxAnim();
    rxState.t=clamp01(Math.max(0,Math.min(3,Number(step)||0))/3);
    rxState.step=Math.round(rxState.t*3);
    drawRx(); syncRxControls();
  }
  function setRxProgress(pct){
    stopRxAnim();
    rxState.t=clamp01((Number(pct)||0)/100);
    drawRx(); syncRxControls();
  }
  function selectRx(i){
    stopRxAnim();
    rxState.rx=i; rxState.t=0; rxState.step=0; rxState.chartHover=null;
    renderRxChips(); syncRx(); drawRx(); syncRxControls();
  }
  function rxTick(ts){
    if(!rxState.playing) return;
    if(!rxState.lastTs) rxState.lastTs=ts;
    var dt=Math.min(80,Math.max(0,ts-rxState.lastTs)); rxState.lastTs=ts;
    rxState.t=clamp01(rxState.t+dt*rxState.speed/rxState.duration);
    drawRx(); syncRxControls();
    if(rxState.t>=1){ stopRxAnim(); syncRxControls(); return; }
    rxState.raf=requestAnimationFrame(rxTick);
  }
  function rxDemo(){
    if(rxState.playing){ stopRxAnim(); syncRxControls(); return; }
    if(rxState.t>=0.995) rxState.t=0;
    rxState.playing=true; rxState.lastTs=0;
    drawRx(); syncRxControls();
    if(rxState.raf) cancelAnimationFrame(rxState.raf);
    rxState.raf=requestAnimationFrame(rxTick);
  }
  if($('#rxChips')){
    renderRxChips(); syncRx(); drawRx(); syncRxControls();
    $('#rxChips').addEventListener('click',function(e){ var b=e.target.closest('.model-chip'); if(b) selectRx(Number(b.dataset.rx)); });
    $('#rxDemo').addEventListener('click',rxDemo);
    $('#rxReset').addEventListener('click',function(){ stopRxAnim(); rxState.t=0; drawRx(); syncRxControls(); });
    $('#rxStep').addEventListener('input',function(e){ setRxStep(e.target.value); });
    if($('#rxProgress')) $('#rxProgress').addEventListener('input',function(e){ setRxProgress(e.target.value); });
    if($('#rxSpeed')) $('#rxSpeed').addEventListener('change',function(e){ rxState.speed=parseFloat(e.target.value)||1; });
    if($('#rxQuiz')) $('#rxQuiz').addEventListener('click',function(){
      rxState.quiz=!rxState.quiz;
      $('#rxQuiz').classList.toggle('primary',rxState.quiz);
      $('#rxQuiz').setAttribute('aria-pressed',rxState.quiz?'true':'false');
      $('#rxQuiz').textContent=rxState.quiz?'显示标注':'隐藏标注 · 自测';
      drawRx();
    });
  }
  window.ModelReaction={onShow:function(){ drawRx(); drawRxChart(); syncRxControls(); }, open:function(key){
    for(var i=0;i<RX.length;i++) if(RX[i].key===key){ selectRx(i); return true; }
    return false;
  }};
  if(chartCv){
    function chartHoverFromEvent(e){
      var rect=chartCv.getBoundingClientRect(); if(!rect.width) return;
      var pl=44,pr=16, gw=rect.width-pl-pr;
      var rel=(e.clientX-rect.left-pl)/gw;
      rxState.chartHover=Math.max(0,Math.min(1,rel)); drawRxChart();
    }
    chartCv.addEventListener('pointerdown',function(e){ chartHoverFromEvent(e); });
    chartCv.addEventListener('pointermove',function(e){ if(e.buttons || e.pointerType==='mouse') chartHoverFromEvent(e); });
    chartCv.addEventListener('pointerleave',function(){ rxState.chartHover=null; drawRxChart(); });
  }
  window.addEventListener('resize',function(){ if($('#modelReaction') && $('#modelReaction').style.display!=='none') drawRxChart(); });
  window.ModelBuilder={addAtom:addAtom, clear:clearTray, setMode:setMode};
})();