(function(){
  'use strict';
    var $=function(s,r){return (r||document).querySelector(s)};
    var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
    function downloadCsv(name, lines){
      var blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
      var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function(){URL.revokeObjectURL(a.href)},1000);
    }
    function setFlow(id, active, doneCount){
      $$('#'+id+' .flow-step').forEach(function(el,i){
        el.classList.toggle('done', i<doneCount);
        el.classList.toggle('on', i===active);
      });
    }
  
    function fitCanvas(cv){
      var r=cv.getBoundingClientRect(), dpr=Math.min(2,window.devicePixelRatio||1);
      cv.width=Math.max(1,Math.round(r.width*dpr)); cv.height=Math.max(1,Math.round(r.height*dpr));
      var ctx=cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0);
      return {w:r.width,h:r.height};
    }
    function visualHref(v){
      if(!v) return '';
      if(v.type==='demo') return v.href||'分步演示.html';
      if(v.type==='compare') return '模型演示.html#compare-'+encodeURIComponent(v.key);
      if(v.type==='reaction') return '模型演示.html#reaction-'+encodeURIComponent(v.key);
      if(v.type==='periodic') return '模型演示.html#periodic-'+encodeURIComponent(v.key);
      if(v.type==='model') return '模型演示.html#'+encodeURIComponent(v.key);
      if(v.type==='exam'||['phy-exam','chem-exam','bio-exam'].indexOf(v.key)>=0){ var map={'phy-exam':'物理演示.html','chem-exam':'化学演示.html','bio-exam':'生物演示.html'}; return (map[v.key]||'物理演示.html')+'#'+v.key+(v.mode?'@'+encodeURIComponent(v.mode):''); }
      if(['microscope','plasmolysis','transport','respiration','blood','pigments'].indexOf(v.key)>=0) return '生物演示.html#'+v.key;
      if(['bench','co2','prep','titration','balance','limit'].indexOf(v.key)>=0) return '化学演示.html#'+v.key;
      return '物理演示.html#'+v.key;
    }
    window.LabTools={$,$$,downloadCsv,fitCanvas,setFlow,visualHref:visualHref};
})();
