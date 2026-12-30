(function(){
  'use strict';
  if(!document.getElementById('view-catalog')) return;
  var T=window.LabTools, $=T.$, $$=T.$$, DATA=window.LAB_CATALOG;
  var labs=DATA.labs;
  var EXT=window.LAB_EXTERNAL||{};
  var EXT_BASE='https://wedulab.com/labs/';
  var SUBJ={WL:'物理',HX:'化学',SW:'生物'};
  var state={q:'',subject:'全部',book:'全部',type:'全部',visualOnly:false,gapOnly:false,tab:'cards'};
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function extHref(e){return EXT_BASE+e.slug+'?lang=zh-CN'}
  function visualHref(v){
    if(!v) return '';
    if(v.type==='demo') return v.href||'分步演示.html';
    if(window.LabTools&&window.LabTools.visualHref) return window.LabTools.visualHref(v);
    if(v.type==='compare') return '模型演示.html#compare-'+encodeURIComponent(v.key);
    if(v.type==='reaction') return '模型演示.html#reaction-'+encodeURIComponent(v.key);
    if(v.type==='periodic') return '模型演示.html#periodic-'+encodeURIComponent(v.key);
    if(v.type==='model') return '模型演示.html#'+encodeURIComponent(v.key);
    if(v.type==='exam'||['phy-exam','chem-exam','bio-exam'].indexOf(v.key)>=0){ var map={'phy-exam':'物理演示.html','chem-exam':'化学演示.html','bio-exam':'生物演示.html'}; return (map[v.key]||'物理演示.html')+'#'+v.key+(v.mode?'@'+encodeURIComponent(v.mode):''); }
    if(['microscope','plasmolysis','transport','respiration','blood','pigments'].indexOf(v.key)>=0) return '生物演示.html#'+v.key;
    if(['bench','co2','prep','titration','balance','limit'].indexOf(v.key)>=0) return '化学演示.html#'+v.key;
    return '物理演示.html#'+v.key;
  }
  function vTagText(v){ return v?(v.type==='demo'?'分步演示':v.type==='model'?'结构模型':v.type==='compare'?'对比模型':v.type==='reaction'?'反应模型':v.type==='periodic'?'周期表':'交互实验'):''; }
  function hasContentCard(l){ return l&&(l.book==='必修第一册'||l.book==='必修1 分子与细胞'); }
  function shortBook(b){return b.replace('选择性必修','选必').replace('必修第一册','必修一').replace('必修第二册','必修二').replace('必修第三册','必修三').replace('必修1 分子与细胞','必修1').replace('必修2 遗传与进化','必修2').replace('化学反应原理','').replace('物质结构与性质','').replace('有机化学基础','').replace('稳态与调节','').replace('生物与环境','').replace('生物技术与工程','').trim();}
  function uniq(arr){var o={},r=[];arr.forEach(function(x){if(x&&!o[x]){o[x]=1;r.push(x)}});return r}
  var allBooks=uniq(labs.map(function(l){return l.book})).sort();
  var allTypes=uniq(labs.map(function(l){return l.type})).sort();

  function infoKeyFor(l){
    if(!l||!l.visual||l.visual.type!=='bench') return '';
    var vk=l.visual.key;
    if(['incline','spring','projectile','circuit','pendulum','equilibrium'].indexOf(vk)>=0) return 'phy:'+vk;
    if(['prep','bench','co2','titration','balance','limit'].indexOf(vk)>=0) return 'chem:'+vk;
    if(['microscope','plasmolysis','transport','respiration','blood','pigments'].indexOf(vk)>=0) return 'bio:'+vk;
    return '';
  }
  function coverageOf(l){
    var complete=!!(l.steps&&l.steps.length&&l.see&&l.why&&l.points&&l.points.length&&l.traps&&l.traps.length&&l.equip&&l.equip.length&&l.materials&&l.materials.length);
    var key=infoKeyFor(l);
    var info=!!(key&&window.LabInfo&&window.LabInfo.get(key));
    var basis=!!(key&&window.LabBasis&&window.LabBasis.labs&&window.LabBasis.labs[key]);
    return {complete:complete,visual:!!l.visual,info:info,basis:basis,gap:!l.visual,key:key};
  }
  function renderCoverage(){
    var box=$('#catCoverage'); if(!box) return;
    var rows=[['WL','物理'],['HX','化学'],['SW','生物']];
    function stat(list,fn){var n=0;list.forEach(function(l){if(fn(l))n++});return n}
    function cell(n,d,isGap){
      var pct=d?Math.round(n/d*100):0;
      return '<div class="cov-num"><b>'+n+' / '+d+'</b><span class="cov-bar'+(isGap?' gap':'')+'"><i style="width:'+pct+'%"></i></span></div>';
    }
    var html='<div class="card soft" style="padding:12px 14px">';
    html+='<div class="card-head" style="margin-bottom:8px"><h2 style="margin:0;font-size:15px">实验覆盖矩阵（按学科）</h2><span class="pill">缺口 = 暂无交互/模型直达</span></div>';
    html+='<div class="table-wrap"><table class="cov-table"><thead><tr><th>学科</th><th>实验卡</th><th>卡片七要素完整</th><th>交互 / 模型</th><th>信息模块</th><th>科学依据</th><th>缺口</th></tr></thead><tbody>';
    rows.forEach(function(r){
      var list=labs.filter(function(l){return l.s===r[0]});
      var c=list.map(coverageOf);
      html+='<tr><th>'+r[1]+'</th><td>'+list.length+'</td><td>'+cell(stat(list,function(l){return coverageOf(l).complete}),list.length)+'</td><td>'+cell(stat(list,function(l){return coverageOf(l).visual}),list.length)+'</td><td>'+cell(stat(list,function(l){return coverageOf(l).info}),list.length)+'</td><td>'+cell(stat(list,function(l){return coverageOf(l).basis}),list.length)+'</td><td>'+cell(stat(list,function(l){return coverageOf(l).gap}),list.length,true)+'</td></tr>';
    });
    var all=labs.map(coverageOf);
    html+='<tr><th>合计</th><td>'+labs.length+'</td><td>'+cell(stat(all,function(c){return c.complete}),labs.length)+'</td><td>'+cell(stat(all,function(c){return c.visual}),labs.length)+'</td><td>'+cell(stat(all,function(c){return c.info}),labs.length)+'</td><td>'+cell(stat(all,function(c){return c.basis}),labs.length)+'</td><td>'+cell(stat(all,function(c){return c.gap}),labs.length,true)+'</td></tr>';
    html+='</tbody></table></div>';
    var d=window.LAB_MANIFEST&&window.LAB_MANIFEST.counts&&window.LAB_MANIFEST.counts.demo;
    if(d) html+='<p class="note" style="margin:8px 0 0">分步演示：'+d.scenes+' 个场景 / '+d.details+' 条细节（来自 manifest，实验卡均挂“分步演示”入口）；信息模块与科学依据只统计已接入的交互实验/模型。</p>';
    html+='</div>';
    box.innerHTML=html;
  }
  function renderStats(){
    var visual=labs.filter(function(l){return l.visual}).length;
    var eq={},mat={};
    labs.forEach(function(l){(l.equip||[]).forEach(function(x){eq[x]=1});(l.materials||[]).forEach(function(x){mat[x]=1})});
    var html='';
    html+='<div class="cat-stat"><b>'+labs.length+'</b><span>实验总数</span></div>';
    ['WL','HX','SW'].forEach(function(k){
      var n=labs.filter(function(l){return l.s===k}).length;
      html+='<div class="cat-stat" data-subj="'+k+'" style="cursor:pointer"><b>'+n+'</b><span>'+SUBJ[k]+' · 必修+选必</span></div>';
    });
    html+='<div class="cat-stat"><b>'+labs.length+'</b><span>全量分步演示</span></div>';
    html+='<div class="cat-stat"><b>'+visual+'</b><span>模型/专属入口</span></div>';
    html+='<div class="cat-stat"><b>'+Object.keys(eq).length+'</b><span>仪器设备种类</span></div>';
    html+='<div class="cat-stat"><b>'+Object.keys(mat).length+'</b><span>药品材料种类</span></div>';
    $('#catStats').innerHTML=html;
    $$('#catStats [data-subj]').forEach(function(el){el.addEventListener('click',function(){state.subject=el.dataset.subj;renderSubjects();renderCards()})});
  }
  function renderSubjects(){
    var subjects=['全部','WL','HX','SW'];
    $('#catSubjects').innerHTML=subjects.map(function(k){
      var label=k==='全部'?'全部学科':SUBJ[k];
      var n=k==='全部'?labs.length:labs.filter(function(l){return l.s===k}).length;
      return '<button class="cat-fbtn '+(state.subject===k?'on':'')+'" data-subj="'+k+'">'+label+' <span style="opacity:.65">'+n+'</span></button>';
    }).join('');
    $$('#catSubjects [data-subj]').forEach(function(b){b.addEventListener('click',function(){state.subject=b.dataset.subj;renderSubjects();renderCards()})});
  }
  function initSelects(){
    var vol=$('#catVol'), type=$('#catType');
    vol.innerHTML='<option value="全部">全部册次</option>'+allBooks.map(function(b){return '<option value="'+esc(b)+'">'+esc(b)+'</option>'}).join('');
    type.innerHTML='<option value="全部">全部类型</option>'+allTypes.map(function(t){return '<option value="'+esc(t)+'">'+esc(t)+'</option>'}).join('');
    vol.addEventListener('change',function(){state.book=vol.value;renderCards()});
    type.addEventListener('change',function(){state.type=type.value;renderCards()});
  }
  function filtered(){
    var q=state.q.trim().toLowerCase();
    return labs.filter(function(l){
      if(state.subject!=='全部'&&l.s!==state.subject) return false;
      if(state.book!=='全部'&&l.book!==state.book) return false;
      if(state.type!=='全部'&&l.type!==state.type) return false;
      if(state.visualOnly&&!l.visual) return false;
      if(state.gapOnly&&l.visual) return false;
      if(!q) return true;
      var hay=[l.title,l.book,l.ch,l.type,l.rtype||'',l.see,l.why,l.essence||'',(l.purpose||[]).join(' '),(l.points||[]).join(' '),(l.traps||[]).join(' '),(l.equip||[]).join(' '),(l.materials||[]).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q)>=0;
    });
  }
  function renderCards(){
    var list=filtered();
    if(!list.length){$('#catGrid').innerHTML='<div class="cat-empty" style="grid-column:1/-1">没有匹配的实验，试试清空关键词或切换筛选。</div>';return;}
    $('#catGrid').innerHTML=list.map(function(l){
      var v=l.visual?'<span class="sub-tag v-tag">'+vTagText(l.visual)+'</span>':'';
      var ext=EXT[l.id];
      var eqN=(l.equip||[]).length, matN=(l.materials||[]).length, ptN=(l.points||[]).length;
      var preview=(l.equip||[]).slice(0,3).join(' · ')+(eqN>3?' 等':'');
      return '<div class="lab-card" data-id="'+esc(l.id)+'" tabindex="0" role="button">'+
        '<div class="lc-top"><span class="sub-tag s-'+l.s+'">'+SUBJ[l.s]+'</span><span class="pill">'+esc(shortBook(l.book))+'</span><span class="pill">'+esc(l.type)+'</span>'+v+'</div>'+
        '<div class="lc-title">'+esc(l.title)+'</div>'+
        '<div class="lc-meta">器材：'+esc(preview||'—')+'</div>'+
        '<div class="lc-foot"><span class="t-count">器材 '+eqN+'</span><span class="t-count">药品材料 '+matN+'</span><span class="t-count">考点 '+ptN+'</span>'+(l.steps?'<span class="t-count">'+l.steps.length+' 步</span>':'')+'<a class="t-count v-open demo-link" href="分步演示.html#'+esc(l.id)+'">分步演示 →</a>'+(l.visual?'<a class="t-count v-open" href="'+visualHref(l.visual)+'">打开'+vTagText(l.visual)+' →</a>':'')+(l.rx?'<a class="t-count v-open rx-link" href="模型演示.html#reaction-'+l.rx+'">反应微观 →</a>':'')+(ext?'<a class="t-count v-open" href="'+esc(extHref(ext))+'" target="_blank" rel="noopener noreferrer">拓展 · '+esc(ext.name)+' →</a>':'')+'</div>'+
        '</div>';
    }).join('');
    $$('#catGrid .lab-card').forEach(function(c){
      function open(){openDetail(c.dataset.id)}
      c.addEventListener('click',function(e){if(e.target.closest('a'))return;open()});
      c.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}});
    });
    $('#catFoot').textContent='当前显示 '+list.length+' / '+labs.length+' 个实验；点卡片查看实验目的、实验本质、反应类型、器材、步骤、考点与易错。实验卡来自教材与既有必修一实验卡，持续补充。';
  }
  function listHtml(arr,cls){return '<div class="chip-wrap">'+(arr||[]).map(function(x){return '<span class="chip '+(cls||'')+'">'+esc(x)+'</span>'}).join('')+'</div>'}
  function ulHtml(arr){return '<ul>'+(arr||[]).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'}
  function openDetail(id){
    var l=labs.filter(function(x){return x.id===id})[0]; if(!l) return;
    var ext=EXT[l.id];
    var extBlock=ext?'<div class="m-sec"><h3>外部拓展实验（WeduLab）</h3><p>'+esc(ext.note)+'。外部独立站点，只提供官网直达链接，不内嵌、不复制；使用请遵守 WeduLab 使用许可并注明来源。</p><a class="btn small" href="'+esc(extHref(ext))+'" target="_blank" rel="noopener noreferrer">打开 '+esc(ext.name)+' →</a></div>':'';
    var vBtn='';
    var modBar='';
    var cov=coverageOf(l);
    if(l.visual){
      var href=visualHref(l.visual);
      vBtn='<a class="btn primary small" href="'+href+'">打开'+esc(l.visual.label||'交互实验')+' →</a>';
      var infoKey=infoKeyFor(l);
      if(infoKey){
        var mods=[['purpose','目的'],['object','对象'],['equip','器材'],['formula','公式/方程式'],['essence','本质'],['extension','拓展'],['points','考点'],['traps','易错'],['basis','依据'],['steps','流程']];
        modBar='<div class="cat-mods" aria-label="实验信息模块直达"><span>信息模块</span>'+mods.map(function(m){return '<a href="'+href.slice(0,href.indexOf('#'))+'#'+l.visual.key+'@info-'+m[0]+'">'+m[1]+'</a>'}).join('')+'</div>';
      }
    }
    var rxBtn=l.rx?'<a class="btn small rx-jump" href="模型演示.html#reaction-'+l.rx+'">看反应微观演示 →</a>':'';
    var demoBtn='<a class="btn small" href="分步演示.html#'+esc(l.id)+'">看分步演示 →</a>';
    var cardBtn=hasContentCard(l)?'<a class="btn small" href="../../index.html#/lab/'+encodeURIComponent(l.id)+'">回解行相应看实验卡 →</a>':'';
    var relBlock='';
    if(l.related&&l.related.length){
      relBlock='<div class="m-sec cat-related"><h3>相关实验室入口（联动）</h3><div class="chip-wrap">'+l.related.map(function(r){
        return '<a class="chip rel-link" href="'+esc(visualHref(r))+'" title="'+esc(r.note||'')+'">'+esc(r.label||r.key)+' →</a>';
      }).join('')+'</div></div>';
    }
    var essenceHtml='<div class="m-grid">'+
      '<div class="m-sec"><h3>实验本质</h3><p>'+esc(l.essence||'—')+'</p></div>'+
      '<div class="m-sec"><h3>反应类型 / 实验属性</h3><p>'+(l.rtype?esc(l.rtype):esc(SUBJ[l.s]+' · '+l.type))+'</p>'+rxBtn+'</div>'+
    '</div>';
    var covTags='<span class="'+(cov.complete?'':'miss')+'">'+(cov.complete?'卡片七要素完整':'卡片要素待补')+'</span>'
      +'<span>分步演示入口</span>'
      +'<span class="'+(cov.visual?'':'miss')+'">'+(cov.visual?'交互/模型直达':'交互/模型缺口')+'</span>'
      +'<span class="'+(cov.info?'':'miss')+'">'+(cov.info?'信息模块已接入':'信息模块未接入')+'</span>'
      +'<span class="'+(cov.basis?'':'miss')+'">'+(cov.basis?'科学依据已接入':'科学依据未接入')+'</span>';
    var html='<div class="m-head"><div><h2>'+esc(l.title)+'</h2><div class="m-meta"><span class="sub-tag s-'+l.s+'">'+SUBJ[l.s]+'</span> &nbsp;'+esc(l.book)+' · '+esc(l.ch)+' · '+esc(l.type)+' · '+esc(l.id)+(l.rtype?' · <span class="rx-type">'+esc(l.rtype)+'</span>':'')+' &nbsp;'+demoBtn+(vBtn?' &nbsp;'+vBtn:'')+(cardBtn?' &nbsp;'+cardBtn:'')+'</div></div><button class="btn small" id="catClose">关闭</button></div>'+
      '<div class="cat-dims">'+(l.dims||[]).map(function(d){return '<span>'+esc(d)+'</span>'}).join('')+'</div>'+
      '<div class="cat-cov">'+covTags+'</div>'+modBar+relBlock+
      '<div class="m-sec"><h3>实验目的</h3>'+ulHtml(l.purpose&&l.purpose.length?l.purpose:['—'])+'</div>'+
      essenceHtml+
      '<div class="m-grid">'+
        '<div class="m-sec"><h3>仪器设备（'+(l.equip||[]).length+'）</h3>'+listHtml(l.equip,'eq')+'</div>'+
        '<div class="m-sec"><h3>药品 / 材料（'+(l.materials||[]).length+'）</h3>'+listHtml(l.materials,'mat')+'</div>'+
      '</div>'+
      '<div class="m-sec"><h3>实验步骤（'+(l.steps||[]).length+'）</h3><ol>'+(l.steps||[]).map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ol></div>'+
      '<div class="m-grid">'+
        '<div class="m-sec"><h3>现象</h3><p>'+esc(l.see||'—')+'</p></div>'+
        '<div class="m-sec"><h3>结论 / 原理</h3><p>'+esc(l.why||'—')+'</p></div>'+
      '</div>'+
      '<div class="m-grid">'+
        '<div class="m-sec"><h3>考点 / 考察落点（'+(l.points||[]).length+'）</h3>'+ulHtml(l.points&&l.points.length?l.points:['—'])+'</div>'+
        '<div class="m-sec"><h3>易错提醒</h3>'+ulHtml(l.traps&&l.traps.length?l.traps:['—'])+'</div>'+
      '</div>'+
      (l.safety?'<div class="m-sec"><h3>安全提示</h3><p>'+esc(l.safety)+'</p></div>':'')+
      extBlock+
      '<div class="row" style="margin-top:6px"><button class="btn small" id="catSave">保存到实验记录本</button><span class="note" id="catSaved" style="display:none">已保存</span>'+(window.LabCompose?'<button class="btn small" id="catCompose">加入组合</button>':'')+'</div>';
    $('#catDialog').innerHTML=html;
    $('#catModal').classList.add('open');
    document.body.style.overflow='hidden';
    $('#catClose').addEventListener('click',closeDetail);
    $('#catSave').addEventListener('click',function(){
      window.LabNotebook.add({lab:SUBJ[l.s]+'·实验目录',experiment:l.title,summary:l.book+'；器材 '+(l.equip||[]).length+' 项，材料 '+(l.materials||[]).length+' 项；考点：'+((l.points||[])[0]||'')});
      this.textContent='已保存到记录本'; this.disabled=true;
    });
    if($('#catCompose')) $('#catCompose').addEventListener('click',function(){
      if(!window.LabCompose) return;
      var r=window.LabCompose.add(l.id);
      if(r&&r.ok){ this.textContent='已加入组合（共 '+r.count+' 个实验）'; this.disabled=true; }
      else if(r&&r.reason==='duplicate'){ this.textContent='已在当前组合中'; this.disabled=true; }
      else if(r&&r.reason==='full'){ this.textContent='当前组合已满'; }
      else { this.textContent='加入失败'; }
    });
  }
  function closeDetail(){
    $('#catModal').classList.remove('open');
    document.body.style.overflow='';
    if((location.hash||'').indexOf('#exp-')===0){ try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){} }
  }
  function openFromHash(){
    var h=location.hash||'';
    if(h.indexOf('#exp-')!==0) return;
    var id=''; try{ id=decodeURIComponent(h.slice(5)); }catch(e){ id=h.slice(5); }
    if(labs.some(function(l){ return l.id===id; })) openDetail(id);
  }
  $('#catModal').addEventListener('click',function(e){if(e.target===this)closeDetail()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeDetail()});

  function renderInv(){
    var map={};
    labs.forEach(function(l){
      (l.equip||[]).forEach(function(x){(map[x]=map[x]||{kind:'仪器',subj:{},labs:[]}).subj[l.s]=1;map[x].labs.push(l.title)});
      (l.materials||[]).forEach(function(x){(map[x]=map[x]||{kind:'药品/材料',subj:{},labs:[]}).subj[l.s]=1;map[x].labs.push(l.title)});
    });
    var filter=state.q.trim().toLowerCase();
    var rows=Object.keys(map).filter(function(k){return !filter||k.toLowerCase().indexOf(filter)>=0||map[k].labs.join(' ').toLowerCase().indexOf(filter)>=0}).sort(function(a,b){return map[b].labs.length-map[a].labs.length||a.localeCompare(b,'zh')});
    $('#invHint').textContent='共 '+Object.keys(map).length+' 种器材/药品；按使用频次排序，点击条目可回到实验卡查看对应实验。'+(filter?' 当前筛选：'+state.q:'');
    $('#invGrid').innerHTML=rows.length?rows.map(function(k){
      var x=map[k], subs=Object.keys(x.subj).map(function(s){return SUBJ[s]}).join('/');
      return '<div class="inv-card" data-inv="'+esc(k)+'" tabindex="0" role="button"><b>'+esc(k)+' <span class="pill">'+x.labs.length+' 个实验</span></b><small>'+x.kind+' · '+subs+'</small><small style="margin-top:4px;color:var(--muted)">'+esc(x.labs.slice(0,3).join('；'))+(x.labs.length>3?' 等':'')+'</small></div>';
    }).join(''):'<div class="cat-empty" style="grid-column:1/-1">没有匹配的器材或药品。</div>';
    $$('#invGrid .inv-card').forEach(function(c){c.addEventListener('click',function(){state.q=c.dataset.inv;$('#catSearch').value=state.q;switchTab('cards');renderCards()})});
  }
  function switchTab(tab){
    state.tab=tab;
    $('#tabCards').classList.toggle('on',tab==='cards');
    $('#tabInv').classList.toggle('on',tab==='inv');
    $('#catCards').style.display=tab==='cards'?'':'none';
    $('#catInv').style.display=tab==='inv'?'':'none';
    $('#catSubjects').style.display=tab==='cards'?'':'none';
    $('#catVol').style.display=tab==='cards'?'':'none';
    $('#catType').style.display=tab==='cards'?'':'none';
    $('#catVisual').style.display=tab==='cards'?'':'none';
    if($('#catGap')) $('#catGap').style.display=tab==='cards'?'':'none';
    if(tab==='inv') renderInv(); else renderCards();
  }
  $('#catSearch').addEventListener('input',function(){state.q=this.value;if(state.tab==='inv')renderInv();else renderCards()});
  $('#catVisual').addEventListener('click',function(){state.visualOnly=!state.visualOnly;this.classList.toggle('on',state.visualOnly);renderCards()});
  $('#catGap').addEventListener('click',function(){state.gapOnly=!state.gapOnly;this.classList.toggle('on',state.gapOnly);renderCards()});
  $('#tabCards').addEventListener('click',function(){switchTab('cards')});
  $('#tabInv').addEventListener('click',function(){switchTab('inv')});
  renderCoverage(); renderStats(); renderSubjects(); initSelects(); renderCards();
  window.ExpCatalog={open:openDetail,close:closeDetail};
  openFromHash();
  window.addEventListener('hashchange',openFromHash);
})();