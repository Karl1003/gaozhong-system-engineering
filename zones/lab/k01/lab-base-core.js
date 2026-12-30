(function(root, factory){
  if(typeof module==='object'&&module.exports){ module.exports=factory(); }
  else { root.LabBaseCore=factory(); }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

var VERSION='1.1.0';
var CONTRACT={
  version:'lab-base/v1',
  mode:{required:['id','title','steps'],optional:['prefix','code','tag','intro','controls','init','demo','error','calc','draw','dur']},
  adapter:{required:['id','subject','calc'],optional:['draw','units','scenarioTable','commandTable','specSchema','label']},
  scene:{version:'lab-scene/v1',entry:'draw(mode,params,result,scene)',slot:'[data-base="scene"]'},
  session:{fields:['modeId','step','params','runs','preds','errors','finished']}
};

function errs(list){ return {ok:list.length===0,errors:list}; }

function validateMode(mode){
  var e=[],m=mode||{};
  CONTRACT.mode.required.forEach(function(k){ if(m[k]==null||m[k]==='') e.push('mode.'+k+' 缺失'); });
  if(m.steps&&!Array.isArray(m.steps)) e.push('mode.steps 应为数组');
  if(m.controls&&typeof m.controls!=='function'&&!Array.isArray(m.controls)) e.push('mode.controls 应为数组或函数');
  if(m.calc&&typeof m.calc!=='function') e.push('mode.calc 应为函数');
  return errs(e);
}

function validateAdapter(a){
  var e=[],x=a||{};
  CONTRACT.adapter.required.forEach(function(k){ if(x[k]==null||x[k]==='') e.push('adapter.'+k+' 缺失'); });
  if(x.calc&&typeof x.calc!=='function') e.push('adapter.calc 应为函数');
  if(x.draw&&typeof x.draw!=='function') e.push('adapter.draw 应为函数');
  return errs(e);
}

function pickDeps(opts){
  var g=typeof window!=='undefined'?window:{};
  return {
    controls:opts.controls||g.LabExamControls||null,
    shell:opts.shell||g.LabExamShell||null,
    learn:opts.learn||g.LabLearnLoop||null,
    input:opts.input||g.LabSimInput||null,
    scene:opts.scene||g.LabScene||null
  };
}

function create(opts){
  opts=opts||{};
  var deps=pickDeps(opts);
  var modes=opts.modes||[];
  var adapters=opts.adapters||[];
  var scenes=opts.scenes||[];
  var prefix=opts.prefix||'base';
  var runtime={
    version:VERSION,
    mode:null, adapter:null, session:null, params:{}, el:null, last:null, lastVerdict:null,
    scene:null, errors:[]
  };

  function modeOf(id){
    for(var i=0;i<modes.length;i++){ if(modes[i].id===id) return modes[i]; }
    return modes[0]||null;
  }

  function setMode(id,subject){
    var m=modeOf(id);
    if(!m){ runtime.errors.push('未知模式 '+id); return null; }
    runtime.mode=m;
    runtime.adapter=adapterOf(subject||(m.subject||m.adapter||''));
    runtime.params=clone(m.init||{});
    runtime.session=deps.learn?deps.learn.createSession(m):null;
    runtime.last=null; runtime.lastVerdict=null;
    preview();
    render();
    return m;
  }

  function adapterOf(s){
    if(!s) return adapters[0]||null;
    var a=adapterOfId(s);
    if(a) return a;
    return adapters[0]||null;
  }

  function adapterOfId(s){
    for(var i=0;i<adapters.length;i++){ if(adapters[i].id===s||adapters[i].subject===s) return adapters[i]; }
    return null;
  }

  function setParam(k,v){
    if(!runtime.mode) return {ok:false,reason:'no-mode'};
    if(deps.learn&&runtime.session){
      var r=deps.learn.setParam(runtime.session,runtime.mode,k,v);
      if(r.ok){ runtime.params=runtime.session.params; preview(); render(); }
      return r;
    }
    var c=null,list=(typeof runtime.mode.controls!=='function'&&runtime.mode.controls)||[];
    for(var i=0;i<list.length;i++){ if(list[i].k===k) c=list[i]; }
    if(!c) return {ok:false,reason:'no-control'};
    runtime.params[k]=(c.type==='select')?String(v):clamp(Number(v),c.min,c.max);
    preview();
    render();
    return {ok:true,k:k,value:runtime.params[k]};
  }

  function predict(target,value){
    if(!runtime.session||!deps.learn) return null;
    return deps.learn.predict(runtime.session,target,value);
  }

  function preview(){
    if(!runtime.mode||!runtime.adapter) return null;
    try{ runtime.last=runtime.adapter.calc(runtime.mode,runtime.params,runtime.adapter); }
    catch(e){ runtime.last=null; }
    return runtime.last;
  }

  function run(){
    if(!runtime.mode||!runtime.adapter) return {ok:false,reason:'not-ready'};
    var result=runtime.adapter.calc(runtime.mode,runtime.params,runtime.adapter);
    runtime.last=result;
    var out=null;
    if(runtime.session&&deps.learn){
      out=deps.learn.commitRun(runtime.session,result);
      deps.learn.advance(runtime.session,runtime.mode);
      runtime.lastVerdict=out&&out.verdict;
    }
    render();
    return {ok:true,result:result,verdict:runtime.lastVerdict};
  }

  function reset(){
    if(runtime.mode) setMode(runtime.mode.id);
    render();
  }

  function state(){
    return {
      modeId:runtime.mode&&runtime.mode.id||'', subject:runtime.adapter&&runtime.adapter.subject||'',
      params:clone(runtime.params), step:runtime.session?runtime.session.step:0,
      runs:runtime.session?runtime.session.runs.length:0, finished:!!(runtime.session&&runtime.session.finished),
      last:runtime.last, verdict:runtime.lastVerdict
    };
  }

  function summary(){
    return runtime.session&&deps.learn&&runtime.mode?deps.learn.summary(runtime.session,runtime.mode):null;
  }

  function csv(){
    return runtime.session&&deps.learn?deps.learn.csvRows(runtime.session):[];
  }

  function hint(){ return runtime.session&&deps.learn&&runtime.mode?deps.learn.hint(runtime.session,runtime.mode):''; }

  function alias(s){
    s=String(s||'').toLowerCase();
    if(s==='physics') return 'phy';
    if(s==='chemistry') return 'chem';
    if(s==='biology') return 'bio';
    if(s==='mathematics'||s==='maths') return 'math';
    return s;
  }

  // 学科键优先级：模式 subject > 适配器 scene > 适配器 subject > 适配器 id
  function sceneOf(){
    var a=runtime.adapter; if(!a) return null;
    var keys=[runtime.mode&&runtime.mode.subject,a.scene,a.subject,a.id].map(alias);
    for(var i=0;i<scenes.length;i++){
      var sid=alias(scenes[i].subject), snm=alias(scenes[i].id);
      for(var j=0;j<keys.length;j++){
        if(keys[j]&&(keys[j]===sid||keys[j]===snm)) return scenes[i];
      }
    }
    return null;
  }

  function paintScene(){
    var cv=q('[data-base="scene"]');
    if(!cv||!deps.scene||!deps.scene.create) return null;
    var d=sceneOf(); if(!d) return null;
    try{
      runtime.scene=runtime.scene&&runtime.scene.canvas===cv?runtime.scene:deps.scene.create(cv);
      return d.draw(runtime.mode,runtime.params,runtime.last,runtime.scene);
    }catch(e){ runtime.errors.push('scene: '+(e&&e.message)); return null; }
  }

  function q(sel){ return runtime.el&&runtime.el.querySelector?runtime.el.querySelector(sel):null; }

  function render(){
    if(!runtime.el||!runtime.mode) return;
    var m=runtime.mode;
    if(deps.controls&&q('[data-base="controls"]')) q('[data-base="controls"]').innerHTML=deps.controls.controlsHtml(m,runtime.params,{prefix:prefix});
    if(deps.shell){
      if(q('[data-base="steps"]')) q('[data-base="steps"]').innerHTML=deps.shell.stepsHtml(m.steps,runtime.session?runtime.session.step:0);
      if(q('[data-base="metrics"]')) q('[data-base="metrics"]').innerHTML=deps.shell.metricsHtml((runtime.last&&runtime.last.metrics)||[]);
      if(q('[data-base="summary"]')) q('[data-base="summary"]').textContent=deps.shell.summaryLine(m);
    }
    if(q('[data-base="error"]')){
      var e=m.error, LF=String.fromCharCode(10);
      q('[data-base="error"]').textContent=e?('常见错误：'+(e.short||'')+LF+(e.label||'')+LF+'纠正：'+(e.fix||'')):'';
    }
    if(q('[data-base="intro"]')) q('[data-base="intro"]').textContent=m.intro||'';
    if(q('[data-base="hint"]')) q('[data-base="hint"]').textContent=hint();
    if(q('[data-base="verdict"]')){
      var v=q('[data-base="verdict"]');
      if(runtime.lastVerdict){ v.hidden=false; v.textContent=runtime.lastVerdict.hit?'预测命中':'与实测不符'; }
      else v.hidden=true;
    }
    if(q('[data-base="formula"]')) q('[data-base="formula"]').textContent=(typeof m.formula==='function')?(m.formula(runtime.params,runtime.last)||''):(m.formula||'');
    if(q('[data-base="scene"]')) paintScene();
    if(q('[data-base="summary-text"]')){
      var s=summary();
      q('[data-base="summary-text"]').textContent=s?('运行 '+s.runs+' 次 · 预测 '+s.preds+' 次（命中 '+s.hits+'）· 错误 '+s.errors+' 次'):'还没有运行记录。';
    }
  }

  function mount(el){
    runtime.el=el||null;
    if(el&&el.addEventListener){
      el.addEventListener('input',function(e){
        var k=e.target&&e.target.getAttribute?e.target.getAttribute('data-k'):null;
        if(k) setParam(k,e.target.value);
      });
      el.addEventListener('change',function(e){
        var k=e.target&&e.target.getAttribute?e.target.getAttribute('data-k'):null;
        if(k) setParam(k,e.target.value);
      });
      el.addEventListener('click',function(e){
        var a=e.target&&e.target.getAttribute?e.target.getAttribute('data-base-action'):null;
        if(a==='run') run();
        else if(a==='reset') reset();
      });
    }
    render();
    return runtime;
  }

  if(modes.length) setMode(modes[0].id);

  runtime.setMode=setMode;
  runtime.setParam=setParam;
  runtime.predict=predict;
  runtime.run=run;
  runtime.preview=preview;
  runtime.sceneState=function(){ return runtime.scene; };
  runtime.scenes=scenes;
  runtime.reset=reset;
  runtime.state=state;
  runtime.summary=summary;
  runtime.csv=csv;
  runtime.hint=hint;
  runtime.render=render;
  runtime.mount=mount;
  runtime.modes=modes;
  runtime.adapters=adapters;
  return runtime;
}

function clone(o){ var r={},k; for(k in (o||{})){ if(Object.prototype.hasOwnProperty.call(o,k)) r[k]=o[k]; } return r; }
function clamp(v,min,max){ if(min!=null&&v<min) v=min; if(max!=null&&v>max) v=max; return v; }

return {
  version:VERSION,
  contract:function(){ return CONTRACT; },
  validateMode:validateMode,
  validateAdapter:validateAdapter,
  create:create
};
});
