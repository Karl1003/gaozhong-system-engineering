(function(){
'use strict';
var METHOD_SRC=window.LabMethodData||{get:function(){return null},list:function(){return []}};
var COLLAPSE_KEY='labLiveNotesCollapsed';
var POS_KEY='labLiveNotesPos';
var seq=0;
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function readCollapsed(def,key){
  try{var v=localStorage.getItem(key||COLLAPSE_KEY);if(v==='1')return true;if(v==='0')return false}catch(e){}
  return !!def;
}
function saveCollapsed(v,key){try{localStorage.setItem(key||COLLAPSE_KEY,v?'1':'0')}catch(e){}}
function resolveMethods(list){
  if(!list)return [];
  return list.map(function(m){
    if(typeof m==='string'){var d=METHOD_SRC.get(m);return d?{id:m,name:d.name,short:d.short,what:d.what,how:d.how,exam:d.exam,trap:d.trap}:null}
    return m;
  }).filter(Boolean);
}
function shortTitle(t){return String(t||'实时便签').replace('实时便签','实时')}
function stickyOpenForNarrow(){
  if(window.innerWidth>720)return null;
  var s=document.getElementById('labSticky');
  if(!s||s.style.display==='none'||s.classList.contains('collapsed'))return null;
  return s;
}
function collapseStickyForNarrow(){
  if(!stickyOpenForNarrow())return;
  var b=document.getElementById('lsToggle');
  if(b)b.click();
}
function mount(host,opts){
  opts=opts||{};
  if(!host)return null;
  var id='lnote'+(++seq);
  var fixed=!!opts.fixed;
  var collapseKey=opts.collapseKey||COLLAPSE_KEY;
  var posKey=opts.posKey||POS_KEY;
  var wrap=document.createElement('div');
  wrap.className='lnote'+(opts.float?' lnote-float':'')+(fixed?' lnote-fixed':'');
  wrap.id=id;
  wrap.setAttribute('aria-label','实时便签与思想方法');
  var collapsed=readCollapsed(opts.collapsed,collapseKey);
  wrap.innerHTML='<div class="lnote-head" title="'+(fixed?'拖动移动 · 单击展开/收起':'展开 / 收起便签')+'"><b class="lnote-title">📌 实时便签</b><span class="lnote-tag">随演示联动</span><span class="lnote-count" hidden></span><button type="button" class="lnote-fold" title="收起 / 展开便签">收起</button></div>'+
    '<div class="lnote-body">'+
      '<section class="lnote-sec lnote-live"><div class="lnote-sub"><span>实时读数</span><i class="lnote-dot"></i></div><div class="lnote-rows"></div><div class="lnote-curve" hidden><svg viewBox="0 0 160 62" preserveAspectRatio="none" aria-hidden="true"><path class="lnote-curve-line" d=""></path><circle class="lnote-curve-pt" cx="0" cy="0" r="3.2"></circle></svg><div class="lnote-curve-cap"></div></div></section>'+
      '<section class="lnote-sec lnote-methods" hidden><div class="lnote-sub"><span>思想方法</span><em class="lnote-count-methods"></em></div><div class="lnote-chips"></div><div class="lnote-method-detail" hidden></div></section>'+
    '</div>';
  host.appendChild(wrap);
  var q=function(s){return wrap.querySelector(s)};
  var head=q('.lnote-head'),titleEl=q('.lnote-title'),rowsEl=q('.lnote-rows'),curveEl=q('.lnote-curve'),curvePath=q('.lnote-curve-line'),curvePt=q('.lnote-curve-pt'),curveCap=q('.lnote-curve-cap');
  var methodsSec=q('.lnote-methods'),chipsEl=q('.lnote-chips'),detailEl=q('.lnote-method-detail'),methodsCountEl=q('.lnote-count-methods'),countEl=q('.lnote-count'),fold=q('.lnote-fold');
  var titleRaw='实时便签',sigRows='',sigMethods='',activeMethodId='',prevVals={},rowCount=0;
  function applyTitle(){
    titleEl.textContent='📌 '+(collapsed?shortTitle(titleRaw):titleRaw);
    if(fixed)wrap.setAttribute('aria-label',titleRaw+'（'+(collapsed?'已收起':'已展开')+'）');
  }
  function setCollapsed(v,save,skipExclusive){
    collapsed=!!v;
    wrap.classList.toggle('collapsed',collapsed);
    wrap.setAttribute('data-open',collapsed?'0':'1');
    fold.textContent=collapsed?'▸':'收起';
    fold.setAttribute('aria-expanded',collapsed?'false':'true');
    fold.setAttribute('aria-label',(collapsed?'展开':'收起')+'实时便签');
    applyTitle();
    if(save)saveCollapsed(collapsed,collapseKey);
    if(fixed&&!collapsed&&!skipExclusive)collapseStickyForNarrow();
    if(fixed){if(collapsed)clamp();else setTimeout(clamp,0)}
  }
  setCollapsed(collapsed,false,true);
  if(fixed&&!collapsed&&stickyOpenForNarrow())setCollapsed(true,false);
  fold.addEventListener('click',function(ev){
    ev.stopPropagation();
    setCollapsed(!collapsed,true);
  });
  function updateRows(rows){
    rows=rows||[];
    rowCount=rows.length;
    countEl.textContent=rows.length?rows.length+' 项':'';
    countEl.hidden=!rows.length;
    var sig=rows.map(function(r){return r.k+'|'+r.v+'|'+(r.tone||'')}).join('~');
    if(sig===sigRows)return;
    var vals={};
    rows.forEach(function(r){vals[r.k]=r.v});
    rowsEl.innerHTML=rows.length?rows.map(function(r){
      var pop=prevVals[r.k]!==undefined&&prevVals[r.k]!==r.v?' lnote-pop':'';
      return '<div class="lnote-row'+pop+'" data-tone="'+esc(r.tone||'')+'"><span>'+esc(r.k)+'</span><b>'+esc(r.v)+'</b></div>';
    }).join(''):'<div class="lnote-empty">拖动画面手柄或播放演示，读数会显示在这里</div>';
    prevVals=vals;
    sigRows=sig;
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
    methodsCountEl.textContent=arr.length+' 项';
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
  function clamp(){
    if(!fixed)return;
    if(!wrap.style.left&&!wrap.style.top)return;
    var w=wrap.offsetWidth||296,h=wrap.offsetHeight||180;
    var x=parseFloat(wrap.style.left),y=parseFloat(wrap.style.top);
    if(!isFinite(x))x=window.innerWidth-w-14;
    if(!isFinite(y))y=window.innerHeight-h-82;
    wrap.style.left=Math.round(Math.max(8,Math.min(Math.max(8,window.innerWidth-w-8),x)))+'px';
    wrap.style.top=Math.round(Math.max(8,Math.min(Math.max(8,window.innerHeight-h-8),y)))+'px';
    wrap.style.right='auto';wrap.style.bottom='auto';
  }
  function restorePos(){
    try{
      var p=JSON.parse(localStorage.getItem(posKey)||'null');
      if(p&&isFinite(p.x)&&isFinite(p.y)){
        wrap.style.left=Math.round(p.x)+'px';wrap.style.top=Math.round(p.y)+'px';
        wrap.style.right='auto';wrap.style.bottom='auto';
      }
    }catch(e){}
    clamp();
  }
  function savePos(){
    try{
      if(!wrap.style.left)return;
      localStorage.setItem(posKey,JSON.stringify({x:parseInt(wrap.style.left,10)||0,y:parseInt(wrap.style.top,10)||0}));
    }catch(e){}
  }
  if(fixed){
    restorePos();
    head.setAttribute('tabindex','0');
    head.setAttribute('role','group');
    head.setAttribute('aria-label','实时便签（方向键移动位置，Shift 加速）');
    head.addEventListener('keydown',function(e){
      if(e.target.closest('button'))return;
      var d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!d)return;
      e.preventDefault();
      var step=e.shiftKey?48:16;
      var r=wrap.getBoundingClientRect(), w=wrap.offsetWidth||296, h=wrap.offsetHeight||180;
      var x=Math.round(Math.max(8,Math.min(Math.max(8,window.innerWidth-w-8),r.left+d[0]*step)));
      var y=Math.round(Math.max(8,Math.min(Math.max(8,window.innerHeight-h-8),r.top+d[1]*step)));
      wrap.style.left=x+'px';wrap.style.top=y+'px';wrap.style.right='auto';wrap.style.bottom='auto';
      savePos();
    });
    var drag=null;
    head.addEventListener('pointerdown',function(e){
      if(e.target.closest('button')||(e.button!==undefined&&e.button!==0))return;
      var r=wrap.getBoundingClientRect();
      drag={dx:e.clientX-r.left,dy:e.clientY-r.top,sx:e.clientX,sy:e.clientY,left:r.left,top:r.top,moved:false};
      if(head.setPointerCapture){try{head.setPointerCapture(e.pointerId)}catch(err){}}
      e.preventDefault();
    });
    head.addEventListener('pointermove',function(e){
      if(!drag)return;
      if(!drag.moved){
        if(Math.abs(e.clientX-drag.sx)+Math.abs(e.clientY-drag.sy)<=4)return;
        drag.moved=true;
        wrap.classList.add('dragging');
        wrap.style.left=Math.round(drag.left)+'px';wrap.style.top=Math.round(drag.top)+'px';
        wrap.style.right='auto';wrap.style.bottom='auto';
      }
      var w=wrap.offsetWidth||296,h=wrap.offsetHeight||180;
      var x=Math.round(Math.max(8,Math.min(Math.max(8,window.innerWidth-w-8),e.clientX-drag.dx)));
      var y=Math.round(Math.max(8,Math.min(Math.max(8,window.innerHeight-h-8),e.clientY-drag.dy)));
      wrap.style.left=x+'px';wrap.style.top=y+'px';
    });
    function endDrag(){
      if(!drag)return;
      var moved=drag.moved;drag=null;
      wrap.classList.remove('dragging');
      if(!moved){setCollapsed(!collapsed,true);return}
      clamp();savePos();
    }
    head.addEventListener('pointerup',endDrag);
    head.addEventListener('pointercancel',endDrag);
    window.addEventListener('resize',function(){if(fixed&&!collapsed&&stickyOpenForNarrow())setCollapsed(true,true);clamp()});
  }
  return {
    el:wrap,
    update:function(d){
      d=d||{};
      if(d.title){titleRaw=d.title;applyTitle()}
      updateRows(d.rows);
      updateCurve(d.curve);
      if(typeof d.methods!=='undefined')updateMethods(d.methods);
      if(fixed&&collapsed)clamp();
    },
    collapse:function(v){setCollapsed(typeof v==='undefined'?!collapsed:!!v,true);return collapsed},
    isCollapsed:function(){return collapsed},
    rowCount:function(){return rowCount}
  };
}
window.LabLiveNotes={version:'1.1.0',mount:mount};
})();
