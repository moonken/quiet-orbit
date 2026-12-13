// Return corridor: fixed-step, deterministic drift and gate crossings.
const Escape=(()=>{
 const layout=[[98,-3.1,1.7],[175,3.4,-1.75],[250,-2.8,-1.15],[328,3.15,1.85]];
 const wreckLayout=[[98,-4.1,1.25,4.25,-2.2],[175,4.2,-1.15,-4.35,2.32],[250,-4.1,-1.3,4.32,2.24],[328,4.1,1.4,-4.28,-2.24]];
 // x, y, downrange z, full width, height, depth. Rendering and collision share these exact dimensions.
 const debris=wreckLayout.flatMap(([z,x,y,u,v],i)=>[
  [0,0,z-2,2.65,8.3,6],
  [u,v+Math.sign(v)*1.74,z+1,3.82,.72,7.4],
  [x,y-Math.sign(y)*3.08,z-3,3.92,1.23,6.4]
 ]);
 const slim=1.36,wreckRadius=2.44;
 const gateRadius=2.72, bounds=[6.75,3.9], cruise=18, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 function create(route='normal'){const storm=route==='storm',wreck=route!=='normal';return {route:wreck?'wreck':'normal',storm,brake:false,velocity:0,damage:0,hull:100,touch:0,shortcut:0,collided:[],age:0,d:0,x:0,y:0,vx:0,vy:0,hits:0,perfect:0,next:0,end:'',energy:.72,boost:false,recharge:false,trace:[[0,0,0,0]],recordAt:.1,events:[],gates:(wreck?wreckLayout:layout).map(([z,x,y,altX,altY])=>({z,x,y,altX,altY,res:''}))}}
 function gate(f){return f.gates[f.next]}
 const spins=[[.22,.30],[1.1,-.33],[-.62,.36],[2.05,-.39]];
 function angle(f,i,t=f.age){return f.storm?spins[i][0]+spins[i][1]*t:0}
 function rotate(x,y,a){const c=Math.cos(a),s=Math.sin(a);return [x*c-y*s,x*s+y*c]}
 function pose(f,i,t=f.age){
   const g=f.gates[i],a=angle(f,i,t);
   return {blue:rotate(g.x,g.y,a),gold:rotate(g.altX||0,g.altY||0,a)}
 }
 function impact(x,y,z,a,b,c,box){
   let near=0,far=1;
   for(const [u,v,mid,half] of [[x,a,box[0],box[3]*.5+.43],[y,b,box[1],box[4]*.5+.30],[z,c,box[2],box[5]*.5+.8]]){
    const delta=v-u;
    if(Math.abs(delta)<1e-9){if(Math.abs(u-mid)>half)return false;continue}
    const t=(mid-half-u)/delta,q=(mid+half-u)/delta;
    near=Math.max(near,Math.min(t,q));far=Math.min(far,Math.max(t,q));
    if(far<near)return false
   }
   return true
 }
 function tick(f,dt,side=0,up=0,thrust=false,braking=false){
  if(f.end||!dt||!Number.isFinite(dt)||dt<0)return;
  f.age+=dt;
  if(f.age<1.65){
   if(f.age>=f.recordAt){f.trace.push([Math.round(f.age*1000)/1000,0,0,0]);f.recordAt=f.age+.1}
   return
  }
  const ax=clamp(side,-1,1), ay=clamp(up,-1,1), n=Math.max(1,Math.hypot(ax,ay));
  const blend=1-Math.exp(-6.2*dt);
  const d=f.d,x=f.x,y=f.y;
  f.vx+=(ax*5.5/n-f.vx)*blend;
  f.vy+=(ay*5.0/n-f.vy)*blend;
  f.x=clamp(x+f.vx*dt,-bounds[0],bounds[0]);f.y=clamp(y+f.vy*dt,-bounds[1],bounds[1]);
  if(!thrust)f.recharge=false;
  f.touch=Math.max(0,f.touch-dt);
  f.brake=f.storm&&braking;
  f.boost=!f.brake&&f.touch<=0&&thrust&&!f.recharge&&f.energy>0;
  f.energy=clamp(f.energy+(f.boost?-.34:(!thrust||f.brake)?.088:0)*dt,0,1);
  if(f.energy<=0)f.recharge=true;
  f.velocity=cruise*(1+.25*Math.min(1,f.d/350))*(f.brake?.52:f.boost?1.55:1)*(f.touch>0?.62:1);
  f.d=Math.min(364,f.d+f.velocity*dt);
  if(f.route==='wreck'&&f.touch<=0){
   for(let i=0;i<debris.length;i++){
    if(f.collided.includes(i)||Math.abs(debris[i][2]-d)>10)continue;
    const n=Math.floor(i/3),p=rotate(x,y,-angle(f,n,f.age-dt)),q=rotate(f.x,f.y,-angle(f,n));
    if(!impact(...p,d,...q,f.d,debris[i]))continue;
    f.collided.push(i);f.touch=1.15;f.hull=Math.max(0,f.hull-35);f.energy=Math.max(0,f.energy-.25);f.damage++;
    f.events.push({type:'impact'});break
   }
  }
  while(gate(f)&&f.d>=gate(f).z){
   const g=gate(f),a=(g.z-d)/(f.d-d),px=x+(f.x-x)*a,py=y+(f.y-y)*a;
   const points=pose(f,f.next,f.age-dt*(1-a));
   const off=Math.hypot(px-points.blue[0],py-points.blue[1]),alt=f.route==='wreck'?Math.hypot(px-points.gold[0],py-points.gold[1]):Infinity;
   const cut=alt<slim,err=Math.min(off,alt),cap=f.route==='wreck'?wreckRadius:gateRadius;
   g.at=f.age-dt*(1-a);g.err=err;g.cut=cut;
   g.res=cut?(alt<.73?'perfect':'hit'):off<.98?'perfect':off<cap?'hit':'miss';
   if(cut){f.shortcut++;f.energy=Math.min(1,f.energy+.43)}
   f.next++;if(g.res!=='miss')f.hits++;if(g.res==='perfect'){f.perfect++;f.energy=Math.min(1,f.energy+.21)}
   f.events.push({type:g.res,index:f.next,cut});
  }
  if(f.hull<=0)f.end='wreck';
  else if(f.d>=364)f.end=f.hits>=2?'safe':'drift';
  if(f.age>=f.recordAt||f.end){
    const sample=[f.age,f.x,f.y,f.d].map(a=>Math.round(a*1000)/1000);
    if(sample[0]<=f.trace.at(-1)[0])f.trace[f.trace.length-1]=sample;else f.trace.push(sample);
    f.recordAt=f.age+.1;
  }
 }
 function grade({hits,perfect},integrity,retry=false){
  return !retry&&hits===layout.length&&perfect>=2&&integrity>=80?'S':hits===layout.length?'A':'B'
 }
 return {create,tick,gate,grade,layout,gateRadius,bounds,wreckLayout,wreckRadius,slim,debris,impact,angle,pose};
})();
if(typeof module!=='undefined')module.exports=Escape;
