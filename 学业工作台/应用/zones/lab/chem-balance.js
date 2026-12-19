(function(){
  'use strict';
  if(!document.getElementById('chem-balance')) return;
  var T=window.LabTools, $=T.$, $$=T.$, G=9.8;
  var MASS={H:1,C:12,N:14,O:16,F:19,Na:23,S:32,Cl:35.5,B:11,Fe:56,Al:27};
  var SUBS={'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉'};
  function fmtFormula(f){ return f.replace(/\d+/g,function(n){return String(n).replace(/\d/g,function(d){return SUBS[d]})}); }
  var EQS=[
    {key:'h2o2', eq:'H₂ + O₂ → H₂O', name:'氢气燃烧', hint:'先看 H₂O 中的 O：右边每个 H₂O 只有 1 个 O，O₂ 有 2 个 O，先把 H₂O 前配 2。',
     species:[{f:'H₂',side:0,atoms:{H:2}},{f:'O₂',side:0,atoms:{O:2}},{f:'H₂O',side:1,atoms:{H:2,O:1}}], answer:[2,1,2]},
    {key:'fe3o4', eq:'Fe + O₂ → Fe₃O₄', name:'铁在氧气中燃烧', hint:'Fe₃O₄ 含 3 个 Fe、4 个 O：O 的最小公倍数是 4，O₂ 前配 2。',
     species:[{f:'Fe',side:0,atoms:{Fe:1}},{f:'O₂',side:0,atoms:{O:2}},{f:'Fe₃O₄',side:1,atoms:{Fe:3,O:4}}], answer:[3,2,1]},
    {key:'nh3', eq:'N₂ + H₂ → NH₃', name:'合成氨', hint:'NH₃ 中 H 为奇数，先配 H₂ 使 H 原子成对：2NH₃ 含 6 个 H，需要 3H₂；N₂ 前配 1。',
     species:[{f:'N₂',side:0,atoms:{N:2}},{f:'H₂',side:0,atoms:{H:2}},{f:'NH₃',side:1,atoms:{N:1,H:3}}], answer:[1,3,2]},
    {key:'ch4', eq:'CH₄ + O₂ → CO₂ + H₂O', name:'甲烷完全燃烧', hint:'先配 H：4H → 2H₂O；再数 O：右边 2 + 2 = 4 个 O，需 2O₂。',
     species:[{f:'CH₄',side:0,atoms:{C:1,H:4}},{f:'O₂',side:0,atoms:{O:2}},{f:'CO₂',side:1,atoms:{C:1,O:2}},{f:'H₂O',side:1,atoms:{H:2,O:1}}], answer:[1,2,1,2]},
    {key:'al2o3', eq:'Al + O₂ → Al₂O₃', name:'铝在氧气中燃烧', hint:'O 的最小公倍数为 6：3O₂ 与 2Al₂O₃，再配 Al 得 4Al。',
     species:[{f:'Al',side:0,atoms:{Al:1}},{f:'O₂',side:0,atoms:{O:2}},{f:'Al₂O₃',side:1,atoms:{Al:2,O:3}}], answer:[4,3,2]},
    {key:'fe2o3', eq:'Fe₂O₃ + CO → Fe + CO₂', name:'工业炼铁（高炉）', hint:'用观察法：每个 CO 夺 1 个 O 变 CO₂；Fe₂O₃ 有 3 个 O，需要 3CO，生成 3CO₂ 和 2Fe。',
     species:[{f:'Fe₂O₃',side:0,atoms:{Fe:2,O:3}},{f:'CO',side:0,atoms:{C:1,O:1}},{f:'Fe',side:1,atoms:{Fe:1}},{f:'CO₂',side:1,atoms:{C:1,O:2}}], answer:[1,3,2,3]}
  ];
  var st={idx:0, coeffs:[1,1,1], offset:0, rows:[], angle:0, targetAngle:0, raf:0, timers:[]};

  function eq(){ return EQS[st.idx]; }
  function atomKeys(e){
    var keys=[]; e.species.forEach(function(s){ Object.keys(s.atoms).forEach(function(k){ if(keys.indexOf(k)<0) keys.push(k); }); }); return keys;
  }
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a||1; }
  function gcdAll(arr){ return arr.reduce(function(g,v){ return gcd(g,v); },0); }
  function evaluate(){
    var e=eq(), left={}, right={}, massL=0, massR=0;
    atomKeys(e).forEach(function(k){ left[k]=0; right[k]=0; });
    e.species.forEach(function(s,i){
      var c=st.coeffs[i]||1;
      Object.keys(s.atoms).forEach(function(k){
        if(s.side===0) left[k]+=s.atoms[k]*c; else right[k]+=s.atoms[k]*c;
        if(s.side===0) massL+=s.atoms[k]*c*(MASS[k]||0); else massR+=s.atoms[k]*c*(MASS[k]||0);
      });
    });
    var balanced=atomKeys(e).every(function(k){ return left[k]===right[k]; });
    var g=gcdAll(st.coeffs);
    return {left:left,right:right,massL:massL,massR:massR,balanced:balanced,gcd:g,reduced:g===1};
  }
  function formulaString(e,coeffs){
    function side(side){
      return e.species.map(function(s,i){
        if(s.side!==side) return null;
        var c=coeffs[i]||1;
        return (c===1?'':c)+fmtFormula(s.f);
      }).filter(Boolean).join(' + ');
    }
    return side(0)+' → '+side(1);
  }
  function stopTimers(){ st.timers.forEach(clearTimeout); st.timers=[]; }
  function renderChips(){
    $('#balEqChips').innerHTML=EQS.map(function(e,i){
      return '<button class="model-chip '+(i===st.idx?'on':'')+'" data-eq="'+i+'">'+e.name+'</button>';
    }).join('');
  }
  function renderEquation(){
    var e=eq();
    var html='';
    e.species.forEach(function(s,i){
      if(i>0 && e.species[i-1].side!==s.side) html+='<span class="bal-arrow">→</span>';
      else if(i>0) html+='<span class="bal-plus">+</span>';
      html+='<span class="bal-term"><button type="button" class="bal-step" data-i="'+i+'" data-d="-1" aria-label="减少系数">−</button>'+
        '<input type="number" class="bal-coef" data-i="'+i+'" min="1" max="9" step="1" value="'+(st.coeffs[i]||1)+'" aria-label="'+s.f+' 的系数">'+
        '<span class="bal-formula">'+fmtFormula(s.f)+'</span>'+
        '<button type="button" class="bal-step" data-i="'+i+'" data-d="1" aria-label="增加系数">+</button></span>';
    });
    $('#balEqDisplay').innerHTML=html;
  }
  function renderAtoms(){
    var e=eq(), r=evaluate();
    $('#balAtoms').innerHTML=atomKeys(e).map(function(k){
      var ok=r.left[k]===r.right[k];
      return '<div class="bal-atom '+(ok?'ok':'bad')+'"><b>'+k+'</b><span>左 '+(r.left[k]||0)+'</span><span>右 '+(r.right[k]||0)+'</span></div>';
    }).join('');
    $('#balMassL').textContent=r.massL.toFixed(1)+' g';
    $('#balMassR').textContent=r.massR.toFixed(1)+' g';
    $('#balConserve').textContent=r.balanced?'原子守恒 ✓':'未守恒';
    $('#balConserve').style.color=r.balanced?'#4ecb8f':'#ef6b6b';
  }
  function updateState(statusText, cls, msg){
    var pill=$('#balStatus');
    pill.textContent=statusText;
    pill.className='pill'+(cls?' '+cls:'');
    if(msg!==undefined) $('#balMsg').textContent=msg;
    T.setFlow('balFlow', rStep(), -1);
  }
  function rStep(){ return st._step===undefined?1:st._step; }
  function renderRows(){
    var body=$('#balRows');
    if(!st.rows.length){ body.innerHTML='<tr><td colspan="4" class="note">还没有检查记录：配好系数后点“检查配平”</td></tr>'; $('#balCount').textContent='0 条'; return; }
    body.innerHTML=st.rows.slice(0,8).map(function(r){
      return '<tr><td>'+r.n+'</td><td>'+r.eq+'</td><td>'+(r.ok?'<span style="color:#4ecb8f">已配平</span>':'<span style="color:#f5d7a5">未配平</span>')+'</td><td>'+r.note+'</td></tr>';
    }).join('');
    $('#balCount').textContent=st.rows.length+' 条';
  }
  function setFlowStep(n){
    st._step=n;
    var steps=document.querySelectorAll('#balFlow .flow-step');
    steps.forEach(function(el,i){ el.classList.toggle('done', i<n); el.classList.toggle('on', i===n); });
    if($('#balStepTag')) $('#balStepTag').textContent='步骤 '+(n+1)+' / 4';
  }
  function sync(step){
    renderEquation(); renderAtoms();
    if(step!==undefined) setFlowStep(step);
    var r=evaluate();
    st.targetAngle=Math.max(-0.9,Math.min(0.9,(r.massL-r.massR)/Math.max(1,r.massL+r.massR)*4))*0.24;
    if(!st.raf){ st.raf=requestAnimationFrame(animate); }
    var hint=$('#balHint');
    if(hint){ hint.textContent='提示：'+eq().hint; hint.style.display='block'; }
    if($('#balEqName')) $('#balEqName').textContent=eq().name;
  }
  function animate(){
    st.raf=0;
    st.angle += (st.targetAngle-st.angle)*0.18;
    draw();
    if(Math.abs(st.targetAngle-st.angle)>0.001){ st.raf=requestAnimationFrame(animate); }
  }
  function draw(){
    var cv=$('#balCanvas');
    if(!cv || !document.getElementById('chem-balance') || getComputedStyle(document.getElementById('chem-balance')).display==='none') return;
    var size=T.fitCanvas(cv), w=size.w, h=size.h, ctx=cv.getContext('2d');
    ctx.clearRect(0,0,w,h);
    var cx=w/2, cy=h*0.28, beamL=Math.min(w*0.56,430), panDrop=Math.min(120,h*0.36);
    var a=st.angle;
    var e=eq(), r=evaluate();
    /* 支柱与底座 */
    ctx.save();
    ctx.fillStyle='#203044'; ctx.strokeStyle='#4a607a'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(cx-14,h-28); ctx.lineTo(cx+14,h-28); ctx.lineTo(cx+7,cy+12); ctx.lineTo(cx-7,cy+12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx-78,h-26); ctx.lineTo(cx+78,h-26); ctx.lineTo(cx+62,h-46); ctx.lineTo(cx-62,h-46); ctx.closePath(); ctx.fill(); ctx.stroke();
    /* 刻度弧 */
    ctx.strokeStyle='rgba(139,155,176,.35)'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.arc(cx,cy+2,54,Math.PI*0.35,Math.PI*0.65); ctx.stroke();
    for(var k=-3;k<=3;k++){
      var ang=Math.PI/2 + k*0.18;
      ctx.beginPath(); ctx.moveTo(cx+Math.cos(ang)*48,cy+2+Math.sin(ang)*48); ctx.lineTo(cx+Math.cos(ang)*58,cy+2+Math.sin(ang)*58); ctx.stroke();
    }
    /* 横梁 */
    var lx=cx-Math.cos(a)*beamL/2, ly=cy+Math.sin(a)*beamL/2;
    var rx=cx+Math.cos(a)*beamL/2, ry=cy-Math.sin(a)*beamL/2;
    var grad=ctx.createLinearGradient(lx,ly,rx,ry);
    grad.addColorStop(0,'#8fa7c0'); grad.addColorStop(.5,'#d6e2ee'); grad.addColorStop(1,'#8fa7c0');
    ctx.strokeStyle=grad; ctx.lineWidth=7; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(lx,ly); ctx.lineTo(rx,ry); ctx.stroke();
    /* 支点 */
    ctx.fillStyle='#d6e2ee'; ctx.beginPath(); ctx.arc(cx,cy,8,0,Math.PI*2); ctx.fill();
    /* 指针 */
    ctx.save(); ctx.translate(cx,cy); ctx.rotate(a); ctx.strokeStyle=r.balanced?'#4ecb8f':'#e0a84f'; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.moveTo(0,2); ctx.lineTo(0,62); ctx.stroke(); ctx.restore();
    /* 两盘 */
    function pan(px,py,side){
      var stringTop=py+2, panY=py+panDrop;
      ctx.strokeStyle='rgba(190,205,220,.6)'; ctx.lineWidth=1.4;
      ctx.beginPath(); ctx.moveTo(px,stringTop); ctx.lineTo(px-48,panY); ctx.moveTo(px,stringTop); ctx.lineTo(px+48,panY); ctx.stroke();
      ctx.fillStyle='rgba(32,48,68,.9)'; ctx.strokeStyle='#6c829a'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.ellipse(px,panY,62,12,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.fillStyle='rgba(63,182,168,.16)'; ctx.beginPath(); ctx.ellipse(px,panY-3,54,8,0,0,Math.PI*2); ctx.fill();
      /* 盘上物质标签 */
      var parts=[];
      e.species.forEach(function(s,i){ if(s.side===side){ var c=st.coeffs[i]||1; parts.push((c===1?'':c)+fmtFormula(s.f)); } });
      ctx.font='bold 13px "Microsoft YaHei"'; ctx.textAlign='center';
      parts.forEach(function(txt,i){
        var ty=panY-46-i*19;
        ctx.fillStyle='rgba(10,14,20,.78)'; ctx.strokeStyle='rgba(108,130,154,.7)'; ctx.lineWidth=1;
        var tw=ctx.measureText(txt).width+14;
        ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(px-tw/2,ty-13,tw,18,6); else ctx.rect(px-tw/2,ty-13,tw,18); ctx.fill(); ctx.stroke();
        ctx.fillStyle=side===0?'#9fd8ff':'#ffd79a'; ctx.fillText(txt,px,ty);
      });
      ctx.textAlign='left';
    }
    pan(lx,ly,0); pan(rx,ry,1);
    /* 状态提示 */
    ctx.textAlign='center';
    ctx.font='bold 14px "Microsoft YaHei"';
    ctx.fillStyle=r.balanced&&r.reduced?'#4ecb8f':'rgba(230,237,243,.85)';
    var label=r.balanced&&r.reduced?'天平平衡 · 原子守恒':(r.balanced?'已配平，但系数需化为最简整数比':'天平倾斜 · 左右原子数不相等');
    ctx.fillText(label,cx,h-10);
    /* 顶部说明 */
    ctx.textAlign='left'; ctx.font='11px "Microsoft YaHei"'; ctx.fillStyle='rgba(139,155,176,.75)';
    ctx.fillText('左：反应物',16,20); ctx.textAlign='right'; ctx.fillText('右：生成物',w-16,20);
    ctx.restore();
  }
  function checkBalance(){
    var e=eq(), r=evaluate();
    var note='';
    if(r.balanced && r.reduced){
      updateState('已配平','ok','配平正确：两边各元素的原子个数相等，系数为最简整数比。');
      sync(3);
      st.rows.unshift({n:st.rows.length+1,eq:formulaString(e,st.coeffs),ok:true,note:'原子守恒，系数互质'});
      renderRows();
      return true;
    }
    if(r.balanced && !r.reduced){
      note='系数同时除以 '+r.gcd;
      updateState('需约分','warn','原子已经守恒，但化学方程式的系数要化为最简整数比：请把所有系数同时除以 '+r.gcd+'。');
      st.rows.unshift({n:st.rows.length+1,eq:formulaString(e,st.coeffs),ok:false,note:note});
      renderRows(); sync(2);
      return false;
    }
    var bad=atomKeys(e).filter(function(k){ return r.left[k]!==r.right[k]; });
    var detail=bad.map(function(k){ return k+'（左 '+r.left[k]+' / 右 '+r.right[k]+'）'; }).join('，');
    note='未守恒：'+bad.join('、');
    updateState('未配平','bad','未配平的元素：'+detail+'。只能改化学式前面的系数，不能改右下角的角标。');
    st.rows.unshift({n:st.rows.length+1,eq:formulaString(e,st.coeffs),ok:false,note:note});
    renderRows(); sync(2);
    return false;
  }
  function autoBalance(){
    stopTimers();
    var ans=eq().answer, i=0;
    st.coeffs=st.coeffs.map(function(){return 1;});
    sync(1);
    function next(){
      if(i>=ans.length){ setTimeout(function(){ checkBalance(); },160); return; }
      st.coeffs[i]=ans[i]; sync(1); i++;
      st.timers.push(setTimeout(next,180));
    }
    next();
  }
  function resetCurrent(){
    stopTimers();
    st.coeffs=eq().species.map(function(){return 1;});
    st._step=1;
    updateState('待配平','','先观察两边原子数，按“先复杂、后简单”的顺序调整系数；改完后点“检查配平”。');
    sync(1);
  }
  function selectEq(i){
    st.idx=i; resetCurrent(); renderChips(); renderEquation(); renderAtoms(); renderRows(); draw();
  }
  function bind(){
    $('#balEqChips').addEventListener('click',function(e){
      var b=e.target.closest('.model-chip'); if(b) selectEq(Number(b.dataset.eq));
    });
    $('#balEqDisplay').addEventListener('click',function(e){
      var b=e.target.closest('.bal-step'); if(!b) return;
      var i=Number(b.dataset.i), d=Number(b.dataset.d);
      st.coeffs[i]=Math.max(1,Math.min(9,(st.coeffs[i]||1)+d));
      updateState('配系数中','', '正在调整：'+formulaString(eq(),st.coeffs)+'。检查每种元素左右原子数是否相等。');
      sync(2); draw();
    });
    $('#balEqDisplay').addEventListener('input',function(e){
      if(!e.target.classList.contains('bal-coef')) return;
      var i=Number(e.target.dataset.i), v=parseInt(e.target.value,10);
      if(isNaN(v)||v<1) v=1; if(v>9) v=9;
      st.coeffs[i]=v;
      updateState('配系数中','', '正在调整：'+formulaString(eq(),st.coeffs)+'。');
      sync(2); draw();
    });
    $('#balCheck').addEventListener('click',function(){ checkBalance(); draw(); });
    $('#balAuto').addEventListener('click',function(){ autoBalance(); });
    $('#balReset').addEventListener('click',function(){ resetCurrent(); draw(); });
    $('#balSave').addEventListener('click',function(){
      var r=evaluate(), e=eq();
      window.LabNotebook.add({lab:'化学',experiment:'配平天平 · '+e.name,summary:(r.balanced&&r.reduced?'已配平：':'未配平：')+formulaString(e,st.coeffs)+'；左盘相对质量 '+r.massL.toFixed(1)+' g，右盘 '+r.massR.toFixed(1)+' g'});
    });
    $('#balCsv').addEventListener('click',function(){
      if(!st.rows.length){ $('#balMsg').textContent='暂无记录：先点“检查配平”，再导出 CSV。'; return; }
      var lines=['序号,方程式,结果,提示'];
      st.rows.forEach(function(r){ lines.push([r.n,r.eq,r.ok?'已配平':'未配平',r.note].map(function(v){return '"'+String(v).replace(/"/g,'""')+'"'}).join(',')); });
      T.downloadCsv('配平天平-练习记录.csv',lines);
    });
    window.addEventListener('resize',function(){ draw(); });
  }
  renderChips(); renderEquation(); renderAtoms(); renderRows();
  bind();
  resetCurrent();
  window.ChemBalance={draw:draw, reset:resetCurrent, demo:function(){ autoBalance(); }, onShow:function(){ sync(undefined); draw(); }};
  if(location.hash==='#balance'){ /* lab-app handles subtab click */ }
})();