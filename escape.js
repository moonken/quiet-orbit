// Return corridor: fixed-step, deterministic drift and gate crossings.
const Escape=(()=>{
 const layout=[[98,-3.1,1.7],[175,3.4,-1.75],[250,-2.8,-1.15],[328,3.15,1.85]];
 const gateRadius=2.72, bounds=[6.75,3.9], cruise=18, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 function create(){return {age:0,d:0,x:0,y:0,vx:0,vy:0,hits:0,perfect:0,next:0,end:'',energy:.72,boost:false,recharge:false,trace:[[0,0,0,0]],recordAt:.1,events:[],gates:layout.map(([z,x,y])=>({z,x,y,res:''}))}}
 function gate(f){return f.gates[f.next]}
 function tick(f,dt,side=0,up=0,thrust=false){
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
  f.boost=thrust&&!f.recharge&&f.energy>0;
  f.energy=clamp(f.energy+(f.boost?-.34:!thrust?.088:0)*dt,0,1);
  if(f.energy<=0)f.recharge=true;
  f.d=Math.min(364,f.d+cruise*dt*(1+.25*Math.min(1,f.d/350))*(f.boost?1.55:1));
  while(gate(f)&&f.d>=gate(f).z){
   const g=gate(f),a=(g.z-d)/(f.d-d),err=Math.hypot(x+(f.x-x)*a-g.x,y+(f.y-y)*a-g.y);
   g.at=f.age-dt*(1-a);g.err=err;g.res=err<.98?'perfect':err<gateRadius?'hit':'miss';
   f.next++;if(g.res!=='miss')f.hits++;if(g.res==='perfect'){f.perfect++;f.energy=Math.min(1,f.energy+.21)}
   f.events.push({type:g.res,index:f.next});
  }
  if(f.d>=364)f.end=f.hits>=2?'safe':'drift';
  if(f.age>=f.recordAt||f.end){
    const sample=[f.age,f.x,f.y,f.d].map(a=>Math.round(a*1000)/1000);
    if(sample[0]<=f.trace.at(-1)[0])f.trace[f.trace.length-1]=sample;else f.trace.push(sample);
    f.recordAt=f.age+.1;
  }
 }
 function grade({hits,perfect},integrity,retry=false){
  return !retry&&hits===layout.length&&perfect>=2&&integrity>=80?'S':hits===layout.length?'A':'B'
 }
 return {create,tick,gate,grade,layout,gateRadius,bounds};
})();
if(typeof module!=='undefined')module.exports=Escape;
