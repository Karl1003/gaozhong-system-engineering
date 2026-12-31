export function renderStorage() {
  return `  var STORE_KEY='p209-lecture-progress-v1';
  var GAP_KEY='p209-lecture-gaps-v1';
  var CHAIN_KEY='p209-lecture-chain-v1';
  var TODAY_KEY='p209-lecture-today-mode-v1';
  var LOG_KEY='p209-lecture-cleared-v1';
  var marks={}, gaps={}, savedSessions={}, clearedLog={version:1,days:{}};
  try{var rawMarks=localStorage.getItem(STORE_KEY); if(rawMarks){var parsed=JSON.parse(rawMarks); if(parsed&&typeof parsed==='object') marks=parsed;}}catch(e){}
  try{var rawGaps=localStorage.getItem(GAP_KEY); if(rawGaps){var parsedGaps=JSON.parse(rawGaps); if(parsedGaps&&typeof parsedGaps==='object') gaps=parsedGaps;}}catch(e){}
  try{var rawToday=localStorage.getItem(TODAY_KEY); if(rawToday==='top3'||rawToday==='bySubject') todayMode=rawToday;}catch(e){}
  try{var rawLog=localStorage.getItem(LOG_KEY); if(rawLog){var parsedLog=JSON.parse(rawLog); if(parsedLog&&parsedLog.version===1&&parsedLog.days&&typeof parsedLog.days==='object') clearedLog=parsedLog;}}catch(e){}
  function chainKindOf(mode){return mode==='bySubject'?'bySubject':(mode==='today'?'today':'recent');}
  function sessionLabel(kind){return kind==='bySubject'?'按科清单':(kind==='today'?'今日清单':'卡点连讲');}
  function nameOf(r){var nm=r?r.querySelector('.p2-mname'):null; return nm?nm.textContent:((r&&r.id)||'');}
  function pendingOf(sess){if(!sess||!sess.ids) return []; return sess.ids.map(function(id){return document.getElementById(id);}).filter(function(r){return r&&marks[r.id]==='stuck';});}
  function parseStoredSessions(raw){
    var out={};
    try{
      if(!raw) return out;
      var p=JSON.parse(raw);
      if(p&&p.sessions&&typeof p.sessions==='object'){
        Object.keys(p.sessions).forEach(function(k){
          var s=p.sessions[k]; if(!s||!Array.isArray(s.ids)||!s.ids.length) return;
          var still=s.ids.filter(function(id){return document.getElementById(id)&&marks[id]==='stuck';});
          if(still.length) out[k]={ids:s.ids.slice(),total:s.total||s.ids.length,mode:s.mode||k};
        });
      } else if(p&&Array.isArray(p.ids)&&p.ids.length){
        var stillOld=p.ids.filter(function(id){return document.getElementById(id)&&marks[id]==='stuck';});
        if(stillOld.length){var kOld=chainKindOf(p.mode||'today'); out[kOld]={ids:p.ids.slice(),total:p.total||p.ids.length,mode:p.mode||'today'};}
      }
    }catch(e){}
    return out;
  }
  try{var rawChain=localStorage.getItem(CHAIN_KEY); if(rawChain){savedSessions=parseStoredSessions(rawChain); if(!Object.keys(savedSessions).length) localStorage.removeItem(CHAIN_KEY);}}catch(e){}
  try{restoreViewState();}catch(e){}
  function saveMarks(){try{localStorage.setItem(STORE_KEY,JSON.stringify(marks));}catch(e){}}
  function saveGaps(){try{localStorage.setItem(GAP_KEY,JSON.stringify(gaps));}catch(e){}}
  function saveTodayMode(){try{localStorage.setItem(TODAY_KEY,todayMode);}catch(e){}}
  function saveLog(){try{localStorage.setItem(LOG_KEY,JSON.stringify(clearedLog));}catch(e){}}
  function dateKey(d){var m=d.getMonth()+1, y=d.getDate(); return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(y<10?'0':'')+y;}
  function todayKey(){return dateKey(new Date());}
  function logEntries(k){var a=clearedLog.days[k]; return Array.isArray(a)?a:[];}
  function todayCleared(){return logEntries(todayKey());}
  function pruneLog(){
    var keys=Object.keys(clearedLog.days).sort();
    if(keys.length>30) keys.slice(0,keys.length-30).forEach(function(k){delete clearedLog.days[k];});
  }
  function recordCleared(r,grade){
    if(!r) return;
    var k=todayKey(); var arr=logEntries(k).filter(function(x){return x.id!==r.id;});
    arr.push({id:r.id,name:nameOf(r),subject:r.getAttribute('data-msubject')||'未分科',level:r.getAttribute('data-level')||'',at:Date.now(),grade:grade==='hard'?'hard':'good'});
    clearedLog.days[k]=arr; pruneLog(); saveLog();
  }
  function unrecordCleared(id){
    var k=todayKey(); var arr=logEntries(k);
    if(!arr.some(function(x){return x.id===id;})) return;
    var left=arr.filter(function(x){return x.id!==id;});
    if(left.length) clearedLog.days[k]=left; else delete clearedLog.days[k];
    saveLog();
  }
`;
}
