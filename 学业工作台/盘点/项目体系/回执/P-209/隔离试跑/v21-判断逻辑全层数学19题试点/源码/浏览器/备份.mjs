export function renderBackup() {
  return `  function buildBackup(){
    var sessOut={};
    Object.keys(savedSessions).forEach(function(k){
      var s=savedSessions[k];
      if(s&&s.ids&&pendingOf(s).length) sessOut[k]={ids:s.ids.slice(),total:s.total,mode:s.mode};
    });
    return {app:'p209-exam-fusion',version:'5.1',exportedAt:new Date().toISOString(),todayMode:todayMode,marks:marks,gaps:gaps,sessions:{version:2,sessions:sessOut},clearedLog:clearedLog,view:{version:1,cur:cur,curLv:curLv,curBoard:curBoard,search:search.value||'',onlyMiss:!!onlyMiss.checked,boardSubj:boardSubj}};
  }
  function applyBackup(obj){
    if(!obj||typeof obj!=='object'||Array.isArray(obj)) throw new Error('备份顶层不是对象');
    var res={marks:0,gaps:0,sessions:0,log:0,view:0};
    var mid={}; rows.forEach(function(r){mid[r.id]=1;});
    var bm=(obj.marks&&typeof obj.marks==='object'&&!Array.isArray(obj.marks))?obj.marks:{};
    Object.keys(bm).forEach(function(id){
      var v=bm[id]; if(!mid[id]||(v!=='ok'&&v!=='stuck')) return;
      marks[id]=v; res.marks++; if(v==='ok') delete gaps[id];
    });
    var bg=(obj.gaps&&typeof obj.gaps==='object'&&!Array.isArray(obj.gaps))?obj.gaps:{};
    Object.keys(bg).forEach(function(id){
      if(!mid[id]||marks[id]!=='stuck') return;
      var g=bg[id]; if(!g||LEVEL_QUIZ[g.level]===undefined||!Array.isArray(g.missing)) return;
      var miss=g.missing.filter(function(i){return typeof i==='number'&&i>=0&&i<3;});
      gaps[id]={level:g.level,missing:miss,at:(typeof g.at==='number'?g.at:Date.now())}; res.gaps++;
    });
    var imSess={};
    if(obj.sessions){try{imSess=parseStoredSessions(typeof obj.sessions==='string'?obj.sessions:JSON.stringify(obj.sessions));}catch(e){}}
    if(Object.keys(imSess).length){
      stopChain(true);
      Object.keys(imSess).forEach(function(k){savedSessions[k]=imSess[k]; res.sessions++;});
      saveChainSessions();
    }
    if(obj.todayMode==='top3'||obj.todayMode==='bySubject'){todayMode=obj.todayMode; saveTodayMode();}
    if(obj.clearedLog&&obj.clearedLog.days&&typeof obj.clearedLog.days==='object'){
      Object.keys(obj.clearedLog.days).forEach(function(k){
        if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(k)||!Array.isArray(obj.clearedLog.days[k])) return;
        var cur=Array.isArray(clearedLog.days[k])?clearedLog.days[k].slice():[];
        var idx={}; cur.forEach(function(x,i){if(x&&x.id) idx[x.id]=i;});
        obj.clearedLog.days[k].forEach(function(x){
          if(!x||!x.id||!mid[x.id]) return;
          var rowEl=document.getElementById(x.id);
          var rec={id:x.id,name:String(x.name||(rowEl?nameOf(rowEl):'')||''),subject:String(x.subject||''),level:String(x.level||''),at:(typeof x.at==='number'?x.at:Date.now()),grade:(x.grade==='hard'?'hard':'good')};
          if(idx[x.id]!==undefined) cur[idx[x.id]]=rec; else {idx[x.id]=cur.length; cur.push(rec);}
          res.log++;
        });
        if(cur.length) clearedLog.days[k]=cur;
      });
      pruneLog(); saveLog();
    }
    var vw=viewPayload(obj.view);
    if(vw){try{localStorage.setItem(VIEW_KEY,JSON.stringify(vw));}catch(e){} restoreViewState(); res.view=1;}
    saveMarks(); saveGaps(); weekPick=''; clearConfirm=''; gapSubject=null; updateProgress();
    return res;
  }
  function setBackupMsg(t,cls){
    var el=document.getElementById('p2-backup-msg'); if(!el) return;
    el.textContent=t; el.classList.remove('is-ok','is-err'); if(cls) el.classList.add(cls);
  }
`;
}
