export function renderRuntime() {
  return `  function gapLabelList(g){
    var lq=(g&&g.level&&LEVEL_QUIZ[g.level])||LEVEL_QUIZ['必掌握'];
    var names=((g&&g.missing)||[]).map(function(i){var txt=lq.rubric[i]||''; return txt.split('：')[0]||txt;}).filter(Boolean);
    return names.length?names:['整体还不熟'];
  }
  var modal=document.getElementById('p2-modal');
  var progressEl=document.getElementById('p2-progress');
  var lvProgressEl=document.getElementById('p2-lvprogress');
  var talkCur=null, talkPos=0;
  var talkQ=document.getElementById('p2-talkq');
  var talkMsg=document.getElementById('p2-talkbar-msg');
  function countMarks(k){var n=0; rows.forEach(function(r){if(marks[r.id]===k)n++;});return n;}
  function rowGapNames(r){
    var g=gaps[r.id];
    return (g&&g.level&&LEVEL_QUIZ[g.level])?gapLabelList(g):['未记具体条（重讲后细化）'];
  }
  function escHtml(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function dateAddKey(key,n){var p=String(key).split('-'); return dateKey(new Date(+p[0],+p[1]-1,+p[2]+n));}
  function dayDiff(a,b){return Math.round((Date.parse(b+'T00:00:00')-Date.parse(a+'T00:00:00'))/86400000);}
  function setText(id,v){var el=document.getElementById(id); if(el) el.textContent=String(v);}
  function setZone(name,focusTab){
    if(ZONES.indexOf(name)===-1) name='overview';
    zone=name;
    [].slice.call(document.querySelectorAll('#p2-zone-tabs [data-zone]')).forEach(function(t){
      var on=t.getAttribute('data-zone')===name;
      t.classList.toggle('is-on',on);
      t.setAttribute('aria-selected',on?'true':'false');
      t.setAttribute('tabindex',on?'0':'-1');
    });
    [].slice.call(document.querySelectorAll('[data-zone-panel]')).forEach(function(p){p.hidden=p.getAttribute('data-zone-panel')!==name;});
    var hint=document.getElementById('p2-zonehint'); if(hint) hint.textContent='当前分区：'+(ZONE_LABELS[name]||name)+' · ← → / Home / End 切区';
    if(focusTab){var tb=document.querySelector('#p2-zone-tabs [data-zone="'+name+'"]'); if(tb){try{tb.focus();}catch(e){}}}
    if(name==='overview') renderOverview();
    if(name==='all') applyMethods();
  }
  window.setZone=setZone;
`;
}
