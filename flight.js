function BuildFlight(T,planet){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.07,640);
 scene.background=new T.Color(0x04080d);scene.fog=new T.FogExp2(0x101a28,.0025);
 scene.add(new T.HemisphereLight(0xa9dcf8,0x2a1b27,2.3));
 const key=new T.DirectionalLight(0xffd7a5,3.5);key.position.set(-12,14,-9);scene.add(key);
 const rim=new T.DirectionalLight(0x62caff,2.9);rim.position.set(9,1,6);scene.add(rim);
 const group=(parent=scene)=>{const g=new T.Group();parent.add(g);return g};
 const box=new T.BoxGeometry(), cyl=new T.CylinderGeometry(1,1,1,12);
 const diffuse=(c,m=.24,r=.51)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r});
 const unlit=(c,extra={})=>new T.MeshBasicMaterial({color:c,...extra});
 const bone=diffuse(0xbfcfd1,.43),charcoal=diffuse(0x1a2e36,.76),bronze=diffuse(0xb17747,.56);
 const molten=unlit(0xffbf7d),cyan=unlit(0x8cebf6);
 const mesh=(geo,mat,p,x,y,z,w=1,h=1,d=1)=>{
   const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o;
 };
 const block=(...args)=>mesh(box,...args);
 const tube=(m,p,x,y,z,r,len)=>{const o=mesh(cyl,m,p,x,y,z,r,len,r);o.rotation.x=Math.PI/2;return o};
 const seed=(()=>{let n=1907;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}})();
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
 const g=ctx.createRadialGradient(64,64,0,64,64,64);
 [[0,1],[.13,.8],[.28,.34],[.54,.095],[1,0]].forEach(([p,a])=>g.addColorStop(p,'rgba(255,255,255,'+a+')'));
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);const tex=new T.CanvasTexture(c);
 const glow=(p,col,x,y,z,w,h,a=.8)=>{
  const o=new T.Sprite(new T.SpriteMaterial({map:tex,color:col,opacity:a,transparent:true,depthWrite:false,
   blending:T.AdditiveBlending,fog:false}));o.scale.set(w,h,1);o.position.set(x,y,z);p.add(o);return o;
 };
 // The distant orbital plate rides only along the longitudinal axis. Foreground geometry shows real parallax.
 const back=group();
 mesh(new T.PlaneGeometry(735,414),unlit(0xffffff,{map:planet,fog:false}),back,47,56,-355);
 const sun=glow(back,0xffb268,-122,72,-290,163,113,.34);
 glow(back,0xfdad74,-122,72,-289,36,.78,.52);
 const stars=[],starColors=[];
 for(let i=0;i<1450;i++){
   stars.push((seed()-.5)*880,(seed()-.47)*460,-390+seed()*128);
   const v=seed()*.45+.16;
   starColors.push(v*.80,v*.94,v);
 }
 back.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3))
  .setAttribute('color',new T.Float32BufferAttribute(starColors,3)),new T.PointsMaterial({vertexColors:true,size:.72,fog:false,depthWrite:false,transparent:true,opacity:.88})));
 const ship=group(), profile=new T.Shape();
 [[0,-2.2],[.55,-1.26],[1.12,.6],[.93,1.33],[.40,1.46],[-.4,1.46],[-.93,1.33],[-1.12,.6],[-.55,-1.26]].forEach(([x,z],i)=>profile[i?'lineTo':'moveTo'](x,-z));
 profile.closePath();
 const hull=new T.ExtrudeGeometry(profile,{depth:.33,bevelEnabled:true,bevelSegments:2,bevelSize:.14,bevelThickness:.13,steps:1});
 mesh(hull,bone,ship,0,-.13,0).rotation.x=-Math.PI/2;
 const canopy=mesh(new T.SphereGeometry(1,20,12),diffuse(0x164259,.62,.23),ship,0,.26,-.98,.43,.29,.7);canopy.rotation.x=.18;
 const spine=block(charcoal,ship,0,.31,.15,.46,.09,.81);spine.rotation.x=-.045;
 block(molten,ship,0,.365,.24,.13,.015,.35);
 const engines=[];
 block(charcoal,ship,0,.035,1.37,.61,.28,.13);
 for(let n=-2;n<=2;n++){
  block(bronze,ship,n*.089,.015,1.455,.031,.132,.03);
 }
 for(const d of [-1,1]){
  const a=block(bronze,ship,d*.53,.258,.47,.24,.033,.85);a.rotation.y=d*.17;
  block(charcoal,ship,d*.55,.103,1.36,.15,.08,.047);
 }
 const plume=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v; void main(){float a=(.64*pow(1.-v.y,2.7))*(.55+.45*abs(sin(v.x*50.)));gl_FragColor=vec4(.24,.69,1.,a);}`
 });
 for(const sign of [-1,1]){
  const pod=group(ship);pod.position.set(sign*1.04,-.065,.56);
  tube(charcoal,pod,0,0,0,.355,1.37);
  tube(bone,pod,0,0,-.53,.306,.42);
  tube(bronze,pod,0,0,.52,.38,.29);
  tube(charcoal,pod,0,0,.692,.316,.085);
  tube(cyan,pod,0,0,.758,.23,.033);
  tube(unlit(0xe4ffff),pod,0,0,.79,.12,.018);
  for(let k=0;k<3;k++)block(molten,pod,sign*.235,.216,-.27+k*.2,.06,.037,.11);
  const f=block(bone,pod,sign*.44,.125,.13,.69,.10,.69);f.rotation.y=-sign*.35;f.rotation.z=sign*.26;
  block(molten,pod,sign*.65,.19,.25,.09,.052,.27);
  const tail=mesh(new T.ConeGeometry(.24,2.9,16),plume,pod,0,0,2.01);tail.rotation.x=Math.PI/2;
  engines.push([tail,glow(pod,0x56cafb,0,0,1.05,3,3,.93)]);
 }
 // The ghost is sampled at the same mission time, never a scripted opponent.
 const ghost=ship.clone(true);scene.add(ghost);
 const blueGlass=unlit(0x68e7ee,{transparent:true,opacity:.18,depthWrite:false});
 ghost.traverse(n=>{if(n.isSprite||n.isMesh&&n.material.isShaderMaterial)n.visible=false;else if(n.isMesh)n.material=blueGlass});
 const wire=new T.LineSegments(new T.EdgesGeometry(hull,18),new T.LineBasicMaterial({color:0x62faff,transparent:true,opacity:.6,depthWrite:false}));
 wire.rotation.x=-Math.PI/2;wire.position.y=-.13;ghost.add(wire);
 const breadcrumbs=new Float32Array(22*3),crumbAttr=new T.BufferAttribute(breadcrumbs,3);
 crumbAttr.setUsage(T.DynamicDrawUsage);
 const trail=new T.Points(new T.BufferGeometry().setAttribute('position',crumbAttr),new T.PointsMaterial({color:0x53d5e3,size:.16,transparent:true,opacity:.65,depthWrite:false,blending:T.AdditiveBlending}));
 trail.frustumCulled=false;scene.add(trail);
 // Pylons, segmented beacons and etched aperture rings. The wire stays visible until the moment of crossing.
 const blue=0x7deaf6, gold=0xffc67a, green=0x9dffc9, red=0xff8b68;
 const gates=Escape.layout.map(([z,x,y],index)=>{
  const p=group();p.position.set(x,y,-z);
  const ring=(rad,t,c)=>{
   const mat=unlit(c,{transparent:true,opacity:1});return mesh(new T.TorusGeometry(rad,t,8,64),mat,p,0,0,0)
  };
  const aperture=ring(Escape.gateRadius,.044,blue),outer=ring(3.47,.034,gold),moving=ring(3.16,.016,blue);
  const light=unlit(blue), pieces=group(p);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,o=group(pieces);o.rotation.z=a;
   block(i%3===0?bone:charcoal,o,0,3.37,0,i%3===0?.77:.32,.23,.58);
   block(light,o,0,3.38,.315,i%3===0?.65:.25,.062,.045);
   block(bronze,o,0,3.47,-.24,.23,.15,.53);
   if(i%3===0)glow(o,blue,0,3.39,.43,1.02,1.02,.71)
  }
  const tag=document.createElement('canvas');tag.width=256;tag.height=88;
  const tx=tag.getContext('2d');tx.font='bold 47px monospace';tx.textAlign='center';tx.fillStyle='#d8fbff';
  tx.fillText('R • 0'+(index+1),128,59);
  mesh(new T.PlaneGeometry(2.65,.91),unlit(0xffffff,{map:new T.CanvasTexture(tag),transparent:true,depthWrite:false}),p,0,4.23,.17);
  const shock=ring(3.28,.024,blue),overtone=ring(3.28,.012,blue);
  shock.material.depthWrite=overtone.material.depthWrite=false;
  shock.material.blending=overtone.material.blending=T.AdditiveBlending;
  return {p,aperture,outer,moving,light,pieces,shock,overtone};
 });
 // Departing station as seen from outside: both solar wings, truss and the luminous docking collar.
 const dock=group();dock.position.z=21.5;
 tube(charcoal,dock,0,0,0,9,6.4);tube(bone,dock,0,0,-3.4,7.9,1);
 tube(bronze,dock,0,0,-4,4.8,.58);tube(charcoal,dock,0,0,-4.55,3.1,.54);
 for(let i=0;i<12;i++){
  const o=group(dock);o.rotation.z=i*Math.PI/6;
  block(bone,o,0,7.4,-4.11,1.22,.8,1.3);block(cyan,o,0,5.45,-4.45,.74,.18,.11)
 }
 const panel=diffuse(0x1b4d69,.62,.32);
 for(const side of [-1,1]){
  block(bone,dock,side*21,0,-.5,31,.34,1.1);
  for(let i=0;i<8;i++){
    const x=side*(12.6+i*2.6);
    block(charcoal,dock,x,0,-.5,2.55,.28,8.4);
    for(let j=0;j<7;j++)block(panel,dock,x,.17,-4.08+j*1.16,2.33,.09,1.02);
  }
 }
 // Orbital grit whips past the edge of the safe lane; no collision is implied by the scenery.
 const rocks=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),diffuse(0x6e797a,.31,.83),170),dummy=new T.Object3D();
 for(let i=0;i<170;i++){
   const side=seed()>.5?1:-1, x=side*(13+seed()*51),y=(seed()-.5)*53,z=-36-seed()*368;
   dummy.position.set(x,y,z);dummy.rotation.set(seed()*6,seed()*6,seed()*6);
   const n=seed()**3*2.93+.065;dummy.scale.set(n*1.47,n*.66,n);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);
 }
 scene.add(rocks);
 const particles=new Float32Array(180*6);
 const specks=Array.from({length:180},()=>[(seed()-.5)*41,(seed()-.5)*30,seed()*132,seed()]);
 const pos=new T.BufferAttribute(particles,3);pos.setUsage(T.DynamicDrawUsage);
 const streak=new T.LineSegments(new T.BufferGeometry().setAttribute('position',pos),new T.LineBasicMaterial({color:0xa9e4ff,transparent:true,opacity:.19,depthWrite:false,blending:T.AdditiveBlending}));
 streak.frustumCulled=false;scene.add(streak);
 const jump=group();
 const jumpTube=mesh(new T.TorusGeometry(8.2,.075,8,80),unlit(0x8bf4ff,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}),jump,0,0,0);
 const farLight=glow(jump,0x68cde9,0,0,-50,77,61,.56);
 const beam=glow(jump,0x76e7fd,0,0,-48,54,1.08,.42);
 let boostFx=0,priorAge=0;
 let field,rift;
 const cameraTarget=new T.Vector3();
 function draw(renderer,f,ratio,reduced,record){
  const dt=f.age>=priorAge?Math.min(.2,f.age-priorAge):1;
  priorAge=f.age;boostFx+=((f.boost?1:0)-boostFx)*Math.min(1,dt*6.8);
  const surge=f.hits>=2?Math.max(0,Math.min(1,(f.d-328)/36)):0;
  cam.aspect=ratio;cam.fov=(ratio<.8?76:59)+(reduced?0:surge*(f.storm?13:8.5)+boostFx*4.8-(f.brake?2.5:0));cam.updateProjectionMatrix();
  const alt=f.route==='wreck';
  if(alt){field??=BuildWreck(T,scene)}
  field?.draw(f,reduced);
  if(f.storm)rift??=BuildRift(T,scene);
  rift?.draw(f,reduced);
  const t=f.age,u=Math.min(1,t/1.65),e=u*u*(3-2*u);
  ship.position.set(f.x,f.y,-f.d+1.9*(1-e));
  ship.rotation.set(f.vy*.032,-f.vx*.035,reduced?f.vx*-.023:f.vx*-.087);
  engines.forEach(([tail,core],i)=>{
   const tremor=reduced?1:1+.14*Math.sin(43*t+1.6*i);
   tail.scale.y=(.5+.5*e+boostFx*.92)*tremor;core.material.opacity=.68+.21*tremor;core.scale.setScalar((.65+.36*e)*2.8);
  });
  ghost.visible=false;trail.visible=!!record&&f.age>=1.65&&f.age<record.time+.22;
  if(trail.visible){
   const [x,y,z]=Telemetry.sample(record,f.age), gap=z-f.d;
   ghost.visible=gap>-6&&gap<74&&Math.hypot(x-f.x,y-f.y,gap)>2.6;
   ghost.position.set(x,y,-z);
   const [oldX]=Telemetry.sample(record,f.age-.16);ghost.rotation.z=(oldX-x)*.44;
   for(let i=0;i<22;i++){
    const [a,b,p]=Telemetry.sample(record,Math.max(1.65,f.age-.86+i*.04));breadcrumbs.set([a,b,-p],i*3);
   }
   crumbAttr.needsUpdate=true;
  }
  const wide=ratio<.8;
  const cx=f.x*.59,cy=f.y*.56;
  cam.position.set(cx+(reduced?0:-4.4*(1-e)),cy+(wide?2.75:2.1)+(reduced?0:1.35*(1-e)), -f.d+(wide?10:7.3)-(reduced?0:5.8*(1-e)));
  cameraTarget.set(f.x*.48,f.y*.49+.38,-f.d-18);cam.lookAt(cameraTarget);
  if(alt&&!reduced){cam.rotation.z+=-f.vx*.008+Math.sin(t*39)*f.touch*.046}
  back.position.z=-f.d;sun.material.opacity=.27+.07*e;
  jump.visible=surge>0&&!f.storm;jump.position.set(f.x*.48,f.y*.49,-f.d-78+surge*69);
  jumpTube.scale.setScalar(1+surge*.41);jumpTube.material.opacity=.38*surge;
  farLight.material.opacity=.54*surge;beam.material.opacity=.7*surge;
  dock.visible=f.d<76;
  gates.forEach(({p,aperture,outer,moving,light,pieces,shock,overtone},i)=>{
   const state=f.gates[i],active=i===f.next;
   p.visible=!alt&&state.z-f.d>-23&&state.z-f.d<177;
   const col=state.res==='miss'?red:state.res?green:active?blue:0x3a7481;
   aperture.material.color.setHex(col);moving.material.color.setHex(col);light.color.setHex(col);
   if(p.visible){
    const ping=reduced?.45:.5+.5*Math.sin(t*3.25);
    moving.scale.setScalar(1+.085*ping);moving.material.opacity=.26+.32*ping;
    for(const [j,ring] of [shock,overtone].entries()){
     const a=t-(state.at??-99)-j*.13;
     ring.visible=!reduced&&state.res&&state.res!=='miss'&&a>=0&&a<.88;
     ring.scale.setScalar(1+Math.max(0,a)*1.9);ring.position.z=Math.max(0,a)*-11;
     ring.material.color.setHex(state.res==='perfect'?gold:green);
     ring.material.opacity=Math.max(0,.63*(1-a/.88));
    }
    outer.material.opacity=active?.78:.52;pieces.rotation.z=indexAngle(i,t,reduced);
   }
  });
  streak.visible=!reduced&&u===1;
  if(streak.visible){
   streak.material.opacity=.19+surge*.29+.22*boostFx;
   for(let i=0;i<specks.length;i++){
    const [x,y,z,k]=specks[i],d=(z+f.d*(.9+k*.27))%132,off=i*6,pz=-f.d-126+d;
    particles.set([x,y,pz,x,y,pz+1.2+k*3.15+surge*6+boostFx*4.2],off)
   }
   pos.needsUpdate=true;
  }
  renderer.render(scene,cam);
 }
 function indexAngle(i,t,reduce){return i*.12+(reduce?0:t*(i%2?.069:-.074))}
 return {draw};
}
