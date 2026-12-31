(function(){
  'use strict';
  var MANIFEST=window.LAB_MANIFEST||{version:'0.0.0',counts:{}};
  var VERSION=MANIFEST.version||'0.0.0';
  var KEYS=Object.freeze({
    notebook:'wb-lab-notebook-v1',
    base:'wb-lab-base-v1',
    recent:'wb-lab-palette-recent-v1',
    predict:'labPredict:',
    visits:'wb-lab-v2-visits',
    meta:'wb-lab-v2-meta',
    problemHistory:'wb-lab-problem-history-v1',
    compositions:'wb-lab-compositions-v1'
  });
  var listeners={};
  var resolvers=[];
  var readyPromise=new Promise(function(resolve){resolvers.push(resolve)});
  function on(type,fn){ if(typeof fn!=='function') return; (listeners[type]||(listeners[type]=[])).push(fn); }
  function off(type,fn){ var a=listeners[type]; if(!a) return; listeners[type]=a.filter(function(x){return x!==fn}); }
  function emit(type,detail){ (listeners[type]||[]).slice().forEach(function(fn){ try{fn(detail)}catch(e){} }); }
  var ESC_MAP={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'};
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return ESC_MAP[c]; }); }
  function pageFile(){ var f=location.pathname.split('/').pop()||''; try{ return decodeURIComponent(f); }catch(e){ return f; } }
  function rawGet(key){ try{ return localStorage.getItem(key); }catch(e){ return null; } }
  function rawSet(key,val){ try{ localStorage.setItem(key,val); return true; }catch(e){ return false; } }
  function rawRemove(key){ try{ localStorage.removeItem(key); }catch(e){} }
  function parseJson(text,fallback){ try{ var v=JSON.parse(text); return v==null?fallback:v; }catch(e){ return fallback; } }
  function allPredictionKeys(){
    var keys=[];
    try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf(KEYS.predict)===0) keys.push(k); } }catch(e){}
    return keys;
  }
  var Store=(function(){
    function getList(name){ var v=parseJson(rawGet(KEYS[name]),[]); return Array.isArray(v)?v:[]; }
    function setList(name,list){
      var ok=rawSet(KEYS[name],JSON.stringify(list||[]));
      emit('store:change',{key:name});
      return ok;
    }
    function getText(name){ var v=rawGet(KEYS[name]); return v==null?'':v; }
    function setText(name,val){
      var ok=rawSet(KEYS[name],String(val));
      emit('store:change',{key:name});
      return ok;
    }
    function remove(name){ rawRemove(KEYS[name]); emit('store:change',{key:name}); }
    function predictions(){
      var out={};
      allPredictionKeys().forEach(function(k){ var v=parseJson(rawGet(k),null); if(v&&typeof v==='object') out[k]=v; });
      return out;
    }
    function stats(){
      var notebook=getList('notebook'), pred=predictions(), keys=Object.keys(pred);
      var revealed=keys.filter(function(k){ return pred[k]&&pred[k].revealed; }).length;
      return {
        notebook:notebook.length,
        predictions:keys.length,
        revealed:revealed,
        visits:getList('visits').length,
        recent:getList('recent').length,
        compositions:getList('compositions').length,
        base:getText('base')==='soviet'?'soviet':'coldlight'
      };
    }
    function snapshot(){
      return {
        schema:'lab-v2-store',
        version:VERSION,
        exportedAt:new Date().toISOString(),
        base:stats().base,
        notebook:getList('notebook'),
        compositions:getList('compositions'),
        recent:getList('recent'),
        visits:getList('visits'),
        predictions:predictions()
      };
    }
    function downloadSnapshot(){
      var blob=new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json;charset=utf-8'});
      var a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download='高中虚拟演示-学习数据.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function(){ URL.revokeObjectURL(a.href); },1000);
      return true;
    }
    function cleanList(arr,max){ return (Array.isArray(arr)?arr:[]).filter(function(x){return x!=null}).slice(0,max); }
    function importSnapshot(data){
      if(!data||typeof data!=='object'||data.schema!=='lab-v2-store') throw new Error('文件不是演示 V2 学习数据');
      var notebook=cleanList(data.notebook,100).filter(function(x){return typeof x==='object';}).map(function(x){
        return {time:String(x.time||''),lab:String(x.lab||''),experiment:String(x.experiment||''),summary:String(x.summary||'')};
      });
      var recent=cleanList(data.recent,40).filter(function(x){return typeof x==='string';});
      var visits=cleanList(data.visits,10).filter(function(x){return x&&typeof x==='object'&&typeof x.file==='string';});
      var compositions=cleanList(data.compositions,30).filter(function(x){return x&&typeof x==='object'&&typeof x.name==='string';}).map(function(x){
        return {
          id:String(x.id||''), name:String(x.name||'').slice(0,40), note:String(x.note||'').slice(0,200), updatedAt:String(x.updatedAt||''),
          items:(Array.isArray(x.items)?x.items:[]).slice(0,40).filter(function(i){return i&&typeof i.id==='string';}).map(function(i){return {id:String(i.id).slice(0,24),note:String(i.note||'').slice(0,120),done:!!i.done};})
        };
      }).filter(function(x){return x.id;});
      setList('notebook',notebook);
      setList('compositions',compositions);
      setList('recent',recent);
      setList('visits',visits);
      allPredictionKeys().forEach(function(k){ rawRemove(k); });
      var preds=data.predictions&&typeof data.predictions==='object'?data.predictions:{};
      Object.keys(preds).forEach(function(k){
        if(k.indexOf(KEYS.predict)!==0) return;
        var v=preds[k];
        if(!v||typeof v!=='object'||typeof v.choice!=='number'||v.choice<0||v.choice>3) return;
        rawSet(k,JSON.stringify({choice:v.choice,revealed:!!v.revealed}));
      });
      var base=data.base==='soviet'?'soviet':'coldlight';
      rawSet(KEYS.base,base);
      rawSet(KEYS.meta,JSON.stringify({schema:'workbench/lab-v2-meta',version:VERSION,importedAt:new Date().toISOString()}));
      if(window.LabBase&&window.LabBase.set){ try{ window.LabBase.set(base); }catch(e){} }
      var st=stats();
      emit('store:change',{key:'import'});
      emit('store:imported',st);
      return st;
    }
    function importFile(file){
      return new Promise(function(resolve,reject){
        if(!file) return reject(new Error('未选择文件'));
        var reader=new FileReader();
        reader.onload=function(){ try{ resolve(importSnapshot(JSON.parse(String(reader.result||'')))); }catch(e){ reject(e); } };
        reader.onerror=function(){ reject(new Error('读取文件失败')); };
        reader.readAsText(file,'utf-8');
      });
    }
    return {keys:KEYS,getList:getList,setList:setList,getText:getText,setText:setText,remove:remove,predictions:predictions,stats:stats,snapshot:snapshot,downloadSnapshot:downloadSnapshot,importSnapshot:importSnapshot,importFile:importFile};
  })();
  var modules={};
  function registerModule(id,desc){
    id=String(id||'').toLowerCase();
    if(!id) return null;
    var meta={id:id,title:(desc&&desc.title)||id,api:(desc&&desc.api)||null,version:VERSION,order:(desc&&desc.order)||0};
    modules[id]=meta;
    emit('module:registered',meta);
    return meta;
  }
  var MODULE_DEFS=[
      ['tools','实验工具','LabTools'],
      ['notebook','实验记录本','LabNotebook'],
      ['theme','双基底主题','LabBase'],
      ['palette','命令面板','LabPalette'],
      ['info','实验信息模块','LabInfo'],
      ['coach','实验教练与流程','LabCoach'],
      ['catalog','实验目录与实验卡','ExpCatalog'],
      ['compose','我的实验组合与学习单','LabCompose'],
      ['model-lab','模型与晶体显隐','ModelLab'],
      ['model-reaction','反应组合微观','ModelReaction'],
      ['model-builder','拼分子工坊','ModelBuilder'],
      ['model-periodic','元素周期表','ModelPeriodic'],
      ['model-compare','多维对比模型','ModelCompare'],
      ['phy-projectile','平抛运动','PhyProjectile'],
      ['phy-pendulum','单摆测重力加速度','PhyPendulum'],
      ['phy-equilibrium','共点力动态平衡','PhyEquilibrium'],
      ['phy-circuit','电路欧姆定律','PhyCircuit'],
      ['phy-problem','题图转模拟器','PhyProblem'],
      ['chem-prep','溶液配制','ChemPrep'],
      ['chem-titration','中和滴定','ChemTitration'],
      ['chem-balance','配平天平','ChemBalance'],
      ['chem-limit','限量反应演示','ChemLimit'],
      ['bio-tabs','生物实验页签','BioTabs'],
      ['bio-microscope','高倍显微镜','BioMicroscope'],
      ['bio-plasmolysis','质壁分离与复原','BioPlasmolysis'],
      ['bio-respiration','酵母菌细胞呼吸','BioRespiration'],
      ['bio-transport','跨膜运输实验台','BioTransport'],
  ['bio-blood','血型与输血相容性','BioBlood'],
      ['bio-pigments','色素提取与分离','BioPigments'],
      ['phy-exam','教材核心实验台·物理','PhyExam'],
      ['chem-exam','教材核心实验台·化学','ChemExam'],
      ['bio-exam','教材核心实验台·生物','BioExam'],
      ['math-lab','数学演示','MathLab'],
      ['demo-player','全量分步演示','DemoPlayer'],
      ['fulllab','演示实验室 · 2.5D 自由实验台','FullLab']
    ];
  function discoverModules(){
    MODULE_DEFS.forEach(function(d,i){ if(window[d[2]] && !modules[d[0]]) registerModule(d[0],{title:d[1],api:window[d[2]],order:i+1}); });
  }
  function catalogModules(){
    return MODULE_DEFS.map(function(d,i){ return {id:d[0],title:d[1],apiName:d[2],order:i+1,present:!!window[d[2]]}; });
  }
  function listModules(){
    return Object.keys(modules).map(function(k){return modules[k]}).sort(function(a,b){ return (a.order||0)-(b.order||0)||a.id.localeCompare(b.id); });
  }
  function recordVisit(){
    var file=pageFile();
    if(!file) return;
    var list=Store.getList('visits').filter(function(v){ return v&&typeof v==='object'&&v.file!==file; });
    var h1=document.querySelector('h1'), sub=document.querySelector('.page-head .sub, .v2-hero .sub');
    list.unshift({
      file:file,
      title:h1?h1.textContent.trim():document.title,
      sub:sub?sub.textContent.trim().slice(0,88):'',
      time:new Date().toISOString()
    });
    Store.setList('visits',list.slice(0,10));
  }
  function countText(){
    var c=MANIFEST.counts||{};
    return {
      experiments:c.experiments||0,
      interactiveLabs:c.interactiveLabs||0,
      infoModules:c.infoModules||0,
      models:c.models||0,
      mathModules:c.mathModules||0,
      reactions:c.reactions||0,
      elements:c.elements||0,
      bySubject:c.bySubject||{},
      modelGroups:c.modelGroups||{},
      demo:c.demo||{}
    };
  }
  function enhanceTopbar(){
    var brand=document.querySelector('.top .brand');
    if(brand && !brand.querySelector('.v2-tag')){
      var tag=document.createElement('span');
      tag.className='v2-tag';
      tag.textContent='V2';
      tag.title='高中虚拟演示 V2 · 统一内核';
      brand.appendChild(tag);
    }
    var file=pageFile();
    Array.prototype.forEach.call(document.querySelectorAll('nav.tabs a'),function(a){
      var href=a.getAttribute('href')||'';
      var target=href.split('#')[0];
      try{ target=decodeURIComponent(target); }catch(e){}
      if(target===file){ a.classList.add('on'); a.setAttribute('aria-current','page'); }
      else a.removeAttribute('aria-current');
    });
  }
  function baseName(base){
    if(window.LabBase&&window.LabBase.names&&window.LabBase.names[base]) return window.LabBase.names[base];
    return base==='soviet'?'苏维埃波':'轨道控制';
  }
  function renderStoreStats(){
    var host=document.getElementById('v2StoreStats');
    if(!host) return;
    var st=Store.stats();
    host.innerHTML='<span>记录本 <b>'+st.notebook+'</b> 条</span><span>预测 <b>'+st.predictions+'</b> · 已揭晓 <b>'+st.revealed+'</b></span><span>实验组合 <b>'+st.compositions+'</b> 个</span><span>基底 <b>'+esc(baseName(st.base))+'</b></span>';
  }
  function setStoreMsg(text){ var el=document.getElementById('v2StoreMsg'); if(el) el.textContent=text||''; }
  function enhanceNotebook(){
    var drawer=document.getElementById('nbDrawer');
    if(!drawer) return;
    if(!document.getElementById('v2StoreTools')){
      var box=document.createElement('div');
      box.id='v2StoreTools';
      box.className='v2-drawer-tools';
      box.innerHTML='<div class="v2-drawer-title"><b>V2 数据层</b><span>本机存储 · 可导出迁移</span></div>'+
        '<div id="v2StoreStats" class="v2-store-stats"></div>'+
        '<div class="row v2-store-actions"><button type="button" class="btn small" id="v2ExportJson">导出学习数据 JSON</button>'+
        '<label class="btn small v2-file-btn" for="v2ImportJson">导入 JSON</label>'+
        '<input type="file" id="v2ImportJson" accept="application/json,.json" hidden></div>'+
        '<p class="note v2-store-msg" id="v2StoreMsg" role="status"></p>';
      var row=drawer.querySelector('.row');
      if(row&&row.parentNode) row.parentNode.insertBefore(box,row);
      else drawer.appendChild(box);
    }
    var exportBtn=document.getElementById('v2ExportJson');
    if(exportBtn) exportBtn.addEventListener('click',function(){
      Store.downloadSnapshot();
      setStoreMsg('已导出学习数据 JSON：含记录本、预测、最近访问、实验组合与设计基底。');
    });
    var input=document.getElementById('v2ImportJson');
    if(input) input.addEventListener('change',function(){
      var file=input.files&&input.files[0];
      if(!file) return;
      Store.importFile(file).then(function(st){
        if(window.LabNotebook&&window.LabNotebook.render) window.LabNotebook.render();
        renderStoreStats();
        setStoreMsg('导入完成：记录本 '+st.notebook+' 条，实验组合 '+st.compositions+' 个，预测 '+st.predictions+' 条，已揭晓 '+st.revealed+' 条。');
        input.value='';
      }).catch(function(err){
        setStoreMsg('导入失败：'+(err&&err.message?err.message:'文件格式不支持'));
        input.value='';
      });
    });
    renderStoreStats();
  }
  function enhanceLabStrip(){
    var view=document.querySelector('.view.on');
    if(!view||!document.getElementById('examDrawer')) return;
    var head=view.querySelector('.page-head');
    if(!head||document.getElementById('v2InfoStrip')) return;
    var blocks=window.LabInfo&&window.LabInfo.blocks?window.LabInfo.blocks:[];
    var items=blocks.map(function(b){ return [b.id,b.label]; });
    if(!items.length) items=[['purpose','实验目的'],['object','实验对象'],['equip','器材药品'],['formula','公式·方程式'],['essence','实验本质'],['extension','拓展延伸'],['points','考点落点'],['traps','易错提醒'],['basis','科学依据']];
    items=items.concat([['steps','标准流程']]);
    var strip=document.createElement('div');
    strip.id='v2InfoStrip';
    strip.className='v2-info-strip';
    strip.setAttribute('aria-label','实验信息模块');
    strip.innerHTML='<div class="v2-info-head"><span class="v2-tag">V2</span><div><b id="v2InfoTitle">实验信息</b><small>模块化信息块 · 单块可复制 · 深链直达</small></div></div>'+
      '<div class="v2-info-chips" role="group" aria-label="打开实验信息模块">'+
      items.map(function(t){ return '<button type="button" class="v2-info-chip" data-v2-info="'+esc(t[0])+'" aria-controls="examDrawer" aria-pressed="false">'+esc(t[1])+'</button>'; }).join('')+
      '</div>';
    head.parentNode.insertBefore(strip,head.nextSibling);
    var chips=strip.querySelectorAll('.v2-info-chip');
    function syncActive(id){
      var opened=document.getElementById('examDrawer')&&document.getElementById('examDrawer').classList.contains('open');
      Array.prototype.forEach.call(chips,function(c){
        var on=opened&&c.dataset.v2Info===id;
        c.classList.toggle('on',on);
        c.setAttribute('aria-pressed',on?'true':'false');
      });
    }
    function syncTitle(){
      var title=document.getElementById('v2InfoTitle');
      if(!title||!window.LabCoach) return;
      try{
        var key=window.LabCoach.getActiveKey?window.LabCoach.getActiveKey():'';
        var data=key&&window.LabCoach.examData?window.LabCoach.examData(key):null;
        title.textContent=data&&data.title?data.title:'实验信息';
      }catch(e){}
    }
    Array.prototype.forEach.call(chips,function(c){
      c.addEventListener('click',function(){
        var id=c.dataset.v2Info;
        if(window.LabCoach&&window.LabCoach.openExam) window.LabCoach.openExam(id);
        setTimeout(function(){ syncTitle(); syncActive(id); },0);
      });
    });
    document.addEventListener('lab-info-open',function(e){ if(e.detail&&e.detail.blockId) setTimeout(function(){ syncActive(e.detail.blockId); },0); });
    window.addEventListener('bio-tab-change',function(){ setTimeout(syncTitle,0); });
    document.addEventListener('click',function(e){
      if(e.target.closest&&e.target.closest('#examTabs .exam-tab')){ var b=e.target.closest('.exam-tab'); syncActive(b.dataset.et); }
      if(e.target.closest&&e.target.closest('.subtab')){ setTimeout(syncTitle,50); }
    },true);
    var drawer=document.getElementById('examDrawer');
    if(drawer&&window.MutationObserver){
      var mo=new MutationObserver(function(){
        if(!drawer.classList.contains('open')) Array.prototype.forEach.call(chips,function(c){ c.classList.remove('on'); c.setAttribute('aria-pressed','false'); });
      });
      mo.observe(drawer,{attributes:true,attributeFilter:['class']});
    }
    var initialTab=document.querySelector('#examTabs .exam-tab.on');
    if(initialTab&&drawer&&drawer.classList.contains('open')) syncActive(initialTab.dataset.et||'purpose');
    syncTitle();
    setTimeout(syncTitle,180);
  }
  function enhancePageStrip(kind){
    var view=document.getElementById('view-'+kind);
    if(!view||document.getElementById('v2PageStrip')) return;
    var head=view.querySelector('.page-head');
    if(!head) return;
    var c=countText();
    var html='';
    if(kind==='catalog'){
      html='<span class="v2-tag">V2</span><div class="v2-page-strip-text"><b>离线实验库</b><span>实验卡 '+c.experiments+' · 交互演示 '+c.interactiveLabs+' · 信息模块 '+c.infoModules+' · 器材药品库</span></div>'+
        '<div class="v2-page-strip-chips"><span>物理 '+(c.bySubject.WL||0)+'</span><span>化学 '+(c.bySubject.HX||0)+'</span><span>生物 '+(c.bySubject.SW||0)+'</span></div>';
    }else if(kind==='model'){
      html='<span class="v2-tag">V2</span><div class="v2-page-strip-text"><b>结构 · 场 · 反应一体化模型页</b><span>模型 '+c.models+' · 反应组合 '+c.reactions+' · 元素周期表 '+c.elements+' 元素 · 化学 / 生物 / 物理同页</span></div>'+
        '<div class="v2-page-strip-chips"><span>化学 '+(c.modelGroups.chem||0)+'</span><span>生物 '+(c.modelGroups.bio||0)+'</span><span>物理 '+(c.modelGroups.phys||0)+'</span></div>';
    }else if(kind==='demo'){
      var dc=c.demo||{};
      html='<span class="v2-tag">V2</span><div class="v2-page-strip-text"><b>全量分步演示播放器</b><span>实验卡 '+c.experiments+' · 分步演示 '+(dc.labs||c.experiments)+' · 场景 '+(dc.scenes||0)+' · 细节放大 '+(dc.details||0)+' 处 · 专属交互 '+c.interactiveLabs+'</span></div>'+
        '<div class="v2-page-strip-chips"><span>物理 '+(c.bySubject.WL||0)+'</span><span>化学 '+(c.bySubject.HX||0)+'</span><span>生物 '+(c.bySubject.SW||0)+'</span></div>';
    }else if(kind==='math'){
      var n=c.mathModules||0;
      var sciV=(window.LabSci&&window.LabSci.version)?String(window.LabSci.version).split('.').slice(0,2).join('.'):'—';
      html='<span class="v2-tag">V2</span><div class="v2-page-strip-text"><b>数学 '+n+' 模块</b><span>可调参数 · 画布拖动 · 自动演示 · 轮播</span></div>'+
        '<div class="v2-page-strip-chips"><span>数学 '+n+'</span><span>LabSci '+esc(sciV)+'</span><span>双基底外壳</span></div>';
    }
    if(!html) return;
    var strip=document.createElement('div');
    strip.id='v2PageStrip';
    strip.className='v2-page-strip';
    strip.innerHTML=html;
    head.parentNode.insertBefore(strip,head.nextSibling);
  }
  function formatVisitTime(iso){
    var d=new Date(iso);
    if(isNaN(d.getTime())) return '';
    function pad(n){ return (n<10?'0':'')+n; }
    return pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes());
  }
  function renderPortalRecent(){
    var host=document.getElementById('v2Recent');
    if(!host) return;
    var visits=Store.getList('visits').filter(function(v){ return v&&typeof v==='object'&&v.file; });
    if(!visits.length){ host.innerHTML='<p class="v2-empty">从任一演示或模型页开始后，这里会记录最近访问。</p>'; return; }
    host.innerHTML='<ol class="v2-recent-list">'+visits.slice(0,6).map(function(v){
      var current=v.file===pageFile();
      return '<li class="v2-recent-item'+(current?' current':'')+'"><a href="'+esc(v.file)+'"'+(current?' aria-current="page"':'')+'><span class="v2-recent-title">'+esc(v.title||v.file)+'</span><span class="v2-recent-sub">'+esc(v.sub||v.file)+'</span></a><span class="v2-recent-meta">'+(current?'当前页':esc(formatVisitTime(v.time)))+'</span></li>';
    }).join('')+'</ol>';
  }
  function renderPortalStudy(){
    var host=document.getElementById('v2StudyStats');
    if(!host) return;
    var st=Store.stats();
    var pct=st.predictions?Math.round(st.revealed/st.predictions*100):0;
    host.innerHTML='<div class="v2-study-grid">'+
      '<div class="v2-study-cell"><span>实验记录</span><b>'+st.notebook+'</b><small>条已保存记录</small></div>'+
      '<div class="v2-study-cell"><span>先预测</span><b>'+st.predictions+'</b><small>已揭晓 '+st.revealed+' 条</small></div>'+
      '<div class="v2-study-cell"><span>访问足迹</span><b>'+st.visits+'</b><small>个最近页面</small></div>'+
      '</div>'+
      '<div class="v2-progress-row"><span>预测揭晓进度</span><b>'+pct+'%</b></div>'+
      '<div class="v2-progress" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+pct+'%"></i></div>'+
      '<p class="v2-muted v2-study-note">数据仅保存在本机浏览器，可导出 JSON 迁移到另一台电脑；不会自动上传。</p>';
  }
  function refreshPortal(){
    if(!document.getElementById('view-portal')) return;
    var c=countText();
    var kpi=document.getElementById('v2PortalStats');
    if(kpi){
      var items=[
        ['实验卡',c.experiments,'物理 '+(c.bySubject.WL||0)+' · 化学 '+(c.bySubject.HX||0)+' · 生物 '+(c.bySubject.SW||0)],
        ['交互演示',c.interactiveLabs,'专属交互 '+(c.interactiveLabs)+' · 全量分步 '+((c.demo&&c.demo.labs)||c.experiments)],
        ['数学模块',c.mathModules||0,'函数 · 三角 · 向量 · 圆锥曲线 · 数列 · 导数 · 概率统计 · 立体几何'],
        ['结构模型',c.models,'化学 '+(c.modelGroups.chem||0)+' · 生物 '+(c.modelGroups.bio||0)+' · 物理 '+(c.modelGroups.phys||0)],
        ['反应组合',c.reactions,'断键成键 · 电子转移 · 电荷偏移'],
        ['元素周期表',c.elements,'Bohr 结构 · 常见化合物与反应'],
        ['信息模块',c.infoModules,'每块独立渲染 · 可复制 · 可深链']
      ];
      kpi.innerHTML=items.map(function(it){ return '<div class="v2-kpi"><span>'+esc(it[0])+'</span><b>'+esc(it[1])+'</b><small>'+esc(it[2])+'</small></div>'; }).join('');
    }
    var mc=document.getElementById('v2PortalModuleCount');
    if(mc) mc.textContent='V2 内核 · 全站 '+catalogModules().length+' 个模块 · 本页 '+listModules().length+' 个核心模块已接入';
    var dn=document.getElementById('v2PortalDemoNote');
    if(dn) dn.textContent=((c.demo&&c.demo.labs)||c.experiments)+' 个物理 / 化学 / 生物实验全量覆盖 · 分步连续演示';
    renderPortalRecent();
    renderPortalStudy();
  }
  function enhancePortal(){
    if(!document.getElementById('view-portal')) return;
    refreshPortal();
    var exportBtn=document.getElementById('v2PortalExport');
    if(exportBtn) exportBtn.addEventListener('click',function(){
      Store.downloadSnapshot();
      var msg=document.getElementById('v2PortalMsg');
      if(msg) msg.textContent='已导出学习数据 JSON。';
    });
    var nbBtn=document.getElementById('v2PortalOpenNb');
    if(nbBtn) nbBtn.addEventListener('click',function(){ var t=document.getElementById('nbToggle'); if(t) t.click(); });
    var palBtn=document.getElementById('v2PortalPalette');
    if(palBtn) palBtn.addEventListener('click',function(){ if(window.LabPalette&&window.LabPalette.open) window.LabPalette.open(); });
  }
  function registerV2Commands(){
    if(!window.LabPalette||!window.LabPalette.register) return;
    var cmds=[
      {id:'v2:theme',cat:'v2',catLabel:'V2 命令',badge:'基',title:'切换设计基底：轨道控制 / 苏维埃波',sub:'V2 主题服务 · 全站双基底同步',exact:['基底','theme','轨道控制','苏维埃波'],hay:'切换 设计基底 轨道控制 苏维埃波 主题 v2',run:function(){ if(window.LabBase) window.LabBase.set(window.LabBase.get()==='soviet'?'coldlight':'soviet'); }},
      {id:'v2:notebook',cat:'v2',catLabel:'V2 命令',badge:'本',title:'打开实验记录本',sub:'查看记录 · 导出 CSV / JSON · 导入学习数据',exact:['记录本','notebook'],hay:'打开 实验记录本 导出 导入 学习数据 v2',run:function(){ var t=document.getElementById('nbToggle'); if(t) t.click(); }},
      {id:'v2:export',cat:'v2',catLabel:'V2 命令',badge:'数',title:'导出本机学习数据 JSON',sub:'记录本 · 预测 · 访问足迹 · 设计基底',exact:['导出','export','json','学习数据'],hay:'导出 本机 学习数据 JSON 备份 迁移 v2',run:function(){ Store.downloadSnapshot(); }}
    ];
    if(window.LabInfo&&window.LabInfo.blocks&&window.LabCoach&&document.getElementById('examDrawer')){
      window.LabInfo.blocks.forEach(function(b){
        cmds.push({id:'v2:info:'+b.id,cat:'v2',catLabel:'实验信息',badge:'信',title:'打开实验信息：'+b.label,sub:'当前实验 · 模块化信息块',exact:[b.label,b.id,'实验信息'],hay:['打开 实验信息 模块',b.label,b.title||'',b.id].join(' '),run:function(){ window.LabCoach.openExam(b.id); }});
      });
      cmds.push({id:'v2:info:steps',cat:'v2',catLabel:'实验信息',badge:'流',title:'打开标准操作流程',sub:'当前实验 · 分步标准操作与易错点',exact:['标准流程','步骤','steps'],hay:'打开 标准 操作 流程 步骤 易错 实验信息 v2',run:function(){ window.LabCoach.openExam('steps'); }});
    }
    window.LabPalette.register(cmds);
  }
  function bindRefresh(){
    on('store:change',function(){ renderStoreStats(); if(document.getElementById('view-portal')) refreshPortal(); });
    window.addEventListener('lab-base-change',function(){ renderStoreStats(); });
  }
  var booted=false;
  function boot(){
    if(booted) return;
    booted=true;
    document.documentElement.setAttribute('data-v2',VERSION);
    if(document.body) document.body.classList.add('lab-v2');
    discoverModules();
    recordVisit();
    enhanceTopbar();
    enhanceNotebook();
    enhanceLabStrip();
    enhancePageStrip('catalog');
    enhancePageStrip('model');
    enhancePageStrip('demo');
    enhancePageStrip('math');
    enhancePortal();
    registerV2Commands();
    bindRefresh();
    emit('v2:ready',{version:VERSION,modules:listModules().length});
    resolvers.forEach(function(fn){ try{fn(window.LabV2)}catch(e){} });
  }
  var LabV2={
    version:VERSION,
    manifest:MANIFEST,
    ready:readyPromise,
    bus:{on:on,off:off,emit:emit},
    store:Store,
    registerModule:registerModule,
    getModule:function(id){ return modules[id]||null; },
    listModules:listModules,
    catalogModules:catalogModules,
    refreshPortal:refreshPortal,
    _boot:boot
  };
  window.LabV2=LabV2;
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot);
  else setTimeout(boot,0);
})();