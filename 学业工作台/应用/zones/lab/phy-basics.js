(function(){
  'use strict';
  var T=window.LabTools||{};
  var $=T.$||function(s,r){return (r||document).querySelector(s)};
  var $$=T.$$||function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var downloadCsv=T.downloadCsv, fitCanvas=T.fitCanvas, setFlow=T.setFlow;
  var LabNotebook=window.LabNotebook;
  if(document.getElementById('view-phy')){
  
    var G=10, L=3.2;
    var phy={
      theta:25, mu:0.15, mass:1, t:0, x:0, v:0, running:false, finished:false,
      last:0, nextRecord:0, rows:[]
    };
    var phyCanvas=$('#phyCanvas'), phyCtx=phyCanvas.getContext('2d');
    function phyAccel(){
      var th=phy.theta*Math.PI/180;
      var drive=G*Math.sin(th), friction=phy.mu*G*Math.cos(th);
      return drive>friction ? drive-friction : 0;
    }
    function phyStuck(){ return phyAccel()<=0 && phy.v<=0; }
    function updatePhyUI(){
      var a=phyAccel(), th=phy.theta*Math.PI/180, E=window.LabExact, iv=(window.DemoInteract&&window.DemoInteract.inclineVals)?window.DemoInteract.inclineVals({theta:phy.theta,mu:phy.mu}):null;
      $('#lbl-angle').textContent=phy.theta+'°';
      $('#lbl-mu').textContent=E?E.fracOf(phy.mu):phy.mu.toFixed(2);
      $('#lbl-mass').textContent=phy.mass.toFixed(1);
      $('#m-a').textContent=iv?iv.aStr:a.toFixed(2);
      $('#m-v').textContent=phy.v.toFixed(2);
      $('#m-x').textContent=phy.x.toFixed(2);
      $('#m-t').textContent=phy.t.toFixed(2);
      $('#phyFormula').textContent=iv?('a = g(sinθ − μcosθ) = '+iv.aStr+(iv.zero?'':' m·s⁻²')):'a = g(sinθ − μcosθ) = 10 × (sin'+phy.theta+'° − '+phy.mu.toFixed(2)+' × cos'+phy.theta+'°) = '+a.toFixed(2)+' m·s⁻²';
      var stuck=phyStuck();
      $('#phyState').textContent=phy.finished?'已到终点':(phy.running?'运动中':(stuck?'静止（静摩擦平衡）':'待开始'));
      $('#phyFric').textContent=stuck?'静摩擦力平衡重力沿斜面分量':(iv?('滑动摩擦力 f = μmg cosθ = '+iv.fStr+' N'):'滑动摩擦力 f = μmg cosθ = '+(phy.mu*phy.mass*G*Math.cos(th)).toFixed(2)+' N');
      $('#phyStart').textContent=phy.running?'暂停':(phy.finished?'重新开始':'开始');
      var html=phy.rows.length?phy.rows.map(function(r){return '<tr><td>'+r.t.toFixed(2)+'</td><td>'+r.v.toFixed(2)+'</td><td>'+r.x.toFixed(2)+'</td></tr>'}).join(''):'<tr><td colspan="3" class="note">点击“开始”后自动记录</td></tr>';
      $('#phyRows').innerHTML=html;
      updatePhyFlow();
      drawPhyTape();
      drawPhyGraph();
    }
    function updatePhyFlow(){
      var active=phy.rows.length>=2?4:(phy.running||phy.rows.length?3:1);
      setFlow('phyFlow', active, active);
    }
    function drawPhyTape(){
      if(!$('#view-phy').classList.contains('on')) return;
      var cv=$('#phyTape'); if(!cv) return;
      var size=fitCanvas(cv); if(!size.w||!size.h) return;
      var w=size.w,h=size.h,ctx=cv.getContext('2d');
      ctx.clearRect(0,0,w,h);
      var a=phyAccel(), x0=30, tapeW=w-60, cy=h/2+4;
      ctx.fillStyle='#131c27'; ctx.strokeStyle='#2a3644'; ctx.lineWidth=1;
      roundRect(ctx,x0-10,cy-18,tapeW+20,36,6); ctx.fill(); ctx.stroke();
      if(phy.t<=0 || a<=0){
        ctx.fillStyle='#4a5e75'; ctx.fillRect(x0,cy-1,tapeW,2);
        var msg=a<=0?'tanθ ≤ μ：小车不会下滑，纸带上不会产生点迹':'点击“开始”释放小车，打点计时器每 0.1 s 打一点';
        ctx.fillStyle='#8b9bb0'; ctx.font=(w<430?'11px':'12px')+' "Microsoft YaHei"';
        if(ctx.measureText(msg).width>tapeW-4) msg=a<=0?'tanθ ≤ μ：纸带无点迹':'点击“开始”释放小车（每 0.1 s 打一点）';
        ctx.fillText(msg,x0,cy+30);
        $('#phyTapeInfo').textContent='纸带未开始';
        return;
      }
      var n=Math.min(46,Math.floor(phy.t/0.1)+1);
      var tmax=Math.max(0.5,phy.t);
      var xmax=0.5*a*tmax*tmax;
      var scale=tapeW/Math.max(xmax,0.02);
      ctx.fillStyle='#4a5e75'; ctx.fillRect(x0,cy-1,tapeW,2);
      for(var i=0;i<n;i++){
        var t=i*0.1, px=x0+0.5*a*t*t*scale;
        if(px>w-26) break;
        ctx.fillStyle=i===n-1?'#e0a84f':'#9fd8ff';
        ctx.beginPath(); ctx.arc(px,cy,2.2,0,Math.PI*2); ctx.fill();
      }
      ctx.fillStyle='#8b9bb0'; ctx.font='11px "Microsoft YaHei"';
      ctx.fillText('起点',x0-8,cy+28);
      $('#phyTapeInfo').textContent='已打点 '+n+' 个 · 相邻点距逐渐增大';
    }
    function phyFit(){
      var n=phy.rows.length;
      if(n<2) return null;
      var sx=0,sy=0,sxx=0,sxy=0,syy=0;
      phy.rows.forEach(function(r){sx+=r.t;sy+=r.v;sxx+=r.t*r.t;sxy+=r.t*r.v;syy+=r.v*r.v});
      var den=n*sxx-sx*sx;
      if(Math.abs(den)<1e-9) return null;
      var a=(n*sxy-sx*sy)/den, b=(sy-a*sx)/n;
      var ssTot=0,ssRes=0;
      phy.rows.forEach(function(r){var m=sy/n, f=a*r.t+b; ssTot+=(r.v-m)*(r.v-m); ssRes+=(r.v-f)*(r.v-f)});
      return {a:a,b:b,r2:ssTot>1e-12?1-ssRes/ssTot:1};
    }
    function drawPhyGraph(){
      if(!$('#view-phy').classList.contains('on')) return;
      var cv=$('#phyGraph'), size=fitCanvas(cv);
      if(!size.w || !size.h) return;
      var w=size.w,h=size.h,ctx=cv.getContext('2d');
      ctx.clearRect(0,0,w,h);
      var pl=42,pr=14,pt=14,pb=28, gw=w-pl-pr, gh=h-pt-pb;
      var fit=phyFit();
      var tmax=phy.rows.length?Math.max(1,phy.rows[phy.rows.length-1].t*1.08):1;
      var vmax=phy.rows.length?Math.max(0.5,Math.max.apply(null,phy.rows.map(function(r){return r.v}))*1.15):1;
      ctx.strokeStyle='rgba(139,155,176,.18)'; ctx.lineWidth=1;
      for(var i=0;i<=4;i++){
        var gy=pt+gh*i/4;
        ctx.beginPath(); ctx.moveTo(pl,gy); ctx.lineTo(w-pr,gy); ctx.stroke();
        ctx.fillStyle='#8b9bb0'; ctx.font='11px Consolas,monospace';
        ctx.fillText((vmax*(4-i)/4).toFixed(2), 6, gy+4);
      }
      ctx.strokeStyle='#3a4d64'; ctx.strokeRect(pl,pt,gw,gh);
      ctx.fillStyle='#8b9bb0'; ctx.font='11px "Microsoft YaHei"';
      ctx.fillText('v / (m·s⁻¹)', pl, 10);
      ctx.fillText('t / s', w-pr-30, h-8);
      if(!phy.rows.length){
        ctx.fillStyle='#8b9bb0'; ctx.font='12px "Microsoft YaHei"';
        ctx.fillText('点击“开始”后自动绘制 v-t 图像', pl+14, pt+gh/2);
        $('#phyFit').textContent='至少记录 2 个点后显示线性拟合结果。';
        return;
      }
      function X(t){return pl+t/tmax*gw}
      function Y(v){return pt+gh-v/vmax*gh}
      ctx.strokeStyle='#4f9cf9'; ctx.lineWidth=1.8; ctx.beginPath();
      phy.rows.forEach(function(r,i){if(i===0) ctx.moveTo(X(r.t),Y(r.v)); else ctx.lineTo(X(r.t),Y(r.v));});
      ctx.stroke();
      ctx.fillStyle='#4f9cf9';
      phy.rows.forEach(function(r){ctx.beginPath();ctx.arc(X(r.t),Y(r.v),2.6,0,Math.PI*2);ctx.fill();});
      if(fit){
        ctx.strokeStyle='rgba(224,168,79,.85)'; ctx.lineWidth=1.2; ctx.setLineDash([4,3]);
        ctx.beginPath(); ctx.moveTo(X(phy.rows[0].t),Y(fit.a*phy.rows[0].t+fit.b));
        var last=phy.rows[phy.rows.length-1];
        ctx.lineTo(X(last.t),Y(fit.a*last.t+fit.b)); ctx.stroke(); ctx.setLineDash([]);
        $('#phyFit').textContent='拟合：v = '+fit.a.toFixed(2)+' t + '+fit.b.toFixed(2)+'，a ≈ '+fit.a.toFixed(2)+' m·s⁻²；理论 a = '+phyAccel().toFixed(2)+' m·s⁻²；R² = '+fit.r2.toFixed(4)+'。';
        var thc=phy.theta*Math.PI/180, ath=phyAccel();
        var fnet=phy.mass*G*(Math.sin(thc)-phy.mu*Math.cos(thc));
        var err=ath>0.001?Math.abs(fit.a-ath)/ath*100:0;
        if(ath>0.001){
          $('#phyConclusion').textContent='合外力 F合 = mg(sinθ − μcosθ) = '+fnet.toFixed(2)+' N；v-t 图像斜率得 a ≈ '+fit.a.toFixed(2)+' m·s⁻²，与理论值 '+ath.toFixed(2)+' m·s⁻² 的相对偏差为 '+err.toFixed(2)+'%。改变质量 m 时 a 不变，说明 a 由倾角 θ 与动摩擦因数 μ 决定。';
        } else {
          $('#phyConclusion').textContent='tanθ ≤ μ，重力沿斜面的分力不超过最大静摩擦力，小车保持静止，纸带上没有点迹；增大倾角或减小动摩擦因数后重试。';
        }
      } else {
        $('#phyFit').textContent='至少记录 2 个点后显示线性拟合结果。';
        $('#phyConclusion').textContent=phy.rows.length?'继续采集数据：至少记录 2 个点后生成线性拟合与结论。':'开始采集并记录至少 2 个点后生成结论。';
      }
    }
    function drawPhy(){
      var size=fitCanvas(phyCanvas), w=size.w, h=size.h, ctx=phyCtx;
      if(!w || !h) return;
      ctx.clearRect(0,0,w,h);
      var th=phy.theta*Math.PI/180;
      var left=54, right=w-42, top=104, bottom=h-46;
      var baseW=right-left, baseH=bottom-top;
      var slopeLen=Math.min(baseW, baseH/Math.max(.36,Math.sin(th)));
      var x0=left+16, y0=bottom-8;
      var x1=x0+Math.cos(th)*slopeLen, y1=y0-Math.sin(th)*slopeLen;
      var x2=x0+Math.cos(th)*slopeLen, y2=y0;
      var ux=Math.cos(th), uy=-Math.sin(th);
      
      ctx.strokeStyle='rgba(139,155,176,.06)'; ctx.lineWidth=1;
      for(var gx=0;gx<w;gx+=40){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,h);ctx.stroke()}
      for(var gy=0;gy<h;gy+=40){ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(w,gy);ctx.stroke()}
      
      ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.lineTo(x2,y2); ctx.closePath();
      var grad=ctx.createLinearGradient(x0,y0,x1,y1);
      grad.addColorStop(0,'rgba(63,182,168,.16)'); grad.addColorStop(1,'rgba(79,156,249,.08)');
      ctx.fillStyle=grad; ctx.fill();
      ctx.strokeStyle='#3a4d64'; ctx.lineWidth=2; ctx.stroke();
      ctx.strokeStyle='#7b96b3'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke();
      
      ctx.strokeStyle='#2a3644'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(left-10,bottom-8); ctx.lineTo(right+8,bottom-8); ctx.stroke();
      
      var tmrW=82, tmrH=34;
      var tmx=Math.min(w-tmrW-8, Math.max(left, x1-tmrW/2+24)), tmy=Math.max(4, y1-88);
      ctx.strokeStyle='#7b96b3'; ctx.lineWidth=5; ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(Math.min(w-8,x1+86),y1); ctx.stroke();
      ctx.strokeStyle='#8cc4ff'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(tmx+tmrW-12,tmy+tmrH); ctx.lineTo(tmx+tmrW-12,y1); ctx.stroke();
      ctx.fillStyle='#15212d'; ctx.strokeStyle='#8cc4ff'; ctx.lineWidth=1.6;
      roundRect(ctx,tmx,tmy,tmrW,tmrH,6); ctx.fill(); ctx.stroke();
      ctx.fillStyle='#dbe6f1'; ctx.font='10px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText('打点计时器', tmx+tmrW/2, tmy+14);
      ctx.fillStyle='#9ab2bc'; ctx.font='9px Consolas,monospace';
      ctx.fillText('4~6 V 交流', tmx+tmrW/2, tmy+27);
      ctx.textAlign='left';
      ctx.fillStyle='#8b9bb0'; ctx.font='11px "Microsoft YaHei"';
      ctx.fillText('长木板', x0+(x1-x0)*0.38, y0-(y0-y1)*0.38-10);
      
      ctx.strokeStyle='rgba(224,168,79,.8)'; ctx.beginPath(); ctx.arc(x0,y0,46,-th,0); ctx.stroke();
      ctx.fillStyle='#e0a84f'; ctx.font='12px Consolas,monospace'; ctx.fillText(phy.theta+'°',x0+52,y0-12);
      
      var frac=Math.min(1,phy.x/L);
      var px=x1+(x0-x1)*frac, py=y1+(y0-y1)*frac;
      var bw=44,bh=28;
      var cx=px-Math.sin(th)*bh/2, cy=py-Math.cos(th)*bh/2;
      var pcv=$('#phyCanvas'); if(pcv){ pcv.dataset.cart=(cx/w).toFixed(3)+','+(cy/h).toFixed(3); pcv.dataset.timer=[tmx/w,tmy/h,(tmx+tmrW)/w,(tmy+tmrH)/h].map(function(v){return v.toFixed(3)}).join(','); }
      var tapeX=cx+ux*(bw/2+2), tapeY=cy+uy*(bw/2+2);
      ctx.strokeStyle='#d9c89b'; ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(tmx+4,tmy+tmrH-7); ctx.lineTo(tapeX,tapeY); ctx.stroke();
      var dotN=Math.min(18,Math.floor(phy.t/0.1)+1);
      for(var di=0;di<dotN;di++){
        var dotFrac=Math.min(1,di/17*0.92+0.04);
        ctx.fillStyle=di===dotN-1&&phy.t>0?'#e0a84f':'#1a2430';
        ctx.beginPath(); ctx.arc(tmx+4+(tapeX-tmx-4)*dotFrac,tmy+tmrH-7+(tapeY-tmy-tmrH+7)*dotFrac,1.8,0,Math.PI*2); ctx.fill();
      }
      ctx.save(); ctx.translate(cx,cy); ctx.rotate(-th);
      ctx.fillStyle='rgba(0,0,0,.25)'; roundRect(ctx,-bw/2+2,-bh/2+3,bw,bh,6); ctx.fill();
      ctx.fillStyle='#2a6fb7'; ctx.strokeStyle='#8cc4ff'; ctx.lineWidth=1.6;
      roundRect(ctx,-bw/2,-bh/2,bw,bh,6); ctx.fill(); ctx.stroke();
      ctx.fillStyle='#9fd8ff'; ctx.beginPath(); ctx.arc(-bw/2+9,bh/2+3,5,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(bw/2-9,bh/2+3,5,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#eaf5ff'; ctx.font='bold 12px Consolas,monospace'; ctx.fillText('m',-4,4);
      ctx.restore();
      
      var nx=-Math.sin(th), ny=-Math.cos(th);
      function arrow(x,y,dx,dy,color,label){
        var len=Math.hypot(dx,dy); if(len<2) return;
        ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=2;
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+dx,y+dy); ctx.stroke();
        var ang=Math.atan2(dy,dx);
        ctx.beginPath(); ctx.moveTo(x+dx,y+dy); ctx.lineTo(x+dx-9*Math.cos(ang-.5),y+dy-9*Math.sin(ang-.5)); ctx.lineTo(x+dx-9*Math.cos(ang+.5),y+dy-9*Math.sin(ang+.5)); ctx.closePath(); ctx.fill();
        if(label){ctx.font='12px "Microsoft YaHei"'; ctx.fillText(label,x+dx+5,y+dy+4)}
      }
      var scale=Math.min(70,26+phy.mass*14);
      arrow(cx,cy,0,scale*0.9,'#4f9cf9','G');
      arrow(cx,cy,nx*scale*0.75,ny*scale*0.55,'#4ecb8f','N');
      var stuck=phyStuck();
      if(!stuck) arrow(cx,cy,ux*scale*0.55,uy*scale*0.55,'#e0a84f','f');
      if(phy.v>0.05) arrow(cx,cy,-ux*Math.min(90,phy.v*22),-uy*Math.min(90,phy.v*22),'#a78bfa','v');
      
      ctx.fillStyle='#8b9bb0'; ctx.font='12px "Microsoft YaHei"';
      ctx.fillText('起点',x1-34,y1-10);
      ctx.fillText('终点',x0-30,y0+16);
      ctx.fillStyle='#e6edf3'; ctx.font='13px Consolas,monospace';
      ctx.fillText('x = '+phy.x.toFixed(2)+' / '+L.toFixed(1)+' m',left+12,30);
      
      if(stuck && !phy.finished){
        ctx.fillStyle='#e0a84f'; ctx.font='13px "Microsoft YaHei"';
        ctx.fillText('tanθ ≤ μ：静摩擦足以平衡，滑块保持静止',left+12,h-16);
      }
    }
    function roundRect(ctx,x,y,w,h,r){
      ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
    }
    function phyStep(ts){
      if(!phy.running) return;
      if(!phy.last) phy.last=ts;
      var dt=Math.min(.05,(ts-phy.last)/1000); phy.last=ts;
      var a=phyAccel();
      if(a<=0 && phy.v<=0){ phy.running=false; updatePhyUI(); drawPhy(); return; }
      phy.v+=a*dt; phy.x+=phy.v*dt; phy.t+=dt;
      while(phy.t>=phy.nextRecord){
        phy.rows.push({t:phy.t,v:phy.v,x:Math.min(L,phy.x)});
        phy.nextRecord+=0.5;
        if(phy.rows.length>14) phy.rows.shift();
      }
      if(phy.x>=L){ phy.x=L; phy.finished=true; phy.running=false; phy.rows.push({t:phy.t,v:phy.v,x:L}); }
      updatePhyUI(); drawPhy();
      if(phy.running) requestAnimationFrame(phyStep);
    }
    function phyToggle(){
      if(phy.finished){ phyReset(); return; }
      if(phy.running){ phy.running=false; updatePhyUI(); return; }
      if(phyStuck()){ updatePhyUI(); drawPhy(); return; }
      phy.running=true; phy.last=0; updatePhyUI(); requestAnimationFrame(phyStep);
    }
    function phyReset(){
      phy.t=0; phy.x=0; phy.v=0; phy.running=false; phy.finished=false; phy.nextRecord=0; phy.rows=[]; phy.last=0;
      updatePhyUI(); drawPhy();
    }
    function phyResetAll(){
      phy.theta=25; phy.mu=0.15; phy.mass=1;
      if($('#angle')) $('#angle').value='25';
      if($('#mu')) $('#mu').value='0.15';
      if($('#mass')) $('#mass').value='1';
      phyReset();
    }
    $('#phyStart').addEventListener('click',phyToggle);
    $('#phyReset').addEventListener('click',phyResetAll);
    $('#phyCsv').addEventListener('click',function(){
      if(!phy.rows.length){ $('#phyFit').textContent='暂无数据：先点击“开始”记录至少一个点。'; return; }
      var lines=['t/s,v/(m·s^-1),x/m'];
      phy.rows.forEach(function(r){lines.push(r.t.toFixed(3)+','+r.v.toFixed(3)+','+r.x.toFixed(3))});
      downloadCsv('斜面小车-v-t数据.csv',lines);
    });
    ['angle','mu','mass'].forEach(function(id){
      var el=$('#'+id);
      el.addEventListener('input',function(){
        phy[id==='angle'?'theta':id]=parseFloat(el.value);
        phyReset();
      });
    });
    ['phyCanvas','phyTape','phyGraph'].forEach(function(id){
      var cvs=$('#'+id); if(!cvs) return;
      cvs.tabIndex=0;
      cvs.setAttribute('aria-label',(cvs.getAttribute('aria-label')||'斜面小车')+'；按左右方向键微调斜面倾角 θ');
      cvs.addEventListener('keydown',function(e){
        if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft') return;
        var inp=$('#angle'); if(!inp) return;
        e.preventDefault();
        var step=parseFloat(inp.step)||1;
        var v=Math.max(parseFloat(inp.min),Math.min(parseFloat(inp.max),parseFloat(inp.value)+(e.key==='ArrowRight'?step:-step)));
        inp.value=String(v); inp.dispatchEvent(new Event('input',{bubbles:true}));
      });
    });
    window.addEventListener('resize',function(){
      if($('#view-phy').classList.contains('on')){ drawPhy(); drawPhyGraph(); drawPhyTape(); drawSpring(); drawSpringGraph(); }
      if($('#view-model') && $('#view-model').classList.contains('on')) drawModel();
    });
  
    
    var springs=[{name:'A · 较软',k:12},{name:'B · 较硬',k:22}];
    var spring={idx:0,zeroed:false,n:0,rows:[],msg:'先点击“校零”确定弹簧原长，再逐次加挂钩码并记录数据。'};
    var spCanvas=$('#springCanvas'), spCtx=spCanvas.getContext('2d');
    function springF(){ return spring.n*0.05*G; }
    function springXcm(){ return spring.zeroed ? springF()/springs[spring.idx].k*100 : 0; }
    function updateSpringFlow(){
      var active=spring.rows.length>=2?4:(spring.rows.length===1?3:(spring.zeroed?2:1));
      setFlow('springFlow', active, active);
    }
    function springFit(){
      var n=spring.rows.length; if(n<2) return null;
      var sx=0,sy=0,sxx=0,sxy=0,syy=0;
      spring.rows.forEach(function(r){sx+=r.x;sy+=r.F;sxx+=r.x*r.x;sxy+=r.x*r.F;syy+=r.F*r.F});
      var den=n*sxx-sx*sx; if(Math.abs(den)<1e-9) return null;
      var s=(n*sxy-sx*sy)/den, b=(sy-s*sx)/n;
      var ssTot=0,ssRes=0;
      spring.rows.forEach(function(r){var m=sy/n, f=s*r.x+b; ssTot+=(r.F-m)*(r.F-m); ssRes+=(r.F-f)*(r.F-f)});
      return {s:s,b:b,r2:ssTot>1e-12?1-ssRes/ssTot:1,k:s*100};
    }
    function drawSpring(){
      if(!$('#view-phy').classList.contains('on')) return;
      if($('#phy-spring').style.display==='none') return;
      var size=fitCanvas(spCanvas), w=size.w, h=size.h, ctx=spCtx;
      if(!w||!h) return;
      ctx.clearRect(0,0,w,h);
      var tableY=h-34, standX=Math.max(128,w*0.28);
      ctx.strokeStyle='rgba(139,155,176,.08)'; ctx.lineWidth=1;
      for(var gx=0;gx<w;gx+=36){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,h);ctx.stroke()}
      for(var gy=0;gy<h;gy+=36){ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(w,gy);ctx.stroke()}
      
      ctx.strokeStyle='#2a3644'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(24,tableY); ctx.lineTo(w-24,tableY); ctx.stroke();
      ctx.fillStyle='#2a3644'; roundRect(ctx,standX-52,tableY-10,104,10,3); ctx.fill();
      ctx.strokeStyle='#8b9bb0'; ctx.lineWidth=5; ctx.beginPath(); ctx.moveTo(standX,tableY-10); ctx.lineTo(standX,44); ctx.stroke();
      ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(standX,72); ctx.lineTo(standX+22,72); ctx.stroke();
      ctx.fillStyle='#8b9bb0'; ctx.font='12px "Microsoft YaHei"'; ctx.fillText('铁架台',standX-44,tableY+20);
      
      var natural=86, top=64, stretchPx=springXcm()*9;
      var sTop=top+16, sBot=sTop+natural+stretchPx;
      ctx.strokeStyle='#9fd8ff'; ctx.lineWidth=2.4; ctx.beginPath();
      ctx.moveTo(standX,sTop);
      var coils=16, stepY=(natural+stretchPx)/coils;
      for(var i=1;i<=coils;i++){ ctx.lineTo(standX+(i%2?12:-12), sTop+i*stepY-stepY/2); ctx.lineTo(standX, sTop+i*stepY); }
      ctx.stroke();
      
      var originY=sTop+natural;
      ctx.strokeStyle='rgba(224,168,79,.55)'; ctx.setLineDash([4,4]); ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(standX-34,originY); ctx.lineTo(standX+96,originY); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle='#e0a84f'; ctx.beginPath(); ctx.moveTo(standX,sBot); ctx.lineTo(standX+12,sBot-5); ctx.lineTo(standX+12,sBot+5); ctx.closePath(); ctx.fill();
      ctx.fillStyle='#8b9bb0'; ctx.font='11px "Microsoft YaHei"';
      ctx.fillText('原长位置 x=0',standX+16,originY-6);
      
      var rulerX=standX+102, rulerTop=originY-22, rulerH=244;
      ctx.fillStyle='rgba(16,23,32,.9)'; ctx.strokeStyle='#9fd8ff'; ctx.lineWidth=1.4;
      roundRect(ctx,rulerX,rulerTop,30,rulerH,4); ctx.fill(); ctx.stroke();
      ctx.font='10px Consolas,monospace';
      for(var cm=0;cm<=25;cm++){
        var yy=originY+cm*9; if(yy>rulerTop+rulerH-4) break;
        var major=cm%5===0;
        ctx.strokeStyle='#9fd8ff'; ctx.lineWidth=major?1.4:1;
        ctx.beginPath(); ctx.moveTo(rulerX,yy); ctx.lineTo(rulerX+(major?14:8),yy); ctx.stroke();
        if(major){ ctx.fillStyle='#8b9bb0'; ctx.fillText(String(cm),rulerX+16,yy+3.5); }
      }
      
      var hx=standX, hangTop=sBot;
      ctx.strokeStyle='#c3d2e2'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(hx,hangTop); ctx.lineTo(hx,hangTop+12); ctx.stroke();
      for(var k=0;k<spring.n;k++){
        var wy=hangTop+12+k*17;
        ctx.fillStyle='#3a4b60'; ctx.strokeStyle='#e0a84f'; ctx.lineWidth=1.4;
        roundRect(ctx,hx-24,wy,48,14,3); ctx.fill(); ctx.stroke();
        ctx.fillStyle='#f5d7a5'; ctx.font='10px Consolas,monospace'; ctx.fillText('50 g',hx-13,wy+10.5);
      }
      if(spring.n===0){
        ctx.fillStyle='#4a5e75'; ctx.font='12px "Microsoft YaHei"'; ctx.fillText('未挂钩码',hx-26,hangTop+30);
      }
      
      ctx.fillStyle='#e6edf3'; ctx.font='13px "Microsoft YaHei"';
      ctx.fillText('探究弹簧伸长与弹力关系 · '+springs[spring.idx].name,24,26);
      ctx.fillStyle='#8b9bb0'; ctx.font='12px "Microsoft YaHei"';
      ctx.fillText(spring.zeroed?('当前伸长 x = '+springXcm().toFixed(1)+' cm'):'尚未校零',24,46);
    }
    function drawSpringGraph(){
      if(!$('#view-phy').classList.contains('on')) return;
      if($('#phy-spring').style.display==='none') return;
      var cv=$('#spGraph'), size=fitCanvas(cv);
      if(!size.w||!size.h) return;
      var w=size.w,h=size.h,ctx=cv.getContext('2d');
      ctx.clearRect(0,0,w,h);
      var pl=42,pr=14,pt=14,pb=28,gw=w-pl-pr,gh=h-pt-pb,fit=springFit();
      var xmax=spring.rows.length?Math.max(1,Math.max.apply(null,spring.rows.map(function(r){return r.x}))*1.25):20;
      var fmax=spring.rows.length?Math.max(0.2,Math.max.apply(null,spring.rows.map(function(r){return r.F}))*1.25):2;
      ctx.strokeStyle='rgba(139,155,176,.18)'; ctx.lineWidth=1;
      for(var i=0;i<=4;i++){
        var gy=pt+gh*i/4;
        ctx.beginPath(); ctx.moveTo(pl,gy); ctx.lineTo(w-pr,gy); ctx.stroke();
        ctx.fillStyle='#8b9bb0'; ctx.font='11px Consolas,monospace';
        ctx.fillText((fmax*(4-i)/4).toFixed(2),6,gy+4);
      }
      ctx.strokeStyle='#3a4d64'; ctx.strokeRect(pl,pt,gw,gh);
      ctx.fillStyle='#8b9bb0'; ctx.font='11px "Microsoft YaHei"';
      ctx.fillText('F / N',pl,10); ctx.fillText('x / cm',w-pr-32,h-8);
      if(!spring.rows.length){
        ctx.fillStyle='#8b9bb0'; ctx.font='12px "Microsoft YaHei"';
        ctx.fillText('记录至少 1 组数据后绘制 F-x 图像',pl+12,pt+gh/2);
        $('#spFit').textContent='记录至少 2 组数据后显示拟合结果。';
        return;
      }
      function X(x){return pl+x/xmax*gw}
      function Y(f){return pt+gh-f/fmax*gh}
      ctx.fillStyle='#4ecb8f';
      spring.rows.forEach(function(r){ctx.beginPath();ctx.arc(X(r.x),Y(r.F),3.2,0,Math.PI*2);ctx.fill();});
      if(fit){
        ctx.strokeStyle='rgba(224,168,79,.9)'; ctx.lineWidth=1.4; ctx.setLineDash([4,3]);
        ctx.beginPath(); ctx.moveTo(X(0),Y(fit.b)); ctx.lineTo(X(xmax),Y(fit.s*xmax+fit.b)); ctx.stroke(); ctx.setLineDash([]);
        $('#spFit').textContent='拟合：F = '+fit.s.toFixed(3)+' x + '+fit.b.toFixed(3)+'（x 以 cm 计），劲度系数 k ≈ '+fit.k.toFixed(1)+' N/m；R² = '+fit.r2.toFixed(4)+'。';
      } else {
        $('#spFit').textContent='继续增加不同钩码数并记录至少 2 组数据，才能拟合劲度系数 k。';
      }
    }
    function renderSpring(){
      var sp=springs[spring.idx], F=springF(), x=springXcm(), fit=springFit();
      $('#lbl-sp-spring').textContent=sp.name;
      $('#sp-m').textContent=(spring.n*50)+' g';
      $('#sp-f').textContent=F.toFixed(2)+' N';
      $('#sp-x').textContent=x.toFixed(1)+' cm';
      $('#sp-k').textContent=fit?fit.k.toFixed(1)+' N/m':'—';
      $('#sp-state').textContent=!spring.zeroed?'待校零':(spring.rows.length>=2?'数据可拟合':(spring.n>0?'钩码已挂':(spring.rows.length?'已记录 1 组':'已校零')));
      $('#sp-formula').textContent='F = mg = '+F.toFixed(2)+' N；x = '+x.toFixed(1)+' cm（k = '+sp.k+' N/m 的模型弹簧）';
      $('#spHint').textContent=spring.msg;
      $('#spRows').innerHTML=spring.rows.length?spring.rows.map(function(r){
        return '<tr><td>'+r.n+'</td><td>'+r.m+'</td><td>'+r.F.toFixed(2)+'</td><td>'+r.x.toFixed(1)+'</td></tr>';
      }).join(''):'<tr><td colspan="4" class="note">校零后加挂钩码并点击“记录数据”</td></tr>';
      updateSpringFlow(); drawSpring(); drawSpringGraph();
    }
    $('#spZero').addEventListener('click',function(){
      spring.zeroed=true; spring.n=0; spring.msg='已校零：此时指针位置记为 x=0；逐次加挂 50 g 钩码并记录指针位置。'; renderSpring();
    });
    $('#spAdd').addEventListener('click',function(){
      if(!spring.zeroed){ spring.msg='请先点击“校零”确定弹簧原长，再挂钩码。'; renderSpring(); return; }
      if(spring.n>=4){ spring.msg='已挂 4 个钩码（200 g），达到本原型设定的弹性限度，不再增加。'; renderSpring(); return; }
      spring.n++; spring.msg='已加挂 1 个 50 g 钩码：F = '+springF().toFixed(2)+' N，x = '+springXcm().toFixed(1)+' cm；点击“记录数据”写入表格。'; renderSpring();
    });
    $('#spRemove').addEventListener('click',function(){
      spring.n=0; spring.msg='已取下全部钩码，弹簧恢复原长；可重新加挂不同数量钩码继续实验。'; renderSpring();
    });
    $('#spRecord').addEventListener('click',function(){
      if(!spring.zeroed){ spring.msg='请先点击“校零”确定弹簧原长。'; renderSpring(); return; }
      if(spring.n===0){ spring.msg='还没有挂钩码：先加挂钩码再记录数据。'; renderSpring(); return; }
      if(spring.rows.some(function(r){return r.m===spring.n*50})){ spring.msg='该钩码数对应的数据已记录，请改变钩码数量后再记录。'; renderSpring(); return; }
      var m=spring.n*50, F=springF(), x=springXcm();
      spring.rows.push({n:spring.rows.length+1,m:m,F:F,x:x});
      spring.msg='已记录第 '+spring.rows.length+' 组数据：m = '+m+' g，F = '+F.toFixed(2)+' N，x = '+x.toFixed(1)+' cm。';
      renderSpring();
    });
    $('#spCsv').addEventListener('click',function(){
      if(!spring.rows.length){ spring.msg='暂无数据：先校零、加挂钩码并记录数据。'; renderSpring(); return; }
      var lines=['次数,m/g,F/N,x/cm'];
      spring.rows.forEach(function(r){lines.push([r.n,r.m,r.F.toFixed(3),r.x.toFixed(2)].join(','))});
      downloadCsv('弹簧形变-F-x数据.csv',lines);
    });
    $('#sp-spring').addEventListener('input',function(e){
      spring.idx=parseInt(e.target.value,10); spring.zeroed=false; spring.n=0; spring.rows=[];
      spring.msg='已切换弹簧规格（'+springs[spring.idx].name+'），请重新校零。'; renderSpring();
    });
    $$('.subtab[data-phy]').forEach(function(b){
      b.addEventListener('click',function(){
        var which=b.dataset.phy;
        $$('.subtab[data-phy]').forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('role','tab');x.setAttribute('aria-selected',x===b?'true':'false')});
        $('#phy-incline').style.display=which==='incline'?'':'none';
        $('#phy-spring').style.display=which==='spring'?'':'none';
        if($('#phy-friction')) $('#phy-friction').style.display=which==='friction'?'':'none';
        if($('#phy-newton3')) $('#phy-newton3').style.display=which==='newton3'?'':'none';
        if($('#phy-newton-tube')) $('#phy-newton-tube').style.display=which==='newton-tube'?'':'none';
        if($('#phy-projectile')) $('#phy-projectile').style.display=which==='projectile'?'':'none';
        if($('#phy-circuit')) $('#phy-circuit').style.display=which==='circuit'?'':'none';
        if($('#phy-pendulum')) $('#phy-pendulum').style.display=which==='pendulum'?'':'none';
        if($('#phy-equilibrium')) $('#phy-equilibrium').style.display=which==='equilibrium'?'':'none';
        if($('#phy-lens')) $('#phy-lens').style.display=which==='lens'?'':'none';
        if($('#phy-em')) $('#phy-em').style.display=which==='em'?'':'none';
        if($('#phy-lenz')) $('#phy-lenz').style.display=which==='lenz'?'':'none';
        if($('#phy-osc')) $('#phy-osc').style.display=which==='osc'?'':'none';
        if($('#phy-comm')) $('#phy-comm').style.display=which==='comm'?'':'none';
        if($('#phy-cyclo')) $('#phy-cyclo').style.display=which==='cyclo'?'':'none';
        if($('#phy-ampere')) $('#phy-ampere').style.display=which==='ampere'?'':'none';
        if($('#phy-mass')) $('#phy-mass').style.display=which==='mass'?'':'none';
        if($('#phy-selector')) $('#phy-selector').style.display=which==='selector'?'':'none';
        if($('#phy-sensor')) $('#phy-sensor').style.display=which==='sensor'?'':'none';
        if($('#phy-ac')) $('#phy-ac').style.display=which==='ac'?'':'none';
        if($('#phy-resonance')) $('#phy-resonance').style.display=which==='resonance'?'':'none';
        if($('#phy-spectrum')) $('#phy-spectrum').style.display=which==='spectrum'?'':'none';
        if($('#phy-transformer')) $('#phy-transformer').style.display=which==='transformer'?'':'none';
        if($('#phy-problem')) $('#phy-problem').style.display=which==='problem'?'':'none';
        if($('#phy-exam')) $('#phy-exam').style.display=which==='phy-exam'?'':'none';
        if($('#phy-wl-kinematics')) $('#phy-wl-kinematics').style.display=which==='wl-kinematics'?'':'none';
        if($('#phy-wl-b2')) $('#phy-wl-b2').style.display=which==='wl-b2'?'':'none';
        if($('#phy-wl-b3')) $('#phy-wl-b3').style.display=which==='wl-b3'?'':'none';
if($('#phy-wl-b4')) $('#phy-wl-b4').style.display=which==='wl-b4'?'':'none';
    if($('#phy-wl-b5')) $('#phy-wl-b5').style.display=which==='wl-b5'?'':'none';
    if($('#phy-wl-b6')) $('#phy-wl-b6').style.display=which==='wl-b6'?'':'none';
    if($('#phy-wl-b7')) $('#phy-wl-b7').style.display=which==='wl-b7'?'':'none';
    if($('#phy-wl-b8')) $('#phy-wl-b8').style.display=which==='wl-b8'?'':'none';
        if(which!=='problem' && window.PhyProblem && window.PhyProblem.onHide) window.PhyProblem.onHide();
        if(which!=='friction' && window.PhyFriction && window.PhyFriction.onHide) window.PhyFriction.onHide();
        if(which!=='newton3' && window.PhyNewton3 && window.PhyNewton3.onHide) window.PhyNewton3.onHide();
        if(which!=='newton-tube' && window.PhyNewtonTube && window.PhyNewtonTube.onHide) window.PhyNewtonTube.onHide();
        if(which!=='lens' && window.PhyLens && window.PhyLens.onHide) window.PhyLens.onHide();
        if(which!=='em' && window.PhyEM && window.PhyEM.onHide) window.PhyEM.onHide();
        if(which!=='lenz' && window.PhyLenz && window.PhyLenz.onHide) window.PhyLenz.onHide();
        if(which!=='osc' && window.PhyOsc && window.PhyOsc.onHide) window.PhyOsc.onHide();
        if(which!=='comm' && window.PhyComm && window.PhyComm.onHide) window.PhyComm.onHide();
        if(which!=='cyclo' && window.PhyCyclo && window.PhyCyclo.onHide) window.PhyCyclo.onHide();
        if(which!=='ampere' && window.PhyAmpere && window.PhyAmpere.onHide) window.PhyAmpere.onHide();
        if(which!=='mass' && window.PhyMass && window.PhyMass.onHide) window.PhyMass.onHide();
        if(which!=='selector' && window.PhySelector && window.PhySelector.onHide) window.PhySelector.onHide();
        if(which!=='sensor' && window.PhySensor && window.PhySensor.onHide) window.PhySensor.onHide();
        if(which!=='ac' && window.PhyAC && window.PhyAC.onHide) window.PhyAC.onHide();
        if(which!=='resonance' && window.PhyResonance && window.PhyResonance.onHide) window.PhyResonance.onHide();
        if(which!=='spectrum' && window.PhySpectrum && window.PhySpectrum.onHide) window.PhySpectrum.onHide();
        if(which!=='transformer' && window.PhyTransformer && window.PhyTransformer.onHide) window.PhyTransformer.onHide();
        if(which==='incline'){ drawPhy(); drawPhyGraph(); drawPhyTape(); }
        else if(which==='spring'){ drawSpring(); drawSpringGraph(); }
        else if(which==='friction' && window.PhyFriction){ window.PhyFriction.onShow(); }
        else if(which==='newton3' && window.PhyNewton3){ window.PhyNewton3.onShow(); }
        else if(which==='newton-tube' && window.PhyNewtonTube){ window.PhyNewtonTube.onShow(); }
        else if(which==='projectile' && window.PhyProjectile){ window.PhyProjectile.draw(); }
        else if(which==='circuit' && window.PhyCircuit){ window.PhyCircuit.onShow(); }
        else if(which==='pendulum' && window.PhyPendulum){ window.PhyPendulum.onShow(); }
        else if(which==='equilibrium' && window.PhyEquilibrium){ window.PhyEquilibrium.onShow(); }
        else if(which==='lens' && window.PhyLens){ window.PhyLens.onShow(); }
        else if(which==='em' && window.PhyEM){ window.PhyEM.onShow(); }
        else if(which==='lenz' && window.PhyLenz){ window.PhyLenz.onShow(); }
        else if(which==='osc' && window.PhyOsc){ window.PhyOsc.onShow(); }
        else if(which==='comm' && window.PhyComm){ window.PhyComm.onShow(); }
        else if(which==='cyclo' && window.PhyCyclo){ window.PhyCyclo.onShow(); }
        else if(which==='ampere' && window.PhyAmpere){ window.PhyAmpere.onShow(); }
        else if(which==='mass' && window.PhyMass){ window.PhyMass.onShow(); }
        else if(which==='selector' && window.PhySelector){ window.PhySelector.onShow(); }
        else if(which==='sensor' && window.PhySensor){ window.PhySensor.onShow(); }
        else if(which==='ac' && window.PhyAC){ window.PhyAC.onShow(); }
        else if(which==='resonance' && window.PhyResonance){ window.PhyResonance.onShow(); }
        else if(which==='spectrum' && window.PhySpectrum){ window.PhySpectrum.onShow(); }
        else if(which==='transformer' && window.PhyTransformer){ window.PhyTransformer.onShow(); }
        else if(which==='problem' && window.PhyProblem){ window.PhyProblem.onShow(); }
        else if(which==='phy-exam' && window.PhyExam){ window.PhyExam.onShow(); }
      });
    });
    phyReset();
    renderSpring();
    drawPhy(); drawPhyGraph(); drawPhyTape();
    (function(){
      function normalizePhyHash(raw){
        var k=String(raw||'').replace(/^#/,'').split('@')[0];
        var aliases={'phy-circuit':'circuit','phy-incline':'incline','phy-spring':'spring','wl-incline':'incline','wl-spring':'spring'};
        return aliases[k]||k;
      }
      function activatePhyHash(){
        var raw=String(location.hash||'').replace(/^#/,''), parts=raw.split('@'), k=parts[0], p=parts[1]||'', examMode='';
        if(k==='phy-exam'){
          if(/^wl26/.test(p)) k='newton-tube';
          else if(/^wl28/.test(p)) k='friction';
          else if(/^wl29/.test(p)) k='newton3';
          else if(/^wl25/.test(p)){ k='phy-exam'; examMode='wl01'; }
        }
        k=normalizePhyHash(k);
        var b=document.querySelector('.subtab[data-phy="'+k+'"]');
        if(b){ b.click(); if(examMode){ var applyExam=function(){ if(window.PhyExam && window.PhyExam.setMode){ window.PhyExam.setMode(examMode,false); return true; } return false; }; if(!applyExam()){ var tries=0, timer=setInterval(function(){ if(applyExam() || ++tries>25) clearInterval(timer); }, 30); } } }
      }
      window.addEventListener('hashchange',activatePhyHash); activatePhyHash();
    })();
    if($('#phySave')) $('#phySave').addEventListener('click',function(){
      var fit=phyFit(); if(!fit){ $('#phyConclusion').textContent='至少记录 2 个点后才能保存实验结论。'; return; }
      var aTh=phyAccel(), th=phy.theta*Math.PI/180;
      LabNotebook.add({lab:'物理',experiment:'斜面小车',summary:'θ='+phy.theta+'°，μ='+phy.mu.toFixed(2)+'，m='+phy.mass.toFixed(1)+' kg；拟合 a='+fit.a.toFixed(2)+' m·s⁻²，理论 a='+aTh.toFixed(2)+' m·s⁻²，R²='+fit.r2.toFixed(4)+'；数据 '+phy.rows.length+' 组'});
    });
    if($('#spSave')) $('#spSave').addEventListener('click',function(){
      var fit=springFit(); if(!fit){ $('#spFit').textContent='至少记录 2 组数据后才能保存实验结论。'; return; }
      LabNotebook.add({lab:'物理',experiment:'探究弹簧形变',summary:springs[spring.idx].name+'；'+spring.rows.length+' 组数据，k≈'+fit.k.toFixed(1)+' N/m，R²='+fit.r2.toFixed(4)});
    });
    window.PhyBasics={ready:true,render:drawPhy,tape:drawPhyTape,config:phy};
  }
})();
