(function(){
  'use strict';
  if(!document.getElementById('view-phy') && !document.getElementById('view-chem') && !document.getElementById('view-bio')) return;
  if(document.getElementById('coachDock')) return;

  var catalog=(window.LAB_CATALOG&&window.LAB_CATALOG.labs)||[];
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function q(sel,root){return (root||document).querySelector(sel)}
  function qa(sel,root){return Array.prototype.slice.call((root||document).querySelectorAll(sel))}
  function click(sel){var el=q(sel); if(el && !el.disabled){el.click(); return true} return false}

  
  var LABS=(window.LabCoachData||{}).LABS||{};

  var CUSTOM={
    bench:{title:'溶液混合演示：混合与现象',book:'化学 · 必修第一册',ch:'离子反应与典型反应',type:'交互实验',rtype:'复分解反应 / 中和反应'},
    co2:{title:'实验室制取 CO₂',book:'化学 · 必修第一册',ch:'常见气体的实验室制法',type:'交互实验',rtype:'复分解反应'},
    balance:{title:'化学方程式的配平 · 天平法',book:'化学 · 全高中',ch:'质量守恒定律与化学方程式',type:'交互工具',rtype:'化学方程式配平（质量守恒）'},
    microscope:{title:'用高倍显微镜观察多种细胞',book:'生物 · 必修1 分子与细胞',ch:'细胞是生命活动的基本单位 · 显微观察',type:'探究·实践',rtype:'显微观察（生物实验）'},
    plasmolysis:{title:'探究植物细胞的吸水和失水',book:'生物 · 必修1 分子与细胞',ch:'第4章 物质的输入和输出 · 被动运输',type:'探究·实践',rtype:'渗透作用（生物实验）'},
    respiration:{title:'探究酵母菌细胞呼吸的方式',book:'生物 · 必修1 分子与细胞',ch:'第5章 细胞的能量供应和利用 · 细胞呼吸',type:'探究·实践',rtype:'细胞呼吸（生物实验）'},
    transport:{title:'跨膜运输实验台（自由扩散 / 协助扩散 / 主动运输）',book:'生物 · 必修1 分子与细胞',ch:'第4章 物质的输入和输出 · 被动运输与主动运输',type:'交互模型实验',rtype:'跨膜运输（生物模拟）'},
    blood:{title:'ABO 与 Rh 血型及输血相容性',book:'生物 · 生理学拓展',ch:'ABO/Rh 血型 · 抗原—抗体与交叉配血',type:'模拟实验',rtype:'免疫血液学（生物模拟）'},
    pigments:{title:'绿叶中色素的提取和分离',book:'生物 · 必修1 分子与细胞',ch:'第5章 细胞的能量供应和利用 · 光合作用',type:'探究·实践',rtype:'纸层析分离色素（生物实验）'},
    circuit:{title:'探究电流与电压、电阻的关系（欧姆定律）',book:'物理 · 必修第三册',ch:'电路及其应用 · 欧姆定律',type:'学生实验',rtype:'电路规律探究（物理实验）'},
    limit:{title:'探究限量反应物与过量计算',book:'化学 · 必修第一册',ch:'物质的量 · 化学方程式计算',type:'定量探究实验',rtype:'复分解 / 置换 / 化合反应（定量）'}
  };

  
  var PROCEDURES=(window.LabProcedures||{});
  var PREDICT=(window.LabCoachData||{}).PREDICT||{};
  var PRED_PREFIX='labPredict:';
  function getPred(key){
    try{ var o=JSON.parse(localStorage.getItem(PRED_PREFIX+key)||'null'); if(o && typeof o.choice==='number' && o.choice>=0 && o.choice<4) return o; }catch(err){}
    return null;
  }
  function setPred(key,o){ try{ localStorage.setItem(PRED_PREFIX+key,JSON.stringify(o)); }catch(err){} }
  function clearPred(key){ try{ localStorage.removeItem(PRED_PREFIX+key); }catch(err){} }
  function syncPredictButton(){
    var b=q('#coachPredict'); if(!b) return;
    var key=activeKey(), P=PREDICT[key], saved=P?getPred(key):null;
    b.classList.toggle('on',!!saved);
    b.textContent=saved?(saved.revealed?'🎯 预测对照':'🎯 预测已记'):'🎯 先预测';
    b.title=P?'实验前先预测，做完对照：'+P.q+'（P）':'当前实验暂无预测题';
    b.setAttribute('aria-pressed',saved?'true':'false');
  }
  function revealIfComplete(key){
    var P=PREDICT[key]; if(!P) return;
    var saved=getPred(key); if(!saved || saved.revealed) return;
    saved.revealed=true; setPred(key,saved);
    renderSticky(); syncPredictButton();
    toast('标准流程完成：已揭晓预测，按 P 查看对照');
  }
  function openPredictionModal(){
    var key=activeKey(), P=PREDICT[key], def=LABS[key];
    if(!P){ toast('当前实验暂无预测题'); return; }
    var saved=getPred(key), revealed=!!(saved&&saved.revealed), ok=revealed&&saved.choice===P.answer;
    q('#cmKicker').textContent='实验前预测 · 先想后做';
    q('#cmTitle').textContent=(def?def.name:'当前实验');
    var html='<p class="pred-q">'+esc(P.q)+'</p><div class="pred-opts">';
    P.options.forEach(function(opt,i){
      var cls='pred-opt';
      if(revealed){ if(i===P.answer) cls+=' ok'; else if(i===saved.choice) cls+=' bad'; }
      else if(saved&&saved.choice===i) cls+=' sel';
      html+='<button type="button" class="'+cls+'" data-pred-opt="'+i+'"'+(revealed?' disabled aria-disabled="true" aria-label="'+(i===P.answer?'正确选项：':'错误选项：')+esc(opt)+'"':'')+'><i>'+String.fromCharCode(65+i)+'</i><span>'+esc(opt)+'</span></button>';
    });
    html+='</div>';
    if(!saved){
      html+='<p class="pred-note">先选一个答案记下来，再去做实验；标准流程全部完成后会自动揭晓，也可以随时点“揭晓正解”对照。</p>';
    }else if(!revealed){
      html+='<div class="pred-result">已记录你的预测：<b>'+esc(P.options[saved.choice])+'</b>。完成标准流程后自动揭晓，或现在主动揭晓。</div><div class="pred-actions"><button type="button" class="btn small" id="predClose">回到实验 →</button><button type="button" class="btn small primary" id="predReveal">揭晓正解并对照</button><button type="button" class="btn small" id="predReset">重新预测</button></div>';
    }else{
      html+='<div class="pred-result '+(ok?'ok':'bad')+'">'+(ok?'✅ 预测正确：与实际结果一致。':'❌ 预测与正解不同：需要回到实验里验证关键一步。')+'</div>'+
        '<div class="pred-explain"><b>正解：'+String.fromCharCode(65+P.answer)+' · '+esc(P.options[P.answer])+'</b><p>'+esc(P.explain)+'</p></div>'+
        '<div class="pred-actions"><button type="button" class="btn small" id="predReset">重新预测</button></div>';
    }
    q('#cmBody').innerHTML=html;
    modal.classList.add('open');
    qa('#cmBody [data-pred-opt]').forEach(function(b){
      b.addEventListener('click',function(){
        var i=Number(b.dataset.predOpt), old=getPred(key);
        setPred(key,{choice:i,revealed:false});
        openPredictionModal(); renderSticky(); syncPredictButton();
        toast('预测已记录：'+P.options[i]+'（做完流程后对照）');
      });
    });
    if(q('#predClose')) q('#predClose').addEventListener('click',closeDeep);
    if(q('#predReveal')) q('#predReveal').addEventListener('click',function(){
      var cur=getPred(key); if(!cur) return;
      cur.revealed=true; setPred(key,cur);
      openPredictionModal(); renderSticky(); syncPredictButton();
      toast(cur.choice===P.answer?'预测正确：与实际结果一致':'预测与正解不同，看解析并回到实验验证');
    });
    if(q('#predReset')) q('#predReset').addEventListener('click',function(){
      clearPred(key); openPredictionModal(); renderSticky(); syncPredictButton();
    });
  }

  
  var TERMS=(window.LabCoachData||{}).TERMS||{};
  var TERM_KEYS=Object.keys(TERMS).sort(function(a,b){return b.length-a.length});

  
  var dock=document.createElement('div');
  dock.className='coach-dock'; dock.id='coachDock'; dock.setAttribute('aria-label','实验教练栏');
  dock.innerHTML='<i class="cd-dot"></i><span class="cd-name" id="coachName"></span>'+
    '<button class="cd-btn primary pulse" id="coachDemo" title="按标准流程自动演示当前实验（D）">▶ 自动演示</button>'+
    '<button class="cd-btn cd-more" id="coachSteps" title="标准流程分步引导（S）">📋 标准流程</button>'+
    '<button class="cd-btn cd-more" id="coachPredict" title="实验前先预测：做完再对照（P）">🎯 先预测</button>'+
    '<button class="cd-btn cd-more" id="coachSticky" title="旁边贴一张实验便签：当前步骤 + 易错提醒（N）">📌 便签</button>'+
    '<button class="cd-btn cd-more" id="coachFocus" title="专注演示（F）：画面放到最大，右侧并排多板块便签墙">⛶ 专注<span class="cd-long">演示</span></button>'+
    '<button class="cd-btn cd-more" id="coachLens" title="放大细节与读数（Z；也可双击实验画面）">🔍 细节放大</button>'+
    '<button class="cd-btn cd-more" id="coachExam" title="打开实验信息模块（E）">🧩 实验信息</button>'+
    '<button class="cd-btn cd-more" id="coachReset" title="重置当前实验（R）">↺ 重置</button>'+
    '<span class="cd-sep"></span>'+
    '<button class="cd-btn cd-more" id="coachHelp" title="快捷键（?）">⌨ 快捷键</button>'+
    '<button class="cd-btn cd-toggle" id="coachDockToggle" aria-expanded="false" aria-controls="coachDock" title="展开 / 收起实验工具栏">⋯ 工具</button>';
  document.body.appendChild(dock);
  function setDockOpen(open){
    dock.classList.toggle('open',!!open);
    var b=q('#coachDockToggle'); if(b) b.setAttribute('aria-expanded',open?'true':'false');
  }
  q('#coachDockToggle').addEventListener('click',function(e){ e.stopPropagation(); setDockOpen(!dock.classList.contains('open')); });
  document.addEventListener('click',function(e){ if(dock.classList.contains('open') && !dock.contains(e.target)) setDockOpen(false); });

  var toastEl=document.createElement('div'); toastEl.className='coach-toast'; toastEl.id='coachToast'; document.body.appendChild(toastEl);
  var toastTimer=null;
  function toast(msg){ toastEl.textContent=msg; toastEl.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(function(){toastEl.classList.remove('show')},2600); }

  var help=document.createElement('div'); help.className='coach-help'; help.id='coachHelpBox';
  help.innerHTML='<h3>快捷键与鼠标操作</h3>'+
    '<div class="help-sec">键盘</div>'+
    '<div><span>自动演示当前实验</span><kbd>D</kbd></div>'+
    '<div><span>标准流程分步引导</span><kbd>S</kbd></div>'+
    '<div><span>先预测 / 揭晓对照</span><kbd>P</kbd></div>'+
    '<div><span>旁边实验便签（当前步骤）</span><kbd>N</kbd></div>'+
    '<div><span>专注演示：放大画面 + 多板块便签墙</span><kbd>F</kbd></div>'+
    '<div><span>专注内：便签墙开关 / 操作台</span><kbd>N</kbd><kbd>C</kbd></div>'+
    '<div><span>放大细节 / 读数</span><kbd>Z</kbd></div>'+
    '<div><span>打开实验信息模块（目的/对象/器材/公式/本质/拓展/考点/易错）</span><kbd>E</kbd></div>'+
    '<div><span>重置当前实验</span><kbd>R</kbd></div>'+
    '<div><span>关闭抽屉 / 弹层 / 放大镜</span><kbd>Esc</kbd></div>'+
    '<div class="help-sec">鼠标 / 触屏</div>'+
    '<div><span>放大细节读数</span><span>双击实验画面或点 <b>🔍</b></span></div>'+
    '<div><span>放大镜内缩放</span><span>指针在放大区上滚轮 / <kbd>+</kbd><kbd>−</kbd></span></div>'+
    '<div><span>放大镜内平移</span><span>按住拖动 / 方向键</span></div>'+
    '<div><span>模型画布缩放</span><span>鼠标移入画布后滚轮</span></div>'+
    '<div><span>模型画布旋转</span><span>空白处拖动 / 方向键</span></div>'+
    '<div><span>器材热区</span><span>悬停 / 点击画面上的小圆点，展开后显示 <b>i</b> 与说明</span></div>'+
    '<div><span>术语解释</span><span>悬停看注，点击/右键深读</span></div>';
  document.body.appendChild(help);

  
  var drawer=document.createElement('aside'); drawer.className='exam-drawer'; drawer.id='examDrawer'; drawer.setAttribute('aria-label','实验信息模块');
  drawer.innerHTML='<div class="exam-head"><div><div class="kicker">实验信息模块 · 可单独取用</div><h2 id="examTitle"></h2><small id="examSub"></small></div><button class="exam-close" id="examClose">关闭 Esc</button></div>'+
    '<div class="exam-tabs" id="examTabs"></div><div class="exam-body" id="examBody"></div>';
  document.body.appendChild(drawer);

  var modal=document.createElement('div'); modal.className='coach-modal'; modal.id='coachModal';
  modal.innerHTML='<div class="cm-card" role="dialog" aria-modal="true"><div class="cm-kicker" id="cmKicker">细节本质</div><h2 id="cmTitle"></h2><div id="cmBody"></div><div class="cm-foot"><button class="btn small" id="cmClose">关闭 Esc</button></div></div>';
  document.body.appendChild(modal);

  var tipEl=document.createElement('div'); tipEl.className='term-tip'; tipEl.id='termTip'; document.body.appendChild(tipEl);
  var helpEl=document.createElement('div'); helpEl.className='apparatus-help'; helpEl.id='apparatusHelp'; helpEl.setAttribute('role','dialog'); helpEl.setAttribute('aria-label','器材说明'); document.body.appendChild(helpEl);

  var stickyEl=document.createElement('aside'); stickyEl.className='lab-sticky'; stickyEl.id='labSticky'; stickyEl.setAttribute('aria-label','实验便签');
  stickyEl.innerHTML='<div class="ls-tape" aria-hidden="true"></div>'+
    '<div class="ls-head" id="lsHead" tabindex="0" role="group" aria-label="实验便签（方向键移动，Shift 加速）" title="拖动移动 · 单击展开/收起 · 方向键移动"><b>📌 实验便签</b><span class="ls-pos" id="lsPos"></span><span class="ls-now" id="lsNow"></span><button type="button" class="ls-mini" id="lsToggle" title="展开/收起便签（N）" aria-expanded="false" aria-controls="lsBody">收起</button></div>'+
    '<div class="ls-body" id="lsBody"></div>';
  document.body.appendChild(stickyEl);

  var lens=document.createElement('div'); lens.className='lab-lens'; lens.id='labLens';
  lens.innerHTML='<div class="ll-card" role="dialog" aria-modal="true" aria-label="细节放大镜">'+
    '<div class="ll-head"><div><div class="ll-kicker">细节放大 · 读数 / 关键部位</div><h2 id="llTitle"></h2></div>'+
    '<div class="ll-ctrl"><button type="button" id="llMinus" title="缩小（−）">−</button><span id="llZoom">100%</span><button type="button" id="llPlus" title="放大（+）">+</button><button type="button" id="llReset" title="双击或复位">复位</button><button type="button" class="ll-close" id="llClose">关闭 Esc</button></div></div>'+
    '<div class="ll-stage" id="llStage"><div class="ll-pan" id="llPan"></div></div>'+
    '<div class="ll-controls" id="llControls"></div>'+
    '<div class="ll-foot"><p id="llCaption"></p><p class="ll-note" id="llNote"></p><p class="ll-tip">鼠标在放大区域上滚轮缩放 · 按住拖动平移 · 双击复位 · <kbd>+</kbd>/<kbd>−</kbd> 缩放 · 方向键平移 · <kbd>Esc</kbd> 关闭</p></div>'+
    '</div>';
  document.body.appendChild(lens);

  function openDeep(title,text,tags,kicker){
    q('#cmKicker').textContent=kicker||'细节本质';
    q('#cmTitle').textContent=title;
    var html='<p>'+esc(text)+'</p>';
    if(tags&&tags.length){ html+='<div>'+(tags.map(function(t){return '<span class="cm-tag">'+esc(t)+'</span>'}).join(''))+'</div>'; }
    q('#cmBody').innerHTML=html;
    modal.classList.add('open');
  }
  function closeDeep(){ modal.classList.remove('open'); }
  q('#cmClose').addEventListener('click',closeDeep);
  modal.addEventListener('click',function(e){if(e.target===modal) closeDeep();});
  q('#coachPredict').addEventListener('click',openPredictionModal);

  function examData(key){
    var def=LABS[key]; if(!def) return null;
    var base={};
    if(def.custom){ var c=CUSTOM[def.custom]; if(c) base=Object.assign({},c); }
    else {
      var l=catalog.filter(function(x){return x.id===def.catalog})[0];
      if(l){
        base={title:l.title,book:l.book,ch:l.ch,type:l.type,rtype:l.rtype||'',purpose:l.purpose||[],essence:l.essence||'',rx:l.rx||'',points:l.points||[],traps:l.traps||[],why:l.why||'',see:l.see||'',steps:l.steps||[],equip:l.equip||[],materials:l.materials||[],safety:l.safety||''};
      }
    }
    var info=window.LabInfo?window.LabInfo.get(key):null;
    if(!base.title) base.title=(info&&info.title)||def.name;
    return info?Object.assign({},base,info):base;
  }
  var examTab='points';
  var procState={};
  function getProc(key){ if(!procState[key]) procState[key]={cur:0,done:{}}; return procState[key]; }
  function renderExam(){
    var key=activeKey(); var def=LABS[key]; var data=examData(key);
    if(!def||!data){ q('#examTitle').textContent='未找到实验信息'; q('#examBody').innerHTML=''; return; }
    q('#examTitle').textContent=data.title||def.name;
    q('#examSub').textContent=[data.book,data.ch,data.type,data.rtype].filter(Boolean).join(' · ');
    var tabs=(window.LabInfo?window.LabInfo.blocks.map(function(b){return [b.id,b.label]}):[['purpose','实验目的'],['points','考点落点'],['traps','易错提醒'],['equip','器材药品']]); tabs.push(['steps','标准流程']);
    q('#examTabs').innerHTML=tabs.map(function(t){return '<button class="exam-tab '+(examTab===t[0]?'on':'')+'" data-et="'+t[0]+'">'+t[1]+'</button>'}).join('');
    qa('#examTabs .exam-tab').forEach(function(b){b.addEventListener('click',function(){examTab=b.dataset.et; renderExam();})});
    var body='';
    function ul(arr){return '<ul>'+arr.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'}
    if(examTab!=='steps' && window.LabInfo){ body=window.LabInfo.renderBlock(key,examTab); if(!body) body='<div class="exam-block"><p>暂无该模块信息</p></div>'; }
    else if(examTab==='steps'){
      var proc=PROCEDURES[key];
      if(proc&&proc.steps&&proc.steps.length){
        var ps=getProc(key); if(ps.cur>=proc.steps.length) ps.cur=proc.steps.length-1;
        var total=proc.steps.length, doneN=proc.steps.filter(function(_,i){return ps.done[i]}).length;
        var cur=ps.cur, st=proc.steps[cur];
        body='<div class="proc-top"><div><b>标准操作流程</b><span>'+esc(proc.source||'教材标准操作')+'</span></div><span class="proc-progress">'+doneN+' / '+total+' 完成</span></div>'+
          '<div class="proc-bar" role="progressbar" aria-valuenow="'+doneN+'" aria-valuemax="'+total+'"><i style="width:'+Math.round(doneN/total*100)+'%"></i></div>'+
          '<div class="proc-list">'+proc.steps.map(function(s,i){ return '<button class="proc-item '+(i===cur?'on ':'')+(ps.done[i]?'done':'')+'" data-ps="'+i+'" type="button" aria-current="'+(i===cur?'step':'false')+'"><span class="proc-num">'+(ps.done[i]?'✓':(i+1))+'</span><span class="proc-t">'+esc(s.t)+'</span></button>'; }).join('')+'</div>'+
          '<div class="proc-detail"><div class="proc-kicker">第 '+(cur+1)+' / '+total+' 步 · 当前步骤</div><h3>'+esc(st.t)+'</h3>'+
          '<div class="proc-row do"><b>标准操作</b><p>'+esc(st.do)+'</p></div>'+
          '<div class="proc-row why"><b>为什么这样做</b><p>'+esc(st.why)+'</p></div>'+
          '<div class="proc-row trap"><b>易错 / 扣分点</b><p>'+esc(st.trap)+'</p></div>'+
          '<div class="proc-actions"><button class="btn small" id="procPrev"'+(cur<=0?' disabled':'')+'>← 上一步</button><button class="btn small primary" id="procDone">'+(ps.done[cur]?'下一步 →':'完成本步并继续 →')+'</button><button class="btn small" id="procNext"'+(cur>=total-1?' disabled':'')+'>下一步 →</button></div>'+
          '<p class="proc-src">流程要点已结合教材规范与标准演示视频整理；可配合「自动演示」对照每一步操作。</p></div>';
      }else{
        body='<div class="exam-block"><h3>标准操作流程</h3><ol>'+(data.steps.length?data.steps.map(function(x){return '<li>'+esc(x)+'</li>'}).join(''):'<li>暂无</li>')+'</ol></div>';
      }
    }

    if(data.rx && (examTab==='formula' || examTab==='essence')) body+='<div class="exam-block"><a class="btn small" href="模型演示.html#reaction-'+data.rx+'">看反应微观演示 →</a></div>';
    if(data.safety && examTab==='essence') body+='<div class="exam-block"><h3>安全提示</h3><p>'+esc(data.safety)+'</p></div>';
    q('#examBody').innerHTML=body;
    if(examTab==='steps' && PROCEDURES[key] && PROCEDURES[key].steps){
      var ps2=getProc(key), proc2=PROCEDURES[key];
      qa('#examBody .proc-item').forEach(function(b){ b.addEventListener('click',function(){ ps2.cur=Number(b.dataset.ps); renderExam(); }); });
      if(q('#procPrev')) q('#procPrev').addEventListener('click',function(){ if(ps2.cur>0){ ps2.cur--; renderExam(); } });
      if(q('#procNext')) q('#procNext').addEventListener('click',function(){ if(ps2.cur<proc2.steps.length-1){ ps2.cur++; renderExam(); } });
      if(q('#procDone')) q('#procDone').addEventListener('click',function(){
        ps2.done[ps2.cur]=true;
        if(ps2.cur<proc2.steps.length-1){ ps2.cur++; renderExam(); }
        else { allDone=proc2.steps.every(function(_,i){return ps2.done[i]}); toast(allDone?'标准流程全部完成，可打开考点速查复盘':'已标记完成'); if(typeof revealIfComplete==='function') revealIfComplete(key); }
      });
    }
    if(typeof renderSticky==='function') renderSticky();
  }
  function openExam(tab){ if(typeof tab==='string') examTab=tab; renderExam(); drawer.classList.add('open'); }
  function closeExam(){ drawer.classList.remove('open'); }
  q('#examClose').addEventListener('click',closeExam);
  q('#coachExam').addEventListener('click',function(){ if(drawer.classList.contains('open')){ if(examTab==='steps'){ examTab='points'; renderExam(); } else closeExam(); } else { examTab='points'; openExam(); } });
  q('#coachSteps').addEventListener('click',function(){ if(drawer.classList.contains('open') && examTab==='steps') closeExam(); else openExam('steps'); });
  q('#coachHelp').addEventListener('click',function(){help.classList.toggle('open')});
  q('#coachReset').addEventListener('click',resetActive);
  q('#coachDemo').addEventListener('click',demoActive);

  
  function ensurePour(host){
    if(!host || q(':scope > .pour-stream',host)) return;
    var s=document.createElement('span'); s.className='pour-stream'; s.setAttribute('aria-hidden','true'); host.appendChild(s);
  }
  function hideAppHelp(){ helpEl.classList.remove('show'); clearTimeout(helpEl._t); }
  function showAppHelp(h,x,y){
    if(!h) return;
    helpEl.innerHTML='<button type="button" class="ah-close" aria-label="关闭说明">×</button><div class="ah-kicker">器材说明 · 右键查看</div><b>'+esc(h.title)+'</b><p>'+esc(h.text)+'</p>'+
      (h.tags&&h.tags.length?'<div class="ah-tags">'+h.tags.map(function(t){return '<span>'+esc(t)+'</span>'}).join('')+'</div>':'')+
      '<div class="ah-actions"><button type="button" class="btn small" data-ah-more>展开详解</button><button type="button" class="btn small" data-ah-equip>器材药品 →</button></div>';
    helpEl.classList.add('show');
    var w=helpEl.offsetWidth, ht=helpEl.offsetHeight, vw=window.innerWidth, vh=window.innerHeight;
    var left=Math.max(10,Math.min(vw-w-10,x+12));
    var top=y-ht-12; if(top<10) top=y+16; if(top+ht>vh-10) top=Math.max(10,vh-ht-10);
    helpEl.style.left=left+'px'; helpEl.style.top=top+'px';
    q('[data-ah-more]',helpEl).addEventListener('click',function(){ hideAppHelp(); openDeep(h.title,h.text,h.tags,'器材细节 · 本质'); });
    q('[data-ah-equip]',helpEl).addEventListener('click',function(){ hideAppHelp(); openExam('equip'); });
    q('.ah-close',helpEl).addEventListener('click',hideAppHelp);
    clearTimeout(helpEl._t); helpEl._t=setTimeout(hideAppHelp,14000);
  }
  document.addEventListener('click',function(e){ if(!e.target.closest || !e.target.closest('#apparatusHelp')) hideAppHelp(); });
  function hotByKey(key,nx,ny){
    var def=LABS[key]; if(!def||!def.hots||!def.hots.length) return null;
    var hs=def.hots;
    if(key==='phy:incline'){
      var cv=q('#phyCanvas');
      if(cv && cv.dataset.timer){
        var tb=cv.dataset.timer.split(',').map(parseFloat);
        if(nx>=tb[0]-0.03 && nx<=tb[2]+0.03 && ny>=tb[1]-0.04 && ny<=tb[3]+0.04) return hs[2];
      }
      if(cv && cv.dataset.cart){
        var p=cv.dataset.cart.split(','), cx=parseFloat(p[0]), cy=parseFloat(p[1]);
        if(Math.hypot(nx-cx,ny-cy)<0.095) return hs[1];
      }
      if(nx>0.68 && ny<0.3) return hs[2];
      var yLine=0.935-0.94*nx;
      if(nx<0.82 && Math.abs(ny-yLine)<0.22) return hs[0];
      if(ny>0.72) return hs[3];
    }
    if(key==='phy:spring'){
      if(nx<0.22 && ny>0.78) return hs[0];
      if(nx<0.4 && ny<0.55) return hs[1];
      if(nx>=0.4 && nx<0.66 && ny>0.18) return hs[2];
      if(nx<0.43 && ny>=0.52) return hs[3];
    }
    var best=hs[0], bd=Infinity;
    for(var i=0;i<hs.length;i++){ var h=hs[i], d=Math.hypot(nx-h.x/100,ny-h.y/100); if(d<bd){bd=d; best=h;} }
    return best;
  }
  function chipHot(key,text){
    var def=LABS[key]; if(!def||!def.hots) return null;
    var t=String(text||'').replace(/\s+/g,'');
    for(var i=0;i<def.hots.length;i++){
      var h=def.hots[i], title=String(h.title||'').replace(/[（(].*$/,'').replace(/\s+/g,'');
      if(title && (t.indexOf(title)>=0 || title.indexOf(t.slice(0,2))>=0)) return h;
    }
    var nm=(t.split('·')[0]||'器材').slice(0,10);
    return {title:nm,text:'这是本实验的配套器材。点击「器材药品 →」查看它在装置中的作用、规格与操作注意。',tags:[]};
  }
  function ensureHots(){
    var key=activeKey(); var def=LABS[key]; if(!def) return;
    var host=q(def.host); if(!host) return;
    if(host.classList.contains('apparatus')) ensurePour(host);
    if(host.dataset.helpBound!=='1'){
      host.dataset.helpBound='1';
      host.addEventListener('contextmenu',function(e){
        var k=activeKey(), d=LABS[k], hs=d&&d.hots; if(!hs||!hs.length) return;
        e.preventDefault(); e.stopPropagation();
        var cv=host.querySelector('canvas');
        var r=(cv||host).getBoundingClientRect();
        var nx=(e.clientX-r.left)/Math.max(1,r.width), ny=(e.clientY-r.top)/Math.max(1,r.height);
        showAppHelp(hotByKey(k,nx,ny)||hs[0],e.clientX,e.clientY);
      });
      host.addEventListener('auxclick',function(e){
        if(e.button!==3 && e.button!==4) return;
        var k=activeKey(), d=LABS[k], hs=d&&d.hots; if(!hs||!hs.length) return;
        e.preventDefault();
        var cv=host.querySelector('canvas'), r=(cv||host).getBoundingClientRect();
        showAppHelp(hotByKey(k,(e.clientX-r.left)/Math.max(1,r.width),(e.clientY-r.top)/Math.max(1,r.height))||hs[0],e.clientX,e.clientY);
      });
    }
    var cv=host.querySelector('canvas');
    if(cv && cv.dataset.helpTouch!=='1'){
      cv.dataset.helpTouch='1';
      var lp=null, lx=0, ly=0, fired=false;
      cv.addEventListener('pointerdown',function(e){
        if(e.pointerType==='touch'){
          lx=e.clientX; ly=e.clientY; fired=false; clearTimeout(lp);
          lp=setTimeout(function(){
            fired=true;
            var k=activeKey(), d=LABS[k], hs=d&&d.hots; if(!hs||!hs.length) return;
            var r=cv.getBoundingClientRect();
            showAppHelp(hotByKey(k,(lx-r.left)/Math.max(1,r.width),(ly-r.top)/Math.max(1,r.height))||hs[0],lx,ly);
          },520);
        }
      });
      cv.addEventListener('pointermove',function(e){ if(lp && Math.hypot(e.clientX-lx,e.clientY-ly)>10){ clearTimeout(lp); lp=null; } });
      ['pointerup','pointercancel','pointerleave'].forEach(function(ev){ cv.addEventListener(ev,function(){ clearTimeout(lp); lp=null; }); });
      cv.addEventListener('click',function(e){ if(fired){ fired=false; e.stopPropagation(); } });
    }
    var scope=host;
    while(scope && !q('.apparatus-bar',scope)) scope=scope.parentElement;
    var bar=scope?q('.apparatus-bar',scope):null;
    if(bar && bar.dataset.helpBound!=='1'){
      bar.dataset.helpBound='1';
      var hint=document.createElement('span'); hint.className='apparatus-hint'; hint.textContent='右键 / 点击器材看说明';
      bar.appendChild(hint);
      bar.addEventListener('click',function(e){
        var chip=e.target.closest('.apparatus-chip'); if(!chip) return;
        var k=activeKey(), d=LABS[k], hs=d&&d.hots; if(!hs||!hs.length) return;
        e.stopPropagation(); showAppHelp(chipHot(k,chip.textContent),e.clientX,e.clientY);
      });
      bar.addEventListener('contextmenu',function(e){
        var chip=e.target.closest('.apparatus-chip'); if(!chip) return;
        e.preventDefault();
        var k=activeKey(), d=LABS[k], hs=d&&d.hots; if(!hs||!hs.length) return;
        showAppHelp(chipHot(k,chip.textContent),e.clientX,e.clientY);
      });
    }
  }
  function observeApparatus(){
    qa('.apparatus').forEach(function(host){
      ensurePour(host);
      var mo=new MutationObserver(function(){ if(!host.querySelector(':scope > .pour-stream')) ensurePour(host); ensureHots(); });
      mo.observe(host,{childList:true});
    });
  }
  function pulsePour(){
    var key=activeKey(); var def=LABS[key]; if(!def) return;
    var host=q(def.host); if(!host) return;
    host.classList.remove('pouring'); void host.offsetWidth; host.classList.add('pouring');
    clearTimeout(host._pourT); host._pourT=setTimeout(function(){host.classList.remove('pouring')},900);
  }

  
  function decorateTerms(){
    var roots=qa('#view-phy .note, #view-phy .formula, #view-phy .footer-note, #view-chem .note, #view-chem .formula, #view-chem .footer-note, #view-chem .m-sec p, #view-bio .note, #view-bio .footer-note, #view-bio .card.soft li');
    roots.forEach(function(root){
      if(root.dataset.termDone) return; root.dataset.termDone='1';
      var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
        if(!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p=n.parentElement; if(!p) return NodeFilter.FILTER_REJECT;
        if(p.closest('.term,button,script,style,svg,a')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }});
      var nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function(node){
        var text=node.nodeValue, out='', idx=0, guard=0;
        while(guard++<30){
          var best=null,bi=-1;
          for(var i=0;i<TERM_KEYS.length;i++){ var k=TERM_KEYS[i]; var p=text.indexOf(k,idx); if(p>=0 && (bi<0||p<bi)){bi=p;best=k;} }
          if(bi<0) break;
          out+=esc(text.slice(idx,bi));
          out+='<span class="term" data-term="'+esc(best)+'" tabindex="0" role="button">'+esc(best)+'</span>';
          idx=bi+best.length;
        }
        if(out){ out+=esc(text.slice(idx)); var wrap=document.createElement('span'); wrap.innerHTML=out; node.parentNode.replaceChild(wrap,node); }
      });
    });
  }
  function showTermTip(el){
    var t=TERMS[el.dataset.term]; if(!t){tipEl.classList.remove('show');return;}
    tipEl.innerHTML='<b>'+esc(el.dataset.term)+'</b>'+esc(t.tip)+'<small>点击 / 右键查看完整解析</small>';
    var r=el.getBoundingClientRect(); tipEl.classList.add('show');
    var tw=tipEl.offsetWidth, th=tipEl.offsetHeight;
    var left=Math.max(10,Math.min(window.innerWidth-tw-10,r.left+r.width/2-tw/2));
    var top=r.top-th-10; if(top<10) top=r.bottom+10;
    tipEl.style.left=left+'px'; tipEl.style.top=top+'px';
  }
  function hideTermTip(){ tipEl.classList.remove('show'); }
  function openTerm(name){
    var t=TERMS[name]; if(!t) return;
    openDeep(name,t.detail,t.tags,'学术术语 · 深读');
  }
  document.addEventListener('mouseover',function(e){var el=e.target.closest && e.target.closest('.term'); if(el) showTermTip(el);});
  document.addEventListener('mouseout',function(e){if(e.target.closest && e.target.closest('.term')) hideTermTip();});
  document.addEventListener('focusin',function(e){if(e.target.classList && e.target.classList.contains('term')) showTermTip(e.target);});
  document.addEventListener('focusout',function(e){if(e.target.classList && e.target.classList.contains('term')) hideTermTip();});
  document.addEventListener('click',function(e){
    var el=e.target.closest && e.target.closest('.term'); if(el){e.preventDefault(); hideTermTip(); openTerm(el.dataset.term);}
  });
  document.addEventListener('contextmenu',function(e){
    var el=e.target.closest && e.target.closest('.term'); if(el){e.preventDefault(); hideTermTip(); openTerm(el.dataset.term);}
  });

  
  function activeKey(){
    if(document.getElementById('view-phy')){
      var b=q('.subtab[data-phy].on'); if(b) return 'phy:'+b.dataset.phy;
    }
    if(document.getElementById('view-chem')){
      var c=q('.subtab[data-chem].on'); if(c) return 'chem:'+c.dataset.chem;
    }
    if(document.getElementById('view-bio')){
      var bb=q('.subtab[data-bio].on'); if(bb) return 'bio:'+bb.dataset.bio;
      return 'bio:microscope';
    }
    return null;
  }
  function refresh(){
    if(focusOpen) closeFocus(true);
    hideAppHelp();
    setDockOpen(false);
    var key=activeKey(); var def=LABS[key];
    q('#coachName').textContent=def?def.name:'';
    syncPredictButton();
    ensureHots();
    renderSticky();
    if(lens && lens.classList.contains('open')) closeLens();
    if(drawer.classList.contains('open')) renderExam();
  }

  
  var demoTimers=[];
  function later(fn,ms){demoTimers.push(setTimeout(fn,ms))}
  function clearDemo(){demoTimers.forEach(clearTimeout); demoTimers=[];}
  function resetActive(){
    clearDemo();
    var key=activeKey();
    if(key==='phy:incline') click('#phyReset'); else if(key==='phy:spring') click('#spRemove'); else if(key==='phy:projectile') click('#projReset');
    else if(key==='phy:pendulum'){ if(window.PhyPendulum) window.PhyPendulum.reset(); else click('#pendReset'); }
    else if(key==='phy:equilibrium'){ if(window.PhyEquilibrium) window.PhyEquilibrium.reset(); else click('#eqReset'); }
    else if(key==='chem:bench') click('#benchReset'); else if(key==='chem:co2') click('#chemReset'); else if(key==='chem:prep') click('#prepReset'); else if(key==='chem:titration') click('#titReset'); else if(key==='chem:balance') click('#balReset');
    else if(key==='chem:limit'){ if(window.ChemLimit) window.ChemLimit.reset(); else click('#limitReset'); }
    else if(key==='bio:microscope') click('#microReset'); else if(key==='bio:plasmolysis'){ if(window.BioPlasmolysis) window.BioPlasmolysis.reset(); else click('#plasReset'); } else if(key==='bio:transport'){ if(window.BioTransport) window.BioTransport.reset(); else click('#transReset'); }
    else if(key==='bio:respiration'){ if(window.BioRespiration) window.BioRespiration.reset(); else click('#respReset'); }
    else if(key==='bio:blood'){ if(window.BioBlood) window.BioBlood.reset(); else click('#bloodReset'); }
    else if(key==='bio:pigments'){ if(window.BioPigments) window.BioPigments.reset(); else click('#pigReset'); }
    else if(key==='phy:circuit'){ if(window.PhyCircuit) window.PhyCircuit.reset(); else click('#circReset'); }
    else if(key==='phy:problem'){ if(window.PhyProblem) window.PhyProblem.reset(); }
    else if(key==='phy:phy-exam'){ if(window.PhyExam) window.PhyExam.reset(); } else if(key==='chem:chem-exam'){ if(window.ChemExam) window.ChemExam.reset(); } else if(key==='bio:bio-exam'){ if(window.BioExam) window.BioExam.reset(); }
    toast('已重置当前实验');
  }
  function demoActive(){
    clearDemo();
    var key=activeKey();
    if(key==='phy:incline'){
      click('#phyReset');
      later(function(){click('#phyStart'); toast('自动演示：释放小车，采集纸带并拟合 v-t 图像');},160);
    }else if(key==='phy:spring'){
      click('#spZero'); var i=0;
      var iv=setInterval(function(){ click('#spAdd'); click('#spRecord'); i++; if(i>=4){clearInterval(iv); toast('已自动完成：校零 → 加挂 4 个钩码 → 记录 4 组数据');} },320);
    }else if(key==='phy:projectile'){
      click('#projLaunch'); toast('自动演示：释放钢球，观察频闪点与速度分解');
    }else if(key==='phy:pendulum'){
      if(window.PhyPendulum){ window.PhyPendulum.demo(); toast('自动演示：从小角度释放摆球，最低点开始计时并记录一组数据'); }
      else { click('#pendStart'); }
    }else if(key==='phy:equilibrium'){
      if(window.PhyEquilibrium){ window.PhyEquilibrium.demo(); toast('自动演示：拖动关键参数，观察力的大小变化、极值或张力变化'); }
      else { click('#eqDemo'); }
    }else if(key==='chem:bench'){
      click('#benchReset');
      later(function(){ click('.reagent[data-r="hcl"]'); click('#benchAdd'); },160);
      later(function(){ click('.reagent[data-r="na2co3"]'); click('#benchAdd'); toast('自动演示：HCl + Na₂CO₃ → 产生大量无色气泡（CO₂）'); },760);
    }else if(key==='chem:co2'){
      click('#chemReset'); var s=0;
      later(function step(){ var btn=q('.step.on .choice[data-j="0"]'); if(btn){btn.click(); s++; if(s<5) later(step,280); else toast('自动演示：完成 CO₂ 制取 5 步决策');} },240);
    }else if(key==='chem:prep'){
      click('#prepReset'); var n=0;
      var iv2=setInterval(function(){ click('#prepNext'); n++; if(n>=6){clearInterval(iv2); toast('自动演示：计算 → 称量 → 溶解 → 转移 → 定容 → 摇匀');} },240);
    }else if(key==='chem:titration'){
      click('#titReset');
      later(function(){
        click('#titStart');
        function step(){
          var CT=window.ChemTitration;
          if(!CT || !CT.eqV){ click('#titFinish'); toast('自动演示：已完成滴定'); return; }
          var eq=CT.eqV(), cur=CT.volume();
          if(cur>=eq-0.005){
            click('#titFinish');
            var f=q('#titFormula');
            toast('自动演示：'+q('#titV').textContent+(f?'；'+f.textContent:''));
            return;
          }
          var rem=eq-cur;
          if(rem>=5-1e-6) click('#titDrop5'); else if(rem>=1-1e-6) click('#titDrop1'); else click('#titDropHalf');
          later(step,60);
        }
        step();
      },160);
    }else if(key==='chem:balance'){
      click('#balReset');
      later(function(){ if(window.ChemBalance) window.ChemBalance.demo(); else click('#balAuto'); toast('自动演示：按系数逐步配平，天平回到水平（原子守恒）'); },200);
    }else if(key==='chem:limit'){
      if(window.ChemLimit){ window.ChemLimit.demo(); toast('自动演示：开始反应 → 记录 → 切换 A 过量 → 开始反应 → 记录'); }
      else { click('#limitReset'); }
    }else if(key==='bio:microscope'){
      if(window.BioMicroscope){ window.BioMicroscope.demo(); toast('自动演示：对光 → 放片 → 低倍调焦 → 移像居中 → 高倍镜 → 细准焦 → 清晰观察'); }
      else { click('#microReset'); }
    }else if(key==='bio:plasmolysis'){
      if(window.BioPlasmolysis){ window.BioPlasmolysis.demo(); toast('自动演示：滴加 0.3 g·mL⁻¹ 蔗糖 → 质壁分离 → 滴加清水 → 质壁分离复原'); }
      else { click('#plasReset'); }
    }else if(key==='bio:transport'){
      if(window.BioTransport){ window.BioTransport.demo(); toast('自动演示：自由扩散 → 协助扩散 → 主动运输 → 切断 ATP 观察停止 → 恢复 ATP 纠正'); }
      else { click('#transReset'); }
    }else if(key==='bio:respiration'){
      if(window.BioRespiration){ window.BioRespiration.demo(); toast('自动演示：配制培养液 → 有氧/无氧同时反应 → 石灰水变浑浊对比 → 酸性重铬酸钾检测酒精'); }
      else { click('#respReset'); }
    }else if(key==='bio:blood'){
      if(window.BioBlood){ window.BioBlood.demo(); toast('自动演示：先输错血型观察主侧凝集 → 按纠正方案改选同型血袋 → 重新配血并输注成功'); }
      else { click('#bloodReset'); }
    }else if(key==='bio:pigments'){
      if(window.BioPigments){ window.BioPigments.demo(); toast('自动演示：加 SiO₂/CaCO₃/无水乙醇 → 研磨 → 过滤 → 画线 3 次 → 纸层析四条色素带分开'); }
      else { click('#pigReset'); }
    }else if(key==='phy:circuit'){
      if(window.PhyCircuit){ window.PhyCircuit.demo(); toast('自动演示：闭合开关 → 串联读数 → 改变电源电压 → 并联对比'); }
      else { click('#circReset'); }
    }else if(key==='phy:problem'){
      if(window.PhyProblem){ window.PhyProblem.reset(); later(function(){ window.PhyProblem.play(); toast('自动演示：按当前题图受力开始连续模拟'); },180); }
    }else if(key==='phy:phy-exam'){
      if(window.PhyExam){ window.PhyExam.demo(); toast('自动演示：切换核心实验参数并播放完整过程'); }
    }else if(key==='chem:chem-exam'){
      if(window.ChemExam){ window.ChemExam.demo(); toast('自动演示：切换核心实验条件并播放完整过程'); }
    }else if(key==='bio:bio-exam'){
      if(window.BioExam){ window.BioExam.demo(); toast('自动演示：切换核心实验条件并播放完整过程'); }
    }else{ toast('当前页面暂无可演示的实验'); }
  }

  
  var stickyOpen=false, LS_POS_KEY='labStickyPos';
  try{
    stickyOpen=localStorage.getItem('labStickyOpen')==='1';
  }catch(err){ stickyOpen=false; }
  function stickyClamp(){
    if(stickyEl.style.display==='none' || (!stickyEl.style.left && !stickyEl.style.top)) return;
    var w=stickyEl.offsetWidth||280, h=stickyEl.offsetHeight||180;
    var x=parseFloat(stickyEl.style.left), y=parseFloat(stickyEl.style.top);
    if(!isFinite(x)) x=window.innerWidth-w-14;
    if(!isFinite(y)) y=window.innerHeight-h-82;
    stickyEl.style.left=Math.round(Math.max(8,Math.min(Math.max(8,window.innerWidth-w-8),x)))+'px';
    stickyEl.style.top=Math.round(Math.max(8,Math.min(Math.max(8,window.innerHeight-h-8),y)))+'px';
    stickyEl.style.right='auto'; stickyEl.style.bottom='auto';
  }
  function stickyRestore(){
    try{
      var p=JSON.parse(localStorage.getItem(LS_POS_KEY)||'null');
      if(p && isFinite(p.x) && isFinite(p.y)){
        stickyEl.style.left=Math.round(p.x)+'px'; stickyEl.style.top=Math.round(p.y)+'px';
        stickyEl.style.right='auto'; stickyEl.style.bottom='auto';
      }
    }catch(err){}
    stickyEl.classList.toggle('collapsed',!stickyOpen);
    stickyClamp();
  }
  function stickySavePos(){
    try{
      if(!stickyEl.style.left) return;
      localStorage.setItem(LS_POS_KEY,JSON.stringify({x:parseInt(stickyEl.style.left,10)||0,y:parseInt(stickyEl.style.top,10)||0}));
    }catch(err){}
  }
  function narrowNotes(){ return window.innerWidth<=720; }
  function collapseLiveNoteForNarrow(){
    if(!narrowNotes()) return;
    var b=q('#labLiveNotesDock .lnote-fixed:not(.collapsed) .lnote-fold');
    if(b) b.click();
  }
  stickyRestore();
  function stickySetOpen(open){
    stickyOpen=!!open;
    if(stickyOpen) collapseLiveNoteForNarrow();
    try{ localStorage.setItem('labStickyOpen',stickyOpen?'1':'0'); }catch(err){}
    renderSticky();
  }
  function syncSticky(){ renderSticky(); if(drawer.classList.contains('open')) renderExam(); }
  function renderSticky(){
    var el=q('#labSticky'); if(!el) return;
    var key=activeKey(), proc=PROCEDURES[key];
    if(!proc || !proc.steps || !proc.steps.length){ el.style.display='none'; document.body.classList.remove('has-sticky','sticky-collapsed'); if(q('#coachSticky')) q('#coachSticky').classList.remove('on'); return; }
    el.style.display='';
    el.classList.toggle('collapsed',!stickyOpen);
    document.body.classList.add('has-sticky');
    document.body.classList.toggle('sticky-collapsed',!stickyOpen);
    if(q('#coachSticky')) q('#coachSticky').classList.toggle('on',stickyOpen);
    var ps=getProc(key), total=proc.steps.length; if(ps.cur>=total) ps.cur=total-1; if(ps.cur<0) ps.cur=0;
    var cur=ps.cur, st=proc.steps[cur], doneN=proc.steps.filter(function(_,i){return ps.done[i]}).length;
    var headTitle=q('#lsHead b'); if(headTitle) headTitle.textContent=stickyOpen?'📌 实验便签':'📌'; q('#lsHead').title='实验便签 · 第 '+(cur+1)+'/'+total+' 步 · '+st.t+'（单击展开/收起 · 拖动或方向键移动）';
    q('#lsPos').textContent=(cur+1)+'/'+total;
    var nowEl=q('#lsNow'); if(nowEl) nowEl.textContent=st.t;
    var togEl=q('#lsToggle'); togEl.textContent=stickyOpen?'收起':'▸'; togEl.setAttribute('aria-expanded',stickyOpen?'true':'false'); togEl.setAttribute('aria-label',(stickyOpen?'收起':'展开')+'实验便签');
    el.setAttribute('data-open',stickyOpen?'1':'0');
    var P=PREDICT[key], savedP=P?getPred(key):null, predHtml='';
    if(savedP){
      var okP=savedP.choice===P.answer;
      predHtml='<div class="ls-pred'+(savedP.revealed?(okP?' ok':' bad'):'')+'"><b>🎯 我的预测</b><p>'+esc(P.options[savedP.choice])+(savedP.revealed?' · '+(okP?'正确':'与正解不同（'+esc(P.options[P.answer])+'）'):' · 做完后揭晓')+'</p></div>';
    }
    var bodyHtml=predHtml+'<div class="ls-step">第 '+(cur+1)+' / '+total+' 步 · 已完成 '+doneN+' / '+total+' 步</div>'+
      '<h4>'+esc(st.t)+'</h4>'+
      '<div class="ls-row do"><b>标准操作</b><p>'+esc(st.do)+'</p></div>'+
      '<div class="ls-row why"><b>为什么这样做</b><p>'+esc(st.why||'按标准操作完成，减少系统误差与安全隐患。')+'</p></div>'+
      '<div class="ls-row trap"><b>易错提醒</b><p>'+esc(st.trap)+'</p></div>'+
      '<div class="ls-actions">'+
        '<button type="button" class="btn small" id="lsPrev"'+(cur<=0?' disabled':'')+'>‹ 上一步</button>'+
        '<button type="button" class="btn small primary" id="lsDone">'+(ps.done[cur]?'下一步 →':'完成本步 ✓')+'</button>'+
        '<button type="button" class="btn small" id="lsNext"'+(cur>=total-1?' disabled':'')+'>下一步 ›</button>'+
        '<button type="button" class="btn small" id="lsFull">完整流程</button>'+
      '</div>';
    if(!q('#lsBody')) return;
    q('#lsBody').innerHTML=bodyHtml;
    q('#lsPrev').addEventListener('click',function(){ if(ps.cur>0){ ps.cur--; syncSticky(); } });
    q('#lsNext').addEventListener('click',function(){ if(ps.cur<total-1){ ps.cur++; syncSticky(); } });
    q('#lsDone').addEventListener('click',function(){
      ps.done[ps.cur]=true;
      if(ps.cur<total-1){ ps.cur++; syncSticky(); toast('已完成本步，自动进入下一步'); }
      else { syncSticky(); var allDone=proc.steps.every(function(_,i){return ps.done[i]}); toast(allDone?'标准流程全部完成，可打开考点速查复盘':'已标记完成'); if(allDone) revealIfComplete(key); }
    });
    q('#lsFull').addEventListener('click',function(){ openExam('steps'); });
    if(focusOpen) renderFocusChrome();
    if(stickyOpen) collapseLiveNoteForNarrow();
    stickyClamp();
  }
  q('#coachSticky').addEventListener('click',function(){ stickySetOpen(!stickyOpen); setDockOpen(false); });
  q('#lsToggle').addEventListener('click',function(){ stickySetOpen(!stickyOpen); });
  var lsDrag=null;
  q('#lsHead').addEventListener('pointerdown',function(e){
    if(e.target.closest('button') || (e.button!==undefined && e.button!==0)) return;
    var r=stickyEl.getBoundingClientRect();
    lsDrag={dx:e.clientX-r.left,dy:e.clientY-r.top,sx:e.clientX,sy:e.clientY,moved:false};
    stickyEl.classList.add('dragging'); stickyEl.style.left=Math.round(r.left)+'px'; stickyEl.style.top=Math.round(r.top)+'px'; stickyEl.style.right='auto'; stickyEl.style.bottom='auto';
    e.preventDefault();
  });
  q('#lsHead').addEventListener('keydown',function(e){
    if(e.target.closest('button')) return;
    var d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!d) return;
    e.preventDefault();
    var step=e.shiftKey?48:16;
    var r=stickyEl.getBoundingClientRect(), w=stickyEl.offsetWidth||280, h=stickyEl.offsetHeight||180;
    var x=Math.round(Math.max(8,Math.min(Math.max(8,window.innerWidth-w-8),r.left+d[0]*step)));
    var y=Math.round(Math.max(8,Math.min(Math.max(8,window.innerHeight-h-8),r.top+d[1]*step)));
    stickyEl.style.left=x+'px'; stickyEl.style.top=y+'px'; stickyEl.style.right='auto'; stickyEl.style.bottom='auto';
    stickySavePos();
  });
  document.addEventListener('pointermove',function(e){
    if(!lsDrag) return;
    if(Math.abs(e.clientX-lsDrag.sx)+Math.abs(e.clientY-lsDrag.sy)>4) lsDrag.moved=true;
    if(!lsDrag.moved) return;
    var w=stickyEl.offsetWidth||280, h=stickyEl.offsetHeight||180;
    var x=Math.round(Math.max(8,Math.min(Math.max(8,window.innerWidth-w-8),e.clientX-lsDrag.dx)));
    var y=Math.round(Math.max(8,Math.min(Math.max(8,window.innerHeight-h-8),e.clientY-lsDrag.dy)));
    stickyEl.style.left=x+'px'; stickyEl.style.top=y+'px';
  });
  function endLsDrag(){
    if(!lsDrag) return;
    var moved=lsDrag.moved; lsDrag=null; stickyEl.classList.remove('dragging');
    if(!moved){ if(!stickyOpen) stickySetOpen(true); return; }
    stickyClamp(); stickySavePos();
  }
  document.addEventListener('pointerup',endLsDrag);
  document.addEventListener('pointercancel',endLsDrag);
  window.addEventListener('resize',function(){ if(stickyOpen) collapseLiveNoteForNarrow(); stickyClamp(); });

  
  var FOCUS_NOTE_DEFS=[
    {id:'step',label:'当前步骤',en:'Step'},
    {id:'purpose',label:'实验目的',en:'Purpose'},
    {id:'object',label:'实验对象',en:'Object'},
    {id:'equip',label:'器材药品',en:'Apparatus'},
    {id:'formula',label:'公式·方程式',en:'Formula'},
    {id:'essence',label:'实验本质',en:'Essence'},
    {id:'extension',label:'拓展延伸',en:'Extension'},
    {id:'points',label:'考点落点',en:'Exam Points'},
    {id:'traps',label:'易错提醒',en:'Pitfalls'}
  ];
  var focusEl=null, focusOpen=false, focusKey=null, focusSaved=null, focusCtrlOpen=false;
  var focusNotesOpen=true;
  try{ focusNotesOpen=localStorage.getItem('labFocusNotesOpen')!=='0'; }catch(err){}
  var focusNotes=(function(){
    var fallback=['step','formula','essence','points','traps'];
    try{
      var raw=JSON.parse(localStorage.getItem('labFocusNotes')||'null');
      if(Array.isArray(raw)){
        var valid=raw.filter(function(id){ return FOCUS_NOTE_DEFS.some(function(d){ return d.id===id; }); });
        if(valid.length) return valid.slice(0,6);
      }
    }catch(err){}
    return fallback;
  })();
  function saveFocusNotes(){ try{ localStorage.setItem('labFocusNotes',JSON.stringify(focusNotes)); }catch(err){} }
  var focusNoteOpen=(function(){
    try{
      var raw=JSON.parse(localStorage.getItem('labFocusOpenNotes')||'null');
      if(Array.isArray(raw)) return raw.filter(function(id){ return FOCUS_NOTE_DEFS.some(function(d){ return d.id===id; }); });
    }catch(err){}
    return focusNotes.length?[focusNotes[0]]:['step'];
  })();
  function saveFocusNoteOpen(){ try{ localStorage.setItem('labFocusOpenNotes',JSON.stringify(focusNoteOpen)); }catch(err){} }
  function toggleFocusNoteOpen(id){
    var idx=focusNoteOpen.indexOf(id), open=idx<0;
    if(open) focusNoteOpen.push(id); else focusNoteOpen.splice(idx,1);
    saveFocusNoteOpen();
    var section=focusEl?focusEl.querySelector('.fs-note[data-note="'+id+'"]'):null;
    if(!section) return;
    section.classList.toggle('collapsed',!open);
    var btn=section.querySelector('.fs-note-fold');
    if(btn){ btn.setAttribute('aria-expanded',open?'true':'false'); btn.title=open?'收起便签':'展开便签'; btn.textContent=open?'▾':'▸'; }
  }
  function fsClip(s,n){ s=String(s==null?'':s); return s.length>n?s.slice(0,n).replace(/[，。；、\s]+$/,'')+'…':s; }
  function fsList(arr,max){
    arr=Array.isArray(arr)?arr:(arr?[arr]:[]);
    if(!arr.length) return '<p class="fs-empty">暂无</p>';
    var out='<ul>'+arr.slice(0,max).map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>';
    if(arr.length>max) out+='<p class="fs-more">另有 '+(arr.length-max)+' 条，点「全部 ↗」查看完整模块。</p>';
    return out;
  }
  function fsChips(arr){
    arr=Array.isArray(arr)?arr:(arr?[arr]:[]);
    if(!arr.length) return '<span class="fs-empty">—</span>';
    var max=8, out=arr.slice(0,max).map(function(x){ return '<span class="fs-chip">'+esc(x)+'</span>'; }).join('');
    if(arr.length>max) out+='<span class="fs-chip">+'+(arr.length-max)+'</span>';
    return out;
  }
  function focusNoteBody(id,key,data){
    var proc=PROCEDURES[key], ps=proc?getProc(key):null, st=proc&&proc.steps&&proc.steps.length?proc.steps[Math.min(ps.cur,proc.steps.length-1)]:null;
    if(id==='step'){
      if(!st) return '<p class="fs-empty">当前实验暂无标准流程便签。</p>';
      var total=proc.steps.length, doneN=proc.steps.filter(function(_,i){ return ps.done[i]; }).length;
      var P=PREDICT[key], savedP=P?getPred(key):null, predHtml='';
      if(savedP){
        var okP=savedP.choice===P.answer;
        predHtml='<div class="fs-pred'+(savedP.revealed?(okP?' ok':' bad'):'')+'"><b>我的预测</b>'+esc(P.options[savedP.choice])+(savedP.revealed?' · '+(okP?'正确':'与正解不同'):' · 做完揭晓')+'</div>';
      }
      return '<div class="fs-step-meta"><span>第 '+(ps.cur+1)+' / '+total+' 步</span><span>已完成 '+doneN+' / '+total+'</span></div>'+predHtml+
        '<h4>'+esc(st.t)+'</h4>'+
        '<div class="fs-row do"><b>标准操作</b><p>'+esc(st.do)+'</p></div>'+
        '<div class="fs-row why"><b>为什么这样做</b><p>'+esc(st.why||'按标准操作完成，减少系统误差与安全隐患。')+'</p></div>'+
        '<div class="fs-row trap"><b>易错提醒</b><p>'+esc(st.trap)+'</p></div>'+
        '<div class="fs-ops">'+
          '<button type="button" class="btn small" data-fs-op="prev"'+(ps.cur<=0?' disabled':'')+'>‹ 上一步</button>'+
          '<button type="button" class="btn small primary" data-fs-op="done">'+(ps.done[ps.cur]?'下一步 →':'完成本步 ✓')+'</button>'+
          '<button type="button" class="btn small" data-fs-op="next"'+(ps.cur>=total-1?' disabled':'')+'>下一步 ›</button>'+
          '<button type="button" class="btn small" data-fs-op="full">完整流程</button>'+
        '</div>';
    }
    if(id==='purpose') return fsList(data.purpose,2);
    if(id==='object') return fsList(data.object,2);
    if(id==='equip') return '<div class="fs-sub">仪器设备</div><div class="fs-chips">'+fsChips(data.equip)+'</div><div class="fs-sub">药品 / 材料</div><div class="fs-chips">'+fsChips(data.materials)+'</div>';
    if(id==='formula'){
      var fs=Array.isArray(data.formulas)?data.formulas:[];
      if(!fs.length) return '<p class="fs-empty">暂无</p>';
      var out=fs.slice(0,2).map(function(f){
        return '<div class="fs-formula"><div class="fs-formula-name">'+esc(f.name||'')+'</div><div class="fs-expr">'+esc(f.expr||'')+'</div>'+(f.note?'<p class="fs-note-note">'+esc(fsClip(f.note,88))+'</p>':'')+'</div>';
      }).join('');
      if(fs.length>2) out+='<p class="fs-more">另有 '+(fs.length-2)+' 组公式 / 方程式，点「全部 ↗」查看。</p>';
      return out;
    }
    if(id==='essence'){
      var text=data.essence||'';
      if(!text) return '<p class="fs-empty">暂无</p>';
      var long=text.length>240;
      return '<p>'+esc(long?fsClip(text,240):text)+'</p>'+(long?'<p class="fs-more">点「全部 ↗」查看完整实验本质。</p>':'');
    }
    if(id==='extension') return fsList(data.extension,2);
    if(id==='points'){
      var pOut=fsList(data.points,3);
      if(data.see) pOut+='<p class="fs-note-note"><b>应看到：</b>'+esc(fsClip(data.see,110))+'</p>';
      return pOut;
    }
    if(id==='traps') return fsList(data.traps,3);
    return '';
  }
  function renderFocusChrome(){
    if(!focusOpen||!focusEl) return;
    var key=focusKey||activeKey(), def=LABS[key], data=examData(key)||{};
    q('#fsTitle').textContent=def?def.name:'';
    q('#fsStep').textContent=def?'':'';
    var proc=PROCEDURES[key];
    if(proc&&proc.steps&&proc.steps.length){
      var ps=getProc(key), cur=Math.max(0,Math.min(ps.cur,proc.steps.length-1));
      q('#fsStep').textContent='第 '+(cur+1)+' / '+proc.steps.length+' 步 · '+proc.steps[cur].t;
    } else if(def&&def.catalog) q('#fsStep').textContent='实验卡 '+def.catalog;
    q('#fsPins').innerHTML=FOCUS_NOTE_DEFS.map(function(d){
      var on=focusNotes.indexOf(d.id)>=0;
      return '<button type="button" class="fs-pin'+(on?' on':'')+'" data-fs-pin="'+d.id+'" aria-pressed="'+(on?'true':'false')+'">'+esc(d.label)+'</button>';
    }).join('');
    var html='';
    FOCUS_NOTE_DEFS.forEach(function(d){
      if(focusNotes.indexOf(d.id)<0) return;
      var open=focusNoteOpen.indexOf(d.id)>=0;
      html+='<section class="fs-note fs-note-'+d.id+(open?'':' collapsed')+'" data-note="'+d.id+'" aria-label="'+esc(d.label)+'">'+
        '<header class="fs-note-head" data-fs-fold="'+d.id+'">'+
        '<button type="button" class="fs-note-fold" data-fs-fold="'+d.id+'" aria-expanded="'+(open?'true':'false')+'" title="'+(open?'收起便签':'展开便签')+'">'+(open?'▾':'▸')+'</button>'+
        '<span class="fs-note-tag">'+esc(d.en)+'</span><b>'+esc(d.label)+'</b>'+
        '<button type="button" class="fs-note-open" data-fs-open="'+(d.id==='step'?'steps':d.id)+'" title="在实验信息中查看完整内容">全部 ↗</button></header>'+
        '<div class="fs-note-body">'+focusNoteBody(d.id,key,data)+'</div></section>';
    });
    if(!html) html='<p class="fs-empty fs-notes-empty">还没有贴便签。点上方板块名即可添加（最多 6 张，至少 1 张）。</p>';
    q('#fsNotesList').innerHTML=html;
  }
  function focusStepOp(op){
    var key=focusKey||activeKey(), proc=PROCEDURES[key]; if(!proc||!proc.steps||!proc.steps.length) return;
    var ps=getProc(key), total=proc.steps.length;
    if(op==='prev'){ if(ps.cur>0) ps.cur--; }
    else if(op==='next'){ if(ps.cur<total-1) ps.cur++; }
    else if(op==='done'){
      ps.done[ps.cur]=true;
      if(ps.cur<total-1){ ps.cur++; toast('已完成本步，自动进入下一步'); }
      else {
        var allDone=proc.steps.every(function(_,i){ return ps.done[i]; });
        toast(allDone?'标准流程全部完成，可打开考点速查复盘':'已标记完成');
        if(allDone) revealIfComplete(key);
      }
    } else if(op==='full'){ openExam('steps'); return; }
    syncSticky(); syncPredictButton();
  }
  function toggleFocusPin(id){
    var idx=focusNotes.indexOf(id);
    if(idx>=0){
      if(focusNotes.length<=1){ toast('至少保留 1 张便签'); return; }
      focusNotes.splice(idx,1);
      var oi=focusNoteOpen.indexOf(id); if(oi>=0) focusNoteOpen.splice(oi,1);
    } else {
      if(focusNotes.length>=6){ toast('最多同时贴 6 张便签，先收一张再加'); return; }
      focusNotes.push(id);
      if(focusNoteOpen.indexOf(id)<0) focusNoteOpen.push(id);
    }
    saveFocusNotes(); saveFocusNoteOpen(); renderFocusChrome();
  }
  function toggleFocusNotes(force){
    focusNotesOpen=typeof force==='boolean'?force:!focusNotesOpen;
    try{ localStorage.setItem('labFocusNotesOpen',focusNotesOpen?'1':'0'); }catch(err){}
    if(!focusEl) return;
    focusEl.classList.toggle('notes-off',!focusNotesOpen);
    var b=q('#fsNotesBtn'); if(b){ b.classList.toggle('on',focusNotesOpen); b.setAttribute('aria-pressed',focusNotesOpen?'true':'false'); }
    if(focusOpen&&focusKey) redrawActive(focusKey);
  }
  function toggleFocusCtrl(force){
    focusCtrlOpen=typeof force==='boolean'?force:!focusCtrlOpen;
    if(!focusEl) return;
    focusEl.classList.toggle('ctrl-open',focusCtrlOpen);
    var b=q('#fsCtrl'); if(b){ b.classList.toggle('on',focusCtrlOpen); b.setAttribute('aria-pressed',focusCtrlOpen?'true':'false'); }
  }
  function ensureFocus(){
    if(focusEl) return focusEl;
    focusEl=document.createElement('div'); focusEl.className='focus-stage'; focusEl.id='labFocus';
    focusEl.setAttribute('role','dialog'); focusEl.setAttribute('aria-modal','true'); focusEl.setAttribute('aria-label','专注演示：放大画面与多板块便签墙'); focusEl.setAttribute('tabindex','-1');
    focusEl.innerHTML=
      '<header class="fs-bar">'+
        '<div class="fs-id"><span class="fs-kicker">FOCUS STAGE · 专注演示</span><b id="fsTitle"></b><span class="fs-step" id="fsStep"></span></div>'+
        '<div class="fs-tools">'+
          '<button type="button" class="fs-btn" id="fsDemo" title="按标准流程自动演示（D）">▶ 自动<span class="fs-long">演示</span></button>'+
          '<button type="button" class="fs-btn" id="fsReset" title="重置当前实验（R）">↺ 重置</button>'+
          '<button type="button" class="fs-btn" id="fsLens" title="放大细节与读数（Z）">🔍 细节<span class="fs-long">放大</span></button>'+
          '<button type="button" class="fs-btn" id="fsCtrl" title="打开实验操作台（C）" aria-pressed="false">🎛 操作台</button>'+
          '<button type="button" class="fs-btn on" id="fsNotesBtn" title="显示 / 隐藏多板块便签墙（N）" aria-pressed="true">📌 便签<span class="fs-long">墙</span></button>'+
          '<button type="button" class="fs-btn fs-close" id="fsClose" title="退出专注演示（Esc）">✕ 退出<span class="fs-long"> Esc</span></button>'+
        '</div>'+
      '</header>'+
      '<div class="fs-body">'+
        '<section class="fs-stage" aria-label="放大的演示画面">'+
          '<div class="fs-slot" id="fsSlot"></div>'+
          '<div class="fs-caption"><span>悬停 / 点击画面上的小圆点看器材标注 · 双击画面打开细节放大 · 右上「操作台」调参数</span><span class="fs-keys">F 退出 · N 便签墙 · C 操作台</span></div>'+
        '</section>'+
        '<aside class="fs-notes" id="fsNotes" aria-label="多板块便签墙">'+
          '<div class="fs-notes-head"><b>📌 多板块便签墙</b><span title="点板块增删 · 点卡片折叠展开 · 自动记住">点板块增删 · 可折叠</span></div>'+
          '<div class="fs-pins" id="fsPins"></div>'+
          '<div class="fs-notes-list" id="fsNotesList"></div>'+
        '</aside>'+
        '<div class="fs-ctrl" id="fsCtrlPanel" aria-label="实验操作台">'+
          '<div class="fs-ctrl-head"><b>🎛 实验操作台</b><button type="button" class="fs-btn" id="fsCtrlClose">收起</button></div>'+
          '<div class="fs-ctrl-slot" id="fsCtrlSlot"></div>'+
        '</div>'+
      '</div>';
    document.body.appendChild(focusEl);
    q('#fsClose').addEventListener('click',function(){ closeFocus(); });
    q('#fsDemo').addEventListener('click',function(){ demoActive(); });
    q('#fsReset').addEventListener('click',function(){ resetActive(); });
    q('#fsLens').addEventListener('click',function(){ openLens(); });
    q('#fsCtrl').addEventListener('click',function(){ toggleFocusCtrl(); });
    q('#fsCtrlClose').addEventListener('click',function(){ toggleFocusCtrl(false); });
    q('#fsNotesBtn').addEventListener('click',function(){ toggleFocusNotes(); });
    focusEl.addEventListener('click',function(e){
      var pin=e.target.closest('[data-fs-pin]'); if(pin){ toggleFocusPin(pin.dataset.fsPin); return; }
      var op=e.target.closest('[data-fs-op]'); if(op){ focusStepOp(op.dataset.fsOp); return; }
      var open=e.target.closest('[data-fs-open]'); if(open){ openExam(open.dataset.fsOpen); return; }
      var fold=e.target.closest('[data-fs-fold]'); if(fold){ toggleFocusNoteOpen(fold.dataset.fsFold); }
    });
    return focusEl;
  }
  function redrawActive(key){
    var fire=function(){
      try{ window.dispatchEvent(new Event('resize')); }catch(err){}
      if(activeKey()!==key) return;
      var api=null;
      if(key==='phy:circuit') api=window.PhyCircuit;
      else if(key==='phy:pendulum') api=window.PhyPendulum;
      else if(key==='phy:equilibrium') api=window.PhyEquilibrium;
      else if(key==='chem:balance') api=window.ChemBalance;
      else if(key==='chem:limit') api=window.ChemLimit;
      else if(key==='bio:microscope') api=window.BioMicroscope;
      else if(key==='bio:plasmolysis') api=window.BioPlasmolysis;
      else if(key==='bio:transport') api=window.BioTransport;
      else if(key==='bio:respiration') api=window.BioRespiration;
      else if(key==='bio:blood') api=window.BioBlood;
      else if(key==='bio:pigments') api=window.BioPigments;
      if(api&&api.draw){ try{ api.draw(); }catch(err){} }
    };
    setTimeout(fire,0); setTimeout(fire,120);
  }
  function openFocus(){
    var key=activeKey(), def=LABS[key];
    if(!key||!def){ toast('当前页面暂无可专注演示'); return; }
    var host=q(def.host); if(!host){ toast('未找到当前演示画面'); return; }
    ensureFocus();
    if(focusOpen) closeFocus(true);
    focusKey=key;
    var leftCard=host.closest('.card'), ctrl=null;
    if(leftCard&&leftCard.parentElement){
      ctrl=Array.prototype.filter.call(leftCard.parentElement.children,function(c){ return c!==leftCard && c.classList.contains('card'); })[0]||null;
    }
    focusSaved={host:host,parent:host.parentNode,next:host.nextSibling,ctrl:ctrl,ctrlParent:ctrl?ctrl.parentNode:null,ctrlNext:ctrl?ctrl.nextSibling:null};
    if(lens.classList.contains('open')) closeLens();
    if(drawer.classList.contains('open')) closeExam();
    help.classList.remove('open');
    host.classList.add('fs-host');
    q('#fsSlot').appendChild(host);
    if(ctrl){ ctrl.classList.add('fs-ctrl-card'); q('#fsCtrlSlot').appendChild(ctrl); }
    q('#fsCtrl').style.display=ctrl?'':'none';
    focusOpen=true; focusCtrlOpen=false;
    q('#fsTitle').textContent=def.name;
    focusEl.classList.add('open');
    document.body.classList.add('focus-open');
    toggleFocusCtrl(false);
    toggleFocusNotes(focusNotesOpen);
    renderFocusChrome();
    redrawActive(key);
    setTimeout(function(){ if(focusOpen){ redrawActive(focusKey); focusEl.focus(); } },80);
  }
  function closeFocus(silent){
    if(!focusOpen) return;
    var key=focusKey, saved=focusSaved;
    focusOpen=false; focusSaved=null; focusKey=null; focusCtrlOpen=false;
    if(focusEl){ focusEl.classList.remove('open','ctrl-open','notes-off'); }
    document.body.classList.remove('focus-open');
    if(saved){
      if(saved.host){ saved.host.classList.remove('fs-host'); if(saved.parent) saved.parent.insertBefore(saved.host,saved.next||null); }
      if(saved.ctrl){ saved.ctrl.classList.remove('fs-ctrl-card'); if(saved.ctrlParent) saved.ctrlParent.insertBefore(saved.ctrl,saved.ctrlNext||null); }
    }
    if(key) redrawActive(key);
    if(!silent){ var b=q('#coachFocus'); if(b) b.focus(); toast('已退出专注演示'); }
  }
  q('#coachFocus').addEventListener('click',function(){ if(focusOpen) closeFocus(); else openFocus(); });

  
  var lensState={scale:1,x:0,y:0,drag:null};
  function applyLens(){
    q('#llPan').style.transform='translate('+lensState.x+'px,'+lensState.y+'px) scale('+lensState.scale+')';
    q('#llZoom').textContent=Math.round(lensState.scale*100)+'%';
  }
  function resetLens(){ lensState.scale=1; lensState.x=0; lensState.y=0; applyLens(); }
  function zoomLens(f,px,py){
    var old=lensState.scale;
    var ns=Math.max(0.6,Math.min(4,old*f));
    if(px!==undefined){
      var r=q('#llStage').getBoundingClientRect(), cx=px-r.left-r.width/2, cy=py-r.top-r.height/2;
      lensState.x=cx-(cx-lensState.x)*(ns/old);
      lensState.y=cy-(cy-lensState.y)*(ns/old);
    }
    lensState.scale=ns; applyLens();
  }
  function panLens(dx,dy){ lensState.x+=dx; lensState.y+=dy; applyLens(); }
  function closeLens(){ lens.classList.remove('open'); lensState.drag=null; }
  function tx(sel){ var e=q(sel); return e?String(e.textContent||'').trim():''; }
  function titrationLens(){
    var v=0, vm=tx('#titV').match(/-?\d+(\.\d+)?/); if(vm) v=Math.max(0,Math.min(50,parseFloat(vm[0])));
    var top=Math.max(0,Math.floor((v-1.1)*10)/10), span=2.2, bottom=top+span;
    var yTop=72, yBot=308;
    function Y(val){ return yTop+(val-top)/(bottom-top)*(yBot-yTop); }
    var svg='<svg viewBox="0 0 640 360" class="ll-svg" role="img" aria-label="滴定管凹液面读数放大">'+
      '<rect width="640" height="360" fill="#0d141d"/>'+
      '<text x="28" y="26" fill="#8b9bb0" font-size="13">酸式滴定管刻度放大 · 0.1 mL 分度 · 估读到 0.01 mL</text>'+
      '<rect x="228" y="28" width="84" height="304" rx="8" fill="rgba(159,216,255,.06)" stroke="#9fd8ff" stroke-width="2"/>'+
      '<path d="M232 '+Y(v).toFixed(1)+' Q270 '+(Y(v)+14).toFixed(1)+' 308 '+Y(v).toFixed(1)+' L308 330 L232 330 Z" fill="rgba(120,190,245,.42)"/>';
    var nTicks=Math.round(span*10);
    for(var i=0;i<=nTicks;i++){
      var val=top+i/10; if(val<0||val>50) continue;
      var y=Y(val), major=Math.abs(val-Math.round(val))<1e-6, half=Math.abs(val*2-Math.round(val*2))<1e-6;
      var len=major?32:(half?22:13);
      svg+='<line x1="228" y1="'+y.toFixed(1)+'" x2="'+(228+len)+'" y2="'+y.toFixed(1)+'" stroke="'+(major?'#d7efff':'#6da8c9')+'" stroke-width="'+(major?1.8:1)+'"/>';
      if(major) svg+='<text x="218" y="'+(y+4).toFixed(1)+'" text-anchor="end" fill="#c9d6e4" font-size="15" font-family="Consolas,monospace">'+Math.round(val)+'</text>';
    }
    var yv=Y(v);
    svg+='<path d="M232 '+yv.toFixed(1)+' Q270 '+(yv+14).toFixed(1)+' 308 '+yv.toFixed(1)+'" fill="none" stroke="#7ee787" stroke-width="2.4"/>'+
      '<line x1="64" y1="'+yv.toFixed(1)+'" x2="560" y2="'+yv.toFixed(1)+'" stroke="#7ee787" stroke-width="1.2" stroke-dasharray="6 5" opacity=".85"/>'+
      '<text x="64" y="'+(yv-10).toFixed(1)+'" fill="#7ee787" font-size="14">视线与凹液面最低处相平</text>'+
      '<rect x="388" y="'+(yv-34).toFixed(1)+'" width="200" height="54" rx="10" fill="rgba(63,182,168,.14)" stroke="#3fb6a8"/>'+
      '<text x="402" y="'+(yv-10).toFixed(1)+'" fill="#9fd8ff" font-size="12">当前读数（估读到 0.01 mL）</text>'+
      '<text x="402" y="'+(yv+14).toFixed(1)+'" fill="#e9fffb" font-size="20" font-family="Consolas,monospace">'+v.toFixed(2)+' mL</text></svg>';
    return {title:'滴定管凹液面读数放大', html:svg, caption:'当前读数 '+v.toFixed(2)+' mL · 溶液颜色：'+(tx('#titColor')||'—')+'。滴定管精确到 0.01 mL，读数前静置 0.5～1 min；俯视读数偏小、仰视读数偏大；深色溶液读液面上沿；接近终点时改加半滴并摇匀，红色恰好褪去且 30 s 不恢复为终点。'};
  }
  function cylinderLens(){
    var v=10, vm=tx('#benchCylText').match(/-?\d+(\.\d+)?/); if(vm) v=parseFloat(vm[0]);
    v=Math.max(0,Math.min(20,v));
    var max=25, yTop=54, yBot=318;
    function Y(val){ return yBot-(val/max)*(yBot-yTop); }
    var yv=Y(v), yEdge=yv-12, cx=270, xScale=310, eyeX=556;
    var eyeDy=Math.min(68,Math.max(34,Math.min(yv-yTop-28,336-yv)));
    var crossT=40/(eyeX-cx);
    function apparent(s){
      var yHit=yv-s*eyeDy*crossT;
      return v+(yv-yHit)/(yBot-yTop)*max;
    }
    function captionFor(cur){
      if(cur.all) return '量筒量取 '+v.toFixed(1)+' mL：量筒放平稳，平视凹液面最低处；仰视读数偏小、俯视读数偏大。水溶液读凹液面最低处，汞读凸液面最高处；10 mL 量筒分度 0.1 mL，100 mL 量筒分度 1 mL；量筒不能加热或作反应容器。';
      var ap=apparent(cur.s), d=ap-v;
      if(Math.abs(cur.s)<0.02) return '平视：视线与凹液面最低处水平，读数 '+ap.toFixed(1)+' mL，与真实体积一致。量筒刻度自下而上增大；水溶液读凹液面最低处，汞读凸液面最高处。';
      if(d>0) return '俯视：视线从高处斜向下，与刻度线的交点偏上；刻度自下而上增大，读数 '+ap.toFixed(1)+' mL，比真实体积 '+v.toFixed(1)+' mL 偏大 +'+d.toFixed(1)+' mL。';
      return '仰视：视线从低处斜向上，与刻度线的交点偏下；刻度自下而上增大，读数 '+ap.toFixed(1)+' mL，比真实体积 '+v.toFixed(1)+' mL 偏小 '+Math.abs(d).toFixed(1)+' mL。';
    }
    function buildSvg(cur){
      var ap=apparent(cur.s), d=ap-v, yEye=yv-cur.s*eyeDy, yHit=yv-cur.s*eyeDy*crossT;
      var mode=cur.all?'all':(cur.s>0.02?'down':(cur.s<-0.02?'up':'level'));
      var activeCol=mode==='down'?'#ff8a80':(mode==='up'?'#e0a84f':'#7ee787');
      var op=function(k){ return (cur.all||mode===k)?'1':'.35'; };
      var stateTxt=cur.all?'当前量取体积（平视读数）':'当前视线读数';
      var deltaTxt=d>0.02?'比真实体积偏大 +'+d.toFixed(1)+' mL':(d<-0.02?'比真实体积偏小 '+Math.abs(d).toFixed(1)+' mL':'平视：读数正确');
      var svg='<svg viewBox="0 0 640 360" class="ll-svg" role="img" aria-label="量筒凹液面读数放大：平视、仰视、俯视示意与视线滑块">'+
        '<rect width="640" height="360" fill="#0d141d"/>'+
        '<text x="28" y="27" fill="#8b9bb0" font-size="13">'+(cur.all?'量筒读数放大 · 拖动下方滑块改变视线高度 · 刻度自下而上增大':'量筒读数放大 · '+(mode==='down'?'俯视':(mode==='up'?'仰视':'平视'))+'视线 · 刻度自下而上增大')+'</text>'+
        '<rect x="28" y="46" width="176" height="78" rx="10" fill="rgba(63,182,168,.14)" stroke="#3fb6a8"/>'+
        '<text x="42" y="66" fill="#9fd8ff" font-size="12">'+stateTxt+'</text>'+
        '<text id="cylReadout" x="42" y="93" fill="#e9fffb" font-size="24" font-family="Consolas,monospace">'+(cur.all?v:ap).toFixed(1)+' mL</text>'+
        '<text x="42" y="113" fill="'+(cur.all?'#8b9bb0':activeCol)+'" font-size="11">'+(cur.all?'真实量取体积 · 平视读数':deltaTxt)+'</text>'+
        '<rect x="28" y="134" width="176" height="172" rx="10" fill="rgba(159,216,255,.06)" stroke="rgba(159,216,255,.25)"/>'+
        '<text x="42" y="157" fill="#c9d6e4" font-size="12">读数规则（水溶液）</text>'+
        '<g opacity="'+op('level')+'"><text x="42" y="183" fill="#7ee787" font-size="14">平视：读数正确</text><text x="42" y="199" fill="#8b9bb0" font-size="11">视线与凹液面最低处相平</text></g>'+
        '<g opacity="'+op('down')+'"><text x="42" y="229" fill="#ff8a80" font-size="14">俯视：读数偏大</text><text x="42" y="245" fill="#8b9bb0" font-size="11">从高处斜向下看刻度</text></g>'+
        '<g opacity="'+op('up')+'"><text x="42" y="275" fill="#e0a84f" font-size="14">仰视：读数偏小</text><text x="42" y="291" fill="#8b9bb0" font-size="11">从低处斜向上看刻度</text></g>'+
        '<rect x="230" y="48" width="80" height="278" rx="7" fill="rgba(159,216,255,.05)" stroke="#9fd8ff" stroke-width="2"/>'+
        '<path d="M234 '+(yEdge-1).toFixed(1)+' Q'+cx+' '+(yv+12).toFixed(1)+' 306 '+(yEdge-1).toFixed(1)+' L306 322 L234 322 Z" fill="rgba(120,190,245,.42)"/>'+
        '<path d="M234 '+(yEdge-1).toFixed(1)+' Q'+cx+' '+(yv+12).toFixed(1)+' 306 '+(yEdge-1).toFixed(1)+'" fill="none" stroke="#7ee787" stroke-width="2.4"/>';
      for(var i=0;i<=50;i++){
        var val=i/2, y=Y(val), major=(i%2===0), five=(i%10===0);
        var len=five?24:(major?16:8);
        svg+='<line x1="'+xScale+'" y1="'+y.toFixed(1)+'" x2="'+(xScale-len)+'" y2="'+y.toFixed(1)+'" stroke="'+(five?'#d7efff':(major?'#9fd8ff':'#5d8aa8'))+'" stroke-width="'+(five?1.8:(major?1.2:.9))+'"/>';
        if(five) svg+='<text x="'+(xScale+12)+'" y="'+(y+4).toFixed(1)+'" fill="#c9d6e4" font-size="12" font-family="Consolas,monospace">'+Math.round(val)+'</text>';
      }
      if(cur.all){
        var yUp=yv-eyeDy*crossT, yDn=yv+eyeDy*crossT;
        svg+='<line x1="'+cx+'" y1="'+yv.toFixed(1)+'" x2="'+eyeX+'" y2="'+(yv-eyeDy).toFixed(1)+'" stroke="#ff8a80" stroke-width="1.4" stroke-dasharray="6 5"/>'+
          '<line x1="'+xScale+'" y1="'+yv.toFixed(1)+'" x2="'+eyeX+'" y2="'+yv.toFixed(1)+'" stroke="#7ee787" stroke-width="1.6" stroke-dasharray="6 5"/>'+
          '<line x1="'+cx+'" y1="'+yv.toFixed(1)+'" x2="'+eyeX+'" y2="'+(yv+eyeDy).toFixed(1)+'" stroke="#e0a84f" stroke-width="1.4" stroke-dasharray="6 5"/>'+
          '<circle cx="'+xScale+'" cy="'+yUp.toFixed(1)+'" r="3.5" fill="#ff8a80"/>'+
          '<circle cx="'+xScale+'" cy="'+yv.toFixed(1)+'" r="3.8" fill="#7ee787"/>'+
          '<circle cx="'+xScale+'" cy="'+yDn.toFixed(1)+'" r="3.5" fill="#e0a84f"/>'+
          '<circle cx="'+eyeX+'" cy="'+(yv-eyeDy).toFixed(1)+'" r="10" fill="none" stroke="#ff8a80" stroke-width="1.6"/><circle cx="'+eyeX+'" cy="'+(yv-eyeDy).toFixed(1)+'" r="3" fill="#ff8a80"/>'+
          '<text x="'+(eyeX+16)+'" y="'+(yv-eyeDy+4).toFixed(1)+'" fill="#ff8a80" font-size="13">俯视</text>'+
          '<circle cx="'+(eyeX+4)+'" cy="'+yv.toFixed(1)+'" r="10" fill="none" stroke="#7ee787" stroke-width="1.6"/><circle cx="'+(eyeX+4)+'" cy="'+yv.toFixed(1)+'" r="3" fill="#7ee787"/>'+
          '<text x="'+(eyeX+20)+'" y="'+(yv+4).toFixed(1)+'" fill="#7ee787" font-size="13">平视</text>'+
          '<circle cx="'+eyeX+'" cy="'+(yv+eyeDy).toFixed(1)+'" r="10" fill="none" stroke="#e0a84f" stroke-width="1.6"/><circle cx="'+eyeX+'" cy="'+(yv+eyeDy).toFixed(1)+'" r="3" fill="#e0a84f"/>'+
          '<text x="'+(eyeX+16)+'" y="'+(yv+eyeDy+4).toFixed(1)+'" fill="#e0a84f" font-size="13">仰视</text>';
      }else{
        var labelOff=yEye>316?-20:19;
        svg+='<line x1="'+xScale+'" y1="'+yv.toFixed(1)+'" x2="'+eyeX+'" y2="'+yv.toFixed(1)+'" stroke="rgba(126,231,135,.32)" stroke-width="1.2" stroke-dasharray="4 5"/>'+
          '<line x1="'+cx+'" y1="'+yv.toFixed(1)+'" x2="'+eyeX+'" y2="'+yEye.toFixed(1)+'" stroke="'+activeCol+'" stroke-width="2" stroke-dasharray="6 5"/>'+
          '<circle cx="'+xScale+'" cy="'+yHit.toFixed(1)+'" r="4.4" fill="'+activeCol+'" stroke="rgba(10,14,20,.8)" stroke-width="1.2"/>'+
          '<circle cx="'+eyeX+'" cy="'+yEye.toFixed(1)+'" r="10" fill="none" stroke="'+activeCol+'" stroke-width="1.8"/><circle cx="'+eyeX+'" cy="'+yEye.toFixed(1)+'" r="3.2" fill="'+activeCol+'"/>'+
          '<text x="'+(eyeX+16)+'" y="'+(yEye+4).toFixed(1)+'" fill="'+activeCol+'" font-size="13">'+(mode==='down'?'俯视':(mode==='up'?'仰视':'平视'))+'</text>'+
          '<text x="'+(eyeX+16)+'" y="'+(yEye+labelOff+4).toFixed(1)+'" fill="'+activeCol+'" font-size="11">读数 '+ap.toFixed(1)+' mL '+(d>0.02?'(+'+d.toFixed(1)+')':(d<-0.02?'('+d.toFixed(1)+')':'(正确)'))+'</text>'+
          '<text x="'+(xScale+10)+'" y="'+(yHit-9).toFixed(1)+'" fill="'+activeCol+'" font-size="11">交点决定读数</text>';
      }
      svg+='<text x="'+cx+'" y="'+(yv-36).toFixed(1)+'" text-anchor="middle" fill="#9fd8ff" font-size="11">凹液面最低处</text>'+
        '<text x="28" y="346" fill="#8b9bb0" font-size="12">水溶液读凹液面最低处；汞为凸液面，读最高处。量筒仅粗略量取，不能加热或作反应容器。</text></svg>';
      return {svg:svg};
    }
    var controls='<div class="ll-ctl-row">'+
      '<div class="ll-ctl-head"><b>视线高度</b><span id="cylViewState">三线同屏：平视 / 俯视 / 仰视</span></div>'+
      '<input type="range" id="cylEyeRange" min="-1" max="1" step="0.05" value="0" aria-label="视线高度：负值仰视，0 平视，正值俯视">'+
      '<div class="ll-presets">'+
        '<button type="button" class="ll-btn" data-cyl-eye="-1">仰视</button>'+
        '<button type="button" class="ll-btn" data-cyl-eye="0">平视</button>'+
        '<button type="button" class="ll-btn" data-cyl-eye="1">俯视</button>'+
        '<button type="button" class="ll-btn active" id="cylAllBtn">三线同屏</button>'+
      '</div></div>';
    function bind(root){
      var cur={all:true,s:0};
      var range=root.querySelector('#cylEyeRange'), stateEl=root.querySelector('#cylViewState'), allBtn=root.querySelector('#cylAllBtn');
      var btns=Array.prototype.slice.call(root.querySelectorAll('[data-cyl-eye]'));
      function render(){
        var panEl=q('#llPan'); if(panEl) panEl.innerHTML=buildSvg(cur).svg;
        var cap=q('#llCaption'); if(cap) cap.textContent=captionFor(cur);
        if(stateEl){
          if(cur.all) stateEl.textContent='三线同屏：平视 / 俯视 / 仰视';
          else{
            var nm=cur.s>0.02?'俯视':(cur.s<-0.02?'仰视':'平视');
            stateEl.textContent=nm+' '+(cur.s>0?'+':'')+cur.s.toFixed(2)+' · 读数 '+apparent(cur.s).toFixed(1)+' mL';
          }
        }
        if(allBtn) allBtn.classList.toggle('active',cur.all);
        btns.forEach(function(b){
          var s0=parseFloat(b.getAttribute('data-cyl-eye'));
          b.classList.toggle('active',!cur.all && Math.abs(s0-cur.s)<0.001);
          b.setAttribute('aria-pressed',(!cur.all && Math.abs(s0-cur.s)<0.001)?'true':'false');
        });
        if(allBtn) allBtn.setAttribute('aria-pressed',cur.all?'true':'false');
        if(range) range.value=String(cur.all?0:cur.s);
      }
      if(range) range.addEventListener('input',function(){ cur.all=false; cur.s=parseFloat(this.value); render(); });
      btns.forEach(function(b){ b.addEventListener('click',function(){ cur.all=false; cur.s=parseFloat(b.getAttribute('data-cyl-eye')); render(); }); });
      if(allBtn) allBtn.addEventListener('click',function(){ cur.all=true; cur.s=0; render(); });
    }
    return {title:'量筒凹液面读数放大（平视/仰视/俯视）',html:buildSvg({all:true,s:0}).svg,caption:captionFor({all:true,s:0}),controls:controls,bind:bind};
  }
  function springLens(){
    var x=0, xm=tx('#sp-x').match(/-?\d+(\.\d+)?/); if(xm) x=parseFloat(xm[0]);
    var top=Math.max(0,Math.floor((x-1)*10)/10), span=5, bottom=top+span, yTop=58, yBot=306;
    function Y(val){ return yTop+(val-top)/(bottom-top)*(yBot-yTop); }
    var svg='<svg viewBox="0 0 640 360" class="ll-svg" role="img" aria-label="弹簧刻度尺读数放大">'+
      '<rect width="640" height="360" fill="#0d141d"/>'+
      '<text x="28" y="34" fill="#8b9bb0" font-size="13">弹簧刻度尺放大 · 1 cm 大格 / 1 mm 小格 · 估读到 0.01 cm</text>'+
      '<rect x="262" y="42" width="118" height="286" rx="8" fill="rgba(16,23,32,.95)" stroke="#9fd8ff" stroke-width="1.8"/>';
    for(var i=0;i<=Math.round(span*10);i++){
      var val=top+i/10; if(val<-0.01) continue;
      var y=Y(val), major=Math.abs(val-Math.round(val))<1e-6, half=Math.abs(val*2-Math.round(val*2))<1e-6;
      var len=major?36:(half?25:15);
      svg+='<line x1="262" y1="'+y.toFixed(1)+'" x2="'+(262+len)+'" y2="'+y.toFixed(1)+'" stroke="'+(major?'#d7efff':'#6da8c9')+'" stroke-width="'+(major?1.8:1)+'"/>';
      if(major) svg+='<text x="310" y="'+(y+5).toFixed(1)+'" fill="#c9d6e4" font-size="16" font-family="Consolas,monospace">'+Math.round(val)+' cm</text>';
    }
    var yp=Y(x);
    svg+='<line x1="150" y1="'+yp.toFixed(1)+'" x2="520" y2="'+yp.toFixed(1)+'" stroke="#e0a84f" stroke-width="1.6" stroke-dasharray="7 5"/>'+
      '<path d="M262 '+yp.toFixed(1)+' l-26 -6 l0 12 Z" fill="#e0a84f"/>'+
      '<rect x="404" y="'+(yp-32).toFixed(1)+'" width="188" height="54" rx="10" fill="rgba(224,168,79,.14)" stroke="#e0a84f"/>'+
      '<text x="418" y="'+(yp-8).toFixed(1)+'" fill="#ffcf7a" font-size="12">指针读数（伸长量）</text>'+
      '<text x="418" y="'+(yp+16).toFixed(1)+'" fill="#fff1d6" font-size="20" font-family="Consolas,monospace">x = '+x.toFixed(1)+' cm</text>'+
      '<text x="418" y="'+(yp+42).toFixed(1)+'" fill="#9fd8ff" font-size="13">F = '+(tx('#sp-f')||'0.00 N')+' · m = '+(tx('#sp-m')||'0 g')+'</text>'+
      '<text x="36" y="346" fill="#8b9bb0" font-size="12">轻碰弹簧止摆，待指针静止后再读数；视线与指针和刻度尺垂直。</text></svg>';
    return {title:'弹簧刻度尺与指针读数放大', html:svg, caption:'当前 x = '+x.toFixed(1)+' cm，F = '+(tx('#sp-f')||'0.00 N')+'。原长 l₀ 应在竖直自然下垂时测量；x = l − l₀，不要把弹簧总长 l 当成伸长量。'};
  }
  var LENS_DEF={
    'phy:incline':{t:'打点计时器纸带放大',sel:'#phyTape',cap:function(){return (tx('#phyTapeInfo')||'纸带')+' · 舍去开头密集点，每 5 个时间间隔取 1 个计数点（中间隔 4 个点，T=0.1 s）；毫米刻度尺一次读数再作差，cm 换成 m。';}},
    'phy:projectile':{t:'平抛轨迹与测量卷尺放大',sel:'#projCanvas',cap:function(){return 'v₀ '+(tx('#projV0'))+' · h '+(tx('#projH'))+' · t '+(tx('#projT'))+' · x '+(tx('#projX'))+'；频闪点间隔 0.1 s，可对照速度分解与上次轨迹虚线。';}},
    'phy:pendulum':{t:'单摆装置、米尺与秒表放大',sel:'#pendCanvas',cap:function(){return 'L '+(tx('#pendLVal'))+' · θ '+(tx('#pendAngleVal'))+' · T '+(tx('#pendT'))+' · g测 '+(tx('#pendGMeas'))+'；从最低点开始计时并测多次全振动，摆长从悬点量到球心。';}},
    'phy:equilibrium':{t:'共点力受力图、矢量图与曲线放大',sel:'#eqCanvas',cap:function(){return (tx('#eqPill')||'共点力平衡')+' · '+(tx('#eqK1'))+' '+(tx('#eqM1'))+' · '+(tx('#eqK2'))+' '+(tx('#eqM2'))+'；先确认受力图没有漏力、多力，再读曲线或矢量图的极值与趋势。';}},
    'phy:circuit':{t:'电路实验板细节放大',sel:'#circCanvas',cap:function(){return '干路电流 I = '+(tx('#circI'))+' · 电压表 U = '+(tx('#circV'))+' · 总电阻 '+(tx('#circR'))+' · '+(tx('#circModeMetric'))+'；读数前确认电路通路、量程与电压表测量对象。';}},
    'chem:bench':{t:'溶液混合演示烧杯与量筒细节放大',sel:'#benchArt',cap:function(){return '烧杯内液体 '+(tx('#benchVol'))+' · 量筒量取 '+(tx('#benchCylText'))+' · 温度 '+(tx('#benchTemp'))+' · '+(tx('#benchLook'))+'；量筒平视凹液面最低处，仰视读数偏小、俯视读数偏大；双击或按 Z 打开量筒读数放大示意。';}},
    'chem:co2':{t:'CO₂ 制取装置细节放大',sel:'#chemArt',cap:function(){return '状态：'+(tx('#chemState')||'未开始')+'。先检查气密性，再装药品；长颈漏斗下端必须液封，导管口刚过橡皮塞即可。';}},
    'chem:prep':{t:'容量瓶与定容细节放大',sel:'#prepArt',cap:function(){return (tx('#prepMsg')||'配制溶液')+' · 定容时视线与凹液面最低处相平；玻璃棒紧靠刻度线以下引流。';}},
    'chem:balance':{t:'配平天平细节放大',sel:'#balCanvas',cap:function(){return '左盘 '+(tx('#balMassL'))+' · 右盘 '+(tx('#balMassR'))+' · '+(tx('#balConserve'))+'；指针居中表示两边质量相等，先配平再改系数。';}},
    'chem:limit':{t:'限量反应粒子细节放大',sel:'#limitCanvas',cap:function(){return '限量反应物 '+(tx('#limitLim'))+' · '+(tx('#limitProdLabel')||'生成物')+' '+(tx('#limitProd'))+' · '+(tx('#limitMass'))+'；按 n/系数 最小者判断限量。';}},
    'bio:microscope':{t:'显微镜视野细节放大',sel:'#microCanvas',cap:function(){return '放大倍数 '+(tx('#microMag'))+' · 物镜 '+(tx('#microObj'))+' · '+(tx('#microField'))+' · '+(tx('#microState'))+'；物像偏哪，装片向哪移；换高倍后只用细准焦。';}},
    'bio:plasmolysis':{t:'质壁分离显微视野细节放大',sel:'#plasCanvas',cap:function(){return '状态：'+(tx('#plasStatus')||'初始状态')+' · 外界：'+(tx('#plasMedium'))+' · 液泡体积 '+(tx('#plasVacuole'))+' · '+(tx('#plasProto'))+'；观察原生质层与细胞壁的间隙及水分子流向。';}},
    'bio:transport':{t:'跨膜运输细胞膜与读数细节放大',sel:'#transCanvas',cap:function(){return (tx('#transMode')||'跨膜运输')+' · '+(tx('#transDir')||'—')+' · 速率 '+(tx('#transRate')||'—')+' · '+(tx('#transEnergy')||'—')+'；先看方向（顺/逆浓度梯度），再看是否需要转运蛋白，最后看是否消耗 ATP。';}},
    'bio:respiration':{t:'酵母菌细胞呼吸对照装置细节放大',sel:'#respCanvas',cap:function(){return '有氧组：CO₂ '+(tx('#respCO2A')||'未检测')+' / 酒精 '+(tx('#respAlcA')||'未检测')+'；无氧组：CO₂ '+(tx('#respCO2N')||'未检测')+' / 酒精 '+(tx('#respAlcN')||'未检测')+'。NaOH 吸收空气中 CO₂；石灰水浑浊程度反映 CO₂ 产量；酸性重铬酸钾橙色→灰绿色说明有酒精。';}},
    'bio:blood':{t:'血型配血室细节放大',sel:'#bloodCanvas',cap:function(){return '受血者 '+(tx('#bloodRecLabel')||'—')+' · 供者 '+(tx('#bloodDonLabel')||'—')+' · 主侧 '+(tx('#bloodMain')||'—')+' · 次侧 '+(tx('#bloodMinor')||'—')+' · '+(tx('#bloodVerdict')||'—')+'；先列供者红细胞抗原与受者血浆抗体，再看有无交集。';}},
    'bio:pigments':{t:'纸层析色素带细节放大',sel:'#pigCanvas',cap:function(){return '提取质量 '+(tx('#pigQuality')||'—')+' · 滤液 '+(tx('#pigLiquid')||'—')+' · 滤液细线 '+(tx('#pigSpots')||'0 / 3')+' · 层析进度 '+(tx('#pigProg')||'0%')+'；从上到下：胡萝卜素（橙黄，最快最窄）→ 叶黄素（黄）→ 叶绿素 a（蓝绿，最宽最多）→ 叶绿素 b（黄绿，最慢）。';}}
  };
  function cloneTarget(sel){
    var el=q(sel); if(!el) return null;
    if(el.tagName==='CANVAS'){
      var n=document.createElement('canvas'); n.width=el.width||800; n.height=el.height||420; n.className='ll-clone';
      try{ n.getContext('2d').drawImage(el,0,0); }catch(err){}
      return n;
    }
    var card=document.createElement('div'); card.className='ll-clonehtml';
    var c=el.cloneNode(true);
    c.querySelectorAll('.hot-layer,.pour-stream,.hot').forEach(function(x){ x.remove(); });
    if(c.style){ c.style.height='auto'; c.style.minHeight='0'; }
    card.appendChild(c); return card;
  }
  function openLens(){
    var key=activeKey(); if(!key) return;
    var res=null;
    if(key==='chem:titration') res=titrationLens();
    else if(key==='chem:bench') res=cylinderLens();
    else if(key==='phy:spring') res=springLens();
    else { var def=LENS_DEF[key]; if(def){ var node=cloneTarget(def.sel); if(node) res={title:def.t,node:node,caption:def.cap()}; } }
    if(!res) res={title:'细节放大',node:'<p class="ll-empty">当前实验暂无可放大的画面。</p>',caption:'先执行一步操作，再按 Z 或点“细节放大”。'};
    q('#llTitle').textContent=res.title;
    var pan=q('#llPan'); pan.innerHTML='';
    if(typeof res.html==='string') pan.innerHTML=res.html;
    else if(typeof res.node==='string') pan.innerHTML=res.node;
    else if(res.node) pan.appendChild(res.node);
    q('#llCaption').textContent=res.caption||'';
    var ctl=q('#llControls'); if(ctl){ ctl.innerHTML=res.controls||''; ctl.classList.toggle('show',!!res.controls); if(res.bind) res.bind(ctl); }
    var proc=PROCEDURES[key], noteEl=q('#llNote');
    if(proc&&proc.steps&&proc.steps.length){
      var ps=getProc(key), idx=Math.min(ps.cur,proc.steps.length-1), st=proc.steps[idx];
      noteEl.textContent='便签当前步骤（第 '+(idx+1)+' 步 · '+st.t+'）：'+st.trap; noteEl.style.display='';
    } else { noteEl.style.display='none'; }
    resetLens(); lens.classList.add('open');
  }
  q('#coachLens').addEventListener('click',function(){ if(lens.classList.contains('open')) closeLens(); else openLens(); });
  q('#llClose').addEventListener('click',closeLens);
  q('#llMinus').addEventListener('click',function(){ zoomLens(0.88); });
  q('#llPlus').addEventListener('click',function(){ zoomLens(1.14); });
  q('#llReset').addEventListener('click',resetLens);
  q('#llStage').addEventListener('wheel',function(e){
    if(!lens.classList.contains('open')) return;
    e.preventDefault(); zoomLens(e.deltaY<0?1.12:0.89,e.clientX,e.clientY);
  },{passive:false});
  q('#llStage').addEventListener('pointerdown',function(e){
    if(e.button!==undefined && e.button!==0) return;
    lensState.drag={sx:e.clientX,sy:e.clientY,ox:lensState.x,oy:lensState.y};
    q('#llStage').classList.add('dragging');
    try{ q('#llStage').setPointerCapture(e.pointerId); }catch(err){}
  });
  q('#llStage').addEventListener('pointermove',function(e){
    if(!lensState.drag) return;
    lensState.x=lensState.drag.ox+(e.clientX-lensState.drag.sx);
    lensState.y=lensState.drag.oy+(e.clientY-lensState.drag.sy);
    applyLens();
  });
  function lensDragEnd(){ lensState.drag=null; q('#llStage').classList.remove('dragging'); }
  q('#llStage').addEventListener('pointerup',lensDragEnd);
  q('#llStage').addEventListener('pointercancel',lensDragEnd);
  q('#llStage').addEventListener('dblclick',function(e){ if(e.target.closest('button')) return; resetLens(); });
  document.addEventListener('dblclick',function(e){
    if(e.target.closest('#labLens,#labSticky,#examDrawer,#coachDock,.coach-help')) return;
    if(!e.target.closest('.apparatus,.canvas-wrap,#phyTape')) return;
    if(!PROCEDURES[activeKey()]) return;
    e.preventDefault(); openLens();
  });

  
  document.addEventListener('keydown',function(e){
    if(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if(e.ctrlKey||e.metaKey||e.altKey) return;
    var k=e.key.toLowerCase();
    if(lens.classList.contains('open')){
      if(e.key==='Escape'){ closeLens(); return; }
      if(e.key==='+'||e.key==='='){ e.preventDefault(); zoomLens(1.14); return; }
      if(e.key==='-'||e.key==='_'){ e.preventDefault(); zoomLens(0.88); return; }
      if(e.key==='ArrowLeft'){ e.preventDefault(); panLens(-28,0); return; }
      if(e.key==='ArrowRight'){ e.preventDefault(); panLens(28,0); return; }
      if(e.key==='ArrowUp'){ e.preventDefault(); panLens(0,-28); return; }
      if(e.key==='ArrowDown'){ e.preventDefault(); panLens(0,28); return; }
      if(k==='z'){ closeLens(); return; }
      return;
    }
    if(focusOpen){
      if(e.key==='Escape'){ e.preventDefault(); if(modal.classList.contains('open')){ closeDeep(); return; } if(drawer.classList.contains('open')){ closeExam(); return; } if(focusCtrlOpen) toggleFocusCtrl(false); else closeFocus(); return; }
      if(k==='f'){ e.preventDefault(); closeFocus(); return; }
      if(k==='n'){ e.preventDefault(); toggleFocusNotes(); return; }
      if(k==='c'){ e.preventDefault(); toggleFocusCtrl(); return; }
    }
    if(e.key==='Escape'){ closeExam(); closeDeep(); hideAppHelp(); setDockOpen(false); help.classList.remove('open'); hideTermTip(); return; }
    if(k==='e'){ e.preventDefault(); if(drawer.classList.contains('open')){ if(examTab==='steps'){ examTab='points'; renderExam(); } else closeExam(); } else { examTab='points'; openExam(); } }
    else if(k==='s'){ e.preventDefault(); if(drawer.classList.contains('open') && examTab==='steps') closeExam(); else openExam('steps'); }
    else if(k==='p'){ e.preventDefault(); if(modal.classList.contains('open') && q('#cmKicker').textContent.indexOf('预测')>=0){ closeDeep(); } else { closeDeep(); openPredictionModal(); } }
    else if(k==='f'){ e.preventDefault(); openFocus(); }
    else if(k==='n'){ e.preventDefault(); stickySetOpen(!stickyOpen); }
    else if(k==='z'){ e.preventDefault(); openLens(); }
    else if(k==='d'){ e.preventDefault(); demoActive(); }
    else if(k==='r'){ e.preventDefault(); resetActive(); }
    else if(k==='?' || k==='h'){ e.preventDefault(); help.classList.toggle('open'); }
  });

  
  document.addEventListener('click',function(e){
    if(e.target.closest('.subtab')) setTimeout(refresh,30);
    if(e.target.closest('#benchAdd,#titDrop5,#titDrop1,#titDropHalf,#prepNext,#plasSucrose,#plasWater,#respA,#respN,#respBoth,#respTestN,#pigGrind,#pigFilter,#pigStart')) setTimeout(pulsePour,0);
  },true);
  function openInfoFromHash(){
    var h=location.hash||''; var m=/^#[a-z0-9]+@info-([a-z]+)$/.exec(h)||/^#info-([a-z]+)$/.exec(h);
    if(m && window.LabInfo && window.LabInfo.hasBlock(m[1])) openExam(m[1]);
  }
  window.addEventListener('hashchange',function(){setTimeout(function(){refresh();openInfoFromHash();},60)});

  window.LabCoach={openExam:openExam,closeExam:closeExam,examData:examData,render:renderExam,refresh:refresh,getActiveKey:function(){return activeKey()},getTab:function(){return examTab},openFocus:openFocus,closeFocus:closeFocus,isFocusOpen:function(){return focusOpen},getFocusNotes:function(){return focusNotes.slice()},toggleFocusNotes:toggleFocusNotes};
  document.addEventListener('lab-info-open',function(e){ if(e.detail&&e.detail.blockId) openExam(e.detail.blockId); });
  
  observeApparatus();
  decorateTerms();
  refresh();
  openInfoFromHash();
  setTimeout(refresh,120);
})();
