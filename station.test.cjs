const assert=require('node:assert/strict');
const S=require('./station.js');
function game(){
 const s=S.create();
 function advance(t,input={}){
  while(t>0){
   const dt=Math.min(t,1/60);t-=dt;S.tick(s,dt,input)
  }
 }
 function walk(m){advance(Math.abs(m)/3.55,{forward:Math.sign(m)})}
 function face(yaw){
  const delta=yaw-s.yaw;
  advance(Math.abs(delta)/1.84,{turn:Math.sign(delta)})
 }
 function hit(id){
  const o=s.items.find(e=>e.id===id);
  face(Math.atan2(o.x-s.x,s.z-o.z));
  for(let n=0;n<3;n++){
   const a=S.aim(s);
   assert.ok(a,'No visible target: '+id);
   if(s.band!==a.tone)S.toggle(s);
   S.pulse(s);advance(.4);
   if(a.id===id)return
  }
  assert.fail('Blocked '+id)
 }
 return {s,advance,walk,face,hit}
}
{
 const {s,walk,face,advance}=game();walk(8.8);face(Math.PI/2);
 S.pulse(s);advance(.6);assert.equal(s.open[1],false);
 walk(11);assert.ok(s.x<7);assert.equal(S.aim(s).id,'doorB');
 S.toggle(s);S.pulse(s);advance(1);assert.ok(s.open[1]);walk(3);assert.equal(S.room(s),3);
}
{
 const {s,advance}=game();
 for(let i=0;i<8;i++){S.pulse(s);advance(.26)}
 assert.ok(s.lock>0);const n=s.shots;S.pulse(s);assert.equal(s.shots,n);
 advance(2);assert.equal(s.lock,0);assert.equal(s.heat,0)
}
{
 const {s,advance,walk,face,hit}=game();
 walk(8.8);hit('doorA');advance(.6);walk(10.6);
 hit('a1');assert.ok(s.first);advance(8);
 assert.equal(s.first,'');assert.equal(s.A,false);
 assert.ok(s.integrity<100);advance(56);assert.equal(s.end,'lost')
}
{
 const {s,advance,walk,face,hit}=game();
 walk(8.8);hit('doorB');advance(.6);walk(10.6);
 hit('b3');assert.equal(s.seq,0);assert.equal(s.B,false)
}
for(const first of ['A','B']){
 for(const evacuate of [true,false]){
  const {s,advance,walk,face,hit}=game();walk(8.8);
  for(const side of [first,first==='A'?'B':'A']){
   hit('door'+side);advance(.65);walk(10.55);
   assert.equal(S.room(s),side==='A'?2:3);
   for(const id of side==='A'?['a1','a2']:['b1','b2','b3'])hit(id);
   assert.equal(s[side],true);
   face(side==='A'?Math.PI/2:-Math.PI/2);
   walk(10.55)
  }
  assert.equal(s.open[2],true);
  if(evacuate){
   face(0);walk(15.6);assert.ok(S.nearExit(s));
   advance(1,{interact:true});advance(.12);assert.equal(s.hold,0);
   advance(1.4,{interact:true});assert.equal(s.end,'launch')
  }else{
   advance(33);assert.equal(s.end,'timeout')
  }
  const t=s.t;advance(1);assert.equal(t,s.t)
 }
}
console.log('PASS: closed hatch, frequency matching, cooldown, relink expiry, probe damage, failure, incorrect sequence, both route orders, interrupted extraction, pod launch and timeout.');
