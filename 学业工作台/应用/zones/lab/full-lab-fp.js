(function(){
  'use strict';
  var D=window.FullLabData, FD=window.FullLabFPData, ART=window.FullLabFPArt, SPR=window.FullLabFPSprites, STN=window.FullLabFPStations;
  if(!D||!FD||!ART||!SPR||!STN) return;
  var $=function(s,r){ return (r||document).querySelector(s); };
  var els={};
  var S={open:false,subject:'chem',sessions:{},keys:{},dragging:null,stick:null,moveX:0,moveY:0,panelOpen:false,running:false,last:0,frame:0,W:640,H:360,F:420,tex:null,tex32:null,grid:null,tint:null,stations:null,def:null,mapCtx:null,tags:{},target:null,toastTimer:null,touch:false};
  var fogR=8,fogG=22,fogB=30,WALL_H=1.5,EYE_H=0.75;
  function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
  function pack(r,g,b){ return ((255<<24)|((b&255)<<16)|((g&255)<<8)|(r&255))>>>0; }
  function getSession(sub){
    if(!S.sessions[sub]){
      var def=FD.subjects[sub];
      S.sessions[sub]={sub:sub,p:{x:def.spawn.x,y:def.spawn.y,ang:def.spawn.ang,pitch:0,bobPx:0,phase:0},done:{},memory:{}};
    }
    return S.sessions[sub];
  }
  function buildGrid(def){
    var g=[],y,x;
    for(y=0;y<11;y++){ g[y]=new Array(15); for(x=0;x<15;x++) g[y][x]=0; }
    for(x=0;x<15;x++){ g[0][x]=def.walls.top[x]; g[10][x]=def.walls.bottom[x]; }
    for(y=0;y<11;y++){ g[y][0]=def.walls.left[y]; g[y][14]=def.walls.right[y]; }
    return g;
  }
  function buildTint(def,stations,grid){
    var n=15*11, w=new Float32Array(n), r=new Float32Array(n), g=new Float32Array(n), b=new Float32Array(n);
    for(var gy=0;gy<11;gy++){ for(var gx=0;gx<15;gx++){
      if(grid[gy][gx]) continue;
      var best=9, bi=0;
      for(var i=0;i<stations.length;i++){ var st=stations[i], dx=gx+0.5-st.x, dy=gy+0.5-st.y, d=Math.sqrt(dx*dx+dy*dy); if(d<best){ best=d; bi=i; } }
      if(best<2.35){ var idx=gy*15+gx, col=FD.zoneTints[bi%FD.zoneTints.length]; w[idx]=(1-best/2.7); r[idx]=col[0]; g[idx]=col[1]; b[idx]=col[2]; }
    } }
    return {w:w,r:r,g:g,b:b};
  }
  function ensureWorld(sub){
    var def=FD.subjects[sub];
    if(!def) return false;
    if(S.worldSub===sub) return true;
    S.def=def; S.grid=buildGrid(def);
    var list=def.stations.map(function(st){ return Object.assign({},st,{sprite:SPR.sprite(sub,st)}); });
    S.stations=list; S.tint=buildTint(def,list,S.grid);
    var raw=ART.textures(sub), t32=[];
    for(var i=1;i<raw.length;i++){ if(raw[i]) t32[i]={d32:new Uint32Array(raw[i].data.buffer)}; }
    S.tex=raw; S.tex32=t32;
    S.worldSub=sub;
    return true;
  }
  function resizeCanvas(){
    if(!els.wrap||!els.canvas) return;
    var rect=els.wrap.getBoundingClientRect();
    var rw=Math.max(320,Math.round(rect.width||640)), rh=Math.max(200,Math.round(rect.height||360));
    var sc=Math.min(640/rw,420/rh,1);
    S.W=Math.max(320,Math.round(rw*sc)); S.H=Math.max(200,Math.round(rh*sc));
    els.canvas.width=S.W; els.canvas.height=S.H;
    var ctx=els.canvas.getContext('2d');
    S.ctx=ctx; S.img=ctx.createImageData(S.W,S.H); S.buf=new Uint32Array(S.img.data.buffer);
    S.plane=Math.tan(FD.hfov/2); S.F=(S.W/2)/S.plane;
    S.zBuf=new Float32Array(S.W); S.topF=new Float32Array(S.W); S.botF=new Float32Array(S.W);
    S.topI=new Int16Array(S.W); S.botI=new Int16Array(S.W); S.texId=new Uint8Array(S.W); S.texX=new Uint8Array(S.W); S.sideA=new Uint8Array(S.W);
  }
  function ppeDefs(){ return (D.subjects[S.subject]&&D.subjects[S.subject].ppe)||[]; }
  function zoneDefs(){ return (D.subjects[S.subject]&&D.subjects[S.subject].zones)||[]; }
  function buildPpe(){
    if(!els.ppe) return;
    var st=ppeState(), list=ppeDefs();
    els.ppe.innerHTML=list.map(function(p){ return '<button type="button" class="fp-chip'+(st[p.id]?' on':'')+'" data-ppe="'+p.id+'">'+p.name+(st[p.id]?' · 已穿戴':'')+'</button>'; }).join('');
  }
  function buildTags(){
    if(!els.tags||!S.stations) return;
    els.tags.innerHTML=''; S.tags={};
    S.stations.forEach(function(st){
      var d=document.createElement('div'); d.className='fp-tag'; d.innerHTML='<b>'+st.name+'</b><span></span>'; els.tags.appendChild(d); S.tags[st.id]=d;
    });
  }
  function buildSwitch(){
    if(!els.switch) return;
    els.switch.innerHTML=['chem','bio','phy'].map(function(k){ return '<button type="button" class="fp-chip'+(S.subject===k?' on':'')+'" data-fp-sub="'+k+'">'+(D.subjects[k]?D.subjects[k].tab:k)+'</button>'; }).join('');
  }
  function ppeState(){
    try{ if(window.FullLab&&window.FullLab.state){ var st=window.FullLab.state(); return (st.rooms[S.subject]&&st.rooms[S.subject].ppe)||{}; } }catch(e){}
    return {};
  }
  function missingPpe(requires){
    var st=ppeState(), list=ppeDefs(), out=[];
    (requires||[]).forEach(function(id){ if(!st[id]){ var n=id; for(var i=0;i<list.length;i++) if(list[i].id===id) n=list[i].name; out.push({id:id,name:n}); } });
    return out;
  }
  function togglePpe(id){
    if(window.FullLab&&window.FullLab.togglePpe) window.FullLab.togglePpe(id);
    buildPpe(); updateHud(); if(STN.isOpen()) STN.refresh();
  }
  function autoPpe(){
    if(!S.stations) return;
    var req=[];
    S.stations.forEach(function(st){ (st.requires||[]).forEach(function(id){ if(req.indexOf(id)<0) req.push(id); }); });
    var miss=missingPpe(req);
    if(!miss.length){ showToast('当前实验区所需防护已穿戴齐全','ok'); return; }
    miss.forEach(function(m){ togglePpe(m.id); });
    showToast('已一键穿戴：'+miss.map(function(m){ return m.name; }).join('、'),'ok');
  }
  function toggleMap(){
    if(!els.overlay) return;
    var hide=els.overlay.classList.toggle('fp-map-off');
    showToast(hide?'小地图已收起（M 恢复）':'小地图已展开','');
  }
  function showToast(msg,tone){
    if(!els.toast) return;
    els.toast.textContent=msg; els.toast.className='fp-toast on'+(tone?' tone-'+tone:'');
    if(S.toastTimer) clearTimeout(S.toastTimer);
    S.toastTimer=setTimeout(function(){ if(els.toast) els.toast.className='fp-toast'; },2400);
  }
  function api(){
    return {
      subject:S.subject, memory:S.session.memory,
      ppeList:ppeDefs,
      hasPpe:function(id){ return !!ppeState()[id]; },
      missingPpe:missingPpe, togglePpe:togglePpe,
      isDone:function(id){ return !!S.session.done[id]; },
      record:function(st,exp,sum){ S.session.done[st.id]=true; if(window.LabNotebook) window.LabNotebook.add({lab:'演示实验室 · 2.5D 第一人称',experiment:exp,summary:sum}); if(window.LabDataBridge&&window.LabDataBridge.record3D) window.LabDataBridge.record3D({source:'full-lab-fp',subject:S.subject,stationId:st.id,experiment:exp,summary:sum}); showToast('已记入实验记录本：'+exp,'ok'); updateHud(); },
      toast:showToast,
      subjectName:function(){ return FD.colors[S.subject].label; },
      solutionName:function(id){ if(id==='neutral') return '中和后的溶液'; var rs=D.subjects.chem.reagents; for(var i=0;i<rs.length;i++) if(rs[i].id===id) return rs[i].name; return id; },
      weighName:function(id){ return ({paper:'称量纸（空白）',nacl:'NaCl 固体',cuso4:'CuSO₄·5H₂O 晶体',filter:'滤纸'})[id]||id; },
      onPanelClosed:function(){ S.panelOpen=false; updateHud(); }
    };
  }
  function openStation(st){
    if(!st) return;
    S.panelOpen=true; S.keys={};
    if(window.FullLabFPBench) window.FullLabFPBench.open(st);
    var panelRoot=document.querySelector('#fpOverlay #fpPanel')||document.getElementById('fpPanel');
    window.__fpPanelRoot=panelRoot;
    STN.open(st,api());
    var body=panelRoot&&panelRoot.querySelector('#fpPanelBody');
    if(body&&window.LabDataBridge&&window.LabDataBridge.mountStationPanel){
      var host=body.querySelector('#fpStationBridge');
      if(!host){ host=document.createElement('div'); host.id='fpStationBridge'; host.setAttribute('data-ldb','station-panel-host'); body.appendChild(host); }
      window.LabDataBridge.mountStationPanel(host,st.id,null);
    }
  }
  function closePanel(){
    if(window.FullLabFPBench) window.FullLabFPBench.close();
    if(STN.isOpen()) STN.close(); else { S.panelOpen=false; updateHud(); }
  }
  function findTarget(){
    var p=S.session.p, dirX=Math.cos(p.ang), dirY=Math.sin(p.ang), best=null, bestScore=-99;
    for(var i=0;i<S.stations.length;i++){
      var st=S.stations[i], dx=st.x-p.x, dy=st.y-p.y, dist=Math.sqrt(dx*dx+dy*dy);
      if(dist>st.range) continue;
      var dot=(dx*dirX+dy*dirY)/Math.max(0.001,dist);
      if(dot<0.35) continue;
      var score=dot*2.2-dist*0.18;
      if(score>bestScore){ bestScore=score; best=st; }
    }
    return best;
  }
  function canStand(x,y){
    if(x<1.26||x>13.74||y<1.26||y>9.74) return false;
    for(var i=0;i<S.stations.length;i++){
      var st=S.stations[i];
      if(x>st.x-st.hx-0.26 && x<st.x+st.hx+0.26 && y>st.y-st.hy-0.26 && y<st.y+st.hy+0.26) return false;
    }
    return true;
  }
  function updateMove(dt){
    if(S.panelOpen) return;
    var p=S.session.p, k=S.keys, turn=0, fwd=0, strafe=0;
    if(k.KeyW||k.ArrowUp) fwd+=1; if(k.KeyS||k.ArrowDown) fwd-=1;
    if(k.KeyA) strafe-=1; if(k.KeyD) strafe+=1;
    if(k.KeyQ||k.ArrowLeft) turn-=1; if(k.KeyE||k.ArrowRight) turn+=1;
    if(k.KeyR) p.pitch=clamp(p.pitch+0.55*dt,-0.22,0.22);
    if(k.KeyF) p.pitch=clamp(p.pitch-0.55*dt,-0.22,0.22);
    if(S.moveY) fwd+=-S.moveY; if(S.moveX) strafe+=S.moveX;
    p.ang+=turn*2.25*dt;
    var len=Math.sqrt(fwd*fwd+strafe*strafe); if(len>1){ fwd/=len; strafe/=len; }
    var speed=(k.ShiftLeft||k.ShiftRight)?4.2:2.65;
    if(len>0.02){
      var dirX=Math.cos(p.ang), dirY=Math.sin(p.ang), rightX=-dirY, rightY=dirX;
      var vx=(dirX*fwd+rightX*strafe)*speed, vy=(dirY*fwd+rightY*strafe)*speed;
      var nx=p.x+vx*dt; if(canStand(nx,p.y)) p.x=nx;
      var ny=p.y+vy*dt; if(canStand(p.x,ny)) p.y=ny;
      p.phase+=dt*(speed*3.2); p.bobPx+= (Math.sin(p.phase)*2.4-p.bobPx)*Math.min(1,dt*10);
    } else { p.bobPx+=(0-p.bobPx)*Math.min(1,dt*9); }
  }
  function worldHue(dx,dy){
    var c=Math.cos(S.session.p.ang), s=Math.sin(S.session.p.ang);
    return {dirX:c,dirY:s,rightX:-s,rightY:c};
  }
  function render(){
    if(!S.ctx||!S.session||!S.grid) return;
    var W=S.W,H=S.H,buf=S.buf,p=S.session.p,ctx=S.ctx,img=S.img;
    var v=worldHue(), dirX=v.dirX, dirY=v.dirY, rightX=v.rightX, rightY=v.rightY;
    var planeX=rightX*S.plane, planeY=rightY*S.plane, F=S.F;
    var horizon=H/2+p.pitch*H+p.bobPx;
    var px=p.x, py=p.y;
    var zBuf=S.zBuf, topF=S.topF, botF=S.botF, topI=S.topI, botI=S.botI, texId=S.texId, texX=S.texX, sideA=S.sideA;
    var grid=S.grid, x,y;
    for(x=0;x<W;x++){
      var cameraX=2*(x+0.5)/W-1, rdx=dirX+planeX*cameraX, rdy=dirY+planeY*cameraX;
      var mapX=Math.floor(px), mapY=Math.floor(py);
      var deltaX=rdx===0?1e30:Math.abs(1/rdx), deltaY=rdy===0?1e30:Math.abs(1/rdy);
      var stepX,stepY,sideDistX,sideDistY,side=0;
      if(rdx<0){ stepX=-1; sideDistX=(px-mapX)*deltaX; } else { stepX=1; sideDistX=(mapX+1-px)*deltaX; }
      if(rdy<0){ stepY=-1; sideDistY=(py-mapY)*deltaY; } else { stepY=1; sideDistY=(mapY+1-py)*deltaY; }
      var hit=0, cell=1, steps=0;
      while(!hit && steps++<64){
        if(sideDistX<sideDistY){ sideDistX+=deltaX; mapX+=stepX; side=0; } else { sideDistY+=deltaY; mapY+=stepY; side=1; }
        if(mapX<0||mapX>=15||mapY<0||mapY>=11){ cell=(side===0?grid[clamp(mapY,0,10)][clamp(mapX,0,14)]:grid[clamp(mapY,0,10)][clamp(mapX,0,14)])||1; hit=1; break; }
        cell=grid[mapY][mapX]; if(cell>0) hit=1;
      }
      var perp=side===0?(sideDistX-deltaX):(sideDistY-deltaY); if(perp<0.06) perp=0.06;
      var wallX=side===0?(py+perp*rdy):(px+perp*rdx); wallX-=Math.floor(wallX);
      var tx=Math.floor(wallX*64); if(tx<0) tx=0; if(tx>63) tx=63;
      if(side===0&&rdx>0) tx=63-tx; if(side===1&&rdy<0) tx=63-tx;
      var lineH=(F/perp)*WALL_H, tf=horizon-lineH*0.5, bf=horizon+lineH*0.5;
      zBuf[x]=perp; topF[x]=tf; botF[x]=bf; texId[x]=cell; texX[x]=tx; sideA[x]=side;
      topI[x]=Math.max(0,Math.floor(tf)); botI[x]=Math.min(H,Math.ceil(bf));
    }
    for(x=0;x<W;x++){
      var tex=S.tex32[texId[x]]; if(!tex) continue;
      var tp=zBuf[x], tx2=texX[x], y0=topI[x], y1=Math.min(H,botI[x]);
      var sp=(sideA[x]?0.70:0.98)*(0.78+0.22*Math.min(1,1/(1+tp*0.05))), fog=clamp((tp-2.2)/9.5,0,0.82);
      var tF=topF[x], tB=botF[x], span=tB-tF;
      for(y=y0;y<y1;y++){
        var ty=Math.floor(((y+0.5)-tF)/span*64); if(ty<0) ty=0; if(ty>63) ty=63;
        var c=tex.d32[ty*64+tx2], cr=c&255, cg=(c>>8)&255, cb=(c>>16)&255;
        var r=(cr*sp*(1-fog)+fogR*fog)|0, g=(cg*sp*(1-fog)+fogG*fog)|0, b=(cb*sp*(1-fog)+fogB*fog)|0;
        buf[y*W+x]=pack(r>255?255:r,g>255?255:g,b>255?255:b);
      }
    }
    var tint=S.tint, lights=S.def.lights;
    for(y=0;y<H;y++){
      var dyRow=y-horizon, isFloor=dyRow>0, rd=EYE_H*F/(isFloor?dyRow:-dyRow);
      if(rd>75) rd=75;
      var stepWX=rd*2*planeX/W, stepWY=rd*2*planeY/W;
      var stWX=px+rd*(dirX-planeX), stWY=py+rd*(dirY-planeY);
      var fog2=clamp((rd-2.0)/16,0,0.90), invFog=1-fog2;
      for(x=0;x<W;x++){
        var odd=isFloor?(y<botI[x]):(y>=topI[x]); if(odd) continue;
        var wx=stWX+stepWX*x, wy=stWY+stepWY*x;
        var gx=Math.floor(wx), gy=Math.floor(wy), r,g,b;
        if(isFloor){
          var alt=((gx+gy)&1)===0;
          r=alt?84:75; g=alt?96:87; b=alt?104:95;
          var fx=wx-gx, fy=wy-gy;
          if(fx<0.035||fx>0.965||fy<0.035||fy>0.965){ r*=0.68; g*=0.68; b*=0.68; }
          if(gx>=0&&gx<15&&gy>=0&&gy<11){ var idx=gy*15+gx, tw=tint.w[idx]; if(tw>0){ var k=0.42*tw; r=r*(1-k)+tint.r[idx]*k; g=g*(1-k)+tint.g[idx]*k; b=b*(1-k)+tint.b[idx]*k; } }
        } else {
          var seam=Math.abs(wx-Math.round(wx))<0.035||Math.abs(wy-Math.round(wy))<0.035;
          r=seam?15:26; g=seam?24:37; b=seam?31:45;
          for(var li=0;li<lights.length;li++){
            var L=lights[li]; if(Math.abs(wx-L.x)<=L.w*0.5&&Math.abs(wy-L.y)<=L.d*0.5){
              var lx=1-Math.abs(wx-L.x)/(L.w*0.5)*0.28, ly=1-Math.abs(wy-L.y)/(L.d*0.5)*0.25, lv=clamp(lx*ly,0.45,1);
              r=208*lv; g=234*lv; b=242*lv; break;
            }
          }
        }
        r=(r*invFog+fogR*fog2)|0; g=(g*invFog+fogG*fog2)|0; b=(b*invFog+fogB*fog2)|0;
        buf[y*W+x]=pack(r,g,b);
      }
    }
    ctx.putImageData(img,0,0);
    drawSprites(ctx,dirX,dirY,rightX,rightY,F,horizon);
  }
  function drawSprites(ctx,dirX,dirY,rightX,rightY,F,horizon){
    var W=S.W,H=S.H,p=S.session.p,zBuf=S.zBuf,list=[];
    for(var i=0;i<S.stations.length;i++){
      var st=S.stations[i], dx=st.x-p.x, dy=st.y-p.y, z=dx*dirX+dy*dirY;
      if(z<0.35) continue;
      var xc=dx*rightX+dy*rightY;
      var sw=st.w*F/z, sh=st.h*(WALL_H*0.5)*F/z, sx=W/2+xc/z*F, fy=horizon+EYE_H*F/z, left=sx-sw/2, top=fy-sh;
      if(left>W||left+sw<0||top>H||fy<0) continue;
      list.push({st:st,z:z,left:left,top:top,sw:sw,sh:sh});
    }
    list.sort(function(a,b){ return b.z-a.z; });
    for(var j=0;j<list.length;j++){
      var it=list[j], x0=Math.floor(it.left), x1=Math.ceil(it.left+it.sw);
      var runs=[], start=-1;
      for(var x=Math.max(0,x0);x<Math.min(W,x1);x++){
        var vis=it.z<zBuf[x]+0.05;
        if(vis&&start<0) start=x;
        if((!vis||x===Math.min(W,x1)-1)&&start>=0){ var end=vis?x+1:x; runs.push([start,end]); start=-1; }
      }
      if(!runs.length) continue;
      ctx.save(); ctx.beginPath(); for(var ri=0;ri<runs.length;ri++) ctx.rect(runs[ri][0],0,runs[ri][1]-runs[ri][0],H); ctx.clip();
      var fade=clamp(1-(it.z-3.8)/6.5,0.28,1); ctx.globalAlpha=fade;
      ctx.drawImage(it.st.sprite,it.left,it.top,it.sw,it.sh);
      ctx.restore();
    }
  }
  function updateTags(dirX,dirY,rightX,rightY,F,horizon){
    if(!els.tags) return;
    var W=S.W,H=S.H,p=S.session.p;
    for(var i=0;i<S.stations.length;i++){
      var st=S.stations[i], el=S.tags[st.id]; if(!el) continue;
      var dx=st.x-p.x, dy=st.y-p.y, z=dx*dirX+dy*dirY;
      if(z<0.45||z>6.2){ if(el.parentNode) el.remove(); continue; }
      var xc=dx*rightX+dy*rightY, sx=W/2+xc/z*F, dist=Math.sqrt(dx*dx+dy*dy);
      if(sx<-40||sx>W+40){ if(el.parentNode) el.remove(); continue; }
      if(!el.parentNode) els.tags.appendChild(el);
      var top=horizon+EYE_H*F/z-(st.h*(WALL_H*0.5)*F/z)-8;
      el.style.left=(sx/W*100)+'%'; el.style.top=clamp(top/H*100,5,88)+'%';
      el.className='fp-tag'+(S.target&&S.target.id===st.id?' near':'');
      var sp=el.querySelector('span'); if(sp) sp.textContent=dist.toFixed(1)+' m';
    }
  }
  function drawMap(){
    if(!S.mapCtx||!S.grid||!S.stations) return;
    var c=S.mapCtx, W=180, H=132, cell=10, ox=15, oy=11, p=S.session.p;
    c.clearRect(0,0,W,H);
    c.fillStyle='rgba(5,20,27,0.72)'; c.fillRect(0,0,W,H);
    for(var y=0;y<11;y++) for(var x=0;x<15;x++){
      var gx=ox+x*cell, gy=oy+y*cell;
      if(S.grid[y][x]){ c.fillStyle='rgba(84,126,140,0.85)'; c.fillRect(gx,gy,cell-1,cell-1); }
      else { var idx=y*15+x, tw=S.tint.w[idx]; c.fillStyle=tw>0?ART.css([S.tint.r[idx],S.tint.g[idx],S.tint.b[idx]],0.20+tw*0.14):'rgba(16,42,52,0.65)'; c.fillRect(gx,gy,cell-1,cell-1); }
    }
    for(var i=0;i<S.stations.length;i++){
      var st=S.stations[i], col=FD.zoneTints[i%FD.zoneTints.length];
      c.fillStyle=ART.css(col,0.95); c.beginPath(); c.arc(ox+st.x*cell,oy+st.y*cell,3.2,0,Math.PI*2); c.fill();
      if(S.session.done[st.id]){ c.strokeStyle='#9af0d4'; c.lineWidth=1.2; c.stroke(); }
    }
    var px=ox+p.x*cell, py=oy+p.y*cell, ang=p.ang;
    c.fillStyle=ART.css(FD.colors[S.subject].accent,0.22);
    c.beginPath(); c.moveTo(px,py); c.arc(px,py,30,ang-0.65,ang+0.65); c.closePath(); c.fill();
    c.fillStyle='#f4fbfa'; c.beginPath(); c.moveTo(px+Math.cos(ang)*5.5,py+Math.sin(ang)*5.5); c.lineTo(px+Math.cos(ang+2.5)*4,py+Math.sin(ang+2.5)*4); c.lineTo(px+Math.cos(ang-2.5)*4,py+Math.sin(ang-2.5)*4); c.closePath(); c.fill();
  }
  function zoneName(){
    var p=S.session.p, best=null, bd=2.6;
    for(var i=0;i<S.stations.length;i++){ var st=S.stations[i], d=Math.sqrt((st.x-p.x)*(st.x-p.x)+(st.y-p.y)*(st.y-p.y)); if(d<bd){ bd=d; best=st; } }
    return best?best.name:'实验区走道';
  }
  function updateHud(){
    if(!S.open||!S.session) return;
    if(els.subject) els.subject.textContent=FD.colors[S.subject].label;
    if(els.zone) els.zone.textContent=zoneName();
    if(els.done){ var zs=zoneDefs(), n=0; zs.forEach(function(z){ if(S.session.done[z.id]) n++; }); els.done.textContent='功能区探索 '+n+' / '+zs.length; }
    if(els.prompt){
      if(S.panelOpen){ els.prompt.className='fp-prompt'; }
      else if(S.target){ els.prompt.className='fp-prompt on'; els.prompt.innerHTML='<kbd>空格</kbd><span><b>'+S.target.name+'</b> · '+S.target.prompt+'</span>'; }
      else { els.prompt.className='fp-prompt idle'; els.prompt.innerHTML='<span>Q / E 转向 · WASD 移动 · Shift 加速 · 空格 操作 · H 说明</span>'; }
    }
    if(els.act){ els.act.disabled=!!(S.panelOpen||!S.target); }
    drawMap();
  }
  function update(dt){
    S.session=getSession(S.subject);
    updateMove(dt);
    S.target=findTarget();
    var p=S.session.p, v=worldHue(p);
    updateTags(v.dirX,v.dirY,v.rightX,v.rightY,S.F,S.H/2+p.pitch*S.H+p.bobPx);
    updateHud();
  }
  function frame(now){
    if(!S.open||!S.running) return;
    requestAnimationFrame(frame);
    var dt=Math.min(0.05,(now-S.last)/1000||0.016); S.last=now; S.frame++;
    if(!S.session) return;
    update(dt);
    render();
  }
  function start(){
    if(S.running||!S.open) return;
    S.running=true; S.last=performance.now();
    requestAnimationFrame(frame);
  }
  function stop(){ S.running=false; }
  function openFp(sub){
    if(!FD.subjects[sub]) sub='chem';
    if(S.open) closeFp(true);
    S.subject=sub;
    S.session=getSession(sub);
    ensureWorld(sub);
    if(window.FullLab&&window.FullLab.state&&window.FullLab.open){ try{ if(window.FullLab.state().subject!==sub) window.FullLab.switch(sub); }catch(e){} }
    if(!els.overlay) return;
    S.open=true; S.panelOpen=false; S.target=null; S.keys={}; S.moveX=0; S.moveY=0;
    els.overlay.setAttribute('data-subject',sub);
    els.overlay.classList.add('open'); els.overlay.setAttribute('aria-hidden','false');
    document.body.classList.add('fp-lock');
    buildPpe(); buildSwitch(); buildTags();
    resizeCanvas();
    if(els.map) S.mapCtx=els.map.getContext('2d');
    if(window.matchMedia&&window.matchMedia('(pointer:coarse)').matches) S.touch=true; else S.touch=false;
    els.overlay.classList.toggle('touch',S.touch);
    updateHud(); start();
    showToast('已进入 '+FD.colors[sub].label+' · 拖动转视角，WASD 走动，E 操作','ok');
  }
  function closeFp(silent){
    if(!S.open) return;
    if(window.FullLabFPBench) window.FullLabFPBench.close();
    if(STN.isOpen()) STN.close();
    S.open=false; S.panelOpen=false; stop();
    if(els.overlay){ els.overlay.classList.remove('open'); els.overlay.setAttribute('aria-hidden','true'); }
    document.body.classList.remove('fp-lock');
    S.keys={}; S.moveX=0; S.moveY=0; resetStick();
    if(!silent) showToast('已退出第一人称漫游','');
  }
  function switchSubject(sub){
    if(!FD.subjects[sub]||sub===S.subject) return;
    if(window.FullLabFPBench) window.FullLabFPBench.close();
    if(STN.isOpen()) STN.close();
    closeFp(true);
    openFp(sub);
  }
  function interact(){
    if(!S.open||S.panelOpen) return;
    if(S.target) openStation(S.target);
    else showToast('靠近并对准仪器后再操作（空格）','warn');
  }
  function bindPointer(){
    var wrap=els.wrap; if(!wrap) return;
    wrap.addEventListener('pointerdown',function(e){
      if(!S.open||S.panelOpen) return;
      if(e.target.closest&&e.target.closest('button,a,input,select,#fpStick')) return;
      if(e.pointerType==='mouse'&&e.button!==0) return;
      S.dragging={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),moved:false};
      try{ wrap.setPointerCapture(e.pointerId); }catch(err){}
    });
    wrap.addEventListener('pointermove',function(e){
      if(!S.dragging||S.dragging.id!==e.pointerId||S.panelOpen) return;
      var dx=e.clientX-S.dragging.x, dy=e.clientY-S.dragging.y;
      if(Math.abs(e.clientX-S.dragging.sx)+Math.abs(e.clientY-S.dragging.sy)>5) S.dragging.moved=true;
      S.session.p.ang+=dx*0.0042; S.session.p.pitch=clamp(S.session.p.pitch-dy*0.0013,-0.22,0.22);
      S.dragging.x=e.clientX; S.dragging.y=e.clientY;
    });
    function endPointer(e){
      if(!S.dragging||S.dragging.id!==e.pointerId) return;
      var d=S.dragging; S.dragging=null;
      if(!d.moved&&performance.now()-d.t<380) interact();
    }
    wrap.addEventListener('pointerup',endPointer);
    wrap.addEventListener('pointercancel',function(e){ if(S.dragging&&S.dragging.id===e.pointerId) S.dragging=null; });
    wrap.addEventListener('contextmenu',function(e){ e.preventDefault(); });
  }
  function resetStick(){ if(S.stick){ S.stick=null; if(els.knob) els.knob.style.transform='translate(-50%,-50%)'; } S.moveX=0; S.moveY=0; }
  function bindStick(){
    var stick=els.stick; if(!stick) return;
    function move(e){
      if(!S.stick) return;
      var r=stick.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2, max=r.width*0.34;
      var dx=e.clientX-cx, dy=e.clientY-cy, len=Math.sqrt(dx*dx+dy*dy); if(len>max){ dx=dx/len*max; dy=dy/len*max; }
      S.moveX=dx/max; S.moveY=dy/max;
      if(els.knob) els.knob.style.transform='translate(calc(-50% + '+dx.toFixed(1)+'px), calc(-50% + '+dy.toFixed(1)+'px))';
    }
    stick.addEventListener('pointerdown',function(e){ e.preventDefault(); S.stick=e.pointerId; try{ stick.setPointerCapture(e.pointerId); }catch(err){} move(e); });
    stick.addEventListener('pointermove',function(e){ if(S.stick===e.pointerId) move(e); });
    stick.addEventListener('pointerup',function(e){ if(S.stick===e.pointerId) resetStick(); });
    stick.addEventListener('pointercancel',function(e){ if(S.stick===e.pointerId) resetStick(); });
  }
  function bindKeys(){
    window.addEventListener('keydown',function(e){
      if(!S.open) return;
      if(e.key==='Escape'){ e.preventDefault(); if(STN.isOpen()) closePanel(); else closeFp(); return; }
      if(STN.isOpen()) return;
      if(e.code==='Space'){ e.preventDefault(); if(!e.repeat) interact(); return; }
      if(e.code==='KeyH'){ e.preventDefault(); if(els.helpBox) els.helpBox.hidden=!els.helpBox.hidden; return; }
      if(e.code==='KeyC'){ e.preventDefault(); autoPpe(); return; }
      if(e.code==='KeyM'){ e.preventDefault(); toggleMap(); return; }
      if(e.code==='Digit1'||e.code==='Digit2'||e.code==='Digit3'){
        e.preventDefault();
        var order=['chem','bio','phy'].filter(function(x){ return !!FD.subjects[x]; });
        var sub=order[parseInt(e.code.slice(5),10)-1];
        if(sub&&sub!==S.subject) switchSubject(sub);
        return;
      }
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].indexOf(e.code)>=0) e.preventDefault();
      S.keys[e.code]=true;
    });
    window.addEventListener('keyup',function(e){ if(S.keys[e.code]) delete S.keys[e.code]; });
    window.addEventListener('blur',function(){ S.keys={}; resetStick(); });
    document.addEventListener('visibilitychange',function(){ if(document.hidden){ S.keys={}; resetStick(); } });
  }
  function bindUi(){
    if(els.exit) els.exit.addEventListener('click',function(){ closeFp(); });
    if(els.help) els.help.addEventListener('click',function(){ if(els.helpBox) els.helpBox.hidden=!els.helpBox.hidden; });
    if(els.ppe) els.ppe.addEventListener('click',function(e){ var b=e.target.closest?e.target.closest('[data-ppe]'):null; if(b) togglePpe(b.getAttribute('data-ppe')); });
    if(els.switch) els.switch.addEventListener('click',function(e){ var b=e.target.closest?e.target.closest('[data-fp-sub]'):null; if(b) switchSubject(b.getAttribute('data-fp-sub')); });
    if(els.act) els.act.addEventListener('click',function(){ interact(); });
    if(els.panelClose) els.panelClose.addEventListener('click',function(){ closePanel(); });
    if(els.openBtn) els.openBtn.addEventListener('click',function(){ var cur='chem'; try{ if(window.FullLab&&window.FullLab.state()) cur=window.FullLab.state().subject; }catch(e){} openFp(cur); });
    if(els.to3d) els.to3d.addEventListener('click',function(){ var sub=S.subject; closeFp(true); if(window.FullLabFP3D) window.FullLabFP3D.open(sub); else location.href='全真实验室.html#'+sub; });
    window.addEventListener('resize',function(){ if(S.open) resizeCanvas(); });
    window.addEventListener('hashchange',function(){ if(!S.open) return; var h=(location.hash||'').replace(/^#/,''); if(FD.subjects[h]&&h!==S.subject) switchSubject(h); });
  }
  function init(){
    els={overlay:$('#fpOverlay'),wrap:$('#fpWrap'),canvas:$('#fpCanvas'),tags:$('#fpTags'),subject:$('#fpSubject'),switch:$('#fpSwitch'),zone:$('#fpZone'),help:$('#fpHelp'),exit:$('#fpExit'),ppe:$('#fpPpe'),done:$('#fpDone'),prompt:$('#fpPrompt'),map:$('#fpMap'),helpBox:$('#fpHelpBox'),toast:$('#fpToast'),stick:$('#fpStick'),knob:$('#fpKnob'),act:$('#fpAct'),panel:$('#fpPanel'),panelClose:$('#fpPanelClose'),openBtn:$('#flFpOpen'),to3d:$('#fp3D')};
    bindUi(); bindKeys(); bindPointer(); bindStick();
  }
  window.FullLabFP={
    version:FD.version,
    open:openFp, close:closeFp, switch:switchSubject, interact:interact,
    openStation:function(id){ if(!S.open||!S.stations) return false; for(var i=0;i<S.stations.length;i++) if(S.stations[i].id===id){ openStation(S.stations[i]); return true; } return false; },
    state:function(){ var s=S.session||getSession(S.subject); return {open:S.open,subject:S.subject,x:s.p.x,y:s.p.y,ang:s.p.ang,pitch:s.p.pitch,zone:zoneName(),target:S.target?S.target.id:null,done:Object.keys(s.done),memory:s.memory,helpOpen:!!(els.helpBox&&!els.helpBox.hidden),mapHidden:!!(els.overlay&&els.overlay.classList.contains('fp-map-off'))}; }
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();