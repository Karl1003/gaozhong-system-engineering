(function(){
  'use strict';
  function defaults(rec){
    var pv={};
    (rec.params||[]).forEach(function(p){ pv[p.key]=p.value; });
    return pv;
  }
  function metrics(list){ return list.map(function(m){ return {k:m[0],v:m[1]}; }); }
  function compute(rec,pv){
    var v=pv||defaults(rec);
    var eq=rec.eq, metricsOut=[], obs='', warn='';
    if(rec.id==='ohm'){
      var U=Number(v.u), R=10, I=U/R;
      metricsOut=metrics([['电压 U',U.toFixed(1)+' V'],['电流 I',I.toFixed(2)+' A'],['电阻 R = U/I',R.toFixed(1)+' Ω']]);
      obs='电压表读数 '+U.toFixed(1)+' V，电流表读数 '+I.toFixed(2)+' A；由 R = U / I 得 R = '+R.toFixed(1)+' Ω。';
      warn='电流表串联、电压表并联；电表读数量程与极性必须正确。';
    } else if(rec.id==='motion'){
      var d=Number(v.d), t=Number(v.t), sp=d/t;
      metricsOut=metrics([['位移 d',d.toFixed(2)+' m'],['时间 t',t.toFixed(2)+' s'],['平均速度 v',sp.toFixed(2)+' m·s⁻¹']]);
      obs='小车通过光电门：位移 '+d.toFixed(2)+' m，计时 '+t.toFixed(2)+' s；v = d / t = '+sp.toFixed(2)+' m·s⁻¹。';
      warn='导轨应调平，多次测量取平均值以减小偶然误差。';
    } else if(rec.id==='spring'){
      var m=Number(v.m), g=window.FullLabPhysics?window.FullLabPhysics.getG():9.8, gt=window.FullLabPhysics?window.FullLabPhysics.tag():'教材取值', gf=g.toFixed(2), F=m*g, k=50, x=F/k*100;
      metricsOut=metrics([['g 取值',gf+' m·s⁻² · '+gt],['弹力 F = mg',F.toFixed(2)+' N'],['形变量 x',x.toFixed(2)+' cm'],['劲度系数 k',k.toFixed(0)+' N·m⁻¹']]);
      obs='钩码总质量 '+m.toFixed(2)+' kg，取 g = '+gf+' m·s⁻²（'+gt+'）；重力 F = '+F.toFixed(2)+' N；弹簧伸长 x = '+x.toFixed(2)+' cm，k = F / x = '+k.toFixed(0)+' N·m⁻¹。';
      warn='必须在弹性限度内测量，逐次增加钩码并记录形变量。';
    } else if(rec.id==='optics'){
      var u=Number(v.u), f=10, vv=u*f/(u-f), mag=vv/u;
      metricsOut=metrics([['物距 u',u.toFixed(0)+' cm'],['像距 v',vv.toFixed(1)+' cm'],['放大率 v/u',mag.toFixed(2)]]);
      obs='物距 u = '+u.toFixed(0)+' cm，焦距 f = 10 cm；由 1/f = 1/u + 1/v 得像距 v = '+vv.toFixed(1)+' cm，成倒立、'+(mag>1?'放大':(mag<1?'缩小':'等大'))+'的实像。';
      warn='u > f 时成倒立实像；烛焰、透镜、光屏中心应共轴等高。';
    } else if(rec.id==='pendulum'){
      var L=Number(v.L), g=window.FullLabPhysics?window.FullLabPhysics.getG():9.8, gt=window.FullLabPhysics?window.FullLabPhysics.tag():'教材取值', gf=g.toFixed(2), T=2*Math.PI*Math.sqrt(L/g), freq=1/T;
      metricsOut=metrics([['g 取值',gf+' m·s⁻² · '+gt],['摆长 L',L.toFixed(2)+' m'],['周期 T',T.toFixed(2)+' s'],['频率 f',freq.toFixed(2)+' Hz']]);
      obs='摆长 L = '+L.toFixed(2)+' m，取 g = '+gf+' m·s⁻²（'+gt+'）；T = 2π√(L/g) = '+T.toFixed(2)+' s，f = 1/T = '+freq.toFixed(2)+' Hz。';
      warn='摆角小于 5°，从平衡位置开始计时；摆长应为悬点到摆球球心的距离。';
    } else if(rec.id==='interference'){
      var dd=Number(v.d), n=Number(v.n), lam=2*dd*1000/n;
      metricsOut=metrics([['反射镜位移 Δd',dd.toFixed(1)+' μm'],['条纹移动数 N',n.toFixed(0)+' 条'],['波长 λ = 2Δd/N',lam.toFixed(1)+' nm']]);
      obs='移动反射镜 Δd = '+dd.toFixed(1)+' μm，数得条纹移动 N = '+n.toFixed(0)+' 条；λ = 2Δd / N = '+lam.toFixed(0)+' nm。';
      warn='小功率激光严禁直视；应缓慢移动反射镜，避免条纹抖动。';
    } else if(rec.id==='spectrometer'){
      var A=Number(v.A), del=Number(v.d), rad=Math.PI/180;
      var nn=Math.sin((A+del)*rad/2)/Math.sin(A*rad/2);
      metricsOut=metrics([['顶角 A',A.toFixed(0)+'°'],['最小偏向角 δmin',del.toFixed(0)+'°'],['折射率 n',nn.toFixed(3)]]);
      obs='三棱镜顶角 A = '+A.toFixed(0)+'°，测得最小偏向角 δmin = '+del.toFixed(0)+'°；n = sin((A + δmin)/2) / sin(A/2) = '+nn.toFixed(3)+'。';
      warn='分光计需先调望远镜与平行光管共轴；最小偏向角处转动棱镜，偏向角变化最小。';
    } else if(rec.id==='malus'){
      var th=Number(v.t), rel=Math.pow(Math.cos(th*Math.PI/180),2);
      metricsOut=metrics([['检偏器夹角 θ',th.toFixed(0)+'°'],['相对光强 I/I₀',rel.toFixed(3)],['cos²θ',rel.toFixed(3)]]);
      obs='起偏器与检偏器夹角 θ = '+th.toFixed(0)+'°；由 I = I₀ cos²θ 得 I/I₀ = '+rel.toFixed(3)+'。';
      warn='激光不可直视；起偏器固定后旋转检偏器，每 10°–15° 记录一次光强。';
    } else if(rec.id==='calorimetry'){
      var mm=Number(v.m), pp=Number(v.p), tt=Number(v.t), dt=Number(v.dt);
      var c=pp*tt/(mm*dt), relErr=(c-4200)/4200*100;
      metricsOut=metrics([['质量 m',mm.toFixed(2)+' kg'],['加热功率 P',pp.toFixed(0)+' W'],['温升 ΔT',dt.toFixed(0)+' K'],['比热容 c = Pt/(mΔT)',c.toFixed(0)+' J·kg⁻¹·K⁻¹']]);
      obs='水质量 m = '+mm.toFixed(2)+' kg，加热功率 P = '+pp.toFixed(0)+' W，加热 t = '+tt.toFixed(0)+' s，温升 ΔT = '+dt.toFixed(0)+' K；c = Pt/(mΔT) = '+c.toFixed(0)+' J·kg⁻¹·K⁻¹，与 4.2×10³ 相差 '+(relErr>=0?'+':'')+relErr.toFixed(1)+'%。';
      warn='加热丝完全浸没，搅拌使温度均匀；忽略热损失时结果略偏高或偏低属正常误差。';
    } else if(rec.id==='photoelectric'){
      var l1=Number(v.l1), l2=Number(v.l2), W=Number(v.w), hc=window.FullLabPhysics?window.FullLabPhysics.getHc():1240;
      var e1=hc/l1, e2=hc/l2, u1=Math.max(0,e1-W), u2=Math.max(0,e2-W);
      var hEst=Math.abs(1.602e-19*(u1-u2)/(3e8*(1/(l2*1e-9)-1/(l1*1e-9))));
      var err=(hEst-6.626e-34)/6.626e-34*100;
      metricsOut=metrics([['波长 λ₁ / λ₂',l1.toFixed(0)+' / '+l2.toFixed(0)+' nm'],['截止电压 U₁ / U₂',u1.toFixed(2)+' / '+u2.toFixed(2)+' V'],['h 估算',(hEst*1e34).toFixed(2)+'×10⁻³⁴ J·s']]);
      obs='由 eUc = hc/λ − W 得 U₁ = '+u1.toFixed(2)+' V，U₂ = '+u2.toFixed(2)+' V；估算 h = '+hEst.toExponential(2)+' J·s，相对 6.626×10⁻³⁴ 偏差 '+err.toFixed(1)+'%。';
      warn='遮光调零；光电管接收的光应单色且强度稳定，避免杂散光影响微电流读数。';
    } else {
      obs='该配置暂无计算公式。';
    }
    return {kind:'phy',tag:'读数完成',title:rec.name,eq:eq,obs:obs,metrics:metricsOut,note:rec.note,warn:warn};
  }
  window.FullLabPhy={defaults:defaults,compute:compute};
})();