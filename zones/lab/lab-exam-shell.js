(function(root, factory){
  if(typeof module==='object'&&module.exports){ module.exports=factory(); }
  else { root.LabExamShell=factory(); }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

function esc(s){
  return String(s==null?'':s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function registry(modes){
  var byId={}, order=[];
  (modes||[]).forEach(function(m){ if(m&&m.id){ byId[m.id]=m; order.push(m.id); } });
  return {byId:byId,order:order,size:order.length};
}

function modeById(modes,id){
  var i;
  for(i=0;i<(modes||[]).length;i++){ if(modes[i].id===id) return modes[i]; }
  return (modes||[])[0]||null;
}

function parseHash(hash,prefix){
  var h=String(hash==null?'':hash).replace(/^#/,'').split('@');
  if(h[0]!==prefix) return '';
  var id=h[1]?String(h[1]).split('-')[0]:'';
  return id||'';
}

function buildHash(prefix,id){ return '#'+prefix+'@'+String(id||''); }

function stepStates(steps,current){
  return (steps||[]).map(function(_,i){
    return i<current?'done':(i===current?'on':'');
  });
}

function stepsHtml(steps,current){
  var states=stepStates(steps,current);
  return (steps||[]).map(function(s,i){
    return '<li class="exam-step '+states[i]+'"><b>'+(i+1)+'</b><span>'+esc(s)+'</span></li>';
  }).join('');
}

function metricsHtml(metrics){
  return (metrics||[]).map(function(x){
    return '<div class="exam-metric"><span>'+esc(x.label)+'</span><b class="'+esc(x.tone||'')+'">'+esc(x.value)+'</b></div>';
  }).join('');
}

function clampControl(value,control){
  if(!control) return value;
  if(control.type==='select') return String(value);
  var v=Number(value);
  if(!isFinite(v)) v=Number(control.value)||0;
  var min=control.min==null?-Infinity:Number(control.min);
  var max=control.max==null?Infinity:Number(control.max);
  return Math.min(max,Math.max(min,v));
}

function demoParams(mode,base){
  var out={},i,src=(mode&&mode.init)||base||{},d=(mode&&mode.demo)||{};
  for(i in src){ if(Object.prototype.hasOwnProperty.call(src,i)) out[i]=src[i]; }
  for(i in d){ if(Object.prototype.hasOwnProperty.call(d,i)) out[i]=d[i]; }
  return out;
}

function errorResult(result,error){
  if(!error) return result||{};
  var base=result||{};
  return {
    status:'错误：'+error.short,
    tone:'bad',
    result:'错误操作：'+error.label+'\n过程性后果：'+error.consequence+'\n如何纠正：'+error.fix+'\n实测数据：'+(base.result||''),
    step:base.step,
    metrics:base.metrics||[]
  };
}

function summaryLine(mode){
  var tag=(mode&&mode.tag)||'', code=(mode&&mode.code)||'';
  return tag&&code?(tag+' · '+code):(tag||code);
}

function progressRatio(step,total){
  var t=Number(total)||0;
  if(!t) return 0;
  return Math.min(1,Math.max(0,Number(step||0)/t));
}

return {
  version:'1.0.0',
  esc:esc,
  registry:registry,
  modeById:modeById,
  parseHash:parseHash,
  buildHash:buildHash,
  stepStates:stepStates,
  stepsHtml:stepsHtml,
  metricsHtml:metricsHtml,
  clampControl:clampControl,
  demoParams:demoParams,
  errorResult:errorResult,
  summaryLine:summaryLine,
  progressRatio:progressRatio
};
});
