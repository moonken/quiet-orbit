const A=require('node:assert/strict'),E=require('./escape.js');
for(const plan of ['blue','gold','mix','撞']){
 const f=E.create('wreck');
 for(let i=0;i<2000&&!f.end;i++){
  const g=E.gate(f),cut=g&&(plan==='gold'||plan==='mix'&&f.next%2===0),crash=plan==='撞';
  const x=crash?0:cut?g.altX:g?.x||f.x,y=crash?0:cut?g.altY:g?.y||f.y;
  E.tick(f,1/60,(x-f.x)*3,(y-f.y)*3);
 }
 if(plan==='撞'){A.equal(f.end,'wreck');A.equal(f.damage,3);A.equal(f.hull,0)}
 else{A.equal(f.end,'safe');A.equal(f.hits,4);A.equal(f.damage,0);A.equal(f.shortcut,{blue:0,gold:4,mix:2}[plan]);}
}
A.equal(E.impact(-9,0,98,9,0,98,E.debris[0]),true);
A.equal(E.impact(-9,10,98,9,10,98,E.debris[0]),false);
console.log('PASS: wide, narrow, mixed routes, geometric collisions, wreck and independent normal mode.');
