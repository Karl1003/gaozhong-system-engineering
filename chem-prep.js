(function(){
  'use strict';
  var T=window.LabTools, $=T.$, $$=T.$$;
  var steps=[
    {title:'计算', desc:'n = cV = 1.00 mol·L⁻¹ × 0.100 L = 0.100 mol；m = nM = 0.100 mol × 58.5 g·mol⁻¹ = 5.85 g', action:'确认计算：需称取 NaCl 5.85 g', msg:'计算完成：配制 100 mL 1.00 mol·L⁻¹ NaCl 溶液需要 0.100 mol NaCl，即 5.85 g。'},
    {title:'称量', desc:'用电子天平称取 5.85 g NaCl 固体（托盘天平只能称到 5.9 g，误差较大）', action:'用电子天平称取 5.85 g NaCl', msg:'已称取 5.85 g NaCl 固体，转移至烧杯中。'},
    {title:'溶解', desc:'向烧杯中加入约 50 mL 蒸馏水，用玻璃棒搅拌，使 NaCl 完全溶解', action:'加入约 50 mL 蒸馏水并搅拌溶解', msg:'NaCl 完全溶解，得到无色澄清溶液；搅拌可加快溶解，但不可用玻璃棒用力捣碎固体。'},
    {title:'转移', desc:'将烧杯中的溶液沿玻璃棒引流注入 100 mL 容量瓶，玻璃棒下端靠在容量瓶内壁刻度线以下', action:'用玻璃棒引流转移至容量瓶', msg:'溶液已沿玻璃棒引流转移至 100 mL 容量瓶；再用少量蒸馏水洗涤烧杯和玻璃棒 2–3 次，洗涤液一并转入容量瓶。'},
    {title:'定容', desc:'先加水至刻度线 1–2 cm 处，改用胶头滴管滴加蒸馏水，平视时凹液面最低处与刻度线相切', action:'改用胶头滴管定容至刻度线', msg:'已用胶头滴管定容至 100 mL 刻度线，平视时凹液面最低处与刻度线相切；仰视会使 V 偏大、c 偏低，俯视会使 V 偏小、c 偏高。'},
    {title:'摇匀', desc:'盖好瓶塞，用食指顶住瓶塞、另一只手托住瓶底，反复上下颠倒摇匀', action:'盖好瓶塞，上下颠倒摇匀', msg:'摇匀完成：得到 100 mL 1.00 mol·L⁻¹ NaCl 溶液。摇匀后液面略低于刻度线属正常现象，不再补加水。'}
  ];
  var prep={step:0};
  function renderPrepArt(){
    var s=prep.step, done=s>=6;
    var beakerLiquid=(s>=2&&s<4)?54:0;
    var flaskH=s<3?0:(s===3?78:(s===4?112:120));
    var solid=(s>=2&&s<3);
    $('#prepArt').innerHTML='<svg viewBox="0 0 460 320" role="img" aria-label="配制溶液装置">'+
      '<defs><linearGradient id="pglass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff7ff" stop-opacity=".16"/><stop offset="1" stop-color="#9fd8ff" stop-opacity=".05"/></linearGradient><clipPath id="pflask"><path d="M336 108 L348 108 L348 160 L300 250 Q294 274 322 274 L416 274 Q444 274 438 250 L390 160 L390 108 L402 108 Z"/></clipPath></defs>'+
      '<line x1="28" y1="284" x2="432" y2="284" stroke="#33475c" stroke-width="3"/>'+
      '<text x="36" y="42" fill="#e6edf3" font-size="14">配制 100 mL 1.00 mol·L⁻¹ NaCl 溶液</text>'+
      '<text x="36" y="63" fill="#8b9bb0" font-size="12">'+(done?'已完成：定容、摇匀':'当前：'+steps[s].title)+'</text>'+
      
      '<g opacity="'+(s<=2?1:.42)+'">'+
      '<rect x="38" y="230" width="112" height="34" rx="5" fill="#1b2430" stroke="#9fd8ff" stroke-width="1.6"/>'+
      '<rect x="52" y="238" width="52" height="16" rx="2" fill="#0a0e14" stroke="#3a4d64"/>'+
      '<text x="57" y="250" fill="#bff3df" font-size="10" font-family="Consolas,monospace">'+(s>=1?'5.85 g':'0.00 g')+'</text>'+
      '<path d="M112 238 L138 226 L138 244 Z" fill="#3a4b60" stroke="#9fd8ff" stroke-width="1.4"/>'+
      '<text x="58" y="278" fill="#8b9bb0" font-size="11">电子天平</text></g>'+
      
      '<path d="M176 164 L264 164 L262 272 Q262 280 252 280 L188 280 Q178 280 178 272 Z" fill="url(#pglass)" stroke="#9fd8ff" stroke-opacity=".75" stroke-width="2.4"/>'+
      (beakerLiquid?'<rect x="181" y="'+(276-beakerLiquid)+'" width="78" height="'+beakerLiquid+'" fill="rgba(120,190,245,.4)"/>':'')+
      (solid?'<g fill="#e6edf3"><circle cx="204" cy="268" r="3"/><circle cx="220" cy="272" r="3"/><circle cx="238" cy="268" r="3"/><circle cx="228" cy="274" r="2.5"/></g>':'')+
      '<line x1="178" y1="190" x2="190" y2="190" stroke="#9fd8ff" stroke-opacity=".6"/><line x1="178" y1="212" x2="186" y2="212" stroke="#9fd8ff" stroke-opacity=".6"/>'+
      '<text x="192" y="300" fill="#8b9bb0" font-size="11">烧杯（50 mL 水）</text>'+
      
      (s>=2&&s<=3?'<line x1="182" y1="150" x2="256" y2="266" stroke="#dff7ff" stroke-width="3" stroke-linecap="round"/>':'')+
      
      '<path d="M336 108 L348 108 L348 160 L300 250 Q294 274 322 274 L416 274 Q444 274 438 250 L390 160 L390 108 L402 108" fill="url(#pglass)" stroke="#9fd8ff" stroke-opacity=".8" stroke-width="2.4"/>'+
      '<rect x="320" y="'+(270-flaskH)+'" width="100" height="'+flaskH+'" fill="rgba(120,190,245,.36)" clip-path="url(#pflask)" opacity=".85"/>'+
      '<line x1="348" y1="152" x2="390" y2="152" stroke="#e0a84f" stroke-width="1.5"/>'+
      '<text x="396" y="155" fill="#e0a84f" font-size="11">刻度线</text>'+
      (s===4?'<g><path d="M370 52 L370 92" stroke="#dff7ff" stroke-width="3"/><ellipse cx="370" cy="48" rx="8" ry="10" fill="#3a4b60" stroke="#9fd8ff" stroke-width="1.4"/><circle cx="370" cy="98" r="3.5" fill="#9fd8ff"/></g>':'')+
      '<text x="326" y="300" fill="#8b9bb0" font-size="11">100 mL 容量瓶</text>'+
      (done?'<g><circle cx="418" cy="62" r="18" fill="rgba(78,203,143,.16)" stroke="#4ecb8f" stroke-width="1.6"/><path d="M410 62 L416 68 L427 56" fill="none" stroke="#bff3df" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>':'')+
      '</svg>';
  }
  function renderPrep(){
    T.setFlow('prepFlow', prep.step<6?prep.step:5, prep.step<6?prep.step:6);
    $('#prepSteps').innerHTML=steps.map(function(s,i){
      var cls=i<prep.step?'done':(i===prep.step?'on':'');
      var picked=i<prep.step;
      var detail=picked?'<small style="color:var(--green)">'+s.msg+'</small>':(i===prep.step?'<small>'+s.desc+'</small>':'<small>'+s.title+'</small>');
      return '<div class="step '+cls+'"><span class="step-n">'+(picked?'✓':(i+1))+'</span><div class="step-b"><b>'+s.title+'</b>'+detail+'</div></div>';
    }).join('');
    var done=prep.step>=6;
    $('#prepTag').textContent='步骤 '+Math.min(prep.step+1,6)+' / 6';
    $('#prepState').textContent=done?'已完成':(prep.step===0?'未开始':'进行中');
    $('#prepVol').textContent=done?'100 mL':(prep.step===3?'约 50 mL':(prep.step===4?'100 mL':'0 mL'));
    $('#prepConc').textContent=done?'1.00 mol·L⁻¹':'—';
    $('#prepMsg').textContent=done?steps[5].msg:steps[prep.step].msg;
    $('#prepEq').textContent=done?'c = n / V = 0.100 mol / 0.100 L = 1.00 mol·L⁻¹':steps[prep.step].desc;
    var btn=$('#prepNext');
    btn.textContent=done?'已完成全部步骤':steps[prep.step].action;
    btn.disabled=done;
    renderPrepArt();
  }
  $('#prepNext').addEventListener('click',function(){
    if(prep.step>=6) return;
    prep.step++; renderPrep();
  });
  $('#prepReset').addEventListener('click',function(){ prep.step=0; renderPrep(); });
  $('#prepSave').addEventListener('click',function(){
    var done=prep.step>=6;
    window.LabNotebook.add({lab:'化学',experiment:'配制一定物质的量浓度溶液',summary:'100 mL 1.00 mol·L⁻¹ NaCl；步骤 '+Math.min(prep.step,6)+' / 6'+(done?'（已完成，c=1.00 mol·L⁻¹）':'（进行中）')});
  });
  window.ChemPrep={steps:steps.map(function(s){return s.title;}),state:function(){return {step:prep.step,done:prep.step>=6};},next:function(){if(prep.step<steps.length){prep.step++;renderPrep();}return prep.step;},reset:function(){prep.step=0;renderPrep();}};
  renderPrep();
})();