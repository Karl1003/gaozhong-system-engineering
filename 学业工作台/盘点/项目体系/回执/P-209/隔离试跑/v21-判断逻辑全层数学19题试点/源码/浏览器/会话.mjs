export function renderSessions() {
  return `  function currentSessionKind(){
    var mk=todayMode==='bySubject'?'bySubject':'today';
    if(savedSessions[mk]&&pendingOf(savedSessions[mk]).length) return mk;
    if(savedSessions.recent&&pendingOf(savedSessions.recent).length) return 'recent';
    return null;
  }
  function saveChainSessions(){
    try{
      var out={}, dead=[];
      Object.keys(savedSessions).forEach(function(k){
        var s=savedSessions[k];
        if(s&&s.ids&&pendingOf(s).length) out[k]={ids:s.ids.slice(),total:s.total,mode:s.mode};
        else dead.push(k);
      });
      dead.forEach(function(k){delete savedSessions[k];});
      if(Object.keys(out).length) localStorage.setItem(CHAIN_KEY,JSON.stringify({version:2,sessions:out}));
      else localStorage.removeItem(CHAIN_KEY);
    }catch(e){}
  }
  function persistActiveChain(){
    if(!drillChain) return;
    var k=chainKindOf(chainMode);
    savedSessions[k]={ids:chainQueue.map(function(r){return r.id;}),total:chainTotal,mode:chainMode};
    saveChainSessions();
  }
  function stopChain(all){
    if(all){savedSessions={};}
    else if(drillChain){delete savedSessions[chainKindOf(chainMode)];}
    else {var k=currentSessionKind(); if(k) delete savedSessions[k];}
    drillChain=false; chainQueue=[]; chainTotal=0; chainMode='';
    saveChainSessions();
  }
`;
}
