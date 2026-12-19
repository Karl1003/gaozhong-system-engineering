/* 模型页 · 元素周期表视图（离线自包含；数据见 periodic-data.js） */
(function(){
  'use strict';
  var DATA=window.PERIODIC_TABLE;
  if(!DATA) return;
  var root=null, searchEl=null, focusEl=null, catsEl=null, legendEl=null, gridEl=null, detailEl=null, countEl=null;
  var state={ q:'', cat:'all', focusOnly:false, z:0 };
  var SHELL_NAMES=['K','L','M','N','O','P','Q'];
  var MODEL_OF={'H₂O':'h2o','CO₂':'co2','CH₄':'ch4','NH₃':'nh3','SO₂':'so2','NaCl':'nacl'};
  var QUICK=['H','C','N','O','Na','Mg','Al','Si','Cl','Fe','Cu','Ag'];
  var RX_OF_EQ={
    '2H₂ + O₂ = 2H₂O':'h2o',
    '2H₂O₂ = 2H₂O + O₂↑':'h2o2',
    'Fe + CuSO₄ = FeSO₄ + Cu':'fecu',
    'Zn + 2HCl = ZnCl₂ + H₂↑':'znhcl',
    '2Na + 2H₂O = 2NaOH + H₂↑':'nah2o',
    '2SO₂ + O₂ ⇌ 2SO₃':'so2o2',
    'Cl₂ + 2NaOH = NaCl + NaClO + H₂O':'cl2naoh',
    'C + O₂ = CO₂':'carbon',
    'HCl + NaOH = NaCl + H₂O':'neutral'
  };
  var byZ={}, byS={};
  DATA.elements.forEach(function(e){ byZ[e.z]=e; byS[e.s]=e; });
  var catMap={};
  DATA.categories.forEach(function(c){ catMap[c.id]=c; });
  function catOf(e){ return catMap[e.c] || { label:e.c, color:'#5b93ff' }; }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function $(sel){ return document.querySelector(sel); }
  function modelForSpecies(sp){
    if(sp.f==='C') return /金刚石/.test(sp.n)?'diamond':'';
    return MODEL_OF[sp.f] || '';
  }
  function bohrSvg(e){
    var sh=e.sh||[], n=sh.length, size=176, c=88, r0=29, rMax=80;
    var step=n>1?Math.min(12,(rMax-r0)/(n-1)):0;
    var label=e.n+' 原子结构示意图：'+sh.map(function(x,i){ return '第'+(i+1)+'层 '+x+' 个电子'; }).join('，');
    var s='<svg viewBox="0 0 176 176" width="168" height="168" role="img" aria-label="'+esc(label)+'">';
    s+='<circle cx="88" cy="88" r="16" fill="#1b2430" stroke="#e0a84f" stroke-width="1.6"/>';
    s+='<text x="88" y="92" text-anchor="middle" font-size="11" font-weight="700" fill="#ffd79a" font-family="Consolas,monospace">+'+e.z+'</text>';
    for(var i=n-1;i>=0;i--){
      var r=r0+step*i;
      s+='<circle cx="88" cy="88" r="'+r.toFixed(1)+'" fill="none" stroke="#2a3644" stroke-width="1"/>';
      var cnt=sh[i], dr=cnt>20?1.5:(cnt>14?1.8:2.3);
      for(var j=0;j<cnt;j++){
        var a=-Math.PI/2 + j*2*Math.PI/cnt + (i%2?Math.PI/cnt:0);
        var x=88+r*Math.cos(a), y=88+r*Math.sin(a);
        s+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+dr+'" fill="#7fb7ff"/>';
      }
    }
    s+='</svg>';
    return s;
  }
  function applyFilter(){
    var q=(state.q||'').trim().toLowerCase();
    var hit=new Set();
    DATA.elements.forEach(function(e){
      if(state.cat!=='all' && e.c!==state.cat) return;
      if(state.focusOnly && !e.f) return;
      if(q){
        var cat=catOf(e).label;
        var hay=[e.s,e.n,String(e.z),e.gl,cat,e.cf,(e.v||[]).join(' '),(e.sh||[]).join(',')].join(' ').toLowerCase();
        if(hay.indexOf(q)<0){
          var spHit=(e.sp||[]).some(function(s){ return (s.f+' '+s.n+' '+s.c+' '+(s.so||'')).toLowerCase().indexOf(q)>=0; });
          var eqHit=(e.eq||[]).some(function(x){ return (x.e+' '+(x.io||'')).toLowerCase().indexOf(q)>=0; });
          if(!spHit && !eqHit) return;
        }
      }
      hit.add(e.z);
    });
    gridEl.querySelectorAll('.pt-cell').forEach(function(b){
      var z=Number(b.dataset.z);
      b.classList.toggle('dim',!hit.has(z));
      b.classList.toggle('hit',!!q && hit.has(z));
      b.classList.toggle('sel',z===state.z);
    });
    countEl.textContent=hit.size+' / '+DATA.elements.length;
  }
  function renderChips(){
    var counts={all:DATA.elements.length}, fcount=0;
    DATA.elements.forEach(function(e){ counts[e.c]=(counts[e.c]||0)+1; if(e.f) fcount++; });
    var html='<button class="model-chip pt-cat'+(state.cat==='all'?' on':'')+'" data-cat="all">全部 <small>'+counts.all+'</small></button>';
    DATA.categories.forEach(function(c){
      if(!counts[c.id]) return;
      html+='<button class="model-chip pt-cat'+(state.cat===c.id?' on':'')+'" data-cat="'+c.id+'">'+esc(c.label)+' <small>'+counts[c.id]+'</small></button>';
    });
    catsEl.innerHTML=html;
    legendEl.innerHTML=DATA.categories.filter(function(c){ return counts[c.id]; }).map(function(c){
      return '<span><i style="background:'+c.color+'"></i>'+esc(c.label)+'</span>';
    }).join('')+'<span><i style="background:#ffd166;border-radius:50%"></i>黄点：高中重点（'+fcount+'）</span>';
  }
  function renderGrid(){
    var html='';
    DATA.elements.forEach(function(e){
      var cat=catOf(e);
      html+='<button type="button" class="pt-cell" data-z="'+e.z+'" style="--c:'+cat.color+';grid-column:'+e.x+';grid-row:'+e.y+'" aria-label="'+esc(e.s+' '+e.n+'，原子序数 '+e.z+'，'+cat.label+(e.f?'，高中重点':''))+'">'
        +'<span class="z">'+e.z+'</span>'+(e.f?'<i class="fd" title="高中重点"></i>':'')
        +'<span class="sym">'+esc(e.s)+'</span><span class="nm">'+esc(e.n)+'</span></button>';
    });
    html+='<div class="pt-series" style="grid-column:1 / span 3;grid-row:9">镧系</div>';
    html+='<div class="pt-series" style="grid-column:1 / span 3;grid-row:10">锕系</div>';
    gridEl.innerHTML=html;
  }
  function renderEmpty(){
    detailEl.innerHTML='<div class="pt-empty">'
      +'<div class="card-head" style="margin:0"><h2 style="margin:0;font-size:17px">元素详情</h2><span class="pill">未选择</span></div>'
      +'<p class="pt-empty-note">点击周期表任意元素，查看原子结构示意图（Bohr 模型）、电子排布、高中重点、常见化合物与反应；重点元素的化合物还可直接跳到对应的三维模型。</p>'
      +'<div class="pt-quick">'+QUICK.map(function(s){ var e=byS[s]; return e?'<button type="button" data-z="'+e.z+'">'+esc(e.s)+' · '+esc(e.n)+'</button>':''; }).join('')+'</div>'
      +'</div>';
  }
  function renderDetail(z){
    var e=byZ[z];
    if(!e){ renderEmpty(); return; }
    var cat=catOf(e);
    var sp=(e.sp||[]).map(function(s){
      var mk=modelForSpecies(s);
      var sol=(s.so && s.so!=='—') ? '<i>溶解性：'+esc(s.so)+'</i>' : '';
      return '<div class="pt-sp"><div class="pt-sp-top"><b>'+esc(s.f)+'</b><span>'+esc(s.n)+'</span><em>'+esc(s.c)+'</em>'+sol
        +(mk?'<button type="button" class="pt-go" data-model="'+mk+'">看模型 →</button>':'')
        +'</div>'+(s.pi?'<p>'+esc(s.pi)+'</p>':'')+'</div>';
    }).join('');
    var eqs=(e.eq||[]).map(function(x){
      var rk=RX_OF_EQ[x.e]||'';
      var tags=(x.t?'<em>'+esc(x.t)+'</em>':'')+(x.cn?'<em>条件：'+esc(x.cn)+'</em>':'')+(x.me?'<em>'+esc(x.me)+'</em>':'')+(rk?'<button type="button" class="pt-go pt-go-rx" data-rx="'+rk+'">看微观演示 →</button>':'');
      return '<div class="pt-eq"><div class="pt-eq-top"><code>'+esc(x.e)+'</code>'+tags+'</div>'
        +(x.io?'<div class="pt-ionic">离子方程式：'+esc(x.io)+'</div>':'')
        +(x.pi?'<p>'+esc(x.pi)+'</p>':'')+'</div>';
    }).join('');
    var pos='第 '+e.p+' 周期 · '+e.gl+(e.b?' · '+e.b+' 区':'');
    var vals=(e.v&&e.v.length)?e.v.join('、'):'—';
    var shells=(e.sh||[]).map(function(n,i){ return (SHELL_NAMES[i]||('n'+(i+1)))+'层 '+n; }).join(' · ');
    var melt=(e.mc==null?'—':e.mc+' °C'), boil=(e.bc==null?'—':e.bc+' °C');
    var dens=(e.de?e.de+' g/cm³':'—');
    detailEl.innerHTML=''
      +'<div class="pt-dhead"><div class="pt-symbol" style="--c:'+cat.color+'">'+esc(e.s)+'</div>'
      +'<div><h2>'+esc(e.n)+' <span style="font-size:13px;color:var(--muted);font-weight:400">'+esc(e.s)+'</span></h2>'
      +'<div class="meta"><span class="pt-badge" style="--c:'+cat.color+'">'+esc(cat.label)+'</span>Z = '+e.z+' · 相对原子质量 '+esc(e.m)+'<br>'+esc(pos)+'</div></div></div>'
      +(e.su?'<p class="note" style="margin:0 0 8px">'+esc(e.su)+'</p>':'')
      +(e.f && e.hs?'<div class="pt-callout"><b>高中重点</b>'+esc(e.hs)+'</div>':'')
      +'<div class="pt-sub">原子结构 · Atomic structure</div>'
      +'<div class="pt-bohr">'+bohrSvg(e)+'<div class="pt-shells"><b>电子层（由内向外）</b><code>'+esc(shells)+'</code><br><b style="margin-top:6px">电子排布式</b><code>'+esc(e.cf)+'</code></div></div>'
      +'<div class="pt-kv">'
      +'<span>原子序数</span><span>Z = '+e.z+'</span>'
      +'<span>相对原子质量</span><span>'+esc(e.m)+'</span>'
      +'<span>周期表位置</span><span>'+esc(pos)+'</span>'
      +'<span>常见化合价</span><span>'+esc(vals)+'</span>'
      +'<span>常温状态</span><span>'+esc(e.st||'—')+'</span>'
      +'<span>电负性</span><span>'+esc(e.en||'—')+'</span>'
      +'<span>熔点 / 沸点</span><span>'+esc(melt)+' / '+esc(boil)+'</span>'
      +'<span>密度</span><span>'+esc(dens)+'</span>'
      +'<span>发现年份</span><span>'+esc(e.yr||'—')+'</span>'
      +'</div>'
      +'<div class="pt-sub">常见化合物 · Compounds</div>'
      +(sp?'<div class="pt-species">'+sp+'</div>':'<p class="pt-empty-note">非高中重点元素：高中阶段先掌握符号、周期表位置与类别，化合物与反应卡片待补，不编造。</p>')
      +'<div class="pt-sub">常见反应 · Reactions</div>'
      +(eqs?'<div class="pt-eqs">'+eqs+'</div>':'<p class="pt-empty-note">'+(e.f?'该元素高中阶段不要求书写特征反应方程式。':'暂无高中要求的反应卡片。')+'</p>')
      +'<div class="pt-actions"><button type="button" class="btn small" id="ptSave">保存到记录本</button></div>';
    var save=$('#ptSave');
    if(save) save.addEventListener('click',function(){
      if(!window.LabNotebook) return;
      window.LabNotebook.add({lab:'模型 · 元素周期表',experiment:'元素 '+e.s+' '+e.n,summary:'Z='+e.z+'；'+pos+'；排布式 '+e.cf+'；'+(e.sp&&e.sp.length?e.sp.length+' 种常见物质 · '+((e.eq||[]).length)+' 条反应':'非高中重点元素')});
      save.textContent='已保存 ✓'; save.disabled=true; setTimeout(function(){ if(save.isConnected){ save.textContent='保存到记录本'; save.disabled=false; } },1600);
    });
  }
  function select(z,opts){
    if(!byZ[z]) return;
    state.z=z;
    gridEl.querySelectorAll('.pt-cell').forEach(function(b){ b.classList.toggle('sel',Number(b.dataset.z)===z); });
    renderDetail(z);
    if(!opts||!opts.noHash){
      try{ history.replaceState(null,'','#periodic-'+byZ[z].s); }catch(e){}
    }
    if(opts && opts.scroll){
      var r=detailEl.getBoundingClientRect();
      if(r.top>window.innerHeight-160 || r.top<0) detailEl.scrollIntoView({behavior:'smooth',block:'start'});
    }
  }
  function openBySym(sym,opts){
    var e=byS[String(sym||'').trim()];
    if(e){
      state.cat='all';
      if(state.focusOnly) state.focusOnly=false;
      syncToggles(); renderChips(); applyFilter();
      select(e.z,opts);
    }
  }
  function syncToggles(){
    if(focusEl){
      focusEl.classList.toggle('primary',state.focusOnly);
      focusEl.setAttribute('aria-pressed',state.focusOnly?'true':'false');
      focusEl.textContent=(state.focusOnly?'✓ ':'')+'只看高中重点';
    }
  }
  function init(){
    if(detailEl) return;
    root=$('#modelPeriodic');
    if(!root || !DATA) return;
    searchEl=$('#ptSearch'); focusEl=$('#ptFocus'); catsEl=$('#ptCats'); legendEl=$('#ptLegend');
    gridEl=$('#ptGrid'); detailEl=$('#ptDetail'); countEl=$('#ptCount');
    if(!gridEl || !detailEl) return;
    renderChips(); renderGrid(); renderEmpty(); applyFilter();
    if(searchEl) searchEl.addEventListener('input',function(){ state.q=searchEl.value; applyFilter(); });
    if(focusEl) focusEl.addEventListener('click',function(){ state.focusOnly=!state.focusOnly; syncToggles(); applyFilter(); });
    if(catsEl) catsEl.addEventListener('click',function(ev){
      var b=ev.target.closest('.pt-cat'); if(!b) return;
      state.cat=b.dataset.cat || 'all';
      renderChips(); applyFilter();
    });
    if(gridEl) gridEl.addEventListener('click',function(ev){
      var b=ev.target.closest('.pt-cell'); if(b) select(Number(b.dataset.z),{scroll:true});
    });
    if(detailEl) detailEl.addEventListener('click',function(ev){
      var q=ev.target.closest('.pt-quick button');
      if(q){ select(Number(q.dataset.z),{scroll:true}); return; }
      var go=ev.target.closest('.pt-go');
      if(go && go.dataset.model && window.ModelLab && window.ModelLab.openModel){
        window.ModelLab.openModel(go.dataset.model);
      }
      if(go && go.dataset.rx && window.ModelLab && window.ModelLab.openReaction){
        window.ModelLab.openReaction(go.dataset.rx);
      }
    });
    syncToggles();
  }
  window.ModelPeriodic={
    onShow:function(){ init(); if(gridEl) applyFilter(); },
    open:function(sym,opts){
      init();
      if(window.ModelLab && window.ModelLab.setMode) window.ModelLab.setMode('periodic');
      openBySym(sym,opts);
    },
    selectZ:function(z,opts){ init(); select(Number(z),opts); },
    state:state
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();