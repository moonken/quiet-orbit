// Static set: modular architectural kit, generated surface maps and signage.
// Repeated fasteners, fixtures and panels are batched by geometry and material.
function BuildStation(T,scene){
 const {PI,sin,cos,min,max}=Math,unit=new T.BoxGeometry(),pipe=new T.CylinderGeometry(1,1,1,16);
 const V=(...a)=>new T.Vector3(...a);
 const unlit=(color,map=null)=>new T.MeshBasicMaterial({color,map});
 const finish=(color,map=null)=>new T.MeshPhongMaterial({color,map,specular:0x566674,shininess:38});
 const metal=finish(0x37444c),black=finish(0x11191f),light=finish(0x889196),paint=finish(0xbab9a9),rust=finish(0xaf592e);
 const gold=unlit(0xffb667),ice=unlit(0xd4f4ff),mint=unlit(0x74ecc9);
 const batch=new Map(),dummy=new T.Object3D();
 let seed=213;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function texture(w,h,fn){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   fn(c.getContext('2d'),w,h);
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 function panel(floor,grate=false){
  const t=texture(512,512,(c,w,h)=>{
    c.fillStyle=floor?'#515963':'#989d9b';c.fillRect(0,0,w,h);
    const im=c.getImageData(0,0,w,h);
    for(let i=0;i<im.data.length;i+=4){
      const g=(rand()-.5)*23;for(let j=0;j<3;j++)im.data[i+j]+=g
    }
    c.putImageData(im,0,0);
    for(let i=0;i<180;i++){
      c.fillStyle=rand()<.42?'#0f10150c':'#fff8d50c';c.fillRect(rand()*w,rand()*h,rand()*2,rand()*123)
    }
    for(let j=0;j<38;j++){
      c.strokeStyle='rgba(5,10,18,'+(.03+.6*Math.exp(-j*.4))+')';c.lineWidth=j<4?3:1;
      c.strokeRect(j,j,512-j*2,512-j*2)
    }
    c.lineWidth=2;c.strokeStyle='#f8fcff52';c.strokeRect(8,8,494,494);
    if(grate){
      for(let y=29;y<492;y+=14)for(let x=26;x<469;x+=112){
        c.fillStyle='#141c20';c.fillRect(x,y,102,8);c.fillStyle='#b6b081';c.fillRect(x,y+8,102,1)
      }
    }else{
      for(const x of [24,488])for(const y of [24,488]){
       c.fillStyle='#25282b';c.beginPath();c.arc(x,y,5,0,PI*2);c.fill();
       c.fillStyle='#cacec7';c.fillRect(x-2,y-1,5,2)
      }
      c.strokeStyle='#13191e80';c.strokeRect(38,38,436,436);
      if(floor){
        c.fillStyle='#adb3b469';for(let j=0;j<6;j++)c.fillRect(56+j*10,449,6,12)
      }else{
        c.fillStyle='#353633';for(let i=0;i<12;i++)c.fillRect(58+i*11,69,6,35);
        c.fillStyle='#e7c179';c.fillRect(388,426,61,20);
        c.fillStyle='#333';c.font='bold 13px monospace';c.fillText('F-08',402,441)
      }
    }
  });return finish(0xffffff,t)
 }
 const deck=panel(true),wall=panel(false),grill=panel(true,true);
 const wash=texture(256,256,c=>{
  const g=c.createRadialGradient(128,128,0,128,128,128);
  for(const [t,a] of [[0,.98],[.16,.61],[.4,.24],[.78,.068],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');
  c.fillStyle=g;c.fillRect(0,0,256,256)
 });
 const panels=new Map(),sprites=new Map(),plane=new T.PlaneGeometry();
 function halo(x,y,z,color,width,height,alpha=.6){
   const k=color+'-'+alpha;
   if(!sprites.has(k))sprites.set(k,new T.SpriteMaterial({map:wash,color,opacity:alpha,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
   const a=new T.Sprite(sprites.get(k));a.position.set(x,y,z);a.scale.set(width,height,1);scene.add(a);return a
 }
 const ao=new T.MeshBasicMaterial({color:0x03090b,map:wash,transparent:true,opacity:.92,depthWrite:false});
 function stamp(geo,mat,x,y,z,w,h,d,ry=0,rx=0,rz=0){
   dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
   if(!batch.has(mat))batch.set(mat,new Map());const list=batch.get(mat);
   if(!list.has(geo))list.set(geo,[]);list.get(geo).push(dummy.matrix.clone())
 }
 const b=(...args)=>stamp(unit,...args),cyl=(...args)=>stamp(pipe,...args);
 function floorFX(x,z,w,d,color=0,amount=.4){
   const k=color+'*'+amount;
   if(color&&!panels.has(k))panels.set(k,new T.MeshBasicMaterial({color,map:wash,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:amount}));
   stamp(plane,color?panels.get(k):ao,x,.019,z,w,d,1,0,-PI/2)
 }
 function sign(text,x,y,z,w,h,rot=0,tone='#d9eced',bg='#10202a'){
   const k=text+tone+bg;
   if(!panels.has(k)){
    const tex=texture(768,144,(c,W,H)=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H);
      c.fillStyle=tone;c.fillRect(8,8,10,H-16);
      c.textAlign='center';c.textBaseline='middle';c.font='bold 87px Arial,"PingFang SC",sans-serif';
      c.fillText(text,W*.51,H*.53,W*.91)
    });panels.set(k,unlit(0xffffff,tex))
   }
   stamp(plane,panels.get(k),x,y,z,w,h,1,rot)
 }
 // The orbital environment is an original, precomputed sky plate behind real windows.
 const skyMap=new T.TextureLoader().load('./saturn.webp?v=2');skyMap.colorSpace=T.SRGBColorSpace;
 const sky=new T.Mesh(new T.PlaneGeometry(157,88.3),new T.MeshBasicMaterial({map:skyMap,fog:false}));
 sky.position.set(4,13.2,-92);scene.add(sky);
 const stars=[];for(let k=0;k<780;k++)stars.push((rand()-.5)*152,rand()*44-19,-47-rand()*26);
 scene.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({color:0xcddfed,size:.069,fog:false})));
 // Deck and suspended service ceilings.
 for(const [l,r,t,f] of Station.rooms){
   const nx=Math.ceil((r-l)/2),nz=Math.ceil((f-t)/2),w=(r-l)/nx,d=(f-t)/nz;
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
     const x=l+w*(i+.5),z=t+d*(j+.5);
     b(i===0||i===nx-1?grill:deck,x,-.12,z,w-.005,.24,d-.005);
     if(t!==-17)b(metal,x,5.92,z,w-.02,.14,d-.02)
   }
 }
 // Partition zero-thickness coordinates in Station include glass panels.
 for(const [l,r,t,f] of Station.partitions){
   const axis=l===r,len=axis?f-t:r-l,n=Math.ceil(len/2.2),w=len/n;
   const window=t===-7&&f===-7||t===-17;
   for(let i=0;i<n;i++){
     const x=axis?l:l+w*(i+.5),z=axis?t+w*(i+.5):t;
     function panelAt(mat,y,height,wide,depth){
       b(mat,x,y,z,axis?depth:wide,height,axis?wide:depth)
     }
     panelAt(metal,.28,.56,w,.32);
     panelAt(black,.55,.1,w,.42);
     if(!window){
       panelAt(wall,2.62,4,w-.012,.27);
       panelAt(black,4.94,.84,w,.36);panelAt(metal,5.62,.59,w,.42);
       panelAt(light,1.04,.085,w,.306);
       panelAt(rust,.82,.19,w,.31)
     }else{
       panelAt(metal,.81,.47,w,.43);
       panelAt(light,1.086,.069,w,.54)
     }

     if(!(f===-17&&i>0))b(metal,x-(axis?0:w*.5),2.98,z-(axis?w*.5:0),.31,5.95,.31)
   }
 }
 for(const d of [-1,1]){
   // Vertical ribbed pressure frames and wiring conduits.
   for(const z of [-6.72,-3.2,3.2,6.72]){
     const x=d*6.72;
     b(black,x,2.9,z,.61,5.8,.54);
     b(black,d*6.12,4.84,z,.49,2.28,.48,0,0,d*-.72);
     b(light,d*6.41,2.4,z,.11,3.29,.33);
     b(ice,d*6.33,2.84,z,.055,1.9,.11);
     halo(d*6.28,2.9,z,0x90e2ff,1.7,4,.32)
   }
   for(let i=0;i<5;i++){
     const x=d*(3.65+i*.36);
     cyl(i%3?metal:rust,x,5.45,0,.151,13.8,.151,0,PI/2);
     for(const z of [-5,-1,1,5])cyl(black,x,5.45,z,.175,.18,.175,0,PI/2)
   }
   for(const z of [-5.6,0,5.6]){
     b(black,d*3.8,5.02,z,6.28,.42,.4);
     b(ice,d*3.12,4.79,z,3.09,.06,.21);
     halo(d*3.12,4.69,z,0xd7edff,5.9,1.2,.37)
   }
   // Twin guide paths leading to the port and starboard wings.
   for(const j of [-1,1]){
     b(d<0?rust:light,d*9.3,.01,j*1.32,15.2,.016,.073);
     for(let k=0;k<7;k++)b(d<0?gold:ice,d*(2.7+2*k),.012,j*1.32,.31,.015,.046);
     b(light,j*1.27,.012,d<0?-8.43:6.3,.07,.014,d<0?13.4:8.4)
   }
   for(const z of [-4.62,4.62]){
     for(let k=0;k<5;k++)cyl(k%2?metal:rust,d*13,3.14+k*.29,z,.125,11.75,.125,0,0,PI/2);
   }
   for(const x of [9.1,13.3,17.27]){
     b(black,d*x,4.98,0,.76,.53,9.92);
     b(d<0?gold:ice,d*x,4.69,0,.28,.05,4.58);
     halo(d*x,4.5,0,d<0?0xff994e:0x75d9ff,2.8,2.2,.34);
     floorFX(d*x,0,3.5,7,d<0?0xffae68:0x6ebbdf,.14)
   }
   // Open truss along the final glass corridor.
   for(let i=0;i<5;i++){
     const z=-8.45-i*1.92;
     b(black,2.12*d,2.85,z,.19,5.7,.2);b(metal,1.04*d,5.53,z,2.1,.15,.21);
     b(light,2.1*d,1.1,z,.13,.1,2.17);
     b(mint,1.93*d,.28,z,.075,.19,.55)
   }
   b(black,d*1.87,2.8,6.93,.25,5.72,.5);
   b(light,d*1.72,2.35,6.9,.055,3.1,.41);
   b(ice,d*1.66,2.86,6.64,.08,1.8,.084);
   halo(d*1.66,2.85,6.51,0xc1f5ff,1.15,2.54,.36)
 }
 b(black,0,4.95,7,4.28,1.93,.44);
 b(ice,0,3.94,7,2.35,.06,.24);
 sign('OBSERVATORY    /    07',0,4.45,7.24,3,.43);
 sign('DOCK   //   00',0,3.01,11.81,2.33,.46,PI);
 for(const d of [-1,1]){
   for(const z of [-4.8,-1.78,1.78,4.8]){
     b(metal,18.72*d,2.57,z,.37,5.22,.26)
   }
   // Framing, station number and warning lamps at each hatch.
   for(const z of [-1.79,1.79]){
     b(black,d*7,2.35,z,.87,4.74,.35);
     b(light,d*6.53,1.78,z,.119,3.49,.21);
     b(d<0?gold:ice,d*6.45,1.82,z,.07,2.03,.098)
   }
   b(metal,d*7,4.81,0,.64,2.47,3.86);
   b(black,d*7,3.54,0,.94,.32,3.89);
   sign(d<0?'A    /    COOLANT':'B    /    POWER',d*6.655,4.12,0,3.45,.63,-d*PI/2,d<0?'#ffc478':'#85e9ff');
   sign(d<0?'A    ·    冷却井':'B    ·    供电间',d*6.825,2.55,-4.74,2.48,.62,-d*PI/2,d<0?'#ffc478':'#85e9ff');
   sign(d<0?'A     /     08 SEC':'B     /     01  02  03',d*18.82,3.44,0,3.9,.72,-d*PI/2,d<0?'#ffc478':'#85e9ff');
   sign('HUB     /     07',d*7.35,4.1,0,3.17,.57,d*PI/2);
   b(black,d*1.92,3.05,-7,.41,6.1,.55);b(metal,d*1.66,1.85,-6.9,.18,3.66,.54);
   b(light,d*1.54,1.63,-6.6,.064,2.89,.065)
 }
 b(metal,0,3.83,-7,3.82,1.01,.58);
 sign('EXIT    /    撤离',0,3.84,-6.69,2.76,.5,0,'#8df7cd');
 sign('DEPARTURE',0,.78,-16.76,2.71,.38,0,'#b7f7e5');
 // Status monitors are static textures drawn once, rather than billboards.
 const display=[0,1,2].map(n=>unlit(0xffffff,texture(384,190,(ctx,w,h)=>{
   ctx.fillStyle='#072126';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#9fefd6';ctx.font='bold 19px monospace';
   ctx.fillText(['HULL    82%','RELAY   OFFLINE','U-07    /  PHASE'][n],12,28);
   ctx.strokeStyle='#4b9596';ctx.lineWidth=1;
   for(let i=0;i<8;i++){ctx.beginPath();ctx.moveTo(10,42+i*18);ctx.lineTo(374,42+i*18);ctx.stroke()}
   ctx.beginPath();ctx.strokeStyle='#84ebd4';ctx.lineWidth=3;
   for(let i=0;i<356;i++)ctx.lineTo(11+i,107+26*sin(i*.052+n)+10*sin(i*.18)+rand()*12);
   ctx.stroke()
 })));
 // Equipment and ambient occlusion decals.
 for(const [x,z,w,d,h,kind] of Station.gear){
   floorFX(x,z,w*2.38,d*2.8);
   if(kind==='tank'){
     cyl(light,x,h*.5,z,.77,h,.77);
     for(const y of [.24,.71,3.35,4.27])cyl(black,x,y,z,.82,.2,.82);
     cyl(gold,x,2.67,z,.78,.12,.78);
     cyl(metal,x,5.07,z,.33,1.2,.33)
   }else{
     b(kind==='cargo'?metal:black,x,h*.5,z,w,h,d);
     for(const k of [-1,1])b(kind==='cargo'?rust:metal,x+w*k*.39,h*.5,z,w*.095,h+.05,d+.055);
     if(kind==='console'){
       b(light,x,h,z,w,.11,d);
       for(let n=-1;n<=1;n++){
         const xx=x+w*n*.29;
         b(black,xx,h+.22,z,.265*w,.46,.125,0,-.31);
         b(display[n+1],xx,h+.236,z+.075,.242*w,.35,.017,0,-.31);
         for(let j=0;j<5;j++)b(mint,xx-w*.077,h+.018,z+.137+j*.054,w*.08,.02,.015)
       }
     }else if(kind==='rack'){
       for(let j=0;j<15;j++){
         b(metal,x,j*.275+.21,z,w+.09,.21,d+.022);
         b(j%4?mint:gold,x-.88,j*.275+.2,z,.07,.06,.49)
       }
     }else{
       for(const k of [-1,1])b(black,x,h*.54,z+d*k*.5,w*.55,h*.58,.021);
       b(light,x,h+.05,z,w,.07,d)
     }
   }
 }
 // Service decals and braided conduits with sockets.
 for(const d of [-1,1]){
   for(let j=0;j<4;j++){
     const z=(j-1.5)*2.16;
     b(black,17.2*d,.22,z,.48,.43,.63);
     b(metal,17.2*d,.45,z,.51,.04,.66);
     b(d<0?gold:ice,17.2*d,.49,z,.22,.012,.34)
   }
   for(let k=0;k<3;k++){
     const path=new T.CatmullRomCurve3([V(18.6*d,.15,2.32+k*.12),V(16.6*d,.072,1.7+k*.1),V(13.7*d,.068,2.05+k*.12),V(11*d,.071,2.46+k*.14),V(10.86*d,.32,3.31)]);
     scene.add(new T.Mesh(new T.TubeGeometry(path,24,.054,7,false),k===1?rust:black))
   }
   for(let j=0;j<8;j++){
     for(let k=0;k<2;k++){
       b(k?black:rust,d*(6.24+j*.19),.032,k?1.12:-1.12,.077,.012,.35,.28)
     }
   }
   floorFX(d*16.7,0,4,8,d<0?0xff9a51:0x59b9ff,.25);
   for(const z of [-4.73,4.73]){
     for(let j=0;j<4;j++){
       b(d<0?gold:ice,d*(9.16+j*2.66),2.66,z,1.31,.06,.085);
       halo(d*(9.16+j*2.66),2.66,z*.971,d<0?0xffaf65:0x91d7ff,2.81,.56,.34)
     }
   }
   for(let i=0;i<9;i++){
     b(black,1.52*d,.036,-8.1-i*.925,.39,.034,.46);
     b(mint,1.52*d,.061,-8.1-i*.925,.17,.019,.049);
     floorFX(1.52*d,-8.1-i*.925,1.31,1,0x62fdbc,.25)
   }
 }
 // Soft projected pools, dust and grazing beams of light.
 floorFX(0,-4.2,11,7.2,0xffc88d,.18);floorFX(0,4.86,8.5,7.4,0x79c8ed,.17);
 for(let i=-3;i<=3;i++){
   b(i===0?rust:metal,i*1.93,5.62,-6.79,1.79,.42,.62)
 }
 const beam=texture(64,256,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffffffb4');g.addColorStop(1,'#ffffff00');
   c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-in';
   const f=c.createLinearGradient(0,0,w,0);f.addColorStop(0,'#fff0');f.addColorStop(.5,'#ffff');f.addColorStop(1,'#fff0');
   c.fillStyle=f;c.fillRect(0,0,w,h)
 });
 const shaft=new T.MeshBasicMaterial({color:0xffd3a0,transparent:true,depthWrite:false,map:beam,blending:T.AdditiveBlending,opacity:.135,side:T.DoubleSide});
 for(const x of [-5,-3.4,2.7,4.2,5.8])stamp(plane,shaft,x-.6,2.9,-4.4,2.24,8.35,1,0,-.78,-.31);
 for(const [material,geos] of batch)for(const [geo,matrices] of geos){
  const obj=new T.InstancedMesh(geo,material,matrices.length);
  matrices.forEach((a,i)=>obj.setMatrixAt(i,a));scene.add(obj)
 }
 const grains=[];for(let i=0;i<625;i++)grains.push(rand()*36-18,rand()*5.4,rand()*10-5);
 const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(grains,3)),new T.PointsMaterial({color:0xffedca,size:.021,opacity:.37,transparent:true,depthWrite:false}));
 scene.add(dust);
 scene.add(new T.HemisphereLight(0xacc6dd,0x4c4946,1.16));
 const key=new T.DirectionalLight(0xffd1a1,1.54);key.position.set(5,7,-9);scene.add(key);
 for(const [x,y,z,col,p,range] of [[0,4.29,2,0xb0e5f7,52,12],[0,3.92,-5.2,0xffcc89,63,10],[-14.7,3.24,0,0xffaa65,84,10],[14.7,3.24,0,0x7ecaff,84,10]]){
   const a=new T.PointLight(col,p,range,2);a.position.set(x,y,z);scene.add(a)
 }
 return {dust,halo,signMap:texture,skyMap}
}
