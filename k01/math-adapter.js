(function(root, factory){
  if(typeof module==='object'&&module.exports){ module.exports=factory(); }
  else { root.LabAdapterMath=factory(); }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
// 数学适配器：模式自带 calc；draw 可选
return {
  id:'math', subject:'math', label:'数学',
  calc:function(mode,params){ return mode.calc(params); },
  draw:function(mode,ctx,w,h,params,result){ if(mode.draw) mode.draw(ctx,w,h,params,result); }
};
});
