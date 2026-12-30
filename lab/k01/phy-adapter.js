(function(root, factory){
  if(typeof module==='object'&&module.exports){ module.exports=factory(); }
  else { root.LabAdapterPhy=factory(); }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
// 物理适配器：模式自带 calc/draw，基座只做转发；保留后续替换为共用物理内核的接缝
return {
  id:'phy', subject:'physics', label:'物理',
  calc:function(mode,params){ return mode.calc(params,1); },
  draw:function(mode,ctx,w,h,params,result){ if(mode.draw) mode.draw(ctx,w,h,params,result); }
};
});
