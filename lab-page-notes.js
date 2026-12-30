(function(){
'use strict';
if(!window.LabLiveNotes||!window.LabMethodData)return;
var ROOTS=['view-phy','view-chem','view-bio','view-model'];
var SUBJ={phy:'WL',chem:'HX',bio:'SW',model:'WL'};
var mounted={};
function visible(el){if(!el)return false;var cs=getComputedStyle(el);return cs.display!=='none'&&cs.visibility!=='hidden'&&el.offsetWidth>0&&el.offsetHeight>0}
function activeRoot(){for(var i=0;i<ROOTS.length;i++){var r=document.getElementById(ROOTS[i]);if(r&&visible(r))return r}return null}
function activeSection(root){
  var all=root.querySelectorAll('[id]'),best=null;
  for(var i=0;i<all.length;i++){
    var el=all[i],id=el.id;
    if(!/^(phy|chem|bio)-[a-z0-9_]+$/.test(id))continue;
    if(id==='phy-exam'||el.querySelector('canvas')){if(visible(el)){if(!best||el.contains(best))best=el}}
  }
  return best||root;
}
function txt(el){return el?String(el.textContent||'').replace(/\s+/g,' ').trim():''}
function pickRows(sec){
  var rows=[],seen={};
  function add(k,v){k=txt(k);v=txt(v);if(!k||!v||seen[k])return;seen[k]=1;rows.push({k:k,v:v})}
  if(sec.id==='phy-equilibrium'&&document.getElementById('eqM1')){
    for(var i=1;i<=4;i++){var ke=document.getElementById('eqK'+i),ve=document.getElementById('eqM'+i);if(ke&&ve&&visible(ve))add(ke,ve)}
  }
  var pairs=sec.querySelectorAll('.metric,.exam-metric,.eq-metric');
  for(var j=0;j<pairs.length&&rows.length<4;j++){
    var p=pairs[j];if(!visible(p))continue;
    var b=p.querySelector('b,strong,em');var s=p.querySelector('span');
    if(b)add(s||p,b);
  }
  if(rows.length<4){
    var kvs=sec.querySelectorAll('.kv');
    for(var q=0;q<kvs.length&&rows.length<4;q++){
      var kv=kvs[q];if(!visible(kv))continue;
      var spans=kv.querySelectorAll(':scope > span');
      for(var si=0;si+1<spans.length&&rows.length<4;si+=2)add(spans[si],spans[si+1]);
    }
  }
  if(rows.length<3){
    var pills=sec.querySelectorAll('.pill,.badge');
    for(var m=0;m<pills.length&&rows.length<4;m++){
      var pill=pills[m];if(!visible(pill))continue;
      if(/待开始|重置|导出|关闭|保存|开始/.test(txt(pill)))continue;
      add('状态',pill);
    }
  }
  if(rows.length<2){
    var f=sec.querySelector('.formula');
    if(f&&visible(f))add('关系式',f);
  }
  if(!rows.length)rows.push({k:'操作提示',v:'拖动画面手柄或调节控件，读数会同步显示'});
  return rows.slice(0,4);
}
function mountFor(sec){
  var canvas=sec.querySelector('canvas');
  var firstCard=sec.querySelector('.card');
  var host=(firstCard&&visible(firstCard))?firstCard:(canvas&&(canvas.closest('.card')||canvas.closest('.canvas-wrap,.apparatus,.exam-stage,.eq-stage')||canvas.parentElement)||sec);
  if(!host)return null;
  if(getComputedStyle(host).position==='static')host.style.position='relative';
  var wrap=host.querySelector(':scope > .canvas-wrap')||host.querySelector('.canvas-wrap');
  var slot=(wrap&&wrap.parentElement===host)?wrap:null;
  var id=sec.id||'root';
  if(mounted[id]){
    var el=mounted[id].el;
    if(slot){if(el.previousElementSibling!==slot&&el.parentElement===host)host.insertBefore(el,slot.nextSibling);}
    else if(el.parentElement!==host)host.appendChild(el);
    return mounted[id];
  }
  var inst=window.LabLiveNotes.mount(host,{float:true,collapsed:false});
  if(!inst)return null;
  if(slot&&inst.el.parentElement===host)host.insertBefore(inst.el,slot.nextSibling);
  mounted[id]=inst;
  return inst;
}
function sync(){
  var root=activeRoot();if(!root)return;
  var sec=activeSection(root);
  var key=(sec.id||'').replace(/^(phy|chem|bio)-/,'')||'lab';
  var subject=sec.id.split('-')[0];
  if(root.id==='view-model'){
    sec=root;subject='model';
    key=decodeURIComponent((location.hash||'').replace(/^#/,'').split('@')[0])||'model';
  }
  var inst=mountFor(sec);
  if(!inst)return;
  var title='实时便签 · '+(subject==='model'?'模型':SUBJ[subject]==='WL'?'物理':SUBJ[subject]==='HX'?'化学':'生物');
  var methods=key==='exam'?window.LabMethodData.forExam(SUBJ[subject],'',txt(sec.querySelector('h2,h3')))
    :window.LabMethodData.forKey(key);
  inst.update({title:title,rows:pickRows(sec),curve:null,methods:methods});
}
var timer=0;
function schedule(){clearTimeout(timer);timer=setTimeout(sync,80)}
window.addEventListener('hashchange',schedule);
document.addEventListener('click',function(){schedule()});
window.addEventListener('lab-base-change',schedule);
window.addEventListener('resize',function(){clearTimeout(timer);timer=setTimeout(sync,180)});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){sync();setInterval(sync,800)});
else{sync();setInterval(sync,800)}
window.LabPageNotes={version:'1.0.0',sync:sync};
})();