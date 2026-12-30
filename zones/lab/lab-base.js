(function(){
  'use strict';
  var Store=window.LabV2.store;
    var LabBase=(function(){
      var embedded=/[?&]embed=1\b/.test(location.search)||window.parent!==window;
      var names={coldlight:'轨道控制',soviet:'苏维埃波'};
      function normalize(v){ return v==='soviet'?'soviet':'coldlight'; }
      function get(){ return normalize(document.documentElement.getAttribute('data-base')); }
      function label(b){ return embedded?'基底 · 跟随工作台':'基底 · '+names[b]; }
      function apply(v){
        var b=normalize(v);
        document.documentElement.setAttribute('data-base',b);
        if(!embedded){ try{ Store.setText('base',b); }catch(e){} }
        var btn=document.getElementById('labBaseBtn');
        if(btn){
          btn.textContent=label(b);
          btn.disabled=embedded;
          btn.setAttribute('aria-label',embedded?'基底由工作台统一控制，当前：'+names[b]:'切换设计基底，当前：'+names[b]);
          btn.title=embedded?'嵌入工作台时基底由外壳统一控制':'切换设计基底：轨道控制 / 苏维埃波';
          btn.setAttribute('aria-pressed',b==='soviet'?'true':'false');
        }
        try{ window.dispatchEvent(new CustomEvent('lab-base-change',{detail:{base:b}})); }catch(e){}
      }
      function init(){
        var topIn=document.querySelector('.top-in');
        if(topIn && !document.getElementById('labBaseBtn')){
          var btn=document.createElement('button');
          btn.type='button'; btn.id='labBaseBtn'; btn.className='btn small lab-base-btn';
          btn.addEventListener('click',function(){ if(embedded) return; apply(get()==='soviet'?'coldlight':'soviet'); });
          var ref=document.getElementById('paletteBtn')||document.getElementById('nbToggle');
          if(ref && ref.parentNode) ref.parentNode.insertBefore(btn,ref); else topIn.appendChild(btn);
        }
        apply(get());
      }
      return {get:get,set:apply,init:init,names:names,embedded:embedded};
    })();
    window.LabBase=LabBase;
})();
