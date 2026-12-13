function BuildWreck(T,scene){
 const root=new T.Group();scene.add(root);
 const box=new T.BoxGeometry();
 const hard=(color,metalness=.62,roughness=.46)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const hull=hard(0x566372),skin=hard(0xa0a8ae),black=hard(0x141b25),brass=hard(0x997153);
 const paint=hard(0x71474d,.3),solar=hard(0x214d72,.49,.26);
 const ink=(color,ex={})=>new T.MeshBasicMaterial({color,...ex});
 const amber=ink(0xffc66b),red=ink(0xff7668),violet=ink(0xa598ed),ice=ink(0x93e1f2),won=ink(0x98ffd5);
 const bar=(p,m,x,y,z,a,b,d)=>{
  const q=new T.Mesh(box,m);q.position.set(x,y,z);q.scale.set(a,b,d);p.add(q);return q
 };
 const group=(p,x=0,y=0,z=0)=>{const q=new T.Group();p.add(q);q.position.set(x,y,z);return q};
 const vec=(x,y,z)=>new T.Vector3(x,y,z);
 function truss(p,m,a,b,w){
   const q=bar(p,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,w,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));
   q.quaternion.setFromUnitVectors(vec(0,0,1),vec(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize());return q
 }
 function ring(p,r,t,m){
   const q=new T.Mesh(new T.TorusGeometry(r,t,8,56),m);p.add(q);return q
 }
 const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d');
 const grad=ctx.createRadialGradient(48,48,0,48,48,48);
 [[0,1],[.16,.84],[.38,.21],[1,0]].forEach(([t,a])=>grad.addColorStop(t,'rgba(255,255,255,'+a+')'));
 ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
 const wash=new T.CanvasTexture(c),flares=new Map();
 function flare(p,col,x,y,z,r){
   if(!flares.has(col))flares.set(col,new T.SpriteMaterial({map:wash,color:col,opacity:.64,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
   const o=new T.Sprite(flares.get(col));p.add(o);o.position.set(x,y,z);o.scale.set(r,r,1);return o
 }
 function placard(p,text,col,y){
  const a=document.createElement('canvas');a.width=224;a.height=64;
  const x=a.getContext('2d');x.fillStyle='#111520';x.fillRect(0,0,224,64);
  x.fillStyle=col;x.fillRect(0,0,224,3);x.font='bold 36px monospace';x.textAlign='center';x.fillText(text,112,44);
  const m=new T.Mesh(new T.PlaneGeometry(2.6,.74),ink(0xffffff,{map:new T.CanvasTexture(a)}));p.add(m);m.position.set(0,y,.3);
 }
 const sections=Escape.wreckLayout.map(([z,x,y,cutX,cutY],index)=>{
  const g=group(root,0,0,-z),arch=group(g),wreck=group(g);
  for(const side of [-1,1]){
   const sx=side*(9.4+index*.59);
   bar(arch,hull,sx,0,-1,1.36,13.5,3.2);
   bar(arch,black,sx,0,.65,.88,12.95,.18);
   for(let j=-3;j<=3;j++){
     bar(arch,skin,sx,j*1.74,.9,1.78,.28,1.1);
     bar(arch,violet,sx,j*1.74+.11,1.49,.79,.047,.045);
   }
   for(const top of [-1,1]){
     const u=group(arch,sx,top*6.64,-2);
     u.rotation.z=side*top*.33;u.rotation.y=side*.23;
     bar(u,black,side*3.5,0,0,8.8,.42,5.3);
     for(let i=0;i<6;i++)for(let j=0;j<3;j++)bar(u,solar,side*(.7+i*1.21),.26,-1.62+j*1.55,1.08,.07,1.43);
     truss(arch,skin,[sx,top*5.7,-.8],[side*5.8,top*6.89,-3.2],.49);
     flare(u,top<0?0xff9679:0x8ca8f9,0,0,1.9,4.2)
   }
   truss(arch,brass,[sx,5.7,-1.2],[side*15,9,-5.6],.55);
   truss(arch,hull,[sx,-5.7,-1.2],[side*16,-10,-7.2],.61);
  }
  for(const [i,b] of Escape.debris.entries()){
   if(Math.floor(i/3)!==index)continue;
   const [a,bY,d,w,h,k]=b,o=group(wreck,a,bY,z-d);
   bar(o,i%3===0?hull:paint,0,0,0,w,h,k);
   const band=.11*Math.min(5,h);
   for(const side of [-1,1]){
    bar(o,black,side*(w/2-.12),0,k/2+.02,.21,h,.12);
    bar(o,red,side*(w/2-.12),0,k/2+.12,.039,h*.92,.023);
    bar(o,black,0,side*(h/2-.09),k/2+.05,w,.13,.14);
    for(let z=0;z<6;z++)bar(o,brass,side*(w/2+.018),0,(z/5-.5)*k,.046,h*.97,.055);
   }
   if(i%3===0){
    for(let j=0;j<7;j++){
     bar(o,skin,0,(j/6-.5)*(h-.62),k/2+.06,w*.78,band,.21);
     for(let side of [-1,1])flare(o,0xff785f,side*w*.42,(j/6-.5)*(h-.56),k/2+.18,1.39);
    }
    placard(o,'// RELAY '+(index+1),'#ff9a80',h*.37)
   }
   if(i%3!==0)for(let j=0;j<4;j++)bar(o,amber,(j/3-.5)*(w-.36),0,k/2+.14,.14,h*.26,.035);
  }
  const rotor=group(g);rotor.add(wreck);
  const entries=[[x,y,Escape.wreckRadius,ice,'WIDE'],[cutX,cutY,Escape.slim,amber,'CUT']];
  const gates=entries.map(([x,y,r,light,name],i)=>{
   const p=group(rotor,x,y,0),moving=group(p);
   const edge=ring(p,r,.059,light),tube=ring(p,r+.32,.064,i?brass:skin);
   const tick=ring(moving,r+.45,.015,light);
   for(let n=0;n<8;n++){
    const u=group(moving);u.rotation.z=n*Math.PI/4;
    bar(u,black,0,r+.24,-.02,i?.36:.53,.2,.52);
    bar(u,light,0,r+.36,.25,i?.27:.39,.045,.047);
    if(n%2===0)flare(u,i?0xffb55c:0x6ceafa,0,r+.34,.42,i?1.38:1.68)
   }
   placard(p,name+' / 0'+(index+1),i?'#ffd080':'#9ceafa',r+.94);
   const wave=ring(p,r,.045,won);wave.visible=false;
   return {p,edge,tube,tick,moving,light,wave};
  });
  return {g,gates,rotor}
 });
 const escapeMotes=new Float32Array(45*3),p=new T.BufferAttribute(escapeMotes,3);
 const spark=new T.Points(new T.BufferGeometry().setAttribute('position',p),new T.PointsMaterial({
  color:0xffae79,size:.122,transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }));
 spark.frustumCulled=false;root.add(spark);
 const offsets=Array.from({length:45},(_,i)=>vec(Math.sin(4.98*i)*(1+i%8*.31),Math.cos(7.9*i)*(1+i%5*.62),i%13*.36));
 function draw(f,reduced){
  root.visible=f.route==='wreck';
  if(!root.visible)return;
  sections.forEach(({g,gates,rotor},i)=>{
   const s=f.gates[i],rem=s.z-f.d;
   g.visible=rem>-25&&rem<165;
   if(!g.visible)return;
   rotor.rotation.z=Escape.angle(f,i);
   gates.forEach(({edge,moving,light,wave},j)=>{
    const valid=!!s.res&&s.res!=='miss'&&Number(s.cut)===j;
    edge.material=valid?won:light;
    if(!reduced)moving.rotation.z=f.age*(j?-.44:.24)+i*.21;
    const age=f.age-(s.at??-12);
    wave.visible=!reduced&&valid&&age>=0&&age<.56;wave.scale.setScalar(1+Math.max(0,age)*2.7);wave.position.z=-age*8;
   })
  });
  spark.visible=!reduced&&f.touch>0;
  if(spark.visible){
   const t=1.15-f.touch;
   offsets.forEach((o,i)=>escapeMotes.set([f.x+o.x*(.28+t),f.y+o.y*(.22+t),-f.d+o.z*(.42+t)+.36],i*3));
   p.needsUpdate=true;spark.material.opacity=Math.min(1,f.touch*1.5)
  }
 }
 return {draw};
}
