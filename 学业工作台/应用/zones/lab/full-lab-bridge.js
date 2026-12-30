(function(){
  'use strict';
  var $=function(s,r){return (r||document).querySelector(s)};
  var CATALOG=(window.LAB_CATALOG&&window.LAB_CATALOG.labs)||[];
  var COUNTS=(window.LAB_MANIFEST&&window.LAB_MANIFEST.counts)||{};
  var GRAPH={
    chem:{view:'chemistry',label:'图像模型 · 化学曲线',note:'打开后切到「化学」：中和滴定、反应能量、溶解度曲线。'},
    bio:{view:'biology',label:'图像模型 · 生物图像',note:'打开后切到「生物」：生物比例与曲线视图。'},
    phy:{view:'physics',label:'图像模型 · 物理图像',note:'打开后切到「物理」：函数图像与实验曲线。'}
  };
  var MAPS={
    chem:{
      _:['HX-LAB-11','HX-LAB-16','HX-LAB-7'],
      neutral:['HX-LAB-11'],'acoh-naoh':['HX-LAB-11'],'acoh-na2co3':['HX-LAB-11'],
      cuoh2:['HX-LAB-3.1','HX-LAB-16'],feoh3:['HX-LAB-3.1','HX-LAB-16'],'feso4-naoh':['HX-LAB-3.1'],'cuo-h2so4':['HX-LAB-3.1'],
      baso4:['HX-LAB-16','HX-LAB-1.3'],agcl:['HX-LAB-16','HX-LAB-1.3'],baco3:['HX-LAB-16'],ag2co3:['HX-LAB-16'],'caoh2-na2co3':['HX-LAB-16'],'h2so4-bacl2':['HX-LAB-16'],
      co2:['HX-LAB-2.4','HX-LAB-2.5'],'nahco3-hcl':['HX-LAB-2.4','HX-LAB-2.5'],'caco3-hcl':['HX-LAB-2.4'],
      fescn:['HX-LAB-3.2'],'kmno4-h2o2':['HX-LAB-3.1'],'naclo-hcl':['HX-LAB-2.8','HX-LAB-2.7'],o2:['HX-LAB-7']
    },
    bio:{
      _:['SW-01','SW-08','SW-10'],
      onion:['SW-01','SW-08'],oral:['SW-01'],leaf:['SW-06','SW-11'],elodea:['SW-06'],paramecium:['SW-01'],rootTip:['SW-12'],yeast:['SW-10','SW-32'],bacteria:['SW-33'],sucrose:['SW-08']
    },
    phy:{
      _:['WL-13','WL-19','WL-17'],
      ohm:['WL-13','WL-15'],motion:['WL-01','WL-02'],spring:['WL-04'],optics:['WL-18'],pendulum:['WL-17'],interference:['WL-19'],spectrometer:['WL-18'],photoelectric:['WL-22']
    }
  };
  function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function label(){ return {chem:'化学',bio:'生物',phy:'物理'}; }
  function byId(id){ for(var i=0;i<CATALOG.length;i++) if(CATALOG[i].id===id) return CATALOG[i]; return null; }
  function snapshot(){
    try{ if(window.FullLab&&window.FullLab.state) return window.FullLab.state(); }catch(e){}
    return null;
  }
  function context(s){
    if(!s) return null;
    var subj=s.subject||'chem', room=(s.rooms&&s.rooms[subj])||{}, key='';
    if(subj==='chem'){
      var best=null;
      (room.bench||[]).forEach(function(it){
        if(it.contents&&it.contents.length && (!best || it.contents.length>(best.contents||[]).length)) best=it;
      });
      if(best&&window.FullLabChem&&window.FullLabChem.info){
        var inf=window.FullLabChem.info(best);
        if(inf&&inf.rx) key=inf.rx.id;
      }
    }else if(subj==='bio'){
      var res=room.result, meta=(res&&res.meta)||{};
      if(res&&res.tag==='培养观察') key='yeast';
      else if(meta.liquid==='sucrose') key='sucrose';
      else if(meta.sample) key=meta.sample;
    }else if(subj==='phy'){
      key=room.recipe||((room.result&&room.result.recipeId)||'');
    }
    return {subject:subj,zone:room.zone||'',key:key,state:room};
  }
  function cardsFor(ctx){
    var ids=(MAPS[ctx.subject]&&(MAPS[ctx.subject][ctx.key]||MAPS[ctx.subject]._))||[];
    var out=[];
    ids.forEach(function(id){ var c=byId(id); if(c&&out.indexOf(c)<0) out.push(c); });
    return out.slice(0,3);
  }
  function contextText(ctx){
    var names=label(), subj=names[ctx.subject]||ctx.subject, tail='';
    if(ctx.subject==='chem'&&ctx.key){
      var rx=null, list=(window.FullLabData&&window.FullLabData.subjects.chem.reactions)||[];
      for(var i=0;i<list.length;i++) if(list[i].id===ctx.key) rx=list[i];
      if(rx) tail=' · '+rx.name;
    }else if(ctx.subject==='bio'&&ctx.key){
      var rgs=(window.FullLabData&&window.FullLabData.subjects.bio.reagents)||[], rg=null, n='';
      for(var k=0;k<rgs.length;k++) if(rgs[k].id===ctx.key) rg=rgs[k];
      if(rg) n=rg.name;
      tail=' · '+(n||ctx.key);
    }else if(ctx.subject==='phy'&&ctx.key){
      var recs=(window.FullLabData&&window.FullLabData.subjects.phy.recipes)||[], r=null;
      for(var j=0;j<recs.length;j++) if(recs[j].id===ctx.key) r=recs[j];
      if(r) tail=' · '+r.name;
    }
    return subj+tail;
  }
  function statsHtml(){
    var ex=COUNTS.experiments||CATALOG.length||0;
    var em=(COUNTS.examModes&&COUNTS.examModes.total)||0;
    var md=COUNTS.models||0;
    var il=COUNTS.interactiveLabs||0;
    return '<span>教材实验 '+ex+'</span><span>核心模式 '+em+'</span><span>模型 '+md+'</span><span>互动台 '+il+'</span>';
  }
  function render(){
    var box=$('#flBridge'), pill=$('#flBridgeCount'), note=$('#flBridgeNote');
    if(!box) return;
    var ctx=context(snapshot());
    if(!ctx){ box.innerHTML='<p class="note">全真实验室数据未就绪。</p>'; return; }
    var g=GRAPH[ctx.subject]||GRAPH.chem;
    var cards=cardsFor(ctx);
    if(pill) pill.textContent=(COUNTS.experiments||CATALOG.length||0)+' 卡';
    if(note) note.textContent='全真实验室接入实验目录与图像模型：当前操作直接对应相关实验卡和图像视图。';
    var cardHtml=cards.length?cards.map(function(c){
      return '<a class="fl-bridge-link" href="实验目录.html#exp-'+encodeURIComponent(c.id)+'"><b>'+esc(c.id)+'</b><span>'+esc(c.title)+'</span><i>实验卡 ↗</i></a>';
    }).join(''):'<a class="fl-bridge-link" href="实验目录.html"><b>实验目录</b><span>查看全部高中实验卡</span><i>打开 ↗</i></a>';
    box.innerHTML='<div class="fl-bridge-ctx"><b>当前实验：</b><span>'+esc(contextText(ctx))+'</span></div>'+
      '<button type="button" class="fl-bridge-graph" data-graph-view="'+esc(g.view)+'">'+
        '<span class="fl-bridge-graph-art" aria-hidden="true">∿</span>'+
        '<span class="fl-bridge-graph-txt"><b>'+esc(g.label)+'</b><small>'+esc(g.note)+'</small></span>'+
        '<em>打开 ↗</em>'+
      '</button>'+
      '<div class="fl-bridge-links">'+cardHtml+'</div>'+
      '<div class="fl-bridge-stats">'+statsHtml()+'</div>'+
      '<p class="fl-bridge-msg" id="flBridgeMsg" role="status"></p>';
  }
  function openGraph(view){
    var msg=$('#flBridgeMsg');
    if(window.top!==window){
      try{ window.top.postMessage({type:'wb-open-tool',id:'graph',view:view||'chemistry',from:'fulllab'},'*'); }catch(e){}
      if(msg) msg.textContent='已请求工作台打开「图像模型」；如未跳转请确认工作台已加载。';
      return;
    }
    if(location.pathname.indexOf('/dist/')<0){
      window.open('../../../工具链/巧传成范/site/index.html?embed=1#graph','_blank');
      if(msg) msg.textContent='已在新窗口打开「图像模型」。';
      return;
    }
    if(msg) msg.textContent='请从学业工作台「实验目录与交互台 → 全真实验室」打开后进入图像模型。';
  }
  function bind(){
    var box=$('#flBridge');
    if(!box||box.getAttribute('data-bound')==='1') return;
    box.setAttribute('data-bound','1');
    box.addEventListener('click',function(e){
      var btn=e.target.closest?e.target.closest('[data-graph-view]'):null;
      if(btn) openGraph(btn.getAttribute('data-graph-view'));
    });
    document.addEventListener('fulllab:render',render);
    window.addEventListener('hashchange',render);
    render();
  }
  window.FullLabBridge={version:'1.0.0',render:render,openGraph:openGraph,context:function(){return context(snapshot());}};
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bind); else bind();
})();