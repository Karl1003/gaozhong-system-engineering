(function(){
  'use strict';
  if(!document.getElementById('view-catalog')) return;
  var V2=window.LabV2, Store=V2&&V2.store;
  var DATA=window.LAB_CATALOG||{labs:[]}, labs=DATA.labs||[];
  var SUBJ={WL:'物理',HX:'化学',SW:'生物'};
  var MAX_COMBOS=30, MAX_ITEMS=40, MAX_NAME=40, MAX_NOTE=200;
  var DESIGN={question:120,independent:80,dependent:80,control:100,evidence:240};
  var byId={}; labs.forEach(function(l){ byId[l.id]=l; });
  var state={q:'',subject:'全部',currentId:'',open:false,prevOverflow:''};
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function $(id){ return document.getElementById(id); }
  function nowIso(){ return new Date().toISOString(); }
  function subj(l){ return SUBJ[l.s]||l.s||''; }
  function newId(){ return 'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
  function cleanDesign(d){ d=d&&typeof d==='object'?d:{}; var o={}; for(var k in DESIGN) o[k]=String(d[k]||'').slice(0,DESIGN[k]); return o; }
  function read(){
    if(!Store) return [];
    var a=Store.getList('compositions');
    return (Array.isArray(a)?a:[]).slice(0,MAX_COMBOS).filter(function(c){ return c&&typeof c==='object'&&typeof c.id==='string'&&typeof c.name==='string'; }).map(function(c){
      return {
        id:c.id, name:c.name.slice(0,MAX_NAME), note:String(c.note||'').slice(0,MAX_NOTE), updatedAt:String(c.updatedAt||''), design:cleanDesign(c.design),
        items:(Array.isArray(c.items)?c.items:[]).slice(0,MAX_ITEMS).filter(function(it){ return it&&it.id&&byId[it.id]; }).map(function(it){ return {id:it.id,note:String(it.note||'').slice(0,120),done:!!it.done}; })
      };
    });
  }
  function write(){ if(Store) Store.setList('compositions',list.slice(0,MAX_COMBOS)); }
  var list=read();
  function current(){ for(var i=0;i<list.length;i++) if(list[i].id===state.currentId) return list[i]; return null; }
  function touch(c){ c.updatedAt=nowIso(); }
  function note(text){ var el=$('composeMsg'); if(el) el.textContent=text||''; }
  function labHref(l){ if(!l.visual) return ''; if(window.LabTools&&window.LabTools.visualHref) return window.LabTools.visualHref(l.visual); return ''; }
  function safeFile(name){ return String(name||'未命名组合').replace(/[\\/:*?"<>|\s]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'未命名组合'; }
  function ensureDraft(){
    var c=current(); if(c) return c;
    c={id:newId(),name:'未命名组合',note:'',updatedAt:nowIso(),design:cleanDesign({}),items:[]};
    list.unshift(c); state.currentId=c.id; return c;
  }
  function setDesign(field,val){
    if(!DESIGN.hasOwnProperty(field)) return false;
    var c=ensureDraft(); c.design[field]=String(val||'').slice(0,DESIGN[field]); touch(c); write(); return true;
  }
  function add(id){
    var l=byId[id]; if(!l) return {ok:false,reason:'unknown'};
    var c=current();
    if(!c){ c=ensureDraft(); }
    if(c.items.some(function(x){ return x.id===id; })){ note('「'+l.title+'」已在当前组合中'); render(); return {ok:false,reason:'duplicate',count:c.items.length}; }
    if(c.items.length>=MAX_ITEMS){ note('单个组合最多 '+MAX_ITEMS+' 个实验，请新建组合承载更多内容'); return {ok:false,reason:'full',count:c.items.length}; }
    c.items.push({id:id,note:'',done:false}); touch(c); write(); render(); note('已加入「'+l.title+'」，当前组合 '+c.items.length+' 个实验'); return {ok:true,count:c.items.length};
  }
  function remove(id){
    var c=current(); if(!c) return false;
    var before=c.items.length; c.items=c.items.filter(function(x){ return x.id!==id; });
    if(c.items.length===before) return false;
    touch(c); write(); render(); note('已从当前组合移除 1 个实验'); return true;
  }
  function move(id,delta){
    var c=current(); if(!c) return false;
    var i=-1; for(var k=0;k<c.items.length;k++) if(c.items[k].id===id){ i=k; break; }
    var j=i+delta; if(i<0||j<0||j>=c.items.length) return false;
    var t=c.items[i]; c.items[i]=c.items[j]; c.items[j]=t;
    touch(c); write(); render(); return true;
  }
  function toggle(id){
    var c=current(); if(!c) return false;
    for(var i=0;i<c.items.length;i++) if(c.items[i].id===id){ c.items[i].done=!c.items[i].done; touch(c); write(); render(); return c.items[i].done; }
    return false;
  }
  function setItemNote(id,val){
    var c=current(); if(!c) return false;
    for(var i=0;i<c.items.length;i++) if(c.items[i].id===id){ c.items[i].note=String(val||'').slice(0,120); touch(c); write(); return true; }
    return false;
  }
  function setMeta(){
    var c=current(); if(!c) return;
    var nameEl=$('composeName'), noteEl=$('composeNote');
    if(nameEl) c.name=(nameEl.value||'').trim().slice(0,MAX_NAME)||'未命名组合';
    if(noteEl) c.note=(noteEl.value||'').trim().slice(0,MAX_NOTE);
  }
  function save(){
    var c=current(); if(!c){ note('当前还没有组合，先在下方添加实验'); return false; }
    setMeta(); touch(c); write(); render(); note('已保存组合「'+c.name+'」：'+c.items.length+' 个实验'); return true;
  }
  function newDraft(){
    if(list.length>=MAX_COMBOS){ note('最多保存 '+MAX_COMBOS+' 个组合，请先删除不用组合'); return false; }
    var c={id:newId(),name:'未命名组合',note:'',updatedAt:nowIso(),design:cleanDesign({}),items:[]};
    list.unshift(c); state.currentId=c.id; write(); render(); note('已新建组合，可先写实验设计五步，再添加实验并命名'); return true;
  }
  function deleteCombo(id){
    var idx=-1; for(var i=0;i<list.length;i++) if(list[i].id===id){ idx=i; break; }
    if(idx<0) return false;
    var removed=list.splice(idx,1)[0];
    if(state.currentId===id) state.currentId=list.length?list[0].id:'';
    write(); render(); note('已删除组合「'+(removed&&removed.name||'')+'」'); return true;
  }
  function loadCombo(id){
    for(var i=0;i<list.length;i++) if(list[i].id===id){ state.currentId=id; render(); note('已载入组合「'+list[i].name+'」'); return true; }
    return false;
  }
  function clearDraft(){
    var c=current(); if(!c) return false;
    c.items=[]; touch(c); write(); render(); note('已清空当前组合的实验清单'); return true;
  }
  function markdown(){
    var c=current(); if(!c) return '';
    var lines=['# 实验设计学习单：'+(c.name||'未命名组合'),'','> 生成时间：'+new Date().toLocaleString('zh-CN')+' · 共 '+c.items.length+' 个实验 · 来源：高中虚拟演示 · 实验目录'];
    if(c.note) lines.push('','> 组合说明：'+c.note);
    var d=cleanDesign(c.design);
    lines.push('','## 实验设计五步','');
    lines.push('- 情境 / 探究问题：'+(d.question||'（待填写：研究什么问题？）'));
    lines.push('- 自变量（只改什么）：'+(d.independent||'（待填写）'));
    lines.push('- 因变量 / 观察指标（看什么）：'+(d.dependent||'（待填写）'));
    lines.push('- 控制变量 / 对照与重复（保持不变什么）：'+(d.control||'（待填写）'));
    lines.push('- 证据与结论（看到什么、能得出什么）：'+(d.evidence||'（待填写）'));
    lines.push('','### 任务链自查','');
    lines.push('- [ ] 情境：能用一句话说清探究问题','- [ ] 操作：按步骤完成，只改变自变量','- [ ] 观察：记录可测量或可观察的证据','- [ ] 结论：结论与证据对应，不超出证据范围','- [ ] 迁移：能解释同类问题或预测新条件');
    lines.push('');
    c.items.forEach(function(it,i){
      var l=byId[it.id]; if(!l) return;
      lines.push('## '+(i+1)+'. '+l.title,'');
      lines.push('- 实验卡：'+l.id+' · '+subj(l)+' · '+l.book+' · '+l.type);
      lines.push('- 分步演示：分步演示.html#'+l.id);
      var h=labHref(l); if(h) lines.push('- 交互实验：'+h);
      lines.push('- 状态：'+(it.done?'[x] 已完成':'[ ] 待完成'));
      if(it.note) lines.push('- 本项目标 / 观察重点：'+it.note);
      if(l.traps&&l.traps.length) lines.push('- 易错自查：'+l.traps[0]);
      lines.push('');
    });
    lines.push('---','','使用方式：先在“实验设计五步”写清问题、自变量、因变量、控制变量与证据；再按序号完成每个实验，先在实验卡读目的与步骤，再打开分步演示或交互实验核对现象，最后用「易错自查」复述一遍并勾选状态。');
    return lines.join('\n');
  }
  function exportMarkdown(){
    var c=current(); if(!c||!c.items.length){ note('当前组合为空，先加入实验再导出'); return false; }
    if(c.name==='未命名组合') setMeta();
    var text=markdown();
    var blob=new Blob([text],{type:'text/markdown;charset=utf-8'});
    var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='实验设计学习单-'+safeFile(c.name)+'.md';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(a.href); },1000);
    note('已导出 Markdown 实验设计学习单：'+a.download); return a.download;
  }
  function renderBadge(){
    var c=current(), n=c?c.items.length:0;
    var b=$('composeBadge'); if(b) b.textContent=String(n);
    var btn=$('composeOpen'); if(btn){ btn.title='已保存组合 '+list.length+' 个 · 当前 '+n+' 个实验'; btn.setAttribute('aria-label','打开我的实验组合，当前 '+n+' 个实验'); }
  }
  function renderSaved(){
    var host=$('composeSaved'); if(!host) return;
    var meta=$('composeSavedMeta'); if(meta) meta.textContent=list.length?('共 '+list.length+' 个'):'';
    if(!list.length){ host.innerHTML='<div class="compose-empty">还没有保存的组合。新建组合后从下方或实验卡详情加入实验。</div>'; return; }
    host.innerHTML=list.map(function(c){
      return '<div class="compose-saved-item'+(c.id===state.currentId?' on':'')+'" data-combo="'+esc(c.id)+'"><span class="cs-name">'+esc(c.name)+'</span><span class="cs-meta">'+c.items.length+' 项</span><button type="button" class="compose-btn" data-load="'+esc(c.id)+'">载入</button><button type="button" class="compose-btn danger" data-del="'+esc(c.id)+'">删除</button></div>';
    }).join('');
  }
  var DESIGN_FIELDS=[['question','composeDesignQuestion','情境 / 探究问题','例如：探究温度对酶活性的影响'],['independent','composeDesignIndependent','自变量（只改什么）','例如：温度 0–100 ℃'],['dependent','composeDesignDependent','因变量 / 观察指标','例如：相对酶活性、气泡速率'],['control','composeDesignControl','控制变量 / 对照与重复','例如：pH、底物浓度相同，重复 3 次'],['evidence','composeDesignEvidence','证据与结论','先写现象/数据，再写能得出的结论']];
  function syncDesignFields(c){
    var d=cleanDesign(c&&c.design);
    DESIGN_FIELDS.forEach(function(f){
      var el=$(f[1]); if(!el) return;
      el.disabled=!c; el.value=c?d[f[0]]:'';
    });
  }
  function renderDraft(){
    var c=current();
    var nameEl=$('composeName'), noteEl=$('composeNote'), listEl=$('composeItems'), saveBtn=$('composeSave'), exportBtn=$('composeExport'), clearBtn=$('composeClear');
    if(nameEl){ nameEl.disabled=!c; nameEl.value=c?c.name:''; }
    if(noteEl){ noteEl.disabled=!c; noteEl.value=c?c.note:''; }
    syncDesignFields(c);
    if(saveBtn) saveBtn.disabled=!c;
    if(exportBtn) exportBtn.disabled=!c||!c.items.length;
    if(clearBtn) clearBtn.disabled=!c||!c.items.length;
    if(!listEl) return;
    if(!c||!c.items.length){ listEl.innerHTML='<li class="compose-empty">当前组合为空：在下方搜索实验并点「加入」，或在实验卡详情点「加入组合」。加入后可调整顺序、填写本项目标并勾选完成。</li>'; return; }
    listEl.innerHTML=c.items.map(function(it,i){
      var l=byId[it.id]; if(!l) return '';
      var h=labHref(l);
      return '<li class="compose-item'+(it.done?' done':'')+'" data-cid="'+esc(it.id)+'">'+
        '<div class="compose-item-top"><span class="compose-item-idx">'+(i+1)+'</span><div class="compose-item-main">'+
        '<a class="compose-item-title" href="实验目录.html#exp-'+esc(l.id)+'" data-jump="'+esc(l.id)+'">'+esc(l.title)+'</a>'+
        '<div class="compose-item-meta">'+esc(subj(l)+' · '+l.id+' · '+l.book+' · '+l.type)+'</div></div></div>'+
        '<div class="compose-item-acts">'+
        '<label class="compose-check"><input type="checkbox" data-act="toggle" data-id="'+esc(l.id)+'"'+(it.done?' checked':'')+'> 已完成</label>'+
        '<button type="button" class="compose-btn" data-act="up" data-id="'+esc(l.id)+'"'+(i===0?' disabled':'')+'>上移</button>'+
        '<button type="button" class="compose-btn" data-act="down" data-id="'+esc(l.id)+'"'+(i===c.items.length-1?' disabled':'')+'>下移</button>'+
        (h?'<a class="compose-btn" href="'+esc(h)+'">打开实验 →</a>':'<a class="compose-btn" href="分步演示.html#'+esc(l.id)+'">分步演示 →</a>')+
        '<button type="button" class="compose-btn danger" data-act="remove" data-id="'+esc(l.id)+'">移除</button>'+
        '</div>'+
        '<input class="compose-item-note" data-note="'+esc(l.id)+'" maxlength="120" value="'+esc(it.note||'')+'" placeholder="本项目标 / 观察重点（可选）" aria-label="'+esc(l.title)+' 的项目标">'+
        '</li>';
    }).join('');
  }
  function renderResults(){
    var host=$('composeResults'), meta=$('composeResMeta'); if(!host) return;
    var q=(state.q||'').trim().toLowerCase();
    var matched=labs.filter(function(l){
      if(state.subject!=='全部'&&l.s!==state.subject) return false;
      if(!q) return true;
      var hay=[l.id,l.title,l.book,l.ch,l.type,(l.points||[]).join(' '),(l.equip||[]).join(' '),(l.materials||[]).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q)>=0;
    });
    var c=current(), have={};
    if(c) c.items.forEach(function(it){ have[it.id]=1; });
    var shown=matched.slice(0,16);
    host.innerHTML=shown.length?shown.map(function(l){
      var inIt=!!have[l.id];
      return '<div class="compose-result"><span class="cr-title">'+esc(l.title)+'</span><span class="cr-meta">'+esc(subj(l)+' · '+l.id)+'</span><button type="button" class="compose-btn'+(inIt?'':' primary')+'" data-add="'+esc(l.id)+'"'+(inIt?' disabled':'')+'>'+(inIt?'已在组合':'加入')+'</button></div>';
    }).join(''):'<div class="compose-empty">没有匹配的实验，试试清空关键词或切换学科。</div>';
    if(meta) meta.textContent=matched.length?(matched.length>shown.length?('匹配 '+matched.length+' 个 · 显示前 '+shown.length+' 个，继续输入关键词可缩小范围'):('匹配 '+matched.length+' 个实验')):'';
  }
  function render(){ renderBadge(); renderSaved(); renderDraft(); renderResults(); }
  function open(){
    var d=$('composeDrawer'); if(!d) return;
    if(state.open) return;
    state.open=true; state.prevOverflow=document.body.style.overflow||'';
    d.classList.add('open'); d.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
    var btn=$('composeOpen'); if(btn) btn.setAttribute('aria-expanded','true');
    render();
    setTimeout(function(){ var s=$('composeSearch'); if(s&&!current()) s.focus(); else { var n=$('composeName'); if(n) n.focus(); } },0);
  }
  function close(){
    var d=$('composeDrawer'); if(!d) return;
    if(!state.open) return;
    state.open=false; d.classList.remove('open'); d.setAttribute('aria-hidden','true'); document.body.style.overflow=state.prevOverflow||'';
    var btn=$('composeOpen'); if(btn){ btn.setAttribute('aria-expanded','false'); btn.focus(); }
  }
  function mount(){
    var bar=document.querySelector('.cat-toolbar.filter');
    if(bar&&!$('composeOpen')){
      var btn=document.createElement('button'); btn.type='button'; btn.id='composeOpen'; btn.className='cat-fbtn'; btn.setAttribute('aria-controls','composeDrawer'); btn.setAttribute('aria-expanded','false');
      btn.innerHTML='我的组合 <span class="compose-badge" id="composeBadge">0</span>';
      var anchor=$('catGap')||$('tabCards');
      if(anchor&&anchor.parentNode) anchor.parentNode.insertBefore(btn,anchor.nextSibling); else bar.appendChild(btn);
      btn.addEventListener('click',open);
    }
    if($('composeDrawer')) return;
    var d=document.createElement('aside'); d.className='compose-drawer'; d.id='composeDrawer'; d.setAttribute('aria-label','我的实验组合'); d.setAttribute('aria-hidden','true');
    d.innerHTML='<div class="compose-head"><div><h2>我的实验组合</h2><div class="note">自选实验卡 · 写实验设计五步 · 排顺序 · 导出设计单</div></div><button type="button" class="btn small" id="composeClose">关闭</button></div>'+
      '<div class="compose-body">'+
      '<div class="compose-sec"><h3>已保存组合 <small id="composeSavedMeta"></small></h3><div class="compose-saved" id="composeSaved"></div><div class="compose-row"><button type="button" class="compose-btn" id="composeNew">新建组合</button></div></div>'+
      '<div class="compose-sec"><h3>当前组合 <small>实验卡详情可直接加入</small></h3>'+
      '<div class="compose-row"><input class="compose-input" id="composeName" maxlength="40" placeholder="组合名称，如：必修一生物实验周" aria-label="组合名称"></div>'+
      '<div class="compose-row"><input class="compose-input" id="composeNote" maxlength="200" placeholder="组合说明 / 学习目标（可选）" aria-label="组合说明"></div>'+
      '<div class="compose-design" id="composeDesign"><div class="compose-design-head">实验设计五步 <small>任务链：情境 → 操作 → 观察 → 结论 → 迁移</small></div>'+
      DESIGN_FIELDS.map(function(f,i){ return '<label class="compose-design-field" for="'+f[1]+'"><span>'+(i+1)+'. '+f[2]+'</span><input class="compose-input" id="'+f[1]+'" data-design="'+f[0]+'" maxlength="'+DESIGN[f[0]]+'" placeholder="'+f[3]+'"></label>'; }).join('')+
      '</div>'+
      '<ol class="compose-items" id="composeItems"></ol>'+
      '<div class="compose-row"><button type="button" class="compose-btn primary" id="composeSave">保存组合</button><button type="button" class="compose-btn" id="composeExport">导出 Markdown 设计单</button><button type="button" class="compose-btn danger" id="composeClear">清空当前组合</button></div>'+
      '<div class="compose-msg" id="composeMsg" role="status"></div></div>'+
      '<div class="compose-sec"><h3>添加实验 <small>实验卡全量 · 可搜索 / 按学科筛选</small></h3>'+
      '<div class="compose-row"><input class="compose-input" id="composeSearch" placeholder="搜索实验名、试剂、考点…" aria-label="搜索实验"><select class="compose-select" id="composeSubject" aria-label="按学科筛选"><option value="全部">全部学科</option><option value="WL">物理</option><option value="HX">化学</option><option value="SW">生物</option></select></div>'+
      '<div class="compose-results" id="composeResults"></div><div class="compose-msg" id="composeResMeta"></div></div>'+
      '</div>';
    document.body.appendChild(d);
    $('composeClose').addEventListener('click',close);
    d.addEventListener('click',function(e){
      var t=e.target;
      var load=t.closest('[data-load]'); if(load){ loadCombo(load.dataset.load); return; }
      var del=t.closest('[data-del]'); if(del){ deleteCombo(del.dataset.del); return; }
      var addBtn=t.closest('[data-add]'); if(addBtn){ add(addBtn.dataset.add); return; }
      var jump=t.closest('[data-jump]'); if(jump){ close(); return; }
      var act=t.closest('[data-act]'); if(act){
        var id=act.dataset.id, kind=act.dataset.act;
        if(kind==='up') move(id,-1);
        else if(kind==='down') move(id,1);
        else if(kind==='remove') remove(id);
        else if(kind==='toggle') toggle(id);
        return;
      }
      if(t.id==='composeNew'){ newDraft(); return; }
      if(t.id==='composeSave'){ save(); return; }
      if(t.id==='composeClear'){ clearDraft(); return; }
      if(t.id==='composeExport'){ exportMarkdown(); return; }
    });
    d.addEventListener('input',function(e){
      var t=e.target;
      if(t.id==='composeSearch'){ state.q=t.value; renderResults(); return; }
      if(t.id==='composeName'||t.id==='composeNote'){ setMeta(); return; }
      if(t.dataset&&t.dataset.design){ setDesign(t.dataset.design,t.value); return; }
      if(t.dataset&&t.dataset.note){ setItemNote(t.dataset.note,t.value); return; }
    });
    d.addEventListener('change',function(e){
      var t=e.target;
      if(t.id==='composeSubject'){ state.subject=t.value; renderResults(); return; }
      if(t.id==='composeName'||t.id==='composeNote'){ setMeta(); var c=current(); if(c){ touch(c); write(); renderSaved(); } }
    });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&state.open){ e.preventDefault(); e.stopPropagation(); close(); } },true);
  }
  function init(){
    if(!Store) return;
    mount();
    state.currentId=list.length?list[0].id:'';
    render();
    if(V2&&V2.bus&&V2.bus.on) V2.bus.on('store:imported',function(){ list=read(); state.currentId=list.length?list[0].id:''; render(); });
    if(window.LabPalette&&window.LabPalette.register){
      window.LabPalette.register([{id:'compose:open',cat:'v2',catLabel:'V2 命令',badge:'组',title:'打开我的实验组合',sub:'自选实验卡 · 排序 · 导出 Markdown 学习单',exact:['组合','compose','学习单','我的组合'],hay:'打开 我的 实验 组合 学习单 导出 markdown compose',run:function(){ open(); }}]);
    }
  }
  window.LabCompose={
    open:open, close:close, add:add, remove:remove, move:move, toggle:toggle, setDesign:setDesign, design:function(){ var c=current(); return c?cleanDesign(c.design):null; }, save:save, newDraft:newDraft, deleteCombo:deleteCombo, loadCombo:loadCombo, clearDraft:clearDraft,
    exportMarkdown:exportMarkdown, markdown:markdown, list:function(){ return list; }, draft:function(){ return current(); }, render:render
  };
  init();
})();