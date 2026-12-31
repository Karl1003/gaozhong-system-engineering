export function renderZoneEvents() {
  return `  var zTabs=document.getElementById('p2-zone-tabs');
  if(zTabs){
    zTabs.addEventListener('click',function(ev){var b=ev.target.closest('[data-zone]'); if(b) setZone(b.getAttribute('data-zone'),false);});
    zTabs.addEventListener('keydown',function(ev){
      var b=ev.target.closest('[data-zone]'); if(!b) return;
      var i=ZONES.indexOf(b.getAttribute('data-zone')); if(i<0) return;
      var to=-1;
      if(ev.key==='ArrowLeft') to=(i-1+ZONES.length)%ZONES.length;
      else if(ev.key==='ArrowRight') to=(i+1)%ZONES.length;
      else if(ev.key==='Home') to=0;
      else if(ev.key==='End') to=ZONES.length-1;
      else return;
      ev.preventDefault(); setZone(ZONES[to],true);
    });
  }
  var ovZone=document.getElementById('p2-zone-overview');
  if(ovZone){
    ovZone.addEventListener('click',function(ev){
      var g=ev.target.closest('[data-ov-go]');
      if(g){var t=g.getAttribute('data-ov-go'); setZone(t,false); if(t==='today'){var sc=document.getElementById('p2-selfcheck'); if(sc) sc.open=true;} if(t==='learn'){var q=document.getElementById('p2-talkq'); if(q){try{q.focus();}catch(e){}}} return;}
      var bt=ev.target.closest('[data-ov-boardtop]');
      if(bt){var bv=bt.getAttribute('data-ov-boardtop'); boardTop=bv==='all'?0:(bv==='10'?10:5); renderOverview(); return;}
      var bs=ev.target.closest('[data-ov-board-subj]');
      if(bs){boardSubj=bs.getAttribute('data-ov-board-subj')||''; saveViewState(); renderOverview(); return;}
      var s=ev.target.closest('[data-ov-subject]');
      if(s){var subj=s.getAttribute('data-ov-subject'); if(window.setFilter) window.setFilter(subj); setZone('all'); return;}
      var b=ev.target.closest('[data-ov-board]');
      if(b){if(window.setBoardFilter) window.setBoardFilter(b.getAttribute('data-ov-board')); return;}
      var rv=ev.target.closest('[data-review-open]');
      if(rv){var id=rv.getAttribute('data-review-open'), rr=document.getElementById('m-'+id); if(rr){showTalk(rr); setTalkTab('quiz');} return;}
    });
  }
  document.querySelectorAll('[data-talk-tab]').forEach(function(b){b.addEventListener('click',function(){var name=b.getAttribute('data-talk-tab'); if(name==='quiz'){document.getElementById('p2-talk-quizcard').hidden=false;document.getElementById('p2-talk-answer').hidden=true;} setTalkTab(name);});});
  document.getElementById('p2-talk-toquiz').addEventListener('click',function(){document.getElementById('p2-talk-quizcard').hidden=false;document.getElementById('p2-talk-answer').hidden=true;setTalkTab('quiz');});
  document.getElementById('p2-talk-reveal').addEventListener('click',function(){document.getElementById('p2-talk-quizcard').hidden=true;document.getElementById('p2-talk-answer').hidden=false;});
`;
}
