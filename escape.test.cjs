const S=require('./escape.js'), assert=require('node:assert/strict');
for(const skips of [0,1,2,3,4]){
 const f=S.create();
 for(let i=0;i<90;i++)S.tick(f,1/60,1,1);
 assert.equal(f.x,0);assert.equal(f.d,0);
 for(let j=0;j<1800&&!f.end;j++){
  const g=S.gate(f);
  const skip=f.next<skips;
  const x=g?(skip?Math.sign(g.x)*-6:g.x):0;
  const y=g&&!skip?g.y:0;
  S.tick(f,1/60,(x-f.x)*2,(y-f.y)*2);
  assert.ok(Math.abs(f.x)<=S.bounds[0]&&Math.abs(f.y)<=S.bounds[1]);
 }
 assert.equal(f.hits,4-skips);
 assert.equal(f.perfect,4-skips);
 assert.equal(f.end,skips<3?'safe':'drift');
 if(!skips){assert.equal(S.grade(f,100),'S');assert.equal(S.grade(f,100,true),'A');assert.equal(S.grade(f,74),'A');}
 assert.equal(f.events.length,4);
 const d=f.d;S.tick(f,1);assert.equal(f.d,d);
}
console.log('PASS: launch delay, bounded inertial controls, 0–4 captures, replay/grade rules, terminal states.');
