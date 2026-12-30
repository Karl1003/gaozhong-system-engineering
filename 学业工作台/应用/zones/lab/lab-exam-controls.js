(function(root, factory){
  if(typeof module==='object'&&module.exports){ module.exports=factory(); }
  else { root.LabExamControls=factory(); }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

function esc(s){
  return String(s==null?'':s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function controlList(mode, params){
  if(!mode) return [];
  if(typeof mode.controls==='function'){
    try{ return mode.controls(params||{})||[]; }catch(e){ return []; }
  }
  return mode.controls||[];
}

function optionHtml(options, value){
  return (options||[]).map(function(o){
    var v=String(o[0]), t=String(o[1]);
    var sel=String(value)===v?' selected':'';
    return '<option value="'+esc(v)+'"'+sel+'>'+esc(t)+'</option>';
  }).join('');
}

function controlHtml(c, params, prefix){
  var id=prefix+'_'+c.k;
  if(c.type==='select'){
    return '<div class="exam-ctrl"><label for="'+esc(id)+'">'+esc(c.label)+'</label>'+
      '<select id="'+esc(id)+'" data-k="'+esc(c.k)+'">'+optionHtml(c.options, params[c.k])+'</select>'+
      '<span class="exam-readout" data-v="'+esc(c.k)+'">'+esc(c.hint||'')+'</span></div>';
  }
  var v=params[c.k];
  var text=c.fmt?c.fmt(v):String(v);
  return '<div class="exam-ctrl"><label for="'+esc(id)+'">'+esc(c.label)+'</label>'+
    '<input id="'+esc(id)+'" type="range" data-k="'+esc(c.k)+'" min="'+esc(c.min)+'" max="'+esc(c.max)+'" step="'+esc(c.step)+'" value="'+esc(v)+'">'+
    '<span class="exam-readout" data-v="'+esc(c.k)+'">'+esc(text)+'</span></div>';
}

function controlsHtml(mode, params, opts){
  opts=opts||{};
  var prefix=opts.prefix||'exam';
  return controlList(mode, params).map(function(c){ return controlHtml(c, params||{}, prefix); }).join('');
}

function controlState(mode, params){
  return controlList(mode, params).map(function(c){
    var v=(params||{})[c.k];
    var text=c.type==='select'?(c.hint||''):(c.fmt?c.fmt(v):String(v));
    return {k:c.k, type:c.type||'range', value:c.type==='select'?String(v):v, text:text};
  });
}

function applyValue(control, raw){
  if(!control) return raw;
  if(control.type==='select') return String(raw);
  var v=Number(raw);
  if(!isFinite(v)) v=0;
  var min=control.min==null?-Infinity:Number(control.min);
  var max=control.max==null?Infinity:Number(control.max);
  return Math.min(max,Math.max(min,v));
}

return {
  version:'1.0.0',
  esc:esc,
  controlList:controlList,
  controlHtml:controlHtml,
  controlsHtml:controlsHtml,
  controlState:controlState,
  applyValue:applyValue
};
});
