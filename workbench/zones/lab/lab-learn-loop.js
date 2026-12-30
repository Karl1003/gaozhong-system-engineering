(function(root, factory){
  if(typeof module==='object'&&module.exports){ module.exports=factory(); }
  else { root.LabLearnLoop=factory(); }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

function clone(o){ var r={},k; for(k in (o||{})){ if(Object.prototype.hasOwnProperty.call(o,k)) r[k]=o[k]; } return r; }
function num(v){ var m=String(v==null?'':v).match(/-?[0-9]+(?:\.[0-9]+)?/); return m?parseFloat(m[0]):NaN; }
function clamp(v,min,max){ if(min!=null&&v<min) v=min; if(max!=null&&v>max) v=max; return v; }

function controlOf(mode,k){
  var list=(mode&&typeof mode.controls!=='function'&&mode.controls)||[],i;
  for(i=0;i<list.length;i++){ if(list[i].k===k) return list[i]; }
  return null;
}

function createSession(mode){
  return {
    modeId:mode&&mode.id||'', prefix:mode&&mode.prefix||'',
    step:0, params:clone(mode&&mode.init||{}),
    runs:[], preds:[], errors:[], startedAt:null, finished:false
  };
}

function start(session){
  if(session&&!session.startedAt) session.startedAt=Date.now();
  return session;
}

function setParam(session, mode, k, v){
  var c=controlOf(mode,k);
  if(!session||!c) return {ok:false,reason:'no-control'};
  var val=(c.type==='select')?String(v):clamp(Number(v),c.min==null?null:Number(c.min),c.max==null?null:Number(c.max));
  if(c.type!=='select'&&!isFinite(val)) return {ok:false,reason:'not-number'};
  session.params[k]=val;
  return {ok:true,k:k,value:val};
}

function predict(session, target, value){
  if(!session) return null;
  var p={target:String(target),value:value,at:session.runs.length};
  session.preds.push(p);
  return p;
}

function commitRun(session, result, opts){
  opts=opts||{};
  if(!session) return null;
  var run={
    index:session.runs.length, params:clone(session.params),
    status:(result&&result.status)||'', tone:(result&&result.tone)||'',
    metrics:(result&&result.metrics)||[], result:(result&&result.result)||'',
    step:(result&&typeof result.step==='number')?result.step:session.step
  };
  session.runs.push(run);
  var pending=null,i;
  for(i=session.preds.length-1;i>=0;i--){
    var cand=session.preds[i];
    if(cand.at===run.index&&cand.hit===undefined){ pending=cand; break; }
  }
  var verdict=null;
  if(pending){
    var hit=false,actual=null,j;
    for(j=0;j<run.metrics.length;j++){
      if(String(run.metrics[j].label)===String(pending.target)){
        actual=num(run.metrics[j].value);
        var pv=Number(pending.value);
        var tol=opts.tolerance==null?0.02:Number(opts.tolerance);
        if(isFinite(actual)&&isFinite(pv)){
          hit=Math.abs(actual-pv)<=Math.max(Math.abs(actual),1)*tol;
        }
        break;
      }
    }
    verdict={hit:hit,target:pending.target,predicted:pending.value,actual:actual};
    session.preds[session.preds.indexOf(pending)].hit=hit;
    session.preds[session.preds.indexOf(pending)].actual=actual;
  }
  if(run.tone==='bad') session.errors.push({index:run.index,status:run.status});
  return {run:run,verdict:verdict};
}

function diagnose(mode, params, result){
  if(params&&params.err&&mode&&mode.error){
    return {kind:'error-demo',label:mode.error.label,consequence:mode.error.consequence,fix:mode.error.fix,short:mode.error.short};
  }
  if(result&&result.tone==='bad') return {kind:'bad-run',status:result.status,message:result.result};
  return null;
}

function advance(session, mode){
  if(!session||!mode) return session;
  var total=(mode.steps||[]).length;
  var at=(session.runs.length?session.runs[session.runs.length-1].step:session.step);
  session.step=Math.min(total,Math.max(session.step,at+1));
  session.finished=total>0&&session.step>=total;
  return session;
}

function hint(session, mode){
  if(!session||!mode) return '';
  var steps=mode.steps||[];
  if(session.step>=steps.length) return '已走完全部步骤：回看读数与小结，再换参数重做一次对照。';
  return '第 '+(session.step+1)+'/'+steps.length+' 步：'+steps[session.step];
}

function summary(session, mode){
  if(!session) return null;
  var total=(mode&&mode.steps||[]).length;
  var hits=session.preds.filter(function(p){ return p.hit===true; }).length;
  return {
    modeId:session.modeId, runs:session.runs.length, errors:session.errors.length,
    preds:session.preds.length, hits:hits,
    accuracy:session.preds.length?Math.round(hits/session.preds.length*1000)/1000:null,
    stepsDone:session.step, stepsTotal:total, finished:!!session.finished,
    durationMs:session.startedAt?Date.now()-session.startedAt:0
  };
}

function csvRows(session){
  var rows=[['序号','步骤','参数','状态','预测','实测','命中']],i;
  for(i=0;i<(session&&session.runs||[]).length;i++){
    var r=session.runs[i];
    var p=session.preds[i]||null;
    var keys=Object.keys(r.params);
    rows.push([String(i+1),String(r.step+1),keys.map(function(k){return k+'='+r.params[k];}).join(' '),r.status||'',p?String(p.value):'',p&&p.actual!=null?String(p.actual):'',p?(p.hit?'是':'否'):'']);
  }
  return rows;
}

return {
  version:'1.0.0',
  createSession:createSession,
  start:start,
  setParam:setParam,
  predict:predict,
  commitRun:commitRun,
  diagnose:diagnose,
  advance:advance,
  hint:hint,
  summary:summary,
  csvRows:csvRows
};
});
