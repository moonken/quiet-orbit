// All geometry is in station coordinates. East is +X, the airlock is north (-Z).
const Station=(()=>{
 const limits=(x,l,h)=>Math.max(l,Math.min(x,h)),tones=['琥珀','冰蓝'],colors=[0xffaa42,0x66e1ff];
 const rooms=[
  [-7,7,-7,7,'观测厅'],[-2,2,7,12,'对接舱'],[-19,-7,-5,5,'A · 冷却井'],[7,19,-5,5,'B · 供电间'],[-2.2,2.2,-17,-7,'撤离廊桥']
 ];

 const partitions=[
  [-7,-7,-7,-1.7],[-7,-7,1.7,7],[7,7,-7,-1.7],[7,7,1.7,7],
  [-7,-2,7,7],[2,7,7,7],[-2,-2,7,12],[2,2,7,12],[-2,2,12,12],
  [-7,-1.8,-7,-7],[1.8,7,-7,-7],
  [-19,-7,-5,-5],[-19,-7,5,5],[-19,-19,-5,5],
  [7,19,-5,-5],[7,19,5,5],[19,19,-5,5],
  [-2.2,-2.2,-17,-7],[2.2,2.2,-17,-7],[-2.2,2.2,-17,-17]
 ];
 // equipment: center x,z, footprint, height, category
 const gear=[
  [-4,-4.8,3.4,1.05,1.13,'console'],[4,-4.8,3.4,1.05,1.13,'console'],
  [-4.98,4.35,1.7,1.58,2.2,'cargo'],[-3.37,4.83,1.27,1.11,1.08,'cargo'],[5.6,4.88,1.62,1.5,1.3,'cargo'],
  [-11,-3.7,1.5,1.57,4.5,'tank'],[-11,3.7,1.5,1.57,4.5,'tank'],
  [-14.4,-3.9,1.2,1.4,1.2,'cargo'],[-15.3,4,2.4,1,1.18,'console'],
  [11,-3.7,1.65,1.6,4.5,'rack'],[11,3.7,1.65,1.6,4.5,'rack'],
  [14,-3.97,1.8,1.04,1,'console'],[14,3.97,1.4,1.04,1.36,'cargo']
 ];
 const blockers=partitions.map(([l,r,t,b])=>[l-.12,r+.12,t-.12,b+.12,8])
  .concat(gear.map(([x,z,w,d,h])=>[x-w/2,x+w/2,z-d/2,z+d/2,h]));
 const targets=[
  ['doorA',-6.8,1.62,0,0,'冷却舱门'],['doorB',6.8,1.62,0,1,'供电舱门'],
  ['a1',-18.68,1.75,-2.45,0,'冷却阀 01'],['a2',-18.68,1.75,2.45,0,'冷却阀 02'],
  ['b1',18.68,1.76,-2.75,1,'供电 01'],['b2',18.68,1.76,0,0,'供电 02'],['b3',18.68,1.76,2.75,1,'供电 03']
 ];
 const gateBoxes=[[-7.25,-6.85,-1.74,1.74,6],[6.85,7.25,-1.74,1.74,6],[-1.85,1.85,-7.3,-6.8,6]];
 function create(){
  const s={x:0,y:1.62,z:8.8,yaw:0,pitch:0,integrity:100,heat:0,lock:0,cd:0,inv:0,t:0,band:0,walk:0,speed:0,
   doors:[0,0,0],open:[false,false,false],A:false,B:false,first:'',timer:0,seq:0,shots:0,syncs:0,hold:0,
   escape:0,end:'',messages:[],orbs:[],items:targets.map(([id,x,y,z,tone,name])=>({id,x,y,z,tone,name,r:.63})),
   probes:[[-1,1,.4],[1,0,1.9],[1,1,4.8]].map(([side,tone,phase],i)=>({side,tone,phase,
     x:side*13,y:2.2,z:0,off:0,charge:0,wait:2+i*.54,r:.62,name:'失控巡检机',id:'p'+i}))};
  return s
 }
 function notify(s,kind,text='',extra={}){s.messages.push({kind,text,...extra})}
 function room(s){return rooms.findIndex(([x,X,z,Z])=>s.x>=x&&s.x<=X&&s.z>=z&&s.z<=Z)}
 function done(s,o){
   if(o.side)return o.off>0;
   if(o.id==='doorA')return s.open[0];
   if(o.id==='doorB')return s.open[1];
   if(o.id[0]==='a')return s.A||s.first===o.id;
   return s.seq>=Number(o.id[1])
 }
 function obstacles(s){return blockers.concat(gateBoxes.filter((_,i)=>s.doors[i]<.78))}
 function collides(s,x,z){
   if(!rooms.some(([l,r,t,b])=>x>=l&&x<=r&&z>=t&&z<=b))return true;
   return obstacles(s).some(([l,r,t,b])=>x>l-.32&&x<r+.32&&z>t-.32&&z<b+.32)
 }
 function nearExit(s){return s.open[2]&&s.z< -14.35&&Math.abs(s.x)<1.52}
 function objective(s){
  if(s.A&&s.B)return nearExit(s)?'按住交互启动撤离':'穿过观测厅北侧的气闸';
  if(room(s)===2&&!s.A)return s.first?'另一只冷却阀 · '+s.timer.toFixed(1)+' 秒':'在 8 秒内联动两只琥珀阀';
  if(room(s)===3&&!s.B)return '依次激活 01 → 02 → 03  ·  下一组 0'+(s.seq+1);
  if(s.A)return '前往东侧 B 区 · 恢复供电';
  if(s.B)return '前往西侧 A 区 · 恢复冷却';
  return room(s)===1?'前进进入观测厅':'任选 A 或 B，匹配频段开启舱门'
 }
 function track(s){
  if(s.A&&s.B)return s.z<-7?[0,-16]:[0,-7];
  const i=room(s);
  if(i===2&&!s.A)return [-18.68,s.first==='a1'?2.45:-2.45];
  if(i===3&&!s.B)return [18.68,(s.seq-1)*2.75];
  if(i===1)return [0,0];
  if(i===2||i===3)return [Math.sign(s.x)*6,0];
  const dir=s.A||(!s.B&&Math.sin(s.yaw)>.15)?1:-1;
  return [dir*(s.open[dir<0?0:1]?10:7),0]
 }
 function ray(s){
   const cp=Math.cos(s.pitch);
   return {x:Math.sin(s.yaw)*cp,y:Math.sin(s.pitch),z:-Math.cos(s.yaw)*cp}
 }
 // Slab intersections prevent interactions through bulkheads or equipment.
 function distance(s,d,cap=38){
   let best=cap;
   for(const [l,r,t,b,h] of obstacles(s)){
    let lo=0,hi=best;
    for(const [u,v,q,k] of [[l,r,s.x,d.x],[t,b,s.z,d.z],[0,h,s.y,d.y]]){
     if(Math.abs(k)<1e-7){if(q<u||q>v)hi=-1;continue}
     const a=(u-q)/k,c=(v-q)/k;
     lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c))
    }
    if(lo<=hi)best=lo
   }
   return best
 }
 function aim(s,assist=false){
   const d=ray(s),far=distance(s,d),all=s.items.concat(s.probes);
   let best=far,hit=null;
   for(const o of all){
     if(done(s,o))continue;
     const x=o.x-s.x,y=o.y-s.y,z=o.z-s.z,t=x*d.x+y*d.y+z*d.z;
     const r=o.r+Math.min(.44,Math.max(0,t)*(assist?.026:.011));
     if(t<.1||t>best+.14)continue;
     if(x*x+y*y+z*z-t*t<r*r){hit=o;best=t}
   }
   return hit
 }
 function toggle(s){if(!s.end){s.band=1-s.band;notify(s,'switch',tones[s.band]+'频段')}}
 function restore(s,key){
   s[key]=true;s.integrity=Math.min(100,s.integrity+18);s.open[2]=s.A&&s.B;if(s.open[2])s.escape=32;
   for(const p of s.probes)if((p.side<0)===(key==='A'))p.off=Infinity;
   s.orbs=s.orbs.filter(b=>(b.x<0)!==(key==='A'));
   notify(s,'restore',s.open[2]?'双系统上线 · 北侧气闸已开启':(key==='A'?'冷却上线 · 调谐器升温减缓':'供电上线 · 干扰伤害减半'))
 }
 function pulse(s,assist=false){
   if(s.end||s.cd>0||s.lock>0)return;
   s.shots++;s.cd=.25;s.heat+=s.A?.145:.217;
   const o=aim(s,assist),d=ray(s),far=distance(s,d);
   notify(s,'pulse','',{tone:s.band,point:o?{x:o.x,y:o.y,z:o.z}:{x:s.x+d.x*far,y:s.y+d.y*far,z:s.z+d.z*far}});
   if(s.heat>=1){s.heat=1;s.lock=1.48;notify(s,'alert','调谐器过热 · 等待冷却')}
   if(!o)return;
   if(!o.side&&!o.id.startsWith('door')&&Math.hypot(s.x-o.x,s.z-o.z)>9.5){notify(s,'alert','超出范围 · 进入舱室靠近节点');return}
   if(o.tone!==s.band){notify(s,'alert','频段不符 · 切换至'+tones[o.tone]);return}
   if(o.side){o.off=7;o.charge=0;o.wait=2;s.syncs++;notify(s,'sync','巡检机休眠 7 秒');return}
   if(o.id.startsWith('door')){s.open[o.id==='doorA'?0:1]=true;notify(s,'door',o.name+'已开启');return}
   if(o.id[0]==='a'){
     if(!s.first){s.first=o.id;s.timer=8;notify(s,'sync','已锁定 · 8 秒内联动另一只阀')}
     else{s.timer=0;restore(s,'A')}
   }else{
     if(Number(o.id[1])!==s.seq+1){s.seq=0;notify(s,'alert','顺序错误 · 请从 01 重新接入');return}
     if(++s.seq===3)restore(s,'B');
     else notify(s,'sync','已接入 · 下一组 0'+(s.seq+1))
   }
 }
 function tick(s,dt,input={}){
  if(s.end)return;
  s.t+=dt;
  for(const k of ['inv','lock','cd'])s[k]=Math.max(0,s[k]-dt);
  s.heat=Math.max(0,s.heat-dt*(s.lock>0?.73:.26));
  if(s.timer>0&&(s.timer-=dt)<=0){s.first='';notify(s,'alert','冷却联动超时 · 请重新配对')}
  s.doors.forEach((v,i)=>{if(s.open[i])s.doors[i]=Math.min(1,v+dt*1.3)});
  s.yaw+=(input.turn||0)*dt*1.84;s.pitch=limits(s.pitch+(input.look||0)*dt*1.28,-1.23,1.23);
  const f=input.forward||0,a=input.side||0,speed=(input.run?5.75:3.55)/Math.max(1,Math.hypot(f,a));
  const x=s.x+(f*Math.sin(s.yaw)+a*Math.cos(s.yaw))*dt*speed;
  const z=s.z+(a*Math.sin(s.yaw)-f*Math.cos(s.yaw))*dt*speed;
  const oldX=s.x,oldZ=s.z;
  if(!collides(s,x,s.z))s.x=x;if(!collides(s,s.x,z))s.z=z;
  const len=Math.hypot(s.x-oldX,s.z-oldZ);s.walk+=len;s.speed=len/dt;
  for(const o of s.probes){
    if(o.off>0){o.off-=dt;continue}
    const u=s.t*.82+o.phase;
    o.x=o.side*(13.45+Math.cos(u*.85)*1.95);o.y=2.26+.69*Math.sin(u*1.47);o.z=2.56*Math.sin(u);
    if(room(s)!==(o.side<0?2:3)){o.charge=0;continue}
    if(o.wait>0){o.wait-=dt;continue}
    const x=s.x-o.x,y=s.y-o.y,z=s.z-o.z,n=Math.hypot(x,y,z)||1;
    if(distance(s,{x:-x/n,y:-y/n,z:-z/n},n)<n-.02){o.charge=0;continue}
    o.charge+=dt;
    if(o.charge>=1.65){
      o.charge=0;o.wait=2.35;
      s.orbs.push({x:o.x,y:o.y,z:o.z,vx:x/n*3.95,vy:y/n*3.95,vz:z/n*3.95,age:0});
      notify(s,'orb')
    }
  }
  for(const b of s.orbs){
   b.age+=dt;b.x+=dt*b.vx;b.y+=dt*b.vy;b.z+=dt*b.vz;
   if(Math.hypot(b.x-s.x,b.z-s.z)<.62&&Math.abs(b.y-s.y)<.84){
     b.age=6;
     if(s.inv<=0){s.integrity=Math.max(0,s.integrity-(s.B?8:16));s.inv=.86;notify(s,'damage','信号干扰 · 稳定度 -'+(s.B?8:16))}
   }else if(collides(s,b.x,b.z))b.age=6;
  }
  s.orbs=s.orbs.filter(o=>o.age<4);
  if(s.integrity<=0){s.end='lost';return}
  if(s.open[2]&&(s.escape-=dt)<=0){s.end='timeout';return}
  s.hold=nearExit(s)&&input.interact?s.hold+dt:0;
  if(s.hold>=1.35)s.end='launch'
 }
 return {rooms,gear,partitions,tones,colors,limits,create,aim,ray,tick,pulse,toggle,done,nearExit,room,track,objective,collides}
})();
if(typeof module!=='undefined')module.exports=Station;
