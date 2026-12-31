export function renderLearningActions() {
  return `  function markPassed(grade){
    if(!talkCur) return;
    var btn=document.getElementById(grade==='hard'?'p2-mark-hard':'p2-mark-ok'); if(btn&&btn.disabled) return;
    var row=talkCur, infoBefore=reviewModel().infos[row.id];
    var wasDue=!!(infoBefore&&infoBefore.kind==='scheduled'&&infoBefore.isDue);
    var fillMode=(drillChain&&(chainMode==='today'||chainMode==='bySubject'))?chainMode:todayMode;
    var beforeIds=topForMode(fillMode).map(function(r){return r.id;});
    marks[row.id]='ok'; delete gaps[row.id];
    recordCleared(row,grade==='hard'?'hard':'good');
    var afterTop=topForMode(fillMode);
    var newOnes=afterTop.filter(function(r){return r.id!==row.id&&beforeIds.indexOf(r.id)===-1;});
    filledIds={}; newOnes.forEach(function(r){filledIds[r.id]=1;});
    if(beforeIds.indexOf(row.id)!==-1){
      if(newOnes.length) todayNotice='已从剩余卡点自动补位 '+newOnes.length+' 条：'+newOnes.map(nameOf).join('、');
      else {
        var left=rows.filter(function(r){return marks[r.id]==='stuck';}).length;
        todayNotice=left?('已清 1 条；剩余卡点 '+left+' 条，当前排序下暂无新条目补位。'):'今日先清已清空，暂无更多卡点，明天继续。';
      }
    } else {todayNotice='';}
    if(drillChain&&(chainMode==='today'||chainMode==='bySubject')&&newOnes.length){
      var inQueue={}; chainQueue.forEach(function(r){inQueue[r.id]=1;});
      var added=0; newOnes.forEach(function(r){if(!inQueue[r.id]){chainQueue.push(r); inQueue[r.id]=1; added++;}});
      if(added){chainTotal+=added; persistActiveChain();}
    }
    saveMarks(); saveGaps(); updateProgress();
    var infoAfter=reviewModel().infos[row.id];
    reviewBanner(row,wasDue?(grade==='hard'?'hard':'good'):'');
    var rem=drillChain?chainQueue.filter(function(r){return marks[r.id]==='stuck';}).length:0;
    if(grade==='hard'){
      setTalkMsg((wasDue?'回炉记下了：':'记下了：')+'讲出来了但还有点磕绊，按 +1 天明天再巩固一遍（'+(infoAfter&&infoAfter.due?infoAfter.due:'明天')+'）。'+(drillChain?(rem===0?'这批卡点已清空，点「下一条」收尾。':'还剩 '+rem+' 条，点「下一条」继续。'):'点「下一条」继续。'));
      return;
    }
    if(wasDue&&infoAfter&&infoAfter.kind==='scheduled'){
      setTalkMsg('回炉通过：这条你已讲清楚，下次回炉 +'+infoAfter.iv+' 天（'+infoAfter.due+'）。'+(drillChain?(rem===0?'这批卡点已清空，点「下一条」收尾。':'还剩 '+rem+' 条，点「下一条」继续。'):'点「下一条」继续。'));
      return;
    }
    if(drillChain){
      setTalkMsg(rem===0?'记下了：这批卡点已清空，点「下一条」收尾。':'记下了：这条已讲清楚，还剩 '+rem+' 条，点「下一条」继续。');
    } else setTalkMsg('记下了：这条你已讲清楚。点「下一条」继续。');
  }
  document.getElementById('p2-mark-ok').addEventListener('click',function(){markPassed('good');});
  document.getElementById('p2-mark-hard').addEventListener('click',function(){markPassed('hard');});
  document.getElementById('p2-mark-stuck').addEventListener('click',function(){
    if(!talkCur)return;
    var missing=[]; rubricItems().forEach(function(x,i){if(!x.checked) missing.push(i);});
    gaps[talkCur.id]={level:talkCur.getAttribute('data-level')||'必掌握',missing:missing,at:Date.now()};
    marks[talkCur.id]='stuck'; if(!drillChain) chainSummary=''; filledIds={}; todayNotice=''; unrecordCleared(talkCur.id); saveMarks(); saveGaps(); updateProgress();
    setTalkMsg(missing.length?('记下了：还卡在「'+gapLabelList(gaps[talkCur.id]).join(' / ')+'」，下次优先再讲。'):'记下了：三条都勾了仍不熟，整体再讲一遍。');
  });
  document.getElementById('p2-talk-next').addEventListener('click',nextTalk);
  document.getElementById('p2-talk-read').addEventListener('click',function(){
    try{
      if(!('speechSynthesis' in window)){setTalkMsg('当前浏览器不支持语音朗读，照着文字讲即可。');return;}
      window.speechSynthesis.cancel();
      var u=new SpeechSynthesisUtterance(talkText()); u.lang='zh-CN'; u.rate=0.95;
      u.onend=function(){setTalkMsg('朗读结束。');};
      window.speechSynthesis.speak(u); setTalkMsg('正在朗读…点「停止」可中断。');
    }catch(e){setTalkMsg('朗读启动失败，照着文字讲即可。');}
  });
  document.getElementById('p2-talk-stop').addEventListener('click',function(){try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){} setTalkMsg('已停止朗读。');});
  document.getElementById('p2-talk-copy').addEventListener('click',function(){
    var text=talkText(); var msg=document.getElementById('p2-talk-msg');
    function fallback(){
      try{
        var ta=document.createElement('textarea'); ta.value=text; ta.style.position='fixed'; ta.style.opacity='0';
        document.body.appendChild(ta); ta.select(); var ok=document.execCommand('copy'); document.body.removeChild(ta);
        msg.textContent=ok?'已复制讲稿。':'复制失败：请手动选中讲稿文字复制。';
      }catch(e){msg.textContent='复制失败：请手动选中讲稿文字复制。';}
    }
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){msg.textContent='已复制讲稿。';},fallback);}
      else fallback();
    }catch(e){fallback();}
  });
  document.getElementById('p2-progress-reset').addEventListener('click',function(){
    if(!window.confirm('清空 825 条自测记录、卡点记录与今日已清流水？')) return;
    marks={}; gaps={}; clearedLog={version:1,days:{}}; drillOn=false; gapFilter=null; gapSubject=null; clearConfirm=''; weekPick=''; chainSummary=''; filledIds={}; todayNotice=''; stopChain(true); saveTodayMode(); saveMarks(); saveGaps(); saveLog(); updateProgress();
  });
`;
}
