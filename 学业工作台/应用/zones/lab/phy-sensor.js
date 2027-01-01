(function(){
'use strict';
var VERSION='1.1.0';
var U0=12,KH=20,N_MAG=4,BETA=3950,GAMMA=0.6,R25=10,RREF=10,LREF=10;
var MODES={
  light:{id:'light',label:'光控路灯',sensor:'光敏电阻',actuator:'路灯',inputLabel:'光照',inputUnit:'lx',color:'#fbbf24',row:'light'},
  heat:{id:'heat',label:'温控散热',sensor:'NTC 热敏电阻',actuator:'散热风扇',inputLabel:'温度',inputUnit:'°C',color:'#fb7185',row:'heat'},
  hall:{id:'hall',label:'霍尔测速',sensor:'霍尔元件',actuator:'脉冲输出',inputLabel:'转速',inputUnit:'r/min',color:'#22d3ee',row:'hall'}
};
var ORDER=['light','heat','hall'];
var DEFAULT={mode:'light',lux:50,tempC:25,rp:10,uth:6.5,hallI:3.0,hallB:0.30,rpm:600,hallUth:12,targetLux:30,targetTemp:35};
var RANGE={luxMin:1,luxMax:500,luxStep:1,tempMin:0,tempMax:100,tempStep:1,rpMin:2,rpMax:30,rpStep:0.5,uthMin:3,uthMax:9,uthStep:0.1,hallIMin:1,hallIMax:10,hallIStep:0.5,hallBMin:0.10,hallBMax:0.80,hallBStep:0.01,rpmMin:0,rpmMax:3000,rpmStep:50,hallUthMin:2,hallUthMax:30,hallUthStep:1,targetLuxMin:1,targetLuxMax:500,targetLuxStep:1,targetTempMin:0,targetTempMax:100,targetTempStep:1};
function clamp(v,a,b){ v=Number(v); if(!isFinite(v)) return a; return Math.max(a,Math.min(b,v)); }
function fmt(v,d){ if(v==null||!isFinite(v)) return '—'; d=d==null?2:d; return Number(v).toFixed(d); }
function validMode(m){ return m==='light'||m==='heat'||m==='hall'; }
function rLdr(lux){ if(!(lux>0)) return null; return RREF*Math.pow(lux/LREF,-GAMMA); }
function rNtc(tempC){ if(!(tempC>-273.15)) return null; var tk=tempC+273.15; return R25*Math.exp(BETA*(1/tk-1/298.15)); }
function outDivider(rs,rp){ if(!(rs>0)||!(rp>0)) return null; return U0*rp/(rs+rp); }
function critR(rp,uth){ if(!(rp>0)||!(uth>0)||uth>=U0) return null; return rp*(U0/uth-1); }
function hallMv(i,b){ if(!(i>0)||!(b>=0)) return null; return KH*i*b; }
function luxForR(rs){ if(!(rs>0)) return null; return LREF*Math.pow(RREF/rs,1/GAMMA); }
function tempForR(rs){ if(!(rs>0)) return null; var inv=1/298.15+Math.log(rs/R25)/BETA; if(inv<=0) return null; return 1/inv-273.15; }
function rAtInput(mode,v){ if(mode==='light') return v>0?rLdr(v):null; if(mode==='heat') return v>-273.15?rNtc(v):null; return null; }
function inputForR(mode,r){ if(!(r>0)) return null; return mode==='light'?luxForR(r):(mode==='heat'?tempForR(r):null); }
function quantize(v,min,max,step){ var raw=Number(v); if(!isFinite(raw)) return null; var c=raw<min?min:(raw>max?max:raw); var q=Number(clamp(Math.round(c/step)*step,min,max).toFixed(6)); return {raw:raw,value:q,inRange:raw>=min-1e-9&&raw<=max+1e-9}; }
function gridCandidates(raw,min,max,step){
  if(raw<=min) return [Number(min.toFixed(6))];
  if(raw>=max) return [Number(max.toFixed(6))];
  var idx=Math.floor((raw-min)/step+1e-9);
  var a=Number(clamp(min+idx*step,min,max).toFixed(6));
  var b=Number(clamp(min+(idx+1)*step,min,max).toFixed(6));
  return a===b?[a]:[a,b];
}
function pickBest(raw,min,max,step,critOf,target){
  if(raw<=min) return {value:Number(min.toFixed(6)),crit:critOf(min),err:Math.abs(critOf(min)-target)};
  if(raw>=max) return {value:Number(max.toFixed(6)),crit:critOf(max),err:Math.abs(critOf(max)-target)};
  var best=null;
  gridCandidates(raw,min,max,step).forEach(function(v){
    var cr=critOf(v); if(cr==null||!isFinite(cr)) return;
    var err=Math.abs(cr-target);
    if(!best||err<best.err-1e-9||(Math.abs(err-best.err)<=1e-9&&Math.abs(v-raw)<Math.abs(best.value-raw))) best={value:v,crit:cr,err:err};
  });
  return best||{value:gridCandidates(raw,min,max,step)[0],crit:critOf(gridCandidates(raw,min,max,step)[0])};
}
function signedFmt(v,d){ var a=Math.abs(v); if(a<Math.pow(10,-d)/2) return '0'; return (v>0?'+':'−')+fmt(a,d); }
function calcLight(lux,rp,uth){
  var l=Number(lux),r=Number(rp),t=Number(uth);
  if(!isFinite(l)||!isFinite(r)||!isFinite(t)||l<=0||r<=0||t<=0) return null;
  var rs=rLdr(l),u=outDivider(rs,r),relayOn=u>=t,rc=critR(r,t),lc=rc?luxForR(rc):null;
  var M=MODES.light;
  return {
    mode:'light',modeLabel:M.label,sensorName:M.sensor,color:M.color,inputLabel:M.inputLabel,inputUnit:M.inputUnit,input:l,inputText:fmt(l,0)+' lx',
    rK:rs,sensorValueText:'R = '+fmt(rs,2)+' kΩ',outV:u,outText:fmt(u,2)+' V',threshold:t,thresholdText:fmt(t,2)+' V',
    relay:relayOn,relayText:relayOn?'吸合':'释放',actuator:M.actuator,actuatorCode:'lamp',actuatorOn:!relayOn,
    actionText:!relayOn?'路灯亮':'路灯灭',critical:lc,criticalText:'临界光照 '+(lc==null?'—':fmt(lc,1)+' lx'),
    verdict:!relayOn?'天黑 · U_o<U_th → 释放 → 常闭闭合 · 路灯亮':'白天 · U_o≥U_th → 吸合 → 常闭断开 · 路灯灭',
    shortVerdict:!relayOn?'路灯亮':'路灯灭',row:'light',rs:rs,uOut:u
  };
}
function calcHeat(tempC,rp,uth){
  var tc=Number(tempC),r=Number(rp),t=Number(uth);
  if(!isFinite(tc)||!isFinite(r)||!isFinite(t)||tc<=-273.15||r<=0||t<=0) return null;
  var rs=rNtc(tc),u=outDivider(rs,r),relayOn=u>=t,rc=critR(r,t),tcrit=rc?tempForR(rc):null;
  var M=MODES.heat;
  return {
    mode:'heat',modeLabel:M.label,sensorName:M.sensor,color:M.color,inputLabel:M.inputLabel,inputUnit:M.inputUnit,input:tc,inputText:fmt(tc,0)+' °C',
    rK:rs,sensorValueText:'R = '+fmt(rs,2)+' kΩ',outV:u,outText:fmt(u,2)+' V',threshold:t,thresholdText:fmt(t,2)+' V',
    relay:relayOn,relayText:relayOn?'吸合':'释放',actuator:M.actuator,actuatorCode:'fan',actuatorOn:relayOn,
    actionText:relayOn?'散热风扇转':'散热风扇停',critical:tcrit,criticalText:'临界温度 '+(tcrit==null?'—':fmt(tcrit,1)+' °C'),
    verdict:relayOn?'超过阈值 · U_o≥U_th → 吸合 → 常开闭合 · 散热风扇转':'未达阈值 · U_o<U_th → 释放 → 常开断开 · 散热风扇停',
    shortVerdict:relayOn?'散热风扇转':'散热风扇停',row:'heat',rs:rs,uOut:u
  };
}
function calcHall(i,b,rpm,uth){
  var ii=Number(i),bb=Number(b),n=Number(rpm),t=Number(uth);
  if(!isFinite(ii)||!isFinite(bb)||!isFinite(n)||!isFinite(t)||ii<=0||bb<0||n<0||t<=0) return null;
  var uh=hallMv(ii,bb),pulseOn=uh>=t,freq=n*N_MAG/60,period=freq>0?1000/freq:null,bmin=t/(KH*ii);
  var M=MODES.hall;
  return {
    mode:'hall',modeLabel:M.label,sensorName:M.sensor,color:M.color,inputLabel:M.inputLabel,inputUnit:M.inputUnit,input:n,inputText:fmt(n,0)+' r/min',
    rK:null,sensorValueText:'U_H = '+fmt(uh,1)+' mV',outV:null,outMv:uh,outText:fmt(uh,1)+' mV',threshold:t,thresholdText:fmt(t,1)+' mV',
    relay:pulseOn,relayText:pulseOn?'有脉冲 · 高电平':'低于阈值 · 低电平',actuator:M.actuator,actuatorCode:'pulse',actuatorOn:pulseOn,
    actionText:pulseOn&&n>0?'脉冲输出 '+fmt(freq,1)+' Hz':'无脉冲（0 Hz）',critical:bmin,criticalText:'临界磁场 '+fmt(bmin,2)+' T'+(bmin>RANGE.hallBMax?'（超出量程）':''),
    verdict:pulseOn?(n>0?'U_H≥U_th → 磁控开关导通 · 脉冲计数':'U_H≥U_th · 转轮静止无脉冲'):'U_H<U_th → 磁控开关截止 · 无脉冲输出',
    shortVerdict:n<=0?'转轮静止':(pulseOn?'脉冲输出':'无脉冲'),row:'hall',hallI:ii,hallB:bb,rpm:n,uhMv:uh,freqHz:freq,periodMs:period,bMin:bmin
  };
}
function calc(mode,a,b,c,d){
  if(mode&&typeof mode==='object') return calcState(mode);
  if(mode==='light') return calcLight(a,b,c);
  if(mode==='heat') return calcHeat(a,b,c);
  if(mode==='hall') return calcHall(a,b,c,d);
  return null;
}
function calcState(st){
  if(!st||!validMode(st.mode)) return null;
  if(st.mode==='light') return calcLight(st.lux,st.rp,st.uth);
  if(st.mode==='heat') return calcHeat(st.tempC,st.rp,st.uth);
  return calcHall(st.hallI,st.hallB,st.rpm,st.hallUth);
}
function stateLabel(r,playing,started){
  if(!started) return '待观察';
  if(playing) return '自动扫描中';
  if(!r) return '—';
  return r.shortVerdict;
}
function stateText(r,started){
  if(!r) return '参数无效：请检查输入量、整定电阻与阈值是否在有效范围内。';
  if(!started) return '待观察：选择光控路灯 / 温控散热 / 霍尔测速，调节环境输入、整定电阻或阈值，或直接拖动曲线图的阈值线整定，观察输出越过阈值时继电器与执行器的动作。';
  if(r.mode==='light'){
    if(!r.relay) return '光照 '+fmt(r.input,0)+' lx 低于临界光照 '+(r.critical==null?'—':fmt(r.critical,1)+' lx')+'：光敏电阻 R='+fmt(r.rK,2)+' kΩ 较大，分压 U_o='+fmt(r.outV,2)+' V < U_th='+fmt(r.threshold,2)+' V，继电器释放，常闭触点闭合，路灯亮。';
    return '光照 '+fmt(r.input,0)+' lx 高于临界光照 '+(r.critical==null?'—':fmt(r.critical,1)+' lx')+'：光敏电阻 R='+fmt(r.rK,2)+' kΩ 较小，分压 U_o='+fmt(r.outV,2)+' V ≥ U_th='+fmt(r.threshold,2)+' V，继电器吸合，常闭触点断开，路灯灭。';
  }
  if(r.mode==='heat'){
    if(!r.relay) return '温度 '+fmt(r.input,0)+' °C 低于临界温度 '+(r.critical==null?'—':fmt(r.critical,1)+' °C')+'：NTC 热敏电阻 R='+fmt(r.rK,2)+' kΩ，分压 U_o='+fmt(r.outV,2)+' V < U_th='+fmt(r.threshold,2)+' V，继电器释放，常开触点断开，散热风扇停。';
    return '温度 '+fmt(r.input,0)+' °C 高于临界温度 '+(r.critical==null?'—':fmt(r.critical,1)+' °C')+'：NTC 热敏电阻 R='+fmt(r.rK,2)+' kΩ 减小，分压 U_o='+fmt(r.outV,2)+' V ≥ U_th='+fmt(r.threshold,2)+' V，继电器吸合，常开触点闭合，散热风扇转。';
  }
  if(!r.relay) return '霍尔电压 U_H='+fmt(r.outMv,1)+' mV < 阈值 '+fmt(r.threshold,1)+' mV：虽然转轮 '+fmt(r.rpm,0)+' r/min 旋转，磁控开关仍截止、无脉冲输出；可增大控制电流 I 或磁感应强度 B，或降低阈值。';
  if(r.rpm<=0) return 'U_H='+fmt(r.outMv,1)+' mV ≥ 阈值 '+fmt(r.threshold,1)+' mV，磁控开关已导通，但转轮静止，脉冲频率 0 Hz；增大转速后输出脉冲。';
  return 'U_H='+fmt(r.outMv,1)+' mV ≥ 阈值 '+fmt(r.threshold,1)+' mV：转轮每转 4 个磁极经过霍尔元件，输出 '+fmt(r.freqHz,1)+' Hz 脉冲（周期 '+fmt(r.periodMs,1)+' ms），由 n=60f/N 可测得转速 '+fmt(r.rpm,0)+' r/min。';
}
function formulaOf(r){
  if(!r) return '—';
  if(r.mode==='light') return 'R = 10×(E_v/10)^−0.6 = '+fmt(r.rK,2)+' kΩ；U_o = 12×R_p/(R+R_p) = '+fmt(r.outV,2)+' V；U_th = '+fmt(r.threshold,2)+' V → '+r.relayText+'；'+r.criticalText;
  if(r.mode==='heat') return 'R = R₂₅·exp[3950(1/T−1/298.15)] = '+fmt(r.rK,2)+' kΩ；U_o = 12×R_p/(R+R_p) = '+fmt(r.outV,2)+' V；U_th = '+fmt(r.threshold,2)+' V → '+r.relayText+'；'+r.criticalText;
  return 'U_H = kIB = 20×'+fmt(r.hallI,1)+'×'+fmt(r.hallB,2)+' = '+fmt(r.uhMv,1)+' mV；U_th = '+fmt(r.threshold,1)+' mV → '+(r.relay?'有脉冲':'无脉冲')+'；f = n·N/60 = '+fmt(r.rpm,0)+'×'+N_MAG+'/60 = '+fmt(r.freqHz,1)+' Hz；T = '+(r.periodMs==null?'—':fmt(r.periodMs,1)+' ms')+'；B_min = '+fmt(r.bMin,2)+' T';
}
function captionText(r){
  if(!r) return '—';
  if(r.mode==='hall') return '霍尔测速 · n='+fmt(r.rpm,0)+' r/min · I='+fmt(r.hallI,1)+' mA · B='+fmt(r.hallB,2)+' T · U_H='+fmt(r.outMv,1)+' mV · '+r.actionText;
  return r.modeLabel+' · '+r.inputText+' · R='+fmt(r.rK,2)+' kΩ · U_o='+fmt(r.outV,2)+' V · U_th='+fmt(r.threshold,2)+' V · '+r.actionText;
}
function conclusionText(r){
  if(!r) return '—';
  if(r.mode==='light') return '光敏电阻把光照转换为电阻：光照增强 → R 减小 → U_o=U₀R_p/(R+R_p) 增大；U_o≥U_th 时继电器吸合，常闭触点断开、路灯灭；U_o<U_th 时释放，常闭触点闭合、路灯亮。增大 R_p 或降低 U_th 会让动作光照变小（更容易吸合）；整定时先由目标光照求 R_s*，再选“保 R_p 调 U_th”或“保 U_th 调 R_p”。';
  if(r.mode==='heat') return 'NTC 热敏电阻温度升高 → R 减小 → U_o 增大；U_o≥U_th 时继电器吸合，常开触点闭合、散热风扇转；低于阈值释放、风扇停。增大 R_p 或降低 U_th 会让动作温度降低（更早散热）；整定时先由目标温度求 R_s*，再选“保 R_p 调 U_th”或“保 U_th 调 R_p”。';
  return '霍尔元件把磁信号转换为电压：U_H=kIB（k=20 mV/(mA·T)），B 或 I 增大 → U_H 增大；只有 U_H≥U_th 时输出高电平脉冲。转轮有 4 个磁极，每转产生 4 个脉冲，f=nN/60，测出 f 即得转速 n=60f/N；转速变化改变脉冲频率而非单个脉冲高度。';
}
function recordOf(r){
  if(!r) return null;
  var experiment='传感器 · '+r.modeLabel+'（'+r.sensorName+'）';
  var summary=r.modeLabel+'｜'+r.inputText+'｜'+r.sensorValueText+'｜'+r.outText+'｜阈值 '+r.thresholdText+'｜'+r.relayText+'｜'+r.actionText+'｜'+r.verdict;
  return {lab:'物理',experiment:experiment,summary:summary,bridge:{source:'phy-sensor',subject:'phy',stationId:'elec',experiment:experiment,summary:summary}};
}
function trialOf(r,n){
  if(!r) return null;
  var cmp=r.mode==='hall'?(r.relay?'U_H≥U_th':'U_H<U_th'):(r.relay?'U_o≥U_th':'U_o<U_th');
  return {n:n,mode:r.mode,modeLabel:r.modeLabel,inputText:r.inputText,sensorText:r.sensorValueText,outText:r.outText,compareText:cmp,relayText:r.relayText,actionText:r.actionText,conclusion:r.verdict};
}
function csvOf(trials){
  var lines=['次数,模式,输入,敏感元件值,输出值,比较结果,继电器/输出,执行器,结论'];
  (trials||[]).forEach(function(t){
    lines.push([t.n,t.modeLabel,t.inputText,t.sensorText,t.outText,t.compareText,t.relayText,t.actionText,t.conclusion].join(','));
  });
  return lines;
}
function niceMax(v){
  if(!(v>0)) return 50;
  var step=v>100?20:(v>20?10:5);
  return Math.ceil(v*1.12/step)*step;
}
function curveOf(st,kind){
  if(!st||!validMode(st.mode)) return null;
  var pts=[],i,res,rc,rMode=kind==='r'&&st.mode!=='hall';
  if(st.mode==='light'){
    res=calcLight(st.lux,st.rp,st.uth); rc=critR(st.rp,st.uth);
    for(i=0;i<=64;i++){
      var lx=Math.pow(500,i/64);
      if(rMode) pts.push({x:lx,y:rLdr(lx)});
      else { var rr=calcLight(lx,st.rp,st.uth); pts.push({x:lx,y:rr?rr.outV:0}); }
    }
    if(rMode){
      var curR=rLdr(st.lux);
      return {kind:'r',xScale:'log',xMin:1,xMax:500,ticks:[1,10,100,500],yMin:0,yMax:niceMax(rLdr(1)),yUnit:'kΩ',color:'#fbbf24',points:pts,threshold:rc,currentX:st.lux,currentY:curR,currentText:fmt(curR,2)+' kΩ',criticalX:res?res.critical:null,thresholdText:rc==null?'—':'R_s* '+fmt(rc,2)+' kΩ'};
    }
    return {kind:'out',xScale:'log',xMin:1,xMax:500,ticks:[1,10,100,500],yMin:0,yMax:12,yUnit:'V',color:'#fbbf24',points:pts,threshold:st.uth,currentX:st.lux,currentY:res?res.outV:null,currentText:res?fmt(res.outV,2)+' V':'—',criticalX:res?res.critical:null,thresholdText:'U_th '+fmt(st.uth,2)+' V'};
  }
  if(st.mode==='heat'){
    res=calcHeat(st.tempC,st.rp,st.uth); rc=critR(st.rp,st.uth);
    for(i=0;i<=80;i++){
      var tc=i*100/80;
      if(rMode) pts.push({x:tc,y:rNtc(tc)});
      else { var hr=calcHeat(tc,st.rp,st.uth); pts.push({x:tc,y:hr?hr.outV:0}); }
    }
    if(rMode){
      var curN=rNtc(st.tempC);
      return {kind:'r',xScale:'linear',xMin:0,xMax:100,ticks:[0,25,50,75,100],yMin:0,yMax:niceMax(rNtc(0)),yUnit:'kΩ',color:'#fb7185',points:pts,threshold:rc,currentX:st.tempC,currentY:curN,currentText:fmt(curN,2)+' kΩ',criticalX:res?res.critical:null,thresholdText:rc==null?'—':'R_s* '+fmt(rc,2)+' kΩ'};
    }
    return {kind:'out',xScale:'linear',xMin:0,xMax:100,ticks:[0,25,50,75,100],yMin:0,yMax:12,yUnit:'V',color:'#fb7185',points:pts,threshold:st.uth,currentX:st.tempC,currentY:res?res.outV:null,currentText:res?fmt(res.outV,2)+' V':'—',criticalX:res?res.critical:null,thresholdText:'U_th '+fmt(st.uth,2)+' V'};
  }
  var ymax=0;
  for(i=0;i<=70;i++){ var bb=0.10+0.70*i/70, hv=KH*st.hallI*bb; if(hv>ymax) ymax=hv; pts.push({x:bb,y:hv}); }
  res=calcHall(st.hallI,st.hallB,st.rpm,st.hallUth);
  return {kind:'out',xScale:'linear',xMin:0.10,xMax:0.80,ticks:[0.10,0.30,0.50,0.70,0.80],yMin:0,yMax:niceMax(ymax),yUnit:'mV',color:'#22d3ee',points:pts,threshold:st.hallUth,currentX:st.hallB,currentY:res?res.outMv:null,currentText:res?fmt(res.outMv,1)+' mV':'—',criticalX:res?res.bMin:null,thresholdText:'U_th '+fmt(st.hallUth,1)+' mV'};
}
function tuneOf(st){
  if(!st||(st.mode!=='light'&&st.mode!=='heat')) return null;
  var isLight=st.mode==='light',unit=isLight?'lx':'°C';
  var target=Number(isLight?st.targetLux:st.targetTemp),rp=Number(st.rp),uth=Number(st.uth);
  if(!isFinite(target)||(isLight?!(target>0):!(target>-273.15))||!isFinite(rp)||!(rp>0)||!isFinite(uth)||!(uth>0)||uth>=U0) return null;
  var rs=rAtInput(st.mode,target); if(!(rs>0)||!isFinite(rs)) return null;
  function critUth(v){ var rc=critR(rp,v); return rc?inputForR(st.mode,rc):null; }
  function critRp(v){ var rc=critR(v,uth); return rc?inputForR(st.mode,rc):null; }
  var uthRaw=outDivider(rs,rp),rpRaw=rs*uth/(U0-uth);
  var uBest=pickBest(uthRaw,RANGE.uthMin,RANGE.uthMax,RANGE.uthStep,critUth,target);
  var rBest=pickBest(rpRaw,RANGE.rpMin,RANGE.rpMax,RANGE.rpStep,critRp,target);
  var uIn=uthRaw>=RANGE.uthMin-1e-9&&uthRaw<=RANGE.uthMax+1e-9;
  var rIn=rpRaw>=RANGE.rpMin-1e-9&&rpRaw<=RANGE.rpMax+1e-9;
  var uPlan=Number(uBest.value.toFixed(3)),rPlan=Number(rBest.value.toFixed(3));
  var uCrit=uBest.crit,rCrit=rBest.crit;
  var cur=calcState(st),curCrit=cur?cur.critical:null,curErr=curCrit==null?null:curCrit-target;
  var uSame=uIn&&Math.abs(uth-uPlan)<1e-9,rSame=rIn&&Math.abs(rp-rPlan)<1e-9;
  var summary='目标 '+fmt(target,0)+' '+unit+' → 临界电阻 R_s*='+fmt(rs,2)+' kΩ；当前临界 '+(curCrit==null?'—':fmt(curCrit,1)+' '+unit)+(curErr==null?'':'（距目标 '+signedFmt(curErr,1)+' '+unit+'）')+'。';
  var uText=uIn?(uSame?'U_th '+fmt(uth,2)+' V 已对齐（临界 '+fmt(uCrit,1)+' '+unit+'）':'保 R_p='+fmt(rp,1)+' kΩ → U_th '+fmt(uth,2)+'→'+fmt(uPlan,2)+' V（临界 '+fmt(uCrit,1)+' '+unit+'）'):'U_th 需 '+fmt(uthRaw,2)+' V，超出 3–9 V';
  var rText=rIn?(rSame?'R_p '+fmt(rp,1)+' kΩ 已对齐（临界 '+fmt(rCrit,1)+' '+unit+'）':'保 U_th='+fmt(uth,2)+' V → R_p '+fmt(rp,1)+'→'+fmt(rPlan,1)+' kΩ（临界 '+fmt(rCrit,1)+' '+unit+'）'):'R_p 需 '+fmt(rpRaw,1)+' kΩ，超出 2–30 kΩ';
  var hint='整定关系 R_s*=R_p(U₀/U_th−1)：固定 R_p 调 U_th，或固定 U_th 调 R_p；也可在曲线图上直接拖动阈值线。';
  if(uSame&&rSame) hint='当前 U_th 与 R_p 均已对齐目标，可直接记录临界点或在曲线上微调阈值线观察。';
  else if(!uIn||!rIn){
    var parts=[];
    if(!uIn) parts.push('方案①需 U_th='+fmt(uthRaw,2)+' V（超出 3–9 V）');
    if(!rIn) parts.push('方案②需 R_p='+fmt(rpRaw,1)+' kΩ（超出 2–30 kΩ）');
    hint=parts.join('；')+'；请改选另一方案或先调整 R_p / U_th 再整定。';
  }else if(uSame||rSame) hint='当前已有一项整定到位；可应用另一项，使临界点落到 '+fmt(target,0)+' '+unit+' 附近（受滑杆步进量化，临界值见按钮说明）。';
  return {mode:st.mode,target:target,targetText:fmt(target,0)+' '+unit,rsK:rs,rsText:fmt(rs,2)+' kΩ',current:curCrit,currentText:curCrit==null?'—':fmt(curCrit,1)+' '+unit,error:curErr,errorText:curErr==null?'—':signedFmt(curErr,1)+' '+unit,matched:uSame||rSame,stateText:(uSame||rSame)?'已整定':'待整定',uthRaw:uthRaw,uthRawText:fmt(uthRaw,2)+' V',uthPlan:uPlan,uthInRange:uIn,uthSame:uSame,uthCritical:uCrit,uthLabel:uText,rpRaw:rpRaw,rpRawText:fmt(rpRaw,1)+' kΩ',rpPlan:rPlan,rpInRange:rIn,rpSame:rSame,rpCritical:rCrit,rpLabel:rText,summaryText:summary,hintText:hint};
}
function graphBox(G){
  var narrow=G.w<300,padL=narrow?34:38,padR=narrow?10:12,padT=28,padB=24;
  return {narrow:narrow,padL:padL,padR:padR,padT:padT,padB:padB,x0:G.x+padL,x1:G.x+G.w-padR,y0:G.y+padT,y1:G.y+G.h-padB};
}
function uthFromGraphY(st,cv,py,G){
  if(!st||!cv||st.mode==='hall') return null;
  var b=graphBox(G),frac=clamp((py-b.y0)/Math.max(1,b.y1-b.y0),0,1),v=cv.yMax-frac*(cv.yMax-cv.yMin),raw;
  if(cv.kind==='r'){ var rp=Number(st.rp); if(!(rp>0)) return null; raw=U0*rp/(Math.max(1e-9,v)+rp); }
  else raw=v;
  var q=quantize(raw,RANGE.uthMin,RANGE.uthMax,RANGE.uthStep);
  return q?q.value:null;
}
function hallUthFromGraphY(cv,py,G){
  if(!cv) return null;
  var b=graphBox(G),frac=clamp((py-b.y0)/Math.max(1,b.y1-b.y0),0,1),v=cv.yMax-frac*(cv.yMax-cv.yMin);
  var q=quantize(v,RANGE.hallUthMin,RANGE.hallUthMax,RANGE.hallUthStep);
  return q?q.value:null;
}
function layoutFor(W,H){
  var w=Math.max(300,Number(W)||766),h=Math.max(300,Number(H)||390),narrow=w<560;
  if(narrow){
    var ty=h-38,ly=ty-28;
    return {w:w,h:h,narrow:true,stage:{x:10,y:30,w:w-20,h:214},graph:{x:10,y:256,w:w-20,h:Math.max(110,ly-6-256)},track:{x:24,y:ty,w:w-48,h:8,hitY:ty,hitH:30},trackLabelY:ly};
  }
  var sw=Math.min(Math.round(w*0.56),w-360),sx=14,sy=34,sh=h-94,gx=sx+sw+12,gw=w-gx-14;
  return {w:w,h:h,narrow:false,stage:{x:sx,y:sy,w:sw,h:sh},graph:{x:gx,y:sy,w:gw,h:sh},track:{x:30,y:h-28,w:w-60,h:8,hitY:h-28,hitH:34},trackLabelY:h-46};
}
var PURE={VERSION:VERSION,U0:U0,KH:KH,N_MAG:N_MAG,BETA:BETA,GAMMA:GAMMA,DEFAULT:DEFAULT,RANGE:RANGE,MODES:MODES,ORDER:ORDER,clamp:clamp,fmt:fmt,validMode:validMode,rLdr:rLdr,rNtc:rNtc,outDivider:outDivider,critR:critR,hallMv:hallMv,luxForR:luxForR,tempForR:tempForR,rAtInput:rAtInput,inputForR:inputForR,quantize:quantize,calc:calc,calcState:calcState,calcLight:calcLight,calcHeat:calcHeat,calcHall:calcHall,stateLabel:stateLabel,stateText:stateText,formulaText:formulaOf,formulaOf:formulaOf,captionText:captionText,conclusionText:conclusionText,recordOf:recordOf,trialOf:trialOf,csvOf:csvOf,curveOf:curveOf,tuneOf:tuneOf,graphBox:graphBox,uthFromGraphY:uthFromGraphY,hallUthFromGraphY:hallUthFromGraphY,layoutFor:layoutFor};
if(typeof module==='object'&&module.exports) module.exports=PURE;
if(typeof window!=='undefined') window.PhySensorModel=PURE;
})();
