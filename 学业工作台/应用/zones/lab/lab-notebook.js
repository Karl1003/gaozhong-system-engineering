(function(){
  'use strict';
  var T=window.LabTools, $=T.$, downloadCsv=T.downloadCsv;
  var Store=window.LabV2.store;
    var LabNotebook=(function(){
      function read(){ return Store.getList('notebook'); }
      function write(a){ Store.setList('notebook',a); }
      function render(){
        var n=read();
        if($('#nbCount')) $('#nbCount').textContent=String(n.length);
        if($('#nbList')) $('#nbList').innerHTML=n.length?n.map(function(r){
          return '<tr><td>'+r.time+'</td><td>'+r.lab+'</td><td>'+r.experiment+'</td><td>'+r.summary+'</td></tr>';
        }).join(''):'<tr><td colspan="4" class="note">还没有保存的实验记录</td></tr>';
      }
      function add(entry){
        var a=read();
        a.unshift({time:new Date().toLocaleString('zh-CN'),lab:entry.lab||'',experiment:entry.experiment||'',summary:entry.summary||''});
        if(a.length>100) a.length=100;
        write(a); render(); return a.length;
      }
      function clear(){ write([]); render(); }
      function exportCsv(){
        var a=read(); if(!a.length) return false;
        var lines=['时间,模块,实验,记录摘要'];
        a.forEach(function(r){ lines.push([r.time,r.lab,r.experiment,r.summary].map(function(v){return '"'+String(v).replace(/"/g,'""')+'"'}).join(',')); });
        downloadCsv('实验记录本.csv', lines); return true;
      }
      function init(){
        if($('#nbToggle')) $('#nbToggle').addEventListener('click',function(){ $('#nbDrawer').classList.toggle('open'); render(); });
        if($('#nbClose')) $('#nbClose').addEventListener('click',function(){ $('#nbDrawer').classList.remove('open'); });
        if($('#nbClear')) $('#nbClear').addEventListener('click',function(){ clear(); });
        if($('#nbExport')) $('#nbExport').addEventListener('click',function(){ exportCsv(); });
        render();
      }
      return {add:add,clear:clear,exportCsv:exportCsv,list:read,render:render,init:init};
    })();
    window.LabNotebook=LabNotebook;
})();
