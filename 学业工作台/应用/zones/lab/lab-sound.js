(function(){
'use strict';
var last=0;
function send(cat){
  if(!cat||cat==='none'||!window.parent||window.parent===window)return;
  try{window.parent.postMessage({source:'wb-lab',type:'lab-sfx',category:cat},'*')}catch(e){}
}
function categoryOf(el){
  var explicit=el.getAttribute&&el.getAttribute('data-lab-sfx');
  if(explicit)return explicit;
  var id=(el.id||'').toLowerCase();
  var txt=(el.textContent||'').trim();
  if(/reset|clear|close|cancel|del|remove/.test(id)||/清空|重置|取消|关闭|删除/.test(txt))return 'panel-close';
  if(/start|add|run|play|apply|save|export|copy|submit|confirm|high|coarse|fine|slide|lookup/.test(id)||/播放|开始|添加|加入|保存|导出|复制|提交|确认|观察|对焦|移片|换片|查找/.test(txt))return 'confirm';
  return 'select';
}
document.addEventListener('click',function(e){
  var t=e.target;
  var el=t&&t.closest?t.closest('button,[role="button"],a[href],label,summary,[data-lab-sfx]'):null;
  if(!el||el.disabled)return;
  var cat=categoryOf(el);
  if(!cat||cat==='none')return;
  var now=Date.now();
  if(now-last<45)return;
  last=now;
  send(cat);
},true);
document.addEventListener('change',function(e){
  var t=e.target;
  if(!t||!/^(INPUT|SELECT)$/.test(t.tagName))return;
  if(t.type==='search'||t.type==='text')return;
  var now=Date.now();
  if(now-last<70)return;
  last=now;
  send('select');
},true);
function watchDemoPlayer(){
  if(typeof MutationObserver==='undefined')return;
  var step=document.getElementById('demoStepNo');
  var play=document.getElementById('demoPlay');
  var title=document.getElementById('demoTitle');
  var stepKey='', done=false;
  function checkStep(){
    if(!step)return;
    var key=(title?title.textContent:'')+'|'+step.textContent;
    if(stepKey&&key!==stepKey)send('select');
    stepKey=key;
  }
  function checkDone(){
    if(!play)return;
    var now=/重播/.test(play.textContent||'');
    if(now&&!done)send('complete');
    done=now;
  }
  if(step){
    stepKey=(title?title.textContent:'')+'|'+step.textContent;
    new MutationObserver(checkStep).observe(step,{childList:true,subtree:true,characterData:true});
  }
  if(play){
    done=/重播/.test(play.textContent||'');
    new MutationObserver(checkDone).observe(play,{childList:true,subtree:true,characterData:true});
  }
}
function watchLearningOutcomes(){
  if(typeof MutationObserver==='undefined')return;
  var lastOutcome=0, lastSig='';
  var seen=typeof WeakMap==='function'?new WeakMap():null;
  function outcomeOf(el){
    var cls=String(el.className||'');
    var txt=String(el.textContent||'').trim();
    var bad=/\bbad\b/.test(cls)||/❌/.test(txt)||/预测与正解不同/.test(txt)||/^错误(?:示范)?[:：]/.test(txt);
    var ok=/\bok\b/.test(cls)||/✅/.test(txt)||/预测正确/.test(txt)||/^正确[:：]/.test(txt);
    if(bad===ok)return '';
    var tone=bad?'bad':'ok';
    if(!/\bexam-result\b/.test(cls)){
      var sig=tone+'|'+txt.replace(/\s+/g,' ');
      if(sig===lastSig)return '';
      lastSig=sig;
    }
    if(seen){
      if(seen.get(el)===tone)return '';
      seen.set(el,tone);
    }
    return bad?'alert':'complete';
  }
  function emitOutcome(el){
    if(!el||el.nodeType!==1)return;
    var cat=outcomeOf(el);
    if(!cat)return;
    var now=Date.now();
    if(now-lastOutcome<180)return;
    lastOutcome=now;
    send(cat);
  }
  var sel='.pred-result,.ls-pred,.fs-pred,.exam-result';
  function scanNode(n){
    if(!n||n.nodeType!==1)return;
    if(n.matches&&n.matches(sel))emitOutcome(n);
    if(n.querySelectorAll){var list=n.querySelectorAll(sel);for(var q=0;q<list.length;q++)emitOutcome(list[q]);}
  }
  new MutationObserver(function(list){
    for(var j=0;j<list.length;j++){
      var m=list[j];
      if(m.type==='childList'){
        for(var k=0;k<m.addedNodes.length;k++)scanNode(m.addedNodes[k]);
      }
      var t=m.target;
      if(t&&t.nodeType===3)t=t.parentNode;
      if(t&&t.nodeType===1){
        if(t.matches&&t.matches(sel))emitOutcome(t);
        else if(t.closest){var host=t.closest(sel);if(host)emitOutcome(host);}
      }
    }
  }).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watchDemoPlayer);
else watchDemoPlayer();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watchLearningOutcomes);
else watchLearningOutcomes();
window.WBLabSound={play:function(cat){if(!cat||cat==='none')return;send(cat)},emit:function(cat){if(!cat||cat==='none')return;send(cat)}};
})();