export function renderFilters(LEVEL_QUIZ) {
  return `  var rows=[].slice.call(document.querySelectorAll('.p2-mrow'));
  var LV_CLS={'必掌握':'must','掌握':'master','了解':'know'};
  var LEVEL_QUIZ=${JSON.stringify(LEVEL_QUIZ)};
  var chips=[].slice.call(document.querySelectorAll('.p2-mchip'));
  var lvChips=[].slice.call(document.querySelectorAll('.p2-lvchip'));
  var search=document.getElementById('p2-msearch');
  var onlyMiss=document.getElementById('p2-mmissonly');
  var stat=document.getElementById('p2-mstat');
  var empty=document.getElementById('p2-mempty');
  var cur='数学';
  var curLv='全部';
  var talkPool=[];
  var missingRows=rows.filter(function(r){return r.getAttribute('data-has-missing')==='1';}).length;
  var drillOn=false, drillChain=false, gapFilter=null, chainQueue=[], chainTotal=0, chainMode='', chainSummary='', filledIds={}, todayNotice='', todayMode='top3', gapSubject=null;
  var clearConfirm='', weekPick='';
  var zone='overview', curBoard='';
  var boardTop=5, boardSubj='';
  var VIEW_KEY='p209-lecture-view-v1';
  var ZONES=['overview','today','learn','all','audit'];
  var ZONE_LABELS={overview:'总览',today:'今日作战',learn:'开讲·自测',all:'全库 825',audit:'审校·档案'};
  var boardTitles={};
  rows.forEach(function(r){var b=r.getAttribute('data-mboard'); if(b&&!boardTitles[b]) boardTitles[b]=r.getAttribute('data-boardname')||b;});
  var emptyDefault='没有匹配的记录，换个关键词或取消筛选。';
  function stuckCount(subj){var n=0; rows.forEach(function(r){if(marks[r.id]==='stuck' && (!subj||r.getAttribute('data-msubject')===subj)) n++;}); return n;}
  function syncBoardChip(){
    var b=document.getElementById('p2-btfilter-clear'); if(!b) return;
    if(curBoard){b.hidden=false; b.textContent='板块：'+(boardTitles[curBoard]||curBoard)+' ×'; b.setAttribute('aria-label','清除板块筛选');}
    else {b.hidden=true; b.textContent='';}
  }
  function viewPayload(v){
    if(!v||typeof v!=='object'||Array.isArray(v)) return null;
    var subj=(typeof v.cur==='string'&&chips.some(function(c){return c.getAttribute('data-mfilter')===v.cur;}))?v.cur:'数学';
    var lv=(typeof v.curLv==='string'&&lvChips.some(function(c){return c.getAttribute('data-lvfilter')===v.curLv;}))?v.curLv:'全部';
    var board=(typeof v.curBoard==='string'&&v.curBoard&&boardTitles[v.curBoard])?v.curBoard:'';
    var bs=(typeof v.boardSubj==='string'&&['语文','数学','英语','物理','化学','生物','未分科'].indexOf(v.boardSubj)!==-1)?v.boardSubj:'';
    return {cur:subj,curLv:lv,curBoard:board,search:(typeof v.search==='string'?v.search.slice(0,120):''),onlyMiss:!!v.onlyMiss,boardSubj:bs};
  }
  function saveViewState(){
    try{localStorage.setItem(VIEW_KEY,JSON.stringify({cur:cur,curLv:curLv,curBoard:curBoard,search:search.value||'',onlyMiss:!!onlyMiss.checked,boardSubj:boardSubj}));}catch(e){}
  }
  function restoreViewState(){
    var v=null;
    try{var raw=localStorage.getItem(VIEW_KEY); if(raw) v=JSON.parse(raw);}catch(e){}
    var w=viewPayload(v);
    if(!w) return false;
    cur=w.cur; curLv=w.curLv; curBoard=w.curBoard; boardSubj=w.boardSubj;
    if(curBoard){var hit=null; rows.forEach(function(r){if(!hit&&r.getAttribute('data-mboard')===curBoard) hit=r;}); if(hit) cur=hit.getAttribute('data-msubject')||'未分科';}
    search.value=w.search;
    onlyMiss.checked=w.onlyMiss;
    chips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-mfilter')===cur);});
    lvChips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-lvfilter')===curLv);});
    syncBoardChip(); applyMethods(); return true;
  }
  function applyMethods(){
    var q=(search.value||'').trim().toLowerCase();
    var om=onlyMiss.checked; var shown=0;
    rows.forEach(function(r){
      var okS=cur==='全部'||r.getAttribute('data-msubject')===cur;
      var okQ=!q||r.getAttribute('data-search').indexOf(q)!==-1;
      var okM=!om||r.getAttribute('data-has-missing')==='1';
      var okL=curLv==='全部'||r.getAttribute('data-level')===curLv;
      var okB=!curBoard||r.getAttribute('data-mboard')===curBoard;
      var okD=!drillOn||marks[r.id]==='stuck'; if(okD&&drillOn&&gapSubject&&r.getAttribute('data-msubject')!==gapSubject) okD=false;
      var ok=okS&&okQ&&okM&&okL&&okB&&okD; r.hidden=!ok; if(ok) shown++;
    });
    stat.textContent='显示 '+shown+' / '+rows.length+(curBoard?' · 板块 '+(boardTitles[curBoard]||curBoard):'')+(drillOn?' · 卡点训练':'');
    var dn=drillOn?(gapSubject?stuckCount(gapSubject):stuckCount()):0;
    empty.textContent=drillOn?(dn?'卡点训练中：只显示'+(gapSubject?'（'+gapSubject+'）':'')+'还卡住的 '+dn+' 条。':'卡点已清空！点「退出卡点训练」回到全部。'):emptyDefault;
    empty.style.display=shown?'none':'block';
    talkPool=rows.filter(function(r){return !r.hidden;});
  }
  window.setFilter=function(name){
    if(!chips.some(function(c){return c.getAttribute('data-mfilter')===name;})) name='全部';
    cur=name; curLv='全部'; curBoard=''; syncBoardChip();
    lvChips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-lvfilter')==='全部');}); chips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-mfilter')===name);}); applyMethods(); saveViewState();
  };
  window.setBoardFilter=function(code){
    var hit=null; rows.forEach(function(r){if(!hit&&r.getAttribute('data-mboard')===code) hit=r;});
    if(!hit) return;
    cur=hit.getAttribute('data-msubject')||'未分科'; curBoard=code; curLv='全部';
    lvChips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-lvfilter')==='全部');});
    chips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-mfilter')===cur);});
    syncBoardChip(); applyMethods(); setZone('all'); saveViewState();
  };
  function clearBoardFilter(){curBoard=''; syncBoardChip(); applyMethods(); saveViewState();}
  chips.forEach(function(c){c.addEventListener('click',function(){cur=c.getAttribute('data-mfilter'); curBoard=''; syncBoardChip(); chips.forEach(function(x){x.classList.toggle('is-on',x===c);});applyMethods(); saveViewState();});});
  lvChips.forEach(function(c){c.addEventListener('click',function(){curLv=c.getAttribute('data-lvfilter');lvChips.forEach(function(x){x.classList.toggle('is-on',x===c);});applyMethods(); saveViewState();});});
  var btClear=document.getElementById('p2-btfilter-clear'); if(btClear) btClear.addEventListener('click',clearBoardFilter);
  document.querySelectorAll('[data-audit-open]').forEach(function(b){b.addEventListener('click',function(){
    var row=document.getElementById('m-'+b.getAttribute('data-audit-open')); if(!row) return;
    if(drillOn){drillOn=false; stopChain(); syncDrillUI();}
    search.value=''; onlyMiss.checked=false; window.setFilter('全部'); row.open=true; setZone('all');
    try{row.scrollIntoView({behavior:'smooth',block:'center'});}catch(e){}
  })});
  search.addEventListener('input',function(){applyMethods(); saveViewState();}); onlyMiss.addEventListener('change',function(){applyMethods(); saveViewState();});
  document.getElementById('p2-openall').addEventListener('click',function(){rows.forEach(function(r){if(!r.hidden) r.open=true;});});
  document.getElementById('p2-closeall').addEventListener('click',function(){rows.forEach(function(r){r.open=false;});});
  document.getElementById('p2-random').addEventListener('click',function(){
    var vis=rows.filter(function(r){return !r.hidden;}); if(!vis.length) return;
    var pick=vis[Math.floor(Math.random()*vis.length)]; pick.open=true; pick.scrollIntoView({behavior:'smooth',block:'center'});
  });
  document.getElementById('p2-mmiss-label').textContent='仅看有缺口（'+missingRows+' 条）';
  showTask(); applyMethods();
`;
}
