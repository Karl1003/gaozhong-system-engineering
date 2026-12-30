(function(){
  'use strict';
  var root=document.getElementById('view-bio');
  if(!root) return;
  var TABS=[['microscope','BioMicroscope'],['plasmolysis','BioPlasmolysis'],['transport','BioTransport'],['respiration','BioRespiration'],['blood','BioBlood'],['pigments','BioPigments'],['bio-exam','BioExam'],['planar','LabPlanarHost'],['units','BioUnits']];
  var CARDS={microscope:['SW-01','高倍显微镜'],plasmolysis:['SW-08','质壁分离与复原'],transport:['SW-05','体验制备细胞膜的方法'],respiration:['SW-10','酵母菌细胞呼吸'],pigments:['SW-11','色素提取与分离'],'bio-exam':['SW-02','检测生物组织中的糖类、脂肪、蛋白质']};
  function ids(){ return TABS.map(function(t){ return t[0]; }); }
  function syncCard(name){
    var a=document.getElementById('bioCardLink'); if(!a) return;
    if(!CARDS[name]){ a.href='实验目录.html'; a.textContent='查看实验目录'; return; }
    a.href='实验目录.html#exp-'+CARDS[name][0];
    a.textContent='查看实验卡 '+CARDS[name][0]+' · '+CARDS[name][1];
  }
  function set(name){
    if(ids().indexOf(name)<0) name='microscope';
    TABS.forEach(function(t){
      var el=document.getElementById(t[0].indexOf('bio-')===0?t[0]:'bio-'+t[0]);
      if(el) el.style.display=t[0]===name?'':'none';
    });
    var btns=Array.prototype.slice.call(document.querySelectorAll('.subtab[data-bio]'));
    btns.forEach(function(btn){
      var on=btn.getAttribute('data-bio')===name;
      btn.classList.toggle('on',on);
      btn.setAttribute('aria-selected',on?'true':'false');
    });
    var api=window[TABS.filter(function(t){ return t[0]===name; })[0][1]];
    if(api && api.onShow) api.onShow();
    if(name==='microscope' && api && api.draw) api.draw();
    syncCard(name);
    try{ window.dispatchEvent(new CustomEvent('bio-tab-change',{detail:{tab:name}})); }catch(err){}
  }
  function tabFromHash(raw){
    var h=String(raw||'').replace(/^#/,'').split('@')[0];
    return ids().indexOf(h)>=0?h:'';
  }
  function fromHash(raw){
    var h=tabFromHash(raw); if(h) set(h);
  }
  function active(){
    var on=document.querySelector('.subtab[data-bio].on');
    return on?on.getAttribute('data-bio'):'microscope';
  }
  Array.prototype.slice.call(document.querySelectorAll('.subtab[data-bio]')).forEach(function(btn){
    btn.addEventListener('click',function(){ set(btn.getAttribute('data-bio')); });
  });
  window.addEventListener('hashchange',function(){ fromHash(location.hash); });
  window.BioTabs={set:set,active:active,ids:ids};
  set(tabFromHash(location.hash)||'microscope');
})();