export function renderTalk() {
  return `  function rubricItems(){return [].slice.call(document.querySelectorAll('#p2-rubric-items [data-rubric-item]'));}
  function updateRubric(){
    var items=rubricItems(); var done=items.filter(function(x){return x.checked;}).length;
    var scoreEl=document.getElementById('p2-rubric-score'); if(scoreEl) scoreEl.textContent=done+' / '+items.length+(items.length>0&&done===items.length?' · 达标':'');
    var btn=document.getElementById('p2-mark-ok'); if(btn) btn.disabled=items.length>0&&done<items.length;
    var hbtn=document.getElementById('p2-mark-hard'); if(hbtn) hbtn.disabled=items.length>0&&done<items.length;
    var tip=document.getElementById('p2-rubric-tip'); if(tip) tip.textContent=(items.length>0&&done===items.length)?'三条达标：流畅就点「我讲清楚了」；讲出来了但磕绊，点「讲得磕绊，明天再练」。':'三条都勾上，「我讲清楚了」才可点；只勾到一部分就先点「还卡住，再看一遍」。';
  }
  var rubricWrap=document.getElementById('p2-rubric-items'); if(rubricWrap) rubricWrap.addEventListener('change',updateRubric);
  function talkText(){
    return [].slice.call(document.querySelectorAll('#p2-talk-script p')).map(function(p){return p.textContent;}).join(String.fromCharCode(10));
  }
  function setTalkTab(name){
    document.querySelectorAll('[data-talk-tab]').forEach(function(b){b.classList.toggle('is-on',b.getAttribute('data-talk-tab')===name);});
    document.getElementById('p2-talk-teach').hidden=name!=='teach';
    document.getElementById('p2-talk-quiz').hidden=name!=='quiz';
  }
  function showTalk(row){
    if(!row) return;
    talkCur=row;
    var pool=rows.filter(function(r){return !r.hidden;});
    talkPool=pool.indexOf(row)!==-1?pool:rows;
    talkPos=talkPool.indexOf(row); if(talkPos<0) talkPos=0;
    var body=row.querySelector('.p2-elec-body');
    var html=body?body.innerHTML:'';
    document.getElementById('p2-talk-script').innerHTML=html;
    document.getElementById('p2-talk-script2').innerHTML=html;
    var nm=row.querySelector('.p2-mname');
    var name=nm?nm.textContent:'';
    document.getElementById('p2-talk-title').textContent=name;
    document.getElementById('p2-talk-subject').textContent=row.getAttribute('data-msubject');
    var lvEl=document.getElementById('p2-talk-level');
    var lvb=row.querySelector('.p2-lvbadge');
    if(lvEl){lvEl.textContent=lvb?lvb.textContent:row.getAttribute('data-level'); lvEl.className=lvb?lvb.className:('p2-lvbadge p2-lvbadge--'+(LV_CLS[row.getAttribute('data-level')]||'know'));}
    var hintEl=document.getElementById('p2-talk-levelhint');
    var hintSrc=row.querySelector('.p2-lvhint');
    if(hintEl) hintEl.innerHTML=hintSrc?hintSrc.innerHTML:'';
    renderTalkLink(row);
    reviewBanner(row,'');
    document.getElementById('p2-quiz-name').textContent=row.getAttribute('data-msubject')+' · '+name;
    var lv=row.getAttribute('data-level')||'必掌握'; var lq=LEVEL_QUIZ[lv]||LEVEL_QUIZ['必掌握'];
    document.getElementById('p2-quiz-goal').textContent=lq.line;
    document.getElementById('p2-quiz-prompts').innerHTML=lq.prompts.map(function(t){return '<li>'+t+'</li>';}).join('');
    var rt=document.getElementById('p2-rubric-title'); if(rt) rt.textContent=lv+'层 · 达标 '+lq.rubric.length+' 条';
    var ri=document.getElementById('p2-rubric-items'); if(ri) ri.innerHTML=lq.rubric.map(function(t,i){return '<label class="p2-rubric-item"><input type="checkbox" data-rubric-item="1" value="'+i+'"><span>'+t+'</span></label>';}).join('');
    var lastGap=gaps[row.id]; var lastEl=document.getElementById('p2-rubric-last');
    if(lastEl){lastEl.textContent=(lastGap&&lastGap.level)?('上次卡在：'+gapLabelList(lastGap).join(' / ')):''; lastEl.hidden=!(lastGap&&lastGap.level);}
    updateRubric();
    var srcEl=row.querySelector('.p2-essence');
    var src=srcEl?srcEl.getAttribute('data-path-source'):'steps';
    var badge=document.getElementById('p2-talk-source');
    badge.textContent=src==='curated'?'整理主线 · 原卡缺步骤':'原卡步骤 · 教师重组';
    badge.className='p2-ebadge'+(src==='curated'?' p2-ebadge--curated':'');
    document.getElementById('p2-talk-msg').textContent='';
    document.getElementById('p2-talk-quizcard').hidden=false;
    document.getElementById('p2-talk-answer').hidden=true;
    setTalkTab('teach');
    modal.hidden=false; document.body.classList.add('p2-modal-open');
    try{document.getElementById('p2-talk-close').focus();}catch(e){}
  }
  function closeTalk(){
    if(!modal||modal.hidden) return;
    try{if(window.speechSynthesis) window.speechSynthesis.cancel();}catch(e){}
    modal.hidden=true; document.body.classList.remove('p2-modal-open');
  }
  function setTalkMsg(t){document.getElementById('p2-talk-msg').textContent=t;}
  function nextTalk(){
    if(drillChain){
      var list=chainQueue.filter(function(r){return marks[r.id]==='stuck';});
      if(!list.length){var tot=chainTotal; chainSummary='上次连讲完成：'+tot+' / '+tot+' 条卡点已清'; stopChain(); updateGapsUI(); setTalkMsg('卡点已清空，退出卡点连讲。'); return;}
      var idx=list.indexOf(talkCur); var nxt=list[(idx+1)%list.length];
      showTalk(nxt); setTalkTab('quiz'); return;
    }
    if(!talkPool.length) return;
    var n=talkPool.length;
    for(var k=1;k<=n;k++){
      var cand=talkPool[(talkPos+k)%n];
      if(cand!==talkCur && marks[cand.id]!=='ok'){showTalk(cand);return;}
    }
    showTalk(talkPool[(talkPos+1)%n]);
  }
  function findTalk(q){
    var qq=q.trim(); if(!qq) return null;
    var exact=rows.filter(function(r){var nm=r.querySelector('.p2-mname');return nm&&nm.textContent===qq;});
    if(exact.length) return exact[0];
    var low=qq.toLowerCase();
    for(var i=0;i<rows.length;i++){if(rows[i].getAttribute('data-search').indexOf(low)!==-1) return rows[i];}
    return null;
  }
  document.getElementById('p2-talkgo').addEventListener('click',function(){
    var row=findTalk(talkQ.value||'');
    if(!row){talkMsg.textContent='没找到「'+((talkQ.value||'').trim()||'空')+'」——换个知识点名、关键词，或点「随机开讲」。';return;}
    talkMsg.textContent=''; showTalk(row);
  });
  talkQ.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();document.getElementById('p2-talkgo').click();}});
  document.getElementById('p2-talkrandom').addEventListener('click',function(){
    var pool=talkPool.length?talkPool:rows; if(!pool.length) return;
    showTalk(pool[Math.floor(Math.random()*pool.length)]);
  });
  document.getElementById('p2-talk-close').addEventListener('click',closeTalk);
  modal.addEventListener('click',function(ev){
    var tb=ev.target.closest('[data-talk-board]');
    if(tb){var code=tb.getAttribute('data-talk-board'); closeTalk(); window.setBoardFilter(code); return;}
    if(ev.target.closest('[data-talk-close]')) closeTalk();
  });
  document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!modal.hidden) closeTalk();});
`;
}
