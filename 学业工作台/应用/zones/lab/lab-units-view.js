/* lab-units-view.js · 最小单位与组装工坊视图（LabUnitsView）
   一个共享视图服务模型/生物/化学/物理页：单位库 → 配方 → 组装台 → 对比表 → 外部 3D/学科入口。 */
(function(root){
  'use strict';
  var API = root.LabUnits;
  if(!API){ return; }
  var VERSION = '1.15.0';
  var LS_PREFIX = 'wb-lab-units-v1:';
  var state = {subject:'bio', recipe:'', counts:{}, compares:{}, quiz:{}, checked:false, bridgeMsg:''};
  var SUBJECT_CODE = {bio:'SW', chem:'HX', phy:'WL', math:'SX'};
  function stationFor(subjectId, recipe){
    if(subjectId==='bio') return 'micro';
    if(subjectId==='chem') return 'bench';
    if(subjectId==='phy'){
      if(recipe && recipe.linkTab==='incline') return 'mech';
      if(recipe && recipe.linkTab==='spring') return 'mech';
      if(recipe && recipe.linkTab==='friction') return 'mech';
      if(recipe && recipe.linkTab==='newton3') return 'mech';
      if(recipe && recipe.linkTab==='newton-tube') return 'mech';
      if(recipe && recipe.kind==='mech') return 'mech';
      if(recipe && (recipe.linkTab==='circuit'||recipe.linkTab==='em'||recipe.linkTab==='lenz'||recipe.linkTab==='ac'||recipe.linkTab==='resonance'||recipe.linkTab==='transformer'||recipe.linkTab==='osc'||recipe.linkTab==='comm'||recipe.linkTab==='ampere'||recipe.linkTab==='mass'||recipe.linkTab==='selector'||recipe.linkTab==='sensor'||recipe.linkTab==='cyclo'||recipe.linkTab==='spectrum')) return 'elec';
      var sid=recipe && recipe.slots ? recipe.slots.some(function(s){ return /^phy-(incline|cart|ticker|tape|weight|spring)$/.test(s.unit); }) : false;
      return sid?'mech':'elec';
    }
    return '';
  }
  function bridgeSnapshot(){
    if(!root.LabDataBridge || !root.LabDataBridge.snapshot) return null;
    try { return root.LabDataBridge.snapshot(); } catch(e){ return null; }
  }
  function bridgeLine(){
    var sn=bridgeSnapshot(); if(!sn) return '全真互通桥未加载（本页仍可使用最小单位与组装台）。';
    return '切片实验 '+sn.done+'/'+sn.total+' 已做、闭环 '+sn.passed+' 项、累计观测 '+sn.observations+' 次；全真实验室 3D 记录 '+sn.records3D+' 条。装配完成可一键记入全真记录，与 3D 工位、切片结果同库互鉴。';
  }
  var bound = {};        // hostId -> lock subject or ''
  var hosts = {};        // hostId -> element
  var lastLock = {};     // hostId -> subject currently rendered

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function storageGet(k){ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } }
  function storageSet(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  function loadSubject(subjectId){
    var sub=API.subject(subjectId); if(!sub) return;
    var saved=storageGet(LS_PREFIX+subjectId)||{};
    var recipeIds=sub.recipes.map(function(r){ return r.id; }).concat([subjectId+'-free']);
    var rid=(saved.recipe && recipeIds.indexOf(saved.recipe)>=0)?saved.recipe:sub.recipes[0].id;
    var counts={};
    if(rid===saved.recipe && saved.counts){
      Object.keys(saved.counts).forEach(function(k){ if(API.unitById(k) && Number(saved.counts[k])>0) counts[k]=Number(saved.counts[k]); });
    }
    var cmpIds=sub.compares.map(function(c){ return c.id; });
    var cid=(saved.compare && cmpIds.indexOf(saved.compare)>=0)?saved.compare:(cmpIds[0]||'');
    state.subject=subjectId; state.recipe=rid; state.counts=counts; state.checked=false;
    state.compares[subjectId]=cid;
  }
  function saveSubject(){
    var sub=API.subject(state.subject); if(!sub) return;
    if(!state.compares[state.subject]) state.compares[state.subject]=sub.compares[0]?sub.compares[0].id:'';
    storageSet(LS_PREFIX+state.subject,{recipe:state.recipe,counts:state.counts,compare:state.compares[state.subject]});
  }
  function currentRecipe(){ return API.recipeById(state.recipe)||API.freeRecipe(state.subject); }
  function currentCompare(){ return API.compareById(state.compares[state.subject])||null; }
  function countsFor(){
    var r=currentRecipe(), c={};
    if(!r) return c;
    Object.keys(state.counts).forEach(function(k){
      var u=API.unitById(k);
      if(!u) return;
      // 配方模式下忽略属于其它学科的键（防止自由组合残留污染）
      if(!r.free && r.subject!==u.id.split('-')[0]) return;
      if(r.free && r.subject!==u.id.split('-')[0]) return;
      c[k]=state.counts[k];
    });
    return c;
  }
  function unitTokenHtml(u){
    return '<span class="lu-token" style="border-color:'+esc(u.color)+'55">'+
      '<span class="dot" style="background:'+esc(u.color)+'"></span>'+esc(u.name)+'</span>';
  }
  function workspaceTokens(recipe, counts){
    var html=[];
    if(recipe.free){
      var any=false;
      Object.keys(counts).forEach(function(k){
        var u=API.unitById(k); if(!u) return; any=true;
        html.push('<button type="button" class="lu-token" data-lu-remove="'+esc(k)+'" title="点击移除一个 '+esc(u.name)+'" style="border-color:'+esc(u.color)+'55;cursor:pointer">'+
          '<span class="dot" style="background:'+esc(u.color)+'"></span>'+esc(u.name)+'<b>×'+counts[k]+'</b></button>');
      });
      return any?html.join('<span class="lu-token bond">+</span>'):'<span class="lu-empty">点左侧最小单位自由拼搭；点击已放入的模块可移除一个。</span>';
    }
    var tokens=API.assemble(recipe.id), have={};
    for(var i=0;i<tokens.length;i++){
      var t=tokens[i], u=API.unitById(t.unit); if(!u) continue;
      have[t.unit]=(have[t.unit]||0)+1;
      var placed=(counts[t.unit]||0)>=have[t.unit];
      html.push('<span class="lu-token" style="border-color:'+esc(u.color)+'55;opacity:'+(placed?'1':'.34')+'">'+
        '<span class="dot" style="background:'+esc(u.color)+'"></span>'+esc(u.name)+'</span>');
      if(i<tokens.length-1) html.push('<span class="lu-token bond">'+(recipe.bondLabel?('—「'+esc(recipe.bondLabel)+'」—'):'—')+'</span>');
    }
    // 多余/自由添加的额外单位也显示
    Object.keys(counts).forEach(function(k){
      var used=have[k]||0, extra=counts[k]-used;
      if(extra>0){
        var u=API.unitById(k); if(!u) return;
        html.push('<span class="lu-token" style="border-color:#d68910;opacity:.85" title="配方之外的额外模块">'+
          '<span class="dot" style="background:'+esc(u.color)+'"></span>'+esc(u.name)+' ×'+extra+'（额外）</span>');
      }
    });
    return html.length?html.join(''):'<span class="lu-empty">组装台是空的：点左侧最小单位开始添加，或点「一键组装」。</span>';
  }
  function verdictInfo(recipe, counts){
    if(recipe.free){
      var n=Object.keys(counts).reduce(function(a,k){ return a+counts[k]; },0);
      if(!n) return {cls:'idle',text:'自由组合：点最小单位开始拼搭，组成由你决定。'};
      return {cls:'ok',text:'自由组合完成：'+API.composeSummary(recipe.id,counts)+'。'};
    }
    var m=API.match(recipe.id,counts);
    if(m.ok) return {cls:'ok',text:'✓ 组装成功：'+API.composeSummary(recipe.id,counts)};
    var miss=m.missing.map(function(x){ var u=API.unitById(x.unit); return (u?u.name:x.unit)+' 还差 '+x.short; });
    if(!Object.keys(counts).length) return {cls:'idle',text:'还没开始：点左侧最小单位，或直接点「一键组装」看标准配方。'};
    var extra=m.extra.map(function(k){ var u=API.unitById(k); return u?u.name:k; });
    return {cls:'bad',text:'还没组装成功：'+(miss.length?miss.join('；'):'缺少必要模块')+(extra.length?'；多出：'+extra.join('、'):'')+'。'};
  }
  function renderHost(host, lock){
    var el=(typeof host==='string')?document.getElementById(host):host; if(!el) return null;
    if(!el.id) el.id='lu-host-'+Math.random().toString(36).slice(2,8);
    hosts[el.id]=el; bound[el.id]=lock||'';
    if(lock) loadSubjectIfChanged(el.id, lock);
    var subjectId=lock||state.subject;
    if(!lock && lastLock[el.id]!==subjectId){
      loadSubject(subjectId); lastLock[el.id]=subjectId;
    } else if(lock){ lastLock[el.id]=lock; }
    var sub=API.subject(subjectId);
    if(!sub){ el.innerHTML='<p class="lu-empty">未知学科：'+esc(subjectId)+'</p>'; return el; }
    // 保证 recipe 属于该学科
    var r=currentRecipe();
    if(!r || r.subject!==subjectId){
      loadSubject(subjectId); r=currentRecipe();
    }
    var counts=countsFor();
    var cmp=currentCompare();
    var totalUnits=0,totalRecipes=0,totalCompares=0;
    API.SUBJECT_ORDER.forEach(function(id){ totalUnits+=API.unitsOf(id).length; totalRecipes+=API.recipesOf(id).length; totalCompares+=API.comparesOf(id).length; });
    var html='';
    html+='<div class="lu-head"><div><h3>最小单位与组装工坊 · '+esc(sub.name)+'</h3><p>'+esc(sub.summary)+'</p></div>'+
      '<span class="lu-badge">v'+esc(VERSION)+' · 4 科 '+totalUnits+' 个单位 / '+totalRecipes+' 个配方 / '+totalCompares+' 组对比</span></div>';
    if(!lock){
      html+='<div class="lu-subjects" role="tablist" aria-label="选择学科">';
      API.SUBJECT_ORDER.forEach(function(id){
        var s=API.subject(id);
        html+='<button type="button" data-lu-subject="'+id+'" class="'+(id===subjectId?'on':'')+'" role="tab" aria-selected="'+(id===subjectId)+'">'+esc(s.name)+' · '+API.unitsOf(id).length+' 单位</button>';
      });
      html+='</div>';
    }
    html+='<div class="lu-grid">';
    // 左列：单位库 + 配方
    html+='<div class="lu-col">';
    html+='<div class="lu-card"><div class="lu-card-title"><span>① 最小单位库</span><small>点一下加 1；点右上已选可清空</small></div><div class="lu-units">';
    sub.units.forEach(function(u){
      var have=counts[u.id]||0;
      var required=!r.free && r.slots.some(function(s){ return s.unit===u.id; });
      var cls='lu-unit'+(have?' has':(required&&state.checked?' nope':''));
      html+='<button type="button" class="'+cls+'" data-lu-unit="'+esc(u.id)+'" title="'+esc(u.role+'：'+u.note)+'">'+
        '<span class="lu-shape '+esc(u.shape)+'" style="background:'+esc(u.color)+';'+(u.shape==='ring'?'color:'+esc(u.color)+';':'')+'">'+esc((u.symbol||'').slice(0,2))+'</span>'+
        '<span><b>'+esc(u.name)+(have?' ×'+have:'')+'</b><em>'+esc(u.symbol)+' · '+esc(u.role)+'</em></span></button>';
    });
    html+='</div></div>';
    html+='<div class="lu-card"><div class="lu-card-title"><span>② 组装配方</span><small>换产物只换配方</small></div><div class="lu-recipe-tabs">';
    API.allRecipes(subjectId).forEach(function(rc){
      html+='<button type="button" data-lu-recipe="'+esc(rc.id)+'" class="'+(rc.id===r.id?'on':'')+'">'+esc(rc.name)+'</button>';
    });
    html+='</div>';
    html+='<div class="lu-rule">'+esc(r.rule)+'</div>';
    if(r.formula) html+='<span class="lu-formula">'+esc(r.formula)+'</span>';
    if(r.steps && r.steps.length){
      html+='<ol class="lu-steps">'+r.steps.map(function(s){ return '<li>'+esc(s)+'</li>'; }).join('')+'</ol>';
    }
    html+='<div class="lu-actions"><button type="button" class="lu-btn primary" data-lu-action="auto" '+(r.free?'disabled':'')+'>一键组装</button>'+
      '<button type="button" class="lu-btn" data-lu-action="clear">清空</button>'+
      '<button type="button" class="lu-btn" data-lu-action="check">检查组装</button></div>';
    if(r.note) html+='<p class="lu-note">'+esc(r.note)+'</p>';
    html+='<div class="lu-ext-links">';
    if(subjectId==='chem') html+='<a href="模型演示.html#kit'+(r.kitKey?'-'+r.kitKey:'')+'">打开粒子积木 3D 球棍 →</a>';
    if(subjectId==='math') html+='<a href="数学演示.html#family">打开函数家族与层级 →</a>';
    if(subjectId==='bio') html+='<a href="模型演示.html#compare">打开模型对比 →</a><a href="生物演示.html#bio-exam">去教材实验 →</a>';
    if(subjectId==='phy' && r.linkTab) html+='<a href="物理演示.html#'+esc(r.linkTab)+'">去物理演示对应演示 →</a>';
    html+='<a href="全真实验室.html">去全真实验室 →</a></div>';
    html+='</div></div>';
    // 右列：组装台 + 对比
    html+='<div class="lu-col">';
    html+='<div class="lu-card"><div class="lu-card-title"><span>③ 组装台</span><small>'+esc(r.product||'')+'</small></div>';
    html+='<div class="lu-workspace" data-lu-workspace>'+workspaceTokens(r,counts)+'</div>';
    var v=verdictInfo(r,counts);
    html+='<div class="lu-verdict '+v.cls+'" data-lu-verdict>'+esc(v.text)+'</div></div>';
    // 对比
    var quizOn=!!state.quiz[subjectId];
    html+='<div class="lu-card"><div class="lu-card-title"><span>④ '+(subjectId==='bio'?'生物对比 · 高度互鉴':'对比与互鉴')+'</span><span class="lu-cmp-tools"><small>同步看差异与共同点</small><button type="button" class="lu-quiz-btn'+(quizOn?' on':'')+'" data-lu-action="quiz" aria-pressed="'+(quizOn?'true':'false')+'">'+(quizOn?'显示答案':'遮住答案自测')+'</button></span></div>';
    html+='<div class="lu-compare-chips">';
    sub.compares.forEach(function(c){
      html+='<button type="button" data-lu-compare="'+esc(c.id)+'" class="'+(cmp&&cmp.id===c.id?'on':'')+'">'+esc(c.title)+'</button>';
    });
    html+='</div>';
    if(cmp){
      if(subjectId==='bio'){
        html+='<div class="lu-bio-cards">';
        cmp.rows.forEach(function(row){
          html+='<div class="lu-bio-card"><h4>'+esc(row.dim)+'</h4><b>'+esc(cmp.cols[0])+'</b><p>'+esc(row.a)+'</p><div class="lu-b-side"><b>'+esc(cmp.cols[1])+'</b><p>'+esc(row.b)+'</p></div></div>';
        });
        html+='</div>';
      } else {
        html+='<table class="lu-cmp-table"><thead><tr><th>比较维度</th><th>'+esc(cmp.cols[0])+'</th><th>'+esc(cmp.cols[1])+'</th></tr></thead><tbody>';
        cmp.rows.forEach(function(row){
          html+='<tr><td>'+esc(row.dim)+'</td><td>'+esc(row.a)+'</td><td>'+esc(row.b)+'</td></tr>';
        });
        html+='</tbody></table>';
      }
      html+='<p class="lu-cmp-verdict"><b>一句话辨析：</b>'+esc(cmp.verdict)+'</p>';
      if(cmp.units && cmp.units.length){
        html+='<div class="lu-cmp-units">相关最小单位：'+cmp.units.map(function(id){ var u=API.unitById(id); return u?'<span>'+esc(u.name)+'</span>':''; }).join('')+'</div>';
      }
      if(cmp.links && cmp.links.length){
        html+='<div class="lu-cmp-links" data-lu-cmp-links><span>去演示验证：</span>'+cmp.links.map(function(l){ return '<a href="'+esc(l.href)+'">'+esc(l.label)+' →</a>'; }).join('')+'</div>';
      }
    } else {
      html+='<p class="lu-empty">该学科暂无对比主题。</p>';
    }
    html+='</div>';
    // 全真实验室数据互通
    var bridgeOk=v.cls==='ok';
    html+='<div class="lu-card lu-bridge"><div class="lu-card-title"><span>⑤ 与全真实验室数据互通</span><small>切片 ↔ 3D 记录 ↔ 最小单位</small></div>';
    html+='<p class="lu-note" style="margin:0 0 7px">'+esc(bridgeLine())+'</p>';
    html+='<div class="lu-actions" style="margin-top:0"><button type="button" class="lu-btn" data-lu-action="record3d" '+(bridgeOk?'':'disabled')+'>记入全真实验室记录</button>'+
      '<a class="lu-btn" href="全真实验室.html" style="text-decoration:none">去全真实验室 →</a></div>';
    if(state.bridgeMsg) html+='<div class="lu-verdict ok" data-lu-bridge-msg>'+esc(state.bridgeMsg)+'</div>';
    html+='</div>';
    html+='</div></div>';
    el.innerHTML=html;
    el.classList.toggle('lu-quiz-on', !!state.quiz[subjectId]);
    el._luSubject=subjectId;
    bindHost(el, subjectId, lock);
    return el;
  }
  function loadSubjectIfChanged(hostId, subjectId){
    if(lastLock[hostId]!==subjectId){
      loadSubject(subjectId); lastLock[hostId]=subjectId;
    }
  }
  function bindHost(el, subjectId, lock){
    // 使用事件委托，重新渲染后无需重绑；标记只绑一次
    if(el._luBound){ return; }
    el._luBound=true;
    el.addEventListener('click',function(ev){
      var t=ev.target.closest ? ev.target.closest('button,[data-lu-remove]') : null;
      if(!t || !el.contains(t)) return;
      var hostSubject=el._luSubject||subjectId;
      if(t.dataset.luSubject){
        if(lock) return;
        loadSubject(t.dataset.luSubject); state.bridgeMsg='';
        Object.keys(hosts).forEach(function(id){ if(hosts[id] && !bound[id]) renderHost(hosts[id],''); });
        return;
      }
      if(t.dataset.luUnit){ clickUnit(t.dataset.luUnit, 1, t.dataset.luUnit.split('-')[0], hostSubject, lock); return; }
      if(t.dataset.luRemove){ clickUnit(t.dataset.luRemove, -1, t.dataset.luRemove.split('-')[0], hostSubject, lock); return; }
      if(t.dataset.luRecipe){ selectRecipe(t.dataset.luRecipe, hostSubject, lock); return; }
      if(t.dataset.luCompare){ state.compares[hostSubject]=t.dataset.luCompare; saveSubject(); rerenderAll(); return; }
      if(t.dataset.luAction && t.dataset.luAction==='quiz'){ state.quiz[hostSubject]=!state.quiz[hostSubject]; rerenderAll(); return; }
      if(t.dataset.luAction){
        var act=t.dataset.luAction;
        if(act==='auto') autoAssemble(hostSubject, lock);
        else if(act==='clear'){ state.counts={}; state.checked=false; state.bridgeMsg=''; saveSubject(); rerenderAll(); }
        else if(act==='check'){ state.checked=true; saveSubject(); rerenderAll(); }
        else if(act==='record3d'){ recordCurrent(hostSubject, lock); }
      }
    });
  }
  function clickUnit(unitId, delta, unitSubject, hostSubject, lock){
    var targetSubject=lock||hostSubject;
    if(unitSubject && unitSubject!==targetSubject) return;
    if(state.subject!==targetSubject) loadSubject(targetSubject);
    var r=currentRecipe();
    var cur=state.counts[unitId]||0, next=cur+delta;
    if(next<0) next=0;
    if(next===0) delete state.counts[unitId]; else state.counts[unitId]=next;
    state.checked=true;
    saveSubject();
    rerenderAll();
  }
  function resetCurrent(){
    state.counts={}; state.checked=false; state.bridgeMsg=''; saveSubject(); rerenderAll();
  }
  function selectRecipe(recipeId, hostSubject, lock){
    var targetSubject=lock||hostSubject;
    if(state.subject!==targetSubject) loadSubject(targetSubject);
    var r=API.recipeById(recipeId); if(!r || r.subject!==targetSubject) return;
    state.recipe=recipeId; state.counts={}; state.checked=false; state.bridgeMsg='';
    saveSubject(); rerenderAll();
  }
  function recordCurrent(hostSubject, lock){
    var targetSubject=lock||hostSubject;
    if(state.subject!==targetSubject) loadSubject(targetSubject);
    var r=currentRecipe(), c=countsFor();
    var info=verdictInfo(r,c);
    if(info.cls!=='ok'){ state.bridgeMsg='当前组合还没有组装成功，先完成组装再记入全真实验室。'; rerenderAll(); return; }
    if(!root.LabDataBridge || !root.LabDataBridge.record3D){ state.bridgeMsg='全真互通桥未加载，暂时不能写入 3D 记录。'; rerenderAll(); return; }
    root.LabDataBridge.record3D({
      source:'lab-units', subject:SUBJECT_CODE[targetSubject]||targetSubject,
      stationId:stationFor(targetSubject,r),
      experiment:(r.free?'自由组合':r.name)+' · '+(r.free?'自定义':r.product),
      summary:'最小单位组装：'+API.composeSummary(r.id,c)
    });
    var n=root.LabDataBridge.records3D ? root.LabDataBridge.records3D().length : 0;
    state.bridgeMsg='已写入全真实验室记录（累计 3D 记录 '+n+' 条）：'+(r.free?'自由组合':r.product);
    rerenderAll();
  }
  function autoAssemble(hostSubject, lock){
    var targetSubject=lock||hostSubject;
    if(state.subject!==targetSubject) loadSubject(targetSubject);
    var r=currentRecipe(); if(!r || r.free) return;
    var c={};
    r.slots.forEach(function(s){ c[s.unit]=(c[s.unit]||0)+s.count; });
    state.counts=c; state.checked=true;
    saveSubject(); rerenderAll();
  }
  function rerenderAll(){
    Object.keys(hosts).forEach(function(id){ renderHost(hosts[id], bound[id]); });
  }
  function mount(host, opts){
    opts=opts||{};
    var el=(typeof host==='string')?document.getElementById(host):host;
    if(!el) return null;
    var lock=opts.subject||'';
    if(lock) loadSubjectIfChanged(el.id||'', lock);
    return renderHost(el, lock);
  }
  function mountLocked(host, subjectId){ return mount(host,{subject:subjectId}); }
  function mountAll(){
    var nodes=document.querySelectorAll('[data-lab-units]');
    for(var i=0;i<nodes.length;i++){
      var el=nodes[i];
      mount(el,{subject:el.getAttribute('data-lab-units')||''});
    }
    return nodes.length;
  }
  function setupHosts(){
    var urb=document.getElementById('unitsReset');
    if(urb && !urb.__ub){ urb.__ub=true; urb.addEventListener('click',function(){ resetCurrent(); }); }
    // 生物页：由 BioTabs 调 BioUnits.onShow；#units / #bio-units 深链
    if(window.BioTabs && document.getElementById('bio-units-host')){
      window.BioUnits={
        onShow:function(){ mountLocked('bio-units-host','bio'); },
        draw:function(){ mountLocked('bio-units-host','bio'); }
      };
      setTimeout(function(){
        var h=(location.hash||'').replace(/^#/,'').split('@')[0];
        if(h==='units'||h==='bio-units'){ window.BioTabs.set('units'); }
      },0);
      window.addEventListener('hashchange',function(){
        var h=(location.hash||'').replace(/^#/,'').split('@')[0];
        if(h==='units'||h==='bio-units'){ window.BioTabs.set('units'); }
      });
    }
    // 模型页：注册进 ModelLab 的模式表；#units / #units-chem 深链
    if(window.ModelLab && document.getElementById('modelTabUnits') && document.getElementById('modelUnits')){
      window.ModelLab.registerMode({id:'units',tab:'modelTabUnits',panel:'modelUnits',onShow:function(){
        var host=document.getElementById('model-units-host');
        if(host && !host.children.length) mount(host,{}); else rerenderAll();
      }});
      function modelHash(){
        var h=(location.hash||'').replace(/^#/,'');
        if(h==='units' || h.indexOf('units-')===0){
          var sub=h.indexOf('units-')===0?h.slice(6):'';
          if(sub && API.subject(sub)){
            if(state.subject!==sub || lastLock['model-units-host']!==sub){ loadSubject(sub); lastLock['model-units-host']=sub; rerenderAll(); }
          }
          window.ModelLab.setMode('units');
          window.scrollTo?window.scrollTo(0,0):0;
        }
      }
      window.addEventListener('hashchange',modelHash);
      setTimeout(modelHash,0);
    }
  }
  if(typeof document!=='undefined'){
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(function(){ mountAll(); setupHosts(); },0); });
    else setTimeout(function(){ mountAll(); setupHosts(); },0);
  }
  var Public={version:VERSION, state:state, mount:mount, mountLocked:mountLocked, mountAll:mountAll,
    render:rerenderAll, loadSubject:loadSubject, selectRecipe:selectRecipe, clickUnit:clickUnit, autoAssemble:autoAssemble,
    currentRecipe:currentRecipe, currentCompare:currentCompare, reset:resetCurrent};
  root.LabUnitsView=Public;
  if(typeof module!=='undefined' && module.exports) module.exports=Public;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:this));
