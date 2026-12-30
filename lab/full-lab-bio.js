(function(){
  'use strict';
  var D=window.FullLabData;
  function arr(list,id){ for(var i=0;i<(list||[]).length;i++) if(list[i].id===id) return list[i]; return null; }
  function subject(){ return D.subjects.bio; }
  function protocol(sample,liquid){
    var list=subject().protocols||[];
    for(var i=0;i<list.length;i++) if(list[i].sample===sample && list[i].liquid===liquid) return list[i];
    return null;
  }
  function culture(sample){
    var list=subject().cultures||[];
    for(var i=0;i<list.length;i++) if(list[i].sample===sample) return list[i];
    return null;
  }
  function names(slide){
    return {
      sample:arr(subject().reagents,slide.sample),
      liquid:arr(subject().reagents,slide.stain)
    };
  }
  function prepResult(slide){
    var p=protocol(slide.sample,slide.stain);
    var n=names(slide);
    var note=p?'装片完成：盖玻片 45° 角放下，避免气泡。':'装片完成；该样品与液体组合未收录教学图谱，镜检按实际染色结果判断。';
    return {
      kind:'bio',tag:'制片完成',
      title:p?p.title:((n.sample?n.sample.name:'样品')+'（'+(n.liquid?n.liquid.name:'液体')+'）'),
      obs:p?p.obs:'已完成临时装片制作；该组合尚未收录教学图谱，请先低倍镜找到物像再换高倍镜。',
      field:p?p.field:'unknown',
      points:p?p.points:['盖玻片下无明显气泡','材料薄而透明','记录放大倍数与染色情况'],
      note:note
    };
  }
  function observeResult(slide){
    var p=protocol(slide.sample,slide.stain);
    var n=names(slide);
    return {
      kind:'bio',tag:'镜检视野',
      title:p?p.title:((n.sample?n.sample.name:'样品')+' · 临时装片'),
      obs:p?p.obs:'该组合未收录教学图谱；视野中可见样品轮廓，请结合实际染色结果判断。',
      field:p?p.field:'unknown',
      points:p?p.points:['先在低倍镜下找到物像','再换高倍镜观察结构'],
      mag:'低倍镜 → 高倍镜（模拟）',
      note:'换高倍镜后只用细准焦螺旋，不可使用粗准焦螺旋。'
    };
  }
  function cultureResult(petri,safeText){
    var c=culture(petri.sample);
    var s=arr(subject().reagents,petri.sample);
    return {
      kind:'bio',tag:'培养观察',
      title:c?c.title:((s?s.name:'样品')+' 培养物'),
      obs:c?c.obs:'已接种并培养；该样品未收录菌落图谱，请以实际菌落形态为准。',
      field:'culture',
      points:['培养基表面出现菌落','观察时不要完全打开皿盖','实验后高压灭菌再丢弃'],
      note:safeText
    };
  }
  function needsCabinet(sample){ return sample==='bacteria'||sample==='oral'; }
  function cabinetText(){ return '灼烧/接种环已灭菌；培养皿倒置培养，避免冷凝水滴落。'; }
  window.FullLabBio={protocol:protocol,culture:culture,prepResult:prepResult,observeResult:observeResult,cultureResult:cultureResult,needsCabinet:needsCabinet,cabinetText:cabinetText};
})();