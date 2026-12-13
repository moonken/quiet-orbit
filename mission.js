(()=>{
 const $=id=>document.getElementById(id),show=(id,b)=>$(id).hidden=!b;
 const write=(id,str)=>{if($(id).textContent!==String(str))$(id).textContent=str};
 const pad=x=>String(x).padStart(2,'0'),time=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
 const coarse=matchMedia('(pointer:coarse)').matches;
 const options={low:false,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,sens:100,sound:true,best:0};
 try{Object.assign(options,JSON.parse(localStorage.getItem('quiet-orbit.settings-v1')||'{}'))}catch{}
 function save(){try{localStorage.setItem('quiet-orbit.settings-v1',JSON.stringify(options))}catch{}}
 let world;
 try{world=new Visuals($('viewport'))}catch(err){show('fault',true);console.error(err);return}
 let s=Station.create(),mode='menu',panel='',last=0,toast=0,injury=0,stepAt=0,drag=null,locked=false;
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
   keys.clear();drag=null;stick.forward=stick.side=0;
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
   $('flash').style.opacity=0
 }
 function menu(){release();s=Station.create();view('menu');if(ambient)ambient.gain.value=0}
 function start(){
   s=Station.create();view('game');audio();lock();injury=toast=stepAt=0;
   if(ambient)ambient.gain.value=.023;
   inform(coarse?'左侧摇杆移动 · 在右侧空白处滑动转向':'向前进入观测厅 · 左右两侧各有一扇舱门',4.3);
   refresh()
 }
 function modal(kind){
   clear();panel=kind;release();show('modal',true);
   if(ambient)ambient.gain.value=.004;
   const inGame=mode==='game',won=s.end==='safe',end=kind==='end';
   for(const k of ['mapPanel','help','prefs','debrief'])show(k,k===kind||k==='debrief'&&end);
   show('pauseSettings',kind==='pause');show('leave',inGame||kind==='help');
   write('chapter',({mapPanel:'U–07   /   LAYOUT',help:'MISSION   /   07',prefs:'SYSTEM',pause:'STANDBY',end:won?'SIGNAL RECEIVED':'LINK LOST'})[kind]);
   write('title',({mapPanel:'观测站平面图',help:'任务简报',prefs:'声音与画面',pause:'任务暂停',end:won?'撤离成功':s.end==='timeout'?'错过撤离窗口':'信号中断'})[kind]);
   write('confirm',end?'重新执行任务':inGame?'返回任务':kind==='help'?'进入观测站':'完成');
   if(kind==='mapPanel')map();
   if(end){
     if(won){options.best=Math.min(options.best||Infinity,s.t);save();chime(294,884,1.8,.11);chime(440,660,2,.1)}
     else chime(320,54,1.24,.11);
     $('debrief').replaceChildren();
     for(const line of [
       won?'气闸闭合，救生舱脱离观测站。19 天来，地球第一次收到了完整的观测数据。':s.end==='timeout'?'系统全部上线后，立即返回观测厅，沿北侧绿灯廊桥前进。在终点按住撤离键。':'巡检机充能时，侧移避开干扰。匹配巡检机圆环的颜色发射，可让它短暂休眠。',
       '任务用时 '+time(s.t)+'　脉冲 '+s.shots+' 次　休眠 '+s.syncs+' 次',
       options.best?'最快撤离 '+time(options.best):''
     ])if(line){const p=document.createElement('p');p.textContent=line;$('debrief').append(p)}
   }
   $('panel').scrollTop=0
 }
 function resume(){
   clear();panel='';show('modal',false);
   if(mode==='game'){audio();lock();if(ambient)ambient.gain.value=.023}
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
 $('begin').onclick=start;$('brief').onclick=()=>modal('help');$('settings').onclick=$('pauseSettings').onclick=()=>modal('prefs');
 $('pause').onclick=()=>modal('pause');$('showmap').onclick=()=>modal('mapPanel');$('leave').onclick=menu;
 $('confirm').onclick=()=>panel==='help'||panel==='end'?start():resume();
 function active(){return mode==='game'&&!panel&&!s.end}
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
   if(!active()||e.target!==hud)return;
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
     if(s.end)modal('end')
   }
   requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
})();
