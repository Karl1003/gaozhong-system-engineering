(function(){
  const ACT={'open-knowledge':{r:'学什么',c:'var(--clay)'},'open-toolbox':{r:'怎么做',c:'var(--cobalt)'},'open-build':{r:'怎么建',c:'var(--teal)'}};
  function build(){
    if(document.querySelector('.chain-view'))return;
    const dock=document.querySelector('.shortcut-dock');
    if(!dock)return;
    const tiles=[...document.querySelectorAll('.pin-tile[data-action]')].filter(t=>ACT[t.dataset.action]);
    if(tiles.length<2)return;
    const sec=document.createElement('section');
    sec.className='chain-view';sec.setAttribute('aria-label','三位一体链路');
    const cap=document.createElement('div');cap.className='chain-cap';
    cap.innerHTML='<span>三位一体 · 链回路</span><span>3 位 · 1 体</span>';
    sec.appendChild(cap);
    tiles.forEach((t,i)=>{
      if(i>0){const l=document.createElement('div');l.className='chain-link';sec.appendChild(l);}
      const m=ACT[t.dataset.action];
      const n=document.createElement('div');n.className='chain-node';
      n.dataset.action=t.dataset.action;n.setAttribute('role','button');n.setAttribute('tabindex','0');
      n.style.setProperty('--zc',m.c);
      const name=t.querySelector('b')?t.querySelector('b').textContent:'';
      const sub=t.querySelector('small')?t.querySelector('small').textContent:'';
      n.innerHTML='<span class="role"></span><b></b><small></small>';
      n.querySelector('.role').textContent=m.r;
      n.querySelector('b').textContent=name;
      n.querySelector('small').textContent=sub;
      n.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();n.click();}});
      sec.appendChild(n);
    });
    dock.insertAdjacentElement('afterend',sec);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
  setTimeout(build,400);setTimeout(build,1500);
})();
