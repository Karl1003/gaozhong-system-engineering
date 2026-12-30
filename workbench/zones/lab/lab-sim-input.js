(function(root, factory){
  if(typeof module==='object'&&module.exports){ module.exports=factory(); }
  else { root.LabSimInput=factory(); }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

var FULLWIDTH=/[\uFF01-\uFF5E]/g;

function toHalf(s){
  return String(s==null?'':s)
    .replace(FULLWIDTH,function(c){ return String.fromCharCode(c.charCodeAt(0)-0xFEE0); })
    .replace(/\u3000/g,' ');
}

function normalize(text){
  return toHalf(String(text==null?'':text).trim())
    .replace(/[，]/g,',').replace(/[；]/g,';').replace(/[：]/g,':')
    .replace(/[（]/g,'(').replace(/[）]/g,')')
    .replace(/[。]/g,'.')
    .replace(/\s+/g,' ');
}

var BASE_UNITS=[
  {dim:'mass',factor:1,names:['kg','千克','公斤']},
  {dim:'mass',factor:0.001,names:['g','克']},
  {dim:'force',factor:1,names:['N','牛']},
  {dim:'length',factor:1,names:['m','米']},
  {dim:'length',factor:0.01,names:['cm','厘米']},
  {dim:'time',factor:1,names:['s','秒']},
  {dim:'angle',factor:1,names:['°','度']},
  {dim:'speed',factor:1,names:['m/s','m·s⁻¹','米每秒','米/秒','ms-1']},
  {dim:'accel',factor:1,names:['m/s²','m·s⁻²','米每二次方秒']},
  {dim:'volume',factor:0.001,names:['L','升']},
  {dim:'volume',factor:0.000001,names:['mL','毫升']},
  {dim:'conc',factor:1,names:['mol/L','mol·L⁻¹']},
  {dim:'percent',factor:1,names:['%']}
];

function compileUnits(extra){
  var list=BASE_UNITS.slice();
  (extra||[]).forEach(function(u){ list.push(u); });
  var flat=[];
  list.forEach(function(u){
    u.names.forEach(function(n){ flat.push({dim:u.dim,factor:u.factor,name:n}); });
  });
  flat.sort(function(a,b){ return b.name.length-a.name.length; });
  return flat;
}

var UNIT_TABLE=compileUnits();
var UNIT_RE=new RegExp('('+UNIT_TABLE.map(function(u){
  return u.name.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&');
}).join('|')+')(?![a-zA-Z0-9·\\/⁻¹²])','g');

function unitOf(name){
  for(var i=0;i<UNIT_TABLE.length;i++){ if(UNIT_TABLE[i].name===name) return UNIT_TABLE[i]; }
  return null;
}

function quantities(text,opts){
  opts=opts||{};
  var s=toHalf(String(text==null?'':text));
  var units=opts.units?compileUnits(opts.units):UNIT_TABLE;
  var re=new RegExp('(-?[0-9]+(?:\\.[0-9]+)?)\\s*('+units.map(function(u){
    return u.name.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&');
  }).join('|')+')(?![a-zA-Z0-9·\\/⁻¹²])','g');
  var out=[],m;
  while((m=re.exec(s))){
    var pre=s.slice(Math.max(0,m.index-8),m.index);
    if(/(?:^|[^a-zA-Z])g\s*[=＝取为是]\s*$/.test(pre)) continue;
    var u=null;
    for(var i=0;i<units.length;i++){ if(units[i].name===m[2]){ u=units[i]; break; } }
    if(!u) continue;
    var raw=parseFloat(m[1]);
    out.push({
      raw:raw, unit:m[2], dim:u.dim, value:raw*u.factor,
      base:unitNameOfDim(u.dim), index:m.index, text:m[0]
    });
  }
  return out;
}

function unitNameOfDim(dim){
  var map={mass:'kg',force:'N',length:'m',time:'s',angle:'°',speed:'m/s',accel:'m/s²',volume:'L',conc:'mol/L',percent:'%'};
  return map[dim]||dim;
}

function ruleScore(rule,s){
  if(rule&&rule.all){ return rule.all.every(function(r){ return r.test(s); })?3:0; }
  if(rule&&rule.any){ return rule.any.reduce(function(n,r){ return n+(r.test(s)?1:0); },0); }
  return rule.test(s)?1:0;
}

function detect(text,table){
  var s=normalize(text);
  var keys=Object.keys(table||{});
  var best=null,score=0;
  keys.forEach(function(k){
    var rules=table[k]||[];
    var hits=0;
    rules.forEach(function(r){ hits+=ruleScore(r,s); });
    if(hits>score){ score=hits; best=k; }
  });
  return best?{key:best,score:score}:null;
}

function splitCommands(text){
  return normalize(text).split(/[,;.\n]+|然后/).map(function(x){ return x.trim(); }).filter(Boolean);
}

function classifyAction(seg,table){
  var s=String(seg||'').trim();
  var list=table||[];
  for(var i=0;i<list.length;i++){
    if(list[i].test(s)){
      var q=quantities(s)[0]||null;
      return {action:list[i].name,param:list[i].param||null,value:q?q.value:null,unit:q?q.unit:null,text:s};
    }
  }
  return {action:'unknown',text:s};
}

function validateSpec(spec,schema){
  var errors=[];
  if(!spec||typeof spec!=='object') return {ok:false,errors:['spec 不是对象']};
  if(schema&&schema.version&&spec.spec!==schema.version) errors.push('spec 版本应为 '+schema.version);
  var fields=(schema&&schema.fields)||{};
  Object.keys(fields).forEach(function(name){
    var f=fields[name],v=spec[name];
    if(f.required&&(v==null||v==='')){ errors.push(name+' 缺失'); return; }
    if(v==null) return;
    if(f.type==='number'&&typeof v!=='number') errors.push(name+' 应为数字');
    if(f.type==='number'&&typeof v==='number'){
      if(f.min!=null&&v<f.min) errors.push(name+' 小于下限 '+f.min);
      if(f.max!=null&&v>f.max) errors.push(name+' 大于上限 '+f.max);
    }
    if(f.type==='enum'&&f.values&&f.values.indexOf(v)<0) errors.push(name+' 不在枚举 '+f.values.join('|'));
    if(f.type==='string'&&typeof v!=='string') errors.push(name+' 应为字符串');
  });
  if(schema&&schema.allowExtra===false){
    Object.keys(spec).forEach(function(k){ if(!fields[k]&&k!=='spec') errors.push(k+' 为未知字段'); });
  }
  return {ok:errors.length===0,errors:errors};
}

function lineart(img,opts){
  opts=opts||{};
  if(typeof document==='undefined'||!img) return null;
  try{
    var sw=img.naturalWidth||img.width||1, sh=img.naturalHeight||img.height||1;
    var scale=Math.min(1,(opts.max||520)/Math.max(sw,sh));
    var w=Math.max(1,Math.round(sw*scale)), h=Math.max(1,Math.round(sh*scale));
    var c=document.createElement('canvas'); c.width=w; c.height=h;
    var x=c.getContext('2d',{willReadFrequently:true});
    x.drawImage(img,0,0,w,h);
    var d=x.getImageData(0,0,w,h), a=d.data;
    var rs=[],gs=[],bs=[],sx=Math.max(1,Math.floor(w/32)),sy=Math.max(1,Math.floor(h/32)),px,py;
    for(px=0;px<w;px+=sx){ var ti=px*4,bi=((h-1)*w+px)*4; rs.push(a[ti],a[bi]); gs.push(a[ti+1],a[bi+1]); bs.push(a[ti+2],a[bi+2]); }
    for(py=0;py<h;py+=sy){ var li=py*w*4,ri=(py*w+w-1)*4; rs.push(a[li],a[ri]); gs.push(a[li+1],a[ri+1]); bs.push(a[li+2],a[ri+2]); }
    function med(arr){ arr.sort(function(m,n){return m-n;}); return arr[Math.floor(arr.length/2)]; }
    var br=med(rs),bg=med(gs),bb=med(bs);
    for(var i=0;i<a.length;i+=4){
      var r=a[i],g=a[i+1],b=a[i+2],al=a[i+3]/255;
      var dr=r-br,dg=g-bg,db=b-bb;
      var dist=Math.sqrt(dr*dr+dg*dg+db*db)/441.67;
      var ink=Math.max(0,Math.min(1,(dist-0.07)/0.5));
      if(ink<=0){ a[i+3]=0; continue; }
      ink=Math.min(1,Math.pow(ink,0.85)*1.16);
      var cr=Math.round(166+70*ink),cg=Math.round(203+36*ink),cb=Math.round(224+22*ink);
      var mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx>0?(mx-mn)/mx:0;
      if(sat>0.24){ cr=Math.min(248,Math.round(92+0.58*r)); cg=Math.min(248,Math.round(92+0.58*g)); cb=Math.min(248,Math.round(92+0.58*b)); }
      a[i]=cr; a[i+1]=cg; a[i+2]=cb; a[i+3]=Math.round(Math.min(1,ink*1.05)*al*255);
    }
    x.putImageData(d,0,0);
    return c;
  }catch(err){ return null; }
}

var adapters={};
function registerAdapter(name,cfg){ adapters[name]=cfg||{}; return adapters[name]; }
function adapter(name){ return adapters[name]||null; }

return {
  version:'1.0.0',
  normalize:normalize,
  quantities:quantities,
  detect:detect,
  splitCommands:splitCommands,
  classifyAction:classifyAction,
  validateSpec:validateSpec,
  lineart:lineart,
  registerAdapter:registerAdapter,
  adapter:adapter,
  units:BASE_UNITS
};
});
