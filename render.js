function Visuals(canvas){
 const T=THREE,{PI,sin,cos,min,max}=Math,V=(...a)=>new T.Vector3(...a);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setClearColor(0x030609);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.045,145);
 camera.rotation.order='YXZ';scene.add(camera);scene.fog=new T.FogExp2(0x293842,.026);
 const {dust,halo,signMap,skyMap}=BuildStation(T,scene);
 const attach=(node,parent=scene,x=0,y=0,z=0)=>{parent.add(node);node.position.set(x,y,z);return node};
 const group=(...a)=>attach(new T.Group(),...a);
 const geom=(geometry,material,...a)=>attach(new T.Mesh(geometry,material),...a);
 const rect=new T.BoxGeometry(),capsule=new T.CylinderGeometry(1,1,1,32),circle=new T.TorusGeometry(1,.069,8,48),ball=new T.SphereGeometry(1,24,14);
 function box(p,m,x,y,z,w,h,d){const a=geom(rect,m,p,x,y,z);a.scale.set(w,h,d);return a}
 function cylinder(p,m,x,y,z,r,h){const a=geom(capsule,m,p,x,y,z);a.rotation.x=PI/2;a.scale.set(r,h,r);return a}
 function band(p,m,x,y,z,r){const a=geom(circle,m,p,x,y,z);a.scale.setScalar(r);return a}
 const color=(color,opts={})=>new T.MeshBasicMaterial({color,...opts});
 const finish=(color)=>new T.MeshPhongMaterial({color,specular:0x687880,shininess:42});
 const dark=finish(0x152128),steel=finish(0x405058),shell=finish(0xbec0b5),brass=finish(0xd79554),white=color(0xfff4dd);
 const dim=color(0x36464e),green=color(0x8dffbd);
 const tones=Station.colors.map(c=>color(c)),error=color(0xff6645);
 const hatches=[];
 // Local Z of a hatch points inward, toward the observation deck.
 for(let i=0;i<3;i++){
   const o=group(scene,i===2?0:i?7:-7,0,i===2?-7:0);o.rotation.y=i===2?0:i?-PI/2:PI/2;
   const door=group(o),mat=i===2?error:tones[i];
   box(door,steel,0,1.67,0,3.39,3.34,.23);
   for(const side of [-1,1]){
     box(door,dark,side*.81,1.69,.119,1.41,2.85,.064);
     box(door,shell,side*.81,1.69,.149,1.29,2.72,.05);
     box(door,mat,side*1.33,1.68,.184,.049,2.34,.032);
     for(let j=0;j<4;j++)box(door,dark,side*1.05,.73+j*.08,.187,.32,.032,.025);
     box(door,dark,side*.73,2.53,.177,.85,.25,.06);
     box(door,steel,side*.73,2.53,.21,.71,.19,.015);
   }
   box(door,dark,0,1.63,.24,1.51,.94,.124);
   if(i===2)for(let a of [-1,1])box(door,error,0,1.67,.32,.094,.83,.021).rotation.z=a*PI/4;
   hatches.push(door)
 }
 const panels=Station.create().items.map((o,j)=>{
   const dir=Math.sign(o.x),p=group(scene,o.x+dir*.17,o.y,o.z);p.rotation.y=-dir*PI/2;
   const tone=tones[o.tone];
   if(j>1){
    box(p,dark,0,0,.06,1.69,2.65,.28);
    box(p,steel,0,0,.19,1.51,2.49,.16);
    box(p,dark,0,0,.27,1.3,1.32,.041);
    const label=signMap(360,144,(c,w,h)=>{
      c.fillStyle='#121a20';c.fillRect(0,0,w,h);
      c.fillStyle='#eff7ea';c.font='bold 112px monospace';c.textAlign='center';c.fillText('0'+o.id[1],w/2,110);
    });
    box(p,color(0xffffff,{map:label}),0,.945,.293,1.23,.49,.023)
   }
   const z=j>1?.32:.34;
   cylinder(p,dark,0,0,z,.58,.11);cylinder(p,brass,0,0,z+.076,.501,.075);
   cylinder(p,dark,0,0,z+.125,.441,.075);
   const rim=band(p,tone,0,0,z+.18,.394),hub=cylinder(p,tone,0,0,z+.19,.14,.088);
   for(let k=0;k<8;k++)box(p,shell,.286*cos(k*PI/4),.286*sin(k*PI/4),z+.201,.046,.095,.028).rotation.z=k*PI/4;
   const g=halo(p.position.x-dir*.76,o.y,o.z,Station.colors[o.tone],2.45,2.45,.48);
   return {p,rim,hub,g}
 });
 const probes=Station.create().probes.map(o=>{
   const root=group(),eye=group(root),spin=group(root);
   const hull=geom(ball,dark,eye);hull.scale.set(.39,.38,.37);
   band(eye,brass,0,0,.24,.335);
   const rim=band(eye,tones[o.tone],0,0,.32,.264);
   const lens=cylinder(eye,tones[o.tone],0,0,.354,.186,.078);
   const center=cylinder(eye,white,0,0,.402,.058,.021);
   for(let j=0;j<3;j++){
     const arm=group(spin);arm.rotation.z=j*PI*2/3;
     box(arm,steel,0,.41,-.1,.093,.36,.17);
     const pad=box(arm,shell,0,.59,-.1,.47,.15,.416);
     pad.rotation.x=.24;box(arm,dark,0,.59,.102,.36,.095,.071);
     for(let n=-1;n<=1;n++)box(arm,brass,n*.095,.59,.15,.04,.07,.085);
   }
   const arc=band(root,steel,0,0,0,.5);arc.rotation.y=.41;
   const fx=halo(0,0,0,0xff3d20,2.65,2.65,.65);
   return {root,eye,spin,rim,lens,center,fx}
 });
 const motes=Array.from({length:6},()=>{
   const orb=group();cylinder(orb,error,0,0,0,.13,.16);band(orb,error,0,0,0,.24);
   const fx=halo(0,0,0,0xff5a37,2,2,.93);return {orb,fx}
 });
 // A hand-held field tuner with mirrored contact paddles and an exposed oscilloscope.
 const rig=group(camera),gauge=group(rig);
 box(rig,dark,0,-.097,.055,.18,.213,.38);
 box(rig,steel,0,-.049,-.055,.238,.125,.339);
 box(rig,shell,0,-.016,.025,.224,.113,.234);
 box(rig,dark,0,.034,.02,.163,.021,.168);
 const paint=color(Station.colors[0]);
 for(const sign of [-1,1]){
   const paddle=group(rig,sign*.107,.03,-.159);
   paddle.rotation.z=-sign*.22;
   box(paddle,dark,0,0,0,.06,.129,.169);
   box(paddle,shell,0,.066,-.019,.051,.177,.115);
   box(paddle,brass,-sign*.015,.128,-.019,.062,.078,.13);
   box(paddle,paint,-sign*.018,.138,.051,.033,.024,.005);
   for(let k=0;k<7;k++)box(paddle,steel,0,-.051+k*.011,.083,.064,.005,.014)
 }
 const dial=group(rig,0,.08,-.167);
 band(dial,steel,0,0,0,.089);band(dial,paint,0,0,.006,.077);
 const pointer=group(dial);
 for(let j=0;j<3;j++)box(pointer,paint,.052*sin(j*2*PI/3),.052*cos(j*2*PI/3),0,.005,.013,.011).rotation.z=-j*PI*2/3;
 const glint=geom(ball,paint,dial);glint.scale.setScalar(.012);
 gauge.position.set(0,.02,.141);gauge.rotation.x=-.54;
 box(gauge,dark,0,0,0,.16,.095,.03);box(gauge,steel,0,0,.012,.135,.067,.009);
 const bars=[];for(let j=0;j<8;j++)bars.push(box(gauge,paint,(j-3.5)*.013,0,.019,.008,.029,.004));
 const beamMat=color(0xffffff,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const beam=box(scene,beamMat,0,0,0,.022,.022,1),flare=halo(0,0,0,0xffc584,2.8,2.8,.85);
 const shock=band(scene,beamMat,0,0,0,1);
 let flightScene;
 function flight(f,record){(flightScene??=BuildFlight(T,skyMap)).draw(renderer,f,ratio,reduced,record)}
 let hitAt=-99,now=0,reduced=false,ratio;
 function pulse(e){
   hitAt=now;const {x,y,z}=e.point;
   const from=dial.getWorldPosition(V()),to=V(x,y,z);
   beam.position.lerpVectors(from,to,.5);beam.scale.z=from.distanceTo(to);beam.lookAt(to);
   beamMat.color.setHex(Station.colors[e.tone]);
   flare.material.color.copy(beamMat.color);flare.position.copy(to).lerp(camera.position,.058);
   shock.position.copy(flare.position);shock.quaternion.copy(camera.quaternion)
 }
 function resize(low=false,stop=false){
   const w=innerWidth,h=innerHeight;reduced=stop;
   camera.aspect=ratio=w/h;camera.fov=ratio<.81?81:68;camera.updateProjectionMatrix();
   renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?.86:1.65,Math.sqrt((low?520000:1900000)/(w*h))));
   renderer.setSize(w,h,false)
 }
 resize();
 function draw(s,mode,dt){
   now+=dt;const t=reduced?0:now,menu=mode==='menu';
   if(menu){
     camera.position.set(ratio<.85?-.65:-.91,1.42,-9.6);
     camera.rotation.set(ratio<.85?.09:.035,ratio<.85?.02:.32+.027*sin(t*.18),0,'YXZ')
   }else{
     const sway=reduced?0:Math.min(1,s.speed/2.8);
     camera.position.set(s.x,s.y+sway*.028*sin(s.walk*3.7),s.z);
     camera.rotation.set(s.pitch,-s.yaw,0,'YXZ');
     rig.position.set((ratio<.81?.16:.306)+sway*.008*cos(s.walk*1.95),-.293+.01*sway*sin(s.walk*3.7),-.53);
     rig.rotation.set(-.05,.22,-.075);rig.scale.setScalar(ratio<.81?.59:.89);
     pointer.rotation.z=t*1.1;paint.color.setHex(Station.colors[s.band]);bars.forEach((b,j)=>b.material=s.heat*8>j?error:paint)
   }
   rig.visible=!menu&&!s.end;dust.position.y=sin(t*.19)*.36;dust.rotation.y=sin(t*.087)*.015;
   hatches.forEach((d,i)=>d.position.y=3.69*s.doors[i]);
   panels.forEach(({p,rim,hub,g},i)=>{
     const a=s.items[i],active=Station.done(s,a);
     p.visible=g.visible=i>1||!active;
     rim.material=hub.material=active?green:tones[a.tone];
     g.material.color.setHex(active?0x83efbe:Station.colors[a.tone]);
     g.material.opacity=active?.25:.41+.12*sin(t*2)
   });
   probes.forEach(({root,eye,spin,rim,lens,center,fx},i)=>{
     const o=s.probes[i];root.visible=o.off!==Infinity;
     root.position.set(o.x,o.off>0?.74:o.y,o.z);root.lookAt(camera.position);
     const offline=o.off>0;
     spin.rotation.z=offline?0:t*1.04+o.phase;eye.rotation.x=offline?.45:0;
     lens.material=rim.material=offline?dim:tones[o.tone];center.material=o.charge>0?error:white;
     fx.visible=!offline&&o.charge>0;
     fx.position.copy(root.position).lerp(camera.position,.09);
     fx.material.opacity=o.charge*.52
   });
   motes.forEach(({orb,fx},i)=>{
     const o=s.orbs[i];orb.visible=fx.visible=!!o;
     if(!o)return;
     orb.position.set(o.x,o.y,o.z);fx.position.copy(orb.position);orb.lookAt(camera.position)
   });
   const u=(now-hitAt)/.28;
   flare.visible=shock.visible=beam.visible=u<1&&!menu;
   shock.scale.setScalar(.11+.72*u);beamMat.opacity=Math.max(0,1-u);flare.material.opacity=Math.max(0,(1-u)*(reduced?.28:.74));
   renderer.render(scene,camera)
 }
 return {draw,pulse,resize,flight}
}
