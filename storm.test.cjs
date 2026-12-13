const A=require('node:assert/strict'),E=require('./escape.js');
const plain=E.create('wreck'),storm=E.create('storm');
A.notDeepEqual(E.pose(storm,0,3),E.pose(storm,0,4));
A.deepEqual(E.pose(plain,0,3),E.pose(plain,0,4));
for(const plan of ['blue','gold','mixed','crash']){
 const f=E.create('storm');
 for(let i=0;i<3500&&!f.end;i++){
  const g=E.gate(f),brake=!!g&&g.z-f.d<19;
  const p=g?E.pose(f,f.next,f.age+.13):null;
  const target=p&&(plan==='gold'||plan==='mixed'&&f.next%2===0?p.gold:p.blue);
  const [x,y]=plan==='crash'?[0,0]:target||[f.x,f.y];
  E.tick(f,1/60,(x-f.x)*3.5,(y-f.y)*3.5,false,plan!=='crash'&&brake);
 }
 if(plan==='crash'){A.equal(f.end,'wreck');A.equal(f.damage,3)}
 else{A.equal(f.end,'safe');A.equal(f.hits,4);A.equal(f.hull,100);A.equal(f.shortcut,{blue:0,gold:4,mixed:2}[plan]);}
}
let a=E.create('storm'),b=E.create('storm');
for(let i=0;i<300;i++){E.tick(a,1/60,0,0,true,true);E.tick(b,1/60,0,0)}
A.ok(a.d<b.d*.55);A.equal(a.boost,false);A.equal(a.energy,1);
console.log('PASS: rotating geometry, all route plans and crashes; brake prioritizes over boost.');
