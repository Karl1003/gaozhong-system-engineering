export function renderGaps() {
  return `  function gapSeverity(r){var g=gaps[r.id]; return (g&&g.missing&&g.missing.length)?g.missing.length:3;}
  function sortStuck(mode){
    var list=rows.filter(function(r){return marks[r.id]==='stuck';});
    var w={'必掌握':3,'掌握':2,'了解':1};
    if(mode==='today') list.sort(function(a,b){
      var d=(w[b.getAttribute('data-level')]||0)-(w[a.getAttribute('data-level')]||0); if(d) return d;
      d=gapSeverity(b)-gapSeverity(a); if(d) return d;
      return ((gaps[b.id]&&gaps[b.id].at)||0)-((gaps[a.id]&&gaps[a.id].at)||0);
    });
    else list.sort(function(a,b){return ((gaps[b.id]&&gaps[b.id].at)||0)-((gaps[a.id]&&gaps[a.id].at)||0);});
    return list;
  }
  function sortStuckBySubject(){
    var sorted=sortStuck('today'); var seen={}, picks=[];
    sorted.forEach(function(r){var s=r.getAttribute('data-msubject')||'未分科'; if(!seen[s]){seen[s]=1; picks.push(r);}});
    return picks.slice(0,3);
  }
  function topForMode(mode){return mode==='bySubject'?sortStuckBySubject():sortStuck('today').slice(0,3);}
  function renderToday3(stuck){
    var el=document.getElementById('p2-today3'); if(!el) return;
    if(!stuck.length){el.innerHTML=''; el.hidden=true; return;}
    el.hidden=false;
    var bySubject=todayMode==='bySubject';
    var top=topForMode(todayMode);
    var title=bySubject?'今日按科先清 '+top.length+' 科':'今日先清 '+top.length+' 条';
    var subtitle=bySubject?'每科先清 1 条，再按：必掌握优先 → 缺口多优先 → 最近卡住优先':'排序：必掌握优先 → 缺口多优先 → 最近卡住优先';
    var chainLabel=bySubject?'按科连讲这 '+top.length+' 条':'按序连讲这 '+top.length+' 条';
    var modes='<div class="p2-todaymodes"><button type="button" data-today-mode="top3" class="'+(bySubject?'':'is-on')+'">全局 Top3</button><button type="button" data-today-mode="bySubject" class="'+(bySubject?'is-on':'')+'">按科各 1 条</button></div>';
    var notice=todayNotice?'<div class="p2-todaynotice" id="p2-todaynotice">'+escHtml(todayNotice)+'</div>':'';
    var html='<div class="p2-todayhead"><div><b>'+title+'</b><span>'+subtitle+'</span></div><div class="p2-todayactions">'+modes+'<button type="button" class="p2-todaychain" id="p2-today-chain">'+chainLabel+'</button></div></div>'+notice+'<ol class="p2-todaylist">';
    top.forEach(function(r,i){
      var title=nameOf(r);
      var lv=r.getAttribute('data-level'); var names=rowGapNames(r); var subj=r.getAttribute('data-msubject')||'';
      var isNew=!!filledIds[r.id];
      html+='<li class="p2-todayitem"><span class="p2-todayrank">'+(i+1)+'</span><div class="p2-todayinfo"><span class="p2-todaysubject">'+escHtml(subj)+'</span><b>'+escHtml(title)+'</b><span class="p2-lvbadge p2-lvbadge--'+(LV_CLS[lv]||'know')+'">'+escHtml(lv)+'</span>'+(isNew?'<span class="p2-todaynew">新补位</span>':'')+'<em>卡在：'+escHtml(names.join(' / '))+'</em></div><button type="button" class="p2-todayopen" data-today-open="'+r.id+'">先清</button></li>';
    });
    html+='</ol>';
    el.innerHTML=html;
  }
  function beginChain(mode,limit){
    var list;
    if(mode==='bySubject') list=sortStuckBySubject();
    else {list=sortStuck(mode); if(mode==='recent'&&gapSubject) list=list.filter(function(r){return r.getAttribute('data-msubject')===gapSubject;}); if(limit) list=list.slice(0,limit);}
    if(!list.length){setDrillMsg((mode==='today'||mode==='bySubject')?'今日清单已清空。':'还没有卡点：先开讲一条并标记「还卡住」。'); return;}
    drillChain=true; chainQueue=list; chainTotal=list.length; chainMode=mode; chainSummary=''; filledIds={}; todayNotice='';
    persistActiveChain(); syncDrillUI(); showTalk(list[0]); setTalkTab('quiz');
  }
  function resumeChain(){
    var kind,list,total,mode;
    if(drillChain){kind=chainKindOf(chainMode); list=chainQueue.filter(function(r){return marks[r.id]==='stuck';}); total=chainTotal; mode=chainMode;}
    else {kind=currentSessionKind(); if(!kind) return; var sess=savedSessions[kind]; list=pendingOf(sess); total=sess.total; mode=sess.mode||kind;}
    if(!list.length){
      if(total){chainSummary='上次连讲完成：'+total+' / '+total+' 条卡点已清';}
      stopChain(); updateGapsUI();
      return;
    }
    drillChain=true; chainQueue=list; chainTotal=total; chainMode=mode;
    savedSessions[kind]={ids:list.map(function(r){return r.id;}),total:total,mode:mode};
    saveChainSessions(); syncDrillUI(); showTalk(list[0]); setTalkTab('quiz');
  }
  function syncDrillUI(){
    var n=gapSubject?stuckCount(gapSubject):stuckCount();
    var sb=document.getElementById('p2-drill-start'); if(sb){sb.textContent=drillOn?'退出卡点训练':'只练卡点 '+n+' 条'; sb.classList.toggle('is-on',drillOn); sb.setAttribute('aria-pressed',drillOn?'true':'false'); sb.disabled=!drillOn&&n===0;}
    var cb=document.getElementById('p2-drill-chain'); if(cb) cb.disabled=n===0;
    var di=document.getElementById('p2-drillinfo'); var scope=gapSubject?('（'+gapSubject+'）'):'';
    if(di) di.textContent=n===0?'卡点训练：暂无卡点，先标记「还卡住」':(drillOn?'卡点训练中：当前只看'+scope+'还卡住的 '+n+' 条 · 点「重讲」逐条过':'卡点训练：'+scope+n+' 条待练，可只练卡点或直接连讲');
    var activeRem=drillChain?chainQueue.filter(function(r){return marks[r.id]==='stuck';}).length:0;
    var selKind=currentSessionKind();
    var selSess=selKind?savedSessions[selKind]:null;
    var svRem=selSess?pendingOf(selSess).length:0;
    var cp=document.getElementById('p2-chainprog');
    if(cp){
      cp.classList.remove('is-done','is-pending');
      if(drillChain){
        var done=Math.max(0,chainTotal-activeRem);
        cp.textContent='连讲进度：已清 '+done+' / '+chainTotal+' 条 · 还剩 '+activeRem+' 条'+(activeRem===0?' · 点「下一条」收尾':'');
        cp.classList.toggle('is-done',activeRem===0);
      } else if(selSess&&svRem>0){
        var sd=Math.max(0,selSess.total-svRem);
        cp.textContent=sessionLabel(selKind)+'未完成：已清 '+sd+' / '+selSess.total+' 条 · 还剩 '+svRem+' 条，可点「继续'+sessionLabel(selKind)+'」';
        cp.classList.add('is-pending');
      } else if(chainSummary){cp.textContent=chainSummary; cp.classList.add('is-done');}
      else {cp.textContent=n?('连讲进度：待清 '+n+' 条，可点「按序连讲」或「卡点连讲」'):'连讲进度：暂无卡点';}
    }
    var rb=document.getElementById('p2-chain-resume');
    if(rb){
      if(drillChain){rb.hidden=false; rb.disabled=false; rb.textContent=activeRem===0?'收尾上次连讲（已清完）':'继续'+sessionLabel(chainKindOf(chainMode))+'（剩 '+activeRem+' 条）';}
      else if(selSess&&svRem>0){rb.hidden=false; rb.disabled=false; rb.textContent='继续'+sessionLabel(selKind)+'（剩 '+svRem+' 条）';}
      else {rb.hidden=true; rb.disabled=true; rb.textContent='继续连讲';}
    }
  }
  function gapSubjectChips(allStuck){
    var cnt={}; allStuck.forEach(function(r){var s=r.getAttribute('data-msubject')||'未分科'; cnt[s]=(cnt[s]||0)+1;});
    var html='<span class="p2-gapsubjlab">按科看卡点</span><button type="button" class="'+(gapSubject?'':'is-on')+'" data-gap-subject="">全部 '+allStuck.length+'</button>';
    ['语文','数学','英语','物理','化学','生物','未分科'].forEach(function(s){
      if(cnt[s]) html+='<button type="button" class="'+(gapSubject===s?'is-on':'')+'" data-gap-subject="'+s+'">'+s+' '+cnt[s]+'</button>';
    });
    if(gapSubject) html+='<button type="button" class="p2-gapclear'+(clearConfirm===gapSubject?' is-armed':'')+'" data-gap-clear-subject="'+gapSubject+'">清空'+gapSubject+'卡点</button>';
    else if(allStuck.length) html+='<button type="button" class="p2-gapclear'+(clearConfirm==='*'?' is-armed':'')+'" data-gap-clear-all="1">清空全部卡点</button>';
    return html;
  }
  function setGapMsg(t){var el=document.getElementById('p2-gapmsg'); if(!el) return; el.textContent=t||''; el.hidden=!t;}
  function clearGapMsg(){setGapMsg('');}
  function clearSubjectStuck(subj){
    var ids=[];
    rows.forEach(function(r){
      if((r.getAttribute('data-msubject')||'未分科')===subj && marks[r.id]==='stuck'){delete marks[r.id]; delete gaps[r.id]; ids.push(r.id);}
    });
    if(!ids.length){clearConfirm=''; updateGapsUI(); return 0;}
    if(drillChain){chainSummary=''; stopChain();}
    gapFilter=null; gapSubject=null; clearConfirm=''; if(stuckCount()===0) drillOn=false;
    saveMarks(); saveGaps(); updateProgress();
    setGapMsg('已清空「'+subj+'」'+ids.length+' 条卡点；其他记录与今日战报不变。');
    return ids.length;
  }
  function clearAllStuck(){
    var ids=[];
    rows.forEach(function(r){
      if(marks[r.id]==='stuck'){delete marks[r.id]; delete gaps[r.id]; ids.push(r.id);}
    });
    if(!ids.length){clearConfirm=''; updateGapsUI(); return 0;}
    if(drillChain){chainSummary=''; stopChain();}
    gapFilter=null; gapSubject=null; clearConfirm=''; drillOn=false;
    saveMarks(); saveGaps(); updateProgress();
    setGapMsg('已清空全部 '+ids.length+' 条卡点；已讲出 '+countMarks('ok')+' 条、今日战报 '+todayCleared().length+' 条保留。');
    return ids.length;
  }
  function updateGapsUI(){
    clearGapMsg();
    var allStuck=rows.filter(function(r){return marks[r.id]==='stuck';});
    allStuck.sort(function(a,b){var ga=gaps[a.id],gb=gaps[b.id]; return ((gb&&gb.at)||0)-((ga&&ga.at)||0);});
    if(gapSubject&&!allStuck.some(function(r){return (r.getAttribute('data-msubject')||'未分科')===gapSubject;})){gapSubject=null; clearConfirm='';}
    var stuck=gapSubject?allStuck.filter(function(r){return (r.getAttribute('data-msubject')||'未分科')===gapSubject;}):allStuck;
    var subjEl=document.getElementById('p2-gapsubj'); if(subjEl) subjEl.innerHTML=gapSubjectChips(allStuck);
    var cfEl=document.getElementById('p2-gapconfirm');
    if(cfEl){
      var cfh='';
      if(gapSubject&&clearConfirm===gapSubject&&stuck.length) cfh='<span>确认清空「'+gapSubject+'」'+stuck.length+' 条卡点？只清该科「还卡住」标记，已讲出与今日战报保留。</span><button type="button" data-gap-clear-yes="1">确认清空</button><button type="button" data-gap-clear-no="1">取消</button>';
      else if(!gapSubject&&clearConfirm==='*'&&allStuck.length) cfh='<span>确认清空全部 '+allStuck.length+' 条卡点？只清「还卡住」标记，已讲出、自测记录与今日战报保留。</span><button type="button" data-gap-clear-yes="1">确认清空</button><button type="button" data-gap-clear-no="1">取消</button>';
      cfEl.innerHTML=cfh; cfEl.hidden=!cfh;
    }
    var cnt={};
    stuck.forEach(function(r){
      var g=gaps[r.id];
      var names=(g&&g.level&&LEVEL_QUIZ[g.level])?gapLabelList(g):['未记具体条'];
      names.forEach(function(n){cnt[n]=(cnt[n]||0)+1;});
    });
    var topKeys=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]||a.localeCompare(b);}).slice(0,3);
    var top=topKeys.map(function(k){return k+' ×'+cnt[k];});
    if(gapFilter&&topKeys.indexOf(gapFilter)===-1) gapFilter=null;
    var statEl=document.getElementById('p2-gapstat');
    if(statEl) statEl.textContent=stuck.length?('还卡住 '+stuck.length+' 条'+(gapSubject?'（'+gapSubject+'）':'')+' · 最多卡在：'+top.join(' · ')):'暂无卡点记录';
    var topEl=document.getElementById('p2-gaptop');
    if(topEl){
      topEl.innerHTML=stuck.length?('<span class="p2-gaptoplab">按卡点筛</span>'+topKeys.map(function(k){return '<button type="button" class="'+(gapFilter===k?'is-on':'')+'" data-gap-filter="'+k.replace(/"/g,'&quot;')+'">'+k+' ×'+cnt[k]+'</button>';}).join('')+(gapFilter?'<button type="button" data-gap-clear="1">看全部</button>':'')):'';
    }
    renderToday3(allStuck);
    syncDrillUI();
    var listEl=document.getElementById('p2-gaplist'); if(!listEl) return;
    listEl.innerHTML='';
    if(!stuck.length){
      var empty=document.createElement('p'); empty.className='p2-gapempty'; empty.textContent='先讲一条并标记「还卡住」，这里会记下卡在第几条 rubric，并可从卡点直接重讲。'; listEl.appendChild(empty);
      applyMethods();
      return;
    }
    var shownStuck=gapFilter?stuck.filter(function(r){return rowGapNames(r).indexOf(gapFilter)!==-1;}):stuck;
    if(!shownStuck.length){
      var fe=document.createElement('p'); fe.className='p2-gapempty'; fe.textContent='没有卡在「'+gapFilter+'」的条目了，点「看全部」或切换其他卡点。'; listEl.appendChild(fe);
      applyMethods();
      return;
    }
    shownStuck.forEach(function(r){
      var names=rowGapNames(r);
      var nm=r.querySelector('.p2-mname'); var title=nm?nm.textContent:r.id;
      var item=document.createElement('div'); item.className='p2-gapitem';
      var info=document.createElement('div'); info.className='p2-gapinfo';
      var t=document.createElement('b'); t.textContent=title; info.appendChild(t);
      var lv=document.createElement('span'); var lvName=r.getAttribute('data-level'); lv.className='p2-lvbadge p2-lvbadge--'+(LV_CLS[lvName]||'know'); lv.textContent=lvName; info.appendChild(lv);
      var miss=document.createElement('em'); miss.textContent='卡在：'+names.join(' / '); info.appendChild(miss);
      var btn=document.createElement('button'); btn.type='button'; btn.className='p2-gapopen'; btn.setAttribute('data-gap-open',r.id); btn.textContent='重讲';
      item.appendChild(info); item.appendChild(btn); listEl.appendChild(item);
    });
    applyMethods();
  }
  var gapListEl=document.getElementById('p2-gaplist');
  if(gapListEl) gapListEl.addEventListener('click',function(ev){
    var b=ev.target.closest('[data-gap-open]'); if(!b) return;
    var r=document.getElementById(b.getAttribute('data-gap-open')); if(!r) return;
    chainSummary=''; stopChain(); syncDrillUI(); showTalk(r); setTalkTab('quiz');
  });
  var todayEl=document.getElementById('p2-today3');
  if(todayEl) todayEl.addEventListener('click',function(ev){
    var mb=ev.target.closest('[data-today-mode]');
    if(mb){todayMode=mb.getAttribute('data-today-mode')==='bySubject'?'bySubject':'top3'; filledIds={}; todayNotice=''; saveTodayMode(); updateGapsUI(); return;}
    var b=ev.target.closest('[data-today-open]');
    if(b){
      var r=document.getElementById(b.getAttribute('data-today-open')); if(!r) return;
      chainSummary=''; stopChain(); syncDrillUI(); showTalk(r); setTalkTab('quiz'); return;
    }
    if(ev.target.closest('#p2-today-chain')) beginChain(todayMode==='bySubject'?'bySubject':'today',3);
  });
  var gapTopEl=document.getElementById('p2-gaptop');
  if(gapTopEl) gapTopEl.addEventListener('click',function(ev){
    var b=ev.target.closest('button'); if(!b) return;
    if(b.getAttribute('data-gap-clear')==='1') gapFilter=null;
    else {var f=b.getAttribute('data-gap-filter'); gapFilter=gapFilter===f?null:f;}
    updateGapsUI();
  });
  var gapSubjEl=document.getElementById('p2-gapsubj');
  if(gapSubjEl) gapSubjEl.addEventListener('click',function(ev){
    var ca=ev.target.closest('[data-gap-clear-all]');
    if(ca){clearConfirm=clearConfirm==='*'?'':'*'; updateGapsUI(); return;}
    var cb=ev.target.closest('[data-gap-clear-subject]');
    if(cb){var cs=cb.getAttribute('data-gap-clear-subject'); clearConfirm=clearConfirm===cs?'':cs; updateGapsUI(); return;}
    var b=ev.target.closest('[data-gap-subject]'); if(!b) return;
    var s=b.getAttribute('data-gap-subject'); gapSubject=(!s||gapSubject===s)?null:s; clearConfirm='';
    updateGapsUI();
  });
  var gapConfirmEl=document.getElementById('p2-gapconfirm');
  if(gapConfirmEl) gapConfirmEl.addEventListener('click',function(ev){
    if(ev.target.closest('[data-gap-clear-yes]')){if(gapSubject) clearSubjectStuck(gapSubject); else if(clearConfirm==='*') clearAllStuck(); return;}
    if(ev.target.closest('[data-gap-clear-no]')){clearConfirm=''; updateGapsUI();}
  });
  var drillStartEl=document.getElementById('p2-drill-start');
  if(drillStartEl) drillStartEl.addEventListener('click',function(){
    if(!drillOn&&stuckCount()===0){setDrillMsg('还没有卡点：先开讲一条，在「我先讲」里点「还卡住，再看一遍」。'); return;}
    drillOn=!drillOn; if(!drillOn){stopChain(); chainSummary=''; filledIds={}; todayNotice='';}
    if(drillOn){search.value=''; onlyMiss.checked=false; window.setFilter('全部');}
    updateGapsUI();
  });
  var drillChainEl=document.getElementById('p2-drill-chain');
  if(drillChainEl) drillChainEl.addEventListener('click',function(){beginChain('recent',0);});
  var chainResumeEl=document.getElementById('p2-chain-resume');
  if(chainResumeEl) chainResumeEl.addEventListener('click',function(){resumeChain();});
  function setDrillMsg(t){var di=document.getElementById('p2-drillinfo'); if(di) di.textContent=t;}
  function updateProgress(){
    var ok=countMarks('ok'), stuck=countMarks('stuck');
    progressEl.textContent='自测记录：已讲出 '+ok+' · 还卡住 '+stuck+' · 未讲 '+(rows.length-ok-stuck);
    if(lvProgressEl){
      var tot={}, pass={};
      rows.forEach(function(r){var lv=r.getAttribute('data-level'); tot[lv]=(tot[lv]||0)+1; if(marks[r.id]==='ok') pass[lv]=(pass[lv]||0)+1;});
      lvProgressEl.textContent='分层进度：'+['必掌握','掌握','了解'].map(function(lv){return lv+' '+(pass[lv]||0)+' / '+(tot[lv]||0);}).join(' · ');
    }
    var tp=document.getElementById('p2-talk-progress'); if(tp) tp.textContent='已讲出 '+ok+' / '+rows.length;
    renderTodayLog();
    updateGapsUI();
    renderOverview();
  }
`;
}
