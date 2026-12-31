(function(){
  'use strict';
  var D=window.FullLabData;
  if(!D) return;
  var $=function(s,r){ return (r||document).querySelector(s); };
  var $$=function(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); };
  var ORDER=['chem','bio','phy'];
  var SUBJ=D.subjects;
  var HUB=window.FullLabChem, BIO=window.FullLabBio, PHY=window.FullLabPhy, ICO=window.FullLabIcons;
  var S={subject:'chem',rooms:{}};
  ORDER.forEach(function(k){ S.rooms[k]=emptyRoom(k); });
  function emptyRoom(k){
    return {zone:SUBJ[k].zones[0].id,ppe:{},bench:[],selected:null,result:null,log:[],seq:0,recipe:null,paramValues:{},tasks:{},wasteLog:[],weighed:false,titration:{v:0}};
  }
  function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function room(){ return S.rooms[S.subject]; }
  function subject(){ return SUBJ[S.subject]; }
  function zoneDef(id){ var zs=subject().zones||[]; for(var i=0;i<zs.length;i++) if(zs[i].id===(id||room().zone)) return zs[i]; return zs[0]; }
  function arr(list,id){ for(var i=0;i<(list||[]).length;i++) if(list[i].id===id) return list[i]; return null; }
  function eqDef(item){ return item?arr(subject().equipment,item.defId):null; }
  function selectedItem(){ var r=room(); for(var i=0;i<r.bench.length;i++) if(r.bench[i].uid===r.selected) return r.bench[i]; return null; }
  function pickItem(test){ var r=room(); for(var i=0;i<r.bench.length;i++) if(test(r.bench[i])){ r.selected=r.bench[i].uid; return r.bench[i]; } return null; }
  function pickVessel(){ var sel=selectedItem(), d=eqDef(sel); if(sel && d && d.kind==='vessel') return sel; return pickItem(function(it){ var x=eqDef(it); return x && x.kind==='vessel' && it.contents.length; }) || pickItem(function(it){ var x=eqDef(it); return x && x.kind==='vessel'; }); }
  function pickSlide(){ var sel=selectedItem(); if(sel && sel.defId==='slide') return sel; return pickItem(function(it){ return it.defId==='slide' && (it.sample||it.stain||it.prepared); }) || pickItem(function(it){ return it.defId==='slide'; }); }
  function pickPetri(){ var sel=selectedItem(); if(sel && sel.defId==='petri') return sel; return pickItem(function(it){ return it.defId==='petri' && (it.medium||it.sample||it.cultured); }) || pickItem(function(it){ return it.defId==='petri'; }); }
  function pickWaste(){ var sel=selectedItem(); if(S.subject==='chem'){ var d=eqDef(sel); if(sel && d && d.kind==='vessel' && sel.contents.length) return sel; return pickItem(function(it){ var x=eqDef(it); return x && x.kind==='vessel' && it.contents.length; }); } if(sel && ((sel.defId==='petri' && sel.cultured) || (sel.defId==='slide' && (sel.sample||sel.stain||sel.prepared)))) return sel; return pickItem(function(it){ return it.defId==='petri' && it.cultured; }) || pickItem(function(it){ return it.defId==='slide' && (it.sample||it.stain||it.prepared); }); }
  function hasDef(id){ return room().bench.some(function(it){ return it.defId===id; }); }
  function clock(){ return new Date().toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'}); }
  function addLog(text,tone,quiet){
    var r=room();
    r.log.unshift({t:clock(),text:text,tone:tone||''});
    if(r.log.length>60) r.log.length=60;
    if(!quiet) renderLog();
  }
  function setHint(text,tone){
    var el=$('#flHint');
    if(!el) return;
    el.textContent=text;
    el.className='fl-stage-hint'+(tone?' tone-'+tone:'');
  }
  function msg(text,tone){ setHint(text,tone); }
  function ppeName(id){ var s=subject(), p=arr(s.ppe,id); return p?p.name:id; }
  function ppeOk(ids){ var p=room().ppe; return ids.every(function(id){ return !!p[id]; }); }
  function ppeMissing(ids){ var p=room().ppe; return ids.filter(function(id){ return !p[id]; }).map(ppeName).join('、'); }
  function requirePpe(ids){
    if(ppeOk(ids)) return true;
    var miss=ppeMissing(ids);
    msg('安全拦截：请先穿戴 '+miss,'bad');
    addLog('安全拦截：未穿戴 '+miss,'bad');
    renderLog();
    return false;
  }
  function iconCtx(item){
    if(S.subject!=='chem' || !item || !item.contents.length) return null;
    var inf=HUB.info(item);
    return {color:inf.color,gas:inf.gas};
  }
  function svgFor(def,item){ return ICO.svg(def,iconCtx(item)); }
  function slot(n){
    var cols=window.innerWidth<=540?4:6;
    var col=n%cols, row=Math.floor(n/cols)%3;
    var jitter=[0,-1,1][n%3];
    return {x:10+col*(80/(cols-1))+jitter,y:20+row*30};
  }
  function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
  function addEquipment(defId){
    var def=arr(subject().equipment,defId);
    if(!def) return;
    var r=room(), pos=slot(r.bench.length);
    var item={uid:S.subject+'-'+defId+'-'+(++r.seq),defId:defId,x:clamp(pos.x,7,93),y:clamp(pos.y,12,88),contents:[],sample:null,stain:null,prepared:false,medium:false,cultured:false,heated:false,solution:null,diluted:false};
    r.bench.push(item);
    r.selected=item.uid;
    r.result=null;
    addLog('放置 '+def.name);
    msg('已选中 '+def.name+'，可继续取用试剂或执行操作','ok');
    refreshTasks();
    renderAll();
  }
  function selectItem(uid){
    var r=room();
    if(r.selected===uid) return;
    r.selected=uid;
    renderBench();
    renderInspector();
    renderActions();
  }
  function removeEquipment(uid){
    var r=room(), it=null;
    r.bench=r.bench.filter(function(x){ if(x.uid===uid){ it=x; return false; } return true; });
    if(!it) return;
    if(r.selected===uid) r.selected=null;
    r.result=null;
    addLog('移出 '+(eqDef(it)?eqDef(it).name:'器材'));
    msg('已移出 '+(eqDef(it)?eqDef(it).name:'器材'));
    renderAll();
  }
  function resetRoom(){
    var k=S.subject;
    S.rooms[k]=emptyRoom(k);
    addLog('清空台面并复位防护、分区与任务');
    msg('台面已清空，可重新开始');
    renderAll();
  }
  function switchZone(id,quiet){
    var z=zoneDef(id);
    if(!z || room().zone===z.id) return;
    room().zone=z.id;
    if(!quiet){ addLog('切换到分区：'+z.name); msg('当前分区：'+z.name,'ok'); }
    refreshTasks();
    renderAll();
  }
  function togglePpe(id){
    var r=room();
    r.ppe[id]=!r.ppe[id];
    addLog((r.ppe[id]?'穿戴 ':'脱下 ')+ppeName(id));
    msg((r.ppe[id]?'已穿戴 ':'已脱下 ')+ppeName(id),r.ppe[id]?'ok':'');
    refreshTasks();
    renderAll();
  }
  function useReagent(rid){
    var s=subject(), r=room(), rg=arr(s.reagents,rid), sel=selectedItem();
    if(!rg) return;
    if(S.subject==='chem'){
      if(!requirePpe(['goggles','coat','gloves'])) return;
      if(rid==='naclSolid' && !r.weighed){ msg('先在定量分析室用电子天平称量 0.585 g NaCl 固体','warn'); return; }
      sel=pickVessel();
      if(!sel){ msg('先在台面放置并选中一个容器','warn'); return; }
      var def=eqDef(sel);
      if(!def || def.kind!=='vessel'){ msg('化学试剂只能加入烧杯、锥形瓶、试管、蒸发皿、圆底烧瓶或量筒等容器','warn'); return; }
      if(r.zone!=='bench' && r.zone!=='hood'){ msg('试剂取用与混合请在岛式中央实验台或通风柜进行','warn'); return; }
      var danger=HUB.hoodWarning(sel.contents,rid);
      if(danger && r.zone!=='hood'){
        msg('安全拦截：'+danger,'bad');
        addLog('安全拦截：'+danger,'bad');
        renderLog();
        return;
      }
      sel.contents.push(rid);
      sel.heated=false;
      addLog('向'+def.name+'中加入 '+rg.name+(rg.conc?'（'+rg.conc+'）':''));
      msg('已加入 '+rg.name+'，观察反应现象','ok');
      r.result=HUB.result(sel);
      refreshTasks();
      renderAll();
      return;
    }
    if(S.subject==='bio'){
      if(!requirePpe(['coat','gloves'])) return;
      if(rg.kind==='medium'){
        sel=pickPetri();
        if(!sel){ msg('先在台面放置培养皿','warn'); return; }
        if(r.zone!=='culture'){ msg('培养基配制与倒平板请在无菌操作区进行','warn'); return; }
        if(sel.defId!=='petri'){ msg('固体培养基应加入培养皿','warn'); return; }
        sel.medium=true;
        addLog('向培养皿中倒入固体培养基并冷却凝固');
        msg('培养基已凝固，可接种样品','ok');
        r.result=null;
        refreshTasks();
        renderAll();
        return;
      }
      if((rg.kind==='stain'||rg.kind==='mount') || (rg.kind==='sample' && (!sel || sel.defId!=='petri'))){
        if(!sel || sel.defId!=='slide'){ sel=pickSlide(); if(!sel){ msg('先在生物准备室放置载玻片','warn'); return; } }
        if(sel.defId==='slide'){
          if(r.zone!=='prep'){ msg('取样、滴加染液与制片请在生物准备室进行','warn'); return; }
          if(rg.kind==='sample'){
            sel.sample=rid;
            sel.prepared=false;
            addLog('在载玻片中央放置样品：'+rg.name);
            msg('样品已放置，继续滴加清水、染液或蔗糖溶液','ok');
          } else {
            sel.stain=rid;
            sel.prepared=false;
            addLog('向载玻片滴加 '+rg.name);
            msg('液体已滴加，放置盖玻片后点击“制片”','ok');
          }
          r.result=null;
          refreshTasks();
          renderAll();
          return;
        }
      }
      if(sel && sel.defId==='petri'){
        if(rg.kind==='sample'){
          if(r.zone!=='culture'){ msg('接种与倒平板请在无菌操作区进行','warn'); return; }
          sel.sample=rid;
          sel.cultured=false;
          addLog('向培养皿接种样品：'+rg.name);
          msg('已接种样品，放置接种环后点击“接种培养”','ok');
          r.result=null;
          refreshTasks();
          renderAll();
          return;
        }
        msg('培养皿中只加入培养基或接种样品；染液请用于载玻片','warn');
        return;
      }
      if(!sel){ pickSlide(); pickPetri(); }
      msg('请选中载玻片或培养皿后再取用样品/试剂','warn');
    }
  }
  function heatChem(){
    var r=room(), sel=selectedItem(), def=eqDef(sel);
    if(!requirePpe(['goggles','coat','gloves'])) return;
    sel=pickVessel(); def=eqDef(sel);
    if(!def || def.kind!=='vessel'){ msg('先放置并选中烧杯、锥形瓶、试管、蒸发皿或圆底烧瓶','warn'); return; }
    if(r.zone!=='bench' && r.zone!=='hood'){ msg('加热请在岛式中央实验台或通风柜进行','warn'); return; }
    var source=hasDef('hotPlate')?'hotPlate':(hasDef('lamp')?'lamp':'');
    var res=HUB.safeHeat(sel,source);
    if(!res.ok){ msg('安全拦截：'+res.reason,'bad'); addLog('加热拦截：'+res.reason,'bad'); renderLog(); return; }
    sel.heated=true;
    addLog((source==='hotPlate'?'用磁力加热搅拌器加热 ':'用酒精灯外焰加热 ')+def.name);
    msg(res.note,'ok');
    r.result=HUB.result(sel);
    refreshTasks();
    renderAll();
  }
  function stirChem(){
    var r=room(), sel=selectedItem(), def=eqDef(sel);
    if(!requirePpe(['goggles','coat','gloves'])) return;
    sel=pickVessel(); def=eqDef(sel);
    if(!def || def.kind!=='vessel'){ msg('先放置并选中需要搅拌的容器','warn'); return; }
    if(r.zone!=='bench' && r.zone!=='hood'){ msg('搅拌请在岛式中央实验台或通风柜进行','warn'); return; }
    if(!hasDef('rod')){ msg('需先在台面放置玻璃棒','warn'); return; }
    if(!sel.contents.length){ msg('容器内没有可搅拌的液体','warn'); return; }
    addLog('用玻璃棒沿器壁顺时针搅拌 '+def.name);
    msg('搅拌使混合更充分，反应速率加快','ok');
    r.result=HUB.result(sel);
    renderAll();
  }
  function measureChem(){
    var r=room(), sel=selectedItem(), def=eqDef(sel);
    if(!requirePpe(['goggles','coat','gloves'])) return;
    sel=pickVessel(); def=eqDef(sel);
    if(!def || def.kind!=='vessel'){ msg('先放置并选中待测容器','warn'); return; }
    if(!sel.contents.length){ msg('容器内没有待测溶液','warn'); return; }
    if(r.zone!=='instrument'){ msg('pH 测量请切换到定量分析室进行','warn'); return; }
    if(!hasDef('phmeter')){ msg('需先在台面放置 pH 计后才能读取 pH','warn'); return; }
    var inf=HUB.info(sel);
    addLog('在定量分析室用 pH 计测量 '+def.name+'，pH ≈ '+inf.ph.toFixed(1)+'，温度 '+inf.temp.toFixed(0)+' ℃');
    r.result=HUB.result(sel);
    r.result.tag='测量完成';
    msg('测量完成：pH ≈ '+inf.ph.toFixed(1)+'，温度 '+inf.temp.toFixed(0)+' ℃','ok');
    refreshTasks();
    renderAll();
  }
  function weighChem(){
    var r=room();
    if(!requirePpe(['goggles','coat','gloves'])) return;
    if(r.zone!=='instrument'){ msg('称量请切换到定量分析室','warn'); return; }
    if(!hasDef('balance')){ msg('需先在台面放置电子天平','warn'); return; }
    r.weighed=true;
    r.result={kind:'chem',tag:'称量完成',title:'称量氯化钠固体',obs:'电子天平读数 0.585 g；目标质量 m = cVM = 0.100×0.100×58.5 = 0.585 g。',metrics:[{k:'称量质量',v:'0.585 g'},{k:'目标浓度',v:'0.100 mol·L⁻¹'},{k:'溶液体积',v:'100 mL'}],notes:['药品放在称量纸上，不得直接放托盘','称量前调平并去皮，读数稳定后记录'],detail:'仪器：电子天平（0.01 g）'};
    addLog('称量 NaCl 固体 0.585 g');
    msg('称量完成：0.585 g，可到岛式中央实验台溶解','ok');
    refreshTasks();
    renderAll();
  }
  function transferChem(){
    var r=room(), src=null, dst=null;
    if(!requirePpe(['goggles','coat','gloves'])) return;
    for(var i=0;i<r.bench.length;i++){
      var it=r.bench[i], d=eqDef(it);
      if(it.defId==='volumetricFlask') dst=it;
      if(d && d.kind==='vessel' && it.contents.indexOf('naclSolid')>=0 && it.contents.indexOf('h2o')>=0) src=it;
    }
    if(!src){ msg('先在烧杯中溶解 NaCl：加入 NaCl 固体与蒸馏水并搅拌','warn'); return; }
    if(!dst){ msg('台面上没有容量瓶，请先放置 100 mL 容量瓶','warn'); return; }
    if(dst.solution){ msg('容量瓶已装有溶液，请先清洗复位','warn'); return; }
    dst.solution={solute:'naclSolid',n:0.01,v:100,c:0.1,washed:3};
    dst.diluted=false;
    src.contents=[];
    src.heated=false;
    r.selected=dst.uid;
    r.result={kind:'chem',tag:'转移完成',title:'转移与洗涤',obs:'溶液沿玻璃棒转入 100 mL 容量瓶；烧杯与玻璃棒洗涤 2–3 次，洗涤液一并转入。',metrics:[{k:'溶质物质的量 n',v:'0.0100 mol'},{k:'容量瓶规格',v:'100 mL'},{k:'已洗涤',v:'3 次'}],notes:['玻璃棒下端靠在刻度线以下','洗涤液必须并入，否则浓度偏低'],detail:'来源：烧杯 → 容量瓶'};
    addLog('溶液转移入容量瓶，洗涤 3 次');
    msg('转移完成：洗涤液已并入，可定容','ok');
    refreshTasks();
    renderAll();
  }
  function diluteChem(){
    var r=room(), dst=null;
    if(!requirePpe(['goggles','coat','gloves'])) return;
    for(var i=0;i<r.bench.length;i++) if(r.bench[i].defId==='volumetricFlask') dst=r.bench[i];
    if(!dst || !dst.solution){ msg('容量瓶中还没有溶液，请先完成转移','warn'); return; }
    if(!hasDef('washBottle') && !hasDef('dropper')){ msg('需放置洗瓶或胶头滴管用于定容','warn'); return; }
    if(dst.diluted){ msg('已定容，可直接读取浓度','warn'); return; }
    dst.diluted=true;
    r.selected=dst.uid;
    r.result={kind:'chem',tag:'定容完成',title:'定容与摇匀',obs:'加水至刻度线 1–2 cm 后改用胶头滴管定容，平视凹液面最低处与刻度线相切；盖塞倒转摇匀。',metrics:[{k:'浓度 c = n/V',v:'0.100 mol·L⁻¹'},{k:'体积 V',v:'100 mL'},{k:'溶质 n',v:'0.0100 mol'}],notes:['俯视读数偏低、仰视读数偏高','摇匀后液面略降属正常，不得再加水'],detail:'容量瓶：100 mL A 级'};
    addLog('定容至 100 mL 刻度并摇匀，c = 0.100 mol·L⁻¹');
    msg('定容完成：c = 0.100 mol·L⁻¹','ok');
    refreshTasks();
    renderAll();
  }
  function titrateChem(step){
    var r=room(), flask=null;
    if(!requirePpe(['goggles','coat','gloves'])) return;
    if(r.zone!=='bench'){ msg('滴定请在岛式中央实验台进行','warn'); return; }
    if(!hasDef('burette')){ msg('需先放置酸式滴定管','warn'); return; }
    for(var i=0;i<r.bench.length;i++) if(r.bench[i].defId==='flask') flask=r.bench[i];
    if(!flask || flask.contents.indexOf('naoh')<0 || flask.contents.indexOf('phenol')<0){ msg('锥形瓶中需先加入 NaOH 溶液与酚酞','warn'); return; }
    if(!r.titration) r.titration={v:0};
    if(r.titration.v>=30){ msg('已超过 30 mL，请清洗复位后重做','warn'); return; }
    r.titration.v=Math.min(30,r.titration.v+step);
    var v=r.titration.v, end=Math.abs(v-25)<=0.05, color=end?'无色（终点）':(v<25?'粉红':'无色（过量）');
    r.result={kind:'chem',tag:end?'滴定终点':'滴定中',title:'中和滴定',obs:'已滴入 HCl '+v.toFixed(2)+' mL；锥形瓶内溶液'+color+'。',metrics:[{k:'V(HCl)',v:v.toFixed(2)+' mL'},{k:'V(NaOH)',v:'25.00 mL'},{k:'c(HCl)',v:end?'0.100 mol·L⁻¹':'—'}],notes:['接近终点改为半滴滴加，粉红半分钟不褪即为终点','读数平视凹液面，精确到 0.01 mL'],detail:'指示剂：酚酞；滴定管已装 0.100 mol·L⁻¹ HCl'};
    addLog('滴定：滴入 HCl '+v.toFixed(2)+' mL'+(end?'，到达终点':''));
    msg(end?'到达终点：V(HCl)=25.00 mL，c=0.100 mol·L⁻¹':'已滴入 '+v.toFixed(2)+' mL',end?'ok':'');
    refreshTasks();
    renderAll();
  }
  function bioObServe(){
    var r=room();
    if(r.zone!=='micro'){ msg('镜检观察请切换到显微镜室','warn'); return; }
    if(!hasDef('microscope')){ msg('需先在台面放置光学显微镜','warn'); return; }
    var slide=null;
    for(var i=0;i<r.bench.length;i++){
      var it=r.bench[i];
      if(it.defId==='slide' && it.prepared){ slide=it; if(it.uid===r.selected) break; }
    }
    if(!slide){ msg('台面上没有制作完成的装片，先选中载玻片完成“制片”','warn'); return; }
    r.selected=slide.uid;
    r.result=BIO.observeResult(slide);
    r.result.meta={sample:slide.sample,liquid:slide.stain};
    addLog('显微镜镜检：'+r.result.title);
    msg('镜检完成：'+r.result.title,'ok');
    refreshTasks();
    renderAll();
  }
  function doPrep(){
    var r=room(), sel=selectedItem();
    if(!requirePpe(['coat','gloves'])) return;
    if(r.zone!=='prep'){ msg('制片请在生物准备室进行','warn'); return; }
    sel=pickSlide();
    if(!sel){ msg('先在台面放置一张载玻片','warn'); return; }
    if(!sel.sample){ msg('先在载玻片上放置样品','warn'); return; }
    if(!sel.stain){ msg('再滴加清水、染液或蔗糖溶液','warn'); return; }
    if(!hasDef('coverslip')){ msg('需先在台面放置盖玻片，45° 角缓缓放下','warn'); return; }
    sel.prepared=true;
    sel.cultured=false;
    r.result=BIO.prepResult(sel);
    r.result.meta={sample:sel.sample,liquid:sel.stain};
    addLog('制片：'+r.result.title+'，盖盖玻片');
    msg('制片完成，切换到显微镜室后点击“镜检观察”','ok');
    refreshTasks();
    renderAll();
  }
  function doCulture(){
    var r=room();
    if(!requirePpe(['coat','gloves'])) return;
    if(r.zone!=='culture'){ msg('接种培养请切换到无菌操作区','warn'); return; }
    var petri=null;
    for(var i=0;i<r.bench.length;i++) if(r.bench[i].defId==='petri'){ petri=r.bench[i]; if(petri.uid===r.selected) break; }
    if(!petri){ msg('需先在台面放置培养皿并加入培养基','warn'); return; }
    if(!petri.medium){ msg('培养皿中还没有固体培养基','warn'); return; }
    if(!petri.sample){ msg('还没有向培养皿接种样品','warn'); return; }
    if(!hasDef('loop')){ msg('需先放置接种环用于接种','warn'); return; }
    if(!hasDef('incubator')){ msg('需放置恒温培养箱完成培养','warn'); return; }
    if(BIO.needsCabinet(petri.sample)){
      if(!hasDef('biosafetyCabinet')){ msg('该样品须在生物安全柜内接种，请先放置生物安全柜','warn'); return; }
    } else if(!hasDef('cleanBench') && !hasDef('biosafetyCabinet')){
      msg('接种须在超净工作台或生物安全柜内进行','warn');
      return;
    }
    petri.cultured=true;
    r.selected=petri.uid;
    r.result=BIO.cultureResult(petri, BIO.cabinetText());
    r.result.meta={sample:petri.sample};
    addLog('接种培养：'+r.result.title+'（无菌区 + 培养箱）');
    msg('培养完成：观察模拟菌落并记录形态','ok');
    refreshTasks();
    renderAll();
  }
  function wasteSelected(){
    var r=room(), sel=pickWaste(), def=eqDef(sel);
    if(!sel){
      if(S.subject==='chem'){ sel=selectedItem(); def=eqDef(sel); }
      if(!sel || (S.subject==='chem' && !(def && def.kind==='vessel' && sel.contents.length))){ msg('先在台面选中要处置的容器、载玻片或培养皿','warn'); return; }
    }
    if(S.subject==='chem'){
      if(!requirePpe(['goggles','coat','gloves'])) return;
      if(!def || def.kind!=='vessel'){ msg('化学废液只能从实验容器中倒出','warn'); return; }
      if(!sel.contents.length){ msg('容器内没有需要收集的废液','warn'); return; }
      if(!hasDef('wasteBottle')){ msg('需先在台面放置废液桶','warn'); return; }
      var inf=HUB.info(sel);
      var order=['heavy','toxic','oxidizer','organic','acid','base','general','solid'];
      var cat=order.filter(function(c){ return inf.waste.indexOf(c)>=0; })[0]||'general';
      var label=D.wasteTypes[cat]||cat;
      var extra=inf.waste.filter(function(c){ return c!==cat; }).map(function(c){ return D.wasteTypes[c]||c; });
      r.wasteLog.push({category:cat,label:label,from:inf.set.slice()});
      sel.contents=[];
      sel.heated=false;
      r.result={
        kind:'chem',tag:'危废处置',title:'危废分类收集',
        obs:'已按「'+label+'」收集并清空容器。'+(extra.length?'同时检出 '+extra.join('、')+'，真实实验应分桶收集。':''),
        notes:['废液桶标签写明主要成分与日期；含重金属、含毒、氧化性废液不得混装。'],
        wasteCategory:cat,wasteLabel:label,
        detail:'来源：'+def.name+'；容器已清空'
      };
      addLog('废液处置：按「'+label+'」收集并清空 '+def.name);
      msg('已按「'+label+'」收集，容器已清空','ok');
      refreshTasks();
      renderAll();
      return;
    }
    if(S.subject==='bio'){
      if(!requirePpe(['coat','gloves'])) return;
      if(sel.defId==='petri' && sel.cultured){
        if(r.zone!=='wash'){ msg('培养物处置请切换到洗消间','warn'); return; }
        if(!hasDef('autoclave')){ msg('培养物须先经高压蒸汽灭菌锅处理','warn'); return; }
        if(!hasDef('wasteBin')){ msg('需放置生物废弃物桶','warn'); return; }
        var sname=arr(subject().reagents,sel.sample);
        sel.cultured=false; sel.sample=null; sel.medium=false;
        r.wasteLog.push({category:'bio',label:D.wasteTypes.bio,from:[sname?sname.name:'培养物']});
        r.result={kind:'bio',tag:'危废处置',title:'培养物灭菌处置',obs:'培养物经 121 ℃、0.1 MPa 高压蒸汽灭菌 20 min 后，放入生物废弃物桶。',points:['先灭菌再丢弃','培养皿盖保持闭合','记录灭菌时间与温度'],wasteCategory:'bio',wasteLabel:D.wasteTypes.bio,note:'普通教学样品按生物废弃物口径模拟；真实病原体须按 BSL 要求处理。'};
        addLog('生物废弃物处置：高压灭菌 20 min 后放入生物废弃物桶','ok');
        msg('培养物已灭菌并投入生物废弃物桶','ok');
        refreshTasks();
        renderAll();
        return;
      }
      if(sel.defId==='slide' && (sel.sample||sel.stain||sel.prepared)){
        if(!hasDef('wasteBin')){ msg('需先放置废弃物桶','warn'); return; }
        sel.sample=null; sel.stain=null; sel.prepared=false;
        r.wasteLog.push({category:'sharps',label:D.wasteTypes.sharps,from:['载玻片']});
        r.result={kind:'bio',tag:'危废处置',title:'玻璃废弃物处置',obs:'载玻片属于锐器/玻璃废物，放入专用废弃物桶，不直接冲洗或丢入普通垃圾桶。',points:['锐器与玻璃分开收集','不要徒手拾取破碎玻片'],wasteCategory:'sharps',wasteLabel:D.wasteTypes.sharps};
        addLog('生物实验废弃物：载玻片按锐器/玻璃废物收集','ok');
        msg('载玻片已按锐器/玻璃废物收集','ok');
        refreshTasks();
        renderAll();
        return;
      }
      msg('当前没有可处置的培养物或载玻片；请先完成培养或制片','warn');
    }
  }
  function rinseSelected(){
    var r=room(), sel=selectedItem(), def=eqDef(sel);
    if(!sel){ msg('先选中需要清洗的容器或器材','warn'); return; }
    if(S.subject==='chem' && sel.contents && sel.contents.length){ msg('容器内仍有试剂，请先倒入对应废液桶再清洗','warn'); return; }
    if(S.subject==='bio' && ((sel.defId==='slide' && (sel.sample||sel.stain||sel.prepared)) || (sel.defId==='petri' && (sel.medium||sel.sample||sel.cultured)))){ msg('含样品或培养物的器材请按危废流程处置，不直接清洗','warn'); return; }
    sel.contents=[]; sel.sample=null; sel.stain=null; sel.prepared=false; sel.medium=false; sel.cultured=false; sel.heated=false; sel.solution=null; sel.diluted=false;
    if(S.subject==='chem' && (sel.defId==='flask'||sel.defId==='burette')) r.titration={v:0};
    r.result=null;
    addLog('清洗并复位 '+(def?def.name:'器材'));
    msg('已清洗并复位','ok');
    refreshTasks();
    renderAll();
  }
  function currentRecipe(){ var r=room(); return r.recipe?arr(subject().recipes||[],r.recipe):null; }
  function recipeMissing(rec){ if(!rec) return []; return rec.need.filter(function(id){ return !hasDef(id); }); }
  function ensureParams(rec){
    var r=room();
    if(!r.paramValues[rec.id]) r.paramValues[rec.id]=PHY.defaults(rec);
    return r.paramValues[rec.id];
  }
  function selectRecipe(id){
    var r=room(), rec=arr(subject().recipes||[],id);
    if(!rec) return;
    r.recipe=id;
    ensureParams(rec);
    r.result=null;
    addLog('选择实验配置：'+rec.name+'（'+zoneDef(rec.zone).name+'）');
    msg('按清单配齐器材，调节参数后点击“运行并读数”');
    refreshTasks();
    renderAll();
  }
  function runPhysics(silent){
    var r=room(), rec=currentRecipe();
    if(!rec){ msg('先在右侧选择一个实验配置','warn'); return; }
    if(!requirePpe(['goggles'])) return;
    if(rec.zone==='thermal' && !requirePpe(['coat'])) return;
    if(r.zone!==rec.zone && !silent){ msg('该配置应在'+zoneDef(rec.zone).name+'完成，请先切换分区','warn'); return; }
    var miss=recipeMissing(rec);
    if(miss.length){
      var names=miss.map(function(id){ var d=arr(subject().equipment,id); return d?d.name:id; });
      if(!silent){ msg('缺少器材：'+names.join('、'),'warn'); addLog('运行 '+rec.name+' 中止：缺少 '+names.join('、'),'warn'); }
      r.result={kind:'phy',tag:'缺件',title:rec.name,obs:'当前台面缺少：'+names.join('、')+'。请从左侧器材架补齐后重试。',eq:rec.eq,missing:names,note:rec.note,recipeId:rec.id};
      renderResult();
      return;
    }
    var pv=ensureParams(rec);
    $$('#flRecipes [data-param]').forEach(function(el){ var k=el.getAttribute('data-param'); pv[k]=parseFloat(el.value); });
    var res=PHY.compute(rec,pv);
    res.recipeId=rec.id;
    r.result=res;
    if(!silent){
      addLog('运行 '+rec.name+'，读数完成');
      msg('读数完成：'+rec.name,'ok');
      refreshTasks();
      renderTasks();
    }
    renderResult();
  }
  function recordCurrent(){
    var r=room(), res=r.result, s=subject();
    var exp=s.short+' · 演示实验室';
    var summary='';
    if(res) summary=res.title+'：'+res.obs;
    else {
      var names=r.bench.map(function(it){ var d=eqDef(it); return d?d.name:'器材'; });
      summary='分区：'+zoneDef().name+'；台面器材：'+(names.length?names.join('、'):'空');
    }
    if(window.LabNotebook && window.LabNotebook.add){
      window.LabNotebook.add({lab:'演示实验室 · 2.5D',experiment:exp,summary:summary.slice(0,220)});
      msg('已保存到实验记录本','ok');
      addLog('保存实验记录到记录本');
    } else msg('记录本组件未加载，未能保存','warn');
  }
  function stepDone(st,r){
    var c=st.check||{};
    if(c.type==='ppe') return ppeOk(c.ids||[]);
    if(c.type==='has') return hasDef(c.id);
    if(c.type==='any') return hasDef(c.ids?c.ids[0]:c.id) || (c.ids||[]).some(hasDef);
    if(c.type==='zone') return r.zone===c.id;
    if(c.type==='contents') return r.bench.some(function(it){ return it.defId===c.def && (c.ids||[]).every(function(id){ return it.contents.indexOf(id)>=0; }); });
    if(c.type==='reaction') return r.bench.some(function(it){ return it.contents && it.contents.length && HUB.info(it).rx && HUB.info(it).rx.id===c.id; });
    if(c.type==='measured') return !!(r.result && r.result.kind==='chem' && r.result.tag==='测量完成');
    if(c.type==='waste') return r.wasteLog.some(function(w){ return w.category===c.category; });
    if(c.type==='slide') return r.bench.some(function(it){ return it.defId==='slide' && it.sample===c.sample && it.stain===c.liquid; });
    if(c.type==='prepared') return r.bench.some(function(it){ return it.defId==='slide' && it.prepared && it.sample===c.sample && it.stain===c.liquid; });
    if(c.type==='observed') return !!(r.result && r.result.tag==='镜检视野' && r.result.meta && r.result.meta.sample===c.sample && r.result.meta.liquid===c.liquid);
    if(c.type==='petriSample') return r.bench.some(function(it){ return it.defId==='petri' && it.medium && it.sample===c.sample; });
    if(c.type==='cultured') return r.bench.some(function(it){ return it.defId==='petri' && it.cultured && it.sample===c.sample; }) || !!(r.result && r.result.tag==='培养观察' && r.result.meta && r.result.meta.sample===c.sample);
    if(c.type==='recipe') return r.recipe===c.id;
    if(c.type==='recipeReady'){ var rec=arr(subject().recipes||[],c.id); return !!(rec && r.recipe===c.id && r.zone===rec.zone && recipeMissing(rec).length===0); }
    if(c.type==='recipeDone') return !!(r.result && r.result.kind==='phy' && r.result.tag==='读数完成' && r.result.recipeId===c.id);
    if(c.type==='weighed') return !!r.weighed;
    if(c.type==='transferred') return r.bench.some(function(it){ return it.defId==='volumetricFlask' && !!it.solution; });
    if(c.type==='diluted') return r.bench.some(function(it){ return it.defId==='volumetricFlask' && it.diluted; });
    if(c.type==='concentration') return r.bench.some(function(it){ return it.defId==='volumetricFlask' && it.diluted && it.solution && Math.abs(it.solution.c-(c.value||0))<=(c.tol||0.001); });
    if(c.type==='titration') return !!(r.titration && Math.abs(r.titration.v-25)<=0.05);
    return false;
  }
  function refreshTasks(){
    var r=room(), list=subject().tasks||[];
    list.forEach(function(t){
      var st=r.tasks[t.id]||(r.tasks[t.id]={count:0,done:false});
      if(st.done) return;
      var before=st.count;
      while(st.count<t.steps.length && stepDone(t.steps[st.count],r)){
        st.count++;
        addLog('任务「'+t.title+'」进度 '+st.count+'/'+t.steps.length,'ok',true);
      }
      if(st.count!==before && st.count<t.steps.length) addLog('下一步：'+t.steps[st.count].text,'',true);
      if(st.count===t.steps.length && !st.done){
        st.done=true;
        addLog('引导任务完成：'+t.title,'ok',true);
        msg('引导任务完成：'+t.title,'ok');
      }
    });
  }
  function resultHtml(res){
    if(!res) return '<div class="fl-placeholder"><b>等待操作</b><span>选择器材与试剂后，这里显示反应方程式、现象、测量读数或镜检视野。</span></div>';
    var html='<div class="fl-res-title">'+esc(res.title)+'</div><div class="fl-res-obs">'+esc(res.obs)+'</div>';
    if(res.eq) html+='<div class="formula fl-eq">'+esc(res.eq)+'</div>';
    if(res.kind==='bio' && res.field && res.field!=='culture' && res.tag==='镜检视野'){
      html+='<div class="fl-micro field-'+esc(res.field)+'" aria-label="模拟显微镜视野">'+'<span></span>'.repeat(12)+'</div><div class="fl-micro-cap">'+esc(res.mag||'模拟视野 · 高倍镜')+'</div>';
    }
    if(res.metrics && res.metrics.length) html+='<div class="fl-metrics">'+res.metrics.map(function(m){ return '<div class="fl-metric"><span>'+esc(m.k)+'</span><b>'+esc(m.v)+'</b></div>'; }).join('')+'</div>';
    if(res.hazard || res.waste) html+='<div class="fl-tags">'+(res.hazard?'<span class="fl-tag haz">危险特性：'+esc(res.hazard)+'</span>':'')+(res.waste?'<span class="fl-tag wst">建议收集：'+esc(res.waste)+'</span>':'')+'</div>';
    if(res.points && res.points.length) html+='<ul class="fl-points">'+res.points.map(function(p){ return '<li>'+esc(p)+'</li>'; }).join('')+'</ul>';
    if(res.notes && res.notes.length) html+='<div class="fl-notes">'+res.notes.map(function(n){ return '<span>'+esc(n)+'</span>'; }).join('')+'</div>';
    if(res.note) html+='<p class="note fl-res-note">'+esc(res.note)+'</p>';
    if(res.detail) html+='<p class="note fl-res-note">'+esc(res.detail)+'</p>';
    return html;
  }
  function renderSubjects(){
    var el=$('#flSubjects');
    if(!el) return;
    el.innerHTML=ORDER.map(function(k){
      var s=SUBJ[k], on=k===S.subject;
      return '<button type="button" role="tab" aria-selected="'+(on?'true':'false')+'" class="fl-subject'+(on?' on':'')+'" data-sub="'+k+'"><b>'+esc(s.short)+'</b><span>'+esc(s.tab)+' · '+s.equipment.length+' 器材'+(s.reagents.length?' · '+s.reagents.length+' 项试剂/样品':'')+' · '+s.zones.length+' 分区</span></button>';
    }).join('');
  }
  function renderZones(){
    var s=subject(), r=room(), el=$('#flZones');
    if(el) el.innerHTML=s.zones.map(function(z){ return '<button type="button" class="fl-zone'+(z.id===r.zone?' on':'')+'" data-zone="'+esc(z.id)+'" aria-pressed="'+(z.id===r.zone?'true':'false')+'"><b>'+esc(z.name)+'</b><small>'+esc(z.hub)+'</small></button>'; }).join('');
    var info=$('#flZoneInfo');
    if(info){ var z=zoneDef(); info.innerHTML='<span>公用工程：'+esc((z.utilities||[]).join(' · '))+'</span><span>安全设施：'+esc((z.safety||[]).join(' · '))+'</span>'; }
  }
  function renderPpe(){
    var s=subject(), r=room(), el=$('#flPpe');
    if(!el) return;
    el.innerHTML=(s.ppe||[]).map(function(p){ var on=!!r.ppe[p.id]; return '<button type="button" class="fl-ppe-btn'+(on?' on':'')+'" data-ppe="'+esc(p.id)+'" aria-pressed="'+(on?'true':'false')+'"><i></i>'+esc(p.name)+(on?' · 已穿戴':' · 未穿戴')+'</button>'; }).join('');
  }
  function renderHeader(){
    var s=subject(), r=room(), z=zoneDef();
    $('#flKicker').textContent=s.kicker;
    $('#flTitle').textContent=s.title;
    $('#flSub').textContent=s.sub;
    $('#flSpec').textContent='教学仿真 · '+s.equipment.length+' 器材'+(s.reagents.length?' · '+s.reagents.length+' 项试剂/样品':'')+' · '+s.zones.length+' 分区';
    var stage=$('#flStage');
    stage.setAttribute('data-subject',s.id);
    stage.setAttribute('data-zone',z.id);
    stage.setAttribute('data-scene',z.scene);
    $('#flSceneCode').textContent=s.code+' / '+z.id.toUpperCase();
    $('#flHoodLabel').textContent=z.hub;
    $('#flRoomName').textContent=z.name;
    $('#flRoomNote').textContent=' · '+z.note;
    $('#flEquipCount').textContent=s.equipment.length+' 种';
    $('#flSideTitle').textContent=s.id==='phy'?'实验配置':(s.id==='bio'?'样品 / 试剂架':'试剂架');
    $('#flReagentCount').textContent=s.reagents.length?s.reagents.length+' 项':(s.recipes?s.recipes.length+' 组':'0');
    $('#flSideNote').textContent=s.id==='chem'?'先在台面选中容器，再点击试剂瓶加入；取用前穿戴全套防护，有毒气体操作去通风柜。':(s.id==='bio'?'选中载玻片后点击样品或染液（生物准备室）；选中培养皿后加入培养基或接种样品（无菌操作区）。':'点击配置查看所需器材与分区；配齐后调节参数并运行读数。');
    renderSafety();
  }
  function renderShelf(){
    var s=subject(), r=room(), el=$('#flShelf');
    if(!el) return;
    var active=null;
    if(s.id==='phy' && r.recipe) active=arr(s.recipes,r.recipe);
    el.innerHTML=s.equipment.map(function(d){
      var used=r.bench.filter(function(it){ return it.defId===d.id; }).length;
      var need=!!(active && active.need.indexOf(d.id)>=0);
      return '<button type="button" class="fl-equip'+(need?' need':'')+'" data-def="'+esc(d.id)+'" title="'+esc(d.note)+'"><span class="fl-equip-art">'+svgFor(d,null)+'</span><span class="fl-equip-txt"><b>'+esc(d.name)+(used?' ×'+used:'')+'</b><small>'+esc(d.spec)+'</small></span></button>';
    }).join('');
  }
  function renderReagents(){
    var s=subject(), el=$('#flReagents'), recEl=$('#flRecipes');
    if(!el||!recEl) return;
    if(s.id==='phy'){ el.innerHTML=''; recEl.hidden=false; renderRecipes(); return; }
    recEl.hidden=true; recEl.innerHTML='';
    el.innerHTML=s.reagents.map(function(rg){
      var color=rg.color||'clear';
      var meta=rg.formula+(rg.conc?' · '+rg.conc:'')+(rg.kind&&rg.id!=='medium'&&s.id==='bio'?' · '+rg.tag:'');
      return '<button type="button" class="fl-reagent" data-rid="'+esc(rg.id)+'" title="'+esc(rg.note)+'"><span class="fl-bottle color-'+esc(color)+'"></span><span class="fl-reagent-txt"><b>'+esc(rg.name)+'</b><small>'+esc(meta)+'</small>'+(rg.hazard?'<em>'+esc(rg.hazard)+'</em>':'')+'</span></button>';
    }).join('');
  }
  function renderRecipes(){
    var s=subject(), r=room(), el=$('#flRecipes');
    if(!el||s.id!=='phy') return;
    var active=currentRecipe();
    var chips='<div class="fl-recipe-chips">'+(s.recipes||[]).map(function(rec){
      var miss=recipeMissing(rec);
      return '<button type="button" class="fl-recipe-chip'+(r.recipe===rec.id?' on':'')+'" data-recipe="'+esc(rec.id)+'"><b>'+esc(rec.name)+'</b><small>'+esc(zoneDef(rec.zone).name)+' · '+(miss.length?'缺 '+miss.length+' 件':'器材已齐')+'</small></button>';
    }).join('')+'</div>';
    if(!active){ el.innerHTML=chips+'<p class="note fl-tip">选择一项配置，系统会检查分区、缺件并显示可调参数。</p>'; return; }
    var miss=recipeMissing(active), pv=ensureParams(active), z=zoneDef(active.zone);
    var req='<div class="fl-req">'+active.need.map(function(id){ var d=arr(s.equipment,id), ok=hasDef(id); return '<span class="fl-req-item'+(ok?' ok':'')+'">'+(ok?'已放置':'缺')+' · '+esc(d?d.name:id)+'</span>'; }).join('')+'</div>';
    var params=active.params.map(function(p){ var val=pv[p.key]!=null?pv[p.key]:p.value; return '<label class="fl-param"><span>'+esc(p.label)+' <b data-pval="'+esc(p.key)+'">'+esc(val)+' '+esc(p.unit)+'</b></span><input type="range" data-param="'+esc(p.key)+'" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'" value="'+val+'"></label>'; }).join('');
    el.innerHTML=chips+'<div class="fl-recipe-info"><div class="fl-res-title">'+esc(active.name)+'</div><p class="note">'+esc(active.note)+'</p><p class="note fl-zone-req">实验分区：'+esc(z.name)+'（当前：'+esc(zoneDef().name)+'）</p>'+req+(miss.length?'<p class="fl-miss">缺少：'+esc(miss.map(function(id){ var d=arr(s.equipment,id); return d?d.name:id; }).join('、'))+'</p>':'')+'<div class="fl-params">'+params+'</div></div>';
  }
  function renderBench(){
    var r=room(), el=$('#flBench');
    if(!el) return;
    var html=r.bench.map(function(it){
      var def=eqDef(it);
      if(!def) return '';
      var selected=it.uid===r.selected, extra='';
      if(S.subject==='chem'){
        var inf=it.contents.length?HUB.info(it):null;
        if(inf) extra='<span class="fl-item-state">'+(inf.gas?'产气':(inf.precip?'沉淀':(inf.rx?inf.rx.name:'混合液')))+'</span>';
        if(it.heated) extra+='<span class="fl-item-heat">加热</span>';
        if(it.defId==='volumetricFlask' && it.solution) extra='<span class="fl-item-state">'+(it.diluted?'已定容':'待定容')+'</span>';
      } else if(S.subject==='bio'){
        if(it.defId==='slide') extra='<span class="fl-item-state">'+(it.prepared?'已制片':(it.sample?'已取样':(it.stain?'已滴液':'空载玻片')))+'</span>';
        else if(it.defId==='petri') extra='<span class="fl-item-state">'+(it.cultured?'已培养':(it.sample?'已接种':(it.medium?'有培养基':'空培养皿')))+'</span>';
      } else if(S.subject==='phy' && r.recipe && currentRecipe() && currentRecipe().need.indexOf(it.defId)>=0){
        extra='<span class="fl-item-state">配置中</span>';
      }
      return '<button type="button" class="fl-item'+(selected?' selected':'')+'" data-uid="'+esc(it.uid)+'" data-def="'+esc(it.defId)+'" style="left:'+it.x.toFixed(1)+'%;top:'+it.y.toFixed(1)+'%" aria-pressed="'+(selected?'true':'false')+'" title="'+esc(def.note)+'"><span class="fl-item-art">'+svgFor(def,it)+'</span><span class="fl-name">'+esc(def.name)+'</span><span class="fl-sub">'+esc(def.spec)+'</span>'+extra+'</button>';
    }).join('');
    el.innerHTML=html+'<div class="fl-empty" id="flEmpty"'+(r.bench.length?' hidden':'')+'>从左侧器材架选择器材放到台面</div>';
  }
  var ACTION_DEFS={
    heat:{t:'加热',f:heatChem}, stir:{t:'玻璃棒搅拌',f:stirChem}, measure:{t:'测量 pH / 温度',f:measureChem},
    weigh:{t:'称量',f:weighChem}, transfer:{t:'转移入容量瓶',f:transferChem}, dilute:{t:'定容并摇匀',f:diluteChem},
    titrate:{t:'半滴滴加 0.5 mL',f:function(){ titrateChem(0.5); }}, titrateFast:{t:'快速滴加 5 mL',f:function(){ titrateChem(5); }},
    prep:{t:'制片',f:doPrep}, observe:{t:'镜检观察',f:bioObServe}, culture:{t:'接种培养',f:doCulture},
    waste:{t:'废液处置',f:wasteSelected}, run:{t:'运行并读数',f:function(){ runPhysics(false); }},
    rinse:{t:'清洗 / 复位',f:rinseSelected}, record:{t:'记录到本子',f:recordCurrent}
  };
  function renderActions(){
    var el=$('#flActions');
    if(!el) return;
    var s=subject();
    el.innerHTML=(s.actions||[]).map(function(a){ var d=ACTION_DEFS[a]; if(!d) return ''; var label=a==='waste'?(s.id==='chem'?'倒入废液桶':'废弃物处置'):d.t; return '<button type="button" class="btn fl-act'+(a==='record'?' primary':'')+'" data-act="'+a+'">'+esc(label)+'</button>'; }).join('');
  }
  function renderInspector(){
    var el=$('#flSelection'), r=room(), sel=selectedItem(), def=eqDef(sel);
    if(!el) return;
    if(!sel){ el.innerHTML='<span class="note">当前未选中器材。点击台面器材选中；拖动可调整位置。</span>'; return; }
    var bits=[];
    if(S.subject==='chem'){
      if(sel.defId==='volumetricFlask' && sel.solution) bits.push('溶液：NaCl，n = 0.0100 mol，'+(sel.diluted?'c = 0.100 mol·L⁻¹':'待定容'));
      if(sel.defId==='flask' && r.titration) bits.push('滴定体积 V(HCl) = '+r.titration.v.toFixed(2)+' mL');
      if(sel.contents.length){
        var counts={}; sel.contents.forEach(function(id){ counts[id]=(counts[id]||0)+1; });
        bits.push('内容物：'+Object.keys(counts).map(function(id){ var rg=arr(subject().reagents,id); return (rg?rg.name:id)+' ×'+counts[id]; }).join('、'));
        var inf=HUB.info(sel);
        bits.push('颜色：'+inf.color+' · pH ≈ '+inf.ph.toFixed(1)+' · 温度约 '+inf.temp.toFixed(0)+' ℃'+(inf.wasteSummary.length?' · 废液：'+inf.wasteSummary.join(' / '):''));
      } else bits.push('容器为空；在岛式中央实验台或通风柜取用试剂，废液按类别倒入废液桶。');
    } else if(S.subject==='bio'){
      if(sel.defId==='slide'){
        var s1=arr(subject().reagents,sel.sample), l1=arr(subject().reagents,sel.stain);
        bits.push('样品：'+(s1?s1.name:'未放置')+' · 液体：'+(l1?l1.name:'未滴加')+' · 盖玻片：'+(sel.prepared?'已制片':'未制片'));
      } else if(sel.defId==='petri'){
        bits.push('培养基：'+(sel.medium?'已加入':'未加入')+' · 样品：'+(sel.sample?((arr(subject().reagents,sel.sample)||{}).name||sel.sample):'未接种')+' · 培养：'+(sel.cultured?'已培养':'未培养'));
      } else bits.push('显微镜用于镜检；取样、滴加与制片在生物准备室，接种培养在无菌操作区。');
    } else if(S.subject==='phy'){
      var rec=currentRecipe();
      if(rec && rec.need.indexOf(sel.defId)>=0) bits.push('属于当前配置「'+rec.name+'」的必需器材。');
      else bits.push('可自由放置；选择右侧实验配置后系统会检查分区与必需器材。');
    }
    el.innerHTML='<b>'+esc(def?def.name:'器材')+'</b><span class="pill">'+esc(def?def.spec:'')+'</span><span class="note">'+esc(bits.join('；'))+'</span>';
  }
  function renderResult(){
    var r=room(), res=r.result, el=$('#flResult'), tag=$('#flResultTag');
    if(!el||!tag) return;
    tag.textContent=res?res.tag:'待操作';
    tag.className='pill'+(res&&res.tag==='缺件'?' warn':'');
    el.innerHTML=resultHtml(res);
  }
  function renderTasks(){
    var s=subject(), r=room(), el=$('#flTasks'), pill=$('#flTaskProgress');
    if(!el) return;
    var list=s.tasks||[], total=0, doneCount=0;
    list.forEach(function(t){ var st=r.tasks[t.id]; total+=t.steps.length; doneCount+=st?st.count:0; });
    if(pill) pill.textContent=doneCount+'/'+total+' 步';
    el.innerHTML=list.map(function(t){
      var st=r.tasks[t.id]||{count:0,done:false};
      var steps=t.steps.map(function(stp,i){
        var ok=i<st.count, cur=i===st.count && !st.done;
        return '<li class="'+(ok?'done':(cur?'cur':''))+'"><i></i><span>'+esc(stp.text)+'</span></li>';
      }).join('');
      return '<div class="fl-task'+(st.done?' done':'')+'"><div class="fl-task-head"><b>'+esc(t.title)+'</b><span class="pill">'+st.count+'/'+t.steps.length+'</span></div><p class="note fl-task-goal">'+esc(t.goal)+'</p><ol class="fl-task-steps">'+steps+'</ol>'+(st.done?'<p class="fl-task-ok">已完成</p>':'<p class="note fl-task-hint">提示：'+esc(t.hint)+'</p>')+'</div>';
    }).join('');
  }
  function renderLog(){
    var r=room(), el=$('#flLog');
    if(!el) return;
    if(!r.log.length){ el.innerHTML='<li class="fl-log-empty">还没有操作记录。添加器材或取用试剂后会自动记录。</li>'; return; }
    el.innerHTML=r.log.slice(0,16).map(function(it){ return '<li'+(it.tone?' class="tone-'+it.tone+'"':'')+'><time>'+esc(it.t)+'</time><span>'+esc(it.text)+'</span></li>'; }).join('');
  }
  function renderSafety(){
    var el=$('#flSafety');
    if(!el) return;
    el.innerHTML=subject().safety.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('');
  }
  function renderAll(){
    renderHeader();
    renderSubjects();
    renderZones();
    renderPpe();
    renderShelf();
    renderReagents();
    renderBench();
    renderActions();
    renderInspector();
    renderResult();
    renderTasks();
    renderLog();
    try{ document.dispatchEvent(new CustomEvent('fulllab:render')); }catch(e){}
  }
  function switchSubject(k,updateHash){
    if(!SUBJ[k]) return;
    S.subject=k;
    if(updateHash && location.hash!=='#'+k){ try{ history.replaceState(null,'','#'+k); }catch(e){ location.hash=k; } }
    msg('已切换到 '+SUBJ[k].tab);
    refreshTasks();
    renderAll();
  }
  function dragBind(){
    var bench=$('#flBench');
    if(!bench) return;
    var drag=null, moved=false;
    bench.addEventListener('pointerdown',function(e){
      var el=e.target.closest?e.target.closest('.fl-item'):null;
      if(!el) return;
      var uid=el.getAttribute('data-uid'), r=room();
      if(r.selected!==uid){
        r.selected=uid;
        $$('.fl-item',bench).forEach(function(x){ var on=x.getAttribute('data-uid')===uid; x.classList.toggle('selected',on); x.setAttribute('aria-pressed',on?'true':'false'); });
        renderInspector();
        renderActions();
      }
      drag={uid:uid,el:el,sx:e.clientX,sy:e.clientY,ox:parseFloat(el.style.left)||0,oy:parseFloat(el.style.top)||0,moved:false};
      moved=false;
      try{ el.setPointerCapture(e.pointerId); }catch(err){}
    });
    bench.addEventListener('pointermove',function(e){
      if(!drag) return;
      var rect=bench.getBoundingClientRect();
      var dx=(e.clientX-drag.sx)/rect.width*100, dy=(e.clientY-drag.sy)/rect.height*100;
      if(Math.abs(e.clientX-drag.sx)>4 || Math.abs(e.clientY-drag.sy)>4) drag.moved=true;
      if(!drag.moved) return;
      var nx=clamp(drag.ox+dx,6,94), ny=clamp(drag.oy+dy,10,90);
      drag.el.style.left=nx.toFixed(1)+'%';
      drag.el.style.top=ny.toFixed(1)+'%';
      drag.nx=nx; drag.ny=ny;
    });
    function endDrag(){
      if(!drag) return;
      if(drag.moved){
        var r=room();
        r.bench.forEach(function(it){ if(it.uid===drag.uid){ it.x=drag.nx; it.y=drag.ny; } });
        moved=true;
      }
      drag=null;
    }
    bench.addEventListener('pointerup',endDrag);
    bench.addEventListener('pointercancel',endDrag);
    bench.addEventListener('click',function(e){
      if(moved){ moved=false; return; }
      var el=e.target.closest?e.target.closest('.fl-item'):null;
      if(el) selectItem(el.getAttribute('data-uid'));
    });
    bench.addEventListener('keydown',function(e){
      if(e.key==='Enter'||e.key===' '){
        var el=e.target.closest?e.target.closest('.fl-item'):null;
        if(el){ e.preventDefault(); selectItem(el.getAttribute('data-uid')); }
      }
    });
  }
  function bindOnce(){
    var subjects=$('#flSubjects');
    if(subjects) subjects.addEventListener('click',function(e){ var b=e.target.closest?e.target.closest('[data-sub]'):null; if(b) switchSubject(b.getAttribute('data-sub'),true); });
    var zones=$('#flZones');
    if(zones) zones.addEventListener('click',function(e){ var b=e.target.closest?e.target.closest('[data-zone]'):null; if(b) switchZone(b.getAttribute('data-zone')); });
    var ppe=$('#flPpe');
    if(ppe) ppe.addEventListener('click',function(e){ var b=e.target.closest?e.target.closest('[data-ppe]'):null; if(b) togglePpe(b.getAttribute('data-ppe')); });
    var shelf=$('#flShelf');
    if(shelf) shelf.addEventListener('click',function(e){ var b=e.target.closest?e.target.closest('[data-def]'):null; if(b) addEquipment(b.getAttribute('data-def')); });
    var reagents=$('#flReagents');
    if(reagents) reagents.addEventListener('click',function(e){ var b=e.target.closest?e.target.closest('[data-rid]'):null; if(b) useReagent(b.getAttribute('data-rid')); });
    var recipes=$('#flRecipes');
    if(recipes){
      recipes.addEventListener('click',function(e){ var b=e.target.closest?e.target.closest('[data-recipe]'):null; if(b) selectRecipe(b.getAttribute('data-recipe')); });
      recipes.addEventListener('input',function(e){
        var inp=e.target.closest?e.target.closest('[data-param]'):null;
        if(!inp) return;
        var k=inp.getAttribute('data-param'), r=room(), rec=currentRecipe();
        if(!rec) return;
        var pv=ensureParams(rec);
        pv[k]=parseFloat(inp.value);
        var lab=$('[data-pval="'+k+'"]',recipes), pdef=null;
        rec.params.forEach(function(p){ if(p.key===k) pdef=p; });
        if(lab&&pdef) lab.textContent=pv[k]+' '+pdef.unit;
        if(r.result && r.result.kind==='phy' && r.result.tag==='读数完成') runPhysics(true);
      });
    }
    var actions=$('#flActions');
    if(actions) actions.addEventListener('click',function(e){
      var b=e.target.closest?e.target.closest('[data-act]'):null;
      if(!b) return;
      var a=b.getAttribute('data-act'), def=ACTION_DEFS[a];
      if(def && def.f) def.f();
    });
    var del=$('#flClearSel');
    if(del) del.addEventListener('click',function(){ var r=room(); if(r.selected) removeEquipment(r.selected); else msg('先在台面选中要移出的器材','warn'); });
    var reset=$('#flReset');
    if(reset) reset.addEventListener('click',resetRoom);
    var topRec=$('#flRecordTop');
    if(topRec) topRec.addEventListener('click',recordCurrent);
    var clearLog=$('#flClearLog');
    if(clearLog) clearLog.addEventListener('click',function(){ room().log=[]; renderLog(); });
    window.addEventListener('hashchange',function(){ var h=(location.hash||'').replace(/^#/,''); if(SUBJ[h] && h!==S.subject) switchSubject(h,false); });
    dragBind();
  }
  function init(){
    var h=(location.hash||'').replace(/^#/,'');
    if(SUBJ[h]) S.subject=h;
    bindOnce();
    refreshTasks();
    renderAll();
  }
  window.FullLab={
    version:D.version,
    open:function(sub){ if(SUBJ[sub]) switchSubject(sub,true); else renderAll(); },
    switch:function(sub){ if(SUBJ[sub]) switchSubject(sub,true); },
    state:function(){ return {subject:S.subject,rooms:JSON.parse(JSON.stringify(S.rooms))}; },
    reset:function(){ resetRoom(); },
    togglePpe:function(id){ togglePpe(id); }
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();