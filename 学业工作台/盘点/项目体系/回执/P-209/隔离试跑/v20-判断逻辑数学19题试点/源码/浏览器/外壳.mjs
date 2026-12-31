export function renderShell() {
  return `(function(){
  'use strict';
  var taskIdx=0, taskDismissed=false;
  var tasks=[].slice.call(document.querySelectorAll('.p2-task'));
  var taskBtns=document.getElementById('p2-task-btns');
  function showTask(){
    tasks.forEach(function(t,i){t.classList.toggle('is-on',!taskDismissed&&i===taskIdx);});
    document.getElementById('p2-task-note').textContent=taskDismissed?'已选「先不做」：今日计划保留，随时可恢复。':'源：回执/P-201/todayPlan.example.json（示例数据，非今日实时）；1/2 可循环。';
    document.getElementById('p2-task-restore').hidden=!taskDismissed;
  }
  document.getElementById('p2-task-next').addEventListener('click',function(){taskDismissed=false;taskIdx=(taskIdx+1)%Math.max(1,tasks.length);showTask();});
  document.getElementById('p2-task-skip').addEventListener('click',function(){taskDismissed=true;showTask();});
  document.getElementById('p2-task-restore').addEventListener('click',function(){taskDismissed=false;showTask();});
  document.getElementById('p2-task-start').addEventListener('click',function(){
    var subject=document.getElementById('p2-nine-tabs').querySelector('.p2-tab.is-on');
    if(subject){subject.scrollIntoView({behavior:'smooth',block:'start'});}
    var n=document.querySelector('[data-nine-panel]:not([hidden])'); if(n) n.scrollIntoView({behavior:'smooth',block:'start'});
  });
  function openNine(subject){
    document.querySelectorAll('[data-nine-panel]').forEach(function(p){p.hidden=p.getAttribute('data-nine-panel')!==subject;});
    document.querySelectorAll('[data-nine-tab]').forEach(function(b){b.classList.toggle('is-on',b.getAttribute('data-nine-tab')===subject);});
  }
  document.getElementById('p2-nine-tabs').addEventListener('click',function(ev){
    var b=ev.target.closest('[data-nine-tab]'); if(!b) return; openNine(b.getAttribute('data-nine-tab'));
  });
  document.querySelectorAll('.p2-subject').forEach(function(card){
    card.addEventListener('click',function(ev){
      var b=ev.target.closest('[data-act]'); if(!b) return;
      if(b.getAttribute('data-act')==='nine'){openNine(b.getAttribute('data-subject'));document.getElementById('p2-sec-nine').scrollIntoView({behavior:'smooth',block:'start'});}
      if(b.getAttribute('data-act')==='methods'){setFilter(b.getAttribute('data-subject'));setZone('all');document.getElementById('p2-sec-methods').scrollIntoView({behavior:'smooth',block:'start'});}
    });
  });
`;
}
