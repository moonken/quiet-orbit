(()=>{
 const $=id=>document.getElementById(id),show=(id,b)=>$(id).hidden=!b;
 const write=(id,str)=>{if($(id).textContent!==String(str))$(id).textContent=str};
 const pad=x=>String(x).padStart(2,'0'),time=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
 const coarse=matchMedia('(pointer:coarse)').matches;
 const options={low:false,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,sens:100,sound:true,best:0,bestReturn:0,bestRank:"",wreckBest:0,stormBest:0};
 try{Object.assign(options,JSON.parse(localStorage.getItem('quiet-orbit.settings-v1')||'{}'))}catch{}
 function save(){try{localStorage.setItem('quiet-orbit.settings-v1',JSON.stringify(options))}catch{}}
 let world;
 try{world=new Visuals($('viewport'))}catch(err){show('fault',true);console.error(err);return}
 let s=Station.create(),mode='menu',panel='',last=0,toast=0,injury=0,stepAt=0,drag=null,locked=false;
 let flight=null,retry=false,flyToast=0,scoreAt=0,bestFlight=null,opponent=null,report=null,pressedBoost=false,pressedBrake=false;
 try{bestFlight=Telemetry.read(localStorage)}catch{}
 const stopwatch=t=>t.toFixed(2)+' 秒';
 const gates=Array.from($('gateStrip').children);
 const hud=$('hud'),keys=new Set(),stick={side:0,forward:0};
 let context,bus,ambient,unlockAt=0;
 function audio(){
   try{
     if(!context){
       context=new (window.AudioContext||window.webkitAudioContext)();
       bus=context.createGain();bus.connect(context.destination);ambient=context.createGain();ambient.connect(bus);
       ambient.gain.value=.02;
       for(let i=0;i<4;i++){
         const hum=context.createOscillator();hum.frequency.value=[48,48.35,72,119.6][i];
         hum.connect(ambient);hum.start()
       }
     }
     context.resume();bus.gain.value=options.sound?.78:0
   }catch{}
 }
 function chime(start,end,t=.2,volume=.12,wave='sine'){
   if(!context||!options.sound)return;
   const now=context.currentTime,osc=context.createOscillator(),g=context.createGain();
   osc.type=wave;osc.frequency.setValueAtTime(start,now);osc.frequency.exponentialRampToValueAtTime(end,now+t);
   g.gain.value=.0001;g.gain.linearRampToValueAtTime(volume,now+.009);g.gain.exponentialRampToValueAtTime(.0001,now+t);
   osc.connect(g);g.connect(bus);osc.start();osc.stop(now+t+.02)
 }
 function motif(notes){
   if(!context||!options.sound)return;
   const t=context.currentTime;
   notes.forEach(([hz,at,len,volume])=>{
    const o=context.createOscillator(),a=context.createGain(),start=t+at;
    o.type='sine';o.frequency.value=hz;
    a.gain.setValueAtTime(.0001,start);a.gain.exponentialRampToValueAtTime(volume,start+.09);
    a.gain.exponentialRampToValueAtTime(.0001,start+len);o.connect(a);a.connect(bus);o.start(start);o.stop(start+len+.02)
   })
 }
 function inform(text,duration=2){
   write('message',text);toast=duration
 }
 function process(){
   for(const e of s.messages){
     if(e.text)inform(e.text);
     switch(e.kind){
       case 'pulse':world.pulse(e);chime(e.tone?980:570,138,.31,.115,'triangle');break;
       case 'damage':injury=.37;chime(125,32,.57,.22,'triangle');break;
       case 'door':chime(43,144,.92,.12,'triangle');break;
       case 'restore':chime(220,660,1.4);chime(330,990,1.6,.08);break;
       case 'alert':chime(170,140,.22);break;
       case 'switch':chime(s.band?550:330,s.band?681:440,.22,.085);break;
       case 'orb':chime(570,92,.63,.105,'triangle');break;
       default:chime(580,1160,.35,.07)
     }
   }
   s.messages.length=0
 }
 function setup(){
   for(const k of ['reduce','low','sound'])$(k).checked=options[k];
   $('sens').value=options.sens;world.resize(options.low,options.reduce)
 }
 setup();
 for(const k of ['reduce','low','sound','sens'])$(k).oninput=()=>{
   options[k]=k==='sens'?Number($(k).value):$(k).checked;
   if(k==='sound'){audio();chime(280,650)}else if(k!=='sens')setup();
   save()
 };
 const desktopHelp='WASD 移动，Shift 加速。鼠标转向，左键发射，Q 或右键切频。E 交互，M 地图，Esc 暂停。无鼠标锁定时可拖动转向，或用方向键调整视角、空格发射。';
 const phoneHelp='左侧摇杆移动，右侧空白区滑动转向；点「切频」改变颜色，点「调谐」发射。到达终点后按住「撤离」。';
 write('controls',coarse?phoneHelp:desktopHelp);
 function clear(){
   keys.clear();pressedBoost=pressedBrake=false;drag=null;stick.forward=stick.side=0;
   $('nub').style.transform='';last=0
 }
 function release(){
   locked=false;
   if(document.pointerLockElement)document.exitPointerLock?.()
 }
 function lock(){
   if(coarse||!hud.requestPointerLock)return;
   try{const p=hud.requestPointerLock();p?.catch(()=>{locked=false})}catch{locked=false}
 }
 function view(next){
   clear();panel='';mode=next;show('modal',false);show('cover',next==='menu');show('hud',next==='game');
   $('flash').style.opacity=0;baseLayer(false)
 }
 function menu(){release();flight=null;s=Station.create();view('menu');if(ambient)ambient.gain.value=0;trainingLabel()}
 function start(){
   flight=null;retry=false;s=Station.create();view('game');audio();lock();injury=toast=stepAt=0;
   if(ambient)ambient.gain.value=.023;
   inform(coarse?'左侧摇杆移动 · 在右侧空白处滑动转向':'向前进入观测厅 · 左右两侧各有一扇舱门',4.3);
   refresh()
 }
 function baseLayer(flying){
   hud.classList.toggle('flight',flying);if(!flying)hud.classList.remove('wreck-flight');
   for(const k of ['task','reticle','target','warning','message','instruction','clock','vitals','tuner','keys','nav','showmap'])show(k,!flying);
   for(const k of ['flightInfo','align','flightToast','flightHelp','thrust','boost'])show(k,flying);
   show('ghostGap',false);show('hullRead',false);show('alignAlt',false);show('brake',false);
 }
 function trainingLabel(){
   write('recordStatus',bestFlight?'个人最佳 '+stopwatch(bestFlight.time)+' · '+bestFlight.hits+'/4 穿环':'首次返航后解锁个人幽灵');
 }
 trainingLabel();
 function launch(again=false,route='normal'){
   retry=again;flight=Escape.create(route);opponent=route==='normal'?bestFlight:null;report=null;flyToast=0;scoreAt=0;
   release();view('game');baseLayer(true);audio();
   if(ambient)ambient.gain.value=.038;
   chime(52,124,1.5,.26,'triangle');
   motif([[73.42,0,1.8,.19],[110,.23,2.2,.13],[146.83,.45,2.5,.11],[220,.9,1.8,.09]]);
   write('flightCaption',route==='storm'?'STORM RIFT / 09':route==='wreck'?'GRAVEYARD RUN / 08':'RETURN VECTOR / 07');
   if(route==='storm')write('flightHelp',coarse?'按住刹车减速 · 跟上转动的门':'WASD 驾驶 · 空格冲刺 · Shift 刹车');
   else if(route==='wreck')write('flightHelp','蓝圈宽，金圈窄且补能 · 红色残骸会撞击船体');
   else write('flightHelp',coarse?'摇杆驾驶 · 长按加速':'WASD / 方向键驾驶 · 长按空格加速 · 松开充能');
   refreshFlight()
 }
 function refreshFlight(){
   const f=flight,g=Escape.gate(f),d=g?g.z-f.d:0,alt=f.route==='wreck';
   show('hullRead',alt);show('alignAlt',alt);show('brake',f.storm);
   hud.classList.toggle('wreck-flight',alt);
   if(alt)write('hullRead','船体 '+f.hull+'%　/　金门 '+f.shortcut+'/4'+(f.storm?'　/　'+Math.round(f.velocity)+' m/s':''));
   write('flightGoal',f.age<1.65?'正在脱离观测站':g?(f.storm?'旋转闸 ':alt?'分岔 ':'引导环 ')+pad(f.next+1)+'　/　已通过 '+f.hits+' 道':f.storm?'跃迁窗口开启':'锁定返航航线')
   show('align',!!g&&f.age>=1.65);
   write('thrustText',(f.brake?'刹车':f.boost?'冲刺':f.energy<.01?'松开充能':'推进')+' '+Math.round(f.energy*100)+'%');
   $('charge').style.width=(f.energy*100)+'%';
   show('ghostGap',!!opponent&&f.age>=1.65);
   if(opponent&&f.age>=1.65){
    const delta=f.d-Telemetry.sample(opponent,f.age)[2];
    write('ghostGap',opponent.time<f.age&&f.d<364?'个人幽灵 · 已抵达':Math.abs(delta)<.5?'个人幽灵 · 并行':'个人幽灵 · '+(delta>0?'领先 ':'落后 ')+Math.abs(delta).toFixed(1)+' m')
   }
   if(g){
    const {blue,gold}=Escape.pose(f,f.next);
    const ready=Math.min(Math.hypot(f.x-blue[0],f.y-blue[1]),alt?Math.hypot(f.x-gold[0],f.y-gold[1]):Infinity)<.98;
    write('alignText',(Math.max(0,Math.ceil(d)))+' m'+(ready?' · 已对准':alt?' · 蓝宽 / 金补能':''));
    for(const [id,x,y] of [['alignGate',...blue],['alignAlt',...gold],['alignShip',f.x,f.y]]){
     const el=$(id);
     el.style.left=(50+100*x/18)+'%';el.style.top=(50-100*y/(f.storm?14:11))+'%';
    }
   }
   gates.forEach((el,i)=>{
    const st=f.gates[i].res||(i===f.next?'next':'');
    el.dataset.result=st;
    el.textContent=(st==='perfect'?'◆ ':st==='hit'?'✓ ':st==='miss'?'× ':'')+pad(i+1);
    el.setAttribute('aria-label','引导环 '+(i+1)+' '+({'perfect':'精准通过','hit':'通过','miss':'错过','next':'下一道'}[st]||''));
   });
   if(f.age<1.65){write('flightToast','舱门解锁 / 脱离');$('flightToast').dataset.style='';show('flightToast',true)}
   else show('flightToast',flyToast>0)
 }
 function flightEvents(dt){
   flyToast-=dt;
   for(const e of flight.events){
    if(flight.storm&&e.index===4&&flight.hits>=2){
     motif([[98,0,1.4,.18],[146.83,.16,1.8,.12],[293.66,.37,1.9,.11],[587.33,.7,1.72,.12]]);
    }
    if(e.type==='impact'){
     $('flightToast').dataset.style='miss';write('flightToast','船体撞击 · 推进受损');
     flyToast=1.58;chime(118,38,.58,.28,'triangle');continue
    }
    const ok=e.type!=='miss';
    write('flightToast',e.cut?'金门通过 · 推进补能':e.type==='perfect'?'精准穿环':ok?'信标已锁定':'错过引导环');
    $('flightToast').dataset.style=ok?'':'miss';flyToast=1.62;
    if(ok)motif([[293.66+e.index*36,0,.54,.18],[440+e.index*54,.08,.8,.12],[587.33+e.index*72,.18,.87,.12]]);
    else chime(167,68,.38,.17,'triangle')
   }
   flight.events.length=0;
   if(flight.age>scoreAt){
    const bass=[73.42,73.42,87.31,65.41][Math.floor(scoreAt/2.8)%4];
    motif([[bass,0,1.6,.08],[bass*3,.17,.91,.045],[bass*4,.62,1.42,.037]]);
    scoreAt+=2.8
   }
 }
 function plot(log,v){
   const c=$('flightChart').getContext('2d'),W=720,H=230,left=58,bottom=206;
   const t=log.time*v/1000,[x,y,z]=Telemetry.sample(log,t);
   const X=d=>left+d/364*(W-left-20), Y=(p,i)=>i?156-p*9.2:65-p*5.4;
   c.clearRect(0,0,W,H);c.fillStyle='#081017';c.fillRect(0,0,W,H);
   c.font='18px monospace';c.fillStyle='#94b2b9';
   c.fillText('横移',7,72);c.fillText('升降',7,163);
   function line(x0,y0,x1,y1,color,width=1){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()
   }
   for(const h of [28,65,103,119,156,195])line(left,h,W-20,h,h===65||h===156?'#3e5f69':'#1c313a');
   Escape.layout.forEach(([d],i)=>{
    const g=log.laps[i];if(!g)return;
    const u=X(d);line(u,19,u,bottom,'#34515d');
    c.fillStyle=g[1]==='miss'?'#efad99':'#a4ebc4';c.fillText('0'+(i+1),u-12,17)
   });
   ['#f4b47b','#8fdef0'].forEach((color,i)=>{
    c.strokeStyle=color;c.lineWidth=3;c.beginPath();
    log.trace.forEach((p,j)=>c[j?'lineTo':'moveTo'](X(p[3]),Y(p[1+i],i)));
    c.stroke();
    c.beginPath();c.arc(X(z),Y(i?y:x,i),5,0,Math.PI*2);c.fillStyle=color;c.fill();
   });
   line(X(z),23,X(z),bottom,'#d3fbf8');
   write('scrubRead',t.toFixed(2)+' s · '+Math.round(z)+' m');
   const current=log.laps.findIndex(g=>Math.abs(g[0]-t)<.11);
   Array.from($('splits').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(current===i)));
 }
 function showReport(log,old,newBest){
   report=log;show('flightLog',true);
   write('logSummary',newBest?'个人最佳':old?'对比个人最佳':'本次飞行');
   $('scrub').value=0;
   $('splits').replaceChildren(...log.laps.map(([t,k,d],i)=>{
    const b=document.createElement('button');b.type='button';b.dataset.kind=k;
    const delta=old?t-old.laps[i][0]:0;
    const split=old?(delta>0?'+':'')+delta.toFixed(2)+'s':t.toFixed(2)+'s';
    b.textContent=pad(i+1)+' '+(k==='perfect'?'◆':k==='miss'?'×':'✓')+' '+split;
    b.title='第 '+(i+1)+' 环：偏离环心 '+d.toFixed(2)+' 米'+(old?'，过环时间较最佳 '+split:'');
    b.onclick=()=>{$('scrub').value=Math.round(t/log.time*1000);plot(log,Number($('scrub').value))};return b
   }));
   plot(log,0)
 }
 $('scrub').oninput=()=>{if(report)plot(report,Number($('scrub').value))};
 function modal(kind){
   clear();panel=kind;release();show('modal',true);
   if(ambient)ambient.gain.value=.004;
   const inGame=mode==='game',won=flight?.end==='safe',end=kind==='end';
   for(const k of ['mapPanel','help','prefs','debrief'])show(k,k===kind||k==='debrief'&&end);
   show('flightLog',false);
   show('pauseSettings',kind==='pause');show('restartFlight',end&&!!flight);
   write('restartFlight',flight?.storm?'重跑风暴跃迁':flight?.route==='wreck'?'重跑残骸航道':'再飞一次 · 不计全程纪录');
   show('leave',(inGame||kind==='help')&&!(end&&flight?.route==='wreck'));
   write('chapter',({mapPanel:'U–07   /   LAYOUT',help:'MISSION   /   07',prefs:'SYSTEM',pause:'STANDBY',end:won?'SIGNAL RECEIVED':'LINK LOST'})[kind]);
   write('title',({mapPanel:'观测站平面图',help:'任务简报',prefs:'声音与画面',pause:'任务暂停',end:won?(flight?.storm?'跃迁成功':flight?.route==='wreck'?'残骸航道通过':'撤离成功'):flight?.end==='wreck'?'船体损毁':flight?.end==='drift'?'返航信号不足':s.end==='timeout'?'错过撤离窗口':'信号中断'})[kind]);
   write('confirm',end?(flight?.route==='wreck'?'返回主界面':'从观测站重来'):inGame?'返回任务':kind==='help'?'进入观测站':'完成');
   if(kind==='mapPanel')map();
   if(end){
     const alt=flight?.route==='wreck';
     const grade=won?(alt?(flight.shortcut>=3&&flight.hits===4&&!flight.damage?'S':flight.hits===4?'A':'B'):Escape.grade(flight,s.integrity,retry)):'';
     const bestKey=flight?.storm?'stormBest':'wreckBest';
     if(alt&&won&&!flight.damage&&flight.hits===4){options[bestKey]=Math.min(options[bestKey]||Infinity,flight.age);save()}
     const total=s.t+(flight?.age||0);
     if(won){
       if(!retry){
        options.bestReturn=Math.min(options.bestReturn||Infinity,total);
        if(!options.bestRank||grade<options.bestRank)options.bestRank=grade;
        save()
       }
       motif([[146.83,0,2.2,.19],[220,.21,2.2,.13],[293.66,.48,2.6,.14],[440,.88,2.3,.1],[587.33,1.2,2.5,.12]])
     }else chime(320,54,1.24,.11);
     const box=$('debrief');box.replaceChildren();
     if(grade){
       const rank=document.createElement('div'),letter=document.createElement('b');
       rank.className='rank';letter.textContent=grade;
       rank.append(letter, alt&&grade==='S'?'无伤穿越 · 至少三道金门':grade==='S'?'同步轨道 · 全程无重试':grade==='A'?'完整航线 · 4 道已通过':'返航航线 · 救生舱已回收');box.append(rank)
     }
     for(const line of [
       alt?(won?'航道已通过。试着用金门补能，或走蓝门练习无伤。':'绕开红线标出的实体残骸；每组通过一个门就行。') :
       won?'地球收到了完整的观测数据。第七观测站失联 19 天后，救生舱进入返航轨道。':
       flight?'至少需要穿过两道引导环。用下方定位框把琥珀点（救生舱）移向蓝圈（环心），可以直接重飞。':
       s.end==='timeout'?'系统上线后，立即返回观测厅，沿北侧绿灯廊桥前进，在终点按住撤离键。':'巡检机充能时，侧移避开干扰。匹配圆环颜色发射脉冲，可让它短暂休眠。',
       flight?'通过 '+flight.hits+'/4　精准 '+flight.perfect+'/4　返航 '+stopwatch(flight.age):'任务用时 '+time(s.t),
       alt?'金门 '+flight.shortcut+'/4　碰撞 '+flight.damage+' 次　船体 '+flight.hull+'%':'',
       alt&&options[bestKey]?'本机最快无伤全通 '+stopwatch(options[bestKey]):'',
       !retry&&flight?'本次全程 '+time(total)+'　出站稳定度 '+s.integrity+'%':'',
       retry&&!alt?'飞行演练 · 不计入全程纪录':'',
       !alt&&options.bestReturn?'本机最快 '+time(options.bestReturn)+'　最高 '+options.bestRank+' 级':''
     ])if(line){const p=document.createElement('p');p.textContent=line;box.append(p)}
     if(flight&&!alt){
      const log=Telemetry.capture(flight),newBest=won&&Telemetry.beats(log,bestFlight);
      if(newBest){bestFlight=log;try{Telemetry.persist(localStorage,log)}catch{}}
      showReport(log,opponent,newBest)
     }
   }
   $('panel').scrollTop=0
 }
 function resume(){
   clear();panel='';show('modal',false);
   if(mode==='game'){audio();if(!flight)lock();if(ambient)ambient.gain.value=flight?.038:.023}
 }
 function map(){
   const c=$('chart').getContext('2d');
   c.clearRect(0,0,720,540);c.save();c.translate(360,310);
   const scale=16;
   function label(x,z,text,col='#eeeeec'){
    c.fillStyle=col;c.font='bold 21px Arial,sans-serif';c.textAlign='center';c.fillText(text,x*scale,z*scale)
   }
   for(const [l,r,t,f] of Station.rooms){
     c.fillStyle='#1b303a';c.fillRect(l*scale,t*scale,(r-l)*scale,(f-t)*scale)
   }
   c.strokeStyle='#9dabb0';c.lineWidth=3;
   for(const [l,r,t,f] of Station.partitions){c.beginPath();c.moveTo(l*scale,t*scale);c.lineTo(r*scale,f*scale);c.stroke()}
   for(const [x,z,w,d] of Station.gear){c.fillStyle='#3a515c';c.fillRect((x-w/2)*scale,(z-d/2)*scale,w*scale,d*scale)}
   for(const o of s.items){c.fillStyle=Station.done(s,o)?'#79deb0':o.tone?'#83dfff':'#ffc375';c.beginPath();c.arc(o.x*scale,o.z*scale,7,0,Math.PI*2);c.fill()}
   label(0,-17.8,'北 · 撤离');label(0,3,'观测厅');label(0,10,'起点');
   label(-13,-.7,'A 冷却井','#fdbc78');label(13,-.7,'B 供电间','#8bdfff');
   label(-13,1.3,s.A?'已上线':'双阀联动');label(13,1.3,s.B?'已上线':'按序接入');
   c.translate(s.x*scale,s.z*scale);c.rotate(s.yaw);
   c.fillStyle='#fff';c.strokeStyle='#000';c.beginPath();c.moveTo(0,-18);c.lineTo(-11,12);c.lineTo(0,7);c.lineTo(11,12);c.closePath();c.stroke();c.fill();c.restore();
   write('mapGoal','白色箭头是你。'+Station.objective(s)+'。')
 }
 $('storm').onclick=()=>{s=Station.create();launch(true,'storm')};
 $('wreck').onclick=()=>{s=Station.create();launch(true,'wreck')};
 $('training').onclick=()=>{s=Station.create();launch(true)};
 $('begin').onclick=start;$('brief').onclick=()=>modal('help');$('settings').onclick=$('pauseSettings').onclick=()=>modal('prefs');
 $('pause').onclick=()=>modal('pause');$('showmap').onclick=()=>modal('mapPanel');$('leave').onclick=menu;
 $('restartFlight').onclick=()=>launch(true,flight?.storm?'storm':flight?.route||'normal');
 $('confirm').onclick=()=>panel==='end'&&flight?.route==='wreck'?menu():panel==='help'||panel==='end'?start():resume();
 function active(){return mode==='game'&&!panel&&!(flight?flight.end:s.end)}
 document.addEventListener('pointerlockchange',()=>{
   const was=locked;locked=document.pointerLockElement===hud;
   // Some browsers re-center the pointer on capture. Ignore that first warping event.
   if(locked)unlockAt=performance.now()+140;
   if(locked&&!active())release();
   else if(was&&!locked&&active())modal('pause')
 });
 document.addEventListener('pointerlockerror',()=>{locked=false});
 function look(dx,dy){
   const k=options.sens*.000024*(coarse?1.68:1);
   s.yaw+=dx*k;s.pitch=Station.limits(s.pitch-dy*k,-1.23,1.23)
 }
 document.addEventListener('mousemove',e=>{if(locked&&active()&&performance.now()>unlockAt&&Math.abs(e.movementX)<innerWidth*.45&&Math.abs(e.movementY)<innerHeight*.45)look(e.movementX,e.movementY)});
 hud.oncontextmenu=e=>e.preventDefault();
 hud.onpointerdown=e=>{
   if(flight||!active()||e.target!==hud)return;
   if(e.button===2){Station.toggle(s);return}
   if(e.button!==0)return;
   if(locked){Station.pulse(s);return}
   if(drag===null){
    hud.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,len:0};
   }
 };
 hud.onpointermove=e=>{
   if(!active()||locked||!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   drag.len+=Math.abs(dx)+Math.abs(dy);look(dx,dy);drag.x=e.clientX;drag.y=e.clientY
 };
 hud.onpointerup=e=>{
   if(active()&&drag?.id===e.pointerId){if(drag.len<7&&!coarse)Station.pulse(s);drag=null}
 };
 hud.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null};
 $('boost').onpointerdown=e=>{
   if(!flight||!active())return;
   e.currentTarget.setPointerCapture(e.pointerId);pressedBoost=true
 };
 $('boost').onpointerup=$('boost').onpointercancel=$('boost').onlostpointercapture=()=>{pressedBoost=false};
 $('brake').onpointerdown=e=>{
   if(!flight?.storm||!active())return;
   e.currentTarget.setPointerCapture(e.pointerId);pressedBrake=true
 };
 $('brake').onpointerup=$('brake').onpointercancel=$('brake').onlostpointercapture=()=>{pressedBrake=false};
 $('switch').onpointerdown=()=>{if(active())Station.toggle(s)};
 $('pulse').onpointerdown=e=>{
   if(!active())return;e.currentTarget.setPointerCapture(e.pointerId);
   if(Station.nearExit(s))keys.add('KeyE');else Station.pulse(s,true)
 };
 $('pulse').onlostpointercapture=$('pulse').onpointercancel=$('pulse').onpointerup=()=>keys.delete('KeyE');
 const move=$('move');
 function joystick(e){
   const r=move.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2;
   const magnitude=Math.max(r.width*.36,Math.hypot(x,y));
   stick.side=x/magnitude;stick.forward=-y/magnitude;
   $('nub').style.transform='translate('+stick.side*30+'px,'+(-stick.forward*30)+'px)'
 }
 move.onpointerdown=e=>{move.setPointerCapture(e.pointerId);joystick(e)};
 move.onpointermove=e=>{if(move.hasPointerCapture(e.pointerId))joystick(e)};
 move.onpointerup=move.onpointercancel=move.onlostpointercapture=()=>{stick.forward=stick.side=0;$('nub').style.transform=''};
 window.addEventListener('keydown',e=>{
   if(e.repeat)return;
   if(panel){
     if((e.code==='Escape'||e.code==='KeyM'&&panel==='mapPanel')&&panel!=='end')resume();
     return
   }
   if(!active())return;
   if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
   if(e.code==='Escape'||e.code==='KeyP')return modal('pause');
   if(flight){keys.add(e.code);return}
   if(e.code==='KeyM')return modal('mapPanel');
   if(e.code==='KeyQ')Station.toggle(s);
   if(e.code==='Space')Station.pulse(s);
   keys.add(e.code)
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 function suspend(){if(active())modal('pause');else clear()}
 window.addEventListener('blur',suspend);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else last=0});
 window.addEventListener('resize',setup);
 $('viewport').addEventListener('webglcontextlost',e=>{e.preventDefault();suspend();show('fault',true)});
 const down=k=>Number(keys.has(k));
 function refresh(){
   const room=Station.room(s),o=Station.aim(s,coarse),near=Station.nearExit(s);
   write('location',Station.rooms[room]?.[4]||'舱室通道');write('goal',Station.objective(s));
   write('systems','A 冷却 '+(s.A?'在线':'离线')+'　/　B 供电 '+(s.B?'在线':'离线'));
   const [x,z]=Station.track(s),angle=Math.atan2(x-s.x,s.z-z)-s.yaw;
   $('bearing').style.transform='rotate('+angle+'rad)';write('meters',Math.round(Math.hypot(x-s.x,z-s.z))+' m');
   show('nav',!near);
   write('clock',s.escape>0?'撤离 '+s.escape.toFixed(1)+' s':'');
   $('reticle').classList.toggle('hit',!!o&&o.tone===s.band);
   write('target',o?o.name+' · '+Station.tones[o.tone]+(o.tone===s.band?'':coarse?' / 切频':' / Q 切频'):'');
   const alarm=s.probes.some(p=>!p.off&&p.charge>.52);
   write('warning',alarm?'巡检机充能 · 侧移或干扰':s.lock>0?'调谐器冷却中':'');
   if(toast<=0)write('message','');
   write('instruction',near?(coarse?'按住「撤离」':'按住 E 撤离')+'　'+Math.min(100,Math.floor(100*s.hold/1.35))+'%':
    room===0&&!s.A&&!s.B&&s.t<13?(coarse?'转向两侧舱门 · 对准圆环后点调谐':'对准舱门圆环 · 左键调谐 / Q 切频'):
    s.t<18&&room===1&&!locked&&!coarse?'拖动鼠标转向，或使用方向键与空格':'');
   write('pulse',near?'撤离':'调谐');
   write('status',s.integrity);$('health').style.width=s.integrity+'%';
   $('health').style.background=s.integrity>34?'#a4eacf':'#ff9067';
   write('freq',Station.tones[s.band]+'频段　'+Math.floor(s.heat*100)+'% 热');
   $('temp').style.width=Math.max(1,s.heat*100)+'%';
   hud.style.setProperty('--band',s.band?'#87e5ff':'#ffc27d');
   $('flash').style.opacity=options.reduce?0:Math.max(0,injury*2)
 }
 function frame(now){
   const dt=last?Math.min(.2,(now-last)*.001):0;last=now;
   if(!document.hidden&&!panel){
     if(flight){
       const x=stick.side+Math.max(down('KeyD'),down('ArrowRight'))-Math.max(down('KeyA'),down('ArrowLeft'));
       const y=stick.forward+Math.max(down('KeyW'),down('ArrowUp'))-Math.max(down('KeyS'),down('ArrowDown'));
       let remain=dt;
       while(remain>0){const sub=Math.min(remain,1/60);Escape.tick(flight,sub,x,y,pressedBoost||keys.has('Space'),pressedBrake||keys.has('ShiftLeft')||keys.has('ShiftRight'));remain-=sub}
       flightEvents(dt);refreshFlight();world.flight(flight,opponent);
       if(flight.end)modal('end')
     }else{
     if(active()){
       const input={forward:stick.forward+down('KeyW')-down('KeyS'),side:stick.side+down('KeyD')-down('KeyA'),
         turn:down('ArrowRight')-down('ArrowLeft'),look:down('ArrowUp')-down('ArrowDown'),
         run:down('ShiftLeft')||down('ShiftRight'),interact:down('KeyE')};
       let remain=dt;
       while(remain>0){const sub=Math.min(remain,1/60);Station.tick(s,sub,input);remain-=sub}
       if(s.walk>stepAt+.93){stepAt=s.walk;chime(113,43,.13,.075,'triangle')}
       toast-=dt;injury-=dt;process();refresh()
     }
     world.draw(s,mode,dt);
     if(s.end==='launch')launch();
     else if(s.end)modal('end')
     }
   }
   requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
})();
