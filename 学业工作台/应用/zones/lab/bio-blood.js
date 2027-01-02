(function(){
  'use strict';
  var view=document.getElementById('bio-blood');
  var cv=document.getElementById('bloodCanvas');
  if(!view || !cv || !window.LabTools) return;
  var T=window.LabTools, $=T.$, ctx=cv.getContext('2d');
  var W=960, H=500;
  var DUR_MATCH=2.2, DUR_INFUSE=2.8;
  var AG_COLORS={A:'#ffd166',B:'#ff8a65',D:'#c4a6ff'};
  var AB_COLORS={'A':'#6fb7ff','B':'#4ecb8f','D':'#a78bfa'};
  var CASES=[
    {
      name:'病例 1 · 车祸外伤失血',
      desc:'男，32 岁。查血型 A 型 Rh 阳性，需紧急输红细胞悬液。血库现备三种血袋，请选出相容血袋。',
      rec:{type:'A',rh:'+',sens:'0'},
      stock:[{type:'B',rh:'+',product:'rbc'},{type:'A',rh:'+',product:'rbc'},{type:'O',rh:'-',product:'rbc'}],
      fix:{type:'A',rh:'+',product:'rbc'},
      fixText:'改选 A 型 Rh+ 红细胞悬液（同型输血）'
    },
    {
      name:'病例 2 · 产后出血备血',
      desc:'女，28 岁。查血型 O 型 Rh 阴性，既往无输血史、未致敏，需备红细胞悬液。血库现备 O 型 Rh 阳性与 O 型 Rh 阴性红细胞悬液，请选出相容血袋。',
      rec:{type:'O',rh:'-',sens:'0'},
      stock:[{type:'O',rh:'+',product:'rbc'},{type:'O',rh:'-',product:'rbc'}],
      fix:{type:'O',rh:'-',product:'rbc'},
      fixText:'改选 O 型 Rh- 红细胞悬液；若紧急无 Rh- 血，须评估致敏风险并做好抗D预防'
    },
    {
      name:'病例 3 · 再出血需二次输血',
      desc:'男，54 岁。查血型 B 型 Rh 阴性，既往输过 Rh 阳性血，已致敏（血浆含抗D），现需输血。',
      rec:{type:'B',rh:'-',sens:'1'},
      stock:[{type:'B',rh:'+',product:'rbc'},{type:'B',rh:'-',product:'rbc'},{type:'O',rh:'-',product:'rbc'}],
      fix:{type:'B',rh:'-',product:'rbc'},
      fixText:'改选 B 型 Rh- 红细胞悬液（已致敏者必须避开 D 抗原）'
    },
    {
      name:'病例 4 · 大失血需输全血',
      desc:'男，45 岁。查血型 AB 型 Rh 阳性，大失血需输全血。血库现备 O 型 Rh- 全血与 AB 型 Rh+ 全血。',
      rec:{type:'AB',rh:'+',sens:'0'},
      stock:[{type:'O',rh:'-',product:'whole'},{type:'AB',rh:'+',product:'whole'}],
      fix:{type:'AB',rh:'+',product:'whole'},
      fixText:'改选 AB 型 Rh+ 全血；O 型全血含抗A、抗B，会凝集 AB 型受者红细胞'
    }
  ];
  var st={
    caseIdx:0, modified:false, recType:'A', recRh:'+', sens:'0',
    donType:'B', donRh:'+', product:'rbc',
    phase:'idle', p:0, matched:false, result:null,
    solved:[false,false,false,false], fails:0,
    t:0, log:[], raf:0, lastTs:0, lastSync:0
  };
  var demoTimers=[];

  function clamp(v,a,b){ return v<a?a:v>b?b:v; }
  function smooth(t){ t=clamp(t,0,1); return t*t*(3-2*t); }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function clearDemo(){ demoTimers.forEach(function(id){ clearTimeout(id); }); demoTimers=[]; }
  function setText(id,v){ var el=$(id); if(el && el.textContent!==v) el.textContent=v; }
  function setDisabled(id,v){ var el=$(id); if(el) el.disabled=!!v; }
  function setPressed(id,v){ var el=$(id); if(el) el.setAttribute('aria-pressed',v?'true':'false'); }
  function pill(id,text,tone){
    var el=$(id); if(!el) return; if(el.textContent!==text) el.textContent=text;
    el.classList.toggle('ok',tone==='ok'); el.classList.toggle('bad',tone==='bad'); el.classList.toggle('warn',tone==='warn');
  }
  function productLabel(p){ return p==='whole'?'全血':'红细胞悬液'; }
  function bloodLabel(t,rh){ return t+' 型 Rh'+(rh==='+'?'阳性(+)':'阴性(-)'); }
  function antigens(type){ return type==='AB'?['A','B']:(type==='O'?[]:[type]); }
  function antibodies(type){ return type==='AB'?[]:(type==='A'?['B']:(type==='B'?['A']:['A','B'])); }
  function recAntibodies(){
    var ab=antibodies(st.recType);
    if(st.recRh==='-' && st.sens==='1') ab=ab.concat(['D']);
    return ab;
  }
  function rbcAntigens(type,rh){
    var ag=antigens(type);
    if(rh==='+') ag=ag.concat(['D']);
    return ag;
  }
  function intersect(a,b){ return a.filter(function(x){ return b.indexOf(x)>=0; }); }
  function abText(list){ return list.length?('抗'+list.join('、抗')):'无抗A、抗B'; }
  function solvedCount(){ return st.solved.filter(function(x){ return !!x; }).length; }

  function evaluate(){
    var recAb=recAntibodies();
    var recAg=antigens(st.recType);
    var donAg=rbcAntigens(st.donType,st.donRh);
    var donAb=antibodies(st.donType);
    var mainList=intersect(donAg,recAb);
    var minorList=st.product==='whole'?intersect(recAg,donAb):[];
    var mainAgg=mainList.length>0;
    var minorAgg=minorList.length>0;
    var rhRisk=st.recRh==='-' && st.sens==='0' && st.donRh==='+';
    var verdict=(mainAgg||minorAgg)?'failed':(rhRisk?'rh-risk':'compatible');
    var mainText=mainAgg?('凝集（'+abText(mainList)+'攻击供者红细胞）'):'不凝集';
    var minorText=st.product!=='whole'?'不适用（无血浆）':(minorAgg?('凝集（供者'+abText(minorList)+'攻击受者红细胞）'):'不凝集');
    return {
      recType:st.recType,recRh:st.recRh,sens:st.sens,
      donType:st.donType,donRh:st.donRh,product:st.product,
      recLabel:bloodLabel(st.recType,st.recRh),
      donLabel:bloodLabel(st.donType,st.donRh),
      productLabel:productLabel(st.product),
      recAb:recAb,donAg:donAg,
      mainList:mainList,minorList:minorList,
      mainAgg:mainAgg,minorAgg:minorAgg,
      mainText:mainText,minorText:minorText,
      rhRisk:rhRisk,verdict:verdict
    };
  }

  function fixFor(r){
    var c=st.caseIdx>=0?CASES[st.caseIdx]:null;
    if(c && c.fix && !st.modified){
      return {type:c.fix.type,rh:c.fix.rh,product:c.fix.product,text:c.fixText};
    }
    var rh=st.recRh==='-'?'-':st.donRh;
    var text='改选 '+bloodLabel(st.recType,rh)+' 红细胞悬液';
    if(r && r.minorAgg && !r.mainAgg) text='改用 '+bloodLabel(st.recType,st.recRh)+' 红细胞悬液（去除供者血浆，避免次侧凝集）';
    else if(r && r.mainAgg) text='按受者血型改选 '+bloodLabel(st.recType,rh)+' 红细胞悬液';
    else if(r && r.rhRisk) text='改选 Rh 阴性红细胞悬液，避免致敏';
    return {type:st.recType,rh:rh,product:'rbc',text:text};
  }

  function consequenceFor(r,phase){
    if(!r) return '尚无操作：先核对受者血型与 Rh 状态，再选血袋并交叉配血。错误操作在输血后会给出过程性后果与纠正方案。';
    var fix=fixFor(r);
    if(phase==='failed'){
      var parts=[];
      if(r.mainAgg) parts.push('主侧凝集（'+abText(r.mainList)+'与供者红细胞结合），红细胞成团堵塞毛细血管，可致溶血、休克甚至死亡');
      if(r.minorAgg) parts.push('次侧凝集（供者血浆'+abText(r.minorList)+'攻击受者红细胞），可致受者红细胞破坏');
      return '错误操作：将 '+r.donLabel+' '+r.productLabel+' 输给 '+r.recLabel+'。过程性后果：'+parts.join('；')+'。纠正：'+fix.text+'。';
    }
    if(phase==='rh-risk'){
      return '风险操作：将 Rh 阳性血输给未致敏的 Rh 阴性受者。过程性后果：本次主侧不凝集，但供者红细胞 D 抗原会刺激受者产生抗D（致敏）；以后再输 Rh 阳性血或妊娠时可发生凝集，导致溶血或新生儿溶血。纠正：'+fix.text+'。';
    }
    if(phase==='success'){
      return '配血相合：主侧不凝集，次侧'+(r.product==='whole'?'不凝集':'不适用')+'，输血顺利，未发生凝集反应。'+(st.caseIdx>=0 && !st.modified?'病例通过 ✓':'');
    }
    if(phase==='infusing') return '输血中：观察供者红细胞经过配血窗时是否与受者血浆抗体结合成团；同时留意全血次侧是否凝集。';
    if(phase==='matched'){
      if(r.verdict==='failed') return '交叉配血不合：'+r.mainText+(r.product==='whole'?'；次侧'+r.minorText:'')+'。可点击“执行输血”观察输错后果（教学模拟），或直接按纠正方案改选。';
      if(r.verdict==='rh-risk') return '主侧不凝集，但供者为 Rh 阳性、受者为未致敏 Rh 阴性：本次可能不凝集，却会使受者致敏。可执行观察，或优先改选 Rh 阴性血。';
      return '交叉配血相合：主侧不凝集，次侧'+(r.product==='whole'?'不凝集':'不适用')+'。点击“执行输血”完成模拟输注。';
    }
    return '尚无操作：先核对受者血型与 Rh 状态，再选血袋并交叉配血。错误操作在输血后会给出过程性后果与纠正方案。';
  }

  function statusInfo(){
    if(st.phase==='matching') return {pill:'交叉配血中…',hint:'观察主侧（供者红细胞 vs 受者血浆）与次侧（受者红细胞 vs 供者血浆，仅全血）：有对应抗原—抗体结合就会凝集。',tone:'warn'};
    if(st.phase==='infusing') return {pill:'输血中…',hint:'供者红细胞从血袋进入配血窗；若抗原与受者血浆抗体匹配，细胞会成团、血流被阻断。',tone:'warn'};
    if(st.phase==='success') return {pill:'输血成功',hint:'主侧、次侧均未凝集；同型输血是基本原则，Rh 阴性受者优先 Rh 阴性血。',tone:'ok'};
    if(st.phase==='rh-risk') return {pill:'已输注 · 受者被致敏',hint:'本次未凝集，但受者已产生抗D；再次输入 Rh 阳性血可发生凝集，Rh 阴性育龄女性尤其要避免。',tone:'warn'};
    if(st.phase==='failed') return {pill:'发生凝集 · 输血失败',hint:'根据凝集部位判断主侧还是次侧不合；按下方纠正方案改选血袋后重新配血。',tone:'bad'};
    if(st.phase==='matched'){
      var r=st.result;
      if(r && r.verdict==='compatible') return {pill:'配血相合 · 可输注',hint:'主侧与次侧均不凝集；点击“执行输血”观察血液流动。',tone:'ok'};
      if(r && r.verdict==='rh-risk') return {pill:'主侧不凝但 Rh 致敏风险',hint:'本次可能不立即凝集，但 D 抗原会致敏受者；有 Rh 阴性血时应优先改选。',tone:'warn'};
      return {pill:'配血不合 · 禁输',hint:'先看是主侧还是次侧凝集，再查看“错误后果与纠正”；可改选血袋重新配血。',tone:'bad'};
    }
    return {pill:'待配血',hint:'先核对受者血型、Rh 状态与血浆抗体，再从血库选择血袋并点击“交叉配血”。',tone:''};
  }

  function setSelectValues(rec,don,prod){
    var rt=$('#bloodRecType'), rr=$('#bloodRecRh'), se=$('#bloodSens');
    var dt=$('#bloodDonType'), dr=$('#bloodDonRh'), pr=$('#bloodProduct');
    if(rt) rt.value=rec.type; if(rr) rr.value=rec.rh; if(se) se.value=rec.sens;
    if(dt) dt.value=don.type; if(dr) dr.value=don.rh; if(pr) pr.value=prod;
  }
  function renderCase(){
    var box=$('#bloodCaseCard'); if(!box) return;
    if(st.caseIdx<0 || !CASES[st.caseIdx]){
      box.innerHTML='<div class="blood-case-title">自由探究模式</div><p class="note" style="margin:4px 0 0">可任意设置受者血型、Rh 状态、致敏状态与供者血袋，观察主侧、次侧和 Rh 致敏结果。</p>';
      return;
    }
    var c=CASES[st.caseIdx];
    box.innerHTML='<div class="blood-case-title">'+esc(c.name)+(st.modified?' · 已手动改参数（自由探究）':'')+'</div><p class="note" style="margin:4px 0 6px">'+esc(c.desc)+'</p><div class="blood-stock"><span>血库现备</span>'+c.stock.map(function(b){
      return '<span class="blood-stock-chip">'+esc(bloodLabel(b.type,b.rh))+' · '+esc(productLabel(b.product))+'</span>';
    }).join('')+'</div>';
  }
  function syncCaseButtons(){
    Array.prototype.forEach.call(document.querySelectorAll('#bloodCaseBtns [data-case]'),function(btn){
      var on=st.caseIdx===Number(btn.getAttribute('data-case')) && !st.modified;
      btn.classList.toggle('on',on);
      btn.setAttribute('aria-pressed',on?'true':'false');
    });
  }
  function applyCase(idx){
    var c=CASES[idx]; if(!c) return;
    st.caseIdx=idx; st.modified=false;
    st.recType=c.rec.type; st.recRh=c.rec.rh; st.sens=c.rec.sens;
    var d=c.stock[0];
    st.donType=d.type; st.donRh=d.rh; st.product=d.product;
    st.phase='idle'; st.p=0; st.matched=false; st.result=null;
    setSelectValues({type:st.recType,rh:st.recRh,sens:st.sens},{type:st.donType,rh:st.donRh},{product:st.product});
    renderCase(); syncCaseButtons(); sync(); draw(); ensureLoop();
  }
  function paramChanged(){
    clearDemo();
    st.phase='idle'; st.p=0; st.matched=false; st.result=null; st.modified=true;
    renderCase(); syncCaseButtons(); sync(); draw();
  }
  function readControls(){
    var rt=$('#bloodRecType'), rr=$('#bloodRecRh'), se=$('#bloodSens');
    var dt=$('#bloodDonType'), dr=$('#bloodDonRh'), pr=$('#bloodProduct');
    if(rt) st.recType=rt.value;
    if(rr) st.recRh=rr.value;
    if(se) st.sens=se.value;
    if(dt) st.donType=dt.value;
    if(dr) st.donRh=dr.value;
    if(pr) st.product=pr.value;
    if(st.recRh!=='-') st.sens='0';
  }
  function startMatch(){
    if(st.phase==='matching' || st.phase==='infusing') return;
    st.result=evaluate();
    st.matched=false; st.phase='matching'; st.p=0;
    sync(); ensureLoop();
  }
  function startGive(){
    if(st.phase!=='matched') return;
    st.phase='infusing'; st.p=0;
    sync(); ensureLoop();
  }
  function pushLog(r,verdict){
    var fix=fixFor(r);
    var main=r.mainText, minor=r.minorText;
    var outcome='', reason='';
    if(verdict==='failed'){
      if(r.mainAgg) outcome='主侧不合 · 输错';
      else outcome='次侧不合 · 输错';
      reason='过程性后果：'+(r.mainAgg?('受者血浆'+abText(r.mainList)+'攻击供者红细胞，成团堵塞微血管，可致溶血、休克'):'')+(r.mainAgg&&r.minorAgg?'；':'')+(r.minorAgg?('供者血浆'+abText(r.minorList)+'攻击受者红细胞'):'')+'。纠正：'+fix.text+'。';
      st.fails++;
    }else if(verdict==='rh-risk'){
      outcome='已输注 · 受者致敏';
      reason='过程性后果：本次不凝集，但 D 抗原使受者产生抗D；再次输入 Rh 阳性血或妊娠时可发生凝集。纠正：'+fix.text+'。';
    }else{
      outcome='相合 · 输血成功';
      reason='主侧不凝集，'+(r.product==='whole'?'次侧不凝集':'次侧不适用（红细胞悬液已去除血浆）')+'。';
      if(st.caseIdx>=0 && !st.modified) st.solved[st.caseIdx]=true;
    }
    st.log.push({n:st.log.length+1,donor:r.donLabel+' · '+r.productLabel,recipient:r.recLabel,main:main,minor:minor,outcome:outcome,reason:reason});
    renderLog();
  }
  function finishInfusion(){
    var r=st.result; if(!r) return;
    var verdict=r.verdict;
    st.matched=true;
    st.phase=verdict==='failed'?'failed':(verdict==='rh-risk'?'rh-risk':'success');
    st.p=1;
    pushLog(r,verdict);
    sync(); draw();
  }
  function applyFix(){
    if(st.phase!=='matched' && st.phase!=='failed' && st.phase!=='rh-risk') return;
    var r=st.result;
    var fix=r?fixFor(r):fixFor(null);
    st.donType=fix.type; st.donRh=fix.rh; st.product=fix.product;
    setSelectValues({type:st.recType,rh:st.recRh,sens:st.sens},{type:st.donType,rh:st.donRh},{product:st.product});
    st.phase='idle'; st.p=0; st.matched=false; st.result=null;
    syncCaseButtons();
    startMatch();
  }
  function renderLog(){
    var tb=$('#bloodRows'); if(!tb) return;
    if(!st.log.length){
      tb.innerHTML='<tr><td colspan="5" class="note">还没有配血记录：完成一次交叉配血并执行输血后会自动记入。</td></tr>';
    }else{
      tb.innerHTML=st.log.map(function(r){
        return '<tr><td>'+r.n+'</td><td>'+esc(r.donor)+' → '+esc(r.recipient)+'</td><td>'+esc(r.main)+'</td><td>'+esc(r.minor)+'</td><td>'+esc(r.outcome)+'：'+esc(r.reason)+'</td></tr>';
      }).join('');
    }
    setText('#bloodCount',st.log.length+' 条');
    setDisabled('#bloodSave',!st.log.length);
    setDisabled('#bloodCsv',!st.log.length);
  }
  function exportCsv(){
    if(!st.log.length) return;
    var lines=['序号,供者,受者,主侧,次侧,结局,过程性后果与纠正'];
    st.log.forEach(function(r){
      lines.push([r.n,r.donor,r.recipient,r.main,r.minor,r.outcome,r.reason].map(function(v){ return '"'+String(v).replace(/"/g,'""')+'"'; }).join(','));
    });
    T.downloadCsv('ABO_Rh_血型与输血相容性_配血记录.csv',lines);
  }
  function save(){
    if(!st.log.length) return;
    var ok=0,warn=0,bad=0;
    st.log.forEach(function(r){ if(r.outcome.indexOf('成功')>=0) ok++; else if(r.outcome.indexOf('致敏')>=0) warn++; else bad++; });
    var summary='已配血 '+st.log.length+' 次：成功 '+ok+' / 致敏 '+warn+' / 输错 '+bad+'；已通过病例 '+solvedCount()+'/'+CASES.length;
    if(window.LabNotebook) window.LabNotebook.add({lab:'生物',experiment:'ABO 与 Rh 血型及输血相容性（模拟配血）',summary:summary});
    var btn=$('#bloodSave');
    if(btn){ btn.textContent='已保存 ✓'; setTimeout(function(){ btn.textContent='保存到记录本'; },1600); }
  }

  function sync(){
    var r=st.result;
    var recAb=recAntibodies();
    var recLabel=bloodLabel(st.recType,st.recRh);
    setText('#bloodRecLabel',recLabel+' · 血浆'+abText(recAb)+(st.recRh==='-'?(st.sens==='1'?' · 含抗D':' · 无抗D（未致敏）'):''));
    setText('#bloodDonLabel',bloodLabel(st.donType,st.donRh)+' · '+productLabel(st.product));
    var reveal=st.phase==='matched' || st.phase==='infusing' || st.phase==='success' || st.phase==='failed' || st.phase==='rh-risk';
    if(!r || st.phase==='idle'){
      setText('#bloodMain','待配血');
      setText('#bloodMinor',st.product==='whole'?'待配血':'不适用（无血浆）');
      setText('#bloodVerdict','未配血');
    }else if(st.phase==='matching' && !reveal){
      setText('#bloodMain','配血中…');
      setText('#bloodMinor',st.product==='whole'?'配血中…':'不适用（无血浆）');
      setText('#bloodVerdict','配血中…');
    }else{
      setText('#bloodMain',r.mainText);
      setText('#bloodMinor',r.minorText);
      if(st.phase==='matching'){ setText('#bloodMain','配血中…'); setText('#bloodMinor',st.product==='whole'?'配血中…':'不适用（无血浆）'); setText('#bloodVerdict','配血中…'); }
      else if(st.phase==='matched') setText('#bloodVerdict',r.verdict==='compatible'?'相容 · 可输注':(r.verdict==='rh-risk'?'主侧不凝 · Rh致敏风险':'不合 · '+(r.mainAgg?'主侧凝集':'')+(r.mainAgg&&r.minorAgg?'+':'')+(r.minorAgg?'次侧凝集':'')));
      else if(st.phase==='infusing') setText('#bloodVerdict','输血中…');
      else if(st.phase==='success') setText('#bloodVerdict','输血成功 ✓');
      else if(st.phase==='failed') setText('#bloodVerdict','输错 · 发生凝集');
      else if(st.phase==='rh-risk') setText('#bloodVerdict','已输注 · 受者致敏');
    }
    var rhTxt;
    if(st.recRh==='+') rhTxt='受者 Rh+，无抗D';
    else if(st.sens==='1') rhTxt=st.donRh==='+'?'已致敏 + 供者 Rh+ → 抗D凝集':'已致敏 + 供者 Rh- → 无抗D';
    else rhTxt=st.donRh==='+'?'未致敏 + 供者 Rh+ → 致敏风险':'未致敏 + 供者 Rh- → 安全';
    setText('#bloodRh',rhTxt);
    var info=statusInfo();
    pill('#bloodStatus',info.pill,info.tone);
    setText('#bloodHint',info.hint);
    setText('#bloodConsequence',consequenceFor(r,st.phase));
    setText('#bloodCasePill',(st.caseIdx>=0 && !st.modified?('病例 '+(st.caseIdx+1)+' / '+CASES.length):'自由探究')+' · 已通过 '+solvedCount()+' / '+CASES.length);
    var busy=st.phase==='matching' || st.phase==='infusing';
    ['bloodRecType','bloodRecRh','bloodSens','bloodDonType','bloodDonRh','bloodProduct'].forEach(function(id){ setDisabled('#'+id,busy); });
    var seWrap=$('#bloodSensWrap');
    if(seWrap) seWrap.classList.toggle('off',st.recRh!=='+');
    var se=$('#bloodSens'); if(se) se.disabled=busy || st.recRh!=='+';
    setDisabled('#bloodMatch',busy);
    setDisabled('#bloodGive',st.phase!=='matched');
    setDisabled('#bloodFix',!(st.phase==='matched' && r && r.verdict!=='compatible') && st.phase!=='failed' && st.phase!=='rh-risk');
    setDisabled('#bloodSave',!st.log.length);
    setDisabled('#bloodCsv',!st.log.length);
    var flow=1;
    if(st.phase==='matching') flow=4;
    else if(st.phase==='matched') flow=4;
    else if(st.phase==='infusing' || st.phase==='success' || st.phase==='rh-risk' || st.phase==='failed') flow=5;
    if(T.setFlow) T.setFlow('bloodFlow',flow-1,flow-1);
    syncCaseButtons();
  }

  function roundRect(c,x,y,w,h,r){
    r=Math.max(0,Math.min(r,w/2,h/2));
    c.beginPath();
    c.moveTo(x+r,y);
    c.arcTo(x+w,y,x+w,y+h,r);
    c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r);
    c.arcTo(x,y,x+w,y,r);
    c.closePath();
  }
  function labelPill(c,x,y,text,bg,fg,align,size){
    c.save();
    c.font='600 '+(size||12)+'px "Segoe UI","Microsoft YaHei",sans-serif';
    var tw=c.measureText(text).width, padX=9, h=(size||12)+12, w=tw+padX*2;
    var lx=x; if(align==='right') lx=x-w; else if(align==='center') lx=x-w/2;
    c.fillStyle=bg; roundRect(c,lx,y,w,h,h/2); c.fill();
    c.fillStyle=fg; c.textBaseline='middle'; c.textAlign='left';
    c.fillText(text,lx+padX,y+h/2+0.5);
    c.restore();
    return w;
  }
  function drawY(c,x,y,ang,color,s){
    c.save(); c.translate(x,y); c.rotate(ang||0); c.scale(s||1,s||1);
    c.strokeStyle=color; c.lineWidth=2.3; c.lineCap='round';
    c.beginPath(); c.moveTo(0,7); c.lineTo(0,0); c.moveTo(0,0); c.lineTo(-6,-6); c.moveTo(0,0); c.lineTo(6,-6); c.stroke();
    c.restore();
  }
  function drawTag(c,x,y,text,color,r){
    c.save();
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r||6.5,0,Math.PI*2); c.fill();
    c.fillStyle='#0b1017'; c.font='800 '+(r?Math.round(r*1.05):8)+'px "Segoe UI","Microsoft YaHei",sans-serif';
    c.textAlign='center'; c.textBaseline='middle'; c.fillText(text,x,y+0.5);
    c.restore();
  }
  function drawRedCell(c,x,y,tags,r,alpha){
    c.save(); c.globalAlpha=alpha==null?1:alpha;
    var g=c.createRadialGradient(x-r*0.32,y-r*0.32,r*0.15,x,y,r);
    g.addColorStop(0,'#ef6d72'); g.addColorStop(1,'#98232d');
    c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
    c.strokeStyle='rgba(255,196,196,0.32)'; c.lineWidth=1; c.stroke();
    c.fillStyle='rgba(70,8,14,0.42)'; c.beginPath(); c.arc(x,y,r*0.52,0,Math.PI*2); c.fill();
    c.restore();
    if(tags && tags.length){
      tags.forEach(function(t,i){
        var a=(i/tags.length)*Math.PI*2-Math.PI/2;
        drawTag(c,x+Math.cos(a)*(r+4),y+Math.sin(a)*(r+4),t,AG_COLORS[t]||'#ffd166',6.4);
      });
    }
  }
  function drawBag(c,bx,by){
    var donAg=rbcAntigens(st.donType,st.donRh);
    c.save();
    c.strokeStyle='#9fb7cf'; c.lineWidth=3; c.lineCap='round';
    c.beginPath(); c.moveTo(bx,by-38); c.lineTo(bx,by-14); c.stroke();
    c.beginPath(); c.arc(bx,by-40,6,Math.PI*0.15,Math.PI*0.85); c.stroke();
    var g=c.createLinearGradient(bx-58,by,bx+58,by+142);
    g.addColorStop(0,'rgba(104,24,32,0.82)'); g.addColorStop(1,'rgba(58,12,18,0.92)');
    c.fillStyle=g; roundRect(c,bx-58,by-12,116,152,18); c.fill();
    c.strokeStyle='rgba(210,120,128,0.42)'; c.lineWidth=1.5; c.stroke();
    c.fillStyle='rgba(12,17,25,0.76)'; roundRect(c,bx-47,by-2,94,46,10); c.fill();
    c.textAlign='center'; c.textBaseline='middle';
    c.font='800 20px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#f1f6fb';
    c.fillText(st.donType+' 型',bx,by+15);
    c.font='700 13px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle=st.donRh==='+'?'#ffb3b3':'#a9d8ff';
    c.fillText('Rh'+(st.donRh==='+'?'阳性(+)':'阴性(-)'),bx,by+35);
    c.font='600 13px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#dbe9fb';
    c.fillText(productLabel(st.product),bx,by+64);
    var tags=donAg;
    var tw=tags.length*24+(tags.length?8:0);
    tags.forEach(function(t,i){ drawTag(c,bx-tw/2+14+i*24,by+86,t,AG_COLORS[t]||'#ffd166',9); });
    c.font='500 11px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#c9d8e8';
    c.fillText(st.product==='whole'?'含血浆抗体：'+abText(antibodies(st.donType)):'已去除血浆',bx,by+112);
    c.fillStyle='rgba(90,20,26,0.9)'; roundRect(c,bx-14,by+138,28,16,6); c.fill();
    c.strokeStyle='rgba(210,120,128,0.55)'; c.stroke();
    c.restore();
  }
  function drawPatient(c,recAb,tone){
    var px=22, py=48, pw=282, ph=420;
    c.save();
    c.fillStyle='rgba(15,23,34,0.74)'; roundRect(c,px,py,pw,ph,16); c.fill();
    c.strokeStyle=tone==='bad'?'rgba(239,107,107,0.6)':(tone==='ok'?'rgba(78,203,143,0.55)':(tone==='warn'?'rgba(224,168,79,0.55)':'rgba(140,180,220,0.22)'));
    c.lineWidth=1.4; c.stroke();
    c.textAlign='left'; c.textBaseline='middle'; c.font='700 14px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#9ad6ff';
    c.fillText('受血者',px+16,py+20);
    labelPill(c,px+pw-14,py+8,st.recType+' 型 Rh'+(st.recRh==='+'?'+':'-'),'rgba(16,26,40,0.85)',tone==='bad'?'#ffb3b3':(tone==='ok'?'#9be7c4':(tone==='warn'?'#ffe1a6':'#dbe9fb')),'right',12);
    c.fillStyle='rgba(36,58,82,0.9)';
    roundRect(c,54,py+312,228,26,13); c.fill();
    c.fillStyle='rgba(30,46,68,0.95)';
    c.beginPath(); c.ellipse(120,py+196,58,62,0,0,Math.PI*2); c.fill();
    c.beginPath(); c.arc(120,py+102,31,0,Math.PI*2); c.fill();
    c.strokeStyle='#c9a38b'; c.lineWidth=24; c.lineCap='round';
    c.beginPath(); c.moveTo(172,py+232); c.lineTo(296,py+262); c.stroke();
    c.fillStyle='#c9a38b'; c.beginPath(); c.arc(296,py+262,14,0,Math.PI*2); c.fill();
    c.fillStyle='#c9a38b'; c.beginPath(); c.arc(120,py+102,26,0,Math.PI*2); c.fill();
    c.fillStyle='#26384c'; c.beginPath(); c.arc(120,py+93,26,Math.PI,Math.PI*2); c.fill();
    c.fillStyle='rgba(11,17,25,0.72)'; roundRect(c,66,py+184,110,64,12); c.fill();
    c.textAlign='center'; c.font='800 30px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#f1f6fb';
    c.fillText(st.recType,121,py+208);
    c.font='700 14px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle=st.recRh==='+'?'#ffb3b3':'#a9d8ff';
    c.fillText('Rh'+(st.recRh==='+'?'+':'-'),121,py+233);
    c.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#c9d8e8'; c.textAlign='left';
    c.fillText('血浆抗体',px+16,py+358);
    c.fillText('抗D',px+170,py+358);
    c.font='700 12px "Segoe UI","Microsoft YaHei",sans-serif';
    var abTxt=abText(recAb.filter(function(x){ return x!=='D'; }));
    c.fillStyle=recAb.length?'#dbe9fb':'#9fb7cf'; c.fillText(abTxt,px+16,py+378);
    c.fillStyle=st.recRh==='-'?(st.sens==='1'?'#c4a6ff':'#ffe1a6'):'#8fa6c0';
    c.fillText(st.recRh==='-'?(st.sens==='1'?'有（已致敏）':'无（未致敏）'):'无（Rh+）',px+170,py+378);
    var yPos=[[66,py+330],[92,py+334],[118,py+330]];
    recAb.forEach(function(ab,i){ var p=yPos[i%yPos.length]; drawY(c,p[0],p[1],(i-1)*0.28,AB_COLORS[ab]||'#6fb7ff',1.05); });
    c.restore();
  }
  function drawChamber(c,r){
    c.save();
    c.fillStyle='rgba(10,16,24,0.42)'; roundRect(c,430,286,224,48,14); c.fill();
    c.strokeStyle='rgba(140,180,220,0.28)'; c.lineWidth=1.2; c.stroke();
    c.textAlign='center'; c.textBaseline='middle'; c.font='600 11px "Segoe UI","Microsoft YaHei",sans-serif'; c.fillStyle='#8fa6c0';
    c.fillText('交叉配血窗 · 主侧（供者红细胞 vs 受者血浆）',542,276);
    c.restore();
  }

  function draw(){
    var size=T.fitCanvas(cv), w=size.w, h=size.h;
    if(!w || !h) return;
    ctx.clearRect(0,0,w,h);
    var bg=ctx.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,'#0c1119'); bg.addColorStop(0.55,'#0b121c'); bg.addColorStop(1,'#0a0f17');
    ctx.fillStyle=bg; ctx.fillRect(0,0,w,h);
    var s=Math.min(w/W,h/H), ox=(w-W*s)/2, oy=(h-H*s)/2;
    ctx.save(); ctx.translate(ox,oy); ctx.scale(s,s);
    ctx.beginPath(); ctx.rect(0,0,W,H); ctx.clip();
    ctx.fillStyle='rgba(120,170,220,0.03)';
    for(var gx=20;gx<W;gx+=40) ctx.fillRect(gx,0,1,H);
    for(var gy=20;gy<H;gy+=40) ctx.fillRect(0,gy,W,1);

    var phase=st.phase, r=st.result, recAb=recAntibodies();
    var tone=phase==='success'?'ok':(phase==='failed'?'bad':(phase==='rh-risk'?'warn':((phase==='matching'||phase==='infusing')?'warn':'')));
    var flowP=phase==='matching'?st.p:(phase==='matched'?0.58:(phase==='infusing'?st.p:((phase==='success'||phase==='failed'||phase==='rh-risk')?1.2:0)));
    var mainAgg=!!(r && r.mainAgg), minorAgg=!!(r && r.minorAgg), rhRisk=!!(r && r.rhRisk);
    var reveal=phase==='matched'||phase==='infusing'||phase==='success'||phase==='failed'||phase==='rh-risk';

    drawPatient(ctx,recAb,tone);
    drawBag(ctx,820,78);

    ctx.save();
    ctx.fillStyle='rgba(52,16,22,0.55)'; roundRect(ctx,812,226,16,86,8); ctx.fill();
    ctx.strokeStyle='rgba(190,100,110,0.34)'; ctx.lineWidth=1.2; ctx.stroke();
    ctx.fillStyle='rgba(52,16,22,0.55)'; roundRect(ctx,302,298,520,24,12); ctx.fill();
    ctx.strokeStyle='rgba(190,100,110,0.34)'; ctx.lineWidth=1.2; ctx.stroke();
    var pulse=0.5+0.5*Math.sin(st.t*2.2);
    if(phase!=='idle'){
      ctx.fillStyle='rgba(190,60,72,'+(0.14+0.08*pulse)+')'; roundRect(ctx,304,300,516,20,10); ctx.fill();
    }
    ctx.restore();

    for(var ci=0;ci<5;ci++){
      var ax=704+ci*22, aA=phase==='idle'?0.16:(0.34+0.12*Math.sin(st.t*3+ci));
      ctx.save(); ctx.globalAlpha=aA; ctx.strokeStyle='#ffb3b3'; ctx.lineWidth=2; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(ax,310); ctx.lineTo(ax-8,305); ctx.moveTo(ax,310); ctx.lineTo(ax-8,315); ctx.stroke(); ctx.restore();
    }

    var chClump=clamp((flowP-0.45)/0.3,0,1);
    var clampBase=mainAgg?466:(minorAgg?360:0);
    if(phase!=='idle' && flowP>0){
      for(var i=0;i<12;i++){
        var start=810-((i*53)%190);
        var x=start-flowP*500;
        var y=310+((i%3)-1)*3;
        var tags=rbcAntigens(st.donType,st.donRh);
        if(mainAgg){
          var cx=clampBase+(i%4)*26;
          if(x<cx) x=cx+Math.sin(st.t*5.2+i)*1.4;
        }else if(minorAgg){
          var mx=360+(i%3)*11;
          if(x<mx) x=mx+Math.sin(st.t*5.2+i)*1.2;
        }
        var alpha=1;
        if((phase==='matching'||phase==='infusing') && x<306) alpha=clamp((x-288)/18,0,1);
        if((phase==='success'||phase==='rh-risk') && x<306) alpha=clamp((x-288)/18,0,1);
        if(alpha>0.02) drawRedCell(ctx,x,y,tags,9.2,alpha);
      }
    }

    drawChamber(ctx,r);

    if(recAb.length){
      var ay=[[466,310],[498,304],[530,316],[562,305],[594,314],[626,308]];
      recAb.forEach(function(ab,idx){
        var p=ay[idx%ay.length];
        var jit=Math.sin(st.t*1.8+idx)*1.2;
        drawY(ctx,p[0],p[1]+jit,(idx-2)*0.18,AB_COLORS[ab]||'#6fb7ff',0.95);
      });
    }else{
      ctx.save(); ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8fa6c0';
      ctx.fillText('受者血浆无抗A、抗B',542,310); ctx.restore();
    }

    if(mainAgg && phase!=='idle' && chClump>0){
      for(var k=0;k<4;k++){
        var cxx=clampBase+k*26;
        ctx.save(); ctx.globalAlpha=0.18+0.1*pulse; ctx.fillStyle='#ef6b6b'; ctx.beginPath(); ctx.arc(cxx,310,22,0,Math.PI*2); ctx.fill(); ctx.restore();
        drawRedCell(ctx,cxx-7,306,rbcAntigens(st.donType,st.donRh),8.6,1);
        drawRedCell(ctx,cxx+8,314,rbcAntigens(st.donType,st.donRh),8.6,1);
        drawY(ctx,cxx,310,Math.PI*0.5,'#ef8f8f',0.8);
      }
    }

    if(st.product==='whole' && phase!=='idle'){
      var donAb=antibodies(st.donType);
      for(var j=0;j<6;j++){
        var sx=800-((j*41)%150)-flowP*430;
        if(minorAgg && sx<356) sx=356+(j%3)*9+Math.sin(st.t*5+j)*1.1;
        if(sx<314) continue;
        if(donAb.length) drawY(ctx,sx,310+((j%2)?6:-6),0.2+((j%3)-1)*0.2,'#f0a35e',0.78);
      }
      if(minorAgg && phase!=='idle' && chClump>0.2){
        var mx0=342;
        drawRedCell(ctx,mx0,304,antigens(st.recType),8.4,1);
        drawRedCell(ctx,mx0+10,316,antigens(st.recType),8.4,1);
        drawY(ctx,mx0+5,310,Math.PI*0.5,'#f0a35e',0.78);
        ctx.save(); ctx.globalAlpha=0.2+0.1*pulse; ctx.fillStyle='#ef6b6b'; ctx.beginPath(); ctx.arc(mx0+4,310,19,0,Math.PI*2); ctx.fill(); ctx.restore();
      }
    }

    if(rhRisk && reveal && flowP>0.4){
      for(var d=0;d<5;d++){
        var dx=500+d*24, dy=260-Math.abs(Math.sin(st.t*1.6+d))*14;
        drawTag(ctx,dx,dy,'D','#c4a6ff',7);
      }
    }

    var statusText='待配血', statusBg='rgba(16,26,40,0.86)', statusFg='#c9d8e8';
    if(phase==='matching'){ statusText='交叉配血中…'; statusFg='#ffe1a6'; }
    else if(phase==='matched'){
      if(r && r.verdict==='compatible'){ statusText='配血相合 · 可输注'; statusBg='rgba(14,32,27,0.9)'; statusFg='#9be7c4'; }
      else if(r && r.verdict==='rh-risk'){ statusText='主侧不凝 · Rh 致敏风险'; statusFg='#ffe1a6'; }
      else { statusText='配血不合 · 禁输'; statusBg='rgba(40,16,20,0.9)'; statusFg='#ffb3b3'; }
    }
    else if(phase==='infusing'){ statusText='输血中…'; statusFg='#ffe1a6'; }
    else if(phase==='success'){ statusText='输血成功'; statusBg='rgba(14,32,27,0.9)'; statusFg='#9be7c4'; }
    else if(phase==='failed'){ statusText='发生凝集 · 输血失败'; statusBg='rgba(40,16,20,0.9)'; statusFg='#ffb3b3'; }
    else if(phase==='rh-risk'){ statusText='已输注 · 受者被致敏'; statusFg='#ffe1a6'; }
    labelPill(ctx,W/2,18,statusText,statusBg,statusFg,'center',13);

    if(phase==='success'){
      ctx.save(); ctx.strokeStyle='#4ecb8f'; ctx.lineWidth=4; ctx.lineCap='round';
      ctx.beginPath(); ctx.arc(542,360,20,0,Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(533,360); ctx.lineTo(540,367); ctx.lineTo(552,352); ctx.stroke(); ctx.restore();
    }else if(phase==='failed' || (phase==='matched' && r && r.verdict==='failed')){
      ctx.save(); ctx.strokeStyle='#ef6b6b'; ctx.lineWidth=4; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(532,350); ctx.lineTo(552,370); ctx.moveTo(552,350); ctx.lineTo(532,370); ctx.stroke(); ctx.restore();
    }else if(phase==='rh-risk' || (phase==='matched' && r && r.verdict==='rh-risk')){
      ctx.save(); ctx.fillStyle='#ffe1a6'; ctx.font='800 24px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText('!',542,360); ctx.restore();
    }

    if(phase!=='idle' && r){
      ctx.save(); ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.font='700 13px "Segoe UI","Microsoft YaHei",sans-serif';
      var mTxt=phase==='matching'?'主侧：配血中…':('主侧：'+r.mainText);
      ctx.fillStyle=(phase==='matching')?'#ffe1a6':(r.mainAgg?'#ffb3b3':'#9be7c4');
      ctx.fillText(mTxt,542,392);
      ctx.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';
      var nTxt=st.product==='whole'?(phase==='matching'?'次侧：配血中…':('次侧：'+r.minorText)):'次侧：不适用（红细胞悬液无血浆）';
      ctx.fillStyle=(phase==='matching')?'#ffe1a6':(r.minorAgg?'#ffb3b3':'#9fb7cf');
      ctx.fillText(nTxt,542,412);
      ctx.restore();
    }

    if(r && r.verdict==='rh-risk' && phase!=='idle' && flowP>0.45){
      ctx.save(); ctx.fillStyle='rgba(20,30,44,0.82)'; ctx.strokeStyle='rgba(196,166,255,0.5)'; ctx.lineWidth=1.2;
      roundRect(ctx,378,86,286,50,12); ctx.fill(); ctx.stroke();
      ctx.fillStyle='#d9c8ff'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='700 12.5px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.fillText('D 抗原首次进入 Rh- 受者 → 致敏',512,101);
      ctx.font='600 11.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#ffe1a6';
      ctx.fillText('本次不凝集，但受者将产生抗D',508,120);
      for(var q=0;q<3;q++) drawY(ctx,690+q*15,110,0,'#a78bfa',0.72);
      ctx.restore();
    }

    ctx.save(); ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='500 11.5px "Segoe UI","Microsoft YaHei",sans-serif'; ctx.fillStyle='#8fa6c0';
    ctx.fillText('红细胞圆盘上的小标签 = 抗原（A 金 / B 橙 / D 紫）；Y 形 = 抗体（抗A 蓝 / 抗B 绿 / 抗D 紫 / 供者血浆抗体橙）',480,470);
    ctx.fillStyle='#7d93ab'; ctx.font='500 11px "Segoe UI","Microsoft YaHei",sans-serif';
    var footText='配血完成';
    if(phase==='idle') footText='选择血袋后点击“交叉配血”，再点击“执行输血”观察相容或凝集后果';
    else if(phase==='matching') footText='血液从右侧血袋流向左侧受者，观察配血窗内是否成团';
    else if(phase==='matched') footText='配血完成：可执行输血观察后果，或按纠正方案改选血袋';
    else if(phase==='infusing') footText='观察细胞与抗体结合、成团或顺利通过配血窗';
    else if(phase==='success') footText='主侧与次侧均相容，血液顺利进入受者循环';
    else if(phase==='rh-risk') footText='本次未凝集，但 D 抗原已使受者免疫系统致敏';
    else if(phase==='failed') footText='红细胞成团堵塞配血窗：输错血型可致溶血、休克甚至死亡';
    ctx.fillText(footText,480,489);
    ctx.restore();

    ctx.restore();
  }

  function isShown(){ return !!(view && view.style.display!=='none' && view.offsetParent!==null); }
  function ensureLoop(){if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    if(st.raf || !isShown()) return;
    st.lastTs=0;
    st.raf=requestAnimationFrame(tick);
  }
  function update(dt){
    st.t+=dt;
    if(st.phase==='matching'){
      st.p=Math.min(1,st.p+dt/DUR_MATCH);
      if(st.p>=1){ st.p=1; st.matched=true; st.phase='matched'; sync(); }
    }else if(st.phase==='infusing'){
      st.p=Math.min(1,st.p+dt/DUR_INFUSE);
      if(st.p>=1){ finishInfusion(); }
    }
  }
  function tick(ts){
    st.raf=0;
    if(!isShown()) return;
    if(!st.lastTs) st.lastTs=ts;
    var dt=Math.min(0.05,Math.max(0,(ts-st.lastTs)/1000));
    st.lastTs=ts;
    update(dt);
    draw();
    if(st.phase==='matching' || st.phase==='infusing') sync();
    else if(!st.lastSync || ts-st.lastSync>280){ sync(); st.lastSync=ts; }
    if(isShown()) st.raf=requestAnimationFrame(tick);
  }

  function reset(){
    clearDemo();
    st.caseIdx=0; st.modified=false;
    st.recType='A'; st.recRh='+'; st.sens='0'; st.donType='B'; st.donRh='+'; st.product='rbc';
    st.phase='idle'; st.p=0; st.matched=false; st.result=null;
    st.solved=[false,false,false,false]; st.fails=0; st.t=0; st.log=[];
    setSelectValues({type:'A',rh:'+',sens:'0'},{type:'B',rh:'+'},{product:'rbc'});
    renderCase(); renderLog(); sync(); draw(); ensureLoop();
  }
  function demo(){
    clearDemo(); reset();
    demoTimers.push(setTimeout(function(){ applyCase(0); startMatch(); },200));
    demoTimers.push(setTimeout(function(){ startGive(); },2620));
    demoTimers.push(setTimeout(function(){ applyFix(); },5820));
    demoTimers.push(setTimeout(function(){ startGive(); },8300));
  }
  function onShow(){ draw(); sync(); ensureLoop(); }

  $('#bloodCaseBtns').addEventListener('click',function(e){
    var btn=e.target.closest?e.target.closest('[data-case]'):null;
    if(!btn) return;
    var idx=Number(btn.getAttribute('data-case'));
    if(!isNaN(idx)){ clearDemo(); applyCase(idx); }
  });
  ['bloodRecType','bloodRecRh','bloodSens','bloodDonType','bloodDonRh','bloodProduct'].forEach(function(id){
    var el=$('#'+id); if(!el) return;
    el.addEventListener('change',function(){
      readControls();
      if(el.id==='bloodRecRh'){
        var se=$('#bloodSens');
        if(se) se.value=st.recRh==='-'?st.sens:'0';
      }
      paramChanged();
    });
  });
  $('#bloodMatch').addEventListener('click',function(){ clearDemo(); startMatch(); });
  $('#bloodGive').addEventListener('click',function(){ clearDemo(); startGive(); });
  $('#bloodFix').addEventListener('click',function(){ clearDemo(); applyFix(); });
  $('#bloodReset').addEventListener('click',function(){ reset(); });
  $('#bloodSave').addEventListener('click',function(){ save(); });
  $('#bloodCsv').addEventListener('click',function(){ exportCsv(); });
  window.addEventListener('resize',function(){ if(isShown()) draw(); });

  window.BioBlood={
    draw:draw,
    reset:reset,
    demo:demo,
    onShow:onShow,
    selectCase:applyCase,
    match:startMatch,
    give:startGive,
    fix:applyFix,
    evaluate:evaluate,
    state:function(){
      var r=st.result;
      return {
        caseIdx:st.caseIdx,modified:st.modified,recType:st.recType,recRh:st.recRh,sens:st.sens,
        donType:st.donType,donRh:st.donRh,product:st.product,phase:st.phase,p:st.p,matched:st.matched,
        result:r?{verdict:r.verdict,mainAgg:r.mainAgg,minorAgg:r.minorAgg,mainList:r.mainList.slice(),minorList:r.minorList.slice(),rhRisk:r.rhRisk,mainText:r.mainText,minorText:r.minorText}:null,
        solved:st.solved.slice(),fails:st.fails,log:st.log.slice()
      };
    }
  };

  renderCase(); renderLog(); sync(); draw();
  if(isShown()) ensureLoop();
})();