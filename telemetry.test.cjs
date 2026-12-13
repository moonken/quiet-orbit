const A=require('node:assert/strict'),E=require('./escape.js'),T=require('./telemetry.js');
function challenge(boost,miss=false){
 const f=E.create();
 for(let i=0;i<1800&&!f.end;i++){
  const g=E.gate(f),x=g?.x||0,y=g?.y||0;
  E.tick(f,1/60,(x-f.x)*2,(y-f.y)*2,boost&&(g?g.z-f.d>22:f.d<359));
 }
 A.equal(f.end,'safe');
 return T.capture(f);
}
const steady=challenge(false),fast=challenge(true);
A.ok(T.valid(steady));A.ok(T.valid(fast));A.equal(fast.hits,4);A.equal(fast.perfect,4);
A.ok(fast.time<steady.time-1,[fast.time,steady.time]);A.ok(T.beats(fast,steady));A.equal(T.beats(steady,fast),false);
A.equal(T.beats(fast,fast),false);A.deepEqual(T.sample(fast,0),[0,0,0]);A.equal(T.sample(fast,100)[2],364);
A.ok(T.sample(fast,6)[2]>T.sample(fast,5)[2]);A.deepEqual(T.sample(fast,fast.trace[90][0]),fast.trace[90].slice(1));
const map=new Map(),cache={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
A.equal(T.read(cache),null);A.ok(T.persist(cache,fast));A.deepEqual(T.read(cache),fast);
map.set(T.key,'{bad');A.equal(T.read(cache),null);
A.equal(T.persist({setItem(){throw Error('quota')}},fast),false);
const corrupt=structuredClone(fast);corrupt.trace[8][1]=900;A.equal(T.valid(corrupt),false);
const f=E.create();
for(let i=0;i<310;i++)E.tick(f,1/60,0,0,true);
A.equal(f.energy,0);A.equal(f.boost,false);A.equal(f.recharge,true);
for(let i=0;i<70;i++)E.tick(f,1/60);
A.ok(f.energy>0);A.equal(f.recharge,false);
console.log('PASS: boost speed and energy, valid record, interpolation, precedence, corrupt storage and unavailable storage.');
