(function(){
  'use strict';
  var D=window.FullLabData;
  function arr(list,id){ for(var i=0;i<(list||[]).length;i++) if(list[i].id===id) return list[i]; return null; }
  function uniq(list){ var out=[]; (list||[]).forEach(function(x){ if(out.indexOf(x)<0) out.push(x); }); return out; }
  function subject(){ return D.subjects.chem; }
  function reactionFor(set){
    var rx=null;
    (subject().reactions||[]).forEach(function(x){
      if(x.need.every(function(n){ return set.indexOf(n)>=0; })){ if(!rx || x.need.length>rx.need.length) rx=x; }
    });
    return rx;
  }
  function colorFor(set,rx){
    var color=rx?rx.color:'clear';
    if(set.indexOf('phenol')>=0){
      var acid=set.indexOf('hcl')>=0||set.indexOf('h2so4')>=0||set.indexOf('ch3cooh')>=0;
      var base=set.indexOf('naoh')>=0||set.indexOf('na2co3')>=0;
      if(base && !acid) return 'pink';
      if(acid) return 'clear';
    }
    if(!rx){
      if(set.indexOf('starch')>=0 && set.indexOf('iodine')>=0) return 'blue';
      if(set.indexOf('methylOrange')>=0){
        if(set.indexOf('hcl')>=0||set.indexOf('h2so4')>=0||set.indexOf('ch3cooh')>=0) return 'red';
        if(set.indexOf('naoh')>=0||set.indexOf('na2co3')>=0) return 'yellow';
        return 'orange';
      }
      if(set.indexOf('kmno4')>=0) return 'purple';
      if(set.indexOf('iodine')>=0) return 'brown';
      if(set.indexOf('feso4')>=0) return 'paleGreen';
      if(set.indexOf('cuso4')>=0) return 'blue';
      if(set.indexOf('fecl3')>=0) return 'yellow';
      if(set.indexOf('mno2')>=0) return 'black';
      if(set.indexOf('cuo')>=0) return 'black';
      if(set.indexOf('caco3')>=0) return 'white';
    }
    if(rx && rx.color==='clear'){
      if(set.indexOf('cuso4')>=0 && set.indexOf('naoh')<0) color='blue';
      else if(set.indexOf('fecl3')>=0 && set.indexOf('naoh')<0) color='yellow';
      else if(set.indexOf('feso4')>=0 && set.indexOf('naoh')<0) color='paleGreen';
      else if(set.indexOf('iodine')>=0 && set.indexOf('starch')>=0) color='blue';
    }
    return color;
  }
  function phFor(set){
    var acids=set.filter(function(x){ return x==='hcl'||x==='h2so4'||x==='ch3cooh'; });
    var bases=set.filter(function(x){ return x==='naoh'||x==='caoh2'||x==='na2co3'||x==='nahco3'; });
    if(acids.length && bases.length){
      var strongAcid=set.indexOf('hcl')>=0||set.indexOf('h2so4')>=0;
      var strongBase=set.indexOf('naoh')>=0||set.indexOf('caoh2')>=0;
      if(strongAcid && strongBase) return 7;
      if(strongAcid && !strongBase) return 5.6;
      if(!strongAcid && strongBase) return 8.4;
      return 6.8;
    }
    if(set.indexOf('hcl')>=0) return set.indexOf('na2co3')>=0?5.5:1.2;
    if(set.indexOf('h2so4')>=0) return 1.2;
    if(set.indexOf('ch3cooh')>=0) return 2.9;
    if(set.indexOf('na')>=0) return 13.0;
    if(set.indexOf('naoh')>=0) return 13.0;
    if(set.indexOf('caoh2')>=0) return 12.4;
    if(set.indexOf('na2co3')>=0) return 11.4;
    if(set.indexOf('nahco3')>=0) return 8.3;
    if(set.indexOf('naclo')>=0) return 10.5;
    if(set.indexOf('kmno4')>=0) return 2.0;
    if(set.indexOf('fecl3')>=0) return 2.6;
    if(set.indexOf('cuso4')>=0) return 4.5;
    if(set.indexOf('feso4')>=0) return 4.0;
    if(set.indexOf('h2o2')>=0) return 6.2;
    if(set.indexOf('phenol')>=0) return 6.0;
    if(set.indexOf('starch')>=0) return 6.5;
    if(set.indexOf('methylOrange')>=0) return 4.0;
    return 7;
  }
  function info(item){
    var set=uniq(item&&item.contents||[]);
    var rx=reactionFor(set);
    var color=colorFor(set,rx);
    var ph=phFor(set);
    var temp=25+(rx?(rx.temp||0):0)+(item&&item.heated?18:0);
    var hazards=[], waste=[], notes=[];
    set.forEach(function(id){
      var rg=arr(subject().reagents,id);
      if(!rg) return;
      if(rg.hazard) hazards.push(rg.hazard);
      if(rg.waste) waste.push(rg.waste);
      if(rg.note && set.length===1) notes.push(rg.name+'：'+rg.note);
    });
    if(set.indexOf('bacl2')>=0) notes.push('含钡废液单独回收，不倒入下水道。');
    if(set.indexOf('agno3')>=0) notes.push('含银废液避光回收。');
    if(set.indexOf('phenol')>=0 && item && item.heated) notes.push('酚酞试液含乙醇，严禁靠近明火。');
    if(set.indexOf('ethanol')>=0 && item && item.heated) notes.push('乙醇易燃，加热时远离明火并保持通风。');
    if(rx && rx.id==='o2') notes.push('二氧化锰为催化剂，反应前后质量不变。');
    if(rx && rx.id==='neutral' && set.indexOf('phenol')>=0) notes.push('酚酞在碱性中呈红色，中和后褪为无色。');
    if(rx && rx.id==='fescn') notes.push('血红色用于检验 Fe³⁺，不是沉淀。');
    if(rx && rx.id==='feso4-naoh') notes.push('Fe(OH)₂ 易被空气氧化，颜色快速变化。');
    if(rx && rx.toxic) notes.push('产物含 Cl₂ 等有毒气体，必须在通风橱内进行并避免吸入。');
    if(color==='pink' && rx && rx.id==='neutral') notes.push('酚酞在碱性中呈红色，中和后褪为无色。');
    var hood=!!(rx && rx.hood);
    if(rx && rx.id==='naclo-hcl') hood=true;
    var wasteSummary=uniq(waste).map(function(w){ return (D.wasteTypes[w]||w); });
    return {
      rx:rx, color:color, set:set, ph:ph, temp:temp,
      gas:!!(rx&&rx.gas), precip:rx?(rx.precip||''):'',
      title:rx?rx.name:(set.length?'混合体系':'空容器'),
      eq:rx?rx.eq:'',
      obs:rx?rx.obs:(set.length?'溶液混合均匀，未见明显沉淀、气泡或颜色突变。':'容器为空，等待加入试剂。'),
      notes:uniq(notes), hazards:uniq(hazards), waste:uniq(waste), wasteSummary:wasteSummary,
      hood:hood, tag:rx?rx.name:(set.length?'观察中':'空')
    };
  }
  function result(item){
    var inf=info(item);
    var names=inf.set.map(function(id){ var rg=arr(subject().reagents,id); return rg?rg.name:id; });
    var notes=inf.notes.slice();
    if(inf.wasteSummary.length) notes.push('建议废液分类：'+inf.wasteSummary.join('、')+'。');
    return {
      kind:'chem', tag:inf.rx?'反应':inf.tag, title:inf.title, eq:inf.eq, obs:inf.obs,
      metrics:[{k:'pH（估算）',v:inf.ph.toFixed(1)},{k:'温度',v:inf.temp.toFixed(0)+' ℃'},{k:'已加试剂',v:inf.set.length+' 种'}],
      notes:notes, color:inf.color, gas:inf.gas, precip:inf.precip,
      hazard:inf.hazards.join(' / '), waste:inf.wasteSummary.join(' / '),
      detail:'容器：'+(names.length?names.join('、'):'空')
    };
  }
  function hoodWarning(contents,rid){
    var set=contents||[];
    var hasAcid=set.indexOf('hcl')>=0||set.indexOf('h2so4')>=0||set.indexOf('ch3cooh')>=0;
    if((rid==='naclo' && hasAcid)||(rid==='hcl' && set.indexOf('naclo')>=0)||(rid==='h2so4' && set.indexOf('naclo')>=0)) return '次氯酸盐遇酸会产生有毒氯气，请先切换到通风橱区再操作';
    return '';
  }
  function safeHeat(item,source){
    var set=item&&item.contents||[];
    if(!set.length) return {ok:false,reason:'容器内没有可加热的液体或固体'};
    if(item.heated) return {ok:false,reason:'容器已处于加热状态，注意观察并避免暴沸'};
    if(!source) return {ok:false,reason:'需先在台面放置酒精灯或磁力加热搅拌器作为热源'};
    if(source==='lamp' && (set.indexOf('phenol')>=0 || set.indexOf('ethanol')>=0)) return {ok:false,reason:'含乙醇体系严禁用酒精灯明火加热，请改用磁力加热搅拌器并保持通风'};
    if(source==='lamp' && set.indexOf('h2o2')>=0) return {ok:false,reason:'过氧化氢受热易分解，不宜明火直接加热'};
    return {ok:true,source:source,note:source==='hotPlate'?'使用磁力加热搅拌器，注意控温并保持通风。':'用酒精灯外焰加热，液体不超过容器 1/3。'};
  }
  function heatNote(item){
    var set=item.contents||[];
    if(set.indexOf('ethanol')>=0 || set.indexOf('phenol')>=0) return '含乙醇，仅可使用热板并远离明火。';
    return '';
  }
  window.FullLabChem={info:info,result:result,hoodWarning:hoodWarning,safeHeat:safeHeat,heatNote:heatNote};
})();