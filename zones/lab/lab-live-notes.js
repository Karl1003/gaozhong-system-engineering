(function(){
'use strict';
var METHOD_SRC=window.LabMethodData||{get:function(){return null},list:function(){return []}};
var COLLAPSE_KEY='labLiveNotesCollapsed';
var seq=0;
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function readCollapsed(def){
  try{var v=localStorage.getItem(COLLAPSE_KEY);if(v==='1')return true;if(v==='0')return false}catch(e){}
  return !!def;
}
function saveCollapsed(v){try{localStorage.setItem(COLLAPSE_KEY,v?'1':'0')}catch(e){}}
function resolveMethods(list){
  if(!list)return [];
  return list.map(function(m){
    if(typeof m==='string'){var d=METHOD_SRC.get(m);return d?{id:m,name:d.name,short:d.short,what:d.what,how:d.how,exam:d.exam,trap:d.trap}:null}
    return m;
  }).filter(Boolean);
}
function mount(host,opts){
  opts=opts||{};
  if(!host)return null;
  var id='lnote'+(++seq);
  var wrap=document.createElement('div');
  wrap.className='lnote'+(opts.float?' lnote-float':'');
  wrap.id=id;
  wrap.setAttribute('aria-label','实时便签与思想方法');
  var collapsed=readCollapsed(opts.collapsed);
  wrap.classList.toggle('collapsed',collapsed);
  wrap.innerHTML='<div class="lnote-head"><b class="lnote-title">实时便签</b><span class="lnote-tag">随演示联动</span><button type="button" class="lnote-fold" aria-expanded="'+(collapsed?'false':'true')+'" title="收起 / 展开便签">'+(collapsed?'展开':'收起')+'</button></div>'+
    '<div class="lnote-body">'+
      '<section class="lnote-sec lnote-live"><div class="lnote-sub"><span>实时读数</span><i class="lnote-dot"></i></div><div class="lnote-rows"></div><div class="lnote-curve" hidden><svg viewBox="0 0 160 62" preserveAspectRatio="none" aria-hidden="true"><path class="lnote-curve-line" d=""></path><circle class="lnote-curve-pt" cx="0" cy="0" r="3.2"></circle></svg><div class="lnote-curve-cap"></div></div></section>'+
      '<section class="lnote-sec lnote-methods" hidden><div class="lnote-sub"><span>思想方法</span><em class="lnote-count"></em></div><div class="lnote-chips"></div><div class="lnote-method-detail" hidden></div></section>'+
    '</div>';
  host.appendChild(wrap);
  var q=function(s){return wrap.querySelector(s)};
  var rowsEl=q('.lnote-rows'),curveEl=q('.lnote-curve'),curvePath=q('.lnote-curve-line'),curvePt=q('.lnote-curve-pt'),curveCap=q('.lnote-curve-cap');
  var methodsSec=q('.lnote-methods'),chipsEl=q('.lnote-chips'),detailEl=q('.lnote-method-detail'),countEl=q('.lnote-count'),fold=q('.lnote-fold');
  var sigRows='',sigMethods='',activeMethodId='';
  fold.addEventListener('click',function(){
    collapsed=!collapsed;
    wrap.classList.toggle('collapsed',collapsed);
    fold.textContent=collapsed?'展开':'收起';
    fold.setAttribute('aria-expanded',collapsed?'false':'true');
    saveCollapsed(collapsed);
  });
  function updateRows(rows){
    rows=rows||[];
    var sig=rows.map(function(r){return r.k+'|'+r.v+'|'+(r.tone||'')}).join('~');
    if(sig===sigRows)return;
    sigRows=sig;
    rowsEl.innerHTML=rows.length?rows.map(function(r){
      return '<div class="lnote-row" data-tone="'+esc(r.tone||'')+'"><span>'+esc(r.k)+'</span><b>'+esc(r.v)+'</b></div>';
    }).join(''):'<div class="lnote-empty">拖动画面手柄或播放演示，读数会显示在这里</div>';
  }
  function updateCurve(curve){
    if(!curve||typeof curve.fn!=='function'){curveEl.hidden=true;return}
    curveEl.hidden=false;
    var max=0,pts=[],n=36,i,u,v;
    for(i=0;i<=n;i++){
      u=i/n;v=curve.fn(u);
      if(isFinite(v)){pts.push([u,v]);if(v>max)max=v}
    }
    if(max<=0)max=1;
    var d='';
    pts.forEach(function(pt,idx){
      var x=pt[0]*156+2,y=58-Math.max(0,Math.min(1,pt[1]/max))*52;
      d+=(idx?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
    });
    curvePath.setAttribute('d',d);
    var cu=Math.max(0,Math.min(1,typeof curve.u==='number'?curve.u:0));
    var cv=curve.fn(cu);
    if(isFinite(cv)){
      var cx=cu*156+2,cy=58-Math.max(0,Math.min(1,cv/max))*52;
      curvePt.setAttribute('cx',cx.toFixed(1));curvePt.setAttribute('cy',cy.toFixed(1));curvePt.style.display='';
      curveCap.textContent=(curve.label||'当前点')+'：'+(curve.fmt?curve.fmt(cv):Number(cv).toFixed(2))+(curve.unit||'');
    }else{
      curvePt.style.display='none';curveCap.textContent=(curve.label||'')+'：当前无定义';
    }
  }
  function showMethod(id){
    var arr=chipsEl._arr||[],m=null;
    arr.forEach(function(x){if(x.id===id)m=x});
    activeMethodId=id;
    Array.prototype.forEach.call(chipsEl.querySelectorAll('.lnote-chip'),function(b){b.classList.toggle('on',b.getAttribute('data-method')===id)});
    if(!m){detailEl.hidden=true;return}
    detailEl.hidden=false;
    detailEl.innerHTML='<b>'+esc(m.name)+(m.short?' · '+esc(m.short):'')+'</b><p><span>是什么</span>'+esc(m.what)+'</p><p><span>本实验</span>'+esc(m.how)+'</p><p><span>考场</span>'+esc(m.exam)+'</p><p class="lnote-trap"><span>易错</span>'+esc(m.trap)+'</p>';
  }
  function updateMethods(list){
    var arr=resolveMethods(list);
    arr.forEach(function(m){ if(!m.id){var k=null;var all=METHOD_SRC.methods||{};for(var key in all){if(all[key].name===m.name){k=key;break}}m.id=k||m.name} });
    var sig=arr.map(function(m){return m.id}).join('|');
    if(sig===sigMethods)return;
    sigMethods=sig;
    methodsSec.hidden=!arr.length;
    if(!arr.length)return;
    countEl.textContent=arr.length+' 项';
    chipsEl.innerHTML=arr.map(function(m){
      return '<button type="button" class="lnote-chip" data-method="'+esc(m.id||m.name)+'">'+esc(m.short||m.name)+'</button>';
    }).join('');
    chipsEl._arr=arr;
    activeMethodId='';
    detailEl.hidden=true;
  }
  chipsEl.addEventListener('click',function(ev){
    var b=ev.target.closest?ev.target.closest('.lnote-chip'):null;
    if(!b)return;
    var id=b.getAttribute('data-method');
    if(activeMethodId===id){activeMethodId='';b.classList.remove('on');detailEl.hidden=true;return}
    showMethod(id);
  });
  return {
    el:wrap,
    update:function(d){
      d=d||{};
      if(d.title)q('.lnote-title').textContent=d.title;
      updateRows(d.rows);
      updateCurve(d.curve);
      if(typeof d.methods!=='undefined')updateMethods(d.methods);
    },
    collapse:function(v){collapsed=typeof v==='undefined'?!collapsed:!!v;wrap.classList.toggle('collapsed',collapsed);fold.textContent=collapsed?'展开':'收起';fold.setAttribute('aria-expanded',collapsed?'false':'true');return collapsed},
    isCollapsed:function(){return collapsed}
  };
}
window.LabLiveNotes={version:'1.0.0',mount:mount};
})();