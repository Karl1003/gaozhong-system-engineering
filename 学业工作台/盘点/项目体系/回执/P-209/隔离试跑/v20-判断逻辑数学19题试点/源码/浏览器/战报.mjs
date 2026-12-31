export function renderTodayLog() {
  return `  function last7Cleared(){
    var now=new Date(), total=0;
    for(var i=0;i<7;i++){total+=logEntries(dateKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-i))).length;}
    return total;
  }
  function weekDays(){
    var arr=[], now=new Date();
    for(var i=6;i>=0;i--){
      var d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i);
      var k=dateKey(d), es=logEntries(k);
      arr.push({key:k,count:es.length,entries:es,label:(d.getMonth()+1)+'/'+d.getDate(),wd:'周'+'日一二三四五六'.charAt(d.getDay()),today:i===0});
    }
    return arr;
  }
  function clearedLabel(x){
    var h=clearedHistory()[x.id];
    var cnt=h?(' · 已清 '+h.days.length+' 次 / 达标 '+h.goodDays.length+' 次'):'';
    return (x.subject?x.subject+' · ':'')+x.name+(x.grade==='hard'?'（磕绊）':'')+cnt;
  }
  function buildTodaySummary(){
    var list=todayCleared(), week=last7Cleared(), stuck=sortStuck('today');
    var lines=['P-209 今日战报 · '+todayKey()];
    lines.push(list.length?('今日已清 '+list.length+' 条：'+list.map(clearedLabel).join('；')):'今日已清 0 条');
    lines.push('近 7 天共清 '+week+' 条 · 当前还卡住 '+stuck.length+' 条');
    if(stuck.length) lines.push('下一步先清：'+topForMode(todayMode).map(function(r,i){return (i+1)+'. '+(r.getAttribute('data-msubject')||'')+' · '+nameOf(r);}).join('；'));
    else if(list.length) lines.push('卡点已清空，今天可以收工。');
    return lines.join('\\n');
  }
  function buildTodaySummaryMarkdown(){
    var list=todayCleared(), week=last7Cleared(), stuck=sortStuck('today'), wd=weekDays();
    var rm=reviewModel();
    var subjects=[];
    list.forEach(function(x){var s=x.subject||'未分科'; if(subjects.indexOf(s)===-1) subjects.push(s);});
    stuck.forEach(function(r){var s=r.getAttribute('data-msubject')||'未分科'; if(subjects.indexOf(s)===-1) subjects.push(s);});
    var tags=['P-209','今日战报'].concat(subjects).join(', ');
    var lines=['---','type: p209-今日战报','date: '+todayKey(),'weekday: '+wd[wd.length-1].wd,'tags: ['+tags+']','cleared_today: '+list.length,'cleared_week: '+week,'stuck: '+stuck.length,'review_due: '+rm.due.length,'---','','## P-209 今日战报 · '+todayKey(),''];
    lines.push('- 今日已清 '+list.length+' 条'+(list.length?('：'+list.map(clearedLabel).join('；')):''));
    lines.push('- 近 7 天共清 '+week+' 条 · 当前还卡住 '+stuck.length+' 条');
    lines.push('- 今日回炉到期 '+rm.due.length+' 条（间隔 1 / 3 / 7 天，FSRS 思想简化；磕绊次日 +1 天复练）');
    lines.push('','### 近 7 天每日已清','','| 日期 | 星期 | 已清 |','| --- | --- | --- |');
    wd.forEach(function(d){lines.push('| '+d.key+' | '+d.wd+(d.today?'（今天）':'')+' | '+d.count+' |');});
    lines.push('');
    if(stuck.length){
      lines.push('### 下一步先清','');
      topForMode(todayMode).forEach(function(r){lines.push('- [ ] '+(r.getAttribute('data-msubject')||'')+' · '+nameOf(r)+'（'+r.getAttribute('data-level')+'）');});
      lines.push('');
      var by={}; stuck.forEach(function(r){var s=r.getAttribute('data-msubject')||'未分科'; by[s]=(by[s]||0)+1;});
      lines.push('### 卡点按科','');
      ['语文','数学','英语','物理','化学','生物','未分科'].forEach(function(s){if(by[s]) lines.push('- '+s+' '+by[s]);});
    } else {
      lines.push(list.length?'卡点已清空，今天可以收工。':'今天还没开清：先开讲一条，在「我先讲」里勾满三条达标线或标记「还卡住」。');
    }
    return lines.join('\\n');
  }
  function setTodayCopyMsg(t,ok){
    var el=document.getElementById('p2-todaylog-msg'); if(!el) return;
    el.textContent=t; el.classList.toggle('is-ok',!!ok);
  }
  function tryLegacyCopy(t,box){
    try{
      if(box){box.hidden=false; box.value=t; box.focus(); box.select();}
      var ok=false; try{ok=!!document.execCommand('copy');}catch(e){}
      return ok;
    }catch(e){return false;}
  }
  function copyTodaySummary(){
    var text=buildTodaySummary(), box=document.getElementById('p2-todaylog-text');
    function done(ok){
      if(ok){if(box) box.hidden=true; setTodayCopyMsg('已复制今日小结，可直接粘贴到学习记录。',true);}
      else {if(box){box.hidden=false; box.value=text; box.focus(); box.select();} setTodayCopyMsg('复制受限：小结已填入下方文本框，请手动复制。',false);}
    }
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){done(true);}).catch(function(){done(tryLegacyCopy(text,box));});}
      else done(tryLegacyCopy(text,box));
    }catch(e){done(tryLegacyCopy(text,box));}
  }
  function copyTodayMarkdown(){
    var text=buildTodaySummaryMarkdown(), box=document.getElementById('p2-todaylog-text');
    function done(ok){
      if(ok){if(box) box.hidden=true; setTodayCopyMsg('已复制 Markdown 小结，可直接粘贴到 Obsidian 等学习记录。',true);}
      else {if(box){box.hidden=false; box.value=text; box.focus(); box.select();} setTodayCopyMsg('复制受限：Markdown 小结已填入下方文本框，请手动复制。',false);}
    }
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){done(true);}).catch(function(){done(tryLegacyCopy(text,box));});}
      else done(tryLegacyCopy(text,box));
    }catch(e){done(tryLegacyCopy(text,box));}
  }
  function renderTodayLog(){
    var el=document.getElementById('p2-todaylog'); if(!el) return;
    var list=todayCleared(), week=last7Cleared();
    el.setAttribute('data-today-cleared',String(list.length));
    el.setAttribute('data-week-cleared',String(week));
    var head='<b>今日战报</b><span>今日已清 '+list.length+' 条 · 近 7 天 '+week+' 条</span>';
    var body=list.length?list.slice(0,8).map(function(x){return '<span class="p2-todaylogchip">'+escHtml(clearedLabel(x))+'</span>';}).join('')+(list.length>8?'<em>等 '+list.length+' 条</em>':''):'<em>清掉一条会记在这里，明天从 0 开始。</em>';
    var tools='<span class="p2-todaylogtools"><button type="button" class="p2-todaylogcopy" id="p2-todaylog-copy">复制今日小结</button><button type="button" class="p2-todaylogcopy p2-todaylogcopy--md" id="p2-todaylog-md">复制 Markdown 小结</button><span class="p2-todaylogmsg" id="p2-todaylog-msg" role="status"></span></span>';
    var wd=weekDays(), max=1; wd.forEach(function(d){if(d.count>max) max=d.count;});
    var pickKey=weekPick; if(!wd.some(function(d){return d.key===pickKey;})){pickKey=''; weekPick='';}
    var tabKey=pickKey||wd[wd.length-1].key;
    var bars=wd.map(function(d){
      var h=d.count?Math.max(4,Math.round(d.count/max*26)):2;
      return '<button type="button" class="p2-weekcol'+(d.today?' is-today':'')+(d.count?'':' is-zero')+(d.key===pickKey?' is-on':'')+'" data-week-day="'+d.key+'" data-week-count="'+d.count+'" tabindex="'+(d.key===tabKey?'0':'-1')+'" aria-pressed="'+(d.key===pickKey?'true':'false')+'" aria-label="'+d.key+' '+d.wd+(d.today?'（今天）':'')+'，已清 '+d.count+' 条" title="点这看当天明细"><b>'+d.count+'</b><i style="height:'+h+'px"></i><span>'+d.label+'</span></button>';
    }).join('');
    var picked=null; wd.forEach(function(d){if(d.key===pickKey) picked=d;});
    var dayHtml='<div class="p2-weekday" id="p2-weekday" hidden></div>';
    if(picked){
      var pn=picked.entries.slice(0,10).map(clearedLabel).join('；');
      if(picked.entries.length>10) pn+=' 等 '+picked.entries.length+' 条';
      dayHtml='<div class="p2-weekday" id="p2-weekday" data-week-picked="'+picked.key+'"><b>'+picked.key+' '+picked.wd+(picked.today?'（今天）':'')+'</b><span>已清 '+picked.count+' 条</span>'+(picked.count?'<em>'+escHtml(pn)+'</em>':'<em>这天没有清题记录。</em>')+'</div>';
    }
    var histRows=wd.slice().reverse().map(function(d){
      var nm=d.entries.length?d.entries.map(clearedLabel).join('；'):'';
      return '<li'+(d.today?' class="is-today"':'')+'><b>'+d.key+' '+d.wd+'</b><span>'+d.count+' 条</span>'+(nm?'<em>'+escHtml(nm)+'</em>':'')+'</li>';
    }).join('');
    el.innerHTML=head+body+tools+'<div class="p2-week" id="p2-week" data-week-max="'+max+'">'+bars+'</div><div class="p2-weekhint" id="p2-weekhint">点柱看当天明细 · 选中柱后可用 ← → / Home / End 切天，Esc 收起</div>'+dayHtml+'<details class="p2-weekhist" id="p2-weekhist"><summary>近 7 天战报明细（点开看每天清的条目）</summary><ul>'+histRows+'</ul></details>';
  }
  var todayLogEl=document.getElementById('p2-todaylog');
  if(todayLogEl) todayLogEl.addEventListener('click',function(ev){
    var b=ev.target.closest('#p2-todaylog-copy'); if(b){copyTodaySummary(); return;}
    var mb=ev.target.closest('#p2-todaylog-md'); if(mb){copyTodayMarkdown(); return;}
    var wb=ev.target.closest('[data-week-day]'); if(!wb) return;
    var k=wb.getAttribute('data-week-day'); weekPick=(weekPick===k)?'':k; renderTodayLog();
  });
  if(todayLogEl) todayLogEl.addEventListener('keydown',function(ev){
    var wb=ev.target.closest('[data-week-day]'); if(!wb) return;
    var wd=weekDays(), cur=wb.getAttribute('data-week-day'), i=-1;
    wd.forEach(function(d,idx){if(d.key===cur) i=idx;});
    if(i<0) return;
    if(ev.key==='Escape'){
      if(!weekPick) return;
      ev.preventDefault(); weekPick=''; renderTodayLog();
      var tb=document.querySelector('#p2-week [data-week-day="'+todayKey()+'"]'); if(tb) tb.focus();
      return;
    }
    var to=-1;
    if(ev.key==='ArrowLeft') to=Math.max(0,i-1);
    else if(ev.key==='ArrowRight') to=Math.min(wd.length-1,i+1);
    else if(ev.key==='Home') to=0;
    else if(ev.key==='End') to=wd.length-1;
    else return;
    ev.preventDefault();
    if(to===i) return;
    weekPick=wd[to].key; renderTodayLog();
    var nb=document.querySelector('#p2-week [data-week-day="'+wd[to].key+'"]'); if(nb) nb.focus();
  });
`;
}
