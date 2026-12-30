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
    cap.innerHTML='<span>三位一体 · 三台并列</span><span>互通 · 同层协作</span>';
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
(function(){
  const body=document.body;
  const btn=document.getElementById('mobileNavBtn');
  const overlay=document.getElementById('railOverlay');
  const rail=document.querySelector('.rail');
  function setNav(open){
    body.classList.toggle('nav-open',!!open);
    if(btn) btn.setAttribute('aria-expanded',open?'true':'false');
  }
  if(btn){
    btn.addEventListener('click',()=>setNav(!body.classList.contains('nav-open')));
  }
  if(overlay) overlay.addEventListener('click',()=>setNav(false));
  if(rail) rail.addEventListener('click',(e)=>{
    const hit=e.target.closest('button');
    if(!hit) return;
    if(hit.classList.contains('rail-caret')||hit.id==='railDensityBtn'||hit.id==='railHideBtn'||hit.id==='installAppBtn') return;
    setNav(false);
  });
  document.addEventListener('keydown',(e)=>{if(e.key==='Escape'&&body.classList.contains('nav-open'))setNav(false);});
  const mq=window.matchMedia('(max-width:760px)');
  const onChange=()=>{if(!mq.matches)setNav(false);};
  if(mq.addEventListener)mq.addEventListener('change',onChange);else if(mq.addListener)mq.addListener(onChange);

  const installBtn=document.getElementById('installAppBtn');
  let deferred=null;
  const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true||/[?&]app=1(?:&|$)/.test(location.search);
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent||'');
  function showInstall(){
    if(!installBtn||standalone())return;
    installBtn.hidden=false;
  }
  function say(msg){
    if(typeof toast==='function'){toast(msg);return;}
    const el=document.getElementById('toast');
    if(!el)return;
    el.textContent=msg;el.classList.add('show');
    setTimeout(()=>el.classList.remove('show'),3600);
  }
  window.addEventListener('beforeinstallprompt',(e)=>{
    e.preventDefault();deferred=e;showInstall();
  });
  window.addEventListener('appinstalled',()=>{
    deferred=null;if(installBtn)installBtn.hidden=true;say('已安装，可从桌面打开');
  });
  if(installBtn){
    if(ios)showInstall();
    installBtn.addEventListener('click',async()=>{
      if(deferred){
        deferred.prompt();
        try{await deferred.userChoice;}catch(e){}
        deferred=null;installBtn.hidden=true;return;
      }
      if(ios){say('请在桌面浏览器中安装');return;}
      say('浏览器菜单 → 安装应用');
    });
  }
  const desktopInstallBtn=document.getElementById('desktopInstallBtn');
  if(desktopInstallBtn&&!window.WBDesktop){
    const installUrl=desktopInstallBtn.getAttribute('data-desktop-install')||'';
    if(installUrl){
      const installSize=desktopInstallBtn.getAttribute('data-desktop-install-size')||'';
      const tip=installSize?'下载 Windows 桌面安装包（'+installSize+'）':'下载 Windows 桌面安装包';
      desktopInstallBtn.title=tip;
      desktopInstallBtn.setAttribute('aria-label',tip);
      desktopInstallBtn.hidden=false;
      desktopInstallBtn.addEventListener('click',()=>{
        const a=document.createElement('a');
        a.href=installUrl;a.download='';a.rel='noopener';
        document.body.appendChild(a);a.click();a.remove();
        say('已开始下载 Windows 桌面安装包');
      });
    }
  }
  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
    window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{});});
  }
})();
