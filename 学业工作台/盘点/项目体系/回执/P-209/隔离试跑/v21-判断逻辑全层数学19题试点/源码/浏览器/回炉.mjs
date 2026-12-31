export function renderReview() {
  return `  function clearedHistory(){
    var idx={};
    Object.keys(clearedLog.days||{}).sort().forEach(function(k){
      var es=clearedLog.days[k]||[];
      es.forEach(function(e){
        if(!e||!e.id) return;
        var h=idx[e.id]||(idx[e.id]={days:[],last:'',goodDays:[],hardDays:[],gradeByDay:{},lastGrade:'good'});
        if(h.days.indexOf(k)===-1) h.days.push(k);
        h.gradeByDay[k]=e.grade==='hard'?'hard':'good';
        if(!h.last||k>h.last) h.last=k;
      });
    });
    Object.keys(idx).forEach(function(id){
      var h=idx[id]; h.lastGrade=h.gradeByDay[h.last]||'good';
      h.days.forEach(function(d){if(h.gradeByDay[d]==='hard') h.hardDays.push(d); else h.goodDays.push(d);});
    });
    return idx;
  }
  function reviewModel(){
    var tk=todayKey(), hist=clearedHistory(), due=[], future=[], upcoming=0, infos={};
    rows.forEach(function(r){
      var id=r.id, h=hist[id], info=null;
      if(marks[id]==='stuck'){ info={kind:'stuck',label:'还卡住 · 走今日先清'}; }
      else if(h){
        var n=h.goodDays.length, hardLast=h.lastGrade==='hard';
        var iv=hardLast?1:(n<=1?1:(n===2?3:7));
        var dueKey=dateAddKey(h.last,iv), gap=dayDiff(tk,dueKey);
        var lab=gap<0?('逾期 '+(-gap)+' 天 · 回炉'):(gap===0?('今天回炉'+(hardLast?'（磕绊复练）':'')):('+'+gap+' 天后'+(hardLast?'磕绊复练':'回炉')));
        info={kind:'scheduled',due:dueKey,iv:iv,clearedTimes:h.days.length,goodTimes:n,hard:hardLast,lastGrade:h.lastGrade,daysUntil:gap,isDue:gap<=0,label:lab};
        if(gap<=0) due.push(r); else {upcoming++; future.push(r);}
      }
      else if(marks[id]==='ok'){ info={kind:'okuntracked',label:'已讲出 · 暂无清题日'}; }
      if(info) infos[id]=info;
    });
    var lw={'必掌握':0,'掌握':1,'了解':2};
    due.sort(function(a,b){
      var A=infos[a.id], B=infos[b.id];
      if(A.daysUntil!==B.daysUntil) return A.daysUntil-B.daysUntil;
      var la=(lw[a.getAttribute('data-level')]!==undefined?lw[a.getAttribute('data-level')]:3);
      var lb=(lw[b.getAttribute('data-level')]!==undefined?lw[b.getAttribute('data-level')]:3);
      return la-lb;
    });
    future.sort(function(a,b){
      var A=infos[a.id], B=infos[b.id];
      if(A.daysUntil!==B.daysUntil) return A.daysUntil-B.daysUntil;
      var la=(lw[a.getAttribute('data-level')]!==undefined?lw[a.getAttribute('data-level')]:3);
      var lb=(lw[b.getAttribute('data-level')]!==undefined?lw[b.getAttribute('data-level')]:3);
      return la-lb;
    });
    return {hist:hist,infos:infos,due:due,future:future,upcoming:upcoming};
  }
  function renderOverview(){
    var bySub={}, ok=0, stuck=0;
    var subjOrder=['语文','数学','英语','物理','化学','生物','未分科'];
    subjOrder.forEach(function(s){bySub[s]={total:0,ok:0,stuck:0,must:0};});
    var boardStats={};
    rows.forEach(function(r){
      var s=r.getAttribute('data-msubject')||'未分科', lv=r.getAttribute('data-level'), st=marks[r.id];
      var o=bySub[s]||(bySub[s]={total:0,ok:0,stuck:0,must:0});
      o.total++; if(st==='ok'){o.ok++; ok++;} else if(st==='stuck'){o.stuck++; stuck++;} if(lv==='必掌握')o.must++;
      var b=r.getAttribute('data-mboard')||'unassigned';
      var bo=boardStats[b]||(boardStats[b]={id:b,name:r.getAttribute('data-boardname')||boardTitles[b]||b,subject:s,total:0,ok:0,stuck:0,must:0});
      bo.total++; if(st==='ok')bo.ok++; else if(st==='stuck')bo.stuck++; if(lv==='必掌握')bo.must++;
    });
    var rm=reviewModel(), tk=todayKey();
    setText('p2-ov-ok',ok); setText('p2-ov-stuck',stuck); setText('p2-ov-today',todayCleared().length); setText('p2-ov-week',last7Cleared()); setText('p2-ov-due',rm.due.length);
    var stuckSubjs=subjOrder.filter(function(s){return bySub[s].stuck>0;});
    setText('p2-ov-stuck-sub',stuck?stuckSubjs.length+' 科有卡点 · 去今日先清':'暂无卡点 · 保持');
    var startBtn=document.getElementById('p2-ov-start-today'); if(startBtn) startBtn.textContent=stuck?('卡点 '+stuck):'0';
    setText('p2-zbadge-today','卡点 '+stuck);
    var subEl=document.getElementById('p2-ov-subjects');
    if(subEl){
      subEl.innerHTML=subjOrder.map(function(s){
        var o=bySub[s], rest=Math.max(0,o.total-o.ok-o.stuck);
        var okPct=o.total?(o.ok/o.total*100):0, stPct=o.total?(o.stuck/o.total*100):0;
        return '<button type="button" class="p2-ovsub" data-ov-subject="'+escHtml(s)+'" aria-label="筛选 '+escHtml(s)+'：已讲 '+o.ok+'，还卡住 '+o.stuck+'，未讲 '+rest+'">'+
          '<b>'+escHtml(s)+'</b>'+
          '<span><span class="p2-ovbar"><i class="ok" style="width:'+okPct.toFixed(1)+'%"></i><i class="st" style="width:'+stPct.toFixed(1)+'%"></i></span><em>'+o.total+' 条 · 必掌握 '+o.must+'</em></span>'+
          '<em>已讲 '+o.ok+' · 卡 '+o.stuck+' · 未讲 '+rest+'</em></button>';
      }).join('');
    }
    var boardEl=document.getElementById('p2-ov-boards');
    if(boardEl){
      var allBoards=Object.keys(boardStats).map(function(k){return boardStats[k];}).sort(function(a,b){
        if(b.stuck!==a.stuck) return b.stuck-a.stuck;
        var ra=a.total?a.stuck/a.total:0, rb=b.total?b.stuck/b.total:0; if(rb!==ra) return rb-ra;
        if(b.must!==a.must) return b.must-a.must;
        return a.name.localeCompare(b.name,'zh');
      });
      var scopeBoards=boardSubj?allBoards.filter(function(o){return o.subject===boardSubj;}):allBoards;
      var withStuck=scopeBoards.filter(function(o){return o.stuck>0;});
      var list=boardTop===10?withStuck.slice(0,10):(boardTop===0?scopeBoards:withStuck.slice(0,5));
      var sumEl=document.getElementById('p2-ov-boardsum');
      if(sumEl){
        if(boardSubj){
          sumEl.textContent=boardTop===0?('全部 '+boardSubj+' '+scopeBoards.length+' 组 · 有卡点 '+withStuck.length+' 组 · 按卡点数排'):((boardTop===10?'Top 10':'Top 5')+' · '+boardSubj+' 有卡点 '+withStuck.length+' / '+scopeBoards.length+' 组 · 按卡点数排');
        } else {
          sumEl.textContent=boardTop===0?('全部 '+allBoards.length+' 组 · 有卡点 '+withStuck.length+' 组 · 按卡点数排'):((boardTop===10?'Top 10':'Top 5')+' · 有卡点 '+withStuck.length+' / '+allBoards.length+' 组 · 按卡点数排');
        }
      }
      var subjCounts={}; allBoards.forEach(function(o){subjCounts[o.subject]=(subjCounts[o.subject]||0)+1;});
      [].slice.call(document.querySelectorAll('#p2-ov-boardsubj [data-ov-board-subj]')).forEach(function(b){
        var sv=b.getAttribute('data-ov-board-subj')||'', on=sv===boardSubj;
        b.textContent=(sv||'全部')+' '+(sv?(subjCounts[sv]||0):allBoards.length);
        b.classList.toggle('is-on',on); b.setAttribute('aria-pressed',on?'true':'false');
      });
      [].slice.call(document.querySelectorAll('#p2-ov-card-boards [data-ov-boardtop]')).forEach(function(b){
        var v=b.getAttribute('data-ov-boardtop'), on=(v==='all'&&boardTop===0)||(v==='10'&&boardTop===10)||(v==='5'&&boardTop===5);
        b.classList.toggle('is-on',on); b.setAttribute('aria-pressed',on?'true':'false');
      });
      if(list.length){
        boardEl.classList.toggle('is-all',boardTop===0);
        boardEl.innerHTML=list.map(function(o){
          return '<button type="button" class="p2-ovboard'+(o.stuck?'':' is-zero')+'" data-ov-board="'+escHtml(o.id)+'" aria-label="筛选板块 '+escHtml(o.name)+'">'+
            '<b>'+escHtml(o.name)+'</b><span>'+escHtml(o.subject)+' · '+escHtml(o.id)+' · 共 '+o.total+' 条 · 必掌握 '+o.must+'</span><strong>卡 '+o.stuck+' / '+o.total+'</strong></button>';
        }).join('');
      } else {
        boardEl.classList.remove('is-all');
        boardEl.innerHTML=boardSubj?'<p class="p2-ovempty">'+escHtml(boardSubj)+' 暂无卡点板块；切到「全部 '+scopeBoards.length+' 组」可看该科所有板块。</p>':'<p class="p2-ovempty">还没有卡点。去「开讲·自测」标一条「还卡住」，这里会按卡点数排出最该补的前 5 个板块。</p>';
      }
    }
    var revEl=document.getElementById('p2-ov-review');
    if(revEl){
      var soon=(rm.future||[]).filter(function(r){var inf=rm.infos[r.id]; return inf&&inf.daysUntil>0&&inf.daysUntil<=7;});
      var futHtml='';
      if(soon.length){
        var futItems=soon.slice(0,5).map(function(r){
          var inf=rm.infos[r.id], when=inf.daysUntil===1?'明天':('+'+inf.daysUntil+' 天');
          return '<span class="p2-ovfut'+(inf.hard?' is-hard':'')+'">'+escHtml(when+' · '+(r.getAttribute('data-msubject')||'')+' · '+nameOf(r)+(inf.hard?' · 磕绊复练':''))+'</span>';
        }).join('');
        futHtml='<p class="p2-ovrevfuture">未来 7 天：'+futItems+(soon.length>5?'<em>等 '+soon.length+' 条</em>':'')+'</p>';
      }
      if(rm.due.length){
        var top=rm.due.slice(0,5).map(function(r){
          var info=rm.infos[r.id], b=r.getAttribute('data-mboard')||'unassigned';
          return '<div class="p2-ovrev"><div><b>'+escHtml(r.getAttribute('data-msubject')||'')+' · '+escHtml(nameOf(r))+'</b>'+
            '<span>'+escHtml((boardTitles[b]||b))+' · '+escHtml(r.getAttribute('data-level')||'')+' · 已清 '+info.clearedTimes+' 次 / 达标 '+info.goodTimes+' 次 · 下次 +'+info.iv+' 天'+(info.hard?' · <i class="p2-hardtag">磕绊复练</i>':'')+' · <em>'+escHtml(info.label)+'</em></span></div>'+
            '<button type="button" data-review-open="'+escHtml(String(r.id).replace(/^m-/,''))+'">回炉</button></div>';
        }).join('');
        revEl.innerHTML=top+(rm.due.length>5?'<p class="p2-ovrevmore">只列最急 5 条，共 '+rm.due.length+' 条到期 · 排队未到期 '+rm.upcoming+' 条</p>':(rm.upcoming?'<p class="p2-ovrevmore">另有 '+rm.upcoming+' 条未到期，按 1 / 3 / 7 天自动排期。</p>':''))+futHtml;
      } else {
        revEl.innerHTML='<p class="p2-ovempty">今天没有到期回炉。'+(rm.upcoming?('还有 '+rm.upcoming+' 条在排队，按 1 / 3 / 7 天自动到期。'):'先讲出一条，明天会进入回炉队列。')+'</p>'+futHtml;
      }
    }
  }
  function renderTalkLink(row){
    var el=document.getElementById('p2-talk-link'); if(!el) return;
    var board=row.getAttribute('data-mboard')||'unassigned';
    var bname=row.getAttribute('data-boardname')||boardTitles[board]||board;
    var total=0,okc=0,stuckc=0;
    rows.forEach(function(r){ if(r.getAttribute('data-mboard')===board){ total++; if(marks[r.id]==='ok')okc++; else if(marks[r.id]==='stuck')stuckc++; } });
    var rm=reviewModel(), info=rm.infos[row.id];
    el.innerHTML='<span class="p2-talkboard">板块：<b>'+escHtml(bname)+'</b> <code>'+escHtml(board)+'</code> · 同板块 '+total+' 条（已讲 '+okc+' · 卡住 '+stuckc+'）· 回炉：'+escHtml(info?info.label:'未讲出')+'</span>'+
      '<button type="button" class="p2-linkbtn" data-talk-board="'+escHtml(board)+'">看同板块考法</button>';
  }
  function reviewBanner(row,after){
    var el=document.getElementById('p2-review-banner'); if(!el) return;
    var info=row?reviewModel().infos[row.id]:null;
    if(!info){el.hidden=true; el.innerHTML=''; el.classList.remove('is-ok'); return;}
    if(after==='good'||after==='hard'){
      el.hidden=false; el.classList.remove('is-ok'); el.classList.toggle('is-ok',after==='good');
      el.innerHTML='<b>'+(after==='good'?'回炉通过':'讲得磕绊')+'</b> · 下次回炉 +'+info.iv+' 天（'+info.due+'）'+(after==='hard'?' · 明天先巩固一遍':'');
      return;
    }
    if(info.kind==='scheduled'&&info.isDue){
      el.hidden=false; el.classList.remove('is-ok');
      el.innerHTML='<b>今天回炉</b> · 第 '+info.clearedTimes+' 次清题 · 已达标 '+info.goodTimes+' 次'+(info.hard?' · 上次磕绊，今天再巩固':'')+'<span> · 讲清楚后按 +'+info.iv+' 天排下一次</span>';
    } else if(info.kind==='scheduled'){
      el.hidden=false; el.classList.remove('is-ok');
      el.innerHTML='<b>未到回炉日</b> · 下次 '+info.due+'（'+escHtml(info.label)+'）';
    } else {el.hidden=true; el.innerHTML=''; el.classList.remove('is-ok');}
  }
`;
}
