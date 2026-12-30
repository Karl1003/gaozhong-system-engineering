(function(root, factory){
  if(typeof module==='object'&&module.exports){ module.exports=factory(); }
  else { root.LabDemoModes=factory(); }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

var g=9.8;

var phyIncline={
  id:'phy-incline', subject:'phy', prefix:'demoPhy', title:'斜面加速度', code:'DEMO-PHY', predictTarget:'加速度 a',
  tag:'物理 · 相互作用与牛顿运动定律',
  intro:'物块沿粗糙斜面下滑，改变倾角、摩擦因数与质量，观察加速度。',
  steps:['读题：物块沿粗糙斜面下滑','先猜加速度 a','调参并运行','读数与预测对比','解释：质量为什么不影响 a'],
  init:{theta:30,mu:0.2,m:200,err:false},
  controls:[
    {k:'theta',label:'斜面倾角 θ',min:10,max:45,step:1,fmt:function(v){return v+' °';}},
    {k:'mu',label:'动摩擦因数 μ',min:0,max:0.5,step:0.01,fmt:function(v){return Number(v).toFixed(2);}},
    {k:'m',label:'物块质量 m',min:100,max:500,step:50,fmt:function(v){return v+' g';}}
  ],
  formula:function(p){ var th=p.theta*Math.PI/180, a=g*(Math.sin(th)-p.mu*Math.cos(th));
    return 'a = g(sinθ − μcosθ) = 9.8 × (sin'+p.theta+'° − '+Number(p.mu).toFixed(2)+' × cos'+p.theta+'°) = '+a.toFixed(2)+' m/s²'; },
  error:{short:'忘记考虑摩擦',label:'把斜面当成光滑面，直接用 a = g sinθ',consequence:'读数比真实值偏大。',fix:'先判断 μ 是否为 0，再用 a = g(sinθ − μcosθ)。'},
  calc:function(p){
    var th=p.theta*Math.PI/180, a=g*(Math.sin(th)-p.mu*Math.cos(th));
    return {status:a>0.01?'下滑加速':'保持静止（摩擦足够）',tone:a>0.01?'ok':'warn',
      metrics:[{label:'加速度 a',value:a.toFixed(2),tone:a>0.01?'ok':'warn'},
               {label:'摩擦力 f',value:(p.mu*(p.m/1000)*g*Math.cos(th)).toFixed(2)},
               {label:'重力沿斜面 mg sinθ',value:((p.m/1000)*g*Math.sin(th)).toFixed(2)}],
      result:'θ='+p.theta+'°，μ='+Number(p.mu).toFixed(2)+'，a='+a.toFixed(2)+' m/s²'};
  }
};

var mathQuad={
  id:'math-quad', subject:'math', prefix:'demoMath', title:'二次函数顶点式', code:'DEMO-MATH', predictTarget:'判别式 Δ',
  tag:'数学 · 函数与图象',
  intro:'y = a(x − h)² + k，改变 a、h、k，观察顶点、判别式与 f(0)。',
  steps:['读图：顶点式 y=a(x−h)²+k','先猜判别式 Δ','调 a/h/k 并运行','读数与预测对比','说明 a 对开口与 Δ 的影响'],
  init:{a:1,h:0,k:0,err:false},
  controls:[
    {k:'a',label:'二次项系数 a',min:-2,max:2,step:0.1,fmt:function(v){return Number(v).toFixed(1);}},
    {k:'h',label:'顶点横坐标 h',min:-3,max:3,step:0.1,fmt:function(v){return Number(v).toFixed(1);}},
    {k:'k',label:'顶点纵坐标 k',min:-2,max:2,step:0.1,fmt:function(v){return Number(v).toFixed(1);}}
  ],
  formula:function(p){ var d=-4*Number(p.a)*Number(p.k);
    return 'Δ = −4ak = −4 × '+Number(p.a).toFixed(1)+' × '+Number(p.k).toFixed(1)+' = '+d.toFixed(2); },
  error:{short:'把 k 当成 Δ',label:'把顶点纵坐标 k 当成判别式',consequence:'判别式算错，根的个数判断随之出错。',fix:'Δ = −4ak（顶点式），不是 k。'},
  calc:function(p){
    var a=Number(p.a),h=Number(p.h),k=Number(p.k),d=-4*a*k;
    return {status:d>0?'两个不等实根':(d===0?'两个相等实根':'无实根'),tone:'ok',
      metrics:[{label:'判别式 Δ',value:d.toFixed(2),tone:d===0?'warn':''},
               {label:'顶点 V',value:'('+h.toFixed(1)+', '+k.toFixed(1)+')'},
               {label:'f(0)',value:(a*h*h+k).toFixed(2)}],
      result:'a='+a.toFixed(1)+'，h='+h.toFixed(1)+'，k='+k.toFixed(1)+'；Δ='+d.toFixed(2)};
  }
};

return {phy:[phyIncline], math:[mathQuad]};
});
